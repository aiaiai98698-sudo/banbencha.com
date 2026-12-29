## 一个高频踩坑现场：客户端已是最新版，新协议却依然报错

很多用户在更新完桌面或路由器代理软件后，都会遇到同一件令人困惑的事：明明已经把客户端点到了最新版，机场后台也明确写着节点支持 VLESS Reality 和 Hysteria 2，可一导入订阅，不是节点数量少了一大半，就是在日志里不断刷出 `unsupported proxy type: hysteria2` 或 `vless` 字段解析失败。

造成这种错觉的根本原因只有一个——<strong>把「Clash 图形客户端」和「Mihomo 代理内核」当成了同一个东西</strong>。在中文教程与社群日常讨论里，「Clash」一词常常同时指代三件完全不同的事物：图形界面外壳、底层代理内核以及 YAML 配置语法。只要这三层概念没拆开，选软件、查版本、排故障就会处处碰壁。

## 拆解历史演进：从原版 Clash 到 Mihomo 内核

要彻底看懂现状，只需按时间线理清一次关键分叉：

1. <strong>早期阶段（原版 Clash / Clash Premium）</strong>：最早的 `Dreamacro/clash` 是一个纯命令行代理内核，随后社区围绕它开发了各类桌面与移动图形界面（如早期 Clash for Windows、原版 Clash for Android 等）。原版内核奠定了 `proxies / proxy-groups / rules` 这套经典 YAML 语法，但其核心本身只原生覆盖 Shadowsocks、VMess、Trojan 等传统协议。
2. <strong>协议扩展分支（Clash.Meta → Mihomo）</strong>：为了跟进 VLESS（含 XTLS-Vision、Reality）、Hysteria 2、TUIC v5、Shadowsocks 2022、AnyTLS 等新一代协议以及更精细的 DNS 嗅探（Sniffer）与规则集能力，开源社区在原有规则体系上持续演化出了 MetaCubeX 分支，最早名为 <strong>Clash.Meta</strong>，随后正式更名为 <strong>[Mihomo](/clients/mihomo/)</strong>。
3. <strong>上游停更与现代格局</strong>：2023 年底原版 Clash 内核及相关旧客户端停止维护并陆续归档（详见 [旧系统与停更风险](/platform/legacy/)）。此后，所有仍在活跃演进的「Clash 生态客户端」——包括 [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/)、[Clash Party](/clients/clash-party/)、[Clash Mi](/clients/clash-mi/)、[Clash Meta for Android](/clients/clash-meta-for-android/)、[OpenClash](/clients/openclash/) 与 [Nikki](/clients/nikki/)——本质上都是调用 <strong>Mihomo 内核</strong> 的图形界面或路由器管理外壳。

## Clash GUI 外壳与 Mihomo 内核的职责边界

把二者放到同一张分工表里，就能瞬间看清各自管什么、不管什么：

| 维度 | Clash 系图形客户端 / 路由器插件（外壳） | Mihomo 代理内核（引擎） |
| :--- | :--- | :--- |
| <strong>核心职责</strong> | 提供窗口界面、节点测速展示、订阅定时下载、YAML 覆写脚本管理、系统代理开关、托盘与开机自启 | 解析最终 YAML 配置、执行域名与 IP 分流匹配、处理 Fake-IP / DoH DNS 查询、执行代理加密协议握手与 TUN 转发 |
| <strong>版本号体系</strong> | 各软件独立编号（如 Clash Verge Rev `v2.2.3`、OpenClash `v0.46.050`） | 独立内核版本号（如 Mihomo `v1.18.10`、`v1.19.2`） |
| <strong>更新机制</strong> | 随安装包、应用商店或 LuCI 插件包更新 | 可能随 GUI 捆绑更新，也可能<strong>独立手动替换或切换通道</strong> |
| <strong>决定新协议支持吗？</strong> | <strong>不直接决定</strong>（仅影响界面能否展示参数或生成辅助覆写） | <strong>直接决定</strong>（协议实现、传输层指纹、Reality/HY2 握手全在内核内） |

完整五层技术架构（含 sing-box 与 Xray-core 的横向对比）可进一步阅读 [内核关系总览](/kernels/)。

## 配置语法层面的五大实操分水岭：原版 Clash YAML 与 Mihomo YAML 差异

许多机场后台至今仍把订阅格式笼统地标注为「Clash 订阅」，但从配置文件内部字段来看，老旧原版 Clash YAML 与现代 Mihomo YAML 已经形成了五道明确的技术分水岭——只要你的配置里出现了以下任意一项扩展能力，就必须由活跃维护的 Mihomo 内核接管，原版 Clash 内核要么直接拒载、要么静默失效：

1. <strong>出站协议与链式转发字段扩展</strong>：原版 Clash 仅认识 `ss`、`ssr`、`vmess`、`trojan` 等经典 `type` 标识；Mihomo 在此基础上原生引入了 `vless`（支持 `flow: xtls-rprx-vision`、`reality-opts` 与 `client-fingerprint`）、`hysteria2`（支持 `up`/`down` 带宽声明与 `obfs` 混淆）、`tuic`、`anytls` 以及 `2022-blake3-*` 系列 Shadowsocks 2022 加密方式，并且提供了强大的 `dialer-proxy` 字段，允许用户将某条代理节点的流量再经由另一条前置中转节点或策略组链式转发，而无需复杂的底层 Relay 分组嵌套。
2. <strong>规则提供者（`rule-providers`）全面迈向二进制 `.mrs`</strong>：早期 Clash Premium 的外部规则集普遍以纯文本 YAML 或列表形态下发，规则条目动辄数万行，加载慢且内存占用高。现代 Mihomo 引入了 `format: mrs` 预编译二进制规则集选项，配合 `behavior`（`domain`、`ipcidr`、`classical`）精细分类，使客户端在几乎不增加内存负担的前提下实现毫秒级规则重载，这对内存受限的路由器与移动设备尤为关键。
3. <strong>原生多协议域名嗅探（`sniffer`）模块</strong>：在原版 Clash 时代，当应用程序直接向 IP 地址发起连接或绕过系统 DNS 使用自带加密解析时，基于域名的分流规则极易失效。Mihomo 原生内置了面向 HTTP、TLS 与 QUIC 流量的深度嗅探能力，能够在连接建立瞬间还原真实目标域名并重新投入规则匹配，配合 `skip-domain` 白名单实现既精准分流又不误伤特殊协议的平衡。
4. <strong>虚拟网卡（`tun`）协议栈与路由防环路增强</strong>：现代 Mihomo 的 `tun` 配置块提供了更细粒度的 `stack` 选项（可在 `system`、`gvisor` 与 `mixed` 协议栈之间按系统特性权衡吞吐与兼容性）、更稳健的 `auto-detect-interface` 出站网卡自动识别以及 `strict-route` 路由收敛机制，显著降低了多网卡主机、WSL2 开发者环境或软路由旁路模式下的路由环路风险。
5. <strong>策略组动态过滤与多源聚合能力</strong>：Mihomo 扩展了策略组的 `include-all`、`include-all-proxies`、`include-all-providers` 以及正则表达式 `filter` / `exclude-filter` 语法，使得维护多机场或多地域自动分组时，不再需要像早期那样把上百个节点名逐一硬编码进 `proxies` 列表，大幅降低了机场增删节点时配置报错的概率。

## 为什么「只升级 GUI 不查内置内核」会导致 VLESS Reality / Hysteria 2 失效？

在实际使用中，至少有四种典型场景会导致「界面看起来很新，实际跑着的内核却很旧或完全不匹配」：

1. <strong>路由器插件与核心物理分离</strong>：在 OpenWrt 上，升级 [OpenClash](/clients/openclash/) 插件只会更新 Web 页面和初始化脚本，不会自动覆盖你先前手动放进 `/etc/openclash/core/` 的旧版核心二进制。更常见的情况是用户仍停留在早期默认勾选的旧版内核路径，未切换为 Meta（Mihomo）核心，结果导入 Hysteria 2 订阅时整批节点被静默丢弃。
2. <strong>桌面端多内核通道切换滞后或残留</strong>：诸如 [Clash Verge Rev](/clients/clash-verge-rev/) 或 [Clash Nyanpasu](/clients/clash-nyanpasu/) 支持在「设置 → Clash 内核」中切换稳定版（Release）与预览版（Alpha），部分老版本甚至曾保留旧内核切换项。如果用户在早前误选了旧内核、或覆盖升级时旧版后台服务进程（Service Mode）未同步重启刷新内核路径，前端显示的新版本号并不能代表底层实际接管流量的内核版本。
3. <strong>新协议字段依赖具体的 Mihomo 次版本门槛</strong>：即便底层已经是 Mihomo，不同次版本之间对新特性的支持也存在时间差。例如较新的传输参数、Shadowsocks 2022 扩展、AnyTLS 支持、或某些 Reality `reality-opts` / `client-fingerprint` 与 Hysteria 2 `obfs` 参数修正，都要求 Mihomo 达到对应的最低版本（如从 `1.18.x` 升级至 `1.19.x`）。只盯着 GUI 界面版本号，根本看不出内核停留在哪一代。
4. <strong>第三方机场定制版客户端「换皮不换核」</strong>：市面上部分商家自研的「一键客户端」本质是基于开源壳二次封装，界面看似现代，底层却长期锁定在一个两年前的旧内核版本上，一旦机场本身或用户导入其他订阅引入新协议，就会立刻出现不兼容。

## 桌面、手机与路由器跨端联动：如何避免「电脑能连、路由丢节点」

绝大多数用户并不是只在一台设备上使用代理——常见组合是主力电脑跑 [Clash Verge Rev](/clients/clash-verge-rev/) 或 [FlClash](/clients/flclash/)，安卓手机跑 [CMFA](/clients/clash-meta-for-android/) 或 FlClash，iOS 跑 [Stash](/clients/stash/)，家里软路由跑 [OpenClash](/clients/openclash/) 或 [Nikki](/clients/nikki/)。由于各终端软件的发版节奏、商店审核周期与内核捆绑方式各不相同，跨端使用同一份机场订阅时，极易出现「桌面端节点全齐、路由器或手机端却缺一半」的割裂局面。

要消除这种多端参差，建议建立三条简单的跨端治理习惯：第一，把全设备中<strong>内核版本最滞后的那台终端</strong>当作整个生态的「兼容下限」，尤其要定期检查长期开机无人过问的软路由核心版本；第二，当机场新上线 AnyTLS、新版 Reality 参数或 `.mrs` 规则集时，先在电脑端单点验证并核查所需 Mihomo 最低版本号，再依次同步更新手机与路由器核心，切忌只更一端就以为全端就绪；第三，如果在多端都启用了自定义覆写规则，尽量统一维护精简通用的纯规则片段，不要把针对某单一桌面壳写的特定 JavaScript 覆写硬套到路由器插件里，避免因执行环境差异造成配置加载失败。

## 从老旧 Clash 习惯迁移至 Mihomo 生态的四个关键检查点

如果你此前长期停留在早期 Clash 工具或旧版教程思维，向现代 Mihomo 客户端（如 [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/) 或 [OpenClash](/clients/openclash/) Meta 核心）过渡时，重点核查以下四个常见落差即可平稳衔接：

1. <strong>节点协议字段扩展</strong>：Mihomo 原生识别 `vless`、`hysteria2`、`tuic`、`anytls` 及 Shadowsocks 2022 加密方式；若发现机场面板同时提供「Clash」和「Clash.Meta / Mihomo」两个复制按钮，请始终优先选择带 Meta 或 Mihomo 标识的入口，避免服务端为了迁就旧版原版内核而主动裁掉新协议节点。
2. <strong>域名嗅探（Sniffer）与规则命中率</strong>：现代 Mihomo 普遍支持在配置中开启 TLS / HTTP / QUIC 域名嗅探，能够从纯 IP 流量中还原真实目标域名，显著减少因本地 DNS 缓存或应用直连 IP 导致的分流误判；但在启用自定义覆写脚本时，切勿把早期旧教程里针对原版 Clash 写的过时 `dns` 与 `tun` 片段整段盲目粘贴覆盖。
3. <strong>外部规则集（Rule Providers）与地理数据库</strong>：现代 Mihomo 支持 `.mrs` 二进制规则集格式，相比早期纯文本大列表加载更快、内存占用更低；在内存紧张的 iOS 端或低配路由器上，优先采用精简规则集可以显著降低内存溢出闪退概率。
4. <strong>升级节奏与回退预案</strong>：遇到跨大版本升级前，先做好配置目录备份并查阅 [升级记录档案](/changelog/)，确认无破坏性配置语法变动后再执行更新。

## 实操自检：三步确认你真正在跑新版 Mihomo

为了彻底告别「猜版本号」排障，每次遇到新协议节点连不上或导入丢节点，只需按顺序执行三步核验：

1. <strong>同时记录双版本号</strong>：不要只记软件名，务必打开客户端内核设置页或日志首行，分别记下「客户端版本」与「当前运行中的 Mihomo 内核版本」（具体各软件查看位置可对照 [客户端与内核版本识别指南](/articles/identify-client-version/)）。
2. <strong>对照版本库核实协议基线</strong>：将查到的 Mihomo 版本号带入 [版本查询库](/versions/) 与 [版本差异工具](/tools/version-diff/)，确认该版本是否已包含目标协议（VLESS Reality、Hysteria 2、TUIC v5、AnyTLS）且无配置字段冲突。
3. <strong>核实机场订阅确实输出了 Mihomo 格式</strong>：即便客户端与 Mihomo 内核全部是最新的，如果机场后台被错选为「老版 Clash 基础格式」而不是「Mihomo / Clash.Meta 格式」，服务端依然会在下发前就把 VLESS 和 Hysteria 2 节点预先过滤掉。导入核对与排障流程可继续查阅 [订阅导入指南](/guides/import/) 与 [订阅失败排障树](/fix/subscription/)。
