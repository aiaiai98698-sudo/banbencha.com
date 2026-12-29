import { execSync } from 'node:child_process';

const steps = [
  'npm run data:validate',
  'npm run compatibility:validate',
  'npm run versions:diff',
  'npm run research:recalculate',
  'npm run keywords:audit',
  'npm run pages:queries',
  'npm run pages:ownership',
  'npm run pages:matrix',
  'npm run pages:upgrade-plan',
  'npm run content:count',
  'npm run content:audit',
  'npm run links:graph',
  'npm run links:audit',
  'npm run links:recommend',
  'npm run seo:audit',
  'npm run audit:v43',
  'npm run privacy:audit',
  'npm run growth:weekly',
  'npm test',
];

function main() {
  console.log('[release:check] Starting full pre-delivery verification pipeline...');
  for (const cmd of steps) {
    console.log(`\n>>> Running: ${cmd}`);
    execSync(cmd, { stdio: 'inherit' });
  }
  console.log('\n[release:check] ALL CHECKS PASSED!');
}

main();
