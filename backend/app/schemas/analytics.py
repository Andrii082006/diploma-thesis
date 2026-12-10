from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class RecentTransactionResponse(BaseModel):
    id: str
    account_id: str
    merchant: str
    category: str
    amount_minor: int
    currency: str
    booked_at: datetime
    risk_level: Literal[
        "normal",
        "elevated",
    ]


class MonthlyBudgetResponse(BaseModel):
    limit_minor: int
    spent_minor: int
    remaining_minor: int
    usage_percentage: float


class ForecastPreviewResponse(BaseModel):
    source: Literal["prototype_heuristic"]
    method: str
    predicted_balance_minor: int
    expected_monthly_expenses_minor: int


class InsightResponse(BaseModel):
    kind: Literal[
        "security",
        "spending",
        "cash_flow",
    ]
    title: str
    message: str


class DashboardResponse(BaseModel):
    currency: str

    total_balance_minor: int

    monthly_income_minor: int
    monthly_expenses_minor: int
    monthly_net_minor: int

    unusual_transactions_count: int

    budget: MonthlyBudgetResponse

    forecast: ForecastPreviewResponse

    recent_transactions: list[
        RecentTransactionResponse
    ]

    insights: list[InsightResponse]


class CategorySpendingResponse(BaseModel):
    category: str
    amount_minor: int
    share_percentage: float


class CategoryBudgetResponse(BaseModel):
    category: str
    limit_minor: int
    spent_minor: int
    remaining_minor: int
    usage_percentage: float


class AnalyticsResponse(BaseModel):
    currency: str

    period_label: str
    period_start: datetime
    period_end: datetime

    income_minor: int
    expenses_minor: int
    net_minor: int

    unusual_transactions_count: int

    categories: list[
        CategorySpendingResponse
    ]

    budgets: list[
        CategoryBudgetResponse
    ]

    forecast: ForecastPreviewResponse

    insights: list[InsightResponse]