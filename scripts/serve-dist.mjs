#!/usr/bin/env node
/* Serves the static build in dist/ for the e2e tests and the a11y gate.
   Usage: node scripts/serve-dist.mjs [port]   (default 4322)
   No dependencies: Node's own http server handles parallel test browsers reliably. */
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PORT = Number(process.argv[2] ?? 4322);
const ROOT = join(process.cwd(), 'dist');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

async function fileFor(urlPath) {
  const path = normalize(join(ROOT, decodeURIComponent(urlPath)));
  if (!path.startsWith(ROOT)) return null; // no escaping dist/
  const info = await stat(path).catch(() => null);
  if (info?.isFile()) return { path };
  if (info?.isDirectory()) {
    // Like a static host: /about redirects to /about/, which serves /about/index.html.
    if (!urlPath.endsWith('/')) return { redirect: `${urlPath}/` };
    const index = join(path, 'index.html');
    return (await stat(index).catch(() => null)) ? { path: index } : null;
  }
  return null;
}

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url ?? '/', 'http://localhost');
  const found = await fileFor(pathname);
  if (found?.redirect) {
    res.writeHead(301, { Location: found.redirect + search }).end();
  } else if (found?.path) {
    res.writeHead(200, { 'Content-Type': TYPES[extname(found.path)] ?? 'application/octet-stream' });
    createReadStream(found.path).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    createReadStream(join(ROOT, '404.html'))
      .on('error', () => res.end('Not found'))
      .pipe(res);
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Serving dist/ at http://127.0.0.1:${PORT}`));
