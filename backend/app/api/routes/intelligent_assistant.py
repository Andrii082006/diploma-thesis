from fastapi import APIRouter, Depends, HTTPException

from app.api.dependencies import get_current_user

from app.schemas.intelligent_assistant import (
    ConversationDetail,
    ConversationSummary,
    IntelligentAssistantRequest,
    IntelligentAssistantResponse,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastUnsupportedCurrencyError,
)

from app.services.conversation_memory import (
    ConversationConflictError,
    ConversationNotFoundError,
    ConversationSizeError,
    answer_with_memory,
    get_conversation,
    list_conversations,
)


router = APIRouter()


async def translate_errors(operation):
    try:
        return await operation

    except (
        ForecastAccountNotFoundError,
        ConversationNotFoundError,
    ) as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except ConversationConflictError as error:
        raise HTTPException(
            status_code=409,
            detail=str(error),
        ) from error

    except ConversationSizeError as error:
        raise HTTPException(
            status_code=413,
            detail=str(error),
        ) from error


@router.post(
    "/assistant/query",
    response_model=IntelligentAssistantResponse,
    summary="Query the conversational financial assistant",
)
async def query_assistant(
    request: IntelligentAssistantRequest,
    current_user: dict = Depends(get_current_user),
):
    return await translate_errors(
        answer_with_memory(
            user_id=current_user["_id"],
            account_id=request.account_id,
            message=request.message,
            conversation_id=request.conversation_id,
        )
    )


@router.get(
    "/assistant/conversations",
    response_model=list[ConversationSummary],
    summary="List saved account conversations",
)
async def read_conversations(
    account_id: str,
    current_user: dict = Depends(get_current_user),
):
    return await translate_errors(
        list_conversations(
            user_id=current_user["_id"],
            account_id=account_id,
        )
    )


@router.get(
    "/assistant/conversations/{conversation_id}",
    response_model=ConversationDetail,
    summary="Restore a saved conversation",
)
async def read_conversation(
    conversation_id: str,
    account_id: str,
    current_user: dict = Depends(get_current_user),
):
    return await translate_errors(
        get_conversation(
            user_id=current_user["_id"],
            account_id=account_id,
            conversation_id=conversation_id,
        )
    )

# Streaming uses exactly the same authenticated query implementation.
from fastapi.responses import StreamingResponse
from app.services.assistant_streaming import stream_assistant


@router.post(
    "/assistant/query/stream",
    response_class=StreamingResponse,
    summary="Stream assistant progress and validated response",
)
async def query_assistant_stream(
    request: IntelligentAssistantRequest,
    current_user: dict = Depends(get_current_user),
):
    return StreamingResponse(
        stream_assistant(lambda: query_assistant(request, current_user)),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-store, no-transform",
            "X-Accel-Buffering": "no",
        },
    )


# Explicit settings operations; the conversational tool registry remains read-only.
from app.schemas.assistant_preferences import AccountAssistantPreferences, AssistantPreferences
from app.services.assistant_preferences import read_preferences, save_preferences


@router.get("/assistant/preferences/{account_id}", response_model=AccountAssistantPreferences)
async def get_assistant_preferences(account_id: str, current_user: dict = Depends(get_current_user)):
    try:
        return await read_preferences(user_id=current_user["_id"], account_id=account_id)
    except ForecastAccountNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@router.post("/assistant/preferences/{account_id}", response_model=AccountAssistantPreferences)
async def update_assistant_preferences(account_id: str, preferences: AssistantPreferences,
                                       current_user: dict = Depends(get_current_user)):
    try:
        return await save_preferences(user_id=current_user["_id"], account_id=account_id,
                                      preferences=preferences)
    except ForecastAccountNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


# Savings goals are explicitly managed by the user, not by the LLM.
from app.schemas.savings_goals import SavingsGoalUpdate, SavingsGoalsResponse
from app.services.savings_goals import read_savings_goals, save_savings_goals, SavingsGoalsConflictError


@router.get('/assistant/savings-goals/{account_id}', response_model=SavingsGoalsResponse)
async def get_savings_goals(account_id: str, current_user: dict = Depends(get_current_user)):
    try:
        return await read_savings_goals(user_id=current_user['_id'], account_id=account_id)
    except ForecastAccountNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@router.post('/assistant/savings-goals/{account_id}', response_model=SavingsGoalsResponse)
async def update_savings_goals(account_id: str, update: SavingsGoalUpdate, current_user: dict = Depends(get_current_user)):
    try:
        return await save_savings_goals(user_id=current_user['_id'], account_id=account_id, update=update)
    except ForecastAccountNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except SavingsGoalsConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error


# Alert acknowledgement and category corrections are explicit user actions only.
from app.schemas.financial_controls import AlertReport, AlertItem, AlertAction, CorrectionList, CorrectionRow, CategoryUpdate
from app.services.financial_controls import (read_alerts, set_alert_acknowledgement, read_corrections, correct_category,
    ControlsConflictError, CorrectionNotFoundError, CorrectionInputError)

async def controls_result(operation):
    try:
        return await operation
    except ForecastAccountNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except ControlsConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except CorrectionNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except CorrectionInputError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

@router.get('/assistant/alerts/{account_id}', response_model=AlertReport)
async def get_alerts(account_id: str, current_user: dict=Depends(get_current_user)):
    return await controls_result(read_alerts(user_id=current_user['_id'], account_id=account_id))

@router.post('/assistant/alerts/{account_id}', response_model=AlertItem)
async def acknowledge_alert(account_id: str, action: AlertAction, current_user: dict=Depends(get_current_user)):
    return await controls_result(set_alert_acknowledgement(user_id=current_user['_id'], account_id=account_id, action=action))

@router.get('/assistant/category-corrections/{account_id}', response_model=CorrectionList)
async def get_category_corrections(account_id: str, current_user: dict=Depends(get_current_user)):
    return await controls_result(read_corrections(user_id=current_user['_id'], account_id=account_id))

@router.post('/assistant/category-corrections/{account_id}/{transaction_id}', response_model=CorrectionRow)
async def update_transaction_category(account_id: str, transaction_id: str, update: CategoryUpdate, current_user: dict=Depends(get_current_user)):
    return await controls_result(correct_category(user_id=current_user['_id'], account_id=account_id, transaction_id=transaction_id, update=update))
