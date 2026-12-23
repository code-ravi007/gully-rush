"""Builds every road vehicle of the game with headless Blender (pip bpy).
  v/bin/python -I tools/vehicles/make.py <tools/_in with the downloaded GLBs> <dir with bus.png, truck.png from atlas.js> <outdir>
The bus and the truck are modelled here; the Ambassador, Maruti 800, scooter and motorcycle are CC-BY downloads (THIRD_PARTY.md) that get
cleaned up: facing, size in metres, brand marks and number plates painted out, paint separated so the game can colour it, fewer triangles.
Vehicles face +Y in Blender = -Z in the game."""
import bpy, bmesh, sys, os, math, numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont, ImageFilter
IN, ART, OUT = sys.argv[-3:]; os.makedirs(OUT, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def link(me, name): o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def image(im, name): p = f'/tmp/veh/_{name}.png'; im.save(p); return bpy.data.images.load(p)
def mat(name, img=None, rough=.6, metal=0., normal=None, mr=None, alpha=None, color=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = next(q for q in n if q.type == 'BSDF_PRINCIPLED'); L = m.node_tree.links.new
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if color: b.inputs['Base Color'].default_value = (*color, 1)
    def tex(i, cs): t = n.new('ShaderNodeTexImage'); t.image = i; i.colorspace_settings.name = cs; return t
    if img: L(tex(img, 'sRGB').outputs[0], b.inputs['Base Color'])
    if normal: q = n.new('ShaderNodeNormalMap'); L(tex(normal, 'Non-Color').outputs[0], q.inputs['Color']); L(q.outputs[0], b.inputs['Normal'])
    if mr: s = n.new('ShaderNodeSeparateColor'); L(tex(mr, 'Non-Color').outputs[0], s.inputs[0]); L(s.outputs[1], b.inputs['Roughness']); L(s.outputs[2], b.inputs['Metallic'])
    if alpha: b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    return m
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def paint(o, col):
    """vertex colours are a mask the game turns into paint: white = as textured, red = body colour, green = roof colour, blue = window glass"""
    me = o.data; ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = ca
    for d in ca.data: d.color = (*col, 1)
def thin(o, want, weld=False):
    """a lighter copy of the shape; weld first so the shell does not tear open"""
    q = o.copy(); q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q); q.name = 'thin'
    if weld: m = q.modifiers.new('w', 'WELD'); m.merge_threshold = .004
    m = q.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, want / tris(o)); m.use_collapse_triangulate = True
    me = bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get())); q.modifiers.clear(); q.data = me; me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); return q
def save(o, path, materials='EXPORT'):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_materials=materials, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
def export(name, lo=None):
    """one mesh and one material per vehicle (one draw). Writes name.glb, name.lo.glb (no normal map, `lo` triangles) and the far shapes name.mid.glb / name.far.glb"""
    os_ = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in os_:
        o.data.transform(o.matrix_world); o.matrix_world = Matrix()
        if not o.data.color_attributes.get('Col'): paint(o, (1, 1, 1))
    o = join(os_, name) if len(os_) > 1 else os_[0]; o.name = name; print(name, 'triangles', tris(o)); save(o, f'{OUT}/{name}.glb')
    for k, n in (('mid', 1500), ('far', 420)): q = thin(o, n, True); save(q, f'{OUT}/{name}.{k}.glb', 'NONE'); bpy.data.objects.remove(q)
    if lo: o = thin(o, lo, True)
    b = next(q for q in o.data.materials[0].node_tree.nodes if q.type == 'BSDF_PRINCIPLED')
    for k in ('Normal', 'Roughness', 'Metallic'):
        for l in list(b.inputs[k].links): o.data.materials[0].node_tree.links.remove(l)
    save(o, f'{OUT}/{name}.lo.glb')

# ---------------------------------------------------------------- modelled vehicles
class Build:
    PAL = 'ink dark steel cream amber red yellow rubber brown sand maroon grey white blue orange green'.split()
    def __init__(s, name, reg, pal, wheel): s.name, s.reg, s.pal, s.whl = name, reg, pal, wheel; s.mats = {}; s.parts = []; s.wheels = []; reset(); s.img = bpy.data.images.load(f'{ART}/{name}.png'); s.m = mat('paint', s.img, .42, .05)
    def slot(s, k):
        if k not in s.mats: s.mats[k] = bpy.data.materials.new('k_' + k)
        return s.mats[k]
    def obj(s, bm, k, name='p'):
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(s.slot(k)); return link(me, name)
    def box(s, x0, x1, y0, y1, z0, z1, k, bev=0, seg=2, rot=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts)
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=seg, affect='EDGES', profile=.5)
        if rot: bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rot[1], 3, rot[0]), verts=bm.verts)
        bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts); return s.obj(bm, k)
    def cyl(s, c, r, w, k, ax='X', n=20, r2=None):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=w)
        if ax != 'Z': bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y' if ax == 'X' else 'X'), verts=bm.verts)
        bmesh.ops.translate(bm, vec=c, verts=bm.verts); return s.obj(bm, k)
    def cut(s, o, cutters):
        for c in cutters:
            m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = c; m.material_mode = 'TRANSFER'
        bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
        for c in cutters: bpy.data.objects.remove(c)
        return o
    def add(s, *os): s.parts += os
    def wheel(s, x, y, r, w, dual=0):
        """lathed tyre and dished hub; the painted wheel disc is projected on the outer side"""
        sx = 1 if x > 0 else -1; prof = [(0, .3), (.3, .3), (.34, .22), (.56, .2), (.62, .42), (.66, .5), (.9, .5), (1, .36), (1, -.36), (.9, -.5), (.3, -.5)]; n = 22; bm = bmesh.new(); rows = []
        for q, d in prof: rows.append([bm.verts.new((sx * d * w, math.cos(i / n * 2 * math.pi) * q * r, math.sin(i / n * 2 * math.pi) * q * r)) for i in range(n)] if q else [bm.verts.new((sx * d * w, 0, 0))])
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                j = (i + 1) % n; f = [a[0], b[i], b[j]] if len(a) == 1 else [a[i], b[i], b[j], a[j]]; bm.faces.new(f)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); uv = bm.loops.layers.uv.new('UVMap'); cx, cy, R = s.whl
        for f in bm.faces:
            f.smooth = True
            for l in f.loops: c = l.vert.co; l[uv].uv = ((cx + c.y / r * R * .97) / 2048, 1 - (cy - c.z / r * R * .97) / 2048)
        me = bpy.data.meshes.new('wheel'); bm.to_mesh(me); bm.free(); me.materials.append(s.m); me.set_sharp_from_angle(angle=math.radians(38)); o = link(me, f'wheel{len(s.wheels)}'); o.location = (x, y, r); s.wheels.append(o)
    def finish(s):
        for o in s.parts: o.select_set(True)
        bpy.context.view_layer.objects.active = s.parts[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = 'body'; bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); o.matrix_world = Matrix()
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.0005); bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); uv = bm.loops.layers.uv.verify(); names = [m.name[2:].split('.')[0] for m in o.data.materials]
        for f in bm.faces:
            k = names[f.material_index]; n = f.normal; f.smooth = True
            if k in s.PAL:
                i = s.PAL.index(k); u = (s.pal[0] + (i % 4) * 60 + 30) / 2048; v = 1 - (s.pal[1] + i // 4 * 60 + 30) / 2048
                for l in f.loops: l[uv].uv = (u, v)
                continue
            a = [abs(n.x), abs(n.y), abs(n.z) * .8]; r = 'top' if a[2] == max(a) and n.z > 0 else 'under' if a[2] == max(a) else ('left' if n.x < 0 else 'right') if a[0] > a[1] else ('front' if n.y > 0 else 'back')
            if k == 'tarp': r = 'tarp'
            for l in f.loops: l[uv].uv = s.uv(r, l.vert.co)
        bm.to_mesh(o.data); bm.free(); o.data.materials.clear(); o.data.materials.append(s.m); [setattr(p, 'material_index', 0) for p in o.data.polygons]; o.data.set_sharp_from_angle(angle=math.radians(35)); export(s.name)
    def uv(s, r, c):
        W, L, z0, z1 = s.dim; t = (c.z - z0) / (z1 - z0)
        if r == 'under': i = 1; return ((s.pal[0] + 90) / 2048, 1 - (s.pal[1] + 30) / 2048)
        X, Y, w, h = s.reg[r]
        if r == 'left': u = (L / 2 - c.y) / L
        elif r == 'right': u = (c.y + L / 2) / L
        elif r == 'front': u = (W / 2 - c.x) / W
        elif r == 'back': u = (c.x + W / 2) / W
        else: u = (c.y + L / 2) / L; t = (c.x + W / 2) / W
        u = min(max(u, .003), .997); t = min(max(t, .004), .996); return ((X + u * w) / 2048, 1 - (Y + (1 - t) * h) / 2048)

def bus():
    s = Build('bus', dict(left=(24, 20, 2000, 560), right=(24, 600, 2000, 560), front=(24, 1180, 500, 560), back=(544, 1180, 500, 560), top=(24, 1760, 2000, 250)), (1080, 1190), (1500, 1340, 140)); s.dim = (2.5, 10, .3, 3.1); H = 1.25
    b = s.box(-H, H, -5, 5, .34, 3.08, 'art', .17, 4)
    for v in b.data.vertices:                       # raked windscreen, slightly domed roof
        if v.co.y > 0 and v.co.z > 1.2 - 1.71: pass
    c = []
    for y in (2.9 - .55, -2.75): c += [s.cyl((x, y, .5), .62, .7, 'ink', n=24) for x in (-H, H)]
    b.data.update()
    for (a, d) in [(2.35, 3.45), (1.15, 2.25), (-1.8, -.7), (-2.95, -1.85), (-4.1, -3.0), (-4.85, -4.2)]: c.append(s.box(-H - .1, -H + .035, a, d, 1.42, 2.45, 'art'))
    for (a, d) in [(3.55, 4.65), (-.55, .95)]: c.append(s.box(-H - .1, -H + .06, a, d, .4, 2.5, 'art'))
    for (a, d) in [(3.75, 4.6), (2.5, 3.6), (1.35, 2.45), (.2, 1.3), (-.95, .15), (-2.1, -1.0), (-3.25, -2.15), (-4.4, -3.3)]: c.append(s.box(H - .035, H + .1, a, d, 1.42, 2.45, 'art'))
    c += [s.box(-H + .1, H - .1, 4.965, 5.1, 1.34, 2.58, 'art'), s.box(-.9, .9, -5.1, -4.965, 1.55, 2.4, 'art')]
    s.cut(b, c); s.add(b)
    s.add(s.box(-H - .02, H + .02, 4.86, 5.12, .36, .62, 'art', .05), s.box(-H - .02, H + .02, -5.1, -4.88, .36, .6, 'art', .05))   # bumpers
    for x in (-.87, .87): s.add(s.box(x - .27, x + .27, 4.95, 5.04, .72, 1.06, 'dark', .03)); s.add(s.cyl((x - .1, 5.045, .89), .115, .06, 'white', 'Y', 16), s.cyl((x + .13, 5.045, .89), .085, .06, 'amber', 'Y', 14))
    for x in (-1, 1):                                # mirrors on stalks
        s.add(s.box(x * 1.2 - .02, x * 1.2 + .02, 4.85, 5.22, 2.42, 2.46, 'ink')); s.add(s.box(x * 1.33 - .13, x * 1.33 + .13, 5.16, 5.22, 1.95, 2.44, 'ink', .02))
        s.add(s.box(x * 1.05 - .1, x * 1.05 + .1, -5.03, -4.95, .72, 1.14, 'art', .015))
    s.add(s.box(-.8, .8, -3.6, -1.6, 3.04, 3.24, 'cream', .06), s.box(-.45, .45, 1.2, 2.2, 3.04, 3.15, 'cream', .04), s.box(-1.15, 1.15, -4.7, 4.7, .3, .42, 'ink'))
    for x in (-.55, .55): s.add(s.box(x - .012, x + .012, 5.0, 5.03, 1.36, 1.95, 'ink', 0, 1, ('Y', .5)))
    for y in (2.35, -2.75):
        for x in (-1.08, 1.08): s.wheel(x, y, .5, .28)
    s.finish()

def truck():
    s = Build('truck', dict(left=(20, 10, 1672, 660), right=(20, 680, 1672, 660), front=(20, 1350, 540, 690), back=(580, 1350, 540, 690), tarp=(1146, 1356, 420, 670), top=(1146, 1356, 420, 670)), (1720, 20), (1860, 460, 140)); s.dim = (2.35, 7.6, .3, 3.3); H = 1.175
    cab = s.box(-1.12, 1.12, 1.95, 3.72, .72, 2.62, 'art', .11, 3)
    c = [s.cyl((x, 2.85, .5), .6, .8, 'ink', n=24) for x in (-H, H)] + [s.box(1.09, 1.3, 2.35, 3.5, 1.68, 2.45, 'art'), s.box(-1.3, -1.09, 2.35, 3.5, 1.68, 2.45, 'art'), s.box(-1.0, 1.0, 3.685, 3.9, 1.66, 2.5, 'art'), s.box(-.62, .62, 3.68, 3.9, .95, 1.42, 'art')]
    s.cut(cab, c); s.add(cab)
    s.add(s.box(-H, H, 3.3, 3.86, 2.58, 3.22, 'art', .05), s.box(-H, H, 2.0, 3.3, 2.6, 2.7, 'orange', .03), s.box(-H - .03, H + .03, 3.2, 3.92, 2.54, 2.6, 'yellow', .02), s.box(-H - .03, H + .03, 3.2, 3.92, 3.2, 3.26, 'yellow', .02))   # painted crown over the windscreen
    s.add(s.box(-H - .02, H + .02, 3.66, 3.92, .5, .84, 'art', .04), s.box(-1.0, 1.0, 3.6, 3.85, .34, .56, 'art'), s.box(-.45, -.3, -3.75, 3.7, .62, .86, 'dark'), s.box(.3, .45, -3.75, 3.7, .62, .86, 'dark'))
    for x in (-.87, .87): s.add(s.box(x - .2, x + .2, 3.68, 3.76, .98, 1.38, 'yellow', .03), s.cyl((x, 3.77, 1.18), .14, .07, 'white', 'Y', 18), s.cyl((x * 1.17, 3.93, .67), .06, .04, 'amber', 'Y', 12))
    for x in (-1, 1):
        s.add(s.box(x * 1.2 - .02, x * 1.2 + .02, 3.6, 3.95, 2.36, 2.4, 'ink'), s.box(x * 1.3 - .11, x * 1.3 + .11, 3.9, 3.95, 1.85, 2.38, 'ink', .02), s.box(x * 1.0 - .13, x * 1.0 + .13, 1.95, 2.3, .4, .5, 'steel'))
    # load body: planked sides with posts, painted tail, tarpaulin over the goods
    for a, b in ((-H, -H + .07), (H - .07, H)): s.add(s.box(a, b, -3.78, 1.75, 1.0, 2.75, 'art'))
    s.add(s.box(-H, H, -3.8, -3.72, 1.0, 2.75, 'art'), s.box(-H, H, 1.68, 1.76, 1.0, 2.85, 'blue'), s.box(-H + .05, H - .05, -3.75, 1.7, .95, 1.1, 'brown'))
    for i in range(8):
        if i in (3, 4): continue      # leave the painted name board clear
        y = -3.7 + i * .765
        for x in (-1, 1): s.add(s.box(x * (H + .02) - .025, x * (H + .02) + .025, y - .035, y + .035, .96, 2.8, 'yellow' if i in (0, 7) else 'maroon'))
    for x in (-1, 1): s.add(s.box(x * (H + .02) - .03, x * (H + .02) + .03, -3.8, 1.76, 2.73, 2.8, 'yellow'), s.box(x * (H + .02) - .03, x * (H + .02) + .03, -3.8, 1.76, .97, 1.04, 'yellow'))
    bm = bmesh.new(); nx, ny = 9, 14; g = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / ny; e = (1 - abs(u) ** 3.2) * min(1, v * 6, (1 - v) * 6) ** .5; g.append(bm.verts.new((u * (H - .06), -3.72 + v * 5.4, 2.5 + .62 * e + .05 * math.sin(i * 2.3 + j * 1.7) * e)))
    for j in range(ny):
        for i in range(nx): k = j * (nx + 1) + i; bm.faces.new((g[k], g[k + 1], g[k + nx + 2], g[k + nx + 1]))
    s.add(s.obj(bm, 'tarp'))
    s.add(s.box(-1.1, 1.1, -3.84, -3.74, .62, .9, 'art'), s.cyl((-.95, .3, .78), .27, 1.0, 'grey', 'Y', 16), s.box(.68, 1.15, -.3, .9, .5, .92, 'dark', .03))
    for x in (-.98, .98): s.wheel(x, 2.85, .5, .28); s.wheel(x * .93, -2.2, .5, .46)
    for x in (-.93, .93): s.add(s.box(x - .24, x + .24, -2.95, -2.91, .3, .95, 'ink'), s.box(x - .1, x + .1, -2.965, -2.95, .45, .65, 'yellow'))
    s.finish()

# ---------------------------------------------------------------- downloaded vehicles
def load(name):
    reset(); bpy.ops.import_scene.gltf(filepath=f'{IN}/{name}.glb', merge_vertices=True); os_ = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in os_:
        m = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix(); o.data.transform(m)
        for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    for o in [o for o in bpy.data.objects if o.type != 'MESH']: bpy.data.objects.remove(o)
    return os_
def fit(os_, turn, size):
    """turn about Z so the nose points to +Y, then scale to (width, length, height) in metres and stand it on the ground"""
    for o in os_: o.data.transform(Matrix.Rotation(turn, 4, 'Z'))
    P = np.array([v.co for o in os_ for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); k = [size[1] / (hi[1] - lo[1]) if q is None else q / (hi[i] - lo[i]) for i, q in enumerate(size)]
    for o in os_: o.data.transform(Matrix.Diagonal((*k, 1)) @ Matrix.Translation(Vector((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))))
def join(os_, name): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o
def decimate(o, tris):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True; bpy.context.view_layer.update(); o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear()
def glb_image(name, i):
    import json, struct, io; d = open(f'{IN}/{name}.glb', 'rb').read(); l = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + l]); v = j['bufferViews'][j['images'][i]['bufferView']]; o = 28 + l + v.get('byteOffset', 0); return Image.open(io.BytesIO(d[o:o + v['byteLength']]))
def set_mat(o, m): o.data.materials.clear(); o.data.materials.append(m); [setattr(p, 'material_index', 0) for p in o.data.polygons]
def plate(im, box, text, bg, fg):
    """number plates are stored upside down and mirrored top to bottom in this texture"""
    w, h = (box[2] - box[0]) * 4, (box[3] - box[1]) * 4; q = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(q); f = ImageFont.truetype(FONT, int(h * .62)); d.text((w / 2, h / 2), text, font=f, fill=fg, anchor='mm'); im.paste(q.transpose(Image.FLIP_TOP_BOTTOM).resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2])

def ambassador():
    os_ = load('ambassador'); fit(os_, math.pi / 2, (1.92, 4.32, 1.6)); base = np.asarray(glb_image('ambassador', 0).convert('RGB')).astype(float); nrm = np.asarray(glb_image('ambassador', 2).convert('RGB')).astype(float); ao = np.asarray(glb_image('ambassador', 1).convert('RGB')).astype(float)[..., 0] / 255
    green = (base[..., 1] > base[..., 0] * 1.6) & (base[..., 1] > base[..., 2] * 1.6) & (base[..., 1] < 90)
    # panel gaps only exist in the normal map: turn its sharp changes into painted lines so they show on cheap materials too
    g = nrm[..., :2] / 255; e = sum(np.abs(g - np.roll(g, s, a)).sum(-1) for s in (1, -1) for a in (0, 1)); line = np.clip((e - .06) * 1.5, 0, .75); shade = np.clip(.35 + .65 * ao, 0, 1) * (1 - line)
    out = np.where(green[..., None], 235, np.clip(base * 1.15 + 8, 0, 255)) * shade[..., None]; tex = image(Image.fromarray(out.clip(0, 255).astype('uint8')), 'amb'); ni = image(glb_image('ambassador', 2).convert('RGB'), 'ambn')
    m = mat('paint', tex, .32, .1, normal=ni); body = None
    for o in os_:
        if 'heel' in o.name: set_mat(o, m)
        elif 'blinn2' in o.name or 'blinn2' in (o.data.materials[0].name if o.data.materials else ''): paint(o, (0, 0, 1)); set_mat(o, m)
        else: body = o; set_mat(o, m); o.name = 'body'
    me = body.data; uv = me.uv_layers[0].data; paint(body, (1, 1, 1)); ca = me.color_attributes['Col']; h, w = green.shape; np_ = 0
    for p in me.polygons:                            # mask: white = as textured, red = body paint, green = roof paint
        c = sum((Vector(uv[i].uv) for i in p.loop_indices), Vector((0, 0))) / len(p.loop_indices); g_ = green[min(h - 1, max(0, int((1 - c.y % 1) * h))), min(w - 1, max(0, int(c.x % 1 * w)))]; k = (1, 1, 1, 1)
        if g_: np_ += 1; k = (0, 1, 0, 1) if p.center.z > 1.06 and -1.5 < p.center.y < .8 else (1, 0, 0, 1)
        for i in p.loop_indices: ca.data[i].color = k
    print('ambassador paint faces', np_, len(me.polygons)); export('ambassador', 5000)

def maruti():
    os_ = load('maruti'); fit(os_, -math.pi / 2, (1.66, 3.34, 1.4)); im = glb_image('maruti', 0).convert('RGB'); d = ImageDraw.Draw(im)
    # brand marks: 300x150 crop was shown at 2.4x when these boxes were measured
    d.rectangle((60, 76, 76, 84), fill=im.getpixel((50, 78))); d.rectangle((28, 81, 44, 88), fill=im.getpixel((50, 80))); d.rectangle((99, 81, 116, 88), fill=im.getpixel((95, 80))); d.rectangle((221, 60, 235, 71), fill=(18, 20, 22))
    plate(im, (44, 38, 95, 53), 'GULLY 800', (236, 236, 232), (20, 20, 20)); plate(im, (200, 37, 254, 53), 'GULLY 800', (236, 236, 232), (20, 20, 20)); sheet = Image.new('RGB', (1024, 512)); sheet.paste(im, (0, 0))
    # one picture for the whole car: the body on the left half, the seven small pictures of the trim on the right
    for i in range(1, 8): sheet.paste(glb_image('maruti', i).convert('RGB').resize((160, 160)), ((i - 1) % 3 * 170 + 517, (i - 1) // 3 * 170 + 5))
    m = mat('paint', image(sheet, 'mar'), .35, .05); order = ['decor', 'steering', 'decor_2', 'mirrors', 'material_0', 'wheel', 'windows']
    for o in os_:
        q = o.data.materials[0].name.split('.')[0]
        set_mat(o, m); uv = o.data.uv_layers[0].data
        if q == 'car_texture':
            paint(o, (1, 0, 0))
            for p in o.data.polygons:
                fx, fy = (math.floor(sum(uv[i].uv[a] for i in p.loop_indices) / len(p.loop_indices)) for a in (0, 1))
                for i in p.loop_indices: uv[i].uv = ((uv[i].uv[0] - fx) / 2, uv[i].uv[1] - fy)
            continue
        i = order.index(q); ox, oy = i % 3 * 170 + 517, i // 3 * 170 + 5
        for l in uv: l.uv = ((ox + 2 + (l.uv[0] % 1.0001) * 156) / 1024, 1 - (oy + 2 + (1 - l.uv[1] % 1.0001) * 156) / 512)
    export('maruti')

def scooter():
    os_ = load('scooter'); keep = []
    for o in os_:
        if 'Socle' in o.data.materials[0].name: bpy.data.objects.remove(o)
        else: keep.append(o)
    fit(keep, math.pi, (None, 1.8, None)); im = glb_image('scooter', 2).convert('RGBA'); bg = Image.new('RGB', im.size, (60, 20, 16)); bg.paste(im.convert('RGB')); d = ImageDraw.Draw(bg)
    d.rectangle((741, 284, 860, 344), fill=(58, 40, 26)); d.rectangle((750, 360, 860, 425), fill=(66, 46, 30)); d.ellipse((338, 606, 412, 672), fill=(120, 24, 20))
    nm = glb_image('scooter', 5).convert('RGB'); nd = ImageDraw.Draw(nm)
    for b in ((50, 625, 71, 645), (366, 662, 388, 684), (497, 408, 536, 446), (484, 478, 527, 518), (18, 954, 58, 974)): d.rectangle(b, fill=(120, 24, 20)); nd.rectangle(b, fill=(128, 128, 255))   # maker's badges, in the picture and in the relief
    q = bg.crop((909, 774, 1012, 876)); f = Image.new('RGB', q.size, (214, 208, 190)); fd = ImageDraw.Draw(f); fd.text((52, 30), 'GULLY', font=ImageFont.truetype(FONT, 25), fill=(20, 20, 20), anchor='mm'); fd.text((52, 70), '420', font=ImageFont.truetype(FONT, 34), fill=(20, 20, 20), anchor='mm'); bg.paste(Image.blend(f.transpose(Image.FLIP_TOP_BOTTOM), q, .25), (909, 774))
    set_mat(keep[0], mat('paint', image(bg, 'sco'), .45, .15, normal=image(nm, 'scon'))); keep[0].name = 'body'; export('scooter')

def bike():
    os_ = load('bike'); fit(os_, math.pi, (None, 1.95, None)); o = os_[0]; decimate(o, 11000); bpy.context.view_layer.objects.active = o
    set_mat(o, mat('paint', image(glb_image('bike', 0).convert('RGB'), 'bk'), .4, .2, normal=image(glb_image('bike', 2).convert('RGB'), 'bkn'), mr=image(glb_image('bike', 1).convert('RGB'), 'bkm'))); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(50)); export('bike', 4200)
for f in (bus, truck, ambassador, maruti, scooter, bike):
    f()
