// Dystopiq web server: static files with range requests, gzip, caching and SEO extras.
// No dependencies. Run anywhere with Node.js >= 18: `node server.js`.
import { createServer } from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = resolve(import.meta.dirname, 'web');
const PORT = Number(process.env.PORT) || 3000;
// Optional: your public URL, e.g. https://dystopiq.xyz. Otherwise taken from each request.
const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};
const COMPRESS = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.txt', '.xml']);
const gzCache = new Map();

const security = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function origin(req) {
  if (SITE_URL) return SITE_URL;
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

// Social cards need absolute image URLs; add canonical and og:url too.
async function indexHtml(req) {
  const o = origin(req);
  let html = await readFile(join(ROOT, 'index.html'), 'utf8');
  html = html
    .replaceAll('content="assets/brand/og.jpg"', `content="${o}/assets/brand/og.jpg"`)
    .replace('"logo":"assets/brand/icon-512.png"', `"logo":"${o}/assets/brand/icon-512.png","url":"${o}/"`)
    .replace(
      '<meta property="og:type" content="website">',
      `<meta property="og:type" content="website">\n<meta property="og:url" content="${o}/">\n<link rel="canonical" href="${o}/">`,
    );
  return html;
}

function send(req, res, status, type, body, extra = {}) {
  const headers = { 'Content-Type': type, ...security, ...extra };
  if (/gzip/.test(req.headers['accept-encoding'] || '') && body.length > 1024) {
    body = gzipSync(body);
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
  }
  headers['Content-Length'] = body.length;
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    let path = decodeURIComponent(url.pathname);

    if (path === '/robots.txt') {
      return send(req, res, 200, TYPES['.txt'], Buffer.from(`User-agent: *\nAllow: /\nSitemap: ${origin(req)}/sitemap.xml\n`));
    }
    if (path === '/sitemap.xml') {
      const today = new Date().toISOString().slice(0, 10);
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin(req)}/</loc><lastmod>${today}</lastmod><priority>1.0</priority></url></urlset>\n`;
      return send(req, res, 200, TYPES['.xml'], Buffer.from(xml));
    }
    if (path === '/healthz') return send(req, res, 200, TYPES['.txt'], Buffer.from('ok'));
    if (path === '/' || path === '/index.html') {
      return send(req, res, 200, TYPES['.html'], Buffer.from(await indexHtml(req)), { 'Cache-Control': 'no-cache' });
    }

    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) return send(req, res, 403, TYPES['.txt'], Buffer.from('Forbidden'));
    let info;
    try {
      info = await stat(file);
    } catch {
      info = null;
    }
    if (!info || !info.isFile()) {
      // unknown paths fall back to the app (routes live in the #hash)
      return send(req, res, 404, TYPES['.html'], Buffer.from(await indexHtml(req)), { 'Cache-Control': 'no-cache' });
    }

    const ext = extname(file).toLowerCase();
    const type = TYPES[ext] || 'application/octet-stream';
    const cache = { 'Cache-Control': 'public, max-age=86400' };

    if (COMPRESS.has(ext)) {
      let body = gzCache.get(file);
      if (!body || body.mtime !== info.mtimeMs) {
        body = { raw: await readFile(file), mtime: info.mtimeMs };
        gzCache.set(file, body);
      }
      return send(req, res, 200, type, body.raw, cache);
    }

    // binary files, with range support so videos can seek
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      const start = range[1] ? Number(range[1]) : info.size - Number(range[2]);
      const end = range[1] && range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
      if (start >= info.size || start > end) {
        res.writeHead(416, { 'Content-Range': `bytes */${info.size}` });
        return res.end();
      }
      res.writeHead(206, {
        'Content-Type': type,
        'Content-Range': `bytes ${start}-${end}/${info.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        ...cache,
        ...security,
      });
      if (req.method === 'HEAD') return res.end();
      return createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size, 'Accept-Ranges': 'bytes', ...cache, ...security });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end('Server error');
  }
}).listen(PORT, '0.0.0.0', () => console.log(`Dystopiq running on http://0.0.0.0:${PORT}`));
