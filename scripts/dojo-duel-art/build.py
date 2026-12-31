# Builds Dojo Duel's fighters: MakeHuman body (CC0) + clothes cut from the body itself and draped with a cloth simulation.
# blender -b --python-exit-code 1 --python build.py -- <kit dir> <out dir> [fighter ...] [--shot]
# kit dir: assets/ (makehuman_system_assets) and packs/<pack>/ (skins01, skins02, ...). See README.md beside this file.
import bpy, bmesh, sys, math, os, random
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import CAST

argv = sys.argv[sys.argv.index('--') + 1:]
KIT, OUT = argv[0], argv[1]
SHOT = '--shot' in argv
WHO = [a for a in argv[2:] if not a.startswith('--')] or list(CAST)
SYS = KIT + '/assets/'
C = bpy.context

def wipe():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures, bpy.data.images, bpy.data.cameras, bpy.data.lights):
        for x in list(coll): coll.remove(x)
    C.scene.frame_set(1)

def mat(name, col=(.8, .8, .8), rough=.8, img=None, alpha=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    n.inputs['Base Color'].default_value = (*col, 1); n.inputs['Roughness'].default_value = rough
    if img:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        m.node_tree.links.new(t.outputs['Color'], n.inputs['Base Color'])
        if alpha: m.node_tree.links.new(t.outputs['Alpha'], n.inputs['Alpha'])
    m.use_backface_culling = False
    return m

def lin(h): # '#rrggbb' -> linear
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))

def bake(o): # apply every modifier except the armature, and all shape keys
    for m in list(o.modifiers):
        if m.type == 'ARMATURE': o.modifiers.remove(m)
    dg = C.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data; o.modifiers.clear()
    if old.shape_keys: o.shape_key_clear()
    o.data = me

def small(img, size):
    if max(img.size) > size: img.scale(*[max(1, round(s * size / max(img.size))) for s in img.size])
    return img

def loadimg(path, size): return small(bpy.data.images.load(path), size)

def mhtex(mhmat): # diffuse texture named in a .mhmat
    for l in open(mhmat, errors='ignore'):
        if l.lower().startswith('diffusetexture'): return os.path.join(os.path.dirname(mhmat), l.split(None, 1)[1].strip())

class Human:
    def __init__(s, spec):
        s.spec = spec
        m = T.get_default_macro_info_dict(); m.update(spec['macro'])
        s.body = H.create_human(macro_detail_dict=m)
        for t, w in spec.get('targets', {}).items():
            for side in (('l-', 'r-') if t.startswith('*') else ('',)):
                name = side + t.lstrip('*'); p = T.target_full_path(name)
                if not p: print('MISSING TARGET', name); continue
                T.load_target(s.body, p, weight=w)
        low = min((s.body.matrix_world @ v.co).z for v in s.body.evaluated_get(C.evaluated_depsgraph_get()).data.vertices)
        s.body.location.z -= low; C.view_layer.update()
        bpy.ops.object.select_all(action='DESELECT'); s.body.select_set(True); C.view_layer.objects.active = s.body
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        s.rig = H.add_builtin_rig(s.body, 'game_engine')
        s.b = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in s.rig.data.bones}
        s.face = {k: s.joint(j) for k, j in (('eye', 'joint-l-eye'), ('mouth', 'joint-mouth'))}
        s.parts = []; s.extra = [] # meshes; extra swinging bones
        for kind, path in (('Eyes', 'eyes/low-poly/low-poly'), ('Eyebrows', 'eyebrows/' + spec['brows']), ('Eyelashes', 'eyelashes/eyelashes01/eyelashes01'), ('Hair', spec.get('hair') and 'hair/' + spec['hair'])):
            if path: s.asset(kind, path)
        s.hidden = [s.asset('Clothes', '../packs/' + a[0], a[1], a[2] if len(a) > 2 else 'leather') for a in spec.get('assets', [])] # functions below add the clothes that hide skin
        bake(s.body)
        # drop helper geometry
        bm = bmesh.new(); bm.from_mesh(s.body.data); g = s.body.vertex_groups['body'].index; dl = bm.verts.layers.deform.verify()
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if g not in v[dl]], context='VERTS'); bm.to_mesh(s.body.data); bm.free()
        s.names = [vg.name for vg in s.body.vertex_groups]
        skin = SYS + 'skins/%s/%s.mhmat' % (spec['skin'], spec['skin']) if '/' not in spec['skin'] else KIT + '/packs/%s/skins/%s/%s.mhmat' % (*spec['skin'].split('/'), spec['skin'].split('/')[1])
        s.body.data.materials.clear(); s.body.data.materials.append(mat('skin', rough=.5, img=loadimg(mhtex(skin), 2048)))
        for p in s.body.data.polygons: p.material_index = 0
        s.tree = s.bvh(s.body)

    def joint(s, group):
        i = s.body.vertex_groups[group].index; me = s.body.evaluated_get(C.evaluated_depsgraph_get()).data if False else s.body.data
        keys = s.body.data.shape_keys.key_blocks if s.body.data.shape_keys else None; ids = [v.index for v in me.vertices if any(g.group == i for g in v.groups)]
        co = lambda j: keys[0].data[j].co + sum(((k.data[j].co - keys[0].data[j].co) * k.value for k in keys[1:]), V()) if keys else me.vertices[j].co
        return sum((co(j) for j in ids), V()) / len(ids)
    def bvh(s, *objs):
        vs, fs = [], []
        for o in objs:
            k = len(vs); vs += [v.co.copy() for v in o.data.vertices]; fs += [[k + i for i in p.vertices] for p in o.data.polygons]
        return BVHTree.FromPolygons(vs, fs)

    def asset(s, kind, path, col=None, role=None):
        f = SYS + path; base = os.path.basename(path)
        o = H.add_mhclo_asset(f + '.mhclo', s.body, asset_type=kind, subdiv_levels=0); bake(o)
        mm = f + '.mhmat'; tex = mhtex(mm) if os.path.exists(mm) else None
        if kind == 'Eyes': tex = SYS + 'eyes/materials/%s_eye.png' % s.spec.get('eyes', 'brown'); assert os.path.exists(tex), os.listdir(SYS + 'eyes/materials')
        role = role or {'Eyes': 'eyes', 'Eyebrows': 'brows', 'Eyelashes': 'lashes', 'Hair': 'hair'}.get(kind, 'cloth')
        o.data.materials.clear()
        o.data.materials.append(mat(role + ('_' + base if kind == 'Clothes' else ''), lin(col) if col else (.8, .8, .8), .6, loadimg(tex, {'Eyes': 256, 'Hair': 1024, 'Clothes': 1024}.get(kind, 256)) if tex and not col else None, kind != 'Eyes'))
        for p in o.data.polygons: p.material_index = 0
        if kind == 'Hair':
            H0 = s.b['head'][0]; k = s.spec.get('hairscale', 1); mid = H0 + V((0, .02, .1))
            if k != 1:
                for v in o.data.vertices: v.co = mid + (v.co - mid) * k
            if base in ('ponytail01', 'braid01'): # long hair swings on its own bones
                zr = H0.z + (.08 if base == 'ponytail01' else .0); sel = [v for v in o.data.vertices if v.co.z < zr and v.co.y > H0.y + .04]; z0 = min(v.co.z for v in sel); n = 4; pts = []
                for i in range(n + 1):
                    z = zr + (z0 - zr) * i / n; near = [v.co for v in sel if abs(v.co.z - z) < (zr - z0) / n * .6] or [pts[-1]]; c = sum(near, V()) / len(near); pts.append(V((c.x, c.y, z)))
                names = ['hair_%d' % (i + 1) for i in range(n)]; s.extra.append(('head', names, pts))
                for q in names: o.vertex_groups.new(name=q)
                for v in sel:
                    u = min(n - .001, (zr - v.co.z) / (zr - z0) * n); a = int(u); f = u - a
                    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
                    w = {names[a]: 1 - max(0, f - .5), **({names[a + 1]: f - .5} if f > .5 and a < n - 1 else {})} if a or f > .4 else {'head': 1 - f * 2.5, names[0]: f * 2.5}
                    for q, x in w.items(): o.vertex_groups[q].add([v.index], x, 'REPLACE')
        tint = s.spec.get('haircol') if kind == 'Hair' else s.spec.get('browcol', s.spec.get('haircol')) if kind == 'Eyebrows' else None
        if tint: # recolour the picture itself: its light and dark strands, our colour
            import numpy as np
            im = o.data.materials[0].node_tree.nodes; im = next(n.image for n in im if n.type == 'TEX_IMAGE'); a = np.empty(len(im.pixels), 'f'); im.pixels.foreach_get(a); a = a.reshape(-1, 4)
            l = a[:, :3].mean(1); on = a[:, 3] > .3; l = l / max(1e-3, l[on].mean()); t = np.array([int(tint[i:i + 2], 16) / 255 for i in (1, 3, 5)])
            a[:, :3] = np.clip(t * np.clip(l, .6, 1.5)[:, None], 0, 1); im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
        s.parts.append(o); return o

    def wolf(s): # a scanned wolf's head and tail (CC BY 4.0, see README) on a fighter's body
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../games/animal-vision/assets/animals/wolf.glb'))
        new = [o for o in bpy.data.objects if o not in before]; w = next(o for o in new if o.type == 'MESH' and 'Icos' not in o.name); arm = next(o for o in new if o.type == 'ARMATURE')
        bn = {b.name: arm.matrix_world @ b.head_local for b in arm.data.bones}; me = w.data; me.transform(w.matrix_world); gn = {g.index: g.name for g in w.vertex_groups}
        img = next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE'); wt = [{gn[g.group]: g.weight for g in v.groups} for v in me.vertices]; print('WOLF', {k: tuple(round(x, 2) for x in v) for k, v in bn.items()})
        def take(name, keep, place, weights, role):
            ids = [v.index for v in me.vertices if keep(wt[v.index], v.co)]; m = {j: i for i, j in enumerate(ids)}; uvl = me.uv_layers.active.data
            polys = [p for p in me.polygons if all(v in m for v in p.vertices)]; fs = [tuple(m[v] for v in p.vertices) for p in polys]; vs = [place(me.vertices[j].co.copy()) for j in ids]
            nm = bpy.data.meshes.new(name); nm.from_pydata(vs, [], fs); o = bpy.data.objects.new(name, nm); C.scene.collection.objects.link(o); u = nm.uv_layers.new(name='UVMap').data
            for p, q in zip(polys, nm.polygons):
                q.use_smooth = True
                for a, b in zip(p.loop_indices, q.loop_indices): u[b].uv = uvl[a].uv
            nm.materials.append(mat(role, rough=.75, img=img))
            for g in s.names: o.vertex_groups.new(name=g)
            for i, v in enumerate(vs):
                for b, k in weights(v).items():
                    if b not in o.vertex_groups: o.vertex_groups.new(name=b)
                    o.vertex_groups[b].add([i], k, 'REPLACE')
            s.parts.append(o); return o
        hd, nk, k = bn['head'], bn['neck'], s.spec.get('wolfscale', .76); H0 = s.b['head'][0]; N0 = s.b['neck_01'][0]
        ax = (hd - nk).normalized(); want = (V((0, -.35, 1))).normalized(); bend = ax.rotation_difference(want).to_matrix()
        def head(co): # the neck turns upright, the face keeps looking forward
            t = max(0, min(1, (co - nk).dot(ax) / (hd - nk).length)); t = t * t * (3 - 2 * t); q = co - hd; up = Matrix.Rotation(math.radians(-22 * t), 3, 'X')
            r = bend.to_quaternion().slerp(Matrix.Identity(3).to_quaternion(), t); return H0 + V((0, -.02, .03)) + up @ (r @ q) * k
        take('wolfhead', lambda g, c: g.get('head', 0) + g.get('neck', 0) > .5, head, lambda v: {'head': 1} if v.z > H0.z else {'neck_01': 1} if v.z > N0.z else {'spine_03': 1}, 'fur_head')
        # a bushy tail on five bones
        P = V((0, s.b['pelvis'][0].y + .07, s.b['pelvis'][1].z - .03)); names = ['tail_%d' % (i + 1) for i in range(5)]; vs, fs, ws, N, M = [], [], [], 20, 14; mid = []
        for i in range(N + 1):
            u = i / N; mid.append(P + V((0, .34 * math.sin(u * 1.7), -.5 * u ** 1.25 + .1 * math.sin(u * 3.1)))); rad = (.026 + .062 * math.sin(min(1, u * 1.25) * 2.3) ** 1.2) * (1 - u ** 7)
            for j in range(M): a = j / M * 2 * math.pi; vs.append(mid[-1] + V((math.cos(a) * rad, math.sin(a) * rad * .75, math.sin(a) * rad * .6)))
            f = u * 4.999; a = int(f); f -= a; ws += [{names[a]: 1} if f < .5 or a == 4 else {names[a]: 1.5 - f, names[a + 1]: f - .5}] * M
        for i in range(N):
            for j in range(M): q = i * M; fs.append((q + j, q + (j + 1) % M, q + M + (j + 1) % M, q + M + j))
        s.extra.append(('pelvis', names, [mid[i * 4] for i in range(6)])); s.raw('tail', vs, fs, '#94897a', .8, 'fur', ws)
        for o in new: bpy.data.objects.remove(o)
        # the human head goes; the body becomes fur (coloured in the game)
        bm = bmesh.new(); bm.from_mesh(s.body.data); dl = bm.verts.layers.deform.active; hi = [i for i, n in enumerate(s.names) if n in ('head', 'neck_01')]
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if sum(v[dl].get(i, 0) for i in hi) > .85], context='VERTS'); bm.to_mesh(s.body.data); bm.free()
        for o in [p for p in s.parts if p.data.materials[0].name.split('.')[0] in ('eyes', 'brows', 'lashes')]: s.parts.remove(o); bpy.data.objects.remove(o)
        s.body.data.materials.clear(); s.body.data.materials.append(mat('fur_body', lin('#7d7263'), .8))

    # ---- cutting clothes out of the body ----
    def limb(s, co, a, b): # position along a bone: 0 at its head, 1 at its tail
        A, B = s.b[a][0], s.b[b][0]; return (co - A).dot(B - A) / (B - A).length_squared

    def cut(s, src, field, keep=True): # keep the part of src where field > 0, with a clean edge at field == 0
        bm = bmesh.new(); bm.from_mesh(src.data); dl = bm.verts.layers.deform.active
        val = {v: field(v.co, {s.names[i]: w for i, w in v[dl].items()}) for v in bm.verts}
        for e in list(bm.edges):
            a, b = e.verts; fa, fb = val[a], val[b]
            if fa * fb < 0 and min(abs(fa), abs(fb)) < .2:
                k = fa / (fa - fb)
                if k < .08: val[a] = 0; continue
                if k > .92: val[b] = 0; continue
                _, v = bmesh.utils.edge_split(e, a, k); val[v] = 0
        for f in list(bm.faces):
            z = [v for v in f.verts if val[v] == 0]
            if len(z) == 2 and not any(z[1] in e.verts for e in z[0].link_edges if e in f.edges) and any(val[v] > 0 for v in f.verts) and any(val[v] < 0 for v in f.verts):
                bmesh.utils.face_split(f, z[0], z[1])
        bad = [f for f in bm.faces if sum(val[v] for v in f.verts) <= 0]
        bmesh.ops.delete(bm, geom=bad, context='FACES')
        me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free()
        return me

    def garment(s, name, field, off=.006, smooth=6, sub=1, sim=0, pin=None, col='#ffffff', rough=.85, role='cloth', rim=.004, hide=True, shape=None, tris=None, over=(), fair=False): # fair: hangs smoothly across the body instead of following it
        me = s.cut(s.body, field); o = bpy.data.objects.new(name, me); C.scene.collection.objects.link(o)
        for g in s.names: o.vertex_groups.new(name=g)
        o.data.materials.clear(); o.data.materials.append(mat(role + '_' + name, lin(col), rough))
        for p in me.polygons: p.use_smooth = True; p.material_index = 0
        C.view_layer.objects.active = o
        def edit(fn):
            bm = bmesh.new(); bm.from_mesh(o.data); fn(bm); bm.to_mesh(o.data); bm.free()
        def relax(bm, n):
            inner = [v for v in bm.verts if not v.is_boundary]
            for i in range(n * (4 if fair else 1)): bmesh.ops.smooth_vert(bm, verts=inner, factor=-.52 if fair and i % 2 else .5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        def hem(bm): # even out the cut edges
            edge = [(v, [e.other_vert(v) for e in v.link_edges if e.is_boundary]) for v in bm.verts if v.is_boundary]
            for _ in range(10):
                for v, q in [(v, v.co.lerp((n[0].co + n[1].co) / 2, .5)) for v, n in edge if len(n) == 2]: v.co = q
        edit(lambda bm: relax(bm, smooth))
        if sub: edit(lambda bm: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=sub, use_grid_fill=True, smooth=.6))
        def push(bm):
            bm.normal_update(); mv = []
            for v in bm.verts:
                d = off(v.co) if callable(off) else off; q = v.co + v.normal * d
                loc, nor, _, dist = s.tree.find_nearest(q) # never inside the skin
                if not fair and loc is not None and (q - loc).dot(nor) < .7 * min(d, .006): q = loc + nor * min(d, .006)
                mv.append(q)
            for v, q in zip(bm.verts, mv): v.co = q
            if shape:
                for v in bm.verts: v.co = shape(v.co)
        edit(push)
        if sim: s.drape(o, sim, pin, over)
        edit(hem)
        if tris and len(o.data.polygons) * 2 > tris:
            m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / (len(o.data.polygons) * 2)
        if rim: m = o.modifiers.new('r', 'SOLIDIFY'); m.thickness = rim; m.offset = -1; m.use_rim_only = True
        bake(o)
        for p in o.data.polygons: p.use_smooth = True
        if hide: s.hidden.append(o)
        s.parts.append(o); return o

    def drape(s, o, frames, pin, over): # let the cloth hang and crease on the body
        col = []
        for b in (s.body, *over):
            m = b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .004; b.collision.cloth_friction = 12; col.append((b, m))
        g = o.vertex_groups.new(name='pin')
        for v in o.data.vertices:
            w = pin(v.co) if pin else 0
            if w > 0: g.add([v.index], min(1, w), 'REPLACE')
        m = o.modifiers.new('cloth', 'CLOTH'); st = m.settings; st.quality = 8; st.mass = .35; st.vertex_group_mass = 'pin'
        st.tension_stiffness = st.compression_stiffness = 25; st.shear_stiffness = 8; st.bending_stiffness = .12; st.air_damping = 3
        m.collision_settings.distance_min = .004; m.collision_settings.collision_quality = 4
        m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
        for f in range(1, frames + 1): C.scene.frame_set(f)
        bake(o); o.vertex_groups.remove(o.vertex_groups['pin']); C.scene.frame_set(1)
        for b, m in col: b.modifiers.remove(m)
        for v in o.data.vertices: # a last push out of the skin
            loc, nor, _, d = s.tree.find_nearest(v.co)
            if loc is not None and (v.co - loc).dot(nor) < .004 and d < .05: v.co = loc + nor * .004

    # ---- strips: belts, lapels, headbands ----
    def raw(s, name, verts, faces, col, rough=.8, role='cloth', weights=None, uv=None):
        me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, me); C.scene.collection.objects.link(o)
        for g in s.names: o.vertex_groups.new(name=g)
        me.materials.append(mat(role + '_' + name, lin(col), rough))
        ul = me.uv_layers.new(name='UVMap')
        for p in me.polygons:
            p.use_smooth = True
            for li in p.loop_indices: ul.data[li].uv = uv[me.loops[li].vertex_index] if uv else (0, 0)
        if weights == 'body': s.steal(o)
        elif weights:
            for i, w in enumerate(weights):
                for b, k in w.items():
                    if b not in o.vertex_groups: o.vertex_groups.new(name=b)
                    o.vertex_groups[b].add([i], k, 'REPLACE')
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
        s.parts.append(o); return o

    def steal(s, o): # copy bone weights from the nearest skin
        polys = s.body.data.polygons; vs = s.body.data.vertices
        for v in o.data.vertices:
            _, _, i, _ = s.tree.find_nearest(v.co); w = {}; tot = 0
            for vi in polys[i].vertices:
                k = 1 / (1e-4 + (vs[vi].co - v.co).length); tot += k
                for g in vs[vi].groups: w[g.group] = w.get(g.group, 0) + g.weight * k
            for g, k in w.items():
                if k / tot > .01: o.vertex_groups[g].add([v.index], k / tot, 'REPLACE')

    def strip(s, name, path, width, thick, col, closed=False, weights='body', rough=.8, role='cloth'): # path: [(centre, outward normal)]
        vs, fs, uv = [], [], []; n = len(path); L = 0
        for i, (p, nor) in enumerate(path):
            a, b = path[(i - 1) % n if closed else max(0, i - 1)][0], path[(i + 1) % n if closed else min(n - 1, i + 1)][0]
            t = (b - a).normalized(); nor = nor.normalized(); w = t.cross(nor).normalized(); nor = w.cross(t).normalized()
            if i: L += (p - path[i - 1][0]).length
            h, e = width / 2, thick
            for x, y in ((-h, 0), (-h, e * .7), (-h * .8, e), (h * .8, e), (h, e * .7), (h, 0)): vs.append(p + w * x + nor * y); uv.append((L * 1.0, x))
        for i in range(n if closed else n - 1):
            a, b = i * 6, (i + 1) % n * 6
            for k in range(5): fs.append((a + k, a + k + 1, b + k + 1, b + k))
        if not closed: fs += [tuple(range(6)), tuple(range((n - 1) * 6, n * 6))]
        return s.raw(name, vs, fs, col, rough, role, weights if weights == 'body' else [w for w in weights for _ in range(6)], uv)

    def ring(s, z, tree, off=.002, n=64, tilt=0, cy=None): # points around the body at height z
        cy = cy if cy is not None else s.b['spine_01'][0].y - .02; out = []
        for i in range(n):
            a = i / n * 2 * math.pi; d = V((math.sin(a), -math.cos(a), 0)); o = V((0, cy, z + tilt * -d.y))
            hit, nor, _, _ = tree.ray_cast(o + d * .6, -d, .6)
            out.append([hit if hit else o + d * .12, d])
        for _ in range(3): out = [[(out[i - 1][0] + out[i][0] * 2 + out[(i + 1) % n][0]) / 4, out[i][1]] for i in range(n)]
        return [(p + d * off, d) for p, d in out]

    def tail(s, name, root, start, out, length, width, col, parent, side=0, segs=3, thick=.004, down=V((0, 0, -1)), rough=.8): # a hanging strip on its own chain of bones
        n = segs * 4; path, ws = [], []
        bones = ['%s_%d' % (name, i + 1) for i in range(segs)]; dirn = (down + V((side, 0, 0))).normalized()
        pts = [start + dirn * (length * i / n) + out * (.012 * math.sin(i / n * 3)) for i in range(n + 1)]
        for i, p in enumerate(pts):
            path.append((p, out)); k = i / n * segs; a = min(segs - 1, int(k)); f = min(1, k - a)
            w = {bones[a]: 1.0}
            if f < .5 and a: w = {bones[a]: .5 + f, bones[a - 1]: .5 - f}
            elif f >= .5 and a < segs - 1: w = {bones[a]: 1.5 - f, bones[a + 1]: f - .5}
            ws.append(w)
        s.extra.append((parent, bones, [pts[i * 4] for i in range(segs + 1)]))
        s.strip(root, path, width, thick, col, weights=ws, rough=rough)

    def belt(s, z, col, tree, width=.042, knot=True, tails=.3, name='belt', rough=.7):
        r = s.ring(z, tree, tilt=.012); s.strip(name, r, width, .006, col, closed=True, rough=rough)
        if not knot: return
        f = r[0][0] + V((0, -.012, 0)); vs, fs = [], []
        for i in range(9):
            for j in range(12):
                th, ph = i / 8 * math.pi, j / 12 * 2 * math.pi
                c = lambda x, e: math.copysign(abs(x) ** e, x)
                vs.append(f + V((.034 * c(math.sin(th), .6) * c(math.cos(ph), .7), .016 * c(math.cos(th), .8), .026 * c(math.sin(th), .6) * c(math.sin(ph), .7))))
        for i in range(8):
            for j in range(12): fs.append((i * 12 + j, i * 12 + (j + 1) % 12, (i + 1) * 12 + (j + 1) % 12, (i + 1) * 12 + j))
        s.raw(name + 'knot', vs, fs, col, rough, weights=[{'pelvis': 1}] * len(vs))
        for sd, k in ((1, 'l'), (-1, 'r')):
            s.tail(name + '_' + k, name + 'tail' + k, f + V((sd * .018, -.004, -.01)), V((0, -1, 0)), tails, width * .92, col, 'pelvis', side=sd * .22, rough=rough)

    def lapels(s, tree, col, zc, z0, hw, width=.05): # the crossed collar of a gi
        zn = s.b['neck_01'][0].z; back = []
        def front(x, z):
            h, n, _, _ = tree.ray_cast(V((x, -1, z)), V((0, 1, 0)), 1.2); return (h, n) if h else None
        for sd in (-1, 1): # the left side ends on top
            path = []
            for i in range(11): # behind the neck to the shoulder
                a = math.pi * (1 - i / 10 * .62); d = V((sd * math.sin(a), -math.cos(a), 0)); c = V((0, s.b['neck_01'][0].y + .012, zn + .012 - .012 * i / 10))
                h, n, _, _ = s.tree.ray_cast(c + d * .3, -d, .3)
                if h: path.append((h + d * .012, (d + V((0, 0, .5))).normalized()))
            for i in range(26):
                z = zn - .03 + (z0 - zn + .03) * i / 25; k = (z - zc) / (zn - zc); x = sd * (hw * k * (1 if k > 0 else 1.15) + .004)
                p = front(x, z) or front(x + sd * .012, z) or front(x + sd * .025, z)
                if p: path.append((p[0] + V((0, -.003 - (.004 if sd > 0 else 0), 0)), V((p[1].x * .6, -1, max(0, p[1].z) * .5))))
            for _ in range(3): path = [path[0]] + [((path[i - 1][0] + path[i][0] * 2 + path[i + 1][0]) / 4, (path[i - 1][1] + path[i][1] + path[i + 1][1]) / 3) for i in range(1, len(path) - 1)] + [path[-1]]
            s.strip('lapel' + ('l' if sd > 0 else 'r'), path, width, .006, col, rough=.85)

    def glove(s, col, trim): # boxing gloves: blobs melted into one mesh around the fist
        for sd, k in ((1, 'l'), (-1, 'r')):
            h, kn = s.b['hand_' + k][0], s.b['middle_01_' + k][0]; el = s.b['lowerarm_' + k][0]
            x = (kn - h).normalized(); th = (s.b['thumb_02_' + k][0] - h); y = (th - x * th.dot(x)).normalized(); z = x.cross(y).normalized() # x along the hand, y to the thumb
            pn = z if z.dot(V((0, 0, -1))) > 0 else -z # palm side
            R = Matrix((x, y, z)).transposed().to_4x4(); objs = []
            def blob(c, r):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20); o = C.object; o.matrix_world = Matrix.Translation(h + x * c[0] + y * c[1] + pn * c[2]) @ R @ Matrix.Diagonal((*r, 1)); objs.append(o)
            blob((.105, 0, .012), (.068, .058, .052)); blob((.075, 0, .02), (.07, .054, .048)); blob((.03, 0, .006), (.06, .043, .038)); blob((.085, .052, .03), (.05, .02, .022))
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs: o.select_set(True)
            C.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = C.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            m = o.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .006; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 5; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .35; bake(o)
            vs = [v.co.copy() for v in o.data.vertices]; fs = [tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o)
            s.raw('glove' + k, vs, fs, col, .32, 'leather', [{'hand_' + k: 1}] * len(vs), [((v - h).dot(x) * 3, (v - h).dot(y) * 3) for v in vs])
            ax = (el - h).normalized(); u = ax.orthogonal().normalized(); w = ax.cross(u); path = lambda t, r: [(h + ax * t + (u * math.cos(a) + w * math.sin(a)) * r, u * math.cos(a) + w * math.sin(a)) for a in [i / 24 * 2 * math.pi for i in range(24)]]
            s.strip('cuff' + k, path(.03, .037), .07, .006, trim, closed=True, weights=[{'lowerarm_' + k: 1}] * 24, rough=.5, role='leather')

    def finish(s, name):
        # remove skin under clothes so it can never poke through
        if s.hidden:
            tree = s.bvh(*s.hidden); bm = bmesh.new(); bm.from_mesh(s.body.data); bm.normal_update(); cov = {}
            for v in bm.verts:
                n = v.normal; hits = 0
                for d in (n, (n + V((.35, 0, .2))).normalized(), (n + V((-.35, 0, -.2))).normalized()): hits += tree.ray_cast(v.co - n * .018, d, .104)[0] is not None
                cov[v] = hits == 3
            deep = {v for v in bm.verts if cov[v] and all(cov[e.other_vert(v)] for e in v.link_edges)}
            for _ in range(s.spec.get('margin', 1)): deep = {v for v in deep if all(e.other_vert(v) in deep for e in v.link_edges)}
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v in deep for v in f.verts)], context='FACES')
            bm.to_mesh(s.body.data); bm.free()
        if s.spec.get('gloves'): # hands are inside the gloves
            bm = bmesh.new(); bm.from_mesh(s.body.data); dl = bm.verts.layers.deform.active; ok = tuple(i for i, n in enumerate(s.names) if n[:-2].rstrip('_0123') in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if sum(v[dl].get(i, 0) for i in ok) > .6], context='VERTS'); bm.to_mesh(s.body.data); bm.free()
        objs = [s.body] + s.parts
        # soft contact shadows baked into vertex colours
        tree = s.bvh(*objs); random.seed(4); dirs = []
        while len(dirs) < 16:
            d = V([random.uniform(-1, 1) for _ in range(3)])
            if .1 < d.length < 1: dirs.append(d.normalized())
        for o in objs:
            me = o.data; ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); thin = any(k in o.data.materials[0].name for k in ('hair', 'lash', 'brow', 'eyes'))
            for v in me.vertices:
                a = 1.0
                if not thin:
                    occ = tot = 0
                    for d in dirs:
                        c = d.dot(v.normal)
                        if c < .1: continue
                        tot += c; h = tree.ray_cast(v.co + v.normal * .006, d, .16)
                        if h[0] is not None: occ += c * (1 - h[3] / .16)
                    a = 1 - .75 * occ / max(tot, 1e-5)
                ca.data[v.index].color = (a, a, a, 1)
            me.color_attributes.active_color = ca
        # swinging bones
        C.view_layer.objects.active = s.rig; bpy.ops.object.mode_set(mode='EDIT'); eb = s.rig.data.edit_bones
        for parent, names, pts in s.extra:
            prev = eb[parent]
            for i, n in enumerate(names): b = eb.new(n); b.head, b.tail = pts[i], pts[i + 1]; b.parent = prev; prev = b
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in objs:
            bones = {b.name for b in s.rig.data.bones}
            for g in list(o.vertex_groups):
                if g.name not in bones: o.vertex_groups.remove(g)
            o.parent = s.rig; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = s.rig
        s.rig.name = name
        bpy.ops.object.select_all(action='DESELECT')
        for o in [s.rig] + objs: o.hide_set(False); o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=OUT + '/' + name + '.glb', export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=86, export_yup=True, export_animations=False, export_skins=True, export_all_influences=False, export_influence_nb=4, export_vertex_color='ACTIVE', export_normals=True, export_tangents=False)
        print('BUILT', name, 'tris', sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons), 'height', round(max(v.co.z for v in s.body.data.vertices), 3))
        if SHOT: shot(name, s)

def shot(name, s):
    sc = C.scene
    look = lambda o, t: setattr(o, 'rotation_euler', (V(t) - o.location).to_track_quat('-Z', 'Y').to_euler())
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = 70
    for loc, e, z in (((-2, -3, 3), 170, 1), ((3, -1, 2), 60, 2), ((1, 3, 3), 200, 1)):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); l.data.energy = e; l.data.size = z; l.location = loc; sc.collection.objects.link(l); look(l, (0, 0, 1))
    sc.render.resolution_x = 620; sc.render.resolution_y = 900
    for n, loc, t in (('full', (1.5, -4.6, 1.3), (0, 0, .9)), ('face', (.45, -1.25, 1.65), (0, 0, s.b['head'][0].z + .06))):
        c.location = loc; look(c, t); sc.render.filepath = '%s/%s_%s.png' % (OUT, name, n); bpy.ops.render.render(write_still=True)

for w in WHO:
    wipe(); h = Human(CAST[w]); CAST[w]['dress'](h); h.finish(w)
