import fs from 'node:fs';
import path from 'node:path';
import type { SerpSnapshot } from '../src/lib/engines/research';
import { calculateRankDelta, calculateTopKChurn } from '../src/lib/engines/research';

const REPORTS_DIR = path.resolve('reports');

function main() {
  const snapFile = path.join(REPORTS_DIR, 'SERP-SNAPSHOTS.json');
  if (!fs.existsSync(snapFile)) {
    console.error('[serp:diff] Run npm run serp:import first.');
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(snapFile, 'utf-8')) as { snapshots: SerpSnapshot[] };

  // Group snapshots by query+engine+market+device to verify comparability
  const byKey = new Map<string, SerpSnapshot[]>();
  for (const s of data.snapshots) {
    const k = `${s.query}||${s.engine}||${s.observedMarket}||${s.device}`;
    if (!byKey.has(k)) byKey.set(k, []);
    byKey.get(k)!.push(s);
  }

  let comparablePairs = 0;
  const diffs: unknown[] = [];
  for (const [k, list] of byKey.entries()) {
    if (list.length < 2) continue;
    list.sort((a, b) => a.observedAt.localeCompare(b.observedAt));
    for (let i = 1; i < list.length; i++) {
      comparablePairs++;
      const churn = calculateTopKChurn(list[i - 1], list[i], 10);
      const firstUrl = list[i].results[0]?.canonicalUrl;
      const rankDelta = firstUrl ? calculateRankDelta(list[i - 1], list[i], firstUrl) : { delta: null, reason: '无自然结果' };
      diffs.push({ key: k, prev: list[i - 1].snapshotId, next: list[i].snapshotId, churn, rankDelta });
    }
  }

  const report = {
    generatedAt: '2026-12-29',
    status: comparablePairs === 0 ? 'BLOCKED' : 'PASS',
    comparablePairs,
    reason:
      comparablePairs === 0
        ? '当前仅含单期证据等级 C 复核基线，缺少双期可比完整 Top 10 分市场快照，排名升降与 Top 10 更替率严格保留 null。'
        : null,
    diffs,
  };

  fs.writeFileSync(path.join(REPORTS_DIR, 'SERP-DIFF-REPORT.json'), JSON.stringify(report, null, 2));
  console.log(`[serp:diff] Done. comparablePairs=${comparablePairs}, status=${report.status}`);
}

main();
