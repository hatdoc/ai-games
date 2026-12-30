// Screenshots of the title and of points along the climb: node scripts/shot-oh-hes-slipped.mjs <outdir> [WxH] [hop ...]
import { chromium } from 'playwright'; import { serve } from './sorry-gerald-solver.mjs';
const [out, wh = '1280x760', ...hops] = process.argv.slice(2), [width, height] = wh.split('x').map(Number), srv = await serve(), b = await chromium.launch(), touch = width < 600 || height < 450;
const p = await b.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text()));
await p.goto(srv.url.replace('sorry-gerald', 'oh-hes-slipped')); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${wh}-title.png` });
for (const h of hops) { await p.evaluate((h) => { const r = OHS.level.route[h]; OHS.save.at = h === '-' ? null : [r[0], r[1]]; OHS.start(false); }, h === '-' ? h : +h); await p.mouse.move(width * 0.62, height * 0.36); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${wh}-${h}.png` }); }
await b.close(); srv.close();
