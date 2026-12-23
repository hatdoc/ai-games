// All music and sound is synthesised here: no samples, nothing to license.
(() => {
  let ac, master, mus, sfx, nb, song = null, next = 0, step = 0, timer, duck = 1; const A = CS.audio = { vol: { music: .7, sfx: .8 } };
  const f = (m) => 440 * 2 ** ((m - 69) / 12);
  A.init = () => { if (ac) return ac.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master); A.setVol();
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; timer = setInterval(tick, 40); if (A.want) A.play(A.want, true); };
  A.setVol = () => { if (!ac) return; mus.gain.setTargetAtTime(A.vol.music * .42 * duck, ac.currentTime, .05); sfx.gain.setTargetAtTime(A.vol.sfx * .55, ac.currentTime, .02); };
  A.duck = (v) => { duck = v; A.setVol(); }; A.suspend = () => ac && ac.suspend(); A.resume = () => ac && ac.resume();
  function tone(out, t, m0, m1, dur, type, g, a = .004) { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(m0, t); if (m1 !== m0) o.frequency.exponentialRampToValueAtTime(Math.max(20, m1), t + dur); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(e); e.connect(out); o.start(t); o.stop(t + dur + .02); }
  function noise(out, t, dur, g, f0, f1 = f0, type = 'lowpass', q = .8) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(e); e.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
  const last = {};
  const arp = (t, ns, gap, dur, ty, g) => ns.forEach((n, i) => tone(sfx, t + i * gap, f(n), f(n), dur, ty, g));
  const FX = {
    jump: (t) => tone(sfx, t, 300, 640, .13, 'triangle', .2), land: (t) => noise(sfx, t, .06, .12, 900, 300), throw: (t) => noise(sfx, t, .09, .16, 1800, 5200, 'bandpass'), snow: (t) => noise(sfx, t, .08, .24, 2600, 700), splat: (t) => noise(sfx, t, .05, .06, 2000, 700),
    pack: (t) => { noise(sfx, t, .16, .4, 1500, 260); arp(t, [72, 79], .05, .12, 'triangle', .2); }, kick: (t) => { noise(sfx, t, .14, .5, 1400, 160); tone(sfx, t, 210, 70, .16, 'sine', .6); }, bonk: (t) => { tone(sfx, t, 160, 70, .12, 'sine', .4); noise(sfx, t, .08, .22, 1200, 300); },
    absorb: (t, n = 1) => { const b = 67 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n)]; arp(t, [b, b + 7], .06, .2, 'square', .1); noise(sfx, t, .12, .35, 1800, 300); }, burst: (t) => { noise(sfx, t, .35, .55, 3200, 200); arp(t, [84, 91, 96], .04, .16, 'triangle', .14); }, hop: (t) => arp(t, [72, 76, 79], .04, .1, 'triangle', .2),
    die: (t) => { [76, 72, 67, 60].forEach((n, i) => tone(sfx, t + i * .1, f(n), f(n - 2), .14, 'square', .14)); noise(sfx, t, .2, .4, 1600, 200); }, back: (t) => arp(t, [60, 67, 72], .07, .15, 'triangle', .2), life: (t) => arp(t, [67, 71, 74, 79, 83, 86], .07, .2, 'square', .1), gear: (t) => arp(t, [69, 73, 76, 81], .05, .16, 'square', .1), treat: (t) => arp(t, [81, 88], .05, .12, 'square', .07), coin: (t) => arp(t, [88, 93], .05, .14, 'square', .06),
    globe: (t) => { noise(sfx, t, 1.1, .5, 600, 7000, 'bandpass'); arp(t, [96, 91, 88, 84, 79, 76, 72], .06, .4, 'sine', .15); }, sweep: (t) => arp(t, [67, 72, 76, 79, 84, 88, 91, 96], .07, .3, 'square', .1), crack: (t) => { noise(sfx, t, .3, .5, 5000, 500); tone(sfx, t, 900, 200, .1, 'square', .1); }, free: (t) => { tone(sfx, t, 200, 900, .2, 'sawtooth', .12); noise(sfx, t, .2, .25, 900, 3000); }, poof: (t) => noise(sfx, t, .22, .25, 700, 2600, 'bandpass'),
    toast: (t) => { tone(sfx, t, 500, 1100, .08, 'square', .12); noise(sfx, t, .1, .2, 2000, 800); }, steam: (t) => noise(sfx, t, .6, .3, 5000, 3000, 'highpass'), dash: (t) => noise(sfx, t, .3, .35, 700, 3200, 'bandpass'), slam: (t) => { tone(sfx, t, 120, 32, .4, 'sine', .8); noise(sfx, t, .3, .5, 900, 80); }, tell: (t) => tone(sfx, t, 330, 420, .12, 'sawtooth', .08), bosshit: (t) => { noise(sfx, t, .25, .6, 2600, 200); tone(sfx, t, 420, 120, .2, 'square', .16); },
    bossdie: (t) => { for (let i = 0; i < 6; i++) { noise(sfx, t + i * .2, .5, .6, 2600, 90); tone(sfx, t + i * .2, 160 - i * 14, 30, .35, 'sine', .5); } }, sun: (t) => [0, .3, .6].forEach((d) => tone(sfx, t + d, 520, 390, .24, 'sawtooth', .13)), fizz: (t) => noise(sfx, t, .1, .12, 5000, 2500, 'highpass'), ui: (t) => tone(sfx, t, 660, 990, .07, 'triangle', .16),
  };
  A.fx = (k, n) => { if (!ac || ac.state !== 'running' || !FX[k]) return; const t = ac.currentTime, gap = { snow: .05, splat: .06, throw: .06, coin: .05, treat: .05, bonk: .06 }[k] || .02; if (t - (last[k] || -9) < gap) return; last[k] = t; FX[k](t, n); };
  // Songs: one digit per half beat for the lead (scale degree, letters go above the octave), chords by degree, one per bar
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
  const SONGS = {
    title: { bpm: 104, root: 60, sc: MAJ, ch: '14251465', lead: ['3...5.6.', '8..6....', '4.6.9.8.', '7...5...', '3...5.6.', 'a..8....', '6.8.a.9.', '7.9.8...'] },
    roof: { bpm: 146, root: 62, sc: MAJ, ch: '14511425', lead: ['1.35.35.', '6.46.8..', '5.79.7.5', '3.5.1...', '8.53.58.', 'a.86.8..', '9.7.6.4.', '5.6.7...', 'a.a98.5.', '6.8.b.a.', '9.97.9b.', 'a...8...', '3.58.53.', '4.68.64.', '9.8.6.9.', '7.5.7...'] },
    ice: { bpm: 126, root: 57, sc: MIN, ch: '16451637', lead: ['8...5...', 'a.9.8...', '6...8.b.', '9.....7.', '5.8.c.b.', 'a...6...', '3.5.7.a.', '9.7.4...', '1.5.8.5.', '1.6.a.6.', '4.8.b.8.', '5.9.c.9.', 'c...a.8.', 'b...a.6.', 'a.9.7.5.', '7.......'] },
    cook: { bpm: 164, root: 60, sc: MAJ, ch: '11441155', lead: ['5.5.6.5.', '8.5.3...', '6.6.8.6.', 'b.8.6...', '5.3.5.8.', 'a.8.5.3.', '2.4.7.9.', '7.6.5...', '1231.3.5', '5565.3.1', '4564.6.8', '8898.6.4', 'a.a.8.a.', 'c.a.8.5.', '9.7.9.b.', '9.8.7...'] },
    peak: { bpm: 154, root: 55, sc: MAJ, ch: '16451625', lead: ['5...8...', 'a.9.8.6.', '6...b...', '9.8.7.5.', '8.a.c...', 'a.8.6.a.', '9...6.9.', '7.9.b...', 'c...a.8.', '6.8.a...', 'b...8.6.', '7.9.b.9.', '5.8.a.8.', '6.a.c.a.', '9.b.9.6.', '5...7...'] },
    wash: { bpm: 150, root: 58, sc: MAJ, ch: '14511645', lead: ['5.3.5.8.', '6.4.6.8.', '7.5.7.9.', 'a...8...', '1.3.5.3.', '6.8.a.8.', '4.6.8.6.', '9.7.5...', 'a.9.8.5.', '8.6.4.6.', '9.b.9.7.', 'c...a...', '8.a.8.5.', 'a.8.6.3.', 'b.a.8.6.', '7.8.9...'] },
    bath: { bpm: 138, root: 54, sc: MIN, ch: '14161745', lead: ['1...5.3.', '4...8.6.', '5.8.a...', '6.8.a.8.', 'c...a.8.', '7.9.b...', '8.6.4.6.', '5.7.9...', '8.a.c.a.', 'b...8.6.', 'a.8.5.3.', '6...8.a.', '5.8.5.3.', '7.b.9.7.', 'b.a.8.6.', '9.7.5...'] },
    boil: { bpm: 158, root: 52, sc: MIN, ch: '11671145', lead: ['1.1.8.7.', '5.3.5...', '6.6.8.a.', '9.7.4...', '1.1.8.a.', 'c.a.8.5.', '4.6.8.b.', '9...7...', '8787.5.3', '1.3.5.8.', '6.8.a.8.', '7.9.b.9.', 'c.b.a.8.', '5.8.a.c.', 'b.8.6.4.', '5.7.9...'] },
    boss: { bpm: 172, root: 50, sc: HAR, ch: '11414155', lead: ['1.5.1.6.', '1.5.8.7.', '4.8.4.9.', '1.5.3.1.', '4.b.a.8.', '8.a.c.a.', '9.7.5.7.', '9.b.9.7.', '8.8a.8.5', '3.5.8.a.', 'b.b8.6.4', 'a.8.5.3.', '6.8.b.d.', 'c.a.8.5.', '7.9.7.5.', '7.7.9.b.'] },
    clear: { bpm: 150, root: 62, sc: MAJ, ch: '1451', lead: ['5.5.8...', '6.8.b...', '9.b.9.7.', '8.......'], once: 1 }, over: { bpm: 92, root: 60, sc: MIN, ch: '1645', lead: ['8.5.3...', '6.3.1...', '4.2.1...', '2...1...'], once: 1 },
  };
  A.play = (n, force) => { A.want = n; if (!ac || (song === SONGS[n] && !force)) return; song = SONGS[n]; step = 0; next = ac.currentTime + .06; };
  A.stop = () => { song = null; A.want = null; };
  function tick() {
    if (!song || ac.state !== 'running') return; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .16) {
      const s = song, sx = 60 / s.bpm / 4, i = step % 16, bar = step >> 4, B = s.lead.length, deg = (d) => s.root + s.sc[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7), c = +s.ch[bar % s.ch.length] - 1, t = next, slow = s.bpm < 120;
      const bd = i % 4 === 0 || (!slow && (i === 10 || i === 14)), k = [0, 0, 7, 0, 0, 7, 0, 4][(step >> 1) % 8];
      if (i % 2 === 0) { const m = deg(c) - 24 + (k === 7 ? 7 : k === 4 ? 12 : 0); tone(mus, t, f(m), f(m), sx * 1.8, 'sawtooth', .2); tone(mus, t, f(m), f(m), sx * 1.9, 'triangle', .3); }
      if (bd) { tone(mus, t, 150, 42, .14, 'sine', .55); } if (i % 8 === 4) { noise(mus, t, .16, .32, 3500, 1200, 'highpass'); tone(mus, t, 220, 120, .1, 'triangle', .25); } if (i % 2 === 0 || (bar % 4 === 3 && i > 11)) noise(mus, t, .035, i % 4 === 2 ? .14 : .07, 9000, 9000, 'highpass');
      if (i % 4 === 2 || (slow && i % 4 === 0)) for (const d of [0, 2, 4]) { const m = deg(c + d) - (deg(c) > s.root + 6 ? 12 : 0); tone(mus, t, f(m), f(m), sx * 1.6, 'square', .035); }
      if (!slow && i % 2) { const m = deg(c + [0, 2, 4, 7][(step >> 1) % 4]) + 12; tone(mus, t, f(m), f(m), sx * .9, 'square', .022); }
      if (i % 2 === 0) { const ch = s.lead[bar % B][i >> 1]; if (ch && ch !== '.') { const m = deg(parseInt(ch, 16) - 1) + 12; let n = 1; while ((i >> 1) + n < 8 && s.lead[bar % B][(i >> 1) + n] === '.') n++; tone(mus, t, f(m), f(m), sx * 2 * Math.min(n, 3) * .95, 'square', .1, .008); tone(mus, t + .012, f(m) * 1.004, f(m) * 1.004, sx * 2 * Math.min(n, 3), 'sawtooth', .055, .02); } }
      next += sx; step++; if (s.once && step >= B * 16) { song = null; return; }
    }
  }
})();
