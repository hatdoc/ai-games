// Checks the commentary in Oh, He's Slipped against the real physics: node scripts/check-oh-hes-slipped-cast.mjs   (a few seconds)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import assert from 'node:assert';
const at = (f) => path.resolve(import.meta.dirname, f), src = (f) => fs.readFileSync(at(`../games/oh-hes-slipped/${f}`), 'utf8');
for (const f of ['sim.js', 'level.js', 'lines.js', 'cast.js']) vm.runInThisContext(src(f), f);
const O = globalThis.OHS, L = O.level, code = src('cast.js') + src('main.js');
// every scenario is well formed, voiced, and something in the game asks for it
for (const [k, list] of Object.entries(O.LINES)) { assert(new RegExp(`'${k}'`).test(code) || /^(z|f|m)\d+$/.test(k) || ['gnome', 'pie', 'cat'].includes(k), `nothing says "${k}"`); for (const s of list) for (const l of s.split(' / ')) assert(/^[PMC]: \S/.test(l), `bad line: ${l}`); }
const all = O.script(), missing = all.filter((l) => !fs.existsSync(at(`../games/oh-hes-slipped/voice/${l.id}.mp3`))).length;
const heard = {}; for (const [k, list] of Object.entries(O.LINES)) { const got = new Set(); for (let i = 0; i < list.length; i++) got.add(O.pick(k, heard)[0].text); assert.equal(got.size, new Set(list.map((s) => s.split(' / ')[0])).size, `${k} repeated before all were heard`); }

function world(from, run = {}) { const w = { keys: [], busy: 0, run: { t: 0, falls: 0, best: from ? from[1] / 10 : 0, said: { first: 1 }, ...run } }; w.S = O.create(L, from); w.S.ax = 0; w.S.ay = -40; w.S.hx = w.S.x; w.D = O.Director((k) => { w.keys.push(k); w.busy = 480; }, w.run); w.D.base = O.height(w.S);
  w.play = (sec, aim = () => [0, -40]) => { for (let i = 0; i < sec * 120; i++) { const [x, y] = aim(i / 120, w.S); O.step(w.S, x, y); w.D.tick(w.S, x, y, w.busy-- > 0); } return w.keys; }; return w; }
const has = (keys, ...want) => { for (const k of want) assert(keys.includes(k), `expected "${k}", heard: ${keys.join(' ')}`); }, wobble = (t) => [Math.sin(t) * 60, -60];
const drop = (h, x = 100, run) => { const w = world([x, h * 10], run); w.play(6, wobble); return w; };
has(drop(30).keys, 'small'); has(drop(100).keys, 'shout', 'medium'); has(drop(180).keys, 'shout', 'big'); has(drop(700, 450).keys, 'shout', 'lucky'); has(drop(600).keys, 'shout', 'huge');
{ const w = drop(250); w.keys.length = 0; w.play(9); has(w.keys, 'pity'); w.play(200); has(w.keys, 'idle', 'idle2'); }
has(drop(100, 100, { falls: 9 }).keys, 'f10');
{ const w = world([100, 1000]); for (let i = 0; i < 3; i++) { Object.assign(w.S, { x: 100, y: -1000 - O.R, hx: 100, hy: -1066, vx: 0, vy: 0, hvx: 0, hvy: 0 }); w.D.base = 100; w.D.falling = false; w.D.calm = 0; w.play(4, wobble); } has(w.keys, 'spot'); }
{ const w = world([100, 0]); w.play(28, wobble); assert(!w.keys.length, `chatter while he is not stuck yet: ${w.keys}`); w.play(4, wobble); has(w.keys, 'stuck'); w.play(268, wobble); has(w.keys, 'chat'); assert(w.keys.length >= 8 && w.keys.length <= 11, `too much talk while stuck: ${w.keys}`); }
{ const w = world([100, 0]); w.D.sinceGain = 61; w.D.stuckAt = 1e9; w.D.quiet = 21; w.play(9, (t) => [Math.cos(t * 17) * 140, -Math.abs(Math.sin(t * 17)) * 140]); has(w.keys, 'rage'); }
{ const w = world([930, 1800]); w.D.quiet = 21; w.D.base = 138; has(w.play(4, wobble), 'bounce'); }
{ const w = world([1250, 4380]); w.D.quiet = 21; has(w.play(3, wobble), 'cat'); }
// the surprises: the cat throws him, a balloon turns up after a terrible fall and drops him safely part-way, the hare, the gnome's sign
{ const w = world([1250, 4300]), x = w.S.x; w.play(4); assert(!w.S.flung && w.S.x === x || Math.abs(w.S.x - x) < 30, 'the cat woke too early'); w.play(3); has(w.keys, 'catwake'); }
for (const from of [260, 700, 1200]) { const w = world([200, 10], { said: { first: 1, hare: 1 } }); w.play(1); w.run.gift = from; w.play(9); has(w.keys, 'balloon'); w.S.x = 170; w.play(1, () => [-50, -100]); assert(!w.S.lift, 'taken before it has floated down'); w.play(4, () => [120 - w.S.x, -128 - w.S.y]); has(w.keys, 'ride'); const [gx, gh] = w.S.lift; w.play(30); assert(!w.S.lift && Math.abs(O.height(w.S) * 10 - gh) < 25 && Math.abs(w.S.x - gx) < 60 && gh <= from * 6, `balloon from ${from} left him at ${w.S.x | 0},${O.height(w.S) * 10 | 0}, not ${gx},${gh}`); }
has(drop(700, 450).keys.concat(world([685, 3690]).play(9)), 'hare'); has(world([1020, 220], { falls: 6 }).play(9), 'sign'); has(world([1595, 9925]).play(3), 'hare2');
// a clean climb from lawn to box: the zones are announced, there is praise, and nobody claims he slipped
const w = world([180, 0], { said: {} }), plan = JSON.parse(fs.readFileSync(at('oh-hes-slipped-climb.json'))); w.S = O.create(L);
for (const [x, y, t] of plan) for (let k = 0; k < t && !w.S.win; k++) { O.step(w.S, x, y); w.D.tick(w.S, x, y, w.busy-- > 0); }
assert(w.S.win, 'the saved climb no longer reaches the box'); has(w.keys, 'z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8', 'near'); assert(w.keys.length <= 16, `too chatty on a clean climb: ${w.keys}`);
const wrong = w.keys.filter((k) => ['shout', 'medium', 'big', 'huge', 'save'].includes(k)); assert(wrong.length <= 1, `false alarms on a clean climb: ${wrong}`);
console.log(`commentary ok: ${Object.keys(O.LINES).length} scenarios, ${Object.values(O.LINES).flat().length} exchanges, ${all.length} lines, ${missing} not recorded yet\nclean climb said: ${w.keys.join(' ')}`);
