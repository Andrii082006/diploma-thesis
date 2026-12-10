from datetime import datetime
from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    field_validator,
)


class CategoryPredictionRequest(BaseModel):
    merchant: str = Field(
        min_length=1,
        max_length=100,
    )

    description: str = Field(
        min_length=1,
        max_length=250,
    )

    @field_validator(
        "merchant",
        "description",
    )
    @classmethod
    def normalize_text(
        cls,
        value: str,
    ) -> str:
        return " ".join(
            value.strip().split()
        )


class CategoryProbability(BaseModel):
    category: str

    probability: float = Field(
        ge=0,
        le=1,
    )


class AIServiceCategoryPrediction(
    BaseModel
):
    category: str

    confidence: float = Field(
        ge=0,
        le=1,
    )

    model_version: str
    model_type: str

    top_predictions: list[
        CategoryProbability
    ]


class CategoryPredictionResponse(
    BaseModel
):
    category: str

    confidence: float = Field(
        ge=0,
        le=1,
    )

    model_version: str
    model_type: str

    top_predictions: list[
        CategoryProbability
    ]

    review_required: bool

    confidence_threshold: float = Field(
        ge=0,
        le=1,
    )

    source: str


class AnomalyPredictionRequest(BaseModel):
    amount_minor: int

    category: str = Field(
        min_length=1,
        max_length=100,
    )

    booked_at: datetime

    @field_validator(
        "amount_minor"
    )
    @classmethod
    def validate_amount(
        cls,
        value: int,
    ) -> int:
        if value == 0:
            raise ValueError(
                "Transaction amount cannot be zero."
            )

        return value


class AIServiceAnomalyPrediction(
    BaseModel
):
    anomaly_score: float = Field(
        ge=0,
        le=1,
    )

    decision_score: float

    risk_level: Literal[
        "normal",
        "elevated",
    ]

    threshold: float = Field(
        ge=0,
        le=1,
    )

    model_version: str
    model_type: str

    explanation: list[str]

    source: str


class AnomalyPredictionResponse(
    AIServiceAnomalyPrediction
):
    pass