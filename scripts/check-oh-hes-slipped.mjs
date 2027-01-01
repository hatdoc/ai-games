// Proves the whole climb in Oh, He's Slipped can be done, hop by hop, with the real physics:
//   node scripts/check-oh-hes-slipped.mjs [from] [to]     (`traps`: from every place a fall can end, he can climb out again; `chain` instead: one unbroken climb, saved to scripts/oh-hes-slipped-climb.json)
// Each hop is a beam search over held aims of 0.1-0.25 s; then the same aims are replayed with shaky hands to see how forgiving the hop is.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import os from 'node:os'; import { Worker, isMainThread, parentPort } from 'node:worker_threads';
const at = (f) => path.resolve(import.meta.dirname, f);
for (const f of ['sim.js', 'level.js']) vm.runInThisContext(fs.readFileSync(at(`../games/oh-hes-slipped/${f}`), 'utf8'), f);
const O = globalThis.OHS, L = O.level, N = L.route.length;
let seed = 1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const ok = (S, [gx, h, w = 0]) => S.ground && Math.abs(S.x - gx) < (w || 60) && -S.y - O.R > h - (w || 6) && -S.y - O.R < h + (w || 12) && Math.hypot(S.vx, S.vy) < 160;
const settle = (S, n = 60, x = S.ax, y = S.ay) => { for (let i = 0; i < n; i++) O.step(S, x, y); return S; };
const ACTS = []; for (let a = 0; a < 20; a++) for (const r of [60, 105, 150]) for (const t of [12, 26]) ACTS.push([Math.cos(a * Math.PI / 10) * r, Math.sin(a * Math.PI / 10) * r, t]);
function solve(S0, goal, beam = 90, depth = 16) {
  let front = [{ S: S0, plan: [] }];
  for (let d = 0; d < depth; d++) {
    const next = new Map();
    for (const n of front) for (let q = 0; q < 34; q++) {
      const A = ACTS[(rnd() * ACTS.length) | 0], act = [A[0] + (rnd() - 0.5) * 16, A[1] + (rnd() - 0.5) * 16, A[2]], S = { ...n.S }; let good = false;
      for (let i = 0; i < act[2]; i++) { O.step(S, act[0], act[1]); if (ok(S, goal)) { act[2] = i + 1; good = true; break; } }
      const plan = [...n.plan, act.map(Math.round)];
      if (good) { const Z = replay(S0, plan); settle(Z, 60, plan.at(-1)[0], plan.at(-1)[1]); if (ok(Z, goal)) return { S: Z, plan }; }
      const dx = S.x - goal[0], up = goal[1] + O.R + S.y, tip = Math.hypot(S.hx - goal[0], S.hy + goal[1]);
      const cost = Math.max(0, up) * 1.2 + Math.max(0, -up - 60) * 0.4 + Math.abs(dx) + tip * 0.25 - (S.grip ? 25 : 0) + Math.max(0, S.vy) * 0.08 + rnd() * 20;
      const key = `${S.x / 14 | 0},${S.y / 14 | 0},${S.hx / 24 | 0},${S.hy / 24 | 0}`, o = next.get(key); if (!o || o.cost > cost) next.set(key, { S, plan, cost });
    }
    front = [...next.values()].sort((a, b) => a.cost - b.cost).slice(0, beam);
  }
}
function replay(S0, plan, shake = 0) { const S = { ...S0 }; for (const [x, y, t] of plan) { const g = () => (rnd() + rnd() + rnd() - 1.5) * shake, X = x + g() * 14, Y = y + g() * 14, T = Math.max(1, Math.round(t + g() * 5)); for (let i = 0; i < T; i++) O.step(S, X, Y); } return S; }
const stand = (i) => { const S = O.create(L, i < 0 ? L.start : [L.route[i][0], L.route[i][1] + 30]); S.hx = S.x; S.ax = 0; S.ay = -40; return settle(S, 150); };
if (!isMainThread) parentPort.on('message', (i) => {
  if (Array.isArray(i)) { // a resting place: can he get from here to any hold nearby that is higher?
    seed = 5; const S0 = settle(O.create(L, i), 60, 0, -40), h = -S0.y - O.R, near = L.route.filter((r) => r[1] > h + 30).sort((a, b) => Math.hypot(a[0] - S0.x, a[1] - h) - Math.hypot(b[0] - S0.x, b[1] - h)).slice(0, 4);
    for (let k = 0; k < 8; k++) { // wherever the cane's end is, even behind something, swinging it about must move him
      const S = O.create(L, i), a = k * Math.PI / 4; S.hx = S.x + Math.cos(a) * 145; S.hy = S.y + Math.sin(a) * 145; S.ax = S.hx - S.x; S.ay = S.hy - S.y; settle(S);
      const X = S.x, Y = S.y; let n = 0; while (n < 2400 && Math.hypot(S.x - X, S.y - Y) < 70) { const b = rnd() * 6.283, r = 60 + rnd() * 90, t = 12 + rnd() * 50 | 0; settle(S, t, Math.cos(b) * r, Math.sin(b) * r); n += t; }
      if (n >= 2400) return parentPort.postMessage({ i });
    }
    seed = 5; let to; for (let k = 0; k < 3 && !to; k++) for (const r of near) if (!to && solve(S0, r, 90 + 60 * k, 16 + 6 * k)) to = r; return parentPort.postMessage({ i, to });
  }
  seed = 77 + i; let r, S0 = stand(i - 1); for (let k = 0; k < 4 && !r; k++) r = solve(S0, L.route[i], 90 + 60 * k, 16 + 5 * k);
  let easy = 0; if (r) for (let k = 0; k < 40; k++) { const S = settle(replay(S0, r.plan, 1), 40); if (-S.y - O.R > L.route[i][1] - 30) easy++; }
  parentPort.postMessage({ i, plan: r?.plan, easy: easy / 40, off: Math.hypot(S0.x - (L.route[i - 1] || L.start)[0], -S0.y - O.R - (L.route[i - 1] || L.start)[1]) | 0 });
});
else if (process.argv[2] === 'chain') { // one unbroken climb from the lawn to the box, saved for the page test and the preview clip
  let S = settle(O.create(L)); const all = [[60, -40, 60]];
  for (let i = 0; i < N; i++) { let r; for (let k = 0; k < 5 && !r; k++) r = solve(S, L.route[i], 90 + 60 * k, 16 + 5 * k); if (!r) { console.log(`stuck before hop ${i}`); process.exit(1); } all.push(...r.plan, [...r.plan.at(-1).slice(0, 2), 60]); S = r.S; if (S.win) break; }
  fs.writeFileSync(at('oh-hes-slipped-climb.json'), JSON.stringify(all)); console.log(`climbed, win=${S.win}, ${(S.t / 120).toFixed(0)}s of play, ${all.length} moves`); process.exitCode = S.win ? 0 : 1;
}
else if (process.argv[2] === 'traps') {
  const spots = new Map(); for (const [x, h] of [...L.route, [1110, 260], [1320, 330], [1760, 330], [1860, 330]]) for (let k = 0; k < 40; k++) {
    const S = O.create(L, [x, h + 20]); S.vx = (rnd() - 0.5) * 1100; S.vy = -rnd() * 300; for (let i = 0, still = 0; i < 1400 && still < 90; i++) { O.step(S, 0, -40); still = Math.abs(S.vx) + Math.abs(S.vy) < 25 ? still + 1 : 0; }
    const q = [S.x, -S.y - O.R]; if (q[1] < L.finish[2] - 20 && !L.route.some((r) => Math.abs(r[0] - q[0]) < 45 && Math.abs(r[1] - q[1]) < 14)) spots.set(`${q[0] / 60 | 0},${q[1] / 40 | 0}`, q);
  }
  // jammed under every narrow ledge, the cane hooked on something high above: it must let go
  for (const s of L.solids) for (const swing of [0, 1]) { const x = (s.x0 + s.x1) / 2, S = O.create(L, [x, -s.y1 - 2 * O.R - 4]); if (s.y1 > -400 || s.x1 - s.x0 > 200 || Math.abs(S.y - s.y1 - O.R) > 12) continue; S.hx = x; S.hy = s.y0 - 220; let n = 0; for (let i = 0; i < 600; i++) { O.step(S, swing ? Math.sin(i / 9) * 120 : 120, -90); n = Math.hypot(S.x - S.hx, S.y - S.hy) > 200 ? n + 1 : 0; } if (n > 200) { console.log('cane stays stretched under', s.k, Math.round(-s.y1)); process.exitCode = 1; } }
  const jobs = [...spots.values()], bad = []; let k = 0; await Promise.all(Array.from({ length: Math.max(1, os.availableParallelism() >> 1) }, () => new Promise((res) => { const w = new Worker(new URL(import.meta.url)), give = () => (k < jobs.length ? w.postMessage(jobs[k++]) : (w.terminate(), res())); w.on('message', (m) => { if (!m.to) bad.push(m.i.map(Math.round)); give(); }); w.on('error', (e) => { console.error(e); process.exit(1); }); give(); })));
  console.log(`${jobs.length} resting places, ${bad.length} with no way out`, JSON.stringify(bad)); if (bad.length) process.exitCode = 1;
}
else {
  const a = +(process.argv[2] ?? 0), b = +(process.argv[3] ?? N - 1), jobs = []; for (let i = a; i <= b; i++) jobs.push(i);
  const out = []; let k = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.max(1, os.availableParallelism() >> 1) }, () => new Promise((res) => { const w = new Worker(new URL(import.meta.url)), give = () => (k < jobs.length ? w.postMessage(jobs[k++]) : (w.terminate(), res())); w.on('message', (m) => { out[m.i] = m; give(); }); w.on('error', (e) => { console.error(e); process.exit(1); }); give(); })));
  let bad = 0; for (const m of out) if (m) { if (!m.plan) bad++; console.log(`${m.i}`.padStart(2), JSON.stringify(L.route[m.i].map(Math.round)).padEnd(16), m.plan ? `${m.plan.length} moves, ${Math.round(m.easy * 100)}% with shaky hands` : 'NOT CLIMBABLE', m.off > 40 ? `(start slid ${m.off})` : ''); }
  console.log(bad ? `${bad} hops fail` : `all ${jobs.length} hops climbable`, `${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exitCode = bad ? 1 : 0;
}
