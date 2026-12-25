// Headless check for Gym Rat Raising (idle): `node scripts/check-gym-rat.mjs` (needs playwright). Exits non-zero on failure.
// A bot only buys upgrades (the game plays itself) for a simulated run: it must reach "lift the Earth" in a sane time, and a do-nothing run must not.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, 'games', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.webp') ? 'image/webp' : 'text/html' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const browser = await chromium.launch(), page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
await page.goto(`http://localhost:${server.address().port}/gym-rat/`);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const r = await page.evaluate(() => {
  const g = gr, out = {};
  const run = (buys, maxSecs) => {
    g.newGame(); const S = g.S, marks = {};
    for (let s = 0; s < maxSecs && !S.won; s++) {
      if (S.ev) { const e = g.EVENTS.find((x) => x.id === S.ev); e.o[0][1](); S.ev = null; }
      if (buys) {
        g.TRAIN.forEach((x, i) => g.unlockT(i)); g.HUSTLE.forEach((x, i) => g.unlockH(i));
        const f = g.FOODS.map((x, i) => [x, i]).filter(([x]) => x.c <= S.cash * 0.1 && (!S.food || x.m > S.food.m || S.food.t < 3) && S.fuel < 75).pop();
        if (f && !S.gear.autoeat) g.eat(f[1]);
        for (let b = 0; b < 4; b++) {
          const opts = [];
          g.GEAR.forEach((x) => { if (!S.gear[x.id]) opts.push([x.c, () => g.buyGear(x.id)]); });
          g.TRAIN.forEach((x, i) => { if (!x.boss && g.unlockedT(i)) opts.push([g.costTL(i), () => g.buyTL(i)]); });
          g.HUSTLE.forEach((x, i) => { if (g.unlockedH(i)) opts.push([g.costHL(i), () => g.buyHL(i)]); });
          opts.sort((a, b) => a[0] - b[0]); const o = opts[0]; if (o && o[0] <= S.cash) o[1](); else break;
        }
      }
      g.tick(1);
      if (g.earthReady()) g.win();
      for (let i = 0; i < g.TRAIN.length; i++) if (g.unlockedT(i) && marks[i] === undefined) marks[i] = s;
    }
    return { won: S.won, secs: Math.round(S.secs), marks, pow: S.pow, cash: S.cash };
  };
  out.active = run(true, 4 * 3600); out.lazy = run(false, 3600);
  g.newGame(); g.render(); out.hero = document.querySelector('#hero').src.length;
  // every random event resolves without NaN
  out.events = g.EVENTS.flatMap((e) => e.o.map((o) => { g.newGame(); g.S.pow = 500; g.S.cash = 1e4; const m = o[1](); return typeof m === 'string' && [g.S.pow, g.S.cash, g.S.fuel].every(Number.isFinite); }));
  return out;
});
// real mouse presses held across several re-renders must still register (regression: tabs/buttons "sometimes" ignored clicks)
await page.evaluate(() => { document.querySelector('#modal').hidden = true; localStorage.clear(); gr.newGame(); gr.S.pow = 0.06; gr.S.cash = 100; gr.render(); });
let clicked = 0;
for (let i = 0; i < 6; i++) {
  const tabBtn = page.locator('#tabs button', { hasText: i % 2 ? 'Train' : 'Jobs' });
  const b = await tabBtn.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up(); await page.waitForTimeout(100);
  if (await page.evaluate((w) => document.querySelector('#tabs button.on').textContent.includes(w), i % 2 ? 'Train' : 'Jobs')) clicked++;
}
ok(clicked === 6, `slow tab presses all register (${clicked}/6)`);
await page.evaluate(() => { gr.S.pow = 0.06; gr.render(); });
await page.locator('#tabs button', { hasText: 'Jobs' }).click();
const unl = page.locator('#panel button', { hasText: 'UNLOCK' }); const ub = await unl.boundingBox();
await page.mouse.move(ub.x + ub.width / 2, ub.y + ub.height / 2); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
ok(await page.evaluate(() => gr.unlockedH(0)), 'a button held across re-renders still unlocks the job');
// a hidden tab counts as time away (browsers all but stop its timers), a cloud save loads in place, a new game outranks the old one in the cloud
const c = await page.evaluate(async () => {
  const wait = (ms) => new Promise((f) => setTimeout(f, ms)), hide = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, box = document.querySelector('#modal'), out = {};
  gr.newGame(); gr.S.evT = 1e9; hide(true); const p0 = gr.S.pow; await wait(400); out.paused = gr.S.pow === p0; gr.S.last -= 600e3; hide(false); out.away = gr.S.pow > 0.4 && gr.S.secs > 599 && !box.hidden; box.hidden = true;
  hide(true); const s0 = gr.S.secs; gr.S.last -= 30e3; hide(false); out.short = Math.abs(gr.S.secs - s0 - 30) < 2 && box.hidden;
  const rev = gr.S.rev; gr.newGame(); out.rev = gr.S.rev > rev;
  localStorage.setItem('gymrat3-save', JSON.stringify({ ...gr.S, pow: 77, rev: 999, last: Date.now() })); window.cloudSaveChanged(); out.cloud = gr.S.pow >= 77 && gr.S.rev === 999;
  gr.S.pow = 3e7; gr.S.secs = 3000; gr.S.ev = 'cat'; gr.win(); await wait(9000); const lb = document.querySelector('#lb'), h = document.querySelector('#lb h3'), ol = document.querySelector('#lb ol');
  out.card = /50m 0s/.test(document.querySelector('#mbody').textContent); out.board = !!ol && ol.getBoundingClientRect().top >= h.getBoundingClientRect().bottom && ol.clientWidth > 200;
  return out;
});
for (const [k, m] of Object.entries({ paused: 'a hidden tab does not half-run', away: '10 minutes hidden is paid out with a welcome back', short: '30 seconds hidden is made up quietly', rev: 'a new game beats the old one in the cloud', cloud: 'a cloud save loads in place', card: 'the win card shows the time', board: 'the leaderboard on the win card is laid out in rows' })) ok(c[k], m);
console.log('active bot:', r.active.won, r.active.secs + 's', 'unlock times', Object.values(r.active.marks).join(','));
ok(r.active.won, 'active bot lifts the Earth');
ok(r.active.secs >= 600 && r.active.secs <= 5400, `win time is sane (${r.active.secs}s)`);
ok(!r.lazy.won, `buying nothing never wins (power ${Math.round(r.lazy.pow)})`);
ok(r.events.every(Boolean), `all ${r.events.length} event options resolve cleanly`);
ok(r.hero > 10, 'hero image set');
ok(errors.length === 0, 'no page errors ' + errors.join('|'));
await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
