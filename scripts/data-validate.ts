import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import {
  BrandRecordSchema,
  ClientEntitySchema,
  CommercialLinkSchema,
  CompatibilityRuleSchema,
  KernelEntitySchema,
  OfferBranchSchema,
  PlanRecordSchema,
  PlatformItemSchema,
  VersionReleaseSchema,
} from '../src/lib/schemas';

const DATA_DIR = path.resolve('src/data/public');

function loadJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf-8'));
}

function main() {
  const brands = z.array(BrandRecordSchema).parse(loadJson('brands.json'));
  const plans = z.array(PlanRecordSchema).parse(loadJson('plans.json'));
  const offers = z.array(OfferBranchSchema).parse(loadJson('offers.json'));
  const links = z.array(CommercialLinkSchema).parse(loadJson('commercial-links.json'));
  const clients = z.array(ClientEntitySchema).parse(loadJson('clients.json'));
  const kernels = z.array(KernelEntitySchema).parse(loadJson('kernels.json'));
  const platforms = z.array(PlatformItemSchema).parse(loadJson('platforms.json'));
  const releases = z.array(VersionReleaseSchema).parse(loadJson('version-releases.json'));
  const rules = z.array(CompatibilityRuleSchema).parse(loadJson('compatibility-rules.json'));

  const errors: string[] = [];

  // Structural & domain assertions
  if (brands.length !== 79) errors.push(`Expected 79 brands, got ${brands.length}`);
  if (plans.length !== 560) errors.push(`Expected 560 raw plan rows, got ${plans.length}`);
  if (offers.length !== 716) errors.push(`Expected 716 offer branches, got ${offers.length}`);
  if (links.length !== 34) errors.push(`Expected 34 commercial links, got ${links.length}`);
  if (clients.length !== 28) errors.push(`Expected 28 clients, got ${clients.length}`);

  // Non-promotional isolation check: JC-035..JC-079 MUST NOT have any commercial link!
  const nonPromoIds = new Set(brands.filter((b) => b.nonPromotional).map((b) => b.brandId));
  if (nonPromoIds.size !== 45) errors.push(`Expected 45 non-promotional brands, got ${nonPromoIds.size}`);
  for (const link of links) {
    if (nonPromoIds.has(link.brandId)) {
      errors.push(`CRITICAL: Non-promotional brand ${link.brandId} has a commercial link!`);
    }
  }

  // Guangsuyun JC-001 checks
  const gsy = brands.find((b) => b.brandId === 'JC-001');
  if (!gsy || gsy.canonicalPath !== '/brands/guangsuyun/' || gsy.name !== '光速云') {
    errors.push('JC-001 光速云 canonicalPath or identity mismatch');
  }
  const gsyLink = links.find((l) => l.brandId === 'JC-001');
  if (!gsyLink || gsyLink.couponCode !== 'AMM' || !gsyLink.couponExcludedPlans.includes('JC-001-P01')) {
    errors.push('JC-001 光速云 coupon AMM exclusion rules mismatch');
  }

  // Platform vs Usage Condition distinction (Section 06)
  const multiDev = platforms.find((p) => p.id === 'multi-device');
  const legacy = platforms.find((p) => p.id === 'legacy');
  if (!multiDev || multiDev.kind !== 'usage_condition') {
    errors.push('multi-device MUST be modeled as usage_condition, never operating_system');
  }
  if (!legacy || legacy.kind !== 'usage_condition') {
    errors.push('legacy MUST be modeled as usage_condition, never operating_system');
  }

  // Kernel entity separation check (Section 08)
  const mihomo = kernels.find((k) => k.kernelId === 'mihomo');
  if (!mihomo || mihomo.entityKind !== 'proxy_kernel') {
    errors.push('Mihomo must be explicitly modeled as proxy_kernel');
  }

  // Referential integrity: every plan brandId exists, every offer planId exists
  const brandIds = new Set(brands.map((b) => b.brandId));
  const planIds = new Set(plans.map((p) => p.planId));
  for (const p of plans) {
    if (!brandIds.has(p.brandId)) errors.push(`Orphan plan ${p.planId} -> missing brand ${p.brandId}`);
  }
  for (const o of offers) {
    if (!planIds.has(o.planId)) errors.push(`Orphan offer ${o.offerId} -> missing plan ${o.planId}`);
  }

  // Verify no annual-only plan sneaks into trueMonthlyEligible
  for (const o of offers) {
    if (o.billingCycle !== 'month' && o.trueMonthlyEligible) {
      errors.push(`Non-monthly offer ${o.offerId} (${o.billingCycle}) falsely marked trueMonthlyEligible`);
    }
  }

  if (errors.length > 0) {
    console.error('[data:validate] FAILED with errors:\n - ' + errors.join('\n - '));
    process.exit(1);
  }

  console.log(
    `[data:validate] PASS: ${brands.length} brands (34 promo / 45 non-promo), ${plans.length} plans, ${offers.length} offers, ${links.length} links, ${clients.length} clients, ${kernels.length} kernels, ${releases.length} releases, ${rules.length} compatibility rules.`
  );
}

main();
