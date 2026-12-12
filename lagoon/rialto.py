"""Run with blender -b -t 2 -P lagoon/rialto.py"""
import bpy, math, json, base64, zlib
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
parts=[]
def prism(profile,y,width,material):
    n=len(profile)
    verts=[(x,y+dy,z) for dy in [-width/2,width/2] for x,z in profile]
    faces=[list(range(n)),list(reversed(range(n,2*n)))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh=bpy.data.meshes.new('Istrian masonry')
    mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new('Rialto',mesh)
    bpy.context.collection.objects.link(obj)
    mesh.calc_loop_triangles()
    parts.append([material,[[round(100*a) for a in v.co] for v in mesh.vertices],[list(t.vertices) for t in mesh.loop_triangles]])
def span(x,w,lo,hi,y,d,m=0):
    prism([(x-w/2,lo),(x+w/2,lo),(x+w/2,hi),(x-w/2,hi)],y,d,m)
def deck(x):return 9.1-abs(x)*.296
def arch(x):return 7.6-8.8*(x/21)**2
arc=[(x,arch(x)) for x in range(-21,22)]
prism(arc+[(25,-1),(25,deck(25)),(0,9.1),(-25,deck(25)),(-25,-1)],0,19,0)
for side in [-1,1]:
    y=side*9.55
    prism(arc+[(x,z+.46) for x,z in reversed(arc)],y,.32,1)
    for s in [-1,1]:
        for h in [0,1]:
            prism([(x,deck(x)+h+u) for x,u in [(0,0),(25*s,0),(25*s,.18),(0,.18)]],y,.34,1)
        for i in range(39):
            x=s*i*.64
            span(x,.19,deck(x),deck(x)+1.1,y,.22)
        for i in range(6):
            x=s*(4.25+i*3.43)
            z=deck(x)
            a,b=x-1.715,x+1.715
            prism([(a,deck(a)),(b,deck(b)),(b,z+4.4),(a,z+4.4)],side*5,4,0)
            span(x,3.6,z+4.4,z+4.67,side*5,4.5,2)
            span(x,1.45,z+1.3,z+3.35,side*7.04,.1,3)
            span(x,1.76,z+1.2,z+1.4,side*7.1,.29,1)
            span(x,.08,z+1.4,z+3.4,side*7.11,.1)
            for h in [2.06,2.74,3.39]:
                span(x,1.58,z+h,z+h+.07,side*7.11,.13,1)
            for edge in [-.8,.8]:
                span(x+edge,.1,z+1.4,z+3.45,side*7.1,.22,1)
            span(x,2.2,z,z+3.35,side*2.97,.15,3)
        span(2.35*s,.76,8.36,15.6,side*5,4)
    prism([(1.98*cos(t*pi/24),12.45+1.98*sin(t*pi/24)) for t in range(25)]+[(-2.85,12.45),(-2.85,15),(0,16.8),(2.85,15),(2.85,12.45)],side*5,4.2,1)
    prism([(-3,15),(0,16.8),(3,15),(3,15.32),(0,17.12),(-3,15.32)],side*5,4.8,2)
open('lagoon/rialto.b64','wb').write(base64.b64encode(zlib.compress(json.dumps(parts,separators=(',',':')).encode(),9)))
