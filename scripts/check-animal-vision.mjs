// Headless check for Animal Vision: `node scripts/check-animal-vision.mjs` (needs playwright). Exits non-zero on failure.
// Boots the real game (low graphics), checks every eye renders differently, plays all 18 trial levels through their own
// rules (taps at the projected screen positions, simulation stepped by hand), and checks progression, daily, saving, sharing.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const TYPES = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.webp': 'image/webp', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, 'games', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'text/html' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 600 } }), errors = [];
page.on('pageerror', (e) => errors.push(e.stack || e.message)); const warnings = [];
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/SIMD|GPU stall|swiftshader|GL Driver|WebGL-/i.test(m.text()) && warnings.push(m.text()));
await page.addInitScript(() => { if (!sessionStorage.avInit) { sessionStorage.avInit = 1; localStorage.setItem('animalvision-save', JSON.stringify({ settings: { quality: 'low', muted: true } })); } });
await page.goto(`http://localhost:${server.address().port}/animal-vision/`);
await page.waitForFunction(() => window.AV?.game?.state === 'menu', null, { timeout: 90000 });
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const wait = (ms) => page.waitForTimeout(ms);

// 1. all seven animal models load; the select stage shows each one with a thumbnail and its info
await page.waitForFunction(() => ['dragonfly', 'bee', 'horse', 'cat', 'eagle', 'owl', 'wolf'].every((k) => AV.game.animals[k]), null, { timeout: 120000 });
ok(true, 'all 7 animal models load, including the original cat');
const cat = await page.evaluate(() => { const c = AV.game.animals.cat; let shells = 0, eyes = 0, whiskers = 0; c.traverse((o) => { if (o.isSkinnedMesh && o.material.customProgramCacheKey?.() === 'cat-fur') shells++; if (o.material?.customProgramCacheKey?.() === 'cat-eye') eyes++; if (o.isLineSegments) whiskers++; }); return { clips: c.userData.clips.map((x) => x.name).sort().join(','), shells, eyes, whiskers }; });
ok(cat.clips === 'Idle,LookAround,Pounce,Stalk,Trot,Walk' && cat.shells >= 4 && cat.eyes >= 1 && cat.whiskers === 1, `cat: animations, fur shells, eyes, whiskers (${JSON.stringify(cat)})`);
const net = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name));
ok(!net.some((u) => /street_rat|quarantine|Bengal/i.test(u)), 'no request for the quarantined Bengal cat; the rat (mouse stand-in) waits for the night trials');
const outside = net.filter((u) => !u.startsWith(`http://localhost:${server.address().port}/`));
ok(outside.length === 0, `no third-party requests: fonts, three.js and decoder are self-hosted (${outside.length ? outside.join(' ') : 'none'})`);
ok(await page.evaluate(() => { const reg = AV.ASSETS; return reg.length > 15 && reg.every((a) => a.name && a.creator && a.url && a.lic && a.lic[0] && a.use) && reg.some((a) => a.key === 'cat' && /original/i.test(a.name)) && !reg.some((a) => /Bengal/.test(a.name)); }), 'asset register complete (creator, URL, licence, use); original cat listed; Bengal cat absent');
await page.click('#btnCredits'); await wait(200);
ok(await page.evaluate(() => document.querySelectorAll('#modalBody .credits li').length === AV.ASSETS.length && /\$0/.test(document.getElementById('modalBody').textContent)), 'Credits screen lists every registered asset');
await page.evaluate(() => document.getElementById('modalClose').click());
await page.click('#btnCreatures'); await wait(500);
const stage = [];
for (const id of ['dragonfly', 'bee', 'horse', 'cat', 'eagle', 'owl']) {
  await page.evaluate((id) => AV.game.selectCreature(id, true), id); await wait(150);
  stage.push(await page.evaluate((id) => { const m = AV.game.animals[id]; return m.parent != null && document.querySelector('#stageInfo h2').textContent.length > 2 && document.querySelector(`#stageTabs [data-id="${id}"]`).classList.contains('on'); }, id));
}
ok(stage.every(Boolean), `select stage places each animal and shows its info (${stage})`);
const walk = await page.evaluate(async () => { AV.game.selectCreature('cat', true); const m = AV.game.animals.cat, a = m.position.clone(); await new Promise((r) => setTimeout(r, 1500)); return { moved: m.position.distanceTo(a), }; });
ok(walk.moved > 0.03, `cat stalks along its path on the stage (moved ${walk.moved.toFixed(3)} m in 1.5 s)`);
ok(await page.evaluate(() => [...document.querySelectorAll('#stageTabs img')].every((i) => i.src.startsWith('data:image'))), 'every tab has a rendered thumbnail');
ok(await page.evaluate(() => document.querySelector('.vp img').src.startsWith('data:image')), 'vision preview present');
await page.evaluate(() => document.getElementById('selBack').click());

// 2. regression: the cat really deforms (its materials once had skinning off, so the clips played on a rigid mesh)
const deform = await page.evaluate(() => {
  const c = AV.game.animals.cat, mx = new THREE.AnimationMixer(c), walk = c.userData.clips.find((x) => x.name === 'Walk'), v = new THREE.Vector3();
  const meshes = []; c.traverse((o) => o.isSkinnedMesh && meshes.push(o));
  const snap = () => { c.updateMatrixWorld(true); return meshes.map((m) => { m.skeleton.update(); const n = m.geometry.attributes.position.count, out = []; for (let i = 0; i < n; i += 23) { m.boneTransform(i, v); out.push(v.clone()); } return out; }); };
  mx.clipAction(walk).play(); mx.update(0.01); const a = snap(); mx.update(0.45); const b = snap(); mx.stopAllAction();
  let max = 0; a.forEach((arr, k) => arr.forEach((p, i) => (max = Math.max(max, p.distanceTo(b[k][i])))));
  return { max, skinning: meshes.every((m) => (Array.isArray(m.material) ? m.material : [m.material]).every((x) => x.skinning)), n: meshes.length };
});
ok(deform.n >= 1 && deform.skinning && deform.max > 0.02, `cat mesh deforms under its Walk clip (max vertex move ${deform.max.toFixed(3)} m, skinning on all ${deform.n} meshes)`);

// 3. acuity calibration: a grating at the eye's limit is mostly blurred away, at half the limit it survives
const cal = await page.evaluate(() => { const G = AV.game, o = {}; for (const [e, cut] of [['owl', 3.5], ['bee', 0.5], ['dragonfly', 0.7]]) o[e] = [0.5, 1].map((f) => G.gratingContrast(e, cut * f).contrast); return o; });
ok(Object.values(cal).every(([h, c]) => h >= 0.25 && c <= 0.2), `grating contrast at half / full acuity limit ${JSON.stringify(cal)}`);
// dim light model (Kang 2009, Orlowski 2012, Reymond 1985): cat sees more than a person in starlight; owl keeps its detail; eagle loses it
const dl = await page.evaluate(() => { const C = AV.CREATURES, L = AV.LIGHT, d = (id, l) => AV.dimLight(C[id], L[l]);
  return { catStar: d('cat', 'star').vis, humStar: d('human', 'star').vis, owlMoon: d('owl', 'moon').cpdScale, humMoon: d('human', 'moon').cpdScale, eagleDusk: d('eagle', 'dusk').cpdScale, eagleMoon: d('eagle', 'moon').cpdScale, owlDark: d('owl', 'dark').vis, humDark: d('human', 'dark').vis }; });
ok(dl.catStar > dl.humStar && dl.owlMoon > dl.humMoon && dl.eagleDusk < 0.85 && dl.eagleMoon < dl.eagleDusk && dl.owlDark < 0.5 && dl.humDark < 0.05, `dim-light model ordering ${JSON.stringify(dl, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v))}`);

// 4. each eye renders a different image of the same spot
await page.evaluate(() => { AV.game.manual = true; return AV.game.startTrial('nectar', 0, { seed: 7 }); }); await page.evaluate(() => AV.game.closeModal());
const hashes = {};
for (const e of ['human', 'dragonfly', 'bee', 'horse', 'cat', 'eagle', 'owl']) {
  await page.evaluate((e) => AV.game.setEye(e), e); await wait(400);
  hashes[e] = crypto.createHash('md5').update(await page.screenshot()).digest('hex');
}
ok(new Set(Object.values(hashes)).size === 7, 'each of the 7 eyes renders a different image');

// 5. trial helpers (in the page): start a level, aim the head at a point, step the simulation, tap where a point projects
await page.evaluate(() => {
  const G = AV.game;
  window.TT = {
    async start(id, lv, opts) { G.manual = true; await G.startTrial(id, lv, opts); G.closeModal(); return G.T.ctx.S; },
    look(p, dp = 0) { const d = p.clone().sub(G.cam.position); G.yaw = Math.atan2(-d.x, -d.z); G.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)) + dp; },
    step(n = 1, dt = 0.05) { for (let i = 0; i < n && !G.T.done; i++) G.updateTrial(dt); },
    tap(p) { const s = G.proj(p); if (s) G.tap(s.x, s.y); return !!s; },
    rec(id, lv) { return (G.save.levels[id] || [])[lv] || {}; },
  };
  TT.solve = {
    midge(lv) { const S = G.T.ctx.S; let k = 0;
      while (!G.T.done && k++ < 300) { const m = S.bugs.find((b) => b.userData.kind === 'mosq' && !b.userData.gone);
        G.setEye('human'); TT.look(m.position); TT.tap(m.position);
        G.setEye('dragonfly'); TT.look(m.position, -0.3); TT.step(1); TT.look(m.position, -0.3);
        TT.tap(m.position.clone().addScaledVector(m.userData.v, 0.25)); } },
    nectar(lv) { const S = G.T.ctx.S; G.setEye('bee');
      for (const f of S.flowers.filter((f) => f.userData.kind === 'nectar')) { let k = 0; while (!f.userData.taken && !G.T.done && k++ < 200) { const h = S.head(f); TT.look(h); TT.tap(h); TT.step(10); } } },
    wolves(lv) { const S = G.T.ctx.S; G.setEye('horse'); let k = 0;
      while (!G.T.done && k++ < 3000) { TT.step(1); for (const o of S.list) { const u = o.userData.av; if (u.flee || u.kind !== 'wolf' || o.position.distanceTo(G.cam.position) > 30) continue; const p = o.position.clone().setY(o.position.y + 0.7); TT.look(p); TT.tap(p); } } },
    night(lv) { const S = G.T.ctx.S; G.setEye('cat'); let k = 0;
      while (!G.T.done && k++ < 6000) { const m = S.mice.filter((m) => !m.userData.gone).sort((a, b) => a.position.distanceTo(G.cam.position) - b.position.distanceTo(G.cam.position))[0]; if (!m) break;
        const p = m.position.clone().setY(m.position.y + 0.04); TT.look(p); TT.tap(p); TT.step(4); } },
    far(lv) { const S = G.T.ctx.S; G.setEye('eagle');
      for (const o of S.items.filter((o) => o.userData.kind === 'rabbit')) { const p = o.position.clone().setY(o.position.y + 0.12); TT.look(p); TT.tap(p); TT.step(2); } },
    owl(lv) { const S = G.T.ctx.S; G.setEye('owl'); let k = 0;
      while (!G.T.done && k++ < 400) { const m = S.mice.find((m) => !m.userData.gone); if (!m) break; const p = m.position.clone().setY(m.position.y + 0.04); TT.look(p); TT.tap(p); TT.step(4); } },
  };
});

// 6. eye swap is part of every trial's rules
const swap = {};
swap.midge = await page.evaluate(async () => { const G = AV.game, S = await TT.start('midge', 0, { seed: 11 }), m = S.bugs.find((b) => b.userData.kind === 'mosq');
  G.setEye('human'); TT.look(m.position); TT.tap(m.position); TT.look(m.position, -0.3); TT.step(5); const humanLock = S.locked;
  G.setEye('dragonfly'); TT.look(m.position, -0.3); TT.step(1); const dfLock = S.locked;
  const mid = S.bugs.find((b) => b.userData.kind === 'midge'); S.chosen = null; TT.look(mid.position, -0.3); TT.tap(mid.position); TT.step(1); TT.look(mid.position, -0.3); TT.tap(mid.position.clone().addScaledVector(mid.userData.v, 0.25));
  return { humanLock, dfLock, wrong: S.wrong }; });
ok(!swap.midge.humanLock && swap.midge.dfLock && swap.midge.wrong === 1, `midge: only dragonfly eyes lock on; a midge picked blind costs points ${JSON.stringify(swap.midge)}`);
swap.nectar = await page.evaluate(async () => { const G = AV.game, S = await TT.start('nectar', 0, { seed: 12 }); G.setEye('bee');
  const f = S.flowers.find((f) => f.userData.kind === 'nectar'); TT.look(S.head(f)); TT.tap(S.head(f)); const farFound = S.found, goal = !!S.goal;
  const d = S.flowers.find((f) => f.userData.kind !== 'nectar'); G.cam.position.copy(S.head(d)).add(new THREE.Vector3(0, 0.3, 0.3)); TT.look(S.head(d)); TT.tap(S.head(d));
  return { farFound, goal, wrong: S.wrong, pen: G.T.ctx.penaltyTime, guideCols: AV.U.uBee.value }; });
ok(swap.nectar.farFound === 0 && swap.nectar.goal && swap.nectar.wrong === 1 && swap.nectar.pen === 5, `nectar: far taps fly closer, a flower without a guide costs 5 s ${JSON.stringify(swap.nectar)}`);
swap.wolves = await page.evaluate(async () => { const G = AV.game, out = { horse: [], human: [] };
  for (const eye of ['horse', 'human']) for (let r = 0; r < 3; r++) { const S = await TT.start('wolves', 0, { seed: 100 + r }); G.setEye(eye); G.yaw = 0; G.pitch = 0;
    while (!G.T.done) { TT.step(1); for (const o of S.list) { if (o.userData.av.flee) continue; const p = o.position.clone().setY(o.position.y + 0.7); if (o.position.distanceTo(G.cam.position) < 30) TT.tap(p); } }
    out[eye].push(Math.max(0, S.lives)); }
  const S = await TT.start('wolves', 1, { seed: 5 }); let pony = null, k = 0; while (!pony && k++ < 2000) { TT.step(1); pony = S.list.find((o) => o.userData.av.kind === 'pony'); }
  TT.look(pony.position.clone().setY(pony.position.y + 0.7)); TT.tap(pony.position.clone().setY(pony.position.y + 0.7));
  const rigged = S.list.every((o) => o.__mix && o.__mix.clips.some((c) => c.name === 'Walk')); let skinned = 0; S.list[0].traverse((m) => m.isSkinnedMesh && skinned++);
  return { ...out, falseAlarms: S.falseAlarms, rigged, skinned }; });
const sum = (a) => a.reduce((n, x) => n + x, 0);
ok(sum(swap.wolves.horse) > sum(swap.wolves.human), `wolves, head held still: horse eyes keep more lives (horse ${swap.wolves.horse} vs human ${swap.wolves.human})`);
ok(swap.wolves.falseAlarms === 1 && swap.wolves.rigged && swap.wolves.skinned > 0, `wolves: tapping a pony is a false alarm; wolves and ponies are rigged and animated ${JSON.stringify(swap.wolves)}`);
const blind = await page.evaluate(async () => { const G = AV.game; await TT.start('wolves', 0, { seed: 1 }); G.setEye('horse'); G.yaw = 0;
  const at = (deg) => !!G.proj(new THREE.Vector3(Math.sin(deg * Math.PI / 180) * 20, 0.75, -Math.cos(deg * Math.PI / 180) * 20));
  return { front: at(0), side: at(150), behind: at(180), humanSide: (G.setEye('human'), at(90)) }; });
ok(blind.front && blind.side && !blind.behind && !blind.humanSide, `horse sees front and 150° to the side but not straight behind; human misses 90° (${JSON.stringify(blind)})`);
swap.night = await page.evaluate(async () => { const G = AV.game, S = await TT.start('night', 2, { seed: 9 }), l = S.leaves[0];
  G.cam.position.set(l.position.x, G.cam.position.y, l.position.z + 1.2); TT.look(l.position); TT.tap(l.position.clone().setY(l.position.y + 0.04));
  const u = (id) => { G.setEye(id); return { blur: G.vision.mat.uniforms.uBlur.value.y, gain: G.vision.mat.uniforms.uGain.value }; };
  const out = { wrong: S.wrong, cat: u('cat'), human: u('human'), mice: S.mice.length }; G.vision.setLight(AV.LIGHT.day); const C = AV.CREATURES, c = (id, l) => AV.dimLight(C[id], AV.LIGHT[l]).cpdScale * C[id].acu[1];
  out.cpd = { catStar: c('cat', 'star'), humStar: c('human', 'star'), catDay: c('cat', 'day'), humDay: c('human', 'day') }; return out; });
ok(swap.night.wrong === 1 && swap.night.cat.gain > swap.night.human.gain && swap.night.cpd.catStar <= swap.night.cpd.humStar + 1e-6 && swap.night.cpd.humDay > swap.night.cpd.catDay * 5 && swap.night.mice === 6, `night: leaves are decoys; in starlight the cat view is brighter while detail (c/°) is no better than a person's; in daylight people see far finer detail ${JSON.stringify(swap.night)}`);
swap.far = await page.evaluate(async () => { const G = AV.game, S = await TT.start('far', 0, { seed: 4 }), d = S.items.find((o) => o.userData.kind === 'decoy');
  TT.look(d.position); TT.tap(d.position.clone().setY(d.position.y + 0.12)); const b = (id) => (G.setEye(id), G.vision.mat.uniforms.uBlur.value.y);
  return { wrong: S.wrong, eagle: b('eagle'), human: b('human'), scale: G.vision.acuityScale, fov: +(2 * Math.atan(Math.tan(G.cam.fov * Math.PI / 360) * G.cam.aspect) * 180 / Math.PI).toFixed(1) }; });
ok(swap.far.wrong === 1 && swap.far.human > swap.far.eagle * 2 && swap.far.scale < 1 && Math.abs(swap.far.fov - 22) < 0.5, `eagle: same fixed 22° view for both eyes; human blur ≈ eagle × ${(swap.far.human / swap.far.eagle).toFixed(2)} (relative acuity) ${JSON.stringify(swap.far)}`);
swap.owl = await page.evaluate(async () => { const G = AV.game, S = await TT.start('owl', 2, { seed: 3 }); TT.step(80); G.setEye('owl'); const owl = G.vision.mat.uniforms.uGain.value; G.setEye('human');
  return { rings: S.rings.length, owl, human: G.vision.mat.uniforms.uGain.value }; });
ok(swap.owl.rings > 0 && swap.owl.owl > swap.owl.human, `owl: moving mice make hearing rings; at the darkest level the owl view is brighter than a person's ${JSON.stringify(swap.owl)}`);

// 7. all six trials × three levels can be completed, saving stars and unlocking the next level
const lockedBefore = await page.evaluate(() => [AV.game.unlocked('midge', 1), AV.game.unlocked('midge', 0)]);
ok(!lockedBefore[0] && lockedBefore[1], 'level 2 starts locked; level 1 is open');
const played = [];
for (const id of ['midge', 'nectar', 'wolves', 'night', 'far', 'owl']) for (const lv of [0, 1, 2]) {
  const r = await page.evaluate(async ([id, lv]) => { const G = AV.game; await TT.start(id, lv, { seed: 1000 + lv }); TT.solve[id](lv); return { done: G.T.done, t: +G.T.ctx.t.toFixed(1) }; }, [id, lv]);
  await page.waitForFunction(() => AV.game.state === 'results', null, { timeout: 8000 }).catch(() => {});
  const rec = await page.evaluate(([id, lv]) => ({ ...TT.rec(id, lv), stars: TT.rec(id, lv).stars, shown: document.querySelectorAll('#resStars i.on').length, next: lv < 2 ? AV.game.unlocked(id, lv + 1) : true, state: AV.game.state }), [id, lv]);
  played.push(`${id}${lv + 1}:${rec.stars || 0}★`);
  ok(r.done && rec.stars >= 1 && rec.shown === rec.stars && rec.next && rec.state === 'results', `${id} level ${lv + 1} completed in ${r.t} s: ${rec.stars}★, ${rec.best} pts, next level unlocked`);
}
console.log('     ' + played.join(' '));
ok(await page.evaluate(() => ['first', 'six', 'all'].every((k) => AV.game.save.ach[k])), 'achievements: first level, all six creatures, all 18 levels');
const combo = await page.evaluate(async () => { const G = AV.game, lr = G.lastResult.r; await TT.start('midge', 0, { seed: 7 }); const A = G.T.ctx.audio;
  A.good(); A.good(); A.good(); const up = [G.T.combo, G.T.bonus]; A.bad(); return { up, after: G.T.combo, last: [lr.combo, lr.bestCombo] }; });
ok(combo.up[0] === 3 && combo.up[1] === 600 && combo.after === 0 && combo.last[0] > 0, `combo: finds in a row raise the multiplier (+100, +200, +300), a mistake resets it; solved levels earn a bonus ${JSON.stringify(combo)}`);
// 7b. Safari Run: endless rounds, combo carries over, a failed round ends it
const run = await page.evaluate(async () => { const G = AV.game, $ = (id) => document.getElementById(id); await G.newRun(); G.closeModal(); const first = G.T.id; G.T.combo = 0;
  TT.solve[G.T.id](G.T.lv); await new Promise((r) => { const w = () => (G.state === 'results' ? r() : setTimeout(w, 50)); w(); });
  const r1 = { title: $('resTitle').textContent, retryHidden: $('resRetry').hidden, next: $('resNext').textContent, total: G.RUN.total, best: G.save.runBest, combo: G.RUN.combo };
  $('resNext').click(); await new Promise((r) => { const w = () => (G.T && !G.T.loading ? r() : setTimeout(w, 50)); w(); }); G.closeModal();
  const r2 = { k: G.RUN.k, id: G.T.id, differs: G.T.id !== first, combo: G.T.combo }; G.end(false); await new Promise((r) => { const w = () => (G.state === 'results' ? r() : setTimeout(w, 50)); w(); });
  const r3 = { title: $('resTitle').textContent, next: $('resNext').textContent };
  G.RUN.k = 12; await G.startRound(); G.closeModal(); const late = { lv: G.T.lv, time: G.T.L.time, base: G.T.tr.levels[2].time }; G.end(false);
  return { r1, r2, r3, late }; });
await page.waitForFunction(() => AV.game.state === 'results', null, { timeout: 8000 }).catch(() => {});
ok(run.r1.title === 'Round 1 cleared' && run.r1.retryHidden && run.r1.next === 'Round 2' && run.r1.total > 0 && run.r1.best >= run.r1.total && run.r1.combo > 0, `run: round 1 cleared, total banked as best, no retry ${JSON.stringify(run.r1)}`);
ok(run.r2.k === 1 && run.r2.differs && run.r2.combo === run.r1.combo, `run: round 2 is another creature and the combo carries over ${JSON.stringify(run.r2)}`);
ok(run.r3.title === 'Run over' && run.r3.next === 'New run', `run: a failed round ends the run ${JSON.stringify(run.r3)}`);
ok(run.late.lv === 2 && run.late.time < run.late.base * 0.7, `run: round 13 is level 3 on a shorter clock ${JSON.stringify(run.late)}`);
await page.evaluate(() => AV.game.closeModal());
// 7c. Wolf Run: you move, eat apples, wolves chase and bite; three bites end it and the best score is kept
const wr = await page.evaluate(async () => { const G = AV.game, S = await TT.start('survive', 0, { seed: 21 }), c = G.T.ctx, p = G.cam.position;
  G.yaw = 0; const z0 = p.z; c.keys.KeyW = true; TT.step(20); const moved = z0 - p.z; c.keys.ShiftLeft = true; const z1 = p.z; TT.step(20); const galloped = z1 - p.z, stam = S.stamina; c.keys.KeyW = c.keys.ShiftLeft = false;
  const a = S.food[0]; a.position.set(p.x, a.position.y, p.z - 0.5); TT.step(1); const eaten = S.eaten, appleMoved = !S.food.includes(a) && S.food.length === 5;
  TT.step(120); const wolves = S.list.length, w0 = S.list[0], facing = Math.sin(w0.rotation.y) * (p.x - w0.position.x) + Math.cos(w0.rotation.y) * (p.z - w0.position.z) > 0;
  let bites = 0; while (!G.T.done && bites++ < 10) { const w = S.list[0]; w.userData.av.flee = 0; S.inv = 0; w.position.set(p.x + 1, w.position.y, p.z); TT.step(1); }
  return { moved: +moved.toFixed(2), galloped: +galloped.toFixed(2), stamina: +stam.toFixed(2), eaten, appleMoved, wolves, facing, done: G.T.done, lives: S.lives, score: G.lastResult ? 0 : 1 }; });
await page.waitForFunction(() => AV.game.state === 'results', null, { timeout: 8000 }).catch(() => {});
// 7d. every animal has a roam: it moves, eats its food, and gets hurt by its danger (predator, web, tree or hunger)
const roams = await page.evaluate(async () => { const G = AV.game, out = {};
  for (const [cid, id] of Object.entries(AV.ROAM_OF)) {
    const S = await TT.start(id, 0, { seed: 31 }), c = G.T.ctx, p = G.cam.position, tr = G.T.tr; G.yaw = 0.3; G.pitch = 0;
    const p0 = p.clone(); c.keys.KeyW = true; TT.step(10); c.keys.KeyW = false; const moved = +p.distanceTo(p0).toFixed(2);
    const food = S.food.find((o) => !tr.foodOk || tr.foodOk(o)), head = food.userData.head ? (food.updateMatrixWorld(), food.localToWorld(food.userData.head.clone())) : food.position.clone();
    p.copy(head); food.userData.bolt = 0; TT.step(1); const ate = S.eaten;
    let danger = 'none';
    if (S.hazards.length) { const w = S.hazards[0]; w.updateMatrixWorld(); p.copy(w.position); S.inv = 0; TT.step(1); danger = S.lives < 3 ? 'web' : 'web missed'; }
    else if (tr.creature === 'eagle' || tr.creature === 'owl') { const ts = G.T.ctx.world.trees.filter((t) => Math.hypot(t.x, t.z) < (tr.creature === 'owl' ? 40 : 120)), t = ts[0]; out.trees = out.trees || {}; out.trees[cid] = ts.length; p.set(t.x + 0.3, AV.heightAt(t.x, t.z) + 1, t.z); S.inv = 0; TT.step(1); danger = S.lives < 3 ? 'tree' : 'tree missed'; }
    else { S.nextThreat = 0; TT.step(1); const w = S.list[0]; S.inv = 0; w.userData.av.flee = 0; w.position.copy(p); TT.step(1); danger = S.lives < 3 ? 'predator' : 'predator missed'; }
    let starved = null; if (G.T.ctx.S.energy !== undefined && tr.creature !== 'horse' && tr.creature !== 'cat') { S.lives = 3; S.energy = 0.001; TT.step(2); starved = G.T.done; }
    out[cid] = { moved, ate, danger, starved, eye: G.T.tr.creature }; G.end(false); await new Promise((r) => setTimeout(r, 50));
  } return out; });
console.log('     trees in range', JSON.stringify(roams.trees)); delete roams.trees;
for (const [cid, r] of Object.entries(roams)) ok(r.moved > 0.05 && r.ate === 1 && !/missed|none/.test(r.danger) && r.starved !== false, `roam ${cid}: moves, eats its food, gets hurt (${r.danger})${r.starved ? ', runs out of energy' : ''} ${JSON.stringify(r)}`);
await page.waitForFunction(() => AV.game.state === 'results', null, { timeout: 8000 }).catch(() => {});
const mech = await page.evaluate(async () => { const G = AV.game, S = await TT.start('survive', 0, { seed: 41 }), p = G.cam.position, eat = (o) => { o.position.set(p.x, o.position.y, p.z); TT.step(1); };
  S.eaten = 4; eat(S.food[0]); const lv = [S.level, S.pts];
  S.nextGolden = 0; TT.step(1); const g = S.food.find((o) => o.userData.gold > G.T.ctx.t); const before = S.pts; eat(g); const gold = [S.pts - before, S.golden];
  S.nextThreat = 0; TT.step(1); const w = S.list[0], u = w.userData.av; u.flee = 0; u.cd = 0; S.inv = 0; w.position.set(p.x + 4, 0, p.z); TT.step(1); const lunged = u.lunge > 0;
  u.near = true; u.flee = 0; w.position.set(p.x + 20, 0, p.z); TT.step(1); const close = S.closeCalls;
  const sub = G.T.tr.hud(G.T.ctx).sub; G.end(false); return { lv, gold, lunged, close, sub }; });
ok(mech.lv[0] === 2 && mech.lv[1] === 100 + 0 && mech.gold[0] === 500 && mech.gold[1] === 1 && mech.lunged && mech.close === 1 && /Lv 2/.test(mech.sub), `roam mechanics: 5 finds = level up, golden food +500, predators lunge when close, a close call scores ${JSON.stringify(mech)}`);
await page.waitForFunction(() => AV.game.state === 'results', null, { timeout: 8000 }).catch(() => {});
const pick = await page.evaluate(() => { AV.game.openRoam(); const n = document.querySelectorAll('.roamPick [data-r]').length; AV.game.closeModal(); return n; });
ok(pick === 6, `Play offers all six animals (${pick})`);
await page.evaluate(async () => { await TT.start('survive', 0, { seed: 22 }); });
await page.keyboard.down('w'); const held = await page.evaluate(() => !!AV.game.T.ctx.keys.KeyW); await page.keyboard.up('w');
const released = await page.evaluate(() => !AV.game.T.ctx.keys.KeyW && document.activeElement === document.body);
ok(held && released, `wolf run: a real W key press reaches the horse; no dialog button keeps focus (${held}, ${released})`);
await page.evaluate(() => AV.game.end(false));
await page.waitForFunction(() => AV.game.state === 'results', null, { timeout: 8000 }).catch(() => {});
const wr2 = await page.evaluate(() => ({ title: document.getElementById('resTitle').textContent, next: document.getElementById('resNext').textContent, best: TT.rec('survive', 0).best, eye: AV.game.T.tr.creature, menuLevels: document.getElementById('menuDone').textContent }));
ok(wr.moved > 3 && wr.galloped > wr.moved * 1.5 && wr.stamina < 1 && wr.eaten === 1 && wr.appleMoved && wr.wolves >= 1 && wr.facing && wr.done && wr.lives === 0, `wolf run: horse trots and gallops (stamina), eats an apple that respawns, wolves arrive facing the way they run, three bites end it ${JSON.stringify(wr)}`);
ok(/Run over|New best/.test(wr2.title) && wr2.next === 'Run again' && wr2.best > 0, `wolf run: results show the score and keep the best ${JSON.stringify(wr2)}`);
const card = await page.evaluate(() => { const c = AV.game.shareCard(); const d = c.getContext('2d').getImageData(600, 300, 1, 1).data; return { w: c.width, h: c.height, px: [...d] }; });
ok(card.w === 1200 && card.h === 630 && card.px[3] === 255, 'share card renders at 1200×630');

// 8. daily challenge: the date decides the trial and the layout
const daily = await page.evaluate(async () => { const G = AV.game, day = G.today(), d = G.dailyOf(day), fp = () => G.T.objs.slice(0, 12).map((o) => o.position.toArray().map((v) => v.toFixed(3)).join(',')).join(';');
  await TT.start(d.id, d.lv, { daily: true, seed: d.seed }); const a = fp(); await TT.start(d.id, d.lv, { daily: true, seed: d.seed }); const b = fp();
  const ids = new Set(); for (let k = 0; k < 30; k++) ids.add(G.dailyOf(20261101 + k).id);
  G.save.streak = { last: G.dayBefore(day), n: 2 }; TT.solve[d.id](d.lv); return { same: a === b && a.length > 0, again: G.dailyOf(day).id === d.id, variety: ids.size, done: G.T.done }; });
await page.waitForFunction(() => AV.game.state === 'results', null, { timeout: 8000 }).catch(() => {});
ok(daily.same && daily.again && daily.variety >= 4 && daily.done && (await page.evaluate(() => AV.game.save.daily[AV.game.today()]?.best > 0)), `daily: same layout for the same date, varies across days (${daily.variety} trials in 30 days), best saved`);
ok(await page.evaluate(() => AV.game.save.streak.n === 3 && AV.game.save.streak.last === AV.game.today() && !!AV.game.save.ach.streak && /3-day streak/.test(document.getElementById('resAch').textContent) && AV.game.dayBefore(20260301) === 20260228), 'daily streak: yesterday + today = 3 days, badge and chip shown');
ok(await page.evaluate(() => document.getElementById('lb').hidden), 'daily leaderboard stays hidden (and unloaded) off rank-game.com');

// 9. science panels: every creature has labelled facts with sources in the stage panel
await page.evaluate(() => { AV.game.manual = false; AV.game.openSelect('cat'); });
const sci = [];
for (const id of ['dragonfly', 'bee', 'horse', 'cat', 'eagle', 'owl']) { await page.evaluate((id) => AV.game.selectCreature(id, true), id); await wait(100);
  sci.push(await page.evaluate((id) => { const li = document.querySelectorAll('#stageInfo .sci li'); return li.length >= 3 && li.length === AV.CREATURES[id].facts.length && [...li].every((l) => /^[ABC]$/.test(l.querySelector('.ev').textContent)) && document.querySelectorAll('#stageInfo .lvl').length === 3; }, id)); }
ok(sci.every(Boolean), `science panel (A/B/C labelled facts) and 3 level buttons for every creature ${sci}`);

// 10. saved progress survives a reload; ?debug shows the overlay
await page.goto(`http://localhost:${server.address().port}/animal-vision/?debug`);
await page.waitForFunction(() => window.AV?.game?.state === 'menu', null, { timeout: 90000 }); await wait(600);
const after = await page.evaluate(() => ({ stars: document.getElementById('menuStars').textContent, done: document.getElementById('menuDone').textContent, dbg: (() => { const c = document.getElementById('hud'), d = c.getContext('2d').getImageData(20, c.height - 20, 1, 1).data; return d[3]; })() }));
ok(/^\d+ \/ 54$/.test(after.stars) && parseInt(after.stars) >= 18 && after.done === '18 / 18', `progress reloads from the save (${after.stars} stars, ${after.done} levels)`);
ok(after.dbg > 0, '?debug draws the performance overlay');
const outside2 = await page.evaluate((port) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => !u.startsWith(`http://localhost:${port}/`)), server.address().port);
ok(outside2.length === 0, 'still no third-party requests after a full session');

ok(errors.length === 0, `no page errors ${errors.join(' | ')}`);
ok(warnings.length === 0, `no console errors or warnings ${warnings.join(' | ')}`);
await browser.close(); server.close();
if (fails.length) { console.log(`\n${fails.length} failed`); process.exit(1); }
console.log('\nall good');
