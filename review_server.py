#!/usr/bin/env python3
"""Serve the book locally with review comments.

    python3 review_server.py            # builds the book, serves http://localhost:3000
    python3 review_server.py --port 4000

Select text on any page, click "Comment", type, save. Comments are appended to
review-comments.md (and review-comments.jsonl) in this folder. Ask Claude to
"apply my comments" to have them worked into the chapters.
Rebuilds the book automatically when a file under src/ changes (refresh the page).
"""
import argparse
import json
import subprocess
import threading
import time
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
BOOK = ROOT / "book"
SRC = ROOT / "src"
JSONL = ROOT / "review-comments.jsonl"
MD = ROOT / "review-comments.md"
LOCK = threading.Lock()


def source_for(page: str) -> str:
    """book/sre/10-x.html -> src/sre/10-x.md (best effort)."""
    p = page.split("#")[0].split("?")[0]
    if p in ("", "index.html"):
        return "src/introduction.md"
    md = SRC / Path(p).with_suffix(".md")
    return str(md.relative_to(ROOT)) if md.exists() else p


def load():
    if not JSONL.exists():
        return []
    return [json.loads(line) for line in JSONL.read_text().splitlines() if line.strip()]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):  # quieter console
        if "/__comment" in (args[0] if args else ""):
            super().log_message(fmt, *args)

    def _json(self, code, obj):
        data = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urlparse(self.path)
        if url.path == "/__comments":
            page = parse_qs(url.query).get("page", [""])[0]
            return self._json(200, [c for c in load() if c.get("page") == page and not c.get("done")])
        return super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != "/__comment":
            return self._json(404, {"error": "not found"})
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            comment = str(body.get("comment", "")).strip()
            if not comment:
                return self._json(400, {"error": "empty comment"})
            entry = {
                "time": datetime.now().strftime("%Y-%m-%d %H:%M"),
                "page": str(body.get("page", "")),
                "file": source_for(str(body.get("page", ""))),
                "title": str(body.get("title", "")),
                "section": str(body.get("section", "")),
                "quote": str(body.get("quote", ""))[:2000],
                "comment": comment[:5000],
            }
            with LOCK:
                with JSONL.open("a") as f:
                    f.write(json.dumps(entry, ensure_ascii=False) + "\n")
                new = not MD.exists()
                with MD.open("a") as f:
                    if new:
                        f.write("# Review comments\n\nWritten by review_server.py. One entry per comment.\n")
                    quote = "\n".join("> " + l for l in entry["quote"].splitlines()) or "> (whole page)"
                    f.write(f"\n## {entry['file']} — {entry['section']}\n\n_{entry['time']}_\n\n{quote}\n\n"
                            f"**Comment:** {entry['comment']}\n")
            print(f"  + comment on {entry['file']} [{entry['section']}]")
            return self._json(200, {"ok": True})
        except Exception as e:  # noqa: BLE001
            return self._json(500, {"error": str(e)})


def build():
    r = subprocess.run(["mdbook", "build"], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr)


def watch():
    def stamp():
        return max((p.stat().st_mtime for p in SRC.rglob("*") if p.is_file()), default=0)
    last = stamp()
    while True:
        time.sleep(2)
        now = stamp()
        if now != last:
            last = now
            build()
            print("  book rebuilt (refresh the page)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=3000)
    args = ap.parse_args()
    build()
    threading.Thread(target=watch, daemon=True).start()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), partial(Handler, directory=str(BOOK)))
    print(f"Book: http://localhost:{args.port}\nComments go to {MD.name}. Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
