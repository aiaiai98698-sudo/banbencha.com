## 为什么必须尽快告别已停更的 Clash for Windows 与原版内核

尽管 Clash for Windows（常简称为 CFW）曾是桌面端最普及的图形代理软件，但截至 2026-12-29，这款软件连同其底层依赖的原版 Clash / Clash Premium 内核已经停止上游维护并归档多年。不少用户抱着“能凑合用就不想折腾”的心态继续将其保留在主力工作机上，但从软件工程与系统安全视角审视，继续使用已归档客户端正在持续积累三类现实风险：

- <strong>冻结在历史版本的 Electron 与 Chromium 运行时安全债务</strong>：CFW 基于多年前的 Electron 框架打包，内置的 Chromium 渲染引擎、Node.js 运行时以及本地控制器接口自停更后再未获得任何上游安全补丁。代理软件长期处于开机自启、高权限常驻后台且频繁解析外部远程订阅文件（YAML、内嵌规则甚至自定义脚本）的位置，老旧运行时一旦暴露渲染或解析漏洞，风险敞口远大于普通离线工具。
- <strong>现代代理协议与规则集生态的全面断代</strong>：原版 Clash / Clash Premium 内核仅原生覆盖传统 Shadowsocks、VMess 与 Trojan，完全无法解析如今服务商普遍部署的 `VLESS Reality`、`Hysteria2`、`TUIC v5`、`Shadowsocks 2022` 与 `AnyTLS`，也无法直接加载新一代高效的二进制规则集（`.mrs` / `.srs`）。继续死守 CFW，结果要么是导入新订阅直接报错，要么被服务端按 `User-Agent` 过滤掉绝大部分可用节点，甚至被迫冒险依赖来历不明的在线转换站点。
- <strong>官方源消失后的供应链投毒高发区</strong>：因为原始 GitHub 仓库早已删除，如今在搜索引擎与网盘分享中流传的所谓“CFW 复活版”“CFW 汉化增强版”“Win7 魔改修复版”，缺乏可验证的官方签名链与源码透明构建流程，极易夹带窃取浏览器凭据或篡改系统代理的恶意载荷。关于停更软件的完整风险评估，可进一步查阅 [旧系统兼容专题](/platform/legacy/) 与 [内核关系专题](/kernels/)。

平滑迁移其实并不复杂，只要按顺序做好数据剥离、规则映射与旧服务清理，完全可以在不丢失任何订阅地址与自定义分流逻辑的前提下完成无痛切换。

## 目标继任生态选型：Clash Verge Rev、Mihomo 系还是 sing-box 路线

离开 CFW 之前，先明确你准备迁往哪一条活跃维护的技术路线。两类主流生态各有明确的工程定位，不必盲目跟风，对照自己的配置习惯与多端设备组合选择即可：

| 迁移目标路线 | 代表桌面客户端与底层内核 | 适合人群与核心迁移优势 | 需提前注意的配置边界 |
| :--- | :--- | :--- | :--- |
| <strong>Mihomo 延续路线（最平滑）</strong> | [Clash Verge Rev 档案](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/)、[Clash Party](/clients/clash-party/) + [Mihomo 内核档案](/clients/mihomo/) | 原生延续 YAML 配置模型，学习成本最低，支持全局合并与脚本覆写，内置规范服务模式 | 需把旧版 CFW 的 Mixin / Parsers 改写进新版覆写机制，勿直接照搬废弃 Premium 字段 |
| <strong>sing-box 统一路线</strong> | [sing-box 桌面端](/clients/sing-box-desktop/)、[Hiddify](/clients/hiddify/)、[Karing](/clients/karing/) 或 [v2rayN](/clients/v2rayn/) + [sing-box 内核档案](/clients/sing-box/) | 适合机场原生提供 sing-box JSON 订阅，或希望与 iOS（SFI）、Android（SFA）、OpenWrt（HomeProxy）统一配置体系的用户 | JSON 语法严格，跨次版本升级需留意官方废弃字段变更，不直接读取 Clash YAML |

对于绝大多数原本熟悉 CFW 界面、手里握着标准 Clash / Mihomo YAML 订阅链接的 Windows 或 macOS 用户而言，<strong>[Clash Verge Rev 档案](/clients/clash-verge-rev/)</strong>（或其他调用 Mihomo 内核的活跃桌面客户端）通常是最省心的第一站：基于 Tauri 或现代轻量化框架，内存占用显著低于老旧 Electron 壳，同时保留了清晰的代理组、日志、连接监控与覆写体系。动手下载前，建议先通过 [版本兼容性查询器](/tools/compatibility/) 核对本机操作系统版本与 CPU 架构（区分 `x64` 与 `ARM64`），并只从官方 GitHub Releases 核验 SHA-256 哈希后获取安装包。

## 零数据丢失迁移前的四项资产盘点与精准导出

迁移失败或“换完软件反而报错”的头号原因，是把旧版 CFW 目录里的所有文件一股脑复制粘贴进新软件。必须牢记一条硬纪律：<strong>只迁移纯文本订阅凭证与业务规则逻辑，严禁复制旧版内核二进制（如 `clash-win64.exe`）、旧版服务程序、旧版 `Country.mmdb` 残留或 Electron 应用缓存</strong>。

在停止旧软件之前，打开 CFW 主界面点击 Home Directory 进入本地数据目录（Windows 默认常见于用户配置目录下的 `.config\clash\`，或便携模式下的 `data\` 目录），逐一盘点并备份以下四类核心资产到一个新建的桌面临时文件夹中：

1. <strong>原始远程订阅链接清单</strong>：打开 `profiles\list.yml`（或在 CFW 的 Profiles 页面逐个右键复制订阅地址），将每条有效的远程订阅 URL、备注名称与更新周期整理成一份纯文本清单。注意：绝对不要把这份包含订阅鉴权 Token 的文件上传到公共云盘、在线笔记或聊天群，全程保持离线保管。
2. <strong>自定义分流规则与覆写意图</strong>：如果你曾在 CFW 中配置过 `Mixin`（全局混入配置）或 `Parsers`（订阅预处理解析器），请完整打开对应的 YAML 内容，提取出你真正需要的业务意图——例如哪几条公司内网域名必须强制 `DIRECT`、哪几段局域网 IP 需要绕过代理、是否自定义了 DNS 策略或追加了特定分流规则。
3. <strong>本地监听端口、局域网共享与绕过列表</strong>：记下 CFW 当前设置的 `Port`（老用户普遍习惯 `7890`，而 Clash Verge Rev 等新客户端默认多为 `7897`）、`Allow LAN` 开关状态以及 System Proxy 的 `Bypass` 绕过域名与网段清单。如果你平时在 IDE、Git、终端脚本或浏览器插件中写死了 `127.0.0.1:7890`，提前记下这个端口号，稍后在新客户端对齐设置就能避免整套开发环境代理失灵。
4. <strong>纯手工维护的自建节点片段</strong>：若有未托管在机场订阅里的本地静态 YAML 配置文件，将其单独拷贝备份，并检查内部是否存在过时的协议写法，以便在新客户端作为本地配置独立导入。

## 把 CFW 的 Parsers 与 Mixin 规则无损改写到 Clash Verge Rev 与 sing-box

很多资深 CFW 用户迟迟不敢迁移，主要卡在舍不得自己多年打磨的 `Mixin` 和 `Parsers` 规则。其实现代客户端早已提供了更清晰的等价机制，只需完成一次结构映射即可彻底摆脱旧格式包袱：

- <strong>CFW Mixin 迁移至 Clash Verge Rev 全局扩展配置（Global Merge）</strong>：CFW 中的 Mixin 本质上是对每份激活配置做顶层字段合并。在 Clash Verge Rev 中，你可以直接在订阅页右侧启用“全局扩展配置（Merge YAML）”，把需要统一覆写的 `dns`、`tun`、`sniffer` 或 `prepend-rules` 写入其中。需要特别留意的是，切勿把 CFW 时代专属于原版 Clash Premium 的陈旧语法（例如过时的 `ebpf` 字段或旧版 `tun` 驱动参数）原封不动粘贴进去，应参照 [Mihomo 内核档案](/clients/mihomo/) 的最新文档字段精简重写，并在启用前点击查看“运行时配置（Runtime Config）”核对最终合并结果是否合法。
- <strong>CFW Parsers 迁移至全局扩展脚本（Global Extend Script）</strong>：如果你的 CFW `Parsers` 用到了复杂的 JavaScript 逻辑（例如按正则批量重命名节点、动态插入自定义策略组或为特定订阅注入规则），对应到 Clash Verge Rev 中就是标准的 `function main(config)` 扩展脚本。将原有对 `rawObj` 的增删改逻辑平移到 `config` 对象并原样 `return config`，既能做到订阅每次自动更新后规则依然持久生效，又能通过脚本日志清晰定位语法问题。
- <strong>从 CFW YAML 规则切换至 sing-box JSON 结构</strong>：如果你选择一步到位迁往 [sing-box 内核档案](/clients/sing-box/) 生态，切忌寻找陌生的在线网页转换器去把带真实 Token 的 YAML 转成 JSON（这会直接泄露你的账户凭证，详见 [订阅导入规范](/guides/import/)）。正确做法是先向服务商获取原生 `sing-box JSON` 订阅，再把你此前记录的自定义直连域名、IP 网段与规则集，对照 sing-box 官方 `route.rules` 数组结构与 `.srs` 二进制规则集语法做干净重构。

## 卸载旧版 CFW、清除旧服务模式与修复系统代理残留的完整闭环

切忌在旧版 CFW 仍挂着后台服务与系统代理的状态下直接启动新客户端——两个程序同时争抢同一监听端口、同时改写系统代理注册表或同时挂载两套 Wintun 虚拟网卡，必然会引发难以解释的断网与规则失效。请严格按以下五步完成干净交接：

1. <strong>在旧版 CFW 内优雅关闭所有系统接管</strong>：打开旧版 CFW，先关闭 `System Proxy` 开关，再关闭 `TUN Mode` 开关，取消勾选 `Start with Windows` 开机自启。如果曾经安装过 CFW 的服务模式，务必进入 `General → Service Mode → Manage` 点击 <strong>Uninstall</strong>，等待地球图标恢复灰色，确保老旧的 Windows 系统服务被完整移除。
2. <strong>核实进程彻底退出与系统代理清零</strong>：右键系统托盘彻底退出 CFW，打开任务管理器确认后台已不存在任何残留主程序或 `clash-win64` 核心进程。随后进入 Windows “设置 → 网络和 Internet → 代理”，确认手动代理开关已处于关闭状态；如果曾使用过高级服务命令，也可检查旧版服务项是否已彻底注销，防止留下孤儿服务与残留回环端口陷阱。
3. <strong>安装官方新版客户端并刷新现代化订阅</strong>：从官方仓库下载并校验目标客户端（如 Clash Verge Rev），完成安装后先将此前盘点的原始远程订阅 URL 逐一导入。导入成功后第一时间查看节点总数与协议类型，确认服务商已经按新客户端的 `User-Agent` 正常下发包含 VLESS Reality、Hysteria2 等协议的现代 Mihomo YAML 或 sing-box JSON，而不是依然返回缩水版旧配置（若拉取异常请对照 [订阅失败排障](/fix/subscription/) 定位原因）。
4. <strong>对齐本地端口、导入覆写并按需开启服务模式</strong>：若你的终端与开发工具依赖 `7890` 端口，在新客户端设置中将混合监听端口同步修改并填入此前的绕过列表；再将验证通过的 Merge 或 Script 覆写挂载生效。确实需要终端与全协议接管时，再在设置中安装新版客户端配套的系统服务模式并开启 TUN。
5. <strong>48 小时观察与安全清理</strong>：新环境连续稳定运行两天，确认浏览器、命令行工具、订阅定时更新与节点连通性（必要时参考 [节点超时排障](/fix/timeout/) 与 [回退指南](/guides/rollback/)）均无异常后，再卸载旧版 CFW 程序本体，并在确认不再需要核对历史规则后，彻底删除桌面上的明文订阅链接备份文件。

## 无法运行现代桌面客户端的老旧 Windows 7/8 机器止损方案

在迁移咨询中，有一类特殊场景必须给出明确诚实的工程止损边界：仍然运行 <strong>Windows 7 SP1 或 Windows 8 / 8.1</strong> 且因老旧行业软件或硬件驱动限制暂时无法升级系统的电脑。许多用户在这些机器上尝试安装 Clash Verge Rev 或 Clash Party 时，会遇到 WebView2 运行时拒绝安装、程序启动直接闪退或底层核心提示缺失系统 DLL 入口函数。

这并非安装包损坏，而是上游技术栈的客观硬截断：微软早已终止 Windows 7/8 安全支持及新版 WebView2 适配，Go 1.21 及以上版本编译器也正式移除了对旧版 Windows 内核系统调用的兼容，导致用新版 Go 编译的 [Mihomo 内核档案](/clients/mihomo/) 与 [sing-box 内核档案](/clients/sing-box/) 二进制无法在 Windows 7 上直接运行。面对这一硬边界，请严格遵守三条止损准则：

- <strong>绝不寻找所谓的“Win7 魔改新版”或继续裸奔旧版 CFW</strong>：任何宣称能绕过系统限制运行最新内核的非官方魔改包，都缺乏可验证的构建溯源，且 Windows 7 本身已失去操作系统级安全更新，叠加过期 Electron 客户端属于高危组合。
- <strong>优先通过上游受支持网关实现硬件级解耦</strong>：如果这台旧电脑确实必须联网工作，最稳妥的工程替代方案是把代理客户端和现代内核部署在局域网内一台受支持的 OpenWrt 软路由或现代主机上，让老旧 Windows 7 机器只作为局域网下游普通终端指向该网关或局域网代理端口，自身不再运行任何高风险停更代理软件。
- <strong>有条件时推进系统换代或物理隔离</strong>：对于普通家用旧硬件，将操作系统升级至受支持的 Windows 10/11 或轻量化现代 Linux 发行版，是从根源恢复现代代理内核与 TLS 1.3 根证书完整支持的根本解法；对于纯工控或离线业务机器，则应严格实施断网隔离。更多跨平台边界与版本生命周期核验，请延伸参阅 [旧系统兼容专题](/platform/legacy/)、[升级变更档案](/changelog/) 与 [万字兼容性指南](/research/client-compatibility/)。
