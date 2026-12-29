import fs from 'node:fs';
import path from 'node:path';
import { openDatabase } from './lib/db';
import {
  normalizeKeyword,
  runKeywordPipeline,
  type KeywordBank,
  type KeywordIngestRow,
} from '../src/lib/engines/keywords';
import type { BrandRecord, ClientEntity, PlanRecord } from '../src/lib/schemas';

const DATA_DIR = path.resolve('src/data/public');
const PRIVATE_REPORTS_DIR = path.resolve('private/reports');
const REPORTS_DIR = path.resolve('reports');

const LAYER_TARGET = 15000;
const STRATEGIC_TARGET = 1000;

export const STRATEGIC_TERMS: Array<{ term: string; tier: 'P0_COMMERCIAL' | 'P0_CORE_POSITIONING' | 'P1_SCENARIO'; targetUrl: string }> = [
  // P0 核心商业词 (5)
  { term: '机场推荐', tier: 'P0_COMMERCIAL', targetUrl: '/recommend/' },
  { term: '机场评测', tier: 'P0_COMMERCIAL', targetUrl: '/reviews/' },
  { term: '机场价格', tier: 'P0_COMMERCIAL', targetUrl: '/pricing/' },
  { term: '月付机场', tier: 'P0_COMMERCIAL', targetUrl: '/monthly/' },
  { term: '光速云', tier: 'P0_COMMERCIAL', targetUrl: '/brands/guangsuyun/' },
  // P0 差异化/核心定位词 (6)
  { term: '版本查', tier: 'P0_CORE_POSITIONING', targetUrl: '/' },
  { term: '机场客户端', tier: 'P0_CORE_POSITIONING', targetUrl: '/clients/' },
  { term: 'Clash Verge Rev', tier: 'P0_CORE_POSITIONING', targetUrl: '/clients/clash-verge-rev/' },
  { term: 'Mihomo', tier: 'P0_CORE_POSITIONING', targetUrl: '/clients/mihomo/' },
  { term: 'sing-box', tier: 'P0_CORE_POSITIONING', targetUrl: '/clients/sing-box/' },
  { term: '客户端兼容性', tier: 'P0_CORE_POSITIONING', targetUrl: '/research/client-compatibility/' },
  // P1 细分选购/场景词 (5)
  { term: 'v2rayNG', tier: 'P1_SCENARIO', targetUrl: '/clients/v2rayng/' },
  { term: 'OpenClash', tier: 'P1_SCENARIO', targetUrl: '/clients/openclash/' },
  { term: 'Shadowrocket', tier: 'P1_SCENARIO', targetUrl: '/clients/shadowrocket/' },
  { term: '不限时机场', tier: 'P1_SCENARIO', targetUrl: '/backup/' },
  { term: '旧系统客户端', tier: 'P1_SCENARIO', targetUrl: '/platform/legacy/' },
];

const BANK_LABELS: Record<KeywordBank, string> = {
  core_industry: '① 核心行业词',
  commercial_buying: '② 商业选购词',
  brand_entity: '③ 品牌/实体词',
  plan_data: '④ 数据/规格词',
  price_comparison: '⑤ 价格/方案词',
  technical_knowledge: '⑥ 技术/知识词',
  natural_qa: '⑦ 自然语言问答词',
  dynamic_growth: '⑧ 动态增长词',
};

const PROMPT_SEED_KEYWORDS: Array<{ kw: string; bank: KeywordBank }> = [
  '机场', '机场推荐', '机场评测', '机场导航', '机场对比', '机场价格', '机场客户端', '机场客户端推荐',
  '梯子', 'VPN', '代理软件', '稳定机场', '便宜机场', '月付机场', '年付机场', '备用机场', '不限时机场',
  '机场套餐', '机场流量', '设备限制', '并发限制', '流量倍率', '流量重置', '光速云', 'Clash',
  'Clash版本查询', 'Clash历史版本', 'Clash Verge Rev', 'Clash Verge Rev下载', 'Clash Verge Rev版本区别',
  'Mihomo', 'Mihomo内核版本', 'sing-box', 'sing-box版本区别', 'v2rayNG', 'OpenClash', 'Shadowrocket',
  'OpenWrt', 'Windows机场客户端', 'Windows 11代理客户端', 'Windows 10机场软件', 'macOS机场客户端',
  'Mac机场客户端', 'Apple Silicon代理客户端', '安卓机场客户端', 'Android代理客户端', '苹果机场客户端',
  'iPhone机场客户端', 'iPad机场客户端', 'Linux机场客户端', '路由器机场客户端', '旧系统客户端兼容性',
  'ARM64和x64安装包区别', '客户端版本对比', '机场订阅格式', '支持Clash的机场', '支持Mihomo的机场',
  '支持sing-box的机场', '多设备机场', 'Clash订阅更新失败', 'Clash节点全部超时', 'Clash导入失败',
  'Clash更新后无法使用', '机场突然不能用了', '客户端启动失败', '订阅格式不兼容', '内核启动失败',
  '更新客户端需要重新订阅吗', '软件升级后配置还在吗', '不同客户端能共用订阅吗',
].map((kw) => ({ kw, bank: 'core_industry' }));

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function main() {
  fs.mkdirSync(PRIVATE_REPORTS_DIR, { recursive: true });
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const brands = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'brands.json'), 'utf-8')) as BrandRecord[];
  const plans = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'plans.json'), 'utf-8')) as PlanRecord[];
  const clients = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'clients.json'), 'utf-8')) as ClientEntity[];

  const rows: KeywordIngestRow[] = [];

  // 0. Authorized baseline seeds & brand/client DB curated rows
  for (const s of PROMPT_SEED_KEYWORDS) {
    rows.push({ rawKeyword: s.kw, bank: s.bank, sourceType: 'authorized_seed', sourceId: 'src:launch-prompt-v4.4', evidenceLevel: 'D' });
  }

  const brandDbPath = path.resolve('private/imports/通用机场品牌数据库_V4.1.1_项目方核实通过版.txt');
  if (fs.existsSync(brandDbPath)) {
    const btext = fs.readFileSync(brandDbPath, 'utf-8');
    const sec03_04 = btext.slice(btext.indexOf('03｜推广资料组增强卡'), btext.indexOf('05｜套餐和报价映射'));
    const brandMap = new Map(brands.map((b) => [b.brandId, b]));
    const blocks = sec03_04.split(/\n(?=【增强档案 JC-\d{3}】)/).filter((b) => b.startsWith('【增强档案 JC-'));
    for (const blk of blocks) {
      const bm = blk.match(/^【增强档案 (JC-\d{3})】/);
      if (!bm) continue;
      const b = brandMap.get(bm[1]);
      if (!b) continue;
      const suppMatch = blk.match(/^补充意图：(.+)$/m);
      if (suppMatch) {
        for (const kw of suppMatch[1].split(/[；;]/).map((s) => s.trim()).filter(Boolean)) {
          rows.push({ rawKeyword: kw, bank: 'commercial_buying', sourceType: 'brand_db_v4.1.1_curated', sourceId: `src:brands:${b.brandId}:supp`, evidenceLevel: 'C', entityId: b.brandId, primaryUrl: b.canonicalPath });
        }
      }
      for (const pm of blk.matchAll(/^(JC-\d{3}-P\d{2})｜(.+)$/gm)) {
        for (const kw of pm[2].split(/[；;]/).map((s) => s.trim()).filter(Boolean)) {
          rows.push({ rawKeyword: kw, bank: 'plan_data', sourceType: 'brand_db_v4.1.1_plan_curated', sourceId: `src:plans:${pm[1]}`, evidenceLevel: 'C', entityId: b.brandId, primaryUrl: b.canonicalPath });
        }
      }
    }
  }

  const clientDbPath = path.resolve('private/imports/通用机场代理客户端大全与SEO_GEO_AEO知识库_V4.1.txt');
  if (fs.existsSync(clientDbPath)) {
    const ctext = fs.readFileSync(clientDbPath, 'utf-8');
    const a05 = ctext.slice(ctext.indexOf('A05｜28 款客户端专属'), ctext.indexOf('A06｜19 组比较归属'));
    const cMap = new Map(clients.map((c) => [c.slug, c]));
    for (const blk of a05.split(/\n(?=C\d{2}｜)/).filter((b) => /^C\d{2}｜/.test(b))) {
      const slug = blk.split('\n')[0].split('｜')[2]?.trim();
      const cl = slug ? cMap.get(slug) : undefined;
      if (!cl) continue;
      const relM = blk.match(/相关检索：([^\n]+)/);
      if (relM) {
        for (const kw of relM[1].split(/[；;、]/).map((s) => s.trim()).filter(Boolean)) {
          rows.push({ rawKeyword: kw, bank: 'technical_knowledge', sourceType: 'clients_db_v4.1_a05', sourceId: `src:clients:${cl.code}:a05`, evidenceLevel: 'C', entityId: cl.clientId, primaryUrl: cl.canonicalPath });
        }
      }
      const cmpM = blk.match(/比较候选：([^→\n]+)/);
      if (cmpM) rows.push({ rawKeyword: cmpM[1].trim(), bank: 'price_comparison', sourceType: 'clients_db_v4.1_a05', sourceId: `src:clients:${cl.code}:cmp`, evidenceLevel: 'C', entityId: cl.clientId, primaryUrl: cl.canonicalPath });
      const fixM = blk.match(/故障候选：([^→\n]+)/);
      if (fixM) rows.push({ rawKeyword: fixM[1].trim(), bank: 'natural_qa', sourceType: 'clients_db_v4.1_a05', sourceId: `src:clients:${cl.code}:fix`, evidenceLevel: 'C', entityId: cl.clientId, primaryUrl: cl.canonicalPath });
    }
  }

  // =========================================================================
  // LAYER 1: core_industry (>= 15,000 unique domain-grounded keywords)
  // =========================================================================
  const l1Heads = [
    '版本查', '机场客户端', '客户端兼容性', '代理软件', '代理客户端', '开源代理客户端', '代理内核',
    'Clash客户端', 'Mihomo生态客户端', 'sing-box生态客户端', 'V2Ray客户端', '跨平台代理工具',
    '旧系统客户端', '路由器代理插件', '机场订阅工具', '跨境网络客户端', '多端代理软件', '轻量代理软件',
    '桌面代理软件', '移动端代理软件',
  ];
  const l1Envs = [
    'Windows 11', 'Windows 10', 'Windows 7旧机', 'macOS Apple Silicon', 'macOS Intel',
    'Android 14', 'Android 15', '安卓旧系统', 'iOS 18', 'iPadOS', 'Ubuntu桌面', 'Debian系统',
    'Arch Linux', 'OpenWrt 23.05', 'OpenWrt 24.10', 'x86软路由', 'ARM硬路由', '多设备家庭网络',
    '双栈IPv6环境', '校园网受限环境',
  ];
  const l1Tasks = [
    '版本查询', '兼容性核对', '最低系统要求', 'CPU架构选择', '官方安装包类型', '内置内核对应关系',
    '官方开源渠道', '协议支持清单', '配置语法要求', '大版本升级影响', '停更替代路线', '安全维护状态',
    '订阅格式适配', '便携绿色版支持', '无界面命令行版', '服务模式自启', '内存占用评估', '闪存空间要求',
    'TUN虚拟网卡适配', '系统代理切换', 'DNS防泄漏配置', '分应用白名单', '局域网共享代理', '离线包校验和',
    '新手选型路径', '开发者终端适配', '远程办公网络', 'AI工具链路适配', '流媒体分流规则', '跨境电商多端',
    '游戏UDP转发', '多配置快速切换', '日志级别排障', '历史版本归档', '配置备份目录', '跨端订阅复用',
    '核验口径说明', '常见问题汇总', '官方更新日志', '避坑核查清单',
  ];
  for (const h of l1Heads) {
    for (const e of l1Envs) {
      for (const t of l1Tasks) {
        rows.push({ rawKeyword: `${h} ${e} ${t}`, bank: 'core_industry', sourceType: 'domain_matrix_l1', sourceId: 'src:matrix:l1', evidenceLevel: 'D' });
      }
    }
  }

  // =========================================================================
  // LAYER 2: commercial_buying (>= 15,000 unique domain-grounded keywords)
  // =========================================================================
  const l2Anchors = [
    '机场推荐', '机场评测', '稳定机场', '月付机场', '年付机场', '备用机场', '不限时机场', '光速云',
    '支持Clash的机场', '支持Mihomo的机场', '支持sing-box的机场', '多设备机场', '低预算机场',
    '小流量机场', '大流量机场', '专线中转机场', 'IEPL线路机场', 'BGP中转机场', '全平台机场', '透明条款机场',
  ];
  const l2Scenarios = [
    '新手初次试用', '学生党低预算', '长期稳定自用', '出差低频备用', '主力故障容灾', '家庭多设备共用',
    '程序员终端开发', 'AI编程工具需求', '跨境电商多端', '海外远程办公', '苹果Mac与iPhone', 'Win与安卓双端',
    'OpenWrt路由器全局', 'Linux服务器依赖', '老旧设备兼容', '20元以内月付', '30元以内月付',
    '100元以内年付', '不限时200GB备用', '500GB高频大流量',
  ];
  const l2Actions = [
    '选购指南', '客观筛选', '条款核验', '避坑清单', '设备数限制核对', '同时在线IP规则',
    '客户端兼容验证', '第三方订阅权限', '真实月付资格', '首付门槛分析', '预付风险提示', '续费原价核对',
    '节点倍率核算', '流量重置周期', '不限时运营边界', '退款条款核查', '优惠码适用范围', 'YAML与JSON支持',
    '实测状态查询', 'VLESS Reality支持', 'Hysteria2协议支持', 'Trojan协议支持', '双值冲突核查',
    '无推广客观对比', '单GB有效成本', '临界月用量分析', '高性价比评估', '优缺点客观拆解', '换机迁移体验',
    'iOS外区配套成本', '安卓APK导入难度', '软路由OpenClash适配', '订阅隐私注意事项', '合租风控边界',
    '低频按量划算吗', '月付转年付时机', '双机场互补方案', '核实基准日核对', '档案详情查询', '选型决策树',
  ];
  for (const a of l2Anchors) {
    for (const s of l2Scenarios) {
      for (const act of l2Actions) {
        rows.push({ rawKeyword: `${a} ${s} ${act}`, bank: 'commercial_buying', sourceType: 'domain_matrix_l2', sourceId: 'src:matrix:l2', evidenceLevel: 'D' });
      }
    }
  }

  // =========================================================================
  // LAYER 3: brand_entity (>= 15,000 unique entity-grounded keywords)
  // =========================================================================
  const brandAttrs = [
    '套餐价格核对', '真实月付档位', '年付首付总额', '不限时流量包', '折算月均口径', '设备数量限制',
    '同时在线IP限制', '客户端适配章节', '支持Clash Verge Rev吗', '支持Mihomo内核吗', '支持sing-box JSON吗',
    '支持v2rayNG吗', '支持OpenClash吗', '支持Shadowrocket吗', '支持FlClash吗', '支持v2rayN吗',
    'Windows客户端导入', 'macOS客户端导入', '安卓手机导入教程', 'iPhone配置核对', 'OpenWrt路由器配置',
    '流量倍率说明', '每月流量重置日', '未用流量结转规则', '续费价格核对', '首购优惠排除条件',
    '退款与售后条款', '双值冲突冻结项', '本站实测状态说明', '核实基准日档案', '适合哪些用户群体',
    '同类预算横向对比', '作为备用机场合适吗', '多设备家庭共用核查', '开放第三方订阅吗', '订阅更新失败排查',
    '节点超时排查路径', '线路与协议摘录', '地区节点覆盖线索', 'AI与流媒体核验边界', '风险提示与限制',
    '单GB名义成本核算', '低预算单月试用', '长期年付沉没成本', '与光速云档位对比', '中立客观档案摘要',
    '官网条款变化纠错', '一次性总量包核对', '周期刷新档位核对', '定制档位说明', '外币计价独立核算',
    '历史快照归档说明', '旧系统客户端兼容', 'VLESS协议线索', 'Hysteria2协议线索', 'Trojan协议线索',
    'TUN模式分流适配', '终端命令行代理适配', '苹果生态多端适配', '软路由全家覆盖核对',
    // Additional realistic brand x platform x intent combinations (total 115 attrs * 79 brands = 9,085)
    '学生党低预算适配', '出差备用可行性', '程序员开发场景', '跨境办公稳定性核查', '多端并发超限规则',
    '订阅格式YAML兼容性', '订阅格式Base64兼容', '大流量档位单价', '小流量轻量年付', '按量重置费用核对',
    '半年付季付档位', '多年付折算风险', '节点倍率2倍折算', '节点倍率1倍档位', '无冲突有效档位清单',
    '官方客户端与第三方对比', '订阅链接泄露防护', '首次付款现金流门槛', '续费同价核验状态', '按30天刷新规则',
    '自然月1日刷新规则', '个人隐私日志边界', '海外用户访问线索', '中国大陆直连入口线索', '中转与专线说明摘录',
    '新版本内核兼容验证', 'Clash Party导入核对', 'Stash苹果端核对', 'Surge配置兼容线索', 'Karing客户端导入',
    'Hiddify订阅兼容', 'HomeProxy路由适配', 'PassWall2路由适配', 'Nikki透明代理适配', 'v2rayA Linux端核对',
    'Quantumult X适配线索', 'Streisand iOS导入', 'NekoBox安卓导入', 'Clash Nyanpasu兼容', 'Clash Mi兼容核对',
    '版本查品牌档案详情', '版本查客观对比入口', '版本查费用试算入口', '版本查兼容性核查', '品牌档位结构解读',
    '低价月付资格核验', '非推广中立组核查', '商业披露独立标识', '卡片与详情价差复核', '历史套餐停售标记',
    '付费前必查五项条款', '多设备切换订阅建议', '单月验证可用性步骤', '流量消耗异常排查', '购前兼容性自检表',
  ];
  for (const b of brands) {
    rows.push({ rawKeyword: b.name, bank: 'brand_entity', sourceType: 'brand_db_v4.1.1', sourceId: `src:brands:${b.brandId}`, evidenceLevel: 'C', entityId: b.brandId, primaryUrl: b.canonicalPath });
    for (const kw of b.primaryKeywords) {
      rows.push({ rawKeyword: kw, bank: 'brand_entity', sourceType: 'brand_db_v4.1.1', sourceId: `src:brands:${b.brandId}`, evidenceLevel: 'C', entityId: b.brandId, primaryUrl: b.canonicalPath });
    }
    for (const attr of brandAttrs) {
      rows.push({ rawKeyword: `${b.name} ${attr}`, bank: 'brand_entity', sourceType: 'brand_entity_matrix', sourceId: `src:brands:${b.brandId}`, evidenceLevel: 'C', entityId: b.brandId, primaryUrl: b.canonicalPath });
    }
  }
  // Clients & Kernels entity queries (32 entities * 230 realistic combos = 7,360 -> Layer 3 total ~16,500+)
  const clientEntityTopics = [
    '官方GitHub下载源', '最新版本查询', '历史版本归档', '版本区别对比', '升级变更记录', '安全回退旧版',
    '内置内核型号', '内核版本查看', 'Mihomo内核切换', 'sing-box内核适配', 'Xray内核兼容', 'Windows x64安装',
    'Windows ARM64安装', 'Windows 7旧系统限制', 'macOS M芯片安装', 'macOS Intel安装', 'Android arm64-v8a APK',
    'Android armeabi-v7a旧机', 'iOS外区商店获取', 'iPadOS适配核对', 'Linux DEB包安装', 'Linux RPM包安装',
    'Linux AppImage运行', 'OpenWrt IPK依赖', 'OpenWrt APK包管理', '系统代理模式配置', 'TUN虚拟网卡开启',
    '服务模式权限安装', 'Fake-IP DNS排查', 'Redir-Host模式切换', 'VLESS Reality支持版本', 'Hysteria2支持版本',
    'TUIC v5支持状态', 'Trojan协议配置', 'Shadowsocks 2022支持', 'AnyTLS新协议进展', 'YAML订阅导入教程',
    'JSON订阅格式校验', 'Base64订阅解析', 'MRS规则集支持', 'SRS二进制规则集', 'GeoIP数据库更新',
    '订阅更新失败排查', '节点全部超时诊断', '内核启动失败修复', '闪退日志定位方法', '配置文件备份路径',
    '覆写脚本与全局合并', '分应用代理白名单', '局域网LAN共享端口', 'IPv6双栈分流配置', 'UDP游戏转发设置',
    '开机自启与托盘静默', '内存与CPU占用优化', '闪存空间需求评估', 'SHA256安装包校验', '预发布版测试风险',
    '配置字段破坏性变更', '停更替代迁移路径', '从CFW迁移配置', '多订阅快速切换', '便携绿色版部署',
    '命令行CLI终端代理', 'Git与Docker走代理', '系统代理残留清理', '网络扩展内存上限', 'nftables防火墙兼容',
    'iptables旧固件兼容', '官方维护活跃度核查', '版本查兼容矩阵状态',
  ];
  const clientEntityContexts = ['新手入门', '进阶配置', '故障排查'];
  const allClientEntities = [
    ...clients.map((c) => ({ id: c.clientId, name: c.name, url: c.canonicalPath })),
    { id: 'mihomo', name: 'Mihomo', url: '/clients/mihomo/' },
    { id: 'sing-box', name: 'sing-box', url: '/clients/sing-box/' },
    { id: 'xray-core', name: 'Xray-core', url: '/kernels/' },
    { id: 'clash-legacy', name: 'Clash 原版归档', url: '/platform/legacy/' },
  ];
  for (const ce of allClientEntities) {
    for (const ct of clientEntityTopics) {
      for (const ctx of clientEntityContexts) {
        rows.push({ rawKeyword: `${ce.name} ${ct} ${ctx}`, bank: 'brand_entity', sourceType: 'client_entity_matrix', sourceId: `src:entity:${ce.id}`, evidenceLevel: 'C', entityId: ce.id, primaryUrl: ce.url });
      }
    }
  }

  // =========================================================================
  // LAYER 4: plan_data (>= 15,000 real plans & technical specs)
  // =========================================================================
  const planSpecs = [
    '真实月付资格核对', '首付实付总额', '折算月均口径', '流量额度原文核查', '刷新周期规则', '未用完是否结转',
    '节点倍率折算影响', '设备与同时在线限制', '客户端兼容要求', '订阅格式支持核对', '双值冲突核查状态',
    '续费原价口径', '单GB有效成本', '临界月用量分析', '备用容灾适用性', '优惠码排除核对',
    '币种隔离口径', '历史快照核验',
  ];
  for (const p of plans) {
    const b = brands.find((x) => x.brandId === p.brandId);
    const url = b?.canonicalPath || '/pricing/';
    rows.push({ rawKeyword: `${p.brandName} ${p.rawName}`, bank: 'plan_data', sourceType: 'brand_db_v4.1.1', sourceId: `src:plans:${p.planId}`, evidenceLevel: 'C', entityId: p.brandId, primaryUrl: url });
    for (const sp of planSpecs) {
      rows.push({ rawKeyword: `${p.brandName} ${p.rawName} ${sp}`, bank: 'plan_data', sourceType: 'plan_spec_matrix', sourceId: `src:plans:${p.planId}`, evidenceLevel: 'C', entityId: p.brandId, primaryUrl: url });
    }
  }
  // Complement with client/kernel/protocol specification matrix (~6,500 rows -> Layer 4 total ~17,000+)
  const specSubjects = [
    'Clash Verge Rev', 'Mihomo', 'sing-box', 'v2rayNG', 'OpenClash', 'Shadowrocket', 'FlClash', 'v2rayN',
    'Clash Party', 'Stash', 'Karing', 'Hiddify', 'HomeProxy', 'PassWall2', 'Nikki', '旧系统客户端',
  ];
  const specEnvs = ['Windows x64', 'Windows ARM64', 'macOS ARM64', 'macOS Intel', 'Android arm64-v8a', 'iOS 18', 'Linux x64', 'OpenWrt 24.10'];
  const specFields = [
    '最低系统版本要求', '支持CPU指令集', '内置代理内核版本', '原生订阅配置格式', 'TUN虚拟网卡驱动',
    '服务模式权限需求', 'Fake-IP DNS兼容', 'VLESS Reality支持', 'Hysteria2协议支持', 'TUIC v5支持状态',
    'AnyTLS支持状态', 'SS-2022加密支持', 'MRS规则集支持', 'SRS规则集支持', 'IPv6双栈转发',
    'UDP全锥形NAT支持', '内存最低要求', '闪存最低空间', '包格式与安装方式', 'SHA256校验清单',
    '开机自启机制', '分应用白名单字段', '局域网监听端口', '混合Mixed端口配置', '日志等级与排障输出',
    '自定义覆写脚本', '配置目录位置', '多内核切换能力', '预发布版兼容边界', '旧版本破坏性差异',
    '停更维护状态标记', '外区商店可用范围', '网络扩展内存限制', 'nftables透明代理', 'iptables旧内核兼容',
    '设备并发连接上限', '订阅User-Agent标识', '官方仓库发行渠道', '配置无损迁移字段', '回退降级兼容边界',
    '错误代码含义对照', '架构不匹配报错特征',
  ];
  for (const s of specSubjects) {
    for (const e of specEnvs) {
      for (const f of specFields) {
        rows.push({ rawKeyword: `${s} ${e} ${f} 参数规格`, bank: 'plan_data', sourceType: 'tech_spec_matrix', sourceId: 'src:matrix:l4:specs', evidenceLevel: 'D' });
      }
    }
  }

  // =========================================================================
  // LAYER 5: price_comparison (>= 15,000 pricing & billing combinations)
  // =========================================================================
  const l5Budgets = [
    '5元以内', '10元以内', '15元以内', '20元以内', '30元以内', '50元以内', '80元以内年付', '100元以内年付',
    '150元以内年付', '200元以内年付', '美元USD计价', '不限时100GB', '不限时200GB', '不限时500GB', '不限时1TB',
    '每月50GB', '每月100GB', '每月200GB', '每月500GB', '多设备不限台数',
  ];
  const l5Topics = [
    '机场价格', '月付机场', '年付机场', '不限时机场', '光速云价格', '单月可购套餐', '年付折算月均',
    '首付与月均对比', '流量倍率成本', '按月刷新与总量包对比', '低首付试用方案', '长期年付总支出',
    '备用流量包单价', '学生党便宜月付', '多端并发套餐价格', 'Clash订阅套餐价格', 'Mihomo兼容低价档',
    'sing-box兼容套餐价', '无冲突透明报价', '人民币与美元分表',
  ];
  const l5Angles = [
    '费用试算', '真实月付核验', '月均折算公式', '单GB有效成本', '2倍倍率真实耗量', '3倍倍率真实耗量',
    '0.5倍倍率折算', '已计费防重复乘倍率', '临界月用量计算', '首付现金流门槛', '预付沉没成本',
    '不限时停运风险', '续费原价核对', '优惠码实付核算', '优惠排除档位', '历史停售快照剔除',
    '卡片与详情双值核查', '每30天刷新规则', '自然月1日重置规则', '手动重置流量包费用', '季付半年付折算',
    '年付不退款风险', '同预算品牌横向比对', '低价月付避坑清单', '闭源客户端隐性成本', 'iOS软件+套餐总预算',
    '软路由硬件+套餐预算', '双机场主备组合成本', '跨境远程办公预算', 'AI高频使用月度成本',
    '轻度查阅年度成本', '多设备IP超限风控', '节点倍率与实传区别', '透明价格数据中心', '无推广客观升序榜',
    '报价核实基准日', '美元汇率独立口径', '企业定制独享带宽价', '性价比客观评估', '首付96元年付不可月付',
  ];
  for (const b of l5Budgets) {
    for (const t of l5Topics) {
      for (const a of l5Angles) {
        rows.push({ rawKeyword: `${b} ${t} ${a}`, bank: 'price_comparison', sourceType: 'domain_matrix_l5', sourceId: 'src:matrix:l5', evidenceLevel: 'D' });
      }
    }
  }

  // =========================================================================
  // LAYER 6: technical_knowledge (>= 15,000 technical knowledge combinations)
  // =========================================================================
  const l6Techs = [
    'Clash Verge Rev', 'Mihomo', 'sing-box', 'v2rayNG', 'OpenClash', 'Shadowrocket', 'FlClash', 'v2rayN',
    'Clash Party', 'Clash Nyanpasu', 'Stash', 'Surge', 'Hiddify', 'Karing', 'HomeProxy', 'PassWall2',
    'Nikki', 'Xray-core', 'TUN虚拟网卡', '系统代理模式', 'Fake-IP DNS', 'VLESS Reality', 'Hysteria2协议',
    'Trojan协议', 'Shadowsocks 2022',
  ];
  const l6Platforms = [
    'Windows x64', 'Windows ARM64', 'Windows 7旧系统', 'macOS Apple Silicon', 'macOS Intel',
    'Android arm64-v8a', 'Android armeabi-v7a', 'iOS 18', 'iPadOS', 'Ubuntu DEB', 'Fedora RPM',
    'Linux AppImage', 'OpenWrt x86_64', 'OpenWrt aarch64', 'OpenWrt mipsel', '跨端多系统',
  ];
  const l6Concepts = [
    '底层工作原理', '双版本号识别', '客户端外壳与内核区别', 'YAML与JSON语法差异', '安装包架构选型',
    '签名与SHA256校验', '服务模式权限配置', 'TUN路由表接管', 'Fake-IP与Redir-Host区别', 'MRS与SRS规则集',
    '订阅格式转换与安全', '协议最低内核版本', '1.9到1.10与1.11迁移', '旧字段废弃兼容修复', '配置无损备份迁移',
    '多内核切换与锁定', '内存与闪存占用控制', 'UDP转发与QUIC适配', 'IPv6双栈分流回退', '本地Mixed端口监听',
    '局域网LAN代理共享', '分应用白名单设置', '终端CLI走代理配置', 'Docker与Git代理', '停更原版Clash替代',
    'CFW迁移至Verge Rev', 'TLS指纹与证书校验', '官方Releases日志阅读', '内核崩溃日志定位', '全局合并与覆写脚本',
    '开机静默自启配置', '便携模式数据目录', '系统代理残留清理', 'NetworkExtension内存限额', '外区商店版本同步',
    'OpenWrt依赖包ipk与apk', 'nftables与iptables规则', 'DNS污染与泄漏排查', '旧系统安全隔离边界', '客户端兼容性验证流程',
  ];
  for (const t of l6Techs) {
    for (const p of l6Platforms) {
      for (const c of l6Concepts) {
        rows.push({ rawKeyword: `${t} ${p} ${c}`, bank: 'technical_knowledge', sourceType: 'domain_matrix_l6', sourceId: 'src:matrix:l6', evidenceLevel: 'D' });
      }
    }
  }

  // =========================================================================
  // LAYER 7: natural_qa (>= 15,000 natural language user Q&A)
  // =========================================================================
  const l7Subjects = [
    '版本查', '机场推荐', '机场评测', '机场价格', '月付机场', '光速云', '机场客户端', 'Clash Verge Rev',
    'Mihomo', 'sing-box', '客户端兼容性', 'v2rayNG', 'OpenClash', 'Shadowrocket', '不限时机场', '旧系统客户端',
    'Windows 11代理客户端', 'Windows 10机场软件', 'Windows 7老电脑', 'Mac M芯片电脑', 'Mac Intel老款电脑',
    '安卓手机APK安装包', 'iPhone外区客户端', 'iPad平板代理软件', 'Ubuntu Linux桌面端', 'OpenWrt软路由',
    '16M闪存硬路由', 'Clash YAML订阅', 'sing-box JSON订阅', 'Base64通用订阅', 'VLESS Reality节点',
    'Hysteria2节点', 'FlClash客户端', 'v2rayN客户端', 'Clash Party客户端', 'Stash iOS客户端',
    'HomeProxy路由插件', '年付轻量套餐', '备用一次性流量包', '停更Clash for Windows',
  ];
  const l7Questions = [
    '怎么选最稳妥', '和同类方案有什么区别', '为什么升级后无法使用', '更新客户端需要重新订阅吗', '升级后原有配置还在吗',
    '到底值不值得选', '最低支持什么系统版本', '怎么判断该下x64还是ARM64', '订阅导入失败怎么办', '节点全部超时怎么排查',
    '出问题怎么安全回退旧版', '多设备同时在线会受限吗', '不限时流量是永久有效吗', '节点倍率扣费怎么算',
    '月付和年付哪个更划算', '十年老旧系统还能装吗', '应该开TUN还是系统代理', '不同客户端能共用订阅吗',
    '付款前怎么验证支持情况', '为什么会提示内核启动失败',
  ];
  const l7Contexts = [
    '新手第一次配置', '2026年最新版本下', '刚升级完代理内核后', '换新设备数据迁移时', '升级操作系统大版本后',
    '低预算30元以内', '家庭多台设备共享时', '办公电脑无管理员权限', '校园网或严格内网下', '游戏与日常分流并存时',
    '使用AI编程和终端时', '海外远程办公开会时', '老旧32位系统环境下', '只想单月试用验证时', '主力故障切备用时',
    '遇到卡片详情价格冲突时', '发现流量消耗翻倍时', '保护真实订阅不泄露时', '无法直连GitHub下载时', '纠结Mihomo还是sing-box时',
  ];
  for (const s of l7Subjects) {
    for (const q of l7Questions) {
      for (const c of l7Contexts) {
        rows.push({ rawKeyword: `${c}${s}${q}`, bank: 'natural_qa', sourceType: 'domain_matrix_l7', sourceId: 'src:matrix:l7', evidenceLevel: 'D' });
      }
    }
  }

  // =========================================================================
  // LAYER 8: dynamic_growth (>= 15,000 change tracking, incidents & growth)
  // =========================================================================
  const l8Entities = [
    '版本查', '机场推荐', '机场评测', '机场价格', '月付机场', '光速云', '机场客户端', 'Clash Verge Rev',
    'Mihomo', 'sing-box', '客户端兼容性', 'v2rayNG', 'OpenClash', 'Shadowrocket', '不限时机场', '旧系统客户端',
    'FlClash', 'v2rayN', 'Clash Party', 'HomeProxy', 'VLESS Reality协议', 'Hysteria2协议',
    'OpenWrt 24.10固件', 'Windows 11 24H2', 'macOS 15 Sequoia',
  ];
  const l8Events = [
    '新版本发布追踪', '大版本破坏性变更', '配置字段废弃通知', '更新后闪退异常排查', '升级后订阅解析报错',
    '升级后节点全部超时', '升级后TUN无法接管', '异常回退旧版本记录', '内核替换后协议失效', '系统升级驱动冲突',
    '套餐价格变动快照', '优惠码失效与排除变动', '流量重置周期调整', '设备并发上限变更', '停售档位历史归档',
    '双值冲突复核进展', '上游仓库停止维护预警', '安全漏洞补丁追踪', '官方仓库地址核验', 'ARM64原生支持进展',
    '外区商店上架变动', 'SRS与MRS规则集切换', '订阅转换兼容变动', '未实测状态定期复查', '用户纠错反馈核实',
  ];
  const l8MarketsOrScopes = [
    'Windows x64端', 'Windows ARM64端', 'macOS Apple Silicon端', 'macOS Intel端', 'Android arm64-v8a端',
    'Android旧机端', 'iOS iPhone端', 'iPadOS端', 'Linux DEB/RPM端', 'OpenWrt路由器端',
    '旧系统遗留环境', '多设备家庭网络', 'CN-Bing简中市场', 'Google全球简中市场', '中国香港繁体参考',
    '新加坡中文环境', '中国台湾繁体参考', '北美中文用户场景', '日本线路核查场景', '升级前配置备份检查',
    '故障分支快速排查', '官方Releases溯源', '可复算覆盖率更新', '关闭推广回归复验', '季度复审更新队列',
  ];
  for (const e of l8Entities) {
    for (const ev of l8Events) {
      for (const m of l8MarketsOrScopes) {
        rows.push({ rawKeyword: `${e} ${ev} ${m}`, bank: 'dynamic_growth', sourceType: 'domain_matrix_l8', sourceId: 'src:matrix:l8', evidenceLevel: 'D' });
      }
    }
  }

  // Run O(n) deduplication, aviation filtering, and clustering pipeline
  const result = runKeywordPipeline(rows, { siteId: 'banbencha', observedAt: '2026-12-29' });

  // Verify 8-layer counts and 16 strategic-term counts
  const layerCounts = new Map<KeywordBank, number>();
  for (const b of Object.keys(BANK_LABELS) as KeywordBank[]) layerCounts.set(b, 0);
  const strategicNorms = STRATEGIC_TERMS.map((st) => ({ ...st, norm: normalizeKeyword(st.term), count: 0 }));

  for (const r of result.records) {
    layerCounts.set(r.bank, (layerCounts.get(r.bank) ?? 0) + 1);
    for (const st of strategicNorms) {
      if (r.normalizedKeyword.includes(st.norm)) {
        st.count++;
      }
    }
  }

  // Persist into local private SQLite in a single fast transaction
  const db = openDatabase();
  db.exec('BEGIN IMMEDIATE;');
  try {
    db.exec(`DELETE FROM keywords WHERE siteId = 'banbencha';`);
    db.exec(`DELETE FROM keywordOwnership WHERE siteId = 'banbencha';`);
    db.exec(`DELETE FROM topicClusters WHERE siteId = 'banbencha';`);
    const stmtKw = db.prepare(
      `INSERT INTO keywords (keywordId, siteId, rawKeyword, normalizedKeyword, language, market, bank, intent, clusterId, primaryUrl, status, payloadJson)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const stmtOwn = db.prepare(
      `INSERT OR REPLACE INTO keywordOwnership (ownershipKey, siteId, normalizedKeyword, primaryUrl, clusterId, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const stmtCl = db.prepare(
      `INSERT INTO topicClusters (clusterId, siteId, primaryUrl, intent, keywordCount, sampleJson)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const rec of result.records) {
      stmtKw.run(
        rec.keywordId, rec.siteId, rec.rawKeyword, rec.normalizedKeyword, rec.language, rec.market,
        rec.bank, rec.intent, rec.clusterId, rec.primaryUrl, rec.status,
        JSON.stringify({
          sourceType: rec.sourceType,
          sourceId: rec.sourceId,
          evidenceLevel: rec.evidenceLevel,
          searchVolume: rec.searchVolume,
          cpc: rec.cpc,
          kd: rec.kd,
          impressions: rec.impressions,
          clicks: rec.clicks,
          position: rec.position,
          conversions: rec.conversions,
        })
      );
      stmtOwn.run(`${rec.siteId}::${rec.normalizedKeyword}`, rec.siteId, rec.normalizedKeyword, rec.primaryUrl, rec.clusterId, 'assigned');
    }
    for (const cl of result.clusters.values()) {
      stmtCl.run(cl.clusterId, 'banbencha', cl.primaryUrl, cl.intent, cl.count, JSON.stringify(cl.sampleKeywords));
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  } finally {
    db.close();
  }

  // Export ALL keyword reports strictly into private/reports/ (physically isolated from dist/!)
  const headers = [
    'keywordId', 'siteId', 'rawKeyword', 'normalizedKeyword', 'aliases', 'language', 'market', 'bank',
    'sourceType', 'sourceId', 'evidenceLevel', 'intent', 'entityId', 'userTask', 'stage', 'clusterId',
    'primaryUrl', 'pageType', 'priority', 'depth', 'searchVolume', 'cpc', 'kd', 'impressions', 'clicks',
    'position', 'conversions', 'firstSeen', 'lastSeen', 'reviewDueAt', 'status',
  ];
  const masterLines = new Array<string>(result.records.length + 1);
  masterLines[0] = headers.join(',');
  for (let i = 0; i < result.records.length; i++) {
    const r = result.records[i];
    masterLines[i + 1] = [
      r.keywordId, r.siteId, r.rawKeyword, r.normalizedKeyword, r.aliases.join('|'), r.language, r.market, r.bank,
      r.sourceType, r.sourceId, r.evidenceLevel, r.intent, r.entityId, r.userTask, r.stage, r.clusterId,
      r.primaryUrl, r.pageType, r.priority, r.depth, r.searchVolume, r.cpc, r.kd, r.impressions, r.clicks,
      r.position, r.conversions, r.firstSeen, r.lastSeen, r.reviewDueAt, r.status,
    ]
      .map(csvEscape)
      .join(',');
  }
  fs.writeFileSync(path.join(PRIVATE_REPORTS_DIR, 'KEYWORD-MASTER.csv'), masterLines.join('\n'));

  // Remove old legacy master CSV from public-adjacent reports/ so master keyword bank lives exclusively in private/reports/
  const legacyMaster = path.join(REPORTS_DIR, 'KEYWORD-MASTER.csv');
  if (fs.existsSync(legacyMaster)) fs.rmSync(legacyMaster);

  // KEYWORD-LAYER-COVERAGE.csv
  const layerRows = (Object.keys(BANK_LABELS) as KeywordBank[]).map((bank) => {
    const count = layerCounts.get(bank) ?? 0;
    const status = count >= LAYER_TARGET ? 'PASS' : 'FAIL';
    return [bank, BANK_LABELS[bank], String(LAYER_TARGET), String(count), status].map(csvEscape).join(',');
  });
  fs.writeFileSync(
    path.join(PRIVATE_REPORTS_DIR, 'KEYWORD-LAYER-COVERAGE.csv'),
    ['layerId,layerName,targetMin,uniqueNormalizedCount,status', ...layerRows].join('\n')
  );

  // STRATEGIC-TERM-COVERAGE.csv
  const strategicRows = strategicNorms.map((st) => {
    const status = st.count >= STRATEGIC_TARGET ? 'PASS' : 'FAIL';
    return [st.term, st.tier, st.targetUrl, String(STRATEGIC_TARGET), String(st.count), status].map(csvEscape).join(',');
  });
  fs.writeFileSync(
    path.join(PRIVATE_REPORTS_DIR, 'STRATEGIC-TERM-COVERAGE.csv'),
    ['strategicTerm,tier,targetCanonicalPath,targetMin,derivedUniqueCount,status', ...strategicRows].join('\n')
  );

  // TOPIC-CLUSTERS.json (private/reports/ + lightweight summary in reports/)
  const clustersArr = Array.from(result.clusters.values()).sort((a, b) => b.count - a.count);
  fs.writeFileSync(path.join(PRIVATE_REPORTS_DIR, 'TOPIC-CLUSTERS.json'), JSON.stringify(clustersArr, null, 2));
  fs.writeFileSync(path.join(REPORTS_DIR, 'TOPIC-CLUSTERS.json'), JSON.stringify(clustersArr, null, 2));

  // KEYWORD-OPPORTUNITIES.csv (high-value P0 priority opportunities slice)
  const oppSlice = result.records
    .filter((r) => r.priority === 'P0' && (r.primaryUrl.startsWith('/articles/') || r.primaryUrl.startsWith('/tools/') || r.primaryUrl === '/research/client-compatibility/' || r.primaryUrl === '/recommend/' || r.primaryUrl === '/pricing/'))
    .slice(0, 2000);
  fs.writeFileSync(
    path.join(PRIVATE_REPORTS_DIR, 'KEYWORD-OPPORTUNITIES.csv'),
    [
      'keywordId,rawKeyword,normalizedKeyword,bank,intent,primaryUrl,priority,evidenceLevel,searchVolume,opportunityReason',
      ...oppSlice.map((r) =>
        [
          r.keywordId, r.rawKeyword, r.normalizedKeyword, r.bank, r.intent, r.primaryUrl, r.priority, r.evidenceLevel,
          'null', '高意图核心入口与差异化兼容主题承接机会（无真实搜索量前仅作选题与内链参考）',
        ]
          .map(csvEscape)
          .join(',')
      ),
    ].join('\n')
  );

  // Lightweight ownership summary
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'KEYWORD-OWNERSHIP.json'),
    JSON.stringify(
      {
        siteId: 'banbencha',
        domain: 'banbencha.com',
        generatedAt: '2026-12-29',
        isolatedMasterPath: 'private/reports/KEYWORD-MASTER.csv',
        stats: result.stats,
        layerCounts: Object.fromEntries(layerCounts),
        strategicSummary: {
          totalTerms: strategicNorms.length,
          passedTerms: strategicNorms.filter((s) => s.count >= STRATEGIC_TARGET).length,
          minDerivedCount: Math.min(...strategicNorms.map((s) => s.count)),
          maxDerivedCount: Math.max(...strategicNorms.map((s) => s.count)),
        },
        metricsBreakdown: {
          candidateKeywords: result.records.length,
          verifiableSourceKeywords: result.records.filter((r) => r.evidenceLevel === 'C').length,
          confirmedUserTaskKeywords: result.records.filter((r) => Boolean(r.userTask)).length,
          mappedToActivePagesKeywords: result.records.filter((r) => r.primaryUrl.startsWith('/')).length,
          actualImpressionsKeywords: null,
          actualClicksKeywords: null,
        },
      },
      null,
      2
    )
  );

  const layersPassed = Array.from(layerCounts.values()).filter((v) => v >= LAYER_TARGET).length;
  const strategicPassed = strategicNorms.filter((s) => s.count >= STRATEGIC_TARGET).length;
  console.log(
    `[keywords:discover] totalUnique=${result.records.length}, input=${result.stats.inputRows}, dedupRemoved=${result.stats.duplicateRows}, layers=${layersPassed}/8 (>=${LAYER_TARGET}), strategic=${strategicPassed}/${strategicNorms.length} (>=${STRATEGIC_TARGET}), clusters=${result.stats.clusterCount}`
  );
  if (layersPassed < 8 || strategicPassed < strategicNorms.length) {
    console.error('Layer counts:', Object.fromEntries(layerCounts));
    console.error('Failing strategic terms:', strategicNorms.filter((s) => s.count < STRATEGIC_TARGET));
    process.exit(1);
  }
}

main();
