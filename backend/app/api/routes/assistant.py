from fastapi import (
    APIRouter,
    Depends,
)

from app.api.dependencies import (
    get_current_user,
)
from app.schemas.assistant import (
    AssistantRequest,
    AssistantResponse,
)
from app.services.assistant import (
    build_assistant_response,
)


router = APIRouter()


@router.post(
    "/message",
    response_model=AssistantResponse,
    summary=(
        "Ask the financial assistant"
    ),
    description=(
        "Processes a read-only financial "
        "question using controlled backend "
        "tools and authenticated synthetic "
        "banking data."
    ),
)
async def ask_assistant(
    request: AssistantRequest,
    current_user: dict = Depends(
        get_current_user
    ),
) -> AssistantResponse:
    return await build_assistant_response(
        user_id=current_user["_id"],
        message=request.message,
    )