import csv
from pathlib import Path


BASE_DIR = (
    Path(__file__)
    .resolve()
    .parents[1]
)

DATA_DIR = (
    BASE_DIR
    / "data"
)

TRAINING_FILE = (
    DATA_DIR
    / "category_training.csv"
)

CHALLENGE_FILE = (
    DATA_DIR
    / "category_challenge.csv"
)


CATEGORY_DATA = {
    "Food": {
        "merchants": [
            "Fresh Basket",
            "Green Market",
            "Urban Grocery",
            "Daily Foods",
            "Corner Deli",
            "Family Market",
            "Organic Pantry",
            "City Bakery",
            "Central Supermarket",
            "Fresh Foods Store",
            "Neighborhood Market",
            "Healthy Basket",
        ],
        "descriptions": [
            "Weekly grocery purchase",
            "Groceries and vegetables",
            "Food and household items",
            "Fresh fruit and vegetables",
            "Supermarket card payment",
            "Groceries and drinks",
            "Food store purchase",
            "Bread milk and vegetables",
            "Weekly food shopping",
            "Fresh produce purchase",
            "Grocery shopping for home",
            "Food market payment",
        ],
    },

    "Transport": {
        "merchants": [
            "City Transport",
            "Metro Ticket",
            "Rail Europe",
            "Fuel Station",
            "Taxi Ride",
            "Ride App",
            "Bus Service",
            "Parking Center",
            "Urban Mobility",
            "Regional Railway",
            "Petrol Point",
            "City Parking",
        ],
        "descriptions": [
            "Public transport ticket",
            "Bus ticket purchase",
            "Local transit payment",
            "Metro journey ticket",
            "Train ticket purchase",
            "Vehicle fuel purchase",
            "Taxi journey payment",
            "Ride sharing trip",
            "Regional bus ticket",
            "Parking fee",
            "Transport fare",
            "Travel ticket payment",
        ],
    },

    "Shopping": {
        "merchants": [
            "Online Electronics",
            "Tech Store",
            "Fashion Shop",
            "Home Store",
            "Book Shop",
            "Sport Store",
            "Marketplace Order",
            "Furniture Center",
            "Electronics Hub",
            "Clothing Outlet",
            "Home Supplies",
            "Digital Marketplace",
        ],
        "descriptions": [
            "Online electronics purchase",
            "Computer accessories order",
            "Electronic device purchase",
            "Clothing purchase",
            "Fashion order",
            "Household products purchase",
            "Books purchase",
            "Sports equipment",
            "General online shopping",
            "Furniture purchase",
            "Consumer goods order",
            "Retail purchase",
        ],
    },

    "Subscriptions": {
        "merchants": [
            "Streaming Service",
            "Music Premium",
            "Cloud Storage",
            "Software Monthly",
            "News Digital",
            "Fitness App",
            "Video Premium",
            "Game Pass",
            "Productivity Pro",
            "Media Monthly",
            "Backup Cloud",
            "Learning Platform",
        ],
        "descriptions": [
            "Monthly video subscription",
            "Streaming membership renewal",
            "Monthly music subscription",
            "Cloud storage subscription",
            "Monthly software license",
            "Digital newspaper subscription",
            "Fitness app subscription",
            "Premium video membership",
            "Monthly gaming subscription",
            "Recurring online service",
            "Monthly digital plan",
            "Subscription renewal",
        ],
    },

    "Income": {
        "merchants": [
            "Northwind Payroll",
            "Contoso Payroll",
            "University Scholarship",
            "Freelance Client",
            "Annual Bonus",
            "Part Time Employer",
            "Project Payment",
            "Tax Refund",
            "Company Payroll",
            "Consulting Client",
            "Academic Grant",
            "Contract Employer",
        ],
        "descriptions": [
            "Monthly salary payment",
            "Employer salary transfer",
            "Payroll income",
            "Salary transfer",
            "Scholarship payment",
            "Freelance project payment",
            "Client invoice payment",
            "Employee bonus payment",
            "Part time salary",
            "Professional service income",
            "Grant payment received",
            "Tax refund payment",
        ],
    },

    "Transfer": {
        "merchants": [
            "Savings Transfer",
            "Internal Transfer",
            "Account Transfer",
            "Personal Transfer",
            "Family Transfer",
            "Own Account Move",
            "Savings Deposit",
            "Bank Transfer",
            "Reserve Transfer",
            "Account Movement",
            "Internal Funds",
            "Savings Movement",
        ],
        "descriptions": [
            "Transfer to savings account",
            "Transfer from main account",
            "Internal savings transfer",
            "Transfer between own accounts",
            "Internal account transfer",
            "Move funds between accounts",
            "Bank account transfer",
            "Funds transfer",
            "Move money to own account",
            "Savings account transfer",
            "Account to account transfer",
            "Internal funds movement",
        ],
    },
}


PREFIXES = [
    "",
    "Card payment. ",
    "Transaction record. ",
    "Banking activity. ",
]


SUFFIXES = [
    "",
    " Paid by card.",
    " Completed successfully.",
    " Account transaction.",
]


CHALLENGE_DATA = [
    {
        "merchant": "Local Supermarket",
        "description": (
            "Weekly groceries and vegetables"
        ),
        "category": "Food",
    },
    {
        "merchant": "Riverside Grocery",
        "description": (
            "Milk bread fruit and household groceries"
        ),
        "category": "Food",
    },
    {
        "merchant": "Farm Produce Box",
        "description": (
            "Fresh vegetables and food delivery"
        ),
        "category": "Food",
    },
    {
        "merchant": "Breakfast Corner",
        "description": (
            "Breakfast food and coffee purchase"
        ),
        "category": "Food",
    },

    {
        "merchant": "City Cab",
        "description": (
            "Taxi journey to the train station"
        ),
        "category": "Transport",
    },
    {
        "merchant": "Airport Shuttle",
        "description": (
            "Shuttle ride to airport terminal"
        ),
        "category": "Transport",
    },
    {
        "merchant": "Electric Scooter",
        "description": (
            "Urban scooter transport ride"
        ),
        "category": "Transport",
    },
    {
        "merchant": "Highway Toll",
        "description": (
            "Road toll charge for vehicle trip"
        ),
        "category": "Transport",
    },

    {
        "merchant": "Gadget Outlet",
        "description": (
            "Purchased charger and headphones"
        ),
        "category": "Shopping",
    },
    {
        "merchant": "Sneaker Boutique",
        "description": (
            "New shoes and clothing purchase"
        ),
        "category": "Shopping",
    },
    {
        "merchant": "DIY Warehouse",
        "description": (
            "Home improvement tools and supplies"
        ),
        "category": "Shopping",
    },
    {
        "merchant": "Toy Planet",
        "description": (
            "Online retail order for toys"
        ),
        "category": "Shopping",
    },

    {
        "merchant": "Language Learning Pro",
        "description": (
            "Monthly language learning plan renewal"
        ),
        "category": "Subscriptions",
    },
    {
        "merchant": "Movie Stream Plus",
        "description": (
            "Recurring monthly streaming plan"
        ),
        "category": "Subscriptions",
    },
    {
        "merchant": "Password Manager Pro",
        "description": (
            "Annual software subscription renewal"
        ),
        "category": "Subscriptions",
    },
    {
        "merchant": "Cloud Office Plan",
        "description": (
            "Recurring productivity service membership"
        ),
        "category": "Subscriptions",
    },

    {
        "merchant": "Research Grant",
        "description": (
            "University research grant payment received"
        ),
        "category": "Income",
    },
    {
        "merchant": "Consulting Invoice",
        "description": (
            "Client paid professional consulting invoice"
        ),
        "category": "Income",
    },
    {
        "merchant": "Employer Payroll XYZ",
        "description": (
            "Monthly employer payroll salary"
        ),
        "category": "Income",
    },
    {
        "merchant": "Student Stipend",
        "description": (
            "Academic stipend income received"
        ),
        "category": "Income",
    },

    {
        "merchant": "Emergency Fund Move",
        "description": (
            "Moved funds from checking to emergency savings"
        ),
        "category": "Transfer",
    },
    {
        "merchant": "Reserve Account Move",
        "description": (
            "Internal transfer to reserve account"
        ),
        "category": "Transfer",
    },
    {
        "merchant": "Own Account Transfer X",
        "description": (
            "Money moved between my own accounts"
        ),
        "category": "Transfer",
    },
    {
        "merchant": "Savings Reallocation",
        "description": (
            "Transferred funds into personal savings"
        ),
        "category": "Transfer",
    },
]


def build_training_rows() -> list[
    dict[str, str]
]:
    rows: list[
        dict[str, str]
    ] = []

    for (
        category,
        config,
    ) in CATEGORY_DATA.items():
        merchants = (
            config["merchants"]
        )

        descriptions = (
            config["descriptions"]
        )

        for (
            merchant_index,
            merchant,
        ) in enumerate(
            merchants
        ):
            for sample_index in range(
                8
            ):
                description_index = (
                    merchant_index
                    * 3
                    + sample_index
                ) % len(
                    descriptions
                )

                base_description = (
                    descriptions[
                        description_index
                    ]
                )

                prefix = PREFIXES[
                    (
                        merchant_index
                        + sample_index
                    )
                    % len(PREFIXES)
                ]

                suffix = SUFFIXES[
                    (
                        merchant_index
                        * 2
                        + sample_index
                    )
                    % len(SUFFIXES)
                ]

                description = (
                    f"{prefix}"
                    f"{base_description}"
                    f"{suffix}"
                ).strip()

                rows.append(
                    {
                        "merchant": merchant,
                        "description": (
                            description
                        ),
                        "text": (
                            f"{merchant} | "
                            f"{description}"
                        ),
                        "category": category,
                        "merchant_group": (
                            merchant
                        ),
                    }
                )

    return rows


def build_challenge_rows() -> list[
    dict[str, str]
]:
    return [
        {
            "merchant": item[
                "merchant"
            ],
            "description": item[
                "description"
            ],
            "text": (
                f"{item['merchant']} | "
                f"{item['description']}"
            ),
            "category": item[
                "category"
            ],
            "merchant_group": item[
                "merchant"
            ],
        }
        for item in CHALLENGE_DATA
    ]


def write_csv(
    path: Path,
    rows: list[
        dict[str, str]
    ],
) -> None:
    with path.open(
        "w",
        newline="",
        encoding="utf-8",
    ) as file:
        writer = csv.DictWriter(
            file,
            fieldnames=[
                "merchant",
                "description",
                "text",
                "category",
                "merchant_group",
            ],
        )

        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    DATA_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    training_rows = (
        build_training_rows()
    )

    challenge_rows = (
        build_challenge_rows()
    )

    write_csv(
        TRAINING_FILE,
        training_rows,
    )

    write_csv(
        CHALLENGE_FILE,
        challenge_rows,
    )

    print()
    print(
        "Category dataset generated"
    )
    print(
        "=========================="
    )

    print(
        "Training samples: "
        f"{len(training_rows)}"
    )

    print(
        "Challenge samples: "
        f"{len(challenge_rows)}"
    )

    print(
        "Training file: "
        f"{TRAINING_FILE}"
    )

    print(
        "Challenge file: "
        f"{CHALLENGE_FILE}"
    )


if __name__ == "__main__":
    main()