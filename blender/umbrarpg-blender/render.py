def sky():
 w,h=3072,1536
 Y,X=np.mgrid[0:h,0:w].astype('f');x=(X/w-.25)*tau;y=(Y/h-.5)*pi
 d=np.sqrt((x+.133)**2+(y-.204)**2)
 rng=np.random.default_rng(13)
 cloud=0
 for i in range(7):
  f=2**i;arr=rng.random((32*f+2,16*f+2),dtype='f')
  u=X/w*16*f;v=Y/h*32*f
  a=u.astype(int);c=v.astype(int);u-=a;v-=c;u=u*u*(3-2*u);v=v*v*(3-2*v)
  cloud+=((arr[c,a]*(1-u)+arr[c,a+1]*u)*(1-v)+(arr[c+1,a]*(1-u)+arr[c+1,a+1]*u)*v-.5)*.61**i
 out=np.ones((h,w,4),'f')
 for i in range(3):
  t=np.clip((y+cloud*.16-.05)*2.1,0,1)
  base=[.31,.48,.86][i]*t+[5.5,1.12,.17][i]*(1-t)
  c=np.clip((cloud+.045)*3,0,1)*np.clip((y-.07)*5,0,1)
  out[:,:,i]=base*(1-.79*c)+[.22,.12,.15][i]*c+[1,.49,.104][i]*(15*np.exp(-d*8)+260*np.exp(-d*110)+160*(d<.021))*(1-.92*c)
 im=D.images.new('Vesper HDR',w,h,float_buffer=True);im.pixels.foreach_set(out.ravel());im.pack()
 S.world=D.worlds.new('Vesper');S.world.use_nodes=True;t=S.world.node_tree
 env=node(t,'ShaderNodeTexEnvironment',image=im);mix=node(t,'ShaderNodeMixRGB');mix.inputs[1].default_value=(.36,.5,.87,1)
 ray=node(t,'ShaderNodeLightPath');add=node(t,'ShaderNodeMath',operation='MAXIMUM')
 wire(t,ray,0,add,0);wire(t,ray,'Is Glossy Ray',add,1);wire(t,add,0,mix,0);wire(t,env,0,mix,2);wire(t,mix,0,t.nodes.get('Background'),0)
sky()
sun=D.lights.new('Last light','SUN');sun.energy=7;sun.color=(1,.49,.19);sun.angle=.065;obj('Last light',sun).rotation_euler=V((-.32,-1,-.36)).to_track_quat('-Z','Y').to_euler()
cam=obj('Crossing',D.cameras.new('Scope'));S.camera=cam;cam.data.lens=21
S.frame_end=192;S.render.fps=24
for frame,loc,target in [(1,(1.6,-16,4.0),(0,5,5.15)),(192,(3.7,-7,2.05),(-1.2,6,3.17))]:
 cam.location=loc;cam.rotation_euler=(V(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 for k in ['location','rotation_euler']:cam.keyframe_insert(k,frame=frame)
S.render.engine='CYCLES';S.cycles.samples=5;S.cycles.max_bounces=3;S.cycles.use_denoising=True
S.render.resolution_x=960;S.render.resolution_y=432;S.render.resolution_percentage=100
S.view_settings.look='AgX - Medium High Contrast'
S.world.mist_settings.start=4;S.world.mist_settings.depth=75;S.world.mist_settings.falloff='LINEAR';S.view_layers[0].use_pass_mist=True
t=D.node_groups.new('Sundown','CompositorNodeTree');S.compositing_node_group=t;t.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
rl=node(t,'CompositorNodeRLayers');mix=node(t,'ShaderNodeMix',data_type='RGBA');mix.inputs[7].default_value=(.26,.27,.38,1)
f=node(t,'ShaderNodeMath',operation='MULTIPLY');f.inputs[1].default_value=.49;wire(t,rl,'Mist',f,0);wire(t,f,0,mix,0);wire(t,rl,0,mix,6)
g=node(t,'CompositorNodeGlare');g.inputs[1].default_value='Fog Glow';g.inputs['Strength'].default_value=.36
wire(t,mix,2,g,0);wire(t,g,0,node(t,'NodeGroupOutput'),0)
prefs=b.context.preferences.addons["cycles"].preferences;prefs.compute_device_type="METAL";prefs.get_devices()
for device in prefs.devices:device.use=device.type=="METAL"
if any(d.use for d in prefs.devices):S.cycles.device="GPU"
if os.getenv("CPU"):S.cycles.device="CPU";S.render.compositor_device='CPU';S.cycles.denoising_use_gpu=False
S.frame_set(int(os.getenv('FRAME','1')))
for tree in [m.node_tree for m in D.materials if m.node_tree]+[t,S.world.node_tree]:
 levels={}
 def layout(n,level):
  if levels.get(n,-1)>=level:return
  levels[n]=level
  for socket in n.inputs:
   for link in socket.links:layout(link.from_node,level+1)
 for nd in tree.nodes:
  if not nd.outputs:layout(nd,0)
 heights={}
 for nd,level in levels.items():
  nd.location=(350-280*level,heights.get(level,220))
  heights[level]=nd.location.y-520
for screen in D.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   sp=area.spaces.active;sp.region_3d.view_perspective='CAMERA';sp.overlay.show_overlays=False;sp.shading.color_type='MATERIAL'
   sp.shading.show_cavity=True
S.render.use_persistent_data=True
S.render.image_settings.file_format='PNG'
mode=os.getenv('MODE','preview')
if mode in ['film','still','save']:
 S.render.resolution_x=1440;S.render.resolution_y=648;S.cycles.samples=8
 S.cycles.use_adaptive_sampling=False
 S.render.filepath='//frames/'
 if mode=='still':
  S.cycles.samples=24;S.render.resolution_x=1920;S.render.resolution_y=864
  S.render.filepath=os.path.abspath('Umbra-%03d.png'%S.frame_current);b.ops.render.render(write_still=True)
 else:
  S.render.use_overwrite=False
  b.ops.wm.save_as_mainfile(filepath=os.path.abspath('Umbra.blend'),compress=True)
  if mode=='film':b.ops.render.render(animation=True)
else:
 S.render.filepath=os.path.abspath('preview.png');b.ops.render.render(write_still=True)
