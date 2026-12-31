// The commentary box: Director watches the climb and picks a scenario, Speaker plays it (voice files plus captions).
(() => {
  const O = globalThis.OHS;
  const id = (who, text) => { let h = 2166136261; for (const c of who + text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
  const parse = (s) => s.split(' / ').map((l) => ({ who: l[0], text: l.slice(3) })).map((l) => ({ ...l, id: id(l.who, l.text) }));
  O.script = () => { const seen = {}; for (const [key, list] of Object.entries(O.LINES)) for (const s of list) for (const l of parse(s)) seen[l.id] = { ...l, key }; return Object.values(seen); };

  // Picks an exchange nobody has heard lately: every one in a scenario plays once before any repeats.
  O.pick = (key, heard) => {
    const list = O.LINES[key]; let used = heard[key] || []; if (used.length >= list.length) used = list.length > 2 ? used.slice(-1) : [];
    const left = list.map((_, i) => i).filter((i) => !used.includes(i)), i = left[(Math.random() * left.length) | 0];
    heard[key] = [...used, i]; return parse(list[i]);
  };

  // They keep quiet while he climbs. They speak when something important happens (a new area, a real fall, a save, height won back, a record)
  // or when he has been stuck for a long time.
  // say(key, priority): 1 small talk · 2 progress · 3 events · 4 what a fall cost · 5 shouts that cut across anything · 9 the finish
  O.Director = (say, run) => {
    const D = { base: 0, sinceMove: 0, sinceGain: 0, quiet: 0, calm: 0, streak: 0, streakT: 0, falling: false, lost: 0, from: 0, pity: false, swing: 0, spots: [], cd: {}, px: null, py: 0, run };
    const every = (key, sec, pri) => { if (pri < 3 && D.quiet < 20) return false; if ((D.cd[key] ?? -1e9) + sec > run.t) return false; D.cd[key] = run.t; say(key, pri); return true; };
    const once = (key, pri = 3) => { if (run.said[key]) return false; run.said[key] = 1; say(key, pri); return true; };
    D.start = (h, how) => { D.base = h; say(how, 3); };
    D.tick = (S, tx, ty, speaking) => {
      const dt = 1 / 120, h = O.height(S), moved = D.px === null ? 0 : Math.hypot(tx - D.px, ty - D.py); D.px = tx; D.py = ty; run.t += dt;
      D.sinceMove = moved > 0.15 ? 0 : D.sinceMove + dt; D.sinceGain += dt; D.quiet = speaking ? 0 : D.quiet + dt; D.swing = Math.max(0, D.swing + Math.min(moved, 120) - 1500 * dt); D.streakT += dt;
      if (S.win) return;
      // going down fast: shout before he lands
      if (!D.falling && S.vy > 560 && D.base - h > 40) { D.falling = true; say('shout', 5); }
      if (S.boing > 330 && S.vy < -200) every('bounce', 600, 2);
      // surprises (the balloon can be taken once it has floated down and he hooks its string)
      if (S.flung) say('catwake', 5);
      if (h > 250 && h < 900 && D.calm > 0.2 && D.quiet > 6) once('hare');
      if (h > 955 && h < 1012 && D.calm > 0.2) once('hare2');
      if (run.falls >= 5 && h < 45 && S.x > 900 && S.x < 1500 && D.calm > 0.2 && D.quiet > 6) once('sign');
      if (run.gift && !D.gift && (D.wait += dt) > 8) { D.gift = true; say(run.gifts > 1 ? 'balloon2' : 'balloon', 3); }
      if (D.gift && !S.lift && (D.wait += dt) > 11 && Math.hypot(S.hx - 120, S.hy + 128) < 42) { S.lift = O.level.drops.findLast(([, q]) => q <= run.gift * 6) || O.level.drops[0]; run.gift = 0; D.gift = false; say('ride', 5); }
      const still = (S.ground || S.grip) && Math.hypot(S.vx, S.vy) < 70; D.calm = still ? D.calm + dt : 0;
      if (D.calm > 0.25) land(S, h);
      if (S.ground && ['gnome', 'pie', 'cat'].includes(S.hitK) && S.thud > 25) once(S.hitK, 2);
      if (D.swing > 3600) { D.swing = 0; if (D.sinceGain > 60) every('rage', 240, 2); }
      if (D.pity && D.sinceMove > 4) { D.pity = false; say('pity', 2); }
      else if (D.sinceMove > 180) every('idle2', 180, 1); else if (D.sinceMove > 60) every('idle', 180, 1);
      if (D.sinceMove < 6 && D.sinceGain > 30 && run.t > (D.stuckAt ?? 0)) { if (every(D.tips % 2 ? 'chat' : 'stuck', 45, 2)) { D.tips++; D.stuckAt = run.t + 30; } }
      for (const m of [60, 30, 15, 5]) if (run.t > m * 60 && run.t < m * 60 + 30) { once('m' + m); break; }
    };
    function land(S, h) {
      const d = h - D.base, fell = D.falling; D.falling = false;
      if (d > 5) {
        const long = D.sinceGain > 75; D.base = h; D.sinceGain = 0; D.pity = false; D.tips = 0; if (D.streakT > 45) { D.streak = 0; D.streakT = 0; } D.streak++;
        const zone = O.level.zones.findLastIndex(([z]) => h >= z), was = run.best; run.best = Math.max(run.best, h);
        if (zone > 0 && was < O.level.zones[zone][0] && once('z' + zone)) return;
        if (h > 1180 && once('near', 2)) return;
        if (D.lost > 60 && h > D.from - 4) { D.lost = 0; return say('regain', 3); }
        if (D.streak >= 12) { D.streak = 0; D.streakT = 0; if (every('streak', 240, 2)) return; }
        if (h > was && was > D.lifeBest && D.lifeBest > 40 && !D.newBest) { D.newBest = true; return say('record', 3); }
        if (long) every('up', 60, 2); // unstuck at last
      } else if (d < -10) {
        const lost = -d, from = D.base; D.base = h; D.streak = 0; D.streakT = 0;
        if (fell && !S.ground && lost < 60) { D.sinceGain = 0; return say('save', 4); }
        run.falls++; D.pity = lost > 130; if (lost > D.lost) { D.lost = lost; D.from = from; } D.sinceGain = 0; D.newBest = false; D.lifeBest = Math.max(D.lifeBest, run.best);
        O.onFall?.(lost, from);
        D.spots = [...D.spots.slice(-11), from]; const same = D.spots.filter((q) => Math.abs(q - from) < 5).length;
        if (run.gift && h < 15) run.gift = Math.max(run.gift, from); else if (from > 250 && h < 15 && S.x < 650 && (!run.gifts || Math.random() < 0.3)) { run.gift = from; run.gifts = (run.gifts || 0) + 1; D.wait = 0; } // somebody feels bad about that one
        if ([10, 25, 50, 100].includes(run.falls) && once('f' + run.falls, 4)) return;
        if (from > 512 && h > 507 && h < 517) return say('gutter', 4);
        if (lost > 130 && h >= 60) return say('lucky', 4);
        if (lost < 200 && same >= 3 && every('spot', 60, 4)) return;
        if (lost < 130) return void every(lost > 45 ? 'medium' : 'small', lost > 45 ? 45 : 150, 3);
        say(lost > 200 && h < 15 ? 'huge' : 'big', 4);
      }
    }
    D.lifeBest = 0; D.tips = 0; D.wait = 0; D.gift = false;
    return D;
  };

  // Plays one exchange at a time. A more important one cuts in; a less important one waits a moment or is dropped.
  O.Speaker = ({ audio, heard, onLine }) => {
    const buf = {}, P = { cur: null, level: 0 }; let next = null, src = null, timer = 0, token = 0;
    const load = (l) => (buf[l.id] ??= fetch(`voice/${l.id}.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => audio.ac.decodeAudioData(b)).catch(() => { delete buf[l.id]; return null; }));
    P.preload = () => { if (audio.ac) for (const l of O.LINES.shout) load(parse(l)[0]); };
    P.say = (key, pri) => {
      if (P.cur && (pri <= P.cur.pri || pri < 3)) { if (pri >= 2 && (!next || pri >= next.pri)) next = { key, pri, at: performance.now() }; return; }
      stop(); play(key, pri);
    };
    const stop = P.stop = () => { token++; clearTimeout(timer); if (src) { try { src.stop(); } catch {} src = null; } P.cur = null; onLine(null); };
    P.clear = () => { next = null; stop(); };
    async function play(key, pri) {
      const lines = O.pick(key, heard), me = ++token; P.cur = { key, pri };
      if (audio.ac) lines.forEach(load);
      for (const l of lines) {
        // wait briefly for the recording; a slow or missing file still gets its caption
        const b = audio.ac ? await Promise.race([load(l), new Promise((r) => setTimeout(r, 900, null))]) : null; if (me !== token) return;
        P.cur.who = l.who; onLine(l, key); P.last = l;
        await new Promise((r) => {
          const done = () => { clearTimeout(timer); r(); };
          if (b && audio.ac.state === 'running') { src = audio.voice(b); src.onended = done; timer = setTimeout(done, b.duration * 1000 + 400); } else timer = setTimeout(done, 900 + l.text.length * 55);
        });
        if (me !== token) return; await new Promise((r) => setTimeout(r, 90)); if (me !== token) return;
      }
      P.cur = null; src = null; onLine(null); if (next && performance.now() - next.at < 7000) { const n = next; next = null; play(n.key, n.pri); } else next = null;
    }
    return P;
  };
})();
if (typeof require !== 'undefined' && typeof module !== 'undefined') module.exports = globalThis.OHS;
