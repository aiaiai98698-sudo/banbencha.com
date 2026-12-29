import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const DIST_DIR = path.resolve(process.env.AUDIT_DIST_DIR || 'dist-preview');
const REPORTS_DIR = path.resolve('reports');

function walkHtml(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'pagefind' || entry.name === 'assets') continue;
      out.push(...walkHtml(full));
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

function toRoute(filePath: string): string {
  const rel = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html') return '/404.html';
  return '/' + rel.replace(/index\.html$/, '');
}

function countUniqueBodyHan(html: string): {
  uniqueHan: number;
  rawHan: number;
  paragraphHashes: string[];
  duplicateParagraphs: number;
  unparsedAsterisks: number;
  duplicateH2s: string[];
} {
  const $ = cheerio.load(html);
  const root = $('main#main-content').length ? $('main#main-content').clone() : $('body').clone();
  // Remove non-body noise per Section 12 & seo-expansion-workflow:
  // nav, header, footer, aside/TOC, script, style, table, code, pre, figure, promo blocks, hidden text
  root
    .find('header, nav, footer, aside, script, style, noscript, table, pre, code, figure, .toc-sidebar, .breadcrumbs, .page-meta-row, .warning-box, [hidden], .sr-only, [data-pagefind-ignore]')
    .remove();

  // Check duplicate H2 on same page
  const h2Seen = new Set<string>();
  const duplicateH2s: string[] = [];
  root.find('h2').each((_, el) => {
    const t = $(el).text().trim();
    if (!t) return;
    if (h2Seen.has(t)) duplicateH2s.push(t);
    h2Seen.add(t);
  });

  // Extract deduplicated paragraphs and list items
  const seenPara = new Set<string>();
  const paragraphHashes: string[] = [];
  let duplicateParagraphs = 0;
  let uniqueHan = 0;
  let rawHan = 0;
  let unparsedAsterisks = 0;

  root.find('p, li').each((_, el) => {
    const txt = $(el).text().replace(/\s+/g, ' ').trim();
    if (!txt) return;
    const hanMatches = txt.match(/\p{Script=Han}/gu) || [];
    rawHan += hanMatches.length;
    if (/\*\*[^*]+\*\*/.test(txt)) unparsedAsterisks++;

    const norm = txt.toLowerCase();
    const h = crypto.createHash('sha1').update(norm).digest('hex').slice(0, 12);
    if (seenPara.has(h)) {
      duplicateParagraphs++;
      return;
    }
    seenPara.add(h);
    paragraphHashes.push(h);
    uniqueHan += hanMatches.length;
  });

  return { uniqueHan, rawHan, paragraphHashes, duplicateParagraphs, unparsedAsterisks, duplicateH2s };
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error(`[content:count] Build output directory not found: ${path.basename(DIST_DIR)}. Run npm run build:preview first.`);
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const files = walkHtml(DIST_DIR).sort();
  const rows: Array<{
    route: string;
    uniqueHan: number;
    rawHan: number;
    duplicateParagraphs: number;
    unparsedAsterisks: number;
    duplicateH2Count: number;
  }> = [];
  const fingerprints: Record<string, string[]> = {};

  for (const f of files) {
    const route = toRoute(f);
    const html = fs.readFileSync(f, 'utf-8');
    const stat = countUniqueBodyHan(html);
    rows.push({
      route,
      uniqueHan: stat.uniqueHan,
      rawHan: stat.rawHan,
      duplicateParagraphs: stat.duplicateParagraphs,
      unparsedAsterisks: stat.unparsedAsterisks,
      duplicateH2Count: stat.duplicateH2s.length,
    });
    fingerprints[route] = stat.paragraphHashes;
  }

  const pillar = rows.find((r) => r.route === '/research/client-compatibility/');
  const totalUnparsed = rows.reduce((s, r) => s + r.unparsedAsterisks, 0);
  const totalDupH2 = rows.reduce((s, r) => s + r.duplicateH2Count, 0);

  const csvLines = [
    'route,uniqueBodyHan,rawBodyHan,duplicateParagraphs,unparsedAsterisks,duplicateH2Count',
    ...rows.map((r) => `${r.route},${r.uniqueHan},${r.rawHan},${r.duplicateParagraphs},${r.unparsedAsterisks},${r.duplicateH2Count}`),
  ];
  fs.writeFileSync(path.join(REPORTS_DIR, 'CONTENT-QUALITY-REPORT.csv'), csvLines.join('\n'));
  fs.writeFileSync(path.join(REPORTS_DIR, 'CONTENT-FINGERPRINTS.json'), JSON.stringify(fingerprints, null, 2));

  console.log(
    `[content:count] Scanned ${rows.length} HTML pages. Pillar (/research/client-compatibility/) uniqueHan=${pillar?.uniqueHan ?? 0} (min 10000), unparsed**=${totalUnparsed}, duplicateH2=${totalDupH2}`
  );
  if (!pillar || pillar.uniqueHan < 10000) {
    console.error(`[content:count] FAIL: S++ Pillar unique Han chars (${pillar?.uniqueHan ?? 0}) < 10,000!`);
    process.exit(1);
  }
  if (totalUnparsed > 0 || totalDupH2 > 0) {
    console.error(`[content:count] FAIL: Found unparsed ** (${totalUnparsed}) or duplicate H2 (${totalDupH2}).`);
    process.exit(1);
  }
}

main();
