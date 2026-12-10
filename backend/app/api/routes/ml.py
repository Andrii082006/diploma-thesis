from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
)

from app.api.dependencies import (
    get_current_user,
)

from app.schemas.forecast import (
    AccountForecastResponse,
)

from app.schemas.ml import (
    AnomalyPredictionRequest,
    AnomalyPredictionResponse,
    CategoryPredictionRequest,
    CategoryPredictionResponse,
)

from app.services.ai_client import (
    AIServiceResponseError,
    AIServiceUnavailableError,
    predict_transaction_anomaly,
    predict_transaction_category,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastUnsupportedCurrencyError,
    ForecastDataChangedError,
    ForecastInvalidHistoryError,
    get_account_forecast,
)


router = APIRouter()


@router.post(
    "/category/predict",

    response_model=CategoryPredictionResponse,

    summary="Classify transaction category",
)
async def predict_category(
    request: CategoryPredictionRequest,

    current_user: dict = Depends(
        get_current_user
    ),
) -> CategoryPredictionResponse:

    try:
        return await predict_transaction_category(
            request
        )

    except AIServiceUnavailableError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_503_SERVICE_UNAVAILABLE
            ),

            detail=(
                "Transaction classification "
                "service is unavailable."
            ),
        ) from error

    except AIServiceResponseError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_502_BAD_GATEWAY
            ),

            detail=str(error),
        ) from error


@router.post(
    "/anomaly/predict",

    response_model=AnomalyPredictionResponse,

    summary="Evaluate transaction anomaly risk",
)
async def predict_anomaly(
    request: AnomalyPredictionRequest,

    current_user: dict = Depends(
        get_current_user
    ),
) -> AnomalyPredictionResponse:

    try:
        return await predict_transaction_anomaly(
            request
        )

    except AIServiceUnavailableError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_503_SERVICE_UNAVAILABLE
            ),

            detail=(
                "Anomaly detection service "
                "is unavailable."
            ),
        ) from error

    except AIServiceResponseError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_502_BAD_GATEWAY
            ),

            detail=str(error),
        ) from error


@router.get(
    "/forecast/{account_id}",

    response_model=AccountForecastResponse,

    summary="Generate account financial forecast",
)
async def forecast_account(
    account_id: str,

    horizon_days: int = Query(
        default=30,

        description=(
            "Forecast horizon: 7 or 30 days."
        ),
    ),

    current_user: dict = Depends(
        get_current_user
    ),
) -> AccountForecastResponse:

    if horizon_days not in (7, 30):
        raise HTTPException(
            status_code=(
                status.HTTP_422_UNPROCESSABLE_ENTITY
            ),

            detail=(
                "Forecast horizon must be "
                "7 or 30 days."
            ),
        )

    selected_horizon = (
        7 if horizon_days == 7 else 30
    )

    try:
        return await get_account_forecast(
            user_id=current_user["_id"],

            account_id=account_id,

            horizon_days=selected_horizon,
        )

    except ForecastAccountNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,

            detail=str(error),
        ) from error

    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_422_UNPROCESSABLE_ENTITY
            ),

            detail=str(error),
        ) from error

    except (
        ForecastDataChangedError,
        ForecastInvalidHistoryError,
    ) as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,

            detail=str(error),
        ) from error

    except AIServiceUnavailableError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_503_SERVICE_UNAVAILABLE
            ),

            detail=(
                "Financial forecasting service "
                "is unavailable."
            ),
        ) from error

    except AIServiceResponseError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_502_BAD_GATEWAY
            ),

            detail=str(error),
        ) from error


# Personalized financial recommendations.
from app.api.routes.recommendations import router as recommendations_router

router.include_router(recommendations_router)

# Personal budget management.
from app.api.routes.budgets import router as budgets_router

router.include_router(budgets_router)

# Intelligent multi-tool financial assistant.
from app.api.routes.intelligent_assistant import (
    router as intelligent_assistant_router,
)

router.include_router(intelligent_assistant_router)
