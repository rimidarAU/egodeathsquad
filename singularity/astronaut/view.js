/* What the astronaut sees, first person, through a visor that magnifies the view. The magnification falls away as the hole gets close.
   Light is traced backwards from the eye, pixel by pixel. Three pictures share one shader, with the edge of the visor drawn in front:
   BLUR   most of the hour. The stars circle too fast to see, so each is spread along its orbit, exactly as a slow exposure would record it.
          The bending of starlight behind them is averaged round the orbit in the same way.
   PAIR   the slow replay. Space is treated as standing still, bent by both stars at once (as in The Neutron Lens): exact for one star, an approximation for two.
   HOLE   one spinning hole, traced in the same Kerr-Newman space the astronaut falls through, with the astronaut's own motion included. */
(function (root) {
  'use strict';
  function iso(R, m) { return (R - m + Math.sqrt(R * R - 2 * m * R)) / 2; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function lf(a, q, x, r) { var R = r * r + a * a; return { l: [1, (r * x[0] + a * x[1]) / R, (r * x[1] - a * x[0]) / R, x[2] / r], f: r * r * (2 * r - q * q) / (r * r * r * r + a * a * x[2] * x[2]) }; }
  function dot(m, u, v) { var a = 0, b = 0; for (var i = 0; i < 4; i++) { a += m.l[i] * u[i]; b += m.l[i] * v[i]; } return -u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + u[3] * v[3] + m.f * a * b; }
  /* the astronaut's own axes in the space round the hole: time, ahead (towards the middle), up, right */
  function axes(s, p) {
    var h = s.pair.hole, m = lf(h.a, h.q, p.x, p.r), u0 = Math.sqrt(-dot(m, p.v, p.v)), e = [p.v.map(function (z) { return z / u0; })], F = p.x.map(function (z) { return -z; }), U = s.up, A = cross(F, U);
    [F, U, A].forEach(function (d) {
      var y = [0, d[0], d[1], d[2]]; for (var pass = 0; pass < 2; pass++) e.forEach(function (z, i) { var k = dot(m, y, z) * (i ? 1 : -1); for (var j = 0; j < 4; j++) y[j] -= k * z[j]; });
      var n = Math.sqrt(dot(m, y, y)); e.push(y.map(function (z) { return z / n; }));
    });
    return { e: e, m: m };
  }

  var VS = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
  var FS = `#version 300 es
precision highp float; precision highp int; out vec4 o;
uniform vec2 R,mid; uniform float zoom,seed,white,alpha,T,roll,wide; uniform int mode,N;
uniform vec3 F,G,A; uniform float D,gap,phase; uniform vec4 S,W,Q; uniform vec2 rot,orb,look; uniform float crack,heat,dim,spd,glow;   // S: m1,m2,p1,p2  Q: charges, spin marks
uniform vec3 X; uniform vec4 E0,E1,E2,E3; uniform float a,q;
uniform vec3 lamp; uniform float shine;
uint hs(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
float ease(float a0,float b0,float x){x=clamp((x-a0)/(b0-a0),0.,1.);return x*x*(3.-2.*x);}                 // smoothstep, but safe with a0 above b0
float h(vec3 p){return float(hs(uvec3(ivec3(floor(p))+4096))>>8u)/16777216.;}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.52+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.14+ns(p*8.7)*.07;}
vec3 tint(float t){t=min(t,1.9);return clamp(vec3(1.45-.35*t,.55+.45*min(t,1.2)-.12*max(t-1.2,0.),.12+.72*t),0.,1.6);}
/* the sky holds stars of every faintness: the finer the look, the fainter the ones that appear. px: one pixel on the sky */
vec3 sky(vec3 e,float g,float px){
 px=clamp(px,2e-7,.3);vec3 b=normalize(vec3(.35,.5,.79)+vec3(h(vec3(seed,1,1)),h(vec3(seed,2,1)),0.)*.8);float w=dot(e,b),n=fb(e*3.+seed),band=exp(-w*w*16.),dust=ease(.42,.68,fb(e*6.5+20.+seed))*exp(-w*w*70.);
 vec3 c=(vec3(.75,.62,.5)*band*(.10+.5*n*n)*(1.-.85*dust)+vec3(.22,.3,.55)*.05*n)*ease(.12,.004,px)*(mode==0?.28:mode==1?.7:1.);
 float L=max(log2(.11/px),4.7),k0=floor(L),fr=L-k0;
 for(int k=0;k<4;k++){float s=exp2(k0-float(k)),fade=k==0?fr:k==3?1.-fr:1.;vec3 J=e*s,i=floor(J);float id=k0-float(k),v=h(i+id*57.+seed),lim=.94;
  if(v>lim){vec3 u=vec3(h(i+301.),h(i+507.),h(i+709.))*.5+.25;float m=(v-lim)/(1.-lim),r=length(J-i-u)/(px*s*(1.+.9*m*m));
   c+=tint(.45+1.1*h(i+91.))*fade*(.16+3.4*m*m*m*m)*exp(-r*r)*(.45+.55*float(k)/3.)*ease(.07,.012,px);}}
 c+=vec3(.060,.056,.052)*ease(.012,.07,px);                                                            // stars squeezed too close to tell apart keep their light as an even glow
 float t=clamp(g,.12,2.2);return c*mix(vec3(1.),tint(t)*1.05,.7)*pow(t,1.2);}
vec3 rz(vec3 v,float t){float c=cos(t),s=sin(t);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
float grain(vec3 p,float f0,float fp){float s=0.,a=.5,f=1.;for(int i=0;i<5;i++){s+=a*clamp(1.6-fp*f0*f*2.2,0.,1.)*(ns(p*f+float(i)*19.)-.5);a*=.56;f*=2.07;}return s;}
vec3 hue(int s){float q0=s==0?Q.x:Q.y;vec3 c=s==0?vec3(1.3,.5,.13):vec3(.42,.70,1.45);return q0==0.?c:c*(q0>0.?vec3(1.12,1.,.8):vec3(.85,1.,1.15));}
vec3 sign_(int s){float q0=s==0?Q.x:Q.y;return q0>0.?vec3(1.5,.8,.2):vec3(.3,.6,1.6);}
/* a star's skin. Real skins are smoother than any ball ever made; the marks are here to show the turning. 0 ember, 1 blue-white. Rotating: streaks and two hot spots. Charged: bright threads */
vec3 skin(vec3 u,int s,float t0,float mu,float fp){
 vec3 r=rz(u,-t0),o=vec3(float(s)*17.+seed);float ch=s==0?Q.x:Q.y,sp=s==0?Q.z:Q.w;vec3 p=r*(sp>0.?vec3(1.7,1.7,5.):vec3(2.6))+o,w=vec3(ns(p*1.3),ns(p*1.3+31.),ns(p*1.3+57.))-.5;
 float m=clamp(.55+1.5*grain(p+1.7*w,2.6,fp),0.,1.);vec3 c=hue(s)*mix(.18,1.05,ease(.1,.9,m))+vec3(.35,.3,.25)*ease(.62,1.,m);
 if(ch!=0.){float n=abs(ns(r*6.+o+2.*vec3(ns(r*5.+o),ns(r*5.+o+9.),ns(r*5.+o+23.)))-.5);c+=sign_(s)*1.1*ease(.032+fp*2.,.0,n)*clamp(1.3-fp*9.,0.,1.);}
 if(sp>0.)c+=exp(-(1.-abs(dot(r,vec3(.42,0.,.9075))))*75.)*vec3(2.2,2.,1.9);
 if(crack>0.){float n=abs(ns(r*4.+o+1.5*w)-.5);c+=crack*vec3(3.,1.6,.7)*ease(.03+fp,.0,n);}
 return c*pow(vec3(max(mu,.015)),s==0?vec3(.34,.5,.62):vec3(.62,.48,.34));}

/* ---------- too fast to see: each star spread along its orbit. P: km on the picture. Each of 96 straight pieces is done exactly, so there are no bands */
vec3 blurred(vec2 P,vec3 fwd,vec3 upp,vec3 rgt,out vec2 push){
 vec3 c=vec3(0.);push=vec2(0.);vec2 u=vec2(rgt.x,upp.x),v=vec2(rgt.y,upp.y);float r1=gap*S.y/(S.x+S.y),r2=gap*S.x/(S.x+S.y),e=1.5*zoom*D/min(R.x,R.y*1.25);
 for(int s=0;s<2;s++){float r=s==0?-r1:r2,z=(s==0?S.z:S.w)+e,m=s==0?S.x:S.y,sum=0.;vec2 a0=r*u;
  for(int i=1;i<=96;i++){float t=float(i)*.0654498469;vec2 b0=r*(cos(t)*u+sin(t)*v),d=b0-a0,k=a0-P;float aa=dot(d,d)+1e-9,bb=dot(k,d),cc=dot(k,k)-z*z,q0=bb*bb-aa*cc;
   if(q0>0.){q0=sqrt(q0);float l=clamp((-bb+q0)/aa,0.,1.)-clamp((-bb-q0)/aa,0.,1.),be=dot(sign(r)*(-sin(t-.0327)*vec3(1,0,0)+cos(t-.0327)*vec3(0,1,0)),-fwd)*spd*(s==0?S.y:S.x)/(S.x+S.y);sum+=l*(1.+4.*be);}
   vec2 y=P-.5*(a0+b0);push+=m*y/(dot(y,y)+z*z);a0=b0;}
  c+=hue(s)*sum/96.;}
 push*=4./96.;return c;}

/* ---------- both stars, close enough to see */
vec3 c1,c2;
vec4 surf(vec3 x,out float D1,out float D2){vec3 y1=x-c1,y2=x-c2,ax=normalize(c2-c1);float r1=length(y1),r2=length(y2),u=dot(y1,ax)/r1,w=dot(y2,ax)/r2,z1=y1.z/r1,z2=y2.z/r2;
 D1=r1-S.z*(1.+W.x*(1.5*u*u-.5)-W.z*(1.5*z1*z1-.5));D2=r2-S.w*(1.+W.y*(1.5*w*w-.5)-W.w*(1.5*z2*z2-.5));return vec4(r1,r2,0,0);}
vec3 bend(vec3 x,out float n,out float s){vec3 y1=x-c1,y2=x-c2;float a1=length(y1),a2=length(y2);s=min(.5*S.x/a1+.5*S.y/a2,.97);float p=1.+s,k=1.-s;n=p*p*p/k;
 return -n*(3./p+1./k)*(.5*S.x*y1/(a1*a1*a1)+.5*S.y*y2/(a2*a2*a2));}
vec3 lines(vec3 x,float ds,vec4 r){vec3 ax=normalize(c2-c1),ay=vec3(-ax.y,ax.x,0);
 float k1=dot(x-c1,ax)/r.x,k2=dot(x-c2,ax)/r.y,t=abs(Q.x)+abs(Q.y),F0=(Q.x*k1+Q.y*k2)/t,ph=atan(x.z,dot(x,ay)),e1=Q.x*S.z*S.z/(r.x*r.x),e2=Q.y*S.w*S.w/(r.y*r.y),e=abs(e1)+abs(e2);
 float w=abs(fract(F0*5.+.5)-.5)/.13;return mix(vec3(.15,.5,1.3),vec3(1.3,.5,.1),ease(-.35,.35,(e1+e2)/max(e,1e-6)))*exp(-w*w)*pow(.5+.5*cos(ph*8.+seed),5.)*pow(e,.55)*exp(-min(r.x/S.z,r.y/S.w)*.22)*ds*.24;}
vec3 pair(vec2 th,out vec3 e,out bool open){
 float M=S.x+S.y,Z=min(3.*gap+60.,.6*D),e1,e2,D1,D2,n,s,n2,s2,L=0.,hz=.05*S.z,px0=2.*zoom*D/min(R.x,R.y*1.25),a1=9.,a2=9.;vec3 ax=vec3(cos(phase),sin(phase),0),c=vec3(0.),air=vec3(0.);c1=-ax*gap*S.y/M;c2=ax*gap*S.x/M;
 vec3 lat=G*th.y+A*th.x,x=-F*Z+lat*(D-Z),t=normalize(F+lat);vec3 g=bend(x,n,s),p=t*n;vec4 r=surf(x,D1,D2);open=false;e=t;
 for(int i=0;i<N;i++){
  if(length(x)>Z*1.02&&dot(x,p)>0.){open=true;break;}
  float H=min(max(.4*min(D1,D2),.05),.11*min(r.x,r.y));vec3 xm=x+p/n*H*.5,gm=bend(xm,n2,s2),y=x+(p+g*H*.5)/n2*H;p+=gm*H;vec4 r2=surf(y,e1,e2);
  if(Q.x!=0.||Q.y!=0.){vec3 z=mix(x,y,h(vec3(gl_FragCoord.xy,float(i))));c+=lines(z,H,vec4(length(z-c1),length(z-c2),0,0))*dim;}
  if(heat>0.)c+=heat*dim*H*vec3(1.2,.72,.38)*.10*exp(-dot(xm,xm)/(S.z*S.z)*2.2);
  air+=H/hz*(hue(1)*.05*exp(-max(.5*(D2+e2),0.)/hz)+hue(0)*.05*exp(-max(.5*(D1+e1),0.)/hz));
  if(e1<0.||e2<0.){bool one=e1<e2;vec3 lo=x,hi=y,z;float f1,f2;for(int j=0;j<7;j++){z=.5*(lo+hi);surf(z,f1,f2);if((one?f1:f2)<0.)hi=z;else lo=z;}
   vec3 v=one?z-c1:z-c2,nn=normalize(v),to=one?c2-z:c1-z;float mu=clamp(-dot(nn,normalize(p)),0.,1.),R0=one?S.z:S.w,l=length(to);to/=l;
   vec3 k=skin(nn,one?0:1,one?rot.x:rot.y,mu,px0/R0/max(sqrt(mu),.25))*1.25;k+=hue(one?1:0)*.9*pow((one?S.w:S.z)/l,2.)*max(dot(nn,to),0.);c+=k*mix(vec3(1.,.12,.02),vec3(1.),dim)*dim;if(one)a1=9.;else a2=9.;L=1.;break;}
  a1=min(a1,e1/px0);a2=min(a2,e2/px0);x=y;r=r2;D1=e1;D2=e2;g=bend(x,n,s);}
 if(open){e=normalize(p);vec3 b=x-dot(x,e)*e;float B0=length(b);e=normalize(e-b/B0*2.*M/B0*(1.-dot(x,e)/length(x)));}      // and the little bending still to come
 c=mix(c,hue(1)*.6*dim,ease(1.3,.0,a2));c=mix(c,hue(0)*.5*dim,ease(1.3,.0,a1));return c+air*dim;}

/* ---------- the hole ---------- */
float rad(vec3 x){float w=dot(x,x)-a*a;return sqrt(max(.5*(w+sqrt(w*w+4.*a*a*x.z*x.z)),1e-8));}
void go(vec3 x,vec3 k,float k0,out vec3 dx,out vec3 dk,out float r){
 r=rad(x);float r2=r*r,A1=r2+a*a,D0=r2*r2+a*a*x.z*x.z;vec3 l=vec3((r*x.x+a*x.y)/A1,(r*x.y-a*x.x)/A1,x.z/r);float nu=r2*(2.*r-q*q),f=nu/D0,S0=-k0+dot(l,k);
 vec3 gr=vec3(x.xy*r*r2,x.z*r*A1)/D0;float P=x.x*k.x+x.y*k.y,Qk=x.y*k.x-x.x*k.y,Sr=P/A1-2.*r*(r*P+a*Qk)/(A1*A1)-x.z*k.z/r2;vec3 gS=vec3((r*k.x-a*k.y)/A1,(r*k.y+a*k.x)/A1,k.z/r)+Sr*gr;
 float fr=(6.*r2-2.*q*q*r)/D0-nu*4.*r*r2/(D0*D0);vec3 gf=fr*gr;gf.z-=nu*2.*a*a*x.z/(D0*D0);dx=k-f*S0*l;dk=.5*gf*S0*S0+f*S0*gS;}
bool hole(vec3 n,out vec3 e,out float g){                                                                  // n: ahead, up, right
 vec4 K=-E0+n.x*E1+n.y*E2+n.z*E3;vec3 x=X,k,dx,dk,d2,k2;float r=rad(x),r1;{float A1=r*r+a*a,D0=r*r*r*r+a*a*x.z*x.z,f=r*r*(2.*r-q*q)/D0;vec3 l=vec3((r*x.x+a*x.y)/A1,(r*x.y-a*x.x)/A1,x.z/r);float s=f*(K.x+dot(l,K.yzw));k=K.yzw+s*l;K.x=-K.x+s;}
 float k0=K.x,edge=max(40.,r*1.05);e=n;g=1.;
 for(int i=0;i<N;i++){go(x,k,k0,dx,dk,r);if(r>edge&&dot(x,dx)>0.){e=normalize(dx);g=1./max(abs(k0),.03);return true;}
  float sp=length(dx),H=(r>12.?.13:.085)*r/max(sp,1e-4);H=min(H,.22*length(k)/max(length(dk),1e-6)+.002*r/max(sp,1e-4));go(x+dx*H*.5,k+dk*H*.5,k0,d2,k2,r1);x+=d2*H;k+=k2*H;
  if(length(k)>900.*max(abs(k0),.02))break;}
 return false;}

void main(){
 float mn=min(R.x,R.y*1.25);vec2 raw=(gl_FragCoord.xy-.5*R)/mn*2.,p=raw-mid;float cr=cos(roll),sr=sin(roll);p=vec2(cr*p.x-sr*p.y,sr*p.x+cr*p.y);vec3 c=vec3(0.),e;bool op=true;float g=1.;
 vec2 th=p*zoom+look;
 if(mode<2){float k=sqrt((1.+wide)/(1.-wide));th*=k;                                                        // rushing towards something makes it look smaller
  if(mode==0){vec2 push;c=blurred(th*D,F,G,A,push)*glow;e=normalize(F+(G*(th.y-push.y)+A*(th.x-push.x)));}
  else c=pair(th,e,op);
  g=k;}
 else{vec3 n=normalize(vec3(1.,th.y,th.x));op=hole(n,e,g);}
 float px=max(length(dFdx(e)),length(dFdy(e)));if(op)c+=sky(e,g,px);
 c=1.-exp(-c*1.25);
 {vec2 s=raw/R*mn;float z=pow(pow(abs(s.x),3.2)+pow(abs(s.y+.05),3.2),1./3.2),in_=ease(.985,.955,z);vec3 rm=vec3(.075,.079,.09)*(1.4-z*.6)+lamp*shine*.35*exp(-(z-.99)*(z-.99)/.000256)*(.4+.6*ease(.6,-.9,s.y));
  vec2 v=s*vec2(-.42,.55)+vec2(.30,-.12);c+=lamp*shine*.05*exp(-dot(v,v)*26.)*in_;c*=mix(1.,.72,ease(.55,.97,z));c=mix(rm,c,in_);}
 c=mix(pow(c,vec3(.86)),vec3(0.),white);c+=(h(vec3(gl_FragCoord.xy,mod(T*20.,97.)))-.5)/160.;o=vec4(c,alpha);}`;

  function View(canvas) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    function part(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var P = gl.createProgram(), U = {}, i; gl.attachShader(P, part(gl.VERTEX_SHADER, VS)); gl.attachShader(P, part(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
    for (i = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { var u = gl.getActiveUniform(P, i).name; U[u] = gl.getUniformLocation(P, u); }
    function put(o) { for (var k in o) { var v = o[k]; if (typeof v === 'number') gl.uniform1f(U[k], v); else gl['uniform' + v.length + 'fv'](U[k], v); } }
    this.start = function () { gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); put({ R: [canvas.width, canvas.height] }); };
    /* everything the three pictures share */
    this.common = function (o) { put({ mid: o.mid, zoom: o.zoom, seed: o.seed, white: o.white, T: o.time, roll: o.roll, lamp: o.lamp, shine: o.shine, look: o.look }); };
    this.pair = function (s, o) {
      var f = s.pair, a = f.a, b = f.b, p1 = iso(a.R, a.m), p2 = iso(b.R, b.m), k = 1.1 * Math.pow(f.R / o.gap, 3), flat = function (z) { var w = 2 * Math.PI * z.spin / 299792.458; return 0.4 * w * w * z.R * z.R * z.R / z.m; };
      gl.uniform1i(U.mode, o.blur ? 0 : 1); gl.uniform1i(U.N, 190);
      put({ F: s.dir.map(function (z) { return -z; }), G: s.up, A: s.right, D: o.D, gap: Math.max(1, o.gap - (a.R - p1) - (b.R - p2)) * (1 - 0.3 * o.sink), phase: o.phase, S: [a.m, b.m, p1, p2], W: [Math.min(0.13, k * b.m / a.m), Math.min(0.13, k * a.m / b.m), flat(a), flat(b)],
        Q: [a.q, b.q, a.spin ? 1 : 0, b.spin ? 1 : 0], rot: o.rot, crack: o.crack, heat: o.heat, dim: o.dim, spd: o.spd, glow: o.glow, wide: o.beta, alpha: 1 });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    this.hole = function (s, p, o, alpha) {
      var E = axes(s, p); gl.uniform1i(U.mode, 2); gl.uniform1i(U.N, 170); for (var i = 0; i < 4; i++) gl.uniform4fv(U['E' + i], E.e[i]);
      put({ X: p.x, a: s.pair.hole.a, q: s.pair.hole.q, alpha: alpha }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    this.gl = gl;
  }
  root.View = View; View.axes = axes; View.dot = dot; View.cross = cross;
})(typeof window === 'undefined' ? globalThis : window);
