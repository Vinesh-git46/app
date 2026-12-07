import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

import uvicorn

PROJECT_ROOT = Path(__file__).resolve().parents[1]
BACKEND_ROOT = PROJECT_ROOT / "backend"
DIST_ROOT = PROJECT_ROOT / "dist"
sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app as api_app


class SpaStaticHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST_ROOT), **kwargs)

    def do_GET(self):
        request_path = unquote(urlsplit(self.path).path).lstrip("/")
        requested_file = (DIST_ROOT / request_path).resolve()
        if not requested_file.is_file() and not requested_file.is_dir():
            self.path = "/"
        super().do_GET()


def main() -> None:
    if not (DIST_ROOT / "index.html").is_file():
        raise SystemExit("Frontend build is missing. Build the app before running it.")

    web_server = ThreadingHTTPServer(("127.0.0.1", 5173), SpaStaticHandler)
    api_server = uvicorn.Server(
        uvicorn.Config(api_app, host="127.0.0.1", port=8000, log_level="info")
    )
    api_thread = threading.Thread(target=api_server.run, name="sharepoint-api", daemon=True)
    api_thread.start()

    try:
        deadline = time.monotonic() + 10
        while not api_server.started and api_thread.is_alive() and time.monotonic() < deadline:
            threading.Event().wait(0.05)
        if not api_server.started:
            raise RuntimeError("The SharePoint API did not start on port 8000.")

        print("Frontend: http://localhost:5173/")
        print("SharePoint API: http://localhost:8000/")
        web_server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        web_server.server_close()
        api_server.should_exit = True
        api_thread.join(timeout=10)


if __name__ == "__main__":
    main()