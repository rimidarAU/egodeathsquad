import numpy as np, json, wave
SR=22050
dist=set(json.load(open("m/disturbed.json")))
meta=json.load(open("m/meta.json"))
def read(p):
    w=wave.open(p); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768; w.close(); return x
c=read("m/colonel.wav"); s=read("m/synth.wav"); b=read("m/bed.wav")
mix=c+s+0.9*b
rng=np.random.default_rng(77)
for m in meta:
    if m["i"] not in dist: continue
    a=int(m["start"]*SR); e=min(len(mix),int((m["start"]+m["dur"])*SR))
    n=e-a
    # dropouts: gate the whole mix in short random chops
    t=np.arange(n)/SR; gate=np.ones(n,np.float32)
    pos=0
    while pos<n:
        L=int(rng.uniform(0.03,0.18)*SR); 
        if rng.random()<0.45: gate[pos:pos+L]=rng.uniform(0,0.15)
        pos+=L+int(rng.uniform(0.2,1.2)*SR)
    mix[a:e]*=gate
    # crackle clicks and hiss bursts
    clicks=np.zeros(n,np.float32)
    k=rng.poisson(n/SR*60)
    idx=rng.integers(0,n,k); clicks[idx]=rng.uniform(-0.8,0.8,k)
    mix[a:e]+=clicks
    mix[a:e]+=0.12*np.sin(2*np.pi*(40+8*np.sin(t*3))*t)*gate*0.5
    mix[a:e]+=rng.normal(0,0.02,n).astype(np.float32)
mix=mix/max(1e-6,np.max(np.abs(mix)))*0.9
w=wave.open("m/mix_dist.wav","wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(mix,-1,1)*32767).astype(np.int16).tobytes()); w.close()
# per-frame disturbance flag for the renderer
fl=np.zeros(3600*12,bool)
for m in meta:
    if m["i"] in dist: fl[int(m["start"]*12):int((m["start"]+m["dur"])*12)+1]=True
np.save("m/dist_frames.npy",fl); print("flagged frames",int(fl.sum()))
