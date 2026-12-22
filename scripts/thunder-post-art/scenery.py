# Six stage backdrops. Each is one period of a world that repeats every P units in Y, so the image loops with no seam.
from kit import *
W, H = 15.5, 60; P = H / cos(rad(TILT)); R = random.Random(7)
def ground(stops, scale=.5, rough=.9, bump=.4, metal=0, detail=8, z=0, emit=0, size=1.):   # noise wrapped round a cylinder = periodic in Y
    m = bpy.data.materials.new('g'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0]); k = 2 * pi / P
    def ma(op, a, v=None):
        n = N.new('ShaderNodeMath'); n.operation = op; L.new(a, n.inputs[0]); 
        if v is not None: n.inputs[1].default_value = v
        return n.outputs[0]
    th = ma('MULTIPLY', s.outputs[1], k); c = N.new('ShaderNodeCombineXYZ'); L.new(s.outputs[0], c.inputs[0]); L.new(ma('MULTIPLY', ma('COSINE', th), 1 / k), c.inputs[1]); L.new(ma('MULTIPLY', ma('SINE', th), 1 / k), c.inputs[2])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = .62; L.new(c.outputs[0], n.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); L.new(n.outputs[0], r.inputs[0]); e = r.color_ramp.elements
    e[0].position, e[0].color = stops[0][0], (*hexc(stops[0][1]), 1); e[1].position, e[1].color = stops[-1][0], (*hexc(stops[-1][1]), 1)
    for p, h in stops[1:-1]: x = e.new(p); x.color = (*hexc(h), 1)
    L.new(r.outputs[0], b.inputs['Base Color'])
    if emit: L.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .4; L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); return m
def plane(m, x0, x1, z): return box(m, (x1 - x0, P * 3, .02), ((x0 + x1) / 2, P / 2, z), bevel=0)
def wrap():
    for o in list(objs):
        if o.dimensions.y > P * 1.5: continue
        for k in (-1, 1): c = o.copy(); c.location.y += k * P; bpy.context.scene.collection.objects.link(c); objs.append(c)
def blob(m, r, x, y, z, sc=(1, 1, 1), d=.18):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4 if d > .2 else 3, radius=r); s = R.random() * 99
    from mathutils import noise
    for v in bm.verts: v.co *= 1 + d * noise.noise(v.co * 2.2 / r + Vector((s, s, 0)))
    o = put(bm, m, (x, y, z), (0, 0, R.random() * 360), sc); d > .2 and o.data.shade_smooth(); return o
def rock(m, x, y, z, r, h, n=9):
    pts = [(cos(i / n * 2 * pi) * r * R.uniform(.7, 1.1), sin(i / n * 2 * pi) * r * R.uniform(.7, 1.1)) for i in range(n)]; return slab(m, pts, h, (x, y, z), bevel=min(.18, h * .3))
def house(x, y, w, d, h, roof, wall, a=0, z=0):
    M_ = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(a), 4, 'Z')
    def at(p): return tuple(M_ @ Vector(p))
    box(wall, (w, d, h), at((0, 0, h / 2)), (0, 0, a), .04); bm = bmesh.new(); k = .14; hw, hd, rh = w / 2 + k, d / 2 + k, w * .42
    v = [bm.verts.new(p) for p in [(-hw, -hd, 0), (hw, -hd, 0), (0, -hd, rh), (-hw, hd, 0), (hw, hd, 0), (0, hd, rh)]]; [bm.faces.new([v[i] for i in f]) for f in [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)]]; put(bm, roof, at((0, 0, h)), (0, 0, a), bevel=.03, smooth=False)
    box(WD(), (.1, d + .34, .1), at((0, 0, h + rh)), (0, 0, a), .02); box(wall, (.28, .28, .7), at((w * .22, d * .2, h + rh * .8)), (0, 0, a), .03)
    for i in (-1, 1): box(GL('#ffc860', 1.6), (.2, .04, .28), at((i * w * .24, -d / 2 - .01, h * .55)), (0, 0, a), 0)
    for i in range(int(d / .42)): box(roof, (w * .56, .06, .03), at((-w * .27, -d / 2 + .2 + i * .42, h + rh * .53)), (0, -40, a), 0); box(roof, (w * .56, .06, .03), at((w * .27, -d / 2 + .2 + i * .42, h + rh * .53)), (0, 40, a), 0)
def pine(x, y, s, m, snow=None):
    cyl(WD(), .1 * s, .5 * s, (x, y, .2 * s), seg=8)
    for i in range(3): cyl(m, (.62 - i * .16) * s, .7 * s, (x, y, (.55 + i * .42) * s), r2=.04, seg=9); snow and cyl(snow, (.42 - i * .12) * s, .4 * s, (x, y, (.78 + i * .42) * s), r2=.03, seg=9)
def toll(x, y, z=0, L=4, a=0): cyl(CR(), .28, 1.5, (x, y, z + .75)); cyl(BR(), .32, .2, (x, y, z + 1.4)); box(TOLL(1.1), (L, .2, .2), (x + L / 2 * cos(rad(a)), y + L / 2 * sin(rad(a)), z + 1.2), (0, 0, a), .03); ball(GL('#ff4a3a', 4), .16, (x, y, z + 1.6))
def scatter(n, x0, x1, gap, ok=lambda x, y: True):
    pts = []
    for _ in range(n * 30):
        x, y = R.uniform(x0, x1), R.uniform(0, P)
        if ok(x, y) and all((x - a) ** 2 + min(abs(y - b), P - abs(y - b)) ** 2 > gap * gap for a, b in pts): pts.append((x, y))
        if len(pts) >= n: break
    return pts
wv = lambda y, a=1.6, n=2, ph=0: a * sin(y / P * 2 * pi * n + ph)
def ribbon(m, f, w, z, n=120):      # river or path: one strip, so it never overlaps itself
    bm = bmesh.new(); v = [[bm.verts.new((f(P * i / n) + s * w(P * i / n) / 2, P * i / n, z)) for s in (-1, 1)] for i in range(-n, 2 * n + 1)]
    for a, b in zip(v, v[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
    return put(bm, m, smooth=False)
def s0():   # Saltwick Harbour
    plane(ground([(.35, '#0e4a63'), (.52, '#17708a'), (.64, '#2f9aa8'), (.72, '#a8e0dc')], .7, .15, .5), -12, 12, 0); RF = [mat(c, 0, .7, .7, scale=3) for c in ('#b4502c', '#c4693a', '#8f3e2c', '#5a6a80')]; WL = [mat(c, 0, .8, .5) for c in ('#e6d3ac', '#d8b98a', '#c9c2b0')]; Q = ground([(.35, '#6b665e'), (.55, '#8d8575'), (.7, '#a89d86')], 1.6, .9, .6)
    y = 0
    while y < P - 1:
        d = 3.05; c = wv(y, 1.7, 2); 
        for s in (-1, 1):
            x0 = c + s * 2.5; x1 = s * 9.5; box(Q, (abs(x1 - x0), d + .02, .7), ((x0 + x1) / 2, y + d / 2, .3), bevel=.02); box(WD(), (.3, d, .16), (x0, y + d / 2, .68), bevel=.03); x = x0 + s * 1.35
            while abs(x) < 9: w = R.uniform(1.4, 1.9); house(x, y + d / 2 + R.uniform(-.15, .15), w, R.uniform(1.8, 2.4), R.uniform(.7, 1.9), R.choice(RF), R.choice(WL), R.choice([0, 0, 90]), .6); x += s * (w + .75)
            if R.random() < .6: [cyl(WD(), .16, .3, (x0 + s * .4, y + .3 + i * .36, .8)) for i in range(2)]
        y += P / 24
    for x, y in [(wv(y, 1.7, 2) + R.uniform(-1, 1), y) for y in [P * (i + .5) / 9 for i in range(9)]]: slab(WD(), [(0, -1), (.4, -.4), (.36, .8), (-.36, .8), (-.4, -.4)], .3, (x, y, .05), (0, 0, R.uniform(-30, 30))); box(CR(), (.5, .5, .3), (x, y + .2, .45), bevel=.05)
    for i in range(3): y = P * (i + .2) / 3; box(Q, (6.4, 1.3, .35), (wv(y, 1.7, 2), y, 1.0), bevel=.08); [box(CR(), (6.4, .12, .3), (wv(y, 1.7, 2), y + s * .62, 1.25), bevel=.03) for s in (-1, 1)]; toll(wv(y, 1.7, 2) - 1.6, y - .2, 1.1, 3.4)
def s1():   # Copper Canyon
    plane(ground([(.35, '#8a4526'), (.5, '#b3683a'), (.66, '#d39256')], .45, .95, .8), -12, 12, 0); A = [ground([(.35, c), (.65, d)], .9, .95, 1) for c, d in (('#8f3f22', '#c96f3c'), ('#a5522a', '#dc8a4c'), ('#7a3520', '#b05c34'))]
    plane(ground([(.35, '#5f3a28'), (.6, '#8a6248')], 1.5, 1, .8), -1.9, 1.9, .06)
    for i in range(int(P / .55)): y = i * P / int(P / .55); [box(WD(), (1.7, .2, .12), (x, y, .14), (0, 0, R.uniform(-3, 3)), .02) for x in (0,)]
    for s in (-1, 1): box(ST(), (.1, P * 3, .14), (s * .6, P / 2, .26), bevel=0)
    for x, y in scatter(70, -9, 9, 1.5, lambda x, y: abs(x) > 3.6): h = R.uniform(.5, 2.6) * (abs(x) / 6); r = R.uniform(1.0, 2.0); a = R.choice(A); rock(a, x, y, 0, r, h); rock(R.choice(A), x, y, h, r * .72, h * .4); abs(x) > 6 and rock(a, x, y, h * 1.4, r * .5, .5)
    for x, y in scatter(60, -8, 8, .7, lambda x, y: abs(x) > 2.3): blob(R.choice(A), R.uniform(.12, .3), x, y, .1)
    G = mat('#5f8a45', 0, .7, .3)
    for x, y in scatter(16, -7, 7, 2, lambda x, y: 2.2 < abs(x) < 4.2): cyl(G, .13, 1.0, (x, y, .5)); tube(G, [(x, y, .5), (x + .35, y, .5), (x + .38, y, .9)], .09); tube(G, [(x, y, .35), (x - .32, y, .38), (x - .34, y, .7)], .08)
    for i in range(4): y = P * (i + .4) / 4; s = 1 if i % 2 else -1; [cyl(WD(), .08, 1.8, (s * 3 + a, y + b, .9)) for a in (-.4, .4) for b in (-.4, .4)]; cyl(CU(), .75, 1.1, (s * 3, y, 2.1)); cyl(IR(), .85, .5, (s * 3, y, 2.9), r2=.05); toll(-s * 1.7, y + 4, 0, 3.4, 0 if s > 0 else 180)
def s2():   # Amberwood
    plane(ground([(.32, '#4d5a2a'), (.48, '#7d7a34'), (.6, '#a88a3c'), (.72, '#c07a34')], .6, .95, .5), -12, 12, 0); LV = [ground([(.3, a), (.7, b)], 3, .9, 1) for a, b in (('#a83a1c', '#e0662a'), ('#c06a1c', '#f0a53a'), ('#8f2f22', '#c4502c'), ('#b08a24', '#ecc850'), ('#5a7030', '#8fa044'))]; SN = mat('#8d8a80', 0, .85, .8); WT = ground([(.35, '#1b5560'), (.6, '#2f8088'), (.72, '#8fd0c8')], .8, .15, .4); PT = ground([(.3, '#8a6a42'), (.7, '#b8935e')], 1.5, 1, .5)
    ribbon(WT, lambda y: -3.2 + wv(y, 1.3, 2, 1), lambda y: 1.9 + .3 * sin(y / P * 14 * pi), .03); ribbon(PT, lambda y: 2.2 + wv(y, 1.5, 1), lambda y: 1.4, .02)
    far = lambda x, y: abs(x + 3.2 - wv(y, 1.3, 2, 1)) > 1.6 and abs(x - 2.2 - wv(y, 1.5, 1)) > 1.35
    mills = [(.2, P * .12), (6, P * .4), (-6.2, P * .62), (5.8, P * .85)]
    ok = lambda x, y: far(x, y) and all(math.hypot(x - a, y - b) > 2.2 for a, b in mills)
    for x, y in scatter(150, -9, 9, 1.05, ok): r = R.uniform(.55, .95); m = R.choice(LV); cyl(WD(), .12, .8, (x, y, .4), seg=8); blob(m, r, x, y, 1.1); blob(m, r * .7, x + r * .6, y - .2, .95); blob(m, r * .65, x - r * .5, y + .2, 1.35)
    for x, y in scatter(60, -8, 8, .6, far): blob(SN if R.random() < .4 else R.choice(LV), R.uniform(.12, .28), x, y, .08)
    for x, y in mills:
        cyl(SN, 1.1, 2.2, (x, y, 1.1), r2=.8, bevel=.05); cyl(mat('#7a3a2a', 0, .6, .6), 1.0, .9, (x, y, 2.6), r2=.06); [box(CR(), (.42, 1.9, .05), (x + cos(a) * 1.05, y - 1.0, 2.3 + sin(a) * 1.05), (90, 0, 0), 0).__setattr__('rotation_euler', (rad(90), a - pi / 2, 0)) for a in [.5 + i * pi / 2 for i in range(4)]]; ball(BR(), .16, (x, y - 1.0, 2.3)); box(GL('#ffc860', 1.6), (.3, .06, .4), (x, y - 1.02, 1.0), bevel=0)
    for i in range(3): y = P * (i + .3) / 3; box(WD(), (3.0, 1.0, .14), (-3.2 + wv(y, 1.3, 2, 1), y, .35), bevel=.03); toll(-4.6 + wv(y, 1.3, 2, 1), y, .3, 3)
def s3():   # The Cloud Tollway
    plane(ground([(.35, '#1f4f86'), (.5, '#2f6ba3'), (.62, '#4f8bb8'), (.72, '#8ab6cc')], .28, .5, .2), -20, 20, -14)
    C = [mat(c, 0, 1, 0, 0) for c in ('#ffffff', '#f4ecf0', '#e3e8f6')]
    for m in C: b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value = (.55, .68, .95, 1); b.inputs['Emission Strength'].default_value = .16
    for x, y in scatter(46, -10, 10, 3.2, lambda x, y: abs(x) > 2.8 or R.random() < .25):
        z = R.uniform(-12, -5); k = R.uniform(.8, 1.7)
        for _ in range(11): blob(R.choice(C), R.uniform(.5, 1.1) * k, x + R.gauss(0, 1.3) * k, y + R.gauss(0, .7) * k, z + R.uniform(-.2, .5), (1.15, 1, .7), .32)
    for i in range(4):
        y = P * (i + .5) / 4; 
        for s in (-1, 1): cyl(CR(), .5, 9, (s * 6.6, y, -5), r2=.4); [cyl(BR(), .56, .2, (s * 6.6, y, z)) for z in (-6, -3, -.6)]; ball(GL('#ff4a3a', 3), .3, (s * 6.6, y, -.2)); box(IR(), (1.8, 1.8, .4), (s * 6.6, y, -1.3), bevel=.1)
        box(TOLL(.8), (13, .4, .4), (0, y, -1.6), bevel=.05); [cyl(BR(), .1, 1.0, (x, y, -2.3)) for x in (-4, -1.3, 1.3, 4)]; [box(GL('#ffe08a', 1.6), (.7, .1, .4), (x, y - .1, -2.8), bevel=.05) for x in (-4, -1.3, 1.3, 4)]
def s4():   # Frostglass Observatory
    SN = ground([(.3, '#8fb0d0'), (.5, '#c4d8ea'), (.68, '#eef4fa')], .5, .8, .6); plane(SN, -12, 12, 0); IC = ground([(.35, '#2b6d94'), (.55, '#5aa6c4'), (.7, '#b8e6f0')], .9, .08, .3); GR = mat('#2f5a55', 0, .8, .3); W_ = mat('#f0f5fa', 0, .7, .1); SB = mat('#8d9ab0', 0, .7, .6); NV = mat('#2f4678', .4, .4, .5)
    ribbon(IC, lambda y: wv(y, 1.8, 1), lambda y: 3.6 + .5 * sin(y / P * 10 * pi), .02)
    dm = [(5.6, P * .1), (-5.4, P * .33), (5.4, P * .58), (-5.6, P * .82)]; ok = lambda x, y: abs(x - wv(y, 1.8, 1)) > 2.5 and all(math.hypot(x - a, y - b) > 2.7 for a, b in dm)
    for x, y in scatter(95, -9, 9, 1.05, ok): pine(x, y, R.uniform(.9, 1.6), GR, W_)
    X = mat('#8fd8f0', .1, .1, 0, .12)
    for x, y in scatter(20, -7, 7, 2, ok): [cyl(X, .22, R.uniform(.8, 1.9), (x + a * .3, y, .6), (R.uniform(-20, 20), a * 22, 0), r2=.02, seg=6) for a in (-1, 0, 1)]
    for x, y in scatter(40, -8, 8, .8, ok): blob(W_, R.uniform(.2, .45), x, y, .02, (1.3, 1.2, .6))
    for x, y in dm: cyl(SB, 1.75, 1.2, (x, y, .6), bevel=.08); cyl(W_, 1.85, .12, (x, y, 1.2)); ball(NV, 1.5, (x, y, 1.25)); ring(BR(), 1.52, .1, (x, y, 1.3)); box(BK(), (.5, 1.6, .5), (x, y - .7, 2.2), (45, 0, 0), .05); cyl(BR(), .24, 1.6, (x, y - 1.1, 2.5), (50, 0, 0)); [box(GL('#ffd88a', 1.6), (.26, .06, .4), (x + cos(a) * 1.75, y + sin(a) * 1.75, .6), (0, 0, math.degrees(a) + 90), 0) for a in [-pi / 2 + k * .5 for k in (-2, -1, 0, 1, 2)]]
    for i in range(3): y = P * (i + .2) / 3; toll(wv(y, 1.8, 1) - 2.2, y, 0, 4.4)
def s5():   # The Counting Palace
    n = 40; T = P / n; A = mat('#4a2436', .2, .25, .5); B = mat('#2d1a2c', .2, .25, .5); C = mat('#5c0f1e', 0, 1, .5); G = mat('#d39a3a', .8, .3)
    for i in range(n):
        for j in range(-5, 6): abs(j) > 1 and box(A if (i + j) % 2 else B, (T - .05, T - .05, .1), (j * T, i * T, 0), bevel=.03)
        box(C, (T * 2.6, T, .12), (0, i * T, .02), bevel=0); [box(G, (.14, T, .16), (s * T * 1.3, i * T, .03), bevel=0) for s in (-1, 1)]; i % 4 == 0 and [box(G, (.7, .7, .06), (0, i * T, .08), (0, 0, 45), .02)]
    for i in range(8):
        y = P * (i + .5) / 8
        for s in (-1, 1):
            box(B, (1.5, 1.5, .5), (s * 4.6, y, .25), bevel=.08); cyl(CR(), .5, 3.2, (s * 4.6, y, 1.9)); [box(CR(), (.12, .12, 3.1), (s * 4.6 + cos(a) * .5, y + sin(a) * .5, 1.9), (0, 0, math.degrees(a)), .03) for a in [k * pi / 5 for k in range(10)]]; box(G, (1.4, 1.4, .3), (s * 4.6, y, 3.6), bevel=.08); ball(GL('#ffb04a', 3), .34, (s * 4.6, y, 4.0))
        s = 1 if i % 2 else -1; box(IR(), (3.4, 3.4, .1), (s * 7.2, y + P / 16, .06), bevel=.03); ball(GL('#ff6a2a', 1.6), 1.2, (s * 7.2, y + P / 16, -.4), (1.2, 1.2, .4)); gear(G, 1.7, 18, .2, (s * 7.0, y + P / 16, .4)); gear(CU(), .95, 12, .2, (s * 5.0, y + P / 16 + 1.2, .35))
        CN = mat('#ffc93a', .75, .22, .1); [cyl(CN, .2, .06, (-s * 6.6 + R.gauss(0, .6), y + P / 16 + R.gauss(0, .5), .1 + R.random() * .3), (R.uniform(-30, 30), R.uniform(-30, 30), 0), bevel=.01, seg=14) for _ in range(34)]
if __name__ == '__main__':
    px = int(os.environ.get('BGPX', 48))
    for n in os.environ.get('ONLY', '0 1 2 3 4 5').split():
        R.seed(11 + int(n)); reset(); globals()['s' + n](); wrap(); bpy.context.scene.render.film_transparent = False; shoot(f'bg{n}', W, H, (0, P / 2, 0), px=px, samples=int(os.environ.get('SPP', 40))); print('done', n, len(objs))
