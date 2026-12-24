// Sorry, Gerald: the whole game world as a deterministic 60 Hz simulation. No DOM, so scripts/check-sorry-gerald.mjs can
// search every stage for a winning route. Traps react only to the player's position and the clock, never to chance.
(() => {
  const T = 32, ROWS = 14, PW = 20, PH = 26, F = 7; // F numbers per entity: x y vx vy st(-1 idle, else ticks since trigger) f(1 used/revealed, 2 gone) travelled
  const RUN = 3.45, JUMP = 10.9, GRAV = 0.55;
  // grid: 0 air 1 ground 2 brick 3 spikes up 4 spikes down 5 belt left 6 belt right 7 ice
  const solidTile = (t) => t === 1 || t === 2 || t >= 5;

  function create(L, cp = -1, known = null) {
    const n = L.ents.length, e = new Float64Array(n * F);
    for (let i = 0; i < n; i++) { const d = L.ents[i]; e[i * F] = d.x; e[i * F + 1] = d.y; e[i * F + 4] = -1; }
    const c = cp >= 0 ? L.ents[cp] : null;
    // a door that already ran past this nest stays where it stopped, instead of running up again from behind
    if (c) L.ents.forEach((d, i) => { if (d.legs && c.x > d.tr.z[0]) { const k = i * F; e[k] = d.x + d.dist; e[k + 4] = 1; e[k + 6] = d.dist; } });
    return { L, e, t: 0, cp, known, ev: [], dead: 0, win: 0, x: c ? c.x + 6 : L.sx * T + 6, y: c ? c.y + c.h - PH : (12 - L.sh) * T - PH + T, vx: 0, vy: 0, g: 0, buf: 0, held: 0, ride: -1, face: 1, still: 0, rode: -1 };
  }
  const clone = (S) => ({ ...S, e: S.e.slice(), ev: null });
  const tile = (L, c, r) => (c < 0 || c >= L.w ? 2 : r < 0 || r >= ROWS ? 0 : L.grid[r * L.w + c]);

  const naive = (S, i) => S.known && !S.known.has(i); // a simulated player's picture of the world: traps it has not met yet look innocent
  function isSolid(S, i) {
    const d = S.L.ents[i], f = S.e[i * F + 5];
    if (f === 2) return false;
    if (d.hid) return f === 1;
    if (d.ghost) return !!naive(S, i);
    return d.solid && !(d.hide && S.e[i * F + 4] < (d.delay || 0));
  }
  // first solid thing overlapping the box: returns [x,y,w,h,entity or -1, tile] or null
  const R = [0, 0, 0, 0, -1, 0];
  function block(S, x, y, w, h, skip = -1) {
    const L = S.L, e = S.e;
    for (let r = Math.floor(y / T), r1 = Math.ceil((y + h) / T); r < r1; r++) for (let c = Math.floor(x / T), c1 = Math.ceil((x + w) / T); c < c1; c++) {
      const t = tile(L, c, r);
      if (solidTile(t)) { R[0] = c * T; R[1] = r * T; R[2] = T; R[3] = T; R[4] = -1; R[5] = t; return R; }
    }
    for (const i of L.solids) {
      if (i === skip) continue;
      const k = i * F, d = L.ents[i];
      if (x < e[k] + d.w && x + w > e[k] && y < e[k + 1] + d.h && y + h > e[k + 1] && isSolid(S, i)) { R[0] = e[k]; R[1] = e[k + 1]; R[2] = d.w; R[3] = d.h; R[4] = i; R[5] = 0; return R; }
    }
    return null;
  }

  const emit = (S, type, x, y, i) => { if (S.ev) S.ev.push({ type, x, y, i }); };
  function kill(S, why, i = -1) { if (S.dead || S.win) return; S.dead = why || 'pit'; S.by = i; emit(S, 'die', S.x + PW / 2, S.y + PH / 2, i); }
  function fire(S, i) {
    const k = i * F, d = S.L.ents[i];
    if (S.e[k + 4] >= 0 || S.e[k + 5] === 2 || naive(S, i)) return;
    S.e[k + 4] = 0;
    if (!d.quiet) emit(S, 'trap', S.e[k] + d.w / 2, S.e[k + 1] + d.h / 2, i);
  }

  function step(S, inp) {
    if (S.dead || S.win) return;
    const L = S.L, e = S.e, E = L.ents; S.t++;
    const cx = S.x + PW / 2, cy = S.y + PH / 2;
    let rev = 0, wind = 0, grav = GRAV * (L.grav || 1);

    // --- triggers and entities
    for (let i = 0; i < E.length; i++) {
      const d = E[i], k = i * F;
      if (e[k + 5] === 2) continue;
      if (d.zone) { if ((!naive(S, i)) && cx > d.x && cx < d.x + d.w && cy > d.y && cy < d.y + d.h) { if (d.rev) rev = 1; if (d.wind) wind += d.wind; if (d.up) grav -= d.up; } continue; }
      const tr = d.tr;
      if (tr && e[k + 4] < 0) {
        let go = false;
        if (tr.z) go = cx > tr.z[0] && cx < tr.z[1] && cy > tr.z[2] && cy < tr.z[3] && (!tr.air || !S.g) && (!tr.gnd || S.g) && (!tr.left || S.vx < -0.5) && (!tr.still || S.still > tr.still);
        else if (tr.on) go = S.ride === i;
        else if (tr.by !== undefined) go = e[tr.by * F + 4] >= 0;
        else if (tr.at) go = S.t >= tr.at;
        if (go) fire(S, i);
      }
      if (e[k + 4] >= 0) e[k + 4]++;
      const live = !tr || e[k + 4] > (d.delay || 0);
      let dx = 0, dy = 0;
      if (d.walk) {
        if (d.hide && !live) continue;
        if (!tr && Math.abs(e[k] - S.x) > 560) continue; // sleeps until Gerald is near
        if (!e[k + 2]) e[k + 2] = d.walk;
        e[k + 3] = Math.min(10, e[k + 3] + GRAV * (L.grav || 1));
        if (block(S, e[k] + e[k + 2] + 3, e[k + 1] + 4, d.w - 6, d.h - 8, i)) e[k + 2] = -e[k + 2]; else e[k] += e[k + 2];
        const b = block(S, e[k] + 3, e[k + 1] + e[k + 3], d.w - 6, d.h, i);
        if (b) { if (e[k + 3] > 0) { e[k + 1] = b[1] - d.h; e[k + 3] = d.hop && S.vy < -5 ? -9.5 : 0; } else { e[k + 1] = b[1] + b[3]; e[k + 3] = 0; } } else e[k + 1] += e[k + 3];
        if (e[k + 1] > ROWS * T + 60) e[k + 5] = 2;
      } else if (d.osc) {
        const a = Math.sin((S.t / d.osc[2] + (d.osc[3] || 0)) * Math.PI * 2), nx = d.x + d.osc[0] * T * a, ny = d.y + d.osc[1] * T * a;
        dx = nx - e[k]; dy = ny - e[k + 1];
      } else if (live && tr && (d.vx || d.vy || d.ax || d.ay) && !(d.dist && e[k + 6] >= d.dist)) {
        if (e[k + 4] === (d.delay || 0) + 1) { e[k + 2] = d.vx || 0; e[k + 3] = d.vy || 0; emit(S, 'go', e[k] + d.w / 2, e[k + 1] + d.h / 2, i); }
        e[k + 2] += d.ax || 0; e[k + 3] = Math.min(e[k + 3] + (d.ay || 0), 14);
        dx = e[k + 2]; dy = e[k + 3];
        if (d.dist) { const m = Math.hypot(dx, dy), left = d.dist - e[k + 6]; if (m >= left) { dx *= left / m; dy *= left / m; e[k + 6] = d.dist; emit(S, 'land', e[k] + d.w / 2, e[k + 1] + d.h, i); } else e[k + 6] += m; }
        else if (e[k + 1] > ROWS * T + 200 || e[k + 1] < -700 || e[k] < -500 || e[k] > L.w * T + 500) { e[k + 5] = 2; if (S.ride === i) S.ride = -1; continue; }
      }
      if (dx || dy) {
        e[k] += dx; e[k + 1] += dy;
        if (isSolid(S, i)) {
          if (S.ride === i) { S.y += dy; if (!block(S, S.x + dx, S.y, PW, PH - 1, i)) S.x += dx; if (dy < 0 && block(S, S.x, S.y, PW, PH - 1, i)) kill(S, d.die || 'crush', i); }
          else if (S.x < e[k] + d.w && S.x + PW > e[k] && S.y < e[k + 1] + d.h && S.y + PH > e[k + 1]) {
            if (d.kill) kill(S, d.die, i);
            else {
              if (dy > 0 && S.y + PH / 2 > e[k + 1] + d.h / 2) { S.y = e[k + 1] + d.h; if (S.vy < dy) S.vy = dy; }
              else if (dy < 0 && S.y + PH / 2 < e[k + 1] + d.h / 2) { S.y = e[k + 1] - PH; S.vy = Math.min(S.vy, 0); }
              else if (dx) S.x = dx > 0 ? e[k] + d.w : e[k] - PW;
              if (block(S, S.x + 2, S.y + 2, PW - 4, PH - 4, i)) kill(S, d.die || 'crush', i);
            }
          }
        }
      }
    }
    if (S.dead) return;

    // --- Gerald
    let dir = (inp & 2 ? 1 : 0) - (inp & 1 ? 1 : 0); if (rev) dir = -dir;
    const jump = inp & 4, under = S.g ? S.under : 0, ice = under === 7;
    if (dir) { S.face = dir; S.still = 0; } else S.still++;
    if (dir) { const a = S.g ? (ice ? 0.09 : 0.5) : 0.34; S.vx = Math.max(-RUN, Math.min(RUN, S.vx + dir * a * (S.vx * dir < 0 && !ice ? 1.7 : 1))); }
    else { const a = S.g ? (ice ? 0.03 : 0.5) : 0.16; S.vx = Math.abs(S.vx) <= a ? 0 : S.vx - Math.sign(S.vx) * a; }
    if (jump && !S.held) S.buf = 7; else if (S.buf) S.buf--;
    if (S.g) S.co = 6; else if (S.co) S.co--;
    if (S.buf && S.co) { S.vy = -JUMP; S.buf = S.co = S.g = 0; S.ride = -1; S.cut = 1; S.still = 0; emit(S, 'jump', cx, S.y + PH, -1); }
    if (!jump && S.cut && S.vy < -4) S.vy = -4; if (S.vy >= 0) S.cut = 0;
    S.held = jump ? 1 : 0;
    S.vy = Math.min(11, S.vy + grav);

    let mx = S.vx + wind + (under === 5 ? -2 : under === 6 ? 2 : 0), b;
    S.x += mx;
    for (let n = 0; n < 3 && (b = block(S, S.x, S.y, PW, PH)); n++) { if (S.x + PW / 2 < b[0] + b[2] / 2) S.x = b[0] - PW; else S.x = b[0] + b[2]; if (S.vx * mx > 0) S.vx = 0; }
    const oy = S.y; S.y += S.vy; S.g = 0; S.ride = -1;
    if (S.vy < 0) for (const i of L.hids) { // secret blocks: only solid once a head finds them from below
      const d = E[i], k = i * F;
      if (!e[k + 5] && !naive(S, i) && S.x + PW > e[k] + 3 && S.x < e[k] + d.w - 3 && S.y < e[k + 1] + d.h && oy >= e[k + 1] + d.h - 4) { e[k + 5] = 1; emit(S, 'reveal', e[k] + d.w / 2, e[k + 1] + d.h / 2, i); }
    }
    for (let n = 0; n < 3 && (b = block(S, S.x, S.y, PW, PH)); n++) {
      if (S.vy >= 0 && oy + PH <= b[1] + 12) {
        if (S.vy > 5) emit(S, 'thud', S.x + PW / 2, b[1], b[4]);
        S.y = b[1] - PH; S.g = 1; S.ride = b[4]; S.under = b[5]; S.vy = 0;
        const d = b[4] >= 0 && E[b[4]];
        if (d && d.pad && !naive(S, b[4])) { S.vy = -d.pad; S.g = 0; S.co = 0; S.cut = 0; S.ride = -1; emit(S, 'pad', S.x + PW / 2, b[1], b[4]); break; }
      } else { // head bump, or squeezed out downwards
        const i = b[4]; S.y = b[1] + b[3]; if (S.vy < 0) { S.vy = 0.5; emit(S, 'bonk', S.x + PW / 2, S.y, i); if (i >= 0 && E[i].gift && !e[i * F + 5]) { e[i * F + 5] = 1; fire(S, i); if (E[i].boom) return kill(S, E[i].die, i); } }
      }
    }
    if (block(S, S.x + 3, S.y + 3, PW - 6, PH - 6)) return kill(S, 'crush');

    // --- things that touch him
    for (let r = Math.floor(S.y / T); r <= Math.floor((S.y + PH) / T); r++) for (let c = Math.floor((S.x + 1) / T); c <= Math.floor((S.x + PW - 1) / T); c++) {
      const t = tile(L, c, r);
      if ((t === 3 && S.y + PH > r * T + 12 || t === 4 && S.y < r * T + 20) && S.x + PW > c * T + 6 && S.x < c * T + 26) return kill(S, 'spike');
    }
    for (const i of L.touch) {
      const d = E[i], k = i * F, m = d.in || 0;
      if (e[k + 5] === 2 || (d.hide && e[k + 4] <= (d.delay || 0))) continue;
      if (!(S.x < e[k] + d.w - m && S.x + PW > e[k] + m && S.y < e[k + 1] + d.h - m && S.y + PH > e[k + 1] + m)) continue;
      if (d.walk) {
        if (d.soft && S.vy > 0.6 && S.y + PH < e[k + 1] + 18) { e[k + 5] = 2; S.vy = jump ? -10 : -7; S.cut = 0; emit(S, 'stomp', e[k] + d.w / 2, e[k + 1] + d.h / 2, i); }
        else return kill(S, d.die, i);
      } else if (d.goal) { if (Math.abs(S.x + PW / 2 - e[k] - d.w / 2) < 12 && !(d.tr && d.dist && e[k + 4] >= 0 && e[k + 6] < d.dist)) { S.win = 1; emit(S, 'win', e[k] + d.w / 2, e[k + 1] + d.h / 2, i); return; } }
      else if (d.cp) { if (S.cp !== i) { S.cp = i; emit(S, 'cp', e[k] + d.w / 2, e[k + 1], i); } }
      else if (d.kill) { if (!naive(S, i) || d.obvious) return kill(S, d.die, i); if (d.look === 'door') S.hope = 1; }
      else if (d.ghost) { S.rode = i; if (!e[k + 5]) { e[k + 5] = 1; emit(S, 'reveal', S.x, S.y + PH, i); } }
      else if (d.poke) { if (e[k + 4] < 0) { fire(S, i); if (naive(S, i)) S.hope = 1; } }
    }
    if (S.g) S.rode = S.ride;
    if (S.y > ROWS * T + 30) { const i = S.rode, d = i >= 0 && E[i]; if (d && (d.ghost || d.tr && e[i * F + 4] >= 0)) kill(S, d.die || 'floor', i); else kill(S, 'pit'); } // blame the floor that let him down
  }
  globalThis.SG = { T, ROWS, PW, PH, F, create, clone, step, block, isSolid, tile };
})();
