# Modelling kit for Thunder Post's sprites. Everything is built from code, so every pixel in the game is original.
import bpy, bmesh, math, random, os
from math import sin, cos, pi, radians as rad
from mathutils import Vector, Matrix
TILT = 35            # camera leans this far from straight down; backgrounds and sprites share it
PX = 64              # image pixels per Blender unit (2 per game pixel)
OUT = os.environ['TP_RAW']; os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'
    try:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
        for d in p.devices: d.use = True
        s.cycles.device = 'GPU'
    except Exception as e: print('cpu', e)
    s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.use_persistent_data = True
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.55, .68, 1, 1); bg.inputs[1].default_value = .5
    def sun(r, e, c, a):
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.color = c; l.angle = rad(a); o = bpy.data.objects.new('sun', l); o.rotation_euler = [rad(x) for x in r]; s.collection.objects.link(o); return o
    sun((38, -34, 0), 3.5, (1, .93, .8), 3)       # key, from upper left
    sun((-62, 40, 0), 1.5, (.5, .7, 1), 20)       # cool rim from the far right
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.clip_end = 400; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co
    _m.clear(); objs.clear()
objs = []; _m = {}

def mat(col, metal=0., rough=.45, wear=.5, emit=0., stripe=None, scale=6, bump=0.):
    k = (tuple(col) if not isinstance(col, str) else col, metal, rough, wear, emit, stripe, scale, bump)
    if k in _m: return _m[k]
    if isinstance(col, str): col = hexc(col)
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
        _m[k] = m; return m
    def mix(a, c, f, mode='MIX'):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
        fi, ai, bi = n.inputs[0], n.inputs[6], n.inputs[7]
        for sock, v in ((fi, f), (ai, a), (bi, c)):
            if hasattr(v, 'is_output'): L.new(v, sock)
            elif sock is fi: sock.default_value = v
            else: sock.default_value = (*v[:3], 1)
        return n.outputs[2]
    base = col
    if stripe:
        tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = scale; w.bands_direction = stripe[1]
        L.new(tc.outputs['Object'], w.inputs['Vector']); r = N.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = .5
        L.new(w.outputs['Fac'] if 'Fac' in w.outputs else w.outputs[1], r.inputs[0]); base = mix(col, hexc(stripe[0]), r.outputs[0])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.5; nz.inputs['Detail'].default_value = 8
    rmp = N.new('ShaderNodeMapRange'); rmp.inputs[1].default_value = .35; rmp.inputs[2].default_value = .7; L.new(nz.outputs[0], rmp.inputs[0])
    base = mix(base, base, 1.) if hasattr(base, 'is_output') else base
    dark = mix(base, (.25, .2, .2), .55, 'MULTIPLY')
    f = N.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.inputs[1].default_value = wear; L.new(rmp.outputs[0], f.inputs[0])
    c1 = mix(base, dark, f.outputs[0])
    g = N.new('ShaderNodeNewGeometry'); p = N.new('ShaderNodeMapRange'); p.inputs[1].default_value = .53; p.inputs[2].default_value = .62; L.new(g.outputs['Pointiness'], p.inputs[0])
    pf = N.new('ShaderNodeMath'); pf.operation = 'MULTIPLY'; pf.inputs[1].default_value = min(1, wear * 1.2); L.new(p.outputs[0], pf.inputs[0])
    c2 = mix(c1, tuple(min(1, x * 1.5 + .22) for x in col), pf.outputs[0])
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .35; ar = N.new('ShaderNodeMapRange'); ar.inputs[1].default_value = .1; ar.inputs[2].default_value = .85; ar.inputs[3].default_value = .85; ar.inputs[4].default_value = 0
    L.new(ao.outputs['AO'], ar.inputs[0]); c3 = mix(c2, tuple(x * .16 for x in col), ar.outputs[0]); L.new(c3, b.inputs['Base Color'])
    if bump:
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .1; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    _m[k] = m; return m
def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

# palettes shared by every machine
BR = lambda: mat('#d39a3a', .85, .32); CU = lambda: mat('#b5613a', .85, .35); ST = lambda: mat('#8d97a6', .8, .36); IR = lambda: mat('#3b4150', .7, .45)
CR = lambda: mat('#f3e6c8', 0, .45, .35); RD = lambda: mat('#c8322b', .1, .35); BK = lambda: mat('#1d2029', .4, .5); WD = lambda: mat('#7d4a28', 0, .6, .8)
TOLL = lambda s=2.2, d='X': mat('#d63430', .05, .4, .4, 0, ('#f5efe0', d), s); HAZ = lambda s=2.2: mat('#e8b321', .1, .45, .5, 0, ('#23242b', 'DIAGONAL'), s)
def GL(c='#ffb03a', e=5): return mat(c, 0, .3, 0, e)
def GLASS(c='#5fd0e8'): return mat(c, .1, .06, .1)

def put(bm, m, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1), bevel=0., smooth=True):
    me = bpy.data.meshes.new('o'); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); me.materials.append(m)
    o.location = loc; o.rotation_euler = [rad(r) for r in rot]; o.scale = sc; bpy.context.scene.collection.objects.link(o)
    if smooth:
        me.shade_smooth()
        try: me.set_sharp_from_angle(angle=rad(38))
        except Exception: pass
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = rad(35)
    objs.append(o); return o
def box(m, size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.05, taper=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if taper and v.co.y * (1 if taper[0] == 'y' else -1) > 0: v.co.x *= taper[1]; v.co.z *= taper[2]
    return put(bm, m, loc, rot, bevel=min(bevel, min(size) * .3))
def cyl(m, r, h, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, seg=28, bevel=.03):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); return put(bm, m, loc, rot, bevel=min(bevel, h * .3))
def ball(m, r, loc=(0, 0, 0), sc=(1, 1, 1), rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=r); return put(bm, m, loc, rot, sc)
def ring(m, R, r, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1), arc=1., seg=48):
    bm = bmesh.new(); n = int(seg * arc); vs = []
    for i in range(n + (arc < 1)):
        a = i / seg * 2 * pi; vs.append([bm.verts.new(((R + r * cos(b)) * cos(a), (R + r * cos(b)) * sin(a), r * sin(b))) for b in [j / 10 * 2 * pi for j in range(10)]])
    for i in range(len(vs) - (arc < 1)):
        a, b = vs[i], vs[(i + 1) % len(vs)]
        for j in range(10): bm.faces.new((a[j], b[j], b[(j + 1) % 10], a[(j + 1) % 10]))
    return put(bm, m, loc, rot, sc)
def slab(m, pts, z=.08, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.03):      # flat plate from an outline in XY
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts]); f.normal_update()
    if f.normal.z < 0: f.normal_flip()
    g = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, z), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return put(bm, m, loc, rot, bevel=min(bevel, z * .35))
def tube(m, pts, r=.08):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('t', c); c.materials.append(m); bpy.context.scene.collection.objects.link(o); objs.append(o); return o
def gear(m, r, n=12, h=.16, loc=(0, 0, 0), rot=(0, 0, 0), hole=.35):
    pts = []
    for i in range(n):
        for d, rr in ((-.32, .84), (-.2, 1), (.2, 1), (.32, .84)): a = (i + d) / n * 2 * pi; pts.append((rr * r * cos(a), rr * r * sin(a)))
    o = slab(m, pts, h, loc, rot, .03); cyl(IR(), r * hole, h * 1.3, (loc[0], loc[1], loc[2] + h / 2), rot); return o
def rivets(m, pts, r=.045):
    for p in pts: ball(m, r, p, (1, 1, .6))
def barrel(m, loc, L=.9, r=.11, ang=0, tip=True, pitch=0):  # gun pointing toward -Y when ang = 0
    a = rad(ang); d = Vector((sin(a), -cos(a), 0)); c = Vector(loc) + d * L / 2; cyl(m, r, L, c, (90 + pitch, 0, ang)); e = Vector(loc) + d * L
    if tip: cyl(BR(), r * 1.45, L * .2, e - d * L * .08, (90, 0, ang)); cyl(BK(), r * .75, .04, e + d * .03, (90, 0, ang))
def eye(r, loc, c='#ffd23a', e=5, rot=(-30, 0, 0)):   # lamp with a brass bezel, facing the player
    n = Matrix.Rotation(rad(rot[2]), 3, 'Z') @ Matrix.Rotation(rad(90 + rot[0] + 90), 3, 'X') @ Vector((0, 0, 1))
    ring(BR(), r * 1.12, r * .2, loc, (90 + rot[0], 0, rot[2])); ball(GL(c, e), r * .98, loc, (1, 1, .55), (90 + rot[0], 0, rot[2]))
def clear():
    for o in objs:
        d = o.data; bpy.data.objects.remove(o)
        if d and d.users == 0: (bpy.data.meshes if isinstance(d, bpy.types.Mesh) else bpy.data.curves).remove(d)
    objs.clear()
_root = None
def pose(rot=(0, 0, 0), loc=(0, 0, 0), sc=1):
    M = Matrix.Translation(loc) @ Matrix.Rotation(rad(rot[2]), 4, 'Z') @ Matrix.Rotation(rad(rot[1]), 4, 'Y') @ Matrix.Rotation(rad(rot[0]), 4, 'X') @ Matrix.Scale(sc, 4)
    global _root
    if _root is None or _root.name not in bpy.data.objects: _root = bpy.data.objects.new('root', None); bpy.context.scene.collection.objects.link(_root)
    for o in objs:
        if o.parent is None: o.parent = _root
    _root.matrix_world = M
def shoot(name, w, h, c=(0, 0, 0), px=PX, tilt=TILT, samples=None):
    s = bpy.context.scene; t = rad(tilt); d = Vector((0, sin(t), -cos(t))); s.camera.location = Vector(c) - d * 90; s.camera.rotation_euler = (t, 0, 0)
    s.camera.data.ortho_scale = max(w, h); s.render.resolution_x = int(w * px); s.render.resolution_y = int(h * px); s.render.resolution_percentage = 100
    if samples: s.cycles.samples = samples
    s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
