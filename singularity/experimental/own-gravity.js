// How strong the infalling light must be before its own gravity changes the inside of the hole. Run: node own-gravity.js
// Interior of a charged hole with two equal opposite beams of light, own gravity included (Einstein eqs, homogeneous interior):
// ds2=-dtau2+X2dx2+r2dOmega, dtau=X dl. y=ln r, A=ln X, h=dy/dl<0, V=1/r2-q2/r4, beams 8 pi rho X2 = m/r2
//  h' = -2h2 - X2 V ;  constraint: 2 A' h = m/r2 - h2 - X2 V.   A faller with energy 1 has dt = X2 dl /sqrt(1+X2)
function run(q,m,rs,dlMax=0.01){const d=Math.sqrt(1-q*q),rm=1-d,k=d/(rm*rm);let r0=1,X2=-(1-2/r0+q*q/r0/r0);
 let Y=[Math.log(r0),Math.log(X2)/2,-X2/r0,0];
 const F=Y=>{const r=Math.exp(Y[0]),x=Math.exp(2*Y[1]),V=1/r/r-q*q/r**4,h=Y[2];return [h,(m/r/r-h*h-x*V)/(2*h),-2*h*h-x*V,x/Math.sqrt(1+x)]};
 const out=[];let l=0,onset=null;
 for(let i=0;i<4e6;i++){const k1=F(Y);const st=dlMax*Math.min(1,1/Math.abs(k1[1]),1/Math.abs(k1[2]/Y[2]||1));const ad=(k,s)=>Y.map((v,j)=>v+s*k[j]);const k2=F(ad(k1,st/2)),k3=F(ad(k2,st/2)),k4=F(ad(k3,st));Y=Y.map((v,j)=>v+st/6*(k1[j]+2*k2[j]+2*k3[j]+k4[j]));l+=st;
  const r=Math.exp(Y[0]),x=Math.exp(2*Y[1]),V=1/r/r-q*q/r**4;
  // onset: beams' term equals the vacuum term in the constraint
  if(!onset&&m/r/r>Math.abs(x*V))onset={X2:x,r,A1:F(Y)[1],h:Y[2]};
  if(2*Y[1]<rs||r<0.02*rm){return {rm,kap:k,onset,end:{lnX2:2*Y[1],r,h:Y[2],A1:F(Y)[1]}}}}
 return {onset,end:Y}}
if(require.main===module){
console.log('q m | onset X2/m | X2on predicted m/(r2|V|) | A1 at end / vacuum | h/m at end | r at end / inner horizon | step check');
for(const q of [0.5,0.8,0.95])for(const m of [1e-2,1e-4,1e-8,1e-16,1e-32]){const a=run(q,m,Math.log(m)-60),b=run(q,m,Math.log(m)-60,0.003);const o=a.onset;console.log(q,m,(o.X2/m).toFixed(3),(1/(o.r**2*Math.abs(1/o.r**2-q*q/o.r**4))).toFixed(3),(a.end.A1/(-a.kap)).toFixed(3),(a.end.h/m).toFixed(4),'| r end/rm',(a.end.r/a.rm).toFixed(6),'| step check',Math.abs(a.end.h/b.end.h-1).toExponential(1))}
// follow all the way for strong beams
for(const m of [0.1,0.03,0.01]){const a=run(0.8,m,-1e9);console.log('to the end, m',m,'lnX2',a.end.lnX2.toFixed(1),'r/rm',(a.end.r/a.rm).toFixed(3))}}
