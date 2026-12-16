// Headless check for Trap Card Baseball: `node scripts/check-trap-card-baseball.mjs`. Exits non-zero on failure.
// Engine: the deck, whole CPU-vs-CPU games with cards, the fielder's throw / runner's run-or-hold choice. Page: a match starts with no
// errors, a human batter gets card time before the pitch, the throw diamond and RUN/STOP buttons show up and decide the play.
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

let games = 0, runs = 0, decided = 0, outs3 = true, cardsUsed = 0, err = '', steals = 0, pickoffs = 0;
const res = {};
try {
  for (let i = 0; i < 150; i++) {
    const g = WB.newGame({ away: i % 6, home: (i + 1) % 6, diff: ['rookie', 'pro', 'ace'][i % 3], innings: 3 });
    for (let guard = 0; !g.over && guard < 3000; guard++) {
      for (const s of [0, 1]) { const c = WB.cpuCard(g, s); if (c && WB.playCard(g, s, c.id, c.choice)) cardsUsed++; }
      if (g.over) break;
      const st = WB.cpuSteal(g); if (st) WB.setSteal(g, st);
      const pk = WB.cpuPickoff(g); if (pk) { WB.pickoff(g, pk); pickoffs++; if (g.outs > 2) outs3 = false; continue; }
      const p = WB.pitch(g, WB.cpuPitch(g)), pl = WB.resolve(g, p, WB.cpuSwing(g, p));
      if (pl.steal) steals++;
      if (pl.pend) { WB.decide(g, pl, { go: WB.cpuGo(g), to: WB.cpuThrow(g) }); decided++; if (pl.pend || !pl.res) outs3 = false; }
      if (g.outs > 2 && !g.over) outs3 = false; // a walk-off run can score before the third out on the same play
      res[pl.res] = (res[pl.res] || 0) + 1;
    }
    games += g.over ? 1 : 0; runs += g.score[0] + g.score[1];
  }
} catch (e) { err = e.stack; }
ok(!err && games === 150, `150 CPU games with cards finish without errors${err ? ': ' + err : ''}`);
ok(steals > 50 && pickoffs > 50, `CPU games use steals (${steals} thrown on) and pickoffs (${pickoffs})`);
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

// the odds on the RUN button are the real ones: thrown at, the runner is safe that often; thrown elsewhere, always. And RUN isn't a trap vs the CPU
const ch = WB.choices(single()).run[0];
const tryRun = (to) => { const g = single(), pl = { run: [], thr: [] }; WB.decide(g, pl, { go: 1, to: to || WB.cpuThrow(g) }); return !pl.outs; };
const rate = (to) => { let k = 0; for (let i = 0; i < 6000; i++) k += tryRun(to) ? 1 : 0; return k / 6000; };
const at3 = rate(ch.to), at4 = rate(4), cpuT = rate(0);
ok(ch.safe >= 0.2 && ch.safe <= 0.9 && Math.abs(at3 - ch.safe) < 0.03 && at4 === 1 && cpuT >= ch.safe - 0.03, `RUN odds shown ${(ch.safe * 100).toFixed(0)}%: safe ${(at3 * 100).toFixed(0)}% when thrown at, ${at4 * 100}% when not, ${(cpuT * 100).toFixed(0)}% vs the CPU`);

// steals and pickoffs
const odds = (n, fn) => { let k = 0; for (let i = 0; i < n; i++) k += fn() ? 1 : 0; return k / n; };
const on1 = () => { const g = WB.newGame({ away: 0, home: 1, innings: 3, hands: [[], []] }); g.bases = [1, 0, 0]; return g; };
const stealOk = odds(3000, () => { const g = on1(); WB.setSteal(g, 1); const pl = WB.resolve(g, WB.pitch(g, { type: 'FB', q: 0.8 }), { sw: false }); return pl.steal && pl.steal.ok && g.bases[1] && !g.bases[0]; });
ok(stealOk > 0.45 && stealOk < 0.8, `steal of 2nd on a taken fastball succeeds ${(stealOk * 100).toFixed(0)}% of the time`);
const caught = odds(3000, () => { const g = on1(); WB.setSteal(g, 1); return WB.pickoff(g, 1).out; }), idle = odds(3000, () => WB.pickoff(on1(), 1).out);
ok(caught > 0.6 && idle < 0.1, `a pickoff gets a runner who is going ${(caught * 100).toFixed(0)}%, one who isn't ${(idle * 100).toFixed(0)}%`);
g = on1(); WB.pickoff(g, 1); WB.pickoff(g, 1); WB.pickoff(g, 1);
ok(g.bases[0] === 0 || WB.pickoff(g, 1) === null, 'only 3 pickoff throws per at-bat');
g = on1(); g.outs = 2; g.strikes = 2; g.inn = 3; g.half = 0; g.score = [0, 0]; WB.setSteal(g, 1);
pl = WB.resolve(g, { ...WB.pitch(g, { type: 'FB', q: 1, ax: 0, ay: 0 }), strike: true }, { sw: false });
ok(pl.res === 'K' && !pl.steal && g.half === 1 && g.outs === 0, `strike three ends the inning: the steal doesn't carry over (${pl.res}, half ${g.half}, bases ${g.bases})`);
g = on1(); WB.setSteal(g, 1); pl = WB.resolve(g, WB.pitch(g, { type: 'FB', q: 1 }), { sw: true, dt: 0, cx: 0, cy: 0 });
ok(!pl.steal, `a swing that is fouled or put in play cancels the steal (${pl.res})`);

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
await page.evaluate(() => { for (let i = 0; i < 50; i++) { tcb.startCpu(); const M = tcb.M; if (WB.batSide(M.g) === M.me && M.g.hands[M.me].some((id) => !WB.canPlay(M.g, M.me, id))) return; tcb.quit(); } }); // a hand with something to play at bat
ok(await wait(() => tcb.M.phase === 'ready'), 'a CPU match reaches the first pitch');
const ct = await page.evaluate(() => ({ cw: tcb.M.cw, shown: !document.getElementById('cardTime').hidden, t: performance.now() }));
ok(ct.cw >= 3 && ct.shown, `a human batter with cards gets ${ct.cw}s of CARD TIME on screen`);
await wait(() => tcb.M.phase === 'pitch');
const waited = await page.evaluate(() => tcb.M.pa.t0 - tcb.M.readyAt); // on the game's own clock
ok(waited >= ct.cw * 1000 - 60, `the CPU pitch came after the card time (${(waited / 1000).toFixed(1)}s)`);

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

// a card played by the CPU stops everything while it covers the field; a tap goes on, and only then does the pitch come
await page.evaluate(() => { tcb.quit(); const g = tcb.WB.newGame({ away: 0, home: 2, diff: 'pro', names: ['Me', 'CPU'], innings: 3 }); g.hands = [[], ['heater', 'fog']]; g.hands[1] = g.hands[1].filter((id) => tcb.WB.CARD[id]); tcb.startMatch({ mode: 'cpu', me: 0, g, names: ['Me', 'CPU'] }); });
await wait(() => tcb.M.phase === 'ready');
const card = await page.evaluate(() => new Promise((done) => { // watched from inside the page: it stays up on its own, and nothing moves meanwhile
  const M = tcb.M, el = document.getElementById('trap'), t0 = performance.now(); let moved = 0;
  tcb.hostCard(1, M.g.hands[1].find((id) => !tcb.WB.canPlay(M.g, 1, id)));
  const iv = setInterval(() => { const t = performance.now() - t0; if (!el.hidden && (M.phase !== 'ready' || M.paused !== 'trap')) moved++; if (el.hidden || t > 2000) { clearInterval(iv); done({ up: !el.hidden, t: Math.round(t), moved }); } }, 50);
}));
ok(card.up && !card.moved, `the CPU's card stops the game while it's on screen (${JSON.stringify(card)})`);
await page.evaluate(() => document.getElementById('trap').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
ok(await page.evaluate(() => document.getElementById('trap').hidden && !tcb.M.paused), 'a tap closes it and the game goes on');
ok(await wait(() => tcb.M.phase === 'pitch', 8000) && await page.evaluate(() => document.getElementById('trap').hidden), 'the pitch comes with nothing over the field');

// RUN / STOP: no time limit vs the CPU, the odds are on the button, and RUN decides the play
const runSetup = () => page.evaluate(() => {
  tcb.quit(); const W = tcb.WB, g = W.newGame({ away: 0, home: 2, diff: 'pro', names: ['Me', 'CPU'], innings: 3, hands: [[], []] });
  tcb.startMatch({ mode: 'cpu', me: 0, g, names: ['Me', 'CPU'] });
  window.__bot = setInterval(() => { const M = tcb.M; if (!M) return; if (M.phase === 'ready') { M.g.outs = 0; M.g.bases = [1, 0, 0]; } if (M.phase === 'pitch' && M.p && M.__d !== M.p) { M.__d = M.p; setTimeout(() => tcb.M === M && M.phase === 'pitch' && tcb.hostSwing({ sw: true, dt: 0.012, cx: M.p.ex, cy: M.p.ey + 0.05, h: 1 }), 300); } }, 60);
});
await runSetup();
const sawRun = await wait(() => tcb.M.play && tcb.M.play.pend && !document.getElementById('decide').hidden && !document.getElementById('decRun').hidden, 150000);
ok(sawRun, 'a hit with a real chance asks RUN or STOP');
if (sawRun) {
  const b = await page.evaluate(() => [...document.querySelectorAll('#decRun button')].map((x) => x.textContent));
  ok(/RUN.*\d+%/.test(b[0]) && /STOP/.test(b[1]), `the buttons say what happens: ${b.join(' | ')}`);
  await page.waitForTimeout(7000);
  ok(await page.evaluate(() => !!tcb.M.play?.pend && !document.getElementById('decRun').hidden), 'vs the CPU it waits for you (7s later it still asks)');
  await page.evaluate(() => { window.__pl = tcb.M.play; }); // keep this play: the match may move on before we look
  await page.keyboard.press('r');
  const dec = await page.evaluate(() => ({ dec: __pl.dec, res: __pl.res, pend: __pl.pend, paused: tcb.M.paused, focus: document.activeElement?.tagName }));
  ok(dec.dec?.go === 1 && !dec.pend, `R runs: ${JSON.stringify(dec)}`);
}
await page.evaluate(() => clearInterval(window.__bot));

// fielding vs CPU: runners on 1st and 2nd; when a grounder is fielded the base diamond appears and the click decides the play
await page.evaluate(() => {
  tcb.quit(); const g = tcb.WB.newGame({ away: 2, home: 0, diff: 'ace', names: ['CPU', 'Me'], innings: 3 });
  tcb.startMatch({ mode: 'cpu', me: 1, g, names: ['CPU', 'Me'] });
  window.__bot = setInterval(() => { const M = tcb.M; if (M.phase === 'ready' && !M.__pp) { M.g.bases = [1, 1, 0]; M.g.outs = 0; M.__pp = 1; tcb.ctl.aim.x = 0; tcb.ctl.aim.y = 0; tcb.pressPitch(); setTimeout(() => { tcb.pressPitch(); M.__pp = 0; }, 450); } }, 100);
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

// STEAL: batting with a runner on 1st, the button sends him on the pitch and the catcher throws when it's taken
const pd = (sel) => page.evaluate((q) => document.querySelector(q).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), sel);
await page.evaluate(() => { tcb.quit(); const g = tcb.WB.newGame({ away: 0, home: 2, diff: 'pro', names: ['Me', 'CPU'], innings: 3 }); g.bases = [1, 0, 0]; g.pk = 3; /* no CPU pickoff first */ tcb.startMatch({ mode: 'cpu', me: 0, g, names: ['Me', 'CPU'] }); });
await wait(() => tcb.M.phase === 'ready');
ok(await wait(() => !document.getElementById('baseCtl').hidden && document.querySelector('#baseCtl [data-steal="1"]'), 3000), 'batting with a runner on 1st shows STEAL 2B');
await pd('#baseCtl [data-steal="1"]');
const goingTxt = await page.evaluate(() => ({ st: tcb.M.g.steal, t: document.getElementById('baseCtl').textContent }));
ok(goingTxt.st === 1 && /Going/.test(goingTxt.t), `pressing it sends the runner (${goingTxt.t})`);
ok(await wait(() => tcb.M.phase === 'play' && tcb.M.play && tcb.M.play.kind === 'pitch', 20000), 'the pitch comes and is taken');
const stl = await page.evaluate(() => ({ steal: tcb.M.play.steal, res: tcb.M.play.res }));
ok(stl.steal || stl.res === 'BB', `the catcher throws on the steal: ${JSON.stringify(stl)}`);
await wait(() => tcb.M.phase === 'ready');
const after = await page.evaluate(() => tcb.M.v.bases.join(''));
ok(stl.res === 'BB' || (stl.steal.ok ? after.startsWith('01') : after.startsWith('0')), `bases after the steal: ${after}`);

// CHECK: pitching with a runner on 1st, the pickoff throw happens and uses one of the 3 checks
await page.evaluate(() => { tcb.quit(); const g = tcb.WB.newGame({ away: 2, home: 0, diff: 'pro', names: ['CPU', 'Me'], innings: 3 }); g.bases = [1, 0, 0]; tcb.startMatch({ mode: 'cpu', me: 1, g, names: ['CPU', 'Me'] }); });
await wait(() => tcb.M.phase === 'ready');
ok(await wait(() => document.querySelector('#baseCtl [data-pk="1"]'), 3000), 'pitching with a runner on 1st shows CHECK 1B');
await pd('#baseCtl [data-pk="1"]');
ok(await wait(() => tcb.M.phase === 'pko', 2000), 'pressing it throws over');
ok(await wait(() => tcb.M.phase === 'ready', 6000), 'then the at-bat goes on');
const pkLeft = await page.evaluate(() => ({ pk: tcb.M.g.pk, btn: document.querySelector('#baseCtl [data-pk="1"] small')?.textContent, outs: tcb.M.g.outs }));
ok(pkLeft.pk === 1 && (pkLeft.btn === '2' || pkLeft.outs === 1), `one check used, two left: ${JSON.stringify(pkLeft)}`);
// phones: your cards, SWING / PITCH, the pitch types and the card-time bar never sit on each other or leave the screen, held upright or sideways
const hits = []; await page.close();
const p = await (await browser.newContext({ hasTouch: true })).newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.setDefaultTimeout(120000);
await p.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
for (const lang of ['en', 'ko']) { await p.goto(`http://localhost:${server.address().port}/trap-card-baseball/?lang=${lang}`); await p.waitForFunction(() => window.tcb);
for (const [w, h] of [[320, 568], [360, 640], [375, 667], [390, 664], [390, 844], [430, 932], [600, 960], [568, 320], [667, 375], [844, 390]]) for (const me of [0, 1]) {
  await p.setViewportSize({ width: w, height: h });
  await p.evaluate((me) => { if (tcb.M) tcb.quit(); const g = tcb.WB.newGame({ away: 0, home: 2, diff: 'pro', names: ['A', 'B'], innings: 3 }); tcb.startMatch({ mode: 'cpu', me, g, names: ['A', 'B'] }); }, me);
  await p.waitForFunction(() => tcb.M.phase === 'ready');
  const bad = await p.evaluate(() => {
    const ct = document.getElementById('cardTime'); ct.hidden = false; if (tcb.M.me) document.getElementById('ctLab').textContent = "🃏 Batter's card time"; // online the pitcher sees it too
    const els = [...document.querySelectorAll('#hand .card, #swingBtn, #pitchBtn, #types button, #cardTime, #rotate')].filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => [e.id || e.dataset.id || e.dataset.t, e.getBoundingClientRect()]).filter(([, r]) => r.width), out = [];
    els.forEach(([n, a], i) => { if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) out.push(n + ' off screen');
      for (const [m, b] of els.slice(i + 1)) if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(n + ' x ' + m); });
    return els.length < 7 ? ['controls missing'] : out;
  });
  if (process.env.SHOTS && lang === 'en') { if (me) await p.evaluate(() => tcb.pressPitch()); await p.waitForTimeout(250); await p.screenshot({ path: `${process.env.SHOTS}/bt-${w}x${h}-${me}.png` }); }
  if (bad.length) hits.push(`${w}x${h} ${me ? 'pitching' : 'batting'} ${lang}: ${bad.join(', ')}`);
} }
ok(!hits.length, `cards and buttons keep clear of each other on ten phone sizes${hits.length ? ':\n  ' + hits.join('\n  ') : ''}`);

ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);
