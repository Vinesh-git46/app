import asyncio
import threading
import unittest
from unittest.mock import patch

from app.main import app


async def request(path: str) -> list[dict]:
    messages = []
    received = False
    disconnected = asyncio.Event()

    async def receive():
        nonlocal received
        if not received:
            received = True
            return {"type": "http.request", "body": b"", "more_body": False}
        await disconnected.wait()
        return {"type": "http.disconnect"}

    async def send(message):
        messages.append(message)

    await app(
        {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": path,
            "raw_path": path.encode(),
            "query_string": b"",
            "root_path": "",
            "headers": [],
            "client": ("127.0.0.1", 1),
            "server": ("127.0.0.1", 8000),
        },
        receive,
        send,
    )
    return messages


class SharePointConcurrencyTest(unittest.IsolatedAsyncioTestCase):
    async def test_health_remains_responsive_during_sharepoint_read(self):
        started = threading.Event()
        release = threading.Event()

        def slow_read(_source):
            started.set()
            if not release.wait(5):
                raise TimeoutError("SharePoint read was not released")
            return []

        with patch("app.main.get_items", side_effect=slow_read), patch(
            "app.main.get_source_columns", return_value=[]
        ):
            read = asyncio.create_task(request("/api/sharepoint/decisionframeworkquestions/items"))
            try:
                self.assertTrue(await asyncio.wait_for(asyncio.to_thread(started.wait), 2))
                health = await asyncio.wait_for(request("/api/health"), 2)
                self.assertEqual(health[0]["status"], 200)
            finally:
                release.set()
                await read


if __name__ == "__main__":
    unittest.main()
