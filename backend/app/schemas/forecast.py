from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class DailyCashflow(BaseModel):
    date: date
    income_minor: int = Field(ge=0)
    expense_minor: int = Field(ge=0)


class ForecastRequest(BaseModel):
    currency: Literal["PLN"] = "PLN"
    as_of: date
    current_balance_minor: int
    horizon_days: Literal[7, 30]
    history: list[DailyCashflow] = Field(
        max_length=365
    )


class ForecastPoint(BaseModel):
    date: date

    predicted_income_minor: int
    predicted_expense_minor: int

    predicted_net_cashflow_minor: int
    predicted_balance_minor: int


class AIServiceForecastResponse(BaseModel):
    status: Literal[
        "ok",
        "insufficient_history",
    ]

    model_version: str
    model_type: str

    method: Literal[
        "historical_mean",
        "ridge_regression",
    ] | None = None

    currency: str
    as_of: date
    horizon_days: int

    history_days: int
    minimum_history_days: int

    current_balance_minor: int

    projected_balance_minor: int | None = None
    projected_income_minor: int | None = None
    projected_expense_minor: int | None = None
    projected_net_cashflow_minor: int | None = None

    backtest_folds: int = 0

    baseline_mae_minor: float | None = None
    ridge_mae_minor: float | None = None
    validation_mae_minor: float | None = None

    points: list[ForecastPoint] = Field(
        default_factory=list
    )

    explanation: list[str] = Field(
        default_factory=list
    )

    source: Literal["financial-forecasting"]


class AccountForecastResponse(AIServiceForecastResponse):
    account_id: str
    account_name: str

    history_start: date | None = None

    live_balance_minor: int

    today_net_cashflow_minor: int

    history_timezone: Literal["UTC"] = "UTC"

    data_source: Literal[
        "mongodb"
    ] = "mongodb"