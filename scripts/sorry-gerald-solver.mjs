// Loads Sorry, Gerald's simulation, stages and simulated players into Node, plus a small worker pool.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
const at = (f) => path.resolve(import.meta.dirname, f);
for (const f of ['../games/sorry-gerald/sim.js', '../games/sorry-gerald/levels.js', 'sorry-gerald-bots.js']) vm.runInThisContext(fs.readFileSync(at(f), 'utf8'), f);
export const SG = globalThis.SG;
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
