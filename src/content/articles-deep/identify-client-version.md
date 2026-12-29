## 为什么要同时核对「GUI 版本」与「内核版本」？

无论你是在查阅 [版本查询库](/versions/)、向社区求助排障，还是判断当前软件到底能不能跑 VLESS Reality、Hysteria 2 与 AnyTLS，只报一句「我装了最新版的 Clash」或「我的 v2rayN 上周刚更新」几乎没有任何诊断价值。因为绝大多数现代代理软件都是<strong>双层结构</strong>（原理详见 [内核关系总览](/kernels/) 与 [Clash 与 Mihomo 区别](/articles/clash-vs-mihomo-kernel/)）：

- <strong>GUI / 插件版本号</strong>：代表你看到的图形外壳、托盘交互、订阅调度器或 LuCI 管理界面的构建版本。
- <strong>激活中的代理内核版本号</strong>：代表后台真正解析配置、处理 DNS 和执行协议握手的二进制引擎版本（如 Mihomo `v1.19.2`、sing-box `v1.11.4`、Xray-core `v25.1.30`）。

这两套版本号可以不同步——例如界面已经升到新版，底层却因为旧服务残留、多核心设置未切换或路由器未单独更新核心文件而依然跑着半年前的旧引擎。掌握下面六款高频代表软件的准确核对路径，能帮你省下大量无效排障时间。

## 六大代表客户端双版本号实操查法

| 客户端软件 | 所属平台 | 查看 GUI / 插件版本号位置 | 查看实际运行内核版本号位置 |
| :--- | :--- | :--- | :--- |
| <strong>[Clash Verge Rev](/clients/clash-verge-rev/)</strong> | Windows / macOS / Linux | 左侧导航「设置（Settings）」→「Verge 设置」或「关于」处查看版本号（如 `v2.2.3`） | 「设置」→「Clash 设置 / Clash 内核（Clash Core）」查看当前打勾激活的内核项（如 `Mihomo` 与 `Mihomo Alpha`）及其对应版本号；若开启了服务模式，务必同步核对服务状态是否为「运行中」 |
| <strong>[v2rayN](/clients/v2rayn/)</strong> | Windows / macOS / Linux | 窗口顶部标题栏或菜单「帮助 → 关于」查看 v2rayN 主版本号 | 菜单「设置 → 核心类型设置」查看不同协议默认绑定的核心（Xray / sing-box 等）；同时在主界面「检查更新」页面或底部信息日志首行核对实际启动的 `Xray-core` / `sing-box` 精确版本号 |
| <strong>[FlClash](/clients/flclash/)</strong> | Windows / macOS / Android / Linux | 侧边栏或底部「设置 → 关于（About）」查看 FlClash 应用版本与仓库来源 | 在「关于」或内核信息栏查看内置 Mihomo（ClashMeta）核心构建版本；也可打开本地「日志」页切换至 Info 级别核验启动输出的引擎版本 |
| <strong>[v2rayNG](/clients/v2rayng/)</strong> | Android | 左上角抽屉菜单「关于」页面顶部直接显示 v2rayNG 版本号及安装包架构（如 `arm64-v8a`） | 同在「关于」页面下方或启动连接后的「日志（Logcat）」首段输出中查看内置 `Xray-core` 版本号（如 `Xray 25.x.x`） |
| <strong>[OpenClash](/clients/openclash/)</strong> | OpenWrt 路由器 | LuCI 后台「服务 → OpenClash → 全局设置 → 版本更新」查看「当前插件版本」 | 在同一「版本更新」标签页下方分别核对 <strong>Meta 内核（Mihomo）</strong> 的当前安装版本，确认「常规设置」中实际启用的核心类型已选为 Meta 而非已淘汰的旧分支；也可用 SSH 执行 `/etc/openclash/core/clash_meta -v` 直接校验二进制真身 |
| <strong>[Shadowrocket](/clients/shadowrocket/)</strong> | iOS / iPadOS | 底部「设置」滑动到底部查看 App 版本号与构建号（或于 App Store 已购页面核对） | Shadowrocket 为闭源集成内核应用，协议与引擎能力直接随 App 主版本迭代；核验时重点看 App Store「版本历史记录」是否已包含目标协议支持，而非独立外挂内核 |

> <strong>通用兜底查法（适用于所有桌面与路由器核心）</strong>：如果你对图形界面显示的缓存数字存疑，最直接的办法永远是看<strong>核心二进制自带的版本输出或实时启动日志</strong>——例如在终端对核心文件执行 `-v` 或 `version` 参数（如 `mihomo -v`、`sing-box version`、`xray version`），或者在开启本地外部控制 API 时查询内核 `/version` 接口，返回的一定是当下真正在内存里跑的版本。

## 延伸核对：其他热门多端客户端的版本查看要点

除了上表六款高频代表软件，当前生态中还有几类装机量很高的桌面、移动与路由器客户端，其版本号与内核耦合方式各有特点，核对时需留意对应入口：

1. <strong>[Clash Party](/clients/clash-party/)（原 Mihomo Party）与 [Clash Mi](/clients/clash-mi/)</strong>：在侧边栏「内核设置」与「关于」页面可同时看到图形应用版本与当前选中的 Mihomo 内核版本（包含稳定版与 Alpha 预览版通道）。对于从早期 Mihomo Party 一路更新过来的用户，还应顺带核对关于页里的仓库来源是否已切换至更名后的官方归属，避免停留在废弃旧构建上收不到自动更新提示。
2. <strong>sing-box 官方全端（[SFA](/clients/sing-box-android/) / [SFI](/clients/sing-box-ios/) / [SFM](/clients/sing-box-macos/)）与 [HomeProxy](/clients/homeproxy/)</strong>：官方原生客户端的应用版本号通常直接与内嵌的 sing-box 核心版本号保持一致（例如应用版本 `1.11.4` 即代表内置 `1.11.4` 内核）；而 OpenWrt 端的 HomeProxy 属于 LuCI 前端，插件版本与系统实际安装的 `sing-box` 二进制包版本彼此独立，必须在 SSH 终端运行 `sing-box version` 单独确认核心版本是否跨越了 `1.10 → 1.11` 废弃字段边界。
3. <strong>[Karing](/clients/karing/) 与 [Hiddify](/clients/hiddify/) 等聚合跨端工具</strong>：这类工具为了实现全平台一致体验，往往将底层代理引擎（主要是 sing-box，部分场景辅以其他核心能力）深度封装在应用内部。排查新协议或规则报错时，不要只看应用商店里的 App 大版本号，要进入应用内「设置 → 关于 / 核心信息」核查实际打包的内核次版本号，因为不同操作系统商店的审核进度差异可能导致你手机端和电脑端内置的引擎存在代差。
4. <strong>[Surge](/clients/surge-ios/) 与 [Stash](/clients/stash/)（Apple 生态）</strong>：两者均为闭源自研引擎架构，不依赖外部开源 Mihomo 或 sing-box 二进制替换。核验兼容能力时，除了查看应用内「更多 / 设置 → 关于」里的主版本号与 Build 构建号外，还要特别留意大版本授权线的差异——例如旧版 Surge 4 与现行 Surge 5 在现代传输协议与模块能力上并不对等，查阅功能文档时务必核对对应大版本说明。

## 命令行与本地接口终极验真：连编译特性标签一起查清

有时图形界面缓存了上次升级前的状态文本，或者你的磁盘里同时存在两份不同版本的内核可执行文件，光看设置页根本无法百分百确定「此刻在内存里接管流量的到底是谁」。遇到疑难排障时，用命令行直接对核心本体做三项核验最稳妥：

1. <strong>核对核心编译特性标签（Build Tags）</strong>：不仅版本号重要，内核在编译时开启了哪些特性标签同样决定协议能不能跑。例如在终端执行 `sing-box version` 时，除了首行版本号外，还会完整打印 `Environment` 与 `Tags` 一栏（如 `with_gvisor,with_quic,with_utls,with_clash_api,with_dhcp`）。部分极简嵌入式固件或第三方裁剪包为了压缩体积，编译时可能去掉了 `with_quic`（导致 Hysteria 2 与 TUIC 全部不可用）或 `with_utls`（导致 REALITY 客户端指纹模拟失效）。遇到「版本号明明够新、协议却依然报不支持」的离奇故障时，看一眼 `Tags` 行就能瞬间破案。
2. <strong>查询本机外部控制接口 `/version` 确认内存真身</strong>：Mihomo 生态与启用了 Clash API 的 sing-box 实例，通常会在本机回环地址暴露外部控制端口（如 `127.0.0.1:9090` 或 `127.0.0.1:9097`）。当你的配置允许本地查询时，向该回环接口的 `/version` 路径发起一次只读请求，返回结果会直接亮出当前常驻内存的核心引擎真实版本号以及是否带 `meta: true` 标识，彻底排除「硬盘里放着新版核心、后台服务却仍锁着旧版进程」的错位。
3. <strong>OpenWrt 路由器双命令核对包版本与二进制版本</strong>：在软路由终端中，切勿只信赖 LuCI 网页缓存。先通过发行版包管理器（旧版 `opkg list-installed` 或新版 `apk info`）查清插件包与核心包的已安装版本，再直接对实际调用路径下的可执行文件运行 `-v` 或 `version`，确保页面配置指向的路径与刚升级好的二进制文件完全一致。

## 看懂 Release Changelog（变更日志）的四项安全读法

查清自己当前的双版本号后，在决定是否点击「升级」或「回退」前，应当学会在官方 GitHub Releases 页面或本站 [升级记录档案](/changelog/) 中快速提取四个关键信号，而不是闭眼点「Update」：

1. <strong>先看标签形态：`Latest` vs `Pre-release`（Alpha / Beta / RC）</strong>。带有 `Pre-release`、`alpha`、`beta` 标签的属于测试构建，可能引入新协议试验支持，但也伴随较高配置变动与闪退概率；主力生产设备应默认停留在正式稳定版（`Latest`），切勿轻易混用预览内核。
2. <strong>重点扫读 `Breaking Changes` / `Deprecated` / `Migration` 段落</strong>。特别是 [sing-box](/clients/sing-box/) 的次版本更新（如 `1.10 → 1.11`）或桌面端跨主版本升级（如 Clash Verge Rev `1.x → 2.x`），一旦 Changelog 出现「移除旧配置字段」「更改默认 DNS 行为」「重置服务模式」字样，升级前就必须先按 [安全回退指南](/guides/rollback/) 做好整目录配置备份，并用 [版本差异对比工具](/tools/version-diff/) 提前核对变动范围。
3. <strong>识别 `Security` 安全修复与仓库迁移公告</strong>。若更新日志标注修复了本地 API 越权、内存漏洞或依赖库 CVE，应安排在备份后尽快升级；若遇到项目更名（如 Mihomo Party 更名为 [Clash Party](/clients/clash-party/)）或仓库归档公告（如 [NekoBox for Android](/clients/nekobox-android/)），须以新归属或维护状态作为后续去留依据。
4. <strong>区分「客户端更新日志」与「上游内核更新日志」</strong>。客户端的 Release Notes 常常只写一句 `Bump mihomo to v1.19.2` 或 `Update sing-box core to 1.11.4`；如果你关心某个具体传输协议或路由规则 bug 是否修好，必须顺着链接再点进对应内核的官方发布日志核实，而不能只看外壳摘要。

## 常见版本号误读与「伪最新」识别清单

在核对版本号时，有三类极易引起误判的编号规则值得提前熟悉：

1. <strong>语义化版本号（SemVer）与日历版本号（CalVer）混用</strong>：[Mihomo](/clients/mihomo/)（如 `v1.19.2`）和 [sing-box](/clients/sing-box/)（如 `v1.11.4`）采用「主版本.次版本.修订号」语义体系，次版本跃迁往往伴随配置架构变化；而 `Xray-core`（如 `v25.1.30`）采用「年.月.日」日历编号，看到 `v25` 并不代表它比 `v1.19` 先进二十代，两者属于完全独立的项目计数体系。
2. <strong>同品牌跨平台版本号天然不同步</strong>：例如 [FlClash](/clients/flclash/)、[Karing](/clients/karing/) 或 sing-box 在 Windows、macOS、Android、iOS App Store 上受商店审核周期影响，同一天各平台最新版本号未必一致；核对兼容条件时，必须按「具体平台 + 具体版本号」分别对照 [兼容查询工具](/tools/compatibility/)。
3. <strong>升级前建立「四行版本基线记录」的留档习惯</strong>：每当你的多端代理环境运行在稳定可用的黄金状态时，随手在本地纯文本笔记里记下四行信息——操作系统与 CPU 架构、客户端完整版本号与安装包来源、当前生效内核版本号与编译标签、以及正常工作的订阅格式类别和配置目录备份位置。未来一旦某次升级触发闪退、服务异常或配置拒载，你就能凭这四行基线精准回退到已知稳定组合，而无需在断网状态下凭记忆盲目试错；需要对外求助时，也只需附上这份脱敏快照与核心报错行即可（严禁附带含 Token 的原始订阅链接，详见 [订阅隐私红线](/guides/import/)）。

建立起「查双版本号 → 验编译标签 → 读变更日志 → 备份后再更新」的习惯后，绝大多数突如其来的导入报错与升级断流都能在动手之前就被提前拦截。
