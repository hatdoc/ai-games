// Ambience and UI sounds, all synthesised (no audio files, nothing to license): wind, birdsong, insects, clicks.
'use strict';
(() => {
  const AV = window.AV;
  let ctx = null, master = null, amb = null, vol = 0.7, muted = false;
  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.connect(ctx.destination);
    amb = ctx.createGain(); amb.gain.value = 0.9; amb.connect(master);
    apply();
    // wind: brown-ish noise through a slowly moving low-pass
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    const wg = ctx.createGain(); wg.gain.value = 0.22;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.07; lfoG.gain.value = 260; lfo.connect(lfoG); lfoG.connect(lp.frequency);
    const lfo2 = ctx.createOscillator(), lfo2G = ctx.createGain(); lfo2.frequency.value = 0.11; lfo2G.gain.value = 0.1; lfo2.connect(lfo2G); lfo2G.connect(wg.gain);
    src.connect(lp); lp.connect(wg); wg.connect(amb); src.start(); lfo.start(); lfo2.start();
    setTimeout(bird, 1500);
  }
  function apply() { if (master) master.gain.setTargetAtTime(muted ? 0 : vol, ctx.currentTime, 0.05); }
  // a songbird phrase: a few FM chirps with falling/rising sweeps, panned somewhere in the meadow
  function bird() {
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.05, notes = 3 + ((Math.random() * 5) | 0), base = 2600 + Math.random() * 1800;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, g = ctx.createGain(); g.gain.value = 0.045 + Math.random() * 0.04;
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan); pan.connect(amb); } else g.connect(amb);
    for (let i = 0; i < notes; i++) {
      const t = t0 + i * (0.09 + Math.random() * 0.08), o = ctx.createOscillator(), e = ctx.createGain(), f = base * (0.8 + Math.random() * 0.5);
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (Math.random() < 0.5 ? 0.6 : 1.4), t + 0.07);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + 0.01); e.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      o.connect(e); e.connect(g); o.start(t); o.stop(t + 0.1);
    }
    setTimeout(bird, 2500 + Math.random() * 6000);
  }
  function tone(f, dur, type = 'sine', gain = 0.12, slide = 1) {
    if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), e = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    e.gain.setValueAtTime(gain, t); e.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(e); e.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  AV.audio = {
    init,
    setVolume(v) { vol = v; apply(); }, setMuted(m) { muted = m; apply(); }, get volume() { return vol; }, get muted() { return muted; },
    click: () => tone(880, 0.06, 'triangle', 0.06),
    swap: () => { tone(420, 0.18, 'sine', 0.08, 2.2); tone(630, 0.22, 'sine', 0.05, 1.6); },
    good: (k = 1) => { const f = 1 + (k - 1) * 0.12; tone(660 * f, 0.12, 'triangle', 0.1); setTimeout(() => tone(990 * f, 0.18, 'triangle', 0.1), 90); if (k >= 5) setTimeout(() => tone(1320, 0.2, 'triangle', 0.07), 180); },
    bad: () => tone(200, 0.25, 'sawtooth', 0.06, 0.6),
    win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.09), i * 120)),
    star: (i) => tone(700 + i * 180, 0.3, 'sine', 0.1, 1.5),
  };
})();
