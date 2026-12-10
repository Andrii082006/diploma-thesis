import re

from datetime import date, datetime, time, timedelta, timezone

from bson import ObjectId

from app.repositories.banking import (
    get_transactions_collection,
)

from app.schemas.intelligent_assistant import (
    AssistantToolResult,
)

from app.schemas.transaction_search import (
    TransactionSearchParameters,
)


SEARCH_VERSION = "transaction-search-1.0.0"


def money(amount: int) -> str:
    return f"{amount / 100:,.2f} PLN"


def utc_midnight(day: date) -> datetime:
    return datetime.combine(
        day,
        time.min,
        tzinfo=timezone.utc,
    )


def resolve_period(
    period: str,
    today: date,
) -> tuple[date, date]:

    rolling_periods = {
        "last_7_days": 7,
        "last_28_days": 28,
        "last_30_days": 30,
        "last_90_days": 90,
    }

    if period in rolling_periods:
        return (
            today - timedelta(days=rolling_periods[period]),
            today,
        )

    if period == "last_week":
        current_monday = today - timedelta(
            days=today.weekday()
        )

        return (
            current_monday - timedelta(days=7),
            current_monday,
        )

    first_of_month = today.replace(day=1)

    if period == "this_month":
        return first_of_month, today

    if period == "last_month":
        previous_month = (
            first_of_month - timedelta(days=1)
        ).replace(day=1)

        return previous_month, first_of_month

    raise ValueError("Unsupported search period.")


def build_transaction_filter(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    parameters: TransactionSearchParameters,
    today: date,
) -> dict:

    start, end = resolve_period(
        parameters.period,
        today,
    )

    query = {
        "user_id": user_id,
        "account_id": account_id,
        "status": "completed",
        "currency": "PLN",
        "booked_at": {
            "$gte": utc_midnight(start),
            "$lt": utc_midnight(end),
        },
    }

    if parameters.direction == "expense":
        query["amount_minor"] = {"$lt": 0}

    elif parameters.direction == "income":
        query["amount_minor"] = {"$gt": 0}

    if parameters.category is not None:
        query["category"] = {
            "$regex": (
                "^" + re.escape(parameters.category) + "$"
            ),
            "$options": "i",
        }

    if parameters.merchant is not None:
        query["merchant"] = {
            "$regex": re.escape(parameters.merchant),
            "$options": "i",
        }

    return query


def build_search_pipeline(
    query: dict,
    parameters: TransactionSearchParameters,
) -> list[dict]:

    if parameters.sort == "largest":
        sort = {
            "absolute_amount": -1,
            "booked_at": -1,
            "_id": -1,
        }

    elif parameters.sort == "smallest":
        sort = {
            "absolute_amount": 1,
            "booked_at": -1,
            "_id": -1,
        }

    else:
        sort = {
            "booked_at": -1,
            "_id": -1,
        }

    return [
        {"$match": query},
        {
            "$project": {
                "_id": 1,
                "merchant": 1,
                "category": 1,
                "amount_minor": 1,
                "booked_at": 1,
                "risk_level": 1,
                "absolute_amount": {
                    "$abs": "$amount_minor"
                },
            }
        },
        {
            "$facet": {
                "totals": [
                    {
                        "$group": {
                            "_id": None,
                            "count": {"$sum": 1},
                            "income_minor": {
                                "$sum": {
                                    "$cond": [
                                        {
                                            "$gt": [
                                                "$amount_minor", 0
                                            ]
                                        },
                                        "$amount_minor",
                                        0,
                                    ]
                                }
                            },
                            "expense_minor": {
                                "$sum": {
                                    "$cond": [
                                        {
                                            "$lt": [
                                                "$amount_minor", 0
                                            ]
                                        },
                                        "$absolute_amount",
                                        0,
                                    ]
                                }
                            },
                        }
                    }
                ],
                "transactions": [
                    {"$sort": sort},
                    {"$limit": parameters.limit},
                    {
                        "$project": {
                            "absolute_amount": 0,
                        }
                    },
                ],
            }
        },
    ]


async def execute_transaction_search(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    parameters: TransactionSearchParameters,
) -> AssistantToolResult:

    today = datetime.now(timezone.utc).date()

    start, end = resolve_period(
        parameters.period,
        today,
    )

    query = build_transaction_filter(
        user_id=user_id,
        account_id=account_id,
        parameters=parameters,
        today=today,
    )

    pipeline = build_search_pipeline(
        query,
        parameters,
    )

    collection = get_transactions_collection()

    cursor = await collection.aggregate(
        pipeline,
        maxTimeMS=5000,
    )

    result = await cursor.to_list(length=1)

    document = result[0] if result else {}

    total_rows = document.get("totals", [])

    totals = total_rows[0] if total_rows else {}

    count = int(totals.get("count", 0))
    income = int(totals.get("income_minor", 0))
    expense = int(totals.get("expense_minor", 0))

    transactions = []

    for row in document.get("transactions", []):

        booked_at = row["booked_at"]

        if booked_at.tzinfo is None:
            booked_at = booked_at.replace(
                tzinfo=timezone.utc
            )

        transactions.append({
            "id": str(row["_id"]),
            "merchant": str(
                row.get("merchant") or "Unknown merchant"
            )[:160],
            "category": str(
                row.get("category") or "Uncategorized"
            )[:100],
            "amount_minor": int(row["amount_minor"]),
            "booked_at": booked_at.isoformat(),
            "risk_level": str(
                row.get("risk_level", "unknown")
            ),
        })

    filters = [
        f"direction: {parameters.direction}",
    ]

    if parameters.category:
        filters.append(
            f"category: {parameters.category}"
        )

    if parameters.merchant:
        filters.append(
            f"merchant contains: {parameters.merchant}"
        )

    summary = (
        f"Transaction search covers {start.isoformat()} "
        f"up to but not including {end.isoformat()} UTC, "
        "using completed transactions only. "
        f"Filters: {'; '.join(filters)}. "
        f"Found {count} matching transaction(s). "
        f"Total recorded inflows: {money(income)}. "
        f"Total recorded outflows: {money(expense)}. "
        f"Net cashflow: {money(income - expense)}. "
        f"Returned {len(transactions)} transaction(s), "
        f"sorted by {parameters.sort}."
    )

    if transactions:
        examples = []

        for item in transactions:

            merchant = " ".join(
                item["merchant"].split()
            )

            examples.append(
                f"{merchant}: "
                f"{money(item['amount_minor'])}"
            )

        summary += (
            " Matching transactions: "
            + "; ".join(examples)
            + "."
        )

    summary += (
        " Totals include all matching transactions, "
        "not only the displayed rows. "
        "Today's incomplete UTC day is excluded. "
        "Recorded history may be incomplete."
    )

    return AssistantToolResult(
        name="transaction_search",
        status="completed",
        title="Transaction search",
        summary=summary,
        data={
            "search_version": SEARCH_VERSION,
            "filters": parameters.model_dump(mode="json"),
            "period_start": start.isoformat(),
            "period_end_exclusive": end.isoformat(),
            "period_days": (end - start).days,
            "matching_count": count,
            "returned_count": len(transactions),
            "income_minor": income,
            "expense_minor": expense,
            "net_cashflow_minor": income - expense,
            "transactions": transactions,
            "currency": "PLN",
            "source": "mongodb",
        },
    )
