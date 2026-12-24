// The 30 stages. x is a tile column, h is height above the floor (h=1 stands on the ground). Every trap here must be
// survivable once you know about it; scripts/check-sorry-gerald.mjs proves a route exists through each stage.
(() => {
  const { T, ROWS } = SG, Y = (h) => (12 - h) * T;
  const WORLDS = [
    { id: 'lane', name: 'Egg Cup Lane', line: 'A quiet street. Nothing has ever happened here.' },
    { id: 'shop', name: 'The Eggsit Market', line: 'Everything must go. Mostly you.' },
    { id: 'office', name: 'Shellworth & Co', line: 'Gerald works here. So does everything trying to stop him.' },
    { id: 'tube', name: 'The Underground', line: 'A good service is running on all lines. Over you.' },
    { id: 'moon', name: 'The Moon', line: 'Gerald got on the wrong bus.' },
    { id: 'home', name: 'Home', line: 'Nearly there. What could go wrong?' },
  ];

  class B {
    constructor(w, o = {}) {
      Object.assign(this, { w, sx: 2, sh: 1, grav: 1, dark: 0, signs: [], ents: [], ...o });
      this.grid = new Uint8Array(w * ROWS);
      for (let c = 0; c < w; c++) this.set(c, 0, 1), this.set(c, -1, 1);
    }
    set(x, h, t) { const r = 12 - h; if (x >= 0 && x < this.w && r >= 0 && r < ROWS) this.grid[r * this.w + x] = t; }
    fill(x, h, w, hh, t = 2) { for (let i = 0; i < w; i++) for (let j = 0; j < hh; j++) this.set(x + i, h + j, t); return this; }
    pit(x, w) { return this.fill(x, -1, w, 2, 0); }
    hill(x, w, h) { return this.fill(x, 1, w, h, 1); }
    spk(x, w = 1, h = 1) { return this.fill(x, h, w, 1, 3); }
    cspk(x, w = 1, h = 6) { return this.fill(x, h, w, 1, 4); }
    ceil(x, w, h, hh = 13 - h) { return this.fill(x, h, w, hh, 1); }
    belt(x, w, d) { return this.fill(x, 0, w, 1, d < 0 ? 5 : 6); }
    ice(x, w) { return this.fill(x, 0, w, 1, 7); }
    sign(x, text, h = 1) { this.signs.push({ x, h, text }); return this; }
    add(d) { this.ents.push({ quiet: 0, ...d }); this.last = this.ents.length - 1; return this; }
    // zone in tiles: [x0, x1, h0, h1, flags]
    z(a) { const [x0, x1, h0 = -9, h1 = 40, o = {}] = a; return { z: [x0 * T, x1 * T, Y(h1), Y(h0) + T], ...o }; }
    tr(a) { return Array.isArray(a) ? this.z(a) : a; }
    box(x, h, w, hh) { return { x: x * T, y: Y(h + hh - 1), w: w * T, h: hh * T }; }

    // spikes that spring out of the floor (or down from a ceiling)
    pop(x, zone, o = {}) { const { w = 1, h = 1, delay = 0, die = 'pop' } = o; return this.add({ ...this.box(x, h - 1, w, 1), h: T, look: 'spike', behind: 1, kill: 1, in: 6, tr: this.tr(zone), delay, vy: -11, dist: T, die }); }
    // a piece of floor that gives way
    fall(x, w, o = {}) { const { h = 0, hh = 2, at = { on: 1 }, delay = 0, look = 'ground', die = 'floor' } = o; if (h === 0) this.pit(x, w); return this.add({ ...this.box(x, h - hh + 1, w, hh), look, solid: 1, tr: this.tr(at), delay, ay: 0.7, vy: 1, die }); }
    ghost(x, w, o = {}) { const { h = 0, look = 'ground' } = o; if (h === 0) this.pit(x, w); const hh = h === 0 ? 2 : 1; return this.add({ ...this.box(x, h - hh + 1, w, hh), look, ghost: 1 }); }
    // something heavy from above
    crush(x, w, h, zone, o = {}) { const { hh = 1, delay = 0, look = 'brick', die = 'crush', vy = 3, ay = 0.8, to = 1, hide = 0 } = o; return this.add({ ...this.box(x, h, w, hh), look, solid: 1, hide, tr: this.tr(zone), delay, vy, ay, dist: (h - to) * T, die }); }
    // a block that slides somewhere
    slide(x, h, w, hh, zone, v, dist, o = {}) { return this.add({ ...this.box(x, h, w, hh), look: 'brick', solid: 1, tr: this.tr(zone), vx: v[0], vy: v[1], dist: dist * T, ...o }); }
    hid(x, h, w = 1) { for (let i = 0; i < w; i++) this.add({ ...this.box(x + i, h, 1, 1), look: 'secret', hid: 1 }); return this; }
    gift(x, h, o = {}) { return this.add({ ...this.box(x, h, 1, 1), look: 'gift', solid: 1, gift: 1, ...o }); }
    glass(x, h, w) { return this.add({ ...this.box(x, h, w, 1), look: 'glass', solid: 1 }); }
    shoot(x, h, v, zone, o = {}) { const { look = 'fork', w = 34, hh = 18, delay = 0, ay = 0, ax = 0, die = look, solid = 0 } = o; return this.add({ x: x * T, y: Y(h) + (T - hh) / 2, w, h: hh, look, kill: 1, solid, in: solid ? 0 : 3, hide: 1, tr: this.tr(zone), delay, vx: v[0], vy: v[1], ax, ay, die }); }
    bread(x, h = 1, o = {}) { return this.add({ x: x * T + 3, y: Y(h) + 2, w: 26, h: 30, look: 'bread', walk: -1.1, soft: 1, in: 3, die: 'bread', ...o }); }
    fork(x, h = 1, o = {}) { return this.bread(x, h, { look: 'forky', soft: 0, die: 'forky', ...o }); }
    pad(x, power = 15, o = {}) { return this.add({ x: x * T, y: Y(1) + 16, w: T, h: 16, look: 'pad', solid: 1, pad: power, ...o }); }
    door(x, o = {}) { const h = o.h || 1; return this.add({ x: x * T, y: Y(h + 1), w: T + 8, h: 2 * T, look: 'door', goal: 1, ...o, h: 2 * T }); }
    fake(x, o = {}) { const h = o.h || 1; return this.add({ x: x * T, y: Y(h + 1), w: T + 8, look: 'door', kill: 1, in: 9, die: 'door', bite: 1, ...o, h: 2 * T }); }
    nest(x, h = 1) { return this.add({ x: x * T, y: Y(h) + 6, w: T, h: 26, look: 'nest', cp: 1 }); }
    trap(x, h = 1) { return this.add({ x: x * T, y: Y(h) + 6, w: T, h: 26, look: 'nest', kill: 1, bite: 1, in: 5, die: 'nest' }); }
    cloud(x, h, o = {}) { return this.add({ x: x * T, y: Y(h) + 2, w: 62, h: 28, look: 'cloud', kill: 1, in: 5, bite: 1, die: 'cloud', ...o }); }
    puff(x, h, o = {}) { return this.add({ x: x * T, y: Y(h) + 2, w: 62, h: 28, look: 'cloud', solid: 1, ...o }); }
    plat(x, h, w, o = {}) { return this.add({ ...this.box(x, h, w, 1), h: 16, look: 'plat', solid: 1, ...o }); }
    saw(x, h, osc, o = {}) { return this.add({ x: x * T, y: Y(h), w: T, h: T, look: 'saw', kill: 1, in: 5, osc, die: 'saw', obvious: 1, ...o }); }
    prop(x, look, w, h, o = {}) { return this.add({ x: x * T, y: Y(1) + T - h, w, h, look, kill: 1, bite: 1, in: 4, die: look, ...o }); }
    zone(x, h, w, hh, o) { return this.add({ ...this.box(x, h, w, hh), zone: 1, look: 'zone', ...o }); }
    train(row, zone, v, o = {}) { const from = v > 0 ? -14 : this.w + 2; return this.add({ x: from * T, y: Y(row + 1) + 4, w: 12 * T, h: 2 * T - 4, look: 'train', kill: 1, hide: 1, tr: this.tr(zone), vx: v, in: 3, die: 'train', ...o }); }
    // "stage clear" that isn't: touching this door celebrates, then drops the floor under it
    liar(x) { this.add({ x: x * T, y: Y(2), w: T + 8, h: 2 * T, look: 'door', poke: 1, cheer: 1, in: 9 }); const i = this.last; return this.fall(x - 2, 5, { at: { by: i }, delay: 55, die: 'liar' }); }
    done(name) {
      this.name = name; const E = this.ents; E.forEach((d) => { if (d.tr && d.tr.by === 'prev') d.tr = { by: E.indexOf(d) - 1 }; });
      return this.index();
    }
    index() {
      const E = this.ents; this.solids = E.flatMap((d, i) => (d.solid || d.hid || d.ghost ? [i] : [])); this.hids = E.flatMap((d, i) => (d.hid ? [i] : []));
      this.touch = E.flatMap((d, i) => (d.kill || d.goal || d.cp || d.ghost || d.poke || d.walk ? [i] : []));
      return this;
    }
  }
  const air = { air: 1 }, L = (w, o) => new B(w, o), by = { by: 'prev' };

  const LEVELS = [
    // ───────── Egg Cup Lane
    L(46).sign(4, 'HOME →').fall(9, 2).pit(16, 2).pop(19, [17.5, 20]).nest(23).pit(27, 3).hid(28, 3).pop(33, [30.5, 34], { w: 2 })
      .sign(35, 'You made it!').fake(38).door(42).done('A Nice Walk'),

    L(52).sign(4, 'Lovely weather').cloud(8, 3).crush(13, 2, 13, [13, 15.2], { look: 'cloudy', die: 'cloudfall', hide: 1 }).pit(18, 7).puff(20, 1).puff(23, 1.5, { ghost: 1, solid: 0 }).hid(22, 2)
      .nest(28).cloud(32, 4).pit(33, 3).cloud(37, 2.4, { tr: { z: [35 * T, 40 * T, -999, 999] }, vx: -3, dist: 5 * T, obvious: 0 }).shoot(47, 12, [-2, 5], [41, 46], { look: 'sun', w: 60, hh: 60, die: 'sun' }).fall(43, 2).door(48).done('Cloud Watching'),

    L(54).sign(4, 'Free gifts!').gift(8, 4, { boom: 1, die: 'gift' }).gift(9, 4).bread(9, 5.1, { tr: by, hide: 1, walk: 1.3 }).bread(17).pit(19, 3).hid(18, 4).hid(22, 3).nest(25)
      .gift(30, 4, {}).pop(30, by, { delay: 8 }).ghost(33, 2).fork(37).fill(40, 1, 1, 2).hid(39, 5).pop(41, [40.2, 43, 1, 9]).fall(44, 3, { delay: 6 }).gift(48, 4, { boom: 1, die: 'gift' }).door(50).done('Special Delivery'),

    L(60).sign(4, 'Door is shy. Be gentle.').door(12, { tr: { z: [9.5 * T, 99 * T, -999, 999] }, vx: 5, dist: 43 * T, legs: 1 }).fall(14, 2).bread(20).pit(23, 3).pop(26, [23, 27, 1, 9, air]).nest(29)
      .fake(33, {}).ghost(37, 2).fill(41, 1, 1, 1).crush(43, 2, 13, [42.6, 45], { look: 'post', die: 'post', hide: 1, hh: 2 }).pit(47, 3).shoot(60, 1.3, [-6, 0], [46, 51], { look: 'letter', die: 'letter' }).pop(52, [50.6, 53.5]).done('The Door Is Shy'),

    L(64).sign(4, 'Bridge: 100% safe*').pit(8, 13).fall(8, 2, { delay: 14, look: 'plank' }).fall(10, 2, { delay: 8, look: 'plank' }).fall(12, 2, { at: [9, 12], look: 'plank' }).fall(14, 3, { delay: 8, look: 'plank' }).ghost(17, 2, { look: 'plank' }).fall(19, 2, { delay: 14, look: 'plank' })
      .shoot(30, 1.4, [-7, 0], [15, 18], { look: 'toast' }).nest(24).bread(31).fork(37).cloud(32, 3.6).pit(39, 3).pop(42, [39.5, 43, 1, 9, air]).crush(47, 4, 14, [47, 50.5], { look: 'hud', die: 'hud', hide: 1, delay: 4 })
      .sign(53, '*was').liar(55).door(60).done('Bread & Butter Bridge'),

    // ───────── The Eggsit Market
    L(56).sign(4, 'Moving walkway').belt(7, 7, 1).spk(14).belt(15, 5, -1).pop(17, [16, 18.5]).pit(20, 2).nest(24).belt(28, 9, -1).spk(27).shoot(44, 1.2, [-5, 0], [30, 33], { look: 'can', w: 28, hh: 28 }).shoot(46, 1.2, [-6.5, 0], [33, 36], { look: 'can', w: 28, hh: 28 })
      .pit(37, 3).belt(40, 6, 1).fall(46, 2).pop(49, [48, 50.5]).door(52).done('Moving Walkway'),

    L(58).sign(4, 'Buy one, die once free').fake(8).fill(12, 3, 3, 1).pop(13, [12, 15, 4, 9], { h: 4 }).pit(16, 2).trap(20).nest(23).bread(29).bread(30).fork(31).gift(34, 4).pad(34, 17, { tr: 0 }).cspk(33, 3, 8).pit(37, 3).hid(38, 3)
      .fake(43).fake(46, { bite: 1 }).door(49).sign(52, 'One of these is real').fake(53).done('Buy One Get One'),

    L(60).sign(4, 'Shelf life: short').pit(7, 14).plat(7, 2, 3, { tr: { on: 1 }, delay: 12, ay: 0.7, look: 'shelf' }).plat(11.5, 3, 3, { look: 'shelf' }).crush(12, 2, 11, [11.4, 14.6, 3, 9], { to: 4, look: 'can4', die: 'can', delay: 12 }).plat(16, 2, 3, { look: 'shelf', tr: { z: [15 * T, 20 * T, -999, 999] }, vx: 2, dist: 2 * T })
      .nest(23).fill(27, 1, 1, 3).fill(28, 3, 5, 1).pop(31, [30, 32.5, 4, 9], { h: 4 }).crush(29, 3, 2, [28.2, 31, -2, 2], { to: 1, die: 'shelf' }).fork(36, 1, { walk: -1.6 }).pit(39, 3).fall(42, 3, { delay: 10 }).crush(48, 2, 13, [47.2, 50], { hide: 1, look: 'fridge', hh: 3, die: 'fridge' }).pop(46, [44.5, 47]).fall(52, 2).door(56).done('Shelf Life'),

    L(60).sign(4, 'Caution: wet floor').ice(7, 12).pit(19, 2).pop(15, [12, 17]).ice(21, 5).spk(26).nest(29).ice(33, 9).bread(39, 1, { walk: -2 }).cspk(34, 4, 4).shoot(50, 1.2, [-6, 0], [36, 40], { look: 'trolley', w: 44, hh: 32, die: 'trolley' }).pit(42, 3).ice(45, 7).fall(48, 2).spk(52).fake(54).door(57).done('Clean-Up on Aisle 9'),

    L(66).sign(4, 'Unexpected egg in bagging area').shoot(20, 1.2, [-4.5, 0], [6, 9], { look: 'can', w: 28, hh: 28 }).shoot(24, 1.2, [-6.5, 0], [8, 12], { look: 'can', w: 28, hh: 28 }).shoot(3, 1.2, [7, 0], [13, 16], { look: 'can', w: 28, hh: 28 }).pit(18, 3).pop(21, [18, 22, 1, 9, air]).nest(25)
      .fill(29, 1, 1, 2).slide(37, 1, 1, 3, [31, 33], [-4, 0], 6.9, { look: 'fridge1' }).pit(38, 3).hid(40, 4).belt(43, 6, -1).crush(45, 2, 13, [44, 47.5], { hide: 1, look: 'can4', die: 'can' }).liar(53).fake(59).door(62).done('Checkout'),

    // ───────── Shellworth & Co
    L(58).sign(4, 'Lift out of order').pit(8, 5).plat(9, 1, 3, { tr: { on: 1 }, vy: -7, ay: -0.3, look: 'lift' }).cspk(8, 5, 11).hid(12, 3).pit(17, 6).plat(18, 1, 2, { osc: [0, 2.4, 170, 0.25], look: 'lift' }).plat(21, 1, 2, { osc: [0, 2.4, 170, 0.75], look: 'lift' }).nest(25)
      .hill(30, 3, 3).pop(31, [30, 33, 4, 9], { h: 4 }).plat(28, 1, 1, { tr: { on: 1 }, vy: -2, dist: 2 * T, look: 'lift' }).fall(36, 2).fork(43).crush(41, 2, 13, [40.6, 43.5], { hide: 1, look: 'copier', die: 'copier' }).pit(47, 3).pop(50, [47, 51, 1, 9, air]).door(54).done('Elevator Pitch'),

    L(60).sign(4, 'No standing around').ceil(6, 50, 8).crush(8, 2, 7, [6, 60, 1, 1, { still: 25 }], { look: 'lamp', die: 'lamp' }).fill(9, 1, 2, 1).crush(12, 2, 7, [11.8, 14.2], { look: 'tile', die: 'tile' }).fill(16, 1, 2, 1).crush(16, 2, 7, [15.8, 18, 2, 9], { look: 'tile', die: 'tile', to: 2 }).pit(20, 2).nest(24)
      .shoot(38, 1.4, [-7, 0], [28, 30], { look: 'staple' }).shoot(38, 2.6, [-7, 0], [28, 30], { look: 'staple', delay: 24 }).fill(33, 1, 2, 1).crush(35, 2, 7, [34.6, 37], { look: 'tile', die: 'tile' }).crush(38, 2, 7, [36.6, 39], { look: 'tile', die: 'tile' }).pit(42, 3).cspk(42, 3, 5).fall(47, 2).door(54).fake(51).done('Open Plan'),

    L(60).sign(4, 'Left is the new right').zone(8, 1, 12, 9, { rev: 1 }).pit(12, 2).spk(17).nest(22).fill(26, 1, 1, 1).pit(27, 3).zone(31, 1, 11, 9, { rev: 1 }).fork(38).pop(34, [33, 35.5]).pit(41, 2).fall(45, 2).crush(49, 2, 13, [48.6, 51], { hide: 1, look: 'desk', die: 'desk' }).door(56).done('Left Is the New Right'),

    L(62).sign(4, 'Copies: 5  Originals: 1').ceil(6, 12, 5).slide(7, 1, 1, 2, [10, 12], [3.1, 0], 10, { look: 'cabinet', kill: 0 }).pit(18, 3).pop(21, [18, 22, 1, 9, air]).nest(25).fake(29).fake(32).pit(35, 2).fake(38).fake(41).ghost(44, 2).fake(47).crush(50, 2, 13, [49.6, 52], { hide: 1, look: 'copier', die: 'copier' }).door(56).fake(59).done('Copy Machine'),

    L(74).sign(4, 'Run.').add({ x: -3 * T, y: -2 * T, w: 2 * T, h: 14 * T, look: 'shredder', kill: 1, tr: { z: [7 * T, 999 * T, -999, 999] }, vx: 2.6, die: 'shredder', in: 2 }).pit(10, 2).fill(15, 1, 1, 2).fall(19, 2, { delay: 2 }).pop(23, [21, 24.5]).pit(27, 3).hid(26, 4).fill(33, 1, 1, 1).bread(38).pit(41, 3).fill(47, 1, 1, 2).crush(50, 2, 13, [49, 52], { hide: 1, look: 'hud', die: 'hud' }).fake(56).fall(60, 2).pop(64, [62.5, 65.5]).door(69).done('Performance Review'),

    // ───────── The Underground
    L(60).sign(4, 'Mind the gap').pit(8, 3).pop(11, [8, 12, 1, 9, air]).ghost(14, 2).pit(19, 2).hid(20, 4).ghost(21, 1).nest(25).sign(28, 'Mind this one too').pit(30, 4).glass(31, 0, 2).ghost(37, 3).glass(38, -1, 1).pit(44, 3).hid(45, 3).pop(48, [46, 49, 1, 9]).door(55).done('Mind the Gap'),

    L(66).sign(4, 'Stand behind the yellow line').ceil(0, 66, 9).pit(9, 2).hill(13, 3, 3).train(1, [16.5, 19], -10).pit(21, 2).fill(24, 3, 3, 1).nest(29).train(1, [33, 34], 11, { delay: 10 }).fill(36, 3, 3, 1).pit(41, 3).train(4, [36, 38, 4, 9], -9).pop(45, [43.5, 46.5]).fill(49, 3, 3, 1).train(1, [47, 48.5], -11, { delay: 14 }).fall(54, 2).fake(58).door(62).done('Rush Hour'),

    L(70, { sx: 9 }).sign(11, 'Way out →').sign(6, 'NO exit here. Honest.').door(3).fill(0, 1, 1, 4).fall(15, 2).bread(20).pit(23, 3).pop(26, [23, 27, 1, 9, air]).ghost(30, 2).crush(35, 2, 13, [34.6, 37], { hide: 1, look: 'tile', die: 'tile' }).pit(40, 3).fork(47).sign(52, 'Nearly there!').fall(55, 2).pop(60, [58.5, 61.5]).fake(65, { die: 'wrongway' }).done('Wrong Platform'),

    L(58, { dark: 1 }).sign(4, 'Lights: soon').pit(9, 2).spk(14).fill(17, 1, 1, 2).pop(18, [18, 20]).nest(23).saw(28, 1, [0, 1.5, 110, 0]).pit(31, 3).bread(38).ghost(41, 2).cspk(44, 3, 4).spk(45).saw(49, 1, [2, 0, 130, 0]).crush(35, 2, 13, [34.5, 37], { hide: 1, look: 'tile', die: 'tile' }).pop(52, [51, 53.2]).door(54).done('Lights Out'),

    L(76).sign(3, 'All aboard').pit(7, 60).add({ x: 7 * T, y: Y(1), w: 12 * T, h: 3 * T, look: 'carriage', solid: 1, tr: { on: 1 }, delay: 20, vx: 2.4, dist: 47.6 * T }).cspk(22, 1, 4).fill(22, 5, 1, 8).fill(30, 2, 1, 1).cspk(37, 1, 5).fill(37, 6, 1, 7).fill(43, 2, 1, 2).shoot(66, 2.3, [-4, 0], [40, 46], { look: 'pigeon', w: 30, hh: 22 }).cspk(51, 2, 4).fill(51, 5, 2, 8)
      .fill(56, 2, 1, 1).shoot(27.6, 12, [0, 6], [24, 30], { look: 'pan', w: 46, hh: 26 }).shoot(50.4, 12, [0, 6], [47, 52], { look: 'pan', w: 46, hh: 26 }).shoot(70, 3.4, [-4, 0], [52, 57], { look: 'pigeon', w: 30, hh: 22 }).fork(68, 1, { hop: 1 }).pop(69, [66, 70]).door(72).done('The Night Train'),

    // ───────── The Moon
    L(58, { grav: 0.42 }).sign(4, 'One small step').cspk(8, 4, 8).fill(8, 9, 4, 4).pit(8, 4).pit(16, 7).pop(23, [18, 24, 2, 40]).nest(27).fall(32, 5, { delay: 4 }).cspk(38, 5, 6).fill(38, 7, 5, 6).spk(40).pit(46, 5).hid(48, 5).shoot(58, 12, [-3, 4], [43, 47], { look: 'meteor', w: 34, hh: 34 }).pop(52, [50.5, 53.5]).door(55).done('One Small Step'),

    L(62, { grav: 0.42 }).sign(4, 'Geysers: decorative').zone(9, 0, 2, 13, { up: 0.55 }).cspk(8, 4, 12).pit(13, 5).ghost(21, 2).nest(25).pit(29, 9).zone(32, -1, 2, 8, { up: 0.42 }).cspk(35, 2, 9).fill(41, 1, 1, 4).pop(42, [41.8, 44, 1, 9]).zone(46, 0, 9, 13, { wind: -1.6 }).pit(48, 3).spk(45).fake(55).door(59).done('Tranquility'),

    L(64, { grav: 0.42 }).sign(4, 'Clear skies').shoot(16, 12, [-3, 4], [8, 11], { look: 'meteor', w: 34, hh: 34 }).shoot(20, 12, [-3, 4], [11, 14], { look: 'meteor', w: 34, hh: 34 }).pit(16, 5).shoot(12, 12, [3, 4], [18, 22], { look: 'meteor', w: 34, hh: 34 }).nest(25).crush(30, 2, 13, [29, 32], { hide: 1, look: 'satellite', die: 'satellite' }).pit(36, 7).puff(39, 2, { look: 'cloud', ghost: 1, solid: 0 }).hid(39, 5)
      .shoot(64, 1.3, [-5, 0], [44, 47], { look: 'rover', w: 48, hh: 32 }).pop(50, [48, 51.5], { w: 2 }).fake(55).door(60).done('Clear Skies'),

    L(60, { grav: 0.42, dark: 1 }).sign(4, 'Dark side').pit(8, 5).saw(15, 2, [0, 2, 150, 0]).pad(19, 11).cspk(18, 4, 10).pit(21, 5).nest(28).pit(32, 4).fill(38, 1, 1, 4).pop(39, [39, 41, 1, 9]).ghost(43, 3).saw(49, 1, [2, 0, 140, 0.3]).fork(36).fall(53, 2).door(57).done('The Dark Side'),

    L(70, { grav: 0.42 }).sign(4, 'Return bus →').door(14, { tr: { z: [11 * T, 99 * T, -999, 999] }, vx: 6, dist: 51 * T, legs: 1 }).ghost(17, 3).pit(24, 7).cloud(26, 5).nest(34).fake(38, { tr: { z: [36 * T, 99 * T, -999, 999] }, vy: -1, ay: -0.3, look: 'rocketdoor', die: 'rocket' }).pit(42, 6).shoot(56, 5, [-4, 0], [41, 46], { look: 'meteor', w: 34, hh: 34 }).fall(50, 3).crush(56, 2, 13, [55, 58.5], { hide: 1, look: 'satellite', die: 'satellite' }).pop(61, [60, 62.5]).done('The Last Bus'),

    // ───────── Home
    L(64, { bg: 'lane' }).sign(4, 'Beware of the gnomes').prop(8, 'gnome', 24, 40, { kill: 0 }).prop(12, 'gnome', 24, 40).pit(15, 2).prop(19, 'gnome', 24, 40, { tr: { z: [17 * T, 99 * T, -999, 999] }, vx: -5 }).fall(22, 2).nest(27).prop(32, 'gnome', 24, 40, { tr: { z: [30.5 * T, 34 * T, -999, 999] }, vy: -9, ay: 0.5, dist: 0 }).pit(36, 3).prop(40, 'gnome', 24, 40).prop(43, 'gnome', 24, 40, { kill: 0 }).ghost(44, 2)
      .shoot(64, 1.4, [-7, 0], [48, 51], { look: 'rake' }).shoot(40, 2.6, [8, 0], [51, 53], { look: 'rake', delay: 10 }).fake(56).door(60).done('Front Garden'),

    L(64).sign(4, 'Shoes off please').zone(7, 1, 10, 9, { rev: 1 }).crush(10, 2, 13, [9.6, 12], { hide: 1, look: 'lamp', die: 'lamp' }).pit(14, 2).nest(20).ceil(24, 12, 5).slide(22, 1, 1, 2, [27, 29], [3, 0], 14, { look: 'cabinet' }).fill(31, 1, 1, 1).pit(36, 2).pop(40, [36, 41, 1, 9, air]).zone(41, 1, 10, 9, { rev: 1 }).ghost(45, 2).fork(51, 1, { hop: 1 }).fall(54, 2).door(60).fake(57).done('Hallway'),

    L(70).sign(4, 'Gerald is not on the menu').belt(7, 6, 1).spk(13).shoot(9, 12, [0.6, 3], [8, 12], { look: 'pan', w: 46, hh: 26, ay: 0.2 }).pit(16, 3).shoot(17, -2, [0, -11], [15, 18], { look: 'fork', w: 18, hh: 34 }).nest(23).fork(29).pit(34, 2).belt(39, 6, -1).pop(42, [41, 43.5]).nest(46).crush(48, 2, 13, [47, 50.4], { hide: 1, look: 'fridge', die: 'fridge', delay: 4 })
      .pit(52, 2).pop(56, [52.5, 57, 1, 9, air]).liar(60).fake(66).fill(69, 1, 1, 1).door(66, { h: 6 }).fill(65, 5, 3, 1).hid(63, 3).done('The Kitchen'),

    L(60).sign(3, 'Mind the third step').hill(7, 2, 1).hill(9, 2, 2).pit(11, 2).fall(11, 2, { h: 3, hh: 5, delay: 1 }).hill(13, 3, 4).pop(14, [13, 16, 5, 10], { h: 5 }).pit(16, 3).plat(16, 5, 3, { look: 'shelf', tr: { on: 1 }, delay: 10, ay: 0.7 }).hill(19, 4, 5).nest(21, 6).hill(23, 3, 6).shoot(40, 7.3, [-6, 0], [23, 25], { look: 'rake' }).pit(26, 10).plat(27, 6, 2, { look: 'shelf', osc: [0, 1.5, 150, 0] }).plat(31, 6, 2, { ghost: 1, solid: 0, look: 'shelf' }).hid(30, 9).plat(32, 4, 2, { look: 'shelf' })
      .hill(36, 4, 5).pop(37, [35, 38.5, 5, 12], { h: 6 }).hill(40, 3, 3).crush(43, 2, 13, [42.6, 45], { hide: 1, look: 'fridge', die: 'fridge' }).fall(47, 2).fake(51).door(56).done('The Stairs'),

    L(104).sign(4, 'HOME →').fall(9, 2).pit(14, 2).pop(17, [15.5, 18]).cloud(20, 3).fake(23).nest(27).zone(30, 1, 8, 9, { rev: 1 }).pit(33, 2).fork(40).crush(43, 2, 13, [42.6, 45], { hide: 1, look: 'hud', die: 'hud' }).ghost(47, 2).trap(51).nest(54).pit(58, 3).hid(59, 3).belt(62, 5, -1).spk(61).shoot(80, 1.2, [-6, 0], [62, 65], { look: 'trolley', w: 44, hh: 32, die: 'trolley' })
      .train(1, [69, 70], -11, { delay: 22 }).fill(71, 3, 3, 1).nest(77).liar(82).pop(88, [86.5, 89.5]).door(92, { tr: { z: [89.7 * T, 999 * T, -999, 999] }, vx: 5, dist: 8 * T, legs: 1 }).crush(94, 2, 13, [93, 96], { hide: 1, look: 'fridge', die: 'fridge' }).done('Home Sweet Home'),
  ];
  LEVELS.forEach((l, i) => { l.n = i; l.world = Math.floor(i / 5); });

  // --- the other versions of a stage. They look the same as the first until a trap goes off: spikes come up a step further on, a bad
  // floor turns out fine, the biting door and the real one trade places. The game may change version whenever Gerald dies. The changes
  // come from a seed, so every version is a fixed stage; scripts/pick-sorry-gerald.mjs picks seeds and check-sorry-gerald.mjs proves them.
  const HEAVY = { lane: 'post', shop: 'fridge', office: 'copier', tube: 'tile', moon: 'satellite', home: 'fridge' }, NEVER = { z: [0, 0, 0, 0] };
  function remix(base, seed, v) {
    const l = Object.assign(Object.create(B.prototype), base, { v, grid: base.grid.slice(), ents: base.ents.map((d) => ({ ...d })), changed: new Set() }), E = l.ents;
    let q = (seed * 7919 + base.n * 104729 + 12345) % 2147483647; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647, any = (a) => a[rnd() * a.length | 0]; rnd();
    const at = (c, h) => (c < 0 || c >= l.w ? 0 : l.grid[(12 - h) * l.w + c]), col = (d) => Math.round(d.x / T), move = (tr, dx) => (tr && tr.z ? { ...tr, z: [tr.z[0] + dx * T, tr.z[1] + dx * T, tr.z[2], tr.z[3]] } : tr);
    const free = (c, w, me) => { // plain ground with nothing standing on it or hanging over it
      if (c < l.sx + 4 || c + w > l.w - 2) return false;
      for (let i = c; i < c + w; i++) if (at(i, 0) !== 1 || at(i, -1) !== 1 || at(i, 1) || at(i, 2) || at(i, 3)) return false;
      return !E.some((d, i) => i !== me && !d.walk && !d.hide && !(d.w > 12 * T) && d.x < (c + w + (d.cp ? 2 : 0)) * T && d.x + d.w > (c - (d.cp ? 2 : 0)) * T && d.y + d.h > Y(3));
    };
    E.forEach((d, i) => {
      if (d.cp || d.zone || d.osc || d.legs || d.look === 'carriage' || d.look === 'shredder' || d.cheer || d.die === 'liar' || rnd() < 0.3) return; const c = col(d), floor = (d.ghost || d.solid && d.tr?.on) && d.look === 'ground' && d.y === Y(0);
      if (floor) {
        const w = Math.round(d.w / T), how = any(['move', 'move', 'swap', 'fine']);
        if (how === 'move') { const to = c + any([-3, -2, 2, 3]); l.fill(c, -1, w, 2, 1); d.x = -99 * T; if (free(to, w, i)) { l.pit(to, w); d.x = to * T; } else { l.pit(c, w); d.x = c * T; return; } }
        else if (how === 'swap') { if (d.ghost) Object.assign(d, { ghost: 0, solid: 1, tr: { on: 1 }, delay: 5, ay: 0.7, vy: 1, die: 'floor' }); else Object.assign(d, { ghost: 1, solid: 0, tr: undefined, ay: 0, vy: 0 }); }
        else if (d.ghost) Object.assign(d, { ghost: 0, solid: 1 }); else d.tr = NEVER;
      } else if (d.look === 'spike' && d.behind) {
        const how = any(['move', 'move', 'late', 'off']), dx = any([-2, -1, 1, 2]), h = Math.round((Y(0) - d.y) / T);
        if (how === 'move' && h === 0 && d.tr.z && free(c + dx, Math.round(d.w / T), i)) { d.x += dx * T; d.tr = move(d.tr, dx); } else if (how === 'off') d.tr = NEVER; else d.delay = (d.delay || 0) + any([8, 12, 16]);
      } else if (d.hide && d.tr?.z && !d.walk) { // things that fall or fly in
        const how = any(['move', 'late', 'off', 'move']), dx = any([-2, -1, 1, 2]); if (how === 'off') d.tr = NEVER; else if (how === 'late') d.delay = (d.delay || 0) + any([8, 14, 22]); else { if (d.solid) d.x += dx * T; d.tr = move(d.tr, dx); }
      } else if (d.hid) { if (rnd() < 0.5) d.y = -99 * T; else d.x += any([-1, 1]) * T; if (at(col(d), Math.round((Y(0) - d.y) / T))) d.y = -99 * T; }
      else if (d.look === 'cloud' && d.kill && !d.tr) { if (rnd() < 0.5) d.kill = d.bite = 0; else d.tr = { z: [d.x - 2 * T, d.x + 3 * T, -999, 999] }, d.vy = 2.6, d.dist = T; }
      else if (d.gift) { d.boom = d.boom ? 0 : 1; d.die = 'gift'; }
      else if (d.look === 'gnome' && !d.tr) { d.kill = d.kill ? 0 : 1; d.bite = d.kill; }
      else return;
      l.changed.add(i);
    });
    const real = E.findIndex((d) => d.goal && !d.tr), fakes = E.flatMap((d, i) => (d.look === 'door' && d.kill && !d.tr && d.y === E[real]?.y && d.x > E[real].x * 0.75 ? [i] : []));
    if (real >= 0 && fakes.length && rnd() < 0.7) { const f = any(fakes), x = E[real].x; E[real].x = E[f].x; E[f].x = x; l.changed.add(f); l.changed.add(real); }
    for (let k = 0, tries = 0; k < 2 && tries < 40; tries++) { // and one or two that were never there before
      const c = 8 + (rnd() * (l.w - 14) | 0), calm = !E.some((d) => (d.kill || d.cp || d.goal || d.ghost || d.solid) && !d.walk && Math.abs(d.x + d.w / 2 - (c + 0.5) * T) < d.w / 2 + 3 * T && d.y > -T * 9);
      if (!calm || !free(c - 2, 5, -1)) continue; const how = any(['pop', 'crush', 'fall', 'ghost']);
      if (how === 'pop') l.pop(c, [c - 1.4, c + 1.6]); else if (how === 'crush') l.crush(c, 2, 13, [c - 0.4, c + 2], { hide: 1, look: HEAVY[WORLDS[l.world].id], die: HEAVY[WORLDS[l.world].id] }); else if (how === 'fall') l.fall(c, 2); else l.ghost(c, 2);
      l.changed.add(l.last); k++;
    }
    return l.index();
  }
  const MIX = [[1, 2], [2, 4], [1, 2], [1, 3], [1, 3], [6, 9], [1, 2], [5, 8], [9, 10], [1, 2], [4, 5], [1, 3], [36, 37], [4, 6], [2, 3], [1, 2], [3, 7], [2, 4], [4, 11], [2, 3], [1, 4], [7, 25], [1, 2], [26, 30], [1, 2], [1, 2], [1, 6], [5, 17], [1, 2], [1, 3]]; // two seeds per stage
  LEVELS.forEach((l, i) => { l.v = 0; l.changed = new Set(); l.alts = [l, ...MIX[i].map((s, k) => remix(l, s, k + 1))]; l.alts.forEach((a) => (a.alts = l.alts)); });

  Object.assign(SG, { WORLDS, LEVELS, remix });
})();
