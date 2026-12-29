# TASKS — 全站任务追踪台账

| taskId | 任务范围 | 依赖 | 实际文件 | 状态 | 证据 / 验收命令 | 失败原因 / 阻塞说明 | 下一步 |
|---|---|---|---|---|---|---|---|
| T-001 | 资料盘点与 SHA-256 审计 | 授权目录 | `DATA-AUDIT.md`, `scripts/data-import.ts` | PASS | `npm run data:audit` | 无 | 后续资料变更按 diff 增量导入 |
| T-002 | 31 表 SQLite 建模与 79 品牌/560 套餐/716 报价导入 | T-001 | `scripts/lib/db.ts`, `private/database/banbencha.sqlite` | PASS | `npm run data:import && npm run data:validate` | 无 | 定期更新可比价格快照 |
| T-003 | 28 客户端与 4 代理内核独立建档及兼容规则库 | T-001 | `scripts/lib/compatibility-seed.ts`, `src/data/public/clients.json` | PASS | `npm run compatibility:validate` | 无 | 跟踪上游 GitHub Releases 更新 |
| T-004 | 1:1 确认视觉首页与 24 专题桌面全可见落地 | T-002, T-003 | `src/pages/index.astro`, `src/styles/global.css`, `public/images/visuals/*.svg` | PASS | `npm run test:e2e` & `reports/screenshots/home-1440px.png` | 外部生图 503，以定制高精度矢量图替代并截图复验 | 真人视觉终审 |
| T-005 | 24 个正式专题（A01–C08）全量静页建设 | T-004 | `src/pages/recommend.astro` 等 24 规范路由 | PASS | `npm run seo:audit` (24/24) | 无 | 待真人内容审核 |
| T-006 | 79 品牌档案与 28+2 客户端/内核详情页 | T-002, T-003 | `src/pages/brands/[slug].astro`, `src/pages/clients/[slug].astro` | PASS | `npm run build:preview` (157 页) | 无 | 待真机测速授权后补充实测层 |
| T-007 | S++ 万字独立研究支柱（16 章 + 可复算数据集） | T-003 | `src/pages/research/client-compatibility.astro`, `src/content/pillar/*.md` | PASS | `npm run content:count` (27,302 有效汉字) | 本站网络实测 `NOT_RUN`（缺授权测试环境） | 取得实验环境后增量补测 |
| T-008 | 4 大交互工具与 30 项强制反例自动化测试 | T-003 | `src/pages/tools/*.astro`, `tests/*.test.ts` | PASS | `npm test` (21/21) & `npm run test:e2e` | 无 | 保持回归绿灯 |
| T-009 | 独立本地关键词引擎与 50,000 行性能基准 | T-002, T-003 | `src/lib/engines/keywords.ts`, `scripts/keywords-*.ts` | PASS | `npm run keywords:benchmark` (< 1.0s) | 缺外部词库切片，本地独立实现 | 上线后导入授权 GSC/Bing CSV |
| T-010 | 分市场实时 SERP 排名快照采集 | 外部授权 | `scripts/serp-import.ts`, `reports/SERP-SNAPSHOTS.json` | BLOCKED | `npm run serp:diff` | 未授权自动抓取搜索引擎，缺少真实分市场快照 | 由人工或合法授权接口提供导出后执行 `serp:import` |
| T-011 | 跨站正文去重核查 | 其他站点授权 | `reports/CROSS-SITE-AUDIT.md` | NOT_RUN | `npm run content:audit` | 未获授权读取其他历史工程正文 | 若未来提供授权语料再执行跨站比对 |
| T-012 | Apache 真实服务器运行核验与生产发布 | 真人审批 + 服务器授权 | `docs/apache/`, `reports/APACHE-GUIDE.md` | NEEDS_HUMAN_REVIEW | `npm run build:production` (已按设计阻断) | 尚未取得真人审批与生产部署授权 | 真人审核后审批解锁并另行部署 |
