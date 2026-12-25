# Wind in the sedges
for i in range(3200):
 y=R(-14,26);x=pick([R(1.01,bank(y)+.21),R(-6,road(y)-2.26),R(9.17,11.8)])
 if abs(y-11)<1.63 or (abs(x-road(y))<2.29 and x<bank(y)-.28):continue
 z=0;h=R(.13,.59)
 for j in range(11):
  t=R(0,tau);l=R(.5,1.3)*h;v=V((cos(t),sin(t),0));w=V((-sin(t),cos(t),0))*.022;p=V((x,y,z))+v*R(0,.16);u=p+Z*l*.61+v*l*.21
  geo([p-w,p+w,u+w*.59,u-w*.59,p+Z*l*.9+v*l*.67],[(0,1,2,3),(3,2,4)],pick(leaf[:5]))
 if i%6==0:
  tube((x,y,0),(x,y,h),.008,leaf[0],.005,4)
  for s in range(5):ball((x+R(-.04,.04),y+R(-.04,.04),h+R(-.05,.06)),(.027,.027,.041),leaf[6],.2,4)
def wind(o,size):
 o.shape_key_add(name='Rest');k=o.shape_key_add(name='Breeze');k.slider_min=-1
 for v in k.data:
  x,y,z=v.co;v.co.x+=size*min(1,max(0,z*2))*sin(y*1.3+x*.6)
 k.driver_add('value').driver.expression='0.68*sin(frame*.107)+.31*sin(frame*.181)'
wind(flush('Reeds and yarrow'),.084)
for i in range(900):
 x=R(-5,2);y=R(-14,22)
 if R(0,1)<.82 and abs(x-road(y))<1.75:continue
 t=R(0,tau);p=V((x,y,.069 if abs(x-road(y))<2.52 else .021));v=V((cos(t),sin(t),0))*.083;w=V((-v.y,v.x,0))*.52
 geo([p-v,p+w,p+v,p-w,p+Z*.024],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],pick(leaf[2:]))
flush('Leaf litter')
def tree(x,y,h):
 def branch(a,d,r,k):
  c=a+d;tube(a,c,r,wood if k<2 else oak,r*.55,7)
  if k:
   for j in range(4):
    t=j*1.57+R(0,1.5);l=h*.083*k
    branch(c,d*.38+V((l*cos(t),l*sin(t),R(-.35,.83)*l)),r*.56,k-1)
  else:
   m=pick(leaf[2:])
   for j in range(94):
    p=c+V((R(-1,1),R(-1,1),R(-.6,.62)));u=V((R(-.25,.25),R(-.25,.25),R(-.16,.14)));w=V((-u.y,u.x,.093))*.6
    geo([p-u,p+w,p+u,p-w,p+Z*.068],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],pick([m,m,leaf[5],leaf[6]]))
 branch(V((x,y,-.34)),V((.14,.22,h*.49)),h*.065,3)
for x,y,h in [(10.6,-1,8),(11,15,8),(-9,-7,6),(-4.8,10,5),(10,21,5),(-8,22,9),(13,1,7)]:tree(x,y,h)
wind(flush('Copper beech'),.065)
for y in [-10,-6,-2,2,6,9]:
 x=bank(y)-.19
 tube((x,y,-.3),(x,y,1.1),.117,wood)
 for z in [.8,1]:tube((x,y,z),(x,y,z+.083),.134,iron)
 if y in [-6,2,9]:lantern(x,y,1.41,110)
 if y==9:continue
 for j in range(10):
  def rope(i):
   a=i*.1;return (x+(bank(min(y+4,9))-bank(y))*a,y+min(4,9-y)*a,.89-.33*sin(pi*a))
  tube(rope(j),rope(j+1),.033,light,.033,6)
flush('Quay',.01)
# The mill wheel and its paddles
reset()
for i in range(20):
 t=i*tau/20
 def rim(x,t,r):return (x,r*cos(t),r*sin(t))
 for x in [-.43,.43]:
  beam(rim(x,t,1.85),rim(x,t+tau/20,1.85),.18,wood)
  if i%2==0:beam((x,0,0),rim(x,t,1.85),.13,oak)
 box(rim(0,t,1.94),(1.13,.41,.105),light,(t,0,0))
tube((-1,0,0),(3,0,0),.241,wood)
wheel=flush('Waterwheel',.017);wheel.location=(9.16,6.1,1.21);wheel.driver_add('rotation_euler',0).driver.expression='-frame*.006'
for x,y in [(-4.6,-1),(-4.2,-1.6),(-5.3,-1.3),(-3.5,4),(1,7.5),(-4.34,4)]:
 tube((x,y,0),(x,y,.52),.32,wood,.39,16);tube((x,y,.52),(x,y,1.03),.39,wood,.32,16)
 for z in [.09,.33,.69,.91]:
  r=.344+.07*min(z,1-z);tube((x,y,z),(x,y,z+.05),r,iron,r,16)
 tube((x,y,1.03),(x,y,1.05),.304,light,.304,16)
flush('Ale casks',.009)
# hanging emblem
beam((-4.05,.9,4.32),(-2.22,.9,4.32),.13,oak)
beam((-4.05,.9,3.62),(-3.28,.9,4.32),.11,wood)
for x in [-3.28,-2.62]:tube((x,.9,4.31),(x,.9,3.66),.023,iron)
for r,y,m in [(.636,.9,gold),(.577,.84,oak)]:tube((-2.95,y,3.37),(-2.95,y-.095,3.37),r,m,r,12)
for i in [-1,0,1]:
 x=-2.95+i*.234;beam((x,.72,3.23),(x+.096*i,.72,3.65-.07*abs(i)),.081,gold);ball((x+.096*i,.72,3.65-.07*abs(i)),(.058,)*3,gold)
box((-2.95,.72,3.21),(.56,.06,.103),gold)
flush('Gilded crown',.012)
# Wayfarers
skin=mat('Skin','b97752');teal=mat('Wool','1e5359',.9,8);indigo=mat('Mantle','403055',.9,7)
def walker(x,y,angle,m,period,phase):
 root=obj('Pilgrim',None);root.rotation_euler.z=angle
 def part(name,parent,p):
  o=flush(name);o.parent=parent;o.location=p;return o
 tube((0,0,-.24),(0,0,.21),.256,m,.16,12);tube((0,0,.14),(0,0,.48),.158,m,.226,12)
 tube((0,0,.086),(0,0,.17),.187,oak);ball((0,.176,.133),(.057,.021,.051),gold)
 ball((.215,-.02,.073),(.091,.102,.121),wood)
 ball((0,0,.49),(.292,.224,.133),m);ball((0,-.026,.675),(.18,.173,.217),m)
 ball((0,.098,.671),(.119,.105,.149),skin);ball((0,.188,.668),(.03,.043,.046),skin)
 ball((0,.068,.792),(.167,.175,.096),m)
 for s in [-1,1]:ball((s*.048,.188,.692),(.017,.014,.013),oak)
 ball((0,.205,.47),(.046,.03,.046),gold)
 for j in range(11):
  a=(j-5)*.04;tube((a*.7,-.13,.52),(a*1.43,-.307+.045*sin(j*3),-.38+.06*cos(j)),.059,m,.079,7)
 body=part('Hood and travelling cloak',root,(0,0,.93))
 for s in [-1,1]:
  tube((0,0,0),(0,0,-.404),.107,oak,.075)
  leg=part('Thigh',body,(s*.109,0,0))
  tube((0,0,0),(0,0,-.404),.085,wood,.064)
  tube((0,0,-.051),(0,0,-.111),.098,oak)
  ball((0,.057,-.415),(.09,.163,.073),oak)
  shin=part('Boot',leg,(0,0,-.404))
  tube((0,0,0),(0,0,-.31),.093,m,.067);tube((0,0,-.29),(0,.089,-.545),.074,wood,.047);ball((0,.105,-.57),(.065,.071,.078),skin)
  arm=part('Sleeve',body,(s*.231,0,.434))
  for frame in range(1,195,2):
   a=tau*(frame+phase)/period;f=a+(pi if s<0 else 0);bend=.12+.86*max(0,-sin(f))**2
   for o,v in [(leg,.383*cos(f)+bend*.5),(shin,-bend),(arm,-.39*cos(f))]:
    o.rotation_euler.x=v;o.keyframe_insert('rotation_euler',frame=frame)
   if s==1:
    body.location.z=.904-.026*cos(2*a);body.rotation_euler.z=.085*cos(a);body.keyframe_insert('location',frame=frame);body.keyframe_insert('rotation_euler',frame=frame)
   if s==1:
    d=1.19*(frame-1)/period;root.location=(x-sin(angle)*d,y+cos(angle)*d,.063 if angle!=-pi/2 else deck(x+d));root.keyframe_insert('location',frame=frame)
walker(-1.74,-4.2,0,red,28,0)
walker(-.18,9,pi,teal,31,12)
walker(1.29,10.68,-pi/2,indigo,32,7)
walker(-2,17,.05,wood,27,10)
# sparks
for k in range(6):
 for i in range(43):
  r=R(.006,.023);ball((R(-7,10),R(-12,17),R(.22,6)),(r,r,r),pick([fire,hot]),0,4)
 o=flush('Drifting sparks')
 for axis in range(3):o.driver_add('location',axis).driver.expression=f'.37*sin(frame*.024+{k+axis})+frame*{[.003,-.004,.007][axis]}'
# Thin animated smoke, with density tapering towards the edges
smoke=mat('Woodsmoke','947e74');t=smoke.node_tree;t.nodes.clear()
out=node(t,'ShaderNodeOutputMaterial');vol=node(t,'ShaderNodeVolumePrincipled');vol.inputs['Color'].default_value=(.36,.31,.29,1)
wire(t,vol,0,out,'Volume');coord=node(t,'ShaderNodeTexCoord')
sub=node(t,'ShaderNodeVectorMath',operation='SUBTRACT');sub.inputs[1].default_value=(.5,.5,.5);wire(t,coord,0,sub,0)
dist=node(t,'ShaderNodeVectorMath',operation='LENGTH');wire(t,sub,0,dist,0)
fall=node(t,'ShaderNodeMapRange');fall.inputs[1].default_value=.09;fall.inputs[2].default_value=.51;fall.inputs[3].default_value=1.6;fall.inputs[4].default_value=0;wire(t,dist,1,fall,0)
v=node(t,'ShaderNodeVectorMath',operation='ADD');wire(t,coord,0,v,0);v.inputs[1].driver_add('default_value',2).driver.expression='-frame*.005'
n=node(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=5;wire(t,v,0,n,0)
r=node(t,'ShaderNodeValToRGB');r.color_ramp.elements[0].position=.37;r.color_ramp.elements[1].position=.64;wire(t,n,0,r,0)
mul=node(t,'ShaderNodeMath',operation='MULTIPLY');wire(t,fall,0,mul,0);wire(t,r,0,mul,1);wire(t,mul,0,vol,'Density')
for i in range(4):
 d=1+i*.6;box((0,0,0),(d,d,2.8),smoke);o=flush('Woodsmoke');o.location=stack+V((.22*i**1.6,0,.68+i*1.01));o.rotation_euler.y=.24*i
disc=mat('Evening sun','ffcd76',.5,0,65)
tube((9.72,45,16.75),(9.72,45.04,16.75),1.33,disc,1.33,96);o=flush('Evening sun');o.visible_shadow=False;o.visible_diffuse=False;disc.cycles.emission_sampling='NONE'
