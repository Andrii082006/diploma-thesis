# Local financial assistant

## Version and model

Release baseline: assistant 4.0.1, planner `llm-planner-1.5.1`, response generator `llm-response-1.2.0`, Ollama model `qwen3:4b-instruct-2507-q4_K_M`. The demonstrated host is a Windows machine with an RTX 4050 laptop GPU (6 GB VRAM). The Docker copy changes the planner's Ollama URL to a configurable host endpoint. The original source uses loopback. The model remains local and does not receive authority to perform financial writes.

## Tool contract

| Read-only tool | Source / behavior |
|---|---|
| account_balance | Recorded owned account balance |
| financial_forecast | 7/30-day ML estimate |
| personal_budgets | Saved category limits and usage |
| recommendations | Rule-based financial insights |
| cashflow_analysis | Aggregated completed flows |
| anomaly_analysis | Recorded elevated anomaly signals |
| category_analysis | Spending by category |
| transaction_search | Scoped, parameterized transaction history |
| what_if_simulation | Hypothetical forecast change; no write |
| savings_goals | Declared goals and progress |
| financial_alerts | Calculated alerts, not background monitoring |

The planner uses structured output with a strict schema, bounded tools and parameter validation. It resolves explicit natural-language merchant expressions deterministically and can use a rule fallback if the LLM is unavailable. Unsupported or write requests must not become executable write plans. Tool execution remains account-scoped in the backend.

## Processing pipeline

```mermaid
flowchart LR
 Q[Question + context] --> P[LLM planner]
 P --> V[Schema validation + reconciliation]
 V --> T[Read-only tools]
 T --> S[Deterministic summaries + evidence]
 S --> G[Optional validated generator]
 G --> C[Conversation persistence]
 C --> R[Response / NDJSON stream]
 S --> C
```

The planner calls Ollama `/api/chat` with temperature 0, seed 42, context 4096 and output budget 256 tokens; generator output budget is 768. These settings are from the audited source, not a reproducibility guarantee across model/runtime versions. The assistant retains bounded account-specific conversation history (up to 20 turns); follow-ups can reuse earlier horizon/merchant context. It records source metadata and exposes a Sources & methodology panel. Streaming delivers progress and validated text after tool execution rather than raw unvalidated tokens.

## Transaction search and grounding

Search accepts a bounded period, optional category, direction, merchant, sorting and a result limit of 1–10 (default 5). It restricts results to the owned account, PLN and completed transactions; merchant filters are escaped. Supported periods include last 7/28/30/90 days, last week, this month and last month. Complete-day UTC cutoffs exclude today's incomplete records. Totals for the matched set must not be confused with the displayed top-N rows.

Version 4.0.1 repairs explicit merchant resolution and bypasses LLM answer rewriting when transaction_search is included, including multi-tool responses. This reduces merchant fabrication and total/list ambiguity. For other completed tools, the generator checks source IDs and numeric tokens and can fall back to deterministic summaries. Numeric-token checks do not prove semantic correctness, prevent all swapped numbers or guarantee completeness. Explainability is tool provenance, not a proof of every sentence.

## Preferences and limitations

Response style and financial focus are account-level preferences; reserves are declared values. The assistant does not execute payments, modify budgets/goals, fetch foreign accounts or change settings from a chat request. Model output is untrusted until validated. The supported prompt space is limited; unsupported requests may receive a generic explanation. Bilingual Polish/English reasoning and further model comparison are future work. No external data lookup or real financial advice is claimed.
