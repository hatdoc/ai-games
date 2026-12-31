// Rules only, no drawing: which things move, and how convincing a copy is. Also runs in Node (scripts/check-youre-the-reflection.mjs).
// Both sides of the mirror share one set of coordinates: x across, d = distance from the glass, r = quarter turns, on = lit, out = not on the table.
(() => {
  const YR = globalThis.YR = globalThis.YR || {};
  // h: height in metres, rad: footprint, turn: has a front (things that look the same from behind have none), fire: can be lit, bulb: electric
  YR.ITEMS = {
    duck: { file: 'rubber_duck_toy', h: 0.15, rad: 0.075, turn: 1 }, gnome: { file: 'garden_gnome', h: 0.24, rad: 0.06, turn: 1 },
    cat: { file: 'concrete_cat_statue', h: 0.2, rad: 0.08, turn: 1 }, elephant: { file: 'carved_wooden_elephant', h: 0.14, rad: 0.085, turn: 1 },
    horse: { file: 'horse_statue_01', h: 0.21, rad: 0.08, turn: 1 }, clock: { file: 'alarm_clock_01', h: 0.15, rad: 0.062, turn: 1 },
    bust: { file: 'marble_bust_01', h: 0.25, rad: 0.075, turn: 1 }, kettle: { file: 'vintage_electric_kettle', h: 0.17, rad: 0.095, turn: 1 },
    jug: { file: 'jug_01', h: 0.14, rad: 0.09, turn: 1 }, mantel: { file: 'mantel_clock_01', h: 0.115, rad: 0.115, turn: 1 },
    frame: { file: 'standing_picture_frame_01', h: 0.19, rad: 0.08, turn: 1 }, camera: { file: 'Camera_01', h: 0.095, rad: 0.075, turn: 1 },
    vase: { file: 'antique_ceramic_vase_01', h: 0.22, rad: 0.07 },
    candle: { file: 'wooden_candlestick', h: 0.19, rad: 0.05, fire: 1 }, lamp: { file: 'vintage_oil_lamp', h: 0.3, rad: 0.06, fire: 1 },
    register: { file: 'CashRegister_01', h: 0.2, rad: 0.11, turn: 1 }, teapot: { file: 'tea_set_01', h: 0.13, rad: 0.085, turn: 1 }, thermos: { file: 'plastic_thermos', h: 0.24, rad: 0.05, turn: 1 },
    cake: { file: 'strawberry_chocolate_cake', h: 0.07, rad: 0.105 }, croissant: { file: 'croissant', h: 0.058, rad: 0.085 }, pears: { file: 'food_pears_asian_01', h: 0.075, rad: 0.085 }, pot: { file: 'brass_pot_01', h: 0.16, rad: 0.085 },
    compass: { file: 'seadogs_compass', h: 0.13, rad: 0.085, turn: 1 }, whale: { file: 'bronze_whale_statue', h: 0.21, rad: 0.095, turn: 1 }, shark: { file: 'bronze_shark_statue', h: 0.15, rad: 0.1, turn: 1 }, ray: { file: 'bronze_ray_statue', h: 0.17, rad: 0.09, turn: 1 },
    chest: { file: 'treasure_chest', h: 0.14, rad: 0.105, turn: 1 }, ship: { file: 'dutch_ship_medium', h: 0.27, rad: 0.12, turn: 1 }, cannon: { file: 'cannon_01', h: 0.1, rad: 0.12, turn: 1 }, shell: { file: 'lambis_shell', h: 0.065, rad: 0.09 },
    goblet: { file: 'brass_goblets', h: 0.16, rad: 0.045 }, lantern: { file: 'Lantern_01', h: 0.27, rad: 0.06, fire: 1 },
    scope: { file: 'vintage_microscope', h: 0.26, rad: 0.065, turn: 1 }, radar: { file: 'vintage_spacecraft_instrument', h: 0.15, rad: 0.115, turn: 1 }, meter: { file: 'retro_multimeter', h: 0.19, rad: 0.075, turn: 1 }, laptop: { file: 'classic_laptop', h: 0.17, rad: 0.115, turn: 1 },
    rat: { file: 'street_rat', h: 0.065, rad: 0.1, turn: 1 }, recorder: { file: 'cassette_player', h: 0.18, rad: 0.055, turn: 1 }, rock: { file: 'moon_rock_01', h: 0.065, rad: 0.095 }, plant: { file: 'potted_plant_04', h: 0.18, rad: 0.065 }, beaker: { file: 'chemistry_set', h: 0.15, rad: 0.05 },
    burner: { file: 'bunsen_burner', h: 0.15, rad: 0.065, fire: 1 }, bulb: { file: 'desk_lamp_arm_01', h: 0.3, rad: 0.09, fire: 1, bulb: 1 },
  };
  // where he works, and what stands on the table there. The duck gets around.
  YR.PLACES = {
    shop: { name: 'Antique shop', items: ['duck', 'gnome', 'cat', 'elephant', 'horse', 'clock', 'bust', 'kettle', 'jug', 'mantel', 'frame', 'camera', 'vase', 'candle', 'lamp'] },
    cafe: { name: 'Café', items: ['duck', 'register', 'teapot', 'kettle', 'thermos', 'jug', 'cake', 'croissant', 'pears', 'pot', 'candle', 'lamp'] },
    ship: { name: 'Ship’s cabin', items: ['duck', 'compass', 'whale', 'shark', 'ray', 'chest', 'ship', 'cannon', 'shell', 'goblet', 'candle', 'lantern'] },
    lab: { name: 'Laboratory', items: ['duck', 'scope', 'radar', 'meter', 'laptop', 'rat', 'recorder', 'camera', 'rock', 'plant', 'beaker', 'burner', 'bulb'] },
  };
  YR.ORDER = Object.keys(YR.PLACES); YR.STAY = 4; // the night shift moves on after this many looks, so each place ends in fog
  YR.placeOfDay = (day) => YR.ORDER[(YR.dayNo(String(day)) - 1) % 4];
  YR.placeOfNight = (n, from = 'shop') => YR.ORDER[(YR.ORDER.indexOf(from) + (n / YR.STAY | 0)) % 4];
  YR.X = 0.47; YR.D0 = 0.13; YR.D1 = 0.52; YR.OFF = 0.62; // past OFF is backstage: the watchman can't see it
  YR.rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = (R, a) => a[R() * a.length | 0], shuffle = (R, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const free = (list, id, x, d) => list.every((o) => o.out || o.id === id || Math.hypot(o.x - x, (o.d - d) * 0.62) > YR.ITEMS[o.id].rad + YR.ITEMS[id].rad + 0.012);
  const spot = (R, list, id, from) => { for (let i = 0; i < 400; i++) { const x = (R() * 2 - 1) * YR.X, d = YR.D0 + R() * (YR.D1 - YR.D0); if (free(list, id, x, d) && (!from || Math.hypot(x - from.x, d - from.d) > 0.14)) return { x, d }; } return null; };

  // the table before he touches it
  YR.table = (R, n, place) => { const all = YR.PLACES[place].items; for (;;) { const ids = shuffle(R, all).slice(0, n), list = []; if (!ids.some((i) => YR.ITEMS[i].fire)) ids[0] = pick(R, all.filter((i) => YR.ITEMS[i].fire));
    for (const id of ids) { const p = spot(R, list, id); if (!p) break; list.push({ id, ...p, r: YR.ITEMS[id].turn ? pick(R, [0, 0, 0, 1, 3]) : 0, on: YR.ITEMS[id].fire ? R() < 0.5 : false, out: false }); }
    if (list.length === n) return list; } };

  // he moves k things; returns the new table and what he did
  YR.change = (R, list, k, kinds) => { const now = list.map((o) => ({ ...o })), did = [];
    for (const o of shuffle(R, now)) { if (did.length >= k) break; const I = YR.ITEMS[o.id];
      if (o.out) { if (!kinds.includes('add')) continue; const p = spot(R, now, o.id); if (!p) continue; Object.assign(o, p, { out: false }); did.push({ id: o.id, how: 'add' }); continue; }
      const can = kinds.filter((c) => c === 'move' || c === 'turn' && I.turn || c === 'light' && I.fire || c === 'remove' && !did.some((d) => d.how === 'remove')); if (!can.length) continue;
      const how = I.fire && can.includes('light') && R() < 0.6 ? 'light' : pick(R, can);
      if (how === 'move') { const p = spot(R, now, o.id, o); if (!p) continue; Object.assign(o, p); }
      if (how === 'turn') o.r = (o.r + pick(R, [1, 2, 3])) % 4; if (how === 'light') o.on = !o.on; if (how === 'remove') { o.out = true; o.on = false; }
      did.push({ id: o.id, how }); }
    return { now, did }; };

  // look n (0-based) of the daily, or of the endless night shift
  YR.look = (n, night) => night
    ? { items: Math.min(8, 5 + (n / 3 | 0)), k: Math.min(6, 2 + (n / 3 | 0)), time: Math.max(8, 17 - n * 0.6), fog: n % 4 === 3, kinds: n < 1 ? ['move', 'light'] : n < 3 ? ['move', 'turn', 'light'] : ['move', 'move', 'turn', 'light', 'remove', 'add'] }
    : [{ items: 5, k: 2, time: 20, kinds: ['move', 'light'] }, { items: 6, k: 3, time: 18, kinds: ['move', 'turn', 'light'] }, { items: 7, k: 3, time: 18, kinds: ['move', 'move', 'turn', 'remove'] },
      { items: 7, k: 3, time: 20, fog: true, kinds: ['move', 'turn', 'light'] }, { items: 8, k: 5, time: 22, kinds: ['move', 'move', 'turn', 'light', 'remove', 'add'] }][n];
  YR.setup = (seed, n, night, place = 'shop') => { const R = YR.rng(seed * 101 + n * 7919 + (night ? 5e5 : 0)), L = YR.look(n, night), was = YR.table(R, L.items, place);
    if (L.kinds.includes('add')) { const o = was[was.length - 1]; o.out = true; o.on = false; } // one thing waits backstage
    for (;;) { const c = YR.change(R, was, L.k, L.kinds); if (c.did.length === L.k) return { ...L, place, was, ...c }; } };

  // how well does your copy (m) of one thing match the real one (o)? 0..1
  YR.match = (o, m) => { const out = m.out || m.d > YR.OFF; if (o.out || out) return o.out && out ? 1 : 0;
    const e = Math.max(0, Math.hypot(o.x - m.x, o.d - m.d) - 0.006); return Math.max(0, 1 - e / 0.16) * (o.r === m.r ? 1 : 0.35) * (o.on === m.on ? 1 : 0.35); };
  // only what he moved, or what you knocked out of place, counts
  YR.judge = (was, now, mine) => { const each = []; now.forEach((o, i) => { const m = mine[i], w = was[i], s = YR.match(o, m); if (s < 0.985 || YR.match(o, w) < 0.985) each.push({ id: o.id, s }); });
    const acc = each.length ? each.reduce((a, e) => a + e.s, 0) / each.length : 1; return { acc, each: each.sort((a, b) => a.s - b.s) }; };
  YR.points = (acc, left, time) => Math.round(acc * 1000 + (acc >= 0.8 ? 250 * Math.max(0, left) / time : 0));
  YR.CAUGHT = 0.7; YR.MAXDAY = 6250;
  const day0 = Date.UTC(2026, 11, 31);
  YR.ymd = (t = new Date()) => `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, '0')}${String(t.getDate()).padStart(2, '0')}`;
  YR.dayNo = (k) => Math.round((Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6)) - day0) / 864e5) + 1;
  YR.streak = (days, today) => { let n = 0, t = Date.UTC(+today.slice(0, 4), +today.slice(4, 6) - 1, +today.slice(6)); const key = () => new Date(t).toISOString().slice(0, 10).replace(/-/g, ''); if (!days[key()]) t -= 864e5; while (days[key()]) { n++; t -= 864e5; } return n; };
})();
