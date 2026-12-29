import fs from 'node:fs';
import path from 'node:path';

// Safe --dry-run by default; NEVER submits to IndexNow without explicit authorization!
const dryRun = !process.argv.includes('--live') || process.argv.includes('--dry-run');

function main() {
  const sitemapPath = path.resolve('dist/sitemap.xml');
  const previewSitemap = path.resolve('dist-preview/sitemap.xml');
  const active = fs.existsSync(sitemapPath) ? sitemapPath : previewSitemap;
  if (!fs.existsSync(active)) {
    console.log('[indexnow] No sitemap.xml found yet.');
    return;
  }
  const xml = fs.readFileSync(active, 'utf-8');
  const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
  if (dryRun) {
    console.log(`[indexnow] DRY-RUN ONLY (zero external HTTP requests): would inspect ${urls.length} canonical URLs after production authorization.`);
    return;
  }
  console.error('[indexnow] BLOCKED: Live IndexNow submission requires explicit authorization & verified production key.');
  process.exit(2);
}

main();
