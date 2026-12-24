"""Burn timed captions into an exact, validated range of rendered frames."""
from pathlib import Path
import json,sys,subprocess,argparse
from PIL import Image,ImageFont,ImageDraw
from sound import mix
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
def captions(rows,frames):
    cards={}
    last=0
    for start,end,text in rows:
        if not (last<=start<end<=frames):raise ValueError(f'Caption timing error at {text}')
        last=end
        for size in range(84,42,-2):
            font=ImageFont.truetype(str(ROOT/'assets/fonts/Montserrat-ExtraBold.ttf'),size)
            x,y,r,b=font.getbbox(text,stroke_width=10)
            if r-x<866:break
        else:raise ValueError(f'Split the caption at {text}')
        tile=Image.new('RGBA',(r-x+10,b-y+12))
        d=ImageDraw.Draw(tile)
        d.text((5-x,6-y),text,font=font,fill='#E2AB07',stroke_width=10,stroke_fill='#0E080A')
        for i in range(start,end):
            alpha=min(1,(i-start+1)*.52,(end-i)*.54)
            cards[i]=(tile,alpha)
    return cards
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path);parser.add_argument('--project',type=Path,default=ROOT/'assets/example')
    parser.add_argument('--title');parser.add_argument('--length',type=int,default=300)
    args=parser.parse_args();out=args.out.resolve();project=args.project.resolve()
    cfg=json.loads((project/'edit.json').read_text(encoding='utf-8'))
    if args.title is None:
        args.title='Two Miles' if project in [(ROOT/'assets'/p).resolve() for p in ('example','rescue')] else project.name
    frames=args.length
    cards=captions(cfg['captions'],frames)
    mix(project,out,frames/30)
    cmd=['ffmpeg','-hide_banner','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-i',str(out/'Master.wav'),'-vf','scale=out_color_matrix=bt709,format=yuv420p,noise=alls=3:allf=t+u','-c:v','libx264','-preset','veryfast','-crf','15','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','224k','-movflags','+faststart',str(out/(args.title+'.mp4'))]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as ff:
        for i in range(frames):
            im=Image.open(out/f'frames/{i+1:04d}.png').convert('RGB')
            if im.size!=(1080,1920):raise ValueError('Render at 100 percent before mastering.')
            if i in cards:
                tile,a=cards[i]
                im.paste(tile,((1080-tile.width)//2,1514-tile.height//2),tile.getchannel('A').point(lambda k:round(k*a)))
            ff.stdin.write(im.tobytes())
        ff.stdin.close()
        if ff.wait():raise RuntimeError('Master encoding failed.')
    master=out/(args.title+'.mp4')
    for title,start,end in cfg.get('clips',[]):
        subprocess.run(['ffmpeg','-v','error','-y','-ss',str(start/30),'-i',str(master),'-t',str((end-start)/30),'-c:v','libx264','-preset','veryfast','-crf','15','-c:a','aac','-b:a','192k','-movflags','+faststart',str(out/(title+'.mp4'))],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(master),'-vf','scale=720:1280','-c:v','libx264','-preset','veryfast','-crf','20','-c:a','aac','-movflags','+faststart',str(out/(args.title+' - mobile.mp4'))],check=True)
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(master)]))
    video,audio=probe['streams'][:2]
    assert (video['width'],video['height'],video['r_frame_rate'],int(video['nb_frames']))==(1080,1920,'30/1',frames)
    assert audio['codec_type']=='audio' and abs(float(audio['duration'])-frames/30)<.04
    log=subprocess.run(['ffmpeg','-hide_banner','-i',str(master),'-af','loudnorm=print_format=json','-vn','-f','null','-'],capture_output=True,check=True).stderr.decode(errors='replace')
    loud=json.loads(log[log.rfind('{'):log.rfind('}')+1])
    (out/'quality.json').write_text(json.dumps(dict(metadata=probe,audio=loud),indent=2))
    print(frames,'frames at 30 fps',loud)
if __name__=='__main__':main()
