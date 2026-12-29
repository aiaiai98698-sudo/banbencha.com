## 1. 机场服务、客户端与代理内核的关系

在日常排查订阅导入失败、节点无法握手或特定系统无法开启全局代理时，绝大多数误判都源于把“机场服务”“图形客户端”与“代理内核”混为一个整体黑盒。事实上，从一条网络请求离开用户设备到通过远端节点转发，整个技术链路至少横跨四个彼此独立、各自演进的层级：<strong>机场服务与套餐权益层</strong>、<strong>订阅与配置格式层</strong>、<strong>客户端或路由前端层</strong>以及<strong>代理内核执行层</strong>。只有先厘清这四层的职责边界与依赖关系，后续的版本号核对、系统架构匹配与故障定位才不会张冠李戴。

### 1.1 四层技术解耦模型与故障归因

<strong>第一层是机场服务与套餐权益层</strong>。服务商负责维护远端服务器节点、部署传输协议、提供订阅接口以及定义流量周期、并发设备数或在线 IP 口径。根据本站项目方于 2026-12-27 整理核验的 79 家机场品牌档案与 560 条原始套餐记录，不同品牌在是否开放第三方通用订阅、是否提供多协议节点、设备数采用“同时在线设备”还是“同时在线 IP”口径等方面存在显著差异。需要特别强调的是，机场服务本身的线路速度、实时节点延迟、流媒体解锁表现以及长期在线率均属于动态变化的网络运行态，本站不编造任何测速跑分、延迟数据或稳定承诺，相关运行指标一律保留<strong>尚未核验</strong>状态，仅在项目资料范围内讨论订阅格式、客户端适配条件与条款口径。

<strong>第二层是订阅与配置格式层</strong>。订阅链接本质上是服务端向客户端下发结构化节点与分流规则的文本载体，常见规范包括传统 Clash YAML、Mihomo 扩展 YAML、sing-box 强类型 JSON、通用 Base64/URI 节点列表以及面向苹果生态的 Surge/Shadowrocket Conf 配置文件。同一家服务商的不同订阅接口可能输出不同格式，而不同客户端对同一格式中扩展字段的解析深度也不尽相同。因此，即便机场宣传页面标注“支持 Clash”，也不自动意味着其下发的特定 YAML 字段能被任意版本客户端无损加载。

<strong>第三层是图形客户端或路由前端层</strong>。诸如 [Clash Verge Rev](/clients/clash-verge-rev/)、v2rayN、FlClash、Clash Party、Clash Nyanpasu、[v2rayNG](/clients/v2rayng/)、[Shadowrocket](/clients/shadowrocket/)、Stash 以及路由器端的 [OpenClash](/clients/openclash/)、PassWall2、Nikki、HomeProxy，它们承担的是订阅拉取与管理、策略组可视化切换、本地覆写脚本预处理、系统代理开关、TUN 虚拟网卡拉起以及操作系统权限交互等前端编排职责。许多跨平台桌面客户端并不自行实现底层加密协议，而是通过进程通信或嵌入式接口调度下层代理内核完成真正的数据包转发。

<strong>第四层是代理内核执行层</strong>。真正解析代理协议、执行 TLS 握手、处理 DNS 分流与规则路由的是独立的代理内核程序，当前开源生态的三大主力分别为 [Mihomo 内核](/clients/mihomo/)（原名 Clash.Meta，最新已建档版本 v1.19.2）、[sing-box 内核](/clients/sing-box/)（最新已建档版本 v1.11.4）以及 Xray-core（最新已建档版本 v25.1.30）。在 [代理内核与生态全景](/kernels/) 中可以看到，<strong>Mihomo 是独立的代理内核而非图形桌面客户端</strong>，它被 Clash Verge Rev、FlClash、Clash Party、Clash Mi、Clash Meta for Android、OpenClash 与 Nikki 等众多界面客户端共同调用；而 sing-box 既可作为命令行核心运行，也支撑着 Karing、Hiddify、HomeProxy 以及官方 SFI/SFM/SFA 客户端；Xray-core 则长期承担 v2rayN、v2rayNG、v2rayA 与 PassWall2 的核心传输引擎角色。

| 技术层级 | 核心职责 | 代表实体或规范 | 典型不兼容诱因 |
| --- | --- | --- | --- |
| 机场服务与套餐层 | 提供节点、协议能力、订阅下发与并发条款 | 79 家建档品牌（项目资料核验日 2026-12-27） | 仅限自有客户端、套餐未开放第三方订阅、并发限制 |
| 订阅与配置格式层 | 承载节点参数、DNS 策略与分流规则 | Mihomo YAML / sing-box JSON / Base64 URI / Conf | 字段已弃用、新协议语法不匹配、编码或模板过旧 |
| 客户端与前端层 | 管理订阅、本地覆写、系统代理与权限调用 | Clash Verge Rev / v2rayN / FlClash / v2rayNG / Shadowrocket / OpenClash | 架构选错、WebView2/.NET 缺失、服务模式或商店受限 |
| 代理内核执行层 | 协议加解密、TLS/QUIC 握手、TUN 与路由执行 | Mihomo / sing-box / Xray-core / 旧版 Clash（已归档） | 内核版本过低不支持新协议、跨次版本配置语法破坏 |

### 1.2 为什么不能由单一层次推断全局兼容

在实际排障中，用户最常陷入两类逻辑误区。第一类是<strong>“以客户端外框代替内核能力”</strong>。以多内核桌面客户端 Clash Nyanpasu 或 v2rayN 为例，官方资料与社区实务均表明，同一界面外框下可以切换不同代理内核。本站规则库记录了一起典型的<strong>来源冲突</strong>案例：部分过时的第三方转载教程宣称某多内核客户端“安装即默认兼容全部新协议”，但 MetaCubeX 官方内核能力说明明确指出，已于 2023 年停止上游维护的旧版 Clash 原生或 Premium 内核根本不支持 Hysteria 2、VLESS Reality 或 TUIC v5。如果用户在多内核客户端里误切回旧版 Clash 内核，即便前端软件是最新发行版，所有 Hysteria 2 节点依然会直接握手失败。同样，在 v2rayN 中切换 Xray-core 与 sing-box 核心时，由于两者对传输参数和 TLS 扩展的实现存在差异，同一条节点配置换核心后无法连接属于正常架构边界，必须按当前实际启用的内核版本逐项核对。

第二类误区是<strong>“以软件兼容推断机场全套餐可用”</strong>。例如 [Clash Verge Rev](/clients/clash-verge-rev/) 获官方声明明确支持 Windows 10/11 x64 与 Mihomo YAML，但客户端对协议和格式的支持并不构成对任何机场套餐的兼容担保。部分机场品牌在特定低价或限定套餐中不提供第三方订阅链接，或者下发的订阅默认指向旧版 Clash 模板而非 Mihomo 模板；而在 iOS 端，[Shadowrocket](/clients/shadowrocket/) 与 Stash 属于独立收费的网络工具软件，购买应用本身不附带任何节点或机场订阅，且其对完整 Mihomo YAML 策略组的解析细节与桌面端 Mihomo 并非完全等价。

### 1.3 四类事实来源与未验证边界声明

为了避免将营销宣传、过时博客与官方工程约束混为一谈，版本查在全站研究与 [交互式兼容性查询工具](/tools/compatibility/) 中严格区分四类证据来源：

- <strong>官方声明</strong>：来自软件项目官方 GitHub Releases、官方文档站点或 App Store 开发者产品页的明文要求，例如 Clash Verge Rev 对 WebView2 与 64 位架构的限制、sing-box 官方迁移文档对旧 JSON 字段的移除说明、Nikki README 对 OpenWrt 24.10 及 Linux 内核 5.13 以上的硬性要求。
- <strong>项目资料核验数据</strong>：经项目方依据公开资料于 2026-12-27 整理校验的品牌档案、套餐周期与客户端口径，以及于 2026-12-09 至 2026-12-29 核对的 28 款客户端官方仓库入口与发行资产清单；此类记录明确标注观察日期，且在遇到套餐双值或主体近名风险时优先冻结相关字段并显式提示。
- <strong>社区问题报告</strong>：来自官方 Issue 追踪系统与技术社区高频复现的环境约束，例如安全软件拦截 Windows 服务模式进程，或 16MB 闪存与 128MB 内存硬路由运行完整 OpenClash 时触发存储耗尽与内存溢出，这类信息仅作排障方向与风险提示，不直接替代官方规格声明。
- <strong>未测试与尚未核验领域</strong>：对于未收录版本组合、未经隔离环境实测的跨品牌并发表现、以及动态波动的线路延迟和解锁状态，系统一律输出<strong>尚未核验</strong>，绝不因为缺少记录就推定“明确不支持”，也绝不因为同系列软件兼容就脑补“必然可用”。

## 2. 客户端版本号识别与跨版本比较逻辑

确认了客户端与内核的分离关系后，第二个高频致错环节就是版本号的误读与跨版本升级的盲目操作。很多用户在提交求助或对照旧教程时，只记得“装的是最新版”或把客户端外框版本号当作内核版本号，结果在对比差异、回滚故障或套用机场订阅模板时屡屡碰壁。建立规范的版本识别与比较逻辑，是避免“更新一次就全线断网”的关键防线。

### 2.1 双轨版本体系：客户端版本与内核版本必须分别记录

几乎所有现代代理客户端都采用<strong>前端版本与内核版本双轨并行</strong>的发布机制。即便客户端安装包在发布时内置了某一特定版本的代理内核，后续用户也可以在设置中手动切换 Alpha 测试核、更新内置核心或自行替换外部二进制文件，因此两者之间不存在永久固定的一一对应关系。

结合本站 [版本演进与发行档案](/versions/) 收录的官方 Releases 记录，可以清晰观察到这种双轨结构在不同平台上的具体体现：在桌面端，[Clash Verge Rev](/clients/clash-verge-rev/) 1.7.7（2024-09-12 发布）基于 Tauri v1 架构并内置 [Mihomo](/clients/mihomo/) 1.18.8；进入 2.0.3（2024-12-18 发布）后，底层应用框架跨大版本升级为 Tauri v2，内置内核随之步入 Mihomo 1.19.0；至 2.2.3（2025-04-20 发布）时，内置内核演进为 Mihomo 1.19.2，同时重点优化了 Windows 服务模式安装卸载流程与 ARM64 发行包签名。在移动端，[v2rayNG](/clients/v2rayng/) 1.9.28（2025-02-12 发布）在安卓前端之下封装了 Xray-core 25.1.30。而在路由器端，[OpenClash](/clients/openclash/) 0.46.050（2024-12-01 发布）虽然在 LuCI 界面层面适配了 OpenWrt 23.05 与 24.10 的 fw4 防火墙，但实际执行代理转发的 Mihomo Meta 内核二进制文件需要按路由器 CPU 架构单独下载或更新；PassWall2 同样存在“LuCI 界面插件已升级，但底层 Xray 或 sing-box 二进制仍是旧版”的典型分离现象。

因此，任何有效的兼容性核查或故障记录都必须同时写明四个坐标：<strong>客户端实体名称及版本号</strong>、<strong>实际启用内核名称及版本号</strong>、<strong>操作系统与版本</strong>以及<strong>处理器架构</strong>。如果只记录客户端版本号而省略内核版本号，在面对 VLESS Reality、Hysteria 2、TUIC v5 或 AnyTLS 等依赖新内核特性的节点时，根本无法判断故障出在前端配置生成还是内核协议缺失。

### 2.2 语义化版本、多段号与预发布标签的数值比较规则

跨版本比较最常见的基础错误，是将版本号当作普通字符串进行字典序对比。按照 ASCII 字符排序，字符串 <code>"1.9"</code> 会被错误地判定为大于 <code>"1.10"</code>，因为第二位字符 <code>'9'</code> 的编码大于 <code>'1'</code>。在严谨的语义化版本比较逻辑中，版本号必须先剥离前导字母 <code>v</code> 或 <code>V</code> 以及加号后的构建元数据，再将主版本号、次版本号、修订号及扩展数字段拆分为整数数组逐位比大小，因此 <code>1.10.0</code> 严格大于 <code>1.9.7</code>，<code>0.46.050</code> 与四段式日期版本号（如 Xray-core 的 <code>25.1.30</code>）也必须按逐段数值解析。

当核心数字段完全相同时，<strong>预发布标签与分支后缀</strong>决定先后顺序。按照工程通用优先级，稳定正式版严格高于同编号的任何预发布版本，而预发布阶段内部按成熟度由低到高排列为 <code>dev &lt; alpha &lt; beta &lt; pre &lt; rc &lt; 正式版</code>。以 [sing-box](/clients/sing-box/) 为例，<code>1.10.0-beta.1</code>（2024-09-18 发布）早于且低于 <code>1.10.0</code> 正式版，更低于后续修订版 <code>1.10.7</code>（2024-12-10 发布）。需要特别警觉的是带有自定义分支标识符的非标准版本号，例如社区流传的 <code>1.19.2-alpha-smart</code> 或特定魔改后缀。这类分支可能包含尚未合并进上游主线的实验性策略字段，既不能简单等同于同号正式版，也不应在未核对官方文档的情况下直接套用主线配置教程。

### 2.3 为何不能仅凭版本号大小推断升级影响

许多用户习惯性地认为“只要主版本号没从 1 变到 2，小版本升级就是无痛平滑的”。在代理内核生态中，这一假设已被大量官方变更证伪，最典型的案例莫过于 [sing-box 内核](/clients/sing-box/) 从 1.9 到 1.11 的跨次版本演进。依据官方发布说明与 [跨版本变更对比工具](/tools/version-diff/) 收录的发行日志：

- <strong>sing-box 1.9.7（2024-08-30）</strong>：属于 1.9 稳定维护分支，仍保留早期 geosite、geoip 与部分旧式入站出站字段，仅将这些遗留字段标记为弃用，尚未强制报错。
- <strong>sing-box 1.10.0-beta.1 至 1.10.7（2024-09 至 2024-12）</strong>：正式推进规则集（rule_set）重构与 TUN 地址写法整合，将旧版分离的 <code>inet4_address</code> 与 <code>inet6_address</code> 推进合并为 <code>address</code> 数组，并对 1.8 及更早遗留配置终止兼容。
- <strong>sing-box 1.11.4（2025-03-08）</strong>：进一步清理旧版 route 与 inbound 特殊字段，将流量嗅探（sniff）、DNS 劫持（hijack-dns）与域名解析（resolve）统一迁移至 <code>route.rules</code> 中的 <code>action</code> 规则动作机制。如果用户直接把客户端或内核升级到 1.11，而机场订阅转换模板仍停留在 1.9 或 1.10 语法，内核启动时会直接触发配置校验失败。

同样的逻辑也适用于桌面客户端的跨大版本迭代。例如 Clash Verge Rev 从 1.7.7 跨越至 2.0.3 时，由于底层框架由 Tauri v1 整体迁移到 Tauri v2，不仅不再适配未安装 Microsoft Edge WebView2 的老旧 Windows 系统，本地配置文件目录结构与权限校验也有所收紧。因此，<strong>版本号大小本身不能推导出升级收益或破坏范围</strong>，真正的判断依据永远是起点版本与目标版本区间内所有官方发行日志中记载的新增特性、配置变更与破坏性改动。如果在区间内缺少对应版本的官方日志，唯一负责任的结论就是标明“资料库未覆盖中间变更，请直接查阅上游官方 Releases”，而不是凭经验猜测“应该兼容”。

### 2.4 升级、回退不对称性与项目更名识别

跨版本操作还存在显著的方向不对称性。正向升级时，规范的客户端通常会附带配置迁移逻辑，但<strong>版本回退（降级）往往不具备向下兼容保证</strong>。高版本客户端在首次启动后可能已经重写本地配置目录、覆写脚本格式或状态数据库，若直接覆盖安装低版本程序，轻则导致自定义覆写失效、本地设置丢失，重则出现程序闪退或内核配置语法解析异常。因此，无论是 Clash Verge Rev 从 1.x 升级至 2.x，还是对 Clash Nyanpasu、Stash 进行大版本切换，升级或回退前完整备份本地配置目录与原始订阅地址都是不可省略的前置动作。

此外，在核对版本历史时必须警惕<strong>项目更名与仓库迁移</strong>带来的断层。本站已核验的两个高频实例值得重点关注：其一是桌面端 Clash Party，其原名为 Mihomo Party，现已统一迁移至 <code>mihomo-party-org/clash-party</code> 发布，旧教程若仍以 Mihomo Party 称呼，并不意味着项目停更，但升级前需按新旧版本说明核对覆写脚本的生效路径；其二是跨平台客户端 FlClash，其原 GitHub 仓库 <code>chen08209/FlClash</code> 在本次核验中已跳转至 <code>concord-net/FlClash</code>，用户不应盲信搜索结果中的第三方搬运镜像，而应始终追踪跳转后的官方发布页与安装包签名。

## 3. 操作系统与最低版本边界

解决了客户端与内核的版本识别问题后，兼容性判断的下一道硬门槛落在操作系统层面。用户经常在搜索框里输入“某客户端支持什么系统”，却很少追问“同一系统从哪一个子版本起才满足运行依赖”。实际上，现代代理客户端与内核对操作系统的要求早已不是笼统的“支持 Windows 或 macOS”，而是精确到内核编译目标、系统运行时组件与网络接管接口的刚性边界。

### 3.1 区分真实操作系统与跨端使用条件

在版本查的平台分类体系中，我们刻意将<strong>六类真实操作系统环境</strong>与<strong>两类使用条件</strong>分开建档。真实操作系统包括 [Windows 平台](/platform/windows/)、[macOS 平台](/platform/macos/)、[Android 平台](/platform/android/)、[iOS 平台](/platform/ios/)、[Linux 平台](/platform/linux/) 以及以 OpenWrt 为代表的 [路由器平台](/platform/router/)，它们各自拥有独立的安装包格式、权限模型、防火墙机制与系统级代理接口。

与之并列但属性完全不同的是<strong>多设备使用条件</strong>与<strong>旧系统使用条件</strong>。“多设备”并非某种操作系统，而是同时受机场套餐并发条款、在线设备数或 IP 限制以及多端订阅格式差异共同约束的使用场景。依据 2026-12-27 项目资料档案，虽然部分品牌（如光速云常规套餐记录）在商家说明中标称支持多设备或不限客户端数量，但资料同时强调这不自动等同于允许公开共享账号，且 79 家品牌中存在不少设备字段口径分歧（例如部分品牌卡片与说明对设备数记载不一致），用户仍必须在每一台不同系统的设备上分别安装匹配该系统与架构的客户端并核对订阅兼容度。“旧系统”则集中归类已超出主流运行时与安全补丁覆盖期的老旧环境，便于在查询阶段直接拦阻高风险部署。

### 3.2 决定最低系统版本边界的四股上游工程力量

主流代理客户端不断抬高最低操作系统版本门槛，并不是开发者有意抛弃老设备，而是由四股底层上游技术链条共同锁定：

- <strong>编程语言与内核编译工具链</strong>：Mihomo、sing-box 与 Xray-core 均采用 Go 语言开发。自 Go 1.21 与 Go 1.22 起，上游编译器官方正式移除了对 Windows 7、Windows 8、Windows 8.1 以及 macOS 10.14/10.15 以下旧系统的运行时支持。这意味着所有基于现代 Go 工具链编译的 Mihomo 1.19.x、sing-box 1.11.x 与新版 Xray-core 二进制文件，在系统调用层面就已与这些老旧操作系统彻底脱钩。
- <strong>桌面界面框架与系统渲染组件</strong>：现代桌面代理客户端正广泛从臃肿的 Electron 转向基于系统原生 WebView 的轻量框架（例如 Clash Verge Rev 2.0.3 起全面升级至 Tauri v2）。在 Windows 上，这类应用直接依赖 Microsoft Edge WebView2 运行时；在 Linux 上，则依赖发行版提供的 WebKitGTK 共享库；在 Windows 传统桌面阵营中，v2rayN 7.x 则与对应版本的 .NET 运行时深度绑定。只要旧系统无法正常安装上述运行时，即便勉强解压也只会出现白屏或直接报错退出。
- <strong>操作系统网络接管接口与驱动模型</strong>：想要稳定接管全局或分流流量，各系统均要求特定版本以上的底层接口。Windows 端 TUN 模式高度依赖现代 Wintun 虚拟网卡驱动与 Windows 10（1809 及以上）或 Windows 11 的网络栈；Android 端需要 Android 7.0 及以上环境提供稳定的 VpnService 与 TLS 根证书体系；iOS 与 iPadOS 端需要 iOS 14.0 及以上系统配合现代 NetworkExtension 框架；路由器端 OpenWrt 则以 22.03 引入的 firewall4（nftables）为重要分水岭，像 Nikki 这样的新一代透明代理插件更是将底线明确划定在 OpenWrt 24.10 及 Linux 内核 5.13 以上。
- <strong>现代 TLS 密码学套件与安全根证书</strong>：老旧系统不仅缺失底层系统调用，其内置的根证书列表与 TLS 1.3 支持往往早已过期。即便通过非官方手段强行启动旧内核，在拉取 HTTPS 订阅链接或建立 Reality、Hysteria 2 等现代加密隧道时，也极易触发证书校验失败或握手超时。

### 3.3 各平台最低支持基线与旧系统安全警示

综合本次已核对的官方 Releases 与平台资料，当前各主流操作系统的实用最低门槛可以概括为清晰的参考坐标：Windows 端应以 <strong>Windows 10（1809+）或 Windows 11 64 位系统</strong> 为基准；macOS 端以 <strong>macOS 11（Big Sur）及以上版本</strong> 为基准；Android 端以 <strong>Android 7.0 及以上系统</strong> 为基准；iOS 与 iPadOS 端以 <strong>iOS 14.0 及以上系统</strong> 为基准；Linux 桌面端应选择仍处维护周期的 Debian、Ubuntu、Fedora 或 Arch 主流 64 位发行版；路由器端建议以 <strong>OpenWrt 22.03、23.05 或 24.10（fw4）</strong> 为主线。

对于仍停留在 Windows 7、Windows 8、macOS 10.15 以下、Android 5/6 或 32 位桌面设备的读者，版本查在 [旧系统边界与风险说明](/platform/legacy/) 中持非常明确的审慎立场：<strong>旧系统命中硬性不兼容条件时，应直接判定为明确不支持，严禁将已停更软件或第三方魔改版作为安全主力方案推荐</strong>。诸如 2023 年已停止上游维护的 Clash 原版、Clash Premium 与 Clash for Windows，以及 2026-11-21 正式归档的 NekoBox for Android，它们不再获得安全漏洞修复，也不支持后续演进的现代代理协议。更危险的是，互联网上流传着大量号称“Win7 专版”“去限制修改版”的二次打包安装包，这类来历不明的二进制文件缺乏上游源码审计与官方签名校验，极易夹带恶意木马或凭据窃取逻辑。面对硬件与系统均已淘汰的旧设备，更稳妥的工程替代思路是在局域网边界部署合规的现代路由器或旁路由网关，或在安全评估后升级操作系统，而不是拿老旧终端冒险运行未经验证的魔改客户端。

## 4. x86、x64 与 ARM64 处理器架构差异

即使操作系统版本完全达标，如果下载的安装包与设备处理器指令集架构（ISA）不一致，依然会导致“无法安装”“安装后闪退”或“界面能打开但代理内核启动失败”。在版本查的兼容性判定引擎中，<strong>处理器架构与操作系统版本处于同等优先级</strong>：同一款客户端的同一个版本号，在 x64 与 ARM64 或 x86 架构下可能分别对应“官方明确支持”“存在已知限制”与“明确不支持”三种截然不同的结论。

### 4.1 常见架构别称与发行资产命名解码

开源项目的 GitHub Releases 页面往往面向开发者直接暴露编译器目标名称，不同项目对同一种处理器架构的命名习惯并不统一，普通用户极易在满屏的压缩包里选错文件。下表汇总了当前桌面、移动与路由器生态中最核心的六类架构命名对照与适用边界。

| 标准架构标识 | 发行包常见别名 | 位宽 | 主要对应设备 | 现代客户端构建现状 |
| --- | --- | --- | --- | --- |
| x64 | x86_64 / amd64 / win64 | 64 位 | Windows 与 Linux 台式机、笔记本、Intel Mac、x86 软路由 | 全生态主力支持，发行资产最齐全 |
| arm64 | aarch64 / apple-silicon | 64 位 | Apple Silicon Mac（M1/M2/M3/M4）、Windows on ARM、ARM64 Linux 与软路由 | 主流积极支持，Windows 需特别核对驱动 |
| arm64-v8a | aarch64-android | 64 位 | 2018 年后绝大多数安卓手机与平板 | 安卓端绝对主力 ABI，优先选用 |
| armeabi-v7a | armv7 / arm-v7a | 32 位 | 老旧 32 位安卓手机、入门级电视盒子或部分老 ARM 路由器 | 部分安卓端仍保留构建，体积需核对 |
| x86 | i386 / i686 / win32 | 32 位 | 老旧 32 位 Windows 电脑或极早期低功耗主机 | 主流现代桌面客户端普遍明确放弃构建 |
| mipsel | mipsel_24kc / mips / mipsle | 32 位 | 传统硬路由（如经典 MT7621 芯片方案） | 受闪存与内存容量双重挤压，运行压力大 |

在核对下载文件名时，有两条最容易踩坑的命名细节值得反复确认。第一，<strong>amd64 并不代表只能用于 AMD 处理器</strong>。由于历史上 AMD 率先主导了 64 位 x86 扩展指令集规范，Linux 发行版、Go 编译器以及 OpenWrt 固件至今普遍用 <code>amd64</code> 或 <code>x86_64</code> 统称所有 64 位 Intel 与 AMD 桌面及服务器处理器；相反，只有文件名写着 <code>x86</code>、<code>i386</code> 或 <code>win32</code> 时才表示 32 位架构。第二，<strong>arm64 与 aarch64 指向同一套 64 位 ARM 指令集</strong>，macOS 与 Linux 构建中经常混用这两种写法，例如 Clash Verge Rev 的 Apple Silicon 安装包命名常带 <code>aarch64.dmg</code>，而 Windows on ARM 与通用标签常写为 <code>arm64</code>，只要核对好对应操作系统即可视作同一架构族。

### 4.2 32 位架构退场与多架构转译的隐蔽陷阱

随着现代软件框架与内存安全机制的发展，32 位桌面架构（x86/i386）已基本退出主流代理客户端的官方支持范围。以 [Clash Verge Rev](/clients/clash-verge-rev/) 为例，其官方 Releases 资产列表仅提供 x64 与 arm64 构建，明确不提供 32 位 x86 安装包；绝大多数基于 Tauri 或 Electron 的现代图形客户端也采取了相同的策略。如果用户误在 32 位 Windows 系统上尝试运行 64 位安装包，操作系统会在加载阶段直接弹出不兼容提示。

更具迷惑性的问题出现在 <strong>ARM64 设备借助系统转译层运行 x64 程序</strong> 的场景。无论是 Apple Silicon Mac 内置的 Rosetta 2，还是 Windows 11 on ARM 内置的 x64 仿真转译，都能够让相当一部分用户态 x64 图形界面程序看似“顺利打开”。然而，代理客户端并不是普通的纯用户态记事本软件，它在开启 TUN 模式、注册系统服务或加载虚拟网卡驱动时会直接与操作系统内核层交互。<strong>操作系统内核模式驱动严格禁止跨架构转译加载</strong>。在 Windows on ARM 设备上，如果用户下载了 x64 版 Clash Verge Rev 并试图靠转译运行，界面也许能够正常显示，但一旦安装服务模式或调用 x64 版 Wintun 驱动，就会立刻触发驱动加载失败或 TUN 网卡无法创建。同样，在 Apple Silicon Mac 上运行未经适配的 Intel 版外框或错配 x64 内核二进制，不仅会带来持续的额外 CPU 与电量损耗，在调用系统特权辅助工具或更新内置内核时也更容易出现路径与签名异常。因此，凡是官方已提供原生 ARM64/aarch64 安装包的客户端，都必须严格坚持<strong>原生架构一致原则</strong>，绝不把转译运行当作长期正常方案。

### 4.3 图形前端与外部内核的跨二进制架构匹配

在“前端与内核分离”的架构下，架构一致性检查必须贯穿所有独立可执行文件。很多时候，用户给 Windows 电脑或 Linux 主机下载了正确的 x64 前端客户端，却在手动升级或从教程链接替换外部内核时误下了 arm64 或 32 位二进制；或者在 OpenWrt 路由器上通过软件包管理器安装了与架构无关的纯脚本 LuCI 界面（例如 <code>all.ipk</code>），却手工上传了架构不匹配的 Mihomo 或 sing-box 核心文件。这类跨文件架构错配的典型症状是：软件界面一切正常、订阅也能拉取解析，但点击启动后内核进程立即以退出码异常终止（Linux 与 OpenWrt 日志中常见 <code>Exec format error</code>）。

养成在部署前先核查本机架构的习惯可以省去大量返工时间：在 Windows 设置“系统 → 关于”中核对“系统类型”是否为“基于 x64 的处理器”或“基于 ARM 的处理器”；在 macOS 或 Linux 终端执行 <code>uname -m</code>（<code>x86_64</code> 对应 x64，<code>arm64</code> 或 <code>aarch64</code> 对应 ARM64）；在 OpenWrt 终端或系统状态页核对 <code>uname -m</code> 与软件源目标架构（如 <code>x86_64</code>、<code>aarch64_generic</code> 或 <code>mipsel_24kc</code>）；在安卓端则优先选用 <code>arm64-v8a</code>，仅在确认设备为老旧 32 位处理器时退选 <code>armeabi-v7a</code>。选定前也可直接通过 [兼容性检查工具](/tools/compatibility/) 按“系统 + 架构 + 客户端”联合核验已知限制。

## 5. Windows 环境兼容性与服务模式解析

在桌面端用户群体中，Windows 既是使用基数最庞大的平台，也是安装依赖差异、权限模型冲突与安全软件误报最集中的环境。围绕 [Windows 平台兼容指南](/platform/windows/) 的实践经验，想要在 Windows 10 与 Windows 11 上稳定部署代理客户端，必须逐项理清安装形态、运行时依赖、系统代理与 TUN 虚拟网卡的机制差异，以及 Windows 服务模式的排障逻辑。

### 5.1 系统版本、安装包类型与两大运行时依赖

首先核对操作系统基线与架构。主流现代客户端（包括 [Clash Verge Rev](/clients/clash-verge-rev/) 2.x、v2rayN 7.x、FlClash 与 Clash Party）均以 Windows 10（1809 及以上）与 Windows 11 64 位系统为官方支持前提。针对 Intel 与 AMD 处理器的标准台式机和笔记本，应选择带 <code>x64</code> 标识的 <code>.exe</code> 或 <code>.msi</code> 安装包（或绿色便携压缩包）；针对高通骁龙等 Windows on ARM 设备，则必须选择标注 <code>arm64</code> 的原生安装包，并确认该发行版已同步内置 ARM64 版本的 Wintun 驱动文件。对于仍运行 Windows 7、Windows 8 或 32 位 Windows 的旧机，官方声明已明确不支持现代 Go 1.22+ 内核与 Tauri v2 框架，不应强行套用当前安装指南。

其次是区分客户端背后的<strong>运行时依赖体系</strong>。目前 Windows 代理客户端主要分为两类运行时路径：

- <strong>Microsoft Edge WebView2 路径</strong>：以 Clash Verge Rev 2.0.3 及后续版本为代表的 Tauri v2 桌面应用不再捆绑整套 Chromium 浏览器内核，而是调用 Windows 内置的 WebView2 控件渲染界面。Windows 11 以及保持常规更新的 Windows 10 通常已预装 WebView2，但在部分精简版系统、长期未联网更新的企业 LTSC 版本或被优化工具误删组件的环境中，缺少 WebView2 会直接导致安装中断或启动后窗口完全空白。此时应先从微软官方渠道补装 WebView2 Evergreen 运行时，而非反复重装代理软件。
- <strong>.NET 运行时与核心分离包路径</strong>：以 v2rayN 为代表的多核心客户端在 GitHub Releases 页面往往同时提供 <code>With-Core</code> 完整整合包与不含核心的基础界面包，并且区分自包含运行时与依赖系统 .NET 桌面运行时的版本。根据官方发布说明核对，大量新手遇到的“v2rayN 更新后提示找不到核心”，并非软件自身缺陷，而是误下载了不含 <code>xray.exe</code> 或 <code>sing-box.exe</code> 的基础压缩包，或者解压时内核可执行文件被 Windows Defender 及第三方杀毒软件静默隔离删除所致。

此外，在安装形态上应明确<strong>安装版与便携版的目录差异</strong>。安装版通常将用户配置、订阅缓存与覆写脚本保存在系统用户目录（如 <code>%APPDATA%</code>）下，而绿色便携版则往往集中在程序解压目录内。切忌将便携版解压至 <code>C:\Program Files</code> 等需要管理员写入权限的受保护路径，也不要把新旧两套客户端的配置文件盲目混放，以免引发配置文件无法写入或历史配置覆盖异常。

### 5.2 系统代理与 TUN 虚拟网卡的接管边界

在 Windows 上，“开启代理却依然打不开目标终端工具或游戏”几乎全部源于混淆了<strong>系统代理（System Proxy）</strong>与<strong>TUN 虚拟网卡模式</strong>两种截然不同的流量接管机制。

<strong>系统代理模式</strong>本质上是修改 Windows 注册表中的 WinINET 代理键值，向操作系统宣告一个本地 HTTP 或 SOCKS 代理监听地址（例如 <code>127.0.0.1:7897</code>）。它的优势在于无需管理员权限、不修改底层网卡路由表、对本机网络栈侵入最小；但其局限性同样突出：只有主动读取 Windows 系统代理设置的应用程序（如主流桌面浏览器）才会将流量送入代理端口。大量命令行开发工具、原生游戏客户端、不支持代理感知的桌面软件、部分微软商店 UWP 应用以及大多数 UDP 流量会直接绕过系统代理走直连通道。此外，如果客户端在系统代理开启状态下异常崩溃或被强制结束进程，可能导致注册表里的代理开关未能自动还原，从而出现“关掉软件后网页全部断网”的现象（Clash Verge Rev 1.7.7 等版本曾专门修复过特定退出路径下的系统代理恢复问题）。

<strong>TUN 模式</strong>则在操作系统网络层注册一块基于 <code>Wintun</code>（<code>wintun.dll</code>）驱动的虚拟网络接口，并配合路由表与 DNS 接管机制，在三层 IP 数据包层面捕获系统发出的 TCP 与 UDP 流量，再交由 Mihomo、sing-box 或 Xray-core 按规则分流。TUN 模式能够覆盖不遵循系统代理的命令行程序与各类原生客户端，但代价是对权限、驱动架构与 DNS 配置的要求大幅提高。需要谨记：<strong>开启系统代理不等于开启 TUN，同时盲目开启两者在部分客户端版本中甚至可能引发回环或状态同步冲突</strong>，应根据实际应用需求按需选用，并在排障时先明确当前究竟处于哪一种接管模式。

### 5.3 Windows 服务模式原理与高频排障路径

由于在 Windows 中创建 Wintun 虚拟网卡与写入系统路由表属于高特权操作，如果普通权限启动图形客户端，每次开启 TUN 模式都会被迫弹出 UAC 管理员提权确认，或根本无法拉起虚拟网卡。为了解决“既想日常以普通用户权限运行界面、又想稳定开启 TUN 接管”的矛盾，Clash Verge Rev 等桌面客户端引入了<strong>Windows 服务模式（Service Mode）</strong>：通过一次性管理员授权，向系统服务管理器注册一个以高权限在后台运行的轻量守护服务，再由该服务安全地代为拉起具备网络接管能力的代理内核进程。

结合 Clash Verge Rev 2.2.3 的官方改进记录与官方 Issue 9014 等社区排查方向，Windows 服务模式最常出现四类异常，排查时建议按顺序逐项排除：

1. <strong>旧版服务残留与注册表状态不一致</strong>：从旧版本跨大版本升级（特别是从 1.x 升级至 2.x）或直接覆盖安装时，若未先卸载原有后台服务，新版客户端可能会因为服务通讯协议或监听路径不匹配而报“服务未安装”或“核心启动失败”。标准做法是在客户端设置中先执行彻底卸载服务、完全退出后台进程并重启，再重新安装新版服务。
2. <strong>杀毒软件或 Windows Defender 拦截核心与服务二进制</strong>：安全防护软件常因启发式扫描将未购买高价商业代码签名证书的开源代理内核或服务守护进程隔离，表现为“服务已安装但点击开启毫无反应，或安装后界面能打开但内核没有启动”。核对时应先检查安全中心拦截历史，在确认文件源自官方 Releases 且校验值无误的前提下再决定是否放行。
3. <strong>虚拟网卡冲突与多代理软件并存</strong>：在同一台 Windows 主机上同时安装并运行多款代理客户端、企业 VPN 客户端或网络加速器时，多个软件争抢默认路由、监听相同本地端口或同时占用虚拟网卡驱动，极易导致网络彻底瘫痪。每次排障前务必确认后台仅保留单一代理服务处于运行状态。
4. <strong>本地配置目录迁移与覆写语法异常</strong>：当服务正常启动但内核秒退时，问题往往不在服务模式本身，而在订阅配置文件或本地 Merge/Script 覆写脚本存在不合法字段（例如在旧版内核中写入新版 TUN 监听字段）。此时应优先查看内核原生运行日志，而非盲目重装系统或反复重装服务。

## 6. macOS 环境架构识别与签名校验

与 Windows 侧重运行时组件和服务管理不同，[macOS 平台兼容指南](/platform/macos/) 的核心矛盾集中在<strong>双芯片架构辨识</strong>、<strong>苹果 Gatekeeper 签名与公证机制</strong>、<strong>非商店与商店分发渠道边界</strong>以及 <strong>utun 虚拟接口授权</strong> 四个环节。很多从 Windows 迁移到 Mac 的用户习惯直接双击任意安装包，结果刚起步就被芯片不匹配或“应用已损坏”的安全提示拦住去路。

### 6.1 Apple Silicon 与 Intel 芯片的精准识别

苹果自推出自研 M 系列芯片（M1、M2、M3、M4）后，macOS 生态长期处于 <strong>Apple Silicon（arm64/aarch64）</strong> 与 <strong>Intel（x64/x86_64）</strong> 双架构并存期。根据主流客户端官方 Releases 资产核对，[Clash Verge Rev](/clients/clash-verge-rev/)、FlClash、Clash Party 与 sing-box for macOS（SFM）等项目通常会分别为两种芯片打包独立的 <code>.dmg</code> 磁盘映像文件（有时也提供合并双架构的 Universal 通用包，但并非所有版本都默认提供）。

在下载前，用户可通过点击左上角苹果菜单中的“关于本机”直接查看“芯片”（显示 Apple M 系列即为 ARM64）或“处理器”（显示 Intel 即为 x64）；若习惯命令行，在终端运行 <code>uname -m</code> 即可立辨真伪（返回 <code>arm64</code> 对应 <code>aarch64.dmg</code>，返回 <code>x86_64</code> 对应 <code>x64.dmg</code>）。需要特别提醒的是，虽然 macOS 11 及以上系统在 Apple Silicon 上提供了 Rosetta 2 转译环境，但正如第四章所述，对于需要创建 <code>utun</code> 虚拟网卡、配置系统网络代理或常驻后台处理高频加密流量的代理客户端而言，下载错配的 <code>x64.dmg</code> 不仅会白白增加能耗与内存占用，还可能在调用辅助权限组件或替换内置 Mihomo/sing-box 内核时触发意料之外的崩溃。至于仍停留在 macOS 10.15（Catalina）及更早版本的老旧 Intel Mac，由于缺失新版系统框架 API 且已超出 Go 编译器支持周期，当前主流客户端的官方构建普遍无法正常运行。

### 6.2 Gatekeeper 拦截、公证机制与校验安全底线

在 macOS 上安装从 GitHub Releases 下载的开源代理客户端时，首次双击几乎必然会遇到系统安全弹窗，常见提示包括“无法打开，因为无法验证开发者”或“文件已损坏，无法打开，你应该将它移到废纸篓”。在 Apple Silicon 设备上，如果应用包既未经过苹果开发者账号正式签名与公证（Notarization），又携带浏览器下载时自动附加的 <code>com.apple.quarantine</code> 隔离扩展属性，macOS Gatekeeper 的强制策略就会直接拦截启动。这在完全免费维护的社区开源项目中极为常见，因为维持苹果付费开发者账号并通过自动化公证流程存在持续成本与合规审查门槛。

面对此类拦截提示，最危险的操作是<strong>不加甄别地从搜索引擎下载来历不明的安装包，再顺手复制网上的终端指令强行移除隔离属性</strong>。这种做法等于主动拆除了 macOS 抵御恶意篡改的最后一道防线。正确、负责任的核验与放行流程必须严格遵守三步顺序：

1. <strong>核实官方发布源头</strong>：确认下载页面属于项目唯一官方仓库或开发者官网（例如 Clash Verge Rev 的官方 GitHub Releases、Clash Party 更名后的 <code>mihomo-party-org/clash-party</code>、或 FlClash 迁移后的 <code>concord-net/FlClash</code>），绝不从第三方下载站、网盘搬运贴或匿名社群群文件获取 <code>.dmg</code> 安装包。
2. <strong>比对校验哈希值</strong>：在终端使用 <code>shasum -a 256</code> 计算本地 <code>.dmg</code> 文件的 SHA-256 摘要，并与官方 Release 页面公布的校验文件逐字符核对，确保文件在传输过程中未被篡改或损坏。
3. <strong>依据官方安装说明审慎授权</strong>：仅在确认来源真实且哈希完全匹配后，才按项目官方文档在“系统设置 → 隐私与安全性”中确认允许打开，或仅针对已核验的单一 <code>.app</code> 路径执行官方指引中的属性清理步骤，切勿全局关闭 macOS SIP 或永久禁用 Gatekeeper。

### 6.3 官网独立分发、命令行核心与 Mac App Store 的边界

macOS 生态的另一个常见混淆点在于<strong>同一品牌的不同交付形态与授权渠道</strong>。通过本次官方入口核验，有三类典型边界必须提前辨明：

- <strong>非 Mac App Store 分发与跨平台独立授权</strong>：以商业网络调试工具 Surge Mac 为例，其官方文档与购买 FAQ 明确说明 Surge Mac 并非通过 Mac App Store 分发，用户必须从开发者官网的发布说明页面核对并下载对应版本；同时，购买 iOS 端的 Surge 5 并不自动附带 Surge Mac 的桌面授权，且版本更新服务到期后的可用版本范围须严格以官方授权条款为准，不能将两个平台混为一谈。
- <strong>官方图形客户端与命令行内核的区分</strong>：以 [sing-box](/clients/sing-box/) 生态为例，官方 Apple 平台文档明确划分了 SFM（sing-box for macOS 图形客户端）与通过 Homebrew 或手动下载安装的命令行 <code>sing-box</code> 核心程序。不少用户执行了命令行安装后抱怨“安装完成却在启动台找不到图形图标”，正是因为混淆了 CLI 内核与独立图形交付形态。
- <strong>系统代理与 utun 虚拟网卡权限</strong>：macOS 客户端设置“系统代理”时，底层对应修改当前活跃网络接口（Wi-Fi 或以太网）的 HTTP/HTTPS/SOCKS 代理配置；而启用 TUN 模式则需要创建 <code>utun</code> 虚拟网络接口、接管系统路由并协调 <code>mDNSResponder</code> 的 DNS 解析流程，这通常要求安装特权辅助工具（Privileged Helper）或在受支持的原生应用中通过苹果 NetworkExtension 系统扩展完成授权。当笔记本在公司 Wi-Fi、家庭宽带与手机热点之间频繁切换，或者启用了防火墙、iCloud 专用代理与其他企业 VPN 时，若出现 DNS 解析停滞或回环，应优先检查系统网络设置中的代理残留与虚拟接口状态，再核对客户端核心日志。

## 7. Android 与 iOS 移动端的安装、权限与商店条件

相较于桌面系统相对开放的安装与文件管理环境，移动端代理客户端在两大阵营呈现出截然不同的约束重心：[Android 平台](/platform/android/) 的难点集中在 <strong>CPU ABI 架构拆分、APK 签名冲突、VpnService 互斥以及厂商后台省电策略</strong>；而 [iOS 平台](/platform/ios/) 则几乎完全由 <strong>App Store 地区政策、应用身份鉴别、软件收费与服务解耦以及 NetworkExtension 沙盒内存上限</strong> 主导。

### 7.1 Android 端 ABI 架构选包与签名来源校验

现代安卓代理客户端普遍要求 Android 7.0 及以上系统版本，而在 GitHub Releases 发布页上，同一个版本往往同时列出三到四个不同后缀的 APK 文件，新手极易无从下手。以经典的 [v2rayNG](/clients/v2rayng/)（1.9.28 封装 Xray-core 25.1.30）及 FlClash、Clash Meta for Android 为例，区分规则其实非常明确：

- <strong><code>arm64-v8a</code></strong>：面向 64 位 ARM 处理器，覆盖 2018 年以来绝大多数主流安卓手机与平板。体积更紧凑、运行效率最佳，应作为现代安卓设备的默认首选。
- <strong><code>armeabi-v7a</code></strong>：面向老旧 32 位 ARM 处理器或部分入门级安卓电视盒子。如果误在纯 64 位新款设备或反向在 32 位旧设备上混装，系统会在安装阶段直接报错失败或运行时缺失原生库。
- <strong><code>x86_64</code></strong>：面向基于 x86 架构的安卓平板、桌面模拟器或部分 Chromebook 子系统，日常手机用户几乎不会用到。
- <strong><code>universal</code>（通用全架构包）</strong>：同时打包了多种 ABI 原生动态库，兼容性最宽但安装体积明显膨胀，仅适合无法快速确认设备 ABI 时的保守兜底方案。

除了架构选包外，安卓端最需要警惕的是<strong>同名混淆与签名冲突</strong>。第一，相同软件在不同分发渠道（GitHub Releases、F-Droid、Google Play）可能使用不同的开发者签名密钥，如果手机上原本装的是 Google Play 版本，直接下载 GitHub APK 覆盖安装时会触发系统提示“安装包与现有应用签名冲突”，必须先备份订阅配置并彻底卸载旧版再行安装。第二，切勿将名称相近的项目误作同一软件：例如 <code>v2rayNG</code> 是安卓客户端，而 <code>v2rayN</code> 是桌面客户端；<code>Clash Meta for Android</code>（包名 <code>com.github.metacubex.clash.meta</code>）采用 Mihomo 内核，不能仅凭名字与早已停更的旧版 <code>Clash for Android</code> 划等号。第三，<strong>严禁仅凭应用商店搜索名称盲目下载安装</strong>。本站已建档一项重要安全警示：知名安卓历史客户端 NekoBox for Android 的上游 GitHub 项目已于 2026-11-21 正式归档，且核验资料明确记录了其 Google Play 同名条目被第三方控制的警告。任何时候下载安卓 APK 都必须以官方仓库的包名与发布者身份为准。

### 7.2 Android VpnService 机制、后台保活与跨端配置差异

在非 Root 的标准安卓系统中，几乎所有代理客户端都通过操作系统提供的 <code>VpnService</code> 接口建立本地虚拟隧道接管流量。理解这一底层机制能解释移动端最常见的两类异常：其一是<strong>单槽位互斥限制</strong>，安卓系统同一时刻只允许一个应用持有活跃的 VpnService 连接，因此当用户在代理运行期间启动企业办公 VPN、校园网安全隧道或本地抓包抓流工具时，原有的代理连接会被系统自动强制断开；其二是<strong>国产定制 ROM 的深度省电与后台冻结策略</strong>。许多用户反馈“亮屏正常、锁屏几分钟后断连”，这通常并非机场线路故障或客户端缺陷，而是系统将代理进程识别为高耗电后台应用并限制了网络唤醒或直接回收了常驻服务。排查此类问题应优先核对系统的“电池无限制”“允许自启动/关联启动”以及“保持前台通知常驻”等权限项。

同时需要留意<strong>桌面端与安卓端的配置兼容鸿沟</strong>。哪怕在电脑与手机上使用同属一款跨平台项目的客户端（例如 FlClash），桌面配置里针对 Windows 或 Linux 编写的特定路径、外部 UI 路径或复杂 TUN 网卡参数，迁移到安卓端后也未必原样生效；至于在安卓端选用 v2rayNG 的用户，更需明确它原生面向通用 Base64/URI 节点列表，无法直接照搬包含复杂策略组与覆写逻辑的完整 Clash YAML 订阅，而官方 sing-box for Android（SFA）则要求严格符合对应版本规范的原生 JSON 配置。

### 7.3 iOS / iPadOS 商店地区条件、身份核验与付费边界

在苹果移动生态中，所有在售与主流 iPhone、iPad 均统一采用 <code>arm64</code> 架构，且系统基线以 iOS/iPadOS 14.0 及以上为主，省去了硬件架构分流的烦恼；但取而代之的是极其严格的<strong>App Store 生态分发与审核规则</strong>。绝大多数主流代理客户端——包括付费工具 [Shadowrocket](/clients/shadowrocket/)（俗称小火箭）、Stash、Quantumult X、Surge 5，以及免费或含内购选项的 Streisand、Potatso、OneClick、sing-box for iOS（SFI）、Karing、Hiddify 与 Clash Mi——均不在中国大陆区 App Store 上架，用户必须具备非中国大陆地区（如美区、港区、日区等）的合规 Apple ID 才能在官方商店检索、购买并持续获取版本更新。

在 App Store 检索安装时，<strong>核对官方数字应用 ID 与开发者身份</strong>是防范山寨仿冒应用的底线。历史案例表明，苹果商店搜索结果中经常出现大量图标近似、名称雷同的第三方高价诱导软件（例如 OneClick 在检索中极易出现多个同名条目，而 sing-box 官方 Apple 客户端名称与分发状态也可能随政策变动，须先从官方 Apple 分发文档复核）。因此安装前应对照已核验的官方产品 ID（例如 Shadowrocket 对应 <code>id932747118</code>、Stash 对应 <code>id1596063349</code>、Quantumult X 对应 <code>id1443988620</code>、Surge 5 对应 <code>id1442620678</code>），坚决回避来历不明的共享账号侧载或企业签名分发包，以防触发隐私泄露或锁机风险。

同时必须向新手用户反复厘清一条核心商业边界：<strong>在 App Store 购买付费代理客户端，支付的仅仅是网络工具软件本身的授权费用，绝不包含任何机场服务、节点流量或套餐权益</strong>。Shadowrocket 产品页核验资料明确指出，软件本身不附送任何可用节点；如果用户手中尚无合法可用的兼容服务或自建配置，购买软件后仍须另行获取服务并核对订阅格式匹配度。此外，切忌假设所有 iOS 客户端都能无缝通吃桌面端配置：例如 Shadowrocket 偏向通用节点订阅与 Conf 规则体系，对复杂 Mihomo YAML 策略组并非完全等同解析；Stash 虽然主打 Clash 风格规则与覆写，但具体协议字段和策略语法仍受其自身版本约束，不能直接等同于上游最新 Mihomo 行为；而 Potatso 等早期工具在版本迭代中已经发生过协议兼容与收费模式（月订阅、年订阅或一次性购买）的较大调整，旧教程结论不能直接沿用至今。

### 7.4 iOS NetworkExtension 内存上限与规则体积约束

从系统架构视角看，iOS 与 iPadOS 代理客户端的底层转发运行在苹果隔离的 <code>NetworkExtension</code>（<code>NEPacketTunnelProvider</code>）扩展进程中。出于移动设备续航与系统稳定性考量，苹果对该扩展进程施加了相当严格的内存上限（通常远低于主 App 前台可用内存，典型红线在数十兆字节量级）。这一底层硬约束直接决定了移动端配置设计的边界：如果用户在 iOS 客户端里盲目叠加数个动辄数十万条目的庞大 GeoSite、GeoIP 数据库，或者引入层层嵌套的超大规模分流规则集与远程脚本，极易在规则加载或高并发连接瞬间触发扩展进程内存超限（OOM），表现为开关刚打开几秒钟就自动回弹断开、或者长时间使用后静默掉线。相比桌面端动辄数 GB 的宽裕内存，iOS 端更应遵循精简规则集、核对单一权威配置源与关闭冗余日志的轻量化原则。

## 8. Linux 发行版与 OpenWrt 路由器环境适配

当部署场景从个人消费电子延伸到开发工作站、无桌面服务器以及家庭局域网网关时，[Linux 平台](/platform/linux/) 与 [OpenWrt 路由器平台](/platform/router/) 展现出高度灵活却也最考验工程细节的适配面貌。这两个环境共享 Linux 内核网络栈的底层逻辑，但在软件包格式、权限分配、防火墙代际以及硬件存储与内存约束上各自有着不可逾越的边界。

### 8.1 Linux 桌面打包格式、渲染依赖与无头主机方案

主流 Linux 桌面客户端（如 [Clash Verge Rev](/clients/clash-verge-rev/)、FlClash、Clash Party、v2rayN Linux 版以及官方 sing-box for Desktop）通常针对不同发行版家族提供多种交付格式：Debian 与 Ubuntu 系优先选用 <code>.deb</code> 安装包；Fedora、RHEL 与 openSUSE 系优先选用 <code>.rpm</code> 安装包；Arch Linux 与衍生版用户常通过 AUR 或官方包构建；如果希望跨发行版免安装运行，则可选择自包含的 <code>AppImage</code>（需赋予可执行权限，且在 Ubuntu 22.04 及以上版本常需补充 <code>libfuse2</code> 依赖才能挂载启动）。

在实际桌面部署中，两类环境依赖问题最为频发。第一是 <strong>WebKitGTK 与图形栈兼容问题</strong>，例如基于 Tauri v1 的早期版本（如 Clash Verge Rev 1.7.7）在部分老旧发行版或特定显卡驱动环境下可能出现界面白屏或渲染异常，升级至较新系统渲染库或禁用 GPU 合成往往是排查起点。第二是 <strong>Wayland 会话与系统托盘缺失问题</strong>，许多采用 Wayland 的现代 GNOME 桌面默认不展示传统 X11 状态栏图标，用户必须安装 <code>libayatana-appindicator</code> 与对应桌面托盘扩展，否则关闭主窗口后程序虽在后台运行，却找不到托盘入口重新唤出。

对于没有安装图形桌面环境的无头（Headless）Linux 服务器或小型工控机，强行拉起桌面 GUI 既不现实也无必要。此类场景主要有两条标准工程路径：其一是部署具备 Web 管理界面的客户端（例如 <code>v2rayA</code>，通过浏览器访问本地管理端口操控底层 Xray 系核心与透明代理规则，但必须严格审视管理端口的监听地址与鉴权范围，避免裸露在公网）；其二是直接运行 [Mihomo](/clients/mihomo/)、[sing-box](/clients/sing-box/) 或 Xray-core 的官方命令行二进制文件，配合 <code>systemd</code> 服务单元实现开机自启、日志轮转与故障自动重启。

### 8.2 Linux TUN 权限模型：CAP_NET_ADMIN 与最小权限原则

在 Linux 上开启 TUN 虚拟网卡或配置透明代理策略路由，进程必须拥有打开 <code>/dev/net/tun</code> 设备、创建网络接口以及读写内核路由表与防火墙规则的特权。许多不规范的教程习惯教用户直接以 <code>sudo</code> 运行整个图形客户端，这种粗放做法不仅破坏桌面环境主题变量与用户配置文件归属权（导致普通用户后续无法编辑配置），还让庞大的前端渲染进程暴露在 root 权限之下，显著扩大了安全攻击面。

更符合 Linux 安全规范的做法有两条：第一是利用客户端支持的 <code>systemd</code> 守护服务模式，将特权严格隔离在后台纯内核守护进程内，图形前端仍以普通用户权限运行；第二是在直接调度核心二进制时，利用 Linux POSIX Capabilities 机制，仅向代理内核可执行文件精准授予 <code>CAP_NET_ADMIN</code>（必要时附加 <code>CAP_NET_BIND_SERVICE</code>）能力位，而不必赋予完整 root 权限。需要注意的是，每次通过包管理器升级软件或手动覆盖内核二进制文件后，原有的 <code>setcap</code> 能力标记会被重置清除，如果升级后发现 TUN 模式突然无法开启，重新核对权限标记通常是首要排查点。

### 8.3 OpenWrt 防火墙代际、包管理器演进与核心依赖链

进入家庭软路由与硬路由领域，OpenWrt 固件的碎片化程度远高于任何桌面操作系统。很多用户在路由器上安装完代理插件后发现“LuCI 网页管理界面完全打得开，也能拉取订阅，但局域网设备根本无法走代理流量”，其根源绝大多数在于忽略了 OpenWrt 的两条底层架构分水岭：

- <strong>防火墙代际切换（fw3 与 fw4）</strong>：OpenWrt 21.02 及更早固件采用基于 <code>iptables</code> 的 <code>firewall3</code>（fw3）；自 OpenWrt 22.03 起，包括后续的 23.05 与 24.10 主线，官方全面切换至基于 <code>nftables</code> 的 <code>firewall4</code>（fw4）。透明代理插件依赖防火墙将局域网 TCP/UDP 流量重定向（Redirect 或 TProxy）至本地代理内核端口。如果固件是 fw4，却照搬老教程去安装 <code>iptables-mod-tproxy</code>，或者漏装了 <code>kmod-nft-tproxy</code>、<code>kmod-tun</code>、以及替代精简版 <code>dnsmasq</code> 的完整版 <code>dnsmasq-full</code>，透明劫持链路就会在内核层面彻底断裂。
- <strong>软件包管理器换代（opkg 与 apk）</strong>：传统 OpenWrt 稳定版本长期使用 <code>opkg</code> 管理 <code>.ipk</code> 软件包；但在 OpenWrt 24.10 之后的演进分支与新快照固件中，官方正逐步转向更现代的 <code>apk</code> 包管理器（<code>.apk</code> 后缀，切勿与安卓 APK 混淆）。用户必须先确认当前固件搭载的是 <code>opkg</code> 还是 <code>apk</code>，下载对应格式的插件包，并确保所有 <code>kmod-*</code> 内核模块与固件编译时的 Linux 内核版本哈希严格一致，否则软件源会直接报依赖冲突拒绝安装。

### 8.4 四大 OpenWrt 路由插件边界与硬件资源红线

在路由器平台上，切忌把任意一款 LuCI 插件当成“万能通用方案”。依据本次核验的四个主流项目官方仓库资料，它们各自在固件分支、内核引擎与硬件架构上的前置条件差异十分显著：

| 路由插件 | 底层代理内核 | 目标固件与版本前提 | 关键依赖与架构边界 |
| --- | --- | --- | --- |
| [OpenClash](/clients/openclash/) | Mihomo（Meta） | OpenWrt 22.03 / 23.05 / 24.10（按 fw3/fw4 区分依赖） | 需 ruby、dnsmasq-full、kmod-nft-tproxy/kmod-tun；插件与内核须分别匹配架构 |
| PassWall2 | Xray-core / sing-box | 适配对应 LuCI 架构的 OpenWrt 分支 | 与旧版 PassWall 非同一安装包；LuCI 前端与底层核心需分别更新 |
| Nikki | Mihomo | 官方 README 明确要求 OpenWrt 24.10+、内核 5.13+、fw4 | 不能假定直接兼容 OpenWrt 23.05，需严格先核对固件内核版本 |
| HomeProxy | sing-box | 官方定位 ImmortalWrt 分支 | 官方明确标注 ARM64 与 AMD64，不可描述为适配所有 OpenWrt 设备 |

除了软件依赖外，<strong>闪存空间（Flash）与运行内存（RAM）是决定硬路由能否扛住代理内核的物理红线</strong>。现代 <code>x86_64</code> 工控软路由或配备数百兆内存与大容量的 <code>aarch64</code> ARM 软路由，运行 OpenClash、Nikki 或 HomeProxy 并加载完整分流规则集通常游刃有余。但大量传统无线硬路由（例如广泛存在的 <code>mipsel_24kc</code> 架构 MT7621 芯片设备）往往仅有 16MB 闪存与 128MB 内存。根据开源社区高频复现的问题报告，在这类受限硬件上部署需要 <code>ruby</code> 运行环境、完整 GeoIP/GeoSite 数据库及现代 Mihomo/sing-box 内核的插件，极易在安装阶段耗尽闪存导致配置无法保存，或在加载数万条规则时直接触发 Linux OOM 机制强行杀死内核进程，甚至连带拖垮路由器无线与拨号稳定性。实践建议在尝试完整 OpenClash 搭配 Mihomo 方案前，核实路由器具备至少 64MB 可用存储空间与 256MB 及以上运行内存；对于小闪存、低内存旧硬路由，应审慎评估是否仅保留纯粹的基础路由职责，将代理计算交由终端设备或独立旁路网关承担。无论部署哪一款路由器插件，修改防火墙与 DNS 链路前都务必先导出完整的系统配置备份，确保一旦规则冲突能随时一键回滚恢复上网能力。
