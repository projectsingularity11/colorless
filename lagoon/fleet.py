"""Build the canal fleet. Run from project root with blender -b -P lagoon/fleet.py."""
import bpy, math, json, base64, zlib
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
boats={}
def part(verts,faces,color):
    mesh=bpy.data.meshes.new(color)
    mesh.from_pydata(verts,[],faces)
    bpy.context.collection.objects.link(bpy.data.objects.new(color,mesh))
    mesh.calc_loop_triangles()
    parts.append([color,[[round(100*a) for a in v.co] for v in mesh.vertices],[list(t.vertices) for t in mesh.loop_triangles]])
def loft(ribs,c):
    n=len(ribs[0])
    faces=[list(range(n))[::-1],list(range(len(ribs)*n-n,len(ribs)*n))]
    for r in range(len(ribs)-1):
        for i in range(n):
            j=r*n+i
            k=r*n+(i+1)%n
            faces.append((j,k,k+n,j+n))
    part(sum(ribs,[]),faces,c)
def box(x,y,z,w,d,h,c):
    loft([[(x+a*w/2,Y,z+b*h/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for Y in [y-d/2,y+d/2]],c)
ink='171b36'
gold='f6b752'
red='b42a35'
cream='ffe8b5'
glass='285474'
for ferry in [False,True]:
    parts=[]
    boats['ferry' if ferry else 'gondola']=parts
    L,W=(6.8,1.65) if ferry else (5.2,.79)
    def skin(a,b,width,c):
        ribs=[]
        for i in range(29):
            t=(i-14)/14
            w=W*(1-(t**6 if ferry else t*t))**.63*width+.016
            h=(.17 if ferry else .81)*t**4
            ribs.append([(x*w,t*L,h+z) for x,z in [(-.84,a),(.84,a),(1,b),(-1,b)]])
        loft(ribs,c)
    skin(-.36,.43,1,ink)
    skin(.42,.54,1.035,red if ferry else gold)
    skin(.53,.63,1,cream if ferry else ink)
    if ferry:
        box(0,0,1.04,3.04,10.9,.83,cream)
        box(0,.2,1.85,2.86,10.13,1.26,cream)
        box(0,.2,2.57,3.25,10.71,.15,ink)
        box(0,.2,2.7,3.2,10.61,.14,gold)
        box(0,-1,2.86,1.49,3,.29,cream)
        box(0,-2,3.25,.48,.64,.6,ink)
        box(0,3.54,2.99,2.65,2.97,.51,cream)
        box(0,3.54,3.28,2.83,3.12,.12,ink)
        for i in range(-1,2):
            box(i*.87,5.275,1.94,.75,.06,.82,glass)
            box(i*.87,-4.887,1.94,.75,.06,.82,glass)
            box(i*.87,-4.925,2.14,.75,.045,.047,cream)
        box(0,-5.46,1.16,3.04,.065,.17,gold)
        box(0,-5.79,1.38,2.37,.08,.08,cream)
        for x in [-.99,.99]:
            box(x,-5.52,.94,.16,.23,.69,ink)
            box(x,-5.63,1.23,.19,.1,.17,red)
        for side in [-1,1]:
            for i in range(10):
                box(side*1.442,i-4.25,1.92,.04,.86,.81,glass if i%4 else 'ea865b')
                box(side*1.464,i-4.25,2.18,.04,.86,.045,cream)
            box(side*1.535,0,1.16,.05,10.9,.17,gold)
            for y in [-4.4,-1.6,1.6,4.4]:
                box(side*1.593,y,.82,.19,.24,.97,ink)
            for y in [-5.8,5.8]:
                box(side*1.16,y,1,.09,.09,.82,cream)
        box(0,5.79,1.38,2.37,.08,.08,cream)
    else:
        for y in [-3.1,-2.3,1.64,2.3,3]:
            box(0,y,.67,1.07,.42,.12,'81462b')
        box(0,-.83,.72,1.44,1.26,.21,red)
        box(0,-1.36,1.08,1.4,.15,.66,red)
        for x in [-.61,.61]:
            box(x,-.92,.92,.15,1.12,.18,gold)
            box(x,-1.38,1.32,.13,.18,.5,gold)
        box(0,5.19,1.55,.06,.18,1.27,'cedae1')
        for i in range(6):
            box(0,5.32,1.26+i*.129,.06,.35,.055,'cedae1')
        box(0,5.22,2.2,.09,.61,.17,'cedae1')
        box(0,-5.17,1.47,.08,.08,.92,ink)
        box(.73,2.59,.85,.11,4.28,.09,'a66d3b')
open('lagoon/fleet.b64','wb').write(base64.b64encode(zlib.compress(json.dumps(boats,separators=(',',':')).encode(),9)))
