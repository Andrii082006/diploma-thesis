from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    field_validator,
)


AssistantIntent = Literal[
    "balance",
    "category_spending",
    "largest_category",
    "unusual_transactions",
    "income",
    "expenses",
    "recent_transactions",
    "restricted_action",
    "unsupported",
]


class AssistantRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=500,
    )

    @field_validator("message")
    @classmethod
    def normalize_message(
        cls,
        value: str,
    ) -> str:
        normalized = " ".join(
            value.strip().split()
        )

        if not normalized:
            raise ValueError(
                "Message cannot be empty."
            )

        return normalized


class AssistantToolExecution(BaseModel):
    name: str
    status: Literal[
        "completed",
        "blocked",
    ]
    result_count: int | None = None


class AssistantResponse(BaseModel):
    answer: str
    intent: AssistantIntent

    tool: (
        AssistantToolExecution
        | None
    )

    data_source: Literal[
        "mongodb",
        "none",
    ]

    period: str | None = None

    disclaimer: str