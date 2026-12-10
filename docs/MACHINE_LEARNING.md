# Machine learning methodology

The ML subsystem is a local FastAPI service. Category and anomaly models load trusted serialized artifacts; forecasting is fitted per request. Models operate on synthetic personal-finance records. The outputs are advisory, not credit scoring or automated fraud adjudication.

## Category classifier — category-1.1.0

Input: merchant and description combined into text. A feature union of word and character TF-IDF representations feeds logistic regression (C=3). Output classes: Food, Transport, Shopping, Subscriptions, Income, Transfer. The backend accepts the predicted class when confidence meets 0.55; otherwise it uses Uncategorized. The score is a classifier confidence, not necessarily a calibrated probability. Manual category correction does not automatically retrain the model.

Initial synthetic dataset: 576 examples, grouped 432/144 train/test split, plus 24 challenge examples. Perfect reported initial scores were obtained on templated synthetic data and should not be generalized. The later challenge evaluation is more informative (see [Evaluation](EVALUATION.md)).

## Anomaly detector — anomaly-1.2.0

The hybrid detector uses category-specific Isolation Forest models and empirical absolute-amount percentiles. The decision combines an isolation-derived percentile and amount-based signal against a category threshold. Input includes signed amount, category and booking timestamp. Output includes anomaly score, decision score, threshold, risk level (`normal` or `elevated`), explanation and model version. An elevated result is not proof of fraud. Normal subscription timing may differ from shopping hours; category-specific distributions matter.

The backend can use the best known predicted category for anomaly inference even when the displayed category abstains. Synthetic validation includes 2,400 normal training records and a separate reported evaluation set of 600 normal and 180 anomalous records. The later 72-case challenge is reported separately.

## Financial forecaster — forecast-1.0.0

Input: PLN balance as of a completed UTC day, 7- or 30-day horizon, and consecutive daily income/expense history (up to 365 days). Missing calendar days are represented as zero cashflow. Below 14 days the service returns insufficient history.

Candidate methods:

1. Historical mean of the most recent 28 days (or available shorter history).
2. Ridge regression (alpha=2) with calendar features (weekday, day of month, weekend), fitting income and expenses separately. Predicted flows are clamped to nonnegative minor-unit values.

Rolling-origin evaluation compares mean absolute daily net-cashflow errors. Up to three folds are used; when insufficient folds exist, the historical baseline is selected. Each future balance is the prior balance plus predicted income minus predicted expenses. End-balance error can be large despite improvement in daily MAE. No predictive interval or guaranteed future balance is established.

The backend excludes the current incomplete UTC day and adjusts the live balance by today's recorded net flow to obtain the forecast anchor. The service reports method, horizon, history coverage, validation diagnostics, projected totals and daily points. A what-if scenario adds a hypothetical one-time change to the forecast without any write.

## Recommendation layer

Recommendations are deterministic advisory rules informed by ML outputs, not a separately trained recommender. They compare complete 28-day spending windows, budget usage, elevated anomaly signals and projected balance. Transfer categories are excluded from category spending. Feedback is recorded for audit/user preference, not evidence of online learning.

## Reproducibility

Use the existing model artifacts and recorded dependency locks. Training and evaluation scripts live in `ai-service/scripts/`; the challenge runner is `evaluate_ml_challenge.py`. Retain training configuration, artifact hashes and report outputs. Never load a joblib artifact from an untrusted source. Forecasting is evaluated on held-out synthetic periods; no real-world validity, fairness, calibration or regulatory claims follow from the reported experiments.
