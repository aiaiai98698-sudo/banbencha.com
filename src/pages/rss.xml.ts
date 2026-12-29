import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '../lib/site-config';

interface FeedItem {
  title: string;
  path: string;
  description: string;
  pubDate: string;
  category: string;
}

const FEED_ITEMS: FeedItem[] = [
  {
    title: '机场客户端版本与兼容性完整指南：从操作系统、软件架构到内核与订阅格式（S++ 万字支柱）',
    path: '/research/client-compatibility/',
    description: '16 章独立万字研究支柱：涵盖操作系统、x86/x64/ARM64/MIPS 架构、Mihomo 与 sing-box 内核演进、订阅隐私与可复算资料覆盖研究。',
    pubDate: 'Tue, 29 Dec 2026 12:00:00 +0800',
    category: 'S++ 原创研究',
  },
  {
    title: 'Mihomo 与 sing-box 代理内核全面对比：配置语法、规则集与客户端选型',
    path: '/articles/mihomo-vs-sing-box/',
    description: '从 YAML 与严格 JSON 配置哲学、MRS 与 SRS 规则集、跨版本破坏性变更策略到路由器内存占用，系统拆解两大主流代理内核如何选择。',
    pubDate: 'Tue, 29 Dec 2026 11:30:00 +0800',
    category: '内核对比',
  },
  {
    title: '全平台代理客户端安装包架构选型：x64、ARM64 与 arm64-v8a 对照指南',
    path: '/articles/x64-vs-arm64-client-packages/',
    description: '覆盖 Windows、macOS、Android、Linux 与 OpenWrt 架构识别命令、错装报错特征与官方 SHA-256 校验方法。',
    pubDate: 'Tue, 29 Dec 2026 11:00:00 +0800',
    category: '架构选型',
  },
  {
    title: '机场订阅格式全解析：Clash YAML、sing-box JSON 与 Base64/URI 兼容边界',
    path: '/articles/subscription-formats-yaml-json-base64/',
    description: '拆解三大主流订阅文件结构、HTTP User-Agent 动态返回机制与公共在线订阅转换服务的隐私泄露风险。',
    pubDate: 'Tue, 29 Dec 2026 10:30:00 +0800',
    category: '订阅格式',
  },
  {
    title: '系统代理与 TUN 虚拟网卡模式区别：服务权限、终端转发与 DNS 排查',
    path: '/articles/tun-mode-vs-system-proxy/',
    description: '对比应用层系统代理与三层 TUN 虚拟网卡原理，解决 CLI 终端、WSL2、游戏转发与 Fake-IP 内网 DNS 冲突。',
    pubDate: 'Tue, 29 Dec 2026 10:00:00 +0800',
    category: '网络栈排障',
  },
  {
    title: '主流代理协议与内核版本支持对照：Shadowsocks、VMess、Trojan、VLESS Reality 与 Hysteria2',
    path: '/articles/proxy-protocols-vless-trojan-hysteria2-ss/',
    description: '梳理七大主流代理协议在原版 Clash、Mihomo、sing-box 与 Xray-core 中的版本边界与旧客户端丢节点排查。',
    pubDate: 'Tue, 29 Dec 2026 09:30:00 +0800',
    category: '协议矩阵',
  },
  {
    title: '从停更 Clash for Windows 平滑迁移至 Clash Verge Rev 与 sing-box 检查表',
    path: '/articles/cfw-to-mihomo-singbox-migration/',
    description: '提供旧配置导出、Parsers/Mixins 到全局覆写映射、旧服务模式卸载以及 Windows 7 老机器止损方案。',
    pubDate: 'Tue, 29 Dec 2026 09:00:00 +0800',
    category: '停更迁移',
  },
  {
    title: 'Clash 客户端与 Mihomo 内核的本质区别：版本、协议与实际影响',
    path: '/articles/clash-vs-mihomo-kernel/',
    description: '厘清图形客户端外壳与底层 Mihomo 代理内核的分工，解释为何只升界面不核对内核仍会遇到新协议无法识别。',
    pubDate: 'Mon, 28 Dec 2026 18:00:00 +0800',
    category: '内核解析',
  },
  {
    title: '如何准确识别当前使用的客户端版本与底层代理内核版本',
    path: '/articles/identify-client-version/',
    description: '覆盖 Clash Verge Rev、v2rayN、FlClash、v2rayNG、OpenClash 与 Shadowrocket 的双版本号核对步骤。',
    pubDate: 'Mon, 28 Dec 2026 17:00:00 +0800',
    category: '版本识别',
  },
  {
    title: '购前核查清单：如何验证机场套餐是否真正支持指定客户端与内核',
    path: '/articles/verify-client-compatibility/',
    description: '核查第三方订阅权限、订阅格式、新协议内核要求与多设备限制，避免付款后才发现不兼容。',
    pubDate: 'Mon, 28 Dec 2026 16:00:00 +0800',
    category: '购前核查',
  },
  {
    title: '月付与年付真实支出如何比较：首付、折算口径与预付风险',
    path: '/articles/monthly-vs-annual-cost/',
    description: '用首付现金流、真实月付资格与续费边界框架，避开“8 元/月伪月付”宣传陷阱。',
    pubDate: 'Mon, 28 Dec 2026 15:00:00 +0800',
    category: '消费决策',
  },
  {
    title: '不限时总流量与周期刷新套餐的本质区别：临界月用量与运营边界',
    path: '/articles/one-time-vs-recurring-plans/',
    description: '对比一次性总量池扣减与按月刷新清零机制，建立可复算临界月用量模型。',
    pubDate: 'Mon, 28 Dec 2026 14:00:00 +0800',
    category: '消费决策',
  },
  {
    title: '代理客户端与内核官方升级变更档案（Changelog）',
    path: '/changelog/',
    description: '按官方 Releases 持续记录主流客户端与 Mihomo / sing-box 内核的新增特性、修复与破坏性配置变更。',
    pubDate: 'Tue, 29 Dec 2026 12:30:00 +0800',
    category: '版本变更',
  },
  {
    title: '代理客户端与内核关系全景指南（S+ 技术支柱）',
    path: '/kernels/',
    description: '彻底厘清图形客户端外壳、底层代理内核、网络协议、订阅格式与操作系统网络接口五层架构关系。',
    pubDate: 'Tue, 29 Dec 2026 08:30:00 +0800',
    category: '技术支柱',
  },
  {
    title: '版本查选购依据、数据核验与商业独立性方法论',
    path: '/methodology/',
    description: '完整公开 79 家品牌核实快照口径、冲突冻结规则、未测试标注原则与推广独立性保障。',
    pubDate: 'Mon, 28 Dec 2026 12:00:00 +0800',
    category: '方法披露',
  },
];

function xmlEsc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = () => {
  const selfUrl = `${SITE_CONFIG.siteUrl}/rss.xml`;
  const itemsXml = FEED_ITEMS.map((item) => {
    const link = `${SITE_CONFIG.siteUrl}${item.path}`;
    return `    <item>
      <title>${xmlEsc(item.title)}</title>
      <link>${xmlEsc(link)}</link>
      <guid isPermaLink="true">${xmlEsc(link)}</guid>
      <pubDate>${item.pubDate}</pubDate>
      <category>${xmlEsc(item.category)}</category>
      <description>${xmlEsc(item.description)}</description>
    </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEsc(`${SITE_CONFIG.brandZh} ${SITE_CONFIG.brandEn} — 代理客户端版本兼容与消费研究`)}</title>
    <link>${SITE_CONFIG.siteUrl}/</link>
    <atom:link href="${selfUrl}" rel="self" type="application/rss+xml" />
    <description>${xmlEsc('版本查提供机场客户端版本查询、操作系统与处理器架构兼容性分析、Clash/Mihomo/sing-box 内核研究与 79 家透明套餐核验。')}</description>
    <language>zh-CN</language>
    <lastBuildDate>Tue, 29 Dec 2026 12:30:00 +0800</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
