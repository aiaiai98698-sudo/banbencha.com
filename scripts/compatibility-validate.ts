import fs from 'node:fs';
import path from 'node:path';
import type { CompatibilityRule } from '../src/lib/schemas';
import { evaluateCompatibility } from '../src/lib/engines/compatibility';

const DATA_DIR = path.resolve('src/data/public');
const REPORTS_DIR = path.resolve('reports');

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const rules = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'compatibility-rules.json'), 'utf-8')) as CompatibilityRule[];

  const scenarios = [
    { name: 'Windows x64 Clash Verge Rev 2.2.3 + Mihomo 1.19.2', q: { osId: 'windows', osVersion: '11.0', architecture: 'x64', clientId: 'clash-verge-rev', clientVersion: '2.2.3', kernelId: 'mihomo', kernelVersion: '1.19.2' }, expect: 'official_supported' },
    { name: 'Windows ARM64 Clash Verge Rev 2.2.3 (same version, different arch)', q: { osId: 'windows', osVersion: '11.0', architecture: 'arm64', clientId: 'clash-verge-rev', clientVersion: '2.2.3', kernelId: 'mihomo', kernelVersion: '1.19.2' }, expect: 'known_limitations' },
    { name: 'Windows x86 (32-bit) Clash Verge Rev 2.2.3 (hard incompatibility)', q: { osId: 'windows', osVersion: '10.0', architecture: 'x86', clientId: 'clash-verge-rev', clientVersion: '2.2.3' }, expect: 'explicitly_unsupported' },
    { name: 'Missing evidence combo -> unverified (never unsupported)', q: { osId: 'linux', architecture: 'mipsel', clientId: 'potatso' }, expect: 'unverified' },
    { name: 'Source conflict combo -> source_conflict (never supported)', q: { osId: 'windows', architecture: 'x64', clientId: 'clash-nyanpasu', kernelId: 'clash-legacy', protocolId: 'hysteria2' }, expect: 'source_conflict' },
    { name: 'Windows 7 legacy condition -> explicitly_unsupported', q: { osId: 'legacy', osVersion: '6.1', architecture: 'x64', clientId: 'clash-verge-rev', clientVersion: '2.2.3' }, expect: 'explicitly_unsupported' },
  ];

  const results = scenarios.map((s) => {
    const evals = evaluateCompatibility(s.q, rules);
    const actual = evals[0]?.result ?? 'unverified';
    return { name: s.name, expected: s.expect, actual, pass: actual === s.expect, ruleId: evals[0]?.ruleId ?? null };
  });

  const allPass = results.every((r) => r.pass);
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'COMPATIBILITY-TEST-REPORT.json'),
    JSON.stringify({ validatedAt: '2026-12-29', rulesCount: rules.length, allPass, results }, null, 2)
  );
  console.log(`[compatibility:validate] ${allPass ? 'PASS' : 'FAIL'} (${results.filter((r) => r.pass).length}/${results.length} scenarios)`);
  if (!allPass) process.exit(1);
}

main();
