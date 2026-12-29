import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const targetDir = path.resolve(process.env.SEARCH_INDEX_DIR || 'dist-preview');

function main() {
  if (!fs.existsSync(targetDir)) {
    console.error(`[search:index] Target directory does not exist: ${path.basename(targetDir)}. Build first.`);
    process.exit(1);
  }
  console.log(`[search:index] Generating isolated Pagefind index inside ${path.basename(targetDir)}/pagefind ...`);
  execSync(`npx pagefind --site "${targetDir}" --output-subdir pagefind`, {
    stdio: 'inherit',
  });
  const pfEntry = path.join(targetDir, 'pagefind', 'pagefind.js');
  if (!fs.existsSync(pfEntry)) {
    throw new Error('Pagefind index entry pagefind.js was not generated!');
  }
  console.log(`[search:index] PASS: Pagefind index ready at ${path.basename(targetDir)}/pagefind/`);
}

main();
