# Every sprite in Cold Shoulder, modelled in code with Thunder Post's kit. ONLY=cast,foes,bosses,items,tiles,bg,logo picks parts.
from kit import *
import kit
_reset = reset
def reset(): kit._root = None; _reset()     # a fresh scene drops the old root object
MATCH = os.environ.get('MATCH'); _shoot = shoot      # MATCH=p_dot,b3 renders only sprites whose names start that way
def shoot(name, *a, **k): (not MATCH or name.startswith(tuple(MATCH.split(',')))) and _shoot(name, *a, **k)
SIDE = 80; ONLY = os.environ.get('ONLY', 'cast,foes,bosses,items,tiles,bg,logo').split(',')
F = lambda c, w=0: mat(c, 0, .75, w); SHINE = lambda c: mat(c, .1, .28, .05); SN = lambda: mat('#f4f9ff', 0, .7, 0); WH = lambda: mat('#ffffff', 0, .3, 0); INK = lambda: mat('#17121f', 0, .2, 0)
def take(name, w, h, cz, turn=48, px=36, tilt=SIDE, lean=0, **k): pose((lean, 0, turn)); shoot(name, w, h, (0, 0, cz), px=px, tilt=tilt, **k); clear()
def eye_(x, y, z, r=.2, c='#3a2a20', mad=0, dead=0):
    ball(WH(), r, (x, y, z), (.85, .5, 1.15))
    if dead: [box(INK(), (r * 1.5, .06, r * .3), (x, y - r * .55, z), (0, a, 0), .01) for a in (45, -45)]; return
    ball(mat(c, 0, .2, 0), r * .66, (x, y - r * .3, z - r * .08), (.85, .45, 1.1)); ball(INK(), r * .42, (x, y - r * .48, z - r * .08), (.85, .4, 1.1)); ball(GL('#ffffff', 2), r * .17, (x - r * .2, y - r * .66, z + r * .3))
    if mad: box(INK(), (r * 2.1, r * .7, r * .5), (x, y - r * .2, z + r * 1.0), (0, mad * (-1 if x < 0 else 1) * -24, 0), .03)
def feet(m, a, x=.32, z=.72, L=.55, r=.27, leg=None):   # two legs swinging by a and -a degrees
    for s, q in ((-1, a), (1, -a)): t = rad(q); f = (s * x, -sin(t) * L, z - cos(t) * L); tube(leg or m, [(s * x, 0, z), ((s * x), f[1] * .5 - .05, (z + f[2]) / 2), f], .13); ball(m, r, (f[0], f[1] - .1, f[2] + .02), (.85, 1.3, .75), (q * .6, 0, 0))

# ---- the staff: facing -Y, about 4 units tall
P = dict(idle0=dict(), idle1=dict(bob=-.06, al=6, ar=6), **{f'run{i}': dict(leg=52 * sin(i * pi / 3), al=-58 * sin(i * pi / 3), ar=58 * sin(i * pi / 3), bob=.1 * abs(cos(i * pi / 3)), lean=9) for i in range(6)}, jump=dict(leg=38, al=150, ar=120, out=.2, lean=4), fall=dict(leg=-22, al=125, ar=140, out=.5, lean=-6), throw=dict(leg=24, al=-50, ar=98, lean=12), kick=dict(leg=-88, al=-40, ar=60, lean=-10), surf=dict(leg=12, al=88, ar=88, out=1.1, bob=-.12), hurt=dict(leg=30, al=165, ar=165, out=.5, dead=1, lean=-14), cheer=dict(leg=8, al=172, ar=172, out=.25, happy=1, bob=.08))
COAT = dict(dot=('#f2b51d', '#1d8f8a'), barnaby=('#b8322e', '#2f6b45'), pim=('#ef6a24', '#2563b8'), gladys=('#6a3f8f', '#d8a53a')); FUR = dict(dot='#8a5a38', barnaby='#6a6d78', pim='#efe6dc', gladys='#e2dfe6')
def staff(id, leg=0, al=0, ar=0, out=0., bob=0., lean=0, dead=0, happy=0):
    fat = 1.18 if id == 'barnaby' else .92 if id == 'pim' else 1.; coat, trim = F(COAT[id][0], .15), F(COAT[id][1], .1); fur = F(FUR[id]); z = bob
    feet(mat('#3a2a2c', 0, .5, .1), leg, .36 * fat, .86 + z, .62, .3, F('#33405e'))
    ball(coat, .82, (0, 0, 1.38 + z), (fat, .88, .95)); ring(trim, .66 * fat, .1, (0, 0, .92 + z), (0, 0, 0), (1, .88, 1))
    [ball(mat('#ffe9a8', .5, .3, 0), .075, (0, -.74, 1.62 + z - k * .32)) for k in range(3)]
    ring(trim, .52, .2, (0, -.02, 2.02 + z), (6, 0, 0)); tube(trim, [(.25, .42, 2.0 + z), (.45, .95, 1.9 + z + abs(leg) * .003), (.5, 1.35, 1.65 + z + abs(leg) * .006)], .15)
    for s, a in ((-1, al), (1, ar)):
        t = rad(a); sh = Vector((s * .68 * fat, 0, 1.78 + z)); d = Vector((s * (.35 + out), -sin(t), -cos(t))).normalized(); h = sh + d * .82; tube(coat, [sh, sh + d * .45 + Vector((s * .07, 0, 0)), h], .21); ring(trim, .17, .08, h - d * .08, [math.degrees(q) for q in d.to_track_quat('Z', 'Y').to_euler()]); ball(F('#f6efe4') if id != 'dot' else F('#c8452e'), .25, h + d * .1)
    hz = 2.85 + z; H = lambda m, r, p, sc=(1, 1, 1), rot=(0, 0, 0): ball(m, r, (p[0], p[1], hz + p[2]), sc, rot)
    H(fur, .92, (0, 0, 0), (1.06, .95, .93)); ey = [(-.36, -.8), (.36, -.8)]
    if id == 'dot':
        cr = F('#ecd2ae'); H(cr, .42, (0, -.72, -.24), (1.25, .75, .8)); H(INK(), .15, (0, -1.06, -.08), (1.3, .8, .9)); [H(fur, .24, (s * .74, .08, .6), (1, .6, 1)) for s in (-1, 1)]; [H(F('#c98f74'), .13, (s * .74, -.06, .6), (1, .5, 1)) for s in (-1, 1)]
        [tube(cr, [(s * .35, -.98, hz - .25 - k * .09), (s * .95, -.95, hz - .2 - k * .16)], .018) for s in (-1, 1) for k in range(2)]; tube(fur, [(0, .6, .95 + z), (0, 1.25, .7 + z), (0, 1.75, .95 + z)], .25); H(coat, .5, (0, .62, -.55), (1.4, .7, .7))
        cyl(coat, .78, .3, (0, .06, hz + .62), (-6, 0, 0), r2=.6, bevel=.1); cyl(coat, 1.06, .07, (0, .02, hz + .5), (-6, 0, 0)); cyl(trim, .76, .1, (0, .05, hz + .56), (-6, 0, 0))
    if id == 'barnaby':
        w = F('#f3f0ea'); H(w, .9, (0, -.09, 0), (.98, .95, .92)); [H(F('#23222b'), .42, (s * .42, -.52, .14), (.62, .85, 1.5), (0, s * -10, 0)) for s in (-1, 1)]; H(w, .4, (0, -.78, -.22), (1.1, .85, .8)); H(INK(), .17, (0, -1.14, -.08), (1.25, .8, .9)); [H(F('#23222b'), .22, (s * .82, .1, .5)) for s in (-1, 1)]
        ball(trim, .84, (0, .08, hz + .42), (1, .95, .72)); ring(F('#f3e6c8'), .8, .14, (0, .04, hz + .42), (-6, 0, 0)); ball(F('#f3e6c8'), .24, (0, .1, hz + 1.08)); ey = [(-.36, -.92), (.36, -.92)]
        [box(F('#7d1d1d'), (.07, .05, .9), (x, -.78 + abs(x) * .3, 1.4 + z), (0, 0, 0), .01) for x in (-.4, .4)]
    if id == 'pim':
        H(F('#fffaf2'), .36, (0, -.76, -.24), (1.2, .7, .75)); H(F('#e8778a'), .12, (0, -1.02, -.1), (1.2, .8, .8))
        for s in (-1, 1): q = rad(s * 13 + lean * .4); tube(fur, [(s * .34, .1, hz + .6), (s * .48, .14 + abs(leg) * .004, hz + 1.25), (s * .62, .22 + abs(leg) * .012, hz + 1.85)], .21); tube(F('#eda3a8'), [(s * .35, -.06, hz + .8), (s * .48, -.05 + abs(leg) * .004, hz + 1.25), (s * .6, .04 + abs(leg) * .012, hz + 1.7)], .11)
        ring(trim, .9, .1, (0, .02, hz + .4), (-14, 0, 0)); [ball(GLASS('#7fe0ff'), .3, (s * .33, -.78, hz + .55), (1.05, .5, .8), (-18, 0, 0)) for s in (-1, 1)]; [ring(F('#22325c'), .3, .06, (s * .33, -.82, hz + .55), (72, 0, 0), (1.05, .8, 1)) for s in (-1, 1)]; ball(F('#fffaf2'), .28, (0, .85, 1.05 + z)); box(WH(), (.16, .06, .16), (0, -1.0, hz - .42), bevel=.02)
    if id == 'gladys':
        H(F('#f7f2ea'), .42, (0, -.7, -.28), (1.05, .85, .9)); [H(F('#c88f94'), .05, (s * .12, -1.06, -.16)) for s in (-1, 1)]; [tube(mat('#b89a6a', 0, .5, .5), [(s * .3, .05, hz + .75), (s * .5, .3, hz + 1.25), (s * .62, .75, hz + 1.3)], .14) for s in (-1, 1)]; [H(fur, .34, (s * 1.05, .1, .1), (1.3, .5, .55), (0, s * 28, 0)) for s in (-1, 1)]
        cyl(F('#f7f2ea'), .2, .5, (0, -.66, hz - .9), (0, 0, 0), r2=.02) ; objs[-1].rotation_euler = (rad(180), 0, 0); [H(F('#fffdf8'), .3, (x, -.32, .74), (1, .9, .8)) for x in (-.3, 0, .3)]
        [ring(mat('#d8a53a', .8, .3, 0), .29, .035, (s * .36, -.98, hz + .06), (90, 0, 0)) for s in (-1, 1)]; box(mat('#d8a53a', .8, .3, 0), (.14, .04, .04), (0, -1.0, hz + .08), bevel=.01)
    if happy: [tube(INK(), [(x - .17, y - .13, hz + .02), (x, y - .17, hz + .2), (x + .17, y - .13, hz + .02)], .05) for x, y in ey]
    else: [eye_(x, y, hz + .08, .23, {'dot': '#5a3417', 'barnaby': '#7a4a1c', 'pim': '#2563b8', 'gladys': '#5f8a2a'}[id], dead=dead) for x, y in ey]
if 'cast' in ONLY:
    for id in COAT:
        reset()
        for k, v in P.items(): staff(id, **v); take(f'p_{id}_{k}', 6.4, 6.4, 2.35, turn=0 if k in ('cheer', 'hurt') else 26 if k.startswith('idle') else 40, px=36, lean=0 if k in ('cheer', 'hurt') else v.get('lean', 0))
        staff(id, al=-12, ar=88, leg=8); take(f'f_{id}', 4.7, 5.6, 2.5, turn=20, px=110, samples=64)

# ---- the appliances
def flame(x, y, z, s=1., b=0): ball(GL('#ff7a1c', 3.5), .34 * s, (x, y, z), (1, 1, 1.25)); cyl(GL('#ff7a1c', 3.5), .29 * s, .8 * s, (x + b, y, z + .5 * s), (0, b * 40, 0), r2=.01); ball(GL('#ffd84a', 6), .22 * s, (x, y - .16 * s, z - .04), (1, 1, 1.35))
def grin(y, z, w=.24, up=1): tube(INK(), [(-w, y + .05, z + .09 * up), (0, y, z), (w, y + .05, z + .09 * up)], .04)
def foe(k, a=0, act=0, dead=0):
    m = 0 if dead else 1; bz = .05 * abs(sin(rad(a * 2)))
    if k == 'm': feet(mat('#7a2018', 0, .5, .1), a, .24, .62, .5, .22, WD()); box(mat('#e0b878', 0, .7, .5), (.62, .5, 1.75), (0, 0, 1.45 + bz), bevel=.06); ball(SHINE('#d8362a'), .62, (0, 0, 2.62 + bz), (1, .95, 1.12)); [eye_(s * .23, -.52, 2.62 + bz, .2, '#5a1010', m, dead) for s in (-1, 1)]; grin(-.62, 2.28 + bz, .16, -1); dead or flame(0, .05, 3.35 + bz, 1. + act * .5, .06 if a > 0 else -.06); [tube(WD(), [(s * .3, 0, 1.7 + bz), (s * .62, -.2, 1.45 + bz), (s * .6, -.5 - act * .2, 1.6 + bz + act * .5)], .08) for s in (-1, 1)]
    if k == 't':
        feet(IR(), a, .5, .5, .38, .24); C = mat('#c9d3de', .75, .22, .1); R_ = SHINE('#e2542f'); box(C, (2.0, 1.15, 1.5), (0, 0, 1.28 + bz), bevel=.32); box(R_, (2.08, 1.2, .3), (0, 0, .68 + bz), bevel=.12); [box(BK(), (1.4, .26, .06), (0, y, 2.03 + bz), bevel=.02) for y in (-.25, .25)]
        up = .55 * act; [box(mat('#c98a45', 0, .8, .5), (1.15, .16, .8), (0, y, 1.85 + up + bz), bevel=.1) for y in (-.25, .25)]; [eye_(s * .4, -.6, 1.5 + bz, .25, '#5a1010', m, dead) for s in (-1, 1)]; grin(-.62, 1.05 + bz, .3, -1); box(BK(), (.16, .3, .16), (1.08, 0, 1.6 - act * .5 + bz), bevel=.04)
    if k == 'k':
        feet(BK(), a, .42, .5, .38, .24); C = SHINE('#2f6fc4'); ball(C, 1.0, (0, 0, 1.38 + bz), (1.05, 1, .92)); cyl(BR(), .66, .12, (0, 0, 2.12 + bz)); ball(C, .55, (0, 0, 2.16 + act * .25 + bz), (1, 1, .5)); ball(BK(), .16, (0, 0, 2.55 + act * .25 + bz)); tube(BK(), [(0, .7, 2.0 + bz), (0, .55, 3.05 + bz), (0, -.45, 3.05 + bz), (0, -.72, 2.15 + bz)], .1)
        tube(C, [(0, -.8, 1.0 + bz), (0, -1.35, 1.2 + bz), (0, -1.6, 1.75 + bz)], .19); ring(BR(), .19, .06, (0, -1.6, 1.76 + bz)); [eye_(s * .44, -.82, 1.62 + bz, .25, '#0f2a5a', m, dead) for s in (-1, 1)]; [ball(WH(), .09, (x, -.86, .95 + bz + abs(x) * .2), (1, .4, 1)) for x in (-.6, .6)]
    if k == 'c':
        q = .25 if act else 0; feet(mat('#2f7a34', 0, .6, .1), a, .26, .6 - q, .5 - q * .8, .22); C = SHINE('#d8281e'); [ball(C, .62 - i * .035 if i < 8 else .3, (0, .02 * i * i * .22 - .1, .9 + i * .2 - q + bz), (1, .95, .8)) for i in range(9)]; cyl(mat('#3f9a3c', 0, .5, .1), .42, .3, (0, .22, 2.72 - q + bz), (-10, 0, 0), r2=.2); tube(mat('#3f9a3c', 0, .5, .1), [(0, .22, 2.8 - q + bz), (.05, .35, 3.1 - q + bz), (.2, .2, 3.35 - q + bz)], .1)
        [eye_(s * .24, -.62, 1.85 - q + bz, .23, '#5a1010', m, dead) for s in (-1, 1)]; grin(-.74, 1.35 - q + bz, .2, 1); [tube(C, [(s * .5, 0, 1.4 - q + bz), (s * .85, -.15, 1.5 + act * .5 + bz)], .1) for s in (-1, 1)]
    if k == 'd':
        C = SHINE('#e85a9a'); cyl(C, .62, 1.3, (0, -.1, 1.5), (90, 0, 0), r2=.42, bevel=.1); ball(C, .7, (0, .5, 1.5)); cyl(BK(), .44, .3, (0, -.86, 1.5), (90, 0, 0)); act and ball(GL('#ff8a3a', 4), .3, (0, -.98, 1.5), (1, .3, 1)); box(C, (.42, .5, 1.1), (0, .45, .65), (12, 0, 0), .15); box(BK(), (.12, .1, .3), (0, .18, .75), bevel=.02); ring(BR(), .45, .05, (0, 1.12, 1.5), (90, 0, 0)); [eye_(s * .32, -.05, 2.02, .26, '#5a1040', m, dead) for s in (-1, 1)]
        for s in (-1, 1): slab(mat('#fff3f8', 0, .5, 0), [(0, 0), (s * .9, .25), (s * 1.0, -.15), (s * .1, -.35)], .07, (s * .5, .55, 1.7), (0, s * -a * .8 + (30 if s > 0 else -30) * (1 if a >= 0 else -1), 0))
    if k == 'i':
        O = SHINE('#ef8f1c'); slab(mat('#dfe6ee', .9, .16, .1), [(-.95, 1.2), (-.95, -.2), (-.55, -1.0), (0, -1.5), (.55, -1.0), (.95, -.2), (.95, 1.2)], .3, (0, 0, .12 + bz)); act and slab(GL('#ff5a1c', 3), [(-.9, 1.1), (-.9, -.2), (-.5, -.95), (0, -1.4), (.5, -.95), (.9, -.2), (.9, 1.1)], .1, (0, 0, .04 + bz)); slab(O, [(-.8, 1.1), (-.8, -.2), (-.4, -.85), (0, -1.15), (.4, -.85), (.8, -.2), (.8, 1.1)], .85, (0, 0, .42 + bz), bevel=.2); tube(BK(), [(0, -.55, 1.2 + bz), (0, -.35, 1.95 + bz), (0, .6, 2.0 + bz), (0, .95, 1.2 + bz)], .19); [eye_(s * .36, -.86, 1.15 + bz, .25, '#5a2a10', m, dead) for s in (-1, 1)]; [ball(IR(), .2, (s * .5, y, .12), (1, 1, .6)) for s in (-1, 1) for y in (-.3 + a * .004, .8 - a * .004)]
    if k == 'w':
        W_ = mat('#f3e4c2', 0, .4, .1); cyl(BR(), .85, .14, (0, 0, .22)); ring(BR(), .85, .08, (0, 0, .28)); ring(BR(), .26, .07, (0, .98, .4), (0, 90, 0)); cyl(W_, .52, 1.9, (0, 0, 1.2 + bz), r2=.48, bevel=.1); [ball(W_, .17, (cos(q) * .5, sin(q) * .5, 2.0 - (i % 3) * .3 + bz), (1, 1, 2.0)) for i, q in enumerate([j * pi / 4 for j in range(8)])]; cyl(INK(), .04, .35, (0, 0, 2.3 + bz)); dead or flame(0, 0, 2.62 + bz, .85 + act * .6, .05 if a > 0 else -.05); [eye_(s * .21, -.46, 1.55 + bz, .21, '#4a3a7a', 0 if not act else 1, dead) for s in (-1, 1)]; ball(INK(), .1 + act * .05, (0, -.52, 1.1 + bz), (1, .5, 1.2))
    if k == 'r':   # radiator: cast iron ribs on stubby feet
        feet(IR(), a, .55, .5, .38, .26); C = SHINE('#d9dfe6') if dead else mat('#e8c9b4', .3, .35, .3); [box(C, (.42, .62, 2.1), (x, 0, 1.6 + bz), bevel=.18) for x in (-.88, -.44, 0, .44, .88)]; [box(C, (2.1, .4, .22), (0, 0, z + bz), bevel=.08) for z in (.85, 2.35)]; dead or [box(GL('#ff5a1c', 1.2 + act * 3), (.07, .3, 1.5), (x, -.2, 1.6 + bz), bevel=0) for x in (-.66, -.22, .22, .66)]
        cyl(RD(), .3, .2, (1.3, 0, 2.3 + bz), (0, 90, 0), bevel=.05); cyl(BR(), .1, .3, (1.15, 0, 2.3 + bz), (0, 90, 0)); [eye_(s * .42, -.4, 1.95 + bz, .27, '#5a1010', m, dead) for s in (-1, 1)]; grin(-.42, 1.35 + bz + act * .1, .36, -1)
    if k == 'b':   # light bulb, screw cap on top, on two little wings
        G_ = mat('#cfd3d8', .1, .2, 0) if dead else GL('#ffd84a', .55 + act * 2.4); ball(G_, .82, (0, 0, 1.35)); cyl(G_, .5, .6, (0, 0, 2.05), r2=.4, bevel=.05); cyl(ST(), .42, .55, (0, 0, 2.5)); [ring(BR(), .42, .06, (0, 0, z), (8, 0, 0)) for z in (2.34, 2.52, 2.7)]; ball(BK(), .24, (0, 0, 2.85), (1, 1, .6)); [eye_(s * .32, -.74, 1.45, .25, '#5a3a00', m, dead) for s in (-1, 1)]; grin(-.86, .98, .2, -1)
        for s in (-1, 1): slab(mat('#eaf6ff', 0, .4, 0), [(0, 0), (s * .95, .3), (s * 1.05, -.12), (s * .1, -.35)], .07, (s * .55, .35, 1.95), (0, s * -a * .8 + (30 if s > 0 else -30) * (1 if a >= 0 else -1), 0))
if 'foes' in ONLY:
    reset()
    for k in 'mtkcdiwrb':
        for i, a in enumerate((34, 0, -34, 0)):
            if i == 3: continue
            foe(k, a); take(f'e_{k}_{i}', 5.4, 5.4, 1.9, turn=46, px=36)
        foe(k, 12, act=1); take(f'e_{k}_a', 5.4, 5.4, 1.9, turn=46, px=36); foe(k, 20, dead=1); take(f'e_{k}_z', 5.4, 5.4, 1.9, turn=20, px=36)

# ---- the bosses, about 8 units tall
def boss(n, f):
    act, dead, w = f == 'a', f == 'z', .12 if f == '1' else 0; m = 0 if dead else 1
    if n == 0:
        B, R_ = mat('#d9a13c', .85, .24, .15), SHINE('#b3262f'); [ball(BR(), .5, (s * 1.3, -.2, .4), (1, 1.2, .8)) for s in (-1, 1)]; cyl(B, 1.5, .5, (0, 0, .9), r2=1.0, bevel=.1); ball(B, 2.1, (0, 0, 3.0 - w), (1, .95, 1.05)); ring(R_, 2.02, .16, (0, 0, 3.5 - w)); cyl(B, 1.35, .5, (0, 0, 5.1 - w), r2=1.0, bevel=.1); cyl(R_, .9, .9, (0, 0, 5.7 - w), r2=.6); ball(WH(), .85, (0, 0, 6.6 - w), (1, 1, .8)); tube(WH(), [(.6, 0, 6.5 - w), (1.3, 0, 6.9 - w), (1.7, 0, 7.3 - w)], .18); ball(R_, .2, (0, 0, 7.4 - w)); [ring(B, .75, .17, (s * 2.35, 0, 3.6 - w), (90, 0, 0)) for s in (-1, 1)]
        cyl(B, .3, 1.0, (0, -2.2, 1.9 - w), (90, 0, 0)); cyl(B, .22, .6, (0, -2.6, 1.7 - w)); cyl(BK(), .1, .9, (0, -2.45, 2.3 - w), (0, 90, 0)); act and ball(GL('#ff9a3a', 4), .35, (0, -2.65, 1.3)); [eye_(s * .75, -1.82, 3.5 - w, .5, '#5a1010', m, dead) for s in (-1, 1)]; tube(R_, [(-.6, -2.02, 2.65 - w), (0, -2.12, 2.45 - w + act * .1), (.6, -2.02, 2.65 - w)], .13)
        [ball(WH(), .13, (cos(q) * 2.05, sin(q) * 1.95, 3.0 - w), (1, 1, 1)) for q in [i * pi / 6 for i in range(12)]]
    if n == 1:
        K = mat('#23262f', .5, .3, .2); R_ = SHINE('#c23a26'); [tube(ST(), [(s * .9, y, 2.4), (s * 1.8, y * 1.6, .4)], .14) for s, y in ((-1, -.5), (1, -.5), (0, 1.0))]; [cyl(BK(), .42, .3, (s * 1.8, -.8, .42), (0, 90, 0)) for s in (-1, 1)]; ball(K, 2.3, (0, 0, 3.0 - w), (1, 1, .78)); op = 1.5 if act else .35; ring(ST(), 2.3, .13, (0, 0, 3.3 - w)); cyl(GL('#ff5a1c', 3.5 if not dead else .3), 2.0, .1, (0, 0, 3.35 - w)); ball(R_, 2.3, (0, .4 * act, 3.7 + op - w), (1, 1, .62), (-18 if act else 0, 0, 0)); cyl(WD(), .16, 1.2, (0, -.2 + .4 * act, 5.5 + op - w), (0, 90, 0)); [box(ST(), (.12, .12, .4), (s * .45, -.2 + .4 * act, 5.3 + op - w)) for s in (-1, 1)]
        [eye_(s * .8, -1.95, 4.35 + op - w, .5, '#5a1010', m, dead) for s in (-1, 1)]; [cyl(WH(), .17, .4, (x, -2.05 + abs(x) * .3, 3.15 - w), r2=.02) for x in (-1.1, -.55, 0, .55, 1.1)]; [tube(mat('#a8552e', 0, .5, .3), [(x, -.8, 3.5 - w), (x + .1, -.2, 3.75 - w), (x, .6, 3.5 - w)], .24) for x in (-.9, 0, .9)]
        [tube(ST(), [(s * 2.2, 0, 3.0 - w), (s * 3.0, -.5, 3.4 - w), (s * 3.1, -1.1, 4.2 + act * .8 - w)], .13) for s in (-1, 1)]; [slab(ST(), [(-.35, 0), (.35, 0), (.3, .9), (-.3, .9)], .1, (s * 3.1, -1.1, 4.2 + act * .8 - w), (90, 0, 0)) for s in (-1, 1)]
    if n == 2:
        E = SHINE('#f0ead8'); K = BK(); [box(BR(), (.5, .5, .5), (s * 1.8, y, .3)) for s in (-1, 1) for y in (-1, 1)]; box(E, (4.7, 3.2, 4.2), (0, 0, 2.6 - w), bevel=.3); box(K, (4.9, 3.4, .35), (0, 0, 4.8 - w), bevel=.1); box(K, (3.6, .2, 1.9), (0, -1.6, 1.7 - w), bevel=.1); box(GL('#ff6a1c', (4 if act else 1.6) if not dead else .2), (3.0, .2, 1.3), (0, -1.66, 1.7 - w), bevel=.1); [box(K, (.16, .3, 1.4), (x, -1.72, 1.7 - w), bevel=.03) for x in (-.9, -.3, .3, .9)]
        [cyl(BR(), .24, .2, (x, -1.7, 4.3 - w), (90, 0, 0)) for x in (-1.7, -.85, 0, .85, 1.7)]; [eye_(s * .85, -1.62, 3.45 - w, .5, '#5a2a10', m, dead) for s in (-1, 1)]; tube(mat('#3a2418', 0, .8, 0), [(-1.2, -1.75, 2.95 - w), (-.4, -1.95, 2.75 - w), (0, -1.9, 2.95 - w), (.4, -1.95, 2.75 - w), (1.2, -1.75, 2.95 - w)], .17)
        cyl(WH(), 1.0, 1.0, (.2, .2, 5.5 - w), bevel=.05); [ball(WH(), .72, (.2 + cos(q) * .7, .2 + sin(q) * .6, 6.4 - w)) for q in [i * pi / 3 for i in range(6)]]; ball(WH(), .8, (.2, .2, 6.75 - w)); dead or [flame(s * 1.75, -.4, 5.25 - w, 1. + act * .7) for s in (-1, 1)]
    if n == 3:
        for s, c in ((-1, '#2fa8a0'), (1, '#8a4fc0')):
            C = SHINE(c); z = 3.4 + s * w; x = s * 1.6; cyl(C, 1.15, 2.4, (x, -.3, z), (90, 0, 0), r2=.78, bevel=.15); ball(C, 1.3, (x, .9, z)); cyl(BK(), .82, .4, (x, -1.65, z), (90, 0, 0)); ball(GL('#ff7a2a', 4 if act else 1.5) if not dead else BK(), .62, (x, -1.8, z), (1, .3, 1)); box(C, (.7, .8, 1.9), (x, .7, z - 1.7), (10, 0, s * 8), .25); ring(BR(), .9, .1, (x, 2.1, z), (90, 0, 0)); eye_(x - .42, -.3, z + 1.05, .42, '#3a1030', m, dead); eye_(x + .42, -.3, z + 1.05, .42, '#3a1030', 0, dead)
        tube(BK(), [(-1.6, .9, 1.0), (-.6, 1.1, .3), (.6, 1.1, .3), (1.6, .9, 1.0)], .16); cyl(BR(), .5, 1.3, (0, .4, 3.4), (0, 90, 0)); cyl(ST(), .12, 1.8, (0, .4, 5.0)); [box(CR(), (3.2, .45, .07), (cos(rad(q)) * 1.6, .4 + sin(rad(q)) * 1.6, 5.8), (8, 0, q), .02) for q in ((20, 200) if f != '1' else (110, 290))]
    if n == 4:
        G_ = mat('#2b2f3d', .6, .3, .2); box(G_, (4.2, 1.5, 4.6), (0, .3, 4.2 - w), bevel=.7); cyl(mat('#d9a13c', .9, .22, .1), 2.15, .5, (0, -.55, 4.5 - w), (90, 0, 0), bevel=.1); cyl(mat('#fbf4e2', 0, .4, 0), 1.85, .56, (0, -.56, 4.5 - w), (90, 0, 0))
        for i in range(13): q = rad(210 - i * 20); cc = '#3f8fe0' if i < 5 else '#f0b32a' if i < 8 else '#e2401c'; box(GL(cc, .8), (.14, .08, .38), (cos(q) * 1.55, -.88, 4.5 - w + sin(q) * 1.55), (0, 90 - math.degrees(q), 0), .01)
        q = rad(-20 if act else 200 if dead else 40); box(SHINE('#e2401c'), (.2, .1, 1.5), (cos(q) * .6, -.98, 4.5 - w + sin(q) * .6), (0, 90 - math.degrees(q), 0), .03); [eye_(s * .66, -.9, 4.85 - w, .46, '#8a1010', m, dead) for s in (-1, 1)]; ball(BR(), .28, (0, -1.0, 4.5 - w)); tube(INK(), [(-.6, -.92, 3.6 - w), (0, -.95, 3.8 - w if not dead else 3.5), (.6, -.92, 3.6 - w)], .09)
        [tube(CU(), [(s * 1.9, .3, 3.3 - w), (s * 3.0, 0, 3.0 - w), (s * 3.1, -.6, 4.0 + act * 1.1 - w)], .22) for s in (-1, 1)]; [ball(SHINE('#e2401c'), .5, (s * 3.1, -.6, 4.1 + act * 1.1 - w)) for s in (-1, 1)]; [cyl(BR(), .3, .5, (x, .3, 1.75 - w), r2=.4) for x in (-1.2, 0, 1.2)]; dead or [flame(x, .3, 1.2 - w, .9 + act * .4) or objs[-2].__setattr__('rotation_euler', (rad(180), 0, 0)) or objs[-2].location.__setitem__(2, .7 - w) for x in (-1.2, 0, 1.2)]
        cyl(mat('#1d2029', .4, .3, .1), 1.3, .9, (0, .3, 7.0 - w), bevel=.08); cyl(mat('#1d2029', .4, .3, .1), 1.9, .14, (0, .3, 6.55 - w)); cyl(RD(), 1.33, .22, (0, .3, 6.75 - w))
    if n == 5:   # Old Tumbler, a front-loading washing machine
        E = SHINE('#e9eef4'); T_ = SHINE('#2f8fd0'); [cyl(BK(), .4, .5, (s * 1.7, y, .3)) for s in (-1, 1) for y in (-1, 1)]; box(E, (4.6, 3.4, 5.6), (0, 0, 3.3 - w), bevel=.35); box(T_, (4.64, 3.44, .9), (0, 0, 5.75 - w), bevel=.25); box(mat('#f7fbff', 0, .4, 0), (1.5, .1, .5), (-1.2, -1.74, 5.75 - w), bevel=.05); [cyl(BR(), .27, .2, (x, -1.76, 5.75 - w), (90, 0, 0)) for x in (.6, 1.4)]
        cyl(ST(), 1.62, .3, (0, -1.72, 2.55 - w), (90, 0, 0), bevel=.08); cyl(mat('#12243e', 0, .15, 0), 1.32, .34, (0, -1.74, 2.55 - w), (90, 0, 0)); q0 = {'0': 0, '1': 40, 'a': 80, 'z': 20}[f]
        [ball(F(c), .46, (cos(rad(q0 + i * 72)) * .7, -1.86, 2.55 - w + sin(rad(q0 + i * 72)) * .7), (1.2, .35, .8), (0, i * 40, 0)) for i, c in enumerate(('#e2542f', '#f2b51d', '#3f9a6a', '#c86ab0', '#f6efe0'))]; act and ring(GL('#7fd8ff', 3), 1.5, .1, (0, -1.9, 2.55 - w), (90, 0, 0)); box(ST(), (.25, .3, .8), (1.72, -1.9, 2.55 - w), bevel=.06)
        [eye_(s * .85, -1.74, 4.75 - w, .52, '#103a5a', m, dead) for s in (-1, 1)]; [ball(WH(), r, (x, y, 6.25 + z - w)) for x, y, z, r in ((-1.4, -.6, .1, .55), (-.7, -.9, .15, .42), (-1.0, .1, .4, .6), (.3, -.5, .05, .4), (1.2, .2, .1, .5), (1.6, -.7, .05, .36))]; [tube(mat('#8f98a8', .4, .4, .2), [(s * 2.3, .2, 3.6 - w), (s * 3.0, -.2, 3.2 - w), (s * 3.1, -.9, 4.0 + act * .9 - w)], .24) for s in (-1, 1)]; [ball(F('#f6efe0'), .46, (s * 3.1, -.95, 4.15 + act * .9 - w)) for s in (-1, 1)]
    if n == 6:   # Uncle Sauna, a barrel stove with a towel round his head
        W_ = mat('#a8683a', 0, .6, .5); K = mat('#2b2f3d', .6, .35, .2); [box(K, (.6, .6, .6), (s * 1.3, y, .35), bevel=.1) for s in (-1, 1) for y in (-.8, .8)]; cyl(W_, 2.05, 4.0, (0, 0, 2.7 - w), r2=1.85, bevel=.12); [ring(BR(), r, .12, (0, 0, z - w)) for r, z in ((2.06, 1.2), (1.98, 3.0), (1.9, 4.4))]; [box(mat('#7d4a28', 0, .8, .4), (.05, .1, 3.6), (cos(q) * 1.99, sin(q) * 1.99, 2.7 - w), (0, 0, math.degrees(q)), 0) for q in [i * pi / 9 for i in range(18)]]
        box(K, (2.0, .3, 1.1), (0, -1.95, 1.75 - w), bevel=.12); box(GL('#ff6a1c', (4 if act else 1.6) if not dead else .2), (1.6, .3, .75), (0, -2.02, 1.75 - w), bevel=.08); [box(K, (.12, .3, .9), (x, -2.08, 1.75 - w), bevel=.03) for x in (-.5, 0, .5)]; [eye_(s * .75, -1.85, 3.6 - w, .5, '#5a2a10', m, dead) for s in (-1, 1)]; tube(F('#f4efe6'), [(-1.0, -1.98, 2.95 - w), (-.4, -2.2, 2.75 - w), (0, -2.15, 2.9 - w), (.4, -2.2, 2.75 - w), (1.0, -1.98, 2.95 - w)], .2)
        T_ = F('#f7f4ee'); ring(T_, 1.45, .45, (0, 0, 5.0 - w)); ring(T_, 1.15, .42, (0, 0, 5.55 - w), (6, 8, 0)); R = random.Random(6); [ball(mat('#5a5f6c', 0, .8, .3) if i % 3 or dead else GL('#ff5a1c', 1.5 + act * 2), .42, (R.uniform(-.8, .8), R.uniform(-.8, .5), 6.0 + R.uniform(-.1, .35) - w), (1.1, 1, .8)) for i in range(11)]
        [tube(K, [(s * 1.9, 0, 3.2 - w), (s * 2.8, -.4, 2.9 - w), (s * 3.0, -.9, 3.8 + act * .9 - w)], .2) for s in (-1, 1)]; cyl(WD(), .1, 2.0, (3.0, -1.0, 4.4 + act * .9 - w), (20, 0, 0)); ball(W_, .5, (3.0, -1.4, 5.4 + act * .9 - w), (1, 1, .7)); ball(K, .36, (-3.0, -.95, 3.9 + act * .9 - w))
if 'bosses' in ONLY:
    reset()
    for n in range(7):
        for f in '01az': boss(n, f); take(f'b{n}_{f}', 10, 10, 3.9, turn=30 if f != 'z' else 8, px=40)

# ---- things you pick up, throw and dodge
if 'items' in ONLY:
    reset(); S1 = lambda n, **k: take('i_' + n, 3.4, 3.4, 0, turn=k.get('turn', 20), px=38)
    M = F('#c8322b', .1); ball(M, .75, (0, 0, .25), (.95, .6, 1.1)); ball(M, .3, (.78, -.05, .05), (1, .8, 1.3), (0, 30, 0)); cyl(F('#fff3df'), .62, .45, (0, 0, -.65), bevel=.12); S1('mitt')
    B = F('#8a5a2c', .4); box(B, (.8, .7, 1.2), (.15, .1, .2), bevel=.25); box(B, (.8, 1.5, .55), (.15, -.3, -.55), bevel=.22); box(BK(), (.86, 1.6, .16), (.15, -.3, -.88), bevel=.05); ring(F('#fff3df'), .42, .17, (.15, .1, .85)); S1('boot', turn=55)
    cyl(WD(), .09, 1.9, (.5, 0, .5), (0, 32, 0)); slab(mat('#e2542f', .2, .35, .2), [(-.6, -.55), (.6, -.55), (.6, .5), (-.6, .5)], .12, (-.3, 0, -.65), (70, 32, 0)); ball(SN(), .5, (-.25, -.3, -.6), (1.1, .7, .7)); S1('scoop', turn=0)
    ball(mat('#cfeeff', 0, .05, 0), .95, (0, 0, .25)); ball(SN(), .8, (0, -.24, -.12), (1, .9, .5)); cyl(mat('#2f8a4a', 0, .6, 0), .32, .85, (0, -.55, .4), r2=.02); cyl(WD(), .85, .4, (0, 0, -.75), r2=.7, bevel=.08); ring(BR(), .72, .07, (0, 0, -.52)); S1('globe')
    H_ = GL('#ff3a5a', .9); [ball(SHINE('#f0304e'), .52, (s * .36, 0, .28), (1, .7, 1)) for s in (-1, 1)]; cyl(SHINE('#f0304e'), .03, 1.1, (0, 0, -.38), r2=.83, bevel=0); objs[-1].scale = (1, .6, 1); ball(WH(), .13, (-.42, -.36, .48)); S1('heart', turn=0)
    cyl(mat('#c98a45', 0, .8, .4), .85, .28, (0, 0, 0), (74, 0, 0), bevel=.1); [ball(mat('#4a2414', 0, .5, 0), .13, (cos(q) * r, -.18, sin(q) * r)) for q, r in ((0, .5), (1.3, .35), (2.4, .55), (3.7, .45), (5, .55), (4.4, .1))]; S1('cookie', turn=0)
    ball(SHINE('#c8d040'), .68, (0, 0, -.3)); ball(SHINE('#c8d040'), .42, (0, 0, .4), (1, 1, 1.2)); tube(WD(), [(0, 0, .8), (.08, 0, 1.05), (.2, 0, 1.2)], .06); ball(mat('#3f9a3c', 0, .6, 0), .28, (.35, 0, 1.05), (1.3, .5, .4), (0, -20, 0)); S1('pear')
    [cyl(c, .85, .34, (0, 0, -.55 + i * .34), bevel=.05) for i, c in enumerate((F('#7a3f22'), F('#fff0dc'), F('#7a3f22'), F('#ffb3c4')))]; [ball(F('#fff8f0'), .2, (cos(q) * .6, sin(q) * .6, .72)) for q in [i * pi / 3 for i in range(6)]]; ball(SHINE('#d8182e'), .24, (0, 0, .85)); S1('cake')
    cyl(mat('#d99a4a', 0, .7, .3), .7, .45, (0, 0, -.35), r2=1.0, bevel=.05); ball(mat('#e6ae5a', 0, .6, .3), .95, (0, 0, -.1), (1, 1, .5)); [ball(mat('#d99a4a', 0, .7, .3), .16, (cos(q) * .97, sin(q) * .97, -.1)) for q in [i * pi / 9 for i in range(18)]]; [box(mat('#8a3f1c', 0, .5, 0), (.5, .1, .1), (cos(q) * .4, sin(q) * .4 - .1, .32), (0, 0, math.degrees(q)), .02) for q in (.8, 2.4, 4.0, 5.5)]; S1('pie')
    cyl(GLASS('#d8f4ff'), .25, .9, (0, 0, -.55), r2=.8); cyl(GLASS('#d8f4ff'), .5, .1, (0, 0, -1.05)); [ball(F(c), .45, p) for c, p in (('#ffb3c4', (-.36, -.1, .15)), ('#fff3d8', (.36, -.1, .15)), ('#7a4628', (0, 0, .62)))]; ball(SHINE('#d8182e'), .18, (0, 0, 1.12)); S1('sundae')
    cyl(mat('#ffc93a', .8, .22, 0), .8, .18, (0, 0, 0), (90, 0, 0), bevel=.05); ring(mat('#fff0a8', .7, .25, 0), .72, .07, (0, -.08, 0), (90, 0, 0)); [box(WH(), (.13, .1, 1.05), (0, -.12, 0), (0, a, 0), .03) for a in (0, 60, 120)]; S1('coin', turn=0)
    box(mat('#c98a45', 0, .8, .5), (1.4, .35, 1.3), (0, 0, 0), bevel=.2); box(mat('#f0cf95', 0, .8, .2), (1.1, .4, 1.0), (0, 0, 0), bevel=.15); box(mat('#ffe04a', 0, .3, 0), (.42, .5, .36), (.1, 0, .1), bevel=.08); S1('toast', turn=0)
    ball(mat('#2a1a18', 0, .8, 0), .72, (0, 0, 0)); [ball(GL('#ff5a14', 4), .27, (cos(q) * .5, -.45, sin(q) * .5)) for q in (.4, 1.7, 2.9, 4.1, 5.4)]; ball(GL('#ffc23a', 6), .3, (0, -.55, 0)); S1('coal', turn=0)
    ball(GL('#e08a2a', 1.4), .55, (0, 0, -.25)); cyl(GL('#e08a2a', 1.4), .5, .95, (0, 0, .3), r2=.01); ball(WH(), .13, (-.2, -.5, -.15)); S1('tea', turn=0)
    for f in (0, 1):
        ball(GL('#ffb01c', 1.5), 1.0, (0, 0, 0)); [cyl(GL('#ff7a14', 2.2), .24, .75 + .2 * ((i + f) % 2), (cos(q) * 1.35, .1, sin(q) * 1.35), (0, 90 - math.degrees(q), 0), r2=.01) for i, q in enumerate([j * pi / 5 for j in range(10)])]; [eye_(s * .36, -.86, .12, .27, '#7a2010', 1) for s in (-1, 1)]; grin(-1.0, -.38, .3, -1); take(f'i_sun{f}', 4.6, 4.6, 0, turn=0, px=38)
    R = random.Random(4)
    ball(SN(), 1.5, (0, 0, 0)); [ball(mat('#eaf4ff', 0, .7, 0), R.uniform(.25, .5), Vector((R.gauss(0, 1), R.gauss(0, 1) - .4, R.gauss(0, 1))).normalized() * 1.28) for _ in range(46)]; take('ball', 4, 4, 0, turn=0, px=64, tilt=90)
    for i, (n, h) in enumerate(((10, .5), (22, 1.0), (40, 1.7))):   # snow piling up on an enemy
        for _ in range(n): q = R.uniform(0, 2 * pi); z = R.uniform(0, h) ** 1.0 * 1.35; ball(SN(), R.uniform(.35, .55), (cos(q) * 1.05 * (1 - z * .12), sin(q) * .9 - .1, z))
        take(f'snow{i + 1}', 4.4, 4.4, 1.2, turn=0, px=36)

# ---- ledges: 10 tiles per strip, one unit per tile, so a run of any length can be cut from it
def caps(n=10, z=.0, h=.13, m=None, seed=3):
    R = random.Random(seed); m = m or SN(); box(m, (n, .9, h), (n / 2, 0, z), bevel=.06)
    for i in range(n): [ball(m, R.uniform(.2, .3), (i + x, -.32 + R.uniform(-.06, .06), z - R.uniform(0, .05)), (1.1, .5, .62)) for x in (.22, .5, .78)]
def strip(name, h=1.4, cz=-.25, n=10): pose(); shoot(name, n + 1, h, (n / 2, 0, cz), px=96, tilt=84); clear()
def ledge(ch, floor=0):
    n = 10
    if ch == 0: W_ = mat('#6d4630', 0, .7, .8); [box(W_, (.97, .8, .3), (i + .5, 0, -.24), bevel=.04) for i in range(n)]; [cyl(mat('#8a5c3e', 0, .7, .6), .12, .84, (i, 0, -.24), (90, 0, 0)) for i in range(n + 1)]; caps(z=-.02)
    if ch == 1: R = random.Random(2); [box(mat('#5b7894' if i % 2 else '#6a8aa6', 0, .7, .7), (.48, .8, .34), (i * .5 + .25, 0, -.24), bevel=.06) for i in range(n * 2)]; caps(z=-.02, h=.08, m=mat('#d8f0ff', 0, .35, 0))
    if ch == 2: box(mat('#c4ccd6', .8, .25, .1), (n, .86, .12), (n / 2, 0, -.06), bevel=.03); [box(SHINE('#d8433a' if i % 2 else '#f6efe0'), (.49, .8, .28), (i * .5 + .25, 0, -.26), bevel=.03) for i in range(n * 2)]
    if ch == 3: R_ = mat('#b83a2c', .3, .45, .6); [box(R_, (n, .8, .08), (n / 2, 0, z), bevel=.02) for z in (-.08, -.4)]; [box(R_, (.09, .3, .5), (i + x, -.2, -.24), (0, a, 0), .01) for i in range(n) for x, a in ((.25, 45), (.75, -45))]; caps(z=0, h=.1)
    if ch == 4: box(mat('#4a4350', .7, .4, .6), (n, .84, .34), (n / 2, 0, -.2), bevel=.04); [ball(BR(), .055, (i + x, -.43, -.2)) for i in range(n) for x in (.12, .88)]; [box(HAZ(1.6), (.62, .05, .16), (i + .5, -.42, -.2), bevel=0) for i in range(n)]; box(mat('#8d8494', .8, .3, .3), (n, .86, .05), (n / 2, 0, -.01), bevel=.01)
    if ch == 5: [box(F('#f3ead8') if i % 2 else F('#8fc4e0'), (.98, .86, .26), (i + .5, 0, -.27), bevel=.1) for i in range(n)]; box(mat('#c99a66', 0, .6, .4), (n, .86, .12), (n / 2, 0, -.05), bevel=.03); [cyl(BR(), .07, .1, (i, -.44, -.26), (90, 0, 0)) for i in range(n + 1)]
    if ch == 6: [box(mat('#b98552' if i % 2 else '#a87444', 0, .65, .5), (.48, .84, .16), (i * .5 + .25, 0, -.08), bevel=.04) for i in range(n * 2)]; box(mat('#7d5230', 0, .7, .5), (n, .5, .2), (n / 2, .05, -.28), bevel=.04); [ball(mat('#6f8a86', 0, .8, .2), .13, (i + .5, -.36, -.27), (1.5, 1, .8)) for i in range(n)]
if 'tiles' in ONLY:
    reset()
    for ch in range(7):
        ledge(ch); strip(f'l{ch}')
        W1 = (mat('#7a5038', 0, .75, .8), mat('#4f6c88', 0, .7, .8), SHINE('#dfe6ea'), mat('#8f98a8', .5, .45, .6), mat('#7a3a30', 0, .85, .8), SHINE('#7fb2cf'), mat('#8a6a50', 0, .7, .6))[ch]; W2 = (mat('#694330', 0, .75, .8), mat('#5b7a96', 0, .7, .8), SHINE('#a9cfd8'), mat('#7f8898', .5, .45, .6), mat('#6b322b', 0, .85, .8), SHINE('#e6ecef'), mat('#7a5c46', 0, .7, .6))[ch]
        def bricks(broken=0):
            for r in range(3):
                for c in range(-1, 3):
                    x = c * .5 + (.25 if r % 2 else 0) + .25
                    if -.26 < x < 1.26: box(W1 if (r + c) % 2 else W2, (.47, .5, .3), (x, 0, r / 3 + 1 / 6), (0, (r * 7 + c * 5) % 9 - 4 if broken else 0, 0), .04)
            box(mat('#231c28', 0, .9, 0), (1.4, .3, 1.2), (.5, .15, .5), bevel=0)
        bricks(); pose(); shoot(f'w{ch}', 1, 1, (.5, 0, .5), px=96, tilt=90); clear()
        # floor: the ledge look on top of a wall
        [box(W1 if (i + r) % 2 else W2, (.97, .5, .46), (i + .5 + r * .5, 0, -.62 - r * .48), bevel=.05) for i in range(-1, 11) for r in range(2)]; box(mat('#231c28', 0, .9, 0), (12, .3, 1.4), (5, .2, -.8), bevel=0); ledge(ch); strip(f'g{ch}', 1.7, -.4)
    I = mat('#a8e2ff', .1, .08, 0); box(I, (10, .8, .34), (5, 0, -.2), bevel=.08); R = random.Random(5); [cyl(I, .1, R.uniform(.2, .42), (i + x, -.3, -.5), r2=.0) for i in range(10) for x in (.2, .5, .8)]; [o.__setattr__('rotation_euler', (rad(180), 0, 0)) for o in objs[1:]]; [box(WH(), (.3, .02, .03), (i + .4, -.41, -.12), (0, -35, 0), 0) for i in range(10)]; strip('l_ice')
    box(BK(), (10, .84, .09), (5, 0, -.05), bevel=.04); box(BK(), (10, .84, .09), (5, 0, -.4), bevel=.04); [cyl(ST(), .13, .86, (i + x, 0, -.22), (90, 0, 0)) for i in range(10) for x in (.25, .75)]; [cyl(RD(), .05, .9, (i + x, 0, -.22), (90, 0, 0)) for i in range(10) for x in (.25, .75)]; strip('l_belt')
    for n, g in (('l_hot0', 0), ('l_hot1', 1)): box(IR(), (10, .84, .34), (5, 0, -.24), bevel=.05); [box(GL('#ff4a14', 4) if g else mat('#6a3a38', .4, .5, .3), (.8, .86, .1), (i + .5, 0, -.05), bevel=.03) for i in range(10)]; [box(GL('#ff4a14', 4) if g else mat('#6a3a38', .4, .5, .3), (.5, .05, .07), (i + .5, -.43, -.25), bevel=.01) for i in range(10)]; strip(n)
    box(F('#ffb3c4'), (10, .86, .16), (5, 0, -.06), bevel=.07); [ball(F('#e87a98'), .05, (i + .5, -.42, -.05)) for i in range(10)]; box(BK(), (10, .84, .06), (5, 0, -.45), bevel=.02); [ring(ST(), .15, .035, (i + x, -.3, z), (0, 0, 0), (1, .6, 1)) for i in range(10) for x in (.25, .75) for z in (-.2, -.28, -.36)]; strip('l_spring')
    Cw = mat('#bfe6fa', .1, .2, 0); R = random.Random(8); [box(Cw, (.5, .4, .5), (x, 0, z), (0, R.uniform(-8, 8), 0), .06) for x in (.26, .74) for z in (.26, .74)]; [box(mat('#2c5f86', 0, .8, 0), (.05, .06, L), (x, -.22, z), (0, a, 0), 0) for x, z, a, L in ((.5, .5, 28, .8), (.35, .35, -50, .5), (.68, .7, 70, .42), (.6, .25, 15, .4))]; box(mat('#2c5f86', 0, .8, 0), (1, .2, 1), (.5, .2, .5), bevel=0); pose(); shoot('w_crack', 1, 1, (.5, 0, .5), px=96, tilt=90); clear()
    box(SHINE('#2f7a5c'), (2.4, .8, .22), (0, 0, -.14), bevel=.07); box(SHINE('#f2b51d'), (2.44, .84, .07), (0, 0, -.02), bevel=.02); [ball(BR(), .09, (s * 1.05, -.42, -.15)) for s in (-1, 1)]; caps(0); clear() if False else None; pose(); shoot('lift', 3, 1, (0, 0, -.1), px=96, tilt=84); clear()

# ---- backdrops: kept soft and a little dark so the sprites stay in front
def sky(top, bot, z=0):
    m = bpy.data.materials.new('sky'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; e = N.new('ShaderNodeEmission'); out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 0; r.inputs[2].default_value = 14; x = N.new('ShaderNodeValToRGB'); x.color_ramp.elements[0].color = (*hexc(bot), 1); x.color_ramp.elements[1].color = (*hexc(top), 1)
    L.new(g.outputs['Position'], s.inputs[0]); L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], x.inputs[0]); L.new(x.outputs[0], e.inputs[0]); L.new(e.outputs[0], out.inputs['Surface']); box(m, (60, .1, 40), (10, 40, 7), bevel=0)
def peak(x, y, h, w, c, sn=True):
    R = random.Random(int(x * 7 + h * 13)); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=9, radius1=w, radius2=.02, depth=h); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3, use_grid_fill=True)
    from mathutils import noise
    for v in bm.verts: v.co += Vector((noise.noise(v.co * .9 + Vector((x, 0, 0))), noise.noise(v.co * .9 + Vector((0, x, 5))), noise.noise(v.co * 1.1))) * h * .1 * min(1, (h / 2 - v.co.z) / h * 3)
    o = put(bm, c, (x, y, h / 2 - .5), smooth=False); o.data.materials.append(SN())
    for f in o.data.polygons:
        if f.center.z > h * .12 + (f.index % 5) * h * .06 or (f.normal.x < -.1 and f.index % 3): f.material_index = 1
def pine(x, y, z, s): cyl(WD(), .1 * s, .6 * s, (x, y, z + .2 * s)); [(cyl(mat('#24504a', 0, .9, .3), (.7 - i * .17) * s, .75 * s, (x, y, z + (.6 + i * .45) * s), r2=.03, seg=10), cyl(SN(), (.55 - i * .15) * s, .35 * s, (x, y - .05, z + (.86 + i * .45) * s), r2=.03, seg=10)) for i in range(3)]
def gable(x, y, z, w, h, wall, d=2):
    box(wall, (w, d, h), (x, y, z + h / 2), bevel=.05); a = 42; L = w / 2 / cos(rad(a)) + .5
    for s in (-1, 1): box(mat('#4a3038', 0, .8, .6), (L, d + .8, .2), (x + s * w / 4.1, y, z + h + w / 4 * math.tan(rad(a)) - .05), (0, s * a, 0), .04); box(SN(), (L * .98, d + .9, .28), (x + s * w / 4.1, y, z + h + w / 4 * math.tan(rad(a)) + .18), (0, s * a, 0), .12)
    bm = bmesh.new(); v = [bm.verts.new(p) for p in ((-w / 2, 0, 0), (w / 2, 0, 0), (0, 0, w / 2 * math.tan(rad(a))))]; bm.faces.new(v); put(bm, wall, (x, y - d / 2, z + h), smooth=False)
    for i in (-1, 1): box(GL('#ffb84a', 1.6), (w * .17, .1, h * .34), (x + i * w * .23, y - d / 2 - .02, z + h * .55), bevel=.02); box(WD(), (.05, .14, h * .36), (x + i * w * .23, y - d / 2 - .05, z + h * .55), bevel=0); box(SN(), (w * .22, .2, .09), (x + i * w * .23, y - d / 2 - .08, z + h * .36), bevel=.03)
    box(GL('#ffb84a', 1.6), (w * .12, .1, w * .14), (x, y - d / 2 - .02, z + h + w * .15), bevel=.02)
def bg(n):
    R = random.Random(n + 3)
    if n == 0: sky('#1b2350', '#8a5f8e'); [peak(x, 26 + i % 3 * 2, h, w, mat(c, 0, .9, .2)) for i, (x, h, w, c) in enumerate(((1, 9, 6, '#4a5a8a'), (8, 11.5, 7, '#53639a'), (16, 9.5, 6.5, '#4a5a8a'), (21, 8, 5, '#44528a')))]; [pine(R.uniform(-1, 21), R.uniform(14, 18), 1.5, R.uniform(1.6, 2.6)) for _ in range(24)]; gable(3.6, 9, 0, 6, 3.2, mat('#7a5240', 0, .8, .6)); gable(15.8, 9, 0, 6.6, 3.8, mat('#6d4c48', 0, .8, .6)); gable(9.8, 11, 0, 5, 5.2, mat('#805a45', 0, .8, .6)); [box(F('#6a4a48', .5), (.7, .7, 2), (x, 9, z), bevel=.05) for x, z in ((1.8, 5.4), (17.8, 6.2))]; box(SN(), (30, 12, .6), (10, 12, -.2), bevel=.2); ball(GL('#fff3cf', 1.3), .8, (17.5, 38, 12))
    if n == 1: sky('#0d2238', '#1d4a66'); [cyl(mat('#5fa6c8' if i % 2 else '#4a8ab0', .1, .2, .2), R.uniform(.4, 1.0), R.uniform(3, 8), (R.uniform(-1, 21), R.uniform(8, 20), 14.5), r2=.02, seg=7) for i in range(34)]; [o.__setattr__('rotation_euler', (rad(180), 0, 0)) for o in objs[1:]]; [cyl(mat('#4a8ab0', .1, .2, .2), R.uniform(.5, 1.1), R.uniform(2, 5), (R.uniform(-1, 21), R.uniform(10, 20), 1), r2=.05, seg=7) for _ in range(20)]; [box(mat('#3a5470', 0, .8, .8), (2.4, 2, 1.1), (i * 2.5 + (r % 2) * 1.2, 24, r * 1.15), (0, 0, R.uniform(-3, 3)), .12) for i in range(-1, 10) for r in range(14)]; [(cyl(WD(), .95, 1.5, (x, 9, z), (90, 0, 0), bevel=.1), ring(IR(), .96, .07, (x, 8.3, z), (90, 0, 0)), cyl(mat('#8a5c3e', 0, .7, .6), .8, .1, (x, 8.2, z), (90, 0, 0))) for x, z in ((2, 1), (4, 1), (3, 2.7), (17, 1), (18.9, 1), (18, 2.7))]; [ball(GL('#7fe6ff', 2), .3, (x, 9, z)) for x, z in ((6.5, 9), (13.5, 9.5), (10, 5))]; box(SN(), (30, 14, .5), (10, 12, 0), bevel=.2)
    if n == 2:
        sky('#3a2a30', '#3a2a30'); [box(mat('#c9b48f' if (i + r) % 2 else '#b79f7c', 0, .5, .3), (.97, .2, .97), (i, 14, r), bevel=.04) for i in range(-1, 22) for r in range(15)]; box(mat('#6d4a3c', 0, .7, .6), (24, .6, .4), (10, 13.4, 9.4), bevel=.05); [box(mat('#6d4a3c', 0, .7, .6), (.3, .5, 1), (x, 13.4, 8.9), bevel=.05) for x in (2, 10, 18)]
        for i, x in enumerate((1, 3.2, 5.6, 7.6, 12.4, 14.6, 16.8, 19)): r = (.8, .6, .95, .55)[i % 4]; cyl(CU(), r, .55, (x, 13, 7.4), (90, 0, 0), bevel=.08); ring(BR(), r, .06, (x, 12.7, 7.4), (90, 0, 0)); cyl(IR(), .07, 1.1, (x, 13, 7.4 + r + .5))
        box(mat('#54392f', 0, .7, .5), (4.6, .4, 3.6), (10, 13.7, 4.7), bevel=.1); box(GL('#5f86c8', .7), (4, .42, 3), (10, 13.65, 4.7), bevel=0); box(WD(), (.15, .5, 3), (10, 13.6, 4.7), bevel=0); box(WD(), (4, .5, .15), (10, 13.6, 4.7), bevel=0); box(SN(), (4.2, .6, .4), (10, 13.5, 3.3), bevel=.15)
        [box(mat('#5f7f78', 0, .6, .5), (2.3, 2, 2.3), (x, 12, 1.1), bevel=.1) for x in (1, 3.5, 6, 14, 16.5, 19)]; box(mat('#8d6a48', 0, .6, .6), (9, 2.4, .3), (3, 12, 2.4), bevel=.06); box(mat('#8d6a48', 0, .6, .6), (9, 2.4, .3), (17, 12, 2.4), bevel=.06); [cyl(F(c), .3, .8, (x, 11.6, 2.95), bevel=.06) for x, c in ((1, '#c8553a'), (1.8, '#e0b84a'), (2.6, '#5a8a5a'), (15.5, '#e0b84a'), (16.3, '#c8553a'), (18.4, '#5a7aa0'))]
    if n == 3: sky('#3f76b8', '#f3b9a0'); [peak(x, 28 - i, h, w, mat(c, 0, .9, .2)) for i, (x, h, w, c) in enumerate(((3, 8, 7, '#7a86b4'), (11, 10, 8, '#6d7bb0'), (19, 7.5, 6, '#7a86b4'), (-1, 5, 5, '#5f6ea4'), (15, 4.5, 6, '#5f6ea4')))]; [ball(mat('#fff1ea', 0, 1, 0), R.uniform(.8, 1.8), (x + R.uniform(-1.6, 1.6), 15 + R.uniform(-1, 1), R.uniform(-.5, 1.2)), (1.4, 1, .7)) for x in range(-1, 22, 2) for _ in range(5)]; tube(BK(), [(-3, 12, 11), (10, 12, 8.6), (23, 12, 12)], .06); [(box(SHINE(c), (1.7, 1.2, 1.5), (x, 12, z), bevel=.25), box(GL('#ffe3a0', 1), (1.2, 1.24, .55), (x, 12, z + .2), bevel=.05), tube(BK(), [(x, 12, z + .7), (x, 12, z + 1.5)], .06)) for x, z, c in ((4.4, 7.75, '#c8453a'), (15.4, 7.95, '#d8a02c'))]; [(box(mat('#5a6480', .5, .5, .4), (.35, .35, 14), (x, 13, 4), bevel=.03), box(mat('#5a6480', .5, .5, .4), (2.4, .4, .3), (x, 13, z), bevel=.03)) for x, z in ((.4, 10.6), (19.6, 11.2))]
    if n == 4:
        sky('#1f1218', '#3a1a18'); [box(mat('#5a2f2c' if (i + r) % 3 else '#4d2826', 0, .9, .7), (1.45, .4, .7), (i * 1.5 + (r % 2) * .75, 16, r * .74), bevel=.05) for i in range(-1, 16) for r in range(20)]
        for x, r in ((3.4, 2.3), (16.6, 2.5), (10, 1.9)): cyl(mat('#6d5148', .6, .45, .6), r, 8, (x, 12.5, 4), bevel=.2); ball(mat('#6d5148', .6, .45, .6), r, (x, 12.5, 8), (1, 1, .5)); [ring(CU(), r + .02, .11, (x, 12.5, z)) for z in (1, 3.2, 5.6, 7.6)]; cyl(BR(), r * .42, .4, (x, 12.5 - r, 2.1), (90, 0, 0)); cyl(GL('#ff7a24', 2), r * .32, .44, (x, 12.5 - r, 2.1), (90, 0, 0)); cyl(CR(), .4, .2, (x, 12.4 - r, 4.5), (90, 0, 0)); ring(BR(), .4, .07, (x, 12.3 - r, 4.5), (90, 0, 0))
        [tube(CU(), p, .24) for p in ([(3.4, 12.5, 9), (3.4, 12.5, 11), (6, 12.5, 11.6), (10, 12.5, 11.4), (10, 12.5, 8.8)], [(16.6, 12.5, 9), (16.6, 12.5, 12.4), (21, 12.5, 12.6)], [(-1, 12, 6), (1, 12, 6), (1, 12, 13)], [(13, 11, -1), (13, 11, 6), (13.4, 11, 14)])]; [ball(GL('#ff9a3a', 2), .2, (x, 11.5, 9.6)) for x in (6.7, 13)]
    if n == 5:   # the laundry: tiled wall, a row of machines, washing on the line
        sky('#28405a', '#28405a'); [box(mat('#9fbccb' if (i + r) % 2 else '#8cabbd', 0, .4, .2), (.97, .2, .97), (i, 15, r), bevel=.04) for i in range(-1, 22) for r in range(15)]; [box(mat('#5f87a8', 0, .6, .3), (24, .5, .35), (10, 14.4, z), bevel=.05) for z in (4.9, 12.9)]
        for i in range(6): x = i * 3.7 + .8; box(mat('#c3ccd4', 0, .5, .3), (3.1, 2.4, 3.9), (x, 12.5, 2), bevel=.2); box(mat('#5f8fb8', 0, .5, .2), (3.0, .2, .6), (x, 11.25, 3.45), bevel=.06); cyl(ST(), 1.12, .2, (x, 11.2, 1.7), (90, 0, 0), bevel=.05); cyl(mat('#1d3350', 0, .2, 0), .9, .24, (x, 11.18, 1.7), (90, 0, 0)); [ball(F(c, .1), .34, (x + dx, 11.05, 1.5 + dz), (1.2, .3, .8)) for c, dx, dz in ((('#b8604a', -.3, 0), ('#c8a24a', .3, .15)) if i % 2 else (('#5a8a78', -.2, .2), ('#a8789a', .3, -.1)))]
        for z, y, off in ((11.4, 13, 0), (8.3, 13.4, 1.6)):
            tube(BK(), [(-2, y, z + .3), (5, y, z - .1), (10, y, z), (15, y, z - .1), (22, y, z + .3)], .05); [(box(F(c), (w_, .1, h), (x + off, y, z - h / 2 - .05), (0, R.uniform(-3, 3), 0), .04), [box(WD(), (.09, .16, .3), (x + off + s * w_ * .35, y - .05, z), bevel=.02) for s in (-1, 1)]) for x, w_, h, c in ((.2, 1.8, 2.0, '#d8cdb8'), (2.8, 1.2, 1.5, '#b86a58'), (5.0, 2.0, 1.8, '#a9bccb'), (7.9, 1.2, 1.4, '#c9a45a'), (10.2, 1.9, 2.1, '#d8cdb8'), (13.0, 1.4, 1.5, '#6f9a86'), (15.2, 1.9, 1.8, '#b88aa0'), (18.0, 1.5, 2.0, '#a9bccb'))]
    if n == 6:   # the steam baths: timber hall, a round window on the mountains, a hot pool
        sky('#23364a', '#c98a6a'); peak(8.4, 30, 9.5, 6, mat('#5f6f9a', 0, .9, .2)); peak(13, 28, 7.5, 5, mat('#53628c', 0, .9, .2)); W1_ = '#7a5438'; W2_ = '#6b4830'
        [box(mat(W1_ if i % 2 else W2_, 0, .8, .7), (1.02, .4, 15), (i, 16, 7), bevel=.05) for i in range(-1, 22) if not 6 <= i <= 14]; [box(mat(W1_ if i % 2 else W2_, 0, .8, .7), (1.02, .4, h), (i, 16, z), bevel=.05) for i in range(6, 15) for h, z in ((4.6, 2.2), (3.6, 13.0))]; ring(mat('#4a3022', 0, .7, .5), 4.5, .5, (10, 15.6, 7.9), (90, 0, 0)); [box(mat('#4a3022', 0, .7, .5), s_, (10, 15.6, 7.9), bevel=.03) for s_ in ((.2, .3, 8.6), (8.6, .3, .2))]
        [box(mat('#4a3022', 0, .8, .6), (.7, .7, 15), (x, 14.5, 7), bevel=.08) for x in (2.6, 17.4)]; box(mat('#4a3022', 0, .8, .6), (24, .7, .6), (10, 14.4, 12.6), bevel=.08); [(ball(GL('#ffc070', 1.2), .55, (x, 13.8, 9.9), (1, 1, 1.25)), tube(BK(), [(x, 13.8, 10.5), (x, 13.8, 12.5)], .04)) for x in (.7, 4.6, 15.4, 19.3)]
        box(mat('#3f8f98', .1, .15, 0), (26, 6, .3), (10, 11, .9), bevel=.05); [ball(mat('#6a7078', 0, .85, .3), R.uniform(.5, .95), (x + R.uniform(-.3, .3), 8 + R.uniform(-.2, .3), .7), (1.2, 1, .75)) for x in range(-1, 22)]; [ball(mat('#e8f2f4', 0, 1, 0), R.uniform(.5, 1.1), (R.uniform(-1, 21), R.uniform(10, 13), R.uniform(1.4, 2.3)), (1.6, 1, .6)) for _ in range(20)]; [(cyl(WD(), .5, .6, (x, 9, 1.8), r2=.6), ring(BR(), .56, .05, (x, 9, 1.8))) for x in (4.2, 16.2)]
if 'bg' in ONLY:
    for n in range(7): reset(); bg(n); shoot(f'bg{n}', 20, 14, (10, 0, 7), px=64, tilt=90, samples=40); clear()

if 'logo' in ONLY:
    reset(); fn = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf')
    def word(t, z, s, m, y=0, ex=.16, off=0., rot=0, dx=0):
        c = bpy.data.curves.new('w', 'FONT'); c.font = fn; c.body = t; c.size = s; c.align_x = 'CENTER'; c.extrude = ex; c.bevel_depth = .05; c.bevel_resolution = 3; c.offset = off; c.space_character = .98; o = bpy.data.objects.new('w', c); c.materials.append(m); o.location = (dx, y, z); o.rotation_euler = (rad(90), rad(rot), 0); bpy.context.scene.collection.objects.link(o); objs.append(o)
    R = random.Random(1)
    for t, z, s, r in (('COLD', 1.95, 3.0, -4), ('SHOULDER', 0, 2.35, -4)): word(t, z, s, mat('#12234f', 0, .5, 0), .25, .3, .1, r); word(t, z, s, SHINE('#4fb8f2' if t == 'COLD' else '#ff8a2a'), 0, .3, 0, r); word(t, z + .17, s, SN(), .12, .34, .03, r)
    for t, z in (('a', 4.05), ('b', 1.62)): [ball(SN(), R.uniform(.12, .24), (x, -.1, z + x * .07 + R.uniform(-.03, .05)), (1.4, .7, .6)) for x in ([-3, -2.6, -1.2, -.8, .7, 1.1, 2.5, 2.9] if t == 'a' else [])]
    pose(); shoot('logo', 14, 6, (0, 0, 2.05), px=80, tilt=90, samples=64); clear()
