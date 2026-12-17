"""Serve the built editor and its local library on this machine."""
import argparse
import functools
import json
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent


class EditorFiles(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path != "/workspace.json":
            return super().do_GET()
        if self.headers.get("Host", "").split(":")[0] not in {"localhost", "127.0.0.1"}:
            return self.send_error(403)
        payload = json.dumps({"root": ROOT.as_posix()}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def translate_path(self, path):
        requested = urlsplit(path).path
        if requested.startswith("/library/"):
            # SimpleHTTPRequestHandler normalizes the path relative to directory.
            handler = super().translate_path("/" + path.removeprefix("/library/"))
            return str(ROOT / "public/library" / Path(handler).relative_to(self.directory))
        return super().translate_path(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=46127)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not (ROOT / "dist/index.html").is_file():
        parser.exit(1, "Build the editor with npm ci and npm run build first.\n")
    handler = functools.partial(EditorFiles, directory=str(ROOT / "dist"))
    if args.port:
        url = f"http://127.0.0.1:{args.port}/"
        try:
            with urlopen(url + "workspace.json", timeout=1) as response:
                if json.load(response).get("root") == ROOT.as_posix():
                    print(url, flush=True)
                    if not args.no_browser:
                        webbrowser.open(url)
                    raise SystemExit(0)
        except (OSError, ValueError, AttributeError):
            pass
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as err:
        parser.exit(1, f"{err}\nTry --port 0 to choose a different port.\n")
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(url, flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        server.serve_forever()
