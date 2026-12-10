from typing import Literal

from pydantic import BaseModel, Field


BudgetCategory = Literal[
    "Food",
    "Transport",
    "Shopping",
    "Subscriptions",
]

BudgetStatus = Literal[
    "not_set",
    "within_limit",
    "near_limit",
    "limit_reached",
    "over_limit",
]


class BudgetUpdateRequest(BaseModel):
    category: BudgetCategory

    # Zero removes the configured limit.
    limit_minor: int = Field(
        ge=0,
        le=1_000_000_000,
        strict=True,
    )


class BudgetItem(BaseModel):
    category: BudgetCategory
    limit_minor: int | None
    spent_minor: int
    remaining_minor: int | None
    usage_percentage: float | None
    status: BudgetStatus


class AccountBudgetResponse(BaseModel):
    account_id: str
    account_name: str
    currency: str

    period_start: str
    period_end: str
    period_days: int = 28
    timezone: str = "UTC"

    budgets: list[BudgetItem]

    data_source: str = "mongodb"
    disclaimer: str
