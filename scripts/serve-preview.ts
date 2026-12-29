import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.env.PREVIEW_DIST_DIR || 'dist-preview');
const PORT = Number(process.env.PORT || 4173);
const HOST = '127.0.0.1'; // Strictly localhost only (Section 02)!

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

export function createPreviewServer(distDir = DIST_DIR) {
  return http.createServer((req, res) => {
    const rawUrl = (req.url || '/').split('?')[0];
    let decoded = '/';
    try {
      decoded = decodeURIComponent(rawUrl);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    const safeRel = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
    let candidate = path.join(distDir, safeRel);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      candidate = path.join(candidate, 'index.html');
    } else if (!fs.existsSync(candidate) && !path.extname(candidate)) {
      const withIndex = path.join(distDir, safeRel, 'index.html');
      if (fs.existsSync(withIndex)) candidate = withIndex;
    }

    if (!candidate.startsWith(distDir) || !fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
      const notFoundPath = path.join(distDir, '404.html');
      res.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(fs.existsSync(notFoundPath) ? fs.readFileSync(notFoundPath) : '404 Not Found');
      return;
    }

    const ext = path.extname(candidate).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(candidate).pipe(res);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createPreviewServer(DIST_DIR);
  server.listen(PORT, HOST, () => {
    console.log(`[preview] Private preview listening on http://${HOST}:${PORT}/ (127.0.0.1 only, noindex enforced)`);
  });
}
