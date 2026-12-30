// Plays Oh, He's Slipped in real pages, desktop Chromium and phone WebKit side by side: node scripts/e2e-oh-hes-slipped.mjs [shotdir]
import fs from 'node:fs'; import path from 'node:path'; import { chromium, webkit } from 'playwright'; import { serve } from './sorry-gerald-solver.mjs';
const srv = await serve(), url = srv.url.replace('sorry-gerald', 'oh-hes-slipped'), plan = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'oh-hes-slipped-climb.json'))), shots = process.argv[2], fails = [];
const cr = await chromium.launch(), wk = await webkit.launch();
async function run(name, br, width, height, touch) {
  const ok = (c, m) => { if (!c) fails.push(`${name}: ${m}`); }, ctx = await br.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.route('**/*firestore.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[{}]' }));
  const press = (s) => (touch ? p.tap(s) : p.click(s)), snap = (n) => shots && p.screenshot({ path: `${shots}/${name}-${n}.png` }), st = (f, a) => p.evaluate(f, a);
  await p.goto(url); await press('#th'); await snap('how'); await press('#how [data-back]'); await press('#tl'); ok(await p.isVisible('#board .lb'), 'leaderboard missing'); await press('#board [data-back]');
  await press('#pg'); await p.waitForTimeout(900); ok(await p.isVisible('#desk'), 'no commentary desk'); ok((await p.textContent('#cap')).length > 15, 'no opening line'); ok(await p.isVisible('#tip'), 'no first hint');
  // the cane goes where the player points
  if (touch) await st(() => { const c = document.getElementById('c'), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerType: 'touch', pointerId: 5, clientX: x, clientY: y, bubbles: true })); ev('pointerdown', 200, 500); ev('pointermove', 120, 440); ev('pointermove', 20, 380); ev('pointerup', 20, 380); });
  else { const [x, y] = await st(() => OHS.onScreen); await p.mouse.move(x - 110, y - 100); }
  await p.waitForTimeout(500); const a = await st(() => [OHS.S.hx - OHS.S.x, OHS.S.hy - OHS.S.y]); ok(a[0] < -50 && a[1] < -30, `cane did not follow the ${touch ? 'finger' : 'mouse'}: ${a.map(Math.round)}`);
  if (!touch) { await p.keyboard.down('ArrowRight'); await p.waitForTimeout(500); await p.keyboard.up('ArrowRight'); ok(await st(() => OHS.S.hx > OHS.S.x + 40), 'arrow keys do not move the cane'); }
  // pause, resume, mute
  await press('#bp'); const t0 = await st(() => OHS.S.t); await snap('pause'); await p.waitForTimeout(250); ok(await st((t) => OHS.S.t === t, t0), 'pause does not stop play'); await press('#pz'); await p.waitForTimeout(200); ok(await st((t) => OHS.S.t > t, t0), 'resume does not start play');
  await press('#bm'); await p.waitForTimeout(150); ok(await st(() => OHS.save.mute && OHS.log.at(-1) === 'mute'), 'mute is not remarked on'); await press('#bm');
  // a big fall: shouted, felt sorry for, replayed in the corner
  await st(() => { OHS.save.at = [100, 3000]; OHS.start(false); }); await p.waitForFunction(() => OHS.save.run.falls, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(300); ok(await st(() => OHS.log.includes('shout') && OHS.save.run.falls === 1), 'a three-metre fall went unnoticed'); ok(await p.isVisible('#rep'), 'no replay of a big fall'); await snap('fall');
  // a surprise: after a terrible fall to the lawn a balloon turns up and carries him part of the way back
  await st(() => { OHS.save.at = [150, 7000]; OHS.save.run.gifts = 0; OHS.start(false); OHS.log.length = 0; }); await st(async () => { OHS.hold = true; OHS.bot = () => [0, -60]; for (let i = 0; i < 120 * 14; i++) OHS.tick(); OHS.hold = false; }); ok(await st(() => OHS.log.includes('balloon')), 'no balloon after a terrible fall'); await p.waitForTimeout(3300); await snap('balloon');
  await st(() => { OHS.hold = true; OHS.bot = () => (OHS.log.includes('ride') ? [0, -60] : [120 - OHS.S.x, -128 - OHS.S.y]); for (let i = 0; i < 120 * 25; i++) OHS.tick(); OHS.hold = false; OHS.bot = null; }); ok(await st(() => OHS.log.includes('ride') && OHS.height(OHS.S) > 200), 'the balloon did not carry him');
  await st(() => { OHS.save.at = [1000, 215]; OHS.save.run.falls = 12; OHS.start(false); }); await p.waitForTimeout(700); await snap('gnome');
  // leave and come back: he waits where he was
  await st(() => { OHS.save.at = [1000, 700]; OHS.start(false); }); await p.waitForTimeout(700); await p.reload(); ok(/Carry on from (69|70|71) cm/.test(await p.textContent('#pg')), `did not keep his place: ${await p.textContent('#pg')}`); await snap('title');
  // the whole climb, through the page's own loop, to the results
  await press('#pn'); ok(/Give up \d+ cm\?/.test(await p.textContent('#pn')), 'starting over does not ask first'); await press('#pn'); const win = await st(async (plan) => { OHS.hold = true; OHS.start(true); let n = 0; for (const [x, y, t] of plan) { OHS.bot = () => [x, y]; for (let i = 0; i < t && OHS.mode === 'play'; i++) OHS.tick(); if (++n % 25 === 0) await new Promise((r) => setTimeout(r)); } OHS.hold = false; OHS.bot = null; return OHS.mode; }, plan);
  ok(win === 'won', `the climb ended as "${win}"`); await p.waitForTimeout(700); await snap('win'); ok(await st(() => OHS.log.includes('win')), 'no winning call'); await st(() => OHS.sp.clear()); await p.waitForSelector('#res:not([hidden])', { timeout: 5000 }); await p.waitForTimeout(300); await snap('res');
  ok(await st(() => OHS.save.fast > 5000 && OHS.save.fast < 20000 && OHS.score() === 2000000 - OHS.save.fast), 'wrong time or score'); ok(await st(() => { const r = document.querySelector('#res'); return r.scrollWidth <= innerWidth; }), 'results overflow sideways');
  await press('#rn'); await p.waitForTimeout(300); ok(await st(() => OHS.mode === 'play' && OHS.log.at(-1) === 'again'), 'cannot climb again'); ok(!errs.length, `page errors: ${errs.join(' | ')}`); await ctx.close();
}
const R = await Promise.allSettled([run('desktop', cr, 1280, 760, false), run('phone', wk, 390, 844, true)]); for (const r of R) if (r.status === 'rejected') fails.push(String(r.reason).slice(0, 400));
await cr.close(); await wk.close(); srv.close(); console.log(fails.length ? fails.join('\n') : 'all page checks pass'); process.exit(fails.length ? 1 : 0);
