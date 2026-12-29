export interface ParsedVersion {
  raw: string;
  normalized: string;
  major: number;
  minor: number;
  patch: number;
  extra: number[];
  prerelease: string[];
  branch: string | null;
  valid: boolean;
}

/**
 * Parses standard semver (1.9, 1.10, 2.2.3), v-prefixed (v1.19.2),
 * prerelease (1.10.0-beta.1, 2.0.0-rc.2), and non-standard branch tags
 * (e.g. 1.19.2-alpha-smart, 0.46.050-beta).
 */
export function parseVersion(input: string | null | undefined): ParsedVersion {
  if (!input || typeof input !== 'string') {
    return {
      raw: String(input ?? ''),
      normalized: '',
      major: 0,
      minor: 0,
      patch: 0,
      extra: [],
      prerelease: [],
      branch: null,
      valid: false,
    };
  }
  const raw = input.trim();
  if (!raw) {
    return { raw, normalized: '', major: 0, minor: 0, patch: 0, extra: [], prerelease: [], branch: null, valid: false };
  }

  // Strip leading v/V and build metadata (+...)
  const withoutBuild = raw.split('+')[0].replace(/^[vV]/, '').trim();
  // Match core numeric version and optional prerelease/branch suffix
  const match = withoutBuild.match(/^(\d+(?:\.\d+)*)(?:[-_](.+))?$/);
  if (!match) {
    return {
      raw,
      normalized: withoutBuild.toLowerCase(),
      major: 0,
      minor: 0,
      patch: 0,
      extra: [],
      prerelease: [],
      branch: withoutBuild.toLowerCase(),
      valid: false,
    };
  }

  const nums = match[1].split('.').map((n) => Number.parseInt(n, 10));
  if (nums.some((n) => Number.isNaN(n))) {
    return { raw, normalized: withoutBuild, major: 0, minor: 0, patch: 0, extra: [], prerelease: [], branch: null, valid: false };
  }

  const preRaw = match[2] ?? '';
  const prerelease = preRaw
    ? preRaw
        .split(/[.-]/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [];

  // Identify custom branch identifiers such as "alpha-smart" or "meta"
  const branchTokens = prerelease.filter((t) => !/^(alpha|beta|rc|pre|dev|\d+)$/.test(t));
  const branch = branchTokens.length > 0 ? branchTokens.join('-') : null;

  return {
    raw,
    normalized: `${nums[0] ?? 0}.${nums[1] ?? 0}.${nums[2] ?? 0}${prerelease.length ? '-' + prerelease.join('.') : ''}`,
    major: nums[0] ?? 0,
    minor: nums[1] ?? 0,
    patch: nums[2] ?? 0,
    extra: nums.slice(3),
    prerelease,
    branch,
    valid: true,
  };
}

/**
 * Compare two versions properly:
 * - 1.10 > 1.9 (numeric comparison, never lexicographic!)
 * - 1.10.0 > 1.10.0-rc.1 > 1.10.0-beta.2 > 1.10.0-beta.1 > 1.10.0-alpha.1
 * Returns -1 if a < b, 0 if equal, 1 if a > b, or null if either is unparseable.
 */
export function compareVersions(a: string, b: string): -1 | 0 | 1 | null {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa.valid || !pb.valid) return null;

  const coreA = [pa.major, pa.minor, pa.patch, ...pa.extra];
  const coreB = [pb.major, pb.minor, pb.patch, ...pb.extra];
  const maxLen = Math.max(coreA.length, coreB.length);
  for (let i = 0; i < maxLen; i++) {
    const va = coreA[i] ?? 0;
    const vb = coreB[i] ?? 0;
    if (va !== vb) return va < vb ? -1 : 1;
  }

  // Stable > prerelease
  if (pa.prerelease.length === 0 && pb.prerelease.length === 0) return 0;
  if (pa.prerelease.length === 0 && pb.prerelease.length > 0) return 1;
  if (pa.prerelease.length > 0 && pb.prerelease.length === 0) return -1;

  const preRank = (tok: string): number | null => {
    if (tok === 'dev') return 1;
    if (tok === 'alpha') return 2;
    if (tok === 'beta') return 3;
    if (tok === 'pre') return 4;
    if (tok === 'rc') return 5;
    return null;
  };

  const preLen = Math.max(pa.prerelease.length, pb.prerelease.length);
  for (let i = 0; i < preLen; i++) {
    const ta = pa.prerelease[i];
    const tb = pb.prerelease[i];
    if (ta === undefined) return -1;
    if (tb === undefined) return 1;
    if (ta === tb) continue;

    const na = /^\d+$/.test(ta) ? Number.parseInt(ta, 10) : null;
    const nb = /^\d+$/.test(tb) ? Number.parseInt(tb, 10) : null;
    if (na !== null && nb !== null) {
      return na < nb ? -1 : 1;
    }
    const ra = preRank(ta);
    const rb = preRank(tb);
    if (ra !== null && rb !== null && ra !== rb) {
      return ra < rb ? -1 : 1;
    }
    if (na !== null && nb === null) return -1;
    if (na === null && nb !== null) return 1;
    return ta < tb ? -1 : 1;
  }
  return 0;
}

/**
 * Evaluates whether `version` satisfies a range expression like:
 * ">=1.8.0", ">=1.9.0 <2.0.0", "<1.10.0", "=2.2.3", "*".
 * Returns boolean or null when version/range cannot be reliably evaluated.
 */
export function satisfiesRange(version: string | null | undefined, range: string | null | undefined): boolean | null {
  if (!range || range.trim() === '*' || range.trim().toLowerCase() === 'any') return true;
  if (!version || !version.trim()) return null;

  const parsedV = parseVersion(version);
  if (!parsedV.valid) return null;

  const clauses = range.trim().split(/\s+/).filter(Boolean);
  for (const clause of clauses) {
    const m = clause.match(/^(>=|<=|>|<|=)?(.+)$/);
    if (!m) return null;
    const op = m[1] || '=';
    const target = m[2];
    const cmp = compareVersions(version, target);
    if (cmp === null) return null;
    if (op === '>=' && cmp < 0) return false;
    if (op === '<=' && cmp > 0) return false;
    if (op === '>' && cmp <= 0) return false;
    if (op === '<' && cmp >= 0) return false;
    if (op === '=' && cmp !== 0) return false;
  }
  return true;
}
