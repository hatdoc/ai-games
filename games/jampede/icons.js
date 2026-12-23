// Jampede icons and map thumbnails, drawn with canvas paths (64x64 units). Used by the HUD, the help page and the item tokens in the world.
(() => {
  const J = globalThis.JP, INK = '#3b1026';
  const FLAV = [['Strawberry', '#e0344b'], ['Blueberry', '#3f62d8'], ['Apricot', '#f58a1f'], ['Kiwi', '#6fbf3a'], ['Plum', '#8d45b8'], ['Lemon', '#f2cb2b'], ['Raspberry', '#ee5fa7'], ['Mint', '#25b3a0']];
  const D = {
    jar(c) { rr(c, 18, 24, 28, 28, 7, '#ffe9c4'); rr(c, 20, 32, 24, 18, 5, '#e0344b', 0); rr(c, 16, 14, 32, 11, 4, '#fff'); for (let i = 0; i < 4; i++) { c.fillStyle = '#e0344b'; c.fillRect(18 + i * 8, 15, 4, 9); } plus(c, 48, 48); },
    spoon(c) { c.save(); c.translate(32, 32); c.rotate(0.75); rr(c, -3.5, -4, 7, 32, 3.5, '#c98a4b'); el(c, 0, -14, 10, 13, '#dba164'); el(c, 0, -14, 6, 8.5, '#e0344b', 0); c.restore(); plus(c, 48, 48); },
    pepper(c) { p(c, 'M20 22C16 36 24 50 46 52C36 46 38 36 40 24C36 16 24 14 20 22Z', '#e8432e'); p(c, 'M30 18C28 10 34 8 38 10', null, '#4b9a3a', 5); p(c, 'M25 26C24 34 28 40 32 43', null, '#ffb59c', 3); },
    ladle(c) { p(c, 'M42 8C46 8 48 12 45 14L38 34', null, INK, 9); p(c, 'M42 8C46 8 48 12 45 14L38 34', null, '#f2b82b', 5); p(c, 'M12 34H46C46 50 38 56 29 56C20 56 12 50 12 34Z', '#f7c93e'); el(c, 29, 35, 16, 4.5, '#e0344b'); },
    clogs(c) { p(c, 'M8 40C8 28 14 24 22 28C30 34 44 32 54 40C58 46 54 50 48 50H14C9 50 8 46 8 40Z', '#f0a63a'); el(c, 18, 32, 9, 5, '#7a3f1d'); el(c, 42, 41, 4, 2.5, '#e0344b', 0); p(c, 'M52 24L58 18M54 30L61 28', null, INK, 3); },
    mitts(c) { p(c, 'M20 34C10 32 8 22 14 20C19 19 21 24 23 25C22 12 28 8 35 8C44 8 48 15 47 26L45 44H22Z', '#3f9fc0'); rr(c, 19, 42, 29, 12, 4, '#fff'); for (let i = 0; i < 3; i++) { c.fillStyle = '#e0344b'; c.fillRect(22 + i * 9, 44, 4, 8); } },
    fork(c) { c.save(); c.translate(32, 32); c.rotate(0.6); rr(c, -3.5, 0, 7, 27, 3.5, '#b9c4d2'); p(c, 'M-11 -26V-10C-11 0 11 0 11 -10V-26H6V-11H2.5V-26H-2.5V-11H-6V-26Z', '#dfe7f0'); c.restore(); },
    lid(c) { el(c, 32, 34, 23, 21, '#a9b6c6'); el(c, 32, 31, 23, 20, '#dfe7f0'); el(c, 32, 31, 15, 12.5, '#e0344b', 2); p(c, 'M22 28C24 22 30 20 35 21', null, '#ffc2c9', 4); },
    butter(c) { p(c, 'M10 34L22 22H56L46 34Z', '#fff0a6'); p(c, 'M10 34H46V48H10Z', '#ffdc5c'); p(c, 'M46 34L56 22V36L46 48Z', '#e9ba35'); p(c, 'M16 40H28', null, '#fff6c9', 3); },
    cork(c) { c.save(); c.translate(32, 32); c.rotate(-0.5); rr(c, -26, -7, 30, 15, 5, '#6f8f3c'); rr(c, 2, -5, 9, 11, 2, '#4f6b28'); rr(c, 14, -7, 13, 14, 4, '#d9a066'); c.restore(); p(c, 'M50 40L58 46M44 46L48 55', null, INK, 3); },
    snap(c) { rr(c, 8, 34, 48, 16, 4, '#c98a4b'); p(c, 'M14 34C14 12 50 12 50 34', null, INK, 8); p(c, 'M14 34C14 12 50 12 50 34', null, '#c9d3df', 4); el(c, 32, 40, 6, 4, '#f2cb2b'); for (const x of [20, 44]) p(c, `M${x - 4} 34L${x} 26L${x + 4} 34Z`, '#c9d3df', INK, 2); },
    mouse(c) { p(c, 'M8 44C8 28 24 22 38 26C50 29 58 40 58 46H10Z', '#9fb0c4'); el(c, 34, 24, 8, 8, '#f4a8b8'); el(c, 49, 37, 2.6, 2.6, INK, 0); el(c, 18, 48, 6, 6, '#f2cb2b'); el(c, 44, 48, 6, 6, '#f2cb2b'); p(c, 'M16 28V16M9 14H23', null, INK, 5); },
    teapot(c) { p(c, 'M44 26C58 22 58 40 44 40', null, INK, 8); p(c, 'M44 26C58 22 58 40 44 40', null, '#7cc6b4', 4); p(c, 'M16 32L4 22L8 38L18 44Z', '#7cc6b4'); el(c, 31, 34, 18, 14, '#9adcca'); el(c, 31, 20, 9, 3.5, '#7cc6b4'); el(c, 31, 14, 3.5, 3.5, '#e0344b'); el(c, 21, 51, 6, 6, '#f2cb2b'); el(c, 41, 51, 6, 6, '#f2cb2b'); },
    pickle(c) { c.save(); c.translate(32, 32); c.rotate(0.5); el(c, 0, 0, 12, 24, '#7a9a2e'); for (const [x, y] of [[-5, -12], [5, -6], [-6, 4], [4, 12], [-2, 17]]) el(c, x, y, 2, 2, '#a9c65a', 0); el(c, -4, -3, 2.4, 3, INK, 0); el(c, 5, -3, 2.4, 3, INK, 0); p(c, 'M-4 8C-1 4 3 4 6 8', null, INK, 2.5); c.restore(); },
  };
  function p(c, d, fill, stroke = INK, lw = 3) { const P = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(P); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.stroke(P); } }
  function el(c, x, y, a, b, fill, lw = 3) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }
  function rr(c, x, y, w, h, r, fill, lw = 3) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }
  function plus(c, x, y) { el(c, x, y, 9, 9, '#fff6df', 2.5); c.strokeStyle = '#3f8f3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke(); }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function icon(i, size = 96, token) { // token = the round coaster it sits on in the arena
    const c = cv(size, size), g = c.getContext('2d'); g.scale(size / 64, size / 64);
    if (token) { const bad = J.ITEMS[i].id === 'pickle', use = J.ITEMS[i].use; el(g, 32, 32, 30, 30, bad ? '#d7e2a4' : use ? '#cfe6f5' : '#fff3d6', 0); g.strokeStyle = bad ? '#6b7f22' : use ? '#2f7fa8' : '#e0344b'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.stroke(); g.translate(32, 32); g.scale(0.74, 0.74); g.translate(-32, -32); }
    D[J.ITEMS[i].id](g); return c;
  }
  // floorA, floorB, ground outside, wall, crate, sky/fog
  const THEME = [
    { a: '#9ccf63', b: '#8dc257', out: '#6fa844', wall: '#a08d78', crate: '#c98f4e', sky: '#bfe3ef', sun: '#fff1d0' },
    { a: '#c9b8a2', b: '#bcaa93', out: '#7b6a5c', wall: '#c4433e', crate: '#b98046', sky: '#d8c7b0', sun: '#ffe7c4' },
    { a: '#dcebf4', b: '#cfe2ef', out: '#a5c8df', wall: '#7fb4dc', crate: '#b9a07e', sky: '#cfe8f7', sun: '#ffffff' },
    { a: '#566a86', b: '#4d607b', out: '#24405c', wall: '#8b95a6', crate: '#3f9d94', sky: '#2b3f63', sun: '#ffd9a8' },
    { a: '#f1cf78', b: '#e8c266', out: '#b97f2c', wall: '#d98c1f', crate: '#f4e3a8', sky: '#f6dc9c', sun: '#fff2c8' },
    { a: '#a9684f', b: '#9b5d46', out: '#4e2c2b', wall: '#c77a45', crate: '#ecdcc0', sky: '#5b3440', sun: '#ffcf9a' },
  ];
  function thumb(m, w = 216) {
    const c = cv(w, Math.round(w * J.H / J.W)), g = c.getContext('2d'), T = THEME[m], b = J.buildMap(m, 7), s = w / J.W;
    for (let y = 0; y < J.H; y++) for (let x = 0; x < J.W; x++) {
      const i = J.idx(x, y), f = b.floor[i], k = b.cell[i]; g.fillStyle = (x + y) & 1 ? T.a : T.b; if (f === J.F.ICE) g.fillStyle = '#8fd0f2'; else if (f >= J.F.UP && f <= J.F.LEFT) g.fillStyle = '#5a5560'; g.fillRect(x * s, y * s, s + 0.5, s + 0.5);
      const box = (col, r) => { g.fillStyle = '#0003'; g.fillRect(x * s + s * 0.08, y * s + s * 0.18, s * 0.92, s * 0.86); g.fillStyle = col; g.beginPath(); g.arc(x * s + s / 2, y * s + s / 2, s * 0.5, 0, 7); if (r) g.fill(); else g.fillRect(x * s + s * 0.05, y * s + s * 0.05, s * 0.88, s * 0.88); };
      if (k === 1) box(T.wall); else if (k === 2) box(T.crate); else if (k === 3) box('#7a4a26', 1); else if (k === 4) box('#3f8f3a', 1); if (f === J.F.PAD) box('#ffd25e', 1); if (f === J.F.VENT && !k) box('#ff6a2a', 1);
    }
    return c;
  }
  globalThis.JI = { icon, thumb, THEME, FLAV, INK };
})();
