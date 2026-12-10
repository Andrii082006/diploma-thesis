from pymongo import ASCENDING, DESCENDING

from app.db.mongodb import mongodb


async def create_database_indexes() -> None:
    database = mongodb.get_database()

    users = database["users"]

    await users.create_index(
        [
            (
                "email",
                ASCENDING,
            ),
        ],
        unique=True,
        name="users_email_unique",
    )

    await users.create_index(
        [
            (
                "created_at",
                ASCENDING,
            ),
        ],
        name="users_created_at",
    )

    sessions = database["auth_sessions"]

    await sessions.create_index(
        [
            (
                "refresh_token_hash",
                ASCENDING,
            ),
        ],
        unique=True,
        name="auth_sessions_refresh_token_unique",
    )

    await sessions.create_index(
        [
            (
                "user_id",
                ASCENDING,
            ),
        ],
        name="auth_sessions_user_id",
    )

    await sessions.create_index(
        [
            (
                "expires_at",
                ASCENDING,
            ),
        ],
        expireAfterSeconds=0,
        name="auth_sessions_expires_at_ttl",
    )

    accounts = database["accounts"]

    await accounts.create_index(
        [
            (
                "user_id",
                ASCENDING,
            ),
            (
                "account_code",
                ASCENDING,
            ),
        ],
        unique=True,
        name="accounts_user_code_unique",
    )

    await accounts.create_index(
        [
            (
                "user_id",
                ASCENDING,
            ),
            (
                "created_at",
                ASCENDING,
            ),
        ],
        name="accounts_user_created_at",
    )

    transactions = database[
        "transactions"
    ]

    await transactions.create_index(
        [
            (
                "user_id",
                ASCENDING,
            ),
            (
                "booked_at",
                DESCENDING,
            ),
        ],
        name="transactions_user_booked_at",
    )

    await transactions.create_index(
        [
            (
                "account_id",
                ASCENDING,
            ),
            (
                "booked_at",
                DESCENDING,
            ),
        ],
        name="transactions_account_booked_at",
    )

    await transactions.create_index(
        [
            (
                "user_id",
                ASCENDING,
            ),
            (
                "demo_code",
                ASCENDING,
            ),
        ],
        unique=True,
        partialFilterExpression={
            "demo_code": {
                "$type": "string",
            },
        },
        name="transactions_demo_code_unique",
    )