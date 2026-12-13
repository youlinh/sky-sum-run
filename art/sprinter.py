"""Three dimensional running cycle. In Blender run with -b -P art/sprinter.py -- target_directory [frames]."""
import bpy, math, sys, os
from math import pi,sin,cos,radians as rad
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
out=args[0]
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'; s.cycles.samples=48; s.cycles.sample_clamp_indirect=2.0; s.cycles.sample_clamp_direct=7.5
s.cycles.use_denoising=False
s.cycles.max_bounces=3; s.cycles.transparent_max_bounces=2
s.render.film_transparent=True
s.render.resolution_x=384; s.render.resolution_y=488; s.render.resolution_percentage=100
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.file_format='PNG'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('Summit')
s.world.use_nodes=True
wn=s.world.node_tree
env=wn.nodes.new('ShaderNodeTexEnvironment')
env.image=bpy.data.images.load('/usr/share/blender/datafiles/studiolights/world/sunrise.exr')
wn.links.new(env.outputs['Color'],wn.nodes['Background'].inputs['Color'])
wn.nodes['Background'].inputs[1].default_value=.58
def mat(name,c,m,r,em=0):
 a=bpy.data.materials.new(name); a.use_nodes=True
 n=a.node_tree.nodes.get('Principled BSDF')
 n.inputs['Base Color'].default_value=(*c,1)
 n.inputs['Metallic'].default_value=m; n.inputs['Roughness'].default_value=r
 if em: n.inputs['Emission Color'].default_value=(*c,1); n.inputs['Emission Strength'].default_value=em
 return a
white=mat('porcelain',(.88,.94,1),.35,.24)
blue=mat('ion blue',(.015,.085,.57),.45,.26)
navy=mat('midnight blue',(.008,.026,.096),.28,.4)
coal=mat('elastic',(.014,.021,.035),.1,.5)
black=mat('visor',(.007,.014,.027),.7,.13)
gray=mat('titanium',(.12,.16,.21),.8,.29)
silver=mat('silver',(.42,.54,.7),.7,.26)
aqua=mat('photon',(.002,.68,1),.12,.19,3.5)
o=mat('orange',(1,.087,.002),.1,.37,.12)
gold=mat('hem',(1,.32,.018),.15,.4,.25)
def pivot(par,pos=(0,0,0)):
 a=bpy.data.objects.new('joint',None); s.collection.objects.link(a)
 a.parent=par; a.location=pos
 return a
def finish(a,p,pos,ma,rx=0,ry=0,rz=0):
 a.parent=p; a.location=pos; a.rotation_euler=(rad(rx),rad(ry),rad(rz))
 a.data.materials.append(ma)
 for f in a.data.polygons:f.use_smooth=True
 return a
def ball(p,pos,sc,ma,rx=0,ry=0,rz=0):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16)
 a=bpy.context.object; a.scale=sc
 return finish(a,p,pos,ma,rx,ry,rz)
def box(p,pos,sc,ma,round=.006,rx=0,ry=0,rz=0):
 bpy.ops.mesh.primitive_cube_add(size=1); a=bpy.context.object
 for v in a.data.vertices:
  v.co.x*=sc[0];v.co.y*=sc[1];v.co.z*=sc[2]
 if round:
  b=a.modifiers.new('roll','BEVEL'); b.width=round;b.segments=3;b.harden_normals=True
  a.modifiers.new('normals','WEIGHTED_NORMAL')
 return finish(a,p,pos,ma,rx,ry,rz)
def mesh(p,v,f,m):
 d=bpy.data.meshes.new('shell');d.from_pydata(v,[],f); d.update()
 a=bpy.data.objects.new('shell',d);s.collection.objects.link(a)
 return finish(a,p,(0,0,0),m)
def loft(p,sections,m,n=32):
 # z, radius x, radius y, offset y
 v=[];f=[]
 for j,row in enumerate(sections):
  z,x,y,cy,*extra=row
  for k in range(n):
   an=k*2*pi/n
   v.append((x*cos(an)+(extra[0] if extra else 0),cy+y*sin(an),z))
   if j:
    a=(j-1)*n+k;b=(j-1)*n+(k+1)%n
    f.append((a,b,b+n,a+n))
 f+=[tuple(range(n-1,-1,-1)),tuple(range(len(v)-n,len(v)))]
 a=mesh(p,v,f,m)
 return a
def pipe(p,pts,r,ma):
 d=bpy.data.curves.new('edge','CURVE'); d.dimensions='3D'; d.bevel_depth=r;d.bevel_resolution=2;d.use_fill_caps=True
 l=d.splines.new('POLY');l.points.add(len(pts)-1)
 for a,pt in zip(l.points,pts): a.co=(*pt,1)
 a=bpy.data.objects.new('seam',d);s.collection.objects.link(a)
 a.parent=p;d.materials.append(ma)
 return a
root=pivot(None); body=pivot(root,(0,0,.02)); pelvis=pivot(root)
loft(body,[(-.015,.155,.096,0),(.068,.171,.113,.002),(.146,.137,.088,.006),(.23,.149,.096,.01),(.307,.185,.119,.01),(.394,.217,.137,.005),(.46,.23,.123,.008),(.508,.194,.095,.005),(.547,.097,.075,.005)],navy)
loft(pelvis,[(-.105,.094,.067,0),(-.048,.157,.12,-.005),(.018,.176,.126,0),(.098,.152,.105,0)],coal)
loft(body,[(.064,.169,.119,0),(.09,.168,.118,0),(.12,.155,.108,0)],white)
loft(body,[(.096,.168,.119,0),(.104,.164,.117,0)],blue)
box(body,(0,-.115,.09),(.17,.042,.063),gray,.014)
box(body,(0,-.136,.092),(.096,.01,.018),aqua,.004)
for sign in (-1,1):
 ball(body,(sign*.113,-.04,.34),(.093,.086,.16),blue,rx=3,ry=sign*17)
 ball(body,(sign*.143,-.087,.423),(.075,.045,.103),white,rx=-8,ry=-sign*22)
 box(body,(sign*.157,-.131,.431),(.037,.012,.062),blue,.006,ry=-sign*27)
 pipe(body,[(sign*.075,-.118,.477),(sign*.095,-.135,.441),(sign*.109,-.137,.421)],.005,aqua)
 pipe(body,[(sign*.181,-.076,.339),(sign*.13,-.11,.315),(sign*.071,-.117,.233)],.005,o)
 pipe(body,[(sign*.114,-.082,.159),(sign*.162,-.082,.253),(sign*.192,-.086,.33)],.008,gray)
 box(body,(sign*.065,-.116,.331),(.048,.052,.233),black,.021,rx=6,ry=sign*9)
 pipe(body,[(sign*.088,-.14,.371),(sign*.066,-.136,.273),(sign*.049,-.13,.213)],.006,aqua)
box(body,(0,-.118,.316),(.123,.08,.391),gray,.035,rx=5)
box(body,(0,-.156,.329),(.086,.032,.336),black,.015,rx=5)
for j in range(12):
 box(body,(0,-.164-j*.0022,.193+j*.024),(.038+.002*j,.012,.0135),aqua,.003)
ball(body,(0,0,.55),(.08,.075,.085),coal)
head=pivot(body,(0,.02,.565))
ball(head,(0,.008,.116),(.134,.155,.159),white,rx=-8)
ball(head,(0,.046,.12),(.135,.142,.12),black)
ball(head,(0,.004,.126),(.048,.159,.155),blue,rx=-8)
for sg in (-1,1):
 ball(head,(.126*sg,-.023,.1),(.022,.056,.066),navy,rx=-22)
 ball(head,(.14*sg,-.029,.105),(.016,.046,.051),white,rx=-22)
 box(head,(.143*sg,-.06,.1),(.015,.021,.052),o,.007,rx=-15)
 pipe(head,[(sg*.12,-.051,.06),(sg*.087,-.107,.074),(sg*.039,-.14,.08),(0,-.147,.08)],.005,gray)
box(head,(0,-.154,.098),(.069,.008,.013),aqua,.003)
for j in range(4):
 ball(body,(0,-.012,.523+j*.015),(.124+.008*sin(j),.122,.036),o,ry=5*cos(2*j))
legs=[];arms=[]
for sg in (-1,1):
 thigh=pivot(pelvis,(sg*.1,0,0)); shin=pivot(thigh,(0,0,-.459)); foot=pivot(shin,(0,0,-.45))
 legs.append((thigh,shin,foot))
 ball(thigh,(0,-.016,-.028),(.101,.122,.136),navy)
 loft(thigh,[(-.46,.063,.068,.002),(-.4,.076,.081,0),(-.32,.079,.094,-.007),(-.19,.101,.121,0),(-.081,.105,.125,0),(.006,.089,.1,0)],navy)
 loft(thigh,[(-.357,.08,.093,-.001),(-.305,.092,.105,-.002),(-.175,.107,.125,-.002),(-.097,.107,.129,-.004),(-.064,.091,.115,-.005)],blue)
 pipe(thigh,[(sg*.057,-.104,-.098),(sg*.065,-.102,-.175),(sg*.059,-.083,-.292),(sg*.007,-.1,-.34)],.006,o)
 ball(thigh,(sg*.083,0,-.24),(.029,.081,.106),white,rx=9)
 ball(shin,(0,0,-.012),(.073,.077,.106),coal)
 loft(shin,[(-.457,.044,.049,0),(-.39,.051,.055,0),(-.305,.053,.062,-.006),(-.17,.072,.089,-.013),(-.116,.075,.084,-.014),(-.072,.067,.074,-.005)],navy)
 loft(shin,[(-.376,.055,.057,-.001),(-.299,.061,.068,-.007),(-.172,.078,.094,-.012),(-.12,.075,.093,-.012),(-.096,.066,.084,-.01)],white)
 box(shin,(0,-.091,-.205),(.046,.033,.212),gray,.015,rx=-10)
 box(shin,(0,-.111,-.174),(.017,.009,.144),aqua,.004,rx=-10)
 pipe(shin,[(sg*.052,-.086,-.136),(sg*.059,-.07,-.224),(sg*.032,-.056,-.321)],.005,o)
 ball(shin,(0,.052,-.006),(.074,.055,.083),white)
 loft(shin,[(-.444,.053,.059,0),(-.405,.056,.06,0)],blue)
 # Track shoes, layered carbon sole with luminous tread
 box(foot,(0,.064,-.064),(.155,.314,.093),white,.043,rx=3)
 ball(foot,(0,.053,-.021),(.072,.14,.066),blue,rx=-18)
 box(foot,(0,.067,-.103),(.157,.307,.04),black,.02,rx=3)
 box(foot,(0,-.084,-.047),(.136,.038,.081),white,.015)
 box(foot,(0,-.105,-.059),(.104,.01,.029),aqua,.005)
 for j in range(8):
  box(foot,(0,-.062+j*.034,-.128+j*.0017),(.124,.019,.01),gray if j not in (1,5) else aqua,.004,rx=3,rz=7)
 for k in [-1,1]:
  box(foot,(k*.071,.075,-.064),(.012,.22,.023),o,.005,rx=-7)
  box(foot,(k*.06,.058,-.124),(.012,.189,.012),aqua,.004,rx=3)
 # Arms
 arm=pivot(body,(sg*.226,0,.451)); fore=pivot(arm,(0,0,-.309)); hand=pivot(fore,(0,0,-.267));arms.append((arm,fore,hand))
 ball(arm,(0,0,-.044),(.097,.098,.126),blue)
 ball(arm,(sg*.024,-.008,-.024),(.095,.112,.103),white)
 pipe(arm,[(sg*.102,-.061,-.05),(sg*.065,-.105,-.037),(0,-.115,-.025)],.006,o)
 ball(arm,(0,0,-.179),(.073,.081,.143),navy,rx=6)
 ball(arm,(sg*.014,-.023,-.179),(.069,.066,.108),blue,rx=2)
 ball(fore,(0,0,0),(.06,.062,.068),gray)
 loft(fore,[(-.26,.038,.04,0),(-.22,.044,.045,0),(-.143,.057,.066,.002),(-.067,.068,.069,0),(-.02,.06,.063,0)],navy)
 loft(fore,[(-.215,.049,.053,0),(-.12,.065,.071,0),(-.059,.073,.074,0),(-.038,.069,.071,0)],white)
 box(fore,(0,-.064,-.131),(.043,.023,.163),blue,.009,rx=-8)
 box(fore,(0,-.078,-.119),(.018,.012,.115),aqua,.005,rx=-8)
 loft(fore,[(-.256,.045,.047,0),(-.238,.046,.049,0)],o)
 box(hand,(0,0,-.032),(.097,.094,.126),coal,.032)
 ball(hand,(sg*.022,0,-.038),(.042,.057,.056),navy)
 for j in range(4):
  ball(hand,(0,.029,-.079+j*.022),(.051,.033,.015),gray)
 ball(hand,(-sg*.037,-.019,-.02),(.028,.031,.05),black,rx=25)
# Flowing ribbon with two layers
ribbons=[]
for tail in range(2):
 N=38; W=7
 v=[(0,0,0)]*((N+1)*W)
 faces=[(j*W+k,j*W+k+1,j*W+W+1+k,j*W+W+k) for j in range(N) for k in range(W-1)]
 a=mesh(body,v,faces,o);a.data.materials.append(gold)
 for j,f in enumerate(a.data.polygons):
  if j%(W-1)==0:f.material_index=1
 ribbons.append(a)
def setup_cam():
 d=bpy.data.cameras.new('chase'); d.type='ORTHO'; d.ortho_scale=2.26
 a=bpy.data.objects.new('eye',d);s.collection.objects.link(a)
 a.location=(-.055,-6,2.67); a.rotation_euler=(Vector((0,0,.99))-a.location).to_track_quat('-Z','Y').to_euler()
 s.camera=a
 def area(pos,color,energy,size):
  light=bpy.data.lights.new('softbox','AREA');light.energy=energy; light.shape='DISK'; light.size=size;light.color=color
  a=bpy.data.objects.new('key',light);s.collection.objects.link(a)
  a.location=pos;a.rotation_euler=(Vector((0,0,1))-a.location).to_track_quat('-Z','Y').to_euler()
 area((-3,1,3.6),(1,.7,.42),650,2.3)
 area((1.6,-3.2,4.4),(.58,.72,1),160,4.3)
 area((2.3,1.6,2.7),(.72,.88,1),430,2)
setup_cam()
def curve(t,angles):
 u=t%1*len(angles);j=int(u);f=u-j
 a,b,c,d=[angles[i%len(angles)] for i in (j-1,j,j+1,j+2)]
 return rad(.5*(2*b+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f))
def pose(t):
 phase=t*pi*2
 hip=curve(t,[.973,.927,.94,1.016,1.054,1.029]*2)
 root.location=(.028*sin(phase-.3),0,math.degrees(hip))
 pelvis.rotation_euler=(0,.04*sin(phase),.11*cos(phase+.7))
 body.rotation_euler=(-.255+.03*sin(2*phase),.052*sin(phase-1),-.265*cos(phase+.58))
 head.rotation_euler=(.185,-.04*sin(phase-1),.217*cos(phase+.58))
 for i,(th,sh,ft) in enumerate(legs):
  q=t+.5*i;sg=i*2-1
  angle=curve(q,[33,19,2,-15,-24,-24,-10,14,42,60,58,47])
  lower=curve(q,[-6,-27,-34,-34,-56,-93,-115,-110,-74,-44,-18,-2])
  shoe=curve(q,[3,0,-8,-32,-62,-89,-108,-99,-70,-28,-2,12])
  th.rotation_euler=(angle,-sg*.045,sg*.04); sh.rotation_euler=(lower-angle,sg*.075,0);ft.rotation_euler=(shoe-lower,0,-sg*.11)
  a,b,h=arms[i]
  lift=curve(q,[-54,-61,-47,-20,6,36,52,54,39,16,-9,-37])
  a.rotation_euler=(lift+.245,-sg*(.2+.13*cos(phase+i*pi)),sg*.104)
  b.rotation_euler=(curve(q,[77,73,78,92,104,112,110,104,98,96,91,84]),sg*.06,sg*.08)
  h.rotation_euler=(.06,0,0)
 for k,a in enumerate(ribbons):
  for j in range(N+1):
   u=j/N; w=phase*2-10*u+k
   for l in range(W):
    v=(l/(W-1)-.5)
    x=-.062-(.535-.08*k)*u+sin(phase-.5)*.11*u+.046*sin(w)*u
    y=-.085-u*(.55-k*.096)-v*.075*cos(w)
    z=.555-.132*u+.062*sin(w)*u+.04*cos(u*7+v)*u-.083*k*u+v*(.132-.031*k)*(1+.22*sin(w+v*4))
    a.data.vertices[j*W+l].co=(x+v*.037*sin(w),y,z)
  a.data.update()
for i in ([int(x) for x in args[1:]] or range(24)):
 pose(i/24)
 s.render.filepath=os.path.join(out,'p%02d.png'%i)
 bpy.ops.render.render(write_still=True)
