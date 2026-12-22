import bpy, bmesh, math, sys, numpy as np
out = sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(name, col, rough=.8, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes=True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = col; b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    return m
TARPS=[(.18,.42,.69,1),(.85,.44,.16,1),(.18,.54,.35,1),(.72,.22,.17,1)]
M={k:mat(k,c,r,mt) for k,c,r,mt in [
 ("wood",(.30,.17,.09,1),.9,0),("wood2",(.45,.28,.15,1),.9,0),("tarp",TARPS[0],.9,0),("steel",(.75,.75,.78,1),.4,.8),
 ("blue",(.12,.28,.6,1),.8,0),("glass",(.85,.92,.88,1),.25,0),("soot",(.04,.04,.04,1),.9,0),
 ("cloth",(.92,.82,.5,1),.9,0),("red",(.75,.12,.1,1),.8,0),("green",(.2,.5,.25,1),.8,0),("tea",(.55,.3,.1,1),.4,0),("brass",(.8,.55,.15,1),.4,.8)]}
parts=[]
def fin(o,m,bev=0.0):
    o.data.materials.append(M[m])
    if bev:
        b=o.modifiers.new("b","BEVEL"); b.width=bev; b.segments=2; b.limit_method='ANGLE'
    parts.append(o); return o
def cube(loc,sc_,m,rot=(0,0,0),bev=.015):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.scale=sc_; o.rotation_euler=[math.radians(r) for r in rot]; return fin(o,m,bev)
def cyl(loc,r,h,m,rot=(0,0,0),v=18,bev=0.01,r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(location=loc,radius=r,depth=h,vertices=v)
    else: bpy.ops.mesh.primitive_cone_add(location=loc,radius1=r,radius2=r2,depth=h,vertices=v)
    o=bpy.context.object; o.rotation_euler=[math.radians(a) for a in rot]; return fin(o,m,bev)
def tor(loc,R,r,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(location=loc,major_radius=R,minor_radius=r,major_segments=16,minor_segments=6)
    o=bpy.context.object; o.rotation_euler=[math.radians(a) for a in rot]; return fin(o,m)
# base platform & counter (front is -Y)
cube((0,.1,.08),(1.25,.55,.08),"wood")
cube((0,.1,.5),(1.15,.45,.35),"blue",bev=.02)
for i in range(5): cube((-.92+i*.46,-.355,.5),(.2,.012,.28),"blue" if i%2 else "wood2",bev=.005)   # front panels
cube((0,.1,.88),(1.2,.5,.035),"wood2")                                         # top
cube((0,-.42,.94),(1.2,.03,.05),"wood")                                        # front lip
# posts and frame
for x in (-1.3,1.3):
    for y in (-.9,1.0): cyl((x,y,1.18),.04,2.3,"wood",v=8,bev=0)
for y in (-.9,1.0): cube((0,y,2.28),(1.3,.03,.04),"wood",bev=0)
for x in (-1.3,1.3): cube((x,.05,2.28),(.03,.95,.04),"wood",bev=0)
# sagging tarp (subdivided plane)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=14,y_subdivisions=10,size=1,location=(0,.05,2.36))
t=bpy.context.object; t.scale=(3.1,2.5,1); bpy.ops.object.transform_apply(scale=True)
for v in t.data.vertices:
    v.co.z += math.sin(v.co.x*2.6)*.05 - (v.co.y/2.5)*.22 - .12*(1-(v.co.x/1.55)**2)*(1-(v.co.y/1.25)**2)
fin(t,"tarp"); sol=t.modifiers.new("s","SOLIDIFY"); sol.thickness=.015
# stove, kettle, glasses
cyl((-.7,.0,.97),.2,.1,"steel",v=20); cyl((-.7,.0,.96),.14,.12,"soot",v=20,bev=0)
cyl((-.7,.0,1.17),.19,.3,"steel",v=22,r2=.14)           # kettle body
cyl((-.7,.0,1.34),.11,.04,"steel",v=18); cyl((-.7,.0,1.38),.03,.04,"brass",v=10,bev=0)
cyl((-.5,.0,1.18),.015,.2,"steel",v=8,rot=(0,65,0),r2=.03,bev=0)       # spout
tor((-.9,.0,1.2),.1,.015,"steel",rot=(0,90,0))         # handle
cyl((-.2,.05,1.0),.15,.1,"steel",v=18,r2=.12)           # second pot
for i in range(6):
    cyl((.15+i*.13,.28,.98),.032,.09,"glass",v=12,r2=.04,bev=0)
cyl((.3,.15,1.0),.2,.12,"steel",v=18)                    # tray
for i,m in enumerate(("glass","glass")): cyl((.6+i*.35,-.1,1.07),.12,.26,m,v=14,bev=.008)   # biscuit jars
for i in range(2): cyl((.6+i*.35,-.1,1.22),.125,.03,"red" if i else "brass",v=14,bev=0)
cube((1.0,.3,1.02),(.14,.1,.1),"cloth")                  # rusk box
# shelf at back with bottles
cube((0,.85,1.35),(1.2,.18,.025),"wood"); cube((0,.85,1.85),(1.2,.18,.025),"wood")
for i in range(8):
    cyl((-1.0+i*.28,.85,1.46),.05,.2,"green" if i%2 else "tea",v=10,bev=0)
    cube((-1.0+i*.28,.85,1.95),(.08,.07,.1),"red" if i%3==0 else "cloth",bev=.01)
# hanging snack packets (front)
for i in range(11):
    cube((-1.2+i*.24,-.95,2.1-0.04*(i%3)),(.07,.012,.11),("red","cloth","green","blue")[i%4],rot=(0,0,0),bev=.004)
cube((0,-.95,2.27),(1.3,.004,.004),"soot",bev=0)
# stool
cyl((1.55,-.5,.2),.22,.4,"wood2",v=14,r2=.19); cyl((1.55,-.5,.41),.24,.04,"wood",v=14,bev=.005)
# signboard
cube((0,-.46,.64),(.55,.012,.14),"cloth",bev=.003)
bpy.ops.object.select_all(action='DESELECT')
for o in parts:
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    for md in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=md.name)
    o.select_set(False)
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join(); obj=bpy.context.object; obj.name="chai_stall"
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.shade_smooth(); 
try: bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
except Exception as e: print("autosmooth",e)
bpy.ops.mesh.primitive_plane_add(size=10,location=(0,0,-.002)); fl=bpy.context.object
bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active=obj
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(island_margin=.004,angle_limit=math.radians(66)); bpy.ops.object.mode_set(mode='OBJECT')
print("tris",sum(len(p.vertices)-2 for p in obj.data.polygons),"mats",len(obj.data.materials))
R=1024
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=16; sc.cycles.use_denoising=False
sc.render.bake.margin=6
def bake(kind,img,**kw):
    for m in obj.data.materials:
        nt=m.node_tree; n=nt.nodes.get("T") or nt.nodes.new("ShaderNodeTexImage"); n.name="T"; n.image=img; nt.nodes.active=n
    bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active=obj
    bpy.ops.object.bake(type=kind,**kw)
    a=np.empty(R*R*4,dtype=np.float32); img.pixels.foreach_get(a); return a.reshape(R,R,4)
w=bpy.data.worlds.new("w"); w.use_nodes=True; sc.world=w
w.node_tree.nodes["Background"].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes["Background"].inputs[1].default_value=1
imgA=bpy.data.images.new("ao",R,R); ao=bake('AO',imgA)
tarp=M["tarp"].node_tree.nodes["Principled BSDF"].inputs["Base Color"]
rng=np.random.default_rng(3)
for i,c in enumerate(TARPS):
    tarp.default_value=c
    imgD=bpy.data.images.new("d%d"%i,R,R,alpha=False); d=bake('DIFFUSE',imgD,pass_filter={'COLOR'})
    col=d[...,:3]*(.35+.65*ao[...,:3]); col*= (1+(rng.random((R,R,1))-.5)*.08)   # AO + subtle grain
    col=np.clip(col,0,1)
    from PIL import Image
    Image.fromarray((col*255).astype(np.uint8)).transpose(Image.FLIP_TOP_BOTTOM).save(f"{out}/chai_tarp{i}.jpg",quality=84)
# export geometry only (no textures), single material
for m in list(obj.data.materials): pass
obj.data.materials.clear(); obj.data.materials.append(mat("chai",(1,1,1,1),.8))
bpy.data.objects.remove(fl)
bpy.ops.export_scene.gltf(filepath=out+"/chai_stall.glb",export_format='GLB',export_image_format='NONE',export_materials='EXPORT')
# preview
bpy.ops.object.light_add(type='SUN'); s=bpy.context.object; s.data.energy=3; s.rotation_euler=(math.radians(50),0,math.radians(-30))
bpy.ops.object.camera_add(location=(3.2,-5.2,2.6)); c=bpy.context.object; c.rotation_euler=(math.radians(72),0,math.radians(32)); sc.camera=c
print("done")
