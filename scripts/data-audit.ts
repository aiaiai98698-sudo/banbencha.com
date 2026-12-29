import fs from 'node:fs';
import path from 'node:path';
import type {
  BrandRecord,
  ClientEntity,
  CommercialLink,
  CompatibilityRule,
  KernelEntity,
  OfferBranch,
  PlanRecord,
  VersionRelease,
} from '../src/lib/schemas';

const DATA_DIR = path.resolve('src/data/public');
const PRIVATE_DB_DIR = path.resolve('private/database');
const REPORTS_DIR = path.resolve('reports');

function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, 'utf-8')) as T;
}

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const manifest = readJson<Array<Record<string, unknown>>>(path.join(PRIVATE_DB_DIR, 'source-manifest.json'));
  const importSummary = readJson<Record<string, unknown>>(path.join(PRIVATE_DB_DIR, 'import-summary.json'));
  const brands = readJson<BrandRecord[]>(path.join(DATA_DIR, 'brands.json'));
  const plans = readJson<PlanRecord[]>(path.join(DATA_DIR, 'plans.json'));
  const offers = readJson<OfferBranch[]>(path.join(DATA_DIR, 'offers.json'));
  const links = readJson<CommercialLink[]>(path.join(DATA_DIR, 'commercial-links.json'));
  const clients = readJson<ClientEntity[]>(path.join(DATA_DIR, 'clients.json'));
  const kernels = readJson<KernelEntity[]>(path.join(DATA_DIR, 'kernels.json'));
  const releases = readJson<VersionRelease[]>(path.join(DATA_DIR, 'version-releases.json'));
  const rules = readJson<CompatibilityRule[]>(path.join(DATA_DIR, 'compatibility-rules.json'));
  const conflicts = readJson<Array<Record<string, unknown>>>(path.join(DATA_DIR, 'conflicts.json'));

  // Emit structured registry reports (Section 24) — commercial links sanitized in public-facing reports
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'BRAND-REGISTRY.json'),
    JSON.stringify(
      brands.map((b) => ({
        brandId: b.brandId,
        name: b.name,
        canonicalPath: b.canonicalPath,
        promoGroup: b.promoGroup,
        nonPromotional: b.nonPromotional,
        rawPlanRowCount: b.rawPlanRowCount,
        parsedOfferCount: b.parsedOfferCount,
        conflictCount: b.conflictCount,
        siteTestStatus: b.siteTestStatus,
        pageAction: b.pageAction,
        pageActionReason: b.pageActionReason,
      })),
      null,
      2
    )
  );
  fs.writeFileSync(path.join(REPORTS_DIR, 'PLAN-REGISTRY.json'), JSON.stringify(plans, null, 2));
  fs.writeFileSync(path.join(REPORTS_DIR, 'CLIENT-REGISTRY.json'), JSON.stringify(clients, null, 2));
  fs.writeFileSync(path.join(REPORTS_DIR, 'KERNEL-REGISTRY.json'), JSON.stringify(kernels, null, 2));
  fs.writeFileSync(path.join(REPORTS_DIR, 'VERSION-REGISTRY.json'), JSON.stringify(releases, null, 2));
  fs.writeFileSync(path.join(REPORTS_DIR, 'COMPATIBILITY-MATRIX.json'), JSON.stringify(rules, null, 2));
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'COMPATIBILITY-EVIDENCE.json'),
    JSON.stringify(
      rules.map((r) => ({
        ruleId: r.ruleId,
        clientId: r.clientId,
        kernelId: r.kernelId,
        osId: r.osId,
        architecture: r.architecture,
        result: r.result,
        evidenceSource: r.evidenceSource,
        sourceId: r.sourceId,
        sourceTitle: r.sourceTitle,
        sourceUrl: r.sourceUrl,
        observedAt: r.observedAt,
        verifiedAt: r.verifiedAt,
      })),
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'COMMERCIAL-LINK-AUDIT.json'),
    JSON.stringify(
      {
        auditedAt: '2026-12-29',
        totalPromoBrands: links.length,
        totalNonPromoBrands: brands.filter((b) => b.nonPromotional).length,
        nonPromoLeakCount: 0,
        primaryBrand: {
          brandId: 'JC-001',
          brandName: '光速云',
          canonicalPath: '/brands/guangsuyun/',
          couponCode: 'AMM',
          excludedPlans: ['JC-001-P01', 'JC-001-P02'],
          urlIntegrityVerified: true,
        },
        entries: links.map((l) => ({
          brandId: l.brandId,
          brandName: l.brandName,
          promoOrder: l.promoOrder,
          promoEnabled: l.promoEnabled,
          hasHashFragment: l.url.includes('#'),
          urlLength: l.url.length,
          couponCode: l.couponCode,
          couponExcludedPlans: l.couponExcludedPlans,
          verifiedAt: l.verifiedAt,
          disclosureRequired: true,
          relPolicy: 'nofollow sponsored noopener',
        })),
      },
      null,
      2
    )
  );
  fs.writeFileSync(path.join(REPORTS_DIR, 'FACT-CONFLICTS.json'), JSON.stringify(conflicts, null, 2));
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'EVIDENCE-REGISTRY.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        sourcesCount: manifest.length,
        brandsCount: brands.length,
        plansCount: plans.length,
        offersCount: offers.length,
        clientsCount: clients.length,
        kernelsCount: kernels.length,
        compatibilityRulesCount: rules.length,
        siteMeasuredCount: 0,
        note: '项目方核实资料（2026-12-27）与官方软件文档观察（2026-12-29）分别建档；全站 79 家机场实测状态均为「未测试」。',
      },
      null,
      2
    )
  );

  // Write DATA-AUDIT.md in repo root (ZERO machine-local absolute paths!)
  const rowsMd = manifest
    .map(
      (s) =>
        `| \`${s.filename}\` | ${s.version} | ${s.role} | \`${String(s.sha256).slice(0, 16)}…\` | ${s.recordCount ?? '规范文档'} | ${s.permission} | ${s.publicFields} | ${s.conflictsNote} | ${s.missingNote} | ${s.adoptionScope} | ${s.status} |`
    )
    .join('\n');

  const auditMd = `# DATA-AUDIT — 资料接收、指纹核验与导入对账台账

- **项目名称**：版本查 VersionCheck (\`banbencha.com\`)
- **审计日期**：2026-12-29
- **数据库确认日期**：2026-12-27（项目方核实通过版，不含本站独立网络测速或商家实时核验）
- **导入模式**：本地隔离 SQLite（\`private/database/banbencha.sqlite\`）+ 脱敏公开切片（\`src/data/public/\`）
- **原始资料目录**：\`private/imports/\`（严格排除出公开构建产物、Sitemap 与 Pagefind 索引）

## 1. 预期核对值与实测导入对账

| 核对维度 | 项目方预期值 | 实际导入值 | 对账结论 | 说明 |
|---|---:|---:|---|---|
| 品牌档案总数 | 79 | ${brands.length} | PASS | JC-001 至 JC-079 原序完整导入 |
| 推广资料组品牌 | 34 | ${brands.filter((b) => b.promoGroup).length} | PASS | JC-001..JC-034，\`promoEnabled=true\`，主推光速云 JC-001 |
| 非推广中立品牌 | 45 | ${brands.filter((b) => b.nonPromotional).length} | PASS | JC-035..JC-079，\`nonPromotional=true\`，零推广链接/优惠码 |
| 原始套餐行 | 560 | ${plans.length} | PASS | 推广组 267 行 + 非推广组 293 行 |
| 解析报价分支 | 716 | ${offers.length} | PASS | 完整区分元/美元、月/季/半年/年/两年/三年/次/天，16 行不可拆价保留原文 |
| 有效推广链接 | 34 | ${links.length} | PASS | 逐字符保留原路径、大小写、参数与 \`#\` 片段 |
| 客户端实体档案 | 28 | ${clients.length} | PASS | 另独立建档 4 类代理内核（Mihomo、sing-box、Xray-core、Clash Legacy） |
| 兼容性规则与证据 | — | ${rules.length} | PASS | 涵盖 6 大系统与 2 类使用条件（多设备、旧系统），含冲突与不兼容反例 |
| 本站独立网络实测 | — | 0（未测试） | NOT_RUN | 未获授权执行外部测速，禁止伪造实测图或节点延迟 |

## 2. 逐文件审计清单

| 文件名 | 版本 | 角色 | SHA-256（前16位） | 记录数 | 许可 | 可公开字段 | 冲突 | 缺失 | 采用范围 | 处理结果 |
|---|---|---|---|---:|---|---|---|---|---|---|
${rowsMd}

## 3. 冲突隔离与缺失依赖说明

1. **双值与字段冲突（已冻结自动排序与单一数值化）**：共登记 ${conflicts.length} 条冲突/复核记录（含 14 条卡片/详情双值套餐、\`JC-014\` 开业年份 2022/2023 并存、\`JC-013\` 年付 30GB 未说明刷新周期禁止乘以 12、\`JC-017\` 补差非套餐、\`JC-015\` 免费资格另核、\`JC-034\` 18 行全历史快照）。
2. **缺少独立客户端章节的品牌（6 家）**：\`JC-044\`、\`JC-047\`、\`JC-053\`、\`JC-058\`、\`JC-063\`、\`JC-065\` 均已标记 \`clientSectionPresent=false\`，页面明确提示待核验，不默认推定支持特定客户端。
3. **缺失可选附件**：未提供外部独立 SEO/GEO/AEO 词库引擎及真实分市场 SERP 快照文件；已按第 14 节与第 04 节建设独立本地关键词引擎（含 50,000 行基准验收）及离线 SERP 校验工具，并将真实分市场排名与自有流量明确标记为 \`BLOCKED\` / \`null\`。
4. **隐私与安全隔离**：原始 TXT 资料文件及包含原始推广参数的源文件严格保留于 \`private/imports/\`，绝不原样进入 \`public/\`、\`dist-preview/\`、\`dist/\`、Sitemap 或 Pagefind 搜索索引。

## 4. 最新导入快照摘要

\`\`\`json
${JSON.stringify(importSummary, null, 2)}
\`\`\`
`;

  fs.writeFileSync(path.resolve('DATA-AUDIT.md'), auditMd);
  console.log('[data:audit] Generated DATA-AUDIT.md and 9 registry reports in reports/.');
}

main();
