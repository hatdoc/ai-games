// Rules + balance check for Thunder Post, no browser: node scripts/check-thunder-post.mjs [--sweep [frames between the autopilot's decisions, 5 = sharp, 20 = sleepy]]
// Runs one autopilot game per pilot in parallel processes (--sweep adds easy and hard).
import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const dir = new URL('../games/thunder-post/', import.meta.url); globalThis.window = globalThis;
(0, eval)(fs.readFileSync(new URL('data.js', dir), 'utf8') + ';globalThis.TP=TP'); (0, eval)(fs.readFileSync(new URL('sim.js', dir), 'utf8'));
const play = (pilot, diff) => {
  TP.react = +process.argv[5] || 5;
  const S = TP.create({ pilot, diff, bot: true }); const r = { pilot, diff, deaths: 0, bul: 0, clears: [], conts: 0, st: [], bad: 0 }; let first = null;
  while (S.t < 1300) { TP.step(S); for (const f of S.fx) { if (f.k === 'die') { r.deaths++; r.st.push(`${S.idx + 1}${S.phase === 'boss' ? 'b' + S.boss?.form : ''}`); } if (f.k === 'clear') r.clears.push(Math.round(S.t)); } S.fx.length = 0; r.bul = Math.max(r.bul, S.bul.length); if (!Number.isFinite(S.score + S.p.x + S.p.y)) r.bad++; if (S.over) { first ??= S.score; if (S.won) break; r.conts++; Object.assign(S, { over: false, lives: 2, bombs: 3 }); S.p.inv = 4; /* the game itself ends here; the check flies on so every stage is covered */ } }
  r.won = S.won; r.score = first; r.t = Math.round(S.t); return r;
};
if (process.argv[2] === 'one') { console.log(JSON.stringify(play(process.argv[3], +process.argv[4]))); process.exit(); }
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const press = (S, i) => { TP.step(S, i); const f = S.fx.map((x) => x.k); S.fx.length = 0; return f; };
{
  const S = TP.create({ pilot: 'pip', order: [0, 1, 2, 3, 4, 5] }); for (let i = 0; i < 120; i++) press(S, {}); S.en = []; S.q = S.q.filter((q) => q.t > 30);
  S.p.inv = 0; S.bul.push({ x: S.p.x, y: S.p.y, vx: 0, vy: 0, k: 0, r: 4, t: 0 }); ok(press(S, {}).includes('die') && S.p.dead > 0, 'a bullet to the cockpit costs a plane'); for (let i = 0; i < 90; i++) press(S, {}); ok(S.lives === 1 && !S.p.dead && S.p.inv > 0, 'then the next plane flies in, shielded');
  S.bombs = 1; S.bul.push({ x: S.p.x + 15, y: S.p.y, vx: 0, vy: 0, k: 0, r: 4, t: 0 }); const s0 = S.score; press(S, { bomb: 1 }); ok(S.bombs === 0 && !S.bul.length && S.score >= s0 + 2000, 'a bomb clears bullets and pays for a close call'); S.bomb = null; ok(!press(S, { bomb: 1 }).includes('bomb'), 'no bombs left, no bomb');
  S.p.bar = 2.4; press(S, { strike: 1 }); ok(Math.abs(S.p.bar - 1.4) < .1 && S.strike, 'a strike spends one level'); S.strike = null; press(S, { charge: 1 }); ok(S.p.bar < 1 && S.shots.some((s) => s.super), 'a charge shot spends every full level');
  S.p.inv = 0; S.p.pow = 3; S.p.stun = 0; S.en.push({ type: 'gyro', mv: 'down', x: S.p.x, y: S.p.y, x0: 0, a: 0, hp: 999, max: 999, hit: 0, n: 0, cd: 9, i: 0 }); press(S, {}); ok(S.p.pow === 2 && !S.p.dead, 'bumping a hull costs power, not a plane'); S.en = [];
  S.items = [{ x: S.p.x, y: S.p.y, k: 'S', t: 0, vx: 0, vy: 0 }]; const c = S.chain; press(S, {}); ok(S.chain === c + 1, 'a gleaming stamp grows the mint chain'); S.items = [{ x: S.p.x, y: S.p.y, k: 'S', t: .8, vx: 0, vy: 0 }]; press(S, {}); ok(S.chain === 0, 'a dull stamp breaks it');
}
for (const id of [0, 1, 2, 3, 4, 5]) for (const w of TP.STAGES[id].waves) if (!TP.EN[w[1]]) ok(false, 'unknown enemy ' + w[1]);
const jobs = (process.argv[2] === '--sweep' ? [0, 1, 2] : [1]).flatMap((d) => TP.PILOTS.map((p) => [p.id, d, process.argv[3] || 5])), me = fileURLToPath(import.meta.url), out = [];
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); out.push(await new Promise((res) => { let b = ''; const c = spawn(process.execPath, [me, 'one', ...j]); c.stdout.on('data', (d) => (b += d)); c.stderr.pipe(process.stderr); c.on('close', () => res(JSON.parse(b))); })); } }));
for (const r of out.sort((a, b) => a.diff - b.diff)) ok(r.won && !r.bad && r.bul < 600, `${TP.DIFF[r.diff].name} ${r.pilot}: ${r.won ? 'finished' : 'STUCK'} in ${r.t}s, ${r.deaths} planes lost at [${r.st}], ${r.conts} game overs, score ${r.score}, peak ${r.bul} bullets, clears ${r.clears}`);
if (fails.length) { console.error(`${fails.length} failed`); process.exit(1); } console.log('all good');
