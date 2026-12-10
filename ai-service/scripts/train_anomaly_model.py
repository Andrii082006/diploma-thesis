import hashlib
import json
import math
from datetime import (
    datetime,
    timezone,
)
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
import sklearn

from sklearn.compose import (
    ColumnTransformer,
)
from sklearn.ensemble import (
    IsolationForest,
)
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import (
    Pipeline,
)
from sklearn.preprocessing import (
    StandardScaler,
)


BASE_DIR = (
    Path(__file__)
    .resolve()
    .parents[1]
)

DATA_DIR = (
    BASE_DIR
    / "data"
)

ARTIFACT_DIR = (
    BASE_DIR
    / "artifacts"
)

TRAINING_FILE = (
    DATA_DIR
    / "anomaly_training.csv"
)

EVALUATION_FILE = (
    DATA_DIR
    / "anomaly_evaluation.csv"
)

CHALLENGE_FILE = (
    DATA_DIR
    / "anomaly_challenge.csv"
)

MODEL_FILE = (
    ARTIFACT_DIR
    / "anomaly_detector.joblib"
)

METADATA_FILE = (
    ARTIFACT_DIR
    / "anomaly_metadata.json"
)

METRICS_FILE = (
    ARTIFACT_DIR
    / "anomaly_metrics.json"
)

VERSION_METRICS_FILE = (
    ARTIFACT_DIR
    / "anomaly_metrics_anomaly-1.2.0.json"
)

THRESHOLD_FILE = (
    ARTIFACT_DIR
    / "anomaly_threshold_search.json"
)


MODEL_VERSION = (
    "anomaly-1.2.0"
)

MODEL_TYPE = (
    "transaction_anomaly_detection"
)

RANDOM_STATE = 42


NUMERIC_FEATURES = [
    "amount_log",
    "direction",
    "hour_sin",
    "hour_cos",
    "is_weekend",
]


def calculate_hash(
    path: Path,
) -> str:
    digest = hashlib.sha256()

    with path.open(
        "rb"
    ) as file:
        for chunk in iter(
            lambda: file.read(
                8192
            ),
            b"",
        ):
            digest.update(
                chunk
            )

    return digest.hexdigest()


def prepare_features(
    dataframe: pd.DataFrame,
) -> pd.DataFrame:
    result = dataframe.copy()

    result[
        "amount_log"
    ] = (
        result[
            "amount_minor"
        ]
        .abs()
        .apply(
            lambda value:
                math.log1p(
                    float(value)
                )
        )
    )

    result[
        "direction"
    ] = (
        result[
            "amount_minor"
        ]
        .apply(
            lambda value:
                1
                if value > 0
                else -1
        )
    )

    radians = (
        2
        * math.pi
        * result["hour"]
        / 24
    )

    result[
        "hour_sin"
    ] = np.sin(
        radians
    )

    result[
        "hour_cos"
    ] = np.cos(
        radians
    )

    return result[
        NUMERIC_FEATURES
    ]


def build_pipeline() -> Pipeline:
    preprocessing = (
        ColumnTransformer(
            transformers=[
                (
                    "numeric",
                    StandardScaler(),
                    NUMERIC_FEATURES,
                ),
            ],
            remainder="drop",
        )
    )

    model = IsolationForest(
        n_estimators=500,
        max_samples="auto",
        contamination="auto",
        random_state=(
            RANDOM_STATE
        ),
        n_jobs=-1,
    )

    return Pipeline(
        steps=[
            (
                "preprocessing",
                preprocessing,
            ),
            (
                "model",
                model,
            ),
        ]
    )


def isolation_percentiles(
    *,
    decision_scores: np.ndarray,
    training_scores: np.ndarray,
) -> np.ndarray:
    sorted_training = np.sort(
        training_scores
    )

    count = len(
        sorted_training
    )

    results: list[
        float
    ] = []

    for value in decision_scores:
        index = int(
            np.searchsorted(
                sorted_training,
                value,
                side="left",
            )
        )

        score = (
            count - index
        ) / count

        results.append(
            float(
                min(
                    1.0,
                    max(
                        0.0,
                        score,
                    ),
                )
            )
        )

    return np.asarray(
        results,
        dtype=float,
    )


def amount_percentiles(
    *,
    amounts: np.ndarray,
    training_amounts: np.ndarray,
) -> np.ndarray:
    sorted_training = np.sort(
        np.abs(
            training_amounts
        )
    )

    count = len(
        sorted_training
    )

    results: list[
        float
    ] = []

    for amount in amounts:
        absolute_amount = abs(
            float(amount)
        )

        index = int(
            np.searchsorted(
                sorted_training,
                absolute_amount,
                side="right",
            )
        )

        score = (
            index / count
        )

        results.append(
            float(
                min(
                    1.0,
                    max(
                        0.0,
                        score,
                    ),
                )
            )
        )

    return np.asarray(
        results,
        dtype=float,
    )


def get_anomaly_components(
    *,
    pipeline: Pipeline,
    training_scores: np.ndarray,
    training_amounts: np.ndarray,
    dataframe: pd.DataFrame,
) -> tuple[
    np.ndarray,
    np.ndarray,
    np.ndarray,
]:
    features = prepare_features(
        dataframe
    )

    decision_scores = (
        pipeline
        .decision_function(
            features
        )
    )

    isolation_scores = (
        isolation_percentiles(
            decision_scores=(
                decision_scores
            ),
            training_scores=(
                training_scores
            ),
        )
    )

    amount_scores = (
        amount_percentiles(
            amounts=(
                dataframe[
                    "amount_minor"
                ]
                .to_numpy()
            ),
            training_amounts=(
                training_amounts
            ),
        )
    )

    combined_scores = (
        np.maximum(
            isolation_scores,
            amount_scores,
        )
    )

    return (
        combined_scores,
        isolation_scores,
        amount_scores,
    )


def find_best_threshold(
    *,
    labels: np.ndarray,
    anomaly_scores: np.ndarray,
) -> tuple[
    float,
    list[
        dict[
            str,
            float,
        ]
    ],
]:
    results: list[
        dict[
            str,
            float,
        ]
    ] = []

    best_threshold = 0.90
    best_f1 = -1.0
    best_recall = -1.0
    best_precision = -1.0

    thresholds = np.arange(
        0.50,
        0.991,
        0.005,
    )

    for threshold in thresholds:
        predictions = (
            anomaly_scores
            >= threshold
        ).astype(int)

        precision = (
            precision_score(
                labels,
                predictions,
                zero_division=0,
            )
        )

        recall = (
            recall_score(
                labels,
                predictions,
                zero_division=0,
            )
        )

        f1 = (
            f1_score(
                labels,
                predictions,
                zero_division=0,
            )
        )

        results.append(
            {
                "threshold": float(
                    round(
                        threshold,
                        3,
                    )
                ),

                "precision": float(
                    precision
                ),

                "recall": float(
                    recall
                ),

                "f1": float(
                    f1
                ),
            }
        )

        better_f1 = (
            f1
            > best_f1
            + 1e-12
        )

        same_f1 = (
            abs(
                f1
                - best_f1
            )
            <= 1e-12
        )

        better_recall = (
            recall
            > best_recall
            + 1e-12
        )

        same_recall = (
            abs(
                recall
                - best_recall
            )
            <= 1e-12
        )

        better_precision = (
            precision
            > best_precision
        )

        if (
            better_f1
            or (
                same_f1
                and better_recall
            )
            or (
                same_f1
                and same_recall
                and better_precision
            )
        ):
            best_threshold = float(
                threshold
            )

            best_f1 = float(
                f1
            )

            best_recall = float(
                recall
            )

            best_precision = float(
                precision
            )

    return (
        best_threshold,
        results,
    )


def safe_roc_auc(
    *,
    labels: np.ndarray,
    scores: np.ndarray,
) -> float | None:
    if (
        len(
            np.unique(
                labels
            )
        )
        < 2
    ):
        return None

    return float(
        roc_auc_score(
            labels,
            scores,
        )
    )


def calculate_metrics(
    *,
    labels: np.ndarray,
    anomaly_scores: np.ndarray,
    predictions: np.ndarray,
) -> dict[
    str,
    Any,
]:
    normal_scores = (
        anomaly_scores[
            labels == 0
        ]
    )

    anomaly_values = (
        anomaly_scores[
            labels == 1
        ]
    )

    return {
        "samples": int(
            len(labels)
        ),

        "normal_samples": int(
            (
                labels == 0
            ).sum()
        ),

        "anomaly_samples": int(
            (
                labels == 1
            ).sum()
        ),

        "accuracy": float(
            accuracy_score(
                labels,
                predictions,
            )
        ),

        "precision": float(
            precision_score(
                labels,
                predictions,
                zero_division=0,
            )
        ),

        "recall": float(
            recall_score(
                labels,
                predictions,
                zero_division=0,
            )
        ),

        "f1": float(
            f1_score(
                labels,
                predictions,
                zero_division=0,
            )
        ),

        "roc_auc": (
            safe_roc_auc(
                labels=labels,
                scores=(
                    anomaly_scores
                ),
            )
        ),

        "confusion_matrix": (
            confusion_matrix(
                labels,
                predictions,
                labels=[
                    0,
                    1,
                ],
            ).tolist()
        ),

        "mean_normal_score": (
            float(
                normal_scores.mean()
            )
            if len(
                normal_scores
            )
            > 0
            else None
        ),

        "mean_anomaly_score": (
            float(
                anomaly_values.mean()
            )
            if len(
                anomaly_values
            )
            > 0
            else None
        ),
    }


def build_category_statistics(
    dataframe: pd.DataFrame,
) -> dict[
    str,
    dict[
        str,
        float,
    ],
]:
    statistics: dict[
        str,
        dict[
            str,
            float,
        ],
    ] = {}

    for (
        category,
        group,
    ) in dataframe.groupby(
        "category"
    ):
        amounts = (
            group[
                "amount_minor"
            ]
            .abs()
        )

        statistics[
            str(category)
        ] = {
            "median_amount_minor": (
                float(
                    amounts.median()
                )
            ),

            "p95_amount_minor": (
                float(
                    amounts.quantile(
                        0.95
                    )
                )
            ),

            "maximum_amount_minor": (
                float(
                    amounts.max()
                )
            ),

            "training_rows": (
                float(
                    len(group)
                )
            ),
        }

    return statistics


def score_dataset(
    *,
    dataframe: pd.DataFrame,
    models: dict[
        str,
        Pipeline,
    ],
    training_scores: dict[
        str,
        np.ndarray,
    ],
    training_amounts: dict[
        str,
        np.ndarray,
    ],
    thresholds: dict[
        str,
        float,
    ],
) -> tuple[
    np.ndarray,
    np.ndarray,
    np.ndarray,
]:
    working = (
        dataframe
        .reset_index(
            drop=True
        )
    )

    labels = (
        working[
            "label"
        ]
        .astype(int)
        .to_numpy()
    )

    anomaly_scores = (
        np.zeros(
            len(working),
            dtype=float,
        )
    )

    predictions = (
        np.zeros(
            len(working),
            dtype=int,
        )
    )

    for (
        category,
        group,
    ) in working.groupby(
        "category"
    ):
        category_name = str(
            category
        )

        if (
            category_name
            not in models
        ):
            raise RuntimeError(
                "No anomaly model "
                f"for category "
                f"{category_name}."
            )

        positions = (
            group.index.to_numpy()
        )

        (
            combined_scores,
            _,
            _,
        ) = get_anomaly_components(
            pipeline=(
                models[
                    category_name
                ]
            ),

            training_scores=(
                training_scores[
                    category_name
                ]
            ),

            training_amounts=(
                training_amounts[
                    category_name
                ]
            ),

            dataframe=group,
        )

        threshold = (
            thresholds[
                category_name
            ]
        )

        anomaly_scores[
            positions
        ] = (
            combined_scores
        )

        predictions[
            positions
        ] = (
            combined_scores
            >= threshold
        ).astype(int)

    return (
        labels,
        anomaly_scores,
        predictions,
    )


def save_json(
    *,
    path: Path,
    value: dict[
        str,
        Any,
    ],
) -> None:
    with path.open(
        "w",
        encoding="utf-8",
    ) as file:
        json.dump(
            value,
            file,
            indent=2,
        )


def print_metrics(
    title: str,
    metrics: dict[
        str,
        Any,
    ],
) -> None:
    print()
    print(title)

    print(
        "-" * len(
            title
        )
    )

    print(
        "Accuracy: "
        f"{metrics['accuracy']:.4f}"
    )

    print(
        "Precision: "
        f"{metrics['precision']:.4f}"
    )

    print(
        "Recall: "
        f"{metrics['recall']:.4f}"
    )

    print(
        "F1: "
        f"{metrics['f1']:.4f}"
    )

    if (
        metrics[
            "roc_auc"
        ]
        is not None
    ):
        print(
            "ROC AUC: "
            f"{metrics['roc_auc']:.4f}"
        )

    if (
        metrics[
            "mean_normal_score"
        ]
        is not None
    ):
        print(
            "Mean normal score: "
            f"{metrics['mean_normal_score']:.4f}"
        )

    if (
        metrics[
            "mean_anomaly_score"
        ]
        is not None
    ):
        print(
            "Mean anomaly score: "
            f"{metrics['mean_anomaly_score']:.4f}"
        )

    print(
        "Confusion matrix: "
        f"{metrics['confusion_matrix']}"
    )


def main() -> None:
    for path in (
        TRAINING_FILE,
        EVALUATION_FILE,
        CHALLENGE_FILE,
    ):
        if not path.exists():
            raise FileNotFoundError(
                f"Dataset missing: "
                f"{path}"
            )

    ARTIFACT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    training = pd.read_csv(
        TRAINING_FILE
    )

    evaluation = pd.read_csv(
        EVALUATION_FILE
    )

    challenge = pd.read_csv(
        CHALLENGE_FILE
    )

    if (
        training[
            "label"
        ].sum()
        != 0
    ):
        raise RuntimeError(
            "Training data must "
            "contain only normal "
            "transactions."
        )

    categories = sorted(
        str(category)
        for category
        in training[
            "category"
        ].unique()
    )

    models: dict[
        str,
        Pipeline,
    ] = {}

    training_scores: dict[
        str,
        np.ndarray,
    ] = {}

    training_amounts: dict[
        str,
        np.ndarray,
    ] = {}

    thresholds: dict[
        str,
        float,
    ] = {}

    category_metrics: dict[
        str,
        dict[
            str,
            Any,
        ],
    ] = {}

    threshold_search: dict[
        str,
        list[
            dict[
                str,
                float,
            ]
        ],
    ] = {}

    print()
    print(
        "Training hybrid "
        "category-specific "
        "anomaly models"
    )

    print(
        "================================"
    )

    for category in categories:
        category_training = (
            training[
                training[
                    "category"
                ]
                == category
            ]
            .reset_index(
                drop=True
            )
        )

        category_evaluation = (
            evaluation[
                evaluation[
                    "category"
                ]
                == category
            ]
            .reset_index(
                drop=True
            )
        )

        pipeline = (
            build_pipeline()
        )

        training_features = (
            prepare_features(
                category_training
            )
        )

        pipeline.fit(
            training_features
        )

        category_training_scores = (
            pipeline
            .decision_function(
                training_features
            )
        )

        category_training_amounts = (
            category_training[
                "amount_minor"
            ]
            .to_numpy(
                dtype=float
            )
        )

        (
            evaluation_scores,
            isolation_scores,
            amount_scores,
        ) = get_anomaly_components(
            pipeline=pipeline,

            training_scores=(
                category_training_scores
            ),

            training_amounts=(
                category_training_amounts
            ),

            dataframe=(
                category_evaluation
            ),
        )

        evaluation_labels = (
            category_evaluation[
                "label"
            ]
            .astype(int)
            .to_numpy()
        )

        (
            threshold,
            search_results,
        ) = find_best_threshold(
            labels=(
                evaluation_labels
            ),
            anomaly_scores=(
                evaluation_scores
            ),
        )

        predictions = (
            evaluation_scores
            >= threshold
        ).astype(int)

        metrics = (
            calculate_metrics(
                labels=(
                    evaluation_labels
                ),
                anomaly_scores=(
                    evaluation_scores
                ),
                predictions=(
                    predictions
                ),
            )
        )

        metrics[
            "threshold"
        ] = float(
            threshold
        )

        metrics[
            "mean_isolation_score"
        ] = float(
            isolation_scores.mean()
        )

        metrics[
            "mean_amount_score"
        ] = float(
            amount_scores.mean()
        )

        models[
            category
        ] = pipeline

        training_scores[
            category
        ] = (
            category_training_scores
        )

        training_amounts[
            category
        ] = (
            category_training_amounts
        )

        thresholds[
            category
        ] = float(
            threshold
        )

        category_metrics[
            category
        ] = metrics

        threshold_search[
            category
        ] = search_results

        print()
        print(
            f"{category}:"
        )

        print(
            "  Threshold: "
            f"{threshold:.3f}"
        )

        print(
            "  Precision: "
            f"{metrics['precision']:.4f}"
        )

        print(
            "  Recall: "
            f"{metrics['recall']:.4f}"
        )

        print(
            "  F1: "
            f"{metrics['f1']:.4f}"
        )

    (
        evaluation_labels,
        evaluation_scores,
        evaluation_predictions,
    ) = score_dataset(
        dataframe=evaluation,
        models=models,
        training_scores=(
            training_scores
        ),
        training_amounts=(
            training_amounts
        ),
        thresholds=thresholds,
    )

    evaluation_metrics = (
        calculate_metrics(
            labels=(
                evaluation_labels
            ),
            anomaly_scores=(
                evaluation_scores
            ),
            predictions=(
                evaluation_predictions
            ),
        )
    )

    (
        challenge_labels,
        challenge_scores,
        challenge_predictions,
    ) = score_dataset(
        dataframe=challenge,
        models=models,
        training_scores=(
            training_scores
        ),
        training_amounts=(
            training_amounts
        ),
        thresholds=thresholds,
    )

    challenge_metrics = (
        calculate_metrics(
            labels=(
                challenge_labels
            ),
            anomaly_scores=(
                challenge_scores
            ),
            predictions=(
                challenge_predictions
            ),
        )
    )

    category_statistics = (
        build_category_statistics(
            training
        )
    )

    threshold_metadata = {
        category: float(
            threshold
        )
        for (
            category,
            threshold,
        ) in thresholds.items()
    }

    metadata = {
        "model_version": (
            MODEL_VERSION
        ),

        "model_type": (
            MODEL_TYPE
        ),

        "algorithm": (
            "Category-specific "
            "IsolationForest with "
            "category amount percentile "
            "hybrid scoring"
        ),

        "trained_at": (
            datetime.now(
                timezone.utc
            ).isoformat()
        ),

        "training_rows": int(
            len(training)
        ),

        "evaluation_rows": int(
            len(evaluation)
        ),

        "challenge_rows": int(
            len(challenge)
        ),

        "categories": (
            categories
        ),

        "models_count": int(
            len(models)
        ),

        "anomaly_score_definition": (
            "Maximum of the "
            "category-specific "
            "IsolationForest abnormality "
            "percentile and the "
            "category-specific absolute "
            "amount percentile."
        ),

        "training_strategy": (
            "One IsolationForest is "
            "trained for each category "
            "using only normal synthetic "
            "transactions. Amount "
            "percentiles are calculated "
            "from normal transactions "
            "within the same category."
        ),

        "threshold_selection": (
            "A separate threshold is "
            "selected for each category "
            "on the labeled evaluation "
            "subset by maximizing F1. "
            "Ties prefer higher recall "
            "and then higher precision."
        ),

        "category_thresholds": (
            threshold_metadata
        ),

        "features": (
            NUMERIC_FEATURES
        ),

        "category_statistics": (
            category_statistics
        ),

        "training_sha256": (
            calculate_hash(
                TRAINING_FILE
            )
        ),

        "evaluation_sha256": (
            calculate_hash(
                EVALUATION_FILE
            )
        ),

        "challenge_sha256": (
            calculate_hash(
                CHALLENGE_FILE
            )
        ),

        "random_state": (
            RANDOM_STATE
        ),

        "scikit_learn_version": (
            sklearn.__version__
        ),

        "pandas_version": (
            pd.__version__
        ),

        "numpy_version": (
            np.__version__
        ),
    }

    artifact = {
        "models": (
            models
        ),

        "training_decision_scores": {
            category: sorted(
                float(value)
                for value
                in scores
            )
            for (
                category,
                scores,
            )
            in training_scores.items()
        },

        "training_amounts": {
            category: sorted(
                float(
                    abs(value)
                )
                for value
                in amounts
            )
            for (
                category,
                amounts,
            )
            in training_amounts.items()
        },

        "thresholds": (
            threshold_metadata
        ),

        "metadata": (
            metadata
        ),
    }

    joblib.dump(
        artifact,
        MODEL_FILE,
    )

    metrics = {
        "model_version": (
            MODEL_VERSION
        ),

        "architecture": (
            "category-specific-hybrid"
        ),

        "per_category": (
            category_metrics
        ),

        "evaluation": (
            evaluation_metrics
        ),

        "challenge": (
            challenge_metrics
        ),
    }

    save_json(
        path=(
            METADATA_FILE
        ),
        value=metadata,
    )

    save_json(
        path=(
            METRICS_FILE
        ),
        value=metrics,
    )

    save_json(
        path=(
            VERSION_METRICS_FILE
        ),
        value=metrics,
    )

    save_json(
        path=(
            THRESHOLD_FILE
        ),
        value={
            "model_version": (
                MODEL_VERSION
            ),

            "selection_metric": (
                "F1"
            ),

            "thresholds": (
                threshold_metadata
            ),

            "per_category_search": (
                threshold_search
            ),
        },
    )

    print()
    print()
    print(
        "Transaction Anomaly Detector"
    )

    print(
        "============================"
    )

    print(
        "Model version: "
        f"{MODEL_VERSION}"
    )

    print(
        "Architecture: "
        "category-specific hybrid"
    )

    print(
        "Models: "
        f"{len(models)}"
    )

    print()
    print(
        "CATEGORY THRESHOLDS"
    )

    print(
        "-------------------"
    )

    for category in categories:
        print(
            f"{category}: "
            f"{thresholds[
                category
            ]:.3f}"
        )

    print_metrics(
        "EVALUATION SET",
        evaluation_metrics,
    )

    print_metrics(
        "CHALLENGE SET",
        challenge_metrics,
    )

    print()
    print(
        "Model saved to:"
    )

    print(
        MODEL_FILE
    )


if __name__ == "__main__":
    main()