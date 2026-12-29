# PROJECT — 版本查 VersionCheck 工程架构与运维手册

## 1. 技术栈与锁定版本
- **静态站点框架**：Astro 5 (`output: 'static'`, `build.format: 'directory'`)
- **语言与结构校验**：TypeScript 5.7 (strict) + Zod 3.24 + Marked 15
- **本地私有数据库**：Node.js 24 内置 SQLite (`node:sqlite`, `private/database/banbencha.sqlite`，31 张实体表)
- **站内全文检索**：Pagefind 1.3（独立静态索引，与公开/预览输出目录物理隔离）
- **单元测试与浏览器 E2E**：Vitest 2.1 + Playwright 1.49（调用本机 Chromium/Chrome，使用 ephemeral 端口）
- **Node 运行要求**：`.node-version` = `22`，`package.json` `engines.node >= 20`

## 2. 目录边界与物理隔离
- `src/components/`、`src/layouts/`、`src/pages/`、`src/styles/`：站点视图与路由
- `src/lib/`、`src/lib/engines/`：唯一权威计算引擎（semver、兼容性、费用与倍率、SERP/实测统计、版本对比、关键词管线）
- `src/content/`：独立万字 S++ 支柱（`pillar/`）、14 篇深度专题（`topics-deep/`）、5 篇深度文章（`articles-deep/`）
- `src/data/public/`：经 Zod 校验的脱敏静态公开 JSON 切片（不含私有原件）
- `private/imports/`、`private/database/`、`private/review/`、`private/research/`：私有原始资料、SQLite 库、审批闸门与备份快照（绝不进入公开构建产物）
- `scripts/`：31 项真实可运行工程命令实现
- `tests/`：30 项强制反例与边界自动化单元测试
- `reports/`：由真实运行结果派生的结构化审计台账与浏览器运行截图
- `docs/apache/`：Apache 2.4 静态部署配置示例

## 3. 工程命令清单（全部真实可执行）
- 开发与构建：`dev`、`build:preview`、`search:index`、`preview`（仅 127.0.0.1 + noindex）、`build:production`（审批闸门受控）
- 数据治理：`data:import`（支持 `--dry-run` 与 `--date=YYYY-MM-DD`）、`data:validate`、`data:audit`、`data:rollback`
- 兼容与版本：`compatibility:validate`、`compatibility:test`、`versions:diff`
- 研究与词库：`research:recalculate`、`serp:import`、`serp:diff`、`keywords:discover`、`keywords:cluster`、`keywords:audit`、`keywords:benchmark`
- 内容、链接、SEO 与隐私：`pages:matrix`、`pages:upgrade-plan`、`content:count`、`content:audit`、`links:recommend`、`links:graph`、`links:audit`、`seo:audit`、`privacy:audit`、`growth:weekly`、`indexnow:dry`
- 全链路验收：`check`、`test`、`test:e2e`、`release:check`
