import csv
import random
from pathlib import Path


BASE_DIR = (
    Path(__file__)
    .resolve()
    .parents[1]
)

DATA_DIR = (
    BASE_DIR / "data"
)

TRAINING_FILE = (
    DATA_DIR
    / "anomaly_training.csv"
)

EVALUATION_FILE = (
    DATA_DIR
    / "anomaly_evaluation.csv"
)

CHALLENGE_FILE = (
    DATA_DIR
    / "anomaly_challenge.csv"
)


RANDOM_SEED = 42


PROFILES = {
    "Food": {
        "min_amount": 500,
        "max_amount": 25000,
        "hours": list(
            range(7, 23)
        ),
        "direction": "expense",
    },

    "Transport": {
        "min_amount": 300,
        "max_amount": 30000,
        "hours": list(
            range(5, 24)
        ),
        "direction": "expense",
    },

    "Shopping": {
        "min_amount": 1000,
        "max_amount": 120000,
        "hours": list(
            range(8, 23)
        ),
        "direction": "expense",
    },

    "Subscriptions": {
        "min_amount": 999,
        "max_amount": 20000,
        "hours": list(
            range(0, 24)
        ),
        "direction": "expense",
    },

    "Income": {
        "min_amount": 100000,
        "max_amount": 1200000,
        "hours": list(
            range(6, 19)
        ),
        "direction": "income",
    },

    "Transfer": {
        "min_amount": 5000,
        "max_amount": 500000,
        "hours": list(
            range(6, 24)
        ),
        "direction": "mixed",
    },
}


def signed_amount(
    *,
    category: str,
    amount: int,
    randomizer: random.Random,
) -> int:
    direction = (
        PROFILES[
            category
        ]["direction"]
    )

    if direction == "income":
        return amount

    if direction == "expense":
        return -amount

    return (
        amount
        if randomizer.random()
        > 0.5
        else -amount
    )


def create_normal_row(
    *,
    category: str,
    randomizer: random.Random,
) -> dict:
    profile = (
        PROFILES[category]
    )

    amount = (
        randomizer.randint(
            profile[
                "min_amount"
            ],
            profile[
                "max_amount"
            ],
        )
    )

    hour = randomizer.choice(
        profile["hours"]
    )

    weekday = (
        randomizer.randint(
            0,
            6,
        )
    )

    return {
        "amount_minor": (
            signed_amount(
                category=category,
                amount=amount,
                randomizer=randomizer,
            )
        ),
        "category": category,
        "hour": hour,
        "weekday": weekday,
        "is_weekend": int(
            weekday >= 5
        ),
        "label": 0,
    }


def create_anomaly_row(
    *,
    category: str,
    randomizer: random.Random,
) -> dict:
    profile = (
        PROFILES[category]
    )

    anomaly_type = (
        randomizer.choice(
            [
                "large_amount",
                "overnight",
                "combined",
            ]
        )
    )

    if anomaly_type in (
        "large_amount",
        "combined",
    ):
        amount = (
            randomizer.randint(
                int(
                    profile[
                        "max_amount"
                    ]
                    * 4
                ),
                int(
                    profile[
                        "max_amount"
                    ]
                    * 12
                ),
            )
        )
    else:
        amount = (
            randomizer.randint(
                profile[
                    "min_amount"
                ],
                profile[
                    "max_amount"
                ],
            )
        )

    if anomaly_type in (
        "overnight",
        "combined",
    ):
        hour = (
            randomizer.randint(
                0,
                4,
            )
        )
    else:
        hour = (
            randomizer.choice(
                profile["hours"]
            )
        )

    weekday = (
        randomizer.randint(
            0,
            6,
        )
    )

    return {
        "amount_minor": (
            signed_amount(
                category=category,
                amount=amount,
                randomizer=randomizer,
            )
        ),
        "category": category,
        "hour": hour,
        "weekday": weekday,
        "is_weekend": int(
            weekday >= 5
        ),
        "label": 1,
    }


def generate_rows(
    *,
    normal_per_category: int,
    anomaly_per_category: int,
    seed: int,
) -> list[dict]:
    randomizer = (
        random.Random(seed)
    )

    rows: list[dict] = []

    for category in (
        PROFILES.keys()
    ):
        for _ in range(
            normal_per_category
        ):
            rows.append(
                create_normal_row(
                    category=category,
                    randomizer=(
                        randomizer
                    ),
                )
            )

        for _ in range(
            anomaly_per_category
        ):
            rows.append(
                create_anomaly_row(
                    category=category,
                    randomizer=(
                        randomizer
                    ),
                )
            )

    randomizer.shuffle(
        rows
    )

    return rows


def build_challenge_rows() -> list[
    dict
]:
    return [
        {
            "amount_minor": -7250,
            "category": "Food",
            "hour": 18,
            "weekday": 2,
            "is_weekend": 0,
            "label": 0,
        },

        {
            "amount_minor": -1250,
            "category": "Transport",
            "hour": 9,
            "weekday": 1,
            "is_weekend": 0,
            "label": 0,
        },

        {
            "amount_minor": -4999,
            "category": "Subscriptions",
            "hour": 3,
            "weekday": 0,
            "is_weekend": 0,
            "label": 0,
        },

        {
            "amount_minor": 560000,
            "category": "Income",
            "hour": 10,
            "weekday": 4,
            "is_weekend": 0,
            "label": 0,
        },

        {
            "amount_minor": -850000,
            "category": "Food",
            "hour": 2,
            "weekday": 2,
            "is_weekend": 0,
            "label": 1,
        },

        {
            "amount_minor": -950000,
            "category": "Shopping",
            "hour": 3,
            "weekday": 6,
            "is_weekend": 1,
            "label": 1,
        },

        {
            "amount_minor": -3000000,
            "category": "Transfer",
            "hour": 1,
            "weekday": 5,
            "is_weekend": 1,
            "label": 1,
        },

        {
            "amount_minor": -250000,
            "category": "Subscriptions",
            "hour": 2,
            "weekday": 3,
            "is_weekend": 0,
            "label": 1,
        },

        {
            "amount_minor": -480,
            "category": "Transport",
            "hour": 8,
            "weekday": 0,
            "is_weekend": 0,
            "label": 0,
        },

        {
            "amount_minor": -129900,
            "category": "Shopping",
            "hour": 19,
            "weekday": 4,
            "is_weekend": 0,
            "label": 0,
        },

        {
            "amount_minor": 100000,
            "category": "Transfer",
            "hour": 15,
            "weekday": 2,
            "is_weekend": 0,
            "label": 0,
        },

        {
            "amount_minor": 5000000,
            "category": "Income",
            "hour": 2,
            "weekday": 6,
            "is_weekend": 1,
            "label": 1,
        },
    ]


def write_csv(
    path: Path,
    rows: list[dict],
) -> None:
    with path.open(
        "w",
        newline="",
        encoding="utf-8",
    ) as file:
        writer = (
            csv.DictWriter(
                file,
                fieldnames=[
                    "amount_minor",
                    "category",
                    "hour",
                    "weekday",
                    "is_weekend",
                    "label",
                ],
            )
        )

        writer.writeheader()
        writer.writerows(
            rows
        )


def main() -> None:
    DATA_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    training_rows = (
        generate_rows(
            normal_per_category=400,
            anomaly_per_category=0,
            seed=(
                RANDOM_SEED
            ),
        )
    )

    evaluation_rows = (
        generate_rows(
            normal_per_category=100,
            anomaly_per_category=30,
            seed=(
                RANDOM_SEED
                + 100
            ),
        )
    )

    challenge_rows = (
        build_challenge_rows()
    )

    write_csv(
        TRAINING_FILE,
        training_rows,
    )

    write_csv(
        EVALUATION_FILE,
        evaluation_rows,
    )

    write_csv(
        CHALLENGE_FILE,
        challenge_rows,
    )

    print()
    print(
        "Anomaly datasets generated"
    )
    print(
        "=========================="
    )

    print(
        "Training normal samples: "
        f"{len(training_rows)}"
    )

    print(
        "Evaluation samples: "
        f"{len(evaluation_rows)}"
    )

    print(
        "Challenge samples: "
        f"{len(challenge_rows)}"
    )

    print()
    print(
        f"Training: {TRAINING_FILE}"
    )

    print(
        f"Evaluation: "
        f"{EVALUATION_FILE}"
    )

    print(
        f"Challenge: "
        f"{CHALLENGE_FILE}"
    )


if __name__ == "__main__":
    main()