import asyncio

from app.db.mongodb import mongodb
from app.repositories.banking import (
    seed_demo_banking_data_for_user,
)
from app.repositories.users import (
    get_users_collection,
)


async def main() -> None:
    await mongodb.connect()

    try:
        users = get_users_collection()

        cursor = users.find({})

        seeded_users = 0

        async for user in cursor:
            await seed_demo_banking_data_for_user(
                user["_id"]
            )

            seeded_users += 1

        print(
            f"Demo banking data seeded "
            f"for {seeded_users} user(s)."
        )
    finally:
        await mongodb.close()


if __name__ == "__main__":
    asyncio.run(main())