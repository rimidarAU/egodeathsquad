import re, json, subprocess, wave, numpy as np
from scipy.signal import butter, sosfilt
SR=22050; TOTAL=3600.0
def read(p):
    with wave.open(p) as w: return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float64)/32768
def espeak(text,voice,speed,pitch,path):
    subprocess.run(["espeak-ng","-v",voice,"-s",str(speed),"-p",str(pitch),"-g","3","-w",path,text],check=True)
    return read(path)
def carrier_saw(n,f0=98.0):
    t=np.arange(n)/SR; out=np.zeros(n)
    for h in range(1,int(3800/f0)+1): out+=np.sin(2*np.pi*h*f0*t*(1+0.002*np.sin(2*np.pi*5*t)))/h
    return out/np.std(out)
def carrier_bell(n,f0=233.0):
    t=np.arange(n)/SR; out=np.zeros(n)
    for h in range(1,int(5000/f0)+1,2): out+=np.sin(2*np.pi*h*f0*t)/(h*h)
    out+=0.35*np.sin(2*np.pi*f0*2.76*t)*np.exp(-t*0.6)
    return out/np.std(out)
EDGES=np.geomspace(150,6000,25)
def vocode(mod,car,radio):
    car=np.pad(car,(0,max(0,len(mod)-len(car))))[:len(mod)]; mod=np.append(mod[0],mod[1:]-0.93*mod[:-1]); car=car[:len(mod)]; out=np.zeros(len(mod))
    lp=butter(2,28,"low",fs=SR,output="sos")
    for i in range(len(EDGES)-1):
        sos=butter(3,[EDGES[i],EDGES[i+1]],"band",fs=SR,output="sos")
        env=sosfilt(lp,np.abs(sosfilt(sos,mod)))*2.0
        out+=sosfilt(sos,car)*env
    if radio:
        out=sosfilt(butter(2,[300,3200],"band",fs=SR,output="sos"),out)
        out=np.tanh(out*2.2)/2.2
    out/=np.max(np.abs(out))+1e-9
    return out*0.85
def make(text,speaker):
    raw=f"m/raw_{abs(hash(text))%10**9}.wav"
    if speaker=="C": mod=espeak(text,"en-us+m4",80,8,raw); car=carrier_saw(len(mod)); radio=True
    else:            mod=espeak(text,"en-us+f3",92,62,raw); car=carrier_bell(len(mod)); radio=False
    mod=np.concatenate([mod,np.zeros(SR//3)]); mod/=np.max(np.abs(mod))+1e-9
    return vocode(mod,car,radio)
lines=[]; call=0; title=""
for ln in open("script2.txt"):
    ln=ln.strip()
    if ln.startswith("## CALL"):
        call+=1; title=ln.split("|",1)[1].strip(); continue
    m=re.match(r"^([CS]): (.+)$",ln)
    if m: lines.append((m.group(1),m.group(2),call,title))
print("utterances",len(lines),"calls",call,flush=True)
voices=[]; 
for k,(sp,tx,c,ti) in enumerate(lines):
    voices.append(make(tx,sp))
    if k%10==0: print("voiced",k,flush=True)
durs=[len(v)/SR for v in voices]
speech=sum(durs); calls=call
fixed=5.0+8.0+4.0*(calls-1)
gap_total=TOTAL-speech-fixed
print(f"speech {speech/60:.1f} min, gap budget {gap_total/60:.1f} min, avg gap {gap_total/len(lines):.1f}s",flush=True)
assert gap_total>0
rng=np.random.default_rng(21)
w=rng.uniform(0.5,1.5,len(lines)-1); gaps=w/w.sum()*(gap_total-2.0*len(lines))+2.0
N=int(TOTAL*SR)
col=np.zeros(N,np.float32); syn=np.zeros(N,np.float32); bed=np.zeros(N,np.float32)
meta=[]; t=5.0; prev_call=1
t_idx=np.arange(N)
def beep(f,dur,amp):
    tt=np.arange(int(dur*SR))/SR; return amp*np.sin(2*np.pi*f*tt)*np.hanning(len(tt))
def static(dur,amp):
    n=int(dur*SR); x=np.random.default_rng(int(t*100)%10**6).standard_normal(n)
    x=sosfilt(butter(2,[300,3400],"band",fs=SR,output="sos"),x)
    return amp*x*np.hanning(n)
for k,(sp,tx,c,ti) in enumerate(lines):
    if c!=prev_call:
        s=static(3.5,0.22); a=int(t*SR); bed[a:a+len(s)]+=s; t+=4.0; prev_call=c
    v=voices[k]; a=int(t*SR)
    if sp=="C": col[a:a+len(v)]+=v; bp=beep(1750,0.12,0.12)
    else:       syn[a:a+len(v)]+=v; bp=beep(1200,0.12,0.12)
    b=max(0,a-int(0.15*SR)); bed[b:b+len(bp)]+=bp[:N-b]
    meta.append(dict(i=k,speaker=sp,text=tx,call=c,title=ti,start=round(t,3),dur=round(len(v)/SR,3)))
    t+=len(v)/SR+(gaps[k] if k<len(gaps) else 0)
print("ends at",round(t,1),"s",flush=True)
hiss=sosfilt(butter(2,5500,"low",fs=SR,output="sos"),np.random.default_rng(5).standard_normal(N))
hum=0.4*np.sin(2*np.pi*60*np.arange(N)/SR)
bed+=(0.004*hiss+0.0009*hum).astype(np.float32)
def wr(p,x):
    x=np.clip(x,-1,1); w=wave.open(p,"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
wr("m/colonel.wav",col); wr("m/synth.wav",syn); wr("m/bed.wav",bed)
json.dump(meta,open("m/meta.json","w"),indent=1)
print("done",flush=True)
