from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

Category = Literal['Food', 'Transport', 'Shopping', 'Subscriptions', 'Income', 'Transfer', 'Uncategorized']

class AlertItem(BaseModel):
    id: str
    fingerprint: str
    severity: Literal['high', 'medium']
    title: str
    message: str
    source: str
    acknowledged: bool = False

class AlertReport(BaseModel):
    account_id: str
    generated_at: str
    alerts: list[AlertItem]
    checks: dict[str, str]
    disclaimer: str

class AlertAction(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    alert_id: str = Field(min_length=1, max_length=80)
    fingerprint: str = Field(pattern=r'^[a-f0-9]{64}$')
    acknowledged: bool

class CategoryUpdate(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    category: Category
    expected_revision: int = Field(ge=0, le=50)

class CorrectionRow(BaseModel):
    id: str
    merchant: str
    booked_at: str
    amount_minor: int
    category: str
    original_category: str
    correction_revision: int
    risk_level: str

class CorrectionList(BaseModel):
    account_id: str
    transactions: list[CorrectionRow]
