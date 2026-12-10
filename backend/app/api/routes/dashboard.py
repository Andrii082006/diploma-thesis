from fastapi import (
    APIRouter,
    Depends,
)

from app.api.dependencies import (
    get_current_user,
)
from app.schemas.analytics import (
    DashboardResponse,
)
from app.services.analytics import (
    build_dashboard,
)


router = APIRouter()


@router.get(
    "",
    response_model=DashboardResponse,
    summary="Get dashboard data",
    description=(
        "Returns authenticated dashboard "
        "data calculated from the user's "
        "accounts and synthetic transactions."
    ),
)
async def get_dashboard(
    current_user: dict = Depends(
        get_current_user
    ),
) -> DashboardResponse:
    return await build_dashboard(
        current_user["_id"]
    )