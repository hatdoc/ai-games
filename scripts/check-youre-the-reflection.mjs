// Rules of You're the Reflection: every look can be copied perfectly, is the same for everyone, and is scored fairly.
//   node scripts/check-youre-the-reflection.mjs
import assert from 'node:assert'; import '../games/youre-the-reflection/sim.js'; import '../games/youre-the-reflection/lines.js'; import fs from 'node:fs'; import { createHash } from 'node:crypto';
const YR = globalThis.YR, dir = new URL('../games/youre-the-reflection/', import.meta.url); let looks = 0; const hows = {};
const test = (seed, n, night, place) => { const a = YR.setup(seed, n, night, place), b = YR.setup(seed, n, night, place); looks++; assert(a.now.every((o) => YR.PLACES[place].items.includes(o.id)) && new Set(a.now.map((o) => o.id)).size === a.now.length); assert.deepEqual(a, b); assert.equal(a.did.length, a.k); assert.equal(new Set(a.did.map((d) => d.id)).size, a.k);
  for (const d of a.did) { hows[d.how] = (hows[d.how] || 0) + 1; const i = a.now.findIndex((o) => o.id === d.id); assert(YR.match(a.now[i], a.was[i]) < 0.6, `${seed}/${n} ${d.id} ${d.how} is too small to notice`); }
  const on = a.now.filter((o) => !o.out); for (const o of on) { assert(Math.abs(o.x) <= YR.X && o.d >= YR.D0 && o.d <= YR.D1); for (const p of on) assert(o === p || Math.hypot(o.x - p.x, o.d - p.d) > YR.ITEMS[o.id].rad + YR.ITEMS[p.id].rad, 'things overlap'); }
  assert.equal(YR.judge(a.was, a.now, a.now).acc, 1); assert(YR.judge(a.was, a.now, a.was).acc < YR.CAUGHT, `${seed}/${n}: doing nothing should be caught`);
  const near = a.now.map((o) => ({ ...o, x: o.x + 0.012 })); const j = YR.judge(a.was, a.now, near); assert(j.acc > 0.95, 'about a centimetre off is still convincing');
  assert(YR.points(1, a.time, a.time) <= 1250); };
for (let d = 0; d < 1200; d++) { const t = new Date(2026, 11, 31 + d), k = YR.ymd(t); assert.equal(YR.dayNo(k), d + 1); assert.equal(YR.placeOfDay(k), YR.ORDER[d % 4]); for (let n = 0; n < 5; n++) test(+k, n, false, YR.placeOfDay(k)); }
for (let s = 1; s < 120; s++) for (let n = 0; n < 30; n++) test(s * 7919, n, true, YR.placeOfNight(n, YR.ORDER[s % 4]));
assert.equal([0, 3, 4, 8, 12, 16].map((n) => YR.placeOfNight(n)).join(), 'shop,shop,cafe,ship,lab,shop'); assert.equal(YR.placeOfNight(4, 'lab'), 'shop');
{ const { place, ...first } = YR.setup(20261231, 0, false); assert.equal(createHash('sha1').update(JSON.stringify(first)).digest('hex').slice(0, 10), 'f170a10e7c', 'the first day must stay as it was played'); }
assert.equal(YR.streak({ 20261231: 1, 20270101: 1, 20270102: 1 }, '20270103'), 3); assert.equal(YR.streak({ 20261231: 1 }, '20270103'), 0); assert.equal(YR.streak({ 20270102: 1, 20270103: 1 }, '20270103'), 2);
for (const k in YR.LINES) assert(fs.existsSync(new URL(`voice/${k}.mp3`, dir)), `no voice for ${k}`); for (const id in YR.ITEMS) { assert(YR.LINES[id], id); assert(fs.existsSync(new URL(`models/${YR.ITEMS[id].file}.glb`, dir)), id); }
console.log(`ok: ${looks} looks`, hows);
