import type { VersionRelease } from '../schemas';
import { compareVersions, parseVersion } from './semver';

export interface VersionDiffResult {
  valid: boolean;
  error: string | null;
  entityId: string;
  fromVersion: string;
  toVersion: string;
  direction: 'upgrade' | 'downgrade' | 'same' | 'unknown';
  matchedReleases: VersionRelease[];
  added: string[];
  fixed: string[];
  configChanges: string[];
  breakingChanges: string[];
  kernelTransitions: Array<{ version: string; kernelId: string; kernelVersion: string }>;
  affectedPlatforms: string[];
  uncertainties: string[];
  sources: Array<{ version: string; url: string; releaseDate: string }>;
}

/**
 * Pure version diff engine (Section 11):
 * Strictly aggregates documented releases between fromVersion and toVersion.
 * NEVER infers upgrade impact merely from version number size!
 */
export function computeVersionDiff(
  entityId: string,
  fromVersion: string,
  toVersion: string,
  releases: VersionRelease[]
): VersionDiffResult {
  const entityReleases = releases
    .filter((r) => r.entityId === entityId)
    .sort((a, b) => compareVersions(a.version, b.version) ?? 0);

  if (!fromVersion.trim() || !toVersion.trim()) {
    return {
      valid: false,
      error: '请选择或输入当前版本与目标版本后再进行对比。',
      entityId,
      fromVersion,
      toVersion,
      direction: 'unknown',
      matchedReleases: [],
      added: [],
      fixed: [],
      configChanges: [],
      breakingChanges: [],
      kernelTransitions: [],
      affectedPlatforms: [],
      uncertainties: [],
      sources: [],
    };
  }

  const pFrom = parseVersion(fromVersion);
  const pTo = parseVersion(toVersion);
  if (!pFrom.valid || !pTo.valid) {
    return {
      valid: false,
      error: '版本号无法解析，请核对输入格式（示例：2.2.3 或 1.19.2）。',
      entityId,
      fromVersion,
      toVersion,
      direction: 'unknown',
      matchedReleases: [],
      added: [],
      fixed: [],
      configChanges: [],
      breakingChanges: [],
      kernelTransitions: [],
      affectedPlatforms: [],
      uncertainties: [],
      sources: [],
    };
  }

  const cmp = compareVersions(fromVersion, toVersion);
  if (cmp === 0) {
    return {
      valid: true,
      error: null,
      entityId,
      fromVersion,
      toVersion,
      direction: 'same',
      matchedReleases: [],
      added: [],
      fixed: [],
      configChanges: [],
      breakingChanges: [],
      kernelTransitions: [],
      affectedPlatforms: [],
      uncertainties: ['当前版本与目标版本相同，无跨版本变更。'],
      sources: [],
    };
  }

  const direction = cmp !== null && cmp < 0 ? 'upgrade' : 'downgrade';
  const low = direction === 'upgrade' ? fromVersion : toVersion;
  const high = direction === 'upgrade' ? toVersion : fromVersion;

  const matched = entityReleases.filter((r) => {
    const cLow = compareVersions(r.version, low);
    const cHigh = compareVersions(r.version, high);
    return cLow !== null && cHigh !== null && cLow > 0 && cHigh <= 0;
  });

  const uncertainties: string[] = [];
  const hasExactFrom = entityReleases.some((r) => compareVersions(r.version, fromVersion) === 0);
  const hasExactTo = entityReleases.some((r) => compareVersions(r.version, toVersion) === 0);

  if (!hasExactFrom) {
    uncertainties.push(`资料库暂未收录当前版本 ${fromVersion} 的完整发行日志，起点前后可能存在未记录的中间改动。`);
  }
  if (!hasExactTo) {
    uncertainties.push(`资料库暂未收录目标版本 ${toVersion} 的完整发行日志，禁止仅凭版本号大小推断具体变化。`);
  }
  if (direction === 'downgrade') {
    uncertainties.push('当前为版本回退方向：高版本生成的配置文件或数据库结构未必兼容低版本，回退前请完整备份配置目录。');
  }
  if (matched.length === 0) {
    uncertainties.push('在指定版本区间内未检索到已入库的官方发布记录，请直接查阅上游官方 Releases 页面确认变更。');
  }

  const dedup = (arr: string[]) => Array.from(new Set(arr));

  return {
    valid: true,
    error: null,
    entityId,
    fromVersion,
    toVersion,
    direction,
    matchedReleases: matched,
    added: dedup(matched.flatMap((r) => r.added)),
    fixed: dedup(matched.flatMap((r) => r.fixed)),
    configChanges: dedup(matched.flatMap((r) => r.configChanges)),
    breakingChanges: dedup(matched.flatMap((r) => r.breakingChanges)),
    kernelTransitions: matched
      .filter((r) => r.bundledKernelId && r.bundledKernelVersion)
      .map((r) => ({
        version: r.version,
        kernelId: r.bundledKernelId!,
        kernelVersion: r.bundledKernelVersion!,
      })),
    affectedPlatforms: dedup(matched.flatMap((r) => r.affectedPlatforms)),
    uncertainties,
    sources: matched.map((r) => ({ version: r.version, url: r.sourceUrl, releaseDate: r.releaseDate })),
  };
}
