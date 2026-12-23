// Rules, map and balance check for Cold Shoulder, no browser: node scripts/check-cold-shoulder.mjs [--sweep]
// Every floor must be fully reachable and the autopilot must clear it; --sweep also plays whole runs with real lives.
import fs from 'node:fs';
globalThis.window = globalThis; const dir = new URL('../games/cold-shoulder/', import.meta.url);
(0, eval)(fs.readFileSync(new URL('data.js', dir), 'utf8') + ';globalThis.CS=CS'); (0, eval)(fs.readFileSync(new URL('sim.js', dir), 'utf8'));
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const run = (S, n, i = {}) => { const seen = []; while (n--) { CS.step(S, [i]); seen.push(...S.fx.map((f) => f.k)); S.fx.length = 0; i = { ...i, fp: 0, jp: 0 }; } return seen; };
const lab = (o = {}) => { const S = CS.create(o); run(S, 95); S.en = []; S.total = 9; S.ps[0].inv = 0; return S; };
const put = (S, k, x, y = 416) => { const e = { k, x, y, vx: 0, vy: 0, w: CS.EN[k].w, h: CS.EN[k].h, dir: 1, snow: 0, st: 'walk', t: 99, cd: 99, melt: 0, hit: 0, a: 0, mad: 0 }; S.en.push(e); return e; };
{ // rules
  let S = lab(), p = S.ps[0], e = put(S, 't', p.x + 60); e.t = 99; for (let i = 0; i < 120 && e.st !== 'ball'; i++) { e.x = p.x + 60; run(S, 1, { f: 1 }); } ok(e.st === 'ball', 'enough snow packs an enemy into a ball');
  put(S, 'm', 20, 128); p.x = e.x - 30; run(S, 1); const f = run(S, 1, { fp: 1, f: 1 }); ok(f.includes('kick') && e.st === 'roll', 'a fresh press next to a ball kicks it'); const a = put(S, 'm', e.x + 90); a.snow = 1; a.melt = 99; run(S, 25); ok(!S.en.includes(a) && e.n === 1 && e.r > 16, 'a rolling ball swallows enemies and grows'); run(S, 500); ok(!S.en.includes(e), 'then bursts');
  S = lab(); p = S.ps[0]; put(S, 'm', 20, 128); e = put(S, 'k', p.x + 26); e.st = 'ball'; e.r = 16; e.melt = 7; run(S, 1); run(S, 1, { fp: 1, f: 1, u: 1 }); let top = 999; for (let i = 0; i < 50; i++) { run(S, 1); top = Math.min(top, e.y); } ok(top < 320, 'holding up lobs the ball over the ledge above');
  S = lab(); p = S.ps[0]; put(S, 'm', 20, 128); e = put(S, 'k', p.x - 90); Object.assign(e, { st: 'roll', r: 16, vx: 300, n: 0, t: 0, bounce: 0, pops: ['k'] }); run(S, 20); ok(p.ride === e && !p.dead, 'a rolling ball scoops you up to surf'); run(S, 1, { jp: 1, j: 1 }); ok(!p.ride && p.vy < 0, 'and you can jump off');
  S = lab(); p = S.ps[0]; e = put(S, 'm', p.x + 5); e.snow = 1; e.melt = 99; run(S, 3); ok(!p.dead, 'a half-snowed enemy is harmless'); e.snow = 0; run(S, 2); ok(p.dead > 0, 'a warm one is not'); run(S, 90); ok(!p.dead && p.lives === 1 && p.inv > 0, 'you come back with a life less and a moment of safety');
  S = lab(); p = S.ps[0]; put(S, 'm', 20, 128); e = put(S, 'm', 500); Object.assign(e, { st: 'ball', r: 16, melt: .05 }); run(S, 5); ok(e.st === 'walk' && e.mad, 'a forgotten ball melts and the enemy comes out angry'); S.lt = 49; run(S, 2); ok(S.sun, 'dawdling brings out the Noon');
  S = lab(); S.g[11][15] = '%'; S.g[12][15] = '%'; put(S, 'm', 20, 128); e = put(S, 'k', 400); Object.assign(e, { st: 'roll', r: 16, vx: 330, n: 0, t: 0, bounce: 0, pops: ['k'] }); run(S, 30); ok(S.g[12][15] === '.' && S.g[11][15] === '.', 'a rolling ball breaks cracked walls');
  S = lab(); p = S.ps[0]; p.y = 320; p.x = 320; run(S, 3); run(S, 1, { d: 1, jp: 1 }); run(S, 30, { d: 1 }); ok(p.y > 330, 'down + jump drops through a ledge'); S = lab(); p = S.ps[0]; p.lives = 0; put(S, 'm', p.x).t = 99; ok(run(S, 120).includes('over'), 'no lives left ends the game');
}
CS.LEVELS.forEach((L, n) => { // maps
  const bad = []; for (const r of L.rows) if (r.slice(r.indexOf(':') + 1).length !== 20) bad.push('row ' + r); if (L.rows.some((r) => +r.split(':')[0] > 11 && !/[#%]/.test(r))) bad.push('ledge too low');
  const S = CS.create({ level: n }), from = CS.routes(S, 10, 13); for (const f of L.foes.split(' ').filter(Boolean)) { const [c, r] = f.slice(1).split('.').map(Number); if (!CS.EN[f[0]]) bad.push('unknown ' + f); if (!CS.EN[f[0]].fly && !from.has(c + r * 32)) bad.push('cannot reach ' + f); }
  for (let r = 1; r < 13; r++) for (let c = 0; c < 20; c++) if ('=~<>^'.includes(S.g[r][c]) && !'#%'.includes(S.g[r - 1][c]) && !from.has(c + r * 32)) bad.push(`ledge ${c}.${r} unreachable`);
  if (bad.length) ok(false, `floor ${n + 1}: ${bad.slice(0, 4)}`);
}); ok(!fails.length, 'all 30 floors: every ledge and enemy can be reached');
const res = CS.LEVELS.map((_, n) => { const o = []; for (let k = 0; k < 5; k++) { const S = CS.create({ level: n, bot: true, cast: [CS.CAST[k % 4].id] }); S.god = true; let hits = 0; while (S.n === n && !S.won && S.t < 200) { CS.step(S); for (const p of S.ps) if (![p.x, p.y, S.score].every(Number.isFinite)) throw Error('NaN floor ' + n); S.fx.length = 0; } o.push(S.n === n && !S.won ? 999 : Math.round(S.t)); } return o; });
res.forEach((o, n) => ok(o.every((t) => t < 200), `floor ${n + 1}${CS.LEVELS[n].boss !== undefined ? ' (boss)' : ''}: autopilot clears it in ${o.join(', ')} s`));
if (process.argv.includes('--sweep')) for (const d of [0, 1, 2]) for (const c of [...CS.CAST.map((x) => [x.id]), ['dot', 'pim']]) { const o = []; for (let k = 0; k < 6; k++) { const S = CS.create({ diff: d, bot: true, cast: c }); while (!S.over && !S.won && S.t < 3000) { CS.step(S); S.fx.length = 0; } o.push(`${S.won ? 'WON' : S.n + 1}/${Math.round(S.score / 1000)}k`); } console.log('     ', CS.DIFF[d].name, c.join('+'), o.join(' ')); }
console.log(fails.length ? fails.length + ' failed' : 'all good'); process.exit(fails.length ? 1 : 0);
