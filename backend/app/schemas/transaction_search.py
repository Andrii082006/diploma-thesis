from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


SearchPeriod = Literal[
    "last_7_days",
    "last_28_days",
    "last_30_days",
    "last_90_days",
    "last_week",
    "this_month",
    "last_month",
]

SearchCategory = Literal[
    "Food",
    "Transport",
    "Shopping",
    "Subscriptions",
    "Income",
    "Transfer",
    "Uncategorized",
]


class TransactionSearchParameters(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    period: SearchPeriod = "last_28_days"

    category: SearchCategory | None = None

    direction: Literal[
        "all",
        "expense",
        "income",
    ] = "all"

    merchant: str | None = Field(
        default=None,
        min_length=1,
        max_length=80,
    )

    sort: Literal[
        "recent",
        "largest",
        "smallest",
    ] = "recent"

    limit: int = Field(
        default=5,
        ge=1,
        le=10,
    )

    @field_validator("merchant")
    @classmethod
    def normalize_merchant(cls, value):
        if value is None:
            return None

        value = " ".join(value.split())

        if not value:
            raise ValueError("Merchant cannot be empty.")

        return value
