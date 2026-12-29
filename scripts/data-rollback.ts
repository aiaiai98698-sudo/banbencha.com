import fs from 'node:fs';
import path from 'node:path';
import { BACKUP_DIR, DEFAULT_DB_PATH } from './lib/db';

function main() {
  if (!fs.existsSync(BACKUP_DIR)) {
    console.log('[data:rollback] No backup snapshots directory found.');
    process.exit(0);
  }
  const backups = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.sqlite'))
    .sort()
    .reverse();
  if (backups.length === 0) {
    console.log('[data:rollback] No backup snapshots available.');
    process.exit(0);
  }
  const latest = path.join(BACKUP_DIR, backups[0]);
  fs.copyFileSync(latest, DEFAULT_DB_PATH);
  console.log(`[data:rollback] Restored SQLite database from snapshot: ${backups[0]}`);
}

main();
