// `node scripts/check-sorry-gerald.mjs [stage ...]`: proves every version of every stage can be beaten from the start and from every nest
// (so no checkpoint is a dead end), that walking right blindly never works, and that ten simulated players all get through.
import { isMainThread, parentPort } from 'node:worker_threads';
import { SG, pool } from './sorry-gerald-solver.mjs';

if (isMainThread) {
  const only = process.argv.slice(2).map(Number), pick = SG.LEVELS.map((_, i) => i).filter((i) => !only.length || only.includes(i + 1)), fails = [], rows = pick.map(() => ({ s: [], d: [] })), t0 = Date.now();
  const jobs = [...pick.flatMap((n) => SG.LEVELS[n].alts.map((_, v) => ({ n, v, kind: 'solve' }))), ...pick.flatMap((n) => SG.PLAYERS.map((_, p) => ({ n, p, kind: 'play' })))];
  jobs.sort((a, b) => (a.kind === 'solve' ? -1 : 0) - (b.kind === 'solve' ? -1 : 0) || b.n - a.n);
  await pool(new URL(import.meta.url), jobs, (m) => { const r = rows[pick.indexOf(m.n)]; if (m.kind === 'solve') (r.t ||= [])[m.v] = m.time; else { r.d[m.p] = m.won ? m.deaths : `!${m.deaths}`; (r.why ||= {}); for (const k in m.why) r.why[k] = (r.why[k] || 0) + m.why[k]; } if (m.fail) fails.push(m.fail); });
  rows.forEach((r, i) => console.log(String(pick[i] + 1).padStart(2), SG.LEVELS[pick[i]].name.padEnd(24), r.t.join(' | ').padEnd(56), 'deaths', r.d.join(' ').padEnd(34), Object.entries(r.why).sort((a, b) => b[1] - a[1]).slice(0, 7).map((x) => x.join(' ')).join(', ')));
  SG.PLAYERS.forEach((p, k) => console.log(p.name.padEnd(24), rows.reduce((a, r) => a + (parseInt(String(r.d[k]).replace('!', '')) || 0), 0), 'deaths in total'));
  fails.forEach((f) => console.log('FAIL', f)); console.log(fails.length ? `${fails.length} failed` : 'all ok', `${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(fails.length ? 1 : 0);
} else parentPort.on('message', ({ n, p, v, kind }) => {
  const L = SG.LEVELS[n], fail = [];
  if (kind === 'solve') {
    const A = L.alts[v], name = `${n + 1} ${L.name}, version ${v}`, legs = SG.legs(A);
    for (const r of legs) if (r.fail) fail.push(`${name}: no route from ${r.from < 0 ? 'the start' : `nest ${r.from}`} (got to x=${r.far.toFixed(1)})`);
    if (L.alts.length !== 3) fail.push(`${name}: has ${L.alts.length} versions, not 3`); if (v && A.changed.size < 3) fail.push(`${name}: hardly differs`); if (SG.hopWins(A)) fail.push(`${name}: hopping right blindly wins`);
    A.ents.forEach((d, i) => { const b = L.ents[i]; if (d.cp && (!b?.cp || b.x !== d.x || b.y !== d.y)) fail.push(`${name}: a nest moved, so restarting there after a version change breaks`); });
    for (const { from } of legs.slice(1)) { const S = SG.create(A, from), x0 = S.e.slice(); for (let t = 0; t < 60; t++) SG.step(S, 0); if (S.dead) fail.push(`${name}: standing still at nest ${from} is deadly`); A.ents.forEach((d, i) => { if (d.legs && (S.e[i * SG.F] !== x0[i * SG.F] || S.e[i * SG.F] < S.x)) fail.push(`${name}: the door runs up from behind after restarting at nest ${from}`); }); }
    parentPort.postMessage({ n, v, kind, time: legs.map((r) => (r.fail ? 'FAIL' : (r.length / 60).toFixed(1))).join('+'), fail: fail.join('; ') });
  } else { const r = SG.trial(L, p); parentPort.postMessage({ n, p, kind, ...r, fail: r.won ? '' : `${n + 1} ${L.name}: ${SG.PLAYERS[p].name} never finished (${r.deaths} deaths)` }); }
});
