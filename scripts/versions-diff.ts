import fs from 'node:fs';
import path from 'node:path';
import type { VersionRelease } from '../src/lib/schemas';
import { computeVersionDiff } from '../src/lib/engines/version-diff';

const DATA_DIR = path.resolve('src/data/public');
const REPORTS_DIR = path.resolve('reports');

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const releases = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'version-releases.json'), 'utf-8')) as VersionRelease[];

  const pairs = [
    { entityId: 'clash-verge-rev', from: '1.7.7', to: '2.2.3' },
    { entityId: 'sing-box-core', from: '1.9.7', to: '1.11.4' },
    { entityId: 'sing-box-core', from: '1.9.7', to: '1.10.0-beta.1' },
    { entityId: 'mihomo', from: '1.18.10', to: '1.19.2' },
    { entityId: 'v2rayn', from: '6.60.0', to: '7.10.2' },
    { entityId: 'flclash', from: '0.8.60', to: '0.8.80' },
    { entityId: 'clash-verge-rev', from: '2.2.3', to: '1.7.7' },
  ];

  const diffs = pairs.map((p) => computeVersionDiff(p.entityId, p.from, p.to, releases));
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'VERSION-DIFF-REPORT.json'),
    JSON.stringify({ generatedAt: '2026-12-29', releaseCount: releases.length, diffs }, null, 2)
  );
  console.log(`[versions:diff] PASS: Computed ${diffs.length} documented release diffs.`);
}

main();
