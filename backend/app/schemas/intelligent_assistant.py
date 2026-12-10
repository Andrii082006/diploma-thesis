from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


AssistantToolName = Literal[
    "account_balance",
    "financial_forecast",
    "personal_budgets",
    "recommendations",
    "cashflow_analysis",
    "anomaly_analysis",
    "category_analysis",
    "transaction_search",
    "what_if_simulation",
    "savings_goals",
    "financial_alerts",
]

AssistantToolStatus = Literal[
    "completed",
    "unavailable",
    "insufficient_history",
]


class IntelligentAssistantRequest(BaseModel):
    conversation_id: str | None = Field(
        default=None,
        pattern=r"^[a-fA-F0-9]{24}$",
    )

    account_id: str = Field(
        pattern=r"^[a-fA-F0-9]{24}$",
    )

    message: str = Field(
        min_length=1,
        max_length=2000,
    )

    @field_validator("message")
    @classmethod
    def normalize_message(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Message cannot be empty.")

        return value


class AssistantToolResult(BaseModel):
    name: AssistantToolName
    status: AssistantToolStatus
    title: str
    summary: str

    data: dict[str, Any] = Field(
        default_factory=dict
    )


from app.schemas.assistant_preferences import PersonalizationSnapshot


from app.schemas.assistant_explainability import ExplainabilitySnapshot


class IntelligentAssistantResponse(BaseModel):
    explainability: ExplainabilitySnapshot | None = None
    personalization: PersonalizationSnapshot | None = None
    conversation_id: str | None = None
    resolved_message: str | None = None
    context_used: bool = False

    planner_mode: Literal[
        "llm",
        "rule_based",
        "rule_based_fallback",
    ] = "rule_based"

    planner_model: str | None = None

    planner_version: str | None = None

    planner_latency_ms: int | None = None

    fallback_reason: str | None = None

    response_mode: Literal[
        "deterministic",
        "llm_generated",
        "deterministic_fallback",
    ] = "deterministic"

    response_model: str | None = None

    response_generator_version: str | None = None

    response_latency_ms: int | None = None

    response_fallback_reason: str | None = None

    account_id: str
    account_name: str
    currency: str

    assistant_version: str
    assistant_type: str

    answer: str

    status: Literal[
        "completed",
        "partial",
        "unsupported",
    ]

    intents: list[AssistantToolName]

    tools: list[AssistantToolResult]

    suggested_questions: list[str]

    disclaimer: str

class ConversationTurn(BaseModel):
    id: str
    question: str
    response: IntelligentAssistantResponse
    created_at: datetime


class ConversationSummary(BaseModel):
    id: str
    account_id: str
    title: str
    turn_count: int
    created_at: datetime
    updated_at: datetime


class ConversationDetail(ConversationSummary):
    turns: list[ConversationTurn]
