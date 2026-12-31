// Dojo Duel: the 3D view. Builds the dojo, loads the fighters and draws whatever the fight engine (fight.js) says.
// 100 engine pixels = 1 metre; the fight runs along x at z = 0 and the camera looks in from +z.
import * as T from './vendor/three.js';
import { Body } from './body.js';
const V = T.Vector3, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a);
const HEIGHT = { kenji: 1.77, vex: 1.82, tank: 1.97, lin: 1.7, rosa: 1.72, bruno: 1.9, mei: 1.66, ace: 1.86, sunee: 1.68, oh: 1.74, marko: 1.85, freya: 1.83, koda: 1.84 };
const MOODS = [ // light through the paper, lamp, sky fill, haze
  { paper: '#ffb765', glow: .34, key: '#ffe2bd', kp: 3.5, sky: '#8fa6d8', ground: '#5a3a24', amb: .34, haze: '#1a1210', rim: '#ffb066' },
  { paper: '#6f9cff', glow: .26, key: '#ffd8b0', kp: 3.2, sky: '#7f9fe8', ground: '#2c2a3a', amb: .4, haze: '#0c101c', rim: '#7fb0ff' },
  { paper: '#ff8f5a', glow: .34, key: '#ffeacf', kp: 3.4, sky: '#b59ad0', ground: '#5a3426', amb: .34, haze: '#1d1214', rim: '#ffbf9a' },
];
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const blob = (stops) => canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([a, c]) => r.addColorStop(a, c)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

const NOISE = `float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const BUMP = { cloth: 'ns(vP*vec3(17.,8.,17.)+ns(vP*9.)*2.)*.011+ns(vP*vec3(46.,20.,46.))*.0025', satin: 'ns(vP*vec3(22.,9.,22.)+ns(vP*9.)*2.)*.009', leather: 'ns(vP*vec3(30.,18.,30.))*.0018+ns(vP*170.)*.0004', wrap: 'smoothstep(.0,.35,abs(fract(vP.y*46.+vP.x*30.)-.5))*.003', skin: 'ns(vP*220.)*.0002' };
function dress(m, role, U) { // material by role, plus the white flash and the glow every surface shares
  const bump = BUMP[role]; m.customProgramCacheKey = () => 'dd' + role;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = 'varying vec3 vP; uniform float uFlash; uniform vec3 uGlow;\n' + NOISE + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (bump ? `{ float h=${bump}; vec2 dH=vec2(dFdx(h),dFdy(h)); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); normal=normalize(abs(dt)*normal-sign(dt)*(dH.x*r1+dH.y*r2)); }` : ''))
      .replace('#include <opaque_fragment>', `float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.5);
        ${role === 'skin' ? 'outgoingLight += diffuseColor.rgb * vec3(.32,.09,.05) * fr;' : role === 'cloth' ? 'outgoingLight += diffuseColor.rgb * .16 * fr;' : role === 'fur' ? 'outgoingLight *= .5;' : ''}
        #include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.9), uFlash) + uGlow * (.12 + fr);`);
  };
}
// clothes lie millimetres apart: bias each layer towards the camera so the one underneath never shows through
const layer = (n) => /tail|knot/.test(n) ? 4 : /belt|waistband|lapel|band/.test(n) ? 3 : /gitop|vest|tunic|tanktop|croptop|leathertop|bracer|boots|mask|hood/.test(n) ? 2 : /cloth|satin|wrap|leather/.test(n) ? 1 : 0;
function furShells(mesh, U, len, n) { // short fur: the same skin drawn a few times, each layer further out and thinner
  const out = [];
  for (let i = 1; i <= n; i++) {
    const m = mesh.material.clone(), k = i / n; m.transparent = false; m.customProgramCacheKey = () => 'ddshell';
    const u = { ...U, uK: { value: k }, uL: { value: len } };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = 'varying vec3 vP; uniform float uK, uL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; transformed += normalize(objectNormal + vec3(0., -.7, -.25) * uK) * uL * uK;');
      s.fragmentShader = 'varying vec3 vP; uniform float uK, uFlash; uniform vec3 uGlow;\n' + NOISE + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (ns(vP * vec3(330., 210., 330.)) < .3 + uK * .5) discard; diffuseColor.rgb *= (.42 + .75 * uK) * (.8 + .4 * ns(vP * vec3(40., 22., 40.)));').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.9), uFlash) + uGlow * .2;'); };
    const s = new T.SkinnedMesh(mesh.geometry, m); s.bind(mesh.skeleton, mesh.bindMatrix); s.frustumCulled = false; s.receiveShadow = true; out.push(s);
  }
  mesh.parent.add(...out);
}

export class Stage {
  constructor(cv, { still = false } = {}) {
    this.cv = cv; this.touch = matchMedia('(pointer: coarse)').matches;
    this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: still, powerPreference: 'high-performance', preserveDrawingBuffer: still });
    this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(27, 1, .5, 60); this.look = { x: 0, y: 1, d: 8 };
    this.loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder); this.files = {}; this.bodies = [null, null]; this.want = 0;
    this.trauma = 0; this.time = 0; this.pr = Math.min(this.touch ? 1.75 : 2, devicePixelRatio || 1); this.slow = 0; this.good = 0; this.dim = 0;
    this.lights(); if (!still) this.dojo(); this.effects(); this.mood(0); this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  lights() {
    const k = this.key = new T.DirectionalLight('#fff', 3), s = k.shadow; k.castShadow = true; s.mapSize.set(...(this.touch ? [1024, 1024] : [2048, 2048])); s.bias = -.0006; s.normalBias = .035; s.radius = 3.5;
    Object.assign(s.camera, { left: -5.2, right: 5.2, top: 3.6, bottom: -3.6, near: 1, far: 18 });
    this.fill = new T.HemisphereLight('#fff', '#000', .6); this.rim = new T.DirectionalLight('#fff', 1.6); this.pop = new T.PointLight('#ffd9a0', 0, 7, 1.6); this.pop.position.set(0, 1.2, 1);
    this.scene.add(k, k.target, this.fill, this.rim, this.rim.target, this.pop);
    // reflections: a small room of soft panels
    const room = new T.Scene(), panel = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color: '#16110f', side: T.BackSide })));
    for (let i = -2; i <= 2; i++) panel('#ffd9a8', 2.2, i * 4, 1.5, -9, 3, 4); panel('#fff1dc', 6, 4, 6, 7, 5, 3); panel('#9db8ff', 1.6, -8, 3, 5, 5, 5); panel('#5a3a22', .7, 0, -6, 0, 24, 24);
    const g = new T.PMREMGenerator(this.r); this.scene.environment = g.fromScene(room, .04).texture; this.scene.environmentIntensity = .5;
  }
  mood(i) {
    const m = this.m = MOODS[i % MOODS.length]; this.key.color.set(m.key); this.fill.color.set(m.sky); this.fill.groundColor.set(m.ground); this.rim.color.set(m.rim);
    if (this.paper) { this.paper.emissive.set(m.paper); this.lamp.color.set(m.paper).multiplyScalar(2.2); this.scene.background = new T.Color(m.haze); this.scene.fog = new T.Fog(m.haze, 9, 26); }
  }

  dojo() {
    const s = this.scene, tx = new T.TextureLoader(), wood = (rx, ry, o = {}, rot = 0) => { const t = (n, c) => { const x = tx.load(new URL(`tex/${n}.jpg`, import.meta.url).href); x.wrapS = x.wrapT = T.RepeatWrapping; x.repeat.set(rx, ry); x.rotation = rot; x.anisotropy = 8; if (c) x.colorSpace = T.SRGBColorSpace; return x; }; return new T.MeshStandardMaterial({ map: t('wood', 1), normalMap: t('wood_n'), roughnessMap: t('wood_r'), ...o }); };
    const box = (w, h, d, x, y, z, m, cast = false) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; b.castShadow = cast; s.add(b); return b; };
    // floor: polished boards with dark joints
    const fm = wood(7, 4, { color: '#d8a878', roughness: .5, envMapIntensity: .7 });
    fm.onBeforeCompile = (q) => { q.vertexShader = 'varying vec3 wP;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nwP = (modelMatrix * vec4(transformed, 1.)).xyz;'); q.fragmentShader = 'varying vec3 wP;\n' + NOISE + q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float row = floor(wP.z / .22), off = fract(sin(row * 12.9) * 43758.5) * 2.4, bx = (wP.x + off) / 2.4, id = floor(bx); float e = min(fract(wP.z / .22), 1. - fract(wP.z / .22)) * .22, e2 = min(fract(bx), 1. - fract(bx)) * 2.4;
        float w = fwidth(wP.z) + .0015; diffuseColor.rgb *= (.78 + .4 * fract(sin(row * 78.2 + id * 37.7) * 9631.1)) * mix(.32, 1., smoothstep(0., .004 + w, e)) * mix(.4, 1., smoothstep(0., .006 + w, e2)); }`); };
    const floor = new T.Mesh(new T.PlaneGeometry(26, 14), fm); floor.rotation.x = -Math.PI / 2; floor.position.z = 1; floor.receiveShadow = true; s.add(floor);
    const dark = wood(.5, 2, { color: '#8a5a3a', roughness: .8 }), beam = wood(5, .4, { color: '#7a4c30', roughness: .85 }), Z = -3;
    // paper screens: thin wooden lattice over lit paper
    const paper = canvas(1024, 1024, (g, w, h) => {
      g.fillStyle = '#b3a68c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '120,100,70' : '255,255,245'},${rnd(.03, .1)})`; g.beginPath(); const x = rnd(0, w), y = rnd(0, h), a = rnd(0, 7); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); }
      const bar = (x, y, a, b) => { g.fillStyle = '#1c0f08'; g.fillRect(x, y, a, b); g.fillStyle = '#4a2c1a'; g.fillRect(x + 1, y + 1, a - 4, b - 4); };
      for (let i = 0; i <= 8; i++) bar(i * w / 8 - 5, 0, i % 4 ? 9 : 26, h); for (let i = 0; i <= 7; i++) bar(0, i * h / 7 - 5, w, i % 7 ? 9 : 26);
      const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(38,20,10,.62)'); sh.addColorStop(.3, 'rgba(40,22,10,.18)'); sh.addColorStop(.62, 'rgba(40,22,10,.05)'); sh.addColorStop(1, 'rgba(30,16,8,.5)'); g.fillStyle = sh; g.fillRect(0, 0, w, h); });
    paper.wrapS = T.RepeatWrapping; paper.repeat.set(9, 1);
    this.paper = new T.MeshStandardMaterial({ map: paper, emissiveMap: paper, emissive: '#fff', roughness: .95, envMapIntensity: .3 });
    const wall = new T.Mesh(new T.PlaneGeometry(24, 2.15), this.paper); wall.position.set(0, 1.72, Z); wall.receiveShadow = true; s.add(wall);
    box(24, .62, .1, 0, .31, Z, wood(12, .4, { color: '#94603c', roughness: .75 })); box(24, .08, .2, 0, .65, Z + .04, beam); box(24, .16, .22, 0, 2.86, Z + .04, beam); box(24, 14, .1, 0, 9.9, Z - .02, new T.MeshStandardMaterial({ color: '#6d5a49', roughness: 1 })); for (const y of [4.4, 7.4, 10.4]) box(24, .26, .3, 0, y, Z + .1, beam); // the hall is tall: upright phones see far up
    for (let x = -10.5; x <= 10.6; x += 3.5) { box(.24, 14, .24, x, 7, Z + .1, dark); box(.4, .1, .4, x, .05, Z + .1, dark); }
    for (const x of [-9.3, 9.3]) box(.2, 5, 12, x, 2.5, 2, dark);
    for (let x = -8; x <= 8; x += 4) box(.22, .26, 7, x, 4.7, 0, dark);
    // hanging scrolls with a brushed circle and mountains
    const scroll = (seed) => canvas(256, 700, (g, w, h) => { g.fillStyle = '#2b2f3e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ece2cb'; g.fillRect(20, 70, w - 40, h - 150); g.lineCap = 'round';
      if (seed) for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(20,16,14,${rnd(.15, .5)})`; g.lineWidth = rnd(1, 5); g.beginPath(); g.arc(w / 2 + rnd(-3, 3), 280 + rnd(-3, 3), 66 + rnd(-10, 10), .4 + rnd(0, .3), 6.1 + rnd(-.5, .2)); g.stroke(); }
      else for (let k = 0; k < 3; k++) for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,34,44,${.05 + k * .05})`; g.lineWidth = 7; g.beginPath(); for (let x = 24; x < w - 22; x += 8) g.lineTo(x, 300 + k * 80 + i * 3 - Math.max(0, 1 - Math.abs(x - 70 - k * 45) / (60 + k * 12)) * (110 - k * 14) + Math.sin(x * .2 + k) * 4); g.stroke(); }
      g.fillStyle = '#a3271c'; g.fillRect(w - 72, h - 130, 30, 30); });
    for (const [x, i] of [[-3.5, 1], [3.5, 0]]) { const m = new T.Mesh(new T.PlaneGeometry(.62, 1.65), new T.MeshStandardMaterial({ map: scroll(i), roughness: .95 })); m.position.set(x, 1.95, Z + .24); m.castShadow = m.receiveShadow = true; s.add(m); const r = new T.Mesh(new T.CylinderGeometry(.025, .025, .74, 10), dark); r.rotation.z = Math.PI / 2; for (const y of [1.12, 2.78]) { const q = r.clone(); q.position.set(x, y, Z + .25); s.add(q); } }
    // staff rack
    for (const y of [.95, 1.5]) box(1.5, .07, .12, 7.1, y, Z + .2, dark); for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.CylinderGeometry(.018, .018, 1.9, 8), wood(1, 3, { color: i % 2 ? '#c89a66' : '#7a4a2c', roughness: .5 })); c.position.set(6.55 + i * .27, 1.0, Z + .3); c.rotation.x = -.05; c.castShadow = true; s.add(c); }
    // paper lanterns
    this.lamp = new T.MeshBasicMaterial({ color: '#ffd9a0' }); const halo = this.halo = new T.MeshBasicMaterial({ map: blob([[0, 'rgba(255,205,140,.55)'], [.35, 'rgba(255,170,90,.16)'], [1, 'rgba(255,150,70,0)']]), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    for (const x of [-7, -1.75, 1.75, 7]) { const l = new T.Mesh(new T.SphereGeometry(.19, 20, 14), this.lamp); l.scale.y = 1.35; l.position.set(x, 3.05, Z + 1); s.add(l); for (const y of [.26, -.26]) { const c = new T.Mesh(new T.CylinderGeometry(.09, .09, .05, 14), dark); c.position.set(x, 3.05 + y, Z + 1); s.add(c); } box(.012, 1.4, .012, x, 4, Z + 1, dark); const h = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), halo); h.position.set(x, 3.05, Z + 1.25); s.add(h); }
  }

  effects() {
    const s = this.scene, inst = (n, map) => { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), n); m.frustumCulled = false; m.count = 0; m.renderOrder = 5; m.setColorAt(0, new T.Color()); s.add(m); return m; };
    this.streaks = inst(260, canvas(64, 16, (g) => { const r = g.createLinearGradient(0, 0, 64, 0); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.85, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.ellipse(32, 8, 32, 5, 0, 0, 7); g.fill(); }));
    this.puffs = inst(140, blob([[0, 'rgba(255,255,255,.9)'], [.4, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]));
    this.rings = inst(12, canvas(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 60, 128, 128, 126); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.75, 'rgba(255,255,255,.5)'); r.addColorStop(.9, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }));
    this.p = []; const sh = new T.MeshBasicMaterial({ map: blob([[0, 'rgba(0,0,0,.62)'], [.45, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, fog: false, toneMapped: false });
    this.blobs = Array.from({ length: 6 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), sh.clone()); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 1; m.visible = false; s.add(m); return m; });
  }
  add(k, x, y, z, vx, vy, vz, life, size, col, o) { if (this.p.length < 400) this.p.push({ k, x, y, z, vx, vy, vz, life, t: 0, size, col: new T.Color(col), ...o }); }

  // ---- things that happen ----
  hit(e) { // e: x, y in engine pixels, who was hit, heavy, ko, dir, down
    const x = (e.x - 700) / 100, y = clamp(e.y / 100, .12, 2.6), z = .24, n = e.ko ? 54 : e.heavy ? 34 : 15, b = this.bodies[e.who], dir = e.dir || 1;
    for (let i = 0; i < n; i++) { const a = rnd(-1.25, 1.25) + (Math.random() < .22 ? Math.PI : 0), v = rnd(2.5, e.heavy ? 9.5 : 6.5); this.add('s', x, y, z, Math.cos(a) * v * dir, Math.sin(a) * v + 1.2, rnd(-1.5, 2.5), rnd(.22, e.heavy ? .75 : .45), rnd(.012, .026), ['#fff3d0', '#ffc65a', '#ff8a2a'][i % 3], { g: 13, b: 1 }); }
    for (let i = 0; i < (e.heavy ? 14 : 6); i++) this.add('s', x, y + .05, z, dir * rnd(.6, 3.4), rnd(.6, 3.6), rnd(-1, 1.6), rnd(.35, .7), .011, '#9fb6cc', { g: 9, len: .35 }); // sweat
    this.add('f', x, y, z + .1, 0, 0, 0, e.heavy ? .16 : .1, e.heavy ? 1.25 : .7, '#ffb861'); this.add('f', x, y, z + .12, 0, 0, 0, .07, e.heavy ? .42 : .26, '#ffffff');
    if (e.heavy) this.add('r', x, y, z + .08, 0, 0, 0, .3, e.ko ? 3.4 : 2, '#ffd9a0');
    if (e.heavy) for (let i = 0; i < 7; i++) this.add('d', x + rnd(-.3, .3), .06, rnd(-.3, .4), dir * rnd(.2, 1.4), rnd(.1, .6), 0, rnd(.5, .9), rnd(.35, .7), '#2c231b');
    this.pop.position.set(x, y, 1); this.flashP = e.ko ? 46 : e.heavy ? 30 : 13; this.trauma = Math.min(1, this.trauma + (e.ko ? .95 : e.heavy ? .55 : .12));
    if (b) { b.struck(e); b.hold = e.ko ? .3 : e.heavy ? .17 : .1; b.white = .09 + (e.heavy ? .03 : 0); }
  }
  guard(e, d) { const x = (d.x + d.face * 32 - 700) / 100; for (let i = 0; i < 9; i++) { const a = rnd(-1.4, 1.4); this.add('s', x, 1.2, .25, d.face * Math.cos(a) * rnd(1, 4), Math.sin(a) * 4, rnd(0, 1.5), rnd(.15, .3), .014, '#9fd0ff', { g: 6 }); } this.add('r', x, 1.2, .3, 0, 0, 0, .2, .95, '#6aa8e8'); this.pop.position.set(x, 1.2, 1); this.flashP = Math.max(this.flashP || 0, 6); this.bodies[e.who]?.guardHit(); }
  dust(x, n = 12, y = .06, col = '#3a2e23', sp = 1.6) { x = (x - 700) / 100; for (let i = 0; i < n; i++) this.add('d', x + rnd(-.35, .35), y + rnd(0, .1), rnd(-.4, .4), rnd(-sp, sp), rnd(.1, .7), rnd(-.3, .5), rnd(.5, 1.1), rnd(.35, .85), col); }
  shake(t) { this.trauma = Math.min(1, this.trauma + t); }

  // ---- fighters ----
  file(id) { return this.files[id] ||= fetch(new URL(`fighters/${id}.glb`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(id + ' ' + r.status); return r.arrayBuffer(); }).catch((e) => { delete this.files[id]; throw e; }); }
  async make(id, twin) {
    const buf = await this.file(id), gltf = await this.loader.parseAsync(buf.slice(0), ''), U = { uFlash: { value: 0 }, uGlow: { value: new T.Color(0, 0, 0) } }, furs = [];
    gltf.scene.traverse((o) => { if (!o.isMesh) return; const m = o.material, role = m.name.split('_')[0]; o.castShadow = !/lashes|brows|eyes/.test(role); o.receiveShadow = true; const ly = layer(m.name); if (ly) { m.polygonOffset = true; m.polygonOffsetFactor = -ly * .5; m.polygonOffsetUnits = -900 * ly; }
      if (role === 'hair') { m.transparent = false; m.alphaTest = .42; o.receiveShadow = false; m.side = T.DoubleSide; m.depthWrite = true; m.roughness = Math.max(.55, m.roughness); m.envMapIntensity = .35; }
      else if (role === 'brows' || role === 'lashes') { m.transparent = true; m.depthWrite = false; o.castShadow = false; }
      else if (role === 'eyes') { m.roughness = .12; m.envMapIntensity = 1.6; }
      else if (role === 'skin') { m.roughness = .56; m.envMapIntensity = .75; }
      if (twin && /cloth|satin|leather|wrap/.test(role)) { const h = {}; m.color.getHSL(h); m.color.setHSL((h.h + .5) % 1, h.s, h.l > .5 ? h.l * .22 : Math.min(.5, h.l * 1.5 + .06)); } // the mirror match wears other colours
      if (role === 'fur') furs.push(o); dress(m, BUMP[role] || role === 'fur' ? role : 'plain', U); });
    for (const o of furs) furShells(o, U, /head/.test(o.material.name) ? .02 : /tail/.test(o.material.name) ? .03 : .013, this.touch ? 5 : 9);
    const b = new Body(gltf, id, HEIGHT[id], FD.CHARS[id].big); b.U = U; b.gltf = gltf; return b;
  }
  drop(b) { this.scene.remove(b.group); b.group.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose(); o.skeleton?.dispose(); }); }
  async cast(a, b) { // both fighters of the next match
    const turn = ++this.want; this.ready = false; const two = await Promise.all([this.make(a, false), this.make(b, a === b)]);
    if (turn !== this.want) return two.forEach((x) => this.drop(x));
    this.bodies.forEach((x) => x && this.drop(x)); this.bodies = two; two.forEach((x) => this.scene.add(x.group)); this.p = []; this.prev = null; this.look.snap = true; this.mood([...(a + b)].reduce((n, c) => n + c.charCodeAt(0), 0)); this.r.compile(this.scene, this.cam); this.ready = true;
  }

  // ---- one picture ---- s: fight state, prev: positions one step ago, alpha: how far between them, dt: fight time, real: clock time
  frame(s, prev, alpha, dt, real, o = {}) {
    this.time += dt; const [A, B] = s.p, X = s.p.map((f, i) => ((prev ? prev[i].x + (f.x - prev[i].x) * alpha : f.x) - 700) / 100), Y = s.p.map((f, i) => (prev ? prev[i].y + (f.y - prev[i].y) * alpha : f.y) / 100);
    s.p.forEach((f, i) => { const b = this.bodies[i], q = this.bodies[1 - i]; if (!b) return; const g = s.p[1 - i];
      b.update(f, s, i, { dt, real, alpha: alpha - 1, x: X[i], y: Y[i], dist: Math.abs(X[1 - i] - X[i]), oy: Y[1 - i], oheight: q.height, low: g.state === 'crouch' || g.state === 'cblock', freeze: s.freeze > 0, sliding: f.state === 'hstun' || f.state === 'bstun' || f.state === 'attack' });
      b.white = Math.max(0, (b.white || 0) - real); b.U.uFlash.value = b.white > 0 ? .92 : 0;
      const gl = o.super === i ? 1 : f.meter >= 100 ? .1 + .06 * Math.sin(this.time * 7) : 0; b.U.uGlow.value.setRGB(1.1 * gl, .62 * gl, .14 * gl); if (f.inv > 0 && f.state === 'getup' && f.hp > 0) b.U.uGlow.value.addScalar(.35 + .25 * Math.sin(performance.now() / 45)); // can't be hit yet
      for (let k = 0; k < 3; k++) { const m = this.blobs[i * 3 + k]; b.at(['pelvis', 'foot_l', 'foot_r'][k], P); const h = clamp(1 - P.y / (k ? .7 : 1.9)); m.visible = true; m.position.x = P.x; m.position.z = P.z; m.scale.set(k ? .46 : 1.25, k ? .4 : .8, 1); m.material.opacity = h * (k ? .85 : .75); } });
    for (const w of s.waves || []) if (dt > 0) { this.add('d', (w.x - 700) / 100, .1, .1, w.dir * 2, rnd(.8, 2), 0, .4, .6, '#7a5a2a'); this.add('s', (w.x - 700) / 100, .05, .2, w.dir * 3, rnd(2, 5), 0, .3, .02, '#ffc65a', { g: 9 }); }
    this.camera(s, X, Y, real, o); this.particles(real * (dt > 0 ? clamp(dt / Math.max(real, 1e-4), .25, 1) : .16));
    // light: dims for a special move, flares on a hit
    this.dim += ((o.super != null ? 1 : s.phase === 'ko' && o.slow ? .5 : 0) - this.dim) * Math.min(1, real * 12); const k = 1 - this.dim * .72, m = this.m, c = this.look.x;
    this.key.intensity = m.kp * (1 - this.dim * .45); this.key.position.set(c + 2.9, 3.7, 6.6); this.key.target.position.set(c, .9, -.7); this.rim.position.set(c - 3.5, 3.2, -2.6); this.rim.target.position.set(c, 1, 0); this.rim.intensity = 1.3; this.fill.intensity = m.amb * k; this.scene.environmentIntensity = .4 * k;
    if (this.paper) { this.paper.emissiveIntensity = m.glow * k; this.halo.opacity = k; }
    this.flashP = (this.flashP || 0) * Math.exp(-real * 15); this.pop.intensity = this.flashP;
    this.r.render(this.scene, this.cam); this.pace(real);
  }
  camera(s, X, Y, real, o) {
    const L = this.look, a = this.cam.aspect, span = Math.abs(X[0] - X[1]), tan = Math.tan(this.cam.fov * Math.PI / 360), top = Math.max(Y[0], Y[1]), end = s.phase === 'ko' || s.phase === 'over';
    let tx = (X[0] + X[1]) / 2, w = a < 1 ? clamp(span + 1.15, 2.5, 8) : clamp(span + 2.5, 3.9, 11), h = Math.max(2.75 + top * .8, w / a), ty = .98 + top * .42;
    if (end && s.winner !== -1) { h *= .86; } if (o.super != null) { h *= .9; tx += (X[o.super] - tx) * .4; }
    const d = h / 2 / tan, hw = d * tan * a; tx = clamp(tx, -Math.max(0, 8.6 - hw), Math.max(0, 8.6 - hw)); ty = Math.max(ty, h * (a < 1 ? .2 : .37)); // more floor under the fighters on tall screens, where the buttons are
    const e = L.snap ? 1 : 1 - Math.exp(-real * (end ? 3.2 : 6.5)); L.snap = false; L.x += (tx - L.x) * e; L.y += (ty - L.y) * e; L.d += (d - L.d) * e;
    this.trauma = Math.max(0, this.trauma - real * 1.9); const q = this.trauma ** 2, n = performance.now() / 1000, j = (k) => (Math.sin(n * 61 + k * 9) + Math.sin(n * 97 + k * 31)) / 2;
    if (this.scene.fog) { this.scene.fog.near = L.d + 1.5; this.scene.fog.far = L.d + 20; }
    this.cam.position.set(L.x + j(1) * q * .16, L.y + .22 + j(2) * q * .14, L.d); this.cam.lookAt(L.x + j(3) * q * .06, L.y, 0); this.cam.rotation.z += j(4) * q * .022;
  }
  particles(dt) {
    let ns = 0, np = 0, nr = 0; const put = (m, i, p, sx, sy, a, k) => { Mx.compose(P.set(p.x, p.y, p.z), Qz.setFromAxisAngle(ZZ, a), Sc.set(sx, sy, 1)); m.setMatrixAt(i, Mx); m.setColorAt(i, Cc.copy(p.col).multiplyScalar(k)); };
    this.p = this.p.filter((p) => (p.t += dt) < p.life);
    for (const p of this.p) { const u = p.t / p.life;
      if (p.k !== 'f' && p.k !== 'r') { p.vy -= (p.g || (p.k === 'd' ? -.2 : 0)) * dt; const dr = Math.exp(-dt * (p.k === 'd' ? 2.6 : 1.1)); p.vx *= dr; p.vz *= dr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .015 && p.vy < 0) { p.y = .015; p.vy *= p.b ? -.42 : 0; p.vx *= .7; } }
      if (p.k === 's' && ns < 260) { const v = Math.hypot(p.vx, p.vy); put(this.streaks, ns++, p, Math.max(.03, v * .034 * (p.len || 1)), p.size * (1.3 - u), Math.atan2(p.vy, p.vx), 2.4 * (1 - u) ** .7); }
      else if (p.k === 'd' && np < 140) put(this.puffs, np++, p, p.size * (.6 + u), p.size * (.5 + u * .8), 0, (1 - u) * Math.min(1, u * 8) * .5);
      else if (p.k === 'f' && np < 140) put(this.puffs, np++, p, p.size * (.7 + u * .5), p.size * (.7 + u * .5), 0, 1.15 * (1 - u));
      else if (p.k === 'r' && nr < 12) { const q = p.size * (1 - (1 - u) ** 3); put(this.rings, nr++, p, q, q, 0, (1 - u) ** 2 * .9); } }
    for (const [m, n] of [[this.streaks, ns], [this.puffs, np], [this.rings, nr]]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  pace(real) { // keep it smooth: fewer pixels when the device can't keep up
    if (real > .1) return; this.avg = (this.avg || 1 / 60) * .96 + real * .04; this.slow = this.avg > 1 / 50 ? this.slow + real : 0;
    if (this.slow > 1 && this.pr > .7) { this.pr = Math.max(.7, this.pr * .82); this.slow = 0; this.avg = 1 / 60; if (this.pr < 1 && this.key.shadow.mapSize.x > 1024) { this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.map?.dispose(); this.key.shadow.map = null; } this.resize(); }
  }
}
const P = new V(), Mx = new T.Matrix4(), Qz = new T.Quaternion(), ZZ = new V(0, 0, 1), Sc = new V(), Cc = new T.Color();
