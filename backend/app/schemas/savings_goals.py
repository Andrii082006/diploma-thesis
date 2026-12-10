from datetime import date
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class SavingsGoal(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    name: str = Field(min_length=1, max_length=60)
    target_minor: int = Field(ge=1, le=1_000_000_000)
    saved_minor: int = Field(ge=0, le=1_000_000_000)
    deadline: str = Field(pattern=r'^\d{4}-\d{2}-\d{2}$')

    @field_validator('name')
    @classmethod
    def clean_name(cls, value):
        value = ' '.join(value.split())
        if not value:
            raise ValueError('Goal name is required.')
        return value

    @field_validator('deadline')
    @classmethod
    def valid_date(cls, value):
        date.fromisoformat(value)
        return value


class SavingsGoalUpdate(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    revision: int = Field(ge=0, le=2_147_483_647)
    goals: list[SavingsGoal] = Field(max_length=10)

    @field_validator('goals')
    @classmethod
    def unique_names(cls, values):
        names = [goal.name.casefold() for goal in values]
        if len(set(names)) != len(names):
            raise ValueError('Goal names must be unique.')
        return values


class SavingsGoalAnalysis(SavingsGoal):
    remaining_minor: int
    days_remaining: int
    progress_percentage: float
    required_30_day_minor: int | None
    status: Literal['achieved', 'deadline_reached', 'insufficient_history', 'within_recent_pace', 'above_recent_pace']


class SavingsGoalsResponse(BaseModel):
    account_id: str
    currency: Literal['PLN'] = 'PLN'
    revision: int
    as_of: str
    history_start: str
    history_end_exclusive: str
    history_available: bool
    recent_net_cashflow_minor: int | None
    estimated_30_day_cashflow_minor: int | None
    combined_required_30_day_minor: int | None
    combined_status: Literal['no_open_goals', 'deadline_reached', 'insufficient_history', 'within_recent_pace', 'above_recent_pace']
    goals: list[SavingsGoalAnalysis]
    source: Literal['mongodb'] = 'mongodb'
    disclaimer: str
