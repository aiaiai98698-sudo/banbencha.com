# DECISIONS — 关键架构与治理决策记录（ADR）

## ADR-01：沿用方案 A（版本兼容查询平台 V1.1）与 1:1 视觉体系
- **决策**：严格锁定已确认的方案 A 视觉与信息架构（深宝蓝 + 荧光青柠绿、首屏即查询、9 段式首页顺序、桌面 24 专题全部静态可见）。
- **视觉配图策略**：由于外部生图服务当期返回 HTTP 503 容量不可用，采用高精度定制矢量 3D 风格插画（`public/images/visuals/*.svg`）替代位图，所有插画显式声明 `width`/`height`（零 CLS、零水印、毫秒级首屏加载），芯片图右侧 4 个标签与荧光绿引线通过 HTML/CSS 叠加渲染确保中文清晰与响应式适配。

## ADR-02：数据与商业物理隔离
- **决策**：原始 TXT 与含商业参数的源文件仅存放于 `private/imports/`；SQLite 主库位于 `private/database/banbencha.sqlite`；公开层通过 `src/data/public/` 脱敏切片提供静态构建，商业链接独立受 `PROMO_ENABLED` 控制。
- **原因**：保证 `PROMO_ENABLED=false` 时零商业链接残留且客观计算、兼容判定与榜单排序完全一致，并确保私有原件与草稿零泄露。

## ADR-03：操作系统与使用条件分离 + 客户端与代理内核分离
- **决策**：在 Zod schema 与 SQLite 中，将 `multi-device` 与 `legacy` 显式标记为 `kind: 'usage_condition'`（绝不误标为操作系统）；将 `Mihomo`、`sing-box-core`、`Xray-core`、`clash-legacy` 独立建模为 `entityKind: 'proxy_kernel'`，在 `/clients/mihomo/` 与 `/clients/sing-box/` 明确其内核身份并与 `/kernels/` 构成父子关系。

## ADR-04：独立本地关键词引擎替代缺失外部词库引擎
- **决策**：源目录未提供独立外部 SEO/GEO/AEO 词库引擎，按第 14 节要求在本项目建设 `src/lib/engines/keywords.ts`（O(n) 规范化、去重、航空歧义排除、意图聚类与 SQLite 持久化），并通过 1,000 / 10,000 / 50,000 行隔离基准测试验证无静默截断与事务回滚。

## ADR-05：默认私有预览（127.0.0.1 / noindex）与生产审批闸门
- **决策**：`build:preview` 固定输出至 `dist-preview/`（`noindex, nofollow` + 独立 Pagefind 索引），本地预览仅监听 `127.0.0.1`；`build:production` 在未获真人审批（`private/review/approvals.json` `APPROVED` 且未过期 + `APPROVAL_GRANTED=true`）时按设计阻断退出。
