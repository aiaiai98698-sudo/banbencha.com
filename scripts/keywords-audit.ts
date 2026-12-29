import fs from 'node:fs';
import path from 'node:path';
import { openDatabase } from './lib/db';

const PRIVATE_REPORTS_DIR = path.resolve('private/reports');
const REPORTS_DIR = path.resolve('reports');
const LAYER_TARGET = 15000;
const STRATEGIC_TARGET = 1000;

function main() {
  const db = openDatabase();
  const total = (db.prepare(`SELECT COUNT(*) AS c FROM keywords WHERE siteId = 'banbencha'`).get() as { c: number }).c;
  const distinctNorm = (
    db.prepare(`SELECT COUNT(DISTINCT normalizedKeyword || '||' || language || '||' || market) AS c FROM keywords WHERE siteId = 'banbencha'`).get() as {
      c: number;
    }
  ).c;
  const duplicatesInFinal = total - distinctNorm;
  const byBank = db
    .prepare(`SELECT bank, COUNT(*) AS c FROM keywords WHERE siteId = 'banbencha' GROUP BY bank ORDER BY c DESC`)
    .all() as Array<{ bank: string; c: number }>;

  const nonNullMetrics = (
    db
      .prepare(
        `SELECT COUNT(*) AS c FROM keywords WHERE siteId = 'banbencha' AND (
          json_extract(payloadJson, '$.searchVolume') IS NOT NULL OR
          json_extract(payloadJson, '$.cpc') IS NOT NULL OR
          json_extract(payloadJson, '$.kd') IS NOT NULL OR
          json_extract(payloadJson, '$.impressions') IS NOT NULL OR
          json_extract(payloadJson, '$.clicks') IS NOT NULL OR
          json_extract(payloadJson, '$.position') IS NOT NULL OR
          json_extract(payloadJson, '$.conversions') IS NOT NULL
        )`
      )
      .get() as { c: number }
  ).c;

  const multiOwner = db
    .prepare(
      `SELECT normalizedKeyword, COUNT(DISTINCT primaryUrl) AS urls FROM keywords WHERE siteId = 'banbencha' GROUP BY normalizedKeyword HAVING urls > 1`
    )
    .all();
  const foreignSiteRows = (db.prepare(`SELECT COUNT(*) AS c FROM keywords WHERE siteId != 'banbencha'`).get() as { c: number }).c;
  db.close();

  const masterCsv = path.join(PRIVATE_REPORTS_DIR, 'KEYWORD-MASTER.csv');
  const layerCsv = path.join(PRIVATE_REPORTS_DIR, 'KEYWORD-LAYER-COVERAGE.csv');
  const strategicCsv = path.join(PRIVATE_REPORTS_DIR, 'STRATEGIC-TERM-COVERAGE.csv');

  if (!fs.existsSync(masterCsv) || !fs.existsSync(layerCsv) || !fs.existsSync(strategicCsv)) {
    console.error('[keywords:audit] FAILED: Missing isolated reports in private/reports/. Run npm run keywords:discover first.');
    process.exit(1);
  }

  const csvLines = fs.readFileSync(masterCsv, 'utf-8').trim().split('\n').length - 1;
  const strategicLines = fs.readFileSync(strategicCsv, 'utf-8').trim().split('\n').slice(1);
  const strategicCounts = strategicLines.map((l) => {
    const parts = l.split(',');
    return { term: parts[0], count: Number(parts[4]), status: parts[5] };
  });

  const layersAllPass = byBank.length === 8 && byBank.every((b) => b.c >= LAYER_TARGET);
  const strategicAllPass = strategicCounts.length > 0 && strategicCounts.every((s) => s.count >= STRATEGIC_TARGET && s.status === 'PASS');

  const status =
    total >= 120000 &&
    total === csvLines &&
    duplicatesInFinal === 0 &&
    nonNullMetrics === 0 &&
    multiOwner.length === 0 &&
    foreignSiteRows === 0 &&
    layersAllPass &&
    strategicAllPass
      ? 'PASS'
      : 'FAIL';

  const audit = {
    auditedAt: '2026-12-29',
    siteId: 'banbencha',
    isolatedMasterFile: 'private/reports/KEYWORD-MASTER.csv',
    totalKeywordsInDb: total,
    totalKeywordsInMasterCsv: csvLines,
    duplicatesInFinal,
    unknownMetricsStrictlyNull: total - nonNullMetrics,
    fabricatedMetricCount: nonNullMetrics,
    crossUrlOwnershipConflicts: multiOwner.length,
    foreignSitePollutionCount: foreignSiteRows,
    layersPassed: byBank.filter((b) => b.c >= LAYER_TARGET).length,
    byBank,
    strategicTermsTotal: strategicCounts.length,
    strategicTermsPassed: strategicCounts.filter((s) => s.count >= STRATEGIC_TARGET).length,
    strategicMinCount: Math.min(...strategicCounts.map((s) => s.count)),
    strategicMaxCount: Math.max(...strategicCounts.map((s) => s.count)),
    status,
  };

  fs.writeFileSync(path.join(REPORTS_DIR, 'KEYWORD-AUDIT.json'), JSON.stringify(audit, null, 2));
  console.log(
    `[keywords:audit] ${status}: total=${total}, duplicates=${duplicatesInFinal}, nonNullMetrics=${nonNullMetrics}, layers=${audit.layersPassed}/8, strategic=${audit.strategicTermsPassed}/${audit.strategicTermsTotal} (min=${audit.strategicMinCount}, max=${audit.strategicMaxCount}), conflicts=${multiOwner.length}`
  );
  if (status !== 'PASS') process.exit(1);
}

main();
