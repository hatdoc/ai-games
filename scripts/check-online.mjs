// Playing with a friend, for real: `node scripts/check-online.mjs [game ...] [strict] [url=https://...]`. Every online game, through the live room
// database and a real connection. Each player is a separate browser that only looks at its own screen: open a room, join by the invite link, play,
// finish, rematch, leave. Rooms are private, so nobody else lands in them.
//   strict      direct connections are blocked, the way phone data and office networks do it, so the game has to fall back to the relay
//   host=DIR    only the host side; writes DIR/<game>.code. guest=DIR: only the guest side, on another computer, reading those codes
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..', 'games'), argv = process.argv.slice(2), opt = (k) => argv.find((a) => a.startsWith(k + '='))?.slice(k.length + 1);
const STRICT = argv.includes('strict'), FAR = !!(opt('host') || opt('guest')), T = { timeout: FAR ? 300000 : 40000 }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const type = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': type[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
await new Promise((r) => srv.once('listening', r));
const URL0 = opt('url') || `http://localhost:${srv.address().port}`;
const see = (p, f, a) => p.waitForFunction(f, a ?? null, T), join = (p, g, code) => p.goto(`${URL0}/${g}/#${code}`);
const roomCode = async (p) => { await p.waitForFunction(() => /^#[A-Z2-9]{5}$/.test(location.hash), null, T); return p.evaluate(() => location.hash.slice(1)); };
const click = (p, q) => p.evaluate((q) => { const b = document.querySelector(q); if (!b || b.disabled || !b.getClientRects().length) throw new Error(q + ' is not clickable'); b.click(); }, q);
const shown = (p, q) => see(p, (q) => { const e = document.querySelector(q); return e && !e.disabled && e.getClientRects().length > 0; }, q);
const press = async (p, q) => { await shown(p, q); await click(p, q); };

// each game: open(p) makes a private room; play(p, side, say) plays a match from that side's own screen; bye(p) is what the one left behind sees
const GAMES = {
  'dojo-duel': {
    open: (p) => press(p, '#createBtn'),
    async play(p, me, say) {
      for (const round of ['match', 'rematch']) {
        if (round === 'match') await press(p, '#selGo'); else await press(p, '#againBtn');
        await see(p, () => window.ddGame && ['online', 'guest'].includes(ddGame.mode) && ddGame.s.phase === 'fight' && !ddGame.s.p.some((q) => q.wins)); say(`${round} starts`);
        const x = await p.evaluate(() => ddGame.s.p.map((q) => q.x)); await p.keyboard.down(me ? 'a' : 'd'); // both walk to the middle
        await see(p, ({ x, me }) => Math.abs(ddGame.s.p[1 - me].x - x[1 - me]) > 30 && Math.abs(ddGame.s.p[me].x - x[me]) > 30, { x, me }); await p.keyboard.up(me ? 'a' : 'd'); say('both fighters move on this screen');
        if (!me && round === 'match') p.evaluate(() => { const t = setInterval(() => { const s = window.ddGame?.s; if (!s || s.p[0].wins > 1) return clearInterval(t); if (s.phase === 'fight') { s.p[1].hp = 1; s.timer = Math.min(s.timer, 0.5); } }, 300); }).catch(() => {}); // hurry the clock
        if (round === 'rematch') break; await shown(p, '#againBtn'); say('match ends');
      }
    },
    leave: (p) => p.evaluate(() => document.querySelector('#menuBtn').click()), bye: (p) => shown(p, '#createBtn'),
  },
  'doodle-brawl': {
    open: async (p) => { await see(p, () => window.WP); await p.evaluate(() => localStorage.setItem('doodlebrawl', JSON.stringify({ current: WP.preset('sword').code, name: 'Host' }))); await p.reload(); await press(p, '#onlineB'); await press(p, '#createB'); },
    async play(p, me, say) {
      for (const round of ['match', 'rematch']) {
        if (round === 'rematch') await press(p, '#againB');
        await see(p, () => window.dbGame && ['online', 'guest'].includes(dbGame.mode) && dbGame.s.phase === 'fight' && !dbGame.s.p.some((q) => q.wins)); say(`${round} starts`);
        const x = await p.evaluate(() => dbGame.s.p.map((q) => q.x)); await p.keyboard.down(me ? 'a' : 'd');
        await see(p, ({ x, me }) => Math.abs(dbGame.s.p[1 - me].x - x[1 - me]) > 30 && Math.abs(dbGame.s.p[me].x - x[me]) > 30, { x, me }); await p.keyboard.up(me ? 'a' : 'd'); say('both fighters move on this screen');
        if (!me && round === 'match') p.evaluate(() => { const t = setInterval(() => { const s = window.dbGame?.s; if (!s || s.p[0].wins > 1) return clearInterval(t); if (s.phase === 'fight') { s.p[1].hp = 1; s.timer = Math.min(s.timer, 0.5); } }, 300); }).catch(() => {});
        if (round === 'rematch') break; await shown(p, '#againB'); say('match ends');
      }
    },
    leave: (p) => p.evaluate(() => document.querySelector('#menuB').click()), bye: (p) => shown(p, '#onlineB'),
  },
  'memory-duel': {
    open: async (p) => { await press(p, '#onlineB'); await press(p, '#createB'); },
    async play(p, me, say) {
      for (const round of ['match', 'rematch']) {
        if (round === 'rematch') await press(p, '#againB');
        await see(p, () => window.mdState() && !mdState().over && document.querySelector('#endOv').hidden); await press(p, '#autoB'); say(`${round} starts, cards placed`);
        await see(p, () => (mdState().gs || mdState().s).phase === 'battle'); if (round === 'rematch') { await wait(1500); break; }
        // the host knows every card and plays well; the guest guesses. A click only counts when it is this side's turn.
        await p.evaluate((me) => { const seen = new Set(); let last = ''; clearInterval(window.__bot); window.__bot = setInterval(() => { const G = mdState(); if (!G || G.over || G.busy) return; const s = G.gs || G.s; if (s.phase !== 'battle' || s.turn !== me) return;
          const V = G.view.cards, at = (c) => V.find((v) => v.pos === c.pos), key = s.pick + '|' + s.tries + s.score; if (key === last && Math.random() < 0.8) return; last = key;
          const mine = V.filter((v) => !v.gone && v.owner === me), theirs = V.filter((v) => !v.gone && v.owner !== me); let c;
          if (s.pick == null) c = mine[Math.random() * mine.length | 0]; else if (me) c = theirs[Math.random() * theirs.length | 0]; else { const f = s.cards.find((x) => x.id === s.pick || x.pos === s.pick); c = f && s.cards.map((x, i) => [x, V[i]]).find(([x]) => x.owner !== me && !x.gone && x.pair === f.pair)?.[1] || theirs[0]; }
          if (c) { seen.add(c.id); document.querySelector(`.card[data-id="${c.id}"]`)?.click(); } }, 350); }, me);
        await p.waitForFunction(() => !document.querySelector('#endOv').hidden, null, { timeout: 150000 }); await p.evaluate(() => clearInterval(__bot));
        say('match ends ' + await p.evaluate(() => JSON.stringify((mdState().gs || mdState().s).score)))
      }
    },
    leave: (p) => p.evaluate(() => { dispatchEvent(new Event('pagehide')); }), bye: (p) => shown(p, '#onlineB'),
  },
  'crater-clash': {
    open: async (p) => { await see(p, () => window.NET && window.actions !== 0); await p.evaluate(() => { closeSheet(); actions.online(); }); await press(p, '[data-act=oc]'); },
    async play(p, me, say) {
      for (const round of ['match', 'rematch']) {
        if (round === 'rematch') await press(p, '#againB');
        await see(p, () => craterState()?.mode === 'online' && !craterState().over); say(`${round} starts ` + await p.evaluate(() => G.map + ' ' + G.seed));
        await p.evaluate(() => { clearInterval(window.__bot); window.__log = []; for (const t of G.tanks) t.hp = 25; /* both sides do this before the first shot, so it stays fair and short */ let shot = -1; window.__bot = setInterval(() => { if (!G || G.over) return; const t = G.turn; if (__log.length <= G.turns && G.state === 'aim') { let h = 0; for (let i = 0; i < mask.length; i += 7) h = (h * 31 + mask[i]) | 0; __log[G.turns] = h + ':' + G.tanks.map((t) => Math.round(t.hp)).join('/'); }
          if (G.state === 'aim' && !t.remote && shot !== G.turns) { shot = G.turns; const pl = aiPlan(Object.assign(Object.create(t), { ai: false })); t.f = pl.f; t.el = pl.el; t.pw = pl.pw; setTimeout(() => G && !G.over && fire(t), 250); } }, 100); });
        if (round === 'rematch') { await see(p, () => __log.length > 1); break; } await p.waitForFunction(() => craterState()?.over, null, { timeout: 150000 }); await shown(p, '#againB'); const l = await p.evaluate(() => { clearInterval(__bot); return __log; }); say(`match ends after ${l.length} turns ` + l.join(' '))
      }
    },
    leave: (p) => p.evaluate(() => actions.home()), bye: (p) => see(p, () => !NET.st.on),
  },
  'trap-card-baseball': {
    open: (p) => press(p, '#createBtn'),
    async play(p, me, say) {
      for (const round of ['match', 'rematch']) {
        if (round === 'rematch') await press(p, '#againBtn');
        await see(p, () => tcb.M?.mode === 'online' && !tcb.M.g.over); say(`${round} starts`);
        await p.evaluate((host) => { clearInterval(window.__bot); window.__bot = setInterval(() => { const M = tcb.M; if (!M || M.g.over) return; const W = tcb.WB, bat = W.batSide(M.g) === M.me; if (host && M.phase === 'ready') { M.g.inn = Math.max(M.g.inn, 3); M.g.score = [0, 3]; } // the home side leads in the last inning, so one half is enough
          if (M.phase === 'ready' && !bat && !M.__pp) { M.__pp = 1; tcb.ctl.aim.x = tcb.ctl.aim.y = 0; tcb.pressPitch(); setTimeout(() => tcb.pressPitch(), 450); setTimeout(() => { M.__pp = 0; }, 1500); }
          if (M.phase === 'pitch' && bat && M.__done !== M.p && M.pa) { M.__done = M.p; const sw = { sw: true, dt: 0.01, cx: M.p.ex + 0.3, cy: M.p.ey + 0.3, h: 1 }; setTimeout(() => (host ? tcb.hostSwing(sw) : tcb.net.peer?.r.send(JSON.stringify({ k: 'sw', sw }))), 900); }
          if (M.play?.pend && !M.decSent && !document.getElementById('decide').hidden) { const b = [...document.querySelectorAll('#decide [data-go], #decide [data-to]')].filter((x) => x.offsetParent); b[0]?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } }, 60); }, !me);
        await see(p, () => tcb.M.g.log.length >= 4); say('pitches and hits happen'); if (round === 'rematch') break;
        await p.waitForFunction(() => tcb.M?.g.over && !document.querySelector('#endOv').hidden, null, { timeout: me ? 60000 : 75000 }); say('match ends ' + await p.evaluate(() => tcb.M.g.score.join('-') + ' ' + tcb.M.g.log.length + ' plays'));
      }
    },
    leave: (p) => p.evaluate(() => tcb.quit()), bye: (p) => shown(p, '#createBtn'),
  },
  jampede: {
        open: async (p) => { await see(p, () => window.jam && window.NET); await p.evaluate(() => { jam.save.name = 'Host'; }); await p.click('text=Play Online'); await p.click('text=Continue'); await p.click('text=New room'); await p.waitForSelector('.code', T); },
    enter: async (p, code) => { await see(p, () => window.jam && window.NET); await p.evaluate(() => { jam.save.name = 'Guest'; }); await p.click('text=Play Online'); await p.click('text=Continue'); await p.fill('#cd', code); await p.click('text=Join'); },
    async play(p, me, say) {
      await see(p, () => jam.L && jam.L.slots.filter(Boolean).length === 2); say('both in the lobby');
      if (me) await p.click('.btn.go'); else { await see(p, () => jam.L.slots[1]?.ready); await p.click('text=Start match'); }
      await see(p, () => jam.G && jam.G.count <= 0 && jam.G.S.t > 1); say('match starts'); await p.keyboard.press('Space');
      await p.evaluate(() => { const o = window.__o = new Set(), w = window.__w = { frames: 0, msgs: 0, t: jam.G.S.t }, f = () => { w.frames++; requestAnimationFrame(f); }, on = NET.onmsg; f(); NET.onmsg = (...a) => { w.msgs++; on(...a); };
        setInterval(() => { for (const j of jam.G?.S.jars || []) o.add(j.o); }, 30); setInterval(() => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'Space', key: ' ' })); }, 400); });
      const stats = () => p.evaluate(() => JSON.stringify({ ...__w, now: jam.G?.S.t, jarsFrom: [...__o], phase: jam.G?.S.over, P: jam.G?.S.P.map((q) => [q.x, q.y, q.out, q.trap].join()) })); await wait(8000); say('stats ' + await stats());
      await p.waitForFunction(() => __o.has(0) && __o.has(1), null, { timeout: 30000, polling: 200 }).catch(async (e) => { console.log('     jampede', me, await stats()); throw e; }); say("both players' jars land on this screen");
    },
    leave: (p) => p.evaluate(() => jam.acts.leave()), bye: (p) => see(p, () => jam.G.S.P.some((q) => q.bot === 2)),
  },
  'line-mafia': {
    guests: 2, // needs three players
    prep: (p, n) => p.addInitScript((n) => { localStorage.setItem('lm-name', JSON.stringify('Player' + n)); if (n === 1) { const real = Date.now; Date.now = () => real() + 90000; } }, n), // one player's computer clock is 90 s fast
    open: (p) => press(p, '#createBtn'),
    async play(p, me, say) {
      if (!me) { await see(p, () => document.querySelectorAll('#lobbyPlayers .pl').length === 3); await press(p, '#hostSet [data-l="2"]'); await wait(1500); await press(p, '#startBtn'); }
      for (const round of ['round 1', 'round 2']) {
        await shown(p, '#game'); await see(p, () => /drawing|Your turn/.test(document.querySelector('#st1').textContent)); say(`${round} starts`); if (round === 'round 2') break; let drew = 0;
        for (const t0 = Date.now(); Date.now() - t0 < 240000;) { // do whatever this screen asks for
          const s = await p.evaluate(() => ({ t: document.querySelector('#st1').textContent, guess: document.querySelector('#guessForm').getClientRects().length > 0, over: !document.querySelector('#result').hidden && document.querySelector('#result').getClientRects().length > 0, n: document.querySelector('#st2').textContent }));
          if (s.over) break;
          if (/Your turn/.test(s.t) && s.n !== drew) { await wait(900); const b = await p.locator('#paper').boundingBox(); await p.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.4); await p.mouse.down(); await p.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.6, { steps: 8 }); await p.mouse.up(); drew = s.n; }
          else if (/Tap a player/.test(s.t)) await p.evaluate(() => document.querySelector('#roster .pl.vote')?.click()).catch(() => {});
          else if (s.guess && drew !== 'guessed') { drew = 'guessed'; await p.fill('#guessIn', 'zzz'); await p.keyboard.press('Enter'); }
          await wait(400);
        }
        await shown(p, '#result'); say(`${round} result: ` + await p.evaluate(() => document.querySelector('#result').textContent.slice(0, 60)));
        if (round === 'round 1' && !me) { await wait(2000); await press(p, '#nextBtn'); } if (round === 'round 1') await see(p, () => document.querySelector('#result').hidden);
      }
    },
    leave: (p) => p.evaluate(() => document.querySelector('#leave2Btn').click()), bye: (p) => see(p, () => document.querySelectorAll('#roster .pl, #lobbyPlayers .pl').length < 6 && /left/.test(document.querySelector('#msgs').textContent)),
  },
};

const want = argv.filter((a) => a in GAMES), fails = [], HOSTDIR = opt('host'), GUESTDIR = opt('guest');
const b = await chromium.launch({ args: process.platform === 'darwin' ? ['--headless=new', '--use-angle=metal', '--enable-gpu'] : [] });
async function page(name, g, n) {
  const c = await b.newContext({ viewport: { width: 960, height: 600 } }), p = await c.newPage();
  p.on('pageerror', (e) => { fails.push(`${name}: ${e.message}`); console.log(`FAIL ${name}: page error ${(e.stack || e.message).slice(0, 300)}`); });
  p.on('console', (m) => ['warning', 'error'].includes(m.type()) && /permission|room|relay|firebase|Error/i.test(m.text()) && console.log(`     ${name}: ${m.text().slice(0, 200)}`));
  if (STRICT) await p.addInitScript(() => { const P = RTCPeerConnection; window.RTCPeerConnection = class extends P { constructor(c) { super({ ...c, iceTransportPolicy: 'relay' }); } }; });
  if (FAR) await p.addInitScript(() => { const P = RTCPeerConnection; window.RTCPeerConnection = class extends P { constructor(c) { super(c); this.addEventListener('connectionstatechange', () => console.warn('room link: ' + this.connectionState)); } }; }); // shows whether the computers met directly
  await GAMES[g].prep?.(p, n); return p;
}
async function side(g, n, code, publish) { // n: 0 the host, 1.. the guests
  const G = GAMES[g], name = `${g} ${n ? 'guest' + (G.guests ? n : '') : 'host'}`, t0 = Date.now(), log = [], say = (m) => { log.push(m); console.log(`ok   ${name}: ${m} (${((Date.now() - t0) / 1000).toFixed(0)}s)`); };
  const p = await page(name, g, n);
  try {
    if (!n) { await p.goto(`${URL0}/${g}/`); await G.open(p); const c = await roomCode(p); say(`room ${c}`); publish(c); }
    else { const c = await code; if (G.enter) { await p.goto(`${URL0}/${g}/`); await G.enter(p, c); } else await join(p, g, c); }
    await G.play(p, n, say);
    if (n === 1) { await G.leave(p); say('leaves'); await wait(3000); } else if (!n) { await G.bye(p); say('sees the friend leave'); await wait(1500); }
    else await wait(6000);
  } catch (e) { fails.push(`${name}: ${e.message.split('\n')[0]}`); console.log(`FAIL ${name}: after "${log.at(-1) || 'opening'}": ${e.message.slice(0, 200)} | ${await p.evaluate(() => document.querySelector('#toast')?.textContent).catch(() => '')}`);
    await p.screenshot({ path: path.join(process.env.SHOTS || '/tmp', name.replace(' ', '-') + '.png') }).catch(() => {}); publish?.(''); }
  await p.context().close(); return log;
}
await Promise.all((want.length ? want : Object.keys(GAMES)).map(async (g) => {
  const others = Array.from({ length: GAMES[g].guests || 1 }, (_, i) => i + 1); let put; const code = new Promise((r) => { put = r; });
  if (HOSTDIR) { await side(g, 0, null, (c) => fs.writeFileSync(path.join(HOSTDIR, g + '.code'), c)); return; }
  if (GUESTDIR) { await Promise.all(others.map((n) => side(g, n, fs.readFileSync(path.join(GUESTDIR, g + '.code'), 'utf8').trim()))); return; }
  const logs = await Promise.all([side(g, 0, null, put), ...others.map((n) => side(g, n, code))]);
  const same = logs.map((l) => l.filter((m) => /^match ends|^round . result/.test(m)).join('|')); if (g !== 'memory-duel' && new Set(same).size > 1) { fails.push(g + ' screens disagree'); console.log(`FAIL ${g}: the screens disagree about the result:\n  ${same.join('\n  ')}`); }
}));
await b.close(); srv.close(); console.log(fails.length ? `${fails.length} FAILED\n` + fails.join('\n') : 'all good'); process.exit(fails.length ? 1 : 0);
