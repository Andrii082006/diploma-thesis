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
    get_account_for_user,
    list_accounts_for_user,
    list_transactions_for_account,
)
from app.schemas.banking import (
    AccountResponse,
    TransactionResponse,
)


router = APIRouter()


def build_account_response(
    account: dict,
) -> AccountResponse:
    return AccountResponse(
        id=str(account["_id"]),
        name=account["name"],
        masked_number=account[
            "masked_number"
        ],
        currency=account["currency"],
        balance_minor=account[
            "balance_minor"
        ],
        available_balance_minor=account[
            "available_balance_minor"
        ],
        status=account["status"],
    )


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
    "",
    response_model=list[AccountResponse],
    summary="Get current user's accounts",
)
async def get_accounts(
    current_user: dict = Depends(
        get_current_user
    ),
) -> list[AccountResponse]:
    accounts = await list_accounts_for_user(
        current_user["_id"]
    )

    return [
        build_account_response(account)
        for account in accounts
    ]


@router.get(
    "/{account_id}",
    response_model=AccountResponse,
    summary="Get account details",
)
async def get_account(
    account_id: str,
    current_user: dict = Depends(
        get_current_user
    ),
) -> AccountResponse:
    account = await get_account_for_user(
        account_id=account_id,
        user_id=current_user["_id"],
    )

    if account is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found.",
        )

    return build_account_response(
        account
    )


@router.get(
    "/{account_id}/transactions",
    response_model=list[
        TransactionResponse
    ],
    summary="Get account transactions",
)
async def get_account_transactions(
    account_id: str,
    current_user: dict = Depends(
        get_current_user
    ),
) -> list[TransactionResponse]:
    account = await get_account_for_user(
        account_id=account_id,
        user_id=current_user["_id"],
    )

    if account is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found.",
        )

    transactions = (
        await list_transactions_for_account(
            account_id=account_id,
            user_id=current_user["_id"],
        )
    )

    return [
        build_transaction_response(
            transaction
        )
        for transaction in transactions
    ]