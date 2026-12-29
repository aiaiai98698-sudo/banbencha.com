import fs from 'node:fs';
import path from 'node:path';

const REPORTS_DIR = path.resolve('reports');

function main() {
  const graphPath = path.join(REPORTS_DIR, 'INTERNAL-LINK-GRAPH.json');
  if (!fs.existsSync(graphPath)) {
    console.error('[links:audit] Run npm run links:graph first.');
    process.exit(1);
  }
  const graph = JSON.parse(fs.readFileSync(graphPath, 'utf-8')) as {
    totalPages: number;
    totalInternalEdges: number;
    brokenCount: number;
    brokenFragmentCount?: number;
    orphanCount: number;
    badExternalRelCount: number;
    broken: Array<{ from: string; to: string; anchor: string }>;
    brokenFragments?: Array<{ from: string; to: string; hash: string; anchor: string }>;
    orphans: string[];
    badExternalRel: Array<{ from: string; href: string; rel: string }>;
  };

  if (graph.brokenCount > 0 || (graph.brokenFragmentCount ?? 0) > 0 || graph.orphanCount > 0 || graph.badExternalRelCount > 0) {
    console.error('[links:audit] FAILED:', {
      broken: graph.broken.slice(0, 10),
      brokenFragments: (graph.brokenFragments || []).slice(0, 10),
      orphans: graph.orphans.slice(0, 10),
      badExternalRel: graph.badExternalRel.slice(0, 10),
    });
    process.exit(1);
  }

  console.log(`[links:audit] PASS: ${graph.totalPages} pages, ${graph.totalInternalEdges} valid internal links, 0 broken, 0 broken fragments, 0 orphans, 0 bad external rel.`);
}

main();
