import bisect
import math
from datetime import datetime
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from app.core.config import (
    settings,
)


class AnomalyDetector:
    def __init__(
        self,
    ) -> None:
        self.models: dict[
            str,
            Any,
        ] = {}

        self.training_scores: dict[
            str,
            list[
                float
            ],
        ] = {}

        self.training_amounts: dict[
            str,
            list[
                float
            ],
        ] = {}

        self.thresholds: dict[
            str,
            float,
        ] = {}

        self.metadata: dict[
            str,
            Any,
        ] = {}

        self.model_path: Path = (
            settings
            .anomaly_model_file
        )


    @property
    def ready(
        self,
    ) -> bool:
        if not self.models:
            return False

        if not self.training_scores:
            return False

        if not self.training_amounts:
            return False

        if not self.thresholds:
            return False

        for category in self.models:
            if (
                category
                not in self.training_scores
            ):
                return False

            if (
                category
                not in self.training_amounts
            ):
                return False

            if (
                category
                not in self.thresholds
            ):
                return False

        return True


    @property
    def model_version(
        self,
    ) -> str | None:
        value = (
            self.metadata.get(
                "model_version"
            )
        )

        if isinstance(
            value,
            str,
        ):
            return value

        return None


    def load(
        self,
    ) -> None:
        if not (
            self.model_path.exists()
        ):
            self.models = {}
            self.training_scores = {}
            self.training_amounts = {}
            self.thresholds = {}
            self.metadata = {}

            return

        artifact = joblib.load(
            self.model_path
        )

        models = artifact.get(
            "models"
        )

        training_scores = (
            artifact.get(
                "training_decision_scores"
            )
        )

        training_amounts = (
            artifact.get(
                "training_amounts"
            )
        )

        thresholds = artifact.get(
            "thresholds"
        )

        metadata = artifact.get(
            "metadata"
        )

        if not isinstance(
            models,
            dict,
        ):
            raise RuntimeError(
                "Invalid anomaly models."
            )

        if not isinstance(
            training_scores,
            dict,
        ):
            raise RuntimeError(
                "Invalid anomaly "
                "training scores."
            )

        if not isinstance(
            training_amounts,
            dict,
        ):
            raise RuntimeError(
                "Invalid anomaly "
                "training amounts."
            )

        if not isinstance(
            thresholds,
            dict,
        ):
            raise RuntimeError(
                "Invalid anomaly "
                "thresholds."
            )

        if not isinstance(
            metadata,
            dict,
        ):
            raise RuntimeError(
                "Invalid anomaly "
                "metadata."
            )

        self.models = models

        self.training_scores = {
            str(category): sorted(
                float(value)
                for value
                in values
            )
            for (
                category,
                values,
            )
            in training_scores.items()
        }

        self.training_amounts = {
            str(category): sorted(
                abs(
                    float(value)
                )
                for value
                in values
            )
            for (
                category,
                values,
            )
            in training_amounts.items()
        }

        self.thresholds = {
            str(category): float(
                value
            )
            for (
                category,
                value,
            )
            in thresholds.items()
        }

        self.metadata = metadata

        if not self.ready:
            raise RuntimeError(
                "Invalid hybrid anomaly "
                "model artifact."
            )


    def _resolve_category(
        self,
        category: str,
    ) -> str:
        normalized = (
            category.strip()
        )

        if (
            normalized
            in self.models
        ):
            return normalized

        lower = (
            normalized.lower()
        )

        for known in self.models:
            if (
                known.lower()
                == lower
            ):
                return known

        raise RuntimeError(
            "Unsupported anomaly "
            f"category: {category}"
        )


    def _prepare_features(
        self,
        *,
        amount_minor: int,
        booked_at: datetime,
    ) -> pd.DataFrame:
        hour = (
            booked_at.hour
        )

        radians = (
            2
            * math.pi
            * hour
            / 24
        )

        return pd.DataFrame(
            [
                {
                    "amount_log": (
                        math.log1p(
                            abs(
                                amount_minor
                            )
                        )
                    ),

                    "direction": (
                        1
                        if amount_minor > 0
                        else -1
                    ),

                    "hour_sin": (
                        math.sin(
                            radians
                        )
                    ),

                    "hour_cos": (
                        math.cos(
                            radians
                        )
                    ),

                    "is_weekend": (
                        int(
                            booked_at.weekday()
                            >= 5
                        )
                    ),
                }
            ]
        )


    def _isolation_score(
        self,
        *,
        category: str,
        decision_score: float,
    ) -> float:
        values = (
            self.training_scores[
                category
            ]
        )

        count = len(
            values
        )

        index = (
            bisect.bisect_left(
                values,
                decision_score,
            )
        )

        score = (
            count - index
        ) / count

        return float(
            min(
                1.0,
                max(
                    0.0,
                    score,
                ),
            )
        )


    def _amount_score(
        self,
        *,
        category: str,
        amount_minor: int,
    ) -> float:
        values = (
            self.training_amounts[
                category
            ]
        )

        absolute_amount = abs(
            float(
                amount_minor
            )
        )

        index = (
            bisect.bisect_right(
                values,
                absolute_amount,
            )
        )

        score = (
            index
            / len(values)
        )

        return float(
            min(
                1.0,
                max(
                    0.0,
                    score,
                ),
            )
        )


    def _build_explanation(
        self,
        *,
        amount_minor: int,
        category: str,
        booked_at: datetime,
        isolation_score: float,
        amount_score: float,
        anomaly_score: float,
        threshold: float,
    ) -> list[str]:
        explanation: list[
            str
        ] = [
            (
                "The transaction was "
                "evaluated using the "
                f"category-specific "
                f"{category} anomaly "
                "detector."
            ),

            (
                "Isolation Forest "
                "abnormality component: "
                f"{isolation_score:.1%}."
            ),

            (
                "Category-specific amount "
                "percentile component: "
                f"{amount_score:.1%}."
            ),

            (
                "The final anomaly score "
                "is the larger of the "
                "Isolation Forest and "
                "amount-percentile "
                "components."
            ),
        ]

        statistics = (
            self.metadata.get(
                "category_statistics",
                {},
            )
        )

        stats = (
            statistics.get(
                category
            )
        )

        if isinstance(
            stats,
            dict,
        ):
            median = stats.get(
                "median_amount_minor"
            )

            p95 = stats.get(
                "p95_amount_minor"
            )

            maximum = stats.get(
                "maximum_amount_minor"
            )

            absolute_amount = abs(
                amount_minor
            )

            if isinstance(
                median,
                (
                    int,
                    float,
                ),
            ):
                explanation.append(
                    (
                        "Median normal "
                        f"{category} amount "
                        "in training data: "
                        f"{float(median) / 100:.2f} "
                        "PLN."
                    )
                )

            if (
                isinstance(
                    p95,
                    (
                        int,
                        float,
                    ),
                )
                and absolute_amount
                > float(p95)
            ):
                explanation.append(
                    (
                        "The transaction "
                        "amount exceeds the "
                        "95th percentile of "
                        f"normal {category} "
                        "amounts."
                    )
                )

            if (
                isinstance(
                    maximum,
                    (
                        int,
                        float,
                    ),
                )
                and absolute_amount
                > float(maximum)
            ):
                explanation.append(
                    (
                        "The transaction "
                        "amount is higher "
                        "than every normal "
                        f"{category} amount "
                        "used during "
                        "training."
                    )
                )

        if (
            booked_at.hour
            <= 4
        ):
            explanation.append(
                (
                    "The transaction "
                    "occurred during an "
                    "overnight time window."
                )
            )

        if (
            booked_at.weekday()
            >= 5
        ):
            explanation.append(
                (
                    "The transaction "
                    "occurred during the "
                    "weekend."
                )
            )

        if (
            anomaly_score
            >= threshold
        ):
            explanation.append(
                (
                    "The combined anomaly "
                    "score meets the "
                    f"{category} elevated "
                    "risk threshold."
                )
            )
        else:
            explanation.append(
                (
                    "The combined anomaly "
                    "score is below the "
                    f"{category} elevated "
                    "risk threshold."
                )
            )

        explanation.append(
            (
                "An anomaly signal does "
                "not by itself indicate "
                "fraud."
            )
        )

        return explanation


    def predict(
        self,
        *,
        amount_minor: int,
        category: str,
        booked_at: datetime,
    ) -> dict[
        str,
        Any,
    ]:
        if not self.ready:
            raise RuntimeError(
                "Anomaly model is not "
                "loaded."
            )

        resolved_category = (
            self._resolve_category(
                category
            )
        )

        model = (
            self.models[
                resolved_category
            ]
        )

        features = (
            self._prepare_features(
                amount_minor=(
                    amount_minor
                ),
                booked_at=(
                    booked_at
                ),
            )
        )

        decision_score = float(
            model
            .decision_function(
                features
            )[0]
        )

        isolation_score = (
            self._isolation_score(
                category=(
                    resolved_category
                ),
                decision_score=(
                    decision_score
                ),
            )
        )

        amount_score = (
            self._amount_score(
                category=(
                    resolved_category
                ),
                amount_minor=(
                    amount_minor
                ),
            )
        )

        anomaly_score = max(
            isolation_score,
            amount_score,
        )

        threshold = float(
            self.thresholds[
                resolved_category
            ]
        )

        risk_level = (
            "elevated"
            if anomaly_score
            >= threshold
            else "normal"
        )

        explanation = (
            self._build_explanation(
                amount_minor=(
                    amount_minor
                ),

                category=(
                    resolved_category
                ),

                booked_at=(
                    booked_at
                ),

                isolation_score=(
                    isolation_score
                ),

                amount_score=(
                    amount_score
                ),

                anomaly_score=(
                    anomaly_score
                ),

                threshold=(
                    threshold
                ),
            )
        )

        return {
            "anomaly_score": (
                anomaly_score
            ),

            "decision_score": (
                decision_score
            ),

            "risk_level": (
                risk_level
            ),

            "threshold": (
                threshold
            ),

            "model_version": (
                self.metadata[
                    "model_version"
                ]
            ),

            "model_type": (
                self.metadata[
                    "model_type"
                ]
            ),

            "explanation": (
                explanation
            ),

            "source": (
                "category-isolation-"
                "forest-hybrid"
            ),
        }


anomaly_detector = (
    AnomalyDetector()
)