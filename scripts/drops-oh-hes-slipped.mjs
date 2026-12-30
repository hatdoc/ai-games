// Where do falls end in Oh, He's Slipped? Knocks Clive off every hold 60 times (half limp, half grabbing) and reports the landings by area.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
for (const f of ['sim.js', 'level.js']) vm.runInThisContext(fs.readFileSync(path.resolve(import.meta.dirname, `../games/oh-hes-slipped/${f}`), 'utf8'), f);
const O = globalThis.OHS, L = O.level; let seed = 5; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const zones = L.zones.map(([z, n]) => ({ z, n, all: 0, small: 0, lawn: 0, mid: 0 })), land = {};
for (const [x, h] of L.route) {
  const Z = zones.findLast((q) => h / 10 >= q.z);
  for (let k = 0; k < 60; k++) {
    const S = O.create(L, [x, h + 20]), grab = k & 1; S.vx = (rnd() < 0.5 ? -1 : 1) * (150 + rnd() * 450); S.vy = -rnd() * 300; let a = [0, -40];
    for (let i = 0, still = 0; i < 1400 && still < 90; i++) { if (grab && i % 30 === 0 && i < 900) { const q = rnd() * 6.283; a = [Math.cos(q) * 145, -Math.abs(Math.sin(q)) * 145]; } O.step(S, a[0], a[1]); still = Math.abs(S.vx) + Math.abs(S.vy) < 25 ? still + 1 : 0; }
    const e = O.height(S), lost = h / 10 - e; Z.all++; if (lost < 45) Z.small++; else if (e < 15) Z.lawn++; else { Z.mid++; const b = Math.round(e / 5) * 5; land[b] = (land[b] || 0) + 1; }
  }
}
for (const q of zones) console.log(q.n.padEnd(18), `caught within 45 cm ${Math.round(q.small / q.all * 100)}%`.padEnd(28), `lucky catch lower down ${Math.round(q.mid / q.all * 100)}%`.padEnd(32), `back to the lawn ${Math.round(q.lawn / q.all * 100)}%`);
console.log('most common lucky catches (cm):', Object.entries(land).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([h, n]) => `${h}×${n}`).join(' '));
