import { marked, Renderer } from 'marked';

export interface HeadingItem {
  id: string;
  text: string;
  depth: number;
}

export function slugifyHeading(text: string, index: number): string {
  const clean = text
    .replace(/<[^>]+>/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\u4e00-\u9fff]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return clean ? `sec-${index}-${clean.slice(0, 32)}` : `sec-${index}`;
}

export function renderMarkdownWithToc(md: string): { html: string; headings: HeadingItem[] } {
  const headings: HeadingItem[] = [];
  let idx = 0;

  const renderer = new Renderer();
  renderer.heading = ({ tokens, depth }) => {
    const rendered = marked.Parser.parseInline(tokens);
    const plain = rendered.replace(/<[^>]+>/g, '').trim();
    idx++;
    const id = slugifyHeading(plain, idx);
    if (depth === 2 || depth === 3) {
      headings.push({ id, text: plain, depth });
    }
    return `<h${depth} id="${id}">${rendered}</h${depth}>\n`;
  };

  renderer.link = ({ href, title, tokens }) => {
    const text = marked.Parser.parseInline(tokens);
    const isExternal = /^https?:\/\//i.test(href || '') && !href.startsWith('https://banbencha.com');
    const titleAttr = title ? ` title="${title.replace(/"/g, '&quot;')}"` : '';
    const relAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${href}"${titleAttr}${relAttr}>${text}</a>`;
  };

  const html = marked.parse(md, {
    renderer,
    gfm: true,
    breaks: false,
  }) as string;

  return { html, headings };
}
