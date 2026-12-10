# Experimental evaluation

## Evidence and protocol

Results below are reported from project runs and user-supplied terminal output, not newly executed experiments during documentation generation. Preserve the original machine-readable reports for the thesis. Scores are conditional on synthetic datasets and the stated experimental setup. Repeated prompts are not independent samples.

## Category classification challenge

36 examples, six balanced classes (6 each). Accuracy 32/36 = 88.89%; macro F1 = 0.888306. At confidence threshold 0.55, coverage is 31/36 = 86.11%, and accepted-case accuracy is 31/31 = 100%. Five examples abstained, including one correctly classified example. This selective accuracy is not overall accuracy.

| Actual / predicted | Food | Transport | Shopping | Subscriptions | Income | Transfer |
|---|---:|---:|---:|---:|---:|---:|
| Food | 5 | 0 | 1 | 0 | 0 | 0 |
| Transport | 1 | 5 | 0 | 0 | 0 | 0 |
| Shopping | 1 | 1 | 4 | 0 | 0 | 0 |
| Subscriptions | 0 | 0 | 0 | 6 | 0 | 0 |
| Income | 0 | 0 | 0 | 0 | 6 | 0 |
| Transfer | 0 | 0 | 0 | 0 | 0 | 6 |

## Anomaly challenge

72 examples: 36 normal, 36 anomalous. TN=33, FP=3, FN=0, TP=36. Accuracy 69/72 = 95.83%; macro F1 ≈ 0.95826; elevated-class precision 36/39 = 92.31%; recall 36/36 = 100%; F1 = 0.96; specificity 33/36 = 91.67%. Balanced synthetic prevalence is not real fraud prevalence; precision will change under different prevalence.

## Forecast challenge

Three synthetic profiles, each evaluated at 7 and 30 days using the first 150 historical days and subsequent held-out observations. All six selected Ridge regression. Daily net-cashflow MAE and absolute ending-balance error are reported below in PLN (converted from integer minor units); lower is better.

| Profile | Horizon | Mean MAE | Ridge MAE | MAE reduction | Mean end error | Ridge end error |
|---|---:|---:|---:|---:|---:|---:|
| Regular | 7 | 341.41 | 105.50 | 69.10% | 2389.86 | 664.81 |
| Regular | 30 | 361.36 | 111.69 | 69.09% | 115.63 | 61.35 |
| Volatile | 7 | 398.64 | 200.91 | 49.60% | 2391.85 | 785.52 |
| Volatile | 30 | 399.55 | 191.70 | 52.02% | 1126.93 | 595.45 |
| Shift | 7 | 449.67 | 199.92 | 55.54% | 3147.66 | 1399.41 |
| Shift | 30 | 371.23 | 197.65 | 46.76% | 6100.05 | 5929.50 |

The 30-day shift scenario retains a large end-balance error despite lower daily MAE. Do not equate forecasting improvement with guaranteed accurate balances. Challenge total: 36 category + 72 anomaly + 6 forecast = 114 cases, reported zero API errors.

## Assistant planning experiment

37 curated prompts repeated three times for each approach: 111 attempts per approach, 222 total. Compare the effective hybrid Qwen planner to a simplified rules-intent/horizon baseline (not the entire production fallback). Joint accuracy requires correct tool set and assessed parameters; parameter accuracy counts annotated fields. Latency is planner latency, not complete end-to-end response latency.

| Metric | Rules baseline (rerun) | Hybrid 1.4.0 | Hybrid 1.5.0 regression |
|---|---:|---:|---:|
| Exact tool-set match | 60/111 (54.05%) | 111/111 (100%) | 111/111 (100%) |
| Joint accuracy | 60/111 (54.05%) | 108/111 (97.30%) | 111/111 (100%) |
| Micro precision | 62.86% | 100% | 100% |
| Micro recall | 64.71% | 100% | 100% |
| Micro F1 | 63.77% | 100% | 100% |
| Parameter accuracy | 12/69 (17.39%) | 66/69 (95.65%) | 69/69 (100%) |
| Median latency | 0.14 ms | 856.26 ms | 787.99 ms |
| P95 latency | 0.31 ms | 1592.55 ms | 1104.84 ms |
| Errors | 0 | 0 | 0 |

The 1.5.0 patch addresses a known merchant case; the rerun is a regression test on the same prompts, not independent evidence of generalized improvement. Write-request empty-plan rate in the rerun: 15/15 hybrid vs 12/15 baseline. Four generator cases achieved numeric-set match for both deterministic and LLM approaches; this small check does not establish semantic factuality. Later real UI findings (merchant and aggregate ambiguity) motivated 4.0.1. The 1.5.1 merchant regression reported 5/5 on curated cases; it is not a full rerun of the 111-attempt benchmark.

## Reproduction and evidence locations

Run in the respective service directory using its existing virtual environment and the intended synthetic test stack. Review runner options and fixture creation before executing.

```powershell
# ai-service
python scripts/evaluate_ml_challenge.py
# backend
python scripts/evaluate_assistant.py --repeats 3
python scripts/evaluate_assistant_accuracy.py
```

Reported planner rerun: `backend/artifacts/assistant_evaluation/20261206T183041834918Z`. Merchant regression: `backend/artifacts/assistant_accuracy/20261210T170007258042Z`. ML challenge artifacts are under `ai-service/artifacts/ml_challenge/` as previously reported; verify the exact run folder locally. This documentation package contains no fabricated raw experiment data.

## Threats to validity

Synthetic examples, limited classes, possible template overlap, small sample sizes, repeated prompts, deterministic reconciliation, hardware-specific latency and changing software versions constrain generalization. The challenge set is distinct in purpose from the training test but training/test disjointness has not been independently established. No real banking records, calibrated fraud risk, independent human semantic grading, statistically representative deployment workload or prospective forecasting study is established. Use these results as prototype evidence, not guarantees.
