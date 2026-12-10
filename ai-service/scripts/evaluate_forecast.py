import json
import random

from datetime import (
    date,
    timedelta,
)

from pathlib import Path

import numpy as np

from app.ml.forecasting import (
    build_targets,
    calculate_cashflow_mae,
    financial_forecaster,
    predict_daily,
)

from app.schemas.forecast import (
    DailyCashflow,
    ForecastRequest,
)


BASE_DIR = (
    Path(__file__)
    .resolve()
    .parents[1]
)

DATA_DIR = BASE_DIR / "data"

ARTIFACT_DIR = BASE_DIR / "artifacts"

REQUEST_FILE = (
    DATA_DIR
    / "forecast_demo_request.json"
)

METRICS_FILE = (
    ARTIFACT_DIR
    / "forecast_metrics.json"
)


RANDOM_SEED = 42

TOTAL_DAYS = 180

TEST_DAYS = 30

INITIAL_BALANCE_MINOR = 1_000_000


def generate_history() -> list[DailyCashflow]:
    randomizer = random.Random(
        RANDOM_SEED
    )

    start_date = date(
        2025,
        1,
        1,
    )

    history = []

    for offset in range(
        TOTAL_DAYS
    ):
        current_date = (
            start_date
            + timedelta(days=offset)
        )

        income = 0

        expense = randomizer.randint(
            1500,
            5000,
        )

        # Monthly salary.
        if current_date.day == 25:
            income += 560000

        # Weekly grocery shopping.
        if current_date.weekday() == 5:
            expense += randomizer.randint(
                10000,
                18000,
            )

        # Monthly rent.
        if current_date.day == 1:
            expense += 180000

        # Monthly subscription.
        if current_date.day == 10:
            expense += 4999

        # Transport expenses.
        if current_date.weekday() < 5:
            expense += randomizer.randint(
                400,
                1200,
            )

        history.append(
            DailyCashflow(
                date=current_date,

                income_minor=income,

                expense_minor=expense,
            )
        )

    return history


def calculate_balance(
    history: list[DailyCashflow],
) -> int:
    balance = INITIAL_BALANCE_MINOR

    for item in history:
        balance += (
            item.income_minor
            - item.expense_minor
        )

    return balance


def calculate_method_metrics(
    *,
    actual: np.ndarray,
    predicted: np.ndarray,
    starting_balance: int,
) -> dict:
    income_mae = float(
        np.abs(
            actual[:, 0]
            - predicted[:, 0]
        ).mean()
    )

    expense_mae = float(
        np.abs(
            actual[:, 1]
            - predicted[:, 1]
        ).mean()
    )

    actual_final_balance = (
        starting_balance
        + actual[:, 0].sum()
        - actual[:, 1].sum()
    )

    predicted_final_balance = (
        starting_balance
        + predicted[:, 0].sum()
        - predicted[:, 1].sum()
    )

    return {
        "income_mae_minor": (
            income_mae
        ),

        "expense_mae_minor": (
            expense_mae
        ),

        "cashflow_mae_minor": (
            calculate_cashflow_mae(
                actual,
                predicted,
            )
        ),

        "actual_final_balance_minor": (
            int(actual_final_balance)
        ),

        "predicted_final_balance_minor": (
            int(predicted_final_balance)
        ),

        "final_balance_error_minor": (
            int(
                abs(
                    actual_final_balance
                    - predicted_final_balance
                )
            )
        ),
    }


def print_metrics(
    title: str,
    metrics: dict,
) -> None:
    print()

    print(title)

    print(
        "-" * len(title)
    )

    print(
        "Income MAE: "
        f"{metrics['income_mae_minor'] / 100:.2f} PLN"
    )

    print(
        "Expense MAE: "
        f"{metrics['expense_mae_minor'] / 100:.2f} PLN"
    )

    print(
        "Cashflow MAE: "
        f"{metrics['cashflow_mae_minor'] / 100:.2f} PLN"
    )

    print(
        "Actual final balance: "
        f"{metrics['actual_final_balance_minor'] / 100:.2f} PLN"
    )

    print(
        "Predicted final balance: "
        f"{metrics['predicted_final_balance_minor'] / 100:.2f} PLN"
    )

    print(
        "Final balance error: "
        f"{metrics['final_balance_error_minor'] / 100:.2f} PLN"
    )


def main() -> None:
    DATA_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    ARTIFACT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    history = generate_history()

    training = history[
        :-TEST_DAYS
    ]

    test = history[
        -TEST_DAYS:
    ]

    current_balance = calculate_balance(
        training
    )

    request = ForecastRequest(
        currency="PLN",

        as_of=training[-1].date,

        current_balance_minor=(
            current_balance
        ),

        horizon_days=30,

        history=training,
    )

    result = financial_forecaster.predict(
        request
    )

    if result.status != "ok":
        raise RuntimeError(
            "The forecast was not generated."
        )

    test_dates = [
        item.date
        for item in test
    ]

    actual = build_targets(
        test
    )

    baseline_predictions = predict_daily(
        method="historical_mean",

        history=training,

        future_dates=test_dates,
    )

    ridge_predictions = predict_daily(
        method="ridge_regression",

        history=training,

        future_dates=test_dates,
    )

    selected_predictions = np.asarray(
        [
            [
                item.predicted_income_minor,
                item.predicted_expense_minor,
            ]
            for item in result.points
        ],

        dtype=float,
    )

    baseline_metrics = (
        calculate_method_metrics(
            actual=actual,

            predicted=baseline_predictions,

            starting_balance=current_balance,
        )
    )

    ridge_metrics = (
        calculate_method_metrics(
            actual=actual,

            predicted=ridge_predictions,

            starting_balance=current_balance,
        )
    )

    selected_metrics = (
        calculate_method_metrics(
            actual=actual,

            predicted=selected_predictions,

            starting_balance=current_balance,
        )
    )

    # Validate insufficient-history behavior.
    short_request = ForecastRequest(
        currency="PLN",

        as_of=training[-1].date,

        current_balance_minor=(
            current_balance
        ),

        horizon_days=7,

        history=training[-7:],
    )

    short_result = (
        financial_forecaster.predict(
            short_request
        )
    )

    assert (
        short_result.status
        == "insufficient_history"
    )

    assert (
        len(short_result.points)
        == 0
    )

    # Validate balance consistency.
    assert (
        result.projected_balance_minor
        ==
        current_balance
        + result.projected_income_minor
        - result.projected_expense_minor
    )

    assert (
        len(result.points)
        == 30
    )

    assert (
        result.points[0].date
        == test[0].date
    )

    assert (
        result.points[-1].date
        == test[-1].date
    )

    metrics = {
        "model_version": (
            result.model_version
        ),

        "dataset_type": "synthetic",

        "random_seed": RANDOM_SEED,

        "training_days": len(training),

        "test_days": len(test),

        "selected_method": result.method,

        "backtest_folds": (
            result.backtest_folds
        ),

        "validation": {
            "baseline_mae_minor": (
                result.baseline_mae_minor
            ),

            "ridge_mae_minor": (
                result.ridge_mae_minor
            ),

            "selected_mae_minor": (
                result.validation_mae_minor
            ),
        },

        "test": {
            "historical_mean": (
                baseline_metrics
            ),

            "ridge_regression": (
                ridge_metrics
            ),

            "selected_method": (
                selected_metrics
            ),
        },
    }

    with REQUEST_FILE.open(
        "w",
        encoding="utf-8",
    ) as file:
        file.write(
            request.model_dump_json(
                indent=2
            )
        )

    with METRICS_FILE.open(
        "w",
        encoding="utf-8",
    ) as file:
        json.dump(
            metrics,
            file,
            indent=2,
        )

    print()

    print(
        "Financial Forecast Evaluation"
    )

    print(
        "============================="
    )

    print(
        "Model version: "
        f"{result.model_version}"
    )

    print(
        f"Training days: {len(training)}"
    )

    print(
        f"Test days: {len(test)}"
    )

    print(
        f"Backtest folds: {result.backtest_folds}"
    )

    print()

    print(
        "MODEL SELECTION"
    )

    print(
        "---------------"
    )

    print(
        "Historical mean validation MAE: "
        f"{result.baseline_mae_minor / 100:.2f} PLN"
    )

    print(
        "Ridge Regression validation MAE: "
        f"{result.ridge_mae_minor / 100:.2f} PLN"
    )

    print(
        f"Selected method: {result.method}"
    )

    print_metrics(
        "HISTORICAL MEAN - TEST SET",
        baseline_metrics,
    )

    print_metrics(
        "RIDGE REGRESSION - TEST SET",
        ridge_metrics,
    )

    print_metrics(
        "SELECTED METHOD - TEST SET",
        selected_metrics,
    )

    print()

    print(
        "Insufficient history test: PASSED"
    )

    print(
        "Balance consistency test: PASSED"
    )

    print(
        "Forecast dates test: PASSED"
    )

    print()

    print(
        f"Demo request saved to: {REQUEST_FILE}"
    )

    print(
        f"Metrics saved to: {METRICS_FILE}"
    )


if __name__ == "__main__":
    main()