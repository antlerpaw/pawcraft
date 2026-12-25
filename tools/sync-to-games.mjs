#!/usr/bin/env node
// Sync vendored PawCraft files into the derived game clones.
// Dry run by default: prints what would change and the hashes.
// Pass --write to actually copy. Games: ../bedwars and ../skyblock
// relative to this repo (override with PAWCRAFT_GAMES=path1,path2).
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['pawcraft.js', 'pawcraft-ui.js', 'pawcraft.css'];
const games = (process.env.PAWCRAFT_GAMES || '../bedwars,../skyblock')
  .split(',').map((p) => resolve(root, p.trim()));
const write = process.argv.includes('--write');

const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12);

console.log(write ? 'SYNC (writing)' : 'DRY RUN (pass --write to copy)');
for (const file of files) {
  const src = join(root, file);
  console.log(`${file} canonical sha256:${hash(src)}`);
  for (const game of games) {
    const dest = join(game, file);
    if (!existsSync(game)) {
      console.log(`  ${game}: clone missing, skipped`);
      continue;
    }
    const before = existsSync(dest) ? hash(dest) : 'absent';
    if (write) copyFileSync(src, dest);
    const after = write ? hash(dest) : before;
    console.log(`  ${dest}: ${before} -> ${write ? after : hash(src) + ' (planned)'}`);
  }
}
