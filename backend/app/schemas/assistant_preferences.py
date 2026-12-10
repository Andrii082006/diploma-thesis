from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class AssistantPreferences(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    response_style: Literal["concise", "detailed"] = "concise"
    financial_focus: Literal["balanced", "savings", "budgets", "cashflow", "risk"] = "balanced"
    reserve_minor: int | None = Field(default=None, ge=1, le=1_000_000_000)


class AccountAssistantPreferences(BaseModel):
    account_id: str
    currency: Literal["PLN"] = "PLN"
    preferences: AssistantPreferences


class ReserveCheck(BaseModel):
    kind: Literal["current_balance", "projected_closing_balance", "lowest_projected_balance"]
    balance_minor: int
    difference_minor: int
    status: Literal["below_target", "at_or_above_target"]
    date: str | None = None


class PersonalizationSnapshot(BaseModel):
    preferences: AssistantPreferences
    reserve_checks: list[ReserveCheck] = Field(default_factory=list)
    source: Literal["account_preferences"] = "account_preferences"
