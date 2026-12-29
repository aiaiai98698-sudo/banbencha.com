# APACHE-GUIDE — Apache 静态部署适配说明与上线前检查清单

- **真实 Apache 运行环境核验状态**：**NOT_RUN**（原因：当前为本地 macOS 开发与私有预览交付阶段，未取得目标生产服务器、目录及部署授权；严禁私自部署）
- **配置模板位置**：
  - `docs/apache/.htaccess.example`
  - `docs/apache/vhost.conf.example`

## 1. 上线前必须核对的 18 项 Apache 运维检查项

1. **Apache 版本**：确认 `apache2 -v` / `httpd -v` 为 Apache 2.4+。
2. **启用模块**：`mod_rewrite`、`mod_headers`、`mod_mime`、`mod_deflate`（或 `mod_brotli`）、`mod_ssl`。
3. **AllowOverride**：目标站点 `<Directory>` 允许 `.htaccess` 生效（至少 `FileInfo`），或将规则直接写入 VirtualHost。
4. **DirectoryIndex**：强制 `DirectoryIndex index.html` 并禁用目录浏览 `Options -Indexes`。
5. **深层 URL 刷新**：Astro 目录输出（`format: 'directory'`）使 `/platform/windows/`、`/clients/clash-verge-rev/`、`/brands/guangsuyun/` 等均映射物理 `index.html`，直接刷新返回 HTTP 200。
6. **真实 404（严禁全部回跳首页）**：`ErrorDocument 404 /404.html` 搭配 `RewriteRule ^ - [R=404,L]`，确保不存在的路径返回真实 HTTP 404 及 `noindex, nofollow`。
7. **单跳 301**：`http://www.banbencha.com` 与 `http://banbencha.com` 均通过单跳 301 跳转至 `https://banbencha.com`。
8. **HTTPS 与规范域名**：统一规范域名 `https://banbencha.com/`，与所有页面 `<link rel="canonical">` 一致。
9. **静态资源与字体 MIME**：显式配置 `.woff2` / `.woff` / `.svg` MIME 类型。
10. **Pagefind WASM MIME**：显式配置 `AddType application/wasm .wasm`，保障 `/pagefind/` 客户端检索在 Apache 下正常加载。
11. **压缩策略**：启用 gzip/brotli 压缩 HTML、CSS、JS、JSON、XML、SVG 与 WASM。
12. **缓存策略**：`/assets/*` 长期不可变缓存（1 年）；`/images/*` 30 天；`/robots.txt` 300 秒；`/sitemap.xml` 零缓存（`max-age=0, must-revalidate`）。
13. **robots.txt 与 Sitemap**：正式获准构建（`APPROVAL_GRANTED=true BUILD_MODE=production`）输出 `Allow: /` + `Sitemap: https://banbencha.com/sitemap.xml`；禁止将私有预览 `dist-preview/` 上传至生产环境。
14. **敏感目录物理隔离**：仅上传隔离构建后的 `dist/` 静态目录，严禁上传 `private/`、`private-release/`、`reports/`、`scripts/`、`.git/` 或 SQLite 文件。
15. **上线前备份**：替换 `DocumentRoot` 前先完整打包保留原站点目录与原 Apache 配置副本。
16. **回滚路径**：保留上一版 `releases/<timestamp>/` 目录，通过符号链接原子切换回退（详见 `reports/ROLLBACK-GUIDE.md`）。
17. **发布前审批门禁**：必须先由真人审批更新 `private/review/approvals.json`（`releaseApproved: true, status: "APPROVED"`），再运行 `APPROVAL_GRANTED=true npm run build:production`。
18. **索引提交独立授权**：搜索引擎站点验证与 IndexNow 提交（`npm run indexnow:dry`）须另行取得用户明确授权，绝不自动提交。
