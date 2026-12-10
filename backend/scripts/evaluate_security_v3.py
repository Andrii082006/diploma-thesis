"""Local development security checks. Explicit opt-in creates synthetic users and accounts; no deletion."""
from __future__ import annotations

import argparse
import base64
import json
import secrets
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

import httpx

BASE = 'http://127.0.0.1:8000'
DENIED = {403, 404}
ROOT = Path(__file__).resolve().parents[1]


class AuditSetupError(ValueError):
    """Safe diagnostic for a known benchmark compatibility problem."""


def schema_for(spec, path, method='post'):
    schema = spec['paths'][path][method]['requestBody']['content']['application/json']['schema']
    while '$ref' in schema:
        schema = spec['components']['schemas'][schema['$ref'].split('/')[-1]]
    return schema


def tokens(response):
    response.raise_for_status()
    body = response.json()
    for value in (body, body.get('tokens'), body.get('token')):
        if isinstance(value, dict) and all(isinstance(value.get(k), str) and value[k] for k in ('access_token', 'refresh_token')):
            return value
    raise ValueError('Token pair not found in response')


def auth(token):
    return {'Authorization': 'Bearer ' + token}


def tamper(token):
    parts = token.split('.')
    if len(parts) != 3 or not parts[2]:
        raise ValueError('Expected signed JWT')
    # Alter the first signature character, not the padding bits at the end.
    parts[2] = ('B' if parts[2][0] == 'A' else 'A') + parts[2][1:]
    return '.'.join(parts)


def list_accounts(response):
    response.raise_for_status()
    data = response.json()
    if isinstance(data, dict):
        data = data.get('accounts', data.get('items'))
    if not isinstance(data, list):
        raise ValueError('Unexpected accounts response')
    return [a for a in data if isinstance(a, dict) and a.get('id')]


def seed_test_accounts(users):
    # Only the local replica set used by the development project.
    from pymongo import MongoClient
    from bson import ObjectId
    from hashlib import sha256

    if len(users) != 2 or len({u.get('user_id') for u in users}) != 2:
        raise AuditSetupError('Two distinct authenticated synthetic identities required')
    ids = []
    for user in users:
        if not user['email'].startswith('audit-') or not user['email'].endswith('@example.com'):
            raise AuditSetupError('Non-audit identity refused')
        if not ObjectId.is_valid(user.get('user_id')):
            raise AuditSetupError('Expected ObjectId for synthetic user')
        ids.append(ObjectId(user['user_id']))

    with MongoClient('mongodb://127.0.0.1:27017/?replicaSet=rs0',
                     serverSelectionTimeoutMS=5000) as mongo:
        hello = mongo.admin.command('hello')
        if hello.get('setName') != 'rs0' or not hello.get('isWritablePrimary'):
            raise AuditSetupError('Local rs0 primary required')
        matches = []
        for name in mongo.list_database_names():
            if name in {'admin', 'config', 'local'}:
                continue
            db = mongo[name]
            if all(db.users.find_one({'_id': uid, '$or': [
                    {'email': u['email']}, {'email_normalized': u['email']}]},
                    {'_id': 1}) is not None for uid, u in zip(ids, users)):
                matches.append(name)
        if len(matches) != 1:
            raise AuditSetupError('Cannot uniquely locate both new users in local MongoDB; no accounts inserted')
        db = mongo[matches[0]]
        if 'accounts' not in db.list_collection_names():
            raise AuditSetupError('Existing accounts collection required')
        if db.accounts.count_documents({'user_id': {'$in': ids}}):
            raise AuditSetupError('Synthetic users already have accounts; no accounts inserted')
        # Do not copy any actual customer's document or financial details.
        now = datetime.now(timezone.utc)
        docs = []
        for uid, user in zip(ids, users):
            aid = ObjectId()
            digest = sha256(('security-audit-' + str(aid)).encode()).hexdigest()
            masked = 'PL****' + str(int(digest[:12], 16) % 10000).zfill(4)
            docs.append({'_id': aid, 'user_id': uid,
                         'name': 'Security Audit Account ' + user['label'],
                         'masked_number': masked, 'account_number_masked': masked,
                         'account_number_hash': digest,
                         'currency': 'PLN', 'balance_minor': 0,
                         'available_balance_minor': 0, 'status': 'active',
                         'version': 0, 'created_at': now, 'updated_at': now,
                         'source': 'security-audit-fixture'})
            user['seeded_account_id'] = str(aid)
        # Atomic creation of exactly two test accounts.
        with mongo.start_session() as session:
            with session.start_transaction():
                db.accounts.insert_many(docs, session=session)
        return [str(d['_id']) for d in docs]


def run(client, rows, users, seed_accounts=False):
    def record(name, state, status=None, note=None):
        row = {'test': name, 'result': state, 'status': status, 'note': note}
        rows.append(row)
        print(f'{state:7} | {str(status or "-"):3} | {name}' + (f' | {note}' if note else ''), flush=True)

    def check(name, response, allowed, note=None):
        record(name, 'PASS' if response.status_code in allowed else 'FAIL', response.status_code, note)
        return response.status_code in allowed

    def skip(name, note):
        record(name, 'SKIP', note=note)

    spec_response = client.get('/openapi.json')
    spec_response.raise_for_status()
    spec = spec_response.json()
    register_schema = schema_for(spec, '/api/v1/auth/register')
    available = register_schema.get('properties', {})
    required = set(register_schema.get('required', []))
    supported = {'email', 'password', 'full_name', 'first_name', 'last_name', 'name', 'display_name', 'username', 'accepted_terms'}
    print('Registration required fields:', ', '.join(sorted(required)), flush=True)
    if not {'email', 'password'} <= available.keys() or not required <= supported:
        missing = sorted(required - supported)
        raise AuditSetupError('Registration schema needs review; unsupported required fields: ' + (', '.join(missing) or '(none; email/password missing)'))
    run_id = uuid.uuid4().hex[:16]

    def create_user(label):
        email = f'audit-{run_id}-{label.lower()}@example.com'
        password = 'Aa9!' + secrets.token_urlsafe(27)
        payload = {'email': email, 'password': password}
        if 'accepted_terms' in available:
            payload['accepted_terms'] = True  # Explicitly authorized synthetic test registration.
        names = {'full_name': 'Security Audit ' + label, 'first_name': 'Security', 'last_name': 'Audit ' + label,
                 'name': 'Security Audit ' + label, 'display_name': 'Security Audit ' + label,
                 'username': 'audit_' + run_id + '_' + label.lower()}
        payload.update({k: v for k, v in names.items() if k in required})
        # Record the synthetic identity before the request, even if a response is lost.
        users.append({'label': label, 'email': email})
        r = client.post('/api/v1/auth/register', json=payload)
        if not check('Register test user ' + label, r, {200, 201}):
            raise RuntimeError('Registration failed; inspect local OpenAPI schema')
        r = client.post('/api/v1/auth/login', json={'email': email, 'password': password})
        if not check('Login test user ' + label, r, {200}):
            raise RuntimeError('Login failed')
        pair = tokens(r)
        me = client.get('/api/v1/auth/me', headers=auth(pair['access_token']))
        if not check('Authenticated identity ' + label, me, {200}):
            raise RuntimeError('Identity positive control failed')
        body = me.json()
        identity = body.get('user', body)
        if identity.get('email', '').casefold() != email.casefold():
            record('Identity matches test user ' + label, 'FAIL')
            raise RuntimeError('Unexpected authenticated identity')
        record('Identity matches test user ' + label, 'PASS')
        users[-1]['user_id'] = identity.get('id')
        return pair

    a, b = create_user('A'), create_user('B')
    ha, hb = auth(a['access_token']), auth(b['access_token'])
    check('Modified JWT signature rejected', client.get('/api/v1/auth/me', headers=auth(tamper(a['access_token']))), {401, 403})
    check('Refresh token rejected as access token', client.get('/api/v1/auth/me', headers=auth(a['refresh_token'])), {401, 403})

    aa = list_accounts(client.get('/api/v1/accounts', headers=ha))
    ba = list_accounts(client.get('/api/v1/accounts', headers=hb))
    a_ids, b_ids = {x['id'] for x in aa}, {x['id'] for x in ba}
    if seed_accounts and not a_ids and not b_ids:
        seeded = seed_test_accounts(users)
        aa = list_accounts(client.get('/api/v1/accounts', headers=ha))
        ba = list_accounts(client.get('/api/v1/accounts', headers=hb))
        a_ids, b_ids = {x['id'] for x in aa}, {x['id'] for x in ba}
        exact = a_ids == {seeded[0]} and b_ids == {seeded[1]}
        record('Synthetic account provisioning and owner list controls', 'PASS' if exact else 'FAIL')
        if not exact:
            raise AuditSetupError('Seeded accounts not returned exclusively to owners; stopping account tests')
    elif seed_accounts:
        raise AuditSetupError('Expected empty account lists for both fresh users; no fixtures inserted or account tests run')
    users[0]['account_ids'] = sorted(a_ids)
    users[1]['account_ids'] = sorted(b_ids)
    if a_ids & b_ids:
        record('Account lists disjoint', 'FAIL', note='Shared account identifiers; stopping account tests')
    elif not a_ids or not b_ids:
        skip('Account ownership and validation tests', 'Registration did not provision accounts for both users')
    else:
        record('Account lists disjoint', 'PASS')
        reverse = sorted(b_ids)[0]
        reverse_path = '/api/v1/accounts/' + reverse
        if client.get(reverse_path, headers=hb).status_code == 200:
            check('Cross-user account detail A to B', client.get(reverse_path, headers=ha), DENIED)
        else:
            skip('Cross-user account detail A to B', 'Owner positive control failed')
        # Restrict the tests to new, PLN-denominated, active accounts.
        chosen = next((x for x in aa if x.get('currency') == 'PLN' and x.get('status', 'active') == 'active'), None)
        if chosen is None:
            skip('Account ownership and validation tests', 'No active PLN account for test user A')
        else:
            account = chosen['id']
            paths = [
                f'/api/v1/accounts/{account}', f'/api/v1/accounts/{account}/transactions',
                f'/api/v1/ml/forecast/{account}', f'/api/v1/ml/budgets/{account}',
                f'/api/v1/ml/recommendations/{account}', f'/api/v1/ml/assistant/preferences/{account}',
                f'/api/v1/ml/assistant/savings-goals/{account}', f'/api/v1/ml/assistant/alerts/{account}',
                f'/api/v1/ml/assistant/category-corrections/{account}',
                f'/api/v1/ml/assistant/conversations?account_id={account}',
            ]
            for path in paths:
                own = client.get(path, headers=ha)
                if own.status_code != 200:
                    skip('Cross-user GET ' + path, f'Owner positive control returned {own.status_code}')
                    continue
                check('Cross-user GET ' + path, client.get(path, headers=hb), DENIED)
                if path.endswith('/transactions'):
                    data = own.json()
                    if isinstance(data, dict):
                        data = data.get('transactions', data.get('items', []))
                    tx = next((x['id'] for x in data if isinstance(x, dict) and x.get('id')), None) if isinstance(data, list) else None
                    if tx:
                        tx_path = '/api/v1/transactions/' + tx
                        if client.get(tx_path, headers=ha).status_code == 200:
                            check('Cross-user transaction detail', client.get(tx_path, headers=hb), DENIED)
                        else:
                            skip('Cross-user transaction detail', 'Owner positive control failed')
                    else:
                        skip('Cross-user transaction detail', 'No transactions on new account')
            check('Foreign assistant query rejected', client.post('/api/v1/ml/assistant/query', headers=hb, json={'account_id': account, 'message': 'What is my current balance?'}), DENIED)
            pref = f'/api/v1/ml/assistant/preferences/{account}'
            before = client.get(pref, headers=ha)
            if before.status_code == 200 and isinstance(before.json().get('preferences'), dict):
                previous = before.json()['preferences']
                changed = dict(previous, response_style='detailed' if previous.get('response_style') == 'concise' else 'concise')
                own = client.post(pref, headers=ha, json=previous)
                if check('Owner preference write positive control', own, {200, 201}):
                    check('Foreign preference write rejected', client.post(pref, headers=hb, json=changed), DENIED)
                    after = client.get(pref, headers=ha)
                    record('Preferences unchanged after foreign write', 'PASS' if after.status_code == 200 and after.json().get('preferences') == previous else 'FAIL')
                    check('Negative reserve rejected', client.post(pref, headers=ha, json=dict(previous, reserve_minor=-1)), {422})
                    check('Invalid response style rejected', client.post(pref, headers=ha, json=dict(previous, response_style='invalid')), {422})
                else:
                    skip('Foreign preference write', 'Owner write failed')
            else:
                skip('Preference write and validation', 'Owner read unavailable')
            goals = f'/api/v1/ml/assistant/savings-goals/{account}'
            own = client.get(goals, headers=ha)
            if own.status_code == 200 and isinstance(own.json().get('revision'), int):
                revision = own.json()['revision']
                invalid = {'revision': revision, 'goals': [{'name': 'Audit invalid', 'target_minor': -1, 'saved_minor': 0, 'deadline': '2030-01-01'}]}
                check('Negative savings target rejected', client.post(goals, headers=ha, json=invalid), {422})
                check('Negative savings revision rejected', client.post(goals, headers=ha, json={'revision': -1, 'goals': []}), {422})
            else:
                skip('Savings goal validation', 'Owner read unavailable')
            check('Invalid forecast horizon rejected', client.get(f'/api/v1/ml/forecast/{account}', params={'horizon_days': 999}, headers=ha), {422})
            check('Empty assistant question rejected', client.post('/api/v1/ml/assistant/query', headers=ha, json={'account_id': account, 'message': ''}), {422})
    # Test refresh last; some systems revoke the whole token family on replay.
    old = a['refresh_token']
    r = client.post('/api/v1/auth/refresh', json={'refresh_token': old})
    if check('Refresh valid token', r, {200}):
        fresh = tokens(r)
        record('Refresh token rotated', 'PASS' if fresh['refresh_token'] != old else 'FAIL')
        check('New access token accepted', client.get('/api/v1/auth/me', headers=auth(fresh['access_token'])), {200})
        check('Old refresh token replay rejected', client.post('/api/v1/auth/refresh', json={'refresh_token': old}), {401, 403})
    else:
        skip('Refresh rotation and replay', 'Valid refresh failed')
    skip('Correctly signed expired JWT', 'Requires controlled expiry fixture; tampering is not an expiry test')
    skip('Transaction amount and idempotency', 'Requires dedicated transaction fixture and API schema review')
    skip('Production transaction rollback', 'Primitive MongoDB rollback tested separately; service integration pending')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--seed-test-accounts', action='store_true', help='Opt in to persistent synthetic accounts on local rs0')
    parser.add_argument('--create-test-users', action='store_true', help='Consent to persistent synthetic registrations in local development DB')
    args = parser.parse_args()
    if not args.create_test_users:
        parser.error('Use --create-test-users only with a local synthetic development database. Test accounts are not automatically deleted.')
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    out = ROOT / 'artifacts' / 'security_evaluation' / stamp
    out.mkdir(parents=True, exist_ok=False)
    rows, users = [], []
    try:
        with httpx.Client(base_url=BASE, timeout=60, trust_env=False, follow_redirects=False) as client:
            run(client, rows, users, seed_accounts=args.seed_test_accounts)
    except Exception as exc:
        # Never log HTTP bodies, headers, passwords or token values.
        note = str(exc) if isinstance(exc, AuditSetupError) else type(exc).__name__
        rows.append({'test': 'Audit execution', 'result': 'ERROR', 'status': None, 'note': note})
        print('ERROR | Audit execution |', note)
    summary = {k.lower(): sum(r['result'] == k for r in rows) for k in ('PASS', 'FAIL', 'SKIP', 'ERROR')}
    summary['total'] = len(rows)
    (out / 'results.json').write_text(json.dumps(rows, indent=2), encoding='utf-8')
    (out / 'test_users.json').write_text(json.dumps(users, indent=2), encoding='utf-8')
    (out / 'summary.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
    print(json.dumps(summary, indent=2))
    print('Reports:', out)
    print('Synthetic registration attempts:', len(users))
    if users:
        print('Test users and any seeded accounts may remain in the development database. See test_users.json.')
    else:
        print('No synthetic registration requests were sent.')
    return 1 if summary['fail'] or summary['error'] else 0


if __name__ == '__main__':
    sys.exit(main())
