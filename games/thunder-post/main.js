// Page glue: sizing, input, screens, saving.
(() => {
  const $ = (id) => document.getElementById(id), { PILOTS, STAGES, R, audio: A } = TP, URL_ = 'https://rank-game.com/games/thunder-post', KEY = 'thunderpost-save';
  let save = { best: 0, pilot: 0, diff: 1, vm: .7, vs: .8, mute: false, done: {} }; try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {} const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  let S = null, mode = 'title', scr = 'title', acc = 0, last = 0, talk = null, sentTo = 0; const keys = {}, press = {}; let drag = { x: 0, y: 0 };
  const lb = leaderboard($('lb'), 'thunder-post', (n) => n.toLocaleString()); adBanner($('ad')); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = (id) => { scr = id; for (const s of ['title', 'pick', 'pause', 'how', 'res']) $(s).hidden = s !== id; document.body.classList.toggle('playing', !id); $('pb').hidden = !!id; if (id) $(id).scrollTop = 0; };
  const vol = () => { A.vol.music = save.mute ? 0 : save.vm; A.vol.sfx = save.mute ? 0 : save.vs; A.setVol(); $('bs').textContent = save.mute ? 'Sound: off' : 'Sound: on'; $('vm').value = save.vm; $('vs').value = save.vs; };

  function size() {
    const w = innerWidth, h = innerHeight, tall = h / w > 1.62, k = tall ? Math.min(w / TP.W, (h - 108) / TP.H) : Math.min(w / TP.W, (h - (h > 500 ? 14 : 0)) / TP.H), cw = TP.W * k, ch = TP.H * k, st = $('stage').style; document.body.classList.toggle('tall', tall); document.body.classList.toggle('wide', (w - cw) / 2 > 236);
    st.width = cw + 'px'; st.height = ch + 'px'; R.size(Math.min(2.4, Math.max(1, k * Math.min(devicePixelRatio || 1, 2)))); const g = (w - cw) / 2; $('sl').style.left = g / 2 - 105 + 'px'; $('sr').style.right = g / 2 - 105 + 'px'; $('pad').style.right = tall ? '' : Math.max(6, g / 2 - 39 > 6 ? g / 2 - 39 : 6) + 'px';
  }
  addEventListener('resize', size);

  // ---- flow
  function demo() { mode = 'title'; S = TP.create({ pilot: PILOTS[Math.random() * PILOTS.length | 0].id, bot: true, diff: 0 }); S.god = true; S.p.pow = 3; R.reset(); }
  function toTitle() { demo(); show('title'); $('tb').textContent = save.best ? `Your best: ${save.best.toLocaleString()}` : ''; A.duck(1); A.play('title'); }
  function start() { A.init(); S = TP.create({ pilot: PILOTS[save.pilot].id, diff: save.diff }); mode = 'play'; R.reset(); drag = { x: 0, y: 0 }; sentTo = 0; store(); show(null); events(); }
  function pause(on) { if (mode !== 'play' || !S || S.over || (on && scr)) return; if (on) { show('pause'); A.duck(.25); } else { show(null); A.duck(1); last = 0; } }
  const LINES = (S) => { const i = S.order[S.idx], me = PILOTS[S.pilot]; return [[0, 'Baroness Toll', TP.TALK[i][0], 'baroness'], [1, me.name.replace(/\w\S*/g, (w) => w[0] + w.slice(1).toLowerCase()), TP.TALK[i][1][me.id], me.id]]; };
  function say() { if (!talk || !talk.length) { talk = null; $('talk').hidden = true; last = 0; return; } const [me, n, t, f] = talk.shift(); $('talk').hidden = false; $('talk').className = me ? 'me' : ''; $('ti').src = `img/f_${f}.webp`; $('tn').textContent = n; $('tt').textContent = t; talk.t = 5.2; A.fx('talk'); }
  $('talk').onclick = (e) => { e.stopPropagation(); if (talk) say(); };
  function events() {
    for (const e of S.fx) {
      R.event(e, S); if (mode !== 'play') continue;
      if (e.k === 'boom') A.fx(e.big ? 'big' : 'boom'); else if (e.k === 'stamp') A.fx(e.mint ? 'mint' : 'stamp', e.c); else if (e.k === 'stage') { A.play(STAGES[S.order[S.idx]].music); R.bg(S.order[Math.min(5, S.idx + 1)]); } else if (e.k === 'warn') { A.stop(); A.fx('warn'); } else if (e.k === 'talk') { A.play('boss'); if (!S.loop) { talk = LINES(S); say(); } } else if (e.k === 'clear') A.play('clear'); else if (e.k === 'over' || e.k === 'won') { const run = S; setTimeout(() => run === S && mode === 'play' && result(e.k === 'won'), e.k === 'won' ? 200 : 1100); } else A.fx(e.k);
    } S.fx.length = 0;
  }
  function result(won) {
    const nb = S.score > save.best; if (nb) save.best = S.score; if (won) save.done[PILOTS[S.pilot].id] = Math.max(save.done[PILOTS[S.pilot].id] || 0, S.diff + 1); store(); A.duck(1); A.play(won ? 'title' : 'over');
    $('rt').textContent = won ? (S.loop ? 'Overtime complete' : 'All tolls refused') : `Shot down on stage ${S.idx + 1}: ${STAGES[S.order[S.idx]].name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}`; $('rs').textContent = S.score.toLocaleString(); $('rn').textContent = nb ? 'New personal best' : `Your best: ${save.best.toLocaleString()}`;
    $('end').hidden = !won; if (won) { $('ei').src = `img/f_${PILOTS[S.pilot].id}.webp`; $('et').textContent = PILOTS[S.pilot].end; } $('rr').innerHTML = [['Pilot', PILOTS[S.pilot].name], ['Difficulty', TP.DIFF[S.diff].name], ['Machines wrecked', S.kills], ['Best MINT chain', S.best], ['Bullets grazed', S.graze]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    const c = $('rc'); c.hidden = won ? !!S.loop : !S.credits; c.textContent = won ? 'Fly overtime' : `Continue (${S.credits} left)`; show('res'); if (S.score > 0) lb.show(S.score);
  }
  $('rc').onclick = () => { if (S.won) TP.overtime(S); else { TP.resume(S); A.play(S.phase === 'boss' ? 'boss' : STAGES[S.order[S.idx]].music); } show(null); last = 0; };
  $('rx').onclick = async (e) => { const m = PILOTS[S.pilot].name, text = S.won ? `⚡ Thunder Post: ${m} smashed all six tollgates with ${S.score.toLocaleString()} points. Can you beat it?` : `⚡ Thunder Post: ${m} scored ${S.score.toLocaleString()} and got as far as ${STAGES[S.order[S.idx]].boss}. Can you get further?`; try { if (navigator.share) await navigator.share({ title: 'Thunder Post', text, url: URL_ }); else { await navigator.clipboard.writeText(`${text} ${URL_}`); e.target.textContent = 'Copied'; } } catch {} };
  $('ra').onclick = () => picker(); $('rm').onclick = toTitle; $('pr').onclick = () => pause(false); $('pq').onclick = toTitle; $('pb').onclick = (e) => { e.stopPropagation(); pause(true); };
  $('go').onclick = () => { A.init(); A.play('title'); picker(); }; $('bh').onclick = () => show('how'); $('hb').onclick = () => show('title'); $('pbk').onclick = toTitle; $('fly').onclick = start; $('bs').onclick = () => { save.mute = !save.mute; A.init(); vol(); store(); };
  $('bl').onclick = () => { $('rt').textContent = 'Global top 10'; $('rs').textContent = save.best.toLocaleString(); $('rn').textContent = 'Your best'; $('end').hidden = true; $('rr').innerHTML = ''; $('rc').hidden = true; show('res'); lb.show(save.best); };
  $('vm').oninput = (e) => { save.vm = +e.target.value; vol(); store(); }; $('vs').oninput = (e) => { save.vs = +e.target.value; vol(); store(); };

  // ---- pilot select
  PILOTS.forEach((p, i) => { const b = document.createElement('button'); b.style.backgroundImage = `url(img/f_${p.id}.webp)`; b.setAttribute('aria-label', p.name); b.innerHTML = '<i></i>'; b.onclick = () => { save.pilot = i; A.fx('ui'); picker(); }; $('faces').append(b); });
  TP.DIFF.forEach((d, i) => { const b = document.createElement('button'); b.textContent = `${d.name[0]}${d.name.slice(1).toLowerCase()} ×${d.mul}`; b.onclick = () => { save.diff = i; A.fx('ui'); picker(); }; $('diff').append(b); });
  function picker() {
    if (mode === 'play') demo(); show('pick'); const p = PILOTS[save.pilot]; [...$('faces').children].forEach((b, i) => { b.classList.toggle('on', i === save.pilot); b.setAttribute('aria-pressed', i === save.pilot); b.firstChild.textContent = save.done[PILOTS[i].id] ? '★' : ''; }); [...$('diff').children].forEach((b, i) => { b.classList.toggle('on', i === save.diff); b.setAttribute('aria-pressed', i === save.diff); });
    $('info').innerHTML = `<h2>${p.name}</h2><em>${p.plane}</em><p>${p.blurb}</p><div class="bars">${['Spread', 'Speed', 'Power'].map((n, i) => `<span>${n}</span><i style="--v:${p.stars[i]}"></i>`).join('')}</div><ul><li><b>Guns:</b> ${p.shot}</li><li><b>Charge:</b> ${p.charge.split(': ')[1]}</li><li><b>Strike:</b> ${p.strike.split(': ')[1]}</li></ul>`;
    const x = $('pv').getContext('2d'), [pg, sx, sy, w, h] = TPA.f[`p_${p.id}_2`], k = Math.min(210 / w, 250 / h), im = new Image(); im.onload = () => { x.clearRect(0, 0, 220, 260); x.drawImage(im, sx, sy, w, h, 110 - w * k / 2, 130 - h * k / 2, w * k, h * k); }; im.src = `img/a${pg}.webp`;
  }

  // ---- input
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyZ: 'charge', KeyJ: 'charge', KeyX: 'strike', KeyK: 'strike', KeyC: 'bomb', KeyL: 'bomb', Space: 'bomb' };
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('.lb') || e.metaKey || e.ctrlKey) return; const k = KEYS[e.code];
    if (!scr) { if (talk) { if (!e.repeat && (k || e.code === 'Enter')) say(); e.preventDefault(); return; } if (e.code === 'KeyP' || e.code === 'Escape') return pause(true); if (k) { e.preventDefault(); if (!e.repeat && k.length > 1) press[k] = 1; keys[k] = 1; } return; }
    if (scr === 'pause' && (e.code === 'KeyP' || e.code === 'Escape')) return pause(false); if (scr === 'pick' && 'lrud'.includes(k)) { const n = PILOTS.length; save.pilot = (save.pilot + { l: n - 1, r: 1, u: n - 4, d: 4 }[k]) % n; A.fx('ui'); return picker(); }
    if (e.code === 'Enter' && !e.target.closest?.('button,a')) { if (scr === 'title') $('go').click(); else if (scr === 'pick') start(); }
  });
  addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) keys[k] = 0; });
  let pid = null, px, py; addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('touch'); if (scr || e.target.closest('button,a')) return; pid = e.pointerId; px = e.clientX; py = e.clientY; });
  addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; const k = TP.W / $('stage').clientWidth * (e.pointerType === 'touch' ? 1.2 : 1); drag.x += (e.clientX - px) * k; drag.y += (e.clientY - py) * k; px = e.clientX; py = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === pid) { pid = null; drag = { x: 0, y: 0 }; } });
  for (const [id, k] of [['kc', 'charge'], ['ks', 'strike'], ['kb', 'bomb']]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press[k] = 1; });
  addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (!TP.noBlur) pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); A.suspend(); } else A.resume(); });
  const gp = { b: [] }; function pads(i) { const p = navigator.getGamepads?.()[0]; if (!p) return; const dz = (v) => (Math.abs(v) > .25 ? v : 0); i.dx += dz(p.axes[0] || 0) + (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0); i.dy += dz(p.axes[1] || 0) + (p.buttons[13]?.pressed ? 1 : 0) - (p.buttons[12]?.pressed ? 1 : 0); [['charge', 0], ['strike', 2], ['bomb', 1]].forEach(([k, n]) => { const on = p.buttons[n]?.pressed; if (on && !gp.b[n]) i[k] = 1; gp.b[n] = on; }); }

  function frame(t) {
    requestAnimationFrame(frame); let dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; if (!S) return; const live = mode === 'title' ? !['pause', 'res'].includes(scr) : !scr && !talk;
    if (talk && !scr) { talk.t -= dt; if (talk.t <= 0) say(); }
    if (live) { acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; let i = {}; if (mode === 'play') { i = { human: 1, dx: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), dy: (keys.d ? 1 : 0) - (keys.u ? 1 : 0), charge: press.charge, strike: press.strike, bomb: press.bomb }; pads(i); const m = Math.hypot(drag.x, drag.y), lim = PILOTS[S.pilot].speed * 2.1 / 60; if (m > .01) { const f = Math.min(1, lim / m); i.mx = drag.x * f; i.my = drag.y * f; drag.x -= i.mx; drag.y -= i.my; } press.charge = press.strike = press.bomb = 0; if (S.bot) i = {}; } TP.step(S, i); events(); if (mode === 'title' && S.over) demo(); } }
    R.draw(S, live ? dt : 0, { clean: mode === 'title', best: save.best, calm });
    if (!scr) { const n = Math.floor(S.p.bar); if ($('kc').dataset.n !== '' + n) { $('kc').dataset.n = n; $('kcn').textContent = n ? 'level ' + n : 'filling'; $('kc').classList.toggle('rdy', n > 0); $('ks').classList.toggle('rdy', n > 0); } if ($('kb').dataset.n !== '' + S.bombs) { $('kb').dataset.n = S.bombs; $('kbn').textContent = S.bombs + ' left'; $('kb').classList.toggle('rdy', S.bombs > 0); } }
  }
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  const loading = R.load($('c')); size(); vol(); loading.then(() => { $('load').remove(); toTitle(); requestAnimationFrame(frame); }, () => { $('load').textContent = 'The mail got lost. Reload to try again.'; });
  window.tp = { get S() { return S; }, set S(v) { S = v; }, start, save, show, result, say: () => { while (talk) say(); }, bot(on = true) { S.bot = on; }, get talk() { return talk; } };
})();
