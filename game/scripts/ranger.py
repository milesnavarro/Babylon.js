"""blender -b -t 2 -P scripts/ranger.py — original articulated travelling forester."""
import bpy,math,os
from math import pi,sin,cos
bpy.ops.wm.read_factory_settings(use_empty=True)
materials={}
for key,hex in dict(cloak='195756',edge='cca564',belt='49291f',leather='904727',boot='392422',shirt='576957',gold='f3ba52',linen='e6cd99',pants='29333d',iron='687579',skin='975337',black='1e1821',rust='982e19').items():
    m=bpy.data.materials.new(key);m.diffuse_color=[(int(hex[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1]
    m.roughness=.78
    materials[key]=m
def part(name,loc):
    global base,pieces
    pieces=[];base=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(base);base.location=loc
def shape(col,rings,n=16,fold=0):
    vs=[];fs=[]
    for j,(z,rx,ry,x,y) in enumerate(rings):
        for i in range(n):
            a=2*pi*i/n
            f=1+fold*cos(7*a)
            vs.append((x+rx*cos(a)*f,y+ry*sin(a)*f,z))
            p=j*n+i;q=j*n+(i+1)%n
            if j:fs.append((p-n,q-n,q,p))
    fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    mesh=bpy.data.meshes.new(col);mesh.from_pydata(vs,[],fs);mesh.materials.append(materials[col])
    ob=bpy.data.objects.new(col,mesh);bpy.context.collection.objects.link(ob);ob.parent=base;pieces.append(ob)
def band(c,x,y,z,w,d,h):
    shape(c,[(z-h/2,w,d,x,y),(z+h/2,w,d,x,y)])
def box(c,x,y,z,w,d,h,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob=bpy.context.object;ob.parent=base;ob.location=(x,y,z);ob.scale=(w,d,h);ob.rotation_euler[1]=angle;ob.data.materials.append(materials[c]);pieces.append(ob)
def finish():
    bpy.ops.object.select_all(action='DESELECT')
    for ob in pieces:ob.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join()
part('body',(0,0,0))
shape('shirt',[(.74,.23,.16,0,0),(.98,.163,.121,0,0),(1.28,.244,.14,0,0),(1.4,.21,.105,0,0),(1.47,.092,.08,0,0)])
band('belt',0,0,.966,.198,.147,.093);box('gold',0,.15,.967,.075,.014,.054)
for sign in [-1,1]:
    box('leather',.189*sign,.05,.92,.109,.114,.144)
    box('edge',.189*sign,.11,.937,.018,.012,.021)
shape('cloak',[(.57,.267,.065,0,-.21),(.9,.235,.082,0,-.17),(1.32,.231,.115,0,-.09),(1.45,.12,.10,0,0)],28,.085)
shape('edge',[(.59,.268,.068,0,-.21),(.607,.269,.069,0,-.208)],28,.085)
shape('cloak',[(1.278,.313,.176,0,-.01),(1.39,.278,.17,0,-.02),(1.495,.121,.109,0,0)],24,.041)
band('rust',0,0,1.462,.176,.161,.088)
shape('cloak',[(1.48,.16,.149,0,-.02),(1.68,.155,.158,0,0),(1.78,.116,.119,0,-.035),(1.83,.056,.068,0,-.088),(1.81,.02,.021,0,-.16)])
band('black',0,.116,1.605,.122,.077,.194);band('skin',0,.15,1.57,.081,.049,.112)
band('rust',0,.147,1.526,.115,.069,.079)
box('leather',0,-.219,1.15,.303,.15,.328)
box('belt',0,-.292,1.218,.318,.05,.122)
for x in [-.09,.09]:
    box('belt',x,-.3,1.15,.029,.033,.315)
    box('gold',x,-.32,1.133,.032,.013,.034)
box('gold',0,-.322,1.211,.053,.008,.053,pi/4)
# rolled blanket
bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.083,depth=.414)
ob=bpy.context.object;ob.parent=base;ob.location=(0,-.237,1.347);ob.rotation_euler[1]=pi/2;ob.data.materials.append(materials['linen']);pieces.append(ob)
for x in [-.114,.114]:box('belt',x,-.238,1.35,.029,.161,.162)
finish()
for s in [-1,1]:
    part('leg'+str(s),(.103*s,0,.838))
    shape('pants',[(-.657,.065,.067,0,0),(-.33,.073,.089,0,.013),(-.137,.093,.091,0,0),(0,.101,.105,0,0)])
    shape('boot',[(-.829,.078,.135,0,.045),(-.757,.079,.129,0,.05),(-.695,.068,.073,0,0),(-.428,.084,.086,0,0)])
    band('leather',0,0,-.432,.091,.092,.064);band('belt',0,0,-.661,.076,.082,.033);band('black',0,.044,-.815,.081,.14,.043)
    finish()
    part('arm'+str(s),(.242*s,0,1.353))
    shape('shirt',[(-.495,.052,.053,s*.056,.04),(-.25,.071,.074,s*.053,0),(-.09,.099,.106,s*.025,0),(.031,.078,.088,0,0)])
    band('leather',s*.057,.042,-.418,.069,.078,.214)
    for z in [-.49,-.33]:band('edge',s*.055,.042,z,.072,.079,.014)
    band('boot',s*.058,.063,-.58,.055,.068,.153)
    finish()
# One vertex-coloured primitive per articulated segment.
for ob in bpy.context.scene.objects:
    if ob.type!="MESH": continue
    mesh=ob.data; layer=mesh.color_attributes.new(name="Color",type="BYTE_COLOR",domain="CORNER")
    for face in mesh.polygons:
        for index in face.loop_indices: layer.data[index].color=mesh.materials[face.material_index].diffuse_color
    mesh.materials.clear()
out=os.path.abspath('public/land/forester.glb')
print('Triangles',sum(len(p.vertices)-2 for o in bpy.context.scene.objects if o.type=='MESH' for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=False)
