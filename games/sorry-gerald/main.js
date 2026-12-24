// Sorry, Gerald: screens, input, saving and the loop. The rules live in sim.js, the stages in levels.js.
(() => {
  const $ = (id) => document.getElementById(id), { T, ROWS, PW, PH, F, LEVELS, WORLDS, D, audio: A } = SG, KEY = 'sorry-gerald-save', URL_ = 'https://rank-game.com/games/sorry-gerald', cv = $('c'), ctx = cv.getContext('2d');
  // cause of death -> what the game says about it, and how the certificate words it
  const DIE = {
    pit: ['That was a hole. It wasn’t even hidden.', 'He looked down. That was the mistake.', 'Gravity sends its regards.'], floor: ['The floor has been informed of your complaint.', 'It looked like a floor. We all thought so.', 'That bit of floor was new.'], spike: ['The pointy things are pointy.', 'Those were there the whole time.', 'We painted them bright and everything.'],
    pop: ['Those spikes were not there a second ago.', 'Spring is early this year.', 'You stood on the wrong bit of nothing.'], door: ['That door was hungry.', 'Wrong door. Common error.', 'It said HOME. It lied.'], cloud: ['Killed by a cloud. A cloud.', 'Cloudy, with a chance of teeth.', 'That one was not a nice cloud.'], cloudfall: ['The weather turned.', 'Heavy cloud, as forecast.'], sun: ['The sun came down to say hello.', 'Seven billion years early.'],
    crush: ['That was holding the ceiling up.', 'Scrambled.', 'It fell. Things do.'], gift: ['It was the thought that counted.', 'You should see what’s in the big one.'], bread: ['Toast soldiers. Of course.', 'Bread has always hated him.'], forky: ['You can’t jump on a fork. Think about it.', 'Pointy side up.'], fork: ['That came out of nowhere. So do most forks.', 'Forked.'], post: ['He got the post.', 'Special delivery.'], letter: ['It was a strongly worded letter.', 'You’ve got mail.'], toast: ['Toast. Travelling at speed.', 'Someone’s breakfast is ready.'],
    hud: ['The death counter killed him. That counts.', 'Killed by his own statistics.'], liar: ['Stage not clear.', 'We got carried away. Sorry.', 'The confetti was real, at least.'], can: ['Canned.', 'That one was on special offer.'], shelf: ['Bottom shelf, top quality.', 'Price reduced. So was Gerald.'], fridge: ['A fridge. From the sky.', 'Best before: just now.'], trolley: ['It had a wobbly wheel.', 'Trolleys have right of way.'], nest: ['Not every nest is a nest.', 'You trusted a checkpoint. Brave.'],
    copier: ['He has been duplicated. Flat.', 'Paper jam. Egg jam.'], lamp: ['Standing still is also dangerous.', 'A bright idea landed on him.'], tile: ['The ceiling is under review.', 'Building maintenance says sorry too.'], staple: ['Attached for your reference.', 'Please find Gerald attached.'], desk: ['A hot desk.', 'Somebody’s desk needed him.'], shredder: ['Your review has been processed.', 'Meets expectations: no.'],
    train: ['Behind the yellow line, Gerald.', 'The 8:15 was on time for once.'], wrongway: ['The exit was at the start. There was a sign.', 'All that way, for that.'], saw: ['The saw was honest about it.', 'Round and round.'], pigeon: ['Coo.', 'City pigeons fear nothing.'], pan: ['A frying pan. The natural predator.', 'Out of the egg box.'],
    meteor: ['One in a million. Three this week.', 'Clear skies, it said.'], satellite: ['Signal lost.', 'It was in orbit until recently.'], rover: ['It came in peace. And at speed.', 'Discovered by science.'], rocket: ['That door had other plans.', 'Lift-off.'], gnome: ['The gnome was watching.', 'It said beware.', 'They only move when you’re close.'], rake: ['The oldest trick in the garden.', 'Raked.'],
  };
  const CAUSE = { pit: 'holes', floor: 'floors', spike: 'spikes', pop: 'surprise spikes', door: 'doors', cloud: 'clouds', cloudfall: 'weather', sun: 'the sun', crush: 'falling things', gift: 'gifts', bread: 'toast soldiers', forky: 'forks', fork: 'forks', post: 'a postbox', letter: 'letters', hud: 'his own death counter', liar: 'false hope', nest: 'fake nests', train: 'trains', shredder: 'a performance review', wrongway: 'going the wrong way', gnome: 'gnomes', lamp: 'standing still', can: 'tinned goods', fridge: 'fridges', tile: 'ceiling tiles', pan: 'frying pans', copier: 'photocopiers' };

  let save = { s: {}, r: 0, d: 0, w: {}, k: {}, mute: 0, g: 0 };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  const total = () => Object.values(save.s).reduce((a, b) => a + b, 0), worth = (d) => Math.max(100, 1000 - 10 * d);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, lb = leaderboard($('lb'), 'sorry-gerald', (v) => v.toLocaleString()); adBanner($('ad'));

  let S = null, prev = null, n = 0, deaths = 0, why = {}, mode = 'title', acc = 0, last = 0, time = 0, deadT = 0, winT = 0, run = 0, sq = 0, cam = 0, shake = 0, fx = [], ghosts = [], banT = 0, sayT = 0, ver = 0, vw = 800, sc = 1, trust = 0;
  const G = window.sg = { get S() { return S; }, get mode() { return mode; }, get deaths() { return deaths; }, get n() { return n; }, get ver() { return ver; }, get spots() { return ghosts.map((g) => Math.round(g[0] / T)); }, save, speed: 1, bot: null, start, total, input: () => input(), setDeaths: (v) => { deaths = v; }, off: 0 }; // for the test scripts

  // --- screens
  const SCR = ['title', 'map', 'how', 'pause', 'res', 'board'];
  function show(id) { mode = id || 'play'; for (const s of SCR) $(s).hidden = s !== id; const p = !id; document.body.classList.toggle('playing', p); $('hud').hidden = !p; $('tools').hidden = !p; if (!p) { $('ban').hidden = $('say').hidden = true; } else document.activeElement?.blur?.(); if (id) $(id).scrollTop = 0; }
  const ban = (t, sub = '', ticks = 110) => { $('ban').innerHTML = ''; $('ban').append(t); if (sub) { const s = document.createElement('small'); s.textContent = sub; $('ban').append(s); } $('ban').hidden = false; banT = ticks; };
  function start(i, from = -1, v = 0) {
    n = i; deaths = 0; ver = v; why = {}; ghosts = []; const L = LEVELS[n]; $('stn').textContent = `${n + 1}. ${L.name}`; show(); life(from); cam = 0; A.play(WORLDS[L.world].id); count();
    ban(L.name, n % 5 === 0 ? `${WORLDS[L.world].name}. ${WORLDS[L.world].line}` : `Stage ${n + 1} of ${LEVELS.length}`, n % 5 === 0 ? 170 : 90);
  }
  function life(cp) {
    const A_ = LEVELS[n].alts; if (deaths && Math.random() < 0.5) { ver = (ver + 1 + (Math.random() * (A_.length - 1) | 0)) % A_.length; if (!save.m) { save.m = 1; store(); $('say').innerHTML = 'Something moved. <b>Probably.</b>'; $('say').hidden = false; sayT = 170; } } // the stage may not be the one he just learned
    S = SG.create(A_[ver], cp); S.held = 1; prev = null; deadT = winT = 0; count(); D.biter = -1; D.pads.clear(); $('cnt').className = ''; }
  function count() { $('num').textContent = `#${(save.d + 1).toLocaleString()}`; D.count = save.d + 1; }
  function map() {
    const w = $('worlds'); w.innerHTML = ''; $('mt').textContent = `${total().toLocaleString()} points. ${save.d.toLocaleString()} ${save.d === 1 ? 'Gerald' : 'Geralds'} so far.`;
    WORLDS.forEach((W, i) => { const d = document.createElement('div'); d.innerHTML = `<h2>${W.name}</h2><div class="five"></div>`; for (let j = i * 5; j < i * 5 + 5; j++) { const b = document.createElement('button'), won = save.s[j]; b.innerHTML = `${j + 1}<small>${won ? won.toLocaleString() : save.k[j] ? 'bus' : ''}</small>`; b.disabled = j > save.r; b.className = won ? 'won' : j === save.r ? 'next' : ''; b.setAttribute('aria-label', `Stage ${j + 1}, ${LEVELS[j].name}${won ? `, ${won} points` : j > save.r ? ', locked' : ''}`); b.onclick = () => { A.init(); A.fx('ui'); start(j); }; d.lastChild.append(b); } w.append(d); });
    show('map');
  }
  function result() {
    const last_ = n === LEVELS.length - 1, pts = worth(deaths), best = save.s[n] || 0; save.s[n] = Math.max(best, pts); save.r = Math.max(save.r, Math.min(n + 1, LEVELS.length - 1)); store();
    $('rt').textContent = last_ ? 'Gerald is home' : 'Gerald made it'; $('rp').textContent = last_ ? 'He puts the kettle on. The kettle looks at him. He decides not to think about it. Thank you for bringing him home.' : deaths === 0 ? 'Not one Gerald lost. Suspicious.' : deaths < 10 ? 'This Gerald did, anyway.' : deaths < 40 ? 'The others would be proud of him.' : 'We have run out of tiny hats.';
    $('ru').textContent = deaths + 1; $('rul').textContent = deaths ? 'Geralds used' : 'Gerald used'; $('rs').textContent = pts.toLocaleString(); $('ra').textContent = total().toLocaleString(); $('rn').textContent = last_ ? 'See the leaderboard' : 'Next stage';
    certificate(); show('res'); $('res').insertBefore($('lb'), $('ad')); lb.show(total());
  }

  // --- the picture people share
  function certificate() {
    const k = $('cert').getContext('2d'), Wd = 1080, line = (t, y, size, col = D.INK) => { D.text(k, t, Wd / 2, y, size, col); }; k.fillStyle = '#fff4dc'; k.fillRect(0, 0, Wd, 1350); k.lineWidth = 10; k.strokeStyle = D.INK; k.strokeRect(38, 38, Wd - 76, 1274); k.lineWidth = 3; k.strokeRect(58, 58, Wd - 116, 1234);
    line('Sorry, Gerald', 165, 104, '#c8374a'); line(deaths ? 'Certificate of death' + (deaths > 1 ? 's' : '') : 'Certificate of survival', 262, 48);
    if (deaths) { D.oval(k, 540, 640, 250, 62, '#ffc93d'); D.oval(k, 470, 626, 70, 18, '#ffe08a'); } k.save(); k.translate(540, 660); k.scale(8.6, 8.6); D.gerald(k, 0, 0, { sad: deaths, t: 50 }); k.restore();
    line(String(deaths + 1), 800, 150, '#c8374a'); line(deaths ? 'Geralds used on' : 'Gerald used on', 898, 44); line(`Stage ${n + 1}: ${LEVELS[n].name}`, 965, 54);
    const top = Object.entries(why).sort((a, b) => b[1] - a[1])[0]; line(top ? `Leading cause: ${CAUSE[top[0]] || top[0]} (${top[1]})` : 'Cause of death: none. Yet.', 1060, 42); line('Can you use fewer?', 1165, 48, '#3f8f86'); line('rank-game.com', 1235, 40);
  }
  async function share() {
    const text = deaths ? `It took me ${deaths + 1} Geralds to clear stage ${n + 1} of Sorry, Gerald. Can you use fewer?` : `I cleared stage ${n + 1} of Sorry, Gerald with one Gerald. Your turn.`;
    const touch = document.body.classList.contains('touch'), blob = await new Promise((r) => $('cert').toBlob(r, 'image/png')), file = blob && new File([blob], 'sorry-gerald.png', { type: 'image/png' });
    try { if (touch && file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${text} ${URL_}` }); else await navigator.share({ title: 'Sorry, Gerald', text, url: URL_ }); } catch {}
  }

  // --- input
  const keys = new Set(), MAP = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, Space: 4, ArrowUp: 4, KeyW: 4, KeyZ: 4 }; let pad = 0, pressed = 0;
  const input = () => { let v = pad; for (const k of keys) v |= MAP[k]; return v; };
  const touchMode = (on) => document.body.classList.toggle('touch', on); touchMode(matchMedia('(pointer: coarse)').matches);
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; const c = e.code; A.init();
    if (mode === 'play') { if (MAP[c]) { e.preventDefault(); if (!e.repeat) { keys.add(c); if (MAP[c] === 4) pressed = 1; } } else if (c === 'KeyR' && !e.repeat) { const d = deaths, w = why, g = ghosts; start(n, -1, ver); deaths = d; why = w; ghosts = g; } else if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); pause(); } else if (c === 'KeyM') mute(); }
    else if (mode === 'pause' && (c === 'Escape' || c === 'KeyP')) { e.preventDefault(); resume(); } else if (c === 'Escape') home(); else if ((c === 'Enter' || c === 'Space') && e.target === document.body) { e.preventDefault(); if (e.repeat) return; ({ title: () => ($('pg').hidden ? $('pf') : $('pg')).click(), pause: resume, res: () => $('rn').click() })[mode]?.(); } });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const touches = (e) => { let v = 0; for (const t of e.touches) { const x = t.clientX, y = t.clientY; if (t.target.closest?.('button,a')) continue; if (x > innerWidth * 0.55) { v |= 4; } else if (y > innerHeight * 0.35) { const m = $('pr').getBoundingClientRect().left - 6; v |= x < m ? 1 : 2; } } if (v & 4 && !(pad & 4)) pressed = 1; pad = v; $('pl').classList.toggle('on', !!(v & 1)); $('pr').classList.toggle('on', !!(v & 2)); $('pj').classList.toggle('on', !!(v & 4)); };
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(ev, (e) => { if (ev === 'touchstart') { touchMode(true); A.init(); } if (mode === 'play') { if (!e.target.closest?.('button,a') && e.cancelable) e.preventDefault(); touches(e); } else pad = 0; }, { passive: false });
  addEventListener('pointerdown', () => A.init()); addEventListener('contextmenu', (e) => e.preventDefault());
  const drop = () => { keys.clear(); pad = 0; for (const i of ['pl', 'pr', 'pj']) $(i).classList.remove('on'); };
  function pause() { if (mode !== 'play' || winT) return; drop(); $('pd').textContent = `Stage ${n + 1}, ${LEVELS[n].name}. ${deaths} ${deaths === 1 ? 'Gerald' : 'Geralds'} lost here.`; $('psk').hidden = !(deaths >= 40 && n < LEVELS.length - 1); show('pause'); A.fx('ui'); }
  function resume() { drop(); acc = 0; show(); if (S) S.held = 1; }
  function home() { S = null; drop(); show('title'); A.play('lane'); }
  function mute() { save.mute = save.mute ? 0 : 1; A.set(!!save.mute); $('mw').setAttribute('d', save.mute ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q3 3 0 6'); store(); }
  A.mute = !!save.mute; if (save.mute) $('mw').setAttribute('d', 'M17 9l5 6M22 9l-5 6');
  addEventListener('blur', () => { drop(); if (!G.hold) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && !G.hold) { pause(); A.sleep(true); } else A.sleep(false); });
  const on = (id, f) => ($(id).onclick = () => { A.init(); A.fx('ui'); f(); }), play = () => start(save.s[save.r] ? 0 : save.r);
  $('pf').onclick = () => { A.init(); if (save.g) return play(); A.fx('oops'); $('pf').classList.add('fall'); save.g = 1; store(); setTimeout(() => { $('pf').hidden = true; $('pg').hidden = false; $('pg').textContent = 'Sorry. Play'; $('pg').focus(); }, calm ? 60 : 900); }; // the first button is a warning
  on('pg', play); on('tm', map); on('th', () => show('how')); on('tl', () => { $('board').insertBefore($('lb'), $('board').lastElementChild); show('board'); lb.show(total()); }); on('bp', pause); on('bm', mute); on('pz', resume); on('pre', () => start(n)); on('pm', map); on('rm', map); on('rr', () => start(n)); on('rx', share);
  on('rn', () => (n === LEVELS.length - 1 ? $('tl').click() : start(n + 1))); on('psk', () => { save.k[n] = 1; save.r = Math.max(save.r, n + 1); store(); start(n + 1); }); document.querySelectorAll('[data-home]').forEach((b) => (b.onclick = () => { A.fx('ui'); home(); }));

  // --- what the player sees and hears when something happens
  const puff = (x, y, m, o = {}) => { for (let i = 0; i < m; i++) fx.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 1.6, s: 2 + Math.random() * 3, life: 18 + Math.random() * 10, c: '#fff8ea', ...o }); };
  const confetti = () => { for (let i = 0; i < 90; i++) fx.push({ k: 'bit', x: cam + Math.random() * vw, y: -20 - Math.random() * 160, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2, g: 0.02, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: 6 + Math.random() * 5, c: ['#ffc93d', '#c8374a', '#3f8f86', '#fff4dc', '#8a6fae'][i % 5], life: 190 }); };
  function died() {
    const w = DIE[S.dead] ? S.dead : 'crush', x = S.x + PW / 2, y = S.y + PH; deaths++; save.d++; why[w] = (why[w] || 0) + 1; save.w[w] = (save.w[w] || 0) + 1; store(); deadT = 1; shake = calm ? 0 : 9; A.fx('die');
    for (let i = 0; i < 9; i++) fx.push({ k: 'shell', x, y: y - 14, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 6, g: 0.35, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, s: 4 + Math.random() * 5, life: 60 }); for (let i = 0; i < 8; i++) fx.push({ k: 'yolk', x, y: y - 10, vx: (Math.random() - 0.5) * 5, vy: -1 - Math.random() * 5, g: 0.35, s: 2.5 + Math.random() * 4, life: 45 }); fx.push({ k: 'hat', x, y: y - 28, vx: (Math.random() - 0.5) * 2, vy: -7, g: 0.22, r: 0, vr: 0.12, life: 70 });
    if (y < ROWS * T) { let gy = y; for (let i = 0; i < 40 && !SG.block(S, x - 4, gy, 8, 8); i++) gy += 8; if (gy < ROWS * T - 10) { ghosts.push([x, SG.block(S, x - 4, gy, 8, 8) ? Math.round(gy / 16) * 16 : gy, Math.random() * 0.8 - 0.4]); if (ghosts.length > 30) ghosts.shift(); } }
    if (S.by >= 0 && S.L.ents[S.by].bite) D.biter = S.by;
    const list = DIE[w]; $('say').innerHTML = '<b>Sorry, Gerald.</b> '; $('say').append(list[(save.w[w] - 1) % list.length]); if (deaths === 40 && n < LEVELS.length - 1) $('say').append(' (There is a bus. Press pause.)'); $('say').hidden = false; sayT = 190;
  }
  function events() {
    for (const e of S.ev) { const d = e.i >= 0 ? S.L.ents[e.i] : null;
      if (e.type === 'jump') { A.fx('jump'); sq = -0.35; puff(e.x, e.y, 3); } else if (e.type === 'thud') { A.fx('thud'); sq = 0.4; puff(e.x, e.y, 4); } else if (e.type === 'bonk') A.fx('bonk'); else if (e.type === 'die') died();
      else if (e.type === 'win') { winT = 1; A.fx('win'); confetti(); ban('Stage clear!', 'Really, this time.', 100); }
      else if (e.type === 'trap') { if (d.cheer) { A.fx('win'); confetti(); ban('Stage clear!', '', 60); trust = 1; } else A.fx('trap'); if (d.look === 'hud') $('cnt').className = 'gone'; }
      else if (e.type === 'go') { if (d.die === 'liar') { A.fx('sad'); ban('Only joking', '', 80); } else A.fx('go'); } else if (e.type === 'land') { if (d.solid && !d.legs && !d.walk) { A.fx('land'); if (!calm) shake = Math.max(shake, 6); puff(e.x, e.y, 9); } }
      else if (e.type === 'pad') { A.fx('pad'); D.pads.set(e.i, 9); sq = -0.5; } else if (e.type === 'stomp') { A.fx('stomp'); puff(e.x, e.y, 9, { k: 'bit', c: '#c9813f', g: 0.2 }); } else if (e.type === 'reveal') { A.fx('reveal'); puff(e.x, e.y, 5); }
      else if (e.type === 'cp') { A.fx('cp'); puff(e.x, e.y, 9, { c: '#ffc93d' }); $('say').innerHTML = 'A nest. Your place is saved.'; $('say').hidden = false; sayT = 100; } }
    S.ev.length = 0;
  }
  function tick() {
    time++; sq *= 0.82; shake *= 0.86; for (const [k, v] of D.pads) D.pads.set(k, v * 0.85); if (banT && !--banT) $('ban').hidden = true; if (sayT && !--sayT) $('say').hidden = true;
    for (const p of fx) { p.vy += p.g || 0; p.x += p.vx; p.y += p.vy; p.r = (p.r || 0) + (p.vr || 0); p.life--; } fx = fx.filter((p) => p.life > 0);
    if (mode !== 'play' || !S) return; const inp = G.bot ? G.bot(S) : input();
    if (deadT) { deadT++; if (deadT > 48 || (deadT > 14 && (pressed || inp & 4 && deadT > 30))) { life(S.cp); } pressed = 0; return; }
    if (winT) { if (++winT > 100) result(); return; }
    pressed = 0; prev = S.e.slice(); S.px = S.x; S.py = S.y; SG.step(S, inp); if (Math.abs(S.vx) > 0.3) run += Math.abs(S.vx) * 0.12; else run = 0; G.after?.(S); events();
  }

  // --- drawing. The window is measured every frame: inside the site's frame it can load at 0x0 and grow without a resize event.
  let W = 0, HH = 0, dpr = 0, skip = 0;
  function size() { const w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio || 1); if (w === W && h === HH && r === dpr || !w || !h) return; W = w; HH = h; dpr = r; const tall = h > w * 1.15; document.body.classList.toggle('tall', tall); sc = tall ? Math.min(w / 416, (h - 150) / D.H) : Math.min(h / D.H, w / 416); const ch = tall && D.H * sc < h ? Math.ceil(D.H * sc) : h; cv.width = Math.round(w * r); cv.height = Math.round(ch * r); cv.style.width = w + 'px'; cv.style.height = ch + 'px'; document.body.style.setProperty('--ch', ch + 'px'); vw = w / sc; }
  const demo = { ...SG.create(LEVELS[0]) };
  function draw(k) {
    const s = S || demo, L = s.L, gut = document.body.classList.contains('touch') && !document.body.classList.contains('tall') ? 215 / sc : 0, // phone on its side: keep Gerald out from under the thumbs
      x = S ? (S.px === undefined || deadT ? S.x : S.px + (S.x - S.px) * k) : 0, y = S ? (S.py === undefined || deadT ? S.y : S.py + (S.y - S.py) * k) : 0;
    if (S) { const c0 = gut ? -gut : 0, c1 = Math.max(c0, L.w * T - vw + gut * 0.7), want = Math.max(c0, Math.min(c1, x + PW / 2 - vw * (S.face > 0 ? 0.42 : 0.55))); cam = !S.t || Math.abs(want - cam) > vw * 1.2 ? want : cam + (want - cam) * 0.13; cam = Math.max(x - vw + 70, Math.min(x - 40, cam)); cam = Math.max(c0, Math.min(c1, cam)); } else cam = 0;
    if (S && !S.dead && (x + PW / 2 < cam || x + PW / 2 > cam + vw)) G.off++;
    ctx.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0); if (shake > 0.4) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const hero = !S ? { x: Math.min(vw * 0.5, 330) , y: 12 * T, face: 1, t: time, s: 1.6, sq: Math.sin(time / 24) * 0.05 } : deadT || winT > 4 ? null : { x: x + PW / 2, y: y + PH, face: S.face, run, air: !S.g, sq, t: time };
    D.frame(ctx, { S: s, prev: S && !deadT ? prev : null, k, x: cam, w: vw, time, fx: S ? fx : [], ghosts: S ? ghosts : [], hero, light: [x + PW / 2 - cam, y + PH - 16] });
  }
  function loop(t) { requestAnimationFrame(loop); size(); const dt = Math.min(100, t - last); last = t; if (mode !== 'pause') { acc += dt * G.speed * 0.06; let m = 0; while (acc >= 1 && m++ < 60) { tick(); acc--; } if (m > 60) acc = 0; } if (W && (G.speed === 1 || !(++skip % 8))) draw(Math.min(1, acc)); }
  count(); show('title'); A.want = 'lane'; requestAnimationFrame(loop);
})();
