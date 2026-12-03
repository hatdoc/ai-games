// Animal Vision: app flow (loading → menu → creature select → trial → results), trials, HUD, save.
'use strict';
(() => {
  const AV = window.AV, C = AV.CREATURES, $ = (id) => document.getElementById(id), D = Math.PI / 180;

  const keys = {};
  // ---------- save ----------
  const KEY = 'animalvision-save';
  const save = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  save.settings = Object.assign({ vol: 0.7, muted: false, quality: null }, save.settings);
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

  // ---------- quality ----------
  const QUAL = {
    low: { pr: 1, shadows: 0, grass: 22000, terrain: 90, farTrees: 50, flowers: 120, cube: 256, wild: 1500 },
    med: { pr: 1.5, shadows: 1024, grass: 55000, terrain: 140, farTrees: 110, flowers: 220, cube: 384, wild: 3000 },
    high: { pr: 2, shadows: 2048, grass: 130000, terrain: 190, farTrees: 170, flowers: 340, cube: 512, wild: 6000 },
  };
  const coarse = matchMedia('(pointer:coarse)').matches;
  let qName = save.settings.quality || (coarse ? 'med' : 'high'); const Q = QUAL[qName];

  // ---------- renderer ----------
  const canvas = $('c'), hud = $('hud'), g = hud.getContext('2d');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = Q.shadows > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputEncoding = THREE.LinearEncoding;
  const vision = new AV.Vision(renderer); vision.setCubeSize(Q.cube); AV.FUR_SHELLS = { low: 4, med: 6, high: 10 }[qName];
  const cam = new THREE.PerspectiveCamera(60, 1, 0.03, 30000); cam.rotation.order = 'YXZ';
  let W = 1, H = 1, pr = 1, prScale = 1, world = null;
  let eye = 'human', base = 'human', yaw = 0, pitch = 0;

  function resize() {
    W = innerWidth; H = innerHeight; pr = Math.min(devicePixelRatio, Q.pr) * prScale;
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
    hud.width = W * pr; hud.height = H * pr; g.setTransform(pr, 0, 0, pr, 0, 0);
    const cr = C[eye]; cam.aspect = W / H;
    cam.fov = Math.min(118, 2 * Math.atan(Math.tan((((cr.proj !== 'pano' && vision.fov) || cr.hfov) * D) / 2) / cam.aspect) / D); cam.updateProjectionMatrix();
    vision.resize(W, H, pr);
    document.body.classList.toggle('portrait', W < H); document.body.classList.toggle('pano', C[eye].proj === 'pano' && (state === 'play' || state === 'lab'));
  }
  addEventListener('resize', resize);

  function setEye(id, temp) {
    if (!C[id]) return;
    const changed = id !== eye; eye = id; if (!temp) base = id;
    vision.set(C[id]); world && world.setBee(C[id].palette === 'bee');
    resize();
    if (changed && state === 'play') { AV.audio.swap(); flash(); save.swaps = (save.swaps || 0) + 1; }
    renderEyeBar(); renderFacts();
  }
  function flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }

  // ---------- icons ----------
  const ICON = {
    human: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    dragonfly: '<circle cx="12" cy="4.8" r="1.6"/><path d="M12 6.4V21.5"/><ellipse cx="7" cy="8.6" rx="5" ry="1.5" transform="rotate(-12 7 8.6)"/><ellipse cx="17" cy="8.6" rx="5" ry="1.5" transform="rotate(12 17 8.6)"/><ellipse cx="7.6" cy="11.6" rx="4.4" ry="1.3" transform="rotate(10 7.6 11.6)"/><ellipse cx="16.4" cy="11.6" rx="4.4" ry="1.3" transform="rotate(-10 16.4 11.6)"/>',
    bee: '<ellipse cx="12" cy="14.5" rx="4.6" ry="5.8"/><path d="M7.6 12.6h8.8M7.5 15.9h9M8.8 18.9h6.4"/><circle cx="12" cy="6.6" r="2.1"/><path d="M11 4.8 9.6 2.8M13 4.8l1.4-2"/><ellipse cx="6.2" cy="9.4" rx="3.5" ry="2" transform="rotate(-28 6.2 9.4)"/><ellipse cx="17.8" cy="9.4" rx="3.5" ry="2" transform="rotate(28 17.8 9.4)"/>',
    horse: '<path d="M9 21.5c-.3-3.6.6-6.8 2.6-8.9-1.8-.9-3.8-1-5.4-.4-1.1.4-2.2-.5-1.7-1.6L6.1 7c.9-1.7 2.6-2.9 4.6-3.2l.9-1.8 1.4 1.9c3.6.6 6.3 3.4 7 7 .6 3.2.3 7.2.3 10.6"/><circle cx="9.8" cy="7.6" r=".7" fill="currentColor"/><path d="M14 5.5c1.6 1.5 2.5 3.4 2.7 5.7"/>',
    cat: '<path d="M5.2 20c-1.1-2.1-1.3-4.6-.7-7.1L4.2 4l5 3.1c1.9-.6 3.7-.6 5.6 0l5-3.1-.3 8.9c.6 2.5.4 5-.7 7.1-1.9 1.2-4.2 1.8-6.8 1.8s-4.9-.6-6.8-1.8Z"/><path d="M9 12.6c.6-.4 1.2-.4 1.6 0M13.4 12.6c.6-.4 1.2-.4 1.6 0M11 16h2l-1 1.1Z"/>',
    eagle: '<path d="M1.5 9.5c3.4-.2 6.2.9 8.3 3.2L12 10.4l2.2 2.3c2.1-2.3 4.9-3.4 8.3-3.2-1.6 2.9-4.3 4.9-7.5 5.6l-1.2 4.4h-3.6L9 15.1c-3.2-.7-5.9-2.7-7.5-5.6Z"/><circle cx="12" cy="8" r="1.6"/>',
    owl: '<path d="M6 3.8 8.6 6.4h6.8L18 3.8v9.4c0 4.6-2.7 8.3-6 8.3s-6-3.7-6-8.3Z"/><circle cx="9.3" cy="10.2" r="2.2"/><circle cx="14.7" cy="10.2" r="2.2"/><path d="m11.2 13.3.8 1.4.8-1.4"/>',
  };
  const icon = (id, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>`;
  AV.icon = icon;

  // ---------- trials (js/trials.js): six creatures × three levels; T is the running trial ----------
  const TRIALS = AV.TRIALS, TRIAL_OF = AV.TRIAL_OF, TIDS = Object.keys(TRIALS).filter((id) => !TRIALS[id].endless);
  save.levels = save.levels || {}; save.daily = save.daily || {}; save.ach = save.ach || {}; save.swaps = save.swaps || 0;
  const lvRec = (id, lv) => (save.levels[id] || [])[lv] || {};
  const unlocked = (id, lv) => lv === 0 || (lvRec(id, lv - 1).stars || 0) > 0;
  let T = null, state = 'loading';
  const ymd = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), today = () => ymd(new Date());
  const dayBefore = (n) => ymd(new Date(Math.floor(n / 1e4), Math.floor(n / 100) % 100 - 1, n % 100 - 1));
  const streakNow = () => { const s = save.streak; return s && (s.last === today() || s.last === dayBefore(today())) ? s.n : 0; };
  const dailyOf = (day) => { const r = AV.rng(day * 7919); r(); return { id: TIDS[Math.floor(r() * TIDS.length)], lv: 1, seed: day }; };

  const ctx = {
    get W() { return W; }, get H() { return H; }, get yaw() { return yaw; }, get pitch() { return pitch; }, coarse, cam, vision, audio: AV.audio,
    get world() { return world; }, get bonus() { return T ? T.bonus : 0; }, get keys() { return keys; },
    eye: () => eye, need: async (id) => (animals[id] = animals[id] || (await AV.loadAnimal(id))),
    add: (o) => { world.scene.add(o); T.objs.push(o); return o; },
    proj: (p) => proj(p),
    toast: (t, ms) => toast(t, ms),
    end: (ok) => end(ok),
    penalty: (s) => { T.ctx.penaltyTime += s; },
    setView: (y, p) => { yaw = y; pitch = p; },
    setTime: (m) => world.setTime(m), setLight: (L) => vision.setLight(L), setExposure: (e) => vision.setExposure(e),
    setFov: (h) => { vision.setFov(h); resize(); },
    setAcuityRelative: (id) => { vision.setRelative(id ? C[id].acu[1] : null); resize(); },
    screenRay: (x, y) => { syncCam(); const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); return rc.ray; },
    // a rigged clone of a loaded animal with its own mixer (SkeletonUtils keeps each skeleton separate)
    clone: (id, clip, scale = 1) => {
      const src = animals[id]; if (!src) return null;
      const ud = src.userData; src.userData = {}; const o = THREE.SkeletonUtils.clone(src); src.userData = ud;
      o.scale.multiplyScalar(scale); o.__mix = { mixer: new THREE.AnimationMixer(o), clips: ud.clips || [], cur: null, acts: {} };
      T.mixers.push(o.__mix); ctx.play(o, clip); return o;
    },
    play: (o, name, speed = 1) => {
      const m = o.__mix; if (!m) return;
      if (m.cur !== name) {
        const clip = m.clips.find((c) => c.name === name) || m.clips.find((c) => /idle/i.test(c.name)) || m.clips[0]; if (!clip) return;
        const a = m.acts[name] || (m.acts[name] = m.mixer.clipAction(clip)), prev = m.cur && m.acts[m.cur];
        a.reset().play(); if (prev && prev !== a) prev.crossFadeTo(a, 0.3, false); m.cur = name;
      }
      m.acts[name] && (m.acts[name].timeScale = speed);
    },
  };

  // ---------- combo: every correct find in a row raises the multiplier; any mistake resets it ----------
  let tapAt = null; const pops = [];
  const pop = (text, sub, col) => pops.push({ x: tapAt ? tapAt.x : W / 2, y: tapAt ? tapAt.y : H * 0.42, text, sub, col, t0: performance.now() });
  const comboAudio = Object.assign(Object.create(AV.audio), {
    good: () => { if (!T || T.done) return AV.audio.good(); T.combo++; T.bestCombo = Math.max(T.bestCombo, T.combo); const m = Math.min(5, T.combo), pts = 100 * m;
      T.bonus += pts; AV.audio.good(m); pop(`+${pts}`, m > 1 ? `×${m} combo` : '', '#9fe8a8'); },
    bad: () => { AV.audio.bad(); if (!T || T.done) return; pop(T.combo > 1 ? 'Combo lost' : '✕', '', '#ff8a7a'); T.combo = 0; },
  });
  function drawPops() {
    const now = performance.now();
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i], a = (now - p.t0) / 900; if (a > 1) { pops.splice(i, 1); continue; }
      g.globalAlpha = 1 - a * a; g.fillStyle = p.col; g.textAlign = 'center'; g.font = `800 ${Math.round(24 + 8 * (1 - a))}px Inter, system-ui`; g.fillText(p.text, p.x, p.y - 26 - a * 44);
      if (p.sub) { g.font = '700 13px Inter, system-ui'; g.fillStyle = '#f2b84b'; g.fillText(p.sub, p.x, p.y - 6 - a * 44); } }
    g.globalAlpha = 1;
    if (T && T.combo > 1 && !T.done) { const m = Math.min(5, T.combo), pulse = 1 + 0.06 * Math.sin(now / 120);
      g.save(); g.translate(W / 2, Math.min(118, H * 0.2)); g.scale(pulse, pulse); g.textAlign = 'center'; g.fillStyle = m >= 5 ? '#ffd36b' : '#f2b84b'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12;
      g.font = '800 26px Inter, system-ui'; g.fillText(`×${m}`, 0, 0); g.font = '700 11px Inter, system-ui'; g.fillText(m >= 5 ? 'MAX COMBO' : `COMBO · ${T.combo} IN A ROW`, 0, 16); g.restore(); }
  }

  // ---------- Safari Run: endless rounds across all six creatures; harder levels, then shorter clocks; one failure ends it ----------
  let RUN = null;
  function startRound() {
    const r = RUN, cyc = Math.floor(r.k / 6);
    if (r.k % 6 === 0) { const rnd = AV.rng(r.seed + cyc), o = TIDS.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } if (r.order && o[0] === r.order[5]) o.push(o.shift()); r.order = o; }
    const id = r.order[r.k % 6], lv = Math.min(2, Math.floor(r.k / 4)), base = TRIALS[id].levels[lv];
    const f = Math.max(0.4, 0.85 * Math.pow(0.93, Math.max(0, r.k - 6)));
    return startTrial(id, lv, { run: r, L: { ...base, time: Math.round(base.time * f) } });
  }
  function newRun() { RUN = { k: 0, total: 0, combo: 0, seed: Date.now() % 1e9 }; return startRound(); }

  function clearTrial() {
    if (!T) return;
    clearTimeout(T.endTimer);
    try { T.tr.cleanup && T.tr.cleanup(T.ctx); } catch (e) { console.warn(e); }
    for (const o of T.objs) world.scene.remove(o);
    world.setTime('day'); world.setLamp(false); world.setWild(true); vision.setLight(AV.LIGHT.day); vision.setExposure(0.85);
    vision.setFov(null); vision.setRelative(null); cam.fov = 60; T = null; resize();
  }
  let starting = 0;
  async function startTrial(id, lv = 0, opts = {}) {
    clearTrial(); const tr = TRIALS[id], L = opts.L || tr.levels[lv], my = ++starting; if (!opts.run) RUN = null;
    leaveStage();
    const seed = opts.seed || (Date.now() % 1e9);
    T = { id, lv, tr, L, objs: [], mixers: [], done: false, daily: !!opts.daily, seed, loading: true, run: opts.run || null, combo: opts.run ? opts.run.combo : 0, bestCombo: 0, bonus: 0 };
    T.ctx = Object.assign(Object.create(ctx), { S: {}, L, lv, t: 0, penaltyTime: 0, rnd: AV.rng(seed), audio: comboAudio });
    state = 'play'; showScreen('hud'); setEye('human');
    $('hudName').innerHTML = `${icon(tr.creature)}<span><b>${tr.name}${T.run ? ` · Round ${T.run.k + 1}` : T.daily ? ' · Daily' : tr.endless ? '' : ` · ${lv + 1}`}</b><i>${L.name}</i></span>`;
    $('hudGoal').textContent = L.goal; $('hudTime').textContent = ''; $('hudProg').textContent = '';
    cam.position.set(0, 1.5, 0); cam.near = 0.01; cam.updateProjectionMatrix();
    if (tr.creature === 'horse' || id === 'wolves') { await AV.loadAnimal('horse').then((m) => (animals.horse = m)); }
    await tr.setup(T.ctx, L);
    if (my !== starting || !T) return;
    T.loading = false; setEye(tr.creature); renderEyeBar();
    $('tip').classList.remove('show'); showIntro();
  }
  // level briefing card: what to do and why the eye swap matters; play starts when it's dismissed
  function showIntro() {
    const tr = T.tr, cr = C[tr.creature]; state = 'intro';
    modal(`${tr.name} · ${T.run ? `Safari Run · round ${T.run.k + 1}` : T.daily ? 'Daily challenge' : tr.endless ? `best ${(lvRec(T.id, 0).best || 0).toLocaleString()}` : `Level ${T.lv + 1}`}`, `<p class="goalLine"><b>${T.L.goal}</b>${T.run ? ` · ${T.L.time} s` : ''}</p>${T.run && T.run.k ? `<p class="note">Run total ${T.run.total.toLocaleString()}${T.combo > 1 ? ` · combo ×${Math.min(5, T.combo)} carries over` : ''}</p>` : ''}<p>${tr.how}</p>
      <p class="note">${icon('human')} Human eyes ↔ ${icon(cr.id)} ${cr.name} eyes: Space or the buttons at the bottom. Hold <kbd>H</kbd> to peek.</p>
      <div class="actions"><button class="btn primary" id="introGo">Start</button></div>`, () => { if (state === 'intro') state = 'play'; });
    $('introGo').onclick = () => { AV.audio.init(); AV.audio.click(); closeModal(); };
  }
  const syncCam = () => { cam.rotation.set(C[eye].proj === 'pano' ? 0 : pitch, yaw, 0); cam.updateMatrixWorld(); };
  const proj = (p) => { syncCam(); return vision.project(p, cam, yaw, pitch, W, H); };
  function tap(x, y) { if (T && !T.done && !T.loading && state === 'play') { tapAt = { x, y }; try { T.tr.tap(T.ctx, x, y); } finally { tapAt = null; } } }
  function end(ok) {
    if (!T || T.done) return; T.done = true;
    const r = T.tr.result(T.ctx, ok); r.ok = ok; r.combo = T.bonus; r.bestCombo = T.bestCombo; r.score += T.bonus; // stars come from the trial score alone
    save.bestCombo = Math.max(save.bestCombo || 0, T.bestCombo);
    const rec = lvRec(T.id, T.lv), firstClear = ok && !rec.stars && !T.run;
    r.newBest = ok && r.score > (rec.best || 0);
    if (T.run) { const R = T.run; R.total += r.score; R.combo = ok ? T.combo : 0; r.round = R.k + 1; r.total = R.total;
      r.newBest = R.total > (save.runBest || 0); save.runBest = Math.max(save.runBest || 0, R.total); save.runRound = Math.max(save.runRound || 0, ok ? R.k + 1 : R.k); }
    else if (T.daily) { const d = save.daily[T.seed] || {};
      if (ok) { const st = save.streak || {}; if (st.last !== T.seed) { st.n = st.last === dayBefore(T.seed) ? (st.n || 0) + 1 : 1; st.last = T.seed; save.streak = st; } r.streak = st.n; } r.newBest = r.score > (d.best || 0); d.best = Math.max(d.best || 0, r.score); d.plays = (d.plays || 0) + 1; save.daily[T.seed] = d; }
    else { const a = save.levels[T.id] = save.levels[T.id] || []; a[T.lv] = { stars: Math.max(rec.stars || 0, r.stars), best: Math.max(rec.best || 0, r.score), plays: (rec.plays || 0) + 1 }; }
    r.firstClear = firstClear; r.fact = firstClear ? C[T.tr.creature].facts[T.lv % C[T.tr.creature].facts.length] : null;
    persist(); r.ach = checkAchievements();
    ok ? AV.audio.win() : AV.audio.bad();
    T.endTimer = setTimeout(() => showResults(r), ok ? 900 : 1300);
  }

  // ---------- achievements and journal ----------
  const doneLevels = () => TIDS.reduce((n, id) => n + (save.levels[id] || []).filter((l) => l && l.stars).length, 0);
  const ACH = [
    ['first', 'First sight', 'Complete any level', () => doneLevels() >= 1],
    ['six', 'Six pairs of eyes', 'Complete a level with every creature', () => TIDS.every((id) => lvRec(id, 0).stars)],
    ['perfect', 'Sharp-eyed', 'Earn 3 stars on a level', () => TIDS.some((id) => (save.levels[id] || []).some((l) => l && l.stars === 3))],
    ['night', 'Creature of the night', 'Finish Night Stalker and Silent Hunter level 3', () => lvRec('night', 2).stars && lvRec('owl', 2).stars],
    ['daily', 'Daily naturalist', 'Play a daily challenge', () => Object.keys(save.daily).length > 0],
    ['swap', 'Eye swapper', 'Swap eyes 200 times', () => save.swaps >= 200],
    ['all', 'Field biologist', 'Complete all 18 levels', () => doneLevels() >= 18],
    ['stars', 'Star gazer', 'Collect all 54 stars', () => totalStars() >= 54],
    ['combo', 'In the zone', 'Reach a ×5 combo', () => (save.bestCombo || 0) >= 5],
    ['run6', 'Grand tour', 'Clear 6 rounds in one Safari Run', () => (save.runRound || 0) >= 6],
    ['run12', 'Apex observer', 'Clear 12 rounds in one Safari Run', () => (save.runRound || 0) >= 12],
    ['streak', 'Creature of habit', 'Finish the daily challenge 3 days in a row', () => streakNow() >= 3],
  ];
  function checkAchievements() {
    const got = [];
    for (const [k, name, , test] of ACH) if (!save.ach[k] && test()) { save.ach[k] = Date.now(); got.push(name); }
    if (got.length) persist(); return got;
  }
  function openJournal() {
    const cards = AV.ORDER.map((cid) => { const id = TRIAL_OF[cid], n = (save.levels[id] || []).filter((l) => l && l.stars).length, cr = C[cid];
      return `<div class="jc"><h3>${icon(cid)} ${cr.name} <small>${n}/3 levels</small></h3><ul>${cr.facts.slice(0, 3).map((f, i) => i < n ? `<li><span class="ev ev${f[0]}">${f[0]}</span>${f[1]}</li>` : '<li class="locked">Complete another level to unlock this card</li>').join('')}</ul></div>`; }).join('');
    modal('Journal', `<div class="jstats"><div><b>${totalStars()}</b>/54 stars</div><div><b>${doneLevels()}</b>/18 levels</div><div><b>${Object.keys(save.ach).length}</b>/${ACH.length} badges</div></div>
      <h3 class="cg">Badges</h3><ul class="ach">${ACH.map(([k, name, how]) => `<li class="${save.ach[k] ? 'on' : ''}"><b>${name}</b><small>${how}</small></li>`).join('')}</ul>
      <h3 class="cg">Field notes</h3>${cards}`);
  }

  function updateTrial(dt) {
    if (!T || T.loading) return;
    const c = T.ctx;
    for (const m of T.mixers) m.mixer.update(dt);
    if (!T.done) { c.t += dt; T.tr.update(c, dt, c.t); if (!T.done && c.t + c.penaltyTime >= T.L.time) end(false); }
    const h = T.tr.hud(c); $('hudTime').textContent = h.main; $('hudProg').textContent = h.sub;
  }

  // ---------- HUD canvas (overlays that stand for neural processing are labelled C in the facts) ----------
  function drawHud() {
    g.clearRect(0, 0, W, H);
    if (state !== 'play' && state !== 'lab') { if (debug) drawDebug(); return; }
    const cr = C[eye];
    if (cr.proj === 'pano') {
      g.save(); g.strokeStyle = 'rgba(242,184,75,.55)'; g.setLineDash([5, 7]); g.lineWidth = 1.2; g.font = '600 11px Inter, system-ui'; g.fillStyle = 'rgba(242,184,75,.85)'; g.textAlign = 'center';
      for (const s of [-1, 1]) { const x = W * (0.5 + (s * cr.binoc / 2) / cr.hfov); g.beginPath(); g.moveTo(x, 70); g.lineTo(x, H - 120); g.stroke(); }
      g.fillText('BOTH EYES', W / 2, 84); g.textAlign = 'left'; g.fillText('◂ BLIND BEHIND', 10, H / 2); g.textAlign = 'right'; g.fillText('BLIND BEHIND ▸', W - 10, H / 2); g.restore();
    }
    if (cr.id === 'dragonfly') { const gr = g.createLinearGradient(0, 0, 0, H * 0.5); gr.addColorStop(0, 'rgba(127,207,140,.06)'); gr.addColorStop(1, 'rgba(127,207,140,.0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H * 0.5); g.strokeStyle = 'rgba(127,207,140,.35)'; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(0, H * 0.5); g.lineTo(W, H * 0.5); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(127,207,140,.8)'; g.font = '600 11px Inter, system-ui'; g.textAlign = 'left'; g.fillText('SHARP ZONE · C', 12, H * 0.5 - 8); }
    if (T && !T.loading && T.tr.draw && state === 'play') T.tr.draw(T.ctx, g);
    if (state === 'play') drawPops();
    if (debug) drawDebug();
  }

  // ---------- input ----------
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { AV.audio.init(); down = { lx: e.clientX, ly: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!down || (state !== 'play' && state !== 'lab')) return;
    const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY; down.moved += Math.abs(dx) + Math.abs(dy);
    const k = (C[eye].proj === 'pano' ? C[eye].hfov : cam.fov * cam.aspect) * D / W;
    yaw += dx * k; pitch = Math.max(-1.3, Math.min(1.3, pitch + dy * k));
  });
  canvas.addEventListener('pointerup', (e) => { if (down && down.moved < 10) tap(e.clientX, e.clientY); down = null; });
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (state === 'play' || state === 'lab') {
      if (e.code === 'KeyH' && !e.repeat) setEye('human', true);
      if (e.code === 'Space' && !e.repeat) { e.preventDefault(); toggleEye(); }
      if (e.code === 'Escape' || e.code === 'KeyP') state === 'play' ? pause() : backToMenu();
    } else if (state === 'pause' && e.code === 'Escape') resume();
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyH' && (state === 'play' || state === 'lab')) setEye(base); });
  const hold = (el, code) => { el.onpointerdown = (e) => { e.preventDefault(); keys[code] = true; }; el.onpointerup = el.onpointerleave = el.onpointercancel = () => (keys[code] = false); };
  hold($('fwd'), 'KeyW'); hold($('back'), 'KeyS'); hold($('gallop'), 'ShiftLeft');
  const peek = $('peek');
  peek.onpointerdown = (e) => { e.preventDefault(); setEye('human', true); peek.classList.add('on'); };
  peek.onpointerup = peek.onpointerleave = peek.onpointercancel = () => { if (eye !== base) setEye(base); peek.classList.remove('on'); };
  function toggleEye() { if (!T) return; setEye(base === 'human' ? T.tr.creature : 'human'); }
  const moveMode = () => (state === 'lab' ? 'fly' : T && T.tr.move);

  function renderEyeBar() {
    const bar = $('eyeBar');
    const ids = state === 'lab' ? ['human', ...AV.ORDER] : T ? ['human', T.tr.creature] : [];
    bar.innerHTML = ids.map((id) => `<button class="seg ${base === id ? 'on' : ''}" data-e="${id}">${icon(id)}<span>${id === 'human' ? 'Human' : C[id].name}</span></button>`).join('');
    bar.querySelectorAll('button').forEach((b) => (b.onclick = () => { AV.audio.click(); setEye(b.dataset.e); }));
    $('fwd').parentElement.hidden = moveMode() !== 'fly' && moveMode() !== 'run'; $('gallop').hidden = moveMode() !== 'run';
  }
  function renderFacts() {
    const cr = C[base];
    $('factsTitle').innerHTML = `${icon(cr.id)} ${cr.name} <i>${cr.latin}</i>`;
    $('factsList').innerHTML = cr.facts.map(([l, t, ref]) => `<li><span class="ev ev${l}">${l}</span><div>${t}${ref ? `<small>${ref}</small>` : ''}</div></li>`).join('');
  }

  // ---------- screens ----------
  const screens = ['loading', 'menu', 'select', 'hudScreen', 'results', 'pause', 'modal'];
  function showScreen(name) { if (name === 'hud') name = 'hudScreen'; for (const s of screens) $(s).classList.toggle('show', s === name || (name === 'pause' && s === 'hudScreen')); }
  let tipTimer;
  function setTip(t, ms = 3500) { const el = $('tip'); if (el.dataset.t === t && el.classList.contains('show')) return; el.dataset.t = t; el.textContent = t; el.classList.add('show'); clearTimeout(tipTimer); tipTimer = setTimeout(() => el.classList.remove('show'), ms); }
  function toast(t, ms = 1100) { const el = $('toast'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('show'), ms); }

  function backToMenu() { clearTrial(); state = 'menu'; showScreen('menu'); setEye('human'); menuT0 = performance.now() / 1000; renderMenu(); }
  function pause() { state = 'pause'; showScreen('pause'); }
  function resume() { state = 'play'; showScreen('hud'); }

  function totalStars() { return TIDS.reduce((n, id) => n + (save.levels[id] || []).reduce((a, l) => a + ((l && l.stars) || 0), 0), 0); }
  function renderMenu() {
    $('menuStars').textContent = `${totalStars()} / 54`;
    $('menuDone').textContent = `${doneLevels()} / 18`;
    const d = save.daily[today()], sk = streakNow(); $('btnDaily').innerHTML = `Daily <small>${sk ? `🔥 ${sk} · ` : ''}${d ? `best ${d.best.toLocaleString()}` : TRIALS[dailyOf(today()).id].name}</small>`;
    $('btnRun').innerHTML = `Safari Run <small>${save.runBest ? `best ${save.runBest.toLocaleString()}` : 'endless'}</small>`;
  }

  // creature cards with split previews (human | creature) rendered by the engine itself
  const previews = {};
  function makePreviews() {
    const keep = { eye, pos: cam.position.clone(), yaw, pitch }, out = document.createElement('canvas'), x = out.getContext('2d');
    out.width = 640; out.height = 400;
    const shot = (id) => { setEye(id); renderFrame(0); return canvas; };
    const flowers = [];
    for (const [k, px, pz] of [['nectar', -0.15, -1.25], ['bright', 0.2, -1.35], ['dull', 0.02, -1.6], ['nectar', -0.3, -1.65]]) { const f = AV.makeFlower(world, k); if (f) { f.position.set(px, AV.heightAt(px, pz), pz); world.scene.add(f); flowers.push(f); } }
    for (const id of AV.ORDER) {
      cam.position.set(0, id === 'bee' ? 0.5 : 1.4, id === 'bee' ? -0.9 : 0.6); yaw = 0.1; pitch = id === 'bee' ? -0.55 : -0.05;
      cam.rotation.set(pitch, yaw, 0);
      x.drawImage(shot('human'), 0, 0, canvas.width, canvas.height, 0, 0, 640, 400);
      const img = shot(id);
      x.save(); x.beginPath(); x.rect(320, 0, 320, 400); x.clip(); x.drawImage(img, 0, 0, canvas.width, canvas.height, 0, 0, 640, 400); x.restore();
      x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(319, 0, 2, 400);
      previews[id] = out.toDataURL('image/jpeg', 0.82);
    }
    flowers.forEach((f) => world.scene.remove(f));
    cam.position.copy(keep.pos); yaw = keep.yaw; pitch = keep.pitch; setEye(keep.eye);
  }
  // ---------- creature select: a live 3D stage with the real animal in its habitat and light ----------
  // cam: [orbit radius, camera height, look-at height] in metres; exp: presentation exposure (photography, not a vision mode)
  const STAGE = {
    dragonfly: { time: 'day', lift: 0.55, cam: [0.21, -0.03, 0.0], exp: 1, label: 'Hovering over the meadow' },
    bee: { time: 'day', lift: 'flower', cam: [0.075, 0.03, 0.006], exp: 1, label: 'On a flower in the morning sun' },
    horse: { time: 'day', lift: 0, cam: [5.4, 1.3, 1.1], exp: 1, label: 'Open pasture', clip: /graze/i, alt: [/idle/i, 7, 14] },
    cat: { time: 'dusk', lift: 0, cam: [1.75, 0.34, 0.15], exp: 2.4, label: 'Stalking at dusk', clip: /stalk/i, path: { r: 0.9, speed: 0.13 }, alt: [/lookaround/i, 5, 13] },
    eagle: { time: 'day', lift: 'rock', cam: [2.1, 0.75, 0.55], exp: 1, label: 'Perched above the valley', idle: { yaw: 0.55, pitch: 0.12, pivot: 0.8, h0: 0.78, h1: 0.86 } },
    owl: { time: 'night', lift: 0, cam: [0.95, 0.22, 0.2], exp: 10, label: 'Moonlit meadow · long exposure', idle: { yaw: 0.9, pitch: 0.12, pivot: 0.7, h0: 0.66, h1: 0.78 } },
  };
  const SPOT = AV.STAGE_SPOT || [-8, -12];
  let pendingStage = null, sel = 'dragonfly', stageObj = null, stageFlower = null, mixer = null, stageT0 = 0, stageBusy = false;
  const animals = {}; let stageActs = null;
  // eagle perch: one of the CC0 Poly Haven rocks, scaled into a boulder; EAGLE_CUT = plinth height as a share of the 0.95 m model
  const ROCK_TOP = 0.42, EAGLE_CUT = 0.115; let rockObj = null;
  function stageRock() {
    if (rockObj) return rockObj; rockObj = new THREE.Group(); const src = world.models.rock; if (!src) return rockObj;
    const r = src.scene.clone(); r.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(r), sz = b.getSize(new THREE.Vector3()), k = 0.9 / Math.max(sz.x, sz.z);
    r.scale.multiplyScalar(k); r.scale.x *= 1.15 * Math.max(sz.x, sz.z) / sz.x; r.scale.z *= Math.max(sz.x, sz.z) / sz.z; r.position.set(-(b.min.x + b.max.x) / 2 * r.scale.x, -b.min.y * k, -(b.min.z + b.max.z) / 2 * r.scale.z); r.scale.y *= ROCK_TOP / (sz.y * k);
    r.position.y *= ROCK_TOP / (sz.y * k); r.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material = AV.patchMaterial(o.material.clone(), { uv: 0.12 }); } }); rockObj.add(r); return rockObj;
  }
  function clipBelow(m, y) {
    renderer.localClippingEnabled = true; const pl = m.userData.clipPlane || (m.userData.clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)); pl.constant = -y;
    m.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => { mt.clippingPlanes = [pl]; mt.clipShadows = true; }); });
  }
  function placeStage(id) {
    if (stageObj) world.scene.remove(stageObj); if (stageFlower) { world.scene.remove(stageFlower); stageFlower = null; }
    mixer = null; stageObj = null; stageActs = null; const st = STAGE[id], q = AV.QUARANTINED[id], m = q ? new THREE.Object3D() : animals[id];
    $('select').classList.toggle('loadingModel', !m);
    if (!m) { pendingStage = id; return; }
    const gy = AV.heightAt(SPOT[0], SPOT[1]);
    stageObj = m; m.position.set(SPOT[0], gy + (typeof st.lift === 'number' ? st.lift : 0), SPOT[1]); m.rotation.set(0, 0.6, 0);
    if (st.lift === 'flower') { stageFlower = AV.makeFlower(world, 'nectar'); stageFlower.position.set(SPOT[0], gy, SPOT[1]); world.scene.add(stageFlower); stageFlower.updateMatrixWorld(true);
      const h = stageFlower.localToWorld(stageFlower.userData.head.clone()); m.position.set(h.x, h.y + 0.002, h.z); }
    if (st.lift === 'rock') { // the eagle scan stands on a museum plinth: perch it on a rock and clip the plinth away
      stageFlower = stageRock(); stageFlower.position.set(SPOT[0], gy, SPOT[1]); world.scene.add(stageFlower);
      m.position.y = gy + ROCK_TOP - EAGLE_CUT * 0.95; clipBelow(m, gy + ROCK_TOP - 0.01); }
    world.scene.add(m);
    if (st.idle && !m.userData.idleUpdate) { m.updateMatrixWorld(true); AV.addIdle(m, st.idle); }
    const clips = m.userData.clips || []; if (clips.length) { mixer = new THREE.AnimationMixer(m); const find = (re) => clips.find((c) => re.test(c.name));
      const c = [st.clip, /hover/i, /fly/i, /idle/i].filter(Boolean).map(find).find(Boolean) || clips[0], a = mixer.clipAction(c); a.play();
      stageActs = { main: a, alt: st.alt && find(st.alt[0]) ? mixer.clipAction(find(st.alt[0])) : null, next: 4, on: false }; }
    world.setTime(st.time); vision.setLight(AV.LIGHT.day); vision.setExposure(0.85 * st.exp);
    cam.near = Math.max(0.002, st.cam[0] * 0.05); cam.far = 4000; cam.updateProjectionMatrix();
  }
  function stageCamera(t) {
    const st = STAGE[sel], k = t - stageT0, ease = 1 - Math.pow(1 - Math.min(1, k / 1.6), 3), [R, Hh, look] = st.cam, m = stageObj;
    if (!m) return;
    // presentation lens: narrow field of view, subject shifted away from the info panel
    const portrait = W < H * 0.9; cam.fov = portrait ? 46 : 30; cam.aspect = W / H;
    cam.setViewOffset(W, H, portrait ? 0 : W * 0.16, portrait ? H * 0.17 : 0, W, H);
    const r = R * (1.7 - 0.7 * ease), a = 0.9 + k * 0.12 + (1 - ease) * 0.8, base = m.position;
    cam.position.set(base.x + Math.sin(a) * r, base.y + Hh * (1.4 - 0.4 * ease), base.z + Math.cos(a) * r);
    const target = new THREE.Vector3(base.x, base.y + look, base.z), d = target.clone().sub(cam.position);
    yaw = Math.atan2(-d.x, -d.z); pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    if (st.time !== 'day') world.setLightDir(new THREE.Vector3(Math.sin(a + 0.7), st.time === 'night' ? 0.55 : 0.12, Math.cos(a + 0.7)).normalize());
    if (st.path && !(stageActs && stageActs.on)) { // walk a slow circle through the grass, facing the way it moves (model forward is -Z)
      st.path.w = (st.path.w || 0) + (1 / 60) * st.path.speed / st.path.r; const w = st.path.w, px = SPOT[0] + Math.cos(w) * st.path.r, pz = SPOT[1] + Math.sin(w) * st.path.r;
      m.position.set(px, AV.heightAt(px, pz), pz); m.rotation.y = Math.atan2(Math.sin(w), -Math.cos(w));
    }
    if (sel === 'dragonfly') m.position.y = AV.heightAt(SPOT[0], SPOT[1]) + st.lift + Math.sin(k * 1.3) * 0.012;
    if (m.userData.idleUpdate) m.userData.idleUpdate(t, 1 / 60);
  }
  // stage animals switch between their main clip and an occasional second one (the cat stops to look around)
  function stageClips(dt) {
    const s = stageActs; if (!s || !s.alt) return; s.next -= dt; if (s.next > 0) return;
    const [, onFor, offFor] = STAGE[sel].alt; s.on = !s.on; s.next = s.on ? onFor : offFor;
    const [from, to] = s.on ? [s.main, s.alt] : [s.alt, s.main]; to.reset().play(); from.crossFadeTo(to, 0.4, false);
  }
  function selectCreature(id, instant) {
    if (stageBusy) return; sel = id; AV.audio.click();
    const go = () => { placeStage(id); stageT0 = performance.now() / 1000; renderStageInfo(); $('stageFade').classList.remove('on'); stageBusy = false; };
    if (instant) return go();
    stageBusy = true; $('stageFade').classList.add('on'); setTimeout(go, 260);
  }
  let selLv = {};
  function renderStageInfo() {
    const cr = C[sel], id = TRIAL_OF[sel], tr = TRIALS[id];
    if (selLv[sel] === undefined) { let l = 0; while (l < 2 && lvRec(id, l).stars) l++; selLv[sel] = l; }
    const lv = selLv[sel], rec = lvRec(id, lv), stars = (save.levels[id] || []).reduce((a, l) => a + ((l && l.stars) || 0), 0);
    $('stageTabs').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === sel));
    $('stageInfo').innerHTML = `
      <div class="kicker">${STAGE[sel].label}</div>
      <h2>${cr.name}</h2><div class="latin"><i>${cr.latin}</i>${cr.common && cr.common !== cr.name ? ` · ${cr.common}` : ''}</div>
      <p class="blurb">${cr.blurb}</p>
      <div class="sw"><div class="s"><span>Sees best</span>${cr.strength}</div><div class="w"><span>Struggles with</span>${cr.limit}</div></div>
      <div class="trialHead"><b>${tr.name}</b><span class="stars small">${stars}/9 ★</span></div>
      <div class="levels">${tr.levels.map((L, i) => { const r = lvRec(id, i), open = unlocked(id, i);
        return `<button class="lvl ${i === lv ? 'on' : ''}" data-l="${i}" ${open ? '' : 'disabled'} aria-label="Level ${i + 1}: ${L.name}${open ? '' : ' (locked)'}"><span class="n">${open ? i + 1 : '🔒'}</span><span class="nm">${L.name}</span><span class="st">${[0, 1, 2].map((k) => `<i class="${(r.stars || 0) > k ? 'on' : ''}">★</i>`).join('')}</span></button>`; }).join('')}</div>
      <p class="lvGoal">${tr.levels[lv].goal}${rec.best ? ` · <span class="best">Best ${rec.best.toLocaleString()}</span>` : ''}</p>
      <div class="acts"><button class="btn primary" id="stageGo">${rec.stars ? 'Play again' : 'Start'} · Level ${lv + 1}</button></div>
      <figure class="vp"><div><img src="${previews[sel] || ''}" alt="Split view: human eyes left, ${cr.name} right"><span>You</span><span>${cr.name}</span></div><figcaption>Vision preview · same spot, same moment</figcaption></figure>
      <details class="sci"><summary>The science</summary><ul>${cr.facts.map(([l, t, ref]) => `<li><span class="ev ev${l}">${l}</span><div>${t}${ref ? `<small>${ref}</small>` : ''}</div></li>`).join('')}</ul></details>
      <div class="mcredit">3D model: ${AV.creditLine(sel)}</div>`;
    $('stageInfo').querySelectorAll('.lvl').forEach((b) => (b.onclick = () => { AV.audio.click(); selLv[sel] = +b.dataset.l; renderStageInfo(); }));
    $('stageGo').onclick = () => { AV.audio.click(); startTrial(id, lv); };
  }
  function leaveStage() {
    if (stageObj) world.scene.remove(stageObj); if (stageFlower) world.scene.remove(stageFlower); stageObj = stageFlower = mixer = null;
    world.setTime('day'); vision.setExposure(0.85); cam.near = 0.03; cam.far = 30000; cam.clearViewOffset(); resize();
  }
  const thumbs = {};
  function openSelect(id) {
    state = 'select'; setEye('human'); showScreen('select');
    $('stageTabs').innerHTML = AV.ORDER.map((k) => `<button data-id="${k}"><img src="${thumbs[k] || ''}" alt=""><span>${C[k].name}</span><em>${(save.levels[TRIAL_OF[k]] || []).reduce((a, l) => a + ((l && l.stars) || 0), 0)}★</em></button>`).join('');
    $('stageTabs').querySelectorAll('button').forEach((b) => (b.onclick = () => b.dataset.id !== sel && selectCreature(b.dataset.id)));
    selectCreature(id || sel, true);
  }
  // portrait thumbnail of one animal, rendered from the stage itself (done inside a frame, before the normal render)
  const thumbQueue = [];
  function makeThumb(id) {
    const keepSel = sel, keepObj = stageObj; sel = id; placeStage(id); stageT0 = performance.now() / 1000 - 3; stageCamera(performance.now() / 1000); renderFrame(0);
    const out = document.createElement('canvas'), x = out.getContext('2d'); out.width = out.height = 240;
    const s = Math.min(canvas.width, canvas.height); x.drawImage(canvas, (canvas.width - s) / 2, (canvas.height - s) / 2, s, s, 0, 0, 240, 240);
    thumbs[id] = out.toDataURL('image/jpeg', 0.8);
    if (stageObj) world.scene.remove(stageObj); if (stageFlower) { world.scene.remove(stageFlower); stageFlower = null; }
    sel = keepSel; stageObj = keepObj;
    if (state === 'select') { placeStage(sel); const img = $('stageTabs').querySelector(`[data-id="${id}"] img`); if (img) img.src = thumbs[id]; }
    else { leaveStage(); }
  }
  // the six stage animals stream in after the menu is up; each gets its thumbnail as it arrives
  function loadAnimalsInBackground() {
    for (const id of AV.ORDER) AV.loadAnimal(id).then((m) => { animals[id] = m; thumbQueue.push(id); }); // withdrawn ones resolve to null and get a landscape thumbnail
  }

  let lb = null, lastResult = null;
  function showResults(r) {
    state = 'results'; showScreen('results'); lastResult = { r, id: T.id, lv: T.lv, daily: T.daily, seed: T.seed, run: !!T.run };
    const tr = T.tr, cr = C[tr.creature];
    $('resTitle').textContent = tr.endless ? (r.newBest ? 'New best!' : 'Run over') : T.run ? (r.ok ? `Round ${r.round} cleared` : 'Run over') : r.ok ? (T.daily ? 'Daily complete' : 'Level complete') : 'Not this time';
    $('resSub').innerHTML = `${icon(cr.id)} ${tr.name} · ${tr.endless ? `best ${(lvRec(T.id, 0).best || 0).toLocaleString()}` : T.run ? `Safari Run · ${r.ok ? `next: round ${r.round + 1}, faster` : `reached round ${r.round}`}` : T.daily ? `Daily ${T.seed}` : `Level ${T.lv + 1}: ${T.L.name}`}`;
    $('results').classList.toggle('fail', !r.ok && !tr.endless);
    $('resStars').innerHTML = [0, 1, 2].map((i) => `<i class="${r.stars > i ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.22}s">★</i>`).join('');
    for (let i = 0; i < r.stars; i++) setTimeout(() => AV.audio.star(i), 250 + i * 220);
    const comboRow = ['Combo bonus', r.combo ? `+${r.combo.toLocaleString()} <small>best ×${Math.min(5, r.bestCombo)}</small>` : '0'];
    const rows = T.run ? [['Run total', `${r.total.toLocaleString()}${r.newBest ? ' <em>new best</em>' : ''}`], ['Round score', r.score.toLocaleString()], comboRow, ['Best run', (save.runBest || 0).toLocaleString()]]
      : [['Score', `${r.score.toLocaleString()}${r.newBest ? ' <em>new best</em>' : ''}`], comboRow, ...r.stats];
    $('resStats').innerHTML = rows.slice(0, 4).map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    const [l, t, ref] = r.fact || tr.fact;
    $('resFact').innerHTML = `<span class="ev ev${l}">${l}</span><div><b>${r.fact ? 'New field note' : 'Why it worked'}</b><p>${t}</p>${ref ? `<small>${ref}</small>` : ''}</div>`;
    const chips = [...(r.streak ? [`🔥 ${r.streak}-day streak`] : []), ...r.ach.map((a) => `🏅 ${a}`)];
    $('resAch').innerHTML = chips.map((a) => `<span>${a}</span>`).join(''); $('resAch').hidden = !chips.length;
    // next: the following level of this trial, else level 1 of the next creature
    const nextLv = !T.daily && r.ok && T.lv < 2 ? [T.id, T.lv + 1] : [TIDS[(TIDS.indexOf(T.id) + 1) % TIDS.length], 0];
    $('resNext').innerHTML = tr.endless ? 'Run again' : T.run ? (r.ok ? `Round ${r.round + 1}` : 'New run') : T.daily ? 'Creatures' : nextLv[0] === T.id ? `Level ${nextLv[1] + 1}` : `Next: ${TRIALS[nextLv[0]].name}`;
    $('resNext').onclick = () => { AV.audio.click(); if (T && T.tr.endless) startTrial(T.id, 0); else if (T && T.run) { if (r.ok) { RUN.k++; startRound(); } else newRun(); } else if (T && T.daily) { clearTrial(); openSelect(); } else startTrial(...nextLv); };
    $('resRetry').hidden = !!T.run || !!tr.endless; $('resMenu').textContent = tr.roam ? 'Animals' : 'Creatures'; // a run round can't be replayed
    $('resRetry').onclick = () => { AV.audio.click(); const d = T.daily, sd = T.seed; startTrial(T.id, T.lv, d ? { daily: true, seed: sd } : {}); };
    $('resShare').onclick = () => shareResult();
    // daily leaderboard: only on rank-game.com (leaderboard.js would otherwise call out to Firestore)
    const box = $('lb'); box.hidden = true;
    // boards: one per daily seed, and one per animal's endless roam (animal-vision_horse etc.)
    const board = T.daily && r.ok ? `animal-vision_d${T.seed}` : tr.roam ? `animal-vision_${cr.id}` : null;
    if (board && window.rgAuth && window.rgAuth.onSite) loadLeaderboard().then(() => { box.hidden = false; lb = window.leaderboard(box, board, (s) => `${s.toLocaleString()} pts`); lb.show(r.score); }).catch(() => {});
    if (window.adBanner && !$('ad').childElementCount) window.adBanner($('ad'));
  }
  function loadLeaderboard() {
    return window.leaderboard ? Promise.resolve() : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = '../leaderboard.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
  }
  // share card: the last frame with the result drawn over it (shared as an image where the device can, else as text)
  const SITE = 'https://rank-game.com/games/animal-vision';
  function shareCard() {
    const { r, id, lv, daily, seed } = lastResult, tr = TRIALS[id], cr = C[tr.creature];
    const out = document.createElement('canvas'); out.width = 1200; out.height = 630; const x = out.getContext('2d');
    const sc = Math.max(1200 / canvas.width, 630 / canvas.height); x.drawImage(canvas, (1200 - canvas.width * sc) / 2, (630 - canvas.height * sc) / 2, canvas.width * sc, canvas.height * sc);
    const gr = x.createLinearGradient(0, 0, 0, 630); gr.addColorStop(0, 'rgba(8,10,12,.2)'); gr.addColorStop(1, 'rgba(8,10,12,.88)'); x.fillStyle = gr; x.fillRect(0, 0, 1200, 630);
    x.fillStyle = '#f2b84b'; x.font = '600 26px Inter, system-ui'; x.fillText('ANIMAL VISION', 60, 80);
    x.fillStyle = '#fff'; x.font = '600 64px Fraunces, Georgia, serif'; x.fillText(`${tr.name}`, 60, 430);
    x.font = '400 30px Inter, system-ui'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(lastResult.run ? `Safari Run · round ${r.round} · ${r.total.toLocaleString()} pts` : `${cr.name} eyes · ${daily ? `Daily ${seed}` : `Level ${lv + 1}`} · ${r.score.toLocaleString()} pts`, 60, 485);
    x.font = '50px system-ui'; x.fillStyle = '#f2b84b'; x.fillText('★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), 60, 565);
    x.font = '400 24px Inter, system-ui'; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText('rank-game.com/games/animal-vision', 760, 565);
    return out;
  }
  async function shareResult() {
    if (!lastResult) return; const { r, id, lv, daily, seed } = lastResult, tr = TRIALS[id], cr = C[tr.creature];
    const text = lastResult.run ? `👁 Animal Vision Safari Run: round ${r.round}, ${r.total.toLocaleString()} pts. Can you see like an animal?`
      : `👁 Animal Vision · ${tr.name} (${cr.name} eyes) ${daily ? `Daily ${seed}` : `level ${lv + 1}`}: ${'⭐'.repeat(r.stars)} ${r.score.toLocaleString()} pts${r.streak > 1 ? ` · 🔥${r.streak}` : ''}\n${totalStars()}/54 stars. Can you see like an animal?`;
    try {
      const blob = await new Promise((res) => shareCard().toBlob(res, 'image/jpeg', 0.88)), file = blob && new File([blob], 'animal-vision.jpg', { type: 'image/jpeg' });
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Animal Vision', text: `${text} ${SITE}` });
      else if (navigator.share) await navigator.share({ title: 'Animal Vision', text, url: SITE });
      else { await navigator.clipboard.writeText(`${text} ${SITE}`); toast('Copied'); }
    } catch {}
  }

  // ---------- menu wiring ----------
  let onModalClose = null;
  function modal(title, html, onClose) { $('modalTitle').textContent = title; $('modalBody').innerHTML = html; $('modal').classList.add('show'); onModalClose = onClose || null; }
  function closeModal() { $('modal').classList.remove('show'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); /* so Space/Enter don't re-press a hidden button */ const f = onModalClose; onModalClose = null; f && f(); }
  $('modalClose').onclick = closeModal;
  $('modal').onclick = (e) => { if (e.target.id === 'modal') closeModal(); };
  // Play: pick an animal and roam (endless survival); the classic trials live under Creatures
  function openRoam() {
    modal('Choose your animal', `<p class="note">Find food, don't get caught. Swap eyes to stay alive.</p><div class="roamPick">${AV.ORDER.map((cid) => { const id = AV.ROAM_OF[cid], tr = TRIALS[id], b = lvRec(id, 0).best;
      return `<button class="btn" data-r="${id}">${icon(cid)}<span><b>${tr.name}</b><small>${C[cid].name} · ${b ? `best ${b.toLocaleString()}` : tr.levels[0].goal}</small></span></button>`; }).join('')}</div>`);
    $('modalBody').querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { closeModal(); startTrial(b.dataset.r, 0); }));
  }
  $('btnPlay').onclick = () => { AV.audio.init(); AV.audio.click(); openRoam(); };
  $('btnCreatures').onclick = () => { AV.audio.init(); AV.audio.click(); openSelect(); };
  $('btnLab').onclick = () => { AV.audio.init(); AV.audio.click(); clearTrial(); state = 'lab'; showScreen('hud'); cam.position.set(0, 1.4, 4); yaw = 0; pitch = -0.1;
    $('hudName').innerHTML = `${icon('human')}<span><b>Vision Lab</b><i>Free look · swap eyes</i></span>`; $('hudGoal').textContent = 'Swap eyes and compare. Hold Human to peek.'; $('hudTime').textContent = ''; $('hudProg').textContent = ''; setEye('human'); renderEyeBar(); setTip('Drag to look · ▲ to move · Space or the buttons to swap eyes', 5000); };
  $('btnCredits').onclick = () => { AV.audio.click(); const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const groups = [...new Set(AV.ASSETS.map((a) => a.group))];
    modal('Credits', `<p class="note">Everything here is free to use. CC BY assets are credited below as their licences ask. Spent on assets and services: $0.</p>` +
      groups.map((g) => `<h3 class="cg">${g}</h3><ul class="credits">${AV.ASSETS.filter((a) => a.group === g).map((a) => `<li><a href="${a.url}" target="_blank" rel="noopener">${esc(a.name)}</a> by ${esc(a.creator)} · <a href="${a.lic[1]}" target="_blank" rel="noopener">${a.lic[0]}</a>${a.note ? `<small>${esc(a.note)}</small>` : ''}</li>`).join('')}</ul>`).join('') +
      `<h3 class="cg">Made for this game</h3><p>${AV.ORIGINAL}</p><p class="note">Vision science sources are listed in the Science panel and in docs/research.md.</p>`); };
  // daily challenge: the date picks the trial and seeds the layout, so everyone gets the same level that day
  $('btnDaily').onclick = () => { AV.audio.init(); AV.audio.click(); const day = today(), d = dailyOf(day), tr = TRIALS[d.id], rec = save.daily[day];
    modal('Daily challenge', `<p class="goalLine"><b>${tr.name}</b> · ${C[tr.creature].name} eyes · ${tr.levels[d.lv].name}</p><p>Same layout for everyone today (${day}). ${rec ? `Your best: <b>${rec.best.toLocaleString()}</b> in ${rec.plays} ${rec.plays === 1 ? 'try' : 'tries'}.` : 'Not played yet.'}</p>
      ${streakNow() ? `<p>🔥 <b>${streakNow()}-day streak</b>. ${save.streak.last === day ? 'Done for today.' : 'Finish today to keep it.'}</p>` : '<p>Finish it on consecutive days to build a streak.</p>'}
      <p class="note">${window.rgAuth && window.rgAuth.onSite ? 'Signed-in players with a nickname go on the daily leaderboard.' : 'The daily leaderboard appears when you play on rank-game.com.'}</p>
      <div class="actions"><button class="btn primary" id="dailyGo">Play today's challenge</button></div>`);
    $('dailyGo').onclick = () => { closeModal(); startTrial(d.id, d.lv, { daily: true, seed: d.seed }); }; };
  $('btnJournal').onclick = () => { AV.audio.click(); openJournal(); };
  $('btnRun').onclick = () => { AV.audio.init(); AV.audio.click();
    modal('Safari Run', `<p class="goalLine"><b>All six creatures, back to back, until you fail one.</b></p><p>Levels get harder every four rounds and after that the clock gets shorter. Your combo carries from round to round, so keep the streak going.</p>
      <p class="note">Best run: <b>${(save.runBest || 0).toLocaleString()}</b>${save.runRound ? ` · furthest: round ${save.runRound + 1}` : ''}</p><div class="actions"><button class="btn primary" id="runGo">Start a run</button></div>`);
    $('runGo').onclick = () => { closeModal(); newRun(); }; };
  $('btnHow').onclick = () => { AV.audio.click(); modal('How to play', `<ol class="how">
    <li><b>Pick a creature.</b> Each trial is built around how that animal really sees.</li>
    <li><b>Swap eyes.</b> Press Space (or the buttons at the bottom) to switch between human and animal vision. Hold <kbd>H</kbd> or the Human button to peek.</li>
    <li><b>Look and act.</b> Drag to look around. Tap or click targets. In flight trials, hold ▲ or W to fly where you look.</li>
    <li><b>Chain your finds.</b> Every correct find in a row raises your combo, up to ×5. A mistake resets it. Safari Run keeps going until you fail a round.</li>
    <li><b>Read the labels.</b> <span class="ev evA">A</span> measured in this species · <span class="ev evB">B</span> screen approximation · <span class="ev evC">C</span> game rule. No screen can show what an animal experiences; the colours are a translation.</li></ol>`); };
  $('btnSettings').onclick = $('pauseSettings').onclick = () => { AV.audio.click(); modal('Settings', `
    <label class="row">Volume <input id="sVol" type="range" min="0" max="1" step="0.05" value="${save.settings.vol}"></label>
    <label class="row">Mute <input id="sMute" type="checkbox" ${save.settings.muted ? 'checked' : ''}></label>
    <label class="row">Graphics <select id="sQual">${['low', 'med', 'high'].map((q) => `<option value="${q}" ${q === qName ? 'selected' : ''}>${{ low: 'Low', med: 'Medium', high: 'High' }[q]}</option>`).join('')}</select></label>
    <p class="note">Changing graphics reloads the game. Current: ${Math.round(fps)} fps.</p>`);
    $('sVol').oninput = (e) => { save.settings.vol = +e.target.value; AV.audio.setVolume(save.settings.vol); persist(); };
    $('sMute').onchange = (e) => { save.settings.muted = e.target.checked; AV.audio.setMuted(save.settings.muted); persist(); };
    $('sQual').onchange = (e) => { save.settings.quality = e.target.value; persist(); location.reload(); };
  };
  $('selBack').onclick = () => { AV.audio.click(); leaveStage(); backToMenu(); };
  $('btnPause').onclick = () => { AV.audio.click(); state === 'lab' ? backToMenu() : pause(); };
  $('pauseResume').onclick = () => { AV.audio.click(); resume(); };
  $('pauseRestart').onclick = () => { AV.audio.click(); if (T.run) newRun(); else startTrial(T.id, T.lv, T.daily ? { daily: true, seed: T.seed } : {}); };
  $('pauseQuit').onclick = $('resMenu').onclick = () => { AV.audio.click(); const roam = T && T.tr.roam; clearTrial(); if (roam) { backToMenu(); openRoam(); } else openSelect(); };
  AV.audio.setVolume(save.settings.vol); AV.audio.setMuted(save.settings.muted);

  // ---------- ?debug overlay: frame rate, quality, resolution, WebGL limits, memory ----------
  const debug = /[?&]debug\b/.test(location.search); let dbgInfo = null;
  function drawDebug() {
    if (!dbgInfo) { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      dbgInfo = { gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), webgl: renderer.capabilities.isWebGL2 ? 'WebGL 2' : 'WebGL 1', tex: gl.getParameter(gl.MAX_TEXTURE_SIZE), float: !!(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float')) }; }
    const i = renderer.info, mem = performance.memory, lines = [
      `${Math.round(fps)} fps · ${qName.toUpperCase()} · eye ${eye}`, `canvas ${canvas.width}×${canvas.height} · px ratio ${pr.toFixed(2)} (scale ${prScale.toFixed(2)})`,
      `${i.render.calls} draws · ${(i.render.triangles / 1000).toFixed(0)}k tris · ${i.memory.geometries} geo · ${i.memory.textures} tex`,
      `${dbgInfo.webgl} · max tex ${dbgInfo.tex} · half-float RT ${dbgInfo.float ? 'yes' : 'no'}`, String(dbgInfo.gpu).slice(0, 60),
      mem ? `JS heap ${(mem.usedJSHeapSize / 1048576).toFixed(0)} / ${(mem.jsHeapSizeLimit / 1048576).toFixed(0)} MB` : 'JS heap: n/a in this browser'];
    g.save(); g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(8, H - 20 - lines.length * 15, 380, lines.length * 15 + 10); g.fillStyle = '#9fe8a8'; g.font = '11px ui-monospace, Menlo, monospace'; g.textAlign = 'left';
    lines.forEach((l, k) => g.fillText(l, 14, H - 12 - (lines.length - 1 - k) * 15)); g.restore();
  }
  renderer.info.autoReset = false;

  // ---------- loop ----------
  let last = performance.now(), fps = 60, fpsT = 0, fpsN = 0, slow = 0, menuT0 = 0;
  const MENU_EYES = ['human', 'bee', 'human', 'horse', 'human', 'dragonfly'];
  function renderFrame(t) {
    if (C[eye].proj !== 'pano') cam.rotation.set(pitch, yaw, 0); else cam.rotation.set(0, yaw, 0);
    world.update(t, cam);
    vision.render(world.scene, cam, yaw, pitch);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    if (!world) return;
    if (thumbQueue.length && (state === 'menu' || state === 'select')) makeThumb(thumbQueue.shift()); // never during a trial
    if (pendingStage && animals[pendingStage] && state === 'select') { const id = pendingStage; pendingStage = null; if (id === sel) { placeStage(id); stageT0 = t; } }
    if (state === 'select') { stageCamera(t); if (mixer) mixer.update(dt); stageClips(dt); }
    else if (state === 'menu' || state === 'loading') { // slow cinematic drift; the menu shows the eye swap on its own
      const k = Math.max(0, t - menuT0), a = k * 0.035;
      cam.position.set(Math.sin(a) * 9, 0.85 + Math.sin(k * 0.2) * 0.15, -2 + Math.cos(a) * 9);
      yaw = a + Math.PI * 0.5 + 0.6 * Math.sin(k * 0.05); pitch = -0.08;
      if (state === 'menu') { const want = MENU_EYES[Math.floor(k / 5) % MENU_EYES.length]; if (want !== eye) { setEye(want); flash(); $('menuEye').innerHTML = want === 'human' ? `${icon('human')} Human eyes` : `${icon(want)} ${C[want].name} eyes <small>${C[want].latin}</small>`; } }
    } else if (state === 'play' || state === 'lab' || state === 'intro') {
      if (moveMode() === 'fly') {
        const fwd = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), spd = state === 'lab' ? 3 : 0.6;
        if (keys.KeyW || keys.ArrowUp) cam.position.addScaledVector(fwd, spd * dt);
        if (keys.KeyS || keys.ArrowDown) cam.position.addScaledVector(fwd, -spd * dt);
        const floor = AV.heightAt(cam.position.x, cam.position.z) + 0.08; cam.position.y = Math.max(floor, Math.min(floor + 6, cam.position.y));
      }
      if (keys.KeyA || keys.ArrowLeft) yaw += 1.6 * dt; if (keys.KeyD || keys.ArrowRight) yaw -= 1.6 * dt;
      if (state === 'play' && !AV.game.manual) updateTrial(dt);
    }
    renderer.info.reset(); renderFrame(t);
    drawHud();
    fpsT += dt; fpsN++;
    if (fpsT > 2) { fps = fpsN / fpsT; fpsT = fpsN = 0; AV.fps = fps;
      if (fps < 32 && prScale > 0.6) { if (++slow >= 2) { prScale -= 0.15; slow = 0; resize(); } } else slow = 0; }
  }

  // ---------- boot ----------
  async function boot() {
    resize(); showScreen('loading');
    const bar = $('loadBar');
    try {
      world = await AV.buildWorld(renderer, Q, (p) => (bar.style.width = `${Math.round(p * 100)}%`));
    } catch (err) { $('loadMsg').textContent = 'Could not start 3D: ' + err.message; throw err; }
    animals.wolf = await AV.loadAnimal('wolf');
    vision.onCube = (on) => world.lowDetail(on);
    setEye('human'); renderFrame(0);
    makePreviews();
    state = 'menu'; menuT0 = performance.now() / 1000; renderMenu(); showScreen('menu');
    requestAnimationFrame(frame);
    loadAnimalsInBackground();
  }
  // Acuity calibration probe: a sine grating at a known angular frequency straight ahead; returns its Michelson contrast
  // after the eye's vision pass, relative to the same grating with no blur (used by scripts/check-animal-vision.mjs).
  function gratingContrast(eyeId, cpd, L = AV.LIGHT.day) {
    const keep = { eye: base, pos: cam.position.clone(), yaw, pitch, L: vision.L };
    const c = document.createElement('canvas'); c.width = 2048; c.height = 8; const x = c.getContext('2d'), img = x.createImageData(2048, 8);
    const widthDeg = 20, cycles = cpd * widthDeg;
    for (let i = 0; i < 2048; i++) { const v = Math.round(255 * (0.5 + 0.5 * Math.sin(i / 2048 * cycles * 2 * Math.PI))); for (let j = 0; j < 8; j++) img.data.set([v, v, v, 255], (j * 2048 + i) * 4); }
    x.putImageData(img, 0, 0); const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const d = 2, w = 2 * d * Math.tan(widthDeg / 2 * D), plane = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.6), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
    const g = new THREE.Group(); g.add(plane); world.scene.add(g);
    cam.position.set(0, 50, 300); yaw = 0; pitch = 0; plane.position.set(0, 50, 300 - d);
    const measure = (id) => {
      setEye(id); vision.setLight(L); cam.rotation.set(0, 0, 0); renderFrame(0);
      const gl = renderer.getContext(), cw = canvas.width, ch = canvas.height, n = Math.round(cw * 0.1), px = new Uint8Array(n * 4);
      gl.readPixels(Math.round(cw / 2 - n / 2), Math.round(ch / 2), n, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let mn = 255, mx = 0; for (let i = 0; i < n; i++) { const v = px[i * 4 + 1]; mn = Math.min(mn, v); mx = Math.max(mx, v); }
      return (mx - mn) / Math.max(1, mx + mn);
    };
    const blurred = measure(eyeId), saveK = AV.BLUR_K; AV.BLUR_K = 0; const ref = measure(eyeId); AV.BLUR_K = saveK;
    world.scene.remove(g); tex.dispose(); plane.geometry.dispose();
    vision.setLight(keep.L); cam.position.copy(keep.pos); yaw = keep.yaw; pitch = keep.pitch; setEye(keep.eye);
    return { contrast: +(blurred / Math.max(1e-3, ref)).toFixed(3), screenCpd: +((canvas.width / C[eyeId].hfov) / 2).toFixed(2) };
  }
  // test/debug handle (scripts/check-animal-vision.mjs)
  AV.game = { openRoam, dayBefore, newRun, get RUN() { return RUN; }, startRound, openSelect, selectCreature, get sel() { return sel; }, startTrial, tap, setEye, proj, get T() { return T; }, get state() { return state; }, set state(v) { state = v; }, cam, set yaw(v) { yaw = v; }, get yaw() { return yaw; }, set pitch(v) { pitch = v; }, get pitch() { return pitch; },
    updateTrial, renderFrame, save, TRIALS, showScreen, gratingContrast, vision, closeModal, dailyOf, today, shareCard, unlocked, get lastResult() { return lastResult; }, manual: false, checkAchievements, get animals() { return animals; }, end, get W() { return W; }, get H() { return H; } };
  boot();
})();
