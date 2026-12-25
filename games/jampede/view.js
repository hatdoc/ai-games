// Jampede graphics: three.js r128, every model is built here from simple shapes with colours baked into the vertices.
(() => {
  const J = globalThis.JP, { W, H, C, F, IT, idx, DX, DY } = J, { THEME, FLAV } = globalThis.JI, T3 = THREE;
  const col = (h) => new T3.Color(h).convertSRGBToLinear(), M4 = T3.Matrix4, V3 = T3.Vector3;
  const flavour = (S, i) => { const p = S.P[i]; return p ? (S.teams ? p.team : i % 8) : 0; };

  // ---- shape kit
  const mat4 = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new M4().compose(new V3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  function rbox(w, h, d, r) {
    const g = new T3.BoxGeometry(w, h, d, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, e = [w / 2, h / 2, d / 2], v = [0, 0, 0];
    for (let i = 0; i < P.count; i++) { const n = [0, 0, 0]; let l = 0; for (let k = 0; k < 3; k++) { const a = P.getComponent ? P.getComponent(i, k) : P.array[i * 3 + k], s = Math.sign(a), edge = Math.abs(a) > e[k] * 0.9; const inn = s * (e[k] - r); v[k] = inn; n[k] = edge ? s : 0; l += n[k] * n[k]; } l = Math.sqrt(l) || 1; P.setXYZ(i, v[0] + n[0] / l * r, v[1] + n[1] / l * r, v[2] + n[2] / l * r); N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); }
    return g;
  }
  const ball = new T3.SphereGeometry(1, 16, 12), lowball = new T3.SphereGeometry(1, 10, 8), cone = new T3.ConeGeometry(1, 1, 8), cyl = new T3.CylinderGeometry(1, 1, 1, 18);
  const tor = (r, t, a = Math.PI * 2, s = 18) => new T3.TorusGeometry(r, t, 7, s, a);
  function merge(parts) { // [geometry, colour, matrix]
    const pos = [], nor = [], cs = [], v = new V3(), nm = new T3.Matrix3();
    for (const [g0, c, m] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, k = c.isColor ? c : col(c), flip = m.determinant() < 0; nm.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) { const q = flip ? i - i % 3 + [0, 2, 1][i % 3] : i; v.fromBufferAttribute(P, q).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, q).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); cs.push(k.r, k.g, k.b); } }
    const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T3.Float32BufferAttribute(cs, 3)); return o;
  }
  const B = (c, x, y, z, a, b = a, d = a, rx = 0, ry = 0, rz = 0) => [ball, c, mat4(x, y, z, a, b, d, rx, ry, rz)];
  const K = (c, x, y, z, r, h, rx = 0, ry = 0, rz = 0) => [cone, c, mat4(x, y, z, r, h, r, rx, ry, rz)];
  const Y = (c, x, y, z, r, h, rx = 0, ry = 0, rz = 0) => [cyl, c, mat4(x, y, z, r, h, r, rx, ry, rz)];
  const G = (g, c, x = 0, y = 0, z = 0, s = 1, rx = 0, ry = 0, rz = 0) => [g, c, mat4(x, y, z, s, s, s, rx, ry, rz)];
  const two = (f) => [f(-1), f(1)];

  // ---- the cast. All face +z, about 1.15 tall. { body, foot, arm } geometries.
  const DARK = '#2b1b26', WHITE = '#fffaf0';
  const eyes = (y, z, gap, r = 0.075) => [...two((s) => B(WHITE, s * gap, y, z, r * 1.25, r * 1.5, r * 0.8)), ...two((s) => B(DARK, s * gap * 0.94, y, z + r * 0.55, r * 0.72, r * 0.95, r * 0.5)), ...two((s) => B(WHITE, s * gap * 0.94 + 0.018, y + r * 0.42, z + r * 1.0, r * 0.24))];
  const smile = (y, z, r = 0.06) => G(tor(r, 0.013, Math.PI, 8), DARK, 0, y, z, 1, 0.1, 0, Math.PI);
  const scarf = (c, y, r = 0.23) => [G(tor(r, 0.062), c, 0, y, 0, 1, Math.PI / 2), [rbox(0.13, 0.22, 0.05, 0.02), c, mat4(0.13, y - 0.12, r - 0.01, 1, 1, 1, -0.15, 0, 0.25)]];
  const CAST = {
    bramble(f) { const fur = '#8a5a3c', face = '#f3d9b1', q = '#5b3a2b', b = [B(fur, 0, 0.36, 0, 0.29, 0.3, 0.27), B(face, 0, 0.34, 0.09, 0.22, 0.24, 0.2), B(face, 0, 0.8, 0.04, 0.33, 0.29, 0.29), B(q, 0, 0.84, -0.06, 0.36, 0.33, 0.3), B(face, 0, 0.73, 0.3, 0.13, 0.1, 0.13), B(DARK, 0, 0.77, 0.42, 0.055, 0.045, 0.045), ...two((s) => B(fur, s * 0.27, 1.02, 0.08, 0.09, 0.09, 0.05)), ...eyes(0.86, 0.29, 0.13), smile(0.67, 0.39), ...scarf(f, 0.56)];
      for (let i = 0; i < 46; i++) { const a = i * 2.4, h = i / 46, t = 0.35 + h * 1.5, x = Math.sin(t) * Math.cos(a), y = Math.cos(t), z = Math.sin(t) * Math.sin(a); if (z > 0.12 + y * 0.2) continue; const m = new M4().compose(new V3(x * 0.35, 0.84 + y * 0.32, -0.06 + z * 0.3), new T3.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(x, y + 0.35, z - 0.3).normalize()), new V3(0.05, 0.24, 0.05)); b.push([cone, i % 3 ? '#4a2e25' : '#c9a27a', m]); }
      for (let i = 0; i < 12; i++) b.push(K('#4a2e25', Math.sin(i * 2.4) * 0.2, 0.28 + (i % 4) * 0.08, -0.26, 0.045, 0.2, -1.9 + (i % 3) * 0.2)); return { b, foot: '#5b3a2b', arm: face }; },
    pogo(f) { const g = '#63b34a', l = '#e3f0a8'; return { b: [B(g, 0, 0.34, 0, 0.29, 0.28, 0.26), B(l, 0, 0.32, 0.08, 0.22, 0.23, 0.2), B(g, 0, 0.76, 0.03, 0.39, 0.26, 0.31), B(l, 0, 0.67, 0.1, 0.33, 0.15, 0.25), ...two((s) => B(g, s * 0.22, 0.99, 0.08, 0.13)), ...eyes(1.01, 0.17, 0.22, 0.085), G(tor(0.17, 0.014, Math.PI, 12), DARK, 0, 0.74, 0.335, 1, 0.2, 0, Math.PI), ...two((s) => B('#f0949c', s * 0.27, 0.74, 0.25, 0.055, 0.035, 0.03)), ...two((s) => B('#3f8f3a', s * 0.12, 0.93, -0.17, 0.06, 0.05, 0.04)), B('#3f8f3a', 0, 0.8, -0.27, 0.07, 0.06, 0.04), ...scarf(f, 0.53)], foot: '#e8923a', arm: g, flat: 1 }; },
    marrow(f) { const m = '#5c4c70', p = '#f1a5a5'; return { b: [B(m, 0, 0.37, 0, 0.32, 0.32, 0.29), B('#7d6b94', 0, 0.33, 0.1, 0.22, 0.23, 0.21), B(m, 0, 0.79, 0.02, 0.33, 0.3, 0.3), B(p, 0, 0.75, 0.33, 0.1, 0.09, 0.15), B('#e07a86', 0, 0.78, 0.47, 0.055), ...eyes(0.87, 0.26, 0.13, 0.05), ...two((s) => G(tor(0.095, 0.02), '#d9a93a', s * 0.13, 0.87, 0.3)), smile(0.65, 0.34, 0.05), Y('#f2b82b', 0, 1.04, 0, 0.27, 0.08), B('#f2b82b', 0, 1.06, 0, 0.25, 0.19, 0.25), Y('#8a93a3', 0, 1.13, 0.22, 0.075, 0.08, 1.4), B('#fff6b8', 0, 1.135, 0.26, 0.055, 0.055, 0.03), ...scarf(f, 0.56, 0.25)], foot: p, arm: p, big: 1 }; },
    tilly(f) { const k = '#22304d', w = '#f7f4ec', b = [B(k, 0, 0.38, -0.02, 0.28, 0.31, 0.27), B(w, 0, 0.34, 0.07, 0.22, 0.24, 0.21), B(k, 0, 0.81, 0, 0.31, 0.29, 0.29), K('#f2a52b', 0, 0.78, 0.38, 0.09, 0.26, Math.PI / 2), ...eyes(0.88, 0.25, 0.14, 0.07), [rbox(0.16, 0.05, 0.5, 0.02), '#2f7fa8', mat4(0, 0.34, -0.42, 1, 1, 1, 0.55)], [rbox(0.1, 0.05, 0.42, 0.02), k, mat4(0, 0.4, -0.38, 1, 1, 1, 0.55)], ...scarf(f, 0.57)]; for (let i = -1; i < 2; i++) b.push(K(k, i * 0.05, 1.14, -0.04 - Math.abs(i) * 0.03, 0.04, 0.2, -0.4, 0, -i * 0.4)); return { b, foot: '#f2a52b', arm: '#2f7fa8', wing: 1 }; },
    nub(f) { const s = '#f0c98a', h = '#c8703a', b = [B(s, 0, 0.13, 0.02, 0.27, 0.14, 0.44), B(s, 0, 0.42, 0.17, 0.2, 0.33, 0.18), B(s, 0, 0.72, 0.2, 0.25, 0.21, 0.22), ...two((k) => Y(s, k * 0.13, 0.97, 0.2, 0.04, 0.26, 0, 0, -k * 0.2)), ...eyes(1.1, 0.23, 0.155, 0.085), G(tor(0.08, 0.014, Math.PI, 10), DARK, 0, 0.7, 0.41, 1, 0.1, 0, Math.PI), ...two((k) => B('#f0949c', k * 0.16, 0.71, 0.37, 0.045, 0.03, 0.02)), B(h, 0, 0.5, -0.17, 0.27, 0.36, 0.36)]; for (let k = 0; k < 3; k++) for (const q of [-1, 1]) b.push(G(tor(0.28 - k * 0.09, 0.05), k & 1 ? '#f5dcae' : '#9d4f28', q * (0.14 + k * 0.05), 0.5, -0.17, 1, 0, Math.PI / 2)); b.push(...scarf(f, 0.52, 0.2).map((p) => { p[2].premultiply(mat4(0, 0, 0.17)); return p; })); return { b, foot: null, arm: null }; },
    soot(f) { const k = '#3b3f52', l = '#e9e6df', b = [B(k, 0, 0.36, 0, 0.26, 0.3, 0.24), B(l, 0, 0.37, 0.1, 0.17, 0.21, 0.17), B(k, 0, 0.79, 0.02, 0.35, 0.28, 0.29), B(l, 0, 0.71, 0.24, 0.15, 0.095, 0.1), B('#f08a96', 0, 0.76, 0.335, 0.035, 0.026, 0.026), K(k, -0.2, 1.08, 0, 0.12, 0.27, 0, 0, 0.18), K(k, 0.21, 1.04, 0, 0.12, 0.2, 0, 0, -0.3), K('#f08a96', -0.2, 1.06, 0.05, 0.07, 0.17, 0, 0, 0.18), ...two((s) => B('#ffe05e', s * 0.15, 0.85, 0.265, 0.1, 0.1, 0.05)), ...two((s) => B(DARK, s * 0.145, 0.85, 0.31, 0.035, 0.08, 0.03)), ...two((s) => Y(l, s * 0.27, 0.72, 0.24, 0.008, 0.26, 0, 0, Math.PI / 2 + s * 0.15)), ...scarf(f, 0.56, 0.21)]; for (let i = 0; i < 7; i++) b.push(B(i > 5 ? l : k, Math.sin(i * 0.5) * 0.14, 0.2 + i * 0.1, -0.27 - Math.sin(i * 0.55) * 0.13, 0.065)); return { b, foot: l, arm: k }; },
    fennel(f) { const w = '#f2e8d5', h = '#a08259', b = [B(w, 0, 0.37, 0, 0.29, 0.31, 0.27), B(w, 0, 0.82, 0, 0.28, 0.28, 0.27), B('#e2cfae', 0, 0.72, 0.23, 0.16, 0.14, 0.18), ...two((s) => B(DARK, s * 0.055, 0.76, 0.4, 0.018)), ...eyes(0.89, 0.22, 0.14, 0.07), smile(0.67, 0.4, 0.05), K('#fff', 0, 0.53, 0.33, 0.07, 0.24, Math.PI - 0.2), ...two((s) => B('#e2cfae', s * 0.36, 0.84, -0.02, 0.15, 0.065, 0.07, 0, 0, -s * 0.5)), B('#fff', 0, 1.08, 0.08, 0.12, 0.07, 0.12), ...scarf(f, 0.57)]; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.push([lowball, i & 1 ? '#8b6e48' : h, mat4(s * (0.13 + i * 0.03), 1.05 + Math.sin(i * 0.5) * 0.16, -0.02 - i * 0.065, 0.075 - i * 0.007)]); return { b, foot: '#5b4634', arm: w }; },
    gilda(f) { const o = '#cf6b2b', c = '#fbe3bf', b = [B(o, 0, 0.36, 0, 0.26, 0.29, 0.24), B(c, 0, 0.35, 0.09, 0.18, 0.22, 0.18), B(o, 0, 0.79, 0.02, 0.32, 0.28, 0.28), ...two((s) => B(c, s * 0.12, 0.7, 0.2, 0.14, 0.11, 0.12)), B(DARK, 0, 0.77, 0.32, 0.04, 0.03, 0.03), [rbox(0.09, 0.08, 0.03, 0.01), WHITE, mat4(0, 0.65, 0.32)], ...two((s) => B(o, s * 0.2, 1.06, 0, 0.09, 0.15, 0.06)), ...two((s) => K('#8f4218', s * 0.21, 1.22, 0, 0.035, 0.14)), ...eyes(0.88, 0.25, 0.14, 0.075), ...scarf(f, 0.56, 0.21)]; for (let i = 0; i < 9; i++) b.push(B(i > 6 ? c : i & 1 ? '#c05f24' : o, 0, 0.2 + i * 0.12, -0.33 - Math.sin(i * 0.42) * 0.14 + (i > 6 ? 0.06 * (i - 6) : 0), 0.13 + Math.sin(i * 0.36) * 0.08)); return { b, foot: '#8f4218', arm: o }; },
  };
  const geoCache = {};
  function castGeo(c, f) {
    const key = c + '/' + f; if (geoCache[key]) return geoCache[key];
    const d = CAST[J.CHARS[c].id](FLAV[f][1]), arm = d.arm && (d.wing ? [B(d.arm, 0, -0.13, -0.02, 0.05, 0.19, 0.12)] : [B(d.arm, 0, -0.08, 0, 0.065, 0.13, 0.065), B(d.arm, 0, -0.2, 0.02, d.big ? 0.12 : 0.075, d.big ? 0.09 : 0.07, d.big ? 0.1 : 0.075)]);
    return (geoCache[key] = { body: merge(d.b), foot: d.foot && merge([B(d.foot, 0, 0.06, 0.05, d.flat ? 0.14 : 0.11, 0.065, d.flat ? 0.2 : 0.16)]), arm: arm && merge(arm) });
  }

  function View(canvas) {
    const R = new T3.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }), phone = matchMedia('(pointer: coarse)').matches;
    R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
    const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(24, 1, 1, 110), hemi = new T3.HemisphereLight(0xffffff, 0x8a6a5a, 0.55), sun = new T3.DirectionalLight(0xffffff, 1.5);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 50 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(hemi, sun, sun.target);
    { // a small studio to reflect in the jam
      const s = new T3.Scene(); s.add(new T3.Mesh(new T3.SphereGeometry(10, 16, 12), new T3.MeshBasicMaterial({ color: col('#b9a9a0'), side: T3.BackSide }))); for (const [x, y, z, w, h, k] of [[-4, 6, 3, 4, 2, 5], [5, 5, -2, 2, 4, 3.5], [0, -7, 0, 9, 9, 0.3]]) { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: new T3.Color(k, k, k), side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
      const pm = new T3.PMREMGenerator(R); scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose();
    }
    const std = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: 0.72, metalness: 0, envMapIntensity: 0.3 }, o));
    const MAT = { v: std({ vertexColors: true }), jam: std({ roughness: 0.16, envMapIntensity: 0.55 }), jamv: std({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.45 }), glass: std({ color: 0xffffff, transparent: true, opacity: 0.24, roughness: 0.05, envMapIntensity: 1.8, depthWrite: false }) };
    let arena = null, A = null, world = null; const tmp = new M4(), o3 = new T3.Object3D(), ZERO = new M4().makeScale(0, 0, 0), c3 = new T3.Color();
    const FC = FLAV.map((f) => col(f[1]));
    const inst = (g, m, n, sh) => { const k = new T3.InstancedMesh(g, m, n); k.count = 0; k.frustumCulled = false; k.castShadow = !!sh; k.receiveShadow = true; k.instanceMatrix.setUsage(T3.DynamicDrawUsage); k.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); return k; };
    const put = (m, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0) => { o3.position.set(x, y, z); o3.rotation.set(rx, ry, 0); o3.scale.set(sx, sy, sz); o3.updateMatrix(); m.setMatrixAt(m.count++, o3.matrix); };
    const tint = (m, c) => m.setColorAt(m.count - 1, c), done = (m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
    const texOf = (c, rep) => { const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = T3.RepeatWrapping; return t; };
    const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };

    // ---- props per map: [wall, crate]
    const PROPS = [
      () => [merge([[rbox(0.94, 0.62, 0.94, 0.2), '#a39a8c', mat4(0, 0.3, 0)], [rbox(0.66, 0.4, 0.7, 0.16), '#b5ac9d', mat4(0.05, 0.66, -0.04, 1, 1, 1, 0, 0.4)], B('#7cab4a', -0.12, 0.8, 0.02, 0.24, 0.1, 0.22), B('#8fbe58', 0.25, 0.6, 0.27, 0.16, 0.08, 0.14)]), basket()],
      () => [merge([Y('#d8dde2', 0, 0.45, 0, 0.45, 0.9), Y('#c9403c', 0, 0.45, 0, 0.462, 0.6), Y('#fff3d6', 0, 0.47, 0, 0.468, 0.24), G(tor(0.44, 0.035), '#eef2f5', 0, 0.9, 0, 1, Math.PI / 2), G(tor(0.44, 0.035), '#b8c0c8', 0, 0.03, 0, 1, Math.PI / 2), G(tor(0.28, 0.018), '#b8c0c8', 0, 0.9, 0, 1, Math.PI / 2), B('#e0344b', 0, 0.47, 0.44, 0.09, 0.09, 0.05)]), crate('#c08a50', '#a06d38')],
      () => [merge([[rbox(0.95, 0.86, 0.95, 0.12), '#8cc4ea', mat4(0, 0.43, 0)], [rbox(0.7, 0.3, 0.7, 0.1), '#c4e6fa', mat4(-0.05, 0.86, 0.04, 1, 1, 1, 0.05, 0.3, 0.05)], B('#f4fbff', 0.1, 0.98, -0.05, 0.34, 0.1, 0.3)]), merge([[rbox(0.86, 0.72, 0.86, 0.06), '#c9a878', mat4(0, 0.36, 0)], [rbox(0.2, 0.735, 0.88, 0.02), '#e9d6b0', mat4(0, 0.365, 0)], [rbox(0.4, 0.3, 0.03, 0.01), '#5fa8d8', mat4(0.02, 0.34, 0.43)], B('#ffffff', -0.1, 0.73, 0, 0.36, 0.09, 0.34)])],
      () => [merge([Y('#77808f', 0, 0.22, 0, 0.45, 0.44), Y('#8f99a9', 0, 0.48, 0, 0.36, 0.14), [rbox(0.5, 0.4, 0.5, 0.05), '#ffd27a', mat4(0, 0.74, 0)], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [rbox(0.09, 0.42, 0.09, 0.02), '#5c6473', mat4(x * 0.24, 0.74, z * 0.24)]), K('#c8553d', 0, 1.08, 0, 0.5, 0.3, 0, 0.4), B('#f2b82b', 0, 1.25, 0, 0.06)]), crate('#4aa89c', '#2f7d74')],
      () => [merge([[new T3.CylinderGeometry(0.53, 0.53, 0.8, 6), '#e29a28', mat4(0, 0.4, 0)], [new T3.CylinderGeometry(0.42, 0.42, 0.1, 6), '#8f4f10', mat4(0, 0.8, 0)], B('#ffc23d', 0, 0.8, 0, 0.36, 0.13, 0.36)]), merge([[rbox(0.86, 0.74, 0.86, 0.14), '#f6e2a2', mat4(0, 0.37, 0)], [rbox(0.9, 0.12, 0.9, 0.05), '#e9bd55', mat4(0, 0.37, 0)], [new T3.CylinderGeometry(0.22, 0.22, 0.06, 6), '#e2a02c', mat4(0, 0.74, 0)]])],
      () => [merge([Y('#c77a45', 0, 0.36, 0, 0.44, 0.72), G(tor(0.44, 0.045), '#e8a56a', 0, 0.72, 0, 1, Math.PI / 2), B('#e8a56a', 0, 0.74, 0, 0.41, 0.17, 0.41), B('#3b2230', 0, 0.94, 0, 0.09), ...two((s) => G(tor(0.12, 0.035), '#3b2230', s * 0.47, 0.5, 0, 1, 0, 0, Math.PI / 2))]), merge([[rbox(0.8, 0.66, 0.74, 0.22), '#efe2c8', mat4(0, 0.33, 0)], B('#dccaa8', 0, 0.68, 0, 0.2, 0.14, 0.17), G(tor(0.14, 0.035), '#b98046', 0, 0.64, 0, 1, Math.PI / 2), B('#c8553d', 0, 0.34, 0.35, 0.16, 0.13, 0.04), K('#fff', 0, 0.35, 0.385, 0.04, 0.12)])],
    ];
    function crate(a, b) { const p = [[rbox(0.8, 0.72, 0.8, 0.04), a, mat4(0, 0.37, 0)]]; for (const s of [-1, 1]) { for (const z of [-1, 1]) p.push([rbox(0.13, 0.78, 0.13, 0.02), b, mat4(s * 0.37, 0.39, z * 0.37)]); p.push([rbox(0.8, 0.12, 0.07, 0.02), b, mat4(0, 0.39 + s * 0.31, 0.41)], [rbox(0.8, 0.07, 0.13, 0.02), b, mat4(0, 0.76, s * 0.37)], [rbox(0.13, 0.07, 0.8, 0.02), b, mat4(s * 0.37, 0.76, 0)]); } p.push([rbox(0.86, 0.11, 0.05, 0.02), b, mat4(0, 0.39, 0.41, 1, 1, 1, 0, 0, 0.62)]); return merge(p); }
    function basket() { const p = []; for (let i = 0; i < 5; i++) p.push([rbox(0.8 + i * 0.018, 0.13, 0.74 + i * 0.018, 0.05), i & 1 ? '#b87a3c' : '#d49a58', mat4(0, 0.08 + i * 0.125, 0)]); p.push([rbox(0.76, 0.1, 0.7, 0.05), '#fff6e6', mat4(0, 0.67, 0)], [rbox(0.14, 0.11, 0.71, 0.03), '#e0344b', mat4(-0.2, 0.672, 0)], [rbox(0.14, 0.11, 0.71, 0.03), '#e0344b', mat4(0.2, 0.672, 0)], [rbox(0.77, 0.11, 0.13, 0.03), '#e0344b', mat4(0, 0.673, 0)], G(tor(0.33, 0.04, Math.PI), '#a56a30', 0, 0.62, 0)); return merge(p); }
    const barrelG = merge([B('#9a5f30', 0, 0.42, 0, 0.44, 0.62, 0.44), Y('#7a4824', 0, 0.42, 0, 0.36, 0.86), G(tor(0.43, 0.035), '#d9b34a', 0, 0.62, 0, 1, Math.PI / 2), G(tor(0.43, 0.035), '#d9b34a', 0, 0.22, 0, 1, Math.PI / 2), Y('#b9793f', 0, 0.86, 0, 0.31, 0.03)]);
    barrelG.attributes.position.array.forEach((v, i, a) => { if (i % 3 === 1) a[i] = Math.min(0.88, Math.max(0, v)); });
    const grassG = merge(Array.from({ length: 26 }, (_, i) => { const a = i * 2.39, r = 0.1 + (i / 26) * 0.38; return K(['#4e9a35', '#6db843', '#3f8630'][i % 3], Math.cos(a) * r, 0.36, Math.sin(a) * r, 0.075, 0.6 + (i % 5) * 0.09, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }).concat([B('#ffe26a', 0.2, 0.78, 0.15, 0.05), B('#fff', -0.22, 0.72, -0.05, 0.05)]));
    const jarG = FLAV.map((f) => { const parts = [Y(f[1], 0, 0.27, 0, 0.29, 0.42), B(f[1], 0, 0.47, 0, 0.29, 0.06, 0.29), Y('#fff6e6', 0, 0.66, 0, 0.3, 0.13)]; for (let i = 0; i < 10; i++) if (i % 2) parts.push([rbox(0.17, 0.135, 0.03, 0.01), f[1], mat4(Math.sin(i * 0.628) * 0.293, 0.66, Math.cos(i * 0.628) * 0.293, 1, 1, 1, 0, i * 0.628)]); parts.push(B(f[1], 0, 0.72, 0, 0.17, 0.05, 0.17), [rbox(0.3, 0.2, 0.02, 0.01), '#fff3d6', mat4(0, 0.28, 0.335)]); return merge(parts); });
    const glassG = new T3.LatheGeometry([[0, 0.02], [0.3, 0.02], [0.345, 0.08], [0.345, 0.46], [0.3, 0.56], [0.3, 0.6]].map((p) => new T3.Vector2(...p)), 20);
    const mouse = (c, ear, wheel, top) => merge([B(c, 0, 0.2, 0, 0.36, 0.24, 0.5), B(c, 0, 0.2, 0.42, 0.18, 0.15, 0.2), B('#f08a96', 0, 0.2, 0.62, 0.05), ...two((s) => B(ear, s * 0.2, 0.42, 0.3, 0.11, 0.11, 0.04)), ...two((s) => B(DARK, s * 0.12, 0.27, 0.56, 0.035)), ...[-1, 1].flatMap((s) => [0.25, -0.25].map((z) => Y(wheel, s * 0.33, 0.11, z, 0.11, 0.07, 0, 0, Math.PI / 2))), ...top]);
    const mouseG = mouse('#9fb0c4', '#f4a8b8', '#f2cb2b', [Y('#d9a93a', 0, 0.5, -0.38, 0.03, 0.25), G(tor(0.08, 0.03), '#d9a93a', -0.08, 0.66, -0.38), G(tor(0.08, 0.03), '#d9a93a', 0.08, 0.66, -0.38)]);
    const sleepyG = mouse('#a9774f', '#e8c49a', '#7a4a26', [K('#3f62d8', 0, 0.45, 0.5, 0.15, 0.34, 0.5), B('#fff6e6', 0, 0.61, 0.6, 0.06)]); // nightcap, no wind-up key
    const saucerG = merge([Y('#fff6e6', 0, 0.1, 0, 0.3, 0.1), Y('#fff6e6', 0, 0.2, 0, 0.6, 0.09), G(tor(0.59, 0.05), '#e0344b', 0, 0.22, 0, 1, Math.PI / 2), G(tor(0.36, 0.04), '#8ed8c4', 0, 0.27, 0, 1, Math.PI / 2), ...Array.from({ length: 8 }, (_, i) => B('#ffd25e', Math.cos(i * 0.785) * 0.48, 0.26, Math.sin(i * 0.785) * 0.48, 0.06))]);
    const splat = texOf(cv(128, 128, (g) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 50 + 7 * Math.sin(a * 5) + 5 * Math.sin(a * 3 + 1); g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); for (const [x, y, r] of [[12, 20, 6], [114, 30, 7], [106, 112, 6], [16, 108, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }));
    const blob = texOf(cv(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, '#000a'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
    const arrow = texOf(cv(64, 64, (g) => { g.fillStyle = '#4c4753'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a3641'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 16, 64, 3); g.strokeStyle = '#f2cb2b'; g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(16, 40); g.lineTo(32, 22); g.lineTo(48, 40); g.stroke(); }), true);
    const flat = new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

    function floorTex(S, T) {
      const s = phone ? 44 : 64, r = J.rng(9);
      return texOf(cv(W * s, H * s, (g) => {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const X = x * s, Yy = y * s, f = S.floor[idx(x, y)]; g.fillStyle = (x + y) & 1 ? T.a : T.b; g.fillRect(X, Yy, s, s);
          if (S.map === 0) { g.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = X + r() * s, b = Yy + r() * s; g.strokeStyle = r() < 0.5 ? '#7db24a' : '#b3dd7a'; g.beginPath(); g.moveTo(a, b); g.lineTo(a + r() * 6 - 3, b - 8); g.stroke(); } if (r() < 0.1) { g.fillStyle = ['#fff', '#ffe26a', '#f7a8c4'][(r() * 3) | 0]; const a = X + r() * s, b = Yy + r() * s; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(a + Math.cos(k * 1.26) * 4, b + Math.sin(k * 1.26) * 4, 3, 0, 7); g.fill(); } } }
          else if (S.map === 1 || S.map === 5) { g.strokeStyle = '#0002'; g.lineWidth = 3; g.strokeRect(X + 1, Yy + 1, s - 2, s - 2); g.fillStyle = '#ffffff12'; g.fillRect(X + 5, Yy + 5, s - 10, 5); }
          else if (S.map === 3) { g.fillStyle = '#ffffff0d'; for (let k = 0; k < 4; k++) g.fillRect(X, Yy + k * s / 4 + 2, s, 2); g.fillStyle = '#0003'; g.fillRect(X, Yy, 2, s); }
          else if (S.map === 4) { g.strokeStyle = '#c98f2c55'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(X + s / 2 + Math.cos(k * 1.047) * s * 0.42, Yy + s / 2 + Math.sin(k * 1.047) * s * 0.42); g.stroke(); }
          if (f === F.ICE) { g.fillStyle = (x + y) & 1 ? '#8fd3f3' : '#84cbee'; g.fillRect(X, Yy, s, s); g.strokeStyle = '#fff9'; g.lineWidth = 3; g.beginPath(); g.moveTo(X + s * 0.2, Yy + s * 0.6); g.lineTo(X + s * 0.55, Yy + s * 0.25); g.moveTo(X + s * 0.45, Yy + s * 0.7); g.lineTo(X + s * 0.65, Yy + s * 0.5); g.stroke(); }
          if (f === F.VENT) { g.fillStyle = '#2a1a1c'; g.fillRect(X + 4, Yy + 4, s - 8, s - 8); g.fillStyle = '#6b4a44'; for (let k = 0; k < 5; k++) g.fillRect(X + 8, Yy + 8 + k * (s - 16) / 4.6, s - 16, 5); }
        }
        for (let k = 0; k < 500; k++) { g.fillStyle = r() < 0.5 ? '#0000000a' : '#ffffff0d'; g.beginPath(); g.ellipse(r() * W * s, r() * H * s, 10 + r() * 60, 8 + r() * 30, r() * 3, 0, 7); g.fill(); }
      }));
    }

    function build(S) {
      if (arena) { scene.remove(arena); arena.traverse((o) => { if (o.userData.own) { o.geometry.dispose(); if (o.material.map && o.material.map !== splat) o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
      const T = THEME[S.map], [wg, cg] = PROPS[S.map](); arena = new T3.Group(); scene.add(arena); world = S; const own = (m) => { m.userData.own = 1; return m; };
      scene.background = col(T.sky); scene.fog = new T3.Fog(scene.background, 26, 52); sun.color.copy(col(T.sun)); const night = S.map === 3 || S.map === 5; sun.intensity = night ? 0.95 : 1.0; hemi.intensity = night ? 0.42 : 0.42; hemi.color.copy(col(S.map === 3 ? '#a8c0ff' : '#ffffff'));
      const fl = own(new T3.Mesh(new T3.PlaneGeometry(W, H).rotateX(-Math.PI / 2), std({ map: floorTex(S, T), roughness: S.map === 2 ? 0.35 : 0.85 }))); fl.position.set((W - 1) / 2, 0, (H - 1) / 2); fl.receiveShadow = true; arena.add(fl);
      const gr = own(new T3.Mesh(new T3.PlaneGeometry(120, 100).rotateX(-Math.PI / 2), std({ color: col(T.out), roughness: 0.95 }))); gr.position.set(W / 2, -0.32, H / 2); gr.receiveShadow = true; arena.add(gr);
      const rimC = ['#b98046', '#8a93a3', '#f4fbff', '#6b4a35', '#c98f2c', '#7a4824'][S.map], e = 0.42; // the tray's edge
      const rim = own(new T3.Mesh(merge([[rbox(W + 1.6, e, 0.7, 0.14), rimC, mat4((W - 1) / 2, 0, -0.88)], [rbox(W + 1.6, e, 0.7, 0.14), rimC, mat4((W - 1) / 2, 0, H - 0.12)], [rbox(0.7, e, H + 1.6, 0.14), rimC, mat4(-0.88, 0, (H - 1) / 2)], [rbox(0.7, e, H + 1.6, 0.14), rimC, mat4(W - 0.12, 0, (H - 1) / 2)]]), MAT.v.clone())); rim.castShadow = rim.receiveShadow = true; arena.add(rim);
      const r = J.rng(31 + S.map), prop = own(inst(wg, MAT.v.clone(), 46, 1)), big = own(inst(jarG[0], MAT.jamv.clone(), 14, 1));
      for (let k = 0; k < 46; k++) { const side = k & 3, a = r(), s = 1.3 + r() * 1.7, q = 2.6 + r() * 7; const x = side < 2 ? a * (W + 14) - 7 : side === 2 ? -q : W - 1 + q, z = side >= 2 ? a * (H + 6) - 3 : side ? -q : H - 1 + q + 1; put(prop, x, -0.35, z, s, s, s, r() * 6); }
      for (let k = 0; k < 14; k++) { const a = r(), left = k & 1; put(big, k < 8 ? a * W : left ? -4 - r() * 5 : W + 3 + r() * 5, -0.35, k < 8 ? -3.5 - r() * 5 : a * H, 3 + r() * 1.6, 3 + r() * 1.6, 3 + r() * 1.6, r() * 6); }
      done(prop); done(big); arena.add(prop, big);
      A = { wall: own(inst(wg, MAT.v.clone(), 260, 1)), crate: own(inst(cg, MAT.v.clone(), 420, !phone)), barrel: inst(barrelG, MAT.v, 120, 1), bush: inst(grassG, MAT.v, 200, 1),
        stain: inst(flat, std({ map: splat, transparent: true, roughness: 0.2, envMapIntensity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), W * H), hot: inst(ball, MAT.jam, W * H, 0), drop: inst(lowball, MAT.jam, 400, 0), chip: inst(rbox(1, 1, 1, 0.2), std({}), 260, 1),
        lava: inst(rbox(1, 0.5, 1, 0.1), std({ color: col('#a3122b'), roughness: 0.12, envMapIntensity: 1.4, emissive: col('#ff4a1a'), emissiveIntensity: 0.25 }), W * H), warn: inst(flat, new T3.MeshBasicMaterial({ color: col('#ff3a2a'), transparent: true, opacity: 0.4, depthWrite: false }), 120),
        shade: inst(flat, new T3.MeshBasicMaterial({ map: blob, transparent: true, opacity: 0.6, depthWrite: false }), 140), snap: inst(merge([[rbox(0.6, 0.08, 0.5, 0.03), '#c98a4b', mat4(0, 0.05, 0)], G(tor(0.2, 0.03, Math.PI), '#c9d3df', 0, 0.1, 0)]), MAT.v, 30),
        cork: inst(merge([Y('#d9a066', 0, 0, 0, 0.13, 0.32, Math.PI / 2)]), MAT.v, 12, 1), belt: inst(flat, std({ map: arrow }), 200), pad: inst(tor(0.36, 0.06), std({ color: col('#ffd25e'), emissive: col('#ffb52e'), emissiveIntensity: 1.2 }), 12), vent: inst(flat, new T3.MeshBasicMaterial({ color: col('#ff5a1a'), transparent: true, opacity: 0.85, depthWrite: false }), 40),
        items: J.ITEMS.map((t, i) => t && own(inst(new T3.PlaneGeometry(0.64, 0.64), new T3.MeshBasicMaterial({ map: texOf(globalThis.JI.icon(i, 128, true)), alphaTest: 0.5, toneMapped: false }), 60))) };
      for (const k in A) if (k !== 'items') arena.add(A[k]); for (const m of A.items) if (m) { m.receiveShadow = false; arena.add(m); }
      A.stain.renderOrder = 1; A.warn.renderOrder = 2; A.shade.renderOrder = 2; A.wallKey = '';
      for (let i = 0; i < W * H; i++) { const f = S.floor[i], x = i % W, z = (i / W) | 0; if (f >= F.UP && f <= F.LEFT) put(A.belt, x, 0.012, z, 1, 1, 1, [0, -Math.PI / 2, Math.PI, Math.PI / 2][f - F.UP]); if (f === F.PAD) put(A.pad, x, 0.05, z, 1, 1, 1, 0, Math.PI / 2); } done(A.belt); done(A.pad);
      A.men = S.P.map((p) => man(p.c, flavour(S, p.i))); A.men.forEach((m) => arena.add(m.g)); A.jars = []; A.parts = []; A.chips = []; A.toss = new Map(); A.shake = 0; A.focus = null; A.dirty = true;
    }

    function man(c, f) {
      const g = new T3.Group(), q = castGeo(c, f), k = { g, c, f, ph: 0, face: 0, squash: 0 }, mk = (geo, x, y, z) => { const m = new T3.Mesh(geo, MAT.v); m.castShadow = true; m.receiveShadow = true; m.position.set(x, y, z); return m; };
      k.in = new T3.Group(); g.add(k.in); k.body = mk(q.body, 0, 0, 0); k.in.add(k.body);
      if (q.foot) { k.fl = mk(q.foot, -0.14, 0, 0); k.fr = mk(q.foot, 0.14, 0, 0); k.in.add(k.fl, k.fr); }
      if (q.arm) { k.al = mk(q.arm, -0.28, 0.5, 0.02); k.ar = mk(q.arm, 0.28, 0.5, 0.02); k.in.add(k.al, k.ar); }
      k.ring = new T3.Mesh(new T3.RingGeometry(0.4, 0.5, 28).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: FC[f], transparent: true, opacity: 0.9, depthWrite: false })); k.ring.position.y = 0.03; k.ring.renderOrder = 3; g.add(k.ring);
      k.jelly = new T3.Mesh(rbox(1.02, 1.3, 1.02, 0.26), std({ color: FC[f], transparent: true, opacity: 0.42, roughness: 0.08, envMapIntensity: 0.9, depthWrite: false })); k.jelly.position.y = 0.65; k.jelly.visible = false; g.add(k.jelly);
      k.shield = new T3.Mesh(new T3.SphereGeometry(0.72, 20, 14), std({ color: col('#dfe7f0'), transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.6, envMapIntensity: 1.8, depthWrite: false })); k.shield.position.y = 0.55; k.shield.visible = false; g.add(k.shield);
      k.ride = {}; for (const [n, geo] of [[J.RIDE.mouse, mouseG], [J.RIDE.sleepy, sleepyG], [J.RIDE.saucer, saucerG]]) { const m = mk(geo, 0, 0, 0); m.visible = false; if (+n === J.RIDE.saucer) m.scale.setScalar(0.85); g.add(m); k.ride[n] = m; } // small enough not to hide a jar on the next tile
      k.stars = mk(merge([0, 1, 2].map((i) => B('#ffe05e', Math.cos(i * 2.09) * 0.32, 0, Math.sin(i * 2.09) * 0.32, 0.07))), 0, 1.35, 0); k.stars.visible = false; g.add(k.stars);
      k.dirt = mk(merge([B('#6b4a35', 0, 0.02, 0, 0.42, 0.2, 0.42), B('#8a6244', 0.12, 0.12, 0.1, 0.18, 0.12, 0.18), B('#8a6244', -0.15, 0.1, -0.05, 0.16, 0.11, 0.16)]), 0, 0, 0); k.dirt.visible = false; g.add(k.dirt);
      return k;
    }
    function pose(k, t, moving, dt) {
      k.ph += dt * (moving ? 15 : 3); const s = Math.sin(k.ph), a = moving ? 1 : 0.06;
      if (k.fl) { k.fl.position.z = s * 0.14 * a; k.fr.position.z = -s * 0.14 * a; k.fl.position.y = Math.max(0, Math.cos(k.ph)) * 0.09 * a; k.fr.position.y = Math.max(0, -Math.cos(k.ph)) * 0.09 * a; }
      if (k.al) { const up = k.lift ? -2.7 : 0; k.al.rotation.set(up || -s * 0.9 * a, 0, -0.35); k.ar.rotation.set(up || s * 0.9 * a, 0, 0.35); }
      k.squash *= Math.exp(-dt * 9); const q = 1 + (moving ? Math.abs(s) * 0.05 : Math.sin(k.ph) * 0.018) - k.squash; k.body.scale.set(2 - q, q, 2 - q); k.body.position.y = moving ? Math.abs(Math.cos(k.ph)) * 0.045 : 0; k.body.rotation.z = moving ? s * 0.06 : 0;
    }

    const drops = (x, y, z, f, n, v = 4) => { for (let i = 0; i < n && A.parts.length < 400; i++) { const a = Math.random() * 6.28, s = Math.random() * v; A.parts.push({ x, y, z, vx: Math.cos(a) * s, vy: 2.5 + Math.random() * v, vz: Math.sin(a) * s, s: 0.05 + Math.random() * 0.1, c: FC[f] || FC[0] }); } };
    const chips = (x, z, c, n = 9) => { for (let i = 0; i < n && A.chips.length < 260; i++) { const a = Math.random() * 6.28, s = 1 + Math.random() * 2.6; A.chips.push({ x, y: 0.4, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * 3.5, vz: Math.sin(a) * s, s: 0.08 + Math.random() * 0.13, r: Math.random() * 6, c, t: 0.9 }); } };
    function event(e, S, me) {
      if (!A) return; const k = A.men[e.p]; const cxy = (i) => [i % W, (i / W) | 0];
      if (e.k === 'cell' || e.k === 'flood') A.dirty = true;
      if (e.k === 'burst') { for (const i of e.c) { const [x, z] = cxy(i); drops(x, 0.3, z, flavour(S, e.p), 4, 2.6); } drops(e.x, 0.5, e.y, flavour(S, e.p), 16, 4.5); const p = S.P[me]; if (p) A.shake = Math.max(A.shake, 0.16 * Math.max(0, 1 - Math.hypot(p.x - e.x, p.y - e.y) / 9)); }
      else if (e.k === 'smash') { const [x, z] = cxy(e.i); chips(x, z, col(e.b ? '#9a5f30' : THEME[S.map].crate)); }
      else if (e.k === 'ko') { const p = S.P[e.p]; drops(p.x, 0.7, p.y, flavour(S, p.hitBy >= 0 ? p.hitBy : e.p), 40, 5); }
      else if (e.k === 'loot') A.toss.set(e.i, { x: e.x, z: e.y, t: 0, T: 0.5 + Math.hypot(e.i % W - e.x, ((e.i / W) | 0) - e.y) * 0.04 });
      else if (e.k === 'free') { const p = S.P[e.p]; drops(p.x, 0.7, p.y, flavour(S, p.hitBy >= 0 ? p.hitBy : e.p), 24, 3.4); k.squash = -0.25; }
      else if (e.k === 'take' || e.k === 'put') k.squash = e.k === 'put' ? 0.22 : -0.18;
      else if (e.k === 'emerge') { const p = S.P[e.p]; chips(p.x, p.y, col('#6b4a35'), 14); }
      else if (e.k === 'warp') { for (const i of [e.a, e.b]) { const [x, z] = cxy(i); chips(x, z, col('#ffd25e'), 10); } }
      else if (e.k === 'skill' && J.CHARS[S.P[e.p].c].id === 'bramble') { const p = S.P[e.p]; k.squash = -0.35; for (let i = 0; i < 14; i++) A.chips.push({ x: p.x, y: 0.7, z: p.y, vx: Math.cos(i * 0.45) * 6, vy: 1.5, vz: Math.sin(i * 0.45) * 6, s: 0.09, r: i, c: col('#4a2e25'), t: 0.4 }); }
      else if (e.k === 'fetch') { const [x, z] = cxy(e.i); chips(x, z, col('#9fd8ff'), 5); }
      else if (e.k === 'vent') { const [x, z] = cxy(e.i); drops(x, 0.2, z, 2, 14, 4); }
    }

    // ---- camera. Shows at least 11 tiles across (9 on an upright phone).
    const look = new V3(); let size = [1, 1], dist = 20;
    let lv = 0; function easy(n) { lv = n; sun.castShadow = !n; resize(...size); }
    function resize(w, h) { const pr = Math.min(devicePixelRatio || 1, [phone ? 1.6 : 2, 1, 0.7][lv]); size = [w, h]; R.setPixelRatio(w * h * pr * pr > 3.4e6 ? Math.sqrt(3.4e6 / (w * h)) : pr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const t = Math.tan(cam.fov * Math.PI / 360); dist = Math.max(10.2 / (2 * t), (w < h ? 9.6 : 14) / (2 * t * cam.aspect)); }
    const TILT = 0.98, vis = [];
    function frame(S, me, dt, o = {}) {
      if (world !== S) build(S); if (stage) stage.visible = false; arena.visible = true;
      const T = performance.now() / 1000, all = !!o.all;
      if (A.dirty) { A.dirty = false; for (const k of ['wall', 'crate', 'barrel', 'lava', 'bush']) A[k].count = 0; for (let i = 0; i < W * H; i++) { const x = i % W, z = (i / W) | 0, c = S.cell[i]; if (J.drowned(S, i)) put(A.lava, x, 0, z); else if (c === C.WALL) put(A.wall, x, 0, z, 1, 1, 1, S.map === 4 ? Math.PI / 6 : S.map === 0 ? (i * 7 % 4) * Math.PI / 2 : 0); else if (c === C.CRATE) put(A.crate, x, 0, z, 1, 0.96 + (i * 13 % 7) * 0.012, 1, S.map === 5 || S.map === 2 ? ((i * 7) % 5 - 2) * 0.05 : 0); else if (c === C.BARREL) put(A.barrel, x, 0, z); else if (c === C.BUSH) put(A.bush, x, 0, z, 1.05, 1, 1.05, i * 1.7); } for (const k of ['wall', 'crate', 'barrel', 'lava', 'bush']) done(A[k]); }
      A.lava.position.y = S.flood ? 0.02 + Math.sin(T * 2) * 0.03 : 0;
      // jam on the floor, jam in the air
      A.stain.count = A.hot.count = A.vent.count = A.warn.count = 0;
      const next = S.left <= 66 && S.flood < J.FLOOD && Math.sin(T * 9) > -0.2;
      for (let i = 0; i < W * H; i++) {
        const x = i % W, z = (i / W) | 0, st = S.stain[i], h = S.hot[i];
        if (st > 0) { const g = Math.min(1, st / 1.5); put(A.stain, x, 0.02 + (i % 5) * 0.0004, z, 1.12 * g, 1, 1.12 * g, i * 1.57); tint(A.stain, FC[flavour(S, S.stainBy[i])]); }
        if (h > 0) { const u = 1 - h / J.HOT, g = Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI); put(A.hot, x, 0.12, z, 0.66 * (0.4 + g * 0.6), 0.62 * g + 0.02, 0.66 * (0.4 + g * 0.6)); tint(A.hot, S.hotBy[i] < 0 ? FC[2] : FC[flavour(S, S.hotBy[i])]); }
        if (S.map === 5 && S.floor[i] === F.VENT && !S.cell[i]) { const v = J.ventAt(S, i); if (v > 5 && v < 6.5) { const q = (v - 5) / 1.5 * (0.75 + 0.25 * Math.sin(T * 25)); put(A.vent, x, 0.024, z, 0.9 * q); for (let d = 1; d < 5; d++) if (J.inB(x + DX[d], z + DY[d]) && !S.cell[idx(x + DX[d], z + DY[d])]) put(A.vent, x + DX[d], 0.023, z + DY[d], 0.4 * q); } }
        if (next && J.ring(i) === S.flood) put(A.warn, x, 0.03, z, 0.94);
      }
      done(A.stain); done(A.hot); done(A.vent); done(A.warn); arrow.offset.y -= dt * 1.5 * 0.9;
      // items, traps, corks
      for (const m of A.items) if (m) m.count = 0; A.shade.count = 0;
      for (let i = 0; i < W * H; i++) if (S.items[i]) { const x = i % W, z = (i / W) | 0, m = A.items[S.items[i]]; let X = x, Z = z, up = 0; const q = A.toss.get(i); if (q) { const u = Math.min(1, (q.t += dt) / q.T); X = q.x + (x - q.x) * u; Z = q.z + (z - q.z) * u; up = Math.sin(u * Math.PI) * 2.4; if (u >= 1) A.toss.delete(i); } // flying out of someone who was just popped
        if (m.count < 60) put(m, X, 0.5 + up + Math.sin(T * 3 + i) * 0.06, Z + 0.05, 1, 1, 1, 0, -TILT * 0.75); if (A.shade.count < 130) put(A.shade, X, 0.025, Z, 0.6); } else if (A.toss.size) A.toss.delete(i);
      for (const m of A.items) if (m) done(m); done(A.shade);
      A.snap.count = A.cork.count = 0; const mine = S.P[me];
      for (const t of S.traps) { const q = S.P[t.o]; if (A.snap.count < 30 && (!mine || q && q.team === mine.team)) put(A.snap, t.i % W, 0, (t.i / W) | 0, 1, 1, 1, 0.4); }
      for (const s of S.shots) if (A.cork.count < 12) put(A.cork, s.x, 0.5, s.y, 1, 1, 1, s.d === 2 || s.d === 4 ? Math.PI / 2 : 0); done(A.snap); done(A.cork);
      // jars
      while (A.jars.length < S.jars.length) { const g = new T3.Group(), m = new T3.Mesh(jarG[0], MAT.jamv), q = new T3.Mesh(glassG, MAT.glass); m.castShadow = true; g.add(m, q); arena.add(g); A.jars.push({ g, m }); }
      A.jars.forEach((k, n) => { const j = S.jars[n]; k.g.visible = !!j; if (!j) return; k.m.geometry = jarG[flavour(S, j.o)]; let y = j.fly ? Math.sin(Math.min(1, j.fly.t / j.fly.T) * Math.PI) * 1.2 + 0.3 : j.z || 0; if (j.held) y = 1.15; const hurry = Math.max(0, 1 - j.t / J.FUSE), w = 1 + Math.sin(T * (9 + hurry * 22) + (j.look || j.id)) * (0.04 + hurry * 0.075); k.g.position.set(j.x, y, j.y); k.g.scale.set(w, (2 - w) * 0.96, w); k.g.rotation.y = j.look || j.id; });
      // critters
      vis.length = 0;
      S.P.forEach((p, n) => {
        const k = A.men[n], friend = mine && p.team === mine.team; let see = p.alive, ghost = false;
        if (see && !all && !friend && mine) { if (p.hide > 0) see = false; else if (S.cell[J.pcell(p)] === C.BUSH && !p.trap && !(mine.alive && Math.hypot(p.x - mine.x, p.y - mine.y) < 1.6)) see = false; } else if (see && p.hide > 0) ghost = true;
        k.g.visible = see; vis[n] = see; if (!see) return;
        k.g.position.set(p.x, p.z || 0, p.y); const want = [0, Math.PI, Math.PI / 2, 0, -Math.PI / 2][p.d] || 0; let df = (want - k.face + Math.PI * 5) % (Math.PI * 2) - Math.PI; k.face += df * Math.min(1, dt * 18); k.in.rotation.y = k.face; k.lift = p.carry; const riding = p.mount;
        pose(k, T, p.mv && !riding && !p.trap && !p.stun, dt); const bur = p.burrow > 0; k.in.visible = !bur && !(p.inv > 0 && !p.trap && S.t > 1.6 && Math.sin(T * 32) > 0.45); k.dirt.visible = bur;
        const air = riding === J.RIDE.saucer, X = p.x, Z = p.y, on = air && [[Math.floor(X + 0.08), Math.floor(Z + 0.08)], [Math.ceil(X - 0.08), Math.ceil(Z - 0.08)]].some(([a, b]) => { const c = J.inB(a, b) && S.cell[idx(a, b)]; return c === C.CRATE || c === C.BARREL; });
        k.up = (k.up || 0) + ((on ? 0.85 : air ? 0.1 + Math.sin(T * 4 + n) * 0.03 : 0) - (k.up || 0)) * Math.min(1, dt * 14); // a saucer lifts over crates
        k.in.position.y = air ? k.up + 0.27 : riding ? 0.42 : p.trap > 0 ? 0.12 : 0; k.in.rotation.z = p.trap > 0 ? Math.sin(T * 7 + n) * 0.14 : p.stun > 0 ? Math.sin(T * 12) * 0.1 : 0; for (const r in k.ride) { k.ride[r].visible = riding === +r; k.ride[r].rotation.y = +r === J.RIDE.saucer ? T * 2 : k.face; k.ride[r].position.y = air ? k.up : 0; }
        k.jelly.visible = p.trap > 0; if (p.trap > 0) { const a = p.trap < 1.6 ? 0.1 : 0.05, w = Math.sin(T * (p.trap < 1.6 ? 22 : 8) + n) * a; k.jelly.scale.set(1 + w, 1 - w, 1 + w); k.jelly.material.color.copy(FC[flavour(S, p.hitBy >= 0 ? p.hitBy : n)]); }
        k.shield.visible = p.shield > 0; k.shield.material.opacity = p.shield < 0.7 ? 0.35 * Math.abs(Math.sin(T * 14)) : 0.35; k.stars.visible = p.stun > 0; k.stars.rotation.y = T * 5; k.ring.scale.setScalar(n === me ? 1.12 + Math.sin(T * 4) * 0.05 : 0.9); k.ring.material.opacity = ghost ? 0.3 : 0.9;
        if (ghost !== k.ghost) { k.ghost = ghost; const m = ghost ? (MAT.gh = MAT.gh || std({ vertexColors: true, transparent: true, opacity: 0.35 })) : MAT.v; for (const q of [k.body, k.fl, k.fr, k.al, k.ar]) if (q) { q.material = m; q.castShadow = !ghost; } }
      });
      // bits flying about
      A.drop.count = A.chip.count = 0;
      A.parts = A.parts.filter((q) => { q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0) return false; put(A.drop, q.x, q.y, q.z, q.s); tint(A.drop, q.c); return true; });
      A.chips = A.chips.filter((q) => { q.t -= dt; q.vy -= 14 * dt; q.x += q.vx * dt; q.y = Math.max(0.05, q.y + q.vy * dt); q.z += q.vz * dt; q.r += dt * 7; if (q.y < 0.06) { q.vx *= 0.9; q.vz *= 0.9; } if (q.t <= 0) return false; const s = q.s * Math.min(1, q.t * 4); put(A.chip, q.x, q.y, q.z, s, s * 0.6, s * 1.3, q.r, q.r); tint(A.chip, q.c); return true; }); done(A.drop); done(A.chip);
      // follow
      const f = S.P[o.watch ?? me] || S.P[0], t = Math.tan(cam.fov * Math.PI / 360), hx = dist * t * cam.aspect, hz = dist * t * 1.18, cl = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));
      const tx = cl(f.x, hx - (cam.aspect > 1 ? 3.6 : 2.4), W + (cam.aspect > 1 ? 2.6 : 1.4) - hx), tz = cl(f.y, hz - 3, H + 1.8 - hz); if (!A.focus) { A.focus = 1; look.set(tx, 0, tz); } else { const e = 1 - Math.exp(-dt * 7); look.x += (tx - look.x) * e; look.z += (tz - look.z) * e; }
      A.shake *= Math.exp(-dt * 8); const sh = o.calm ? 0 : A.shake, d = dist * (o.zoom || 1), sx = Math.sin(T * 71) * sh, sz = Math.cos(T * 83) * sh;
      cam.position.set(look.x + sx, d * Math.sin(TILT), look.z + d * Math.cos(TILT) + sz); cam.lookAt(look.x + sx, 0.3, look.z + sz); scene.fog.near = d + 9; scene.fog.far = d + 34; lamp(look.x, look.z); R.render(scene, cam);
    }
    function lamp(x, z) { sun.position.set(x - 7, 17, z + 7); sun.target.position.set(x, 0, z); }
    const pv = new V3(); function toScreen(x, y, z) { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * size[0], (1 - pv.y) / 2 * size[1]]; }

    // ---- menu stage: the cast on a pantry shelf
    let stage = null, crew = [], shelf = null;
    function menu(dt, sel, solo, side = 0) { // solo = just the chosen critter, turning; side shifts it left/right of centre
      if (!stage) {
        stage = new T3.Group(); scene.add(stage); const tex = texOf(cv(256, 256, (g) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e0344b88'; for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 32, 256); g.fillRect(0, i * 64, 256, 32); } }), true); tex.repeat.set(16, 16);
        const m = new T3.Mesh(new T3.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std({ map: tex, roughness: 0.95 })); m.receiveShadow = true; stage.add(m);
        shelf = new T3.Group(); stage.add(shelf); for (let i = 0; i < 9; i++) { const g = new T3.Group(), s = 2.6 + (i * 7 % 4) * 0.45; const a = new T3.Mesh(jarG[i % 8], MAT.jamv), b = new T3.Mesh(glassG, MAT.glass); a.castShadow = true; g.add(a, b); g.scale.setScalar(s); g.position.set((i - 4) * 2.25, 0, -3.6 - (i % 2) * 1.3); g.rotation.y = i * 1.3; shelf.add(g); }
        crew = J.CHARS.map((c, i) => { const k = man(i, i); k.ring.visible = false; stage.add(k.g); return k; });
      }
      const tall = cam.aspect < 1; if (arena) arena.visible = false; world = null; stage.visible = true; const T = performance.now() / 1000; scene.background = col('#f9d9b4'); scene.fog = new T3.Fog(scene.background, tall ? 32 : 20, tall ? 48 : 36); sun.color.copy(col('#fff0d8')); sun.intensity = 0.95; hemi.intensity = 0.42; hemi.color.set(0xffffff);
      crew.forEach((k, i) => { const on = i === sel; k.g.visible = !solo || on; if (solo) { k.g.position.set(0, 0, 0); k.g.scale.setScalar(1.7); k.in.rotation.y = T * 0.9; pose(k, T, true, dt * 0.55); } else { const a = (i - 3.5) / 3.5, hop = Math.max(0, Math.sin(T * 2.4 + i * 1.9)) ** 6 * 0.35; if (tall) k.g.position.set(((i % 4) - 1.5) * 1.12 + (i < 4 ? -0.28 : 0.28), hop, i < 4 ? -1.5 : 1.9); else k.g.position.set(a * 4.6, hop, a * a * 0.9 - 0.4); k.g.scale.setScalar(tall ? 0.95 : 1.3); k.in.rotation.y = -a * 0.35 + Math.sin(T * 0.7 + i) * 0.12; pose(k, T, false, dt); } });
      const z = solo ? (tall ? 19 : 10.8) : tall ? 27 : 15.5; cam.position.set(side * -1.0, solo ? 2.6 : tall ? 6.5 : 2.7, z); cam.lookAt(side * -1.0, solo ? (tall ? -1.35 : 0.95) : tall ? 0.5 : 1.05, 0); lamp(0, 0); R.render(scene, cam);
    }
    function portraits(n = 160) { // little faces for buttons
      const keep = size.slice(), s2 = new T3.Scene(); s2.environment = scene.environment; const l = new T3.DirectionalLight(0xffffff, 0.95); l.position.set(-2, 4, 5); s2.add(l, new T3.HemisphereLight(0xffffff, 0xb08a7a, 0.5)); const c = new T3.PerspectiveCamera(24, 1, 0.1, 20); c.position.set(0.5, 1.15, 3.1); c.lookAt(0, 0.82, 0);
      const T = document.createElement('canvas'); T.width = T.height = n; const g = T.getContext('2d'); R.setPixelRatio(1); R.setSize(n, n, false); R.setClearColor(0, 0); const out = J.CHARS.map((_, i) => { const k = man(i, i); k.ring.visible = false; k.in.rotation.y = 0.15; s2.add(k.g); R.render(s2, c); s2.remove(k.g); g.clearRect(0, 0, n, n); g.drawImage(canvas, 0, 0); return T.toDataURL('image/webp', 0.9); }); resize(keep[0], keep[1]); return out;
    }
    return { frame, menu, event, resize, easy, portraits, toScreen, vis, info: () => R.info.render, reset: () => { world = null; } };
  }
  globalThis.JV = { View, flavour };
})();
