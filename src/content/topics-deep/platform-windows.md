## Windows 客户端选型前置条件与系统基线

在 Windows 桌面环境选择代理客户端，不能只看软件口碑或界面截图，必须先核对操作系统大版本、CPU 指令集架构以及底层图形与网络运行时组件。目前仍在活跃维护的主流开源客户端（包括 [Clash Verge Rev](/clients/clash-verge-rev/)、[v2rayN](/clients/v2rayn/)、[FlClash](/clients/flclash/) 与 [Clash Party](/clients/clash-party/)）普遍以 <strong>Windows 10（1809 及以上）与 Windows 11</strong> 作为稳定运行基线。如果设备仍在运行 Windows 7、Windows 8.1 或 32 位精简版系统，请直接转至 [旧系统兼容性说明](/platform/legacy/) 评估边界与风险，切勿强行套用现代桌面安装包。

开始下载前，建议用 30 秒完成三项本地环境自检：

1. <strong>核对系统架构</strong>：按下 `Win + R` 输入 `cmd`，执行 `echo %PROCESSOR_ARCHITECTURE%` 或在「设置 → 系统 → 系统信息」查看「系统类型」。输出 `AMD64` 对应 `x64`（Intel/AMD 64 位处理器），输出 `ARM64` 对应 Snapdragon X 等 ARM 架构笔记本，输出 `x86` 则属于 32 位旧环境。
2. <strong>核对 WebView2 运行时</strong>：基于 Tauri 或现代 Web 框架构建的客户端（如 Clash Verge Rev）依赖 Microsoft Edge WebView2 Runtime。Windows 11 通常默认预装，精简版 Windows 10 或 LTSC 镜像常缺失该组件，导致安装后打开白屏或闪退。
3. <strong>区分管理员权限与标准用户</strong>：普通系统代理模式可在标准用户下运行；若计划启用 TUN 虚拟网卡接管终端、游戏或非代理感知应用，必须确认本机具备管理员权限或已安装对应系统服务。

## x64、ARM64 与 x86 安装包命名对照

GitHub Releases 发布页往往同时列出十余个压缩包与安装程序。误选架构是最常见的启动失败原因：在 `x64` 机器上装 `arm64` 会直接报无法运行；在 `ARM64` 设备上通过转译运行 `x64` 安装包虽可能启动界面，但安装 Wintun 虚拟网卡驱动时大概率出现签名不匹配或服务启动失败。

| 目标架构 | 常见发行包关键词 | 适用设备 | Wintun 驱动与权限注意 |
| :--- | :--- | :--- | :--- |
| x64（主流 64 位） | `x64-setup.exe`、`x64_en-US.msi`、`win-x64.zip` | 绝大多数 Intel / AMD 64 位台式机与笔记本 | 优先选用官方 `setup.exe` 或 `msi`，便于统一注册服务模式 |
| ARM64（Windows on ARM） | `arm64-setup.exe`、`arm64.msi`、`win-arm64.zip` | 高通骁龙 X 系列、Surface Pro X / 11 等设备 | 切勿混用 x64 内核或 x64 Wintun DLL，必须整套匹配 ARM64 |
| x86（32 位，已边缘化） | `x86`、`win32`、`386` | 老旧 32 位工控机或早期平板 | 多数现代 Mihomo / Tauri 客户端已停止提供 32 位构建 |
| 便携压缩包（Portable） | `portable.zip`、`SelfContained.zip` | 需要随 U 盘迁移或隔离配置目录的进阶用户 | 切忌解压在 `C:\Program Files` 等受写保护目录，否则无法保存配置 |

不同客户端的依赖差异也值得提前区分。例如 [v2rayN](/clients/v2rayn/) 基于 .NET 构建，官方发行页通常会区分 `SelfContained`（自带运行时，体积较大但免额外装依赖）与常规包（依赖本机 .NET 桌面运行时），且需要确认是否同时包含 `sing-box` 或 `Xray-core` 核心文件。你可以结合 [客户端兼容工具](/tools/compatibility/) 按平台与协议反查所需软件包类型。

## 系统代理、用户模式与服务模式（TUN）的边界

Windows 下客户端接管流量主要分为三条路径，三者在权限、覆盖范围和排障难度上差异极大：

- <strong>系统代理（System Proxy）</strong>：客户端仅在本地监听 HTTP/SOCKS 端口（如 `127.0.0.1:7897`），并向 Windows 注册表写入代理地址。Chrome、Edge 等现代浏览器默认遵循该设置，但 `git`、`curl`、WSL2、多数 UWP 应用及直连 UDP 游戏往往忽略系统代理。它的优点是无需管理员权限，退出软件即可恢复。
- <strong>管理员提权模式（直接启动 TUN）</strong>：右键「以管理员身份运行」后开启 TUN 虚拟网卡。这种方式能拦截大部分不走系统代理的 TCP/UDP 流量，但存在明显副作用：每次开机自启都会触发 UAC 弹窗拦截，且管理员权限进程在某些 Windows 拖放文件场景下会受权限隔离限制。
- <strong>服务模式（Service Mode + TUN）</strong>：例如 Clash Verge Rev 提供独立的后台系统服务（Clash Verge Service）。安装一次服务后，前端界面以普通用户运行，底层由高权限服务拉起 [Mihomo 内核](/clients/mihomo/) 与 Wintun 虚拟网卡，既能实现开机静默自启，也能避免频繁 UAC 提示。

> <strong>关键边界提示</strong>：系统代理与 TUN 模式可以按需择一或配合使用，但如果在开启 TUN 的同时未关闭浏览器第三方代理插件（如 SwitchyOmega），或者同时运行两款代理软件、企业 VPN（如 Cisco AnyConnect、WireGuard），极易产生路由表抢占或 DNS 回环。

## Wintun 驱动、防火墙与安全软件核查清单

在实际排障中，Windows 端有大量「配置正确却无流量」或「界面能开但内核报错」的案例并非机场节点故障，而是本地驱动与安全策略拦截所致。安装或升级后建议逐项核对：

1. <strong>检查内核二进制是否被误杀</strong>：Microsoft Defender 或第三方安全软件常将开源代理内核（`verge-mihomo.exe`、`xray.exe`、`sing-box.exe`）误报为潜在风险程序并直接隔离。若发现客户端日志提示「找不到核心」或启动后瞬间退出，请先打开「Windows 安全中心 → 病毒和威胁防护 → 保护历史记录」确认是否发生静默隔离，而不是盲目重装。
2. <strong>核验 Wintun 网卡状态</strong>：开启 TUN 后，在 PowerShell 执行 `Get-NetAdapter` 应能看到名为 `Meta`、`Mihomo` 或 `sing-tun` 的虚拟适配器且状态为 `Up`。若反复提示创建网卡失败，请检查是否缺少最新版 `wintun.dll`、是否与旧版未卸载干净的 OpenVPN/Clash 残留驱动冲突。
3. <strong>放行本地防火墙入站与局域网共享</strong>：若仅本机使用，防火墙通常只需放行内核出站流量；若开启了「允许局域网连接」供手机或游戏机代理，则必须在 Windows Defender 防火墙中为对应内核进程放行专用网络入站规则。
4. <strong>处理异常退出后的代理残留</strong>：强制结束进程或系统蓝屏后，Windows 注册表中的「手动代理服务器」开关可能仍指向本地失效端口，导致所有网页断网。打开「设置 → 网络和 Internet → 代理」手动关闭即可恢复直连。

## Windows 10/11 服务模式架构与命名管道（IPC）排障

理解 Windows 下现代代理客户端为何反复强调「服务模式（Service Mode）」，必须先看清 Windows Vista 以来引入的权限拆分与会话隔离（Session 0 Isolation）机制。开启 TUN 虚拟网卡、写入系统路由表以及接管低权限进程无法触碰的底层网络接口，都需要 `NT AUTHORITY\SYSTEM` 或完整管理员令牌；但直接把整个基于 Tauri 或 Electron 的图形界面放在管理员权限下运行，不仅会在每次开机自启时被 UAC 阻拦，还会受用户界面特权隔离（UIPI）影响，导致无法从普通权限的文件资源管理器向客户端窗口拖入本地 YAML 配置文件。

为此，[Clash Verge Rev](/clients/clash-verge-rev/)、[Clash Party](/clients/clash-party/) 等桌面客户端普遍采用「低权限前端 GUI + 高权限后台 Windows 服务」的双进程分离架构。安装服务模式后，系统服务控制管理器（SCM）会注册一个常驻后台的守护服务，图形界面则以当前登录的普通用户身份运行，两者通过 Windows 命名管道（Named Pipe）或带鉴权令牌的本地回环 IPC 通道交换指令。每当你切换节点、修改分流规则或开关 TUN 时，前端只是把配置路径与启停指令发给后台服务，再由后台服务以高权限拉起 [Mihomo 内核](/clients/mihomo/) 与 Wintun 驱动。

这套架构虽然兼顾了无感开机自启与桌面安全边界，但在版本升级、目录搬迁或便携版混用场景下，极易出现「服务模式图标显示灰色」「IPC 连接超时」「Core 启动失败」三类典型故障。排查时应按以下顺序逐层定位，切忌盲目卸载重装：

1. <strong>核查服务二进制路径与存活状态</strong>：以管理员身份打开 PowerShell 或命令提示符，执行 `sc query` 结合对应服务名称（或通过 `services.msc` 图形控制台）检查服务当前处于 `RUNNING`、`STOPPED` 还是 `START_PENDING` 状态，并执行 `sc qc 服务名` 查看 `BINARY_PATH_NAME`。许多使用便携压缩包（Portable）的读者在解压并注册服务后，随手将整个文件夹从「下载」目录移动到了 `D:\Tools`，结果注册表里残留的 `ImagePath` 依然指向已不存在的旧路径，重启后服务必然拉起失败。
2. <strong>消除前后端版本错配导致的 IPC 协议断裂</strong>：大版本升级（例如从旧版 1.x 跨越至 2.x）往往会变更命名管道路径、心跳校验字段或内置内核调用参数。如果覆盖安装主程序时后台旧服务正处于运行锁定状态，旧版服务二进制未能被替换，就会出现新版前端反复向旧版服务发送无法识别的 IPC 请求。此时应先在客户端内点击卸载服务，或在管理员终端执行 `sc stop` 停止并 `sc delete` 清理已确认归属该客户端的陈旧服务项，再重启图形客户端重新安装服务。
3. <strong>检查命名管道访问权限与端口占用</strong>：部分企业域控终端或强化组策略会限制标准用户访问特定系统服务创建的命名管道，或者本地安全代理占用了客户端与服务通信所用的本地控制端口。排查此类问题时，应优先打开客户端数据目录查看 `service.log` 与核心运行日志，再结合 Windows「事件查看器 → Windows 日志 → 应用程序 / 系统」检索对应时间戳的服务崩溃记录，确认究竟是内核配置语法错误导致子进程秒退，还是服务本身被权限策略拒绝启动。
4. <strong>避免同一台机器注册多套冲突服务</strong>：若电脑上曾先后安装过 Clash Verge 原版、Clash Verge Rev、Clash Nyanpasu 或 Clash Party，并在不同客户端里都点过「安装服务模式」，多个高权限服务可能同时开机自启并争抢 Wintun 虚拟网卡名称或本地混合端口。长期使用应只保留一套主力客户端的服务模式，其余备选软件仅使用普通用户模式或彻底卸载其后台服务。

## UAC、SmartScreen 与 Windows Defender 误报排除核验流程

Windows 桌面用户在首次安装开源代理客户端或升级底层内核时，几乎都会遭遇微软安全机制的层层拦截：下载后双击安装程序弹出蓝色的「Windows 已保护你的电脑（Microsoft Defender SmartScreen）」警告，解压运行后核心可执行文件瞬间消失，或是启用 TUN 时反复跳出用户账户控制（UAC）弹窗。许多非正规教程会直接教用户「彻底关闭 Windows Defender」或「把整个 C 盘加入白名单」，这是极其危险的做法。正确的工程处理顺序应当是先核验来源与文件完整性，再按最小粒度配置放行策略。

之所以开源代理客户端在 Windows 上误报率居高不下，主要有三项技术诱因：其一，绝大多数社区维护的开源项目未购买每年价格高昂的 EV 代码签名证书，SmartScreen 会对缺乏长期商业声誉积累的新发布安装包默认触发未知发布者拦截；其二，Go 语言静态编译出的代理内核（`verge-mihomo.exe`、`xray.exe`、`sing-box.exe`）体积紧凑且具备创建虚拟网卡、接管系统路由、加密转发网络流量的行为特征，与某些恶意隧道工具在启发式特征上存在交集，容易触发 Defender 的潜在不受欢迎应用（PUA）或云端机器学习误判；其三，部分客户端为了防止误报或减小体积而在不同发布版本间变更打包方式，新版本刚发布数小时内云端信誉库尚未完成白名单收敛，误杀概率显著上升。

面对拦截与疑似误杀，务必严格遵守「四步先验后放」核查闭环：

1. <strong>第一步锁定官方源与发布页记录</strong>：先确认安装文件直接来自本站 [版本查询库](/versions/) 标注的官方 GitHub Releases，核对仓库所有者名称、版本号与发布时间。只要文件来自搜索引擎竞价广告站、网盘合集或第三方下载器，无论杀毒软件是否报毒，都应直接删除，绝不执行放行。
2. <strong>第二步执行本地 SHA-256 哈希核验</strong>：在 PowerShell 运行 `Get-FileHash .\文件名 -Algorithm SHA256`，将计算结果与官方发布页附带的 `checksums.txt` 或哈希清单逐字符比对。如果官方未单独提供安装包哈希，至少核验核心压缩包校验值与数字签名状态。哈希完全一致是后续所有排除操作不可逾越的前提。
3. <strong>第三步在保护历史记录中核对隔离明细</strong>：进入「Windows 安全中心 → 病毒和威胁防护 → 保护历史记录」，点开最近拦截条目，核查「受影响的项目」精确路径是否确实是已验证客户端目录下的内核文件，并观察威胁分类属于启发式通用警报还是明确的已知木马特征。切勿在未查看具体路径的情况下盲目点击「允许在设备上运行」。
4. <strong>第四步施加最小范围目录排除</strong>：确认文件完整且属误报后，在「病毒和威胁防护设置 → 添加或删除排除项」中，仅将客户端专属安装目录（例如独立建立的专用软件目录，切忌将整个「下载」文件夹、`Desktop` 或系统根目录加入排除项）添加为文件夹排除项，随后还原被隔离的核心文件并重启服务。对于需要规避开机 UAC 弹窗的进阶用户，优先使用客户端原生的服务模式；如果所用工具（如 [v2rayN](/clients/v2rayn/)）未内置独立系统服务，可通过 Windows 任务计划程序（Task Scheduler）为已校验的客户端创建「使用最高权限运行」的登录触发任务，切勿直接拉低全局 UAC 通知滑块至「从不通知」。

## Wintun 驱动与 VPN、Hyper-V、WSL2 及 Docker 虚拟交换机冲突治理

现代 Windows 代理客户端的 TUN 模式几乎全面采用 WireGuard 团队主导开发的 Wintun 三层虚拟网卡驱动（`wintun.dll`），它基于内核态与用户态共享环形缓冲区（Ring Buffer）传递 IP 数据包，相比早期依赖 NDIS6 二层桥接模拟的 TAP-Windows6 驱动，在吞吐效率、延迟抖动和连接建立速度上都有代际优势。然而，Windows 本身的网络栈在企业办公与软件开发环境中往往叠加了多层虚拟网卡，一旦 Wintun 与其他虚拟交换机或 VPN 隧道同时存在，就会暴露出路由跃点数争抢、子网吞噬与跨命名空间失联等深层冲突。

首先是<strong>路由跃点数（Interface Metric）与多 VPN 抢占问题</strong>。启用 TUN 后，代理内核通常会在 Windows 路由表中注入覆盖全网的分裂路由（`0.0.0.0/1` 与 `128.0.0.0/1`）或低跃点数默认路由，以此在不破坏物理网卡原默认网关的前提下把所有出站流量引流至 Wintun 网卡。但当本机同时运行企业 VPN（如 Cisco AnyConnect、FortiClient、GlobalProtect）或组网工具（如 Tailscale、ZeroTier、WireGuard）时，两个虚拟接口会竞争路由优先级，典型症状是「开启代理后公司内网域名全部失联」或「连上企业 VPN 后外网与内网同时卡死」。在 PowerShell 执行 `Get-NetIPInterface -AddressFamily IPv4 | Sort-Object InterfaceMetric` 与 `route print -4` 可以直观看到各个虚拟网卡的跃点数与路由权重。治理思路是在代理客户端的 TUN 配置中利用 `route-exclude-address` 显式排除局域网私网段（`10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`）、Tailscale CGNAT 网段（`100.64.0.0/10`）以及公司内网专属 CIDR，确保内网数据包直接由企业 VPN 或物理网卡转发，而不被吸入代理隧道。

其次是<strong>WSL2、Hyper-V 与 Docker Desktop 虚拟交换机隔离陷阱</strong>。在默认 NAT 网络模式下，WSL2 虚拟机通过 Hyper-V 创建的 `vEthernet (WSL)` 虚拟交换机与宿主机通信。此时 WSL2 内部的 `127.0.0.1` 指向子系统自身，而非 Windows 宿主机的代理端口；即便你在 WSL2 里通过解析 `/etc/resolv.conf` 获取宿主机虚拟网卡 IP 并配置 `http_proxy`，Windows Defender 防火墙默认也会拦截来自 `vEthernet (WSL)` 公用配置文件的入站连接。要想在传统 NAT 模式下让 WSL2 或 Docker 容器稳定走宿主机代理，必须同时满足三个条件：代理客户端开启「允许局域网连接」；在防火墙中仅为 `vEthernet (WSL)` 接口放行代理端口入站（切忌对所有公网接口敞开无密码代理端口）；或直接开启宿主机的 TUN 虚拟网卡，并在客户端内启用 DNS 劫持与正确的 TUN 栈模式（Windows 下 `gvisor` 与 `mixed` 栈对虚拟交换机转发兼容性往往优于部分老旧环境下的纯 `system` 栈）。

在较新的 Windows 11（22H2 及以上配合新版 WSL）中，微软在 `.wslconfig` 引入了镜像网络模式（`networkingMode=mirrored`）与 `autoProxy=true`、`dnsTunneling=true` 特性。启用镜像网络后，WSL2 与宿主机共享网络接口与回环地址，直接大幅缓解了传统 NAT 代理穿透难题；但开启该模式时仍须留意两个边界：一方面，代理客户端的 Fake-IP 网段（默认常见为 `198.18.0.0/15`）绝不能与 Docker Desktop 自定义桥接子网、Hyper-V Default Switch 或企业内部保留地址段重叠，否则容器拉取镜像或宿主机访问本地开发端口会被错误路由至代理出口；另一方面，如果升级客户端或频繁切换 Hyper-V 交换机后发现 `Get-NetAdapter` 中残留多个失效的虚拟适配器，或 Wintun 报错无法创建接口，应核实程序目录下的 `wintun.dll` 是否与系统架构（`x64` vs `ARM64`）严格一致，并排查是否残留旧版第三方代理驱动未卸载干净。

## Windows 环境下的 IPv6 绕行与 DNS 泄漏防控机制

很多 Windows 用户在开启 TUN 模式后依然遇到两类匪夷所思的现象：第一类是明明选好了分流规则，访问部分海外站点却依然遭遇连接重置或返回明显错误的解析 IP；第二类是网页和终端全都能正常联网，但 Windows 任务栏右下角网络图标却一直显示「无 Internet 访问」的地球符号，进而导致 Microsoft Store、OneDrive、Outlook 或部分系统更新罢工。这两类问题几乎全部根源于 Windows 独特的 DNS 并发解析策略、IPv6 双栈优先机制以及网络连通性状态指示器（NCSI）探测逻辑。

深入剖析前，必须先认识 Windows 8 以来默认启用的<strong>智能多宿主名称解析（SMHNR，Smart Multi-Homed Name Resolution）</strong>。当一台 Windows 电脑同时存在物理网卡（以太网/Wi-Fi）和虚拟网卡（Wintun）时，系统 DNS 客户端服务并不会严格只向默认路由所在的虚拟网卡发起查询，而是会向所有活动网络适配器配置的 DNS 服务器同时并发发送解析请求，并采纳最先返回的那条应答。由于国内运营商分配在物理网卡上的本地 DNS 服务器往返延迟通常只有几毫秒，远快于经过加密隧道或远程 DoH 查询的代理 DNS，这就导致大量明文 DNS 请求直接从物理网卡泄漏给运营商并被提前抢答，不仅暴露访问域名，还会返回被污染的虚假 IP 地址，使后续代理分流彻底失效。

另一个高频隐蔽漏洞是<strong>双栈环境下的 IPv6 绕行</strong>。如今绝大多数家庭宽带光猫与校园网都默认通过 SLAAC 或 DHCPv6 为 Windows 主机分配原生公网 IPv6 地址与运营商 IPv6 DNS。依据现代浏览器普遍实现的 Happy Eyeballs（RFC 8305）算法，当域名同时存在 A 记录和 AAAA 记录时，系统会优先尝试 IPv6 连接。如果你的代理客户端未在 TUN 配置中开启 IPv6 路由接管，或者所用机场节点仅支持 IPv4 出口而客户端未做 AAAA 记录合理过滤，流量就会沿着物理网卡的原生 IPv6 路由直接绕过代理客户端出网，表现为规则分流完全不生效或海外站点先卡顿十余秒再回退加载。

针对 Windows 平台，建立可靠的防泄漏与连通性基线需要同步做好四项核查：

1. <strong>启用 TUN 的 DNS 劫持与加密上游</strong>：在 Mihomo 或 sing-box 配置中确保 TUN 开启 `dns-hijack`（拦截发往任意地址 `53` 端口的 UDP/TCP DNS 报文），并将客户端内部 DNS 上游配置为 DoH（DNS-over-HTTPS）或 DoT（DNS-over-TLS）解析器，同时将分流策略与 `fake-ip` 模式对齐。在 `fake-ip` 模式下，本机应用发出的域名查询会瞬间拿到一个 `198.18.0.0/15` 网段的虚拟映射地址，真实域名解析被推迟到代理出口或对应规则匹配的 DNS 上游完成，从根源上切断了 SMHNR 抢答与本地 DNS 污染。
2. <strong>正确放行 Windows NCSI 探测域名</strong>：Windows 判断系统是否在线依赖向 `www.msftconnecttest.com`、`dns.msftncsi.com` 及 `ipv6.msftconnecttest.com` 发起的 DNS 与 HTTP 探测。如果 `fake-ip` 模式对这些域名返回了假 IP，或探测请求被代理规则误拦，Windows 就会误判本机断网并显示地球图标，进而触发微软系 UWP 应用拒绝联网。解决方式是在 `fake-ip-filter` 清单中显式加入 `+.msftconnecttest.com`、`+.msftncsi.com` 等系统连通性域名，确保它们获得真实解析地址。
3. <strong>理顺 IPv6 开关与节点能力匹配</strong>：如果所选代理客户端与机场节点均完整支持 IPv6 转发，可保持 TUN IPv6 路由与 DNS 统一接管；若机场节点本身不支持 IPv6 出口，且本地宽带 IPv6 持续引发海外连接绕行或超时，可在客户端 DNS 配置中合理控制 IPv6 解析开关，避免对代理域盲目返回不可达的 AAAA 记录，切勿盲目修改系统注册表破坏本地局域网 IPv6 协同。
4. <strong>用原生命令复核本地解析链路</strong>：排障时在 PowerShell 执行 `ipconfig /all` 观察 Wintun 虚拟网卡与物理网卡各自登记的 DNS 服务器地址，随后执行 `Resolve-DnsName example.com` 对比系统默认解析与指定代理 DNS 端口的返回结果；如果发现系统仍优先返回运营商 DNS 应答且 Wintun 跃点数高于物理网卡，应检查客户端是否开启了「自动配置路由（auto-route）」与「严格路由（strict-route）」。

## Windows 主流客户端深度选型决策矩阵（x64 与 ARM64）

Windows 是当前开源代理客户端迭代最活跃、路线分化也最清晰的平台。同样是连接机场订阅，不同软件在底层渲染框架、运行时体积、内核切换自由度、服务模式成熟度以及 ARM64 原生支持上差异极大。盲目跟风下载某一款「热门软件」，往往会在配置格式不匹配、.NET 依赖缺失或 ARM64 驱动报错上浪费大量时间。以下针对目前保持活跃维护的五类代表方案展开逐项对比：

| 客户端名称 | 技术栈与依赖 | 核心支持能力 | 服务模式 / TUN 成熟度 | x64 与 ARM64 适配现状 | 最适配人群与典型边界 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [Clash Verge Rev](/clients/clash-verge-rev/) | Rust + Tauri + 系统 WebView2 | 原生深度绑定 [Mihomo](/clients/mihomo/)（支持内核版本切换） | 成熟独立 Windows 服务，开机静默 TUN 体验稳定 | 官方同时提供原生 `x64` 与 `arm64` 安装包 | 主力使用 Clash / Mihomo YAML 订阅、看重策略组可视化、覆写脚本与低内存占用的大多数用户 |
| [v2rayN](/clients/v2rayn/) | .NET Desktop / Avalonia（区分常规包与 SelfContained 包） | 多内核调度：同时兼容 Xray-core、[sing-box](/clients/sing-box/) 与 Mihomo | 支持管理员提权 TUN（依赖内置 sing-box 实现虚拟网卡） | 提供 `x64` 与 `arm64` 压缩包（须核对自带内核架构） | 使用 Base64 URI 订阅、需要灵活切换 Xray / sing-box 内核、高频调优单节点或自建 VLESS Reality 节点的技术用户 |
| [FlClash](/clients/flclash/) | Flutter 跨平台原生渲染 | 内置 [Mihomo](/clients/mihomo/) 核心 | 支持虚拟网卡与系统代理，界面交互统一 | 提供 Windows 原生构建，核对对应架构发行包 | 同时拥有 Windows、macOS、Android 多端设备、希望桌面与移动端操作逻辑高度一致的轻量化读者 |
| [Clash Party](/clients/clash-party/) | Electron 桌面框架 | 深度面向 [Mihomo](/clients/mihomo/) 生态（前称 Mihomo Party） | 内置服务模式与可视化 TUN/覆写面板 | 提供安装版与便携版，需按官方 Releases 核对架构 | 习惯完整图形化配置编辑、偏好免手写 YAML 覆写规则且本机内存充裕的桌面用户 |
| [sing-box for Desktop](/clients/sing-box-desktop/) / CLI | 原生轻量框架或纯 Go 无界面命令行 | 纯原生 [sing-box](/clients/sing-box/) | 原生支持 TUN 与服务托管，配置严格遵循官方 Schema | 原生提供 `amd64` 与 `arm64` 二进制 | 已全面迁移至 sing-box JSON 订阅体系、追求零 GUI 冗余开销或偏好声明式配置管理的工程用户 |

在实际选型时，可以用三条清晰边界快速拍板，不必在多款同质软件之间反复横跳：

- <strong>先看机场主推订阅格式与协议栈</strong>：如果机场后台主力下发的是 Mihomo / Clash YAML 订阅，且依赖可视化测速与策略组切换，[Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/) 或 [Clash Party](/clients/clash-party/) 都能实现开箱即用；其中内存占用控制更严格、偏好精简界面且需要稳健服务模式的办公机更倾向 Clash Verge Rev，习惯纯图形按钮微调规则与覆写、不在意 Electron 内存开销的读者可选 Clash Party，追求手机和电脑同一套交互逻辑的则适合 FlClash。相反，如果你的机场主推通用节点 URI 链接，或者你需要同时管理机场订阅与自建 Xray / VLESS Reality / sing-box 节点，[v2rayN](/clients/v2rayn/) 的多核心调度能力是纯 Mihomo 客户端无法替代的。
- <strong>再看硬件平台是否为 Windows on ARM（骁龙 X 系列等）</strong>：在 ARM64 笔记本上选型，第一铁律是「前端界面、代理内核与 `wintun.dll` 三者必须全链路原生 ARM64」。虽然 Windows 11 的 Prism 转译层能勉强运行 x64 图形程序，但跨架构调用驱动和内核极易在 TUN 建卡、服务注册及高带宽加密转发时引发异常掉线或明显发热。ARM64 读者下载前务必逐一确认安装包文件名包含 `arm64` 标识，并在首次启用 TUN 前核查内核目录中的二进制架构，切忌把 x64 便携包直接拷到 ARM64 设备上沿用。
- <strong>最后评估长期维护成本与配置迁移</strong>：不要在同一台 Windows 电脑上同时让三四款客户端开启开机自启或注册服务模式。确定主力方案后，仅保留一款轻量工具（例如便携版 v2rayN）作为离线应急备选即可；在跨大版本更新前，先用 [版本差异工具](/tools/version-diff/) 检查是否存在破坏性配置变更，避免一次盲目升级导致全机工作流中断。

## 官方下载渠道与完整性核验

Windows 生态充斥着大量搜索引擎竞价推广的仿冒下载站与二次打包「绿色高速版」，此类安装包可能夹带劫持模块、窃取订阅链接甚至植入木马。务必坚持以下核验流程：

- <strong>唯一可信起点</strong>：直接访问各项目官方 GitHub Releases 页面（本站各 [客户端详情页](/clients/) 与 [版本查询库](/versions/) 均标注已核验的仓库源），不要通过网盘分享链接或第三方下载器获取安装文件。
- <strong>校验 SHA-256 哈希值</strong>：下载安装包后，在 PowerShell 中运行 `Get-FileHash .\安装包文件名 -Algorithm SHA256`，将输出字符串与官方 Release Notes 或 `checksums.txt` 中的哈希值逐位比对。
- <strong>核对数字签名与目录结构</strong>：完成基础安装后，再按 [客户端安装教程](/guides/install/) 验证内核版本与监听端口，随后前往 [订阅导入指南](/guides/import/) 核对格式匹配关系。如果升级后出现无法启动或服务异常，应先备份配置再参考 [回退指南](/guides/rollback/) 安全降级。
