"""Pack photo-textured Poly Haven models (CC0) into one light file for the street: every prop decimated, all sharing one picture.
1. download <id>_1k.gltf, .bin and the _diff_1k.jpg of each id below into <src>/<id>/   2. python -I street_props.py <src> <out>
Writes out/street.glb (geometry only, one named mesh per prop, metres, standing on y = 0) and out/street_atlas.png (4 x 3 cells of 256 px)."""
import sys, os, glob, bpy
from mathutils import Vector
SRC, OUT = sys.argv[-2], sys.argv[-1]; CELL, N, M = 256, 4, 3
PROPS = [('plastic_monobloc_chair_01', 520), ('wooden_crate_01', 260), ('cardboard_box_01', 200), ('old_tyre', 320), ('utility_box_01', 320), ('brass_pot_01', 380),
         ('painted_wooden_bench', 420), ('concrete_road_barrier', 260), ('plastic_jerrycan', 360), ('planter_pot_clay', 260), ('wooden_stool_01', 240), ('metal_stool_01', 260)]
bpy.ops.wm.read_factory_settings(use_empty=True)
atlas = bpy.data.images.new('atlas', CELL * N, CELL * M); px = [0.0] * (CELL * N * CELL * M * 4)
for i, (name, want) in enumerate(PROPS):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{name}/{name}.gltf')
    obs = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.object.mode_set(mode='OBJECT')
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris > want:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = want / tris; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    co = [v.co for v in o.data.vertices]; lo = Vector([min(c[k] for c in co) for k in range(3)]); hi = Vector([max(c[k] for c in co) for k in range(3)])
    for v in o.data.vertices: v.co -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    cx, cy, pad = i % N, i // N, 2 / CELL
    out = 0
    for d in o.data.uv_layers.active.data:
        u, v = d.uv; out += not (-.01 <= u <= 1.01 and -.01 <= v <= 1.01); u = min(1, max(0, u)); v = min(1, max(0, v))
        d.uv = ((cx + pad + u * (1 - 2 * pad)) / N, (cy + pad + v * (1 - 2 * pad)) / M)
    im = bpy.data.images.load(glob.glob(f'{SRC}/{name}/textures/*_diff_1k.jpg')[0]); im.scale(CELL, CELL); q = list(im.pixels)
    for y in range(CELL):
        a = ((cy * CELL + y) * CELL * N + cx * CELL) * 4; px[a:a + CELL * 4] = q[y * CELL * 4:(y + 1) * CELL * 4]
    o.name = o.data.name = name; print(name, 'tris', tris, '->', sum(len(p.vertices) - 2 for p in o.data.polygons), 'size', [round(x, 2) for x in (hi - lo)], 'uv outside', out)
atlas.pixels = px; atlas.filepath_raw = f'{OUT}/street_atlas.png'; atlas.file_format = 'PNG'; atlas.save()
bpy.ops.object.select_all(action='DESELECT')
for o in list(bpy.data.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/street.glb', export_yup=True, export_materials='NONE')
