import bpy, bmesh, math, sys, numpy as np
out, variant = sys.argv[1], sys.argv[2]   # variant: yellow | green
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
BODY = {"yellow":(.8,.5,.02,1),"green":(.04,.32,.12,1)}[variant]
ROOF = {"yellow":(.04,.04,.05,1),"green":(.8,.5,.02,1)}[variant]
def mat(name,col,r=.7,m=0):
    x=bpy.data.materials.new(name); x.use_nodes=True; b=x.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=col; b.inputs["Roughness"].default_value=r; b.inputs["Metallic"].default_value=m; return x
M={k:mat(k,c,r,m) for k,c,r,m in [("body",BODY,.4,0),("roof",ROOF,.8,0),("black",(.03,.03,.035,1),.8,0),("rubber",(.02,.02,.02,1),.9,0),
 ("chrome",(.75,.76,.8,1),.25,1),("steel",(.35,.36,.4,1),.5,.8),("seat",(.35,.06,.05,1),.7,0),("lamp",(1,.93,.7,1),.3,0),("red",(.7,.03,.03,1),.4,0),
 ("white",(.9,.9,.88,1),.6,0),("floor",(.12,.11,.1,1),.9,0),("glass",(.7,.85,.9,1),.1,0)]}
parts=[]; glass=[]
def fin(o,m,sub=0,bev=0,target=None):
    o.data.materials.append(M[m])
    if sub: s=o.modifiers.new("s","SUBSURF"); s.levels=sub; s.render_levels=sub
    if bev: b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=2; b.limit_method='ANGLE'
    (target if target is not None else parts).append(o); return o
def cube(loc,sz,m,rot=(0,0,0),sub=0,bev=0):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.scale=sz; o.rotation_euler=[math.radians(r) for r in rot]; return fin(o,m,sub,bev)
def cyl(loc,r,h,m,rot=(0,0,0),v=14,r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(location=loc,radius=r,depth=h,vertices=v)
    else: bpy.ops.mesh.primitive_cone_add(location=loc,radius1=r,radius2=r2,depth=h,vertices=v)
    o=bpy.context.object; o.rotation_euler=[math.radians(a) for a in rot]; return fin(o,m)
def sph(loc,sz,m,sub=1):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc,segments=14,ring_count=8); o=bpy.context.object; o.scale=sz; return fin(o,m)
# --- wheels (rear pair + single front), axis along X
def wheel(x,y,r=.26,w=.14):
    cyl((x,y,r),r,w,"rubber",rot=(0,90,0),v=20)
    cyl((x,y,r),r*.6,w+.02,"steel",rot=(0,90,0),v=12)
    cyl((x+(.075 if x>=0 else -.075),y,r),r*.18,.03,"chrome",rot=(0,90,0),v=8)
    for k in range(6):  # tread blocks
        a=k*math.pi/3; cube((x,y+math.sin(a)*r,r+math.cos(a)*r),(w/2+.005,.03,.025),"rubber",rot=(math.degrees(a)*-1,0,0))
for x in (-.62,.62): wheel(x,-.85)
wheel(0,1.28,.29)
# front mudguard (half pipe over front wheel) + fork
bpy.ops.mesh.primitive_cylinder_add(location=(0,1.28,.29),radius=.34,depth=.18,vertices=24); mg=bpy.context.object
mg.rotation_euler=(0,math.radians(90),0)
bm=bmesh.new(); bm.from_mesh(mg.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x< -0.0 and False],context='VERTS')
bm.to_mesh(mg.data); bm.free()
# cut lower half with a boolean cube
cube((0,1.28,-.2),(.4,.5,.3),"body")
cutter=parts.pop(); mg.data.materials.append(M["body"]); b=mg.modifiers.new("b","BOOLEAN"); b.object=cutter; b.operation='DIFFERENCE'
bpy.context.view_layer.objects.active=mg; bpy.ops.object.modifier_apply(modifier=b.name); bpy.data.objects.remove(cutter); mg.scale=(1,1,1); parts.append(mg)
for x in (-.1,.1): cyl((x,1.22,.55),.017,.62,"chrome",rot=(-12,0,0),v=8)
# --- floor / chassis
cube((0,-.1,.28),(.52,1.15,.035),"floor"); cube((0,-.1,.22),(.5,1.1,.03),"steel")
for x in (-.55,.55): cube((x,-.1,.3),(.05,1.15,.06),"body",bev=.01)   # side sills
# --- front cowl (rounded) and apron
def prof(pts,w,m,bev=.07,segs=3):
    me=bpy.data.meshes.new("p"); o=bpy.data.objects.new("p",me); bpy.context.collection.objects.link(o)
    bm=bmesh.new(); vs=[bm.verts.new((-w,y,z)) for y,z in pts]; f=bm.faces.new(vs)
    r=bmesh.ops.extrude_face_region(bm,geom=[f]); mv=[e for e in r['geom'] if isinstance(e,bmesh.types.BMVert)]
    bmesh.ops.translate(bm,vec=(2*w,0,0),verts=mv); bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    o.data.materials.append(M[m]); bv=o.modifiers.new("b","BEVEL"); bv.width=bev; bv.segments=segs; bv.limit_method='ANGLE'; bv.angle_limit=math.radians(25)
    sm=o.modifiers.new("s","SUBSURF"); sm.levels=1; sm.render_levels=1; parts.append(o); return o
prof([(.1,.27),(.1,.9),(.35,1.02),(.8,.98),(1.08,.78),(1.2,.52),(1.12,.3)],.5,"body",.1,3)       # cowl / apron / nose in one rounded piece
prof([(.55,.97),(.55,1.03),(.9,1.03),(.9,.97)],.48,"body",.03,2)                                    # dash top lip
prof([(-1.5,.27),(-1.5,.6),(-1.25,.68),(-.4,.5),(-.4,.27)],.6,"body",.06,2)                       # rear body tub
# windscreen + frame
cube((0,.6,1.3),(.5,.012,.3),"glass",rot=(24,0,0)); glass.append(parts.pop())
for x in (-.52,.52): cyl((x,.6,1.3),.016,.66,"black",rot=(24,0,0),v=8)
cube((0,.5,1.6),(.53,.02,.02),"black"); cube((0,.72,1.0),(.53,.02,.02),"black")
cyl((.2,.62,1.12),.007,.34,"black",rot=(24,0,70),v=6)           # wiper
# headlamp, mirrors, handlebar
sph((0,1.16,.72),(.11,.07,.11),"lamp"); cyl((0,1.1,.72),.12,.04,"chrome",rot=(90,0,0),v=14)
cyl((0,.78,1.0),.017,.84,"chrome",rot=(0,90,0),v=8); cyl((0,.78,.85),.02,.3,"steel",v=8)
for x in (-.42,.42): cyl((x,.78,1.0),.024,.14,"black",rot=(0,90,0),v=8)
for x in (-.55,.55): cyl((x,.55,1.1),.008,.3,"chrome",rot=(-25,0,0),v=6); cube((x*1.05,.5,1.26),(.04,.012,.03),"chrome")
cube((0,.62,.96),(.1,.04,.05),"black")                              # meter / dash
# --- seats
cube((0,.2,.66),(.28,.22,.07),"seat",bev=.02); cube((0,.0,.8),(.26,.04,.14),"seat",bev=.02)         # driver
cube((0,-.78,.68),(.56,.34,.08),"seat",bev=.03); cube((0,-1.12,.96),(.56,.07,.26),"seat",bev=.03)      # passenger bench
# --- rear body + engine cover
cube((0,-1.25,.68),(.42,.2,.28),"body",bev=.02)
for k in range(5): cube((0,-1.46,.54+k*.07),(.3,.012,.018),"black")
cube((0,-1.47,.38),(.17,.012,.055),"white"); cube((-.4,-1.4,.55),(.07,.025,.05),"red"); cube((.4,-1.4,.55),(.07,.025,.05),"red")
# side body panel & foot rail
for x in (-.6,.6): cube((x,-.55,.46),(.03,.55,.15),"body",bev=.01)
# --- roof: curved sheet on 4 pillars
bpy.ops.mesh.primitive_grid_add(x_subdivisions=10,y_subdivisions=10,size=1,location=(0,-.45,0)); rf=bpy.context.object
rf.scale=(1.55,2.0,1); bpy.ops.object.transform_apply(scale=True)
for v in rf.data.vertices:
    x,y=v.co.x,v.co.y; v.co.z = 1.62 - 0.55*(x/.78)**2*.5 - (0.06 if y>.5 else 0) - 0.05*((y+.45)/1)**2
fin(rf,"roof"); sol=rf.modifiers.new("s","SOLIDIFY"); sol.thickness=.03
# canopy skin colour edge
for x in (-.72,.72): 
    cyl((x,.42,1.12),.022,.95,"black",v=8); cyl((x,-1.3,1.1),.022,1.0,"black",v=8)
    cube((x,-.45,1.5),(.02,.9,.03),"black")
# pillar of cowl to roof (front header)
cube((0,.5,1.55),(.78,.03,.035),"roof")
# rear canvas window
cube((0,-1.35,1.18),(.45,.012,.2),"glass"); glass.append(parts.pop())
print("ROOFMAT",[m.name for m in rf.data.materials], rf.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value[:])
# --- join, UV, bake
def join(lst,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in lst:
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
        o.select_set(False)
    for o in lst: o.select_set(True)
    bpy.context.view_layer.objects.active=lst[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return o
body=join(parts,"body"); gl=join(glass,"glass")
bpy.ops.object.shade_smooth()
try: bpy.ops.object.shade_auto_smooth(angle=math.radians(38))
except Exception as e: pass
bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=body; body.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(island_margin=.004,angle_limit=math.radians(66)); bpy.ops.object.mode_set(mode='OBJECT')
print("tris",sum(len(p.vertices)-2 for p in body.data.polygons))
R=512; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=48; sc.cycles.use_denoising=False; sc.render.bake.margin=8
w=bpy.data.worlds.new("w"); w.use_nodes=True; sc.world=w; w.node_tree.nodes["Background"].inputs[0].default_value=(1,1,1,1)
img=bpy.data.images.new("ao",R,R)
for m in body.data.materials:
    nt=m.node_tree; n=nt.nodes.new("ShaderNodeTexImage"); n.image=img; nt.nodes.active=n
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active=body
bpy.ops.mesh.primitive_plane_add(size=12,location=(0,0,-.003)); fl=bpy.context.object; fl.select_set(False)
bpy.context.view_layer.objects.active=body; body.select_set(True)
bpy.ops.object.bake(type='AO')
a=np.empty(R*R*4,dtype=np.float32); img.pixels.foreach_get(a); ao=a.reshape(R,R,4)[...,0]
ao=np.clip(.4+.6*ao,0,1)**(1/2.2)
from PIL import Image
Image.fromarray((ao*255).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM).save(f"{out}/rick_ao_{variant}.jpg",quality=88)
ca=body.data.color_attributes.new("Col","BYTE_COLOR","CORNER")
for p in body.data.polygons:
    c=body.data.materials[p.material_index].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value
    for l in p.loop_indices: ca.data[l].color=(c[0],c[1],c[2],1)
top=max(body.data.polygons,key=lambda q:q.center.z); rq=[q for q in body.data.polygons if abs(q.center.x)<.1 and abs(q.center.y+.45)<.15 and q.center.z>1.3]; print('ROOFQ',[(q.material_index,body.data.materials[q.material_index].name,round(q.center.z,2),[round(c,2) for c in ca.data[q.loop_indices[0]].color]) for q in rq][:6])
print('TOP',top.material_index,[round(c,2) for c in ca.data[top.loop_indices[0]].color],body.data.materials[top.material_index].name, top.center)
for o in (body,gl): o.data.materials.clear(); o.data.materials.append(mat("m_"+o.name,(1,1,1,1),.6))
bpy.data.objects.remove(fl)
bpy.ops.export_scene.gltf(filepath=f"{out}/rick_{variant}.glb",export_format='GLB',export_image_format='NONE')
# preview
bpy.ops.object.light_add(type='SUN'); s=bpy.context.object; s.data.energy=3; s.rotation_euler=(math.radians(50),0,math.radians(-35))
bpy.ops.object.camera_add(location=(4.4,3.8,2.0)); c=bpy.context.object; c.rotation_euler=(math.radians(76),0,math.radians(130)); sc.camera=c
for o in (body,):
    o.data.materials.clear(); m=mat("pv",(1,1,1,1),.5); nt=m.node_tree; vc=nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name="Col"; nt.links.new(vc.outputs[0],nt.nodes["Principled BSDF"].inputs["Base Color"]); o.data.materials.append(m)
gl.data.materials.clear(); gm=mat("pg",(.7,.85,.95,1),.1); gl.data.materials.append(gm)
sc.cycles.samples=24; sc.render.resolution_x=900; sc.render.resolution_y=600; sc.render.filepath=f"{out}/rick_preview_{variant}.png"
bpy.ops.render.render(write_still=True); print("done")
