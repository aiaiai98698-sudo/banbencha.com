<div align="center">

<img src="public/favicon.svg" alt="版本查 VersionCheck Logo" width="76" height="76" />

# 版本查 VersionCheck

**查版本 · 查兼容 · 查适合自己设备的机场**

[![Website](https://img.shields.io/badge/Website-banbencha.com-082BA8?style=for-the-badge&logo=googlechrome&logoColor=C3FF20)](https://banbencha.com/)
[![Astro 5](https://img.shields.io/badge/Astro-5.x_Static-061B70?style=for-the-badge&logo=astro&logoColor=white)](https://astro.build/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-103DD4?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node 22](https://img.shields.io/badge/Node-%3E%3D20_(v22)-0B6E47?style=for-the-badge&logo=nodedotjs&logoColor=white)](.node-version)

[![Indexable](https://img.shields.io/badge/Indexable-true_(Production)-0B6E47?style=flat-square)](public/_headers)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-Zero--Config_Ready-F38020?style=flat-square&logo=cloudflarepages&logoColor=white)](#云端部署cloudflare-pages--apache-24)
[![Static Pages](https://img.shields.io/badge/Static_Pages-163_HTML-082BA8?style=flat-square)](#站点资产与实测规模)
[![Verified Brands](https://img.shields.io/badge/Brands-79_Archives_(560_Plans)-061B70?style=flat-square)](#数据治理与商业独立性)
[![Clients & Kernels](https://img.shields.io/badge/Clients-28_%2B_4_Kernels-103DD4?style=flat-square)](#站点资产与实测规模)
[![Pagefind](https://img.shields.io/badge/Pagefind-161_Pages_%2F_48,752_Words-2558EE?style=flat-square)](#核心交互工具套件)
[![Web Vitals](https://img.shields.io/badge/Lab_LCP-%E2%89%A4720ms_%7C_CLS_%E2%89%A40.0058-0B6E47?style=flat-square)](reports/LIGHTHOUSE-WEBVITALS.md)
[![Audit](https://img.shields.io/badge/Preventive_SEO_Audit-21%2F21_Judged_100.0-0B6E47?style=flat-square)](audit-v4.2-20261229/Preventive_SEO_Audit_Report.md)

</div>

---

## 项目简介

**版本查（VersionCheck · [banbencha.com](https://banbencha.com/)）** 是一个基于 **Astro 5 + TypeScript Strict + Pagefind** 构建的独立代理客户端版本兼容性数据库、技术知识研究平台与透明套餐核算站点。

网站以 **「先查设备、架构与内核兼容性，再核算真实首付、周期与倍率成本」** 为核心设计主线，严格区分图形客户端外壳、底层代理内核（Mihomo / sing-box / Xray-core）、操作系统网络接口与处理器指令集（x64 / ARM64 / arm64-v8a / MIPS）四层依赖关系，彻底告别脱离硬件与软件版本的泛化推荐。

### 视觉系统（方案 A · V1.1）

| 视觉角色 | 色值 | 用途 |
|---|---|---|
| **品牌主蓝** | `#082BA8` | 首屏英雄区、主导航、交互主按钮与品牌识别 |
| **深海蓝底** | `#061B70` | 顶栏、品牌页脚与深色数据观测面板（G07 / G12 / G13） |
| **荧光青柠绿** | `#C3FF20` | 折角 V 标识、首屏核心查询按钮与斜切装饰 |
| **冰蓝浅底** | `#F3F7FF` | 页面浅色内容带、指标卡片与信息层级分隔 |
| **纯白卡片** | `#FFFFFF` | 兼容矩阵、正文双栏阅读卡片与数据表容器 |

---

## 站点资产与实测规模

> 所有指标均由构建后的静态 HTML 与自动化门禁脚本实时核验产出，无虚构排名、无虚构测速、无虚构星级评分。

| 维度 | 生产构建实测规模 | 自动化校验依据 |
|---|---:|---|
| **静态 HTML 页面 / XML Sitemap** | **163 页** / **161 条 URL**（排除 `/404.html`、`/search/`） | `npm run seo:audit` |
| **24 个正式专题（A / B / C 三组）** | **24 / 24 落地** · 首页桌面 1 跳全可见（`0` 隐藏） | `npm run test:e2e` |
| **独立 S++ 万字研究支柱** | **27,302 有效去重纯汉字**（16 完整章节，`/research/client-compatibility/`） | `npm run content:count` |
| **深度原创文章 & 专题覆盖** | **11 篇独立深度文章**（2,332–4,694 字）+ **20 个 S+/S/A 枢纽**（2,692–6,247 字） | [PAGE-AUDIT.csv](reports/PAGE-AUDIT.csv) |
| **代理客户端与底层内核档案** | **28 款客户端 + 4 类代理内核**（37 条兼容规则 + 39 条版本记录，**100% 双覆盖**） | [CLIENT-REGISTRY.json](reports/CLIENT-REGISTRY.json) |
| **机场品牌与套餐报价库** | **79 家核实档案**（34 推广 / 45 中立）· **560 档套餐** · **716 个报价分支** | [DATA-AUDIT.md](DATA-AUDIT.md) |
| **静态有效内部链接图谱** | **10,665 条有效内链**（`0` 断链 · `0` 失效锚点 · `0` 孤页 · `0` 不可达页） | [INTERNAL-LINK-GRAPH.json](reports/INTERNAL-LINK-GRAPH.json) |
| **Pagefind 站内全文索引** | **161 页 / 48,752 词**（纯静态 WASM 离线检索，零后端依赖） | `npm run search:index` |
| **结构化数据与传播支持** | 163/163 绝对 `og:image`（5 张 `1200×630` PNG）· `/rss.xml`（15 条）· **461 条 AEO 答案** | [SEO-AUDIT.json](reports/SEO-AUDIT.json) |
| **内容质量与反模板门禁** | 跨页重复段 `0` · 5-gram Jaccard ≥ 0.80 `0` · 表内常量列 `0` · FAQ 错位 `0` · `**` 残留 `0` | [V43-STRICT-AUDIT.json](reports/V43-STRICT-AUDIT.json) |
| **真机 6 视口 & Web Vitals（实验室）** | `360–1920px` 全 `0px` 溢出 · **LCP ≤ 720ms · CLS ≤ 0.0058 · TBT ≤ 89ms · 0 无障碍缺陷** | [LIGHTHOUSE-WEBVITALS.md](reports/LIGHTHOUSE-WEBVITALS.md) |
| **自动化单元测试与强制反例** | **21 / 21 用例全绿**（完整覆盖 30 项强制边界反例与无推广回归） | `npm test` |

---

## 核心交互工具套件

全部工具均在**浏览器本地离线运行**，不向外部上传任何数据，并内置 URL / Token / UUID 隐私拦截机制：

1. **[版本兼容性查询器](/tools/compatibility/)**
   - 支持操作系统、版本号、处理器架构、客户端版本、内核版本（独立 SemVer 校验，正确处理 `1.9 < 1.10` 与预发布版）、订阅格式与协议多维查询；
   - 提供 **6 组高频设备一键预设** 与 **纯离线配置字段/协议最低内核版本诊断面板**；禁用 JS 下仍保留 37 行带 76 条直达实体链接的静态规则底表。
2. **[客户端版本对比（Version Diff）](/tools/version-diff/)**
   - 按 39 条官方 Release 记录精确展示跨版本新增特性、配置变更、破坏性提示与未知边界，绝不凭版本号大小臆断升级效果。
3. **[机场费用与账期试算器](/tools/cost/)**
   - 严格区分「今日首付现金流」「真实单月可购资格」与「年付折算月均（仅末步四舍五入）」，支持从 79 家品牌详情页与价格中心一键带入公开报价参数。
4. **[流量倍率计算器](/tools/traffic/)**
   - 区分「实际传输量（× 倍率）」与「已计费流量（防重复乘倍率）」，自动拦截负数、零分母与异常极值。
5. **[多品牌交互横向对比](/compare/)** & **[Pagefind 站内全文搜索](/search/)**
   - 支持 2–4 家品牌同屏对照与「只看差异行」，全站中英文、别名、协议与版本号毫秒级检索。

---

## 系统架构

```mermaid
flowchart LR
  A["结构化脱敏数据切片\nsrc/data/public/*.json"] --> B["核心纯函数计算引擎\nsemver · compatibility · pricing · research"]
  C["原创深度正文\nS++支柱 · 20专题 · 11深文"] --> D["Astro 5 静态构建\n163 HTML + XML/RSS + OG PNG"]
  B --> D
  D --> E["Pagefind 静态索引\ndist/pagefind/ (48,752 词)"]
  E --> F["19 项自动化门禁 + 6 视口 E2E\ncheck · release:check · audit:v43 · audit:vitals"]
  F --> G["Cloudflare Pages / Apache 2.4\n纯静态零后端生产部署"]
```

---

## 工程目录结构

```text
banbencha.com/
├── .node-version                # Node 22 锁版本（Cloudflare Pages 零配置自动识别）
├── astro.config.mjs             # Astro 5 静态构建配置（默认生产构建输出 dist/）
├── package.json                 # Node >= 20 引擎声明与全套构建、测试、审计命令
├── public/
│   ├── _headers                 # Cloudflare Pages 全局安全头与分层缓存策略（生产零 noindex）
│   ├── favicon.svg              # 品牌折角 V 矢量图标
│   ├── images/visuals/          # 6 张定制 3D 风格矢量配图（显式宽高，CLS ≈ 0）
│   └── og/                      # 5 张 1200×630 品牌 OG 社交分享封面图
├── src/
│   ├── components/              # 专题双栏外壳（含自动 TOC 与逐字同步 FAQPage）、G07/G12/G13 SVG 图表
│   ├── content/                 # S++ 万字支柱 (pillar/)、20 篇专题 (topics-deep/)、11 篇深文 (articles-deep/)
│   ├── data/public/             # 经 Zod 严格校验的公开数据切片（不含私有原件与离线词库）
│   ├── layouts/                 # BaseLayout（唯一 Title/Canonical/OG/Twitter/RSS/JSON-LD @graph）
│   ├── lib/engines/             # 唯一权威逻辑引擎（semver / compatibility / pricing / research / version-diff）
│   ├── pages/                   # 首页、24 专题、4 大工具、79 品牌、28+2 客户端/内核、11 篇研究、RSS/Sitemap/404
│   └── styles/                  # 方案 A 1:1 视觉 Design Tokens 与六视口响应式样式
├── scripts/                     # 自动化构建、Pagefind、SEO/V4.3/隐私/内链审计、OG 生成、E2E 与 Web Vitals
├── tests/                       # Vitest 单元测试与 30 项强制边界反例回归
├── docs/apache/                 # Apache 2.4 .htaccess 与 VirtualHost 静态部署参考配置
├── reports/                     # 自动化派生审计报告（SEO / 内链 / 隐私 / Web Vitals / 覆盖率研究）
└── audit-v4.2-20261229/         # V4.2 全站预防性 SEO/GEO/AEO 独立审计与修复复测报告
```

> **仓库隐私安全隔离**：原始私有资料、本地 SQLite 数据库、134,489 词离线词库与私有归档均通过 `.gitignore` 严格排除在 `private/` 与 `private-release/` 目录外，绝不进入公开代码仓库或 `dist/` 构建产物。

---

## 本地开发与验收命令（Node.js >= 20）

```bash
# 1. 安装依赖
npm install

# 2. 本地开发（自动启用 BUILD_MODE=preview & INDEXABLE=false，仅监听 127.0.0.1:4321）
npm run dev

# 3. 生产构建（默认开启公网索引：输出 dist/ + dist/pagefind/ + Allow:/ robots.txt + sitemap.xml + rss.xml）
npm run build

# 4. 仅构建本地私有预览（noindex，输出至 dist-preview/）并启动本地静态预览（127.0.0.1:4173）
npm run build:preview && npm run search:index
npm run preview

# 5. 全链路静态检查、单元测试、真浏览器 6 视口 E2E 与 Core Web Vitals 实验室跑分
npm run check
npm test
npm run seo:audit
npm run audit:v43
npm run privacy:audit
npm run test:e2e
npm run audit:vitals

# 6. IndexNow 安全预演（默认 --dry-run，不发送外部请求）
npm run indexnow:dry
```

---

## 云端部署（Cloudflare Pages & Apache 2.4）

### 方式一：Cloudflare Pages（推荐 · 零配置即刻上线）

仓库根目录已预置 `.node-version`（`22`）、`package.json`（`"engines": { "node": ">=20" }`）与 `public/_headers`，在 Cloudflare Dashboard 绑定本仓库即可直接构建部署：

| 配置项 | 填写值 |
|---|---|
| **Framework preset** | `Astro`（或 `None`） |
| **Build command** | `npm run build` |
| **Build output directory** | `dist` |
| **Node.js 版本** | 自动读取 `.node-version`（`22`），无需手工配置 |
| **公网收录开关** | 默认开启（`INDEXABLE !== 'false'`）；如需临时锁定测试分支，仅在 Preview 环境设置 `INDEXABLE=false` |

可选站长验证环境变量（未配置时零占位符输出）：`SITE_VERIFY_GOOGLE`、`SITE_VERIFY_BING`、`SITE_VERIFY_BAIDU`、`SITE_VERIFY_SHENMA`。

### 方式二：Apache 2.4 静态目录部署

将 `npm run build` 生成的 `dist/` 完整同步至站点根目录，参照 [docs/apache/.htaccess.example](docs/apache/.htaccess.example) 与 [reports/APACHE-GUIDE.md](reports/APACHE-GUIDE.md) 配置 HTTPS 强制跳转、真实 `ErrorDocument 404 /404.html`、`application/wasm` MIME 与静态缓存头。

---

## 数据治理与商业独立性

- **商业披露与中立隔离**：主推商业合作品牌为**光速云（`JC-001`）**，共 34 家授权推广组品牌与 45 家中立非推广品牌（`JC-035` 至 `JC-079`）。全部推广外链均强制携带 `target="_blank" rel="nofollow sponsored noopener"` 及邻近佣金披露；当环境变量设为 `PROMO_ENABLED=false` 时，全站与独立 Pagefind 索引零推广泄露，且所有兼容性判断、费用试算与客观排序保持 100% 一致。
- **数据真实性红线**：未知字段一律留 `null` / 标注「尚未核验」，缺失记录绝不推定为不支持；未执行独立网络测速的品牌全库如实标注「未测试」，绝不虚构延迟、流媒体解锁或综合评分。
- **数据勘误与联系**：站长 Telegram `@XXFF555333`（仅用于本站内容纠错与反馈，非任何第三方服务商官方客服）。
