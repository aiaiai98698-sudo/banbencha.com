import { describe, expect, it } from 'vitest';
import { compareVersions, parseVersion, satisfiesRange } from '../src/lib/engines/semver';
import { evaluateCompatibility, validateQueryInputSafe } from '../src/lib/engines/compatibility';
import { computeVersionDiff } from '../src/lib/engines/version-diff';
import rulesRaw from '../src/data/public/compatibility-rules.json';
import releasesRaw from '../src/data/public/version-releases.json';
import type { CompatibilityRule, VersionRelease } from '../src/lib/schemas';

const RULES = rulesRaw as CompatibilityRule[];
const RELEASES = releasesRaw as VersionRelease[];

describe('Semver, Prerelease & Range Engine (Case 20)', () => {
  it('Case 20: properly orders 1.9 < 1.10 and prereleases < stable', () => {
    expect(compareVersions('1.9', '1.10')).toBe(-1);
    expect(compareVersions('1.10', '1.9')).toBe(1);
    expect(compareVersions('1.10.0-alpha.1', '1.10.0-beta.1')).toBe(-1);
    expect(compareVersions('1.10.0-beta.1', '1.10.0-rc.1')).toBe(-1);
    expect(compareVersions('1.10.0-rc.1', '1.10.0')).toBe(-1);
    expect(compareVersions('v2.2.3', '2.2.3')).toBe(0);
    expect(satisfiesRange('1.10.0', '>=1.9.0')).toBe(true);
    expect(satisfiesRange('1.9.7', '>=1.10.0')).toBe(false);
    expect(parseVersion('not-a-version').valid).toBe(false);
  });
});

describe('Compatibility Rules Engine (Cases 17, 18, 19, 21, 22)', () => {
  it('Case 17: returns unverified when no matching evidence exists (never infers unsupported)', () => {
    const res = evaluateCompatibility({ osId: 'linux', architecture: 'mipsel', clientId: 'potatso' }, RULES);
    expect(res[0].result).toBe('unverified');
    expect(res[0].resultLabel).toBe('尚未核验');
  });

  it('Case 18: clearly distinguishes explicitly_unsupported from unverified', () => {
    const unsup = evaluateCompatibility({ osId: 'windows', architecture: 'x86', clientId: 'clash-verge-rev', clientVersion: '2.2.3' }, RULES);
    const unv = evaluateCompatibility({ osId: 'android', architecture: 'x86', clientId: 'surge-mac' }, RULES);
    expect(unsup[0].result).toBe('explicitly_unsupported');
    expect(unv[0].result).toBe('unverified');
    expect(unsup[0].result).not.toBe(unv[0].result);
  });

  it('Case 19: same software version on different architectures returns respective accurate results', () => {
    const x64 = evaluateCompatibility(
      { osId: 'windows', osVersion: '11.0', architecture: 'x64', clientId: 'clash-verge-rev', clientVersion: '2.2.3', kernelId: 'mihomo', kernelVersion: '1.19.2' },
      RULES
    );
    const arm64 = evaluateCompatibility(
      { osId: 'windows', osVersion: '11.0', architecture: 'arm64', clientId: 'clash-verge-rev', clientVersion: '2.2.3', kernelId: 'mihomo', kernelVersion: '1.19.2' },
      RULES
    );
    const x86 = evaluateCompatibility(
      { osId: 'windows', osVersion: '10.0', architecture: 'x86', clientId: 'clash-verge-rev', clientVersion: '2.2.3' },
      RULES
    );
    expect(x64[0].result).toBe('official_supported');
    expect(arm64[0].result).toBe('known_limitations');
    expect(x86[0].result).toBe('explicitly_unsupported');
  });

  it('Case 21: client version and kernel version are evaluated independently', () => {
    const goodClientBadKernel = evaluateCompatibility(
      { osId: 'windows', osVersion: '11.0', architecture: 'x64', clientId: 'clash-verge-rev', clientVersion: '2.2.3', kernelId: 'mihomo', kernelVersion: '1.10.0' },
      RULES
    );
    expect(goodClientBadKernel[0].clientVersionCheck).toBe('matched');
    expect(goodClientBadKernel[0].kernelVersionCheck).toBe('out_of_range');
    expect(goodClientBadKernel[0].result).toBe('known_limitations');

    const badClientGoodKernel = evaluateCompatibility(
      { osId: 'windows', osVersion: '11.0', architecture: 'x64', clientId: 'clash-verge-rev', clientVersion: '1.5.0', kernelId: 'mihomo', kernelVersion: '1.19.2' },
      RULES
    );
    expect(badClientGoodKernel[0].clientVersionCheck).toBe('out_of_range');
    expect(badClientGoodKernel[0].kernelVersionCheck).toBe('matched');
    expect(badClientGoodKernel[0].result).toBe('unverified');
  });

  it('Case 22: source_conflict NEVER returns supported', () => {
    const res = evaluateCompatibility(
      { osId: 'windows', architecture: 'x64', clientId: 'clash-nyanpasu', kernelId: 'clash-legacy', protocolId: 'hysteria2' },
      RULES
    );
    expect(res[0].result).toBe('source_conflict');
    expect(res[0].conflictDetails.length).toBeGreaterThanOrEqual(2);
  });

  it('Rejects subscription URLs, node links, or tokens cleanly for privacy protection', () => {
    const bad1 = validateQueryInputSafe({ clientVersion: 'https://example.com/api/v1/subscribe?token=abc123456' });
    const bad2 = validateQueryInputSafe({ kernelVersion: 'vless://uuid@example.com:443' });
    expect(bad1.valid).toBe(false);
    expect(bad2.valid).toBe(false);
  });
});

describe('Version Diff Engine (Case 30)', () => {
  it('aggregates real documented releases and handles empty/invalid/downgrade cleanly', () => {
    const diff = computeVersionDiff('sing-box-core', '1.9.7', '1.11.4', RELEASES);
    expect(diff.valid).toBe(true);
    expect(diff.direction).toBe('upgrade');
    expect(diff.matchedReleases.length).toBe(3); // 1.10.0-beta.1, 1.10.7, 1.11.4
    expect(diff.breakingChanges.length).toBeGreaterThan(0);

    const empty = computeVersionDiff('sing-box-core', '', '1.11.4', RELEASES);
    expect(empty.valid).toBe(false);

    const invalid = computeVersionDiff('sing-box-core', 'badver', '1.11.4', RELEASES);
    expect(invalid.valid).toBe(false);

    const down = computeVersionDiff('clash-verge-rev', '2.2.3', '1.7.7', RELEASES);
    expect(down.direction).toBe('downgrade');
    expect(down.uncertainties.some((u) => u.includes('回退'))).toBe(true);
  });
});
