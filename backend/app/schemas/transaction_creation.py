from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    field_validator,
)


class CreateSyntheticTransactionRequest(
    BaseModel
):
    merchant: str = Field(
        min_length=1,
        max_length=100,
    )

    description: str = Field(
        min_length=1,
        max_length=250,
    )

    amount_minor: int = Field(
        ge=-100_000_000,
        le=100_000_000,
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


class CreateSyntheticTransactionResponse(
    BaseModel
):
    id: str
    account_id: str

    merchant: str
    description: str

    amount_minor: int
    currency: str

    category: str
    predicted_category: str

    classification_confidence: float
    classification_model_version: str
    classification_source: str

    review_required: bool
    confidence_threshold: float

    anomaly_category: str

    anomaly_score: float

    risk_level: Literal[
        "normal",
        "elevated",
    ]

    anomaly_threshold: float
    anomaly_model_version: str
    anomaly_source: str

    anomaly_explanation: list[str]

    new_balance_minor: int

    booked_at: str

    message: str