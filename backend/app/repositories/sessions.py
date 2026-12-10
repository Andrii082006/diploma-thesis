from datetime import (
    datetime,
    timedelta,
    timezone,
)
from typing import Any

from bson import ObjectId
from pymongo import ReturnDocument
from pymongo.asynchronous.collection import (
    AsyncCollection,
)

from app.core.config import settings
from app.db.mongodb import mongodb


SessionDocument = dict[str, Any]


def get_sessions_collection() -> AsyncCollection:
    database = mongodb.get_database()

    return database["auth_sessions"]


async def create_auth_session(
    *,
    user_id: ObjectId,
    refresh_token_hash: str,
) -> SessionDocument:
    collection = get_sessions_collection()

    now = datetime.now(timezone.utc)

    expires_at = now + timedelta(
        days=settings.refresh_token_expire_days
    )

    document: SessionDocument = {
        "user_id": user_id,
        "refresh_token_hash": refresh_token_hash,
        "created_at": now,
        "updated_at": now,
        "expires_at": expires_at,
        "revoked_at": None,
    }

    result = await collection.insert_one(
        document
    )

    document["_id"] = result.inserted_id

    return document


async def consume_auth_session(
    refresh_token_hash: str,
) -> SessionDocument | None:
    collection = get_sessions_collection()

    now = datetime.now(timezone.utc)

    return await collection.find_one_and_update(
        {
            "refresh_token_hash": refresh_token_hash,
            "revoked_at": None,
            "expires_at": {
                "$gt": now,
            },
        },
        {
            "$set": {
                "revoked_at": now,
                "updated_at": now,
            },
        },
        return_document=ReturnDocument.BEFORE,
    )


async def revoke_auth_session(
    refresh_token_hash: str,
) -> bool:
    collection = get_sessions_collection()

    now = datetime.now(timezone.utc)

    result = await collection.update_one(
        {
            "refresh_token_hash": refresh_token_hash,
            "revoked_at": None,
        },
        {
            "$set": {
                "revoked_at": now,
                "updated_at": now,
            },
        },
    )

    return result.modified_count > 0