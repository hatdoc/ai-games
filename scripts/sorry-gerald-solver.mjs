// Loads Sorry, Gerald's simulation, stages and simulated players into Node, plus a small worker pool.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
const at = (f) => path.resolve(import.meta.dirname, f);
for (const f of ['../games/sorry-gerald/sim.js', '../games/sorry-gerald/levels.js', 'sorry-gerald-bots.js']) vm.runInThisContext(fs.readFileSync(at(f), 'utf8'), f);
export const SG = globalThis.SG;
// One stage version, leg by leg: from the start and from every nest, on to the next nest or the door.
SG.legs = (L, max = 150000) => {
  const nests = L.ents.flatMap((d, i) => (d.cp ? [i] : [])).sort((a, b) => L.ents[a].x - L.ents[b].x);
  return [-1, ...nests].map((from) => { const next = nests[nests.indexOf(from) + 1]; return Object.assign(SG.solve(SG.create(L, from), { max, goal: next === undefined ? SG.goalX : () => L.ents[next].x + 16, done: (S) => S.win || (next !== undefined && S.cp === next) }), { from }); });
};
SG.hopWins = (L) => { const S = SG.create(L); for (let t = 0; t < 1800 && !S.dead && !S.win; t++) SG.step(S, 2 | (t % 40 < 20 ? 4 : 0)); return S.win; };
// A simulated player on a stage until it wins, or gives up after `cap` deaths or 25 minutes of play. Versions change as in the real game.
SG.trial = (L, p, cap = 150) => {
  const P = new SG.Player('', SG.PLAYERS[p]); P.seed += L.n * 131; P.stage(L); let S = SG.create(L), deaths = 0, ticks = 0; S.held = 1; const why = {};
  while (!S.win && ticks++ < 90000 && deaths < cap) { SG.step(S, P.input(S)); P.learn(S); S.ev.length = 0; if (S.dead || S.t > 60 * 45) { deaths++; const w = `${S.dead || 'stuck'}@${Math.round(S.x / 32)}`; why[w] = (why[w] || 0) + 1; S = SG.create(P.version(S.L), S.cp); S.held = 1; P.life(); } }
  return { deaths, why, won: !!S.win };
};
// Runs one worker per job (half the cores); the script passes its own URL and handles isMainThread itself.
export async function pool(url, jobs, onResult) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(jobs.length, os.availableParallelism() >> 1)) }, () => new Promise((res, rej) => {
    const w = new Worker(url); const give = () => (next < jobs.length ? w.postMessage(jobs[next++]) : (w.terminate(), res()));
    w.on('message', (m) => { onResult(m); give(); }); w.on('error', rej); give();
  })));
}
// Serves games/ for the browser checks, with the leaderboard's network calls left to the caller to stub.
export async function serve() {
  const http = await import('node:http'), root = at('../games'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webm': 'video/webm', '.jpg': 'image/jpeg' };
  const s = http.createServer((q, r) => { const f = path.join(root, decodeURI(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => s.listen(0, r)); s.url = `http://localhost:${s.address().port}/sorry-gerald/`; return s;
}
