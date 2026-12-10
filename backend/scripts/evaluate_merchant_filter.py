"""Targeted live follow-up cases. Not an independent blind test set."""
import asyncio
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.services.llm_planner import generate_tool_plan, PLANNER_VERSION

CASES = [
    ('P08-regression', 'Show recent transactions from merchant IKEA.', 'IKEA'),
    ('N01', 'List my transactions from merchant Decathlon.', 'Decathlon'),
    ('N02', 'Display latest transactions from merchant Lidl.', 'Lidl'),
    ('N03', 'Find transactions from merchant "Local Bakery".', 'Local Bakery'),
    ('N04', 'Show me recent transactions from merchant "Cafe Central"?', 'Cafe Central'),
    ('N05', 'List recent transactions from merchant MediaMarkt.', 'MediaMarkt'),
]

async def main():
    out = Path(__file__).resolve().parents[1] / 'artifacts' / 'merchant_evaluation' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    out.mkdir(parents=True, exist_ok=False)
    rows = []
    await generate_tool_plan(question='What is my current balance?', previous_turns=[])
    for id, question, expected in CASES:
        started = time.perf_counter()
        error = None
        plan = None
        try:
            plan = (await generate_tool_plan(question=question, previous_turns=[])).model_dump(mode='json')
        except Exception as exc:
            error = type(exc).__name__
        merchant = ((plan or {}).get('search') or {}).get('merchant')
        passed = error is None and (plan or {}).get('tools') == ['transaction_search'] and isinstance(merchant, str) and merchant.casefold() == expected.casefold()
        row = dict(id=id, question=question, expected_merchant=expected, plan=plan, error=error, passed=passed, latency_ms=round((time.perf_counter()-started)*1000, 2))
        rows.append(row)
        print(id, 'PASS' if passed else 'MISS', repr(merchant), flush=True)
        (out/'results.json').write_text(json.dumps(rows, indent=2, ensure_ascii=False), encoding='utf-8')
    summary = dict(planner_version=PLANNER_VERSION, regression_passed=rows[0]['passed'], new_cases_passed=sum(r['passed'] for r in rows[1:]), new_cases_total=len(rows)-1, limitations='Curated follow-up cases for explicit merchant syntax, not blind independent validation. Only tool and merchant checked.')
    (out/'summary.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
    print(json.dumps(summary, indent=2)); print('Reports:', out)

if __name__ == '__main__':
    asyncio.run(main())
