// Every game opens and survives being played: `node scripts/check-all-games.mjs [game ...] [url=https://...] [shots=DIR]`. Each game is opened at desktop
// and phone size, its own buttons, the keyboard and the pointer are used at random for a while, and any script error, missing file or blank
// screen fails. Nothing is written to the live database.
import { chromium, devices } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', 'games'), argv = process.argv.slice(2), opt = (k) => argv.find((a) => a.startsWith(k + '='))?.slice(k.length + 1), SHOTS = opt('shots');
const all = fs.readdirSync(ROOT).filter((d) => fs.existsSync(path.join(ROOT, d, 'index.html'))), want = argv.filter((a) => all.includes(a)), PLAY = 9000, LANES = 4;
const type = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', woff2: 'font/woff2', svg: 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
await new Promise((r) => srv.once('listening', r));
const URL0 = opt('url') || `http://localhost:${srv.address().port}`, fails = [];
const b = await chromium.launch({ args: process.platform === 'darwin' ? ['--headless=new', '--use-angle=metal', '--enable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] : [] });
async function play(g, phone) {
  const c = await b.newContext(phone ? { ...devices['iPhone 13'], defaultBrowserType: undefined } : { viewport: { width: 1100, height: 700 } }), p = await c.newPage(), bad = new Set(), name = `${g} (${phone ? 'phone' : 'desktop'})`;
  p.on('pageerror', (e) => bad.add('error: ' + (e.stack || e.message).slice(0, 260))); p.on('dialog', (d) => d.dismiss().catch(() => {}));
  p.on('response', (r) => r.status() >= 400 && r.url().startsWith(URL0) && !r.url().endsWith('favicon.ico') && bad.add(`${r.status()} ${r.url().replace(URL0, '')}`));
  await c.route(/firestore\.googleapis\.com|firebasedatabase\.app/, (r) => (r.request().method() === 'GET' && !/Listen|Write/.test(r.request().url()) ? r.continue() : r.abort()));
  try {
    await p.goto(`${URL0}/${g}/`, { timeout: 30000 }); await p.waitForTimeout(1500); const shot = async (n) => { const s = await p.screenshot({ timeout: 20000 }); if (SHOTS) fs.writeFileSync(path.join(SHOTS, `${g}-${phone ? 'p' : 'd'}${n}.png`), s); return s; };
    const first = await shot(0), t0 = Date.now(), vw = p.viewportSize(); let n = 0, pressed = 0;
    while (Date.now() - t0 < PLAY) {
      n++; const q = await p.evaluate(() => { const l = [...document.querySelectorAll('button, [data-act], [data-go], input[type=checkbox], .theme, .pick, .char')].filter((e) => { if (e.disabled || e.closest('a[href]')) return false; const r = e.getBoundingClientRect(); if (r.width < 4 || r.bottom < 0 || r.top > innerHeight) return false; const h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return h && (e.contains(h) || h.contains(e)); }).map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); return l[Math.random() * l.length | 0]; }).catch(() => null);
      const tap = (x, y) => (phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
      if (q && n % 3 !== 0) { await tap(...q); pressed++; } else await tap(vw.width * (0.15 + Math.random() * 0.7), vw.height * (0.2 + Math.random() * 0.6));
      if (!phone) { const k = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyJ', 'KeyK', 'Enter', 'KeyZ', 'KeyX'][Math.random() * 12 | 0]; await p.keyboard.down(k); await p.waitForTimeout(150); await p.keyboard.up(k); }
      await p.waitForTimeout(120);
    }
    const last = await shot(1); if (first.length < 4000 && last.length < 4000) bad.add('the screen looks blank'); if (first.equals(last)) bad.add('nothing changed on screen after playing');
    if (!p.url().startsWith(URL0)) bad.add('left the game: ' + p.url());
    console.log(`${bad.size ? 'FAIL' : 'ok  '} ${name}: ${n} moves, ${pressed} buttons` + [...bad].map((x) => '\n       ' + x).join(''));
  } catch (e) { bad.add(e.message.split('\n')[0]); console.log(`FAIL ${name}: ${[...bad].join(' | ')}`); }
  if (bad.size) fails.push(name); await c.close();
}
const jobs = (want.length ? want : all).flatMap((g) => [[g, false], [g, true]]);
await Promise.all(Array.from({ length: LANES }, async () => { for (let j; (j = jobs.shift());) await play(...j); }));
await b.close(); srv.close(); console.log(fails.length ? `${fails.length} FAILED: ${fails.join(', ')}` : 'all good'); process.exit(fails.length ? 1 : 0);
