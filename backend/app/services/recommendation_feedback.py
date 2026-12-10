import hashlib
import json

from datetime import datetime, timezone

from bson import ObjectId

from app.repositories.banking import (
    get_transactions_collection,
)

from app.schemas.recommendation import (
    FinancialRecommendation,
    RecommendationFeedbackRequest,
    RecommendationFeedbackResponse,
)


def get_feedback_collection():
    return get_transactions_collection().database[
        "recommendation_feedback"
    ]


def recommendation_fingerprint(
    recommendation: FinancialRecommendation,
) -> str:

    payload = recommendation.model_dump(
        mode="json",
        exclude={
            "fingerprint",
            "feedback",
        },
    )

    serialized = json.dumps(
        payload,
        sort_keys=True,
        ensure_ascii=False,
        separators=(",", ":"),
    )

    return hashlib.sha256(
        serialized.encode("utf-8")
    ).hexdigest()


def feedback_document_id(
    user_id: ObjectId,
    account_id: ObjectId,
    fingerprint: str,
) -> str:

    value = f"{user_id}:{account_id}:{fingerprint}"

    return hashlib.sha256(
        value.encode("utf-8")
    ).hexdigest()


async def attach_recommendation_feedback(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    recommendations: list[FinancialRecommendation],
) -> list[FinancialRecommendation]:

    prepared = [
        item.model_copy(
            update={
                "fingerprint": recommendation_fingerprint(item),
                "feedback": None,
            }
        )
        for item in recommendations
    ]

    fingerprints = [
        item.fingerprint
        for item in prepared
    ]

    if not fingerprints:
        return prepared

    collection = get_feedback_collection()

    cursor = collection.find(
        {
            "user_id": user_id,
            "account_id": account_id,
            "fingerprint": {
                "$in": fingerprints,
            },
        },
        projection={
            "_id": 0,
            "fingerprint": 1,
            "feedback": 1,
        },
    )

    stored = {}

    async for document in cursor:
        value = document.get("feedback")

        if value in (
            "helpful",
            "not_helpful",
            "dismissed",
        ):
            stored[document["fingerprint"]] = value

    return [
        item.model_copy(
            update={
                "feedback": stored.get(item.fingerprint),
            }
        )
        for item in prepared
    ]


async def store_recommendation_feedback(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    request: RecommendationFeedbackRequest,
) -> RecommendationFeedbackResponse:

    collection = get_feedback_collection()

    document_id = feedback_document_id(
        user_id,
        account_id,
        request.fingerprint,
    )

    query = {
        "_id": document_id,
        "user_id": user_id,
        "account_id": account_id,
    }

    if request.action == "clear":
        await collection.delete_one(query)

        return RecommendationFeedbackResponse(
            account_id=str(account_id),
            recommendation_id=request.recommendation_id,
            fingerprint=request.fingerprint,
            feedback=None,
            message="Feedback cleared.",
        )

    now = datetime.now(timezone.utc)

    await collection.update_one(
        query,
        {
            "$set": {
                "recommendation_id": request.recommendation_id,
                "fingerprint": request.fingerprint,
                "feedback": request.action,
                "updated_at": now,
            },
            "$setOnInsert": {
                "created_at": now,
            },
        },
        upsert=True,
    )

    return RecommendationFeedbackResponse(
        account_id=str(account_id),
        recommendation_id=request.recommendation_id,
        fingerprint=request.fingerprint,
        feedback=request.action,
        message="Feedback saved successfully.",
    )
