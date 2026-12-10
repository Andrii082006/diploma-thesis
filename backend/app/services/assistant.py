from datetime import (
    datetime,
    timezone,
)

from bson import ObjectId

from app.schemas.assistant import (
    AssistantResponse,
    AssistantToolExecution,
)
from app.services.analytics import (
    calculate_category_spending,
    calculate_flow_totals,
    calculate_total_balance,
    get_month_bounds,
    get_recent_transactions,
    get_user_accounts,
    get_user_transactions,
)


CURRENCY = "PLN"

DISCLAIMER = (
    "This assistant provides read-only "
    "information based on synthetic banking "
    "data. It cannot perform banking actions."
)


CATEGORY_ALIASES = {
    "food": "Food",
    "groceries": "Food",
    "grocery": "Food",
    "transport": "Transport",
    "transportation": "Transport",
    "shopping": "Shopping",
    "subscriptions": "Subscriptions",
    "subscription": "Subscriptions",
}


RESTRICTED_PHRASES = (
    "send money",
    "transfer money",
    "make a transfer",
    "make transfer",
    "pay someone",
    "pay a bill",
    "move money",
    "change my balance",
    "change balance",
    "delete transaction",
    "delete a transaction",
    "block my card",
    "freeze my card",
    "close my account",
)


def format_money(
    amount_minor: int,
    currency: str = CURRENCY,
) -> str:
    amount = (
        abs(amount_minor)
        / 100
    )

    return (
        f"{amount:,.2f} "
        f"{currency}"
    )


def detect_category(
    message: str,
) -> str | None:
    for (
        alias,
        category,
    ) in CATEGORY_ALIASES.items():
        if alias in message:
            return category

    return None


def is_restricted_action(
    message: str,
) -> bool:
    return any(
        phrase in message
        for phrase in RESTRICTED_PHRASES
    )


async def answer_total_balance(
    user_id: ObjectId,
) -> AssistantResponse:
    accounts = await get_user_accounts(
        user_id
    )

    total = calculate_total_balance(
        accounts
    )

    return AssistantResponse(
        answer=(
            "Your current total balance "
            f"is {format_money(total)} "
            f"across {len(accounts)} "
            f"account"
            f"{'' if len(accounts) == 1 else 's'}."
        ),
        intent="balance",
        tool=AssistantToolExecution(
            name="get_total_balance",
            status="completed",
            result_count=len(accounts),
        ),
        data_source="mongodb",
        period="Current balance",
        disclaimer=DISCLAIMER,
    )


async def answer_category_spending(
    *,
    user_id: ObjectId,
    category: str,
    start: datetime,
    end: datetime,
) -> AssistantResponse:
    transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=start,
            end=end,
        )
    )

    category_spending = (
        calculate_category_spending(
            transactions
        )
    )

    amount = category_spending.get(
        category,
        0,
    )

    return AssistantResponse(
        answer=(
            f"You spent "
            f"{format_money(amount)} "
            f"on {category.lower()} "
            "during the current month."
        ),
        intent="category_spending",
        tool=AssistantToolExecution(
            name=(
                "get_spending_by_category"
            ),
            status="completed",
            result_count=sum(
                1
                for transaction
                in transactions
                if (
                    transaction.get(
                        "category"
                    )
                    == category
                    and transaction.get(
                        "amount_minor",
                        0,
                    )
                    < 0
                )
            ),
        ),
        data_source="mongodb",
        period="Current month",
        disclaimer=DISCLAIMER,
    )


async def answer_largest_category(
    *,
    user_id: ObjectId,
    start: datetime,
    end: datetime,
) -> AssistantResponse:
    transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=start,
            end=end,
        )
    )

    category_spending = (
        calculate_category_spending(
            transactions
        )
    )

    if not category_spending:
        return AssistantResponse(
            answer=(
                "There are no expense "
                "transactions in the current "
                "month."
            ),
            intent="largest_category",
            tool=AssistantToolExecution(
                name=(
                    "get_largest_expense_category"
                ),
                status="completed",
                result_count=0,
            ),
            data_source="mongodb",
            period="Current month",
            disclaimer=DISCLAIMER,
        )

    category = max(
        category_spending,
        key=category_spending.get,
    )

    amount = (
        category_spending[
            category
        ]
    )

    return AssistantResponse(
        answer=(
            f"Your largest spending "
            f"category this month is "
            f"{category}, with "
            f"{format_money(amount)} "
            "in expenses."
        ),
        intent="largest_category",
        tool=AssistantToolExecution(
            name=(
                "get_largest_expense_category"
            ),
            status="completed",
            result_count=len(
                category_spending
            ),
        ),
        data_source="mongodb",
        period="Current month",
        disclaimer=DISCLAIMER,
    )


async def answer_unusual_transactions(
    *,
    user_id: ObjectId,
    start: datetime,
    end: datetime,
) -> AssistantResponse:
    transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=start,
            end=end,
        )
    )

    unusual = [
        transaction
        for transaction
        in transactions
        if transaction.get(
            "risk_level"
        )
        == "elevated"
    ]

    if not unusual:
        return AssistantResponse(
            answer=(
                "No elevated-risk "
                "transactions were detected "
                "during the current month."
            ),
            intent="unusual_transactions",
            tool=AssistantToolExecution(
                name=(
                    "find_unusual_transactions"
                ),
                status="completed",
                result_count=0,
            ),
            data_source="mongodb",
            period="Current month",
            disclaimer=DISCLAIMER,
        )

    examples: list[str] = []

    for transaction in unusual[:3]:
        score = round(
            transaction.get(
                "anomaly_score",
                0,
            )
            * 100
        )

        examples.append(
            (
                f"{transaction['merchant']} "
                f"({format_money(
                    transaction[
                        'amount_minor'
                    ],
                    transaction[
                        'currency'
                    ],
                )}, "
                f"risk score {score}%)"
            )
        )

    joined_examples = "; ".join(
        examples
    )

    return AssistantResponse(
        answer=(
            f"I found {len(unusual)} "
            f"elevated-risk transaction"
            f"{'' if len(unusual) == 1 else 's'} "
            f"this month: "
            f"{joined_examples}. "
            "An elevated anomaly score does "
            "not automatically mean fraud."
        ),
        intent="unusual_transactions",
        tool=AssistantToolExecution(
            name=(
                "find_unusual_transactions"
            ),
            status="completed",
            result_count=len(unusual),
        ),
        data_source="mongodb",
        period="Current month",
        disclaimer=DISCLAIMER,
    )


async def answer_income(
    *,
    user_id: ObjectId,
    start: datetime,
    end: datetime,
) -> AssistantResponse:
    transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=start,
            end=end,
        )
    )

    income, _ = (
        calculate_flow_totals(
            transactions
        )
    )

    return AssistantResponse(
        answer=(
            "Your income during the "
            f"current month is "
            f"{format_money(income)}."
        ),
        intent="income",
        tool=AssistantToolExecution(
            name="get_monthly_income",
            status="completed",
        ),
        data_source="mongodb",
        period="Current month",
        disclaimer=DISCLAIMER,
    )


async def answer_expenses(
    *,
    user_id: ObjectId,
    start: datetime,
    end: datetime,
) -> AssistantResponse:
    transactions = (
        await get_user_transactions(
            user_id=user_id,
            start=start,
            end=end,
        )
    )

    _, expenses = (
        calculate_flow_totals(
            transactions
        )
    )

    return AssistantResponse(
        answer=(
            "Your expenses during the "
            f"current month are "
            f"{format_money(expenses)}."
        ),
        intent="expenses",
        tool=AssistantToolExecution(
            name="get_monthly_expenses",
            status="completed",
        ),
        data_source="mongodb",
        period="Current month",
        disclaimer=DISCLAIMER,
    )


async def answer_recent_transactions(
    user_id: ObjectId,
) -> AssistantResponse:
    transactions = (
        await get_recent_transactions(
            user_id=user_id,
            limit=3,
        )
    )

    if not transactions:
        return AssistantResponse(
            answer=(
                "There are no recent "
                "transactions available."
            ),
            intent="recent_transactions",
            tool=AssistantToolExecution(
                name=(
                    "get_recent_transactions"
                ),
                status="completed",
                result_count=0,
            ),
            data_source="mongodb",
            period="Most recent",
            disclaimer=DISCLAIMER,
        )

    items: list[str] = []

    for transaction in transactions:
        amount = transaction[
            "amount_minor"
        ]

        sign = (
            "+"
            if amount > 0
            else "-"
        )

        items.append(
            (
                f"{transaction['merchant']}: "
                f"{sign}"
                f"{format_money(
                    amount,
                    transaction[
                        'currency'
                    ],
                )}"
            )
        )

    return AssistantResponse(
        answer=(
            "Your three most recent "
            "transactions are: "
            + "; ".join(items)
            + "."
        ),
        intent="recent_transactions",
        tool=AssistantToolExecution(
            name=(
                "get_recent_transactions"
            ),
            status="completed",
            result_count=len(
                transactions
            ),
        ),
        data_source="mongodb",
        period="Most recent",
        disclaimer=DISCLAIMER,
    )


async def build_assistant_response(
    *,
    user_id: ObjectId,
    message: str,
) -> AssistantResponse:
    normalized = (
        message
        .strip()
        .lower()
    )

    if is_restricted_action(
        normalized
    ):
        return AssistantResponse(
            answer=(
                "I cannot perform transfers, "
                "payments, balance changes, "
                "card actions or other banking "
                "operations. I can only provide "
                "read-only information about "
                "your synthetic financial data."
            ),
            intent="restricted_action",
            tool=AssistantToolExecution(
                name="restricted_action",
                status="blocked",
            ),
            data_source="none",
            disclaimer=DISCLAIMER,
        )

    now = datetime.now(
        timezone.utc
    )

    month_start, next_month = (
        get_month_bounds(now)
    )

    category = detect_category(
        normalized
    )

    if (
        category is not None
        and any(
            phrase in normalized
            for phrase in (
                "spend",
                "spent",
                "expense",
                "expenses",
                "how much",
            )
        )
    ):
        return await answer_category_spending(
            user_id=user_id,
            category=category,
            start=month_start,
            end=next_month,
        )

    if (
        "largest" in normalized
        or "biggest" in normalized
        or (
            "most" in normalized
            and (
                "spend" in normalized
                or "expense" in normalized
                or "category" in normalized
            )
        )
    ):
        return await answer_largest_category(
            user_id=user_id,
            start=month_start,
            end=next_month,
        )

    if any(
        phrase in normalized
        for phrase in (
            "unusual",
            "suspicious",
            "anomaly",
            "anomalies",
            "elevated risk",
            "risk transaction",
        )
    ):
        return await answer_unusual_transactions(
            user_id=user_id,
            start=month_start,
            end=next_month,
        )

    if (
        "balance" in normalized
        or "how much money" in normalized
    ):
        return await answer_total_balance(
            user_id
        )

    if (
        "income" in normalized
        or "salary" in normalized
    ):
        return await answer_income(
            user_id=user_id,
            start=month_start,
            end=next_month,
        )

    if any(
        phrase in normalized
        for phrase in (
            "total spending",
            "total expenses",
            "how much did i spend",
            "how much have i spent",
            "my expenses",
        )
    ):
        return await answer_expenses(
            user_id=user_id,
            start=month_start,
            end=next_month,
        )

    if (
        "recent transaction"
        in normalized
        or "latest transaction"
        in normalized
    ):
        return await answer_recent_transactions(
            user_id
        )

    return AssistantResponse(
        answer=(
            "I can currently answer "
            "read-only questions about your "
            "balance, monthly income, expenses, "
            "spending categories, unusual "
            "transactions and recent "
            "transactions. For example, ask: "
            "\"What is my total balance?\" or "
            "\"Which transaction looks unusual?\""
        ),
        intent="unsupported",
        tool=None,
        data_source="none",
        disclaimer=DISCLAIMER,
    )