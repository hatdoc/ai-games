// Headless check for 불 좀 꺼줄래? (Lights Out, Please): `node scripts/check-lights-out-please.mjs`. Exits non-zero on failure.
// Steps the sim by hand: green tap turns the light off, early/late/teamfight/idle cost a life, three strikes end the run, the bot never misses.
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
const browser = await chromium.launch(), page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
await page.goto(`http://localhost:${server.address().port}/lights-out-please/`);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const r = await page.evaluate(() => {
  const out = {}, dt = 1 / 60, step = (s) => { for (let i = 0; i < s * 60; i++) lo.update(dt); };
  const until = (fn, max = 20) => { for (let i = 0; i < max * 60 && !fn(); i++) lo.update(dt); return fn(); };
  const gauge = () => lo.S.phase === 'gauge';

  lo.start(); until(gauge); lo.S.p = lo.S.z.c; lo.tap(); step(0.5);
  out.hit = { score: lo.S.score, lives: lo.S.lives, light: +lo.S.light.toFixed(2), hist: lo.S.hist.join('') };

  lo.start(); until(gauge); lo.S.p = 0.01; lo.tap();
  out.early = { lives: lo.S.lives, hist: lo.S.hist.join(''), blame: !!lo.S.blame };

  lo.start(); until(gauge); lo.S.z.red = { a: 0.1, b: 0.2 }; lo.S.p = 0.15; lo.tap();
  out.fight = { lives: lo.S.lives, hist: lo.S.hist.join('') };

  lo.start(); step(30);
  out.idle = { over: lo.S.over, hist: lo.S.hist.join(''), card: !document.getElementById('over').hidden, quote: document.getElementById('oQuote').textContent };

  lo.start(); until(gauge); lo.S.p = 0.01; lo.tap(); lo.update(0.2);
  out.flip = +lo.S.light.toFixed(2);

  lo.start(false, 'shh'); until(gauge); lo.S.p = lo.S.z.c; lo.tap(); step(0.3);
  out.shh = { score: lo.S.score, mode: lo.S.mode, quiet: +lo.S.noise.toFixed(2), board: lo.S.M.board };
  lo.start(false, 'shh'); until(gauge); lo.S.z.red = { a: 0.1, b: 0.2 }; lo.S.p = 0.15; lo.tap();
  out.shhFans = { lives: lo.S.lives, blame: lo.S.blame[0] };

  lo.start(false, 'lights'); lo.S.bot = true; step(120);
  out.bot = { over: lo.S.over, lives: lo.S.lives, round: lo.S.round, stars: lo.S.stars, bad: lo.S.hist.filter((h) => !'PGW'.includes(h)).length };
  return out;
});
ok(r.hit.score === 100 && r.hit.lives === 3 && r.hit.light < 0.1 && r.hit.hist === 'P', `a perfect tap turns the light off and scores (${JSON.stringify(r.hit)})`);
ok(r.early.lives === 2 && r.early.hist === 'E' && r.early.blame, `an early tap costs a life and he turns around (${JSON.stringify(r.early)})`);
ok(r.fight.lives === 2 && r.fight.hist === 'F', `tapping mid-teamfight costs a life (${JSON.stringify(r.fight)})`);
ok(r.idle.over && r.idle.hist === 'SSS' && r.idle.card && r.idle.quote.length > 4, `never tapping ends the run with a blame card (${JSON.stringify(r.idle)})`);
ok(!r.bot.over && r.bot.lives === 3 && r.bot.bad === 0 && r.bot.round > 40 && r.bot.stars > 3, `a perfect bot survives 2 minutes (${JSON.stringify(r.bot)})`);
ok(r.flip < 0.1, `a wrong tap still flips the light off (${r.flip})`);
ok(r.shh.score === 100 && r.shh.mode === 'shh' && r.shh.quiet < 0.2 && r.shh.board === 'lights-out-please_shh', `shh mode: a green tap silences the crowd on its own board (${JSON.stringify(r.shh)})`);
ok(r.shhFans.lives === 2, `shh mode: shushing T1 fans costs a life (${JSON.stringify(r.shhFans)})`);
ok(!errors.length, `no page errors ${errors.join(' | ')}`);

await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
