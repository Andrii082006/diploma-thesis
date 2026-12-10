from datetime import datetime, time, timedelta, timezone
from typing import Literal

from bson import ObjectId
from pydantic import ValidationError

from app.repositories.banking import (
    get_account_for_user,
    get_transactions_collection,
)

from app.schemas.forecast import (
    AccountForecastResponse,
    AIServiceForecastResponse,
    DailyCashflow,
    ForecastRequest,
)

from app.services.ai_client import (
    AIServiceResponseError,
    post_ai_service,
)


MAX_HISTORY_DAYS = 365


class ForecastAccountNotFoundError(RuntimeError):
    pass


class ForecastUnsupportedCurrencyError(RuntimeError):
    pass


class ForecastDataChangedError(RuntimeError):
    pass


class ForecastInvalidHistoryError(RuntimeError):
    pass


def to_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(
            tzinfo=timezone.utc
        )

    return value.astimezone(
        timezone.utc
    )


async def get_account_forecast(
    *,
    user_id: ObjectId,
    account_id: str,
    horizon_days: Literal[7, 30],
) -> AccountForecastResponse:

    account = await get_account_for_user(
        account_id=account_id,
        user_id=user_id,
    )

    if account is None:
        raise ForecastAccountNotFoundError(
            "Account not found."
        )

    if account["currency"] != "PLN":
        raise ForecastUnsupportedCurrencyError(
            "Forecasting currently supports PLN accounts only."
        )

    today = datetime.now(
        timezone.utc
    ).date()

    as_of = today - timedelta(days=1)

    today_start = datetime.combine(
        today,
        time.min,
        tzinfo=timezone.utc,
    )

    tomorrow_start = today_start + timedelta(days=1)

    earliest_allowed_date = (
        today - timedelta(days=MAX_HISTORY_DAYS)
    )

    live_balance = int(
        account["balance_minor"]
    )

    collection = get_transactions_collection()

    transaction_filter = {
        "user_id": user_id,
        "account_id": account["_id"],
        "status": "completed",
    }

    # Find the beginning of the available
    # completed transaction history.

    oldest_transaction = await collection.find_one(
        {
            **transaction_filter,

            "booked_at": {
                "$lt": today_start,
            },
        },

        projection={
            "_id": 0,
            "booked_at": 1,
        },

        sort=[
            ("booked_at", 1),
        ],
    )

    history_start = None

    if oldest_transaction is not None:
        first_transaction_date = to_utc(
            oldest_transaction["booked_at"]
        ).date()

        history_start = max(
            first_transaction_date,
            earliest_allowed_date,
        )

    # Do not invent historical days before
    # the earliest available transaction.

    daily_cashflow = {}

    if history_start is not None:
        current_date = history_start

        while current_date <= as_of:
            daily_cashflow[current_date] = {
                "income_minor": 0,
                "expense_minor": 0,
            }

            current_date += timedelta(days=1)

    query_start = datetime.combine(
        history_start or today,
        time.min,
        tzinfo=timezone.utc,
    )

    cursor = collection.find(
        {
            **transaction_filter,

            "booked_at": {
                "$gte": query_start,
            },
        },

        projection={
            "_id": 0,
            "amount_minor": 1,
            "booked_at": 1,
        },
    )

    today_net_cashflow = 0

    async for transaction in cursor:
        booked_at = to_utc(
            transaction["booked_at"]
        )

        transaction_date = booked_at.date()

        amount = int(
            transaction["amount_minor"]
        )

        if booked_at >= tomorrow_start:
            raise ForecastInvalidHistoryError(
                "Completed future-dated transactions "
                "were found in the account history."
            )

        if transaction_date == today:
            today_net_cashflow += amount

            continue

        if transaction_date not in daily_cashflow:
            continue

        if amount > 0:
            daily_cashflow[
                transaction_date
            ]["income_minor"] += amount

        elif amount < 0:
            daily_cashflow[
                transaction_date
            ]["expense_minor"] += abs(amount)

    # Recheck the account to detect changes
    # that happened while reading the history.

    latest_account = await get_account_for_user(
        account_id=account_id,
        user_id=user_id,
    )

    if latest_account is None:
        raise ForecastAccountNotFoundError(
            "Account not found."
        )

    if (
        latest_account["balance_minor"] != live_balance

        or latest_account.get("updated_at")
        != account.get("updated_at")
    ):
        raise ForecastDataChangedError(
            "Account data changed during forecast "
            "preparation. Please try again."
        )

    # Reconstruct the balance at the end of yesterday.
    # This assumes completed transactions are already
    # reflected in the materialized account balance.

    starting_balance = (
        live_balance - today_net_cashflow
    )

    history = [
        DailyCashflow(
            date=day,

            income_minor=values[
                "income_minor"
            ],

            expense_minor=values[
                "expense_minor"
            ],
        )

        for day, values in sorted(
            daily_cashflow.items()
        )
    ]

    request = ForecastRequest(
        currency="PLN",

        as_of=as_of,

        current_balance_minor=starting_balance,

        horizon_days=horizon_days,

        history=history,
    )

    # Send aggregated daily cashflows only.
    # User identifiers, account identifiers and
    # merchant descriptions stay in the backend.

    data = await post_ai_service(
        path="/api/v1/models/forecast/predict",

        payload=request.model_dump(
            mode="json"
        ),
    )

    try:
        prediction = (
            AIServiceForecastResponse.model_validate(
                data
            )
        )

    except ValidationError as error:
        raise AIServiceResponseError(
            "The AI service returned "
            "an invalid forecast response."
        ) from error

    if (
        prediction.currency != request.currency

        or prediction.as_of != request.as_of

        or prediction.horizon_days != request.horizon_days

        or prediction.current_balance_minor
        != request.current_balance_minor
    ):
        raise AIServiceResponseError(
            "The AI service returned inconsistent "
            "forecast parameters."
        )

    if prediction.status == "ok":
        if len(prediction.points) != horizon_days:
            raise AIServiceResponseError(
                "The AI service returned an invalid "
                "number of forecast points."
            )

        if prediction.projected_balance_minor is None:
            raise AIServiceResponseError(
                "The projected balance is missing."
            )

        expected_balance = starting_balance

        total_income = 0

        total_expense = 0

        for index, point in enumerate(
            prediction.points,
            start=1,
        ):
            expected_date = (
                as_of + timedelta(days=index)
            )

            if point.date != expected_date:
                raise AIServiceResponseError(
                    "The forecast contains invalid dates."
                )

            if (
                point.predicted_income_minor < 0

                or point.predicted_expense_minor < 0
            ):
                raise AIServiceResponseError(
                    "The forecast contains negative "
                    "income or expense values."
                )

            net_cashflow = (
                point.predicted_income_minor
                - point.predicted_expense_minor
            )

            expected_balance += net_cashflow

            total_income += point.predicted_income_minor

            total_expense += point.predicted_expense_minor

            if (
                point.predicted_net_cashflow_minor
                != net_cashflow

                or point.predicted_balance_minor
                != expected_balance
            ):
                raise AIServiceResponseError(
                    "The forecast contains inconsistent "
                    "cashflow or balance calculations."
                )

        if (
            prediction.projected_balance_minor
            != expected_balance

            or prediction.projected_income_minor
            != total_income

            or prediction.projected_expense_minor
            != total_expense

            or prediction.projected_net_cashflow_minor
            != total_income - total_expense
        ):
            raise AIServiceResponseError(
                "The forecast summary does not match "
                "the daily forecast points."
            )

    explanation = [
        *prediction.explanation,

        (
            "Transaction history was retrieved "
            "from MongoDB for the selected account."
        ),

        (
            "Only completed transactions were "
            "included in the historical cashflows."
        ),

        (
            "Days without recorded transactions "
            "inside the available history were "
            "represented as zero cashflow."
        ),

        (
            "The forecast starts from the balance "
            "at the end of the last complete UTC day."
        ),

        (
            "Positive and negative account cashflows "
            "include transfers. They are not necessarily "
            "economic income and consumption expenses."
        ),
    ]

    return AccountForecastResponse(
        **prediction.model_dump(
            exclude={"explanation"}
        ),

        account_id=str(
            account["_id"]
        ),

        account_name=account["name"],

        history_start=history_start,

        live_balance_minor=live_balance,

        today_net_cashflow_minor=today_net_cashflow,

        explanation=explanation,
    )