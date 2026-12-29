# LIGHTHOUSE-WEBVITALS — 本地 Chromium 实验室 Core Web Vitals 与无障碍审计

- **审计状态**：**PASS**
- **口径说明**：本地 Chromium 实验室实测（区分于线上真实用户 RUM/CrUX 数据；预算门槛：LCP ≤ 2500ms、CLS ≤ 0.10、Post-FCP TBT ≤ 200ms、0 破图、0 无障碍结构缺陷）。

| 页面路由 | 设备与视口 | FCP (ms) | LCP (ms) | CLS | Post-FCP TBT (ms) | DOM 节点 | 传输体积 (KB) | 破图 | 无障碍缺陷 | 状态 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` | desktop (1280x900) | 512 | 512 | 0.0058 | 89 | 636 | 102.5 | 0 | 0 | PASS |
| `/research/client-compatibility/` | desktop (1280x900) | 720 | 720 | 0 | 0 | 1498 | 178.2 | 0 | 0 | PASS |
| `/pricing/` | desktop (1280x900) | 412 | 412 | 0 | 0 | 1351 | 90.8 | 0 | 0 | PASS |
| `/tools/compatibility/` | desktop (1280x900) | 312 | 312 | 0 | 0 | 1061 | 115.6 | 0 | 0 | PASS |
| `/` | mobile (390x844) | 580 | 580 | 0 | 0 | 636 | 102.5 | 0 | 0 | PASS |
| `/research/client-compatibility/` | mobile (390x844) | 592 | 592 | 0 | 0 | 1498 | 178.2 | 0 | 0 | PASS |
| `/pricing/` | mobile (390x844) | 348 | 348 | 0 | 0 | 1351 | 90.8 | 0 | 0 | PASS |
| `/tools/compatibility/` | mobile (390x844) | 232 | 232 | 0 | 0 | 1061 | 115.6 | 0 | 0 | PASS |
