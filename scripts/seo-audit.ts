import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { TOPIC_MATRIX_24 } from '../src/lib/topic-registry';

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

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('[seo:audit] Missing dist dir. Run build:preview first.');
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const buildMode = process.env.BUILD_MODE || (path.basename(DIST_DIR) === 'dist' ? 'production' : 'preview');
  const expectedIndexable = buildMode === 'production' && process.env.INDEXABLE !== 'false';
  const expectedRobots = expectedIndexable ? 'index, follow' : 'noindex, nofollow';

  const files = walkHtml(DIST_DIR).sort();
  const errors: string[] = [];
  let faqCheckedCount = 0;
  let faqMismatchCount = 0;
  let missingImgDims = 0;
  let unparsedBoldCount = 0;
  let duplicateH2Pages = 0;
  let fakeRatingCount = 0;
  let isoDateLeakCount = 0;
  let titlesOver65Count = 0;
  const seenTitles = new Map<string, string>();
  const seenDescs = new Map<string, string>();
  let dupTitleCount = 0;
  let dupDescCount = 0;

  for (const f of files) {
    const route = toRoute(f);
    const html = fs.readFileSync(f, 'utf-8');
    const $ = cheerio.load(html);

    const title = $('title').text().trim();
    const desc = $('meta[name="description"]').attr('content')?.trim() || '';
    const canonical = $('link[rel="canonical"]').attr('href')?.trim() || '';
    const robots = $('meta[name="robots"]').attr('content')?.trim() || '';
    const ogImg = $('meta[property="og:image"]').attr('content')?.trim() || '';
    const twCard = $('meta[name="twitter:card"]').attr('content')?.trim() || '';
    const h1Count = $('h1').length;

    if (!title) errors.push(`${route}: missing <title>`);
    if (!ogImg.startsWith('https://banbencha.com/og/')) errors.push(`${route}: missing absolute og:image (${ogImg})`);
    if (twCard !== 'summary_large_image') errors.push(`${route}: missing twitter:card summary_large_image`);
    if (title.length > 65) {
      titlesOver65Count++;
      errors.push(`${route}: <title> exceeds 65 chars (${title.length})`);
    }
    if (title) {
      if (seenTitles.has(title)) {
        dupTitleCount++;
        errors.push(`${route}: duplicate <title> with ${seenTitles.get(title)}`);
      } else {
        seenTitles.set(title, route);
      }
    }
    if (!desc) errors.push(`${route}: missing meta description`);
    if (desc) {
      if (seenDescs.has(desc)) {
        dupDescCount++;
        errors.push(`${route}: duplicate description with ${seenDescs.get(desc)}`);
      } else {
        seenDescs.set(desc, route);
      }
    }
    if (!canonical.startsWith('https://banbencha.com/')) errors.push(`${route}: non-absolute canonical (${canonical})`);
    if (h1Count !== 1) errors.push(`${route}: expected 1 <h1>, got ${h1Count}`);

    if (route === '/404.html' || route === '/search/') {
      if (robots !== 'noindex, nofollow') errors.push(`${route}: must always be noindex, nofollow (got ${robots})`);
    } else if (robots !== expectedRobots) {
      errors.push(`${route}: robots mismatch expected "${expectedRobots}", got "${robots}"`);
    }

    // Check explicit width & height on all <img>
    $('img').each((_, img) => {
      if (!$(img).attr('width') || !$(img).attr('height')) {
        missingImgDims++;
        errors.push(`${route}: <img> missing explicit width/height (${$(img).attr('src')})`);
      }
    });

    // Check duplicate H2 within main content
    const h2Seen = new Set<string>();
    let hasDupH2 = false;
    $('main h2').each((_, h2) => {
      const t = $(h2).text().trim();
      if (t && h2Seen.has(t)) hasDupH2 = true;
      if (t) h2Seen.add(t);
    });
    if (hasDupH2) {
      duplicateH2Pages++;
      errors.push(`${route}: duplicate <h2> inside <main>`);
    }

    // Check unparsed ** in visible text & raw ISO timestamp leakage
    const visibleMainText = $('main').clone().find('script, style, code, pre').remove().end().text();
    if (/\*\*[^*\n]{2,}\*\*/.test(visibleMainText)) {
      unparsedBoldCount++;
      errors.push(`${route}: unparsed ** found in visible text`);
    }
    if (/T00:00:00\.000Z/.test(visibleMainText)) {
      isoDateLeakCount++;
      errors.push(`${route}: raw ISO timestamp T00:00:00.000Z rendered visibly`);
    }

    // Check JSON-LD schema & verbatim FAQPage sync
    const visibleFaqQs: string[] = [];
    $('h3[data-faq-question="true"]').each((_, el) => {
      visibleFaqQs.push($(el).text().trim());
    });

    const schemaFaqQs: string[] = [];
    $('script[type="application/ld+json"]').each((_, sc) => {
      const raw = $(sc).html() || '';
      if (raw.includes('AggregateRating')) {
        fakeRatingCount++;
        errors.push(`${route}: forbidden AggregateRating found in JSON-LD`);
      }
      try {
        const parsed = JSON.parse(raw) as { '@graph'?: Array<Record<string, unknown>> };
        for (const node of parsed['@graph'] || []) {
          if ((node['@type'] === 'Article' || node['@type'] === 'TechArticle') && !node.datePublished) {
            errors.push(`${route}: ${String(node['@type'])} JSON-LD missing datePublished`);
          }
          if (node['@type'] === 'FAQPage' && Array.isArray(node.mainEntity)) {
            for (const q of node.mainEntity as Array<{ name?: string }>) {
              if (q.name) schemaFaqQs.push(q.name.trim());
            }
          }
        }
      } catch {
        errors.push(`${route}: malformed JSON-LD`);
      }
    });

    if (schemaFaqQs.length > 0 || visibleFaqQs.length > 0) {
      faqCheckedCount++;
      if (schemaFaqQs.length !== visibleFaqQs.length || schemaFaqQs.some((q, idx) => q !== visibleFaqQs[idx])) {
        faqMismatchCount++;
        errors.push(`${route}: FAQPage JSON-LD mismatch (schema=${schemaFaqQs.length}, visible=${visibleFaqQs.length})`);
      }
    }
  }

  // Verify sitemap.xml & robots.txt
  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  const robotsPath = path.join(DIST_DIR, 'robots.txt');
  let sitemapUrlCount = 0;
  if (!fs.existsSync(sitemapPath)) {
    errors.push('Missing sitemap.xml');
  } else {
    const sm = fs.readFileSync(sitemapPath, 'utf-8');
    sitemapUrlCount = (sm.match(/<url>/g) || []).length;
    if (sm.includes('/404.html') || sm.includes('/search/')) {
      errors.push('sitemap.xml must exclude /404.html and /search/');
    }
    if (!sm.includes('<lastmod>')) errors.push('sitemap.xml missing per-URL <lastmod>');
  }
  if (!fs.existsSync(robotsPath)) {
    errors.push('Missing robots.txt');
  } else {
    const robotsBody = fs.readFileSync(robotsPath, 'utf-8');
    if (expectedIndexable) {
      if (!robotsBody.includes('Allow: /') || !robotsBody.includes('Sitemap: https://banbencha.com/sitemap.xml') || robotsBody.includes('Disallow: /')) {
        errors.push(`Production robots.txt invalid: ${robotsBody.trim()}`);
      }
    } else if (!robotsBody.includes('Disallow: /')) {
      errors.push(`Preview robots.txt must disallow crawling: ${robotsBody.trim()}`);
    }
  }
  const rssPath = path.join(DIST_DIR, 'rss.xml');
  let rssItemCount = 0;
  if (!fs.existsSync(rssPath)) {
    errors.push('Missing rss.xml');
  } else {
    const rss = fs.readFileSync(rssPath, 'utf-8');
    rssItemCount = (rss.match(/<item>/g) || []).length;
    if (rssItemCount < 12 || !rss.includes('https://banbencha.com/research/client-compatibility/')) {
      errors.push(`rss.xml incomplete (items=${rssItemCount})`);
    }
  }

  // Verify ALL 24 planned topics exist in build output AND are statically linked on homepage!
  const homeHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');
  const $home = cheerio.load(homeHtml);
  const homeHrefs = new Set<string>();
  $home('main a[href]').each((_, a) => {
    const h = ($home(a).attr('href') || '').split('?')[0].split('#')[0];
    homeHrefs.add(h);
  });

  const missingTopics: string[] = [];
  const missingOnHome: string[] = [];
  for (const t of TOPIC_MATRIX_24) {
    const targetFile = path.join(DIST_DIR, t.canonicalPath.replace(/^\//, ''), 'index.html');
    if (!fs.existsSync(targetFile)) missingTopics.push(`${t.topicId}:${t.canonicalPath}`);
    if (!homeHrefs.has(t.canonicalPath)) missingOnHome.push(`${t.topicId}:${t.canonicalPath}`);
  }
  if (missingTopics.length > 0) errors.push(`Missing topic HTML files: ${missingTopics.join(', ')}`);
  if (missingOnHome.length > 0) errors.push(`24-topic visibility violation on homepage <main>: ${missingOnHome.join(', ')}`);

  const md = `# SEO-AUDIT — 技术 SEO、Schema 与 24 专题可见性审计报告

- **审计状态**：**${errors.length === 0 ? 'PASS' : 'FAIL'}**
- **构建目录**：\`${path.basename(DIST_DIR)}\`（模式：\`${buildMode}\`，预期 robots：\`${expectedRobots}\`）
- **扫描页面数**：${files.length}
- **XML Sitemap URL 数**：${sitemapUrlCount}（已排除 \`/404.html\` 与 \`/search/\`）
- **RSS 2.0 订阅条目数**：${rssItemCount}（\`/rss.xml\`）
- **24 个规划专题落地与首页可见**：${24 - missingTopics.length}/24 落地 · ${24 - missingOnHome.length}/24 首页静态可见
- **FAQPage JSON-LD 逐字同步检查**：已核查 ${faqCheckedCount} 页 · 错位 **${faqMismatchCount}**
- **图片显式 width/height 缺失**：**${missingImgDims}**
- **正文未解析 \`**\` 残留**：**${unparsedBoldCount}**
- **同页重复 \`<h2>\` 页数**：**${duplicateH2Pages}**
- **虚构 AggregateRating**：**${fakeRatingCount}**
- **原始 ISO 日期泄露**：**${isoDateLeakCount}**
- **超 65 字标题数 / 重复标题数 / 重复描述数**：**${titlesOver65Count} / ${dupTitleCount} / ${dupDescCount}**

${errors.length > 0 ? `## 失败项\n${errors.map((e) => `- ${e}`).join('\n')}` : '## 结论\n全部技术 SEO、Schema、24 专题可见性与排版断言均通过（0 错误）。'}
`;
  fs.writeFileSync(path.join(REPORTS_DIR, 'SEO-AUDIT.md'), md);
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'SEO-AUDIT.json'),
    JSON.stringify(
      {
        status: errors.length === 0 ? 'PASS' : 'FAIL',
        auditedAt: '2026-12-29',
        distDir: path.basename(DIST_DIR),
        buildMode,
        expectedRobots,
        pagesScanned: files.length,
        sitemapUrlCount,
        rssItemCount,
        topics24Present: 24 - missingTopics.length,
        topics24HomeVisible: 24 - missingOnHome.length,
        faqCheckedCount,
        faqMismatchCount,
        missingImgDims,
        unparsedBoldCount,
        duplicateH2Pages,
        fakeRatingCount,
        isoDateLeakCount,
        titlesOver65Count,
        dupTitleCount,
        dupDescCount,
        errorCount: errors.length,
        errors,
      },
      null,
      2
    )
  );
  console.log(
    `[seo:audit] ${errors.length === 0 ? 'PASS' : 'FAIL'}: pages=${files.length}, sitemap=${sitemapUrlCount}, topics24=${24 - missingTopics.length}/24, homeVisible=${24 - missingOnHome.length}/24, faqMismatch=${faqMismatchCount}, errors=${errors.length}`
  );
  if (errors.length > 0) {
    console.error(errors.slice(0, 20).join('\n'));
    process.exit(1);
  }
}

main();
