## 安装前准备：适用版本与硬件架构三项预审

代理客户端安装失败、启动白屏或内核报错，绝大多数问题并非出在点击「下一步」的过程，而是安装前跳过了系统条件核对。开始下载前，请先确认以下三项前置信息（不同系统的精确命令可分别查阅 [Windows](/platform/windows/)、[macOS](/platform/macos/)、[Android](/platform/android/)、[iOS](/platform/ios/)、[Linux](/platform/linux/) 与 [路由器](/platform/router/) 平台专页）：

1. <strong>操作系统大版本是否达标</strong>：现代桌面端普遍以 Windows 10 (1809+) / 11、macOS 11+ 为基线，移动端以 Android 7.0+、iOS 14.0+ 为基线。若设备属于更早期旧系统，请先查看 [旧系统边界说明](/platform/legacy/)，切勿强装不兼容构建。
2. <strong>CPU 指令集架构是否匹配</strong>：桌面端严格区分 `x64 (amd64)` 与 `arm64 (aarch64)`；安卓端优先核对 `arm64-v8a` 与 `armeabi-v7a`；路由器则需精确匹配 `x86_64`、`aarch64`、`armv7` 或 `mipsel`。
3. <strong>是否存在旧版或冲突代理软件</strong>：如果设备上曾安装已停更的原版 Clash for Windows、旧版未卸载干净的虚拟网卡驱动，或同时开启了企业 VPN / 广告拦截 VPN，安装新客户端前务必先退出旧程序并关闭其系统代理与开机自启，避免端口（如 `7890`、`7897`、`10808`）抢占与路由表冲突。

## 官方渠道核验与文件完整性校验

代理软件掌握着整台设备的明文域名请求与订阅令牌，下载源的可信度直接决定整条链路的安全底线。<strong>严禁从搜索引擎竞价广告站、第三方「高速下载器」、陌生网盘或来历不明的群文件获取安装包。</strong>

| 平台渠道 | 官方真伪核验要点 | 完整性与签名检查动作 |
| :--- | :--- | :--- |
| <strong>GitHub Releases（桌面 / 安卓 / Linux）</strong> | 逐字核对仓库所有者与项目名（如本站 [客户端档案](/clients/) 与 [版本查询库](/versions/) 收录的已核验源，注意部分项目发生过官方更名或迁移，例如 Mihomo Party 现为 Clash Party、FlClash 现位于 `concord-net/FlClash`） | 下载后计算本地 SHA-256 哈希值（Windows 用 `Get-FileHash`，macOS/Linux 用 `shasum -a 256` 或 `sha256sum`），与官方 Release 页面校验文件逐位比对 |
| <strong>Apple App Store（iOS / macOS）</strong> | 必须核对商店页面中的「开发者（Developer）」英文注册名称与版本更新记录，警惕同名高仿应用 | 仅通过自己独立掌控的账号从官方 App Store 下载，绝不安装网页侧载或非官方企业签名 IPA |
| <strong>Google Play / F-Droid（安卓）</strong> | 核对包名（Application ID）与维护状态；特别留意已归档项目的历史警示（如原版 NekoBox 官方曾提醒其同名 Play 商店版本存在第三方控制风险） | 坚持单一渠道升级，避免不同签名渠道覆盖冲突；警惕索要通讯录、短信或无障碍权限的异常安装包 |

## 跨平台校验实操：SHA-256 哈希、GPG 与代码签名核验命令

只核对网页下载链接还不够——不稳定的代理镜像站、下载中途断流截断，甚至被劫持的第三方中转加速域名，都可能让你落盘的安装包与上游原始发布产物不一致。养成在双击运行前花 15 秒完成本地校验的习惯，可以把供应链投毒和安装包损坏挡在系统之外：

### 1. Windows PowerShell 哈希与数字签名检查

在 Windows 上无需安装任何第三方哈希计算工具，打开 PowerShell 切换到下载目录后，执行 `Get-FileHash .\installer.exe -Algorithm SHA256` 即可输出 64 位十六进制摘要，将其与官方 Release 页面附带的 `SHA256SUMS` 或摘要说明逐字比对（PowerShell 输出字母大写、部分项目文本为小写，比对时忽略大小写即可，但任何一位字符不符都必须立刻删除重下）。如果安装包宣称带有代码签名，可顺手执行 `Get-AuthenticodeSignature .\installer.exe | Format-List` 查看 `Status` 与 `SignerCertificate`：开源个人维护项目显示 `NotSigned` 属于常见常态（此时必须严格依赖官方渠道 + SHA-256 校验），但一旦出现 `HashMismatch` 或签名被吊销警告，说明文件在签名之后被修改过，应立刻中止安装。

### 2. macOS 终端哈希比对与 Gatekeeper 签名核实

在 macOS 上打开「终端」，对下载的 `.dmg` 安装镜像执行 `shasum -a 256 ./client.dmg` 与官方公布的校验值比对。将应用拖入 `/Applications` 后，可以进一步执行 `codesign -dv --verbose=4 /Applications/Client.app` 查看签名身份与 Team ID，并用 `spctl --assess --type execute -vv /Applications/Client.app` 检查系统 Gatekeeper 评估结果。需要冷静区分两种提示：大量优秀开源客户端并未向苹果付费购买开发者年费公证，因此首次打开会被系统的下载隔离属性拦截并提示「已损坏」或「无法验证开发者」——在已经逐位核对官方仓库与 SHA-256 哈希的前提下，按 [macOS 平台指南](/platform/macos/) 解除该应用的隔离属性属于常规步骤；反之，如果文件来源不明且无法核对哈希，绝不可盲目跳过系统拦截。

### 3. Linux 校验和自动比对与 GPG 签名验证

在 Linux 发行版中，如果官方 Release 同时提供了 `checksums.txt`（或 `.sha256` 文件），可把安装包与校验文件放在同一目录，运行 `sha256sum -c checksums.txt --ignore-missing`，终端明确回显 `OK` 方可视为完整无损。对于同时发布 `.asc` 或 `.sig` 分离签名的上游项目（尤其是独立代理内核或发行版仓库包），推荐先从项目官网或代码仓库主页导入维护者指纹公钥，再执行 `gpg --verify package.tar.gz.asc package.tar.gz` 确认返回 `Good signature`，从密码学层面排除整个下载页面连同校验文本被一并替换的极端风险。

## 标准化安装与启动后五项验收标志

完成下载与校验后，按平台标准流程执行安装（Windows 优先选 `.exe`/`.msi` 安装程序；macOS 将 `.app` 拖入 `/Applications` 并按官方规范处理 Gatekeeper；Linux 优先使用发行版原生 `.deb`/`.rpm`；Android 直接授权安装同源 APK）。安装完毕不要急着导入复杂规则，先核对以下<strong>五项安装成功验收标志</strong>：

1. <strong>界面正常渲染且无空白报错</strong>：主窗口菜单、设置页与代理页面均可正常切换，未出现 WebView2 / WebKit 白屏或无限转圈。
2. <strong>版本号与内核版本号清晰可读</strong>：在「设置 / 关于」界面确认前端客户端版本号，同时核对底层运行中的内核名称与版本号（如 Mihomo `v1.19.x` 或 sing-box `v1.11.x`）状态为「运行中」而非空白（查看路径详见 [版本识别教程](/articles/identify-client-version/)）。
3. <strong>本地监听端口就绪</strong>：日志或状态栏显示本地代理端口（例如混合端口 `7897` 或 SOCKS/HTTP 端口）已成功监听，无 `address already in use` 端口占用错误。
4. <strong>基础权限按需就位</strong>：若仅需浏览器代理，勾选「系统代理」后系统网络设置应能正确显示本地代理地址；若需 TUN 虚拟网卡，确认系统服务模式（Windows/Linux）、Helper 授权（macOS）或 `VpnService` / VPN 配置（Android/iOS）已通过系统弹窗确认。
5. <strong>空闲直连不受影响</strong>：尚未导入机场订阅或处于关闭代理状态时，常规直连网页访问与本地网络解析完全正常。

## 诊断端口冲突（7890 / 7897 / 10808）与残留后台进程

新客户端装好后最常见的一类「莫名连不上」或「核心起不来」，根源往往是默认本地代理端口（例如传统 Clash 的 `7890`、Clash Verge Rev 的 `7897`、v2rayN 的 `10808`/`10809`，以及外部控制端口 `9090`/`9097`）已被其他进程占满或被操作系统保留：

1. <strong>精准揪出占端口的进程而非盲猜重启</strong>：在 Windows 上运行 `netstat -ano | findstr :7897` 拿到末尾的 PID，再运行 `tasklist /FI "PID eq 对应PID"`（或在 PowerShell 中用 `Get-NetTCPConnection -LocalPort 7897` 结合 `Get-Process`）即可一眼看清是哪款旧代理内核、下载器还是本地开发工具占着端口。在 macOS 与 Linux 上，使用 `lsof -nP -iTCP:7897 -sTCP:LISTEN` 或 `ss -tulpn | grep 7897` 即可列出占用进程的名称、PID 与用户权限归属。
2. <strong>警惕 Windows 的 Hyper-V / WSL2 动态保留端口隐坑</strong>：不少开发者在 Windows 10/11 上遇到日志报错 `bind: An attempt was made to access a socket in a way forbidden by its access permissions`，查遍任务管理器却发现根本没有任何程序占用 `7897` 或 `7890`。这通常是启用 Hyper-V、Docker Desktop 或 WSL2 后，Windows NAT 服务把包含该端口的一整段区间划进了系统保留池。运行 `netsh interface ipv4 show excludedportrange protocol=tcp` 若看到目标端口落在某段区间内，只需在客户端设置里把混合监听端口改到未被排除的端口段（例如 `17897` 或 `27890`）即可立刻恢复，完全不需要卸载 WSL2 或重装系统。
3. <strong>清理脱离界面的僵尸内核进程</strong>：如果先前强制结束过图形客户端或发生异常崩溃，底层的 `mihomo`、`sing-box` 或 `xray` 进程可能仍作为孤儿进程留在后台死抓着端口和虚拟网卡。确认该进程确实属于已退出的旧客户端后，再通过任务管理器、`kill` 命令或停止对应后台服务将其彻底结束，随后重新启动新客户端。

## 从已停更旧客户端（如原版 CFW）无残留干净迁移

如果你正准备告别早已停止维护的原版 Clash for Windows 或其他老旧代理工具，切忌直接把安装文件夹删掉了事——旧软件写入操作系统的代理开关、特权后台服务与虚拟网卡驱动并不会随删除主程序自动消失，反而会持续干扰新装的 [Clash Verge Rev](/clients/clash-verge-rev/)、[FlClash](/clients/flclash/) 或 [Clash Party](/clients/clash-party/)。请按以下四步执行无残留迁移：

1. <strong>按序关停旧客户端的三层接管</strong>：先打开旧客户端界面，依次关闭「系统代理（System Proxy）」「TUN 模式」和「开机自启」，如果启用过服务模式（Service Mode），务必在旧软件的服务管理界面中点击「卸载服务（Uninstall）」，等待提示卸载成功后再完整退出托盘程序。
2. <strong>复核系统代理注册表与终端环境变量</strong>：在 Windows 上打开「设置 → 网络和 Internet → 代理」，确认手动代理服务器处于关闭状态，必要时核查注册表 `HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings` 下的 `ProxyEnable` 是否已归零、`ProxyServer` 是否无旧端口残留；同时在终端检查系统环境变量中是否曾手工写入过 `HTTP_PROXY`、`HTTPS_PROXY` 或 `ALL_PROXY` 并将其清除。在 macOS 上可通过 `networksetup -getwebproxy Wi-Fi`、`networksetup -getsecurewebproxy Wi-Fi` 与 `networksetup -getsocksfirewallproxy Wi-Fi` 确认所有常用网络接口的代理项均已显示 `Enabled: No`。
3. <strong>清点残留系统服务与虚拟网卡</strong>：Windows 用户可在管理员终端用 `sc query state= all` 排查是否残留历史 `clash-core-service` 等旧服务项，并在设备管理器「网络适配器」中确认无旧版遗留的异常虚拟网卡；macOS 用户可留意 `/Library/LaunchDaemons` 与 `/Library/PrivilegedHelperTools` 中是否遗留已卸载旧软件的特权助手配置（操作前务必确认归属名称，勿误删其他正常软件组件）。
4. <strong>只迁移干净资产，绝不整目录硬搬配置</strong>：迁移前只需妥善备份自己手写的自定义分流规则片段，并准备从机场后台重新获取适配现代内核的订阅链接；切忌把旧版原版 Clash 时代遗留的整份 `config.yaml` 或旧版覆写脚本直接塞进现代 Mihomo 客户端，否则陈旧的 `dns` 与 `tun` 参数写法极易触发新内核配置冲突。

## 首次配置、开机自启与干净卸载的最小干扰规范

很多读者在刚装好客户端的几分钟内，会一次性把「开机自启」「静默启动」「服务模式」「TUN 模式」和「系统代理」全部打开。这种一步到位的做法隐藏着很高的排障成本：一旦首次配置尚未验证通过，下次重启电脑就可能出现开机直接断网且看不出是哪一个环节接管了路由。建议采用<strong>分阶段渐进启用</strong>：

1. <strong>阶段一：先跑通基础系统代理</strong>。保持开机自启与 TUN 关闭，先导入一份合法订阅并确认浏览器网页、国内直连和常用应用均可正常访问。
2. <strong>阶段二：按真实需要开启 TUN 与服务模式</strong>。只有当你确实需要接管终端命令、开发工具、游戏客户端或不遵循系统代理的桌面软件时，再启用虚拟网卡；同时在对应平台检查防火墙和 DNS 冲突。
3. <strong>阶段三：确认连续稳定后再开开机自启</strong>。确保关闭客户端后系统网络能够自动恢复直连，没有代理地址残留，再勾选开机启动。
4. <strong>更换客户端时的干净退场动作</strong>：未来若从旧软件迁移到新软件，务必按顺序执行「关闭系统代理 → 关闭 TUN 并卸载后台服务 → 取消开机自启 → 退出进程 → 再卸载主程序」，切忌在服务模式仍运行的状态下直接暴力删除安装目录，否则残留的虚拟网卡和系统服务会持续干扰新客户端。

## 安装后零泄露冒烟验收清单（无需导入私人订阅）

在尚未导入任何个人机场订阅链接、零隐私凭证暴露的前提下，你就可以先通过一套简短的本地冒烟测试，验证刚刚装好的客户端本体是否完全健康：

1. <strong>本地控制与日志通路检查</strong>：打开客户端内置日志面板，切换至 Info 级别，确认内核已正常输出初始化日志且无持续刷屏的权限拒绝（`permission denied`）或缺少文件报错。
2. <strong>本地代理端口环回直连验证</strong>：在不导入外部节点、仅保留默认直连规则的状态下，在终端执行一次经由本机监听端口访问常规国内公开站点的轻量请求（例如 `curl -I --proxy http://127.0.0.1:7897 https://www.baidu.com` 或对应实际监听端口），如果能够正常收到 HTTP 响应头，即可证明「应用 → 本地代理监听端口 → 内核路由引擎 → 系统直连网卡」整条本地基础链路已经打通。
3. <strong>系统代理切换可逆性测试</strong>：先在客户端勾选「系统代理」，确认操作系统网络面板里准确出现了对应的本地监听地址与端口；随后取消勾选并彻底退出客户端，再次核对系统网络面板已自动清空代理设置且常规网页直连不受影响。通过这一项验证后，再放心地进入下一步订阅导入。

## 常见安装报错对照与安全恢复路径

遇到安装或首次启动异常时，对照下表定向处置，避免反复盲目卸载重装把配置目录弄乱：

| 常见报错现象 | 高概率根因 | 对应处置动作 |
| :--- | :--- | :--- |
| Windows 双击无反应或窗口纯白屏 | 缺少 Microsoft Edge WebView2 Runtime 或架构选错 | 补装微软官方 Evergreen WebView2 运行时，核对 `x64` vs `ARM64` |
| 启动后提示「找不到内核」或核心秒退 | 被 Defender 或安全软件静默隔离，或便携包未包含核心文件 | 在安全软件保护历史中核查是否误报拦截；核对安装包是否属于 `SelfContained`/含核发行版 |
| macOS 提示「应用已损坏」 | 下载隔离属性 `quarantine` 拦截了未公证的开源应用 | 先核对 SHA-256 确认官方真身，再按 [macOS 指南](/platform/macos/) 解除隔离属性 |
| Android 提示「软件包与现有应用冲突」 | 跨渠道混装（如 GitHub 版覆盖 F-Droid/Play 版）导致签名不一致 | 先备份订阅地址，卸载旧版本后再装目标渠道 APK |
| 端口冲突报错 `bind: address already in use` | 后台残留了旧版代理进程或 Hyper-V/WSL2 保留端口区间冲突 | 结束旧进程、排查排除端口段，或在设置中更改客户端混合监听端口 |

> <strong>安全清理与回滚原则</strong>：如果某次升级或全新安装导致本机无法联网，第一步应立即在系统网络设置中关闭残留的「手动 HTTP/SOCKS 代理」并停用虚拟网卡，恢复基础直连；若需从有问题的新版本退回先前的稳定版本，请先完整备份本地配置目录，再严格遵循 [安全回退指南](/guides/rollback/) 操作。验收全部通过后，即可前往 [订阅导入指南](/guides/import/) 完成配置接入。
