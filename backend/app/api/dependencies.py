import jwt
from fastapi import (
    Depends,
    HTTPException,
    status,
)
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

from app.core.security import (
    decode_access_token,
)
from app.repositories.users import (
    get_user_by_id,
)


bearer_scheme = HTTPBearer(
    auto_error=False
)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials
    | None = Depends(bearer_scheme),
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=(
            "Authentication credentials "
            "are invalid or expired."
        ),
        headers={
            "WWW-Authenticate": "Bearer",
        },
    )

    if credentials is None:
        raise credentials_exception

    token = credentials.credentials

    try:
        payload = decode_access_token(
            token
        )
    except jwt.InvalidTokenError as error:
        raise credentials_exception from error

    if payload.get("type") != "access":
        raise credentials_exception

    user_id = payload.get("sub")

    if not isinstance(user_id, str):
        raise credentials_exception

    user = await get_user_by_id(
        user_id
    )

    if user is None:
        raise credentials_exception

    if user.get("status") != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "This account is not active."
            ),
        )

    return user