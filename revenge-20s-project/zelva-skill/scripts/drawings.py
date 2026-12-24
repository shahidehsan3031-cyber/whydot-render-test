"""Key registered hand-drawn expressions on an existing UV material."""
import studio as st
from studio import D,Image
from math import ceil,sqrt
def cue_drawings(material,cues,draw,archive,side=1600):
    """Key a packed UV atlas on the final edit clock. Each change replaces one drawing."""
    names=list(dict.fromkeys(name for _,name in cues if name))
    cols=ceil(sqrt(len(names)));rows=ceil(len(names)/cols)
    atlas=Image.new('RGB',(cols*side,rows*side))
    for j,name in enumerate(names):
        art=draw(name).resize((side,side),Image.Resampling.LANCZOS)
        atlas.paste(art,(j%cols*side,j//cols*side))
    path=st.OUT/(archive+'.png')
    atlas.save(path,compress_level=2)
    image=D.images.load(str(path));image.pack()
    tree=material.node_tree
    def add(typ,x,y):
        node=tree.nodes.new('ShaderNode'+typ)
        node.location=(x,y)
        return node
    link=tree.links.new
    uv=add('TexCoord',0,-430)
    scale=add('VectorMath',210,-430);scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(1/cols,1/rows,1)
    link(uv.outputs['UV'],scale.inputs[0])
    offset=add('VectorMath',410,-430);offset.operation='ADD'
    link(scale.outputs[0],offset.inputs[0])
    tile=add('TexImage',650,-430);tile.image=image
    link(offset.outputs[0],tile.inputs[0])
    output=next(o for o in tree.nodes if o.type=='EMISSION').inputs[0]
    mix=add('MixRGB',1060,-420)
    link(output.links[0].from_socket,mix.inputs[1])
    link(tile.outputs[0],mix.inputs[2])
    link(mix.outputs[0],output)
    # Duplicate the last value just before each step so no frame samples between tiles.
    previous=None
    for frame,name in cues:
        j=names.index(name) if name else 0
        values=((j%cols/cols,1-(1+j//cols)/rows,0),int(bool(name)))
        for k,socket in enumerate([offset.inputs[1],mix.inputs[0]]):
            if previous is not None:
                socket.default_value=previous[k];socket.keyframe_insert(data_path='default_value',frame=frame)
            socket.default_value=values[k];socket.keyframe_insert(data_path='default_value',frame=frame+1)
        previous=values
