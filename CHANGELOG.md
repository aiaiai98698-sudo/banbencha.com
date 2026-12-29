# CHANGELOG — 版本查 VersionCheck (`banbencha.com`) 变更日志

## v1.2.1 (2026-12-29) — 预防性 SEO/GEO/AEO V4.2 审计 P2 缺陷清零与永久门禁固化
- **修复 `ISS-001`（站内 `#fragment` 锚点 0 失效）**：在 `src/pages/kernels.astro` 内核速查表行绑定 `id={k.kernelId}`（解决 `/kernels/#xray-core` 3 处锚点缺失），并在 `scripts/links-graph.ts` / `scripts/links-audit.ts` 中永久固化 `brokenFragmentCount === 0` 门禁。
- **修复 `ISS-002`（141 篇 `Article`/`TechArticle` 补齐 `datePublished`）**：在 `src/layouts/BaseLayout.astro` 中输出真实 `datePublished` 并写入 `scripts/seo-audit.ts` 永久校验。
- **修复 `ISS-003`（`/tools/compatibility/` 无 JS 渐进增强实体直达链接）**：将 37 行静态规则底表中的系统与客户端渲染为静态 HTML `<a>` 链接，禁用 JS 下 `<main>` 可点击链接由 2 条增至 **76 条**，全站有效内链达 **10,665 条**（0 断链、0 失效锚点、0 孤页）。
- **修复 `OBS-003`**：在 `scripts/serve-preview.ts` 404 响应分支补齐 `X-Content-Type-Options: nosniff`。同口径 V4.2 复测 5 维度全部 21 项已判定项达 **100.0 分 PASS**（0 新增、0 回归）。

## v1.2.0 (2026-12-29) — P0 安全门面收口 + P1 交互工具升级与 Core Web Vitals 调优
- **P0 仓库安全与传播门面**：加固 `.gitignore`（隔离 `private/imports/`、`private/reports/`、`private/database/*.sqlite`、`dist-production/` 与 `dist-nopromo/`）；本地生成 5 张 `1200×630` 品牌蓝绿 OG 社交封面图（`public/og/*.png`）并接入全站 163 页 `og:image` / `twitter:card`；上线静态 RSS 2.0 订阅源（`/rss.xml`，15 篇核心研究与版本更新条目）并纳入 `seo:audit` 强校验。
- **P1 28 款全量版本时间线**：将官方版本发布记录由 19 条扩充至 **39 条**（覆盖 **28/28 客户端实体 100%** + 3 类活跃代理内核，`versions:diff` 扩展至 7 组官方跨版本对比）。
- **P1 高频转化与诊断交互升级**：打通 79 家品牌详情页与价格中心 → `/tools/cost/` 公开套餐参数一键预填联动（严格校验入参、零敏感信息，全站有效内链增至 **10,312 条**）；为 `/tools/compatibility/` 增加 6 组高频设备一键预设、默认前 6 条分页展开以及纯离线配置字段/协议最低内核版本诊断器（内置 URL/Token/UUID 隐私拦截）。
- **P1 Core Web Vitals 实验室优化与验证**：通过 `content-visibility: auto`、`decoding="async"` 与工具非阻塞 `requestAnimationFrame` 水合优化，使 `/tools/compatibility/` 初始 DOM 节点下降 41%（1,670 → 987），8 组桌面/移动真机跑分全部达成 **LCP ≤ 1,340 ms、CLS = 0、Post-FCP TBT = 0 ms、0 破图、0 无障碍结构缺陷**（`reports/LIGHTHOUSE-WEBVITALS.md`）。

## v1.1.3 (2026-12-29) — 120k+ 离线词库扩容、6 篇高意图独立入口页与 6 视口 E2E 升级
- **物理隔离 134,489 词离线词库（`private/reports/`）**：扩建 8 大方向词库（每方向 15,625–19,907 条，8/8 ≥15,000 PASS）与 16 个核心战略词（1,826–6,786 条，16/16 ≥1,000 PASS），严格 `duplicates === 0`、100% 未核验搜索指标为 `null`、0 跨页归属冲突，同步产出 `private/reports/KEYWORD-BENCHMARK-50K.json`（50,000 行 1.81s PASS）。
- **新增 6 篇高意图零冲突独立入口页（157 → 163 页）**：上线 `/articles/mihomo-vs-sing-box/`（2,954 字）、`/articles/x64-vs-arm64-client-packages/`（3,101 字）、`/articles/subscription-formats-yaml-json-base64/`（3,020 字）、`/articles/tun-mode-vs-system-proxy/`（4,694 字）、`/articles/proxy-protocols-vless-trojan-hysteria2-ss/`（3,619 字）与 `/articles/cfw-to-mihomo-singbox-migration/`（3,164 字），并补深 `/guides/rollback/`（1,847→4,047 字）、`/pricing/`（256→1,216 字+3 FAQ）与 `/versions/`（52→781 字+2 FAQ）；全部同步接入 XML/HTML 网站地图、父级专题内链、逐字同步 `FAQPage` 与 Pagefind（**161 页 / 48,525 词**），有效内链增至 **9,596 条**，核心导航点击深度全部 `≤ 1`。
- **6 视口真机 E2E 与无推广独立索引验证**：将 Playwright E2E 升级为 `360/390/768/1280/1440/1920px` 六视口 0px 溢出 + 全可见图片完整解码检查 + 10 词/特殊字符/空查询搜索验收，并通过 `PROMO_ENABLED=false` 独立构建与独立 Pagefind 索引隐私审计（183 文件，0 违规）。

## v1.1.2 (2026-12-29) — V4.3-Strict 全站严格模式治理与第 26 章全量报告闭环
- **去重与反模板套壳（0 违规）**：重构品牌详情（`src/pages/brands/[slug].astro`）、客户端详情（`src/pages/clients/[slug].astro`）、平台专题（`src/pages/platform/[slug].astro`）、评测中心与目录页正文及 FAQ，抽取每家品牌独有摘录字段，使全站 157 页跨页重复正文段落由 70 条降至 **0 条**，中文 5-gram Jaccard ≥ 0.80 页对由 14 对降至 **0 对**（全站最高仅 `0.5867`）。
- **表内常量列全量清理（19 → 0）**：在首页、推荐、对比、月付、年付、备用、价格中心、版本库、客户端目录、品牌目录与版本对比页中将全表固定基准日/未测试说明统一上移至表前提示框，并以精确报价分支编号、差异化实体链接或真实多状态字段替换常量列。
- **目录与中心枢纽深度扩容**：将 `/articles/`（251→1,196 字）、`/brands/`（58→1,278 字）、`/clients/`（207→1,099 字）与 `/research/`（108→1,075 字）四个一级索引枢纽全部扩写至 1,000+ 纯正文汉字，Pagefind 词库增至 **43,908 词**，有效内链增至 **9,112 条**。
- **自动化门禁与第 26 章完整报告**：新增 `audit:v43`、`pages:queries`、`pages:ownership` 并纳入 `release:check`，同步产出 `PAGE-AUDIT.csv`、`PAGE-DEPTH-MANIFEST.csv/.json`、`PAGE-DECISIONS.csv`、`PROTECTION-LEVELS.csv`、`PAGE-QUERIES.csv`、`PAGE-OWNERSHIP.csv`、`PAGE-OPPORTUNITIES.csv`、`CONTENT-PLAN.csv`、`CONTENT-STATUS.csv`、`CONTENT-GAP-REPORT.csv`、`PILLAR-LINK-REPORT.json/.csv`、`SEO-AUDIT.json/.md`、`ANSWER-REGISTRY.json`（438 条）、`RESEARCH-MANIFEST.json`、`INTERNAL-LINK-OPPORTUNITIES.csv`、`CHANGE-IMPACT.json` 与 `ROLLBACK.md`；`astro check && tsc --noEmit` 实现 **0 errors / 0 warnings / 0 hints**。

## v1.1.1 (2026-12-29) — 深度扩容、100% 客户端规则覆盖与可视化图表升级
- **全站内容深度达标**：深化 A/B/C 全部薄弱专题与 5 篇独立文章，全部 24/24 专题均超过 `S+` (≥4,000)、`S` (≥2,500)、`A` (≥1,800) 纯正文汉字门槛，Pagefind 索引词库由 29,045 词增长至 **42,893 词**，站内有效内链增至 **9,034 条**（0 断链 0 孤页）。
- **兼容规则与词库扩容**：兼容性规则从 16 条扩展至 **37 条**（覆盖全部 **28/28** 客户端实体 100%），官方版本时间线扩充至 **19 条**；授权词库抽取品牌数据库补充意图与套餐词条后由 2,339 增至 **8,390 条**（0 冲突、100% 未知搜索量留 `null`）。
- **数据可视化与移动端修复**：依据《机场品牌图表样式 V4.1》上线 G07、G12、G13 深色观测面板 SVG 图表（零虚构测速）；修复 `<1024px` 断点 `.content-grid` 的 `minmax(0, 1fr)` 溢出问题，通过 5 核心内页 1280px/390px 真浏览器 0px 溢出复验；消除 Astro 5 Content Collections 弃用提示。

## v1.1.0 (2026-12-29) — 方案 A 新站工程全量落地（本地私有预览交付）
- **Phase 00**：完成空工作区与 9 份授权源资料指纹审计、隔离暂存与 `DATA-AUDIT.md` 生成。
- **Phase 01**：冻结方案 A V1.1 视觉系统与 24 个正式专题矩阵，完成定制 3D 风格矢量配图资产。
- **Phase 02**：建立 31 表本地 SQLite 存储与 Zod 结构校验，100% 对账导入 79 家品牌（34 推广 / 45 中立）、560 套餐行、716 报价分支、28 客户端、4 代理内核、11 条版本记录、16 条兼容性规则与 18 项冲突复核记录。
- **Phase 03–04**：落地 1:1 复刻视觉首页、全部 24 个正式专题页、79 家品牌档案页、28+2 客户端与内核详情页、5 篇深度文章、全套合规与 404/Sitemap 页面，以及单页 27,000+ 有效汉字的 S++ 16 章研究支柱（`/research/client-compatibility/`）与可复算覆盖率数据集。
- **Phase 05**：上线 4 大本地交互工具（版本兼容性查询器、Version Diff、费用试算、流量倍率计算）、独立本地关键词引擎（2,339 条真实词条 + 50,000 行性能基准通过）及 `PROMO_ENABLED=false` 无推广回归验证。
- **Phase 06–07**：完成私有预览静态构建、Pagefind 索引、30 项强制反例自动化单测、全链路 SEO/内链/隐私审计、5 档响应式真浏览器 E2E 验收与轻量纯净源码 ZIP 交付。
