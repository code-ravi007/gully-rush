# Renders four leafy clumps out of the Poly Haven "island_tree_02" (CC0) as cut-out pictures: usage: python -I clump.py <tree folder> <alpha.png> <out folder>
import bpy, sys, json, numpy as np, math
src, alpha, out = sys.argv[-3:]
d = json.load(open(src + '/island_tree_02.gltf')); raw = open(src + '/island_tree_02.bin', 'rb').read()
def acc(i):
    a = d['accessors'][i]; v = d['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    return np.frombuffer(raw, t, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
parts = []
for p in d['meshes'][0]['primitives']:
    P = acc(p['attributes']['POSITION']).astype(float); U = acc(p['attributes']['TEXCOORD_0']); T = acc(p['indices']).reshape(-1, 3).astype(np.int64)
    lab = np.arange(len(P)); _, w = np.unique(np.round(P, 5), axis=0, return_inverse=True); w = w.ravel()
    lab = np.arange(w.max() + 1); W = w[T]
    for _ in range(60):
        m = lab[W].min(1); new = lab.copy(); np.minimum.at(new, W.ravel(), np.repeat(m, 3)); new = new[new]
        if (new == lab).all(): break
        lab = new
    isl = lab[W[:, 0]]; n = lab.max() + 1; cnt = np.bincount(isl, minlength=n); C = P[T].mean(1); cen = np.stack([np.bincount(isl, C[:, k], n) / np.maximum(cnt, 1) for k in range(3)], 1)[isl]
    parts.append((P, U, T, cen if p['material'] == 1 else C)); print(p['material'], P.min(0), P.max(0), len(np.unique(isl)), flush=True)
def mat(diff, al=None):
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = .8; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(diff); l.new(t.outputs[0], b.inputs['Base Color'])
    if al: a = n.new('ShaderNodeTexImage'); a.image = bpy.data.images.load(al); a.image.colorspace_settings.name = 'Non-Color'; l.new(a.outputs[0], b.inputs['Alpha'])
    return m
X = src + '/textures/island_tree_02_'; ms = [mat(X + 'diff_1k.jpg'), mat(X + 'leaves_diff_1k.jpg', alpha), mat(X + 'branches_diff_1k.jpg')]
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 24; sc.cycles.max_bounces = 3; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 512; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 1.1
s = bpy.data.lights.new('s', 'SUN'); s.energy = 1.4; s.angle = .6; so = bpy.data.objects.new('s', s); so.rotation_euler = (.5, .2, 0); sc.collection.objects.link(so)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
L = parts[1]; lo, hi = L[0].min(0), L[0].max(0); R = float(max(hi - lo)) * .15; rng = np.random.default_rng(4); best = []
cand = L[3][rng.integers(0, len(L[3]), 500)]
for c in cand: best.append((np.count_nonzero(np.linalg.norm(L[3] - c, axis=1) < R), c))
best.sort(key=lambda q: -q[0]); pick = []
for n, c in best:
    if all(np.linalg.norm(c - q) > R * 1.3 for q in pick): pick.append(c)
    if len(pick) == 4: break
for i, c in enumerate(pick):
    obs = []
    for k, (P, U, T, C) in enumerate(parts):
        if k != 1: continue
        v = (C - c) / (R * np.array([1.12, .84, 1.1])); r = np.linalg.norm(v, axis=1); a = np.arctan2(v[:, 1], v[:, 0]); t = T[r < .86 + .13 * np.sin(a * 3 + i * 2) + .09 * np.sin(a * 7 + i)]
        if not len(t): continue
        u, inv = np.unique(t, return_inverse=True); inv = inv.reshape(-1, 3); Q = P[u] - c; me = bpy.data.meshes.new('x'); me.from_pydata(np.stack([Q[:, 0], -Q[:, 2], Q[:, 1]], 1).tolist(), [], inv.tolist()); uv = me.uv_layers.new(); W = U[u][inv.ravel()].copy(); W[:, 1] = 1 - W[:, 1]; uv.data.foreach_set('uv', W.astype(np.float32).ravel()); me.materials.append(ms[k]); o = bpy.data.objects.new('x', me); sc.collection.objects.link(o); obs.append(o)
    cam.location = (0, -20, 0); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.ortho_scale = R * 2.05; cam.data.clip_end = 60
    sc.render.filepath = f'{out}/clump{i}.png'; bpy.ops.render.render(write_still=True)
    for o in obs: bpy.data.objects.remove(o)
