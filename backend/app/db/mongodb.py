from pymongo import AsyncMongoClient
from pymongo.errors import PyMongoError

from app.core.config import settings


class MongoDatabase:
    def __init__(self) -> None:
        self.client: AsyncMongoClient | None = None

    async def connect(self) -> None:
        if self.client is not None:
            return

        self.client = AsyncMongoClient(
            settings.mongodb_uri,
            serverSelectionTimeoutMS=3000,
        )

    async def close(self) -> None:
        if self.client is None:
            return

        await self.client.close()
        self.client = None

    async def ping(self) -> bool:
        if self.client is None:
            return False

        try:
            await self.client.admin.command("ping")
            return True
        except PyMongoError:
            return False

    def get_database(self):
        if self.client is None:
            raise RuntimeError(
                "MongoDB client is not initialized."
            )

        return self.client[
            settings.mongodb_database
        ]


mongodb = MongoDatabase()