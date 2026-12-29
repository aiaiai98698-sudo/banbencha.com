export type KeywordBank =
  | 'core_industry'
  | 'commercial_buying'
  | 'brand_entity'
  | 'plan_data'
  | 'price_comparison'
  | 'technical_knowledge'
  | 'natural_qa'
  | 'dynamic_growth';

export type KeywordIntent =
  | 'compatibility_check'
  | 'version_lookup'
  | 'troubleshooting'
  | 'install_tutorial'
  | 'commercial_selection'
  | 'pricing_cost'
  | 'brand_lookup'
  | 'informational';

export interface KeywordRecord {
  keywordId: string;
  siteId: string;
  rawKeyword: string;
  normalizedKeyword: string;
  aliases: string[];
  language: string;
  market: string;
  bank: KeywordBank;
  sourceType: string;
  sourceId: string;
  evidenceLevel: 'A' | 'B' | 'C' | 'D';
  intent: KeywordIntent;
  entityId: string | null;
  userTask: string;
  stage: 'awareness' | 'consideration' | 'decision' | 'support';
  clusterId: string;
  commercialValueReason: string;
  competitionEvidence: string | null;
  contentGap: string | null;
  originalContribution: string;
  primaryUrl: string;
  pageType: string;
  priority: 'P0' | 'P1' | 'P2';
  depth: 'S++' | 'S+' | 'S' | 'A' | 'B' | 'C' | 'T';
  searchVolume: number | null;
  cpc: number | null;
  kd: number | null;
  impressions: number | null;
  clicks: number | null;
  position: number | null;
  conversions: number | null;
  firstSeen: string;
  lastSeen: string;
  reviewDueAt: string;
  status: 'active' | 'candidate' | 'excluded_aviation' | 'duplicate' | 'needs_review';
}

export interface KeywordIngestRow {
  rawKeyword: string;
  language?: string;
  market?: string;
  bank?: KeywordBank;
  sourceType?: string;
  sourceId?: string;
  evidenceLevel?: 'A' | 'B' | 'C' | 'D';
  entityId?: string | null;
  aliases?: string[];
  primaryUrl?: string;
  searchVolume?: number | null;
}

export interface KeywordPipelineStats {
  inputRows: number;
  acceptedRows: number;
  duplicateRows: number;
  aviationExcludedRows: number;
  invalidRows: number;
  clusterCount: number;
}

const AVIATION_PATTERNS = [
  /机票|航班|航站楼|登机口|值机|托运|机场大巴|机场快轨|机场高速|机场停车|接机|送机/,
  /首都机场|大兴机场|浦东机场|虹桥机场|白云机场|宝安机场|天府机场|双流机场|萧山机场|桃园机场|赤鱲角/,
  /民航|候机楼|摆渡车|免税店|贵宾厅|安检规定|行李额/,
];

export function normalizeKeyword(raw: string): string {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAviationAmbiguity(normalized: string): boolean {
  return AVIATION_PATTERNS.some((re) => re.test(normalized));
}

export function classifyIntentAndRoute(normalized: string, entityId?: string | null): {
  intent: KeywordIntent;
  bank: KeywordBank;
  stage: KeywordRecord['stage'];
  clusterKey: string;
  primaryUrl: string;
  pageType: string;
  userTask: string;
  priority: 'P0' | 'P1' | 'P2';
  depth: KeywordRecord['depth'];
} {
  if (/tun|虚拟网卡|系统代理|服务模式|fake-ip|fakeip|wintun/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'article:tun-vs-system-proxy',
      primaryUrl: '/articles/tun-mode-vs-system-proxy/',
      pageType: 'guide_article',
      userTask: '对比系统代理与 TUN 虚拟网卡模式及 DNS 排查',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/vless|reality|hysteria2|hysteria|trojan|vmess|tuic|anytls|shadowsocks|ss-2022|协议/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'article:proxy-protocols',
      primaryUrl: '/articles/proxy-protocols-vless-trojan-hysteria2-ss/',
      pageType: 'guide_article',
      userTask: '核对主流代理协议与代理内核版本支持边界',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/cfw|clash for windows|停更替代|迁移到|平滑迁移/.test(normalized)) {
    return {
      intent: 'install_tutorial',
      bank: 'technical_knowledge',
      stage: 'support',
      clusterKey: 'article:cfw-migration',
      primaryUrl: '/articles/cfw-to-mihomo-singbox-migration/',
      pageType: 'guide_article',
      userTask: '从停更 Clash for Windows 平滑迁移至 Mihomo 或 sing-box',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/(mihomo.*sing-box|sing-box.*mihomo|yaml.*json|mrs.*srs)/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'article:mihomo-vs-singbox',
      primaryUrl: '/articles/mihomo-vs-sing-box/',
      pageType: 'guide_article',
      userTask: '全面对比 Mihomo 与 sing-box 内核语法与客户端生态',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/arm64|x64|arm64-v8a|armeabi-v7a|mips|处理器架构|芯片架构|安装包区别/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'article:arch-packages',
      primaryUrl: '/articles/x64-vs-arm64-client-packages/',
      pageType: 'guide_article',
      userTask: '区分各平台 x64、ARM64 与 arm64-v8a 客户端安装包',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/订阅格式|base64|订阅转换|yaml订阅|json订阅/.test(normalized)) {
    return {
      intent: 'install_tutorial',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'article:sub-formats',
      primaryUrl: '/articles/subscription-formats-yaml-json-base64/',
      pageType: 'guide_article',
      userTask: '解析 Clash YAML、sing-box JSON 与 Base64 订阅格式边界',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/失败|超时|打不开|报错|启动失败|无法使用|不能用|故障|断流|排障/.test(normalized)) {
    const isTimeout = /超时|延迟|断流|不能用/.test(normalized);
    return {
      intent: 'troubleshooting',
      bank: 'natural_qa',
      stage: 'support',
      clusterKey: isTimeout ? 'fix:timeout' : 'fix:subscription',
      primaryUrl: isTimeout ? '/fix/timeout/' : '/fix/subscription/',
      pageType: 'troubleshooting_hub',
      userTask: isTimeout ? '定位节点全部或部分超时原因' : '排查订阅更新与导入失败',
      priority: 'P0',
      depth: 'A',
    };
  }
  if (/回退|降级|备份|旧版本恢复/.test(normalized)) {
    return {
      intent: 'install_tutorial',
      bank: 'technical_knowledge',
      stage: 'support',
      clusterKey: 'guide:rollback',
      primaryUrl: '/guides/rollback/',
      pageType: 'guide_hub',
      userTask: '安全回退客户端版本并保留配置',
      priority: 'P1',
      depth: 'A',
    };
  }
  if (/订阅|导入|yaml|格式|共用订阅/.test(normalized)) {
    return {
      intent: 'install_tutorial',
      bank: 'technical_knowledge',
      stage: 'support',
      clusterKey: 'guide:import',
      primaryUrl: '/guides/import/',
      pageType: 'guide_hub',
      userTask: '识别并导入订阅配置文件',
      priority: 'P0',
      depth: 'A',
    };
  }
  if (/安装|下载|怎么装|部署|安装包/.test(normalized)) {
    return {
      intent: 'install_tutorial',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'guide:install',
      primaryUrl: '/guides/install/',
      pageType: 'guide_hub',
      userTask: '按系统与架构核对官方安装包并完成安装',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/内核|mihomo|sing-box|xray|meta/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'tech:kernels',
      primaryUrl: '/kernels/',
      pageType: 'pillar_hub',
      userTask: '理解客户端、代理内核与协议兼容关系',
      priority: 'P0',
      depth: 'S+',
    };
  }
  if (/升级|更新记录|changelog|版本区别|版本对比|历史版本|版本查询/.test(normalized)) {
    const isDiff = /区别|对比/.test(normalized);
    const isLog = /升级|更新记录|changelog/.test(normalized);
    return {
      intent: 'version_lookup',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: isDiff ? 'tool:version-diff' : isLog ? 'tech:changelog' : 'tech:versions',
      primaryUrl: isDiff ? '/tools/version-diff/' : isLog ? '/changelog/' : '/versions/',
      pageType: 'tool_or_db',
      userTask: '查询客户端历史版本与升级差异',
      priority: 'P0',
      depth: 'T',
    };
  }
  if (/兼容|arm64|x64|旧系统|win7|legacy/.test(normalized)) {
    const isLegacy = /旧系统|win7|legacy/.test(normalized);
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: isLegacy ? 'platform:legacy' : 'research:compatibility',
      primaryUrl: isLegacy ? '/platform/legacy/' : '/research/client-compatibility/',
      pageType: isLegacy ? 'platform_hub' : 'research_pillar',
      userTask: '核对系统、架构、客户端与内核兼容性',
      priority: 'P0',
      depth: isLegacy ? 'S' : 'S++',
    };
  }
  if (/windows|win10|win11/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'platform:windows',
      primaryUrl: '/platform/windows/',
      pageType: 'platform_hub',
      userTask: '选择适配 Windows x64/ARM64 的客户端',
      priority: 'P0',
      depth: 'S+',
    };
  }
  if (/macos|mac|apple silicon|苹果电脑/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'platform:macos',
      primaryUrl: '/platform/macos/',
      pageType: 'platform_hub',
      userTask: '区分 Intel 与 Apple Silicon 架构选择 macOS 客户端',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/安卓|android|v2rayng/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'platform:android',
      primaryUrl: '/platform/android/',
      pageType: 'platform_hub',
      userTask: '核对 Android 系统版本与 ABI 架构客户端',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/ios|iphone|ipad|苹果手机|shadowrocket|小火箭/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'platform:ios',
      primaryUrl: '/platform/ios/',
      pageType: 'platform_hub',
      userTask: '核对 iOS/iPadOS 客户端条件与商店要求',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/linux|ubuntu|debian|arch/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'platform:linux',
      primaryUrl: '/platform/linux/',
      pageType: 'platform_hub',
      userTask: '选择适配 Linux 发行版与包格式的客户端',
      priority: 'P1',
      depth: 'A',
    };
  }
  if (/路由器|openwrt|openclash|软路由/.test(normalized)) {
    return {
      intent: 'compatibility_check',
      bank: 'technical_knowledge',
      stage: 'consideration',
      clusterKey: 'platform:router',
      primaryUrl: '/platform/router/',
      pageType: 'platform_hub',
      userTask: '核对 OpenWrt 固件架构与路由器代理插件依赖',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/多设备|同时在线|并发|设备限制/.test(normalized)) {
    return {
      intent: 'commercial_selection',
      bank: 'plan_data',
      stage: 'decision',
      clusterKey: 'platform:multi-device',
      primaryUrl: '/platform/multi-device/',
      pageType: 'decision_hub',
      userTask: '确认多设备数量、同时在线与连接数限制',
      priority: 'P1',
      depth: 'A',
    };
  }
  if (/月付|单月/.test(normalized)) {
    return {
      intent: 'pricing_cost',
      bank: 'commercial_buying',
      stage: 'decision',
      clusterKey: 'buy:monthly',
      primaryUrl: '/monthly/',
      pageType: 'commercial_hub',
      userTask: '筛选真实支持单月购买的机场套餐',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/年付|长期/.test(normalized)) {
    return {
      intent: 'pricing_cost',
      bank: 'commercial_buying',
      stage: 'decision',
      clusterKey: 'buy:annual',
      primaryUrl: '/annual/',
      pageType: 'commercial_hub',
      userTask: '核算年付总支出、月均成本与预付风险',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (/备用|不限时|按量|永久流量/.test(normalized)) {
    return {
      intent: 'commercial_selection',
      bank: 'commercial_buying',
      stage: 'decision',
      clusterKey: 'buy:backup',
      primaryUrl: '/backup/',
      pageType: 'commercial_hub',
      userTask: '比较备用及一次性流量包条件',
      priority: 'P1',
      depth: 'A',
    };
  }
  if (/倍率|流量重置|流量计算/.test(normalized)) {
    return {
      intent: 'pricing_cost',
      bank: 'plan_data',
      stage: 'decision',
      clusterKey: 'tool:traffic',
      primaryUrl: '/tools/traffic/',
      pageType: 'tool_page',
      userTask: '核算节点倍率与实际计费流量',
      priority: 'P1',
      depth: 'T',
    };
  }
  if (/价格|多少钱|费用|便宜|套餐/.test(normalized)) {
    return {
      intent: 'pricing_cost',
      bank: 'price_comparison',
      stage: 'decision',
      clusterKey: 'buy:pricing',
      primaryUrl: '/pricing/',
      pageType: 'data_center',
      userTask: '对比套餐首付、实际月付、月均与计费周期',
      priority: 'P0',
      depth: 'T',
    };
  }
  if (/对比|比较|区别/.test(normalized)) {
    return {
      intent: 'commercial_selection',
      bank: 'price_comparison',
      stage: 'decision',
      clusterKey: 'buy:compare',
      primaryUrl: '/compare/',
      pageType: 'tool_page',
      userTask: '横向对比品牌套餐、设备限制与客户端兼容',
      priority: 'P0',
      depth: 'T',
    };
  }
  if (/评测|怎么样|好用吗|靠谱/.test(normalized)) {
    return {
      intent: 'commercial_selection',
      bank: 'commercial_buying',
      stage: 'decision',
      clusterKey: 'buy:reviews',
      primaryUrl: '/reviews/',
      pageType: 'review_hub',
      userTask: '区分品牌档案资料与本站实测核验评测',
      priority: 'P0',
      depth: 'S',
    };
  }
  if (entityId && entityId.startsWith('JC-')) {
    return {
      intent: 'brand_lookup',
      bank: 'brand_entity',
      stage: 'decision',
      clusterKey: `brand:${entityId}`,
      primaryUrl: '/brands/',
      pageType: 'brand_archive',
      userTask: '查询指定机场品牌档案、套餐结构与适用限制',
      priority: 'P1',
      depth: 'A',
    };
  }
  return {
    intent: 'commercial_selection',
    bank: 'core_industry',
    stage: 'consideration',
    clusterKey: 'buy:recommend',
    primaryUrl: '/recommend/',
    pageType: 'pillar_hub',
    userTask: '按设备、客户端兼容与预算筛选合适机场',
    priority: 'P0',
    depth: 'S+',
  };
}

/**
 * High-throughput O(n) keyword ingestion, deduplication, ambiguity filtering,
 * intent analysis, and hash-bucketed clustering engine.
 * Designed to handle 50,000+ rows without O(n^2) blowup or silent truncation.
 */
export function runKeywordPipeline(
  rows: KeywordIngestRow[],
  options: {
    siteId?: string;
    observedAt?: string;
    existingIndex?: Map<string, KeywordRecord>;
  } = {}
): {
  records: KeywordRecord[];
  clusters: Map<string, { clusterId: string; primaryUrl: string; intent: KeywordIntent; count: number; sampleKeywords: string[] }>;
  stats: KeywordPipelineStats;
} {
  const siteId = options.siteId ?? 'banbencha';
  const observedAt = options.observedAt ?? '2026-12-29';
  const reviewDueAt = '2027-03-29';
  const seen = new Map<string, KeywordRecord>(options.existingIndex ?? []);
  const clusters = new Map<
    string,
    { clusterId: string; primaryUrl: string; intent: KeywordIntent; count: number; sampleKeywords: string[] }
  >();

  let acceptedRows = 0;
  let duplicateRows = 0;
  let aviationExcludedRows = 0;
  let invalidRows = 0;
  let seq = seen.size;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || typeof row.rawKeyword !== 'string' || !row.rawKeyword.trim()) {
      invalidRows++;
      continue;
    }

    const normalized = normalizeKeyword(row.rawKeyword);
    if (!normalized) {
      invalidRows++;
      continue;
    }

    const lang = row.language ?? 'zh-CN';
    const market = row.market ?? 'CN-Bing';
    const dedupKey = `${normalized}||${lang}||${market}`;

    if (isAviationAmbiguity(normalized)) {
      aviationExcludedRows++;
      continue;
    }

    const existing = seen.get(dedupKey);
    if (existing) {
      duplicateRows++;
      existing.lastSeen = observedAt;
      if (row.rawKeyword !== existing.rawKeyword && !existing.aliases.includes(row.rawKeyword)) {
        existing.aliases.push(row.rawKeyword);
      }
      continue;
    }

    seq++;
    const classified = classifyIntentAndRoute(normalized, row.entityId);
    const primaryUrl = row.primaryUrl || classified.primaryUrl;
    const clusterId = `CL-${classified.clusterKey}`;

    const record: KeywordRecord = {
      keywordId: `KW-${String(seq).padStart(6, '0')}`,
      siteId,
      rawKeyword: row.rawKeyword.trim(),
      normalizedKeyword: normalized,
      aliases: row.aliases ? [...row.aliases] : [],
      language: lang,
      market,
      bank: row.bank ?? classified.bank,
      sourceType: row.sourceType ?? 'seed_matrix',
      sourceId: row.sourceId ?? 'src:seed',
      evidenceLevel: row.evidenceLevel ?? 'D',
      intent: classified.intent,
      entityId: row.entityId ?? null,
      userTask: classified.userTask,
      stage: classified.stage,
      clusterId,
      commercialValueReason:
        classified.stage === 'decision'
          ? '直接承接购买与价格决策，连接客观对比与费用工具'
          : '承接设备兼容与排障刚需，自然导流至客户端与机场筛选',
      competitionEvidence: null,
      contentGap: null,
      originalContribution: '基于官方版本说明、架构兼容矩阵与独立费用口径提供可复算结论',
      primaryUrl,
      pageType: classified.pageType,
      priority: classified.priority,
      depth: classified.depth,
      searchVolume: row.searchVolume ?? null,
      cpc: null,
      kd: null,
      impressions: null,
      clicks: null,
      position: null,
      conversions: null,
      firstSeen: observedAt,
      lastSeen: observedAt,
      reviewDueAt,
      status: 'active',
    };

    seen.set(dedupKey, record);
    acceptedRows++;

    let cl = clusters.get(clusterId);
    if (!cl) {
      cl = { clusterId, primaryUrl, intent: classified.intent, count: 0, sampleKeywords: [] };
      clusters.set(clusterId, cl);
    }
    cl.count++;
    if (cl.sampleKeywords.length < 5) cl.sampleKeywords.push(record.rawKeyword);
  }

  return {
    records: Array.from(seen.values()),
    clusters,
    stats: {
      inputRows: rows.length,
      acceptedRows,
      duplicateRows,
      aviationExcludedRows,
      invalidRows,
      clusterCount: clusters.size,
    },
  };
}
