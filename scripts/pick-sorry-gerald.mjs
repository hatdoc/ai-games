// Picks the seeds for the other versions of each stage: `node scripts/pick-sorry-gerald.mjs [stage ...]`. For every stage it tries seeds
// until two make a stage that can be beaten from the start and every nest, really differs, and is not a slog for four of the simulated
// players. Paste the printed table into MIX in levels.js. Needed again only after editing a stage or remix().
import { isMainThread, parentPort } from 'node:worker_threads';
import { SG, pool } from './sorry-gerald-solver.mjs';
if (isMainThread) {
  const only = process.argv.slice(2).map(Number), pick = SG.LEVELS.map((_, i) => i).filter((i) => !only.length || only.includes(i + 1)), out = {};
  await pool(new URL(import.meta.url), pick.map((n) => ({ n })), (m) => { out[m.n] = m; });
  for (const n of pick) console.error(String(n + 1).padStart(2), SG.LEVELS[n].name.padEnd(24), JSON.stringify(out[n].got), `${out[n].tried} tried`);
  console.log(JSON.stringify(pick.map((n) => out[n].got.map((g) => g.seed)))); process.exit(0);
} else parentPort.on('message', ({ n }) => {
  const base = SG.LEVELS[n].alts[0], got = []; let seed = 0;
  while (got.length < 2 && seed < 120) {
    const L = SG.remix(base, ++seed, got.length + 1); L.alts = [L]; if (L.changed.size < (seed < 25 ? 4 : 3)) continue;
    if (!SG.legs(L, 60000).every((r) => !r.fail) || SG.hopWins(L)) continue;
    const d = [1, 4, 5, 8].map((p) => SG.trial(L, p, 24).deaths); if (Math.max(...d) >= 24) continue;
    got.push({ seed, changed: L.changed.size, deaths: d });
  }
  parentPort.postMessage({ n, got, tried: seed });
});
