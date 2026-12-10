# User guide — local educational demonstration

## Getting started

Open <http://localhost:8090> after Docker Edition starts. Development is at localhost:8081. Register a synthetic user, accept the terms and sign in. Existing development credentials do not automatically exist in the isolated Docker database. A new user may initially see No accounts and a zero total; an administrator must provision demo data as described in Deployment. Do not enter real passwords reused elsewhere or real bank details.

## Main screens

| Screen | Use |
|---|---|
| Home | Total balance, income/expenses and links to financial modules |
| Accounts | Owned accounts, details, history and synthetic transaction entry |
| Assistant / Financial Assistant | Read-only conversational analysis of selected account |
| Analytics | Recorded cashflow, categories and links to forecast/budget modules |
| Profile | Account preferences, security/privacy/settings and financial controls |

Legacy budget/forecast previews are prototype summaries and are separate from saved personal budgets and the actual ML forecast. Use the explicitly labelled Personal Budgets and ML Forecast screens for those features. Settings/security/privacy screens are not proof that MFA or biometric enforcement is fully implemented.

## Create a demonstration transaction

Open Accounts → Main Account → Add Transaction. Set Merchant to Lidl, Description to Weekly groceries, Direction to Expense and Amount to 49.99. Submit once. Confirm the new transaction in history, its category and anomaly signal. Starting from the standard seeded combined balance of 20,700.80 PLN, one such expense yields 20,650.81 PLN if no other writes occur. A retry of the same request should not create a duplicate. A manual category correction changes categorization, not amount or original ML evidence.

## Ask the financial assistant

Select an owned account. Example supported English prompts:

- What is my current account balance?
- Show my recent transactions at Lidl.
- Show my Food spending over the last 28 days.
- Forecast my balance for the next 30 days.
- What about 7 days?
- What if I spend 500 PLN?
- Which budgets are close to their limits?

Review Sources & methodology for the tool and time-window evidence. Historical queries may exclude the incomplete current UTC day. The forecast needs sufficient history, and the what-if result is hypothetical. The assistant cannot transfer funds or change account settings through a message; use the relevant explicit forms instead.

## Manage finances

Set category budget limits in Personal Budgets. Review recommendations and optional feedback. Savings Goals records declared progress toward a target and optional deadline; it does not reserve or transfer funds. Alerts are calculated on demand and can be acknowledged; no continuous background monitoring is promised. Acknowledging an alert does not remove its cause. Assistant Preferences controls style, focus and reserve.

## End the session

Use Profile → sign out. If a browser Back action has no history, the hardened navigation redirects to a safe app route. On shared machines, close the session and avoid retaining credentials. All money and transaction values are simulated and no real payments occur. See Deployment for operational errors and Security for limitations.
