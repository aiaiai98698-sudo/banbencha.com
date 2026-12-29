## 代理协议、传输层封装与底层内核支持的三层映射关系

在选购服务或切换代理软件时，新手最容易陷入一个极具迷惑性的认知陷阱：以为“客户端界面能正常打开”就意味着“订阅里的所有节点都能用”。实际上，一条代理节点能否在你的设备上建立连接，取决于<strong>代理协议本身、传输层与安全封装特性、底层代理内核的版本支持边界</strong>这三层要素的严格交集，缺一不可。

以当前主流生态为例，我们在讨论某个节点时，其实同时涉及三个独立维度：第一层是<strong>应用代理协议</strong>，例如 Shadowsocks、VMess、Trojan、VLESS、Hysteria2、TUIC 或 AnyTLS，它定义了身份认证、帧格式与目标地址协商规范；第二层是<strong>传输载体与混淆伪装层</strong>，例如传统 TCP、WebSocket、gRPC、HTTPUpgrade、TLS 1.3、XTLS-Vision、REALITY 或是基于 UDP 的 QUIC 传输栈；第三层则是真正执行加解密与报文编解码的<strong>底层代理内核</strong>。截至 2026-12-29 的官方文档观察基线，活跃生态主要由三大内核构成：[Mihomo 内核档案](/clients/mihomo/)（文档观察版本 `v1.19.2`）、[sing-box 内核档案](/clients/sing-box/)（文档观察版本 `v1.11.4`）以及专注 XTLS 路线的 `Xray-core`（文档观察版本 `v25.1.30`），而 2023 年已归档停更的 `Clash 原版 / Premium` 则早已冻结在旧协议时代。理清图形外壳与内核的调用关系（详见 [内核关系专题](/kernels/)），是读懂下面这张协议对照表的绝对前提。

## 主流七类代理协议与四大内核支持边界对照矩阵

以下矩阵严格依据各代理内核官方仓库文档与语法规范整理，仅反映协议与核心特性的原生支持边界，不构成对任何网络线路性能的承诺或排名：

| 代理协议与关键特性 | Clash 原版 / Premium（已归档） | Mihomo（原 Clash.Meta） | sing-box 内核 | Xray-core | 典型传输载体与关键前提 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| <strong>Shadowsocks（传统 AEAD）</strong> | 支持 | 支持 | 支持 | 支持 | TCP/UDP；须淘汰不安全的旧流加密 |
| <strong>Shadowsocks 2022</strong> | 不支持 | 支持 | 支持 | 支持（新版核心） | TCP/UDP；强依赖系统时钟同步与 PSK 长度 |
| <strong>VMess（含 AEAD）</strong> | 支持 | 支持 | 支持 | 支持 | TCP/WS/gRPC 等；普遍要求 `alterId: 0` |
| <strong>Trojan</strong> | 支持 | 支持 | 支持 | 支持 | 依赖标准 TLS 证书校验与 SNI 配置 |
| <strong>VLESS + XTLS-Vision / REALITY</strong> | 不支持 | 支持 | 支持 | 原生主力支持 | TCP + TLS/REALITY；依赖 uTLS 指纹 |
| <strong>Hysteria2</strong> | 不支持 | 支持 | 支持 | 不原生作为出站核心 | 纯 UDP/QUIC；支持拥塞控制参数与端口跳跃 |
| <strong>TUIC v5 / AnyTLS</strong> | 不支持 | 支持（AnyTLS 需较新版） | 支持（AnyTLS 需 1.11+） | 不原生覆盖 | TUIC 走 QUIC/UDP；AnyTLS 走 TLS/TCP |

把表格拆解到工程细节层面，就能看清各类协议在跨客户端迁移时的真实边界：

- <strong>Shadowsocks 与 Shadowsocks 2022 的断代分界</strong>：经典 AEAD 加密套件（如 `aes-128-gcm`、`chacha20-ietf-poly1305`）几乎是跨世代兼容性最广的基线协议，连多年前的老旧客户端也能识别；但 <strong>Shadowsocks 2022</strong>（如 `2022-blake3-aes-128-gcm`、`2022-blake3-aes-256-gcm`）重写了协议头格式并引入严格的防重放机制与时间戳校验，不仅已归档的 Clash 原版完全无法解析，连许多未及时升级核心的旧版桌面或移动端软件也会直接报未知加密方式错误。
- <strong>VMess 与 Trojan 的高兼容基线与隐性要求</strong>：VMess 在转向强制 AEAD 模式后，主流内核已要求将 `alterId` 设为 `0`，同时对客户端与服务端的系统时钟偏差非常敏感（通常容忍区间在数十秒量级），若本机时间未自动同步会直接触发握手拒绝。Trojan 则把协议流量直接承载在标准 TLS 隧道之上，兼容性极佳，但若服务端使用了非标准证书而配置里未核实 `sni` 或滥用不安全的证书跳过开关，会在严格校验的客户端上遭遇 TLS 握手中断。
- <strong>VLESS 搭配 XTLS-Vision 与 REALITY 的现代 TCP 路线</strong>：VLESS 去掉了内层冗余加密，将安全边界完全交由外层 TLS 承担；进一步结合 <strong>XTLS-Vision</strong>（消除嵌套 TLS 流量特征）与 <strong>REALITY</strong>（无需节点自购域名证书，通过服务端私钥与客户端公钥 `public-key`、`short-id` 借用目标网站真实 TLS 握手特征）后，成为当前大量新部署节点的重点协议。`Xray-core`、`Mihomo` 与 `sing-box` 均已提供成熟支持，但归档后的 Clash 原版及其旧外壳对此完全“失明”。
- <strong>Hysteria2 与 TUIC v5 的 QUIC 协议生态边界</strong>：这两类协议直接建立在 QUIC（UDP）之上。Hysteria2 允许在配置中声明上下行带宽参数以配合其拥塞控制策略，并可选配 Salamander 混淆与多端口跳跃；TUIC v5 则区分 `native` 与 `quic` 两种 UDP 中继模式。需要特别注意一个高频误解：<strong>`Xray-core` 本身并不承担 Hysteria2 或 TUIC 出站协议引擎</strong>。当你在 v2rayN 或 v2rayNG 中成功连上 Hysteria2 节点时，实际上是图形客户端在后台自动为你调度了 `sing-box`（或独立协议核心）来接管该节点，而不是由 `Xray-core` 独自完成的。
- <strong>AnyTLS 的版本门槛效应</strong>：作为针对特定 TLS 嵌套特征演进而来的较新协议，AnyTLS 并非“只要装了 Mihomo 或 sing-box 就一定可用”，它明确要求内核处于近期的活跃版本线（以官方发布说明为准，例如 Mihomo `v1.19` 较新版本与 sing-box `v1.11` 较新版本）。如果客户端外壳很久没更新内置核心，导入含 AnyTLS 的订阅依然会报错。

## 为什么老旧客户端导入新协议订阅时会静默丢节点或直接解析报错

许多读者在服务商后台明明看到套餐包含几十个覆盖多区域的节点，导入自己沿用多年的客户端后，却要么整份订阅导入失败，要么列表里只剩下寥寥几个传统节点。这种现象背后藏着两套完全不同的拦截机制，排查时必须先分清属于哪一种：

1. <strong>严格模式下的语法解析中止（直接报错）</strong>：当你用已归档的 Clash for Windows，或者用未升级旧内核的桌面外壳去加载一份包含 `type: hysteria2`、`type: tuic`、`type: vless` 或 `reality-opts` 扩展字段的 Mihomo YAML 订阅时，旧内核的解析器遇到不认识的协议枚举值或未知结构体字段，会直接抛出致命解析异常并拒绝启动整套配置文件。此时界面往往提示配置文件无效、核心启动失败或日志中刷出不支持的代理类型提示（具体排查步骤可对照 [订阅失败排障](/fix/subscription/)）。
2. <strong>服务端按 User-Agent 动态裁剪导致的“静默丢节点”</strong>：为了避免老旧客户端直接崩盘，相当一部分机场的订阅下发接口会检测请求头里的 `User-Agent` 字符串。当它识别出请求来自老旧原版客户端标识而非 `clash.meta`、`mihomo` 或新版 `sing-box` 标识时，后端转换引擎会自动把 Hysteria2、TUIC、VLESS Reality 等现代节点悄无声息地过滤删除，只返回剩下兼容旧内核的少量 Shadowsocks 或 Trojan 节点；另一些客户端则会在本地解析阶段跳过不认识的节点条目而不弹出醒目警告。于是用户既看不到报错弹窗，又莫名其妙少了一大半可用线路。
3. <strong>活跃内核跨次版本的字段废弃冲突</strong>：即便你已经用上了活跃维护的 [sing-box 内核档案](/clients/sing-box/)，也不代表可以高枕无忧。sing-box 上游以严格遵循语义化清理著称，在 `1.9 → 1.10 → 1.11` 等跨次版本演进中会按计划移除过时的 JSON 配置字段与旧式规则写法。如果机场订阅后端尚未适配最新版 sing-box 的架构变更，用户单方面把客户端升级到最新内核，同样会触发“订阅昨天还能用，升完级立刻报错”的局面。此时应先对照 [升级变更档案](/changelog/) 核实破坏性变更条目，再按 [回退指南](/guides/rollback/) 审慎处理。

## 传输层分歧：TCP/TLS 类协议与 QUIC/UDP 类协议的网络环境差异

在社区讨论中，关于“VLESS Reality 和 Hysteria2 谁更快”的争论层出不穷，甚至充斥着大量无法复现的单一截图跑分。站在严谨的网络工程视角，脱离具体运营商链路、出口拥塞状态与本地防火墙策略去空谈绝对速度排名毫无意义；真正决定你日常体验稳定性的，是<strong>TCP/TLS 传输体系与 QUIC/UDP 传输体系在真实网络基础设施中的行为差异</strong>。

以 VLESS Reality、Trojan、VMess（TCP/WS/gRPC）和 Shadowsocks TCP 通道为代表的<strong>TCP 体系协议</strong>，构建在互联网最通用的传输层协议之上。无论是家庭光猫、老旧商用路由、公司严格审计的办公内网，还是校园网与酒店公共 Wi-Fi，防火墙默认都必须放行标准 TCP 443 端口以保障基础网页浏览业务。因此 TCP/TLS 体系在复杂网络环境中的<strong>基础可达性与抗阻断兜底能力</strong>通常更为稳健。其架构上的固有约束在于 TCP 的有序可靠字节流特性：一旦物理链路出现持续丢包或高抖动，单一 TCP 连接容易因重传与队头阻塞导致并发请求同时卡顿。

以 Hysteria2 和 TUIC v5 为代表的<strong>QUIC/UDP 体系协议</strong>，将多路复用与拥塞控制逻辑上移至用户态 UDP 之上，单条逻辑流丢包不会直接锁死同一隧道内的其他并行流，在特定高丢包长距离链路下具有独特的协议设计优势。然而，UDP 在现实世界宽带与企业网络中面临明显不同于 TCP 的外部摩擦变量：

- <strong>运营商级 UDP 限速与 QoS 策略</strong>：部分地区宽带或移动蜂窝网络在晚高峰时段会对持续大流量的非标准 UDP 通信实施显式限流、随机丢弃甚至临时阻断，表现为同一个 Hysteria2 节点白天顺畅、晚间突然频繁断连或陷入 [节点超时排障](/fix/timeout/) 中常见的握手假死，而同机房的 TCP 类节点却依然可用。
- <strong>严苛的 NAT 会话老化与端口限制</strong>：部分运营商级 NAT（CGNAT）或低端家用路由器对 UDP 映射表的超时回收周期极短，一旦后台连接短暂静默，映射条目即被清除，造成连接恢复变慢或断流。
- <strong>企业与校园网的策略性 UDP 封禁</strong>：不少办公网络为了统一实施 TLS 审计或防范 P2P 流量，会在出口防火墙直接丢弃所有发往公网的 UDP 443 甚至全部非 DNS 的 UDP 报文，此时任何纯 QUIC 协议节点都会彻底失联。

由此可以得出一条非常务实的选型结论：<strong>切勿把所有日常业务押注在单一 UDP/QUIC 协议上</strong>。更稳健的订阅组合，应当同时具备一套基于 TCP/TLS 的主力兜底协议（如 VLESS Reality、Trojan 或标准 Shadowsocks）与按需启用的 QUIC/UDP 协议（如 Hysteria2 或 TUIC），在遇到不同网络环境与运营商策略波动时可以无痛切换，而不是陷入“全盘失联”的被动局面。

## 协议参数与跨端核对的四个高频隐蔽坑点

即使你已经确认自己的客户端调用了正确的大类内核，实际导入和使用过程中依然有四个容易被忽略的底层参数陷阱，常常导致“电脑能通、手机或路由器却报错”的割裂体验：

1. <strong>uTLS 指纹参数缺失或过旧</strong>：VLESS Reality 与部分强化 TLS 配置会显式指定 `client-fingerprint`（如模拟 Chrome、Firefox、Safari 或随机指纹）。部分旧版客户端核心或精简编译版本缺失对应 uTLS 指纹库，在导入时会直接报指纹不支持错误或触发服务端拒绝握手。
2. <strong>系统时间偏差触发的静默拒连</strong>：Shadowsocks 2022 与 VMess AEAD 都把时间戳纳入了防重放安全机制。如果你的台式机主板电池没电、虚拟机休眠恢复后时钟漂移超过阈值，或是 OpenWrt 路由器开机尚未完成 NTP 对时，节点测速就会全部显示超时，且日志往往不会直白提示“时间错了”。开启自动网络校时是排查这类诡异超时的第一步。
3. <strong>Hysteria2 端口跳跃（Port Hopping）的跨语法兼容差</strong>：为了绕过针对固定 UDP 端口的限流，部分服务端会启用 `ports: 20000-40000` 这类端口区间跳跃参数。Mihomo YAML、sing-box JSON 以及通用分享链接（URI）对端口范围与切换间隔的字段命名并不一致，某些老旧 GUI 或移动端转换器在导入时会丢失端口跳跃字段，退化成只连单一初始端口。
4. <strong>路由器与定制编译核心的裁剪标签差异</strong>：在低闪存、低内存的 OpenWrt 路由器上，部分第三方固件集成的精简版 `sing-box` 或 `mihomo` 二进制在编译时可能关闭了 `with_quic`、`with_utls` 或特定协议编译标签以压缩体积。出现“同一份订阅在桌面端正常、放进软路由就报协议未编译”时，务必核查内核的编译特性标签，相关核验方式见 [路由器平台指南](/platform/router/) 与 [版本识别指南](/articles/identify-client-version/)。

## 购前与换端前的协议—内核兼容性自检清单

在决定购买某项服务套餐或把主力设备迁移到新客户端之前，建议对照以下五步自检清单逐项核实（全部依据官方公开文档与本地实际版本，不轻信模糊宣传口号）：

- <strong>第一步：列出你手头所有终端的实际内核而非仅看图标</strong>：分别记下 Windows、macOS、Linux、Android、iOS 与路由器上准备使用的客户端及底层内核（例如桌面用 [Clash Verge Rev 档案](/clients/clash-verge-rev/) 对应 Mihomo，手机用 Shadowrocket 或 sing-box 官端，路由用 OpenClash 或 HomeProxy），并在 [版本兼容性查询器](/tools/compatibility/) 核对系统版本与架构门槛。
- <strong>第二步：对照服务端支持的协议清单找“最小交集”</strong>：不要只看商家宣传页写着“支持最新协议”，要核实你打算购买的具体套餐档位究竟包含哪些协议（是否同时提供 TCP 兜底与 QUIC 协议），并在 [机场品牌档案库](/brands/) 与 [购前兼容核验指南](/articles/verify-client-compatibility/) 中复查该品牌是否原生开放第三方标准订阅。
- <strong>第三步：确认原生订阅格式匹配目标内核</strong>：优先选择能原生直接下发 `Mihomo YAML` 或对应版本 `sing-box JSON` 的服务商，避免被迫把携带私密鉴权令牌的订阅地址丢进来源不明的在线公共转换网站。
- <strong>第四步：给老旧设备单独评估断代风险</strong>：如果家庭或办公环境中仍有无法升级操作系统的老旧终端，应提前对照 [旧系统兼容专题](/platform/legacy/) 确认其能否跑得动支持 VLESS Reality 或 Hysteria2 的现代内核；切勿幻想通过更换服务商就能让停更古董软件读懂新一代协议。
- <strong>第五步：留存本地双协议切换预案</strong>：正式投入日常使用后，保留至少两组不同传输层协议的节点策略组（例如一组 TCP/TLS 与一组 UDP/QUIC），当遭遇特定宽带环境波动或 [万字兼容性指南](/research/client-compatibility/) 中提到的跨版本变更时，能够第一时间平滑切换止损。
