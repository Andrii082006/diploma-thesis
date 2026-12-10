import re

from datetime import date, timedelta
from decimal import Decimal
from typing import Awaitable, Callable, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.intelligent_assistant import (
    AssistantToolResult,
)


SIMULATION_VERSION = "what-if-1.0.0"

MAX_EXPENSE_MINOR = 1_000_000_000


class SimulationInputError(ValueError):
    pass


class SimulationParameters(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    expense_minor: int = Field(
        gt=0,
        le=MAX_EXPENSE_MINOR,
    )

    horizon_days: Literal[7, 30]


AMOUNT_PATTERN = (
    r"(?:[0-9]{1,3}(?:,[0-9]{3})+"
    r"|[0-9]{1,7})"
    r"(?:\.[0-9]{1,2})?"
)


QUESTION_PATTERN = re.compile(
    r"^(?:please\s+)?"
    r"(?:"
    r"what if i (?:spend|spent|pay|paid)"
    r"|"
    r"(?:what happens to|how would spending affect)"
    r" my (?:projected )?balance"
    r"(?: in (?P<horizon_before>7|30) days)?"
    r" if i (?:spend|spent|pay|paid)"
    r"|"
    r"how would my (?:projected )?balance change"
    r"(?: in (?P<horizon_change>7|30) days)?"
    r" if i (?:spend|spent|pay|paid)"
    r"|"
    r"simulate (?:an? )?"
    r"(?:additional |one-time )?expense of"
    r")"
    r"\s+"
    r"(?:(?:an )?additional |another |extra )?"
    rf"(?P<amount>{AMOUNT_PATTERN})"
    r"\s+pln"
    r"(?:\s+"
    r"(?:in|over|for)\s+"
    r"(?:the\s+)?(?:next\s+)?"
    r"(?P<horizon_after>7|30)\s+days"
    r")?"
    r"[?.!]?$",
    flags=re.IGNORECASE,
)


SUPPORTED_REQUEST = (
    "I can simulate one additional PLN expense "
    "over a 7-day or 30-day forecast. "
    "Please specify the amount and optionally the horizon. "
    "For example: What if I spend 2000 PLN "
    "in the next 30 days? "
    "Recurring payments and percentage-based "
    "category changes are not supported yet."
)


def is_simulation_request(question: str) -> bool:

    normalized = " ".join(
        question.casefold().split()
    )

    hypothetical = re.search(
        r"\b(?:what if|what happens\b.*\bif|"
        r"how would\b.*\bif|simulate|simulation|"
        r"hypothetical|if i spend|if i spent|"
        r"if i reduce|if i save)\b",
        normalized,
    )

    financial = re.search(
        r"\b(?:balance|forecast|spend|spent|"
        r"spending|pay|paid|expense|expenses|"
        r"budget|pln|money|income|save|savings)\b",
        normalized,
    )

    return bool(hypothetical and financial)


def parse_simulation_question(
    question: str,
) -> SimulationParameters:

    normalized = " ".join(question.split())

    match = QUESTION_PATTERN.fullmatch(normalized)

    if match is None:
        raise SimulationInputError(
            SUPPORTED_REQUEST
        )

    horizons = [
        int(value)
        for value in (
            match.group("horizon_before"),
            match.group("horizon_change"),
            match.group("horizon_after"),
        )
        if value is not None
    ]

    if len(set(horizons)) > 1:
        raise SimulationInputError(
            "Please specify a single forecast horizon."
        )

    horizon = horizons[0] if horizons else 30

    amount_text = match.group("amount")

    if len(amount_text) > 16:
        raise SimulationInputError(
            "The expense amount is too large."
        )

    amount = Decimal(
        amount_text.replace(",", "")
    )

    expense_minor = int(amount * 100)

    if not 0 < expense_minor <= MAX_EXPENSE_MINOR:
        raise SimulationInputError(
            "The expense must be greater than zero "
            "and must not exceed 10,000,000 PLN."
        )

    return SimulationParameters(
        expense_minor=expense_minor,
        horizon_days=horizon,
    )


def money(amount: int) -> str:
    return f"{Decimal(amount) / 100:,.2f} PLN"


def require_int(value) -> int:

    if type(value) is not int:
        raise ValueError(
            "Invalid monetary value."
        )

    return value


def unavailable_result(
    summary: str,
    status: Literal[
        "unavailable",
        "insufficient_history",
    ] = "unavailable",
) -> AssistantToolResult:

    return AssistantToolResult(
        name="what_if_simulation",
        status=status,
        title="Financial what-if simulation",
        summary=summary,
        data={
            "simulation_version": SIMULATION_VERSION,
            "source": "financial-simulation",
        },
    )


def build_simulation_result(
    *,
    forecast: AssistantToolResult,
    parameters: SimulationParameters,
) -> AssistantToolResult:

    if forecast.status != "completed":

        return unavailable_result(
            summary=(
                "The scenario cannot be calculated "
                "because its baseline forecast "
                "is unavailable. "
                + forecast.summary
            ),
            status=forecast.status,
        )

    data = forecast.data

    try:

        if data.get("currency") != "PLN":
            raise ValueError("Unexpected currency.")

        if (
            data.get("horizon_days")
            != parameters.horizon_days
        ):
            raise ValueError(
                "Unexpected forecast horizon."
            )

        baseline_points = data["points"]

        if len(baseline_points) != parameters.horizon_days:
            raise ValueError(
                "Incomplete baseline forecast."
            )

        initial_balance = require_int(
            data["starting_balance_minor"]
        )

        baseline_final = require_int(
            data["projected_balance_minor"]
        )

        baseline_expense = require_int(
            data["projected_expense_minor"]
        )

        baseline_income = require_int(
            data["projected_income_minor"]
        )

        if baseline_income < 0 or baseline_expense < 0:
            raise ValueError(
                "Invalid baseline cashflows."
            )

        if (
            initial_balance
            + baseline_income
            - baseline_expense
            != baseline_final
        ):
            raise ValueError(
                "Inconsistent baseline cashflows."
            )

        extra = parameters.expense_minor

        points = []

        previous_date = date.fromisoformat(
            data["as_of"]
        )

        for point in baseline_points:

            point_date = date.fromisoformat(
                point["date"]
            )

            if point_date != previous_date + timedelta(days=1):
                raise ValueError(
                    "Nonconsecutive forecast dates."
                )

            previous_date = point_date

            baseline_balance = require_int(
                point["predicted_balance_minor"]
            )

            points.append({
                "date": point_date.isoformat(),
                "baseline_balance_minor": baseline_balance,
                "simulated_balance_minor": (
                    baseline_balance - extra
                ),
            })

        if (
            points[-1]["baseline_balance_minor"]
            != baseline_final
        ):
            raise ValueError(
                "Inconsistent forecast closing balance."
            )

    except (
        KeyError,
        TypeError,
        ValueError,
        IndexError,
    ):

        return unavailable_result(
            "The baseline forecast failed "
            "simulation consistency checks."
        )

    simulated_final = baseline_final - extra

    baseline_minimum = min(
        p["baseline_balance_minor"]
        for p in points
    )

    simulated_minimum = min(
        p["simulated_balance_minor"]
        for p in points
    )

    baseline_first_negative = next(
        (
            p["date"]
            for p in points
            if p["baseline_balance_minor"] < 0
        ),
        None,
    )

    simulated_first_negative = next(
        (
            p["date"]
            for p in points
            if p["simulated_balance_minor"] < 0
        ),
        None,
    )

    summary = (
        f"An additional one-time expense of "
        f"{money(extra)} was simulated on "
        f"{points[0]['date']}, the first forecast day. "
        f"Over the {parameters.horizon_days}-day horizon, "
        f"the baseline closing balance is "
        f"{money(baseline_final)}. "
        f"The simulated closing balance is "
        f"{money(simulated_final)}. "
        f"The balance impact is {money(-extra)}. "
        f"The lowest simulated end-of-day balance is "
        f"{money(simulated_minimum)}."
    )

    if simulated_first_negative is not None:

        summary += (
            f" The simulated balance first becomes "
            f"negative on {simulated_first_negative}."
        )

    else:

        summary += (
            " No negative end-of-day balance appears "
            "in the simulated forecast."
        )

    summary += (
        " This scenario assumes that all other "
        "forecast cashflows remain unchanged. "
        "It is not a guarantee of affordability. "
        "No transaction was created and the "
        "actual account balance was not modified."
    )

    return AssistantToolResult(
        name="what_if_simulation",
        status="completed",
        title="Financial what-if simulation",
        summary=summary,
        data={
            "simulation_version": SIMULATION_VERSION,
            "scenario_type": "one_time_expense",
            "parameter_source": "deterministic_question_parser",
            "horizon_days": parameters.horizon_days,
            "extra_expense_minor": extra,
            "expense_date": points[0]["date"],
            "starting_balance_minor": initial_balance,
            "baseline_closing_balance_minor": baseline_final,
            "simulated_closing_balance_minor": simulated_final,
            "balance_impact_minor": -extra,
            "baseline_expense_minor": baseline_expense,
            "simulated_expense_minor": (
                baseline_expense + extra
            ),
            "projected_income_minor": baseline_income,
            "baseline_minimum_balance_minor": baseline_minimum,
            "simulated_minimum_balance_minor": simulated_minimum,
            "baseline_first_negative_date": (
                baseline_first_negative
            ),
            "simulated_first_negative_date": (
                simulated_first_negative
            ),
            "points": points,
            "forecast_model_version": data.get(
                "model_version"
            ),
            "forecast_method": data.get("method"),
            "currency": "PLN",
            "source": "financial-simulation",
        },
    )


async def execute_what_if_simulation(
    *,
    question: str,
    forecast_loader: Callable[
        [int],
        Awaitable[AssistantToolResult],
    ],
) -> AssistantToolResult:

    try:

        parameters = parse_simulation_question(
            question
        )

    except SimulationInputError as error:

        return unavailable_result(
            str(error)
        )

    forecast = await forecast_loader(
        parameters.horizon_days
    )

    return build_simulation_result(
        forecast=forecast,
        parameters=parameters,
    )
