from datetime import date, timedelta
from typing import Literal

import numpy as np

from sklearn.linear_model import Ridge

from app.schemas.forecast import (
    DailyCashflow,
    ForecastPoint,
    ForecastRequest,
    ForecastResponse,
)


FORECAST_VERSION = "forecast-1.0.0"

FORECAST_MODEL_TYPE = (
    "financial_cashflow_forecasting"
)

MINIMUM_HISTORY_DAYS = 14

MINIMUM_RIDGE_TRAINING_DAYS = 60

BASELINE_WINDOW_DAYS = 28

MAX_BACKTEST_FOLDS = 3

RIDGE_ALPHA = 2.0


ForecastMethod = Literal[
    "historical_mean",
    "ridge_regression",
]


def build_calendar_features(
    dates: list[date],
) -> np.ndarray:
    features = []

    for day in dates:
        weekday_features = [
            float(day.weekday() == index)
            for index in range(7)
        ]

        month_day_features = [
            float(day.day == index)
            for index in range(1, 32)
        ]

        weekend_feature = [
            float(day.weekday() >= 5)
        ]

        features.append(
            weekday_features
            + month_day_features
            + weekend_feature
        )

    return np.asarray(
        features,
        dtype=float,
    )


def build_targets(
    history: list[DailyCashflow],
) -> np.ndarray:
    return np.asarray(
        [
            [
                item.income_minor,
                item.expense_minor,
            ]
            for item in history
        ],
        dtype=float,
    )


def predict_historical_mean(
    history: list[DailyCashflow],
    future_dates: list[date],
) -> np.ndarray:
    recent_history = history[
        -BASELINE_WINDOW_DAYS:
    ]

    targets = build_targets(
        recent_history
    )

    average = targets.mean(
        axis=0
    )

    predictions = np.tile(
        average,
        (len(future_dates), 1),
    )

    return np.maximum(
        predictions,
        0.0,
    )


def predict_ridge(
    history: list[DailyCashflow],
    future_dates: list[date],
) -> np.ndarray:
    training_dates = [
        item.date
        for item in history
    ]

    x_train = build_calendar_features(
        training_dates
    )

    y_train = build_targets(
        history
    )

    x_future = build_calendar_features(
        future_dates
    )

    model = Ridge(
        alpha=RIDGE_ALPHA,
        fit_intercept=True,
    )

    model.fit(
        x_train,
        y_train,
    )

    predictions = model.predict(
        x_future
    )

    return np.maximum(
        predictions,
        0.0,
    )


def predict_daily(
    *,
    method: ForecastMethod,
    history: list[DailyCashflow],
    future_dates: list[date],
) -> np.ndarray:
    if not history:
        raise ValueError(
            "Forecast history cannot be empty."
        )

    if method == "ridge_regression":
        predictions = predict_ridge(
            history,
            future_dates,
        )

    elif method == "historical_mean":
        predictions = predict_historical_mean(
            history,
            future_dates,
        )

    else:
        raise ValueError(
            f"Unsupported method: {method}"
        )

    return np.rint(
        predictions
    ).astype(np.int64)


def calculate_cashflow_mae(
    actual: np.ndarray,
    predicted: np.ndarray,
) -> float:
    absolute_errors = np.abs(
        actual - predicted
    )

    daily_errors = absolute_errors.sum(
        axis=1
    )

    return float(
        daily_errors.mean()
    )


def run_backtest(
    *,
    history: list[DailyCashflow],
    horizon_days: int,
) -> dict:
    history_days = len(history)

    available_folds = (
        history_days
        - MINIMUM_RIDGE_TRAINING_DAYS
    ) // horizon_days

    folds = min(
        MAX_BACKTEST_FOLDS,
        available_folds,
    )

    if folds < 2:
        return {
            "method": "historical_mean",
            "folds": 0,
            "baseline_mae_minor": None,
            "ridge_mae_minor": None,
            "validation_mae_minor": None,
        }

    baseline_errors = []
    ridge_errors = []

    for fold in range(folds):
        validation_start = (
            history_days
            - (folds - fold) * horizon_days
        )

        validation_end = (
            validation_start
            + horizon_days
        )

        training = history[
            :validation_start
        ]

        validation = history[
            validation_start:validation_end
        ]

        validation_dates = [
            item.date
            for item in validation
        ]

        actual = build_targets(
            validation
        )

        baseline_predictions = predict_daily(
            method="historical_mean",
            history=training,
            future_dates=validation_dates,
        )

        ridge_predictions = predict_daily(
            method="ridge_regression",
            history=training,
            future_dates=validation_dates,
        )

        baseline_errors.append(
            calculate_cashflow_mae(
                actual,
                baseline_predictions,
            )
        )

        ridge_errors.append(
            calculate_cashflow_mae(
                actual,
                ridge_predictions,
            )
        )

    baseline_mae = float(
        np.mean(baseline_errors)
    )

    ridge_mae = float(
        np.mean(ridge_errors)
    )

    if ridge_mae < baseline_mae:
        method = "ridge_regression"
        selected_mae = ridge_mae

    else:
        method = "historical_mean"
        selected_mae = baseline_mae

    return {
        "method": method,
        "folds": folds,

        "baseline_mae_minor": (
            baseline_mae
        ),

        "ridge_mae_minor": (
            ridge_mae
        ),

        "validation_mae_minor": (
            selected_mae
        ),
    }


class FinancialForecaster:
    @property
    def ready(self) -> bool:
        return True

    @property
    def model_version(self) -> str:
        return FORECAST_VERSION

    def predict(
        self,
        request: ForecastRequest,
    ) -> ForecastResponse:
        history = request.history

        history_days = len(
            history
        )

        common = {
            "model_version": (
                FORECAST_VERSION
            ),

            "model_type": (
                FORECAST_MODEL_TYPE
            ),

            "currency": (
                request.currency
            ),

            "as_of": (
                request.as_of
            ),

            "horizon_days": (
                request.horizon_days
            ),

            "history_days": (
                history_days
            ),

            "minimum_history_days": (
                MINIMUM_HISTORY_DAYS
            ),

            "current_balance_minor": (
                request.current_balance_minor
            ),
        }

        if history_days < MINIMUM_HISTORY_DAYS:
            return ForecastResponse(
                status="insufficient_history",
                **common,

                explanation=[
                    (
                        "At least 14 complete days of "
                        "transaction history are required."
                    ),
                    (
                        "No forecast was generated because "
                        "the available history is insufficient."
                    ),
                ],
            )

        backtest = run_backtest(
            history=history,

            horizon_days=(
                request.horizon_days
            ),
        )

        method = backtest["method"]

        future_dates = [
            request.as_of
            + timedelta(days=offset)

            for offset in range(
                1,
                request.horizon_days + 1,
            )
        ]

        predictions = predict_daily(
            method=method,
            history=history,
            future_dates=future_dates,
        )

        balance = (
            request.current_balance_minor
        )

        total_income = 0

        total_expense = 0

        points = []

        for day, prediction in zip(
            future_dates,
            predictions,
        ):
            income = int(
                prediction[0]
            )

            expense = int(
                prediction[1]
            )

            net_cashflow = (
                income - expense
            )

            balance += net_cashflow

            total_income += income

            total_expense += expense

            points.append(
                ForecastPoint(
                    date=day,

                    predicted_income_minor=(
                        income
                    ),

                    predicted_expense_minor=(
                        expense
                    ),

                    predicted_net_cashflow_minor=(
                        net_cashflow
                    ),

                    predicted_balance_minor=(
                        balance
                    ),
                )
            )

        explanation = [
            (
                f"The forecast uses {history_days} "
                "complete days of transaction history."
            ),
        ]

        if backtest["folds"] > 0:
            explanation.append(
                (
                    "Historical mean and Ridge Regression "
                    "were compared using chronological "
                    "rolling-origin validation."
                )
            )

            explanation.append(
                (
                    f"The selected method achieved a "
                    "validation cashflow MAE of "
                    f"{backtest['validation_mae_minor'] / 100:.2f} "
                    f"{request.currency} per day."
                )
            )

        else:
            explanation.append(
                (
                    "There is not enough historical data "
                    "for a reliable comparison between "
                    "forecasting methods."
                )
            )

        if method == "ridge_regression":
            explanation.append(
                (
                    "Ridge Regression was selected "
                    "because it achieved a lower validation "
                    "error than the historical baseline."
                )
            )

            explanation.append(
                (
                    "The model uses weekday and "
                    "day-of-month patterns to estimate "
                    "future daily income and expenses."
                )
            )

        else:
            explanation.append(
                (
                    "The historical mean method estimates "
                    "daily cashflow using up to the most "
                    "recent 28 complete days."
                )
            )

        explanation.append(
            (
                "The projected balance is calculated "
                "by adding predicted income and subtracting "
                "predicted expenses from the current balance."
            )
        )

        explanation.append(
            (
                "Forecasts are educational estimates, "
                "not guaranteed future financial outcomes."
            )
        )

        return ForecastResponse(
            status="ok",

            **common,

            method=method,

            projected_balance_minor=(
                balance
            ),

            projected_income_minor=(
                total_income
            ),

            projected_expense_minor=(
                total_expense
            ),

            projected_net_cashflow_minor=(
                total_income
                - total_expense
            ),

            backtest_folds=(
                backtest["folds"]
            ),

            baseline_mae_minor=(
                backtest["baseline_mae_minor"]
            ),

            ridge_mae_minor=(
                backtest["ridge_mae_minor"]
            ),

            validation_mae_minor=(
                backtest["validation_mae_minor"]
            ),

            points=points,

            explanation=explanation,
        )


financial_forecaster = (
    FinancialForecaster()
)