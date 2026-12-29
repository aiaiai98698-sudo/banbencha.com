export interface SerpResultItem {
  snapshotId: string;
  query: string;
  rawUrl: string;
  canonicalUrl: string;
  hostname: string;
  title: string;
  snippet: string;
  displayPosition: number;
  organicRank: number | null;
  resultType: 'organic' | 'ad' | 'qa' | 'video' | 'ai_overview' | 'citation';
  relevance: 'proxy_industry' | 'aviation_airport' | 'unrelated';
  userTask: string;
}

export interface SerpSnapshot {
  snapshotId: string;
  query: string;
  engine: 'bing' | 'google';
  requestedMarket: string;
  observedMarket: string;
  language: string;
  device: 'desktop' | 'mobile';
  observedAt: string;
  timezone: string;
  personalization: string;
  source: string;
  targetDepth: number;
  actualDepth: number;
  completeness: 'complete' | 'partial' | 'failed';
  failureReason: string | null;
  evidencePath: string;
  results: SerpResultItem[];
}

export interface HostHitStats {
  hostname: string;
  queryHits: number;
  urlCount: number;
  matchedQueries: string[];
}

/**
 * Case 01 & 09:
 * - Same keyword + same canonical host with 2 URLs => 1 query hit, 2 URL records.
 * - Aviation/flight results are preserved in raw logs, excluded from proxy-industry competitor stats.
 */
export function aggregateCompetitorHosts(snapshots: SerpSnapshot[]): {
  hosts: HostHitStats[];
  aviationExcludedCount: number;
} {
  const hostQueries = new Map<string, Set<string>>();
  const hostUrls = new Map<string, Set<string>>();
  let aviationExcludedCount = 0;

  for (const snap of snapshots) {
    if (snap.completeness === 'failed') continue;
    for (const item of snap.results) {
      if (item.relevance === 'aviation_airport') {
        aviationExcludedCount++;
        continue;
      }
      if (item.relevance !== 'proxy_industry' || item.resultType !== 'organic') continue;
      const host = item.hostname.toLowerCase().replace(/^www\./, '');
      if (!hostQueries.has(host)) hostQueries.set(host, new Set());
      if (!hostUrls.has(host)) hostUrls.set(host, new Set());
      hostQueries.get(host)!.add(snap.query.trim().toLowerCase());
      hostUrls.get(host)!.add(item.canonicalUrl);
    }
  }

  const hosts: HostHitStats[] = [];
  for (const [hostname, qSet] of hostQueries.entries()) {
    hosts.push({
      hostname,
      queryHits: qSet.size,
      urlCount: hostUrls.get(hostname)?.size ?? 0,
      matchedQueries: Array.from(qSet),
    });
  }
  hosts.sort((a, b) => b.queryHits - a.queryHits || b.urlCount - a.urlCount || a.hostname.localeCompare(b.hostname));
  return { hosts, aviationExcludedCount };
}

export function areSnapshotsComparable(prev: SerpSnapshot, next: SerpSnapshot): {
  comparable: boolean;
  reason: string | null;
} {
  if (prev.completeness === 'failed' || next.completeness === 'failed') {
    return { comparable: false, reason: '存在采集失败快照，禁止计算排名升降。' };
  }
  if (prev.query !== next.query) return { comparable: false, reason: '查询词不同' };
  if (prev.engine !== next.engine) return { comparable: false, reason: '搜索引擎不同' };
  if (prev.observedMarket !== next.observedMarket) return { comparable: false, reason: '市场口径变化，不可比较' };
  if (prev.device !== next.device) return { comparable: false, reason: '设备口径变化（桌面/移动），不可比较' };
  if (prev.language !== next.language) return { comparable: false, reason: '语言口径不同' };
  if (prev.source !== next.source) return { comparable: false, reason: '数据来源不同' };
  return { comparable: true, reason: null };
}

/**
 * Case 04, 05, 06:
 * - Rank improvement = oldRank - newRank (12 -> 5 => +7).
 * - Failed fetch OR market/device mismatch => null.
 */
export function calculateRankDelta(
  prev: SerpSnapshot,
  next: SerpSnapshot,
  canonicalUrl: string
): { delta: number | null; reason: string | null } {
  const cmp = areSnapshotsComparable(prev, next);
  if (!cmp.comparable) {
    return { delta: null, reason: cmp.reason };
  }
  const prevItem = prev.results.find((r) => r.canonicalUrl === canonicalUrl && r.resultType === 'organic');
  const nextItem = next.results.find((r) => r.canonicalUrl === canonicalUrl && r.resultType === 'organic');
  if (!prevItem || prevItem.organicRank === null || !nextItem || nextItem.organicRank === null) {
    return { delta: null, reason: '某期缺少该 URL 的自然排名位次' };
  }
  return { delta: prevItem.organicRank - nextItem.organicRank, reason: null };
}

/**
 * Case 02 & 03:
 * - Only 8 organic results when targetTopK=10 => cannot compute Top-10 churn (returns null).
 * - Two full Top-10 snapshots sharing 8 unique canonical URLs => churnRate = 20% (0.20).
 */
export function calculateTopKChurn(
  prev: SerpSnapshot,
  next: SerpSnapshot,
  topK = 10
): { churnRatePercent: number | null; sharedCount: number | null; reason: string | null } {
  const cmp = areSnapshotsComparable(prev, next);
  if (!cmp.comparable) return { churnRatePercent: null, sharedCount: null, reason: cmp.reason };

  const prevTop = Array.from(
    new Set(
      prev.results
        .filter((r) => r.resultType === 'organic' && r.organicRank !== null && r.organicRank <= topK)
        .map((r) => r.canonicalUrl)
    )
  );
  const nextTop = Array.from(
    new Set(
      next.results
        .filter((r) => r.resultType === 'organic' && r.organicRank !== null && r.organicRank <= topK)
        .map((r) => r.canonicalUrl)
    )
  );

  if (prev.actualDepth < topK || next.actualDepth < topK || prevTop.length < topK || nextTop.length < topK) {
    return {
      churnRatePercent: null,
      sharedCount: null,
      reason: `样本深度不足完整 Top ${topK}（前序 ${prevTop.length} 条，后序 ${nextTop.length} 条），禁止计算 Top ${topK} 退出率/更替率。`,
    };
  }

  const prevSet = new Set(prevTop);
  const shared = nextTop.filter((u) => prevSet.has(u)).length;
  const churnRatePercent = Math.round(((topK - shared) / topK) * 10000) / 100;
  return { churnRatePercent, sharedCount: shared, reason: null };
}

/**
 * Case 10 & 11:
 * - Success rate = success / (success + failed). `notTested` is listed separately, NEVER in denominator!
 * - 8 pass, 2 fail, 3 notTested => 80% (never 8/13).
 * - 0 executed => null (unknown).
 */
export function calculateTestSuccessRate(counts: {
  success: number;
  failed: number;
  notTested: number;
}): {
  executed: number;
  successRatePercent: number | null;
  statusLabel: string;
} {
  const executed = counts.success + counts.failed;
  if (executed <= 0) {
    return { executed: 0, successRatePercent: null, statusLabel: '未知（无有效执行记录）' };
  }
  const rate = Math.round((counts.success / executed) * 10000) / 100;
  return {
    executed,
    successRatePercent: rate,
    statusLabel: `${rate}%（${counts.success}/${executed}，另 ${counts.notTested} 项未测试）`,
  };
}

/**
 * Evidence coverage rate = recordsWithValidEvidence / frozenApplicableSampleCount.
 */
export function calculateEvidenceCoverage(recordsWithEvidence: number, frozenSampleCount: number): number | null {
  if (frozenSampleCount <= 0) return null;
  return Math.round((recordsWithEvidence / frozenSampleCount) * 10000) / 100;
}
