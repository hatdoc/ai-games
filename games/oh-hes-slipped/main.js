(() => {
  const O = OHS, $ = (id) => document.getElementById(id), KEY = 'oh-hes-slipped-save', A = O.audio, L = O.level, URL_ = 'https://rank-game.com/games/oh-hes-slipped';
  const fresh = () => ({ t: 0, falls: 0, best: 0, said: {} });
  const save = { rev: 0, at: null, run: fresh(), top: 0, fast: 0, wins: 0, heard: {}, mute: false }; try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
  const store = () => { if (S && !S.win && mode !== 'title') save.at = [Math.round(S.x), Math.round(-S.y - O.R)]; save.rev++; save.top = Math.max(save.top, save.run.best); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  const cv = $('c'), ctx = cv.getContext('2d'), rctx = $('rc').getContext('2d'); let W, H, DPR, touch = matchMedia('(pointer: coarse)').matches, mode = 'title', S, D, aim = [60, -40], cam, ang = 0, dir = 1, acc = 0, prev = 0, dust = [], tip = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  O.now = 0; A.set(save.mute);

  const setTouch = (t) => { touch = t; document.body.classList.toggle('touch', t); }; setTouch(touch);
  const size = () => { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; }; addEventListener('resize', size); size();
  const zoom = () => Math.min(W / 560, H / 640) * (W < H ? 1.08 : 1);
  const anchor = () => [W / 2, H * (touch ? 0.56 : 0.5)]; // where Clive sits on screen; the mouse is measured from here
  const camAt = (T) => { const s = zoom(), half = W / 2 / s; return { x: half * 2 > 1960 ? 950 : Math.max(half - 60, Math.min(1960 - half, T.x)), y: Math.min(T.y - (anchor()[1] - H / 2) / s, 120 - H / 2 / s + (touch ? 0 : 60)), s }; };

  // ── commentary
  const sp = O.Speaker({ audio: A, heard: save.heard, onLine: (l, key) => {
    $('desk').classList.toggle('quiet', !l); $('cp').classList.toggle('on', l?.who === 'P'); $('cm').classList.toggle('on', l?.who === 'M');
    if (!l) return; const cap = $('cap'), b = document.createElement('b'); b.textContent = { P: 'Pip Fairweather', M: 'Marge Bogg', C: 'Clive' }[l.who]; cap.replaceChildren(b, l.text); O.shock = key === 'shout' || key === 'huge';
  } });
  let mouth = 0; O.talk = (who) => ({ open: sp.cur?.who === who ? mouth : 0, shock: O.shock && !!sp.cur });
  const say = (key, pri) => { if (key === 'hare') hare = { t: 0, x: S.x, y: S.y, d: S.x < 950 ? 1 : -1 }; if (key.startsWith('balloon')) giftT = 0; log.push(key); if (log.length > 400) log.shift(); sp.say(key, pri); }, log = []; let hare = null, giftT = 0, area = -1, areaT = 0;
  // the area's name, its colour on the desk and scoreboard, and its sounds; the name waits until he has landed
  const TINT = ['#d3ecb4', '#ffe7a6', '#c4e6f5', '#fbcdbb', '#ffbf80', '#f5a596', '#c8b9ee', '#b3c6f5', '#ffeeb0'];
  function theme(dt) { const h = O.height(S), i = O.place(h + 0.01)[0]; A.air(i, dt); areaT = S.ground && i !== area ? areaT + dt : 0; if (areaT < 0.25) return; area = i; document.body.style.setProperty('--area', TINT[i]); const c = $('area'); c.textContent = L.zones[i][1]; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
  const faces = () => { for (const [id, f, y] of [['cp', O.pip, 108], ['cm', O.marge, 104]]) { const c = $(id).getContext('2d'); c.clearRect(0, 0, 184, 184); c.save(); c.translate(92, y); c.scale(0.86, 0.86); f(c, O.talk(id === 'cp' ? 'P' : 'M')); c.restore(); } };

  // ── slow-motion replay of a bad fall, in the corner while play goes on
  const tape = []; let rep = null;
  O.onFall = (lost, from) => { A.fx('ooh', lost / 300); if (lost < 70) return; let i = tape.length - 1; while (i > 0 && -tape[i][1] - O.R < from * 10 - 40) i--; rep = { tape: tape.slice(Math.max(0, i - 25)), f: 0, lost }; $('rl').textContent = `${Math.round(lost)} cm`; $('rep').hidden = false; };
  function replay(dt) {
    if (!rep) return; rep.f += dt * 60 * (rep.f < 60 ? 0.45 : 0.8); const q = rep.tape[Math.floor(rep.f)]; if (!q) { rep = null; $('rep').hidden = true; return; }
    const T = { x: q[0], y: q[1], hx: q[2], hy: q[3], ground: 0 }; O.scene(rctx, 528, 352, { x: Math.max(300, Math.min(1600, T.x)), y: Math.min(T.y + 40, -120), s: 0.8 }, T, { ang: q[4], dir: q[5], wide: true, best: 0 });
  }

  // ── a climb
  const show = (id) => { for (const s of document.querySelectorAll('.scr')) s.hidden = s.id !== id; const p = !id; document.body.classList.toggle('playing', p); for (const e of ['bug', 'tools', 'desk']) $(e).hidden = id === 'title' || id === 'how' || id === 'board'; $('tip').hidden = !(p && tip); for (const b of ['pn', 'pr']) { $(b).textContent = 'Start from the lawn'; delete $(b).dataset.sure; } };
  function start(anew) {
    A.init(); sp.preload(); const at = !anew && save.at; if (anew) { save.run = fresh(); save.at = null; }
    S = O.create(L, at ? [at[0], at[1] + 2] : undefined); if (at) { S.hx = S.x; S.ax = 0; S.ay = -40; } cam = camAt(S); tape.length = 0; rep = null; $('rep').hidden = true; dust = []; acc = 0; rel = [S.ax, S.ay]; mouse = null;
    D = O.Director(say, save.run); hare = null; area = -1; D.lifeBest = save.top; mode = 'play'; show(null); sp.clear(); A.fx('jingle'); D.start(O.height(S), at ? 'back' : save.wins ? 'again' : 'intro');
    $('tip').textContent = touch ? 'Drag anywhere to swing the cane. Push it into the ground to hop.' : 'Move the mouse to swing the cane. Push it into the ground to hop.'; tip = at ? 0 : 1; $('tip').hidden = !tip; store();
  }
  function won() {
    mode = 'won'; const cs = Math.max(1, Math.round(save.run.t * 100)), first = !save.wins; save.wins++; const quick = !first && cs < save.fast; save.fast = save.fast ? Math.min(save.fast, cs) : cs; save.top = Math.max(save.top, L.top); store();
    A.fx('clap', 1); sp.clear(); say(first ? 'win' : 'win2', 9); if (quick) sp.say('fast', 3);
    const wait = () => { if (mode !== 'won') return; if (sp.cur) return setTimeout(wait, 300); const f = save.run.falls; $('rp').textContent = f === 0 ? 'Not one fall. Marge would like to see your papers.' : f < 10 ? 'Hardly a scratch on the shell.' : f < 50 ? 'A few new dents, all of them earned.' : 'The lawn will miss him.'; $('rt').textContent = clock(cs); $('rb').textContent = clock(save.fast); $('rf').textContent = f; show('res'); $('desk').hidden = $('tools').hidden = $('bug').hidden = true; $('res').insertBefore($('lb'), $('ad')); lb.show(score()); save.run = fresh(); save.at = null; store(); };
    setTimeout(wait, 1500);
  }
  // board: whole centimetres until he makes it, then 2,000,000 minus hundredths of a second, so faster climbs rank higher
  const TOP = 2000000, score = () => (save.fast ? Math.max(10001, TOP - save.fast) : Math.floor(save.top)), clock = (cs) => { const s = Math.floor(cs / 100), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(s % 60).padStart(2, '0')}`; };
  const lb = leaderboard($('lb'), 'oh-hes-slipped', (v) => (v > 10000 ? clock(TOP - v) : `${v} cm`)); adBanner($('ad'));

  // ── input: the mouse is measured from Clive; a finger drags the cane from where it is; keys nudge it
  let mouse = null, rel = [60, -40], drag = null; const keys = {};
  addEventListener('pointermove', (e) => { if (mode !== 'play') return; if (e.pointerType === 'mouse') { if (touch) setTouch(false); mouse = [e.clientX, e.clientY]; } else if (drag && e.pointerId === drag.id) { const k = 1.25 / zoom(); rel[0] += (e.clientX - drag.x) * k; rel[1] += (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; clampRel(); } });
  cv.addEventListener('pointerdown', (e) => { A.init(); if (e.pointerType !== 'mouse') { if (!touch) setTouch(true); mouse = null; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (drag?.id === e.pointerId) drag = null; });
  document.addEventListener('touchmove', (e) => { if (mode === 'play') e.preventDefault(); }, { passive: false });
  const clampRel = () => { const d = Math.hypot(...rel), m = O.REACH * 1.05; if (d > m) { rel[0] *= m / d; rel[1] *= m / d; } };
  const MOVE = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  addEventListener('keydown', (e) => { if (e.target.closest?.('input')) return; if (MOVE[e.code] && mode === 'play') { e.preventDefault(); keys[e.code] = 1; } else if (e.code === 'KeyM') mute(); else if (e.code === 'KeyP' || e.code === 'Escape') mode === 'play' ? pause() : mode === 'pause' && resume(); });
  addEventListener('keyup', (e) => { delete keys[e.code]; });
  function readAim() {
    let kx = 0, ky = 0; for (const k in keys) { kx += MOVE[k][0]; ky += MOVE[k][1]; } if (kx || ky) { if (mouse) { rel = [...aim]; mouse = null; } rel[0] += kx * 7; rel[1] += ky * 7; clampRel(); }
    if (O.bot) return O.bot(S); if (!mouse) return rel; const [ax, ay] = [(S.x - cam.x) * cam.s + W / 2, (S.y - cam.y) * cam.s + H / 2], s = cam.s; return [(mouse[0] - ax) / s, (mouse[1] - ay) / s];
  }

  function tick() {
    const held = S.lift; aim = readAim(); O.step(S, aim[0], aim[1]); if ((held && !S.lift) || S.flung) { A.fx('boing'); for (let i = 0; i < 12; i++) dust.push({ x: S.x + (Math.random() - 0.5) * 60, y: S.y - (held ? 130 : -20), vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 200, r: 4 + Math.random() * 6, a: 0.8 }); } D.tick(S, aim[0], aim[1], !!sp.cur);
    if (S.tick > 170) A.fx('tick', (S.tick - 170) / 900); if (S.thud > 120) { A.fx('thud', (S.thud - 120) / 900); if (S.thud > 330 && !calm) for (let i = 0; i < 9; i++) dust.push({ x: S.x + (Math.random() - 0.5) * 40, y: S.y + O.R, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 90, r: 4 + Math.random() * 7, a: 0.7 }); } if (S.boing > 200) A.fx('boing');
    if (Math.abs(S.ax) > 25) dir = S.ax > 0 ? 1 : -1; ang += (Math.max(-0.5, Math.min(0.5, S.vx / 900)) + (S.ground ? 0 : Math.max(-0.4, Math.min(0.9, S.vy / 1500)) * dir) - ang) * 0.06;
    if (S.t % 2 === 0) { tape.push([S.x, S.y, S.hx, S.hy, ang, dir]); if (tape.length > 480) tape.shift(); }
    if (tip && S.x > 330) { tip = 0; $('tip').hidden = true; }
    if (S.win) won();
  }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - prev) / 1000 || 0); prev = now; O.now = now / 1000;
    mouth += ((sp.cur ? (A.ac && !A.mute && A.level() > 0.02 ? A.level() : 0.35 + 0.35 * Math.sin(now / 55)) : 0) - mouth) * 0.45;
    if (mode === 'play' && !O.hold) { acc += dt * 120; while (acc >= 1 && mode === 'play') { acc--; tick(); } }
    else if (mode === 'won') { for (let i = 0; i < 2; i++) O.step(S, 60, -60); }
    const T = mode === 'title' ? { x: 300, y: -330 } : S, want = camAt(T); if (!cam) cam = want; const k = mode === 'title' ? 1 : 1 - Math.exp(-dt * 14); cam = { x: cam.x + (want.x - cam.x) * k, y: cam.y + (want.y - cam.y) * k, s: want.s };
    giftT += dt; if (hare && mode === 'play' && (hare.t += dt / 2.6) > 1) hare = null;
    for (const p of dust) { p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.2; } dust = dust.filter((p) => p.a > 0);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (mode === 'title') O.scene(ctx, W, H, W < 700 ? { x: 1000, y: -330, s: H / 1050 } : { x: 940, y: -330, s: H / 800 }, O.poster, { best: 0, dir: 1, ang: 0.35, wide: true });
    else O.scene(ctx, W, H, cam, S, { ang, dir, wide: S.vy > 420, best: save.top, dust, aim: true, still: calm, falls: save.run.falls, hare, gift: D.gift ? Math.min(1, giftT / 3) : 0 });
    replay(dt); if (!$('desk').hidden) faces();
    if (mode === 'play' || mode === 'won') { if (mode === 'play') theme(dt); A.wind(O.height(S)); $('hh').textContent = `${Math.round(O.height(S))} cm`; $('hb').textContent = Math.round(Math.max(save.top, save.run.best)); $('ht').textContent = clock(save.run.t * 100); $('hf').textContent = save.run.falls; }
  }
  O.poster = { x: 1090, y: -640, hx: 1190, hy: -570, ground: 0 };

  const pause = () => { if (mode !== 'play') return; mode = 'pause'; store(); sp.clear(); show('pause'); $('desk').hidden = true; }, resume = () => { A.init(); mode = 'play'; prev = performance.now(); mouse = null; rel = [S.ax, S.ay]; show(null); };
  const mute = () => { A.init(); const on = !save.mute; save.mute = on; A.set(on); $('bm').classList.toggle('off', on); store(); if (mode === 'play') { sp.clear(); say(on ? 'mute' : 'unmute', 3); } }; $('bm').classList.toggle('off', save.mute);
  async function share() { const text = save.fast ? `Clive the tortoise climbed past the house, the tree and the crane in ${clock(save.fast)}. Pip and Marge had a lot to say about it.` : `Clive the tortoise got ${Math.round(save.top)} cm up.`; try { await navigator.share({ title: "Oh, He's Slipped", text, url: URL_ }); } catch {} }
  const again = (id) => () => { const b = $(id); if (b.dataset.sure || !save.at || save.at[1] < 60) return start(true); b.dataset.sure = 1; b.textContent = `Give up ${Math.round(save.at[1] / 10)} cm?`; }; // one stray tap must not cost a climb
  const on = (id, f) => { $(id).onclick = () => { A.fx('ui'); f(); }; }; let from = 'title';
  on('pg', () => start(false)); on('pn', again('pn')); on('pz', resume); on('pr', again('pr')); on('rn', () => start(true)); on('rx', share); on('bp', pause); on('bm', mute); on('th', () => { from = 'title'; show('how'); }); on('ph', () => { from = 'pause'; show('how'); }); on('tl', () => { from = 'title'; $('board').insertBefore($('lb'), $('board').lastElementChild); show('board'); lb.show(score()); });
  for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => show(from);
  let left = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { left = performance.now(); if (mode === 'play') { store(); sp.clear(); } A.sleep(true); } else { A.sleep(false); prev = performance.now(); if (mode === 'play' && performance.now() - left > 5000) say('tab', 3); } });
  addEventListener('pagehide', store); setInterval(() => mode === 'play' && !O.bot && store(), 15000);
  if (save.at) { $('pg').textContent = `Carry on from ${Math.round(save.at[1] / 10)} cm`; $('pn').hidden = false; }
  Object.assign(O, { save, start, sp, log, score, tick }); Object.defineProperties(O, { mode: { get: () => mode }, S: { get: () => S }, onScreen: { get: () => [(S.x - cam.x) * cam.s + W / 2, (S.y - cam.y) * cam.s + H / 2] } }); // for the test scripts
  show('title'); requestAnimationFrame(frame);
})();
