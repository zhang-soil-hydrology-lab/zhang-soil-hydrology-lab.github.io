// Minimal static file server for the built site (no dependencies).
// Usage: node scripts/serve.mjs [dir=_build/html] [port=8123]
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const dir = process.argv[2] || '_build/html';
const port = Number(process.argv[3] || 8123);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.xsl': 'application/xml' };

createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const root = normalize(dir);
  const base = normalize(join(root, p));
  if (!base.startsWith(root)) { res.writeHead(403).end(); return; }
  const cands = [base, join(base, 'index.html'), `${base}.html`];
  const file = cands.find((c) => existsSync(c) && statSync(c).isFile());
  if (!file) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(readFileSync(file));
}).listen(port, () => console.log(`Serving ${dir} at http://localhost:${port}/  (Ctrl+C to stop)`));
