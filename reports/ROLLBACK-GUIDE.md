# ROLLBACK-GUIDE — 数据、构建与部署回退操作指南

## 1. 数据导入回退（SQLite 快照恢复）
- 每次执行 live `npm run data:import` 前，系统自动在 `private/database/backups/` 创建带时间戳的完整 SQLite 备份快照（如 `banbencha-<timestamp>.sqlite`）。
- 发现导入异常时执行：
  ```bash
  npm run data:rollback
  npm run data:validate
  ```
- 重新导入相同批次保证幂等（新增事实 = 0、新增快照 = 0）；跨日期快照按 `(offerId, snapshotDate)` 追加，不覆盖历史记录。

## 2. 本地预览与静态构建回退
- 本地私有预览输出目录为 `dist-preview/`，正式受控构建输出目录为 `dist/`，两者物理隔离。
- 清理并重建预览包：
  ```bash
  rm -rf dist-preview .astro
  npm run build:preview && npm run search:index
  ```

## 3. Apache 生产目录原子回退（上线后适用）
1. 建议目标服务器使用版本化发布目录结构：
   - `/var/www/banbencha.com/releases/<YYYYMMDD-HHMMSS>/`
   - `/var/www/banbencha.com/public_html -> releases/<active>`
2. 回退时仅需原子切换符号链接并验证 HTTP 200 / 404 及 `/pagefind/`：
   ```bash
   ln -sfn /var/www/banbencha.com/releases/<previous_release> /var/www/banbencha.com/public_html
   apache2ctl configtest && systemctl reload apache2
   ```
3. 同时保留 `/etc/apache2/sites-available/banbencha.conf.bak` 以便配置级瞬时回滚。
