// All art is drawn here with canvas paths. World units are the sim's; y points down.
(() => {
  const O = OHS, INK = '#2b2136', T = Math.PI * 2; let g;
  const hue = { cream: '#fff1d0', sun: '#ffc845', coral: '#ee6352', teal: '#2f9c95', leaf: '#6da544', moss: '#4a7c3a', wood: '#b9773f', woodD: '#8a5230', slate: '#59607f', slateD: '#434a68', brick: '#c9694e', brickD: '#a44f3c', metal: '#c3ccd4', metalD: '#8d99a6' };
  const poly = (p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const fill = (c, w = 4) => { g.fillStyle = c; g.fill(); if (w) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } };
  const line = (c, w, ...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const oval = (x, y, a, b, c, w = 4, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, T); fill(c, w); };
  const rr = (x, y, w, h, r, c, lw = 4) => { g.beginPath(); g.roundRect(x, y, w, h, r); fill(c, lw); };
  const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const mix = (a, b, t) => { const p = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t))})`; };

  // ── sky: early afternoon on the lawn, stars in the oak, and the next morning above the clouds
  const SKY = [[0, '#8fd3e8', '#e6f6e4'], [300, '#7cc3e6', '#ffeecb'], [520, '#f2a65e', '#ffd99a'], [640, '#8a4f7d', '#f08a5d'], [740, '#2c2a55', '#8a4f7d'], [880, '#171c3d', '#33376b'], [1020, '#28356b', '#b0668a'], [1120, '#6a7fc0', '#ffc09a'], [1240, '#7cc8ea', '#fff3cf']];
  function sky(w, h, cm) {
    let i = SKY.findIndex(([k]) => k > cm); if (i < 1) i = i ? SKY.length - 1 : 1; const a = SKY[i - 1], b = SKY[i], t = Math.max(0, Math.min(1, (cm - a[0]) / (b[0] - a[0]))), q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, mix(a[1], b[1], t)); q.addColorStop(1, mix(a[2], b[2], t)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const st = Math.min((cm - 560) / 150, (1090 - cm) / 90); if (st > 0) { g.fillStyle = '#fff6dc'; for (let k = 0; k < 60; k++) { g.globalAlpha = Math.min(1, st) * (0.4 + rnd(k) * 0.6); const r = 1 + rnd(k + 9) * 1.6; g.fillRect(rnd(k + 3) * w, rnd(k + 5) * h * 0.8, r, r); } g.globalAlpha = 1; }
  }
  function far(w, h, cam, s) { // hills and clouds, slower than the house
    for (let k = 0; k < 9; k++) { const y = h * 0.4 - (k * 900 + cam.y * 0.35) * s * 0.9, x = (rnd(k) * 1.2 - 0.1) * w - cam.x * 0.08 * s; if (y < -90 || y > h + 90) continue; g.fillStyle = '#ffffff9c'; g.beginPath(); for (const [dx, dy, r] of [[-46, 6, 22], [-16, -8, 32], [22, -2, 27], [52, 8, 19]]) g.ellipse(x + dx * s, y + dy * s, r * s * 1.4, r * s, 0, 0, T); g.fill(); }
    const b = h * 0.5 + (-cam.y - 250) * s * 0.4; for (const [c, a, o, n] of [['#a9d3a0', 60, 0, 0.006], ['#86bd78', 44, 70, 0.009]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h + 9); for (let x = 0; x <= w; x += 14) g.lineTo(x, b + (o + Math.sin((x / s + cam.x * 0.3) * n + o) * a) * s); g.lineTo(w, h + 9); g.fill(); }
  }

  // ── every area has its own backdrop and its own thing in the air. `place` gives the area and how settled we are in it (0 at its edges)
  const place = (cm) => { const Z = O.level.zones, i = Math.max(0, Z.findLastIndex(([z]) => cm >= z)), end = Z[i + 1]?.[0] ?? 1e4; return [i, Math.min(1, (cm - (i ? Z[i][0] : -99)) / 14, (end - cm) / 14)]; };
  const layer = (cm, mid, half, f) => { const a = Math.min(1, (half - Math.abs(cm - mid)) / 40); if (a > 0) { g.save(); g.globalAlpha = a; f((cm - mid) / half); g.restore(); } }; // f gets -1..1: how far through the layer
  function backdrop(w, h, cam, s, cm) {
    const u = Math.min(w, h) / 640, px = -cam.x * 0.06 * s;
    layer(cm, 610, 150, (q) => { // the village at dusk, windows lit
      for (const [row, c, dy] of [[0, '#8d5672', 0], [1, '#5f3d63', 70]]) for (let k = -1; k < w / (80 * u) + 3; k++) { const x = k * 80 * u + px * (1 + row * 0.6), t = h * 0.62 + q * h * 0.22 + (dy + rnd(k + row * 50) * 60) * u, m = 82 * u; g.fillStyle = c; g.beginPath(); g.moveTo(x, h + 9); g.lineTo(x, t); g.lineTo(x + m / 2, t - 40 * u); g.lineTo(x + m, t); g.lineTo(x + m, h + 9); g.fill(); g.fillRect(x + m * 0.68, t - 42 * u, 10 * u, 30 * u); if (rnd(k * 3 + row) > 0.35) { g.fillStyle = '#ffd98a'; g.fillRect(x + 22 * u, t + 16 * u, 13 * u, 17 * u); if (rnd(k * 5 + row) > 0.5) g.fillRect(x + 46 * u, t + 16 * u, 13 * u, 17 * u); } }
    });
    layer(cm, 825, 135, (q) => { // a full moon over the wood
      const x = w * 0.74, y = h * (0.24 + q * 0.1), r = 62 * u; g.fillStyle = '#fff3c91c'; for (const k of [2.1, 1.5]) { g.beginPath(); g.arc(x, y, r * k, 0, T); g.fill(); } g.fillStyle = '#fbeec4'; g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); g.fillStyle = '#e8d8a4'; for (const [a, b, c] of [[-20, -14, 12], [16, 10, 16], [-10, 26, 8], [24, -24, 7]]) { g.beginPath(); g.arc(x + a * u, y + b * u, c * u, 0, T); g.fill(); }
      for (const [c, dy, m] of [['#222752', 0, 90], ['#191d40', 60, 120]]) { g.fillStyle = c; for (let k = -1; k < w / (m * u * 0.7) + 2; k++) { g.beginPath(); g.arc(k * m * u * 0.7 + px, h * 0.86 + q * h * 0.2 + (dy + rnd(k + m) * 50) * u, m * u * 0.62, 0, T); g.fill(); } g.fillRect(0, h * 0.92 + q * h * 0.2 + dy * u, w, h); }
    });
    layer(cm, 1005, 115, (q) => { // the city far below, and other cranes with warning lights
      for (let k = -1; k < w / (46 * u) + 3; k++) { const x = k * 46 * u + px, t = h * 0.7 + q * h * 0.24 + rnd(k * 7) * 150 * u; g.fillStyle = '#1d2450'; g.fillRect(x, t, 44 * u, h); g.fillStyle = '#ffd98a'; for (let n = 0; n < 12; n++) if (rnd(k * 13 + n) > 0.62) g.fillRect(x + (6 + (n % 3) * 12) * u, t + (10 + ((n / 3) | 0) * 18) * u, 5 * u, 8 * u); }
      for (const [fx, d] of [[0.18, 1], [0.86, -1]]) { const x = fx * w + px, y = h * 0.36 + q * h * 0.24; g.strokeStyle = '#1d2450'; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(x, h); g.lineTo(x, y); g.moveTo(x - 46 * u * d, y + 8 * u); g.lineTo(x + 150 * u * d, y + 8 * u); g.moveTo(x + 110 * u * d, y + 8 * u); g.lineTo(x + 110 * u * d, y + 70 * u); g.stroke(); g.fillStyle = `rgba(238,99,82,${0.35 + 0.65 * Math.max(0, Math.sin(O.now * 2 + fx * 9))})`; g.beginPath(); g.arc(x, y - 6 * u, 6 * u, 0, T); g.fill(); }
    });
    if (cm > 1085) { g.save(); g.globalAlpha = Math.min(1, (cm - 1085) / 50); // sunrise over a sea of cloud
      const x = w * 0.7, y = h * (0.72 - Math.min(1, (cm - 1085) / 150) * 0.42), r = 58 * u; g.fillStyle = '#fff3c022'; for (let k = 0; k < 12; k++) { const a = k * T / 12 + O.now * 0.03; g.beginPath(); g.moveTo(x, y); g.arc(x, y, Math.max(w, h), a, a + 0.24); g.fill(); } g.fillStyle = '#fff0b0'; g.beginPath(); g.arc(x, y, r, 0, T); g.fill();
      for (const [c, dy, m] of [['#ffe3d2', 0, 110], ['#fff8ee', 56, 140]]) { g.fillStyle = c; for (let k = -1; k < w / (m * u * 0.8) + 3; k++) { g.beginPath(); g.arc(((k * m * 0.8 + O.now * (4 + dy / 9)) % (w / u + m * 2) - m) * u, h * 0.9 + (dy + rnd(k + m) * 34) * u, m * u * 0.6, 0, T); g.fill(); } g.fillRect(0, h * 0.95 + dy * u, w, h); } g.restore(); }
  }
  function air(w, h, cam, s, cm) { // drifting things, drawn from the clock alone so nothing has to be remembered
    const [i, a] = place(cm); if (a <= 0) return; const t = O.now, u = Math.max(0.8, s), wrap = (v, m) => ((v % m) + m) % m, at = (k, vx, vy, p = 1) => [wrap(rnd(k) * w + t * vx * (0.6 + rnd(k + 5)) - cam.x * s * p, w + 80) - 40, wrap(rnd(k + 9) * h + t * vy * (0.6 + rnd(k + 3)) - cam.y * s * p, h + 80) - 40], dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * u, 0, T); g.fill(); };
    g.globalAlpha = a;
    if (i === 0) { for (let k = 0; k < 14; k++) { const [x, y] = at(k, 7, -5); dot(x + Math.sin(t + k) * 9, y, 2.2, '#fffbe0'); } for (let k = 0; k < 4; k++) { const [x, y] = at(k + 40, 26, -6), f = Math.abs(Math.sin(t * 9 + k)); g.fillStyle = ['#ee6352', '#ffc845', '#7fb7d9', '#f7a6c0'][k]; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * 7 * f * u, y + Math.sin(t * 2 + k) * 22, 7 * f * u + 1, 9 * u, d * 0.5, 0, T); g.fill(); } } }
    else if (i === 1) for (let k = 0; k < 9; k++) { const [x, y] = at(k, 3, -24); g.strokeStyle = '#ffffff90'; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 13 * u, y - 15 * u, x + 13 * u, y - 30 * u, x + Math.sin(t + k) * 8, y - 46 * u); g.stroke(); }
    else if (i === 2) for (let k = 0; k < 16; k++) { const [x, y] = at(k, 9, -20), r = (6 + rnd(k) * 13) * u; g.lineWidth = 2.5; g.strokeStyle = ['#ffffffd0', '#f7a6c0c0', '#8fd3e8d0'][k % 3]; g.fillStyle = '#ffffff30'; g.beginPath(); g.arc(x + Math.sin(t * 0.8 + k) * 12, y, r, 0, T); g.fill(); g.stroke(); dot(x + Math.sin(t * 0.8 + k) * 12 - r * 0.35, y - r * 0.35, 2.4, '#fff'); }
    else if (i === 3) for (let k = 0; k < 7; k++) { const [x, y] = at(k, 60, -8, 0.6), f = Math.sin(t * 6 + k * 2) * 7 * u; g.strokeStyle = '#6b4a5e'; g.lineWidth = 3.5 * u; g.beginPath(); g.moveTo(x - 15 * u, y - f); g.quadraticCurveTo(x - 6 * u, y - 7 * u, x, y); g.quadraticCurveTo(x + 6 * u, y - 7 * u, x + 15 * u, y - f); g.stroke(); }
    else if (i === 4) for (let k = 0; k < 18; k++) { const [x, y] = at(k, 46, 40); leaf(x, y, 9 * u, t * 1.6 + k, ['#c7502a', '#e3a13f', '#a8452f'][k % 3]); }
    else if (i === 5) for (let k = 0; k < 26; k++) { const [x, y] = at(k, 12, -52); dot(x + Math.sin(t * 2 + k) * 10, y, 1.4 + rnd(k) * 1.8, k & 1 ? '#ffb35c' : '#ff7a4d'); }
    else if (i === 6) for (let k = 0; k < 24; k++) { const [x, y] = at(k, 5, -3), b = Math.max(0, Math.sin(t * 1.3 + k * 1.9)); g.globalAlpha = a * b * 0.25; dot(x + Math.sin(t * 0.7 + k) * 24, y + Math.cos(t * 0.6 + k) * 16, 11, '#e6ff8a'); g.globalAlpha = a * b; dot(x + Math.sin(t * 0.7 + k) * 24, y + Math.cos(t * 0.6 + k) * 16, 3, '#f2ffb0'); }
    else if (i === 7) for (let k = 0; k < 60; k++) { const [x, y] = at(k, -26, 62); dot(x + Math.sin(t + k) * 12, y, 1.5 + rnd(k) * 2, '#ffffffd8'); }
    else for (let k = 0; k < 16; k++) { const [x, y] = at(k, 14, 9), r = (3 + 4 * Math.abs(Math.sin(t * 1.7 + k))) * u; g.fillStyle = k % 3 ? '#fff' : '#ffc845'; g.beginPath(); for (let n = 0; n < 8; n++) g.lineTo(x + Math.cos(n * T / 8) * (n & 1 ? r * 0.3 : r * 1.5), y + Math.sin(n * T / 8) * (n & 1 ? r * 0.3 : r * 1.5)); g.fill(); }
    g.globalAlpha = 1;
  }

  // ── the house behind the climb: nothing here is solid, so it stays pale and has no ink outline
  function win(x, y, w, h, lit) {
    g.fillStyle = '#d8b98a'; g.fillRect(x - 14, y - 14, w + 28, h + 28); g.fillStyle = lit ? '#ffe2a0' : '#a9cfd8'; g.fillRect(x, y, w, h);
    g.fillStyle = lit ? '#fff0c9' : '#c5e2e6'; g.beginPath(); g.moveTo(x, y + h * 0.7); g.lineTo(x + w * 0.62, y); g.lineTo(x + w * 0.9, y); g.lineTo(x, y + h); g.fill();
    g.fillStyle = '#e9d0a3'; g.fillRect(x + w / 2 - 5, y, 10, h); g.fillRect(x, y + h * 0.45 - 5, w, 10);
  }
  function house(v) {
    const top = -5090, y0 = Math.max(top, v.y0), y1 = Math.min(0, v.y1); if (y1 > y0) {
      // each floor is painted differently: brick, kitchen tiles, blue boards, pink plaster with a pattern
      for (const [lo, hi, c, m, edge] of [[0, 780, '#efd8ae', '#e4c897', '#dcbd8b'], [780, 2040, '#d5e6d0', '#bfd6bb', '#a9c4a6'], [2040, 3450, '#c6dbe8', '#aec8d8', '#9ab7c9'], [3450, 5090, '#f0c8b8', '#e4b2a2', '#d39c8c']]) {
        const t = Math.max(y0, -hi), b = Math.min(y1, -lo); if (b <= t) continue; g.save(); g.beginPath(); g.rect(210, t, 1480, b - t); g.clip(); g.fillStyle = c; g.fillRect(210, t, 1480, b - t); g.fillStyle = m;
        if (!lo) { for (let r = Math.floor(t / 34); r <= b / 34; r++) for (let k = 0; k < 20; k++) if (rnd(r * 31 + k) < 0.2) g.fillRect(222 + k * 70 + (r & 1) * 34, r * 34, 58, 22); }
        else if (lo === 780) { for (let x = 210; x < 1690; x += 62) g.fillRect(x, t, 4, b - t); for (let r = Math.floor(t / 62); r <= b / 62; r++) { g.fillRect(210, r * 62, 1480, 4); for (let k = 0; k < 24; k++) if (rnd(r * 17 + k) < 0.07) g.fillRect(214 + k * 62, r * 62 + 4, 58, 58); } }
        else if (lo === 2040) { for (let r = Math.floor(t / 48); r <= b / 48; r++) { g.fillRect(210, r * 48, 1480, 5); g.fillRect(260 + rnd(r) * 1380, r * 48, 4, 48); } }
        else for (let r = Math.floor(t / 90); r <= b / 90; r++) for (let k = 0; k < 17; k++) { const x = 260 + k * 90 + (r & 1) * 45, y = r * 90 + 40; g.beginPath(); g.moveTo(x, y - 13); g.quadraticCurveTo(x + 3, y - 3, x + 13, y); g.quadraticCurveTo(x + 3, y + 3, x, y + 13); g.quadraticCurveTo(x - 3, y + 3, x - 13, y); g.quadraticCurveTo(x - 3, y - 3, x, y - 13); g.fill(); }
        g.fillStyle = edge; g.fillRect(210, t, 26, b - t); g.fillRect(1664, t, 26, b - t); g.restore(); if (lo) { g.fillStyle = edge; g.fillRect(200, -lo - 11, 1500, 22); }
      }
      win(800, -1180, 240, 410, 0); win(800, -2440, 280, 330, 0); win(680, -3860, 240, 410, 1); win(1060, -4740, 480, 500, 1); // the balcony door
      g.fillStyle = '#c9a877'; g.fillRect(300, -5090, 28, 4300); for (let h = 900; h < 5000; h += 420) g.fillRect(292, -h, 44, 14); // drainpipe
      g.strokeStyle = '#c9a877'; g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(390 + i * 60, -760); g.lineTo(390 + i * 60, -1330); g.stroke(); } for (const h of [800, 920, 1040, 1160, 1280]) { g.beginPath(); g.moveTo(370, -h); g.lineTo(710, -h); g.stroke(); }
    }
  }
  const leaf = (x, y, r, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(r * 0.7, 0, r, r * 0.42, 0, 0, T); g.fill(); g.restore(); };
  const flower = (x, y, c, r = 9) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * T / 5) * r * 0.8, y + Math.sin(i * T / 5) * r * 0.8, r * 0.62, 0, T); g.fill(); } g.fillStyle = hue.sun; g.beginPath(); g.arc(x, y, r * 0.5, 0, T); g.fill(); };

  const eye = { S: { x: 0, y: 0 }, falls: 0 }; // what the garden can see
  // the hare: running (p 0..1 through a stride) or asleep
  function hareAt(x, y, d, p) {
    g.save(); g.translate(x, y); g.scale(d, 1); g.rotate(-0.5 + Math.sin(p * T) * 0.35); const k = Math.sin(p * T) * 14; for (const q of [-26, 22]) line(INK, 13, [q, 10], [q + (q < 0 ? -k : k), 34]); for (const q of [-26, 22]) line('#c9a07a', 7, [q, 10], [q + (q < 0 ? -k : k), 34]);
    oval(0, 0, 40, 23, '#c9a07a'); oval(-40, -6, 9, 9, '#fff6df', 3); for (const q of [-0.5, -0.8]) { g.save(); g.translate(38, -26); g.rotate(q - 0.5); oval(0, -22, 7, 24, '#c9a07a', 3.5); g.restore(); } oval(42, -16, 18, 15, '#c9a07a'); g.fillStyle = INK; g.beginPath(); g.arc(48, -19, 3.4, 0, T); g.fill(); oval(59, -14, 3, 3, hue.coral, 0); line(hue.coral, 7, [26, -2], [32, 4]); g.restore();
  }
  const balloon = (x, y) => { line('#8a7a66', 4, [x, y + 118], [x, y + 42]); oval(x, y, 36, 42, hue.coral); poly([[x - 7, y + 50], [x, y + 40], [x + 7, y + 50]]); fill(hue.coral, 3); g.fillStyle = '#ffffff80'; g.beginPath(); g.ellipse(x - 13, y - 16, 6, 11, 0.5, 0, T); g.fill(); g.fillStyle = '#fff6df'; g.textAlign = 'center'; g.font = '700 18px Georgia'; g.fillText('SORRY', x, y + 8); };

  const flat = (c, top) => (s) => { rr(s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0, 5, c); if (top) { g.fillStyle = top; g.fillRect(s.x0 + 3, s.y0 + 3, s.x1 - s.x0 - 6, Math.min(6, (s.y1 - s.y0) / 2.5)); } };
  const D = {
    ground(s, v) { g.fillStyle = hue.leaf; g.fillRect(v.x0, 0, v.x1 - v.x0, 400); g.fillStyle = '#5a9139'; g.fillRect(v.x0, 34, v.x1 - v.x0, 400); line(INK, 4, [v.x0, 0], [v.x1, 0]); for (let x = Math.floor(v.x0 / 26) * 26; x < v.x1; x += 26) { const r = rnd(x); line(INK, 3, [x, 1], [x + r * 10 - 5, -8 - r * 9]); if (r > 0.86) { line(hue.moss, 3, [x + 9, 0], [x + 9, -20]); flower(x + 9, -24, r > 0.93 ? hue.coral : '#fff'); } } },
    edge(s, v) { // tall hedges either side of the garden
      const L = s.x1 <= 0, x = L ? 0 : s.x0, y0 = Math.max(-6200, v.y0), y1 = Math.min(0, v.y1);
      if (v.y0 < -6200) { const t = Math.max(s.y0, v.y0), b = Math.min(-6200, v.y1); // higher up: the oak's trunk on one side, the crane's mast on the other
        if (L) { g.fillStyle = '#6b4a35'; g.fillRect(v.x0, t, -v.x0, b - t); for (let y = Math.floor(t / 70) * 70; y < b; y += 70) line('#543825', 5, [-20 - rnd(y) * 60, y], [-24 - rnd(y) * 60, y + 46]); line(INK, 5, [0, t], [0, b]); }
        else { for (let y = Math.floor(t / 110) * 110; y < b; y += 110) { line('#e0a52e', 12, [x + 6, y], [x + 150, y + 110]); line('#e0a52e', 12, [x + 150, y], [x + 6, y + 110]); line('#e0a52e', 12, [x, y], [x + 150, y]); } for (const q of [x + 4, x + 150]) { line(INK, 22, [q, t], [q, b]); line(hue.sun, 14, [q, t], [q, b]); } } }
      if (y1 <= y0) return; const ys = []; for (let y = Math.floor(y0 / 30) * 30; y < Math.min(y1 + 30, -20); y += 30) ys.push(y);
      for (const y of ys) oval(x + (L ? -24 : 24), y, 24, 24, hue.moss); g.fillStyle = hue.moss; g.fillRect(L ? v.x0 : x + 20, y0, L ? -v.x0 - 20 : v.x1 - x, y1 - y0);
      for (const y of ys) { for (let k = 0; k < 4; k++) leaf(x + (L ? -1 : 1) * (18 + rnd(y + k) * 150), y + rnd(y * 3 + k) * 30, 9, rnd(y + k * 7) * T, k & 1 ? '#5d9447' : '#3d6a31'); }
    },
    part() {}, // the solid bits of something drawn elsewhere
    stump(s) { rr(s.x0, s.y0, s.x1 - s.x0, -s.y0, 6, '#a5673c'); for (let x = s.x0 + 16; x < s.x1 - 6; x += 18) line('#7c4a2a', 3, [x, s.y0 + 24], [x + 3, -12]); rr(s.x0, s.y0, s.x1 - s.x0, 14, 6, '#d39358'); },
    stone: (s) => { poly(s.p); fill('#a7a4ad'); g.fillStyle = '#c4c2c8'; g.beginPath(); g.ellipse(466, -46, 26, 8, -0.1, 0, T); g.fill(); },
    pot: (s) => { poly(s.p); fill('#d9744a'); g.fillStyle = '#e8915f'; g.fillRect(694, -120, 18, 92); rr(652, -34, 176, 34, 5, '#c7633c'); },
    can: (s) => { g.beginPath(); g.ellipse(1070, -120, 42, 58, 0, -1.4, 1.4); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = hue.teal; g.stroke(); rr(930, -210, 140, 210, 8, hue.teal); g.fillStyle = '#48b7ad'; g.fillRect(944, -196, 18, 176); g.fillStyle = '#257c77'; g.fillRect(932, -58, 136, 10); g.fillRect(932, -160, 136, 10); },
    spout: (s) => { poly(s.p); fill(hue.teal); poly([[836, -186], [880, -204], [872, -222], [826, -198]]); fill('#257c77'); },
    gnome() {
      const k = O.GNOME; g.save(); g.translate(1222 * (1 - k), 0); g.scale(k, k);
      rr(1162, -44, 52, 44, 12, '#6b4630'); rr(1228, -44, 52, 44, 12, '#6b4630'); g.beginPath(); g.moveTo(1158, -34); g.quadraticCurveTo(1130, -190, 1186, -226); g.lineTo(1256, -226); g.quadraticCurveTo(1312, -190, 1284, -34); g.closePath(); fill('#3f6fae'); rr(1150, -112, 142, 20, 4, INK, 0); rr(1206, -116, 30, 28, 4, hue.sun);
      g.beginPath(); g.moveTo(1176, -280); g.quadraticCurveTo(1160, -160, 1221, -128); g.quadraticCurveTo(1282, -160, 1266, -280); g.closePath(); fill('#fffaf0'); oval(1221, -280, 42, 30, '#f3bf95'); oval(1221, -272, 13, 10, '#e79a78', 3); const a = Math.atan2(eye.S.y / k + 286, (eye.S.x - 1222) / k); for (const x of [1203, 1239]) { oval(x, -286, 9, 8, '#fff', 2.5); g.fillStyle = INK; g.beginPath(); g.arc(x + Math.cos(a) * 4, -286 + Math.sin(a) * 3.5, 4, 0, T); g.fill(); } // he watches
      if (eye.falls >= 5) { rr(1176, -196, 90, 62, 4, '#fff6df'); g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 14px Georgia'; g.fillText('FALLS', 1221, -176); g.font = '700 30px Georgia'; g.fillText(eye.falls, 1221, -146); for (const x of [1174, 1268]) oval(x, -160, 9, 9, '#f3bf95', 3); }
      poly([[1174, -298], [1194, -400], [1250, -400], [1268, -298]]); fill(hue.coral); line('#d14c3d', 7, [1196, -380], [1222, -372], [1249, -381]); g.beginPath(); g.moveTo(1170, -296); g.quadraticCurveTo(1221, -318, 1272, -296); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#d14c3d'; g.stroke(); g.restore();
    },
    table(s) { rr(1404, -150, 250, 14, 2, '#a77c50'); for (const x of [1392, 1644]) rr(x, -340, 22, 340, 2, '#a77c50'); flat(hue.wood, '#d39358')(s); },
    crate(s) { rr(s.x0, s.y0, 150, 120, 4, '#cf9a5b'); for (const y of [40, 80]) line(INK, 3, [s.x0, s.y0 + y], [s.x1, s.y0 + y]); g.fillStyle = INK; g.font = '700 25px Georgia'; g.textAlign = 'center'; g.fillText('CARROTS', 1605, s.y0 + 69); },
    shelf(s) { for (const x of [s.x0 + 26, s.x1 - 26]) { poly([[x, s.y1 - 4], [x + 20, s.y1 + 34], [x + 20, s.y1 - 4]]); fill('#a77c50'); } flat(hue.wood, '#d39358')(s); },
    sill: flat('#fff6df', '#fff'),
    flowers(s) { for (let i = 0; i < 9; i++) leaf(s.x0 + 8 + i * 13, s.y0 + 5, 14, -2.3 + rnd(i) * 1.5, i & 1 ? hue.moss : hue.leaf); for (let i = 0; i < 4; i++) flower(s.x0 + 18 + i * 28, s.y0 - 12 - (i & 1) * 7, i & 1 ? hue.coral : '#f7a6c0', 10); rr(s.x0, s.y0, 120, 60, 5, hue.coral); g.fillStyle = '#fff1d0'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(s.x0 + 26 + i * 34, s.y0 + 32, 8, 0, T); g.fill(); } },
    rung: flat('#a8c686', '#c4dba6'),
    awning() { const a = [760, -1330], b = [1180, -1450], n = 7; for (let i = 0; i < n; i++) { const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [x, y] = p(i / n), [u, w] = p((i + 1) / n); g.beginPath(); g.moveTo(x, y); g.lineTo(u, w); g.lineTo(u, -1318); g.arc((x + u) / 2, -1318, (u - x) / 2, 0, Math.PI); g.closePath(); g.fillStyle = i & 1 ? hue.cream : hue.coral; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); } line(INK, 7, a, b, [1200, -1450], [1200, -1300]); },
    lamp(s) { g.fillStyle = '#ffe9a855'; g.beginPath(); g.moveTo(1310, -1500); g.lineTo(1230, -1330); g.lineTo(1488, -1330); g.lineTo(1408, -1500); g.fill(); oval(1359, -1498, 24, 20, '#ffe28a'); poly(s.p); fill(hue.teal); line('#48b7ad', 7, [1332, -1546], [1320, -1514]); },
    birdhouse() { rr(1530, -1690, 110, 130, 4, '#e8b04b'); g.beginPath(); g.arc(1585, -1642, 21, 0, T); fill(INK, 0); rr(1577, -1606, 16, 6, 2, hue.wood, 3); poly([[1500, -1690], [1585, -1755], [1670, -1690]]); fill(hue.coral); g.fillStyle = '#fff1d0'; g.font = '700 14px Georgia'; g.textAlign = 'center'; g.fillText('PIP’S', 1585, -1574); },
    basket() { for (const x of [1252, 1388]) line('#8a7a66', 4, [x, -1880], [1320, -2010]); for (let i = 0; i < 10; i++) { leaf(1244 + i * 17, -1850 + (i % 3) * 20, 18, 1 + rnd(i) * 1.2, i & 1 ? hue.moss : hue.leaf); } poly([[1280, -1800], [1236, -1880], [1404, -1880], [1360, -1800]]); fill('#a5673c'); for (const y of [-1860, -1838, -1817]) line('#7c4a2a', 3, [1256, y], [1386, y]); },
    pie() { poly([[880, -1980], [868, -2002], [992, -2002], [980, -1980]]); fill(hue.metal); g.beginPath(); g.moveTo(866, -2002); g.quadraticCurveTo(930, -2044, 994, -2002); g.closePath(); fill('#e0a04c'); for (const x of [905, 930, 955]) line('#b06c28', 4, [x - 6, -2010], [x + 4, -2020]); g.strokeStyle = '#ffffffaa'; g.lineWidth = 4; for (const x of [910, 948]) { g.beginPath(); g.moveTo(x, -2040); g.bezierCurveTo(x - 14, -2054, x + 14, -2068, x, -2084); g.stroke(); } },
    bracket: flat(hue.metal, '#e2e8ec'),
    rope(s) { const p = s.p.slice(0, 5); for (const [i, x, w, h, c] of [[0, 640, 100, 130, '#f7a6c0'], [1, 770, 70, 170, '#7fb7d9'], [2, 900, 130, 110, hue.cream], [3, 1070, 60, 150, hue.sun], [4, 1160, 110, 120, '#a8c686']]) { const y = -2590 - Math.abs(x - 1000) * 0.03; g.globalAlpha = 0.9; g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - 5, y + h); g.quadraticCurveTo(x + w / 2, y + h + 12 * Math.sin(O.now * 1.5 + i), x + 5, y + h); g.fill(); g.globalAlpha = 1; } oval(562, -2636, 11, 11, hue.metal); line(INK, 13, ...p.map(([x, y]) => [x, y + 5])); line(hue.cream, 6, ...p.map(([x, y]) => [x, y + 5])); for (const x of [650, 725, 910, 1010, 1080, 1180, 1255]) rr(x, -2622 + Math.abs(1000 - x) * -0.03 + 10, 9, 28, 3, hue.wood, 3); },
    pegs(s) { rr(s.x0, s.y0, 160, 66, 8, '#e3b266'); for (let i = 1; i < 8; i++) line('#a5733a', 4, [s.x0 + i * 20, s.y0 + 8], [s.x0 + i * 20, s.y1 - 6]); line(INK, 4, [s.x0, s.y0 + 16], [s.x1, s.y0 + 16]); },
    shutter: flat(hue.teal, '#48b7ad'),
    frisbee(s) { g.save(); g.translate(1126, -3280); g.rotate(-0.14); oval(0, 0, 66, 15, '#f0752f'); g.fillStyle = '#ffa15e'; g.beginPath(); g.ellipse(0, -4, 44, 6, 0, 0, T); g.fill(); g.restore(); },
    aircon(s) { rr(370, -3560, 200, 130, 8, '#e8ecec'); g.beginPath(); g.arc(440, -3495, 46, 0, T); fill('#8d99a6'); g.save(); g.translate(440, -3495); g.rotate(O.now * 5); for (let i = 0; i < 4; i++) { g.rotate(T / 4); g.fillStyle = '#d5dce0'; g.beginPath(); g.ellipse(20, 0, 20, 8, 0.4, 0, T); g.fill(); } g.restore(); for (let i = 0; i < 5; i++) line('#8d99a6', 4, [506, -3530 + i * 17], [554, -3530 + i * 17]); },
    step: flat(hue.wood, '#d39358'),
    balcony(s) { flat('#e9d0a3', '#fff1d0')(s); g.strokeStyle = '#bfa37a'; g.lineWidth = 7; for (let x = 1020; x < 1630; x += 46) { g.beginPath(); g.moveTo(x, -4200); g.lineTo(x, -4320); g.stroke(); } g.lineWidth = 10; g.beginPath(); g.moveTo(1008, -4322); g.lineTo(1634, -4322); g.stroke(); },
    cat() { const b = Math.sin(O.now * 1.6) * 3; g.beginPath(); g.moveTo(1168, -4200); g.bezierCurveTo(1140, -4290 - b, 1230, -4312 - b, 1290, -4296 - b); g.bezierCurveTo(1350, -4286, 1364, -4240, 1352, -4200); g.closePath(); fill('#ee9b45'); for (const x of [1250, 1280, 1310]) line('#c7702a', 7, [x, -4290 - b], [x + 4, -4262]); g.beginPath(); g.moveTo(1338, -4218); g.quadraticCurveTo(1290, -4204, 1256, -4222); g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 14; g.strokeStyle = '#f4ab59'; g.stroke(); // tail tucked in front, clear of the floor
      poly([[1160, -4262], [1158, -4296], [1184, -4278]]); fill('#ee9b45'); poly([[1206, -4280], [1228, -4298], [1232, -4264]]); fill('#ee9b45'); oval(1196, -4246, 42, 34, '#f4ab59'); g.lineWidth = 4; g.strokeStyle = INK; for (const x of [1180, 1212]) { g.beginPath(); g.arc(x, -4250, 8, 0.2, Math.PI - 0.2); g.stroke(); } oval(1196, -4238, 5, 4, hue.coral, 0); const up = eye.S.cat > 300 || eye.S.cat < 0; if (up) { g.beginPath(); g.arc(1196, -4250, 27, 0, T); g.fillStyle = '#f4ab59'; g.fill(); for (const x of [1180, 1212]) { oval(x, -4250, 9, eye.S.cat > 0 && eye.S.cat < 450 ? 4 : 10, '#dff08a', 3); g.fillStyle = INK; g.fillRect(x - 2, -4256, 4, 12); } oval(1196, -4236, 5, 4, hue.coral, 0); } g.fillStyle = '#fff6df'; g.font = '700 22px Georgia'; const z = (O.now * 0.5) % 1; g.globalAlpha = up ? 0 : 1 - z; g.fillText('z', 1150 - z * 16, -4300 - z * 46); g.globalAlpha = 1; },
    fern() { for (let i = 0; i < 11; i++) { const a = -2.7 + i * 0.22; g.beginPath(); g.moveTo(1510, -4310); g.quadraticCurveTo(1510 + Math.cos(a) * 40, -4370, 1510 + Math.cos(a) * 84, -4318 + Math.sin(a) * 40); g.lineWidth = 8; g.strokeStyle = i & 1 ? '#7fb768' : '#92c67c'; g.stroke(); } poly([[1470, -4200], [1456, -4320], [1564, -4320], [1550, -4200]]); fill('#d9744a'); rr(1450, -4320, 120, 24, 5, '#c7633c'); },
    hook: flat(hue.metal, '#e2e8ec'),
    parasol() { rr(1354, -4540, 12, 38, 3, '#c9a877'); for (let i = 0; i < 6; i++) { const x = 1200 + i * 53.3, u = x + 53.3; g.beginPath(); g.moveTo(1360, -4650); g.lineTo(x, -4550); g.lineTo(x, -4538); g.lineTo(u, -4538); g.lineTo(u, -4550); g.closePath(); g.fillStyle = i & 1 ? hue.cream : '#4f8fc0'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); } poly([[1200, -4550], [1360, -4650], [1520, -4550], [1520, -4536], [1200, -4536]]); g.lineWidth = 4; g.stroke(); },
    roof(s, v) { poly(s.p); fill(hue.slate, 0); g.save(); g.clip(); for (let r = Math.floor(Math.max(v.y0, -5900) / 44); r <= Math.min(v.y1, -5080) / 44; r++) for (let x = 600 + (r & 1) * 36; x < Math.min(1900, v.x1); x += 72) { g.beginPath(); g.arc(x, r * 44, 36, 0, Math.PI); g.fillStyle = rnd(r * 9 + x) > 0.6 ? '#656d90' : hue.slate; g.fill(); g.lineWidth = 3; g.strokeStyle = hue.slateD; g.stroke(); } g.restore(); poly(s.p); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); rr(628, -5116, 1284, 38, 6, '#fff6df'); },
    lip(s) { rr(626, -5146, 18, 70, 5, hue.metal); for (let i = 0; i < 4; i++) leaf(652 + i * 12, -5124, 9, i * 1.3, i & 1 ? '#c7702a' : '#e3a13f'); },
    tile: flat('#8b93b5', '#aab1cd'),
    skylight(s) { poly(s.p); fill('#ffe2a0', 5); g.save(); poly(s.p); g.clip(); line('#fff6df', 12, [960, -5560], [1070, -5720]); g.restore(); },
    chimney(s, v) { rr(1420, -6500, 300, 610, 2, hue.brick); for (let r = 0; r < 20; r++) { const y = -6490 + r * 30; line('#e0957d', 3, [1422, y], [1718, y]); for (let x = 1450 + (r & 1) * 30; x < 1715; x += 60) line('#e0957d', 3, [x, y], [x, y + 30]); } },
    brick: flat('#dc7f62', '#eda288'), corbel: (s) => { poly(s.p); fill('#dcc09a'); },
    cpot() { const t = O.now * 0.3; for (let i = 0; i < 5; i++) { const q = (t + i / 5) % 1; g.fillStyle = `rgba(255,246,223,${0.35 * (1 - q)})`; g.beginPath(); g.arc(1580 + Math.sin(q * 5 + i) * 16 + q * 80, -6650 - q * 190, 14 + q * 34, 0, T); g.fill(); } poly([[1520, -6510], [1532, -6640], [1628, -6640], [1640, -6510]]); fill('#d9744a'); rr(1524, -6640, 112, 22, 5, '#c7633c'); },
    aerial(s) { line('#8a7a66', 4, s.x0 < 1560 ? [s.x0 + 5, s.y0] : [s.x1 - 5, s.y0], [s.x0 < 1560 ? 1388 : 1752, -6500]); flat(hue.metal, '#fff')(s); },
    booth(s) {
      g.save(); g.translate(-620, -5080); // drawn where it first stood, moved up under its balloon
      for (const q of [1200, 1490]) line('#8a7a66', 6, [q, -7450], [q < 1300 ? 1235 : 1455, -7640]); g.beginPath(); g.moveTo(1235, -7640); g.bezierCurveTo(1000, -7860, 1080, -8210, 1345, -8210); g.bezierCurveTo(1610, -8210, 1690, -7860, 1455, -7640); g.closePath(); fill(hue.coral, 5); g.save(); g.clip(); for (const q of [1180, 1345, 1510]) { g.fillStyle = hue.cream; g.beginPath(); g.ellipse(q, -7920, 40, 330, 0, 0, T); g.fill(); } g.restore();
      g.fillStyle = '#5b3a52'; g.fillRect(1200, -7440, 290, 190); g.fillStyle = '#ffe2a0'; g.fillRect(1216, -7426, 258, 96);
      g.save(); g.translate(1260, -7300); g.scale(0.5, 0.5); O.pip(g, O.talk('P')); g.restore(); g.save(); g.translate(1392, -7296); g.scale(0.54, 0.54); O.marge(g, O.talk('M')); g.restore();
      rr(1196, -7282, 250, 20, 5, hue.wood); rr(1180, -7472, 330, 40, 8, hue.coral); g.fillStyle = hue.cream; g.font = '700 23px Georgia'; g.textAlign = 'center'; g.fillText('COMMENTARY BOX', 1345, -7444); g.restore(); flat(hue.wood, '#d39358')(s);
    },
    dish(s) { line('#8a7a66', 4, [1388, -6500], [1412, -7250]); poly(s.p); fill('#e8ecec'); oval(1480, -7256, 9, 9, hue.coral, 3); },
    feeder(s) { line('#8a7a66', 4, [1170, -7480], [1170, -7900]); g.fillStyle = '#ffe2a0'; g.fillRect(1124, -7372, 92, 36); for (let i = 0; i < 9; i++) { g.fillStyle = '#8a5230'; g.beginPath(); g.arc(1132 + i * 9.5, -7342 - (i % 3) * 6, 4, 0, T); g.fill(); } g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(1124, -7372, 92, 36); rr(1110, -7400, 120, 26, 5, hue.teal); rr(1110, -7344, 120, 14, 4, hue.wood); },
    tyre() { line('#8a7a66', 7, [915, -7536], [915, -7960]); oval(915, -7470, 67, 70, '#454052', 5); oval(915, -7470, 32, 34, '#33376b', 4); g.lineWidth = 4; g.strokeStyle = '#625c72'; g.beginPath(); g.arc(915, -7470, 51, 0, T); g.stroke(); },
    plank(s) { for (const q of [s.x0 + 16, s.x1 - 16]) line('#8a7a66', 6, [q, s.y0], [q, s.y0 - 420]); flat(hue.wood, '#d39358')(s); },
    twig(s) { const c = (s.x0 + s.x1) / 2; line(INK, 19, [c - 40, s.y1 + 96], [c, s.y1 - 4]); line('#7d5a3f', 11, [c - 40, s.y1 + 96], [c, s.y1 - 4]); for (let i = 0; i < 7; i++) leaf(s.x0 + 4 + i * ((s.x1 - s.x0) / 6), s.y1 + 4, 14, 0.6 + rnd(s.x0 + i) * 1.9, i & 1 ? hue.moss : hue.leaf); flat('#8d6243', '#ab7c58')(s); },
    nest(s) { line(INK, 21, [450, -8010], [500, -8106]); line('#7d5a3f', 13, [450, -8010], [500, -8106]); for (const q of [480, 512, 544]) oval(q, -8152, 15, 19, '#bfe3e0', 3); poly(s.p); fill('#a5733a'); for (let i = 0; i < 9; i++) line('#7c5225', 3, [440 + i * 14, -8144 + (i % 2) * 6], [462 + i * 13, -8118]); },
    kite(s) { g.save(); g.translate(1085, -8500); g.rotate(-0.3); poly([[-84, 0], [0, -34], [84, 0], [0, 26]]); g.restore(); g.fillStyle = '#4f8fc0'; g.beginPath(); g.moveTo(1006, -8472); g.lineTo(1080, -8530); g.lineTo(1164, -8522); g.lineTo(1092, -8476); g.closePath(); fill('#4f8fc0'); line(hue.cream, 4, [1012, -8474], [1158, -8519]); g.beginPath(); g.moveTo(1010, -8470); g.bezierCurveTo(960, -8440, 1010, -8400, 950, -8370); g.lineWidth = 4; g.strokeStyle = hue.coral; g.stroke(); },
    owlbox() { line(INK, 19, [700, -8480], [820, -8560]); line('#7d5a3f', 11, [700, -8480], [820, -8560]); rr(800, -8660, 120, 110, 5, '#a5673c'); rr(800, -8660, 120, 18, 4, '#7c4a2a'); oval(860, -8602, 28, 28, INK, 0); for (const q of [850, 870]) { oval(q, -8606, 9, 9, hue.sun, 0); g.fillStyle = INK; g.beginPath(); g.arc(q, -8606, 4, 0, T); g.fill(); } },
    hookb() { line('#8a7a66', 5, [930, -9170], [930, -9800]); g.beginPath(); g.arc(930, -9072, 22, -1.2, 2.6); g.lineWidth = 15; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = hue.metalD; g.stroke(); poly([[890, -9090], [870, -9170], [990, -9170], [970, -9090]]); fill(hue.sun); for (const q of [896, 926, 956]) line(INK, 8, [q, -9098], [q + 12, -9160]); },
    load(s) { line('#8a7a66', 5, [1114, -9290], [1175, -9420], [1236, -9290]); line('#8a7a66', 5, [1175, -9420], [1175, -9900]); rr(1110, -9290, 130, 90, 4, hue.brick); for (let r = 0; r < 3; r++) { line('#eda288', 3, [1113, -9260 + r * 30], [1237, -9260 + r * 30]); for (let q = 1140 + (r & 1) * 20; q < 1236; q += 40) line('#eda288', 3, [q, -9290 + r * 30], [q, -9260 + r * 30]); } },
    girder(s) { line('#8a7a66', 4, [s.x0 + 8, s.y0], [(s.x0 + s.x1) / 2, s.y0 - 60], [s.x1 - 8, s.y0]); line('#8a7a66', 4, [(s.x0 + s.x1) / 2, s.y0 - 60], [(s.x0 + s.x1) / 2, s.y0 - 420]); flat(hue.sun, '#ffe08d')(s); if (s.x1 - s.x0 > 100) for (let q = s.x0 + 18; q < s.x1 - 8; q += 32) { g.fillStyle = '#a8761a'; g.beginPath(); g.arc(q, (s.y0 + s.y1) / 2 + 2, 4.5, 0, T); g.fill(); } },
    hare(s) { const b = Math.sin(O.now * 1.3) * 2, z = (O.now * 0.4) % 1; line('#8a7a66', 4, [1374, -9630], [1400, -9950]); line('#8a7a66', 4, [1488, -9640], [1462, -9950]); for (const q of [0, 1]) { g.save(); g.translate(1398, -9650); g.rotate(-1.25 - q * 0.3); oval(0, -14, 6, 20, '#c9a07a', 3); g.restore(); } oval(1440, -9648 - b, 40, 25, '#c9a07a'); oval(1404, -9644, 19, 16, '#c9a07a'); line(INK, 3, [1394, -9646], [1402, -9643], [1409, -9646]); line(hue.coral, 7, [1420, -9634], [1424, -9652]); g.beginPath(); g.moveTo(1370, -9632); g.quadraticCurveTo(1430, -9612, 1492, -9640); g.lineTo(1486, -9602); g.quadraticCurveTo(1430, -9588, 1376, -9602); g.closePath(); fill(hue.teal); g.fillStyle = '#fff6df'; g.font = '700 22px Georgia'; g.textAlign = 'center'; g.globalAlpha = 1 - z; g.fillText('z', 1384 - z * 16, -9676 - z * 46); g.globalAlpha = 1; },
    cab(s) { rr(1340, -10050, 150, 100, 8, hue.sun); rr(1354, -10034, 84, 58, 5, '#a9cfd8', 3); line('#e6f4f6', 6, [1366, -9986], [1392, -10024]); rr(1450, -10034, 28, 72, 4, '#e0a52e', 3); },
    bucket(s) { g.beginPath(); g.arc(1060, -10815, 50, Math.PI, T); g.lineWidth = 5; g.strokeStyle = '#8a7a66'; g.stroke(); line('#8a7a66', 5, [1060, -10866], [1060, -11300]); poly(s.p); fill(hue.metal); line(hue.metalD, 6, [1012, -10790], [1108, -10790]); },
    cloud(s) { const x = (s.x0 + s.x1) / 2, y = s.y0; const puff = (c, w) => { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = w; g.beginPath(); for (const [dx, dy, a, b] of [[-44, 20, 30, 20], [0, 19, 42, 20], [44, 21, 30, 19], [0, 30, 66, 13]]) { g.moveTo(x + dx + a, y + dy); g.ellipse(x + dx, y + dy, a, b, 0, 0, T); } if (w) g.stroke(); else g.fill(); }; puff('#fff', 8); puff('#fff', 0); g.fillStyle = '#d9e6f2'; g.beginPath(); g.ellipse(x, y + 34, 50, 6, 0, 0, T); g.fill(); },
    goose(s) { const x = s.x0, y = s.y0 + 14, f = Math.sin(O.now * 7 + x) * 6; poly([[x + 8, y - 2], [x - 16, y - 10], [x + 4, y + 10]]); fill('#fff6df', 4); g.beginPath(); g.moveTo(x + 84, y + 2); g.quadraticCurveTo(x + 106, y + 2, x + 122, y - 8); g.lineWidth = 17; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#fff6df'; g.stroke(); oval(x + 48, y + 3, 48, 17, '#fff6df', 4); g.beginPath(); g.moveTo(x + 66, y - 2); g.quadraticCurveTo(x + 40, y - 8, x + 14, y + 4 + f); g.quadraticCurveTo(x + 44, y + 16 + f, x + 66, y - 2); g.closePath(); fill('#b9a893', 3); poly([[x + 130, y - 14], [x + 150, y - 6], [x + 130, y - 2]]); fill('#f0752f', 3); oval(x + 124, y - 9, 11, 10, '#fff6df', 3.5); g.fillStyle = INK; g.beginPath(); g.arc(x + 127, y - 11, 2.4, 0, T); g.fill(); },
    sandbag(s) { line('#8a7a66', 5, [(s.x0 + s.x1) / 2, s.y0], [(s.x0 + s.x1) / 2 + 130, s.y0 - 560]); rr(s.x0, s.y0, 65, 60, 12, '#d8b67a'); line('#a8823f', 4, [s.x0 + 8, s.y0 + 16], [s.x1 - 8, s.y0 + 16]); },
  };

  // ── Clive. o: {ang, dir, wide (eyes), still}
  function clive(S, o = {}) {
    const dx = S.hx - S.x, dy = S.hy - S.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, dir = o.dir || 1, R = O.R;
    g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(S.x, S.y); g.save(); g.rotate(o.ang || 0); g.scale(dir, 1);
    const k = S.ground ? 0 : Math.sin(O.now * 13) * 5; for (const [x, q] of [[-13, k], [11, -k]]) { g.beginPath(); g.roundRect(x - 7 + q * 0.4, 12, 14, 15, 6); fill('#9bb35c', 3); }
    poly([[-24, 8], [-36, 13], [-24, 15]]); fill('#9bb35c', 3); // tail
    g.beginPath(); g.moveTo(14, 6); g.quadraticCurveTo(26, 4, 27, -10); g.lineWidth = 19; g.strokeStyle = INK; g.stroke(); g.lineWidth = 13; g.strokeStyle = '#9bb35c'; g.stroke();
    oval(0, 0, R - 1, R - 1, '#a8672f', 4); g.save(); g.beginPath(); g.arc(0, 0, R - 3, 0, T); g.clip(); g.fillStyle = '#c98a45'; for (const [x, y, r] of [[-3, -8, 11], [-22, -3, 9], [16, -5, 9], [-13, -24, 9], [8, -24, 9]]) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * T / 6) * r, y + Math.sin(i * T / 6) * r); g.closePath(); g.fill(); } g.fillStyle = '#f0d79a'; g.fillRect(-30, 9, 60, 20); line('#7a4720', 3, [-30, 9], [30, 9]); g.restore();
    oval(30, -17, 14, 12, '#abc468', 3); // head
    const wide = o.wide; if (wide) { oval(34, -20, 7, 8, '#fff', 2.5); g.fillStyle = INK; g.beginPath(); g.arc(35, -19, 2.6, 0, T); g.fill(); oval(40, -8, 4, 5, '#7a2c3a', 2); } else { oval(34, -19, 7, 7, '#eaf4f6', 2.5); g.fillStyle = INK; g.beginPath(); g.arc(36, -18, 2.6, 0, T); g.fill(); g.beginPath(); g.arc(34, -19, 7, Math.PI, T); g.closePath(); g.fillStyle = '#8fa94f'; g.fill(); line(INK, 2.5, [35, -9], [42, -11]); }
    g.beginPath(); g.moveTo(15, -24); g.quadraticCurveTo(22, -39, 40, -29); g.lineTo(49, -25); g.lineTo(16, -23); g.closePath(); fill('#6d5a78', 3); // flat cap
    g.restore();
    // the cane slides through his hand: the crook is the end that grips
    const back = Math.max(0, O.REACH - d) * 0.55, hx = ux * 17, hy = uy * 17; const cane = (w, c) => { g.beginPath(); g.moveTo(-ux * back, -uy * back); g.lineTo(dx - ux * 9, dy - uy * 9); g.arc(dx, dy, 9, Math.atan2(-uy, -ux), Math.atan2(-uy, -ux) + 4.3 * (ux >= 0 ? 1 : -1), ux < 0); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    cane(11, INK); cane(5.5, '#e0a04c'); g.beginPath(); g.moveTo(0, 3); g.lineTo(hx, hy); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#9bb35c'; g.stroke(); oval(hx, hy, 7, 7, '#abc468', 3); g.restore();
  }

  // ── the commentators, drawn about 200 units wide around (0,0); t = {open: 0..1, shock}
  const headset = (x, y, r, m) => { g.beginPath(); g.arc(x, y, r, Math.PI * 1.02, -0.02); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); rr(x - r - 13, y - 8, 24, 44, 10, hue.coral, 5); g.beginPath(); g.moveTo(x - r, y + 34); g.quadraticCurveTo(x - r + 6, y + 66, m[0], m[1]); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); oval(m[0], m[1], 10, 8, INK, 0); };
  O.pip = (c, t) => {
    const was = g; g = c; g.lineCap = g.lineJoin = 'round'; const by = -t.open * 5;
    g.beginPath(); g.moveTo(-86, 110); g.bezierCurveTo(-92, 10, -60, 0, 0, 0); g.bezierCurveTo(60, 0, 92, 10, 86, 110); g.closePath(); fill('#8a6a4f', 6); g.beginPath(); g.moveTo(-52, 110); g.bezierCurveTo(-58, 20, -20, 10, 8, 12); g.bezierCurveTo(50, 14, 58, 50, 52, 110); g.closePath(); fill('#f0752f', 0);
    g.save(); g.translate(0, by); oval(0, -34, 64, 60, '#8a6a4f', 6); g.beginPath(); g.ellipse(12, -18, 46, 42, 0, 0, T); fill('#f0752f', 0); for (const a of [-0.35, 0, 0.35]) { g.save(); g.translate(-4, -92); g.rotate(a); line(INK, 7, [0, 4], [0, -18 - t.shock * 12]); g.restore(); }
    for (const x of [-10, 40]) { oval(x, -44, t.shock ? 17 : 13, t.shock ? 19 : 14, '#fff', 5); g.fillStyle = INK; g.beginPath(); g.arc(x + 3, -42, 6, 0, T); g.fill(); }
    const o = t.open * 22; poly([[2, -22], [62, -16 - o * 0.4], [6, -8]]); fill(hue.sun, 5); poly([[4, -10], [52, -8 + o], [6, 2 + o * 0.5]]); fill('#e5a52c', 5); headset(-2, -40, 62, [50, 22]); g.restore();
    poly([[-22, 66], [2, 80], [-22, 94]]); fill(hue.teal, 4); poly([[26, 66], [2, 80], [26, 94]]); fill(hue.teal, 4); g = was;
  };
  O.marge = (c, t) => {
    const was = g; g = c; g.lineCap = g.lineJoin = 'round'; const by = -t.open * 3;
    g.beginPath(); g.moveTo(-98, 110); g.bezierCurveTo(-104, 40, -60, 24, 0, 24); g.bezierCurveTo(60, 24, 104, 40, 98, 110); g.closePath(); fill('#7d4a86', 6); g.save(); g.translate(0, by);
    for (const x of [-42, 42]) oval(x, -58, 28, 28, '#7fa650', 6); g.beginPath(); g.moveTo(-86, 0); g.bezierCurveTo(-90, -60, -40, -62, 0, -60); g.bezierCurveTo(40, -62, 90, -60, 86, 0); g.bezierCurveTo(84, 42, 40, 50, 0, 50); g.bezierCurveTo(-40, 50, -84, 42, -86, 0); g.closePath(); fill('#7fa650', 6); g.fillStyle = '#7fa650'; g.fillRect(-62, -56, 40, 20); g.fillRect(22, -56, 40, 20);
    g.fillStyle = '#638a3c'; for (const [x, y, r] of [[-66, -14, 7], [-54, 4, 5], [64, -20, 6], [70, 0, 5], [4, -44, 5]]) { g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); }
    for (const x of [-42, 42]) { oval(x, -60, 17, 17, '#ffd978', 4); g.fillStyle = INK; g.beginPath(); g.ellipse(x + 2, -58, 10, 4.5, 0, 0, T); g.fill(); if (!t.shock) { g.beginPath(); g.arc(x, -60, 18, Math.PI, T); g.closePath(); fill('#93b964', 4); } }
    const o = 3 + t.open * 24; g.beginPath(); g.moveTo(-58, 6); g.quadraticCurveTo(0, 16, 58, 6); g.quadraticCurveTo(0, 16 + o * 2, -58, 6); g.closePath(); fill('#8d2f45', 5); headset(0, -34, 82, [-34, 44]); g.restore();
    for (let i = -4; i <= 4; i++) oval(i * 14, 62 - i * i * 0.9 + 8, 7, 7, '#fff6df', 3); g = was;
  };

  // one view of the world: cam {x, y, s} centre and scale, into the rectangle [0,0,w,h] of context c
  O.place = place;
  O.scene = (c, w, h, cam, S, o) => {
    g = c; const s = cam.s, cm = Math.max(0, -cam.y / 10), v = { x0: cam.x - w / 2 / s - 4, x1: cam.x + w / 2 / s + 4, y0: cam.y - h / 2 / s - 4, y1: cam.y + h / 2 / s + 4 };
    g.save(); sky(w, h, cm); if (cm < 520) far(w, h, cam, s); backdrop(w, h, cam, s, cm); g.translate(w / 2, h / 2); g.scale(s, s); g.translate(-cam.x, -cam.y); g.lineCap = g.lineJoin = 'round'; house(v);
    if (!o.still) { g.save(); g.translate(cam.x, cam.y); g.scale(1 / s, 1 / s); g.translate(-w / 2, -h / 2); air(w, h, cam, s, cm); g.restore(); } eye.S = S; eye.falls = o.falls ?? eye.falls; const L = O.level.solids; for (const p of L) if (p.x1 > v.x0 - 60 && p.x0 < v.x1 + 60 && p.y1 > v.y0 - (p.k === 'cpot' || p.k === 'booth' ? 1000 : 640) && p.y0 < v.y1 + (p.k === 'balcony' ? 160 : 60) + (p.k === 'cpot' ? 700 : 0)) { g.lineCap = g.lineJoin = 'round'; D[p.k](p, v); }
    if (o.best > 30 && o.best < O.level.top - 8) { const y = -o.best * 10; g.setLineDash([14, 12]); line('#fff6dfb0', 3, [Math.max(0, v.x0), y], [Math.min(1900, v.x1), y]); g.setLineDash([]); g.fillStyle = '#fff6df'; g.font = '700 17px Georgia'; g.textAlign = 'left'; g.fillText('your best', Math.max(20, v.x0 + 20), y - 8); }
    for (const p of o.dust || []) { g.globalAlpha = p.a; g.fillStyle = '#fff1d0'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, T); g.fill(); g.globalAlpha = 1; }
    if (o.gift) balloon(120 + Math.sin(O.now * 1.4) * 5, -238 - (1 - o.gift) * 700 + Math.sin(O.now * 2) * 4); if (S.lift) balloon(S.x + Math.sin(O.now * 2) * 5, S.y - 134);
    clive(S, o); if (o.hare) { const q = o.hare, k = q.t; hareAt(Math.max(70, Math.min(1830, q.x + q.d * (190 - k * 90))), q.y + 560 - k * 1300 - Math.abs(Math.sin(k * 9.4)) * 60, q.d, k * 3); }
    if (o.aim) { g.beginPath(); g.arc(S.x + S.ax, S.y + S.ay, 5, 0, T); g.fillStyle = '#ffffffb0'; g.fill(); }
    g.restore();
  };
})();
