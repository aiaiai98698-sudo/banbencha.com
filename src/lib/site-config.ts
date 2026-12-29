export const SITE_CONFIG = {
  siteId: 'banbencha',
  domain: 'banbencha.com',
  siteUrl: 'https://banbencha.com',
  brandZh: '版本查',
  brandEn: 'VersionCheck',
  slogan: '查版本、查兼容、查适合自己设备的机场。',
  homeH1: '我的设备能用哪个版本？',
  homeSubtitle: '一站查询代理客户端、操作系统、内核版本与机场订阅的适用关系，帮助你选择合适的软件和服务。',
  homeTitle: '版本查 - 机场客户端版本查询、Clash兼容性与机场推荐',
  homeDescription:
    '版本查提供机场客户端版本查询、系统兼容性分析、Clash与Mihomo内核关系、客户端安装教程、机场评测、套餐价格比较及常见故障排查。',
  primaryPromoBrandId: 'JC-001',
  contactTg: '@XXFF555333',
  confirmedDate: '2026-12-27',
  buildDate: '2026-12-29',
} as const;

export function isPromoEnabled(): boolean {
  return process.env.PROMO_ENABLED !== 'false';
}

export function isBuildModeProduction(): boolean {
  return process.env.BUILD_MODE !== 'preview';
}

export function isSiteIndexable(): boolean {
  if (!isBuildModeProduction()) {
    return false;
  }
  return process.env.INDEXABLE !== 'false';
}

export function getVerificationMeta(): Array<{ name: string; content: string }> {
  const out: Array<{ name: string; content: string }> = [];
  if (process.env.SITE_VERIFY_GOOGLE) {
    out.push({ name: 'google-site-verification', content: process.env.SITE_VERIFY_GOOGLE });
  }
  if (process.env.SITE_VERIFY_BING) {
    out.push({ name: 'msvalidate.01', content: process.env.SITE_VERIFY_BING });
  }
  if (process.env.SITE_VERIFY_BAIDU) {
    out.push({ name: 'baidu-site-verification', content: process.env.SITE_VERIFY_BAIDU });
  }
  if (process.env.SITE_VERIFY_SHENMA) {
    out.push({ name: 'shenma-site-verification', content: process.env.SITE_VERIFY_SHENMA });
  }
  return out;
}

export function formatDateYmd(dateStr: string | null | undefined): string {
  if (!dateStr) return '待核验';
  const m = dateStr.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : dateStr;
}
