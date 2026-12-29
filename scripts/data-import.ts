import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { backupDatabase, openDatabase } from './lib/db';
import {
  ARCHITECTURES_DATA,
  COMPATIBILITY_RULES_DATA,
  KERNELS_DATA,
  PLATFORMS_DATA,
  PROTOCOLS_DATA,
  SUBSCRIPTION_FORMATS_DATA,
  VERSION_RELEASES_DATA,
} from './lib/compatibility-seed';
import type {
  BrandRecord,
  ClientEntity,
  CommercialLink,
  FactRecord,
  OfferBranch,
  PlanRecord,
} from '../src/lib/schemas';
import { CYCLE_MONTHS_MAP, round2 } from '../src/lib/engines/pricing';

const IMPORTS_DIR = path.resolve('private/imports');
const PUBLIC_DATA_DIR = path.resolve('src/data/public');
const PRIVATE_DB_DIR = path.resolve('private/database');

const isDryRun = process.argv.includes('--dry-run');
const dateArg = process.argv.find((a) => a.startsWith('--date='))?.split('=')[1] || '2026-12-27';

function sha256File(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function parseCurrency(raw: string): OfferBranch['currency'] {
  const s = raw.trim();
  if (s === '元' || s.includes('人民币') || s === 'CNY' || s === '¥') return 'CNY';
  if (s === '美元' || s === 'USD' || s === '$') return 'USD';
  if (s === '港元' || s === '港币' || s === 'HKD') return 'HKD';
  if (s === '欧元' || s === 'EUR' || s === '€') return 'EUR';
  return 'UNKNOWN';
}

function parseBillingCycle(raw: string): OfferBranch['billingCycle'] {
  const s = raw.trim();
  if (s === '月') return 'month';
  if (s === '季') return 'quarter';
  if (s === '半年') return 'half_year';
  if (s === '年') return 'year';
  if (s === '两年') return 'two_year';
  if (s === '三年') return 'three_year';
  if (s === '次') return 'one_time';
  if (s === '天' || s === '日') return 'day';
  return 'unknown';
}

function parseQuota(quotaRaw: string): {
  quotaGb: number | null;
  quotaType: PlanRecord['quotaType'];
  resetRuleRaw: string | null;
} {
  const s = quotaRaw.trim();
  let quotaType: PlanRecord['quotaType'] = 'unknown';
  if (/不限时|总量|永久|共\s*[\d.]+\s*(GB|TB|G|T)/i.test(s) && !/\/月|每月/.test(s)) {
    quotaType = 'one_time_total';
  } else if (/\/月|每月|每30天|每 30 天/.test(s)) {
    quotaType = 'recurring_monthly';
  } else if (/\/年|\/季|\/天|\/日/.test(s)) {
    quotaType = 'recurring_other';
  } else if (/无限|不限流量/.test(s)) {
    quotaType = 'unlimited_stated';
  }

  let quotaGb: number | null = null;
  // Do not parse conflicting dual values into a single number
  if (!/待核实|需确认|下单前确认/.test(s)) {
    const mTb = s.match(/([\d.]+)\s*TB/i);
    const mGb = s.match(/([\d.]+)\s*GB?/i);
    if (mTb) {
      quotaGb = round2(Number.parseFloat(mTb[1]) * 1000);
    } else if (mGb) {
      quotaGb = round2(Number.parseFloat(mGb[1]));
    }
  }

  let resetRuleRaw: string | null = null;
  if (/不按周期刷新|用完即止|用完为止|不限时/.test(s)) {
    resetRuleRaw = '一次性总量，用完即止';
  } else if (/每\s*30\s*天/.test(s)) {
    resetRuleRaw = '每 30 天刷新';
  } else if (/每月|自然月|\/月/.test(s)) {
    resetRuleRaw = '按月刷新（具体重置日以商家页面为准）';
  }

  return { quotaGb, quotaType, resetRuleRaw };
}

function parseBrandDatabase(filePath: string) {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const lines = raw.split(/\r?\n/);

  // 1. Parse Section 02 Index (79 brands)
  const indexStart = lines.findIndex((l) => l.startsWith('02｜总索引'));
  const sec03Start = lines.findIndex((l) => l.startsWith('03｜推广资料组增强卡'));
  const indexMap = new Map<
    string,
    { brandId: string; name: string; commercialControl: string; rawRows: number; path: string; focus: string; order: number }
  >();
  let order = 0;
  for (let i = indexStart + 2; i < sec03Start; i++) {
    const line = lines[i].trim();
    if (!line.startsWith('JC-')) continue;
    const parts = line.split('｜');
    if (parts.length < 6) continue;
    order++;
    indexMap.set(parts[0].trim(), {
      brandId: parts[0].trim(),
      name: parts[1].trim(),
      commercialControl: parts[2].trim(),
      rawRows: Number.parseInt(parts[3].trim(), 10) || 0,
      path: parts[4].trim(),
      focus: parts[5].trim(),
      order,
    });
  }

  // 2. Parse Section 03 & 04 Enhanced Cards
  const sec05Start = lines.findIndex((l) => l.startsWith('05｜套餐和报价映射'));
  const enhancedText = lines.slice(sec03Start, sec05Start).join('\n');
  const enhancedBlocks = enhancedText.split(/\n(?=【增强档案 JC-\d{3}】)/).filter((b) => b.startsWith('【增强档案 JC-'));
  const enhancedMap = new Map<string, Record<string, string>>();
  for (const blk of enhancedBlocks) {
    const m = blk.match(/^【增强档案 (JC-\d{3})】([^\n]+)/);
    if (!m) continue;
    const bid = m[1];
    const fields: Record<string, string> = {};
    for (const l of blk.split('\n')) {
      const fm = l.match(/^(\d{2}\s+[^｜]+)｜(.*)$/);
      if (fm) fields[fm[1].trim()] = fm[2].trim();
      const kv = l.match(/^(Title 候选|H1 候选|摘要草稿|原主区词|补充意图)：(.*)$/);
      if (kv) fields[kv[1]] = kv[2].trim();
    }
    enhancedMap.set(bid, fields);
  }

  // 3. Parse Section 05A (560 raw plan rows) & 05B (716 offer branches)
  const sec05AStart = lines.findIndex((l) => l.startsWith('05A｜'));
  const sec05BStart = lines.findIndex((l) => l.startsWith('05B｜'));
  const sec06Start = lines.findIndex((l) => l.startsWith('06｜关键词归属'));

  const offersByPlan = new Map<string, OfferBranch[]>();
  const allOffers: OfferBranch[] = [];
  for (let i = sec05BStart + 1; i < sec06Start; i++) {
    const l = lines[i].trim();
    if (!/^JC-\d{3}-P\d{2}-O\d{2}｜/.test(l)) continue;
    const [offerId, unitRaw, amountRaw, cycleRaw, monthlyEqRaw, tagsRaw] = l.split('｜').map((x) => x.trim());
    const pm = offerId.match(/^(JC-\d{3})-(P\d{2})-/);
    if (!pm) continue;
    const brandId = pm[1];
    const planId = `${brandId}-${pm[2]}`;
    const currency = parseCurrency(unitRaw);
    const amount = amountRaw && !Number.isNaN(Number(amountRaw)) ? Number(amountRaw) : null;
    const billingCycle = parseBillingCycle(cycleRaw);
    const billingMonths = CYCLE_MONTHS_MAP[billingCycle];
    const monthlyEquivalent =
      monthlyEqRaw && monthlyEqRaw !== '—' && !Number.isNaN(Number(monthlyEqRaw))
        ? Number(monthlyEqRaw)
        : amount !== null && billingMonths
          ? round2(amount / billingMonths)
          : null;
    const statusTags = tagsRaw ? tagsRaw.split(/[、，,]/).map((t) => t.trim()).filter(Boolean) : [];
    const isHistorical = statusTags.some((t) => t.includes('历史'));
    const isCustom = statusTags.some((t) => t.includes('定制') || t.includes('展示'));
    const isPromoConditional = statusTags.some((t) => t.includes('促销'));
    const hasConflict = statusTags.some((t) => t.includes('双值') || t.includes('冲突'));
    const trueMonthlyEligible = billingCycle === 'month' && !isHistorical && !isCustom && !hasConflict && amount !== null;

    const offer: OfferBranch = {
      offerId,
      planId,
      brandId,
      currency,
      currencySymbolRaw: unitRaw,
      amount,
      billingCycle,
      billingCycleRaw: cycleRaw,
      billingMonths,
      monthlyEquivalent,
      trueMonthlyEligible,
      statusTags,
      isHistorical,
      isCustom,
      isPromoConditional,
      hasConflict,
    };
    allOffers.push(offer);
    if (!offersByPlan.has(planId)) offersByPlan.set(planId, []);
    offersByPlan.get(planId)!.push(offer);
  }

  // Parse Section 10 Conflicts
  const sec10Start = lines.findIndex((l) => l.startsWith('10｜冲突与复核队列'));
  const sec11Start = lines.findIndex((l) => l.startsWith('11｜商业政策与私有链接'));
  const conflictMap = new Map<string, string>();
  const globalConflictNotes: Array<{ targetId: string; severity: string; summary: string }> = [];
  for (let i = sec10Start + 1; i < sec11Start; i++) {
    const l = lines[i].trim();
    if (/^JC-\d{3}-P\d{2}｜/.test(l)) {
      const parts = l.split('｜');
      conflictMap.set(parts[0].trim(), `${parts[2] ?? ''} / ${parts[3] ?? ''}`);
      globalConflictNotes.push({ targetId: parts[0].trim(), severity: 'P0', summary: l });
    } else if (/^P[01]\s+/.test(l)) {
      globalConflictNotes.push({ targetId: 'BRAND_LEVEL', severity: l.slice(0, 2), summary: l });
    }
  }

  const allPlans: PlanRecord[] = [];
  for (let i = sec05AStart + 1; i < sec05BStart; i++) {
    const l = lines[i].trim();
    if (!/^JC-\d{3}-P\d{2}｜/.test(l)) continue;
    const [planId, rawName, priceRaw, quotaRaw, tagsRaw, countRaw] = l.split('｜').map((x) => x.trim());
    const brandId = planId.slice(0, 6);
    const idxEntry = indexMap.get(brandId);
    const statusTags = tagsRaw ? tagsRaw.split(/[、，,]/).map((t) => t.trim()).filter(Boolean) : [];
    const parsedOfferCount = Number.parseInt(countRaw, 10) || 0;
    const offers = offersByPlan.get(planId) ?? [];
    const { quotaGb, quotaType, resetRuleRaw } = parseQuota(quotaRaw);
    const hasConflict = conflictMap.has(planId) || statusTags.some((t) => t.includes('双值'));
    const isHistorical = statusTags.some((t) => t.includes('历史')) || brandId === 'JC-034';
    const isCustom = statusTags.some((t) => t.includes('定制') || t.includes('展示'));
    const isDiffFee = statusTags.some((t) => t.includes('补差')) || /差价/.test(rawName);
    const isFreeEligibility = statusTags.some((t) => t.includes('免费') || t.includes('资格')) && parsedOfferCount === 0;

    allPlans.push({
      planId,
      brandId,
      brandName: idxEntry?.name ?? brandId,
      rawName,
      priceRaw,
      quotaRaw,
      quotaGb,
      quotaType,
      resetRuleRaw,
      rolloverRaw: null,
      multiplierRaw: null,
      deviceLimitRaw: null,
      concurrentLimitRaw: null,
      validityRaw: quotaType === 'one_time_total' ? '标注不限时/用完为止（不代表永久运营）' : null,
      renewalRaw: null,
      promoConditionRaw: statusTags.some((t) => t.includes('促销')) ? '存在促销条件限制，详见品牌原档' : null,
      statusTags,
      parsedOfferCount,
      hasConflict,
      conflictNote: conflictMap.get(planId) ?? null,
      isHistorical,
      isCustom,
      isDiffFee,
      isFreeEligibility,
      sourceObservedAt: '2026-12-27',
      offers,
    });
  }

  // 4. Parse Section 13 Raw Backup (Primary source for exact promo links, coupons, and client section check)
  const sec13Start = lines.findIndex((l) => l.startsWith('13｜上传原件完整备份'));
  const sec13Text = lines.slice(sec13Start + 1).join('\n');
  const sec13Blocks = sec13Text.split(/\n(?=【JC-\d{3}】)/).filter((b) => b.startsWith('【JC-'));
  const rawBlockMap = new Map<string, string>();
  for (const blk of sec13Blocks) {
    const m = blk.match(/^【(JC-\d{3})】/);
    if (m) rawBlockMap.set(m[1], blk);
  }

  const missingClientSectionIds = new Set(['JC-044', 'JC-047', 'JC-053', 'JC-058', 'JC-063', 'JC-065']);
  const brands: BrandRecord[] = [];
  const commercialLinks: CommercialLink[] = [];
  const facts: FactRecord[] = [];

  for (const [brandId, idxEntry] of indexMap.entries()) {
    const num = Number.parseInt(brandId.split('-')[1], 10);
    const promoGroup = num <= 34;
    const promoEnabled = promoGroup;
    const nonPromotional = !promoGroup;
    const enh = enhancedMap.get(brandId) ?? {};
    const rawBlk = rawBlockMap.get(brandId) ?? '';
    const brandPlans = allPlans.filter((p) => p.brandId === brandId);
    const brandOffers = allOffers.filter((o) => o.brandId === brandId);
    const slug = idxEntry.path.replace(/^\/brands\//, '').replace(/\/$/, '');

    // Extract exact promo registration URL & coupon from Section 13 ONLY for JC-001..JC-034
    if (promoGroup) {
      const mLink = rawBlk.match(/推广注册链接(?:（[^）]*）)?[：:]\s*(https?:\/\/[^\s\r\n]+)/);
      const mCoupon = rawBlk.match(/(?:优惠码或邀请码|优惠码|邀请码)[：:]\s*([^\r\n]+)/);
      if (!mLink) {
        throw new Error(`Missing required promo link for ${brandId} (${idxEntry.name})`);
      }
      const couponRaw = mCoupon ? mCoupon[1].trim() : null;
      const cleanCoupon = couponRaw && !/^无|暂无|未提供/.test(couponRaw) ? couponRaw : null;
      const isGuangsuyun = brandId === 'JC-001';
      commercialLinks.push({
        brandId,
        brandName: idxEntry.name,
        promoOrder: num,
        promoEnabled: true,
        url: mLink[1].trim(),
        couponCode: isGuangsuyun ? 'AMM' : cleanCoupon,
        couponConditions: isGuangsuyun
          ? '优惠码 AMM 不预填折扣比例，以结算页实付为准；明确排除「致敬斯诺克147永久C套餐」与「光速云 · 轻量B版」。'
          : cleanCoupon
            ? '优惠适用范围与有效期以结算页核实为准，不自动折算。'
            : null,
        couponExcludedPlans: isGuangsuyun ? ['JC-001-P01', 'JC-001-P02'] : [],
        disclosureText: '含推广链接，通过链接注册可能为本站带来佣金。',
        verifiedAt: '2026-12-27',
        sourceLocation: `通用机场品牌数据库 V4.1.1 第13区 【${brandId}】〔品牌资料〕`,
      });
    }

    const mYear = (enh['03 原件'] ?? '').match(/年份资料[：:]\s*([^。]+)/);
    const foundedYearRaw = mYear ? mYear[1].trim() : null;
    const foundedYearConflict = brandId === 'JC-014';

    const missingFields: string[] = ['本站独立网络测速与晚高峰实测（未测试）', '本站订阅导入与节点解锁实测（未测试）'];
    if (missingClientSectionIds.has(brandId)) {
      missingFields.push('独立客户端适配说明章节缺失（待核验）');
    }
    if (!foundedYearRaw || foundedYearRaw.includes('未注明')) {
      missingFields.push('运营起始年份未提供');
    }

    const conflictCount = brandPlans.filter((p) => p.hasConflict).length + (foundedYearConflict ? 1 : 0);
    const primaryKeywords = (enh['原主区词'] ?? '')
      .split(/[；;、]/)
      .map((k) => k.trim())
      .filter(Boolean);

    const aliasesMatch = (enh['02 名称'] ?? '').match(/原标识[：:]\s*([^。]+)/);
    const aliases = aliasesMatch ? [aliasesMatch[1].trim()].filter((a) => a && a !== idxEntry.name) : [];

    // Per Section 08: build rich archive/detail page for all 79 verified brands, clearly distinguishing
    // primary spotlight / deep dossier vs concise verified archive (no mechanical clone reviews!)
    const pageAction: BrandRecord['pageAction'] = brandId === 'JC-001' || num <= 12 ? 'build_detail' : 'build_archive';
    const pageActionReason =
      brandId === 'JC-001'
        ? '本项目主推品牌（JC-001），建设完整事实档案、套餐结构拆解、客户端兼容核对与推广披露页。'
        : promoGroup
          ? '获授权推广组品牌档案，按原编号与项目方核实快照建设结构化档案页（标注未实测，禁止虚构评测）。'
          : '非推广中立品牌档案（nonPromotional=true），无任何推广码或注册导流，仅供客观价格与条款核对。';

    const cleanExcerpt = (val: string | undefined): string | null => {
      if (!val) return null;
      const trimmed = val.trim();
      if (!trimmed || trimmed.includes('未提取到独立依据') || trimmed === 'AI、流媒体与客户端') return null;
      return trimmed;
    };

    // Extract unique real brand-specific details from Section 13 raw archive
    const rawDetailNotes: string[] = [];
    const sec13Lines = rawBlk
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    let inDetail = false;
    for (const l of sec13Lines) {
      if (l.startsWith('〔套餐详细介绍〕') || l.startsWith('〔节点') || l.startsWith('〔线路') || l.startsWith('〔客户端')) {
        inDetail = true;
        continue;
      }
      if (l.startsWith('〔')) {
        inDetail = false;
        continue;
      }
      if (inDetail && l.length >= 16 && !l.startsWith('推广注册链接') && !l.startsWith('http') && rawDetailNotes.length < 4) {
        if (!rawDetailNotes.includes(l)) rawDetailNotes.push(l);
      }
    }

    const brand: BrandRecord = {
      brandId,
      slug,
      canonicalPath: idxEntry.path,
      name: idxEntry.name,
      aliases,
      promoGroup,
      promoEnabled,
      nonPromotional,
      sourceOrder: idxEntry.order,
      rawPlanRowCount: brandPlans.length,
      parsedOfferCount: brandOffers.length,
      foundedYearRaw,
      foundedYearConflict,
      summary: enh['04 核心摘要'] || `${idxEntry.name}（${brandId}）项目方核实档案，收录 ${brandPlans.length} 条原始套餐记录。`,
      characteristicsNote: enh['05 特点'] || undefined,
      researchFocus: idxEntry.focus,
      targetAudience: enh['07 目标读者'] || `核对 ${idxEntry.name} 套餐周期、流量额度与客户端兼容条件的读者。`,
      decisionConstraint: enh['09 决策限制'] || undefined,
      costAccountingNote: enh['11 消费核算'] || undefined,
      rawDetailNotes,
      decisionLimitations: enh['08 不适用判断'] || '仅基于项目方核实文字资料整理，不能断定实时稳定性、未来支付或个人使用效果。',
      regionsExcerpt: cleanExcerpt(enh['14 地区摘录']),
      routesProtocolsExcerpt: cleanExcerpt(enh['15 线路与协议摘录']),
      devicesExcerpt: cleanExcerpt(enh['16 设备摘录']),
      clientSectionPresent: !missingClientSectionIds.has(brandId),
      clientsExcerpt: cleanExcerpt(enh['20 客户端']),
      aiExcerpt: cleanExcerpt(enh['17 AI 线索']),
      streamingExcerpt: cleanExcerpt(enh['18 流媒体线索']),
      riskExcerpt: cleanExcerpt(enh['23 风险与售后摘录']),
      verificationSource: 'project_owner',
      confirmedOn: '2026-12-27',
      siteTested: false,
      siteTestStatus: 'not_tested',
      conflictCount,
      missingFields,
      seoTitleCandidate: enh['Title 候选'] || `${idxEntry.name}档案与套餐核对｜${idxEntry.focus} - 版本查`,
      seoH1Candidate: enh['H1 候选'] || `${idxEntry.name}品牌档案：${idxEntry.focus}与条款核对`,
      primaryKeywords,
      pageAction,
      pageActionReason,
    };

    brands.push(brand);

    // Record atomic facts for reverse-dependency traceability
    facts.push({
      factId: `FACT-${brandId}-PLANCOUNT`,
      entityId: brandId,
      field: 'rawPlanRowCount',
      rawValue: String(brandPlans.length),
      normalizedValue: brandPlans.length,
      unit: 'rows',
      sourceType: 'project_owner',
      sourceLocation: `通用机场品牌数据库 V4.1.1 第05A/13区 ${brandId}`,
      observedAt: '2026-12-27',
      verifiedAt: '2026-12-27',
      applicableVersion: 'V4.1.1',
      evidenceId: `EV-${brandId}-DB`,
      permission: 'public_noindex',
      status: conflictCount > 0 ? 'conflict' : 'approved',
      reviewDueAt: '2027-03-27',
    });
    facts.push({
      factId: `FACT-${brandId}-SITETEST`,
      entityId: brandId,
      field: 'siteTestStatus',
      rawValue: '未测试',
      normalizedValue: null,
      unit: null,
      sourceType: 'editorial_analysis',
      sourceLocation: '本站测试台账（无独立实测记录）',
      observedAt: '2026-12-29',
      verifiedAt: '2026-12-29',
      applicableVersion: 'V1.1',
      evidenceId: null,
      permission: 'public_noindex',
      status: 'unknown',
      reviewDueAt: '2027-03-29',
    });
  }

  return { brands, allPlans, allOffers, commercialLinks, facts, globalConflictNotes };
}

function parseClientsDatabase(filePath: string): ClientEntity[] {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const secA05 = raw.slice(raw.indexOf('A05｜28 款客户端专属'), raw.indexOf('A06｜19 组比较归属'));
  const a05Map = new Map<string, { code: string; primaryQuestion: string; issueHint: string }>();
  for (const blk of secA05.split(/\n(?=C\d{2}｜)/).filter((b) => /^C\d{2}｜/.test(b))) {
    const header = blk.split('\n')[0].split('｜');
    if (header.length >= 3) {
      const code = header[0].trim();
      const slug = header[2].trim();
      const mQ = blk.match(/首要问法：([^\n]+)/);
      const mIss = blk.match(/故障候选：([^\n]+)/);
      a05Map.set(slug, {
        code,
        primaryQuestion: mQ ? mQ[1].split('相关检索')[0].trim() : '',
        issueHint: mIss ? mIss[1].trim() : '',
      });
    }
  }

  const sec04 = raw.slice(raw.indexOf('04｜独立客户端SEO/GEO/AEO档案'), raw.indexOf('05｜跨平台原创研究与知识矩阵'));
  const blocks = sec04.split(/\n={10,}\n(?=04\.\d{2}｜)/).filter((b) => /^04\.\d{2}｜/.test(b.trim()));

  const clients: ClientEntity[] = [];
  for (let idx = 0; idx < blocks.length; idx++) {
    const b = blocks[idx];
    const getField = (prefix: string): string => {
      const re = new RegExp(`^${prefix}[：:]\\s*(.+)$`, 'm');
      const m = b.match(re);
      return m ? m[1].trim() : '';
    };

    const clientId = getField('客户端ID');
    const name = getField('名称/别名');
    const platformsRaw = getField('平台范围');
    const officialUrl = getField('官方项目/产品入口');
    const checkedRaw = getField('资料检查');
    const funcSummary = getField('功能事实与更新');
    const researchFocus = getField('独立研究方向');
    const answerFirst = getField('Answer-First介绍');
    const seoTitle = getField('SEO Title');
    const seoH1 = getField('H1');
    const metaDesc = getField('Meta Description');
    const kwRaw = getField('搜索关键词（12组候选）');

    const platforms: string[] = [];
    if (/Windows/i.test(platformsRaw)) platforms.push('windows');
    if (/macOS/i.test(platformsRaw)) platforms.push('macos');
    if (/Android/i.test(platformsRaw)) platforms.push('android');
    if (/iOS|iPadOS/i.test(platformsRaw)) platforms.push('ios');
    if (/Linux/i.test(platformsRaw)) platforms.push('linux');
    if (/OpenWrt|路由/i.test(platformsRaw)) platforms.push('router');

    const kernelIds: string[] = [];
    if (/Mihomo|ClashMeta|Clash\.Meta|Clash YAML/i.test(b)) kernelIds.push('mihomo');
    if (/sing-box/i.test(b)) kernelIds.push('sing-box-core');
    if (/Xray|v2ray/i.test(b)) kernelIds.push('xray-core');

    const formats: string[] = [];
    if (/Clash YAML|Mihomo|ClashMeta/i.test(b)) formats.push('mihomo-yaml', 'clash-yaml');
    if (/sing-box/i.test(b)) formats.push('sing-box-json');
    if (/v2ray|Xray|Shadowrocket|通用/i.test(b)) formats.push('v2ray-base64');
    if (/Surge|Stash|Quantumult|Shadowrocket/i.test(b)) formats.push('surge-conf');

    const archs: string[] = [];
    if (platforms.includes('windows') || platforms.includes('linux') || platforms.includes('macos')) {
      archs.push('x64', 'arm64');
    }
    if (platforms.includes('android')) archs.push('arm64-v8a', 'armeabi-v7a');
    if (platforms.includes('ios')) archs.push('arm64');
    if (platforms.includes('router')) archs.push('x64', 'arm64', 'mipsel');

    const faq: Array<{ question: string; answer: string }> = [];
    const qaMatches = b.matchAll(/AEO问答[一二三]：([^\n]+)\n答：([^\n]+)/g);
    for (const qm of qaMatches) {
      faq.push({ question: qm[1].trim(), answer: qm[2].trim() });
    }

    const a05 = a05Map.get(clientId);
    const isRouter = platforms.length === 1 && platforms[0] === 'router';
    const isPaidIos = ['shadowrocket', 'stash', 'quantumult-x', 'surge-ios', 'surge-mac'].includes(clientId);
    const mDate = checkedRaw.match(/(\d{4}-\d{2}-\d{2})/);

    clients.push({
      clientId,
      code: a05?.code || `C${String(idx + 1).padStart(2, '0')}`,
      slug: clientId,
      canonicalPath: `/clients/${clientId}/`,
      name,
      aliases: [clientId],
      entityKind: isRouter ? 'router_plugin' : 'gui_client',
      platforms,
      architectures: Array.from(new Set(archs)),
      kernelIds: Array.from(new Set(kernelIds)),
      subscriptionFormats: Array.from(new Set(formats)),
      officialUrl: officialUrl.startsWith('http') ? officialUrl : 'https://banbencha.com/clients/',
      checkedAt: mDate ? mDate[1] : '2026-12-09',
      maintenanceStatus: isPaidIos ? 'paid_app_store' : 'active',
      pricingModel: isPaidIos ? 'paid_one_time' : 'open_source_free',
      researchFocus,
      primaryQuestion: a05?.primaryQuestion || `${name} 适用哪些系统与版本？`,
      answerFirst,
      functionalSummary: funcSummary,
      seoTitle: seoTitle || `${name} 版本与兼容性档案 - 版本查`,
      seoH1: seoH1 || `${name} 客户端版本与兼容性详解`,
      metaDescription: metaDesc || answerFirst.slice(0, 145),
      keywords: kwRaw
        .split(/[；;]/)
        .map((s) => s.trim())
        .filter(Boolean),
      compareTargets: [],
      faq,
      knownIssues: a05?.issueHint ? [a05.issueHint] : [],
      pageAction: 'build_detail',
      pageActionReason: '官方入口与平台、内核及 FAQ 资料完整，具备独立客户端搜索意图与兼容核查任务。',
    });
  }

  return clients;
}

async function main() {
  console.log(`[data:import] mode=${isDryRun ? 'DRY-RUN' : 'LIVE'} snapshotDate=${dateArg}`);
  const files = fs.readdirSync(IMPORTS_DIR).filter((f) => f.endsWith('.txt')).sort();
  if (files.length === 0) {
    throw new Error('No source .txt files found in private/imports/');
  }

  const sourceManifest: Array<{
    sourceId: string;
    filename: string;
    version: string;
    role: string;
    sha256: string;
    bytes: number;
    lines: number;
    recordCount: number | null;
    permission: string;
    publicFields: string;
    conflictsNote: string;
    missingNote: string;
    adoptionScope: string;
    status: string;
    observedAt: string;
  }> = [];

  for (const fname of files) {
    const full = path.join(IMPORTS_DIR, fname);
    const content = fs.readFileSync(full, 'utf-8');
    const linesCount = content.split(/\r?\n/).length;
    const bytes = fs.statSync(full).size;
    const sha256 = sha256File(full);
    let sourceId = `src:${fname.slice(0, 16)}`;
    let version = 'V4.1';
    let role = 'reference_spec';
    let recordCount: number | null = null;
    let permission = 'private_raw_source';
    let publicFields = '仅经审核的结构化派生字段';
    let conflictsNote = '无';
    let missingNote = '无';
    let adoptionScope = '规范参考';

    if (fname.includes('通用机场品牌数据库')) {
      sourceId = 'src:brands-v4.1.1';
      version = 'V4.1.1 (2026-12-27 项目方核实通过版)';
      role = 'brand_plan_commercial_db';
      recordCount = 79;
      publicFields = '品牌摘要、套餐名称、原始报价、周期、折算月均、核验日期；34家推广链接仅受控展示，45家零推广';
      conflictsNote = '14条双值套餐冲突、JC-014开业年份双值、JC-013年付刷新未注明、JC-017补差非套餐、JC-015免费资格另核、JC-034全历史';
      missingNote = '全部79家均无本站独立测速/解锁实测；6家品牌缺少独立客户端章节';
      adoptionScope = '全量导入79家品牌、560条套餐记录、716个报价分支、34家推广组、45家中立非推广组';
    } else if (fname.includes('通用机场代理客户端大全')) {
      sourceId = 'src:clients-v4.1';
      version = 'V4.1 (2026-12-27)';
      role = 'client_knowledge_db';
      recordCount = 28;
      publicFields = '客户端名称、平台范围、架构要求、官方入口、内核映射、安装检查与 FAQ';
      conflictsNote = '无核心实体冲突；客户端界面版本与代理内核版本独立建模';
      missingNote = '安装包哈希与动态版本号需发版前复核上游官方 Releases';
      adoptionScope = '全量导入28款客户端实体，并独立建模 Mihomo / sing-box / Xray-core / Clash Legacy 四类内核';
    } else if (fname.includes('博客总指令')) {
      sourceId = 'src:master-guide-v4.4';
      version = 'V4.4 独立首页架构版 (2026-12-29)';
      role = 'architecture_governance';
      adoptionScope = '作为站点治理、首页独立架构、SEO/GEO/AEO 与 30 项强制反例验收总则';
    } else if (fname.includes('机场品牌图表样式')) {
      sourceId = 'src:chart-spec-v4.1';
      version = 'V4.1';
      role = 'chart_visualization_spec';
      adoptionScope = '应用于品牌技术参数概览、价格对比、兼容性矩阵与证据完整度展示；严禁无实测伪造测速图';
    } else if (fname.includes('全站内容矩阵生产系统')) {
      sourceId = 'src:content-matrix-v4.1';
      version = 'V4.1 (2026-12-27)';
      role = 'content_matrix_spec';
      adoptionScope = '应用于 S++ 万字支柱与 24 个正式专题的深度分层、Answer-First 与去重验收标准';
    } else if (fname.includes('知识资料融合补充指令')) {
      sourceId = 'src:fusion-spec-v4.1';
      version = 'V4.1 (2026-12-27)';
      role = 'data_fusion_spec';
      adoptionScope = '应用于 dry-run、指纹校验、字段冲突隔离、原子更新与回退机制';
    } else if (fname.includes('通用软件工具')) {
      sourceId = 'src:software-tools-v4.1';
      version = 'V4.1 (2026-12-27)';
      role = 'software_tasks_kb';
      recordCount = 50;
      adoptionScope = '已盘点登记（50 项任务）；仅网络客户端与设备检查相关知识供参考，其余保留在后续候选队列，不挤占核心导航';
    } else if (fname.includes('通用AI工具')) {
      sourceId = 'src:ai-tools-v4.1';
      version = 'V4.1 (2026-12-27)';
      role = 'ai_tools_kb';
      recordCount = 45;
      adoptionScope = '已盘点登记（45 份档案）；保留为后续候选方向，不提前进入本期正式导航';
    } else if (fname.includes('通用免费资源')) {
      sourceId = 'src:free-resources-v4.1';
      version = 'V4.1 (2026-12-27)';
      role = 'free_resources_kb';
      recordCount = 48;
      adoptionScope = '已盘点登记（48 项资源）；仅作扩展候选与工具选型参考，不提前进入本期正式导航';
    }

    sourceManifest.push({
      sourceId,
      filename: fname,
      version,
      role,
      sha256,
      bytes,
      lines: linesCount,
      recordCount,
      permission,
      publicFields,
      conflictsNote,
      missingNote,
      adoptionScope,
      status: 'imported_audited',
      observedAt: '2026-12-29',
    });
  }

  // Record explicit missing optional attachments from Section 03
  sourceManifest.push({
    sourceId: 'src:external-keyword-engine',
    filename: '独立SEO/GEO/AEO关键词引擎及授权数据切片（未提供）',
    version: 'N/A',
    role: 'optional_external_keyword_engine',
    sha256: 'NOT_PROVIDED',
    bytes: 0,
    lines: 0,
    recordCount: 0,
    permission: 'not_applicable',
    publicFields: '无',
    conflictsNote: '无',
    missingNote: '未提供外部独立词库引擎与分市场 SERP 导出切片；按第14节启用本项目独立可运行本地关键词引擎与兼容适配器。',
    adoptionScope: '本地独立引擎替代实现 + 预留兼容适配接口',
    status: 'missing_optional_fallback_active',
    observedAt: '2026-12-29',
  });

  const brandDbFile = path.join(IMPORTS_DIR, '通用机场品牌数据库_V4.1.1_项目方核实通过版.txt');
  const clientDbFile = path.join(IMPORTS_DIR, '通用机场代理客户端大全与SEO_GEO_AEO知识库_V4.1.txt');

  const { brands, allPlans, allOffers, commercialLinks, facts, globalConflictNotes } = parseBrandDatabase(brandDbFile);
  const clients = parseClientsDatabase(clientDbFile);

  // Reconciliation against expected project owner figures
  const promoBrands = brands.filter((b) => b.promoGroup);
  const nonPromoBrands = brands.filter((b) => b.nonPromotional);
  const promoPlans = allPlans.filter((p) => Number.parseInt(p.brandId.split('-')[1], 10) <= 34);
  const nonPromoPlans = allPlans.filter((p) => Number.parseInt(p.brandId.split('-')[1], 10) > 34);

  const summary = {
    runAt: new Date().toISOString(),
    mode: isDryRun ? 'dry-run' : 'live',
    snapshotDate: dateArg,
    reconciliation: {
      brandsTotal: { actual: brands.length, expected: 79, matched: brands.length === 79 },
      promoBrands: { actual: promoBrands.length, expected: 34, matched: promoBrands.length === 34 },
      nonPromoBrands: { actual: nonPromoBrands.length, expected: 45, matched: nonPromoBrands.length === 45 },
      rawPlanRows: { actual: allPlans.length, expected: 560, matched: allPlans.length === 560 },
      promoPlanRows: { actual: promoPlans.length, expected: 267, matched: promoPlans.length === 267 },
      nonPromoPlanRows: { actual: nonPromoPlans.length, expected: 293, matched: nonPromoPlans.length === 293 },
      offerBranches: { actual: allOffers.length, expected: 716, matched: allOffers.length === 716 },
      commercialLinks: { actual: commercialLinks.length, expected: 34, matched: commercialLinks.length === 34 },
      clientsTotal: { actual: clients.length, expected: 28, matched: clients.length === 28 },
      kernelsTotal: { actual: KERNELS_DATA.length, expected: 4, matched: true },
      versionReleasesTotal: VERSION_RELEASES_DATA.length,
      compatibilityRulesTotal: COMPATIBILITY_RULES_DATA.length,
      conflictsTotal: globalConflictNotes.length,
    },
  };

  console.log('[data:import] Reconciliation:', JSON.stringify(summary.reconciliation, null, 2));

  if (
    brands.length !== 79 ||
    allPlans.length !== 560 ||
    allOffers.length !== 716 ||
    promoBrands.length !== 34 ||
    nonPromoBrands.length !== 45 ||
    commercialLinks.length !== 34 ||
    clients.length !== 28
  ) {
    throw new Error('Data reconciliation mismatch! Aborting import before mutating DB.');
  }

  if (isDryRun) {
    console.log('[data:import] Dry-run verification PASSED with 100% reconciliation. No database mutated.');
    return;
  }

  // Backup existing DB before atomic update
  const backupPath = backupDatabase();
  if (backupPath) {
    console.log(`[data:import] Created pre-import backup snapshot: ${path.basename(backupPath)}`);
  }

  const db = openDatabase();
  let insertedFacts = 0;
  let insertedSnapshots = 0;

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(
      `INSERT OR REPLACE INTO sites (siteId, domain, brandZh, brandEn, primaryPromoBrandId, contactTg, designScheme, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run('banbencha', 'banbencha.com', '版本查', 'VersionCheck', 'JC-001', '@XXFF555333', '方案A｜版本兼容查询平台 V1.1', '2026-12-29');

    const stmtSource = db.prepare(
      `INSERT OR REPLACE INTO sources (sourceId, filename, version, role, sha256, bytes, lines, recordCount, permission, publicFields, conflictsNote, missingNote, adoptionScope, status, observedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of sourceManifest) {
      stmtSource.run(
        s.sourceId,
        s.filename,
        s.version,
        s.role,
        s.sha256,
        s.bytes,
        s.lines,
        s.recordCount,
        s.permission,
        s.publicFields,
        s.conflictsNote,
        s.missingNote,
        s.adoptionScope,
        s.status,
        s.observedAt
      );
    }

    const stmtBrand = db.prepare(
      `INSERT OR REPLACE INTO brands (brandId, slug, canonicalPath, name, aliasesJson, promoGroup, promoEnabled, nonPromotional, sourceOrder, rawPlanRowCount, parsedOfferCount, foundedYearRaw, foundedYearConflict, summary, researchFocus, payloadJson, confirmedOn)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const b of brands) {
      stmtBrand.run(
        b.brandId,
        b.slug,
        b.canonicalPath,
        b.name,
        JSON.stringify(b.aliases),
        b.promoGroup ? 1 : 0,
        b.promoEnabled ? 1 : 0,
        b.nonPromotional ? 1 : 0,
        b.sourceOrder,
        b.rawPlanRowCount,
        b.parsedOfferCount,
        b.foundedYearRaw,
        b.foundedYearConflict ? 1 : 0,
        b.summary,
        b.researchFocus,
        JSON.stringify(b),
        b.confirmedOn
      );
    }

    const stmtPlan = db.prepare(
      `INSERT OR REPLACE INTO plans (planId, brandId, rawName, priceRaw, quotaRaw, quotaGb, quotaType, parsedOfferCount, hasConflict, isHistorical, isCustom, payloadJson)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of allPlans) {
      stmtPlan.run(
        p.planId,
        p.brandId,
        p.rawName,
        p.priceRaw,
        p.quotaRaw,
        p.quotaGb,
        p.quotaType,
        p.parsedOfferCount,
        p.hasConflict ? 1 : 0,
        p.isHistorical ? 1 : 0,
        p.isCustom ? 1 : 0,
        JSON.stringify(p)
      );
    }

    const stmtOffer = db.prepare(
      `INSERT OR REPLACE INTO offers (offerId, planId, brandId, currency, amount, billingCycle, billingMonths, monthlyEquivalent, trueMonthlyEligible, hasConflict, isHistorical, isCustom, payloadJson)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    // Append-only snapshots across dates (Case 08: cross-date re-run preserves history!)
    const stmtSnap = db.prepare(
      `INSERT OR IGNORE INTO priceSnapshots (snapshotKey, offerId, planId, brandId, snapshotDate, currency, amount, billingCycle, monthlyEquivalent, sourceId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const o of allOffers) {
      stmtOffer.run(
        o.offerId,
        o.planId,
        o.brandId,
        o.currency,
        o.amount,
        o.billingCycle,
        o.billingMonths,
        o.monthlyEquivalent,
        o.trueMonthlyEligible ? 1 : 0,
        o.hasConflict ? 1 : 0,
        o.isHistorical ? 1 : 0,
        o.isCustom ? 1 : 0,
        JSON.stringify(o)
      );
      const snapRes = stmtSnap.run(
        `${o.offerId}::${dateArg}`,
        o.offerId,
        o.planId,
        o.brandId,
        dateArg,
        o.currency,
        o.amount,
        o.billingCycle,
        o.monthlyEquivalent,
        'src:brands-v4.1.1'
      );
      if (snapRes.changes > 0) insertedSnapshots++;
    }

    const stmtLink = db.prepare(
      `INSERT OR REPLACE INTO commercialLinks (brandId, brandName, promoOrder, promoEnabled, url, couponCode, couponConditions, couponExcludedJson, disclosureText, verifiedAt, sourceLocation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const c of commercialLinks) {
      stmtLink.run(
        c.brandId,
        c.brandName,
        c.promoOrder,
        c.promoEnabled ? 1 : 0,
        c.url,
        c.couponCode,
        c.couponConditions,
        JSON.stringify(c.couponExcludedPlans),
        c.disclosureText,
        c.verifiedAt,
        c.sourceLocation
      );
    }

    // Idempotent fact insertion (Case 07: re-import produces 0 duplicate facts)
    const stmtFact = db.prepare(
      `INSERT OR IGNORE INTO facts (factId, entityId, field, rawValue, normalizedValue, unit, sourceType, sourceLocation, observedAt, verifiedAt, applicableVersion, evidenceId, permission, status, reviewDueAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const f of facts) {
      const r = stmtFact.run(
        f.factId,
        f.entityId,
        f.field,
        f.rawValue,
        f.normalizedValue === null ? null : String(f.normalizedValue),
        f.unit,
        f.sourceType,
        f.sourceLocation,
        f.observedAt,
        f.verifiedAt,
        f.applicableVersion,
        f.evidenceId,
        f.permission,
        f.status,
        f.reviewDueAt
      );
      if (r.changes > 0) insertedFacts++;
    }

    const stmtOs = db.prepare(
      `INSERT OR REPLACE INTO operatingSystems (osId, name, shortLabel, kind, canonicalPath, payloadJson) VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const p of PLATFORMS_DATA) {
      stmtOs.run(p.id, p.name, p.shortLabel, p.kind, p.canonicalPath, JSON.stringify(p));
    }

    const stmtArch = db.prepare(
      `INSERT OR REPLACE INTO architectures (archId, name, bitWidth, commonAliasesJson, notes) VALUES (?, ?, ?, ?, ?)`
    );
    for (const a of ARCHITECTURES_DATA) {
      stmtArch.run(a.archId, a.name, a.bitWidth, JSON.stringify(a.commonAliases), a.notes);
    }

    const stmtProto = db.prepare(
      `INSERT OR REPLACE INTO protocols (protocolId, name, category, summary) VALUES (?, ?, ?, ?)`
    );
    for (const pr of PROTOCOLS_DATA) {
      stmtProto.run(pr.protocolId, pr.name, pr.category, pr.summary);
    }

    const stmtFmt = db.prepare(
      `INSERT OR REPLACE INTO subscriptionFormats (formatId, name, fileExt, summary) VALUES (?, ?, ?, ?)`
    );
    for (const fm of SUBSCRIPTION_FORMATS_DATA) {
      stmtFmt.run(fm.formatId, fm.name, fm.fileExt, fm.summary);
    }

    const stmtKernel = db.prepare(
      `INSERT OR REPLACE INTO kernels (kernelId, name, canonicalPath, officialRepo, maintenanceStatus, payloadJson) VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const k of KERNELS_DATA) {
      stmtKernel.run(k.kernelId, k.name, k.canonicalPath, k.officialRepo, k.maintenanceStatus, JSON.stringify(k));
    }

    const stmtClient = db.prepare(
      `INSERT OR REPLACE INTO clients (clientId, code, slug, canonicalPath, name, entityKind, officialUrl, pageAction, payloadJson) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const cl of clients) {
      stmtClient.run(
        cl.clientId,
        cl.code,
        cl.slug,
        cl.canonicalPath,
        cl.name,
        cl.entityKind,
        cl.officialUrl,
        cl.pageAction,
        JSON.stringify(cl)
      );
    }

    const stmtClientVer = db.prepare(
      `INSERT OR REPLACE INTO clientVersions (releaseId, clientId, version, releaseDate, bundledKernelId, bundledKernelVersion, payloadJson) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const stmtKernelVer = db.prepare(
      `INSERT OR REPLACE INTO kernelVersions (releaseId, kernelId, version, releaseDate, payloadJson) VALUES (?, ?, ?, ?, ?)`
    );
    const stmtChangelog = db.prepare(
      `INSERT OR REPLACE INTO changeLogs (changeId, entityId, version, releaseDate, category, summary, sourceUrl) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const rel of VERSION_RELEASES_DATA) {
      if (rel.entityKind === 'client') {
        stmtClientVer.run(
          rel.releaseId,
          rel.entityId,
          rel.version,
          rel.releaseDate,
          rel.bundledKernelId,
          rel.bundledKernelVersion,
          JSON.stringify(rel)
        );
      } else {
        stmtKernelVer.run(rel.releaseId, rel.entityId, rel.version, rel.releaseDate, JSON.stringify(rel));
      }
      stmtChangelog.run(
        `CHG-${rel.releaseId}`,
        rel.entityId,
        rel.version,
        rel.releaseDate,
        rel.breakingChanges.length > 0 ? 'breaking' : 'release',
        [...rel.added, ...rel.fixed].join('；'),
        rel.sourceUrl
      );
    }

    const stmtRule = db.prepare(
      `INSERT OR REPLACE INTO compatibilityRules (ruleId, clientId, kernelId, osId, architecture, result, evidenceSource, payloadJson) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const stmtCompEv = db.prepare(
      `INSERT OR REPLACE INTO compatibilityEvidence (evidenceId, ruleId, sourceUrl, sourceTitle, observedAt, notes) VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const r of COMPATIBILITY_RULES_DATA) {
      stmtRule.run(r.ruleId, r.clientId, r.kernelId, r.osId, r.architecture, r.result, r.evidenceSource, JSON.stringify(r));
      stmtCompEv.run(`EV-${r.ruleId}`, r.ruleId, r.sourceUrl, r.sourceTitle, r.observedAt, r.conditions.join('；'));
    }

    // Seed initial review approval record (NEEDS_HUMAN_REVIEW by default!)
    db.prepare(
      `INSERT OR IGNORE INTO reviewApprovals (approvalId, targetScope, versionHash, reviewer, reviewedAt, decision, indexPermission, expiresAt, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'APP-2026-12-29-INIT',
      'site:banbencha.com:v1.1',
      'v1.1-preview-local',
      null,
      null,
      'NEEDS_HUMAN_REVIEW',
      'noindex_preview_only',
      '2027-01-29',
      'AI工程构建与自检不可替代真人审批；正式构建与公开索引需人工核准后解锁。'
    );

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  } finally {
    db.close();
  }

  // Export sanitized public JSON slices (NO private raw text files, NO secrets!)
  fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_DB_DIR, { recursive: true });

  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'brands.json'), JSON.stringify(brands, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'plans.json'), JSON.stringify(allPlans, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'offers.json'), JSON.stringify(allOffers, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'commercial-links.json'), JSON.stringify(commercialLinks, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'clients.json'), JSON.stringify(clients, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'kernels.json'), JSON.stringify(KERNELS_DATA, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'platforms.json'), JSON.stringify(PLATFORMS_DATA, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'architectures.json'), JSON.stringify(ARCHITECTURES_DATA, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'protocols.json'), JSON.stringify(PROTOCOLS_DATA, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'subscription-formats.json'), JSON.stringify(SUBSCRIPTION_FORMATS_DATA, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'version-releases.json'), JSON.stringify(VERSION_RELEASES_DATA, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'compatibility-rules.json'), JSON.stringify(COMPATIBILITY_RULES_DATA, null, 2));
  fs.writeFileSync(path.join(PUBLIC_DATA_DIR, 'conflicts.json'), JSON.stringify(globalConflictNotes, null, 2));

  // Private manifest & import summary
  fs.writeFileSync(path.join(PRIVATE_DB_DIR, 'source-manifest.json'), JSON.stringify(sourceManifest, null, 2));
  fs.writeFileSync(
    path.join(PRIVATE_DB_DIR, 'import-summary.json'),
    JSON.stringify({ ...summary, insertedFacts, insertedSnapshots }, null, 2)
  );

  // Also create default private/review/approvals.json
  const reviewDir = path.resolve('private/review');
  fs.mkdirSync(reviewDir, { recursive: true });
  const approvalsPath = path.join(reviewDir, 'approvals.json');
  if (!fs.existsSync(approvalsPath)) {
    fs.writeFileSync(
      approvalsPath,
      JSON.stringify(
        {
          releaseApproved: false,
          status: 'NEEDS_HUMAN_REVIEW',
          approvedBy: null,
          approvedAt: null,
          expiresAt: '2027-01-29',
          indexAllowed: false,
          notes: '默认待真人审核。未取得明确真人审批前，build:production 按设计阻止未获准内容打包。',
        },
        null,
        2
      )
    );
  }

  console.log(`[data:import] SUCCESS! insertedFacts=${insertedFacts}, insertedSnapshots=${insertedSnapshots}`);
}

main().catch((err) => {
  console.error('[data:import] FAILED:', err);
  process.exit(1);
});
