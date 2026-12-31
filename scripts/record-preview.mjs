// Records a short gameplay clip for each game: games/<slug>/preview.webm + preview.jpg (poster).
//   node scripts/record-preview.mjs            → every game missing preview.webm
//   node scripts/record-preview.mjs snake ...  → just these (re-records)
// Needs `playwright` (npm i --no-save playwright && npx playwright install chromium ffmpeg).
// A bot in BOTS plays the game; anything else gets the generic random-input bot.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Playwright's own ffmpeg build (VP8/webm only) unless one is given or on PATH
const pwCache = process.platform === 'darwin' ? `${os.homedir()}/Library/Caches/ms-playwright` : `${os.homedir()}/.cache/ms-playwright`;
const pwFfmpeg = fs.existsSync(pwCache) && fs.readdirSync(pwCache).filter((d) => d.startsWith('ffmpeg-'))
  .flatMap((d) => fs.readdirSync(`${pwCache}/${d}`).filter((f) => f.startsWith('ffmpeg-')).map((f) => `${pwCache}/${d}/${f}`))[0];
const FFMPEG = process.env.FFMPEG || pwFfmpeg || 'ffmpeg';

// skip: seconds of play before the clip starts · len: clip length · poster: seconds into the clip for the jpg
const GENERIC = { skip: 6, len: 7, poster: 3, async play(page, until) {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'KeyD', 'KeyS', 'KeyA', 'KeyW'];
  await page.keyboard.press('Enter');
  await page.mouse.click(480, 300);
  await page.keyboard.press('Space');
  while (Date.now() < until) {
    const k = keys[Math.random() * keys.length | 0];
    await page.keyboard.down(k);
    await page.mouse.click(200 + Math.random() * 560, 120 + Math.random() * 340).catch(() => {});
    await page.waitForTimeout(250 + Math.random() * 300);
    await page.keyboard.up(k);
    if (Math.random() < 0.3) await page.keyboard.press('Space');
  }
} };

const BOTS = {
  'youre-the-reflection': { skip: 5.2, len: 12, poster: 1.6, async play(page) { // copies three things, forgets one, and he sees it
    await page.waitForFunction(() => window.yr?.G.ready);
    await page.evaluate(() => { yr.save.seen = 1; yr.save.mute = true; yr.save.days = { 20200101: {} }; document.getElementById('night').click(); const { G, R, S, YR } = yr, ease = (k) => k * k * (3 - 2 * k); G.n = 6; G.seed = 11; G.strikes = 1; R.crack(1); document.getElementById('n').textContent = 'Look 7'; G.strike();
      const go = async () => { while (!G.live) await new Promise((r) => setTimeout(r, 50)); const todo = G.L.did.slice(); if (G.n === 6) todo.pop();
        for (const d of todo) { const o = G.now.find((q) => q.id === d.id), m = G.mine.find((q) => q.id === d.id), p = S.items[d.id][1], x = m.x, y = m.d, z = o.out ? { x: m.x, d: 0.73 } : o; G.sel = d.id;
          if (d.how === 'turn' || d.how === 'light') { m.r = o.r; m.on = o.on; R.place(p, m); R.dirty(); await new Promise((r) => setTimeout(r, 380)); continue; }
          p.lift = 0.022; for (let t0 = performance.now(), k = 0; k < 1;) { k = Math.min(1, (performance.now() - t0) / 620); m.x = x + (z.x - x) * ease(k); m.d = y + (z.d - y) * ease(k); m.out = m.d > YR.OFF; R.place(p, m); await new Promise(requestAnimationFrame); } p.lift = 0; await new Promise((r) => setTimeout(r, 160)); }
        document.getElementById('go').click(); while (G.live) await new Promise((r) => setTimeout(r, 50)); const n = G.n; while (G.n === n) await new Promise((r) => setTimeout(r, 50)); go(); }; go(); });
  } },
  'oh-hes-slipped': { skip: 0.6, len: 11, poster: 2.2, async play(page) { // past the cat and the parasol, then off the wall: shout, fall, replay
    await page.waitForFunction(() => window.OHS?.start);
    const plan = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'oh-hes-slipped-climb.json')));
    await page.evaluate((plan) => { const O = OHS; O.save.mute = true; O.audio.set(true); O.hold = true; O.start(true); let k = 0, n = 0; const next = () => { if (n >= plan[k][2]) { k++; n = 0; } n++; return plan[k]; };
      O.bot = next; while (O.height(O.S) < 415) O.tick(); O.sp.clear(); O.save.run.said.z3 = 0; O.sp.say('z3', 3); O.hold = false; const t0 = O.S.t; O.bot = (S) => { if (S.t - t0 < 60 * 11) return next(); if (S.t - t0 === 60 * 11) { S.vx = -900; S.vy = -260; } return [Math.sin(S.t / 9) * 120, -90]; }; }, plan);
  } },
  'sorry-gerald': { skip: 0.3, len: 11, poster: 3.1, async play(page) { // five ways to trust the wrong thing: floor, cloud, door, falling sun, fake win
    await page.waitForFunction(() => window.sg);
    await page.evaluate(() => { sg.hold = true; sg.save.mute = 1; sg.save.d = 212; const list = [[1, 5.5, () => 2], [2, 4.6, (S) => (S.x > 172 ? 6 : 2)], [7, 4.5, () => 2], [2, 39.5, () => 2], [10, 49.5, (S) => (S.x > 1700 ? 0 : 2)]]; let k = 0;
      const next = () => { const [n, x, f] = list[k++ % list.length]; sg.start(n - 1); document.getElementById('ban').hidden = true; const S = sg.S; S.x = x * 32; sg.bot = f; const id = setInterval(() => { if (S.dead) { clearInterval(id); setTimeout(next, 640); } }, 30); }; next(); });
  } },
  jampede: { skip: 1, len: 10, poster: 4, async play(page) { // eight hard bots mid-match on the picnic map, then the harbour
    await page.waitForFunction(() => window.jam);
    await page.evaluate(() => { window.JP_DEMO = 1; jam.save.mute = true; const go = (m, sec) => { jam.match({ kind: 'quick', map: m, need: 3, time: 240, me: 0, players: [0, 1, 2, 3, 4, 5, 6, 7].map((c) => ({ name: JP.CHARS[c].name, c, team: c, bot: 3 })) }); const G = jam.G, S = G.S; G.count = 0; for (let i = 0; i < sec * 60; i++) { JP.bots(S); S.P[0].inv = 1; JP.step(S); S.ev.length = 0; } S.P[0].inv = 0; document.getElementById('big').textContent = ''; }; go(0, 48); setTimeout(() => go(3, 60), 6500); });
  } },
  'snow-service': { skip: 1, len: 10, poster: 4, async play(page) { // two bots on a rooftop floor: snow up, kick, chain; then the kitchen
    await page.waitForFunction(() => window.cs && cs.S && !document.getElementById('load'));
    await page.evaluate(() => { CS.noBlur = 1; cs.save.mute = true; cs.solo(2); cs.start(); const go = (n, sec, cast) => { cs.S = CS.create({ level: n, bot: true, cast }); cs.S.god = true; cs.S.fx.length = 0; for (let i = 0; i < sec * 60; i++) { CS.step(cs.S); cs.S.fx.length = 0; } Object.assign(CS.R, { ban: null, words: [], p: [] }); }; go(3, 2.4, ['dot', 'pim']); setTimeout(() => go(13, 2.4, ['barnaby', 'gladys']), 6500); });
  } },
  'thunder-post': { skip: 1, len: 10, poster: 7, async play(page) { // Amberwood into the owl boss: charge shot, strike, bomb; the cast stands either side of the field
    await page.waitForFunction(() => window.tp && tp.S && !document.getElementById('load'));
    await page.evaluate(() => { TP.noBlur = 1; Object.assign(tp.save, { pilot: 0, diff: 1, mute: true }); tp.start(); const S = tp.S; S.order = [2, 1, 0, 3, 4, 5]; S.bot = S.god = true; S.p.pow = 4; S.p.bar = 2.6; S.phase = 'play'; S.st = 22; S.score = 128400; S.q = S.q.filter((q) => q.t > 30 && q.t < 40).map((q) => ({ ...q, t: q.t - 8 }));
      document.querySelectorAll('.side').forEach((e) => e.remove()); [['pip', 'left:2vw'], ['baroness', 'right:2vw']].forEach(([n, c]) => document.body.insertAdjacentHTML('beforeend', `<img src="img/f_${n}.webp" style="position:fixed;bottom:0;width:24vw;${c}">`)); document.body.insertAdjacentHTML('beforeend', '<img src="img/logo.webp" style="position:fixed;top:4vh;left:1vw;width:26vw">');
      setTimeout(() => { S.q = []; S.en = []; S.st = 99; S.phase = 'boss'; S.phase = 'warn'; S.pt = 2.55; const id = setInterval(() => { if (tp.talk) { tp.say(); clearInterval(id); S.boss.y = 90; S.p.bar = 3; } }, 16); }, 4200); });
  } },
  'animal-vision': { skip: 4, len: 9, poster: 5, async play(page) { // Wolf Run in horse eyes: trot to the nearest apple while wolves close in
    for (let i = 0; i < 60 && !(await page.evaluate(() => typeof AV !== 'undefined' && !!AV.game)); i++) await page.waitForTimeout(250);
    await page.evaluate(async () => {
      const G = AV.game; await G.startTrial('survive', 0); G.closeModal(); G.setEye('horse'); G.pitch = -0.05;
      setInterval(() => { const S = G.T && G.T.ctx && G.T.ctx.S; if (!S || !S.food) return; const p = G.cam.position;
        const f = S.food.reduce((a, o) => (!a || o.position.distanceTo(p) < a.position.distanceTo(p) ? o : a), null);
        if (f) { const d = f.position.clone().sub(p); G.yaw += (Math.atan2(-d.x, -d.z) - G.yaw + 3 * Math.PI) % (2 * Math.PI) - Math.PI > 0 ? 0.04 : -0.04; } }, 33);
    });
    await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft');
  } },
  'goose-guard': { skip: 5, len: 9, poster: 6, async play(page) { // the bot pushes stage 28 with six troop types and some upgrades
    await page.evaluate(() => {
      for (let n = 1; n < 28; n++) gg.save.stars[n] = 3;
      Object.assign(gg.save.up, { hero: 5, honk: 5, grain: 5, barn: 5 }); gg.save.u = gg.save.u.map(() => 5);
      gg.go(28); gg.S.bot = true; for (let i = 0; i < 35 * 60; i++) gg.update(1 / 60); // open mid-battle
    });
  } },
  'stock-tycoon': { skip: 1, len: 8, poster: 2, async play(page) { // a stock page: timeframes, candles, a purchase, then the news
    const tap = (sel) => page.evaluate((q) => document.querySelector(q).click(), sel); // clicks without scrolling the name and price off screen
    await tap('#sumDlg [data-close]').catch(() => {});
    await page.evaluate(() => { sym = 'NVCR'; render(); });
    for (const f of ['6M', 'Y', '5Y']) { await page.waitForTimeout(800); await tap(`[data-frame="${f}"]`); }
    await page.waitForTimeout(800); await tap('[data-act=kind]');
    await page.waitForTimeout(900); await tap('[data-frame="M"]');
    await page.waitForTimeout(900); await tap('[data-act=buy]'); await page.fill('#tq', '5');
    await page.waitForTimeout(900); await tap('#tgo');
    await page.waitForTimeout(800); await tap('[data-tab=news]');
    await page.waitForTimeout(2500);
  } },
  snake: { skip: 14, len: 6, poster: 3, crop: { x: 125, y: 45, width: 711, height: 400 }, async play(page) {
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => setInterval(() => { // greedy: head for the food, never into the tail
      if (!alive) return;
      const N = 20, [hx, hy] = snake[0];
      const wd = (a, b) => Math.min(Math.abs(a - b), N - Math.abs(a - b));
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((d) => d[0] !== -dir[0] || d[1] !== -dir[1]).map((d) => {
        const nx = (hx + d[0] + N) % N, ny = (hy + d[1] + N) % N;
        const hit = snake.slice(0, -1).some(([x, y]) => x === nx && y === ny);
        return { d, s: hit ? 1e9 : wd(nx, food[0]) + wd(ny, food[1]) };
      }).sort((a, b) => a.s - b.s);
      turn(opts[0].d);
    }, 40));
  } },
  'stack-up': { skip: 12, len: 7, poster: 3.5, async play(page) {
    await page.keyboard.press('Space');
    await page.evaluate(() => { // mostly perfect drops, every 5th one a bit off
      let n = 0;
      setInterval(() => {
        if (state !== 'play' || !cur) return;
        const top = stack[stack.length - 1], off = n % 5 === 4 ? 10 : 0;
        if (Math.abs(cur.x - (top.x + off * cur.dir)) < 3) { n++; act(); }
      }, 8);
    });
  } },
  'crater-clash': { skip: 1, len: 9, poster: 5, async play(page) { // two hard bots trade shells
    await page.evaluate(() => { closeSheet(); startDemo(); });
  } },
  'toys-after-dark': { skip: 1, len: 10, poster: 5, async play(page) { // autopilot runs a mission; Mom visits early so the freeze shows up in the clip
    await page.evaluate(() => { tadUI.play('birthday'); tad.setDemo(true); tad.H.timer = 3; });
    await page.waitForTimeout(12000);
  } },
  'gym-rat': { skip: 0.5, len: 11, poster: 9.5, async play(page) { // skinny to Earth: unlocks and level-ups at five points of a run, then the final lift
    await page.evaluate(() => {
      const tab = (t) => document.querySelector(`#tabs [data-t=${t}]`).click();
      const go = (i, pow, cash) => { const S = Object.assign(gr.fresh(), { pow, cash, evT: 1e9, fuel: 90, secs: 60 * i, food: { m: 2.3, t: 75, n: '🥩' } }); S.tl = S.tl.map((x, k) => (k < i ? 6 : 0)); S.hl = S.hl.map((x, k) => (k < i ? 5 : 0)); gr.setS(S); tab('train'); gr.render(); };
      const press = (a) => document.querySelector(`#panel [data-a=${a}]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
      const list = [[1, 0.45, 300], [3, 5.2, 9e3], [5, 36, 4e5], [8, 2100, 5e7], [10, 47000, 9e9]];
      list.forEach(([i, pow, cash], k) => { setTimeout(() => go(i, pow, cash), k * 1700); setTimeout(() => press('U' + i), k * 1700 + 500); setTimeout(() => press('T' + i), k * 1700 + 1200); });
      setTimeout(() => { go(14, 3e7, 9e12); }, 8300); setTimeout(() => { const f = window.setTimeout; window.setTimeout = (fn, ms) => f(fn, ms === 380 ? 60 : ms); gr.win(); }, 8800);
    });
    await page.waitForTimeout(14000);
  } },
  'lights-out-please': { skip: 2, len: 10, poster: 1, async play(page) { // lights: bait lines and the hand-over-eyes cue, one fake-out for the stare; then the 쉿 crowd meter
    await page.evaluate(() => { lo.start(false, 'lights'); lo.S.round = 4; Object.assign(lo.S.z, { fake: false, fight: null, wait: 1.0, win: 5, line: lo.REAL[0] }); setTimeout(() => { lo.S.bot = true; }, 3600); document.getElementById('hud').hidden = false; setInterval(lo.hud, 50);
      setTimeout(() => { lo.S.bot = false; lo.next?.(); }, 5000); setTimeout(() => { if (lo.S.phase === 'say' || lo.S.phase === 'wait') lo.tap(); }, 5300); setTimeout(() => { lo.S.bot = true; }, 6600);
      setTimeout(() => { lo.start(false, 'shh'); lo.S.bot = true; lo.S.round = 6; }, 8200); });
    await page.waitForTimeout(14000);
  } },
  'pan-panic': { skip: 3, len: 9, poster: 5, async play(page) { // the built-in bot cooks a busy six-pan service, with a rat on the way
    await page.evaluate(() => { pp.start(); pp.S.bot = true; pp.S.served = 40; pp.S.ratT = 6; document.getElementById('hud').hidden = false; setInterval(hud, 50); });
    await page.waitForTimeout(13000);
  } },
  'life-on-earth': { skip: 1, len: 10, poster: 6, async play(page) { // a lion cub's life on Auto at 2x, after the birth reveal
    await page.waitForFunction(() => window.__ready);
    await page.evaluate(async () => {
      let sd; for (let i = 0; i < 99999; i++) { if (LE.draw('CUB' + i, { mode: 'discovery' }).sp.id === 'lion') { sd = 'CUB' + i; break; } }
      document.querySelector('[data-mode="discovery"]').click(); document.getElementById('seed').value = sd; document.getElementById('begin').click();
      await new Promise((r) => setTimeout(r, 6500)); document.getElementById('skip').click();
      document.querySelector('[data-speed="2"]').click(); document.getElementById('auto').click(); document.getElementById('irrev').click();
    });
  } },
  'goal-rush': { skip: 1, len: 9, poster: 5, async play(page) { // two hard bot teams, a chaos event lands early
    await page.evaluate(() => startDemo());
  } },
  'neon-swarm': { skip: 14, len: 7, poster: 6.3, async play(page, until) { // circle the arena, dash now and then; clip catches the 20s SWARM
    await page.keyboard.press('Enter');
    for (let i = 0; Date.now() < until; i++) {
      const k = ['KeyD', 'KeyS', 'KeyA', 'KeyW'][i % 4];
      await page.keyboard.down(k);
      await page.waitForTimeout(450);
      if (i % 5 === 4) await page.keyboard.press('Space');
      await page.keyboard.up(k);
    }
  } },
  'comet-sling': { skip: 7, len: 7, poster: 2.5, async play(page) {
    await page.evaluate(() => setInterval(() => { // grab while falling, let go flying up-forward (a SLING)
      if (state === 'ready') return press();
      if (state !== 'play') return;
      if (!C.hold) { if (target() && (C.vy > 0 || C.y > 480)) press(); return; }
      const ang = Math.atan2(C.vy, C.vx) * 180 / Math.PI;
      if (C.vx > 0 && ang > -55 && ang < -25 && C.x > C.hold.x) release();
    }, 16));
  } },
  'tight-lines': { skip: 2, len: 9, poster: 6, async play(page) { // Coral Bay with decent gear: cast, a fish comes straight in, strike, fight
    await page.evaluate(() => localStorage.setItem('tightlines-save', JSON.stringify({ loc: 'bay', open: ['lake', 'river', 'bay', 'fjord'], lv: { rod: 2, reel: 2, line: 3, bait: 2 }, coins: 2400 })));
    await page.reload(); await page.waitForTimeout(500);
    await page.evaluate(() => setInterval(() => {
      if ($('card').classList.contains('on')) return; // leave the catch card up
      if (state === 'title' || state === 'idle') { if (!down) press(); return; }
      if (state === 'charge') { if (power > 0.55) release(); return; }
      if (state === 'wait') {
        if (!lure.fish && lure.d > 1) {
          const f = fish.filter((x) => x.state === 'wander' && x.sp.rar >= 1).sort((a, b) => Math.abs(a.x - lure.x) - Math.abs(b.x - lure.x))[0];
          if (f) { f.state = 'approach'; lure.fish = f; }
        }
        if (lure.bite === 'strike' && lure.biteT > 0.1) { press(); setTimeout(release, 30); }
        return;
      }
      if (state === 'fight') { if (T > 0.8 && down) release(); else if (T < 0.6 && !down) press(); }
    }, 30));
  } },
  'petal-grove': { skip: 2, len: 8, poster: 3, async play(page) { // a lush spring garden with visitors; tap a few blooms for petals
    await page.mouse.click(480, 270);
    await page.evaluate(() => {
      const fl = ['daisy', 'tulip', 'poppy', 'lavender', 'sunflower', 'bluebell', 'rose', 'lily', 'peony', 'cherry', 'moonflower', 'snowdrop', 'lotus', 'goldlotus'];
      const decos = { 1: 'lantern', 4: 'birdbath', 8: 'pond', 13: 'bench', 22: 'gnome', 16: 'chime' };
      garden = Array.from({ length: 24 }, (_, i) => decos[i] ? { d: decos[i] } : { f: fl[i % fl.length], g: 1, w: 1, y: Math.random() });
      Object.assign(save, { petals: 4820, open: 24, seeds: fl, day: 0, music: false });
      clock = 0.24; updateHud();
      visitT = 0; for (let k = 0; k < 50; k++) updateVisitors(0.5); for (const a of visitors) a.t = 2;
    });
    for (let k = 0; k < 6; k++) {
      await page.waitForTimeout(1300);
      await page.evaluate(() => { const i = garden.findIndex((p) => p?.f && Math.random() < 0.2); if (i >= 0) collect(i, true); });
    }
  } },
  'gearlock': { skip: 1, len: 8, poster: 3, async play(page, until) { // a 5-gear lock solved move by move along the optimal path
    await page.evaluate(() => { document.querySelectorAll('.modal').forEach((m) => m.classList.remove('on')); save.level = 18; load('level'); });
    while (Date.now() < until) {
      const done = await page.evaluate(() => {
        if (solved()) return true;
        const d = lv.dist[enc(cur)];
        for (let i = 0; i < lv.n; i++) for (const s of [1, -1]) {
          const nx = [...cur]; nx[i] = (nx[i] + s + 10) % 10; for (const l of lv.links) if (l.a === i) nx[l.b] = ((nx[l.b] + s * l.w) % 10 + 10) % 10;
          if (lv.dist[enc(nx)] === d - 1) { move(i, s); return false; }
        }
      });
      if (done) break;
      await page.waitForTimeout(560);
    }
  } },
  'dumbsync': { skip: 1, len: 8, poster: 4, async play(page, until) { // start, then answer each daily question
    await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(400);
    await page.click('#go');
    for (let i = 0; i < 5 && Date.now() < until; i++) {
      await page.waitForTimeout(900);
      await page.click(`.screen:last-child .opt[data-s="${i % 2}"]`).catch(() => {});
      await page.waitForTimeout(1300);
    }
  } },
  'ideal-world-cup': { skip: 1, len: 8, poster: 3, async play(page, until) { // Who would win?, picking quickly
    await page.evaluate(() => { submit = async () => {}; }); // don't count the recorder's picks
    await page.click('.theme[data-id="brawl"]');
    for (let i = 0; Date.now() < until; i++) {
      await page.waitForTimeout(1100);
      await page.click(`.pick[data-s="${i % 2}"]`).catch(() => {});
    }
  } },
  'beat-bloom': { skip: 2.5, len: 8, poster: 4, async play(page) { // Neon Avenue (Normal), jumped to the chorus, played perfectly
    await page.evaluate(() => {
      start(SONGS[1], 'normal');
      const ch = G.music.ev.find((e) => e.sec === 'chorus').t - 2;
      G.t0 = ac.currentTime + 0.3 - ch; G.sched = G.music.ev.findIndex((e) => e.t >= ch);
      for (const n of G.notes) if (n.t < ch) { n.judged = n.done = true; }
      G.combo = 40; G.maxCombo = 40;
      const done = new Set(), rel = new Set();
      setInterval(() => {
        if (state !== 'play') return; const t = songTime();
        for (const n of G.notes) { if (n.t - t > 0.1) break; if (n.done && !done.has(n) && n.t < ch) continue;
          if (!done.has(n) && t >= n.t - 0.01) { done.add(n); laneDown(n.lane, n.t + G.t0 + outLat() + save.offset / 1000); if (!n.dur) setTimeout(() => (G.held[n.lane] = false), 60); }
          if (n.dur && done.has(n) && !rel.has(n) && t >= n.t + n.dur) { rel.add(n); laneUp(n.lane, ac.currentTime); } }
      }, 5);
    });
  } },
  minesweet: { skip: 1, len: 9, poster: 5, async play(page) { await page.evaluate(() => { localStorage.setItem('minesweet', JSON.stringify({ seenHow: true })); }); await page.reload(); await page.waitForTimeout(500); await page.evaluate(() => startDemo()); } },
  'skillshot-gym': { skip: 3, len: 8, poster: 5, async play(page) { // the skillshot drill, with a bot that leads its shots
    await page.evaluate(() => startDemo());
  } },
  'dead-air': { skip: 5, len: 9, poster: 6, async play(page) { // skip the intro, take Priya's call, glance at the lot, flash the lot light
    const t0 = Date.now(), at = async (ms) => page.waitForTimeout(Math.max(0, ms - (Date.now() - t0)));
    await page.fill('#nameIn', 'Sam'); await page.click('#bStart');
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(120); }
    await page.click('#bNoteGo');
    await page.evaluate(() => { G.queue = [CALLS[3]]; G.T = 150; G.nextAt = 150; G.D = G.shownD = 3; G.pose = 3; G.nextFlick = 99; });
    await at(5000); await page.keyboard.press('KeyA');
    await at(9200); await page.keyboard.press('Space');
    await at(12400); await page.keyboard.press('KeyF');
    await at(13800); await page.keyboard.press('Space');
  } },
  'dont-wake-mom': { skip: 3, len: 12, poster: 7, async play(page) { // first-person: crouch-walk through the living room past Mom asleep on the couch (TV glow, moonlit window)
    await page.evaluate(() => { __dwm.start(1); const { P, keys } = __dwm; Object.assign(P, { x: 5.9, z: 5.7, y: 0, yaw: .55, pitch: -.1, crouch: true }); keys.KeyW = 1; let k = 0; setInterval(() => { k++; __dwm.P.yaw = .55 + Math.min(k, 120) / 120 * .9; }, 60); });
    await page.waitForTimeout(14000);
  } },
  'trap-card-baseball': { skip: 2.4, len: 12, poster: 7.5, async play(page) { // CPU vs CPU demo with two runners on and every swing squared up: hit, follow cam, a throw
    await page.evaluate(() => {
      const cs = WB.cpuSwing; WB.cpuSwing = (g, p) => ({ ...cs(g, p), sw: true, dt: 0.01, cx: p.ex, cy: p.ey + 0.1 });
      startDemo(); setInterval(() => { const M = tcb.M; if (M && M.phase === 'ready' && !M.g.bases[0]) M.g.bases = [1, 1, 0]; }, 100);
    });
  } },
  'line-mafia': { skip: 1.5, len: 9, poster: 7, async play(page) { // multiplayer: play the built-in demo room (bots draw a cat, one is the mafia)
    await page.evaluate(() => startDemo());
  } },
  'astrology-wars': { skip: 0.5, len: 12, poster: 8, async play(page) { // hub, then the Daily Cosmic Boss war: alignment, clash, grade reveal
    await page.evaluate(() => startDemo());
  } },
  'beauty-doctor': { skip: 3, len: 12, poster: 6, async play(page) { // operates on the Mona Lisa (public domain)
    await page.evaluate(() => startDemo());
  } },
  'dojo-duel': { skip: 3, len: 9, poster: 4, async play(page) { // CPU vs CPU on Hard: strings, launchers and specials
    await page.evaluate(() => { startDemo(); ddGame.s.p[0].meter = ddGame.s.p[1].meter = 60; });
  } },
  'doodle-brawl': { skip: 3, len: 9, poster: 4.5, async play(page) { // two CPUs with drawn weapons (hammer/sword/club vs spear/curved/shield)
    await page.evaluate(() => startDemo());
  } },
  'gridwit': { skip: 1, len: 9, poster: 8.5, async play(page) { // three guesses on a practice word, ending in a win
    await page.evaluate(() => startDemo());
  } },
  'sentai-strike': { skip: 2, len: 10, poster: 6, async play(page) { // the CPU player brawls through a stage
    await page.evaluate(() => startDemo());
  } },
  'memory-duel': { skip: 2, len: 10, poster: 5, async play(page) { // two CPUs on a moving Extreme board
    await page.evaluate(() => startDemo());
  } },
  'demolition-rush': { skip: 2, len: 7, poster: 0.5, async play(page) {
    await page.click('#playBtn');
    await page.evaluate(() => setInterval(() => { // smash the leftmost columns, take the first upgrade card
      if (!document.getElementById('pick').hidden) return pickDelay <= 0 && document.getElementById('cards').children[0]?.click();
      if (state !== 'play') return;
      const cols = grid.map((col, c) => [col, c]).filter(([col]) => col.length);
      if (!cols.length) return;
      const [col, c] = cols[Math.floor(Math.random() * Math.min(3, cols.length))];
      const b = col.find((x) => !x.person);
      if (!b) return;
      const [x, y] = blockCenter(c, b);
      px = x; py = y; mouse = true; userHit(x, y);
    }, 75));
  } },
};

const ROOT = path.resolve(import.meta.dirname, '..');
const all = fs.readdirSync(`${ROOT}/games`).filter((s) => fs.existsSync(`${ROOT}/games/${s}/index.html`));
const slugs = process.argv.length > 2 ? process.argv.slice(2) : all.filter((s) => !fs.existsSync(`${ROOT}/games/${s}/preview.webm`));
if (!slugs.length) { console.log('All games have previews.'); process.exit(0); }

// Serve the repo like GitHub Pages does, so games can load ../leaderboard.js etc.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;

// autoplay lets audio-clocked games (Beat Bloom) run without a click; the GPU flags keep 3D games (Animal Vision) at full frame rate
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--headless=new', '--use-angle=metal', '--enable-gpu'] });
for (const slug of slugs) {
  const bot = BOTS[slug] || GENERIC, out = `${ROOT}/games/${slug}`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-'));
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, recordVideo: { dir: tmp, size: { width: 960, height: 540 } } });
  const page = await ctx.newPage();
  const videoStart = Date.now();
  await page.goto(`${BASE}/games/${slug}/`);
  await page.waitForTimeout(800);
  const lead = (Date.now() - videoStart) / 1000, end = Date.now() + (bot.skip + bot.len + 0.5) * 1000;
  const playing = bot.play(page, end).catch(() => {}); // a game ending mid-bot is fine
  await page.waitForTimeout((bot.skip + bot.poster) * 1000);
  await page.screenshot({ path: `${out}/preview.jpg`, type: 'jpeg', quality: 80, clip: bot.crop });
  await page.waitForTimeout(Math.max(0, end - Date.now()));
  await playing;
  await ctx.close();
  const crop = bot.crop ? `crop=${bot.crop.width}:${bot.crop.height}:${bot.crop.x}:${bot.crop.y},` : '';
  execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', String(lead + bot.skip), '-i', `${tmp}/${fs.readdirSync(tmp)[0]}`,
    '-t', String(bot.len), '-an', '-vf', `${crop}scale=640:360`, '-c:v', 'libvpx', '-b:v', '700k', '-crf', '10', `${out}/preview.webm`]);
  fs.rmSync(tmp, { recursive: true });
  console.log(`${slug}: preview.webm ${(fs.statSync(`${out}/preview.webm`).size / 1024) | 0} KB${BOTS[slug] ? '' : ' (generic bot)'}`);
}
await browser.close();
server.close();
