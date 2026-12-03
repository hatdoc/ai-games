# Adds a skeleton, skin weights and Walk / Idle animations to a static quadruped model (Animal Vision).
# Used on the CC BY "Horse basemesh" (Sid Ahearne) and "Italian White Wolf" (SDPM Esare); CC BY 4.0 allows
# adaptation with credit, and the asset register marks both as "rigged and animated for this game".
# Run: Blender -b --factory-startup --python rig_quadruped.py -- <in.glb> <out.glb> <horse|wolf> [preview.png frame action]
# Landmarks (hooves/paws, head end, tail tip) are found from the mesh itself. Models face -Y with Z up.
import bpy, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT, KIND = argv[0], argv[1], argv[2]
PREVIEW = argv[3] if len(argv) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene; scn.render.fps = 30
bpy.ops.import_scene.gltf(filepath=SRC)
mesh = [o for o in scn.objects if o.type == 'MESH'][0]
# bake transforms into the mesh, unparent
bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); bpy.context.view_layer.objects.active = mesh
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(scn.objects):
    if o != mesh: bpy.data.objects.remove(o)
V = Vector
P = [v.co.copy() for v in mesh.data.vertices]
mn = V((min(p.x for p in P), min(p.y for p in P), min(p.z for p in P))); mx = V((max(p.x for p in P), max(p.y for p in P), max(p.z for p in P)))
H, L = mx.z - mn.z, mx.y - mn.y
# feet: lowest vertices, split by side (x) and front/back (y)
low = [p for p in P if p.z < mn.z + 0.05 * H]
ymid = sum(p.y for p in low) / len(low)
def centre(pts): return V((sum(p.x for p in pts) / len(pts), sum(p.y for p in pts) / len(pts), mn.z)) if pts else None
feet = {}
for side, sx in (('L', 1), ('R', -1)):
    for end, cond in (('front', lambda p: p.y < ymid), ('hind', lambda p: p.y >= ymid)):
        feet[(side, end)] = centre([p for p in low if cond(p) and p.x * sx > 0])
front_y = (feet[('L', 'front')].y + feet[('R', 'front')].y) / 2
hind_y = (feet[('L', 'hind')].y + feet[('R', 'hind')].y) / 2
# body top line: highest point over each leg pair
def top_at(y, r): return max(p.z for p in P if abs(p.y - y) < r and abs(p.x) < 0.15 * (mx.x - mn.x))
withers, croup = top_at(front_y, 0.04 * L), top_at(hind_y, 0.04 * L)
body_bot = min(withers, croup) * (0.58 if KIND == 'horse' else 0.55)   # elbow / stifle height
spine_z_f, spine_z_h = withers - 0.12 * H, croup - 0.12 * H
nose = min(P, key=lambda p: p.y)                                      # head end (-Y)
tail_tip = max(P, key=lambda p: p.y)
head_base = V((0, front_y - 0.12 * L, withers + (0.18 if KIND == 'horse' else 0.06) * H))
print('LANDMARKS', {k: tuple(round(c, 2) for c in v) for k, v in feet.items()}, 'withers', round(withers, 2), 'croup', round(croup, 2), 'nose', tuple(round(c, 2) for c in nose), 'tail', tuple(round(c, 2) for c in tail_tip))

B = {}
def bone(n, h, t, p=None): B[n] = (V(h), V(t), p)
bone('root', (0, (front_y + hind_y) / 2, mn.z), (0, (front_y + hind_y) / 2 - 0.1 * L, mn.z))
bone('hips', (0, hind_y + 0.04 * L, spine_z_h), (0, (front_y + hind_y) / 2, (spine_z_f + spine_z_h) / 2), 'root')
bone('chest', B['hips'][1], (0, front_y, spine_z_f), 'hips')
bone('neck', (0, front_y, spine_z_f), head_base, 'chest')
bone('head', head_base, (0, nose.y, nose.z), 'neck')
tail_base = V((0, max(hind_y + 0.08 * L, tail_tip.y - 0.35 * L), croup - 0.05 * H))
segs = 4
for i in range(segs):
    a = tail_base.lerp(tail_tip, i / segs); b = tail_base.lerp(tail_tip, (i + 1) / segs)
    bone(f'tail{i+1}', a, b, 'hips' if i == 0 else f'tail{i}')
for (side, end), f in feet.items():
    top = V((f.x * 0.8, f.y, body_bot + (0.1 * H)))
    knee = V((f.x, f.y + (0.0 if end == 'front' else 0.04 * L), body_bot * 0.5))
    hoof = V((f.x, f.y, mn.z + 0.03 * H))
    pre = 'fore' if end == 'front' else 'hind'
    bone(f'{pre}Upper.{side}', top, knee, 'chest' if end == 'front' else 'hips')
    bone(f'{pre}Lower.{side}', knee, hoof, f'{pre}Upper.{side}')

arm_d = bpy.data.armatures.new('Rig'); arm = bpy.data.objects.new('Rig', arm_d); scn.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, p) in B.items():
    e = arm_d.edit_bones.new(n); e.head, e.tail, e.roll = h, t, 0
for n, (h, t, p) in B.items():
    if p: arm_d.edit_bones[n].parent = arm_d.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')

# weights: legs below the body, spine chain blended along Y, tail behind the rump, head/neck in front
def seg_dist(p, a, b):
    ab = b - a; t = max(0, min(1, (p - a).dot(ab) / ab.length_squared)); return (a + ab * t - p).length
def sm(x): x = max(0, min(1, x)); return x * x * (3 - 2 * x)
G = {n: mesh.vertex_groups.new(name=n) for n in B if n != 'root'}
for v in mesh.data.vertices:
    p = v.co; w = {}
    leg_w = sm((body_bot + 0.12 * H - p.z) / (0.12 * H))
    if leg_w > 0:
        side = 'L' if p.x > 0 else 'R'; end = 'fore' if p.y < ymid else 'hind'
        c = sorted(((1 / (seg_dist(p, B[n][0], B[n][1]) + 1e-4) ** 4, n) for n in (f'{end}Upper.{side}', f'{end}Lower.{side}')), reverse=True)
        s = sum(x for x, _ in c)
        for x, n in c: w[n] = w.get(n, 0) + leg_w * x / s
    rest = 1 - leg_w
    if rest > 0:
        if p.y > tail_base.y - 0.02 * L and p.z > body_bot:
            c = sorted(((1 / (seg_dist(p, B[n][0], B[n][1]) + 1e-4) ** 4, n) for n in B if n.startswith('tail')), reverse=True)[:2]
            s = sum(x for x, _ in c)
            for x, n in c: w[n] = w.get(n, 0) + rest * x / s
        else:
            # front of the shoulder: neck/head by distance; body: hips/chest blended along Y
            if p.y < front_y - 0.04 * L:
                c = sorted(((1 / (seg_dist(p, B[n][0], B[n][1]) + 1e-4) ** 4, n) for n in ('chest', 'neck', 'head')), reverse=True)[:2]
                s = sum(x for x, _ in c)
                for x, n in c: w[n] = w.get(n, 0) + rest * x / s
            else:
                k = sm((p.y - front_y) / (hind_y - front_y)); w['chest'] = w.get('chest', 0) + rest * (1 - k); w['hips'] = w.get('hips', 0) + rest * k
    for n, x in w.items():
        if x > 1e-3: G[n].add([v.index], x, 'REPLACE')
mesh.parent = arm; md = mesh.modifiers.new('rig', 'ARMATURE'); md.object = arm

# animations: in place (the game moves the animal). Forward is -Y, so a forward leg swing is a negative X rotation.
pb = arm.pose.bones
for b in pb: b.rotation_mode = 'XYZ'
arm.animation_data_create()
R = math.radians; TAU = 2 * math.pi
def gait(a, duty):
    a %= 1
    if a < duty: return 1 - 2 * sm(a / duty), 0.0
    t = (a - duty) / (1 - duty); return -1 + 2 * sm(t), math.sin(math.pi * t)
def make(name, frames, fn):
    act = bpy.data.actions.new(name); act.use_fake_user = True; arm.animation_data.action = act
    for f in range(frames + 1):
        for b in pb: b.rotation_euler = (0, 0, 0); b.location = (0, 0, 0)
        fn(f / frames)
        for b in pb:
            b.keyframe_insert('rotation_euler', frame=f)
            if b.name == 'root': b.keyframe_insert('location', frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); arm.animation_data.action = None
amp = 22 if KIND == 'horse' else 26
def walk(ph):
    a = TAU * ph
    for (side, end), off in {('L', 'hind'): 0, ('L', 'front'): 0.25, ('R', 'hind'): 0.5, ('R', 'front'): 0.75}.items():
        sw, li = gait(ph + off, 0.62); pre = 'fore' if end == 'front' else 'hind'
        pb[f'{pre}Upper.{side}'].rotation_euler.x = R(-amp * sw)
        pb[f'{pre}Lower.{side}'].rotation_euler.x = R(li * (40 if end == 'front' else -35))   # knee folds back, hock forward
    pb['root'].location = (0, 0, 0.012 * H * math.cos(2 * a))
    pb['neck'].rotation_euler.x = R(4 * math.cos(2 * a)); pb['head'].rotation_euler.x = R(-3 * math.cos(2 * a))
    pb['hips'].rotation_euler.z = R(2 * math.sin(a))
    for i in range(segs): pb[f'tail{i+1}'].rotation_euler.z = R(4 * math.sin(a - i * 0.7))
def idle(ph):
    a = TAU * ph
    pb['chest'].rotation_euler.x = R(0.8 * math.sin(a * 4))                        # breathing
    pb['neck'].rotation_euler.z = R(9 * math.sin(a)); pb['neck'].rotation_euler.x = R(3 * math.sin(a * 2))
    pb['head'].rotation_euler.z = R(5 * math.sin(a + 0.6))
    for i in range(segs): pb[f'tail{i+1}'].rotation_euler.z = R((4 + i * 4) * math.sin(a * 3 - i * 0.6) ** 3)  # swish
def graze(ph):  # horse: head down to the grass and back
    k = sm(min(1, ph / 0.25)) * sm(min(1, (1 - ph) / 0.25))
    pb['neck'].rotation_euler.x = R(55 * k); pb['head'].rotation_euler.x = R(-20 * k)
    for i in range(segs): pb[f'tail{i+1}'].rotation_euler.z = R((3 + i * 3) * math.sin(ph * TAU * 3 - i * 0.6))
make('Walk', 36 if KIND == 'horse' else 28, walk)
make('Idle', 150, idle)
if KIND == 'horse': make('Graze', 180, graze)

if PREVIEW:
    frame, action = int(argv[4]), argv[5]
    arm.animation_data.action = bpy.data.actions[action]; scn.frame_set(frame)
    scn.render.engine = 'BLENDER_WORKBENCH'; scn.display.shading.color_type = 'TEXTURE'; scn.display.shading.light = 'STUDIO'
    scn.render.resolution_x, scn.render.resolution_y = 700, 500
    cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); scn.collection.objects.link(co); scn.camera = co
    cd.type = 'ORTHO'; cd.ortho_scale = max(L, H) * 1.15; ctr = (mn + mx) / 2
    for nm, off in (('side', V((L * 2, 0, 0))), ('q', V((L * 1.4, -L * 1.2, H * 0.6)))):
        co.location = ctr + off; co.rotation_euler = (ctr - co.location).to_track_quat('-Z', 'Y').to_euler()
        scn.render.filepath = PREVIEW.replace('.png', f'_{nm}.png'); bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_skins=True, export_animations=True,
                          export_animation_mode='ACTIONS', export_yup=True)
print('EXPORTED', OUT)
