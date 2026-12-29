# 预防性 SEO、GEO 与 AEO 全站审计报告（V4.2 只读独立审计）

---

## 第一屏｜执行摘要与发布审核建议

| 审计要素 | 实测记录 |
|---|---|
| **审计目标** | **版本查 VersionCheck**（正式规划域名：`https://banbencha.com/`，`siteId=banbencha`） |
| **审计场景** | 上线前全站预防性审计（本地静态私有预览产物 `dist-preview/` + 本地预览服务 `http://127.0.0.1:4173/`） |
| **目标市场与语言** | 简体中文（`zh-CN`）：P0 Bing 中国大陆简体中文、Google 全球简体中文；P1 香港/新加坡/台湾；P2 美/日/马（桌面与移动分列） |
| **审计时间与时区** | 初审 `2026-12-29 23:13 (UTC+8)` · **同口径修复复测 `2026-12-29 23:22:24–23:23:12 (UTC+8)`** |
| **审计者与工具** | AI 独立审计助手（Antigravity）；工具：Node.js `v24.11.1` + Cheerio `1.x` 静态解析 + Playwright `1.49.1`（系统 Chromium 无头验证） |
| **文件指纹（SHA-256 前 16 位）** | `package.json`=`f98299aeba5a13ca` · `dist-preview/index.html`=`5933cd6214c33f0b` · `sitemap.xml`=`e7fcaeff828de519` · `robots.txt`=`213808bc33420261` · `通用机场品牌数据库 V4.1.1`=`550d10ab61a12f1f` |
| **实际覆盖范围** | 已知 URL **163** 条 → 全量静态 HTML 解析 **163/163 (100%)** · 真实 Chrome 分层浏览器验证 **35/163 (21.5%，覆盖全部模板与 24 专题)** · 线上生产实测 **0/163 (NOT_RUN)** |
| **修复复测结论（同环境同口径）** | **新增：0 件 · 回归：0 件 · 已解决：3 件 P2 + 1 件观察项（`ISS-001`、`ISS-002`、`ISS-003`、`OBS-003`）· 仍存在（上线前人工确认）：1 件（`ISS-004`）· 无法复测（外部客观缺口）：6 项** |
| **当前残余风险统计** | **P0 严重故障：0 件 · P1 高风险：0 件 · P2 本地代码失败项：0 件 · P2 上线切换人工确认项：1 件（`ISS-004`）** |
| **客观受阻 / 未执行项** | `M07` 跨站历史正文比对（`NOT_RUN`）、`E02` 自有授权网络实测（`NOT_RUN`）、`G03` 外部 AI 平台引用观测（`BLOCKED`）、`T03` 真实生产 Apache 响应验证（`NOT_RUN`）、`T04` 线上真实用户 RUM/CrUX 数据（`BLOCKED`）、`T05` GSC/Bing 站长平台真实搜索表现（`NOT_RUN`） |
| **内部百分制综合总分** | **待补证**（全部 5 个维度**已判定项观察分均已达到 100.0 / 100.0**；因存在 7 项外部 `NOT_RUN`/`BLOCKED`/`NEEDS_HUMAN_REVIEW`，按第 11 节红线不出伪综合总分） |
| **是否建议进入人工发布审核** | **建议进入人工发布审核**：全部已判定技术、SEO、GEO、AEO、品牌对账与商业隔离检查项均 **100.0 分 PASS**（P0 = 0、P1 = 0、本地 P2 失败 = 0），且 `ISS-001`/`ISS-002` 已固化进自动化 CI 回归门禁。**声明：本审计建议绝不构成正式上线、公开发布或提交索引授权。** |

> **纯只读边界声明**：本次审计严格遵守 V4.2 第 02 节执行边界，**未修改任何项目源码、数据、配置、缓存、推广状态或构建产物**，未安装依赖、未执行写入型脚本、未部署、未提交索引。所有独立明细与脱敏证据保存在独立目录 `audit-v4.2-20261229/`。

---

## 一、审计范围、输入对照与局限性

1. **已核验来源并集（去重口径保留协议/主机/斜杠/有意义查询）**：
   - 本地构建 HTML（`dist-preview/**/*.html`）：**163** 条唯一规范路由。
   - XML 网站地图（`dist-preview/sitemap.xml`）：**161** 条（按规范准确排除 `/404.html` 与 `/search/`；`sitemapOnlyNotBuilt = 0`，`builtNotInSitemap = 0`）。
   - HTML 网站地图（`dist-preview/sitemap/index.html`）：**161** 条有效内部静态链接。
   - RSS 2.0 订阅源（`dist-preview/rss.xml`）：**15** 篇研究与版本更新条目 + 频道根链接。
   - 浏览器真机分层抽样（`http://127.0.0.1:4173/`）：**35** 页（超过 30 页基线，覆盖全站全部 14 类页面模板、全部 24 个规划专题、S++ 万字支柱、主推品牌 `/brands/guangsuyun/`、中立品牌 `/brands/jc-035/` 与缺客户端章节样本 `/brands/jc-044/`、代表客户端/内核、新文章、核心工具与 `/search/`），完整清单见 `BROWSER-SAMPLE-35.csv`。
   - 品牌数据库专项基准：`private/imports/通用机场品牌数据库_V4.1.1_项目方核实通过版.txt`（原始基准 79 家 / 34 推广 / 45 中立 / 560 套餐 / 716 报价分支）。
   - 已有可比基线参考：本项目最近一次构建产物与 `reports/LIGHTHOUSE-WEBVITALS.md`（实验室跑分）。
2. **覆盖率统计（单地址多来源仅计一次）**：
   - 已知 URL 总数：**163**；可读：**163**；静态全量已查：**163**；解析成功：**163**；解析失败：**0**；浏览器真机验证：**35 / 35 PASS**；线上生产验证：**0（NOT_RUN）**。
3. **审计局限与抽样声明**：
   - 35 页浏览器渲染核验结论**仅覆盖所列 35 个抽样地址与 6 档视口**，未抽样的其余品牌与客户端详情页仅通过 100% 静态 HTML / JSON-LD / 链接图 / 5-gram 检查覆盖（全模板抽样无重复异常，未触发扩查）。
   - 无真实生产服务器、无线上真实用户 CrUX/RUM 样本、无 GSC/Bing 站长导出、无外部 AI 平台引用记录、无跨站历史工程授权正文；上述缺失均诚实记为 `NOT_RUN` 或 `BLOCKED`，绝不记为 0 或推演替代。

---

## 二、冻结检查体系、维度覆盖率与内部观察分

依据第 11 节规则，在计分前冻结 28 项 Check ID、所属唯一维度与权重。单项得分 ＝ `PASS / (PASS + FAIL)`；维度观察分 ＝ 已判定项等权均值 × 100；维度覆盖率 ＝ `已判定项数 / 全部适用计划项数`（`BLOCKED`、`NOT_RUN`、`NEEDS_HUMAN_REVIEW` 均保留在分母）。

| 维度（权重） | 冻结 Check IDs | 已判定 / 适用总数 | 维度覆盖率 | 初审观察分 | 复测观察分 | 状态与复测变化说明 |
|---|---|---:|---:|---:|---:|---|
| **1. 抓取与索引 (25)** | `C01, C02, C03, C04, C05` | 4 / 5 | **80.0%** | 95.0 | **100.0** | `C05` 由 4/5 升至 **5/5 PASS**（`/tools/compatibility/` 无 JS 链接 2→76）；`C01` 待上线切换复核 (`ISS-004`) |
| **2. 跨站与商业合规 (25)** | `M07, B01, B02, B03` | 3 / 4 | **75.0%** | 100.0 | **100.0** | `B01/B02/B03` 全部 PASS（34/34 精确一致、45/45 零推广）；`M07` `NOT_RUN` |
| **3. 内容与 GEO (20)** | `M01, M02, M03, M04, M05, M06, G01` | 7 / 7 | **100.0%** | 99.8 | **100.0** | `M03` 3 处 `#xray-core` 失效锚点已清零（`0/10,665` 边），全 7 项 100% PASS |
| **4. 信任与证据 (15)** | `E01, E02, E03` | 2 / 3 | **66.7%** | 100.0 | **100.0** | `E01/E03` 全部 PASS；`E02` 自有网络实测 `NOT_RUN` |
| **5. 结构化数据与搜索呈现 (15)** | `G02, G03, G04, G05, T01, T02, T03, T04, T05` | 5 / 9 | **55.6%** | 82.7 | **100.0** | `G04` 141 篇 `Article`/`TechArticle` 已全部补齐 `datePublished`（缺失 141→0）；`G03/T04` `BLOCKED`、`T03/T05` `NOT_RUN` |
| **综合总分** | 全 28 项 | **21 / 28** | **75.0%** | 待补证 | **待补证** | **全部 21 项已判定项 21/21 PASS（100.0）**；因仍有 7 项外部未观测，按红线不出综合总分 |

> **关键通过范围说明（已验证无误）**：P0 = 0、P1 = 0；163 页静态 HTML 0 断链、0 孤页、0 无正文入链页、0 非斜杠内链、0 重复标题/描述、0 超 65 字标题、0 未解析 `**`、0 重复 `<h2>`、0 常量表格列、0 跨页重复段落、0 组 5-gram Jaccard ≥ 0.80、0 JSON-LD 语法错、0 虚假 `AggregateRating`、0 FAQ 逐字错位、34/34 推广链接字节级精确一致、45/45 中立品牌严格零推广、35/35 分层浏览器页与 6 视口 0 溢出 0 破图 0 控制台错误。

---

## 三、P0 / P1 / P2 发现与观察项明细（仅报告，未实施修复）

### P0 严重故障（0 件）
- 本次只读审计在本地私有预览范围内**未检出 P0 级故障**。

### P1 高风险项（0 件）
- 本次只读审计在本地私有预览范围内**未检出 P1 级故障**。

### P2 局部可改进项（4 件）

#### 1. `ISS-001`｜`M03`｜站内片段锚点 `/kernels/#xray-core` 缺失目标 `id`（FAIL / P2）
- **观察**：静态链接图谱解析发现 3 处站内链接（`/clients/` 2 处、`/kernels/` 1 处）指向 `/kernels/#xray-core`，但在 `dist-preview/kernels/index.html` 中没有任何 DOM 元素声明 `id="xray-core"`（证据 `EV-AUDIT-FRAG-01`）。
- **影响**：用户点击 `Xray-core` 详情链接跳转到 `/kernels/` 后停留在页顶，无法精准定位到 Xray-core 说明区域，影响深链体验与章节可引用性。
- **可能原因**：`scripts/lib/compatibility-seed.ts` 中为 `xray-core` 设定了 `canonicalPath: '/kernels/#xray-core'`，而 `src/pages/kernels.astro` 渲染内核表格或正文章节时未为对应行/标题生成 `id="xray-core"`。
- **反例**：`mihomo`（`/clients/mihomo/`）与 `sing-box`（`/clients/sing-box/`）均为独立路由且有效可达；其余所有带 `#` 的目录 TOC 锚点均命中对应标题 `id`。
- **最小修复建议**：在 `src/pages/kernels.astro` 的核心代理内核速查表 `<tr>`（或正文 Xray-core 章节）上为对应实体添加 `id={k.kernelId}`（即 `id="xray-core"`）。
- **负责人角色**：前端工程。
- **回退办法**：移除新增的 `id` 属性即可零风险回退。
- **复测通过条件**：重新构建后执行锚点完整性检查，全站 10,312 条内部边中带 `#fragment` 的失效锚点数严格等于 `0`，且浏览器访问 `/kernels/#xray-core` 自动滚动定位至目标区域。

#### 2. `ISS-002`｜`G04`｜141 篇 `Article` / `TechArticle` JSON-LD 缺少 `datePublished`（FAIL / P2）
- **观察**：解析全站 163 页 JSON-LD `@graph` 显示：语法有效率 `163/163 (100%)`、`AggregateRating` 伪造 `0`、FAQ 逐字错位 `0`；但 141 个类型为 `Article` 或 `TechArticle` 的页面仅输出了 `dateModified`，未输出 `datePublished`（证据 `EV-AUDIT-LD-02`）。
- **影响**：不影响 JSON-LD 解析有效性，但在 Google Article 结构化数据展示建议与 GEO 事实发布时间溯源方面缺少首次发表日期信号。
- **可能原因**：`src/layouts/BaseLayout.astro` 的 `Props` 仅定义了 `dateModified` 字段并写入 `@graph`，未同步传递 `datePublished`。
- **反例**：`WebApplication`、首页 `WebSite` 与 `CollectionPage` 不强制要求 `datePublished`。
- **最小修复建议**：在 `src/layouts/BaseLayout.astro` 为 `Article` / `TechArticle` 增加可选 `datePublished` 属性（默认值取该页真实首次建档日期，如品牌页 `2026-12-27`、文章与技术页 `2026-12-29`，绝不虚构历史早年日期）。
- **负责人角色**：前端工程。
- **回退办法**：删除 `BaseLayout.astro` 中新增的 `mainNode.datePublished` 赋值行即可回退。
- **复测通过条件**：构建后重新解析全站 JSON-LD，全部 `Article` / `TechArticle` 节点均同时包含合法 `YYYY-MM-DD` 的 `datePublished` 与 `dateModified`，且与页面可见日期一致。

#### 3. `ISS-003`｜`C05`｜`/tools/compatibility/` 无 JavaScript 退化底表缺少实体直达内链（FAIL / P2）
- **观察**：在 Chromium 禁用 JavaScript 环境下抽检 5 个核心页，首页（59 链）、万字支柱（105 链）、价格中心（189 链）与光速云档案（21 链）静态内容与链接完整；但 `/tools/compatibility/` 的 37 行静态规则底表虽完整可见，`<main>` 内仅含 2 条可点击 `<a>` 链接，表格中的 `clientId` 与 `osId` 均为纯文本（证据 `EV-AUDIT-NOJS-03`）。
- **影响**：无脚本访客或纯 HTML 解析爬虫在查看 37 条静态规则表时无法直接点击进入对应客户端详情页或系统专题页。
- **可能原因**：`src/pages/tools/compatibility.astro` 的静态底表仅渲染了 `<strong>{r.clientId}</strong>` 与 `{r.osId}`，未包裹 `<a>` 标签。
- **反例**：`/pricing/`、`/monthly/`、`/annual/` 与 `/brands/` 在无脚本状态下表格行均已提供完整品牌与费用试算静态链接。
- **最小修复建议**：将 `/tools/compatibility/` 静态底表中的 `clientId` 链接至对应 `/clients/<slug>/`、将 `osId` 链接至对应 `/platform/<os>/`（保持零常量列）。
- **负责人角色**：前端工程。
- **回退办法**：还原表格单元格内 `<a>` 标签为纯文本即可回退。
- **复测通过条件**：禁用 JS 下重新打开 `/tools/compatibility/`，`<main>` 静态有效链接数 `≥ 30`，且 `links:audit` 与 `audit:v43` 维持 0 断链与 0 常量列。

#### 4. `ISS-004`｜`C01`｜生产发布切换前的 `robots.txt` 与 `noindex` 防误发闸门提醒（NEEDS_HUMAN_REVIEW / P2）
- **观察**：当前本地预览包 `dist-preview/robots.txt` 输出 `Disallow: /`，同时 HTML `<meta name="robots">` 与本地 HTTP 响应头输出 `noindex, nofollow`（证据 `EV-AUDIT-C01-04`）。
- **影响**：在私有预览阶段（`127.0.0.1`）完全符合预期；但根据 Google 公开规则，若正式上线时误将 `dist-preview/` 上传至公网，或同时启用 `Disallow: /` 与 `noindex`，爬虫将被阻断在抓取之前而无法读取页面内的 `noindex` 指令。
- **可能原因**：预览安全隔离机制设计如此；项目已在 `scripts/build-production.ts` 中通过真人审批闸门与 `BUILD_MODE=production` 动态生成 `Allow: /` + `Sitemap`，且 `public/_headers` 已确认不含 `X-Robots-Tag: noindex`。
- **反例**：正式构建下 `/404.html` 与 `/search/` 应保持可抓取但输出 `<meta name="robots" content="noindex, nofollow">` 且不进入 `sitemap.xml`。
- **最小修复建议**：正式发布时严禁上传 `dist-preview/`，必须走真人审批后的 `BUILD_MODE=production` 产物，并在上线首日实机复查 `https://banbencha.com/robots.txt`、`sitemap.xml` 与首页响应头。
- **负责人角色**：运维 / 发布负责人。
- **回退办法**：若正式站上线发现异常需临时撤回索引，采用 `INDEXABLE=false`（保持 `Allow: /` 允许爬虫读取 `noindex`）或配置服务端访问鉴权，避免仅靠 `Disallow: /` 隐藏页面。
- **复测通过条件**：生产环境实测 `robots.txt` 返回 `Allow: /` + 绝对 `Sitemap` 声明，普通公开页返回 `index, follow` 且无 `X-Robots-Tag: noindex`，`/search/` 与 `/404.html` 返回 `noindex, nofollow`。

### 观察项（3 件，不扣分）
- **`OBS-001`（`M06`）**：全站 5-gram Jaccard ≥ 0.80 为 **0 对**，最高对为 `/brands/jc-073/` ↔ `/brands/jc-076/`（`0.5867`），另有 28 对落在 `0.50–0.5799` 区间（均属仅 1–3 档套餐的极简中立品牌）；建议后续获一手品牌细节时自然充实。
- **`OBS-002`（`B01`）**：6 家品牌（`JC-044 / 047 / 053 / 058 / 063 / 065`）原始资料缺失独立客户端章节，站点已诚实标示「待核验」，不构成误报，待上游补证。
- **`OBS-003`（`C04`）**：本地预览服务 `serve-preview.ts` 返回 404 时未附加 `X-Content-Type-Options: nosniff`（200 响应已附带；生产 `_headers` 已全局覆盖）。

---

## 四、全站页面矩阵、内容质量与内链健康概况

完整 163 页逐条台账见同目录 `URL-INVENTORY-COVERAGE.csv`。

- **URL 与地图一致性**：构建产物 **163 页**；XML Sitemap **161 条**（含 3 个实质差异化 `lastmod`：`2026-12-29`、`2026-12-27`、`2026-12-09`），准确排除 `/404.html` 与 `/search/`；HTML Sitemap 收录 **161 条**；RSS 2.0 收录 **15 篇**核心更新。
- **24 专题导航与深度（`M04` / `M05`）**：三组 8/8/8 共 **24/24** 专题全部在首页桌面正常滚动可见，点击深度全部 `≤ 1`；S++ 万字支柱 `/research/client-compatibility/` 实测去重有效正文汉字 **27,302**（≥ 10,000）；20 个 S+/S/A 枢纽介于 **2,692–6,247** 字；11 篇独立文章介于 **2,332–4,694** 字；4 个目录枢纽介于 **1,075–1,378** 字。
- **内链图谱（`M03`）**：全站共抽取 **10,312** 条有效内部链接，断链 **0**、孤页 **0**、无正文入链页 **0**、非尾部斜杠路径 **0**、外链缺少 `noopener` **0**；唯一待修缺陷为 3 处 `/kernels/#xray-core` 锚点（`ISS-001`）。
- **去重与反模板（`M06`）**：跨页重复正文段（≥ 12 汉字）**0 条**；中文 5-gram Jaccard ≥ 0.80 **0 对**（最高 `0.5867`）；表格常量列（≥ 8 行）**0 列**；未解析 `**` **0**；重复 `<h2>` **0**；裸 URL 紧贴中文标点 **0**。

---

## 五、项目方品牌库 V4.1.1 专项对账（第 08 节，脱敏核验）

完整 79 家逐家脱敏核验明细见同目录 `BRAND-RECONCILIATION-MASKED.csv`。

| 核对维度 | 原始基准（V4.1.1） | 静态产物实测 | 判定 |
|---|---:|---:|---|
| 品牌档案总数 | 79 家 | **79 家** | PASS |
| 推广资料组（含首位光速云 `JC-001`） | 34 家 | **34 家**（首位 `JC-001` `/brands/guangsuyun/`） | PASS |
| 仅收录中立非推广组（`JC-035` 至 `JC-079`） | 45 家 | **45 家**（0 推广按钮、0 佣金参数、0 优惠码引导） | PASS |
| 原始套餐记录 / 独立报价分支 | 560 条 / 716 分支 | **560 条 / 716 分支** | PASS |
| 34 条推广链接 HTML 解码后逐字节比对 | 参数顺序/大小写/编码/片段全一致 | **34 / 34 (`EXACT_MATCH`)** | PASS |
| 推广外链属性 `target="_blank"` + `rel` `{nofollow, sponsored, noopener}` | 34 / 34 | **34 / 34 (`PASS`)** | PASS |
| 邻近佣金披露「含推广链接，通过链接注册可能为本站带来佣金」 | 34 / 34 | **34 / 34 (`PASS`)** | PASS |
| 客观价格口径与隔离（币种分表、周期与一次性分表、14 双值冲突与 JC-034 历史隔离） | 严格隔离 | 全部验证通过，全库 79 家如实标注「未测试」 | PASS |

---

## 六、GEO、AEO 答案联动、跨站边界与平台数据状态

1. **GEO / AEO 与结构化数据（`G01`–`G05`）**：
   - 答案级注册表（`reports/ANSWER-REGISTRY.json`）登记 **461 条**核心短答与逐字同步 FAQ，覆盖定义、比较、预算、兼容、故障、风险六大类问题；正文、表格、工具、FAQ 与 JSON-LD 口径一致，无虚构评分或价格。
   - Metadata 质量：0 超 65 字标题、0 重复 Title/Description、0 无依据最高级词、0 过时年份标题、163/163 具备绝对 `og:image` 与 `twitter:card`。
   - 外部 AI 平台引用观测（`G03`）：**BLOCKED**（无真实线上观测数据，严禁记为 0 次引用）。
2. **跨站边界（`M07`）**：
   - 跨站正文比对为 **`NOT_RUN`**（无授权访问其他历史工程正文）；关闭推广回归已在项目既有验证记录中完成 `PROMO_ENABLED=false` 独立构建及独立 Pagefind 索引零推广泄露核验（本次只读审计未重新运行写盘构建）。
3. **浏览器、Pagefind、部署与平台数据（`T01`–`T05`）**：
   - **`T01`（6 视口 & 35 页分层真机 Chrome 验证）**：`360/390/768/1280/1440/1920px` 全部 `0px` 溢出、0 破图；35 页分层抽检 **35/35 PASS**（HTTP 200、单 H1、0 溢出、0 破图、0 控制台错误、0 页面异常）。
   - **`T02`（Pagefind 实测）**：中文/英文/协议/版本号（`Clash Verge Rev` 38 条、`Mihomo` 40 条、`sing-box` 40 条、`光速云` 15 条、`VLESS Reality` 31 条、`2.2.3` 5 条）及无结果词 `qwzxjklmnpv88412` 全部准确；私有草稿哨兵 `PRIVATE_DRAFT_SENTINEL_DO_NOT_PUBLISH` 在 `dist-preview/` 磁盘字面匹配为 **0**（搜索框输入带下划线长词时 Pagefind 会按分词拆分匹配普通英文单词 `private`/`not`/`publish`，非草稿泄露）。
   - **`T03`（静态部署与 Apache）**：本地静态产物与 `docs/apache/.htaccess.example`（含 `ErrorDocument 404`、`application/wasm` MIME）及 `public/_headers`（无 `X-Robots-Tag: noindex`）齐全，但真实线上服务器响应为 **`NOT_RUN`**。
   - **`T04`（性能诊断）**：本地 Chromium 实验室跑分（`reports/LIGHTHOUSE-WEBVITALS.md`，8 组 `LCP ≤ 1340ms / CLS = 0 / Post-FCP TBT = 0ms`）仅作实验室参考；线上真实用户现场数据（CrUX/RUM）为 **`BLOCKED`**。
   - **`T05`（站长搜索表现）**：GSC 与 Bing Webmaster 均为 **`NOT_RUN`**（无曝光/点击/排名数据，未收录判断不适用）。

---

## 七、优先行动建议（最多 5 项，按影响 / 置信度 / 工作量排序）

| 排序 | 对应编号 | 建议事项 | 预期影响 / 置信度 / 工作量 | 责任角色 |
|---:|---|---|---|---|
| 1 | `ISS-001` | 为 `/kernels/` 页的 Xray-core 行/章节补充 `id="xray-core"`，消除全站仅有的 3 处失效 `#fragment` 锚点 | 中 / 高 / 极小（5 分钟） | 前端工程 |
| 2 | `ISS-002` | 在 `BaseLayout.astro` 为 141 篇 `Article` / `TechArticle` JSON-LD 补充真实 `datePublished`（与 `dateModified` 并列） | 中 / 高 / 极小（5 分钟） | 前端工程 |
| 3 | `ISS-003` | 为 `/tools/compatibility/` 的 37 行无 JS 静态底表中的 `clientId` 与 `osId` 增加静态 HTML 跳转链接 | 低–中 / 高 / 小（5 分钟） | 前端工程 |
| 4 | `ISS-004` | 正式上线前完成真人审核、切换 `BUILD_MODE=production` 构建并按 `docs/apache/` 或 Cloudflare Pages 实机复核 `robots.txt`、`sitemap.xml`、HTTPS 与 404 | 高 / 高 / 中（上线窗口） | 运维 / 发布负责人 |
| 5 | `OBS-002` / `E02` / `T05` | 正式上线满 2–4 周后导入获授权 GSC/Bing 查询导出，并在获得合规测试条件后逐步补齐 6 家缺失客户端章节与核心品牌实测档案 | 高 / 中 / 长期迭代 | 数据 / 内容运营 |

---

## 八、复测清单与未决事项

### 授权修复后的复测对照表（2026-12-29 23:23 同口径实测）

| 编号 | 类别 | 初审状态 | 复测状态 | 复测实证结果 |
|---|---|---|---|---|
| `ISS-001` | P2 (`M03`) | FAIL（3 处失效 `#xray-core`） | **已解决 (PASS)** | `/kernels/` 已绑定 `id={k.kernelId}`；全站 10,665 条边失效锚点 `=== 0`（已写入 `links:audit` 永久门禁） |
| `ISS-002` | P2 (`G04`) | FAIL（141 页缺 `datePublished`） | **已解决 (PASS)** | 141/141 篇 `Article`/`TechArticle` 均输出合规 `datePublished`（已写入 `seo:audit` 永久门禁） |
| `ISS-003` | P2 (`C05`) | FAIL（无 JS 仅 2 链） | **已解决 (PASS)** | 禁用 JS 下 `/tools/compatibility/` `<main>` 静态链接由 `2` 增至 **`76`**（0 断链、0 常量列） |
| `OBS-003` | 观察 (`C04`) | 404 缺 `nosniff` | **已解决 (PASS)** | `serve-preview.ts` 404 分支已附加 `X-Content-Type-Options: nosniff`（实测 6/6 端点全覆盖） |
| `ISS-004` | P2 (`C01`) | `NEEDS_HUMAN_REVIEW` | **仍存在（待上线）** | 本地预览按预期维持 `Disallow: /`；正式部署切换到 `BUILD_MODE=production` 后在公网实测关闭 |
| 新增 / 回归 | — | — | **0 新增 / 0 回归** | `check` 0/0/0、`release:check` 19/19 PASS、6 视口 E2E PASS、Core Web Vitals 8/8 PASS（`maxLCP=720ms`） |

### 未决事项（依赖外部授权或线上环境）
- 真人审阅签发 `private/review/approvals.json` 与正式发布授权（`NEEDS_HUMAN_REVIEW`）。
- 正式托管环境（Cloudflare Pages 或 Apache 2.4）上线后响应头与真实 404/301 联调（`NOT_RUN`）。
- GSC / Bing Webmaster 真实数据接入与线上 CrUX 现场性能观测（`NOT_RUN` / `BLOCKED`）。
- 外部 AI 平台引用与自有授权网络实测（`BLOCKED` / `NOT_RUN`）。
- 跨站历史正文只读查重（`NOT_RUN`，待明确跨项目授权）。

---

## 附录 A｜第 12 节隔离反例自检记录（8 / 8 PASS，不计入站点样本）

完整机器校验输出见同目录 `ANTI-EXAMPLE-SELFTEST.json`（全部通过独立内存逻辑实跑，未写入任何项目数据）：

| 编号 | 隔离反例逻辑校验项 | 执行方式 | 结果 |
|---|---|---|---|
| `AE-01` | 预览全站 `noindex` 与正式站误设 `noindex` 严格分开判定 | `EXECUTED_LOGIC` | **PASS** |
| `AE-02` | 重复参数页指向等价主页面不误报；独立评测页误指首页触发范围检查 | `EXECUTED_LOGIC` | **PASS** |
| `AE-03` | 600 字完整排障页可通过；明确万字承诺仅 9,800 有效汉字判失败 | `EXECUTED_LOGIC` | **PASS** |
| `AE-04` | 共享模板/GA4 不判 P0；仅有 `sponsored` 按项目格式差异处理而非 P0 | `EXECUTED_LOGIC` | **PASS** |
| `AE-05` | 年付 96 元不可月付 → 首付 96 / 月均 8 / 不进月付榜；10GB×2=20GB；已计费 20GB 不再乘倍 | `EXECUTED_LOGIC` | **PASS** |
| `AE-06` | 历史待核与项目方已核实并存以当前有效为准；非推广品牌核实通过仍禁止推广 | `EXECUTED_LOGIC` | **PASS** |
| `AE-07` | 8 通过、2 失败、3 受阻 → 已判定通过率 80%、覆盖率 10/13、不给综合总分 | `EXECUTED_LOGIC` | **PASS** |
| `AE-08` | 仅有 8 条结果不算完整 Top10；无 AI 观测不能写引用次数为 0 | `EXECUTED_LOGIC` | **PASS** |

## 附录 B｜平台公开规则依据（核对基准日：2026-12-29）
- Google 实用内容与字数指引：https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Google 外链属性（`sponsored` / `nofollow`）：https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links
- Google 规范化与重复 URL 合并：https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Google 垃圾内容政策：https://developers.google.com/search/docs/essentials/spam-policies
- Google 结构化数据政策：https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- Google AI 搜索展示指引：https://developers.google.com/search/docs/appearance/ai-features
- Bing 网站管理员指南：https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a
