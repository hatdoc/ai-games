// Page glue: sizing, input, screens, saving.
(() => {
  const $ = (id) => document.getElementById(id), { CAST, CHAPTERS, DIFF, R, audio: A } = CS, URL_ = 'https://rank-game.com/games/cold-shoulder', KEY = 'coldshoulder-save';
  let save = { best: 0, cast: [0, 2], diff: 1, vm: .7, vs: .8, mute: false, reach: 0, won: 0 }; try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {} const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  let S = null, mode = 'title', scr = 'title', acc = 0, last = 0, n = 1, who = 0, from = 0; const lb = leaderboard($('lb'), 'cold-shoulder', (v) => v.toLocaleString()), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; adBanner($('ad'));
  const show = (id) => { scr = id; for (const s of ['title', 'pick', 'pause', 'how', 'res']) $(s).hidden = s !== id; document.body.classList.toggle('playing', !id); $('pb').hidden = !!id; if (id) $(id).scrollTop = 0; else document.activeElement?.blur?.(); };
  const vol = () => { A.vol.music = save.mute ? 0 : save.vm; A.vol.sfx = save.mute ? 0 : save.vs; A.setVol(); $('bs').textContent = save.mute ? 'Sound: off' : 'Sound: on'; $('vm').value = save.vm; $('vs').value = save.vs; };
  function size() { const w = innerWidth, h = innerHeight, tall = h > w * 1.15, k = Math.min(w / CS.W, (tall ? h - 180 : h) / CS.H); document.body.classList.toggle('tall', tall); $('stage').style.width = CS.W * k + 'px'; $('stage').style.height = CS.H * k + 'px'; $('stage').style.marginTop = tall ? Math.max(0, (h - 190 - CS.H * k) * .4) + 'px' : ''; R.size(Math.min(2.6, Math.max(1, k * Math.min(devicePixelRatio || 1, 2)))); } addEventListener('resize', size);

  // ---- flow
  function demo() { mode = 'title'; S = CS.create({ cast: [CAST[Math.random() * 4 | 0].id, CAST[Math.random() * 4 | 0].id], bot: true, diff: 0, level: Math.random() * 5 | 0 }); S.god = true; R.reset(); }
  function toTitle() { demo(); show('title'); $('tb').textContent = save.best ? `Your best: ${save.best.toLocaleString()}` : ''; A.duck(1); A.play('title'); }
  const tune = () => A.play(S.boss ? 'boss' : CHAPTERS[S.ch].music);
  function start() { A.init(); S = CS.create({ cast: save.cast.slice(0, n).map((i) => CAST[i].id), diff: save.diff, level: from * 6 }); mode = 'play'; R.reset(); clear(); store(); show(null); events(); last = 0; }
  function pause(on) { if (mode !== 'play' || !S || S.over || S.won || (on && scr)) return; if (on) { show('pause'); A.duck(.25); clear(); } else { show(null); A.duck(1); last = 0; } }
  function events() {
    for (const e of S.fx) { R.event(e, S); if (mode !== 'play') continue; const k = e.k; if (k === 'enter') { tune(); if (S.ch > save.reach) { save.reach = S.ch; store(); } } else if (k === 'clear') { if (e.boss) A.stop(); else if (!S.sweep) A.play('clear'); } else if (k === 'over' || k === 'won') { const run = S; setTimeout(() => run === S && mode === 'play' && result(k === 'won'), k === 'won' ? 300 : 900); } else A.fx(k, e.n); } S.fx.length = 0;
  }
  function result(won) {
    const solo = S.ps.length < 2, nb = solo && S.score > save.best; if (nb) save.best = S.score; if (won) save.won = Math.max(save.won, S.diff + 1); store(); A.duck(1); A.play(won ? 'title' : 'over');
    $('rt').textContent = won ? 'The Thermostat is off' : `Out of staff on floor ${S.n + 1}`; $('rs').textContent = S.score.toLocaleString(); $('rn').textContent = !solo ? 'Two-player scores stay off the leaderboard' : nb ? 'New personal best' : `Your best: ${save.best.toLocaleString()}`;
    $('end').hidden = !won; if (won) { const c = S.ps[0].c; $('ei').src = `img/f_${c.id}.webp`; $('et').textContent = c.end; } $('rr').innerHTML = [['Weather', DIFF[S.diff].name], ['Appliances cooled', S.melted], ['Biggest ball', S.best], ['Clean sweeps', S.sweeps]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join(''); $('lb').hidden = !solo; $('ra').hidden = false; show('res'); if (solo && S.score > 0) lb.show(S.score);
  }
  $('rx').onclick = async (e) => { const text = S.won ? `❄️ Cold Shoulder: I switched off the Thermostat with ${S.score.toLocaleString()} points. Can you beat it?` : `❄️ Cold Shoulder: ${Math.max(S.score, mode === 'play' ? 0 : save.best).toLocaleString()} points, biggest snowball ${S.best}. Can you roll a bigger one?`; try { if (navigator.share) await navigator.share({ title: 'Cold Shoulder', text, url: URL_ }); else { await navigator.clipboard.writeText(`${text} ${URL_}`); e.target.textContent = 'Copied'; } } catch {} };
  const pickFor = (k) => { A.init(); A.play('title'); n = k; who = 0; picker(); }; $('g1').onclick = () => pickFor(1); $('g2').onclick = () => pickFor(2); $('ra').onclick = () => pickFor(S.ps.length > 1 && mode === 'play' ? 2 : 1);
  $('rm').onclick = $('pq').onclick = $('pbk').onclick = toTitle; $('pr').onclick = () => pause(false); $('pb').onclick = (e) => { e.stopPropagation(); pause(true); }; $('bh').onclick = () => show('how'); $('hb').onclick = () => show('title'); $('bs').onclick = () => { save.mute = !save.mute; A.init(); vol(); store(); };
  $('fly').onclick = () => { if (n > 1 && !who) { who = 1; picker(); } else start(); };
  $('bl').onclick = () => { $('rt').textContent = 'Global top 10'; $('rs').textContent = save.best.toLocaleString(); $('rn').textContent = 'Your best'; $('end').hidden = true; $('rr').innerHTML = ''; $('lb').hidden = false; show('res'); lb.show(save.best); };
  $('vm').oninput = (e) => { save.vm = +e.target.value; vol(); store(); }; $('vs').oninput = (e) => { save.vs = +e.target.value; vol(); store(); };

  // ---- who's on shift
  const btn = (box, label, fn) => { const b = document.createElement('button'); b.innerHTML = label; b.onclick = () => { A.fx('ui'); fn(); picker(); }; $(box).append(b); return b; };
  CAST.forEach((c, i) => { const b = btn('faces', '<i></i>', () => { save.cast[who] = i; }); b.style.backgroundImage = `url(img/f_${c.id}.webp)`; b.setAttribute('aria-label', c.name); }); DIFF.forEach((d, i) => btn('diff', `${d.name} ×${d.mul}`, () => { save.diff = i; })); CHAPTERS.forEach((c, i) => btn('from', i * 6 + 1, () => { from = i; }).setAttribute('aria-label', `Floor ${i * 6 + 1}, ${c.name}`));
  function picker() {
    if (mode === 'play') demo(); show('pick'); from = Math.min(from, save.reach); $('pt').textContent = n > 1 ? `Player ${who + 1}: who’s on shift?` : 'Who’s on shift?'; $('fly').textContent = n > 1 && !who ? 'Next' : 'Start';
    [...$('faces').children].forEach((b, i) => { const a = save.cast[0] === i, z = n > 1 && who && save.cast[1] === i; b.className = z ? 'p1' : a ? 'p0' : ''; b.setAttribute('aria-pressed', save.cast[who] === i); b.firstChild.textContent = n > 1 ? (a ? '1P ' : '') + (z ? '2P' : '') : ''; }); const mark = (id, v, off) => [...$(id).children].forEach((b, i) => { b.classList.toggle('on', i === v); b.setAttribute('aria-pressed', i === v); b.disabled = off ? i > off() : false; }); mark('diff', save.diff); mark('from', from, () => save.reach);
    const c = CAST[save.cast[who]]; $('info').innerHTML = `<h2>${c.name} <em>${c.job}</em></h2><p>${c.blurb}</p><div class="bars">${['Speed', 'Jump', 'Snow', 'Range'].map((t, i) => `<span>${t}<i style="--v:${c.stars[i]}"></i></span>`).join('')}</div>`;
  }

  // ---- input. Up jumps; Down + throw flips a ball upward; Down + jump drops through a ledge.
  const down = {}, tap = {}, touch = { l: 0, r: 0, d: 0, j: 0, f: 0, jp: 0, fp: 0 }, clear = () => { for (const k in down) down[k] = 0; for (const k in tap) tap[k] = 0; for (const k in touch) touch[k] = 0; };
  const MAP1 = { l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], d: ['ArrowDown', 'KeyS'], j: ['ArrowUp', 'KeyW', 'Space', 'KeyZ', 'KeyK'], f: ['KeyX', 'KeyJ', 'KeyF', 'KeyC'] }, MAP2 = [{ l: ['KeyA'], r: ['KeyD'], d: ['KeyS'], j: ['KeyW'], f: ['KeyF', 'KeyG', 'Space'] }, { l: ['ArrowLeft'], r: ['ArrowRight'], d: ['ArrowDown'], j: ['ArrowUp'], f: ['Enter', 'Slash', 'ShiftRight', 'KeyL'] }], ALL = new Set(Object.values(MAP1).flat().concat(MAP2.flatMap((m) => Object.values(m).flat())));
  const pads = [{}, {}]; function read(i) {
    const M = S.ps.length > 1 ? MAP2[i] : MAP1, o = {}; for (const k in M) for (const c of M[k]) { if (down[c]) o[k] = 1; if ((k === 'j' || k === 'f') && tap[c]) { o[k] = o[k + 'p'] = 1; tap[c] = 0; } } if (!i) { for (const k of ['l', 'r', 'd', 'j', 'f']) if (touch[k]) o[k] = 1; for (const k of ['jp', 'fp']) if (touch[k]) { o[k] = o[k[0]] = 1; touch[k] = 0; } }
    const p = navigator.getGamepads?.()[i], q = pads[i]; if (p) { const b = (x) => p.buttons[x]?.pressed, ax = p.axes[0] || 0; if (ax < -.35 || b(14)) o.l = 1; if (ax > .35 || b(15)) o.r = 1; if ((p.axes[1] || 0) > .5 || b(13)) o.d = 1; for (const [k, x] of [['j', 0], ['f', 2]]) { if (b(x)) { o[k] = 1; if (!q[k]) o[k + 'p'] = 1; } q[k] = b(x); } if (b(9) && !q.s) pause(true); q.s = b(9); } o.u = o.d; return o;
  }
  addEventListener('keydown', (e) => { if (e.target.closest?.('.lb') || e.metaKey || e.ctrlKey) return; if (e.code === 'KeyP' || e.code === 'Escape') { if (scr === 'pause') return pause(false); if (!scr) return pause(true); if (scr === 'how' || scr === 'pick') return toTitle(); } if (!scr) { if (ALL.has(e.code)) { e.preventDefault(); if (!e.repeat) { down[e.code] = 1; tap[e.code] = 1; } } return; } if (scr === 'pick' && !e.target.closest?.('.seg') && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { save.cast[who] = (save.cast[who] + (e.code === 'ArrowLeft' ? 3 : 1)) % 4; A.fx('ui'); return picker(); } if (e.code === 'Enter' && !e.target.closest?.('button,a')) { if (scr === 'title') $('g1').click(); else if (scr === 'pick') $('fly').click(); } });
  addEventListener('keyup', (e) => { down[e.code] = 0; }); addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('touch'); });
  const st = $('stick'), arrows = st.children; let sid = null; const steer = (e) => { const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; touch.d = y > .2 ? 1 : 0; const dead = touch.d ? .2 : .06; touch.l = x < -dead ? 1 : 0; touch.r = x > dead ? 1 : 0; lit(); }, lit = () => ['l', 'r', 'd'].forEach((k, i) => arrows[i].classList.toggle('on', !!touch[k]));
  st.addEventListener('pointerdown', (e) => { e.preventDefault(); sid = e.pointerId; try { st.setPointerCapture(sid); } catch {} steer(e); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === sid) steer(e); }); for (const v of ['pointerup', 'pointercancel']) st.addEventListener(v, (e) => { if (e.pointerId === sid) { sid = null; touch.l = touch.r = touch.d = 0; lit(); } });
  for (const [id, k] of [['kj', 'j'], ['kt', 'f']]) { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); touch[k] = touch[k + 'p'] = 1; try { b.setPointerCapture(e.pointerId); } catch {} }); for (const v of ['pointerup', 'pointercancel']) b.addEventListener(v, () => { touch[k] = 0; }); }
  addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('blur', () => { clear(); if (!CS.noBlur) pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); A.suspend(); } else A.resume(); });

  function frame(t) {
    requestAnimationFrame(frame); const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; if (!S) return; const live = mode === 'title' ? !['pause', 'res'].includes(scr) : !scr;
    if (live) { acc += dt; while (acc >= 1 / 60) { acc -= 1 / 60; CS.step(S, mode === 'play' ? S.ps.map((_, i) => read(i)) : []); events(); if (mode === 'title' && (S.over || S.won || S.ch > 1)) demo(); } }
    R.draw(S, live || scr === 'res' ? dt : 0, { clean: mode === 'title', calm });
  }
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  const loading = R.load($('c')); size(); vol(); loading.then(() => { $('load').remove(); toTitle(); requestAnimationFrame(frame); }, () => { $('load').textContent = 'The path is snowed in. Reload to try again.'; });
  window.cs = { get S() { return S; }, set S(v) { S = v; mode = 'play'; }, start, save, show, result, get scr() { return scr; }, solo(k = 1) { n = k; } };
})();
