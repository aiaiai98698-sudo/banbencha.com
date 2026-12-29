import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_DB_PATH = path.resolve('private/database/banbencha.sqlite');
export const BACKUP_DIR = path.resolve('private/database/backups');

export function openDatabase(dbPath: string = DEFAULT_DB_PATH): DatabaseSync {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  return db;
}

export function backupDatabase(dbPath: string = DEFAULT_DB_PATH): string | null {
  if (!fs.existsSync(dbPath)) return null;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `banbencha-${stamp}.sqlite`);
  fs.copyFileSync(dbPath, backupPath);
  return backupPath;
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sites (
      siteId TEXT PRIMARY KEY,
      domain TEXT NOT NULL,
      brandZh TEXT NOT NULL,
      brandEn TEXT NOT NULL,
      primaryPromoBrandId TEXT,
      contactTg TEXT,
      designScheme TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sources (
      sourceId TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      version TEXT NOT NULL,
      role TEXT NOT NULL,
      sha256 TEXT NOT NULL,
      bytes INTEGER NOT NULL,
      lines INTEGER NOT NULL,
      recordCount INTEGER,
      permission TEXT NOT NULL,
      publicFields TEXT NOT NULL,
      conflictsNote TEXT,
      missingNote TEXT,
      adoptionScope TEXT NOT NULL,
      status TEXT NOT NULL,
      observedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evidence (
      evidenceId TEXT PRIMARY KEY,
      sourceId TEXT NOT NULL,
      entityId TEXT,
      location TEXT NOT NULL,
      evidenceLevel TEXT NOT NULL,
      summary TEXT NOT NULL,
      observedAt TEXT NOT NULL,
      permission TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS facts (
      factId TEXT PRIMARY KEY,
      entityId TEXT NOT NULL,
      field TEXT NOT NULL,
      rawValue TEXT,
      normalizedValue TEXT,
      unit TEXT,
      sourceType TEXT NOT NULL,
      sourceLocation TEXT NOT NULL,
      observedAt TEXT,
      verifiedAt TEXT,
      applicableVersion TEXT,
      evidenceId TEXT,
      permission TEXT NOT NULL,
      status TEXT NOT NULL,
      reviewDueAt TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_facts_entity ON facts(entityId);
    CREATE INDEX IF NOT EXISTS idx_facts_status ON facts(status);

    CREATE TABLE IF NOT EXISTS brands (
      brandId TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      canonicalPath TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      aliasesJson TEXT NOT NULL,
      promoGroup INTEGER NOT NULL,
      promoEnabled INTEGER NOT NULL,
      nonPromotional INTEGER NOT NULL,
      sourceOrder INTEGER NOT NULL,
      rawPlanRowCount INTEGER NOT NULL,
      parsedOfferCount INTEGER NOT NULL,
      foundedYearRaw TEXT,
      foundedYearConflict INTEGER NOT NULL,
      summary TEXT NOT NULL,
      researchFocus TEXT NOT NULL,
      payloadJson TEXT NOT NULL,
      confirmedOn TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plans (
      planId TEXT PRIMARY KEY,
      brandId TEXT NOT NULL,
      rawName TEXT NOT NULL,
      priceRaw TEXT NOT NULL,
      quotaRaw TEXT NOT NULL,
      quotaGb REAL,
      quotaType TEXT NOT NULL,
      parsedOfferCount INTEGER NOT NULL,
      hasConflict INTEGER NOT NULL,
      isHistorical INTEGER NOT NULL,
      isCustom INTEGER NOT NULL,
      payloadJson TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_plans_brand ON plans(brandId);

    CREATE TABLE IF NOT EXISTS offers (
      offerId TEXT PRIMARY KEY,
      planId TEXT NOT NULL,
      brandId TEXT NOT NULL,
      currency TEXT NOT NULL,
      amount REAL,
      billingCycle TEXT NOT NULL,
      billingMonths INTEGER,
      monthlyEquivalent REAL,
      trueMonthlyEligible INTEGER NOT NULL,
      hasConflict INTEGER NOT NULL,
      isHistorical INTEGER NOT NULL,
      isCustom INTEGER NOT NULL,
      payloadJson TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_offers_brand ON offers(brandId);
    CREATE INDEX IF NOT EXISTS idx_offers_cycle ON offers(billingCycle, trueMonthlyEligible);

    CREATE TABLE IF NOT EXISTS priceSnapshots (
      snapshotKey TEXT PRIMARY KEY,
      offerId TEXT NOT NULL,
      planId TEXT NOT NULL,
      brandId TEXT NOT NULL,
      snapshotDate TEXT NOT NULL,
      currency TEXT NOT NULL,
      amount REAL,
      billingCycle TEXT NOT NULL,
      monthlyEquivalent REAL,
      sourceId TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_snapshots_date ON priceSnapshots(snapshotDate);

    CREATE TABLE IF NOT EXISTS commercialLinks (
      brandId TEXT PRIMARY KEY,
      brandName TEXT NOT NULL,
      promoOrder INTEGER NOT NULL,
      promoEnabled INTEGER NOT NULL,
      url TEXT NOT NULL,
      couponCode TEXT,
      couponConditions TEXT,
      couponExcludedJson TEXT NOT NULL,
      disclosureText TEXT NOT NULL,
      verifiedAt TEXT NOT NULL,
      sourceLocation TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS operatingSystems (
      osId TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      shortLabel TEXT NOT NULL,
      kind TEXT NOT NULL,
      canonicalPath TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS architectures (
      archId TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      bitWidth INTEGER,
      commonAliasesJson TEXT NOT NULL,
      notes TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS protocols (
      protocolId TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscriptionFormats (
      formatId TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      fileExt TEXT,
      summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kernels (
      kernelId TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      canonicalPath TEXT NOT NULL,
      officialRepo TEXT NOT NULL,
      maintenanceStatus TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kernelVersions (
      releaseId TEXT PRIMARY KEY,
      kernelId TEXT NOT NULL,
      version TEXT NOT NULL,
      releaseDate TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clients (
      clientId TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      canonicalPath TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      entityKind TEXT NOT NULL,
      officialUrl TEXT NOT NULL,
      pageAction TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clientVersions (
      releaseId TEXT PRIMARY KEY,
      clientId TEXT NOT NULL,
      version TEXT NOT NULL,
      releaseDate TEXT NOT NULL,
      bundledKernelId TEXT,
      bundledKernelVersion TEXT,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS compatibilityRules (
      ruleId TEXT PRIMARY KEY,
      clientId TEXT NOT NULL,
      kernelId TEXT,
      osId TEXT NOT NULL,
      architecture TEXT,
      result TEXT NOT NULL,
      evidenceSource TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_compat_lookup ON compatibilityRules(osId, clientId, architecture);

    CREATE TABLE IF NOT EXISTS compatibilityEvidence (
      evidenceId TEXT PRIMARY KEY,
      ruleId TEXT NOT NULL,
      sourceUrl TEXT,
      sourceTitle TEXT NOT NULL,
      observedAt TEXT NOT NULL,
      notes TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS changeLogs (
      changeId TEXT PRIMARY KEY,
      entityId TEXT NOT NULL,
      version TEXT NOT NULL,
      releaseDate TEXT NOT NULL,
      category TEXT NOT NULL,
      summary TEXT NOT NULL,
      sourceUrl TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS knownIssues (
      issueId TEXT PRIMARY KEY,
      entityId TEXT NOT NULL,
      symptom TEXT NOT NULL,
      rootCause TEXT NOT NULL,
      mitigation TEXT NOT NULL,
      targetUrl TEXT NOT NULL,
      sourceRef TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testRuns (
      runId TEXT PRIMARY KEY,
      runType TEXT NOT NULL,
      environmentJson TEXT NOT NULL,
      plannedCount INTEGER NOT NULL,
      successCount INTEGER NOT NULL,
      failedCount INTEGER NOT NULL,
      notTestedCount INTEGER NOT NULL,
      successRatePercent REAL,
      status TEXT NOT NULL,
      executedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS researchProjects (
      projectId TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      canonicalUrl TEXT NOT NULL,
      depth TEXT NOT NULL,
      status TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contentPages (
      pageId TEXT PRIMARY KEY,
      canonicalPath TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      pageType TEXT NOT NULL,
      depth TEXT NOT NULL,
      priority TEXT NOT NULL,
      status TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS topicClusters (
      clusterId TEXT PRIMARY KEY,
      siteId TEXT NOT NULL,
      primaryUrl TEXT NOT NULL,
      intent TEXT NOT NULL,
      keywordCount INTEGER NOT NULL,
      sampleJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS keywords (
      keywordId TEXT PRIMARY KEY,
      siteId TEXT NOT NULL,
      rawKeyword TEXT NOT NULL,
      normalizedKeyword TEXT NOT NULL,
      language TEXT NOT NULL,
      market TEXT NOT NULL,
      bank TEXT NOT NULL,
      intent TEXT NOT NULL,
      clusterId TEXT NOT NULL,
      primaryUrl TEXT NOT NULL,
      status TEXT NOT NULL,
      payloadJson TEXT NOT NULL,
      UNIQUE(siteId, normalizedKeyword, language, market)
    );
    CREATE INDEX IF NOT EXISTS idx_kw_norm ON keywords(normalizedKeyword);
    CREATE INDEX IF NOT EXISTS idx_kw_cluster ON keywords(clusterId);
    CREATE INDEX IF NOT EXISTS idx_kw_url ON keywords(primaryUrl);

    CREATE TABLE IF NOT EXISTS keywordOwnership (
      ownershipKey TEXT PRIMARY KEY,
      siteId TEXT NOT NULL,
      normalizedKeyword TEXT NOT NULL,
      primaryUrl TEXT NOT NULL,
      clusterId TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS searchSnapshots (
      snapshotId TEXT PRIMARY KEY,
      query TEXT NOT NULL,
      engine TEXT NOT NULL,
      requestedMarket TEXT NOT NULL,
      observedMarket TEXT NOT NULL,
      language TEXT NOT NULL,
      device TEXT NOT NULL,
      observedAt TEXT NOT NULL,
      completeness TEXT NOT NULL,
      actualDepth INTEGER NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS searchResults (
      resultKey TEXT PRIMARY KEY,
      snapshotId TEXT NOT NULL,
      query TEXT NOT NULL,
      canonicalUrl TEXT NOT NULL,
      hostname TEXT NOT NULL,
      organicRank INTEGER,
      resultType TEXT NOT NULL,
      relevance TEXT NOT NULL,
      payloadJson TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS growthMetrics (
      metricId TEXT PRIMARY KEY,
      period TEXT NOT NULL,
      market TEXT NOT NULL,
      device TEXT NOT NULL,
      impressions INTEGER,
      clicks INTEGER,
      avgPosition REAL,
      source TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviewApprovals (
      approvalId TEXT PRIMARY KEY,
      targetScope TEXT NOT NULL,
      versionHash TEXT NOT NULL,
      reviewer TEXT,
      reviewedAt TEXT,
      decision TEXT NOT NULL,
      indexPermission TEXT NOT NULL,
      expiresAt TEXT,
      notes TEXT NOT NULL
    );
  `);
}
