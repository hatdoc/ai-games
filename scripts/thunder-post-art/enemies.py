from kit import *
OL = lambda: mat('#6f7a3a', .2, .45); PU = lambda: mat('#5d4a86', .3, .4); TL = lambda: mat('#2f7f86', .3, .4)
def slot(x, y, z, w=.34): box(BR(), (w, .06, .2), (x, y, z), (-35, 0, 0), .02); box(BK(), (w * .62, .08, .05), (x, y - .01, z + .01), (-35, 0, 0), 0)
def ticket():   # popcorn: a flying ticket machine
    box(TOLL(3), (.8, .7, .5), (0, 0, 0), bevel=.1); box(BR(), (.86, .2, .56), (0, .28, 0), bevel=.05); slot(0, -.36, .1, .5); eye(.13, (0, -.32, .3)); 
    for s in (-1, 1): slab(IR(), [(s * .4, .2), (s * 1.0, .4), (s * 1.0, .15), (s * .4, -.15)], .06); cyl(BR(), .2, .12, (s * .95, .2, .05)); ring(ST(), .3, .03, (s * .95, .2, .14))
def kite():     # fast diver
    slab(PU(), [(0, -.95), (.3, -.2), (1.25, .55), (1.0, .7), (0, .3), (-1.0, .7), (-1.25, .55), (-.3, -.2)], .14); slab(BR(), [(0, -.8), (.14, -.1), (0, .25), (-.14, -.1)], .14, (0, 0, .1)); eye(.12, (0, -.35, .28), '#ff5a3a')
    for s in (-1, 1): slab(CR(), [(s * .55, .15), (s * .8, .35), (s * .72, .48), (s * .45, .3)], .03, (0, 0, .14)); cyl(IR(), .12, .4, (s * .4, .45, .08), (90, 0, 0))
def gyro():     # gunner with a rotor drawn in game
    ball(OL(), .5, (0, 0, 0), (1, 1.2, .9)); ball(GLASS('#ffcf5a'), .3, (0, -.38, .16), (1, .8, .8)); tube(OL(), [(0, .4, .05), (0, .9, .1), (0, 1.25, .2)], .12); slab(RD(), [(-.3, 0), (.3, 0), (.2, .25), (-.2, .25)], .05, (0, 1.15, .2))
    for s in (-1, 1): barrel(ST(), (s * .42, -.15, -.05), .6, .08); box(IR(), (.2, .5, .2), (s * .46, 0, -.05))
    cyl(BR(), .1, .3, (0, .05, .55)); cyl(BR(), .17, .08, (0, .05, .7))
def bomber():   # medium: wide coin-freighter
    ball(TL(), .55, (0, 0, 0), (1, 2.1, .85)); slab(TL(), [(-2.1, .1), (-1.9, .5), (1.9, .5), (2.1, .1), (.4, -.5), (-.4, -.5)], .2, (0, 0, -.1)); 
    for s in (-1, 1):
        for x in (.95, 1.6): cyl(BR(), .23, .7, (s * x, -.02, .05), (90, 0, 0)); cyl(IR(), .16, .1, (s * x, -.4, .05), (90, 0, 0)); ball(CR(), .1, (s * x, -.45, .05))
        slab(TOLL(3), [(s * 1.75, .12), (s * 2.1, .1), (s * 1.9, .5), (s * 1.6, .5)], .06, (0, 0, .1)); slab(TL(), [(0, 1.0), (s * .75, 1.25), (s * .7, 1.45), (0, 1.35)], .1)
    slot(0, -.98, .22, .5); eye(.17, (-.22, -.7, .4)); eye(.17, (.22, -.7, .4)); gear(BR(), .3, 10, .12, (0, .3, .45)); rivets(BR(), [(s * .4, y, .28) for s in (-1, 1) for y in (-.3, 0, .6)])
def moth():     # medium: clockwork moth
    ball(IR(), .3, (0, 0, .1), (1, 2.6, 1)); ball(BR(), .32, (0, -.8, .15))
    for s in (-1, 1):
        slab(mat('#c9762c', .2, .4), [(s * .15, -.5), (s * 1.3, -1.05), (s * 1.85, -.5), (s * 1.3, .1), (s * .2, .2)], .08, (0, 0, .15), (0, -s * 10, 0)); slab(mat('#8f3f2a', .2, .4), [(s * .15, .1), (s * 1.1, .25), (s * 1.0, .95), (s * .35, .9)], .08, (0, 0, .08), (0, -s * 8, 0))
        gear(BR(), .34, 12, .08, (s * 1.25, -.48, .42)); ball(GL('#ff5a3a'), .14, (s * 1.25, -.48, .5), (1, 1, .5)); eye(.12, (s * .16, -1.02, .3), '#7dfce0'); tube(BR(), [(s * .1, -1.0, .3), (s * .3, -1.35, .4), (s * .55, -1.4, .5)], .035); cyl(BR(), .14, .1, (s * .8, .55, .2))
def mine(): ball(IR(), .42); ring(TOLL(4), .42, .09, (0, 0, 0)); ball(GL('#ff4a2a', 6), .16, (0, -.12, .34)); [cyl(BR(), .08, .3, (cos(a) * .5, sin(a) * .5, 0), (0, 90, i * 60)) for i, a in [(i, i * pi / 3) for i in range(6)]]
def tank():
    for s in (-1, 1): box(IR(), (.4, 1.7, .4), (s * .62, 0, -.1), bevel=.15); [box(BK(), (.44, .08, .42), (s * .62, -.75 + i * .21, -.1), bevel=.02) for i in range(8)]
    box(OL(), (1.0, 1.4, .4), (0, 0, .1), bevel=.1); box(TOLL(3), (1.0, .16, .22), (0, -.72, .1), bevel=.03); rivets(BR(), [(s * .38, y, .31) for s in (-1, 1) for y in (-.5, 0, .5)])
def turret_base(): cyl(ST(), .95, .3, (0, 0, -.1), r2=.8); ring(HAZ(3), .82, .08, (0, 0, .08)); rivets(BR(), [(cos(i * pi / 5) * .7, sin(i * pi / 5) * .7, .1) for i in range(10)])
def thead(a):   # rotating gun: ang measured from facing the player
    objs0 = len(objs); cyl(OL(), .42, .3, (0, 0, .4), r2=.34, bevel=.06); cyl(BR(), .16, .1, (0, .05, .6)); 
    for s in (-1, 1): barrel(ST(), (s * .14, -.25, .42), .72, .08)
def boat(): slab(WD(), [(0, -1.5), (.5, -.8), (.55, 1.0), (.4, 1.3), (-.4, 1.3), (-.55, 1.0), (-.5, -.8)], .35, (0, 0, -.3)); slab(CR(), [(0, -1.25), (.36, -.7), (.4, .95), (-.4, .95), (-.36, -.7)], .06, (0, 0, .06)); box(RD(), (.5, .5, .4), (0, .5, .3)); cyl(BK(), .13, .5, (0, .5, .7)); cyl(BR(), .3, .16, (0, -.35, .2))
def walker():   # large ground/air guardian: a stomping toll booth
    box(TOLL(1.6), (1.9, 1.5, 1.2), (0, .1, .3), bevel=.14); box(BR(), (2.1, 1.7, .16), (0, .1, .95), bevel=.05); cyl(CU(), .55, .35, (0, .15, 1.15), r2=.4); ball(GL('#ffb03a', 4), .28, (0, .15, 1.36), (1, 1, .7)); slot(0, -.7, .6, 1.0); eye(.2, (-.5, -.74, .28)); eye(.2, (.5, -.74, .28))
    for s in (-1, 1):
        cyl(IR(), .36, .4, (s * 1.15, 0, .3), (0, 90, 0)); box(OL(), (.55, 1.3, .6), (s * 1.6, -.2, .2), bevel=.12); barrel(ST(), (s * 1.6, -.8, .3), .8, .14); barrel(ST(), (s * 1.6, -.8, 0), .8, .14); box(IR(), (.6, 1.0, .35), (s * .7, .2, -.6), bevel=.1); gear(BR(), .36, 12, .12, (s * 1.62, .05, .52)); cyl(CU(), .16, .7, (s * .75, .8, 1.0))
def sack():     # bonus: runaway mail balloon
    ball(mat('#f0c33c', 0, .4, .2), .8, (0, 0, .9), (1, 1, 1.1)); [slab(RD(), [(cos(a) * .3, sin(a) * .3), (cos(a + .35) * .8, sin(a + .35) * .8), (cos(a - .35) * .8, sin(a - .35) * .8)], .03, (0, 0, 1.45)) for a in [i * pi / 3 for i in range(6)]]
    box(WD(), (.8, .7, .5), (0, -.25, -.4)); [box(CR(), (.34, .24, .04), (x, -.25 + y, -.12), (20 * i, 15, 40 * i), .01) for i, (x, y) in enumerate([(-.2, .1), (.15, -.1), (0, .2)])]
def pow_(l, c): cyl(BR(), .5, .2, bevel=.05); cyl(mat(c, .1, .35, .1), .4, .24, bevel=.04)
def item_p(): pow_('P', '#d63430'); letter('P', .62)
def item_b(): pow_('B', '#2c5ad0'); letter('B', .62)
def letter(t, s):
    c = bpy.data.curves.new('x', 'FONT'); c.body = t; c.size = s; c.extrude = .05; c.offset = .03; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.materials.append(mat('#fff6da', 0, .4, 0, .6)); o = bpy.data.objects.new('x', c); o.location = (0, 0, .15); bpy.context.scene.collection.objects.link(o); objs.append(o)
def stamp():    # perforated gold stamp, spins about its upright axis
    pts = []; n = 6; w, h = .42, .52
    for (ax, ay), (bx, by) in (((-w, -h), (w, -h)), ((w, -h), (w, h)), ((w, h), (-w, h)), ((-w, h), (-w, -h))):
        nx, ny = (by - ay), -(bx - ax); L = math.hypot(nx, ny); nx /= L; ny /= L
        for i in range(n * 2): t = i / (n * 2); k = -.05 if i % 2 else 0; pts.append((ax + (bx - ax) * t + nx * k, ay + (by - ay) * t + ny * k))
    G = mat('#ffc93a', .75, .22, .1); slab(G, pts, .09, (0, 0, -.045), bevel=.01)
    for z in (-1, 1): slab(mat('#e2342c', .1, .3, .1), [(-.27, -.36), (.27, -.36), (.27, .36), (-.27, .36)], .02, (0, 0, .045 if z > 0 else -.065), bevel=0); slab(mat('#fff2c0', .1, .3, .1, .4), [(.05, .28), (-.17, -.04), (-.02, -.04), (-.08, -.28), (.17, .05), (.02, .05)], .02, (0, 0, .062 if z > 0 else -.082), bevel=0)
def gem(): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.42, radius2=.2, depth=.3); put(bm, mat('#25c777', .1, .08, 0, 0), (0, 0, .12), smooth=False); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.2, radius2=.42, depth=.3); put(bm, mat('#25c777', .1, .08, 0), (0, 0, -.18), smooth=False)
E_ = dict(ticket=(ticket, 2.8, 2, 1), kite=(kite, 3, 2.4, 1), gyro=(gyro, 2.2, 3, 1), bomber=(bomber, 4.8, 3.6, 1.05), moth=(moth, 4.6, 3.4, 1.05), mine=(mine, 1.6, 1.6, 1), tank=(tank, 2.4, 2.4, 1), tbase=(turret_base, 2.4, 2.4, 1), boat=(boat, 1.8, 3.4, 1.1), walker=(walker, 4.8, 4, 1.15), sack=(sack, 2.4, 3.2, 1), item_p=(item_p, 1.3, 1.3, 1), item_b=(item_b, 1.3, 1.3, 1), gem=(gem, 1.2, 1.2, 1))
if __name__ == '__main__':
    reset(); only = os.environ.get('ONLY', '').split()
    for n, (f, w, h, sc) in E_.items():
        if only and n not in only: continue
        f(); pose((0, 0, 0), sc=sc); shoot(n, w, h, (0, 0, .1)); clear()
    if not only or 'thead' in only:
        for i in range(16): thead(0); pose((0, 0, i * 22.5)); shoot(f'thead_{i}', 2.6, 2.6, (0, 0, .4)); clear()
    if not only or 'stamp' in only:
        for i in range(8): stamp(); pose((TILT, 0, 0)); [setattr(o, 'rotation_euler', (0, rad(i * 22.5), 0)) for o in objs]; shoot(f'stamp_{i}', 1.2, 1.3); clear()
