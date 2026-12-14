"""Run blender -b -P flowers.py from the repository root."""
import bpy as b
from math import sin, cos, pi
import os
b.ops.wm.read_factory_settings(use_empty=True)
palette = dict(petal='ffab09',face='ffda69',bud='58713d',eye='20162b',cream='fffbe9',
               iris='884522',brow='5e3029',glint='ffffff',blush='ed6c48',coat='126072',hem='ffb438',
               scarf='cb1734',boot='482635',leather='9a4a26',strap='672b22')
mats={}
for name,h in palette.items():
    mat=b.data.materials.new(name)
    mat.diffuse_color=[(int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
    mat.roughness=.75
    mats[name]=mat

def finish(m, pos, scale, col, angle=0):
    m.data.materials.append(mats[col])
    m.location=pos
    m.scale=scale
    m.rotation_euler.y=angle
    for f in m.data.polygons:f.use_smooth=True
    return m

def ball(c,x,y,z,w,d,h,a=0):
    b.ops.mesh.primitive_uv_sphere_add(segments=24 if w>.09 else 8, ring_count=16 if w>.09 else 6)
    return finish(b.context.object,(x,y,z),(w,d,h),c,a)

def ring(c,z,r,t,y=0):
    b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=32,minor_segments=8)
    return finish(b.context.object,(0,y,z),(1,.88,1),c)

def box(c,pos,scale,angle=0):
    b.ops.mesh.primitive_cube_add()
    m=finish(b.context.object,pos,scale,c,angle)
    mod=m.modifiers.new('Round seams','BEVEL')
    mod.width=.19
    mod.segments=3
    b.ops.object.modifier_apply(modifier=mod.name)
    return m

def group(name,pivot):
    b.ops.object.select_all(action='DESELECT')
    for m in list(b.context.scene.objects):
        if m.name not in done:
            m.select_set(True)
            b.context.view_layer.objects.active=m
    b.ops.object.join()
    b.ops.object.transform_apply(location=True,rotation=True,scale=True)
    b.context.scene.cursor.location=pivot
    b.ops.object.origin_set(type='ORIGIN_CURSOR')
    b.context.object.name=name
    done.add(name)
done=set()
# Each petal grows from the crown with a shallow crease and a curled tip.
p=ball('petal',0,0,.581,.228,.11,.353)
for v in p.data.vertices:
    x,y,z=v.co
    v.co.x*=1+.24*z
    v.co.z-=.10*max(0,z)**5*cos(x*6)
    v.co.y+=.41*x*x+.56*z*z+.105*cos(x*8)
for a in [-1,1]:
    ball('face',a*.078,.102,.637,.008,.012,.172,a*.25)
    ball('face',a*.119,.097,.638,.007,.01,.132,a*.34)
group('Petal',(0,0,0))
ball('bud',0,0,1.57,.519,.263,.49)
ball('face',0,-.10,1.57,.519,.265,.46)
for i in range(9):
    a=i*2*pi/9
    ball('bud',.24*sin(a),.188,1.57+.24*cos(a),.116,.071,.24,a)
for s in [-1,1]:
    # Malar pads follow the curve of the seed head. Broken pollen crescents at the temples.
    ball('blush',s*.29,-.316,1.486,.078,.018,.037,s*.13)
    for x,z,r in [(.235,1.464,.011),(.281,1.48,.012),(.32,1.497,.009),(.198,1.449,.008)]:
        y=.1+.265*max(0,1-(x/.519)**2-((z-1.57)/.46)**2)**.5
        ball('cream',x*s,-max(y+.008,.334 if x>.26 else y),z,r,.007,r)
    for j in range(13):
        a=.56+j*.156
        r=.442+.016*sin(5*j)
        ball('hem',s*r*sin(a),-.222,1.57+.89*r*cos(a),.014,.018,.027,s*a)
    for j in range(7):
        a=.19+j*.13
        ball('face',s*.427*sin(a),-.218,1.57+.423*cos(a),.028,.036,.046,s*a)

for i in range(48):
    a=i*2*pi/48
    ball('hem',.405*sin(a),.187,1.57+.407*cos(a),.009,.011,.017,a+pi/2)
ball('coat',0,.248,1.57,.143,.062,.143)
for i in range(8):
    a=i*pi/4
    ball('hem',.077*sin(a),.307,1.57+.077*cos(a),.018,.013,.045,a)
ball('cream',0,.323,1.57,.033,.019,.033)
group('Head',(0,0,1.57))
for s in [-1,1]:
    x=s*.165
    ball('cream',x,-.346,1.627,.137,.053,.154)
    ball('eye',x+.012,-.381,1.646,.099,.034,.119)
    ball('iris',x+.012,-.399,1.637,.088,.029,.104)
    ball('eye',x+.017,-.419,1.659,.071,.018,.084)
    ball('glint',x+.048,-.44,1.702,.026,.011,.028)
    ball('glint',x-.022,-.43,1.595,.011,.008,.011)

group('Eyes',(0,-.35,1.63))
for s,name in [(-1,'BrowL'),(1,'BrowR')]:
    for k in range(9):
        u=k/8
        ball('brow',s*(.115+.141*u),-.308+.041*u,1.819+.026*sin(pi*u),.017,.014,.012+.006*sin(pi*u))
    group(name,(s*.18,-.29,1.82))
for j in range(13):
    a=j*pi/12
    ball('eye',.062*cos(a),-.356,1.476-.056*sin(a),.014,.014,.014)
group('Smile',(0,-.356,1.45))
for s,name in [(-1,'Left'),(1,'Right')]:
    ball('bud',s*.146,0,.36,.071,.078,.21)
    group(name,(s*.146,0,.465))
    ball('boot',s*.146,-.061,.107,.118,.19,.093)
    ball('strap',s*.146,.012,.167,.11,.117,.116)
    box('leather',(s*.146,0,.235),(.114,.115,.06))
    box('hem',(s*.146,-.115,.228),(.04,.011,.025))
    for k in range(3):
        box('strap',(s*.146,-.154,.10+.036*k),(.063,.009,.009),s*.11)
    ball('boot',s*.146,-.06,.048,.126,.203,.044)
    ball('leather',s*.146,-.06,.069,.125,.199,.033)
    group(name+'Boot',(s*.146,0,.235))
    ball('coat',s*.316,0,.775,.104,.108,.223,-s*.35)
    ball('bud',s*.392,-.02,.56,.084,.093,.112)
    group(name+'Arm',(s*.27,0,.93))
# Gathered travelling cloak
n=64
rows=[(.32,.407),(.36,.405),(.385,.399),(.44,.38),(.65,.31),(.91,.265),(1.01,.213),(1.065,.112)]
verts=[];faces=[]
for k,(z,r) in enumerate(rows):
    for j in range(n):
        a=j*2*pi/n
        d=r+.029*sin(9*a)*(1-z)
        verts.append((d*sin(a),d*.92*cos(a),z+.021*sin(5*a)*(1-z)))
        if k:
            f=(k-1)*n+j
            g=(k-1)*n+(j+1)%n
            faces.append((f,f+n,g+n,g))
mesh=b.data.meshes.new('Pleats')
mesh.from_pydata(verts,[],faces)
o=b.data.objects.new('Cloak',mesh)
b.context.collection.objects.link(o)
finish(o,(0,0,0),(1,1,1),'coat')
mesh.materials.append(mats['hem'])
for f in mesh.polygons:f.material_index=int(n<=f.index<2*n)
for j in range(16):
    a=j*pi/8
    ball('hem',.376*sin(a),.346*cos(a),.448,.021,.022,.042)
ring('scarf',.976,.245,.082)
ring('scarf',1.043,.243,.058)
ball('hem',0,-.298,.95,.055,.024,.063)
group('Cloak',(0,0,0))
box('strap',(.065,.422,.77),(.035,.032,.31),.697)
box('leather',(0,.495,.599),(.192,.081,.15))
box('strap',(0,.566,.657),(.198,.035,.079))
box('hem',(0,.605,.598),(.032,.01,.04))
for s in [-1,1]:
    box('strap',(s*.127,.588,.614),(.022,.018,.143))
    box('hem',(s*.127,.612,.589),(.029,.008,.026))
    for k in range(4):
        ball('cream',(k*.027+.029)*s,.603,.616,.007,.008,.004)
group('Bag',(0,0,.77))
for s in [-1,1]:
    for k in range(5):
        a=s*(.34+k*.19)
        ball('hem',.362*sin(a),-.345*cos(a),.504+.04*sin(k),.012,.023,.032,a+.47)
    box('strap',(s*.115,-.289,.78),(.025,.023,.218),s*.535)
ball('hem',0,-.335,.624,.071,.023,.071)
ball('coat',0,-.356,.624,.044,.015,.044)
group('Body',(0,0,0))
ball('scarf',.386,.379,.93,.421,.048,.075,.21)
ball('scarf',.29,.405,.896,.303,.03,.068,.395)
group('Ribbon',(0,.325,1))
b.ops.export_scene.gltf(filepath=os.path.abspath('garden/bloom.glb'),export_format='GLB')
