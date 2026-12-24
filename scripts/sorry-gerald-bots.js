// Search helpers and simulated players for Sorry, Gerald. A plain script, so it runs in Node and can be injected into the real page.
(() => {
const SG = globalThis.SG, F = SG.F, ACTS = [2, 6, 0, 4, 1, 5];

function key(S, q = 8) {
  let k = `${Math.round(S.x / q)},${Math.round(S.y / q)},${Math.round(S.vx / 1.8)},${Math.round(S.vy / 3)},${S.g}${S.cut || 0}${S.held}`;
  const E = S.L.ents;
  for (let i = 0; i < E.length; i++) { const d = E[i], st = S.e[i * F + 4], f = S.e[i * F + 5]; if (d.walk && f !== 2) k += `w${Math.round(S.e[i * F] / 16)}`; else if (d.look === 'carriage') k += `c${Math.round(S.e[i * F] / 16)}`; else if (d.osc) k += `o${Math.floor((S.t % d.osc[2]) / 10)}`; else if (st >= 0 && f !== 2) k += `t${i}:${Math.min(12, st >> 3)}`; if (f) k += `f${i}${f}`; }
  return k;
}
// Weighted A* over 6-tick button holds, pulled toward the real door. Returns the inputs per tick; .fail when nothing was found.
function goalX(S) {
  const E = S.L.ents, i = E.findIndex((d) => d.goal), d = E[i];
  return S.e[i * F] + d.w / 2 + (d.vx && d.dist && d.tr ? Math.sign(d.vx) * (d.dist - S.e[i * F + 6]) : 0);
}
function solve(start, { hold = 6, max = 400000, done = (S) => S.win, q = 8, weight = 1.6, goal = goalX } = {}) {
  const bins = [], seen = new Set(); let lo = 0, count = 0, far = 0;
  const h = (S) => Math.abs(goal(S) - S.x) / 3.45 / hold * weight;
  const put = (n, g) => { const b = Math.max(0, Math.floor(g + h(n.S))); n.g = g; (bins[b] ||= []).push(n); if (b < lo) lo = b; };
  put({ S: SG.clone(start), p: null, a: 0 }, 0);
  while (lo < bins.length) {
    const bin = bins[lo]; if (!bin || !bin.length) { lo++; continue; }
    const n = bin.pop();
    for (const a of ACTS) {
      const S = SG.clone(n.S); for (let i = 0; i < hold && !S.win && !S.dead; i++) SG.step(S, a);
      if (S.dead) continue; const node = { S, p: n, a }; if (S.x > far) far = S.x;
      if (done(S)) { const out = []; for (let m = node; m.p; m = m.p) out.unshift(...Array(hold).fill(m.a)); return Object.assign(out, { count }); }
      const k = key(S, q); if (seen.has(k)) continue; seen.add(k); if (++count > max) return Object.assign([], { fail: 1, count, far: far / 32 }); put(node, n.g + 1);
    }
    n.S = null; // only the button path is needed from here on
  }
  return Object.assign([], { fail: 1, count, far: far / 32 });
}

// A simulated player. It plans with only the traps it has met so far (the rest look innocent, exactly as drawn), presses
// buttons early or late by a few ticks like a person, and remembers whatever hurt it.
class Player {
  constructor(name, { jitter = 1.5, react = 14, seed = 1 } = {}) { Object.assign(this, { name, jitter, react, seed }); }
  rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  version(L) { return this.rnd() < 0.5 ? L : L.alts[(L.alts.indexOf(L) + 1 + (this.rnd() * (L.alts.length - 1) | 0)) % L.alts.length]; } // the same rule as life() in main.js
  gauss() { return (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.63; }
  stage(L) { // each version of the stage is learned separately, except the traps that are the same in both
    this.sets = L.alts.map((a) => new Set(a.ents.flatMap((d, i) => (d.osc || d.walk && !d.tr || (d.solid && !d.tr && !d.pad && !d.boom && !d.hid) || d.cp ? [i] : [])))); this.tries = L.alts.map(() => new Set()); this.use(L); this.life();
  }
  use(L) { this.L = L; const v = Math.max(0, L.alts.indexOf(L)); this.known = this.sets[v]; this.tried = this.tries[v]; }
  know(i) { this.L.alts.forEach((a, v) => { if (a === this.L || i < a.ents.length && !a.changed.has(i) && !this.L.changed.has(i)) this.sets[v].add(i); }); }
  life() { this.plan = null; this.i = 0; this.seen = new Map(); this.a = 0; this.wait = 0; this.stuck = 0; }
  goal(S) { // the nearest door it still believes in, to the right first
    const E = this.L.ents, c = E.map((d, i) => ({ d, i })).filter(({ d, i }) => d.look === 'door' && !this.tried.has(i) && S.e[i * F + 5] !== 2 && !((d.kill || d.poke) && this.known.has(i)));
    const right = c.filter(({ d }) => d.x > this.L.sx * 32), pick = (right.length ? right : c).sort((p, q) => p.d.x - q.d.x)[0];
    if (!pick) return goalX(S); return pick.d.goal && this.known.has(pick.i) ? goalX(S) : S.e[pick.i * F] + pick.d.w / 2;
  }
  learn(S) { // call after every tick: notices what moved or was revealed
    if (S.L !== this.L) this.use(S.L);
    const E = this.L.ents;
    for (let i = 0; i < E.length; i++) { if (this.known.has(i)) continue; const d = E[i], on = d.zone ? S.x + 10 > d.x && S.x + 10 < d.x + d.w && S.y + 13 > d.y && S.y + 13 < d.y + d.h : S.e[i * F + 4] >= 0 || S.e[i * F + 5] > 0; if (on && !this.seen.has(i)) this.seen.set(i, S.t); if (this.seen.has(i) && (S.dead || S.t - this.seen.get(i) >= this.react)) { this.know(i); this.plan = null; } }
    if (S.dead && S.by >= 0) this.know(S.by);
    if (S.dead && S.y > 440) for (let i = 0; i < E.length; i++) if (E[i].ghost && Math.abs(E[i].x + E[i].w / 2 - S.x) < E[i].w / 2 + 60) this.know(i);
  }
  input(S) {
    if (S.L !== this.L) this.use(S.L);
    if (!this.plan || this.i >= this.plan.length || (S.g && this.i > 30)) {
      const V = SG.clone(S), gx = this.goal(S), dir = Math.sign(gx - S.x) || 1, x0 = S.x; V.known = this.known; V.ev = null;
      const near = Math.abs(gx - S.x) < 230;
      const look = (far, max) => solve(V, { max, weight: 2.2, goal: () => gx, done: (s) => s.win || s.hope || s.cp !== S.cp || (!near && s.g && (s.x - x0) * dir > far && !s.dead) });
      const c = S.ride, car = c >= 0 && this.L.ents[c].look === 'carriage' && S.e[c * F + 6] < this.L.ents[c].dist - 80, mid = (s) => s.e[c * F] + this.L.ents[c].w / 2;
      let r = car ? solve(V, { max: 6000, weight: 1, goal: mid, done: (s) => s.t - S.t >= 54 && s.ride === c && Math.abs(s.x - mid(s)) < 90 }) : look(210, 1500); // on a moving train: stay near the middle if (r.fail) r = look(60, 3000); // can't see a way far ahead: settle for the next couple of steps
      if (r.fail) { this.stuck++; r = Array(12).fill(this.stuck < 3 ? 0 : [dir > 0 ? 6 : 5, 0, dir > 0 ? 1 : 2][this.rnd() * 3 | 0]); } else this.stuck = 0;
      const out = r.slice(); // shift every button change by a few ticks
      for (let k = 6; k < r.length; k += 6) if (r[k] !== r[k - 1]) { const j = Math.max(-5, Math.min(5, Math.round(this.gauss() * this.jitter))); for (let m = Math.min(k, k + j); m < Math.max(k, k + j); m++) if (m >= 0 && m < out.length) out[m] = j > 0 ? r[k - 1] : r[k]; }
      this.plan = out; this.i = 0;
    }
    return this.plan[this.i++];
  }
}
Object.assign(SG, { solve, goalX, Player });
SG.PLAYERS = [
  ['Ada, speedrunner', 0.6, 8], ['Ben, plays daily', 1, 10], ['Chloe, careful', 1.2, 14], ['Dev, phone player', 1.8, 14], ['Emi, first platformer', 2.8, 22],
  ['Finn, impatient', 2.4, 12], ['Grace, tablet', 2, 18], ['Hugo, laptop', 1.5, 14], ['Ines, casual', 2.5, 20], ['Jun, streamer', 1, 11],
].map(([name, jitter, react], i) => ({ name, jitter, react, seed: 1000 + i * 77 }));
})();
