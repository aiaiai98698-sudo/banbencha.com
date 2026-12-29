import type { APIRoute } from 'astro';
import { SITE_CONFIG, isSiteIndexable } from '../lib/site-config';

export const GET: APIRoute = () => {
  const indexable = isSiteIndexable();
  const body = indexable
    ? `User-agent: *\nAllow: /\nSitemap: ${SITE_CONFIG.siteUrl}/sitemap.xml\n`
    : `# Private preview build (127.0.0.1 / noindex)\nUser-agent: *\nDisallow: /\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
