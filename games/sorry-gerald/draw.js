// Everything on screen is drawn here with canvas shapes; there are no image files.
(() => {
  const { T, ROWS, F, PW, PH } = SG, INK = '#2b1d2e', H = ROWS * T, FONT = '"Arial Rounded MT Bold","Nunito","Varela Round","Trebuchet MS",system-ui,sans-serif';
  const PAL = {
    lane: { sky: ['#8fcfd0', '#fbe3bd'], far: '#7fb6bd', mid: '#b98a8f', near: '#8d5f73', top: '#f4ead2', edge: '#cdb9a0', body: '#a4646c', dot: '#8c5260', brick: '#e9a25f', brick2: '#c97f45' },
    shop: { sky: ['#ffdf9e', '#fff1d2'], far: '#f3c27a', mid: '#e39a5d', near: '#c96f50', top: '#ffffff', edge: '#bfe0cf', body: '#5fae9a', dot: '#4a9583', brick: '#f06f5b', brick2: '#c9503f' },
    office: { sky: ['#b7c4d9', '#e6e4e2'], far: '#9fafc9', mid: '#8393b3', near: '#66769b', top: '#e7c96a', edge: '#b99b43', body: '#56638a', dot: '#48547a', brick: '#d9d2c6', brick2: '#aaa294' },
    tube: { sky: ['#1f2a36', '#33475a'], far: '#3b5166', mid: '#2b3c4d', near: '#22303e', top: '#ffd23f', edge: '#c79c1c', body: '#66717d', dot: '#565f6a', brick: '#d85a4a', brick2: '#a83d33' },
    moon: { sky: ['#120f2b', '#3a2f63'], far: '#4c4180', mid: '#6c5fa3', near: '#8b7fbd', top: '#efeaf7', edge: '#c4bcd8', body: '#9b92b8', dot: '#857ba6', brick: '#7ad0d6', brick2: '#4aa3ad' },
    home: { sky: ['#f0b8a0', '#fbdcc0'], far: '#e7a58f', mid: '#c97b6f', near: '#a55f60', top: '#ffdf9a', edge: '#d9a95a', body: '#a8693c', dot: '#8f552d', brick: '#7fa06a', brick2: '#5f7e4d' },
  };
  let c, P, W = 'lane', time = 0; const D = { INK, FONT, PAL, H };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); };
  const box = (x, y, w, h, r, fill, line = 2.5) => { rr(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
  const oval = (x, y, a, b, fill, line = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), 0, 0, 7); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
  const poly = (pts, fill, line = 0) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke(); } };
  const lineTo = (pts, col, w) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const text = (s, x, y, size, col, al = 'center') => { c.font = `700 ${size}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  const eyes = (x, y, s = 1, mad = 0) => { for (const d of [-5, 5]) { oval(x + d * s, y, 2.4 * s, 3.4 * s, INK); if (mad) lineTo([[x + d * 1.9 * s, y - 7 * s], [x + d * 0.4 * s, y - 4 * s]], INK, 2 * s); } };
  const teeth = (x, y, w, h, n) => { rr(x, y, w, h, 6); c.fillStyle = '#7a1f33'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); const s = w / n; for (let i = 0; i < n; i++) { poly([[x + i * s, y], [x + (i + 1) * s, y], [x + (i + 0.5) * s, y + h * 0.42]], '#fff'); poly([[x + i * s, y + h], [x + (i + 1) * s, y + h], [x + (i + 0.5) * s, y + h * 0.58]], '#fff'); } };

  // --- Gerald: an egg in a bowler hat, on his way home from work
  const EGG = new Path2D('M0-38C10-38 15-23 15-16C15-7 8-4 0-4C-8-4-15-7-15-16C-15-23-10-38 0-38Z');
  D.gerald = (ctx, x, y, o = {}) => {
    c = ctx; const { face = 1, run = 0, air = 0, sq = 0, t = 0, sad = 0, hat = 1, s = 1 } = o, st = Math.sin(run) * 6;
    c.save(); c.translate(x, y); c.scale(face * s * (1 + sq * 0.5), s * (1 - sq * 0.5));
    for (const d of [-1, 1]) { const f = air ? d * 3 : st * d; lineTo([[d * 4, -7], [d * 4 + f, -1 - (air ? 2 : Math.max(0, Math.cos(run) * d) * 3)]], INK, 3); lineTo([[d * 4 + f, -1 - (air ? 2 : Math.max(0, Math.cos(run) * d) * 3)], [d * 4 + f + 4, -1 - (air ? 2 : Math.max(0, Math.cos(run) * d) * 3)]], INK, 3.4); }
    c.fillStyle = '#f0c295'; c.fill(EGG); c.save(); c.clip(EGG); oval(-13, -16, 7, 20, '#dda577'); oval(8, -29, 3, 5, '#fbe3c8'); c.fillStyle = '#fff8ea'; c.fillRect(-16, -10.5, 32, 8); c.restore(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(EGG);
    poly([[3.4, -10.5], [6.6, -10], [5.6, -5], [4.4, -3.4], [3, -5], [2.2, -10]], '#3f8f86', 1); // tie
    const bl = (t % 190) < 6; for (const q of [1.5, 9.5]) bl ? lineTo([[q - 2, -20], [q + 2, -20]], INK, 1.8) : oval(q, -20, 2, air ? 3.8 : 3, INK);
    if (sad || air) oval(5.6, -14, 1.7, 2, INK); else lineTo([[3.4, -14.4], [7.8, -14.4]], INK, 1.7);
    lineTo([[-13, -13], [-16 - st * 0.4, -8]], INK, 2.6); box(-23 - st * 0.4, -9, 12, 8.5, 2, '#7b4a32', 1.8); // briefcase
    if (hat) { c.save(); c.translate(-1, -30.5 - (air ? 3 : 0)); c.rotate(-0.12); c.scale(1.02, 0.95); D.hat(c, 0, 0); c.restore(); }
    c.restore();
  };
  D.hat = (ctx, x, y) => { c = ctx; c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-9, 0); c.bezierCurveTo(-10, -13, 10, -13, 9, 0); c.closePath(); c.fillStyle = '#3c3350'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#c8374a'; c.fillRect(-9, -4, 18, 3.4); box(-13.5, -1.4, 27, 4, 2, '#3c3350', 2); c.restore(); };

  // --- backgrounds: three strips per world, each painted once and repeated
  const strips = {}, SW = 1024;
  function strip(id, k) {
    const key = id + k; if (strips[key]) return strips[key]; const cv = document.createElement('canvas'); cv.width = SW * 1.5; cv.height = H * 1.5; const old = c, op = P; c = cv.getContext('2d'); c.scale(1.5, 1.5); P = PAL[id]; const col = [P.far, P.mid, P.near][k], base = 12 * T, R = (i) => hash(i + k * 50 + id.length * 9);
    if (id === 'lane') {
      if (k === 0) for (let i = 0; i < 9; i++) { oval(i * 114 + 50, base + 20, 100, 150 + R(i) * 70, col); }
      if (k === 1) for (let i = 0; i < 8; i++) { const x = i * 128, h = 170 + (i % 3) * 22; c.fillStyle = ['#c79493', '#d3a88f', '#b98a9f'][i % 3]; c.fillRect(x, base - h, 128, h); poly([[x - 6, base - h], [x + 134, base - h], [x + 108, base - h - 44], [x + 20, base - h - 44]], '#7a5268'); c.fillStyle = '#6c4459'; c.fillRect(x + 90, base - h - 70, 18, 40); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { rr(x + 20 + a * 56, base - h + 20 + b * 66, 32, 42, 4); c.fillStyle = R(i * 4 + a + b * 2) > 0.45 ? '#ffe6a3' : '#8d6b83'; c.fill(); c.fillStyle = '#f7ead7'; c.fillRect(x + 16 + a * 56, base - h + 62 + b * 66, 40, 5); } }
      if (k === 2) for (let i = 0; i < 4; i++) { const x = i * 256 + 60; c.fillStyle = col; c.fillRect(x, base - 150, 6, 150); box(x - 9, base - 172, 24, 26, 6, '#ffe6a3', 0); c.fillRect(x - 14, base - 152, 34, 5); for (let j = 0; j < 14; j++) { rr(x + 40 + j * 13, base - 38, 8, 38, 3); c.fillStyle = col; c.fill(); } c.fillRect(x + 36, base - 28, 190, 5); }
    } else if (id === 'shop') {
      if (k === 0) for (let i = 0; i < 6; i++) { box(i * 171 + 20, 60, 120, 46, 8, col, 0); text(['SALE', 'EGGS', '2 FOR 3', 'BREAD', 'SALE', 'EXIT?'][i], i * 171 + 80, 84, 22, '#fff1d2'); c.fillStyle = col; c.fillRect(i * 171 + 40, 0, 3, 60); c.fillRect(i * 171 + 118, 0, 3, 60); }
      if (k === 1) for (let i = 0; i < 4; i++) { const x = i * 256; c.fillStyle = '#d58a55'; c.fillRect(x + 8, base - 230, 230, 230); for (let r = 0; r < 4; r++) { c.fillStyle = '#f7c98d'; c.fillRect(x + 16, base - 222 + r * 56, 214, 46); let q = x + 20; for (let j = 0; j < 12 && q < x + 212; j++) { const w = 12 + R(i * 60 + r * 13 + j) * 14, h = 20 + R(i * 50 + r * 17 + j) * 22; rr(q, base - 176 + r * 56 - h, w, h, j % 3 ? 3 : 7); c.fillStyle = ['#e36a56', '#5fae9a', '#f2b544', '#8a6fae', '#f3efe2'][(i + r * 2 + j) % 5]; c.fill(); q += w + 3; } } }
      if (k === 2) for (let i = 0; i < 3; i++) { const x = i * 341 + 90; for (let r = 0; r < 4; r++) for (let j = 0; j < 4 - r; j++) { rr(x + j * 26 + r * 13, base - 28 - r * 28, 24, 27, 4); c.fillStyle = col; c.fill(); c.fillStyle = '#e8b06a'; c.fillRect(x + j * 26 + r * 13, base - 20 - r * 28, 24, 9); } }
    } else if (id === 'office') {
      if (k === 0) for (let i = 0; i < 6; i++) { const x = i * 171; rr(x + 14, 60, 142, 190, 6); c.fillStyle = '#d9ecf2'; c.fill(); for (let j = 0; j < 5; j++) { const h = 40 + R(i * 9 + j) * 110; c.fillStyle = '#a9bfd3'; c.fillRect(x + 18 + j * 27, 248 - h, 24, h); } c.fillStyle = col; c.fillRect(x + 82, 60, 6, 190); c.fillRect(x + 14, 146, 142, 6); }
      if (k === 1) for (let i = 0; i < 4; i++) { const x = i * 256; rr(x + 10, base - 110, 200, 110, 8); c.fillStyle = col; c.fill(); rr(x + 60, base - 150, 66, 46, 5); c.fillStyle = '#48547a'; c.fill(); rr(x + 65, base - 145, 56, 34, 3); c.fillStyle = '#a9e0d2'; c.fill(); c.fillStyle = '#f4e3a1'; for (let j = 0; j < 3; j++) c.fillRect(x + 140 + j * 20, base - 96 + (j % 2) * 8, 15, 15); oval(x + 30, base - 118, 12, 14, '#7fae7a'); oval(x + 40, base - 130, 10, 14, '#6c9c69'); }
      if (k === 2) for (let i = 0; i < 3; i++) { const x = i * 341 + 40; oval(x, base - 74, 22, 30, '#7cb0c8'); rr(x - 18, base - 56, 36, 56, 5); c.fillStyle = col; c.fill(); }
    } else if (id === 'tube') {
      if (k === 0) { for (let y = 40; y < base; y += 18) for (let x = (y / 18 % 2) * 16; x < SW; x += 32) { rr(x + 1, y + 1, 30, 16, 2); c.fillStyle = hash(x * 3 + y) > 0.93 ? '#4a6479' : col; c.fill(); } }
      if (k === 1) for (let i = 0; i < 4; i++) { const x = i * 256 + 30; rr(x, 110, 120, 150, 4); c.fillStyle = ['#e0b04a', '#7ab5a4', '#d9705a', '#a58ac0'][i]; c.fill(); c.lineWidth = 6; c.strokeStyle = '#1a2530'; c.stroke(); oval(x + 60, 172, 26, 33, '#f7ead7'); text(['LOST EGG', 'RUN MORE', 'SORRY.', 'BE BOILED'][i], x + 60, 236, 17, '#1f2a36'); }
      if (k === 2) for (let i = 0; i < 4; i++) { c.fillStyle = col; c.fillRect(i * 256 + 200, 0, 34, base); c.fillRect(i * 256 + 188, 40, 58, 14); c.fillRect(i * 256 + 190, base - 14, 54, 14); }
    } else if (id === 'moon') {
      if (k === 0) { for (let i = 0; i < 90; i++) oval(R(i) * SW, R(i + 200) * 330, 1 + R(i + 90) * 1.4, 1 + R(i + 90) * 1.4, '#efeaff'); c.save(); c.translate(720, 130); c.beginPath(); for (let a = 0; a < 60; a++) { const q = a / 60 * 6.283, r = 70 + Math.sin(q * 3 + 1) * 8 + Math.sin(q * 5) * 5; c.lineTo(Math.cos(q) * r, Math.sin(q) * r * 0.9); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 22; c.strokeStyle = c.fillStyle = '#fffaf0'; c.fill(); c.stroke(); oval(4, 0, 30, 28, '#ffb52e'); oval(-6, -9, 9, 6, '#ffd77a'); c.restore(); }
      if (k > 0) for (let i = 0; i < 8; i++) oval(i * 128 + 60, base + 30, 90 + R(i) * 40, (k === 1 ? 120 : 62) + R(i + 9) * 30, col), oval(i * 128 + 40, base - 30 + k * 16, 16, 5, k === 1 ? '#5a4e92' : '#7468a8');
    } else {
      if (k === 0) for (let x = 0; x < SW; x += 64) for (let y = 30; y < base; y += 64) { oval(x + 32 * ((y - 30) / 64 % 2), y, 7, 10, col); }
      if (k === 1) for (let i = 0; i < 4; i++) { const x = i * 256 + 40; box(x, 110, 84, 100, 4, '#8a5a3a', 0); c.fillStyle = '#fbeedb'; c.fillRect(x + 9, 119, 66, 82); oval(x + 42, 164, 18, 23, '#f0c295'); oval(x + 36, 160, 2, 3, INK); oval(x + 48, 160, 2, 3, INK); c.fillStyle = '#3c3350'; if (i % 2) { rr(x + 28, 130, 28, 14, 7); c.fill(); } else { oval(x + 42, 138, 20, 7, '#e8d06a'); } rr(x + 130, base - 96, 66, 96, 8); c.fillStyle = col; c.fill(); c.fillStyle = '#b36a60'; c.fillRect(x + 138, base - 84, 50, 32); c.fillRect(x + 138, base - 44, 50, 32); }
      if (k === 2) { c.fillStyle = col; c.fillRect(0, base - 40, SW, 6); c.fillRect(0, base - 12, SW, 12); for (let x = 0; x < SW; x += 32) { c.fillRect(x + 4, base - 40, 4, 40); } }
    }
    c = old; P = op; return (strips[key] = cv);
  }

  function ground(x, y, col, row, L, look, own) { // one cell of floor; col,row are where it was built, so falling pieces keep their pattern
    const at = own ? (cc, r) => cc * T >= own.x && cc * T < own.x + own.w && r * T >= own.y && r * T < own.y + own.h : (cc, r) => r >= ROWS || (cc < 0 || cc >= L.w ? r > 11 : r >= 0 && [1, 5, 6, 7].includes(look[r * L.w + cc])), top = !at(col, row - 1), v = hash(col * 3 + row * 71);
    c.fillStyle = P.body; c.fillRect(x - 0.3, y - 0.3, T + 0.6, T + 0.6); c.fillStyle = P.dot;
    if (W === 'shop') { c.fillStyle = (col + row) % 2 ? P.body : P.dot; c.fillRect(x - 0.3, y - 0.3, T + 0.6, T + 0.6); } else if (W === 'moon') { if (v > 0.55) oval(x + 8 + v * 14, y + 18, 5, 3, P.dot); }
    else if (W === 'home') { c.fillRect(x, y + 15, T, 2); c.fillRect(x + (row % 2 ? 9 : 23), y, 2, 15); c.fillRect(x + (row % 2 ? 23 : 9), y + 17, 2, 15); } else { c.fillRect(x, y + 30, T, 2); c.fillRect(x + (row % 2 ? 15 : 31), y, 2, T); }
    if (top) { c.fillStyle = P.top; c.fillRect(x - 0.3, y, T + 0.6, 9); c.fillStyle = P.edge; c.fillRect(x - 0.3, y + 9, T + 0.6, 3); if (W === 'lane' && v > 0.7) lineTo([[x + 12, y], [x + 10, y - 5]], '#6fa267', 2), lineTo([[x + 14, y], [x + 17, y - 6]], '#6fa267', 2); }
    c.fillStyle = INK; if (top) c.fillRect(x - 1, y - 1.2, T + 2, 2.6); if (!at(col - 1, row)) c.fillRect(x - 1.2, y, 2.6, T); if (!at(col + 1, row)) c.fillRect(x + T - 1.4, y, 2.6, T); if (!at(col, row + 1) && row < ROWS - 1) c.fillRect(x, y + T - 1.4, T, 2.6);
  }
  const brick = (x, y, w, h) => { box(x + 1, y + 1, w - 2, h - 2, 5, P.brick); c.fillStyle = P.brick2; for (let i = 0; i < Math.round(w / T); i++) for (let j = 0; j < Math.round(h / T); j++) { rr(x + i * T + 5, y + j * T + 21, T - 10, 5, 2); c.fill(); oval(x + i * T + 8, y + j * T + 8, 1.8, 1.8, P.brick2); oval(x + i * T + T - 8, y + j * T + 8, 1.8, 1.8, P.brick2); } };
  const spike = (x, y, down) => { for (let i = 0; i < 2; i++) { const a = x + 2 + i * 14, b = down ? y : y + T, t = down ? y + 25 : y + 7; poly([[a, b], [a + 7, t], [a + 14, b]], '#e9eef2', 2.2); poly([[a + 7, t], [a + 14, b], [a + 8, b]], '#b3bdc9'); } };
  const forkShape = (len, w, col = '#dfe6ec') => { box(-len / 2, -2.6, len * 0.62, 5.2, 2.6, col, 2); box(len * 0.08, -w / 2, len * 0.16, w, 4, col, 2); for (const d of [-1, 0, 1]) box(len * 0.2, d * (w / 2 - 2.4) - 2, len * 0.32, 4, 2, col, 1.6); };

  // --- every entity look
  const S_ = { // (d, x, y, w, h, st, f, S, i)
    brick: (d, x, y, w, h) => brick(x, y, w, h),
    plank: (d, x, y, w) => { for (let i = 0; i < w / 16; i++) box(x + i * 16 + 0.8, y + 1, 14.4, 13, 3, i % 2 ? '#c98f5a' : '#b97c49', 2); lineTo([[x, y + 5], [x + w, y + 5]], '#f4ead2', 2); },
    spike: (d, x, y, w) => { for (let i = 0; i < w / T; i++) spike(x + i * T, y); },
    glass: (d, x, y, w) => { c.globalAlpha = 0.16 + 0.1 * Math.sin(time / 30); rr(x + 2, y + 2, w - 4, 8, 4); c.fillStyle = '#dff6ff'; c.fill(); c.globalAlpha = 1; },
    secret: (d, x, y, w, h, st, f) => { if (f) { box(x + 1, y + 1, w - 2, h - 2, 6, '#8a6fae'); text('HA', x + w / 2, y + h / 2 + 1, 13, '#fff'); } },
    gift: (d, x, y, w, h, st, f) => { box(x + 1, y + 1, w - 2, h - 2, 5, f ? '#b9a99a' : '#6f5aa8'); c.fillStyle = f ? '#9c8d80' : '#ffcf4a'; c.fillRect(x + 13, y + 2.4, 6, h - 4.8); c.fillRect(x + 2.4, y + 13, w - 4.8, 6); if (!f) { oval(x + 11, y - 1, 6, 4, '#ffcf4a', 2); oval(x + 21, y - 1, 6, 4, '#ffcf4a', 2); } },
    plat: (d, x, y, w) => { box(x, y, w, 14, 6, P.brick); c.fillStyle = P.brick2; c.fillRect(x + 6, y + 8, w - 12, 3); },
    shelf: (d, x, y, w) => { box(x, y, w, 14, 4, W === 'home' ? '#c98f5a' : '#e36a56'); box(x + w / 2 - 17, y + 4, 34, 13, 3, '#fff8ea', 1.6); text('0.99', x + w / 2, y + 11, 10, INK); },
    lift: (d, x, y, w) => { box(x, y, w, 15, 4, '#8393b3'); poly([[x + w / 2 - 7, y + 11], [x + w / 2 + 7, y + 11], [x + w / 2, y + 4]], '#ffe6a3'); },
    pad: (d, x, y, w, h, st, f, S, i) => { const k = D.pads.get(i) || 0; box(x + 3, y + 10 , w - 6, 6, 2, '#7a5268', 2); lineTo([[x + 8, y + 11], [x + 24, y + 7 - k], [x + 8, y + 5 - k]], INK, 2.4); box(x, y - k, w, 7, 3.5, '#f06f5b', 2.2); },
    door: (d, x, y, w, h, st, f, S, i) => {
      const bite = D.biter === i, run = d.legs && st > 0 && S.e[i * F + 6] < d.dist, up = d.look === 'rocketdoor' && st > 0;
      if (run) { const a = Math.sin(time * 0.7) * 9; lineTo([[x + 12, y + h - 8], [x + 12 + a, y + h + 1]], INK, 4); lineTo([[x + w - 12, y + h - 8], [x + w - 12 - a, y + h + 1]], INK, 4); y -= 8; }
      if (up) poly([[x + 8, y + h], [x + w - 8, y + h], [x + w / 2, y + h + 26 + Math.sin(time) * 8]], '#ffb52e', 2);
      box(x - 3, y - 1, w + 6, h + 1, 8, '#fff8ea'); box(x + 3, y + 5, w - 6, h - 5, 5, '#3f8f86');
      if (bite) { eyes(x + w / 2, y + 17, 1.2, 1); teeth(x + 5, y + 28, w - 10, 28, 4); } else { rr(x + 9, y + 11, w - 18, 17, 3); c.fillStyle = '#ffe6a3'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); if (d.kill && !up && (time + i * 53) % 190 < 14) eyes(x + w / 2, y + 19, 0.8, 1); else lineTo([[x + w / 2, y + 11], [x + w / 2, y + 28]], INK, 2); oval(x + w - 11, y + 41, 2.6, 2.6, '#ffcf4a', 1.4); c.fillStyle = '#2f756e'; c.fillRect(x + 10, y + 49, w - 20, 3); }
      box(x + w / 2 - 17, y - 14, 34, 13, 4, '#c8374a', 2); text('HOME', x + w / 2, y - 7, 9.5, '#fff');
    },
    nest: (d, x, y, w, h, st, f, S, i) => {
      const on = S.cp === i, bite = D.biter === i; if (bite) { teeth(x - 2, y - 6, w + 4, 30, 5); eyes(x + w / 2, y - 14, 1, 1); return; }
      if (on) { lineTo([[x + w / 2, y + 12], [x + w / 2, y - 22]], INK, 2.6); poly([[x + w / 2, y - 24], [x + w / 2 + 20 + Math.sin(time / 9) * 2, y - 17], [x + w / 2, y - 10]], '#ffcf4a', 2); }
      oval(x + w / 2, y + 14, 17, 11, '#c9914f', 2.4); for (let j = 0; j < 6; j++) lineTo([[x + 2 + j * 5, y + 11 + (j % 2) * 5], [x + 9 + j * 5, y + 17 - (j % 3) * 4]], j % 2 ? '#e8bd78' : '#9a6a35', 2); oval(x + w / 2, y + 7, 12, 4, '#6d4526');
    },
    cloud: (d, x, y, w, h, st, f, S, i) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 15, y + 17, 12, 0, 7); c.arc(x + 31, y + 12, 15, 0, 7); c.arc(x + 47, y + 17, 12, 0, 7); c.rect(x + 13, y + 16, 36, 13); c.fillStyle = INK; c.save(); c.lineWidth = 5; c.strokeStyle = W === 'moon' ? '#8b7fbd' : '#9cc3c8'; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore(); if (D.biter === i) { eyes(x + w / 2, y + 9, 1.1, 1); teeth(x + 19, y + 15, 24, 12, 4); } },
    cloudy: (d, x, y, w, h, st, f, S, i) => { c.save(); c.translate(x, y); S_.cloud(d, 0, 0, 62, 28, 0, 0, S, -9); eyes(31, 12, 1, 1); c.restore(); },
    zone: (d, x, y, w, h) => { const col = d.rev ? '#e058c0' : '#9fe8f0'; c.globalAlpha = 0.13; c.fillStyle = col; c.fillRect(x, y, w, h); c.globalAlpha = 0.6; for (let i = 0; i < w * h / 2600; i++) { const a = hash(i + 3), b = hash(i + 40), sp = time * (0.6 + a); let px = x + a * w, py = y + b * h; if (d.up) py = y + h - ((b * h + sp * 3) % h); else if (d.wind) px = x + w - ((a * w + sp * 3) % w); else px = x + ((a * w + sp * (i % 2 ? 1 : -1)) % w + w) % w; if (d.rev) text(i % 2 ? '→' : '←', px, py, 15, col); else if (d.up) lineTo([[px, py], [px, py + 13]], col, 2.4); else lineTo([[px, py], [px + 16, py]], col, 2.4); } c.globalAlpha = 1; },
    saw: (d, x, y, w) => { c.save(); c.translate(x + w / 2, y + w / 2); c.rotate(time / 7); c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, r = i % 2 ? 12 : 17; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#dfe6ec'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); oval(0, 0, 5, 5, '#c8374a', 2); c.restore(); },
    bread: (d, x, y, w, h, st, f, S, i) => { const a = Math.sin(time / 5) * 3, s = Math.sign(S.e[i * F + 2]) || -1; lineTo([[x + 8, y + h - 5], [x + 8 + a, y + h]], INK, 3); lineTo([[x + w - 8, y + h - 5], [x + w - 8 - a, y + h]], INK, 3); box(x + 1, y, w - 2, h - 4, 7, '#c9813f'); rr(x + 4.5, y + 3.5, w - 9, h - 11, 5); c.fillStyle = '#f7d79b'; c.fill(); eyes(x + w / 2 + s * 2, y + 11, 0.8, 1); lineTo([[x + w / 2 + s * 2 - 3, y + 19], [x + w / 2 + s * 2 + 3, y + 19]], INK, 1.8); },
    forky: (d, x, y, w, h, st, f, S, i) => { const a = Math.sin(time / 4) * 3, s = Math.sign(S.e[i * F + 2]) || -1; lineTo([[x + 9, y + h - 5], [x + 9 + a, y + h]], INK, 3); lineTo([[x + w - 9, y + h - 5], [x + w - 9 - a, y + h]], INK, 3); for (const q of [3, 11, 19]) poly([[x + q, y + 8], [x + q + 2.4, y - 7], [x + q + 4.8, y + 8]], '#eef3f6', 2); box(x + 1, y + 6, w - 2, h - 11, 7, '#cfd8e0'); eyes(x + w / 2 + s * 2, y + 15, 0.8, 1); },
    fork: (d, x, y, w, h, st, f, S, i) => { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(Math.atan2(S.e[i * F + 3], S.e[i * F + 2])); forkShape(38, 17); c.restore(); },
    rake: (d, x, y, w, h, st, f, S, i) => { c.save(); c.translate(x + w / 2, y + h / 2); if (S.e[i * F + 2] < 0) c.scale(-1, 1); box(-20, -2.5, 30, 5, 2.5, '#c98f5a', 2); box(8, -10, 6, 20, 2, '#d85a4a', 2); for (const q of [-8, -1, 6]) box(13, q, 8, 3, 1, '#dfe6ec', 1.4); c.restore(); },
    staple: (d, x, y, w, h) => { lineTo([[x + 4, y + 2], [x + 4, y + h - 2]], INK, 6); lineTo([[x + 2, y + 3], [x + w - 2, y + 3]], INK, 6); lineTo([[x + 2, y + h - 3], [x + w - 2, y + h - 3]], INK, 6); lineTo([[x + w - 2, y + 3], [x + 4, y + 3], [x + 4, y + h - 3], [x + w - 2, y + h - 3]], '#dfe6ec', 3); },
    toast: (d, x, y, w, h) => { box(x + 4, y - 4, 26, 26, 7, '#b9713a'); box(x + 8, y, 18, 18, 5, '#e8b06a', 0); },
    letter: (d, x, y, w, h) => { box(x, y - 1, w, h + 3, 3, '#fff8ea'); lineTo([[x + 2, y + 1], [x + w / 2, y + 11], [x + w - 2, y + 1]], INK, 2); oval(x + w / 2, y + 12, 3.4, 3.4, '#c8374a'); },
    can: (d, x, y, w, h) => { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(-time / 7); oval(0, 0, w / 2, h / 2, '#dfe6ec', 2.4); oval(0, 0, w / 2 - 5, h / 2 - 5, '#f06f5b', 1.6); lineTo([[-5, 0], [5, 0]], '#fff', 3); c.restore(); },
    can4: (d, x, y, w, h) => { for (let i = 0; i < w / 21; i++) { box(x + i * 21 + 1, y + 1, 19.5, h - 2, 4, i % 2 ? '#5fae9a' : '#f06f5b'); c.fillStyle = '#fff8ea'; c.fillRect(x + i * 21 + 3, y + 10, 15.5, 11); } },
    trolley: (d, x, y, w, h) => { lineTo([[x + 2, y - 4], [x + 8, y]], INK, 3); poly([[x + 4, y], [x + w - 2, y + 3], [x + w - 8, y + 20], [x + 9, y + 20]], '#cfe0e6', 2.4); for (let i = 0; i < 4; i++) lineTo([[x + 12 + i * 8, y + 3], [x + 13 + i * 7, y + 18]], '#7d8c98', 1.6); oval(x + 13, y + 27, 4.6, 4.6, '#c8374a', 2); oval(x + w - 12, y + 27, 4.6, 4.6, '#c8374a', 2); },
    pigeon: (d, x, y, w, h) => { const f = Math.sin(time / 3) * 9; oval(x + 16, y + 12, 13, 9, '#93a0b8', 2.2); oval(x + 5, y + 6, 6.4, 6, '#7e8cab', 2.2); oval(x + 4, y + 5, 1.4, 1.6, INK); poly([[x - 1, y + 6], [x - 7, y + 8], [x - 1, y + 9]], '#ffb52e', 1.4); poly([[x + 11, y + 9], [x + 24, y + 9], [x + 20, y + 2 - f]], '#b7c1d3', 2); },
    pan: (d, x, y, w, h) => { box(x + 26, y + 6, 30, 7, 3, '#3c3350', 2); box(x, y, 34, h - 4, 9, '#4d4664'); rr(x + 4, y + 3, 26, 5, 2); c.fillStyle = '#7a7296'; c.fill(); },
    meteor: (d, x, y, w, h) => { poly([[x + 6, y + 4], [x + 30, y - 26], [x + w - 2, y + 14]], '#ff9a4a'); oval(x + w / 2, y + h / 2, w / 2, h / 2, '#8a6f8f', 2.4); oval(x + 12, y + 13, 4, 3.4, '#6b5273'); oval(x + 22, y + 22, 3, 2.6, '#6b5273'); },
    sun: (d, x, y, w, h) => { c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(time / 40); for (let i = 0; i < 10; i++) { c.rotate(6.283 / 10); poly([[24, -6], [36, 0], [24, 6]], '#ff9a2e', 2); } c.restore(); oval(x + w / 2, y + h / 2, 25, 25, '#ffcf4a', 2.6); eyes(x + w / 2, y + 26, 1.6, 1); teeth(x + w / 2 - 12, y + 35, 24, 11, 4); },
    rover: (d, x, y, w, h) => { box(x + 2, y + 8, w - 4, 14, 5, '#efeaf7'); lineTo([[x + 12, y + 8], [x + 12, y - 4]], INK, 2.4); box(x + 5, y - 9, 14, 8, 2, '#7ad0d6', 2); for (const q of [8, 24, 40]) oval(x + q, y + 25, 6.4, 6.4, '#6c5fa3', 2.2); },
    gnome: (d, x, y, w, h, st, f, S, i) => { const b = D.biter === i || st > 0; box(x + 3, y + 22, w - 6, h - 22, 5, '#4a86b8'); oval(x + w / 2, y + 20, 9, 8, '#f3c9a5', 2); poly([[x + 3, y + 16], [x + w - 3, y + 16], [x + w / 2, y - 6]], '#c8374a', 2.4); poly([[x + 4, y + 21], [x + w - 4, y + 21], [x + w / 2, y + 36]], '#fff', 2); if (b) { eyes(x + w / 2, y + 18, 0.8, 1); teeth(x + 6, y + 23, w - 12, 9, 3); } else { oval(x + 8.6, y + 18, 1.5, 1.8, INK); oval(x + 15.4, y + 18, 1.5, 1.8, INK); } },
    lamp: (d, x, y, w, h, st) => { if (!st || st < 0) lineTo([[x + w / 2, 0], [x + w / 2, y]], INK, 2.4); poly([[x + 12, y], [x + w - 12, y], [x + w, y + h - 6], [x, y + h - 6]], '#ffcf4a', 2.6); oval(x + w / 2, y + h - 4, 9, 6, '#fff4cf', 2); },
    tile: (d, x, y, w, h) => { box(x + 1, y + 1, w - 2, h - 2, 3, '#efe9dd'); for (let i = 0; i < 9 * w / 64; i++) oval(x + 7 + hash(i) * (w - 14), y + 7 + hash(i + 9) * (h - 14), 1.6, 1.6, '#b7b0a2'); },
    fridge: (d, x, y, w, h) => { box(x + 1, y + 1, w - 2, h - 2, 8, '#e4f1f0'); if (h > 40) { c.fillStyle = INK; c.fillRect(x + 2, y + h * 0.36, w - 4, 2.4); } box(x + 8, y + h * 0.36 + 7, 5, Math.min(22, h * 0.3), 2, '#8aa5ab', 1.6); eyes(x + w / 2 + 6, y + Math.min(18, h / 2), 1, 1); },
    copier: (d, x, y, w, h) => { box(x + 1, y + 8, w - 2, h - 9, 5, '#cfd3de'); box(x + 6, y + 1, w - 20, 9, 3, '#8393b3'); c.fillStyle = '#a9e0d2'; c.fillRect(x + w - 19, y + 13, 11, 6); c.fillStyle = '#fff'; c.fillRect(x + 8, y + 20, w - 34, 4); },
    desk: (d, x, y, w, h) => { box(x, y + 6, w, 8, 3, '#c98f5a'); box(x + 5, y + 13, 14, h - 14, 2, '#a4683c'); box(x + w - 19, y + 13, 14, h - 14, 2, '#a4683c'); box(x + 22, y - 9, 20, 15, 3, '#48547a', 2); },
    post: (d, x, y, w, h) => { box(x + 6, y + 10, w - 12, h - 11, 7, '#3f8f86'); box(x + 2, y + 1, w - 4, 15, 7, '#2f756e'); rr(x + 16, y + 24, w - 32, 6, 3); c.fillStyle = INK; c.fill(); eyes(x + w / 2, y + 40, 1.2, 1); },
    satellite: (d, x, y, w, h) => { for (const q of [0, w - 20]) { box(x + q, y + 5, 20, h - 10, 2, '#4a7fc0'); lineTo([[x + q + 10, y + 6], [x + q + 10, y + h - 6]], '#a9d0ff', 1.6); } box(x + w / 2 - 13, y, 26, h - 2, 6, '#efeaf7'); eyes(x + w / 2, y + 14, 1, 1); },
    hud: (d, x, y, w, h) => { box(x, y, w, h, 12, '#2b1d2e', 0); rr(x + 3, y + 3, w - 6, h - 6, 9); c.lineWidth = 2; c.strokeStyle = '#ffcf4a'; c.stroke(); text(w > 100 ? `GERALD #${D.count || 1}` : `#${D.count || 1}`, x + w / 2, y + h / 2 + 1, w > 100 ? 17 : 14, '#fff8ea'); },
    cabinet: (d, x, y, w, h) => { box(x + 1, y + 1, w - 2, h - 2, 4, '#8fa3b8'); for (let i = 0; i < h / T; i++) { rr(x + 6, y + 6 + i * 31, w - 12, 20, 3); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = INK; c.fillRect(x + 11, y + 13 + i * 31, 10, 3); } eyes(x + w / 2, y + 16, 0.8, 1); },
    carriage: (d, x, y, w, h) => { box(x, y, w, h - 14, 10, '#d85a4a'); c.fillStyle = '#fff8ea'; c.fillRect(x + 2, y + 44, w - 4, 6); for (let i = 0; i < 6; i++) box(x + 14 + i * 62, y + 13, 44, 24, 5, '#ffe6a3', 2); for (let i = 0; i < 6; i++) oval(x + 34 + i * 62, y + h - 12, 11, 11, '#3c3350', 2.4); },
    train: (d, x, y, w, h, st, f, S, i) => { const s = d.vx > 0; box(x, y, w, h - 6, 12, '#4a86b8'); c.fillStyle = '#ffcf4a'; c.fillRect(x + 2, y + h - 22, w - 4, 6); for (let k = 0; k < 7; k++) box(x + (s ? 14 : 58) + k * 46, y + 9, 34, 20, 4, '#ffe6a3', 2); const fx = s ? x + w - 24 : x + 24; eyes(fx, y + 17, 1.3, 1); teeth(fx - 16, y + 28, 32, 16, 5); for (let k = 0; k < 7; k++) oval(x + 30 + k * 54, y + h - 5, 8, 6, '#3c3350', 2); },
    shredder: (d, x, y, w, h) => { box(x - 420, y - 10, w + 420, h + 40, 8, '#48547a'); for (let j = 0; j < 14; j++) { c.save(); c.translate(x + w - 4, y + 16 + j * 34); c.rotate(time / 5 * (j % 2 ? 1 : -1)); for (let k = 0; k < 4; k++) { c.rotate(1.5708); poly([[2, -6], [22, 0], [2, 6]], '#dfe6ec', 2); } oval(0, 0, 7, 7, '#8393b3', 2); c.restore(); } text('YOUR REVIEW', x - 60, 200, 24, '#ffe6a3'); },
  };
  S_.fridge1 = S_.fridge; S_.rocketdoor = S_.door;

  // --- the frame. V: { x: camera, w: view width in units, S, prev, k: 0..1 between ticks, fx, ghosts, shake }
  const lerp = (a, b, k) => a + (b - a) * k;
  D.frame = (ctx, V) => {
    c = ctx; const { S, prev, k } = V, L = S.L, e = S.e; W = L.bg || SG.WORLDS[L.world].id; P = PAL[W]; time = V.time;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, V.w, H + 400);
    for (let n = 0; n < 3; n++) { const im = strip(W, n), off = (V.x * [0.12, 0.3, 0.55][n]) % SW; for (let x = -off; x < V.w; x += SW) c.drawImage(im, x, 0, SW, H); }
    if (W !== 'tube') { c.globalAlpha = 0.22; c.fillStyle = P.sky[1]; c.fillRect(0, 0, V.w, H); c.globalAlpha = 1; }
    c.save(); c.translate(-V.x, 0);
    const X0 = V.x - 40, X1 = V.x + V.w + 40, look = L.look ||= new Uint8Array(L.w * ROWS); look.set(L.grid);
    const pos = (i) => { const a = i * F; return prev && Math.abs(prev[a] - e[a]) < 40 && Math.abs(prev[a + 1] - e[a + 1]) < 40 ? [lerp(prev[a], e[a], k), lerp(prev[a + 1], e[a + 1], k)] : [e[a], e[a + 1]]; };
    L.ents.forEach((d, i) => { if (d.look === 'ground' && e[i * F] === d.x && e[i * F + 1] === d.y && !e[i * F + 5] && !(e[i * F + 4] >= 0 && d.delay)) for (let a = 0; a < d.w / T; a++) for (let b = 0; b < d.h / T; b++) { const r = d.y / T + b, q = d.x / T + a; if (r >= 0 && r < ROWS && q < L.w) look[r * L.w + q] = 1; } });
    const ent = (i) => { const d = L.ents[i], st = e[i * F + 4], f = e[i * F + 5]; if (f === 2 || d.hide && st <= (d.delay || 0)) return; const [x, y] = pos(i); if (x > X1 || x + d.w < X0 - 60 && d.look !== 'shredder') return;
      if (d.ghost && f) c.globalAlpha = 0.28; const wob = d.solid && d.tr && st >= 0 && st <= (d.delay || 0) && d.delay ? Math.sin(time * 2) * 1.6 : 0;
      if (d.look === 'ground') { if (!f && e[i * F] === d.x && e[i * F + 1] === d.y && !wob) return void (c.globalAlpha = 1); for (let a = 0; a < d.w / T; a++) for (let b = 0; b < d.h / T; b++) ground(x + a * T + wob, y + b * T, d.x / T + a, d.y / T + b, L, look, d); } else (S_[d.look] || S_.brick)(d, x + wob, y, d.w, d.h, st, f, S, i);
      c.globalAlpha = 1; };
    for (const s of L.signs) { const x = s.x * T; if (x > X1 || x < X0 - 160) continue; const y = (13 - s.h) * T, ws = s.text.split(' '), ln = ['']; for (const w of ws) { if ((ln[ln.length - 1] + w).length > 13) ln.push(''); ln[ln.length - 1] += (ln[ln.length - 1] ? ' ' : '') + w; } c.font = `700 13px ${FONT}`; const w = Math.max(...ln.map((q) => c.measureText(q).width)) + 20, h = ln.length * 16 + 12; box(x + 12, y - 40, 7, 40, 2, '#a4683c', 2); box(x + 16 - w / 2, y - 34 - h, w, h, 5, '#f7e3bd'); ln.forEach((q, i) => text(q, x + 16, y - 34 - h + 14 + i * 16, 13, INK)); }
    L.ents.forEach((d, i) => { if (d.behind || d.look === 'nest' || d.look === 'door' || d.look === 'zone') ent(i); });
    for (let r = 0; r < ROWS; r++) for (let q = Math.floor(X0 / T); q <= X1 / T; q++) { const t = q < 0 || q >= L.w ? +(r > 11) : look[r * L.w + q], x = q * T, y = r * T; if (!t) continue; // innocent-looking traps are painted as part of the floor, so no seam gives them away
      if (t === 1) ground(x, y, q, r, L, look); else if (t === 2) brick(x, y, T, T); else if (t === 3) spike(x, y); else if (t === 4) spike(x, y, 1);
      else if (t === 7) { ground(x, y, q, r, L, look); c.fillStyle = '#bfeaf5'; c.fillRect(x, y, T, 9); lineTo([[x + 7, y + 6], [x + 15, y + 3]], '#fff', 2); } else { c.fillStyle = '#4d4664'; c.fillRect(x - 0.3, y, T + 0.6, T); c.fillStyle = INK; c.fillRect(x, y - 1.2, T, 2.6); const s = t === 6 ? 1 : -1, o = ((time * 2 * s) % T + T) % T; c.save(); c.beginPath(); c.rect(x, y + 2, T, 20); c.clip(); for (const b of [-T, 0, T]) lineTo([[x + o + b + 12 - 5 * s, y + 6], [x + o + b + 12 + 3 * s, y + 12], [x + o + b + 12 - 5 * s, y + 18]], '#ffcf4a', 3); c.restore(); } }
    for (const m of V.ghosts) if (m[0] > X0 && m[0] < X1) { c.globalAlpha = 0.8; oval(m[0], m[1] - 1, 15, 3.6, '#ffc93d'); oval(m[0] - 9, m[1] - 1, 5, 2.4, '#fff4dc'); c.save(); c.translate(m[0] + 4, m[1] - 2); c.rotate(m[2]); D.hat(c, 0, 0); c.restore(); c.globalAlpha = 1; }
    L.ents.forEach((d, i) => { if (!(d.behind || d.look === 'nest' || d.look === 'door' || d.look === 'zone')) ent(i); });
    if (V.hero) D.gerald(c, V.hero.x, V.hero.y, V.hero);
    for (const p of V.fx) { const a = Math.min(1, p.life / 14); c.globalAlpha = a; c.save(); c.translate(p.x, p.y); c.rotate(p.r || 0); if (p.k === 'shell') poly([[-p.s, 0], [-p.s * 0.4, -p.s * 0.8], [p.s * 0.6, -p.s * 0.6], [p.s, p.s * 0.3], [0, p.s * 0.7]], '#f0c295', 1.8); else if (p.k === 'yolk') oval(0, 0, p.s, p.s * 0.85, '#ffc93d'); else if (p.k === 'hat') D.hat(c, 0, 0); else if (p.k === 'bit') { c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); } else oval(0, 0, p.s, p.s, p.c || '#fff'); c.restore(); }
    c.globalAlpha = 1; c.restore();
    if (L.dark) { const [hx, hy] = V.light, q = c.createRadialGradient(hx, hy, 60, hx, hy, 185); q.addColorStop(0, '#0b081a00'); q.addColorStop(1, '#0b081af5'); c.fillStyle = q; c.fillRect(0, 0, V.w, H + 400); }
  };
  D.pads = new Map(); D.biter = -1; D.box = (ctx, ...a) => { c = ctx; box(...a); }; D.oval = (ctx, ...a) => { c = ctx; oval(...a); }; D.text = (ctx, ...a) => { c = ctx; text(...a); };
  SG.D = D;
})();
