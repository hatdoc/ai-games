// Every sound is made here; only the watchman's voice is files (voice/<key>.mp3).
const A = { mute: false, ac: null }; let out, nb, sfx, amb; const buf = {};
export default A;
A.init = () => { if (A.ac) { if (A.ac.state !== 'running') A.ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ac = A.ac = new C();
  out = ac.createGain(); out.gain.value = A.mute ? 0 : 1; const c = ac.createDynamicsCompressor(); c.connect(out); out.connect(ac.destination); sfx = ac.createGain(); sfx.gain.value = 0.5; sfx.connect(c); amb = ac.createGain(); amb.gain.value = 0.5; amb.connect(c);
  nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const w = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); w.buffer = nb; w.loop = true; f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = 0.09; w.connect(f); f.connect(g); g.connect(amb); w.start(); room(); }; // the room itself
let bed, at = 'shop'; const room = () => { const ac = A.ac; if (bed) { const b = bed; b.g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.4); setTimeout(() => b.n.forEach((n) => n.stop()), 600); bed = null; } if (at === 'shop') return; const g = ac.createGain(), n = []; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(1, ac.currentTime + 1); g.connect(amb);
  if (at === 'ship') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), o = ac.createOscillator(), k = ac.createGain(); s.buffer = nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; v.gain.value = 0.09; o.frequency.value = 0.12; k.gain.value = 0.07; o.connect(k); k.connect(v.gain); s.connect(f); f.connect(v); v.connect(g); n.push(s, o); } // waves
  else for (const [f, l] of at === 'cafe' ? [[100, 0.02], [150, 0.008]] : [[120, 0.014], [240, 0.008], [1200, 0.0012]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f; e.gain.value = l; o.connect(e); e.connect(g); n.push(o); } // a fridge, or tube lights
  n.forEach((x) => x.start()); bed = { g, n }; };
A.place = (p) => { if (p === at) return; at = p; if (A.ac) room(); };
A.set = (m) => { A.mute = m; if (A.ac) out.gain.value = m ? 0 : 1; };
const tone = (t, a, b, dur, type, g) => { const o = A.ac.createOscillator(), e = A.ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dur); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(e); e.connect(sfx); o.start(t); o.stop(t + dur + 0.02); };
const noise = (t, dur, g, f0, f1, type = 'lowpass') => { const s = A.ac.createBufferSource(), b = A.ac.createBiquadFilter(), e = A.ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.005); e.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(e); e.connect(sfx); s.start(t, Math.random()); s.stop(t + dur + 0.02); };
const FX = {
  tick: (t) => tone(t, 2100, 1700, 0.03, 'square', 0.035), tock: (t) => tone(t, 1500, 1200, 0.035, 'square', 0.045),
  lift: (t) => noise(t, 0.09, 0.12, 1400, 3000, 'bandpass'), turn: (t) => { noise(t, 0.16, 0.16, 700, 1500, 'bandpass'); tone(t + 0.13, 240, 170, 0.06, 'triangle', 0.2); },
  put: (t) => { tone(t, 210, 95, 0.1, 'sine', 0.55); noise(t, 0.05, 0.3, 2400, 500); tone(t, 1250 + Math.random() * 500, 1100, 0.09, 'sine', 0.05); },
  light: (t) => { noise(t, 0.28, 0.22, 900, 4200, 'bandpass'); }, out: (t) => noise(t, 0.3, 0.2, 2200, 300, 'bandpass'),
  click: (t) => { tone(t, 900, 200, 0.03, 'square', 0.18); noise(t, 0.03, 0.3, 5000, 2000); }, step: (t) => { tone(t, 95, 50, 0.13, 'sine', 0.55); noise(t, 0.07, 0.12, 700, 200); },
  good: (t) => [74, 78, 81, 86].forEach((n, i) => { const f = 440 * 2 ** ((n - 69) / 12); tone(t + i * 0.07, f, f, 0.9, 'sine', 0.13); tone(t + i * 0.07, f * 2.76, f * 2.76, 0.3, 'sine', 0.03); }),
  ok: (t) => [69, 74].forEach((n, i) => { const f = 440 * 2 ** ((n - 69) / 12); tone(t + i * 0.1, f, f, 0.5, 'sine', 0.13); }), hm: (t) => { tone(t, 185, 178, 0.35, 'triangle', 0.22); tone(t, 262, 247, 0.4, 'triangle', 0.12); },
  crack: (t) => { for (let i = 0; i < 16; i++) { const u = t + (i < 5 ? 0 : Math.random() * 0.4); noise(u, 0.05, 0.6, 7000, 2500, 'highpass'); tone(u, 2400 + Math.random() * 4000, 2200, 0.12, 'sine', 0.06); } tone(t, 160, 50, 0.3, 'triangle', 0.6); },
  fog: (t) => { noise(t, 1.1, 0.4, 500, 1600, 'bandpass'); }, ui: (t) => tone(t, 620, 880, 0.05, 'triangle', 0.16),
};
A.play = (n) => { if (A.ac?.state === 'running') FX[n](A.ac.currentTime); };
A.preload = (keys) => keys.forEach((k) => { buf[k] ||= fetch(`voice/${k}.mp3`).then((r) => r.arrayBuffer()).catch(() => null); });
let last; A.say = async (k) => { A.preload([k]); const raw = await buf[k]; if (!raw || A.ac?.state !== 'running') return; try { const b = raw.duration ? raw : await A.ac.decodeAudioData(raw.slice(0)); buf[k] = b; try { last?.stop(); } catch {} const s = last = A.ac.createBufferSource(); s.buffer = b; s.connect(amb); const g = A.ac.createGain(); g.gain.value = 1.6; s.connect(g); g.connect(amb); s.start(); } catch {} };
