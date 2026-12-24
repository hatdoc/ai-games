// Rules check for Jampede: `node scripts/check-jampede.mjs`. No browser: maps, skills, items, bots and guest replay.
import { Worker } from 'node:worker_threads';
import '../games/jampede/sim.js'; import '../games/jampede/bots.js';
const J = globalThis.JP, { W, H, C, IT, idx } = J, fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const bare = (cs, map = 0) => { const S = J.create({ map, seed: 5, time: 240, players: cs.map((c, i) => ({ name: 'P' + i, c, team: i })) }); S.cell.fill(0); S.floor.fill(0); S.drop = 1e9; S.P.forEach((p, i) => { p.x = 5 + i * 10; p.y = 5; p.inv = 0; p.cd = 0; }); return S; };
const run = (S, sec, inp) => { const all = []; for (let i = 0; i < sec * 60; i++) { J.step(S, i ? {} : inp); all.push(...S.ev.splice(0)); } return all; };
const id = (n) => J.CHARS.findIndex((c) => c.id === n);

for (const [m, M] of J.MAPS.entries()) {
  ok(M.q.length === 11 && M.q.every((r) => r.length === 14), `${M.name}: quarter is 14x11`);
  const b = J.buildMap(m, 7), seen = new Set([idx(...b.spawns[0])]), q = [...seen];
  while (q.length) { const i = q.pop(); for (let d = 1; d < 5; d++) { const x = i % W + J.DX[d], y = ((i / W) | 0) + J.DY[d]; if (J.inB(x, y) && b.cell[idx(x, y)] !== C.WALL && !seen.has(idx(x, y))) { seen.add(idx(x, y)); q.push(idx(x, y)); } } }
  ok(b.spawns.length === 8 && b.spawns.every((s) => seen.has(idx(...s))), `${M.name}: 8 starts, all connected`);
  ok([...b.cell].every((c, i) => c === C.WALL || seen.has(i)), `${M.name}: no sealed-off tiles`);
}
{ const S = bare([0, 1]); S.cell[idx(7, 5)] = C.CRATE; S.P[0].x = 4; S.P[0].y = 8; J.step(S, { 0: { jar: 1 } }); ok(S.jars.length === 1, 'jar goes down'); S.jars[0].x = 6; S.jars[0].y = 5; const e = run(S, 3); ok(!S.cell[idx(7, 5)] && e.some((x) => x.k === 'burst'), 'jam breaks a crate'); ok(S.stain[idx(5, 5)] > 0, 'jam leaves a stain'); }
{ const S = bare([0, 1]); S.P[1].x = 6; J.step(S, { 0: { jar: 1 } }); run(S, 2.8); ok(S.P[1].trap > 0 && S.P[0].trap > 0, 'jam traps both players in reach'); run(S, 5.2); ok(!S.P[0].alive && !S.P[1].alive && S.over && S.winner === -1, 'nobody escapes: draw'); }
{ const S = bare([0, 1]); J.hit(S, S.P[0], 1); for (let i = 0; i < 330; i++) J.step(S, { 0: { d: 1 + (i >> 3) % 4, jar: i % 9 === 0, skill: i % 7 === 0 } }); ok(!S.P[0].alive, 'no fork: mashing buttons does not get you out'); }
{ let steps = 0, through = 0; // random play with no skills: nobody may ever step into a tile that holds a jar
  for (let m = 0; m < 12; m++) { const ufo = m > 5, S = J.create({ map: m % 6, seed: 11 + m, time: 240, players: J.CHARS.map((c, i) => ({ name: 'P' + i, c: i, team: i })) }), inp = S.P.map(() => ({ d: 0 })); S.P.forEach((p, i) => { p.jars = 5; p.kick = i % 2 > 0; p.mitt = i % 3 === 0; p.spd = 3 + (i % 4) * 2; }); S.cell.forEach((c, i) => { if (c === C.CRATE && i % 3) S.cell[i] = 0; });
    for (let t = 0; t < 6000; t++) { S.P.forEach((p, i) => { p.inv = 9; p.alive = true; if (ufo) p.mount = J.RIDE.saucer; if (S.rnd() < 0.08) inp[i].d = (S.rnd() * 5) | 0; inp[i].jar = S.rnd() < 0.02 ? 1 : 0; }); const was = S.P.map((p) => idx(Math.round(p.x), Math.round(p.y))), jars = new Set(S.jars.filter((j) => !j.fly && !j.held).map((j) => idx(Math.round(j.x), Math.round(j.y)))); S.over = 0; S.left = 200; J.step(S, inp); S.ev.length = 0; S.P.forEach((p, i) => { const n = idx(Math.round(p.x), Math.round(p.y)); steps++; if (n !== was[i] && jars.has(n)) through++; }); } }
  ok(through === 0, `jars are solid: ${through} walk-throughs in ${steps} random steps`); }
for (const n of J.CHARS.map((c) => c.id)) { let on = 0; for (const gap of [1, 2, 3]) { const S = bare([id(n), 1]); S.P[0].mount = J.RIDE.saucer; S.P[0].d = 2; S.jars.push({ id: 99, o: 1, x: 5 + gap, y: 5, t: 99, r: 1, v: 0, fly: null, held: 0 }); for (let i = 0; i < 90; i++) { J.step(S, { 0: { d: 2, skill: i === 0 ? 1 : 0 } }); const j = S.jars.find((q) => q.id === 99); if (S.P[0].x > j.x - 0.5) on++; } } ok(!on, `${n}'s skill does not carry a saucer over a jar`); }
{ const S = bare([0, 1]); J.hit(S, S.P[0], 1); S.P[0].held = [IT.fork]; run(S, 0.1, { 0: { item: 1 } }); ok(!S.P[0].trap, 'fork frees you'); }
{ const S = bare([0, 1]); J.hit(S, S.P[0], 1); run(S, 1); S.P[1].x = 5.3; run(S, 0.1); ok(!S.P[0].alive && S.P[1].kos === 1, 'a rival pops you'); }
{ const S = bare([0, 1, 2]); S.teams = true; S.P[1].team = 0; J.hit(S, S.P[0], 2); run(S, 1); S.P[1].x = 5.3; run(S, 0.1); ok(S.P[0].alive && !S.P[0].trap && S.P[1].saves === 1, 'a teammate frees you'); }
{ const S = bare([0, 1, 2]), q = S.P[1], all = [IT.jar, IT.jar, IT.pepper, IT.spoon, IT.fork, IT.clogs, IT.jar, IT.pepper, IT.jar, IT.jar, IT.jar]; for (const v of all) { S.items[J.pcell(q)] = v; J.step(S, {}); } // the sixth jar is over Pogo's limit, so it does not count
  S.ev.length = 0; J.hit(S, q, 0); run(S, 1); S.P[0].x = q.x + 0.3; const e = run(S, 0.02), n = [0, 0, 0]; for (const v of S.items) if (v) n[v === IT.jar ? 0 : v === IT.pepper ? 1 : 2]++; const L = e.filter((x) => x.k === 'loot');
  ok(!q.alive && n.join() === '5,2,0' && L.length === 7 && L.every((x) => S.items[x.i] && Math.abs(x.x - q.x) < 0.1), `a popped player's jars and peppers scatter over the map, nothing else (${n})`); ok(new Set(L.map((x) => x.i % W > 13)).size === 2 || new Set(L.map((x) => x.i > W * 10)).size === 2, 'and they land far apart'); }
{ const S = bare([0, 1]); S.P[0].mount = J.RIDE.saucer; S.items[idx(5, 5)] = IT.jar; J.step(S, {}); ok(S.P[0].jars === 1 && S.items[idx(5, 5)], 'no picking up items on a saucer'); S.P[0].c = id('tilly'); J.step(S, { 0: { skill: 1 } }); ok(S.items[idx(5, 5)] && !S.P[0].cd, 'not with Finders Keepers either'); J.hit(S, S.P[0], 1); J.step(S, {}); ok(S.P[0].jars === 2, 'but you can again once it is knocked away'); }
{ const S = bare([0, 1]); S.P[0].mount = J.RIDE.mouse; J.hit(S, S.P[0], 1); ok(!S.P[0].trap && !S.P[0].mount, 'a ride takes the hit'); }
{ const got = [0, 0, 0, 0]; for (let s = 1; s < 200; s++) { const S = J.create({ map: 0, seed: s, time: 240, players: [{ name: 'a', c: 0, team: 0 }, { name: 'b', c: 1, team: 1 }] }); S.cell.fill(0); S.items[J.pcell(S.P[0])] = IT.ride; J.step(S, {}); got[S.P[0].mount]++; } ok(!got[0] && !got[3] && got[1] > 60 && got[2] > 60, `a mystery ride is fast ${got[1]} times, slow ${got[2]}`); const S = bare([0, 1]), v = [1, 2].map((m) => { S.P[0].mount = m; return J.pace(S, S.P[0]); }); S.P[0].mount = 0; ok(v[0] > J.speedOf(9) && v[1] < J.pace(S, S.P[0]), `fast ${v[0]}, slow ${v[1]} tiles a second`); }
{ const S = bare([0, 1]), go = (t) => { for (let i = 0; i < t; i++) J.step(S, { 0: { d: 2 } }); }; S.P[0].mount = J.RIDE.saucer; S.cell[idx(6, 5)] = C.CRATE; S.cell[idx(7, 5)] = C.BARREL; S.cell[idx(10, 5)] = C.WALL; S.traps.push({ i: idx(8, 5), v: IT.snap, o: 1 }); go(12); J.step(S, { 0: { jar: 1 } }); ok(J.pcell(S.P[0]) === idx(6, 5) && !S.jars.length, 'a saucer flies over a crate and no jar goes down there'); go(60); ok(S.P[0].x > 8.9 && S.P[0].x < 9.1 && S.cell[idx(6, 5)] && !S.P[0].stun, 'over barrels and traps too, but not walls');
  S.P[0].x = 5; S.jars.push({ id: 99, o: 1, x: 6, y: 5, t: 99, r: 1, v: 0, fly: null, held: 0 }); go(30); ok(S.P[0].x < 5.1, 'and jars still block it'); }
{ const jar = (S, o) => { const j = { id: 99, o: 1, x: 6, y: 5, t: 9, r: 1, v: 0, fly: null, held: 0, ...o }; S.jars.push(j); return j; }; let S = bare([id('gilda'), 1]); S.items[idx(9, 5)] = IT.jar; const j = jar(S, { v: 2 }); run(S, 1); ok(j.x === 8 && S.items[idx(9, 5)], 'a kicked jar stops at an item'); S = bare([0, 1]); const f = jar(S, { fly: { fx: 6, fy: 5, x: 9, y: 5, t: 0, T: 0.3 } }); S.items[idx(9, 5)] = IT.jar; run(S, 1); ok(!f.fly && Math.round(f.x) + ',' + Math.round(f.y) !== '9,5', 'a thrown jar bounces off an item'); }
{ const S = bare([0, 1]); S.P[0].kick = true; S.jars.push({ id: 99, o: 1, x: 6, y: 5, t: 9, r: 1, v: 0, fly: null, held: 0 }); for (let i = 0; i < 40; i++) J.step(S, { 0: { d: 2 } }); ok(S.jars[0].x > 9, 'clogs kick jars'); }
{ const S = bare([0, 1]); S.P[0].mitt = true; S.P[0].d = 2; J.step(S, { 0: { jar: 1 } }); J.step(S, { 0: { jar: 1 } }); ok(S.P[0].carry, 'mitts lift'); J.step(S, { 0: { jar: 1 } }); run(S, 0.8); ok(Math.round(S.jars[0].x) === 9, 'and throw four tiles'); }
{ const S = bare([0, 1]); S.P[0].held = [IT.cork]; S.P[0].d = 2; S.jars.push({ id: 99, o: 1, x: 9, y: 5, t: 9, r: 1, v: 0, fly: null, held: 0 }); run(S, 0.6, { 0: { item: 1 } }); ok(!S.jars.length, 'cork sets off a jar'); }
{ const S = bare([id('pogo'), 0]); S.P[0].d = 2; S.cell[idx(6, 5)] = C.WALL; run(S, 0.6, { 0: { skill: 1 } }); ok(S.P[0].x === 7, 'Pogo hops a wall'); }
{ const S = bare([id('marrow'), 0]); S.cell[idx(6, 5)] = S.cell[idx(7, 5)] = C.CRATE; J.step(S, { 0: { skill: 1 } }); for (let i = 0; i < 40; i++) J.step(S, { 0: { d: 2 } }); ok(S.P[0].x > 6 && S.cell[idx(6, 5)] === C.CRATE, 'Marrow digs under crates'); run(S, 2); ok(!S.P[0].burrow && !S.cell[J.pcell(S.P[0])], 'and always comes up in the clear'); }
{ const S = bare([id('bramble'), 0]); S.cell[idx(6, 5)] = C.CRATE; run(S, 0.1, { 0: { skill: 1 } }); ok(!S.cell[idx(6, 5)], 'Bramble smashes'); }
{ const S = bare([id('tilly'), 0]); S.items[idx(8, 5)] = IT.jar; run(S, 0.1, { 0: { skill: 1 } }); ok(S.P[0].jars === 2, 'Tilly fetches'); }
{ const S = bare([id('nub'), 0]); run(S, 0.1, { 0: { skill: 1 } }); J.hit(S, S.P[0], 1); ok(!S.P[0].trap, 'Nub shells up'); }
{ const S = bare([id('soot'), 0]); run(S, 0.1, { 0: { skill: 1 } }); ok(S.P[0].hide > 3, 'Soot vanishes'); }
{ const S = bare([id('fennel'), 0]); S.P[1].x = 7; S.P[0].d = 2; run(S, 0.4, { 0: { skill: 1 } }); ok(S.P[1].stun > 0, 'Fennel headbutts'); }
{ const S = bare([id('gilda'), 0]); S.P[0].d = 2; J.step(S, { 0: { skill: 1 } }); ok(S.jars.length === 3, 'Gilda lines up jars'); }

// whole matches: bots on every map (one worker each), with a guest world rebuilt only from events and snapshots
const games = +(process.argv[2] || 5);
const tot = { n: 0, len: 0, draws: 0, early: 0, ms: 0, ticks: 0, timeup: 0, wins: J.CHARS.map(() => [0, 0]) };
await Promise.all(J.MAPS.map((M, m) => new Promise((res) => {
  const w = new Worker(new URL('./jampede-matches.mjs', import.meta.url), { workerData: { m, games } });
  w.on('message', (o) => { o.bad.forEach((b) => ok(false, `${M.name} ${b}`)); for (const k of ['n', 'len', 'draws', 'early', 'ms', 'ticks', 'timeup']) tot[k] += o[k]; o.wins.forEach((a, i) => { tot.wins[i][0] += a[0]; tot.wins[i][1] += a[1]; }); });
  w.on('error', (e) => { ok(false, `${M.name} crashed: ${e.stack}`); res(); }); w.on('exit', res);
})));
const { n, len } = tot;
ok(n === 6 * games, `${n} bot matches finished; average ${(len / n).toFixed(0)}s, ${tot.draws} draws, ${tot.timeup} went to time, ${tot.early} under 30s, ${(tot.ms / tot.ticks).toFixed(3)} ms a tick`);
ok(len / n > 75, 'matches last over 75 seconds on average'); ok(tot.draws <= n * 0.15, 'few draws'); ok(tot.ms / tot.ticks < 3, 'fast enough for a phone');
console.log('wins', J.CHARS.map((c, i) => `${c.id} ${tot.wins[i][0]}/${tot.wins[i][1]}`).join('  '));
console.log(fails.length ? `${fails.length} FAILED` : 'all good'); process.exit(fails.length ? 1 : 0);
