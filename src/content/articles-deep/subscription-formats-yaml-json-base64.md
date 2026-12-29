## 一条订阅链接背后的三套数据契约：节点清单还是完整路由配置

把同一条机场订阅链接依次粘进不同代理软件，往往会出现截然不同的结果：在手机客户端里一键拉出地区策略组与完整的国内外分流规则，换到桌面另一款软件却当场提示 JSON 解码失败，或者节点虽全部导进来了，所有国内网站却统统跟着绕道海外。出现这种困惑的根本原因，在于许多用户把「订阅链接」误解成了某种全球统一的单一文件格式，却忽略了它背后实际上对应着三套职责与兼容边界完全不同的数据契约。

本质上，订阅只有两种形态：要么是<strong>只记录节点连接参数的纯节点清单</strong>，要么是<strong>直接驱动代理内核的完整配置文件</strong>。本文基于 2026-12-29 公开协议与内核规范，拆解 Base64/URI、Clash/Mihomo YAML 与 sing-box JSON 三大格式的兼容边界、HTTP `User-Agent` 动态协商、跨代字段报错排查及第三方在线转换隐患（配套流程见 [订阅导入教程](/guides/import/)、[订阅失败排障](/fix/subscription/) 与 [万字兼容性指南](/research/client-compatibility/)）。

## 三大主流订阅格式深度拆解：Base64/URI、Clash YAML 与 sing-box JSON

处理任何订阅导入失败前，先弄清当前订阅究竟承载了哪一层级的信息，就能立刻过滤掉大半无效排查：

<strong>第一类是 Base64 编码节点 URI 列表</strong>。服务端把单行分享链接拼合并做 Base64 编码下发，解码后得到 `ss://`、`vmess://`、`trojan://`、`vless://`、`hysteria2://` 与 `tuic://` 等逐行 URI（其中 `vmess://` 多内嵌 Base64 JSON，而 `vless://` 与 `hysteria2://` 常经由查询参数传递 `security=reality`、`pbk`、`sni`、`flow=xtls-rprx-vision` 或 `obfs`）。其核心边界在于<strong>它只携带节点凭证与传输参数，不含分流规则、测速策略组或 DNS 配置</strong>——路由决策完全由 [v2rayN](/clients/v2rayn/)、[v2rayNG](/clients/v2rayng/) 或 [Shadowrocket](/clients/shadowrocket/) 的本地规则模板接管。

<strong>第二类是 Clash / Mihomo 完整 YAML 配置</strong>。它在单一 YAML 文件内完整封装了 `proxies`（出站节点）、`proxy-groups`（手动切换、自动测速、故障转移与地区分组）、`rules` / `rule-providers`（分流规则）以及 `dns`、`sniffer` 与 `tun` 参数。必须明确区分其内部两代语法：<strong>传统原版 Clash YAML</strong> 仅覆盖 `ss`、`vmess`、`trojan` 等经典协议；现代 <strong>Mihomo YAML</strong> 兼容既有骨架的同时原生引入了 `vless`、`hysteria2`、`tuic`、`anytls`、`reality-opts`、`.mrs` 二进制规则集与 `dialer-proxy` 前置链式转发（图形外壳与内核分工详见 [Clash 与 Mihomo 关系](/articles/clash-vs-mihomo-kernel/)）。它是 [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/)、[Clash Party](/clients/clash-party/)、[Clash Meta for Android](/clients/clash-meta-for-android/)、[OpenClash](/clients/openclash/)、[Nikki](/clients/nikki/) 与 [Stash](/clients/stash/) 的原生配置语言。

<strong>第三类是 sing-box 强类型 JSON 配置</strong>。它严格遵循 [sing-box 内核档案](/clients/sing-box/) 的 Schema 定义，将 `log`、`dns`、`inbounds`、`outbounds`、`route`（配合 `.srs` 规则集）与 `experimental` 清晰分层，供官方 [SFA](/clients/sing-box-android/)、[SFI](/clients/sing-box-ios/)、[SFM](/clients/sing-box-macos/)、[sing-box for Desktop](/clients/sing-box-desktop/)、OpenWrt [HomeProxy](/clients/homeproxy/) 以及内置 sing-box 的 [Hiddify](/clients/hiddify/) 与 [Karing](/clients/karing/) 运行。其最突出的工程边界在于<strong>与具体次版本号强耦合</strong>，`1.9`、`1.10`、`1.11` 及后续版本间的废弃字段清理会直接阻断未同步升级的旧模板启动。

| 订阅格式类型 | 文件承载信息范围 | 原生适配的典型内核与客户端 | 最易触发导入报错的边界因素 |
| :--- | :--- | :--- | :--- |
| <strong>Base64 / 节点 URI 列表</strong> | 仅含节点地址、凭证与传输参数，不含路由规则 | Xray-core（v2rayN / v2rayNG）、Shadowrocket | 旧解析器遗漏 Reality 或 HY2 查询参数导致握手超时 |
| <strong>Clash / Mihomo YAML</strong> | 完整出站节点 + 策略组 + 分流规则 + DNS 与 TUN | Mihomo 内核（Clash Verge Rev / FlClash / Clash Party / OpenClash / Nikki） | 面板降级为老版 Clash 裁掉新协议，或覆写破坏缩进 |
| <strong>sing-box JSON</strong> | 强类型入站、出站、路由动作、DNS 与 `.srs` 规则集 | sing-box 内核（SFA / SFI / SFM / HomeProxy / Hiddify / Karing） | 服务端模板版本滞后于本地内核，残留已移除旧字段 |

## HTTP User-Agent 动态格式协商：为何同一条链接在不同软件里返回不同内容

很多机场面板里只放了一条「一键通用订阅地址」，却能在 Clash Verge Rev 里自动下发 YAML，在 v2rayN 里自动下发 Base64，而在浏览器里直接打开时只看到满屏随机字符。背后决定格式走向的关键机制，就是 <strong>HTTP 请求头的 `User-Agent` 动态格式协商</strong>。

当代理客户端向订阅地址发起 HTTPS 请求时，会在请求头中携带代表自身身份的 `User-Agent` 字符串（例如包含 `clash-verge`、`Mihomo`、`Clash.Meta`、`sing-box`、`Shadowrocket` 或 `v2rayN` 字样）。机场后端面板读取该请求头（或识别链接末尾显式附加的 `flag=` 格式参数），实时渲染对应格式的配置文件返回，并常在 HTTP 响应头中一并附带 `subscription-userinfo` 字段，向客户端汇报已用流量、总配额与到期时间戳。理解这套交互，就能立刻识破三类高频陷阱：

1. <strong>浏览器直开误判陷阱</strong>：用 Chrome 或 Safari 直接访问订阅链接发送的是常规浏览器 `User-Agent`，多数机场面板会默认回退返回 Base64 字符串或触发防护拦截。看到一串编码字母绝不能误判「这家机场不支持 Mihomo YAML」，而只是服务端没认出你的目标客户端。
2. <strong>新客户端遭遇旧面板「静默降级」</strong>：当某款较新的 Mihomo 客户端所使用的 `User-Agent` 尚未被老旧机场面板的匹配词库收录时，服务端极易保守回退为「原版 Clash 基础格式」甚至纯 Base64——结果 `vless` 与 `hysteria2` 节点在离开机场服务器前就被预先剔除，客户端导入全程不报错，却平白少掉一大半节点，有时还会连带丢失流量配额响应头展示。
3. <strong>自定义 UA 覆写与本地查原文</strong>：主流客户端通常支持在单条订阅设置中手动指定拉取 `User-Agent`（也可直接在机场面板复制带明确格式后缀的专属链接）。最踏实的验真方法是在导入完成后打开客户端的「查看配置原文」，扫一眼开头二十行即可百分百确认拿到手的是 Base64、老版 Clash YAML、Mihomo YAML 还是 sing-box JSON。

## 旧版解析新字段的典型语法报错与静默丢节点诊断

确认下发格式正确之后，第二道高频故障源自「配置字段代际与本地内核版本错位」（内核与版本基线可对照 [内核关系专题](/kernels/)、[版本查询数据库](/versions/) 与 [版本对比工具](/tools/version-diff/)）：

1. <strong>老版 Clash 内核撞上 Mihomo 新字段</strong>：若底层仍停留在已停更的原版 Clash 内核，或桌面/路由壳的内核通道被旧核心二进制锁定，遇到 `type: vless`、`type: hysteria2`、`flow: xtls-rprx-vision`、`reality-opts`（内含 `public-key` 与 `short-id`）、`client-fingerprint` 或 `format: mrs` 规则集时，轻则把新协议节点整批静默丢弃，重则直接报 `unsupported proxy type` 或 YAML 校验失败。
2. <strong>旧版 URI 解析器截断新协议查询参数</strong>：较老版本的 `v2rayN`、`v2rayNG` 或小众客户端在解析 `vless://` Reality 扩展参数、`hysteria2://` 的 `obfs` / `obfs-password` / `sni` 参数或 Shadowsocks 2022 加密标识（`2022-blake3-*`）时，常发生字段截断或留空，表现为「节点已成功出现在列表中，但所有新协议节点一连就超时」。
3. <strong>新版 sing-box 拦截历史废弃字段</strong>：在 `1.11` 及更高版本中加载仍停留在 `1.9` / `1.10` 语法的机场模板或转换模板（例如残留已移除的 `geoip` / `geosite`、`block` / `dns` 特殊出站类型或过时 `tun` 字段），强类型校验器会在启动瞬间抛出 `unknown field` 或废弃报错并中止运行。
4. <strong>脏字符节点名与劣质覆写破坏语法结构</strong>：节点名称夹带未转义英文冒号、方括号或引号，以及手动粘贴的覆写片段混入缩进错位与尾随逗号，都会直接击穿 YAML 层级树或严格 JSON 解析器。

| 典型导入或启动异常现象 | 高概率底层格式或版本根因 | 优先执行的本地定位动作 |
| :--- | :--- | :--- |
| <strong>节点总数远少于面板宣称数量</strong> | `User-Agent` 触发老 Clash 降级，或旧内核静默跳过 VLESS / HY2 | 查看拉取后的配置原文，同步核查本地运行内核版本 |
| <strong>提示 `unsupported proxy type` 或未知字段</strong> | Mihomo 新协议字段落入停更 Clash，或 Mihomo 次版本滞后 | 切换至活跃新版 Mihomo，排除旧版内核二进制残留 |
| <strong>sing-box 启动瞬间报 JSON 字段移除错</strong> | 机场或转换模板仍停留在旧次版本语法，与本地新版冲突 | 按官方迁移说明更新模板，或先依回退指南锁定匹配版本 |
| <strong>Base64 节点齐全但新协议全线超时</strong> | 旧版解析器遗漏 `reality` / `hysteria2` URI 查询参数 | 检查节点编辑页公钥、SNI、指纹与混淆项是否被截断 |

## 第三方公共在线订阅转换的隐私泄露与凭证暴露风险

当机场未直接输出目标格式，或者用户想合并多家机场的节点与自定义分流规则时，许多陈旧教程常轻描淡写地建议「随便搜一个免费公共在线订阅转换网站，把链接粘进去转一下」。站在信息安全与运维边界立场，<strong>这是一个风险极高且长期被严重低估的危险习惯</strong>。

必须先认清一条机场订阅链接的真实安全属性：<strong>它本质上是一把免密访问你全部代理节点与付费流量的持有者令牌（Bearer Token）</strong>。绝大多数订阅地址直接明文嵌入了账户专属 UUID 或认证密钥。任何第三方只要拿到这条完整链接，就能随时拉取你的全部服务器地址、端口与连接密码，持续白嫖你付费购买的流量配额，甚至因并发在线 IP 触发机场风控封号；响应头中附带的到期日与剩余流量也会一并暴露账户状态。

把真实订阅链接交给陌生人运营的公共在线转换后端，核心凭证会穿过一连串无法审计的盲区：URL 查询参数会被明文记入反向代理与 Web 服务的 `access.log` 日志、CDN 缓存、错误监控及第三方统计脚本，历史上多次发生公网转换站日志外泄导致订阅被批量收割；更危险的是，恶意或被入侵的转换后端还能在返回配置中<strong>植入攻击者节点、篡改 DNS 上游、注入跳过 TLS 校验的危险开关，或将敏感域名暗中路由至恶意中转服务器</strong>。

因此务必坚守底线：<strong>绝不把真实机场订阅链接、解码后的明文节点或含密钥的完整配置，粘贴进任何不受信任的公共在线转换站、公网剪贴板、开源 Issue、社交群聊或公共对话工具</strong>。对外求助贴配置片段前，必须先把订阅域名、Token、服务器 IP、UUID 与密码全部脱敏替换为占位符。

## 零外泄的安全转换与本地覆写实践路线

拒绝来历不明的公共在线转换，并不意味着放弃自定义规则或跨内核使用。按风险从低到高，以下四层路线完全足以覆盖绝大多数工程需求：

1. <strong>首选机场原生目标格式，能不转换就不转换</strong>：动手转换前，先登录机场官方面板核实是否已提供原生 Mihomo YAML 或与本地版本匹配的 sing-box JSON 入口；配合客户端标准 `User-Agent` 直拉原生配置，既无第三方暴露风险，又能第一时间同步机场节点与参数变更。
2. <strong>同内核微调规则全靠客户端本地覆写</strong>：仅需追加几条直连或代理规则、微调 DNS 或增删策略组时，完全无需经过任何外部中转服务。直接利用 [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/)、[Clash Party](/clients/clash-party/) 或 [OpenClash](/clients/openclash/) 内置的本地覆写（Override / 全局扩展脚本与规则附加）在设备本地合并，订阅令牌全程不出本机。
3. <strong>确有跨格式或跨机场聚合刚需，采用本地运行或私有自托管方案</strong>：必须把 Base64 / Mihomo YAML 转成新版 sing-box JSON 或聚合多家服务商节点时，应在本地设备或自有私有服务器上部署开源 `Sub-Store`（或私有部署并关闭公网暴露与访问日志留存的转换实例），仅对本人鉴权放行；此外，[Hiddify](/clients/hiddify/)、[Karing](/clients/karing/) 等客户端内置的纯本地转换解析机制，同样远比把链接交给陌生公网服务器安全。
4. <strong>曾向公共转换站暴露链接后的紧急止损动作</strong>：如果你过去已经把主力订阅粘进过多个免费在线转换站，或在截图与群聊中不慎漏出过完整地址，请立刻登录对应机场的用户后台，执行<strong>「重置订阅链接 / 重置连接密钥（UUID）」</strong>，使旧令牌即刻作废，随后再把全新链接重新导入自己的各台终端。

## 导入前后的四步格式自检工作流

把以上原则沉淀为每次导入新订阅或排查异常时的四步固定流程：

1. <strong>先查内核代数再定格式</strong>：确认当前客户端实际运行的是 [Mihomo 内核档案](/clients/mihomo/)、[sing-box 内核档案](/clients/sing-box/) 还是 Xray-core 及其具体版本，借助 [版本兼容性查询器](/tools/compatibility/) 确认版本覆盖了目标新协议。
2. <strong>复核 `User-Agent` 与配置原文</strong>：导入后立刻打开配置源码核对格式与节点总数，若新协议被静默裁掉，优先调整机场格式参数或客户端拉取 `User-Agent`。
3. <strong>报错精准定位到字段与行号</strong>：对照日志分清「服务端旧模板含废弃字段」「本地旧内核缺协议」还是「覆写脚本语法损坏」，跨大版本变更前按 [回退与降级指南](/guides/rollback/) 留存已知可用配置备份。
4. <strong>全程守住订阅链接零外泄底线</strong>：绝不把真实链接交给陌生公网转换站或群聊，优先采用原生直出、客户端本地覆写与受控自托管方案。
