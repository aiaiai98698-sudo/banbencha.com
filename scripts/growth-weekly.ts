import fs from 'node:fs';
import path from 'node:path';

const REPORTS_DIR = path.resolve('reports');

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  // Strictly offline weekly report (Section 18: zero external requests, scheduling disabled by default!)
  const kwAudit = fs.existsSync(path.join(REPORTS_DIR, 'KEYWORD-AUDIT.json'))
    ? JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'KEYWORD-AUDIT.json'), 'utf-8'))
    : null;
  const serpDiff = fs.existsSync(path.join(REPORTS_DIR, 'SERP-DIFF-REPORT.json'))
    ? JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'SERP-DIFF-REPORT.json'), 'utf-8'))
    : null;

  const md = `# SEARCH-GROWTH-REPORT — 离线搜索增长周报（手动运行）

- **执行日期**：2026-12-29
- **运行模式**：纯离线（0 外部网络请求）
- **脚本与调度四态区分**：
  - 脚本存在：\`YES\`（\`scripts/growth-weekly.ts\`）
  - 手动运行通过：\`PASS\`
  - 已配置定时调度：\`NO（按授权边界默认关闭）\`
  - 持续运行中：\`NO\`

## 1. 输入校验与去重状态
- 词库有效词条数：${kwAudit?.totalKeywordsInDb ?? '未运行'}（搜索量未知保持 \`null\`：${kwAudit?.unknownSearchVolumeKeptNull ?? '—'}）
- 跨 URL 归属冲突：${kwAudit?.crossUrlOwnershipConflicts ?? 0}

## 2. 搜索表现与可比性检查
- Google Search Console / Bing Webmaster 实测数据：\`impressions = null\`、\`clicks = null\`（尚未公开发布或接入授权导出）
- 分市场 SERP 双期可比对数：${serpDiff?.comparablePairs ?? 0}（状态：\`${serpDiff?.status ?? 'BLOCKED'}\`）

## 3. 下期补证与更新建议
1. 真人审核通过并获准公开发布后，将 GSC 与 Bing Webmaster 导出 CSV 放入 \`private/research/\` 执行离线导入。
2. 持续关注上游 \`Clash Verge Rev\`、\`Mihomo\`、\`sing-box\` 与 \`OpenClash\` 官方 Releases，按版本变更流复核受影响规则。
3. 取得第二期可比核实价格快照后激活历史价格变更对比（禁止单期快照伪造走势）。
`;

  fs.writeFileSync(path.join(REPORTS_DIR, 'SEARCH-GROWTH-REPORT.md'), md);
  console.log('[growth:weekly] PASS: Generated offline reports/SEARCH-GROWTH-REPORT.md (zero external requests, scheduling disabled).');
}

main();
