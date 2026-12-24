// Ten players at once in the real page: ten separate browsers' worth of storage, on ten different screens, playing all 30
// stages with real key presses and touches. `node scripts/e2e-sorry-gerald.mjs [player ...]`. Play is sped up; the rules are not touched.
import { chromium, webkit } from 'playwright';
import path from 'node:path';
import { serve } from './sorry-gerald-solver.mjs';
const srv = await serve(), t0 = Date.now(), fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const SCREENS = [[1440, 900], [1280, 720], [1920, 1080], [390, 844, 1], [844, 390, 1], [960, 600], [820, 1180, 1], [1366, 768], [360, 640, 1], [1024, 700]];
const cr = await chromium.launch(), wk = await webkit.launch();

async function open(browser, [width, height, touch], errors) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 }), p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  await p.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' })); await p.goto(srv.url); return p;
}

async function player(i) {
  const errors = [], touch = SCREENS[i][2], p = await open(i % 5 === 4 ? wk : cr, SCREENS[i], errors), name = `player ${i + 1} ${SCREENS[i].slice(0, 2).join('x')}`;
  const press = (sel) => (touch ? p.tap(sel) : p.click(sel));
  await press('#pf'); await p.waitForSelector('#pg:not([hidden])'); ok(await p.evaluate(() => sg.mode === 'title'), `${name}: the first Play button should fall off`); // the gag, then the real one
  await press('#pg'); ok(await p.evaluate(() => sg.mode === 'play' && sg.n === 0), `${name}: Play did not start stage 1`);
  await p.addScriptTag({ path: path.resolve(import.meta.dirname, 'sorry-gerald-bots.js') });
  const r = await p.evaluate(async ({ i, touch }) => {
    sg.hold = true; const P = new SG.Player('', SG.PLAYERS[i]), st = []; let held = 0, level = -1, life = null, swaps = 0; const vers = new Set();
    const key = (b, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: { 1: 'ArrowLeft', 2: 'ArrowRight', 4: 'Space' }[b], bubbles: true }));
    const at = (id) => { const q = document.getElementById(id).getBoundingClientRect(); return { identifier: id.charCodeAt(1), clientX: q.x + q.width / 2, clientY: q.y + q.height / 2, target: document.getElementById('c') }; };
    const send = (v) => { if (v === held) return; if (touch) { const list = [[1, 'pl'], [2, 'pr'], [4, 'pj']].filter(([b]) => v & b).map(([, id]) => at(id)), e = new Event(v ? 'touchmove' : 'touchend', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: list }); document.getElementById('c').dispatchEvent(e); } else for (const b of [1, 2, 4]) if ((v ^ held) & b) key(b, v & b); held = v; };
    // the page asks for input each tick; the player answers through real events and the page reads its own input state
    const realInput = sg.input; sg.bot = (S) => { if (S !== life) { if (life && life.L.n === S.L.n && life.L !== S.L) swaps++; vers.add(S.L.n * 3 + sg.ver); life = S; P.life(); } send(P.input(S)); return realInput(); };
    sg.after = (S) => { P.learn(S); if (S.t > 60 * 45 && !S.dead) S.dead = 'pit'; };
    sg.speed = 60; const end = Date.now() + 100e3; let clicks = 0;
    while (Date.now() < end) {
      if (sg.n !== level) { level = sg.n; P.seed += level * 131; P.stage(SG.LEVELS[level]); }
      if (sg.mode === 'res') { st.push(sg.deaths); send(0); if (sg.save.s[sg.n] !== Math.max(100, 1000 - 10 * sg.deaths)) return { bad: `stage ${sg.n + 1} saved ${sg.save.s[sg.n]} after ${sg.deaths} deaths`, st }; if (sg.n === 29) break; clicks++; document.getElementById('rn').click(); }
      if (sg.mode === 'play' && sg.deaths >= 150) return { bad: `stuck on stage ${sg.n + 1}, last deaths at ${sg.spots.join(' ')}, knew ${P.known.size} of ${SG.LEVELS[sg.n].ents.length} things`, st };
      await new Promise((r) => setTimeout(r, 8));
    }
    return { st, swaps, vers: vers.size, deaths: sg.save.d, total: sg.total(), off: sg.off, last: document.getElementById('rt').textContent };
  }, { i, touch });
  ok(!r.bad, `${name}: ${r.bad}`); ok(r.st.length === 30, `${name}: cleared ${r.st.length} of 30`); ok(r.bad || r.vers > 45 && r.swaps > r.deaths / 4, `${name}: stages hardly changed (${r.vers} versions met, ${r.swaps} swaps)`); ok(!r.off, `${name}: Gerald was off screen ${r.off} times`); ok(!errors.length, `${name}: ${errors[0]}`);
  const kept = await p.reload().then(() => p.evaluate(() => ({ d: sg.save.d, t: sg.total() }))); ok(kept.d === r.deaths && kept.t === r.total, `${name}: progress lost after reload`);
  console.log(`${(await p.evaluate(() => 1)) && name.padEnd(22)} ${String(r.st.length).padStart(2)}/30 stages, ${String(r.deaths).padStart(4)} Geralds, ${r.vers} versions met, ${String(r.total).padStart(6)} points, ${errors.length} errors, "${r.last}"  ${((Date.now() - t0) / 1000).toFixed(0)}s`); await p.context().close(); return r;
}

async function ui() { // the bits a bot with a plan would never press
  const errors = [], p = await open(cr, [960, 600], errors), m = () => p.evaluate(() => sg.mode), done = (c, t) => ok(c, `ui: ${t}`);
  await p.keyboard.press('Enter'); await p.waitForSelector('#pg:not([hidden])'); await p.keyboard.press('Enter'); done(await m() === 'play', 'Enter starts the game');
  await p.keyboard.down('ArrowRight'); await p.waitForFunction(() => sg.deaths > 0, null, { timeout: 20000 }); await p.keyboard.up('ArrowRight'); done((await p.textContent('#say')).includes('Sorry, Gerald'), 'a death gets an apology'); done(await p.evaluate(() => 'floor' in sg.save.w), 'a floor that gave way gets the blame'); await p.waitForFunction(() => document.getElementById('num').textContent === '#' + (sg.save.d + 1), null, { timeout: 3000 }).catch(() => done(false, 'the Gerald counter goes up'));
  await p.keyboard.press('Escape'); done(await m() === 'pause', 'Escape pauses'); done(await p.isHidden('#psk'), 'no bus yet'); await p.keyboard.press('Escape'); done(await m() === 'play', 'Escape resumes'); await p.keyboard.press('KeyR'); done(await p.evaluate(() => sg.deaths > 0), 'R keeps the count');
  await p.evaluate(() => sg.setDeaths(41)); await p.keyboard.press('KeyP'); done(await p.isVisible('#psk'), 'the bus comes after 40'); await p.click('#psk'); done(await p.evaluate(() => sg.n === 1 && !sg.save.s[0]), 'the bus pays nothing');
  await p.keyboard.press('Escape'); await p.click('#pm'); done(await p.locator('#worlds button:not(:disabled)').count() === 2, 'later stages stay locked'); await p.click('#map [data-home]'); await p.click('#tl'); done(await p.isVisible('#lb'), 'leaderboard opens'); await p.click('#board [data-home]'); await p.click('#th'); await p.click('#how [data-home]'); done(await m() === 'title', 'back to the title');
  await p.evaluate(() => { sg.start(3); window.dispatchEvent(new Event('blur')); }); done(await m() === 'pause', 'losing focus pauses'); await p.setViewportSize({ width: 400, height: 800 }); await p.waitForTimeout(100); done(await p.evaluate(() => document.body.classList.contains('tall') && c.getBoundingClientRect().width === 400), 'turning the phone re-lays out');
  await p.evaluate((u) => { document.body.innerHTML = `<iframe id="f" src="${u}" style="width:0;height:0;border:0"></iframe>`; }, srv.url); await p.waitForTimeout(500); await p.evaluate(() => { f.style.width = '380px'; f.style.height = '600px'; }); await p.waitForTimeout(300);
  const fr = p.frames().find((q) => q !== p.mainFrame()); done(await fr.evaluate(() => { const k = document.getElementById('c'); return k.width > 300 && k.getContext('2d').getImageData(20, 300, 1, 1).data[3] === 255; }), 'draws when its frame starts at 0x0'); done(!errors.length, errors[0]); await p.context().close();
}
const res = await Promise.allSettled([ui(), ...SCREENS.map((_, i) => i).filter((i) => !process.argv[2] || process.argv.slice(2).includes(String(i + 1))).map(player)]); res.forEach((r) => r.status === 'rejected' && fails.push(String(r.reason).slice(0, 400)));
await cr.close(); await wk.close(); srv.close(); fails.forEach((f) => console.log('FAIL', f)); console.log(fails.length ? `${fails.length} failed` : 'all ok', `${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(fails.length ? 1 : 0);
