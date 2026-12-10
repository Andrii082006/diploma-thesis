import re
import time

from datetime import datetime, timezone

from bson import BSON, ObjectId

from app.repositories.banking import (
    get_account_for_user,
    get_transactions_collection,
)

from app.schemas.intelligent_assistant import (
    ConversationDetail,
    ConversationSummary,
    IntelligentAssistantResponse,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastUnsupportedCurrencyError,
)

from app.services.intelligent_assistant import (
    DISCLAIMER,
    answer_financial_question,
    suggested_questions,
)


from app.services.llm_planner import (
    LLM_MODEL,
    PLANNER_VERSION,
    PlannerUnavailableError,
    generate_tool_plan,
    reconcile_simulation_plan,
    reconcile_explicit_merchant,
    llm_enabled,
)


from app.services.llm_response_generator import (
    enrich_assistant_response,
)


from app.services.assistant_streaming import emit_stage


from app.services.assistant_preferences import (read_preferences, build_personalization, reserve_note)

from app.services.assistant_explainability import build_explainability

ASSISTANT_VERSION = "assistant-4.0.1"

ASSISTANT_TYPE = "rule-based-multi-tool-context"

MAX_TURNS = 20

MAX_CONVERSATIONS = 50

MAX_TURN_BYTES = 200_000


class ConversationNotFoundError(RuntimeError):
    pass


class ConversationConflictError(RuntimeError):
    pass


class ConversationSizeError(RuntimeError):
    pass


def get_conversation_collection():
    return get_transactions_collection().database[
        "assistant_conversations"
    ]


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def normalize(message: str) -> str:
    return " ".join(
        message.casefold().strip().split()
    ).rstrip("?.!")


def resolve_context(
    message: str,
    previous_response: dict | None,
) -> tuple[str | None, bool]:

    normalized = normalize(message)

    previous_intents = (
        previous_response.get("intents", [])
        if previous_response
        else []
    )

    # Resolve short follow-up questions about
    # supported forecast horizons.

    horizon_match = re.fullmatch(
        r"(?:and )?"
        r"(?:what about |how about |in |for )?"
        r"(?:the )?"
        r"(?:next )?"
        r"(7 days|30 days|week|month|one week)",
        normalized,
    )

    if horizon_match:
        if "financial_forecast" not in previous_intents:
            return None, False

        period = horizon_match.group(1)

        horizon = (
            7
            if period in ("7 days", "week", "one week")
            else 30
        )

        return (
            f"What is my projected balance in {horizon} days?",
            True,
        )

    # A referential action request becomes a new
    # account-level recommendation analysis.

    action_match = re.fullmatch(
        r"(?:and )?"
        r"what (?:can|should) i do about "
        r"(?:it|this|that)",
        normalized,
    )

    if action_match:
        if not previous_intents:
            return None, False

        return (
            "What are my highest priority recommendations?",
            True,
        )

    # Independent questions use their original text.

    return message, False


async def get_owned_account(
    user_id: ObjectId,
    account_id: str,
) -> dict:

    if not ObjectId.is_valid(account_id):
        raise ForecastAccountNotFoundError(
            "Account not found."
        )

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
            "Assistant conversations support PLN accounts only."
        )

    return account


def conversation_query(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    conversation_id: str,
) -> dict:

    if not ObjectId.is_valid(conversation_id):
        raise ConversationNotFoundError(
            "Conversation not found."
        )

    return {
        "_id": ObjectId(conversation_id),
        "user_id": user_id,
        "account_id": account_id,
    }


def to_summary(document: dict) -> ConversationSummary:
    return ConversationSummary(
        id=str(document["_id"]),
        account_id=str(document["account_id"]),
        title=document["title"],
        turn_count=document["turn_count"],
        created_at=as_utc(document["created_at"]),
        updated_at=as_utc(document["updated_at"]),
    )


async def list_conversations(
    *,
    user_id: ObjectId,
    account_id: str,
) -> list[ConversationSummary]:

    account = await get_owned_account(
        user_id,
        account_id,
    )

    collection = get_conversation_collection()

    cursor = collection.find(
        {
            "user_id": user_id,
            "account_id": account["_id"],
        },
        projection={
            "turns": 0,
        },
    ).sort(
        [
            ("updated_at", -1),
            ("_id", -1),
        ]
    ).limit(MAX_CONVERSATIONS)

    return [
        to_summary(document)
        async for document in cursor
    ]


async def get_conversation(
    *,
    user_id: ObjectId,
    account_id: str,
    conversation_id: str,
) -> ConversationDetail:

    account = await get_owned_account(
        user_id,
        account_id,
    )

    document = await get_conversation_collection().find_one(
        conversation_query(
            user_id=user_id,
            account_id=account["_id"],
            conversation_id=conversation_id,
        )
    )

    if document is None:
        raise ConversationNotFoundError(
            "Conversation not found."
        )

    turns = [
        {
            **turn,
            "created_at": as_utc(turn["created_at"]),
        }
        for turn in document.get("turns", [])
    ]

    return ConversationDetail(
        **to_summary(document).model_dump(),
        turns=turns,
    )


def clean_recommendation_summary(
    response: IntelligentAssistantResponse,
) -> IntelligentAssistantResponse:

    changed = False

    for tool in response.tools:
        if tool.name != "recommendations":
            continue

        items = tool.data.get("recommendations", [])

        if items:
            lines = [
                f"The recommendation engine returned "
                f"{len(items)} active insight(s)."
            ]

            lines.extend(
                f"{item['title']}: {item['suggested_action']}"
                for item in items[:4]
            )

        else:
            lines = [
                "There are no currently visible "
                "recommendations for this account."
            ]

        if tool.data.get("forecast_status") != "ok":
            lines.append(
                "Forecast-based recommendations could "
                "not be fully evaluated."
            )

        tool.summary = "\n".join(lines)

        changed = True

    if changed:
        response.answer = "\n\n".join(
            tool.summary
            for tool in response.tools
        )

    return response


async def answer_with_memory(
    *,
    user_id: ObjectId,
    account_id: str,
    message: str,
    conversation_id: str | None,
) -> IntelligentAssistantResponse:

    account = await get_owned_account(
        user_id,
        account_id,
    )

    collection = get_conversation_collection()

    document = None
    previous_response = None

    if conversation_id is not None:

        query = conversation_query(
            user_id=user_id,
            account_id=account["_id"],
            conversation_id=conversation_id,
        )

        document = await collection.find_one(query)

        if document is None:
            raise ConversationNotFoundError(
                "Conversation not found."
            )

        if document["turn_count"] >= MAX_TURNS:
            raise ConversationConflictError(
                "This conversation has reached its turn limit. "
                "Please start a new chat."
            )

        turns = document.get("turns", [])

        if turns:
            previous_response = turns[-1]["response"]

        conversation_object_id = document["_id"]

    else:
        conversation_object_id = ObjectId()

    plan = None

    planner_mode = "rule_based"
    planner_model = None
    planner_latency_ms = None
    fallback_reason = None

    if llm_enabled():

        started = time.perf_counter()

        try:
            emit_stage("planning")
            plan = await generate_tool_plan(
                question=message,
                previous_turns=(
                    document.get("turns", [])
                    if document is not None
                    else []
                ),
            )

            planner_mode = "llm"
            planner_model = LLM_MODEL

        except PlannerUnavailableError:
            planner_mode = "rule_based_fallback"
            fallback_reason = "llm_unavailable_or_invalid_output"

        finally:
            planner_latency_ms = round(
                (time.perf_counter() - started) * 1000
            )

    # Simulations with explicit parameters can still
    # run when the local language model is unavailable.

    if plan is None:
        plan = reconcile_simulation_plan(
            message,
            None,
        )

    # Narrow explicit merchant requests remain available if Ollama is offline.
    # Do not broaden other unsupported requests or add write tools.
    if plan is None:
        plan = reconcile_explicit_merchant(message, None)

    if plan is not None:
        resolved_message = message
        context_used = plan.context_used

    else:
        resolved_message, context_used = resolve_context(
            message,
            previous_response,
        )

    # Do not silently guess when a follow-up
    # lacks the required context.

    if resolved_message is None:
        response = IntelligentAssistantResponse(
            account_id=str(account["_id"]),
            account_name=account["name"],
            currency=account["currency"],
            assistant_version=ASSISTANT_VERSION,
            assistant_type=ASSISTANT_TYPE,
            answer=(
                "I need a little more context to answer "
                "that follow-up. Please specify whether "
                "you want a financial forecast or "
                "personalized recommendations."
            ),
            status="unsupported",
            intents=[],
            tools=[],
            suggested_questions=suggested_questions([]),
            disclaimer=DISCLAIMER,
        )

    else:
        emit_stage("executing")
        response = await answer_financial_question(
            user_id=user_id,
            account_id=account_id,
            message=resolved_message,

            selected_tools=(
                plan.tools
                if plan is not None
                else None
            ),

            forecast_horizon=(
                plan.horizon_days
                if plan is not None
                else None
            ),

            transaction_search=(
                plan.search
                if plan is not None
                else None
            ),
        )

        response = clean_recommendation_summary(response)

    response = response.model_copy(
        update={
            "assistant_version": ASSISTANT_VERSION,
            "assistant_type": (
                "hybrid-llm-tool-planning"
                if planner_mode == "llm"
                else ASSISTANT_TYPE
            ),

            "planner_mode": planner_mode,

            "planner_model": planner_model,

            "planner_version": (
                PLANNER_VERSION
                if planner_latency_ms is not None
                else None
            ),

            "planner_latency_ms": planner_latency_ms,

            "fallback_reason": fallback_reason,

            "conversation_id": str(conversation_object_id),
            "resolved_message": resolved_message,
            "context_used": context_used,
        }
    )

    emit_stage("validating")
    preferences = (await read_preferences(user_id=user_id, account_id=account_id)).preferences
    snapshot = build_personalization(preferences, response.tools)
    response = await enrich_assistant_response(
        question=message,
        response=response,
        preferences=preferences,
    )
    if response.tools:
        note = reserve_note(snapshot)
        response = response.model_copy(update={
            "personalization": snapshot,
            "answer": response.answer + ("\n\n" + note if note else ""),
        })

    response = response.model_copy(update={"explainability": build_explainability(response)})
    emit_stage("saving")
    now = utc_now()

    turn = {
        "id": str(ObjectId()),
        "question": message,
        "response": response.model_dump(mode="json"),
        "created_at": now,
    }

    # Prevent an unexpectedly large response from
    # making the conversation document too large.

    if len(BSON.encode(turn)) > MAX_TURN_BYTES:
        raise ConversationSizeError(
            "The assistant response is too large to store."
        )

    if document is None:

        await collection.insert_one({
            "_id": conversation_object_id,
            "user_id": user_id,
            "account_id": account["_id"],
            "title": message[:80],
            "turn_count": 1,
            "turns": [turn],
            "created_at": now,
            "updated_at": now,
        })

    else:

        # Optimistic concurrency control prevents
        # two simultaneous requests from appending
        # answers based on the same conversation state.

        result = await collection.update_one(
            {
                **query,
                "turn_count": document["turn_count"],
            },
            {
                "$push": {
                    "turns": turn,
                },
                "$inc": {
                    "turn_count": 1,
                },
                "$set": {
                    "updated_at": now,
                },
            },
        )

        if result.modified_count != 1:
            raise ConversationConflictError(
                "The conversation has changed. "
                "Reopen the chat and try again."
            )

    return response
