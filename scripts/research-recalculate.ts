import fs from 'node:fs';
import path from 'node:path';
import type { BrandRecord, ClientEntity, CompatibilityRule, KernelEntity, PlatformItem, VersionRelease } from '../src/lib/schemas';
import { calculateEvidenceCoverage, calculateTestSuccessRate } from '../src/lib/engines/research';

const DATA_DIR = path.resolve('src/data/public');
const REPORTS_DIR = path.resolve('reports');

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf-8')) as T;
}

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const brands = readJson<BrandRecord[]>('brands.json');
  const clients = readJson<ClientEntity[]>('clients.json');
  const kernels = readJson<KernelEntity[]>('kernels.json');
  const platforms = readJson<PlatformItem[]>('platforms.json');
  const releases = readJson<VersionRelease[]>('version-releases.json');
  const rules = readJson<CompatibilityRule[]>('compatibility-rules.json');

  // Frozen applicable sample definitions for reproducible coverage study (Section 12)
  const frozenClientSample = clients.length; // 28
  const clientsWithOfficialUrl = clients.filter((c) => c.officialUrl.startsWith('http')).length;
  const clientsWithKernelMap = clients.filter((c) => c.kernelIds.length > 0).length;
  const clientsWithArchSpec = clients.filter((c) => c.architectures.length > 0).length;
  const clientsWithRuleEvidence = new Set(rules.map((r) => r.clientId)).size;
  const clientsWithReleaseLog = new Set(releases.filter((r) => r.entityKind === 'client').map((r) => r.entityId)).size;

  const frozenBrandSample = brands.length; // 79
  const brandsWithClientChapter = brands.filter((b) => b.clientSectionPresent).length; // 73
  const brandsWithoutConflicts = brands.filter((b) => b.conflictCount === 0).length;

  // Group breakdown by platform / usage condition
  const byPlatform = platforms.map((p) => {
    const matched = rules.filter((r) => r.osId === p.id);
    const officialSupported = matched.filter((r) => r.result === 'official_supported').length;
    const projectSupported = matched.filter((r) => r.result === 'project_supported').length;
    const knownLimits = matched.filter((r) => r.result === 'known_limitations').length;
    const unsupported = matched.filter((r) => r.result === 'explicitly_unsupported').length;
    const conflict = matched.filter((r) => r.result === 'source_conflict').length;
    const eligibleClients =
      p.kind === 'operating_system'
        ? clients.filter((c) => c.platforms.includes(p.id)).length
        : clients.length;
    const coveredClients = new Set(matched.map((r) => r.clientId)).size;
    return {
      platformId: p.id,
      platformName: p.name,
      kind: p.kind,
      eligibleClientCount: eligibleClients,
      coveredClientCount: coveredClients,
      evidenceCoveragePercent: calculateEvidenceCoverage(coveredClients, eligibleClients),
      ruleBreakdown: {
        totalRules: matched.length,
        officialSupported,
        projectSupported,
        knownLimits,
        unsupported,
        conflict,
      },
    };
  });

  // Real site lab tests: 0 executed -> strictly null / NOT_RUN!
  const labTestStats = calculateTestSuccessRate({ success: 0, failed: 0, notTested: brands.length });

  const study = {
    studyId: 'RESEARCH-COMPAT-COVERAGE-2026-12-29',
    title: '机场客户端版本与兼容性资料覆盖研究（可复算数据集）',
    canonicalUrl: 'https://banbencha.com/research/client-compatibility/',
    frozenAt: '2026-12-29',
    methodology: {
      coverageFormula: '证据覆盖率 = 具备对应有效证据的记录数 ÷ 当期冻结的适用样本数',
      successRateFormula: '成功率 = 成功数 ÷ (成功数 + 失败数)；未执行项另列且不进入分母',
      missingRule: '缺失记录一律记为尚未核验，绝不记为明确不支持',
      exclusionCriteria: [
        '排除未获授权读取的其他历史网站正文',
        '排除非代理类航空机场与机票检索结果',
        '将 JC-034 历史快照与 14 条双值冲突套餐从当前有效价格对比中隔离',
      ],
    },
    samples: {
      clients: {
        frozenSampleCount: frozenClientSample,
        withOfficialSourceUrl: clientsWithOfficialUrl,
        officialSourceCoveragePercent: calculateEvidenceCoverage(clientsWithOfficialUrl, frozenClientSample),
        withExplicitKernelMapping: clientsWithKernelMap,
        kernelMappingCoveragePercent: calculateEvidenceCoverage(clientsWithKernelMap, frozenClientSample),
        withArchitectureSpec: clientsWithArchSpec,
        architectureCoveragePercent: calculateEvidenceCoverage(clientsWithArchSpec, frozenClientSample),
        withStructuredCompatibilityRule: clientsWithRuleEvidence,
        structuredRuleCoveragePercent: calculateEvidenceCoverage(clientsWithRuleEvidence, frozenClientSample),
        withDocumentedReleaseTimeline: clientsWithReleaseLog,
        releaseTimelineCoveragePercent: calculateEvidenceCoverage(clientsWithReleaseLog, frozenClientSample),
      },
      kernels: {
        frozenSampleCount: kernels.length,
        activeCount: kernels.filter((k) => k.maintenanceStatus === 'active').length,
        archivedCount: kernels.filter((k) => k.maintenanceStatus === 'archived').length,
      },
      brands: {
        frozenSampleCount: frozenBrandSample,
        withIndependentClientSection: brandsWithClientChapter,
        clientSectionCoveragePercent: calculateEvidenceCoverage(brandsWithClientChapter, frozenBrandSample),
        missingClientSectionBrands: brands.filter((b) => !b.clientSectionPresent).map((b) => `${b.brandId} ${b.name}`),
        withoutRegisteredConflicts: brandsWithoutConflicts,
      },
    },
    byPlatform,
    siteMeasuredExperiments: {
      status: 'NOT_RUN',
      reason: '本期仅授权本地开发、文档研究与离线工程，未授权执行外部网络测速、订阅购买或远程节点解锁测试。',
      executedCount: labTestStats.executed,
      notTestedCount: brands.length,
      successRatePercent: labTestStats.successRatePercent,
    },
  };

  fs.writeFileSync(path.join(REPORTS_DIR, 'EVIDENCE-COVERAGE-STUDY.json'), JSON.stringify(study, null, 2));
  fs.writeFileSync(path.join(DATA_DIR, 'evidence-coverage.json'), JSON.stringify(study, null, 2));
  console.log(
    `[research:recalculate] PASS: clientOfficialCoverage=${study.samples.clients.officialSourceCoveragePercent}%, brandClientSectionCoverage=${study.samples.brands.clientSectionCoveragePercent}%, siteMeasured=${study.siteMeasuredExperiments.status}`
  );
}

main();
