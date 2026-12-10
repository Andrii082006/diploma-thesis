from pydantic import (
    BaseModel,
    Field,
    field_validator,
)


class CategoryPredictionRequest(
    BaseModel
):
    merchant: str = Field(
        min_length=1,
        max_length=100,
    )

    description: str = Field(
        min_length=1,
        max_length=250,
    )

    @field_validator(
        "merchant",
        "description",
    )
    @classmethod
    def normalize_text(
        cls,
        value: str,
    ) -> str:
        return " ".join(
            value.strip().split()
        )


class CategoryProbability(
    BaseModel
):
    category: str

    probability: float = Field(
        ge=0,
        le=1,
    )


class CategoryPredictionResponse(
    BaseModel
):
    category: str

    confidence: float = Field(
        ge=0,
        le=1,
    )

    model_version: str

    model_type: str

    top_predictions: list[
        CategoryProbability
    ]