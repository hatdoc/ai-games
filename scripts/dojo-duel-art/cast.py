# Who the fighters are: body, face, skin, hair and what they wear.
import math
from mathutils import Vector as V

def race(a=0, c=0, f=0): return dict(asian=a, caucasian=c, african=f)
PLAIN = {'nipple-point-decr': 1, 'nipple-size-decr': 1} # modest shapes under clothes
def M(g, age, mus, wt, h, r, prop=.7, cup=.45): return dict(gender=g, age=age, muscle=mus, weight=wt, height=h, proportions=prop, cupsize=cup, firmness=.8, race=r)

class Cut: # fields for clothes: positive where there is cloth, in metres from the edge
    def __init__(s, h):
        s.h = h; b = h.b; s.waist = b['spine_01'][0].z; s.hip = b['thigh_l'][0].z; s.neck = b['neck_01'][0].z; s.arm = b['upperarm_l'][0]
    def armw(s, w): return sum(k for n, k in w.items() if n[:-2] in ('upperarm', 'lowerarm', 'hand') or n[:-5] in ('index', 'middle', 'ring', 'pinky', 'thumb'))
    def legw(s, w): return sum(k for n, k in w.items() if n[:-2] in ('thigh', 'calf', 'foot', 'ball'))
    def armt(s, co, w): # 0 shoulder, 1 elbow, 2 wrist
        k = '_l' if co.x > 0 else '_r'; lo = w.get('lowerarm' + k, 0); up = w.get('upperarm' + k, 0)
        if lo + up < .35 and s.armw(w) > .5: return 2.3
        return s.h.limb(co, 'upperarm' + k, 'lowerarm' + k) if up >= lo else 1 + s.h.limb(co, 'lowerarm' + k, 'hand' + k)
    def sleeve(s, co, w, to): return (to - s.armt(co, w)) * .26
    def jacket(s, to=1.6, bottom=-.14, open_hw=.055, zc=None):
        zc = zc or s.waist + .17
        def f(co, w):
            if w.get('head', 0) > .3: return -.1
            if s.armw(w) > .5: return s.sleeve(co, w, to)
            v = co.z - (s.waist + bottom); nk = V((co.x, co.y - s.h.b['neck_01'][0].y - .012)).length - .068
            if co.z > s.neck - .05: v = min(v, nk)
            if co.y < -.01 and co.z > zc and open_hw: v = min(v, abs(co.x) - open_hw * min(1, (co.z - zc) / (s.neck - zc)))
            return v
        return f
    def trousers(s, to=1.85, top=.03): # 1 knee, 2 ankle
        def f(co, w):
            if s.armw(w) > .3: return -.1
            v = s.waist + top - co.z
            if s.legw(w) > .5: v = min(v, co.z - s.legz(to))
            return v
        return f
    def legz(s, t): # height of a point along the leg
        b = s.h.b; hp, kn, an = b['thigh_l'][0].z, b['calf_l'][0].z, b['foot_l'][0].z
        return hp + (kn - hp) * t if t < 1 else kn + (an - kn) * (t - 1)
    def top(s, bottom, straps=True, scoop=.13, arm=.115, back=.1): # sleeveless top; bottom = height of its hem
        def f(co, w):
            if w.get('head', 0) > .3 or s.armw(w) > .75: return -.1
            v = co.z - bottom; r = V(((abs(co.x) - s.arm.x - .012), (co.z - s.arm.z + .02) * .8)).length - arm * .62
            if co.z > bottom + .1: v = min(v, r)
            d = scoop if co.y < s.h.b['neck_01'][0].y else back
            zn = s.neck + .035; e = V((co.x / .088, (co.z - zn) / d)).length - 1
            return min(v, e * .08)
        return f
    def hands(s, a=1.72, b=2.35, fingers=False): # wraps and gloves on forearm and hand
        def f(co, w):
            if s.armw(w) < .6: return -.1
            tip = sum(k for n, k in w.items() if n[-4:-2] in ('02', '03') or (n[-4:-2] == '01' and 'thumb' not in n))
            v = (s.armt(co, w) - a) * .26
            return v if fingers else min(v, (.55 - tip) * .04)
        return f
    def boots(s, to=1.35):
        def f(co, w): return (s.legz(to) - co.z) if s.legw(w) > .6 else -.1
        return f
    def head(s, kind):
        e = s.h.b['head'][0]; ez = s.eyez
        def f(co, w):
            if w.get('head', 0) + w.get('neck_01', 0) < .5: return -.1
            front = co.y < e.y - .02; v = co.z - (s.neck + .02)
            if kind == 'ninja' and front: v = min(v, abs(co.z - ez - .004) - .021 + max(0, abs(co.x) - .062))
            if kind == 'luchador' and front:
                for sd in (-1, 1): v = min(v, (V(((co.x - sd * s.eyex) / 1.35, co.z - ez)).length - .019))
                v = min(v, V((co.x / 1.5, co.z - s.mouthz)).length - .021, )
            return v
        return f
    @property
    def eyez(s): return s.h.face['eye'].z
    @property
    def eyex(s): return s.h.face['eye'].x
    @property
    def mouthz(s): return s.h.face['mouth'].z

def gi(h, col, belt, sleeve=1.62, leg=1.8, hem=-.17, lapel=None, pants=None, open_hw=.055, loose=1.0, knot=True):
    c = Cut(h); w = c.waist
    pant = h.garment('gipants', c.trousers(leg), off=lambda q: .012 + loose * .03 * min(1, max(0, (c.hip - q.z) / .5)), smooth=14, sim=26, pin=lambda q: (q.z - w + .06) / .05, col=pants or col, tris=7000)
    def off(q):
        a = max(0, abs(q.x) - c.arm.x) ; return .013 + loose * .035 * min(1, a / .3)
    jac = h.garment('gitop', c.jacket(sleeve, hem, open_hw), off=off, smooth=14, sim=30, pin=lambda q: max(1 - abs(q.z - w - .01) / .035, (q.z - c.neck + .03) / .03 if abs(q.x) < .12 else 0), col=col, over=(pant,), tris=11000)
    t = h.bvh(jac); h.lapels(t, lapel or col, w + .17, w + .0, open_hw)
    if belt: h.belt(w + .012, belt, h.bvh(jac, pant), knot=knot)
    return c

def wraps(h, col, a=1.7, name='wraps', b=2.35): return h.garment(name, Cut(h).hands(a), off=.0022, smooth=0, sub=0, rim=.002, col=col, rough=.9, role='wrap')
def shorts(h, col, trim, to=.62, flare=.03, role='satin'):
    c = Cut(h); w = c.waist
    p = h.garment('shorts', c.trousers(to, .035), off=lambda q: .01 + flare * min(1, max(0, (c.hip - q.z + .05) / .25)), smooth=12, sim=24, pin=lambda q: (q.z - w + .03) / .04, col=col, rough=.45, role=role, tris=6000)
    h.strip('waistband', h.ring(w + .012, h.bvh(p)), .06, .005, trim, closed=True, rough=.6); return c

def kenji(h):
    gi(h, '#e9e4da', '#17151a'); wraps(h, '#a3201c', 1.62)
    z = h.face['eye'].z + .052; r = h.ring(z, h.tree, .006, cy=h.b['head'][0].y + .03, tilt=-.012); h.strip('band', r, .032, .003, '#b3201d', closed=True)
    bk = r[32][0]
    for sd, k in ((.35, 'l'), (-.15, 'r')): h.tail('band_' + k, 'bandtail' + k, bk + V((sd * .02, .006, 0)), V((0, 1, 0)), .24, .026, '#b3201d', 'head', side=sd, down=V((0, .35, -1)))
def vex(h):
    c = Cut(h); w = c.waist
    p = h.garment('joggers', c.trousers(1.9), off=lambda q: .01 + .016 * min(1, max(0, (c.hip - q.z) / .5)), smooth=12, sim=26, pin=lambda q: max((q.z - w + .05) / .05, 1 - (q.z - c.legz(1.9)) / .03), col='#191821', tris=7000)
    v = h.garment('vest', c.jacket(.1, -.1, .05, w + .2), off=.012, smooth=14, sim=20, pin=lambda q: (q.z - c.neck + .06) / .04, col='#51309b', rough=.6, over=(p,), tris=7000)
    h.lapels(h.bvh(v), '#1c1926', w + .2, w - .02, .05, .04); h.belt(w - .02, '#1c1926', h.bvh(v, p), width=.05, knot=False)
    wraps(h, '#201d29', 1.35, 'armwrap')
def tank(h):
    c = Cut(h); w = c.waist
    p = h.garment('cargo', c.trousers(1.8), off=lambda q: .012 + .018 * min(1, max(0, (c.hip - q.z) / .5)), smooth=12, sim=26, pin=lambda q: (q.z - w + .05) / .05, col='#4a4d38', tris=8000)
    h.garment('tanktop', c.top(w - .1), off=.018, smooth=20, sim=16, pin=lambda q: (q.z - c.arm.z) / .04, col='#2c5a35', tris=7000, over=(p,))
    h.belt(w - .02, '#2a1c12', h.bvh(p), width=.045, knot=False, rough=.4); wraps(h, '#2a1c12', 1.72, 'wristband')
def lin(h):
    c = Cut(h); w = c.waist
    p = h.garment('silkpants', c.trousers(1.86), off=lambda q: .01 + .035 * min(1, max(0, (c.hip - q.z) / .5)), smooth=12, sim=30, pin=lambda q: (q.z - w + .05) / .05, col='#ece7dc', rough=.5, role='satin', tris=8000)
    t = h.garment('tunic', c.jacket(.16, -.13, 0), off=lambda q: .013 + .05 * max(0, w - q.z), smooth=12, fair=True, pin=lambda q: max(1 - abs(q.z - w) / .03, (q.z - c.neck + .04) / .03), col='#14539c', rough=.6, role='cloth', over=(p,), tris=9000)
    h.strip('collar', h.ring(c.neck + .008, h.tree, .008, cy=h.b['neck_01'][0].y + .01, tilt=-.03), .036, .004, '#d9a92e', closed=True, rough=.4, role='satin')
    h.belt(w + .01, '#d9a92e', h.bvh(t, p), width=.055, tails=.36, rough=.4); wraps(h, '#ece7dc', 1.6)
def rosa(h):
    c = Cut(h); w = c.waist
    p = h.garment('abada', c.trousers(1.8, -.01), off=lambda q: .008 + .022 * min(1, max(0, (c.hip - q.z) / .5)), smooth=10, sim=28, pin=lambda q: (q.z - w + .08) / .05, col='#f1ede4', tris=8000)
    h.garment('croptop', c.top(w + .1, scoop=.09), off=.011, smooth=12, fair=True, col='#d9560f', rough=.6, tris=5000)
    h.belt(w - .025, '#e3720f', h.bvh(p), width=.022, tails=.34); wraps(h, '#d9560f', 1.78, 'wristband')
def bruno(h):
    c = Cut(h); w = c.waist
    p = h.garment('tights', c.trousers(1.5, .0), off=.007, smooth=22, col='#8f1744', rough=.35, role='satin', tris=7000)
    h.belt(w - .02, '#c9992a', h.bvh(p, h.body), width=.085, knot=False, rough=.3)
    h.garment('mask', c.head('luchador'), off=.0035, smooth=1, col='#a81a4f', rough=.35, role='satin', tris=7000); wraps(h, '#8f1744', 1.6, 'armguard')
def mei(h):
    c = gi(h, '#1d1f25', '#a81c1c', sleeve=1.5, leg=1.75, hem=-.12, open_hw=.05, loose=.55, lapel='#a81c1c')
    h.garment('vest', c.top(c.waist - .02, scoop=.045), off=.006, smooth=12, fair=True, col='#26282f', tris=3000)
    h.garment('hood', c.head('ninja'), off=.006, smooth=3, col='#17181d', rough=.9, tris=6000); wraps(h, '#33363f', 1.35, 'armwrap')
def ace(h):
    shorts(h, '#1450a0', '#e8e6e0', .72, .034); h.glove('#b01717', '#ece8e0')
def sunee(h):
    c = Cut(h); shorts(h, '#b3221b', '#d8a530', .38, .03)
    h.garment('croptop', c.top(c.waist + .08, scoop=.09), off=.011, smooth=12, fair=True, col='#17161a', rough=.6, tris=5000); wraps(h, '#e6dcc4', 1.45)
    for sd, k in ((1, 'l'), (-1, 'r')): # arm bands
        A, B = h.b['upperarm_' + k][0], h.b['lowerarm_' + k][0]; ax = (B - A).normalized(); u = ax.orthogonal().normalized(); v = ax.cross(u); m = A.lerp(B, .5); pts = []
        for i in range(24):
            d = u * math.cos(i / 24 * 2 * math.pi) + v * math.sin(i / 24 * 2 * math.pi); hit = h.tree.ray_cast(m + d * .075, -d, .075)[0]; pts.append(((hit or m + d * .045) + d * .003, d))
        h.strip('prajiad' + k, pts, .016, .005, '#d8a530', closed=True)
    h.strip('mongkhon', h.ring(h.face['eye'].z + .055, h.tree, .012, cy=h.b['head'][0].y + .03, tilt=-.012), .018, .009, '#d8a530', closed=True)
def oh(h): gi(h, '#23262c', '#7d1420', sleeve=1.7, leg=1.88, hem=-.24, lapel='#7d1420', loose=1.15)
def marko(h):
    shorts(h, '#15171b', '#1f9e93', .8, .02, 'cloth'); wraps(h, '#121316', 1.8, 'mmaglove').data.materials[0].name = 'leather_mmaglove'
def freya(h):
    c = Cut(h); w = c.waist
    p = h.garment('leggings', c.trousers(1.7, .0), off=.007, smooth=18, col='#33373d', rough=.7, tris=7000)
    t = h.garment('leathertop', c.top(w - .03, scoop=.1), off=.013, smooth=12, fair=True, col='#5a331c', rough=.45, role='leather', tris=6000)
    h.belt(w - .01, '#2c1a10', h.bvh(t, p), width=.06, knot=False, rough=.4); wraps(h, '#5a331c', 1.3, 'bracer').data.materials[0].name = 'leather_bracer'
def koda(h):
    gi(h, '#27405c', '#8a7a5c', sleeve=.75, leg=1.55, hem=-.16, lapel='#1a2a3d', loose=1.1); wraps(h, '#8a7a5c', 1.6); h.wolf()

CAST = {
    'kenji': dict(dress=kenji, macro=M(1, .5, .82, .5, .55, race(1)), skin='young_asian_male', hair='short04/short04', haircol='#14110f', eyes='brown', brows='eyebrow006/eyebrow006', targets={'head-rectangular': .35, 'chin-width-incr': .4, 'nose-width1-decr': .3, 'eyebrows-angle-down': .5, 'eyebrows-trans-down': .3}),
    'vex': dict(dress=vex, assets=[('shoes01/clothes/toigo_ankle_boots_male/toigo_ankle_boots_male', '#22202b', 'leather')], macro=M(1, .47, .7, .35, .6, race(.3, .7)), skin='skins02/toigo_light_skin_male_bronze', hair='short03/short03', haircol='#c9ccd6', eyes='ice', brows='eyebrow002/eyebrow002', targets={'head-triangular': .5, '*cheek-bones-incr': .7, 'nose-scale-vert-incr': .3, 'chin-triangle': .4, 'eyebrows-angle-down': .4}),
    'tank': dict(dress=tank, assets=[('shoes01/clothes/culturalibre_male_boots/culturalibre_male_boots', '#2a1d14', 'leather')], macro=M(1, .62, 1, .85, .8, race(0, 0, 1)), skin='skins02/mindfront_skin_male_african_middleage', hair=None, eyes='brown', brows='eyebrow007/eyebrow007', targets={'head-square': .7, 'chin-width-incr': .8, 'neck-scale-horiz-incr': .8, 'torso-scale-horiz-incr': .4, 'nose-scale-horiz-incr': .3, 'eyebrows-trans-down': .5, '*upperarm-shoulder-muscle-incr': .5}),
    'lin': dict(dress=lin, assets=[('shoes01/clothes/toigo_mj_cloth_shoes/toigo_mj_cloth_shoes', '#17171d', 'cloth')], macro=M(0, .48, .65, .42, .62, race(1), .9), skin='young_asian_female', hair='ponytail01/ponytail01', haircol='#1a1411', eyes='brown', brows='eyebrow003/eyebrow003', targets={**PLAIN, 'head-oval': .6, 'measure-upperleg-height-incr': .3, 'measure-lowerleg-height-incr': .3, 'mouth-lowerlip-volume-incr': .3}),
    'rosa': dict(dress=rosa, hairscale=1.22, macro=M(0, .5, .75, .48, .5, race(0, .35, .65), .85), skin='skins01/callharvey3d_midtoned_female', hair='afro01/afro01', haircol='#2a1a11', eyes='brownlight', brows='eyebrow004/eyebrow004', targets={**PLAIN, 'head-round': .3, 'mouth-lowerlip-volume-incr': .5, 'mouth-scale-horiz-incr': .3, '*cheek-bones-incr': .5}),
    'bruno': dict(dress=bruno, assets=[('shoes01/clothes/culturalibre_hero_boots_2/culturalibre_hero_boots_2', '#b98a22', 'leather')], macro=M(1, .6, .95, 1, .7, race(0, .8, .2)), skin='skins02/toigo_light_skin_male_bronze', hair=None, eyes='brown', brows='eyebrow007/eyebrow007', targets={'head-square': .5, 'neck-scale-horiz-incr': .8, 'torso-scale-horiz-incr': .5, 'stomach-tone-decr': .3}),
    'mei': dict(dress=mei, assets=[('shoes01/clothes/culturalibre_hero_boots_3/culturalibre_hero_boots_3', '#17181d', 'cloth')], macro=M(0, .47, .7, .38, .42, race(1), .85), skin='young_asian_female', hair=None, eyes='brown', brows='eyebrow003/eyebrow003', targets={**PLAIN, 'head-oval': .5}),
    'ace': dict(dress=ace, assets=[('shoes01/clothes/culturalibre_hero_boots_3/culturalibre_hero_boots_3', '#e4e2dc', 'leather')], gloves=True, macro=M(1, .5, .95, .5, .62, race(0, 0, 1)), skin='young_african_male', hair='short01/short01', haircol='#0f0c0b', eyes='brown', brows='eyebrow006/eyebrow006', targets={'head-rectangular': .4, 'chin-prominent-incr': .4, 'nose-hump-incr': .4, 'torso-vshape-incr': .6}),
    'sunee': dict(dress=sunee, macro=M(0, .49, .8, .42, .5, race(.85, 0, .15), .85), skin='skins01/toigo_light_skin_female_bronze', hair='braid01/braid01', haircol='#15100e', eyes='brown', brows='eyebrow009/eyebrow009', targets={**PLAIN, 'head-diamond': .4, '*cheek-bones-incr': .6}),
    'oh': dict(dress=oh, macro=M(1, .92, .6, .4, .42, race(1)), skin='old_asian_male', hair='short02/short02', haircol='#d5d3ce', eyes='brown', brows='eyebrow011/eyebrow011', browcol='#cfccc6', targets={'head-age-incr': .5, 'head-rectangular': .4, '*cheek-volume-decr': .6}),
    'marko': dict(dress=marko, macro=M(1, .56, 1, .6, .66, race(0, 1)), skin='skins02/jartur69_middleage_slavic_male_with_genitals_and_beard', hair='short01/short01', haircol='#3a2a1e', eyes='grey', brows='eyebrow007/eyebrow007', targets={'head-square': .5, 'chin-width-incr': .5, 'nose-hump-incr': .6, 'nose-width2-incr': .4, 'neck-scale-horiz-incr': .5, 'torso-vshape-incr': .4}),
    'freya': dict(dress=freya, assets=[('shoes01/clothes/culturalibre_heroine_boots_3/culturalibre_heroine_boots_3', '#2c1a10', 'leather')], macro=M(0, .5, .85, .5, .85, race(0, 1), .8), skin='skins01/toigo_light_skin_female_freckles', hair='braid01/braid01', haircol='#c79c5a', eyes='lightblue', brows='eyebrow004/eyebrow004', browcol='#8c6a3c', targets={**PLAIN, 'head-rectangular': .3, 'chin-width-incr': .4, '*cheek-bones-incr': .5}),
    'koda': dict(dress=koda, fur=True, macro=M(1, .5, .95, .55, .72, race(0, 1), .6), skin='young_caucasian_male', hair=None, eyes='brown', brows='eyebrow001/eyebrow001', targets={'torso-vshape-incr': .5}),
}
