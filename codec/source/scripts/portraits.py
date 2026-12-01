import numpy as np, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
# synthsona: flipped reference, grayscale, square crop of head and shoulders
s=Image.open("v2/synth_left.png").convert("L").crop((250,0,1750,1500)).resize((300,300),Image.LANCZOS)
s.save("m/synth_gray.png")
# effigy: simple grayscale officer bust with a text-field face (drawn at 2x)
S=2; N=300*S
im=Image.new("LA",(N,N),(0,0))
d=ImageDraw.Draw(im)
def P(pts): return [(x*S,y*S) for x,y in pts]
# uniform: jacket body with gradient-like banding
d.polygon(P([(30,300),(46,252),(110,222),(150,220),(190,222),(254,252),(270,300)]),fill=(84,255))
d.polygon(P([(60,262),(150,226),(240,262),(262,300),(38,300)]),fill=(62,255))
d.polygon(P([(44,262),(60,256),(60,300),(38,300)]),fill=(44,255))           # sleeve seam
d.polygon(P([(256,262),(240,256),(240,300),(262,300)]),fill=(44,255))
# collar and shirt
d.polygon(P([(118,222),(150,212),(182,222),(176,236),(150,246),(124,236)]),fill=(30,255))
d.polygon(P([(128,224),(150,218),(172,224),(150,250)]),fill=(206,255))     # shirt
# lapels with piping
d.polygon(P([(118,226),(134,226),(150,300),(120,300),(100,262)]),fill=(116,255))
d.polygon(P([(182,226),(166,226),(150,300),(180,300),(200,262)]),fill=(116,255))
d.line(P([(134,226),(150,300)]),fill=(228,255),width=2*S)
d.line(P([(166,226),(150,300)]),fill=(228,255),width=2*S)
d.line(P([(100,262),(120,300)]),fill=(170,255),width=S)
d.line(P([(200,262),(180,300)]),fill=(170,255),width=S)
# tie with knot and tip
d.polygon(P([(144,236),(156,236),(158,250),(152,256),(142,250)]),fill=(70,255))
d.polygon(P([(145,256),(155,256),(160,300),(150,308),(140,300)]),fill=(150,255))
d.line(P([(150,262),(150,300)]),fill=(190,255),width=S)
# buttons down the placket
for by in (276,290):
    d.ellipse(P([(147,by-3),(153,by+3)])[0]+P([(147,by-3),(153,by+3)])[1],fill=(235,255))
# shoulder boards with bars
d.polygon(P([(58,254),(96,236),(106,250),(68,268)]),fill=(214,255))
d.polygon(P([(242,254),(204,236),(194,250),(232,268)]),fill=(214,255))
for k in range(3):
    d.line(P([(72+k*9,262-k*2),(80+k*9,256-k*2)]),fill=(40,255),width=2*S)
    d.line(P([(228-k*9,262-k*2),(220-k*9,256-k*2)]),fill=(40,255),width=2*S)
# ribbon row on the left chest
for k,lum in enumerate((150,235,90,200)):
    d.rectangle([(108+k*7)*S,(270)*S,(114+k*7)*S,(276)*S],fill=(lum,255))
# pocket flaps
d.polygon(P([(68,282),(106,276),(108,294),(70,298)]),fill=(56,255))
d.line(P([(68,282),(106,276)]),fill=(170,255),width=S)
d.polygon(P([(192,282),(232,276),(230,294),(190,298)]),fill=(56,255))
d.line(P([(192,282),(232,276)]),fill=(170,255),width=S)
# belt
d.rectangle([38*S,300*S,262*S,307*S],fill=(30,255))
d.rectangle([140*S,298*S,160*S,309*S],fill=(180,255))
d.rectangle([144*S,301*S,156*S,306*S],fill=(60,255))
d.ellipse(P([(96,70),(204,236)])[0]+P([(96,70),(204,236)])[1],fill=(18,255))                          # head mass
d.polygon(P([(74,96),(150,40),(226,96),(236,116),(150,104),(64,116)]),fill=(110,255))                  # peaked cap
d.polygon(P([(64,116),(150,104),(236,116),(240,126),(150,116),(60,126)]),fill=(35,255))               # cap brim
d.ellipse(P([(138,62),(162,86)])[0]+P([(138,62),(162,86)])[1],fill=(220,255))                         # cap badge
mask=Image.new("L",(N,N),0); md=ImageDraw.Draw(mask); md.ellipse([96*S,70*S,204*S,236*S],fill=255)
txt=" ".join(open("narration.txt").read().replace("##","").split())
f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",8*S)
layer=Image.new("L",(N,N),0); ld=ImageDraw.Draw(layer)
ci=0
for y in range(78,232,9):
    line=txt[ci:ci+26]; ci=(ci+19)%max(1,len(txt)-40)
    for k,ch in enumerate(line):
        x=104+k*4.1; dx=(x-150)/50; dy=(y-150)/80
        b=max(0,1-(dx*dx+dy*dy))
        ld.text((x*S,y*S),ch,font=f,fill=int(60+190*b))
layer=Image.composite(layer,Image.new("L",(N,N),0),mask)
d2=Image.new("LA",(N,N),(0,0)); d2.putalpha(Image.new("L",(N,N),0))
im=Image.alpha_composite(im.convert("RGBA"),Image.merge("RGBA",[layer,layer,layer,layer])).convert("LA")
d=ImageDraw.Draw(im)
glow=Image.new("L",(N,N),0); gd=ImageDraw.Draw(glow)
for cx in (128,172):
    gd.ellipse([(cx-13)*S,(218-5)*S,(cx+13)*S,(218+5)*S],fill=255)
g2=glow.filter(ImageFilter.GaussianBlur(10*S))
im=Image.alpha_composite(im.convert("RGBA"),Image.merge("RGBA",[g2,g2,g2,g2])).convert("LA")
d=ImageDraw.Draw(im)
for cx in (128,172):
    d.ellipse([(cx-12)*S,(218-4)*S,(cx+12)*S,(218+4)*S],fill=(250,255))
im=im.resize((300,300),Image.LANCZOS)
im.save("m/effigy.png"); print("ok")
