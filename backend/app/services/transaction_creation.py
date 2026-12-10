from datetime import (
    datetime,
    timezone,
)

from bson import ObjectId
from app.services.transaction_idempotency import (
    COLLECTION_NAME, request_identity, lookup_committed_response,
    ensure_record_collection, execute_idempotent_write,
)
from pymongo import (
    ReturnDocument,
)

from app.db.mongodb import (
    mongodb,
)
from app.repositories.banking import (
    get_account_for_user,
    get_accounts_collection,
    get_transactions_collection,
)
from app.schemas.ml import (
    AnomalyPredictionRequest,
    CategoryPredictionRequest,
)
from app.schemas.transaction_creation import (
    CreateSyntheticTransactionRequest,
    CreateSyntheticTransactionResponse,
)
from app.services.ai_client import (
    predict_transaction_anomaly,
    predict_transaction_category,
)


class AccountNotFoundError(
    RuntimeError
):
    pass


class AccountNotActiveError(
    RuntimeError
):
    pass


class DatabaseNotReadyError(
    RuntimeError
):
    pass


async def create_synthetic_transaction(
    *,
    user_id: ObjectId,
    account_id: str,
    request: CreateSyntheticTransactionRequest,
    idempotency_key: str,
) -> CreateSyntheticTransactionResponse:
    account = await get_account_for_user(
        account_id=account_id,
        user_id=user_id,
    )

    if account is None:
        raise AccountNotFoundError(
            "Account not found."
        )

    client = mongodb.client
    if client is None:
        raise DatabaseNotReadyError("MongoDB client is not initialized.")
    accounts = get_accounts_collection()
    transactions = get_transactions_collection()
    records = transactions.database[COLLECTION_NAME]
    payload = {
        "merchant": request.merchant,
        "description": request.description,
        "amount_minor": request.amount_minor,
    }
    record_id, fingerprint = request_identity(
        owner_id=user_id, account_id=account["_id"],
        key=idempotency_key, payload=payload,
    )
    existing = await lookup_committed_response(records, record_id, fingerprint)
    if existing is not None:
        return CreateSyntheticTransactionResponse.model_validate(existing)

    if (
        account.get("status")
        != "active"
    ):
        raise AccountNotActiveError(
            "Transactions can only be "
            "created for active accounts."
        )

    booked_at = datetime.now(
        timezone.utc
    )

    category_prediction = (
        await predict_transaction_category(
            CategoryPredictionRequest(
                merchant=request.merchant,
                description=(
                    request.description
                ),
            )
        )
    )

    predicted_category = (
        category_prediction.category
    )

    if (
        category_prediction
        .review_required
    ):
        assigned_category = (
            "Uncategorized"
        )
    else:
        assigned_category = (
            predicted_category
        )

    # The anomaly model was trained on
    # known category classes. Therefore
    # it receives the top ML prediction.
    # If classification confidence is
    # low, this is explicitly documented
    # in the explanation.
    anomaly_category = (
        predicted_category
    )

    anomaly_prediction = (
        await predict_transaction_anomaly(
            AnomalyPredictionRequest(
                amount_minor=(
                    request.amount_minor
                ),
                category=(
                    anomaly_category
                ),
                booked_at=(
                    booked_at
                ),
            )
        )
    )

    transaction_id = ObjectId()

    explanation: list[str] = [
        (
            "The category classifier "
            f"predicted "
            f"{predicted_category} with "
            f"{category_prediction.confidence:.1%} "
            "confidence."
        )
    ]

    if (
        category_prediction
        .review_required
    ):
        explanation.append(
            (
                "The category prediction "
                "is below the backend "
                f"confidence threshold of "
                f"{category_prediction.confidence_threshold:.0%}. "
                "The assigned category is "
                "Uncategorized and manual "
                "review is required."
            )
        )

        explanation.append(
            (
                "Anomaly detection used "
                f"{anomaly_category} as the "
                "model category input because "
                "the anomaly model expects a "
                "known category. The anomaly "
                "result should therefore be "
                "interpreted together with "
                "the low-confidence category "
                "warning."
            )
        )

    else:
        explanation.append(
            (
                "The category prediction "
                "meets the backend "
                f"confidence threshold of "
                f"{category_prediction.confidence_threshold:.0%}."
            )
        )

    explanation.extend(
        anomaly_prediction.explanation
    )

    transaction_document = {
        "_id": transaction_id,

        "user_id": user_id,

        "account_id": (
            account["_id"]
        ),

        "merchant": (
            request.merchant
        ),

        "description": (
            request.description
        ),

        "category": (
            assigned_category
        ),

        "predicted_category": (
            predicted_category
        ),

        "amount_minor": (
            request.amount_minor
        ),

        "currency": (
            account[
                "currency"
            ]
        ),

        "booked_at": (
            booked_at
        ),

        "status": "completed",

        "risk_level": (
            anomaly_prediction
            .risk_level
        ),

        "classification_confidence": (
            category_prediction
            .confidence
        ),

        "classification_model_version": (
            category_prediction
            .model_version
        ),

        "classification_review_required": (
            category_prediction
            .review_required
        ),

        "classification_source": (
            category_prediction
            .source
        ),

        "classification_threshold": (
            category_prediction
            .confidence_threshold
        ),

        "classification_top_predictions": [
            item.model_dump()
            for item
            in category_prediction
            .top_predictions
        ],

        "anomaly_category": (
            anomaly_category
        ),

        "anomaly_score": (
            anomaly_prediction
            .anomaly_score
        ),

        "anomaly_decision_score": (
            anomaly_prediction
            .decision_score
        ),

        "anomaly_threshold": (
            anomaly_prediction
            .threshold
        ),

        "anomaly_model_version": (
            anomaly_prediction
            .model_version
        ),

        "anomaly_source": (
            anomaly_prediction
            .source
        ),

        "explanation": (
            explanation
        ),

        "data_source": (
            "synthetic_user_created"
        ),

        "created_at": (
            booked_at
        ),

        "updated_at": (
            booked_at
        ),
    }

    async def write_transaction(
        session,
    ):
        updated_account = (
            await accounts
            .find_one_and_update(
                {
                    "_id": (
                        account["_id"]
                    ),
                    "user_id": (
                        user_id
                    ),
                    "status": (
                        "active"
                    ),
                },
                {
                    "$inc": {
                        "balance_minor": (
                            request
                            .amount_minor
                        ),

                        "available_balance_minor": (
                            request
                            .amount_minor
                        ),
                    },

                    "$set": {
                        "updated_at": (
                            booked_at
                        ),
                    },
                },
                return_document=(
                    ReturnDocument.AFTER
                ),
                session=session,
            )
        )

        if (
            updated_account
            is None
        ):
            raise (
                AccountNotActiveError(
                    "Account is no longer "
                    "available for "
                    "transactions."
                )
            )

        await transactions.insert_one(
            transaction_document,
            session=session,
        )

        response = (
            CreateSyntheticTransactionResponse(
                id=str(
                    transaction_id
                ),

                account_id=str(
                    account["_id"]
                ),

                merchant=(
                    request.merchant
                ),

                description=(
                    request.description
                ),

                amount_minor=(
                    request.amount_minor
                ),

                currency=(
                    account[
                        "currency"
                    ]
                ),

                category=(
                    assigned_category
                ),

                predicted_category=(
                    predicted_category
                ),

                classification_confidence=(
                    category_prediction
                    .confidence
                ),

                classification_model_version=(
                    category_prediction
                    .model_version
                ),

                classification_source=(
                    category_prediction
                    .source
                ),

                review_required=(
                    category_prediction
                    .review_required
                ),

                confidence_threshold=(
                    category_prediction
                    .confidence_threshold
                ),

                anomaly_category=(
                    anomaly_category
                ),

                anomaly_score=(
                    anomaly_prediction
                    .anomaly_score
                ),

                risk_level=(
                    anomaly_prediction
                    .risk_level
                ),

                anomaly_threshold=(
                    anomaly_prediction
                    .threshold
                ),

                anomaly_model_version=(
                    anomaly_prediction
                    .model_version
                ),

                anomaly_source=(
                    anomaly_prediction
                    .source
                ),

                anomaly_explanation=(
                    anomaly_prediction
                    .explanation
                ),

                new_balance_minor=(
                    updated_account[
                        "balance_minor"
                    ]
                ),

                booked_at=(
                    booked_at
                    .isoformat()
                ),

                message=(
                    "Synthetic transaction "
                    "created and evaluated "
                    "successfully."
                ),
            )
        )
        return response.model_dump(mode="json")

    await ensure_record_collection(records)
    snapshot = await execute_idempotent_write(
        client=client, records=records, owner_id=user_id,
        account_id=account["_id"], key=idempotency_key,
        payload=payload, write=write_transaction,
    )
    return CreateSyntheticTransactionResponse.model_validate(snapshot)
