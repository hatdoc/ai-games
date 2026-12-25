// Jampede rules: no DOM, no graphics. The host (or solo player) runs step(); online guests replay events and snapshots.
(() => {
  const DX = [0, 0, 1, 0, -1], DY = [0, -1, 0, 1, 0]; // 0 none, 1 up, 2 right, 3 down, 4 left
  const HZ = 60, DT = 1 / HZ, W = 27, H = 21, FUSE = 2.7, HOT = 0.42, TRAP = 5, STAIN = 6, FLOOD = 9, FLOODT = 5.5; // the boil-over leaves a 9x3 strip for the last ten seconds
  const C = { EMPTY: 0, WALL: 1, CRATE: 2, BARREL: 3, BUSH: 4 };
  const F = { PLAIN: 0, ICE: 1, UP: 2, RIGHT: 3, DOWN: 4, LEFT: 5, PAD: 6, VENT: 7 };

  // jars/range/speed are [start, max]
  const CHARS = [
    { id: 'bramble', name: 'Bramble', kind: 'Hedgehog', color: '#c8553d', jars: [1, 6], range: [2, 7], speed: [3, 8], cd: 13, skill: 'Quill Burst', desc: 'Spikes smash the four crates beside you and stun rivals standing close.' },
    { id: 'pogo', name: 'Pogo', kind: 'Tree frog', color: '#5aa845', jars: [1, 6], range: [1, 6], speed: [4, 9], cd: 8, skill: 'Big Hop', desc: 'Leap two tiles forward, over walls, crates and jars.' },
    { id: 'marrow', name: 'Marrow', kind: 'Mole', color: '#6d5a8c', jars: [2, 7], range: [1, 7], speed: [2, 7], cd: 17, skill: 'Burrow', desc: 'Dig under crates for two seconds. Nothing can touch you down there.' },
    { id: 'tilly', name: 'Tilly', kind: 'Magpie', color: '#2f7fa8', jars: [1, 7], range: [1, 7], speed: [4, 8], cd: 11, skill: 'Finders Keepers', desc: 'Pull in every item within five tiles.' },
    { id: 'nub', name: 'Nub', kind: 'Snail', color: '#d98a3d', jars: [2, 8], range: [2, 8], speed: [2, 7], cd: 16, skill: 'Shell Up', desc: 'Two seconds in the shell: jam slides right off.' },
    { id: 'soot', name: 'Soot', kind: 'Alley cat', color: '#4a4f63', jars: [1, 6], range: [1, 6], speed: [4, 9], cd: 16, skill: 'Vanish', desc: 'Turn invisible and quicker for three and a half seconds.' },
    { id: 'fennel', name: 'Fennel', kind: 'Goat', color: '#b9a88a', jars: [1, 6], range: [2, 7], speed: [3, 8], cd: 10, skill: 'Headbutt', desc: 'Charge ahead: stun a rival or send a jar flying down the lane.' },
    { id: 'gilda', name: 'Gilda', kind: 'Squirrel', color: '#d06a2c', jars: [2, 8], range: [1, 6], speed: [3, 8], cd: 12, skill: 'Stash Line', desc: 'Lay up to three jars in a row in front of you.' },
  ];

  const ITEMS = [null,
    { id: 'jar', name: 'Extra Jar', w: 22, desc: 'Put down one more jar at a time.' },
    { id: 'spoon', name: 'Long Spoon', w: 22, desc: 'Your jam reaches one tile further.' },
    { id: 'pepper', name: 'Hot Pepper', w: 18, desc: 'Run faster.' },
    { id: 'ladle', name: 'Golden Ladle', w: 2, desc: 'Reach jumps straight to your maximum.' },
    { id: 'clogs', name: 'Clogs', w: 5, desc: 'Walk into a jar to kick it down the lane.' },
    { id: 'mitts', name: 'Oven Mitts', w: 5, desc: 'Press Jar while standing on a jar to pick it up, press again to throw it.' },
    { id: 'fork', name: 'Fork', w: 10, use: 1, desc: 'Stuck in jelly? Use it to pop yourself out.' },
    { id: 'cork', name: 'Cork Popper', w: 5, use: 1, desc: 'Shoot a cork that sets off the first jar it hits.' },
    { id: 'snap', name: 'Snap Trap', w: 4, use: 1, desc: 'A hidden trap that holds a rival for two seconds.' },
    { id: 'ride', name: 'Mystery Mouse', w: 5, desc: 'A racing mouse or a sleepy one? You only find out once you are on it. Takes one hit for you.' },
    { id: 'saucer', name: 'Flying Saucer', w: 3, desc: 'Fly over crates, barrels and anything on the floor. Walls and jars still block you, and you can\'t pick up items. Takes one hit for you.' },
    { id: 'pickle', name: 'Sour Pickle', w: 4, desc: 'Yuck! Your controls flip for six seconds.' },
  ];
  const IT = {}; ITEMS.forEach((x, i) => { if (x) IT[x.id] = i; });
  const RIDE = { mouse: 1, sleepy: 2, saucer: 3 }; // p.mount

  // Top-left quarter of each map (14x11, sharing the middle row and column); it is mirrored four ways to 27x21.
  // # wall  ? likely crate  x crate  o barrel (pushable)  " long grass  S start  ~ ice  i crate on ice  <>^v belts  T pad  V oven vent
  const MAPS = [
    { id: 'picnic', name: 'Picnic Green', tip: 'Long grass hides you until someone is right beside you.', q: [
      'S.??"??x??"?x?', '.#?#"#?#?#"#?#', '??"??x?"?x???"', '?#?#x#"#?#?#x#', '""?x???"x?"???', '?#?#?#?#"#?#"#',
      'x??"S.??"??x?"', '?#x#.#?#?#?#"#', '??"?x??x??""..', '"#?#"#?#x#"...', '?x??"??"?x"...'] },
    { id: 'cannery', name: 'The Cannery', tip: 'Belts carry you, and any jar left on them.', q: [
      'S.?x??>>>>>>??', '.##?#?^#?#?v#?', '??x??x^??x?v??', '?#?#?#^#?##v#x', 'x??x??^<<<<<?.', '?#?##?#?#?#?#?',
      '??x?S.??x??x??', '>>>>>>>v#?#?#?', '^#?#?#?v??x??.', '^?x??x?v?#o#..', '^<<<<<<<??o...'] },
    { id: 'icebox', name: 'The Icebox', tip: 'You keep sliding on ice until something stops you.', q: [
      'S.??x??#??x??i', '.#?#?#??x#?#ii', '??x?ii~~i??x~~', '?#?#i#~#i#?#~#', 'x?ii~~~~~~ii~~', '??i#~#ii~#i#~i',
      '#?i~~iS~~~i~~i', '?x?#~#~#i##i~#', '??xi~i~ii~~~~~', '?#?#i#i#~#~#~~', 'i~i~~i~~~~~~~~'] },
    { id: 'harbour', name: 'Lantern Harbour', tip: 'Step on a glowing pad to pop out on the far side.', q: [
      'S.?x?#??x??#??', '..?#???#?x???x', '?x??x#??T#?#?#', '?#?#??x?.??x??', 'x??T.?#?#?#??#', '#?#?#?x??x??x?',
      '??x?S.?##?#?#?', '?#??.??x??x??.', '?x?#?x#??#?#..', '??x???x?x??...', '?#?x#??#??.T..'] },
    { id: 'hive', name: 'Honey Loft', tip: 'Push barrels to block a lane or seal someone in.', q: [
      'S.?o??x?o???x?', '.??##?o##??o##', '?o?#x??x#?x??x', '??o??#?o??##?o', '##?x?o?#?x?#??', '?x?#??x??o???#',
      '?o??S.o##?o#??', 'x##?.?x??x??o?', '?o?x?#?o?##?..', '??#??o??x??o..', '?x??o?x#??o...'] },
    { id: 'bakery', name: 'Midnight Bakery', tip: 'Oven vents glow, then belch scalding jam. Keep moving.', q: [
      'S.?x??#?x??x??', '.#?#V#??#V#?#?', '?x??.?x?.?x??V', '?#x#?#?#?#?#x#', '?V.??x??x??V.?', '?#?#?#V#?#?#?#',
      'x??xS..?x??x??', '?#?#.#?#V#?#?#', '??V??x??.?x...', '?#?#x#?#?#..#.', '?x??V??x??.V..'] },
  ];

  const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const idx = (x, y) => y * W + x, inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const ring = (i) => { const x = i % W, y = (i / W) | 0; return Math.min(x, y, W - 1 - x, H - 1 - y); };
  const speedOf = (lv) => 2.9 + lv * 0.36;

  // The same map id and seed give the same crates on every machine.
  function buildMap(m, seed) {
    const cell = new Uint8Array(W * H), floor = new Uint8Array(W * H), spawns = [], pads = [], r = rng(seed ^ 0x51ed), q = MAPS[m].q;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const fx = x > 13, fy = y > 10, ch = q[fy ? 20 - y : y][fx ? 26 - x : x], i = idx(x, y);
      if (ch === '#') cell[i] = C.WALL;
      else if (ch === 'x' || ch === 'i' || ch === '?' && r() < 0.8) cell[i] = C.CRATE;
      else if (ch === 'o') cell[i] = C.BARREL;
      else if (ch === '"') cell[i] = C.BUSH;
      else if (ch === 'S') spawns.push([x, y]);
      if (ch === '~' || ch === 'i') floor[i] = F.ICE;
      else if (ch === 'V') floor[i] = F.VENT;
      else if (ch === 'T') { floor[i] = F.PAD; pads.push(i); }
      else if (ch === '>' || ch === '<') floor[i] = (ch === '>') !== fx ? F.RIGHT : F.LEFT;
      else if (ch === '^' || ch === 'v') floor[i] = (ch === 'v') !== fy ? F.DOWN : F.UP;
    }
    for (const [x, y] of spawns) for (let d = 0; d < 5; d++) { const X = x + DX[d], Y = y + DY[d]; if (inB(X, Y) && cell[idx(X, Y)] !== C.WALL) cell[idx(X, Y)] = C.EMPTY; }
    return { cell, floor, spawns, pads };
  }

  // o: { map, seed, time, teams, players: [{ name, c, team, bot }] }
  function create(o) {
    const m = buildMap(o.map, o.seed), r = rng(o.seed), n = W * H;
    const S = { ...m, map: o.map, seed: o.seed, teams: !!o.teams, rnd: r, t: 0, left: o.time || 240, w: W, h: H, over: 0, winner: null, flood: 0, floodT: 0, nid: 1,
      hot: new Float32Array(n), hotBy: new Int8Array(n).fill(-1), stain: new Float32Array(n), stainBy: new Int8Array(n).fill(-1), items: new Uint8Array(n), traps: [], jars: [], shots: [], ev: [], P: [], drop: 40 };
    const sp = o.players.length > 4 ? m.spawns.slice() : m.spawns.filter(([x, y]) => (x === 0 || x === W - 1) && (y === 0 || y === H - 1));
    if (o.map === 2 && o.players.length <= 4 && sp.length < 4) sp.push(...m.spawns);
    const order = o.teams ? teamSpawns(sp, o.players) : shuffle(sp, r);
    o.players.forEach((q, i) => {
      const c = CHARS[q.c], [x, y] = order[i % order.length];
      S.P.push({ i, name: q.name, c: q.c, team: o.teams ? q.team : i, bot: q.bot || 0, x, y, z: 0, d: y < 10 ? 3 : 1, mv: 0, alive: true, trap: 0, inv: 1.5, shield: 0,
        jars: c.jars[0], range: c.range[0], spd: c.speed[0], kick: false, mitt: false, held: [], carry: 0, mount: 0, cd: 3, hide: 0, burrow: 0, hop: null, dash: 0, dashD: 0, stun: 0, curse: 0, skid: 0, skidD: 0, push: 0, padT: 0,
        hitBy: -1, got: [], score: 0, kos: 0, caught: 0, saves: 0, crates: 0, ai: null });
    });
    return S;
  }
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function teamSpawns(sp, players) { // each team starts on its own side
    const L = sp.filter((s) => s[0] < 13), R = sp.filter((s) => s[0] >= 13), n = [0, 0];
    return players.map((p) => { const side = p.team ? R : L; return side[n[p.team]++ % side.length]; });
  }

  const ev = (S, k, o) => { S.ev.push(Object.assign({ k }, o)); };
  const setCell = (S, i, v) => { S.cell[i] = v; ev(S, 'cell', { i, v }); };
  const setItem = (S, i, v) => { S.items[i] = v; ev(S, 'item', { i, v }); };
  const jarAt = (S, x, y) => S.jars.find((j) => !j.fly && !j.held && Math.round(j.x) === x && Math.round(j.y) === y);
  const pcell = (p) => idx(Math.round(p.x), Math.round(p.y));
  const drowned = (S, i) => ring(i) < S.flood;
  const aloft = (p) => p.burrow > 0 || p.mount === RIDE.saucer; // the floor doesn't matter to them: no belts, ice, stains or traps
  const free = (S, x, y) => inB(x, y) && (S.cell[idx(x, y)] === 0 || S.cell[idx(x, y)] === C.BUSH) && !jarAt(S, x, y) && !drowned(S, idx(x, y));
  const open = (S, x, y) => free(S, x, y) && !S.items[idx(x, y)]; // a jar may sit here: jars and items never share a tile

  function solid(S, p, x, y) {
    if (!inB(x, y)) return true;
    const c = S.cell[idx(x, y)];
    if (p.burrow > 0 && p.mount !== RIDE.saucer) return c === C.WALL; // a saucer never gets past a jar, skill or not
    if (c && c !== C.BUSH && (c === C.WALL || p.mount !== RIDE.saucer)) return true;
    return !!jarAt(S, x, y);
  }
  // One axis at a time, easing into the lane so corners never snag. Guests run this too, to predict their own critter.
  function move(S, p, d, dist) {
    const dx = DX[d], dy = DY[d], a = dx ? 'x' : 'y', b = dx ? 'y' : 'x', s = dx || dy, cx = Math.round(p.x), cy = Math.round(p.y);
    const off = p[b] - Math.round(p[b]), prog = (p[a] - Math.round(p[a])) * s, k = Math.sign(off), sx = cx + (dx ? 0 : k), sy = cy + (dx ? k : 0);
    if (solid(S, p, cx + dx, cy + dy)) {
      if (prog < -1e-6) { p[a] += s * Math.min(dist, -prog); return true; }
      if (Math.abs(off) > 0.1 && !solid(S, p, sx, sy) && !solid(S, p, sx + dx, sy + dy)) { p[b] += k * dist; return true; }
      if (prog > 0) p[a] -= s * Math.min(dist, prog);
      return false;
    }
    p[b] -= k * Math.min(Math.abs(off), dist);
    if (Math.abs(off) < 0.34 || !solid(S, p, sx + dx, sy + dy)) p[a] += s * dist;
    return true;
  }
  function pace(S, p) { // tiles per second right now
    if (p.trap > 0) return 0.55;
    let v = speedOf(p.spd);
    if (p.mount) v = [0, 7.2, 2.6, 5][p.mount];
    if (p.hide > 0) v += 0.8;
    const i = pcell(p), o = S.P[S.stainBy[i]];
    if (S.stain[i] > 0 && o && !aloft(p)) v *= o.team === p.team ? 1.15 : 0.7;
    return v;
  }

  function putJar(S, p, x, y, quiet) {
    if (!open(S, x, y)) return null;
    const j = { id: S.nid++, o: p.i, x, y, t: FUSE, r: p.range, v: 0, fly: null, held: 0 };
    S.jars.push(j); if (!quiet) ev(S, 'put', { x, y, p: p.i }); return j;
  }
  const outNow = (S, p) => S.jars.filter((j) => j.o === p.i).length;

  function rays(S, x, y, r, fn) { // visits cells the jam reaches; fn returns true to stop that arm
    fn(x, y, 0, 0);
    for (let d = 1; d < 5; d++) for (let n = 1; n <= r; n++) {
      const X = x + DX[d] * n, Y = y + DY[d] * n;
      if (!inB(X, Y) || S.cell[idx(X, Y)] === C.WALL) break;
      if (fn(X, Y, d, n)) break;
    }
  }
  function burst(S, j) {
    S.jars.splice(S.jars.indexOf(j), 1);
    const x = Math.round(j.x), y = Math.round(j.y), cells = [], broke = [], o = S.P[j.o];
    if (j.held) { const h = S.P.find((p) => p.carry === j.id); if (h) h.carry = 0; }
    rays(S, x, y, j.r, (X, Y) => {
      const i = idx(X, Y), c = S.cell[i];
      if (c === C.CRATE || c === C.BARREL) { broke.push(i); return true; }
      if (c === C.BUSH) setCell(S, i, 0);
      if (S.items[i]) setItem(S, i, 0);
      const k = jarAt(S, X, Y); if (k) k.t = Math.min(k.t, 0.05);
      S.hot[i] = HOT; S.hotBy[i] = j.o; S.stain[i] = STAIN; S.stainBy[i] = j.o; cells.push(i);
    });
    for (const i of broke) smash(S, i, o);
    ev(S, 'burst', { x, y, p: j.o, c: cells });
  }
  function smash(S, i, by) {
    if (S.cell[i] !== C.CRATE && S.cell[i] !== C.BARREL) return;
    const barrel = S.cell[i] === C.BARREL; setCell(S, i, 0); ev(S, 'smash', { i, b: barrel ? 1 : 0 });
    if (by) { by.crates++; by.score += 10; }
    if (S.rnd() < 0.42) setItem(S, i, roll(S));
  }
  function roll(S) { let t = 0; for (const x of ITEMS) if (x) t += x.w; t *= S.rnd(); for (let i = 1; i < ITEMS.length; i++) if ((t -= ITEMS[i].w) <= 0) return i; return 1; }

  function hit(S, p, by) {
    if (!p.alive || p.trap > 0 || p.inv > 0 || p.shield > 0 || p.burrow > 0 || p.hop) return;
    if (p.mount) { p.mount = 0; p.inv = 1.3; ev(S, 'unmount', { p: p.i }); return; }
    p.trap = TRAP; p.hitBy = by; p.dash = 0; p.skid = 0; p.hide = 0; p.stun = 0; dropCarry(S, p);
    const o = S.P[by]; if (o && o.team !== p.team) { o.caught++; o.score += 100; }
    ev(S, 'stuck', { p: p.i, by });
  }
  function dropCarry(S, p) { const j = S.jars.find((k) => k.id === p.carry); if (j) { j.held = 0; j.t = Math.max(j.t, 0.6); settle(S, j, Math.round(p.x), Math.round(p.y)); } p.carry = 0; }
  function settle(S, j, x, y) { // a jar comes down at x, y; if something got there first it bounces to the nearest open tile, or bursts if there is none
    j.fly = null; j.held = 1; const here = open(S, x, y); j.held = 0; j.x = x; j.y = y; if (here) return true;
    for (let n = 1; n < 5; n++) for (let d = 1; d < 5; d++) { const X = x + DX[d] * n, Y = y + DY[d] * n; if (open(S, X, Y)) { j.fly = { fx: x, fy: y, x: X, y: Y, t: 0, T: 0.18 + n * 0.08 }; return false; } }
    j.t = 0; return false;
  }
  function freed(S, p, by) { p.trap = 0; p.inv = 1.4; ev(S, 'free', { p: p.i, by }); const o = S.P[by]; if (o && o !== p) { o.saves++; o.score += 200; } }
  function ko(S, p, by, why) {
    p.alive = false; p.trap = 0; dropCarry(S, p);
    const o = S.P[by]; if (o && o.team !== p.team) { o.kos++; o.score += 300; }
    ev(S, 'ko', { p: p.i, by: o && o.team !== p.team ? by : -1, why });
    for (const it of p.got) { const i = spill(S, it); if (i >= 0) ev(S, 'loot', { i, x: p.x, y: p.y }); } // every jar and pepper they picked up flies out across the map
  }
  function spill(S, it) {
    const at = []; for (let i = 0; i < W * H; i++) if (!S.cell[i] && !S.floor[i] && open(S, i % W, (i / W) | 0)) at.push(i);
    if (!at.length) return -1; const i = at[(S.rnd() * at.length) | 0]; setItem(S, i, it); return i;
  }

  function take(S, p, i) {
    const it = S.items[i], c = CHARS[p.c]; setItem(S, i, 0); p.score += 20;
    const n = ITEMS[it].id, was = p.jars + p.spd;
    if (n === 'jar') p.jars = Math.min(c.jars[1], p.jars + 1);
    else if (n === 'spoon') p.range = Math.min(c.range[1], p.range + 1);
    else if (n === 'pepper') p.spd = Math.min(c.speed[1], p.spd + 1);
    else if (n === 'ladle') p.range = c.range[1];
    else if (n === 'clogs') p.kick = true;
    else if (n === 'mitts') p.mitt = true;
    else if (n === 'ride' || n === 'saucer') { p.mount = n === 'saucer' ? RIDE.saucer : S.rnd() < 0.5 ? RIDE.mouse : RIDE.sleepy; }
    else if (n === 'pickle') p.curse = 6;
    else { if (p.held.length >= 3) p.held.splice(Math.max(0, p.held.findIndex((t) => t !== IT.fork)), 1); p.held.push(it); } // full hands: drop the oldest thing that isn't a fork
    if ((n === 'jar' || n === 'pepper') && was !== p.jars + p.spd) p.got.push(it); // what others can grab when this one is out
    ev(S, 'take', { p: p.i, v: it, m: p.mount });
  }

  function useItem(S, p) {
    if (p.trap > 0) { const k = p.held.indexOf(IT.fork); if (k >= 0) { p.held.splice(k, 1); freed(S, p, p.i); } return; }
    let k = p.held.findIndex((t) => t !== IT.fork); if (k < 0) return;
    const it = p.held[k], x = Math.round(p.x), y = Math.round(p.y), i = idx(x, y);
    if (it === IT.cork) S.shots.push({ id: S.nid++, o: p.i, x: p.x, y: p.y, d: p.d || 3 });
    else { if (S.traps.some((t) => t.i === i) || !free(S, x, y)) return; S.traps.push({ i, v: it, o: p.i }); ev(S, 'lay', { i, v: it, o: p.i }); }
    p.held.splice(k, 1); ev(S, 'use', { p: p.i, v: it });
  }

  function useSkill(S, p) {
    if (p.cd > 0 || p.trap > 0 || p.stun > 0 || p.hop || p.burrow > 0) return false;
    const x = Math.round(p.x), y = Math.round(p.y), d = p.d || 3, id = CHARS[p.c].id; let to = null;
    if (id === 'bramble') {
      for (let k = 1; k < 5; k++) if (inB(x + DX[k], y + DY[k])) smash(S, idx(x + DX[k], y + DY[k]), p);
      for (const q of S.P) if (q.alive && q.team !== p.team && !q.trap && Math.hypot(q.x - p.x, q.y - p.y) < 1.6 && !q.shield && !q.burrow) { q.stun = 1; ev(S, 'stun', { p: q.i }); }
    } else if (id === 'pogo') {
      const far = p.mount !== RIDE.saucer ? 9 : jarAt(S, x + DX[d], y + DY[d]) ? 0 : jarAt(S, x + DX[d] * 2, y + DY[d] * 2) ? 1 : 9;
      for (const n of [2, 3, 1]) if (n <= far && free(S, x + DX[d] * n, y + DY[d] * n)) { to = [x + DX[d] * n, y + DY[d] * n]; break; }
      if (!to) return false;
      p.hop = { fx: p.x, fy: p.y, x: to[0], y: to[1], t: 0, T: 0.42 };
    } else if (id === 'marrow') p.burrow = 2;
    else if (id === 'tilly') {
      if (p.mount === RIDE.saucer) return false; // no items from up there
      let n = 0; for (let i = 0; i < S.items.length; i++) if (S.items[i] && S.items[i] !== IT.pickle && Math.hypot(i % W - p.x, ((i / W) | 0) - p.y) <= 5.2) { ev(S, 'fetch', { i, v: S.items[i], p: p.i }); take(S, p, i); n++; }
      if (!n) return false;
    } else if (id === 'nub') p.shield = 2;
    else if (id === 'soot') p.hide = 3.5;
    else if (id === 'fennel') { p.dash = 0.42; p.dashD = d; }
    else if (id === 'gilda') {
      let n = 0; for (let k = free(S, x, y) ? 0 : 1; n < 3 && k < 5 && outNow(S, p) < p.jars + 1; k++) { if (!putJar(S, p, x + DX[d] * k, y + DY[d] * k)) { if (k) break; } else n++; }
      if (!n) return false;
    }
    p.cd = CHARS[p.c].cd * (p.cdm || 1); ev(S, 'skill', { p: p.i }); return true;
  }

  function jarButton(S, p) {
    const x = Math.round(p.x), y = Math.round(p.y), d = p.d || 3;
    if (p.burrow > 0 || p.hop) return;
    if (p.carry) {
      const j = S.jars.find((k) => k.id === p.carry); if (!j) { p.carry = 0; return; }
      let n = 4; while (n >= 0 && !open(S, x + DX[d] * n, y + DY[d] * n)) n--; if (n < 0) return; p.carry = 0; // lands on the furthest open tile up to four away
      j.held = 0; j.t = Math.max(j.t, 0.9); j.fly = { fx: p.x, fy: p.y, x: x + DX[d] * n, y: y + DY[d] * n, t: 0, T: 0.18 + n * 0.08 }; ev(S, 'throw', { p: p.i }); return;
    }
    const here = jarAt(S, x, y);
    if (here) { if (p.mitt) { here.held = 1; here.v = 0; p.carry = here.id; ev(S, 'lift', { p: p.i }); } return; }
    if (outNow(S, p) < p.jars) putJar(S, p, x, y);
  }

  function slideJar(S, j, d, dist) { // false when something is in the way
    const dx = DX[d], dy = DY[d], a = dx ? 'x' : 'y', b = dx ? 'y' : 'x', s = dx || dy, cx = Math.round(j.x), cy = Math.round(j.y);
    const X = cx + dx, Y = cy + dy, k = inB(X, Y) ? S.cell[idx(X, Y)] : 1, prog = (j[a] - Math.round(j[a])) * s;
    const other = S.jars.some((q) => q !== j && !q.fly && !q.held && Math.round(q.x) === X && Math.round(q.y) === Y);
    const body = S.P.some((p) => p.alive && !p.burrow && !p.hop && Math.round(p.x) === X && Math.round(p.y) === Y);
    j[b] -= Math.sign(j[b] - Math.round(j[b])) * Math.min(Math.abs(j[b] - Math.round(j[b])), dist);
    if (k && k !== C.BUSH || other || body || S.items[idx(X, Y)]) { if (prog < 0) { j[a] += s * Math.min(dist, -prog); return true; } j[a] = Math.round(j[a]); return false; }
    j[a] += s * dist; return true;
  }
  const beltDir = (f) => (f >= F.UP && f <= F.LEFT ? f - 1 : 0);
  const ventAt = (S, i) => { const x = i % W, y = (i / W) | 0; return ((S.t + ((x + y) & 1) * 3.5) % 7); }; // glows from 5s, blows at 6.5s

  function step(S, inp) {
    S.t += DT; tickFx(S, DT);
    for (const p of S.P) { if (p.alive) stepPlayer(S, p, (inp && inp[p.i]) || p.ai && p.ai.out || {}); }
    // jars
    for (const j of S.jars.slice()) {
      if (j.held) { const h = S.P.find((p) => p.carry === j.id); if (h) { j.x = h.x; j.y = h.y; } else j.held = 0; continue; } // the fuse waits while someone holds it
      if (j.fly) { const f = j.fly; f.t += DT; const u = Math.min(1, f.t / f.T); j.x = f.fx + (f.x - f.fx) * u; j.y = f.fy + (f.y - f.fy) * u; if (u >= 1 && settle(S, j, f.x, f.y)) ev(S, 'land', { x: f.x, y: f.y }); continue; }
      if (j.v) { if (!slideJar(S, j, j.v, 8.5 * DT)) j.v = 0; }
      else { const b = beltDir(S.floor[idx(Math.round(j.x), Math.round(j.y))]); if (b) slideJar(S, j, b, 1.5 * DT); else { j.x += (Math.round(j.x) - j.x) * 0.2; j.y += (Math.round(j.y) - j.y) * 0.2; } }
      j.t -= DT; if (drowned(S, idx(Math.round(j.x), Math.round(j.y)))) j.t = 0;
    }
    for (let n = 0; n < 60; n++) { const j = S.jars.find((k) => k.t <= 0 && !k.held && !k.fly); if (!j) break; burst(S, j); }
    // corks
    for (const s of S.shots.slice()) {
      s.x += DX[s.d] * 13 * DT; s.y += DY[s.d] * 13 * DT; const x = Math.round(s.x), y = Math.round(s.y), j = inB(x, y) && jarAt(S, x, y);
      if (j) j.t = 0; if (j || !inB(x, y) || S.cell[idx(x, y)] && S.cell[idx(x, y)] !== C.BUSH) { S.shots.splice(S.shots.indexOf(s), 1); ev(S, 'cork', { x, y }); }
    }
    // oven vents
    if (S.map === 5) for (let i = 0; i < S.floor.length; i++) if (S.floor[i] === F.VENT && !S.cell[i]) { const v = ventAt(S, i); if (v >= 6.5 && v < 6.5 + DT) { S.hot[i] = HOT; S.hotBy[i] = -1; ev(S, 'vent', { i }); for (let d = 1; d < 5; d++) { const x = i % W + DX[d], y = ((i / W) | 0) + DY[d]; if (inB(x, y) && !S.cell[idx(x, y)]) { S.hot[idx(x, y)] = HOT; S.hotBy[idx(x, y)] = -1; } } } }
    // jam on the floor right now
    for (const p of S.P) if (p.alive) { const i = pcell(p); if (S.hot[i] > 0.06) hit(S, p, S.hotBy[i]); }
    // touching someone stuck in jelly: friends free them, rivals pop them
    for (const p of S.P) if (p.alive && p.trap > 0 && p.trap < TRAP - 0.35) for (const q of S.P) if (q !== p && q.alive && !q.trap && !q.burrow && !q.hop && Math.hypot(q.x - p.x, q.y - p.y) < 0.62) { if (q.team === p.team) freed(S, p, q.i); else ko(S, p, q.i, 'pop'); break; }
    // clock, supply drops and the boil-over
    S.left = Math.max(0, S.left - DT); S.drop -= DT;
    if (S.drop <= 0) { S.drop = 28; for (let n = 0; n < 4; n++) spill(S, roll(S)); ev(S, 'parcel', {}); }
    if (S.left <= 60 && S.flood < FLOOD) { S.floodT += DT; if (S.floodT >= FLOODT) { S.floodT = 0; S.flood++; flood(S); ev(S, 'flood', { n: S.flood }); } }
    for (const p of S.P) if (p.alive && !p.hop && drowned(S, pcell(p))) ko(S, p, p.trap ? p.hitBy : -1, 'boil');
    if (!S.over) { const T = new Set(S.P.filter((p) => p.alive).map((p) => p.team)); if (T.size <= 1 || S.left <= 0) { S.over = S.t; S.winner = T.size === 1 ? [...T][0] : T.size ? judge(S, [...T]) : -1; ev(S, 'over', { w: S.winner }); } }
  }
  function judge(S, T) { // time ran out: most knock-outs among the teams still standing, then most points
    const v = T.map((t) => { let k = 0; for (const p of S.P) if (p.team === t) k += p.kos * 1e6 + p.score; return [k, t]; }).sort((a, b) => b[0] - a[0]);
    return v[0][0] === v[1][0] ? -1 : v[0][1];
  }
  function flood(S) { for (let i = 0; i < W * H; i++) if (drowned(S, i)) { S.cell[i] = 0; S.items[i] = 0; } S.traps = S.traps.filter((t) => !drowned(S, t.i)); }

  function tickFx(S, dt) { for (let i = 0; i < W * H; i++) { if (S.hot[i] > 0) S.hot[i] -= dt; if (S.stain[i] > 0) S.stain[i] -= dt; } }

  function stepPlayer(S, p, a) {
    for (const k of ['inv', 'shield', 'cd', 'hide', 'stun', 'curse', 'padT']) if (p[k] > 0) p[k] = Math.max(0, p[k] - DT);
    p.mv = 0; let d = a.d | 0;
    if (p.trap > 0) {
      p.trap -= DT; // no wiggling free: only a fork or a teammate gets you out
      if (a.item) useItem(S, p);
      if (p.trap <= 0 && !p.inv) return ko(S, p, p.hitBy, 'set');
      if (d && p.trap > 0) move(S, p, d, 0.55 * DT);
      return;
    }
    if (p.hop) { const h = p.hop; h.t += DT; const u = Math.min(1, h.t / h.T); p.x = h.fx + (h.x - h.fx) * u; p.y = h.fy + (h.y - h.fy) * u; p.z = Math.sin(u * Math.PI) * 1.3; if (u >= 1) { p.hop = null; p.z = 0; } return; }
    if (p.burrow > 0) { p.burrow -= DT; if (p.burrow <= 0) { p.burrow = 0; const i = pcell(p); smash(S, i, p); p.inv = Math.max(p.inv, 0.35); ev(S, 'emerge', { p: p.i }); } }
    if (p.stun > 0) return;
    if (p.curse > 0 && d) d = ((d + 1) % 4) + 1;
    if (p.dash > 0) {
      p.dash -= DT; p.mv = 1; const dd = p.dashD, X = Math.round(p.x) + DX[dd], Y = Math.round(p.y) + DY[dd], j = inB(X, Y) && jarAt(S, X, Y);
      if (j) { j.v = dd; p.dash = 0; ev(S, 'kick', { p: p.i }); }
      for (const q of S.P) if (q !== p && q.alive && q.team !== p.team && !q.trap && !q.shield && !q.burrow && Math.hypot(q.x - p.x, q.y - p.y) < 0.8) { q.stun = 0.9; q.skid = 0.22; q.skidD = dd; p.dash = 0; ev(S, 'stun', { p: q.i }); }
      if (!move(S, p, dd, 10.5 * DT)) p.dash = 0;
    } else if (p.skid > 0) { p.skid -= DT; p.mv = 1; if (!move(S, p, p.skidD, 9 * DT)) p.skid = 0; } else {
      if (d) p.d = d;
      const i = pcell(p), ice = S.floor[i] === F.ICE && !aloft(p), go = d || (ice ? p.slide : 0);
      if (go) { const ok = move(S, p, go, pace(S, p) * DT); p.mv = d ? 1 : 0; p.slide = ok ? go : 0; if (!ok) shove(S, p, go); else p.push = 0; } else { p.push = 0; p.slide = 0; }
      const b = beltDir(S.floor[i]); if (b && !aloft(p)) move(S, p, b, 1.5 * DT);
    }
    if (!p.burrow && p.mount !== RIDE.saucer && S.items[pcell(p)]) take(S, p, pcell(p)); // before the jar button, so a jar can go down on the same tick
    if (a.skill) useSkill(S, p);
    if (a.jar) jarButton(S, p);
    if (a.item) useItem(S, p);
    if (p.burrow > 0) return;
    const i = pcell(p);
    const t = S.traps.find((q) => q.i === i && q.o !== p.i);
    if (t && !p.shield && !aloft(p)) { S.traps.splice(S.traps.indexOf(t), 1); ev(S, 'unlay', { i }); p.stun = 2; ev(S, 'stun', { p: p.i }); }
    if (S.floor[i] === F.PAD && !p.padT && Math.hypot(p.x - i % W, p.y - ((i / W) | 0)) < 0.25) {
      const o = W * H - 1 - i; // the pad straight across the middle
      if (free(S, o % W, (o / W) | 0)) { p.x = o % W; p.y = (o / W) | 0; p.padT = 1.5; ev(S, 'warp', { p: p.i, a: i, b: o }); }
    }
  }
  function shove(S, p, d) { // leaning on a jar or a barrel
    const X = Math.round(p.x) + DX[d], Y = Math.round(p.y) + DY[d]; if (!inB(X, Y) || p.burrow) return;
    const j = jarAt(S, X, Y);
    if (j) { if (p.kick && !j.v) { j.v = d; ev(S, 'kick', { p: p.i }); } return; }
    if (S.cell[idx(X, Y)] !== C.BARREL) return;
    p.push += DT; const X2 = X + DX[d], Y2 = Y + DY[d];
    if (p.push > 0.28 && free(S, X2, Y2) && !S.cell[idx(X2, Y2)] && !S.P.some((q) => q.alive && pcell(q) === idx(X2, Y2))) {
      p.push = 0; setCell(S, idx(X, Y), 0); if (S.items[idx(X2, Y2)]) setItem(S, idx(X2, Y2), 0); setCell(S, idx(X2, Y2), C.BARREL); ev(S, 'shove', { a: idx(X, Y), b: idx(X2, Y2) });
    }
  }

  // ---- online: guests rebuild the world from events + snapshots
  function applyEv(S, e) {
    if (e.k === 'cell') S.cell[e.i] = e.v;
    else if (e.k === 'item') S.items[e.i] = e.v;
    else if (e.k === 'burst') for (const i of e.c) { S.hot[i] = HOT; S.hotBy[i] = e.p; S.stain[i] = STAIN; S.stainBy[i] = e.p; }
    else if (e.k === 'vent') S.hot[e.i] = HOT;
    else if (e.k === 'lay') S.traps.push({ i: e.i, v: e.v, o: e.o });
    else if (e.k === 'unlay') S.traps = S.traps.filter((t) => t.i !== e.i);
    else if (e.k === 'flood') { S.flood = e.n; flood(S); }
    else if (e.k === 'over') { S.over = S.t || 1; S.winner = e.w; }
  }
  const R = (v, k = 100) => Math.round(v * k);
  const FL = ['alive', 'mv', 'kick', 'mitt'];
  const snap = (S) => ({ t: R(S.t), l: R(S.left, 10), f: R(S.floodT, 10),
    p: S.P.map((p) => [R(p.x), R(p.y), R(p.z), p.d, FL.reduce((a, k, i) => a | (p[k] ? 1 << i : 0), 0), R(p.trap, 10), 0, R(p.inv, 10), R(p.shield, 10), R(p.hide, 10), R(p.burrow, 10), R(p.stun, 10), R(p.curse, 10), p.jars, p.range, p.spd, R(p.cd, 10), p.mount, p.carry, p.held, p.score, p.kos, p.dash > 0 || p.skid > 0 || p.hop ? 1 : 0, p.caught, p.saves, p.crates]),
    j: S.jars.map((j) => [j.id, j.o, R(j.x), R(j.y), R(j.t, 20), j.held, j.fly ? R(Math.sin(Math.min(1, j.fly.t / j.fly.T) * Math.PI) * 1.2) : 0]), s: S.shots.map((s) => [s.id, R(s.x), R(s.y), s.d]) });
  function applySnap(S, m, ack = Infinity) { // sets targets (tx, ty); the caller eases x, y towards them. ack = the last input the host had seen
    S.t = m.t / 100; S.left = m.l / 10; S.floodT = m.f / 10;
    m.p.forEach((a, i) => { const p = S.P[i]; if (!p) return;
      p.tx = a[0] / 100; p.ty = a[1] / 100; p.z = a[2] / 100; p.sd = a[3]; FL.forEach((k, b) => { p[k] = k === 'mv' ? a[4] >> b & 1 : !!(a[4] >> b & 1); });
      p.trap = a[5] / 10; p.inv = a[7] / 10; p.shield = a[8] / 10; p.hide = a[9] / 10; p.burrow = a[10] / 10; p.stun = a[11] / 10; p.curse = a[12] / 10; p.jars = a[13]; p.range = a[14]; p.spd = a[15]; p.cd = a[16] / 10; p.mount = a[17]; p.carry = a[18]; p.held = a[19]; p.score = a[20]; p.kos = a[21]; p.forced = a[22]; p.caught = a[23]; p.saves = a[24]; p.crates = a[25]; });
    const old = new Map(S.jars.map((j) => [j.id, j])), early = S.jars.filter((j) => j.q); // jars this guest drew before the host answered
    S.jars = m.j.map((a) => { const j = old.get(a[0]) || { id: a[0], o: a[1], x: a[2] / 100, y: a[3] / 100, v: 0, fly: null }; j.tx = a[2] / 100; j.ty = a[3] / 100; j.t = a[4] / 20; j.held = a[5]; j.z = a[6] / 100; if (!old.has(j.id)) j.look = early.find((e) => e.o === j.o && e.x === j.x && e.y === j.y)?.id; return j; });
    for (const e of early) if (e.q > ack && !S.jars.some((j) => j.x === e.x && j.y === e.y)) S.jars.push(e); // still waiting for its answer
    S.shots = m.s.map((a) => ({ id: a[0], x: a[1] / 100, y: a[2] / 100, d: a[3] }));
  }

  globalThis.JP = { DX, DY, HZ, DT, W, H, FUSE, HOT, TRAP, STAIN, FLOOD, FLOODT, C, F, CHARS, ITEMS, IT, RIDE, MAPS, rng, idx, inB, ring, speedOf, buildMap, create, step, move, pace, solid, aloft, free, open, jarAt, pcell, drowned, rays, outNow, ventAt, beltDir, tickFx, applyEv, snap, applySnap, setItem, hit };
})();
