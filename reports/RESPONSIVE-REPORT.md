# RESPONSIVE-REPORT — 真浏览器 E2E、响应式与站内搜索验收报告

- **验收状态**：**PASS**
- **测试环境**：本地 ephemeral 端口（`127.0.0.1`）+ 真实 Chromium 浏览器
- **浏览器控制台错误数**：0
- **未捕获页面异常数**：0
- **真实 404 状态码验证**：`HTTP 404`（未重定向回首页）
- **无 JavaScript 静态可读性**：H1=`我的设备能用哪个版本？`，静态兼容矩阵行数=`8/8`
- **桌面端（1280px）24 个规划专题正常滚动可见性**：**24/24**（隐藏数：0）

## 1. 六档响应式宽度溢出与图片完整解码验收

| 视口宽度 | scrollWidth | innerWidth | 横向溢出 (px) | 破图数 | 状态 |
|---:|---:|---:|---:|---:|---|
| 360px | 360 | 360 | 0 | 0 | PASS |
| 390px | 390 | 390 | 0 | 0 | PASS |
| 768px | 768 | 768 | 0 | 0 | PASS |
| 1280px | 1280 | 1280 | 0 | 0 | PASS |
| 1440px | 1440 | 1440 | 0 | 0 | PASS |
| 1920px | 1920 | 1920 | 0 | 0 | PASS |

## 2. Pagefind 站内搜索实测结果

| 查询词 | 实测返回 | 状态 |
|---|---|---|
| `Clash Verge Rev` | 共找到 38 条匹配结果（关键词：Clash Verge Rev）。 | PASS |
| `Mihomo` | 共找到 40 条匹配结果（关键词：Mihomo）。 | PASS |
| `sing-box` | 共找到 40 条匹配结果（关键词：sing-box）。 | PASS |
| `光速云` | 共找到 15 条匹配结果（关键词：光速云）。 | PASS |
| `订阅失败` | 共找到 34 条匹配结果（关键词：订阅失败）。 | PASS |
| `Windows` | 共找到 40 条匹配结果（关键词：Windows）。 | PASS |
| `Android` | 共找到 40 条匹配结果（关键词：Android）。 | PASS |
| `2.2.3` | 共找到 5 条匹配结果（关键词：2.2.3）。 | PASS |
| `VLESS Reality` | 共找到 31 条匹配结果（关键词：VLESS Reality）。 | PASS |
| `TUN` | 共找到 34 条匹配结果（关键词：TUN）。 | PASS |
| `qwzxjklmnpv88412`（空结果验证） | 未找到与「qwzxjklmnpv88412」匹配的页面。建议尝试更短的关键词或切换全部分类。 | PASS |

## 3. 核心交互工具实测验证
- 首页兼容矩阵联动筛选：PASS
- `/tools/compatibility/` Win x86 明确不支持 + 订阅链接隐私拦截 + 重置：PASS
- `/tools/cost/` 年付 96 元 → 首付 96 CNY、折算 8.00 CNY/月、不可单月购：PASS
- `/tools/traffic/` 实际 10 GB × 2 = 20 GB；已计费 20 GB 保持 20 GB：PASS
- `/compare/` 只看差异 + 清空空状态：PASS

## 4. 保存的真实运行截图
- `reports/screenshots/home-1920px.png`
- `reports/screenshots/home-1440px.png`
- `reports/screenshots/home-1280px.png`
- `reports/screenshots/home-768px.png`
- `reports/screenshots/home-390px.png`
- `reports/screenshots/tool-compatibility-1280px.png`
- `reports/screenshots/pillar-1280px.png`
- `reports/screenshots/article-mihomo-singbox-1280px.png`
