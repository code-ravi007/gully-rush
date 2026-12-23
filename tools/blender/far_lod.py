"""Make a light far-away version of a model: weld, then collapse-decimate (keeps UVs), smooth shading.
Usage: python -I tools/blender/far_lod.py in.glb out.glb target_triangles : geometry only, the game reuses the full model's material. Finish with `gltf-transform meshopt`."""
import sys, bpy
src, out, want = sys.argv[-3], sys.argv[-2], int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in obs:
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0005 * max(o.dimensions) / max(o.scale)); bpy.ops.object.mode_set(mode='OBJECT')
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)
for o in obs:
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, want / tris); m.use_collapse_triangulate = True
bpy.ops.export_scene.gltf(filepath=out, export_apply=True, export_yup=True, export_materials='NONE')
print('tris', tris, '->', want)
