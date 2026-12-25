#!/usr/bin/env node
// Check vendored PawCraft copies in derived games match this canonical repo.
// Looks at <game>/pawcraft.js and <game>/vendor/pawcraft.js (same for UI/CSS).
// Exit 1 when a present copy differs. Missing clones are reported, not fatal.
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['pawcraft.js', 'pawcraft-ui.js', 'pawcraft.css'];
const games = (process.env.PAWCRAFT_GAMES || '../bedwars,../skyblock')
  .split(',').map((p) => resolve(root, p.trim()));
const hash = (path) => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12);

let drift = 0;
for (const file of files) {
  const canonical = hash(join(root, file));
  console.log(`${file} canonical sha256:${canonical}`);
  for (const game of games) {
    if (!existsSync(game)) {
      console.log(`  ${game}: clone missing`);
      continue;
    }
    const candidates = [join(game, file), join(game, 'vendor', file)].filter(existsSync);
    if (!candidates.length) {
      console.log(`  ${game}: no vendored copy yet`);
      continue;
    }
    for (const dest of candidates) {
      const h = hash(dest);
      const ok = h === canonical;
      if (!ok) drift++;
      console.log(`  ${dest}: sha256:${h} ${ok ? 'OK' : 'DRIFT'}`);
    }
  }
}
if (drift) {
  console.error(`Vendored drift in ${drift} file(s). Run: node tools/sync-to-games.mjs --write`);
  process.exit(1);
}
console.log('All vendored copies identical.');
