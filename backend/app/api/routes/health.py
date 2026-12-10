from fastapi import APIRouter

from app.core.config import settings
from app.db.mongodb import mongodb
from app.schemas.health import (
    DatabaseHealth,
    HealthResponse,
)


router = APIRouter()


@router.get(
    "",
    response_model=HealthResponse,
    summary="Check API health",
    description=(
        "Returns the health status of the API "
        "and MongoDB connection."
    ),
)
async def get_health() -> HealthResponse:
    database_is_healthy = await mongodb.ping()

    return HealthResponse(
        status=(
            "ok"
            if database_is_healthy
            else "degraded"
        ),
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
        database=DatabaseHealth(
            status=(
                "ok"
                if database_is_healthy
                else "error"
            ),
            engine="MongoDB",
            database=settings.mongodb_database,
        ),
    )