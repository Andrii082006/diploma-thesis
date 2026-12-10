from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


RecommendationPriority = Literal[
    "high",
    "medium",
    "low",
    "info",
]

RecommendationKind = Literal[
    "negative_balance",
    "negative_cashflow",
    "spending_concentration",
    "spending_increase",
    "unusual_transactions",
    "insufficient_history",
    "stable_profile",
    "budget_near_limit",
    "budget_limit_reached",
]

RecommendationSource = Literal[
    "forecasting",
    "cashflow_analysis",
    "category_analysis",
    "anomaly_detection",
    "history_analysis",
]


class RecommendationEvidence(BaseModel):
    label: str
    value: int | float | str
    unit: str


class FinancialRecommendation(BaseModel):
    id: str
    kind: RecommendationKind
    priority: RecommendationPriority
    source: RecommendationSource

    title: str
    message: str
    suggested_action: str

    fingerprint: str | None = None

    feedback: Literal[
        "helpful",
        "not_helpful",
        "dismissed",
    ] | None = None

    evidence: list[RecommendationEvidence] = Field(
        default_factory=list
    )


class RecommendationResponse(BaseModel):
    account_id: str
    account_name: str
    currency: str

    engine_version: str
    engine_type: str

    analysis_start: date
    analysis_end: date
    history_days: int
    previous_period_available: bool

    current_balance_minor: int

    total_income_minor: int
    total_expense_minor: int
    net_cashflow_minor: int

    unusual_transactions_count: int

    forecast_status: Literal[
        "ok",
        "insufficient_history",
        "unavailable",
    ]

    forecast_model_version: str | None = None

    recommendations_count: int

    recommendations: list[FinancialRecommendation]

    data_source: Literal["mongodb"] = "mongodb"

    disclaimer: str

FeedbackAction = Literal[
    "helpful",
    "not_helpful",
    "dismissed",
    "clear",
]


class RecommendationFeedbackRequest(BaseModel):
    recommendation_id: str = Field(
        min_length=1,
        max_length=100,
    )

    fingerprint: str = Field(
        pattern=r"^[a-f0-9]{64}$",
    )

    action: FeedbackAction


class RecommendationFeedbackResponse(BaseModel):
    account_id: str
    recommendation_id: str
    fingerprint: str

    feedback: Literal[
        "helpful",
        "not_helpful",
        "dismissed",
    ] | None

    message: str
