"""Synthetic ML challenge benchmark. No training or database writes."""
import argparse
import csv
import hashlib
import json
import random
import statistics
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen

BASE = 'http://127.0.0.1:8001'
LABELS = ['Food', 'Transport', 'Shopping', 'Subscriptions', 'Income', 'Transfer']
CATEGORY_CASES = {
    'Food': [('Green Orchard', 'Fresh pears and bread'), ('Corner Deli', 'Lunch sandwich and soup'), ('Harbor Fish Market', 'Salmon and vegetables'), ('Sunrise Cafe', 'Breakfast and coffee'), ('Meadow Dairy', 'Milk and cheese'), ('Little Noodle House', 'Dinner takeaway')],
    'Transport': [('City Mobility', 'Bus ticket'), ('East Station', 'Rail fare'), ('Rapid Ride', 'Taxi trip to airport'), ('Park & Ride', 'Parking fee'), ('RoadFuel', 'Diesel for car'), ('Metro Express', 'Underground travel pass')],
    'Shopping': [('Oak Furniture', 'Office chair purchase'), ('Bright Electronics', 'Wireless keyboard'), ('North Outfitters', 'Winter jacket'), ('Paper Loft', 'Notebooks and pens'), ('Home Workshop', 'Electric drill'), ('Lens Studio', 'Camera lens purchase')],
    'Subscriptions': [('Cloud Archive', 'Recurring monthly storage plan'), ('Sound Studio', 'Monthly music streaming membership'), ('Fit Club', 'Recurring gym membership fee'), ('Screen Library', 'Video subscription renewal'), ('Code Tools', 'Monthly software license'), ('News Desk', 'Annual digital newspaper subscription')],
    'Income': [('Maple Design Ltd', 'Monthly salary payment'), ('Studio Payroll', 'Wages credited'), ('Client Aurora', 'Freelance project remuneration'), ('University Office', 'Scholarship stipend'), ('North Labs', 'Employee bonus received'), ('Workshop Employer', 'Overtime pay credited')],
    'Transfer': [('Own Savings', 'Internal transfer between own accounts'), ('Family Account', 'Bank transfer to relative'), ('Personal Wallet', 'Move money to another own account'), ('Shared Account', 'Account to account transfer'), ('Own Current Account', 'Transfer from personal savings'), ('Roommate', 'Peer to peer money transfer')],
}
PROFILES = {'Food': (500,25000,7,22,-1), 'Transport': (300,30000,5,23,-1), 'Shopping': (1000,120000,8,22,-1), 'Subscriptions': (999,20000,0,23,-1), 'Income': (100000,1200000,6,18,1), 'Transfer': (5000,500000,6,23,-1)}
SEED = 20261206

def api(path, payload=None):
    body = None if payload is None else json.dumps(payload).encode('utf-8')
    request = Request(BASE + path, data=body, headers={'Content-Type':'application/json'}, method='GET' if body is None else 'POST')
    with urlopen(request, timeout=60) as response:
        return json.load(response)

def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False, allow_nan=False), encoding='utf-8')

def write_csv(path, rows):
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        for row in rows:
            writer.writerow({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(dict,list)) else v for k,v in row.items()})

def divide(a,b):
    return a/b if b else None

def metrics(rows, labels):
    valid = [r for r in rows if not r.get('error')]
    matrix = {a:{b:0 for b in labels} for a in labels}
    for r in valid:
        matrix[r['expected']][r['predicted']] += 1
    per_class = {}
    for label in labels:
        tp = matrix[label][label]
        fp = sum(matrix[a][label] for a in labels if a!=label)
        fn = sum(matrix[label][b] for b in labels if b!=label)
        per_class[label] = {'precision':divide(tp,tp+fp), 'recall':divide(tp,tp+fn), 'f1':divide(2*tp,2*tp+fp+fn), 'support':sum(matrix[label].values())}
    f1s = [x['f1'] for x in per_class.values() if x['f1'] is not None]
    return {'attempts':len(rows),'valid':len(valid),'errors':len(rows)-len(valid),'accuracy_valid':divide(sum(r['expected']==r['predicted'] for r in valid),len(valid)), 'accuracy_all_attempts':divide(sum(r['expected']==r['predicted'] for r in valid),len(rows)), 'macro_f1_valid':statistics.mean(f1s) if f1s else None, 'confusion_matrix':matrix,'per_class':per_class}

def categories():
    rows=[]
    for label, cases in CATEGORY_CASES.items():
        for merchant,description in cases:
            payload={'merchant':merchant,'description':description}
            row={'expected':label,'request':payload}
            try:
                res=api('/api/v1/models/category/predict',payload)
                row['response']=res
                # Support only known response field aliases; do not infer missing labels.
                predicted=res.get('category',res.get('predicted_category'))
                confidence=res.get('confidence',res.get('classification_confidence'))
                if predicted not in LABELS or not isinstance(confidence,(int,float)) or not 0<=confidence<=1:
                    raise ValueError(f'Unexpected category response schema: {list(res)}')
                row.update(predicted=predicted,confidence=confidence,accepted=confidence>=0.55)
            except Exception as exc:
                row['error']=str(exc)
            rows.append(row)
    summary=metrics(rows,LABELS)
    accepted=[r for r in rows if r.get('accepted')]
    summary.update(accepted_count=len(accepted),coverage_all_attempts=divide(len(accepted),len(rows)),accepted_accuracy=divide(sum(r['expected']==r['predicted'] for r in accepted),len(accepted)))
    return rows,summary

def anomalies():
    rng=random.Random(SEED)
    rows=[]
    for label,(lo,hi,hlo,hhi,sign) in PROFILES.items():
        for i in range(12):
            # Six ordinary cases and six deliberately extreme amounts per category.
            elevated=i>=6
            amount=rng.randint(hi*3,hi*8) if elevated else rng.randint(lo,hi)
            hour=rng.randint(hlo,hhi)
            direction= rng.choice([-1,1]) if label=='Transfer' else sign
            stamp=datetime(2026,5,1,hour,rng.randrange(60),tzinfo=timezone.utc)+timedelta(days=i)
            payload={'category':label,'amount_minor':direction*amount,'booked_at':stamp.isoformat()}
            row={'expected':'elevated' if elevated else 'normal','scenario':'extreme_amount' if elevated else 'profile_range','request':payload}
            try:
                res=api('/api/v1/models/anomaly/predict',payload)
                row['response']=res
                if res.get('risk_level') not in ('normal','elevated'):
                    raise ValueError('Unexpected anomaly risk_level')
                row['predicted']=res['risk_level']
            except Exception as exc:
                row['error']=str(exc)
            rows.append(row)
    return rows,metrics(rows,['normal','elevated'])

def history(profile,seed):
    rng=random.Random(seed)
    start=date(2025,2,1)
    rows=[]
    for i in range(180):
        day=start+timedelta(days=i)
        income=550000 if day.day==25 else 0
        expense=7000+ (4500 if day.weekday()>=5 else 0) + (140000 if day.day==5 else 0)
        if profile=='volatile':
            income += rng.choice([0,0,0,30000]); expense+=rng.randint(0,20000)
        else:
            expense+=rng.randint(0,2500)
        if profile=='regime_shift' and i>=150:
            expense+=10000
            if day.day==25: income//=2
        rows.append({'date':day.isoformat(),'income_minor':income,'expense_minor':expense})
    return rows

def forecast():
    rows=[]
    for i,profile in enumerate(['regular','volatile','regime_shift']):
        series=history(profile,SEED+i)
        for horizon in (7,30):
            train=series[:150]; holdout=series[150:150+horizon]
            current=1500000+sum(d['income_minor']-d['expense_minor'] for d in train)
            payload={'currency':'PLN','as_of':train[-1]['date'],'current_balance_minor':current,'horizon_days':horizon,'history':train}
            baseline_income=round(statistics.mean(d['income_minor'] for d in train[-28:]))
            baseline_expense=round(statistics.mean(d['expense_minor'] for d in train[-28:]))
            actual=[d['income_minor']-d['expense_minor'] for d in holdout]
            baseline=[baseline_income-baseline_expense]*horizon
            row={'profile':profile,'horizon_days':horizon,'seed':SEED+i,'request':payload,'holdout':holdout,'baseline_net_mae_minor':statistics.mean(abs(a-b) for a,b in zip(actual,baseline)), 'baseline_final_balance_error_minor':abs(sum(actual)-sum(baseline))}
            try:
                res=api('/api/v1/models/forecast/predict',payload)
                row['response']=res
                if res.get('status')!='ok' or len(res.get('points',[]))!=horizon:
                    raise ValueError('Forecast not available or incorrect horizon')
                if [d['date'] for d in res['points']]!=[d['date'] for d in holdout]:
                    raise ValueError('Forecast dates do not match holdout dates')
                predicted=[d['predicted_net_cashflow_minor'] for d in res['points']]
                row.update(method=res.get('method'),model_net_mae_minor=statistics.mean(abs(a-b) for a,b in zip(actual,predicted)),model_final_balance_error_minor=abs(sum(actual)-sum(predicted)))
            except Exception as exc:
                row['error']=str(exc)
            rows.append(row)
    valid=[r for r in rows if not r.get('error')]
    summary={'attempts':len(rows),'valid':len(valid),'errors':len(rows)-len(valid),'by_scenario':[{k:v for k,v in r.items() if k not in ('request','holdout','response')} for r in rows]}
    return rows,summary

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-dir',type=Path,default=Path('artifacts/ml_challenge'))
    args=parser.parse_args()
    health=api('/api/v1/health')
    out=args.output_dir/datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    out.mkdir(parents=True,exist_ok=False)
    metadata={'seed':SEED,'health':health,'script_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'scope':'New synthetic challenge cases; not independently sourced real transactions. Training overlap not verified. Anomaly labels are designed stress scenarios, not fraud labels. Forecast holdout is excluded from request history.'}
    write_json(out/'metadata.json',metadata)
    summary={}
    for name,run in [('category',categories),('anomaly',anomalies),('forecast',forecast)]:
        print(f'Evaluating {name}...',flush=True)
        rows,summary[name]=run()
        write_json(out/f'{name}_results.json',rows)
        write_csv(out/f'{name}_results.csv',rows)
        print(f'{name}: {summary[name]["valid"]}/{summary[name]["attempts"]} valid responses',flush=True)
    write_json(out/'summary.json',summary)
    print(json.dumps(summary,indent=2,allow_nan=False))
    print(f'Reports: {out.resolve()}')
    return int(any(s['errors'] for s in summary.values()))

if __name__=='__main__':
    raise SystemExit(main())
