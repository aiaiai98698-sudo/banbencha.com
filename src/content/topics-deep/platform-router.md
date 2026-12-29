## OpenWrt 固件世代、防火墙栈与包管理器分界

在路由器上部署透明代理与桌面客户端最大的区别，在于插件高度耦合于底层固件版本、防火墙后端、包管理器以及硬件存储上限。动手安装任何 LuCI 插件之前，请先通过 SSH 登录路由器执行 `cat /etc/openwrt_release && uname -m && free -m && df -h`，摸清四个关键维度：

1. <strong>固件主版本与防火墙后端（`fw3` vs `fw4`）</strong>：OpenWrt 21.02 及更早版本默认使用 `firewall3 (iptables)`；从 <strong>OpenWrt 22.03、23.05 到 24.10</strong> 起全面转向 <strong>`firewall4 (nftables)`</strong>。若将面向 `iptables` 的旧版插件或错误依赖包强行装入 `fw4` 系统，轻则透明代理流量不转发、DNS 劫持失效，重则导致防火墙规则冲突全屋断网。
2. <strong>包管理器世代变迁（`opkg` vs `apk`）</strong>：OpenWrt 23.05 及以下以及多数稳定版分支使用 `opkg` 安装 `.ipk` 包；而 OpenWrt 24.10 之后的快照（SNAPSHOT）及新一代主线已逐步迁移至 Alpine 的 <strong>`apk`</strong> 包管理器（`.apk` 扩展名）。下载官方发行包前必须先执行 `which opkg apk` 确认当前固件包格式，切勿混装。
3. <strong>内核模块（kmod）版本锁死</strong>：OpenWrt 官方软件源对 `kmod-*` 模块执行严格的内核哈希校验。使用第三方定制编译固件（如 ImmortalWrt 或社区精简固件）时，往往无法直接从官方上游源拉取 `kmod-tun`、`kmod-nft-tproxy` 或 `kmod-inet-diag`，必须确认固件本身已预装对应内核模块或使用同一编译批次的软件源。

## 硬件架构、Flash 与 RAM 硬性下限

很多家庭硬路由刷入 OpenWrt 后安装插件瞬间卡死或「空间不足（No space left on device）」，根源在于低估了现代代理内核（基于 Go 语言编译）的二进制体积与规则内存开销。

| 硬件架构与典型平台 | 典型剩余 Flash / RAM 要求 | 适用程度与瓶颈说明 |
| :--- | :--- | :--- |
| `x86_64`（软路由工控机、N100/J4125 等） | 建议剩余存储 ≥ 256MB，RAM ≥ 512MB | <strong>体验最从容</strong>；全量 GeoIP/GeoSite 规则、多核加密与大带宽转发均无明显压力 |
| `aarch64`（MT7981/MT7986、RK3568、树莓派等 64 位 ARM） | 建议剩余存储 ≥ 64MB（含内核），RAM ≥ 256MB | 现代高性价比硬路由与 ARM 软路由主流，可稳定运行 Mihomo 或 sing-box，但需控制巨型规则集内存 |
| `armv7`（早期双核 ARM 路由器） | 建议剩余存储 ≥ 32MB，RAM ≥ 256MB | 需精选轻量级插件与精简规则，开启 Fake-IP 或大规则集前须密切监控内存余量 |
| `mipsel` / `mips`（经典 16MB Flash / 64–128MB RAM 路由） | Flash 往往不足 16MB，RAM ≤ 128MB | <strong>强受限边缘环境</strong>；完整 Mihomo + 规则集极易撑爆 Flash 或触发 OOM 死机，通常需要外挂 Overlay 扩容或放弃本地重型内核 |

> <strong>容量判断经验值</strong>：单是一个未压缩的 Mihomo 或 sing-box 核心二进制往往就需要 15MB–30MB 存储空间，加上 `GeoIP.dat`、`GeoSite.dat`、LuCI 界面与运行期连接表内存，<strong>32MB 以下剩余 Flash 且 128MB 以下内存的设备极难直接承担全功能透明代理</strong>。

## 四大主流 OpenWrt 插件对比与依赖边界

在 OpenWrt 生态中，前端 LuCI 管理插件本身并不执行代理转发，它们的核心职责是生成配置、拉起底层内核并注入防火墙转发规则。目前最常见的四款插件分工明确：

| 插件名称 | 底层核心 | 典型防火墙适配 | 配置路线与核心特点 |
| :--- | :--- | :--- | :--- |
| [OpenClash](/clients/openclash/) | [Mihomo (Meta)](/clients/mihomo/) | `fw3` 与 `fw4` 均支持（按版本匹配依赖） | 生态最成熟，原生兼容 Clash / Mihomo YAML 订阅、策略组与精细覆写，但依赖包较多且对 Flash/RAM 要求相对偏高 |
| [Nikki（luci-app-nikki）](/clients/nikki/) | Mihomo | 原生面向现代 `fw4 (nftables)` | 架构轻量、代码紧贴现代 OpenWrt `fw4` 与 Mihomo 新特性，免去老旧 `iptables` 兼容包袱，适合较新固件 |
| [PassWall2](/clients/passwall2/) | Xray-core / sing-box / Hysteria 等多核心按需组合 | `fw3` 与 `fw4` 均支持 | 适合惯用通用节点订阅（Base64 URI）与自定义分流节点链的用户，不强绑定 Clash YAML 生态 |
| [HomeProxy](/clients/homeproxy/) | [sing-box](/clients/sing-box/) | 原生面向 `fw4 (nftables)` | 由 ImmortalWrt 生态推动，深度围绕 sing-box 规则集与现代透明代理模式构建，需关注 sing-box 跨版本配置变动 |

无论选择哪款插件，都必须先核对基础依赖清单（例如 `dnsmasq-full` 替代默认精简版 `dnsmasq`、`curl`、`ca-bundle`、`kmod-tun`、`kmod-nft-tproxy` 或对应 `iptables-mod-tproxy`），切忌忽略报错继续强行启动。

## 插件升级与底层内核分离更新原则

路由器排障中最高频的误解之一，是以为「在 LuCI 里把 OpenClash 升级到最新版，就等于代理内核已经支持 VLESS Reality 或 Hysteria 2」。事实恰恰相反：

1. <strong>插件外壳与代理内核彼此独立</strong>：例如 [OpenClash](/clients/openclash/) 更新通常只升级 Web 界面、脚本逻辑与配置生成器；实际位于 `/etc/openclash/core/` 目录下的 `clash_meta`（Mihomo）二进制文件需要按路由器 CPU 架构单独下载或更新。
2. <strong>核对架构与指令集变体</strong>：在 `x86_64` 上需区分 `amd64-compatible`（兼容旧 CPU）与 `amd64-v3`；在 `mipsel` 上必须严格区分 `softfloat`（软浮点）与 `hardfloat`（硬浮点），选错变体内核启动会直接报 `Illegal instruction`。
3. <strong>升级前先留离线恢复窗口</strong>：修改路由器防火墙或升级核心前，务必先在 LuCI 导出配置备份，并确认电脑能通过 LAN 口固定 IP 访问后台。若升级后局域网全部断网，可先停止代理插件释放 53 端口劫持，再按 [回退指南](/guides/rollback/) 恢复上一稳定版本内核。

## 主路由直管 vs 旁路由（单臂网关）部署边界

在家庭或小型工作室部署 OpenWrt 代理时，通常会面临「直接把 OpenWrt 当主路由拨号」还是「保留原厂光猫/硬路由做主路由，把软路由挂在局域网里做旁路由（透明网关）」的选择。两者在网络稳定性与排障风险上差异显著：

1. <strong>主路由模式（路径最干净）</strong>：OpenWrt 统一承担拨号、DHCP、DNS 与透明代理转发，数据包路径完全对称，不存在二次回流，配置 `fw4 (nftables)` 转发规则与 IPv6 管理最为直接。唯一前提是设备本身硬件可靠、散热稳定，且升级插件前留好备用管理方式。
2. <strong>旁路由模式（容错高但易踩网络对称坑）</strong>：主路由继续负责全屋基础拨号与 Wi-Fi，需要代理的设备（或通过 DHCP 统一指派）将默认网关与 DNS 指向旁路由 IP。优点是旁路由折腾崩了时，把终端网关切回主路由即可立刻恢复全屋基础联网；常见坑点在于<strong>非对称路由与 IPv6 绕行</strong>——如果主路由开启了 IPv6 RA 广播且未正确协调网关，终端可能会直接走主路由 IPv6 绕过旁路由的分流规则，或在关闭旁路由侧 SNAT / 动态伪装时触发 TCP 断流。
3. <strong>最小影响排障习惯</strong>：无论哪种拓扑，首次部署都建议先在单台测试机上手动指定网关验证 24 小时，确认国内直连延迟、本地 NAS 访问、视频会议 UDP 流量与 DNS 解析均无异常后，再切给全屋终端使用。

## OpenWrt 透明代理三大数据路径解析：Redirect、TProxy 与 Fake-IP TUN

在桌面端或手机端，代理软件只需要接管本机应用；但在 OpenWrt 路由器上，透明代理必须拦截并改写整个局域网所有终端经过路由器的转发流量。理解底层三条主流转发数据路径（`Redirect`、`TProxy` 与 `TUN`）以及 DNS 工作模式（`Fake-IP` 与 `Redir-Host`）的差异，是解决路由器「网页能开但游戏/UDP 不通」「CPU 飙满」「特定设备断流」等疑难杂症的根本前提。

1. <strong>Redirect 模式（NAT 端口重定向，仅支持 TCP）</strong>：防火墙利用 `DNAT / REDIRECT` 规则，将局域网发往外部的 TCP 数据包目标地址改写为路由器本地代理内核的监听端口，内核再通过系统查询连接跟踪表（`SO_ORIGINAL_DST`）还原真实目的地并代理转发。它的优点是依赖最精简、兼容几乎所有老旧固件与精简内核；致命短板是<strong>无法原生透明转发 UDP 流量</strong>。在现代网络环境中，QUIC（HTTP/3）、联机主机游戏、实时语音通话与部分加密 DNS 均大量运行在 UDP 上，纯 Redirect 模式往往会导致这类业务退化、丢包或直连失败，因此在现代 OpenWrt 固件中已逐步退居二线。
2. <strong>TProxy 模式（内核级透明代理 + 策略路由，原生 TCP/UDP 双栈）</strong>：TProxy（Transparent Proxy）依托 Linux 内核的 `IP_TRANSPARENT` 套接字特性与 `kmod-nft-tproxy`（旧固件为 `iptables-mod-tproxy`）模块，由防火墙给需要接管的 TCP 与 UDP 报文打上特定数据包标记（`fwmark`），随后通过策略路由表（`ip rule` / `ip route`）在不修改原始数据包 IP 头部的前提下将其直接投递至本机回环栈交由代理核心处理。因为免除了虚拟网卡二次封包与用户态协议栈模拟，TProxy 通常是高性能硬路由与软路由在 `fw4` 下兼顾<strong>高吞吐、低 CPU 占用与完整 UDP 代理能力</strong>的优选路径；不过它对内核模块完整度与防火墙标记冲突（例如与多拨负载均衡 `mwan3` 争抢 mark 位）要求更为严格。
3. <strong>Fake-IP TUN 模式（三层虚拟网卡全托管）</strong>：启用 TUN 模式后，[Mihomo](/clients/mihomo/) 或 [sing-box](/clients/sing-box/) 会借助 `kmod-tun` 在路由器内核创建一块三层虚拟网卡接口（如 `utun` 或 `tun0`），防火墙将目标流量直接路由进该虚拟接口，再由代理内核内置的协议栈（如 `system`、`gvisor` 或 `mixed`）完成 TCP/UDP 拆包与转发。TUN 模式的优势是配置直观、天然统一接管 TCP/UDP 与 ICMP，并且与 <strong>Fake-IP</strong> 配合最为顺滑：当路由器下属终端查询海外域名时，代理 DNS 立即返回一个 `198.18.0.0/15` 网段的虚拟地址，零延迟完成 DNS 响应，内核收到发往该假地址的报文后再按内部映射表还原原始域名执行规则分流，彻底消除了远程 DNS 解析等待与传统 Redir-Host 模式下因无法嗅探域名导致的分流误判。代价在于用户态与内核态之间存在额外数据包拷贝，在低主频 ARMv7 或 MIPS 路由器上高并发下载时 CPU 占用高于 TProxy；同时需要在 `fake-ip-filter` 中合理排除 NTP 对时服务器、游戏主机连通性检测域名、内网 NAS 域名以及部分校验真实公网 IP 的 STUN/P2P 业务，防止终端功能异常。

## fw3（iptables）迁移至 fw4（nftables）的常见暗坑与冲突排查

OpenWrt 22.03 及之后的 23.05、24.10 稳定版彻底用基于 `nftables` 的 `firewall4（fw4）` 取代了沿用十余年的 `firewall3（fw3 / iptables）`。这一底层换代带来了统一的 `inet` 协议族表结构与原生集合（nft sets）匹配性能，但在老用户升级固件或混用第三方插件教程时，却频繁触发四类极具迷惑性的暗坑：

- <strong>新旧防火墙规则栈混装导致钩子冲突</strong>：部分用户从旧版固件迁移习惯了安装 `iptables-zz-legacy` 或强行混装 `iptables-nft` 兼容层，结果同一台路由器上既存在 `fw4` 生成的原生 nftables 链，又残留着插件通过兼容翻译层写入的规则，两条链路在 `prerouting` 与 `output` 钩子上的优先级互相打架，表现为透明代理时通时断或局域网完全失联。在 `fw4` 固件上应优先选择原生拥抱 nftables 的插件（如 [Nikki](/clients/nikki/)、[HomeProxy](/clients/homeproxy/) 或正确开启 `nftables` 后端的现代版本 [OpenClash](/clients/openclash/) / [PassWall2](/clients/passwall2/)），切忌盲目补装全套旧版 `iptables` 包。
- <strong>硬件/软件流量卸载（Flow Offloading / HWNAT）绕过透明代理</strong>：许多 MT7981 / MT7986 等高性能硬路由用户喜欢在「网络 → 防火墙」中勾选「软件流量分载」或「硬件流量分载（Hardware Flow Offloading / MediaTek HWNAT）」以跑满千兆宽带。但在 Linux 内核中，Flow Offloading 的本质是在连接建立首包之后建立快速转发路径，直接绕过后续的 Netfilter 路由与 mangle / TProxy 钩子。开启硬件卸载后，常出现「代理连接刚握手成功就立刻卡死断流」「测速极慢但直连飞快」或透明分流规则彻底失效。排查路由器透明代理异常时，第一时间关闭软件/硬件流量卸载并重启防火墙对照验证，是效率最高的定位手段。
- <strong>`/etc/firewall.user` 失效与自定义规则迁移</strong>：旧版 `fw3` 惯用 `/etc/firewall.user` 注入自定义转发或放行脚本，而 `fw4` 默认不再执行该文件，而是通过 `/etc/nftables.d/*.nft` 模块化片段纳入规则集。如果升级固件后依赖旧脚本的端口放行或回流规则失效，需按 `nftables` 语法重写并放入对应目录。
- <strong>SSH 现场核验防火墙真实状态</strong>：不要只靠 LuCI 页面绿灯判断透明代理是否生效。通过 SSH 执行 `nft list tables` 与 `nft list ruleset | grep -iE 'tproxy|redirect|openclash|nikki|homeproxy|passwall'` 可直接观察代理插件是否成功注入了 `nft` 表与规则链；若列表为空，则立即结合 `logread -e firewall` 与内核日志确认是否缺失 `kmod-nft-tproxy`、`kmod-nft-socket` 或 `kmod-tun` 模块。

## DNS 回环、dnsmasq-full 与 53 端口劫持诊断流程

路由器透明代理排障中，超过半数的「全屋上不了网」「打开网页要等十秒才出画面」「路由器 CPU 突然飙到 100% 且后台卡死」并非节点本身不可用，而是本地 DNS 转发链条出现了端口争抢、循环递归或 IPv6 泄漏。OpenWrt 默认由 `dnsmasq` 监听局域网 `53` 端口承担 DHCP 与本地 DNS 缓存，当代理插件介入时，必须把数据包流向理成一条绝对无环的单向流水线。

最致命的故障模式是 <strong>DNS 递归回环（DNS Loop）</strong>：代理插件把 `dnsmasq` 的上游服务器指向了代理内核监听的 DNS 端口（例如 `127.0.0.1:7874` 或 `127.0.0.1:1053`），但用户导入或自行魔改的 Mihomo / sing-box 配置文件里，却又把内核用于解析机场节点域名的 `default-nameserver` 或国内分流 `nameserver` 留空、设为了系统默认 `/etc/resolv.conf` 或 `127.0.0.1:53`。一旦任何一个域名触发查询，报文就在 `dnsmasq` 与代理内核之间无限互踢，几秒钟内即可耗尽路由器的文件描述符与 CPU 算力。根治方式是确保代理内核的基础引导解析器（`default-nameserver` / bootstrap DNS）永远显式填写纯 IP 地址（例如运营商直连 DNS IP 或公共加密 DNS 对应的明确 IP），绝不指向路由器本机 `127.0.0.1` 或任何需要再经 `dnsmasq` 解析的域名。

其次需要核查三类高频伴生问题：

1. <strong>`dnsmasq` 与 `dnsmasq-full` 替换边界</strong>：OpenWrt 官方精简镜像预装的基础版 `dnsmasq` 不支持 `ipset` 与 `nftset` 域名分流写入，而 OpenClash、PassWall2 等插件往往强依赖 `dnsmasq-full`。在通过 `opkg` 或 `apk` 卸载 `dnsmasq` 并安装 `dnsmasq-full` 时，务必<strong>提前把 `dnsmasq-full` 软件包下载到路由器本地 `/tmp` 目录或一次性连贯执行替换</strong>；如果在未缓存安装包的情况下先卸载了 `dnsmasq` 导致路由器失去域名解析，再去在线拉取软件源就会陷入无法解析软件源域名的死锁困境。
2. <strong>DNS 重绑定保护（Rebind Protection）拦截</strong>：OpenWrt 默认开启 `dhcp.@dnsmasq[0].rebind_protection='1'`，用于拦截外部公网域名解析出私网保留地址。但在某些 Fake-IP 变体、局域网内网穿透或特定企业内网域名场景下，该保护机制可能直接丢弃合法返回结果，需要按实际需求将可信内网域加入 `rebind_domain` 白名单或由代理内核全权托管 DNS。
3. <strong>IPv6 DNS 泄漏绕过 53 端口劫持</strong>：OpenWrt 下的 `odhcpd` 会通过路由通告（RA / RDNSS）或 DHCPv6 向局域网终端广播 IPv6 DNS 服务器地址。如果代理插件仅劫持了 IPv4 的 `53` 端口，或者主路由/光猫仍在局域网广播运营商的原生 IPv6 DNS，手机和电脑便会直接通过 IPv6 明文绕开代理 DNS，导致规则分流失灵。排障时可通过 SSH 执行 `ss -tulpn | grep :53`（或 `netstat -tulpn | grep :53`）核实当前究竟是哪一个进程占用了 `53` 端口，再执行 `uci show dhcp` 检查 `noresolv`、`server` 与 IPv6 广播配置，最后在局域网电脑端用 `nslookup` 测试国内外典型域名，确认返回结果与预期分流规则严丝合缝。

## 旁路由 DHCP 网关陷阱与升级前安全闪存备份规范

在家庭网络中采用旁路由（单臂透明网关）模式时，许多看似诡异的断流问题其实来自 <strong>DHCP 指派方式与非对称路由状态机冲突</strong>。典型拓扑是主路由（如 `192.168.1.1`）负责光猫拨号与 Wi-Fi，旁路由（如 `192.168.1.2`）仅通过单根网线接入主路由 LAN 口。如果直接把主路由 DHCP 的默认网关和 DNS 指向旁路由，表面上全屋自动生效，却存在两大隐患：其一，一旦旁路由重启升级或死机，全屋终端会立刻断网，完全失去了旁路由原本追求的容错初衷；其二，终端发出的出站流量先经旁路由再转主路由出公网，但运营商回传的入站响应包到达主路由后，主路由看到目标 IP 就在同一 LAN 网段，往往会直接把回包交回终端而不再经过旁路由。这种「去程过旁路由、回程抄近道」的非对称路径，会触发旁路由防火墙丢弃无法匹配完整三次握手的 TCP 状态包（或强制要求在旁路由 LAN 口开启 IP 动态伪装 / SNAT 以拉齐双向路径，进而牺牲部分局域网真实源 IP 可见性）。因此，更稳妥的做法往往是保留主路由默认 DHCP 给普通访客和物联网设备直连，仅对需要代理的重点设备手动指定网关与 DNS，或在确需全屋接管时由旁路由统一接管 DHCP 并关闭主路由 DHCP 与冗余 IPv6 RA 广播，同时把主路由的原始网关参数记录在案以备一键切回。

无论采用主路由还是旁路由，路由器都是全家网络的咽喉节点，<strong>在升级 OpenClash、PassWall2、Nikki、HomeProxy 或底层内核之前，必须把离线闪存备份与恢复预案当作刚性前置动作</strong>：

1. <strong>升级前先查 `/overlay` 剩余闪存余量</strong>：执行 `df -h /overlay` 确认可写覆盖分区拥有足够安全冗余（建议至少留出新安装包与核心总大小两倍以上空间）。一旦在 JFFS2 闪存耗尽的边缘强行覆盖大体积核心或规则数据库，极易导致 `/overlay` 挂载变为只读，重启后配置全部丢失甚至需要重置固件。
2. <strong>生成可离线还原的配置归档</strong>：在 LuCI「系统 → 备份与升级」点击生成备份，或在 SSH 运行 `sysupgrade -b /tmp/openwrt-backup.tar.gz` 并通过 SCP 拉回个人电脑本地保存；同时执行 `opkg list-installed > /tmp/pkgs.txt`（使用新版 `apk` 固件则执行 `apk info`）记录当前稳定运行的全部软件包与内核版本清单。
3. <strong>本地留存已知稳定的离线安装包与内核文件</strong>：升级路由器代理插件最大的尴尬在于「新版本挂了之后全屋断网，导致连 GitHub 都打不开，无法再在线下载旧版回退」。提前把上一稳定版本的 `.ipk` / `.apk` 插件包以及对应架构的 Mihomo / sing-box 核心二进制留在个人电脑本地硬盘，并在升级前确认电脑有线连接路由器 LAN 口且知晓路由器固定管理 IP，即便新版本出现语法不兼容或启动崩盘，也能在三分钟内离线恢复全屋网络。

## 路由器共享场景的订阅与合规边界

使用软路由或硬路由作为家庭网关代理后，局域网内电视、游戏机、老旧平板与手机均无需单独安装客户端即可共享出口，这往往能有效规避老旧设备的兼容难题（参见 [旧系统说明](/platform/legacy/)）。但同时必须提前核实机场套餐条款：不同品牌对「在线 IP 数」「设备连接数」及「路由器共享」的判定口径差异极大，且家庭多终端并发极易触发部分套餐的速率或连接数限制，配置前请结合 [多设备使用边界](/platform/multi-device/) 与 [兼容查询工具](/tools/compatibility/) 逐项核对。
