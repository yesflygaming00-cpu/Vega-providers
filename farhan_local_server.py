#!/usr/bin/env python3
"""Farhan's local media server for the Vega app. Python standard library only.

Usage:
    python3 farhan_local_server.py --folder ~/Videos --port 8000

Then, on your phone (same Wi-Fi):
  1. Vega > Settings > Provider Manager > Available Providers >
     Add Provider Source > enter the printed address, e.g. http://192.168.1.20:8000
  2. Install "Farhan Local Server".
  3. Open its provider settings and set Local Server Base URL to the
     same address.

Your folder layout decides the catalog:
  Videos/Action/Some Movie 2024.mp4        -> Movies + Action genre row
  Videos/My Show/Season 1/Episode 1.mp4    -> TV Shows, with episodes
  A poster next to a video (same name, .jpg/.png) is used automatically.

Only files inside --folder are served as media. This server also serves
manifest.json and dist/ from its own folder so Vega can install the
provider straight from it. Keep it on your home network; do not expose
it to the internet.
"""

import argparse
import json
import mimetypes
import os
import re
import socket
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlparse
from xml.sax.saxutils import escape as xml_escape

VIDEO_EXTS = {".mp4", ".mkv", ".webm", ".mov", ".m4v", ".avi", ".ts", ".m3u8"}
IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp"]
EPISODE_RE = re.compile(r"(s\d{1,2}e\d{1,3}|\bepisode\b|\bep\s?\d+|\bseason\b)", re.I)
PAGE_SIZE = 30

MEDIA_ROOT = Path.home() / "Videos"
PROVIDER_ROOT = Path(__file__).resolve().parent


def clean_title(name: str) -> str:
    stem = Path(name).stem
    stem = re.sub(r"[._]+", " ", stem)
    stem = re.sub(r"\s+", " ", stem).strip()
    return stem or name


def scan():
    """Return (movies, shows). A show is a folder containing episode files."""
    movies, shows = [], {}
    if not MEDIA_ROOT.exists():
        return movies, shows
    for path in sorted(MEDIA_ROOT.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in VIDEO_EXTS:
            continue
        rel = path.relative_to(MEDIA_ROOT)
        parts = rel.parts
        is_episode = bool(EPISODE_RE.search(path.name)) or any(
            re.match(r"season\s*\d+", p, re.I) for p in parts[:-1]
        )
        if is_episode and len(parts) > 1:
            show_parts = parts[:-2] if re.match(r"season\s*\d+", parts[-2], re.I) else parts[:-1]
            show_rel = "/".join(show_parts)
            show = shows.setdefault(
                show_rel,
                {
                    "title": clean_title(show_parts[-1]),
                    "folder": show_rel,
                    "genre": parts[0] if len(parts) > 2 else "",
                    "episodes": [],
                    "mtime": 0,
                },
            )
            show["episodes"].append(path)
            show["mtime"] = max(show["mtime"], path.stat().st_mtime)
        else:
            movies.append(
                {
                    "title": clean_title(path.name),
                    "path": path,
                    "rel": rel.as_posix(),
                    "genre": parts[0] if len(parts) > 1 else "",
                    "mtime": path.stat().st_mtime,
                }
            )
    for show in shows.values():
        show["episodes"].sort(key=lambda p: p.as_posix().lower())
    return movies, shows


def poster_for(path: Path, base: str, title: str) -> str:
    for ext in IMAGE_EXTS:
        candidate = path.with_suffix(ext)
        if candidate.exists():
            rel = candidate.relative_to(MEDIA_ROOT).as_posix()
            return f"{base}/poster-file/{quote(rel)}"
    return f"{base}/poster.svg?title={quote(title)}"


def show_poster(show, base: str) -> str:
    folder = MEDIA_ROOT / show["folder"]
    for name in ("poster", "cover", "folder"):
        for ext in IMAGE_EXTS:
            candidate = folder / (name + ext)
            if candidate.exists():
                rel = candidate.relative_to(MEDIA_ROOT).as_posix()
                return f"{base}/poster-file/{quote(rel)}"
    return f"{base}/poster.svg?title={quote(show['title'])}"


def movie_post(movie, base: str):
    return {
        "title": movie["title"],
        "link": f"{base}/media/{quote(movie['rel'])}",
        "image": poster_for(movie["path"], base, movie["title"]),
        "tag": movie["genre"] or None,
    }


def show_post(show, base: str):
    return {
        "title": show["title"],
        "link": f"series:{show['folder']}",
        "image": show_poster(show, base),
        "tag": f"{len(show['episodes'])} episodes",
    }


def paginate(items, page):
    start = max(page - 1, 0) * PAGE_SIZE
    return items[start : start + PAGE_SIZE]


def posts_for(filter_value: str, page: int, base: str):
    movies, shows = scan()
    show_list = sorted(shows.values(), key=lambda s: s["title"].lower())
    if filter_value == "movie":
        items = [movie_post(m, base) for m in movies]
    elif filter_value == "series":
        items = [show_post(s, base) for s in show_list]
    elif filter_value == "latest":
        combined = [(m["mtime"], movie_post(m, base)) for m in movies]
        combined += [(s["mtime"], show_post(s, base)) for s in show_list]
        items = [post for _mtime, post in sorted(combined, reverse=True)]
    elif filter_value.startswith("genre:"):
        genre = filter_value.split(":", 1)[1].lower()
        items = [movie_post(m, base) for m in movies if m["genre"].lower() == genre]
        items += [show_post(s, base) for s in show_list if s["genre"].lower() == genre]
    else:  # all
        items = [movie_post(m, base) for m in movies] + [show_post(s, base) for s in show_list]
    return paginate(items, page)


def search_posts(query: str, page: int, base: str):
    q = query.lower()
    movies, shows = scan()
    items = [movie_post(m, base) for m in movies if q in m["title"].lower()]
    items += [
        show_post(s, base) for s in shows.values() if q in s["title"].lower()
    ]
    return paginate(items, page)


def quality_of(name: str) -> str:
    m = re.search(r"(2160|1080|720|480|360)p?\b", name, re.I)
    return m.group(1) if m else ""


def meta_for(link: str, base: str):
    movies, shows = scan()
    if link.startswith("series:"):
        show = shows.get(link[len("series:"):])
        if not show:
            return None
        seasons = {}
        for ep in show["episodes"]:
            rel = ep.relative_to(MEDIA_ROOT)
            season = "Episodes"
            for part in rel.parts[:-1]:
                if re.match(r"season\s*\d+", part, re.I):
                    season = part.title()
            seasons.setdefault(season, []).append(
                {
                    "title": clean_title(ep.name),
                    "link": f"{base}/media/{quote(rel.as_posix())}",
                    "type": "series",
                }
            )
        return {
            "title": show["title"],
            "image": show_poster(show, base),
            "synopsis": f"{len(show['episodes'])} episodes from your local server.",
            "imdbId": "",
            "type": "series",
            "linkList": [
                {"title": season, "directLinks": eps}
                for season, eps in sorted(seasons.items())
            ],
        }
    rel = unquote(urlparse(link).path)
    rel = rel[len("/media/"):] if rel.startswith("/media/") else rel.lstrip("/")
    for movie in movies:
        if movie["rel"] == rel:
            return {
                "title": movie["title"],
                "image": poster_for(movie["path"], base, movie["title"]),
                "synopsis": "From your local server.",
                "imdbId": "",
                "type": "movie",
                "linkList": [
                    {
                        "title": "Movie",
                        "quality": quality_of(movie["path"].name),
                        "directLinks": [
                            {
                                "title": movie["title"],
                                "link": f"{base}/media/{quote(rel)}",
                                "type": "movie",
                            }
                        ],
                    }
                ],
            }
    return None


class Handler(BaseHTTPRequestHandler):
    server_version = "FarhanLocalServer/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    @property
    def base(self):
        return f"http://{self.headers.get('Host', 'localhost')}"

    def send_bytes(self, body: bytes, content_type: str, status=200, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        for key, value in (extra or {}).items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_json(self, obj, status=200):
        self.send_bytes(json.dumps(obj).encode(), "application/json", status)

    def safe_join(self, root: Path, rel: str):
        target = (root / rel).resolve()
        return target if str(target).startswith(str(root.resolve())) else None

    def serve_file(self, path: Path, ranged=False):
        if not path or not path.is_file():
            self.send_json({"error": "not found"}, 404)
            return
        size = path.stat().st_size
        content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        start, end, status = 0, size - 1, 200
        range_header = self.headers.get("Range") if ranged else None
        if range_header:
            m = re.match(r"bytes=(\d*)-(\d*)", range_header)
            if m:
                if m.group(1):
                    start = int(m.group(1))
                if m.group(2):
                    end = min(int(m.group(2)), size - 1)
                if start > end or start >= size:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.end_headers()
                    return
                status = 206
        length = end - start + 1
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Access-Control-Allow-Origin", "*")
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        if self.command == "HEAD":
            return
        with path.open("rb") as fh:
            fh.seek(start)
            remaining = length
            while remaining > 0:
                chunk = fh.read(min(1024 * 256, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        query = {k: v[0] for k, v in parse_qs(parsed.query).items()}
        try:
            page = max(int(query.get("page", "1")), 1)
        except ValueError:
            page = 1

        if path in ("/", "/health"):
            movies, shows = scan()
            self.send_json(
                {
                    "server": "Farhan Local Server",
                    "folder": str(MEDIA_ROOT),
                    "movies": len(movies),
                    "shows": len(shows),
                    "providerSource": self.base,
                }
            )
        elif path == "/manifest.json":
            self.serve_file(PROVIDER_ROOT / "manifest.json")
        elif path.startswith("/dist/"):
            self.serve_file(self.safe_join(PROVIDER_ROOT, path.lstrip("/")))
        elif path == "/api/posts":
            self.send_json(posts_for(query.get("filter", "all"), page, self.base))
        elif path == "/api/search":
            self.send_json(search_posts(query.get("q", ""), page, self.base))
        elif path == "/api/meta":
            meta = meta_for(query.get("link", ""), self.base)
            self.send_json(meta or {"error": "not found"}, 200 if meta else 404)
        elif path == "/api/episodes":
            meta = meta_for(query.get("url", ""), self.base)
            episodes = []
            for group in (meta or {}).get("linkList", []):
                episodes += group.get("directLinks", [])
            self.send_json(episodes)
        elif path == "/api/stream":
            link = query.get("link", "")
            if link.startswith("/"):
                link = self.base + link
            ext = Path(urlparse(link).path).suffix.lower().lstrip(".")
            self.send_json(
                [
                    {
                        "server": "Local Server",
                        "link": link,
                        "type": ext or "mp4",
                        "quality": quality_of(link),
                    }
                ]
            )
        elif path.startswith("/media/"):
            self.serve_file(self.safe_join(MEDIA_ROOT, path[len("/media/"):]), ranged=True)
        elif path.startswith("/poster-file/"):
            self.serve_file(self.safe_join(MEDIA_ROOT, path[len("/poster-file/"):]))
        elif path == "/poster.svg":
            title = xml_escape(query.get("title", "Farhan Local")[:60])
            svg = (
                '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600">'
                '<rect width="400" height="600" fill="#101418"/>'
                '<rect x="24" y="24" width="352" height="552" rx="18" fill="none" '
                'stroke="#35c4ff" stroke-width="3"/>'
                f'<text x="200" y="300" fill="#ffffff" font-family="sans-serif" '
                f'font-size="30" text-anchor="middle">{title}</text></svg>'
            )
            self.send_bytes(svg.encode(), "image/svg+xml")
        else:
            self.send_json({"error": "not found", "path": path}, 404)


def lan_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def main():
    global MEDIA_ROOT
    parser = argparse.ArgumentParser(description="Farhan's local media server for Vega")
    parser.add_argument("--folder", default=str(MEDIA_ROOT), help="folder with your videos")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    MEDIA_ROOT = Path(args.folder).expanduser().resolve()
    MEDIA_ROOT.mkdir(parents=True, exist_ok=True)
    movies, shows = scan()
    print(f"Serving {len(movies)} movies and {len(shows)} shows from {MEDIA_ROOT}")
    print(f"On this computer:  http://localhost:{args.port}")
    print(f"On your phone:     http://{lan_ip()}:{args.port}   (same Wi-Fi)")
    print("Add that phone address in Vega as a provider source, install")
    print("'Farhan Local Server', then set the same address as its base URL.")
    ThreadingHTTPServer(("0.0.0.0", args.port), Handler).serve_forever()


if __name__ == "__main__":
    main()
