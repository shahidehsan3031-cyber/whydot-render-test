"""Build, save, sample or render a project without modifying the skill."""
import sys,argparse,importlib.util
from studio import *
def batch_static():
    # Fuse static geometry of one pigment under the same controller.
    from collections import defaultdict
    groups=defaultdict(list)
    for o in list(bpy.context.scene.objects):
        if o.type!='MESH' or o.modifiers or o.animation_data or o.data.uv_layers or not o.parent:continue
        if not o.visible_shadow or o.name.startswith('Haze'):continue
        groups[o.parent,o.active_material].append(o)
    discard=[]
    for (p,c),items in groups.items():
        if len(items)<6:continue
        vs=[];fs=[]
        for o in items:
            k=len(vs);m=o.matrix_basis.copy()
            vs.extend([m@v.co for v in o.data.vertices])
            fs.extend([tuple(k+i for i in f.vertices) for f in o.data.polygons])
        mesh(p,'Pigment | '+c.name,vs,fs,c,smooth=items[0].data.polygons[0].use_smooth)
        discard.extend(items)
    bpy.data.batch_remove(ids=discard)
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('--scene',type=Path,default=Path(__file__).with_name('two_miles.py'))
    parser.add_argument('--length',type=int,default=300)
    parser.add_argument('--ranges',nargs='+')
    parser.add_argument('--span',type=int,nargs=2,help='Zero-based inclusive frame range')
    parser.add_argument('--sample',type=int,nargs='+')
    parser.add_argument('--preview',action='store_true')
    parser.add_argument('--empty',action='store_true')
    parser.add_argument('--save',action='store_true')
    parser.add_argument('--resume',action='store_true')
    args=parser.parse_args()
    out=args.out.resolve();out.mkdir(exist_ok=True,parents=True)
    s=setup(out,args.length)
    spec=importlib.util.spec_from_file_location('shot_design',args.scene.resolve())
    script=importlib.util.module_from_spec(spec);spec.loader.exec_module(script);script.stage(args.empty)
    s.frame_set(1)
    if args.scene.stem in ('scene','two_miles') and getattr(script,'BATCH',False):batch_static()
    if args.save:bpy.ops.wm.save_as_mainfile(filepath=str(out/('Sets.blend' if args.empty else 'Film.blend')),compress=True)
    if args.preview:
        s.render.resolution_percentage=42;s.eevee.taa_render_samples=4
    folder=out/('plates' if args.empty else 'samples' if args.sample else 'frames')
    folder.mkdir(exist_ok=True)
    if args.sample:
        for i in args.sample:
            s.frame_set(i+1);s.render.filepath=str(folder/f'{i:04d}.png')
            bpy.ops.render.render(write_still=True)
    else:
        s.render.filepath=str(folder/'####')
        if args.resume:
            for i in range(1,args.length+1):
                try:
                    with Image.open(folder/f'{i:04d}.png') as im:
                        if im.size!=(1080,1920):raise ValueError()
                        im.verify()
                except Exception:
                    s.frame_start=i;break
            else:return
        if args.ranges:
            for span in args.ranges:
                s.frame_start,s.frame_end=[int(j)+1 for j in span.split('-')]
                bpy.ops.render.render(animation=True)
            return
        if args.span:s.frame_start,s.frame_end=[i+1 for i in args.span]
        bpy.ops.render.render(animation=True)
if __name__=='__main__':main()
