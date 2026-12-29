import type { APIRoute } from 'astro';
import { BRANDS, CLIENTS } from '../lib/site-data';
import { SITE_CONFIG } from '../lib/site-config';
import { TOPIC_MATRIX_24 } from '../lib/topic-registry';

interface UrlEntry {
  path: string;
  lastmod: string;
}

export const GET: APIRoute = () => {
  const entries: UrlEntry[] = [
    { path: '/', lastmod: SITE_CONFIG.buildDate },
    { path: '/brands/', lastmod: SITE_CONFIG.confirmedDate },
    { path: '/clients/', lastmod: SITE_CONFIG.buildDate },
    { path: '/clients/mihomo/', lastmod: SITE_CONFIG.buildDate },
    { path: '/clients/sing-box/', lastmod: SITE_CONFIG.buildDate },
    { path: '/research/', lastmod: SITE_CONFIG.buildDate },
    { path: '/research/client-compatibility/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/clash-vs-mihomo-kernel/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/mihomo-vs-sing-box/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/x64-vs-arm64-client-packages/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/subscription-formats-yaml-json-base64/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/tun-mode-vs-system-proxy/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/proxy-protocols-vless-trojan-hysteria2-ss/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/cfw-to-mihomo-singbox-migration/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/monthly-vs-annual-cost/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/one-time-vs-recurring-plans/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/identify-client-version/', lastmod: SITE_CONFIG.buildDate },
    { path: '/articles/verify-client-compatibility/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/compatibility/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/version-diff/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/cost/', lastmod: SITE_CONFIG.buildDate },
    { path: '/tools/traffic/', lastmod: SITE_CONFIG.buildDate },
    { path: '/about/', lastmod: SITE_CONFIG.buildDate },
    { path: '/contact/', lastmod: SITE_CONFIG.buildDate },
    { path: '/disclosure/', lastmod: SITE_CONFIG.buildDate },
    { path: '/privacy/', lastmod: SITE_CONFIG.buildDate },
    { path: '/editorial-policy/', lastmod: SITE_CONFIG.buildDate },
    { path: '/sitemap/', lastmod: SITE_CONFIG.buildDate },
  ];

  for (const t of TOPIC_MATRIX_24) {
    entries.push({ path: t.canonicalPath, lastmod: SITE_CONFIG.buildDate });
  }
  for (const c of CLIENTS) {
    entries.push({ path: c.canonicalPath, lastmod: c.checkedAt });
  }
  for (const b of BRANDS) {
    entries.push({ path: b.canonicalPath, lastmod: b.confirmedOn });
  }

  // Deduplicate by canonical path, strictly excluding /404.html and /search/
  const map = new Map<string, string>();
  for (const e of entries) {
    if (e.path === '/404.html' || e.path.startsWith('/search')) continue;
    map.set(e.path, e.lastmod);
  }

  const urlsXml = Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(
      ([p, lastmod]) =>
        `  <url>\n    <loc>${SITE_CONFIG.siteUrl}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
