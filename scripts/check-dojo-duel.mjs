// Dojo Duel engine checks: node scripts/check-dojo-duel.mjs [matches per pair]
// Every fighter's strings connect, a finishing blow ends on the knees, and hard CPUs win a fair share against each other.
import fs from 'fs'; import vm from 'vm'; import assert from 'assert';
const FD = vm.runInThisContext(fs.readFileSync(new URL('../games/dojo-duel/fight.js', import.meta.url), 'utf8') + ';FD');
const IDS = Object.keys(FD.CHARS), N = +process.argv[2] || 24;
const none = { l: false, r: false, u: false, d: false, p: false, k: false, s: false };
const ready = (p1, p2, gap = 90) => { const s = FD.create({ p1, p2 }); while (s.phase !== 'fight') FD.step(s, none, none); s.p[0].x = 600; s.p[1].x = 600 + gap; return s; };

// ---- strings: tap the buttons quickly from close range; every hit must land in one combo ----
for (const id of IDS) for (const [keys, hits] of [['ppk', 3], ['ppp', 3], ['pk', 2], ['kkk', 3], ['kp', 2], ['pppk', 4]]) {
  const s = ready(id, 'kenji'); s.p[1].hp = s.p[1].max = 9999; let best = 0, i = 0;
  for (let f = 0; f < 170; f++) { const inp = { ...none }; if (f % 6 === 0 && i < keys.length) inp[keys[i++]] = true; FD.step(s, inp, none); best = Math.max(best, s.p[1].combo); }
  assert(best >= hits, `${id} ${keys}: only ${best} hits`);
}
// ---- the last hit: stagger then kneel, on the ground, in the air and from a throw; round two still starts ----
for (const id of IDS) for (const how of ['p', 'air', 'throw', 's']) {
  const s = ready(id, 'vex'), d = s.p[1]; d.hp = 1; if (how === 'air') { d.state = 'launched'; d.y = 70; d.vy = 6; }
  s.p[0].meter = 100; const seen = new Set(); let stop = 0;
  for (let f = 0; f < 700 && s.round === 1; f++) {
    const inp = { ...none }; if (f % 30 === 1 && s.phase === 'fight') { if (how === 's') inp.s = true; else { inp.p = true; if (how === 'throw') inp.k = true; } if (d.state === 'idle' && Math.abs(d.x - s.p[0].x) > 90) s.p[0].x = d.x - 80; }
    FD.step(s, inp, none); seen.add(s.p[1].state); stop = Math.max(stop, s.freeze); if (s.phase === 'ko') assert(!(s.p[1].state === 'idle'), 'beaten fighter stood up');
    if (s.phase === 'ko' && s.pt === 189) assert.equal(s.p[1].state, 'kneel', `${id} ${how} ends in ${s.p[1].state}`);
  }
  assert(seen.has('kneel'), `${id} ${how}: never knelt (${[...seen]})`); assert(stop >= 16, 'no hit-stop on the KO'); assert.equal(s.round, 2);
}
console.log(`strings and finishes ok for ${IDS.length} fighters`);
// ---- balance ----
const win = Object.fromEntries(IDS.map((i) => [i, [0, 0]])); let first = 0, total = 0, frames = 0;
for (let a = 0; a < IDS.length; a++) for (let b = 0; b < IDS.length; b++) if (a !== b) for (let n = 0; n < N / 2; n++) {
  const s = FD.create({ p1: IDS[a], p2: IDS[b] }), m = [{ seed: 1 + n * 7717 + a * 131 + b * 17 }, { seed: 99 + n * 3571 + a * 37 + b * 211 }]; let f = 0;
  while (s.phase !== 'over' && f++ < 60000) FD.step(s, FD.cpu(s, 0, m[0], 2), FD.cpu(s, 1, m[1], 2));
  assert(s.phase === 'over', `${IDS[a]} v ${IDS[b]} never ended`); frames += f; total++; first += s.winner === 0;
  const w = s.winner ? b : a, l = s.winner ? a : b; win[IDS[w]][0]++; win[IDS[w]][1]++; win[IDS[l]][1]++;
}
const rate = IDS.map((i) => [i, win[i][0] / win[i][1]]).sort((x, y) => y[1] - x[1]);
console.log(rate.map(([i, r]) => `${i} ${(r * 100).toFixed(0)}%`).join('  '), `| player 1 ${(first / total * 100).toFixed(0)}% | ${(frames / total / 60).toFixed(0)}s a match, ${total} matches`);
assert(rate[0][1] < 0.64 && rate.at(-1)[1] > 0.36, 'a fighter is too strong or too weak');
