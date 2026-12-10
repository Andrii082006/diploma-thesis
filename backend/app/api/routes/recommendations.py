from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from app.api.dependencies import get_current_user

from app.schemas.recommendation import (
    RecommendationResponse,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastUnsupportedCurrencyError,
)

from app.services.recommendations import (
    generate_account_recommendations,
)


router = APIRouter()


@router.get(
    "/recommendations/{account_id}",
    response_model=RecommendationResponse,
    summary="Generate personalized financial recommendations",
)
async def recommendations(
    account_id: str,
    current_user: dict = Depends(get_current_user),
) -> RecommendationResponse:

    try:
        return await generate_account_recommendations(
            user_id=current_user["_id"],
            account_id=account_id,
        )

    except ForecastAccountNotFoundError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error

    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error

from bson import ObjectId

from app.schemas.recommendation import (
    RecommendationFeedbackRequest,
    RecommendationFeedbackResponse,
)

from app.services.recommendation_feedback import (
    store_recommendation_feedback,
)


@router.post(
    "/recommendations/{account_id}/feedback",
    response_model=RecommendationFeedbackResponse,
    summary="Save personalized recommendation feedback",
)
async def save_feedback(
    account_id: str,
    request: RecommendationFeedbackRequest,
    current_user: dict = Depends(get_current_user),
) -> RecommendationFeedbackResponse:

    # Regenerate recommendations to verify both account
    # ownership and the submitted recommendation version.

    try:
        result = await generate_account_recommendations(
            user_id=current_user["_id"],
            account_id=account_id,
        )

    except ForecastAccountNotFoundError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    except ForecastUnsupportedCurrencyError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    matching_recommendation = next(
        (
            item
            for item in result.recommendations
            if item.id == request.recommendation_id
            and item.fingerprint == request.fingerprint
        ),
        None,
    )

    if matching_recommendation is None:
        raise HTTPException(
            status_code=409,
            detail=(
                "This recommendation is no longer current. "
                "Refresh your recommendations and try again."
            ),
        )

    return await store_recommendation_feedback(
        user_id=current_user["_id"],
        account_id=ObjectId(result.account_id),
        request=request,
    )
