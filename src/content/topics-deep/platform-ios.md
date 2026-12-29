## iOS 与 iPadOS 系统版本基线与商店前提

iPhone 与 iPad 平台的代理客户端受 Apple 沙盒机制与 App Store 分发政策双重约束，与桌面端和安卓端存在本质差异。目前绝大多数仍在更新的 iOS 代理应用要求 <strong>iOS / iPadOS 14.0 或 15.0 及以上</strong>（部分依赖新版 Network Extension 与 SwiftUI 特性的版本已上调至 iOS 16+）。如果手持老旧设备停留在 iOS 12 或 iOS 13，许多现代协议（如 VLESS Reality、Hysteria 2、TUIC v5）已无法在旧版商店包上运行，可先参考 [旧系统兼容性说明](/platform/legacy/) 评估替代路径（如改由家庭路由器统一承接）。

在开始选购应用前，必须先厘清两条苹果生态硬规则：

1. <strong>App Store 地区限制</strong>：绝大多数网络代理工具未在中国大陆区 App Store 上架，需要使用非中国大陆区（如美区、港区、日区等）的 Apple 账号登录 <strong>App Store</strong>（注意：仅在 App Store 媒体与购买项目中切换，切勿在系统「设置」顶部的 iCloud 主账号处登录他人提供的共享账号，以免遭遇远程锁机或隐私同步泄露）。
2. <strong>买断应用费 ≠ 机场订阅费</strong>：在 App Store 付费下载的客户端（如 Shadowrocket、Stash、Quantumult X、Surge 5）本质上是<strong>空白网络工具</strong>，本身不包含任何代理节点与流量。你需要另外向合规评估后的服务商购买订阅套餐，两者属于完全独立的费用支出，预算核算可参考 [机场价格核对](/pricing/) 与 [费用计算工具](/tools/cost/)。

## 四大主流付费客户端与开源选项对比

iOS 端没有通用开源一键安装包体系，主流选择集中在四款长期迭代的付费工具以及少量开源免费上架客户端。它们在订阅格式兼容、规则语法、内存占用和上手门槛上差异显著：

| 客户端 | 定价模型 | 原生优势格式 | 典型定位与上手门槛 |
| :--- | :--- | :--- | :--- |
| [Shadowrocket（小火箭）](/clients/shadowrocket/) | 一次性低价买断 | 通用 Base64 URI、单节点链接、Shadowrocket Conf，亦可基础导入多数订阅 | 上手门槛最低、内存占用小、新协议跟进快，适合日常稳定使用 |
| [Stash](/clients/stash/) | 一次性买断 | Clash / Mihomo YAML（高度还原桌面端规则与策略组） | 习惯桌面端 Clash 语法、希望一套 YAML 跨电脑和手机复用的读者 |
| [Quantumult X（圈 X）](/clients/quantumult-x/) | 一次性买断 | 独立 QuanX 配置格式（需对应订阅或转换规则） | 偏重分流策略自定义、脚本重写与流量抓包分析的进阶用户 |
| [Surge 5（Surge iOS）](/clients/surge-ios/) | 较高价买断 + 功能更新周期策略 | Surge `.conf` 与模块（Module）体系 | 网络工程级调试、Ponte 组网与精细化规则治理的专业用户 |
| [sing-box (SFI)](/clients/sing-box-ios/) / [Karing](/clients/karing/) / [Hiddify](/clients/hiddify/) | 免费上架（部分含可选功能） | sing-box JSON 或多格式适配 | 偏向免费开源生态或统一 sing-box 配置体系的用户 |

> <strong>格式匹配提醒</strong>：即使同在 iOS 平台，[Quantumult X](/clients/quantumult-x/) 与 [Stash](/clients/stash/) 的配置文件也并非直接互换；导入订阅前，务必在机场后台复制对应客户端专用的订阅入口，或先阅读 [订阅导入指南](/guides/import/) 核对格式差异。

## 开发者身份核对与仿冒应用防伪

由于热门代理工具搜索量极高，外区 App Store 长期存在图标高度相似、名称仅差一个字母甚至挂着「Pro」「VPN」「Lite」后缀的仿冒收费软件。付款前必须逐项核对三个字段：

1. <strong>核对开发者（Developer）名称</strong>：不要只看应用图标和中文译名。正版 Shadowrocket 的开发者在 App Store 登记为 `Shadow Launch Technology Limited`；正版客户端的官方信息与已核验页面均收录于本站 [客户端目录](/clients/)，点击购买前请逐字比对开发者名与版本号。
2. <strong>警惕「共享账号」与二手代购风险</strong>：网上流传的免费共享 Apple ID 往往带有风险——如果误在系统 iCloud 界面登录，设备可能被开启「查找我的 iPhone」恶意锁定并勒索。更安全的方式是使用自己注册并独立掌控邮箱与双重认证的外区账号，通过正规礼品卡自行购入。
3. <strong>核查更新日期与协议记录</strong>：点击 App Store 页面中的「版本历史记录」，确认应用仍在持续跟进 Hysteria 2、VLESS Reality、AnyTLS 等协议与新版 iOS Network Extension 修复，避免花钱买到多年停更的僵尸应用。

## 严禁安装非官方企业签名 IPA 的安全红线

部分教程会诱导没有外区账号的读者通过网页「描述文件」「企业证书签名」或来历不明的侧载站点直接安装免费破解版 IPA。站在系统安全角度，这是一条<strong>绝对不建议触碰的红线</strong>：

- <strong>代码篡改与订阅窃取</strong>：非官方重签名的 IPA 脱离了 App Store 的审核与原始签名校验，攻击者可在代理流量底层植入日志回传或劫持订阅链接，导致你的机场订阅 token、明文请求甚至剪贴板内容暴露。
- <strong>证书频繁吊销与配置丢失</strong>：企业签名随时可能被 Apple 吊销，导致应用突然无法启动且本地未备份的规则全部失联；卸载重装还会带来反复配置成本。
- <strong>描述文件权限滥用</strong>：部分伪装页面诱导安装的并非普通应用，而是带有 MDM（移动设备管理）权限的配置描述文件，可能直接赋予远端控制权。

## NetworkExtension 15MB–50MB 内存墙与静默断连根因深度剖析

在 iPhone 和 iPad 上使用代理软件时，用户反馈最困惑的故障莫过于「点击连接按钮后顶部状态栏亮起 VPN 图标，过几秒钟甚至刷两个网页后，VPN 图标毫无征兆地自己熄灭，软件界面也没有任何报错弹窗」。绝大多数情况下，这并不是机场节点故障或网络波动，而是触发了 iOS 系统最严苛的底层硬约束——<strong>Network Extension 内存上限与 Jetsam 强杀机制</strong>。

与桌面端和安卓端不同，iOS 强制要求代理应用将前台用户界面（App 主进程）与后台数据转发核心（`NEPacketTunnelProvider` 网络扩展进程）彻底拆分为两个独立沙盒进程。即便你的 iPhone 配备了 6GB 或 8GB 物理内存，苹果为了确保后台网络扩展不会拖垮前台应用与系统续航，长期对 `NEPacketTunnelProvider` 施加极低的物理内存天花板：在早期 iOS 版本中该配额严格锁死在 <strong>15MB</strong> 左右，自 iOS 15 起虽逐步放宽至约 <strong>50MB</strong> 量级，但依然远低于桌面端动辄数百兆的宽松环境。一旦扩展进程在运行期触发瞬时内存尖峰超过阈值，系统的 `jetsam` 内存仲裁器会直接向其发送不可捕获的终止信号强行回收，表现为静默断连或开关自动弹回。

在实际使用中，以下四类配置最容易瞬间击穿 iOS 内存墙：

1. <strong>超大规模明文规则集与全量 Geo 数据库</strong>：部分机场订阅或第三方魔改配置习惯一次性塞入包含数万乃至十几万条域名的去广告列表、庞大的正则表达式分流规则，或者同时在内存中展开完整版 `GeoIP.dat` 与 `GeoSite.dat`。特别是在采用 Go 语言编译内嵌核心的客户端（如 [sing-box for iOS (SFI)](/clients/sing-box-ios/)、[Karing](/clients/karing/) 或加载重型规则的 [Stash](/clients/stash/)）中，Go 运行时在解析大型规则或执行垃圾回收（GC）的瞬间会产生额外堆内存拷贝，极易突破 50MB 红线。
2. <strong>过重的 MITM 解密与 JavaScript 重写脚本</strong>：在 [Quantumult X](/clients/quantumult-x/) 或 [Surge 5](/clients/surge-ios/) 中叠加挂载数十个第三方远程去广告、解锁或网页注入脚本，并且对过多无关主机名开启 HTTPS MITM 解密，会导致扩展进程在并发请求下缓存大量明文响应体与 JS 虚拟机上下文，迅速引发 OOM（内存溢出）。
3. <strong>高并发下载与多线程测速冲击</strong>：在隧道开启状态下同时拉取大型应用更新、多任务 BT/云盘同步或一次性对上百个节点发起高频并发测速，会在极短时间内堆积大量活跃 Socket 缓冲区。
4. <strong>确认是否命中内存墙的排查方法</strong>：打开 iPhone「设置 → 隐私与安全性 → 分析与改进 → 分析数据」，检索列表内是否存在包含 `JetsamEvent` 与对应代理扩展进程名的崩溃日志；若频繁出现，即可确诊为内存超限。根本治理方式是<strong>给规则与脚本做减法</strong>：在 sing-box 体系下优先采用二进制预编译规则集（`.srs`）替代庞大明文列表，在 Mihomo / Stash 体系下优先选用紧凑格式规则或精简版 CN GeoIP 数据库，关闭不使用的重型远程去广告脚本，并在不需要抓包调试时停用非必要的全局 MITM 主机名通配符。

## 按需连接（On-Demand）规则引擎与网络切换保活策略

iOS 移动设备每天都会在家庭 Wi-Fi、公司内网、电梯弱信号与 5G 蜂窝数据之间高频切换。为了避免每次换网都手动点开应用重连，也为了解决「回到家连上已经部署透明代理的路由器 Wi-Fi 后，手机端继续开代理造成双重转发」的痛点，苹果在 VPN 框架中原生提供了<strong>按需连接（`NEOnDemandRule`）</strong>规则引擎，几乎所有主流 iOS 付费与开源客户端都支持对其进行精细编排。

理解按需连接的工作逻辑，关键在于分清「系统自动决策」与「手动开关」的优先级关系。当你启用了 On-Demand 并在规则里配置了「在蜂窝数据或任意未知 Wi-Fi 下自动连接（Connect）」，iOS 会在网络接口状态变化的瞬间由系统内核自动唤醒代理扩展，即便此前扩展进程曾被系统休眠也能无缝恢复。不过，这里存在两个极易踩中的实操坑：

- <strong>手动关闭总开关却被自动弹回的困惑</strong>：开启了全场景 On-Demand 后，如果用户直接跑到 iOS「设置 → VPN」里拨动开关尝试断网，会发现开关刚关掉两秒又自己打开了。这并非软件流氓行为，而是系统按需规则立刻检测到活跃网络并重新触发了自动连接。正确停用方式是在客户端内部关闭代理（客户端会同步取消按需激活状态），或在系统 VPN 详情页先关闭「按需连接」再断开。
- <strong>按 SSID 分层治理家庭与公共网络</strong>：若家中已经通过 [OpenWrt 路由器](/platform/router/) 承担全屋代理分流，强烈建议在 iOS 客户端的按需连接规则中将自家 Wi-Fi 的 SSID 设为「断开（Disconnect）」或「直连」，而仅在蜂窝数据与其他外部 Wi-Fi 环境下自动开启连接。这样手机进门自动交由路由器代理、出门切 5G 自动接管隧道，既省电又彻底规避代理套代理造成的延迟翻倍与流量双倍统计。同样地，常去的公司内网或需要网页认证的校园/酒店 Wi-Fi SSID 也应合理配置排除或直连策略，防止认证弹窗无法加载。
- <strong>本地局域网生态兼容细节</strong>：在 iOS 16 至 18 上，若配置不当导致代理隧道误吞局域网组播或私网路由，可能会影响隔空投送（AirDrop）、隔空播放（AirPlay）、无线 CarPlay、Apple Watch 协同或 HomeKit 局域网配件控制。排障时应核查客户端是否已保持局域网排除（`excludeLocalNetworks`）与系统跳过代理网段（`192.168.0.0/16`、`10.0.0.0/8`、`172.16.0.0/12`、`fe80::/10`）生效。

## iCloud 配置同步隐私边界与家庭共享、外区账号复验约束

跨设备管理是苹果生态的一大卖点，[Surge 5](/clients/surge-ios/)、[Stash](/clients/stash/)、[Shadowrocket](/clients/shadowrocket/) 与 [Quantumult X](/clients/quantumult-x/) 均支持不同程度的 iCloud Drive 或 CloudKit 同步，方便用户在 iPhone、iPad 与 Mac 之间同步配置文件与策略调整。但在点击「开启 iCloud 同步」之前，必须厘清三项容易被忽略的隐私与账号生命周期边界：

1. <strong>敏感订阅凭证与自签证书私钥的云端暴露面</strong>：配置文件里往往明文记录着机场订阅链接（内含唯一鉴权 Token）、自建节点的密码或 UUID，部分开启了 HTTPS MITM 调试的用户还会在配置目录内保存个人根证书私钥。一旦启用 iCloud 同步，这些文件会随云端副本同步至同一 Apple ID 下的所有终端并受该账号云端加密策略管辖。务必确认该 Apple ID 为你本人完全独立掌控且已开启双重认证，绝不可在登录他人共享 iCloud 账号的设备上开启配置同步；若使用第三方云盘备份配置，也应先剥离敏感 Token 或执行本地加密后再上传。
2. <strong>外区账号下载应用后的更新复验约束</strong>：iOS 上的应用安装收据永久绑定于购买时所使用的 Apple ID。许多用户习惯在 App Store 临时切换外区账号下载完代理客户端，随后切回中国大陆区账号日常使用。这样做在平时运行客户端时毫无障碍，但每当该客户端发布新版本需要更新时，App Store 可能会要求重新输入当初购买所用外区账号的密码，若该账号遗失、被封禁或属于短期租借账号，应用就会陷入永久无法更新的僵局，最终因协议落后或新系统不兼容而被迫重新购入。因此，长期主力使用的外区 Apple ID 必须由自己掌控注册邮箱、安全手机号与账单记录。
3. <strong>「家人共享（Family Sharing）」的地区与开发商限制</strong>：不少家庭用户希望一个人买断昂贵的客户端后通过 Apple 家人共享分给家人的 iPhone 使用。需要提前核对两道门槛：第一，苹果规定家庭共享群组内的组织者与所有成员<strong>必须位于完全相同的 App Store 国家或地区</strong>，大陆区账号无法直接加入美区账号的家庭组共享已购项目；第二，即便同处同一区域，是否开放家人共享仍取决于具体应用开发者在 App Store Connect 中的设置，且应用内购（In-App Purchase，例如部分客户端采用免费下载 + 内购解锁 Pro 授权模式）并非全部自动支持家人共享，下单前务必先查看商店页面底部「支持 → 家人共享」栏位的实际标注。

## 主流 iOS 客户端配置格式、协议演进与学习曲线深度对比

同样是在外区 App Store 付费或免费获取，五款主流 iOS 代理工具在底层设计哲学、订阅格式原生度、维护复杂度和适合人群上拉开了非常明显的梯度。选错工具轻则每次更新订阅都要四处找转换规则，重则买完高价软件却只用到十分之一的功能：

- <strong>[Shadowrocket（小火箭）](/clients/shadowrocket/)：低门槛通用派</strong>。它采用节点列表为核心的直观交互，原生直接吞下 V2Ray Base64 订阅、单条分享 URI（`vless://`、`vmess://`、`trojan://`、`ss://`、`hysteria2://`）以及多数机场提供的通用订阅入口，内置轻量规则模板且对新协议（如 VLESS Reality、Hysteria 2、TUIC v5、AnyTLS）跟进速度极快，内存占用在同类中控制得最为克制。缺点在于策略组精细编排与复杂脚本生态不如高阶工具灵活，但在「省心、低价买断、少折腾」维度上对绝大多数普通 iPhone 用户而言容错率最高。
- <strong>[Stash](/clients/stash/)：Clash / Mihomo YAML 跨端对齐派</strong>。如果你在 Windows 或 macOS 上主力使用 Clash Verge Rev、FlClash 或在家庭路由器运行 OpenClash，Stash 是 iOS 端最贴近 Mihomo 配置生态的选择。它原生直接导入机场提供的 Clash / Mihomo YAML 订阅，支持 `rule-providers`、覆写（Override）、策略组与状态磁贴，让你无需在手机端另学一套规则语法。需要注意的是，Stash 的 YAML 覆写若叠加超大外部规则集，在 iOS 50MB 内存墙下比桌面端更需要主动精简规则体积。
- <strong>[Quantumult X（圈 X）](/clients/quantumult-x/)：分流重写与脚本折腾派</strong>。圈 X 采用分节式独立配置格式（划分为 `[server_remote]`、`[filter_remote]`、`[rewrite_remote]`、`[mitm]` 等区块），围绕规则分流、HTTP 报文重写与社区丰富的脚本生态建立起独特体验。但它的学习门槛明显高于 Shadowrocket，无法直接裸导 Clash YAML 或原生 sing-box JSON，需要机场提供专属圈 X 订阅或经由规范模板适配；且过度依赖外部远程重写脚本时，一旦上游脚本仓库失效或规则过肥，排障与内存治理成本会显著升高。
- <strong>[Surge 5（Surge iOS）](/clients/surge-ios/)：网络工程与全栈治理派</strong>。Surge 面向的是具备明确网络工程需求的高级用户，其 `.conf` 配置与分层模块（Module）体系严谨清晰，在实时请求抓包、策略组回退测试、DNS 细粒度控制、低延迟引擎调优以及配合 Surge Mac 的跨网组网方面处于行业标杆水准。相对地，它的购买与大版本功能更新成本显著高于其他工具，对于仅需稳定日常代理的读者属于明显性能过剩。
- <strong>[sing-box for iOS (SFI)](/clients/sing-box-ios/)：开源免费标准 JSON 派</strong>。作为官方开源免费上架的客户端，SFI 直接运行原生 [sing-box](/clients/sing-box/) 内核，没有任何应用购买费用，非常适合使用 `sing-box JSON` 订阅或自建节点的读者。但它的取舍同样鲜明：界面极度克制，几乎不提供面向新手的图形化节点逐项编辑向导，且 sing-box 核心在 1.10、1.11、1.12 等大版本迭代中存在较频繁的废弃字段与 JSON Schema 破坏性变更，使用者需要具备阅读官方文档和借助 [版本差异工具](/tools/version-diff/) 核对配置兼容性的能力。

## iOS 内存墙、VPN 配置权限与常见连接排障

即使顺利安装了正版客户端，iOS 系统的底层沙盒限制依然会导致若干特有现象：

- <strong>Network Extension 内存上限（约 50MB 级红线）</strong>：iOS 对后台代理扩展进程施加了严格的内存配额。如果导入的机场订阅包含超大规模 GeoIP / GeoSite 规则集、数十万条去广告域名规则或过重的正则重写脚本，扩展进程会因 OOM（内存溢出）被系统反复强杀，表现为「开关打开几秒后自动弹回关闭」。解决方法是精简规则集、关闭不必要的重型脚本或改用精简版规则分流。
- <strong>首次授权与按需连接（On Demand）</strong>：首次开启时系统会弹出「添加 VPN 配置」并要求验证 Face ID / 锁屏密码，这是 iOS 创建本地虚拟隧道的标准授权流程。若切换 Wi-Fi 与蜂窝数据时频繁断流，可在客户端设置中检查「按需连接」或排除局域网/蜂窝切换重置选项。
- <strong>家庭设备协同与延伸排查</strong>：若你同时在 iPhone、iPad 与桌面端使用同一机场订阅，请务必对照 [多设备条款核查指南](/platform/multi-device/) 确认套餐的同时在线 IP 与设备数上限；遇到导入失败或测速超时时，可依次按 [订阅失败排障](/fix/subscription/) 与 [节点超时排查](/fix/timeout/) 定位具体环节。
