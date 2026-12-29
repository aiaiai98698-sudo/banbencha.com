# DATA-AUDIT — 资料接收、指纹核验与导入对账台账

- **项目名称**：版本查 VersionCheck (`banbencha.com`)
- **审计日期**：2026-12-29
- **数据库确认日期**：2026-12-27（项目方核实通过版，不含本站独立网络测速或商家实时核验）
- **导入模式**：本地隔离 SQLite（`private/database/banbencha.sqlite`）+ 脱敏公开切片（`src/data/public/`）
- **原始资料目录**：`private/imports/`（严格排除出公开构建产物、Sitemap 与 Pagefind 索引）

## 1. 预期核对值与实测导入对账

| 核对维度 | 项目方预期值 | 实际导入值 | 对账结论 | 说明 |
|---|---:|---:|---|---|
| 品牌档案总数 | 79 | 79 | PASS | JC-001 至 JC-079 原序完整导入 |
| 推广资料组品牌 | 34 | 34 | PASS | JC-001..JC-034，`promoEnabled=true`，主推光速云 JC-001 |
| 非推广中立品牌 | 45 | 45 | PASS | JC-035..JC-079，`nonPromotional=true`，零推广链接/优惠码 |
| 原始套餐行 | 560 | 560 | PASS | 推广组 267 行 + 非推广组 293 行 |
| 解析报价分支 | 716 | 716 | PASS | 完整区分元/美元、月/季/半年/年/两年/三年/次/天，16 行不可拆价保留原文 |
| 有效推广链接 | 34 | 34 | PASS | 逐字符保留原路径、大小写、参数与 `#` 片段 |
| 客户端实体档案 | 28 | 28 | PASS | 另独立建档 4 类代理内核（Mihomo、sing-box、Xray-core、Clash Legacy） |
| 兼容性规则与证据 | — | 37 | PASS | 涵盖 6 大系统与 2 类使用条件（多设备、旧系统），含冲突与不兼容反例 |
| 本站独立网络实测 | — | 0（未测试） | NOT_RUN | 未获授权执行外部测速，禁止伪造实测图或节点延迟 |

## 2. 逐文件审计清单

| 文件名 | 版本 | 角色 | SHA-256（前16位） | 记录数 | 许可 | 可公开字段 | 冲突 | 缺失 | 采用范围 | 处理结果 |
|---|---|---|---|---:|---|---|---|---|---|---|
| `全站内容矩阵生产系统_V4.1.txt` | V4.1 (2026-12-27) | content_matrix_spec | `6bcbb34ec09d889c…` | 规范文档 | private_raw_source | 仅经审核的结构化派生字段 | 无 | 无 | 应用于 S++ 万字支柱与 24 个正式专题的深度分层、Answer-First 与去重验收标准 | imported_audited |
| `博客总指令_V4.4_独立首页架构版.txt` | V4.4 独立首页架构版 (2026-12-29) | architecture_governance | `00dcc3ac743c386a…` | 规范文档 | private_raw_source | 仅经审核的结构化派生字段 | 无 | 无 | 作为站点治理、首页独立架构、SEO/GEO/AEO 与 30 项强制反例验收总则 | imported_audited |
| `机场品牌图表样式_V4.1.txt` | V4.1 | chart_visualization_spec | `4a4d6fded0ed14f7…` | 规范文档 | private_raw_source | 仅经审核的结构化派生字段 | 无 | 无 | 应用于品牌技术参数概览、价格对比、兼容性矩阵与证据完整度展示；严禁无实测伪造测速图 | imported_audited |
| `知识资料融合补充指令_V4.1.txt` | V4.1 (2026-12-27) | data_fusion_spec | `3d0d29877fade71b…` | 规范文档 | private_raw_source | 仅经审核的结构化派生字段 | 无 | 无 | 应用于 dry-run、指纹校验、字段冲突隔离、原子更新与回退机制 | imported_audited |
| `通用AI工具大全与SEO_GEO_AEO知识库_V4.1.txt` | V4.1 (2026-12-27) | ai_tools_kb | `6aa6a4651582adcb…` | 45 | private_raw_source | 仅经审核的结构化派生字段 | 无 | 无 | 已盘点登记（45 份档案）；保留为后续候选方向，不提前进入本期正式导航 | imported_audited |
| `通用免费资源分享大全与SEO_GEO_AEO知识库_V4.1.txt` | V4.1 (2026-12-27) | free_resources_kb | `21f50421716cff37…` | 48 | private_raw_source | 仅经审核的结构化派生字段 | 无 | 无 | 已盘点登记（48 项资源）；仅作扩展候选与工具选型参考，不提前进入本期正式导航 | imported_audited |
| `通用机场代理客户端大全与SEO_GEO_AEO知识库_V4.1.txt` | V4.1 (2026-12-27) | client_knowledge_db | `7d40a7151402a3ae…` | 28 | private_raw_source | 客户端名称、平台范围、架构要求、官方入口、内核映射、安装检查与 FAQ | 无核心实体冲突；客户端界面版本与代理内核版本独立建模 | 安装包哈希与动态版本号需发版前复核上游官方 Releases | 全量导入28款客户端实体，并独立建模 Mihomo / sing-box / Xray-core / Clash Legacy 四类内核 | imported_audited |
| `通用机场品牌数据库_V4.1.1_项目方核实通过版.txt` | V4.1.1 (2026-12-27 项目方核实通过版) | brand_plan_commercial_db | `550d10ab61a12f1f…` | 79 | private_raw_source | 品牌摘要、套餐名称、原始报价、周期、折算月均、核验日期；34家推广链接仅受控展示，45家零推广 | 14条双值套餐冲突、JC-014开业年份双值、JC-013年付刷新未注明、JC-017补差非套餐、JC-015免费资格另核、JC-034全历史 | 全部79家均无本站独立测速/解锁实测；6家品牌缺少独立客户端章节 | 全量导入79家品牌、560条套餐记录、716个报价分支、34家推广组、45家中立非推广组 | imported_audited |
| `通用软件工具与实用教程大全及SEO_GEO_AEO知识库_V4.1.txt` | V4.1 (2026-12-27) | software_tasks_kb | `087c9486ccd32ac7…` | 50 | private_raw_source | 仅经审核的结构化派生字段 | 无 | 无 | 已盘点登记（50 项任务）；仅网络客户端与设备检查相关知识供参考，其余保留在后续候选队列，不挤占核心导航 | imported_audited |
| `独立SEO/GEO/AEO关键词引擎及授权数据切片（未提供）` | N/A | optional_external_keyword_engine | `NOT_PROVIDED…` | 0 | not_applicable | 无 | 无 | 未提供外部独立词库引擎与分市场 SERP 导出切片；按第14节启用本项目独立可运行本地关键词引擎与兼容适配器。 | 本地独立引擎替代实现 + 预留兼容适配接口 | missing_optional_fallback_active |

## 3. 冲突隔离与缺失依赖说明

1. **双值与字段冲突（已冻结自动排序与单一数值化）**：共登记 18 条冲突/复核记录（含 14 条卡片/详情双值套餐、`JC-014` 开业年份 2022/2023 并存、`JC-013` 年付 30GB 未说明刷新周期禁止乘以 12、`JC-017` 补差非套餐、`JC-015` 免费资格另核、`JC-034` 18 行全历史快照）。
2. **缺少独立客户端章节的品牌（6 家）**：`JC-044`、`JC-047`、`JC-053`、`JC-058`、`JC-063`、`JC-065` 均已标记 `clientSectionPresent=false`，页面明确提示待核验，不默认推定支持特定客户端。
3. **缺失可选附件**：未提供外部独立 SEO/GEO/AEO 词库引擎及真实分市场 SERP 快照文件；已按第 14 节与第 04 节建设独立本地关键词引擎（含 50,000 行基准验收）及离线 SERP 校验工具，并将真实分市场排名与自有流量明确标记为 `BLOCKED` / `null`。
4. **隐私与安全隔离**：原始 TXT 资料文件及包含原始推广参数的源文件严格保留于 `private/imports/`，绝不原样进入 `public/`、`dist-preview/`、`dist/`、Sitemap 或 Pagefind 搜索索引。

## 4. 最新导入快照摘要

```json
{
  "runAt": "2026-12-29T13:59:44.997Z",
  "mode": "live",
  "snapshotDate": "2026-12-27",
  "reconciliation": {
    "brandsTotal": {
      "actual": 79,
      "expected": 79,
      "matched": true
    },
    "promoBrands": {
      "actual": 34,
      "expected": 34,
      "matched": true
    },
    "nonPromoBrands": {
      "actual": 45,
      "expected": 45,
      "matched": true
    },
    "rawPlanRows": {
      "actual": 560,
      "expected": 560,
      "matched": true
    },
    "promoPlanRows": {
      "actual": 267,
      "expected": 267,
      "matched": true
    },
    "nonPromoPlanRows": {
      "actual": 293,
      "expected": 293,
      "matched": true
    },
    "offerBranches": {
      "actual": 716,
      "expected": 716,
      "matched": true
    },
    "commercialLinks": {
      "actual": 34,
      "expected": 34,
      "matched": true
    },
    "clientsTotal": {
      "actual": 28,
      "expected": 28,
      "matched": true
    },
    "kernelsTotal": {
      "actual": 4,
      "expected": 4,
      "matched": true
    },
    "versionReleasesTotal": 19,
    "compatibilityRulesTotal": 37,
    "conflictsTotal": 18
  },
  "insertedFacts": 0,
  "insertedSnapshots": 0
}
```
