## macOS 芯片架构识别与系统版本基线

macOS 设备的硬件过渡导致同一款客户端往往存在两个独立发行包：面向 Apple Silicon（M1、M2、M3、M4 系列）的 `arm64` / `aarch64` 构建，以及面向旧款 Intel Mac 的 `x64` / `x86_64` 构建。在下载前务必先确认本机芯片与系统版本，避免依赖 Rosetta 2 转译运行代理内核——转译不仅会增加高吞吐下的 CPU 与电量消耗，在涉及系统网络扩展（Network Extension）或辅助提权工具时还可能引发不可预期的兼容故障。

可通过以下两种方式准确判定本机环境：

1. <strong>图形界面核对</strong>：点击屏幕左上角苹果菜单 →「关于本机」。「芯片」一栏显示 `Apple M1/M2/M3/M4` 即为 Apple Silicon（选 `aarch64` / `arm64`）；显示「处理器：Intel Core...」则为 Intel Mac（选 `x64` / `x86_64`）。同时确认 macOS 版本号。
2. <strong>终端命令核对</strong>：打开「终端（Terminal）」执行 `uname -m && sw_vers`。若第一行输出 `arm64`，对应 Apple Silicon；若输出 `x86_64`，对应 Intel。需注意：如果终端本身被设为「使用 Rosetta 打开」，`uname -m` 会返回 `x86_64`，此时可执行 `sysctl -n sysctl.proc_translated`（返回 `1` 表示当前处于转译环境）加以复核。

目前绝大多数主流 macOS 代理软件以 <strong>macOS 11（Big Sur）或 macOS 12（Monterey）以上</strong> 为最低运行要求，部分采用 SwiftUI 与新版 Network Extension API 的商业客户端或 [sing-box for macOS](/clients/sing-box-macos/) 更进一步要求 macOS 13 以上。若设备停留在 macOS 10.15（Catalina）或更早版本，请先阅读 [旧系统兼容性边界](/platform/legacy/)，切勿盲目覆盖安装。

## 主流 macOS 客户端生态与能力边界

macOS 平台的客户端明显分化为「开源跨平台 GUI」「原生系统扩展商业应用」与「独立内核命令行」三类。它们在配置格式、TUN 实现原理、付费机制以及对机场订阅的适配度上并不互通。

| 客户端代表 | 底层内核 / 路线 | 系统扩展与接管方式 | 费用模式 | 典型配置格式 |
| :--- | :--- | :--- | :--- | :--- |
| [Clash Verge Rev](/clients/clash-verge-rev/) | [Mihomo](/clients/mihomo/) | 系统代理 + 服务模式/提权 TUN | 开源免费 | Mihomo YAML / Clash YAML |
| [FlClash](/clients/flclash/) / [Clash Party](/clients/clash-party/) | Mihomo | 系统代理 + 虚拟网卡 | 开源免费 | Mihomo YAML / Clash YAML |
| [sing-box for macOS (SFM)](/clients/sing-box-macos/) | [sing-box](/clients/sing-box/) | 原生 Network Extension（沙盒版）或独立发行版 | 开源免费（App Store / GitHub） | sing-box JSON |
| [Surge Mac](/clients/surge-mac/) | 自研独立内核 | 原生 Enhanced Mode（虚拟网卡）与网关模式 | 独立付费授权（按设备授权） | Surge `.conf` |
| Stash（macOS 版） | 兼容 Clash 规则引擎 | 原生 macOS 界面与系统集成 | 付费购买（与 iOS 授权区分核对） | Clash / Mihomo 风格 YAML |

需要特别厘清一个常见误区：付费软件如 [Surge Mac](/clients/surge-mac/) 或 Stash 仅提供客户端工具与网络调试能力，<strong>不包含任何机场节点或流量</strong>，且不同平台的授权是否互通须以开发者官网当下条款为准；同时，开源客户端虽然免费，但其协议支持完全取决于内置内核版本（例如 Mihomo 1.18 与 1.19 之间的协议差异），升级前可用 [版本差异工具](/tools/version-diff/) 与 [兼容查询工具](/tools/compatibility/) 核对。

## Gatekeeper 拦截、公证状态与校验和核验

从 GitHub Releases 下载开源 `.dmg` 安装包后，macOS 的 Gatekeeper 安全机制常弹出两类提示，处理方式截然不同：

- <strong>「无法打开，因为无法验证开发者」</strong>：说明该开源项目未向 Apple 支付年度开发者签名与公证费用，属于开源社区常见现象。在<strong>已经确认下载地址为官方 GitHub 仓库且核对过 SHA-256 哈希值</strong>的前提下，可前往「系统设置 → 隐私与安全性」底部点击「仍要打开」。
- <strong>「应用已损坏，无法打开。你应该将它移到废纸篓」</strong>：在 macOS 上，这通常不是压缩包真的损坏，而是未签名应用携带了下载隔离属性 `com.apple.quarantine`。务必先在终端执行 `shasum -a 256 安装包.dmg` 核对官方校验值；只有校验值 100% 一致时，才可在将应用拖入 `/Applications` 后执行 `xattr -dr com.apple.quarantine /Applications/应用名.app` 解除隔离标记。

> <strong>安全红线</strong>：严禁对来源不明、来自搜索引擎广告站或他人私发的 `.dmg` 直接执行 `xattr` 放行，也不要通过关闭全局 SIP 或 `spctl --master-disable` 来图省事，那会削弱整台 Mac 的恶意软件防线。

## 系统代理、Helper 提权与 TUN 网络冲突排查

在 macOS 上部署代理时，网络层面的冲突主要集中在以下四个环节：

1. <strong>系统代理权限与 Wi-Fi / 以太网接口独立性</strong>：macOS 的网络代理是按网络服务接口（如 `Wi-Fi`、`USB 10/100/1000 LAN`、`Thunderbolt Bridge`）分别记录的。插拔扩展坞切换有线与无线时，部分客户端需要重新勾选系统代理才能同步写入新接口。
2. <strong>虚拟网卡（TUN）与 DNS 接管</strong>：开源客户端开启 TUN 通常需要安装本地特权 Helper 或以 `sudo` 授权内核启动 `utun` 接口；而 App Store 沙盒版 SFM 则通过系统「VPN 与过滤」弹窗授权 Network Extension。若出现浏览器能打开但终端 `curl` 或 Docker 无法解析域名，应检查 `/etc/resolv.conf` 与客户端的 `fake-ip` / `redir-host` DNS 配置是否发生冲突。
3. <strong>iCloud 专用代理（Private Relay）与企业 VPN 干扰</strong>：同时启用 Apple 的 iCloud 专用代理、公司零信任客户端或另一款代理软件的 Enhanced Mode，会导致多条 `utun` 路由优先级互相覆盖，表现为随机断流或 Safari 无法加载页面。排障时应先逐一关闭第三方网络扩展。
4. <strong>异常退出后的代理残留清理</strong>：如果客户端崩溃导致系统代理未自动复位，前往「系统设置 → 网络 → 当前连接的网络 → 详细信息 → 代理」，手动关闭网页代理（HTTP）、安全网页代理（HTTPS）与 SOCKS 代理开关即可恢复直连。

## 开发者终端、Homebrew 与多网卡场景适配要点

许多 macOS 开发者会遇到一种典型分裂现象：Safari 和 Chrome 访问境外文档一切流畅，但终端里的 `brew update`、`git clone`、`npm install`、`pip` 或容器拉取镜像却一直卡死超时。这并非代理软件故障，而是 macOS 代理分层所致：

1. <strong>命令行工具默认不自动读取系统代理</strong>：当客户端仅开启「系统代理（HTTP/SOCKS）」而未启用增强型虚拟网卡（TUN / Enhanced Mode）时，绝大多数 Unix CLI 工具只会读取当前 Shell 会话中的 `http_proxy`、`https_proxy` 和 `all_proxy` 环境变量。你可以通过客户端内置的「复制终端代理命令」在当前终端临时注入，或直接开启 TUN 虚拟网卡实现统一接管。
2. <strong>用系统原生命令核对代理是否真的生效</strong>：怀疑代理未写入或退出后有残留时，可在终端运行 `scutil --proxy` 直接查看 macOS 当前生效的 `HTTPEnable`、`HTTPSProxy`、`SOCKSPort` 及绕过名单（`ExceptionsList`），比肉眼翻找图形界面更精准；遇到多网卡切换异常时，亦可通过 `networksetup -listallnetworkservices` 核对有线扩展坞与 Wi-Fi 接口各自的状态。
3. <strong>虚拟机与本地容器工具的桥接注意</strong>：使用 Docker Desktop、OrbStack、Parallels 或 UTM 时，若宿主机开启了 Fake-IP 模式的 TUN 虚拟网卡，需确认客户机或容器网络未与客户端 Fake-IP 网段（常见如 `198.18.0.0/15`）发生地址重叠，避免本地开发服务回环地址被误送入代理出口。

## Network Extension 沙盒机制与 utun 特权辅助工具（Privileged Helper）原理对比

在 macOS 上开启全局虚拟网卡接管流量，底层实际上存在两条截然不同的系统架构路线，它们直接决定了软件的授权方式、休眠唤醒稳定性、沙盒权限边界以及卸载干净程度。许多用户疑惑为什么有的客户端安装后要在「系统设置 → 通用 → 登录项与扩展」里勾选网络扩展，而另一类客户端却会在开启 TUN 时弹出管理员密码框要求安装辅助工具，根源正在于此。

第一条路线是苹果官方主推的 <strong>Network Extension（`NEPacketTunnelProvider`）机制</strong>，典型代表为 App Store 沙盒版 [sing-box for macOS (SFM)](/clients/sing-box-macos/)、新版 Stash 以及部分采用 System Extension 架构的原生商业应用。在此模式下，数据转发引擎运行在独立的系统扩展进程内，由 macOS 的 `nesessionmanager` 统一托管生命周期、接口路由注入与 DNS 接管，并在「系统设置 → VPN 与过滤」中形成可见的原生 VPN 配置项。它的核心优势在于严格遵循现代 macOS 安全沙盒，休眠唤醒与 Wi-Fi/以太网切换时由系统框架负责回调通知，不易残留杂乱的路由表项；局限在于扩展进程受苹果公证签名与沙盒权限严格约束，开发者必须维护付费 Apple Developer 证书，且在旧版 macOS 上的 API 兼容性需要额外适配。

第二条路线是传统 Unix 风格的 <strong>`utun` 虚拟接口 + 特权辅助工具（Privileged Helper / `launchd` 守护进程）</strong>，典型代表为 [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/) 与 [Clash Party](/clients/clash-party/) 等开源跨平台客户端。由于创建 BSD `utun` 设备并向内核路由表写入转发规则需要 `root` 权限，而图形界面本身不适合长期以 `sudo` 运行，客户端会在首次开启服务模式时通过 `SMJobBless` 或较新的 `SMAppService` 机制，在 `/Library/PrivilegedHelperTools` 与 `/Library/LaunchDaemons` 注册一个后台高权限守护进程，由它负责以受控方式拉起 [Mihomo 内核](/clients/mihomo/) 创建 `utun` 接口并接管 DNS。这条路线不依赖 App Store 审核，更新节奏极快且与 Windows/Linux 共用同一套内核能力；但其运维细节需要用户多留心两件事：

- <strong>macOS Sequoia（macOS 15）及新系统的后台项审批</strong>：较新版本的 macOS 收紧了对后台登录项与特权守护进程的管控，安装服务模式后若发现 TUN 开关仍无法生效，需手动前往「系统设置 → 通用 → 登录项与扩展」核查对应 Helper 开关是否已被允许。
- <strong>彻底卸载时的残留守护进程清理</strong>：直接把开源客户端从 `/Applications` 拖入废纸篓，并不会自动删除已注册在 `/Library/LaunchDaemons` 和 `/Library/PrivilegedHelperTools` 中的特权服务，导致下次安装其他客户端时偶发端口占用或旧服务后台空转。卸载或切换主力客户端前，务必先在原客户端设置内点击「卸载服务模式」，再执行删除操作。

## Homebrew、DMG 与 xattr 隔离属性的安全核验边界

macOS 开发者群体往往习惯通过 Homebrew Cask（`brew install --cask`）一键安装开源代理软件，但无论是 Homebrew 还是浏览器直接下载的 `.dmg` / `.pkg`，都绕不开 macOS 的代码签名校验与扩展隔离属性（`com.apple.quarantine`）。理解它们背后的机制，才能在不降低整机安全等级的前提下顺畅完成部署。

通过浏览器从 GitHub Releases 下载未公证开源 `.dmg` 时，macOS 会自动为文件打上 `com.apple.quarantine` 扩展属性，随后将应用拖入 `/Applications` 时该标记会被继承。部分读者在搜索报错解决方案时，经常看到使用 `brew install --cask --no-quarantine` 或一键运行全局关闭 Gatekeeper 命令的建议。这里必须划清严格的安全边界：

1. <strong>使用 Homebrew 前先审计 Cask 配方来源</strong>：执行 `brew info --cask 软件名` 可先查看该配方实际指向的官方下载源、版本号以及内嵌的 SHA-256 校验值。只有确认 Homebrew 官方核心源中的配方 URL 与 GitHub 官方仓库完全一致，且包管理器会自动校验下载哈希时，使用 Cask 才具备可追溯性；切勿随意添加来源不明的第三方 Tap 仓库并附带 `--no-quarantine` 静默绕过拦截。
2. <strong>用只读命令核验签名与隔离标记，绝不盲目放行</strong>：针对手工下载的 `.dmg`，先运行 `shasum -a 256 安装包.dmg` 核对官方校验值；安装后可用 `xattr -l /Applications/应用名.app` 查看实际存在的隔离属性，并用 `codesign -dv --verbose=4 /Applications/应用名.app` 核查签名者身份（例如识别是 Ad-hoc 本地自签名还是正规开发者证书签名）。确认来源与哈希无误后，再仅针对这一个 `.app` 路径执行 `xattr -dr com.apple.quarantine`，把解除隔离的作用域严格锁定在单个已验应用上。
3. <strong>坚守不关 SIP、不废全局 Gatekeeper 底线</strong>：系统完整性保护（SIP，`csrutil`）守护着 macOS 系统分区、内核扩展加载边界与钥匙串安全；`spctl --master-disable` 则会彻底放开「任何来源」执行权限。任何正常开源代理软件都<strong>绝对不需要</strong>关闭 SIP 或废除全局 Gatekeeper 才能运行，凡是声称必须关闭 SIP 才可使用的所谓破解版或汉化整合包，均应视为高危风险直接放弃。

## Rosetta 2 转译运行的性能损耗与内核架构错配陷阱

在 Apple Silicon（M1 至 M4 系列）Mac 上，如果下载安装包时误选了 `x64` / `x86_64` 版本，系统通常会自动调用 Rosetta 2 转译层运行程序，表面上窗口能正常打开、订阅也能导入，却潜藏着三类容易被忽视的性能与稳定性陷阱。

首先是<strong>密码学运算与高吞吐下的功耗劣化</strong>。现代代理协议（如 TLS 1.3、AES-GCM、ChaCha20-Poly1305、QUIC / Hysteria 2）的核心开销高度集中在对称加解密与包头校验上。原生 `arm64` 编译的 Go 内核可以直接调用 Apple Silicon 的 ARMv8 硬件加密指令集，在数百兆带宽转发下 CPU 占用极低；而经过 Rosetta 2 动态二进制翻译的 `x86_64` 内核无法充分利用原生加速指令，高负载下载或流媒体播放时不仅吞吐上限明显受限，还会导致笔记本机身发烫与续航显著缩水。

其次是<strong>前端界面与底层内核/特权服务的架构错配</strong>。更隐蔽的故障发生在「手动替换内核」或「客户端内置升级」场景：例如用户在 Apple Silicon 电脑上装了原生 `arm64` 图形界面，却从别处复制了一个 `x86_64` 的 Mihomo 核心二进制放进内核目录，或者反过来在 Rosetta 2 启动的 `x86_64` 终端里下载并注册了架构不一致的辅助服务。这种混合架构在普通代理模式下有时能勉强运行，但一旦切换到 TUN 虚拟网卡、调用底层 C/Objective-C 系统接口或解析动态库，就极易触发 `Bad CPU type in executable`、服务通信异常或进程无故退出。

日常验收是否真正跑在原生架构上非常简单：打开 macOS 自带的「活动监视器」，在「CPU」标签页查看客户端主进程及其拉起的 `mihomo` / `sing-box` 子进程，「种类」一栏必须全部显示为 <strong>Apple</strong> 而非 Intel；或者在终端对应用内主程序及内核二进制执行 `file` 或 `lipo -info` 命令，核实输出明确包含 `arm64`（若为 Universal 通用二进制则会同时列出 `x86_64` 与 `arm64`）。确认存在误装时，应完整退出服务并换装官方原生 `arm64` / `aarch64` 发行包。

## macOS 防火墙、Little Snitch 与 Tailscale 共存治理

不少重度 macOS 用户和工程师在电脑上同时部署了应用层防火墙与组网工具，例如系统自带的应用防火墙、第三方出站监控防火墙（如 Little Snitch、LuLu）以及 Mesh 组网客户端（如 Tailscale、ZeroTier、WireGuard）。当这些工具与代理软件的 TUN 模式同台运行时，网络栈层次叠加很容易引发静默丢包或回环死锁。

在防火墙层面，macOS 自带防火墙（`socketfilterfw`）主要管控入站连接：若只供本机使用，一般不干扰代理出站；但若开启了局域网共享供同 Wi-Fi 下的 iPhone 或游戏机连接，就必须确认代理内核进程在防火墙列表中处于「允许传入连接」状态。而 Little Snitch 或 LuLu 这类基于 `NEFilterDataProvider` 的第三方网络过滤扩展，会截获应用进程发出的每一次连接企图。当本机开启代理客户端的 TUN 虚拟网卡时，需要为底层代理内核本身放行前往远程节点服务器端口与加密 DNS 上游的出站规则，同时注意观察规则是否把局域网代理端口（`127.0.0.1`）或 Fake-IP 网段（`198.18.0.0/15`）误判为异常外连而弹窗阻断，避免产生「应用请求被拦截、核心反复重试」的卡死循环。

在组网工具层面，<strong>代理 TUN 与 Tailscale / WireGuard 共存</strong>是最具代表性的复杂场景。Tailscale 同样会在 macOS 上创建一个 `utun` 隧道并注入针对 `100.64.0.0/10`（CGNAT 地址段）的路由以及 MagicDNS（`100.100.100.100`）解析规则。如果你同时打开代理软件的 Fake-IP TUN，代理核心的全局 DNS 劫持可能会把 `*.ts.net` 内网域名解析为 `198.18.x.x` 假地址，或者把发往 `100.64.0.0/10` 的流量抢先吸入代理节点，直接导致 Tailscale SSH、内网 NAS 或 Exit Node 全部失联。标准治理方案包含三项精确配置：在代理客户端的 `fake-ip-filter` 中放行 `+.ts.net`、`+.tailscale.com` 与 `+.tailscale.io`；在 TUN 路由排除项（`route-exclude-address`）中明确排除 `100.64.0.0/10` 与 `fd7a:115c:a1e0::/48`；并在客户端 DNS 策略（`nameserver-policy`）中将 `+.ts.net` 定向回指至 `100.100.100.100`，使两条 `utun` 隧道各司其职、互不吞噬。

## 开源跨平台客户端与 App Store / 独立付费生态的取舍边界

相较于 Windows 几乎一面倒向开源免费生态，macOS 是桌面端唯一同时拥有极其成熟的开源跨平台客户端与高完成度原生商业代理工具的操作系统。在掏钱购买商业授权或决定坚守开源方案之前，建议从四个工程维度理清取舍边界：

- <strong>配置复用与跨平台一致性</strong>：如果你日常在 macOS、Windows 与 Linux 多台主力机之间频繁切换，且机场提供标准的 Clash / Mihomo YAML 订阅，[Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/) 或 [Clash Party](/clients/clash-party/) 能让你用一套配置语法与覆写脚本打通全平台，维护成本最低；若整套工作流已全面统一到 `sing-box JSON`，则 [sing-box for macOS (SFM)](/clients/sing-box-macos/) 能实现与移动端 SFI / SFA 和软路由 HomeProxy 的结构对齐。
- <strong>原生体验、睡眠唤醒稳定性与高阶调试</strong>：[Surge Mac](/clients/surge-mac/) 与 [Stash](/clients/stash/) 基于原生 macOS 技术栈打造，在合盖休眠再唤醒后的网络重连速度、系统菜单栏实时监控流畅度、低后台电量消耗以及图形化 HTTP/HTTPS 抓包分析、重写与模块化治理上具有显著优势。特别是 Surge Mac 提供成熟的 DHCP / 网关模式（Gateway Mode），适合在常开 Mac mini 上充当家庭局域网代理网关，或配合 Ponte 实现跨网访问家中内网资源。
- <strong>授权成本与跨端买断边界</strong>：商业软件的授权条款须提前看清细则。例如 Surge Mac 与 [Surge iOS](/clients/surge-ios/) 属于完全独立的付费产品线，按激活设备数分级定价且大版本更新周期有独立授权策略；Stash 的 macOS 版与 iOS 版授权机制亦需以 App Store 及开发者官网当前说明为准，切勿想当然认为买过一次手机端就必然附带电脑端授权。
- <strong>实用决策原则</strong>：日常仅用于稳定浏览网页、终端拉取开发依赖、按规则分流国内外流量的读者，免费开源的 [Clash Verge Rev](/clients/clash-verge-rev/) 或 [sing-box for macOS](/clients/sing-box-macos/) 已完全覆盖核心需求，无需为用不到的深度抓包或网关特性支付高额商业软件溢价；只有当你明确需要原生级流量审计、复杂 MITM 调试、Mac 网关共享或追求极致原生 macOS 集成体验时，再评估商业客户端的长期投入回报。

## 安装后验收与后续延伸

完成客户端安装后，建议按照三步完成验收：先核对应用「关于」页面显示的客户端版本与底层内核版本是否与 [版本查询库](/versions/) 一致；再依照 [订阅导入指南](/guides/import/) 核实订阅格式（YAML、JSON 或 `.conf`）匹配，避免将 Clash YAML 直接喂给原生 sing-box；若导入或测速遇到报错，可按 [订阅失败排障](/fix/subscription/) 与 [节点超时排查](/fix/timeout/) 快速定位根因。对于需要同时管理多台 Mac、iPhone 与路由器的读者，可进一步查看 [多设备使用边界](/platform/multi-device/)。
