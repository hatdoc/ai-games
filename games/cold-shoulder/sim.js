// The whole game as plain state + step(): no drawing, no DOM, so scripts/check-cold-shoulder.mjs can run it headless.
(() => {
  const { W, H, T, COLS, ROWS, CAST, EN, LEVELS, BOSS, DIFF } = CS, { abs, min, max, floor, ceil, round, random, sign, hypot, sin, cos, PI } = Math, DT = 1 / 60, G = 1500;
  const LEDGE = '=~><^o', SOLID = '#%', rnd = (a, b) => a + random() * (b - a), pick = (a) => a[floor(random() * a.length)], clamp = (v, a, b) => max(a, min(b, v));
  const TREATS = ['cookie', 'pear', 'cake', 'pie', 'sundae'], GEAR = ['mitt', 'boot', 'scoop'];
  const fx = (S, k, o) => { S.fx.push({ k, ...o }); };

  // ---- floors
  function grid(n) { const g = Array.from({ length: ROWS }, () => '.'.repeat(COLS).split('')); for (const r of LEVELS[n].rows) { const i = r.indexOf(':'); g[+r.slice(0, i)] = r.slice(i + 1).split(''); } g[13] = (LEVELS[n].floor || '='.repeat(COLS)).split(''); return g; }
  CS.grid = grid;
  const tile = (S, c, r) => (r < 0 ? '.' : c < 0 || c >= COLS ? '#' : r >= ROWS ? '=' : S.g[r][c]), solid = (S, c, r) => SOLID.includes(tile(S, c, r)), stand = (S, c, r) => tile(S, c, r) !== '.' && !solid(S, c, r - 1);
  function enter(S, n) {
    const L = LEVELS[n]; Object.assign(S, { n, ch: floor(n / 6), g: grid(n), en: [], pel: [], pr: [], items: [], cols: [], sun: null, boss: null, phase: 'intro', pt: 1.5, lt: 0, wind: 0, sweep: false, got: 0, chain: 0, vents: L.vents || [] });
    S.lifts = (L.lifts || []).map(([x, y, dx, dy, s]) => ({ x0: x * T, y0: y * T, tx: dx * T, ty: dy * T, s, x: x * T, y: y * T, w: 76, t: 0, vx: 0, vy: 0 }));
    for (const f of L.foes.split(' ')) if (f) { const [c, r] = f.slice(1).split('.'); foe(S, f[0], (+c + .5) * T, +r * T); }
    S.total = S.en.length; if (L.boss !== undefined) { const b = BOSS[L.boss]; S.boss = { ...b, id: L.boss, max: b.hp * S.D.boss * (S.ps.length > 1 ? 1.4 : 1), x: b.mv === 'fly' ? 320 : 480, y: b.mv === 'fly' ? 94 : 416, vx: 0, vy: 0, dir: -1, i: 0, cd: 2, act: null, at: 0, hit: 0, t: 0 }; S.boss.hp = S.boss.max; }
    S.ps.forEach((p, i) => { if (p.out && n % 6 === 0) { p.out = false; p.lives = 1; } if (!p.out) spawn(S, p, i); }); fx(S, 'enter');
  }
  function foe(S, k, x, y, o) { const d = EN[k], e = { k, x, y, vx: 0, vy: 0, w: d.w, h: d.h, dir: x < W / 2 ? 1 : -1, snow: 0, st: 'walk', t: rnd(.3, 1.6), cd: rnd(1, 3), melt: 0, hit: 0, a: random() * 9, mad: 0, ...o }; S.en.push(e); return e; }
  function spawn(S, p, i) { Object.assign(p, { x: S.ps.length > 1 ? (i ? 368 : 272) : 320, y: 13 * T, vx: 0, vy: 0, dir: i ? -1 : 1, dead: 0, inv: 2.6, ride: null, cool: 0, thr: 0, kickT: 0, noRide: 0, drop: 0, coy: 0, buf: 0, gnd: '=', lift: null }); }
  CS.create = ({ cast = ['dot'], diff = 1, level = 0, bot = false } = {}) => {
    const D = DIFF[diff], S = { t: 0, D, diff, score: 0, best: 0, sweeps: 0, melted: 0, surf: 0, fx: [], bot, god: false, over: false, won: false, next1: 100000, start: level };
    S.ps = cast.map((id, i) => ({ i, id, c: CAST.find((c) => c.id === id), w: 9, h: 34, lives: D.lives - 1, out: false, mitt: 0, boot: 0, scoop: 0, face: 0 })); enter(S, level); return S;
  };
  const add = (S, n, x, y, word) => { n = round(n * S.D.mul / 10) * 10; S.score += n; if (x !== undefined) fx(S, 'pts', { x, y, n, word }); while (S.score >= S.next1) { S.next1 += S.next1 === 100000 ? 200000 : 300000; const p = S.ps.find((q) => !q.out); if (p) { p.lives++; fx(S, 'life', { x: p.x, y: p.y - 40 }); } } };

  // ---- moving things. y is the feet. Returns 'wall' flags on the object.
  function move(S, o, hw, h, thin) {
    o.wall = 0; if (o.lift) { o.x += o.lift.vx * DT; o.y = o.lift.y; }
    let nx = clamp(o.x + o.vx * DT, hw, W - hw); if (nx !== o.x + o.vx * DT) o.wall = o.vx < 0 ? -1 : 1;
    const s = sign(nx - o.x), c = floor((nx + s * (hw - 1)) / T); if (s) for (let r = floor((o.y - 2) / T); r >= floor((o.y - h + 4) / T); r--) if (solid(S, c, r)) { o.wall = s; o.wc = c; o.wr = r; nx = s > 0 ? min(nx, c * T - hw) : max(nx, (c + 1) * T + hw); break; } o.x = nx;
    o.vy = min(o.vy + G * DT, 640); const y0 = o.y; let y1 = y0 + o.vy * DT; const was = o.gnd; o.gnd = null; o.lift = null;
    if (o.vy >= 0) {
      const r = ceil((y0 - .01) / T); if (r * T <= y1 + .01) for (const x of [o.x, o.x - hw + 3, o.x + hw - 3]) { const t = tile(S, floor(x / T), r); if (r >= 13 || SOLID.includes(t) || (LEDGE.includes(t) && !(o.drop > 0))) { if (t === '.') continue; o.gnd = t; y1 = r * T; o.vy = 0; break; } }
      if (!o.gnd && !(o.drop > 0)) for (const l of S.lifts) if (abs(o.x - l.x - l.w / 2) < l.w / 2 + hw - 3 && y0 <= l.y + 5 && y1 >= l.y - 1) { o.gnd = '='; o.lift = l; y1 = l.y; o.vy = 0; break; }
    } else { const r = floor((y1 - h) / T); if (solid(S, floor(o.x / T), r)) { o.vy = 0; y1 = (r + 1) * T + h; } }
    o.y = y1; if (o.gnd === '>') o.x = min(W - hw, o.x + 55 * DT); if (o.gnd === '<') o.x = max(hw, o.x - 55 * DT); o.land = o.gnd && !was;
  }
  const hot = (S) => { const c = S.t % 4.6; return c > 3.5 ? 2 : c > 2.6 ? 1 : 0; }; CS.hot = hot;
  const vent = (S) => { const c = S.lt % 5; return !S.vents.length ? 0 : c > 3.4 ? 2 : c > 2.6 ? 1 : 0; }, inVent = (S, x) => vent(S) === 2 && S.vents.some((v) => abs(v * T - x) < 22); CS.vent = vent;
  const ballR = (e) => e.r || 16, isBall = (e) => e.st === 'ball' || e.st === 'roll', danger = (e) => !isBall(e) && e.st !== 'gone' && !(e.snow > 0);

  function player(S, p, inp) {
    if (p.out) return; if (p.dead > 0) { p.dead -= DT; p.vy = min(p.vy + G * DT, 600); p.y += p.vy * DT; if (p.dead <= 0) { if (p.lives > 0) { p.lives--; spawn(S, p, p.i); fx(S, 'back', { x: p.x, y: p.y }); } else { p.out = true; p.dead = 0; if (S.ps.every((q) => q.out)) { S.over = true; S.phase = 'over'; fx(S, 'over'); } } } return; }
    const c = p.c; for (const k of ['inv', 'cool', 'thr', 'kickT', 'noRide', 'drop', 'coy', 'buf']) p[k] = max(0, p[k] - DT);
    const dx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), sp = c.speed * (1 + p.boot * .17); if (dx) p.dir = dx; p.run = dx; if (inp.jp) p.buf = .12;
    if (p.ride) { // standing on a ball: surf it while it rolls
      const e = p.ride; if (!isBall(e) || !S.en.includes(e)) { p.ride = null; p.vy = -330; p.inv = max(p.inv, .9); p.noRide = .3; }
      else { p.vx = 0; if (e.st === 'roll') { p.x = e.x; p.inv = max(p.inv, .5); p.surfT = (p.surfT || 0) + DT; if (p.surfT > .1) { p.surfT = 0; S.surf++; add(S, 20); } p.dir = sign(e.vx) || p.dir; } else p.x = clamp(p.x + dx * sp * DT, p.w, W - p.w); p.y = e.y - ballR(e) * 2 + 3; p.gnd = '='; if (p.buf) { p.buf = 0; p.vy = -c.jump; p.ride = null; p.noRide = .25; p.gnd = null; fx(S, 'jump', { x: p.x, y: p.y }); } else if (abs(p.x - e.x) > ballR(e) + 2) p.ride = null; }
    }
    if (!p.ride) {
      const grip = p.gnd === '~' ? 5 : p.gnd ? 30 : 14; p.vx += (dx * sp - p.vx) * min(1, grip * DT); if (!p.gnd) p.x = clamp(p.x + S.wind * DT, p.w, W - p.w); if (p.push) { p.x = clamp(p.x + p.push * DT, p.w, W - p.w); p.push = 0; }
      if (p.gnd) p.coy = .09; if (p.buf && p.coy) { p.buf = p.coy = 0; if (inp.d && p.gnd && (LEDGE.includes(p.gnd) || p.lift) && p.y < 13 * T - 2) { p.drop = .2; p.lift = null; } else { p.vy = -c.jump * (p.gnd === 'o' ? 1.2 : 1); p.gnd = null; p.lift = null; p.cut = 1; fx(S, 'jump', { x: p.x, y: p.y }); } }
      if (p.cut && !inp.j && p.vy < -200) { p.vy *= .55; p.cut = 0; } if (p.vy >= 0) p.cut = 0; if (p.y > 80 && inVent(S, p.x)) { p.vy = max(min(p.vy, 60) - 4400 * DT, -330); p.cut = 0; } const vy = p.vy; move(S, p, p.w, p.h); if (p.land && vy > 240) fx(S, 'land', { x: p.x, y: p.y });
      for (const e of S.en) if (isBall(e)) { const R = ballR(e), ddx = e.x - p.x, top = e.y - R * 2;
        if (!p.noRide && p.vy >= 0 && abs(ddx) < R + 4 && p.y > top - 4 && p.y < top + 14 && vy >= 0) { p.ride = e; p.gnd = '='; if (e.st === 'roll') fx(S, 'hop', { x: p.x, y: p.y }); break; }
        if (abs(ddx) < R + p.w && p.y > top + 6 && p.y - p.h < e.y) { if (e.st === 'roll' && !p.noRide && abs(e.vx) > 60) { p.ride = e; fx(S, 'hop', { x: p.x, y: p.y }); break; } else if (e.st === 'ball' && p.gnd) { const s = sign(ddx) || 1; p.x = clamp(e.x - s * (R + p.w), p.w, W - p.w); if (dx === s) { e.shove = s * 62; p.pushing = .1; } } }
      }
    }
    p.pushing = max(0, (p.pushing || 0) - DT);
    if (inp.fp || (inp.f && !p.cool)) {
      const b = inp.fp && S.en.find((e) => e.st === 'ball' && e !== p.ride && (e.x - p.x) * p.dir > -6 && abs(e.x - p.x) < ballR(e) + p.w + 14 && p.y > e.y - ballR(e) * 2 && p.y - p.h < e.y);
      if (b) kick(S, b, p, inp.u); else if (!p.cool) { p.cool = .17; p.thr = .16; S.pel.push({ x: p.x + p.dir * 12, y: p.y - 21, vx: p.dir * 330 + p.vx * .25, vy: inp.u ? -330 : -70, t: c.range * (1 + p.mitt * .4), p: c.power * (1 + p.scoop * .5), by: p }); fx(S, 'throw', { x: p.x, y: p.y }); }
    }
    if (p.gnd === '^' && hot(S) === 2) hurt(S, p, 'plate');
    for (const it of S.items) if (!it.got && it.t > .25 && abs(it.x - p.x) < 24 && it.y > p.y - 48 && it.y < p.y + 14) take(S, it, p);
  }
  function kick(S, b, p, up) { b.st = 'roll'; b.by = p; b.n = 0; b.t = 0; b.bounce = 0; b.vx = p.dir * p.c.kick * (up ? .62 : 1); b.vy = up ? -600 : -60; b.pops = [b.k]; p.kickT = .22; p.noRide = .45; p.cool = .2; add(S, 500, b.x, b.y - 30); fx(S, 'kick', { x: b.x, y: b.y - 16, up }); }
  function hurt(S, p, why) { if (p.inv > 0 || p.dead || S.god || p.out || S.phase !== 'play') return; p.dead = 1.3; p.vy = -420; p.ride = null; for (const k of GEAR) p[k] = max(0, p[k] - 1); p.why = why; S.lost = (S.lost || 0) + 1; fx(S, 'die', { x: p.x, y: p.y - 16, why }); }
  function take(S, it, p) {
    it.got = 1; if (it.k === 'globe') { fx(S, 'globe', { x: it.x, y: it.y }); add(S, 500, it.x, it.y - 20, 'WHITEOUT'); for (const e of S.en) if (!isBall(e) && e.st !== 'gone') pack(S, e); if (S.boss) bossHit(S, 12); S.pr = []; return; }
    if (it.k === 'heart') { p.lives++; fx(S, 'life', { x: it.x, y: it.y - 20 }); return; } if (GEAR.includes(it.k)) { const full = p[it.k] >= 2; if (!full) p[it.k]++; add(S, full ? 2000 : 500, it.x, it.y - 20, full ? '' : { mitt: 'LONGER THROW', boot: 'FASTER', scoop: 'MORE SNOW' }[it.k]); fx(S, 'gear', { x: it.x, y: it.y }); return; }
    add(S, it.v, it.x, it.y - 16); fx(S, it.k === 'coin' ? 'coin' : 'treat', { x: it.x, y: it.y });
  }
  const drop = (S, k, x, y, v, o) => S.items.push({ k, x: clamp(x, 14, W - 14), y, vx: rnd(-50, 50), vy: -280, v, t: 0, w: 9, h: 20, ...o });

  // ---- snowballs
  function pack(S, e) { e.st = 'ball'; e.snow = EN[e.k].hp; e.melt = 6; e.vx = 0; e.r = 16; e.jet = 0; e.vy = min(e.vy, 0); e.drop = 0; fx(S, 'pack', { x: e.x, y: e.y - 16 }); }
  function absorb(S, b, e) { b.n++; b.pops.push(e.k); b.r = min(33, 16 + b.n * 3.6); S.en.splice(S.en.indexOf(e), 1); S.melted++; S.best = max(S.best, b.n + 1); for (const p of S.ps) if (p.ride === e) p.ride = b; const n = min(8000, 500 * 2 ** b.n); add(S, n, e.x, e.y - 26); b.vx = sign(b.vx || 1) * min(430, abs(b.vx) + 14); fx(S, 'absorb', { x: e.x, y: e.y - 16, n: b.n }); }
  function burst(S, b) {
    S.en.splice(S.en.indexOf(b), 1); S.melted++; S.best = max(S.best, b.n + 1); const c = b.n + 1; fx(S, 'burst', { x: b.x, y: b.y - ballR(b), r: ballR(b), n: c, pops: b.pops }); S.got++;
    if (!S.boss && c >= 3 && c >= S.total) { S.sweep = true; S.sweeps++; add(S, 10000, W / 2, 150, 'CLEAN SWEEP'); fx(S, 'sweep'); for (let i = 0; i < 18; i++) drop(S, 'coin', 30 + i / 17 * 580, -20 - (i * 7 % 5) * 40, 500, { vx: 0, vy: 0 }); }
    if (c >= 2 && random() < .25 + c * .13) drop(S, random() < .07 ? 'globe' : pick(GEAR), b.x, b.y - 10); else if (random() < .06) drop(S, 'globe', b.x, b.y - 10); drop(S, TREATS[min(4, c - 1)], b.x, b.y - 10, [300, 700, 1500, 3000, 5000][min(4, c - 1)]);
  }
  function ball(S, e) {
    const R = ballR(e);
    if (e.st === 'ball') { e.melt -= DT * (e.gnd === '^' && hot(S) === 2 ? 4 : 1); e.vx = e.shove || (e.gnd === '~' ? e.vx * .985 : 0); e.shove = 0; move(S, e, 14, 28); if (!e.gnd) { if (e.vy > 260) for (const o of [...S.en]) if (o !== e && !isBall(o) && o.st !== 'gone' && abs(o.x - e.x) < R + o.w && abs(o.y - o.h / 2 - (e.y - R)) < R + o.h / 2) { Object.assign(e, { st: 'roll', n: 0, t: 0, bounce: 0, pops: [e.k], vx: e.x < W / 2 ? 240 : -240 }); absorb(S, e, o); return; } } if (e.melt <= 0) { e.st = 'walk'; e.snow = 0; e.r = 0; e.mad = 1; e.t = 1; e.cd = 1.5; e.vy = -260; fx(S, 'free', { x: e.x, y: e.y - 16 }); } return; }
    e.t += DT; const v = e.vx, vy0 = e.vy; move(S, e, 14, 28); if (e.land && e.gnd === 'o' && vy0 > 90) { e.vy = -430; fx(S, 'hop', { x: e.x, y: e.y }); } if (inVent(S, e.x) && e.vy > -150 && e.y > 90) e.vy = -570; e.spin = (e.spin || 0) + e.vx * DT / R;
    if (e.wall) { if (e.wc !== undefined && tile(S, e.wc, e.wr) === '%') { for (let r = 0; r < ROWS; r++) if (S.g[r][e.wc] === '%' && abs(r - e.wr) < 3) { S.g[r][e.wc] = '.'; fx(S, 'crack', { x: (e.wc + .5) * T, y: (r + .5) * T }); } add(S, 200, e.x, e.y - 40); e.vx = v; } else { e.bounce++; e.vx = -v; fx(S, 'bonk', { x: e.x + e.wall * R, y: e.y - R }); if ((e.y >= 13 * T - 1 && e.bounce >= 2) || e.bounce >= 5) return burst(S, e); } e.wc = undefined; }
    if (e.gnd === '~') e.vx += sign(e.vx) * 40 * DT; if (e.t > 9) return burst(S, e);
    for (const o of [...S.en]) if (o !== e && o.st !== 'gone' && abs(o.x - e.x) < R + (isBall(o) ? ballR(o) : o.w) && abs(o.y - (isBall(o) ? ballR(o) : o.h / 2) - (e.y - R)) < R + (isBall(o) ? ballR(o) : o.h / 2)) { if (o.st === 'roll' && o.n > e.n) continue; if (o.st === 'roll') e.pops.push(...o.pops.slice(1)); absorb(S, e, o); }
    for (const q of S.pr) if (hypot(q.x - e.x, q.y - e.y + R) < R + 6) q.dead = 1; const b = S.boss; if (b && b.hp > 0 && abs(b.x - e.x) < b.w + R && e.y > b.y - b.h && e.y - 2 * R < b.y) { bossHit(S, 13 + e.n * 8); add(S, 1000 * (e.n + 1), b.x, b.y - b.h); burst(S, e); }
  }

  // ---- enemies
  const near = (S, x, y) => { let b = null, d = 1e9; for (const p of S.ps) if (!p.out && !p.dead) { const q = abs(p.x - x) + abs(p.y - y) * 1.3; if (q < d) { d = q; b = p; } } return b; };
  const shot = (S, x, y, vx, vy, o) => S.pr.push({ x, y, vx, vy, g: 0, r: 6, k: 'coal', t: 0, ...o });
  function enemy(S, e) {
    const d = EN[e.k], p = near(S, e.x, e.y), sp = d.sp * S.D.sp * (1 + S.ch * .03) * (e.mad ? 1.45 : 1); e.hit = max(0, e.hit - DT); e.a += DT; e.jet = max(0, (e.jet || 0) - DT); e.drop = max(0, (e.drop || 0) - DT);
    if (e.st === 'gone') { e.t -= DT; if (e.t <= 0) { e.st = 'walk'; e.t = 1; e.cd = rnd(3, 5); fx(S, 'poof', { x: e.x, y: e.y - 16 }); } return; }
    if (e.snow > 0) { e.vx = 0; e.jet = 0; e.st = 'walk'; e.melt -= DT; if (e.melt <= 0) { e.snow = max(0, e.snow - 1); e.melt = 1.1; } if (d.fly) e.y = min(13 * T, e.y + 30 * DT); else move(S, e, e.w, e.h); return; }
    e.t -= DT; e.cd -= DT; const dx = p ? p.x - e.x : 0, dy = p ? p.y - e.y : 0, face = sign(dx) || 1;
    if (e.k === 'b') { // the bulb: hovers overhead, flares, then dives at where you were
      if (e.st === 'tell') { e.vx *= .9; e.vy *= .9; if (e.t <= 0) { const a = Math.atan2(e.ty - e.y, e.tx - e.x), v = 310 * S.D.sp; e.st = 'act'; e.t = .6; e.vx = cos(a) * v; e.vy = sin(a) * v; fx(S, 'dash', { x: e.x, y: e.y }); } }
      else if (e.st === 'act') { if (e.t <= 0) { e.st = 'walk'; e.cd = rnd(2.2, 3.4); } }
      else if (p) { e.vx += (clamp(dx / 40, -1, 1) * sp - e.vx) * .03; e.vy += (clamp((dy - 100 + sin(e.a * 2) * 14) / 40, -1, 1) * sp - e.vy) * .04; e.dir = face; if (e.cd <= 0 && abs(dx) < 170 && abs(dy) < 190) { e.st = 'tell'; e.t = .6 / S.D.sp; e.tx = p.x; e.ty = p.y - 10; } }
      e.x = clamp(e.x + e.vx * DT, 16, W - 16); e.y = clamp(e.y + e.vy * DT, 40, 13 * T); return;
    }
    if (e.st === 'sink') { e.vx = 0; if (e.t <= 0 && e.gnd) { e.st = 'walk'; e.t = rnd(.9, 1.8); e.vy = -190; e.drop = .34; e.gnd = null; } move(S, e, e.w, e.h); return; } // shake, hop, then down through the ledge
    if (d.fly) { if (p) { e.vx += (clamp(dx, -1, 1) * sp - e.vx) * .02; e.vy += (clamp(dy + sin(e.a * 1.7) * 60, -1, 1) * sp * .7 - e.vy) * .03; e.dir = face; if (abs(dy) < 34 && abs(dx) < 120) { p.push = face * 85; e.blow = .1; } } e.blow = max(0, (e.blow || 0) - DT); e.x = clamp(e.x + e.vx * DT, 16, W - 16); e.y = clamp(e.y + e.vy * DT + sin(e.a * 4) * .3, 40, 13 * T); return; }
    if (e.st === 'tell') { e.vx = 0; if (e.t <= 0) { e.st = 'act'; if (e.k === 't') { for (const v of [90, 165]) shot(S, e.x, e.y - 30, e.dir * v, -430, { g: 900, k: 'toast', r: 7 }); e.t = .4; fx(S, 'toast', { x: e.x, y: e.y }); } if (e.k === 'k') { e.t = e.jet = .8; fx(S, 'steam', { x: e.x, y: e.y }); } if (e.k === 'i') { e.t = 1.1; fx(S, 'dash', { x: e.x, y: e.y }); } if (e.k === 'r') { for (const s of [-1, 1]) shot(S, e.x + s * 16, e.y - 9, s * 150, 0, { t: 4.4, r: 7 }); e.t = .4; fx(S, 'steam', { x: e.x, y: e.y }); } if (e.k === 'w') { fx(S, 'poof', { x: e.x, y: e.y - 16 }); const spots = []; for (let r = 3; r <= 13; r++) for (let c = 0; c < COLS; c++) if (stand(S, c, r) && S.ps.every((q) => q.out || hypot(q.x - c * T - 16, q.y - r * T) > 130)) spots.push([c, r]); const s = pick(spots); if (s) { e.x = s[0] * T + 16; e.y = s[1] * T; } e.st = 'gone'; e.t = .7; return; } } move(S, e, e.w, e.h); return; }
    if (e.st === 'act') { if (e.k === 'i') { e.vx = e.dir * 300 * S.D.sp; if (e.wall || !e.gnd) e.t = 0; } else e.vx = 0; if (e.t <= 0) { e.st = 'walk'; e.t = rnd(.5, 1.5); e.cd = rnd(2, 3.8); } move(S, e, e.w, e.h); return; }
    if (e.gnd) {
      const go = (st) => { e.st = 'tell'; e.t = st / S.D.sp; e.dir = face; e.vx = 0; }; if (p && e.cd <= 0) { if (e.k === 't' && abs(dy) < 110 && abs(dx) < 260) return go(.55); if (e.k === 'k' && abs(dy) < 30 && abs(dx) < 130) return go(.55); if (e.k === 'i' && abs(dy) < 20 && abs(dx) < 330) return go(.45); if (e.k === 'r' && abs(dy) < 30 && abs(dx) < 270) return go(.6); if (e.k === 'w') return go(.5); }
      const sink = () => { const c = floor(e.x / T); let r = round(e.y / T) + 1; while (r < 13 && tile(S, c, r) === '.') r++; e.st = 'sink'; e.t = .6 / S.D.sp; e.sy = r * T; e.vx = 0; };
      if (e.k === 'c') { if (e.land) { e.vx = 0; e.t = rnd(.3, .7) / S.D.sp; } else if (e.t <= 0) { const up = dy < -40 && random() < .7; e.dir = random() < .72 ? face : -face; e.vx = e.dir * sp * (up ? .5 : 1); e.vy = up ? -590 : -rnd(330, 450); if (dy > 60 && random() < .5 && e.y < 13 * T - 2) { e.vy = 0; sink(); } else e.gnd = null; } else e.vx = 0; }
      else { if (e.t <= 0) { e.t = rnd(.9, 2.2); const c = floor(e.x / T), r = round(e.y / T); let up = 0; for (let q = 1; q <= 3; q++) if (LEDGE.includes(tile(S, c, r - q)) && !solid(S, c, r - q - 1)) up = q; if (p && dy < -40 && up && random() < .6) { e.vy = -590; e.gnd = null; } else if (p && dy > 40 && e.y < 13 * T - 2 && LEDGE.includes(e.gnd) && random() < .5) sink(); else if (random() < .65) e.dir = face; e.rush = e.k === 'm' && random() < .3 ? 1 : 0; }
        if (e.wall) e.dir = -e.wall; else if (e.gnd && tile(S, floor((e.x + e.dir * (e.w + 2)) / T), round(e.y / T)) === '.' && !e.lift && !e.edge) { if (random() < .6) e.dir *= -1; e.edge = .5; } e.edge = max(0, (e.edge || 0) - DT); e.vx = e.dir * sp * (e.rush ? 1.9 : 1); if (e.vy < 0) e.vx *= .5; }
    } else if (e.k !== 'c' && e.vy > 0) e.vx *= .96; move(S, e, e.w, e.h);
  }
  function touch(S) {
    for (const p of S.ps) { if (p.out || p.dead || p.inv > 0) continue; const hit = (x, y, w, h) => abs(p.x - x) < p.w - 2 + w && p.y > y - h && p.y - p.h + 5 < y;
      for (const e of S.en) if (danger(e)) { if (hit(e.x, e.y, e.w - 3, e.h - 4)) { hurt(S, p, EN[e.k].name); break; } if (e.jet > 0 && e.jet < .72 && hit(e.x + e.dir * 56, e.y - 6, 44, 18)) { hurt(S, p, 'steam'); break; } }
      for (const q of S.pr) if (hit(q.x, q.y + q.r, q.r - 1, q.r * 2 - 2)) { hurt(S, p, q.k); q.dead = 1; } for (const c of S.cols) if (c.t > .95 && c.t < 1.6 && abs(p.x - c.x) < 20 + p.w - 3) hurt(S, p, 'burner');
      if (S.sun && hit(S.sun.x, S.sun.y + 13, 11, 24)) hurt(S, p, 'the Noon'); const b = S.boss; if (b && b.hp > 0 && !(b.safe > 0) && hit(b.x, b.y, b.w - 7, b.h - 10)) hurt(S, p, b.name); }
  }

  // ---- bosses: walk or fly through a list of acts
  function bossHit(S, n) { const b = S.boss; if (!b || b.hp <= 0) return; b.hp -= n; b.hit = .15; if (n > 5) { b.stun = 1.2; fx(S, 'bosshit', { x: b.x, y: b.y - b.h / 2 }); } if (b.hp <= 0) { b.dead = 0; S.pr = []; S.cols = []; for (const e of [...S.en]) { fx(S, 'burst', { x: e.x, y: e.y - 16, r: 16, n: 1, pops: [e.k] }); drop(S, 'pie', e.x, e.y - 8, 3000); } S.en = []; drop(S, 'heart', b.x, b.y - 30); add(S, 20000, b.x, b.y - b.h, 'COOLED OFF'); fx(S, 'bossdie', { x: b.x, y: b.y - b.h / 2 }); } }
  function boss(S) {
    const b = S.boss; if (!b) return; b.t += DT; b.hit = max(0, b.hit - DT); b.safe = b.stun > 0 || b.pose === 2 ? .8 : max(0, (b.safe || 0) - DT); b.mark = b.act === 'hop' && (b.at > .8 || !b.gnd) ? b.x + (b.done ? 0 : clamp((b.tx - b.x) * .68, -180, 180)) : b.act === 'swoop' && b.at > 3.2 ? b.tx : 0; if (b.hp <= 0) { b.dead += DT; if (b.mv === 'fly') b.y = min(13 * T, b.y + 90 * DT); return; } if ((b.stun = max(0, (b.stun || 0) - DT)) > 0) return;
    const p = near(S, b.x, b.y), rage = b.hp < b.max * .5, q = (rage ? 1.3 : 1) * (S.D.sp * .5 + .5), face = p ? sign(p.x - b.x) || 1 : b.dir, tx = p ? p.x : 320, ty = p ? p.y : 300, mx = b.x, my = b.y - b.h * .7;
    b.at -= DT * q; b.cd -= DT * q; b.vx = 0; b.pose = 0;
    if (!b.act && b.cd <= 0 && (b.gnd || b.mv === 'fly')) { b.act = b.acts[b.i++ % b.acts.length]; if (b.act === 'spawn' && S.en.length > (rage ? 2 : 1) + S.ps.length) b.act = 'aim'; b.at = b.act === 'charge' ? 2.4 : b.act === 'swoop' ? 4.6 : b.act === 'spiral' ? 2 : b.act === 'hop' ? 1.4 : 1.1; b.done = 0; b.dir = face; b.tx = clamp(tx, 50, W - 50); b.ty = ty; fx(S, 'tell', { x: b.x, y: b.y - b.h }); }
    const now = (t) => b.at < t && !b.done && (b.done = 1), end = () => { b.act = null; b.cd = b.gap; }, A = b.act;
    if (A) { b.pose = 1; if (A === 'hop') { if (now(.8)) { b.vy = -640; b.jx = clamp((b.tx - b.x) * .8, -210, 210); b.gnd = null; fx(S, 'jump', { x: b.x, y: b.y }); } b.vx = b.done ? b.jx : 0; if (b.done && b.gnd && b.at < .5) { fx(S, 'slam', { x: b.x, y: b.y }); if (rage && b.id) for (const s of [-1, 1]) shot(S, b.x + s * 30, b.y - 9, s * 170, 0, { k: 'coal', r: 7 }); end(); } if (b.at < -3) end(); }
      if (A.startsWith('lob')) { if (now(.5)) { const n = +A[3]; for (let i = 0; i < n; i++) shot(S, mx, my, (i - (n - 1) / 2) * 75 + (tx - mx) * .35, -rnd(380, 470), { g: 760, k: b.id === 0 ? 'tea' : 'coal', r: 7 }); fx(S, 'toast', {}); } if (b.at < 0) end(); }
      if (A === 'aim') { if (now(.5) || (rage && b.done === 1 && b.at < .2 && (b.done = 2))) { const a = Math.atan2(ty - 18 - my, tx - mx); for (const o of [-.26, 0, .26]) shot(S, mx, my, cos(a + o) * 140, sin(a + o) * 140, { k: 'coal', r: 7 }); fx(S, 'toast', {}); } if (b.at < -.1) end(); }
      if (A === 'ring') { if (now(.4)) { const o = random(); for (let i = 0; i < 9; i++) shot(S, mx, my, cos((i + o) / 9 * PI * 2) * 105, sin((i + o) / 9 * PI * 2) * 105, { k: 'coal', r: 7 }); fx(S, 'toast', {}); } if (b.at < 0) end(); }
      if (A === 'spiral') { b.sp = (b.sp || 0) - DT; if (b.at < 1.4 && b.at > .1 && b.sp <= 0) { b.sp = .16; b.an = (b.an || 0) + .5; for (const o of [0, PI]) shot(S, mx, my, cos(b.an + o) * 115, sin(b.an + o) * 115, { k: b.id === 5 ? 'suds' : 'coal', r: 7 }); if (now(1.4)) fx(S, 'toast', {}); } if (b.at < 0) end(); }
      if (A === 'cols') { if (now(.8)) for (const o of rage ? [-150, 0, 150] : [-90, 40]) S.cols.push({ x: clamp(tx + o + rnd(-14, 14), 24, W - 24), t: 0 }); if (b.at < -.7) end(); }
      if (A === 'charge') { if (b.at < 1.7) { b.vx = b.dir * 330 * q; if (now(1.7)) fx(S, 'dash', { x: b.x, y: b.y }); if (b.at < 1.5 && b.wall) { fx(S, 'slam', { x: b.x, y: b.y }); b.stun = .9; end(); } } if (b.at < 0) end(); }
      if (A === 'swoop') { if (b.at < 3.8) { const k = 3.8 - b.at; if (k < .8) { b.x += (b.tx - b.x) * .06; b.y += (min(13 * T - 2, b.ty) - b.y) * .08; } else if (k < 3) { b.pose = 2; b.y += (min(13 * T - 2, b.ty) - b.y) * .08; } else b.y += (94 - b.y) * .05; } if (b.at < 0) end(); }
      if (A === 'gale') { if (b.at < .9) for (const o of S.ps) if (!o.out && !o.dead) o.push = b.dir * 125; b.blow = .1; if (b.at < -.9) end(); }
      if (A === 'spawn') { if (now(.5)) { const n = (rage ? 2 : 1) + (S.ps.length > 1 ? 1 : 0) + (S.en.length ? 0 : 1); for (let i = 0; i < n; i++) { const e = foe(S, pick(b.minion.split('')), clamp(b.x + rnd(-50, 50), 30, W - 30), b.y - 20, { vy: -420, vx: rnd(-90, 90) }); e.cd = 2.2; fx(S, 'poof', { x: e.x, y: e.y - 16 }); } } if (b.at < 0) end(); }
    } else if (b.mv === 'ground' && b.gnd) { b.dir = face; b.vx = abs(tx - b.x) > 110 ? face * 30 * q : 0; }
    b.blow = max(0, (b.blow || 0) - DT); if (b.mv === 'fly') { if (A !== 'swoop') { b.x += (320 + sin(b.t * .55) * 210 - b.x) * .02; b.y += (94 + sin(b.t * 1.3) * 16 - b.y) * .03; } } else { move(S, b, b.w * .8, b.h - 6); }
  }

  // ---- one tick
  CS.step = (S, inp = []) => {
    if (S.over || S.won) return; S.t += DT;
    if (S.phase === 'intro') { S.pt -= DT; if (S.pt <= 0) S.phase = 'play'; else return; }
    S.lt += DT; const L = LEVELS[S.n]; S.wind = L.wind ? L.wind * sin(S.lt * .7) * (abs(sin(S.lt * .7)) > .35 ? 1 : 0) : 0;
    for (const l of S.lifts) { l.t += DT; const k = (1 - cos(l.t / l.s * PI * 2)) / 2, x = l.x0 + l.tx * k, y = l.y0 + l.ty * k; l.vx = (x - l.x) / DT; l.vy = (y - l.y) / DT; l.x = x; l.y = y; }
    S.ps.forEach((p, i) => player(S, p, S.bot || p.bot ? CS.think(S, p) : inp[i] || {}));
    for (const e of [...S.en]) if (S.en.includes(e)) isBall(e) ? ball(S, e) : enemy(S, e); boss(S);
    for (const q of S.pel) { q.t -= DT; q.vy += 520 * DT; q.x += (q.vx + S.wind * .6) * DT; q.y += q.vy * DT; if (q.t < 0) q.vy += 900 * DT; if (q.t < -.12 || q.x < 0 || q.x > W || q.y > 13 * T || solid(S, floor(q.x / T), floor(q.y / T))) { q.dead = 1; fx(S, 'splat', { x: clamp(q.x, 2, W - 2), y: min(q.y, 13 * T) }); continue; }
      const b = S.boss; if (b && b.hp > 0 && abs(q.x - b.x) < b.w && q.y > b.y - b.h && q.y < b.y) { q.dead = 1; bossHit(S, (b.stun > 0 || b.pose === 2 ? 1.2 : .5) * q.p); fx(S, 'splat', q); continue; } if (S.sun && hypot(q.x - S.sun.x, q.y - S.sun.y) < 22) { q.dead = 1; S.sun.stun = .5; S.sun.x += sign(q.vx) * 9; fx(S, 'splat', q); continue; }
      const z = S.pr.find((o) => hypot(o.x - q.x, o.y - q.y) < o.r + 7); if (z) { z.dead = q.dead = 1; add(S, 50); fx(S, 'fizz', z); continue; }
      const e = S.en.find((o) => o.st !== 'roll' && o.st !== 'gone' && abs(o.x - q.x) < o.w + 5 && q.y > o.y - o.h - 4 && q.y < o.y + 4); if (e) { q.dead = 1; fx(S, 'snow', q); if (e.st === 'ball') e.melt = min(6, e.melt + .5); else { e.snow += q.p; e.melt = 1.7; e.hit = .1; add(S, 10); if (e.snow >= EN[e.k].hp) pack(S, e); } } }
    S.pel = S.pel.filter((q) => !q.dead);
    for (const q of S.pr) { q.t += DT; q.vy += q.g * DT; q.x += q.vx * DT; q.y += q.vy * DT; if (q.x < -20 || q.x > W + 20 || q.y > 13 * T - 2 || q.y < -120 || q.t > 6) { q.dead = 1; if (q.y > 13 * T - 4) fx(S, 'fizz', q); } } S.pr = S.pr.filter((q) => !q.dead);
    for (const c of S.cols) { const was = c.t; c.t += DT; if (was < .95 && c.t >= .95) fx(S, 'steam', { x: c.x, y: 400 }); } S.cols = S.cols.filter((c) => c.t < 1.75);
    for (const it of S.items) { it.t += DT; it.vx *= it.gnd ? .8 : 1; if (it.k === 'coin') { it.vy = min(it.vy, 210); } move(S, it, it.w, it.h); if (it.t > 10) it.got = 1; } S.items = S.items.filter((i) => !i.got);
    if (S.phase === 'play') {
      touch(S); if (!S.boss && S.lt > CS.NOON && !S.sun) { S.sun = { x: 320, y: -20, stun: 0, t: 0 }; fx(S, 'sun'); } const s = S.sun; if (s) { s.t += DT; s.stun = max(0, s.stun - DT); const p = near(S, s.x, s.y); if (p && !s.stun) { const d = hypot(p.x - s.x, p.y - 16 - s.y) || 1, v = min(120, 44 + s.t * 1.2) * S.D.sp; s.x += (p.x - s.x) / d * v * DT; s.y += (p.y - 16 - s.y) / d * v * DT; } }
      if (S.boss ? S.boss.hp <= 0 : !S.en.length) { S.phase = 'clear'; S.pt = S.boss ? 5 : S.sweep ? 4.6 : 2.6; S.sun = null; S.pr = []; S.tb = S.boss ? 0 : max(0, floor(45 - S.lt)) * 100; if (S.tb) add(S, S.tb); fx(S, 'clear', { boss: !!S.boss }); }
    } else if (S.phase === 'clear') { S.pt -= DT; if (S.pt <= 0 && S.ps.some((p) => !p.dead)) { if (S.n + 1 >= LEVELS.length) { S.won = true; S.score += S.ps.reduce((a, p) => a + (p.out ? 0 : p.lives), 0) * 20000 * S.D.mul; fx(S, 'won'); } else enter(S, S.n + 1); } }
  };

  // ---- autopilot: used by the title screen, the preview clip and the automated check. Finds a route over the ledges, snows things up, kicks them.
  function moves(S, c, r) {
    const o = [], thru = (x, y) => x >= 0 && x < COLS && !solid(S, x, y), down = (x, y) => { while (y < 13 && tile(S, x, y) === '.') y++; return y; };
    for (const d of [-1, 1]) if (thru(c + d, r - 1)) o.push(stand(S, c + d, r) ? [c + d, r, 'walk'] : [c + d, down(c + d, r), 'walk']); if (r < 13 && LEDGE.includes(tile(S, c, r))) o.push([c, down(c, r + 1), 'drop']);
    for (let k = 0; k <= 3; k++) { let free = 1; for (let q = 1; q <= k + 1; q++) if (solid(S, c, r - q)) free = 0; if (!free) break; for (const s of [-1, 1]) for (let d = 0; d <= (k === 3 ? 1 : k === 2 ? 2 : 3); d++) { const x = c + s * d; if (!thru(x, r - k - 1)) break; if ((k || d > 1) && stand(S, x, r - k)) { o.push([x, r - k, 'jump']); } if (!k && stand(S, x, r) && d) break; } } return o;
  }
  CS.routes = (S, c, r) => { const from = new Map([[c + r * 32, null]]), q = [[c, r]]; for (let i = 0; i < q.length; i++) for (const m of moves(S, ...q[i])) { const id = m[0] + m[1] * 32; if (!from.has(id)) { from.set(id, [q[i], m]); q.push(m); } } return from; };
  CS.think = (S, p) => {
    const i = { }, B = p.b || (p.b = { was: 0, t: 0 }); if (p.dead || p.out) return i; B.t -= DT; const reach = 330 * p.c.range * (1 + p.mitt * .4) * .95;
    const foes = S.en.filter((e) => e.st !== 'gone' && e.st !== 'roll'), balls = foes.filter((e) => e.st === 'ball'); let g = null, best = 1e9; const cost = (o, k = 1) => (abs(o.x - p.x) + abs(o.y - p.y) * 2.2) * k;
    for (const e of foes) { const c = cost(e, e.st === 'ball' ? .5 : e.snow ? .7 : 1); if (c < best) { best = c; g = e; } } if (S.boss && S.boss.hp > 0 && !foes.length) g = { x: S.boss.x, y: S.boss.y - 20, boss: 1 }; if (S.phase === 'clear' || !g) g = S.items.reduce((a, b) => (b.gnd && (!a || cost(b) < cost(a)) ? b : a), null);
    const tap = (k) => { if (!B['l' + k]) i[k + 'p'] = 1; B['l' + k] = 2; }; for (const k of ['j', 'f']) B['l' + k] = max(0, (B['l' + k] || 0) - 1); if (p.vy < 0) i.j = 1;
    const face = (x) => { if (sign(x - p.x) !== p.dir) i[x > p.x ? 'r' : 'l'] = 1; };
    if (!p.inv && !S.god) { const thr = [...S.en.filter(danger).map((e) => [e.x, e.y - e.h / 2, e.vx]), ...S.pr.map((q) => [q.x, q.y, q.vx]), ...(S.sun ? [[S.sun.x, S.sun.y, 0]] : []), ...(S.boss && S.boss.hp > 0 && !(S.boss.safe > 0) ? [[S.boss.x - sign(S.boss.x - p.x) * S.boss.w, p.y - 16 > S.boss.y - S.boss.h && p.y - 34 < S.boss.y ? p.y - 16 : -999, S.boss.vx]] : []), ...S.en.filter((e) => e.st === 'tell' || e.jet > 0).map((e) => [e.x + e.dir * 50, e.y - 16, 0])].filter(([x, y]) => abs(x - p.x) < 50 && abs(y - p.y + 17) < 38).sort((a, b) => abs(a[0] - p.x) - abs(b[0] - p.x))[0], col = S.cols.find((c) => c.t < 1.6 && abs(c.x - p.x) < 36) || (S.boss && S.boss.mark && abs(S.boss.mark - p.x) < S.boss.w + 24 && { x: S.boss.mark });
      if (thr || col) { const x = thr ? thr[0] : col.x, away = x > p.x ? 'l' : 'r'; i[(away === 'l' && p.x < 30) ? 'r' : (away === 'r' && p.x > W - 30) ? 'l' : away] = 1; if (thr && (abs(x - p.x) < 40 || p.x < 40 || p.x > W - 40) && p.gnd) { i.j = 1; tap('j'); } B.path = null; return i; } if (p.gnd === '^' && hot(S)) { i.j = 1; tap('j'); } }
    if (!g) return i; if (p.ride) { if (p.ride.st === 'ball') { i.j = 1; tap('j'); i[p.x < 320 ? 'r' : 'l'] = 1; } return i; }
    const same = abs(g.y - p.y) < (EN[g.k]?.fly ? 26 : 14) || (g.boss && g.y - p.y < 60 && p.y - g.y < 130), adx = abs(g.x - p.x);
    if (g.st === 'ball' && same && adx < ballR(g) + p.w + 12) { face(g.x); if (sign(g.x - p.x) === p.dir) { if (g.melt < 5.3 || balls.length === foes.length) { tap('f'); if (S.boss && S.boss.y < p.y - 50) i.u = 1; } if (S.boss && sign(S.boss.x - p.x) !== p.dir && g.melt > 2 && p.gnd) { i.j = 1; i[p.dir > 0 ? 'r' : 'l'] = 1; } } return i; }
    if (g.st !== 'ball' && same && (g.k || g.boss) && !g.v && adx < reach + (g.boss ? 34 : 0)) { const cc = [round(p.x / T)]; let clear = true; for (let c = min(floor(p.x / T), floor(g.x / T)); c <= max(floor(p.x / T), floor(g.x / T)); c++) if (solid(S, c, floor((p.y - 20) / T))) clear = false; if (clear) { face(g.x); i.f = 1; if (g.boss && g.y < p.y - 50) i.u = 1; if (adx < 60 && !g.snow && !p.inv && !S.god && p.x > 40 && p.x < W - 40) i[g.x > p.x ? 'l' : 'r'] = 1, i.f = sign(g.x - p.x) === p.dir ? 1 : 0; return i; } }
    // walk the route, one hop at a time
    if (p.gnd && !p.lift) { const c = clamp(floor(p.x / T), 0, 19), r = round(p.y / T); if (!B.path || B.t <= 0 || !B.hop || (c === B.hop[0] && r === B.hop[1])) { const rt = CS.routes(S, c, r); let goal = null, gb = 1e9; for (const id of rt.keys()) { const gc = id % 32, gr = id >> 5, x = gc * T + 16, y = gr * T, q = abs(y - g.y) * 3 + abs(abs(x - g.x) - (g.v || g.st === 'ball' ? 0 : g.boss ? 125 : 70)); if (q < gb) { gb = q; goal = id; } } let s = goal, hop = null; while (rt.get(s)) { hop = rt.get(s); s = hop[0][0] + hop[0][1] * 32; } B.hop = hop && hop[1]; B.path = 1; B.t = .5; B.from = [c, r]; }
      const h = B.hop; if (!h) { if (adx > 6) i[g.x > p.x ? 'r' : 'l'] = 1; if (random() < .01) { i.j = 1; tap('j'); } return i; } const x = h[0] * T + 16, mid = B.from[0] * T + 16; if (h[2] === 'jump') { if (abs(p.x - mid) > 7) i[mid > p.x ? 'r' : 'l'] = 1; else { i.j = 1; tap('j'); B.t = 1.2; if (h[0] !== B.from[0]) i[x > p.x ? 'r' : 'l'] = 1; } } else if (h[2] === 'drop') { i.d = 1; tap('j'); } else i[x > p.x ? 'r' : 'l'] = 1; }
    else if (p.lift) { if (random() < .04) { i.j = 1; tap('j'); } i[g.x > p.x ? 'r' : 'l'] = 1; } else if (B.hop) { const x = B.hop[0] * T + 16, up = B.hop[2] === 'jump' && p.vy < 0 && p.y > B.hop[1] * T + 30; if (abs(x - p.x) > 5 && !(up && solid(S, floor((p.x + sign(x - p.x) * 14) / T), floor((p.y - 10) / T)))) i[x > p.x ? 'r' : 'l'] = 1; }
    return i;
  };
})();
