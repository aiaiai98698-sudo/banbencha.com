import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

interface ApprovalRecord {
  releaseApproved: boolean;
  status: string;
  approvedBy: string | null;
  approvedAt: string | null;
  expiresAt: string | null;
  indexAllowed: boolean;
  notes: string;
}

export function checkProductionApproval(approval: ApprovalRecord, nowDate = new Date()): { allowed: boolean; reason: string } {
  if (!approval.releaseApproved || approval.status !== 'APPROVED') {
    return {
      allowed: false,
      reason: `当前审核状态为「${approval.status}」，尚未获得真人审批（NEEDS_HUMAN_REVIEW）。正式构建已按设计阻断。`,
    };
  }
  if (!approval.approvedBy || !approval.approvedAt) {
    return { allowed: false, reason: '缺少明确审批人（approvedBy）或审批时间（approvedAt）。' };
  }
  if (approval.expiresAt && new Date(approval.expiresAt).getTime() < nowDate.getTime()) {
    return { allowed: false, reason: `审批版本已于 ${approval.expiresAt} 过期（Case #26：过期审核版本禁止继续沿用）。` };
  }
  return { allowed: true, reason: 'Approval valid' };
}

function main() {
  const approvalPath = path.resolve(process.env.APPROVAL_FILE || 'private/review/approvals.json');
  if (!fs.existsSync(approvalPath)) {
    console.error('[build:production] BLOCKED: Missing private/review/approvals.json.');
    process.exit(2);
  }
  const approval = JSON.parse(fs.readFileSync(approvalPath, 'utf-8')) as ApprovalRecord;
  const gate = checkProductionApproval(approval);

  if (!gate.allowed || process.env.APPROVAL_GRANTED !== 'true') {
    console.error(`[build:production] BLOCKED BY DESIGN: ${gate.reason}`);
    console.error('提示：请使用 npm run build:preview 构建本地私有预览包（127.0.0.1 / noindex）。正式构建需真人审批通过并显式授权。');
    process.exit(2);
  }

  const outDir = process.env.ASTRO_OUT_DIR || './dist';
  fs.rmSync(path.resolve(outDir), { recursive: true, force: true });
  execSync('npx astro build', {
    stdio: 'inherit',
    env: {
      ...process.env,
      BUILD_MODE: 'production',
      INDEXABLE: process.env.INDEXABLE ?? 'true',
      ASTRO_OUT_DIR: outDir,
    },
  });
  execSync(`npx pagefind --site "${path.resolve(outDir)}" --output-subdir pagefind`, { stdio: 'inherit' });
  console.log(`[build:production] PASS: Approved production bundle built -> ${outDir}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
