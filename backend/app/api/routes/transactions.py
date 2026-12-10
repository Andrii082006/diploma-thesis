from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from app.api.dependencies import (
    get_current_user,
)
from app.repositories.banking import (
    get_transaction_for_user,
)
from app.schemas.banking import (
    TransactionResponse,
)


router = APIRouter()


def build_transaction_response(
    transaction: dict,
) -> TransactionResponse:
    return TransactionResponse(
        id=str(transaction["_id"]),
        account_id=str(
            transaction["account_id"]
        ),
        merchant=transaction["merchant"],
        description=transaction[
            "description"
        ],
        category=transaction["category"],
        amount_minor=transaction[
            "amount_minor"
        ],
        currency=transaction["currency"],
        booked_at=transaction[
            "booked_at"
        ],
        status=transaction["status"],
        risk_level=transaction[
            "risk_level"
        ],
        classification_confidence=(
            transaction[
                "classification_confidence"
            ]
        ),
        classification_model_version=(
            transaction[
                "classification_model_version"
            ]
        ),
        anomaly_score=transaction[
            "anomaly_score"
        ],
        anomaly_model_version=(
            transaction[
                "anomaly_model_version"
            ]
        ),
        explanation=transaction[
            "explanation"
        ],
    )


@router.get(
    "/{transaction_id}",
    response_model=TransactionResponse,
    summary="Get transaction details",
)
async def get_transaction(
    transaction_id: str,
    current_user: dict = Depends(
        get_current_user
    ),
) -> TransactionResponse:
    transaction = (
        await get_transaction_for_user(
            transaction_id=transaction_id,
            user_id=current_user["_id"],
        )
    )

    if transaction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found.",
        )

    return build_transaction_response(
        transaction
    )