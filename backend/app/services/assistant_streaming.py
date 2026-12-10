import asyncio
import json
import logging
import re
from contextvars import ContextVar
from collections.abc import Awaitable, Callable, AsyncIterator

from fastapi import HTTPException

logger = logging.getLogger(__name__)

_progress_sink: ContextVar[Callable[[dict], None] | None] = ContextVar(
    "assistant_progress_sink", default=None
)


def emit_stage(stage: str) -> None:
    sink = _progress_sink.get()
    if sink is not None:
        sink({"type": "stage", "stage": stage})


def encode_event(event: dict) -> bytes:
    # ASCII framing also works with native clients that do not support
    # incremental UTF-8 decoding. JSON escapes preserve Unicode text.
    return (json.dumps(event, ensure_ascii=True, allow_nan=False,
                       separators=(",", ":")) + "\n").encode("ascii")


def answer_chunks(answer: str, size: int = 72):
    pending = ""
    for token in re.findall(r"\S+\s*|\s+", answer):
        if pending and len(pending) + len(token) > size:
            yield pending
            pending = ""
        pending += token
    if pending:
        yield pending


async def stream_assistant(
    operation: Callable[[], Awaitable],
    *,
    delivery_delay: float = 0.035,
) -> AsyncIterator[bytes]:
    queue: asyncio.Queue[dict] = asyncio.Queue()

    async def worker():
        token = _progress_sink.set(queue.put_nowait)
        try:
            response = await operation()
            # The existing conversation service validates and persists
            # the full response before it returns.
            payload = response.model_dump(mode="json")
            queue.put_nowait({"type": "result", "response": payload})
        except HTTPException as error:
            queue.put_nowait({
                "type": "error",
                "status": error.status_code,
                "message": error.detail if isinstance(error.detail, str)
                else "The assistant request could not be completed.",
            })
        except Exception as error:
            logger.warning("Assistant stream failed: %s", type(error).__name__)
            queue.put_nowait({"type": "error", "status": 500,
                               "message": "The assistant request could not be completed."})
        finally:
            _progress_sink.reset(token)

    task = asyncio.create_task(worker())
    try:
        yield encode_event({"type": "stage", "stage": "starting"})
        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=8)
            except TimeoutError:
                yield encode_event({"type": "heartbeat"})
                continue

            if event["type"] == "result":
                # Encode the final event before delivering any text.
                final_event = encode_event(event)
                yield encode_event({"type": "stage", "stage": "delivering"})
                for chunk in answer_chunks(event["response"]["answer"]):
                    yield encode_event({"type": "delta", "text": chunk})
                    if delivery_delay:
                        await asyncio.sleep(delivery_delay)
                yield final_event
                return

            yield encode_event(event)
            if event["type"] == "error":
                return
    finally:
        # Do not let a disconnected client leave an orphan analysis task.
        if not task.done():
            task.cancel()
        await asyncio.gather(task, return_exceptions=True)
