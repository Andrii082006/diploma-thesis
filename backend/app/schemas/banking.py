from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class AccountResponse(BaseModel):
    id: str
    name: str
    masked_number: str
    currency: str
    balance_minor: int
    available_balance_minor: int
    status: Literal[
        "active",
        "blocked",
    ]


class TransactionResponse(BaseModel):
    id: str
    account_id: str

    merchant: str
    description: str
    category: str

    amount_minor: int
    currency: str

    booked_at: datetime

    status: Literal[
        "completed",
        "pending",
    ]

    risk_level: Literal[
        "normal",
        "elevated",
    ]

    classification_confidence: float
    classification_model_version: str

    anomaly_score: float
    anomaly_model_version: str

    explanation: list[str]