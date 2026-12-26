/* When light from the whole sky turns deadly, for a sample of the falls, and when that light's own gravity takes over (an estimate).
   gcc -O3 -fopenmp light.c -o light -lm && ./light 1000000 */
#define main sim_main
#include "simulate.c"
#undef main
#include <string.h>
static int cap(double a,double rp,double rm,double L,double K){double g=a*a-a*L;if(rp*rp+g<=0)return 0;for(int i=1;i<=90;i++){double r=rp/(1-i/91.),p=r*r+g;if(p*p-(r-rp)*(r-rm)*K<=0)return 0;}return 1;}
static void light(Fall*f,double u,double*up,double*dn){double sn=sqrt(1-u*u),H=8.5;int n=36;*up=*dn=0;for(int j=0;j<2*n;j++){double Y=-H+H*(j+.5)/n,L=sn*(Y+f->a*sn),p=f->rm*f->rm+f->a*f->a-f->a*L;int lo=0,hi=8*n;/* captured set is an interval in X */if(!cap(f->a,f->rp,f->rm,L,Y*Y))continue;while(hi-lo>1){int m=(lo+hi)/2;double X=H*m/(8*n);if(cap(f->a,f->rp,f->rm,L,X*X+Y*Y))lo=m;else hi=m;}double w=2*H*(lo+.5)/(8*n)*H/n*fabs(p);if(p>0)*up+=w;else *dn+=w;}}
int main(int c,char**v){int N=atoi(v[1]);double*T=malloc(8*N),*G=malloc(8*N),*st=malloc(8*N);int*k=malloc(4*N);
#pragma omp parallel
{Fall*f=malloc(sizeof*f);
#pragma omp for schedule(dynamic,500)
for(int i=0;i<N;i++){make((long)i*(10000000/N)+7%(10000000/N),f,1500);double a,b;light(f,f->um*sin(f->phase),&a,&b);double op=f->bright?a:b;
 double fl=1.2509e-5*op/(M_PI*f->D*f->D)*f->unit*f->unit; /* J s/m2: dose = fl/time left */
 k[i]=f->kind*2+f->bright;T[i]=fl/3.5e5;
 /* own gravity: both streams, geometric mean. 8 pi r^2(Tuu+Tvv)=m, flux energy: T_vv(S) = rho*I/(4 pi) per Killing time^2 ... m = 8pi rho M^2 * 2 sqrt(ab)/(4pi) ; takes over at |X2| = m/|V| S-> time = X2/(2 kappa) */
 double rhoM=4.17e-14*8.262e-45*pow(f->unit*299792458.,2)*8*M_PI, S=f->rm*f->rm+f->a*f->a, kap=f->D/(2*S); double m=rhoM*2*sqrt(a*b)/(4*M_PI)/S; G[i]=m/(2*kap)/(2*kap/1)*f->unit;st[i]=m/(4*kap*kap);}
}
 const char*nm[]={"spin still","spin bright","charge still","charge bright","both still","both bright","ALL WITH SPIN"};
 for(int g=0;g<7;g++){double*x=malloc(8*N),*y=malloc(8*N),*z=malloc(8*N);int n=0,zero=0;for(int i=0;i<N;i++)if(k[i]==g||(g==6&&k[i]/2!=1)){if(T[i]<=0){zero++;continue;}x[n]=T[i];y[n]=G[i];z[n++]=st[i];}
 if(!n){printf("%s: falls with no opposing outside light %d\n",nm[g],zero);continue;}qsort(x,n,8,cmp);qsort(y,n,8,cmp);qsort(z,n,8,cmp);
 printf("%-14s n %d none %d | seconds left when burned: min %.3g 5%% %.3g mid %.3g 95%% %.3g max %.3g | own gravity takes over at: 5%% %.2g mid %.2g 95%% %.2g | strain scale mid %.2g max %.2g\n",nm[g],n,zero,x[0],x[n/20],x[n/2],x[n*19/20],x[n-1],y[n/20],y[n/2],y[n*19/20],z[n/2],z[n-1]);}
}
