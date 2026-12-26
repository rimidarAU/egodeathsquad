/* What you see from the surface of star 1. Light is traced backwards from the eye, pixel by pixel.

   Two pictures share one shader:
   PAIR      both stars. Space is treated as standing still, bent by both at once: psi = 1 + s, slowing = (1 - s)/(1 + s), s = m1/2p1 + m2/2p2,
             which is exact for one star alone and an approximation for two. Light then bends as it would in glass of index psi^3/(1 - s).
             The eye's own speed round the orbit is added as a shift in the direction and colour of the background sky.
   COLLAPSE  one spinning hole (the tracer from the parent page), seen from the surface of a ball of matter in free fall. An illustration.
   The picture turns with the other star. In real time the sky goes round too fast to see, so it is drawn as the rings it would blur into. */
(function (root) {
  'use strict';
  var TILT = 50 * Math.PI / 180, UP = 1.07;                                       // where on the star you stand: 50 degrees round from the point facing the other star
  function iso(R, m) { return (R - m + Math.sqrt(R * R - 2 * m * R)) / 2; }       // the radius these coordinates use

  /* how the pair looks at separation r: sizes, bulges and the eye */
  function scene(f, r, sink) {
    var a = f.a, b = f.b, p1 = iso(a.R, a.m), p2 = iso(b.R, b.m), d = r - (a.R - p1) - (b.R - p2), e = UP * p1, k = 1.1 * Math.pow(f.R / r, 3), flat = function (s) { var w = 2 * Math.PI * s.spin / 299792.458; return 0.4 * w * w * s.R * s.R * s.R / s.m; };
    var t1 = Math.min(0.13, k * b.m / a.m), t2 = Math.min(0.13, k * a.m / b.m);
    e *= 1 + t1 * (1.5 * Math.cos(TILT) * Math.cos(TILT) - 0.5) * 0.9;
    return { m1: a.m, m2: b.m, p1: p1, p2: p2, d: d * (1 - 0.27 * (sink || 0)), t1: t1, t2: t2, o1: flat(a), o2: flat(b), eye: [e * Math.cos(TILT), 0, e * Math.sin(TILT)] };
  }
  /* which way to look, in the upright plane through both centres, to see the middle of the other star: the angle above the ground */
  function aim(s) {
    function miss(el) {
      var c = Math.cos(TILT), n = Math.sin(TILT), x = s.eye[0], z = s.eye[2], tx = Math.cos(el) * n + Math.sin(el) * c, tz = -Math.cos(el) * c + Math.sin(el) * n, i, h, p, q, w, g, a, b, m = 1e9, sd = 0;
      p = Math.hypot(x, z); q = Math.hypot(x - s.d, z); w = s.m1 / 2 / p + s.m2 / 2 / q; g = Math.pow(1 + w, 3) / (1 - w); tx *= g; tz *= g;
      for (i = 0; i < 400; i++) {
        p = Math.hypot(x, z); q = Math.hypot(x - s.d, z); w = s.m1 / 2 / p + s.m2 / 2 / q; g = Math.pow(1 + w, 3) / (1 - w); if (p < s.p1 * 0.8) return -1e3;
        h = Math.min(0.06 * p, 0.2 * q + 0.02) / g; var k = g * (3 / (1 + w) + 1 / (1 - w)), ax = -k * (s.m1 / 2 * x / (p * p * p) + s.m2 / 2 * (x - s.d) / (q * q * q)), az = -k * z * (s.m1 / 2 / (p * p * p) + s.m2 / 2 / (q * q * q));
        tx += ax * h * g; tz += az * h * g; b = (z * tx - (x - s.d) * tz) / Math.hypot(tx, tz); if (q < m) { m = q; sd = b; } if (q < 0.5 * s.p2 || (x > s.d && tx > 0)) break;
        x += tx * h; z += tz * h;
      }
      return sd;                                                                  // above zero: passed over the top
    }
    var lo = -0.5, hi = 1.5, i, m; for (i = 0; i < 22; i++) { m = (lo + hi) / 2; if (miss(m) > 0) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }

  /* ---------- the collapse: eye, speed and axes in the space round the hole ---------- */
  function lf(a, q, x, r) { var R = r * r + a * a; return { l: [1, (r * x[0] + a * x[1]) / R, (r * x[1] - a * x[0]) / R, x[2] / r], f: r * r * (2 * r - q * q) / (r * r * r * r + a * a * x[2] * x[2]) }; }
  function dot(m, u, v) { var a = 0, b = 0; for (var i = 0; i < 4; i++) { a += m.l[i] * u[i]; b += m.l[i] * v[i]; } return -u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + u[3] * v[3] + m.f * a * b; }
  function fallTo(f) {                                                            // free fall from rest at the size of the merged star, in units of the hole's mass
    if (f.drop) return f.drop;
    var h = f.hole, km = h.m * 1.476625038, from = Math.max(2.2, Math.cbrt(2) * f.R / km), root_ = Math.sqrt(1 - h.a * h.a - h.q * h.q), rp = 1 + root_, rm = 1 - root_, end = Math.max(0.3, rm * 1.06);
    function when(r) { var e = Math.acos(2 * r / from - 1); return Math.sqrt(from * from * from / 8) * (e + Math.sin(e)); }
    return f.drop = { from: from, rp: rp, end: end, total: when(end), cross: when(rp) / when(end), seconds: when(end) * km / 299792.458,
      at: function (p) { var lo = end, hi = from, m, i; for (i = 0; i < 40; i++) { m = (lo + hi) / 2; if (when(m) > p * this.total) lo = m; else hi = m; } return (lo + hi) / 2; } };
  }
  function faller(f, r) {
    var D = fallTo(f), a = f.hole.a, q = f.hole.q, c = Math.sin(TILT), sn = Math.cos(TILT), x = [r * sn, a * sn, r * c], m = lf(a, q, x, r), w = -Math.sqrt(Math.max(0, 2 / r - 2 / D.from));
    var v = [w * sn, 0, w * c], s = m.l[1] * v[0] + m.l[3] * v[2], A = m.f - 1, B = m.f * s, G = 1 + w * w + m.f * s * s, ut = Math.abs(A) < 1e-9 ? -G / (2 * B) : (-B - Math.sqrt(Math.max(0, B * B - A * G))) / A;   // the root that runs forwards in time
    var e = [[ut, v[0], v[1], v[2]]];
    [[0, -x[0], -x[1], -x[2]], [0, 0, 0, 1], [0, -x[1], x[0], 0]].forEach(function (y) {
      y = y.slice(); for (var pass = 0; pass < 2; pass++) e.forEach(function (z, i) { var k = dot(m, y, z) * (i ? 1 : -1); for (var j = 0; j < 4; j++) y[j] -= k * z[j]; });
      var n = Math.sqrt(dot(m, y, y)); e.push(y.map(function (z) { return z / n; }));
    });
    return { x: x, e: e, m: m };
  }

  var VS = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
  var FS = `#version 300 es
precision highp float; precision highp int; out vec4 o;
uniform vec2 R; uniform mat3 V; uniform float zoom,seed,white,alpha,T; uniform int mode,N;
uniform vec3 X,hd; uniform vec4 S,W,Q; uniform float d,sky0,blur,rot1,rot2,spd,crack,heat,own,glow;      // S: m1,m2,p1,p2  W: tides, flattening  Q: charges, spin marks
uniform vec4 E0,E1,E2,E3; uniform float a,q,dark;
uint hs(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
float ease(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}                     // smoothstep, but safe with a above b
float h(vec3 p){return float(hs(uvec3(ivec3(floor(p))+4096))>>8u)/16777216.;}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.52+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.14+ns(p*8.7)*.07;}
vec3 tint(float t){t=min(t,1.9);return clamp(vec3(1.45-.35*t,.55+.45*min(t,1.2)-.12*max(t-1.2,0.),.12+.72*t),0.,1.6);}
vec3 rz(vec3 v,float t){float c=cos(t),s=sin(t);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
vec3 stars(vec3 e,float g,float px){
 vec3 b=normalize(vec3(.35,.5,.79)+vec3(h(vec3(seed,1,1)),h(vec3(seed,2,1)),0.)*.8);float w=dot(e,b);
 float n=fb(e*3.+seed),band=exp(-w*w*16.),dust=ease(.42,.68,fb(e*6.5+20.+seed))*exp(-w*w*70.);
 vec3 c=(vec3(.75,.62,.5)*band*(.12+.55*n*n)*(1.-.85*dust)+vec3(.22,.3,.55)*.05*n);
 for(int k=0;k<3;k++){float s=k==0?26.:k==1?55.:110.;vec3 J=e*s,i=floor(J);float v=h(i+float(k)*57.+seed),lim=k==2?.955-.05*band:.965;
  if(v>lim){vec3 u=vec3(h(i+301.),h(i+507.),h(i+709.))*.5+.25;float m=(v-lim)/(1.-lim),rad=max(k==0?.055:.075,px*s*.85),r=length(J-i-u)/rad;
   float br=(k==0?3.4:k==1?1.8:.9)*(.25+m*m*1.6)*min(1.,pow((k==0?.055:.075)/(px*s*.85+1e-5),1.4));
   c+=tint(.45+1.1*h(i+91.))*br*exp(-r*r*2.2)*ease(.13,.03,px);}}
 return c;}
/* the same sky, turning too fast to see: every star is a circle round the axis of the orbit */
vec3 rings(vec3 e,float px){
 float t=acos(clamp(e.z,-1.,1.)),sn=max(sin(t),.05);vec3 c=vec3(.10,.085,.075)*(.55+.9*ns(vec3(t*5.,seed,2.)))+vec3(.012,.016,.03);
 for(int k=0;k<3;k++){float s=k==0?34.:k==1?90.:210.,u=t*s,i=floor(u),v=h(vec3(i,float(k),seed)),wd=max(k==0?.07:.13,px*s*.8),x=(u-i-.3-.4*h(vec3(i,9.,seed)))/wd;
  c+=tint(.45+1.1*h(vec3(i,5.,seed)))*exp(-x*x)*v*v*v*(k==0?.85:k==1?.5:.32)*min(1.,(k==0?.07:.13)/wd)/sqrt(sn);}
 return c;}
vec3 sky(vec3 e,float g,float px){
 float be=spd,y=-e.y,D=1./(1.-be*y);vec3 v=e*sqrt(max(1.-be*be,0.))*D;v.y=-(y-be)*D;v=normalize(v);g*=sqrt(max(1.-be*be,0.))*D;    // you move towards -y
 vec3 c=blur>.99?rings(v,px):mix(stars(rz(v,sky0),g,px),rings(v,px),blur);float k=clamp(g,.12,2.2);return c*mix(vec3(1.),tint(k)*1.05,.7)*pow(k,1.2);}
/* noise in many sizes; sizes too small for the picture (fp: one pixel, in star radii) fade out, so nothing shimmers */
float grain(vec3 p,float f0,float fp){float s=0.,a=.5,f=1.;for(int i=0;i<6;i++){s+=a*clamp(1.6-fp*f0*f*2.2,0.,1.)*(ns(p*f+float(i)*19.)-.5);a*=.56;f*=2.07;}return s;}
vec3 h3(vec3 p){uvec3 v=uvec3(ivec3(p)+4096)*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v>>8u)/16777216.;}
/* a crust broken into plates: x is the distance to the nearest edge, y a number for each plate */
vec2 plates(vec3 p){vec3 i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),j=i+g,q3=h3(j),q=g+q3-f;float e=dot(q,q);if(e<a){b=a;a=e;id=fract(q3.x*7.+q3.y*3.);}else if(e<b)b=e;}return vec2(sqrt(b)-sqrt(a),id);}
/* a star's skin. Real skins are smoother than any ball ever made; the marks are here to show the turning.
   0 is you (ember), 1 the other star (blue-white). Rotating: streaks along the turn, and two hot spots off the axis, as pulsars have. Charged: tinted by sign, with bright threads */
vec3 skin(vec3 u,int s,float rot,float mu,float fp){
 vec3 r=rz(u,-rot),o=vec3(float(s)*17.+seed);float ch=s==0?Q.x:Q.y,sp=s==0?Q.z:Q.w,l=0.,m=0.,th=acos(clamp(abs(u.z),0.,1.));
 for(int k=0;k<4;k++){float f=k==0?5.:k==1?13.:k==2?31.:70.;l+=(k==0?.55:k==1?.42:k==2?.26:.16)*clamp(1.6-fp*f*2.2,0.,1.)*(ns(vec3(u.z*f+o.x,float(k)*7.,2.))-.5);}
 if(blur<.99){vec3 p=r*(sp>0.?vec3(1.7,1.7,5.):vec3(2.6))+o,w=vec3(ns(p*1.3),ns(p*1.3+31.),ns(p*1.3+57.))-.5;m=grain(p+1.7*w,2.6,fp)*1.25;
  float cell=clamp(1.4-fp*34.,0.,1.);if(cell>0.)m+=cell*.11*(ease(.0,.35,plates(r*20.+o+w).x)-.6);}
 float t=clamp(.52+1.25*mix(m,l,blur),0.,1.),k1=ease(.05,.55,t),k2=ease(.48,.98,t);
 vec3 c=s==0?mix(mix(vec3(.09,.012,.012),vec3(.78,.17,.025),k1),vec3(1.7,.80,.24),k2):mix(mix(vec3(.025,.06,.27),vec3(.15,.38,1.0),k1),vec3(1.15,1.32,1.6),k2);
 if(ch!=0.){vec3 q=ch>0.?vec3(1.35,.50,.10):vec3(.14,.50,1.4);c=mix(c,q*(.15+1.25*t),.45);
  if(blur<.99){float n=abs(ns(r*6.+o+2.*vec3(ns(r*5.+o),ns(r*5.+o+9.),ns(r*5.+o+23.)))-.5);c+=q*1.2*(1.-blur)*ease(.032+fp*2.,.0,n)*clamp(1.3-fp*9.,0.,1.);}}
 if(sp>0.){float e=mix(exp(-(1.-abs(dot(r,vec3(.42,0.,.9075))))*75.),.4*exp(-(th-.433)*(th-.433)/.0169),blur);c+=e*(s==0?vec3(2.6,1.5,.7):vec3(1.7,2.0,2.5));}
 if(crack>0.&&blur<.99){vec3 p=r*3.1+o;p+=.55*(vec3(ns(p*2.6),ns(p*2.6+9.),ns(p*2.6+17.))-.5);vec2 v=plates(p);float e=v.x,wd=.008+.03*crack*crack+fp*2.;
  c*=1.-crack*.35*v.y;c+=crack*(vec3(3.4,1.75,.62)*ease(wd,wd*.25,e)+vec3(1.25,.34,.06)*exp(-e*13.)*.7);}
 return c*pow(vec3(max(mu,.015)),s==0?vec3(.34,.5,.62):vec3(.62,.48,.34));}
vec4 surf(vec3 x,out float D1,out float D2){vec3 y=x-vec3(d,0,0);float r1=length(x),r2=length(y);vec3 u=x/r1,w=y/r2;
 D1=r1-S.z*(1.+W.x*(1.5*u.x*u.x-.5)-W.z*(1.5*u.z*u.z-.5));D2=r2-S.w*(1.+W.y*(1.5*w.x*w.x-.5)-W.w*(1.5*w.z*w.z-.5));return vec4(r1,r2,0.,0.);}
vec3 bend(vec3 x,out float n,out float s){vec3 y=x-vec3(d,0,0);float a1=length(x),a2=length(y);s=.5*S.x/a1+.5*S.y/a2;float p=1.+s,k=1.-s;n=p*p*p/k;
 return -n*(3./p+1./k)*(.5*S.x*x/(a1*a1*a1)+.5*S.y*y/(a2*a2*a2));}
vec3 lines(vec3 x,float ds,vec4 r){                                                                       // the electric field: level sets of its flux, drawn as eight fans round the line of centres
 float c1=x.x/r.x,c2=(x.x-d)/r.y,t=abs(Q.x)+abs(Q.y),F=(Q.x*c1+Q.y*c2)/t,ph=atan(x.z,x.y),E1=Q.x*S.z*S.z/(r.x*r.x),E2=Q.y*S.w*S.w/(r.y*r.y),e=abs(E1)+abs(E2);
 float w=abs(fract(F*5.+.5)-.5)/.13,fan=pow(.5+.5*cos(ph*8.+seed),5.);float g=exp(-w*w)*fan*pow(e,.55)*exp(-min(r.x/S.z,r.y/S.w)*.22);
 vec3 c=mix(vec3(.15,.5,1.3),vec3(1.3,.5,.1),ease(-.35,.35,(E1+E2)/max(e,1e-6)));return c*g*ds*.24;}
vec3 rim(int s){float q=s==0?Q.x:Q.y;vec3 c=s==0?vec3(1.15,.42,.12):vec3(.35,.62,1.35);return q==0.?c:mix(c,q>0.?vec3(1.35,.55,.12):vec3(.14,.5,1.4),.5);}
void pair(vec3 n0,out vec3 c){
 vec3 x=X,p,g,y;float n,s,D1,D2,n2,s2,e1,e2,s0,L=0.,px0=2.*zoom/min(R.x,R.y*1.25),a1=9.,a2=9.,hz=.03*S.z;vec3 air=vec3(0.);c=vec3(0.);int end=0;g=bend(x,n,s);s0=(1.-s)/(1.+s);p=n0*n;vec4 r=surf(x,D1,D2);
 for(int i=0;i<N;i++){
  float m=min(D1,D2),H=min(max(.4*m,.05),.11*min(r.x,r.y));if(r.x>2.*d+80.&&dot(x,p)>0.){end=1;break;}
  vec3 t=p/n,xm=x+t*H*.5,gm=bend(xm,n2,s2);if(s2>.98)break;y=x+(p+g*H*.5)/n2*H;p+=gm*H;vec4 r2=surf(y,e1,e2);
  if(Q.x!=0.||Q.y!=0.){vec3 z=mix(x,y,h(vec3(gl_FragCoord.xy,float(i)))),z2=z-vec3(d,0,0);c+=lines(z,H,vec4(length(z),length(z2),0.,0.))*glow;}
  if(heat>0.){vec3 z=xm-vec3(d*S.z/(S.z+S.w),0,0);float k=dot(z,z)/(S.z*S.z);c+=heat*H*vec3(1.2,.72,.38)*.16*exp(-k*3.2);}
  air+=H/hz*(rim(1)*.085*exp(-max(.5*(D2+e2),0.)/hz)+rim(0)*.03*exp(-max(.5*(D1+e1),0.)/hz));                       // a thin glowing air hugs each star
  if(e1<0.||e2<0.){bool one=e1<e2;vec3 lo=x,hi=y,z;float f1,f2;for(int j=0;j<7;j++){z=.5*(lo+hi);surf(z,f1,f2);if((one?f1:f2)<0.)hi=z;else lo=z;}
   L+=length(z-x);vec3 v=one?z:z-vec3(d,0,0),u=normalize(v),e=vec3(.02*S.z,0,0);float q0,q1,q2,q3,w;surf(z,q0,w);if(!one)q0=w;
   surf(z+e.xyy,q1,w);if(!one)q1=w;surf(z+e.yxy,q2,w);if(!one)q2=w;surf(z+e.yyx,q3,w);if(!one)q3=w;vec3 nn=normalize(vec3(q1,q2,q3)-q0);
   float mu=clamp(-dot(nn,normalize(t)),0.,1.),R0=one?S.z:S.w;vec3 k=skin(u,one?0:1,one?rot1:rot2,one?.25+.75*mu:mu,px0*L/R0/max(sqrt(mu),.25))*(one?own:1.2);
   vec3 to=(one?vec3(d,0,0)-z:-z);float l=length(to),near=pow((one?S.w:S.z)/l,2.);to/=l;k+=(one?vec3(.42,.58,1.):vec3(1.,.36,.1))*near*(.9*max(dot(nn,to),0.)+(one?1.6*pow(max(dot(reflect(normalize(t),nn),to),0.),18.):0.));   // lit, and polished, by the other star
   bend(z,n2,s2);k*=clamp((1.-s2)/(1.+s2)/s0,.4,1.3);c+=k;if(one)a1=9.;else a2=9.;end=2;break;}
  L+=H;if(L>.5){a1=min(a1,e1/(px0*L));a2=min(a2,e2/(px0*L));}
  x=y;r=r2;D1=e1;D2=e2;g=bend(x,n,s);}
 if(end==1){vec3 e=normalize(p);float px=clamp(max(length(dFdx(e)),length(dFdy(e))),1e-4,.4);c+=sky(e,1./s0,px);}
 c=mix(c,rim(1)*.55,ease(1.3,.0,a2));c=mix(c,rim(0)*.3,ease(1.3,.0,a1));c+=air;                       // smooth edges
 float t2=2.-2.*dot(n0,hd),sz=S.w/max(d,1.);c+=vec3(.55,.72,1.1)*(.0016*sz*8./(t2+.0009)+.00004/(t2+.00006))*ease(.5,.1,sz)*ease(-.02,.05,dot(n0,normalize(X))+.1);}

/* ---------- the collapse ---------- */
float rad(vec3 x){float w=dot(x,x)-a*a;return sqrt(max(.5*(w+sqrt(w*w+4.*a*a*x.z*x.z)),1e-8));}
void go(vec3 x,vec3 k,float k0,out vec3 dx,out vec3 dk,out float r){
 r=rad(x);float r2=r*r,A=r2+a*a,D=r2*r2+a*a*x.z*x.z;
 vec3 l=vec3((r*x.x+a*x.y)/A,(r*x.y-a*x.x)/A,x.z/r);float nu=r2*(2.*r-q*q),f=nu/D,S=-k0+dot(l,k);
 vec3 gr=vec3(x.xy*r*r2,x.z*r*A)/D;float P=x.x*k.x+x.y*k.y,Qk=x.y*k.x-x.x*k.y;
 float Sr=P/A-2.*r*(r*P+a*Qk)/(A*A)-x.z*k.z/r2;vec3 gS=vec3((r*k.x-a*k.y)/A,(r*k.y+a*k.x)/A,k.z/r)+Sr*gr;
 float fr=(6.*r2-2.*q*q*r)/D-nu*4.*r*r2/(D*D);vec3 gf=fr*gr;gf.z-=nu*2.*a*a*x.z/(D*D);dx=k-f*S*l;dk=.5*gf*S*S+f*S*gS;}
void hole(vec3 n,out vec3 c){                                                                              // n: in, up the axis, across
 c=vec3(0.);float up=-n.x;vec4 K=-E0+n.x*E1+n.y*E2+n.z*E3;
 float px0=2.*zoom/min(R.x,R.y*1.25),dn=max(-up,.012);vec3 U=vec3(.643,0,.766),ember=vec3(.62,.16,.035)*own;                // the ground is flat this close: a plane seen in perspective
 if(up<0.){vec2 q=n.yz/dn*.10;c=skin(normalize(U+q.x*vec3(-.766,0,.643)+q.y*vec3(0,1,0)),0,rot1,.3+.5*dn,px0*.10/(dn*dn))*own;c=mix(ember*.6,c,ease(.0,.05,dn));return;}
 vec3 x=X,k,dx,dk,d2,k2;float r=rad(x);{float A=r*r+a*a,D=r*r*r*r+a*a*x.z*x.z,f=r*r*(2.*r-q*q)/D;vec3 l=vec3((r*x.x+a*x.y)/A,(r*x.y-a*x.x)/A,x.z/r);float s=f*(K.x+dot(l,K.yzw));k=K.yzw+s*l;K.x=-K.x+s;}
 float k0=K.x;bool out_=false;
 for(int i=0;i<N;i++){go(x,k,k0,dx,dk,r);if(r>40.&&dot(x,dx)>0.){out_=true;break;}
  float sp=length(dx),H=(r>12.?.13:.085)*r/max(sp,1e-4);H=min(H,.22*length(k)/max(length(dk),1e-6)+.002*r/max(sp,1e-4));float r1;go(x+dx*H*.5,k+dk*H*.5,k0,d2,k2,r1);x+=d2*H;k+=k2*H;
  if(length(k)>900.*max(abs(k0),.02))break;}
 float rim=ease(.55,.0,up);
 if(out_){go(x,k,k0,dx,dk,r);vec3 e=normalize(dx);float px=clamp(max(length(dFdx(e)),length(dFdy(e))),1e-4,.4);float g=1./max(abs(k0),.03);vec3 v=rz(e,sky0);c=stars(v,g,px)*mix(vec3(1.),tint(clamp(g,.12,2.2))*1.05,.7)*pow(clamp(g,.12,2.2),1.2);}
 else c=ember*.5*rim*dark;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y*1.25)*2.*zoom;vec3 n=normalize(V*vec3(1.,p.y,p.x)),c;
 if(mode==0)pair(n,c);else hole(n,c);
 c=1.-exp(-c*1.25);c=mix(pow(c,vec3(.86)),vec3(0.),white);c+=(h(vec3(gl_FragCoord.xy,mod(T*20.,97.)))-.5)/160.;o=vec4(c,alpha);}`;

  function View(canvas) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    function part(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var P = gl.createProgram(), U = {}, i; gl.attachShader(P, part(gl.VERTEX_SHADER, VS)); gl.attachShader(P, part(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
    for (i = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { var u = gl.getActiveUniform(P, i).name; U[u] = gl.getUniformLocation(P, u); }
    function one(k, v) { gl.uniform1f(U[k], v); }
    /* axes: ahead, up, across. o: yaw, pitch, zoom, white */
    function frame(o, F, G, A) {
      var cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), i, m = [];
      for (i = 0; i < 3; i++) m.push(cp * cy * F[i] + sp * G[i] + cp * sy * A[i]);
      for (i = 0; i < 3; i++) m.push(-sp * cy * F[i] + cp * G[i] - sp * sy * A[i]);
      for (i = 0; i < 3; i++) m.push(-sy * F[i] + cy * A[i]);
      gl.uniformMatrix3fv(U.V, false, m); gl.uniform2f(U.R, canvas.width, canvas.height); one('zoom', o.zoom); one('white', o.white || 0); one('alpha', o.alpha === undefined ? 1 : o.alpha); one('T', o.time || 0);
    }
    this.start = function () { gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); };
    this.pair = function (f, s, o) {
      var c = Math.cos(TILT), n = Math.sin(TILT), el = o.aim; frame(o, [n, 0, -c], [c, 0, n], [0, -1, 0]);
      gl.uniform1i(U.mode, 0); gl.uniform1i(U.N, 210); gl.uniform3fv(U.X, s.eye); gl.uniform3f(U.hd, Math.cos(el) * n + Math.sin(el) * c, 0, -Math.cos(el) * c + Math.sin(el) * n);
      gl.uniform4f(U.S, s.m1, s.m2, s.p1, s.p2); gl.uniform4f(U.W, s.t1, s.t2, s.o1, s.o2); gl.uniform4f(U.Q, f.a.q, f.b.q, f.a.spin ? 1 : 0, f.b.spin ? 1 : 0);
      one('d', s.d); one('seed', Math.floor(f.look * 97)); one('sky0', o.sky); one('blur', o.blur); one('rot1', o.rot1); one('rot2', o.rot2); one('spd', o.speed); one('crack', o.crack); one('heat', o.heat); one('own', 0.62); one('glow', 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    this.hole = function (f, r, o) {
      var E = faller(f, r); frame(o, [0, 1, 0], [-1, 0, 0], [0, 0, 1]);
      gl.uniform1i(U.mode, 1); gl.uniform1i(U.N, 150); gl.uniform3fv(U.X, E.x); for (var i = 0; i < 4; i++) gl.uniform4fv(U['E' + i], E.e[i]);
      gl.uniform4f(U.Q, f.a.q, f.b.q, f.a.spin ? 1 : 0, 0); one('blur', 0); one('crack', 1); one('rot1', o.rot1); one('a', f.hole.a); one('q', f.hole.q); one('seed', Math.floor(f.look * 97)); one('sky0', o.sky); one('own', o.own); one('dark', o.dark); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    this.gl = gl;
  }
  root.View = View; View.scene = scene; View.aim = aim; View.fall = fallTo; View.faller = faller; View.dot = dot; View.iso = iso;
})(typeof window === 'undefined' ? globalThis : window);
