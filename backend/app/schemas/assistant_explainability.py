from typing import Literal
from pydantic import BaseModel, Field


class EvidenceSource(BaseModel):
    tool: str
    title: str
    status: Literal["completed", "unavailable", "insufficient_history"]
    method: str
    limitation: str
    reported_metadata: dict[str, str] = Field(default_factory=dict)


class ExplainabilitySnapshot(BaseModel):
    version: Literal["evidence-1.0.0"] = "evidence-1.0.0"
    planner_mode: str | None = None
    response_mode: str | None = None
    planner_model: str | None = None
    response_model: str | None = None
    planner_latency_ms: int | None = None
    response_latency_ms: int | None = None
    response_status: str
    sources: list[EvidenceSource]
