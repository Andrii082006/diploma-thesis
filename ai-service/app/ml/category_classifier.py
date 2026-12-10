from pathlib import Path
from typing import Any

import joblib

from app.core.config import (
    settings,
)


class CategoryClassifier:
    def __init__(
        self,
    ) -> None:
        self.pipeline: Any | None = None

        self.metadata: dict[
            str,
            Any,
        ] = {}

        self.model_path: Path = (
            settings.category_model_file
        )

    @property
    def ready(
        self,
    ) -> bool:
        return (
            self.pipeline
            is not None
        )

    @property
    def model_version(
        self,
    ) -> str | None:
        value = self.metadata.get(
            "model_version"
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
        if not self.model_path.exists():
            self.pipeline = None
            self.metadata = {}

            return

        artifact = joblib.load(
            self.model_path
        )

        pipeline = artifact.get(
            "pipeline"
        )

        metadata = artifact.get(
            "metadata"
        )

        if pipeline is None:
            raise RuntimeError(
                "Model artifact does not "
                "contain a pipeline."
            )

        if not isinstance(
            metadata,
            dict,
        ):
            raise RuntimeError(
                "Model artifact does not "
                "contain valid metadata."
            )

        self.pipeline = pipeline
        self.metadata = metadata

    def predict(
        self,
        *,
        merchant: str,
        description: str,
    ) -> dict[str, Any]:
        if not self.ready:
            raise RuntimeError(
                "Category model is not "
                "loaded."
            )

        text = (
            f"{merchant} | "
            f"{description}"
        )

        probabilities = (
            self.pipeline
            .predict_proba(
                [text]
            )[0]
        )

        classifier = (
            self.pipeline
            .named_steps[
                "classifier"
            ]
        )

        classes = (
            classifier.classes_
        )

        ranked = sorted(
            zip(
                classes,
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

        best_probability = float(
            ranked[0][1]
        )

        top_predictions = [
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
        ]

        return {
            "category": (
                best_category
            ),
            "confidence": (
                best_probability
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
            "top_predictions": (
                top_predictions
            ),
        }


category_classifier = (
    CategoryClassifier()
)