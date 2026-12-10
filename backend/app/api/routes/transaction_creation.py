from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Header,
    status,
)

from app.api.dependencies import (
    get_current_user,
)
from app.schemas.transaction_creation import (
    CreateSyntheticTransactionRequest,
    CreateSyntheticTransactionResponse,
)
from app.services.ai_client import (
    AIServiceResponseError,
    AIServiceUnavailableError,
)
from app.services.transaction_idempotency import (
    InvalidIdempotencyKey, IdempotencyConflict,
)
from app.services.transaction_creation import (
    AccountNotActiveError,
    AccountNotFoundError,
    DatabaseNotReadyError,
    create_synthetic_transaction,
)


router = APIRouter()


@router.post(
    "/{account_id}/transactions",
    response_model=(
        CreateSyntheticTransactionResponse
    ),
    status_code=(
        status.HTTP_201_CREATED
    ),
    summary=(
        "Create a synthetic transaction"
    ),
    description=(
        "Creates an educational synthetic "
        "transaction, classifies its "
        "category using the internal AI "
        "service and updates the account "
        "balance atomically."
    ),
)
async def create_transaction(
    account_id: str,
    request: (
        CreateSyntheticTransactionRequest
    ),
    idempotency_key: str = Header(
        ..., alias="Idempotency-Key", min_length=1, max_length=128,
        description="Unique key per transaction intent; reuse for retries.",
    ),
    current_user: dict = Depends(
        get_current_user
    ),
) -> CreateSyntheticTransactionResponse:
    try:
        return (
            await create_synthetic_transaction(
                user_id=(
                    current_user["_id"]
                ),
                account_id=account_id,
                request=request,
                idempotency_key=idempotency_key,
            )
        )

    except InvalidIdempotencyKey as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    except IdempotencyConflict as error:
        raise HTTPException(status_code=409, detail=str(error)) from error

    except AccountNotFoundError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_404_NOT_FOUND
            ),
            detail="Account not found.",
        ) from error

    except AccountNotActiveError as error:
        raise HTTPException(
            status_code=(
                status.HTTP_409_CONFLICT
            ),
            detail=str(error),
        ) from error

    except AIServiceUnavailableError as error:
        raise HTTPException(
            status_code=(
                status
                .HTTP_503_SERVICE_UNAVAILABLE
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
            detail=(
                "Transaction classification "
                "service returned an "
                "invalid response."
            ),
        ) from error

    except DatabaseNotReadyError as error:
        raise HTTPException(
            status_code=(
                status
                .HTTP_503_SERVICE_UNAVAILABLE
            ),
            detail=(
                "Database is unavailable."
            ),
        ) from error