// Animal Vision trials: six creature challenges, three levels each, all built on Eye Swap.
// Each trial: { creature, name, place, levels[3], fact, setup(ctx, lv), update(ctx, dt, t), tap(ctx, x, y), hud(ctx),
// draw(ctx, g), result(ctx) }. ctx is created by game.js (camera, world, vision, seeded rnd, helpers).
// Science labels: game rules are C; the vision effects themselves come from AV.CREATURES / AV.dimLight.
'use strict';
(() => {
  const AV = window.AV, V3 = THREE.Vector3, TAU = Math.PI * 2;
  const lin = (h) => new THREE.Color(h).convertSRGBToLinear();
  // deterministic RNG (mulberry32): the daily challenge uses the date as seed, so everyone gets the same layout
  AV.rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const starsFor = (ok, score, max) => (!ok ? 0 : score >= max * 0.8 ? 3 : score >= max * 0.55 ? 2 : 1);
  const mat = (hex, uv = 0.05, extra = {}) => AV.patchMaterial(new THREE.MeshStandardMaterial({ color: lin(hex), roughness: 0.85, ...extra }), { uv });
  const near = (ctx, list, x, y, r, at = (o) => o.position) => { let best = null, bd = r; for (const o of list) { if (o.visible === false || o.userData.gone) continue; const s = ctx.proj(at(o)); if (!s) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = o; } } return best; };
  const fmtS = (s) => `${Math.max(0, s).toFixed(0)} s`;
  const ground = (x, z) => AV.heightAt(x, z);

  // ===================================================================== DRAGONFLY · MIDGE HUNT
  // Identify the mosquitoes (long dangling legs: fine detail only human acuity resolves), then switch to dragonfly eyes:
  // the target neuron locks onto the chosen insect while it stays in the sharp sky-facing zone, and you strike at the
  // predicted intercept point. Eye Swap is required: humans can tell prey apart; only the dragonfly can lock and intercept.
  const bodyG = new THREE.SphereGeometry(0.03, 10, 8); bodyG.scale(0.9, 0.8, 1.7);
  const mosqG = new THREE.SphereGeometry(0.03, 10, 8); mosqG.scale(0.55, 0.55, 2.3);
  const bugM = mat(0x1d1812), wingM = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const legM = new THREE.LineBasicMaterial({ color: 0x15110c });
  function makeBug(kind) {
    const g = new THREE.Group(), body = new THREE.Mesh(kind === 'mosq' ? mosqG : bodyG, bugM); g.add(body);
    const wg = new THREE.PlaneGeometry(kind === 'mosq' ? 0.09 : 0.07, 0.022);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, wingM); w.position.set(0.045 * s, 0.012, 0); w.rotation.x = -Math.PI / 2; g.add(w); }
    if (kind === 'mosq') { // six long dangling legs: 1-px lines that blur away at low acuity
      const pts = []; for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, z = (i % 3 - 1) * 0.02; pts.push(new V3(0.006 * s, -0.005, z), new V3(0.05 * s, -0.09, z * 2.2)); }
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), legM));
    }
    g.userData.kind = kind; return g;
  }
  const midge = {
    creature: 'dragonfly', name: 'Midge Hunt', place: 'Meadow edge, mid-morning',
    levels: [
      { name: 'First flight', goal: 'Catch 3 mosquitoes', midges: 8, mosq: 3, catch: 3, speed: 0.7, time: 100, grace: 1.6, wind: 0, jink: 0 },
      { name: 'Busy swarm', goal: 'Catch 4 mosquitoes in a bigger swarm', midges: 16, mosq: 4, catch: 4, speed: 0.95, time: 100, grace: 1.2, wind: 1.2, jink: 0.2 },
      { name: 'Gusty evening', goal: 'Catch 5 dodging mosquitoes', midges: 26, mosq: 5, catch: 5, speed: 1.15, time: 110, grace: 0.85, wind: 1.8, jink: 0.6 },
    ],
    how: 'With human eyes, tap a mosquito (long legs, thin body) to choose it. Swap to dragonfly eyes: the lock holds while it stays in the sharp top zone. Tap the green ring to intercept.',
    fact: ['A', 'A single dragonfly neuron (CSTMD1) locks onto one moving target and ignores others, and dragonflies steer to where prey will be, not where it is.', 'Wiederman & O\'Carroll 2013; Mischiati et al. 2015'],
    setup(ctx, L) {
      const S = ctx.S; ctx.cam.position.set(0, 1.3, 1.5); ctx.setView(0, 0.72);
      S.bugs = []; const r = ctx.rnd;
      for (let i = 0; i < L.midges + L.mosq; i++) {
        const kind = i < L.mosq ? 'mosq' : 'midge', b = ctx.add(makeBug(kind));
        b.userData = { kind, ph: r() * 99, f: (0.5 + r() * 0.5) * L.speed, c: new V3((r() - 0.5) * 4, 4.3 + r() * 2.2, -1 - r() * 3.5), v: new V3(), jinkT: r() * 3 };
        S.bugs.push(b);
      }
      Object.assign(S, { chosen: null, locked: false, lost: 0, caught: 0, wrong: 0, strikes: 0, hits: 0, lockedTime: 0, chosenTime: 0 });
    },
    update(ctx, dt, t) {
      const S = ctx.S, L = ctx.L, gust = L.wind * Math.sin(t * 0.35) * Math.sin(t * 0.13);
      for (const b of S.bugs) {
        if (b.userData.gone) continue;
        const u = b.userData, k = t * u.f + u.ph, p0 = b.position.clone();
        if (L.jink && u.kind === 'mosq' && (u.jinkT -= dt) < 0) { u.ph += (ctx.rnd() - 0.5) * L.jink * 3; u.jinkT = 1 + ctx.rnd() * 2.5; }
        b.position.set(u.c.x + Math.sin(k * 1.7) * 1.8 + Math.sin(k * 4.3) * 0.45 + gust, u.c.y + Math.sin(k * 2.3) * 0.8 + Math.cos(k * 5.1) * 0.25, u.c.z + Math.cos(k * 1.3) * 1.4);
        u.v.copy(b.position).sub(p0).divideScalar(Math.max(dt, 1e-3));
        b.lookAt(b.position.clone().add(u.v)); b.children.forEach((w, i) => w.isMesh && i > 0 && (w.rotation.z = Math.sin(t * 90 + i * 3) * 0.6));
      }
      if (!S.chosen) return;
      S.chosenTime += dt;
      if (ctx.eye() === 'dragonfly') {
        const s = ctx.proj(S.chosen.position), inZone = s && s.y < ctx.H * 0.5;
        if (inZone) { if (!S.locked) { S.locked = true; ctx.toast('Locked', 500); ctx.audio.click(); } S.lost = 0; S.lockedTime += dt; }
        else if (S.locked) { S.lost += dt; if (S.lost > L.grace) { S.locked = false; ctx.toast('Lock lost · keep it in the sharp top zone'); } }
        else { S.lost += dt; if (S.lost > L.grace + 2.5) { S.chosen = null; ctx.toast('Lost it · choose again with human eyes'); } }
      } else S.locked = false;
    },
    tap(ctx, x, y) {
      const S = ctx.S, L = ctx.L;
      if (ctx.eye() === 'dragonfly') {
        if (S.chosen && S.locked) {
          const lead = ctx.proj(S.chosen.position.clone().addScaledVector(S.chosen.userData.v, 0.25)), now = ctx.proj(S.chosen.position);
          const hit = [lead, now].some((p) => p && Math.hypot(p.x - x, p.y - y) < (ctx.coarse ? 52 : 40));
          S.strikes++;
          if (!hit) { ctx.toast('Missed · aim at the ring'); ctx.audio.bad(); return; }
          const b = S.chosen; S.chosen = null; S.locked = false;
          if (b.userData.kind === 'mosq') { b.userData.gone = true; b.visible = false; S.caught++; S.hits++; ctx.audio.good(); ctx.toast(`Caught ${S.caught}/${L.catch}`); if (S.caught >= L.catch) ctx.end(true); }
          else { S.wrong++; ctx.audio.bad(); ctx.toast('A midge, not a mosquito · −150'); }
          return;
        }
        // without a choice the target neuron locks onto whatever small mover you pick: easy to pick the wrong one
        const b = near(ctx, S.bugs, x, y, ctx.coarse ? 60 : 46); if (!b) return;
        S.chosen = b; S.lost = 0; ctx.toast('Locked onto something · was it a mosquito?', 1300);
      } else {
        const b = near(ctx, S.bugs, x, y, ctx.coarse ? 44 : 30); if (!b) return;
        S.chosen = b; S.lost = 0; S.locked = false; ctx.audio.click();
        ctx.toast(b.userData.kind === 'mosq' ? 'Mosquito chosen · now swap to dragonfly eyes' : 'Chosen · look again: legs?', 1400);
      }
    },
    hud(ctx) { const S = ctx.S; return { main: fmtS(ctx.L.time - ctx.t), sub: `${S.caught}/${ctx.L.catch} caught` }; },
    draw(ctx, g) {
      const S = ctx.S; if (!S.chosen) return; const s = ctx.proj(S.chosen.position); if (!s) return;
      if (ctx.eye() === 'dragonfly' && S.locked) {
        g.strokeStyle = '#7fcf8c'; g.lineWidth = 1.6; const k = 14, l = 6;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(s.x + sx * k, s.y + sy * (k - l)); g.lineTo(s.x + sx * k, s.y + sy * k); g.lineTo(s.x + sx * (k - l), s.y + sy * k); g.stroke(); }
        const lead = ctx.proj(S.chosen.position.clone().addScaledVector(S.chosen.userData.v, 0.25));
        if (lead) { g.strokeStyle = 'rgba(127,207,140,.8)'; g.beginPath(); g.arc(lead.x, lead.y, 9, 0, TAU); g.stroke(); g.setLineDash([3, 4]); g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(lead.x, lead.y); g.stroke(); g.setLineDash([]); }
      } else { g.strokeStyle = 'rgba(255,216,138,.85)'; g.lineWidth = 1.4; g.beginPath(); g.arc(s.x, s.y, 16, 0, TAU); g.stroke(); }
    },
    result(ctx, ok) {
      const S = ctx.S, L = ctx.L, acc = S.strikes ? S.hits / S.strikes : 0, left = Math.max(0, L.time - ctx.t), track = S.chosenTime ? S.lockedTime / S.chosenTime : 0;
      const score = Math.max(0, Math.round(S.caught * 400 + left * 6 + acc * 300 + track * 300 - S.wrong * 150)), max = L.catch * 400 + L.time * 6 * 0.5 + 600;
      return { score, stars: starsFor(ok, score, max), stats: [['Caught', `${S.caught}/${L.catch}`], ['Interception accuracy', `${Math.round(acc * 100)}%`], ['Time locked', `${Math.round(track * 100)}%`], ['Wrong prey', S.wrong]] };
    },
  };

  // ===================================================================== HONEYBEE · NECTAR GUIDES
  // Flower patches across a garden. Human acuity spots the patches from afar; only bee eyes read the UV patterns.
  // Targets: flowers with a UV bullseye (nectar guide). Decoys: plain UV-bright, plain UV-dark and (level 3) inverted.
  const nectar = {
    creature: 'bee', name: 'Nectar Guides', place: 'Flower garden, sunlit', move: 'fly',
    levels: [
      { name: 'One patch', goal: 'Find 3 flowers with nectar guides', patches: 1, per: 9, targets: 3, species: ['yellow'], kinds: ['dull', 'bright'], time: 120, wrongCost: 5 },
      { name: 'Garden', goal: 'Find 5 nectar guides across three patches', patches: 3, per: 8, targets: 5, species: ['yellow', 'white'], kinds: ['dull', 'bright'], time: 150, wrongCost: 6 },
      { name: 'Tricky meadow', goal: 'Find 6 nectar guides; ignore the inverted pattern', patches: 4, per: 8, targets: 6, species: ['yellow', 'white'], kinds: ['dull', 'bright', 'inverted'], time: 180, wrongCost: 8 },
    ],
    how: 'Tap the ground or a flower to fly there. Bee eyes see little detail, so spot the flower patches with human eyes, then swap to bee eyes up close: the targets have a bullseye (UV-dark centre, UV-bright tips). Tap a target to land.',
    fact: ['A', 'Many flowers that look plain to us carry ultraviolet bullseyes and nectar guides that bees use to find the reward.', 'Bees, flowers and UV (2025 review); Giurfa et al. 1996'],
    setup(ctx, L) {
      const S = ctx.S, r = ctx.rnd; ctx.world.setWild(false);
      ctx.cam.position.set(0, 0.6, 0.9); ctx.setView(0, -0.38);
      S.flowers = []; S.found = 0; S.wrong = 0; S.landings = 0; S.goal = null;
      const centres = [[0, -1]]; for (let i = 1; i < L.patches; i++) { const a = (i / L.patches) * TAU + r(), d = 7 + r() * 5; centres.push([Math.sin(a) * d, -Math.cos(a) * d]); }
      const slots = []; centres.forEach(([cx, cz]) => { for (let k = 0; k < L.per; k++) slots.push([cx + (k % 3 - 1) * 0.55 + (r() - 0.5) * 0.2, cz - Math.floor(k / 3) * 0.55 + (r() - 0.5) * 0.2]); });
      const kinds = slots.map((_, i) => (i < L.targets ? 'nectar' : L.kinds[i % L.kinds.length])).sort(() => r() - 0.5);
      slots.forEach(([x, z], i) => { const f = AV.makeFlower(ctx.world, kinds[i], L.species[(r() * L.species.length) | 0]); if (!f) return; f.position.set(x, ground(x, z), z); f.rotation.y = r() * TAU; f.scale.setScalar(1.3); ctx.add(f); S.flowers.push(f); });
      S.head = (f) => { f.updateMatrixWorld(); return f.localToWorld(f.userData.head.clone()); };
    },
    update(ctx, dt) {
      const S = ctx.S; if (!S.goal) return;
      const p = ctx.cam.position, d = S.goal.clone().sub(p), dist = d.length();
      if (dist < 0.05) { S.goal = null; return; }
      p.addScaledVector(d.normalize(), Math.min(dist, 1.6 * dt));
      const fl = ground(p.x, p.z) + 0.12; if (p.y < fl) p.y = fl;
    },
    tap(ctx, x, y) {
      const S = ctx.S, L = ctx.L, f = near(ctx, S.flowers.filter((f) => !f.userData.taken), x, y, ctx.coarse ? 70 : 54, S.head);
      if (f) {
        const h = S.head(f);
        if (ctx.cam.position.distanceTo(h) > 0.8) { S.goal = h.clone().add(new V3(0, 0.32, 0.38)); ctx.toast('Flying closer', 600); return; }
        S.landings++;
        if (f.userData.kind === 'nectar') { f.userData.taken = true; S.found++; ctx.audio.good(); ctx.toast(`Nectar ${S.found}/${L.targets}`); f.userData.mesh.material = f.userData.mesh.material.clone(); f.userData.mesh.material.color.multiplyScalar(0.45); if (S.found >= L.targets) ctx.end(true); }
        else { S.wrong++; ctx.penalty(L.wrongCost); ctx.audio.bad(); ctx.toast(f.userData.kind === 'inverted' ? `Inverted pattern, not a guide · +${L.wrongCost} s` : `No guide here · +${L.wrongCost} s`); }
        return;
      }
      const hit = ctx.screenRay(x, y).intersectPlane(new THREE.Plane(new V3(0, 1, 0), -ground(ctx.cam.position.x, ctx.cam.position.z)), new V3());
      if (hit && hit.distanceTo(ctx.cam.position) < 30) S.goal = hit.add(new V3(0, 0.5, 0));
    },
    hud(ctx) { return { main: fmtS(ctx.L.time - ctx.t - ctx.penaltyTime), sub: `${ctx.S.found}/${ctx.L.targets} nectar` }; },
    result(ctx, ok) {
      const S = ctx.S, L = ctx.L, left = Math.max(0, L.time - ctx.t - ctx.penaltyTime), acc = S.landings ? S.found / S.landings : 0;
      const score = Math.max(0, Math.round(S.found * 300 + left * 8 + acc * 400 - S.wrong * 120)), max = L.targets * 300 + L.time * 8 * 0.45 + 400;
      return { score, stars: starsFor(ok, score, max), stats: [['Nectar found', `${S.found}/${L.targets}`], ['Landing accuracy', `${Math.round(acc * 100)}%`], ['Wrong landings', S.wrong], ['Time left', fmtS(left)]] };
    },
    cleanup(ctx) { ctx.world.setWild(true); },
  };

  // ===================================================================== HORSE · BLIND SPOT
  // Wolves (threat) and ponies (harmless) approach from all round. Horse eyes notice them across ~340°, but the
  // periphery is blurry: telling a wolf from a pony is easier in the sharp horizontal streak or with human eyes
  // (narrow but sharp). Straight behind is blind to both: hearing cues hint, turn your head.
  const wolves = {
    creature: 'horse', name: 'Blind Spot', place: 'Open pasture',
    levels: [
      { name: 'Watchful', goal: 'Spot 6 wolves before they reach you', wolves: 6, ponies: 0, rear: false, time: 50, speed: 2.6, dusk: false },
      { name: 'Herd and hunters', goal: 'Spot the wolves, not the ponies', wolves: 8, ponies: 3, rear: true, time: 65, speed: 2.9, dusk: false },
      { name: 'Dusk stalkers', goal: 'Wolves stalk at dusk; ponies wander', wolves: 10, ponies: 5, rear: true, time: 80, speed: 3.2, dusk: true },
    ],
    how: 'Tap a wolf to raise the alarm (it flees). Tapping a pony is a false alarm. Horse eyes show almost all the way round, but side vision is blurry: check with the sharp centre or human eyes. Nothing is visible straight behind; listen and turn.',
    fact: ['A', 'A horse sees about 350° around it, sharpest along a horizontal streak, with a blind area straight behind and under its nose.', 'Harman et al. 1999; Rørvang et al. 2020'],
    setup(ctx, L) {
      const S = ctx.S, r = ctx.rnd; ctx.cam.position.set(0, 1.65, 0); ctx.setView(0, 0);
      if (L.dusk) { ctx.setTime('dusk'); ctx.setLight(AV.LIGHT.dusk); ctx.setExposure(2.2); }
      S.queue = []; const n = L.wolves + L.ponies;
      for (let i = 0; i < n; i++) S.queue.push({ kind: i < L.ponies ? 'pony' : 'wolf', at: 1.5 + (i / n) * (L.time - 12) + r() * 3, a: L.rear || i % 3 ? r() * TAU : (r() - 0.5) * Math.PI * 1.4 });
      S.queue.sort((a, b) => a.at - b.at);
      Object.assign(S, { list: [], lives: 3, spotted: 0, falseAlarms: 0, bites: 0 });
    },
    spawn(ctx, q) {
      const S = ctx.S, L = ctx.L, o = q.kind === 'wolf' ? ctx.clone('wolf', 'Walk') : ctx.clone('horse', 'Walk', 0.6), rr = 36;
      if (!o) return; o.position.set(Math.sin(q.a) * rr, 0, -Math.cos(q.a) * rr);
      o.userData.av = { kind: q.kind, sp: (q.kind === 'wolf' ? L.speed : 1.4) * (0.85 + ctx.rnd() * 0.3), pause: 0, flee: false, stop: q.kind === 'pony' ? 10 + ctx.rnd() * 8 : 3 };
      ctx.add(o); S.list.push(o);
    },
    update(ctx, dt) {
      const S = ctx.S, L = ctx.L;
      while (S.queue.length && S.queue[0].at <= ctx.t) this.spawn(ctx, S.queue.shift());
      for (const o of S.list) {
        const u = o.userData.av; if (u.gone) continue;
        const tx = ctx.cam.position.x - o.position.x, tz = ctx.cam.position.z - o.position.z, d = Math.hypot(tx, tz), nx = tx / d, nz = tz / d;
        let moving = false;
        if (u.flee) { o.position.x -= nx * 8 * dt; o.position.z -= nz * 8 * dt; o.rotation.y = Math.atan2(-nx, -nz); moving = true; if (d > 45) { u.gone = true; o.visible = false; } }
        else if (u.pause > 0) u.pause -= dt;
        else if (d > u.stop) {
          if (L.dusk && u.kind === 'wolf' && ctx.rnd() < 0.006) u.pause = 1.2 + ctx.rnd() * 2;
          o.position.x += nx * u.sp * dt; o.position.z += nz * u.sp * dt; o.rotation.y = Math.atan2(nx, nz); moving = true;
        } else if (u.kind === 'wolf') { S.lives--; S.bites++; u.flee = true; ctx.audio.bad(); ctx.toast(S.lives > 0 ? `Bitten · ${S.lives} left` : 'Caught'); if (S.lives <= 0) return ctx.end(false); }
        o.position.y = ground(o.position.x, o.position.z);
        ctx.play(o, moving ? 'Walk' : (u.kind === 'pony' ? 'Graze' : 'Idle'), moving ? (u.flee ? 2 : u.sp / 2) : 1);
      }
      if (ctx.t >= L.time) ctx.end(true);
    },
    tap(ctx, x, y) {
      const S = ctx.S, o = near(ctx, S.list.filter((o) => !o.userData.av.flee), x, y, ctx.coarse ? 60 : 46, (o) => o.position.clone().setY(o.position.y + 0.7));
      if (!o) return; const u = o.userData.av; u.flee = true;
      if (u.kind === 'wolf') { S.spotted++; ctx.audio.good(); ctx.toast('Wolf spotted', 600); } else { S.falseAlarms++; ctx.audio.bad(); ctx.toast('Just a pony · false alarm'); }
    },
    hud(ctx) { const S = ctx.S; return { main: fmtS(ctx.L.time - ctx.t), sub: '♥'.repeat(Math.max(0, S.lives)) + '♡'.repeat(3 - Math.max(0, S.lives)) }; },
    draw(ctx, g) {
      const S = ctx.S, eye = ctx.eye(), cr = AV.CREATURES[eye];
      for (const o of S.list) {
        const u = o.userData.av; if (u.flee || u.gone) continue;
        const p = o.position.clone().setY(o.position.y + 1), s = ctx.proj(p), d = o.position.distanceTo(ctx.cam.position);
        if (s && eye === 'horse' && Math.abs(s.a || 0) < (cr.binoc / 2) * Math.PI / 180) { // C: distance shown only where both eyes overlap
          g.fillStyle = 'rgba(242,184,75,.9)'; g.font = '600 11px Inter, system-ui'; g.textAlign = 'center'; g.fillText(`${d.toFixed(0)} m`, s.x, s.y - 14); }
        if (!s && u.kind === 'wolf' && d < 20) { // C: hearing cue, separate from vision
          let a = Math.atan2(o.position.x - ctx.cam.position.x, -(o.position.z - ctx.cam.position.z)) - ctx.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
          const x = ctx.W / 2 + Math.sin(a) * ctx.W * 0.42, y = ctx.H - 120;
          g.fillStyle = 'rgba(185,156,240,.9)'; g.font = '700 12px Inter, system-ui'; g.textAlign = 'center'; g.fillText(a > 0 ? 'HEARD ▸ behind' : '◂ HEARD behind', x, y);
        }
      }
    },
    result(ctx, ok) {
      const S = ctx.S, L = ctx.L, score = Math.max(0, Math.round(S.spotted * 120 - S.falseAlarms * 150 + Math.max(0, S.lives) * 300 + (ok ? 500 : 0))), max = L.wolves * 120 + 900 + 500;
      return { score, stars: starsFor(ok, score, max), stats: [['Wolves spotted', `${S.spotted}/${L.wolves}`], ['False alarms', S.falseAlarms], ['Lives left', Math.max(0, S.lives)], ['Bites', S.bites]] };
    },
    cleanup(ctx) { ctx.setTime('day'); },
  };

  // ===================================================================== CAT · NIGHT STALKER
  // A yard after sunset. Mice dart and freeze in the grass; wind tumbles leaves. Cats detect coarse shapes in light
  // ~0.74 log units dimmer than people (Kang 2009) but see less fine detail: near the porch lamp human eyes tell mouse
  // from leaf more easily; in the dark only cat eyes still see the movement.
  const MOUSE_SCALE = 0.62; // the Poly Haven rat scaled to a field mouse (~9 cm body)
  const night = {
    creature: 'cat', name: 'Night Stalker', place: 'Garden at night', move: 'walk',
    levels: [
      { name: 'Twilight', goal: 'Catch 4 mice before full dark', mice: 4, leaves: 0, light: 'dusk', lamp: true, exposure: 2.4, time: 120 },
      { name: 'Moonlight', goal: 'Catch 5 mice; leaves blow about', mice: 5, leaves: 6, light: 'moon', lamp: true, exposure: 2, time: 150 },
      { name: 'Starlight', goal: 'Catch 6 mice with the lamp off', mice: 6, leaves: 10, light: 'star', lamp: false, exposure: 8, time: 180 },
    ],
    how: 'Tap the ground to creep there, tap a mouse within pouncing range (about 2.5 m) to pounce. Mice dart then freeze; leaves drift with the wind. Swap eyes: the cat sees coarse shapes in much dimmer light; human eyes see finer detail where it is lit.',
    fact: ['A', 'Cats detected coarse patterns at about 5.5× less light than people, mostly thanks to their optics, but people were better at fine detail. Neither sees in total darkness.', 'Kang et al. 2009, J Neurophysiol'],
    async setup(ctx, L) {
      const S = ctx.S, r = ctx.rnd; ctx.setTime(L.light === 'dusk' ? 'dusk' : 'night'); ctx.setLight(AV.LIGHT[L.light]); ctx.setExposure(L.exposure); ctx.world.setLamp(L.lamp, L.light === 'dusk' ? 6 : 3);
      ctx.cam.position.set(0, ground(0, 2) + 0.24, 2); ctx.setView(0, -0.05);
      Object.assign(S, { mice: [], leaves: [], caught: 0, wrong: 0, pounces: 0, goal: null });
      const rat = await ctx.world.loadProp('street_rat'); const ratMeshes = []; rat && rat.scene.traverse((m) => m.isMesh && ratMeshes.push(m));
      for (let i = 0; i < L.mice; i++) {
        const g = new THREE.Group(); ratMeshes.forEach((m) => { const c = m.clone(); c.material = AV.patchMaterial(m.material.clone(), { uv: 0.08 }); g.add(c); });
        g.scale.setScalar(MOUSE_SCALE); const a = r() * TAU, d = 4 + r() * 9; g.position.set(Math.sin(a) * d, 0, 2 - Math.cos(a) * d);
        g.userData = { dart: 0.6 + r() * 0.8, pause: r() * 2, dir: r() * TAU }; ctx.add(g); S.mice.push(g);
      }
      const leafM = AV.patchMaterial(new THREE.MeshStandardMaterial({ color: lin(0x6b4a2a), side: THREE.DoubleSide, roughness: 1 }), { uv: 0.05 }), leafG = new THREE.PlaneGeometry(0.09, 0.06);
      for (let i = 0; i < L.leaves; i++) { const l = new THREE.Mesh(leafG, leafM); const a = r() * TAU, d = 3 + r() * 10; l.position.set(Math.sin(a) * d, 0.03, 2 - Math.cos(a) * d); l.userData = { spin: r() * 6 }; ctx.add(l); S.leaves.push(l); }
    },
    update(ctx, dt, t) {
      const S = ctx.S;
      for (const m of S.mice) {
        const u = m.userData; if (u.gone) continue;
        if (u.pause > 0) { u.pause -= dt; }
        else { u.dart -= dt; m.position.x += Math.sin(u.dir) * 1.6 * dt; m.position.z += Math.cos(u.dir) * 1.6 * dt; m.rotation.y = u.dir + Math.PI;
          if (u.dart < 0) { u.pause = 0.8 + ctx.rnd() * 2.5; u.dart = 0.4 + ctx.rnd() * 0.9; u.dir += (ctx.rnd() - 0.5) * 2.5; }
          // keep within the yard
          if (Math.hypot(m.position.x, m.position.z - 2) > 16) u.dir = Math.atan2(-m.position.x, 2 - m.position.z); }
        // a mouse that notices the cat close by flees
        if (m.position.distanceTo(ctx.cam.position) < 1.2 && u.pause > 0) { u.pause = 0; u.dir = Math.atan2(m.position.x - ctx.cam.position.x, m.position.z - ctx.cam.position.z); u.dart = 1; }
        m.position.y = ground(m.position.x, m.position.z);
      }
      const wind = Math.sin(t * 0.4) * 0.6 + 0.3;
      for (const l of S.leaves) { l.position.x += wind * dt * (0.6 + Math.sin(t * 2 + l.userData.spin)); l.rotation.set(t * 3 + l.userData.spin, t * 2, 0); l.position.y = ground(l.position.x, l.position.z) + 0.03 + Math.abs(Math.sin(t * 3 + l.userData.spin)) * 0.05; if (l.position.x > 14) l.position.x = -14; }
      if (S.goal) { const p = ctx.cam.position, d = S.goal.clone().sub(p).setY(0), dist = d.length(); if (dist < 0.05) S.goal = null; else p.addScaledVector(d.normalize(), Math.min(dist, 0.9 * dt)); p.y = ground(p.x, p.z) + 0.24; }
      if (ctx.t >= ctx.L.time) ctx.end(S.caught >= Math.ceil(ctx.L.mice * 0.5));
    },
    tap(ctx, x, y) {
      const S = ctx.S, L = ctx.L, all = [...S.mice.filter((m) => !m.userData.gone), ...S.leaves], o = near(ctx, all, x, y, ctx.coarse ? 60 : 44, (o) => o.position.clone().setY(o.position.y + 0.04));
      if (o) {
        if (o.position.distanceTo(ctx.cam.position) > 2.5) { S.goal = o.position.clone(); ctx.toast('Creeping closer', 600); return; }
        S.pounces++;
        if (S.mice.includes(o)) { o.userData.gone = true; o.visible = false; S.caught++; ctx.audio.good(); ctx.toast(`Caught ${S.caught}/${L.mice}`); if (S.caught >= L.mice) ctx.end(true); }
        else { S.wrong++; ctx.audio.bad(); ctx.toast('Just a leaf'); }
        return;
      }
      const hit = ctx.screenRay(x, y).intersectPlane(new THREE.Plane(new V3(0, 1, 0), -ground(ctx.cam.position.x, ctx.cam.position.z)), new V3());
      if (hit && hit.distanceTo(ctx.cam.position) < 20) S.goal = hit;
    },
    hud(ctx) { return { main: fmtS(ctx.L.time - ctx.t), sub: `${ctx.S.caught}/${ctx.L.mice} mice` }; },
    result(ctx, ok) {
      const S = ctx.S, L = ctx.L, acc = S.pounces ? S.caught / S.pounces : 0, left = Math.max(0, L.time - ctx.t);
      const score = Math.max(0, Math.round(S.caught * 300 + left * 5 + acc * 400 - S.wrong * 100)), max = L.mice * 300 + L.time * 5 * 0.4 + 400;
      return { score, stars: starsFor(ok, score, max), stats: [['Mice caught', `${S.caught}/${L.mice}`], ['Pounce accuracy', `${Math.round(acc * 100)}%`], ['Leaves pounced', S.wrong], ['Light', { dusk: 'Twilight', moon: 'Moonlight', star: 'Starlight' }[L.light]]] };
    },
    cleanup(ctx) { ctx.world.setLamp(false); ctx.setTime('day'); },
  };

  // ===================================================================== EAGLE · DISTANT DETAILS
  // From a ridge, find the rabbits among rocks and stumps of the same size and colour. Both eyes are shown through the
  // same fixed 4x view so distant details are big enough for a screen (no zoom control); the eagle view is at full
  // screen sharpness and the human view is blurred by the measured acuity ratio (~140 vs ~60 c/°, B).
  function makeRabbit(r) {
    const g = new THREE.Group(), fur = mat(r() < 0.5 ? 0x7a6650 : 0x6e5f4e, 0.06), b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), fur); b.scale.set(0.9, 0.85, 1.3); b.position.y = 0.11;
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), fur); h.position.set(0, 0.2, -0.13);
    const earG = new THREE.CylinderGeometry(0.012, 0.018, 0.12, 6); for (const s of [-1, 1]) { const e = new THREE.Mesh(earG, fur); e.position.set(0.025 * s, 0.29, -0.11); e.rotation.x = 0.25; g.add(e); }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(0xe8e2d6, 0.1)); tail.position.set(0, 0.13, 0.15);
    g.add(b, h, tail); g.userData.kind = 'rabbit'; return g;
  }
  function makeDecoy(r) {
    const g = new THREE.Group();
    if (r() < 0.55) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), mat(r() < 0.5 ? 0x7a6a58 : 0x6d6356, 0.12)); m.scale.set(1.1 + r() * 0.4, 0.75 + r() * 0.3, 1.1); m.position.y = 0.09; m.rotation.y = r() * 6; g.add(m); }
    else { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.26 + r() * 0.1, 7), mat(0x6b5540, 0.06)); m.position.y = 0.13; g.add(m); }
    g.userData.kind = 'decoy'; return g;
  }
  const far = {
    creature: 'eagle', name: 'Distant Details', place: 'Hilltop above the valley', move: 'pan',
    levels: [
      { name: 'Clear morning', goal: 'Find 3 rabbits among rocks and stumps', rabbits: 3, decoys: 7, dist: [40, 110], hop: 0.5, time: 90, light: 'day' },
      { name: 'Wide valley', goal: 'Find 4 rabbits further out', rabbits: 4, decoys: 11, dist: [80, 190], hop: 0.2, time: 100, light: 'day' },
      { name: 'Dusk', goal: 'Find 5 still rabbits as the light fades', rabbits: 5, decoys: 14, dist: [100, 230], hop: 0.05, time: 120, light: 'dusk' },
    ],
    how: 'Drag to scan the valley. Tap the rabbits (ears, round body, white tail), not the rocks or stumps. Swap to human eyes to see how little you could make out at the same distance. At dusk the eagle\'s sharpness drops too.',
    fact: ['A', 'Wedge-tailed eagles resolved 132–143 cycles per degree in bright light, more than twice the detail people see, and their acuity falls steeply as light dims.', 'Reymond 1985'],
    setup(ctx, L) {
      const S = ctx.S, r = ctx.rnd;
      // perch on the highest point of a ring of hills, looking back across the meadow
      let best = null; for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, d = 150 + (i % 3) * 25, x = Math.sin(a) * d, z = -Math.cos(a) * d, h = ground(x, z); if (!best || h > best.h) best = { x, z, h, a }; }
      ctx.cam.position.set(best.x, best.h + 6, best.z); const look = Math.atan2(best.x, -best.z) + Math.PI;
      S.look = look; ctx.setView(-look, -0.06); ctx.setFov(22); ctx.setAcuityRelative('eagle');
      if (L.light === 'dusk') { ctx.setTime('dusk'); ctx.setLight(AV.LIGHT.dusk); ctx.setExposure(2.2); }
      S.items = []; S.found = 0; S.wrong = 0;
      const place = (o) => { const a = -look + (r() - 0.5) * 0.7, d = L.dist[0] + r() * (L.dist[1] - L.dist[0]); const x = best.x - Math.sin(a) * d, z = best.z - Math.cos(a) * d; o.position.set(x, ground(x, z), z); o.rotation.y = r() * TAU; ctx.add(o); S.items.push(o); };
      for (let i = 0; i < L.rabbits; i++) { const o = makeRabbit(r); o.userData.hopT = r() * 4; place(o); }
      for (let i = 0; i < L.decoys; i++) place(makeDecoy(r));
      ctx.world.setWild(false);
    },
    update(ctx, dt) {
      const S = ctx.S, L = ctx.L;
      for (const o of S.items) {
        if (o.userData.kind !== 'rabbit' || o.userData.found) continue;
        if ((o.userData.hopT -= dt) < 0 && ctx.rnd() < L.hop) { o.userData.hop = 0.5; o.userData.hopT = 2 + ctx.rnd() * 4; }
        if (o.userData.hop > 0) { o.userData.hop -= dt; const k = 1 - o.userData.hop / 0.5; o.position.y = ground(o.position.x, o.position.z) + Math.sin(k * Math.PI) * 0.18; o.translateZ(-dt * 1.2); }
      }
      if (ctx.t >= L.time) ctx.end(S.found >= Math.ceil(L.rabbits / 2));
    },
    tap(ctx, x, y) {
      const S = ctx.S, L = ctx.L, o = near(ctx, S.items.filter((o) => !o.userData.found), x, y, ctx.coarse ? 34 : 24, (o) => o.position.clone().setY(o.position.y + 0.12));
      if (!o) { ctx.toast('Nothing there', 500); return; }
      if (o.userData.kind === 'rabbit') { o.userData.found = true; S.found++; ctx.audio.good(); ctx.toast(`Rabbit ${S.found}/${L.rabbits}`); if (S.found >= L.rabbits) ctx.end(true); }
      else { o.userData.found = true; S.wrong++; ctx.audio.bad(); ctx.toast('A rock or stump · −150'); }
    },
    hud(ctx) { return { main: fmtS(ctx.L.time - ctx.t), sub: `${ctx.S.found}/${ctx.L.rabbits} rabbits` }; },
    draw(ctx, g) { for (const o of ctx.S.items) if (o.userData.found) { const s = ctx.proj(o.position.clone().setY(o.position.y + 0.15)); if (s) { g.strokeStyle = o.userData.kind === 'rabbit' ? '#7fcf8c' : 'rgba(240,165,143,.8)'; g.lineWidth = 1.4; g.beginPath(); g.arc(s.x, s.y, 12, 0, TAU); g.stroke(); } } },
    result(ctx, ok) {
      const S = ctx.S, L = ctx.L, left = Math.max(0, L.time - ctx.t), score = Math.max(0, Math.round(S.found * 300 + left * 8 - S.wrong * 150)), max = L.rabbits * 300 + L.time * 8 * 0.5;
      return { score, stars: starsFor(ok, score, max), stats: [['Rabbits found', `${S.found}/${L.rabbits}`], ['Wrong picks', S.wrong], ['Time left', fmtS(left)], ['Range', `${L.dist[0]}–${L.dist[1]} m`]] };
    },
    cleanup(ctx) { ctx.setFov(null); ctx.setAcuityRelative(null); ctx.world.setWild(true); ctx.setTime('day'); },
  };

  // ===================================================================== BARN OWL · SILENT HUNTER
  // From a fence post at night. Barn owl detail barely drops as light fades (Orlowski 2012) while human vision
  // collapses. Below the lowest light tested the owl view fades too (not measured), and the owl hunts by hearing:
  // rustle rings show where it hears a moving mouse (hearing, drawn separately from vision; C).
  const owl = {
    creature: 'owl', name: 'Silent Hunter', place: 'Meadow at night',
    levels: [
      { name: 'Moonlight', goal: 'Catch 4 mice by moonlight', mice: 4, light: 'moon', exposure: 3, time: 120 },
      { name: 'Starlight', goal: 'Catch 5 mice by starlight', mice: 5, light: 'star', exposure: 8, time: 140 },
      { name: 'Overcast', goal: 'Catch 6 mice under cloud: listen', mice: 6, light: 'dark', exposure: 12, time: 160 },
    ],
    how: 'Drag to turn your head (owls turn the head, not the eyes). Tap a mouse to strike. Purple rings are what the owl hears when a mouse moves; in the darkest level you can strike at a ring.',
    fact: ['A', 'Barn owls keep most of their (modest) visual detail from daylight down to darkness, and can catch prey in complete darkness by hearing alone.', 'Orlowski et al. 2012; Konishi 1973'],
    async setup(ctx, L) {
      const S = ctx.S, r = ctx.rnd; ctx.setTime('night'); ctx.setLight(AV.LIGHT[L.light]); ctx.setExposure(L.exposure);
      const px = 9 + 0.0, pz = -10; const fx = AV.pathX(pz) - 2.1; ctx.cam.position.set(fx, ground(fx, pz) + 1.35, pz); ctx.setView(1.4, -0.25);
      Object.assign(S, { mice: [], caught: 0, misses: 0, strikes: 0, rings: [] });
      const rat = await ctx.world.loadProp('street_rat'); const ms = []; rat && rat.scene.traverse((m) => m.isMesh && ms.push(m));
      for (let i = 0; i < L.mice; i++) {
        const g = new THREE.Group(); ms.forEach((m) => { const c = m.clone(); c.material = AV.patchMaterial(m.material.clone(), { uv: 0.08 }); g.add(c); });
        g.scale.setScalar(MOUSE_SCALE); const a = -Math.PI / 2 + (r() - 0.5) * 2.4, d = 5 + r() * 16; g.position.set(ctx.cam.position.x - Math.sin(a) * d, 0, pz - Math.cos(a) * d);
        g.userData = { dart: 0.6 + r() * 0.8, pause: r() * 3, dir: r() * TAU, heard: 0 }; ctx.add(g); S.mice.push(g);
      }
    },
    update(ctx, dt) {
      const S = ctx.S;
      for (const m of S.mice) {
        const u = m.userData; if (u.gone) continue;
        if (u.pause > 0) u.pause -= dt;
        else { u.dart -= dt; m.position.x += Math.sin(u.dir) * 1.2 * dt; m.position.z += Math.cos(u.dir) * 1.2 * dt; m.rotation.y = u.dir + Math.PI;
          if ((u.heard -= dt) < 0) { u.heard = 0.9; S.rings.push({ p: m.position.clone(), t: 0, m }); }
          if (u.dart < 0) { u.pause = 1.5 + ctx.rnd() * 3; u.dart = 0.5 + ctx.rnd() * 1; u.dir += (ctx.rnd() - 0.5) * 2.5; } }
        m.position.y = ground(m.position.x, m.position.z);
      }
      S.rings.forEach((r) => (r.t += dt)); S.rings = S.rings.filter((r) => r.t < 1.6);
      if (ctx.t >= ctx.L.time) ctx.end(S.caught >= Math.ceil(ctx.L.mice / 2));
    },
    tap(ctx, x, y) {
      const S = ctx.S, L = ctx.L, live = S.mice.filter((m) => !m.userData.gone);
      let m = near(ctx, live, x, y, ctx.coarse ? 56 : 42, (o) => o.position.clone().setY(o.position.y + 0.04));
      if (!m) for (const r of S.rings) { const s = ctx.proj(r.p); if (s && Math.hypot(s.x - x, s.y - y) < 60 && !r.m.userData.gone && r.m.position.distanceTo(r.p) < 1) { m = r.m; break; } }
      S.strikes++;
      if (!m) { S.misses++; ctx.audio.bad(); ctx.toast('Missed', 500); return; }
      if (m.position.distanceTo(ctx.cam.position) > 30) { ctx.toast('Too far to strike', 600); return; }
      m.userData.gone = true; m.visible = false; S.caught++; ctx.audio.good(); ctx.toast(`Caught ${S.caught}/${L.mice}`); if (S.caught >= L.mice) ctx.end(true);
    },
    hud(ctx) { return { main: fmtS(ctx.L.time - ctx.t), sub: `${ctx.S.caught}/${ctx.L.mice} mice` }; },
    draw(ctx, g) {
      for (const r of ctx.S.rings) { const s = ctx.proj(r.p); if (!s) continue; const k = r.t / 1.6; g.strokeStyle = `rgba(185,156,240,${0.85 * (1 - k)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(s.x, s.y, 10 + k * 26, 0, TAU); g.stroke(); }
      if (ctx.S.rings.length) { g.fillStyle = 'rgba(185,156,240,.75)'; g.font = '700 10px Inter, system-ui'; g.textAlign = 'left'; g.fillText('PURPLE RINGS = HEARING', 14, ctx.H - 150); }
    },
    result(ctx, ok) {
      const S = ctx.S, L = ctx.L, left = Math.max(0, L.time - ctx.t), acc = S.strikes ? S.caught / S.strikes : 0;
      const score = Math.max(0, Math.round(S.caught * 350 + left * 5 + acc * 300 - S.misses * 40)), max = L.mice * 350 + L.time * 5 * 0.4 + 300;
      return { score, stars: starsFor(ok, score, max), stats: [['Mice caught', `${S.caught}/${L.mice}`], ['Strike accuracy', `${Math.round(acc * 100)}%`], ['Light', { moon: 'Moonlight', star: 'Starlight', dark: 'Overcast night' }[L.light]], ['Time left', fmtS(left)]] };
    },
    cleanup(ctx) { ctx.setTime('day'); },
  };

  // ===================================================================== ROAM: endless free-roam survival, one per creature
  // You ARE the animal: move, find your food, don't get caught (or run out of energy). Each creature's eyes help with
  // one half of that and human eyes with the other, so Eye Swap stays part of the play. Game rules are C.
  const appleG = new THREE.SphereGeometry(0.17, 14, 10), stemG = new THREE.CylinderGeometry(0.014, 0.014, 0.09, 5);
  const appleM = mat(0xc8201a, 0.03, { roughness: 0.4 }), stemM = mat(0x4a3520);
  function makeApple() { const g = new THREE.Group(), a = new THREE.Mesh(appleG, appleM), st = new THREE.Mesh(stemG, stemM); a.position.y = 0.16; st.position.y = 0.35; a.castShadow = true; g.add(a, st); return g; }
  // spider web: radial threads and a spiral, silk-thin (1 px lines): sharp human eyes see it, coarse dragonfly eyes barely do
  const webM = new THREE.LineBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: 0.7 });
  function makeWeb(rad) {
    const pts = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; pts.push(new V3(), new V3(Math.cos(a) * rad, Math.sin(a) * rad, 0)); }
    for (let k = 0, n = 150; k < n; k++) { const a0 = (k / 12) * TAU, a1 = ((k + 1) / 12) * TAU, r0 = rad * (0.12 + 0.88 * k / n), r1 = rad * (0.12 + 0.88 * (k + 1) / n); pts.push(new V3(Math.cos(a0) * r0, Math.sin(a0) * r0, 0), new V3(Math.cos(a1) * r1, Math.sin(a1) * r1, 0)); }
    const g = new THREE.Group(); g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), webM)); g.userData.rad = rad; return g;
  }
  async function makeMice(ctx, n) {
    const rat = await ctx.world.loadProp('street_rat'), ms = []; rat && rat.scene.traverse((m) => m.isMesh && ms.push(m));
    return () => { const g = new THREE.Group(); ms.forEach((m) => { const c = m.clone(); c.material = AV.patchMaterial(m.material.clone(), { uv: 0.08 }); g.add(c); }); g.scale.setScalar(MOUSE_SCALE); return g; };
  }
  // mice and rabbits: dart, freeze, bolt away when the hunter comes close
  function scurry(ctx, o, dt, sp, scare) {
    const u = o.userData, p = ctx.cam.position, dx = o.position.x - p.x, dz = o.position.z - p.z, d = Math.hypot(dx, dz);
    if (d < scare && (u.bolt || 0) <= 0) { u.bolt = 1.2; u.dir = Math.atan2(dx, dz) + (ctx.rnd() - 0.5) * 0.8; }
    if (u.bolt > 0) { u.bolt -= dt; o.position.x += Math.sin(u.dir) * sp * 1.8 * dt; o.position.z += Math.cos(u.dir) * sp * 1.8 * dt; }
    else if ((u.pause = (u.pause || 0) - dt) < 0) { o.position.x += Math.sin(u.dir) * sp * dt; o.position.z += Math.cos(u.dir) * sp * dt; if ((u.dart = (u.dart || 0) - dt) < 0) { u.pause = 0.8 + ctx.rnd() * 2.5; u.dart = 0.4 + ctx.rnd(); u.dir += (ctx.rnd() - 0.5) * 2.5; } }
    o.rotation.y = u.dir + (u.flip || 0); o.position.y = ground(o.position.x, o.position.z);
  }
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;

  // cfg: creature, name, place, how, fact, body {fly, eye, lo, hi, speed, sprint}, arena, centre, light, food {...}, threat {...}, hazard {...}, energy
  function roam(cfg) {
    const B = cfg.body, F = cfg.food, TH = cfg.threat, HZ = cfg.hazard;
    const inArena = (x, z) => Math.hypot(x - cfg.centre[0], z - cfg.centre[1]) < cfg.arena - 1;
    return {
      creature: cfg.creature, name: cfg.name, place: cfg.place, how: cfg.how, fact: cfg.fact, move: 'run', endless: true, roam: true,
      levels: [{ name: 'Endless', goal: cfg.goal, time: Infinity }],
      async setup(ctx) {
        const S = ctx.S, r = ctx.rnd, [cx, cz] = cfg.centre;
        if (cfg.light) { const Lt = cfg.light; ctx.setTime(Lt.time); ctx.setLight(AV.LIGHT[Lt.light]); ctx.setExposure(Lt.exposure); if (Lt.lamp) ctx.world.setLamp(true, Lt.lamp); }
        if (cfg.wild === false) ctx.world.setWild(false);
        ctx.cam.position.set(cx, ground(cx, cz) + (B.fly ? B.start : B.eye), cz); ctx.setView(cfg.yaw0 || 0, B.fly ? -0.15 : 0);
        Object.assign(S, { list: [], food: [], hazards: [], lives: 3, eaten: 0, pts: 0, level: 1, closeCalls: 0, golden: 0, shake: 0, nextGolden: 20, inv: 0, stamina: 1, energy: 1, dist: 0, nextThreat: TH ? TH.first : Infinity, bob: 0 });
        if (TH && TH.model) await ctx.need(TH.model);
        S.makeFood = F.init ? await F.init(ctx) : null;
        for (let i = 0; i < F.n; i++) this.spawnFood(ctx);
        if (HZ) for (let i = 0; i < HZ.n; i++) { const o = ctx.add(HZ.make(ctx)); this.place(ctx, o, HZ.min, HZ.max, HZ.y); HZ.orient && HZ.orient(ctx, o); S.hazards.push(o); }
      },
      place(ctx, o, dMin, dMax, y = 0) {
        const r = ctx.rnd, p = ctx.cam.position;
        for (let k = 0; k < 30; k++) { const a = r() * TAU, d = dMin + r() * (dMax - dMin), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (inArena(x, z)) { o.position.set(x, ground(x, z) + (typeof y === 'function' ? y(r) : y), z); return o; } }
        o.position.set(cfg.centre[0], ground(cfg.centre[0], cfg.centre[1]) + (typeof y === 'function' ? y(r) : y), cfg.centre[1]); return o;
      },
      spawnFood(ctx, old) {
        const S = ctx.S; if (old) { ctx.world.scene.remove(old); S.food.splice(S.food.indexOf(old), 1); }
        const o = ctx.add(F.make(ctx, S.makeFood, old ? -1 : S.food.length)); o.userData.dir = ctx.rnd() * TAU; this.place(ctx, o, F.min, F.max, F.y || 0); o.userData.y0 = o.position.y - ground(o.position.x, o.position.z); S.food.push(o); return o;
      },
      spawnThreat(ctx) {
        const S = ctx.S, r = ctx.rnd, p = ctx.cam.position, o = TH.make(ctx); if (!o) return;
        const a = r() < 0.4 ? ctx.yaw + (r() - 0.5) : r() * TAU, d = TH.dist * (0.85 + r() * 0.3); // 40% start behind you
        o.position.set(p.x + Math.sin(a) * d, TH.fly ? p.y : 0, p.z + Math.cos(a) * d); o.userData.av = { kind: 'wolf', flee: 0, lead: r() * 0.8, sp: 0.9 + r() * 0.2, ph: r() * 9 };
        ctx.add(o); S.list.push(o); if (S.list.length > 1) ctx.toast(`${S.list.length} ${TH.plural}`, 900);
      },
      hurt(ctx, msg) { const S = ctx.S; S.lives--; S.inv = 1.6; S.shake = 0.35; ctx.audio.bad(); ctx.toast(S.lives > 0 ? `${msg} ${'♥'.repeat(S.lives)}` : cfg.over, 1200); if (S.lives <= 0) ctx.end(false); },
      update(ctx, dt, t) {
        const S = ctx.S, K = ctx.keys, p = ctx.cam.position;
        // move: forward/back where you face (fliers follow the pitch too, E/Q climb and dive); Shift sprints on stamina
        const fw = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 0.5 : 0), sprint = (K.ShiftLeft || K.ShiftRight) && fw > 0 && S.stamina > 0.02;
        S.stamina = Math.max(0, Math.min(1, S.stamina + (sprint ? -0.26 : 0.11) * dt));
        const v = fw * (sprint ? B.sprint : B.speed), cp = B.fly ? Math.cos(ctx.pitch) : 1;
        S.vx = -Math.sin(ctx.yaw) * cp * v; S.vz = -Math.cos(ctx.yaw) * cp * v; S.vy = B.fly ? Math.sin(ctx.pitch) * v + ((K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0)) * B.speed * 0.7 : 0;
        p.x += S.vx * dt; p.z += S.vz * dt;
        const dx = p.x - cfg.centre[0], dz = p.z - cfg.centre[1], rr = Math.hypot(dx, dz); if (rr > cfg.arena) { p.x = cfg.centre[0] + dx * cfg.arena / rr; p.z = cfg.centre[1] + dz * cfg.arena / rr; }
        S.dist += Math.abs(v) * dt; const gy = ground(p.x, p.z);
        if (B.fly) { p.y = Math.max(gy + B.lo, Math.min(gy + B.hi, p.y + S.vy * dt)); }
        else { S.bob += Math.abs(v) * dt * 1.6; p.y = gy + B.eye + (v ? Math.sin(S.bob) * B.eye * (sprint ? 0.04 : 0.02) : 0); }
        if (cfg.energy) { S.energy -= cfg.energy * (1 + 0.12 * (S.level - 1)) * dt * (sprint ? 2 : 1); if (S.energy <= 0) { S.energy = 0; ctx.audio.bad(); ctx.toast(cfg.starved, 1400); return ctx.end(false); } }
        // food
        for (const o of S.food.slice()) {
          F.move && F.move(ctx, o, dt, t);
          const at = F.head ? F.head(o) : o.position; if ((at.distanceTo(p) < F.reach || (!B.fly && Math.hypot(at.x - p.x, at.z - p.z) < F.reach)) && (!this.foodOk || this.foodOk(o))) {
            const gold = o.userData.gold > t; S.eaten++; S.pts += gold ? 500 : 100 + 25 * (S.level - 1); ctx.audio.good();
            if (cfg.energy) S.energy = gold ? 1 : Math.min(1, S.energy + F.energy); if (gold) { S.golden++; ctx.toast('Golden! +500', 900); }
            this.spawnFood(ctx, o);
            if (S.eaten % (cfg.levelEvery || 5) === 0) { S.level++; S.nextThreat = Math.min(S.nextThreat, t + 1); ctx.audio.win(); ctx.toast(`Level ${S.level}! Faster ${TH ? TH.plural : 'and hungrier'}`, 1500);
              if (HZ && HZ.make && HZ.grow) for (let i = 0; i < HZ.grow; i++) { const w = ctx.add(HZ.make(ctx)); this.place(ctx, w, HZ.min, HZ.max, HZ.y); HZ.orient && HZ.orient(ctx, w); S.hazards.push(w); } }
          } else if (!inArena(o.position.x, o.position.z)) this.spawnFood(ctx, o);
        }
        if (t >= S.nextGolden) { const ok = S.food.filter((o) => !this.foodOk || this.foodOk(o)); const o = ok[(ctx.rnd() * ok.length) | 0]; if (o) { o.userData.gold = t + 10; ctx.toast('A golden one appeared!', 1000); } S.nextGolden = t + 22 + ctx.rnd() * 8; }
        if (S.shake > 0) { S.shake -= dt; const k = S.shake * 0.05; ctx.setView(ctx.yaw + (ctx.rnd() - 0.5) * k, ctx.pitch + (ctx.rnd() - 0.5) * k); }
        // hazards (webs, trees): touching one costs a heart
        S.inv = Math.max(0, S.inv - dt);
        if (HZ && !S.inv) for (const o of HZ.hit(ctx)) { this.hurt(ctx, HZ.msg); if (HZ.bounce) { p.x -= S.vx * 0.4; p.z -= S.vz * 0.4; } break; }
        if (!S.inv && S.lives <= 0) return;
        // predators: join over time and close in, leading your movement a little
        if (TH && t >= S.nextThreat && S.list.length < TH.max + Math.min(4, S.level - 1)) { this.spawnThreat(ctx); S.nextThreat = t + TH.every; }
        if (TH) { const ws = Math.min(TH.top, TH.speed + t * TH.ramp) * (1 + 0.08 * (S.level - 1));
          for (const o of S.list) {
            const u = o.userData.av, tx = p.x + S.vx * u.lead - o.position.x, tz = p.z + S.vz * u.lead - o.position.z, ty = TH.fly ? p.y - o.position.y : 0, d = Math.hypot(tx, ty, tz) || 1;
            const dP = TH.fly ? o.position.distanceTo(p) : Math.hypot(p.x - o.position.x, p.z - o.position.z);
            // lunge: a short burst when close, then a cooldown; dodging it is the skill
            u.cd = Math.max(0, (u.cd || 0) - dt); u.lunge = Math.max(0, (u.lunge || 0) - dt);
            if (!u.flee && !u.cd && dP < TH.reach * 5) { u.lunge = 0.55; u.cd = 2.8; }
            if (dP < TH.reach * 2) u.near = true; else if (u.near && dP > TH.reach * 5) { u.near = false; if (!u.flee) { S.pts += 50; S.closeCalls++; ctx.toast('Close call +50', 700); } }
            const sgn = u.flee > 0 ? -1 : 1, sp = (u.flee > 0 ? ws * 0.8 : ws * u.sp * (dP > TH.dist * 1.4 ? 1.6 : 1) * (u.lunge ? 1.8 : 1)) * sgn;
            u.flee = Math.max(0, u.flee - dt);
            o.position.x += (tx / d) * sp * dt; o.position.z += (tz / d) * sp * dt; o.rotation.y = Math.atan2((tx / d) * sgn, (tz / d) * sgn) + (TH.yaw || 0);
            if (TH.fly) { o.position.y += (ty / d) * sp * dt + Math.sin(t * 7 + u.ph) * 0.003; o.position.y = Math.max(ground(o.position.x, o.position.z) + 0.05, o.position.y); }
            else o.position.y = ground(o.position.x, o.position.z);
            TH.anim && ctx.play(o, TH.anim, TH.animSpeed ? TH.animSpeed(sp) : 1);
            if (!u.flee && dP < TH.reach && !S.inv) { u.flee = 2.5; u.near = false; this.hurt(ctx, TH.msg); if (S.lives <= 0) return; }
          }
        }
      },
      tap() {},
      score: (ctx) => ctx.S.pts + Math.floor(ctx.t) * 5,
      hud(ctx) { const S = ctx.S; return { main: `${(this.score(ctx) + ctx.bonus).toLocaleString()}`, sub: `${'♥'.repeat(Math.max(0, S.lives))}${'♡'.repeat(3 - Math.max(0, S.lives))} · Lv ${S.level} · ${F.icon} ${S.eaten % (cfg.levelEvery || 5)}/${cfg.levelEvery || 5} · ${mmss(ctx.t)}` }; },
      draw(ctx, g) {
        const S = ctx.S, w = Math.min(220, ctx.W * 0.4), x = (ctx.W - w) / 2; let y = ctx.H - 112;
        if (TH && !TH.fly && cfg.creature === 'horse') wolves.draw(ctx, g);
        const edge = (wp, col, label) => { // arrow at the screen edge towards something you can't see
          const c = ctx.cam.position; let a = Math.atan2(wp.x - c.x, -(wp.z - c.z)) - ctx.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
          const ax = ctx.W / 2 + Math.sin(a) * ctx.W * 0.42, ay = ctx.H * 0.5 - Math.cos(a) * ctx.H * 0.34;
          g.save(); g.translate(ax, ay); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 6); g.lineTo(-9, 6); g.closePath(); g.fill(); g.restore();
          g.fillStyle = col; g.font = '700 10px Inter, system-ui'; g.textAlign = 'center'; g.fillText(label, ax, ay + 22); };
        const tt = ctx.t;
        for (const o of S.food) if (o.userData.gold > tt) { const at = (F.head ? F.head(o) : o.position).clone(); at.y += 0.1; const sc = ctx.proj(at), left = Math.ceil(o.userData.gold - tt);
          if (sc) { const r = 14 + Math.sin(tt * 8) * 3; g.strokeStyle = '#ffd36b'; g.lineWidth = 2.5; g.beginPath(); g.arc(sc.x, sc.y, r, 0, TAU); g.stroke(); g.fillStyle = '#ffd36b'; g.font = '800 11px Inter, system-ui'; g.textAlign = 'center'; g.fillText(`★ ${left}s`, sc.x, sc.y - r - 6); }
          else edge(at, '#ffd36b', `★ GOLDEN ${left}s`); }
        if (TH) for (const o of S.list) { const u = o.userData.av, d = o.position.distanceTo(ctx.cam.position), at = o.position.clone(); at.y += TH.fly ? 0 : 0.6; const sc = ctx.proj(at);
          if (u.lunge && sc) { g.fillStyle = '#ff5a4a'; g.font = '900 22px Inter, system-ui'; g.textAlign = 'center'; g.fillText('!', sc.x, sc.y - 18); }
          if (!sc && !u.flee && d < TH.dist * 0.6 && cfg.creature !== 'horse') edge(at, d < TH.reach * 5 ? '#ff5a4a' : 'rgba(255,138,122,.75)', `${d.toFixed(TH.fly ? 1 : 0)} m`); }
        cfg.draw && cfg.draw(ctx, g);
        const bar = (k, col, label) => { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, w, 6); g.fillStyle = col; g.fillRect(x, y, w * k, 6); g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 9px Inter, system-ui'; g.textAlign = 'right'; g.fillText(label, x - 6, y + 6); y -= 14; };
        bar(S.stamina, S.stamina > 0.25 ? '#f2b84b' : '#ff8a7a', 'SPRINT');
        if (cfg.energy) bar(S.energy, S.energy > 0.25 ? '#7fcf8c' : '#ff8a7a', 'ENERGY');
        if (S.inv > 0) { g.fillStyle = `rgba(200,30,20,${0.35 * S.inv / 1.6})`; g.fillRect(0, 0, ctx.W, ctx.H); }
      },
      result(ctx) {
        const S = ctx.S, score = this.score(ctx), all = score + ctx.bonus;
        return { score, stars: all >= 8000 ? 3 : all >= 4000 ? 2 : all >= 1500 ? 1 : 0, stats: [['Level reached', S.level], [F.label, `${S.eaten}${S.golden ? ` (${S.golden}★)` : ''}`], ['Survived', mmss(ctx.t)], ['Close calls', S.closeCalls]] };
      },
      cleanup(ctx) { ctx.setTime('day'); ctx.world.setWild(true); },
    };
  }
  // trees as hazards for fliers: inside a trunk-and-crown cylinder below the crown top
  const treeHit = (ctx, rad) => { const p = ctx.cam.position, out = []; for (const t of ctx.world.trees || []) if (Math.hypot(t.x - p.x, t.z - p.z) < rad && p.y < ground(t.x, t.z) + t.h * 0.95) out.push(t); return out; };
  const drawTreeWarn = (ctx, g) => { const p = ctx.cam.position; let n = 0; for (const t of ctx.world.trees || []) if (Math.hypot(t.x - p.x, t.z - p.z) < 6 && p.y < ground(t.x, t.z) + t.h) n++; if (n) { g.fillStyle = 'rgba(255,138,122,.9)'; g.font = '700 12px Inter, system-ui'; g.textAlign = 'center'; g.fillText('TREE AHEAD · CLIMB (E)', ctx.W / 2, ctx.H * 0.3); } };

  const survive = roam({
    creature: 'horse', name: 'Wolf Run', place: 'Open pasture', goal: 'Eat apples. Don\'t get caught.', over: 'Caught by the pack',
    how: 'You are the horse. Hold W or ▲ to move, turn with A/D or by dragging, hold Shift or » to gallop. Walk over apples to eat them. Horses barely see red, so swap to human eyes to spot apples, then back to horse eyes to see wolves coming from the sides. Three bites and the pack has you.',
    fact: ['A', 'Horses have two cone types, like a red-green colour-blind person: red fruit in green grass is hard for them to pick out.', 'Carroll et al. 2001; Blackmore et al. 2008'],
    body: { eye: 1.65, speed: 4.6, sprint: 8.6 }, arena: 55, centre: [0, 0],
    food: { n: 5, make: makeApple, min: 12, max: 40, reach: 1.4, energy: 0, icon: '🍎', label: 'Apples eaten' },
    threat: { make: (ctx) => ctx.clone('wolf', 'Walk'), plural: 'wolves', first: 3, every: 12, max: 6, dist: 32, speed: 3.9, ramp: 0.04, top: 7.4, reach: 1.5, msg: 'Bitten!', anim: 'Walk', animSpeed: (sp) => Math.abs(sp) / 2 },
  });
  const roamBee = roam({
    creature: 'bee', name: 'Bee Line', place: 'Flower garden', goal: 'Drink nectar. Don\'t get eaten.', over: 'Snapped up by a dragonfly', starved: 'Out of energy', wild: false,
    how: 'You are the bee. Hold W to fly where you look (drag or A/D to steer, E/Q to climb and dive, Shift to dash). Only flowers with a UV bullseye have nectar, and only bee eyes can see it. Human eyes see the dragonflies hunting you more sharply. Nectar refills your energy.',
    fact: ['A', 'Many flowers that look plain to us carry ultraviolet bullseyes and nectar guides that bees use to find the reward.', 'Giurfa et al. 1996; Chittka & Raine 2006'],
    body: { fly: true, start: 0.5, lo: 0.08, hi: 2.5, speed: 1.1, sprint: 2.3 }, arena: 7, centre: [0, -1], energy: 0.045, yaw0: 0,
    food: { n: 14, min: 0.8, max: 6, reach: 0.22, energy: 0.3, icon: '🌼', label: 'Nectar drunk',
      head: (o) => { o.updateMatrixWorld(); return o.localToWorld(o.userData.head.clone()); },
      make: (ctx, mk, i) => { const k = ctx.rnd(), f = AV.makeFlower(ctx.world, i < 5 ? 'nectar' : k < 0.5 ? 'dull' : 'bright', ctx.rnd() < 0.5 ? 'yellow' : 'white'); f.scale.setScalar(1.3); f.rotation.y = ctx.rnd() * TAU; return f; } },
    threat: { model: 'dragonfly', make: (ctx) => ctx.clone('dragonfly', '06_Flight_RealSpeed', 1.4), fly: true, plural: 'dragonflies', first: 4, every: 15, max: 3, dist: 4, speed: 0.65, ramp: 0.008, top: 1.8, reach: 0.12, msg: 'Grabbed!' },
  });
  // only nectar flowers count; the engine treats every food as edible, so the bee version filters by kind
  roamBee.foodOk = (o) => o.userData.kind === 'nectar';
  const roamDragonfly = roam({
    creature: 'dragonfly', name: 'Sky Hunter', place: 'Meadow edge', goal: 'Catch mosquitoes. Avoid the spider webs.', over: 'Stuck in a web', starved: 'Out of energy',
    how: 'You are the dragonfly. Hold W to fly where you look (drag or A/D to steer, E/Q to climb and dive, Shift to dash). Fly into mosquitoes to catch them; your sharp upper eye zone keeps them in view. Spider webs are silk-thin: swap to human eyes to see them in time.',
    fact: ['A', 'Dragonflies intercept prey by steering to where it will be, and a single neuron (CSTMD1) locks onto one target among many.', 'Mischiati et al. 2015; Wiederman & O\'Carroll 2013'],
    body: { fly: true, start: 1.6, lo: 0.3, hi: 6, speed: 2.6, sprint: 5.5 }, arena: 14, centre: [0, -3], energy: 0.04,
    food: { n: 10, min: 2, max: 10, reach: 0.35, energy: 0.22, icon: '🦟', label: 'Mosquitoes caught', y: (r) => 0.8 + r() * 3.5,
      make: () => makeBug('mosq'),
      move: (ctx, o, dt, t) => { const u = o.userData; u.dir += (ctx.rnd() - 0.5) * 3 * dt; o.position.x += Math.sin(u.dir) * 0.6 * dt; o.position.z += Math.cos(u.dir) * 0.6 * dt; o.position.y = ground(o.position.x, o.position.z) + u.y0 + Math.sin(t * 2.3 + u.dir) * 0.25; o.rotation.y = u.dir; } },
    hazard: { n: 11, grow: 2, min: 3, max: 13, y: (r) => 0.8 + r() * 2.8, make: (ctx) => makeWeb(0.45 + ctx.rnd() * 0.35), orient: (ctx, o) => (o.rotation.y = ctx.rnd() * TAU), msg: 'Caught in a web!', bounce: true,
      hit: (ctx) => ctx.S.hazards.filter((w) => { const l = w.worldToLocal(ctx.cam.position.clone()); return Math.abs(l.z) < 0.12 && Math.hypot(l.x, l.y) < w.userData.rad + 0.03; }) },
  });
  const roamCat = roam({
    creature: 'cat', name: 'Night Prowl', place: 'Garden at night', goal: 'Catch mice. Keep away from the coyote.', over: 'The coyote got you',
    light: { time: 'night', light: 'moon', exposure: 2, lamp: 3 },
    how: 'You are the cat. Hold W to creep, Shift to pounce-sprint, A/D or drag to turn. Run into a mouse to catch it; they bolt when you get close. Cat eyes see shapes in moonlight that human eyes lose. A coyote hunts the yard: watch for it and keep moving.',
    fact: ['A', 'Cats detected coarse patterns at about 5.5× less light than people, but people see finer detail.', 'Kang et al. 2009'],
    body: { eye: 0.24, speed: 1.5, sprint: 4.2 }, arena: 16, centre: [0, 2],
    food: { n: 6, min: 3, max: 12, reach: 0.32, energy: 0, icon: '🐭', label: 'Mice caught', init: (ctx) => makeMice(ctx), make: (ctx, mk) => { const m = mk(); m.userData.flip = Math.PI; return m; }, move: (ctx, o, dt) => scurry(ctx, o, dt, 1.4, 1.3) },
    threat: { make: (ctx) => ctx.clone('wolf', 'Walk', 0.72), plural: 'coyotes', first: 6, every: 20, max: 2, dist: 14, speed: 1.5, ramp: 0.016, top: 3.7, reach: 0.9, msg: 'Coyote bite!', anim: 'Walk', animSpeed: (sp) => Math.abs(sp) / 1.4 },
  });
  const roamEagle = roam({
    creature: 'eagle', name: 'High Hunt', place: 'Valley from the air', goal: 'Catch rabbits before your energy runs out. Don\'t hit the trees.', over: 'Crashed', starved: 'Too hungry to fly on',
    how: 'You are the eagle. Hold W to fly where you look (drag or A/D to steer, E/Q to climb and dive, Shift to stoop). Eagle eyes pick out rabbits from high up; human eyes lose them. Dive onto a rabbit to catch it: each one refills your energy. Trees end your flight if you fly into them.',
    fact: ['A', 'Wedge-tailed eagles resolve 132–143 cycles per degree in bright light, more than twice the detail people see.', 'Reymond 1985'],
    body: { fly: true, start: 22, lo: 1.2, hi: 45, speed: 9, sprint: 20 }, arena: 130, centre: [0, 0], energy: 0.024,
    food: { n: 10, min: 25, max: 110, reach: 1.6, energy: 0.35, icon: '🐇', label: 'Rabbits caught', make: (ctx) => { const o = makeRabbit(ctx.rnd); o.scale.setScalar(1.4); o.userData.flip = Math.PI; return o; }, move: (ctx, o, dt) => scurry(ctx, o, dt, 0.9, 8) },
    hazard: { n: 0, msg: 'Hit a tree!', bounce: true, hit: (ctx) => treeHit(ctx, 1.8) }, draw: drawTreeWarn,
  });
  const roamOwl = roam({
    creature: 'owl', name: 'Night Flight', place: 'Meadow at night', goal: 'Catch mice before dawn hunger sets in. Mind the trees.', over: 'Crashed', starved: 'Too hungry to hunt on',
    light: { time: 'night', light: 'star', exposure: 22 },
    how: 'You are the barn owl. Hold W to glide where you look (drag or A/D to steer, E/Q to climb and dive, Shift to beat your wings). Owl eyes still see by starlight; human eyes see very little. Purple rings show mice you hear moving. Swoop onto them. Trees are hard to see at night: fly over them.',
    fact: ['A', 'Barn owls keep most of their visual detail down to very dim light, and can catch prey in darkness by hearing alone.', 'Orlowski et al. 2012; Konishi 1973'],
    body: { fly: true, start: 5, lo: 0.25, hi: 14, speed: 4.5, sprint: 9 }, arena: 45, centre: [0, 0], energy: 0.028,
    food: { n: 8, min: 6, max: 30, reach: 0.6, energy: 0.3, icon: '🐭', label: 'Mice caught', init: (ctx) => makeMice(ctx), make: (ctx, mk) => { const m = mk(); m.userData.flip = Math.PI; return m; },
      move: (ctx, o, dt) => { const before = o.position.clone(); scurry(ctx, o, dt, 1.2, 1.5); const u = o.userData; if (before.distanceTo(o.position) > 0 && (u.heard = (u.heard || 0) - dt) < 0) { u.heard = 0.9; (ctx.S.rings = ctx.S.rings || []).push({ p: o.position.clone(), t: 0 }); } } },
    hazard: { n: 0, msg: 'Hit a tree!', bounce: true, hit: (ctx) => treeHit(ctx, 1.4) },
    draw: (ctx, g) => { const S = ctx.S; S.rings = (S.rings || []).filter((r) => (r.t += 1 / 60) < 1.6); owl.draw(ctx, g); drawTreeWarn(ctx, g); },
  });

  AV.TRIALS = { midge, nectar, wolves, night, far, owl, survive, roamBee, roamDragonfly, roamCat, roamEagle, roamOwl };
  AV.ROAM_OF = { horse: 'survive', bee: 'roamBee', dragonfly: 'roamDragonfly', cat: 'roamCat', eagle: 'roamEagle', owl: 'roamOwl' };
  AV.TRIAL_OF = { dragonfly: 'midge', bee: 'nectar', horse: 'wolves', cat: 'night', eagle: 'far', owl: 'owl' };
})();
