from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo.asynchronous.collection import (
    AsyncCollection,
)

from app.db.mongodb import mongodb


UserDocument = dict[str, Any]


def get_users_collection() -> AsyncCollection:
    database = mongodb.get_database()

    return database["users"]


async def create_user(
    *,
    first_name: str,
    last_name: str,
    email: str,
    password_hash: str,
) -> UserDocument:
    collection = get_users_collection()

    now = datetime.now(timezone.utc)

    document: UserDocument = {
        "first_name": first_name,
        "last_name": last_name,
        "email": email,
        "password_hash": password_hash,
        "base_currency": "PLN",
        "status": "active",
        "mfa_enabled": False,
        "created_at": now,
        "updated_at": now,
    }

    result = await collection.insert_one(
        document
    )

    document["_id"] = result.inserted_id

    return document


async def get_user_by_email(
    email: str,
) -> UserDocument | None:
    collection = get_users_collection()

    return await collection.find_one(
        {
            "email": email,
        }
    )


async def get_user_by_id(
    user_id: str,
) -> UserDocument | None:
    collection = get_users_collection()

    try:
        object_id = ObjectId(user_id)
    except InvalidId:
        return None

    return await collection.find_one(
        {
            "_id": object_id,
        }
    )


async def get_user_by_object_id(
    user_id: ObjectId,
) -> UserDocument | None:
    collection = get_users_collection()

    return await collection.find_one(
        {
            "_id": user_id,
        }
    )