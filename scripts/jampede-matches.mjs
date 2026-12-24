// Worker for check-jampede.mjs: plays bot matches on one map.
import { parentPort, workerData } from 'node:worker_threads';
import '../games/jampede/sim.js'; import '../games/jampede/bots.js';
const J = globalThis.JP, { W, H } = J, { m, games } = workerData, o = { n: 0, len: 0, draws: 0, early: 0, ms: 0, ticks: 0, timeup: 0, bad: [], wins: J.CHARS.map(() => [0, 0]) };
for (let g = 0; g < games; g++) {
  const conf = { map: m, seed: 100 * m + g + 1, time: 240, teams: g % 4 === 3, players: Array.from({ length: 8 }, (_, i) => ({ name: 'B' + i, c: (i + g) % 8, team: i % 2, bot: 3 })) };
  const S = J.create(conf), G = J.create(conf); let bad = '', k = 0; const t0 = performance.now();
  while (!S.over && S.t < 300 && !bad) {
    J.bots(S); J.step(S); k++; J.tickFx(G, J.DT); for (const e of S.ev.splice(0)) J.applyEv(G, JSON.parse(JSON.stringify(e)));
    if (k % 4 === 0) J.applySnap(G, JSON.parse(JSON.stringify(J.snap(S))));
    const at = S.jars.filter((j) => !j.fly && !j.held).map((j) => Math.round(j.y) * W + Math.round(j.x)); if (new Set(at).size < at.length) bad = 'two jars on one tile'; if (at.some((i) => S.items[i])) bad = 'a jar on top of an item'; if (at.some((i) => S.cell[i] && S.cell[i] !== 4)) bad = 'a jar inside a block';
    for (const p of S.P) if (!(p.x >= -0.01 && p.x <= W - 0.99 && p.y >= -0.01 && p.y <= H - 0.99)) bad = `player at ${p.x},${p.y}`; else if (p.alive && !p.burrow && !p.hop && p.mount !== J.RIDE.saucer && [1, 2, 3].includes(S.cell[J.pcell(p)])) bad = `${J.CHARS[p.c].id} inside a block`;
  }
  o.ms += performance.now() - t0; o.ticks += k; if (bad || !S.over) o.bad.push(`#${g}: ${bad || 'never ended'}`);
  if (S.cell.join() !== G.cell.join() || S.items.join() !== G.items.join()) o.bad.push(`#${g}: guest world differs`);
  o.n++; o.len += S.t; if (S.t < 30) o.early++; if (S.winner === -1) o.draws++; if (S.left <= 0) o.timeup++;
  if (!conf.teams) for (const p of S.P) { o.wins[p.c][1]++; if (p.team === S.winner) o.wins[p.c][0]++; }
}
parentPort.postMessage(o);
