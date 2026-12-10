from datetime import date as Date
from datetime import timedelta
from typing import Literal

from pydantic import (
    BaseModel,
    Field,
    model_validator,
)


class DailyCashflow(BaseModel):
    date: Date

    income_minor: int = Field(
        ge=0,
        le=1_000_000_000_000,
    )

    expense_minor: int = Field(
        ge=0,
        le=1_000_000_000_000,
    )


class ForecastRequest(BaseModel):
    currency: Literal["PLN"] = "PLN"

    as_of: Date

    current_balance_minor: int

    horizon_days: Literal[7, 30] = 30

    history: list[DailyCashflow] = Field(
        max_length=365,
    )

    @model_validator(mode="after")
    def validate_history(self):
        if not self.history:
            return self

        dates = [
            item.date
            for item in self.history
        ]

        if dates[-1] != self.as_of:
            raise ValueError(
                "History must end on the as_of date."
            )

        for previous, current in zip(
            dates,
            dates[1:],
        ):
            if current != previous + timedelta(days=1):
                raise ValueError(
                    "History must contain consecutive "
                    "daily records in chronological order."
                )

        return self


class ForecastPoint(BaseModel):
    date: Date

    predicted_income_minor: int

    predicted_expense_minor: int

    predicted_net_cashflow_minor: int

    predicted_balance_minor: int


class ForecastResponse(BaseModel):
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

    as_of: Date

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
        default_factory=list,
    )

    explanation: list[str] = Field(
        default_factory=list,
    )

    source: Literal[
        "financial-forecasting"
    ] = "financial-forecasting"