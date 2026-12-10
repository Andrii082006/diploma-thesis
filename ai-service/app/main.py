from contextlib import asynccontextmanager

from fastapi import (
    FastAPI,
    HTTPException,
    status,
)

from app.core.config import settings

from app.ml.anomaly_detector import (
    anomaly_detector,
)

from app.ml.category_classifier import (
    category_classifier,
)

from app.ml.forecasting import (
    financial_forecaster,
)

from app.schemas.anomaly import (
    AnomalyPredictionRequest,
    AnomalyPredictionResponse,
)

from app.schemas.category import (
    CategoryPredictionRequest,
    CategoryPredictionResponse,
)

from app.schemas.forecast import (
    ForecastRequest,
    ForecastResponse,
)


@asynccontextmanager
async def lifespan(
    app: FastAPI,
):
    category_classifier.load()

    anomaly_detector.load()

    yield


app = FastAPI(
    title=settings.app_name,

    version=settings.app_version,

    description=(
        "Machine learning service for "
        "the AI Banking diploma prototype."
    ),

    docs_url="/docs",

    redoc_url="/redoc",

    openapi_url="/openapi.json",

    lifespan=lifespan,
)


@app.get(
    "/",
    tags=["Root"],
)
async def root() -> dict:
    return {
        "service": settings.app_name,

        "version": settings.app_version,

        "status": "running",

        "documentation": "/docs",
    }


@app.get(
    f"{settings.api_v1_prefix}/health",
    tags=["Health"],
)
async def health() -> dict:
    all_ready = (
        category_classifier.ready
        and anomaly_detector.ready
        and financial_forecaster.ready
    )

    return {
        "status": (
            "ok"
            if all_ready
            else "degraded"
        ),

        "service": (
            settings.app_name
        ),

        "version": (
            settings.app_version
        ),

        "environment": (
            settings.environment
        ),

        "models": {
            "category_classifier": {
                "ready": (
                    category_classifier.ready
                ),

                "model_version": (
                    category_classifier.model_version
                ),
            },

            "anomaly_detector": {
                "ready": (
                    anomaly_detector.ready
                ),

                "model_version": (
                    anomaly_detector.model_version
                ),
            },

            "financial_forecaster": {
                "ready": (
                    financial_forecaster.ready
                ),

                "model_version": (
                    financial_forecaster.model_version
                ),

                "training_strategy": (
                    "per-request"
                ),
            },
        },
    }


@app.post(
    (
        f"{settings.api_v1_prefix}"
        "/models/category/predict"
    ),

    response_model=(
        CategoryPredictionResponse
    ),

    tags=[
        "Category Classification"
    ],

    summary=(
        "Classify a transaction category"
    ),
)
def predict_category(
    request: CategoryPredictionRequest,
) -> CategoryPredictionResponse:
    if not category_classifier.ready:
        raise HTTPException(
            status_code=(
                status.HTTP_503_SERVICE_UNAVAILABLE
            ),

            detail=(
                "Category classification "
                "model is not available."
            ),
        )

    prediction = (
        category_classifier.predict(
            merchant=request.merchant,

            description=request.description,
        )
    )

    return CategoryPredictionResponse(
        **prediction
    )


@app.post(
    (
        f"{settings.api_v1_prefix}"
        "/models/anomaly/predict"
    ),

    response_model=(
        AnomalyPredictionResponse
    ),

    tags=[
        "Anomaly Detection"
    ],

    summary=(
        "Evaluate transaction anomaly risk"
    ),
)
def predict_anomaly(
    request: AnomalyPredictionRequest,
) -> AnomalyPredictionResponse:
    if not anomaly_detector.ready:
        raise HTTPException(
            status_code=(
                status.HTTP_503_SERVICE_UNAVAILABLE
            ),

            detail=(
                "Anomaly detection model "
                "is not available."
            ),
        )

    prediction = (
        anomaly_detector.predict(
            amount_minor=request.amount_minor,

            category=request.category,

            booked_at=request.booked_at,
        )
    )

    return AnomalyPredictionResponse(
        **prediction
    )


@app.post(
    (
        f"{settings.api_v1_prefix}"
        "/models/forecast/predict"
    ),

    response_model=ForecastResponse,

    tags=[
        "Financial Forecasting"
    ],

    summary=(
        "Forecast future income, expenses "
        "and account balance"
    ),
)
def predict_forecast(
    request: ForecastRequest,
) -> ForecastResponse:
    return financial_forecaster.predict(
        request
    )