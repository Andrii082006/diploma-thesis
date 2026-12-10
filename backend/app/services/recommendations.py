from collections import defaultdict
from datetime import datetime, time, timedelta, timezone

from bson import ObjectId

from app.repositories.banking import (
    get_account_for_user,
    get_transactions_collection,
)

from app.schemas.recommendation import (
    FinancialRecommendation,
    RecommendationEvidence,
    RecommendationResponse,
)

from app.services.ai_client import (
    AIServiceResponseError,
    AIServiceUnavailableError,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastDataChangedError,
    ForecastInvalidHistoryError,
    ForecastUnsupportedCurrencyError,
    get_account_forecast,
)


from app.services.budgets import build_budget_recommendations


from app.services.recommendation_feedback import (
    attach_recommendation_feedback,
)


ENGINE_VERSION = "recommendation-1.2.0"

ENGINE_TYPE = "rule-based-ml-assisted"

ANALYSIS_DAYS = 28
MINIMUM_HISTORY_DAYS = 14

CATEGORY_SHARE_THRESHOLD = 0.35
CATEGORY_MINIMUM_AMOUNT_MINOR = 10000

SPENDING_GROWTH_THRESHOLD = 0.25
SPENDING_GROWTH_MINIMUM_MINOR = 5000
PREVIOUS_SPENDING_MINIMUM_MINOR = 10000

PRIORITY_ORDER = {
    "high": 0,
    "medium": 1,
    "low": 2,
    "info": 3,
}


def format_money(amount_minor: int) -> str:
    return f"{amount_minor / 100:,.2f} PLN"


def utc_datetime(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def evidence(
    label: str,
    value: int | float | str,
    unit: str,
) -> RecommendationEvidence:
    return RecommendationEvidence(
        label=label,
        value=value,
        unit=unit,
    )


async def generate_account_recommendations(
    *,
    user_id: ObjectId,
    account_id: str,
) -> RecommendationResponse:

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
            "Recommendations currently support PLN accounts only."
        )

    today = datetime.now(timezone.utc).date()

    analysis_end = today - timedelta(days=1)

    analysis_start = today - timedelta(
        days=ANALYSIS_DAYS
    )

    previous_start = today - timedelta(
        days=ANALYSIS_DAYS * 2
    )

    today_start = datetime.combine(
        today,
        time.min,
        tzinfo=timezone.utc,
    )

    previous_start_datetime = datetime.combine(
        previous_start,
        time.min,
        tzinfo=timezone.utc,
    )

    collection = get_transactions_collection()

    transaction_filter = {
        "user_id": user_id,
        "account_id": account["_id"],
        "status": "completed",
    }

    oldest = await collection.find_one(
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
        sort=[("booked_at", 1)],
    )

    oldest_date = (
        utc_datetime(oldest["booked_at"]).date()
        if oldest is not None
        else None
    )

    history_days = (
        min(
            ANALYSIS_DAYS * 2,
            max(0, (today - oldest_date).days),
        )
        if oldest_date is not None
        else 0
    )

    previous_period_available = (
        oldest_date is not None
        and oldest_date <= previous_start
    )

    total_income = 0
    total_expense = 0

    current_spending = 0
    previous_spending = 0

    unusual_count = 0

    category_totals: dict[str, int] = defaultdict(int)

    cursor = collection.find(
        {
            **transaction_filter,
            "booked_at": {
                "$gte": previous_start_datetime,
                "$lt": today_start,
            },
        },
        projection={
            "_id": 0,
            "amount_minor": 1,
            "category": 1,
            "booked_at": 1,
            "risk_level": 1,
            "anomaly_model_version": 1,
            "anomaly_source": 1,
        },
    )

    async for transaction in cursor:
        day = utc_datetime(
            transaction["booked_at"]
        ).date()

        amount = int(
            transaction["amount_minor"]
        )

        category = str(
            transaction.get("category") or "Uncategorized"
        ).strip() or "Uncategorized"

        is_transfer = category.casefold() == "transfer"

        in_current_period = day >= analysis_start

        if not in_current_period:
            if amount < 0 and not is_transfer:
                previous_spending += abs(amount)

            continue

        if amount > 0:
            total_income += amount

        elif amount < 0:
            total_expense += abs(amount)

            if not is_transfer:
                current_spending += abs(amount)

                category_totals[category] += abs(amount)

        anomaly_version = str(
            transaction.get("anomaly_model_version", "")
        )

        if (
            transaction.get("risk_level") == "elevated"
            and anomaly_version.startswith("anomaly-")
            and transaction.get("anomaly_source") != "synthetic-seed"
        ):
            unusual_count += 1

    net_cashflow = total_income - total_expense

    recommendations: list[FinancialRecommendation] = []

    forecast = None
    forecast_status = "unavailable"
    forecast_model_version = None

    try:
        forecast = await get_account_forecast(
            user_id=user_id,
            account_id=account_id,
            horizon_days=30,
        )

        forecast_status = forecast.status
        forecast_model_version = forecast.model_version

    except (
        AIServiceUnavailableError,
        AIServiceResponseError,
        ForecastDataChangedError,
        ForecastInvalidHistoryError,
    ):
        # Historical recommendations remain available
        # when the forecasting service cannot be used.
        forecast_status = "unavailable"

    # RULE 1: Forecasted negative account balance.

    if forecast is not None and forecast.status == "ok":

        negative_points = [
            point
            for point in forecast.points
            if point.predicted_balance_minor < 0
        ]

        if negative_points:
            first_negative = negative_points[0]

            lowest_balance = min(
                point.predicted_balance_minor
                for point in negative_points
            )

            recommendations.append(
                FinancialRecommendation(
                    id="negative-balance",
                    kind="negative_balance",
                    priority="high",
                    source="forecasting",
                    title="Projected negative balance",
                    message=(
                        "The 30-day forecast estimates a negative "
                        f"closing balance on {first_negative.date}. "
                        "The lowest projected balance is "
                        f"{format_money(lowest_balance)}."
                    ),
                    suggested_action=(
                        "Review upcoming payments and expected "
                        "inflows before the projected shortfall."
                    ),
                    evidence=[
                        evidence(
                            "First negative forecast date",
                            first_negative.date.isoformat(),
                            "date",
                        ),
                        evidence(
                            "Lowest projected balance",
                            lowest_balance,
                            "minor",
                        ),
                        evidence(
                            "Forecast horizon",
                            forecast.horizon_days,
                            "days",
                        ),
                    ],
                )
            )

    # RULE 2: Historical negative net cashflow.
    # Require coverage of the entire 28-day window.

    if (
        history_days >= ANALYSIS_DAYS
        and net_cashflow < 0
    ):
        recommendations.append(
            FinancialRecommendation(
                id="negative-cashflow",
                kind="negative_cashflow",
                priority="medium",
                source="cashflow_analysis",
                title="Outflows exceed inflows",
                message=(
                    "During the last 28 complete days, "
                    "account outflows exceeded inflows by "
                    f"{format_money(abs(net_cashflow))}."
                ),
                suggested_action=(
                    "Review recent payments and transfers "
                    "to identify the reasons for the negative "
                    "account cashflow."
                ),
                evidence=[
                    evidence(
                        "Recorded inflows",
                        total_income,
                        "minor",
                    ),
                    evidence(
                        "Recorded outflows",
                        total_expense,
                        "minor",
                    ),
                    evidence(
                        "Net cashflow",
                        net_cashflow,
                        "minor",
                    ),
                ],
            )
        )

    # RULE 3: Concentration of classified outflows.
    # Transfers are excluded from this calculation.

    if (
        history_days >= MINIMUM_HISTORY_DAYS
        and current_spending > 0
        and category_totals
    ):
        largest_category = max(
            sorted(category_totals),
            key=lambda category: category_totals[category],
        )

        category_amount = category_totals[
            largest_category
        ]

        share = category_amount / current_spending

        if (
            share >= CATEGORY_SHARE_THRESHOLD
            and category_amount >= CATEGORY_MINIMUM_AMOUNT_MINOR
        ):
            recommendations.append(
                FinancialRecommendation(
                    id="spending-concentration",
                    kind="spending_concentration",
                    priority="low",
                    source="category_analysis",
                    title=f"High share of {largest_category} outflows",
                    message=(
                        f"{largest_category} represents "
                        f"{share:.1%} of recorded non-transfer "
                        "outflows in the current analysis window."
                    ),
                    suggested_action=(
                        "Review transactions assigned to this "
                        "category and check whether their labels "
                        "and amounts are accurate."
                    ),
                    evidence=[
                        evidence(
                            "Category",
                            largest_category,
                            "text",
                        ),
                        evidence(
                            "Category outflows",
                            category_amount,
                            "minor",
                        ),
                        evidence(
                            "Total non-transfer outflows",
                            current_spending,
                            "minor",
                        ),
                        evidence(
                            "Category share",
                            round(share * 100, 2),
                            "percent",
                        ),
                    ],
                )
            )

    # RULE 4: Spending growth compared with the
    # preceding 28-day period.

    if (
        previous_period_available
        and previous_spending >= PREVIOUS_SPENDING_MINIMUM_MINOR
    ):
        increase = current_spending - previous_spending

        growth = increase / previous_spending

        if (
            growth >= SPENDING_GROWTH_THRESHOLD
            and increase >= SPENDING_GROWTH_MINIMUM_MINOR
        ):
            recommendations.append(
                FinancialRecommendation(
                    id="spending-increase",
                    kind="spending_increase",
                    priority="medium",
                    source="cashflow_analysis",
                    title="Recent spending increase",
                    message=(
                        "Recorded non-transfer outflows increased "
                        f"by {growth:.1%} compared with the "
                        "preceding 28-day period."
                    ),
                    suggested_action=(
                        "Compare recurring and one-time expenses "
                        "across the two periods."
                    ),
                    evidence=[
                        evidence(
                            "Previous period outflows",
                            previous_spending,
                            "minor",
                        ),
                        evidence(
                            "Current period outflows",
                            current_spending,
                            "minor",
                        ),
                        evidence(
                            "Increase",
                            increase,
                            "minor",
                        ),
                        evidence(
                            "Growth",
                            round(growth * 100, 2),
                            "percent",
                        ),
                    ],
                )
            )

    # RULE 5: Previously detected transaction anomalies.

    if unusual_count > 0:
        recommendations.append(
            FinancialRecommendation(
                id="unusual-transactions",
                kind="unusual_transactions",
                priority="high",
                source="anomaly_detection",
                title="Review unusual transactions",
                message=(
                    f"{unusual_count} completed transaction(s) "
                    "received an elevated anomaly signal during "
                    "the last 28 complete days."
                ),
                suggested_action=(
                    "Review these transactions in the account "
                    "history. An anomaly signal does not confirm fraud."
                ),
                evidence=[
                    evidence(
                        "Elevated anomaly signals",
                        unusual_count,
                        "transactions",
                    ),
                    evidence(
                        "Analysis period",
                        ANALYSIS_DAYS,
                        "days",
                    ),
                ],
            )
        )

    # RULE 6: Insufficient historical coverage.

    if history_days < MINIMUM_HISTORY_DAYS:
        recommendations.append(
            FinancialRecommendation(
                id="insufficient-history",
                kind="insufficient_history",
                priority="info",
                source="history_analysis",
                title="Not enough transaction history",
                message=(
                    "More completed transaction history is needed "
                    "for meaningful historical recommendations."
                ),
                suggested_action=(
                    "Use the account over time or generate "
                    "additional synthetic demonstration history."
                ),
                evidence=[
                    evidence(
                        "Available history",
                        history_days,
                        "days",
                    ),
                    evidence(
                        "Minimum history",
                        MINIMUM_HISTORY_DAYS,
                        "days",
                    ),
                ],
            )
        )

    # RULE 7: Informational fallback.
    # Do not claim that the user's finances are safe.

    # Personal budget recommendations.

    recommendations.extend(
        await build_budget_recommendations(
            user_id=user_id,
            account_id=account["_id"],
            category_totals=category_totals,
        )
    )

    if not recommendations:
        recommendations.append(
            FinancialRecommendation(
                id="no-rule-triggered",
                kind="stable_profile",
                priority="info",
                source="history_analysis",
                title="No recommendation rules triggered",
                message=(
                    "None of the currently evaluated recommendation "
                    "rules produced an additional insight."
                ),
                suggested_action=(
                    "Continue reviewing your transaction history. "
                    "This does not guarantee financial stability."
                ),
                evidence=[
                    evidence(
                        "Available history",
                        history_days,
                        "days",
                    ),
                    evidence(
                        "Forecast status",
                        forecast_status,
                        "text",
                    ),
                ],
            )
        )

    recommendations.sort(
        key=lambda item: (
            PRIORITY_ORDER[item.priority],
            item.id,
        )
    )

    recommendations = await attach_recommendation_feedback(
        user_id=user_id,
        account_id=account["_id"],
        recommendations=recommendations,
    )

    return RecommendationResponse(
        account_id=str(account["_id"]),
        account_name=account["name"],
        currency=account["currency"],

        engine_version=ENGINE_VERSION,
        engine_type=ENGINE_TYPE,

        analysis_start=analysis_start,
        analysis_end=analysis_end,
        history_days=history_days,
        previous_period_available=previous_period_available,

        current_balance_minor=int(account["balance_minor"]),

        total_income_minor=total_income,
        total_expense_minor=total_expense,
        net_cashflow_minor=net_cashflow,

        unusual_transactions_count=unusual_count,

        forecast_status=forecast_status,
        forecast_model_version=forecast_model_version,

        recommendations_count=len(recommendations),
        recommendations=recommendations,

        disclaimer=(
            "Educational recommendations based on synthetic account "
            "data, deterministic rules and existing ML predictions. "
            "Stored categories may be incorrect or predefined synthetic "
            "labels. Recorded cashflows may include transfers. "
            "Forecasts are estimates and anomaly signals do not confirm fraud."
        ),
    )