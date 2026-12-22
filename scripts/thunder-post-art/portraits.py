from kit import *
SK = lambda c='#f2c09a': mat(c, 0, .55, 0); HR = lambda c: mat(c, 0, .45, .15)
def eyes(c, y=-1.0, z=.1, dx=.4, r=.24, lid=None, ang=0):
    for s in (-1, 1):
        ball(mat('#ffffff', 0, .25, 0), r, (s * dx, y, z), (.85, .45, 1.15)); ball(mat(c, 0, .2, 0), r * .68, (s * dx * .97, y - .07, z - .02), (.85, .4, 1.1)); ball(mat('#14101c', 0, .15, 0), r * .4, (s * dx * .96, y - .125, z - .02), (.85, .3, 1.1)); ball(GL('#ffffff', 2), r * .17, (s * dx * .96 - .06, y - .17, z + .09), (1, .4, 1))
        if lid: ball(lid, r * 1.08, (s * dx, y + .012, z + .1), (.9, .46, .95), (0, s * ang, 0))
def brow(m, z=.52, a=10, y=-1.06, dx=.4, w=.38): [box(m, (w, .1, .1), (s * dx, y, z), (0, s * a, 0), .04) for s in (-1, 1)]
def smile(m, y=-1.08, z=-.42, w=.24, d=.1): tube(m, [(-w, y + .05, z + d), (0, y, z), (w, y + .05, z + d)], .035)
def body(m, c2): ball(m, 1.05, (0, .1, -1.75), (1.15, .8, .85)); ring(c2, .5, .14, (0, 0, -1.05), (10, 0, 0))
def bolt(x, y, z, s=.3): slab(mat('#ffd23a', .3, .3, 0), [(.5 * s, 1 * s), (-.6 * s, -.1 * s), (-.05 * s, -.1 * s), (-.3 * s, -1 * s), (.6 * s, .2 * s), (.05 * s, .2 * s)], .06, (x, y, z), (90, 0, 0), .01)
def pip():
    s, h = SK(), HR('#e8762a'); ball(s, 1.05, (0, 0, 0), (1, .95, .95)); eyes('#3f8f4a'); brow(h); ball(s, .11, (0, -1.05, -.16)); smile(mat('#8a3a2a', 0, .6, 0), w=.3, d=.14); [ball(mat('#d98a62', 0, .8, 0), .035, (x, -.99, z)) for x, z in ((-.55, -.2), (-.45, -.27), (.55, -.2), (.45, -.27))]
    L = mat('#7a4526', 0, .6, .4); ball(L, 1.16, (0, .16, .16), (1, .95, 1)); [ball(h, .3, (x, -.92 + abs(x) * .3, .62 - abs(x) * .1), (1, .5, .75), (0, x * 40, 0)) for x in (-.5, -.15, .2, .55)]; ring(BK(), 1.15, .07, (0, .1, .55), (18, 0, 0))
    for q in (-1, 1): ring(BR(), .3, .07, (q * .36, -.95, .95), (62, 0, 0)); ball(GLASS('#8fe6ff'), .28, (q * .36, -.93, .95), (1, .5, 1)); ball(L, .3, (q * 1.05, 0, -.2), (.5, .9, 1.2))
    body(mat('#c8322b', 0, .6, .3), CR()); bolt(.0, -.85, -1.6)
def juno():
    s, h = SK('#b97a50'), HR('#27345e'); ball(s, 1.03, (0, 0, 0), (.98, .95, .97)); eyes('#1fa89a', r=.26); brow(h, a=-4); ball(s, .1, (0, -1.02, -.16)); smile(mat('#7a2f2a', 0, .6, 0), w=.17, d=.07)
    ball(h, 1.14, (0, .2, .18), (1, .95, 1)); [ball(h, .42, (x, -.72 + abs(x) * .25, .62 - abs(x) * .28), (1, .55, .7), (0, x * 50, 0)) for x in (-.72, -.3, .2, .7)]; ball(h, .55, (0, .3, 1.35)); ring(mat('#ff8fb0', 0, .5, .1), .4, .09, (0, .25, 1.02)); cyl(WD(), .05, 1.7, (.1, .2, 1.45), (0, 65, 0)); [ball(h, .3, (q * 1.0, .1, -.45), (.7, .8, 1.6)) for q in (-1, 1)]
    for q in (-1, 1): ring(BR(), .33, .045, (q * .4, -1.16, .08), (90, 0, 0))
    box(BR(), (.16, .05, .05), (0, -1.2, .1), bevel=.01); body(mat('#1fa89a', 0, .6, .3), CR()); slab(mat('#ffffff', 0, .5, 0), [(-.35, 0), (.35, .12), (0, -.35)], .04, (0, -.86, -1.45), (90, 0, 0))
def bruno():
    s, h = SK('#e8ab85'), HR('#3a2a24'); ball(s, 1.12, (0, 0, -.05), (1.08, .95, .95)); eyes('#6a4a2a', r=.19, z=.14); brow(h, a=6, z=.5, w=.46); ball(s, .2, (0, -1.1, -.12)); [ball(h, .27, (q * .26, -1.05, -.42), (1.5, .6, .75), (0, q * 24, 0)) for q in (-1, 1)]; [tube(h, [(q * .5, -1.02, -.42), (q * .85, -.95, -.38), (q * .92, -.92, -.12)], .09) for q in (-1, 1)]; ball(s, .5, (0, -.35, -.85), (1.5, .9, .6)); [ball(s, .2, (q * 1.18, -.05, 0)) for q in (-1, 1)]; [ball(h, .22, (q * 1.02, 0, .3), (.8, 1, 1)) for q in (-1, 1)]; [ball(mat('#f08a78', 0, .8, 0), .2, (q * .72, -.84, -.2), (1, .4, .7)) for q in (-1, 1)]
    cyl(CR(), .95, .6, (0, .05, .95)); [ball(CR(), .55, (cos(a) * .62, .05 + sin(a) * .5, 1.5)) for a in [i * pi / 3 for i in range(6)]]; ball(CR(), .65, (0, .05, 1.7)); body(CR(), mat('#c8322b', 0, .6, .2)); [cyl(BR(), .08, .08, (q * .25, -.78, -1.5 - k * .35), (90, 0, 0)) for q in (-1, 1) for k in range(2)]
def mittens():
    f, w = mat('#f0953a', 0, .85, 0), mat('#fff3df', 0, .85, 0); ball(f, 1.08, (0, 0, 0), (1.1, .92, .92)); eyes('#58c040', r=.29, dx=.46, lid=f, ang=0); ball(w, .38, (0, -.88, -.34), (1.35, .7, .85)); ball(mat('#ff8fa0', 0, .4, 0), .1, (0, -1.17, -.2), (1.3, .8, .8)); [tube(mat('#7a3a2a', 0, .6, 0), [(0, -1.15, -.34), (q * .12, -1.13, -.46), (q * .28, -1.08, -.38)], .03) for q in (-1, 1)]
    for q in (-1, 1): cyl(f, .42, .9, (q * .72, .05, .95), (0, q * 18, 0), r2=.03, seg=4); cyl(mat('#ff9fae', 0, .7, 0), .26, .6, (q * .71, -.14, .9), (0, q * 18, 0), r2=.02, seg=4); [tube(w, [(q * .6, -1.0, -.3 - k * .1), (q * 1.45, -.95, -.18 - k * .22)], .018) for k in range(3)]; [box(mat('#c2601c', 0, .8, 0), (.34, .06, .09), (q * .95, -.52, .05 - k * .22), (0, q * 14, q * 50), .02) for k in range(2)]
    [box(mat('#c2601c', 0, .8, 0), (.1, .08, .34 - abs(k) * .08), (k * .2, -.84, .66), (-32, 0, 0), .03) for k in (-1, 0, 1)]
    V = mat('#3a2a78', .1, .4, .2); cyl(V, .85, .42, (0, .05, 1.12), (-6, 0, 0), r2=1.0, bevel=.08); cyl(BK(), .82, .1, (0, -.35, .95), (-20, 0, 0)); ring(mat('#ffd23a', .6, .3, 0), .84, .05, (0, .04, 1.0), (-6, 0, 0)); bolt(0, -.93, 1.18, .2); body(V, mat('#ffd23a', .6, .3, .1)); [ball(mat('#ffd23a', .6, .3, .1), .26, (q * 1.0, -.1, -1.25), (1.2, .9, .5)) for q in (-1, 1)]; [cyl(mat('#ffd23a', .6, .3, 0), .12, .05, (.4 + k * .24, -.8 + k * .04, -1.55), (90, 0, 0)) for k in range(2)]
def baroness():
    s, h = SK('#f4d8cc'), HR('#e9e4f0'); ball(s, 1.0, (0, 0, 0), (.92, .92, 1.02)); eyes('#c8322b', r=.23, lid=mat('#8a4a8a', 0, .5, 0), ang=16); brow(HR('#5a3a5a'), a=24, z=.5, w=.36); cyl(s, .08, .3, (0, -1.0, -.12), (70, 0, 0), r2=.05); ball(mat('#b01f3a', 0, .3, 0), .13, (0, -.94, -.5), (1.3, .5, .5)); ball(mat('#2a1a2a', 0, .5, 0), .035, (.36, -.88, -.42)); ring(BR(), .31, .05, (.38, -1.12, .1), (90, 0, 0)); tube(BR(), [(.68, -1.08, 0), (.85, -.9, -.6), (.6, -.8, -1.1)], .02)
    ball(h, 1.05, (0, .2, .25), (1, .95, 1)); [ball(h, .55, (x, .1, z)) for x, z in ((-.6, .95), (.6, .95), (0, 1.15), (-.35, 1.5), (.35, 1.5), (0, 1.9))]
    for q in (-1, 1): [ring(h, .2, .13, (q * 1.05, -.1, .1 - k * .38), (90, 0, 0)) for k in range(3)]
    G = mat('#ffc93a', .75, .22, .1); cyl(G, .5, .3, (.35, -.2, 1.95), (-10, 14, 0), r2=.56); [cyl(G, .12, .4, (.35 + cos(a) * .48, -.2 + sin(a) * .4, 2.22), (0, 14, 0), r2=.01, seg=5) for a in [i * pi / 3 for i in range(6)]]; box(TOLL(3), (1.7, .1, .24), (0, -.72, .98), (-20, 0, 0), .02)
    body(mat('#5a1a34', .1, .5, .2), G); [slab(mat('#f5efe0', 0, .7, .1), [(cos(a) * .4, sin(a) * .4), (cos(a + .24) * 1.25, sin(a + .24) * .95), (cos(a - .24) * 1.25, sin(a - .24) * .95)], .05, (0, 0, -1.15 + .04 * (i % 2)), (-24, 0, 0), .01) for i, a in enumerate([k * pi / 7 for k in range(14)])]
def glyphs():
    t = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!.,:-+x%/?"
    for i, ch in enumerate(t):
        c = bpy.data.curves.new('x', 'FONT'); c.body = ch; c.size = 1; c.extrude = .1; c.offset = .035; c.bevel_depth = .025; c.align_x = 'CENTER'; c.materials.append(mat('#ffe6a0', .15, .3, 0, 0)); o = bpy.data.objects.new('x', c); o.location = (i % 10 * 1.0, -(i // 10) * 1.1, 0); bpy.context.scene.collection.objects.link(o); objs.append(o)
    shoot('glyphs', 10, 5.5, (4.5, -1.85, 0), px=50, tilt=0)
def logo():
    def word(t, size, x, y, m, z=0, ex=.16):
        for dm, off, dz, e in ((mat('#3a1420', .2, .4, 0), .15, -.22, .14), (BR(), .085, -.08, ex), (m, .025, .08, ex)):
            c = bpy.data.curves.new('x', 'FONT'); c.body = t; c.size = size; c.extrude = e; c.offset = off; c.bevel_depth = .03; c.space_character = 1.12; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.materials.append(dm); o = bpy.data.objects.new('x', c); o.location = (x, y, z + dz); bpy.context.scene.collection.objects.link(o); objs.append(o)
    for s in (-1, 1):
        for i in range(5): slab(CR() if i % 2 == 0 else mat('#e9c98a', 0, .5, .3), [(s * .5, -.22), (s * (5.6 - i * .55), -.05), (s * (5.9 - i * .5), .2), (s * .5, .3)], .1, (0, -.35, -.75 - i * .06), (0, 0, s * (4 + i * 9)), .03)
    slab(mat('#ffd23a', .2, .25, 0, .25), [(1.1, 2.5), (-1.5, -.1), (-.25, -.1), (-.9, -2.7), (1.6, .45), (.25, .45)], .2, (0, 0, -.6), bevel=.05)
    word('THUNDER', 1.9, 0, .72, mat('#e23a30', .1, .25, 0)); word('POST', 1.9, 0, -.95, mat('#fff3d6', .05, .3, 0)); shoot('logo', 11.6, 5.8, (0, 0, 0), px=80, tilt=8)
if __name__ == '__main__':
    reset()
    for f in () if os.environ.get('TEXT') else (pip, juno, bruno, mittens, baroness): f(); b = f is baroness; shoot('f_' + f.__name__, 3.3 * (1.12 if b else 1), 4.2 * (1.12 if b else 1), (0, 0, .4 if b else .12), px=80 / (1.12 if b else 1), tilt=84); clear()
    if not os.environ.get('FACES'): glyphs(); clear(); logo()
