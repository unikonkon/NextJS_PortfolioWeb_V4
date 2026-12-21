"""Build the four landmarks in Blender. Run offline with blender -b -t 2 -P scripts/build-journey.py."""
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler
from pathlib import Path
from math import sin, cos, pi, atan2, tau
from random import Random

out = Path(__file__).resolve().parents[1] / 'src/assets/expedition.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
rand = Random(81)
bm = bmesh.new()
colors = bm.verts.layers.color.new('Palette')
# Author in Three's right-handed Y-up space, then put the finished model in Blender Z-up.
def solid(vertices, color, pos, rot=(0,0,0)):
    matrix = Matrix.Translation(pos) @ Euler(rot).to_matrix().to_4x4()
    rgba = [int(color[i:i+2],16)/255 for i in (0,2,4)] + [1]
    for v in vertices:
        v.co = matrix @ v.co
        v[colors] = rgba

def box(p, size, color, rot=(0,0,0)):
    vs = bmesh.ops.create_cube(bm, size=1)['verts']
    for v in vs:
        for i in range(3):
            v.co[i] *= size[i]
    solid(vs,color,p,rot)

def cone(p, r, top, h, c, n=8, rot=(0,0,0)):
    vs = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=top, depth=h)['verts']
    for v in vs:
        x,y,z = v.co
        v.co = (x,z,-y)
    solid(vs,c,p,rot)

def rock(p,r,c):
    vs = bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1)['verts']
    for v in vs:
        for i in range(3):
            v.co[i] *= r[i]*rand.uniform(.87,1.13)
    solid(vs,c,p,(0,rand.random()*pi,0))

def finish(name):
    global bm, colors
    mesh = bpy.data.meshes.new(name)
    bm.transform(Matrix.Rotation(pi/2,4,'X'))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    colors = bm.verts.layers.color.new('Palette')

wood, pine, tin, cream, gold = 'AF6040','154942','17434B','FFF1C9','FFA735'
mint,blue,night = '65E7CC','286785','162F42'
def fir(x,z,h,y=0):
    cone((x,y+.22*h,z),.044*h,.032*h,h*.44,'844C36',6)
    for i,c in enumerate(rand.choice([('164E47','22685A','3D8B67'),('164B50','1C6361','39877C'),('21594A','39815D','76AB62')])):
        cone((x,y+(.43+.18*i)*h,z),(.23-.036*i)*h,.013*h,.46*h,c,8,(0,i*.4,0))

# Chapter I — layered basalt, meadow, turquoise stream and footbridge.
for y,r,t,h,c in [(-1.11,2.22,2.98,.52,'263A42'),(-.74,3.0,3.35,.46,'4C4C48'),(-.45,3.34,3.42,.15,'B5784F'),(-.27,3.42,3.5,.23,'69493E'),(-.1,3.51,3.48,.2,'83AB55')]:
    cone((0,y,0),r,t,h,c,16)
for i in range(21):
    a=tau*i/21
    rock((2.64*cos(a),-.91,2.64*sin(a)),(.53,.46+rand.random()*.43,.49),rand.choice(['314449','4B5550','385057','675B4B']))
for z,x,w in [(-1.5,-1.95,.69),(-.45,-1.86,.73),(.52,-1.79,.78),(1.45,-1.8,.9),(2.24,-1.72,1.12),(2.78,-1.76,.95)]:
    box((x,.012,z),(w,.042,1.07),'279EA1',(0,.05,0))
    box((x-.17,.038,z-.15),(.06,.012,.6),'8EEADA')
    for side in [-1,1]:
        rock((x+side*w*.52,.078,z),(.23,.21,.32),'8F927A')
for i in range(7):
    x=-2.1+i*.119
    z=(3.49**2-x*x)**.5
    length=rand.uniform(1.12,1.98)
    box((x,.01-length/2,z),(.14,length,.17),['6ED7D0','25959A','48BEBD'][i%3])
    box((x,.04,z-.23),(.14,.058,.6),'57C9BE')
for k in range(16):
    x = rand.uniform(-2.17,-1.27)
    z = (3.49**2-x*x)**.5
    rock((x,rand.uniform(-.12,.13),z),(.088,.11,.095),'E1FFF0')
    rock((x,rand.uniform(-1.91,-.72),z+.168),(.027,.07,.032),'BFFFF0')
for k in range(8):
    box((-2.33+k*.156,.168,.65),(.14,.12,.73),'D4914D')
for z in [.33,.97]:
    box((-1.8,.51,z),(1.34,.055,.05),wood)
    for x in [-2.4,-1.22]:
        box((x,.31,z),(.09,.61,.09),wood)
        box((x,.64,z),(.11,.065,.11),gold)
for x,z,h in [(-2.66,-1.32,2.95),(-2.96,-.46,1.8),(-2.15,-2.13,2.2),(-1.47,-2.48,3.54),(-.31,-2.86,3.96),(.65,-2.8,3.19),(1.7,-2.25,2.82),(2.54,-1.57,2.3),(2.84,-.65,1.48),(2.98,.35,1.02),(-2.68,1.43,1.3),(-2.98,.97,.9),(2.62,1.56,1.24)]:
    fir(x,z,h)
# Cedar studio, open gable, mullioned glass, copper ridge and photovoltaic roof.
for i in range(6):
    box((0,1.55+i*.18,.165),((.81-i*.101)*2,.19,.09),"DA894F")
box((0,.145,-.55),(2.85,.29,2.78),'663E31')
box((0,.84,-.82),(1.82,1.25,1.89),wood)
box((0,.9,.16),(1.75,1.31,.069),'FFBE63')
for s in [-1,1]:
    box((s*.68,.92,.215),(.37,1.06,.055),'235D68')
    for y in [.61,1.15]:
        box((s*.68,y,.254),(.32,.45,.025),'70C7BC')
    box((s*.83,1.57,-.75),(.147,3.18,2.53),tin,(0,0,s*.52))
    box((s*.83,1.57,.53),(.18,3.27,.15),cream,(0,0,s*.52))
    box((s*.76,1.54,.62),(.056,3.12,.045),wood,(0,0,s*.52))
    for i in range(6):
        box((s*.895,1.62,-1.86+i*.45),(.06,3.16,.044),'2F6366',(0,0,s*.52))
    box((s*.49,.93,.27),(.093,1.32,.13),'754531')
box((0,2.97,-.74),(.22,.16,2.82),gold)
box((0,1.57,.292),(1.72,.12,.125),'804633')
box((0,2.08,.264),(.46,.5,.07),cream)
box((0,2.08,.312),(.36,.4,.07),'FFBC47')
box((0,2.08,.357),(.044,.41,.04),wood)
box((0,.88,.248),(.73,1.24,.09),pine)
box((0,1.1,.306),(.53,.61,.048),gold)
box((.22,.7,.32),(.07,.07,.08),cream)
box((-.61,2.52,-1.38),(.31,1.46,.34),'AD5531')
box((-.61,3.28,-1.38),(.4,.12,.43),night)
for i in range(3):
    box((0,.24-i*.082,.85+i*.17),(1.07+i*.1,.11,.21),'D29563')
for row in range(3):
    for col in range(3):
        box((.62+.29*row,2.22-.505*row,-1.41+col*.59),(.052,.544,.556),blue,(0,0,.52))
for i in range(6):
    box((-.08+i*.087,.018,1.5+i*.321),(.81,.05,.26),'E3C491',(0,.12-i*.045,0))
# Anemometer on its own pivot and a compact field workstation.
cone((1.96,1.72,-.45),.086,.042,3.44,cream)
box((1.96,3.42,-.45),(.19,.21,.42),gold)
box((1.96,.53,.65),(1.13,.08,.55),wood)
for x in [1.5,2.42]:
    box((x,.26,.65),(.09,.52,.47),tin)
box((1.93,.93,.56),(.83,.53,.083),night)
box((1.93,.93,.61),(.75,.45,.03),'114B56')
for i in range(4):
    box((1.79,.79+i*.087,.635),(.22+.1*(i%3),.03,.025),mint if i%2 else gold)
box((1.94,.59,.8),(.5,.038,.16),cream)
for i in range(48):
    a=rand.uniform(-.1,pi)
    r=rand.uniform(2.55,3.22)
    x,z=r*cos(a),r*sin(a)
    if abs(x)<.9 or abs(x+1.8)<.54: continue
    cone((x,.113,z),.076,0,.32,'598C43',4,(0,0,rand.uniform(-.48,.48)))
for i in range(29):
    a=rand.uniform(-.2,pi+.2)
    r=rand.uniform(2.46,3.25)
    x,z=r*cos(a),r*sin(a)
    if abs(x)<.8 or abs(x+1.8)<.55: continue
    rock((x,.13,z),(.3,.24,.33),rand.choice(['4A874E','699937','376F45','95B83E']))
    if i%2: rock((x,.398,z),(.082,.088,.084),rand.choice(['FFF1BD','FFB036','EF7452']))
for i in range(8):
    x,z = [(-1.14,1.71),(1.61,1.64),(-2.67,1.87),(2.4,1.26)][i%4]
    if i<4:
        cone((x,.25,z),.051,.043,.49,tin,6)
        cone((x,.53,z),.086,.078,.164,'FFCF6E')
    else:
        cone((x,.64,z),.12,.032,.084,night)
finish('Studio')
for i in range(3):
    a=tau*i/3
    box((-.55*sin(a),.55*cos(a),0),(.109,1.03,.046),cream,(0,0,a))
    box((-.991*sin(a),.991*cos(a),0),(.114,.15,.049),gold,(0,0,a))
cone((0,0,0),.153,.094,.21,tin,10,(pi/2,0,0))
finish('Rotor')


# Chapter II — alpine observatory with panoramic glazing and radio mast.
for y,r,t,h,c in [(-.32,.33,1.32,.89,'526668'),(.097,1.36,1.36,.096,wood),(.17,1.31,1.3,.08,cream),(.34,.84,.84,.32,tin),(.7,.77,.77,.51,'318798'),(.98,.88,.88,.1,gold),(1.09,.82,.78,.16,cream),(1.27,.79,.69,.26,'D6E8DC'),(1.49,.7,.49,.2,'A2BBC5'),(1.64,.5,.24,.12,'D6E8DC')]:
    cone((0,y,0),r,t,h,c,16)
for i in range(12):
    a=tau*i/12
    box((.774*cos(a),.73,.774*sin(a)),(.058,.5,.071),tin)
    cone((1.23*cos(a),.348,1.23*sin(a)),.025,.025,.33,wood,5)
    box((1.192*cos(a),.5,1.192*sin(a)),(.048,.046,.66),wood,(0,-a,0))
box((0,1.437,.465),(.35,.21,1.08),night,(-.42,0,0))
cone((0,1.6,.98),.19,.14,.49,tin,12,(1.1,0,0))
cone((0,1.73,1.23),.17,.17,.086,gold,12,(1.1,0,0))
cone((-.98,1.25,.14),.05,.017,2.1,tin)
rock((-.98,2.32,.14),(.095,.1,.095),'FF6242')
finish('Observatory')
# Chapter III — four airborne research platforms. Each platform keeps a unique project emblem in Three.
cone((0,-.61,0),.21,.86,.93,'264352',10)
cone((0,-.28,0),.874,.98,.21,wood,10)
cone((0,-.143,0),1,1,.087,mint,10)
cone((0,-.04,0),1.09,1.09,.136,tin,10)
cone((0,.044,0),1.07,1.02,.086,'98B962',10)
cone((0,-.99,0),.24,.34,.31,night,10)
cone((0,-1.19,0),.157,.203,.12,mint,10)
for x,z,h in [(.27,-.35,.78),(.57,-.12,1.14),(.7,.25,.48),(.21,.04,.55)]:
    for dy,r,c in [(0,.17,cream),(.075,.15,blue),(.155,.13,night),(.195,.108,mint)]:
        box((x,h*.5+dy,z),(r*2,h if dy==0 else .09,r*2),c)
    for j in range(3):
        box((x,h*.36+j*.105,z+.175),(.22,.048,.03),tin)
for s in [-1,1]:
    box((s*1.12,-.22,0),(.63,.046,.095),gold)
    cone((s*1.4,-.23,0),.25,.29,.31,cream)
    cone((s*1.4,-.43,0),.195,.22,.11,blue)
    cone((s*1.4,-.53,0),.129,.18,.1,mint)
    cone((s*1.4,-.06,0),.184,.184,.063,tin)
finish('Skyport')
# Chapter IV — paired solar trusses, docking collars, orbital lab and antenna.
for side in (-1,1):
    box((side*1.37,0,0),(2.63,.101,.105),'9FB3C0')
    for k in range(2):
        x=side*(1.08+.87*k)
        box((x,0,0),(.818,1.91,.067),gold)
        for i in range(3):
            for j in range(6):
                box((x+(i-1)*.254,(j-2.5)*.31,0),(.233,.285,.087),('225894','408DCF','243E7E')[(j+i)%3])
    cone((side*.62,0,0),.235,.235,1.03,cream,12,(0,0,pi/2))
    cone((side*.66,0,0),.25,.25,.079,blue,12,(0,0,pi/2))
for y,r,t,h,c in [(-.84,.227,.35,.24,night),(-.67,.35,.365,.102,mint),(-.03,.38,.38,1.22,'E9E9E1'),(.61,.41,.41,.14,gold),(.79,.39,.26,.23,tin),(.98,.2,.12,.16,cream),(1.18,.124,.52,.23,'91B1D1'),(1.31,.53,.54,.057,cream),(1.44,.049,.011,.27,mint)]:
    cone((0,y,0),r,t,h,c,14)
for y in [-.46,.38]:
    cone((0,y,0),.39,.392,.083,blue,14)
for x in [-.21,0,.21]:
    box((x,.16,.34),(.132,.21,.089),night)
finish('OrbitalLab')
bm.free()
# One indexed mesh per landmark, no textures, tangents, normals or animation clips.
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_materials='NONE',
    export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
    export_meshopt_compression_enable=True, export_normals=False, export_texcoords=False, export_animations=False, export_cameras=False)
print(out, out.stat().st_size, 'bytes')
