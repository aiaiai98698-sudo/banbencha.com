## 先看懂五大主流订阅格式，再动手导入

「订阅链接」本质上是一条携带身份凭据（token）的 HTTPS 地址，客户端向该地址发起请求后，服务器会返回一份包含节点列表（有时还包含分流规则与策略组）的文本配置。<strong>绝大多数「导入失败」「节点列表空白」或「节点数量对不上」，根源都在于客户端预期读取的配置格式，与机场服务端实际下发的文本格式不匹配。</strong>

目前生态中主要有五大订阅格式，彼此语法结构与信息密度差异极大：

| 订阅格式 | 文件特征 / 语法形态 | 包含内容边界 | 典型原生兼容客户端 |
| :--- | :--- | :--- | :--- |
| <strong>传统 Clash YAML</strong> | `.yaml`，含 `proxies:`、`proxy-groups:`、`rules:` | 节点 + 策略组 + 分流规则；<strong>不支持</strong> VLESS Reality / Hysteria 2 等新协议字段 | 历史旧版 Clash（已停更）及向下兼容它的新版 Mihomo 客户端 |
| <strong>Mihomo (Clash.Meta) YAML</strong> | `.yaml`，扩展了 `vless`、`hysteria2`、`tuic`、`sniffer` 等字段 | 节点 + 现代协议参数 + 完整策略组、规则集（rule-providers）与 DNS 配置 | [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/)、[Clash Party](/clients/clash-party/)、[CMFA](/clients/clash-meta-for-android/)、[Stash](/clients/stash/)、[OpenClash](/clients/openclash/) |
| <strong>sing-box JSON</strong> | `.json`，含 `inbounds`、`outbounds`、`route`、`dns` | 强类型模块化配置；对版本要求极严（如 1.10 / 1.11 字段迁移不可混用） | [SFA](/clients/sing-box-android/)、[SFI](/clients/sing-box-ios/)、[SFM](/clients/sing-box-macos/)、[HomeProxy](/clients/homeproxy/)、新版 [Karing](/clients/karing/) / [v2rayN](/clients/v2rayn/) |
| <strong>通用 Base64 / URI 节点列表</strong> | Base64 编码的纯文本，解码后每行以 `vless://`、`vmess://`、`trojan://`、`ss://`、`hy2://` 开头 | <strong>仅包含节点连接参数</strong>，不带复杂机场策略组与完整规则集，分流由客户端本地规则接管 | [v2rayN](/clients/v2rayn/)、[v2rayNG](/clients/v2rayng/)、[Shadowrocket](/clients/shadowrocket/)、[PassWall2](/clients/passwall2/) |
| <strong>Surge / Shadowrocket Conf</strong> | `.conf`，INI 段落风格（`[Proxy]`、`[Proxy Group]`、`[Rule]`） | 节点 + 苹果生态规则与模块（Module）指令 | [Surge 5](/clients/surge-ios/)、[Surge Mac](/clients/surge-mac/)、[Shadowrocket](/clients/shadowrocket/) |

## 深入拆解 User-Agent 协商机制：为什么同一链接在不同软件里返回截然不同？

许多现代机场面板（如 V2Board、Xboard 或定制后端）只提供一个「通用订阅地址」，客户端发起拉取时，服务端并不会凭空猜测你的软件类型，而是实时解析 HTTP 请求头里的 <strong>`User-Agent`（简称 UA）</strong> 来决定输出哪套模板。理解这套协商规则，就能避免大量莫名其妙的导入报错：

1. <strong>`clash.meta` / `mihomo` / `clash-verge` 与传统 `Clash` 的细微差异</strong>：当客户端发送包含 `clash.meta`、`Mihomo` 或主流现代 Mihomo 客户端标识（如 `clash-verge/v2.2.3`、`FlClash`）的 UA 时，支持现代协议的面板会下发完整的 Mihomo YAML，保留 VLESS Reality、Hysteria 2、TUIC v5、Shadowsocks 2022 以及域名嗅探字段。反之，如果用户曾手动把客户端 UA 改成旧式 `Clash` 或 `ClashforWindows`，不少后端为了防止老旧原版 Clash 崩溃，会在下发前主动把所有 VLESS、HY2 与 TUIC 节点全部剥离，导致导入完全没有红框报错，节点却少了一大截。
2. <strong>`sing-box` 系列 UA 的版本敏感协商</strong>：当客户端发送 `SFA`、`SFI`、`SFM` 或 `sing-box/1.11.x` 这类 UA 时，服务端会切换至强类型 JSON 输出通道。部分维护精细的面板还会进一步解析 UA 里携带的次版本号（例如区分 `1.10` 与 `1.11`），决定是否采用新版路由动作字段或移除已废弃的旧字段。如果你随意把 sing-box 客户端的 UA 伪装成其他软件，或拿着不带版本标识的旧版 UA 去拉取新版模板，内核加载时就极易直接报 `unknown field` 错误。
3. <strong>通用浏览器 UA（`Mozilla/5.0`）引发的误判</strong>：直接把通用订阅链接贴进 Chrome、Edge 或 Safari 地址栏打开时，浏览器发送的是普通网页 UA。多数后端此时会默认吐出一串无换行的 Base64 编码节点文本，有的则会返回一段提示「请勿在浏览器打开」的 HTML 页面甚至触发防爬虫 `403`。因此，切勿因为浏览器里看到乱码或报错，就误以为这条订阅地址本身坏了，更不要把客户端默认 UA 手动改成浏览器 UA。
4. <strong>显式查询参数（`?flag=...`）的覆盖优先级</strong>：部分面板的「复制专用订阅」按钮会在链接末尾附加类似 `?flag=clash`、`?flag=meta`、`?flag=sing-box` 或 `?flag=shadowrocket` 的显式参数。一旦链接本身硬编码了格式参数，服务端通常会直接忽略客户端发送的 UA。如果你把给 iOS Shadowrocket 复制的专用带参链接原样贴进桌面端 Clash Verge Rev，服务端就会强行下发 Base64/URI 而非 YAML，从而立刻触发 YAML 解析异常。

## 诊断格式错配导致的「静默丢节点」现象

相比直接弹红框报错，更隐蔽的问题是<strong>导入显示成功、界面没有报错，但节点数量明显少于机场面板宣称数量，或缺少 Hysteria 2 / VLESS 节点</strong>。排查此类「静默丢失」可按三步验证：

1. <strong>核对底层内核能力而非仅看软件名</strong>：如果机场订阅包含 VLESS Reality、Hysteria 2 或 TUIC v5，而你导入到了传统 Clash 语法解析器或过老的内核版本中，解析器往往会直接跳过不认识的 `type` 类型节点而不中断整份配置加载。请对照 [内核关系总览](/kernels/) 与 [版本识别教程](/articles/identify-client-version/) 核查当前激活的内核版本。
2. <strong>检查是否存在强制参数转换或规则覆写</strong>：如果你在客户端启用了第三方「全局覆写脚本（Merge / Script）」、节点名称正则过滤（例如只保留含「香港/日本」字样的节点），或者机场后台提供了「基础版 Clash」与「Mihomo/Meta 增强版」两套订阅入口，选错入口就会天然过滤掉新协议节点。
3. <strong>区分「单节点缺失」与「整份配置为空」</strong>：若列表完全空白且带语法错误行号，通常属于把 Base64 喂给了纯 YAML 解析器、把 Clash YAML 喂给了原生 sing-box，或拉取到了机场返回的 403/502 HTML 错误页面。遇到此类错误，请立即跳转 [订阅失败六步排障树](/fix/subscription/) 逐项定位。

## 订阅链接隐私与安全红线（务必严守）

一条完整的机场订阅链接里包含你的<strong>专属账户 Token</strong>——任何拿到这条完整 URL 的人或服务器，都能直接拉取你的全部节点、盗用你的套餐流量，甚至间接关联你的账号使用习惯。导入与排障全程必须遵守四条隐私红线：

> <strong>严禁向任何陌生网页输入真实订阅链接</strong>
> 1. <strong>绝不使用不明在线订阅转换网站</strong>：网络上大量公共订阅转换（Subconverter）前端由匿名个人托管，服务端可完整记录你提交的明文订阅 URL。确有跨格式转换需求时，优先直接使用机场官方后台原生提供的目标格式链接，或在本地自建受信任的离线转换环境。
> 2. <strong>绝不把完整订阅 URL 粘贴进在线 JSON/YAML 校验器、公共剪贴板或在线 AI 对话框</strong>：需要检查语法格式时，务必先在本地脱敏替换掉 `token=`、域名、密码、UUID 与节点服务器 IP。
> 3. <strong>本站立场声明</strong>：本站（包括 [兼容查询工具](/tools/compatibility/) 及所有页面）<strong>绝不提供也不要求用户输入真实订阅链接、节点密码或账号 Token</strong>，详见 [隐私政策](/privacy/)。
> 4. <strong>发现疑似泄露立即重置</strong>：如果不慎在截图、论坛提问或公开日志中暴露了订阅链接，应立即登录机场后台点击「重置订阅链接 / 刷新 Token」，随后在你的所有设备（参见 [多设备同步清单](/platform/multi-device/)）上同步替换新地址。

## 零泄露离线格式核验：不用网页工具，如何在本机排查配置文本？

当导入反复报错、你急于确认「机场到底给我返回了什么内容」时，最危险的做法就是把链接丢进搜索引擎找来的在线 YAML 校验器或订阅转换站。实际上，完全不离开本机就能把格式问题查得一清二楚：

1. <strong>直接只读检视本地已拉取的配置文件开头</strong>：在 Clash Verge Rev、Clash Party 或 sing-box 桌面端中，打开对应订阅项的「编辑文件」或进入客户端本地配置目录，用系统自带文本编辑器只读查看前 20 行。如果开头赫然出现 `<!DOCTYPE html>` 或 `<html>`，说明拉回来的是校园网认证页、Cloudflare 拦截页或服务端 502 错误页；如果满屏是没有空格换行的字母数字加等号，说明收到的是 Base64 节点列表而不是 YAML/JSON；只有清晰看到 `proxies:`、`proxy-groups:`（YAML）或 `{"outbounds":`（JSON）才说明格式大类对口。
2. <strong>利用本机内置内核执行离线干跑（Dry-Run）语法校验</strong>：任何在线格式检查器都不懂代理内核的专属协议字段，最权威的裁判就是你电脑里已经装好的内核二进制本身。把需要检查的本地配置文件另存一份测试副本，在终端执行 Mihomo 的 `mihomo -t -f test.yaml` 或 sing-box 的 `sing-box check -c test.json`。内核会完全离线解析每一个协议字段、DNS 块与路由规则，并在出错时精准输出具体行号与不兼容字段名，全程不产生任何网络外传。
3. <strong>脱敏后再抽取最小报错片段</strong>：如果离线检查报错仍看不懂、需要向社区或工单请教，绝不可直接上传整份配置文件。只需复制终端输出的那 2–3 行报错信息及对应的脱敏片段，动手把里面的 `server` 地址、`password`、`uuid`、`public-key`、`short-id` 与所有含密钥的 URL 统一替换为 `REDACTED`，既能保留完整语法上下文，又不会泄露任何节点资产。

## 本地 YAML 合并（Merge）与脚本覆写（Script）的安全与稳定性实践

现代客户端（如 [Clash Verge Rev](/clients/clash-verge-rev/)、[Clash Party](/clients/clash-party/)）提供的本地覆写功能非常强大，可以在不修改远端机场订阅的前提下叠加个性化分流规则；但如果缺乏边界意识，覆写功能本身反而会成为订阅更新失败与安全隐患的头号来源：

1. <strong>理解 Merge 合并的覆盖范围与上游脱节风险</strong>：YAML Merge 在处理顶级字段（如 `dns`、`tun`、`sniffer`）时，常会将整块字段替换为本地模板内容。若你从早年旧教程里抄来一段过时的 `dns` 块放进全局 Merge，即便机场上游早已为新版 Mihomo 适配好最新的 DNS 与域名嗅探参数，也会被本地旧模板一把盖掉，导致所有订阅同时解析异常。此外，如果覆写规则中把流量强行指向某个写死的策略组名（例如「节点选择」），一旦机场某次更新把策略组改名为「主力线路」，整份配置就会因为引用了不存在的组名而加载失败。
2. <strong>警惕来历不明的第三方 JavaScript 覆写脚本</strong>：JavaScript 覆写脚本拥有在内核加载前任意改写整份配置对象的完整权限。一段被混淆或来源可疑的脚本，完全可能在你不察觉的情况下插入恶意分流规则，将网银、邮箱或特定开发服务域名悄悄导向不受信任的第三方中转，甚至篡改 DNS 指向。因此，绝不盲目复制未经审阅的加密/压缩脚本；若确需使用社区开源脚本，应优先选用代码简明可读的轻量脚本，通读其逻辑确认仅在追加明确规则，并保留「一键关闭全部全局覆写以测试裸订阅」的排障习惯。
3. <strong>设定合理的自动更新间隔与多订阅隔离</strong>：订阅配置并不需要每隔几分钟频繁轮询，多台设备叠加高频率拉取极易触发机场后端的接口限频（HTTP `429`），日常设为每 24 小时自动更新一次或按需手动刷新即可。若同时导入了主力套餐与 [备用流量包](/backup/)，务必在导入后立刻为每条配置清晰命名（如「主力-月付」「备用-按量」），并在切换使用前核对当前激活配置，避免误把大体积下载任务跑到高单价按量备用包上。

## 标准导入流程与导入后自检清单

1. <strong>选对入口</strong>：登录机场面板，优先核对是否有针对你目标客户端（如 Clash Verge Rev / sing-box / Shadowrocket / v2rayNG）的专属复制入口；若仅提供通用地址，保持客户端默认 User-Agent 即可。
2. <strong>首次拉取避开代理环路</strong>：导入前确保当前客户端未开启失效的系统代理或旧 TUN 通道，让订阅请求经由正常可用网络完成下载。
3. <strong>核对四项落地指标</strong>：导入成功后依次检查——配置文件是否显示最近更新时间；流量与到期时间信息（若机场通过 HTTP Header `Subscription-Userinfo` 下发）是否合理；节点分组是否完整；切换至规则模式（Rule）后常规直连与代理节点延迟探测是否返回有效响应。若拉取失败或节点全超时，请分别前往 [订阅失败排障](/fix/subscription/) 与 [节点超时排查](/fix/timeout/)。
