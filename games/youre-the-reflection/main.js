import * as R from './scene.js'; import A from './audio.js';
const YR = globalThis.YR, $ = (i) => document.getElementById(i), KEY = 'youre-the-reflection-save', URL_ = 'https://rank-game.com/games/youre-the-reflection';
const blank = { days: {}, best: 0, bestLooks: 0, mute: false, seen: 0 }; let save; try { save = { ...blank, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { save = { ...blank }; }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const S = R.S, pct = (a) => (Math.floor(a * 1000) / 10).toFixed(1) + '%', rnd = (n) => Math.random() * n | 0; A.mute = !!save.mute;
const G = { mode: 'title', run: 0, n: 0, night: false, mine: [], now: [], was: [], left: 0, live: false, strikes: 0, pts: 0, log: [], sel: null, speed: 1, paused: false };
globalThis.yr = { G, S, R, save, YR };

// ---------- waiting that stops when the game is left, paused with the page, or sped up by tests ----------
let clock = 0, Q = []; const wait = (s) => { const run = G.run; return new Promise((ok, no) => Q.push([clock + s, () => (run === G.run ? ok() : no(0))])); };
const flush = () => { G.run++; Q.splice(0).forEach((q) => q[1]()); };
const tween = (o, to, s) => { const from = {}, t0 = clock; for (const k in to) from[k] = o[k]; tw = tw.filter((w) => w.o !== o || !Object.keys(w.to).some((k) => k in to)); tw.push({ o, to, from, t0, s }); }; let tw = [];
let sayT = 0; const say = (k) => { const el = $('say'); el.textContent = YR.LINES[k]; el.classList.add('on'); A.say(k); sayT = clock + 1.6 + YR.LINES[k].length * 0.052; }; const some = (p, n) => p + rnd(n);
const show = (id) => { for (const e of document.querySelectorAll('.scr')) e.hidden = e.id !== id; const play = !id; $('hud').hidden = !play; document.body.classList.toggle('playing', play); };
const tip = (t) => { $('tip').textContent = t || ''; $('tip').classList.toggle('on', !!t); };

// ---------- the table ----------
function lay(list, side, snap) { for (const id in S.items) { const o = S.items[id][side], s = list.find((q) => q.id === id); o.g.visible = !!s && !(side === 0 && s.out); if (s) R.place(o, s, snap); } R.dirty(); }
const wings = (list) => { let i = 0; return list.map((o) => (o.out ? { ...o, x: -0.36 + 0.2 * i++, d: 0.745 } : { ...o })); }; // things that are "out" wait backstage on your side
const sync = (m) => { R.place(S.items[m.id][1], m); };

const shift = () => YR.placeOfNight(G.n, G.from);
async function look() {
  const run = G.run; let place = G.night ? shift() : YR.placeOfDay(G.day), moved = place !== S.place;
  if (moved) { tip(`On to the ${NAMES[place]}`); try { await R.goto(place); } catch (e) { console.error(e); if (!G.night) { home(); $('info').textContent = 'Could not load today’s place. Check your connection and try again.'; return; } place = S.place; moved = false; } if (run !== G.run) return; A.place(place); A.preload([...YR.PLACES[place].items, place + '0'].filter((k) => YR.LINES[k])); }
  if (G.night && G.n % YR.STAY === 1) R.fetchPlace(YR.placeOfNight(G.n + YR.STAY, G.from)).catch(() => {}); // have the next place ready
  const L = YR.setup(G.seed, G.n, G.night, place); Object.assign(G, { L, was: L.was, now: L.now, mine: wings(L.was), sel: null, live: false });
  lay(L.was, 0, true); lay(G.mine, 1, true); G.mine.forEach((m) => { S.items[m.id][1].lift = 0; }); $('n').textContent = G.night ? `Look ${G.n + 1}` : `Look ${G.n + 1} of 5`; $('pts').textContent = G.pts.toLocaleString('en'); bar(1);
  R.view.mode = 'work'; S.fogTo = 0; tween(S, { open: 1, work: 0, torch: 0 }, 0.5); const fresh = G.n === 0 || moved; if (fresh) say(place === 'shop' ? some('start', 3) : place + '0'); tip(G.n === 0 ? 'He is looking. Everything matches.' : moved ? YR.PLACES[place].name : ''); await wait(fresh ? 2.4 : 1.1);
  A.play('click'); tween(S, { open: 0 }, 0.12); tip('Lights out. He moves things.'); await wait(0.35); // he works in the dark
  for (const d of L.did) { A.play(d.how === 'light' ? 'light' : d.how === 'turn' ? 'turn' : 'put'); await wait(0.24); } lay(L.now, 0, true); await wait(0.15);
  A.play('click'); tween(S, { work: 1 }, 0.35); G.left = L.time; G.live = true; $('go').hidden = false;
  tip(`${L.did.length} things changed. Copy them.`);
  if (L.fog) { await wait(5); if (G.live) { A.play('fog'); say('fog0'); S.fogTo = 1; tip('Do it from memory.'); } }
}
const bar = (f) => { $('bar').style.transform = `scaleX(${Math.max(0, f)})`; $('bar').classList.toggle('hot', f < 0.3); };

async function inspect() {
  if (!G.live) return; G.live = false; drop(); $('go').hidden = true; tip(''); const { L } = G, j = YR.judge(L.was, L.now, G.mine), left = Math.max(0, G.left), caught = j.acc < YR.CAUGHT, bad = j.each.filter((e) => e.s < 0.8);
  A.play('click'); const side = Math.random() < 0.5 ? -1 : 1; R.manAt.x = side * 1.5; R.manAt.to = side * 0.35; R.aimAt(side * 0.8, 0.1); S.fogTo = 0; R.view.mode = 'watch'; tween(S, { torch: 1, work: 0.28 }, 0.25); for (let i = 0; i < 3; i++) setTimeout(() => A.play('step'), i * 260 / G.speed);
  await wait(0.65); const stops = (bad.length ? bad : j.each).slice(0, bad.length ? 2 : 3), at = (id) => { const m = G.mine.find((q) => q.id === id), o = L.now.find((q) => q.id === id); return m.out || m.d > YR.OFF ? o : m; };
  for (const e of stops) { const m = at(e.id); R.manAt.to = m.x * -0.5; R.aimAt(m.x, m.d * 0.5); await wait(bad.length ? 0.75 : 0.5); }
  const pts = YR.points(j.acc, left, L.time); G.pts += pts; G.log.push({ a: j.acc, caught }); $('pts').textContent = G.pts.toLocaleString('en');
  if (caught) { G.strikes++; A.play('crack'); R.crack(G.strikes); R.view.sx += 0.6; navigator.vibrate?.(60); } else { S.sheen = 0.01; A.play(j.acc >= 0.95 ? 'good' : bad.length ? 'hm' : 'ok'); }
  const over = G.night && G.strikes >= 3; say(over ? some('over', 2) : bad.length ? (caught && Math.random() < 0.3 ? some('caught', 2) : bad[0].id) : j.acc >= 0.95 ? some('good', 6) : some('ok', 6));
  $('vp').textContent = pct(j.acc); $('vt').textContent = caught ? 'He saw that' : j.acc >= 0.985 ? 'Flawless' : j.acc >= 0.95 ? 'Convincing' : j.acc >= 0.85 ? 'He blinked twice' : 'Suspicious'; $('vb').textContent = `+${pts.toLocaleString('en')}`; $('verdict').className = caught ? 'on bad' : 'on';
  G.strike(); await wait(1.0); lay(wings(L.now), 1); R.view.mode = 'work'; tween(S, { open: 0.7, work: 0 }, 0.8); await wait(1.7); // the glass settles: see what it should have been
  $('verdict').className = ''; tween(S, { torch: 0 }, 0.3); await wait(0.35); G.n++;
  if (over || (!G.night && G.n >= 5)) return finish(); look().catch(quiet);
}
const quiet = (e) => { if (e) throw e; };
G.strike = () => { $('x').hidden = !G.night; $('x').innerHTML = [0, 1, 2].map((i) => `<i class="${i < G.strikes ? 'on' : ''}"></i>`).join(''); $('x').setAttribute('aria-label', `${G.strikes} of 3 cracks`); };

const NAMES = { shop: 'antique shop', cafe: 'café', ship: 'ship’s cabin', lab: 'laboratory' }; let pick = YR.placeOfDay(YR.ymd()); // pick: where the next night shift starts
function start(night) { A.init(); flush(); tw = []; const today = YR.ymd(); Object.assign(G, { mode: 'play', night, n: 0, pts: 0, strikes: 0, log: [], practice: !night && !!save.days[today], day: today, seed: night ? 1 + rnd(1e9) : +today }); R.crack(0); G.strike(); $('verdict').className = ''; show(''); G.from = pick; A.preload([...YR.PLACES[night ? pick : YR.placeOfDay(today)].items, ...Object.keys(YR.LINES).filter((k) => /\d$/.test(k))]); look().catch(quiet); }

// ---------- the end of a night ----------
const TITLES = [[0.985, 'Flawless. You could replace a real mirror.'], [0.95, 'Extremely convincing glass.'], [0.88, 'He only looked twice.'], [0.75, 'He is getting new glasses.'], [0.6, 'He has started talking to you.'], [0, 'He has covered you with a sheet.']];
const sq = (l) => (l.a >= 0.95 ? '🟩' : l.a >= 0.85 ? '🟨' : l.a >= YR.CAUGHT ? '🟧' : '🟥'); let lbs = {}, shareText = '';
function result(d, night) { const acc = d.a, t = TITLES.find(([m]) => acc >= m)[1], n = d.g.length, caught = [...d.g].filter((c) => c === 'r').length, G2 = { g: '🟩', y: '🟨', o: '🟧', r: '🟥' };
  $('ra').textContent = night ? `${n} looks` : pct(acc); $('rl').textContent = night ? 'before he covered the mirror' : 'convincing'; $('rt').textContent = night ? (n > save.bestLooks - 1 && n === save.bestLooks ? 'Your longest shift yet.' : `Your longest shift is ${save.bestLooks} looks.`) : t; $('rp').textContent = d.p.toLocaleString('en');
  $('rg').innerHTML = [...d.g].slice(-20).map((c) => `<i class="${c}"></i>`).join(''); $('rs').textContent = night ? pct(acc) : String(YR.streak(save.days, YR.ymd())); $('rsl').textContent = night ? 'average copy' : 'day streak'; $('next').hidden = night; $('again').textContent = night ? 'Another shift' : 'Play the Night Shift';
  shareText = night ? `🪞 I'm the reflection. I lasted ${n} looks on the Night Shift (${pct(acc)} convincing) before he covered the mirror.\nHow long before he notices you?` : `🪞 You're the Reflection #${YR.dayNo(YR.ymd())} (${NAMES[YR.placeOfDay(YR.ymd())]})\nI was ${pct(acc)} convincing\n${[...d.g].map((c) => G2[c]).join('')}\n${caught ? `He noticed ${caught === 1 ? 'once' : caught + ' times'}.` : 'He noticed nothing.'}`;
  $('lbD').hidden = night; $('lbN').hidden = !night; if (night) (lbs.n ||= leaderboard($('lbN'), 'youre-the-reflection')).show(d.p); else { const k = `youre-the-reflection_d${YR.ymd()}`; if (lbs.k !== k) { $('lbD').innerHTML = ''; lbs.d = leaderboard($('lbD'), k); lbs.k = k; } lbs.d.show(d.p); }
  show('end'); $('end').scrollTop = 0; }
function finish() { G.mode = 'end'; const acc = G.log.reduce((a, l) => a + l.a, 0) / G.log.length, d = { p: G.pts, a: acc, g: G.log.map((l) => ({ '🟩': 'g', '🟨': 'y', '🟧': 'o', '🟥': 'r' })[sq(l)]).join('') }; R.view.mode = 'title'; tween(S, { open: 1, work: 0, torch: 0 }, 0.6);
  if (G.night) { save.best = Math.max(save.best, G.pts); save.bestLooks = Math.max(save.bestLooks, G.n); } else { say('win0'); save.days[G.day] ||= d; } save.seen = 1; store(); result(d, G.night); }
function set() { // dress the title screen with the place that is showing
  if (G.mode !== 'title') return; const t = YR.setup(20261231, 4, false, S.place).was.filter((o) => !o.out).map((o) => (YR.ITEMS[o.id].fire ? { ...o, on: true } : o)); lay(t, 0, true); lay(t, 1, true); A.place(S.place);
  for (const b of $('places').children) b.setAttribute('aria-pressed', String(b.dataset.p === pick)); }
const visit = (p) => { pick = p; set(); R.goto(p).then((ok) => ok && set()).catch((e) => { console.error(e); pick = S.place; set(); $('info').textContent = 'That place did not load. Check your connection and try again.'; }); };
function home() { flush(); tw = []; Object.assign(G, { mode: 'title', live: false }); drop(); S.fogTo = 0; R.view.mode = 'title'; tween(S, { open: 1, work: 0, torch: 0 }, 0.6); $('verdict').className = ''; R.crack(0); tip(''); set();
  const d = save.days[YR.ymd()], st = YR.streak(save.days, YR.ymd()); $('daily').textContent = d ? "See today's result" : 'Play today’s five looks'; $('info').textContent = `Day #${YR.dayNo(YR.ymd())}: ${NAMES[YR.placeOfDay(YR.ymd())]}${st ? ` · ${st} day streak` : ''}${save.bestLooks ? ` · longest shift ${save.bestLooks} looks` : ''}`; show('title'); if (S.place !== pick) visit(pick); }

// ---------- hands ----------
let drag = null; const it = (id) => G.mine.find((m) => m.id === id), clampX = (x) => Math.max(-0.62, Math.min(0.62, x));
const act = (m) => { const I = YR.ITEMS[m.id]; if (I.fire) { m.on = !m.on; A.play(m.on ? 'light' : 'out'); } else if (I.turn) { m.r = (m.r + 1) % 4; A.play('turn'); } sync(m); R.dirty(); };
const down = (e) => { if (e.button) return; A.init(); if (!G.live || drag) return; const id = R.under(e.clientX, e.clientY); G.sel = id; if (!id) return; const p = R.onTable(e.clientX, e.clientY), m = it(id); if (!p) return; drag = { id, pid: e.pointerId, dx: m.x - p.x, dd: m.d - p.d, x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; $('c').setPointerCapture?.(e.pointerId); };
const move = (e) => { if (!drag) { R.view.sx = e.clientX / innerWidth * 2 - 1; R.view.sy = 1 - e.clientY / innerHeight * 2; } /* the view holds still while you carry something */ if (!drag || drag.pid !== e.pointerId) { if (G.live && e.pointerType === 'mouse') { const h = R.under(e.clientX, e.clientY); $('c').style.cursor = h ? 'grab' : ''; if (h) G.sel = h; } return; }
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return; if (!drag.moved) { drag.moved = true; A.play('lift'); } const p = R.onTable(e.clientX, e.clientY), m = it(drag.id); if (!p) return; $('c').style.cursor = 'grabbing';
  m.x = clampX(p.x + drag.dx); m.d = Math.max(0.06, Math.min(0.8, p.d + drag.dd)); m.out = m.d > YR.OFF; S.items[m.id][1].lift = 0.022; sync(m); };
function drop() { if (!drag) return; const m = it(drag.id); if (m) { S.items[m.id][1].lift = 0; if (drag.moved) A.play('put'); } drag = null; $('c').style.cursor = ''; R.dirty(); }
const up = (e) => { if (!drag || drag.pid !== e.pointerId) return; const d = drag; drop(); if (!d.moved && G.live) act(it(d.id)); };
$('c').addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', () => drop());
addEventListener('keydown', (e) => { if (!G.live || e.target.closest?.('input,textarea')) return; const ids = G.mine.map((m) => m.id), m = it(G.sel), st = e.shiftKey ? 0.004 : 0.016;
  if (e.key === 'Tab') { G.sel = ids[(ids.indexOf(G.sel) + (e.shiftKey ? ids.length - 1 : 1)) % ids.length]; } else if (e.key === 'Enter') inspect().catch(quiet); else if (m && e.key === ' ') act(m);
  else if (m && e.key.startsWith('Arrow')) { m.x = clampX(m.x + (e.key === 'ArrowRight' ? st : e.key === 'ArrowLeft' ? -st : 0)); m.d = Math.max(0.06, Math.min(0.8, m.d + (e.key === 'ArrowDown' ? st : e.key === 'ArrowUp' ? -st : 0))); m.out = m.d > YR.OFF; sync(m); } else return; e.preventDefault(); });
const click = (id, f) => { $(id).onclick = () => { A.init(); A.play('ui'); f(); }; };
$('places').innerHTML = YR.ORDER.map((p) => `<button class="pl" data-p="${p}">${{ shop: 'Shop', cafe: 'Café', ship: 'Ship', lab: 'Lab' }[p]}</button>`).join(''); $('places').onclick = (e) => { const p = e.target.dataset.p; if (p) { A.init(); A.play('ui'); visit(p); } };
click('go', () => inspect().catch(quiet)); click('daily', () => { const d = save.days[YR.ymd()]; if (d) result(d, false); else if (!save.seen) show('how'); else start(false); }); click('night', () => (save.seen ? start(true) : (G.want = 1, show('how')))); click('howto', () => { G.want = 2; show('how'); });
click('ready', () => { const w = G.want; G.want = 0; save.seen = 1; store(); if (w === 2) home(); else start(w === 1); }); click('again', () => start(true)); click('home', home); click('quit', home);
click('share', () => navigator.share({ title: "You're the Reflection", text: shareText, url: URL_ }).catch(() => {})); const mute = () => { $('mute').textContent = A.mute ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', String(!A.mute)); }; click('mute', () => { save.mute = !A.mute; A.set(save.mute); store(); mute(); }); mute();
adBanner($('ad'));
setInterval(() => { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; $('next').textContent = `Next place in ${t / 36e5 | 0}h ${String((t / 6e4 | 0) % 60).padStart(2, '0')}m`; }, 1000);

// ---------- loop ----------
let last = 0, slow = 0, frames = 0, beat = 0;
function step(dt) { clock += dt; for (const q of Q.filter((q) => q[0] <= clock)) { Q.splice(Q.indexOf(q), 1); q[1](); }
  tw = tw.filter((w) => { const k = Math.min(1, (clock - w.t0) / w.s), e = k * k * (3 - 2 * k); for (const p in w.to) w.o[p] = w.from[p] + (w.to[p] - w.from[p]) * e; return k < 1; });
  if (sayT && clock > sayT) { sayT = 0; $('say').classList.remove('on'); }
  if (G.live) { G.left -= dt; bar(G.left / G.L.time); beat -= dt; if (beat <= 0) { beat = G.left < 5 ? 0.5 : 1; A.play((G.tk = !G.tk) ? 'tick' : 'tock'); } if (G.left <= 0) inspect().catch(quiet); }
  const m = G.live && it(G.sel), rm = R.ringMine, rr = R.ringReal; rm.material.opacity = m ? 0.75 : 0; if (m) { rm.position.set(m.x, 0.003, -m.d); rm.scale.setScalar(YR.ITEMS[m.id].rad + 0.02); }
  const c = G.live && G.n === 0 && !G.night && Object.keys(save.days).length < 1 && G.L?.did.find((d) => YR.match(G.now.find((o) => o.id === d.id), it(d.id)) < 0.8), o = c && G.now.find((q) => q.id === c.id); rr.material.opacity = o ? 0.35 + 0.3 * Math.sin(clock * 5) : 0; // on the very first look, point at what changed
  if (o) { rr.position.set(o.x, 0.003, -o.d); rr.scale.setScalar(YR.ITEMS[o.id].rad + 0.025); const I = YR.ITEMS[o.id]; tip(c.how === 'move' ? `The ${NAME[o.id] || o.id} moved. Drag yours to match.` : I.fire ? `Tap your ${NAME[o.id] || o.id} to ${o.on ? 'light it' : 'put it out'}.` : `Tap your ${NAME[o.id] || o.id} to turn it.`); } }
const NAME = { candle: 'candle', lamp: 'oil lamp', clock: 'alarm clock', mantel: 'mantel clock', frame: 'picture', bust: 'marble bust', register: 'till', chest: 'treasure chest', ship: 'model ship', ray: 'ray statue', whale: 'whale statue', shark: 'shark statue', scope: 'microscope', radar: 'scanner', recorder: 'tape recorder', rock: 'moon rock', burner: 'gas burner', bulb: 'desk lamp' };
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (document.hidden) return; step(dt * G.speed); R.frame(dt);
  if (dt > 0.03) slow++; if (++frames >= 90) { if (slow > 45) { if (S.reflect && S.scale) S.reflect = false; else { S.scale = Math.max(0.6, (S.scale || 1) - 0.2); R.resize(); } } slow = frames = 0; } } // a slow device first loses sharpness, then the polish on the table
S.onload = (f) => { $('lp').style.transform = `scaleX(${f})`; };
R.load(pick).then(() => { S.onload = null; home(); $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 900); requestAnimationFrame(loop); G.ready = true; }).catch((e) => { console.error(e); $('lt').textContent = 'This game needs WebGL. Please try another browser, or reload.'; });
