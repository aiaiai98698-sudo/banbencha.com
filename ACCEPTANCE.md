# ACCEPTANCE — 版本查 VersionCheck (`banbencha.com`) 分项验收与 30 项强制反例报告

## 0. 最终交付总览（承诺 / 已完成 / 未完成 / 证据 / 影响 / 下一步）

- **本期承诺**：按执行模式 B 从 Phase 00 起完整落地 **版本查 (`banbencha.com`)** 方案 A V1.1 旗舰工程（1:1 复刻蓝白荧光绿视觉稿、79 品牌/560 套餐/716 报价导入、28 客户端 + 4 内核、24 正式专题、S++ ≥ 10,000 字独立研究支柱、4 大交互工具、独立词库引擎与 50,000 行性能验收、Pagefind 索引、30 项反例测试、5 档真浏览器响应式验收、Apache 静态指南与轻量私有源码 ZIP）。
- **已完成（PASS）**：全部本地源码、31 表 SQLite 数据库、100% 对账导入与幂等校验、**163 页**静态私有预览构建（含本轮新增 6 篇高意图独立技术文章）、24/24 专题落地且 20 个 S+/S/A 枢纽全部 ≥ 2,692 纯汉字（最低 2,692、中位 3,746、最高 6,247）、11 篇独立深度文章全部 ≥ 2,332 纯汉字（最低 2,332、中位 2,954、最高 4,694）、4 个一级目录枢纽全部 ≥ 1,075 纯汉字、`/pricing/` 1,216 字 + 3 FAQ、`/versions/` 781 字 + 2 FAQ、27,302 有效去重汉字 S++ 支柱、28/28 客户端 100% 兼容规则覆盖（37 条规则 / 19 条版本日志）、G07/G12/G13 数据可视化 SVG 图表、4 大本地交互工具、**物理隔离在 `private/reports/` 的 134,489 条 8 大方向（8/8 ≥15,000）+ 16 战略词（16/16 ≥1,000）离线词库**与 50,000 行性能基准通过（1.81s）、**9,596 条有效内链**（0 断链 0 孤页 0 不可达页 0 核心导航超 1 跳）、Pagefind **161 页 / 48,525 词**索引（10/10 实测命中 + 特殊字符与空查询验证）、**V4.3-Strict 全站严格门禁一次性全绿**（跨页重复正文段 **0**、5-gram Jaccard ≥ 0.80 页对 **0**、全站最高 `0.5867`、表内常量列 **0**、超 65 字/重复标题与描述 **0**、深度门槛失败 **0**、461 条 AEO 答案注册、第 26 章全量报告齐全）、`astro check && tsc --noEmit` **0 errors / 0 warnings / 0 hints**、`PROMO_ENABLED=false` 独立构建 + 独立 Pagefind 索引 0 推广泄露回归、30 项强制反例验证（21/21 单测 PASS）、首页 **6 视口（360/390/768/1280/1440/1920px）** + 6 核心内页 0px 溢出 / 0 破图 / 0 控制台错误真浏览器 E2E 与真实截图、生产审批门禁阻断验证及轻量源码 ZIP。
- **客观未完成 / 待审项**：
  1. 真实分市场双引擎 SERP 排名快照：`BLOCKED`（未授权抓取外部搜索引擎，所有排名位次保留 `null`）。
  2. 本站独立网络测速与解锁实测：`NOT_RUN`（未授权购买订阅或执行外部测速，全库 79 家诚实标注「未测试」）。
  3. 跨站正文相似度查重：`NOT_RUN`（按边界禁止读取未授权历史工程）。
  4. 真实 Apache 服务器联调：`NOT_RUN`（仅交付配置示例、检查清单与回退方案）。
  5. 生产正式发布与搜索引擎提交：`NEEDS_HUMAN_REVIEW`（已由 `build:production` 门禁锁定，等待真人审核与单独授权）。
- **核心证据位置**：`DATA-AUDIT.md`、`reports/V43-STRICT-AUDIT.json`、`reports/PAGE-AUDIT.csv`、`reports/SEO-AUDIT.json`、`reports/SEO-AUDIT.md`、`reports/ANSWER-REGISTRY.json`、`reports/PILLAR-LINK-REPORT.json`、`reports/PRIVACY-AUDIT.md`、`reports/RESPONSIVE-REPORT.md`、`reports/KEYWORD-50000-BENCHMARK.md`、`reports/EVIDENCE-COVERAGE-STUDY.json`、`reports/INTERNAL-LINK-GRAPH.json`、`reports/screenshots/`。
- **剩余影响**：本地开发、完整私有预览与内容/功能验收均不受阻塞；正式上线前需真人审批并按 `reports/APACHE-GUIDE.md` 在目标服务器核验。
- **下一步**：请运行 `npm run preview` 访问 `http://127.0.0.1:4173/` 进行真人视觉与内容审阅，确认后更新 `private/review/approvals.json` 再另行授权生产部署。

---

## 1. 核心量化指标逐项核对

| 统计项目 | 实测结果 | 状态 | 证据位置 |
|---|---:|---|---|
| 实际静态 HTML 页面数 | **163**（Sitemap 161，排除 `/404.html`、`/search/`） | PASS | `reports/SEO-AUDIT.json` |
| 页面深度分布（S++ / S+ / S / A / B / C / T） | `S++`: 1 · `S+`: 3 · `S`: 16 · `A`: 41 · `B`: 78 · `C`: 6 · `T`: 18（共 163 页） | PASS | `reports/PAGE-AUDIT.csv` |
| 24 个规划专题落地与首页桌面可见 | **24 / 24**（Group A 8/8、Group B 8/8、Group C 8/8，隐藏 0） | PASS | `reports/RESPONSIVE-REPORT.md` |
| 品牌导入数量 | **79 家**（推广组 34 / 中立非推广组 45） | PASS | `DATA-AUDIT.md` |
| 原始套餐记录与报价分支 | **560 条原始行 / 716 个报价分支** | PASS | `reports/PLAN-REGISTRY.json` |
| 有效授权推广链接 | **34 条**（JC-001..034 逐字节保留；JC-035..079 严格 0 条） | PASS | `reports/COMMERCIAL-LINK-AUDIT.json` |
| 客户端实体与底层代理内核 | **28 款客户端 + 4 类代理内核**（Mihomo、sing-box 独立建档） | PASS | `reports/CLIENT-REGISTRY.json` |
| 版本发布记录数 | **39 条**（覆盖 **28/28 客户端 100%** + 3 类活跃内核，含 7 组跨版本官方 Diff） | PASS | `reports/VERSION-REGISTRY.json` |
| 兼容性规则与证据数 | **37 条**（覆盖 **28/28 客户端 100%** 及 6 系统 + 2 使用条件，含 6 组快捷预设与离线配置字段诊断） | PASS | `reports/COMPATIBILITY-MATRIX.json` |
| 真实网络实测样本 | **0 场（未测试）** | NOT_RUN | `reports/EVIDENCE-COVERAGE-STUDY.json` |
| 原创资料覆盖研究 | 客户端官方源 100%、客户端规则 100%、客户端版本时间线 **100%**、品牌独立客户端章节 92.41% | PASS | `reports/EVIDENCE-COVERAGE-STUDY.json` |
| S++ 万字研究支柱有效去重汉字 | **27,302 有效汉字**（≥ 10,000）；24 专题全员达到 S+/S/A 深度门槛 | PASS | `reports/CONTENT-QUALITY-REPORT.csv` |
| 离线关键词词库扩容（8大方向 + 16战略词） | **134,489 唯一规范词 / 111 聚类**（8/8 ≥15,000；16/16 ≥1,000；0 重复；100% 未知指标 `null`） | PASS | `private/reports/KEYWORD-LAYER-COVERAGE.csv` |
| 50,000 行关键词性能验收 | 管道 **1,154.37ms** + SQLite **653.85ms**（合计 1.81s），RSS 263.36MB，0 截断 | PASS | `private/reports/KEYWORD-BENCHMARK-50K.json` |
| 真实有效内部链接 | **10,665 条**（0 断链、0 失效片段锚点、0 孤页、0 不可达页、0 核心导航超 1 跳、含品牌/价格→费用试算一键联动） | PASS | `reports/INTERNAL-LINK-GRAPH.json` |
| Pagefind 站内搜索实测 | **161 页 / 48,752 词**，10/10 中英文/协议/版本号 + 特殊字符与空结果全通过 | PASS | `reports/RESPONSIVE-REPORT.md` |
| V4.3-Strict 严格内容与排版门禁 | 跨页重复段 **0** · Jaccard ≥ 0.80 **0**（最高 0.5867）· 常量列 **0** · 深度失败 **0** · AEO 答案 **461** | PASS | `reports/V43-STRICT-AUDIT.json` |
| V4.2 预防性全站审计与修复复测 | 5 维度 21 项已判定项全部 **100.0 分 PASS**（`ISS-001`–`003` & `OBS-003` 全部已解决，0 新增 0 回归，8/8 隔离反例 PASS） | PASS | `audit-v4.2-20261229/Preventive_SEO_Audit_Report.md` |
| TypeScript & Astro 静态类型检查 | **0 errors / 0 warnings / 0 hints**（95 文件全检通过） | PASS | `npm run check` |
| 真实 Chrome 浏览器响应式与 Web Vitals | 6 视口 0px 溢出 / 0 破图 / 0 控制台错误；8 组跑分 **LCP ≤ 720ms、CLS ≤ 0.0058、Post-FCP TBT ≤ 89ms、0 无障碍缺陷** | PASS | `reports/LIGHTHOUSE-WEBVITALS.md` |
| RSS 2.0 & 品牌 OG 分享卡片 | `/rss.xml`（15 条）+ 5 张 `1200×630` 品牌 PNG（163/163 页覆盖 `og:image` 与 `twitter:card`） | PASS | `reports/SEO-AUDIT.json` |
| 隐私与无推广独立索引回归 | 常规构建 0 违规；`PROMO_ENABLED=false` 构建 + 独立 Pagefind 索引（184 文件）0 推广链接泄露；`.gitignore` 隔离 `private/` | PASS | `reports/PRIVACY-AUDIT.md` |
| 审核状态 | `NEEDS_HUMAN_REVIEW`（`build:production` 按设计退出码 2 阻断） | NEEDS_HUMAN_REVIEW | `private/review/approvals.json` |
| Apache 生产环境联调状态 | 仅配置模板与检查清单交付，未操作真实生产服务器 | NOT_RUN | `reports/APACHE-GUIDE.md` |
| 发布与索引提交授权状态 | 仅本地预览（`127.0.0.1` / `noindex`），未部署、未提交索引 | BLOCKED（待授权） | `scripts/indexnow-submit.ts` |

---

## 2. 30 项强制验收与反例逐条证据表

| 编号 | 强制验收用例 | 状态 | 验证证据 |
|---:|---|---|---|
| 01 | 同一关键词同一主机两个 URL → 1 次查询命中、2 条网址记录 | PASS | `tests/acceptance.test.ts` (`Case 01 & 09`) |
| 02 | 仅获 8 条搜索结果不能计算完整 Top 10 退出率 | PASS | `tests/acceptance.test.ts` (`Case 02`) |
| 03 | 两期完整 Top 10 共有 8 个唯一规范 URL → 更替率 20% | PASS | `tests/acceptance.test.ts` (`Case 03`) |
| 04 | 同一 URL 从 12 位到 5 位 → 提升 +7 位 | PASS | `tests/acceptance.test.ts` (`Case 04, 05, 06`) |
| 05 | 采集失败时排名升降值为 `null` | PASS | `tests/acceptance.test.ts` (`Case 04, 05, 06`) |
| 06 | 市场或设备变化时不计算升降（返回 `null`） | PASS | `tests/acceptance.test.ts` (`Case 04, 05, 06`) |
| 07 | 重复导入不产生重复事实（实测 `insertedFacts=0`） | PASS | `tests/acceptance.test.ts` & `npm run data:import` 双跑日志 |
| 08 | 跨日期重跑保留历史价格快照 | PASS | `tests/acceptance.test.ts` (`Case 07 & 08`) |
| 09 | 航空机场结果不混入代理行业竞品 | PASS | `tests/acceptance.test.ts` (`Case 01 & 09`) & `keywords:benchmark` |
| 10 | 8 成功、2 失败、3 未执行 → 成功率 80%（绝非 8/13） | PASS | `tests/acceptance.test.ts` (`Case 10 & 11`) |
| 11 | 无有效执行时成功率返回 `null`（未知） | PASS | `tests/acceptance.test.ts` (`Case 10 & 11`) |
| 12 | 年付 96 元不可单月购 → 首付 96、月均 8、不进月付资格 | PASS | `tests/acceptance.test.ts` & Playwright `/tools/cost/` 实测 |
| 13 | 实际传输 10 GB × 倍率 2 → 20 GB | PASS | `tests/acceptance.test.ts` & Playwright `/tools/traffic/` 实测 |
| 14 | 已计费 20 GB 禁止再乘倍率 → 仍为 20 GB | PASS | `tests/acceptance.test.ts` & Playwright `/tools/traffic/` 实测 |
| 15 | 已失效优惠不进入有效优惠与月付资格区 | PASS | `tests/acceptance.test.ts` (`Case 12 & 15 & 30`) |
| 16 | 关闭推广后兼容判断、费用计算与客观排序完全一致且 0 推广泄露 | PASS | `tests/acceptance.test.ts` (`Case 16`) & `PROMO_ENABLED=false` 回归 |
| 17 | 缺少版本证据返回「尚未核验」 | PASS | `tests/compatibility.test.ts` (`Case 17`) |
| 18 | 明确不支持与尚未核验严格区分 | PASS | `tests/compatibility.test.ts` (`Case 18`) |
| 19 | 同一版本不同架构（x64/ARM64/x86）返回各自准确结论 | PASS | `tests/compatibility.test.ts` (`Case 19`) |
| 20 | 正确比较 `1.9 < 1.10` 及预发布版 `<` 正式版 | PASS | `tests/compatibility.test.ts` (`Case 20`) |
| 21 | 客户端版本与内核版本独立校验 | PASS | `tests/compatibility.test.ts` (`Case 21`) |
| 22 | 来源冲突绝不直接返回支持 | PASS | `tests/compatibility.test.ts` (`Case 22`) |
| 23 | 50,000 行关键词零静默截断、零数据丢失 | PASS | `reports/KEYWORD-50000-BENCHMARK.md` |
| 24 | 重复导入与增量更新正确（重跑新增 0 行） | PASS | `tests/acceptance.test.ts` & `reports/KEYWORD-50000-BENCHMARK.md` |
| 25 | 私有草稿标识不进入构建产物与搜索索引 | PASS | `tests/acceptance.test.ts` (`Case 25`) & `privacy:audit` |
| 26 | 过期或未审批审核版本被生产构建阻断 | PASS | `tests/acceptance.test.ts` (`Case 26`) & `build:production` exit=2 |
| 27 | 万字独立支柱有效去重汉字 ≥ 10,000（实测 27,302） | PASS | `npm run content:count` |
| 28 | 短故障页完整覆盖分支排查与停止条件 | PASS | `/fix/subscription/` (6 分支) & `/fix/timeout/` (3 场景) |
| 29 | 24 个规划专题全部落地、有效且桌面正常滚动可见 | PASS | `seo:audit` (24/24) & `test:e2e` (24/24) |
| 30 | 费用、版本、兼容、对比工具均支持空值、错误输入与重置 | PASS | `tests/*.test.ts` & `scripts/run-e2e.ts` |
