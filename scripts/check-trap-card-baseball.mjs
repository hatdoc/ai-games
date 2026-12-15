// Headless check for Trap Card Baseball: `node scripts/check-trap-card-baseball.mjs`. Exits non-zero on failure.
// Engine: the deck, whole CPU-vs-CPU games with cards, the fielder's throw / runner's run-or-hold choice. Page: a match starts with no
// errors, a human batter gets card time before the pitch, the throw diamond and RUN/HOLD buttons show up and decide the play.
// The online path has its own check: scripts/check-trap-card-baseball-online.mjs.
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const WB = createRequire(import.meta.url)(path.join(ROOT, 'games/trap-card-baseball/engine.js'));
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };

// ---- engine ----
ok(WB.CARDS.length >= 50 && WB.CARDS.filter((c) => c.tier === 4).length >= 10 && new Set(WB.CARDS.map((c) => c.id)).size === WB.CARDS.length,
  `deck: ${WB.CARDS.length} unique cards, ${WB.CARDS.filter((c) => c.tier === 4).length} legendary`);
const g0 = WB.newGame({ away: 0, home: 1, diff: 'pro', innings: 3 });
ok(g0.hands.every((h) => h.length === 5 && new Set(h).size === 5), 'each side is dealt 5 different cards');

let games = 0, runs = 0, decided = 0, outs3 = true, cardsUsed = 0, err = '';
const res = {};
try {
  for (let i = 0; i < 150; i++) {
    const g = WB.newGame({ away: i % 6, home: (i + 1) % 6, diff: ['rookie', 'pro', 'ace'][i % 3], innings: 3 });
    for (let guard = 0; !g.over && guard < 3000; guard++) {
      for (const s of [0, 1]) { const c = WB.cpuCard(g, s); if (c && WB.playCard(g, s, c.id, c.choice)) cardsUsed++; }
      if (g.over) break;
      const p = WB.pitch(g, WB.cpuPitch(g)), pl = WB.resolve(g, p, WB.cpuSwing(g, p));
      if (pl.pend) { WB.decide(g, pl, { go: WB.cpuGo(g), to: WB.cpuThrow(g) }); decided++; if (pl.pend || !pl.res) outs3 = false; }
      if (g.outs > 2) outs3 = false;
      res[pl.res] = (res[pl.res] || 0) + 1;
    }
    games += g.over ? 1 : 0; runs += g.score[0] + g.score[1];
  }
} catch (e) { err = e.stack; }
ok(!err && games === 150, `150 CPU games with cards finish without errors${err ? ': ' + err : ''}`);
ok(decided > 100 && outs3, `${decided} fielded balls were decided, never more than 2 outs standing`);
ok(runs / games / 2 > 0.3 && runs / games / 2 < 4, `runs per team per 3-inning game: ${(runs / games / 2).toFixed(2)}; cards played per game ${(cardsUsed / games).toFixed(1)}`);
ok(['DP', 'FC', 'GO', '1B'].every((r) => res[r]), `results include DP/FC/GO/1B: ${Object.entries(res).map(([k, v]) => k + ':' + v).join(' ')}`);

// a two-on, nobody-out grounder to second: throwing to 2nd turns two, throwing home gets nobody (runners were never forced home)
const ground = () => { const g = WB.newGame({ away: 0, home: 1, diff: 'ace', innings: 3, hands: [[], []] }); g.bases = [1, 1, 0]; g.pend = { k: '2B', t: 1.0, at: [8, -32], of: false, inf: true, sp: 1, thr: 30, runs0: 0 }; return g; };
let g = ground(), pl = { run: [], thr: [] }; WB.decide(g, pl, { go: 0, to: 2 });
ok(pl.res === 'DP' && g.outs === 2, `grounder with runners on 1st and 2nd, throw to 2nd: ${pl.res}, ${g.outs} outs`);
g = ground(); pl = { run: [], thr: [] }; WB.decide(g, pl, { go: 0, to: 4 });
ok(g.outs === 0 && pl.res === 'FC', `same grounder, throw home with no force there (fielder's choice, nobody out): ${pl.res}, ${g.outs} outs`);
// a single to center with a runner on 1st: running for 3rd into a throw to 3rd can get him; holding at 2nd is safe
const single = () => { const g = WB.newGame({ away: 0, home: 1, diff: 'ace', innings: 3, hands: [[], []] }); g.bases = [1, 0, 0]; g.pend = { k: 'CF', t: 2.6, at: [0, -70], of: true, inf: false, sp: 1, thr: 32, runs0: 0 }; return g; };
const hold = WB.plan(single(), 0), go = WB.plan(single(), 1);
ok(JSON.stringify(hold) !== JSON.stringify(go) && go.some((r, i) => r.to > hold[i].to), `RUN takes an extra base over HOLD: hold ${hold.map((r) => r.from + '>' + r.to)} go ${go.map((r) => r.from + '>' + r.to)}`);
g = single(); pl = { run: [], thr: [] }; WB.decide(g, pl, { go: 0, to: 3 });
ok(g.outs === 0 && pl.res === '1B', `holding on a single: ${pl.res}, ${g.outs} outs`);

// ---- page ----
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, 'games', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 640, height: 400 } }), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
await page.goto(`http://localhost:${server.address().port}/trap-card-baseball/?lang=en`);
await page.waitForFunction(() => window.tcb);
const wait = (fn, ms = 20000) => page.waitForFunction(fn, null, { timeout: ms, polling: 50 }).then(() => true, () => false);

// batting vs CPU: card time first, and the pitch waits for it
await page.evaluate(() => tcb.startCpu());
ok(await wait(() => tcb.M.phase === 'ready'), 'a CPU match reaches the first pitch');
const ct = await page.evaluate(() => ({ cw: tcb.M.cw, shown: !document.getElementById('cardTime').hidden, t: performance.now() }));
ok(ct.cw >= 3 && ct.shown, `a human batter with cards gets ${ct.cw}s of CARD TIME on screen`);
await wait(() => tcb.M.phase === 'pitch');
const waited = await page.evaluate((t) => performance.now() - t, ct.t);
ok(waited >= ct.cw * 1000 - 300, `the CPU pitch came after the card time (${(waited / 1000).toFixed(1)}s)`);

// reading a card and the pause screen both stop the game: the CPU must not pitch meanwhile
const still = async (label, open, close) => {
  await page.evaluate(() => { tcb.quit(); tcb.startCpu(); });
  await wait(() => tcb.M.phase === 'ready');
  await page.evaluate(open);
  await page.waitForTimeout(6500);
  const s = await page.evaluate(() => ({ ph: tcb.M.phase, paused: tcb.M.paused }));
  ok(s.ph === 'ready' && s.paused, `${label}: nothing is pitched while it is open (6.5s, phase ${s.ph}, paused ${s.paused})`);
  await page.evaluate(close);
  ok(await wait(() => tcb.M.phase === 'pitch', 12000), `${label}: the game goes on after closing it`);
};
await still('reading a card', () => document.querySelector('#hand .card').click(), () => document.getElementById('cardClose').click());
await still('the pause screen', () => document.getElementById('pauseBtn').click(), () => document.getElementById('resumeBtn').click());

// fielding vs CPU: runners on 1st and 2nd; when a grounder is fielded the base diamond appears and the click decides the play
await page.evaluate(() => {
  tcb.quit(); const g = tcb.WB.newGame({ away: 2, home: 0, diff: 'ace', names: ['CPU', 'Me'], innings: 3 });
  tcb.startMatch({ mode: 'cpu', me: 1, g, names: ['CPU', 'Me'] });
  window.__bot = setInterval(() => { const M = tcb.M; if (M.phase === 'ready' && !M.__pp) { M.g.bases = [1, 1, 0]; M.__pp = 1; tcb.ctl.aim.x = 0; tcb.ctl.aim.y = 0; tcb.pressPitch(); setTimeout(() => { tcb.pressPitch(); M.__pp = 0; }, 450); } }, 100);
});
const sawThrow = await wait(() => tcb.M.play && tcb.M.play.pend && !document.getElementById('decThrow').hidden, 120000);
ok(sawThrow, 'a fielded grounder shows the throw-to-base diamond');
if (sawThrow) {
  const dots = await page.evaluate(() => document.querySelectorAll('#decMap circle[fill="#3d8bff"]').length);
  ok(dots === 3, `the choice shows a map with the batter and both runners (${dots} runner dots) and the ball`);
  await page.evaluate(() => document.querySelector('#decThrow [data-to="2"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  ok(await wait(() => tcb.M.play && !tcb.M.play.pend), 'clicking 2B decides the play');
  const d = await page.evaluate(() => ({ dec: tcb.M.play.dec, res: tcb.M.play.res }));
  ok(d.dec && d.dec.to === 2, `the throw went to 2nd: ${JSON.stringify(d)}`);
}
await page.evaluate(() => clearInterval(window.__bot));
ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);
