import fs from 'node:fs';
import path from 'node:path';

// Safe --dry-run by default; NEVER submits to IndexNow without explicit --live flag & INDEXNOW_KEY!
const isLive = process.argv.includes('--live') && !process.argv.includes('--dry-run');
const HOST = 'banbencha.com';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

async function main() {
  const sitemapPath = path.resolve('dist/sitemap.xml');
  const previewSitemap = path.resolve('dist-preview/sitemap.xml');
  const active = fs.existsSync(sitemapPath) ? sitemapPath : previewSitemap;
  if (!fs.existsSync(active)) {
    console.error('[indexnow] No sitemap.xml found. Run npm run build first.');
    process.exit(1);
  }

  const xml = fs.readFileSync(active, 'utf-8');
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g))
    .map((m) => m[1].trim())
    .filter((u) => u.startsWith(`https://${HOST}/`) && !u.endsWith('/404.html') && !u.includes('/search/'));

  const key = (process.env.INDEXNOW_KEY || '').trim();
  const keyLocation = key ? `https://${HOST}/${key}.txt` : `https://${HOST}/<INDEXNOW_KEY>.txt`;

  if (!isLive) {
    console.log(
      `[indexnow] DRY-RUN ONLY (zero external HTTP requests): ${urls.length} canonical URLs ready from ${path.relative(process.cwd(), active)} (keyLocation=${keyLocation}).`
    );
    return;
  }

  if (!/^[a-f0-9]{32}$/i.test(key)) {
    console.error('[indexnow] BLOCKED: Invalid or missing INDEXNOW_KEY (expected 32 hex chars).');
    process.exit(2);
  }

  // Verify live key file is reachable and exact before submitting
  const keyRes = await fetch(keyLocation);
  const keyText = (await keyRes.text()).trim();
  if (!keyRes.ok || keyText !== key) {
    console.error(`[indexnow] BLOCKED: Live key file check failed at ${keyLocation} (HTTP ${keyRes.status}). Wait for CDN deploy first.`);
    process.exit(3);
  }

  const payload = {
    host: HOST,
    key,
    keyLocation,
    urlList: urls,
  };

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  console.log(`[indexnow] LIVE SUBMISSION -> HTTP ${res.status} (${urls.length} URLs submitted to ${ENDPOINT})${body ? ` | body=${body.slice(0, 200)}` : ''}`);
  if (res.status !== 200 && res.status !== 202) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[indexnow] FATAL:', err);
  process.exit(1);
});
