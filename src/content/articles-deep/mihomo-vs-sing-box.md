## 双核并立格局：为什么现代代理选型绕不开 Mihomo 与 sing-box

在早期原版 Clash 停止维护之后，截至 2026-12-29 的开源代理生态已清晰收敛为两大主力内核：一端是延续经典规则习惯并持续扩展协议栈的 [Mihomo 内核档案](/clients/mihomo/)，另一端是从底层重构模块化数据管线的 [sing-box 内核档案](/clients/sing-box/)。无论用户日常接触的是桌面图形客户端、移动应用还是 OpenWrt 软路由插件，背后真正负责协议握手、加密传输与分流调度的引擎，绝大多数都归属这两大生态阵营（关于五层技术架构总览以及 Xray-core 的定位分工，可对照 [内核关系专题](/kernels/) 与 [万字兼容性指南](/research/client-compatibility/)）。

许多用户在面对「该选 Mihomo 还是 sing-box」时，常被主观体感或碎片化断言左右。本文不虚构跑分与延迟基准，严格依据 2026-12-29 公开文档，从配置哲学、二进制规则集、版本策略、客户端生态、终端资源特征与机场订阅现实六个维度拆解选型依据。

## 配置哲学分野：包容型 YAML 策略体系与强类型 JSON 管线

Mihomo 与 sing-box 最本质的分水岭，在于二者对「配置文件应当如何表达代理拓扑与分流意图」秉持截然不同的工程哲学。

<strong>Mihomo 沿袭面向人类阅读与增量扩展的 YAML 策略模型</strong>。它继承了 `proxies`、`proxy-groups`、`rules`、`dns` 与 `tun` 分区，支持井号注释、锚点复用及较宽松的字段容错：既能用 `include-all` 加正则自动分组，也能借 `dialer-proxy` 串联前置链式代理，或在桌面端用局部覆写追加少量规则。但 YAML 对空格缩进敏感，混入制表符即报错，未加引号的纯数字密码或 `NO`、`OFF` 等缩写还可能被隐式转型。

<strong>sing-box 坚持强类型、显式声明的模块化 JSON 管线</strong>。配置由 `log`、`dns`、`inbounds`、`outbounds`、`route` 与 `experimental` 严格组成，解析器对类型与未知键名零容忍——遇到拼写失误或已移除的旧字段会直接报错拒载。它以 `detour` 串联出站链，并将嗅探与 DNS 劫持统一收拢进路由动作管线，适合程序化生成与自动化校验；门槛在于标准 JSON 不支持注释、手写冗长，普通用户通常依赖生成器或带转换层的客户端。

| 对比维度 | Mihomo 内核（原 Clash.Meta） | sing-box 内核 |
| :--- | :--- | :--- |
| <strong>配置语法与校验</strong> | YAML 为主，支持注释与动态策略过滤，对历史字段容错较高 | 严格强类型 JSON，不支持标准注释，遇未知或废弃字段直接中止 |
| <strong>二进制规则集</strong> | `.mrs`（Mihomo Rule-Set），按 `domain` / `ipcidr` 拆分编译 | `.srs`（sing-box Rule-Set），单文件可组合多维复合路由条件 |
| <strong>破坏性变更节奏</strong> | 渐进增量扩展为主，既有订阅模板跨次版本存活周期较长 | 按次版本定期弃用并移除旧字段，强依赖配置同步迁移 |
| <strong>主流承载客户端</strong> | Clash Verge Rev、FlClash、Clash Party、CMFA、OpenClash、Nikki | SFA/SFI/SFM 官方端、Hiddify、Karing、NekoBox、HomeProxy |
| <strong>机场原生下发度</strong> | 绝大多数机场默认直出兼容 Mihomo 的 YAML 订阅 | 仅部分面板提供直出 JSON，且常滞后于上游新次版本语法 |

## 二进制规则集深剖：MRS 与 SRS 的格式定位及工程权衡

现代分流配置往往需要覆盖数万条域名与 IP 网段。早期依靠纯文本规则列表或庞大单片式 GeoSite / GeoIP 数据库的做法，在启动瞬间需要耗费大量内存构建匹配树，对内存配额高度紧张的移动端（例如 iOS 网络扩展进程）和低配硬路由器极易触发加载缓慢或闪退。正因如此，两大内核各自演化出了专属的预编译二进制规则集方案。

<strong>Mihomo 的 `.mrs`（Mihomo Rule-Set）主打把体量最庞大的纯域名与纯 IP 段规则极致轻量化</strong>。在配置中经由 `rule-providers` 声明 `format: mrs` 后，内核不再逐行扫描文本规则，而是直接读取经 `mihomo convert-ruleset` 预编译生成的紧凑数据结构，大幅降低解析与驻留开销。工程实践中需特别留意两点：其一，`.mrs` 严格对应 `behavior: domain` 与 `behavior: ipcidr`，若用户的分流规则包含进程名、目标端口等 `classical` 复合条件，仍须保留少量文本规则或常规 `rules` 条目配合；其二，如果错把 `.mrs` 文件绑定到了 `behavior: classical`，配置校验会直接报错拦截。

<strong>sing-box 的 `.srs`（sing-box Rule-Set）则全面承担了替代传统 Geo 数据库的底座职责</strong>。通过 `sing-box rule-set compile` 可将源 JSON 规则定义编译成 `.srs` 二进制文件，既支持本地离线加载，也支持远程定期拉取更新。与 `.mrs` 按单维度拆分不同，单个 `.srs` 内部即可同时组合域名、后缀、关键词、IP CIDR、端口乃至逻辑反转等多种判定条件，直接服务于 `route.rules` 与 DNS 分流。在配置远程 `.srs` 时，还应注意合理指定 `download_detour` 出站标识，避免首次启动尚未拉通代理时因远程规则集无法下载而陷入引导死锁。更重要的是，<strong>`.mrs` 与 `.srs` 二进制格式完全互不兼容</strong>，跨生态迁移时必须同步切换至对应内核的预编译规则源或从上游源码重新编译。

## 版本演进与破坏性变更策略：渐进兼容与激进清理的两条路线

决定用户长期维护轻松与否的核心变量，并非单一协议的有无，而是两个内核截然不同的版本治理纪律（版本时间线与语法差异可对照 [版本查询数据库](/versions/)、[版本对比工具](/tools/version-diff/) 与 [更新日志档案](/changelog/)）。

<strong>Mihomo 的演进偏向「渐进兼容、稳态扩容」</strong>。从 `1.18.x` 迭代至 `1.19.x` 的历程中，Mihomo 持续吸纳 VLESS Reality 扩展、Hysteria 2、TUIC v5、AnyTLS 以及更稳健的 `sniffer` 域名嗅探与 `tun` 路由收敛特性，同时尽可能保持既有 `proxies` 与 `proxy-groups` 语法向后可用。对普通用户而言，常规小版本升级后，旧机场订阅和自己微调过的 YAML 覆写通常无需重写即可平滑过渡。

<strong>sing-box 则严格践行「架构洁癖、按期断舍离」</strong>。官方在 `1.9`、`1.10`、`1.11` 及后续次版本之间维护了公开的弃用迁移路线图并按期移除旧设计：典型变动包括彻底淘汰旧版内置 `geoip` / `geosite` 字段以全面转向 `rule_set`；重构并移除早期挂在入站上的 `sniff` 选项以及 `block`、`dns` 等特殊出站类型，将其统一替换为 `route.rules` 中的规则动作（`action: sniff`、`action: hijack-dns`、`action: reject`、`action: route`）；并陆续收拢 `tun` 中的 `inet4_address` 等旧键名为统一的 `address` 字段。这种机制让 sing-box 代码库长期保持清爽，但也意味着<strong>一份按 `1.9` 或 `1.10` 语法生成的 JSON 模板，在客户端升级到 `1.11` 或更高版本后很可能当场报错无法启动</strong>。因此维护 sing-box 环境前，必须养成先读变更日志并按 [回退与降级指南](/guides/rollback/) 保留可用备份的习惯。

## 全平台客户端生态版图：图形外壳、移动终端与路由插件对照

弄清内核与图形客户端的映射关系，可以避免在换设备或查教程时把两套配置体系张冠李戴。

<strong>Mihomo 生态</strong>在桌面端沉淀了多款风格分明的活跃开源外壳：[Clash Verge Rev](/clients/clash-verge-rev/) 以稳健和丰富的局部覆写能力受到广泛采用，[FlClash](/clients/flclash/) 强调桌面与移动端界面的高度统一，[Clash Party](/clients/clash-party/) 主打直观可视化策略与规则管理；安卓移动端由 [Clash Meta for Android](/clients/clash-meta-for-android/) 与 FlClash 承担主力；OpenWrt 路由器端既有沉淀深厚、开关极全的 [OpenClash](/clients/openclash/)，也有面向新一代 nftables 防火墙体系、架构更精简的 [Nikki](/clients/nikki/)。

<strong>sing-box 生态</strong>的突出特色在于上游团队直接维护全平台原版客户端，涵盖安卓 [SFA](/clients/sing-box-android/)、苹果移动 [SFI](/clients/sing-box-ios/)、苹果桌面 [SFM](/clients/sing-box-macos/) 与 [sing-box for Desktop](/clients/sing-box-desktop/)，对新内核语法响应最快，但界面刻意克制、要求使用者自备合规 JSON。为了降低日常导入门槛，社区衍生出内置订阅转换与统一界面的 [Hiddify](/clients/hiddify/)、[Karing](/clients/karing/) 以及安卓 [NekoBox](/clients/nekobox-android/)；路由端由 [HomeProxy](/clients/homeproxy/) 与 OpenWrt 原生 nftables 深度协同；多核桌面常青树 [v2rayN](/clients/v2rayn/) 亦支持按需切换至 sing-box 核心运行。

| 使用平台 | Mihomo 生态代表客户端 | sing-box 生态代表客户端 | 选型与配置切换关注点 |
| :--- | :--- | :--- | :--- |
| <strong>桌面端（Win / macOS / Linux）</strong> | Clash Verge Rev、FlClash、Clash Party | Hiddify、Karing、SFM / Desktop、v2rayN（可选核） | 需区分原生配置直出与外壳内置转换层 |
| <strong>Android 移动端</strong> | Clash Meta for Android、FlClash | SFA（官方）、Hiddify、Karing、NekoBox | 官方 SFA 强校验 JSON，Hiddify / Karing 兼容多种导入 |
| <strong>iOS / iPadOS</strong> | Stash（兼容 Mihomo 语法的商业应用） | SFI（官方）、Hiddify、Karing | 需精简二进制规则集以严守网络扩展内存天花板 |
| <strong>OpenWrt 路由器</strong> | OpenClash、Nikki | HomeProxy | 须优先核查闪存余量、nftables 固件代际与 CPU 架构 |

## 路由器与移动端的内存及闪存开销特征

在运行内存与硬盘空间充裕的桌面电脑上，两个内核的基础资源占用往往难以察觉差别；可一旦部署到 [路由器专题](/platform/router/) 中的低闪存硬路由，或是沙箱配额严苛的 [Android 专题](/platform/android/) 与 [iOS 专题](/platform/ios/) 终端，编译裁剪方式与规则载入策略就会直接决定长期稳定性。

<strong>闪存与编译裁剪层面</strong>，双核同为 Go 静态二进制，体积高度受功能标签影响。sing-box 提供细粒度 Build Tags（如 `with_gvisor`、`with_quic`、`with_utls`、`with_wireguard`、`with_clash_api`），OpenWrt 维护者可按闪存余量按需裁剪；插件层面，[OpenClash](/clients/openclash/) 因附带完整 Web 脚本与辅助依赖，闪存占用高于精简架构的 [Nikki](/clients/nikki/) 与 [HomeProxy](/clients/homeproxy/)。

<strong>运行内存与协议栈层面</strong>，iOS 的 `NEPacketTunnelProvider` 网络扩展受到系统严格的内存硬顶约束，低配硬路由也普遍缺乏交换分区。在这类受限平台上，防止进程频繁被系统回收的核心抓手并非纠结内核阵营，而是全面采用按需精简的 `.mrs` 或 `.srs` 二进制规则集取代数万行纯文本规则，并结合宿主机内核版本审慎权衡 TUN 协议栈（在系统内核网络特性完备的前提下，`system` 栈通常比纯用户态 `gvisor` 栈减少额外内存缓冲压力）。

## 机场订阅生态现实：为什么 Mihomo YAML 仍是主流以及转 sing-box 的代价

脱离真实订阅供给谈论选型，很容易让日常使用陷入反复改模板的消耗。截至 2026-12-29，主流机场服务商最普遍、也最优先保障的第三方完整订阅格式依然是 <strong>Mihomo YAML</strong>。原因很直接：绝大多数机场后端沿着早年 Clash 模板演进，只需在节点序列化层补齐 `vless`、`hysteria2`、`tuic` 等新字段，即可在保留地区策略组与默认分流规则的前提下，让全平台 Mihomo 客户端实现复制链接一键可用（导入核对细则见 [订阅导入教程](/guides/import/)）。

相对地，直出 sing-box JSON 的机场覆盖面仍显著偏窄，而且即便部分面板提供了 sing-box 入口，其服务端模板也常滞留在 `1.9` 或 `1.10` 语法阶段，直接喂给新版客户端极易触发废弃字段拒载。因此不少 sing-box 用户不得不引入转换环节——或依靠 Hiddify / Karing 的本地转译层，或自己维护本地与自托管的模板转换管线。这条额外链路必然带来三项工程代价：跨语法映射中的<strong>特性折损</strong>（如复杂前置链式代理或动态正则分组未必能无损还原）、上游次版本演进后的<strong>模板追更成本</strong>，以及若误用不可信公共在线转换站所引入的订阅密钥暴露风险。

## 工程化选型决策树：什么时候该选 Mihomo，什么时候该上 sing-box

综合配置语法、升级纪律、硬件约束与订阅现状，可对照以下四条决策分支锁定方案，并借助 [版本兼容性查询器](/tools/compatibility/) 完成最终复核：

1. <strong>追求省心维护、直接导入机场原生订阅的绝大多数桌面与手机用户</strong>：优先选择 <strong>Mihomo 生态</strong>（桌面 [Clash Verge Rev](/clients/clash-verge-rev/) / [FlClash](/clients/flclash/) / [Clash Party](/clients/clash-party/)，安卓 [CMFA](/clients/clash-meta-for-android/) / FlClash）。其向后兼容策略温和、YAML 局部覆写灵活，能在保持现代协议支持的同时将升级排查频率压到最低。
2. <strong>偏好强类型声明式管线、看重上游统一官方全端软件（SFA / SFI / SFM）或习惯自建节点与自动化模板编排的进阶用户</strong>：优先选择 <strong>sing-box 生态</strong>。当你掌握配置生成权并习惯在跨次版本升级前对照官方弃用日志迁移模板时，sing-box 的模块化结构与复合 `.srs` 规则表达会极具工程美感。
3. <strong>OpenWrt 路由器长期值守场景</strong>：先通过 SSH 查清可用闪存、运行内存与固件防火墙代际（是否为 nftables）。硬件富余且偏好图形化深度操控选 [OpenClash](/clients/openclash/)（切至 Mihomo 核心并全面启用 `.mrs`）；看重精简体积与原生 nftables 融合，则在 Mihomo 线选 [Nikki](/clients/nikki/)，在 sing-box 线选 [HomeProxy](/clients/homeproxy/)。
4. <strong>多台设备协同的家庭与办公环境</strong>：尽量让主力电脑、手机与路由器收敛到同一套内核阵营，避免同时维护两套规则源与转换脚本；若确实需要跨双核共存，请坚持本地或私有自托管转换流程，并定期盘点各端核心版本号，防止长期未更的单一设备拖累整体新协议启用。
