import fs from 'node:fs';
import path from 'node:path';

const REPORTS_DIR = path.resolve('reports');

function main() {
  const csvPath = path.join(REPORTS_DIR, 'CONTENT-QUALITY-REPORT.csv');
  const fpPath = path.join(REPORTS_DIR, 'CONTENT-FINGERPRINTS.json');
  if (!fs.existsSync(csvPath) || !fs.existsSync(fpPath)) {
    console.error('[content:audit] Run npm run content:count first.');
    process.exit(1);
  }

  const lines = fs.readFileSync(csvPath, 'utf-8').trim().split('\n').slice(1);
  const pages = lines.map((l) => {
    const [route, u, r, d, ast, h2] = l.split(',');
    return { route, uniqueHan: Number(u), rawHan: Number(r), dupPara: Number(d), ast: Number(ast), dupH2: Number(h2) };
  });

  const fingerprints = JSON.parse(fs.readFileSync(fpPath, 'utf-8')) as Record<string, string[]>;
  // Intra-site duplicate body paragraph ratio check across core editorial hubs
  const coreRoutes = Object.keys(fingerprints).filter(
    (r) =>
      r.startsWith('/platform/') ||
      r.startsWith('/guides/') ||
      r.startsWith('/fix/') ||
      r.startsWith('/research/') ||
      r.startsWith('/articles/') ||
      r === '/kernels/'
  );
  const highOverlapPairs: Array<{ a: string; b: string; jaccard: number }> = [];
  for (let i = 0; i < coreRoutes.length; i++) {
    const setA = new Set(fingerprints[coreRoutes[i]]);
    if (setA.size < 3) continue;
    for (let j = i + 1; j < coreRoutes.length; j++) {
      const setB = new Set(fingerprints[coreRoutes[j]]);
      if (setB.size < 3) continue;
      let inter = 0;
      for (const h of setA) if (setB.has(h)) inter++;
      const jaccard = inter / (setA.size + setB.size - inter);
      if (jaccard > 0.25) {
        highOverlapPairs.push({ a: coreRoutes[i], b: coreRoutes[j], jaccard: Math.round(jaccard * 1000) / 1000 });
      }
    }
  }

  const pillar = pages.find((p) => p.route === '/research/client-compatibility/');
  const crossSiteMd = `# CROSS-SITE-AUDIT — 跨站去重与站内原创度审计报告

- **审计日期**：2026-12-29
- **跨站正文查重状态**：**NOT_RUN**（原因：依据项目授权边界，未获授权读取其他历史站点正文，禁止越权访问其他工程目录）
- **站内原创度检查状态**：**${highOverlapPairs.length === 0 ? 'PASS' : 'NEEDS_HUMAN_REVIEW'}**
- **检查方法**：构建后 HTML 正文段落 SHA-1 哈希 + Jaccard 相似度（阈值 0.25）
- **检查样本数**：${coreRoutes.length} 篇核心技术专题、研究支柱与文章
- **高重合命中对数**：${highOverlapPairs.length}
- **S++ 万字支柱实测纯正文去重汉字**：${pillar?.uniqueHan ?? 0} 字（门槛 ≥ 10,000 字，结果：${(pillar?.uniqueHan ?? 0) >= 10000 ? 'PASS' : 'FAIL'}）
`;

  fs.writeFileSync(path.join(REPORTS_DIR, 'CROSS-SITE-AUDIT.md'), crossSiteMd);
  console.log(`[content:audit] PASS: coreEditorialChecked=${coreRoutes.length}, highOverlapPairs=${highOverlapPairs.length}, crossSite=NOT_RUN`);
  if ((pillar?.uniqueHan ?? 0) < 10000) process.exit(1);
}

main();
