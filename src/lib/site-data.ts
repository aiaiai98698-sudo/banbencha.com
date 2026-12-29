import brandsRaw from '../data/public/brands.json';
import plansRaw from '../data/public/plans.json';
import offersRaw from '../data/public/offers.json';
import commercialLinksRaw from '../data/public/commercial-links.json';
import clientsRaw from '../data/public/clients.json';
import kernelsRaw from '../data/public/kernels.json';
import platformsRaw from '../data/public/platforms.json';
import architecturesRaw from '../data/public/architectures.json';
import protocolsRaw from '../data/public/protocols.json';
import subscriptionFormatsRaw from '../data/public/subscription-formats.json';
import versionReleasesRaw from '../data/public/version-releases.json';
import compatibilityRulesRaw from '../data/public/compatibility-rules.json';
import conflictsRaw from '../data/public/conflicts.json';
import type {
  BrandRecord,
  ClientEntity,
  CommercialLink,
  CompatibilityRule,
  KernelEntity,
  OfferBranch,
  PlanRecord,
  PlatformItem,
  VersionRelease,
} from './schemas';
import { isPromoEnabled } from './site-config';

export const BRANDS = brandsRaw as BrandRecord[];
export const PLANS = plansRaw as PlanRecord[];
export const OFFERS = offersRaw as OfferBranch[];
const ALL_COMMERCIAL_LINKS = commercialLinksRaw as CommercialLink[];
export const CLIENTS = clientsRaw as ClientEntity[];
export const KERNELS = kernelsRaw as KernelEntity[];
export const PLATFORMS = platformsRaw as PlatformItem[];
export const ARCHITECTURES = architecturesRaw as Array<{
  archId: string;
  name: string;
  bitWidth: number;
  commonAliases: string[];
  notes: string;
}>;
export const PROTOCOLS = protocolsRaw as Array<{
  protocolId: string;
  name: string;
  category: string;
  summary: string;
}>;
export const SUBSCRIPTION_FORMATS = subscriptionFormatsRaw as Array<{
  formatId: string;
  name: string;
  fileExt: string;
  summary: string;
}>;
export const VERSION_RELEASES = versionReleasesRaw as VersionRelease[];
export const COMPATIBILITY_RULES = compatibilityRulesRaw as CompatibilityRule[];
export const CONFLICTS = conflictsRaw as Array<{ targetId: string; severity: string; summary: string }>;

export function getCommercialLinkForBrand(brandId: string): CommercialLink | null {
  if (!isPromoEnabled()) return null;
  const brand = BRANDS.find((b) => b.brandId === brandId);
  if (!brand || brand.nonPromotional || !brand.promoEnabled) return null;
  return ALL_COMMERCIAL_LINKS.find((l) => l.brandId === brandId && l.promoEnabled) ?? null;
}

export function getActiveCommercialLinks(): CommercialLink[] {
  if (!isPromoEnabled()) return [];
  return ALL_COMMERCIAL_LINKS.filter((l) => l.promoEnabled);
}

export function getBrandBySlug(slug: string): BrandRecord | undefined {
  return BRANDS.find((b) => b.slug === slug);
}

export function getBrandPlans(brandId: string): PlanRecord[] {
  return PLANS.filter((p) => p.brandId === brandId);
}

export function getClientBySlug(slug: string): ClientEntity | undefined {
  return CLIENTS.find((c) => c.slug === slug);
}

export function getMonthlyEligibleOffers() {
  return OFFERS.filter(
    (o) =>
      o.trueMonthlyEligible &&
      o.billingCycle === 'month' &&
      !o.hasConflict &&
      !o.isHistorical &&
      !o.isCustom &&
      o.amount !== null &&
      o.currency === 'CNY'
  )
    .map((o) => {
      const plan = PLANS.find((p) => p.planId === o.planId);
      const brand = BRANDS.find((b) => b.brandId === o.brandId);
      return { offer: o, plan, brand };
    })
    .filter((x): x is { offer: OfferBranch; plan: PlanRecord; brand: BrandRecord } => Boolean(x.plan && x.brand))
    .sort((a, b) => (a.offer.amount ?? 999999) - (b.offer.amount ?? 999999) || a.brand.sourceOrder - b.brand.sourceOrder);
}

export function getAnnualOffers() {
  return OFFERS.filter(
    (o) =>
      o.billingCycle === 'year' &&
      !o.hasConflict &&
      !o.isHistorical &&
      !o.isCustom &&
      o.amount !== null &&
      o.currency === 'CNY'
  )
    .map((o) => {
      const plan = PLANS.find((p) => p.planId === o.planId);
      const brand = BRANDS.find((b) => b.brandId === o.brandId);
      return { offer: o, plan, brand };
    })
    .filter((x): x is { offer: OfferBranch; plan: PlanRecord; brand: BrandRecord } => Boolean(x.plan && x.brand))
    .sort((a, b) => (a.offer.amount ?? 999999) - (b.offer.amount ?? 999999) || a.brand.sourceOrder - b.brand.sourceOrder);
}

export function getOneTimeOffers() {
  return OFFERS.filter(
    (o) =>
      o.billingCycle === 'one_time' &&
      !o.hasConflict &&
      !o.isHistorical &&
      !o.isCustom &&
      o.amount !== null &&
      o.currency === 'CNY'
  )
    .map((o) => {
      const plan = PLANS.find((p) => p.planId === o.planId);
      const brand = BRANDS.find((b) => b.brandId === o.brandId);
      return { offer: o, plan, brand };
    })
    .filter((x): x is { offer: OfferBranch; plan: PlanRecord; brand: BrandRecord } => Boolean(x.plan && x.brand))
    .sort((a, b) => (a.offer.amount ?? 999999) - (b.offer.amount ?? 999999) || a.brand.sourceOrder - b.brand.sourceOrder);
}
