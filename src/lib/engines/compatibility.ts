import type { CompatibilityResult, CompatibilityRule, FactSourceType } from '../schemas';
import { compareVersions, parseVersion, satisfiesRange } from './semver';

export interface CompatibilityQueryInput {
  osId?: string | null;
  osVersion?: string | null;
  architecture?: string | null;
  clientId?: string | null;
  clientVersion?: string | null;
  kernelId?: string | null;
  kernelVersion?: string | null;
  formatId?: string | null;
  protocolId?: string | null;
  brandId?: string | null;
}

export interface CompatibilityEvaluationItem {
  ruleId: string | null;
  result: CompatibilityResult;
  resultLabel: string;
  evidenceSource: FactSourceType | null;
  evidenceSourceLabel: string;
  conclusion: string;
  conditions: string[];
  versionSummary: string;
  limitations: string[];
  missingFields: string[];
  conflictDetails: Array<{ source: string; observedAt: string; claim: string }>;
  observedAt: string | null;
  sourceTitle: string | null;
  sourceUrl: string | null;
  nextStepUrl: string;
  nextStepLabel: string;
  clientVersionCheck: 'matched' | 'out_of_range' | 'unchecked' | 'invalid';
  kernelVersionCheck: 'matched' | 'out_of_range' | 'unchecked' | 'invalid';
}

export const RESULT_LABELS: Record<CompatibilityResult, string> = {
  official_supported: '官方明确支持',
  project_supported: '项目资料明确支持',
  site_verified: '本站已验证',
  known_limitations: '存在已知限制',
  explicitly_unsupported: '明确不支持',
  unverified: '尚未核验',
  source_conflict: '来源冲突',
};

export const SOURCE_TYPE_LABELS: Record<FactSourceType, string> = {
  project_owner: '项目方提供',
  official_statement: '官方声明',
  third_party: '第三方观察',
  community_issue: '社区问题报告',
  site_measured: '本站实测',
  computed: '数学推算',
  editorial_analysis: '编辑分析',
};

const SECRET_PATTERNS = [
  /https?:\/\/[^\s]*?(token|sub|subscribe|password|passwd|auth|key)=/i,
  /^(vmess|vless|ss|ssr|trojan|hysteria2?):\/\//i,
];

export function validateQueryInputSafe(input: CompatibilityQueryInput): { valid: boolean; error?: string } {
  const fields = Object.values(input).filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  for (const val of fields) {
    if (val.length > 80) {
      return { valid: false, error: '输入内容过长，请仅填写枚举值或合法软件版本号，勿粘贴订阅链接或凭据。' };
    }
    for (const pat of SECRET_PATTERNS) {
      if (pat.test(val)) {
        return { valid: false, error: '出于隐私保护，本工具禁止提交订阅 URL、节点链接、Token 或账号密码。' };
      }
    }
  }
  if (input.clientVersion && input.clientVersion.trim() && !parseVersion(input.clientVersion).valid) {
    return { valid: false, error: `客户端版本号格式无法解析：${input.clientVersion}（示例：2.2.3 或 1.10.0-beta.1）` };
  }
  if (input.kernelVersion && input.kernelVersion.trim() && !parseVersion(input.kernelVersion).valid) {
    return { valid: false, error: `内核版本号格式无法解析：${input.kernelVersion}（示例：1.19.2 或 1.10.0）` };
  }
  return { valid: true };
}

function osVersionMatches(
  osVersion: string | null | undefined,
  minOs: string | null,
  maxOs: string | null
): 'matched' | 'below_min' | 'above_max' | 'unchecked' {
  if (!osVersion || !osVersion.trim()) return 'unchecked';
  if (minOs) {
    const cmp = compareVersions(osVersion, minOs);
    if (cmp !== null && cmp < 0) return 'below_min';
  }
  if (maxOs) {
    const cmp = compareVersions(osVersion, maxOs);
    if (cmp !== null && cmp > 0) return 'above_max';
  }
  return 'matched';
}

/**
 * Deterministic compatibility evaluator:
 * 1. Never infers unsupported from missing records -> returns `unverified`.
 * 2. Evaluates client version and kernel version independently.
 * 3. Evaluates CPU architecture strictly (same version, different arch -> different rule).
 * 4. Source conflicts always take precedence over positive support claims.
 * 5. Hard incompatibility hits return `explicitly_unsupported` with concrete reason.
 */
export function evaluateCompatibility(
  query: CompatibilityQueryInput,
  rules: CompatibilityRule[]
): CompatibilityEvaluationItem[] {
  const safe = validateQueryInputSafe(query);
  if (!safe.valid) {
    return [
      {
        ruleId: null,
        result: 'unverified',
        resultLabel: RESULT_LABELS.unverified,
        evidenceSource: null,
        evidenceSourceLabel: '输入校验拦阻',
        conclusion: safe.error || '输入不合法',
        conditions: [],
        versionSummary: '未执行版本匹配',
        limitations: [safe.error || '请更正输入后重试'],
        missingFields: [],
        conflictDetails: [],
        observedAt: null,
        sourceTitle: null,
        sourceUrl: null,
        nextStepUrl: '/tools/compatibility/',
        nextStepLabel: '重置查询条件',
        clientVersionCheck: 'invalid',
        kernelVersionCheck: 'invalid',
      },
    ];
  }

  // Filter candidate rules by explicitly selected dimensions
  const candidates = rules.filter((r) => {
    if (query.osId && query.osId !== 'all' && r.osId !== query.osId) return false;
    if (query.clientId && query.clientId !== 'all' && r.clientId !== query.clientId) return false;
    if (query.kernelId && query.kernelId !== 'all' && r.kernelId && r.kernelId !== query.kernelId) return false;
    if (query.architecture && query.architecture !== 'all' && r.architecture && r.architecture !== query.architecture) {
      return false;
    }
    if (query.formatId && query.formatId !== 'all' && r.formatId && r.formatId !== query.formatId) return false;
    if (query.protocolId && query.protocolId !== 'all' && r.protocolId && r.protocolId !== query.protocolId) return false;
    if (query.brandId && query.brandId !== 'all' && r.brandId && r.brandId !== query.brandId) return false;
    return true;
  });

  if (candidates.length === 0) {
    const missingFields: string[] = [];
    if (!query.osId || query.osId === 'all') missingFields.push('操作系统或使用条件');
    if (!query.clientId || query.clientId === 'all') missingFields.push('客户端实体');
    if (!query.architecture || query.architecture === 'all') missingFields.push('处理器架构');
    if (!query.clientVersion) missingFields.push('客户端版本号');
    if (!query.kernelVersion) missingFields.push('代理内核版本号');
    if (query.brandId && query.brandId !== 'all') missingFields.push('该品牌针对此客户端版本的实测或官方订阅兼容证据');

    return [
      {
        ruleId: null,
        result: 'unverified',
        resultLabel: RESULT_LABELS.unverified,
        evidenceSource: null,
        evidenceSourceLabel: '无匹配核验记录',
        conclusion:
          '当前组合暂无对应版本兼容性核验记录，按口径判定为「尚未核验」；未找到记录不代表明确不支持，请勿据此推断兼容或不兼容。',
        conditions: [
          query.osId && query.osId !== 'all' ? `系统/条件：${query.osId}` : '系统/条件：未限定',
          query.clientId && query.clientId !== 'all' ? `客户端：${query.clientId}` : '客户端：未限定',
          query.architecture && query.architecture !== 'all' ? `架构：${query.architecture}` : '架构：未限定',
        ],
        versionSummary: `客户端版本：${query.clientVersion || '未填写'} ｜ 内核版本：${query.kernelVersion || '未填写'}`,
        limitations: [
          '不能因为支持某协议或 Clash 订阅格式，就自动推断兼容所有客户端与内核版本。',
          '若需核对特定品牌套餐兼容性，请同时确认服务商是否提供第三方通用订阅权限。',
        ],
        missingFields,
        conflictDetails: [],
        observedAt: null,
        sourceTitle: '版本查兼容性证据规则',
        sourceUrl: null,
        nextStepUrl: '/research/client-compatibility/',
        nextStepLabel: '查看完整兼容性研究指南',
        clientVersionCheck: query.clientVersion ? 'unchecked' : 'unchecked',
        kernelVersionCheck: query.kernelVersion ? 'unchecked' : 'unchecked',
      },
    ];
  }

  const evaluations: CompatibilityEvaluationItem[] = [];

  for (const rule of candidates) {
    // Independent client version & kernel version evaluation
    let clientVersionCheck: CompatibilityEvaluationItem['clientVersionCheck'] = 'unchecked';
    let kernelVersionCheck: CompatibilityEvaluationItem['kernelVersionCheck'] = 'unchecked';

    if (query.clientVersion && rule.clientVersionRange) {
      const ok = satisfiesRange(query.clientVersion, rule.clientVersionRange);
      clientVersionCheck = ok === null ? 'invalid' : ok ? 'matched' : 'out_of_range';
    }
    if (query.kernelVersion && rule.kernelVersionRange) {
      const ok = satisfiesRange(query.kernelVersion, rule.kernelVersionRange);
      kernelVersionCheck = ok === null ? 'invalid' : ok ? 'matched' : 'out_of_range';
    }

    const osVerCheck = osVersionMatches(query.osVersion, rule.minimumOsVersion, rule.maximumOsVersion);

    let effectiveResult: CompatibilityResult = rule.result;
    const extraLimitations = [...rule.limitations];
    const missingFields: string[] = [];

    // Conflict always overrides positive support
    if (rule.result === 'source_conflict') {
      effectiveResult = 'source_conflict';
    } else if (osVerCheck === 'below_min') {
      effectiveResult = 'explicitly_unsupported';
      extraLimitations.unshift(
        `当前填写的系统版本（${query.osVersion}）低于证据记录的最低系统要求（${rule.minimumOsVersion}）。`
      );
    } else if (osVerCheck === 'above_max') {
      effectiveResult = 'known_limitations';
      extraLimitations.unshift(
        `当前填写的系统版本（${query.osVersion}）高于此历史规则的上限（${rule.maximumOsVersion}），需复核新版适配。`
      );
    } else if (clientVersionCheck === 'out_of_range') {
      // Missing evidence for a version outside the documented rule range -> do NOT claim unsupported unless rule itself is unsupported
      if (rule.result !== 'explicitly_unsupported') {
        effectiveResult = 'unverified';
        extraLimitations.unshift(
          `所填客户端版本（${query.clientVersion}）不在本条规则覆盖范围（${rule.clientVersionRange}）内，该版本需另行核验。`
        );
        missingFields.push(`客户端版本 ${query.clientVersion} 的对应官方发行说明`);
      }
    } else if (kernelVersionCheck === 'out_of_range') {
      if (rule.result !== 'explicitly_unsupported') {
        effectiveResult = 'known_limitations';
        extraLimitations.unshift(
          `所填内核版本（${query.kernelVersion}）超出本条规则覆盖范围（${rule.kernelVersionRange}），客户端与内核版本须分别核对。`
        );
        missingFields.push(`内核版本 ${query.kernelVersion} 与当前客户端的匹配验证`);
      }
    }

    // If user specified a brand without a brand-specific rule, downgrade blanket certainty if brand isn't explicitly matched
    if (query.brandId && query.brandId !== 'all' && !rule.brandId && effectiveResult === 'official_supported') {
      effectiveResult = 'known_limitations';
      extraLimitations.push(
        '客户端本身在该系统与架构上获官方声明支持，但所选机场品牌的订阅权限与套餐限制仍需单独核对，不能由客户端支持直接推定全套餐兼容。'
      );
      missingFields.push('指定机场品牌与套餐的第三方订阅权限证据');
    }

    if (!query.clientVersion && rule.clientVersionRange) {
      missingFields.push('未输入具体客户端版本号（当前按规则适用范围展示）');
    }
    if (!query.kernelVersion && rule.kernelVersionRange) {
      missingFields.push('未输入具体代理内核版本号（内核版本独立于客户端界面版本）');
    }

    const versionSummary = [
      `客户端规则范围：${rule.clientVersionRange ?? '未限定'}${query.clientVersion ? `（输入：${query.clientVersion}）` : ''}`,
      rule.kernelId
        ? `内核（${rule.kernelId}）范围：${rule.kernelVersionRange ?? '未限定'}${query.kernelVersion ? `（输入：${query.kernelVersion}）` : ''}`
        : '内核：见对应官方发行说明',
    ].join(' ｜ ');

    let conclusion = '';
    switch (effectiveResult) {
      case 'official_supported':
        conclusion = `依据官方资料，在满足下列系统版本与处理器架构条件时明确支持（非本站实测，不含特定机场订阅担保）。`;
        break;
      case 'project_supported':
        conclusion = `依据项目授权资料明确支持当前适用条件，具体套餐与地区可用性以实际核对为准。`;
        break;
      case 'site_verified':
        conclusion = `已由本站隔离环境实际验证通过，仅适用于对应版本、架构及测试环境。`;
        break;
      case 'known_limitations':
        conclusion = `当前组合存在明确前置条件或已知限制，请逐条核对下方限制与版本边界后再部署。`;
        break;
      case 'explicitly_unsupported':
        conclusion = `当前组合命中硬性不兼容条件（${extraLimitations[0] || '架构、系统版本或依赖不匹配'}），明确不支持。`;
        break;
      case 'source_conflict':
        conclusion = `不同来源对当前组合的支持结论存在冲突，按规则停止确定性支持判定，待进一步核验。`;
        break;
      default:
        conclusion = `当前组合缺少对应版本或环境的直接核验证据，状态为「尚未核验」（不等于明确不支持）。`;
    }

    evaluations.push({
      ruleId: rule.ruleId,
      result: effectiveResult,
      resultLabel: RESULT_LABELS[effectiveResult],
      evidenceSource: rule.evidenceSource,
      evidenceSourceLabel: SOURCE_TYPE_LABELS[rule.evidenceSource],
      conclusion,
      conditions: rule.conditions,
      versionSummary,
      limitations: extraLimitations,
      missingFields,
      conflictDetails: rule.conflictDetails ?? [],
      observedAt: rule.observedAt,
      sourceTitle: rule.sourceTitle,
      sourceUrl: rule.sourceUrl,
      nextStepUrl: rule.nextStepUrl,
      nextStepLabel: rule.nextStepLabel,
      clientVersionCheck,
      kernelVersionCheck,
    });
  }

  // Deterministic precedence sorting: source_conflict > explicitly_unsupported > known_limitations > official/project/verified > unverified
  const priority: Record<CompatibilityResult, number> = {
    source_conflict: 1,
    explicitly_unsupported: 2,
    known_limitations: 3,
    site_verified: 4,
    official_supported: 5,
    project_supported: 6,
    unverified: 7,
  };
  evaluations.sort((a, b) => priority[a.result] - priority[b.result]);

  return evaluations;
}
