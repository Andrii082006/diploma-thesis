import hashlib
import random

from datetime import (
    datetime,
    time,
    timedelta,
    timezone,
)

from bson import ObjectId
from pymongo import MongoClient

from app.core.config import settings


DEMO_ACCOUNT_NAME = "Forecast Demo Account"
SEED_VERSION = "forecast-demo-1.0.0"

HISTORY_DAYS = 180
RANDOM_SEED = 42

INITIAL_BALANCE_MINOR = 1_000_000

CURRENCY = "PLN"


def create_demo_account_id(
    user_id: ObjectId,
) -> ObjectId:
    digest = hashlib.sha256(
        f"{user_id}:{SEED_VERSION}".encode(
            "utf-8"
        )
    ).hexdigest()

    return ObjectId(
        digest[:24]
    )


def create_transaction(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    day,
    hour: int,
    merchant: str,
    description: str,
    category: str,
    amount_minor: int,
) -> dict:

    booked_at = datetime.combine(
        day,

        time(hour=hour),

        tzinfo=timezone.utc,
    )

    return {
        "_id": ObjectId(),

        "user_id": user_id,
        "account_id": account_id,

        "merchant": merchant,
        "description": description,

        "category": category,
        "predicted_category": category,

        "amount_minor": amount_minor,
        "currency": CURRENCY,

        "status": "completed",

        "booked_at": booked_at,
        "created_at": booked_at,
        "updated_at": booked_at,

        "classification_confidence": 0.0,

        "classification_model_version": (
            "not-evaluated"
        ),

        "classification_source": (
            "synthetic-seed"
        ),

        "classification_review_required": False,

        "classification_threshold": 0.0,

        "classification_top_predictions": [],

        "anomaly_category": category,

        "anomaly_score": 0.0,

        "anomaly_decision_score": 0.0,

        "anomaly_threshold": 1.0,

        "anomaly_model_version": (
            "not-evaluated"
        ),

        "anomaly_source": (
            "synthetic-seed"
        ),

        "risk_level": "normal",

        "explanation": [
            (
                "This transaction was generated "
                "for the synthetic forecasting dataset."
            ),
            (
                "The category is a predefined "
                "synthetic label, not an ML prediction."
            ),
            (
                "Classification and anomaly models "
                "were not executed for this record."
            ),
        ],

        "data_source": "synthetic_forecast_demo",

        "seed_version": SEED_VERSION,
    }


def generate_transactions(
    *,
    user_id: ObjectId,
    account_id: ObjectId,
    start_date,
) -> list[dict]:

    randomizer = random.Random(
        RANDOM_SEED
    )

    transactions: list[dict] = []

    for offset in range(
        HISTORY_DAYS
    ):
        day = (
            start_date
            + timedelta(days=offset)
        )

        def add(
            *,
            hour: int,
            merchant: str,
            description: str,
            category: str,
            amount_minor: int,
        ) -> None:
            transactions.append(
                create_transaction(
                    user_id=user_id,

                    account_id=account_id,

                    day=day,

                    hour=hour,

                    merchant=merchant,

                    description=description,

                    category=category,

                    amount_minor=amount_minor,
                )
            )

        # Regular monthly salary.

        if day.day == 25:
            add(
                hour=9,

                merchant="Northwind Payroll",

                description=(
                    "Monthly salary payment"
                ),

                category="Income",

                amount_minor=560000,
            )

        # Monthly housing payment.

        if day.day == 1:
            add(
                hour=10,

                merchant="Example Housing",

                description=(
                    "Monthly apartment rent"
                ),

                category="Transfer",

                amount_minor=-180000,
            )

        # Monthly subscription.

        if day.day == 10:
            add(
                hour=12,

                merchant="Streaming Service",

                description=(
                    "Monthly video subscription"
                ),

                category="Subscriptions",

                amount_minor=-4999,
            )

        # Daily expenses.

        add(
            hour=randomizer.randint(
                8,
                20,
            ),

            merchant="Local Market",

            description=(
                "Daily food and groceries"
            ),

            category="Food",

            amount_minor=-randomizer.randint(
                1500,
                5000,
            ),
        )

        # Larger weekly grocery purchases.

        if day.weekday() == 5:
            add(
                hour=13,

                merchant="Local Supermarket",

                description=(
                    "Weekly groceries and vegetables"
                ),

                category="Food",

                amount_minor=-randomizer.randint(
                    10000,
                    18000,
                ),
            )

        # Weekday transport.

        if day.weekday() < 5:
            add(
                hour=8,

                merchant="City Transport",

                description=(
                    "Public transport ticket"
                ),

                category="Transport",

                amount_minor=-randomizer.randint(
                    400,
                    1200,
                ),
            )

        # Occasional shopping expenses.

        if randomizer.random() < 0.06:
            add(
                hour=17,

                merchant="Retail Store",

                description=(
                    "Occasional retail purchase"
                ),

                category="Shopping",

                amount_minor=-randomizer.randint(
                    3000,
                    15000,
                ),
            )

    transactions.sort(
        key=lambda item: item["booked_at"]
    )

    return transactions


def print_summary(
    *,
    account: dict,
    transaction_count: int,
) -> None:

    print()
    print("Forecast Demo Account")
    print("=====================")

    print(
        f"Account ID: {account['_id']}"
    )

    print(
        f"Account name: {account['name']}"
    )

    print(
        f"Currency: {account['currency']}"
    )

    print(
        f"Transactions: {transaction_count}"
    )

    print(
        "Current balance: "
        f"{account['balance_minor'] / 100:.2f} PLN"
    )

    print()
    print("Backend forecast endpoint:")

    print(
        "/api/v1/ml/forecast/"
        f"{account['_id']}"
        "?horizon_days=30"
    )


def main() -> None:

    if settings.environment.lower() != "development":
        raise RuntimeError(
            "This script is allowed only "
            "in the development environment."
        )

    print()
    print("AI Banking Forecast Demo Seeder")
    print("===============================")

    email = input(
        "Enter your registered account email: "
    ).strip().lower()

    if not email:
        raise ValueError(
            "Email cannot be empty."
        )

    with MongoClient(
        settings.mongodb_uri,

        serverSelectionTimeoutMS=5000,
    ) as client:

        client.admin.command(
            "ping"
        )

        database = client[
            settings.mongodb_database
        ]

        users = database["users"]

        accounts = database["accounts"]

        transactions_collection = (
            database["transactions"]
        )

        user = users.find_one(
            {
                "email": email,
            }
        )

        if user is None:
            raise RuntimeError(
                "No registered user was found."
            )

        if user.get("status") != "active":
            raise RuntimeError(
                "The selected user is not active."
            )

        user_id = user["_id"]

        account_id = create_demo_account_id(
            user_id
        )

        existing_account = accounts.find_one(
            {
                "_id": account_id,
            }
        )

        if existing_account is not None:

            if (
                existing_account["user_id"]
                != user_id
            ):
                raise RuntimeError(
                    "Unexpected demo account owner."
                )

            print()
            print(
                "The demo account already exists."
            )

            print(
                "No additional transactions "
                "were inserted."
            )

            count = (
                transactions_collection.count_documents(
                    {
                        "account_id": account_id,

                        "user_id": user_id,
                    }
                )
            )

            print_summary(
                account=existing_account,

                transaction_count=count,
            )

            return

        template_account = accounts.find_one(
            {
                "user_id": user_id,

                "currency": CURRENCY,

                "status": "active",
            }
        )

        if template_account is None:
            raise RuntimeError(
                "The user must have at least "
                "one active PLN account."
            )

        today = datetime.now(
            timezone.utc
        ).date()

        start_date = (
            today
            - timedelta(days=HISTORY_DAYS)
        )

        end_date = (
            today - timedelta(days=1)
        )

        transactions = generate_transactions(
            user_id=user_id,

            account_id=account_id,

            start_date=start_date,
        )

        total_income = sum(
            item["amount_minor"]

            for item in transactions

            if item["amount_minor"] > 0
        )

        total_expense = sum(
            abs(item["amount_minor"])

            for item in transactions

            if item["amount_minor"] < 0
        )

        final_balance = (
            INITIAL_BALANCE_MINOR

            + total_income

            - total_expense
        )

        now = datetime.now(
            timezone.utc
        )

        account = {
            "_id": account_id,

            "user_id": user_id,

            "name": DEMO_ACCOUNT_NAME,

            "currency": CURRENCY,

            "status": "active",

            "masked_number": (
                f"**** {int(str(account_id), 16) % 10000:04d}"
            ),

            "balance_minor": final_balance,

            "available_balance_minor": (
                final_balance
            ),

            "opening_balance_minor": (
                INITIAL_BALANCE_MINOR
            ),

            "created_at": datetime.combine(
                start_date,

                time.min,

                tzinfo=timezone.utc,
            ),

            "updated_at": now,

            "data_source": (
                "synthetic_forecast_demo"
            ),

            "seed_version": SEED_VERSION,
        }

        # Preserve the existing account type
        # naming convention used by the backend.

        for field in (
            "type",
            "account_type",
        ):
            if field in template_account:
                account[field] = (
                    template_account[field]
                )

        print()
        print(
            f"History start: {start_date}"
        )

        print(
            f"History end: {end_date}"
        )

        print(
            f"History days: {HISTORY_DAYS}"
        )

        print(
            f"Transactions to insert: {len(transactions)}"
        )

        print(
            "Opening balance: "
            f"{INITIAL_BALANCE_MINOR / 100:.2f} PLN"
        )

        print(
            "Total income: "
            f"{total_income / 100:.2f} PLN"
        )

        print(
            "Total expenses: "
            f"{total_expense / 100:.2f} PLN"
        )

        print(
            "Final balance: "
            f"{final_balance / 100:.2f} PLN"
        )

        print()
        print(
            "Existing accounts and transactions "
            "will not be modified."
        )

        confirmation = input(
            "Type YES to create the demo account: "
        ).strip()

        if confirmation != "YES":
            print(
                "Operation cancelled."
            )

            return

        def write_seed(session):
            accounts.insert_one(
                account,

                session=session,
            )

            transactions_collection.insert_many(
                transactions,

                ordered=True,

                session=session,
            )

        with client.start_session() as session:
            session.with_transaction(
                write_seed
            )

        stored_account = accounts.find_one(
            {
                "_id": account_id,

                "user_id": user_id,
            }
        )

        if stored_account is None:
            raise RuntimeError(
                "Demo account verification failed."
            )

        stored_transactions = list(
            transactions_collection.find(
                {
                    "user_id": user_id,

                    "account_id": account_id,
                },

                projection={
                    "_id": 0,

                    "amount_minor": 1,
                },
            )
        )

        verified_balance = (
            INITIAL_BALANCE_MINOR

            + sum(
                item["amount_minor"]

                for item in stored_transactions
            )
        )

        if (
            verified_balance
            != stored_account["balance_minor"]
        ):
            raise RuntimeError(
                "Balance consistency verification failed."
            )

        if (
            len(stored_transactions)
            != len(transactions)
        ):
            raise RuntimeError(
                "Transaction count verification failed."
            )

        print()
        print(
            "Demo account created successfully."
        )

        print(
            "Balance consistency: PASSED"
        )

        print(
            "Transaction count: PASSED"
        )

        print_summary(
            account=stored_account,

            transaction_count=len(
                stored_transactions
            ),
        )


if __name__ == "__main__":
    main()