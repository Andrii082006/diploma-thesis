import hashlib
import json
from datetime import (
    datetime,
    timezone,
)
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
import sklearn

from sklearn.feature_extraction.text import (
    TfidfVectorizer,
)
from sklearn.linear_model import (
    LogisticRegression,
)
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    log_loss,
)
from sklearn.model_selection import (
    GroupShuffleSplit,
)
from sklearn.pipeline import (
    FeatureUnion,
    Pipeline,
)


BASE_DIR = (
    Path(__file__)
    .resolve()
    .parents[1]
)


DATA_FILE = (
    BASE_DIR
    / "data"
    / "category_training.csv"
)


CHALLENGE_FILE = (
    BASE_DIR
    / "data"
    / "category_challenge.csv"
)


ARTIFACT_DIR = (
    BASE_DIR
    / "artifacts"
)


MODEL_FILE = (
    ARTIFACT_DIR
    / "category_classifier.joblib"
)


METADATA_FILE = (
    ARTIFACT_DIR
    / "category_metadata.json"
)


CURRENT_METRICS_FILE = (
    ARTIFACT_DIR
    / "category_metrics.json"
)


VERSION_METRICS_FILE = (
    ARTIFACT_DIR
    / "category_metrics_category-1.1.0.json"
)


COMPARISON_FILE = (
    ARTIFACT_DIR
    / "category_model_comparison.json"
)


MODEL_VERSION = (
    "category-1.1.0"
)


RANDOM_STATE = 42


CONFIDENCE_THRESHOLD = 0.55


def calculate_file_hash(
    path: Path,
) -> str:
    sha256 = hashlib.sha256()

    with path.open(
        "rb"
    ) as file:
        for chunk in iter(
            lambda: file.read(
                8192
            ),
            b"",
        ):
            sha256.update(
                chunk
            )

    return sha256.hexdigest()


def create_grouped_split(
    dataframe: pd.DataFrame,
) -> tuple[
    pd.DataFrame,
    pd.DataFrame,
]:
    train_indices: list[int] = []
    test_indices: list[int] = []

    categories = sorted(
        dataframe[
            "category"
        ].unique()
    )

    for category in categories:
        subset = dataframe[
            dataframe["category"]
            == category
        ]

        splitter = (
            GroupShuffleSplit(
                n_splits=1,
                test_size=0.25,
                random_state=(
                    RANDOM_STATE
                ),
            )
        )

        (
            local_train,
            local_test,
        ) = next(
            splitter.split(
                subset["text"],
                subset[
                    "category"
                ],
                groups=subset[
                    "merchant_group"
                ],
            )
        )

        subset_indices = (
            subset.index.to_numpy()
        )

        train_indices.extend(
            subset_indices[
                local_train
            ].tolist()
        )

        test_indices.extend(
            subset_indices[
                local_test
            ].tolist()
        )

    train = (
        dataframe
        .loc[train_indices]
        .sample(
            frac=1,
            random_state=(
                RANDOM_STATE
            ),
        )
        .reset_index(
            drop=True
        )
    )

    test = (
        dataframe
        .loc[test_indices]
        .sample(
            frac=1,
            random_state=(
                RANDOM_STATE
            ),
        )
        .reset_index(
            drop=True
        )
    )

    return train, test


def build_pipeline() -> Pipeline:
    features = FeatureUnion(
        transformer_list=[
            (
                "word_tfidf",
                TfidfVectorizer(
                    lowercase=True,
                    strip_accents=(
                        "unicode"
                    ),
                    analyzer="word",
                    ngram_range=(
                        1,
                        2,
                    ),
                    min_df=2,
                    sublinear_tf=True,
                    max_features=(
                        12000
                    ),
                ),
            ),
            (
                "char_tfidf",
                TfidfVectorizer(
                    lowercase=True,
                    strip_accents=(
                        "unicode"
                    ),
                    analyzer=(
                        "char_wb"
                    ),
                    ngram_range=(
                        3,
                        5,
                    ),
                    min_df=2,
                    sublinear_tf=True,
                    max_features=(
                        18000
                    ),
                ),
            ),
        ]
    )

    classifier = (
        LogisticRegression(
            max_iter=3000,
            class_weight=(
                "balanced"
            ),
            C=3.0,
            random_state=(
                RANDOM_STATE
            ),
        )
    )

    return Pipeline(
        steps=[
            (
                "features",
                features,
            ),
            (
                "classifier",
                classifier,
            ),
        ]
    )


def calculate_confidence_metrics(
    *,
    true_labels,
    predictions,
    probabilities,
) -> dict[str, Any]:
    maximum_confidence = (
        probabilities.max(
            axis=1
        )
    )

    correct = (
        predictions
        == true_labels.to_numpy()
    )

    accepted = (
        maximum_confidence
        >= CONFIDENCE_THRESHOLD
    )

    coverage = float(
        accepted.mean()
    )

    review_rate = float(
        1.0 - coverage
    )

    if accepted.any():
        accepted_accuracy = float(
            correct[
                accepted
            ].mean()
        )
    else:
        accepted_accuracy = None

    if correct.any():
        mean_correct_confidence = (
            float(
                maximum_confidence[
                    correct
                ].mean()
            )
        )
    else:
        mean_correct_confidence = None

    incorrect = ~correct

    if incorrect.any():
        mean_incorrect_confidence = (
            float(
                maximum_confidence[
                    incorrect
                ].mean()
            )
        )
    else:
        mean_incorrect_confidence = None

    return {
        "confidence_threshold": (
            CONFIDENCE_THRESHOLD
        ),

        "mean_confidence": float(
            maximum_confidence.mean()
        ),

        "median_confidence": float(
            pd.Series(
                maximum_confidence
            ).median()
        ),

        "mean_correct_confidence": (
            mean_correct_confidence
        ),

        "mean_incorrect_confidence": (
            mean_incorrect_confidence
        ),

        "coverage": coverage,

        "review_rate": review_rate,

        "accepted_accuracy": (
            accepted_accuracy
        ),

        "accepted_samples": int(
            accepted.sum()
        ),

        "review_samples": int(
            (~accepted).sum()
        ),
    }


def evaluate_dataset(
    *,
    pipeline: Pipeline,
    dataframe: pd.DataFrame,
    labels: list[str],
) -> dict[str, Any]:
    predictions = pipeline.predict(
        dataframe["text"]
    )

    probabilities = (
        pipeline.predict_proba(
            dataframe["text"]
        )
    )

    accuracy = accuracy_score(
        dataframe["category"],
        predictions,
    )

    macro_f1 = f1_score(
        dataframe["category"],
        predictions,
        average="macro",
        zero_division=0,
    )

    weighted_f1 = f1_score(
        dataframe["category"],
        predictions,
        average="weighted",
        zero_division=0,
    )

    probability_loss = log_loss(
        dataframe["category"],
        probabilities,
        labels=labels,
    )

    report = (
        classification_report(
            dataframe["category"],
            predictions,
            labels=labels,
            output_dict=True,
            zero_division=0,
        )
    )

    matrix = confusion_matrix(
        dataframe["category"],
        predictions,
        labels=labels,
    ).tolist()

    confidence = (
        calculate_confidence_metrics(
            true_labels=(
                dataframe[
                    "category"
                ]
            ),
            predictions=(
                predictions
            ),
            probabilities=(
                probabilities
            ),
        )
    )

    return {
        "samples": int(
            len(dataframe)
        ),

        "accuracy": float(
            accuracy
        ),

        "macro_f1": float(
            macro_f1
        ),

        "weighted_f1": float(
            weighted_f1
        ),

        "log_loss": float(
            probability_loss
        ),

        "classification_report": (
            report
        ),

        "confusion_matrix": (
            matrix
        ),

        "confidence": (
            confidence
        ),
    }


def predict_example(
    *,
    pipeline: Pipeline,
    merchant: str,
    description: str,
) -> dict[str, Any]:
    text = (
        f"{merchant} | "
        f"{description}"
    )

    probabilities = (
        pipeline.predict_proba(
            [text]
        )[0]
    )

    classifier = (
        pipeline.named_steps[
            "classifier"
        ]
    )

    ranked = sorted(
        zip(
            classifier.classes_,
            probabilities,
        ),
        key=lambda item: (
            item[1]
        ),
        reverse=True,
    )

    best_category = str(
        ranked[0][0]
    )

    confidence = float(
        ranked[0][1]
    )

    return {
        "merchant": merchant,
        "description": (
            description
        ),
        "category": (
            best_category
        ),
        "confidence": (
            confidence
        ),
        "review_required": (
            confidence
            < CONFIDENCE_THRESHOLD
        ),
        "top_predictions": [
            {
                "category": str(
                    category
                ),
                "probability": float(
                    probability
                ),
            }
            for (
                category,
                probability,
            ) in ranked[:3]
        ],
    }


def load_previous_metrics() -> (
    dict[str, Any]
    | None
):
    if not (
        CURRENT_METRICS_FILE
        .exists()
    ):
        return None

    try:
        with (
            CURRENT_METRICS_FILE
            .open(
                "r",
                encoding="utf-8",
            )
        ) as file:
            previous = (
                json.load(
                    file
                )
            )

        if (
            previous.get(
                "model_version"
            )
            == MODEL_VERSION
        ):
            return None

        return previous

    except (
        json.JSONDecodeError,
        OSError,
    ):
        return None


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


def print_metric(
    name: str,
    value: float,
) -> None:
    print(
        f"{name}: "
        f"{value:.4f}"
    )


def main() -> None:
    if not DATA_FILE.exists():
        raise FileNotFoundError(
            "Training dataset does not "
            "exist. Run the dataset "
            "generation script first."
        )

    if not (
        CHALLENGE_FILE.exists()
    ):
        raise FileNotFoundError(
            "Challenge dataset does not "
            "exist. Run the dataset "
            "generation script first."
        )

    ARTIFACT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    previous_metrics = (
        load_previous_metrics()
    )

    dataframe = pd.read_csv(
        DATA_FILE
    )

    challenge = pd.read_csv(
        CHALLENGE_FILE
    )

    required_columns = {
        "text",
        "category",
        "merchant_group",
    }

    for (
        dataset_name,
        dataset,
    ) in (
        (
            "training",
            dataframe,
        ),
        (
            "challenge",
            challenge,
        ),
    ):
        missing_columns = (
            required_columns
            - set(
                dataset.columns
            )
        )

        if missing_columns:
            raise ValueError(
                f"{dataset_name} dataset "
                "is missing columns: "
                f"{sorted(missing_columns)}"
            )

    train, test = (
        create_grouped_split(
            dataframe
        )
    )

    train_merchants = set(
        train[
            "merchant_group"
        ]
    )

    test_merchants = set(
        test[
            "merchant_group"
        ]
    )

    challenge_merchants = set(
        challenge[
            "merchant_group"
        ]
    )

    train_test_overlap = (
        train_merchants
        & test_merchants
    )

    if train_test_overlap:
        raise RuntimeError(
            "Merchant leakage detected "
            "between training and test "
            "datasets."
        )

    challenge_overlap = (
        challenge_merchants
        & (
            train_merchants
            | test_merchants
        )
    )

    if challenge_overlap:
        raise RuntimeError(
            "Merchant leakage detected "
            "between challenge and "
            "training/test datasets."
        )

    pipeline = (
        build_pipeline()
    )

    pipeline.fit(
        train["text"],
        train["category"],
    )

    labels = sorted(
        dataframe[
            "category"
        ].unique()
    )

    test_metrics = (
        evaluate_dataset(
            pipeline=pipeline,
            dataframe=test,
            labels=labels,
        )
    )

    challenge_metrics = (
        evaluate_dataset(
            pipeline=pipeline,
            dataframe=challenge,
            labels=labels,
        )
    )

    trained_at = (
        datetime.now(
            timezone.utc
        ).isoformat()
    )

    metadata = {
        "model_version": (
            MODEL_VERSION
        ),

        "model_type": (
            "transaction_category_"
            "classification"
        ),

        "algorithm": (
            "Word TF-IDF + "
            "Character TF-IDF + "
            "LogisticRegression"
        ),

        "trained_at": (
            trained_at
        ),

        "dataset_path": (
            "data/"
            "category_training.csv"
        ),

        "challenge_dataset_path": (
            "data/"
            "category_challenge.csv"
        ),

        "dataset_sha256": (
            calculate_file_hash(
                DATA_FILE
            )
        ),

        "challenge_sha256": (
            calculate_file_hash(
                CHALLENGE_FILE
            )
        ),

        "dataset_rows": int(
            len(dataframe)
        ),

        "challenge_rows": int(
            len(challenge)
        ),

        "train_rows": int(
            len(train)
        ),

        "test_rows": int(
            len(test)
        ),

        "classes": labels,

        "split_strategy": (
            "Per-category grouped split "
            "by merchant"
        ),

        "confidence_threshold": (
            CONFIDENCE_THRESHOLD
        ),

        "feature_extraction": {
            "word_tfidf": {
                "ngram_range": [
                    1,
                    2,
                ],
                "min_df": 2,
                "sublinear_tf": True,
            },

            "character_tfidf": {
                "analyzer": (
                    "char_wb"
                ),
                "ngram_range": [
                    3,
                    5,
                ],
                "min_df": 2,
                "sublinear_tf": True,
            },
        },

        "classifier": {
            "type": (
                "LogisticRegression"
            ),
            "C": 3.0,
            "class_weight": (
                "balanced"
            ),
            "max_iter": 3000,
        },

        "random_state": (
            RANDOM_STATE
        ),

        "scikit_learn_version": (
            sklearn.__version__
        ),

        "pandas_version": (
            pd.__version__
        ),
    }

    sanity_examples = [
        predict_example(
            pipeline=pipeline,
            merchant=(
                "Local Supermarket"
            ),
            description=(
                "Weekly groceries "
                "and vegetables"
            ),
        ),

        predict_example(
            pipeline=pipeline,
            merchant=(
                "Unknown Merchant"
            ),
            description="Payment",
        ),

        predict_example(
            pipeline=pipeline,
            merchant="City Cab",
            description=(
                "Taxi journey to "
                "the train station"
            ),
        ),

        predict_example(
            pipeline=pipeline,
            merchant=(
                "Movie Stream Plus"
            ),
            description=(
                "Monthly streaming "
                "membership"
            ),
        ),
    ]

    metrics = {
        "model_version": (
            MODEL_VERSION
        ),

        "test": (
            test_metrics
        ),

        "challenge": (
            challenge_metrics
        ),

        "sanity_examples": (
            sanity_examples
        ),
    }

    artifact = {
        "pipeline": pipeline,
        "metadata": metadata,
    }

    joblib.dump(
        artifact,
        MODEL_FILE,
    )

    save_json(
        path=METADATA_FILE,
        value=metadata,
    )

    save_json(
        path=(
            CURRENT_METRICS_FILE
        ),
        value=metrics,
    )

    save_json(
        path=(
            VERSION_METRICS_FILE
        ),
        value=metrics,
    )

    comparison: dict[
        str,
        Any,
    ] = {
        "current_model": (
            MODEL_VERSION
        ),
        "current": {
            "accuracy": (
                test_metrics[
                    "accuracy"
                ]
            ),
            "macro_f1": (
                test_metrics[
                    "macro_f1"
                ]
            ),
            "weighted_f1": (
                test_metrics[
                    "weighted_f1"
                ]
            ),
            "log_loss": (
                test_metrics[
                    "log_loss"
                ]
            ),
            "coverage_at_055": (
                test_metrics[
                    "confidence"
                ][
                    "coverage"
                ]
            ),
            "accepted_accuracy_at_055": (
                test_metrics[
                    "confidence"
                ][
                    "accepted_accuracy"
                ]
            ),
        },
    }

    if previous_metrics:
        comparison[
            "previous_model"
        ] = previous_metrics.get(
            "model_version"
        )

        if (
            "accuracy"
            in previous_metrics
        ):
            comparison[
                "previous"
            ] = {
                "accuracy": (
                    previous_metrics.get(
                        "accuracy"
                    )
                ),
                "macro_f1": (
                    previous_metrics.get(
                        "macro_f1"
                    )
                ),
                "weighted_f1": (
                    previous_metrics.get(
                        "weighted_f1"
                    )
                ),
            }

        previous_version = (
            previous_metrics.get(
                "model_version",
                "previous",
            )
        )

        safe_version = (
            previous_version
            .replace(
                "/",
                "_",
            )
        )

        previous_copy = (
            ARTIFACT_DIR
            / (
                "category_metrics_"
                f"{safe_version}.json"
            )
        )

        if not (
            previous_copy.exists()
        ):
            save_json(
                path=previous_copy,
                value=(
                    previous_metrics
                ),
            )

    save_json(
        path=COMPARISON_FILE,
        value=comparison,
    )

    print()
    print(
        "Transaction Category "
        "Classifier"
    )
    print(
        "======================"
    )

    print(
        f"Model version: "
        f"{MODEL_VERSION}"
    )

    print(
        f"Dataset rows: "
        f"{len(dataframe)}"
    )

    print(
        f"Training rows: "
        f"{len(train)}"
    )

    print(
        f"Test rows: "
        f"{len(test)}"
    )

    print(
        f"Challenge rows: "
        f"{len(challenge)}"
    )

    print()
    print(
        "GROUPED TEST SET"
    )
    print(
        "----------------"
    )

    print_metric(
        "Accuracy",
        test_metrics[
            "accuracy"
        ],
    )

    print_metric(
        "Macro F1",
        test_metrics[
            "macro_f1"
        ],
    )

    print_metric(
        "Weighted F1",
        test_metrics[
            "weighted_f1"
        ],
    )

    print_metric(
        "Log loss",
        test_metrics[
            "log_loss"
        ],
    )

    test_confidence = (
        test_metrics[
            "confidence"
        ]
    )

    print_metric(
        "Mean confidence",
        test_confidence[
            "mean_confidence"
        ],
    )

    print_metric(
        "Coverage @ 55%",
        test_confidence[
            "coverage"
        ],
    )

    if (
        test_confidence[
            "accepted_accuracy"
        ]
        is not None
    ):
        print_metric(
            "Accepted accuracy @ 55%",
            test_confidence[
                "accepted_accuracy"
            ],
        )

    print_metric(
        "Review rate @ 55%",
        test_confidence[
            "review_rate"
        ],
    )

    print()
    print(
        "CHALLENGE SET"
    )
    print(
        "-------------"
    )

    print_metric(
        "Accuracy",
        challenge_metrics[
            "accuracy"
        ],
    )

    print_metric(
        "Macro F1",
        challenge_metrics[
            "macro_f1"
        ],
    )

    print_metric(
        "Weighted F1",
        challenge_metrics[
            "weighted_f1"
        ],
    )

    print_metric(
        "Log loss",
        challenge_metrics[
            "log_loss"
        ],
    )

    challenge_confidence = (
        challenge_metrics[
            "confidence"
        ]
    )

    print_metric(
        "Mean confidence",
        challenge_confidence[
            "mean_confidence"
        ],
    )

    print_metric(
        "Coverage @ 55%",
        challenge_confidence[
            "coverage"
        ],
    )

    if (
        challenge_confidence[
            "accepted_accuracy"
        ]
        is not None
    ):
        print_metric(
            "Accepted accuracy @ 55%",
            challenge_confidence[
                "accepted_accuracy"
            ],
        )

    print()
    print(
        "SANITY EXAMPLES"
    )
    print(
        "---------------"
    )

    for example in (
        sanity_examples
    ):
        print(
            f"{example['merchant']} | "
            f"{example['description']}"
        )

        print(
            "  Prediction: "
            f"{example['category']}"
        )

        print(
            "  Confidence: "
            f"{example['confidence']:.2%}"
        )

        print(
            "  Review required: "
            f"{example['review_required']}"
        )

    print()
    print(
        "Classification report:"
    )

    test_predictions = (
        pipeline.predict(
            test["text"]
        )
    )

    print(
        classification_report(
            test["category"],
            test_predictions,
            labels=labels,
            zero_division=0,
        )
    )

    if previous_metrics:
        print()
        print(
            "PREVIOUS MODEL"
        )
        print(
            "--------------"
        )

        print(
            "Version: "
            f"{previous_metrics.get(
                'model_version'
            )}"
        )

        if (
            "accuracy"
            in previous_metrics
        ):
            print(
                "Accuracy: "
                f"{previous_metrics[
                    'accuracy'
                ]:.4f}"
            )

            print(
                "Macro F1: "
                f"{previous_metrics[
                    'macro_f1'
                ]:.4f}"
            )

            print(
                "Weighted F1: "
                f"{previous_metrics[
                    'weighted_f1'
                ]:.4f}"
            )

    print()
    print(
        "Model saved to:"
    )
    print(
        MODEL_FILE
    )

    print()
    print(
        "Current metrics saved to:"
    )
    print(
        CURRENT_METRICS_FILE
    )

    print()
    print(
        "Comparison saved to:"
    )
    print(
        COMPARISON_FILE
    )


if __name__ == "__main__":
    main()