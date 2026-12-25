/* What the faller sees, from just outside the outer horizon to the inner one.
   Light is traced backwards from the eye, pixel by pixel, through the curved space of the hole, as on the parent page.

   What is new here is the faller's speed. Next to the inner horizon it can pass any number a graphics chip can hold, so the job is split:
     1. rays are traced for a calm companion at the same place (no spin of its own, falling from rest), whose view stays well behaved;
     2. the faller's view is the companion's, squeezed and recoloured by the exact rule for relative motion.
   e^h is the shift dead ahead. On the bright side, past h = LENS, the picture is magnified to keep the
   outside world visible; the true shift still sets the colours. The still side is never magnified. */
(function (root) {
  'use strict';
  var LENS = 1.6;
  function lf(f, x, r) {
    var a = f.a, R = r * r + a * a;
    return { l: [1, (r * x[0] + a * x[1]) / R, (r * x[1] - a * x[0]) / R, x[2] / r], f: r * r * (2 * r - f.q * f.q) / (r * r * r * r + a * a * x[2] * x[2]) };
  }
  function dot(m, u, v) {
    var a = 0, b = 0; for (var i = 0; i < 4; i++) { a += m.l[i] * u[i]; b += m.l[i] * v[i]; }
    return -u[0] * v[0] + u[1] * v[1] + u[2] * v[2] + u[3] * v[3] + m.f * a * b;
  }
  /* e comes from Inner.state: position, motion and light shift */
  function eye(f, e) {
    var a = f.a, r = e.r, c = Math.max(-1 + 1e-9, Math.min(1 - 1e-9, e.u)), sn = Math.sqrt(1 - c * c), S = r * r + a * a * c * c;
    var x = [r * sn, a * sn, r * c], m = lf(f, x, r);                        // x + iy = (r + ia) sin(angle), turned so that phi = 0
    function vel(rd, th, ph, v) { return [v - rd, rd * sn + r * c * th - a * sn * ph, a * c * th + r * sn * ph, rd * c - r * sn * th]; }
    /* the companion */
    var s = Math.sqrt(2 * r - f.q * f.q), R = Math.sqrt(r * r + a * a), rd = -s * R / S;
    var u = vel(rd, 0, -a * s / ((R + s) * S), 1 + s * s * R / ((R + s) * S) + rd), ax = [u];
    [[0, -x[0], -x[1], -x[2]], [0, 0, 0, 1], [0, -x[1], x[0], 0]].forEach(function (v) {
      v = v.slice();
      for (var pass = 0; pass < 2; pass++) ax.forEach(function (w, i) { var k = dot(m, v, w) * (i ? 1 : -1); for (var j = 0; j < 4; j++) v[j] -= k * w[j]; });
      var n = Math.sqrt(dot(m, v, v)); ax.push(v.map(function (y) { return y / n; }));
    });
    /* the faller */
    var z = e.w0, F = vel(-e.root / S, -e.pu / (sn * S), (f.L / (sn * sn) - a + a * z) / S, (a * (f.L - a * sn * sn) + (r * r + a * a) * z) / S);
    var b = [1, 2, 3].map(function (i) { return dot(m, F, ax[i]); }), n = Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]) || 1e-12;
    return { x: x, e: ax, m: m, F: F, b: b.map(function (y) { return y / n; }), h: Math.asinh(n), gamma: -dot(m, F, u), below: e.P > 0 ? (e.P + e.root) / Math.abs(e.s * (e.s - f.D)) : (r * r + f.K) / (e.root - e.P) };
  }
  /* the h to draw with; e^(E.h - drawn) is the magnification */
  function drawn(f, E) { return f.bright ? Math.min(E.h, LENS) : E.h; }
  /* where the overwhelming light comes from: outside on the bright side, below on the still side */
  function glare(f, E) { return turn(f.bright ? [-1, 0, 0] : [1, 0, 0], E.b, drawn(f, E)); }
  /* a direction in the companion's view, moved to the faller's */
  function turn(d, b, h) {
    var c = d[0] * b[0] + d[1] * b[1] + d[2] * b[2], g = Math.cosh(h), s = Math.sinh(h), k = g + s * c;
    return d.map(function (y, i) { return (y - c * b[i] + (g * c + s) * b[i]) / k; });
  }

  var VS = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
  var FS = `#version 300 es
precision highp float; precision highp int; out vec4 o;
uniform vec2 R,squash; uniform vec3 X,B,hd; uniform vec4 E0,E1,E2,E3; uniform mat3 V; uniform float a,q,zoom,T,seed,white,fine,h0,M,spin,halo; uniform int N,test;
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
 float k=clamp(g,.12,2.2);c*=mix(vec3(1.),tint(k)*1.05,.7)*pow(k,1.2);
 float K=2.725*min(g,1e8);                                                        // the afterglow of the Big Bang, in kelvin as the faller sees it
 return c+tint(max(K/6500.,.05))*smoothstep(6.5,9.6,log(max(K,1.)))*.42;}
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
vec3 disc(vec3 p,vec3 k,float k0,float r,float W){
 float w=sqrt(max(r-q*q,.01))/(r*r+a*sqrt(max(r-q*q,.01)));vec4 u=vec4(1.,-w*p.y,w*p.x,0.);
 float A=r*r+a*a,f=(2.*r-q*q)/(r*r);vec3 l=vec3((r*p.x+a*p.y)/A,(r*p.y-a*p.x)/A,0.);float lu=1.+dot(l,u.yzw);
 float n=1.-dot(u.yzw,u.yzw)-f*lu*lu;if(n<=0.)return vec3(0.);
 float g=W/max(abs(k0+dot(k,u.yzw))/sqrt(n),.05);
 float an=atan(p.y,p.x)-T*w,sw=fb(vec3(cos(an)*r*.8,sin(an)*r*.8,r*2.6));sw=mix(sw,ns(vec3(r*5.,3.,seed)),.3);
 float t=.62*pow(6./r,.75)*clamp(g,.2,1.9);vec3 c=tint(t);return c*c*pow(clamp(g,.1,1.8),1.5)*pow(6./r,1.1)*(.12+smoothstep(.25,.75,sw))*.62;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y*1.25)*2.*zoom*squash;vec3 n1=normalize(V*vec3(1.,p.y,p.x));       // in, up, across: the faller's own view
 vec3 w=n1-B;float cm=.5*dot(w,w),cp=2.-cm,ep=exp(h0),em=1./ep,D=.5*(ep*cm+em*cp);                          // cm = 1 - cos, kept exact when small
 vec3 n=normalize((n1-(1.-cm)*B)+.5*(em*cp-ep*cm)*B);float t2=cm/max(cp,1e-6),W=M*((1.+t2/M/M)/(1.+t2))/D;          // the companion's view, and the shift between them
 vec4 K=-E0+n.x*E1+n.y*E2+n.z*E3;                                                                           // the ray, backwards in time
 vec3 x=X,k,dx,dk,d2,k2,d3,k3,d4,k4;float r=rad(x);{float A=r*r+a*a,D=r*r*r*r+a*a*x.z*x.z,f=r*r*(2.*r-q*q)/D;vec3 l=vec3((r*x.x+a*x.y)/A,(r*x.y-a*x.x)/A,x.z/r);float s=f*(K.x+dot(l,K.yzw));k=K.yzw+s*l;K.x=-K.x+s;}
 float k0=K.x,tr=1.,far=45.;vec3 c=vec3(0.);bool out_=false;float rin=max(1.5,6.-4.2*a-1.2*q);
 for(int i=0;i<N;i++){
  go(x,k,k0,dx,dk,r);if(r>far&&dot(x,dx)>0.){out_=true;break;}
  float sp=length(dx),H=(r>12.?.13:.085)*r/max(sp,1e-4);H=min(H,.22*length(k)/max(length(dk),1e-6)+.002*r/max(sp,1e-4));
  H*=fine;float r1;go(x+dx*H*.5,k+dk*H*.5,k0,d2,k2,r1);go(x+d2*H*.5,k+k2*H*.5,k0,d3,k3,r1);go(x+d3*H,k+k3*H,k0,d4,k4,r1);
  vec3 y=x+(dx+2.*(d2+d3)+d4)*H/6.;k+=(dk+2.*(k2+k3)+k4)*H/6.;
  if(x.z*y.z<0.&&test==0){vec3 m=mix(x,y,x.z/(x.z-y.z));float rr=rad(m);if(rr>rin&&rr<17.){float e=smoothstep(rin,rin*1.15,rr)*smoothstep(17.,9.,rr);vec3 g=disc(m,k,k0,rr,W)*e;c+=tr*g;tr*=1.-.82*e*clamp(g.r+.25,0.,1.);}}
  x=y;if(length(k)>1e6*max(abs(k0),.02)||tr<.02)break;}
 if(out_){go(x,k,k0,dx,dk,r);vec3 d=normalize(dx);float px=clamp(max(length(dFdx(d)),length(dFdy(d))),1e-4,.4);
  if(test==1){o=vec4(d*.5+.5,1.);return;}
  float cs=cos(spin),sn=sin(spin);d.xy=mat2(cs,sn,-sn,cs)*d.xy;c+=tr*sky(d,W/max(abs(k0),.03),px);}
 if(test==1){o=vec4(0.);return;}
 {vec3 v=n1-hd;float t2=dot(v,v);c+=halo*vec3(.82,.92,1.15)*(3.*exp(-t2/(.0006+.004*halo))+.028*halo/(t2+.015));}
 c=1.-exp(-c*1.25);c=mix(pow(c,vec3(.86)),vec3(step(0.,white)),abs(white));c+=(h(vec3(gl_FragCoord.xy,mod(T*20.,97.)))-.5)/160.;o=vec4(c,1.);}`;

  function View(canvas) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    function part(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var P = gl.createProgram(); gl.attachShader(P, part(gl.VERTEX_SHADER, VS)); gl.attachShader(P, part(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
    var U = {}; ['R', 'squash', 'X', 'B', 'hd', 'E0', 'E1', 'E2', 'E3', 'V', 'a', 'q', 'zoom', 'T', 'seed', 'white', 'fine', 'h0', 'M', 'spin', 'halo', 'N', 'test'].forEach(function (k) { U[k] = gl.getUniformLocation(P, k); });
    /* o: yaw, pitch (0 looks at the hole, pi looks back out), zoom, time (outside time in units of the hole's mass), white, squash */
    this.draw = function (f, e, o) {
      var E = eye(f, e), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), h0 = drawn(f, E), i;
      var hd = glare(f, E), k = f.bright ? e.w0 : E.below, glow = Math.max(0, Math.log10(k) - 1.5);
      /* on the still side, some falls see all outside light along nearly one line through the hole; those rays need finer steps */
      var fine = f.bright || E.h < 2.5 ? 1 : E.h < 5 ? 0.5 : 0.35;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P);
      gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform2fv(U.squash, o.squash || [1, 1]); gl.uniform3fv(U.X, E.x); gl.uniform3fv(U.B, E.b); gl.uniform3fv(U.hd, hd);
      for (i = 0; i < 4; i++) gl.uniform4fv(U['E' + i], E.e[i]);
      gl.uniformMatrix3fv(U.V, false, [cp * cy, sp, cp * sy, -sp * cy, cp, -sp * sy, -sy, 0, cy]);
      gl.uniform1f(U.a, f.a); gl.uniform1f(U.q, f.q); gl.uniform1f(U.zoom, o.zoom || 0.95); gl.uniform1f(U.T, o.time || 0); gl.uniform1f(U.spin, (o.spin || 0) % (2 * Math.PI));
      gl.uniform1f(U.h0, h0); gl.uniform1f(U.M, Math.min(1e30, Math.exp(E.h - h0))); gl.uniform1f(U.halo, glow * (f.bright ? 0.012 : 0.05));
      gl.uniform1f(U.seed, Math.floor(f.look * 97)); gl.uniform1f(U.white, o.white || 0); gl.uniform1f(U.fine, fine); gl.uniform1i(U.N, Math.round(230 / fine)); gl.uniform1i(U.test, o.test ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return E;
    };
    this.gl = gl;
  }
  root.View = View; View.eye = eye; View.dot = dot; View.glare = glare; View.drawn = drawn;
})(typeof window === 'undefined' ? globalThis : window);
