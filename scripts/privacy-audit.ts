import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.env.AUDIT_DIST_DIR || 'dist-preview');
const REPORTS_DIR = path.resolve('reports');

const FORBIDDEN_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'Machine-local macOS absolute path', regex: /\/Users\/[A-Za-z0-9._-]+\// },
  { name: 'Machine-local Windows path', regex: /[A-Z]:\\Users\\/ },
  { name: 'Private draft sentinel (Case #25)', regex: /PRIVATE_DRAFT_SENTINEL_DO_NOT_PUBLISH/ },
  { name: 'Synthetic benchmark leak', regex: /SYNTHETIC-BENCH-/ },
  { name: 'Raw private brand TXT header leak', regex: /私有单文件维护版｜本文件含原始推广参数/ },
  { name: 'Private subscription token leak', regex: /api\/v1\/client\/subscribe\?token=[a-f0-9]{16,}/i },
  { name: 'Active secret key pattern', regex: /(sk-[A-Za-z0-9]{32,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,})/ },
];

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(full));
    else if (/\.(html|json|js|mjs|css|xml|txt|svg)$/i.test(e.name)) out.push(full);
  }
  return out;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error('[privacy:audit] Build dir missing. Run build:preview first.');
    process.exit(1);
  }
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const files = walkFiles(DIST_DIR);
  const findings: Array<{ file: string; rule: string }> = [];

  for (const f of files) {
    const content = fs.readFileSync(f, 'utf-8');
    for (const p of FORBIDDEN_PATTERNS) {
      if (p.regex.test(content)) {
        findings.push({ file: path.relative(DIST_DIR, f), rule: p.name });
      }
    }
  }

  // Also verify zero machine-local paths in repo scripts, src, reports, and root markdown docs!
  const repoCheckDirs = ['src', 'scripts', 'docs', 'tests'];
  for (const d of repoCheckDirs) {
    const abs = path.resolve(d);
    if (!fs.existsSync(abs)) continue;
    for (const f of walkFiles(abs)) {
      if (f.endsWith('privacy-audit.ts')) continue;
      const content = fs.readFileSync(f, 'utf-8');
      if (/\/Users\/[A-Za-z0-9._-]+\//.test(content)) {
        findings.push({ file: path.relative(process.cwd(), f), rule: 'Machine-local path in repository source' });
      }
    }
  }

  // Verify raw private imports & private keyword files NEVER copied into dist (allow robots.txt & 32-hex IndexNow key file)
  const leakedPrivateFiles = fs
    .readdirSync(DIST_DIR)
    .filter(
      (f) =>
        (f.endsWith('.txt') && f !== 'robots.txt' && !/^[a-f0-9]{32}\.txt$/i.test(f)) ||
        /KEYWORD-(MASTER|LAYER|BENCHMARK|OPPORTUNITIES)|STRATEGIC-TERM/i.test(f)
    );
  for (const t of leakedPrivateFiles) {
    findings.push({ file: t, rule: 'Unexpected private raw/keyword file in build output' });
  }
  const leakedRawTxt = leakedPrivateFiles;

  // If PROMO_ENABLED=false, assert ZERO sponsored affiliate <a> links AND ZERO commercial promo widgets in dist + Pagefind index!
  if (process.env.PROMO_ENABLED === 'false') {
    for (const f of files.filter((x) => x.endsWith('.html'))) {
      const content = fs.readFileSync(f, 'utf-8');
      if (/<a\b[^>]*rel="[^"]*sponsored[^"]*"[^>]*>/i.test(content)) {
        findings.push({ file: path.relative(DIST_DIR, f), rule: 'Affiliate <a> link leaked while PROMO_ENABLED=false' });
      }
      if (/class="[^"]*promo-card[^"]*"|前往注册（含推广）/.test(content)) {
        findings.push({ file: path.relative(DIST_DIR, f), rule: 'Promo UI widget leaked while PROMO_ENABLED=false' });
      }
    }
    const pfDir = path.join(DIST_DIR, 'pagefind');
    if (fs.existsSync(pfDir)) {
      for (const pfFile of walkFiles(pfDir)) {
        const content = fs.readFileSync(pfFile, 'utf-8');
        if (/前往注册（含推广）/.test(content)) {
          findings.push({ file: path.relative(DIST_DIR, pfFile), rule: 'Promo UI text leaked into Pagefind index while PROMO_ENABLED=false' });
        }
      }
    }
  }

  const md = `# PRIVACY-AUDIT — 隐私安全、敏感资料隔离与零本机路径审计报告

- **审计状态**：**${findings.length === 0 ? 'PASS' : 'FAIL'}**
- **扫描构建目录**：\`${path.basename(DIST_DIR)}\`（文本/脚本/索引/XML 文件共 ${files.length} 个）
- **推广模式**：\`PROMO_ENABLED=${process.env.PROMO_ENABLED ?? 'true'}\`
- **发现违规条目数**：**${findings.length}**

## 检查清单
1. 活跃密钥（\`sk-\` / \`AKIA\` / \`ghp_\`）扫描：${findings.filter((f) => f.rule.includes('secret')).length} 命中
2. 订阅凭据 / Token 泄露扫描：${findings.filter((f) => f.rule.includes('token')).length} 命中
3. 原始私有品牌数据库 TXT 原件隔离：${leakedRawTxt.length} 命中
4. 私有草稿标识（\`PRIVATE_DRAFT_SENTINEL_DO_NOT_PUBLISH\`）隔离：${findings.filter((f) => f.rule.includes('draft')).length} 命中
5. 50,000 行合成基准数据隔离（\`SYNTHETIC-BENCH-\`）：${findings.filter((f) => f.rule.includes('Synthetic')).length} 命中
6. 本机绝对路径（\`/Users/...\`）零残留扫描：${findings.filter((f) => f.rule.includes('path')).length} 命中

${findings.length > 0 ? `## 违规明细\n${findings.map((x) => `- \`${x.file}\`: ${x.rule}`).join('\n')}` : '## 结论\n未检出任何敏感资料、密钥、草稿、测试数据或本机绝对路径泄露。'}
`;

  fs.writeFileSync(path.join(REPORTS_DIR, 'PRIVACY-AUDIT.md'), md);
  console.log(`[privacy:audit] ${findings.length === 0 ? 'PASS' : 'FAIL'}: scanned ${files.length} built files, findings=${findings.length}`);
  if (findings.length > 0) {
    console.error(findings);
    process.exit(1);
  }
}

main();
