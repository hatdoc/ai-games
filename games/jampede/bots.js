// Jampede computer players: work out when each tile gets jammed, then walk the safest route to the most useful tile.
(() => {
  const J = globalThis.JP, { DX, DY, W, H, C, F, IT, idx, inB, CHARS } = J, N = W * H;
  // level 1 easy, 2 normal, 3 hard
  const LV = [null, { think: 0.42, slip: 0.3, aggr: 0.25, wig: 2.6, skill: 0.25 }, { think: 0.22, slip: 0.08, aggr: 0.55, wig: 3.7, skill: 0.6 }, { think: 0.1, slip: 0, aggr: 0.9, wig: 4.8, skill: 1 }];

  function danger(S, extra) { // seconds until jam lands on each tile
    if (!extra && S._dt === S.t) return S._d;
    const D = new Float32Array(N).fill(1e9), js = S.jars.filter((j) => !j.held).map((j) => ({ x: Math.round(j.fly ? j.fly.x : j.x), y: Math.round(j.fly ? j.fly.y : j.y), t: Math.max(0, j.t), r: j.r }));
    if (extra) js.push(extra);
    const at = new Map(js.map((j) => [idx(j.x, j.y), j])), todo = js.slice();
    while (todo.length) {
      todo.sort((a, b) => a.t - b.t); const j = todo.shift();
      J.rays(S, j.x, j.y, j.r, (x, y) => { const i = idx(x, y), k = S.cell[i]; if (j.t < D[i]) D[i] = j.t; const o = at.get(i); if (o && o !== j && o.t > j.t) o.t = j.t + 0.05; return k === C.CRATE || k === C.BARREL; });
    }
    for (let i = 0; i < N; i++) { if (S.hot[i] > 0) D[i] = 0; if (S.left < 62 && J.ring(i) <= S.flood && S.flood < J.FLOOD) D[i] = Math.min(D[i], S.left > 60 ? J.FLOODT + S.left - 60 : J.FLOODT - S.floodT); }
    if (S.map === 5) for (let i = 0; i < N; i++) if (S.floor[i] === F.VENT && !S.cell[i]) { const t = 6.5 - J.ventAt(S, i); if (t > 0 && t < 2.2) { D[i] = Math.min(D[i], t); for (let d = 1; d < 5; d++) { const x = i % W + DX[d], y = ((i / W) | 0) + DY[d]; if (inB(x, y)) D[idx(x, y)] = Math.min(D[idx(x, y)], t); } } }
    if (!extra) { S._dt = S.t; S._d = D; } return D;
  }
  function reach(S, p, D, from) {
    const dist = new Int16Array(N).fill(-1), prev = new Int16Array(N).fill(-1), q = [from], st = 1 / J.pace(S, p), foe = S.traps;
    dist[from] = 0;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % W, y = (i / W) | 0;
      for (let d = 1; d < 5; d++) {
        const X = x + DX[d], Y = y + DY[d]; if (!inB(X, Y)) continue; const k = idx(X, Y);
        if (dist[k] >= 0 || J.drowned(S, k) || J.solid(S, p, X, Y)) continue;
        const a = (dist[i] + 0.4) * st, b = (dist[i] + 1.7) * st; // when we would be on that tile
        if (b > D[k] - 0.1 && a < D[k] + 0.5) continue;
        if (foe.length && foe.some((t) => t.i === k && t.o !== p.i) && p.bot === 3) continue;
        dist[k] = dist[i] + 1; prev[k] = i; q.push(k);
      }
    }
    return { dist, prev, q };
  }
  function pathTo(R, to) { const out = []; for (let i = to; i >= 0 && R.dist[i] > 0; i = R.prev[i]) out.unshift(i); return out; }
  function canLeave(S, p, x, y) { // would there still be somewhere safe after putting a jar here?
    const D = danger(S, { x, y, t: J.FUSE, r: p.range }), R = reach(S, p, D, idx(x, y));
    return R.q.some((i) => D[i] > 1e8 && R.dist[i] > 0);
  }
  const wouldHit = (S, p, x, y) => { let n = 0; J.rays(S, x, y, p.range, (X, Y) => { for (const q of S.P) if (q.alive && q.team !== p.team && !q.trap && Math.round(q.x) === X && Math.round(q.y) === Y) n++; const k = S.cell[idx(X, Y)]; return k === C.CRATE || k === C.BARREL; }); return n; };

  function think(S, p) {
    const L = LV[p.bot], A = p.ai, me = J.pcell(p), x = me % W, y = (me / W) | 0, D = danger(S), R = reach(S, p, D, me), out = A.out, r = S.rnd;
    A.path = []; const jarsLeft = p.jars - J.outNow(S, p) > 0, id = CHARS[p.c].id;
    if (D[me] < 1e8) { // get out of the way
      let best = null, bs = 1e9; for (const i of R.q) if (D[i] > 1e8) { const v = R.dist[i] + r() * 0.5; if (v < bs) { bs = v; best = i; } }
      if (best !== null) { A.path = pathTo(R, best); return; }
      if (D[me] < 0.6 && r() < L.skill) { if (p.held.includes(IT.lid)) out.item = 1; else if (['nub', 'marrow', 'pogo'].includes(id)) out.skill = 1; }
      let late = me; for (const i of R.q) if (D[i] > D[late]) late = i; A.path = pathTo(R, late); return;
    }
    if (jarsLeft && r() < L.aggr && !J.jarAt(S, x, y) && wouldHit(S, p, x, y) && canLeave(S, p, x, y)) { out.jar = 1; A.t = 0; return; }
    if (jarsLeft && r() < L.aggr && !J.jarAt(S, x, y)) { // hem a rival in: does a jar here leave them (almost) nowhere to go?
      const q = S.P.find((q) => q.alive && q.team !== p.team && !q.trap && !(q.hide > 0) && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < 5.5);
      if (q) { const E = danger(S, { x, y, t: J.FUSE, r: p.range }), from = J.pcell(q), Q = reach(S, q, E, from), was = reach(S, q, D, from); let a = 0, b = 0; for (const i of Q.q) if (E[i] > 1e8) a++; for (const i of was.q) if (D[i] > 1e8) b++;
        if ((a < 4 || a < b * 0.55 || r() < 0.12 * L.aggr) && canLeave(S, p, x, y)) { out.jar = 1; A.t = 0; return; } }
    }
    if (r() < L.skill * 0.12 && useful(S, p, id, x, y)) { out.skill = 1; return; }
    if (p.held.length && r() < 0.04 * p.bot) { const h = p.held.find((t) => t !== IT.fork); if (h === IT.butter || h === IT.snap || h === IT.cork && S.jars.some((j) => j.o === p.i && lined(p, j) && wouldHit(S, { team: p.team, range: j.r }, Math.round(j.x), Math.round(j.y)))) { out.item = 1; return; } }
    const strong = p.jars + p.range > 6, hunt = strong || S.t > 80 ? 1.9 : 0.7;
    let best = null, bs = -1e9;
    for (const i of R.q) {
      if (D[i] < 1e8) continue; const X = i % W, Y = (i / W) | 0; let v = -R.dist[i] * 1.1 + r() * 2, why = 0;
      if (S.items[i]) v += S.items[i] === IT.pickle ? -30 : 26;
      if (jarsLeft) { let n = 0; for (let d = 1; d < 5; d++) for (let k = 1; k <= Math.min(3, p.range); k++) { const a = X + DX[d] * k, b = Y + DY[d] * k; if (!inB(a, b)) break; const c = S.cell[idx(a, b)]; if (c === C.CRATE || c === C.BARREL) { n++; break; } if (c === C.WALL) break; } if (n) { v += 5 + n * 5; why = 1; } }
      for (const q of S.P) if (q.alive && q !== p) { const dd = Math.abs(q.x - X) + Math.abs(q.y - Y); if (q.trap > 0) { if (dd < 1.1 && R.dist[i] / J.pace(S, p) < q.trap) v += q.team === p.team ? 60 : 45; } else if (q.team !== p.team && !(q.hide > 0)) { v += Math.max(0, 14 - dd) * hunt * L.aggr; if (jarsLeft && dd > 0.5 && dd < 2.5) why = why || 2; } }
      if (S.left < 66) v -= Math.max(0, S.flood + 3 - J.ring(i)) * 5;
      if (v > bs) { bs = v; best = i; A.why = why; }
    }
    if (best === null) return;
    if (best === me) { if (A.why && jarsLeft && !J.jarAt(S, x, y) && (canLeave(S, p, x, y) || r() < L.slip * 0.15)) { out.jar = 1; A.t = 0; } else { const o = R.q.filter((i) => D[i] > 1e8 && R.dist[i] === 1); if (o.length && r() < 0.3) A.path = [o[(r() * o.length) | 0]]; } return; }
    A.path = pathTo(R, best);
  }
  const lined = (p, j) => p.d === 1 && Math.abs(p.x - j.x) < 0.3 && j.y < p.y || p.d === 3 && Math.abs(p.x - j.x) < 0.3 && j.y > p.y || p.d === 2 && Math.abs(p.y - j.y) < 0.3 && j.x > p.x || p.d === 4 && Math.abs(p.y - j.y) < 0.3 && j.x < p.x;
  function useful(S, p, id, x, y) {
    if (p.cd > 0) return false; const near = S.P.some((q) => q.alive && q.team !== p.team && !q.trap && Math.hypot(q.x - p.x, q.y - p.y) < (id === 'bramble' ? 1.6 : 4));
    if (id === 'bramble') return near || [1, 2, 3, 4].filter((d) => inB(x + DX[d], y + DY[d]) && S.cell[idx(x + DX[d], y + DY[d])] === C.CRATE).length > 1;
    if (id === 'tilly') { let n = 0; for (let i = 0; i < N; i++) if (S.items[i] && Math.hypot(i % W - p.x, ((i / W) | 0) - p.y) < 5) n++; return n > 1; }
    if (id === 'soot') return near; if (id === 'fennel') return S.P.some((q) => q.alive && q.team !== p.team && !q.trap && lined(p, q) && Math.hypot(q.x - p.x, q.y - p.y) < 3.5);
    return false; // the rest are kept for escapes (gilda is too risky for a bot to line up)
  }

  function bots(S) { // call once per tick, before step()
    for (const p of S.P) if (p.bot && p.alive) {
      const L = LV[p.bot], A = p.ai || (p.ai = { out: {}, t: S.rnd() * 0.3, path: [], why: 0, w: 0 }), out = A.out; out.d = 0; out.jar = out.item = out.skill = 0;
      if (p.trap > 0) { A.w -= J.DT; if (p.trap < J.TRAP - 0.7 - S.rnd() && p.held.includes(IT.fork)) out.item = 1; if (A.w <= 0) { A.w = 1 / L.wig; out.d = 1 + ((S.t * 20 | 0) % 4); if (out.d === p.lastIn) out.d = out.d % 4 + 1; } A.path = []; continue; }
      if (p.hop || p.stun > 0) continue;
      A.t -= J.DT; const me = J.pcell(p), D = danger(S);
      while (A.path.length && A.path[0] === me && Math.abs(p.x - me % W) < 0.12 && Math.abs(p.y - ((me / W) | 0)) < 0.12) A.path.shift();
      if (A.t <= 0 || D[me] < 1e8 && !A.path.length) { A.t = L.think * (0.7 + S.rnd() * 0.6); think(S, p); }
      const n = A.path[0]; if (n === undefined) continue;
      const nx = n % W, ny = (n / W) | 0;
      if (n !== me && (J.solid(S, p, nx, ny) || D[n] < 0.35 && D[me] > D[n] + 0.4 || S.hot[n] > 0)) { A.t = Math.min(A.t, 0.05); continue; } // wait it out
      const dx = nx - p.x, dy = ny - p.y; let d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 4) : (dy > 0 ? 3 : 1);
      if (p.curse > 0) d = ((d + 1) % 4) + 1; out.d = d;
    }
  }
  J.bots = bots; J.danger = danger;
})();
