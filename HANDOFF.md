# HANDOFF — 版本查 VersionCheck (`banbencha.com`) 本地交付与运维交接清单

## 1. 如何立即在本地查看私有预览
```bash
npm run preview
# 浏览器打开 http://127.0.0.1:4173/ （仅绑定 127.0.0.1，全站输出 noindex）
```

## 2. 交付包位置与还原说明
- **轻量纯净私有源码交付 ZIP**：`private-release/banbencha-com-private-src.zip`
- **打包隔离规范**：已清理旧压缩包，仅保留最新 1 份；排除 `node_modules/`、`dist/`、`dist-preview/`、`.astro/`、`.git/`、`private-release/`、`test-results/`、`playwright-report/`、`.DS_Store`、`*.log`、`*.zip`；不包含任何活跃密钥。
- **任意机器还原步骤**：
  ```bash
  unzip banbencha-com-private-src.zip -d banbencha-com && cd banbencha-com
  npm install
  npm run data:import
  npm run build:preview && npm run search:index
  npm run preview
  ```

## 3. 日常维护与新版本更新 SOP
1. **上游客户端/内核发布新版本**：更新 `scripts/lib/compatibility-seed.ts`（或新快照源），依次运行 `npm run data:import` → `npm run compatibility:validate` → `npm run versions:diff` → `npm run build:preview && npm run search:index` → `npm run release:check`。
2. **新增或更新品牌套餐资料**：先将新版授权资料放入 `private/imports/`，执行 `npm run data:import -- --dry-run` 核对数量与冲突，确认无误再运行带新日期的 `npm run data:import -- --date=YYYY-MM-DD`（自动保留旧日快照与 SQLite 备份），异常时可执行 `npm run data:rollback`。
3. **离线周报（手动触发，默认关闭定时）**：运行 `npm run growth:weekly` 更新 `reports/SEARCH-GROWTH-REPORT.md`。

## 4. 上线前必须由真人审批的事项
1. 人工审阅首页及核心专题视觉、文案、推广披露与数据核验声明。
2. 审核通过后更新 `private/review/approvals.json`（填入 `approvedBy`、`approvedAt`、`expiresAt`，并将 `releaseApproved: true, status: "APPROVED"`）。
3. 取得明确部署授权后运行 `APPROVAL_GRANTED=true npm run build:production` 生成正式隔离包 `dist/`，按 `reports/APACHE-GUIDE.md` 上传并核验真实 404、单跳 301 与 `/pagefind/` WASM MIME。
4. 仅在另行取得索引提交授权后，方可将站点提交至 Google Search Console / Bing Webmaster Tools。
