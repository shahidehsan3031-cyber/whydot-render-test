"""Create a stereo bed, action accents and side-chained narration mix offline."""
import json,subprocess
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from scipy.ndimage import maximum_filter1d,uniform_filter1d
R=48000
def mix(project,out,seconds):
    cfg=json.loads((project/'edit.json').read_text(encoding='utf-8'))
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(project/'voice.wav'),'-ar',str(R),'-ac','2','-f','f32le','-'])
    v=np.frombuffer(raw,'<f4').reshape(-1,2)
    n=round(seconds*R)
    if len(v)>n+R//30:raise ValueError('Voice track exceeds the picture duration.')
    v=np.pad(v[:n],((0,max(0,n-len(v))),(0,0)))
    v*=.78/max(.001,np.max(abs(v)))
    t=np.arange(n)/R;random=np.random.default_rng(576)
    bed=np.zeros((n,2));fx=bed.copy()
    def band(lo,hi):
        return sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),random.normal(size=n))
    def env(x,d):return np.exp(-((t-x)/d)**2)
    def tone(freq):return np.sin(2*np.pi*freq*t)
    for x,f,d in cfg.get('chords',[]):
        for c in range(2):
            detune=1+.002*c
            bed[:,c]+=env(x,d)*(.058*tone(f)+.031*tone(f*1.5*detune)+.019*tone(f*2.38*detune)+.013*tone(f*3*detune))
    for event in cfg.get('layers',[]):
        source=(project/event['file']).resolve()
        if not source.is_relative_to(project.resolve()) or not source.is_file():
            raise ValueError('Each sound layer must be a local project file.')
        start=round(event['start']*R)
        if not 0<=start<n:raise ValueError('Sound cue starts outside the film.')
        samples=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(source),'-t',str((n-start)/R),'-ar',str(R),'-ac','2','-f','f32le','-'])
        clip=np.frombuffer(samples,'<f4').reshape(-1,2)[:n-start]
        fx[start:start+len(clip)]+=clip*10**(event.get('gain_db',-12)/20)
    for c in range(2):
        if 'forest' in cfg:
            air=np.clip((cfg['forest']-t)*4,0,1)
            fx[:,c]+=(.103*band(85,540)+.018*band(820,4000))*air*(.77+.22*tone(.66))
            fx[:,c]+=(.023*band(420,2110)+.017*band(5700,7900)*(.77+.21*tone(13.2)))*(1-air)
        for x in cfg.get('rush',[]):fx[:,c]+=.27*env(x,.19)*band(160,2050)
        for x in cfg.get('steps',[]):fx[:,c]+=env(x,.098)*(.107*band(140,6500)+.23*band(110,590))
        for x in cfg.get('calls',[]):
            fx[:,c]+=.012*env(x,.094)*np.sin(2*np.pi*(t*2020-1147*(t-x)**2))
    for x in cfg.get('hits',[]):
        u=np.maximum(0,t-x)
        fx+=(.19*np.sin(2*np.pi*(42*u-3.1*np.exp(-u*21)+3.1))*np.exp(-u*4.5))[:,None]
    for x,f in cfg.get('bells',[]):
        u=np.maximum(t-x,0)
        bed+=(.067*np.exp(-u*1.32)*(1-np.exp(-u*66))*(tone(f)+.46*tone(f*2.01)+.17*tone(f*3.07)))[:,None]
    speech=uniform_filter1d(maximum_filter1d(abs(v).max(1),7200),10560)
    duck=1-.51*np.clip(speech*4,0,1)
    fade=np.clip(np.minimum(t/.056,(seconds-t)/.52),0,1)[:,None]
    for name,y in [('Score',bed),('Foley',fx),('Mix',v+(bed+fx)*duck[:,None])]:
        write(out/(name+'.wav'),R,(y*fade).astype('f'))
    source=str(out/'Mix.wav')
    base=['ffmpeg','-nostdin','-hide_banner','-y','-i',source,'-af']
    target='loudnorm=I=-17:TP=-1.5:LRA=6:print_format=json'
    log=subprocess.run(base+[target,'-f','null','-'],capture_output=True,check=True).stderr.decode(errors='replace')
    data=json.loads(log[log.rfind('{'):log.rfind('}')+1])
    # Silence and very short previews have no measurable integrated loudness.
    if not all(np.isfinite(float(data[k])) for k in ('input_i','input_lra','input_tp','input_thresh','target_offset')):
        peak=max(.001,float(np.max(abs((v+(bed+fx)*duck[:,None])*fade))))
        gain=min(1.,.82/peak)
        subprocess.run(base+['volume='+str(gain),'-ar','48000',str(out/'Master.wav')],check=True,capture_output=True)
        return
    target+=':measured_I={input_i}:measured_LRA={input_lra}:measured_TP={input_tp}:measured_thresh={input_thresh}:offset={target_offset}:linear=true'.format(**data)
    subprocess.run(base+[target,'-ar','48000',str(out/'Master.wav')],check=True,capture_output=True)
