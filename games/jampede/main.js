// Jampede: menus, input, HUD, the match loop, and keeping online machines in step.
(() => {
  const J = globalThis.JP, { FLAV, icon, thumb, THEME } = globalThis.JI, A = globalThis.JA, $ = (s) => document.querySelector(s), ui = $('#ui'), hud = $('#hud'), N = () => window.NET;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), clamp = (v, a, b) => Math.max(a, Math.min(b, v | 0)), pick = (a) => a[(Math.random() * a.length) | 0];
  const save = Object.assign({ name: '', c: 0, map: -1, bots: 5, lv: 2, teams: false, need: 2, mute: false, music: true, best: 0, stage: 0, seen: false }, (() => { try { return JSON.parse(localStorage.getItem('jampede-save')); } catch { return null; } })() || {});
  save.c = clamp(save.c, 0, 7); const store = () => { try { localStorage.setItem('jampede-save', JSON.stringify(save)); } catch { /* private mode */ } };
  if (!save.name) save.name = pick(['Marmalade', 'Crumpet', 'Biscuit', 'Pudding', 'Waffles', 'Nutmeg']) + ((Math.random() * 90 + 10) | 0);
  const BOTS = ['Clove', 'Dumpling', 'Pretzel', 'Sorrel', 'Turnip', 'Mochi', 'Custard', 'Radish', 'Scone', 'Fig'], SAYS = ['Hi!', 'Ready?', 'Nice one!', 'Oops', 'Help!', 'Again!'];
  const V = JV.View($('#c')); const FACES = V.portraits(), THUMB = J.MAPS.map((_, i) => thumb(i).toDataURL()); A.set(save.mute, save.music);
  let screen = '', G = null, T = null, L = null, paused = false, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, listOff = null;
  const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('up'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('up'), 3200); };
  const cleanName = (n) => String(n || '').replace(/[<>&"'`\\\u0000-\u001f]/g, '').trim().slice(0, 12) || 'Player';

  // ---------- menus
  const acts = {}; const show = (name, html) => { screen = name; ui.innerHTML = html; if (name !== 'rooms' && listOff) { listOff(); listOff = null; } };
  ui.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; A.on(); A.play('ui'); const [k, ...v] = b.dataset.a.split(':'); acts[k]?.(...v); });
  const seg = (k, opts, cur, dis) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-a="${k}:${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}" ${dis ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
  const mapGrid = (cur, act) => `<div class="maps"><button class="map ${cur < 0 ? 'on' : ''}" data-a="${act}:-1"><div class="any">?</div><span>Surprise me</span></button>${J.MAPS.map((m, i) => `<button class="map ${cur === i ? 'on' : ''}" data-a="${act}:${i}"><img src="${THUMB[i]}" alt=""><span>${m.name}</span></button>`).join('')}</div>`;
  const facesHtml = (c) => `<div class="faces">${J.CHARS.map((k, i) => `<button class="face ${i === c ? 'on' : ''}" data-a="face:${i}" aria-pressed="${i === c}"><img src="${FACES[i]}" alt="">${k.name}</button>`).join('')}</div>`;
  const meter = (k) => `<div class="meter">${[['Jars', k.jars, 8], ['Reach', k.range, 8], ['Speed', k.speed, 9]].map(([n, [a, b], m]) => `<span>${n}</span><div>${Array.from({ length: m }, (_, i) => `<i class="${i < a ? 'now' : i < b ? 'max' : ''}"></i>`).join('')}</div>`).join('')}</div>`;
  const charInfo = (c) => { const k = J.CHARS[c]; return `<div class="row"><h2>${k.name}</h2><span class="muted">${k.kind}</span></div>${meter(k)}<div class="skill"><b>${k.skill}</b> <span class="muted">every ${k.cd}s</span><br>${k.desc}</div>`; };

  function home() {
    G = null; T = null; hud.hidden = true; A.band(true);
    show('home', `<section class="screen" id="home"><div><h1 id="logo">Jampede</h1><p id="tag">Drop jars. Dodge jam. Last critter standing.</p></div><div id="homeB"><div class="row"><button class="btn go" data-a="tour">Pantry Tour</button><button class="btn go" data-a="rooms" ${window.JP_OFFLINE ? 'hidden' : ''}>Play Online</button><button class="btn go" data-a="quick">Bot Battle</button></div><div class="row"><button class="btn sm" data-a="help">How to play</button><button class="btn sm" data-a="board">Leaderboard</button><button class="btn sm" data-a="mute" id="mu">${save.mute ? 'Sound off' : 'Sound on'}</button><button class="btn sm" data-a="music">${save.music ? 'Music on' : 'Music off'}</button></div></div></section>`);
  }
  let after = null;
  function choose(next, title, back = 'home') { after = next; show('char', `<section class="screen"><div class="label side panel"><div class="bar"><button class="btn sm" data-a="${back}">Back</button><h2>${title}</h2></div>${facesHtml(save.c)}<div id="ci">${charInfo(save.c)}</div><button class="btn go" data-a="chosen">Continue</button></div></section>`); }
  Object.assign(acts, {
    home() { N()?.leave(); L = null; home(); },
    mute() { save.mute = !save.mute; A.set(save.mute, save.music); store(); if (screen === 'home') home(); else pauseMenu(); }, music() { save.music = !save.music; A.set(save.mute, save.music); store(); if (screen === 'home') home(); else pauseMenu(); },
    face(i) { save.c = clamp(i, 0, 7); store(); ui.querySelectorAll('.face').forEach((b, k) => { b.classList.toggle('on', k === save.c); b.setAttribute('aria-pressed', k === save.c); }); const ci = $('#ci'); if (ci) ci.innerHTML = charInfo(save.c); },
    chosen() { after(); }, tour() { choose(() => tourStart(), 'Pick your critter'); }, quick() { choose(setup, 'Pick your critter'); },
    help() { const its = J.ITEMS.map((t, i) => t && `<div data-i="${i}"><p><b>${t.name}</b>${t.desc}</p></div>`).filter(Boolean).join(''); const back = paused ? 'pause' : 'home';
      show('help', `<section class="screen"><div class="label center panel"><div class="bar"><h2>How to play</h2><button class="btn sm" data-a="${back}">Back</button></div><p>Jars burst in a cross of jam. Break crates to find items, and catch rivals in the jam: they get stuck in jelly. <b>Touch a stuck rival to pop them.</b> The jars and peppers they picked up scatter across the map for anyone to grab. Touch a stuck teammate to free them. Stuck yourself? Use a <b>Fork</b> or wait for a teammate. Otherwise the jelly sets after five seconds and you are out. Jars block the way, so don't box yourself in.</p><p>Jam stains the floor. Your own stains speed you up and everyone else's slow you down. In the last minute the pantry boils over from the edges, so head for the middle.</p><p><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> or <kbd>WASD</kbd> move &nbsp; <kbd>Space</kbd> jar &nbsp; <kbd>Z</kbd> or <kbd>Q</kbd> use item &nbsp; <kbd>X</kbd> or <kbd>E</kbd> skill &nbsp; <kbd>Esc</kbd> pause. On a phone, use the stick and buttons.</p><h3>Items</h3><div class="helpg">${its}</div></div></section>`); ui.querySelectorAll('[data-i]').forEach((d) => d.prepend(icon(+d.dataset.i, 96, true))); },
    board() { show('board', '<section class="screen"><div class="label center panel" style="width:min(400px,calc(100vw - 20px))"><div class="bar"><h2>Pantry Tour</h2><button class="btn sm" data-a="home">Back</button></div><div class="dark"><div id="lb"></div></div></div></section>'); leaderboard($('#lb'), 'jampede').show(0); },
  });

  function setup() {
    const o = save; show('setup', `<section class="screen"><div class="label center panel"><div class="bar"><button class="btn sm" data-a="quick">Back</button><h2>Bot Battle</h2></div>${mapGrid(o.map, 'smap')}<p class="muted">${o.map < 0 ? 'A different map every round.' : J.MAPS[o.map].tip}</p><div class="opt"><span>Rivals</span>${seg('sbots', [1, 3, 5, 7].map((n) => [n, n]), o.bots)}<span>Skill</span>${seg('slv', [[1, 'Easy'], [2, 'Normal'], [3, 'Hard']], o.lv)}<span>Sides</span>${seg('steam', [[0, 'Free for all'], [1, 'Two teams']], +o.teams)}<span>First to</span>${seg('sneed', [1, 2, 3].map((n) => [n, n + (n > 1 ? ' wins' : ' win')]), o.need)}</div><button class="btn go" data-a="sgo">Start</button></div></section>`);
  }
  const set = (k, f) => (v) => { save[k] = f(v); store(); setup(); }; Object.assign(acts, { smap: set('map', Number), sbots: set('bots', Number), slv: set('lv', Number), steam: set('teams', (v) => v === '1'), sneed: set('need', Number),
    sgo() { const ps = [{ name: save.name, c: save.c, team: 0, bot: 0 }], names = BOTS.slice().sort(() => Math.random() - 0.5), cs = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => c !== save.c).sort(() => Math.random() - 0.5); for (let i = 0; i < save.bots; i++) ps.push({ name: names[i], c: cs[i], team: (i + 1) % 2, bot: save.lv }); match({ kind: 'quick', map: save.map, teams: save.teams, need: save.need, players: ps, me: 0, time: 240 }); } });

  // ---------- Pantry Tour: escalating solo matches, a perk between stages, three lives, one leaderboard
  const PERKS = [{ i: 'jar', n: 'Spare Jar', d: 'Start with one more jar.', f: (p) => { p.jars++; } }, { i: 'spoon', n: 'Longer Spoon', d: 'Start with one more reach.', f: (p) => { p.range++; } }, { i: 'pepper', n: 'Warm-up', d: 'Start one step faster.', f: (p) => { p.spd++; } }, { i: 'fork', n: 'Pocket Fork', d: 'Start every stage with a fork.', f: (p) => { p.held.push(J.IT.fork); } }, { i: 'clogs', n: 'Own Clogs', d: 'Kick jars from the start.', once: 1, f: (p) => { p.kick = true; } }, { i: 'mitts', n: 'Own Mitts', d: 'Throw jars from the start.', once: 1, f: (p) => { p.mitt = true; } }, { i: 'cork', n: 'Quick Hands', d: 'Your skill recharges a fifth faster.', f: (p) => { p.cdm = (p.cdm || 1) * 0.8; } }, { i: 'pickle', n: 'Second Helping', d: 'Gain a life right now.', life: 1 }];
  function tourStart() { T = { n: 0, lives: 3, score: 0, perks: [] }; tourStage(); }
  function tourStage() { const n = T.n, lv = n < 2 ? 1 : n < 7 ? 2 : 3, bots = Math.min(7, 2 + Math.ceil(n * 0.6)), cs = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => c !== save.c).sort(() => Math.random() - 0.5), names = BOTS.slice().sort(() => Math.random() - 0.5), ps = [{ name: save.name, c: save.c, team: 0, bot: 0 }]; for (let i = 0; i < bots; i++) ps.push({ name: names[i], c: cs[i], team: i + 1, bot: n < 7 && i === 0 && n > 0 ? Math.min(3, lv + 1) : lv }); match({ kind: 'tour', map: n % 6, need: 1, players: ps, me: 0, time: 200 }); }
  function tourDone(S) {
    const p = S.P[0], won = S.winner === 0, mult = 1 + T.n * 0.25, got = Math.round((p.score + (won ? 1000 + Math.round(S.left) * 5 : 0)) * mult); T.score += got; if (!won) T.lives--;
    if (won) save.stage = Math.max(save.stage, T.n + 1); save.best = Math.max(save.best, T.score); store(); A.play(won ? 'win' : 'lose'); hud.hidden = true; A.band(true);
    if (!won && T.lives <= 0) return over();
    if (!won) return show('tour', `<section class="screen"><div class="label center panel" style="text-align:center"><h2>Out on stage ${T.n + 1}</h2><p>+${got.toLocaleString()} points. ${T.lives} ${T.lives === 1 ? 'life' : 'lives'} left.</p><button class="btn go" data-a="tnext">Try again</button><button class="btn sm" data-a="tquit">End the tour</button></div></section>`);
    T.n++; const pool = PERKS.filter((k) => !(k.once && T.perks.includes(k)) && !(k.life && T.lives >= 5)).sort(() => Math.random() - 0.5).slice(0, 3); T.offer = pool;
    show('tour', `<section class="screen"><div class="label center panel"><div class="bar"><h2>Stage ${T.n} cleared</h2><b>${T.score.toLocaleString()}</b></div><p>+${got.toLocaleString()} points. Next: <b>${J.MAPS[T.n % 6].name}</b>. ${J.MAPS[T.n % 6].tip} Take one thing with you:</p><div class="perks">${pool.map((k, i) => `<button class="perk" data-a="perk:${i}"><b>${k.n}</b>${k.d}</button>`).join('')}</div></div></section>`); ui.querySelectorAll('.perk').forEach((b, i) => b.prepend(icon(J.IT[pool[i].i], 128)));
  }
  function over() { show('tour', `<section class="screen"><div class="label center panel" style="width:min(430px,calc(100vw - 20px));text-align:center"><h2>Tour over</h2><p>You reached stage ${T.n + 1} with</p><h1 style="font-size:46px;color:var(--jam)">${T.score.toLocaleString()}</h1><div class="row" style="justify-content:center"><button class="btn go" data-a="tour">Play again</button><button class="btn" data-a="share">Share</button><button class="btn" data-a="home">Menu</button></div><div class="dark" style="flex-direction:column;align-items:center;gap:12px"><div id="lb"></div><div id="ad"></div></div></div></section>`); leaderboard($('#lb'), 'jampede').show(T.score); adBanner($('#ad')); }
  Object.assign(acts, { tnext: () => tourStage(), tquit: () => over(), perk(i) { const k = T.offer[i]; if (!k) return; if (k.life) T.lives++; else T.perks.push(k); tourStage(); }, share() { navigator.share({ title: 'Jampede', text: `I reached stage ${T.n + 1} of the Pantry Tour in Jampede with ${T.score.toLocaleString()} points. Beat that!`, url: 'https://rank-game.com/games/jampede' }).catch(() => {}); } });

  // ---------- online: room list, lobby
  function rooms() {
    show('rooms', `<section class="screen"><div class="label center panel" id="rooms"><div class="bar"><button class="btn sm" data-a="home">Back</button><h2>Rooms</h2><button class="btn go" style="font-size:17px;padding:8px 16px" data-a="mk">New room</button></div><div class="row" style="flex-wrap:nowrap"><input type="text" id="nm" maxlength="12" value="${esc(save.name)}" aria-label="Your name" placeholder="Your name"><input type="text" id="cd" maxlength="5" aria-label="Room code" placeholder="Room code" autocapitalize="characters"><button class="btn" data-a="code">Join</button></div><div class="list" id="rl"><p class="empty muted">Looking for rooms…</p></div></div></section>`);
    $('#nm').onchange = (e) => { save.name = cleanName(e.target.value); e.target.value = save.name; store(); }; $('#cd').onkeydown = (e) => { if (e.key === 'Enter') acts.code(); };
    const go = () => { if (screen !== 'rooms' || listOff) return; listOff = N().list((rs) => { const l = $('#rl'); if (!l) return; l.innerHTML = rs.length ? rs.sort((a, b) => (a.phase !== 'lobby') - (b.phase !== 'lobby') || b.n - a.n).map((r) => `<button class="room" data-a="join:${/^[A-Z2-9]{5}$/.test(r.code) ? r.code : ''}" ${r.phase !== 'lobby' || r.n >= 8 ? 'disabled' : ''}>${r.map >= 0 && r.map < 6 ? `<img src="${THUMB[r.map]}" alt="">` : '<h2 style="text-align:center">?</h2>'}<span><b>${esc(r.name)}</b><span class="muted">${r.map >= 0 && r.map < 6 ? J.MAPS[r.map].name : 'Any map'}, ${r.mode === 'teams' ? 'two teams' : 'free for all'}${r.phase !== 'lobby' ? ', match on' : ''}</span></span><em>${r.n}/8</em></button>`).join('') : '<p class="empty muted">No open rooms right now. Make one and share its code, or add bots while you wait.</p>'; }, () => { const l = $('#rl'); if (l) l.innerHTML = '<p class="empty muted">The room list is offline. You can still play the bots.</p>'; }); };
    if (N()) go(); else addEventListener('net-ready', go, { once: true });
  }
  const mySlot = () => L.slots.findIndex((s) => s && s.pid === N().st.me), freeSlot = () => L.slots.findIndex((s) => !s);
  const slot = (pid, n, c, i, bot = 0) => ({ pid, n, c, team: i % 2, ready: !!bot, bot }), roomInfo = () => ({ map: L.map, mode: L.teams ? 'teams' : 'ffa' });
  Object.assign(acts, {
    rooms() { if (!save.name) save.name = 'Player'; choose(rooms, 'Pick your critter'); },
    async mk() { if (acts.busy) return; if (!N()) return toast('Still connecting. Try again in a moment.'); acts.busy = 1; toast('Opening a room…'); const c = await N().create({ name: `${save.name}'s pantry`, pub: true, map: -1, mode: 'ffa' }); acts.busy = 0; if (!c) return toast("Couldn't open a room. Check your connection."); L = { host: true, pub: true, map: -1, teams: false, need: 2, slots: Array(8).fill(null) }; L.slots[0] = slot(N().st.me, save.name, save.c, 0); L.slots[0].ready = true; lobby(); },
    async join(c) { if (!c || acts.busy) return; if (!N()) return toast('Still connecting. Try again in a moment.'); acts.busy = 1; toast('Joining…'); const why = await N().join(c); acts.busy = 0; if (why) { toast(why); if (screen !== 'rooms') rooms(); } else show('wait', '<section class="screen"><div class="label center panel" style="width:320px;text-align:center"><h2>Connecting…</h2><button class="btn" data-a="leave">Cancel</button></div></section>'); },
    code() { const c = $('#cd').value.trim().toUpperCase(); if (!/^[A-Z2-9]{5}$/.test(c)) return toast('Codes are five letters or numbers.'); acts.join(c); },
    leave() { N()?.leave(); L = null; G = null; hud.hidden = true; paused = false; A.band(true); rooms(); },
    lmap(v) { if (L.host) { L.map = clamp(v, -1, 5); sync(true); } }, lteam(v) { if (L.host) { L.teams = v === '1'; sync(true); } }, lneed(v) { if (L.host) { L.need = clamp(v, 1, 3); sync(); } }, lpub(v) { if (L.host) { L.pub = v === '1'; N().update({ pub: L.pub }); sync(); } },
    lbot(i) { if (L.host && !L.slots[i]) { const used = L.slots.map((s) => s && s.c); L.slots[i] = slot('', pick(BOTS), [0, 1, 2, 3, 4, 5, 6, 7].find((c) => !used.includes(c)) ?? 0, +i, 2); sync(); } }, lrm(i) { const s = L.slots[i]; if (!L.host || !s || s.pid === N().st.me) return; if (s.pid) { N().send({ k: 'bye' }, false, s.pid); setTimeout(() => N().kick(s.pid), 200); } L.slots[i] = null; sync(); },
    lside() { const s = L.slots[mySlot()]; if (L.host) { s.team ^= 1; sync(); } else N().send({ k: 'set', team: s.team ^ 1 }); }, lready() { N().send({ k: 'set', ready: !L.slots[mySlot()].ready }); }, lchar(i) { save.c = clamp(i, 0, 7); store(); if (L.host) { L.slots[mySlot()].c = save.c; sync(); } else N().send({ k: 'set', c: save.c }); },
    say(i) { if (L.host) { N().send({ k: 'say', i: +i, s: mySlot() }); said(mySlot(), +i); } else N().send({ k: 'say', i: +i }); },
    copy() { const url = `https://rank-game.com/games/jampede#${N().st.code}`; navigator.share({ title: 'Jampede', text: `Join my Jampede room. Code: ${N().st.code}`, url }).catch(() => {}); },
    lgo() { if (!L.host) return; const on = L.slots.map((s, i) => s && { ...s, i }).filter(Boolean); if (on.length < 2) return toast('You need at least one more player or bot.'); if (on.some((s) => !s.ready)) return toast('Someone is not ready yet.'); if (L.teams && new Set(on.map((s) => s.team)).size < 2) return toast('Put someone on each team.');
      N().update({ phase: 'play' }); L.who = on.map((s) => s.pid); match({ kind: 'net', map: L.map, teams: L.teams, need: L.need, time: 240, me: on.findIndex((s) => s.pid === N().st.me), players: on.map((s) => ({ name: s.n, c: s.c, team: s.team, bot: s.bot })) }); },
  });
  const sync = (doc) => { N().send({ k: 'lobby', L: { pub: L.pub, map: L.map, teams: L.teams, need: L.need, slots: L.slots } }); if (doc) N().update(roomInfo()); if (screen === 'lobby') lobby(); };
  function lobby() {
    const mine = L.slots[mySlot()]; if (!mine) return; const h = L.host, top = ui.querySelector('.panel')?.scrollTop || 0;
    show('lobby', `<section class="screen"><div class="label center panel"><div class="bar"><button class="btn sm" data-a="leave">Leave</button><h2 class="code" title="Room code">${N().st.code}</h2><button class="btn sm" data-a="copy">Invite</button></div>
      <div class="slots">${L.slots.map((s, i) => { const f = s ? FLAV[L.teams ? s.team : L.slots.slice(0, i).filter(Boolean).length % 8][1] : ''; return s ? `<div class="slot" style="--f:${f}" data-s="${i}"><img src="${FACES[clamp(s.c, 0, 7)]}" alt=""><span>${esc(s.n)}</span><small class="${s.ready ? 'ok' : ''}">${s.bot ? 'Bot' : i === 0 && s.pid ? 'Host' : s.ready ? 'Ready' : 'Choosing'}${L.teams ? (s.team ? ', blue' : ', red') : ''}</small>${h && s.pid !== N().st.me ? `<button class="x" data-a="lrm:${i}" aria-label="Remove ${esc(s.n)}">×</button>` : ''}</div>` : `<button class="slot open" data-a="lbot:${i}" ${h ? '' : 'disabled'}>${h ? 'Add a bot' : 'Open'}</button>`; }).join('')}</div>
      <div class="says">${SAYS.map((t, i) => `<button class="btn sm" data-a="say:${i}">${t}</button>`).join('')}</div>
      <div class="faces" style="grid-template-columns:repeat(8,1fr);gap:6px">${J.CHARS.map((k, i) => `<button class="face ${i === mine.c ? 'on' : ''}" data-a="lchar:${i}" aria-label="${k.name}" title="${k.skill}: ${k.desc}" style="padding:0"><img src="${FACES[i]}" alt=""></button>`).join('')}</div><p><b>${J.CHARS[mine.c].name}, ${J.CHARS[mine.c].skill}.</b> ${J.CHARS[mine.c].desc}</p>
      ${h ? mapGrid(L.map, 'lmap') : `<p class="row"><b>Map:</b> ${L.map < 0 ? 'a different one every round' : J.MAPS[L.map].name + '. ' + J.MAPS[L.map].tip}</p>`}
      <div class="opt"><span>Sides</span><div class="row">${seg('lteam', [[0, 'Free for all'], [1, 'Two teams']], +L.teams, !h)}${L.teams ? '<button class="btn sm" data-a="lside">Switch side</button>' : ''}</div><span>First to</span>${seg('lneed', [1, 2, 3].map((n) => [n, n + (n > 1 ? ' wins' : ' win')]), L.need, !h)}<span>Room</span>${seg('lpub', [[1, 'Listed'], [0, 'Code only']], +L.pub, !h)}</div>
      ${h ? '<button class="btn go" data-a="lgo">Start match</button>' : `<button class="btn go" data-a="lready">${mine.ready ? 'Not ready' : 'Ready'}</button>`}</div></section>`); ui.querySelector('.panel').scrollTop = top;
  }
  function said(s, i) { const t = SAYS[i]; if (!t) return; if (screen === 'lobby') { const e = ui.querySelector(`[data-s="${s}"]`); if (!e) return; e.querySelector('.bub')?.remove(); e.insertAdjacentHTML('beforeend', `<div class="bub">${t}</div>`); setTimeout(() => e.querySelector('.bub')?.remove(), 2200); } A.play('ui'); }

  function wire(n) {
    n.onjoin = (pid) => { if (n.st.host) return; n.send({ k: 'hello', n: save.name, c: save.c }); };
    n.ondrop = (pid) => { if (!L) return; const i = L.slots.findIndex((s) => s && s.pid === pid); if (i < 0) return; const nm = L.slots[i].n; L.slots[i] = null; toast(`${nm} left.`); if (G && G.kind === 'net') { const k = L.who.indexOf(pid); if (k >= 0) { L.who[k] = ''; const p = G.S.P[k]; if (p) p.bot = 2; G.conf.players[k].bot = 2; } } sync(); };
    n.onclose = (why) => { const was = L || screen === 'wait'; L = null; G = null; hud.hidden = true; paused = false; if (was) { rooms(); toast(why); } };
    n.onmsg = (pid, m) => (n.st.host ? hostMsg : guestMsg)(pid, m);
  }
  if (window.NET) wire(window.NET); else addEventListener('net-ready', () => { wire(window.NET); deep(); }, { once: true });
  function hostMsg(pid, m) { // never trust what a guest sends: clamp everything
    if (!L) return; const i = L.slots.findIndex((s) => s && s.pid === pid), s = L.slots[i];
    if (m.k === 'hello' && !s) { let k = freeSlot(); if (k < 0) k = L.slots.findIndex((q) => q && q.bot); if (k < 0 || G) { N().kick(pid); return; } L.slots[k] = slot(pid, cleanName(m.n), clamp(m.c, 0, 7), k); toast(`${L.slots[k].n} joined.`); A.play('take'); sync(); }
    else if (!s) return;
    else if (m.k === 'set') { if ('c' in m) s.c = clamp(m.c, 0, 7); if ('team' in m) s.team = m.team ? 1 : 0; if ('ready' in m) s.ready = !!m.ready; sync(); }
    else if (m.k === 'say') { const t = performance.now(); if (t - (s.sayT || 0) < 600) return; s.sayT = t; const q = clamp(m.i, 0, SAYS.length - 1); N().send({ k: 'say', i: q, s: i }); said(i, q); }
    else if (m.k === 'i' && G) { const k = L.who.indexOf(pid); if (k < 0) return; const r = G.rem[k] || (G.rem[k] = { q: -1, d: 0, n: [0, 0, 0], p: [0, 0, 0] }); if (!(m.q > r.q) || m.r !== G.round) return; r.q = m.q; r.d = clamp(m.d, 0, 4); for (let b = 0; b < 3; b++) { const v = m.n?.[b] | 0; if (v > r.n[b]) { r.p[b] = Math.min(2, r.p[b] + v - r.n[b]); r.n[b] = v; } } }
  }
  function guestMsg(_, m) {
    if (m.k === 'lobby') { L = Object.assign({ host: false }, m.L); if (!G || G.done) { if (screen !== 'lobby') { G = null; hud.hidden = true; } lobby(); } }
    else if (m.k === 'say') said(m.s, m.i); else if (m.k === 'bye') { N().leave(); L = null; G = null; hud.hidden = true; rooms(); toast('The host removed you from the room.'); }
    else if (m.k === 'start') { const me = m.conf.who.indexOf(N().st.me); if (me < 0) return; begin({ ...m.conf, kind: 'net', me, guest: true }, m.wins, m.round); }
    else if (!G || !G.guest || m.r !== G.round) return;
    else if (m.k === 'e') for (const e of m.e) { J.applyEv(G.S, e); fx(e); }
    else if (m.k === 's' && m.s.t > (G.snapT || 0)) { G.snapT = m.s.t; G.snapAt = performance.now(); const ack = m.a?.[G.me] ?? -1; J.applySnap(G.S, m.s, ack); if (ack > 0) G.lag += ((G.seq - ack) * J.DT * 1000 - G.lag) * 0.1; reconcile(ack); }
    else if (m.k === 'round') { G.wins = m.wins; banner(m.w); } else if (m.k === 'end') { G.wins = m.wins; results(m.rows, m.w); }
  }
  function deep() { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z2-9]{5}$/.test(c) && N() && !N().st.on && screen === 'home') { choose(() => { rooms(); acts.join(c); }, `Join room ${c}`); } }

  // ---------- a match = rounds until someone has enough wins
  function match(o) { o.tot = o.players.map(() => ({ kos: 0, caught: 0, saves: 0, crates: 0 })); begin({ ...o, m: o.map }, {}, 1); }
  function begin(o, wins, round) {
    const conf = { players: o.players, teams: !!o.teams, need: o.need, time: o.time, map: o.guest ? o.map : o.m < 0 ? (G && G.conf ? (G.S.map + 1 + ((Math.random() * 5) | 0)) % 6 : (Math.random() * 6) | 0) : o.m, seed: o.guest ? o.seed : (Math.random() * 1e9) | 0 };
    const S = J.create(conf); if (T && o.kind === 'tour') for (const k of T.perks) k.f(S.P[0]);
    G = { S, conf, kind: o.kind, me: o.me, m: o.m, need: o.need, tot: o.tot, wins, round, guest: !!o.guest, count: 3.4, acc: 0, endT: 0, watch: o.me, rem: {}, buf: [], hist: [], seq: 0, press: [0, 0, 0], n: [0, 0, 0], tick: 0, hurry: false, lag: 0, snapAt: 0, putAt: -1e4 };
    if (o.kind === 'net' && !o.guest) N().send({ k: 'start', conf: { ...conf, who: L.who }, wins, round });
    paused = false; show('play', ''); hud.hidden = false; $('#feed').innerHTML = ''; $('#big').textContent = ''; buildHud(); A.band(true); V.reset();
  }
  // sound and HUD for something that happened; the 3D side is V.event
  function fx(e) {
    const S = G.S, m = S.P[G.me], w = S.P[G.watch] || m, at = e.k === 'burst' ? [e.x, e.y] : e.p !== undefined && S.P[e.p] ? [S.P[e.p].x, S.P[e.p].y] : e.i !== undefined ? [e.i % J.W, (e.i / J.W) | 0] : [w.x, w.y], v = clamp01(1.15 - Math.hypot(at[0] - w.x, at[1] - w.y) / 13), mine = e.p === G.me; V.event(e, S, G.watch);
    if (e.k === 'take') { if (mine) { const ride = e.v === J.IT.ride, slow = ride && e.m === J.RIDE.sleepy; A.play(slow || e.v === J.IT.pickle ? 'bad' : 'take'); feed(J.ITEMS[e.v].name); if (ride) big(slow ? 'Slowpoke!' : 'Speedy!', slow ? 'You got the sleepy mouse' : 'You got the racing mouse', 1100); } } else if (e.k === 'use') { if (mine) A.play(e.k); } else if (e.k === 'warp' || e.k === 'burst' || e.k === 'smash' || e.k === 'stuck' || e.k === 'free' || e.k === 'ko' || e.k === 'kick' || e.k === 'throw' || e.k === 'skill' || e.k === 'stun' || e.k === 'vent' || e.k === 'put') { if (!(e.k === 'put' && mine && performance.now() - G.putAt < 1500)) A.play(e.k, v); }
    else if (e.k === 'parcel') { A.play('parcel'); feed('Fresh items delivered'); } else if (e.k === 'flood') A.play('flood');
    if (e.k === 'ko') { const p = S.P[e.p], b = S.P[e.by]; feed(b ? `${b.name} popped ${p.name}` : e.why === 'boil' ? `${p.name} boiled over` : `${p.name} set in jelly`); if (mine) big('Popped!', 'Watching the others'); } else if (e.k === 'free' && e.by !== e.p && S.P[e.by]) feed(`${S.P[e.by].name} freed ${S.P[e.p].name}`);
    if (e.k === 'over' && !G.guest) G.endT = 2.2;
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  function feed(t) { const f = $('#feed'), d = document.createElement('div'); d.textContent = t; f.append(d); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => d.remove(), 4000); }
  function big(t, s = '', hold = 1500) { const b = $('#big'); b.innerHTML = `${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}`; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); clearTimeout(big.t); if (hold) big.t = setTimeout(() => { b.textContent = ''; }, hold); }
  const sideName = (w) => (w < 0 ? '' : G.conf.teams ? (w ? 'Blue team' : 'Red team') : G.S.P[w].name), iWon = (w) => w >= 0 && w === G.S.P[G.me].team;
  function banner(w) { big(w < 0 ? 'Draw' : iWon(w) ? 'You win!' : `${sideName(w)} wins`, w < 0 ? 'Nobody takes the round' : `Round ${G.round}`, 0); A.play(iWon(w) ? 'win' : 'lose'); }
  function roundOver() { // host or solo
    const S = G.S, w = S.winner; if (G.kind === 'tour') { const s = S; G.done = true; return tourDone(s); }
    S.P.forEach((p, i) => { for (const k in G.tot[i]) G.tot[i][k] += p[k]; }); if (w >= 0) G.wins[w] = (G.wins[w] || 0) + 1; const net = G.kind === 'net';
    if (w >= 0 && G.wins[w] >= G.need) { const rows = S.P.map((p, i) => ({ n: p.name, c: p.c, t: p.team, w: G.wins[p.team] || 0, ...G.tot[i] })); if (net) { N().send({ k: 'end', r: G.round, wins: G.wins, w, rows }); N().update({ phase: 'lobby' }); L.slots.forEach((s) => { if (s && s.pid && s.pid !== N().st.me) s.ready = false; }); } return results(rows, w); }
    if (net) N().send({ k: 'round', r: G.round, wins: G.wins, w }); banner(w); G.nextT = 2.8;
  }
  function results(rows, w) {
    G.done = true; const won = iWon(w), title = won ? 'You win the match!' : `${sideName(w)} wins the match`; hud.hidden = true; A.play(won ? 'win' : 'lose'); $('#big').textContent = '';
    show('end', `<section class="screen"><div class="label center panel"><h2>${esc(title)}</h2><table><tr><th>Player</th><th>Wins</th><th>Pops</th><th>Caught</th><th>Saves</th><th>Crates</th></tr>${rows.map((r, i) => ({ ...r, i })).sort((a, b) => b.w - a.w || b.kos - a.kos).map((r) => `<tr class="${r.i === G.me ? 'me' : ''}"><td><img src="${FACES[clamp(r.c, 0, 7)]}" alt=""><span class="pip" style="background:${FLAV[G.conf.teams ? r.t & 1 : r.i % 8][1]}"></span>${esc(r.n)}</td>${['w', 'kos', 'caught', 'saves', 'crates'].map((k) => `<td>${r[k] | 0}</td>`).join('')}</tr>`).join('')}</table><div class="row" style="justify-content:center">${G.kind === 'net' ? '<button class="btn go" data-a="back">Back to the room</button>' : '<button class="btn go" data-a="sgo">Play again</button><button class="btn" data-a="setupb">Change settings</button><button class="btn" data-a="home">Menu</button>'}</div><div class="dark"><div id="ad"></div></div></div></section>`); adBanner($('#ad'));
  }
  Object.assign(acts, { back() { G = null; if (L) { lobby(); if (L.host) sync(); } else rooms(); }, setupb() { G = null; setup(); }, pause: () => pauseMenu(), resume() { paused = false; show('play', ''); hud.hidden = false; }, quit() { paused = false; if (G.kind === 'net') return acts.leave(); if (G.kind === 'tour') { G = null; hud.hidden = true; return over(); } G = null; home(); } });
  function pauseMenu() { if (!G || G.done) return; const net = G.kind === 'net'; paused = true; show('pause', `<section class="screen"><div class="label center panel" style="width:320px;text-align:center"><h2>${net ? 'Menu' : 'Paused'}</h2>${net ? `<p class="muted">The match keeps going.${G.guest ? `<br>${N().viaRelay() ? 'Backup link' : 'Direct link'}: ${Math.round(G.lag)} ms · ${Math.round(pf.fps)} fps` : ''}</p>` : ''}<button class="btn go" data-a="resume">Keep playing</button>${G.kind === 'quick' ? '<button class="btn" data-a="sgo">Play again from the start</button>' : ''}<button class="btn" data-a="help">How to play</button><div class="row" style="justify-content:center"><button class="btn sm" data-a="mute">${save.mute ? 'Sound off' : 'Sound on'}</button><button class="btn sm" data-a="music">${save.music ? 'Music on' : 'Music off'}</button></div><button class="btn sm" data-a="quit">${net ? 'Leave the room' : G.kind === 'tour' ? 'End the tour' : 'Quit'}</button></div></section>`); }

  // ---------- input
  const keys = [], KEY = { ArrowUp: 1, KeyW: 1, ArrowRight: 2, KeyD: 2, ArrowDown: 3, KeyS: 3, ArrowLeft: 4, KeyA: 4 }, BTN = { Space: 0, KeyX: 1, KeyE: 1, KeyZ: 2, KeyQ: 2 }; let stick = 0;
  const press = (b) => { if (!G || G.count > 0 || paused) return; const p = G.S.P[G.me]; if (!p.alive) { if (b === 0) nextWatch(); return; } G.press[b] = 1; G.n[b]++; };
  addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; const play = screen === 'play'; if (e.code === 'Escape' || e.code === 'KeyP') { if (play) pauseMenu(); else if (screen === 'pause') acts.resume(); return; } if (!play) return; if (KEY[e.code] || e.code in BTN) e.preventDefault(); if (e.repeat) return; A.on(); if (KEY[e.code]) { keys.push(e.code); } else if (e.code in BTN) press(BTN[e.code]); });
  addEventListener('keyup', (e) => { for (let i = keys.length - 1; i >= 0; i--) if (keys[i] === e.code) keys.splice(i, 1); }); addEventListener('blur', () => { keys.length = 0; stick = 0; if (screen === 'play' && G && G.kind !== 'net' && !window.JP_DEMO) pauseMenu(); });
  const dir = () => stick || KEY[keys[keys.length - 1]] || 0;
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch'); addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
  { const pad = $('#pad'), st = $('#stick'), nub = st.firstElementChild; let id = null, ox = 0, oy = 0; const mv = (e) => { const dx = e.clientX - ox, dy = e.clientY - oy, l = Math.hypot(dx, dy), k = Math.min(1, 40 / (l || 1)); nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; stick = l < 13 ? 0 : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 4) : dy > 0 ? 3 : 1; };
    pad.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; pad.setPointerCapture(id); A.on(); const r = pad.getBoundingClientRect(); ox = Math.max(66, e.clientX); oy = Math.min(r.bottom - 66, e.clientY); st.style.left = ox - 62 + 'px'; st.style.bottom = r.bottom - oy - 62 + 'px'; mv(e); }); pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); }); const up = (e) => { if (e.pointerId !== id) return; id = null; stick = 0; nub.style.transform = ''; st.style.left = st.style.bottom = ''; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    [['#bJar', 0], ['#bSkill', 1], ['#bItem', 2]].forEach(([q, b]) => $(q).addEventListener('pointerdown', (e) => { e.preventDefault(); A.on(); press(b); })); $('#bMenu').onclick = () => pauseMenu(); $('#again').onclick = () => { A.on(); A.play('ui'); if (G.kind === 'tour') { G.S.winner = 1; roundOver(); } else acts.sgo(); }; } // out already: don't sit through the bots' ending
  addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- HUD
  let H = null; const ICO = {}; const ic = (i, s = 64) => { const c = icon(i, s); return c; };
  function buildHud() {
    const S = G.S, p = S.P[G.me]; $('#roster').innerHTML = S.P.map((q, i) => `<div class="rp ${i === G.me ? 'me' : ''}" style="--f:${FLAV[JV.flavour(S, i)][1]}"><img src="${FACES[q.c]}" alt=""><span>${esc(q.name)}</span><em></em></div>`).join(''); $('#names').innerHTML = S.P.map((q, i) => `<span style="${i === G.me ? 'color:#ffe26a' : ''}">${esc(q.name)}</span>`).join('');
    $('#again').textContent = G.kind === 'tour' ? 'Skip to the result' : 'Play again';
    const st = $('#stats'); st.innerHTML = `<div class="cd"><img src="${FACES[p.c]}" alt=""><i></i></div><small>${J.CHARS[p.c].skill}<br>X</small><div data-k="jars"></div><div data-k="range"></div><div data-k="spd"></div><div class="slotb"></div><div class="slotb"></div><div class="slotb"></div><small>Z</small>`; ['jar', 'spoon', 'pepper'].forEach((n, i) => { const d = st.querySelectorAll('[data-k]')[i]; d.append(ic(J.IT[n]), document.createElement('span')); });
    $('#bJar').replaceChildren(ic(J.IT.jar, 128)); $('#bSkill').innerHTML = `<img src="${FACES[p.c]}" alt=""><i></i>`; $('#bItem').replaceChildren(); H = { r: [...$('#roster').children], n: [...$('#names').children], cd: st.querySelector('.cd i'), cdt: $('#bSkill i'), v: [...st.querySelectorAll('[data-k] span')], s: [...st.querySelectorAll('.slotb')], held: '', t: 0 };
  }
  function drawHud(dt) {
    const S = G.S, p = S.P[G.me]; S.P.forEach((q, i) => { const e = H.n[i], on = V.vis[i] && q.alive; e.style.display = on ? '' : 'none'; if (on) { const [x, y] = V.toScreen(q.x, 1.55 + (q.z || 0) + (q.mount === J.RIDE.saucer ? 1.1 : q.mount ? 0.4 : 0), q.y); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } });
    const mm = $('#mini').getContext('2d'); $('#again').hidden = p.alive || G.kind === 'net'; $('#stuck').hidden = !(p.alive && p.trap > 0); if (p.trap > 0) { $('#stuck u').style.width = clamp01(p.trap / J.TRAP) * 100 + '%'; $('#stuckT').textContent = p.held.includes(J.IT.fork) ? (document.body.classList.contains('touch') ? 'Tap the item button to use your fork' : 'Press Z to use your fork') : `${G.S.teams ? 'No fork. A teammate can free you' : 'No fork to get out'}. ${Math.ceil(p.trap)}s`; }
    if ((H.t -= dt) > 0) return; H.t = 0.1; const s = Math.ceil(S.left), txt = `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; $('#time').textContent = txt; const hot = S.left <= 60 && S.t > 0; $('#clock').classList.toggle('hot', hot); $('#sub').textContent = hot ? 'Boiling over: get to the middle' : G.kind === 'tour' ? `Stage ${T.n + 1}, ${T.lives} ${T.lives === 1 ? 'life' : 'lives'}` : `Round ${G.round}, first to ${G.need}`;
    if (hot && !G.hurry && !S.over) { G.hurry = true; A.play('hurry'); A.band(true, true); big('Boiling over!', 'Head for the middle'); }
    S.P.forEach((q, i) => { H.r[i].className = `rp ${i === G.me ? 'me' : ''} ${q.alive ? '' : 'out'} ${q.trap > 0 ? 'jel' : ''}`; H.r[i].lastChild.textContent = G.kind === 'tour' ? '' : G.wins[q.team] || 0; });
    const pc = (p.cd / (J.CHARS[p.c].cd * (p.cdm || 1))) * 100; H.cd.style.setProperty('--p', pc + '%'); H.cdt.style.setProperty('--p', pc + '%'); [p.jars, p.range, p.spd].forEach((v, i) => { H.v[i].textContent = v; }); const order = p.held.filter((x) => x !== J.IT.fork).concat(p.held.filter((x) => x === J.IT.fork)), key = order.join(); if (key !== H.held) { H.held = key; H.s.forEach((e, i) => e.replaceChildren(...(order[i] ? [ic(order[i], 80)] : []))); $('#bItem').replaceChildren(...(order[0] ? [ic(order[0], 128)] : [])); }
    const Tm = THEME[S.map]; for (let i = 0; i < J.W * J.H; i++) { const c = S.cell[i], x = i % J.W, y = (i / J.W) | 0; mm.fillStyle = J.drowned(S, i) ? '#a3122b' : c === 1 ? Tm.wall : c === 2 ? Tm.crate : c === 3 ? '#7a4a26' : c === 4 ? '#3f8f3a' : S.stain[i] > 0 ? FLAV[JV.flavour(S, S.stainBy[i])][1] : Tm.b; mm.fillRect(x * 6, y * 6, 6, 6); if (S.items[i]) { mm.fillStyle = '#fff'; mm.fillRect(x * 6 + 1, y * 6 + 1, 4, 4); } }
    S.P.forEach((q, i) => { if (!q.alive || !V.vis[i]) return; mm.beginPath(); mm.arc(q.x * 6 + 3, q.y * 6 + 3, i === G.me ? 6 : 4.5, 0, 7); mm.fillStyle = FLAV[JV.flavour(S, i)][1]; mm.fill(); mm.lineWidth = 2; mm.strokeStyle = i === G.me ? '#fff' : '#3b1026'; mm.stroke(); });
  }
  function nextWatch() { for (let k = 1; k <= G.S.P.length; k++) { const i = (G.watch + k) % G.S.P.length; if (G.S.P[i].alive) { G.watch = i; return; } } }

  // ---------- the loop. Solo and host run the rules; guests predict their own critter and ease everyone else.
  function hostTick() {
    const S = G.S, inp = {}; if (!S.P[G.me].bot) inp[G.me] = { d: paused ? 0 : dir(), jar: G.press[0], skill: G.press[1], item: G.press[2] }; G.press = [0, 0, 0];
    for (const k in G.rem) { const r = G.rem[k]; if (S.P[k].bot) continue; inp[k] = { d: r.d, jar: r.p[0] > 0, skill: r.p[1] > 0, item: r.p[2] > 0 }; for (let b = 0; b < 3; b++) if (r.p[b]) r.p[b]--; }
    J.bots(S); J.step(S, inp); G.tick++; const ev = S.ev.splice(0); if (G.kind === 'net') { if (ev.length) N().send({ k: 'e', r: G.round, e: ev }); if (G.tick % 3 === 0) { const a = {}; for (const k in G.rem) a[k] = G.rem[k].q; N().send({ k: 's', r: G.round, s: J.snap(S), a }, true); } } ev.forEach(fx);
  }
  const canPredict = (p) => p.alive && !(p.trap > 0) && !(p.stun > 0) && !p.forced;
  function guestTick() {
    const S = G.S, p = S.P[G.me], d = paused ? 0 : dir(); G.seq++; const jx = Math.round(p.x), jy = Math.round(p.y);
    if (G.press[0] && canPredict(p) && !p.carry && !(p.burrow > 0) && J.free(S, jx, jy) && !(S.items[J.idx(jx, jy)] && p.mount === J.RIDE.saucer) && J.outNow(S, p) < p.jars) { S.jars.push({ id: -G.seq, q: G.seq, o: p.i, x: jx, y: jy, t: J.FUSE, r: p.range, v: 0, fly: null, held: 0 }); G.putAt = performance.now(); A.play('put'); } // shown at once; the host's answer replaces it
    G.press = [0, 0, 0];
    if (canPredict(p)) { const dd = p.curse > 0 && d ? ((d + 1) % 4) + 1 : d, f = S.floor[J.pcell(p)], ice = f === J.F.ICE && !J.aloft(p), go = dd || (ice ? p.slide : 0); if (dd) p.d = dd; p.mv = d ? 1 : 0; p.slide = go && J.move(S, p, go, J.pace(S, p) * J.DT) ? go : 0; const b = J.beltDir(f); if (b && !J.aloft(p)) J.move(S, p, b, 1.5 * J.DT); }
    G.hist.push([G.seq, p.x, p.y]); if (G.hist.length > 90) G.hist.shift(); if (G.seq % 2 === 0) N().send({ k: 'i', r: G.round, q: G.seq, d, n: G.n }, true);
    J.tickFx(S, J.DT); S.left = Math.max(0, S.left - J.DT);
  }
  function reconcile(ack) { const p = G.S.P[G.me], h = ack && G.hist.find((x) => x[0] === ack); if (!canPredict(p) || p.tx === undefined) return; const ex = p.tx - (h ? h[1] : p.x), ey = p.ty - (h ? h[2] : p.y), far = Math.hypot(ex, ey), k = far > 1.3 ? 1 : far > 0.04 ? 0.22 : 0; if (!k) return; p.x += ex * k; p.y += ey * k; for (const q of G.hist) { q[1] += ex * k; q[2] += ey * k; } }
  function ease(dt) { const S = G.S; for (const p of S.P) { if (p.tx === undefined) continue; if (p.i === G.me && canPredict(p)) continue; p.d = p.sd;
    if (p.mv && canPredict(p) && !(p.stun > 0) && performance.now() - G.snapAt < 300) { const q = { ...p, x: p.tx, y: p.ty }; J.move(S, q, p.sd, J.pace(S, p) * dt); p.tx = q.x; p.ty = q.y; } // keep walking until the next update says otherwise
    const far = Math.hypot(p.tx - p.x, p.ty - p.y), k = far > 2.2 ? 1 : 1 - Math.exp(-dt * 16); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; } for (const j of S.jars) if (j.tx !== undefined) { const k = Math.hypot(j.tx - j.x, j.ty - j.y) > 3 ? 1 : 1 - Math.exp(-dt * 18); j.x += (j.tx - j.x) * k; j.y += (j.ty - j.y) * k; } }

  // A machine that can't keep up gets simpler graphics (0 full, 2 simplest). If that doesn't speed it up, the graphics weren't the problem, so they come back.
  const pf = { t: 0, n: 0, lv: 0, was: 0, end: false, fps: 60 };
  function keepUp(ms) {
    if (document.hidden || ms > 400) { pf.t = pf.n = 0; return; } pf.t += ms; if (++pf.n < 20 || pf.t < 2000) return; const f = pf.t / pf.n; pf.t = pf.n = 0; pf.fps = 1000 / f; if (pf.end) return;
    if (pf.was && f > pf.was * 0.9) { pf.end = true; V.easy(--pf.lv); return; }
    if (f > 24 && pf.lv < 2) { pf.was = f; V.easy(++pf.lv); } else pf.was = 0;
  }
  let last = performance.now(), drawn = 0;
  function advance(now) { // game time; also driven by a worker while the tab is hidden, so a host switching tabs doesn't freeze the room
    const dt = Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now; if (!G || G.done || paused && G.kind !== 'net') return dt;
    if (G.count > 0) { const a = Math.ceil(G.count), was = G.count; G.count -= dt; const b = Math.ceil(G.count); if (was === 3.4 || a !== b) { if (b > 0) { if (b <= 3) { big(b, G.S && b === 3 ? J.MAPS[G.S.map].name : '', 0); A.play('tick'); } else big(J.MAPS[G.S.map].name, J.MAPS[G.S.map].tip, 0); } else { big('Splat!', '', 700); A.play('go'); } } if (G.count > 0) return dt; G.acc = 0; }
    if (G.nextT) { G.nextT -= dt; if (G.nextT <= 0) { const o = { ...G.conf, kind: G.kind, me: G.me, m: G.m, tot: G.tot }; begin(o, G.wins, G.round + 1); } return dt; }
    G.acc += dt; let n = 0; while (G.acc >= J.DT && n++ < 16) { G.acc -= J.DT; if (G.guest) guestTick(); else { hostTick(); if (G.endT > 0 && (G.endT -= J.DT) <= 0) { roundOver(); break; } } } if (n >= 16) G.acc = 0; return dt;
  }
  // An iframe can start at 0x0 and get its real size with no resize event, so draw() compares sizes every frame. A 0 size would turn the camera into NaN.
  let fitW = 0, fitH = 0; const fit = () => { fitW = innerWidth; fitH = innerHeight; V.resize(fitW || 960, fitH || 600); };
  function draw(now) {
    requestAnimationFrame(draw); if (innerWidth !== fitW || innerHeight !== fitH) fit(); const t0 = last, dt = Math.min(0.1, advance(now) || (now - t0) / 1000); if (G && !G.done) { if (G.count <= 0 && drawn) keepUp(now - drawn); if (G.guest) ease(dt); if (!G.S.P[G.watch].alive) nextWatch(); V.frame(G.S, G.me, paused && G.kind !== 'net' ? 0 : dt, { watch: G.watch, calm, all: window.JP_DEMO }); if (!hud.hidden) drawHud(dt); } else if (!G || screen === 'end') V.menu(dt, save.c, screen === 'char', innerWidth > 700 && screen === 'char' ? 2.2 : 0); else V.menu(dt, save.c, false); drawn = now;
  }
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)']))); w.onmessage = () => { if (document.hidden && G && G.kind === 'net') advance(performance.now()); }; } catch { /* no workers: a hidden host just pauses */ }
  addEventListener('visibilitychange', () => { if (document.hidden) { A.band(false); if (screen === 'play' && G && G.kind !== 'net') pauseMenu(); } else { last = performance.now(); A.band(true, G && G.hurry); } });
  addEventListener('resize', fit); fit(); addEventListener('pointerdown', () => { A.on(); }, { once: true });
  home(); if (window.NET) deep(); requestAnimationFrame(draw);
  window.jam = { get G() { return G; }, get L() { return L; }, get T() { return T; }, get screen() { return screen; }, V, save, acts, match, begin, over, advance, get keys() { return keys; }, set stick(v) { stick = v; }, press, said };
})();
