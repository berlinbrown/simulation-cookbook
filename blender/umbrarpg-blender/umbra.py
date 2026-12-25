"""Umbra • The Drowned Crown. Run with Blender 5.3 in background mode."""
import bpy as b, math, random, os, sys, numpy as np
from math import sin,cos,pi,sqrt,atan2
from mathutils import Vector as V, Matrix, Euler
from random import uniform as R, choice as pick
random.seed(71)
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
D=b.data
tau=2*pi
Z=V((0,0,1))
def obj(name,data):
 o=D.objects.new(name,data);S.collection.objects.link(o);return o
def node(t,n,**args):
 a=t.nodes.new(n)
 for k,v in args.items():setattr(a,k,v)
 return a
def wire(t,a,i,c,j):t.links.new(a.outputs[i],c.inputs[j])
def color(h):return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def mat(name,h,rough=.75,freq=0,strength=0,metal=0):
 m=D.materials.new(name);m.use_nodes=True;t=m.node_tree;p=t.nodes.get('Principled BSDF')
 c=color(h);m.diffuse_color=c;p.inputs[0].default_value=c;p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if strength:
  p.inputs['Emission Color'].default_value=c;p.inputs['Emission Strength'].default_value=strength
 if freq:
  a=node(t,'ShaderNodeTexCoord');n=node(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=freq;n.inputs['Detail'].default_value=5
  if 'Oak' in name:
   v=node(t,'ShaderNodeVectorMath',operation='MULTIPLY');v.inputs[1].default_value=(3,3,.45);wire(t,a,'Object',v,0);wire(t,v,0,n,0)
  else:wire(t,a,'Object',n,0)
  r=node(t,'ShaderNodeValToRGB')
  for el,f,q in zip(r.color_ramp.elements,[.13,1.55],[.32,.66]):el.position=q;el.color=tuple(i*f for i in c[:3])+(1,)
  u=node(t,'ShaderNodeBump');u.inputs['Strength'].default_value=.55;u.inputs['Distance'].default_value=.065
  wire(t,n,0,r,0);wire(t,r,0,p,0);wire(t,n,0,u,'Height');wire(t,u,0,p,'Normal')
 return m
def palette(name,s,*a):return [mat(name,h,*a) for h in s.split()]
rock=palette('Schist','655e58 585459 857969 726863 49454a',.7,3)
pave=palette('Rain polished setts','756a60 625959 585356 85766a 514e51',.31,5)
slate=palette('Shakes','474455 373747 555265 674942 4c4046',.56,6)
oak,wood,light=palette('Oak','40241a 694131 966442',.62,5)
plaster=palette('Limewash','d6b889 b4825a 967562 d6c5ab',.86,1.6)
iron=mat('Forged','28232a',.34,0,0,.65);gold=mat('Brass','d59840',.27,0,0,.65)
soil=mat('Silt','493a33',.85,3);moss=mat('Moor','4c502c',.9,2)
leaf=palette('Sedge','686428 82823b a07931 444d23 334129 9e4622 d48a26')
fir=palette('Pine','162c2a 203630 283c2c')
red=mat('Oxblood','992425',.8,4)
fire=mat('Candle','ff8c32',.4,0,9);hot=mat('Honey','ffbd54',.5,0,18)
glass=palette('Amber','ff7c26 ff9e32 e85718',.3,0,4)
O=V();A=Matrix.Identity(3)
def local(p):return O+A@V(p)
def reset(p=(0,0,0),angle=0):
 global O,A
 O=V(p);A=Matrix.Rotation(angle,3,'Z')
vs=[];fs=[];ids=[];ms={}
def geo(v,f,m):
 k=len(vs);vs.extend(map(local,v));fs.extend([tuple(i+k for i in face) for face in f]);ids.extend([ms.setdefault(m,len(ms))]*len(f))
def flush(name,bevel=0):
 me=D.meshes.new(name);me.from_pydata(vs,[],fs)
 for m in ms:me.materials.append(m)
 me.polygons.foreach_set('material_index',ids);me.update();o=obj(name,me)
 if bevel:
  mod=o.modifiers.new('Worn arrises','BEVEL');mod.width=bevel;mod.segments=1;mod.harden_normals=True
 vs.clear();fs.clear();ids.clear();ms.clear();return o
cube=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def box(p,d,m,r=None):
 x,y,z=[j*.5 for j in d];v=[(a*x,b*y,c*z) for a,b,c in cube]
 if r:
  q=Euler(r).to_matrix() if type(r)==tuple else r;v=[q@V(i) for i in v]
 geo([V(p)+V(i) for i in v],faces,m)
def beam(a,c,w,m,h=None):
 d=V(c)-V(a);box((V(a)+V(c))/2,(w,h or w,d.length),m,d.to_track_quat('Z','Y').to_matrix())
def tube(a,c,r,m,r2=None,n=9):
 d=V(c)-V(a);q=d.to_track_quat('Z','Y').to_matrix()
 v=[V(p)+q@V((l*cos(t*tau/n),l*sin(t*tau/n),0)) for p,l in [(a,r),(c,r if r2==None else r2)] for t in range(n)]
 geo(v,[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
def ball(p,d,m,j=0,n=8):
 v=[];f=[]
 for k in range(5):
  a=(k-2)*pi/4
  for i in range(n):
   t=tau*(i+.25*(k%2))/n;v.append(V(p)+V((d[0]*cos(t)*cos(a),d[1]*sin(t)*cos(a),d[2]*sin(a)))*R(1-j,1+j))
   if k:
    l=(k-1)*n+i;h=(k-1)*n+(i+1)%n;f.append((l,h,h+n,l+n))
 geo(v,f,m)
def lamp(p,power,r=.4):
 d=D.lights.new('Hearth','POINT');d.energy=power;d.color=(1,.31,.065);d.shadow_soft_size=r;obj('Hearth',d).location=local(p)
def lantern(x,y,z,power=55):
 tube((x,y,z-.18),(x,y,z+.17),.117,hot,.15,6)
 for i in range(4):
  t=tau*i/4;beam((x+.12*cos(t),y+.12*sin(t),z-.19),(x+.15*cos(t),y+.15*sin(t),z+.18),.026,iron)
 for a in [-1,1]:tube((x,y,z+a*.17),(x,y,z+a*.31),.211,iron,.055,6)
 if power:lamp((x,y,z),power)
def window(x,y,z,w=1,h=1.4):
 box((x,y,z),(w+.22,.16,h+.24),oak)
 for a in [-1,1]:
  for k in [-1,1]:box((x+w*.25*a,y-.093,z+k*h*.25),(w*.47,.04,h*.47),pick(glass))
 for a in [-1,1]:
  box((x,y-.11,z+a*(h*.5+.07)),(w+.44,.3,.11),wood)
  for i in range(-2,3):
   f=.25*i;g=.5-abs(f)
   beam((x+w*(f-g),y-.126,z-a*h*g),(x+w*(f+g),y-.126,z+a*h*g),.019,iron)
 for i in [-1,0,1]:box((x+i*w*.5,y-.143,z),(.064,.085,h),oak)
def house(pos,angle,w,l,floors=2,hero=False):
 reset(pos,angle);a=w/2;h=2.85*floors;rise=a*1.32;c=pick(plaster)
 box((0,l/2,h/2),(w,l,h),c)
 for y in (0,l):
  geo([(-a,y,h),(a,y,h),(0,y,h+rise)],[(0,1,2),(2,1,0)],c)
 for side in [-1,1]:
  for i in range(5):
   for j in range(int(l)):box((side*a,j+.5,i*.25),(.27,.97,.23),pick(rock))
  for y in range(0,int(l)+1,2):box((side*a,y,h/2),(.24,.22,h+.25),oak)
  for k in range(floors+1):box((side*a,l/2,2.85*k),(.32,l+.35,.24),oak)
 for i in range(4):
  for j in range(9):box((w*((j+.5)/9-.5),-.05,.125+i*.25),(w/9-.02,.28,.238),pick(rock))
 for k in range(floors+1):box((0,-.11,2.85*k),(w+.44,.32,.24),oak)
 for j in range(-3,4):
  x=a*j/3
  if j:box((x,-.105,h/2),(.18,.24,h),oak)
  u=rise*(1-abs(j)/3)
  if u:box((x,-.095,h+u/2),(.14,.22,u),wood)
 for s in [-1,1]:
  beam((0,-.2,h+rise),(s*a,-.2,h),.24,oak)
  for k in range(floors):
   beam((s*a,-.19,k*2.85+1.6),(s*(a-.86),-.19,k*2.85+2.78),.145,wood)
   window(s*a*.66,-.21,k*2.85+1.56,w*.18)
  for y in (0,l):beam((0,y-.32,h+rise+.14),(s*(a+.5),y-.32,h-.53),.29,oak)
 window(0,-.23,h+rise*.34,.84,1.22)
 if floors>1:window(0,-.23,4.37,1.14,1.57)
 for i in range(9):
  x=(i-4)*.165;u=1.65+sqrt(.76**2-x*x);box((x,-.22,u/2),(.158,.14,u),wood if i%3 else light)
 for i in range(13):
  t=pi*(i+.5)/13;box((.872*cos(t),-.28,1.65+.872*sin(t)),(.22,.35,.19),pick(rock),(0,-t,0))
 for s in [-1,1]:
  box((s*.847,-.26,.82),(.196,.33,1.65),oak)
  lantern(s*1.14,-.56,2.01,90 if hero else 16)
 for z in [.38,1.46]:box((0,-.31,z),(1.47,.05,.084),iron)
 ball((.5,-.39,1),(.078,)*3,gold)
 for k in range(2):box((0,-.47-k*.26,.13-k*.085),(2.35,.59,.22),pick(rock))
 if hero:
  for x in [-a+.24,a-.24]:
   box((x,-1.24,1.42),(.24,.24,2.9),wood)
   beam((x,-1.24,1.86),(x*.73,-1.24,2.74),.175,oak)
  box((0,-.77,2.83),(w,1.8,.2),wood)
  for i in range(25):box(((i-12)*w/25,-1.6,3.34),(.081,.084,.98),wood)
  for z in [3,3.82]:box((0,-1.6,z),(w,.15,.14),light)
  for i in range(9):lantern((i-4)*.76,-1.76,2.51-.41*cos((i-4)*.37),23)
 # chimney
 x=a*.54;y=l*.31
 box((x,y,h+rise*.49),(1,.94,rise+1.48),rock[1])
 for k in range(4):box((x,y,h+rise+.51+k*.13),(1.21,.99,.105),rock[k])
 if hero:
  global stack
  stack=local((x,y,h+rise+1))
 flush('The Drowned Crown' if hero else 'Guild house',.023)
 for side in [-1,1]:
  r=atan2(rise,a);q=(0,r*side,0);length=(a+.54)/cos(r)
  box((side*(a+.54)/2,l/2,h+rise-length*sin(r)/2),(length,l+1,.18),oak,q)
  rows=int(length/.34)
  for k in range(rows):
   d=(k+.55)*length/rows
   for j in range(int((l+1)/.32)):
    box((side*(d*cos(r)+.105),-.39+j*.32+.16*(k%2),h+rise-d*sin(r)+R(.05,.09)),(.49,.309,.069),pick(slate),(0,side*(r+.107),R(-.025,.025)))
  beam((0,-.59,h+rise+.22),(side*(a+.62),-.59,h-.58),.216,wood)
 tube((0,-.8,h+rise+.18),(0,l+.7,h+rise+.18),.175,wood)
 flush('Overlapping shakes',.009)
 for s in [-1,1]:
  reset(pos,angle);origin=local((s*a,l/2,0));reset(origin,angle+s*pi/2)
  for j in range(int(l/2)):
   for k in range(floors):window(-l/2+1+j*2,-.1,1.63+k*2.85,.87,1.27)
 flush('Leaded lights',.012);reset()
house((-7.5,2,0),.33,7.6,8,2,True)
for p,angle,w,l,f in [((-7,12,0),.24,6,6,2),((-5.9,21,0),.2,5,6,2),((-12,18,0),0,6,8,3),((13,5,0),-.42,6,6,2),((14,16,0),-.12,7,6,1),((12,24,0),-.21,5,6,1),((-1,32,0),0,5,6,1),((-5,31,0),.15,6,6,3),((-12,-8,0),.85,6,6,2)]:house(p,angle,w,l,f)
def bank(y):return 1.88+.43*sin(y*.29)
def road(y):return -1+.64*sin(.26*y)
box((-13.5,6,-.69),(30,54,1.35),soil);box((22,8,-.69),(25,55,1.37),moss)
for j in range(170):
 y=-14+j*.259
 for i in range(-6,7):
  x=road(y)+.4*i+.19*(j%2)+R(-.025,.025)
  if x>bank(y)-.17:continue
  box((x,y,R(-.061,-.032)),(R(.36,.4),R(.225,.258),.182),pick(pave),(R(-.065,.065),R(-.065,.065),R(-.065,.065)))
flush('Old causeway',.036)
for i in range(115):
 y=-15+i*.4
 for s,x in [(1,bank(y)),(-1,9.52+.31*sin(y*.57))]:
  box((x-s*.68,y,-.67),(1.48,.43,1.31),soil)
  for j in range(3):box((x,y,-.86+j*.36),(.53,.398,.355),pick(rock),(0,R(-.12,.12),0))
  if R(0,1)<.64:ball((x+s*.36,y,-.81),(.55,.55,R(.28,.73)),pick(rock),.29)
flush('River wall',.035)
water=mat('Blackwater','163337',.098,0,0,.33)
t=water.node_tree;p=t.nodes.get('Principled BSDF')
a=node(t,'ShaderNodeTexCoord');v=node(t,'ShaderNodeVectorMath',operation='MULTIPLY');v.inputs[1].default_value=(.84,3.6,1)
u=node(t,'ShaderNodeVectorMath',operation='ADD')
wire(t,a,'Object',v,0);wire(t,v,0,u,0)
n=node(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=1.85;n.inputs['Detail'].default_value=5;wire(t,u,0,n,0)
bump=node(t,'ShaderNodeBump');bump.inputs['Strength'].default_value=.32;bump.inputs['Distance'].default_value=.073
wire(t,n,0,bump,'Height');wire(t,bump,0,p,'Normal')
u.inputs[1].driver_add('default_value',1).driver.expression='frame*.055'
box((5,7,-.8),(12,57,.22),water);flush('River')
def deck(x):return .095+.95*sin(pi*(x-.1)/11)
for i in range(33):
 x=.1+(i+.5)/3;z=deck(x);r=(0,-.266*cos(pi*(x-.1)/11),0)
 box((x,11,z-.19),(.36,3,.38),pick(rock),r)
 for y in [9.55,12.45]:
  box((x,y,z+.28),(.331,.37,.59),pick(rock),r);box((x,y,z+.6),(.33,.47,.147),rock[2],r)
for i in range(31):
 t=(i+.5)*pi/31
 box((5.6+4.04*cos(t),11,-.95+1.41*sin(t)),(.46,3.13,.59),pick(rock),(0,atan2(1.41*cos(t),4.04*sin(t)),0))
for x in [1.7,9.5]:
 box((x,11,-.42),(1.45,3.4,1.65),rock[0])
 for y in [9.5,12.5]:
  box((x,y,.83),(.69,.68,1.38),rock[1]);box((x,y,1.56),(.89,.82,.18),rock[2]);lantern(x,y,1.98,130)
flush('Pilgrim bridge',.031)
# distant ridge lines
for layer in range(3):
 y=48+layer*37
 for i in range(-16,17):
  x=i*y*.074;h=y*(.12+.067*layer+.061*sin(i+layer)+R(-.056,.09)-.23*math.exp(-((i-4)/4)**2))
  ball((x,y+R(-3,3),-4),(y*.16,y*.139,h+4),rock[1],.29,11)
flush('Fells')
ball((-10,44,0),(12,9,7.5),rock[0],.24,14)
for x,y,z,r in [(-11,43,21,2.4),(-7,41,15,1.7),(-15,40,16,1.6),(-4,46,13,1.2),(-10,38,12,1.63)]:
 tube((x,y,1),(x,y,z),r*1.15,rock[1],r,12)
 for k in [z,z-1,z-5]:tube((x,y,k-.4),(x,y,k),r*1.09,rock[2],r*1.13,12)
 for j in range(12):
  t=tau*j/12
  if R(0,1)<.8:box((x+r*cos(t),y+r*sin(t),z+.4),(.6,r*.29,R(.7,1.56)),rock[1],(0,0,t))
  box((x+r*cos(t),y+r*sin(t),z-3),(.12,.29,1.79),iron,(0,0,t))
 if x in [-15,-7]:tube((x,y,z),(x,y,z+6),r*1.2,slate[0],.04)
flush('Watch ruins')
def pine(x,y,z,h):
 tube((x,y,z),(x,y,z+h),h*.024,oak,.01,6)
 for j in range(10):
  u=j*.073+.19;r=h*(1-u)*.24
  v=[(x,y,z+(u+.22)*h)]+[(x+cos(i*2.4)*r*f,y+sin(i*2.4)*r*f,z+h*(u+R(-.07,.08))) for i in range(10) for f in [R(.55,1.25)]]
  geo(v,[(0,i+1,(i+3)%10+1) for i in range(10)],pick(fir))
for i in range(310):
 x=pick([-1,1])*R(11,45);y=R(0,50)
 if y<25 and abs(x)<17:continue
 pine(x,y,0,R(5,19))
for i in range(60):pine(R(-21,20),R(33,40),0,R(4,11))
flush('Firwood')
exec(open("details.py").read())
exec(open("render.py").read())
