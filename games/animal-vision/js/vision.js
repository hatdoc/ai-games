// Animal Vision engine: creature configs (the science, see docs/research.md) + the vision pass.
// Pipeline: scene renders in linear HDR into a mipmapped target (or a cube for panoramic eyes) → one shader applies
// acuity (blur scaled from cycles/degree), colour matrix (dichromats), bee receptor space (done in materials, see
// patchMaterial), dim-light gain/noise → ACES tone map → screen.
'use strict';
const AV = (window.AV = window.AV || {});

// Linear-RGB dichromat projection (Viénot, Brettel & Mollon 1999, deuteranope). Used for horse and cat (both
// dichromats; the cat's neutral point ~505 nm is close to a human deuteranope's, Clark & Clark 2016).
const DEUTAN = [0.29031, 0.70969, 0, 0.29031, 0.70969, 0, -0.02197, 0.02197, 1];
const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1];

// acu: cycles/degree at [top, horizon, bottom] of the view, and how wide the sharp band is (0 = linear ramp).
// Values are the measured ones from research.md, except the dragonfly's, which are illustrative (labelled B).
AV.CREATURES = {
  human: {
    name: 'Human', latin: 'Homo sapiens', proj: 'persp', hfov: 90, palette: 'rgb', col: IDENT, acu: [60, 60, 60, 0],
    blurb: 'Your own eyes, for comparison.',
    facts: [
      ['A', 'Three cone types: blue, green and red. About 200° of view, 120° of it seen by both eyes.'],
      ['B', 'Shown at 90°: a flat screen cannot show your whole field. Your screen also limits detail to far less than your eyes resolve.'],
    ],
  },
  dragonfly: {
    name: 'Dragonfly', latin: 'Hemicordulia tau', common: 'Emerald dragonfly', proj: 'persp', hfov: 140, palette: 'rgb', col: IDENT,
    acu: [1.6, 0.7, 0.45, 0.04], difficulty: 3,
    strength: 'Locks onto one moving prey and predicts its path',
    limit: 'Coarse vision outside the sky-facing zone',
    blurb: 'An aerial hunter whose brain picks one target out of a swarm and ignores the rest.',
    facts: [
      ['A', 'A target-detecting neuron (CSTMD1) locks onto one small moving target and ignores a second one nearby.', 'Wiederman & O\'Carroll 2013'],
      ['A', 'The top of the eye looks at the sky and is built differently from the bottom: different light-sensitive proteins, larger facets.', 'Futahashi et al. 2015'],
      ['A', 'Dragonflies steer to where the prey will be, using internal predictions, and catch prey with very high success.', 'Mischiati et al. 2015; Olberg et al. 2000'],
      ['B', 'Sharper at the top of the view than below. The exact resolution of this species was not available, so the values are illustrative.'],
      ['C', 'The lock box and the lead ring stand for the target neuron and the prediction. Keep prey in the top band or the lock breaks.'],
      ['B', 'Colour is left as human colour: dragonfly colour vision varies by eye region and has not been measured well enough for this species.'],
    ],
  },
  bee: {
    name: 'Honeybee', latin: 'Apis mellifera', common: 'Western honeybee', proj: 'persp', hfov: 120, palette: 'bee', col: IDENT,
    acu: [0.5, 0.5, 0.5, 0], difficulty: 2,
    strength: 'Sees ultraviolet patterns on flowers',
    limit: 'Very low detail: has to fly close',
    blurb: 'Three colour receptors like you, but shifted: ultraviolet, blue and green, and no red.',
    facts: [
      ['A', 'Three receptor types peaking near 344 nm (ultraviolet), 436 nm (blue) and 540–560 nm (green). No red receptor.', 'Peitsch et al. 1992'],
      ['A', 'Many flowers carry ultraviolet patterns, such as bullseyes and nectar guides, that people cannot see.', 'Bees, flowers and UV, 2025'],
      ['A', 'Low resolution: a target that differs only in colour must fill about 15° of view before a bee detects it.', 'Giurfa et al. 1996'],
      ['B', 'False colour, as in UV flower photography: bee-green shown as red, bee-blue as green, ultraviolet as blue. Every surface here stores its UV reflectance. This is a translation, not what a bee experiences.'],
      ['B', 'Red things look dark: red light barely stimulates any bee receptor.'],
    ],
  },
  horse: {
    name: 'Horse', latin: 'Equus caballus', common: 'Domestic horse', proj: 'pano', hfov: 340, palette: 'rgb', col: DEUTAN,
    acu: [2.7, 20, 2.7, 0.07], binoc: 65, difficulty: 1,
    strength: 'Sees almost all the way around',
    limit: 'Blind straight behind and under the nose',
    blurb: 'Eyes on the sides of the head: a near-panorama, with depth from both eyes only down the nose.',
    facts: [
      ['A', 'About 350° of view. Both eyes overlap only in a wedge down the nose; estimates range from 55° to 80°.', 'Harman et al. 1999; Rørvang et al. 2020'],
      ['A', 'Blind straight behind and in a patch under and in front of the nose.'],
      ['A', 'Sharpest along a horizontal streak (16.5–23 cycles/°), much blurrier above and below (about 2.7 cycles/°).', 'Harman 1999; Timney & Keil 1992'],
      ['A', 'Two cone types: a dichromat, similar to a red-green colour-blind person.', 'Carroll et al. 2001'],
      ['B', '340° squeezed onto your screen; dashed lines mark a 65° binocular wedge. The screen edges meet at the blind zone behind.'],
      ['B', 'Colours converted with a standard dichromat model (Viénot 1999).'],
    ],
  },
  cat: {
    name: 'Cat', latin: 'Felis catus', common: 'Domestic cat', proj: 'persp', hfov: 110, palette: 'rgb', col: DEUTAN, acu: [6, 6, 6, 0], difficulty: 2, light: 'cat',
    strength: 'Sees coarse shapes in light about 5× too dim for you', limit: 'Two colours; less fine detail than you', blurb: 'A dusk and night hunter. Dim light, not darkness: no eye sees without light.',
    facts: [
      ['A', 'In dim light cats detected coarse patterns at about 0.74 log units (≈5.5×) less light than people. Most of that edge comes from the eye\'s optics: a huge pupil, the reflective tapetum and a short focal length.', 'Kang et al. 2009, J Neurophysiol'],
      ['A', 'The edge is only for coarse shapes: in the same tests people were more sensitive to fine detail (above about ½ cycle/°). Rod vision of both species topped out near 4 cycles/°.', 'Kang et al. 2009'],
      ['A', 'In daylight cats resolve about 3.5–9 cycles/° (studies differ); people resolve 30–60.', 'Blake et al. 1974; Jacobson et al. 1976'],
      ['A', 'Two cone types (a dichromat), with a neutral point near 505 nm, close to a red-green colour-blind person.', 'Clark & Clark 2016'],
      ['A', 'The tapetum reflects light back through the retina (+29% light in one study) but scatters it, softening the image.', 'Kang et al. 2009'],
      ['B', 'Night view: brightness, colour loss, grain and blur follow these numbers with typical light levels for dusk, moonlight and starlight. Total darkness stays black.'],
    ] },
  eagle: {
    name: 'Wedge-tailed eagle', latin: 'Aquila audax', proj: 'persp', hfov: 90, palette: 'rgb', col: IDENT, acu: [140, 140, 140, 0], difficulty: 3, light: 'eagle',
    strength: 'The sharpest eyes ever measured', limit: 'Loses that sharpness as light fades', blurb: '132–143 cycles per degree in bright light: more than twice your detail.',
    facts: [
      ['A', 'Wedge-tailed eagles resolved 132–143 cycles/° in bright light, the highest acuity measured in any animal. People manage about 50–60.', 'Reymond 1985 (few birds tested)'],
      ['A', 'The eagle\'s acuity falls steeply as light dims.', 'Reymond 1985'],
      ['A', 'A deep central fovea packs photoreceptors and ganglion cells far more densely than ours.', 'Mitkus et al. 2017 (review)'],
      ['A', 'Raptors have four cone types, but violet-sensitive rather than true UV, and their eyes block much UV. Claims that they track prey by UV urine trails are disputed.', 'Lind et al. 2013'],
      ['B', 'A screen cannot show more detail than your own eyes resolve, so in the distance trial the eagle view is shown at full screen sharpness and the human view is blurred by the measured ratio (about 2.3×). No zoom.'],
      ['B', 'The model is a golden eagle (same genus) because no wedge-tailed eagle model was available. The dusk decline curve is approximate: the study shows its steepness, not every point.'],
    ] },
  owl: {
    name: 'Barn owl', latin: 'Tyto alba', proj: 'persp', hfov: 100, palette: 'rgb', col: IDENT, acu: [3.5, 3.5, 3.5, 0], difficulty: 3, light: 'owl',
    strength: 'Keeps its detail as light fades', limit: 'Ten times less detail than you, even in daylight', blurb: 'Soft vision that barely changes from day to night, plus superb hearing.',
    facts: [
      ['A', 'Barn owls resolve only about 2.6–4 cycles/°, roughly ten times less than people.', 'Harmening et al. 2009 (2 owls)'],
      ['A', 'Their acuity and contrast sensitivity drop only slightly from daylight to full darkness adaptation: they keep about a quarter of their best acuity after a 5.5 log-unit (300,000-fold) drop in light, and their best acuity is in dim, mesopic light.', 'Orlowski et al. 2012 (3 owls)'],
      ['A', 'Barn owl eyes can move only a few degrees, so the owl turns its whole head.', 'du Lac & Knudsen 1990'],
      ['A', 'Barn owls can catch prey in complete darkness by hearing alone. That is hearing, not vision.', 'Konishi 1973'],
      ['B', 'Night view: owl detail follows the measured curve; brightness is kept where its contrast sensitivity was measured to hold. Below the lowest light tested we fade it out, because that was not measured. Colour is not shown at night (rod-dominated retina; barn owl colour vision is not established).'],
      ['C', 'Rustle markers in the owl trial are hearing cues, drawn separately from vision.'],
    ] },
};
// ---------- light levels and dim-light vision (docs/research.md §6) ----------
// Typical scene luminances in cd/m² (B: textbook orders of magnitude, not measured in the game world).
AV.LIGHT = { day: 2000, dusk: 3, moon: 0.03, star: 3e-4, dark: 1e-6 };
const L10 = Math.log10, lerpPts = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return pts[pts.length - 1][1]; };
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Human acuity vs log luminance: rod–cone break near 5 c/° (Shlaer 1937), rod limit ~4 c/° at 10^-2.4 (Kang 2009);
// other points interpolated (B).
const HUMAN_CPD = [[-5.3, 0.5], [-4, 1.5], [-2.4, 4], [0, 20], [1, 60]];
const HUMAN_LTH = L10(5.6e-6); // Gabor detection threshold, humans (Kang 2009)
// returns { cpd: multiplier on daylight acuity, vis: 0..1 visibility, sat: 0..1 colour, noise }
AV.dimLight = function (creature, L) {
  const l = L10(Math.max(L, 1e-9)), dayCpd = creature.acu[1];
  const human = { cpd: lerpPts(HUMAN_CPD, l), vis: sstep(HUMAN_LTH, HUMAN_LTH + 3, l), sat: sstep(-2.5, 0.5, l) };
  let cpd = human.cpd, vis = human.vis;
  if (creature.light === 'cat') { cpd = Math.min(dayCpd, human.cpd); vis = sstep(HUMAN_LTH - 0.74, HUMAN_LTH - 0.74 + 3, l); }
  else if (creature.light === 'owl') { cpd = lerpPts([[-6, 0.5], [-3.9, 1], [-1.4, 4], [1, 3.5]], l); vis = l >= -3.9 ? 1 - 0.15 * sstep(1, -3.9, l) : 0.85 * sstep(-6.5, -3.9, l); }
  else if (creature.light === 'eagle') cpd = dayCpd * sstep(-1.5, 1.5, l) + 1; // steep decline (shape approximate, Reymond 1985)
  else cpd = Math.min(dayCpd, dayCpd * human.cpd / 60);
  return { cpdScale: Math.min(1, cpd / dayCpd), vis, sat: human.sat, noise: (1 - vis) * 0.5 * (vis > 0.01 ? 1 : 0) };
};
AV.BLUR_K = 0.34; // Gaussian: MTF(acuity limit) = exp(-2π²K²) ≈ 0.10
AV.ORDER = ['dragonfly', 'bee', 'horse', 'cat', 'eagle', 'owl'];
for (const id in AV.CREATURES) AV.CREATURES[id].id = id;

// ---------- material patch: every surface carries a UV reflectance; flowers can carry a radial UV pattern ----------
AV.U = { uBee: { value: 0 }, uTime: { value: 0 } };
// opts: { uv: 0..1 } or { pattern: { center: Vector3 (mesh local), radius, uvIn, uvOut, cut } }, wind: grass sway
AV.patchMaterial = function (mat, opts) {
  const prev = mat.onBeforeCompile;
  mat.userData.av = opts;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uBee = AV.U.uBee; sh.uniforms.uTime = AV.U.uTime;
    sh.uniforms.uUV = { value: opts.uv ?? 0.05 };
    const p = opts.pattern;
    if (p) Object.assign(sh.uniforms, { uC: { value: p.center }, uR: { value: p.radius }, uIn: { value: p.uvIn }, uOut: { value: p.uvOut }, uCut: { value: p.cut }, uPetal: { value: p.petal || new THREE.Color(0, 0, 0) }, uPetalOn: { value: p.petal ? 1 : 0 } });
    sh.vertexShader = 'uniform float uTime;\nvarying vec3 vAvLocal;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAvLocal = position;
      ${opts.wind ? `{ vec4 wp = vec4(0.,0.,0.,1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        float h = max(position.y, 0.); float w = sin(uTime * 1.6 + wp.x * .31 + wp.z * .17) * .6 + sin(uTime * 3.7 + wp.x * 1.7 + wp.z * .9) * .18;
        transformed.x += w * h * h * ${opts.wind.toFixed(2)}; transformed.z += w * h * h * ${(opts.wind * 0.5).toFixed(2)}; }` : ''}`);
    sh.fragmentShader = `uniform float uBee, uUV;\nvarying vec3 vAvLocal;\n${p ? 'uniform vec3 uC, uPetal; uniform float uR, uIn, uOut, uCut, uPetalOn;\n' : ''}` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${p ? `if (uPetalOn > .5) { vec3 c0 = diffuseColor.rgb; float y0 = smoothstep(.04, .12, c0.r - c0.b) * smoothstep(-.05, .05, c0.r - c0.g * .9);
        diffuseColor.rgb = mix(c0, uPetal * dot(c0, vec3(.4, .5, .1)) * 1.6, y0); }` : ''}
      if (uBee > .5) {
        vec3 c = diffuseColor.rgb; float uvr = uUV;
        ${p ? `float yel = smoothstep(.04, .12, c.r - c.b) * smoothstep(-.05, .05, c.r - c.g * .9);
        float rr = length((vAvLocal - uC).xz) / uR; uvr = mix(uUV, rr > uCut ? uOut : uIn, yel);` : ''}
        diffuseColor.rgb = vec3(.25 * c.r + .75 * c.g, .15 * c.g + .85 * c.b, uvr * .55);
      }`);
  };
  mat.customProgramCacheKey = () => JSON.stringify([opts.uv, !!opts.pattern, opts.wind || 0, mat.type]);
  return mat;
};

// ---------- the vision pass ----------
AV.Vision = class {
  constructor(renderer) {
    this.r = renderer;
    const ht = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: ht, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    this.cubeSize = 256; this.ht = ht;
    this.makeCube();
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.rt.texture }, tCube: { value: this.cube.texture }, uPano: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
        uCol: { value: new THREE.Matrix3() }, uBlur: { value: new THREE.Vector4(0, 0, 0, 0) }, uYaw: { value: 0 }, uPitch: { value: 0 },
        uH: { value: 1 }, uV: { value: 1 }, uExposure: { value: 0.85 }, uGain: { value: 1 }, uNoise: { value: 0 }, uScot: { value: 0 }, uTime: AV.U.uTime,
        uVig: { value: 0.35 }, uMix: { value: 0 }, uCubeLod: { value: 0 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        uniform sampler2D tScene; uniform samplerCube tCube; uniform float uCubeLod, uPano, uYaw, uPitch, uH, uV, uExposure, uGain, uNoise, uScot, uTime, uVig;
        uniform vec2 uRes; uniform mat3 uCol; uniform vec4 uBlur; varying vec2 vUv;
        vec3 dirAt(vec2 uv, out float blind) {
          float a = (uv.x - .5) * uH, th = a - uYaw, ph = clamp((uv.y - .5) * uV + uPitch, -1.55, 1.55);
          blind = (1. - smoothstep(.06, .3, abs(a))) * smoothstep(-.32, -1.05, ph); // patch under and in front of the nose
          return vec3(sin(th) * cos(ph), sin(ph), -cos(th) * cos(ph));
        }
        vec3 at(vec2 uv, float lod) {
          if (uPano > .5) { float b; vec3 d = dirAt(uv, b); return textureCubeLodEXT(tCube, d, max(0., uCubeLod + lod)).rgb * (1. - .88 * b); } // explicit LOD: no seams at cube-face edges
          return texture2DLodEXT(tScene, uv, lod).rgb;
        }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.1) * 43758.5453); }
        vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
        void main() {
          float dy = vUv.y - .5, s = smoothstep(uBlur.w, .5, abs(dy));
          float px = max(0., dy > 0. ? mix(uBlur.y, uBlur.x, s) : mix(uBlur.y, uBlur.z, s)); // blur radius in screen px
          // Gaussian blur, sigma = px: contrast of a grating at the eye's acuity limit falls to ~10% (calibrated, see tests)
          vec3 c;
          if (px < .35) c = at(vUv, 0.);
          else {
            float lod = log2(max(px * .3, 1.)), ws = 1.; vec2 o = 1. / uRes; c = at(vUv, lod);
            for (int i = 0; i < 6; i++) {
              float a = float(i) * 1.0472; vec2 d1 = vec2(cos(a), sin(a)), d2 = vec2(cos(a + .5236), sin(a + .5236));
              c += at(vUv + d1 * o * px * .75, lod) * .7548 + at(vUv + d2 * o * px * 1.6, lod) * .2780; ws += 1.0328;
            }
            c /= ws;
          }
          c = uCol * c;
          c *= uExposure * uGain;
          float l = dot(c, vec3(.2126, .7152, .0722));
          c = mix(c, vec3(l) * vec3(.85, .95, 1.1), uScot);
          c += (hash(vUv * uRes) - .5) * uNoise * (.3 + sqrt(l));
          c = aces(c);
          vec2 q = vUv - .5; c *= 1. - uVig * dot(q, q) * 1.4;
          gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.);
        }`,
      depthTest: false, depthWrite: false, extensions: { shaderTextureLOD: true },
    });
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
    this.creature = AV.CREATURES.human; this.w = 1; this.h = 1; this.pr = 1; this.L = AV.LIGHT.day; this.acuityScale = 1; this.exposure = 0.85;
  }
  makeCube() {
    if (this.cube) this.cube.dispose();
    this.cube = new THREE.WebGLCubeRenderTarget(this.cubeSize, { format: THREE.RGBAFormat, type: this.ht, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cubeCam = new THREE.CubeCamera(0.05, 3000, this.cube);
    if (this.mat) this.mat.uniforms.tCube.value = this.cube.texture;
  }
  setCubeSize(n) { if (n !== this.cubeSize) { this.cubeSize = n; this.makeCube(); } }
  set(creature) {
    this.creature = creature;
    const u = this.mat.uniforms;
    u.uCol.value.set(...creature.col);
    u.uPano.value = creature.proj === 'pano' ? 1 : 0;
    AV.U.uBee.value = creature.palette === 'bee' ? 1 : 0;
    this.resize(this.w, this.h, this.pr);
  }
  // scene light (cd/m², see AV.LIGHT) and relative acuity scale (1 = absolute; <1 maps a sharper eye onto the screen)
  setLight(L) { this.L = L; this.resize(this.w, this.h, this.pr); }
  setAcuityScale(k) { this.acuityScale = k; this.resize(this.w, this.h, this.pr); }
  setExposure(e) { this.exposure = e; this.resize(this.w, this.h, this.pr); }
  // fixed narrow view shared by both eyes (eagle trial): hfov in degrees, null = the eye's own field of view
  setFov(h) { this.fov = h; this.resize(this.w, this.h, this.pr); }
  // relative acuity: map the sharpest eye (cpd) onto the screen's own limit (Nyquist at the view centre), so the
  // other eyes keep their measured ratio to it; null = absolute acuity
  setRelative(cpd) { this.rel = cpd; this.resize(this.w, this.h, this.pr); }
  resize(w, h, pr) {
    this.w = w; this.h = h; this.pr = pr;
    const C = this.creature, u = this.mat.uniforms, W = Math.round(w * pr), H = Math.round(h * pr);
    this.rt.setSize(W, H); u.uRes.value.set(W, H);
    u.uH.value = C.hfov * Math.PI / 180;
    u.uV.value = Math.min(140, C.hfov * h / w) * Math.PI / 180;
    const dl = AV.dimLight(C, this.L); this.dl = dl;
    // blur sigma = BLUR_K × one grating period at the eye's acuity limit (screen px); calibrated by the grating test
    // screen px per degree at the view centre (perspective views have fewer px/° there than on average)
    const hf = (C.proj !== 'pano' && this.fov) || C.hfov, pxPerDeg = C.proj === 'pano' ? W / C.hfov : (W / 2) / Math.tan(hf * Math.PI / 360) * Math.PI / 180;
    this.pxPerDeg = pxPerDeg; if (this.rel) this.acuityScale = Math.min(1, pxPerDeg / 2 / this.rel); else if (this.rel === null) this.acuityScale = 1;
    const b = C.acu.slice(0, 3).map((cpd) => Math.max(0, AV.BLUR_K * pxPerDeg / (cpd * dl.cpdScale * this.acuityScale)));
    u.uBlur.value.set(b[0], b[1], b[2], C.acu[3]);
    u.uCubeLod.value = Math.log2((this.cubeSize / 90) / Math.max(1e-3, W / C.hfov));
    u.uExposure.value = this.exposure; u.uGain.value = Math.pow(dl.vis, 1.6); u.uScot.value = 1 - dl.sat; u.uNoise.value = dl.noise;
  }
  // camera: the perspective camera for this eye (fov already set by caller); yaw/pitch used for panorama
  render(scene, camera, yaw, pitch) {
    const r = this.r, u = this.mat.uniforms;
    if (this.creature.proj === 'pano') {
      // six faces share one shadow map: render shadows on the first face only (otherwise 6 shadow passes per frame)
      const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
      if (this.onCube) this.onCube(true);
      // three faces per frame, alternating: the panorama refreshes at half the frame rate, the game at full rate
      this.cubeCam.position.copy(camera.position); this.cubeCam.updateMatrixWorld(true);
      const cams = this.cubeCam.children, rt = this.cube, half = (this.face = (this.face || 0) ^ 1), keepRT = r.getRenderTarget();
      for (let i = half * 3; i < half * 3 + 3; i++) { rt.texture.generateMipmaps = i === half * 3 + 2; r.setRenderTarget(rt, i); r.render(scene, cams[i]); }
      r.setRenderTarget(keepRT);
      if (this.onCube) this.onCube(false);
      r.shadowMap.autoUpdate = au;
      u.uYaw.value = yaw; u.uPitch.value = pitch;
    } else { r.setRenderTarget(this.rt); r.render(scene, camera); }
    r.setRenderTarget(null); r.render(this.scene, this.cam);
  }
  // screen position of a world point for the current eye; null if outside the view
  project(p, camera, yaw, pitch, W, H) {
    const C = this.creature, v = AV._v || (AV._v = new THREE.Vector3());
    if (C.proj === 'pano') {
      v.copy(p).sub(camera.position);
      const th = Math.atan2(v.x, -v.z), ph = Math.atan2(v.y, Math.hypot(v.x, v.z));
      let a = th + yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
      const u = 0.5 + a / this.mat.uniforms.uH.value, vv = 0.5 + (ph - pitch) / this.mat.uniforms.uV.value;
      if (u < 0 || u > 1 || vv < 0 || vv > 1) return null;
      return { x: u * W, y: (1 - vv) * H, a };
    }
    v.copy(p).applyMatrix4(camera.matrixWorldInverse);
    if (v.z > -camera.near) return null; // behind the eye
    v.applyMatrix4(camera.projectionMatrix);
    if (v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) return null;
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H };
  }
};
