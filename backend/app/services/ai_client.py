import httpx
from pydantic import ValidationError

from app.core.config import settings
from app.schemas.ml import (
    AIServiceAnomalyPrediction,
    AIServiceCategoryPrediction,
    AnomalyPredictionRequest,
    AnomalyPredictionResponse,
    CategoryPredictionRequest,
    CategoryPredictionResponse,
)


class AIServiceUnavailableError(
    RuntimeError
):
    pass


class AIServiceResponseError(
    RuntimeError
):
    pass


async def post_ai_service(
    *,
    path: str,
    payload: dict,
) -> dict:
    url = (
        f"{settings.normalized_ai_service_url}"
        f"{path}"
    )

    try:
        async with httpx.AsyncClient(
            timeout=(
                settings
                .ai_service_timeout_seconds
            ),
        ) as client:
            response = await client.post(
                url,
                json=payload,
            )

    except httpx.RequestError as error:
        raise AIServiceUnavailableError(
            "The AI service is unavailable."
        ) from error

    if response.status_code != 200:
        raise AIServiceResponseError(
            "The AI service returned "
            f"status {response.status_code}."
        )

    try:
        return response.json()

    except ValueError as error:
        raise AIServiceResponseError(
            "The AI service returned invalid JSON."
        ) from error


async def predict_transaction_category(
    request: CategoryPredictionRequest,
) -> CategoryPredictionResponse:
    data = await post_ai_service(
        path=(
            "/api/v1/models/category/predict"
        ),
        payload={
            "merchant": request.merchant,
            "description": (
                request.description
            ),
        },
    )

    try:
        prediction = (
            AIServiceCategoryPrediction
            .model_validate(
                data
            )
        )

    except ValidationError as error:
        raise AIServiceResponseError(
            "The AI service returned "
            "an invalid category response."
        ) from error

    threshold = (
        settings
        .ai_category_confidence_threshold
    )

    return CategoryPredictionResponse(
        category=prediction.category,
        confidence=(
            prediction.confidence
        ),
        model_version=(
            prediction.model_version
        ),
        model_type=(
            prediction.model_type
        ),
        top_predictions=(
            prediction.top_predictions
        ),
        review_required=(
            prediction.confidence
            < threshold
        ),
        confidence_threshold=threshold,
        source="ai-service",
    )


async def predict_transaction_anomaly(
    request: AnomalyPredictionRequest,
) -> AnomalyPredictionResponse:
    data = await post_ai_service(
        path=(
            "/api/v1/models/anomaly/predict"
        ),
        payload={
            "amount_minor": (
                request.amount_minor
            ),
            "category": (
                request.category
            ),
            "booked_at": (
                request.booked_at
                .isoformat()
            ),
        },
    )

    try:
        prediction = (
            AIServiceAnomalyPrediction
            .model_validate(
                data
            )
        )

    except ValidationError as error:
        raise AIServiceResponseError(
            "The AI service returned "
            "an invalid anomaly response."
        ) from error

    return AnomalyPredictionResponse(
        **prediction.model_dump()
    )