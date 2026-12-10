from functools import lru_cache
from pathlib import Path

from pydantic_settings import (
    BaseSettings,
    SettingsConfigDict,
)


BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_name: str = "AI Banking API"
    app_version: str = "0.1.0"
    environment: str = "development"

    api_v1_prefix: str = "/api/v1"

    cors_origins: str = (
        "http://localhost:8081,"
        "http://127.0.0.1:8081"
    )

    mongodb_uri: str = (
        "mongodb://127.0.0.1:27017/"
        "ai_banking?"
        "replicaSet=rs0&"
        "directConnection=true"
    )

    mongodb_database: str = "ai_banking"

    jwt_secret_key: str
    jwt_algorithm: str = "HS256"

    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 30

    ai_service_url: str = (
        "http://127.0.0.1:8001"
    )

    ai_service_timeout_seconds: float = 5.0

    ai_category_confidence_threshold: float = 0.55

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    @property
    def cors_origin_list(
        self,
    ) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def normalized_ai_service_url(
        self,
    ) -> str:
        return self.ai_service_url.rstrip("/")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
