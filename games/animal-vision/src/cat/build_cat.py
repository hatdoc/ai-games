# Original domestic cat (Felis catus) for Animal Vision, built entirely from this script in Blender (free, GPL tool;
# the output is ours). Run:
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python build_cat.py -- <out.glb> [preview.png]
# Body (v2): skin-modifier tubes for torso, legs, tail plus a shaped head, fused into one seamless surface by a voxel
# remesh, smoothed and decimated. Ears, eyes and nose are separate parts. Coat: mackerel tabby in vertex colours.
# Rig: 26 bones, weights computed here. Animations: Idle, LookAround, Walk, Trot, Stalk, Pounce.
# Units: metres, Blender Z up, cat facing +Y (exports as glTF -Z forward). Domestic cat: ~46 cm body, ~25 cm at the
# shoulder, ~28 cm tail.
import bpy, bmesh, math, sys, random
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/tmp/cat.glb'
PREVIEW = argv[1] if len(argv) > 1 else None
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.render.fps = 30

# ---------------------------------------------------------------- skeleton (bone name: head, tail, parent)
def V(*a): return Vector(a)
B = {}
def bone(n, h, t, p=None): B[n] = (V(*h), V(*t), p)
bone('root', (0, -0.04, 0.0), (0, 0.04, 0.0))
bone('pelvis', (0, -0.21, 0.225), (0, -0.09, 0.228), 'root')
bone('spine', (0, -0.09, 0.228), (0, 0.04, 0.232), 'pelvis')
bone('chest', (0, 0.04, 0.232), (0, 0.15, 0.235), 'spine')
bone('neck', (0, 0.15, 0.235), (0, 0.205, 0.28), 'chest')
bone('head', (0, 0.205, 0.28), (0, 0.285, 0.29), 'neck')
tail_pts = [(-0.21, 0.225), (-0.255, 0.215), (-0.30, 0.198), (-0.345, 0.185), (-0.39, 0.18), (-0.435, 0.186), (-0.475, 0.2)]
for i in range(6):
    bone(f'tail{i+1}', (0, tail_pts[i][0], tail_pts[i][1]), (0, tail_pts[i + 1][0], tail_pts[i + 1][1]), 'pelvis' if i == 0 else f'tail{i}')
for s, side in ((1, 'L'), (-1, 'R')):
    x = 0.042 * s
    bone(f'upperArm.{side}', (x, 0.125, 0.205), (x, 0.115, 0.115), 'chest')
    bone(f'foreArm.{side}', (x, 0.115, 0.115), (x, 0.125, 0.035), f'upperArm.{side}')
    bone(f'hand.{side}', (x, 0.125, 0.035), (x, 0.155, 0.01), f'foreArm.{side}')
    x = 0.048 * s
    bone(f'thigh.{side}', (x, -0.175, 0.205), (x, -0.115, 0.13), 'pelvis')
    bone(f'shin.{side}', (x, -0.115, 0.13), (x, -0.185, 0.065), f'thigh.{side}')
    bone(f'meta.{side}', (x, -0.185, 0.065), (x, -0.172, 0.014), f'shin.{side}')
    bone(f'foot.{side}', (x, -0.172, 0.014), (x, -0.14, 0.008), f'meta.{side}')

arm_data = bpy.data.armatures.new('CatRig')
arm = bpy.data.objects.new('CatRig', arm_data)
scn.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, p) in B.items():
    eb = arm_data.edit_bones.new(n); eb.head = h; eb.tail = t; eb.roll = 0
for n, (h, t, p) in B.items():
    if p: arm_data.edit_bones[n].parent = arm_data.edit_bones[p]; arm_data.edit_bones[n].use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- body: one clean skin tube per part
# (branching skin graphs leave seams, so torso, legs and tail are separate tubes that overlap inside the body)
def tube(name, chain):
    me = bpy.data.meshes.new(name)
    me.from_pydata([c for c, r in chain], [(i, i + 1) for i in range(len(chain) - 1)], []); me.update()
    o = bpy.data.objects.new(name, me); scn.collection.objects.link(o)
    o.modifiers.new('skin', 'SKIN')
    for v, (c, r) in zip(me.skin_vertices[0].data, chain): v.radius = r
    me.skin_vertices[0].data[0].use_root = True
    sub = o.modifiers.new('sub', 'SUBSURF'); sub.levels = 2
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='skin'); bpy.ops.object.modifier_apply(modifier='sub')
    return o
# torso rear to front: rounded rump, slimmer waist, deep ribcage, shoulders, neck into the head
torso = tube('CatBody', [((0, -0.205, 0.222), (0.046, 0.044)), ((0, -0.172, 0.226), (0.062, 0.062)), ((0, -0.115, 0.222), (0.056, 0.058)),
                         ((0, -0.055, 0.218), (0.05, 0.054)), ((0, 0.005, 0.206), (0.056, 0.066)), ((0, 0.065, 0.192), (0.06, 0.078)),
                         ((0, 0.118, 0.198), (0.056, 0.074)), ((0, 0.16, 0.228), (0.044, 0.054)), ((0, 0.198, 0.262), (0.04, 0.044))])
parts = [torso]
parts.append(tube('CatTail', [((0, -0.2, 0.222), (0.026, 0.026))] + [((0, y, z), (r, r)) for (y, z), r in zip(tail_pts[1:], (0.02, 0.018, 0.017, 0.016, 0.015, 0.012))]))
for s in (1, -1):
    parts.append(tube('CatFore', [((0.03 * s, 0.118, 0.2), (0.032, 0.046)), ((0.04 * s, 0.108, 0.148), (0.028, 0.034)), ((0.042 * s, 0.106, 0.104), (0.021, 0.023)),
                                  ((0.042 * s, 0.118, 0.04), (0.0155, 0.016)), ((0.042 * s, 0.136, 0.013), (0.019, 0.013))]))
    parts.append(tube('CatHind', [((0.03 * s, -0.16, 0.212), (0.048, 0.06)), ((0.044 * s, -0.125, 0.162), (0.044, 0.05)), ((0.049 * s, -0.11, 0.124), (0.028, 0.03)),
                                  ((0.05 * s, -0.168, 0.078), (0.017, 0.018)), ((0.05 * s, -0.184, 0.058), (0.015, 0.015)), ((0.05 * s, -0.165, 0.013), (0.019, 0.013))]))
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = torso; bpy.ops.object.join()
body = torso

# ---------------------------------------------------------------- head: deformed sphere
HC = V(0, 0.244, 0.29)
bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=28, radius=1, location=(0, 0, 0))
head = bpy.context.active_object; head.name = 'CatHead'
for v in head.data.vertices:
    d = v.co.normalized()
    p = Vector((d.x * 0.047, d.y * 0.043, d.z * 0.04))
    fwd = max(0.0, d.y)
    # muzzle: forward and below the eye line
    mz = math.exp(-((d - V(0, 0.82, -0.5).normalized()).length / 0.55) ** 2)
    p += V(0, 0.018, -0.006) * mz
    # whisker pads: two rounded bulges either side of the muzzle
    for sx in (1, -1):
        wp = math.exp(-((d - V(0.42 * sx, 0.78, -0.46).normalized()).length / 0.3) ** 2); p += V(0.003 * sx, 0.006, -0.001) * wp
    # cheeks / jowls
    ck = math.exp(-((V(abs(d.x), d.y, d.z) - V(0.75, 0.35, -0.5).normalized()).length / 0.5) ** 2)
    p += V(0.008 * math.copysign(1, d.x), 0, -0.003) * ck
    # flatter forehead, slight brow above the eyes
    if d.z > 0.2: p.z -= 0.006 * d.z * fwd
    # chin
    ch = math.exp(-((d - V(0, 0.55, -0.83)).length / 0.35) ** 2); p += V(0, 0.004, -0.004) * ch
    v.co = p + HC
# ears: thin curved triangles
ears = []
for s in (1, -1):
    bm = bmesh.new()
    base = [V(0.012 * s, 0.252, 0.322), V(0.04 * s, 0.248, 0.31), V(0.026 * s, 0.236, 0.318)]
    tip = V(0.033 * s, 0.243, 0.362)
    vs = [bm.verts.new(c) for c in base] + [bm.verts.new(tip)]
    back = [bm.verts.new(c + V(0, -0.006, 0)) for c in base] + [bm.verts.new(tip + V(0, -0.004, 0))]
    for a, b in ((0, 1), (1, 2), (2, 0)):
        bm.faces.new((vs[a], vs[b], vs[3])); bm.faces.new((back[b], back[a], back[3]))
        bm.faces.new((vs[a], back[a], back[b], vs[b]))
    m = bpy.data.meshes.new('ear'); bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new('CatEar', m); scn.collection.objects.link(o); ears.append(o)
# nose
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=1, location=(0, 0.2925, 0.293))
nose = bpy.context.active_object; nose.scale = (0.0075, 0.005, 0.005)
# eyes (UV sphere, pole pointing out along the eye axis so the iris is a polar cap in UV space)
eyes = []
for s in (1, -1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.0098, location=(0.0185 * s, 0.2755, 0.3005))
    e = bpy.context.active_object; e.name = f'CatEye.{"L" if s > 0 else "R"}'
    e.rotation_euler = (math.radians(-82), 0, math.radians(-18 * s)); eyes.append(e)
bpy.ops.object.select_all(action='DESELECT')
for o in [head, nose] + ears + eyes: o.select_set(True)
bpy.context.view_layer.objects.active = head
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
# fuse torso, legs, tail and head into one surface
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); head.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
rm = body.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.0032; rm.use_smooth_shade = True
sm = body.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.6; sm.iterations = 6
dc = body.modifiers.new('decimate', 'DECIMATE'); dc.ratio = 0.35
for mname in ('remesh', 'smooth', 'decimate'): bpy.ops.object.modifier_apply(modifier=mname)
head = body

# materials (names are read by the game: fur gets shell fur, eye gets the slit-pupil iris)
def mat(name, col):
    m = bpy.data.materials.new(name); m.diffuse_color = (*col, 1); return m
M_FUR, M_EYE, M_NOSE = mat('fur', (0.4, 0.32, 0.22)), mat('eye', (0.6, 0.55, 0.2)), mat('nose', (0.55, 0.3, 0.3))
for o, m in [(body, M_FUR), (nose, M_NOSE)] + [(e, M_FUR) for e in ears] + [(e, M_EYE) for e in eyes]:
    o.data.materials.clear(); o.data.materials.append(m)
bpy.ops.object.select_all(action='DESELECT')
for o in [body, nose] + ears + eyes: o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
cat = body; cat.name = 'Cat'
for p in cat.data.polygons: p.use_smooth = True

# ---------------------------------------------------------------- coat: mackerel tabby in vertex colours (linear)
def noise3(p):
    return (math.sin(p.x * 91.7 + p.y * 37.1) * math.sin(p.y * 73.3 + p.z * 51.9) * math.sin(p.z * 63.1 + p.x * 29.3))
base_c, dark_c, cream_c, pink_c = V(0.26, 0.17, 0.09), V(0.045, 0.032, 0.022), V(0.62, 0.52, 0.38), V(0.55, 0.26, 0.26)
col_attr = cat.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
me = cat.data
mesh_eye = {i for p in me.polygons if me.materials[p.material_index].name == 'eye' for i in p.vertices}
mesh_nose = {i for p in me.polygons if me.materials[p.material_index].name == 'nose' for i in p.vertices}
for v in me.vertices:
    p, n = v.co, v.normal
    c = base_c.copy()
    if v.index in mesh_eye: col_attr.data[v.index].color = (1, 1, 1, 1); continue
    if v.index in mesh_nose: col_attr.data[v.index].color = (*pink_c, 1); continue
    jitter = 0.85 + 0.3 * (noise3(p * 3) * 0.5 + 0.5)
    stripe = 0.0
    if p.y < -0.215:  # tail rings, dark tip
        t = (-0.215 - p.y) / 0.26; stripe = max(0, math.sin(t * 34)) ** 0.6; stripe = max(stripe, max(0, (t - 0.85) * 6))
    elif p.z < 0.15 and abs(p.x) > 0.02:  # leg bars
        stripe = max(0, math.sin(p.z * 150 + 0.6)) ** 1.5 * 0.85
    elif p.y > 0.2:  # head: forehead lines and the 'M'
        fx = abs(p.x)
        if p.z > HC.z + 0.008 and p.y < HC.y + 0.03: stripe = max(0, math.sin(fx * 420 + 0.5)) ** 2 * 0.9
        if abs(p.x) > 0.02 and p.y > HC.y and p.z < HC.z + 0.004: stripe = max(stripe, max(0, math.sin((p.z + fx * 0.5) * 380)) ** 3 * 0.7)
    else:  # torso: vertical mackerel stripes bending with the body, dark dorsal line
        wob = noise3(p * 2) * 0.01
        stripe = max(0, math.sin((p.y + wob + abs(p.z - 0.2) * 0.3) * 120)) ** 1.8 * 0.95
        if abs(p.x) < 0.018 and n.z > 0.6: stripe = max(stripe, 0.85)
    c = c.lerp(dark_c, min(1, stripe))
    belly = max(0, min(1, (-n.z - 0.1) * 1.6))
    if p.y > 0.12 and p.z < 0.21 and abs(p.x) < 0.04: belly = max(belly, 0.7)  # chest bib
    if p.y > HC.y + 0.01 and p.z < HC.z - 0.004: belly = max(belly, 0.85)       # muzzle and chin
    if p.z < 0.02: belly = max(belly, 0.5)                                       # paws
    c = c.lerp(cream_c, belly * (1 - stripe * 0.6))
    # inner ear pink
    if p.z > 0.315 and p.y < 0.25 and n.y > 0.2: c = c.lerp(pink_c, 0.6)
    col_attr.data[v.index].color = (*(c * jitter), 1)
cat.data.color_attributes.active_color = col_attr

# ---------------------------------------------------------------- skin weights: nearest bones with falloff
def seg_dist(p, a, b):
    ab = b - a; t = max(0, min(1, (p - a).dot(ab) / ab.length_squared)); return (a + ab * t - p).length
groups = {n: cat.vertex_groups.new(name=n) for n in B if n != 'root'}
leg_bones = [n for n in B if any(k in n for k in ('Arm', 'hand', 'thigh', 'shin', 'meta', 'foot'))]
CHAIN = [('pelvis', -0.21), ('spine', -0.09), ('chest', 0.04), ('neck', 0.15), ('head', 0.205)]
def chain_weights(y, blend=0.05):
    """smooth weights along the spine-neck-head chain by position along the body (Y)"""
    w = {}
    for i, (n, y0) in enumerate(CHAIN):
        y1 = CHAIN[i + 1][1] if i + 1 < len(CHAIN) else 9
        lo = 1 if i == 0 else smooth(min(1, max(0, (y - y0) / blend + 0.5)))
        hi = 1 if i + 1 == len(CHAIN) else 1 - smooth(min(1, max(0, (y - y1) / blend + 0.5)))
        if lo * hi > 1e-3: w[n] = lo * hi
    t = sum(w.values()); return {n: x / t for n, x in w.items()}
def smooth(x): return x * x * (3 - 2 * x)
for v in me.vertices:
    p = v.co
    if v.index in mesh_eye or v.index in mesh_nose or p.z > 0.31:  # eyes, nose, ears: rigid with the head
        groups['head'].add([v.index], 1.0, 'REPLACE'); continue
    if p.y < -0.205:  # tail: nearest tail segments
        cand = sorted(((1 / (seg_dist(p, B[n][0], B[n][1]) + 1e-4) ** 4, n) for n in B if n.startswith('tail')), reverse=True)[:2]
        s_ = sum(w for w, _ in cand)
        for w, n in cand: groups[n].add([v.index], w / s_, 'REPLACE')
        continue
    side = 'L' if p.x > 0 else 'R'
    # leg influence: strong below the body, fading out by the shoulder/hip
    legw = 0.0 if abs(p.x) < 0.012 else smooth(min(1, max(0, (0.175 - p.z) / 0.06)))
    final = {}
    if legw > 0:
        bones_ = [f'upperArm.{side}', f'foreArm.{side}', f'hand.{side}'] if p.y > 0.0 else [f'thigh.{side}', f'shin.{side}', f'meta.{side}', f'foot.{side}']
        cand = sorted(((1 / (seg_dist(p, B[n][0], B[n][1]) + 1e-4) ** 4, n) for n in bones_), reverse=True)[:2]
        s_ = sum(w for w, _ in cand)
        for w, n in cand: final[n] = final.get(n, 0) + legw * w / s_
    for n, w in chain_weights(p.y).items(): final[n] = final.get(n, 0) + (1 - legw) * w
    for n, w in final.items(): groups[n].add([v.index], w, 'REPLACE')
cat.parent = arm
mod = cat.modifiers.new('rig', 'ARMATURE'); mod.object = arm

# ---------------------------------------------------------------- animations (in place; the game moves the cat)
pb = arm.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
arm.animation_data_create()
def make_action(name, frames, pose):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data.action = act
    for f in range(frames + 1):
        ph = f / frames
        for b in pb: b.rotation_euler = (0, 0, 0); b.location = (0, 0, 0)
        pose(ph)
        for b in pb:
            b.keyframe_insert('rotation_euler', frame=f)
            if b.name == 'root': b.keyframe_insert('location', frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name
    tr.strips.new(name, 0, act)
    arm.animation_data.action = None

R = math.radians
TAU = 2 * math.pi
def smooth(x): return x * x * (3 - 2 * x)
# Bone conventions (checked on renders): for a bone hanging down, +X rotation swings its tail forward (+Y).
def gait(a, duty=0.6):
    """a: 0..1 within this leg's cycle. Returns (swing: -1 back .. +1 forward, lift: 0..1). Stance: foot on the
    ground sliding back for `duty` of the cycle; swing: foot lifts and moves forward."""
    a %= 1.0
    if a < duty: return 1 - 2 * smooth(a / duty), 0.0
    t = (a - duty) / (1 - duty); return -1 + 2 * smooth(t), math.sin(math.pi * t)
def leg_pose(side, kind, swing, lift, amp, crouch=0.0):
    if kind == 'front':
        pb[f'upperArm.{side}'].rotation_euler.x = R(amp * swing - crouch * 26)
        pb[f'foreArm.{side}'].rotation_euler.x = R(-lift * 50 + crouch * 34)   # elbow/carpus flex lifts the paw back and up
        pb[f'hand.{side}'].rotation_euler.x = R(-lift * 45 - crouch * 8)
    else:
        pb[f'thigh.{side}'].rotation_euler.x = R(amp * swing + crouch * 22)
        pb[f'shin.{side}'].rotation_euler.x = R(lift * 22 - crouch * 30)        # swing: shin comes forward under the body
        pb[f'meta.{side}'].rotation_euler.x = R(lift * 26 + crouch * 16)        # hock flex lifts the foot
        pb[f'foot.{side}'].rotation_euler.x = R(-lift * 34)
def gait_cycle(ph, amp, crouch, phases, duty):
    for (side, kind), off in phases.items():
        sw, li = gait(ph + off, duty); leg_pose(side, kind, sw, li, amp, crouch)
# walk = lateral sequence (LH, LF, RH, RF a quarter apart); trot = diagonal pairs together
WALK = {('L', 'hind'): 0.0, ('L', 'front'): 0.75, ('R', 'hind'): 0.5, ('R', 'front'): 0.25}
TROT = {('L', 'hind'): 0.0, ('R', 'front'): 0.0, ('R', 'hind'): 0.5, ('L', 'front'): 0.5}
def tail_wave(a, base_x, amp_z, raise_=0.0):
    for i in range(6):
        t = pb[f'tail{i+1}']; t.rotation_euler.x = R(base_x[i] if isinstance(base_x, list) else base_x)
        t.rotation_euler.z = R(amp_z * (0.4 + i * 0.25) * math.sin(a - i * 0.6))
    pb['tail1'].rotation_euler.x += R(raise_)

def walk(ph):
    a = TAU * ph; gait_cycle(ph, 24, 0, WALK, 0.62)
    pb['root'].location = (0, 0, 0.004 * math.cos(2 * a))
    pb['pelvis'].rotation_euler.z = R(3 * math.sin(a)); pb['chest'].rotation_euler.z = R(-3.5 * math.sin(a))
    pb['neck'].rotation_euler.x = R(-4 + 2 * math.cos(2 * a)); pb['head'].rotation_euler.x = R(4 - 2 * math.cos(2 * a))
    tail_wave(a, [-14, -6, 4, 8, 10, 12], 5)

def trot(ph):
    a = TAU * ph; gait_cycle(ph, 34, 0, TROT, 0.5)
    pb['root'].location = (0, 0, 0.008 * abs(math.sin(a)))
    pb['spine'].rotation_euler.x = R(2 * math.sin(2 * a))
    pb['neck'].rotation_euler.x = R(-6); pb['head'].rotation_euler.x = R(6)
    tail_wave(a * 2, [-18, -8, 2, 6, 6, 6], 4)

def stalk(ph):
    # low, slow, deliberate: belly near the ground, shoulder blades up, head level and forward, eyes fixed on prey
    a = TAU * ph; gait_cycle(ph, 13, 1.0, WALK, 0.75)
    pb['root'].location = (0, 0, -0.07)
    pb['chest'].rotation_euler.x = R(4)
    pb['neck'].rotation_euler.x = R(-30); pb['head'].rotation_euler.x = R(28)
    tail_wave(a, [10, 4, 0, -2, -4, -6], 2.5)

def idle(ph):
    a = TAU * ph
    pb['chest'].rotation_euler.x = R(1.2 * math.sin(a * 3))  # breathing
    pb['neck'].rotation_euler.z = R(10 * math.sin(a)); pb['head'].rotation_euler.x = R(3 * math.sin(a * 2))
    tail_wave(a * 2, [-16, -8, 4, 10, 14, 16], 6)

def look(ph):
    # look around: head sweeps left, pauses, right, pauses; ears are on the head
    a = TAU * ph
    k = math.sin(a) ; k = math.copysign(abs(k) ** 0.5, k)
    pb['chest'].rotation_euler.z = R(5 * k); pb['neck'].rotation_euler.z = R(16 * k); pb['head'].rotation_euler.z = R(20 * k)
    pb['neck'].rotation_euler.x = R(6 * math.sin(a * 2)); pb['chest'].rotation_euler.x = R(1 * math.sin(a * 5))
    tail_wave(a * 3, [-14, -6, 6, 10, 12, 14], 5)

def pounce(ph):
    # crouch and wiggle (0-0.45), spring (0.45-0.65), airborne reach (0.65-0.8), land (0.8-1); root moves forward 0.45 m
    if ph < 0.45:
        k = smooth(min(1, ph / 0.2)); gait_cycle(0, 0, k * 1.1, WALK, 0.6)
        pb['root'].location = (0, 0, -0.08 * k)
        pb['pelvis'].rotation_euler.z = R(5 * math.sin(ph * 60) * k)  # the bottom wiggle
        pb['neck'].rotation_euler.x = R(-28 * k); pb['head'].rotation_euler.x = R(26 * k)
        tail_wave(ph * 40, [8, 2, 0, -2, -6, -10], 4 * k)
    elif ph < 0.8:
        t = (ph - 0.45) / 0.35
        pb['root'].location = (0, 0.45 * smooth(t), -0.08 + 0.2 * math.sin(math.pi * t))
        for side in 'LR':
            leg_pose(side, 'front', 1.2, 0.3, 40); leg_pose(side, 'hind', -1.1, 0.2, 40)
        pb['neck'].rotation_euler.x = R(-10); pb['head'].rotation_euler.x = R(10)
        tail_wave(0, [-10, -6, -4, -2, 0, 2], 0)
    else:
        t = (ph - 0.8) / 0.2
        pb['root'].location = (0, 0.45, -0.04 * (1 - t))
        gait_cycle(0, 0, 0.6 * (1 - t), WALK, 0.6)
        pb['neck'].rotation_euler.x = R(-20 * (1 - t)); pb['head'].rotation_euler.x = R(18 * (1 - t))
        tail_wave(t * 6, [-6, -2, 4, 6, 8, 10], 4)

make_action('Walk', 30, walk)
make_action('Trot', 18, trot)
make_action('Stalk', 54, stalk)
make_action('Idle', 120, idle)
make_action('LookAround', 150, look)
make_action('Pounce', 60, pounce)
arm.animation_data.action = bpy.data.actions['Idle']

# ---------------------------------------------------------------- preview render (workbench) and export
if PREVIEW:
    scn.render.engine = 'BLENDER_WORKBENCH'
    scn.display.shading.color_type = 'VERTEX'; scn.display.shading.light = 'STUDIO'
    scn.render.resolution_x, scn.render.resolution_y = 700, 500
    cam_d = bpy.data.cameras.new('cam'); camo = bpy.data.objects.new('cam', cam_d); scn.collection.objects.link(camo); scn.camera = camo
    cam_d.type = 'ORTHO'; cam_d.ortho_scale = 0.62
    frame = int(argv[2]) if len(argv) > 2 else 0
    action = argv[3] if len(argv) > 3 else 'Idle'
    arm.animation_data.action = bpy.data.actions[action]; scn.frame_set(frame)
    for name, loc in (('side', (1.5, -0.02, 0.2)), ('front', (0.0, 1.5, 0.2)), ('top', (0.0, -0.02, 1.6)), ('q', (0.9, 0.9, 0.55))):
        camo.location = loc; d = V(0, -0.08, 0.18) - camo.location
        camo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        if name == 'top': camo.rotation_euler = (0, 0, 0)
        scn.render.filepath = PREVIEW.replace('.png', f'_{name}.png'); bpy.ops.render.render(write_still=True)

bpy.ops.object.select_all(action='DESELECT'); cat.select_set(True); arm.select_set(True)
kw = dict(filepath=OUT, export_format='GLB', use_selection=True, export_skins=True, export_animations=True,
          export_animation_mode='ACTIONS', export_yup=True, export_apply=False)
for extra in (dict(export_vertex_color='ACTIVE'), dict(export_colors=True), {}):
    try:
        bpy.ops.export_scene.gltf(**kw, **extra); print('EXPORTED', OUT, extra); break
    except TypeError as e:
        print('export retry', e)
