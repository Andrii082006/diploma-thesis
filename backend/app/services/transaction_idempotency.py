"""Atomic idempotency core for authenticated synthetic transaction creation.

Integration contract: authorize the account before invoking this function;
pass the validated request values, not model-generated fields; perform every
financial write inside write(session) with the supplied session. Return a JSON
object representing the original API response from that callback. Prepare the
record collection during deployment. Do not remove records while a retry can
still occur. This module is not wired into an endpoint by itself.
"""
from __future__ import annotations

from hashlib import sha256
import json
import re
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable, Mapping

KEY_PATTERN = re.compile(r"[A-Za-z0-9._:-]{1,128}\Z", re.ASCII)
COLLECTION_NAME = "transaction_idempotency"


class InvalidIdempotencyKey(ValueError):
    pass


class IdempotencyConflict(Exception):
    pass


class InvalidIdempotencyRecord(RuntimeError):
    pass


def digest(value: Any) -> str:
    canonical = json.dumps(value, ensure_ascii=False, sort_keys=True,
                           separators=(",", ":"), allow_nan=False)
    return sha256(canonical.encode("utf-8")).hexdigest()


def request_identity(*, owner_id: Any, account_id: Any, key: str,
                     payload: Mapping[str, Any]) -> tuple[str, str]:
    if not isinstance(key, str) or KEY_PATTERN.fullmatch(key) is None:
        raise InvalidIdempotencyKey("Invalid Idempotency-Key (1-128 ASCII characters).")
    if owner_id is None or account_id is None or not str(owner_id) or not str(account_id):
        raise ValueError("Authenticated owner and owned account are required.")
    if set(payload) != {"amount_minor", "merchant", "description"}:
        raise ValueError("Expected validated transaction request fields.")
    if type(payload["amount_minor"]) is not int or any(
        not isinstance(payload[field], str) for field in ("merchant", "description")
    ):
        raise ValueError("Expected validated integer amount and text fields.")
    scope = ["transaction-create-v1", str(owner_id), str(account_id), key]
    return digest(scope), digest(dict(payload))


def replay_response(record: Mapping[str, Any], fingerprint: str) -> dict:
    if record.get("request_hash") != fingerprint:
        raise IdempotencyConflict("Idempotency-Key already used for a different request.")
    if record.get("state") != "completed" or not isinstance(record.get("response"), dict):
        raise InvalidIdempotencyRecord("Committed idempotency record is incomplete.")
    return record["response"]


async def execute_idempotent_write(*, client: Any, records: Any, owner_id: Any,
                                  account_id: Any, key: str,
                                  payload: Mapping[str, Any],
                                  write: Callable[[Any], Awaitable[dict]]) -> dict:
    """Return the original response, with at most one committed write per key.

    records must use the same MongoDB client/database as the financial writes.
    The collection's built-in unique _id index serializes duplicate claims.
    Callback may be retried by PyMongo, so it must have no external side effects.
    HTTP mapping: InvalidIdempotencyKey -> 422, IdempotencyConflict -> 409.
    Other exceptions propagate; never report success before commit.
    """
    from pymongo import ReadPreference
    from pymongo.errors import DuplicateKeyError
    from pymongo.read_concern import ReadConcern
    from pymongo.write_concern import WriteConcern

    if records.database.client is not client:
        raise ValueError("Idempotency collection must share the transaction client.")
    record_id, fingerprint = request_identity(owner_id=owner_id, account_id=account_id,
                                               key=key, payload=payload)
    query = {"_id": record_id}
    committed = records.with_options(read_preference=ReadPreference.PRIMARY,
                                     read_concern=ReadConcern("majority"))
    existing = await committed.find_one(query)
    if existing is not None:
        return replay_response(existing, fingerprint)

    async def callback(session):
        existing = await records.find_one(query, session=session)
        if existing is not None:
            return replay_response(existing, fingerprint)
        await records.insert_one({"_id": record_id, "user_id": str(owner_id),
                                  "account_id": str(account_id),
                                  "request_hash": fingerprint,
                                  "state": "pending",
                                  "created_at": datetime.now(timezone.utc)},
                                 session=session)
        response = await write(session)
        if not isinstance(response, dict):
            raise TypeError("Transaction callback must return a JSON response object.")
        # Validate serializability before committing; keep a JSON-only snapshot.
        snapshot = json.loads(json.dumps(response, ensure_ascii=False, allow_nan=False))
        result = await records.update_one({**query, "state": "pending"},
                                          {"$set": {"state": "completed", "response": snapshot}},
                                          session=session)
        if result.matched_count != 1:
            raise InvalidIdempotencyRecord("Idempotency claim disappeared.")
        return snapshot

    try:
        # Explicit session arguments are mandatory in the caller's write callback.
        async with client.start_session() as session:
            return await session.with_transaction(
                callback, read_concern=ReadConcern("snapshot"),
                write_concern=WriteConcern("majority"),
                read_preference=ReadPreference.PRIMARY)
    except DuplicateKeyError:
        # A concurrent claim can fail with duplicate key instead of a retryable
        # write conflict. Never catch it inside the transaction. Only replay if
        # a matching committed claim actually exists; otherwise propagate.
        existing = await committed.find_one(query)
        if existing is None:
            raise
        return replay_response(existing, fingerprint)


async def lookup_committed_response(records, record_id, fingerprint):
    from pymongo import ReadPreference
    from pymongo.read_concern import ReadConcern
    committed = records.with_options(read_preference=ReadPreference.PRIMARY,
                                     read_concern=ReadConcern("majority"))
    existing = await committed.find_one({"_id": record_id})
    if existing is None:
        return None
    return replay_response(existing, fingerprint)


async def ensure_record_collection(records):
    # DDL outside the snapshot transaction. The built-in _id index is unique.
    from pymongo.errors import OperationFailure, CollectionInvalid
    from pymongo.write_concern import WriteConcern
    database = records.database.with_options(write_concern=WriteConcern("majority"))
    if COLLECTION_NAME not in await database.list_collection_names(filter={"name": COLLECTION_NAME}):
        try:
            await database.create_collection(COLLECTION_NAME, check_exists=False)
        except CollectionInvalid:
            pass
        except OperationFailure as exc:
            if exc.code != 48:  # NamespaceExists from a concurrent creator
                raise
