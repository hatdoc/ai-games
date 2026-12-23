// Jampede sound: everything is synthesised, and the tune is our own (a small kitchen band: pluck, tuba, spoons).
(() => {
  let ac = null, out = null, mus = null, noise = null, timer = 0, next = 0, step = 0, fast = false, playing = false;
  const A = { mute: false, music: true };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  function on() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return; ac = new X(); const cmp = ac.createDynamicsCompressor(); cmp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = A.mute ? 0 : 0.8; out.connect(cmp); mus = ac.createGain(); mus.gain.value = A.music ? 0.5 : 0; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; next = ac.currentTime;
  }
  function tone(f, t, len, vol, type = 'sine', to = f, dst = out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(dst); o.start(t); o.stop(t + len + 0.02); }
  function hiss(t, len, vol, f, q = 1, to = f, type = 'bandpass', dst = out) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(dst); s.start(t, Math.random() * 0.5, len + 0.02); }
  const arp = (t, ns, gap, len, vol, type) => ns.forEach((n, i) => tone(hz(n), t + i * gap, len, vol, type));
  const FX = {
    put: (t, v) => { tone(190, t, 0.12, 0.35 * v, 'sine', 95); tone(1250, t, 0.05, 0.1 * v, 'triangle'); },
    burst: (t, v) => { hiss(t, 0.38, 0.55 * v, 900, 0.7, 160, 'lowpass'); tone(150, t, 0.3, 0.5 * v, 'sine', 45); hiss(t + 0.05, 0.22, 0.2 * v, 2200, 3, 500); },
    smash: (t, v) => { hiss(t, 0.11, 0.3 * v, 1500, 1.4, 500); tone(260, t, 0.07, 0.14 * v, 'square', 120); },
    take: (t) => arp(t, [76, 81, 88], 0.05, 0.13, 0.16, 'triangle'), bad: (t) => arp(t, [58, 55, 51], 0.09, 0.2, 0.18, 'sawtooth'),
    stuck: (t, v) => { tone(520, t, 0.35, 0.3 * v, 'sine', 130); tone(140, t + 0.1, 0.3, 0.25 * v, 'sine', 210); }, wiggle: (t) => tone(300 + Math.random() * 160, t, 0.08, 0.14, 'sine', 520),
    free: (t, v) => { arp(t, [72, 79, 84], 0.05, 0.16, 0.2 * v, 'triangle'); hiss(t, 0.15, 0.2 * v, 1800, 2, 700); }, ko: (t, v) => { hiss(t, 0.25, 0.4 * v, 1200, 0.8, 200); arp(t, [70, 65, 61, 56], 0.08, 0.18, 0.2 * v, 'square'); },
    kick: (t, v) => tone(110, t, 0.12, 0.45 * v, 'triangle', 60), throw: (t, v) => hiss(t, 0.2, 0.2 * v, 600, 2, 1800), use: (t) => tone(640, t, 0.12, 0.18, 'triangle', 960), skill: (t, v) => { hiss(t, 0.25, 0.16 * v, 500, 3, 2600); tone(330, t, 0.22, 0.2 * v, 'triangle', 880); },
    stun: (t, v) => arp(t, [80, 77, 80, 77], 0.07, 0.09, 0.16 * v, 'sine'), warp: (t, v) => tone(300, t, 0.35, 0.22 * v, 'sine', 1300), vent: (t, v) => hiss(t, 0.45, 0.35 * v, 400, 0.8, 1400), parcel: (t) => arp(t, [84, 88, 91, 96], 0.07, 0.25, 0.1, 'sine'),
    flood: (t) => { tone(70, t, 0.7, 0.45, 'sine', 45); hiss(t, 0.7, 0.3, 250, 0.7, 120, 'lowpass'); }, tick: (t) => tone(880, t, 0.09, 0.2, 'triangle'), go: (t) => arp(t, [72, 76, 79, 84], 0.03, 0.4, 0.17, 'triangle'),
    win: (t) => arp(t, [67, 72, 76, 79, 76, 79, 84], 0.11, 0.3, 0.2, 'triangle'), lose: (t) => arp(t, [67, 63, 60, 55], 0.17, 0.35, 0.18, 'triangle'), ui: (t) => tone(720, t, 0.05, 0.11, 'triangle', 900), hurry: (t) => arp(t, [84, 79, 84, 79], 0.12, 0.13, 0.18, 'square'),
  };
  // sixteen bars; chords as [root, third, fifth], melody written as a walk over each chord
  const CH = [[50, 54, 57], [55, 59, 62], [57, 61, 64], [50, 54, 57], [47, 50, 54], [52, 55, 59], [57, 61, 64], [50, 54, 57]];
  const MEL = ['0.2.1..2', '.2.0.1..', '1..2.0.2', '0.......', '2.1.0..1', '.0.2..1.', '2.2.1.0.', '0...2...'];
  function sched() {
    if (!ac || !playing) return; const beat = 60 / (fast ? 164 : 126) / 2;
    if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05; // back from a sleeping tab
    while (next < ac.currentTime + 0.18) {
      const bar = (step >> 3) % 16, k = step & 7, c = CH[bar & 7], m = MEL[bar & 7][k], hi = bar > 7 ? 12 : 0;
      if (k === 0 || k === 4) tone(hz(c[k ? 2 : 0] - 12), next, beat * 1.5, 0.34, 'triangle', hz(c[k ? 2 : 0] - 12), mus);
      if (k & 1 && (k === 2 || k === 3 || k === 6 || k === 7)) for (const n of c) tone(hz(n + 12), next, 0.1, 0.06, 'square', hz(n + 12), mus);
      if (m !== '.') { const n = hz(c[+m] + 24 + (hi && +m === 0 ? 12 : 0)); tone(n, next, beat * 1.7, 0.17, 'triangle', n, mus); tone(n * 2, next, 0.07, 0.05, 'sine', n * 2, mus); }
      if (k % 2 === 0) hiss(next, 0.035, k === 4 ? 0.16 : 0.07, k === 4 ? 2600 : 6500, 2, k === 4 ? 2000 : 6500, 'bandpass', mus);
      next += beat * (k & 1 ? 0.88 : 1.12); step++;
    }
  }
  A.on = on; A.play = (n, v = 1) => { if (ac && !A.mute && v > 0.04 && FX[n]) FX[n](ac.currentTime + 0.002, v); };
  A.band = (go, hurry) => { playing = go; fast = !!hurry; if (go && !timer) timer = setInterval(sched, 60); if (!go) { clearInterval(timer); timer = 0; } };
  A.set = (mute, music) => { A.mute = mute; A.music = music; if (ac) { out.gain.value = mute ? 0 : 0.8; mus.gain.value = music ? 0.5 : 0; } };
  globalThis.JA = A;
})();
