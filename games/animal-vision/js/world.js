// The meadow: terrain, wind-blown grass, broadleaf trees, Poly Haven plants (CC0), distant hills, physical sky.
// All colours are linear (the vision pass tone-maps). Every material is patched with its UV reflectance for bee eyes.
'use strict';
(() => {
  const AV = window.AV;
  const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();

  // ---------- terrain shape ----------
  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, z) => { let s = 0, a = 1, f = 1; for (let i = 0; i < 5; i++) { s += a * noise(x * f, z * f); a *= 0.5; f *= 2.03; } return s / 1.94; };
  // flat meadow in the middle (r < 40 m), rolling hills beyond
  AV.heightAt = (x, z) => {
    const r = Math.hypot(x, z), m = Math.min(1, Math.max(0, (r - 40) / 160));
    return (fbm(x * 0.02, z * 0.02) - 0.5) * 1.2 + m * m * (fbm(x * 0.008 + 7, z * 0.008 + 3) * 38);
  };

  // a farm track winding through the meadow (grass and flowers avoid it; the ground shader paints it)
  AV.pathX = (z) => 9 + Math.sin(z * 0.025) * 6 + Math.sin(z * 0.071) * 1.5;
  AV.onPath = (x, z, pad = 0) => Math.abs(z) < 140 && Math.abs(x - AV.pathX(z)) < 1.25 + pad;

  // ---------- canvas textures (trees, midges) ----------
  function leafTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) {
      const px = 128 + (r() - 0.5) * 210, py = 128 + (r() - 0.5) * 210; if (Math.hypot(px - 128, py - 128) > 110) continue;
      const g = 70 + r() * 70, ang = r() * Math.PI * 2, L = 14 + r() * 12;
      x.save(); x.translate(px, py); x.rotate(ang);
      x.fillStyle = `rgb(${(g * 0.45) | 0},${g | 0},${(g * 0.25) | 0})`;
      x.beginPath(); x.moveTo(0, -L); x.quadraticCurveTo(L * 0.55, 0, 0, L); x.quadraticCurveTo(-L * 0.55, 0, 0, -L); x.fill();
      x.strokeStyle = `rgba(20,40,10,.5)`; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -L); x.lineTo(0, L); x.stroke(); x.restore();
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  // small meadow flowers as cross-quads: daisy, buttercup, clover (UV values illustrative, labelled B in facts)
  function wildTexture(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const stem = (bx, by, h) => { x.strokeStyle = '#3f6b25'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx, 128); x.quadraticCurveTo(bx + 6, 128 - h / 2, bx, by); x.stroke(); };
    const heads = [[64, 38], [36, 62], [92, 58]];
    for (const [hx, hy] of heads) {
      stem(hx, hy, 128 - hy);
      if (kind === 'daisy') { x.fillStyle = '#f6f4ee'; for (let i = 0; i < 14; i++) { x.save(); x.translate(hx, hy); x.rotate(i / 14 * 6.28); x.beginPath(); x.ellipse(0, -8, 2.6, 7, 0, 0, 6.28); x.fill(); x.restore(); } x.fillStyle = '#e8b818'; x.beginPath(); x.arc(hx, hy, 4.5, 0, 6.28); x.fill(); }
      if (kind === 'buttercup') { x.fillStyle = '#f2cf1b'; for (let i = 0; i < 5; i++) { x.save(); x.translate(hx, hy); x.rotate(i / 5 * 6.28); x.beginPath(); x.ellipse(0, -6, 5, 6.5, 0, 0, 6.28); x.fill(); x.restore(); } x.fillStyle = '#c9a00f'; x.beginPath(); x.arc(hx, hy, 3, 0, 6.28); x.fill(); }
      if (kind === 'clover') { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, rr = Math.random() * 8; x.fillStyle = Math.random() < 0.5 ? '#c4709f' : '#a85486'; x.beginPath(); x.ellipse(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr * 1.1, 2.4, 3.6, a, 0, 6.28); x.fill(); } }
    }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function barkTexture() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#4a3b2c'; x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 140; i++) { const v = 40 + Math.random() * 60; x.fillStyle = `rgba(${v},${v * 0.8},${v * 0.6},.6)`; x.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 10 + Math.random() * 60); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  // ---------- broadleaf tree: tapered trunk + branches + leaf-card crown, merged into two meshes ----------
  function treeGeometries(seed) {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const wood = [], leaves = [];
    const H = 5 + r() * 3, trunk = new THREE.CylinderGeometry(0.18, 0.32, H, 7, 1); trunk.translate(0, H / 2, 0); wood.push(trunk);
    const crownC = new THREE.Vector3(0, H + 1.2, 0), crownR = new THREE.Vector3(2.6 + r(), 2 + r() * 0.8, 2.6 + r());
    for (let i = 0; i < 6; i++) { // branches toward the crown
      const a = (i / 6) * Math.PI * 2 + r(), L = 2.2 + r(), b = new THREE.CylinderGeometry(0.05, 0.11, L, 5); b.translate(0, L / 2, 0);
      b.rotateZ(0.9 + r() * 0.3); b.rotateY(a); b.translate(0, H - 1.2 - r() * 1.2, 0); wood.push(b);
    }
    const card = new THREE.PlaneGeometry(1.5, 1.5);
    for (let i = 0; i < 95; i++) { // cards scattered through an ellipsoid shell; normals point outward for soft lighting
      const u = r() * 2 - 1, t = r() * Math.PI * 2, k = Math.cbrt(0.35 + r() * 0.65);
      const d = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(t), u, Math.sqrt(1 - u * u) * Math.sin(t));
      const p = d.clone().multiply(crownR).multiplyScalar(k).add(crownC);
      const g = card.clone(); g.rotateX(r() * Math.PI); g.rotateY(r() * Math.PI); g.translate(p.x, p.y, p.z);
      const n = g.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, d.x, d.y * 0.7 + 0.3, d.z);
      leaves.push(g);
    }
    return { wood: merge(wood), leaves: merge(leaves), height: H + 3.5 };
  }
  function bushGeometry(seed) {
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), cards = [];
    const card = new THREE.PlaneGeometry(1.2, 1.2);
    for (let i = 0; i < 40; i++) {
      const u = r() * 2 - 1, t = r() * 6.28, d = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(t), Math.abs(u), Math.sqrt(1 - u * u) * Math.sin(t));
      const p = d.clone().multiply(new THREE.Vector3(2.2, 1.3, 1.4)).multiplyScalar(Math.cbrt(0.3 + r() * 0.7)).add(new THREE.Vector3(0, 0.6, 0));
      const g = card.clone(); g.rotateX(r() * Math.PI); g.rotateY(r() * Math.PI); g.translate(p.x, p.y, p.z);
      const n = g.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, d.x, d.y * 0.7 + 0.3, d.z); cards.push(g);
    }
    return merge(cards);
  }
  function merge(geos) { // r128 has BufferGeometryUtils only in examples; a tiny non-indexed merge is enough here
    const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
    const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const size = parts[0].attributes[name].itemSize, arr = new Float32Array(n * size); let o = 0;
      for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    return out;
  }

  // ---------- build ----------
  AV.buildWorld = async function (renderer, quality, onProgress) {
    const scene = new THREE.Scene(), Q = quality;
    AV.U.uNight = AV.U.uNight || { value: 0 };
    const world = { scene, colliders: [], flowers: [], update: null };
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 28), THREE.MathUtils.degToRad(35));
    world.sunDir = sunDir;

    // sky: gradient dome, sun or moon glow, drifting fbm clouds, stars at night (linear HDR, tone-mapped later).
    // Bee eyes get a UV-rich sky: skylight carries a lot of ultraviolet (B: no spectral sky model here).
    AV.U.uNight = AV.U.uNight || { value: 0 };
    const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uSun: { value: sunDir }, uBee: AV.U.uBee, uNight: AV.U.uNight, uTime: AV.U.uTime },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w; }',
      fragmentShader: `uniform vec3 uSun; uniform float uBee, uNight, uTime; varying vec3 vP;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vn(p); p *= 2.07; a *= .5; } return s; }
        void main(){ vec3 d = normalize(vP); float h = clamp(d.y, -.2, 1.);
          vec3 zen = mix(vec3(.06,.19,.6), vec3(.004,.008,.022), uNight), hor = mix(vec3(.6,.72,.86), vec3(.02,.03,.055), uNight);
          vec3 c = mix(hor, zen, pow(max(h, 0.), .45));
          float s = max(dot(d, uSun), 0.);
          c += mix(vec3(1.,.85,.6) * (pow(s, 8.) * .35 + pow(s, 900.) * 40.), vec3(.6,.7,.9) * (pow(s, 30.) * .05 + pow(s, 3000.) * 6.), uNight);
          // clouds on a virtual plane above the land
          vec2 cp = d.xz / max(d.y, .03) * .9 + vec2(uTime * .004, uTime * .0015);
          float n = fbm(cp * 1.3), cov = smoothstep(.5, .78, n) * smoothstep(.0, .18, d.y);
          vec3 cl = mix(vec3(.62,.66,.74), vec3(1.25,1.2,1.12), smoothstep(.5, .9, fbm(cp * 1.3 + vec2(.08, .05) * uSun.xz)));
          cl = mix(cl, vec3(.02,.025,.04), uNight);
          c = mix(c, cl, cov * .85);
          // stars
          vec2 sp = d.xz / (d.y + 1.) * 700.; vec2 cell = floor(sp); float st = step(.997, h21(cell)) * smoothstep(.35, .0, length(fract(sp) - .5)) * smoothstep(.05, .3, d.y) * (1. - cov);
          c += vec3(.9, .95, 1.) * st * uNight * 1.5;
          c = mix(c, mix(vec3(.45,.5,.44), vec3(.01,.012,.015), uNight), smoothstep(0., -.15, d.y));
          if (uBee > .5) c = mix(vec3(.55,.62,.75), vec3(.18,.36,.95), pow(max(h,0.), .6)) * 1.3 * (1. - .97 * uNight);
          gl_FragColor = vec4(c * 1.25, 1.); }` });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), skyMat); sky.frustumCulled = false; scene.add(sky); world.sky = sky;
    world.setBee = (on) => { world.bee = on; applyFog(); };
    const fogC = lin(0xaec3d3), fogNight = lin(0x0b0f18), fogDusk = lin(0x9a8a86);
    scene.fog = new THREE.FogExp2(fogC.clone(), 0.0009);
    const applyFog = () => { const m = world.time || 'day'; scene.fog.color.copy(m === 'night' ? fogNight : m === 'dusk' ? fogDusk : world.bee ? lin(0xa9c2d8) : fogC); };

    // light
    const hemi = new THREE.HemisphereLight(lin(0xcfe3ff), lin(0x5b6a3a), 0.85); scene.add(hemi);
    const sun = new THREE.DirectionalLight(lin(0xfff0d8), 3.2);
    sun.position.copy(sunDir).multiplyScalar(80);
    sun.castShadow = Q.shadows > 0;
    sun.shadow.mapSize.set(Q.shadows, Q.shadows);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target); world.sun = sun;
    // time of day: day (trials), dusk, night (cat and owl). Night is moonlight: dim and blue-ish, never black.
    const moonDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 35), THREE.MathUtils.degToRad(220));
    let lightDir = sunDir;
    world.setTime = (m) => {
      world.time = m; applyFog();
      const P = { day: [0xfff0d8, 3.2, 0xcfe3ff, 0x5b6a3a, 0.85, 0, sunDir], dusk: [0xffb27a, 1.4, 0x8f95b8, 0x3a3328, 0.45, 0.35, new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(86), THREE.MathUtils.degToRad(35))], night: [0x9fb4ff, 0.05, 0x3a4a78, 0x0c0d10, 0.018, 1, moonDir] }[m];
      sun.color.copy(lin(P[0])); sun.intensity = P[1]; hemi.color.copy(lin(P[2])); hemi.groundColor.copy(lin(P[3])); hemi.intensity = P[4];
      AV.U.uNight.value = P[5]; lightDir = P[6]; skyMat.uniforms.uSun.value = lightDir;
    };
    world.setLightDir = (v) => { lightDir = v || lightDir; skyMat.uniforms.uSun.value = lightDir; };
    world.follow = (p) => { sun.target.position.set(Math.round(p.x / 4) * 4, 0, Math.round(p.z / 4) * 4); sun.position.copy(sun.target.position).addScaledVector(lightDir, 120); };

    // textures
    const tl = new THREE.TextureLoader(), base = 'assets/';
    const tex = (p, srgb, rep) => new Promise((res) => tl.load(base + p, (t) => { if (srgb) t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); res(t); }, undefined, () => res(null)));
    const [gDiff, gNor, pDiff] = await Promise.all([tex('ground/leafy_grass.webp', true, 160), tex('ground/leafy_grass_nor.webp', false, 160), tex('ground/grass_path_2.webp', true)]);
    onProgress(0.25);

    // terrain with vertex tint for variety
    const seg = Q.terrain, geo = new THREE.PlaneGeometry(1200, 1200, seg, seg); geo.rotateX(-Math.PI / 2);
    { const p = geo.attributes.position, col = new Float32Array(p.count * 3);
      // denser vertices near the middle: squeeze grid toward the centre so the meadow is detailed and hills are cheap
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), z = p.getZ(i); const k = (v) => Math.sign(v) * Math.pow(Math.abs(v) / 600, 1.9) * 600; x = k(x); z = k(z);
        p.setXYZ(i, x, AV.heightAt(x, z), z);
        const n = fbm(x * 0.05 + 3, z * 0.05), r = Math.hypot(x, z), d = Math.min(1, r / 300);
        // fields: irregular patches with their own tone (hay, pasture, fresh green) beyond the meadow
        const fx = Math.floor((x + fbm(x * 0.01, z * 0.01) * 40) / 70), fz = Math.floor((z + fbm(z * 0.01 + 5, x * 0.01) * 40) / 55), f = hash(fx, fz);
        const field = f < 0.18 ? [0.95, 0.85, 0.5] : f < 0.45 ? [0.62, 0.8, 0.42] : f < 0.75 ? [0.5, 0.7, 0.38] : [0.42, 0.6, 0.34];
        const fw = Math.min(1, Math.max(0, (r - 60) / 60));
        const c = new THREE.Color().setRGB(0.55 + n * 0.3, 0.68 + n * 0.25, 0.42 + n * 0.12).lerp(new THREE.Color(...field), fw * 0.8).multiplyScalar(1 - d * 0.15);
        col.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); }
    const groundM = AV.patchMaterial(new THREE.MeshStandardMaterial({ map: gDiff, normalMap: gNor, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 1, vertexColors: true, color: lin(0x6f8c45) }), { uv: 0.04 });
    // the farm track: a second texture painted where the path runs (world-space mask in the fragment shader)
    if (pDiff) groundM.onBeforeCompile = ((prev) => (sh, rr) => { prev(sh, rr);
      sh.uniforms.tPath = { value: pDiff };
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = 'uniform sampler2D tPath; varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
        { float px = 9. + sin(vWP.z * .025) * 6. + sin(vWP.z * .071) * 1.5, e = abs(vWP.x - px) + (sin(vWP.z * 1.7) + sin(vWP.z * 3.1 + vWP.x)) * .08;
          float m = (1. - smoothstep(.85, 1.35, e)) * step(abs(vWP.z), 140.); vec3 pc = texture2D(tPath, vWP.xz * .35).rgb;
          diffuseColor.rgb = mix(diffuseColor.rgb, pc * vec3(.5, .45, .38), m); }
        #include <color_fragment>`); })(groundM.onBeforeCompile);
    groundM.customProgramCacheKey = () => 'av-ground';
    const ground = new THREE.Mesh(geo, groundM); ground.receiveShadow = true; scene.add(ground);

    // distant mountains: a ring of ridges, faded by fog for depth
    { const ring = new THREE.CylinderGeometry(2600, 2600, 1, 220, 6, true), p = ring.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x);
        const h = 90 + fbm(Math.cos(a) * 6 + 20, Math.sin(a) * 6) * 520 + fbm(Math.cos(a) * 20, Math.sin(a) * 20) * 120;
        p.setXYZ(i, x * (1 - (y + 0.5) * 0.25), (y + 0.5) * h - 30, z * (1 - (y + 0.5) * 0.25)); }
      ring.computeVertexNormals();
      const mm = AV.patchMaterial(new THREE.MeshLambertMaterial({ color: lin(0x5b7286), side: THREE.DoubleSide, fog: false }), { uv: 0.1 });
      const mountains = new THREE.Mesh(ring, mm); scene.add(mountains); mm.customProgramCacheKey = () => 'av-mountains';
      // own haze: blend toward sky colour by height
      mm.onBeforeCompile = ((prev) => (sh, r) => { prev(sh, r); sh.uniforms.uNightM = AV.U.uNight; sh.fragmentShader = 'uniform float uNightM;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.42,.55,.7) * (1. - .97 * uNightM), .6);\n#include <dithering_fragment>'); })(mm.onBeforeCompile);
    }
    // nearer ridge: greener hills between the meadow and the mountains, lit and fogged like the land
    { const ring = new THREE.CylinderGeometry(1250, 1250, 1, 260, 4, true), p = ring.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + 0.5, a = Math.atan2(z, x);
        const h = 40 + fbm(Math.cos(a) * 9 + 3, Math.sin(a) * 9) * 160; p.setXYZ(i, x * (1 - y * 0.35), y * h - 15, z * (1 - y * 0.35)); }
      ring.computeVertexNormals();
      const hm = AV.patchMaterial(new THREE.MeshLambertMaterial({ color: lin(0x4f6a3c), side: THREE.DoubleSide }), { uv: 0.05 });
      scene.add(new THREE.Mesh(ring, hm)); }
    onProgress(0.35);

    // where flowers grow, the grass is short (grazed), otherwise real-size flowers vanish in it
    let cs = 99; const cr = () => ((cs = (cs * 16807) % 2147483647) / 2147483647);
    const clumps = Array.from({ length: 34 }, () => { const a = cr() * 6.28, d = 6 + cr() * 36; return [Math.cos(a) * d, Math.sin(a) * d]; });
    world.clumps = clumps;
    const st = AV.STAGE_SPOT;
    const short = (x, z) => (x > -3.2 && x < 3.2 && z > -6 && z < 3.2) || (x - st[0]) ** 2 + (z - st[1]) ** 2 < 6 || clumps.some(([cx, cz]) => (x - cx) ** 2 + (z - cz) ** 2 < 4.5);
    // grass blades: one instanced draw, wind in the vertex shader, normals up so the field reads as soft and sunlit
    { // curved, tapered blade in three segments (no flat triangular shards up close); dark roots, light tips
      const blade = new THREE.BufferGeometry(), w = 0.022, pos = [], nrm = [], col = [], idx = [];
      const rows = [[0, 1, 0], [0.3, 0.82, 0.02], [0.62, 0.55, 0.07], [0.88, 0.26, 0.15]];
      rows.forEach(([y, k, z], i) => { pos.push(-w * k, y, z, w * k, y, z); nrm.push(-0.25, 1, 0.3, 0.25, 1, 0.3); const c = 0.25 + i * 0.3; col.push(c, c, c, c, c, c); });
      pos.push(0, 1, 0.24); nrm.push(0, 1, 0.3); col.push(1.2, 1.2, 1.2);
      for (let i = 0; i < 3; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } idx.push(6, 7, 8);
      blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      blade.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); blade.setIndex(idx);
      const m = AV.patchMaterial(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true }), { uv: 0.04, wind: 0.22 });
      // blades are thin and translucent: light both sides as the front (otherwise the undersides render near-black up close)
      { const prev = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { prev && prev(sh, r); sh.fragmentShader = sh.fragmentShader.replace('( gl_FrontFacing ) ? vLightFront : vLightBack', 'vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack', 'vIndirectFront'); };
        m.customProgramCacheKey = () => (key ? key() : '') + '|blade'; }
      const n = Q.grass, mesh = new THREE.InstancedMesh(blade, m, n), o = new THREE.Object3D(), c = new THREE.Color();
      let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < n; i++) {
        let rad = 52 * Math.pow(r(), 0.62), a = r() * Math.PI * 2, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        if (AV.onPath(x, z, -0.35)) { x += 2.6 * Math.sign(x - AV.pathX(z) || 1); }
        o.position.set(x, AV.heightAt(x, z) - 0.02, z); o.rotation.set((r() - 0.5) * 0.7, r() * Math.PI, (r() - 0.5) * 0.7);
        const h = (0.22 + r() * r() * 0.6) * (short(x, z) ? 0.28 : 1); o.scale.set(0.7 + r() * 0.8, h, 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
        const dry = r() < 0.12, k = 0.8 + r() * 0.4; c.setRGB(dry ? 0.2 * k : (0.05 + r() * 0.04) * k, dry ? 0.17 * k : (0.12 + r() * 0.06) * k, dry ? 0.06 * k : 0.02 * k); mesh.setColorAt(i, c);
      }
      mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); world.grass = mesh; world.dense = [mesh];
    }
    onProgress(0.45);

    // trees: three variants, instanced; near ones cast shadows
    { const leafT = leafTexture(), barkT = barkTexture(); barkT.repeat.set(2, 3);
      const leafM = AV.patchMaterial(new THREE.MeshLambertMaterial({ map: leafT, alphaTest: 0.5, side: THREE.DoubleSide, color: lin(0xc4d49a) }), { uv: 0.04, wind: 0.02 });
      const woodM = AV.patchMaterial(new THREE.MeshLambertMaterial({ map: barkT }), { uv: 0.04 });
      let s = 21; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const spots = [];
      for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 34 + r() * 30; spots.push([Math.cos(a) * d, Math.sin(a) * d, 1]); } // meadow edge
      // woodland clumps on the hills (trees grow in groups, not evenly sprinkled)
      const clumpsN = Math.max(6, Math.round(Q.farTrees / 9));
      for (let c = 0; c < clumpsN; c++) { const a = r() * Math.PI * 2, d = 85 + r() * 250, cx = Math.cos(a) * d, cz = Math.sin(a) * d, n = 5 + ((r() * 9) | 0), sp = 6 + r() * 10;
        for (let i = 0; i < n; i++) spots.push([cx + (r() - 0.5) * sp * 2, cz + (r() - 0.5) * sp * 2, 0]); }
      const variants = [treeGeometries(5), treeGeometries(77), treeGeometries(913)];
      world.trees = [];
      variants.forEach((v, vi) => {
        const mine = spots.filter((_, i) => i % 3 === vi), o = new THREE.Object3D();
        const W = new THREE.InstancedMesh(v.wood, woodM, mine.length), L = new THREE.InstancedMesh(v.leaves, leafM, mine.length);
        mine.forEach(([x, z, near], i) => { const sc = 0.8 + r() * 0.6; o.position.set(x, AV.heightAt(x, z) - 0.2, z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(sc); o.updateMatrix(); W.setMatrixAt(i, o.matrix); L.setMatrixAt(i, o.matrix); if (near) world.trees.push({ x, z, h: v.height * sc }); });
        W.castShadow = L.castShadow = Q.shadows > 0; W.receiveShadow = L.receiveShadow = true; scene.add(W, L);
      });
    }
    // hedgerows along field edges on the hills
    { const leafT = leafTexture(), hm = AV.patchMaterial(new THREE.MeshLambertMaterial({ map: leafT, alphaTest: 0.5, side: THREE.DoubleSide, color: lin(0xa9bd84) }), { uv: 0.04, wind: 0.02 });
      const g = bushGeometry(7), pts = []; let s = 55; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let h = 0; h < 9; h++) { const a = r() * 6.28, d = 80 + r() * 160, len = 40 + r() * 80, dir = a + Math.PI / 2 + (r() - 0.5);
        for (let k = 0; k < len; k += 2.6) { const x = Math.cos(a) * d + Math.cos(dir) * k, z = Math.sin(a) * d + Math.sin(dir) * k; pts.push([x, z]); } }
      const im = new THREE.InstancedMesh(g, hm, pts.length), o = new THREE.Object3D();
      pts.forEach(([x, z], i) => { o.position.set(x, AV.heightAt(x, z) - 0.2, z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(0.8 + r() * 0.5); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.receiveShadow = true; scene.add(im); }
    // fence along the track: posts and two rails, one merged mesh
    { const barkT = barkTexture(), wm = AV.patchMaterial(new THREE.MeshLambertMaterial({ map: barkT, color: lin(0xb9a68a) }), { uv: 0.06 }), parts = [];
      let prev = null;
      for (let z = -70; z <= 70; z += 3) { const x = AV.pathX(z) - 2.1, y = AV.heightAt(x, z), post = new THREE.CylinderGeometry(0.06, 0.07, 1.25, 6); post.translate(x, y + 0.6, z); parts.push(post);
        if (prev) for (const ry of [0.55, 1.0]) { const a = new THREE.Vector3(prev[0], prev[1] + ry, prev[2]), b = new THREE.Vector3(x, y + ry, z), L = a.distanceTo(b);
          const rail = new THREE.CylinderGeometry(0.035, 0.035, L, 5); rail.rotateX(Math.PI / 2); rail.lookAt && 0;
          const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)); rail.applyMatrix4(m); rail.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); parts.push(rail); }
        prev = [x, y, z]; }
      const fence = new THREE.Mesh(merge(parts), wm); fence.castShadow = fence.receiveShadow = true; scene.add(fence); }
    world.wild = [];
    // wildflowers: cross-quads in three species, clustered, never on the track
    { const kinds = [['daisy', 0.08], ['buttercup', 0.5], ['clover', 0.12]], quad = new THREE.PlaneGeometry(0.22, 0.22); quad.translate(0, 0.11, 0);
      const cross = merge([quad.clone(), quad.clone().rotateY(Math.PI / 2)]); let s = 71; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const centres = Array.from({ length: 60 }, () => { const a = r() * 6.28, d = 3 + r() * 46; return [Math.cos(a) * d, Math.sin(a) * d]; });
      kinds.forEach(([k, uv], ki) => {
        const n = Math.round(Q.wild / 3), m = AV.patchMaterial(new THREE.MeshLambertMaterial({ map: wildTexture(k), alphaTest: 0.5, side: THREE.DoubleSide }), { uv, wind: 0.5 });
        const im = new THREE.InstancedMesh(cross, m, n), o = new THREE.Object3D();
        for (let i = 0; i < n; i++) { const [cx, cz] = centres[(r() * centres.length) | 0]; let x = cx + (r() - 0.5) * 7, z = cz + (r() - 0.5) * 7; if (AV.onPath(x, z, 0.3)) x += 3;
          o.position.set(x, AV.heightAt(x, z) - 0.01, z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(0.7 + r() * 0.8); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
        im.receiveShadow = true; scene.add(im); world.dense.push(im); world.wild.push(im); });
    }
    onProgress(0.55);

    // Poly Haven plants and rocks (CC0)
    const loader = new THREE.GLTFLoader();
    const gltf = (name) => new Promise((res) => loader.load(`${base}${name}/${name}.gltf`, (g) => res(g), undefined, () => res(null)));
    const [flower, fern, weed, sorrel, rock] = await Promise.all(['flower_empodium', 'fern_02', 'weed_plant_02', 'shrub_sorrel_01', 'rock_07'].map(gltf)); // street_rat loads with the cat/owl trials
    onProgress(0.85);
    const meshesOf = (g) => { const out = []; g && g.scene.updateMatrixWorld(true); g && g.scene.traverse((o) => o.isMesh && out.push(o)); return out; };
    // instance every sub-mesh of a model at the given transforms
    function scatter(g, n, place, uv, shadow) {
      if (!g) return;
      const o = new THREE.Object3D(), mats = [];
      for (let i = 0; i < n; i++) { place(o, i); o.updateMatrix(); mats.push(o.matrix.clone()); }
      for (const m of meshesOf(g)) {
        const mat = AV.patchMaterial(m.material.clone(), { uv, wind: 0.6 }), im = new THREE.InstancedMesh(m.geometry, mat, n), M = new THREE.Matrix4();
        mats.forEach((mm, i) => im.setMatrixAt(i, M.multiplyMatrices(mm, m.matrixWorld)));
        im.castShadow = !!shadow; im.receiveShadow = true; scene.add(im);
      }
    }
    let s = 99; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const ring = (o, minR, maxR, sc) => { const a = r() * 6.28, d = minR + Math.sqrt(r()) * (maxR - minR), x = Math.cos(a) * d, z = Math.sin(a) * d; o.position.set(x, AV.heightAt(x, z), z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(sc * (0.8 + r() * 0.5)); };
    // flower clumps: clustered, like a real meadow
    scatter(flower, Q.flowers, (o) => { const [cx, cz] = clumps[(r() * clumps.length) | 0], x = cx + (r() - 0.5) * 3, z = cz + (r() - 0.5) * 3; o.position.set(x, AV.heightAt(x, z), z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(0.9 + r() * 0.5); }, 0.6);
    scatter(weed, Math.round(Q.flowers * 0.5), (o) => ring(o, 2, 45, 1.4), 0.05);
    scatter(sorrel, Math.round(Q.flowers * 0.6), (o) => ring(o, 2, 45, 3), 0.08);
    scatter(fern, 70, (o) => ring(o, 30, 55, 1.6), 0.04, true);
    scatter(rock, 16, (o) => { ring(o, 10, 50, 6 + r() * 8); world.colliders.push(o.position.clone()); }, 0.12, true);
    world.models = { flower, rock };
    world.wild = world.wild || [];
    world.setWild = (on) => world.wild.forEach((m) => (m.visible = on));
    // porch lamp for the cat trial: a post and a warm point light (off unless a trial switches it on)
    { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 8), AV.patchMaterial(new THREE.MeshLambertMaterial({ color: lin(0x3a2e22) }), { uv: 0.05 }));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 2) }));
      const light = new THREE.PointLight(lin(0xffc27a), 0, 14, 2); const lamp = new THREE.Group();
      post.position.y = 1.2; bulb.position.y = 2.45; light.position.y = 2.45; lamp.add(post, bulb, light); lamp.visible = false;
      lamp.position.set(2.5, AV.heightAt(2.5, -3), -3); scene.add(lamp);
      world.setLamp = (on, intensity = 6) => { lamp.visible = on; light.intensity = on ? intensity : 0; }; world.lamp = lamp; }
    // props loaded on demand (e.g. the CC0 rat, scaled down to stand in for a field mouse)
    const propCache = {};
    world.loadProp = (name) => propCache[name] || (propCache[name] = gltf(name));

    // light dust and pollen in the sunlight
    { const n = 220, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([(r() - 0.5) * 30, 0.3 + r() * 4, (r() - 0.5) * 30], i * 3);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const motes = new THREE.Points(g, new THREE.PointsMaterial({ color: lin(0xfff3c4), size: 0.014, transparent: true, opacity: 0.4, depthWrite: false }));
      scene.add(motes); world.motes = motes; }

    // panoramic eyes render six cube faces: draw a quarter of the grass and flowers there (instances are randomly
    // ordered, so the first quarter is an even thinning)
    world.lowDetail = (on) => { for (const m of world.dense) { m.userData.full = m.userData.full || m.count; m.count = on ? Math.ceil(m.userData.full / 4) : m.userData.full; } };
    world.update = (t, cam) => {
      AV.U.uTime.value = t;
      if (world.motes) { world.motes.position.set(Math.round(cam.position.x / 30) * 30, 0, Math.round(cam.position.z / 30) * 30); world.motes.rotation.y = t * 0.01; world.motes.position.y = Math.sin(t * 0.3) * 0.2; }
      world.follow(cam.position);
    };
    onProgress(1);
    return world;
  };

  // Animal models (Sketchfab CC-BY / CC0, see assets/CREDITS.md), meshopt-compressed. Loaded on demand, normalised so
  // the longest side equals `size` metres and the feet sit at y = 0.
  AV.STAGE_SPOT = [-8, -12];
  const ANIMALS = { dragonfly: 0.075, bee: 0.017, horse: 2.45, cat: 0.765, eagle: 0.95, owl: 0.36, wolf: 1.55 };
  const animalCache = {};
  AV.loadAnimal = function (id) {
    if (animalCache[id]) return animalCache[id];
    if (AV.QUARANTINED && AV.QUARANTINED[id]) return Promise.resolve(null);
    const loader = new THREE.GLTFLoader(); if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
    return (animalCache[id] = new Promise((res) => loader.load(`assets/animals/${id}.glb`, (g) => {
      const root = g.scene; root.updateMatrixWorld(true);
      // skinned meshes: measure the posed vertices (the bind-pose box can be off by the skeleton's own scale)
      const box = new THREE.Box3(), v = new THREE.Vector3();
      root.traverse((o) => {
        if (o.isSkinnedMesh && o.geometry.attributes.position.array instanceof Float32Array) { o.skeleton.update(); const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 7) { o.boneTransform(i, v); box.expandByPoint(v.applyMatrix4(o.matrixWorld)); } }
        else if (o.isMesh) box.expandByObject(o);
      });
      const sz = box.getSize(new THREE.Vector3()), k = ANIMALS[id] / Math.max(sz.x, sz.y, sz.z);
      const wrap = new THREE.Group(); root.scale.multiplyScalar(k); root.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k); wrap.add(root);
      root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (id !== 'dragonfly' && id !== 'bee') { m.transparent = false; m.alphaTest = 0; m.opacity = 1; m.depthWrite = true; } }); ms.forEach((m) => AV.patchMaterial(m, { uv: id === 'bee' || id === 'dragonfly' ? 0.12 : 0.06 })); } });
      wrap.userData = { clips: g.animations, id };
      if (id === 'cat') AV.dressCat(wrap);
      res(wrap);
    }, undefined, (e) => { console.warn('animal', id, e); res(null); })));
  };

  // Idle life for static scans (eagle, owl): the head region turns and nods about a pivot, the body breathes. Done in
  // the vertex shader in world space, so it works whatever the model's internal axes are. Shadows keep the rest pose.
  AV.addIdle = function (obj, o = {}) {
    const box = new THREE.Box3().setFromObject(obj), h = box.max.y - box.min.y, U = { uIdlePivot: { value: new THREE.Vector3() }, uIdleH0: { value: 0 }, uIdleH1: { value: 0 }, uIdleYaw: { value: 0 }, uIdlePitch: { value: 0 }, uIdleBreath: { value: 0 } };
    const local = { pivot: (o.pivot ?? 0.64), h0: o.h0 ?? 0.6, h1: o.h1 ?? 0.72, yaw: o.yaw ?? 0.6, pitch: o.pitch ?? 0.12 };
    const base = obj.position.clone(), minY = box.min.y - base.y, cx = (box.min.x + box.max.x) / 2 - base.x, cz = (box.min.z + box.max.z) / 2 - base.z;
    obj.traverse((m) => {
      if (!m.isMesh || m.isSkinnedMesh) return; const mat = m.material, prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
      mat.onBeforeCompile = (sh, r) => { prev && prev(sh, r); Object.assign(sh.uniforms, U);
        sh.vertexShader = 'uniform vec3 uIdlePivot; uniform float uIdleH0, uIdleH1, uIdleYaw, uIdlePitch, uIdleBreath;\n' + sh.vertexShader.replace('#include <project_vertex>', `
          vec4 wpI = modelMatrix * vec4(transformed, 1.0); float wI = smoothstep(uIdleH0, uIdleH1, wpI.y);
          vec3 rel = wpI.xyz - uIdlePivot; float cy = cos(uIdleYaw * wI), sy = sin(uIdleYaw * wI), cp = cos(uIdlePitch * wI), sp = sin(uIdlePitch * wI);
          rel = vec3(cy * rel.x + sy * rel.z, rel.y, -sy * rel.x + cy * rel.z); rel = vec3(rel.x, cp * rel.y - sp * rel.z, sp * rel.y + cp * rel.z);
          wpI.xyz = uIdlePivot + rel;
          wpI.xz += (wpI.xz - uIdlePivot.xz) * uIdleBreath * (1.0 - wI) * smoothstep(uIdleH0 - 0.4 * (uIdleH1 - uIdleH0), uIdleH0, wpI.y);
          vec4 mvPosition = viewMatrix * wpI; gl_Position = projectionMatrix * mvPosition;`); };
      mat.customProgramCacheKey = () => (key ? key() : '') + '|idle'; mat.needsUpdate = true;
    });
    // head behaviour: hold, glance to a new direction, hold again (birds turn their heads in quick saccades)
    let target = 0, cur = 0, next = 0, nod = 0;
    obj.userData.idleUpdate = (t, dt) => {
      if (t > next) { target = (Math.random() * 2 - 1) * local.yaw; next = t + 1.2 + Math.random() * 2.8; nod = (Math.random() - 0.5) * local.pitch; }
      cur += (target - cur) * Math.min(1, dt * 7);
      const p = obj.position; U.uIdlePivot.value.set(p.x + cx, p.y + minY + h * local.pivot, p.z + cz);
      U.uIdleH0.value = p.y + minY + h * local.h0; U.uIdleH1.value = p.y + minY + h * local.h1;
      U.uIdleYaw.value = cur; U.uIdlePitch.value += (nod - U.uIdlePitch.value) * Math.min(1, dt * 4); U.uIdleBreath.value = 0.012 * Math.sin(t * 2.4);
    };
  };

  // The original cat (src/cat/build_cat.py): shell fur over the vertex-colour tabby coat, slit-pupil eyes, whiskers.
  function irisTexture() {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), img = x.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const r = j / n, a = (i / n) * Math.PI * 2, px = r * Math.cos(a), py = r * Math.sin(a), k = (j * n + i) * 4;
      let col = [74, 58, 40];                                                    // dark rim of the eye
      if (r < 0.3) { const t = r / 0.3; col = [200 - 60 * t, 170 - 50 * t + 20 * Math.sin(a * 23), 60 - 20 * t]; } // amber-green iris with fibres
      if (r < 0.3 && Math.abs(px) < 0.028 && Math.abs(py) < 0.27) col = [6, 6, 8]; // vertical slit pupil (cats: daylight constriction)
      img.data.set([col[0], col[1], col[2], 255], k);
    }
    x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.flipY = false; return t;
  }
  AV.dressCat = function (wrap) {
    const shellsN = AV.FUR_SHELLS ?? 8, furLen = 0.0055, iris = irisTexture();
    const meshes = []; wrap.traverse((o) => o.isSkinnedMesh && meshes.push(o));
    for (const m of meshes) {
      const name = m.material.name;
      if (name === 'eye') { m.material = AV.patchMaterial(new THREE.MeshPhysicalMaterial({ map: iris, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, skinning: true }), { uv: 0.05 }); m.material.customProgramCacheKey = () => 'cat-eye'; continue; }
      if (name === 'nose') { m.material = AV.patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, skinning: true }), { uv: 0.05 }); m.material.customProgramCacheKey = () => 'cat-nose'; continue; }
      m.material = AV.patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, skinning: true }), { uv: 0.06 }); // r128: skinned meshes need skinning:true or they render in rest pose
      m.material.customProgramCacheKey = () => 'cat-skin';
      // shells: the same skinned surface pushed out along its normals; each layer keeps fewer 'hairs'
      for (let i = 1; i <= shellsN; i++) {
        const f = i / shellsN, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: false, side: THREE.FrontSide, skinning: true });
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.uShell = { value: f }; sh.uniforms.uLen = { value: furLen };
          sh.vertexShader = 'uniform float uShell, uLen; varying vec3 vFurP;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n vFurP = position; transformed += objectNormal * uLen * uShell; transformed.y -= uLen * .35 * uShell * uShell;');
          sh.fragmentShader = 'uniform float uShell; varying vec3 vFurP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            { vec3 q = floor(vFurP * 900.); float h = fract(sin(dot(q, vec3(12.99, 78.23, 37.71))) * 43758.55);
              if (h < uShell * .9 + .05) discard;
              diffuseColor.rgb *= mix(.55, 1.15, uShell); diffuseColor.a = 1. - uShell * .5; }`);
        };
        AV.patchMaterial(mat, { uv: 0.06 }); mat.customProgramCacheKey = () => 'cat-fur';
        const shell = new THREE.SkinnedMesh(m.geometry, mat); shell.bind(m.skeleton, m.bindMatrix); shell.frustumCulled = false; shell.renderOrder = i; shell.castShadow = false;
        m.parent.add(shell);
      }
    }
    // whiskers: thin white lines fixed to the head bone
    let headBone = null; wrap.traverse((o) => { if (o.isBone && o.name === 'head') headBone = o; });
    if (headBone) {
      // muzzle sides in model space (Blender (x, y, z) -> glTF (x, z, -y)), converted into head-bone space at bind pose
      const root = wrap.children[0], pts = []; wrap.updateMatrixWorld(true);
      for (const s of [1, -1]) for (let k = 0; k < 6; k++) {
        const a = (k - 2.5) * 0.1, len = 0.065 + (k % 3) * 0.008;
        const o = new THREE.Vector3(0.013 * s, 0.284 - k * 0.0015, -0.287), e = o.clone().add(new THREE.Vector3(Math.cos(a) * len * s, Math.sin(a) * len * 0.5 - 0.004, len * 0.25));
        pts.push(headBone.worldToLocal(root.localToWorld(o)), headBone.worldToLocal(root.localToWorld(e)));
      }
      const wg = new THREE.BufferGeometry().setFromPoints(pts);
      const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.75 }));
      headBone.add(wl);
    }
  };

  // A trial flower: the Poly Haven Empodium with a per-flower UV pattern. kind: nectar (UV bullseye: reflective tips,
  // absorbing centre), dull (absorbs UV everywhere), bright (reflects UV everywhere). All identical in human colour.
  AV.makeFlower = function (world, kind, species = 'yellow') {
    const g = world.models.flower; if (!g) return null;
    const meshes = [];
    g.scene.traverse((o) => o.isMesh && meshes.push(o));
    const m = meshes[0], geo = m.geometry; geo.computeBoundingBox();
    if (!geo.userData.head) { // flower head centre: the highest vertices
      const p = geo.attributes.position; let top = -1e9; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
      const c = new THREE.Vector3(); let n = 0, rad = 0;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > top - 0.02) { c.x += p.getX(i); c.z += p.getZ(i); n++; }
      c.multiplyScalar(1 / n); c.y = top;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > top - 0.03) rad = Math.max(rad, Math.hypot(p.getX(i) - c.x, p.getZ(i) - c.z));
      geo.userData.head = { c, rad };
    }
    const { c, rad } = geo.userData.head;
    // illustrative UV reflectance (B/C): nectar = bullseye (UV-absorbing centre, reflective tips); inverted = the
    // reverse (a game rule: not a guide); dull/bright = uniform. Species 'white' changes only the human-visible colour.
    const uv = { nectar: [0.05, 0.85], dull: [0.05, 0.05], bright: [0.85, 0.85], inverted: [0.85, 0.05] }[kind];
    const petal = species === 'white' ? new THREE.Color(0.95, 0.93, 0.98) : null;
    const mat = AV.patchMaterial(m.material.clone(), { uv: 0.05, wind: 0.6, pattern: { center: c, radius: rad, uvIn: uv[0], uvOut: uv[1], cut: 0.5, petal } });
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
    const holder = new THREE.Group(); holder.add(mesh); holder.userData = { kind, species, head: c.clone(), mesh };
    return holder;
  };
})();
