// All music and sound is synthesised here: no samples, nothing to license.
(() => {
  let ac, master, mus, sfx, nb, song = null, next = 0, step = 0, timer, duck = 1; const A = TP.audio = { vol: { music: .7, sfx: .8 } };
  const f = (m) => 440 * 2 ** ((m - 69) / 12);
  A.init = () => { if (ac) return ac.resume(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master); A.setVol();
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; timer = setInterval(tick, 40); if (A.want) A.play(A.want, true); };
  A.setVol = () => { if (!ac) return; mus.gain.setTargetAtTime(A.vol.music * .42 * duck, ac.currentTime, .05); sfx.gain.setTargetAtTime(A.vol.sfx * .55, ac.currentTime, .02); };
  A.duck = (v) => { duck = v; A.setVol(); }; A.suspend = () => ac && ac.suspend(); A.resume = () => ac && ac.resume();
  function tone(out, t, m0, m1, dur, type, g, a = .004) { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(m0, t); if (m1 !== m0) o.frequency.exponentialRampToValueAtTime(Math.max(20, m1), t + dur); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(e); e.connect(out); o.start(t); o.stop(t + dur + .02); }
  function noise(out, t, dur, g, f0, f1 = f0, type = 'lowpass', q = .8) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(e); e.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }
  const last = {};
  const FX = {
    shot: (t) => tone(sfx, t, 1250, 420, .05, 'square', .028), spark: (t) => noise(sfx, t, .04, .06, 5000, 2500, 'highpass'),
    pop: (t) => { noise(sfx, t, .09, .16, 3200, 700); },
    boom: (t) => { noise(sfx, t, .3, .5, 1800, 120); tone(sfx, t, 170, 45, .25, 'sine', .4); }, big: (t) => { noise(sfx, t, .9, .9, 2400, 60); tone(sfx, t, 130, 28, .7, 'sine', .8); noise(sfx, t + .12, .6, .45, 900, 70); },
    stamp: (t) => { tone(sfx, t, 1320, 1320, .09, 'square', .07); }, mint: (t, n = 0) => { const b = 76 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n)]; tone(sfx, t, f(b), f(b), .1, 'square', .09); tone(sfx, t + .06, f(b + 7), f(b + 7), .22, 'square', .09); },
    pow: (t) => [0, 4, 7, 12].forEach((n, i) => tone(sfx, t + i * .05, f(69 + n), f(69 + n), .14, 'square', .1)), extend: (t) => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(sfx, t + i * .07, f(67 + n), f(67 + n), .22, 'square', .12)),
    charge: (t) => { tone(sfx, t, 180, 1500, .35, 'sawtooth', .16); noise(sfx, t, .5, .4, 500, 5000, 'bandpass'); }, strike: (t) => { noise(sfx, t, .22, .6, 6000, 700, 'bandpass'); tone(sfx, t, 700, 110, .18, 'sawtooth', .2); },
    bomb: (t) => { tone(sfx, t, 60, 900, .3, 'sawtooth', .2); for (let i = 0; i < 7; i++) { noise(sfx, t + .25 + i * .25, .6, .75, 3000, 80); tone(sfx, t + .25 + i * .25, 150, 30, .4, 'sine', .55); } }, die: (t) => { noise(sfx, t, .8, .8, 3000, 80); tone(sfx, t, 900, 60, .8, 'square', .2); }, bump: (t) => { tone(sfx, t, 240, 90, .14, 'square', .2); noise(sfx, t, .1, .3, 2500, 500); },
    warn: (t) => { for (let i = 0; i < 4; i++) { tone(sfx, t + i * .6, 440, 660, .28, 'sawtooth', .17); tone(sfx, t + i * .6 + .3, 660, 440, .26, 'sawtooth', .17); } }, ui: (t) => tone(sfx, t, 660, 990, .07, 'square', .08), word: (t) => [0, 7, 12].forEach((n, i) => tone(sfx, t + i * .06, f(74 + n), f(74 + n), .2, 'triangle', .22)), talk: (t) => tone(sfx, t, 380 + Math.random() * 200, 300, .05, 'square', .05), graze: (t) => tone(sfx, t, 2400, 3000, .03, 'sine', .05),
  };
  A.fx = (k, n) => { if (!ac || ac.state !== 'running' || !FX[k]) return; const t = ac.currentTime, gap = { shot: .06, spark: .04, pop: .05, boom: .04, graze: .05 }[k] || .02; if (t - (last[k] || -9) < gap) return; last[k] = t; FX[k](t, n); };
  // Songs: one digit per half beat for the lead (scale degree, letters go above the octave), chords by degree, one per bar
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
  const SONGS = {
    title: { bpm: 112, root: 57, sc: MAJ, ch: '15641564', lead: ['5.3.5.8.', '7.5.2...', '6.5.3.1.', '4.5.6...', '5.3.5.8.', 'a.9.7...', '8.6.5.3.', '4.2.5...'] },
    day: { bpm: 158, root: 60, sc: MAJ, ch: '15644561', lead: ['5.5358.8', '7.5.2.5.', '6.6568.a', '9.8.6...', '4.4648.8', '7.5679..', '8.8765.3', '5...5678', 'c.b.8.5.', '9.7.5.2.', 'a.8.6.8.', '6.4.6.8.', '4.6.8.a.', '9.b.9.7.', '8.6.5.3.', '8...5...'] },
    dust: { bpm: 150, root: 57, sc: MIN, ch: '17671745', lead: ['1.3.5.51', '7.5.4.2.', '6.5.3.1.', '2.4.7...', '8.7.5.3.', '7.8.9.7.', '4.6.8.6.', '5..55.5.', 'a.a.8.5.', '9.9.7.4.', '8.8.6.3.', '7.5.4.2.', '1.5.8.a.', 'b.9.7.9.', '8.6.4.6.', '5.7.9...'] },
    wood: { bpm: 144, root: 62, sc: MIN, ch: '16371645', lead: ['5...8.7.', '6.5.3...', '3.4.5.7.', '9...7...', '8...a.9.', '8.6.3...', '4.5.6.8.', '7...5...', '8.878.5.', '6.656.3.', 'a.a9a.7.', '9.978.7.', '5.8.a.c.', 'b.a.8.6.', '8.6.4.1.', '2.4.5...'] },
    ice: { bpm: 152, root: 64, sc: MIN, ch: '16471657', lead: ['8.5.a.5.', '8.6.a.6.', '8.4.b.4.', '9.7.b.7.', 'c.a.8.5.', 'a.8.6.3.', '9.7.5.2.', '4.7.9.b.', '1.5.8.c.', 'b...a.8.', '6.8.b...', 'a.9.7...', '5.a.c.a.', '8.6.8.a.', '9.b.9.7.', '7...9...'] },
    fort: { bpm: 164, root: 55, sc: HAR, ch: '14151465', lead: ['1.353.1.', '4.686.4.', '5.858.a.', '9.7.5...', '8.8a8.5.', 'b.a.8.6.', '6.5.6.8.', '7...9...', 'c.c.b.a.', 'b.8.6.8.', 'a.8.5.8.', '9.b.9.7.', '1.3.5.8.', '4.6.8.b.', 'a.8.6.8.', '7.9.b...'] },
    boss: { bpm: 176, root: 52, sc: HAR, ch: '11661155', lead: ['8.8.7.8.', '..a.8.5.', '6.8.6.5.', '6.8.b...', 'c.b.a.8.', 'a.8.5.3.', '7.9.b.9.', '7.5.2.5.', '15851585', '1a8a1a8a', '6b8b6b8b', '6a8a6b8.', '8.c.b.c.', 'a.8.a.c.', 'b.9.7.9.', '7.9.b...'] },
    clear: { bpm: 150, root: 60, sc: MAJ, ch: '1451', lead: ['1.3.5.8.', '6.8.b.a.', '9.7.9.b.', 'c.......'], once: 1 }, over: { bpm: 96, root: 57, sc: MIN, ch: '1645', lead: ['5.3.1...', '3.1.6...', '4.3.1...', '2...1...'], once: 1 },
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
