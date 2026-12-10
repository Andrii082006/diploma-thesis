"""Pure contract and simulated transaction tests; not a live MongoDB test."""
import asyncio
import copy
import sys
import types
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from unittest.mock import patch
from app.services.transaction_idempotency import (
    request_identity, replay_response, execute_idempotent_write,
    IdempotencyConflict, InvalidIdempotencyKey, InvalidIdempotencyRecord,
)

PAYLOAD = {"merchant": "Audit Market", "description": "Audit expense", "amount_minor": -10000}

class DuplicateKeyError(Exception):
    pass

class FakeClient:
    def __init__(self):
        self.state = {"balance": 100000, "transactions": [], "records": {}}
        self.lock = asyncio.Lock()
    def start_session(self):
        return FakeSession(self)

class FakeSession:
    def __init__(self, client): self.client = client
    async def __aenter__(self): return self
    async def __aexit__(self, *args): pass
    async def with_transaction(self, cb, **kwargs):
        async with self.client.lock:
            self.state = copy.deepcopy(self.client.state)
            result = await cb(self)
            self.client.state = self.state
            return result

class FakeRecords:
    def __init__(self, client): self.database = types.SimpleNamespace(client=client)
    def with_options(self, **kwargs): return self
    def data(self, session):
        return (session.state if session is not None else self.database.client.state)["records"]
    async def find_one(self, query, session=None):
        return copy.deepcopy(self.data(session).get(query["_id"]))
    async def insert_one(self, doc, session):
        data = self.data(session)
        if doc["_id"] in data: raise DuplicateKeyError()
        data[doc["_id"]] = copy.deepcopy(doc)
    async def update_one(self, query, update, session):
        doc = self.data(session).get(query["_id"])
        if doc is None or doc["state"] != query["state"]:
            return types.SimpleNamespace(matched_count=0)
        doc.update(copy.deepcopy(update["$set"]))
        return types.SimpleNamespace(matched_count=1)


def driver_stubs():
    root = types.ModuleType("pymongo")
    root.ReadPreference = types.SimpleNamespace(PRIMARY="primary")
    errors = types.ModuleType("pymongo.errors"); errors.DuplicateKeyError = DuplicateKeyError
    rc = types.ModuleType("pymongo.read_concern"); rc.ReadConcern = lambda value: value
    wc = types.ModuleType("pymongo.write_concern"); wc.WriteConcern = lambda value: value
    return {"pymongo": root, "pymongo.errors": errors, "pymongo.read_concern": rc, "pymongo.write_concern": wc}

class ContractTests(unittest.TestCase):
    def identity(self, key="test-1", owner="A", account="1", payload=PAYLOAD):
        return request_identity(owner_id=owner, account_id=account, key=key, payload=payload)
    def test_identity(self):
        ident, fingerprint = self.identity()
        self.assertEqual(self.identity(payload=dict(reversed(list(PAYLOAD.items())))), (ident, fingerprint))
        self.assertNotEqual(self.identity(owner="B")[0], ident)
        self.assertNotEqual(self.identity(account="2")[0], ident)
        self.assertNotEqual(self.identity(key="test-2")[0], ident)
        self.assertNotEqual(self.identity(payload={**PAYLOAD, "amount_minor": -11000})[1], fingerprint)
    def test_key_validation(self):
        for key in ["", "a b", "a\n", "é", "x"*129]:
            with self.assertRaises(InvalidIdempotencyKey): self.identity(key=key)
    def test_incomplete(self):
        with self.assertRaises(InvalidIdempotencyRecord):
            replay_response({"request_hash":"a", "state":"pending"}, "a")

class SimulatedTransactions(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.mock = patch.dict(sys.modules, driver_stubs()); self.mock.start(); self.addCleanup(self.mock.stop)
        self.client = FakeClient(); self.records = FakeRecords(self.client)
    async def run_write(self, key="test-1", payload=PAYLOAD, fail=False):
        async def write(session):
            session.state["balance"] += payload["amount_minor"]
            txid = str(len(session.state["transactions"]) + 1)
            session.state["transactions"].append(txid)
            if fail: raise RuntimeError("Injected failure")
            return {"transaction_id": txid, "balance_minor": session.state["balance"]}
        return await execute_idempotent_write(client=self.client, records=self.records,
              owner_id="A", account_id="1", key=key, payload=payload, write=write)
    async def test_replay_conflict_distinct_key(self):
        original = await self.run_write()
        self.assertEqual(await self.run_write(), original)
        self.assertEqual(self.client.state["balance"],90000)
        with self.assertRaises(IdempotencyConflict): await self.run_write(payload={**PAYLOAD,"amount_minor":-11000})
        self.assertEqual(self.client.state["transactions"],["1"])
        await self.run_write(key="test-2")
        self.assertEqual(self.client.state["balance"],80000)
    async def test_rollback(self):
        with self.assertRaises(RuntimeError): await self.run_write(fail=True)
        self.assertEqual(self.client.state,{"balance":100000,"transactions":[],"records":{}})
        self.assertEqual((await self.run_write())["balance_minor"],90000)
    async def test_concurrent_simulation(self):
        a,b = await asyncio.gather(self.run_write(),self.run_write())
        self.assertEqual(a,b); self.assertEqual(self.client.state["balance"],90000)
        self.assertEqual(len(self.client.state["transactions"]),1)

if __name__ == "__main__": unittest.main(verbosity=2)
