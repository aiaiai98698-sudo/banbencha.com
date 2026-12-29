import fs from 'node:fs';
import path from 'node:path';
import { TOPIC_MATRIX_24 } from '../src/lib/topic-registry';
import type { BrandRecord, ClientEntity } from '../src/lib/schemas';

const DATA_DIR = path.resolve('src/data/public');
const REPORTS_DIR = path.resolve('reports');

function csvEsc(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const brands = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'brands.json'), 'utf-8')) as BrandRecord[];
  const clients = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'clients.json'), 'utf-8')) as ClientEntity[];

  const matrixRows: Array<Record<string, string>> = [
    {
      pageId: 'HOME',
      canonicalUrl: 'https://banbencha.com/',
      pageType: 'WebSite',
      depth: 'T',
      priority: 'P0',
      primaryKeyword: '版本查',
      secondaryKeywords: '机场客户端版本查询|Clash兼容性|机场推荐',
      originalContribution: '方案A V1.1 首屏版本兼容性查询平台与 24 专题静态全量可见入口',
      reviewStatus: 'NEEDS_HUMAN_REVIEW',
    },
    {
      pageId: 'PILLAR-01',
      canonicalUrl: 'https://banbencha.com/research/client-compatibility/',
      pageType: 'TechArticle',
      depth: 'S++',
      priority: 'P0',
      primaryKeyword: '机场客户端版本与兼容性完整指南',
      secondaryKeywords: '操作系统兼容性|x64和ARM64区别|Clash与Mihomo关系|sing-box迁移',
      originalContribution: '16章独立万字原创支柱研究 + 可复算证据覆盖数据集',
      reviewStatus: 'NEEDS_HUMAN_REVIEW',
    },
  ];

  for (const t of TOPIC_MATRIX_24) {
    matrixRows.push({
      pageId: t.topicId,
      canonicalUrl: `https://banbencha.com${t.canonicalPath}`,
      pageType: t.pageType,
      depth: t.depth,
      priority: t.priority,
      primaryKeyword: t.primaryKeyword,
      secondaryKeywords: t.secondaryKeywords.join('|'),
      originalContribution: t.originalContribution,
      reviewStatus: t.reviewStatus,
    });
  }

  for (const c of clients) {
    matrixRows.push({
      pageId: `CLIENT-${c.code}`,
      canonicalUrl: `https://banbencha.com${c.canonicalPath}`,
      pageType: 'TechArticle',
      depth: 'A',
      priority: ['clash-verge-rev', 'v2rayng', 'openclash', 'shadowrocket', 'v2rayn', 'flclash'].includes(c.clientId) ? 'P0' : 'P1',
      primaryKeyword: `${c.name}版本与兼容性`,
      secondaryKeywords: c.keywords.slice(0, 4).join('|'),
      originalContribution: `${c.name}官方入口、架构要求、关联内核与 FAQ 实体档案`,
      reviewStatus: 'NEEDS_HUMAN_REVIEW',
    });
  }

  for (const b of brands) {
    matrixRows.push({
      pageId: `BRAND-${b.brandId}`,
      canonicalUrl: `https://banbencha.com${b.canonicalPath}`,
      pageType: 'TechArticle',
      depth: b.brandId === 'JC-001' ? 'S' : 'B',
      priority: b.brandId === 'JC-001' ? 'P0' : 'P2',
      primaryKeyword: `${b.name}套餐与条款核对`,
      secondaryKeywords: b.primaryKeywords.slice(0, 4).join('|'),
      originalContribution: `${b.name}项目方核实快照（${b.rawPlanRowCount}档套餐、冲突与未测试披露）`,
      reviewStatus: 'NEEDS_HUMAN_REVIEW',
    });
  }

  const headers = ['pageId', 'canonicalUrl', 'pageType', 'depth', 'priority', 'primaryKeyword', 'secondaryKeywords', 'originalContribution', 'reviewStatus'];
  const csv = [headers.join(','), ...matrixRows.map((r) => headers.map((h) => csvEsc(r[h])).join(','))].join('\n');
  fs.writeFileSync(path.join(REPORTS_DIR, 'PAGE-KEYWORD-MATRIX.csv'), csv);
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'ORIGINAL-CONTRIBUTIONS.csv'),
    ['pageId,canonicalUrl,depth,originalContribution', ...matrixRows.map((r) => [r.pageId, r.canonicalUrl, r.depth, r.originalContribution].map(csvEsc).join(','))].join('\n')
  );

  const depthCounts: Record<string, number> = {};
  for (const r of matrixRows) {
    depthCounts[r.depth] = (depthCounts[r.depth] ?? 0) + 1;
  }

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PAGE-DEPTH-MANIFEST.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        totalPlannedCorePages: matrixRows.length,
        plannedTopics24: TOPIC_MATRIX_24.length,
        depthDistribution: depthCounts,
        topics24: TOPIC_MATRIX_24,
      },
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'PILLAR-MANIFEST.json'),
    JSON.stringify(
      {
        pillarId: 'PILLAR-01',
        title: '机场客户端版本与兼容性完整指南：从操作系统、软件架构到内核与订阅格式',
        canonicalUrl: 'https://banbencha.com/research/client-compatibility/',
        depth: 'S++',
        minUniqueBodyHanChars: 10000,
        requiredChapters: 16,
        reviewStatus: 'NEEDS_HUMAN_REVIEW',
        recalculateScript: 'npm run research:recalculate',
        countScript: 'npm run content:count',
      },
      null,
      2
    )
  );

  console.log(`[pages:matrix] PASS: Exported ${matrixRows.length} page rows, 24-topic manifest, and S++ pillar manifest.`);
}

main();
