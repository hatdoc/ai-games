// `node scripts/check-sorry-gerald.mjs [stage ...]`: proves every stage can be beaten from the start and from every nest
// (so no checkpoint is a dead end), that walking right blindly never works, and that ten simulated players all get through.
import { isMainThread, parentPort } from 'node:worker_threads';
import { SG, pool } from './sorry-gerald-solver.mjs';
const TICKS = 60 * 60 * 25; // a simulated player gives up on a stage after 25 minutes of play

if (isMainThread) {
  const only = process.argv.slice(2).map(Number), pick = SG.LEVELS.map((_, i) => i).filter((i) => !only.length || only.includes(i + 1)), fails = [], rows = pick.map(() => ({ s: [], d: [] })), t0 = Date.now();
  const jobs = [...pick.map((n) => ({ n, kind: 'solve' })), ...pick.flatMap((n) => SG.PLAYERS.map((_, p) => ({ n, p, kind: 'play' })))];
  jobs.sort((a, b) => (a.kind === 'solve' ? -1 : 0) - (b.kind === 'solve' ? -1 : 0) || b.n - a.n);
  await pool(new URL(import.meta.url), jobs, (m) => { const r = rows[pick.indexOf(m.n)]; if (m.kind === 'solve') Object.assign(r, m); else { r.d[m.p] = m.won ? m.deaths : `!${m.deaths}`; (r.why ||= {}); for (const k in m.why) r.why[k] = (r.why[k] || 0) + m.why[k]; } if (m.fail) fails.push(m.fail); });
  rows.forEach((r, i) => console.log(String(pick[i] + 1).padStart(2), SG.LEVELS[pick[i]].name.padEnd(24), r.time.padEnd(24), 'deaths', r.d.join(' ').padEnd(34), Object.entries(r.why).sort((a, b) => b[1] - a[1]).slice(0, 7).map((x) => x.join(' ')).join(', ')));
  SG.PLAYERS.forEach((p, k) => console.log(p.name.padEnd(24), rows.reduce((a, r) => a + (parseInt(String(r.d[k]).replace('!', '')) || 0), 0), 'deaths in total'));
  fails.forEach((f) => console.log('FAIL', f)); console.log(fails.length ? `${fails.length} failed` : 'all ok', `${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(fails.length ? 1 : 0);
} else parentPort.on('message', ({ n, p, kind }) => {
  const L = SG.LEVELS[n], fail = [];
  if (kind === 'solve') {
    const nests = L.ents.flatMap((d, i) => (d.cp ? [i] : [])).sort((a, b) => L.ents[a].x - L.ents[b].x), time = [];
    for (const from of [-1, ...nests]) { // each leg: on to the next nest, or the door
      const next = nests[nests.indexOf(from) + 1], g = next === undefined ? SG.goalX : () => L.ents[next].x + 16;
      const r = SG.solve(SG.create(L, from), { max: 150000, goal: g, done: (S) => S.win || (next !== undefined && S.cp === next) });
      time.push(r.fail ? 'FAIL' : (r.length / 60).toFixed(1)); if (r.fail) fail.push(`${n + 1} ${L.name}: no route from ${from < 0 ? 'the start' : `nest ${from}`} (got to x=${r.far.toFixed(1)})`);
    }
    for (const from of nests) { const S = SG.create(L, from), x0 = S.e.slice(); for (let t = 0; t < 60; t++) SG.step(S, 0); L.ents.forEach((d, i) => { if (d.legs && (S.e[i * SG.F] !== x0[i * SG.F] || S.e[i * SG.F] < S.x)) fail.push(`${n + 1} ${L.name}: the door runs up from behind after restarting at nest ${from}`); }); }
    const S = SG.create(L); for (let t = 0; t < 1800 && !S.dead && !S.win; t++) SG.step(S, 2 | (t % 40 < 20 ? 4 : 0)); if (S.win) fail.push(`${n + 1}: hopping right blindly wins`);
    parentPort.postMessage({ n, kind, time: time.join('+'), fail: fail.join('; ') });
  } else {
    const P = new SG.Player('', SG.PLAYERS[p]); P.seed += n * 131; P.stage(L); let S = SG.create(L); S.held = 1; let deaths = 0, ticks = 0; const why = {};
    while (!S.win && ticks++ < TICKS && deaths < 150) { SG.step(S, P.input(S)); P.learn(S); S.ev.length = 0; if (S.dead || S.t > 60 * 45) { deaths++; const w = `${S.dead || 'stuck'}@${Math.round(S.x / 32)}`; why[w] = (why[w] || 0) + 1; S = SG.create(L, S.cp); S.held = 1; P.life(); } }
    parentPort.postMessage({ n, p, kind, deaths, why, won: !!S.win, fail: S.win ? '' : `${n + 1} ${L.name}: ${SG.PLAYERS[p].name} never finished (${deaths} deaths)` });
  }
});
