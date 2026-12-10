from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)
from pymongo.errors import DuplicateKeyError

from app.api.dependencies import (
    get_current_user,
)
from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.repositories.sessions import (
    consume_auth_session,
    create_auth_session,
    revoke_auth_session,
)
from app.repositories.users import (
    create_user,
    get_user_by_email,
    get_user_by_object_id,
)
from app.schemas.auth import (
    LoginRequest,
    LogoutRequest,
    LogoutResponse,
    RefreshRequest,
    RegisterRequest,
    RegisterResponse,
    TokenResponse,
    UserResponse,
)


router = APIRouter()


def build_user_response(
    user: dict,
) -> UserResponse:
    return UserResponse(
        id=str(user["_id"]),
        first_name=user["first_name"],
        last_name=user["last_name"],
        email=user["email"],
        base_currency=user[
            "base_currency"
        ],
        status=user["status"],
        created_at=user["created_at"],
    )


async def create_token_response(
    user: dict,
) -> TokenResponse:
    access_token, expires_in = (
        create_access_token(
            str(user["_id"])
        )
    )

    refresh_token, refresh_token_hash = (
        create_refresh_token()
    )

    await create_auth_session(
        user_id=user["_id"],
        refresh_token_hash=refresh_token_hash,
    )

    refresh_expires_in = (
        settings.refresh_token_expire_days
        * 24
        * 60
        * 60
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=expires_in,
        refresh_expires_in=refresh_expires_in,
        user=build_user_response(user),
    )


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
)
async def register_user(
    request: RegisterRequest,
) -> RegisterResponse:
    existing_user = await get_user_by_email(
        request.email
    )

    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "An account with this email "
                "already exists."
            ),
        )

    hashed_password = hash_password(
        request.password
    )

    try:
        user = await create_user(
            first_name=request.first_name,
            last_name=request.last_name,
            email=request.email,
            password_hash=hashed_password,
        )
    except DuplicateKeyError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "An account with this email "
                "already exists."
            ),
        ) from error

    return RegisterResponse(
        message="Account created successfully.",
        user=build_user_response(user),
    )


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Sign in",
)
async def login_user(
    request: LoginRequest,
) -> TokenResponse:
    user = await get_user_by_email(
        request.email
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    password_is_valid = verify_password(
        request.password,
        user["password_hash"],
    )

    if not password_is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "This account is not active."
            ),
        )

    return await create_token_response(
        user
    )


@router.post(
    "/refresh",
    response_model=TokenResponse,
    summary="Refresh authentication tokens",
)
async def refresh_tokens(
    request: RefreshRequest,
) -> TokenResponse:
    refresh_token_hash = hash_refresh_token(
        request.refresh_token
    )

    session = await consume_auth_session(
        refresh_token_hash
    )

    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=(
                "Refresh token is invalid "
                "or expired."
            ),
        )

    user = await get_user_by_object_id(
        session["user_id"]
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User no longer exists.",
        )

    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "This account is not active."
            ),
        )

    return await create_token_response(
        user
    )


@router.post(
    "/logout",
    response_model=LogoutResponse,
    summary="Sign out",
)
async def logout_user(
    request: LogoutRequest,
) -> LogoutResponse:
    refresh_token_hash = hash_refresh_token(
        request.refresh_token
    )

    await revoke_auth_session(
        refresh_token_hash
    )

    return LogoutResponse(
        message="Signed out successfully."
    )


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user",
)
async def get_me(
    current_user: dict = Depends(
        get_current_user
    ),
) -> UserResponse:
    return build_user_response(
        current_user
    )