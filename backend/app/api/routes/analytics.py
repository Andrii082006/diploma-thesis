from fastapi import (
    APIRouter,
    Depends,
)

from app.api.dependencies import (
    get_current_user,
)
from app.schemas.analytics import (
    AnalyticsResponse,
)
from app.services.analytics import (
    build_analytics,
)


router = APIRouter()


@router.get(
    "",
    response_model=AnalyticsResponse,
    summary="Get financial analytics",
    description=(
        "Returns financial analytics "
        "calculated from authenticated "
        "synthetic transaction data."
    ),
)
async def get_analytics(
    current_user: dict = Depends(
        get_current_user
    ),
) -> AnalyticsResponse:
    return await build_analytics(
        current_user["_id"]
    )