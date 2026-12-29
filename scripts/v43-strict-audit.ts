import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { TOPIC_MATRIX_24 } from '../src/lib/topic-registry';
import type { BrandRecord, ClientEntity, CompatibilityRule, VersionRelease } from '../src/lib/schemas';

const DIST_DIR = path.resolve(process.env.AUDIT_DIST_DIR || 'dist-preview');
const DATA_DIR = path.resolve('src/data/public');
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

function getHierarchyLevel(route: string): string {
  if (route === '/') return 'L0_HOME';
  if (route === '/404.html') return 'L1_SYSTEM';
  const segs = route.replace(/^\/|\/$/g, '').split('/');
  if (segs.length === 1) return 'L1';
  if (segs.length === 2) return 'L2';
  if (segs.length === 3) return 'L3';
  return 'L4+';
}

function getDepthFloor(route: string): { tier: string; minHan: number } {
  if (route === '/research/client-compatibility/') return { tier: 'S++', minHan: 10000 };
  const topic = TOPIC_MATRIX_24.find((t) => t.canonicalPath === route);
  if (topic) {
    if (topic.depth === 'S+') return { tier: 'S+', minHan: 4000 };
    if (topic.depth === 'S') return { tier: 'S', minHan: 2500 };
    if (topic.depth === 'A') return { tier: 'A', minHan: 2200 };
    if (route === '/pricing/') return { tier: 'T', minHan: 900 };
    if (route === '/versions/') return { tier: 'T', minHan: 650 };
    return { tier: topic.depth, minHan: 0 }; // pure interactive tool/log hubs
  }
  if (route.startsWith('/articles/') && route !== '/articles/') return { tier: 'S', minHan: 1800 };
  if (['/articles/', '/research/', '/brands/', '/clients/'].includes(route)) return { tier: 'A', minHan: 900 };
  if (route.startsWith('/clients/')) return { tier: 'A', minHan: 120 };
  if (route.startsWith('/brands/')) return { tier: route === '/brands/guangsuyun/' ? 'S' : 'B', minHan: 100 };
  if (route.startsWith('/tools/') || route === '/' || route === '/search/' || route === '/404.html') return { tier: 'T', minHan: 0 };
  return { tier: 'C', minHan: 80 };
}

function build5Grams(hanOnly: string): Set<string> {
  const s = new Set<string>();
  for (let i = 0; i <= hanOnly.length - 5; i++) {
    s.add(hanOnly.slice(i, i + 5));
  }
  return s;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('[audit:v43] Missing dist dir. Run npm run build:preview first.');
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const files = walkHtml(DIST_DIR).sort();
  const validRoutes = new Set(files.map(toRoute));

  const titleMap = new Map<string, string[]>();
  const descMap = new Map<string, string[]>();
  const paraRoutes = new Map<string, Set<string>>();
  const routeShingles = new Map<string, Set<string>>();
  const outbound = new Map<string, Set<string>>();
  const inbound = new Map<string, Set<string>>();
  const pillarInbound = new Set<string>();
  const pillarOutbound = new Set<string>();

  for (const r of validRoutes) {
    outbound.set(r, new Set());
    inbound.set(r, new Set());
  }

  const titlesOver65: Array<{ route: string; len: number; title: string }> = [];
  const constantTableColumns: Array<{ route: string; tableIdx: number; colIdx: number; header: string; value: string; rows: number }> = [];
  const depthFailures: Array<{ route: string; tier: string; actualHan: number; minHan: number }> = [];
  const pageAuditMeta: Array<{
    route: string;
    level: string;
    tier: string;
    uniqueHan: number;
    minHan: number;
    titleLen: number;
    descLen: number;
    h1Count: number;
    canonical: string;
    robots: string;
  }> = [];
  const depthManifestRows: string[][] = [];
  const contentPlanRows: string[][] = [];
  const contentStatusRows: string[][] = [];
  const answerRegistry: Array<Record<string, unknown>> = [];
  let ansCounter = 1;

  for (const f of files) {
    const route = toRoute(f);
    const html = fs.readFileSync(f, 'utf-8');
    const $ = cheerio.load(html);

    const title = $('title').text().trim();
    const desc = $('meta[name="description"]').attr('content')?.trim() || '';
    const canonical = $('link[rel="canonical"]').attr('href')?.trim() || '';
    const robots = $('meta[name="robots"]').attr('content')?.trim() || '';
    const h1Count = $('h1').length;
    const h1Text = $('h1').first().text().trim();

    if (title.length > 65) titlesOver65.push({ route, len: title.length, title });
    titleMap.set(title, [...(titleMap.get(title) || []), route]);
    descMap.set(desc, [...(descMap.get(desc) || []), route]);

    // Link graph collection
    $('a[href]').each((_, el) => {
      const target = normalizeInternalHref(($(el).attr('href') || '').trim());
      if (!target || !validRoutes.has(target)) return;
      outbound.get(route)!.add(target);
      inbound.get(target)!.add(route);
      if (target === '/research/client-compatibility/' && route !== target) pillarInbound.add(route);
      if (route === '/research/client-compatibility/' && target !== route) pillarOutbound.add(target);
    });

    // Constant table column detection (tables inside <main> with >= 8 tbody rows)
    $('main table').each((tIdx, tbl) => {
      const headers: string[] = [];
      $(tbl)
        .find('thead th')
        .each((_, th) => {
          headers.push($(th).text().replace(/\s+/g, ' ').trim());
        });
      const trs = $(tbl).find('tbody tr');
      if (trs.length < 8) return;
      const colSets: Array<Set<string>> = [];
      trs.each((_, tr) => {
        $(tr)
          .find('td')
          .each((cIdx, td) => {
            if (!colSets[cIdx]) colSets[cIdx] = new Set();
            colSets[cIdx].add($(td).text().replace(/\s+/g, ' ').trim());
          });
      });
      colSets.forEach((set, cIdx) => {
        if (set.size === 1) {
          const val = Array.from(set)[0];
          if (val) {
            constantTableColumns.push({
              route,
              tableIdx: tIdx + 1,
              colIdx: cIdx + 1,
              header: headers[cIdx] || `col_${cIdx + 1}`,
              value: val,
              rows: trs.length,
            });
          }
        }
      });
    });

    // Clean body extraction (identical filter to content-count.ts)
    const root = $('main#main-content').length ? $('main#main-content').clone() : $('body').clone();
    root
      .find(
        'header, nav, footer, aside, script, style, noscript, table, pre, code, figure, .toc-sidebar, .breadcrumbs, .page-meta-row, .warning-box, [hidden], .sr-only, [data-pagefind-ignore]'
      )
      .remove();

    const seenLocalPara = new Set<string>();
    let uniqueHan = 0;
    const allHanChunks: string[] = [];

    root.find('p, li').each((_, el) => {
      const txt = $(el).text().replace(/\s+/g, ' ').trim();
      if (!txt) return;
      const hanMatches = txt.match(/\p{Script=Han}/gu) || [];
      const hanCount = hanMatches.length;
      if (hanCount === 0) return;

      const norm = txt.toLowerCase();
      if (!seenLocalPara.has(norm)) {
        seenLocalPara.add(norm);
        uniqueHan += hanCount;
        allHanChunks.push(hanMatches.join(''));
      }

      if (route !== '/404.html' && hanCount >= 12) {
        const set = paraRoutes.get(norm) || new Set<string>();
        set.add(route);
        paraRoutes.set(norm, set);
      }
    });

    if (route !== '/404.html' && route !== '/search/') {
      const joinedHan = allHanChunks.join('');
      const shingles = build5Grams(joinedHan);
      if (shingles.size >= 20) {
        routeShingles.set(route, shingles);
      }
    }

    const { tier, minHan } = getDepthFloor(route);
    if (uniqueHan < minHan) {
      depthFailures.push({ route, tier, actualHan: uniqueHan, minHan });
    }

    // Extract AEO answers (answer-first boxes + FAQ questions)
    const answerBox = $('.answer-first-box').first().text().replace(/\s+/g, ' ').trim();
    if (answerBox) {
      answerRegistry.push({
        answerId: `ANS-${String(ansCounter++).padStart(4, '0')}`,
        rawQuestion: h1Text,
        intent: 'direct_answer_summary',
        primaryUrl: `https://banbencha.com${route}`,
        sectionAnchor: '#main-content',
        shortAnswer: answerBox.slice(0, 320),
        entities: [route.replace(/^\/|\/$/g, '') || 'home'],
        units: 'version/CNY/USD/GB',
        evidenceId: 'EV-SITE-DB-20261227',
        scope: '依据 2026-12-27 项目方核实快照与 2026-12-29 官方仓库观察',
        exceptions: '不含本站独立网络测速；未知字段标记待核验',
        verifiedAt: '2026-12-29',
        invalidationCondition: '上游客户端发布破坏性大版本或商家调整套餐价格与条款',
        reviewStatus: 'NEEDS_HUMAN_REVIEW',
      });
    }
    $('h3[data-faq-question="true"]').each((idx, el) => {
      const q = $(el).text().replace(/\s+/g, ' ').trim();
      const a = $(el).next('p').text().replace(/\s+/g, ' ').trim();
      if (!q || !a) return;
      answerRegistry.push({
        answerId: `ANS-${String(ansCounter++).padStart(4, '0')}`,
        rawQuestion: q,
        intent: 'faq_aeo_answer',
        primaryUrl: `https://banbencha.com${route}`,
        sectionAnchor: `#faq-${idx + 1}`,
        shortAnswer: a.slice(0, 320),
        entities: [route.replace(/^\/|\/$/g, '') || 'home'],
        units: 'categorical/numeric',
        evidenceId: 'EV-FAQ-VERBATIM-SYNC',
        scope: `${h1Text} 适用范围`,
        exceptions: '须结合实时官方 Release 或品牌官网最新页面复核',
        verifiedAt: '2026-12-29',
        invalidationCondition: '规则变更或软件架构淘汰',
        reviewStatus: 'NEEDS_HUMAN_REVIEW',
      });
    });

    const level = getHierarchyLevel(route);
    const topic = TOPIC_MATRIX_24.find((t) => t.canonicalPath === route);
    pageAuditMeta.push({
      route,
      level,
      tier,
      uniqueHan,
      minHan,
      titleLen: title.length,
      descLen: desc.length,
      h1Count,
      canonical,
      robots,
    });

    depthManifestRows.push([
      topic?.topicId || (route === '/research/client-compatibility/' ? 'PILLAR-01' : route),
      route,
      level,
      tier,
      String(minHan),
      String(uniqueHan),
      uniqueHan >= minHan ? 'MEETS_FLOOR' : 'BELOW_FLOOR',
    ]);

    contentPlanRows.push([
      route,
      level,
      tier,
      topic?.priority || (route === '/' || route === '/research/client-compatibility/' ? 'P0' : 'P1'),
      uniqueHan >= minHan ? 'COMPLETED_IN_CURRENT_BATCH' : 'NEEDS_DEEPENING',
      '2026-12-29',
    ]);

    contentStatusRows.push([
      route,
      level,
      tier,
      String(uniqueHan),
      'NEEDS_HUMAN_REVIEW',
      'TECH_VERIFIED',
      'PRIVATE_PREVIEW_ONLY',
    ]);
  }

  // Duplicate titles & descriptions
  const duplicateTitles = Array.from(titleMap.entries()).filter(([, rs]) => rs.length > 1);
  const duplicateDescs = Array.from(descMap.entries()).filter(([, rs]) => rs.length > 1);

  // Cross-page duplicate paragraphs (>= 12 Han)
  const crossPageDups = Array.from(paraRoutes.entries())
    .filter(([, rs]) => rs.size >= 2)
    .map(([text, rs]) => ({ routes: Array.from(rs).sort(), count: rs.size, snippet: text.slice(0, 70) }))
    .sort((a, b) => b.count - a.count);

  // Pairwise Chinese 5-gram Jaccard across all pages
  const shingleRoutes = Array.from(routeShingles.keys()).sort();
  const jaccardGe080: Array<{ a: string; b: string; jaccard: number }> = [];
  let maxJaccard = 0;
  let maxJaccardPair: { a: string; b: string } | null = null;

  for (let i = 0; i < shingleRoutes.length; i++) {
    const rA = shingleRoutes[i];
    const sA = routeShingles.get(rA)!;
    for (let j = i + 1; j < shingleRoutes.length; j++) {
      const rB = shingleRoutes[j];
      const sB = routeShingles.get(rB)!;
      // Fast upper-bound prune: |min| / |max| < 0.80 cannot reach 0.80
      const minSz = Math.min(sA.size, sB.size);
      const maxSz = Math.max(sA.size, sB.size);
      const upperBound = minSz / maxSz;
      if (upperBound < maxJaccard && upperBound < 0.8) continue;
      let inter = 0;
      const [small, big] = sA.size <= sB.size ? [sA, sB] : [sB, sA];
      for (const g of small) {
        if (big.has(g)) inter++;
      }
      const union = sA.size + sB.size - inter;
      const jacc = union > 0 ? inter / union : 0;
      if (jacc > maxJaccard) {
        maxJaccard = jacc;
        maxJaccardPair = { a: rA, b: rB };
      }
      if (jacc >= 0.8) {
        jaccardGe080.push({ a: rA, b: rB, jaccard: Number(jacc.toFixed(4)) });
      }
    }
  }

  // BFS shortest click depth from homepage '/'
  const depthFromHome = new Map<string, number>();
  const queue: string[] = ['/'];
  depthFromHome.set('/', 0);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const d = depthFromHome.get(cur)!;
    for (const next of outbound.get(cur) || []) {
      if (!depthFromHome.has(next)) {
        depthFromHome.set(next, d + 1);
        queue.push(next);
      }
    }
  }
  const unreachable = Array.from(validRoutes).filter((r) => r !== '/404.html' && !depthFromHome.has(r));

  // Verify core nav + all 24 planned topics click depth <= 1 from homepage
  const coreNavRoutes = [
    '/tools/compatibility/', '/versions/', '/kernels/', '/clients/', '/brands/', '/pricing/', '/compare/', '/research/', '/tools/', '/articles/',
    ...TOPIC_MATRIX_24.map((t) => t.canonicalPath),
  ];
  const coreNavTooDeep = Array.from(new Set(coreNavRoutes)).filter((r) => (depthFromHome.get(r) ?? 99) > 1);

  // Build final PAGE-AUDIT rows AFTER full link graph is populated (accurate inDegree / outDegree!)
  const pageAuditRows = pageAuditMeta.map((m) => [
    m.route,
    m.level,
    m.tier,
    String(m.uniqueHan),
    String(m.minHan),
    m.uniqueHan >= m.minHan ? 'PASS' : 'FAIL',
    String(m.titleLen),
    String(m.descLen),
    String(m.h1Count),
    m.canonical,
    m.robots,
    String(inbound.get(m.route)?.size ?? 0),
    String(outbound.get(m.route)?.size ?? 0),
  ]);

  // Pillar link report (verify all 24 topics + key hubs connect to or from pillar)
  const pillarMatrix = TOPIC_MATRIX_24.map((t) => ({
    topicId: t.topicId,
    name: t.name,
    route: t.canonicalPath,
    linksToPillar: pillarInbound.has(t.canonicalPath),
    linkedFromPillar: pillarOutbound.has(t.canonicalPath),
    shortestClicksFromHome: depthFromHome.get(t.canonicalPath) ?? -1,
  }));

  // Internal link opportunities (strictly separated from live links!)
  const linkOppRows: string[][] = [];
  for (const row of pillarMatrix) {
    if (!row.linksToPillar) {
      linkOppRows.push([row.route, '/research/client-compatibility/', 'TOPIC_TO_PILLAR_RETURN', 'P2', '可选在专题延伸阅读增加万字研究支柱回链', 'OPPORTUNITY_NOT_YET_ADDED']);
    }
    if (!row.linkedFromPillar) {
      linkOppRows.push(['/research/client-compatibility/', row.route, 'PILLAR_TO_TOPIC_SPOKE', 'P2', '可选在万字研究支柱对应章节增加专题深链', 'OPPORTUNITY_NOT_YET_ADDED']);
    }
  }

  const brands = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'brands.json'), 'utf-8')) as BrandRecord[];
  const clients = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'clients.json'), 'utf-8')) as ClientEntity[];
  const rules = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'compatibility-rules.json'), 'utf-8')) as CompatibilityRule[];
  const releases = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'version-releases.json'), 'utf-8')) as VersionRelease[];
  const missingClientBrandIds = brands.filter((b) => !b.clientSectionPresent).map((b) => b.brandId);

  // Content gap CSV
  const gapRows: string[][] = [
    ['GAP-001', 'NETWORK_BENCHMARK', '79家品牌本站独立延迟/解锁/丢包实测', 'BLOCKED', '缺少跨运营商授权测试账号与测试环境，维持未测试状态'],
    [
      'GAP-002',
      'BRAND_CLIENT_DOCS',
      `${missingClientBrandIds.length}家品牌缺少原始独立客户端说明章节（${missingClientBrandIds.join('/')}）`,
      'BLOCKED',
      '待项目方补齐对应品牌客户端说明章节后更新',
    ],
    ['GAP-003', 'WEBMASTER_METRICS', 'GSC / Bing Webmaster 真实曝光、点击与自然排名导出', 'NOT_RUN', '正式站点未公开上线且未获站长平台只读授权'],
    ['GAP-004', 'SERP_MARKET_SNAPSHOT', '分市场（中国大陆/港台新美日马）实时 SERP Top10 排名快照', 'BLOCKED', '未经授权不得抓取搜索引擎，待人工或合法接口快照导入'],
    ['GAP-005', 'CROSS_SITE_BODY_AUDIT', '历史关联站点正文跨站相似度核对', 'NOT_RUN', '依据授权边界禁止读取其他历史工程正文'],
  ];

  // Reverse dependency change impact map

  const changeImpact = {
    generatedAt: '2026-12-29',
    triggers: {
      brandPlanPriceUpdate: {
        entityCount: brands.length,
        impactedGlobalRoutes: ['/recommend/', '/pricing/', '/monthly/', '/annual/', '/backup/', '/compare/', '/brands/', '/tools/cost/'],
        impactedDetailPattern: '/brands/<slug>/',
        requiredVerification: ['npm run data:import', 'npm run data:validate', 'npm run release:check'],
      },
      clientOrKernelVersionRelease: {
        clientCount: clients.length,
        releaseCount: releases.length,
        ruleCount: rules.length,
        impactedGlobalRoutes: ['/', '/versions/', '/changelog/', '/kernels/', '/clients/', '/tools/compatibility/', '/tools/version-diff/', '/research/', '/research/client-compatibility/'],
        impactedDetailPattern: '/clients/<slug>/ & /platform/<os>/',
        requiredVerification: ['npm run compatibility:validate', 'npm run versions:diff', 'npm run research:recalculate', 'npm run release:check'],
      },
      promoPolicyOrApprovalChange: {
        impactedGlobalRoutes: ['/', '/recommend/', '/brands/guangsuyun/', '/disclosure/'],
        requiredVerification: ['PROMO_ENABLED=false npm run build:preview', 'npm run privacy:audit', 'npm run test'],
      },
    },
  };

  // Write all Chapter 26 exact files
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PAGE-AUDIT.csv'),
    [
      'route,hierarchyLevel,depthTier,uniqueBodyHan,minHanFloor,depthStatus,titleLen,descLen,h1Count,canonical,robots,inDegree,outDegree',
      ...pageAuditRows.map((r) => r.map(csvEsc).join(',')),
    ].join('\n')
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PAGE-DEPTH-MANIFEST.csv'),
    [
      'pageOrTopicId,route,hierarchyLevel,depthTier,minHanFloor,actualUniqueBodyHan,status',
      ...depthManifestRows.map((r) => r.map(csvEsc).join(',')),
    ].join('\n')
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'CONTENT-PLAN.csv'),
    ['route,hierarchyLevel,depthTier,priority,planStatus,updatedAt', ...contentPlanRows.map((r) => r.map(csvEsc).join(','))].join('\n')
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'CONTENT-STATUS.csv'),
    ['route,hierarchyLevel,depthTier,uniqueBodyHan,humanReviewStatus,techAuditStatus,releaseScope', ...contentStatusRows.map((r) => r.map(csvEsc).join(','))].join('\n')
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'CONTENT-GAP-REPORT.csv'),
    ['gapId,category,description,status,resolutionPath', ...gapRows.map((r) => r.map(csvEsc).join(','))].join('\n')
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PILLAR-LINK-REPORT.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        pillarRoute: '/research/client-compatibility/',
        inboundUniquePagesCount: pillarInbound.size,
        outboundUniquePagesCount: pillarOutbound.size,
        shortestClicksFromHome: depthFromHome.get('/research/client-compatibility/') ?? -1,
        topics24Coverage: pillarMatrix,
      },
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PILLAR-LINK-REPORT.csv'),
    [
      'topicId,name,route,linksToPillar,linkedFromPillar,shortestClicksFromHome',
      ...pillarMatrix.map((m) => [m.topicId, m.name, m.route, String(m.linksToPillar), String(m.linkedFromPillar), String(m.shortestClicksFromHome)].map(csvEsc).join(',')),
    ].join('\n')
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'INTERNAL-LINK-OPPORTUNITIES.csv'),
    ['fromRoute,toRoute,relation,priority,reason,status', ...linkOppRows.map((r) => r.map(csvEsc).join(','))].join('\n')
  );

  fs.writeFileSync(path.join(REPORTS_DIR, 'ANSWER-REGISTRY.json'), JSON.stringify({ generatedAt: '2026-12-29', totalAnswers: answerRegistry.length, items: answerRegistry }, null, 2));

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'RESEARCH-MANIFEST.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        studies: [
          {
            studyId: 'STUDY-001',
            title: '机场客户端版本与兼容性完整指南（16章 S++ 独立支柱）',
            canonicalUrl: 'https://banbencha.com/research/client-compatibility/',
            evidenceLevel: 'C',
            recalculateCommand: 'npm run research:recalculate',
            status: 'PASS_TECH_NEEDS_HUMAN_REVIEW',
          },
          {
            studyId: 'STUDY-002',
            title: '28款代理客户端与79家品牌档案证据覆盖率研究',
            canonicalUrl: 'https://banbencha.com/research/',
            evidenceLevel: 'C',
            recalculateCommand: 'npm run research:recalculate',
            dataFile: 'src/data/public/evidence-coverage.json',
            status: 'PASS_TECH_NEEDS_HUMAN_REVIEW',
          },
          {
            studyId: 'STUDY-003',
            title: '自有授权网络实测与节点连通性实验',
            canonicalUrl: 'https://banbencha.com/reviews/',
            evidenceLevel: 'NOT_RUN',
            status: 'NOT_RUN',
            reason: '缺少自有跨运营商授权测试账号与测试环境，严禁虚构',
          },
        ],
      },
      null,
      2
    )
  );

  fs.writeFileSync(path.join(REPORTS_DIR, 'CHANGE-IMPACT.json'), JSON.stringify(changeImpact, null, 2));

  const rollbackSrc = path.join(REPORTS_DIR, 'ROLLBACK-GUIDE.md');
  if (fs.existsSync(rollbackSrc)) {
    fs.writeFileSync(path.join(REPORTS_DIR, 'ROLLBACK.md'), fs.readFileSync(rollbackSrc, 'utf-8'));
  }

  const summary = {
    generatedAt: '2026-12-29',
    totalPagesScanned: files.length,
    titlesOver65Count: titlesOver65.length,
    duplicateTitleCount: duplicateTitles.length,
    duplicateDescriptionCount: duplicateDescs.length,
    crossPageDuplicateParagraphCount: crossPageDups.length,
    chinese5GramJaccardGe080Count: jaccardGe080.length,
    maxChinese5GramJaccard: Number(maxJaccard.toFixed(4)),
    maxChinese5GramJaccardPair: maxJaccardPair,
    constantTableColumnCount: constantTableColumns.length,
    depthFloorFailureCount: depthFailures.length,
    unreachablePageCount: unreachable.length,
    coreNavClickDepthOver1Count: coreNavTooDeep.length,
    pillarInboundPages: pillarInbound.size,
    pillarOutboundPages: pillarOutbound.size,
    answerRegistryCount: answerRegistry.length,
    details: {
      titlesOver65,
      duplicateTitles,
      duplicateDescs,
      crossPageDups: crossPageDups.slice(0, 30),
      jaccardGe080: jaccardGe080.slice(0, 30),
      constantTableColumns,
      depthFailures,
      unreachable,
      coreNavTooDeep,
    },
  };
  fs.writeFileSync(path.join(REPORTS_DIR, 'V43-STRICT-AUDIT.json'), JSON.stringify(summary, null, 2));

  const totalErrors =
    titlesOver65.length +
    duplicateTitles.length +
    duplicateDescs.length +
    crossPageDups.length +
    jaccardGe080.length +
    constantTableColumns.length +
    depthFailures.length +
    unreachable.length +
    coreNavTooDeep.length;

  console.log(
    `[audit:v43] ${totalErrors === 0 ? 'PASS' : 'FAIL'}: pages=${files.length}, titles>65=${titlesOver65.length}, dupTitle=${duplicateTitles.length}, dupDesc=${duplicateDescs.length}, crossPageDupPara=${crossPageDups.length}, jaccard>=0.80=${jaccardGe080.length} (max=${summary.maxChinese5GramJaccard}), constTableCols=${constantTableColumns.length}, depthFails=${depthFailures.length}, unreachable=${unreachable.length}, coreNav>1=${coreNavTooDeep.length}, answers=${answerRegistry.length}`
  );

  if (totalErrors > 0) {
    if (crossPageDups.length) {
      console.error('  Cross-page duplicate paragraphs (top 15):');
      crossPageDups.slice(0, 15).forEach((d) => console.error(`    [${d.count} pages] ${d.routes.slice(0, 4).join(', ')} :: "${d.snippet}"`));
    }
    if (jaccardGe080.length) {
      console.error('  Jaccard >= 0.80 pairs (top 15):');
      jaccardGe080.slice(0, 15).forEach((p) => console.error(`    ${p.jaccard} :: ${p.a} <-> ${p.b}`));
    }
    if (constantTableColumns.length) {
      console.error('  Constant table columns:');
      constantTableColumns.forEach((c) => console.error(`    ${c.route} tbl#${c.tableIdx} col#${c.colIdx} (${c.header}) = "${c.value}" (${c.rows} rows)`));
    }
    if (depthFailures.length) {
      console.error('  Depth floor failures:');
      depthFailures.forEach((d) => console.error(`    ${d.route} [${d.tier}] actual=${d.actualHan} < min=${d.minHan}`));
    }
    if (titlesOver65.length) {
      console.error('  Titles > 65 chars:');
      titlesOver65.forEach((t) => console.error(`    ${t.route} (${t.len}): ${t.title}`));
    }
    if (unreachable.length) {
      console.error(`  Unreachable routes: ${unreachable.join(', ')}`);
    }
    process.exit(1);
  }
}

main();
