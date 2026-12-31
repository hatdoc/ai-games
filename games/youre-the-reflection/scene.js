// The shop, the mirror and the light. The real side is z < 0; your side is the same coordinates in a group flipped with scale.z = -1,
// so a perfect copy really is a mirror image, writing and all.
import * as T from './vendor/three.js';
const YR = globalThis.YR, V = (x, y, z) => new T.Vector3(x, y, z), W = 0.72, H = 1.25; // half width and height of the glass
const canvas = document.getElementById('c'), low = matchMedia('(pointer: coarse)').matches;
export const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.35; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = true;
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 0.05, 14);
scene.background = new T.Color(0x07060a); scene.fog = new T.Fog(0x0b080c, 2.6, 6.5);
const real = new T.Group(), mine = new T.Group(); mine.scale.z = -1; scene.add(real, mine);
export const S = { items: {}, open: 1, work: 0, torch: 0, fog: 0, fogTo: 0, t: 0, reflect: true };

// ---------- light ----------
const lamp = new T.SpotLight(0xffc98a, 0, 5, 0.72, 0.75, 1.6); lamp.position.set(0.28, 1.95, 0); lamp.target.position.set(0, 0, 0); // it hangs in the plane of the glass, so both sides are lit alike
const moon = new T.DirectionalLight(0x9db8ff, 0); moon.position.set(-1.6, 1.5, 0); const mc = moon.shadow.camera; mc.left = mc.bottom = -1.15; mc.right = mc.top = 1.15; mc.near = 0.3; mc.far = 4;
const torch = new T.SpotLight(0xfff1d6, 0, 7, 0.2, 0.55, 1.1); torch.position.set(0, 0.62, -1.75);
for (const l of [lamp, moon, torch]) { l.castShadow = true; l.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.006; l.shadow.radius = 5; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; scene.add(l, l.target); }
lamp.shadow.camera.near = 0.6; lamp.shadow.camera.far = 3.5; torch.shadow.camera.near = 0.35; torch.shadow.camera.far = 6;
const hemi = new T.HemisphereLight(0x8fa4d8, 0x3a2417, 0.25), back = new T.PointLight(0xff9a4a, 0, 4.5, 1.6); back.position.set(1.15, 0.75, -2.35); scene.add(hemi, back);
export const dirty = () => { lamp.shadow.needsUpdate = moon.shadow.needsUpdate = true; };

// ---------- textures drawn here ----------
const draw = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const soft = (stops) => draw(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([a, c]) => r.addColorStop(a, c)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const glow = soft([[0, 'rgba(255,244,214,1)'], [0.12, 'rgba(255,206,130,.62)'], [0.4, 'rgba(255,150,60,.14)'], [1, 'rgba(255,120,30,0)']]);
const flameTex = draw(64, 128, (g) => { const r = g.createRadialGradient(32, 88, 2, 32, 74, 44); r.addColorStop(0, '#fff8dc'); r.addColorStop(0.35, '#ffd36b'); r.addColorStop(0.75, '#ff8a2a'); r.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(44, 46, 54, 66, 50, 92); g.bezierCurveTo(47, 118, 17, 118, 14, 92); g.bezierCurveTo(10, 66, 22, 46, 32, 4); g.fill(); });
const blob = soft([[0, 'rgba(0,0,0,.8)'], [0.45, 'rgba(0,0,0,.46)'], [1, 'rgba(0,0,0,0)']]);

// ---------- loading ----------
const mgr = new T.LoadingManager(), tl = new T.TextureLoader(mgr), gltf = new T.GLTFLoader(mgr).setMeshoptDecoder(T.MeshoptDecoder);
mgr.onProgress = (u, a, b) => S.onload?.(a / b);
const tex = (f, srgb, rx = 1, ry = rx) => { const t = tl.load('tex/' + f); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
const shade = (o, cast = true) => o.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; if (m.material.transparent) m.castShadow = false; } });
const fit = (o, h) => { const b = new T.Box3().setFromObject(o), c = b.getCenter(V()), s = h / (b.max.y - b.min.y), g = new T.Group(); o.position.sub(V(c.x, b.min.y, c.z)); g.add(o); g.scale.setScalar(s); const w = new T.Group(); w.add(g); return w; };
const YAW = { frame: -Math.PI / 2 };

function prop(id, src, side) {
  const I = YR.ITEMS[id], g = new T.Group(), body = fit(src.clone(true), I.h); body.rotation.y = YAW[id] || 0; g.add(body); shade(body);
  const sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.62, polygonOffset: true, polygonOffsetFactor: -2 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.0012; sh.scale.setScalar(I.rad * 3); if (side) sh.material.side = T.DoubleSide; g.add(sh);
  const o = { id, g, body, sh, x: 0, d: 0, r: 0, on: false, out: false, lift: 0, vis: 1 };
  if (I.fire) { const y = id === 'lamp' ? I.h * 0.5 : I.h + 0.017, k = id === 'lamp' ? 0.7 : 1; // the oil lamp burns inside its chimney
    o.fl = new T.Sprite(new T.SpriteMaterial({ map: flameTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); o.fl.scale.set(0.021 * k, 0.046 * k, 1); o.fl.position.y = y + 0.004; o.fl.renderOrder = 5;
    o.gl = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.7 })); o.gl.position.y = y; o.gl.renderOrder = 6;
    o.li = new T.PointLight(0xff9b45, 0, 1.3, 1.9); o.li.position.y = y + 0.05; g.add(o.fl, o.gl, o.li); o.ph = Math.random() * 9; }
  g.userData.id = id; return o;
}
export function place(o, s, snap) { Object.assign(o, { x: s.x, d: s.d, r: s.r, on: s.on, out: s.out }); if (snap) { o.g.position.set(o.x, 0, -o.d); o.g.rotation.y = o.r * Math.PI / 2; } }

const ringG = new T.RingGeometry(0.93, 1, 56); ringG.rotateX(-Math.PI / 2);
const ring = (c) => { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })); m.position.y = 0.003; return m; };
export const ringMine = ring(0xffd27a), ringReal = ring(0xffd27a); mine.add(ringMine); real.add(ringReal);

// ---------- table: real walnut, with a second render underneath for the polish ----------
const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 0 }), vcam = new T.PerspectiveCamera(), tmat = new T.Matrix4(), uR = { tRef: { value: rt.texture }, mRef: { value: tmat }, kRef: { value: 1 } };
let table;
function buildTable() {
  const m = new T.MeshStandardMaterial({ map: tex('wood.jpg', 1, 1.9, 1.7), normalMap: tex('wood_n.jpg', 0, 1.9, 1.7), roughnessMap: tex('wood_r.jpg', 0, 1.9, 1.7), roughness: 0.62, color: 0xb98c6c, envMapIntensity: 0.35 }); m.normalScale.set(0.35, 0.35);
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uR);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mRef; varying vec4 vRef;').replace('#include <project_vertex>', '#include <project_vertex>\nvRef = mRef * modelMatrix * vec4(position, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRef; uniform float kRef; varying vec4 vRef;')
      .replace('#include <opaque_fragment>', `if (kRef > 0.0) { vec2 q = vRef.xy / vRef.w + normal.xz * 0.004; vec3 a = vec3(0.0); float b = 0.0016 + roughnessFactor * 0.0052;
        for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i % 3) - 1.0, float(i / 3) - 1.0); a += min(texture2D(tRef, q + o * vec2(b, b * 1.9)).rgb, vec3(4.0)); }
        float f = 0.11 + 0.75 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0); outgoingLight += a / 9.0 * f * kRef; }\n#include <opaque_fragment>`); };
  table = new T.Mesh(new T.BoxGeometry(1.74, 0.045, 1.74), m); table.position.set(0, -0.0225, 0.0); table.receiveShadow = true; scene.add(table);
  const legM = new T.MeshStandardMaterial({ color: 0x24140c, roughness: 0.6 }); for (const x of [-0.8, 0.8]) { const l = new T.Mesh(new T.BoxGeometry(0.07, 0.8, 0.07), legM); l.position.set(x, -0.44, -0.8); scene.add(l); }
  const brass = new T.MeshStandardMaterial({ color: 0xc89a4c, metalness: 1, roughness: 0.32 }), line = new T.Mesh(new T.BoxGeometry(1.74, 0.0016, 0.006), brass); line.position.set(0, 0.0004, YR.OFF); scene.add(line); // backstage starts here
  const felt = new T.Mesh(new T.PlaneGeometry(1.72, 0.235), new T.MeshStandardMaterial({ color: 0x3b1020, roughness: 1 })); felt.rotation.x = -Math.PI / 2; felt.position.set(0, 0.0008, 0.747); felt.receiveShadow = true; scene.add(felt);
}

// ---------- mirror: gilded frame, glass with dust, fog and cracks ----------
export const glass = new T.Mesh(new T.PlaneGeometry(W * 2, H), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide,
  uniforms: { fog: { value: 0 }, t: { value: 0 }, sheen: { value: 0 }, torch: { value: V(0, 0.5, 0) }, tk: { value: 0 }, crack: { value: null }, ck: { value: 0 }, lum: { value: 1 } },
  vertexShader: 'varying vec2 u; varying vec3 w; void main() { u = uv; w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
  fragmentShader: `varying vec2 u; varying vec3 w; uniform float fog, t, sheen, tk, ck, lum; uniform vec3 torch; uniform sampler2D crack;
    float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    float fb(vec2 p) { return n(p) * 0.5 + n(p * 2.1) * 0.27 + n(p * 4.3) * 0.15 + n(p * 9.0) * 0.08; }
    void main() { float dust = smoothstep(0.52, 0.85, fb(w.xy * 7.0)) * 0.5 + step(0.9965, h(floor(w.xy * 420.0))); float g = exp(-pow(distance(w.xy, torch.xy) * 3.2, 2.0)) * tk;
      vec3 c = vec3(0.75, 0.82, 1.0) * (0.010 + dust * 0.012) * lum + vec3(1.0, 0.9, 0.7) * g * (0.05 + dust * 0.45); float a = 0.02;
      float s = exp(-pow((u.x + u.y * 0.35 - sheen * 1.7 + 0.2) * 9.0, 2.0)) * step(0.001, sheen) * (1.0 - step(0.999, sheen)); c += vec3(1.0, 0.86, 0.6) * s * 0.4;
      float e = min(min(u.x * 1.44, (1.0 - u.x) * 1.44), min(u.y, 1.0 - u.y) * 1.25); c += vec3(0.5, 0.6, 0.7) * smoothstep(0.03, 0.022, e) * smoothstep(0.008, 0.016, e) * 0.10 * lum; // bevel
      float edge = 1.0 - fog, f = smoothstep(edge - 0.28, edge + 0.05, 0.12 + 0.8 * (1.0 - distance(u, vec2(0.5, 0.33)) * 0.55) + (fb(w.xy * 4.0) - 0.5) * 0.35) * step(0.001, fog);
      vec3 fc = vec3(0.25, 0.275, 0.33) * (0.55 + 0.35 * fb(w.xy * 5.0) + 0.5 * u.y) * (0.35 + 0.65 * lum); fc *= 1.0 - 0.2 * smoothstep(0.62, 0.8, fb(vec2(w.x * 26.0, w.y * 3.0))); c = mix(c, fc, f); a = mix(a, 0.992, f);
      vec4 k = texture2D(crack, u); c += k.rgb * k.a * ck * (0.35 + lum * 0.6 + g * 2.0); a = max(a, k.a * ck * 0.65); gl_FragColor = vec4(c, a); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
glass.position.set(0, H / 2, 0); glass.renderOrder = 3;
const crackC = document.createElement('canvas'); crackC.width = 1024; crackC.height = 889; const cx = crackC.getContext('2d'), crackT = new T.CanvasTexture(crackC); glass.material.uniforms.crack.value = crackT; glass.material.uniforms.ck.value = 1;
export function crack(n) { cx.clearRect(0, 0, 1024, 889); const R = YR.rng(77 + n * 13); // n strikes, each with its own star of breaks
  for (let s = 0; s < n; s++) { const x0 = [250, 800, 520][s % 3] + R() * 60, y0 = [590, 650, 470][s % 3] + R() * 60, arms = 11, ends = [];
    for (let i = 0; i < arms; i++) { let a = i / arms * 6.283 + R() * 0.4, x = x0, y = y0; const pts = [[x, y]], L = 6 + R() * 8 | 0; for (let j = 0; j < L; j++) { a += (R() - 0.5) * 0.5; const l = 24 + R() * 34; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); } ends.push(pts);
      for (const [o, st, w] of [[1.6, 'rgba(10,12,20,.75)', 3], [0, 'rgba(235,244,255,.95)', 1.5]]) { cx.strokeStyle = st; cx.lineWidth = w; cx.beginPath(); pts.forEach(([a, b], k) => cx[k ? 'lineTo' : 'moveTo'](a + o, b + o)); cx.stroke(); } }
    for (const r of [1, 2, 4]) { cx.strokeStyle = 'rgba(225,236,255,.6)'; cx.lineWidth = 1.1; cx.beginPath(); ends.forEach((p, i) => { const q = p[Math.min(r, p.length - 1)], z = ends[(i + 1) % arms][Math.min(r, ends[(i + 1) % arms].length - 1)]; if (R() < 0.75) { cx.moveTo(...q); cx.lineTo(...z); cx.fillStyle = 'rgba(210,225,255,.07)'; } }); cx.stroke(); } }
  crackT.needsUpdate = true; }
crack(0);
function buildFrame() {
  const pr = new T.Shape(); [[0, -0.028], [0.012, -0.034], [0.022, -0.026], [0.034, -0.03], [0.05, -0.05], [0.07, -0.056], [0.088, -0.046], [0.1, -0.024], [0.112, -0.02], [0.118, 0], [0.112, 0.02], [0.1, 0.024], [0.088, 0.046], [0.07, 0.056], [0.05, 0.05], [0.034, 0.03], [0.022, 0.026], [0.012, 0.034], [0, 0.028]].forEach(([x, y], i) => pr[i ? 'lineTo' : 'moveTo'](x, y));
  const gold = new T.MeshStandardMaterial({ color: 0xc7923e, metalness: 0.95, roughness: 0.36, envMapIntensity: 1.5 }); const bump = tex('wood_n.jpg', 0, 3, 3); gold.normalMap = bump; gold.normalScale.set(0.5, 0.5);
  const bar = (len) => { const g = new T.ExtrudeGeometry(pr, { depth: len, bevelEnabled: false, steps: 40 }), p = g.attributes.position; // mitred corners
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const k = z / len; p.setZ(i, -x + k * (len + 2 * x)); } g.computeVertexNormals(); return new T.Mesh(g, gold); };
  const add = (len, f) => { const m = bar(len); f(m); m.castShadow = m.receiveShadow = true; scene.add(m); };
  add(H, (m) => { m.rotation.x = -Math.PI / 2; m.position.set(W, 0, 0); }); add(H, (m) => { m.rotation.set(-Math.PI / 2, 0, 0); m.scale.x = -1; m.position.set(-W, 0, 0); });
  add(W * 2, (m) => { const q = new T.Group(); m.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); m.position.set(-W, H, 0); m.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ'); void q; });
  const N1 = 62, N2 = 72, beads = new T.InstancedMesh(new T.SphereGeometry(0.0105, 14, 10), gold, (N1 * 2 + N2) * 2), mm = new T.Matrix4(); let b = 0; // a row of beads on both faces
  for (const z of [-0.031, 0.031]) { for (let i = 0; i < N1; i++) for (const s of [-1, 1]) beads.setMatrixAt(b++, mm.makeTranslation(s * (W + 0.026), (i + 0.5) * H / N1, z)); for (let i = 0; i < N2; i++) beads.setMatrixAt(b++, mm.makeTranslation(((i + 0.5) / N2 - 0.5) * W * 2, H + 0.026, z)); } beads.castShadow = beads.receiveShadow = true; scene.add(beads);
  const foot = new T.Mesh(new T.BoxGeometry(W * 2 + 0.1, 0.018, 0.03), gold); foot.position.y = 0.009; foot.receiveShadow = foot.castShadow = true; scene.add(foot);
  const dark = new T.MeshStandardMaterial({ color: 0x100c12, roughness: 1 }); // the back of the mirror: your side is a dark room with one window
  for (const [w, h, x, y] of [[4, 7, -W - 2.09, 0.6], [4, 7, W + 2.09, 0.6], [2 * W + 0.3, 4, 0, H + 2.09]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), dark); m.position.set(x, y, 0.01); scene.add(m); }
  scene.add(glass);
}

// ---------- the shop behind the table ----------
let man, cone, flare;
function buildRoom(M) {
  const put = (id, h, x, z, ry) => { const o = fit(M[id], h); o.position.set(x, -0.8, z); o.rotation.y = ry; shade(o); real.add(o); return o; };
  put('vintage_grandfather_clock_01', 2.15, -0.62, -2.95, 0.12); put('GothicCabinet_01', 2.1, 0.75, -3.05, -0.08); put('wooden_bookshelf_worn', 2.05, -1.95, -2.9, 0.3); put('ArmChair_01', 1.02, -1.25, -1.95, 0.75);
  const fl = new T.Mesh(new T.PlaneGeometry(9, 5), new T.MeshStandardMaterial({ map: tex('wood.jpg', 1, 5, 3), roughness: 0.55, color: 0x6b4630 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -0.8, -2.2); fl.receiveShadow = true; real.add(fl);
  const paper = draw(256, 256, (g) => { g.fillStyle = '#3d4a3f'; g.fillRect(0, 0, 256, 256); for (const [x, y] of [[64, 64], [192, 192]]) { g.strokeStyle = '#59694f'; g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(14, -30, 44, -34, 34, -56); g.bezierCurveTo(16, -52, 4, -40, 0, -14); g.stroke(); g.restore(); } g.fillStyle = '#8a7a4a'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } });
  paper.wrapS = paper.wrapT = T.RepeatWrapping; paper.repeat.set(20, 9); const wall = new T.Mesh(new T.PlaneGeometry(9, 4), new T.MeshStandardMaterial({ map: paper, roughness: 0.85 })); wall.position.set(0, 1.2, -3.5); wall.receiveShadow = true; real.add(wall);
  // the watchman: a hat and shoulders behind a very bright torch
  man = new T.Group(); const coat = new T.MeshStandardMaterial({ color: 0x14161d, roughness: 0.95 }), P = (a) => a.map(([x, y]) => new T.Vector2(x, y));
  const bodyM = new T.Mesh(new T.LatheGeometry(P([[0.23, -0.5], [0.24, 0], [0.225, 0.3], [0.19, 0.42], [0.1, 0.49], [0.062, 0.52], [0.06, 0.57]]), 28), coat); bodyM.scale.z = 0.62; const head = new T.Mesh(new T.SphereGeometry(0.098, 24, 18), new T.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 0.8 })); head.position.y = 0.66; head.scale.y = 1.22;
  const cap = new T.Mesh(new T.LatheGeometry(P([[0.0, 0.1], [0.12, 0.09], [0.135, 0.06], [0.106, 0.02], [0.106, 0]]), 28), coat); cap.position.y = 0.71; const peak = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.008, 24), coat); peak.position.set(0, 0.715, 0.06); man.add(bodyM, head, cap, peak); shade(man, false); real.add(man);
  cone = new T.Mesh(new T.ConeGeometry(1, 1, 40, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } },
    vertexShader: 'varying float z; varying vec3 n, v; void main() { z = position.z; n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float z; varying vec3 n, v; uniform float k; void main() { float e = pow(abs(dot(normalize(n), v)), 2.2); gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * e * pow(1.0 - z, 1.6) * k * 0.2, 1.0); }' })); cone.renderOrder = 4; scene.add(cone);
  flare = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); flare.renderOrder = 7; scene.add(flare);
}
// dust in the air, only visible where there is light
const N = 170, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) dp.set([(Math.random() - 0.5) * 1.4, Math.random() * 0.9, (Math.random() - 0.5) * 1.6], i * 3);
const dustG = new T.BufferGeometry(); dustG.setAttribute('position', new T.BufferAttribute(dp, 3)); const dust = new T.Points(dustG, new T.PointsMaterial({ map: glow, size: 0.007, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); dust.renderOrder = 4; scene.add(dust);

export async function load() {
  const names = [...Object.values(YR.ITEMS).map((i) => i.file), 'vintage_grandfather_clock_01', 'GothicCabinet_01', 'wooden_bookshelf_worn', 'ArmChair_01'], M = {};
  buildTable(); buildFrame();
  const hdr = new T.HDRLoader(mgr).loadAsync('tex/room.hdr').then((t) => { t.mapping = T.EquirectangularReflectionMapping; const p = new T.PMREMGenerator(gl); scene.environment = p.fromEquirectangular(t).texture; scene.environmentIntensity = 0.3; t.dispose(); p.dispose(); });
  await Promise.all([hdr, ...names.map(async (n) => { M[n] = (await gltf.loadAsync(`models/${n}.glb`)).scene; })]);
  const strap = M.Camera_01.getObjectByName('Camera_01_strap'); strap?.removeFromParent(); const fl = M.vintage_oil_lamp.getObjectByName('vintage_oil_lamp_flame'); fl?.removeFromParent();
  M.vintage_oil_lamp.traverse((m) => { if (m.isMesh && /glass/i.test(m.name + m.parent.name + m.material.name)) m.material = new T.MeshPhysicalMaterial({ color: 0xfff6e6, roughness: 0.04, transparent: true, opacity: 0.2, envMapIntensity: 3, depthWrite: false, side: T.DoubleSide }); });
  for (const id in YR.ITEMS) { const src = M[YR.ITEMS[id].file]; S.items[id] = [prop(id, src, 0), prop(id, src, 1)]; real.add(S.items[id][0].g); mine.add(S.items[id][1].g); S.items[id].forEach((o) => { o.g.visible = false; }); }
  buildRoom(M); resize();
}

// ---------- camera ----------
export const view = { p: V(0, 0.9, 1.9), l: V(0, 0.1, -0.1), sx: 0, sy: 0, mode: 'title' };
let sw, sh; export function resize() { sw = innerWidth; sh = innerHeight; const w = sw || 1, h = sh || 1, d = Math.min(devicePixelRatio || 1, low ? 1.75 : 2); gl.setPixelRatio(d * (S.scale || 1)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); rt.setSize(Math.max(2, w * d / 2 | 0), Math.max(2, h * d / 2 | 0)); }
addEventListener('resize', resize);
const CAMS = { title: (a) => a > 1 ? [V(-0.42, 0.42, 1.72), V(0.02, 0.33, -0.2), 38] : [V(-0.12, 0.62, 2.0), V(0.0, -0.16, -0.1), 46], work: (a) => a > 1 ? [V(0, 1.24, 1.56), V(0, 0.0, 0.1), 38] : [V(0, 1.7, 1.95), V(0, 0.0, 0.06), 2 * Math.atan(0.262 / a) * 57.3], watch: (a) => a > 1 ? [V(0, 0.74, 1.85), V(0, 0.2, -0.3), 40] : [V(0, 1.3, 2.15), V(0, 0.08, -0.05), 2 * Math.atan(0.25 / a) * 57.3] };
export function camTo(dt) { const [p, l, f] = CAMS[view.mode](cam.aspect), k = 1 - Math.exp(-dt * 3.2); view.p.lerp(p, k); view.l.lerp(l, k); if (Math.abs(cam.fov - f) > 0.01) { cam.fov += (f - cam.fov) * k; cam.updateProjectionMatrix(); }
  cam.position.copy(view.p); cam.position.x += view.sx * 0.045; cam.position.y += view.sy * 0.03; cam.lookAt(view.l); }

// ---------- one frame ----------
const aim = V(0, 0.08, 0.2), aimTo = V(0, 0.08, 0.2); export const manAt = { x: 0, to: 0 }; export const aimAt = (x, z) => aimTo.set(x, 0.07, z);
const ease = (a, b, k) => a + (b - a) * k, look = V(), tp = V();
export function frame(dt) {
  if (innerWidth !== sw || innerHeight !== sh) resize(); // the site's frame can start at 0x0 and grow without a resize event
  if (!sw || !sh) return;
  S.t += dt; const k = 1 - Math.exp(-dt * 7), t = S.t, fl = 0.93 + 0.07 * Math.sin(t * 11) * Math.sin(t * 7.3); let moved = false;
  for (const id in S.items) S.items[id].forEach((o, side) => { if (!o.g.visible) return; const g = o.g, y = o.lift, ry = o.r * Math.PI / 2; let da = (ry - g.rotation.y) % (2 * Math.PI); if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    if (Math.abs(g.position.x - o.x) + Math.abs(g.position.z + o.d) + Math.abs(da) + Math.abs(g.position.y - y) > 0.0004) { const q = Math.min(1, k * 2.2); g.position.set(ease(g.position.x, o.x, q), ease(g.position.y, y, q), ease(g.position.z, -o.d, q)); g.rotation.y += da * q; moved = true; } o.sh.material.opacity = 0.62 - g.position.y * 8;
    o.sh.position.y = 0.0012 - g.position.y; if (o.fl) { const lit = o.on ? 1 : 0, w = 0.88 + 0.12 * Math.sin(t * 9 + o.ph) * Math.sin(t * 5.1 + o.ph); o.fl.visible = o.gl.visible = !!lit; o.fl.scale.y = (id === 'lamp' ? 0.032 : 0.046) * w; o.gl.scale.setScalar(0.24 * w); o.li.intensity = lit * 0.16 * w; } });
  if (moved) dirty();
  lamp.intensity = 13 * S.open * fl + 5.2 * S.work; moon.intensity = 0.25 * S.open + 1.5 * S.work; hemi.intensity = 0.2 + 0.3 * S.open + 0.5 * S.work; back.intensity = 5 * S.open + 3.4 * S.work; scene.environmentIntensity = 0.08 + 0.32 * S.open + 0.3 * S.work; dust.material.opacity = 0.1 + 0.25 * S.open + S.torch * 0.4;
  manAt.x = ease(manAt.x, manAt.to, 1 - Math.exp(-dt * 2.6)); const bob = Math.sin(t * 2.1) * 0.006; man.position.set(manAt.x, 0.02 + bob, -2.05); man.visible = S.torch > 0.01; torch.position.set(manAt.x + 0.16, 0.5 + bob * 2, -1.72);
  aim.lerp(aimTo, 1 - Math.exp(-dt * 5)); torch.target.position.copy(aim); torch.target.position.x += Math.sin(t * 1.7) * 0.008; torch.intensity = S.torch * 16; if (S.torch > 0.01) torch.shadow.needsUpdate = true;
  cone.visible = flare.visible = S.torch > 0.01; cone.position.copy(torch.position); cone.lookAt(torch.target.position); const len = 2.6; cone.scale.set(len * 0.2, len * 0.2, len); cone.material.uniforms.k.value = S.torch; flare.position.copy(torch.position); flare.scale.setScalar(0.85 * S.torch + 0.001);
  const u = glass.material.uniforms; S.fog = ease(S.fog, S.fogTo, 1 - Math.exp(-dt * 2.4)); u.fog.value = S.fog < 0.004 ? 0 : S.fog * 1.25; u.t.value = t; u.tk.value = S.torch; u.lum.value = 0.25 + S.open * 0.7 + S.work * 0.5; if (S.sheen > 0) { S.sheen += dt * 1.1; if (S.sheen >= 1) S.sheen = 0; } u.sheen.value = S.sheen || 0;
  look.copy(aim).sub(torch.position); tp.copy(torch.position).addScaledVector(look, -torch.position.z / look.z); u.torch.value.copy(tp);
  for (let i = 0; i < N; i++) { dp[i * 3] += Math.sin(t * 0.3 + i) * dt * 0.012; dp[i * 3 + 1] -= dt * 0.008; if (dp[i * 3 + 1] < 0) dp[i * 3 + 1] = 0.9; } dustG.attributes.position.needsUpdate = true;
  camTo(dt); render();
}
const cp = V(), cl = V(), clip = [new T.Plane(V(0, 1, 0), -0.0005)], bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
function render() {
  uR.kRef.value = S.reflect ? 1 : 0;
  if (S.reflect && table) { cam.updateMatrixWorld(); cp.copy(cam.position); cam.getWorldDirection(cl).add(cp); vcam.position.set(cp.x, -cp.y, cp.z); vcam.up.set(0, -1, 0); vcam.lookAt(cl.x, -cl.y, cl.z); vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.updateMatrixWorld();
    tmat.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse); // looking up from under the table
    const hide = [table, glass, cone, dust]; const was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); gl.clippingPlanes = clip; gl.setRenderTarget(rt); gl.render(scene, vcam); gl.setRenderTarget(null); gl.clippingPlanes = []; hide.forEach((o, i) => { o.visible = was[i]; }); }
  gl.render(scene, cam);
}

// ---------- pointing at your things ----------
const rc = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(V(0, 1, 0), 0), hit = V(); rc.params.Points.threshold = 0;
const ray = (x, y) => { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); rc.setFromCamera(ndc, cam); };
export const onTable = (x, y) => { ray(x, y); return rc.ray.intersectPlane(ground, hit) ? { x: hit.x, d: hit.z } : null; };
export function under(x, y) { ray(x, y); const list = Object.values(S.items).map((p) => p[1]).filter((o) => o.g.visible), h = rc.intersectObjects(list.map((o) => o.body), true)[0];
  if (h) { let o = h.object; while (o && !o.userData.id) o = o.parent; if (o) return o.userData.id; }
  let best = null, bd = 30; for (const o of list) { const p = screenOf(o.id, 1, 0.4), e = Math.hypot(p.x - x, p.y - y); if (e < bd) { bd = e; best = o.id; } } return best; }
export const screenOf = (id, side, up = 1) => { const o = S.items[id][side], p = V(o.g.position.x, YR.ITEMS[id].h * up, o.g.position.z * (side ? -1 : 1)).project(cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; };
