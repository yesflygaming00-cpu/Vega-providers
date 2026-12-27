# Farhan's Vega providers

Four providers for the Vega app, in one GitHub-ready repository:

1. **Farhan Local Server** — plays media from your own local server. The
   base URL is a setting inside the provider; it ships pre-filled with
   `https://example.com` only as a placeholder (that domain has no media),
   so change it to your real server address.
2. **Archive Public Domain Films** — public-domain feature films, classic
   cartoons, silent films and more from the Internet Archive's public API.
   Only items the Archive marks public domain are requested.
3. **NASA Videos** — Apollo, Mars, Earth from space, launches and more
   from NASA's public Image and Video Library API.
4. **Wikimedia Commons Videos** — freely licensed videos (animals, nature,
   cities, trains, underwater) from the Wikimedia Commons API. Each item
   page shows its license and author.

## What is inside

- `manifest.json` — provider list Vega reads (all four providers, v1.0)
- `providers/<name>/` — TypeScript source: `catalog`, `posts`, `meta`,
  `stream` (plus `episodes`/`settings` for the local server provider)
- `dist/<name>/` — built JS that Vega actually downloads and runs
- `farhan_local_server.py` — a small local media server (Python standard
  library only, nothing to install)
- `build.mjs` — rebuilds `dist/` from source with plain Node, no packages

## Install from GitHub (HTTPS)

1. Create a **public** GitHub repository named exactly `vega-providers`
   and put the contents of this folder in it (so `manifest.json` and
   `dist/` are at the repository root).
2. In Vega: **Settings → Provider Manager → Available Providers →
   Add Provider Source**, then enter either your GitHub username (when
   the repo is named `vega-providers`) or the full HTTPS address,
   `https://github.com/YOUR_USERNAME/vega-providers`.
3. Install the providers you want. After changing provider code, run
   `npm run build`, bump that provider's `version` in `manifest.json`,
   and push again so the app updates it.

## About other free streaming sites

Services like Amazon MX Player, Plex, YouTube's free movies, JioHotstar /
Sony LIV / ZEE5 free tiers and WAVES are legal and free (with ads) in
India, and Tubi / Pluto TV / The Roku Channel are legal where they
operate (not India). They cannot be added as Vega providers: their
streams are DRM/ad-protected and meant to be watched in their own apps,
so use those apps directly for them. Piracy sites from Reddit lists are
not included.

## Easiest way to use it (your own files)

1. Put videos in a folder. Folder names become catalog rows:
   - `Videos/Action/Some Movie 2024.mp4` → Movies + Action row
   - `Videos/My Show/Season 1/S01E01.mp4` → TV Shows, with episodes
   - A poster image with the same name as the video (`Some Movie 2024.jpg`)
     is used automatically.
2. On a computer on the same Wi-Fi as your phone, unzip this package and run:
   `python3 farhan_local_server.py --folder ~/Videos --port 8000`
   It prints the address to use on your phone, e.g. `http://192.168.1.20:8000`.
3. In Vega: **Settings → Provider Manager → Available Providers →
   Add Provider Source**, enter that address, then install
   **Farhan Local Server**.
4. Open the provider's settings in Vega and set **Local Server Base URL**
   to the same address.
5. Keep the server running while you browse and play. It is for your home
   network only — do not expose it to the internet.

## Using a different server

Any server works if it answers these JSON endpoints (the bundled server
does), or even a plain folder-listing page such as `python -m http.server`:

- `GET {base}/api/posts?filter=all|movie|series|latest|genre:Action&page=1`
  → `[{ "title": "...", "link": "...", "image": "..." }]`
- `GET {base}/api/search?q=...&page=1` → same shape
- `GET {base}/api/meta?link=...` → `{ title, image, synopsis, imdbId, type, linkList }`
- `GET {base}/api/episodes?url=...` → `[{ "title": "...", "link": "..." }]`
- `GET {base}/api/stream?link=...` → `[{ "server": "...", "link": "...", "type": "mp4", "quality": "1080" }]`

Direct video links (`.mp4`, `.mkv`, `.webm`, `.m3u8`, …) always play as-is,
and an HTML page with video links on it is read directly as a fallback.

## Honest limits

- There is no single provider that contains "all websites" — in Vega each
  website needs its own provider because each site's pages and APIs are
  built differently. This package adds every free library that offers a
  public API and freely licensed streams.
- Tested here live against the real Internet Archive, NASA and Wikimedia
  Commons APIs (catalog, search, metadata, playable stream, range
  request), and the local provider against the bundled server. Not yet
  tested inside your Vega app — if the app shows an error, send a
  screenshot and it can be fixed exactly.
- Some Internet Archive items have no playable file; those show in lists
  but return no stream. Commons search can occasionally be busy and
  return nothing for a minute.
