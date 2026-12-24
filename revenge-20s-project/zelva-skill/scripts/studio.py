"""Shared modeling, lighting, optics and animation tools for Blender 5.3."""
from math import *
import bpy
from mathutils import Vector as V, Euler
import bpy, random, numpy as np
from functools import lru_cache
from pathlib import Path
from scipy.interpolate import CubicSpline
from PIL import Image
D=bpy.data
B=(0,0,0)
INK='110911'
rng=random.Random(137)
U=rng.uniform
pick=rng.choice
def color(h):
    if not isinstance(h,str):return h
    return tuple(((v/255+.055)/1.055)**2.4 if v>10 else v/3294.6 for v in bytes.fromhex(h))+(1,)
def rot(a):return tuple(radians(x) for x in a)
def ob(name,par=None,pt=B,data=None,a=B):
    o=D.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    o.parent=par
    o.location=pt
    o.rotation_euler=rot(a)
    return o
def clock(f):return f
def key(obj,f,**values):
    for k,v in values.items():
        attr={'p':'location','r':'rotation_euler','s':'scale'}.get(k,k)
        if k=='r':v=rot(v)
        if k=='s' and isinstance(v,(float,int)):v=(v,)*3
        setattr(obj,attr,v)
        obj.keyframe_insert(data_path=attr,frame=clock(f)+1)
    return obj
def motion(o,*keys):
    for f,loc,a in keys:
        if loc is not None:key(o,f,p=loc)
        if a is not None:key(o,f,r=a)
    return o
def surface(name):
    m=D.materials.new(name);m.use_nodes=True
    t=m.node_tree;t.nodes.clear()
    def node(typ,**kw):
        n=t.nodes.new('ShaderNode'+typ)
        for k,v in kw.items():setattr(n,k,v)
        n.location=(len(t.nodes)*180,0)
        return n
    out=node('OutputMaterial')
    return m,node,t.links.new,out
@lru_cache(None)
def flat(h):
    m,n,L,out=surface('Paint '+str(h));e=n('Emission')
    e.inputs[0].default_value=color(h);L(e.outputs[0],out.inputs[0])
    return m
def mat(c):return flat(c) if isinstance(c,str) else c
@lru_cache(None)
def cel(lit,shadow,threshold=.22,rim='FFCE89',width=.11):
    m,n,L,out=surface('Ink wash '+lit)
    # EEVEE irradiance drives a hard band. A source-facing grazing strip catches the sky.
    diff=n('BsdfDiffuse');diff.inputs[0].default_value=(1,1,1,1)
    rgb=n('ShaderToRGB');L(diff.outputs[0],rgb.inputs[0])
    bw=n('RGBToBW');L(rgb.outputs[0],bw.inputs[0])
    ramp=n('ValToRGB');ramp.color_ramp.interpolation='CONSTANT'
    for e,p,h in zip(ramp.color_ramp.elements,[0,threshold],[shadow,lit]):
        e.position=p;e.color=color(h)
    L(bw.outputs[0],ramp.inputs[0]);base=ramp.outputs[0]
    if rim:
        fac=n('LayerWeight')
        cmp=n('Math',operation='GREATER_THAN');L(fac.outputs['Facing'],cmp.inputs[0]);cmp.inputs[1].default_value=1-width
        side=n('VectorMath',operation='DOT_PRODUCT');L(n('NewGeometry').outputs['Normal'],side.inputs[0]);side.inputs[1].default_value=(-.83,.24,.49)
        mask=n('Math',operation='GREATER_THAN');mask.inputs[1].default_value=.21;L(side.outputs[1],mask.inputs[0])
        mul=n('Math',operation='MULTIPLY');L(cmp.outputs[0],mul.inputs[0]);L(mask.outputs[0],mul.inputs[1])
        mix=n('MixRGB');L(mul.outputs[0],mix.inputs[0]);L(base,mix.inputs[1]);mix.inputs[2].default_value=color(rim);base=mix.outputs[0]
    e=n('Emission');L(base,e.inputs[0]);L(e.outputs[0],out.inputs[0])
    return m
def hull(o,w):
    m=flat(INK);m.use_backface_culling=True;m.use_backface_culling_shadow=True
    o.data.materials.append(m)
    mod=o.modifiers.new('Outer brush','SOLIDIFY');mod.thickness=w*1.14;mod.offset=1;mod.use_flip_normals=True
    mod.use_rim=False;mod.material_offset=1;mod.use_quality_normals=True
def mesh(p,name,v,faces,c,line=0,smooth=False,pt=B,a=B):
    m=D.meshes.new(name);m.from_pydata(v,[],faces);m.update()
    o=ob(name,p,pt,m,a);m.materials.append(mat(c))
    if smooth:m.polygons.foreach_set('use_smooth',[True]*len(faces))
    if line:hull(o,line)
    return o
def grid(p,name,rows,c,line=0,pt=B,a=B,flip=False):
    count=len(rows[0]);qs=[]
    for j in range(len(rows)-1):
        for i in range(count):
            u=j*count+i;v=j*count+(i+1)%count
            q=(u,v,v+count,u+count);qs.append(q[::-1] if flip else q)
    qs+=[tuple(range(count))[::-1],tuple(range((len(rows)-1)*count,len(rows)*count))]
    return mesh(p,name,[x for row in rows for x in row],qs,c,line,True,pt,a)
def loft(p,name,rings,c,line=.001,n=36,pt=B,a=B):
    return grid(p,name,[[(rx*cos(t),y+ry*sin(t),z) for t in np.arange(n)*tau/n] for z,rx,ry,y in rings],c,line,pt,a)
def oval(p,pt,r,c,line=0,a=B,n=16,name='Form'):
    x,y,z=r
    return loft(p,name,[(z*sin(t),x*cos(t),y*cos(t),0) for t in np.linspace(-1.568,1.568,max(8,n//2+1))],c,line,n,pt,a)
def box(p,pt,r,c,a=B,bevel=0,line=0,name='Panel'):
    x,y,z=[s*.5 for s in r]
    o=grid(p,name,[[(-x,-y,k),(x,-y,k),(x,y,k),(-x,y,k)] for k in (-z,z)],c,0,pt,a)
    for poly in o.data.polygons:poly.use_smooth=False
    if bevel:
        b=o.modifiers.new('Rolled edge','BEVEL');b.width=bevel;b.segments=3
    if line:hull(o,line)
    return o
def smoothpts(pts,steps):
    if len(pts)<3 or steps<2:return np.array(pts)
    return CubicSpline(np.arange(len(pts)),np.array(pts),bc_type='natural')(np.linspace(0,len(pts)-1,(len(pts)-1)*steps+1))
@lru_cache(None)
def hair_ink(material):
    # Broken, tapered pen strokes on a strand UV. The pattern turns with the actor.
    from PIL import ImageDraw
    path=OUT/'Hatching.png'
    if not D.images.get(path.name):
        r=random.Random(222);paper=Image.new('RGB',(1024,1024),'white');canvas=ImageDraw.Draw(paper)
        for j in range(520):
            x=r.uniform(0,1024);y=r.uniform(-135,956);length=r.uniform(42,250)
            w=r.uniform(1,5)
            canvas.polygon([(x,y),(x-w,y+length*.34),(x-1,y+length*.76),(x+3,y+length),(x+w,y+length*.41)],r.choice(['#523639','#6C4B42','#35292D','#9A6666']))
        paper.save(path);img=D.images.load(str(path));img.pack()
    m=material.copy();t=m.node_tree
    e=next(x for x in t.nodes if x.type=='EMISSION')
    mix=t.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.92
    tex=t.nodes.new('ShaderNodeTexImage');tex.image=D.images[path.name]
    t.links.new(e.inputs[0].links[0].from_socket,mix.inputs[1]);t.links.new(tex.outputs[0],mix.inputs[2]);t.links.new(mix.outputs[0],e.inputs[0])
    return m
def stroke(p,pts,r,c=INK,steps=3,n=6,line=0,aspect=1,name='Nib',axis=None):
    if isinstance(r,(float,int)):r=[r]*len(pts)
    path=smoothpts([(*v,w) for v,w in zip(pts,r)],steps)
    rows=[];u=V(axis) if axis else None
    for i,(*v,w) in enumerate(path):
        d=V(path[min(i+1,len(path)-1),:3]-path[max(i-1,0),:3]).normalized()
        if u is None or abs(u.dot(d))>.97:u=d.orthogonal()
        u=(u-d*u.dot(d)).normalized();b=d.cross(u)
        rows.append([V(v)+max(.000015,float(w))*(cos(t)*u+aspect*sin(t)*b) for t in np.arange(n)*tau/n])
    if name in ('Lock','Part') and not isinstance(c,str):
        o=grid(p,name,rows,hair_ink(c),line)
        uv=o.data.uv_layers.new()
        for i,l in enumerate(o.data.loops):
            v=l.vertex_index;uv.data[i].uv=((v%n)/n,(v//n)/(len(rows)-1))
        return o
    return grid(p,name,rows,c,line)
def picture(p,name,center,w,h,pix):
    # A packed, painted horizon. The geometry in front carries the parallax.
    path=OUT/(name+'.png');Image.fromarray(np.uint8(np.clip(pix,0,255))).save(path)
    m,n,L,out=surface(name);tex=n('TexImage');tex.image=D.images.load(str(path));tex.image.pack()
    e=n('Emission');L(tex.outputs[0],e.inputs[0]);L(e.outputs[0],out.inputs[0])
    o=mesh(p,name,[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2,3)],m,pt=center)
    uv=o.data.uv_layers.new()
    for l,t in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):l.uv=t
    return o
def sun(name,direction,power,tint):
    l=D.lights.new(name,'SUN');l.energy=power;l.color=color(tint)[:3];l.angle=.015
    o=ob(name,data=l);o.rotation_euler=(-V(direction)).to_track_quat('-Z','Y').to_euler()
    return o
def atmosphere(parent,center,size,hue,density):
    m,n,L,out=surface('Aerial perspective');v=n('VolumeScatter')
    v.inputs['Density'].default_value=density;v.inputs['Color'].default_value=color(hue)
    v.inputs['Anisotropy'].default_value=.23
    L(v.outputs[0],out.inputs['Volume'])
    return box(parent,center,size,m,name='Haze volume')
def camera(name,parent,start,points,stop=3.2):
    d=D.cameras.new(name);d.sensor_fit='VERTICAL';d.sensor_height=36;d.clip_end=160
    d.dof.use_dof=bool(stop);d.dof.aperture_fstop=stop or 16
    o=ob(name,parent,data=d);last=None
    for f,pt,to,h,bank in points:
        ray=V(to)-V(pt);dist=ray.length
        e=(ray.to_track_quat('-Z','Y')@Euler((0,0,radians(bank))).to_quaternion()).to_euler()
        if last:e.make_compatible(last)
        last=e
        key(o,f,p=pt,rotation_euler=e);key(d,f,lens=36*dist/h);key(d.dof,f,focus_distance=dist)
    S.timeline_markers.new(name,frame=round(clock(start))+1).camera=o
    if start==0:S.camera=o
    return o
def setup(dest,length):
    global S,OUT
    OUT=dest
    bpy.ops.wm.read_factory_settings(use_empty=True)
    flat.cache_clear();cel.cache_clear();hair_ink.cache_clear();rng.seed(137)
    S=bpy.context.scene
    S.frame_end=length;S.render.fps=30;S.render.fps_base=1;S.render.engine='BLENDER_EEVEE'
    S.render.resolution_x=1080;S.render.resolution_y=1920
    S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGB';S.render.image_settings.compression=12
    S.render.use_compositing=True;S.render.use_sequencer=False;S.render.use_persistent_data=True
    S.view_settings.view_transform='Standard'
    S.world=D.worlds.new('Dusk');S.world.color=color('23243F')[:3]
    S.eevee.taa_render_samples=8;S.eevee.use_shadows=True
    S.eevee.volumetric_samples=16;S.eevee.volumetric_tile_size='8'
    bpy.context.preferences.filepaths.save_version=0
    sun('Western light',(-.78,-.44,.52),2.45,'FFD6BC')
    sun('Open sky',(.5,-.4,.42),.46,'ABBFFF')
    t=D.node_groups.new('Filmic ink','CompositorNodeTree');S.compositing_node_group=t
    t.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    src=t.nodes.new('CompositorNodeRLayers');src.location=(-300,0)
    bloom=t.nodes.new('CompositorNodeGlare');bloom.inputs['Type'].default_value='Fog Glow'
    bloom.inputs['Threshold'].default_value=.69;bloom.inputs['Strength'].default_value=.4;bloom.inputs['Size'].default_value=.38
    out=t.nodes.new('NodeGroupOutput');out.location=(300,0)
    t.links.new(src.outputs[0],bloom.inputs[0]);t.links.new(bloom.outputs[0],out.inputs[0])
    return S
