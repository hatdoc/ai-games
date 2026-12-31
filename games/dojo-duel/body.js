// Dojo Duel: how the fighters move. Poses are written as places for hands, feet and hips (metres, for a fighter facing
// right with the camera at +z) and solved onto the skeleton every frame, so fists reach the target and feet stay put.
import * as T from './vendor/three.js';
const V = T.Vector3, Q = T.Quaternion, D = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// ---------- the pose sheet ----------
// p: hips (py as a share of standing height), yaw turns to the camera, lean is forward, roll is towards the camera. c: chest, h: head.
// l/r: lead and rear hand from the neck; e: elbow direction; p: palm direction; c: curl; w: wrist bent back. f/b: lead and rear foot.
// lk rk fk bk: how far that hand/foot goes to the point it hits (tx reach, th height). spin and tumble turn everything.
const G0 = { px: 0, py: .92, pz: 0, pyaw: 48, plean: 3, proll: 0, cyaw: 40, clean: 9, croll: 0, hyaw: 8, hlean: 4, hroll: 0, spin: 0, tumble: 0, drop: 0,
  lx: .34, ly: -.1, lz: -.03, lex: -.25, ley: -1, lez: -.35, lpx: -.1, lpy: -.35, lpz: 1, lc: 1, lw: 0,
  rx: .2, ry: -.12, rz: .07, rex: -.3, rey: -1, rez: .4, rpx: -.1, rpy: -.35, rpz: -1, rc: 1, rw: 0,
  fx: .25, fy: 0, fz: -.08, fyaw: 14, fpit: 0, bx: -.29, by: 0, bz: .12, byaw: 52, bpit: 14, lk: 0, rk: 0, fk: 0, bk: 0, tx: 0, th: 1.3 };
const K = Object.keys(G0);
const P = (o, base = G0) => ({ ...base, ...o });
// each fighter stands their own way
const STANCE = {
  kenji: P({ py: .86, fx: .32, bx: -.36, lx: .4, ly: -.2, rx: .12, ry: -.38, rz: .1, rpy: 1, rpz: -.3, plean: 0, clean: 4 }),
  vex: P({ py: .94, lx: .3, ly: -.22, rx: .22, ry: -.04, cyaw: 50, bpit: 28 }),
  tank: P({ py: .9, pyaw: 30, cyaw: 26, fz: -.16, bz: .2, lx: .32, ly: -.14, lz: -.16, rx: .26, ry: -.14, rz: .18, clean: 13 }),
  lin: P({ py: .84, fx: .36, bx: -.34, lx: .46, ly: -.08, lc: .12, lw: .5, lpx: .4, rx: .16, ry: -.3, rc: .15, rpy: 1, rpz: 0, clean: 2, bpit: 0 }),
  rosa: P({ py: .82, pyaw: 34, cyaw: 30, fx: .3, bx: -.42, bpit: 40, lx: .3, ly: -.06, lz: .06, lc: .5, rx: -.12, ry: -.34, rz: .34, rc: .4, clean: 18 }),
  bruno: P({ py: .84, pyaw: 24, cyaw: 20, fz: -.2, bz: .22, lx: .42, ly: -.16, lz: -.2, lc: .35, lpy: -1, lpz: .5, rx: .38, ry: -.18, rz: .24, rc: .35, rpy: -1, rpz: -.5, clean: 22 }),
  mei: P({ py: .8, pyaw: 62, cyaw: 58, fx: .36, bx: -.36, lx: .4, ly: -.18, lc: .1, lpy: -1, rx: .02, ry: .06, rz: .2, rc: .3, rez: 1, rey: -.2, clean: 14 }),
  ace: P({ py: .92, lx: .3, ly: -.05, rx: .19, ry: -.05, rz: .06, clean: 13, bpit: 24 }),
  sunee: P({ py: .95, pyaw: 30, cyaw: 26, fx: .2, bx: -.24, lx: .33, ly: .05, lz: -.1, rx: .24, ry: .03, rz: .12, fpit: 10, clean: 6 }),
  oh: P({ py: .93, pyaw: 58, cyaw: 54, fx: .22, bx: -.22, bpit: 0, lx: .44, ly: -.18, lc: .08, lw: .4, lpx: .5, lpy: -.4, rx: -.2, ry: -.5, rz: .0, rc: .3, rez: .9, rex: -.6, clean: -1, plean: 0, hlean: 0 }),
  marko: P({ py: .87, pyaw: 34, cyaw: 30, lx: .36, ly: -.12, lz: -.1, rx: .24, ry: -.12, rz: .12, clean: 16, bpit: 24 }),
  freya: P({ py: .91, fx: .3, bx: -.32, lx: .32, ly: -.2, lez: -1, rx: .2, ry: .02, clean: 6 }),
  koda: P({ py: .83, pyaw: 34, cyaw: 30, fx: .32, bx: -.36, bpit: 30, lx: .42, ly: -.26, lz: -.12, lc: .42, lpy: -1, lpz: .3, rx: .26, ry: -.3, rz: .24, rc: .42, rpy: -1, rpz: -.3, clean: 14, hlean: -4 }),
};
const LOW = { py: .56, clean: 24, fx: .28, bx: -.3, bpit: 45, lx: .3, ly: -.06, rx: .2, ry: -.08, hlean: -8 };
const AIRB = { py: .95, fx: .2, fy: .42, fpit: 40, bx: -.1, by: .28, bpit: 50, clean: 10, lx: .32, ly: -.05, rx: .22, ry: -.08 };
// moves: [wind-up, strike, follow-through], each laid over the fighter's own stance (or the crouch / air pose)
const straight = { lpx: 0, lpy: -1, lpz: .2, rpx: 0, rpy: -1, rpz: -.2 };
const MOVES = {
  jab: [{ cyaw: 30, lx: .24, px: -.02 }, { ...straight, lk: 1, th: 1.5, cyaw: 72, pyaw: 58, clean: 11, px: .1, lez: -.5, bpit: 30, croll: -4 }, { lx: .5, cyaw: 62 }],
  cross: [{ cyaw: 58, rx: .1, px: 0 }, { ...straight, rk: 1, th: 1.48, cyaw: -26, pyaw: 2, clean: 15, px: .14, bpit: 52, byaw: 8, lx: .2, ly: -.04, rez: .5 }, { rx: .42, cyaw: -34, clean: 18 }],
  hook: [{ cyaw: 8, pyaw: 24, lx: .16, lz: -.34, ly: -.12, px: .04, croll: -8 }, { lk: 1, th: 1.48, cyaw: 88, pyaw: 74, lex: .1, ley: .15, lez: -1, lpx: -.8, lpy: -.5, px: .13, fyaw: 48, fpit: 24, clean: 9 }, { cyaw: 112, pyaw: 86, lx: .22, lz: .28, ly: -.04 }],
  power: [{ px: -.12, cyaw: 78, pyaw: 66, rx: -.08, ry: -.24, rz: .22, rex: -1, rey: -.3, py: .84, lx: .4, clean: 0 }, { ...straight, rk: 1, th: 1.28, px: .3, py: .78, pyaw: -4, cyaw: -34, clean: 19, fx: .52, bx: -.42, bpit: 58, byaw: 4, lx: .08, ly: -.3, lz: -.12 }, { rx: .5, cyaw: -44, clean: 25 }],
  uppercut: [{ py: .7, cyaw: 66, pyaw: 58, clean: 24, croll: 12, rx: .02, ry: -.5, rz: .16, rpy: 1 }, { rk: 1, th: 1.66, py: 1.0, cyaw: -24, pyaw: -4, clean: -7, px: .16, bpit: 62, rex: 0, rey: -1, rez: .2, rpx: -1, rpy: 0, rpz: 0, hlean: -8 }, { rx: .2, ry: .5, cyaw: -44, clean: -12 }],
  dragon: [{ py: .6, cyaw: 66, clean: 28, rx: 0, ry: -.5, rz: .16 }, { rk: .8, th: 1.75, rx: .22, ry: .56, py: 1, cyaw: -20, clean: -8, rpx: -1, rpy: 0, rey: -1, fx: .22, fy: .52, fpit: 40, bx: -.1, by: .05, bpit: 70, hlean: -14, spin: 0 }, { rx: .1, ry: .62, cyaw: -60, spin: -180, by: .1 }],
  kick: [{ bx: .06, by: .5, bz: .12, byaw: 24, bpit: 40, pyaw: 14, clean: -4, px: .02, fyaw: 40 }, { bk: 1, th: 1.06, pyaw: -58, plean: -14, cyaw: -18, clean: -16, byaw: -46, bpit: 48, fyaw: 96, py: .97, px: .06, rx: -.14, ry: -.42, rz: .26, lx: .26, ly: -.04 }, { bx: .52, by: .7, pyaw: -66, clean: -10 }],
  highkick: [{ fx: .2, fy: .62, fpit: 40, pyaw: 80, clean: -10, bx: -.12, byaw: 90, bpit: 6 }, { fk: 1, th: 1.56, pyaw: 104, plean: -30, cyaw: 84, clean: -36, fyaw: 80, fpit: 45, bx: -.05, byaw: 140, bpit: 10, py: .98, lx: .0, ly: -.4, lz: -.1, rx: .16, ry: -.08, hlean: 14 }, { fx: .5, fy: 1.0, clean: -26 }],
  roundhouse: [{ spin: -170, bx: -.1, by: .2, bpit: 40, clean: 6, py: .9, lx: .2, rx: .14 }, { spin: -360, bk: 1, th: 1.32, pyaw: -40, cyaw: -10, plean: -22, clean: -26, byaw: -30, bpit: 30, fyaw: 110, fpit: 18, py: .99, rx: -.3, ry: -.2, rz: .4, lx: .3 }, { spin: -400, bx: .4, by: .75 }],
  axe: [{ fx: .52, fy: 1.55, fpit: 0, py: .99, clean: -22, plean: -14, pyaw: 34, rx: -.2, ry: -.3, rz: .3, bpit: 34 }, { fk: .5, fx: .78, fy: 1.0, th: 1.3, py: .95, clean: 2, plean: 0, pyaw: 26, rx: -.2, ry: -.2, rz: .34 }, { fk: 0, fx: .6, fy: .04, clean: 24, py: .84 }],
  sweep: [{ py: .46, clean: 34, spin: -120, lx: .18, ly: -.55, lz: -.1, lc: .1 }, { py: .42, spin: -360, bk: 1, th: .1, bx: .8, by: .06, clean: 34, croll: -18, lx: .0, ly: -.6, lz: -.26, lc: .1, byaw: 0, bpit: 20, rx: -.2, ry: -.1, rz: .4 }, { spin: -420, bx: .6, by: .04, py: .48 }],
  lowpunch: [{ lx: .18 }, { ...straight, lk: 1, th: .74, cyaw: 68, clean: 34, px: .12 }, { lx: .46 }],
  throw: [{ lx: .46, rx: .4, lz: -.24, rz: .26, lc: .15, rc: .15, clean: 16, px: .06, py: .84 }, { lk: .95, rk: .95, th: 1.36, lz: -.16, rz: .16, lc: .75, rc: .75, px: .2, py: .82, clean: 18, cyaw: 10, pyaw: 14 }, { lx: .3, ly: .42, lz: -.1, rx: .24, ry: .42, rz: .12, clean: -12, py: .96, px: .1, cyaw: -30, lc: .7, rc: .7 }],
  airpunch: [{ rx: .02, ry: .1, cyaw: 60 }, { ...straight, rk: .8, th: .95, cyaw: -24, clean: 30 }, { rx: .4, ry: -.4 }],
  airkick: [{ bx: 0, by: .4 }, { bk: .85, th: .5, fx: .16, fy: .5, pyaw: -20, clean: 4, bpit: 30, rx: -.2, ry: -.2 }, { bx: .5, by: .3 }],
  flykick: [{ py: .86, fx: .2, fy: .3, bx: -.1, by: .3, clean: 10 }, { bk: 1, th: 1.2, pz: 0, py: 1.02, pyaw: -62, plean: -34, cyaw: -40, clean: -38, fx: .16, fy: .56, fpit: 50, byaw: -20, bpit: -20, rx: -.1, ry: -.3, lx: .24, hlean: 20 }, { bx: .5, by: .7, clean: -14 }],
  flyknee: [{ py: .84, clean: 16, lx: .5, ly: .02, rx: .44, ry: .02 }, { bx: .2, by: .62, bz: .02, bpit: 78, byaw: -8, pyaw: -26, plean: -22, clean: -10, px: .22, py: 1.04, fx: -.16, fy: .14, fpit: 70, lx: .3, ly: -.32, rx: .26, ry: -.36, lc: .6, rc: .6 }, { bx: .2, by: .4, clean: 4 }],
  stomp: [{ fx: .2, fy: .62, lx: .16, ly: .5, rx: .1, ry: .52, clean: -14, py: .98, bpit: 20 }, { fx: .34, fy: 0, py: .7, clean: 34, lx: .4, ly: -.55, lz: -.2, rx: .36, ry: -.55, rz: .22 }, { py: .76, clean: 22 }],
  cyclone: [{ py: .88, spin: -60, bx: -.1, by: .3, clean: 0 }, { py: 1.02, bx: .86, by: 1.08, bz: 0, byaw: -40, bpit: 30, pyaw: -50, plean: -24, clean: -26, fyaw: 90, fpit: 40, lx: .1, lz: -.5, ly: -.05, rx: -.3, rz: .45, ry: -.05, lc: .4, rc: .4 }, { bx: .5, by: .6 }],
  palm: [{ px: -.08, py: .82, cyaw: 74, pyaw: 60, rx: -.02, ry: -.2, rz: .2, rc: .05, lx: .4 }, { rk: 1, th: 1.3, rc: .05, rw: 1, rpx: 1, rpy: 0, rpz: 0, px: .28, py: .8, cyaw: -30, pyaw: 0, clean: 14, fx: .5, bx: -.42, bpit: 40, lx: .0, ly: -.42, lz: -.1, lc: .1 }, { rx: .54, cyaw: -34 }],
  hammer: [{ lx: .14, ly: .42, lz: -.06, rx: .1, ry: .44, rz: .08, clean: -18, py: .98, cyaw: 20 }, { lk: .9, rk: .9, th: 1.0, lz: -.05, rz: .06, clean: 36, py: .76, px: .2, fx: .46, cyaw: 6, pyaw: 14 }, { lx: .34, ly: -.6, rx: .32, ry: -.6, clean: 44 }],
  elbow: [{ lx: .1, ly: -.04, lz: .2, cyaw: 30 }, { lx: .16, ly: -.02, lz: .22, lex: 1, ley: .25, lez: -.2, cyaw: 96, pyaw: 70, px: .28, clean: 8 }, { cyaw: 80 }],
  elbowB: [{}, { rx: .16, ry: -.02, rz: -.2, rex: 1, rey: .3, rez: .2, cyaw: -44, pyaw: -6, px: .32, clean: 10, bpit: 50 }, {}],
  claw: [{ lx: .1, ly: .34, lz: -.2, cyaw: 20, clean: 8 }, { lk: .75, th: 1.2, lx: .5, ly: -.3, lz: .24, lc: .35, lpy: -1, lpz: 0, cyaw: 92, pyaw: 66, clean: 30, px: .24, hlean: -4 }, { lx: .2, ly: -.55, lz: .3 }],
  clawB: [{}, { rk: .75, th: 1.35, rx: .5, ry: -.2, rz: -.2, rc: .35, rpy: -1, rpz: 0, cyaw: -40, pyaw: 0, clean: 28, px: .28, lx: .1, ly: .2, lz: -.25, hlean: -4 }, {}],
};
const HURT = { lx: .22, ly: -.24, lz: -.12, lc: .6, rx: .14, ry: -.26, rz: .16, rc: .6 };
const FLUNG = { py: .95, plean: -6, cyaw: 30, clean: -20, hlean: -26, lx: .06, ly: .3, lz: -.36, lc: .3, lex: -.3, ley: -.2, lez: -1, rx: -.02, ry: .26, rz: .42, rc: .3, rex: -.3, rey: -.2, rez: 1, fx: .3, fy: .34, fpit: 30, bx: .16, by: .12, bpit: 40 };
const LYING = { py: .97, tumble: 90, drop: 1, pyaw: 24, cyaw: 14, plean: 0, clean: 2, hyaw: 20, hlean: -4, lx: .02, ly: -.28, lz: -.5, lc: .35, lex: 0, ley: -.3, lez: -1, lpx: 1, lpy: 0, lpz: 0, rx: .02, ry: .12, rz: .52, rc: .35, rex: 0, rey: .3, rez: 1, rpx: 1, rpy: 0, rpz: 0, fx: .06, fz: -.14, fy: .02, fpit: 30, bx: .26, by: .22, bz: .14, bpit: 0 };
const KNEEL = { py: .53, px: 0, pyaw: 34, plean: 6, cyaw: 30, clean: 26, hyaw: 10, hlean: 34, fx: -.38, fy: 0, fz: -.13, fyaw: 6, fpit: 78, bx: -.42, by: 0, bz: .15, byaw: 14, bpit: 78, lx: .2, ly: -.5, lz: -.16, lc: .4, lex: -.6, ley: -.2, lez: -.6, rx: .12, ry: -.52, rz: .2, rc: .4, rex: -.6, rey: -.2, rez: .6 };
const SLUMP = { ...KNEEL, py: .33, px: -.2, clean: 40, plean: 14, hlean: 52, lx: .2, ly: -.5, rx: .16, ry: -.5, fpit: 88, bpit: 88, fx: -.36, bx: -.4 };
const WINS = {
  bow: (t) => ({ py: .99, fx: .04, bx: -.04, fz: -.1, bz: .1, fyaw: 20, byaw: 20, bpit: 0, pyaw: 36, cyaw: 36, plean: 30 * bowT(t), clean: 44 * bowT(t), hlean: 40 * bowT(t), hyaw: 34, lx: .1, ly: -.5, lz: -.2, lc: .2, rx: .1, ry: -.5, rz: .2, rc: .2, lex: -.4, lez: -.8, rex: -.4, rez: .8 }),
  arm: (t) => ({ py: 1, pyaw: 62, cyaw: 66, clean: -6, hyaw: 58, hlean: -6, fx: .14, bx: -.16, bpit: 0, rx: .1, ry: .52 + .04 * Math.sin(t * 5), rz: .16, rex: .3, rey: .2, rez: 1, rpx: 1, rpy: 0, rpz: 0, lx: .1, ly: -.42, lz: -.16, lex: -.5, ley: 0, lez: -1 }),
  flex: (t) => ({ py: .97, pyaw: 80, cyaw: 82, clean: 2 + 3 * Math.sin(t * 4), hyaw: 74, fx: .2, bx: -.24, bpit: 0, lx: .42, ly: .2, lz: .02, lex: .9, ley: -.3, lez: 0, lpx: -1, lpy: 0, rx: -.42, ry: .2, rz: .02, rex: -.9, rey: -.3, rez: 0, rpx: 1, rpy: 0 }),
  howl: (t) => ({ py: .94, pyaw: 60, cyaw: 56, clean: -20, hyaw: 40, hlean: -46 + 4 * Math.sin(t * 9), lx: .0, ly: -.36, lz: -.44, lc: .4, rx: -.16, ry: -.36, rz: .46, rc: .4, lez: -1, rez: 1, bpit: 0 }),
};
const bowT = (t) => sm((t - .4) * 2.2) * (1 - sm((t - 1.9) * 1.8));
const WINOF = { kenji: 'bow', lin: 'bow', oh: 'bow', mei: 'bow', tank: 'flex', bruno: 'flex', marko: 'flex', koda: 'howl' };

const mix = (a, b, t, o = {}) => { for (const k of K) o[k] = a[k] + (b[k] - a[k]) * t; return o; };

// ---------- rig ----------
const basis = (x, y, z, out) => out.setFromRotationMatrix(M4.makeBasis(x, y, z)), M4 = new T.Matrix4();
const frame = (d, n) => { const z = new V().crossVectors(d, n).normalize(); return new Q().setFromRotationMatrix(M4.makeBasis(d, new V().crossVectors(z, d).normalize(), z)); };
const FINGERS = ['index', 'middle', 'ring', 'pinky'];
const v1 = new V(), v2 = new V(), v3 = new V(), q1 = new Q(), q2 = new Q();

export class Body {
  constructor(gltf, id, height, big) {
    this.id = id; this.stance = STANCE[id]; this.group = new T.Group(); this.model = gltf.scene; this.group.add(this.model); this.group.updateMatrixWorld(true);
    this.bones = {}; this.model.traverse((o) => { if (o.isBone || /^(Root|pelvis)$/.test(o.name)) this.bones[o.name] = o; });
    let top = 0; this.meshes = []; this.model.traverse((o) => { if (o.isMesh) { this.meshes.push(o); o.frustumCulled = false; } });
    this.rest = {}; const inv = new T.Matrix4().copy(this.model.matrixWorld).invert();
    for (const [n, b] of Object.entries(this.bones)) { const m = new T.Matrix4().multiplyMatrices(inv, b.matrixWorld), p = new V(), q = new Q(), s = new V(); m.decompose(p, q, s); this.rest[n] = { p, q, s: s.x }; top = Math.max(top, p.y); }
    const head = this.rest.head.p.y, sc = this.sc = height * .905 / head; this.model.scale.setScalar(sc); this.height = height; // the head joint sits at about 90% of the height
    for (const r of Object.values(this.rest)) r.p.multiplyScalar(sc);
    const R = (n) => this.rest[n].p; this.H = (R('thigh_l').y + R('pelvis').y) / 2; this.hipUp = R('pelvis').y - R('thigh_l').y;
    this.arm = R('upperarm_l').distanceTo(R('lowerarm_l')); this.fore = R('lowerarm_l').distanceTo(R('hand_l')); this.thigh = R('thigh_l').distanceTo(R('calf_l')); this.shin = R('calf_l').distanceTo(R('foot_l')); this.ank = R('foot_l').y; this.k = (this.arm + this.fore) / .56; this.leg = (this.thigh + this.shin) / .84;
    this.limb = {};
    for (const s of ['l', 'r']) {
      const u = R('lowerarm_' + s).clone().sub(R('upperarm_' + s)).normalize(), l = R('hand_' + s).clone().sub(R('lowerarm_' + s)).normalize(), n = new V().crossVectors(u, l).normalize();
      const a = R('calf_' + s).clone().sub(R('thigh_' + s)).normalize(), b = R('foot_' + s).clone().sub(R('calf_' + s)).normalize(), kn = new V().crossVectors(new V(0, 0, 1), R('foot_' + s).clone().sub(R('thigh_' + s)).normalize()).normalize();
      const across = R('pinky_01_' + s).clone().sub(R('index_01_' + s)), hd = R('middle_01_' + s).clone().sub(R('hand_' + s)).normalize(), palm = new V().crossVectors(across, hd).normalize(); if (palm.dot(R('middle_03_' + s).clone().sub(R('middle_01_' + s))) < 0) palm.negate(); // fingers rest slightly curled towards the palm
      const curls = []; const kids = (n) => R(n.replace('0' + n.at(-3), '0' + (+n.at(-3) + 1)));
      for (const f of FINGERS) for (let i = 1; i <= 3; i++) { const n = `${f}_0${i}_${s}`, d = (i < 3 ? kids(n) : R(n).clone().multiplyScalar(2).sub(R(`${f}_02_${s}`))).clone().sub(R(n)).normalize(); curls.push([n, new V().crossVectors(d, palm).normalize(), [68, 88, 52][i - 1]]); }
      for (let i = 1; i <= 3; i++) { const n = `thumb_0${i}_${s}`, d = (i < 3 ? kids(n) : R(n).clone().multiplyScalar(2).sub(R(`thumb_02_${s}`))).clone().sub(R(n)).normalize(); const to = R('ring_01_' + s).clone().addScaledVector(palm, .035).sub(R(n)).normalize(); curls.push([n, new V().crossVectors(d, to).normalize(), [26, 34, 48][i - 1]]); }
      this.limb[s] = { au: frame(u, n).invert(), al: frame(l, n).invert(), tu: frame(a, kn).invert(), tl: frame(b, kn).invert(), hand: frame(hd, palm).invert(), hd, palm, curls, lowdir: l };
    }
    this.up = { p: new V(), q: new Q() }; this.world = {}; for (const n in this.rest) this.world[n] = { p: new V(), q: new Q() };
    this.cur = { ...this.stance }; this.off = Object.fromEntries(K.map((k) => [k, 0])); this.last = { ...this.stance }; this.key = ''; this.decay = 12;
    this.rec = {}; for (const k of ['clean', 'hlean', 'cyaw', 'hyaw', 'px', 'py', 'croll', 'hroll']) this.rec[k] = [0, 0];
    this.feet = { l: null, r: null }; this.time = Math.random() * 9; this.sq = { a: 0, v: 0, axis: 'x' }; this.face = 0; this.snap = null; this.squash = new V(1, 1, 1); this.hold = 0;
    this.chains = []; for (const n in this.bones) { const m = n.match(/^(.*)_1$/); if (!m) continue; const list = []; for (let i = 1; this.bones[`${m[1]}_${i}`]; i++) list.push(`${m[1]}_${i}`); this.chains.push(this.chain(m[1], list)); }
    if (big) this.wide = 1.06;
  }
  chain(name, list) {
    const pts = list.map((n) => this.rest[n].p.clone()), last = pts.at(-1).clone().multiplyScalar(2).sub(pts.at(-2)); pts.push(last);
    const kind = name.startsWith('tail') ? 'tail' : name.startsWith('hair') ? 'hair' : 'cloth';
    return { list, kind, parent: this.bones[list[0]].parent.name, rel: pts, pos: null, old: null, len: pts.slice(1).map((p, i) => p.distanceTo(pts[i])) };
  }
  // a blow lands: spin the upper body, bend or snap back, squash along the blow
  struck(e) {
    const f = e.heavy ? 1.5 : 1, hi = e.y > 122, low = e.y < 60, r = this.rec, side = Math.random() < .5 ? -1 : 1;
    if (e.down) { r.clean[1] += 420 * f; r.hlean[1] += 620 * f; r.py[1] -= 1.6 * f; }
    else if (hi) { r.hlean[1] -= 900 * f; r.clean[1] -= 330 * f; r.hyaw[1] += 520 * side * f; r.cyaw[1] += 240 * side * f; r.hroll[1] += 260 * side; }
    else if (low) { r.py[1] -= 2.2 * f; r.croll[1] += 260 * side; r.clean[1] += 240 * f; }
    else { r.clean[1] += 560 * f; r.px[1] -= 1.9 * f; r.hlean[1] += 300 * f; r.cyaw[1] += 200 * side; }
    this.sq.a = (e.ko ? .24 : e.heavy ? .19 : .11); this.sq.v = 0; this.sq.axis = e.down ? 'y' : 'x'; this.sq.t = 0;
  }
  guardHit() { this.rec.px[1] -= 1.1; this.rec.clean[1] -= 130; this.rec.py[1] -= .5; }

  // which pose does the fight engine ask for right now?
  target(f, s, me, c) {
    const st = this.stance, t = this.time, o = {}, breathe = Math.sin(t * 2.4), hop = this.id === 'ace' || this.id === 'vex' || this.id === 'sunee' ? Math.abs(Math.sin(t * 5.2)) : 0;
    const live = P({ py: st.py + breathe * .006 + hop * .022 - .01, clean: st.clean + breathe * 1.2, lx: st.lx + Math.sin(t * 1.9) * .012, ly: st.ly + breathe * .01 + hop * .008, ry: st.ry + Math.sin(t * 2.4 + .6) * .01, cyaw: st.cyaw + Math.sin(t * 1.3) * 2 }, st);
    if (this.id === 'rosa') { const g = Math.sin(t * 3); live.px += g * .09; live.croll = g * 10; live.cyaw += g * 14; live.lz += g * .1; live.rx += g * .2; }
    let key = f.state, decay = 11;
    if (s.phase === 'over' && s.winner === me && f.y === 0) { this.wt = (this.wt || 0) + c.dt; return ['win', P(WINS[WINOF[this.id] || 'arm'](this.wt), st), 6]; }
    this.wt = 0;
    switch (f.state) {
      case 'attack': {
        const m = f.move; if (!m) { Object.assign(o, live); break; } const n = Math.max(0, f.mt - m.start - 1 + c.alpha), idx = m.multi ? Math.floor(n / m.multi) : 0, alt = MOVES[m.pose + 'B'] && idx % 2 ? m.pose + 'B' : m.pose;
        const base = m.air || m.rise && f.y > 0 ? P(AIRB, st) : m.crouch ? P(LOW, st) : st, [w0, h0, a0] = MOVES[alt] || MOVES.jab, w = P(w0, base), h = P(h0, base), a = P(a0, h), mt = f.mt + c.alpha;
        key = 'attack:' + f.mname + (f.mt0 ?? ''); decay = 26;
        const hitAt = m.start + 1, wind = hitAt * .56, end = m.start + m.act + m.rec;
        if (mt < wind) { mix(base, w, 1 - (1 - mt / wind) ** 2, o); }
        else if (mt < hitAt) { const u = (mt - wind) / (hitAt - wind); mix(w, h, u * u * (1.6 - .6 * u), o); }
        else if (mt < hitAt + m.act) {
          mix(h, h, 0, o); const u = (mt - hitAt) / m.act;
          if (m.multi) { const ph = (n % m.multi) / m.multi, back = Math.sin(ph * Math.PI); if (MOVES[m.pose + 'B']) { decay = 30; key += idx; } else if (!m.spin) { mix(h, w, back * .75, o); } if (m.pose === 'uppercut') o.spin = 0; }
          else if (m.pose === 'axe' || m.pose === 'dragon') mix(h, a, sm(u), o); else mix(h, a, u * .25, o);
        } else { const u = (mt - hitAt - m.act) / m.rec, f1 = m.multi ? h : a; u < .3 ? mix(m.pose === 'axe' || m.pose === 'dragon' ? a : mix(h, a, .25), f1, sm(u / .3), o) : mix(f1, m.air ? P(AIRB, st) : m.crouch ? P(LOW, st) : live, sm((u - .3) / .7), o); if (u >= .3 && Math.abs(f1.spin) > 200) o.spin = lerp(f1.spin, -360, sm((u - .3) / .4)); }
        if (m.spin && mt > m.start * .5) o.spin = -360 * clamp((mt - m.start * .5) / (m.act + m.start * .5) , 0, 1) * (m.crouch ? 2 : 2);
        if (m.rise && m.pose === 'dragon') o.spin = -360 * sm((mt - m.start - 4) / 16);
        if (c.oy > .35 && !m.air) o.th += c.oy * .7; // reach up for someone in the air
        break;
      }
      case 'crouch': P2(o, LOW, st); decay = 16; break;
      case 'cblock': P2(o, { ...LOW, ...BLOCK, ly: .02, ry: -.02 }, st); decay = 18; break;
      case 'block': case 'bstun': P2(o, BLOCK, st); key = 'block'; decay = 20; break;
      case 'jump': P2(o, AIRB, st); if (f.vy < 0) { o.fy = .22; o.by = .1; o.fpit = 24; } key = 'jump' + (f.vy < 0); decay = 12; break;
      case 'hstun': P2(o, HURT, st); o.py -= .05; key = 'hstun'; decay = 16; break;
      case 'launched': { this.air = (this.air || 0) + c.dt; P2(o, FLUNG, st); o.tumble = 80 * sm(this.air / .5); decay = 14; break; }
      case 'down': P2(o, LYING, st); decay = 16; break;
      case 'getup': { const u = 1 - (f.t - c.alpha) / 22, a = P(LYING, st), b = P({ py: .5, tumble: 34, drop: .5, clean: 40, plean: 20, fx: .22, bx: -.12, fpit: 0, bpit: 40, lx: .2, ly: -.4, rx: -.3, ry: -.55, rz: .2, rc: .1, hlean: -10 }, st), d = P(LOW, st); u < .4 ? mix(a, b, sm(u / .4), o) : u < .7 ? mix(b, d, sm((u - .4) / .3), o) : mix(d, live, sm((u - .7) / .3), o); decay = 20; break; }
      case 'stagger': { // rocked back on the heels, two loose steps, then the legs go
        const u = 1 - (f.t - c.alpha) / FD.STAGGER, sway = Math.sin(u * 13), limp = sm(u * 2.2);
        const a = P({ ...HURT, clean: -20, hlean: -30, py: .9, px: -.1, fx: .16, bx: -.34 }, st), b = P({ py: .84 - .05 * Math.abs(sway), clean: 14 + sway * 12, croll: sway * 14, cyaw: 34 + sway * 16, hlean: 24, hroll: sway * 16, hyaw: 12, px: -.02 + sway * .05, lx: .1, ly: -.46, lz: -.22, lc: .4, rx: .04, ry: -.48, rz: .24, rc: .4, lez: -.8, rez: .8, fx: .16, bx: -.24, bpit: 6 }, st);
        mix(a, b, limp, o); if (u > .66) mix(o, P(KNEEL, st), sm((u - .66) / .34) ** 1.3, o); decay = 16; break; }
      case 'kneel': { let t = f.t + c.alpha; if (t < 100 && !this.fromStand) { const u = t / 34; if (u < 1) { const m1 = P({ ...KNEEL, py: .5, tumble: 30, drop: .35, rx: -.2, ry: -.55 }, st); u < .55 ? mix(P(LYING, st), m1, sm(u / .55), o) : mix(m1, P(KNEEL, st), sm((u - .55) / .45), o); break; } t = 100 + t - 34; }
        const u = t - 100; mix(P(KNEEL, st), P(SLUMP, st), sm((u - 12) / 34), o); o.clean += Math.sin(u / 9) * 2.4; o.hlean += Math.sin(u / 9 - .6) * 3; o.croll = Math.sin(u / 16) * 4 * (1 - sm(u / 70)); decay = 14; break; }
      default: Object.assign(o, live); if (s.phase === 'ko' && f.hp <= 0) break; key = 'idle'; if (f.state === 'walk') { const d = Math.sign(f.vx * f.face); o.plean += d * 4; o.px += d * .04; o.py -= .02; }
    }
    if (f.state !== 'launched') this.air = 0;
    return [key, o, decay];
  }

  update(f, s, me, c) { // c: dt (fight time, 0 while frozen), real (clock time), alpha, x, y (metres), dist, ox, oy, oheight, floor
    const { dt, real } = c; this.time += dt; const first = !this.face;
    if (first) this.face = f.face;
    if (f.state !== this.state) { if (f.state === 'kneel') this.fromStand = this.state === 'stagger'; this.state = f.state; }
    if (f.face !== this.face) { this.snap = { q: Object.fromEntries(Object.entries(this.bones).map(([n, b]) => [n, b.quaternion.clone()])), p: this.bones.pelvis.position.clone(), w: 1 }; this.face = f.face; const t = this.feet.l; this.feet.l = this.feet.r; this.feet.r = t; }
    const [key, tgt, decay] = this.target(f, s, me, c), cur = this.cur;
    if (key !== this.key) { for (const k of K) this.off[k] = first ? 0 : this.last[k] - tgt[k]; this.off.spin = wrap(this.off.spin); this.key = key; this.decay = decay; }
    const d = Math.exp(-this.decay * dt); for (const k of K) { this.off[k] *= d; cur[k] = tgt[k] + this.off[k]; this.last[k] = cur[k]; }
    for (const k in this.rec) { const r = this.rec[k], n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { r[1] += (-r[0] * 210 - r[1] * 17) * h; r[0] += r[1] * h; } cur[k] += clamp(r[0], -limit[k], limit[k]); }
    this.solve(cur, f, c);
    if (this.snap) { const w = sm(this.snap.w -= dt * 6); if (this.snap.w <= 0) this.snap = null; else { for (const n in this.bones) this.bones[n].quaternion.slerp(this.snap.q[n], w); this.bones.pelvis.position.lerp(this.snap.p, w); } }
    // squash and stretch, in clock time so it plays through the hit-stop
    const q = this.sq; let a = 0; if (q.a) { q.t += real; a = q.a * Math.exp(-7.5 * q.t) * Math.cos(q.t * 24); if (q.t > .8) q.a = 0; }
    let sx = 1 - a, sy = 1 + a * .45, sz = 1 + a * .45; if (q.axis === 'y') { sy = 1 - a * .9; sx = sz = 1 + a * .5; }
    const v = Math.abs(f.vx || 0) > 7 && f.state === 'attack' ? .05 : 0; this.group.scale.set(sx + v, sy - v * .4, sz); // a little stretch when lunging
    this.group.position.set(c.x + (c.freeze && this.hold > 0 ? Math.sin(performance.now() * .09) * .022 : 0), c.y, 0); this.hold = Math.max(0, this.hold - real);
    this.group.updateMatrixWorld(true); this.swing(dt, c);
  }

  solve(p, f, c) {
    const F = this.face, W = this.world, R = this.rest, k = this.k, L = this.leg, spin = p.spin * D, cs = Math.cos(spin), sn = Math.sin(spin), tm = p.tumble * D, ct = Math.cos(tm), st = Math.sin(tm);
    const lead = F > 0 ? 'l' : 'r', rear = F > 0 ? 'r' : 'l';
    const H = this.H * p.py, hip = v1.set(p.px, H, p.pz).clone();
    const turn = (v) => { let { x, y, z } = v; if (spin) { const a = x * cs + z * sn; z = -x * sn + z * cs; x = a; } if (tm) { const a = x * ct - y * st; y = x * st + y * ct; x = a; } v.set(x * F, y, z); return v; }; // direction, local -> world
    const place = (v) => turn(v.sub(ORG.set(0, H, 0))).add(ORG2.set(0, lerp(H, .15, p.drop), 0)); // point
    const dirs = (yaw, lean, roll) => { const y = yaw * D, l = lean * D, r = roll * D, fw = new V(Math.cos(y) , 0, Math.sin(y)), up = new V(0, 1, 0); for (const v of [fw, up]) { let a = v.x * Math.cos(l) + v.y * Math.sin(l), b = -v.x * Math.sin(l) + v.y * Math.cos(l); v.x = a; v.y = b; a = v.y * Math.cos(r) - v.z * Math.sin(r); b = v.y * Math.sin(r) + v.z * Math.cos(r); v.y = a; v.z = b; } turn(fw); turn(up); return basis(new V().crossVectors(up, fw).normalize(), up, fw, new Q()); };
    const rp = dirs(p.pyaw, p.plean, p.proll), rc = dirs(p.cyaw, p.clean, p.croll), rh = dirs(p.hyaw, p.hlean, p.hroll);
    const set = (n, q, at) => { W[n].q.multiplyQuaternions(q, R[n].q); W[n].d = q.clone(); if (at) W[n].p.copy(at); };
    const child = (n, par) => W[n].p.copy(R[n].p).sub(R[par].p).applyQuaternion(W[par].d).add(W[par].p);
    const trunk = () => {
      set('pelvis', rp, place(hip.clone()).add(v2.set(0, this.hipUp, 0).applyQuaternion(rp)));
      let par = 'pelvis'; for (const [n, t] of SPINE) { child(n, par); set(n, rp.clone().slerp(rc, t)); par = n; }
      child('neck_01', 'spine_03'); set('neck_01', rc.clone().slerp(rh, .45)); child('head', 'neck_01'); set('head', rh);
    };
    trunk();
    // where the blow goes: the near side of the opponent
    const hit = (h, back = .2) => new V(F * clamp(c.dist - back, .4, 1.5), h * (c.oheight / 1.76) * (c.low && h > 1 ? .8 : 1) , .02);
    const neck = () => W.neck_01.p, tw = {};
    const handAt = (s, a) => place0(turn(new V(p[a + 'x'] * k, p[a + 'y'] * k, p[a + 'z'] * k))).add(neck());
    const place0 = (v) => v;
    const strike = [[lead, 'l', p.lk], [rear, 'r', p.rk]];
    for (const [s, a, w] of strike) { tw[a] = handAt(s, a); if (w > .001) tw[a].lerp(hit(p.th, .27).add(v3.set(0, 0, a === 'l' ? -Math.abs(p.lk * p.rk) * .14 : p.lk * p.rk * .14)), clamp(w)); }
    // step into it when the target is a little too far away
    for (const [s, a, w] of strike) if (w > .5) { const sh = child('upperarm_' + s, 'spine_03'), need = tw[a].distanceTo(sh) - (this.arm + this.fore) * .985; if (need > 0) { hip.x += Math.min(.36, need) * w; trunk(); } }
    for (const [s, a] of strike) {
      child('clavicle_' + s, 'spine_03'); const cl = R['upperarm_' + s].p.clone().sub(R['clavicle_' + s].p), sh0 = cl.clone().applyQuaternion(rc).add(W['clavicle_' + s].p), to = tw[a].clone().sub(sh0), far = clamp((to.length() / (this.arm + this.fore) - .6) / .4);
      const up = clamp(to.y / .5, 0, 1); q1.setFromUnitVectors(cl.clone().applyQuaternion(rc).normalize(), to.normalize()); set('clavicle_' + s, new Q().slerp(q1, .13 * far + .16 * up).multiply(rc));
      child('upperarm_' + s, 'clavicle_' + s); const pole = turn(new V(p[a + 'ex'], p[a + 'ey'], p[a + 'ez']));
      const [du, dl, n] = ik(W['upperarm_' + s].p, tw[a], this.arm, this.fore, pole), lim = this.limb[s];
      set('upperarm_' + s, frame(du, n).multiply(lim.au)); child('lowerarm_' + s, 'upperarm_' + s); const rl = frame(dl, n).multiply(lim.al);
      // the hand: along the forearm (or bent back for a palm strike), palm where the pose says; half the twist goes to the forearm
      const palm = turn(new V(p[a + 'px'], p[a + 'py'], p[a + 'pz'])), wb = clamp(p[a + 'w']), hd = wb > .01 ? dl.clone().lerp(turn(new V(.12, 1, 0)), wb * .85).normalize() : dl.clone();
      palm.addScaledVector(hd, -palm.dot(hd)); if (palm.lengthSq() < 1e-3) palm.set(0, -1, 0).addScaledVector(hd, hd.y); palm.normalize();
      const now = lim.palm.clone().applyQuaternion(rl); now.addScaledVector(dl, -now.dot(dl)).normalize(); const want = palm.clone().addScaledVector(dl, -palm.dot(dl)).normalize(); const ang = clamp(Math.atan2(v3.crossVectors(now, want).dot(dl), now.dot(want)), -2.6, 2.6);
      set('lowerarm_' + s, new Q().setFromAxisAngle(dl, ang * .55).multiply(rl)); child('hand_' + s, 'lowerarm_' + s); set('hand_' + s, frame(hd, palm).multiply(lim.hand));
      const curl = clamp(p[a + 'c']); for (const [n, ax, deg] of lim.curls) lim[n] = q2.setFromAxisAngle(ax, deg * curl * D).clone();
    }
    // feet
    const free = c.y > .02 || Math.abs(p.tumble) > 20 || Math.abs(wrap(p.spin)) > 25, plant = FEET[f.state] && !free;
    for (const [s, a, w] of [[lead, 'f', p.fk], [rear, 'b', p.bk]]) {
      child('thigh_' + s, 'pelvis'); const lim = this.limb[s], pit = p[a + 'pit'] * D, yaw = p[a + 'yaw'] * D, lift = Math.max(0, Math.sin(pit)) * .13 * L;
      let q = new V(p[a + 'x'] * L, p[a + 'y'] * L + this.ank + lift, p[a + 'z'] * L); q = place(q);
      if (w > .001) q.lerp(hit(p.th), clamp(w));
      const air = p[a + 'y'] > .03 || w > .02; let raise = 0;
      if (plant && !air) { // stay where it was put down until the body has moved on, then take a step
        const wx = q.x + c.x, wz = q.z; let g = this.feet[s]; const other = this.feet[s === 'l' ? 'r' : 'l'];
        if (!g) g = this.feet[s] = { x: wx, z: wz, t: 1 };
        const gap = Math.hypot(wx - g.x, wz - g.z), far = c.sliding ? .34 : .13;
        if (g.t >= 1 && gap > far && (!other || other.t >= .55 || gap > .4)) { g.t = 0; g.x0 = g.x; g.z0 = g.z; }
        if (g.t < 1) { g.t = Math.min(1, g.t + c.dt / clamp(.2 - gap * .16, .09, .2)); const u = sm(g.t); g.x = lerp(g.x0, wx + (f.vx || 0) * .035, u); g.z = lerp(g.z0, wz, u); raise = Math.sin(g.t * Math.PI) * .07; }
        q.x = g.x - c.x; q.z = g.z; q.y += raise;
      } else this.feet[s] = null;
      const hp = W['thigh_' + s].p, max = (this.thigh + this.shin) * .995; if (w > .5) { const need = q.distanceTo(hp) - max; if (need > 0 && a) q.x -= F * Math.max(0, need - .25); }
      if (q.y < this.ank * .55 && !p.drop && c.y < .05) q.y = this.ank * .55;
      const knee = turn(new V(Math.cos(yaw * .75) , .12, Math.sin(yaw * .75))), [du, dl, n] = ik(hp, q, this.thigh, this.shin, knee);
      set('thigh_' + s, frame(du, n).multiply(lim.tu)); child('calf_' + s, 'thigh_' + s); set('calf_' + s, frame(dl, n).multiply(lim.tl)); child('foot_' + s, 'calf_' + s);
      const pt = pit + raise * 5, fw = turn(new V(Math.cos(yaw) * Math.cos(pt), -Math.sin(pt), Math.sin(yaw) * Math.cos(pt))), up = turn(new V(Math.cos(yaw) * Math.sin(pt), Math.cos(pt), Math.sin(yaw) * Math.sin(pt)));
      if (w > .02 || p[a + 'y'] > .5) { const e = dl.clone().negate(), f2 = new V().crossVectors(n, e).multiplyScalar(-1); f2.addScaledVector(dl, .9).normalize(); const k2 = clamp(Math.max(w, (p[a + 'y'] - .5) * 3)); fw.lerp(f2, k2).normalize(); up.lerp(e, k2 * .8); } // a kicking foot points along the shin
      const rgt = new V().crossVectors(up, fw).normalize(); up.crossVectors(fw, rgt); const rf = basis(rgt, up, fw, new Q());
      set('foot_' + s, rf); if (W['ball_' + s]) { child('ball_' + s, 'foot_' + s); const toe = !air && pit > 0 ? Math.min(pit, .9) : 0; set('ball_' + s, new Q().setFromAxisAngle(rgt, -toe).multiply(rf)); }
    }
    // world -> bones
    const root = this.bones.Root; root.quaternion.copy(R.Root.q); root.position.copy(R.Root.p).divideScalar(this.sc); W.Root.q.copy(R.Root.q); W.Root.p.copy(R.Root.p); const inv = q1.copy(R.Root.q).invert();
    this.bones.pelvis.position.copy(W.pelvis.p).sub(R.Root.p).divideScalar(this.sc * R.Root.s).applyQuaternion(inv);
    for (const n of ORDER) { const b = this.bones[n]; if (!b) continue; b.quaternion.copy(W[b.parent.name].q).invert().multiply(W[n].q); }
    for (const s of ['l', 'r']) { const lim = this.limb[s], H0 = R['hand_' + s].q; for (const [n] of lim.curls) { // fingers: the same bend in each joint's own parent frame
      const b = this.bones[n], par = b.parent.name; b.quaternion.copy(q2.copy(R[par].q).invert()).multiply(lim[n]).multiply(R[n].q); } }
  }

  swing(dt, c) { // belts, hair and tails follow with their own weight
    const m = new T.Matrix4(), pq = new Q(), sc = new V(), g0 = this.sc;
    for (const ch of this.chains) {
      const par = this.bones[ch.parent]; par.matrixWorld.decompose(v1, pq, sc); const d = pq.clone().multiply(q1.copy(this.rest[ch.parent].q).invert()); // how the parent has turned since rest
      const rest = ch.rel.map((p) => p.clone().sub(this.rest[ch.parent].p).applyQuaternion(d).add(v1));
      if (!ch.pos || ch.pos[0].distanceTo(rest[0]) > 1.2) { ch.pos = rest.map((p) => p.clone()); ch.old = rest.map((p) => p.clone()); }
      const n = dt > 0 ? Math.min(3, Math.max(1, Math.round(dt / .008))) : 0, h = n ? dt / n : 0, stiff = ch.kind === 'hair' ? .05 : ch.kind === 'tail' ? .07 : .018, grav = ch.kind === 'tail' ? 2 : 8;
      for (let k = 0; k < n; k++) for (let i = 0; i < ch.pos.length; i++) {
        const p = ch.pos[i], o = ch.old[i]; if (i === 0) { o.copy(p); p.copy(rest[0]); continue; }
        v2.copy(p).sub(o).multiplyScalar(.955); o.copy(p); p.add(v2); p.y -= grav * h * h; p.lerp(rest[i], stiff);
        if (ch.kind === 'tail') p.z += Math.sin(this.time * 3 + i) * .0006 * i;
        v3.copy(p).sub(ch.pos[i - 1]); const l = ch.len[i - 1]; p.copy(ch.pos[i - 1]).addScaledVector(v3, l / Math.max(1e-5, v3.length())); if (p.y < .02) p.y = .02;
        if (ch.kind === 'cloth' && ch.parent === 'pelvis') { const fw = v3.set(0, 0, 1).applyQuaternion(d), k2 = v2.copy(p).sub(rest[i]).dot(fw); if (k2 < -.01) p.addScaledVector(fw, -.01 - k2); } // belts stay in front of the legs
        else if (ch.kind !== 'tail') { const fw = v3.set(0, 0, 1).applyQuaternion(d), k2 = v2.copy(p).sub(rest[i]).dot(fw); if (k2 > .03) p.addScaledVector(fw, .03 - k2); }
      }
      let pw = pq.clone(); ch.list.forEach((name, i) => { const b = this.bones[name], a = ch.rel[i + 1].clone().sub(ch.rel[i]).normalize(), to = v3.copy(ch.pos[i + 1]).sub(ch.pos[i]).normalize(), w = d.clone(); a.applyQuaternion(d); w.premultiply(q2.setFromUnitVectors(a, to)); const wq = w.multiply(this.rest[name].q); b.quaternion.copy(pw.invert()).multiply(wq); pw = wq.clone(); });
    }
  }
  at(name, out = new V()) { return out.setFromMatrixPosition(this.bones[name].matrixWorld); }
}
const BLOCK = { lx: .27, ly: .06, lz: -.05, lex: .1, ley: -1, lez: -.4, rx: .2, ry: .02, rz: .08, rex: .1, rey: -1, rez: .4, lpx: -1, lpy: 0, lpz: .3, rpx: -1, rpy: 0, rpz: -.3, clean: 14, hlean: 16, cyaw: 30, pyaw: 40 };
const P2 = (o, a, b) => Object.assign(o, b, a);
const ORG = new V(), ORG2 = new V(), limit = { clean: 38, hlean: 44, cyaw: 46, hyaw: 60, px: .2, py: .16, croll: 24, hroll: 30 };
const SPINE = [['spine_01', .28], ['spine_02', .62], ['spine_03', 1]], FEET = { idle: 1, walk: 1, crouch: 1, block: 1, cblock: 1, bstun: 1, hstun: 1, stagger: 1, attack: 1 };
const ORDER = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']; for (const s of ['l', 'r']) ORDER.push(...['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball'].map((n) => n + '_' + s));
const wrap = (a) => { a %= 360; return a > 180 ? a - 360 : a < -180 ? a + 360 : a; };
function ik(A, B, a, b, pole) { // two bones from A to B, bending towards pole -> [first direction, second direction, hinge]
  const d = B.clone().sub(A), L = clamp(d.length(), Math.abs(a - b) + .01, (a + b) * .9985); d.normalize();
  const pp = pole.clone().addScaledVector(d, -pole.dot(d)); if (pp.lengthSq() < 1e-4) pp.set(d.y, -d.x, .01); pp.normalize();
  const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), E = d.clone().multiplyScalar(x).addScaledVector(pp, h);
  return [E.clone().normalize(), d.clone().multiplyScalar(L).sub(E).normalize(), new V().crossVectors(pp, d).normalize()];
}
