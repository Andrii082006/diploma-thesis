import re

from datetime import datetime, time, timedelta, timezone
from collections import defaultdict

from bson import ObjectId
from app.services.financial_controls import execute_financial_alerts, explicit_alert_query
from app.services.savings_goals import execute_savings_goals, explicit_goal_query

from app.schemas.transaction_search import (
    TransactionSearchParameters,
)

from app.services.what_if_simulation import (
    execute_what_if_simulation,
)

from app.services.transaction_search import (
    execute_transaction_search,
)

from app.repositories.banking import (
    get_account_for_user,
    get_transactions_collection,
)

from app.schemas.intelligent_assistant import (
    AssistantToolName,
    AssistantToolResult,
    IntelligentAssistantResponse,
)

from app.services.ai_client import (
    AIServiceResponseError,
    AIServiceUnavailableError,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastUnsupportedCurrencyError,
    ForecastDataChangedError,
    ForecastInvalidHistoryError,
    get_account_forecast,
)

from app.services.budgets import (
    get_account_budgets,
)

from app.services.recommendations import (
    generate_account_recommendations,
)


ASSISTANT_VERSION = "assistant-2.0.0"

ASSISTANT_TYPE = "rule-based-multi-tool"

DISCLAIMER = (
    "This assistant is an educational prototype using synthetic "
    "financial data. Forecasts are estimates, and anomaly signals "
    "do not confirm fraud. Recorded cashflows may include transfers. "
    "The assistant cannot execute payments or modify accounts."
)


def money(amount_minor: int | float) -> str:
    return f"{amount_minor / 100:,.2f} PLN"


def normalize_message(message: str) -> str:
    return " ".join(
        message.casefold().split()
    )


def matches(message: str, pattern: str) -> bool:
    return re.search(pattern, message) is not None


def detect_intents(
    message: str,
) -> list[AssistantToolName]:

    if explicit_alert_query(message):
        return ["financial_alerts"]

    if explicit_goal_query(message):
        return ["savings_goals"]

    text = normalize_message(message)

    intents: list[AssistantToolName] = []

    forecast_requested = matches(
        text,
        r"\b(forecast|predict|prediction|projected|future|"
        r"next week|next month|next 7 days|next 30 days|"
        r"run out of money|will my balance|negative balance|"
        r"in \d+ days)\b",
    )

    if forecast_requested:
        intents.append("financial_forecast")

    if matches(
        text,
        r"\b(budget|budgets|spending limit|spending limits)\b",
    ):
        intents.append("personal_budgets")

    if matches(
        text,
        r"\b(recommendation|recommendations|advice|"
        r"financial insights|what should i do|"
        r"reduce expenses|reduce spending|save money|"
        r"what can i do)\b",
    ):
        intents.append("recommendations")

    if matches(
        text,
        r"\b(anomaly|anomalies|unusual|suspicious|"
        r"fraud|security|elevated risk)\b",
    ):
        intents.append("anomaly_analysis")

    if matches(
        text,
        r"\b(category|categories|food|shopping|"
        r"transport|subscription|subscriptions|"
        r"groceries|largest expense|largest expenses|"
        r"spend the most)\b",
    ):
        intents.append("category_analysis")

    if matches(
        text,
        r"\b(cashflow|cash flow|income|expenses|"
        r"inflows|outflows|salary|how much did i spend|"
        r"how much did i earn|spending)\b",
    ):
        if not forecast_requested:
            intents.append("cashflow_analysis")

    if matches(
        text,
        r"\b(balance|how much money|account funds)\b",
    ):
        if not forecast_requested or matches(
            text,
            r"\b(current balance|live balance|balance now)\b",
        ):
            intents.append("account_balance")

    if matches(
        text,
        r"\b(analyze my finances|analyse my finances|"
        r"financial overview|financial health|"
        r"financial situation|financial summary)\b",
    ):
        intents.extend([
            "account_balance",
            "cashflow_analysis",
            "personal_budgets",
            "financial_forecast",
            "recommendations",
        ])

    # Preserve order and avoid duplicate tool calls.

    return list(dict.fromkeys(intents))


def detect_horizon(message: str) -> int:
    text = normalize_message(message)

    if matches(text, r"\b(7 days|next week|one week)\b"):
        return 7

    return 30


def unsupported_period(message: str) -> bool:
    text = normalize_message(message)

    values = re.findall(
        r"\b(\d+)\s+days?\b",
        text,
    )

    return any(
        int(value) not in (7, 30)
        for value in values
    )


def suggested_questions(
    intents: list[AssistantToolName],
) -> list[str]:

    questions = [
        (
            "what_if_simulation",
            "What if I spend an additional 2000 PLN?",
        ),
        (
            "transaction_search",
            "Show my five largest expenses.",
        ),
        (
            "financial_forecast",
            "What is my projected balance in 30 days?",
        ),
        (
            "personal_budgets",
            "Which personal budgets have I exceeded?",
        ),
        (
            "recommendations",
            "What are my highest priority recommendations?",
        ),
        (
            "anomaly_analysis",
            "Show my unusual transactions.",
        ),
        (
            "category_analysis",
            "Where do I spend the most money?",
        ),
        (
            "cashflow_analysis",
            "Show my recent income and expenses.",
        ),
    ]

    result = [
        question
        for intent, question in questions
        if intent not in intents
    ]

    return result[:4]


def create_balance_result(
    account: dict,
) -> AssistantToolResult:

    balance = int(account["balance_minor"])

    return AssistantToolResult(
        name="account_balance",
        status="completed",
        title="Current account balance",
        summary=(
            f"Your current balance in {account['name']} "
            f"is {money(balance)}."
        ),
        data={
            "balance_minor": balance,
            "currency": account["currency"],
            "account_name": account["name"],
            "source": "mongodb",
        },
    )


async def read_recent_history(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
) -> dict:

    today = datetime.now(timezone.utc).date()

    start = today - timedelta(days=28)
    end = today - timedelta(days=1)

    start_datetime = datetime.combine(
        start,
        time.min,
        tzinfo=timezone.utc,
    )

    end_datetime = datetime.combine(
        today,
        time.min,
        tzinfo=timezone.utc,
    )

    collection = get_transactions_collection()

    cursor = collection.find(
        {
            "user_id": user_id,
            "account_id": account_id,
            "status": "completed",
            "booked_at": {
                "$gte": start_datetime,
                "$lt": end_datetime,
            },
        },
        projection={
            "_id": 1,
            "merchant": 1,
            "category": 1,
            "amount_minor": 1,
            "booked_at": 1,
            "risk_level": 1,
            "anomaly_score": 1,
            "anomaly_model_version": 1,
            "anomaly_source": 1,
            "explanation": 1,
        },
    ).sort("booked_at", -1)

    income = 0
    expenses = 0
    transaction_count = 0
    anomaly_count = 0

    categories: dict[str, int] = defaultdict(int)

    unusual = []

    async for transaction in cursor:
        transaction_count += 1

        amount = int(transaction["amount_minor"])

        category = str(
            transaction.get("category") or "Uncategorized"
        ).strip() or "Uncategorized"

        if amount > 0:
            income += amount

        elif amount < 0:
            expenses += abs(amount)

            if category.casefold() != "transfer":
                categories[category] += abs(amount)

        model_version = str(
            transaction.get("anomaly_model_version", "")
        )

        is_elevated = (
            transaction.get("risk_level") == "elevated"
            and model_version.startswith("anomaly-")
            and transaction.get("anomaly_source") != "synthetic-seed"
        )

        if is_elevated:
            anomaly_count += 1

            if len(unusual) < 10:
                booked_at = transaction["booked_at"]

                if booked_at.tzinfo is None:
                    booked_at = booked_at.replace(
                        tzinfo=timezone.utc
                    )

                unusual.append({
                    "id": str(transaction["_id"]),
                    "merchant": transaction.get("merchant", ""),
                    "category": category,
                    "amount_minor": amount,
                    "booked_at": booked_at.isoformat(),
                    "anomaly_score": transaction.get(
                        "anomaly_score"
                    ),
                    "model_version": model_version,
                    "explanation": transaction.get(
                        "explanation", []
                    ),
                })

    category_total = sum(categories.values())

    category_items = [
        {
            "category": category,
            "amount_minor": amount,
            "share_percentage": round(
                amount / category_total * 100,
                2,
            ) if category_total else 0,
        }
        for category, amount in sorted(
            categories.items(),
            key=lambda item: (-item[1], item[0]),
        )
    ]

    return {
        "period_start": start.isoformat(),
        "period_end": end.isoformat(),
        "period_days": 28,
        "transaction_count": transaction_count,
        "income_minor": income,
        "expense_minor": expenses,
        "net_cashflow_minor": income - expenses,
        "categories": category_items,
        "unusual_transactions_count": anomaly_count,
        "unusual_transactions": unusual,
        "currency": "PLN",
        "source": "mongodb",
    }


def create_cashflow_result(
    history: dict,
) -> AssistantToolResult:

    income = history["income_minor"]
    expense = history["expense_minor"]
    net = history["net_cashflow_minor"]

    return AssistantToolResult(
        name="cashflow_analysis",
        status="completed",
        title="Recorded cashflow analysis",
        summary=(
            "During the last 28 complete UTC days "
            f"({history['period_start']} to "
            f"{history['period_end']}), recorded inflows "
            f"were {money(income)} and outflows were "
            f"{money(expense)}. Net cashflow was "
            f"{money(net)}. These amounts may include transfers "
            "and the recorded history may be incomplete."
        ),
        data={
            key: history[key]
            for key in (
                "period_start",
                "period_end",
                "period_days",
                "transaction_count",
                "income_minor",
                "expense_minor",
                "net_cashflow_minor",
                "currency",
                "source",
            )
        },
    )


def create_category_result(
    history: dict,
) -> AssistantToolResult:

    categories = history["categories"]

    if categories:
        largest = categories[0]

        summary = (
            "The largest recorded non-transfer outflow "
            "category over the last 28 complete UTC days "
            f"is {largest['category']}, with "
            f"{money(largest['amount_minor'])} "
            f"({largest['share_percentage']:.2f}%). "
            "Category labels may be predicted or predefined."
        )

    else:
        summary = (
            "No categorized non-transfer outflows were "
            "recorded during the analysis period."
        )

    return AssistantToolResult(
        name="category_analysis",
        status="completed",
        title="Spending by category",
        summary=summary,
        data={
            "categories": categories,
            "period_start": history["period_start"],
            "period_end": history["period_end"],
            "currency": "PLN",
            "source": "stored_transaction_categories",
        },
    )


def create_anomaly_result(
    history: dict,
) -> AssistantToolResult:

    count = history["unusual_transactions_count"]

    unusual = history["unusual_transactions"]

    if count > 0:
        details = "; ".join(
            f"{item['merchant']}: "
            f"{money(item['amount_minor'])}"
            for item in unusual[:3]
        )

        summary = (
            f"{count} recorded transaction(s) received "
            "an elevated anomaly signal during the last "
            "28 complete UTC days. "
            f"Recent flagged transactions: {details}. "
            "An anomaly signal does not confirm fraud."
        )

    else:
        summary = (
            "No elevated anomaly signals were found "
            "among the recorded completed transactions "
            "during the last 28 complete UTC days. "
            "This does not establish that every "
            "transaction was evaluated or safe."
        )

    return AssistantToolResult(
        name="anomaly_analysis",
        status="completed",
        title="Transaction anomaly analysis",
        summary=summary,
        data={
            "unusual_transactions_count": count,
            "transactions": unusual,
            "returned_transactions_count": len(unusual),
            "period_start": history["period_start"],
            "period_end": history["period_end"],
            "source": "stored_anomaly_predictions",
        },
    )


async def execute_forecast(
    *,
    user_id: ObjectId,
    account_id: str,
    horizon: int,
) -> AssistantToolResult:

    try:
        forecast = await get_account_forecast(
            user_id=user_id,
            account_id=account_id,
            horizon_days=7 if horizon == 7 else 30,
        )

    except (
        AIServiceUnavailableError,
        AIServiceResponseError,
        ForecastDataChangedError,
        ForecastInvalidHistoryError,
    ):
        return AssistantToolResult(
            name="financial_forecast",
            status="unavailable",
            title="Financial forecast unavailable",
            summary=(
                "The financial forecast could not be generated "
                "at this time. Other historical account analyses "
                "may still be available."
            ),
        )

    if forecast.status == "insufficient_history":
        return AssistantToolResult(
            name="financial_forecast",
            status="insufficient_history",
            title="Not enough forecast history",
            summary=(
                f"Your account has {forecast.history_days} "
                "complete days of history. At least "
                f"{forecast.minimum_history_days} days are "
                "required to generate a forecast."
            ),
            data={
                "history_days": forecast.history_days,
                "minimum_history_days": (
                    forecast.minimum_history_days
                ),
            },
        )

    negative_points = [
        point
        for point in forecast.points
        if point.predicted_balance_minor < 0
    ]

    projected_balance = forecast.projected_balance_minor

    if projected_balance is None:
        return AssistantToolResult(
            name="financial_forecast",
            status="unavailable",
            title="Incomplete financial forecast",
            summary="No projected balance was available.",
        )

    last_date = (
        forecast.points[-1].date
        if forecast.points
        else forecast.as_of
    )

    method_name = (
        "Ridge Regression"
        if forecast.method == "ridge_regression"
        else "Historical mean"
    )

    summary = (
        f"Using {method_name} and "
        f"{forecast.history_days} complete days of history, "
        f"your {horizon}-day projected closing balance "
        f"on {last_date} is {money(projected_balance)}. "
    )

    if negative_points:
        summary += (
            "The first negative predicted closing balance "
            f"occurs on {negative_points[0].date}. "
            "Review upcoming payments and expected inflows."
        )

    else:
        summary += (
            "None of the predicted daily closing balances "
            "falls below zero during the forecast period."
        )

    return AssistantToolResult(
        name="financial_forecast",
        status="completed",
        title="AI financial forecast",
        summary=summary,
        data={
            "model_version": forecast.model_version,
            "method": forecast.method,
            "history_days": forecast.history_days,
            "horizon_days": forecast.horizon_days,
            "as_of": forecast.as_of.isoformat(),
            "starting_balance_minor": (
                forecast.current_balance_minor
            ),
            "projected_balance_minor": (
                forecast.projected_balance_minor
            ),
            "projected_income_minor": (
                forecast.projected_income_minor
            ),
            "projected_expense_minor": (
                forecast.projected_expense_minor
            ),
            "projected_net_cashflow_minor": (
                forecast.projected_net_cashflow_minor
            ),
            "validation_mae_minor": (
                forecast.validation_mae_minor
            ),
            "first_negative_date": (
                negative_points[0].date.isoformat()
                if negative_points
                else None
            ),
            "points": [
                point.model_dump(mode="json")
                for point in forecast.points
            ],
            "currency": forecast.currency,
            "source": "financial-forecasting",
        },
    )


async def execute_budgets(
    *,
    user_id: ObjectId,
    account_id: str,
) -> AssistantToolResult:

    result = await get_account_budgets(
        user_id=user_id,
        account_id=account_id,
    )

    configured = [
        item
        for item in result.budgets
        if item.limit_minor is not None
    ]

    warnings = [
        item
        for item in configured
        if item.status in (
            "over_limit",
            "limit_reached",
            "near_limit",
        )
    ]

    if not configured:
        summary = (
            "No personal budget limits have been configured "
            "for this account."
        )

    elif not warnings:
        summary = (
            "None of the configured personal budgets has "
            "reached the 80% warning threshold in the current "
            "28-day analysis window."
        )

    else:
        lines = []

        for item in warnings:
            if (
                item.status == "over_limit"
                and item.remaining_minor is not None
            ):
                lines.append(
                    f"{item.category} exceeds its limit by "
                    f"{money(abs(item.remaining_minor))}."
                )

            elif item.status == "limit_reached":
                lines.append(
                    f"{item.category} has reached its limit."
                )

            else:
                lines.append(
                    f"{item.category} has used "
                    f"{item.usage_percentage:.2f}% of its limit."
                )

        summary = " ".join(lines)

    return AssistantToolResult(
        name="personal_budgets",
        status="completed",
        title="Personal budget analysis",
        summary=summary,
        data=result.model_dump(mode="json"),
    )


async def execute_recommendations(
    *,
    user_id: ObjectId,
    account_id: str,
) -> AssistantToolResult:

    result = await generate_account_recommendations(
        user_id=user_id,
        account_id=account_id,
    )

    active = [
        item
        for item in result.recommendations
        if item.feedback != "dismissed"
    ]

    if active:
        summary = (
            f"The recommendation engine returned "
            f"{len(active)} active insight(s). "
            " ".join(
                f"{item.title}: {item.suggested_action}"
                for item in active[:4]
            )
        )

    else:
        summary = (
            "There are no currently visible "
            "recommendations for this account."
        )

    if result.forecast_status != "ok":
        summary += (
            " Forecast-based recommendations could "
            "not be fully evaluated."
        )

    return AssistantToolResult(
        name="recommendations",
        status=(
            "completed"
            if result.forecast_status == "ok"
            else "unavailable"
            if not active
            else "completed"
        ),
        title="Personalized recommendations",
        summary=summary,
        data={
            "engine_version": result.engine_version,
            "forecast_status": result.forecast_status,
            "recommendations_count": len(active),
            "dismissed_count": (
                len(result.recommendations) - len(active)
            ),
            "recommendations": [
                item.model_dump(mode="json")
                for item in active
            ],
            "source": "recommendation_engine",
        },
    )


async def answer_financial_question(
    *,
    user_id: ObjectId,
    account_id: str,
    message: str,
    selected_tools: list[AssistantToolName] | None = None,
    forecast_horizon: int | None = None,
    transaction_search: TransactionSearchParameters | None = None,
) -> IntelligentAssistantResponse:

    account = await get_account_for_user(
        user_id=user_id,
        account_id=account_id,
    )

    if account is None:
        raise ForecastAccountNotFoundError(
            "Account not found."
        )

    if account["currency"] != "PLN":
        raise ForecastUnsupportedCurrencyError(
            "The assistant currently supports PLN accounts only."
        )

    # None means the deterministic planner should be used.
    # An empty LLM plan must remain empty.

    intents = (
        detect_intents(message)
        if selected_tools is None
        else list(dict.fromkeys(selected_tools))
    )

    allowed_tools = {
        "account_balance",
        "financial_forecast",
        "personal_budgets",
        "recommendations",
        "cashflow_analysis",
        "anomaly_analysis",
        "category_analysis",
        "transaction_search",
        "what_if_simulation",
        "savings_goals",
        "financial_alerts",
    }

    if any(intent not in allowed_tools for intent in intents):
        raise ValueError("Unsupported assistant tool.")

    if forecast_horizon not in (None, 7, 30):
        raise ValueError("Unsupported forecast horizon.")

    tools: list[AssistantToolResult] = []

    history = None

    history_intents = {
        "cashflow_analysis",
        "category_analysis",
        "anomaly_analysis",
    }

    if any(intent in history_intents for intent in intents):
        history = await read_recent_history(
            user_id=user_id,
            account_id=account["_id"],
        )

    for intent in intents:

        if intent == "account_balance":
            tools.append(
                create_balance_result(account)
            )

        elif intent == "financial_forecast":

            if unsupported_period(message):
                tools.append(
                    AssistantToolResult(
                        name="financial_forecast",
                        status="unavailable",
                        title="Unsupported forecast horizon",
                        summary=(
                            "The current forecasting engine "
                            "supports 7-day and 30-day forecasts."
                        ),
                    )
                )

            else:
                tools.append(
                    await execute_forecast(
                        user_id=user_id,
                        account_id=account_id,
                        horizon=(
                            forecast_horizon
                            if forecast_horizon is not None
                            else detect_horizon(message)
                        ),
                    )
                )

        elif intent == "financial_alerts":
            tools.append(await execute_financial_alerts(user_id=user_id, account_id=account_id))

        elif intent == "savings_goals":
            tools.append(await execute_savings_goals(user_id=user_id, account_id=account_id))

        elif intent == "what_if_simulation":

            tools.append(
                await execute_what_if_simulation(
                    question=message,
                    forecast_loader=lambda horizon: execute_forecast(
                        user_id=user_id,
                        account_id=account_id,
                        horizon=horizon,
                    ),
                )
            )

        elif intent == "transaction_search":

            if transaction_search is None:
                raise ValueError(
                    "Missing validated transaction search parameters."
                )

            tools.append(
                await execute_transaction_search(
                    user_id=user_id,
                    account_id=account["_id"],
                    parameters=transaction_search,
                )
            )

        elif intent == "personal_budgets":
            tools.append(
                await execute_budgets(
                    user_id=user_id,
                    account_id=account_id,
                )
            )

        elif intent == "recommendations":
            tools.append(
                await execute_recommendations(
                    user_id=user_id,
                    account_id=account_id,
                )
            )

        elif intent == "cashflow_analysis" and history is not None:
            tools.append(
                create_cashflow_result(history)
            )

        elif intent == "category_analysis" and history is not None:
            tools.append(
                create_category_result(history)
            )

        elif intent == "anomaly_analysis" and history is not None:
            tools.append(
                create_anomaly_result(history)
            )

    if not tools:
        response_status = "unsupported"

        answer = (
            "I can analyze your account balance, recorded "
            "cashflows, spending categories, anomaly signals, "
            "personal budgets, financial forecasts and "
            "recommendations. Please ask a question about "
            "one of these areas."
        )

    else:
        partial = any(
            tool.status != "completed"
            or (
                tool.name == "recommendations"
                and tool.data.get("forecast_status") != "ok"
            )
            for tool in tools
        )

        response_status = (
            "partial" if partial else "completed"
        )

        answer = "\n\n".join(
            tool.summary
            for tool in tools
        )

    return IntelligentAssistantResponse(
        account_id=str(account["_id"]),
        account_name=account["name"],
        currency=account["currency"],
        assistant_version=ASSISTANT_VERSION,
        assistant_type=ASSISTANT_TYPE,
        answer=answer,
        status=response_status,
        intents=intents,
        tools=tools,
        suggested_questions=suggested_questions(intents),
        disclaimer=DISCLAIMER,
    )
