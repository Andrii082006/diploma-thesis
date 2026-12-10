from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo import ReturnDocument
from pymongo.asynchronous.collection import (
    AsyncCollection,
)

from app.db.mongodb import mongodb


AccountDocument = dict[str, Any]
TransactionDocument = dict[str, Any]


def get_accounts_collection() -> AsyncCollection:
    database = mongodb.get_database()

    return database["accounts"]


def get_transactions_collection() -> AsyncCollection:
    database = mongodb.get_database()

    return database["transactions"]


def parse_object_id(
    value: str,
) -> ObjectId | None:
    try:
        return ObjectId(value)
    except InvalidId:
        return None


async def list_accounts_for_user(
    user_id: ObjectId,
) -> list[AccountDocument]:
    collection = get_accounts_collection()

    cursor = collection.find(
        {
            "user_id": user_id,
        }
    ).sort(
        "created_at",
        1,
    )

    accounts: list[AccountDocument] = []

    async for account in cursor:
        accounts.append(account)

    return accounts


async def get_account_for_user(
    *,
    account_id: str,
    user_id: ObjectId,
) -> AccountDocument | None:
    object_id = parse_object_id(
        account_id
    )

    if object_id is None:
        return None

    collection = get_accounts_collection()

    return await collection.find_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )


async def list_transactions_for_account(
    *,
    account_id: str,
    user_id: ObjectId,
) -> list[TransactionDocument]:
    account_object_id = parse_object_id(
        account_id
    )

    if account_object_id is None:
        return []

    collection = get_transactions_collection()

    cursor = collection.find(
        {
            "account_id": account_object_id,
            "user_id": user_id,
        }
    ).sort(
        "booked_at",
        -1,
    )

    transactions: list[
        TransactionDocument
    ] = []

    async for transaction in cursor:
        transactions.append(
            transaction
        )

    return transactions


async def get_transaction_for_user(
    *,
    transaction_id: str,
    user_id: ObjectId,
) -> TransactionDocument | None:
    object_id = parse_object_id(
        transaction_id
    )

    if object_id is None:
        return None

    collection = get_transactions_collection()

    return await collection.find_one(
        {
            "_id": object_id,
            "user_id": user_id,
        }
    )


async def seed_demo_banking_data_for_user(
    user_id: ObjectId,
) -> None:
    accounts = get_accounts_collection()
    transactions = (
        get_transactions_collection()
    )

    now = datetime.now(timezone.utc)

    main_account = (
        await accounts.find_one_and_update(
            {
                "user_id": user_id,
                "account_code": "main-account",
            },
            {
                "$setOnInsert": {
                    "user_id": user_id,
                    "account_code": "main-account",
                    "name": "Main Account",
                    "masked_number": "PL••••••7890",
                    "currency": "PLN",
                    "balance_minor": 1245080,
                    "available_balance_minor": 1245080,
                    "status": "active",
                    "created_at": now,
                    "updated_at": now,
                    "data_source": "synthetic",
                },
            },
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )
    )

    savings_account = (
        await accounts.find_one_and_update(
            {
                "user_id": user_id,
                "account_code": "savings-account",
            },
            {
                "$setOnInsert": {
                    "user_id": user_id,
                    "account_code": "savings-account",
                    "name": "Savings Account",
                    "masked_number": "PL••••••4412",
                    "currency": "PLN",
                    "balance_minor": 825000,
                    "available_balance_minor": 825000,
                    "status": "active",
                    "created_at": now,
                    "updated_at": now,
                    "data_source": "synthetic",
                },
            },
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )
    )

    demo_transactions = [
        {
            "demo_code": "transaction-001",
            "account_id": main_account["_id"],
            "merchant": "Example Market",
            "description": "Card payment",
            "category": "Food",
            "amount_minor": -8450,
            "currency": "PLN",
            "booked_at": datetime(
                2026,
                11,
                5,
                8,
                45,
                tzinfo=timezone.utc,
            ),
            "status": "completed",
            "risk_level": "normal",
            "classification_confidence": 0.96,
            "classification_model_version": (
                "category-1.2.0"
            ),
            "anomaly_score": 0.08,
            "anomaly_model_version": (
                "anomaly-1.0.0"
            ),
            "explanation": [
                "Amount is consistent with previous grocery purchases.",
                "Merchant category matches normal spending behavior.",
            ],
        },
        {
            "demo_code": "transaction-002",
            "account_id": main_account["_id"],
            "merchant": "City Transport",
            "description": "Public transport ticket",
            "category": "Transport",
            "amount_minor": -480,
            "currency": "PLN",
            "booked_at": datetime(
                2026,
                11,
                5,
                7,
                20,
                tzinfo=timezone.utc,
            ),
            "status": "completed",
            "risk_level": "normal",
            "classification_confidence": 0.99,
            "classification_model_version": (
                "category-1.2.0"
            ),
            "anomaly_score": 0.04,
            "anomaly_model_version": (
                "anomaly-1.0.0"
            ),
            "explanation": [
                "Transaction amount is typical for public transport.",
                "Transaction time matches previous commuting activity.",
            ],
        },
        {
            "demo_code": "transaction-003",
            "account_id": main_account["_id"],
            "merchant": "Monthly Salary",
            "description": "Salary payment",
            "category": "Income",
            "amount_minor": 560000,
            "currency": "PLN",
            "booked_at": datetime(
                2026,
                11,
                1,
                6,
                0,
                tzinfo=timezone.utc,
            ),
            "status": "completed",
            "risk_level": "normal",
            "classification_confidence": 0.99,
            "classification_model_version": (
                "category-1.2.0"
            ),
            "anomaly_score": 0.03,
            "anomaly_model_version": (
                "anomaly-1.0.0"
            ),
            "explanation": [
                "Recurring incoming payment matches previous salary behavior.",
            ],
        },
        {
            "demo_code": "transaction-004",
            "account_id": main_account["_id"],
            "merchant": "Online Electronics",
            "description": "Online purchase",
            "category": "Shopping",
            "amount_minor": -129900,
            "currency": "PLN",
            "booked_at": datetime(
                2026,
                10,
                29,
                21,
                32,
                tzinfo=timezone.utc,
            ),
            "status": "completed",
            "risk_level": "elevated",
            "classification_confidence": 0.91,
            "classification_model_version": (
                "category-1.2.0"
            ),
            "anomaly_score": 0.82,
            "anomaly_model_version": (
                "anomaly-1.0.0"
            ),
            "explanation": [
                "Amount is significantly higher than the user's average purchase.",
                "Merchant has not appeared in previous transactions.",
                "Transaction occurred at an unusual time.",
            ],
        },
        {
            "demo_code": "transaction-005",
            "account_id": main_account["_id"],
            "merchant": "Streaming Service",
            "description": "Monthly subscription",
            "category": "Subscriptions",
            "amount_minor": -4999,
            "currency": "PLN",
            "booked_at": datetime(
                2026,
                10,
                28,
                5,
                10,
                tzinfo=timezone.utc,
            ),
            "status": "completed",
            "risk_level": "normal",
            "classification_confidence": 0.98,
            "classification_model_version": (
                "category-1.2.0"
            ),
            "anomaly_score": 0.07,
            "anomaly_model_version": (
                "anomaly-1.0.0"
            ),
            "explanation": [
                "Recurring subscription matches historical payment behavior.",
            ],
        },
        {
            "demo_code": "transaction-006",
            "account_id": savings_account["_id"],
            "merchant": "Savings Transfer",
            "description": (
                "Transfer from Main Account"
            ),
            "category": "Transfer",
            "amount_minor": 100000,
            "currency": "PLN",
            "booked_at": datetime(
                2026,
                11,
                1,
                12,
                0,
                tzinfo=timezone.utc,
            ),
            "status": "completed",
            "risk_level": "normal",
            "classification_confidence": 0.97,
            "classification_model_version": (
                "category-1.2.0"
            ),
            "anomaly_score": 0.05,
            "anomaly_model_version": (
                "anomaly-1.0.0"
            ),
            "explanation": [
                "Transfer is consistent with regular savings activity.",
            ],
        },
    ]

    for transaction in demo_transactions:
        await transactions.update_one(
            {
                "user_id": user_id,
                "demo_code": transaction[
                    "demo_code"
                ],
            },
            {
                "$setOnInsert": {
                    **transaction,
                    "user_id": user_id,
                    "created_at": now,
                    "updated_at": now,
                    "data_source": "synthetic",
                },
            },
            upsert=True,
        )