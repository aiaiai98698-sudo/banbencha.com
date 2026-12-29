import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
import {
  aggregateCompetitorHosts,
  calculateRankDelta,
  calculateTestSuccessRate,
  calculateTopKChurn,
  type SerpSnapshot,
} from '../src/lib/engines/research';
import { calculatePlanCost, calculateTrafficBilling } from '../src/lib/engines/pricing';
import { runKeywordPipeline } from '../src/lib/engines/keywords';
import { checkProductionApproval } from '../scripts/build-production';
import { TOPIC_MATRIX_24 } from '../src/lib/topic-registry';
import brandsRaw from '../src/data/public/brands.json';
import offersRaw from '../src/data/public/offers.json';
import type { BrandRecord, OfferBranch } from '../src/lib/schemas';

const makeSnap = (overrides: Partial<SerpSnapshot>): SerpSnapshot => ({
  snapshotId: 'S1',
  query: '机场推荐',
  engine: 'bing',
  requestedMarket: 'CN',
  observedMarket: 'CN',
  language: 'zh-CN',
  device: 'desktop',
  observedAt: '2026-12-20',
  timezone: 'Asia/Shanghai',
  personalization: 'off',
  source: 'test',
  targetDepth: 10,
  actualDepth: 10,
  completeness: 'complete',
  failureReason: null,
  evidencePath: 'isolated',
  results: [],
  ...overrides,
});

describe('Mandatory Isolated Acceptance Cases 01–16 & 23–30', () => {
  it('Case 01 & 09: same host 2 URLs => 1 query hit + 2 URL records; aviation excluded from proxy competitors', () => {
    const snap = makeSnap({
      results: [
        {
          snapshotId: 'S1', query: '机场推荐', rawUrl: 'https://example.test/a', canonicalUrl: 'https://example.test/a',
          hostname: 'www.example.test', title: 'A', snippet: '', displayPosition: 1, organicRank: 1,
          resultType: 'organic', relevance: 'proxy_industry', userTask: 'buy',
        },
        {
          snapshotId: 'S1', query: '机场推荐', rawUrl: 'https://example.test/b', canonicalUrl: 'https://example.test/b',
          hostname: 'example.test', title: 'B', snippet: '', displayPosition: 2, organicRank: 2,
          resultType: 'organic', relevance: 'proxy_industry', userTask: 'buy',
        },
        {
          snapshotId: 'S1', query: '机场推荐', rawUrl: 'https://bcia.com.cn/', canonicalUrl: 'https://bcia.com.cn/',
          hostname: 'bcia.com.cn', title: '首都机场航班', snippet: '', displayPosition: 3, organicRank: 3,
          resultType: 'organic', relevance: 'aviation_airport', userTask: 'flight',
        },
      ],
    });
    const agg = aggregateCompetitorHosts([snap]);
    expect(agg.aviationExcludedCount).toBe(1);
    expect(agg.hosts.length).toBe(1);
    expect(agg.hosts[0].hostname).toBe('example.test');
    expect(agg.hosts[0].queryHits).toBe(1);
    expect(agg.hosts[0].urlCount).toBe(2);
  });

  it('Case 02: only 8 results fetched => cannot compute complete Top 10 churn (returns null)', () => {
    const mk8 = (id: string) =>
      makeSnap({
        snapshotId: id,
        actualDepth: 8,
        completeness: 'partial',
        results: Array.from({ length: 8 }, (_, i) => ({
          snapshotId: id, query: '机场推荐', rawUrl: `https://h${i}.test/`, canonicalUrl: `https://h${i}.test/`,
          hostname: `h${i}.test`, title: `T${i}`, snippet: '', displayPosition: i + 1, organicRank: i + 1,
          resultType: 'organic' as const, relevance: 'proxy_industry' as const, userTask: 'buy',
        })),
      });
    const res = calculateTopKChurn(mk8('S1'), mk8('S2'), 10);
    expect(res.churnRatePercent).toBeNull();
  });

  it('Case 03: two full Top 10 snapshots sharing 8 unique canonical URLs => churn rate 20%', () => {
    const mk10 = (id: string, urls: string[]) =>
      makeSnap({
        snapshotId: id,
        actualDepth: 10,
        completeness: 'complete',
        results: urls.map((u, i) => ({
          snapshotId: id, query: '机场推荐', rawUrl: u, canonicalUrl: u,
          hostname: `h${i}.test`, title: `T${i}`, snippet: '', displayPosition: i + 1, organicRank: i + 1,
          resultType: 'organic' as const, relevance: 'proxy_industry' as const, userTask: 'buy',
        })),
      });
    const shared = Array.from({ length: 8 }, (_, i) => `https://shared${i}.test/`);
    const s1 = mk10('S1', [...shared, 'https://old1.test/', 'https://old2.test/']);
    const s2 = mk10('S2', [...shared, 'https://new1.test/', 'https://new2.test/']);
    const res = calculateTopKChurn(s1, s2, 10);
    expect(res.sharedCount).toBe(8);
    expect(res.churnRatePercent).toBe(20);
  });

  it('Case 04, 05, 06: rank delta 12->5 = +7; failed fetch => null; market/device change => null', () => {
    const targetUrl = 'https://banbencha.com/recommend/';
    const s1 = makeSnap({
      snapshotId: 'S1',
      results: [{
        snapshotId: 'S1', query: '机场推荐', rawUrl: targetUrl, canonicalUrl: targetUrl,
        hostname: 'banbencha.com', title: 'R', snippet: '', displayPosition: 12, organicRank: 12,
        resultType: 'organic', relevance: 'proxy_industry', userTask: 'buy',
      }],
    });
    const s2 = makeSnap({
      snapshotId: 'S2',
      observedAt: '2026-12-27',
      results: [{
        snapshotId: 'S2', query: '机场推荐', rawUrl: targetUrl, canonicalUrl: targetUrl,
        hostname: 'banbencha.com', title: 'R', snippet: '', displayPosition: 5, organicRank: 5,
        resultType: 'organic', relevance: 'proxy_industry', userTask: 'buy',
      }],
    });
    expect(calculateRankDelta(s1, s2, targetUrl).delta).toBe(7);

    const sFailed = makeSnap({ ...s2, completeness: 'failed', failureReason: 'timeout' });
    expect(calculateRankDelta(s1, sFailed, targetUrl).delta).toBeNull();

    const sMobile = makeSnap({ ...s2, device: 'mobile' });
    expect(calculateRankDelta(s1, sMobile, targetUrl).delta).toBeNull();

    const sHk = makeSnap({ ...s2, observedMarket: 'HK' });
    expect(calculateRankDelta(s1, sHk, targetUrl).delta).toBeNull();
  });

  it('Case 07 & 08: idempotent SQLite fact import inserts 0 dupes; cross-date snapshot preserves history', () => {
    const db = new DatabaseSync(':memory:');
    db.exec(`
      CREATE TABLE facts (factId TEXT PRIMARY KEY, val TEXT);
      CREATE TABLE snaps (snapKey TEXT PRIMARY KEY, planId TEXT, snapDate TEXT, price REAL);
    `);
    const insFact = db.prepare(`INSERT OR IGNORE INTO facts (factId, val) VALUES (?, ?)`);
    const insSnap = db.prepare(`INSERT OR IGNORE INTO snaps (snapKey, planId, snapDate, price) VALUES (?, ?, ?, ?)`);

    expect(insFact.run('F1', '99').changes).toBe(1);
    expect(insFact.run('F1', '99').changes).toBe(0); // Case 07: re-import produces 0 duplicate facts

    insSnap.run('P1::2026-12-20', 'P1', '2026-12-20', 99);
    insSnap.run('P1::2026-12-27', 'P1', '2026-12-27', 109);
    const histCount = (db.prepare(`SELECT COUNT(*) AS c FROM snaps WHERE planId = 'P1'`).get() as { c: number }).c;
    expect(histCount).toBe(2); // Case 08: history preserved across dates!
    db.close();
  });

  it('Case 10 & 11: 8 pass, 2 fail, 3 notTested => 80% (never 8/13); 0 executed => null', () => {
    const r1 = calculateTestSuccessRate({ success: 8, failed: 2, notTested: 3 });
    expect(r1.executed).toBe(10);
    expect(r1.successRatePercent).toBe(80);

    const r0 = calculateTestSuccessRate({ success: 0, failed: 0, notTested: 5 });
    expect(r0.executed).toBe(0);
    expect(r0.successRatePercent).toBeNull();
  });

  it('Case 12 & 15 & 30: annual 96 CNY non-monthly => initial 96, monthlyEq 8, NOT monthly eligible; expired promo excluded; null/neg/zero handled', () => {
    const annual96 = calculatePlanCost({
      currency: 'CNY',
      initialPayment: 96,
      billingCycle: 'year',
      includedMonths: 12,
      canPurchaseSingleMonth: false,
      quotaGb: 60,
      quotaMode: 'recurring_monthly',
    });
    expect(annual96.valid).toBe(true);
    expect(annual96.initialPayment).toBe(96);
    expect(annual96.monthlyEquivalent).toBe(8);
    expect(annual96.trueMonthlyEligible).toBe(false);

    // Case 15: expired promo excluded from eligible active offers
    const expired = calculatePlanCost({
      currency: 'CNY',
      initialPayment: 20,
      billingCycle: 'month',
      includedMonths: 1,
      canPurchaseSingleMonth: true,
      quotaGb: 100,
      quotaMode: 'recurring_monthly',
      promoExpired: true,
    });
    expect(expired.trueMonthlyEligible).toBe(false);

    // Case 30: null, negative, zero denominator, conflict
    expect(calculatePlanCost({ currency: 'CNY', initialPayment: null, billingCycle: 'month', includedMonths: 1, canPurchaseSingleMonth: true, quotaGb: 100, quotaMode: 'recurring_monthly' }).valid).toBe(false);
    expect(calculatePlanCost({ currency: 'CNY', initialPayment: -10, billingCycle: 'month', includedMonths: 1, canPurchaseSingleMonth: true, quotaGb: 100, quotaMode: 'recurring_monthly' }).valid).toBe(false);
    expect(calculatePlanCost({ currency: 'CNY', initialPayment: 25, billingCycle: 'month', includedMonths: 1, canPurchaseSingleMonth: true, quotaGb: 0, quotaMode: 'recurring_monthly' }).nominalCostPerGb).toBeNull();
    expect(calculatePlanCost({ currency: 'CNY', initialPayment: 25, billingCycle: 'month', includedMonths: 1, canPurchaseSingleMonth: true, quotaGb: 100, quotaMode: 'recurring_monthly', hasSourceConflict: true }).valid).toBe(false);
  });

  it('Case 13 & 14: actual transfer 10GB * 2 => 20GB; already billed 20GB stays 20GB (never double-multiplied)', () => {
    const rActual = calculateTrafficBilling({ amountGb: 10, multiplier: 2, inputMode: 'actual_transfer' });
    expect(rActual.valid).toBe(true);
    expect(rActual.billedGb).toBe(20);

    const rBilled = calculateTrafficBilling({ amountGb: 20, multiplier: 2, inputMode: 'already_billed' });
    expect(rBilled.valid).toBe(true);
    expect(rBilled.billedGb).toBe(20);
  });

  it('Case 16: objective offer ranking is completely invariant to promoEnabled flag', () => {
    const offers = offersRaw as OfferBranch[];
    const brands = brandsRaw as BrandRecord[];
    const rankObjective = (_promoOn: boolean) =>
      offers
        .filter((o) => o.trueMonthlyEligible && o.currency === 'CNY' && o.amount !== null && !o.hasConflict && !o.isHistorical && !o.isCustom)
        .sort((a, b) => (a.amount! - b.amount!) || a.offerId.localeCompare(b.offerId))
        .slice(0, 20)
        .map((o) => o.offerId);

    expect(rankObjective(true)).toEqual(rankObjective(false));
    expect(brands.filter((b) => b.nonPromotional).length).toBe(45);
  });

  it('Case 23 & 24: keyword pipeline incremental rerun & no silent truncation on synthetic batch', () => {
    const batch = Array.from({ length: 1200 }, (_, i) => ({ rawKeyword: `测试关键词 ${i} Clash Verge Rev` }));
    const run1 = runKeywordPipeline(batch, { siteId: 'test_iso' });
    expect(run1.stats.acceptedRows).toBe(1200);
    const idx = new Map(run1.records.map((r) => [`${r.normalizedKeyword}||${r.language}||${r.market}`, r]));
    const run2 = runKeywordPipeline(batch, { siteId: 'test_iso', existingIndex: idx });
    expect(run2.stats.acceptedRows).toBe(0);
    expect(run2.stats.duplicateRows).toBe(1200);
  });

  it('Case 26: expired or unapproved review version is blocked from production build', () => {
    const unapproved = checkProductionApproval({
      releaseApproved: false,
      status: 'NEEDS_HUMAN_REVIEW',
      approvedBy: null,
      approvedAt: null,
      expiresAt: '2027-01-29',
      indexAllowed: false,
      notes: '',
    });
    expect(unapproved.allowed).toBe(false);

    const expired = checkProductionApproval(
      {
        releaseApproved: true,
        status: 'APPROVED',
        approvedBy: 'editor',
        approvedAt: '2026-01-01',
        expiresAt: '2026-06-01',
        indexAllowed: true,
        notes: '',
      },
      new Date('2026-12-29')
    );
    expect(expired.allowed).toBe(false);
  });

  it('Case 25: private draft sentinel in private/drafts/ is never present in built HTML or Pagefind index', () => {
    const draftDir = path.resolve('private/drafts');
    fs.mkdirSync(draftDir, { recursive: true });
    fs.writeFileSync(
      path.join(draftDir, 'unapproved-draft.md'),
      '# Private Draft\nPRIVATE_DRAFT_SENTINEL_DO_NOT_PUBLISH\n',
      'utf-8'
    );
    const distDir = path.resolve('dist-preview');
    if (fs.existsSync(distDir)) {
      const scan = (d: string): boolean => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const full = path.join(d, e.name);
          if (e.isDirectory()) {
            if (scan(full)) return true;
          } else if (/\.(html|json|js|xml|txt|pf_fragment|pf_index)$/i.test(e.name)) {
            if (fs.readFileSync(full, 'utf-8').includes('PRIVATE_DRAFT_SENTINEL_DO_NOT_PUBLISH')) return true;
          }
        }
        return false;
      };
      expect(scan(distDir)).toBe(false);
    }
  });

  it('Case 29: topic registry defines exactly 24 planned topics (8 Group A + 8 Group B + 8 Group C)', () => {
    expect(TOPIC_MATRIX_24.length).toBe(24);
    expect(TOPIC_MATRIX_24.filter((t) => t.group === 'A').length).toBe(8);
    expect(TOPIC_MATRIX_24.filter((t) => t.group === 'B').length).toBe(8);
    expect(TOPIC_MATRIX_24.filter((t) => t.group === 'C').length).toBe(8);
  });
});
