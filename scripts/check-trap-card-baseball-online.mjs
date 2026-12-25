// Online check for Trap Card Baseball: `node scripts/check-trap-card-baseball-online.mjs`. Two pages play each other through a relay that stands in for the
// WebRTC data channel (no Firestore room). Bots pitch, swing and make the throw / run choices on both sides; the guest's game
// state must match the host's after every pitch, the guest's choices must reach the host, and the pitch must wait out a batter's card time.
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
const browser = await chromium.launch({ args: process.platform === 'darwin' ? ['--headless=new', '--use-angle=metal', '--enable-gpu'] : [] }), errors = [];
const pages = await Promise.all([0, 1].map(async (i) => {
  const p = await browser.newPage({ viewport: { width: 480, height: 300 } });
  p.on('pageerror', (e) => errors.push(`[${i ? 'guest' : 'host'}] ${e.message} ${(e.stack || '').split('\n').slice(1, 4).join(' | ')}`));
  await p.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
  await p.goto(`http://localhost:${server.address().port}/trap-card-baseball/?lang=en`);
  await p.waitForFunction(() => window.tcb);
  return p;
}));
// software WebGL is slow here, so the bots swing straight through the host's entry points instead of timing a tap
// relay: what one page sends lands in the other's onNet
await Promise.all(pages.map((p, i) => p.exposeFunction('__send', (s) => pages[1 - i].evaluate((s) => tcb.onNet(JSON.parse(s)), s).catch(() => {}))));
await Promise.all(pages.map((p, i) => p.evaluate((host) => {
  Object.assign(tcb.net, { on: true, host, code: 'TEST1', peer: { r: { readyState: 'open', send: (s) => window.__send(s) } } });
  window.__log = { mine: [], cw: [], plays: [], base: [] };
  const W = tcb.WB;
  setInterval(() => { // the bot: pitch, swing, play a card in card time, answer the throw / run question
    const M = tcb.M; if (!M || M.mode !== 'online') return;
    if (host && M.phase === 'ready' && !M.g.bases[0] && !M.__seed) { M.__seed = 1; M.g.bases = [1, 1, 0]; } // runners on so decisions come up often
    if (M.phase !== 'ready') M.__seed = 0;
    const bat = W.batSide(M.g) === M.me;
    const pd = (q) => { const x = document.querySelector(q); if (x) { x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.__log.base.push(q); } };
    if (M.phase === 'ready' && bat && !M.__stl) { M.__stl = 1; M.__ks = (M.__ks || 0) + 1; if (M.__ks % 2) pd('#baseCtl [data-steal]'); } // every other at-bat, send a runner
    if (M.phase !== 'ready') M.__stl = 0;
    if (M.phase === 'ready' && !bat && !M.__pp && !M.__pko) { M.__pko = 1; M.__kp = (M.__kp || 0) + 1; if (M.__kp % 3 === 1) { pd('#baseCtl [data-pk]'); return; } } // every third pitch, check a base first
    if (M.phase === 'pitch') M.__pko = 0;
    if (M.phase === 'ready' && !bat && !M.__pp) { M.__pp = 1; tcb.ctl.aim.x = 0; tcb.ctl.aim.y = 0; tcb.pressPitch(); setTimeout(() => { tcb.pressPitch(); }, 450); setTimeout(() => (M.__pp = 0), 1500); }
    if (M.phase === 'ready' && bat && M.cw && !M.__cwSeen) { M.__cwSeen = 1; window.__log.cw.push({ cw: M.cw, at: performance.now() }); }
    if (M.phase === 'pitch') M.__cwSeen = 0;
    if (M.phase === 'pitch' && bat && M.__done !== M.p && M.pa) { M.__done = M.p; const lg = window.__log.cw.at(-1); if (lg && !lg.go) lg.go = performance.now(); const sw = { sw: true, dt: 0.01, cx: M.p.ex, cy: M.p.ey + 0.06, h: 1 }; // perfect contact, skipping the (slow, software-rendered) timing
      setTimeout(() => (host ? tcb.hostSwing(sw) : tcb.net.peer.r.send(JSON.stringify({ k: 'sw', sw }))), 900); }
    if (M.play && M.play.pend && !M.decSent && !document.getElementById('decide').hidden) {
      const b = [...document.querySelectorAll('#decide [data-go], #decide [data-to]')].filter((x) => x.offsetParent);
      if (b.length) { const x = b[Math.random() * b.length | 0]; const d = x.dataset.go !== undefined ? { go: +x.dataset.go } : { to: +x.dataset.to }; window.__log.mine.push(d); x.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }
    }
  }, 40);
}, i === 0)));
await Promise.all(pages.map((p, i) => p.evaluate((i) => tcb.onNet({ k: 'hi', name: i ? 'Host' : 'Guest', team: i ? 1 : 3 }), i)));

const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const snap = (p) => p.evaluate(() => { const M = tcb.M; if (!M) return null; const g = M.g; return { ph: M.phase, n: g.log.length, k: JSON.stringify([g.score, g.outs, 0, g.inn, g.half, g.balls, g.strikes, g.used, g.hands, g.log, g.over]), dec: M.play?.dec || null }; });
let compared = 0, mismatch = 0;
const t0 = Date.now();
while (Date.now() - t0 < 150e3) {
  await new Promise((r) => setTimeout(r, 300));
  const [a, b] = await Promise.all(pages.map(snap));
  if (!a || !b) continue;
  const quiet = (x) => ['ready', 'sent'].includes(x.ph);
  // bases left out: the host bot seeds runners before each pitch
  if (quiet(a) && quiet(b) && a.n === b.n) { compared++; if (a.k !== b.k) { mismatch++; console.log('desync\n host ', a.k, '\n guest', b.k); } }
  if (JSON.parse(a.k)[10]) break;
}
const logs = await Promise.all(pages.map((p) => p.evaluate(() => window.__log)));
const hostDecs = await pages[0].evaluate(() => tcb.M.g.log.filter((r) => ['DP', 'FC', 'TO', 'GO', '1B', '2B', '3B'].includes(r)).length);
ok(compared >= 8 && mismatch === 0, `guest state matches the host at ${compared} quiet moments (${mismatch} mismatches)`);
ok(logs[1].mine.length > 0, `the guest made ${logs[1].mine.length} throw/run choices (host ${logs[0].mine.length}); balls in play ${hostDecs}`);
const cw = logs.flatMap((l) => l.cw).filter((c) => c.go);
ok(cw.length > 0 && cw.every((c) => c.go - c.at >= c.cw * 1000 - 400 /* the guest hears 'ready' a relay hop late */), `pitches wait out the batter's card time: ${cw.map((c) => ((c.go - c.at) / 1000).toFixed(1) + '/' + c.cw + 's').join(' ')}`);
const base = logs.map((l) => l.base), hostLog = await pages[0].evaluate(() => tcb.M.g.log);
ok(base.flat().some((q) => /steal/.test(q)) && hostLog.some((r) => /^pk$/i.test(r)), `steals and pickoffs were played online (host ${base[0].length}, guest ${base[1].length} presses; pickoffs in the log ${hostLog.filter((r) => /^pk$/i.test(r)).length})`);
ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
await browser.close(); server.close(); process.exit(fails.length ? 1 : 0);
