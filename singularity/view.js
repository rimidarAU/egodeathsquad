/* What the faller sees. Light is traced backwards from the eye, pixel by pixel, through the curved space of the hole.

   Coordinates: ingoing Kerr-Schild, which stay smooth at the horizon, so the same code runs outside and inside.
     g = flat + f l l,   f = r^2 (2r - q^2) / (r^4 + a^2 z^2),   l = (1, (rx+ay)/(r^2+a^2), (ry-ax)/(r^2+a^2), z/r)
   Real: the bending, the size of the hole, the colour shifts of the sky and the gas.
   Added for the eye: the gas disc, and the beams and field lines around the spinning kinds. */
(function (root) {
  'use strict';

  /* ---------- the faller: position, velocity and a set of axes ---------- */
  function rOf(x, a) { var w = x[0] * x[0] + x[1] * x[1] + x[2] * x[2] - a * a; return Math.sqrt((w + Math.sqrt(w * w + 4 * a * a * x[2] * x[2])) / 2); }
  function lf(f, x) {
    var a = f.a, r = rOf(x, a), R = r * r + a * a;
    return { l: [1, (r * x[0] + a * x[1]) / R, (r * x[1] - a * x[0]) / R, x[2] / r], f: r * r * (2 * r - f.q * f.q) / (r * r * r * r + a * a * x[2] * x[2]) };
  }
  function dot(m, u, v) {
    var a = 0, b = 0; for (var i = 0; i < 4; i++) { a += m.l[i] * u[i]; b += m.l[i] * v[i]; }
    return -u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + u[3] * v[3] + m.f * a * b;
  }
  function eye(f, r) {
    var a = f.a, c = f.c, sn = Math.sqrt(1 - c * c), s = Math.sqrt(2 * r - f.q * f.q), R = Math.sqrt(r * r + a * a), S = r * r + a * a * c * c;
    var dr = -s * R / S, dp = -a * s / ((R + s) * S), dt = 1 + s * s * R / ((R + s) * S);
    var x = [r * sn, a * sn, r * c];                                         // x + iy = (r + ia) sin(angle)
    var u = [dt, dr * sn - a * sn * dp, r * sn * dp, dr * c], m = lf(f, x), e = [u];
    /* straight in, then up, then across: made square to each other and to the velocity */
    [[0, -x[0], -x[1], -x[2]], [0, 0, 0, 1], [0, -x[1], x[0], 0]].forEach(function (v) {
      v = v.slice();
      for (var pass = 0; pass < 2; pass++) e.forEach(function (w, i) { var k = dot(m, v, w) * (i ? 1 : -1); for (var j = 0; j < 4; j++) v[j] -= k * w[j]; });
      var n = Math.sqrt(dot(m, v, v)); e.push(v.map(function (y) { return y / n; }));
    });
    return { x: x, u: u, e: e, m: m, r: r };
  }

  /* ---------- the picture ---------- */
  var VS = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
  var FS = `#version 300 es
precision highp float; precision highp int; out vec4 o;
uniform vec2 R; uniform vec3 X; uniform vec4 E0,E1,E2,E3; uniform mat3 V; uniform float a,q,rh,zoom,T,seed,white; uniform int kind,N;
uint hs(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
float h(vec3 p){return float(hs(uvec3(ivec3(floor(p))+4096))>>8u)/16777216.;}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.52+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.14+ns(p*8.7)*.07;}
vec3 tint(float t){t=min(t,1.9);return clamp(vec3(1.45-.35*t,.55+.45*min(t,1.2)-.12*max(t-1.2,0.),.12+.72*t),0.,1.6);}   // cool red to hot blue
vec3 sky(vec3 d,float g,float px){
 vec3 b=normalize(vec3(.35,.5,.79)+vec3(h(vec3(seed,1,1)),h(vec3(seed,2,1)),0.)*.8);float w=dot(d,b);
 float n=fb(d*3.+seed),band=exp(-w*w*16.),dust=smoothstep(.42,.68,fb(d*6.5+20.+seed))*exp(-w*w*70.);
 vec3 c=(vec3(.75,.62,.5)*band*(.12+.55*n*n)*(1.-.85*dust)+vec3(.22,.3,.55)*.05*n);
 for(int k=0;k<3;k++){float s=k==0?26.:k==1?55.:110.;vec3 Q=d*s,i=floor(Q);float v=h(i+float(k)*57.+seed),lim=k==2?.955-.05*band:.965;
  if(v>lim){vec3 e=vec3(h(i+301.),h(i+507.),h(i+709.))*.5+.25;float m=(v-lim)/(1.-lim),rad=max(k==0?.055:.075,px*s*.85),r=length(Q-i-e)/rad;
   float br=(k==0?3.4:k==1?1.8:.9)*(.25+m*m*1.6)*min(1.,pow((k==0?.055:.075)/(px*s*.85+1e-5),1.4));
   c+=tint(.45+1.1*h(i+91.))*br*exp(-r*r*2.2)*smoothstep(.13,.03,px);}}
 float k=clamp(g,.12,2.2);return c*mix(vec3(1.),tint(k)*1.05,.7)*pow(k,1.2);}
float rad(vec3 x){float w=dot(x,x)-a*a;return sqrt(max(.5*(w+sqrt(w*w+4.*a*a*x.z*x.z)),1e-8));}
/* the two halves of the ray's motion: S is l.k, G its slope */
void go(vec3 x,vec3 k,float k0,out vec3 dx,out vec3 dk,out float r){
 r=rad(x);float r2=r*r,A=r2+a*a,D=r2*r2+a*a*x.z*x.z;
 vec3 l=vec3((r*x.x+a*x.y)/A,(r*x.y-a*x.x)/A,x.z/r);float nu=r2*(2.*r-q*q),f=nu/D,S=-k0+dot(l,k);
 vec3 gr=vec3(x.xy*r*r2,x.z*r*A)/D;
 float P=x.x*k.x+x.y*k.y,Qk=x.y*k.x-x.x*k.y;
 float Sr=P/A-2.*r*(r*P+a*Qk)/(A*A)-x.z*k.z/r2;
 vec3 gS=vec3((r*k.x-a*k.y)/A,(r*k.y+a*k.x)/A,k.z/r)+Sr*gr;
 float fr=(6.*r2-2.*q*q*r)/D-nu*4.*r*r2/(D*D);vec3 gf=fr*gr;gf.z-=nu*2.*a*a*x.z/(D*D);
 dx=k-f*S*l;dk=.5*gf*S*S+f*S*gS;}
vec3 disc(vec3 p,vec3 k,float k0,float r){
 float w=sqrt(max(r-q*q,.01))/(r*r+a*sqrt(max(r-q*q,.01)));vec4 u=vec4(1.,-w*p.y,w*p.x,0.);
 float A=r*r+a*a,f=(2.*r-q*q)/(r*r);vec3 l=vec3((r*p.x+a*p.y)/A,(r*p.y-a*p.x)/A,0.);float lu=1.+dot(l,u.yzw);
 float n=1.-dot(u.yzw,u.yzw)-f*lu*lu;if(n<=0.)return vec3(0.);
 float g=1./max(abs(k0+dot(k,u.yzw))/sqrt(n),.05);
 float an=atan(p.y,p.x)-T*w*1.5,sw=fb(vec3(cos(an)*r*.8,sin(an)*r*.8,r*2.6));sw=mix(sw,ns(vec3(r*5.,3.,seed)),.3);
 float t=.62*pow(6./r,.75)*clamp(g,.2,1.9);vec3 c=tint(t);return c*c*pow(clamp(g,.1,1.8),1.5)*pow(6./r,1.1)*(.12+smoothstep(.25,.75,sw))*.62;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y*1.25)*2.*zoom;vec3 n=normalize(V*vec3(1.,p.y,p.x));       // in, up, across
 vec4 K=-E0+n.x*E1+n.y*E2+n.z*E3;                                                                      // the ray, backwards in time
 vec3 x=X,k,dx,dk,d2,k2;float r=rad(x);{float A=r*r+a*a,D=r*r*r*r+a*a*x.z*x.z,f=r*r*(2.*r-q*q)/D;vec3 l=vec3((r*x.x+a*x.y)/A,(r*x.y-a*x.x)/A,x.z/r);float s=f*(K.x+dot(l,K.yzw));k=K.yzw+s*l;K.x=-K.x+s;}
 float k0=K.x,tr=1.,far=max(45.,rad(X)*1.7);vec3 c=vec3(0.);bool out_=false;
 vec3 bm=normalize(vec3(sin(.42)*cos(T*.7),sin(.42)*sin(T*.7),cos(.42)));float rin=kind==0?6.:max(rh*1.35,6.-4.2*a);
 for(int i=0;i<N;i++){
  go(x,k,k0,dx,dk,r);if(r>far&&dot(x,dx)>0.){out_=true;break;}
  float sp=length(dx),H=(r>12.?.13:.085)*r/max(sp,1e-4);H=min(H,.22*length(k)/max(length(dk),1e-6)+.002*r/max(sp,1e-4));
  float r1;go(x+dx*H*.5,k+dk*H*.5,k0,d2,k2,r1);vec3 y=x+d2*H;k+=k2*H;
  if(x.z*y.z<0.){vec3 m=mix(x,y,x.z/(x.z-y.z));float rr=rad(m);if(rr>rin&&rr<17.){float e=smoothstep(rin,rin*1.15,rr)*smoothstep(17.,9.,rr);vec3 g=disc(m,k,k0,rr)*e;c+=tr*g;tr*=1.-.82*e*clamp(g.r+.25,0.,1.);}}
  if(kind>0&&r1>rh*1.05&&r1<34.){vec3 m=.5*(x+y),u=normalize(m);float ds=length(y-x),ca=abs(dot(u,bm)),wd=kind==1?.075:.05;
   float b=exp(-(1.-ca)/(wd*wd))*exp(-r1*.06)/(1.+.05*r1*r1);c+=tr*ds*b*(kind==1?vec3(.35,.62,1.):vec3(.75,.35,1.))*(.5+.5*ns(vec3(r1*1.6-T*2.5,1.,seed)))*.75;
   if(kind==2){float s2=max(1.-u.z*u.z,.02),L=r1/s2,ph=atan(u.y,u.x);for(int j=0;j<2;j++){float L0=j==0?6.5:12.;float w=(L-L0)/(.055*L0);c+=tr*ds*exp(-w*w)*pow(.5+.5*cos(ph*(j==0?7.:9.)+T*.25+float(j)),10.)*(.55+.45*sin(T*1.3+L+ph*3.))*vec3(.25,1.,.72)*.22;}}}
  x=y;if(length(k)>900.*max(abs(k0),.02)||tr<.02)break;}
 if(out_){go(x,k,k0,dx,dk,r);vec3 d=normalize(dx);float px=clamp(max(length(dFdx(d)),length(dFdy(d))),1e-4,.4);c+=tr*sky(d,1./max(abs(k0),.03),px);}
 c=1.-exp(-c*1.25);c=mix(pow(c,vec3(.86)),vec3(step(0.,white)),abs(white));c+=(h(vec3(gl_FragCoord.xy,mod(T*20.,97.)))-.5)/160.;o=vec4(c,1.);}`;

  function View(canvas) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    function part(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var P = gl.createProgram(); gl.attachShader(P, part(gl.VERTEX_SHADER, VS)); gl.attachShader(P, part(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
    var U = {}; ['R', 'X', 'E0', 'E1', 'E2', 'E3', 'V', 'a', 'q', 'rh', 'zoom', 'T', 'seed', 'white', 'kind', 'N'].forEach(function (k) { U[k] = gl.getUniformLocation(P, k); });
    /* yaw and pitch in radians; yaw 0 looks straight at the hole, pi looks back at the way in */
    this.draw = function (f, r, yaw, pitch, T, white, zoom, steps) {
      var e = eye(f, Math.max(r, f.end + 0.02)), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P);
      gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform3fv(U.X, e.x);
      for (var i = 0; i < 4; i++) gl.uniform4fv(U['E' + i], e.e[i]);
      gl.uniformMatrix3fv(U.V, false, [cp * cy, sp, cp * sy, -sp * cy, cp, -sp * sy, -sy, 0, cy]);
      gl.uniform1f(U.a, f.a); gl.uniform1f(U.q, f.q); gl.uniform1f(U.rh, f.rh); gl.uniform1f(U.zoom, zoom || 0.95); gl.uniform1f(U.T, T % 3600);
      gl.uniform1f(U.seed, Math.floor(f.look * 97)); gl.uniform1f(U.white, white || 0); gl.uniform1i(U.kind, f.kind); gl.uniform1i(U.N, steps || 130);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    this.gl = gl;
  }
  root.View = View; root.View.eye = eye; root.View.lf = lf; root.View.dot = dot; root.View.rOf = rOf;
})(typeof window === 'undefined' ? globalThis : window);
