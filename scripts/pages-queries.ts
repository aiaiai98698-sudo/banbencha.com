import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { TOPIC_MATRIX_24 } from '../src/lib/topic-registry';

const DIST_DIR = path.resolve(process.env.AUDIT_DIST_DIR || 'dist-preview');
const REPORTS_DIR = path.resolve('reports');

function csvEsc(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function walkHtml(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'pagefind' || e.name === 'assets') continue;
      out.push(...walkHtml(full));
    } else if (e.name.endsWith('.html')) {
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

function parseCsvLine(line: string): string[] {
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cols.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur);
  return cols;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('[pages:queries] Missing dist dir. Run npm run build:preview first.');
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const files = walkHtml(DIST_DIR).sort();

  // Group real authorized keywords by primaryUrl if private/reports/KEYWORD-MASTER.csv exists (gracefully works without external keyword CSV)
  const kwByRoute = new Map<string, Array<{ raw: string; intent: string; evidenceLevel: string; priority: string }>>();
  const kwCsvPath = path.resolve('private/reports/KEYWORD-MASTER.csv');
  let kwFileLoaded = false;

  if (fs.existsSync(kwCsvPath)) {
    kwFileLoaded = true;
    const lines = fs.readFileSync(kwCsvPath, 'utf-8').trim().split('\n');
    if (lines.length > 1) {
      const header = parseCsvLine(lines[0]);
      const idxRaw = header.indexOf('rawKeyword');
      const idxUrl = header.indexOf('primaryUrl');
      const idxIntent = header.indexOf('intent');
      const idxEv = header.indexOf('evidenceLevel');
      const idxPri = header.indexOf('priority');
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const raw = cols[idxRaw] || '';
        const url = (cols[idxUrl] || '').replace('https://banbencha.com', '') || '/';
        if (!raw) continue;
        const arr = kwByRoute.get(url) || [];
        arr.push({
          raw,
          intent: cols[idxIntent] || 'informational',
          evidenceLevel: cols[idxEv] || 'C',
          priority: cols[idxPri] || 'P2',
        });
        kwByRoute.set(url, arr);
      }
    }
  }

  const queryRows: string[][] = [];
  const oppRows: string[][] = [];

  for (const f of files) {
    const route = toRoute(f);
    if (route === '/404.html') continue;
    const html = fs.readFileSync(f, 'utf-8');
    const $ = cheerio.load(html);
    const title = $('title').text().trim();
    const h1 = $('h1').first().text().trim();
    const kws = kwByRoute.get(route) || [];
    const topic = TOPIC_MATRIX_24.find((t) => t.canonicalPath === route);
    const sampleQueries = kws.slice(0, 6).map((k) => k.raw).join(' | ') || topic?.primaryKeyword || h1;

    queryRows.push([
      route,
      `https://banbencha.com${route}`,
      title,
      h1,
      String(kws.length),
      sampleQueries,
      kws[0]?.evidenceLevel || 'C',
      'null', // real GSC/Bing impressions unknown
      'null', // real clicks unknown
      'null', // real position unknown
      'NO_WEBMASTER_EXPORT_YET',
    ]);

    if (route === '/research/client-compatibility/' || topic || route.startsWith('/tools/') || route.startsWith('/articles/')) {
      const oppType =
        route === '/research/client-compatibility/'
          ? 'P0_PILLAR_RETENTION_AND_LINK_HUB'
          : route.startsWith('/tools/')
            ? 'P0_INTERACTIVE_TOOL_ENTRY'
            : topic?.priority === 'P0'
              ? 'P0_CORE_TOPIC_HUB'
              : 'P1_HIGH_INTENT_DEEP_CONTENT';
      oppRows.push([
        route,
        topic?.topicId || (route === '/research/client-compatibility/' ? 'PILLAR-01' : 'HUB'),
        oppType,
        String(kws.length),
        kws.slice(0, 3).map((k) => k.raw).join(' | ') || h1,
        '待接入获授权 GSC/Bing 真实查询导出后按高曝光低点击与第8-30位冲刺复排',
        'OBSERVATION_PENDING',
      ]);
    }
  }

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PAGE-QUERIES.csv'),
    [
      'route,canonicalUrl,title,h1,mappedKeywordCount,representativeQueries,evidenceLevel,impressions,clicks,position,webmasterDataStatus',
      ...queryRows.map((r) => r.map(csvEsc).join(',')),
    ].join('\n')
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PAGE-OPPORTUNITIES.csv'),
    [
      'route,topicId,opportunityType,mappedKeywordCount,targetQueries,recommendedAction,dataStatus',
      ...oppRows.map((r) => r.map(csvEsc).join(',')),
    ].join('\n')
  );

  console.log(
    `[pages:queries] PASS: mapped ${queryRows.length} routes (keywordMasterLoaded=${kwFileLoaded}), opportunities=${oppRows.length}, webmasterMetrics=null (honest).`
  );
}

main();
