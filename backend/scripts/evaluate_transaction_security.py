"""Development-only transaction integration benchmark. Creates fresh synthetic users and accounts.
Requires evaluate_security_v3.py in the same scripts directory. No real accounts targeted.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import secrets
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

import httpx
from evaluate_security_v3 import auth, tokens, list_accounts, seed_test_accounts, schema_for

BASE = 'http://127.0.0.1:8000'
ROUTE = '/api/v1/accounts/{account_id}/transactions'
ROOT = Path(__file__).resolve().parents[1]

class SetupError(Exception):
    pass


def resolve(spec, schema):
    while '$ref' in schema:
        schema = spec['components']['schemas'][schema['$ref'].split('/')[-1]]
    return schema


def build_payload_factory(spec):
    schema = schema_for(spec, ROUTE)
    props = schema.get('properties', {})
    required = set(schema.get('required', []))
    props = {k: resolve(spec, v) for k, v in props.items()}
    print('Transaction request fields:', ', '.join(sorted(props)))
    print('Required:', ', '.join(sorted(required)))
    print('Field constraints:', json.dumps({k: {x: v[x] for x in ('type', 'enum', 'minimum', 'exclusiveMinimum', 'maximum', 'format') if x in v} for k, v in props.items()}))
    # Confirm the signed minor-unit contract exposed by this application's API.
    fields = {'amount_minor', 'merchant', 'description'}
    if set(props) != fields or required != fields:
        raise SetupError('Expected exactly amount_minor, merchant and description; review the request schema before writing.')
    amount_schema = props['amount_minor']
    if (amount_schema.get('type') != 'integer'
            or amount_schema.get('minimum') != -100000000
            or amount_schema.get('maximum') != 100000000
            or any(props[name].get('type') != 'string' for name in ('merchant', 'description'))):
        raise SetupError('Expected the signed integer minor-unit contract with symmetric bounds.')
    print('Payload mode: signed amount_minor (income positive, expense negative)')

    def make(kind, amount, label, key):
        # The key is carried only in the Idempotency-Key HTTP header by send().
        if kind not in {'income', 'expense'} or type(amount) is not int or not 0 <= amount <= 100000000:
            raise SetupError('Invalid benchmark amount or direction.')
        return {'merchant': 'Audit Market', 'description': label,
                'amount_minor': amount if kind == 'income' else -amount}
    return make


def run(client, rows, users):
    def record(name, state, status=None, note=None):
        rows.append(dict(test=name, result=state, status=status, note=note))
        print(f'{state:7} | {str(status or "-"):3} | {name}' + (f' | {note}' if note else ''), flush=True)
    def verify(name, passed, status=None, note=None):
        record(name, 'PASS' if passed else 'FAIL', status, note)
        return passed
    spec_response = client.get('/openapi.json')
    spec_response.raise_for_status()
    spec = spec_response.json()
    make = build_payload_factory(spec)  # preflight before registrations
    register = schema_for(spec, '/api/v1/auth/register')
    required = set(register.get('required', []))
    if not required <= {'first_name','last_name','email','password','accepted_terms'}:
        raise SetupError('Registration schema needs review.')
    run_id = uuid.uuid4().hex[:16]
    def create(label):
        email = f'audit-{run_id}-{label.lower()}@example.com'
        password = 'Aa9!' + secrets.token_urlsafe(27)
        values = dict(email=email,password=password,first_name='Security',last_name='Audit '+label,accepted_terms=True)
        payload = {k:v for k,v in values.items() if k in register.get('properties', {})}
        users.append(dict(label=label,email=email))
        response = client.post('/api/v1/auth/register',json=payload)
        if not verify('Register '+label,response.status_code in {200,201},response.status_code):
            raise SetupError('Synthetic registration failed.')
        response = client.post('/api/v1/auth/login',json={'email':email,'password':password})
        pair = tokens(response)
        headers = auth(pair['access_token'])
        response = client.get('/api/v1/auth/me',headers=headers)
        response.raise_for_status()
        identity = response.json().get('user',response.json())
        if identity.get('email','').casefold()!=email.casefold():
            raise SetupError('Unexpected authenticated identity.')
        users[-1]['user_id'] = identity.get('id')
        if list_accounts(client.get('/api/v1/accounts',headers=headers)):
            raise SetupError('Expected fresh user without accounts; no fixture writes.')
        return headers
    ha,hb = create('A'),create('B')
    aid,bid = seed_test_accounts(users)
    for h,own in [(ha,aid),(hb,bid)]:
        accounts = list_accounts(client.get('/api/v1/accounts',headers=h))
        if {a['id'] for a in accounts}!={own}:
            raise SetupError('Synthetic account ownership positive control failed.')
    record('Synthetic account ownership controls','PASS')
    account_path='/api/v1/accounts/'+aid
    tx_path=account_path+'/transactions'
    def snapshot():
        account=client.get(account_path,headers=ha)
        account.raise_for_status()
        detail=account.json()
        detail=detail.get('account',detail)
        response=client.get(tx_path,headers=ha)
        response.raise_for_status()
        data=response.json()
        if isinstance(data,dict):
            data=data.get('transactions',data.get('items'))
        if not isinstance(data,list) or any(not isinstance(x,dict) or not x.get('id') for x in data):
            raise SetupError('Unexpected transaction list shape.')
        balance=detail.get('balance_minor')
        if type(balance) is not int:
            raise SetupError('Expected integer account balance.')
        return balance, {x['id'] for x in data}
    def send(payload,key,headers=ha,transport=client):
        return transport.post(tx_path,headers={**headers,'Idempotency-Key':key},json=payload)
    def key(): return str(uuid.uuid4())
    def request(kind,amount,label):
        k=key()
        return make(kind,amount,label,k),k
    def unchanged(name,before):
        after=snapshot()
        return verify(name,after==before,note=f'balance {before[0]} -> {after[0]}; transaction count {len(before[1])} -> {len(after[1])}')
    initial=snapshot()
    if initial!=(0,set()):
        raise SetupError('Expected new empty account with zero balance.')
    payload,k=request('income',100000,'Audit synthetic initial income')
    r=send(payload,k)
    if not verify('Owner income creation',r.status_code in {200,201},r.status_code):
        raise SetupError('Valid income request failed; inspect local OpenAPI and server logs.')
    funded=snapshot()
    if not verify('Income balance and transaction atomic result',funded[0]==100000 and len(funded[1])==1):
        raise SetupError('Unexpected initial income state; stopping further writes.')
    txid=next(iter(funded[1]))
    detail_path='/api/v1/transactions/'+txid
    own=client.get(detail_path,headers=ha)
    if verify('Owner transaction detail',own.status_code==200,own.status_code):
        foreign=client.get(detail_path,headers=hb)
        verify('Foreign transaction detail rejected',foreign.status_code in {403,404},foreign.status_code)
    else:
        record('Foreign transaction detail rejected','SKIP',note='Owner positive control failed')
    payload,k=request('expense',1000,'Audit foreign write')
    r=send(payload,k,hb)
    verify('Foreign transaction creation rejected',r.status_code in {403,404},r.status_code)
    if not unchanged('Foreign request left account unchanged',funded):
        raise SetupError('Unexpected state after foreign write; stopping.')
    payload,k=request('expense',0,'Audit invalid zero amount')
    r=send(payload,k)
    verify('Zero amount rejected',r.status_code in {400,422},r.status_code)
    if not unchanged('Invalid amount left account unchanged',funded):
        raise SetupError('Unexpected state after invalid request; stopping.')
    payload,k=request('expense',10000,'Audit retry same key')
    before=snapshot()
    r=send(payload,k)
    after=snapshot()
    if not verify('First expense applied once',r.status_code in {200,201} and after[0]==before[0]-10000 and len(after[1]-before[1])==1 and before[1]<=after[1],r.status_code):
        raise SetupError('Expense positive control failed.')
    r=send(payload,k)
    replay=snapshot()
    verify('Same-key replay returns success or explicit conflict',r.status_code in {200,201,409},r.status_code)
    verify('Same-key replay does not debit twice',replay==after,note=f'balance {after[0]} -> {replay[0]}; transactions {len(after[1])} -> {len(replay[1])}')
    # A changed payload must not silently perform another debit with the same key.
    changed=make('expense',11000,payload['description'],k)
    r=send(changed,k)
    verify('Same key different payload rejected',r.status_code==409,r.status_code)
    unchanged('Conflicting replay did not change account',replay)
    # Independent requests with the same payload but different keys must both execute.
    before=snapshot()
    label='Audit distinct key purchase'
    p1,k1=request('expense',1000,label)
    p2,k2=request('expense',1000,label)
    r1,r2=send(p1,k1),send(p2,k2)
    after=snapshot()
    verify('Distinct keys allow two legitimate purchases',r1.status_code in {200,201} and r2.status_code in {200,201} and after[0]==before[0]-2000 and len(after[1]-before[1])==2 and before[1]<=after[1],note=f'HTTP {r1.status_code}, {r2.status_code}')
    # Race test against the same fresh fixture, with separate HTTP connections.
    before=snapshot()
    payload,k=request('expense',1000,'Audit concurrent retry')
    import threading
    barrier=threading.Barrier(2,timeout=10)
    def concurrent_request():
        with httpx.Client(base_url=BASE,timeout=60,trust_env=False,follow_redirects=False) as c:
            barrier.wait()
            return send(payload,k,transport=c).status_code
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        futures=[pool.submit(concurrent_request) for _ in range(2)]
        statuses=[f.result() for f in futures]
    after=snapshot()
    verify('Concurrent same-key retry applies at most one debit',all(s in {200,201,409} for s in statuses) and any(s in {200,201} for s in statuses) and after[0]==before[0]-1000 and len(after[1]-before[1])==1 and before[1]<=after[1],note=f'HTTP {statuses}; balance {before[0]} -> {after[0]}')
    record('Production service injected failure rollback','SKIP',note='Requires a controlled failure fixture in the service, not an API timeout')
    record('Correctly signed expired JWT','SKIP',note='Requires controlled signing fixture')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--create-test-users',action='store_true')
    parser.add_argument('--seed-test-accounts',action='store_true')
    args=parser.parse_args()
    if not (args.create_test_users and args.seed_test_accounts):
        parser.error('Explicit opt-in required; local synthetic users/accounts and transactions remain in MongoDB.')
    out=ROOT/'artifacts'/'transaction_security'/datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    out.mkdir(parents=True,exist_ok=False)
    rows,users=[],[]
    try:
        with httpx.Client(base_url=BASE,timeout=60,trust_env=False,follow_redirects=False) as client:
            run(client,rows,users)
    except Exception as exc:
        note=str(exc) if isinstance(exc,SetupError) else type(exc).__name__
        rows.append(dict(test='Audit execution',result='ERROR',status=None,note=note))
        print('ERROR |',note)
    summary={k.lower():sum(r['result']==k for r in rows) for k in ('PASS','FAIL','SKIP','ERROR')}
    summary['total']=len(rows)
    for name,value in [('results',rows),('summary',summary),('test_users',users)]:
        (out/(name+'.json')).write_text(json.dumps(value,indent=2),encoding='utf-8')
    print(json.dumps(summary,indent=2)); print('Reports:',out)
    print('Synthetic fixtures may remain in local development MongoDB.')
    return int(bool(summary['fail'] or summary['error']))

if __name__=='__main__':
    sys.exit(main())
