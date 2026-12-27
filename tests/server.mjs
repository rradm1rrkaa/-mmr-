// Static server for local play and tests: node tests/server.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.json': 'application/json',
    '.webmanifest': 'application/json' };

/** `broken` is a set of path fragments that answer 503: this is how a missing file is simulated. */
export function serve(port = 0) {
  const broken = new Set(), sent = { bytes: 0 };
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if ([...broken].some(b => path.includes(b))) { res.writeHead(503); res.end(); return; }
    try {
      const file = normalize(join(ROOT, path.endsWith('/') ? `${path}index.html` : path));
      if (!file.startsWith(normalize(ROOT))) throw new Error('outside');
      const body = await readFile(file);
      sent.bytes += body.length;
      // The last header is what Google asks for when its sign-in is tried on localhost.
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store',
        'content-length': body.length, 'referrer-policy': 'no-referrer-when-downgrade' });
      res.end(body);
    } catch { res.writeHead(404); res.end('not found'); }
  });
  server.keepAliveTimeout = 30000;
  return new Promise(ok => server.listen(port, '127.0.0.1', () => ok({ server, broken, sent,
    url: `http://127.0.0.1:${server.address().port}/` })));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const { url } = await serve(Number(process.argv[2]) || 8080);
  console.log(`mmr.exe: ${url.replace('127.0.0.1', 'localhost')}`); // Google lets in from localhost and not from 127.0.0.1
}
