from fastapi import APIRouter, Depends, HTTPException

from app.api.dependencies import get_current_user

from app.schemas.budget import (
    AccountBudgetResponse,
    BudgetUpdateRequest,
)

from app.services.budgets import (
    get_account_budgets,
    update_account_budget,
)

from app.services.forecasting import (
    ForecastAccountNotFoundError,
    ForecastUnsupportedCurrencyError,
)


router = APIRouter()


@router.get(
    "/budgets/{account_id}",
    response_model=AccountBudgetResponse,
)
async def read_budgets(
    account_id: str,
    current_user: dict = Depends(get_current_user),
):
    try:
        return await get_account_budgets(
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


@router.post(
    "/budgets/{account_id}",
    response_model=AccountBudgetResponse,
)
async def save_budget(
    account_id: str,
    request: BudgetUpdateRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        return await update_account_budget(
            user_id=current_user["_id"],
            account_id=account_id,
            request=request,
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
