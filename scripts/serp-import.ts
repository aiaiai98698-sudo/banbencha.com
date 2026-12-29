import fs from 'node:fs';
import path from 'node:path';
import { openDatabase } from './lib/db';
import type { SerpSnapshot } from '../src/lib/engines/research';
import { aggregateCompetitorHosts } from '../src/lib/engines/research';

const REPORTS_DIR = path.resolve('reports');
const RESEARCH_DIR = path.resolve('private/research');

const INITIAL_20_QUERIES = [
  '机场推荐',
  '机场推荐Clash',
  '梯子推荐',
  '机场评测',
  '机场客户端',
  '机场客户端推荐',
  'Clash Verge Rev下载',
  'Clash Verge Rev版本区别',
  'Mihomo内核版本',
  'sing-box版本迁移',
  'Windows机场客户端',
  '苹果机场客户端',
  '安卓机场客户端',
  '路由器机场客户端',
  '旧系统客户端兼容性',
  'Clash订阅更新失败',
  'Clash节点全部超时',
  '机场价格',
  '月付机场',
  '支持Clash的机场',
];

const REFERENCE_REVIEW_PAGES = [
  { url: 'https://www.jichangkira.top/clash/', host: 'jichangkira.top', query: '机场推荐Clash', task: 'Clash 生态客户端与机场导引' },
  { url: 'https://jichanglab.pro/comparisons/buxianshi-jichang/', host: 'jichanglab.pro', query: '机场价格', task: '不限时流量包比较' },
  { url: 'https://jichanglab.pro/troubleshooting/subscription-update-failed/', host: 'jichanglab.pro', query: 'Clash订阅更新失败', task: '订阅更新失败排障' },
  { url: 'https://tizi-boke.cc/posts/how-we-review-airports/', host: 'tizi-boke.cc', query: '机场评测', task: '评测方法透明化参考' },
  { url: 'https://www.clashverge.dev/install', host: 'clashverge.dev', query: 'Clash Verge Rev下载', task: '官方安装文档核对' },
  { url: 'https://github.com/clash-verge-rev/clash-verge-rev/releases', host: 'github.com', query: 'Clash Verge Rev版本区别', task: '官方 Releases 版本追踪' },
  { url: 'https://github.com/vernesong/OpenClash', host: 'github.com', query: '路由器机场客户端', task: 'OpenWrt 路由器依赖核对' },
  { url: 'https://wiki.metacubex.one/en/config/inbound/listeners/tun/', host: 'wiki.metacubex.one', query: 'Mihomo内核版本', task: 'Mihomo TUN 官方配置文档' },
  { url: 'https://sing-box.sagernet.org/', host: 'sing-box.sagernet.org', query: 'sing-box版本迁移', task: 'sing-box 官方迁移文档' },
];

function main() {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  fs.mkdirSync(RESEARCH_DIR, { recursive: true });

  // Build transparent Evidence-Level-C reference snapshots (live regional SERP rank snapshots explicitly BLOCKED!)
  const snapshots: SerpSnapshot[] = INITIAL_20_QUERIES.map((query, i) => {
    const matched = REFERENCE_REVIEW_PAGES.filter((p) => p.query === query);
    return {
      snapshotId: `SNAP-2026-12-29-C-${String(i + 1).padStart(2, '0')}`,
      query,
      engine: i % 2 === 0 ? 'bing' : 'google',
      requestedMarket: i % 2 === 0 ? 'CN-zh-CN' : 'GLOBAL-zh-CN',
      observedMarket: 'PUBLIC_REFERENCE_C_ONLY',
      language: 'zh-CN',
      device: 'desktop',
      observedAt: '2026-12-29',
      timezone: 'Asia/Shanghai',
      personalization: 'non_personalized_reference',
      source: 'public_review_baseline_v1',
      targetDepth: 10,
      actualDepth: matched.length,
      completeness: 'partial',
      failureReason: 'BLOCKED: 未取得指定地区双引擎实时排名快照（未授权自动抓取搜索引擎）；仅保留证据等级 C 复核来源。',
      evidencePath: 'reports/SERP-SNAPSHOTS.json',
      results: matched.map((p, idx) => ({
        snapshotId: `SNAP-2026-12-29-C-${String(i + 1).padStart(2, '0')}`,
        query,
        rawUrl: p.url,
        canonicalUrl: p.url,
        hostname: p.host,
        title: p.task,
        snippet: `证据等级 C 复核来源（${p.task}），非分市场排名位次。`,
        displayPosition: idx + 1,
        organicRank: null, // NEVER fabricate organic ranks when live regional snapshot is BLOCKED!
        resultType: 'organic',
        relevance: 'proxy_industry',
        userTask: p.task,
      })),
    };
  });

  const allResults = snapshots.flatMap((s) => s.results);
  const competitors = aggregateCompetitorHosts(snapshots);

  const db = openDatabase();
  db.exec('BEGIN IMMEDIATE;');
  try {
    const stmtSnap = db.prepare(
      `INSERT OR REPLACE INTO searchSnapshots (snapshotId, query, engine, requestedMarket, observedMarket, language, device, observedAt, completeness, actualDepth, payloadJson)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const stmtRes = db.prepare(
      `INSERT OR REPLACE INTO searchResults (resultKey, snapshotId, query, canonicalUrl, hostname, organicRank, resultType, relevance, payloadJson)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of snapshots) {
      stmtSnap.run(
        s.snapshotId,
        s.query,
        s.engine,
        s.requestedMarket,
        s.observedMarket,
        s.language,
        s.device,
        s.observedAt,
        s.completeness,
        s.actualDepth,
        JSON.stringify(s)
      );
      for (const r of s.results) {
        stmtRes.run(
          `${s.snapshotId}::${r.canonicalUrl}`,
          s.snapshotId,
          r.query,
          r.canonicalUrl,
          r.hostname,
          r.organicRank,
          r.resultType,
          r.relevance,
          JSON.stringify(r)
        );
      }
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  } finally {
    db.close();
  }

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'SERP-SNAPSHOTS.json'),
    JSON.stringify(
      {
        status: 'BLOCKED_LIVE_REGIONAL_SERP',
        evidenceLevel: 'C',
        plannedQueries: INITIAL_20_QUERIES.length,
        executedReferenceQueries: snapshots.length,
        completeTop10Count: 0,
        partialReferenceCount: snapshots.length,
        failedCount: 0,
        limitation:
          '未取得 Bing 中国大陆 / Google 全球、港新台美日马真实分市场 SERP 快照；所有 organicRank 严格保持 null，不得声称为双引擎排名或自有流量。',
        snapshots,
      },
      null,
      2
    )
  );
  fs.writeFileSync(path.join(REPORTS_DIR, 'SERP-RESULTS.json'), JSON.stringify(allResults, null, 2));
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'COMPETITORS.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        evidenceLevel: 'C',
        aviationExcludedCount: competitors.aviationExcludedCount,
        note: '基于 9 个公开复核来源主机名去重统计（同一主机同一查询多页仅计 1 次命中）；不含未取得的分市场排名权重。',
        hosts: competitors.hosts,
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'ALGORITHM-EVENTS.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        events: [
          {
            eventId: 'ALG-REF-2026',
            platform: 'Google Search / Bing Webmaster',
            officialAnnouncement: 'Google Core Updates & Helpful Content / Bing Webmaster Guidelines',
            date: '2026-12-29',
            scope: '全站内容与技术合规基线复核',
            siteChanges: '新站本地私有工程建设，未公开部署或提交索引',
            technicalAnomalies: '无（本地静态预览）',
            alternativeExplanations: '无自有线上流量，仅记录官方指南基线，不臆断算法权重',
          },
        ],
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'SEO-EXPERIMENTS.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        status: 'NOT_RUN',
        note: '尚未公开发布或接入真实站长数据，已预留单变量对照实验模板（假设/实验页/对照页/基线/停止与回退条件）。',
        experiments: [],
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'SITE-REGISTRY.json'),
    JSON.stringify(
      {
        generatedAt: '2026-12-29',
        activeSite: {
          siteId: 'banbencha',
          domain: 'banbencha.com',
          brandZh: '版本查',
          brandEn: 'VersionCheck',
          primaryFocus: '客户端版本、代理内核与操作系统兼容性矩阵 + 独立数据消费决策',
        },
        historicalBoundaryNotes: [
          { label: '机场数据', focus: '套餐数据与消费研究', accessAuthorized: false, crossSiteDiffStatus: 'NOT_RUN' },
          { label: '机场脉搏', focus: '稳定性和运行状态', accessAuthorized: false, crossSiteDiffStatus: 'NOT_RUN' },
          { label: '加速测', focus: '设备与场景选购', accessAuthorized: false, crossSiteDiffStatus: 'NOT_RUN' },
          { label: '机场比', focus: '品牌横向比较', accessAuthorized: false, crossSiteDiffStatus: 'NOT_RUN' },
          { label: '机场观察', focus: '套餐和服务规则变化', accessAuthorized: false, crossSiteDiffStatus: 'NOT_RUN' },
        ],
      },
      null,
      2
    )
  );

  console.log(`[serp:import] Recorded ${snapshots.length} Level-C reference snapshots & ${allResults.length} reference URLs (live regional ranks marked BLOCKED/null).`);
}

main();
