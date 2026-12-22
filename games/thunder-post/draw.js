// Everything on the 448 x 640 playfield, HUD included. Sprites come from atlas.js (made in Blender by scripts/thunder-post-art).
(() => {
  const { W, H, PILOTS, EN, PART } = TP, { sin, cos, PI, max, min, random, floor, atan2, abs } = Math, TAU = PI * 2, R = TP.R = { fx: [], words: [], t: 0 };
  let cv, g, K = 2; const pages = [], white = [], black = [], bg = [], F = () => TPA.f;
  const img = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  R.load = async (canvas) => {
    cv = canvas; g = cv.getContext('2d', { alpha: false }); const P = await Promise.all(Array.from({ length: TPA.pages }, (_, i) => img(`img/a${i}.webp`)));
    for (const p of P) { pages.push(p); for (const [arr, c] of [[white, '#fff'], [black, '#0a0814']]) arr.push(mk(p.width >> 1, p.height >> 1, (x, w, h) => { x.drawImage(p, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, w, h); })); } bake();
  };
  R.bg = (n) => bg[n] || (bg[n] = new Image(), bg[n].src = `img/bg${n}.webp`, bg[n]);
  R.size = (k) => { K = k; cv.width = Math.round(W * k); cv.height = Math.round(H * k); };
  // spr(name, x, y, { s: scale, r: rotation, a: alpha, f: flash 0-1, sh: draw as shadow })
  function spr(n, x, y, o = {}) {
    const q = F()[n]; if (!q) return; const [p, sx, sy, w, h, ox, oy] = q, s = (o.s || 1) / 2; if (o.a !== undefined) g.globalAlpha = o.a; const rot = o.r || o.fx; if (rot) { g.save(); g.translate(x, y); g.rotate(o.r || 0); if (o.fx) g.scale(o.fx, 1); x = y = 0; }
    if (o.sh) g.drawImage(black[p], sx / 2, sy / 2, w / 2, h / 2, x - ox * s, y - oy * s, w * s, h * s); else g.drawImage(pages[p], sx, sy, w, h, x - ox * s, y - oy * s, w * s, h * s);
    if (o.f) { g.globalAlpha = (o.a ?? 1) * o.f; g.drawImage(white[p], sx / 2, sy / 2, w / 2, h / 2, x - ox * s, y - oy * s, w * s, h * s); g.globalAlpha = o.a ?? 1; }
    if (rot) g.restore(); if (o.a !== undefined) g.globalAlpha = 1;
  }
  const tw = (s, k) => { let w = 0; for (const c of s) w += c === ' ' ? 13 : F()['g' + c]?.[3] - 3 || 0; return w * k; };
  function text(s, x, y, size = 11, al = 0, a) {   // y is the baseline, size the capital height; al 0 left, .5 centre, 1 right
    s = String(s).toUpperCase(); const k = size / 35; x -= tw(s, k) * al; if (a !== undefined) g.globalAlpha = a; for (const c of s) { const q = F()['g' + c]; if (!q) { x += 13 * k; continue; } g.drawImage(pages[q[0]], q[1], q[2], q[3], q[4], x, y - q[6] * k, q[3] * k, q[4] * k); x += (q[3] - 3) * k; } if (a !== undefined) g.globalAlpha = 1;
  }
  R.text = text;

  // ---- baked glows and bullets
  const B = {};
  function bake() {
    const rad = (n, w, st) => (B[n] = mk(w, w, (x) => { const q = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); st.forEach(([p, c]) => q.addColorStop(p, c)); x.fillStyle = q; x.fillRect(0, 0, w, w); }));
    rad('glow', 64, [[0, 'rgba(255,240,190,1)'], [.3, 'rgba(255,170,60,.6)'], [1, 'rgba(255,80,10,0)']]); rad('cool', 64, [[0, 'rgba(230,255,255,1)'], [.3, 'rgba(90,200,255,.6)'], [1, 'rgba(20,80,255,0)']]); rad('pink', 64, [[0, 'rgba(255,240,250,1)'], [.35, 'rgba(255,110,190,.6)'], [1, 'rgba(200,20,140,0)']]); rad('violet', 64, [[0, 'rgba(250,240,255,1)'], [.35, 'rgba(170,110,255,.6)'], [1, 'rgba(90,30,220,0)']]);
    const puff = (n, cols) => (B[n] = mk(96, 96, (x) => { for (let i = 0; i < 46; i++) { const a = random() * TAU, d = random() ** .6 * 28, r = 8 + random() * 14, px = 48 + cos(a) * d, py = 48 + sin(a) * d, c = cols[min(cols.length - 1, floor(d / 28 * cols.length + random() * .7))], q = x.createRadialGradient(px - r * .2, py - r * .3, 0, px, py, r); q.addColorStop(0, c + 'dd'); q.addColorStop(.65, c + '88'); q.addColorStop(1, c + '00'); x.fillStyle = q; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); } }));
    for (let i = 0; i < 3; i++) { puff('fire' + i, ['#fffbe0', '#ffd54a', '#ff9420', '#e4501a']); puff('ember' + i, ['#ffb040', '#e2571c', '#8a2f18', '#4a2420']); puff('smoke' + i, ['#6b6468', '#4c464e', '#37323c']); }
    const bul = (n, w, h, cols, round) => (B[n] = mk(w * 4, h * 4, (x) => { x.scale(4, 4); const l = (i, c) => { x.fillStyle = c; x.beginPath(); round ? x.arc(w / 2, h / 2, w / 2 - i, 0, TAU) : x.ellipse(w / 2, h / 2, w / 2 - i, h / 2 - i, 0, 0, TAU); x.fill(); }; cols.forEach(([i, c]) => l(i, c)); }));
    bul('b0', 17, 10.5, [[0, '#7a1408'], [1, '#ff5a14'], [2.2, '#ffa62a'], [3.4, '#fff6c8']]); bul('b1', 20, 7.5, [[0, '#0a2278'], [.8, '#2f7bff'], [1.8, '#8fe0ff'], [2.6, '#ffffff']]); bul('b2', 24, 24, [[0, '#5a0638'], [1.4, '#ff2f8e'], [4.5, '#ff8cc4'], [7.5, '#fff0f8']], 1); bul('b3', 11.5, 11.5, [[0, '#6a3400'], [1.1, '#ffb71f'], [2.4, '#fff0a0'], [3.6, '#e88a10'], [4.4, '#fffbe0']], 1);
    B.bolt = mk(28, 72, (x) => { x.scale(2, 2); x.lineJoin = 'round'; const p = () => { x.beginPath(); for (const [a, b] of [[9, 1], [3, 19], [7, 18], [4, 35], [12, 14], [8, 15]]) x.lineTo(a, b); x.closePath(); }; p(); x.strokeStyle = '#1c4a8a'; x.lineWidth = 2.5; x.stroke(); x.fillStyle = '#d8f3ff'; x.fill(); x.fillStyle = '#ffffff'; x.fillRect(6.5, 8, 2, 12); });
    const nee = (n, a, b) => (B[n] = mk(20, 72, (x) => { x.scale(2, 2); const e = (w, h, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(5, 18, w, h, 0, 0, TAU); x.fill(); }; e(4.6, 17.5, a); e(3, 16, b); e(1.5, 13, '#fff'); })); nee('needle', '#067a6c', '#4df0d2'); nee('claw', '#4a1ca8', '#b48cff');
    B.crane = mk(56, 56, (x) => { x.scale(2, 2); x.translate(14, 14); x.lineJoin = 'round'; const t = (c, ...p) => { x.beginPath(); p.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fillStyle = c; x.fill(); }; x.beginPath(); [[12, 0], [-10, -10], [-5, 0], [-10, 10]].forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.strokeStyle = '#0c5a52'; x.lineWidth = 2.5; x.stroke(); t('#ffffff', [12, 0], [-10, -10], [-5, 0]); t('#a9efe2', [12, 0], [-10, 10], [-5, 0]); });
    B.dump = mk(48, 48, (x) => { x.scale(2, 2); x.fillStyle = '#5a2f14'; x.beginPath(); x.arc(12, 12, 11, 0, TAU); x.fill(); const q = x.createRadialGradient(9, 8, 1, 12, 12, 11); q.addColorStop(0, '#fffdf0'); q.addColorStop(1, '#e9bf7c'); x.fillStyle = q; x.beginPath(); x.arc(12, 12, 9.6, 0, TAU); x.fill(); x.strokeStyle = '#b57b3c'; x.lineWidth = 1.2; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(12, 5); x.quadraticCurveTo(12 + i * 3, 7, 12 + i * 3.4, 13); x.stroke(); } });
    B.yarn = mk(72, 72, (x) => { x.scale(2, 2); x.fillStyle = '#7a0f4a'; x.beginPath(); x.arc(18, 18, 17, 0, TAU); x.fill(); x.fillStyle = '#ff5fae'; x.beginPath(); x.arc(18, 18, 15.4, 0, TAU); x.fill(); x.save(); x.clip(); x.lineWidth = 1.5; for (let i = -4; i < 5; i++) { x.strokeStyle = i % 2 ? '#ffb1d8' : '#d42f86'; x.beginPath(); x.ellipse(18 + i * 4, 18, 9, 18, .6, 0, TAU); x.stroke(); } x.restore(); });
    B.cloud = mk(256, 160, (x) => { for (let i = 0; i < 60; i++) { const px = 40 + random() * 176, py = 50 + random() * 60, r = 18 + random() * 34, q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(px - r, py - r, r * 2, r * 2); } });
    B.stripe = mk(64, 32, (x) => { x.fillStyle = '#f6efe0'; x.fillRect(0, 0, 64, 32); x.fillStyle = '#d6322b'; for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(o, 32); x.lineTo(o + 32, 0); x.lineTo(o + 64, 0); x.lineTo(o + 32, 32); x.fill(); } });
  }
  const im = (n, x, y, w, h = w, r, a) => { if (a !== undefined) g.globalAlpha = max(0, a); if (r) { g.save(); g.translate(x, y); g.rotate(r); g.drawImage(B[n], -w / 2, -h / 2, w, h); g.restore(); } else g.drawImage(B[n], x - w / 2, y - h / 2, w, h); if (a !== undefined) g.globalAlpha = 1; };
  const add = (f) => { g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = 'source-over'; };

  // ---- effects fed by the rules
  const part = (o) => R.fx.length < 420 && R.fx.push({ t: 0, vx: 0, vy: 0, r: random() * TAU, vr: 0, ...o });
  R.event = (e, S) => {
    if (e.k === 'boom') {
      const n = min(16, 4 + e.r / 7 | 0); part({ k: 'glow', x: e.x, y: e.y, s: e.r * 4, d: .2 });
      for (let i = 0; i < n; i++) { const a = random() * TAU, d = random() * e.r * .75; part({ k: 'fire', v: random() * 3 | 0, x: e.x + cos(a) * d, y: e.y + sin(a) * d, vx: cos(a) * 26, vy: sin(a) * 26 - 12, s: e.r * (.8 + random() * .7), d: .4 + random() * .35, w: random() * (e.big ? .28 : .08), vr: random() - .5 }); }
      for (let i = 0; i < n; i++) { const a = random() * TAU, v = 80 + random() * 200; part({ k: 'chip', x: e.x, y: e.y, vx: cos(a) * v, vy: sin(a) * v, s: 2 + random() * 4, d: .5 + random() * .4, vr: 12, c: ['#ffcf5a', '#b9793a', '#d6322b', '#8d97a6'][random() * 4 | 0] }); }
      if (e.big) part({ k: 'ring', x: e.x, y: e.y, s: e.r * 2.6, d: .45 });
    } else if (e.k === 'spark') for (let i = 0; i < 2; i++) part({ k: 'chip', x: e.x, y: e.y, vx: random() * 160 - 80, vy: 40 + random() * 90, s: 2, d: .16, c: '#fff2b0' }), part({ k: 'glow', x: e.x, y: e.y, s: 26, d: .08 });
    else if (e.k === 'puff') part({ k: 'pix', x: e.x, y: e.y, vy: -30, s: 9, d: .35 }); else if (e.k === 'graze') part({ k: 'chip', x: e.x, y: e.y, vx: random() * 80 - 40, vy: -60, s: 2.5, d: .3, c: '#fff' });
    else if (e.k === 'num') R.words.push({ s: e.v, x: e.x, y: e.y, t: 0, d: .9, z: 9 }); else if (e.k === 'stamp') R.words.push({ s: e.mint ? (e.c > 1 ? e.c + ' MINT ' : 'MINT ') + e.v : e.v, x: e.x, y: e.y - 14, t: 0, d: .8, z: e.mint ? 9.5 : 7 });
    else if (e.k === 'pow') R.words.push({ s: e.b ? 'BOMB' : e.full ? 'FULL POWER' : 'POWER UP', x: e.x, y: e.y - 34, t: 0, d: .9, z: 10 }); else if (e.k === 'word') R.words = R.words.filter((w) => w.y > 300 || !w.big), R.words.push({ s: e.s, x: W / 2, y: 262, t: 0, d: 1.7, z: 17, big: 1 }, { s: '+' + e.v, x: W / 2, y: 286, t: 0, d: 1.7, z: 12, big: 1 }); else if (e.k === 'extend') R.words.push({ s: 'EXTRA PLANE!', x: W / 2, y: 330, t: 0, d: 1.8, z: 15, big: 1 });
    else if (e.k === 'bump') part({ k: 'ring', x: e.x, y: e.y, s: 60, d: .25 });
  };
  function effects(dt) {
    for (const p of R.fx) { if (p.w > 0) { p.w -= dt; continue; } p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; const u = p.t / p.d; if (u >= 1) continue;
      if (p.k === 'fire') { const s = p.s * (.45 + u * .75), y = p.y - u * 8; im((u < .45 ? 'fire' : u < .7 ? 'ember' : 'smoke') + p.v, p.x, y, s * 1.5, s * 1.5, p.r, u < .7 ? 1 : (1 - u) * 2.6); if (u < .4) add(() => im('glow', p.x, y, s * 1.8, s * 1.8, 0, .45)); }
      else if (p.k === 'chip') { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = 1 - u * u; g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); g.restore(); }
      else if (p.k === 'ring') { g.globalAlpha = 1 - u; g.strokeStyle = '#fff3c4'; g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.arc(p.x, p.y, p.s * (.2 + .8 * (1 - (1 - u) ** 2)), 0, TAU); g.stroke(); g.globalAlpha = 1; }
      else if (p.k === 'glow') add(() => im('glow', p.x, p.y, p.s * (1 + u), p.s * (1 + u), 0, 1 - u)); else if (p.k === 'pix') add(() => im('glow', p.x, p.y, p.s * 2 * (1 - u) + 4, undefined, 0, 1 - u)); }
    R.fx = R.fx.filter((p) => p.t < p.d);
  }

  // ---- world
  function ground(S) {
    const n = S.order[S.idx], b = R.bg(n), sway = (S.p.x / W - .5) * -34, w = W + 48, x = -24 + sway; g.fillStyle = ['#17607a', '#a4582f', '#6b6a30', '#2f6ba3', '#b4cbe0', '#2d1a2c'][n]; g.fillRect(0, 0, W, H);
    if (b.complete && b.naturalWidth) { const h = b.naturalHeight / b.naturalWidth * w, o = S.scroll % h; g.drawImage(b, x, o, w, h); g.drawImage(b, x, o - h + .5, w, h); }
    if (n !== 5) for (let i = 0; i < 4; i++) { const p = (S.scroll * (1.5 + i * .16) + i * 260) % 980; im('cloud', (i * 173 + 60) % W + sway * 2.2, p - 160, 330, 210, 0, n === 3 ? .8 : .42); }
  }
  const SH = [26, 44];
  function airShadow(S, n, x, y, o) { if (TP.STAGES[S.order[S.idx]].shadow) spr(n, x + SH[0], y + SH[1], { ...o, f: 0, sh: 1, a: .26, s: (o?.s || 1) * .86 }); }
  function rotor(x, y, r, a = .5) { g.save(); g.translate(x, y); g.scale(1, .82); g.rotate(R.t * 34); g.globalAlpha = a; g.fillStyle = '#dfe8f0'; for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -.22, .22); g.fill(); } g.globalAlpha = a * .28; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
  const head = (S, x, y, f) => { const a = atan2(S.p.y - y, S.p.x - x), i = ((Math.round((PI / 2 - a) / (TAU / 16)) % 16) + 16) % 16; spr('thead_' + i, x, y - 6, { f }); };
  function enemy(S, e) {
    const T = EN[e.type], f = e.hit > 0 ? (T.big ? (floor(R.t * 24) % 2 ? .25 : 0) : .5) : 0; let r = 0; if (e.mv === 'dive' && e.va !== undefined) r = (e.va - PI / 2) * .7; if (/^sw/.test(e.mv)) r = sin(e.a * 1.7) * .25 * (e.mv === 'swL' ? -1 : 1);
    if (e.type === 'tbase') { spr('tbase', e.x, e.y, { f }); return head(S, e.x, e.y, f); } if (e.type === 'tank') { spr('tank', e.x, e.y, { f }); return head(S, e.x, e.y, f); }
    if (e.type === 'boat') { g.globalAlpha = .35; g.fillStyle = '#eafcff'; g.beginPath(); g.ellipse(e.x, e.y - 40, 9, 26 + sin(R.t * 8) * 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1; spr('boat', e.x, e.y, { f }); return head(S, e.x, e.y + 8, f); }
    const hang = e.type === 'moth' ? 1 + sin(R.t * 14 + e.i) * .07 : 0; spr(e.type, e.x, e.y, { f, r, fx: hang || undefined });
    if (e.type === 'gyro') rotor(e.x, e.y - 12, 32); if (e.type === 'ticket') for (const s of [-1, 1]) rotor(e.x + s * 30, e.y - 8, 11, .6); if (T.big && e.hp < e.max * .4 && random() < .25) part({ k: 'fire', v: 2, x: e.x + random() * 40 - 20, y: e.y, vy: -50, s: 16, d: .5 });
    if (T.big) { const w = T.r * 1.3; g.fillStyle = '#0008'; g.fillRect(e.x - w / 2 - 1, e.y - T.r - 16, w + 2, 5); g.fillStyle = '#ffb02a'; g.fillRect(e.x - w / 2, e.y - T.r - 15, w * max(0, e.hp / e.max), 3); }
  }
  const NM = [1.05, 1.0, 1.05, 1.08, 1.1, 1.12];
  function bossDraw(S, pass) {
    const b = S.boss; if (!b) return; const s = NM[b.n], f = b.hit > 0 ? (floor(R.t * 24) % 2 ? .2 : 0) : b.change ? .5 + .4 * sin(R.t * 40) : 0, pn = (p) => `b${b.n}${p.s < 0 ? 'L' : 'R'}`, under = [1, 2, 3].includes(b.n);
    const parts = (sh) => { for (const p of b.parts) if (p.hp > 0) { const [ox, oy] = PART[b.n][0], w = b.n === 0 ? sin(R.t * 2 + p.s) * 8 : b.n === 5 ? sin(R.t * 1.6 + p.s) * 5 : 0, o = { s, f: p.hit > 0 && floor(R.t * 24) % 2 ? .25 : 0, r: b.n === 2 ? p.s * sin(R.t * 2.4) * .1 : 0 }; const ax = b.n === 2 ? 34 : ox, ay = b.n === 2 ? -16 : oy; sh ? airShadow(S, pn(p), b.x + p.s * ax, b.y + ay + w, o) : spr(pn(p), b.x + p.s * ax, b.y + ay + w, o); } };
    if (pass) { airShadow(S, `b${b.n}${b.form ? 'b' : 'a'}`, b.x, b.y, { s }); parts(1); return; }
    if (under) parts(); spr(`b${b.n}${b.form ? 'b' : 'a'}`, b.x, b.y, { s, f }); if (!under) parts();
    if (b.n === 4 && !b.form) { spr('b4L', b.x, b.y, { r: b.spin, f }); spr('b4L', b.x, b.y, { r: -b.spin * 1.4, s: .66, f }); }
    if (TP.isOpen(b)) add(() => im(b.n === 4 ? 'cool' : 'glow', b.x, b.y - 4, 88 + sin(R.t * 12) * 14, undefined, 0, .55)); if (b.hp < b.max * .45 && random() < .3) part({ k: 'fire', v: 1, x: b.x + random() * 100 - 50, y: b.y + random() * 50 - 30, vy: -60, s: 20, d: .6 });
  }
  function plane(S) {
    const p = S.p, id = PILOTS[S.pilot].id; if (p.dead) return; const k = Math.round(p.bank) + 2, bl = p.inv > 0 && !S.strike && floor(R.t * 16) % 2; airShadow(S, `p_${id}_${k}`, p.x, p.y, {});
    add(() => { const fl = 13 + random() * 7; if (id === 'mittens') for (const s of [-1, 1]) im('cool', p.x + s * 13, p.y + 32, 13, fl * 2.2); else if (id === 'bruno') for (const s of [-1, 1]) im('glow', p.x + s * 36, p.y + 20, 12, fl * 1.7); else im(id === 'juno' ? 'cool' : 'glow', p.x, p.y + 36, 10, fl * 1.5, 0, .7); });
    const spin = S.strike && id === 'pip' ? S.strike.t * 38 : 0; spr(`p_${id}_${k}`, p.x, p.y, { a: bl ? .45 : 1, r: spin || undefined, f: p.stun > 0 ? .4 : 0 }); if (id === 'pip' && !spin) rotor(p.x + p.bank * 3, p.y - 26, 15, .55);
    if (p.bar >= 1) add(() => im(['', 'cool', 'glow', 'pink'][floor(p.bar)], p.x, p.y, 74 + sin(R.t * 9) * 5, undefined, 0, .13 + p.bar * .05)); g.fillStyle = '#fff'; g.strokeStyle = '#d6322b'; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, 3, 0, TAU); g.fill(); g.stroke();
  }
  function shots(S) {
    for (const s of S.shots) { const a = atan2(s.vy, s.vx); g.globalAlpha = s.super ? 1 : .78; if (s.k === 'bolt') im('bolt', s.x, s.y, 14, 36, a + PI / 2); else if (s.k === 'needle' || s.k === 'claw') im(s.k, s.x, s.y, 10, 36, a + PI / 2); else if (s.k === 'crane') { s.big && add(() => im('cool', s.x, s.y, 40, 40, 0, .5)); im('crane', s.x, s.y, s.big ? 28 : 18, s.big ? 28 : 18, a); } else if (s.k === 'dump') im('dump', s.x, s.y, 22, 22, s.t * 9); else if (s.k === 'yarn') { add(() => im('pink', s.x, s.y, 62, 62, 0, .5)); im('yarn', s.x, s.y, 36, 36, s.t * 12); } else if (s.k === 'comet') { add(() => { im('cool', s.x, s.y + 34, 70, 170, 0, .75); im('cool', s.x, s.y, 100, 100); }); im('bolt', s.x, s.y, 44, 112, 0); } } g.globalAlpha = 1;
    const p = S.p, b = S.beam; if (b) add(() => { const w = b.w * (1 + sin(R.t * 50) * .08), q = g.createLinearGradient(p.x - w, 0, p.x + w, 0); q.addColorStop(0, 'rgba(255,120,30,0)'); q.addColorStop(.3, 'rgba(255,190,90,.75)'); q.addColorStop(.5, 'rgba(255,255,240,1)'); q.addColorStop(.7, 'rgba(255,190,90,.75)'); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.fillRect(p.x - w, 0, w * 2, p.y - 30); im('glow', p.x, p.y - 32, w * 3.4); for (let i = 0; i < 5; i++) im('glow', p.x + sin(R.t * 20 + i * 2) * w * .7, (p.y - 30) * ((i / 5 + R.t * -2.4 % 1 + 1) % 1), w * .8, w * 1.8, 0, .6); });
    if (S.strike) { const u = S.strike.t / .34, me = PILOTS[S.pilot], r = me.strikeR; g.lineCap = 'round'; add(() => {
      if (me.id === 'pip') for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(${150 + i * 40},220,255,${1 - u})`; g.lineWidth = 12 - i * 3; g.beginPath(); g.arc(p.x, p.y, r * (.6 + i * .17), u * 14 + i * 2, u * 14 + i * 2 + 3.4); g.stroke(); }
      if (me.id === 'juno') { g.fillStyle = `rgba(120,255,225,${.7 * (1 - u)})`; g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y - 10, r * 1.3, -PI + .25, -PI + .25 + (PI - .5) * min(1, u * 2.2)); g.fill(); g.strokeStyle = `rgba(255,255,255,${1 - u})`; g.lineWidth = 4; g.stroke(); }
      if (me.id === 'mittens') for (let i = -1; i < 2; i++) { g.strokeStyle = `rgba(${220 - i * 20},170,255,${1 - u * .8})`; g.lineWidth = 9 * (1 - abs(u - .4)); g.beginPath(); g.moveTo(p.x - r * .8 + i * 22, p.y - r * 1.35 + i * 6); g.quadraticCurveTo(p.x + 24 + i * 22, p.y - r, p.x - r * .8 + r * 1.7 * min(1, u * 2.4) + i * 16, p.y - r * 1.35 + r * 1.4 * min(1, u * 2.4)); g.stroke(); } });
      if (me.id === 'bruno') { g.save(); g.translate(p.x, p.y - 16); g.rotate(-1.9 + min(1, u * 1.8) * 1.9); g.lineWidth = 12; g.strokeStyle = '#3a1c10'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * .95); g.stroke(); g.lineWidth = 8; g.strokeStyle = '#d99a4a'; g.stroke(); g.fillStyle = '#3a1c10'; g.beginPath(); g.arc(0, -r * 1.15, 27, 0, TAU); g.fill(); g.fillStyle = '#e4a550'; g.beginPath(); g.arc(0, -r * 1.15, 23, 0, TAU); g.fill(); g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(-6, -r * 1.15 - 6, 9, 0, TAU); g.fill(); g.restore(); if (u > .5) add(() => im('glow', p.x, p.y - r * 1.2, 150 * (u + .3), undefined, 0, 1.4 - u)); } }
  }
  function bombDraw(S) {
    const b = S.bomb, t = b.t, me = b.id, q = Math.sin(min(1, t / 2.3) * PI); g.globalAlpha = .45 * min(1, q * 2); g.fillStyle = { pip: '#1a1240', juno: '#063a44', bruno: '#4a1604', mittens: '#2a0c4a' }[me]; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    if (me === 'pip') add(() => { for (let i = 0; i < 5; i++) { const s = floor(t * 9) * 7 + i * 13; let x = (s * 97) % W, y = -10; g.strokeStyle = i % 2 ? '#ffe98a' : '#bfe2ff'; g.lineWidth = 3 + i; g.beginPath(); g.moveTo(x, y); for (let j = 0; y < H * .86; j++) { x += ((s * 31 + j * 71) % 60) - 30; y += 36 + (s + j * 17) % 30; g.lineTo(x, y); } g.stroke(); im('glow', x, y, 150); } });
    if (me === 'juno') for (let i = 0; i < 9; i++) { const u = t * 1.15 - i * .11, y = H + 90 - u * 760, x = W / 2 + ((i % 3) - 1) * 135 + sin(u * 5 + i) * 20; if (y > -120 && y < H + 100) { add(() => im('cool', x, y + 20, 190, 240, 0, .6)); spr('p_juno_2', x, y, { s: 2.1 }); } }
    if (me === 'bruno') { for (let i = 0; i < 26; i++) { const u = (t * .9 + i * .137) % 1; im('smoke' + i % 3, (i * 83) % W + sin(t * 4 + i) * 20, H - u * H * 1.1, 130 + u * 90, undefined, i, .35 * q); add(() => im('glow', (i * 131) % W, H - u * H * 1.2, 120, undefined, 0, .4 * q)); } spr('p_bruno_2', W / 2, H * .62 - sin(min(1, t) * PI / 2) * 120, { s: 3.4, r: sin(t * 22) * .07 }); }
    if (me === 'mittens') { const k = floor(t / .55), u = t % .55 / .55, x = [130, 320, 200, 300, 224][k % 5], y = [220, 170, 330, 300, 220][k % 5], s = 1 + max(0, .35 - u) * 4; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = min(1, 2 - u * 2) * (t > 2.1 ? 0 : 1); const c = (a, d, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(a, d, r, 0, TAU); g.fill(); }; for (const [o, m, n] of [[5, '#4a1e08', '#4a1e08'], [0, '#f0953a', '#ffb0bc']]) { c(0, 30, 70 + o, m); for (const [a, d] of [[-62, -34], [-22, -66], [24, -66], [64, -34]]) c(a, d, 28 + o, m); if (!o) { c(0, 36, 36, n); for (const [a, d] of [[-62, -34], [-22, -66], [24, -66], [64, -34]]) c(a, d, 14, n); } } g.restore(); g.globalAlpha = 1; if (u < .3) add(() => im('pink', x, y, 460, undefined, 0, .9 - u * 3)); }
    if (t < .18) { g.globalAlpha = 1 - t / .18; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  function hud(S, best) {
    const p = S.p, me = PILOTS[S.pilot]; const q = g.createLinearGradient(0, 0, 0, 46); q.addColorStop(0, 'rgba(10,8,20,.62)'); q.addColorStop(1, 'rgba(10,8,20,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 46);
    text('PTS', 10, 21, 8); text(S.score, 38, 22, 13); text(`${S.loop ? 'O' + S.loop : 'STAGE'} ${S.idx + 1}`, W / 2, 20, 9, .5); text('TOP ' + max(best, S.score), W - 44, 20, 9, 1);
    for (let i = 0; i < min(6, S.lives); i++) spr(`p_${me.id}_2`, 20 + i * 24, 40, { s: .36 });
    if (S.chain > 1) { spr('stamp_0', W - 74, 44, { s: .6 }); text('x' + S.chain, W - 58, 49, 11); }
    // power gauge: three brass-framed levels of eight cells
    const x = 10, y = H - 26, n = floor(p.bar); g.fillStyle = '#140d18e8'; g.beginPath(); g.roundRect(x - 3, y - 4, 188, 22, 6); g.fill(); g.strokeStyle = '#c8923a'; g.lineWidth = 2; g.stroke();
    for (let i = 0; i < 24; i++) { const on = p.bar * 8 > i, l = i / 8 | 0; g.fillStyle = on ? (n >= 3 && floor(R.t * 10) % 2 ? '#fff' : ['#46e0a0', '#ffc52e', '#ff4f7c'][l]) : '#3a2c3a'; g.fillRect(x + 32 + i * 6 + l * 2, y, 4.6, 14); if (on) { g.fillStyle = '#ffffff66'; g.fillRect(x + 32 + i * 6 + l * 2, y, 4.6, 4); } } text('LV' + n, x + 1, y + 12, 9);
    for (let i = 0; i < S.bombs; i++) spr('item_b', 212 + i * 27, H - 15, { s: .74 });
    const b = S.boss; if (b && !b.dying && b.y > 0) { const w = W - 150; g.fillStyle = '#140d18e0'; g.fillRect(W / 2 - w / 2 - 3, 31, w + 6, 11); g.save(); g.beginPath(); g.rect(W / 2 - w / 2, 33, w * max(0, b.hp / b.max), 7); g.clip(); if (b.form) { g.fillStyle = '#ff3b5c'; g.fillRect(0, 33, W, 7); } else for (let i = 0; i < 34; i++) g.drawImage(B.stripe, W / 2 - w / 2 + i * 14, 33, 14, 7); g.restore(); for (let i = 0; i < 2 - b.form; i++) { g.fillStyle = '#ffc52e'; g.fillRect(W / 2 + w / 2 + 7 + i * 9, 32, 6, 9); } }
  }
  function banners(S) {
    const s = TP.stage(S); if (S.phase === 'intro' || (S.phase === 'play' && S.st < 1)) { const a = S.phase === 'intro' ? min(1, S.st * 3) : 1 - S.st; g.globalAlpha = a * .55; g.fillStyle = '#120b18'; g.fillRect(0, 236, W, 84); g.globalAlpha = a; for (const y of [230, 318]) for (let i = -1; i < 16; i++) g.drawImage(B.stripe, i * 32 + (R.t * 26) % 32, y, 32, 8); g.globalAlpha = 1; text(`${S.loop ? 'OVERTIME ' : 'STAGE '}${S.idx + 1}`, W / 2, 268, 13, .5, a); text(s.name, W / 2, 302, 22, .5, a); }
    if (S.phase === 'warn') { const a = .55 + .45 * sin(S.pt * 11); g.fillStyle = `rgba(120,10,20,${a * .28})`; g.fillRect(0, 0, W, H); const e = min(1, S.pt * 3); for (const [y, d] of [[212, 1], [330, -1]]) for (let i = -2; i < 12; i++) g.drawImage(B.stripe, i * 48 + d * (R.t * 70) % 48 + (1 - e) * W * d, y, 48, 20); g.globalAlpha = .7 * e; g.fillStyle = '#120b18'; g.fillRect(0, 232, W, 98); g.globalAlpha = 1; text('TOLL AHEAD', W / 2, 272, 27, .5, a); text(s.boss, W / 2, 300, 15, .5, e); text(s.bossName.replace(/[^\w .,:!?%-]/g, ''), W / 2, 318, 8.5, .5, e); }
    if (S.phase === 'clear' && S.pt > .8) { const a = min(1, (S.pt - .8) * 3, max(0, 5.6 - S.pt) * 3); g.globalAlpha = a * .6; g.fillStyle = '#120b18'; g.fillRect(0, 196, W, 158); g.globalAlpha = 1; text('GATE SMASHED!', W / 2, 232, 23, .5, a); const r = [['STAGE BONUS', 10000 * (S.idx + 1)], [`STAMPS ${S.stamps} x 200`, S.stamps * 200], [`BOMBS ${S.bombs} x 3000`, S.bombs * 3000]]; r.forEach(([l, v], i) => { if (S.pt > 1.1 + i * .3) { text(l, 84, 266 + i * 22, 10, 0, a); text(v, W - 84, 266 + i * 22, 10, 1, a); } }); if (S.pt > 2.1) text('+' + (S.bonus || 0), W / 2, 340, 15, .5, a); }
    if (S.p.dead && S.lives > 0) text('NEXT PLANE UP', W / 2, H - 150, 12, .5, .5 + .5 * sin(R.t * 12));
  }
  R.draw = (S, dt, o = {}) => {
    R.t += dt; g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingQuality = 'medium'; const sh = S.shake * (o.calm ? .25 : 1); if (sh) g.translate((random() - .5) * sh, (random() - .5) * sh);
    ground(S); for (const e of S.en) if (!EN[e.type].air) enemy(S, e); if (TP.STAGES[S.order[S.idx]].shadow) for (const e of S.en) if (EN[e.type].air) airShadow(S, e.type, e.x, e.y, {}); if (S.boss) bossDraw(S, 1); if (S.bomb) bombDraw(S);
    for (const e of S.en) if (EN[e.type].air) enemy(S, e); bossDraw(S); shots(S);
    for (const i of S.items) { const blink = i.y > H - 60 && floor(R.t * 10) % 2; if (i.k === 'S') { const f = TP.stampFrame(i.t); spr('stamp_' + f, i.x, i.y, { a: blink ? .5 : 1 }); if (!f) add(() => im('glow', i.x, i.y, 46 + sin(R.t * 20) * 6, undefined, 0, .5)); } else { add(() => im(i.k === 'P' ? 'glow' : 'cool', i.x, i.y, 60 + sin(R.t * 8) * 6, undefined, 0, .5)); spr(i.k === 'P' ? 'item_p' : 'item_b', i.x, i.y, { s: 1 + sin(R.t * 8) * .06 }); } }
    plane(S); effects(dt); const BW = [17, 20, 24, 11.5], BH = [10.5, 7.5, 24, 11.5]; for (const b of S.bul) { const z = min(1, .5 + b.t * 5); im('b' + b.k, b.x, b.y, BW[b.k] * z, BH[b.k] * z, b.k < 2 ? b.a : 0); }
    for (const w of R.words) { w.t += dt; const u = w.t / w.d, z = w.big && w.t < .12 ? 1 + (.12 - w.t) * 9 : 1; text(w.s, min(max(w.x, 40), W - 40), w.y - (w.big ? 0 : u * 24), w.z * z, .5, u > .7 ? (1 - u) / .3 : 1); } R.words = R.words.filter((w) => w.t < w.d);
    g.setTransform(K, 0, 0, K, 0, 0); if (!o.clean) { hud(S, o.best || 0); banners(S); }
  };
  R.reset = () => { R.fx = []; R.words = []; };
})();
