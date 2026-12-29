import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = process.env.ASTRO_OUT_DIR || './dist-preview';

function main() {
  console.log(`[build:preview] Building isolated private preview -> ${outDir} (INDEXABLE=false, BUILD_MODE=preview)`);
  fs.rmSync(path.resolve(outDir), { recursive: true, force: true });
  execSync('npx astro build', {
    stdio: 'inherit',
    env: {
      ...process.env,
      BUILD_MODE: 'preview',
      INDEXABLE: 'false',
      ASTRO_OUT_DIR: outDir,
    },
  });
  console.log(`[build:preview] Completed successfully -> ${outDir}`);
}

main();
