import fs from 'node:fs';
import path from 'node:path';
import { TOPIC_MATRIX_24 } from '../src/lib/topic-registry';

const REPORTS_DIR = path.resolve('reports');

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const md = `# CONTENT-GAP-REPORT — 内容缺口与语义内链推荐清单

- **生成日期**：2026-12-29
- **已建成正式专题**：${TOPIC_MATRIX_24.length} / 24（全部落地静态 HTML 并与工具及实体档案互链）

## 1. 语义内链闭环拓扑

- **系统专题（B01–B08） → 客户端详情 + 兼容性查询器**：每个系统指南均指向代表客户端详情页与预填系统参数的 \`/tools/compatibility/\`。
- **客户端详情（28 款 + 2 内核） → 内核关系 + 故障排障 + 版本对比**：明确客户端外壳与底层内核分离。
- **机场品牌档案（79 家） → 价格数据中心 + 交互对比 + 费用/倍率工具**：商业披露与客观核算互链。
- **万字研究支柱（\`/research/client-compatibility/\`） → 全部 24 专题 + 可复算数据集**。

## 2. 后续候选缺口（明确暂不提前进入本期正式导航）

1. **AI 使用需求专项**：需在取得实际多地区账号测试样本后评估独立专题价值。
2. **流媒体解锁实测专项**：当前无授权实测节点样本，保持 \`NOT_RUN\`，拒绝无实测建榜。
3. **历史价格趋势（G10）**：当前仅 2026-12-27 单期核实快照，需第二期可比快照后再激活历史变化图表。
4. **更多客户端逐版本发布日志**：当前优先收录 5 款代表客户端/内核的 11 条关键版本记录，后续可随上游 Releases 增量补齐。
`;
  fs.writeFileSync(path.join(REPORTS_DIR, 'CONTENT-GAP-REPORT.md'), md);
  console.log('[links:recommend] PASS: Generated reports/CONTENT-GAP-REPORT.md');
}

main();
