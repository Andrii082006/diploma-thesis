from datetime import datetime, timezone
from bson import ObjectId

from app.repositories.banking import get_account_for_user, get_transactions_collection
from app.schemas.assistant_preferences import (
    AccountAssistantPreferences, AssistantPreferences, PersonalizationSnapshot, ReserveCheck,
)
from app.services.forecasting import ForecastAccountNotFoundError, ForecastUnsupportedCurrencyError


def preferences_collection():
    return get_transactions_collection().database["assistant_preferences"]


def ownership_filter(user_id: ObjectId, account_id: ObjectId) -> dict:
    return {
        "_id": f"{user_id}:{account_id}",
        "user_id": user_id,
        "account_id": account_id,
    }


async def owned_pln_account(user_id: ObjectId, account_id: str) -> dict:
    if not ObjectId.is_valid(account_id):
        raise ForecastAccountNotFoundError("Account not found.")
    account = await get_account_for_user(user_id=user_id, account_id=account_id)
    if account is None:
        raise ForecastAccountNotFoundError("Account not found.")
    if account["currency"] != "PLN":
        raise ForecastUnsupportedCurrencyError("Assistant preferences support PLN accounts only.")
    return account


async def read_preferences(*, user_id: ObjectId, account_id: str) -> AccountAssistantPreferences:
    account = await owned_pln_account(user_id, account_id)
    document = await preferences_collection().find_one(ownership_filter(user_id, account["_id"]))
    return AccountAssistantPreferences(
        account_id=str(account["_id"]),
        preferences=AssistantPreferences.model_validate(document["preferences"])
        if document is not None else AssistantPreferences(),
    )


async def save_preferences(*, user_id: ObjectId, account_id: str,
                           preferences: AssistantPreferences) -> AccountAssistantPreferences:
    account = await owned_pln_account(user_id, account_id)
    now = datetime.now(timezone.utc)
    await preferences_collection().update_one(
        ownership_filter(user_id, account["_id"]),
        {"$set": {"preferences": preferences.model_dump(mode="json"), "updated_at": now},
         "$setOnInsert": {"created_at": now}},
        upsert=True,
    )
    return AccountAssistantPreferences(account_id=str(account["_id"]), preferences=preferences)


def build_personalization(preferences: AssistantPreferences, tools: list) -> PersonalizationSnapshot:
    target = preferences.reserve_minor
    checks = []
    if target is None:
        return PersonalizationSnapshot(preferences=preferences)

    def add(kind, balance, date=None):
        if type(balance) is not int:
            return
        difference = balance - target
        checks.append(ReserveCheck(
            kind=kind, balance_minor=balance, difference_minor=difference,
            status="below_target" if difference < 0 else "at_or_above_target", date=date,
        ))

    for tool in tools:
        if tool.status != "completed" or tool.data.get("currency", "PLN") != "PLN":
            continue
        if tool.name == "account_balance":
            add("current_balance", tool.data.get("balance_minor"))
        elif tool.name == "financial_forecast":
            add("projected_closing_balance", tool.data.get("projected_balance_minor"))
            points = tool.data.get("points")
            if isinstance(points, list) and points and all(
                isinstance(point, dict) and type(point.get("predicted_balance_minor")) is int
                and isinstance(point.get("date"), str) for point in points
            ):
                lowest = min(points, key=lambda point: point["predicted_balance_minor"])
                add("lowest_projected_balance", lowest["predicted_balance_minor"], lowest["date"])
    return PersonalizationSnapshot(preferences=preferences, reserve_checks=checks)


def money(minor: int) -> str:
    sign = "-" if minor < 0 else ""
    whole, cents = divmod(abs(minor), 100)
    return f"{sign}{whole:,}.{cents:02d} PLN"


def reserve_note(snapshot: PersonalizationSnapshot) -> str:
    if not snapshot.reserve_checks:
        return ""
    target = snapshot.preferences.reserve_minor
    labels = {
        "current_balance": "Current recorded balance",
        "projected_closing_balance": "Estimated closing balance",
        "lowest_projected_balance": "Lowest estimated daily closing balance",
    }
    lines = [f"Your preferred cash reserve is {money(target)}."]
    for check in snapshot.reserve_checks:
        label = labels[check.kind] + (f" on {check.date}" if check.date else "")
        if check.difference_minor < 0:
            comparison = f"below target by {money(-check.difference_minor)}"
        else:
            comparison = f"at or above target (surplus {money(check.difference_minor)})"
        lines.append(f"{label}: {money(check.balance_minor)}, {comparison}.")
    if any(check.kind != "current_balance" for check in snapshot.reserve_checks):
        lines.append("Forecasts are estimates; the reserve is a personal target, not a guarantee.")
    return "\n".join(lines)
