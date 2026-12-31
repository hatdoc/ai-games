// Photographs the fighters for the picker: node scripts/dojo-duel-art/portraits.mjs [fighter ...] -> games/dojo-duel/fighters/<id>.webp
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const R = path.resolve(import.meta.dirname, '../../games'), T = { html: 'text/html', js: 'text/javascript' };
const srv = http.createServer((q, r) => fs.readFile(path.join(R, q.url.split(/[?#]/)[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[q.url.split('.').pop()] || 'application/octet-stream' }); r.end(b); })).listen(0);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] }), p = await b.newPage({ viewport: { width: 320, height: 320 } }); p.on('pageerror', (e) => { throw e; });
await p.goto(`http://localhost:${srv.address().port}/dojo-duel/index.html`);
for (const id of process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => Object.keys(FD.CHARS))) {
  const url = await p.evaluate(async (id) => {
    const v = window.still ||= new ddView.constructor(document.createElement('canvas'), { still: true }), s = FD.create({ p1: id, p2: 'kenji' }), f = s.p[0]; s.phase = 'fight'; f.x = 700; v.pr = 1; v.resize();
    const m = await v.make(id, false); v.scene.add(m.group); for (let i = 0; i < 90; i++) m.update(f, s, 0, { dt: 1 / 60, real: 1 / 60, alpha: 0, x: 0, y: 0, dist: 9, oy: 0, oheight: 1.76 });
    const h = m.at('head').clone(), wolf = id === 'koda'; v.cam.fov = 20; v.cam.aspect = 1; v.cam.position.set(h.x + 1.25, h.y + .1, 2.3); v.cam.lookAt(h.x + (wolf ? .08 : .02), h.y - .1, h.z); v.cam.updateProjectionMatrix();
    v.key.position.set(3.2, 3.4, 4); v.key.target.position.set(0, 1.3, 0); v.key.intensity = 3.4; v.rim.position.set(-2.5, 2.6, -2.5); v.rim.intensity = 3; v.fill.intensity = .7; v.pop.intensity = 0; v.blobs.forEach((x) => (x.visible = false));
    v.r.render(v.scene, v.cam); v.r.render(v.scene, v.cam); const u = v.cv.toDataURL('image/webp', .88); v.drop(m); return u; }, id);
  fs.writeFileSync(path.join(R, 'dojo-duel/fighters', id + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
}
await b.close(); srv.close();
