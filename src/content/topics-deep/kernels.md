## 为什么必须先读懂五层架构，再谈客户端兼容？

在代理软件排障中，超过半数的沟通错位都源于把完全不同层级的名词混为一谈——例如把「Clash」既当成图形界面，又当成内核，又当成订阅格式；或者以为「把桌面软件升级到最新版本，就一定能连上 VLESS Reality 与 Hysteria 2 节点」。要真正看懂版本兼容性，必须先建立一套清晰的<strong>五层架构模型</strong>：

1. <strong>第一层：操作系统网络栈（OS Layer）</strong>：决定代理如何接管本机流量，包括系统 HTTP/SOCKS 代理注册、虚拟网卡驱动（Windows Wintun、macOS `utun` / Network Extension、Android `VpnService`、Linux `/dev/net/tun`）与防火墙转发引擎（如 OpenWrt `fw4 / nftables`）。
2. <strong>第二层：图形客户端 / 管理外壳（GUI Client / Plugin Layer）</strong>：负责界面交互、托盘开关、订阅定时拉取、配置覆写（Merge / Script）、系统代理切换与进程托管。代表如 [Clash Verge Rev](/clients/clash-verge-rev/)、[v2rayN](/clients/v2rayn/)、[FlClash](/clients/flclash/)、[OpenClash](/clients/openclash/)。它们通常不直接自己编写加密握手逻辑。
3. <strong>第三层：代理内核（Proxy Kernel Layer）</strong>：真正负责读取配置、匹配路由规则、处理 DNS（Fake-IP / Redir-Host）以及执行加密协议握手的底层引擎。主流内核包括 <strong>Mihomo</strong>、<strong>sing-box</strong>、<strong>Xray-core</strong> 以及已停止维护的 <strong>Clash Legacy</strong>。
4. <strong>第四层：订阅与配置格式（Subscription Format Layer）</strong>：定义节点参数与分流规则的文本载体，如 Mihomo YAML、传统 Clash YAML、sing-box JSON、V2Ray Base64 URI、Surge `.conf`。
5. <strong>第五层：代理传输协议（Protocol Layer）</strong>：节点服务器与本地内核之间的网络通信规范，如 Shadowsocks（含 2022）、Trojan、VMess、VLESS（含 Reality / XTLS-Vision）、Hysteria 2、TUIC v5、AnyTLS。

> <strong>核心因果律</strong>：某个节点能不能连上，首先取决于<strong>代理内核版本</strong>是否实现了该协议，其次取决于<strong>订阅格式</strong>是否把节点参数准确写进内核配置，最后才看<strong>图形客户端</strong>有没有正确启动该内核并把系统流量引进去。

## 本页与 /clients/mihomo/、/clients/sing-box/ 的父子内容分工

为了避免知识重复并方便精准查询，本站对内核内容采用明确的<strong>「总览父页 + 独立内核子页」</strong>结构：

- <strong>本页（内核关系总览，父页）</strong>：聚焦跨内核架构全景、五层解耦原理、四大内核横向对比、客户端与内核的映射关系，以及多内核混用时的常见兼容性断点。
- <strong>[Mihomo 内核专页](/clients/mihomo/)（子页）</strong>：专注 MetaCubeX/mihomo 单一内核的官方发布源、版本演进记录、Mihomo YAML 专属特性、与传统 Clash 语法差异及调用它的客户端清单。
- <strong>[sing-box 内核专页](/clients/sing-box/)（子页）</strong>：专注 SagerNet/sing-box 单一内核的模块化 JSON 结构、跨次版本（如 `1.9 → 1.10 → 1.11`）废弃字段迁移规则及对应多端客户端说明。

当你需要判断「该选哪条技术路线」或「为什么换了界面却连不上同一条节点」时看本页；当你需要核查某一特定内核的详细版本参数与官方仓库时，请直接进入对应子页或 [版本查询库](/versions/)。

## 四大代理内核能力与维护状态横向对照

| 内核名称 | 当前维护状态 | 核心原生配置格式 | 典型协议覆盖范围 | 常见调用外壳（GUI / 插件） |
| :--- | :--- | :--- | :--- | :--- |
| <strong>[Mihomo（原 Clash.Meta）](/clients/mihomo/)</strong> | 活跃维护（文档基准 `v1.19.2`） | Mihomo YAML / 兼容传统 Clash YAML | SS/SS2022、Trojan、VMess、VLESS Reality、Hysteria 2、TUIC v5、AnyTLS | Clash Verge Rev、FlClash、Clash Party、Clash Mi、CMFA、OpenClash、Nikki |
| <strong>[sing-box 内核](/clients/sing-box/)</strong> | 活跃维护（文档基准 `v1.11.4`） | 严格强类型 sing-box JSON | SS/SS2022、Trojan、VMess、VLESS Reality、Hysteria 2、TUIC v5、AnyTLS | SFA、SFI、SFM、v2rayN、Hiddify、Karing、HomeProxy |
| <strong>Xray-core</strong> | 活跃维护（文档基准 `v25.1.30`） | Xray JSON（常由 GUI 从 Base64 URI 生成） | VLESS（XTLS-Vision / Reality 主力）、VMess、Trojan、Shadowsocks | v2rayN、v2rayNG、Hiddify、PassWall2 |
| <strong>Clash 原版 / Premium</strong> | <strong>已停止维护（Archived）</strong> | 传统 Clash YAML | 仅 Shadowsocks、Trojan、VMess 等传统协议 | 已停更的历史 Clash for Windows / 原版 CFA（不建议继续作为主力） |

## 从传统加密到现代抗探测：代理协议与内核能力的代际演进

理解内核为什么会分化出多套生态，最直接的方法是沿着代理协议的技术演进主线观察底层引擎到底多了哪些能力模块。过去十年间，传输协议围绕抗主动探测、降低冗余加解密开销与应对弱网丢包三个方向完成了多轮迭代，而每一次协议跨越都在代理内核层面划出了清晰的版本分水岭：

1. <strong>Shadowsocks AEAD 与 Shadowsocks 2022 的安全升级</strong>：早期的流式加密套件因缺乏完整性校验与重放防护已被主流内核逐步弃用，随后全面过渡至带认证的 AEAD 算法（如 `aes-256-gcm`、`chacha20-ietf-poly1305`）。现代规范进一步推出 <strong>Shadowsocks 2022</strong>（典型加密套件如 `2022-blake3-aes-128-gcm`、`2022-blake3-aes-256-gcm`、`2022-blake3-chacha20-poly1305`），引入基于 BLAKE3 的会话密钥派生、严格校验长度的 Base64 预共享密钥（PSK）、固定格式请求头时间戳与抗重放过滤。已归档的原版 Clash 内核完全无法识别 `2022-blake3-*` 算法字符串，而现代 Mihomo、sing-box 与 Xray-core 均已原生内置对应实现。
2. <strong>VMess 与 Trojan 的设计思路分叉</strong>：VMess 在早期通过内置指令集和动态时间戳鉴权建立加密隧道（现代服务端已普遍要求关闭 `AlterId` 并启用 AEAD 头部加密），优势在于可灵活搭配 WebSocket、gRPC、HTTPUpgrade 等传输层封装，但若外层叠加 TLS 容易产生协议层与传输层的双重加密开销，且两端 UTC 系统时间偏差超过容忍窗口时会直接握手失败。Trojan 则选择极简路线，将流量直接封装在标准 TLS 1.3 连接内，通过在首包头部携带密码哈希值完成鉴权，未通过校验的连接会直接回落至真实网页服务器，从而在外部观测中与常规 HTTPS 服务保持高度一致。
3. <strong>VLESS、XTLS-Vision 与 REALITY 的抗特征协同</strong>：VLESS 彻底取消协议层本身的重复加解密，将传输安全完全交由外层 TLS 承担，显著降低客户端与路由器 CPU 负载。为了消除「代理内层 TLS 嵌套在外层 TLS 中」产生的数据包长度与握手时序特征，Xray-core 提出了 <strong>XTLS-Vision</strong>（配置中的 `flow: xtls-rprx-vision`），通过首包随机填充与内层 TLS 握手识别优化流量形态。随后的 <strong>REALITY</strong> 机制更进一步摆脱了服务端自备域名与申请公开证书的门槛：握手阶段服务端可实时借用真实合规站点的 TLS 证书链，同时依托 X25519 公钥（`publicKey`）与短标识（`shortId`）在扩展字段内完成隐蔽身份校验，并要求客户端侧配合 uTLS 模拟 Chrome、Firefox 或 Safari 等主流浏览器的 ClientHello 指纹。由于 Xray-core 是该体系的原始参考实现，新参数与分片（Fragment）策略通常在 Xray-core 最早落地，随后再同步至 Mihomo 与 sing-box，这也是跨内核迁移 VLESS 订阅时最容易暴露细微字段差异的环节。
4. <strong>Hysteria 2 与 TUIC v5：基于 UDP / QUIC 的传输与拥塞控制革新</strong>：当跨境链路存在较高丢包率或突发抖动时，传统基于 TCP 的协议容易因队头阻塞和保守拥塞窗口回退而大幅降速。Hysteria 2 与 TUIC v5 均建立在 UDP 之上的 QUIC 协议栈，具备连接迁移、独立多路流复用与低握手往返开销等特性。其中 <strong>Hysteria 2</strong> 主打可配置的 Brutal 拥塞控制（需要客户端或订阅声明预期上下行带宽上限，内核按目标速率发包并在必要时支持回退标准算法），同时提供 Salamander 混淆层以隐藏 QUIC 协议包头特征；<strong>TUIC v5</strong> 则保持对原生 QUIC 协议栈的高度贴合，支持独立指定 `congestion_control`（如 `bbr`、`cubic`、`new_reno`）以及 `udp_relay_mode`（`native` 原生转发或 `quic` 流封装转发）。由于 Xray-core 的架构重心仍在 TCP/VLESS 传输线，Hysteria 2 与 TUIC v5 在桌面与移动端多由 Mihomo 或 sing-box 直接承载。
5. <strong>AnyTLS 等新一代抗识别传输协议</strong>：随着中间链路检测手段演进，社区陆续出现 AnyTLS 等针对长连接空闲特征与记录层填充策略做轻量优化的新协议。这类协议的共性是高度依赖内核近期迭代周期——例如 Mihomo 需要较新次版本（如 `v1.19.x` 演进分支），sing-box 也要求匹配收录对应出站类型的发行版；任何滞后一年以上的旧核心在遇到这类节点时，都会直接报未知协议错误或将其静默丢弃。

## 为什么「同界面换内核」或「只升 GUI 不升内核」会触发兼容断裂？

理解内核独立性后，许多令人费解的故障便迎刃而解：

1. <strong>图形界面与内核版本号并不绑定</strong>：例如 [v2rayN](/clients/v2rayn/) 支持在同一套界面中为不同节点指定 Xray-core 或 sing-box 核心；[OpenClash](/clients/openclash/) 的插件版本号与 `/etc/openclash/core/` 中的 Mihomo 内核版本号完全分开维护；即便是内置内核的 [Clash Verge Rev](/clients/clash-verge-rev/)，用户也可以在设置中切换稳定版内核与 Alpha 预览版内核。只看 GUI 版本号而不核查实际运行中的内核版本号，极易误判支持能力（具体查看方法见 [客户端与内核版本识别指南](/articles/identify-client-version/)）。
2. <strong>协议参数方言差异</strong>：虽然 Mihomo、sing-box 与 Xray-core 都宣称支持 VLESS Reality，但三者在配置文件中的字段命名、uTLS 指纹默认值、分片（Fragment）参数以及对非标准 URI 的宽容度并不完全一致。机场若只按某一家内核的参数规范输出订阅，换用另一家内核时可能出现单协议握手失败。
3. <strong>强类型配置的跨版本破坏性变更</strong>：以 [sing-box](/clients/sing-box/) 为例，官方在不同次版本之间会严格按周期弃用并移除旧版 JSON 字段（如 DNS 策略、入站嗅探与旧式路由规则写法）。如果底层内核已升级到 `1.11.x`，而机场下发的依然是面向 `1.9.x` 的 JSON 模板，内核启动时会直接拒绝加载配置。因此每次大版本升级前，建议先查阅 [升级记录档案](/changelog/) 并用 [版本差异工具](/tools/version-diff/) 核对破坏性改动。

## 协议特性与 DNS 接管机制在各内核间的细微差异

除了「支不支持某个协议」这一粗颗粒度问题，不同内核在传输参数细节、DNS 映射模型和规则集格式上的实现差异，也会直接决定同一份机场订阅能否在不同软件间无缝迁移：

| 技术细节 | Mihomo 生态特点 | sing-box 生态特点 | Xray-core 生态特点 |
| :--- | :--- | :--- | :--- |
| <strong>VLESS Reality 与 Vision</strong> | 较新版本完整支持，YAML 中通过 `flow`、`reality-opts` 与 `client-fingerprint` 配置 | 原生模块化配置，字段嵌套严格区分 `tls.reality` 与 `tls.utls` | 协议发源参考实现，对 XTLS-Vision、分片（Fragment）与最新传输迭代跟进最早 |
| <strong>Hysteria 2 与 TUIC v5</strong> | 需 Mihomo 对应版本支持，传统 Clash 原版内核完全无法识别 | 原生高性能实现，参数结构简洁且与 QUIC 拥塞控制紧密整合 | <strong>非原生主打协议</strong>；v2rayN 等工具通常在遇到 HY2/TUIC 时自动调度 sing-box 或外置核心接管 |
| <strong>Shadowsocks 2022 与 AnyTLS</strong> | 较新 Mihomo 版本（如 `v1.19.x`）持续完善支持 | 按版本逐步纳入现代规范，须对照对应版本文档核实字段名 | 支持传统 SS 与 SS2022，但对部分第三方新协议需结合具体核心版本核查 |
| <strong>DNS 与分流模型</strong> | 广泛采用 `fake-ip` / `redir-host` + 域名嗅探（Sniffer）与 `rule-providers` | 强类型 `dns.rules` 与 `route.rule_set`（`.srs` 二进制规则集），内存占用更克制 | 侧重出站/路由 JSON 规则，日常多借助图形前端封装 GeoSite / GeoIP 分流 |

理解这张表后就能明白：为什么在 [v2rayN](/clients/v2rayn/) 里同时配置了 Xray-core 和 sing-box 两个核心之后，不同协议节点才能各走各的适配引擎；也能明白为什么不能把面向 Mihomo 的 `.yaml` 规则集原样照搬到只认 `.srs` 与 JSON 结构的 sing-box 中。

## Mihomo 与 sing-box 内部 DNS 架构深潜：Fake-IP、Redir-Host、上游引导与嗅探

在开启系统代理或 TUN 虚拟网卡后，很多表面看起来像是「节点连不上」或「国内网站变慢」的问题，真正的病灶其实藏在代理内核内置的 DNS 模块中。Mihomo 与 sing-box 虽然配置语法不同，但都围绕三大核心环节构建 DNS 管线：

### 1. Fake-IP 与 Redir-Host 两种域名映射模式的分工

在传统的 <strong>Redir-Host</strong> 模式下，当本机应用发起域名访问时，内核必须先将 DNS 请求发往上游服务器，等待拿到真实的公网 IP 返回给应用后，再根据域名和返回 IP 执行分流。这种模式的好处是本机应用拿到的始终是真实目标 IP，极少破坏依赖真实 IP 交互的局域网服务、游戏联机或特殊客户端；但缺点在于每次首次访问都要多等一轮本地 DNS 往返，一旦本地直连解析被污染且未配合精确的境外回退过滤机制，就容易误判归属地甚至触发直连失败。

<strong>Fake-IP</strong> 模式则换了一套截然不同的工作流：当本地应用向内核内置 DNS 查询域名时，内核不会等待外部网络响应，而是立刻从保留地址段（通常为 `198.18.0.0/15` 或 sing-box 中配置的私有 `inet4_range`）分配一个虚拟 IP 并在内存中建立「虚拟 IP → 原始域名」的双向映射表。应用随即向该虚拟 IP 发起连接，内核在 TUN 入口拦截后立刻反查出原始域名，若命中代理规则便直接把域名原封不动交给远端节点去解析——从根源上杜绝本地 DNS 泄露与污染，并显著压缩冷启动首包时延。但 Fake-IP 也有明确边界：凡是需要真实局域网 IP、STUN 打洞、NTP 校时、运营商认证页或内网私有域名的流量，都必须被写入排除列表（Mihomo 中的 `fake-ip-filter`，sing-box 中通过 `dns.rules` 将特定域名显式路由至真实上游而非 `fakeip` 服务器），否则会出现内网打印机失联、Wi-Fi 登录门户打不开或部分即时通讯语音连接失败。

### 2. DoH / DoQ 上游解析与引导解析器（Bootstrap）防死锁

为了避免运营商对传统明文 UDP 53 端口解析进行篡改，现代配置普遍把上游 DNS 设为基于 HTTPS 的 <strong>DoH</strong> 或基于 QUIC 的 <strong>DoQ</strong>（如 `https://...` 或 `quic://...`）。这里隐藏着一个高频配置死锁：如果你把上游写成了域名形式，内核在启动时必须先知道这个加密 DNS 域名对应的 IP 地址，才能建立第一次 TLS/QUIC 握手；如果配置文件里没有提供纯 IP 形式的引导解析器，就会陷入「为了解析域名需要先连上该域名自己」的鸡生蛋僵局。

因此，Mihomo 专门划分了 `default-nameserver`（仅允许填纯 IP DNS，专责解析加密上游域名）、`proxy-server-nameserver`（专责直连解析代理节点服务器自身的域名，防止出现「用代理节点去解析代理节点自己」的死循环）以及面向日常流量的 `nameserver` / `fallback` 分流池。而在 sing-box 中，这套隔离更加显式：你需要在 `dns.servers` 中为域名形态的加密上游显式绑定 `address_resolver`（或在较新版本中通过独立的直连纯 IP `server` 与 `detour` 规则配合），并确保代理出站解析服务器域名时固定指向直连解析标签。一旦跨版本迁移时漏掉这一层绑定，整个代理内核就会在启动后表现为全线 `DNS lookup failed` 或无限卡顿。

### 3. 域名嗅探（Sniffer）如何补齐纯 IP 流量的分流盲区

即便 DNS 配置天衣无缝，现实中依然存在大量不经过内核 DNS 的连接：例如浏览器开启了自带 DoH、手机应用缓存了旧的 IP 地址、或者某些软件直接把服务器 IP 写死在程序里。遇到这类纯 IP 流量时，仅靠传统域名规则将彻底失灵。

Mihomo 的 `sniffer` 模块与 sing-box 的嗅探能力（旧版位于入站字段 `sniff`，新版演进为独立路由动作 `action: sniff`）正是为了补齐这块盲区：当流量抵达内核时，引擎会检查首包载荷，从 TLS 握手的 ClientHello 中提取 SNI、从明文 HTTP 中提取 Host 头、或从 QUIC Initial 报文中还原目标域名，随后将识别出的真实域名重新送入规则引擎做分流决策。同时，两款内核都提供跳过嗅探的白名单与目标地址覆写开关（如 Mihomo 的 `override-destination` 与 `skip-domain`）：对于需要严格保持原始目标 IP 的点对点协议或特殊加密通道，合理将其加入跳过列表可以避免误改连接目标导致握手中断。

## 规则集架构演进：为什么 MRS 与 SRS 二进制规则正在取代单体 GeoSite

早期代理内核普遍依赖单体 `GeoSite.dat` 与 `GeoIP.dat` 数据库来完成国内外分流和流媒体识别。然而随着域名条目与 IP 段不断膨胀，单体数据库逐渐暴露出三项结构性短板：第一，整份数据库动辄十余兆字节，即便用户配置里只用到了其中两三个分类，内核启动时也必须把整份大文件读入内存做全量解析，在 iOS Network Extension（系统严格限制单扩展进程内存上限）以及 64MB/128MB 内存的入门级 OpenWrt 路由器上极易触发内存溢出（OOM）闪退；第二，所有规则打包在同一文件里，想要单独更新某一个应用或直连列表就必须重新下载整库；第三，纯文本 YAML 规则列表（`rule-providers` 早期文本模式）在包含数万条域名时，文本反序列化耗时与内存占用同样居高不下。

为了彻底突破内存与加载速度瓶颈，两大活跃生态分别推出了专属的<strong>预编译二进制规则集</strong>：Mihomo 推出 <strong>MRS（`.mrs`，Mihomo Rule Set）</strong>，sing-box 推出 <strong>SRS（`.srs`，sing-box Rule Set）</strong>。两者的共同设计思路是将原本庞大的域名与 CIDR 列表在发布前离线编译为高度压缩的前缀树与紧凑区间数据结构，客户端只需按需拉取配置中实际引用的细分规则集（例如单独订阅直连域名集、直连 IP 集、特定流媒体集），加载时无需进行繁重的正则编译或文本解析，既能把启动解析耗时压到毫秒级，也能大幅削减常驻内存占用。

在跨生态迁移时必须注意两条工程边界：首先，`.mrs` 与 `.srs` 的底层二进制编码格式完全独立、<strong>绝对不能互相混用</strong>，也不能直接拿去喂给不支持二进制规则集的旧版内核；其次，由于远程规则集需要在运行期定时拉取更新，在 Mihomo 的 `rule-providers` 或 sing-box 的 `route.rule_set` 中务必核对好远程规则集下载走直连还是走代理（例如 sing-box 的 `download_detour`）以及本地缓存保留机制，避免设备在刚开机尚未建立外网代理链路时，因远程规则集拉取超时而阻塞整套路由表初始化。

## 多内核壳软件的隐蔽排障陷阱：核心热切换、静默拒载与权限错位

现代用户日常接触最多的往往是集成了多套内核或支持手动换核的「壳软件」，例如 [v2rayN](/clients/v2rayn/)、[Clash Nyanpasu](/clients/clash-nyanpasu/)、[Clash Verge Rev](/clients/clash-verge-rev/)、历史 NekoBox 等。这类多内核管理器虽然大幅降低了切协议的门槛，但也引入了四类极具迷惑性的隐蔽故障：

1. <strong>同界面按协议调度不同内核导致分流行为分裂</strong>：在 v2rayN 等多核心外壳中，用户可以在「核心类型设置」里把 VLESS / VMess 节点绑定给 Xray-core，而把 Hysteria 2 / TUIC 节点绑定给 sing-box。表面上你在同一个节点列表里上下切换节点，实际上每切换一次协议，后台都在销毁旧内核进程、按照另一套完全不同的模板生成临时配置并拉起另一个内核。如果两个核心对应的本地路由规则、DNS 策略或 TUN 接管开关没有保持同步，就会出现「切到 VLESS 节点国内网站秒开，切到 HY2 节点所有国内流量却绕路或打不开」的诡异现象。
2. <strong>服务模式下切换内核未重启守护进程造成「假切换」</strong>：在开启了 Windows Service Mode 或 macOS 特权 Helper 的桌面客户端里，真正以高权限托管代理内核的是常驻后台的系统服务。当你在界面里把内核从旧版稳定版切换到新版或 Alpha 版后，如果后台服务没有完成完整重启或旧进程文件句柄被占用，界面按钮虽然亮着新版标签，实际在内存里处理数据包的依然是老版本二进制。
3. <strong>配置校验失败时的静默拒载与旧缓存回滚</strong>：为了防止用户改错一行覆写配置就直接彻底断网，部分图形外壳在把新配置交给内核执行预检（Dry-run）失败后，会静默回滚并继续沿用上一次缓存的旧配置，只在折叠的通知角标或后台日志里吐出一行警告。若不打开日志核查，用户很容易误以为自己的新规则或新订阅已经生效，从而在错误方向上浪费大量排查时间。
4. <strong>安全软件单独隔离内核二进制形成的「空壳存活」</strong>：部分桌面安全软件不会拦截图形客户端本体，却会把后台目录里的 `mihomo.exe`、`sing-box.exe` 或 `xray.exe` 误判隔离。此时桌面界面照常启动、订阅列表也能正常更新，但一旦点开代理开关或测速，全部请求毫无响应——本质是只剩下了图形外壳，底层引擎早已不翼而飞。

## 桌面端与路由器实操：核验真正在运行的内核二进制路径与进程真身

当图形界面显示的版本号与实际协议表现互相矛盾时，最可靠的做法是绕过界面缓存，直接通过操作系统进程表与二进制自检参数核实「当前真正在内存里跑的是哪一份文件、具体是什么版本」：

- <strong>Windows 桌面端核查</strong>：打开 PowerShell，检查常见内核进程的实际磁盘路径（例如执行 `Get-Process mihomo, clash-meta, sing-box, xray -ErrorAction SilentlyContinue | Select-Object Name, Id, Path`），拿到完整路径后直接在终端运行该可执行文件附带 `-v`（Mihomo）或 `version`（sing-box / Xray-core）参数。如果查到的路径仍指向你早已卸载的旧客户端目录或旧服务临时目录，立刻就能坐实残留进程抢占。
- <strong>macOS 与 Linux 桌面端核查</strong>：在终端通过 `ps aux | grep -E "mihomo|sing-box|xray"` 查看实时进程命令行参数，不仅能看到正在执行的二进制绝对路径，还能直接看清它通过 `-f` 或 `-c` 实际加载的是哪一份生成的运行期配置文件；配合 `lsof -nP -iTCP -sTCP:LISTEN` 检查代理监听端口归属的 PID，彻底杜绝「改了 A 配置文件、内核却读着 B 路径」的错位。
- <strong>OpenWrt 路由器核查</strong>：通过 SSH 登录后，不要只看 LuCI 网页里的状态字样，直接执行 `ps | grep -E "clash|mihomo|sing-box|xray"` 确认守护进程存活与加载路径；对于 [OpenClash](/clients/openclash/) 可直接运行 `/etc/openclash/core/clash_meta -v`，对于 [Nikki](/clients/nikki/) 或 [HomeProxy](/clients/homeproxy/) 可分别运行 `mihomo -v` 或 `sing-box version`，并与 LuCI 界面勾选的核心选项交叉印证。若本地启用了外部控制接口，也可以在受信任的本机回环地址请求内核的 `/version` 接口做二次核对。

## 按场景挑选技术路线的简明原则

- <strong>追求 Clash 规则生态与全端一致体验</strong>：锁定 <strong>Mihomo</strong> 内核生态，桌面选 Clash Verge Rev / FlClash / Clash Party，安卓选 FlClash / CMFA，iOS 选兼容 YAML 的 Stash，路由器选 OpenClash / Nikki。
- <strong>追求多协议极简节点管理或专注 VLESS Reality</strong>：桌面选 v2rayN，安卓选 [v2rayNG](/clients/v2rayng/)，依托 <strong>Xray-core / sing-box</strong>。
- <strong>追求统一模块化 JSON 与现代 OpenWrt 轻量部署</strong>：锁定 <strong>sing-box</strong> 生态，但务必建立「升级内核前先核对机场订阅格式适配度」的习惯。

进一步理解 Clash 外壳与 Mihomo 内核的历史演进关系，可继续阅读专题文章 [Clash 客户端与 Mihomo 内核区别](/articles/clash-vs-mihomo-kernel/)，或使用 [兼容性查询工具](/tools/compatibility/) 对照目标设备与协议组合。
