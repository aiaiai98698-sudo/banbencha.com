## Linux 发行版软件包格式与架构对应关系

Linux 桌面与服务器环境高度碎片化，发行版包管理器、C 标准库（`glibc` vs `musl`）、桌面会话协议（X11 vs Wayland）以及架构命名均存在差异。选择客户端前，建议先在终端执行 `uname -m && cat /etc/os-release` 确认本机 CPU 架构与发行版家族：

- <strong>`x86_64` / `amd64`</strong>：标准 64 位 PC、工作站与绝大多数云服务器。
- <strong>`aarch64` / `arm64`</strong>：树莓派 4/5（64 位 OS）、Orange Pi、ARM 云主机及 Apple Silicon 虚拟机。
- <strong>`armv7l`</strong>：旧款 32 位 ARM 开发板，仅适合轻量级 CLI 内核，通常不再适合现代图形桌面客户端。

主流发行版对应的官方分发形态如下表所示：

| 发行版家族 | 推荐软件形态 | 代表客户端支持情况 | 维护与更新特点 |
| :--- | :--- | :--- | :--- |
| Debian / Ubuntu / Mint | `.deb` 官方发行包 | [Clash Verge Rev](/clients/clash-verge-rev/)、[v2rayN](/clients/v2rayn/)、[FlClash](/clients/flclash/)、[v2rayA](/clients/v2raya/) | 通过 `apt install ./包名.deb` 安装，可自动补齐动态库依赖 |
| Fedora / RHEL / openSUSE | `.rpm` 官方发行包 | Clash Verge Rev、FlClash、sing-box 官方源 | 使用 `dnf install ./包名.rpm`，需留意 SELinux 对服务执行路径的限制 |
| Arch Linux / Manjaro / EndeavourOS | AUR（`-bin` 或源码构建） | 覆盖绝大多数客户端与 [Mihomo](/clients/mihomo/) / [sing-box](/clients/sing-box/) 内核 | 更新极快，安装 AUR 包前必须人工审阅 `PKGBUILD` 源地址与校验值 |
| 跨发行版通用 | `AppImage` 或独立 CLI 二进制 | Clash Verge Rev、Clash Party、[sing-box](/clients/sing-box/) | 免安装即可运行；Ubuntu 22.04+ 需确保 `libfuse2` 可用，且系统服务集成不如原生包顺畅 |

对于无桌面环境的 Headless 服务器、开发机或 Docker 宿主机，通常无需强行部署重型 GUI，直接使用原生 [Mihomo](/clients/mihomo/)、[sing-box](/clients/sing-box/) 搭配 `systemd` 服务，或部署带 Web 管理界面的 [v2rayA](/clients/v2raya/) 是更简洁可控的方案。

## 环境变量代理、systemd 服务与 TUN 权限模型

Linux 生态没有像 Windows 或 macOS 那样强制统一的全局代理接管机制，不同程序读取代理设置的方式差异显著：

1. <strong>桌面环境代理与终端环境变量分离</strong>：在 GNOME 或 KDE 图形设置中打开系统代理后，浏览器通常会跟随生效，但终端内的 `curl`、`git`、`apt`、`pip`、`docker` 往往只认环境变量 `http_proxy`、`https_proxy`、`all_proxy`（以及对应大写变体）或各自独立配置文件。若不想逐个工具手写代理参数，就需要引入 TUN 虚拟网卡模式。
2. <strong>TUN 模式的最小权限原则（`CAP_NET_ADMIN`）</strong>：创建与配置 Linux TUN 设备（`/dev/net/tun`）并修改路由表需要内核网络管理权限。相比直接用 `root` 身份裸跑整个图形界面（风险过高且会污染用户目录权限），更推荐两种标准做法：
   - <strong>独立 systemd 系统服务</strong>：例如以专用服务运行内核或通过 Clash Verge Rev 的 Service Mode 托管内核进程，前端 GUI 保持普通用户权限运行。
   - <strong>精确授予文件能力（Capabilities）</strong>：对独立内核二进制文件执行 `sudo setcap cap_net_admin,cap_net_bind_service,cap_net_raw=+ep /usr/local/bin/mihomo`，使内核在不赋予完整 root 权限的前提下即可创建 TUN 网卡与绑定低端口。需注意每次升级覆盖内核二进制后，`setcap` 标记会丢失，必须重新赋予。
3. <strong>内核模块与 `nftables` / `iptables` 依赖</strong>：在极简容器或定制内核中，先执行 `ls -l /dev/net/tun` 确认 TUN 驱动已加载；若使用透明代理（TPROXY / REDIRECT）规则，还需核对当前发行版底层防火墙后端是 `nftables` 还是传统 `iptables`，避免规则写入失败或与 Docker / UFW / Firewalld 冲突。

## Wayland 桌面、托盘图标与依赖陷阱

在 Ubuntu 22.04/24.04、Fedora Workstation、Arch KDE Plasma 6 等默认启用 Wayland 的现代 Linux 桌面上，图形代理客户端常遇到四类界面层问题：

- <strong>系统托盘图标消失</strong>：原生 GNOME 桌面默认移除了传统 AppIndicator 托盘区，导致点击窗口关闭按钮后客户端缩小到后台却无法再次唤出。需安装 `gnome-shell-extension-appindicator` 扩展并启用，或在客户端设置中关闭「最小化到托盘」。
- <strong>WebKitGTK 渲染白屏与 NVIDIA 专有驱动冲突</strong>：基于 Tauri 的客户端（如 Clash Verge Rev）在 Linux 下依赖 `webkit2gtk`（4.1 或 4.0 版本）。使用 NVIDIA 闭源驱动搭配 Wayland 时，偶发窗口黑屏、闪烁或启动崩溃，可通过设置环境变量 `WEBKIT_DISABLE_DMABUF_RENDERER=1` 启动进行验证与缓解。
- <strong>AppImage 的沙盒与更新限制</strong>：部分 Electron / Tauri 打包的 AppImage 无法自动写入 `/etc/systemd/system/` 安装提权服务，开启 TUN 时往往不如原生 `.deb` / `.rpm` 稳定。如果长期在主力桌面使用，优先选择发行版原生格式包。
- <strong>Docker 与本地回环地址隔离</strong>：若希望容器内部访问宿主机代理端口，切勿仅绑定 `127.0.0.1`，应评估是否监听 Docker 桥接网卡地址并在防火墙中严格限制仅允许内网网段入站，避免把无鉴权代理端口直接暴露到公网接口。

## 无桌面服务器（Headless）与 systemd 生产托管规范

在云服务器、构建机、NAS 虚拟机或无图形界面的开发环境中，直接以 `systemd` 托管原生 [Mihomo](/clients/mihomo/) 或 [sing-box](/clients/sing-box/) 二进制往往比安装图形界面更轻量可靠。为了兼顾稳定性与最小权限安全，部署时建议遵循四项实操规范：

1. <strong>独立低权限运行账户 + 显式声明能力</strong>：在 `systemd` 单元文件中无需盲目以完整 `root` 运行内核，可通过 `DynamicUser` 或独立服务账户配合 `AmbientCapabilities=CAP_NET_ADMIN CAP_NET_BIND_SERVICE` 授予精确的网络管理能力，并配置 `Restart=on-failure` 与合理的重连退避间隔，防止网络抖动导致服务彻底退出。
2. <strong>外部控制 API 严禁裸露在公网接口</strong>：无论是 Mihomo 的 `external-controller` 还是 sing-box 的 Clash API 端口，务必显式绑定至 `127.0.0.1:9090` 并设置强随机密钥（`secret`），绝对不要在云服务器默认绑定 `0.0.0.0` 暴露在公网防火墙之外；如需远程管理面板，优先通过 SSH 本地端口转发（`ssh -L`）隧道访问。
3. <strong>配置变更前先做离线语法校验</strong>：线上服务器切忌直接修改配置并重启覆盖。使用 `mihomo -t -d /etc/mihomo` 或 `sing-box check -c /etc/sing-box/config.json` 完成语法与字段预检通过后再 `systemctl reload/restart`，可避免一次拼写错误导致远程代理服务停摆。
4. <strong>命令行快速验收回路</strong>：服务启动后，在终端通过 `ss -tulpn` 确认本地代理端口已处于监听状态，随后执行 `curl -I -x http://127.0.0.1:7897 https://www.cloudflare.com` 做一次定向连通探测，即可在不修改全局路由的前提下确认代理链路、TLS 证书与节点转发全部就绪。

## systemd-resolved 存根监听与 Linux 分流 DNS 防回环架构

在现代 Ubuntu、Debian、Fedora 与 Arch Linux（启用 `systemd-resolved` 的配置）上部署本地代理或 TUN 透明接管时，DNS 冲突是仅次于权限问题的第二大故障高发区。理解 Linux 下 `/etc/resolv.conf` 的符号链接机制与 `systemd-resolved` 存根监听器的协作边界，可以避免绝大多数「浏览器能打开 IP 却解析不了域名」或「系统域名解析瞬间卡死」的问题。

主流发行版默认会将 `/etc/resolv.conf` 软链接指向 `/run/systemd/resolve/stub-resolv.conf`，其中只写着一行 `nameserver 127.0.0.53`，由 `systemd-resolved` 在 `127.0.0.53:53` 提供本地存根解析并按网卡接口（例如 Wi-Fi、以太网、企业 VPN 接口）实施分接口 DNS（Split-DNS）。当你启动 [Mihomo](/clients/mihomo/) 或 [sing-box](/clients/sing-box/) 并希望核心托管全机 DNS 时，最常触发两类典型冲突：

1. <strong>53 端口绑定冲突</strong>：若代理配置文件直接把内置 DNS 监听器设为 `0.0.0.0:53` 或 `127.0.0.1:53`，在某些配置下会与 `systemd-resolved` 或本地 `dnsmasq` 争夺端口，启动日志直接抛出 `bind: address already in use`。更稳妥的做法并不是粗暴卸载或彻底停用 `systemd-resolved`（那可能顺带破坏 NetworkManager 对公司 VPN 私有域名的动态分接口解析），而是让代理核心的 DNS 模块监听在独立高位端口（例如 `127.0.0.1:1053`），再由 TUN 虚拟网卡的 `dns-hijack` 规则透明拦截发往外部与存根接口的 `53` 端口 DNS 请求。
2. <strong>引导解析回环（Bootstrap DNS Loop）</strong>：当代理核心开启 TUN 全局接管后，如果核心自身的引导解析器（`default-nameserver`）或基础直连 `nameserver` 未明确指定纯 IP 地址（例如写成了域名形式 DoH 而未配纯 IP 引导，或读取系统 `/etc/resolv.conf` 回指 `127.0.0.53`），就会形成「系统把查询发给 `127.0.0.53` → 进入 TUN 被代理核心截获 → 代理核心又去问 `127.0.0.53`」的死循环。日常排障时，先在终端运行 `resolvectl status` 核查每个物理与虚拟网卡当前绑定的 DNS 服务器与搜索域，并确认代理核心的基础引导 DNS 全部采用明确的加密上游或直连 IP，即可彻底斩断解析回环。

## 策略路由（ip rule）与 NetworkManager、WireGuard、Tailscale 共存排查

与桌面端高度封装的图形网络配置不同，Linux 将内核完整的策略路由表直接敞开给系统管理员。无论是 Mihomo 的 `auto-route` 还是 sing-box 的 `auto_route`，开启 TUN 后都会在 Linux 内核里通过 `ip rule` 插入高优先级策略路由规则，将本机出站流量导向自定义路由表并送入 TUN 网卡，同时借助 `fwmark`（数据包防火墙标记）让代理核心自己发往远端节点的加密流量绕开 TUN、直接走物理网卡默认网关出网，防止产生流量回环。

在多网络栈叠加的 Linux 开发机或服务器上，这套精密的策略路由容易与三个常见组件发生摩擦：

- <strong>NetworkManager 动态刷新路由</strong>：笔记本从休眠唤醒、切换 Wi-Fi 热点或 DHCP 租约刷新时，NetworkManager 可能重新下发默认路由或修改路由跃点数（Metric），偶发导致先前写入的路由优先级错位。排障时在终端执行 `ip rule show` 与 `ip route show table all`，可以一目了然地核对代理核心注入的自定义表是否依然处于有效优先级，以及物理网卡默认网关是否完好。
- <strong>严格反向路径过滤（`rp_filter`）静默丢包</strong>：Fedora、RHEL、CentOS Stream 及部分安全加固发行版在开启 `firewalld` 或高安全内核参数时，默认启用严格的反向路径校验（`net.ipv4.conf.all.rp_filter=1` 或 `nftables` 中的 `fib saddr . iif oif` 校验）。在启用策略路由、TUN 或 TProxy 透明代理后，内核会因数据包入站接口与默认主路由表推算出的回程出口不一致，直接静默丢弃响应包，表现为「节点握手正常但所有业务请求全部超时」。通过 `sysctl net.ipv4.conf.all.rp_filter` 与防火墙日志核查是否触发反向路径拦截，并在确认属于该根因后按需调整为宽松模式（`rp_filter=2`）或为对应 `fwmark` 放行，往往能立竿见影地化解疑难断流。
- <strong>与 WireGuard（`wg-quick`）和 Tailscale 共存</strong>：`wg-quick` 与 Tailscale 在 Linux 上同样重度依赖 `ip rule` 策略路由与独立 `fwmark`（例如 Tailscale 常使用 `52` 号路由表管理 `100.64.0.0/10` 组网流量）。如果两者与代理 TUN 混用，必须在代理核心的 `route-exclude-address` 中明确排除 `100.64.0.0/10`、WireGuard 对端内网段以及物理局域网私网段，并留意核对两者的 `fwmark` 标记位是否存在重叠，避免互相覆盖对方的绕行标记。

## Flatpak、Snap 沙盒隔离与 glibc / musl 发行版运行库边界

现代 Linux 桌面与容器生态的另外两类隐蔽兼容边界，分别来自应用打包沙盒机制与底层 C 标准库差异，选错安装形态很容易陷入「终端里通、桌面应用里不通」或「二进制存在却报文件不存在」的困惑：

1. <strong>Flatpak 与 Snap 沙盒应用的代理穿透边界</strong>：在 Ubuntu、Fedora Silverblue 等发行版中，许多用户通过 Flatpak 或 Snap 安装浏览器、聊天软件或编辑器。受沙盒命名空间与文件系统隔离约束，部分沙盒应用不会继承用户 Shell 配置文件（如 `.bashrc` / `.zshrc`）里的 `http_proxy` 环境变量，也无法直接读取宿主机的特定本地配置目录，仅能通过 `xdg-desktop-portal` 间接获取桌面环境系统代理设置。对于深度依赖 Flatpak / Snap 生态的桌面用户，直接启用服务模式 TUN 虚拟网卡从网络层统一接管，往往比逐个应用排查环境变量与沙盒权限来得彻底省心。
2. <strong>`glibc` 与 `musl` 动态库断层及不可变发行版适配</strong>：绝大多数常见桌面发行版（Ubuntu、Debian、Fedora、Arch）使用 GNU `glibc`，而 Alpine Linux、部分极简 Docker 容器镜像以及 OpenWrt 衍生环境采用轻量级 `musl` 标准库。若把面向 `glibc` 动态链接编译的客户端或依赖 `CGO` 的内核二进制直接拷入 `musl` 容器运行，系统往往会抛出令人费解的 `No such file or directory`（实际是找不到动态链接器 `/lib64/ld-linux-x86-64.so.2`）。在轻量容器或异构服务器上，务必优先下载官方纯静态编译（`CGO_ENABLED=0`）的 [Mihomo](/clients/mihomo/) 或 [sing-box](/clients/sing-box/) 原生发行版；而在 NixOS、Fedora Silverblue 或 SteamOS 等不可变根文件系统（Immutable OS）发行版中，则应顺应系统声明式或分层包管理机制（例如 NixOS 原生声明 `services.sing-box` / `services.mihomo`，或使用 `rpm-ostree` / 容器化部署），避免手工暴力写入 `/usr` 目录导致系统更新后配置被清空。

## 安装验收、配置隔离与故障延伸

在 Linux 终端执行部署与排障有一个天然优势：日志完全透明。使用 `systemd` 托管内核时，通过 `journalctl -u mihomo -f` 或 `journalctl -u sing-box -f` 可实时观察配置语法报错、DNS 监听端口冲突（常见于与 `systemd-resolved` 争夺 53 端口）以及权限拒绝提示。

上线前建议核对三件事：
1. 在 `/etc/systemd/resolved.conf` 或客户端 DNS 配置中确认不会与本机 `127.0.0.53:53` 形成回环死锁。
2. 核对软件版本与内核对应关系，避免旧版配置文件直接喂给新版 [sing-box](/clients/sing-box/) 触发废弃字段报错（可先查阅 [内核关系指南](/kernels/) 与 [版本对比工具](/tools/version-diff/)）。
3. 核验下载包 SHA-256 哈希，遵守 [安全安装规范](/guides/install/)，遇到订阅解析或全节点超时可按 [订阅失败排查](/fix/subscription/) 与 [节点超时排查](/fix/timeout/) 分支定位。
