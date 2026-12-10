from collections import defaultdict
from datetime import datetime, time, timedelta, timezone

from bson import ObjectId

from app.repositories.banking import (
    get_account_for_user,
    get_transactions_collection,
)

from app.schemas.budget import (
    AccountBudgetResponse,
    BudgetCategory,
    BudgetItem,
    BudgetStatus,
    BudgetUpdateRequest,
)

from app.schemas.recommendation import (
    FinancialRecommendation,
    RecommendationEvidence,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastUnsupportedCurrencyError,
)


BUDGET_CATEGORIES: tuple[BudgetCategory, ...] = (
    "Food",
    "Transport",
    "Shopping",
    "Subscriptions",
)

PERIOD_DAYS = 28
WARNING_THRESHOLD = 80


def get_budget_collection():
    return get_transactions_collection().database[
        "personal_budgets"
    ]


def format_money(amount_minor: int) -> str:
    return f"{amount_minor / 100:,.2f} PLN"


async def get_owned_account(
    user_id: ObjectId,
    account_id: str,
) -> dict:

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
            "Personal budgets currently support PLN accounts only."
        )

    return account


async def get_configured_limits(
    user_id: ObjectId,
    account_id: ObjectId,
) -> dict[str, int]:

    limits: dict[str, int] = {}

    cursor = get_budget_collection().find(
        {
            "user_id": user_id,
            "account_id": account_id,
        }
    )

    async for document in cursor:
        category = document["category"]
        limit_minor = int(document["limit_minor"])

        if (
            category in BUDGET_CATEGORIES
            and limit_minor > 0
        ):
            limits[category] = limit_minor

    return limits


def calculate_budget_items(
    limits: dict[str, int],
    category_totals: dict[str, int],
) -> list[BudgetItem]:

    normalized_totals: dict[str, int] = defaultdict(int)

    for category, amount in category_totals.items():
        normalized_totals[
            category.strip().casefold()
        ] += amount

    items: list[BudgetItem] = []

    for category in BUDGET_CATEGORIES:
        spent = normalized_totals[category.casefold()]

        limit = limits.get(category)

        if limit is None:
            items.append(
                BudgetItem(
                    category=category,
                    limit_minor=None,
                    spent_minor=spent,
                    remaining_minor=None,
                    usage_percentage=None,
                    status="not_set",
                )
            )

            continue

        percentage = spent / limit * 100

        status: BudgetStatus

        if spent > limit:
            status = "over_limit"

        elif spent == limit:
            status = "limit_reached"

        elif percentage >= WARNING_THRESHOLD:
            status = "near_limit"

        else:
            status = "within_limit"

        items.append(
            BudgetItem(
                category=category,
                limit_minor=limit,
                spent_minor=spent,
                remaining_minor=limit - spent,
                usage_percentage=round(percentage, 2),
                status=status,
            )
        )

    return items


async def get_account_budgets(
    *,
    user_id: ObjectId,
    account_id: str,
) -> AccountBudgetResponse:

    account = await get_owned_account(
        user_id,
        account_id,
    )

    today = datetime.now(timezone.utc).date()

    period_start = today - timedelta(days=PERIOD_DAYS)
    period_end = today - timedelta(days=1)

    start_datetime = datetime.combine(
        period_start,
        time.min,
        tzinfo=timezone.utc,
    )

    end_datetime = datetime.combine(
        today,
        time.min,
        tzinfo=timezone.utc,
    )

    category_totals: dict[str, int] = defaultdict(int)

    cursor = get_transactions_collection().find(
        {
            "user_id": user_id,
            "account_id": account["_id"],
            "status": "completed",
            "amount_minor": {"$lt": 0},
            "booked_at": {
                "$gte": start_datetime,
                "$lt": end_datetime,
            },
        },
        projection={
            "_id": 0,
            "category": 1,
            "amount_minor": 1,
        },
    )

    async for transaction in cursor:
        category = str(
            transaction.get("category") or "Uncategorized"
        ).strip()

        category_totals[category] += abs(
            int(transaction["amount_minor"])
        )

    limits = await get_configured_limits(
        user_id,
        account["_id"],
    )

    budgets = calculate_budget_items(
        limits,
        category_totals,
    )

    return AccountBudgetResponse(
        account_id=str(account["_id"]),
        account_name=account["name"],
        currency=account["currency"],
        period_start=period_start.isoformat(),
        period_end=period_end.isoformat(),
        budgets=budgets,
        disclaimer=(
            "Personal budgets use recorded completed outflows "
            "from the previous 28 complete UTC days. "
            "The available transaction history may be incomplete. "
            "Budget limits are educational planning settings, "
            "not restrictions on account transactions."
        ),
    )


async def update_account_budget(
    *,
    user_id: ObjectId,
    account_id: str,
    request: BudgetUpdateRequest,
) -> AccountBudgetResponse:

    account = await get_owned_account(
        user_id,
        account_id,
    )

    collection = get_budget_collection()

    budget_id = (
        f"{account['_id']}:{request.category}"
    )

    query = {
        "_id": budget_id,
        "user_id": user_id,
        "account_id": account["_id"],
    }

    if request.limit_minor == 0:
        await collection.delete_one(query)

    else:
        now = datetime.now(timezone.utc)

        await collection.update_one(
            query,
            {
                "$set": {
                    "category": request.category,
                    "currency": account["currency"],
                    "limit_minor": request.limit_minor,
                    "updated_at": now,
                },
                "$setOnInsert": {
                    "created_at": now,
                },
            },
            upsert=True,
        )

    return await get_account_budgets(
        user_id=user_id,
        account_id=account_id,
    )


async def build_budget_recommendations(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    category_totals: dict[str, int],
) -> list[FinancialRecommendation]:

    limits = await get_configured_limits(
        user_id,
        account_id,
    )

    items = calculate_budget_items(
        limits,
        category_totals,
    )

    recommendations: list[FinancialRecommendation] = []

    for item in items:
        if item.status in (
            "not_set",
            "within_limit",
        ):
            continue

        if (
            item.limit_minor is None
            or item.remaining_minor is None
            or item.usage_percentage is None
        ):
            continue

        reached = item.status in (
            "limit_reached",
            "over_limit",
        )

        if item.status == "over_limit":
            title = f"{item.category} budget exceeded"

            message = (
                f"Recorded {item.category} outflows exceed "
                "your personal budget by "
                f"{format_money(abs(item.remaining_minor))}."
            )

        elif item.status == "limit_reached":
            title = f"{item.category} budget reached"

            message = (
                f"Recorded {item.category} outflows have "
                "reached your personal budget limit."
            )

        else:
            title = f"{item.category} budget approaching limit"

            message = (
                f"Recorded outflows have used "
                f"{item.usage_percentage:.2f}% "
                f"of your personal {item.category} budget."
            )

        recommendations.append(
            FinancialRecommendation(
                id=f"budget-{item.category.lower()}",
                kind=(
                    "budget_limit_reached"
                    if reached
                    else "budget_near_limit"
                ),
                priority="high" if reached else "medium",
                source="category_analysis",
                title=title,
                message=message,
                suggested_action=(
                    "Review recorded category outflows and "
                    "your configured spending limit."
                ),
                evidence=[
                    RecommendationEvidence(
                        label="Category",
                        value=item.category,
                        unit="text",
                    ),
                    RecommendationEvidence(
                        label="Personal budget",
                        value=item.limit_minor,
                        unit="minor",
                    ),
                    RecommendationEvidence(
                        label="Recorded outflows",
                        value=item.spent_minor,
                        unit="minor",
                    ),
                    RecommendationEvidence(
                        label="Remaining budget",
                        value=item.remaining_minor,
                        unit="minor",
                    ),
                    RecommendationEvidence(
                        label="Budget usage",
                        value=item.usage_percentage,
                        unit="percent",
                    ),
                    RecommendationEvidence(
                        label="Analysis period",
                        value=PERIOD_DAYS,
                        unit="days",
                    ),
                ],
            )
        )

    return recommendations
