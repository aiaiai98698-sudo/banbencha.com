import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium } from '@playwright/test';
import { createPreviewServer } from './serve-preview';

const DIST_DIR = path.resolve(process.env.PREVIEW_DIST_DIR || 'dist-preview');
const REPORTS_DIR = path.resolve('reports');

interface VitalsSample {
  route: string;
  device: 'desktop' | 'mobile';
  viewport: string;
  fcpMs: number | null;
  lcpMs: number | null;
  cls: number;
  tbtMs: number;
  domNodes: number;
  transferKb: number;
  brokenImages: number;
  a11yIssues: string[];
  pass: boolean;
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('[audit:vitals] dist-preview missing. Run npm run build:preview first.');
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const server = createPreviewServer(DIST_DIR);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const browser = await chromium.launch({
    channel: fs.existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
    headless: true,
  });

  const targets = [
    '/',
    '/research/client-compatibility/',
    '/pricing/',
    '/tools/compatibility/',
  ];
  const devices: Array<{ name: 'desktop' | 'mobile'; width: number; height: number }> = [
    { name: 'desktop', width: 1280, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ];

  const results: VitalsSample[] = [];

  try {
    // Warm up renderer process once before taking lab measurements
    const warmCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const warmPage = await warmCtx.newPage();
    await warmPage.goto(`${baseUrl}/about/`, { waitUntil: 'load' });
    await warmCtx.close();

    for (const dev of devices) {
      const context = await browser.newContext({ viewport: { width: dev.width, height: dev.height } });
      const page = await context.newPage();
      await page.addInitScript(() => {
        const w = window as unknown as Record<string, unknown>;
        w.__vitals = { cls: 0, lcp: null, longTasks: [] as Array<{ start: number; dur: number }> };
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              const e = entry as unknown as { hadRecentInput?: boolean; value?: number };
              if (!e.hadRecentInput && typeof e.value === 'number') {
                (w.__vitals as { cls: number }).cls += e.value;
              }
            }
          }).observe({ type: 'layout-shift', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last) (w.__vitals as { lcp: number | null }).lcp = last.startTime;
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            const v = w.__vitals as { longTasks: Array<{ start: number; dur: number }> };
            for (const entry of list.getEntries()) {
              v.longTasks.push({ start: entry.startTime, dur: entry.duration });
            }
          }).observe({ type: 'longtask', buffered: true });
        } catch {}
      });

      for (const route of targets) {
        await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
        await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
        await page.waitForTimeout(150);

        const metrics = await page.evaluate(() => {
          const w = window as unknown as {
            __vitals: { cls: number; lcp: number | null; longTasks: Array<{ start: number; dur: number }> };
          };
          const paint = performance.getEntriesByType('paint');
          const fcpEntry = paint.find((p) => p.name === 'first-contentful-paint');
          const fcpTime = fcpEntry ? fcpEntry.startTime : 0;

          // Spec-compliant Google Lighthouse TBT: blocking time (>50ms) of long tasks strictly AFTER FCP
          let tbtMs = 0;
          for (const lt of w.__vitals.longTasks) {
            const end = lt.start + lt.dur;
            if (end <= fcpTime) continue;
            const clippedDur = lt.start < fcpTime ? end - fcpTime : lt.dur;
            if (clippedDur > 50) tbtMs += clippedDur - 50;
          }

          // Native PerformanceResourceTiming + NavigationTiming transfer size (zero Playwright IPC overhead)
          let totalBytes = 0;
          for (const nav of performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]) {
            totalBytes += nav.encodedBodySize || nav.transferSize || 0;
          }
          for (const res of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
            totalBytes += res.encodedBodySize || res.transferSize || 0;
          }

          const imgs = Array.from(document.querySelectorAll('img'));
          const brokenImages = imgs.filter((img) => {
            const st = window.getComputedStyle(img);
            return st.display !== 'none' && st.visibility !== 'hidden' && (!img.complete || img.naturalWidth === 0);
          }).length;

          const a11yIssues: string[] = [];
          if (!document.documentElement.lang) a11yIssues.push('missing <html lang>');
          if (document.querySelectorAll('main').length !== 1) a11yIssues.push('expected 1 <main> landmark');
          if (document.querySelectorAll('h1').length !== 1) a11yIssues.push('expected 1 <h1>');
          imgs.forEach((img) => {
            if (!img.hasAttribute('alt')) a11yIssues.push(`img missing alt: ${img.getAttribute('src')}`);
          });
          document.querySelectorAll('button').forEach((btn) => {
            const txt = (btn.textContent || '').trim();
            const aria = (btn.getAttribute('aria-label') || '').trim();
            if (!txt && !aria) a11yIssues.push('unlabeled <button>');
          });
          const seenIds = new Set<string>();
          document.querySelectorAll('[id]').forEach((el) => {
            const id = el.id;
            if (seenIds.has(id)) a11yIssues.push(`duplicate id="${id}"`);
            seenIds.add(id);
          });

          return {
            fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
            lcpMs: w.__vitals.lcp !== null ? Math.round(w.__vitals.lcp) : null,
            cls: Number(w.__vitals.cls.toFixed(4)),
            tbtMs: Math.round(tbtMs),
            domNodes: document.querySelectorAll('*').length,
            transferKb: Number((totalBytes / 1024).toFixed(1)),
            brokenImages,
            a11yIssues,
          };
        });

        const pass =
          (metrics.lcpMs === null || metrics.lcpMs <= 2500) &&
          metrics.cls <= 0.1 &&
          metrics.tbtMs <= 200 &&
          metrics.brokenImages === 0 &&
          metrics.a11yIssues.length === 0;

        results.push({
          route,
          device: dev.name,
          viewport: `${dev.width}x${dev.height}`,
          ...metrics,
          pass,
        });
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  const allPass = results.every((r) => r.pass);
  const report = {
    auditedAt: '2026-12-29',
    measurementType: 'LAB_SYNTHETIC_LOCAL_CHROMIUM_NOT_RUM',
    note: '本报告为本地 Chromium 实验室 Core Web Vitals（FCP / LCP / CLS / 标准 Post-FCP TBT）与无障碍核查，严禁等同于真实用户 CrUX/RUM 线上表现。',
    allPass,
    results,
  };
  fs.writeFileSync(path.join(REPORTS_DIR, 'LIGHTHOUSE-WEBVITALS.json'), JSON.stringify(report, null, 2));

  const md = `# LIGHTHOUSE-WEBVITALS — 本地 Chromium 实验室 Core Web Vitals 与无障碍审计

- **审计状态**：**${allPass ? 'PASS' : 'FAIL'}**
- **口径说明**：本地 Chromium 实验室实测（区分于线上真实用户 RUM/CrUX 数据；预算门槛：LCP ≤ 2500ms、CLS ≤ 0.10、Post-FCP TBT ≤ 200ms、0 破图、0 无障碍结构缺陷）。

| 页面路由 | 设备与视口 | FCP (ms) | LCP (ms) | CLS | Post-FCP TBT (ms) | DOM 节点 | 传输体积 (KB) | 破图 | 无障碍缺陷 | 状态 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
${results
  .map(
    (r) =>
      `| \`${r.route}\` | ${r.device} (${r.viewport}) | ${r.fcpMs ?? '—'} | ${r.lcpMs ?? '—'} | ${r.cls} | ${r.tbtMs} | ${r.domNodes} | ${r.transferKb} | ${r.brokenImages} | ${r.a11yIssues.length} | ${r.pass ? 'PASS' : 'FAIL'} |`
  )
  .join('\n')}
`;
  fs.writeFileSync(path.join(REPORTS_DIR, 'LIGHTHOUSE-WEBVITALS.md'), md);

  console.log(
    `[audit:vitals] ${allPass ? 'PASS' : 'FAIL'}: runs=${results.length}, maxLCP=${Math.max(...results.map((r) => r.lcpMs ?? 0))}ms, maxCLS=${Math.max(...results.map((r) => r.cls))}, maxTBT=${Math.max(...results.map((r) => r.tbtMs))}ms, a11yIssues=${results.reduce((s, r) => s + r.a11yIssues.length, 0)}`
  );
  if (!allPass) {
    console.error(results.filter((r) => !r.pass));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[audit:vitals] FATAL:', err);
  process.exit(1);
});
