import numpy as np, json, subprocess, sys, bisect, textwrap, wave
from PIL import Image, ImageDraw, ImageFont
W,H,FPS,TOTAL=1280,720,12,3600
INTER="/usr/share/fonts/opentype/inter/Inter-Regular.otf"
meta=json.load(open("m/meta.json"))
starts=[m["start"] for m in meta]
def read(p):
    w=wave.open(p); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768; w.close(); return x
def env_for(path):
    x=read(path).astype(np.float64)**2; cs=np.concatenate([[0],np.cumsum(x)])
    edges=np.round(np.arange(TOTAL*FPS+1)*22050/FPS).astype(np.int64)
    e=np.sqrt(np.maximum(cs[edges[1:]]-cs[edges[:-1]],0)/np.maximum(np.diff(edges),1))
    p=np.percentile(e[e>0],95) if (e>0).any() else 1
    return np.clip(e/p,0,1).astype(np.float32)
def prep():
    np.save("m/env_c.npy",env_for("m/colonel.wav")); np.save("m/env_s.npy",env_for("m/synth.wav"))
    # mix
    c=read("m/colonel.wav"); s=read("m/synth.wav"); b=read("m/bed.wav")
    mix=c+s+0.9*b; mix=mix/max(1e-6,np.max(np.abs(mix)))*0.9
    w=wave.open("m/mix.wav","wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    w.writeframes((mix*32767).astype(np.int16).tobytes()); w.close()
    # subtitles (ASS, centred in the box at y=555) and SRT
    def ts(x,sep,ass=False):
        h=int(x//3600); m=int(x%3600//60); s_=x%60
        if ass: return f"{h}:{m:02d}:{s_:05.2f}"
        return f"{h:02d}:{m:02d}:{int(s_):02d}{sep}{int(round((s_-int(s_))*1000)):03d}"
    hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Inter,23,&H00D8F0DC,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0.3,0,1,1.2,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    with open("m/subs.ass","w") as f, open("out/codec_subtitles.srt","w") as g:
        f.write(hdr)
        for k,m in enumerate(meta):
            a=m["start"]; b_=a+m["dur"]+0.15
            txt="\\N".join(textwrap.wrap(m["text"],74))
            f.write(f"Dialogue: 0,{ts(a,'.',True)},{ts(b_,'.',True)},Default,,0,0,0,,{{\\pos(640,555)}}{txt}\n")
            g.write(f"{k+1}\n{ts(a,',')} --> {ts(b_,',')}\n"+"\n".join(textwrap.wrap(m["text"],74))+"\n\n")
    print("prep ok")
# ---------- static pieces ----------
def font(sz,mono=False): return ImageFont.truetype(INTER,sz)
def base_overlay(call,title):
    img=Image.new("LA",(W,H),(0,0)); d=ImageDraw.Draw(img)
    def box(x0,y0,x1,y1,lum,fill=None,wdt=2):
        if fill is not None: d.rectangle([x0,y0,x1,y1],fill=(fill,255))
        d.rectangle([x0,y0,x1,y1],outline=(lum,255),width=wdt)
    box(56,116,364,424,95); box(916,116,1224,424,95)
    box(396,116,884,424,110,fill=12)
    box(150,470,1130,640,120,fill=8,wdt=2)
    d.text((60,42),"CODEC",font=font(22),fill=(190,255))
    d.text((1220,42),f"CALL {call:02d} / 10",font=font(22),fill=(190,255),anchor="ra")
    d.text((640,42),title.upper(),font=font(22),fill=(230,255),anchor="ma")
    d.line([(60,78),(1220,78)],fill=(90,255),width=1)
    d.text((640,128),"141.37",font=font(46),fill=(225,255),anchor="ma")
    d.text((640,184),"FREQUENCY",font=font(15),fill=(140,255),anchor="ma")
    d.text((440,140),"PTT",font=font(18),fill=(200,255))
    d.text((60,436),"COLONEL (EFFIGY)",font=font(19),fill=(190,255))
    d.text((916,436),"SYNTHSONA",font=font(19),fill=(190,255))
    d.text((520,408),"COL",font=font(15),fill=(140,255),anchor="ma")
    d.text((760,408),"SYN",font=font(15),fill=(140,255),anchor="ma")
    return np.asarray(img).astype(np.float32)/255.0  # [...,0]=luma,[...,1]=alpha
def portrait(path):
    im=Image.open(path).convert("LA"); a=np.asarray(im).astype(np.float32)/255.0
    return a[...,0],a[...,1]
ov_cache={}
DIST=np.load("m/dist_frames.npy")
EFF=portrait("m/effigy.png"); SYN=portrait("m/synth_gray.png")
SYN=(SYN[0],np.ones_like(SYN[1]))
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
VIG=1-0.35*(((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2))**2)/2
def frame_at(i,env_c,env_s,calls_at):
    t=i/FPS
    k=bisect.bisect_right(starts,t)-1
    cur=meta[k] if k>=0 and t<meta[k]["start"]+meta[k]["dur"]+0.15 else None
    spk=cur["speaker"] if cur else None
    call=cur["call"] if cur else (meta[max(k,0)]["call"])
    title=cur["title"] if cur else meta[max(k,0)]["title"]
    if call not in ov_cache: ov_cache[call]=base_overlay(call,title)
    ov=ov_cache[call] if True else None
    rng=np.random.default_rng(i)
    canvas=np.full((H,W),0.06,np.float32)*VIG + rng.normal(0,0.012,(H,W)).astype(np.float32)
    ec=float(env_c[i]); es=float(env_s[i])
    fc=(0.55+0.45*(spk=="C"))+0.25*ec*(spk=="C"); fs=(0.55+0.45*(spk=="S"))+0.25*es*(spk=="S")
    for (lum,al),x0,y0,f in ((EFF,56+8,116+8,fc),(SYN,916+8,116+8,fs)):
        a=al*f; sub=canvas[y0:y0+300,x0:x0+300]
        canvas[y0:y0+300,x0:x0+300]=sub*(1-a)+lum*f*al
    canvas=canvas*(1-ov[...,1])+ov[...,0]*ov[...,1]
    # meters: 10 segments per column
    for col,(x0,lvl) in enumerate(((504,ec if spk=="C" else 0.0),(744,es if spk=="S" else 0.0))):
        lit=int(round(lvl*10))
        for seg in range(10):
            y1=390-seg*14; y0=y1-10
            on = seg<lit
            canvas[y0:y1,x0:x0+28]=0.85 if on else 0.13
    # PTT lamp
    canvas[150:162,420:432]=0.0
    if spk: 
        yy_,xx_=np.mgrid[150:162,420:432]; m_=((yy_-156)**2+(xx_-426)**2)<=36
        canvas[150:162,420:432][m_]=0.95
    # scanlines and transition static
    canvas[::2]*=0.86
    if DIST[i]:
        canvas+=rng.normal(0,0.22,(H,W)).astype(np.float32)
        for _ in range(int(rng.integers(3,7))):
            r0=int(rng.integers(0,H-40)); hgt=int(rng.integers(4,34))
            canvas[r0:r0+hgt]=np.roll(canvas[r0:r0+hgt],int(rng.integers(-70,71)),axis=1)
        for r_ in rng.integers(0,H,int(rng.integers(4,12))):
            canvas[r_:r_+2]=np.minimum(1,canvas[r_:r_+2]+0.6)
        canvas*=float(rng.uniform(0.82,1.08))
    nxt=bisect.bisect_right(starts,t)
    if nxt<len(meta) and meta[nxt]["call"]!=call and 0<=meta[nxt]["start"]-t<=3.5 or (t<4.5):
        canvas+=rng.normal(0,0.16,(H,W)).astype(np.float32)
        sh=rng.integers(-18,19,H//6)
        for r,s_ in enumerate(sh): canvas[r*6:(r+1)*6]=np.roll(canvas[r*6:(r+1)*6],s_,axis=1)
    canvas=np.clip(canvas,0,1)
    rgb=np.stack([canvas*0.34,canvas*0.92,canvas*0.46],-1)
    return (np.clip(rgb,0,1)*255).astype(np.uint8)
def seg(a,b,path):
    env_c=np.load("m/env_c.npy"); env_s=np.load("m/env_s.npy")
    p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
        "-c:v","libx264","-preset","veryfast","-crf","22","-pix_fmt","yuv420p","-g","48",path],stdin=subprocess.PIPE)
    for i in range(a,b): p.stdin.write(frame_at(i,env_c,env_s,None).tobytes())
    p.stdin.close(); p.wait(); print("seg done",a,b,flush=True)
if __name__=="__main__":
    if sys.argv[1]=="prep": prep()
    elif sys.argv[1]=="test":
        import time; env_c=np.load("m/env_c.npy"); env_s=np.load("m/env_s.npy")
        t0=time.time(); 
        for m_ in (30,200,2400):
            i=int(m_*FPS)
            Image.fromarray(frame_at(i,env_c,env_s,None)).save(f"m/test_{m_}.png")
        print("per frame",(time.time()-t0)/3)
    elif sys.argv[1]=="seg": seg(int(sys.argv[2]),int(sys.argv[3]),sys.argv[4])
