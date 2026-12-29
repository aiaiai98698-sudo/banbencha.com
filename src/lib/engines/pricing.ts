export type BillingCycle =
  | 'month'
  | 'quarter'
  | 'half_year'
  | 'year'
  | 'two_year'
  | 'three_year'
  | 'one_time'
  | 'day'
  | 'unknown';

export type QuotaMode = 'recurring_monthly' | 'recurring_cycle_total' | 'one_time_total' | 'unknown';

export interface CostCalculatorInput {
  currency: 'CNY' | 'USD' | 'HKD' | 'EUR';
  initialPayment: number | null;
  billingCycle: BillingCycle;
  includedMonths: number | null;
  canPurchaseSingleMonth: boolean;
  quotaGb: number | null;
  quotaMode: QuotaMode;
  renewalPrice?: number | null;
  promoExpired?: boolean;
  hasSourceConflict?: boolean;
  estimatedMonthlyUsageGb?: number | null;
}

export interface CostCalculatorResult {
  valid: boolean;
  error: string | null;
  currency: string;
  initialPayment: number | null;
  trueMonthlyEligible: boolean;
  trueMonthlyPrice: number | null;
  monthlyEquivalent: number | null;
  nominalCostPerGb: number | null;
  estimatedMonthsForOneTime: number | null;
  renewalNote: string;
  disqualifyingReasons: string[];
  warnings: string[];
}

export const CYCLE_MONTHS_MAP: Record<BillingCycle, number | null> = {
  month: 1,
  quarter: 3,
  half_year: 6,
  year: 12,
  two_year: 24,
  three_year: 36,
  one_time: null,
  day: null,
  unknown: null,
};

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Pure cost calculation engine enforcing all rules from Section 11 & Section 22:
 * - Annual 96 CNY non-monthly -> initialPayment: 96, monthlyEquivalent: 8, trueMonthlyEligible: false
 * - Rounds ONLY at the final display step
 * - Unknown initial payment, expired promo, source conflict, negative/zero/extreme values handled cleanly
 */
export function calculatePlanCost(input: CostCalculatorInput): CostCalculatorResult {
  const disqualifyingReasons: string[] = [];
  const warnings: string[] = [];

  if (input.hasSourceConflict) {
    disqualifyingReasons.push('存在来源冲突（双值未核对），停止用于有效对比与排序。');
    return {
      valid: false,
      error: '价格或额度存在来源冲突，已冻结计算与排序资格。',
      currency: input.currency,
      initialPayment: null,
      trueMonthlyEligible: false,
      trueMonthlyPrice: null,
      monthlyEquivalent: null,
      nominalCostPerGb: null,
      estimatedMonthsForOneTime: null,
      renewalNote: '待核验',
      disqualifyingReasons,
      warnings,
    };
  }

  if (input.promoExpired) {
    disqualifyingReasons.push('促销优惠已过期，已从有效优惠区移除，仅可作为历史资料查阅。');
  }

  if (input.initialPayment === null || Number.isNaN(input.initialPayment)) {
    return {
      valid: false,
      error: '首付金额未知（null），拒绝使用 0 或估算值替代计算。',
      currency: input.currency,
      initialPayment: null,
      trueMonthlyEligible: false,
      trueMonthlyPrice: null,
      monthlyEquivalent: null,
      nominalCostPerGb: null,
      estimatedMonthsForOneTime: null,
      renewalNote: '待核验',
      disqualifyingReasons: [...disqualifyingReasons, '首付金额未知'],
      warnings,
    };
  }

  if (input.initialPayment < 0 || !Number.isFinite(input.initialPayment) || input.initialPayment > 1_000_000) {
    return {
      valid: false,
      error: '首付金额超出合理数值范围（禁止负数或极端异常值）。',
      currency: input.currency,
      initialPayment: null,
      trueMonthlyEligible: false,
      trueMonthlyPrice: null,
      monthlyEquivalent: null,
      nominalCostPerGb: null,
      estimatedMonthsForOneTime: null,
      renewalNote: '输入无效',
      disqualifyingReasons: ['首付输入非法'],
      warnings,
    };
  }

  const months =
    input.includedMonths !== null && input.includedMonths > 0
      ? input.includedMonths
      : CYCLE_MONTHS_MAP[input.billingCycle];

  if (input.includedMonths !== null && (input.includedMonths <= 0 || !Number.isFinite(input.includedMonths))) {
    return {
      valid: false,
      error: '包含月数必须为正数（一次性套餐请留空并选择「一次性总量」）。',
      currency: input.currency,
      initialPayment: round2(input.initialPayment),
      trueMonthlyEligible: false,
      trueMonthlyPrice: null,
      monthlyEquivalent: null,
      nominalCostPerGb: null,
      estimatedMonthsForOneTime: null,
      renewalNote: '输入无效',
      disqualifyingReasons: ['包含月数非法'],
      warnings,
    };
  }

  const trueMonthlyEligible =
    input.billingCycle === 'month' && input.canPurchaseSingleMonth && !input.promoExpired;

  if (!trueMonthlyEligible) {
    if (input.billingCycle === 'one_time') {
      disqualifyingReasons.push('一次性总量套餐与周期套餐分表展示，不计入月付榜。');
      warnings.push('不限时流量仅表示标称无周期过期限制，不代表服务商永久运营。');
    } else if (input.billingCycle !== 'month' || !input.canPurchaseSingleMonth) {
      disqualifyingReasons.push('不可单月独立购买，月均折算仅作长期均摊参考，严禁计入真实月付榜。');
    }
  }

  const rawMonthlyEq = months && months > 0 ? input.initialPayment / months : null;
  const monthlyEquivalent = rawMonthlyEq !== null ? round2(rawMonthlyEq) : null;
  const trueMonthlyPrice = trueMonthlyEligible ? round2(input.initialPayment) : null;

  // Nominal unit quota cost (rounded only at final step)
  let nominalCostPerGb: number | null = null;
  if (input.quotaGb !== null) {
    if (input.quotaGb <= 0 || !Number.isFinite(input.quotaGb)) {
      warnings.push('流量额度需大于 0 才可计算单位流量成本（零分母已拒绝计算）。');
    } else if (input.quotaMode === 'recurring_monthly' && months && months > 0) {
      const totalCycleQuota = input.quotaGb * months;
      nominalCostPerGb = round2(input.initialPayment / totalCycleQuota);
    } else if (input.quotaMode === 'recurring_cycle_total' || input.quotaMode === 'one_time_total') {
      nominalCostPerGb = round2(input.initialPayment / input.quotaGb);
    } else {
      warnings.push('流量刷新与重置周期未知，禁止擅自乘以 12 估算年总流量。');
    }
  } else {
    warnings.push('流量额度未知，单位流量成本保留为空。');
  }

  let estimatedMonthsForOneTime: number | null = null;
  if (
    input.quotaMode === 'one_time_total' &&
    input.quotaGb !== null &&
    input.quotaGb > 0 &&
    input.estimatedMonthlyUsageGb !== null &&
    input.estimatedMonthlyUsageGb !== undefined &&
    input.estimatedMonthlyUsageGb > 0
  ) {
    estimatedMonthsForOneTime = round2(input.quotaGb / input.estimatedMonthlyUsageGb);
    warnings.push('一次性预计可用月数仅为基于输入月用量的算术估算，不构成运营期限承诺。');
  }

  let renewalNote = '续费价格未披露（待核验，不默认延续首购优惠）';
  if (input.renewalPrice !== null && input.renewalPrice !== undefined && input.renewalPrice >= 0) {
    renewalNote = `已知续费价：${round2(input.renewalPrice)} ${input.currency}/${input.billingCycle}`;
  }

  return {
    valid: true,
    error: null,
    currency: input.currency,
    initialPayment: round2(input.initialPayment),
    trueMonthlyEligible,
    trueMonthlyPrice,
    monthlyEquivalent,
    nominalCostPerGb,
    estimatedMonthsForOneTime,
    renewalNote,
    disqualifyingReasons,
    warnings,
  };
}

export interface TrafficMultiplierInput {
  amountGb: number | null;
  multiplier: number | null;
  inputMode: 'actual_transfer' | 'already_billed';
}

export interface TrafficMultiplierResult {
  valid: boolean;
  error: string | null;
  inputMode: 'actual_transfer' | 'already_billed';
  actualTransferGb: number | null;
  billedGb: number | null;
  appliedMultiplier: number | null;
  formulaText: string;
}

/**
 * Traffic multiplier engine (Section 11 & Section 22 Cases 13 & 14):
 * - actual_transfer: 10 GB * 2 => 20 GB
 * - already_billed: 20 GB => stays 20 GB (NEVER re-multiplied!)
 */
export function calculateTrafficBilling(input: TrafficMultiplierInput): TrafficMultiplierResult {
  if (input.amountGb === null || Number.isNaN(input.amountGb) || !Number.isFinite(input.amountGb)) {
    return {
      valid: false,
      error: '请输入有效的流量数值（GB）。',
      inputMode: input.inputMode,
      actualTransferGb: null,
      billedGb: null,
      appliedMultiplier: null,
      formulaText: '待输入有效数值',
    };
  }
  if (input.amountGb < 0 || input.amountGb > 1_000_000) {
    return {
      valid: false,
      error: '流量数值不能为负数或超过合理上限。',
      inputMode: input.inputMode,
      actualTransferGb: null,
      billedGb: null,
      appliedMultiplier: null,
      formulaText: '输入超出范围',
    };
  }

  if (input.inputMode === 'already_billed') {
    const billed = round2(input.amountGb);
    return {
      valid: true,
      error: null,
      inputMode: 'already_billed',
      actualTransferGb: null,
      billedGb: billed,
      appliedMultiplier: 1,
      formulaText: `输入值 ${billed} GB 已为计费后用量，禁止再次乘以倍率，计费结果仍为 ${billed} GB。`,
    };
  }

  if (input.multiplier === null || Number.isNaN(input.multiplier) || !Number.isFinite(input.multiplier)) {
    return {
      valid: false,
      error: '节点倍率未知（null），请先确认套餐或节点标注倍率后再计算计费量。',
      inputMode: 'actual_transfer',
      actualTransferGb: round2(input.amountGb),
      billedGb: null,
      appliedMultiplier: null,
      formulaText: '倍率未知，无法计算',
    };
  }
  if (input.multiplier < 0 || input.multiplier > 100) {
    return {
      valid: false,
      error: '流量倍率不能为负数或异常极值。',
      inputMode: 'actual_transfer',
      actualTransferGb: round2(input.amountGb),
      billedGb: null,
      appliedMultiplier: null,
      formulaText: '倍率输入非法',
    };
  }

  const billed = round2(input.amountGb * input.multiplier);
  return {
    valid: true,
    error: null,
    inputMode: 'actual_transfer',
    actualTransferGb: round2(input.amountGb),
    billedGb: billed,
    appliedMultiplier: input.multiplier,
    formulaText: `实际传输 ${input.amountGb} GB × 倍率 ${input.multiplier} = 计费流量 ${billed} GB`,
  };
}

/**
 * Safe currency-separated ranking: refuses to mix different currencies without a dated exchange rate.
 */
export function filterComparableOffers<T extends { currency: string; amount: number | null; hasConflict?: boolean; isHistorical?: boolean; isPromoConditional?: boolean }>(
  items: T[],
  targetCurrency: string,
  options: { excludeConflicts?: boolean; excludeHistorical?: boolean } = { excludeConflicts: true, excludeHistorical: true }
): { comparable: T[]; excludedCount: number } {
  const comparable: T[] = [];
  let excludedCount = 0;
  for (const item of items) {
    if (item.currency !== targetCurrency || item.amount === null) {
      excludedCount++;
      continue;
    }
    if (options.excludeConflicts && item.hasConflict) {
      excludedCount++;
      continue;
    }
    if (options.excludeHistorical && item.isHistorical) {
      excludedCount++;
      continue;
    }
    comparable.push(item);
  }
  return { comparable, excludedCount };
}
