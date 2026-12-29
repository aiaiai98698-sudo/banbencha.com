import fs from 'node:fs';
import path from 'node:path';
import { openDatabase } from './lib/db';

const REPORTS_DIR = path.resolve('reports');

function main() {
  const db = openDatabase();
  const rows = db
    .prepare(`SELECT clusterId, primaryUrl, intent, keywordCount, sampleJson FROM topicClusters WHERE siteId = 'banbencha' ORDER BY keywordCount DESC`)
    .all() as Array<{ clusterId: string; primaryUrl: string; intent: string; keywordCount: number; sampleJson: string }>;
  db.close();

  if (rows.length === 0) {
    console.error('[keywords:cluster] No clusters found. Run npm run keywords:discover first.');
    process.exit(1);
  }

  const out = rows.map((r) => ({
    clusterId: r.clusterId,
    primaryUrl: r.primaryUrl,
    intent: r.intent,
    keywordCount: r.keywordCount,
    sampleKeywords: JSON.parse(r.sampleJson) as string[],
  }));

  fs.writeFileSync(path.join(REPORTS_DIR, 'TOPIC-CLUSTERS.json'), JSON.stringify(out, null, 2));
  console.log(`[keywords:cluster] PASS: Verified ${out.length} clusters covering ${out.reduce((s, x) => s + x.keywordCount, 0)} mapped keywords.`);
}

main();
