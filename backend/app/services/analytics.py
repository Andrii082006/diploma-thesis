from calendar import monthrange
from datetime import (
    datetime,
    timedelta,
    timezone,
)

from bson import ObjectId

from app.repositories.banking import (
    get_accounts_collection,
    get_transactions_collection,
)
from app.schemas.analytics import (
    AnalyticsResponse,
    CategoryBudgetResponse,
    CategorySpendingResponse,
    DashboardResponse,
    ForecastPreviewResponse,
    InsightResponse,
    MonthlyBudgetResponse,
    RecentTransactionResponse,
)


DEFAULT_CURRENCY = "PLN"

MONTHLY_BUDGET_LIMIT_MINOR = 500000

CATEGORY_BUDGETS_MINOR = {
    "Food": 120000,
    "Transport": 30000,
    "Shopping": 160000,
    "Subscriptions": 10000,
}


async def get_user_accounts(
    user_id: ObjectId,
) -> list[dict]:
    collection = get_accounts_collection()

    cursor = collection.find(
        {
            "user_id": user_id,
        }
    )

    accounts: list[dict] = []

    async for account in cursor:
        accounts.append(account)

    return accounts


async def get_user_transactions(
    *,
    user_id: ObjectId,
    start: datetime | None = None,
    end: datetime | None = None,
) -> list[dict]:
    collection = (
        get_transactions_collection()
    )

    query: dict = {
        "user_id": user_id,
    }

    if start is not None or end is not None:
        booked_at_filter: dict = {}

        if start is not None:
            booked_at_filter["$gte"] = start

        if end is not None:
            booked_at_filter["$lte"] = end

        query["booked_at"] = (
            booked_at_filter
        )

    cursor = collection.find(
        query
    ).sort(
        "booked_at",
        -1,
    )

    transactions: list[dict] = []

    async for transaction in cursor:
        transactions.append(
            transaction
        )

    return transactions


async def get_recent_transactions(
    *,
    user_id: ObjectId,
    limit: int = 5,
) -> list[dict]:
    collection = (
        get_transactions_collection()
    )

    cursor = (
        collection.find(
            {
                "user_id": user_id,
            }
        )
        .sort(
            "booked_at",
            -1,
        )
        .limit(limit)
    )

    transactions: list[dict] = []

    async for transaction in cursor:
        transactions.append(
            transaction
        )

    return transactions


def get_month_bounds(
    now: datetime,
) -> tuple[datetime, datetime]:
    start = datetime(
        now.year,
        now.month,
        1,
        tzinfo=timezone.utc,
    )

    if now.month == 12:
        next_month = datetime(
            now.year + 1,
            1,
            1,
            tzinfo=timezone.utc,
        )
    else:
        next_month = datetime(
            now.year,
            now.month + 1,
            1,
            tzinfo=timezone.utc,
        )

    return start, next_month


def is_internal_transfer(
    transaction: dict,
) -> bool:
    return (
        transaction.get(
            "category",
            "",
        ).lower()
        == "transfer"
    )


def calculate_flow_totals(
    transactions: list[dict],
) -> tuple[int, int]:
    income = 0
    expenses = 0

    for transaction in transactions:
        if is_internal_transfer(
            transaction
        ):
            continue

        amount = transaction[
            "amount_minor"
        ]

        if amount > 0:
            income += amount
        elif amount < 0:
            expenses += abs(amount)

    return income, expenses


def calculate_total_balance(
    accounts: list[dict],
) -> int:
    return sum(
        account.get(
            "balance_minor",
            0,
        )
        for account in accounts
        if account.get("currency")
        == DEFAULT_CURRENCY
    )


def calculate_forecast(
    *,
    total_balance_minor: int,
    monthly_expenses_minor: int,
    now: datetime,
) -> ForecastPreviewResponse:
    days_in_month = monthrange(
        now.year,
        now.month,
    )[1]

    days_elapsed = max(
        now.day,
        1,
    )

    if monthly_expenses_minor > 0:
        expected_expenses = round(
            monthly_expenses_minor
            / days_elapsed
            * days_in_month
        )
    else:
        expected_expenses = 0

    expected_future_expenses = max(
        expected_expenses
        - monthly_expenses_minor,
        0,
    )

    predicted_balance = (
        total_balance_minor
        - expected_future_expenses
    )

    return ForecastPreviewResponse(
        source="prototype_heuristic",
        method=(
            "Current-month spending pace "
            "extrapolation"
        ),
        predicted_balance_minor=(
            predicted_balance
        ),
        expected_monthly_expenses_minor=(
            expected_expenses
        ),
    )


def calculate_category_spending(
    transactions: list[dict],
) -> dict[str, int]:
    categories: dict[str, int] = {}

    for transaction in transactions:
        amount = transaction[
            "amount_minor"
        ]

        if (
            amount >= 0
            or is_internal_transfer(
                transaction
            )
        ):
            continue

        category = transaction.get(
            "category",
            "Other",
        )

        categories[category] = (
            categories.get(
                category,
                0,
            )
            + abs(amount)
        )

    return categories


def build_insights(
    *,
    income_minor: int,
    expenses_minor: int,
    unusual_count: int,
    category_spending: dict[str, int],
) -> list[InsightResponse]:
    insights: list[
        InsightResponse
    ] = []

    if unusual_count > 0:
        insights.append(
            InsightResponse(
                kind="security",
                title=(
                    "Unusual activity detected"
                ),
                message=(
                    f"{unusual_count} transaction"
                    f"{'s' if unusual_count != 1 else ''} "
                    "in the analyzed period "
                    "have elevated anomaly risk."
                ),
            )
        )

    if category_spending:
        top_category = max(
            category_spending,
            key=category_spending.get,
        )

        top_amount = (
            category_spending[
                top_category
            ]
        )

        insights.append(
            InsightResponse(
                kind="spending",
                title=(
                    "Largest spending category"
                ),
                message=(
                    f"{top_category} is currently "
                    f"the largest expense category "
                    f"with {top_amount / 100:.2f} PLN."
                ),
            )
        )

    net = (
        income_minor
        - expenses_minor
    )

    if net >= 0:
        insights.append(
            InsightResponse(
                kind="cash_flow",
                title=(
                    "Positive cash flow"
                ),
                message=(
                    "Income is higher than "
                    "expenses in the analyzed "
                    "period."
                ),
            )
        )
    else:
        insights.append(
            InsightResponse(
                kind="cash_flow",
                title=(
                    "Negative cash flow"
                ),
                message=(
                    "Expenses are currently "
                    "higher than income in the "
                    "analyzed period."
                ),
            )
        )

    return insights


async def build_dashboard(
    user_id: ObjectId,
) -> DashboardResponse:
    now = datetime.now(
        timezone.utc
    )

    month_start, next_month = (
        get_month_bounds(now)
    )

    accounts = await get_user_accounts(
        user_id
    )

    monthly_transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=month_start,
            end=next_month,
        )
    )

    recent_transactions = (
        await get_recent_transactions(
            user_id=user_id,
            limit=5,
        )
    )

    total_balance = (
        calculate_total_balance(
            accounts
        )
    )

    income, expenses = (
        calculate_flow_totals(
            monthly_transactions
        )
    )

    unusual_count = sum(
        1
        for transaction
        in monthly_transactions
        if transaction.get(
            "risk_level"
        )
        == "elevated"
    )

    budget_spent = expenses

    budget_remaining = max(
        MONTHLY_BUDGET_LIMIT_MINOR
        - budget_spent,
        0,
    )

    budget_usage = (
        (
            budget_spent
            / MONTHLY_BUDGET_LIMIT_MINOR
            * 100
        )
        if MONTHLY_BUDGET_LIMIT_MINOR
        else 0
    )

    forecast = calculate_forecast(
        total_balance_minor=(
            total_balance
        ),
        monthly_expenses_minor=(
            expenses
        ),
        now=now,
    )

    category_spending = (
        calculate_category_spending(
            monthly_transactions
        )
    )

    insights = build_insights(
        income_minor=income,
        expenses_minor=expenses,
        unusual_count=unusual_count,
        category_spending=(
            category_spending
        ),
    )

    recent_response = [
        RecentTransactionResponse(
            id=str(
                transaction["_id"]
            ),
            account_id=str(
                transaction[
                    "account_id"
                ]
            ),
            merchant=transaction[
                "merchant"
            ],
            category=transaction[
                "category"
            ],
            amount_minor=transaction[
                "amount_minor"
            ],
            currency=transaction[
                "currency"
            ],
            booked_at=transaction[
                "booked_at"
            ],
            risk_level=transaction[
                "risk_level"
            ],
        )
        for transaction
        in recent_transactions
    ]

    return DashboardResponse(
        currency=DEFAULT_CURRENCY,
        total_balance_minor=(
            total_balance
        ),
        monthly_income_minor=income,
        monthly_expenses_minor=(
            expenses
        ),
        monthly_net_minor=(
            income - expenses
        ),
        unusual_transactions_count=(
            unusual_count
        ),
        budget=MonthlyBudgetResponse(
            limit_minor=(
                MONTHLY_BUDGET_LIMIT_MINOR
            ),
            spent_minor=budget_spent,
            remaining_minor=(
                budget_remaining
            ),
            usage_percentage=round(
                budget_usage,
                2,
            ),
        ),
        forecast=forecast,
        recent_transactions=(
            recent_response
        ),
        insights=insights,
    )


async def build_analytics(
    user_id: ObjectId,
) -> AnalyticsResponse:
    now = datetime.now(
        timezone.utc
    )

    period_start = (
        now - timedelta(days=30)
    )

    accounts = await get_user_accounts(
        user_id
    )

    transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=period_start,
            end=now,
        )
    )

    income, expenses = (
        calculate_flow_totals(
            transactions
        )
    )

    category_spending = (
        calculate_category_spending(
            transactions
        )
    )

    category_responses: list[
        CategorySpendingResponse
    ] = []

    for (
        category,
        amount,
    ) in sorted(
        category_spending.items(),
        key=lambda item: item[1],
        reverse=True,
    ):
        share = (
            amount / expenses * 100
            if expenses > 0
            else 0
        )

        category_responses.append(
            CategorySpendingResponse(
                category=category,
                amount_minor=amount,
                share_percentage=round(
                    share,
                    2,
                ),
            )
        )

    budget_responses: list[
        CategoryBudgetResponse
    ] = []

    for (
        category,
        limit_minor,
    ) in CATEGORY_BUDGETS_MINOR.items():
        spent = category_spending.get(
            category,
            0,
        )

        remaining = max(
            limit_minor - spent,
            0,
        )

        usage = (
            spent
            / limit_minor
            * 100
            if limit_minor > 0
            else 0
        )

        budget_responses.append(
            CategoryBudgetResponse(
                category=category,
                limit_minor=limit_minor,
                spent_minor=spent,
                remaining_minor=remaining,
                usage_percentage=round(
                    usage,
                    2,
                ),
            )
        )

    unusual_count = sum(
        1
        for transaction
        in transactions
        if transaction.get(
            "risk_level"
        )
        == "elevated"
    )

    month_start, next_month = (
        get_month_bounds(now)
    )

    monthly_transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=month_start,
            end=next_month,
        )
    )

    _, monthly_expenses = (
        calculate_flow_totals(
            monthly_transactions
        )
    )

    total_balance = (
        calculate_total_balance(
            accounts
        )
    )

    forecast = calculate_forecast(
        total_balance_minor=(
            total_balance
        ),
        monthly_expenses_minor=(
            monthly_expenses
        ),
        now=now,
    )

    insights = build_insights(
        income_minor=income,
        expenses_minor=expenses,
        unusual_count=unusual_count,
        category_spending=(
            category_spending
        ),
    )

    return AnalyticsResponse(
        currency=DEFAULT_CURRENCY,
        period_label="Last 30 days",
        period_start=period_start,
        period_end=now,
        income_minor=income,
        expenses_minor=expenses,
        net_minor=income - expenses,
        unusual_transactions_count=(
            unusual_count
        ),
        categories=category_responses,
        budgets=budget_responses,
        forecast=forecast,
        insights=insights,
    )