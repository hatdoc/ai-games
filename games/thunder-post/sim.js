// Thunder Post rules: no drawing, no DOM. TP.step(S, input) moves the world on by 1/60 s; things worth seeing or hearing go to S.fx.
(() => {
  const { W, H, PILOTS, STAGES } = TP, DT = 1 / 60, TAU = Math.PI * 2, { sin, cos, atan2, hypot, PI } = Math;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  TP.DIFF = [{ name: 'EASY', bul: .72, rate: .7, hp: .8, mul: .5 }, { name: 'NORMAL', bul: 1, rate: 1, hp: 1, mul: 1 }, { name: 'HARD', bul: 1.2, rate: 1.3, hp: 1.12, mul: 1.5 }];
  // hp, half-width for hits, score, seconds between shots, flies, drops a stamp
  const EN = TP.EN = {
    ticket: { hp: 2, r: 15, pts: 200, cd: 2.6, air: 1 }, kite: { hp: 3, r: 17, pts: 300, cd: 1.5, air: 1 }, gyro: { hp: 13, r: 19, pts: 800, cd: 1.9, air: 1, stamp: 1 },
    mine: { hp: 5, r: 14, pts: 300, cd: 0, air: 1 }, bomber: { hp: 105, r: 42, pts: 4000, cd: 1.35, air: 1, stamp: 4, big: 1 }, moth: { hp: 85, r: 38, pts: 4000, cd: 1.5, air: 1, stamp: 4, big: 1 },
    tank: { hp: 9, r: 19, pts: 500, cd: 2.1, head: 1, stamp: 1 }, tbase: { hp: 16, r: 21, pts: 700, cd: 2.3, head: 1, stamp: 1 }, boat: { hp: 20, r: 22, pts: 900, cd: 2.2, head: 1, stamp: 1 },
    walker: { hp: 420, r: 52, pts: 15000, cd: .9, air: 1, stamp: 8, big: 1 }, sack: { hp: 46, r: 24, pts: 3000, cd: 0, air: 1 },
  };

  TP.create = (o = {}) => {
    const S = { pilot: PILOTS.findIndex((p) => p.id === (o.pilot || 'pip')), diff: o.diff ?? 1, loop: 0, idx: 0, t: 0, st: 0, phase: 'intro', score: 0, stamps: 0, mints: 0, chain: 0, best: 0, lives: 2, bombs: 2, kills: 0, graze: 0, extend: 0,
      shots: [], bul: [], en: [], items: [], fx: [], beams: [], boss: null, bomb: null, strike: null, over: false, won: false, scroll: 0, shake: 0, wave: 0, hitstop: 0, credits: o.credits ?? 3, bot: !!o.bot };
    // like an arcade board, the first three stages come in a random order
    const f = [0, 1, 2]; for (let i = 2; i; i--) { const j = Math.random() * (i + 1) | 0; [f[i], f[j]] = [f[j], f[i]]; } S.order = o.order || [...f, 3, 4, 5];
    S.p = { x: W / 2, y: H + 40, pow: 1, bar: 1, inv: 3, dead: 0, bank: 0, cd: 0, stun: 0, n: 0 }; begin(S); return S;
  };
  const P = (S) => PILOTS[S.pilot], stage = TP.stage = (S) => STAGES[S.order[S.idx]];
  const lvl = (S) => S.idx + S.loop * 4, D = (S) => TP.DIFF[S.diff];
  const bs = (S) => D(S).bul * (.92 + lvl(S) * .055);   // bullet speed
  function begin(S) {
    S.st = 0; S.wave = 0; S.q = []; S.phase = 'intro'; S.boss = null; S.talked = false; S.p.y = H + 40; S.p.inv = 3; S.pack = 0;
    for (const [t, type, mv, n, gap, x0, x1] of stage(S).waves) for (let i = 0; i < n; i++) S.q.push({ t: t + i * gap, type, mv, i, n, x: x1 === undefined ? x0 : x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0) });
    S.q.sort((a, b) => a.t - b.t); S.fx.push({ k: 'stage' });
  }
  const add = (S, n) => { const v = Math.round(n * D(S).mul); S.score += v; const need = [300000, 1000000][S.extend]; if (need && S.score >= need) { S.extend++; S.lives++; S.fx.push({ k: 'extend' }); } return v; };
  const boom = (S, x, y, r, big) => S.fx.push({ k: 'boom', x, y, r, big });

  // ---- enemy bullets. kind: 0 orange pellet, 1 blue needle, 2 big rose, 3 small gold
  const BR = [4, 3.4, 8, 3.2];
  function shoot(S, x, y, a, v, kind = 0, o) { if (S.bul.length > 700 || S.bomb) return; v *= bs(S); S.bul.push({ x, y, a, v, vx: cos(a) * v, vy: sin(a) * v, k: kind, r: BR[kind], t: 0, ...o }); }
  const aim = (S, x, y) => atan2(S.p.y - y, S.p.x - x);
  const ring = (S, x, y, n, v, k = 0, off = 0, o) => { n = Math.round(n * (.75 + .25 * D(S).rate)); for (let i = 0; i < n; i++) shoot(S, x, y, off + i / n * TAU, v, k, o); };
  const fan = (S, x, y, n, sp, v, k = 0, a = aim(S, x, y), o) => { for (let i = 0; i < n; i++) shoot(S, x, y, a + (n > 1 ? (i / (n - 1) - .5) * sp : 0), v, k, o); };

  // ---- player
  function fire(S) {
    const p = S.p, id = P(S).id, w = p.pow; p.n++; const s = (dx, dy, vx, vy, d, k, o) => S.shots.push({ x: p.x + dx, y: p.y + dy, vx, vy, d, k, r: 6, t: 0, ...o });
    if (id === 'pip') { p.cd = .085; const n = [2, 3, 4, 5][w - 1]; for (let i = 0; i < n; i++) { const a = i - (n - 1) / 2; s(a * 9, -20, a * 38, -760, 1.14, 'bolt'); } }
    if (id === 'juno') { p.cd = .08; for (const d of w > 2 ? [-9, 0, 9] : [-6, 6]) s(d, -24, 0, -800, .95, 'needle'); if (p.n % [7, 6, 5, 4][w - 1] === 0) for (const d of w > 1 ? [-1, 1] : [p.n % 2 ? 1 : -1]) s(d * 20, 0, d * 170, -220, 2.1, 'crane', { home: 1, r: 9 }); }
    if (id === 'bruno') { p.cd = .15; for (const d of [[0], [-11, 11], [-18, 0, 18], [-27, -9, 9, 27]][w - 1]) s(d, -26, d * .6, -560, [4.4, 2.9, 2.35, 2.2][w - 1], 'dump', { r: 9 }); }
    if (id === 'mittens') { p.cd = .06; for (const d of [[-7, 7], [-9, 0, 9], [-13, -5, 5, 13], [-17, -9, 0, 9, 17]][w - 1]) s(d, -22 + Math.abs(d), 0, -980, .74, 'claw'); }
    if (id === 'rosa') { p.cd = .16; for (const d of [[0], [-12, 12], [-20, 0, 20], [-30, -10, 10, 30]][w - 1]) s(d, -20, d * 1.5, -430, [3.6, 2.5, 2.1, 1.95][w - 1], 'rocket', { r: 8, blast: 30 }); }
    if (id === 'edna') { p.cd = .1; const n = [3, 4, 5, 6][w - 1]; for (let i = 0; i < n; i++) { const a = i - (n - 1) / 2; s(a * 9, -26, a * 52 + rnd(-16, 16), -600 + rnd(-50, 50), 1.38, 'bubble', { r: 9, wob: rnd(0, TAU) }); } }
    if (id === 'waddle') { p.cd = .08; for (const d of [[-5, 5], [-7, 7], [-10, 0, 10], [-15, -5, 5, 15]][w - 1]) s(d, -26, 0, -860, [1.08, 1.14, .98, .92][w - 1], 'icicle'); if (p.n % [8, 7, 6, 5][w - 1] === 0) for (const d of [-1, 1]) s(d * 22, -6, d * 95, -640, 2.4, 'fish', { back: d, r: 11, pierce: 1, life: 1.9 }); }
    if (id === 'wisp') { p.cd = .07; const n = [2, 2, 4, 4][w - 1]; for (let i = 0; i < n; i++) s(0, -28, 0, -700, [1.05, 1.55, 1.05, 1.25][w - 1], 'flame', { r: 8, wave: (i % 2 ? 1 : -1) * (i > 1 ? 44 : 20), x0: p.x }); }
    S.fx.push({ k: 'shot' });
  }
  function charge(S) {
    const p = S.p, n = Math.floor(p.bar); if (!n || S.beam || S.phase === 'clear') return; p.bar -= n; const id = P(S).id, at = (dx, dy, vx, vy, d, k, o) => S.shots.push({ x: p.x + dx, y: p.y + dy, vx, vy, d, k, r: 8, t: 0, super: 1, ...o });
    if (id === 'pip') for (let i = 0; i < n * 2 - 1; i++) at((i - n + 1) * 46, -30 + Math.abs(i - n + 1) * 16, 0, -620, 7.5, 'comet', { r: 26, pierce: 1 });
    if (id === 'juno') for (let i = 0; i < n * 10; i++) { const a = -PI / 2 + (i / (n * 10 - 1) - .5) * 3.6; at(0, 0, cos(a) * 330, sin(a) * 330, 8.5, 'crane', { home: 2, r: 10, big: 1, life: 3 }); }
    if (id === 'bruno') S.beam = { t: .55 + n * .45, w: 22 + n * 9 };
    if (id === 'mittens') for (let i = 0; i < n * 3; i++) { const a = -PI / 2 + (i - (n * 3 - 1) / 2) * .34; at(0, -14, cos(a) * 480, sin(a) * 480, 4.6, 'yarn', { r: 15, pierce: 1, bounce: 2 + n, life: 2.6 }); }
    if (id === 'rosa') for (let i = 0; i < n * 3; i++) { const a = -PI / 2 + (i - (n * 3 - 1) / 2) * .17; at(0, -16, cos(a) * 420, sin(a) * 420, 15, 'shell', { r: 12, blast: 62 }); }
    if (id === 'edna') for (let i = 0; i < n * 2 - 1; i++) { const a = i - n + 1; at(a * 40, -34 + Math.abs(a) * 14, a * 26, -250, 2.7, 'bigbub', { r: 32, pierce: 1 }); }
    if (id === 'waddle') for (let i = 0; i < n * 4 + 1; i++) { const a = -PI / 2 + (i - n * 2) * .085; at(0, -20, cos(a) * 640, sin(a) * 640, 5.4, 'icicle', { r: 14, pierce: 1, big: 1 }); }
    if (id === 'wisp') for (let i = 0; i < n * 4; i++) at(0, 0, 0, 0, 3.4, 'flame', { r: 15, pierce: 1, big: 1, orb: i / (n * 4) * TAU, life: 2.6 });
    S.fx.push({ k: 'charge', n });
  }
  function strike(S) { const p = S.p; if (p.bar < 1 || S.strike || S.phase === 'clear') return; p.bar -= 1; S.strike = { t: 0, hit: new Set() }; S.fx.push({ k: 'strike' }); }
  function bomb(S) {
    const p = S.p; if (!S.bombs || S.bomb || S.phase === 'clear') return; S.bombs--; let near = 0;
    for (const b of S.bul) if (hypot(b.x - p.x, b.y - p.y) < 24 + b.r) near++;
    S.bomb = { t: 0, id: P(S).id }; p.inv = Math.max(p.inv, 2.8); cancel(S); if (near) { const v = add(S, 2000 * near * Math.min(near, 8)); S.fx.push({ k: 'word', s: 'CLOSE CALL! x' + near, v }); } S.fx.push({ k: 'bomb' });
  }
  function cancel(S, x, y, r) { let n = 0; S.bul = S.bul.filter((b) => { if (r && hypot(b.x - x, b.y - y) > r + b.r) return true; n++; if (n < 90) S.fx.push({ k: 'puff', x: b.x, y: b.y }); return false; }); if (n) add(S, n * 50); }
  function die(S) {
    const p = S.p; if (p.inv > 0 || p.dead || S.god) return; boom(S, p.x, p.y, 40, 1); S.fx.push({ k: 'die' }); S.shake = 14; S.chain = 0; p.dead = 1.3; S.beam = null; S.strike = null;
    for (let i = 0; i < Math.min(2, p.pow - 1); i++) item(S, p.x + rnd(-30, 30), Math.max(80, p.y - 60), 'P'); p.pow = 1;
  }
  const item = (S, x, y, k) => S.items.push({ x: clamp(x, 24, W - 24), y, k, t: rnd(0, 1.4), vx: rnd(-50, 50), vy: k === 'S' ? rnd(-60, -20) : -70 });

  // ---- hurting things. src: 0 shot, 1 charge, 2 strike, 3 bomb
  function hurt(S, e, d, src) {
    if (e.dead || e.y < -30) return; e.hp -= d; e.hit = .06; if (src < 2) S.p.bar = Math.min(3, S.p.bar + (src ? 0 : d * .0052));
    if (e.hp <= 0) kill(S, e, src);
  }
  function kill(S, e, src) {
    e.dead = true; S.kills++; const T = EN[e.type], v = add(S, T.pts * (src === 2 ? 2 : 1)); S.p.bar = Math.min(3, S.p.bar + (T.big ? .3 : .03)); boom(S, e.x, e.y, T.r * 1.5, T.big); if (T.big || src === 2) S.fx.push({ k: 'num', x: e.x, y: e.y, v }); if (T.big) { S.shake = 7; cancel(S, e.x, e.y, 150); }
    for (let i = 0; i < (T.stamp || 0); i++) item(S, e.x + rnd(-T.r, T.r), e.y + rnd(-T.r, T.r) * .6, 'S');
    if (e.type === 'mine' && e.y < S.p.y - 90) ring(S, e.x, e.y, 6, 105, 3, rnd(0, 1)); if (S.loop && e.y < S.p.y - 110) shoot(S, e.x, e.y, aim(S, e.x, e.y), 210, 1);   // overtime: revenge bullets
    if (T.big || e.head) S.pack += T.big ? 3 : 1; else S.pack += .35; if (S.pack >= 6) { S.pack = 0; S.drops = (S.drops || 0) + 1; item(S, e.x, e.y, S.drops % 5 === 4 ? 'B' : 'P'); }
    if (e.type === 'sack') for (let i = 0; i < 10; i++) item(S, e.x + rnd(-40, 40), e.y + rnd(-30, 30), 'S');
  }

  // ---- enemy movement and gunnery
  const MOVE = {
    down(e) { e.y += 95 * DT; e.x += sin(e.a * 2 + e.i) * .4; }, sine(e) { e.y += 105 * DT; e.x = e.x0 + sin(e.a * 2.1) * 95; },
    dive(e, S) { if (e.a < .7) e.y += 150 * DT; else { if (e.va === undefined) e.va = aim(S, e.x, e.y); e.sp = Math.min(330, (e.sp || 40) + 260 * DT); e.x += cos(e.va) * e.sp * DT; e.y += Math.max(.45, sin(e.va)) * e.sp * DT; } },
    swL(e) { e.x = -30 + e.a * 150; e.y = e.x0 + 74 * sin(e.a * 1.7) + e.a * 26; }, swR(e) { e.x = W + 30 - e.a * 150; e.y = e.x0 + 74 * sin(e.a * 1.7) + e.a * 26; },
    u(e) { const s = e.x0 < W / 2 ? 1 : -1, a = e.a * 1.25; e.y = -30 + 330 * sin(Math.min(a, PI)); e.x = e.x0 + s * 80 * (1 - cos(Math.min(a, PI))) * .8; if (a > PI) e.gone = true; },
    hover(e) { const big = EN[e.type].big, ty = e.type === 'walker' ? 130 : big ? 120 : 90 + (e.i % 2) * 46, stay = e.type === 'walker' ? 13 : big ? 9 : 6.5; if (e.a < stay) { e.y += (ty - e.y) * 2.4 * DT; e.x = e.x0 + sin(e.a * .8 + e.i) * (big ? 26 : 34); } else { e.y -= (e.a - stay) * 150 * DT; if (e.y < -80) e.gone = true; } },
    ground(e, S) { e.y += S.speed * DT; if (e.type === 'tank') { e.x += (e.x0 < W / 2 ? 14 : -14) * DT; e.y += 12 * DT; } },
    sack(e) { e.y += 34 * DT; e.x = e.x0 + sin(e.a * 1.1) * 110; if (e.y > 250) e.y -= 60 * DT, e.x0 += 60 * DT; if (e.a > 13) e.gone = true; },
  };
  const FIRE = {
    ticket: (S, e) => shoot(S, e.x, e.y + 8, aim(S, e.x, e.y), 165), kite: (S, e) => e.y < 300 && shoot(S, e.x, e.y + 10, aim(S, e.x, e.y), 215, 1),
    gyro: (S, e) => { for (let i = 0; i < 3; i++) shoot(S, e.x, e.y + 20, aim(S, e.x, e.y), 150 + i * 26); },
    bomber: (S, e) => { if (++e.n % 3) fan(S, e.x, e.y + 34, 5, 1.0, 165); else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) shoot(S, e.x + s * 44, e.y + 10, PI / 2, 150 + i * 32, 1); },
    moth: (S, e) => { e.n++; for (const s of [-1, 1]) fan(S, e.x + s * 40, e.y, 4, .7, 135, e.n % 2 ? 3 : 1, PI / 2 - s * .5 * sin(e.n * .9)); },
    tank: (S, e) => shoot(S, e.x + cos(aim(S, e.x, e.y)) * 20, e.y + sin(aim(S, e.x, e.y)) * 20, aim(S, e.x, e.y), 175), tbase: (S, e) => fan(S, e.x, e.y, 3, .42, 160), boat: (S, e) => { for (let i = 0; i < 2; i++) shoot(S, e.x, e.y, aim(S, e.x, e.y), 150 + i * 35); },
    walker: (S, e) => { e.n++; const m = e.n / 5 % 3 | 0; if (m === 0) for (const s of [-1, 1]) fan(S, e.x + s * 52, e.y + 38, 3, .5, 180, 1); else if (m === 1) ring(S, e.x, e.y, 14, 125, 0, e.n * .13); else fan(S, e.x, e.y + 30, 7, 1.5, 140, 3); },
  };
  function enemies(S) {
    for (const e of S.en) {
      e.a += DT; e.hit = Math.max(0, e.hit - DT); MOVE[e.mv](e, S); if (e.y > H + 50 || e.a > 26 || (/^sw/.test(e.mv) && e.a > 4)) e.gone = true;
      const T = EN[e.type]; if (T.cd && e.y > 10 && e.y < H * .62 && e.x > 0 && e.x < W && !e.gone) { e.cd -= DT * D(S).rate * (1 + lvl(S) * .07); if (e.cd <= 0) { e.cd = T.cd * rnd(.9, 1.15); if (hypot(S.p.x - e.x, S.p.y - e.y) > 70) FIRE[e.type](S, e); } }
      if (T.air) touch(S, e.x, e.y, T.r * .75);
    }
    S.en = S.en.filter((e) => !e.dead && !e.gone);
  }
  function touch(S, x, y, r) {   // bumping a hull costs power, not a life; bullets cost a life
    const p = S.p; if (p.dead || p.inv > 0 || p.stun > 0 || hypot(p.x - x, p.y - y) > r + 9) return; p.stun = .7; p.inv = 1; const d = hypot(p.x - x, p.y - y) || 1; p.kx = (p.x - x) / d * 260; p.ky = Math.abs(p.y - y) / d * 260 + 60; S.fx.push({ k: 'bump', x: p.x, y: p.y }); S.shake = 6;
    if (p.pow > 1) { p.pow--; item(S, p.x, p.y - 70, 'P'); }
  }

  // ---- bosses: two forms each, every form cycles through its patterns. `open` marks the weak spot for a TECH bonus.
  const ev = (k, n) => k % n === 0, L = (b, dx, dy) => [b.x + dx, b.y + dy];
  const sec = (f) => (S, b, k) => f(S, b, Math.max(0, k), D(S).rate * (.92 + lvl(S) * .045));
  const every = (k, n, r) => ev(k, Math.max(2, Math.round(n / r)));
  const PAT = [
    [[ // Pincer Gate
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 54, r)) for (const s of [-1, 1]) if (part(b, s)) fan(S, b.x + s * 104, b.y + 60, 5, .9, 155); if (every(k, 84, r)) shoot(S, ...L(b, 0, 50), PI / 2, 130, 2); }) },
      { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 9, r)) for (const s of [-1, 1]) shoot(S, b.x + s * 38, b.y + 58, PI / 2 + sin(k * .035) * s * .85, 170, 1); if (every(k, 100, r)) fan(S, b.x, b.y, 7, 1.6, 120); }) },
      { d: 4, f: sec((S, b, k, r) => { if (every(k, 48, r)) ring(S, b.x, b.y, 18, 125, 0, k * .01); }) }],
    [ { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 6, r)) for (const s of [0, PI]) shoot(S, b.x, b.y, k * .058 + s, 135); if (every(k, 90, r)) fan(S, b.x, b.y + 60, 3, .3, 220, 1); }) },
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 42, r)) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) shoot(S, b.x + s * 50, b.y + 70, PI / 2 + s * (.55 - i * .22), 130 + i * 18, i % 2); if (every(k, 70, r)) shoot(S, b.x, b.y + 40, aim(S, b.x, b.y), 120, 2); }) },
      { d: 4, open: 1, f: sec((S, b, k, r) => { if (every(k, 34, r)) ring(S, b.x, b.y, 16, 110 + (k % 3) * 25, k % 68 ? 0 : 3, k); }) }]],
    [[ // Overcharge Express
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 40, r)) for (const s of [-1, 1]) if (part(b, s)) fan(S, b.x + s * 118, b.y + 40, 3, .35, 190, 1); if (every(k, 60, r)) fan(S, b.x, b.y + 110, 6, 1.7, 125, 0, PI / 2); }) },
      { d: 4.5, open: 1, f: sec((S, b, k, r) => { if (every(k, 7, r)) shoot(S, b.x, b.y - 40, PI / 2 + sin(k * .06) * 1.25, 140); if (every(k, 80, r)) for (const s of [-1, 1]) shoot(S, b.x + s * 40, b.y + 90, aim(S, b.x + s * 40, b.y + 90), 230, 1); }) },
      { d: 4.5, f: sec((S, b, k, r) => { if (every(k, 66, r)) { const g = rnd(60, W - 60); for (let x = 14; x < W; x += 28) if (Math.abs(x - g) > 46) shoot(S, x, -8, PI / 2, 165, 0); } }) }],
    [ { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 5, r)) shoot(S, b.x, b.y + 90, k * .19, 150, k % 2 ? 0 : 3); }) },
      { d: 5, f: sec((S, b, k, r) => { if (k % 150 < 60 && ev(k, 6)) for (const s of [-1, 1]) shoot(S, b.x + s * 56, b.y + 50, (b.lock = k % 150 < 6 ? aim(S, b.x, b.y) : b.lock ?? PI / 2) + s * .12, 250, 1); if (every(k, 50, r)) ring(S, b.x, b.y, 12, 105, 0, k * .02); }) },
      { d: 4, open: 1, f: sec((S, b, k, r) => { if (every(k, 46, r)) for (let i = 0; i < 3; i++) fan(S, b.x, b.y + 30, 7 - i, 1.9 - i * .25, 115 + i * 26, i ? 0 : 3, PI / 2); }) }]],
    [[ // Night Auditor
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 13, r)) for (const s of [-1, 1]) if (part(b, s)) shoot(S, b.x + s * 110, b.y, PI / 2 + s * .5 * cos(k * .05), 150, 1); if (every(k, 78, r)) for (const s of [-1, 1]) ring(S, b.x + s * 20, b.y + 38, 10, 115, 3, k); }) },
      { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 60, r)) ring(S, b.x, b.y + 40, 12, 150, 0, -PI / 2); if (every(k, 10, r)) shoot(S, b.x, b.y + 50, -PI / 2 + k * TAU / 240, 175, 1); }) },
      { d: 4, f: sec((S, b, k, r) => { if (every(k, 44, r)) for (const s of [-1, 1]) fan(S, b.x + s * 90, b.y + 10, 6, 1.1, 140, 0); }) }],
    [ { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 8, r)) for (const s of [-1, 1]) for (const q of [0, PI]) shoot(S, b.x, b.y, s * k * .036 + q, 140, s > 0 ? 0 : 1); }) },
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 64, r)) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) shoot(S, b.x + s * (40 + i * 15), b.y - i * 6, PI / 2 - s * .1 * i, 60, 1, { acc: 190 }); if (every(k, 58, r)) fan(S, b.x, b.y + 40, 3, .5, 165); }) },
      { d: 4, open: 1, f: sec((S, b, k, r) => { if (every(k, 30, r)) ring(S, b.x + sin(k) * 60, b.y, 12, 130, 3, k * .3); if (every(k, 96, r)) shoot(S, b.x, b.y + 40, aim(S, b.x, b.y), 150, 2); }) }]],
    [[ // Grand Invoice
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 30, r)) for (const s of [-1, 1]) if (part(b, s)) shoot(S, b.x + s * 110, b.y + (k % 60 ? 40 : -10), aim(S, b.x + s * 110, b.y), 185, 1); if (every(k, 56, r)) fan(S, b.x, b.y + 84, 8, 1.9, 130, 0, PI / 2); }) },
      { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 70, r)) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) shoot(S, b.x + s * 20, b.y + 80, PI / 2 + s * (.15 + i * .28), 105, 2); if (every(k, 24, r)) shoot(S, b.x, b.y + 60, aim(S, b.x, b.y + 60), 220); }) },
      { d: 4.5, f: sec((S, b, k, r) => { if (every(k, 8, r)) for (const s of [-1, 1]) shoot(S, b.x + s * 110, b.y + 90, PI / 2 + s * Math.abs(sin(k * .03)) - s * .55, 165, 3); }) }],
    [ { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 40, r)) ring(S, b.x, b.y, 22, 120, 0, k * .013); if (every(k, 62, r)) for (const s of [-1, 1]) fan(S, b.x + s * 74, b.y + 20, 3, .24, 215, 1); }) },
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 5, r)) shoot(S, b.x + (k % 2 ? 74 : -74), b.y + 30, PI / 2 + sin(k * .045 + (k % 2 ? 0 : PI)) * .95, 175); }) },
      { d: 4.5, open: 1, f: sec((S, b, k, r) => { if (every(k, 58, r)) for (let i = 0; i < 5; i++) fan(S, b.x, b.y + 50, 5, 2.1, 90 + i * 24, i % 2 ? 3 : 0, PI / 2 + sin(k) * .2); }) }]],
    [[ // The Astrolabe
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 12, r)) for (let i = 0; i < 3; i++) { const a = b.spin + i * TAU / 3; shoot(S, b.x + cos(a) * 96, b.y + sin(a) * 96, a + PI / 2, 120, 3); } if (every(k, 80, r)) fan(S, b.x, b.y, 5, .7, 170, 1); }) },
      { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 46, r)) for (let i = 0; i < 6; i++) { const a = b.spin + i * TAU / 6; fan(S, b.x + cos(a) * 96, b.y + sin(a) * 96, 3, .5, 120, 0, a); } if (every(k, 100, r)) shoot(S, b.x, b.y, aim(S, b.x, b.y), 130, 2); }) },
      { d: 4, f: sec((S, b, k, r) => { if (every(k, 50, r)) for (let i = 0; i < 6; i++) { const a = b.spin + i * TAU / 6, x = b.x + cos(a) * 96, y = b.y + sin(a) * 96; shoot(S, x, y, aim(S, x, y), 200, 1); } }) }],
    [ { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 9, r)) for (let i = 0; i < 4; i++) shoot(S, b.x, b.y, i * PI / 2 + sin(k * .016) * 2.6, 150, i % 2); }) },
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 74, r)) for (let i = 0; i < 16; i++) shoot(S, b.x, b.y, i / 16 * TAU + k, 190, 1, { acc: -150, turn: 1 }); if (every(k, 44, r)) fan(S, b.x, b.y + 30, 4, .9, 140, 3); }) },
      { d: 4.5, open: 1, f: sec((S, b, k, r) => { if (every(k, 28, r)) ring(S, b.x, b.y, 14, 100 + (k / 28 | 0) % 3 * 28, (k / 28 | 0) % 2 ? 0 : 3, k * .07); }) }]],
    [[ // Sovereign Till
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 34, r)) for (const s of [-1, 1]) if (part(b, s)) fan(S, b.x + s * 140, b.y + 60, 4, .8, 165, 0); if (every(k, 90, r)) ring(S, b.x, b.y, 20, 115, 3, k); }) },
      { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 60, r)) { const g = 1 + (Math.random() * 6 | 0); for (let i = 0; i < 8; i++) if (i !== g) for (let j = 0; j < 3; j++) shoot(S, b.x - 98 + i * 28, b.y + 30, PI / 2 + (i - 3.5) * .13, 130 + j * 22, 0); } if (every(k, 74, r)) for (const s of [-1, 1]) shoot(S, b.x + s * 54, b.y + 20, aim(S, b.x + s * 54, b.y + 20), 230, 1); }) },
      { d: 4.5, f: sec((S, b, k, r) => { if (every(k, 7, r)) shoot(S, b.x + rnd(-90, 90), b.y + 60, PI / 2 + rnd(-.5, .5), rnd(110, 190), 3); if (every(k, 66, r)) shoot(S, b.x, b.y + 60, aim(S, b.x, b.y), 140, 2); }) }],
    [ { d: 6, open: 1, f: sec((S, b, k, r) => { if (every(k, 7, r)) for (let i = 0; i < 3; i++) shoot(S, b.x, b.y, i * TAU / 3 + k * .041, 140, 0); if (every(k, 11, r)) for (let i = 0; i < 2; i++) shoot(S, b.x, b.y, i * PI - k * .033, 115, 1); }) },
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 52, r)) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) shoot(S, b.x + s * (30 + i * 14), b.y, PI / 2 + s * (.9 - i * .2), 90 + i * 12, i % 2 ? 0 : 3); if (every(k, 66, r)) fan(S, b.x, b.y + 30, 3, .3, 240, 1); }) },
      { d: 5, open: 1, f: sec((S, b, k, r) => { if (every(k, 44, r)) { ring(S, b.x, b.y, 18, 130, 0, k * .01); ring(S, b.x, b.y, 18, 105, 3, k * .01 + .17); } }) },
      { d: 5, f: sec((S, b, k, r) => { if (every(k, 80, r)) for (let i = 0; i < 5; i++) shoot(S, b.x - 120 + i * 60, b.y, PI / 2, 95, 2); if (every(k, 9, r)) shoot(S, b.x, b.y, aim(S, b.x, b.y) + sin(k * .05) * .8, 175, 1); }) }]],
  ];
  const HP = [[950, 1250], [1050, 1350], [1050, 1400], [1200, 1500], [1250, 1600], [1550, 2200]];
  // hit circles [dx, dy, r] of each form, and where the two destructible parts hang
  const BOX = [[[[-45, 0, 36], [0, 8, 44], [45, 0, 36]], [[-38, 4, 34], [0, 10, 44], [38, 4, 34]]], [[[0, -60, 36], [0, 0, 36], [0, 60, 36]], [[-46, 0, 32], [0, 10, 40], [46, 0, 32]]], [[[0, -20, 40], [0, 26, 42]], [[0, -5, 42], [0, 40, 32]]], [[[0, -40, 44], [0, 20, 44], [0, 60, 32]], [[-64, 6, 28], [0, 5, 42], [64, 6, 28]]], [[[0, 0, 54]], [[0, 0, 48]]], [[[-70, 15, 40], [0, 10, 58], [70, 15, 40]], [[-46, 10, 32], [0, 10, 44], [46, 10, 32]]]];
  const PART = [[[104, 34, 24], 260], [[116, 20, 26], 300], [[84, -6, 40], 300], [[108, 0, 38], 380], null, [[140, 30, 26], 420]];
  TP.PART = PART; const part = (b, s) => b.parts.some((p) => p.s === s && p.hp > 0);
  function bossIn(S) {
    const n = S.order[S.idx], m = D(S).hp * (1 + S.idx * .07 + S.loop * .25) * (S.idx < 1 ? .85 : 1), b = S.boss = { n, form: 0, x: W / 2, y: -170, hp: HP[n][0] * m, max: HP[n][0] * m, m, hit: 0, a: 0, k: -100, pi: 0, spin: 0, t: 0, parts: [], change: 0 };
    if (PART[n]) for (const s of [-1, 1]) b.parts.push({ s, hp: PART[n][1] * m, max: PART[n][1] * m, hit: 0 });
  }
  const pats = (b) => PAT[b.n][b.form], isOpen = TP.isOpen = (b) => !b.change && b.k > 0 && !!pats(b)[b.pi].open;
  function bossHit(S, b, d, src) {
    if (b.change || b.y < 40 || b.dying) return; b.hp -= d; b.hit = .06; if (!src) S.p.bar = Math.min(3, S.p.bar + d * .0052);
    if (src === 1 || src === 2) { b.tech = (b.tech || 0) + d; if (isOpen(b) && b.tech > 70 && !b.teched) { b.teched = true; const v = add(S, 12000); S.fx.push({ k: 'word', s: src === 2 ? 'SIGNED FOR!' : 'EXPRESS HIT!', v }); } }
    if (b.hp <= 0) {
      cancel(S); S.shake = 16; S.hitstop = .12;
      if (!b.form) { boom(S, b.x, b.y, 90, 2); for (const p of b.parts) if (p.hp > 0) { p.hp = 0; boom(S, b.x + p.s * PART[b.n][0][0], b.y, 50, 1); } b.form = 1; b.change = 2; b.k = -60; b.pi = 0; b.max = b.hp = HP[b.n][1] * b.m; const q = Math.max(0, Math.round((55 - b.t) * 500)); const v = add(S, 20000 + q); S.fx.push({ k: 'word', s: 'ARMOUR BROKEN!', v }, { k: 'form' }); if (S.p.pow < 4) item(S, b.x, b.y, 'P'); }
      else { b.dying = 2.6; const v = add(S, 50000 + Math.max(0, Math.round((110 - b.t) * 600))); S.fx.push({ k: 'word', s: 'TOLL REFUSED!', v }, { k: 'bossdie' }); }
    }
  }
  function boss(S) {
    const b = S.boss; b.a += DT; b.hit = Math.max(0, b.hit - DT); b.spin += DT * (b.form ? 1.1 : .75); for (const p of b.parts) p.hit = Math.max(0, p.hit - DT);
    if (b.dying) { b.dying -= DT; if (Math.random() < .28) boom(S, b.x + rnd(-90, 90), b.y + rnd(-70, 70), rnd(26, 50), 1); b.y += 10 * DT; if (b.dying <= 0) { boom(S, b.x, b.y, 150, 3); S.shake = 24; for (let i = 0; i < 14; i++) item(S, b.x + rnd(-100, 100), b.y + rnd(-50, 60), 'S'); S.boss = null; S.phase = 'clear'; S.pt = 0; S.fx.push({ k: 'clear' }); } return; }
    b.t += DT; const ty = b.n === 1 ? 150 : 138; if (b.y < ty - 2 && b.k < 0) b.y += (ty + 30 - b.y) * 1.3 * DT; else { b.x = W / 2 + sin((b.sway = (b.sway || 0) + DT) * .55) * (b.form ? 84 : 44); b.y += (ty + sin(b.sway * .9) * (b.form ? 26 : 10) - b.y) * .05; }
    if (b.change) { b.change = Math.max(0, b.change - DT); return; }
    b.k++; const c = pats(b)[b.pi]; if (b.k >= 0) c.f(S, b, b.k); if (b.k > c.d * 60) { b.k = -34; b.pi = (b.pi + 1) % pats(b).length; b.tech = 0; b.teched = false; }
    if (b.t > 130 && ev(Math.round(b.t * 60), 40)) ring(S, b.x, b.y, 16, 210, 1, b.t);   // no milking a boss forever
    for (const [dx, dy, r] of BOX[b.n][b.form]) touch(S, b.x + dx, b.y + dy, r * .85);
  }
  function hitAny(S, x, y, r, d, src, once) {   // damage everything under a circle; returns true when something was hit
    let any = false; const b = S.boss;
    for (const e of S.en) if (!e.dead && (!once || !once.has(e)) && hypot(e.x - x, e.y - y) < EN[e.type].r + r) { once && once.add(e); hurt(S, e, d, src); any = true; if (!r || r < 12) return true; }
    if (b && !b.dying) {
      for (const p of b.parts) if (p.hp > 0 && (!once || !once.has(p))) { const [ox, oy, pr] = PART[b.n][0]; if (hypot(b.x + p.s * ox - x, b.y + oy - y) < pr + r) { once && once.add(p); if (b.change || b.y < 40) return true; p.hp -= d; p.hit = .06; if (!src) S.p.bar = Math.min(3, S.p.bar + d * .0052); any = true; if (p.hp <= 0) { boom(S, b.x + p.s * ox, b.y + oy, 60, 1); S.shake = 8; const v = add(S, 8000); S.fx.push({ k: 'num', x: b.x + p.s * ox, y: b.y + oy, v }); for (let i = 0; i < 4; i++) item(S, b.x + p.s * ox, b.y + oy, 'S'); } if (r < 12) return true; } }
      if (!once || !once.has(b)) for (const [dx, dy, br] of BOX[b.n][b.form]) if (hypot(b.x + dx - x, b.y + dy - y) < br + r) { once && once.add(b); bossHit(S, b, d, src); any = true; break; }
    }
    return any;
  }

  // ---- one frame. inp: { dx, dy } keys (-1..1), { mx, my } drag in pixels, charge / strike / bomb pressed this frame
  TP.step = (S, inp = {}) => {
    if (S.over) return; if (S.hitstop > 0) { S.hitstop -= DT; return; }
    const p = S.p, me = P(S); S.t += DT; S.shake = Math.max(0, S.shake - DT * 26); S.speed = S.phase === 'boss' ? 74 : 60; S.scroll += S.speed * DT; if (S.bot && !inp.human) inp = (S.bt = (S.bt || 0) + 1) % (TP.react || 5) === 1 || !S.bi ? (S.bi = TP.bot(S)) : { ...S.bi, bomb: 0, charge: 0, strike: 0 };
    // stage flow
    if (S.phase === 'intro') { p.y += (H - 110 - p.y) * 2.6 * DT; S.st += DT; if (S.st > 1.6) { S.phase = 'play'; S.st = 0; } }
    else if (S.phase === 'play') {
      S.st += DT; while (S.q.length && S.q[0].t <= S.st) { const q = S.q.shift(), T = EN[q.type]; const hp = T.hp * D(S).hp * (1 + lvl(S) * .07); S.en.push({ ...q, x0: q.x, y: q.mv === 'ground' ? -40 : -34, a: 0, hp, max: hp, hit: 0, n: 0, cd: T.big ? 1.2 : rnd(.5, 1.6), head: T.head }); if (/^sw/.test(q.mv)) S.en[S.en.length - 1].x = q.mv === 'swL' ? -30 : W + 30; }
      if (!S.q.length && !S.en.some((e) => EN[e.type].big || !e.head) && S.st > stage(S).waves.at(-1)[0] + 3) { S.phase = 'warn'; S.pt = 0; S.fx.push({ k: 'warn' }); }
    } else if (S.phase === 'warn') { S.pt += DT; if (S.pt > 2.6) { S.phase = 'boss'; bossIn(S); S.fx.push({ k: 'talk' }); } }
    else if (S.phase === 'clear') { S.pt += DT; if (S.pt > 1.4 && !S.tallied) { S.tallied = true; S.bonus = add(S, 10000 * (S.idx + 1) + S.stamps * 200 + S.bombs * 3000); S.fx.push({ k: 'tally' }); } if (S.pt > 4.6) p.y -= 420 * DT; if (S.pt > 5.8) { S.tallied = false; S.stamps = 0; S.items = []; S.bul = []; if (++S.idx >= 6) { S.idx = 5; S.won = true; S.over = true; S.fx.push({ k: 'won' }); return; } begin(S); } }

    // pilot
    p.inv = Math.max(0, p.inv - DT); p.stun = Math.max(0, p.stun - DT);
    if (p.dead) { p.dead -= DT; if (p.dead <= 0) { p.dead = 0; if (--S.lives < 0) { S.lives = 0; S.over = true; S.fx.push({ k: 'over' }); return; } S.bombs = Math.max(2, S.bombs); p.x = W / 2; p.y = H - 70; p.inv = 3; p.bar = Math.max(1, p.bar); S.bul = S.bul.filter((b) => b.y < H * .5); } }
    else if (S.phase !== 'intro' && !(S.phase === 'clear' && S.pt > 4.6)) {
      let vx = 0, vy = 0; if (p.stun > 0) { p.x += p.kx * DT; p.y += p.ky * DT; p.kx *= .92; p.ky *= .92; } else {
        const m = hypot(inp.dx || 0, inp.dy || 0); if (m) { vx = inp.dx / Math.max(1, m) * me.speed * DT; vy = inp.dy / Math.max(1, m) * me.speed * DT; } const lim = me.speed * 2.1 * DT, dm = hypot(inp.mx || 0, inp.my || 0); if (dm) { const f = Math.min(1, lim / dm); vx += inp.mx * f; vy += inp.my * f; } p.x += vx; p.y += vy; }
      p.x = clamp(p.x, 18, W - 18); p.y = clamp(p.y, 40, H - 26); p.bank += (clamp(vx / (me.speed * DT), -1, 1) * 2 - p.bank) * .18;
      if (inp.bomb) bomb(S); if (inp.charge) charge(S); if (inp.strike) strike(S);
      p.cd -= DT; if (p.cd <= 0 && !p.stun && !S.beam && !S.strike && S.phase !== 'clear' && S.phase !== 'warn') fire(S);
    }
    // strike, beam, bomb
    if (S.strike) { const s = S.strike; s.t += DT; const ry = p.y - me.strikeR * (['pip', 'rosa', 'waddle'].includes(me.id) ? .1 : .5); hitAny(S, p.x, ry, me.strikeR, me.strikeDmg, 2, s.hit); cancel(S, p.x, ry, me.strikeR); p.inv = Math.max(p.inv, .15); if (s.t > .34 || p.dead) S.strike = null; }
    if (S.beam) { const b = S.beam; b.t -= DT; for (let y = p.y - 40; y > 0; y -= 26) hitAny(S, p.x, y, b.w * .7, .42, 1); if (b.t <= 0 || p.dead) S.beam = null; }
    if (S.bomb) { S.bomb.t += DT; if (S.bul.length) cancel(S); for (const e of [...S.en]) hurt(S, e, 1.5, 3); if (S.boss) { bossHit(S, S.boss, 1.5, 3); for (const q of S.boss.parts) q.hp > 1 && !S.boss.change && (q.hp = Math.max(1, q.hp - .6)); } if (S.bomb.t > 2.3) S.bomb = null; }
    // shots
    for (const s of S.shots) {
      s.t += DT;
      if (s.home && s.t > .12) { let bst = null, bd = 1e9; const try_ = (x, y, o) => { const d = hypot(x - s.x, y - s.y); if (d < bd) { bd = d; bst = [x, y]; } }; for (const e of S.en) e.y > 0 && try_(e.x, e.y); if (S.boss && !S.boss.dying) try_(S.boss.x, S.boss.y); if (bst) { const a = atan2(bst[1] - s.y, bst[0] - s.x), c = atan2(s.vy, s.vx), d = ((a - c + 3 * PI) % TAU + TAU) % TAU - PI, v = Math.min(520, hypot(s.vx, s.vy) + 600 * DT), n = c + clamp(d, -8 * DT, 8 * DT); s.vx = cos(n) * v; s.vy = sin(n) * v; } else s.vy -= 500 * DT; }
      if (s.wob !== undefined) s.x += cos(s.t * 11 + s.wob) * 46 * DT; if (s.back) { s.vy += 1150 * DT; s.vx -= s.back * 105 * DT; } if (s.k === 'rocket') s.vy -= 900 * DT;
      if (s.wave) s.x = s.x0 + sin(s.t * 8.5) * s.wave * Math.min(1, s.t * 5);
      if (s.orb !== undefined) { const q = s.t < 1.7 ? 58 : 58 + (s.t - 1.7) * 520, a = s.orb + s.t * 5.2; s.x = p.x + cos(a) * q; s.y = p.y + sin(a) * q; }   // circles the plane, then flies outward
      s.x += s.vx * DT; s.y += s.vy * DT; if (s.bounce && (s.x < 14 || s.x > W - 14 || s.y < 14)) { if (s.y < 14) s.vy = Math.abs(s.vy); else s.vx = -s.vx; s.x = clamp(s.x, 14, W - 14); if (--s.bounce <= 0) s.bounce = 0, s.life = 0; }
      if ((s.y < -30 || s.y > H + 30 || s.x < -30 || s.x > W + 30) && s.orb === undefined || (s.life !== undefined && s.t > s.life)) { s.dead = true; continue; }
      if (hitAny(S, s.x, s.y, s.r, s.pierce ? s.d * .32 : s.d, s.super ? 1 : 0)) { if (!s.pierce) { s.dead = true; if (s.blast) { hitAny(S, s.x, s.y - 8, s.blast, s.d * .35, s.super ? 1 : 0); S.fx.push({ k: 'pop', x: s.x, y: s.y - 6, r: s.blast }); } } if (Math.random() < (s.pierce ? .3 : .5)) S.fx.push({ k: 'spark', x: s.x, y: s.y - 6 }); }
      if (s.super && s.pierce) cancel(S, s.x, s.y, s.r * .8);
    }
    S.shots = S.shots.filter((s) => !s.dead); enemies(S); if (S.boss) boss(S);
    // enemy bullets
    for (const b of S.bul) {
      b.t += DT; if (b.acc) { b.v += b.acc * DT; if (b.turn && b.v < 14) { b.a = aim(S, b.x, b.y); b.acc = 0; b.turn = 0; b.v = 185 * bs(S); } b.vx = cos(b.a) * b.v; b.vy = sin(b.a) * b.v; } b.x += b.vx * DT; b.y += b.vy * DT;
      if (!p.dead && !S.bomb) { const d = hypot(b.x - p.x, b.y - p.y); if (d < b.r + me.hit) { if (p.inv <= 0) { b.gone = true; die(S); } } else if (d < 20 + b.r && !b.gz) { b.gz = 1; S.graze++; add(S, 100); S.fx.push({ k: 'graze', x: b.x, y: b.y }); } }
    }
    S.bul = S.bul.filter((b) => !b.gone && b.x > -24 && b.x < W + 24 && b.y > -40 && b.y < H + 24);
    // pickups: a stamp is worth the most while its face is gleaming at you
    for (const i of S.items) {
      i.t += DT; if (i.k === 'S') { i.vy = Math.min(78, i.vy + 90 * DT); i.vx *= .985; } else { i.vy = Math.min(46, i.vy + 60 * DT); if (i.x < 26 || i.x > W - 26) i.vx = -i.vx; if (Math.abs(i.vx) < 38) i.vx = i.vx < 0 ? -38 : 38; }
      i.x = clamp(i.x + i.vx * DT, 14, W - 14); i.y += i.vy * DT; const d = hypot(i.x - p.x, i.y - p.y); if (S.phase === 'clear' && !p.dead) { i.x += (p.x - i.x) * .08; i.y += (p.y - i.y) * .08; }
      if (!p.dead && d < 32) {
        i.gone = true;
        if (i.k === 'P') { if (p.pow < 4) { p.pow++; S.fx.push({ k: 'pow', x: p.x, y: p.y }); add(S, 500); } else { const v = add(S, 5000); S.fx.push({ k: 'num', x: i.x, y: i.y, v }, { k: 'pow', x: p.x, y: p.y, full: 1 }); } }
        else if (i.k === 'B') { S.bombs = Math.min(5, S.bombs + 1); S.fx.push({ k: 'pow', x: p.x, y: p.y, b: 1 }); add(S, 1000); }
        else { S.stamps++; const f = TP.stampFrame(i.t), mint = f === 0; let v; if (mint) { S.mints++; S.chain++; S.best = Math.max(S.best, S.chain); v = add(S, 2000 + Math.min(S.chain - 1, 20) * 200); } else { v = add(S, [0, 1000, 500, 300, 200][Math.min(f, 8 - f)]); S.chain = 0; } S.fx.push({ k: 'stamp', x: i.x, y: i.y, v, mint, c: S.chain }); }
      }
    }
    S.items = S.items.filter((i) => !i.gone && i.y < H + 30);
  };
  TP.stampFrame = (t) => { const u = t % 1.4 / 1.4; return u < .34 ? 0 : 1 + Math.min(6, (u - .34) / .66 * 7 | 0); };   // it lingers face-on for a third of each turn
  TP.resume = (S) => { S.over = false; S.credits--; S.score = 0; S.lives = 2; S.bombs = 3; S.extend = 0; S.p.dead = 0; S.p.pow = 3; S.p.inv = 4; S.p.bar = 3; S.p.x = W / 2; S.p.y = H - 80; S.bul = []; S.chain = 0; S.stamps = 0; };
  TP.overtime = (S) => { S.over = S.won = false; S.loop++; S.idx = 0; begin(S); };

  // ---- autopilot for the title demo, the preview clip and the balance check
  TP.bot = (S) => {
    const p = S.p, me = P(S), v = me.speed; let bx = 0, by = 0, bc = 1e9; const b = S.boss, near = S.bul.filter((q) => hypot(q.x - p.x, q.y - p.y) < 190);
    let tx = W / 2, ty = H - 110; if (b && !b.dying) tx = b.x; else { const e = S.en.filter((e) => e.y > 0 && e.y < p.y - 60).sort((a, c) => c.y - a.y)[0]; if (e) tx = e.x; } const it = S.items.filter((i) => i.y > 170 && i.y < H - 20).sort((a, c) => hypot(a.x - p.x, a.y - p.y) - hypot(c.x - p.x, c.y - p.y))[0]; if (it && !(b && near.length > 12)) { tx = it.x; ty = clamp(it.y, 230, H - 60); }
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) {
      let c = 0; for (const T of [.08, .18, .3, .45]) { const x = clamp(p.x + dx * v * T, 18, W - 18), y = clamp(p.y + dy * v * T, 40, H - 26); for (const q of near) { const d = hypot(q.x + q.vx * T - x, q.y + q.vy * T - y) - q.r - me.hit; if (d < 22) c += (22 - d) ** 2 * (d < 4 ? 14 : 1) * (T < .2 ? 2 : 1); } for (const e of S.en) if (EN[e.type].air) { const d = hypot(e.x - x, e.y - y) - EN[e.type].r; if (d < 34) c += (34 - d) * 30; } }
      const x = clamp(p.x + dx * v * .3, 18, W - 18), y = clamp(p.y + dy * v * .3, 40, H - 26); c += Math.abs(x - tx) * .55 + Math.abs(y - ty) * .35 + (Math.min(x, W - x) < 50 ? 14 : 0); if (c < bc) { bc = c; bx = dx; by = dy; }
    }
    const hot = near.filter((q) => hypot(q.x + q.vx * .12 - p.x, q.y + q.vy * .12 - p.y) < 13 + q.r).length;
    return { dx: bx, dy: by, bomb: hot && p.inv <= 0 && bc > 2500 && Math.random() < .3, charge: p.bar >= 2 && (b ? isOpen(b) || p.bar >= 2.9 : S.en.some((e) => EN[e.type].big && e.y > 40)), strike: p.bar >= 1 && S.en.some((e) => EN[e.type].big && hypot(e.x - p.x, e.y - p.y) < 90) };
  };
})();
