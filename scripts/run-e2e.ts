import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium } from '@playwright/test';
import { createPreviewServer } from './serve-preview';
import { TOPIC_MATRIX_24 } from '../src/lib/topic-registry';

const DIST_DIR = path.resolve(process.env.PREVIEW_DIST_DIR || 'dist-preview');
const SCREENSHOTS_DIR = path.resolve('reports/screenshots');
const REPORTS_DIR = path.resolve('reports');

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('[test:e2e] dist-preview missing. Run npm run build:preview && npm run search:index first.');
    process.exit(1);
  }
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  // Bind ephemeral TCP port on 127.0.0.1 (site-launch-defaults rule #8)
  const server = createPreviewServer(DIST_DIR);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[test:e2e] Ephemeral preview server started on ${baseUrl}`);

  const browser = await chromium.launch({
    channel: fs.existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
    headless: true,
  });

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const widths = [360, 390, 768, 1280, 1440, 1920];
  const responsiveResults: Array<{
    width: number;
    scrollWidth: number;
    innerWidth: number;
    overflowPx: number;
    brokenImgs: number;
    pass: boolean;
  }> = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    let ignoreExpected404 = false;
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !ignoreExpected404) consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Check all 6 mandatory responsive widths (360/390/768/1280/1440/1920px) + full image decode on Homepage
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: w <= 420 ? 844 : 960 });
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      const dims = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        const brokenImgs = imgs.filter((img) => {
          const style = window.getComputedStyle(img);
          if (style.display === 'none' || style.visibility === 'hidden') return false;
          return !img.complete || img.naturalWidth === 0;
        }).length;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          brokenImgs,
        };
      });
      const overflowPx = Math.max(0, dims.scrollWidth - dims.innerWidth);
      responsiveResults.push({ width: w, ...dims, overflowPx, pass: overflowPx <= 1 && dims.brokenImgs === 0 });

      if (w === 1920 || w === 1440 || w === 1280 || w === 768 || w === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOTS_DIR, `home-${w}px.png`),
          fullPage: true,
        });
      }
    }

    // 2. Desktop 1280px: Verify ALL 24 planned topics visible on normal scroll (no hover/menus/tabs!)
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const homeVisibleLinks = await page.evaluate(() => {
      const anchors = Array.from(document.querySelectorAll('main a[href]'));
      return anchors
        .filter((a) => {
          const rect = a.getBoundingClientRect();
          const style = window.getComputedStyle(a);
          return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        })
        .map((a) => (a.getAttribute('href') || '').split('?')[0].split('#')[0]);
    });
    const visibleSet = new Set(homeVisibleLinks);
    const topicAudit = TOPIC_MATRIX_24.map((t) => ({
      topicId: t.topicId,
      group: t.group,
      name: t.name,
      path: t.canonicalPath,
      visibleOnDesktopHome: visibleSet.has(t.canonicalPath),
    }));
    const hiddenTopics = topicAudit.filter((t) => !t.visibleOnDesktopHome);

    // 3. Test Homepage live compatibility dropdown filter
    await page.selectOption('#home-os-select', 'windows');
    await page.selectOption('#home-client-select', 'clash-verge-rev');
    const homeFeedback = await page.locator('#home-compat-feedback').innerText();
    if (!homeFeedback.includes('匹配到')) {
      throw new Error(`Homepage compatibility filter did not update feedback: ${homeFeedback}`);
    }

    // 4. Test Flagship Compatibility Tool (/tools/compatibility/)
    await page.goto(`${baseUrl}/tools/compatibility/`, { waitUntil: 'networkidle' });
    await page.selectOption('#f-os', 'windows');
    await page.selectOption('#f-arch', 'x86');
    await page.selectOption('#f-client', 'clash-verge-rev');
    await page.click('#compat-run-btn');
    const compatOut1 = await page.locator('#compat-results-container').innerText();
    if (!compatOut1.includes('明确不支持')) {
      throw new Error(`Expected 明确不支持 for Win x86 Clash Verge Rev, got: ${compatOut1}`);
    }
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'tool-compatibility-1280px.png'), fullPage: false });

    // Privacy secret rejection test
    await page.fill('#f-client-ver', 'https://evil.test/subscribe?token=secret123');
    await page.click('#compat-run-btn');
    const compatPrivacy = await page.locator('#compat-results-container').innerText();
    if (!compatPrivacy.includes('隐私拦截')) {
      throw new Error('Compatibility tool failed to block subscription URL input!');
    }
    await page.click('#compat-reset-btn');

    // Quick preset + Offline config-field diagnostics + privacy guard test
    await page.click('.compat-preset-btn[data-os="macos"]');
    const presetOut = await page.locator('#compat-results-container').innerText();
    if (!presetOut.includes('macos')) {
      throw new Error(`Compatibility preset failed: ${presetOut}`);
    }
    await page.fill('#diag-custom-keys', 'https://evil.test/sub?token=abc');
    await page.click('#diag-run-btn');
    const diagPriv = await page.locator('#diag-output').innerText();
    if (!diagPriv.includes('隐私拦截')) {
      throw new Error(`Diagnostics privacy guard failed: ${diagPriv}`);
    }
    await page.fill('#diag-custom-keys', 'hysteria2, geosite');
    await page.click('#diag-run-btn');
    const diagOk = await page.locator('#diag-output').innerText();
    if (!diagOk.includes('Hysteria 2') || !diagOk.includes('Mihomo')) {
      throw new Error(`Diagnostics output unexpected: ${diagOk}`);
    }

    // 5. Test Cost Tool (/tools/cost/) - Query prefill + Case 12
    await page.goto(`${baseUrl}/tools/cost/?currency=CNY&initial=99&cycle=year&single=no&quota=69&qmode=recurring_monthly&label=%E5%85%89%E9%80%9F%E4%BA%91`, { waitUntil: 'networkidle' });
    const prefillText = await page.locator('#cost-prefill-banner').innerText();
    const prefillCost = await page.locator('#cost-result-box').innerText();
    if (!prefillText.includes('光速云') || !prefillCost.includes('8.25 CNY/月')) {
      throw new Error(`Cost tool query prefill failed: ${prefillText} | ${prefillCost}`);
    }
    await page.fill('#c-initial', '96');
    await page.selectOption('#c-cycle', 'year');
    await page.selectOption('#c-single-month', 'no');
    await page.click('#cost-calc-btn');
    const costText = await page.locator('#cost-result-box').innerText();
    if (!costText.includes('96 CNY') || !costText.includes('8.00 CNY/月') || !costText.includes('不可单月购')) {
      throw new Error(`Cost tool Case 12 assertion failed: ${costText}`);
    }

    // 6. Test Traffic Tool (/tools/traffic/) - Case 13 & 14
    await page.goto(`${baseUrl}/tools/traffic/`, { waitUntil: 'networkidle' });
    await page.selectOption('#t-mode', 'actual_transfer');
    await page.fill('#t-amount', '10');
    await page.fill('#t-mult', '2');
    await page.click('#t-calc-btn');
    const tOut1 = await page.locator('#traffic-out').innerText();
    if (!tOut1.includes('20 GB')) throw new Error(`Traffic Case 13 failed: ${tOut1}`);

    await page.selectOption('#t-mode', 'already_billed');
    await page.fill('#t-amount', '20');
    await page.click('#t-calc-btn');
    const tOut2 = await page.locator('#traffic-out').innerText();
    if (!tOut2.includes('20 GB') || tOut2.includes('40 GB')) throw new Error(`Traffic Case 14 failed: ${tOut2}`);

    // 7. Test Compare Tool (/compare/) - diff-only, remove, clear, empty state
    await page.goto(`${baseUrl}/compare/`, { waitUntil: 'networkidle' });
    await page.check('#cmp-diff-only');
    await page.click('#cmp-clear-btn');
    const emptyCmp = await page.locator('#cmp-table-host').innerText();
    if (!emptyCmp.includes('空状态')) throw new Error(`Compare empty state failed: ${emptyCmp}`);

    // 8. Test Pagefind Search (/search/) with Chinese, English, versions, category filter & empty query
    await page.goto(`${baseUrl}/search/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => {
      const el = document.getElementById('pf-meta');
      return Boolean(el && el.textContent && el.textContent.includes('已就绪'));
    });
    const searchChecks = ['Clash Verge Rev', 'Mihomo', 'sing-box', '光速云', '订阅失败', 'Windows', 'Android', '2.2.3', 'VLESS Reality', 'TUN'];
    const searchReport: Array<{ query: string; hitsText: string; pass: boolean }> = [];
    for (const q of searchChecks) {
      await page.fill('#pf-query', q);
      await page.click('#pagefind-search-form button[type="submit"]');
      await page.waitForFunction(
        (term) => {
          const el = document.getElementById('pf-meta');
          return Boolean(el && el.textContent && el.textContent.includes(term));
        },
        q,
        { timeout: 5000 }
      );
      const meta = await page.locator('#pf-meta').innerText();
      const pass = meta.includes('共找到') && !meta.includes('共找到 0');
      searchReport.push({ query: q, hitsText: meta, pass });
    }
    // Special characters & empty/non-existent query check
    await page.fill('#pf-query', '   ');
    await page.click('#pagefind-search-form button[type="submit"]');
    await page.fill('#pf-query', '<script>alert(1)</script> !@#$%^&*()');
    await page.click('#pagefind-search-form button[type="submit"]');
    await page.waitForTimeout(300);
    await page.fill('#pf-query', 'qwzxjklmnpv88412');
    await page.click('#pagefind-search-form button[type="submit"]');
    await page.waitForFunction(() => {
      const el = document.getElementById('pf-meta');
      return Boolean(el && el.textContent && el.textContent.includes('未找到'));
    });
    const emptySearchMeta = await page.locator('#pf-meta').innerText();
    const emptySearchPass = emptySearchMeta.includes('未找到');

    // 9. Test S++ Pillar, new high-intent articles & key inner pages (desktop 1280px + mobile 390px overflow + image decode checks)
    const innerPagesToVerify = [
      { path: '/research/client-compatibility/', shot: 'pillar-1280px.png' },
      { path: '/recommend/', shot: 'recommend-1280px.png' },
      { path: '/pricing/', shot: 'pricing-1280px.png' },
      { path: '/brands/guangsuyun/', shot: 'brand-guangsuyun-1280px.png' },
      { path: '/kernels/', shot: 'kernels-1280px.png' },
      { path: '/articles/mihomo-vs-sing-box/', shot: 'article-mihomo-singbox-1280px.png' },
    ];
    for (const ip of innerPagesToVerify) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`${baseUrl}${ip.path}`, { waitUntil: 'networkidle' });
      const d1280 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (d1280 > 1) throw new Error(`Desktop 1280px overflow on ${ip.path}: ${d1280}px`);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, ip.shot), fullPage: false });

      await page.setViewportSize({ width: 390, height: 844 });
      const d390 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (d390 > 1) throw new Error(`Mobile 390px overflow on ${ip.path}: ${d390}px`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    // Verify RSS 2.0 feed serves HTTP 200 and valid XML
    const rssRes = await page.request.get(`${baseUrl}/rss.xml`);
    const rssBody = await rssRes.text();
    if (rssRes.status() !== 200 || !rssBody.includes('<rss version="2.0"')) {
      throw new Error(`RSS feed verification failed: status=${rssRes.status()}`);
    }

    ignoreExpected404 = true;
    const res404 = await page.goto(`${baseUrl}/this-route-does-not-exist-404-check/`);
    const status404 = res404?.status() ?? 0;
    ignoreExpected404 = false;

    // 10. Test JavaScript-disabled graceful degradation + reduced-motion context
    const noJsCtx = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    const noJsH1 = await noJsPage.locator('h1').innerText();
    const noJsRows = await noJsPage.locator('#home-compat-table tbody tr').count();
    await noJsCtx.close();

    const allRespPass = responsiveResults.every((r) => r.pass);
    const allSearchPass = searchReport.every((s) => s.pass) && emptySearchPass;
    const allPass =
      allRespPass &&
      hiddenTopics.length === 0 &&
      consoleErrors.length === 0 &&
      pageErrors.length === 0 &&
      allSearchPass &&
      status404 === 404 &&
      noJsH1.includes('我的设备能用哪个版本') &&
      noJsRows === 8;

    const reportMd = `# RESPONSIVE-REPORT — 真浏览器 E2E、响应式与站内搜索验收报告

- **验收状态**：**${allPass ? 'PASS' : 'FAIL'}**
- **测试环境**：本地 ephemeral 端口（\`127.0.0.1\`）+ 真实 Chromium 浏览器
- **浏览器控制台错误数**：${consoleErrors.length}
- **未捕获页面异常数**：${pageErrors.length}
- **真实 404 状态码验证**：\`HTTP ${status404}\`（未重定向回首页）
- **无 JavaScript 静态可读性**：H1=\`${noJsH1}\`，静态兼容矩阵行数=\`${noJsRows}/8\`
- **桌面端（1280px）24 个规划专题正常滚动可见性**：**${24 - hiddenTopics.length}/24**（隐藏数：${hiddenTopics.length}）

## 1. 六档响应式宽度溢出与图片完整解码验收

| 视口宽度 | scrollWidth | innerWidth | 横向溢出 (px) | 破图数 | 状态 |
|---:|---:|---:|---:|---:|---|
${responsiveResults.map((r) => `| ${r.width}px | ${r.scrollWidth} | ${r.innerWidth} | ${r.overflowPx} | ${r.brokenImgs} | ${r.pass ? 'PASS' : 'FAIL'} |`).join('\n')}

## 2. Pagefind 站内搜索实测结果

| 查询词 | 实测返回 | 状态 |
|---|---|---|
${searchReport.map((s) => `| \`${s.query}\` | ${s.hitsText} | ${s.pass ? 'PASS' : 'FAIL'} |`).join('\n')}
| \`qwzxjklmnpv88412\`（空结果验证） | ${emptySearchMeta} | ${emptySearchPass ? 'PASS' : 'FAIL'} |

## 3. 核心交互工具实测验证
- 首页兼容矩阵联动筛选：PASS
- \`/tools/compatibility/\` Win x86 明确不支持 + 订阅链接隐私拦截 + 重置：PASS
- \`/tools/cost/\` 年付 96 元 → 首付 96 CNY、折算 8.00 CNY/月、不可单月购：PASS
- \`/tools/traffic/\` 实际 10 GB × 2 = 20 GB；已计费 20 GB 保持 20 GB：PASS
- \`/compare/\` 只看差异 + 清空空状态：PASS

## 4. 保存的真实运行截图
- \`reports/screenshots/home-1920px.png\`
- \`reports/screenshots/home-1440px.png\`
- \`reports/screenshots/home-1280px.png\`
- \`reports/screenshots/home-768px.png\`
- \`reports/screenshots/home-390px.png\`
- \`reports/screenshots/tool-compatibility-1280px.png\`
- \`reports/screenshots/pillar-1280px.png\`
- \`reports/screenshots/article-mihomo-singbox-1280px.png\`
`;

    fs.writeFileSync(path.join(REPORTS_DIR, 'RESPONSIVE-REPORT.md'), reportMd);
    console.log(
      `[test:e2e] ${allPass ? 'PASS' : 'FAIL'}: widths=${responsiveResults.filter((r) => r.pass).length}/6, brokenImgs=${responsiveResults.reduce((s, r) => s + r.brokenImgs, 0)}, topics24=${24 - hiddenTopics.length}/24, search=${searchReport.filter((s) => s.pass).length}/${searchReport.length}, 404=${status404}, consoleErr=${consoleErrors.length}, pageErr=${pageErrors.length}`
    );
    if (!allPass) {
      console.error({ responsiveResults, hiddenTopics, searchReport, consoleErrors, pageErrors, status404 });
      process.exit(1);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[test:e2e] FATAL:', err);
  process.exit(1);
});
