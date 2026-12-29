import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const DIST_DIR = path.resolve(process.env.AUDIT_DIST_DIR || 'dist-preview');
const REPORTS_DIR = path.resolve('reports');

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

function normalizeInternalHref(href: string): string | null {
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
    return null;
  }
  if (/^https?:\/\//i.test(href)) {
    if (!href.startsWith('https://banbencha.com/')) return null;
    href = href.replace('https://banbencha.com', '');
  }
  const clean = href.split('#')[0].split('?')[0];
  if (!clean.startsWith('/')) return null;
  if (clean === '/404.html' || clean.endsWith('.xml') || clean.endsWith('.txt') || clean.endsWith('.svg')) return clean;
  return clean.endsWith('/') ? clean : `${clean}/`;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('[links:graph] Build output missing. Run npm run build:preview first.');
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const files = walkHtml(DIST_DIR).sort();
  const validRoutes = new Set(files.map(toRoute));
  const pageIds = new Map<string, Set<string>>();
  for (const f of files) {
    const r = toRoute(f);
    const $id = cheerio.load(fs.readFileSync(f, 'utf-8'));
    const ids = new Set<string>();
    $id('[id]').each((_, el) => {
      const idVal = $id(el).attr('id');
      if (idVal) ids.add(idVal);
    });
    pageIds.set(r, ids);
  }
  const edges: Array<{ from: string; to: string; anchor: string; position: string }> = [];
  const inDegree = new Map<string, number>();
  for (const r of validRoutes) inDegree.set(r, 0);

  const broken: Array<{ from: string; to: string; anchor: string }> = [];
  const brokenFragments: Array<{ from: string; to: string; hash: string; anchor: string }> = [];
  const badExternalRel: Array<{ from: string; href: string; rel: string }> = [];

  for (const f of files) {
    const from = toRoute(f);
    const html = fs.readFileSync(f, 'utf-8');
    const $ = cheerio.load(html);
    $('a[href]').each((_, el) => {
      const href = ($(el).attr('href') || '').trim();
      const anchor = $(el).text().replace(/\s+/g, ' ').trim().slice(0, 80);
      const pos = $(el).closest('header').length
        ? 'header'
        : $(el).closest('footer').length
          ? 'footer'
          : $(el).closest('aside').length
            ? 'aside'
            : 'main';

      if (/^https?:\/\//i.test(href) && !href.startsWith('https://banbencha.com')) {
        const rel = ($(el).attr('rel') || '').toLowerCase();
        if (!rel.includes('noopener')) {
          badExternalRel.push({ from, href, rel });
        }
        return;
      }

      const hashPart = href.includes('#') ? href.split('#')[1] : '';
      const target = href.startsWith('#') ? from : normalizeInternalHref(href);
      if (!target) return;
      edges.push({ from, to: target, anchor, position: pos });
      if (!validRoutes.has(target) && !fs.existsSync(path.join(DIST_DIR, target.replace(/^\//, '')))) {
        broken.push({ from, to: target, anchor });
      } else {
        if (inDegree.has(target)) {
          inDegree.set(target, (inDegree.get(target) ?? 0) + 1);
        }
        if (hashPart && pageIds.has(target)) {
          const targetIds = pageIds.get(target)!;
          if (!targetIds.has(hashPart) && !targetIds.has(decodeURIComponent(hashPart))) {
            brokenFragments.push({ from, to: target, hash: hashPart, anchor });
          }
        }
      }
    });
  }

  const orphans = Array.from(inDegree.entries())
    .filter(([r, deg]) => deg === 0 && r !== '/' && r !== '/404.html')
    .map(([r]) => r);

  const graph = {
    generatedAt: '2026-12-29',
    totalPages: validRoutes.size,
    totalInternalEdges: edges.length,
    brokenCount: broken.length,
    brokenFragmentCount: brokenFragments.length,
    orphanCount: orphans.length,
    badExternalRelCount: badExternalRel.length,
    broken,
    brokenFragments,
    orphans,
    badExternalRel,
    topTargets: Array.from(inDegree.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([route, count]) => ({ route, inDegree: count })),
  };

  fs.writeFileSync(path.join(REPORTS_DIR, 'INTERNAL-LINK-GRAPH.json'), JSON.stringify(graph, null, 2));
  console.log(
    `[links:graph] pages=${graph.totalPages}, edges=${graph.totalInternalEdges}, broken=${graph.brokenCount}, brokenFragments=${graph.brokenFragmentCount}, orphans=${graph.orphanCount}, badExtRel=${graph.badExternalRelCount}`
  );
}

main();
