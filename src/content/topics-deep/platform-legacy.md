## 明确边界：「旧系统」属于高风险使用条件，而非标准平台

在本站的兼容性体系中，<strong>「旧系统」是一项受限使用条件（Usage Condition），而非被常规支持的操作系统</strong>。本文所指的旧系统主要涵盖以下已停止官方安全维护或失去现代运行库支持的环境：

- <strong>桌面端</strong>：Windows 7、Windows 8 / 8.1、所有 32 位 x86 Windows 桌面镜像、macOS 10.15（Catalina）及更早版本、搭载陈旧 `glibc`（如 CentOS 7 / Ubuntu 18.04 以下）的早期 Linux 发行版。
- <strong>移动端</strong>：Android 5.x（Lollipop）、Android 6.x（Marshmallow）以及仅支持 32 位 `armeabi-v7a` 的早期低内存机型；iOS 12 / iOS 13 及更早的旧款 iPhone / iPad。

如果你正在尝试把新版 [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/) 或 [sing-box](/clients/sing-box/) 安装到上述设备上，出现「无法定位程序输入点」「不是有效的 Win32 应用程序」「此应用需要更新版本的 macOS」或安装即闪退，并非安装包损坏，而是底层工具链已经正式终止对该系统的支持。

## 为什么现代 Go、Tauri、Mihomo 与 sing-box 纷纷放弃旧系统？

这不是个别客户端作者的主观排斥，而是整个上游编译器、运行时与加密标准共同推进的硬性技术断代：

1. <strong>Go 语言编译器基线抬升</strong>：[Mihomo](/clients/mihomo/)、[sing-box](/clients/sing-box/) 与 Xray-core 等三大主流代理内核全部使用 Go 语言编写。自 Go 1.21 起官方已正式移除对 Windows 7、Windows 8、Windows Server 2008 R2/2012 以及 macOS 10.13/10.14 的支持，后续 Go 1.22–1.24 进一步将 macOS 基线抬高至 macOS 11+。代理内核无法在不放弃安全补丁和标准库新特性的前提下继续编译兼容旧系统的二进制。
2. <strong>桌面 GUI 框架与 WebView2 门槛</strong>：基于 Tauri 或新版 Electron 构建的现代桌面界面依赖系统 WebView2（Windows）或新版 WebKit（macOS）。Microsoft Edge WebView2 已停止在 Windows 7/8.1 上接收更新，旧版 macOS 的系统 WebView 同样无法正常渲染现代前端组件。
3. <strong>32 位地址空间与现代加密栈约束</strong>：32 位 x86 架构的可用进程内存受限，且现代代理协议普遍依赖 TLS 1.3、QUIC（Hysteria 2 / TUIC v5）、XTLS-Vision 与 Reality 握手特性，在缺少系统级安全随机数接口、现代根证书库或新版虚拟网卡驱动（Wintun）的旧环境中既难以稳定运行，也难以通过驱动签名验证。

## 严正警示：已停更旧客户端与非官方魔改分叉的安全风险

面对旧系统装不上新版软件的困境，搜索引擎中充斥着「Win7 专属原版 Clash for Windows 绿色版」「旧版 Clash 永久可用整合包」等下载页。<strong>本站明确原则：绝不将任何已停止维护的旧软件（如原版 Dreamacro Clash、Clash for Windows、旧版 Clash for Android 或已归档的 NekoBox）默认推荐给普通用户作为安全主力方案。</strong>继续使用停更历史构建面临四类真实风险：

| 风险类别 | 具体表现与技术根源 | 潜在后果 |
| :--- | :--- | :--- |
| <strong>未修补的远程代码执行与解析漏洞</strong> | 停更客户端内置的旧版 Electron / Chromium 内核、YAML 解析器或本地 RESTful API 接口已停止接收安全补丁 | 访问恶意网页或导入含恶意覆写脚本的订阅时，可能触发本地提权或命令执行 |
| <strong>供应链二次打包投毒</strong> | 原官方仓库删库或归档后，搜索结果前排大量充斥由不明第三方重新上传的「镜像包」与「网盘合集」 | 极难核对原始发布者签名，容易被植入订阅窃取木马、剪贴板劫持或挖矿程序 |
| <strong>协议断代导致节点静默丢失</strong> | 原版 Clash / Clash Premium 停留在 2023 年状态，完全不支持 VLESS Reality、Hysteria 2、TUIC v5、AnyTLS 与 Shadowsocks 2022 | 即使付费购买现代机场套餐，导入旧软件后也可能出现大部分节点空白或无法握手 |
| <strong>系统根证书过期引发 TLS 校验失败</strong> | Windows 7、macOS 10.15 以下及 Android 5/6 的系统受信任根证书库长期未更新 | 拉取 HTTPS 订阅链接或访问现代网站时频繁报证书过期/校验失败，诱导用户关闭证书校验从而暴露于中间人攻击 |

## 常见旧系统设备逐项兼容性判别表

不同旧系统卡住现代代理客户端的技术瓶颈各不相同，对照下表可以快速判断是否还有本地升级空间，还是必须改走网关托管路径：

| 旧设备 / 系统类别 | 主要技术阻断项 | 现代新版客户端状态 | 建议的稳妥替代路径 |
| :--- | :--- | :--- | :--- |
| <strong>Windows 7 / 8 / 8.1</strong> | Go 1.21+ 编译基线终止、WebView2 停止支持、Wintun 驱动与 TLS 根证书过旧 | <strong>官方明确不支持</strong> | 硬件达标时升级受支持 Windows 10/11 或轻量 Linux；无法升级则改走局域网网关代理 |
| <strong>32 位 x86 桌面系统</strong> | 32 位内存寻址受限，主流 Tauri/Electron GUI 与内核多数停止发布 32 位安装包 | <strong>普遍缺乏活跃构建</strong> | 确认 CPU 是否支持 64 位以重装 64 位系统，或交由上游路由器接管 |
| <strong>macOS 10.15 及更早版本</strong> | Go 工具链放弃旧系统调用、新版 WebKit 与 Network Extension 缺失 | <strong>多数新版拒绝启动</strong> | 视机型升级受支持 macOS 或通过局域网代理共享出网 |
| <strong>Android 5 / 6 旧机</strong> | 系统根证书过期导致 HTTPS 订阅校验失败，API 级别低于现代应用最低要求 | <strong>大量新包解析失败</strong> | 仅作离线备机，或连入已部署代理的家庭 Wi-Fi 路由器，切勿硬装无校验旧 APK |
| <strong>iOS 12 / 13 旧款设备</strong> | App Store 现行正版客户端最低要求已上移至 iOS 14–16+ | <strong>无法获取新协议版本</strong> | 切勿冒险尝试网页企业签名 IPA；优先通过局域网路由器或内网代理接入 |

## 根证书过期（ISRG Root X1）与 TLS 1.3 密码套件缺失如何阻断订阅

许多仍在坚持使用 Windows 7、macOS 10.13/10.14 或 Android 5/6 的用户常常困惑：老电脑明明还能在浏览器里打开几个国内普通网页，为什么无论是下载现代机场的 HTTPS 订阅链接，还是尝试连接节点服务器，都会莫名其妙地报 `x509: certificate signed by unknown authority`、`SSLHandshakeException`、`EOF` 或是干脆一片空白？这背后的根因并非网络被掐断，而是旧操作系统的<strong>底层信任根证书库与传输层加密协议（TLS）已经与现代互联网彻底脱节</strong>。

最具代表性的断代节点发生在 <strong>Let's Encrypt 根证书换代（DST Root CA X3 过期转向 ISRG Root X1 / X2）</strong> 以及近年来各大 CDN（如 Cloudflare、Fastly）全面转向 ECC 椭圆曲线现代根证书的浪潮。如今绝大多数机场面板与订阅分发域名都使用 Let's Encrypt、ZeroSSL 或 Cloudflare 签发的免费自动化 HTTPS 证书。对于早已停止接收 Windows Update 自动根证书同步的 Windows 7（尤其是未完整安装早期根证书更新补丁的精简镜像）、macOS 10.12/10.13 以及 Android 7.0 以下设备，操作系统内置的受信任根证书存储区里根本不包含 `ISRG Root X1` 等现代根证书，系统加密库因此直接判定合法的订阅服务器证书「签发机构不可信」并立即中止 HTTPS 握手。

雪上加霜的是<strong>TLS 协议版本与密码套件的硬性断代</strong>：

- <strong>Windows 7 的 SChannel 局限</strong>：原版 Windows 7 默认仅启用早已被现代互联网淘汰的 TLS 1.0，必须额外打上特定系统更新（如 KB3140245）并手动修改注册表才能让系统级组件默认支持 TLS 1.2，且 Windows 7 底层网络栈<strong>永远不支持原生 TLS 1.3</strong>。如今大量机场订阅接口、GitHub Releases 静态分发节点与现代代理传输层已经强制要求 TLS 1.2（且仅允许现代 AEAD 密码套件）或直接要求 TLS 1.3，调用系统网络栈的旧客户端在 ClientHello 握手阶段就会被远端服务器直接复位断开。
- <strong>Android 5/6 与老旧 macOS 的密码库僵化</strong>：Android 5/6 内置的早期 OpenSSL / Conscrypt 与系统 WebView 缺乏现代 X25519 密钥交换、ChaCha20-Poly1305 与 TLS 1.3 支持，同样会在访问现代 HTTPS 面板或更新规则集时频繁抛出协议协商失败。
- <strong>严防「关闭证书校验」的致命旁门左道</strong>：面对频繁弹出的证书错误，网上部分过期教程会教用户在客户端里强行勾选 `skip-cert-verify: true`（跳过证书验证）或下载来历不明的第三方打包证书一键导入。这种做法无异于拆掉整台设备的 HTTPS 防盗门——一旦跳过证书校验，任何处于同一局域网、公共 Wi-Fi 或运营商链路上的中间人攻击者都可以毫无阻力地伪造订阅服务器下发恶意规则，甚至静默窃取订阅凭证与明文通信内容。

## Go 1.21+ 运行时与 Tauri / WebView2 操作系统硬截断机制

除了加密协议断代之外，旧系统之所以连现代代理客户端的「启动门都进不去」，是由上游编程语言运行时、桌面渲染框架与驱动签名体系三道不可绕过的底层硬截断共同锁死的，而非软件界面里简单写了一个版本号判断弹窗。

在<strong>代理内核层</strong>，[Mihomo](/clients/mihomo/)、[sing-box](/clients/sing-box/) 与 Xray-core 全部依托 Go 语言工具链构建。从 <strong>Go 1.21 起</strong>，Go 官方运行时在 Windows 平台直接移除了对 Windows 7、Windows 8 / 8.1 的兼容回退分支，转而直接依赖现代 Windows 10/11 才完整提供的底层系统调用与加密随机数接口（例如直接调用 `bcryptprimitives.dll` 中的 `ProcessPrng` 以及新版内存/线程调度原语）。当用户试图在 Windows 7 上双击一个用 Go 1.21 及以上版本编译的内核时，操作系统 PE 加载器在程序真正执行第一行代理逻辑之前就会因找不到导出符号而直接弹出「无法定位程序输入点」崩溃。在 macOS 端情况完全相同：Go 1.21 至 1.24 连续上调最低 Darwin 系统调用基线并要求新版 `libSystem` 与 `LC_BUILD_VERSION` 负载指令，老旧 macOS 10.13 至 10.15 的动态链接器 `dyld` 会在加载瞬间直接拒绝运行。

在<strong>桌面界面与虚拟网卡驱动层</strong>，截断同样彻底。以 [Clash Verge Rev](/clients/clash-verge-rev/) 为代表的 Tauri 应用高度依赖微软常青版 Microsoft Edge WebView2 运行时，而微软早已在 Chromium 109 处彻底冻结了 WebView2 对 Windows 7/8.1 的更新支持，新版 Electron 桌面框架也自 23 版本起全面放弃 Win7/8.1 与旧版 macOS；与此同时，现代代理客户端用于开启全局 TUN 的 Wintun 虚拟网卡驱动采用 SHA-256 Authenticode 代码签名并依赖现代 NDIS 网络接口，在缺少 SHA-2 签名补丁（如 KB4474419）的旧 Windows 上驱动根本无法加载。

也正因如此，社区偶尔流出的所谓「魔改 Go 1.20 强行回移植支持 Win7 版」具有极高隐蔽风险：这类非官方分支为了迁就老系统，往往被迫把内核锁死在已停止安全维护的旧 Go 编译器上，无法吸收上游持续修复的 `crypto/tls`、`net/http` 与协议解析高危漏洞补丁，同时极难核实二次编译者的代码可信度。对于日常联网主力环境，试图用魔改补丁对抗整个生态的工具链淘汰规律，最终只会付出更高的排障与安全代价。

## 硬件级网关隔离替代方案：用上游受支持网关替代本机旧客户端

现实世界里确实存在无法立刻淘汰旧系统的正当场景：例如工厂或实验室里绑定了特定旧版驱动与工业软件的 Windows 7 工控机、运行停产音频/排版专业套件的老款 Mac、或者仅用来查阅资料和电子书的老旧 iPad。针对这类「旧硬件短期内必须留用，但又确实需要访问受限外部资料」的刚需，最干净、最安全且无需在旧系统上安装任何高危停更软件的工程方案，是采用<strong>网络层解耦的硬件级上游网关隔离</strong>。

具体落地有两条经过广泛验证的稳妥路径：

1. <strong>独立上游受支持网关（OpenWrt 路由器或现代 Linux 迷你主机）</strong>：在旧设备的网络上游放置一台运行仍在维护周期内的 [OpenWrt 路由器](/platform/router/)（例如具备 256MB+ RAM 与 64MB+ Flash 的现代 ARM64 或 x86 路由）或一台低功耗现代 Linux 迷你主机（运行受支持的 [Mihomo](/clients/mihomo/) 或 [sing-box](/clients/sing-box/)）。上游网关全权承担订阅拉取、最新 TLS 1.3 加密握手、VLESS Reality / Hysteria 2 协议转发以及规则分流；下游的 Windows 7、老款 Mac 或旧 iPad 只需通过最基础的网线或 Wi-Fi 获取普通 IP 与默认网关，<strong>本机保持零代理软件安装状态</strong>。这样一来，所有前沿加密协议、根证书校验与漏洞修复压力都落在持续更新的上游网关上，旧设备既免于暴露在停更客户端漏洞下，也能无缝享受最新机场协议生态。
2. <strong>同局域网受支持现代主机临时中继</strong>：若仅是偶尔需要让老旧设备更新资料或临时拉取文件，不值得单独购置软路由，可在同一家庭/办公局域网内一台受支持的 Windows 11、macOS 或 Linux 主力机上开启客户端的「允许局域网连接」，并在主力机防火墙中严格限定<strong>仅放行该旧设备的固定内网静态 IP</strong>访问代理端口，随后在旧设备的浏览器或系统网络设置里填写该局域网 HTTP/SOCKS 代理地址，用完即关。
3. <strong>配套网段隔离保护旧系统本身</strong>：无论采用哪一种上游代理中继，都必须清醒认识到「代理只解决连通问题，绝不会给已停止安全更新的旧操作系统打上内核漏洞补丁」。强烈建议在路由器上将仍在服役的 EOL 旧系统划入独立访客网段或隔离 VLAN，禁止其直接扫描或访问家庭主力电脑、NAS 共享卷与路由器管理后台，把旧系统可能遭遇横向攻击的爆炸半径压缩到最小。

## 旧系统排障与部署的严格停止条件（Stop Conditions）

面对旧设备折腾软件，用户最容易陷入「已经花了两小时，再试一个网盘里的魔改包也许就能跑通」的沉没成本陷阱。为了守住基本安全底线，在遇到以下四条停止条件中的任何一条时，应当<strong>立即中止在旧系统本机安装代理客户端的尝试</strong>，直接转向上游网关隔离或系统升级方案：

- <strong>停止条件一：下载源脱离官方可验证轨道</strong>。当你发现能找到的「旧系统可用包」全部来自匿名论坛附件、网盘分享合集、搜索引擎竞价下载站或无法核对官方发布页与 SHA-256 校验值的第三方二次打包器时，立即停止下载与运行。
- <strong>停止条件二：操作流程要求削弱系统基础安全防线</strong>。凡是要求你全局关闭 TLS 证书校验（`skip-cert-verify`）、导入未知第三方根证书、永久关闭杀毒与防火墙、或在老旧 iOS 设备上安装来历不明的网页企业签名 IPA / 描述文件才可使用的方案，均属于不可接受的安全降级，必须当场止损。
- <strong>停止条件三：该旧设备承载高价值敏感资产</strong>。如果这台已停止官方安全维护的设备仍用于登录个人主力邮箱、密码管理器、网上银行、支付账号、企业内部代码库或资产管理后台，严禁在上面运行任何已停更且带高权限网络接管能力的陈旧代理客户端，优先将敏感业务迁移至受支持的现代操作系统。
- <strong>停止条件四：目标订阅协议已全面跨代</strong>。通过 [兼容查询工具](/tools/compatibility/) 或机场节点说明确认目标订阅已主要采用 `VLESS Reality`、`Hysteria 2`、`TUIC v5`、`AnyTLS` 或 `Shadowsocks 2022` 等现代协议，而旧系统勉强能跑的历史停更核心完全不具备这些协议解析能力时，切勿再浪费时间寻找失效的协议转换脚本，直接交由上游现代网关承接是最省心可靠的终点解法。

## 客观兼容矩阵与务实替代边界

对于确实因特定业务软件或老旧硬件限制而暂时无法淘汰的设备，应放弃「在旧系统本地硬装高危旧代理软件」的思路，优先按以下顺序评估安全替代路径：

1. <strong>首选替代：升级操作系统或更换受支持硬件</strong>。若旧电脑为 64 位处理器且内存达 8GB 以上，升级至仍在安全支持周期内的 Windows 10/11（参阅 [Windows 平台指南](/platform/windows/)）或轻量级现代 Linux 发行版（参阅 [Linux 平台指南](/platform/linux/)），既恢复系统安全补丁，也能直接使用最新官方维护客户端。
2. <strong>次选替代：将代理层移出旧设备（局域网网关 / 路由接管）</strong>。如果旧电脑、老 iPad 或工业终端无法升级系统，最干净隔离的做法是在局域网前级部署一台受支持的 [OpenWrt 路由器](/platform/router/) 或使用同局域网内一台受支持的现代主机开启局域网代理，让旧设备仅通过标准网关或 HTTP/SOCKS 代理出网。这样既无需在旧设备上运行高危停更软件，也能直接享受最新 Mihomo / sing-box 内核对新协议的完整支持。
3. <strong>最后边界：确需历史版本排障时的隔离要求</strong>。只有在必须排查历史配置兼容性或进行离线数据迁移时，才应查阅 [版本查询库](/versions/) 与 [安全回退指南](/guides/rollback/) 核实原始仓库记录，且必须严守「绝不输入敏感凭证、绝不用于网上银行与主力账号、绝不使用无校验来源镜像」三条底线。

你可以先使用 [客户端兼容检查工具](/tools/compatibility/) 输入当前设备系统与架构，直观确认官方支持状态；切勿为了省去系统升级或网关配置的步骤，而把整台设备暴露在停止维护的二进制风险之下。
