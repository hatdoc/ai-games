// Physics for Oh, He's Slipped: a round tortoise, a walking cane and nothing else. No DOM here, so Node can run it.
// Units: 10 px = 1 cm, y points down, the lawn is y = 0. Fixed 120 Hz ticks, 8 substeps each, fully deterministic.
(() => {
  const O = globalThis.OHS = globalThis.OHS || {};
  const R = 26, RT = 8, G = 1100, K = 420, C = 26, MT = 0.12, FMAX = 3100, REACH = 150, NEAR = 34, SUB = 8, DT = 1 / 120 / SUB;
  Object.assign(O, { R, RT, REACH });

  const BAND = 200, hypot = (a, b) => Math.sqrt(a * a + b * b); // Math.hypot rounds differently from browser to browser; this does not
  O.index = (L) => { // solids by height band, so a tick only looks at what is near
    L.bands = {};
    for (const s of L.solids) {
      s.x0 = Math.min(...s.p.map((q) => q[0])); s.x1 = Math.max(...s.p.map((q) => q[0])); s.y0 = Math.min(...s.p.map((q) => q[1])); s.y1 = Math.max(...s.p.map((q) => q[1]));
      for (let b = Math.floor((s.y0 - 40) / BAND); b <= Math.floor((s.y1 + 40) / BAND); b++) (L.bands[b] = L.bands[b] || []).push(s);
    }
    return L;
  };

  const blocked = (L, x, y) => (L.bands[Math.floor(y / BAND)] || []).some(({ p }) => {
    let inside = false, near = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [x1, y1] = p[j], [x2, y2] = p[i], ex = x2 - x1, ey = y2 - y1, u = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey)));
      if ((y1 > y) !== (y2 > y) && x < (ex * (y - y1)) / ey + x1) inside = !inside; if (hypot(x - x1 - ex * u, y - y1 - ey * u) < R - 12) near = true;
    }
    return inside || near;
  });
  O.create = (L, at) => {
    let [x, h] = at || L.start; while (blocked(L, x, -h - R)) h += 5; // a save from before something was built there
    return { L, x, y: -h - R, vx: 0, vy: 0, hx: x + 60, hy: -h - R - 40, hvx: 0, hvy: 0, ax: 60, ay: -40, t: 0, ground: 0, grip: 0, thud: 0, tick: 0, boing: 0, win: false, cat: 0, flung: 0, lift: null, snag: 0 };
  };

  // push a circle out of every solid it touches and take away the speed going in; returns the strongest contact
  const hit = { on: 0, v: 0, e: 0, k: '' };
  function collide(S, tip) {
    const rad = tip ? RT : R; let x = tip ? S.hx : S.x, y = tip ? S.hy : S.y, vx = tip ? S.hvx : S.vx, vy = tip ? S.hvy : S.vy;
    hit.on = hit.v = hit.e = 0;
    const list = S.L.bands[Math.floor(y / BAND)]; if (!list) return hit;
    for (const s of list) {
      if (x < s.x0 - rad || x > s.x1 + rad || y < s.y0 - rad || y > s.y1 + rad) continue;
      let best = 1e9, bx = 0, by = 0, inside = false; const p = s.p;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [x1, y1] = p[j], [x2, y2] = p[i], ex = x2 - x1, ey = y2 - y1;
        if ((y1 > y) !== (y2 > y) && x < (ex * (y - y1)) / ey + x1) inside = !inside;
        const u = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey))), qx = x1 + ex * u, qy = y1 + ey * u, d = (x - qx) ** 2 + (y - qy) ** 2;
        if (d < best) { best = d; bx = qx; by = qy; }
      }
      const d = Math.sqrt(best); if (!inside && d >= rad) continue;
      let nx = (x - bx) / (d || 1), ny = (y - by) / (d || 1); if (!d) ny = -1; if (inside) { nx = -nx; ny = -ny; }
      const push = inside ? rad + d : rad - d; x += nx * push; y += ny * push;
      const vn = vx * nx + vy * ny;
      if (vn < 0) {
        const e = tip ? 0 : (s.e || 0.08) * (vn < -140 ? 1 : 0), j = -vn * (1 + e), tx = -ny, ty = nx, vt = vx * tx + vy * ty, mu = (tip ? 1.35 : 0.5) * (s.mu ?? 1), jt = Math.max(-mu * j, Math.min(mu * j, -vt));
        vx += nx * j + tx * jt; vy += ny * j + ty * jt;
        if (-vn > hit.v) { hit.v = -vn; hit.e = e; hit.k = s.k; }
      }
      hit.on = ny < -0.35 ? 2 : Math.max(hit.on, 1);
    }
    if (tip) { S.hx = x; S.hy = y; S.hvx = vx; S.hvy = vy; } else { S.x = x; S.y = y; S.vx = vx; S.vy = vy; }
    return hit;
  }

  // one 120 Hz tick; (tx, ty) is where the player wants the cane's end, measured from the tortoise
  O.step = (S, tx, ty) => {
    let d = hypot(tx, ty) || 1; const w = Math.max(NEAR, Math.min(REACH, d)) / d; tx *= w; ty *= w;
    if (S.lift) { // a balloon has him: up the clear strip beside the house, then across to a hold, whatever he does with the cane
      const [gx, gh] = S.lift, h = -S.y - R, low = gh + 60 - h, off = low > 20 ? 120 - S.x : gx - S.x; S.vx = h > 90 ? Math.max(-260, Math.min(260, off * 4)) : 0; S.vy = -Math.max(-120, Math.min(S.x > 200 && low > 20 ? 150 : 620, low * 4)) - G / 240;
      if (low < 20 && Math.abs(off) < 8) { S.lift = null; S.vx = S.vy = 0; }
    }
    S.t++; S.thud = S.tick = S.boing = 0; S.ground = S.grip = 0;
    for (let i = 0; i < SUB; i++) {
      let mx = tx - S.ax, my = ty - S.ay; d = hypot(mx, my); const lim = 2600 * DT; if (d > lim) { mx *= lim / d; my *= lim / d; } S.ax += mx; S.ay += my;
      let fx = K * (S.x + S.ax - S.hx) + C * (S.vx + mx / DT - S.hvx), fy = K * (S.y + S.ay - S.hy) + C * (S.vy + my / DT - S.hvy); const f = hypot(fx, fy); if (f > FMAX) { fx *= FMAX / f; fy *= FMAX / f; }
      S.hvx += (fx / MT) * DT; S.hvy += (fy / MT) * DT; S.vx -= fx * DT; S.vy += (G - fy) * DT;
      const v = hypot(S.vx, S.vy); if (v > 1700) { S.vx *= 1700 / v; S.vy *= 1700 / v; }
      S.hx += S.hvx * DT; S.hy += S.hvy * DT; S.x += S.vx * DT; S.y += S.vy * DT;
      let c = collide(S, true); if (c.on) S.grip = 1; if (c.v > S.tick) S.tick = c.v;
      c = collide(S, false); if (c.on === 2) S.ground = 1; if (c.v > S.thud) { S.thud = c.v; S.hitK = c.k; if (c.e > 0.3) S.boing = c.v; }
    }
    // the cane is caught and he is going nowhere, standing or jiggling under a ledge with it stretched too long: after half a second it slips free
    const pace = hypot(S.vx, S.vy); if ((pace < 300 && hypot(S.x - S.hx, S.y - S.hy) > REACH + 50) || (pace < 60 && S.ground && hypot(S.x + S.ax - S.hx, S.y + S.ay - S.hy) > 45)) { if (++S.snag > 60) { S.snag = 0; S.hx = S.x; S.hy = S.y; S.hvx = S.vx; S.hvy = S.vy; } } else S.snag = Math.max(0, S.snag - 2);
    // stand on the cat for five seconds and it wakes up
    const b = S.L.cat; S.flung = 0; if (S.cat < 0) S.cat++; else if (S.ground && S.x > b[0] && S.x < b[1] && -S.y - R > b[2] && -S.y - R < b[3]) { if (++S.cat > 600) { S.cat = -400; S.flung = 1; S.vx = -430; S.vy = -1100; } } else S.cat = Math.max(0, S.cat - 4);
    const f = S.L.finish; if (!S.win && S.ground && S.x > f[0] && S.x < f[1] && Math.abs(-S.y - R - f[2]) < 12) S.win = true;
  };
  O.height = (S) => Math.max(0, (-S.y - R) / 10); // cm
})();
