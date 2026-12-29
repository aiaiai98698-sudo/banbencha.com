import { z } from 'zod';

export const FactSourceTypeSchema = z.enum([
  'project_owner',
  'official_statement',
  'third_party',
  'community_issue',
  'site_measured',
  'computed',
  'editorial_analysis',
]);
export type FactSourceType = z.infer<typeof FactSourceTypeSchema>;

export const VerificationStatusSchema = z.enum([
  'verified',
  'approved',
  'pending',
  'conflict',
  'unknown',
  'historical',
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const PermissionScopeSchema = z.enum([
  'public_indexable',
  'public_noindex',
  'private_only',
  'restricted',
]);
export type PermissionScope = z.infer<typeof PermissionScopeSchema>;

export const CompatibilityResultSchema = z.enum([
  'official_supported',
  'project_supported',
  'site_verified',
  'known_limitations',
  'explicitly_unsupported',
  'unverified',
  'source_conflict',
]);
export type CompatibilityResult = z.infer<typeof CompatibilityResultSchema>;

export const EvidenceLevelSchema = z.enum(['A', 'B', 'C', 'D']);
export type EvidenceLevel = z.infer<typeof EvidenceLevelSchema>;

export const AcceptanceStatusSchema = z.enum([
  'PASS',
  'FAIL',
  'BLOCKED',
  'NOT_RUN',
  'NEEDS_HUMAN_REVIEW',
  'NOT_APPLICABLE',
]);
export type AcceptanceStatus = z.infer<typeof AcceptanceStatusSchema>;

export const FactRecordSchema = z.object({
  factId: z.string().min(1),
  entityId: z.string().min(1),
  field: z.string().min(1),
  rawValue: z.string().nullable(),
  normalizedValue: z.union([z.string(), z.number(), z.boolean()]).nullable(),
  unit: z.string().nullable(),
  sourceType: FactSourceTypeSchema,
  sourceLocation: z.string().min(1),
  observedAt: z.string().nullable(),
  verifiedAt: z.string().nullable(),
  applicableVersion: z.string().nullable(),
  evidenceId: z.string().nullable(),
  permission: PermissionScopeSchema,
  status: VerificationStatusSchema,
  reviewDueAt: z.string().nullable(),
});
export type FactRecord = z.infer<typeof FactRecordSchema>;

export const OfferBranchSchema = z.object({
  offerId: z.string().min(1),
  planId: z.string().min(1),
  brandId: z.string().min(1),
  currency: z.enum(['CNY', 'USD', 'HKD', 'EUR', 'UNKNOWN']),
  currencySymbolRaw: z.string(),
  amount: z.number().nullable(),
  billingCycle: z.enum([
    'month',
    'quarter',
    'half_year',
    'year',
    'two_year',
    'three_year',
    'one_time',
    'day',
    'unknown',
  ]),
  billingCycleRaw: z.string(),
  billingMonths: z.number().nullable(),
  monthlyEquivalent: z.number().nullable(),
  trueMonthlyEligible: z.boolean(),
  statusTags: z.array(z.string()),
  isHistorical: z.boolean(),
  isCustom: z.boolean(),
  isPromoConditional: z.boolean(),
  hasConflict: z.boolean(),
});
export type OfferBranch = z.infer<typeof OfferBranchSchema>;

export const PlanRecordSchema = z.object({
  planId: z.string().min(1),
  brandId: z.string().min(1),
  brandName: z.string().min(1),
  rawName: z.string().min(1),
  priceRaw: z.string(),
  quotaRaw: z.string(),
  quotaGb: z.number().nullable(),
  quotaType: z.enum(['recurring_monthly', 'recurring_other', 'one_time_total', 'unlimited_stated', 'unknown']),
  resetRuleRaw: z.string().nullable(),
  rolloverRaw: z.string().nullable(),
  multiplierRaw: z.string().nullable(),
  deviceLimitRaw: z.string().nullable(),
  concurrentLimitRaw: z.string().nullable(),
  validityRaw: z.string().nullable(),
  renewalRaw: z.string().nullable(),
  promoConditionRaw: z.string().nullable(),
  statusTags: z.array(z.string()),
  parsedOfferCount: z.number().int().min(0),
  hasConflict: z.boolean(),
  conflictNote: z.string().nullable(),
  isHistorical: z.boolean(),
  isCustom: z.boolean(),
  isDiffFee: z.boolean(),
  isFreeEligibility: z.boolean(),
  sourceObservedAt: z.string(),
  offers: z.array(OfferBranchSchema),
});
export type PlanRecord = z.infer<typeof PlanRecordSchema>;

export const CommercialLinkSchema = z.object({
  brandId: z.string().min(1),
  brandName: z.string().min(1),
  promoOrder: z.number().int().positive(),
  promoEnabled: z.boolean(),
  url: z.string().url(),
  couponCode: z.string().nullable(),
  couponConditions: z.string().nullable(),
  couponExcludedPlans: z.array(z.string()),
  disclosureText: z.string(),
  verifiedAt: z.string(),
  sourceLocation: z.string(),
});
export type CommercialLink = z.infer<typeof CommercialLinkSchema>;

export const BrandRecordSchema = z.object({
  brandId: z.string().min(1),
  slug: z.string().min(1),
  canonicalPath: z.string().min(1),
  name: z.string().min(1),
  aliases: z.array(z.string()),
  promoGroup: z.boolean(),
  promoEnabled: z.boolean(),
  nonPromotional: z.boolean(),
  sourceOrder: z.number().int().positive(),
  rawPlanRowCount: z.number().int().min(0),
  parsedOfferCount: z.number().int().min(0),
  foundedYearRaw: z.string().nullable(),
  foundedYearConflict: z.boolean(),
  summary: z.string(),
  characteristicsNote: z.string().optional(),
  researchFocus: z.string(),
  targetAudience: z.string(),
  decisionConstraint: z.string().optional(),
  costAccountingNote: z.string().optional(),
  rawDetailNotes: z.array(z.string()).optional(),
  decisionLimitations: z.string(),
  regionsExcerpt: z.string().nullable(),
  routesProtocolsExcerpt: z.string().nullable(),
  devicesExcerpt: z.string().nullable(),
  clientSectionPresent: z.boolean(),
  clientsExcerpt: z.string().nullable(),
  aiExcerpt: z.string().nullable(),
  streamingExcerpt: z.string().nullable(),
  riskExcerpt: z.string().nullable(),
  verificationSource: z.literal('project_owner'),
  confirmedOn: z.string(),
  siteTested: z.literal(false),
  siteTestStatus: z.literal('not_tested'),
  conflictCount: z.number().int().min(0),
  missingFields: z.array(z.string()),
  seoTitleCandidate: z.string(),
  seoH1Candidate: z.string(),
  primaryKeywords: z.array(z.string()),
  pageAction: z.enum(['build_detail', 'build_archive', 'merge_review']),
  pageActionReason: z.string(),
});
export type BrandRecord = z.infer<typeof BrandRecordSchema>;

export const PlatformItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortLabel: z.string().min(1),
  kind: z.enum(['operating_system', 'usage_condition']),
  canonicalPath: z.string().min(1),
  supportedArchitectures: z.array(z.string()),
  minSupportedCondition: z.string(),
  packageHint: z.string(),
  defaultKernelNote: z.string(),
  evidenceSummary: z.string(),
  evidenceStatus: CompatibilityResultSchema,
});
export type PlatformItem = z.infer<typeof PlatformItemSchema>;

export const KernelEntitySchema = z.object({
  kernelId: z.string().min(1),
  name: z.string().min(1),
  aliases: z.array(z.string()),
  entityKind: z.literal('proxy_kernel'),
  canonicalPath: z.string().min(1),
  officialRepo: z.string().url(),
  maintenanceStatus: z.enum(['active', 'archived', 'community_fork', 'unknown']),
  supportedProtocols: z.array(z.string()),
  configFormats: z.array(z.string()),
  latestDocumentedVersion: z.string(),
  observedAt: z.string(),
  summary: z.string(),
  limitations: z.string(),
});
export type KernelEntity = z.infer<typeof KernelEntitySchema>;

export const ClientEntitySchema = z.object({
  clientId: z.string().min(1),
  code: z.string().min(1),
  slug: z.string().min(1),
  canonicalPath: z.string().min(1),
  name: z.string().min(1),
  aliases: z.array(z.string()),
  entityKind: z.enum(['gui_client', 'router_plugin', 'proxy_kernel']),
  platforms: z.array(z.string()),
  architectures: z.array(z.string()),
  kernelIds: z.array(z.string()),
  subscriptionFormats: z.array(z.string()),
  officialUrl: z.string().url(),
  checkedAt: z.string(),
  maintenanceStatus: z.enum(['active', 'maintenance_check_required', 'paid_app_store', 'archived', 'unknown']),
  pricingModel: z.enum(['open_source_free', 'paid_one_time', 'freemium', 'unknown']),
  researchFocus: z.string(),
  primaryQuestion: z.string(),
  answerFirst: z.string(),
  functionalSummary: z.string(),
  seoTitle: z.string(),
  seoH1: z.string(),
  metaDescription: z.string(),
  keywords: z.array(z.string()),
  compareTargets: z.array(z.string()),
  faq: z.array(z.object({ question: z.string(), answer: z.string() })),
  knownIssues: z.array(z.string()),
  pageAction: z.enum(['build_detail', 'private_research_queue']),
  pageActionReason: z.string(),
});
export type ClientEntity = z.infer<typeof ClientEntitySchema>;

export const VersionReleaseSchema = z.object({
  releaseId: z.string().min(1),
  entityId: z.string().min(1),
  entityKind: z.enum(['client', 'kernel']),
  version: z.string().min(1),
  isPrerelease: z.boolean(),
  releaseDate: z.string(),
  bundledKernelId: z.string().nullable(),
  bundledKernelVersion: z.string().nullable(),
  added: z.array(z.string()),
  fixed: z.array(z.string()),
  configChanges: z.array(z.string()),
  breakingChanges: z.array(z.string()),
  knownLimitations: z.array(z.string()),
  affectedPlatforms: z.array(z.string()),
  sourceUrl: z.string().url(),
  sourceType: FactSourceTypeSchema,
  observedAt: z.string(),
});
export type VersionRelease = z.infer<typeof VersionReleaseSchema>;

export const CompatibilityRuleSchema = z.object({
  ruleId: z.string().min(1),
  clientId: z.string().min(1),
  clientVersionRange: z.string().nullable(),
  kernelId: z.string().nullable(),
  kernelVersionRange: z.string().nullable(),
  osId: z.string().min(1),
  minimumOsVersion: z.string().nullable(),
  maximumOsVersion: z.string().nullable(),
  architecture: z.string().nullable(),
  formatId: z.string().nullable(),
  protocolId: z.string().nullable(),
  brandId: z.string().nullable(),
  result: CompatibilityResultSchema,
  evidenceSource: FactSourceTypeSchema,
  conditions: z.array(z.string()),
  limitations: z.array(z.string()),
  conflictDetails: z
    .array(z.object({ source: z.string(), observedAt: z.string(), claim: z.string() }))
    .optional(),
  sourceId: z.string().min(1),
  sourceUrl: z.string().url().nullable(),
  sourceTitle: z.string(),
  observedAt: z.string(),
  verifiedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
  nextStepUrl: z.string(),
  nextStepLabel: z.string(),
});
export type CompatibilityRule = z.infer<typeof CompatibilityRuleSchema>;
