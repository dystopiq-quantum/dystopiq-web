# dystopiq-web

[![CI](https://github.com/dystopiq-quantum/dystopiq-web/actions/workflows/ci.yml/badge.svg)](https://github.com/dystopiq-quantum/dystopiq-web/actions/workflows/ci.yml)

Static website and zero-dependency Node.js server for [Dystopiq](https://github.com/dystopiq-quantum/dystopiq): landing page, role-based app interface, solutions overview, documentation, interactive proof page, and brand kit.

## Structure

```text
web/        Static HTML, CSS, JavaScript, WebGL 3D models, media, and brand assets
server.js   Zero-dependency Node.js HTTP server (gzip, HTTP range requests, caching, SEO/OG tags)
```

## Running Locally

Requires Node.js >= 18. No package installation is needed.

```bash
node server.js
```

By default the server listens on `http://0.0.0.0:3000`. Set `PORT` to change the listening port and `SITE_URL` (for example `https://dystopiq.xyz`) to override the canonical / Open Graph origin.

## Server Endpoints

- `/` — serves `web/index.html` with absolute `og:image`, `og:url`, and `canonical` tags.
- `/robots.txt` — generated dynamically from request origin or `SITE_URL`.
- `/sitemap.xml` — generated dynamically with current UTC date.
- `/healthz` — returns `200 OK` (`ok`) for uptime checks.
- `/assets/media/*.mp4`, `*.webm` — served with `Accept-Ranges: bytes` and HTTP `206 Partial Content` support for video seeking.

## Verifying Locally

```bash
PORT=3456 node server.js &
PID=$!
sleep 1
curl -fsS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3456/
curl -fsS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3456/robots.txt
curl -fsS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3456/sitemap.xml
curl -fsS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3456/healthz
curl -fsS -H "Range: bytes=0-1023" -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3456/assets/media/dive.mp4
kill $PID
```

## License

MIT
