from fastapi import APIRouter

from app.api.routes.accounts import (
    router as accounts_router,
)
from app.api.routes.analytics import (
    router as analytics_router,
)
from app.api.routes.assistant import (
    router as assistant_router,
)
from app.api.routes.auth import (
    router as auth_router,
)
from app.api.routes.dashboard import (
    router as dashboard_router,
)
from app.api.routes.health import (
    router as health_router,
)
from app.api.routes.ml import (
    router as ml_router,
)
from app.api.routes.transaction_creation import (
    router as transaction_creation_router,
)
from app.api.routes.transactions import (
    router as transactions_router,
)


api_router = APIRouter()


api_router.include_router(
    health_router,
    prefix="/health",
    tags=["Health"],
)


api_router.include_router(
    auth_router,
    prefix="/auth",
    tags=["Authentication"],
)


api_router.include_router(
    accounts_router,
    prefix="/accounts",
    tags=["Accounts"],
)


api_router.include_router(
    transaction_creation_router,
    prefix="/accounts",
    tags=["Transactions"],
)


api_router.include_router(
    transactions_router,
    prefix="/transactions",
    tags=["Transactions"],
)


api_router.include_router(
    dashboard_router,
    prefix="/dashboard",
    tags=["Dashboard"],
)


api_router.include_router(
    analytics_router,
    prefix="/analytics",
    tags=["Analytics"],
)


api_router.include_router(
    assistant_router,
    prefix="/assistant",
    tags=["Assistant"],
)


api_router.include_router(
    ml_router,
    prefix="/ml",
    tags=["Machine Learning"],
)