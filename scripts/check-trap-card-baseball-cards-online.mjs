// Online trap-card check for Trap Card Baseball: `node scripts/check-trap-card-baseball-cards-online.mjs`.
// Two pages play through a relay (no Firestore). Every one of the 50 cards is played once, half by the host and half by the
// guest, through the real hand -> card -> PLAY buttons. For each: the host takes it, both games agree afterwards, the
// opponent sees the TRAP CARD popup, and the next pitch carries the same effects on both screens.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, 'games', decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number); // `2/4` plays the second quarter of the cards, so four can run side by side
const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--headless=new', '--use-angle=metal', '--enable-gpu'] : [] }), errors = [];
const pages = await Promise.all([0, 1].map(async (i) => {
  const p = await browser.newPage({ viewport: { width: 480, height: 300 } });
  p.on('pageerror', (e) => errors.push(`[${i ? 'guest' : 'host'}] ${e.message}`));
  await p.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
  await p.goto(`http://localhost:${server.address().port}/trap-card-baseball/?lang=en`);
  await p.waitForFunction(() => window.tcb);
  return p;
}));
const [host, guest] = pages;
await Promise.all(pages.map((p, i) => p.exposeFunction('__send', (s) => pages[1 - i].evaluate((s) => tcb.onNet(JSON.parse(s)), s).catch(() => {}))));
await Promise.all(pages.map((p, i) => p.evaluate((h) => Object.assign(tcb.net, { on: true, host: h, code: 'TEST1', peer: { r: { readyState: 'open', send: (s) => window.__send(s) } } }), i === 0)));
await Promise.all(pages.map((p, i) => p.evaluate((i) => tcb.onNet({ k: 'hi', name: i ? 'Host' : 'Guest', team: i ? 1 : 3 }), i)));

const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const until = (p, fn, arg, ms = 8000) => p.waitForFunction(fn, arg, { timeout: ms, polling: 50 }).then(() => true, () => false);
const state = (p) => p.evaluate(() => { const g = tcb.M.g; return JSON.stringify([g.hands, g.fx, g.bases, g.score, g.outs, g.balls, g.strikes, g.used, g.scout, g.ord, g.half, g.inn, g.over, g.stam]); });
ok(await until(host, () => tcb.M && tcb.M.mode === 'online', undefined, 30000) && await until(guest, () => tcb.M && tcb.M.mode === 'online', undefined, 30000), 'an online match starts on both pages');
const hostMe = await host.evaluate(() => tcb.M.me);
const ids = await host.evaluate(() => tcb.WB.CARDS.map((c) => c.id));

// each page writes down every card popup as it opens, so a slow computer can't make us miss one that has already closed
await Promise.all(pages.map((p) => p.evaluate(() => { window.__pops = []; const el = document.getElementById('trap');
  new MutationObserver(() => { if (!el.hidden) window.__pops.push({ text: el.textContent, stopped: tcb.M.paused === 'trap' && !!tcb.M.holdAt }); }).observe(el, { attributes: true, attributeFilter: ['hidden'], childList: true }); })));

let played = 0;
const mine = [...ids.entries()].filter(([n]) => (n >> 1) % parts === part - 1); // pairs, so host and guest both play in every part
for (const [n, id] of mine) {
  const actor = n % 2 ? guest : host, other = actor === host ? guest : host, s = actor === host ? hostMe : 1 - hostMe;
  // on the host: a fresh at-bat where side s can play this card (try a few situations and both halves)
  const setup = await host.evaluate(({ id, s }) => {
    const W = tcb.WB, M = tcb.M, g = M.g;
    for (const t of M.timers) clearTimeout(t.id);
    const others = W.CARDS.map((c) => c.id).filter((x) => x !== id);
    const spots = [[[1, 1, 0], 1, 1, 1], [[0, 0, 0], 0, 0, 0], [[1, 1, 1], 0, 3, 2], [[0, 1, 0], 2, 0, 2], [[1, 0, 1], 1, 2, 0]];
    // extra: a tired pitcher, runs already in this inning, an effect of the opponent's in play and a pitch to rewind
    for (const extra of [0, 1]) for (const half of [0, 1]) for (const [bases, outs, balls, strikes] of spots) {
      Object.assign(g, { half, inn: 1, bases: [...bases], outs, balls, strikes, score: [1, 1], over: 0, winner: -1, fx: extra ? { wob: { by: 1 - s, scope: 'ab' } } : {}, pend: null, steal: 0, pk: 0, used: [0, 0], scout: [0, 0], stam: extra ? [60, 60] : [100, 100], halfRuns: extra });
      g.prev = extra ? W.snap(g) : null;
      g.hands[s] = [id, ...others.slice(0, 4)]; g.hands[1 - s] = others.slice(10, 15);
      if (!W.canPlay(g, s, id)) { tcb.hostReady(); return { half, bases }; }
    }
    return null;
  }, { id, s });
  if (!setup) { ok(false, `${id}: no situation lets side ${s} play it`); continue; }
  const synced = await until(guest, (k) => tcb.M.phase === 'ready' && JSON.stringify(tcb.M.g.hands) === k, JSON.stringify(await host.evaluate(() => tcb.M.g.hands)));
  if (!synced) { ok(false, `${id}: the guest never got the new at-bat`); continue; }
  // play it through the UI on the actor's page
  await Promise.all(pages.map((p) => p.evaluate(() => { window.__pops = []; })));
  const clicked = await actor.evaluate((id) => {
    const b = document.querySelector(`#hand .card[data-id="${id}"]`); if (!b) return 'no card in hand';
    b.click(); const c = document.querySelector('#cardBox [data-c]'); if (!c) return 'card shows: ' + document.getElementById('cardBox').textContent.slice(-60);
    c.click(); return '';
  }, id);
  if (clicked) { ok(false, `${id} (${actor === host ? 'host' : 'guest'}): ${clicked}`); continue; }
  const name = await host.evaluate((id) => tcb.WB.CARD[id].en[0], id);
  const took = await until(host, (id) => tcb.M.g.lastCard && tcb.M.g.lastCard.id === id && !tcb.M.g.hands[tcb.M.g.lastCard.s].includes(id) && tcb.M.g.used[tcb.M.g.lastCard.s], id, 4000)
    || await until(host, (id) => tcb.M.g.lastCard && tcb.M.g.lastCard.id === id, id, 100); // some cards (Rewind) reset the at-bat
  const seen = await until(other, (name) => __pops.some((q) => q.text.includes(name)), name);
  const mineLabel = await until(actor, (name) => __pops.some((q) => q.text.includes(name) && /You played it/.test(q.text)), name);
  const stopped = (await Promise.all(pages.map((p) => p.evaluate((name) => __pops.some((q) => q.text.includes(name)) && __pops.every((q) => q.stopped), name)))).every(Boolean); // the game stops on both screens
  await until(guest, (id) => tcb.M.g.lastCard && tcb.M.g.lastCard.id === id, id, 4000);
  const [a, b] = [await state(host), await state(guest)];
  // the next pitch: same effects on both screens, and the same state after it
  let pitchOk = true, after = true;
  if (!(await host.evaluate(() => tcb.M.g.over)) && await until(host, () => tcb.M.phase === 'ready', null, 3000)) {
    const hostPitches = await host.evaluate(() => tcb.WB.fldSide(tcb.M.g) === tcb.M.me);
    const inp = { type: 'FB', q: 0.85, ax: 0.2, ay: 0.1 };
    if (hostPitches) await host.evaluate((inp) => tcb.hostPitch(inp), inp); else await guest.evaluate((inp) => tcb.net.peer.r.send(JSON.stringify({ k: 'pi', inp })), inp);
    const both = await until(host, () => tcb.M.p && ['pitch', 'await', 'play'].includes(tcb.M.phase), null, 9000) && await until(guest, () => tcb.M.p && ['pitch', 'await', 'play'].includes(tcb.M.phase), null, 6000);
    const [pa, pb] = await Promise.all(pages.map((p) => p.evaluate(() => tcb.M.p ? JSON.stringify([tcb.M.p.fx, tcb.M.p.v, tcb.M.p.T, tcb.M.p.strike]) : "no pitch in " + tcb.M.phase)));
    pitchOk = both && pa === pb;
    // nobody swings: the batter's own screen takes the pitch; then both settle on the same state
    await until(host, () => tcb.M.phase === 'ready' || tcb.M.g.over || tcb.M.phase === 'over', null, 12000);
    await until(guest, (k) => tcb.M.g.log.length === k, await host.evaluate(() => tcb.M.g.log.length), 6000);
    await new Promise((r) => setTimeout(r, 300));
    after = (await state(host)) === (await state(guest));
  }
  const good = took && seen && stopped && mineLabel && a === b && pitchOk && after;
  if (good) played++;
  else ok(false, `${id} played by the ${actor === host ? 'host' : 'guest'}: taken ${took}, opponent saw it ${seen}, both stopped ${stopped}, actor's popup ${mineLabel}, states match ${a === b}, pitch effects match ${pitchOk}, match after the pitch ${after}${a === b ? '' : '\n host  ' + a + '\n guest ' + b}`);
}
ok(played === mine.length, `${played}/${mine.length} cards work online: taken by the host, shown to the opponent, same state on both screens, game stopped on both while it shows, same pitch effects`);
ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' / ') : ''));
await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);
