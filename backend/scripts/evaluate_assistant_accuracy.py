"""Live curated planner regression, no database writes or financial operations."""
import asyncio
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from app.services.llm_planner import PLANNER_VERSION, generate_tool_plan

CASES = [
    ('M01', 'Show my recent transactions at Lidl.', 'Lidl', 'last_28_days', 'all', 'recent', 5),
    ('M02', 'Show recent transactions from merchant IKEA.', 'IKEA', 'last_28_days', 'all', 'recent', 5),
    ('M03', 'Show my transactions from Lidl.', 'Lidl', 'last_28_days', 'all', 'recent', 5),
    ('M04', 'Find transactions from merchant "Local Bakery".', 'Local Bakery', 'last_28_days', 'all', 'recent', 5),
    ('M05', 'Show my three largest expenses at Lidl in the last 7 days.', 'Lidl', 'last_7_days', 'expense', 'largest', 3),
]

async def main():
    out = ROOT/'artifacts'/'assistant_accuracy'/datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    out.mkdir(parents=True, exist_ok=False)
    results = []
    for case, question, merchant, period, direction, sort, limit in CASES:
        started = time.perf_counter()
        expected = dict(merchant=merchant, period=period, direction=direction, sort=sort, limit=limit, category=None)
        plan = None
        error = None
        try:
            plan = (await generate_tool_plan(question=question, previous_turns=[])).model_dump(mode='json')
        except Exception as exc:
            error = type(exc).__name__
        actual = (plan or {}).get('search') or {}
        passed = error is None and (plan or {}).get('tools') == ['transaction_search'] and all(actual.get(k)==v for k,v in expected.items()) and plan.get('context_used') is False
        results.append(dict(id=case, question=question, expected=expected, plan=plan, error=error, passed=passed, latency_ms=round((time.perf_counter()-started)*1000,2)))
        print(case, 'PASS' if passed else 'FAIL', repr(actual.get('merchant')), flush=True)
    summary = dict(planner_version=PLANNER_VERSION, passed=sum(r['passed'] for r in results), total=len(results), limitation='Curated regression of effective hybrid plans; not an independent LLM or database evaluation.')
    (out/'results.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
    print(json.dumps(summary,indent=2)); print('Reports:',out)
    return 0 if all(r['passed'] for r in results) else 1

if __name__ == '__main__':
    raise SystemExit(asyncio.run(main()))
