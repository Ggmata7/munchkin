# Cenários do Munchkin em alta (Blender 5, módulo bpy): salão e arena com pedra, madeira, veludo e ouro de verdade.
# Uso: python tools/rooms.py hall|arena <porcento> <amostras> saida.png [threads] [luz]   (100% = 1944x3240; 'luz' grava relevo e distância)
# Precisa do pacote KayKit Dungeon Remastered (CC0) em $KAYKIT. A câmera tem de ser igual à de backdrop() em src/gfx/stage.js.
import bpy,glob,os,sys,math,random
from mathutils import Vector
A=glob.glob(os.environ.get('KAYKIT','/home/user/kaykit-game-assets')+'/*dungeon*/addons/*/Assets/gltf')[0]
which=sys.argv[1]; pct=int(sys.argv[2]); spp=int(sys.argv[3]); out=sys.argv[4]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; cache={}
def load(n):
    if n in cache: return cache[n]
    f=[x for x in (f'{A}/{n}.gltf.glb',f'{A}/{n}.glb') if os.path.exists(x)][0]
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new=[o for o in bpy.data.objects if o not in before]
    col=bpy.data.collections.new(n)
    for o in new:
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
    for o in new:
        for ms in getattr(o,'material_slots',[]):
            if ms.material and ms.material.name not in done: done.add(ms.material.name); rich(ms.material,KIND(n))
    cache[n]=col; return col
done=set()
KIND=lambda n: 'gold' if n.startswith(('coin','chest_gold')) else 'wood' if n.startswith(('barrel','keg','trunk','crate','torch','chest')) else 'cloth' if n.startswith('banner') else 'wax' if n.startswith('candle') else 'stone'
# acabamento: quinas que pegam luz (Bevel), grão do material (Bump), manchas largas e sujeira nas frestas (AO)
def rich(m,kind):
    t=m.node_tree; N=t.nodes; L=t.links; b=next((x for x in N if x.type=='BSDF_PRINCIPLED'),None)
    if not b: return
    def nd(k,**a):
        x=N.new(k)
        for i,v in a.items(): setattr(x,i,v)
        return x
    geo=nd('ShaderNodeNewGeometry'); tc=nd('ShaderNodeTexCoord'); mp=nd('ShaderNodeMapping'); src=tc.outputs['Object'] if kind=='wood' else geo.outputs['Position']; L.new(src,mp.inputs[0])
    if kind=='wood': mp.inputs['Scale'].default_value=(9,9,1.1)
    P=dict(stone=(.05,3.2,.5,.05),wood=(.03,2.6,.35,.03),gold=(.022,14,.12,.01),cloth=(.012,26,.25,.01),wax=(.05,5,.1,.01))[kind]
    bv=nd('ShaderNodeBevel',samples=6); bv.inputs['Radius'].default_value=P[0]
    n1=nd('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=P[1]; n1.inputs['Detail'].default_value=9; n1.inputs['Roughness'].default_value=.62; L.new(mp.outputs[0],n1.inputs['Vector'])
    bu=nd('ShaderNodeBump'); bu.inputs['Strength'].default_value=P[2]; bu.inputs['Distance'].default_value=P[3]; L.new(n1.outputs[0],bu.inputs['Height']); L.new(bv.outputs[0],bu.inputs['Normal']); L.new(bu.outputs[0],b.inputs['Normal'])
    bc=b.inputs['Base Color']; old=bc.links[0].from_socket if bc.links else None
    n2=nd('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=.9 if kind!='wood' else 1.6; n2.inputs['Detail'].default_value=5; L.new(mp.outputs[0],n2.inputs['Vector'])
    lo,hi=dict(stone=(.62,1.22),wood=(.6,1.25),gold=(.92,1.08),cloth=(.86,1.08),wax=(.95,1.05))[kind]
    mr=nd('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7; mr.inputs['To Min'].default_value=lo; mr.inputs['To Max'].default_value=hi; L.new(n2.outputs[0],mr.inputs['Value'])
    ao=nd('ShaderNodeAmbientOcclusion',samples=6); ao.inputs['Distance'].default_value=.35; am=nd('ShaderNodeMapRange'); am.inputs['From Min'].default_value=.25; am.inputs['From Max'].default_value=.95; am.inputs['To Min'].default_value=.42 if kind!='gold' else .6; am.inputs['To Max'].default_value=1; L.new(ao.outputs['AO'],am.inputs['Value'])
    mu=nd('ShaderNodeMath',operation='MULTIPLY'); L.new(mr.outputs[0],mu.inputs[0]); L.new(am.outputs[0],mu.inputs[1])
    mx=nd('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1
    if old: L.new(old,mx.inputs[6])
    else: mx.inputs[6].default_value=bc.default_value
    if kind=='gold': g=nd('ShaderNodeRGB'); g.outputs[0].default_value=(1,.58,.14,1); q=nd('ShaderNodeMix',data_type='RGBA'); q.inputs[0].default_value=.72; L.new(mx.inputs[6].links[0].from_socket,q.inputs[6]); L.new(g.outputs[0],q.inputs[7]); L.new(q.outputs[2],mx.inputs[6]); b.inputs['Metallic'].default_value=.92; b['rk']=.3
    cb=nd('ShaderNodeCombineColor'); [L.new(mu.outputs[0],cb.inputs[i]) for i in range(3)]; L.new(cb.outputs[0],mx.inputs[7]); L.new(mx.outputs[2],bc)
    rr=nd('ShaderNodeMapRange'); a,z=dict(stone=(.5,.82),wood=(.36,.62),gold=(.2,.36),cloth=(.8,.95),wax=(.4,.5))[kind]; rr.inputs['To Min'].default_value=a; rr.inputs['To Max'].default_value=z; L.new(n1.outputs[0],rr.inputs['Value']); L.new(rr.outputs[0],b.inputs['Roughness'])
    if kind=='wax': b.inputs['Subsurface Weight'].default_value=.35; b.inputs['Subsurface Radius'].default_value=(.3,.12,.05)
    if kind=='cloth': b.inputs['Sheen Weight'].default_value=.35
def put(n,x,y,z=0,rz=0,s=1,rx=0,ry=0):
    e=bpy.data.objects.new(n,None); e.instance_type='COLLECTION'; e.instance_collection=load(n); e.location=(x,y,z); e.rotation_euler=(math.radians(rx),math.radians(ry),math.radians(rz)); e.scale=(s,)*3 if not hasattr(s,'__len__') else s; sc.collection.objects.link(e); return e
def mat(name,c,rough=.5,metal=0,em=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if em: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=em
    return m
def cyl(r,z0,z1,m,x=0,y=0,bev=.03,v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=z1-z0,location=(x,y,(z0+z1)/2),vertices=v); o=bpy.context.object; o.data.materials.append(m); b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'
    for p in o.data.polygons: p.use_smooth=True
    return o
def light(kind,loc,e,c,size=.3,rot=None,spot=None):
    l=bpy.data.lights.new('l',kind); l.energy=e; l.color=c
    if kind=='AREA': l.size=size
    else: l.shadow_soft_size=size
    if spot: l.spot_size=math.radians(spot); l.spot_blend=.9
    o=bpy.data.objects.new('l',l); o.location=loc
    if rot: o.rotation_euler=(Vector(rot)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    sc.collection.objects.link(o); return o
def flame(x,y,z,s=1):
    m=mat('fl',(1,.42,.06),.5,0,14); bpy.ops.mesh.primitive_uv_sphere_add(radius=.16*s,location=(x,y,z),segments=20,ring_count=14); o=bpy.context.object; o.data.materials.append(m)
    for v in o.data.vertices:
        if v.co.z>0: k=v.co.z/(.16*s); v.co.x*=1-k*.75; v.co.y*=1-k*.75; v.co.z*=2.6
def quad(m,y,w,h,z):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,y,z),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(w,h,1); o.data.materials.append(m); o.visible_shadow=False
def emit(name,c,e=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); o=n.new('ShaderNodeOutputMaterial'); em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); em.inputs[1].default_value=e; m.node_tree.links.new(em.outputs[0],o.inputs[0]); return m
def ramp(name,stops,e=1):
    m=emit(name,(0,0,0),e); t=m.node_tree; n=t.nodes; em=[x for x in n if x.type=='EMISSION'][0]; tc=n.new('ShaderNodeTexCoord'); sp=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB')
    while len(r.color_ramp.elements)<len(stops): r.color_ramp.elements.new(.5)
    for el,(p,c) in zip(r.color_ramp.elements,stops): el.position=p; el.color=(*c,1)
    t.links.new(tc.outputs['Generated'],sp.inputs[0]); t.links.new(sp.outputs['Y'],r.inputs[0]); t.links.new(r.outputs[0],em.inputs[0]); return m
def ball(r,p,m,sc_=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=40,ring_count=24); o=bpy.context.object; o.scale=sc_; o.data.materials.append(m); o.visible_shadow=False; bpy.ops.object.shade_smooth(); return o
def box(w,h,x,y,z,m,d=.1):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2)); o=bpy.context.object; o.scale=(w,d,h); o.data.materials.append(m); o.visible_shadow=False; return o
def spire(r,h,x,y,z,m,v=24):
    bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=0,depth=h,location=(x,y,z+h/2),vertices=v); o=bpy.context.object; o.data.materials.append(m); o.visible_shadow=False; return o
def sky():
    quad(ramp('sky',[(0,(1,.42,.16)),(.17,(.86,.20,.26)),(.33,(.33,.09,.42)),(.55,(.07,.06,.34)),(1,(.015,.02,.13))],.95),back+9,16,8.6,F+4.6)
    Y=back+8; mx,mz=-1.05,F+4.55
    ball(.5,(mx,Y+.3,mz),emit('moon',(1,.84,.6),1.7)); 
    for r,e in ((.78,.30),(1.12,.16)):
        h=ball(r,(mx,Y+.7+r*.2,mz),emit('sky_h',(.55,.22,.62),e*2.2)); h.scale=(1,.02,1)
    st=emit('sky_s',(1,.9,.8),2.4)
    for k in range(70): ball(random.uniform(.012,.032),(random.uniform(-4.5,4.5),Y+.5,random.uniform(F+3.7,F+6)),st)
    # nuvens finas, serra e castelo em camadas
    for x,z,w in [(-1.9,3.5,1.5),(1.5,4.2,1.3),(2.7,3.35,1.6),(-3.2,4.6,1.2),(.35,3.05,1.2)]: ball(1,(x,Y+.2,F+z),emit('sky_c',(.95,.36,.34),.62),(w,.05,.085)); ball(1,(x+.4,Y+.18,F+z+.12),emit('sky_c2',(.62,.2,.42),.6),(w*.6,.05,.07))
    m1=emit('sky_m1',(.30,.09,.36),.62); m2=emit('sky_m2',(.12,.045,.24),.62); m3=emit('sky_m3',(.045,.022,.12),.7); lit=emit('sky_l',(1,.62,.2),2.6)
    for x,h,r in [(-3.6,2.1,2.2),(-1.7,1.7,1.9),(.6,2.0,2.3),(2.9,2.4,2.4)]: spire(r,h,x,Y-.5,F+1.5,m1,5).scale=(1,.05,1)
    for x,h,r in [(-2.6,1.5,2.0),(1.9,1.25,2.2),(4,1.7,2)]: spire(r,h,x,Y-.9,F+1.4,m2,5).scale=(1,.05,1)
    cx=.95; y=Y-1.4; b=F+1.3
    for w,h,x in [(.95,1.25,0),(.36,1.95,-.55),(.36,1.7,.55),(.3,2.5,.08),(.26,1.45,-.95),(.26,1.3,.95)]:
        box(w,h,cx+x,y,b,m3); 
        if w<.5: spire(w*.72,w*1.75,cx+x,y,b+h,m3); box(.05,.1,cx+x,y-.12,b+h-.3,lit,.02); box(.05,.1,cx+x,y-.12,b+h-.62,lit,.02) if h>1.6 else None
        else:
            for k in range(5): box(.1,.12,cx+x-.4+k*.2,y,b+h,m3)
            for k in (-.22,0,.22): box(.06,.13,cx+x+k,y-.12,b+.75,lit,.02)
    for x,w in [(-2.7,2.6),(0,3),(2.8,2.6)]: ball(1,(x,y-.3,b+.05),m3,(w,.05,.55))
def janela(): # caixilho leve no lugar da grade
    L=mat('caixilho',(.36,.17,.06),.5,0); rich(L,'wood'); y=back-.02
    def bar(x0,z0,x1,z1,t=.045):
        d=math.hypot(x1-x0,z1-z0); bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,y,(z0+z1)/2)); o=bpy.context.object; o.scale=(t,t,d); o.rotation_euler=(0,math.atan2(x1-x0,z1-z0),0); o.data.materials.append(L)
    zb,zt=F+1.45,F+5.95
    for x in (-.62,.62): bar(x,zb,x,zt-.1,.06)
    bar(-1.9,F+4.05,1.9,F+4.05,.085)
def glow():
    quad(ramp('sky',[(0,(1,.36,.05)),(.2,(.95,.13,.03)),(.45,(.42,.03,.05)),(1,(.08,.01,.05))],1.0),back+9,18,9,F+4.4)
    m1=emit('sky_m1',(.34,.035,.04),.7); m2=emit('sky_m2',(.10,.012,.03),.7); lv=emit('sky_v',(1,.42,.05),2.2); sm=emit('sky_f',(.30,.04,.06),.7)
    for x,h,r in [(-2.6,2.6,2.2),(2.9,2.2,2.2),(.4,1.6,2)]: spire(r,h,x,back+8,F+1.2,m1,5).scale=(1,.05,1)
    spire(2.1,3.1,-.55,back+7.2,F+1.0,m2,6).scale=(1,.05,1); ball(.27,(-.55,back+7.0,F+3.75),lv,(1,.1,.5))
    for x,z,r in [(-.5,4.35,.34),(-.2,4.75,.44),(.2,5.15,.55),(.8,5.45,.6)]: ball(r,(x,back+7.6,F+z),sm,(1,.05,.8))
    for x0,z0,h in [(-.6,2.5,1.1),(-.35,2.0,.9)]: box(.07,h,x0,back+6.9,F+z0,lv,.02)
W=1.5; back=4.6; F=-.28; TAU=math.pi*2
hall=which=='hall'
# piso
for i in range(-3,4):
    for j in range(-5,4): put('floor_tile_large',i*3.2,j*3.2,F-.04,rz=random.choice([0,90,180,270]),s=.8)
# parede do fundo
kinds={0:'wall_archedwindow_open'}
for i in range(-2,3): put(kinds.get(i,'wall'),i*4*W,back,F,s=W); put('wall',i*4*W,back,F+4*W,s=W)
for s in (-1,1):
    for k in range(4): put('wall',s*5.6,back-3-k*6,F,rz=90*s,s=W); put('wall',s*5.6,back-3-k*6,F+6,rz=90*s,s=W)
    put('pillar_decorated',s*2.75,back-.75,F,s=(1.05,1.05,W))
if hall:
    G=mat('gold',(1,.62,.18),.28,1); R=mat('red',(.40,.016,.03),.85); S1=mat('st',(.33,.3,.31),.75); S2=mat('st2',(.5,.44,.4),.6)
    [rich(x,'stone') for x in (S1,S2)]; rich(R,'cloth'); q=R.node_tree.nodes['Principled BSDF'].inputs; q['Sheen Weight'].default_value=.12; q['Sheen Tint'].default_value=(1,.12,.1,1)
    cyl(1.95,F,F+.14,S1); cyl(1.62,F+.1,-.045,S2); cyl(1.63,-.09,-.055,G,bev=.015); cyl(1.42,-.06,0,R,bev=.01); 
    bpy.ops.mesh.primitive_torus_add(major_radius=1.42,minor_radius=.035,location=(0,0,-.008),major_segments=96); bpy.context.object.data.materials.append(G)
    # tapete
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,-4,F+.02)); o=bpy.context.object; o.scale=(1.9,16,1); o.data.materials.append(R)
    for s in(-1,1):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(s*.95,-4,F+.025)); o=bpy.context.object; o.scale=(.09,16,.03); o.data.materials.append(G)
    for s in (-1,1):
        put('banner_patternA_red',s*4.35,back-.18,F+.75,s=(1.25,1,1.5)); put('torch_mounted',s*2.75,back-1.55,F+3.35,s=1.15)
        light('POINT',(s*2.75,back-2.1,F+4.5),130,(1,.46,.13),.25); flame(s*2.75,back-1.98,F+4.2)
    put('banner_shield_red',0,back-.42,F+4.72,s=(1.3,1,1.25))
    # tesouro: esquerda e direita
    put('coin_stack_large',-2.5,1.5,F,rz=20,s=1.25); put('chest_gold',-3.35,2.5,F,rz=22,s=1.1); put('coin_stack_medium',-2.1,.4,F,rz=70,s=.95); put('coin_stack_large',-3.7,.9,F,rz=130,s=1.1); put('barrel_large',-4.4,3.3,F,s=.95); put('sword_shield_gold',-1.55,back-.6,F+2.0,s=.0001)
    put('coin_stack_large',2.65,1.3,F,rz=200,s=1.2); put('trunk_large_A',3.4,2.7,F,rz=-18,s=1.25); put('barrel_small_stack',2.0,3.2,F,rz=12,s=.8); put('coin_stack_medium',2.05,.35,F,rz=240,s=.9); put('coin_stack_large',3.9,.7,F,rz=300,s=1.2); put('candle_triple',-1.75,2.9,F,s=1.2); put('keg_decorated',-1.9,3.6,F,s=.55)
    for i in range(46):
        a=random.uniform(0,6.28); r=random.uniform(2.0,3.4); x=r*math.cos(a); y=r*math.sin(a)
        if abs(x)<1.0 and y<0: continue
        put('coin',x,y,F+.05,rz=random.uniform(0,360),rx=random.uniform(-12,12)+90*0,s=.8)
    for s in(-1,1): put('column',s*2.35,-2.0,F,s=1.1); put('candle_triple',s*2.35-.08,-2.0,F+1.52,s=.8); light('POINT',(s*2.35,-2.1,F+2.4),26,(1,.55,.2),.1)
    light('POINT',(-1.72,2.45,F+1.5),9,(1,.5,.18),.12); light('POINT',(2.2,1.2,F+2.2),7,(1,.55,.22),.2)
    light('AREA',(0,-6,8.5),205,(1,.8,.62),4.5,rot=(0,0,0)); light('AREA',(0,back+2.2,F+6.2),2600,(.36,.52,1),2.2,rot=(0,.5,0)); light('AREA',(-5,-5,4),60,(1,.62,.4),3,rot=(0,0,1)); light('AREA',(5,-4,4),70,(.5,.55,1),3,rot=(0,0,1)); light('SPOT',(0,-2.0,10),1500,(1,.84,.62),.5,rot=(0,.2,0),spot=26); sky(); janela()
    wc=(.03,.028,.05)
else:
    S1=mat('st',(.2,.19,.24),.85); L=mat('lava',(1,.24,.05),.5,0,2.6)
    rich(S1,'stone'); cyl(3.3,F,-.02,S1,bev=.06); S3=mat('st3',(.27,.25,.3),.7); rich(S3,'stone'); J=mat('junta',(.035,.03,.045),.9)
    # lajes: miolo redondo, dois anéis de pedras cortadas e juntas escuras
    cyl(3.0,-.03,-.012,J,bev=.002)
    def laje(r0,r1,a0,a1,m,z):
        n=max(4,int((a1-a0)*14)); vs=[]; fs=[]; g=.018
        for i in range(n+1):
            for r in (r0+g,r1-g):
                a=a0+g/r+(a1-a0-2*g/r)*i/n; vs+=[(math.cos(a)*r,math.sin(a)*r,-.05),(math.cos(a)*r,math.sin(a)*r,z)]
        for i in range(n):
            k=i*4; fs+=[(k+1,k+3,k+7,k+5),(k,k+1,k+5,k+4),(k+2,k+6,k+7,k+3)]
        fs+=[(0,2,3,1),(n*4,n*4+1,n*4+3,n*4+2)]; me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.update(); o=bpy.data.objects.new('l',me); me.materials.append(m); sc.collection.objects.link(o); bv=o.modifiers.new('b','BEVEL'); bv.width=.014; bv.segments=2
    cyl(.72,-.05,-.002,S3,bev=.014)
    for r0,r1,n,o in ((.72,1.62,9,.2),(1.62,2.98,15,.05)):
        for k in range(n): laje(r0,r1,o+k*TAU/n,o+(k+1)*TAU/n,S1 if (k*7)%3 else S3,-.002-random.random()*.008)
    bpy.ops.mesh.primitive_torus_add(major_radius=3.05,minor_radius=.03,location=(0,0,-.015),major_segments=128); bpy.context.object.data.materials.append(L)
    for s in(-1,1):
        put('banner_thin_red',s*4.3,back-.18,F+.75,s=(1.4,1,1.5)); put('torch_mounted',s*2.75,back-1.55,F+3.35,s=1.15); light('POINT',(s*2.75,back-2.1,F+4.5),120,(1,.3,.08),.25); flame(s*2.75,back-1.98,F+4.2); put('rubble_large',s*5.0,1.7,F,rz=70*s,s=.42)
    put('banner_shield_red',0,back-.42,F+4.72,s=(1.3,1,1.25)); put('sword_shield',-1.0,back-.55,F+5,s=.0001)
    for x,y,n,r in [(-3.6,2.6,'crates_stacked',12),(3.7,2.8,'barrel_large',0),(2.7,3.4,'barrel_small_stack',20)]: put(n,x,y,F,rz=r,s=.85)
    light('AREA',(0,-6,8.5),170,(.95,.72,.7),4.5,rot=(0,0,0)); light('AREA',(0,back+2.2,F+3.5),1500,(1,.2,.06),2.4,rot=(0,0,0)); glow(); light('AREA',(-6,-4,4),240,(.4,.5,1),3,rot=(0,0,1)); light('AREA',(6,-4,4),220,(1,.35,.25),3,rot=(0,0,1)); light('SPOT',(0,-2.5,9),1300,(1,.78,.66),.5,rot=(0,.2,0),spot=44)
    wc=(.035,.02,.045)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*wc,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.4
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=(0,-12,2.6); co.rotation_euler=(Vector((0,0,.95))-co.location).to_track_quat('-Z','Y').to_euler(); cam.sensor_fit='VERTICAL'; cam.angle=math.radians(46)
cam.dof.use_dof=True; cam.dof.focus_distance=12.1; cam.dof.aperture_fstop=1.6
r=sc.render; r.threads_mode='FIXED'; r.threads=int(sys.argv[5]) if len(sys.argv)>5 else 4; r.engine='CYCLES'; r.resolution_x=1944; r.resolution_y=3240; r.resolution_percentage=pct; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.device='CPU'; sc.cycles.max_bounces=5; r.film_transparent=False
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Punchy'; sc.view_settings.exposure=.55
r.image_settings.file_format='PNG'; r.filepath=out
if len(sys.argv)>6: # relevo (normal) e distância até a câmera, para a luz dos golpes bater nas pedras de verdade
    cam.dof.use_dof=False; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.cycles.use_denoising=False; r.image_settings.color_depth='16'
    for tag in ('n','d'):
        m=emit('sky_'+tag,(0,0,0)); t=m.node_tree; N=t.nodes; e=[x for x in N if x.type=='EMISSION'][0]; v=N.new('ShaderNodeVectorMath')
        if tag=='n': g=N.new('ShaderNodeNewGeometry'); v.operation='MULTIPLY_ADD'; t.links.new(g.outputs['Normal'],v.inputs[0]); v.inputs[1].default_value=(.5,)*3; v.inputs[2].default_value=(.5,)*3; t.links.new(v.outputs[0],e.inputs[0])
        else: g=N.new('ShaderNodeCameraData'); q=N.new('ShaderNodeMapRange'); q.inputs['From Min'].default_value=6; q.inputs['From Max'].default_value=22; t.links.new(g.outputs['View Distance'],q.inputs['Value']); t.links.new(q.outputs[0],e.inputs[0])
        sc.view_layers[0].material_override=m; r.filepath=out.replace('.png','-'+tag+'.png'); bpy.ops.render.render(write_still=True)
else: bpy.ops.render.render(write_still=True)
