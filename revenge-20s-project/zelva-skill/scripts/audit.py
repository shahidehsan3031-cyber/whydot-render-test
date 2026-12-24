"""Audit a decoded master frame by frame and export full-size QC stills."""
from pathlib import Path
import argparse, csv, json,subprocess
import numpy as np
from PIL import Image,ImageDraw
def frames(video):
    with subprocess.Popen(['ffmpeg','-v','error','-i',str(video),'-vf','fps=30,scale=180:320:flags=area','-an','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE) as worker:
        while True:
            raw=worker.stdout.read(180*320*3)
            if not raw:break
            yield np.frombuffer(raw,'uint8').reshape((320,180,3))
        if worker.wait():raise RuntimeError('Decode failed')
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('video',type=Path)
    parser.add_argument('--qc',nargs='*',type=int,default=[])
    args=parser.parse_args()
    folder=args.video.parent/(args.video.stem+' review');folder.mkdir(exist_ok=True)
    data=[];prev=None;thumbs=[];issues=[]
    for f,im in enumerate(frames(args.video)):
        small=im[::2,::2].astype('f')
        y=small@np.array([.213,.715,.072],'f')
        sat=1-small.min(2)/np.maximum(1,small.max(2))
        mad=0 if prev is None else abs(small-prev).mean()
        prev=small
        if y.std()<1 or (f and mad<.04):issues.append(f)
        data.append([f,f/30,mad,*np.percentile(y,[5,50,95]),*np.percentile(sat,[50,95]),(abs(np.diff(y,axis=1))>25).mean()*100])
        if f%15==0:thumbs.append((f,Image.fromarray(im)))
    with (folder/'frames.csv').open('w',newline='') as fp:
        out=csv.writer(fp);out.writerow('frame seconds change Y05 Y50 Y95 S50 S95 edges'.split())
        out.writerows(np.round(data,4))
    sheet=Image.new('RGB',(180*8,340*((len(thumbs)+7)//8)),'#191826')
    d=ImageDraw.Draw(sheet)
    for j,(f,t) in enumerate(thumbs):
        x=j%8*180;y=j//8*340;sheet.paste(t,(x,y));d.text((x+4,y+322),str(f))
    sheet.save(folder/'Continuity.jpg',quality=94)
    if args.qc:
        if not all(0<=i<len(data) for i in args.qc):raise ValueError('QC frame outside film')
        selector='+'.join(f'eq(n\\,{i})' for i in args.qc)
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(args.video),'-vf','fps=30,select='+selector,'-fps_mode','passthrough',str(folder/'still-%03d.png')],check=True)
    summary=dict(frames=len(data),qc_frames=sorted(set(args.qc)),inspect=issues,medians=dict(zip('change Y05 Y50 Y95 S50 S95 edges'.split(),np.median(np.asarray(data)[:,2:],axis=0).round(3).tolist())))
    (folder/'audit.json').write_text(json.dumps(summary,indent=2))
    print(summary)
if __name__=='__main__':main()
