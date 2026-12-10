from functools import lru_cache
from pathlib import Path

from pydantic_settings import (
    BaseSettings,
    SettingsConfigDict,
)


BASE_DIR = (
    Path(__file__)
    .resolve()
    .parents[2]
)


class Settings(BaseSettings):
    app_name: str = (
        "AI Banking AI Service"
    )

    app_version: str = "0.2.0"

    environment: str = (
        "development"
    )

    api_v1_prefix: str = (
        "/api/v1"
    )

    category_model_path: str = (
        "artifacts/"
        "category_classifier.joblib"
    )

    anomaly_model_path: str = (
        "artifacts/"
        "anomaly_detector.joblib"
    )

    model_config = (
        SettingsConfigDict(
            env_file=str(
                BASE_DIR / ".env"
            ),
            env_file_encoding=(
                "utf-8"
            ),
            extra="ignore",
            case_sensitive=False,
        )
    )

    @property
    def category_model_file(
        self,
    ) -> Path:
        path = Path(
            self.category_model_path
        )

        if path.is_absolute():
            return path

        return BASE_DIR / path

    @property
    def anomaly_model_file(
        self,
    ) -> Path:
        path = Path(
            self.anomaly_model_path
        )

        if path.is_absolute():
            return path

        return BASE_DIR / path


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()