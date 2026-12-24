// Music and sound are synthesised here: no samples, nothing to license.
(() => {
  let ac, mus, sfx, nb, song, next = 0, step = 0; const A = SG.audio = { mute: false }, f = (m) => 440 * 2 ** ((m - 69) / 12);
  A.init = () => {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); const m = ac.createDynamicsCompressor(); m.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(m); sfx.connect(m); A.set(A.mute);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; setInterval(tick, 50); if (A.want) A.play(A.want);
  };
  A.set = (m) => { A.mute = m; if (ac) { mus.gain.value = m ? 0 : 0.2; sfx.gain.value = m ? 0 : 0.5; } };
  A.sleep = (on) => ac && (on ? ac.suspend() : ac.resume());
  const tone = (out, t, a, b, dur, type, g) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); if (b !== a) o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dur); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(e); e.connect(out); o.start(t); o.stop(t + dur + 0.03); };
  const noise = (t, dur, g, f0, f1, type = 'lowpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(e); e.connect(sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03); };
  const arp = (t, ns, gap, dur, ty, g) => ns.forEach((n, i) => tone(sfx, t + i * gap, f(n), f(n), dur, ty, g));
  const FX = {
    jump: (t) => tone(sfx, t, 280, 620, 0.13, 'triangle', 0.28), thud: (t) => noise(t, 0.05, 0.14, 700, 200), bonk: (t) => { tone(sfx, t, 190, 80, 0.1, 'square', 0.16); noise(t, 0.06, 0.2, 1200, 300); },
    die: (t) => { noise(t, 0.09, 0.8, 6000, 1400); noise(t + 0.07, 0.22, 0.5, 900, 180); tone(sfx, t + 0.05, 420, 110, 0.32, 'triangle', 0.3); }, trap: (t) => noise(t, 0.1, 0.25, 2500, 900, 'bandpass'), go: (t) => tone(sfx, t, 150, 320, 0.09, 'sawtooth', 0.1), land: (t) => { tone(sfx, t, 120, 40, 0.25, 'sine', 0.7); noise(t, 0.16, 0.4, 900, 120); },
    pad: (t) => { tone(sfx, t, 160, 900, 0.24, 'sine', 0.4); tone(sfx, t + 0.04, 220, 1000, 0.2, 'triangle', 0.14); }, stomp: (t) => { tone(sfx, t, 500, 120, 0.12, 'square', 0.14); noise(t, 0.08, 0.3, 2000, 500); }, reveal: (t) => arp(t, [58, 57], 0.09, 0.12, 'square', 0.12), cp: (t) => arp(t, [67, 72, 76], 0.07, 0.2, 'triangle', 0.28),
    win: (t) => { arp(t, [60, 64, 67, 72, 67, 72, 76, 79], 0.09, 0.3, 'triangle', 0.28); arp(t + 0.72, [84], 0, 0.6, 'square', 0.07); }, sad: (t) => [58, 57, 56, 55].forEach((n, i) => tone(sfx, t + i * 0.3, f(n), f(n - (i === 3 ? 2 : 0.4)), i === 3 ? 0.9 : 0.27, 'sawtooth', 0.16)), ui: (t) => tone(sfx, t, 620, 880, 0.06, 'triangle', 0.2), oops: (t) => tone(sfx, t, 700, 90, 0.5, 'triangle', 0.3),
  };
  const last = {}; A.fx = (n) => { if (!ac || ac.state !== 'running' || !FX[n]) return; const t = ac.currentTime; if (t - (last[n] || -1) < 0.05) return; last[n] = t; FX[n](t); };
  // lead: one character per half beat, a scale degree (1-9, a=10 ...), '.' rests; ch: one chord per bar of 8
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], SONGS = {
    lane: { bpm: 116, root: 60, sc: MAJ, ch: '15641554', lead: '3.5.8..5|4.2.7...|6.8.a..8|6.4.1...|5.35.8.a|9.7.5...|7.97.5.2|4.6.8...' }, shop: { bpm: 132, root: 62, sc: MAJ, ch: '14251451', lead: '5.5.358.|6.6.468.|2.4.6.9.|7.5.2...|8.8.a.85|6.4.6.8.|9.7.5.7.|8...5...' },
    office: { bpm: 104, root: 57, sc: MIN, ch: '16451637', lead: '1...1.3.|6...5.3.|4.4.6.8.|7...5...|8..85.3.|6..64.1.|3.5.7.a.|9.7.5.2.' }, tube: { bpm: 140, root: 52, sc: MIN, ch: '11671146', lead: '1.158.75|1.158.a.|6.8.6.3.|7.9.7.4.|1.158.75|8.a.8.5.|4.6.8.6.|3.6.8.a.' },
    moon: { bpm: 88, root: 58, sc: MAJ, ch: '13641625', lead: '5.......|7...a...|8...6...|4...6.8.|a.......|8...5...|9...6...|7...9...' }, home: { bpm: 124, root: 55, sc: MAJ, ch: '16254514', lead: '8.a.c.a.|8.6.3...|6.9.b.9.|7.5.2...|6.8.b.8.|9.b.9.7.|a.8.5.3.|4.6.8...' },
  };
  A.play = (n) => { A.want = n; if (!ac || song === SONGS[n]) return; song = SONGS[n]; step = 0; next = ac.currentTime + 0.06; };
  const deg = (s, n) => s.root + s.sc[(n - 1) % 7] + 12 * Math.floor((n - 1) / 7);
  function tick() {
    if (!song || ac.state !== 'running') return; if (next < ac.currentTime - 0.4) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.15) { const s = song, d = 30 / s.bpm, bars = s.lead.split('|'), b = Math.floor(step / 8) % 8, i = step % 8, ch = +s.ch[b], l = parseInt(bars[b][i], 16), on = Math.floor(step / 64) % 3 !== 2;
      if (l && on) tone(mus, next, f(deg(s, l) + 12), f(deg(s, l) + 12), d * 1.6, 'triangle', 0.32); if (i % 4 === 0) tone(mus, next, f(deg(s, i ? ch + 4 : ch) - 24), f(deg(s, i ? ch + 4 : ch) - 24), d * 2, 'triangle', 0.6); if (i % 4 === 2) for (const q of [0, 2, 4]) tone(mus, next, f(deg(s, ch + q)), f(deg(s, ch + q)), d * 0.7, 'square', 0.05);
      next += d; step++; }
  }
})();
