from datetime import datetime
from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    field_validator,
)


class AnomalyPredictionRequest(
    BaseModel
):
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
                "Transaction amount "
                "cannot be zero."
            )

        return value


    @field_validator(
        "category"
    )
    @classmethod
    def normalize_category(
        cls,
        value: str,
    ) -> str:
        return " ".join(
            value
            .strip()
            .split()
        )


class AnomalyPredictionResponse(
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

    explanation: list[
        str
    ]

    source: Literal[
        "category-isolation-forest-hybrid"
    ]