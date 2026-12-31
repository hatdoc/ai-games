// Headless check for 불 좀 꺼줄래? (Lights Out, Please): `node scripts/check-lights-out-please.mjs`. Exits non-zero on failure.
// Lights = reaction game (real request vs bait lines, teamfights); 쉿 = timing on a wobbling crowd meter. Steps the sim by hand.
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
await page.goto(`http://localhost:${server.address().port}/lights-out-please/`);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const r = await page.evaluate(() => {
  const out = {}, dt = 1 / 60, step = (s) => { for (let i = 0; i < s * 60; i++) lo.update(dt); };
  const until = (fn, max = 20) => { for (let i = 0; i < max * 60 && !fn(); i++) lo.update(dt); return fn(); };
  const real = () => { lo.S.z.fake = false; lo.S.z.fight = null; lo.S.z.line = lo.REAL[0]; };

  lo.start(false, 'lights'); real(); until(() => lo.S.cue); step(0.1); lo.tap(); lo.update(0.3);
  out.hit = { score: lo.S.score, lives: lo.S.lives, light: +lo.S.light.toFixed(2), hist: lo.S.hist.join('') };

  lo.start(false, 'lights'); real(); lo.update(0.1); lo.tap(); lo.update(0.3);
  out.early = { lives: lo.S.lives, hist: lo.S.hist.join(''), light: +lo.S.light.toFixed(2) };

  lo.start(false, 'lights'); real(); until(() => lo.S.phase === 'say'); lo.tap();
  out.typing = { hist: lo.S.hist.join('') };

  lo.start(false, 'lights'); lo.S.z.fight = { a: 0, b: 9 }; lo.S.z.wait = 10; lo.update(0.2); lo.tap();
  out.fight = { lives: lo.S.lives, hist: lo.S.hist.join('') };

  lo.start(false, 'lights'); lo.S.z.fake = true; lo.S.z.fight = null; lo.S.z.line = lo.FAKE[0]; until(() => lo.S.phase === 'say'); step(0.3); lo.tap();
  out.fake = { lives: lo.S.lives, hist: lo.S.hist.join('') };
  lo.start(false, 'lights'); lo.S.z.fake = true; lo.S.z.fight = null; lo.S.z.line = lo.FAKE[0]; until(() => lo.S.phase === 'result');
  out.read = { lives: lo.S.lives, hist: lo.S.hist.join(''), score: lo.S.score };

  lo.start(false, 'lights'); step(60);
  out.idle = { over: lo.S.over, slow: lo.S.hist.filter((h) => h === 'S').length, card: !document.getElementById('over').hidden };

  lo.start(false, 'shh'); lo.S.z.red = null; until(() => lo.S.phase === 'gauge' && Math.abs(lo.S.n - lo.S.z.c) < lo.S.z.w * 0.15); lo.tap(); step(0.3);
  out.shh = { score: lo.S.score, quiet: +lo.S.noise.toFixed(2), board: lo.S.M.board };
  lo.start(false, 'shh'); lo.S.z.red = { a: 0, b: 9 }; until(() => lo.S.phase === 'gauge'); lo.update(0.05); lo.tap();
  out.fans = { lives: lo.S.lives, hist: lo.S.hist.join('') };
  lo.start(false, 'shh'); lo.S.z.red = null; until(() => lo.S.phase === 'gauge'); lo.update(0.02); lo.tap();
  out.shhEarly = { hist: lo.S.hist.join('') };
  lo.start(false, 'shh'); step(30);
  out.shhIdle = { over: lo.S.over, hist: lo.S.hist.join('') };
  const wobbly = lo.noiseAt({ n0: 0.1, v: 0.5, A: 0.15, om: 6, ph: 0 }, 1) !== 0.1 + 0.5;

  for (const m of ['lights', 'shh']) {
    lo.start(false, m); lo.S.bot = true; step(150);
    out['bot_' + m] = { over: lo.S.over, lives: lo.S.lives, round: lo.S.round, stars: lo.S.stars, reads: lo.S.reads, bad: lo.S.hist.filter((h) => !'PGWR'.includes(h)).length };
  }
  out.wobbly = wobbly;
  return out;
});
ok(r.hit.score > 0 && r.hit.lives === 3 && r.hit.light < 0.1 && /[PG]/.test(r.hit.hist), `lights: a quick press on the real request turns the light off (${JSON.stringify(r.hit)})`);
ok(r.early.lives === 2 && r.early.hist === 'E' && r.early.light < 0.1, `lights: pressing before he speaks costs a heart, and the light still flips (${JSON.stringify(r.early)})`);
ok(r.typing.hist === 'E', `lights: pressing on "불…" before the real cue is too early (${JSON.stringify(r.typing)})`);
ok(r.fight.lives === 2 && r.fight.hist === 'F', `lights: pressing during a teamfight costs a heart (${JSON.stringify(r.fight)})`);
ok(r.fake.lives === 2 && r.fake.hist === 'X', `lights: falling for a bait line costs a heart (${JSON.stringify(r.fake)})`);
ok(r.read.lives === 3 && r.read.hist === 'R' && r.read.score === 30, `lights: sitting through a bait line scores (${JSON.stringify(r.read)})`);
ok(r.idle.over && r.idle.slow === 3 && r.idle.card, `lights: never pressing ends the run (${JSON.stringify(r.idle)})`);
ok(r.shh.score >= 100 && r.shh.quiet < 0.2 && r.shh.board === 'lights-out-please_shh', `shh: shushing in the band silences the crowd on its own board (${JSON.stringify(r.shh)})`);
ok(r.fans.lives === 2 && r.fans.hist === 'F', `shh: shushing his own fans costs a heart (${JSON.stringify(r.fans)})`);
ok(r.shhEarly.hist === 'E', `shh: shushing a quiet crowd is too early (${JSON.stringify(r.shhEarly)})`);
ok(r.shhIdle.over && r.shhIdle.hist === 'LLL', `shh: letting the crowd peak three times ends the run (${JSON.stringify(r.shhIdle)})`);
ok(r.wobbly, 'shh: the noise meter wobbles instead of rising in a straight line');
for (const m of ['lights', 'shh']) { const b = r['bot_' + m]; ok(!b.over && b.lives === 3 && b.bad === 0 && b.round > 30 && b.stars >= 3, `${m}: a perfect bot survives 2.5 minutes (${JSON.stringify(b)})`); }
ok(r.bot_lights.reads > 0, 'lights: the bot meets bait lines and ignores them');
const art = await page.evaluate(async () => { await new Promise((r) => setTimeout(r, 300)); return Object.fromEntries(['calm', 'shade', 'shh', 'stare'].map((p) => { const i = new Image(); i.src = `img/${p}.webp`; return [p, i]; }).map(([p, i]) => [p, i.complete && i.naturalWidth])); });
const names = /faker|페이커|[^a-zA-Z.$0-9]T1[!' ]|LCK|riot games|worlds|월즈|hide on bush|대상혁|불사대마왕|demon king/i;
const words = ['index.html', 'meta.json'].map((f) => fs.readFileSync(path.join(ROOT, 'games/lights-out-please', f), 'utf8')).join(' ');
ok(!names.test(words), `no real player, team or event is named (${words.match(names)?.[0] || 'none'})`);
ok(Object.values(art).every((w) => w > 300), `all four poses load (${JSON.stringify(art)})`);
// the cue letter of every real request is already past where any bait line could still match it, in both languages
const cues = await page.evaluate(() => [0, 1].flatMap((li) => lo.REAL.map((r) => { const cue = r[2 + li]; return { line: r[li], ok: cue < r[li].length && lo.FAKE.every((f) => f[li].slice(0, cue + 1) !== r[li].slice(0, cue + 1)) }; })));
ok(cues.every((c) => c.ok), `every real request can be told from every bait line by its cue letter (${cues.filter((c) => !c.ok).map((c) => c.line).join(', ') || 'all fine'})`);
const en = await page.evaluate(() => ({ lang: lo.LANG, h1: document.querySelector('h1').textContent, html: document.documentElement.lang }));
ok(en.lang === 'en' && /Lights out/.test(en.h1) && en.html === 'en', `an English browser gets English (${JSON.stringify(en)})`);
const ko = await browser.newPage({ locale: 'ko-KR' }); ko.on('pageerror', (e) => errors.push(e.message));
await ko.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
await ko.goto(`http://localhost:${server.address().port}/lights-out-please/`);
const k = await ko.evaluate(() => {
  const o = { lang: lo.LANG, h1: document.querySelector('h1').textContent };
  lo.start(false, 'lights'); lo.S.z.fake = false; lo.S.z.fight = null; lo.S.z.line = lo.REAL[0];
  for (let i = 0; i < 600 && !lo.S.cue; i++) lo.update(1 / 60); o.typed = lo.S.say[0]; lo.update(0.1); lo.tap(); o.hist = lo.S.hist.join('');
  document.getElementById('lang').click(); o.after = lo.LANG; o.saved = localStorage.getItem('lightsout-lang');
  return o;
});
ok(k.lang === 'ko' && /꺼줄래/.test(k.h1) && k.typed === '불 좀 꺼줄' && /[PG]/.test(k.hist), `a Korean browser gets Korean and the Korean cue (${JSON.stringify(k)})`);
ok(k.after === 'en' && k.saved === 'en', 'the 한/EN button switches language and remembers it');
ok(!errors.length, `no page errors ${errors.join(' | ')}`);

await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
