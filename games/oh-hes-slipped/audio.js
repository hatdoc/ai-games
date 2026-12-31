// Sound effects, crowd and the opening jingle are synthesised here; only the voices are files.
(() => {
  const A = OHS.audio = { mute: false, ac: null }; let sfx, vox, amb, nb, an, data;
  const f = (m) => 440 * 2 ** ((m - 69) / 12);
  A.init = () => {
    if (A.ac) { if (A.ac.state !== 'running') A.ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ac = A.ac = new C(), m = ac.createDynamicsCompressor(); A.out = ac.createGain(); m.connect(A.out); A.out.connect(ac.destination);
    sfx = ac.createGain(); vox = ac.createGain(); amb = ac.createGain(); sfx.gain.value = 0.4; vox.gain.value = 1.15; amb.gain.value = 0; an = ac.createAnalyser(); an.fftSize = 256; data = new Uint8Array(256); vox.connect(an); vox.connect(m); sfx.connect(m); amb.connect(m); A.set(A.mute);
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const w = ac.createBufferSource(), b = ac.createBiquadFilter(); w.buffer = nb; w.loop = true; b.type = 'lowpass'; b.frequency.value = 420; w.connect(b); b.connect(amb); w.start();
  };
  A.set = (m) => { A.mute = m; if (A.ac) A.out.gain.value = m ? 0 : 1; };
  A.sleep = (on) => A.ac && (on ? A.ac.suspend() : A.ac.resume());
  A.voice = (b) => { const s = A.ac.createBufferSource(); s.buffer = b; s.connect(vox); s.start(); return s; };
  A.level = () => { if (!an) return 0; an.getByteTimeDomainData(data); let m = 0; for (const v of data) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 50); };
  A.wind = (h) => { if (A.ac) amb.gain.setTargetAtTime(0.012 + (h / 1233) * 0.075, A.ac.currentTime, 0.6); }; // the higher, the windier
  const tone = (t, a, b, dur, type, g) => { const ac = A.ac, o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); if (b !== a) o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dur); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(e); e.connect(sfx); o.start(t); o.stop(t + dur + 0.03); };
  const noise = (t, dur, g, f0, f1, type = 'lowpass', att = 0.004) => { const ac = A.ac, s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(0.0008, t); e.gain.linearRampToValueAtTime(g, t + att); e.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(e); e.connect(sfx); s.start(t, Math.random()); s.stop(t + dur + 0.03); };
  const FX = {
    tick: (t, v) => { tone(t, 900 + Math.random() * 300, 500, 0.05, 'triangle', 0.12 + v * 0.3); noise(t, 0.03, 0.1 + v * 0.3, 3500, 1500); },
    thud: (t, v) => { tone(t, 150, 55, 0.13, 'sine', 0.25 + v * 0.7); noise(t, 0.08, 0.1 + v * 0.5, 900, 200); if (v > 0.4) tone(t, 420, 310, 0.1, 'triangle', v * 0.25); },
    boing: (t) => { tone(t, 140, 520, 0.28, 'sine', 0.5); tone(t + 0.05, 180, 640, 0.24, 'triangle', 0.16); },
    ooh: (t, v) => { for (const n of [50, 53, 57, 60]) tone(t + Math.random() * 0.08, f(n) * 1.12, f(n) * 0.8, 0.9 + v * 0.5, 'triangle', 0.1 * (0.6 + v)); noise(t, 0.9, 0.1 + v * 0.12, 900, 350, 'bandpass', 0.15); },
    clap: (t, v) => { for (let i = 0; i < 26 + v * 50; i++) noise(t + Math.random() * (1.1 + v * 1.8), 0.035, 0.05 + Math.random() * 0.14, 1100 + Math.random() * 1500, 900, 'bandpass', 0.001); },
    jingle: (t) => [[0, 60], [0.14, 64], [0.28, 67], [0.42, 72], [0.7, 69], [0.84, 72], [0.98, 76]].forEach(([d, n], i, a) => { for (const k of [0, 4, 7]) tone(t + d, f(n + k - (k === 4 && n === 69 ? 1 : 0)), f(n + k - (k === 4 && n === 69 ? 1 : 0)), i === a.length - 1 ? 0.9 : 0.2, 'sawtooth', 0.07); tone(t + d, f(n - 24), f(n - 24), 0.2, 'triangle', 0.3); }),
    ui: (t) => tone(t, 520, 760, 0.06, 'triangle', 0.25),
  };
  // a quiet sound now and then from wherever he is
  const HERE = [
    (t) => { for (let i = 0, n = 2 + Math.random() * 4; i < n; i++) tone(t + i * 0.13, 2300 + Math.random() * 900, 3100, 0.07, 'sine', 0.05); }, // birds
    (t) => { tone(t, 1900, 1850, 0.25, 'sine', 0.05); if (Math.random() < 0.5) tone(t + 0.16, 2450, 2400, 0.3, 'sine', 0.04); }, // cups and spoons
    (t) => { for (let i = 0; i < 3; i++) noise(t + i * 0.17, 0.14, 0.08, 500, 260, 'bandpass', 0.05); }, // washing in the wind
    (t) => { for (let i = 0; i < 14; i++) noise(t + i * 0.055, 0.05, 0.09, 160, 120, 'lowpass', 0.02); }, // purring
    (t) => { tone(t, 520, 690, 0.5, 'triangle', 0.025); tone(t + 0.6, 660, 500, 0.6, 'triangle', 0.02); }, // a weathervane
    (t) => { for (let i = 0; i < 7; i++) noise(t + Math.random() * 0.9, 0.025, 0.12, 2600, 1200, 'bandpass', 0.001); }, // the fire below
    (t) => { tone(t, 390, 350, 0.28, 'sine', 0.1); tone(t + 0.45, 390, 330, 0.6, 'sine', 0.1); }, // an owl
    (t) => { tone(t, 174, 170, 1.4, 'triangle', 0.06); tone(t, 467, 462, 0.9, 'sine', 0.03); }, // steel, a long way off
    (t) => { for (const [i, n] of [72, 76, 79, 84].entries()) if (Math.random() < 0.75) tone(t + i * 0.22, f(n), f(n), 1.3, 'sine', 0.05); }, // chimes
  ]; let due = 3;
  A.air = (i, dt) => { if ((due -= dt) > 0) return; due = 4 + Math.random() * 6; if (A.ac?.state === 'running') HERE[i](A.ac.currentTime); };
  const last = {}; A.fx = (n, v = 0.5) => { if (!A.ac || A.ac.state !== 'running') return; const t = A.ac.currentTime; if (t - (last[n] ?? -1) < 0.07) return; last[n] = t; FX[n](t, Math.min(1, v)); };
})();
