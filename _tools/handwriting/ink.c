#ifndef INK_C
#define INK_C
// Turns pen strokes into what the two networks read. The same file is compiled for training and for the page.
//   picture view : 32x32, 6 stroke directions (order and writing direction do not matter) + 1 map of stroke ends
//   path view    : up to L points in writing order: x, y, direction, pen marks, progress
#include <math.h>
#include <string.h>
#include <stdlib.h>
#define G 32
#define CA 7
#define CB 8
#define L 160
#define MAXP 4096
#define MAXS 80
#define MAPN (CA*G*G)
#define SEQN (CB*L)
typedef struct { unsigned long long s; } Rng;
static float U(Rng*r){ r->s^=r->s<<13; r->s^=r->s>>7; r->s^=r->s<<17; return (float)((r->s>>40)&0xffffff)/16777216.f; }   // 0..1
static float Nrm(Rng*r){ return (U(r)+U(r)+U(r)+U(r)-2.f)*1.7320508f; }
typedef struct { float x[MAXP],y[MAXP]; int n, ns, a[MAXS+1]; } Ink;

static void load(const short*p,int n,Ink*k){                 // rows of x,y; a row starting -9999 ends a stroke
  k->n=k->ns=0;k->a[0]=0;
  for(int i=0;i<n;i++){
    if(p[2*i]==-9999){ if(k->n>k->a[k->ns]&&k->ns<MAXS)k->a[++k->ns]=k->n; continue; }
    if(k->n>=MAXP)continue; int f=k->a[k->ns]; if(k->n>f&&k->x[k->n-1]==p[2*i]&&k->y[k->n-1]==p[2*i+1])continue;
    k->x[k->n]=p[2*i];k->y[k->n]=p[2*i+1];k->n++;
  }
  k->n=k->a[k->ns];
}
static void tidy(Ink*k){                                     // put the longest side in 0..1
  float x0=1e9f,x1=-1e9f,y0=1e9f,y1=-1e9f; for(int i=0;i<k->n;i++){x0=fminf(x0,k->x[i]);x1=fmaxf(x1,k->x[i]);y0=fminf(y0,k->y[i]);y1=fmaxf(y1,k->y[i]);}
  float m=fmaxf(x1-x0,y1-y0);if(m<1e-6f)m=1; for(int i=0;i<k->n;i++){k->x[i]=(k->x[i]-(x0+x1)/2)/m+.5f;k->y[i]=(k->y[i]-(y0+y1)/2)/m+.5f;}
}
static void smooth(Ink*k){                                   // light 1-2-1 smoothing inside each stroke
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];float px=k->x[a],py=k->y[a];for(int i=a+1;i<b-1;i++){float cx=k->x[i],cy=k->y[i];k->x[i]=(px+2*cx+k->x[i+1])/4;k->y[i]=(py+2*cy+k->y[i+1])/4;px=cx;py=cy;}}
}
static void distort(Ink*k,Rng*r,float A){                    // imagined other writers (training only)
  static _Thread_local Ink t; 
  if(k->ns>3&&U(r)<.06f*A){                                  // forget a short stroke
    int s=(int)(U(r)*k->ns);float l=0;for(int i=k->a[s]+1;i<k->a[s+1];i++)l+=hypotf(k->x[i]-k->x[i-1],k->y[i]-k->y[i-1]);
    if(l<.12f){int d=k->a[s+1]-k->a[s];memmove(k->x+k->a[s],k->x+k->a[s+1],(k->n-k->a[s+1])*4);memmove(k->y+k->a[s],k->y+k->a[s+1],(k->n-k->a[s+1])*4);for(int q=s+1;q<=k->ns;q++)k->a[q-1]=q-1<=s?k->a[q-1]:k->a[q-1];for(int q=s+1;q<k->ns;q++)k->a[q]=k->a[q+1]-d;k->ns--;k->n-=d;}
  }
  float js=.022f*A*U(r)*2,jz=.07f*A*U(r)*2;                  // every stroke moves and resizes a little
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];float mx=0,my=0;for(int i=a;i<b;i++){mx+=k->x[i];my+=k->y[i];}mx/=b-a;my/=b-a;
    float dx=Nrm(r)*js,dy=Nrm(r)*js,zx=1+Nrm(r)*jz,zy=1+Nrm(r)*jz,w=Nrm(r)*jz*.8f;
    for(int i=a;i<b;i++){float u=(k->x[i]-mx)*zx,v=(k->y[i]-my)*zy;k->x[i]=mx+dx+u-w*v;k->y[i]=my+dy+v+w*u;}}
  float an=Nrm(r)*.1f*A,sh=Nrm(r)*.13f*A,sv=Nrm(r)*.08f*A,zx=expf(Nrm(r)*.12f*A),f1=U(r)*6.28f,f2=U(r)*6.28f,g1=2+U(r)*4,g2=2+U(r)*4,w1=.035f*A*U(r),w2=.035f*A*U(r),bx=Nrm(r)*.18f*A,by=Nrm(r)*.18f*A;
  float c=cosf(an),s_=sinf(an);
  for(int i=0;i<k->n;i++){float u=k->x[i],v=k->y[i];float p=u+w1*sinf(g1*v+f1)+bx*u*(1-u),q=v+w2*sinf(g2*u+f2)+by*v*(1-v);p-=.5f;q-=.5f;float e=(p+sh*q)*zx,h=q+sv*p;k->x[i]=c*e-s_*h+.5f;k->y[i]=s_*e+c*h+.5f;}
  float pn=.004f*A*U(r);if(pn>.001f)for(int i=0;i<k->n;i++){k->x[i]+=Nrm(r)*pn;k->y[i]+=Nrm(r)*pn;}
  if(U(r)<.25f*A&&k->ns>1){                                  // join some strokes, as in quick writing
    float pj=U(r)*.35f;int m=0;t.ns=0;t.a[0]=0;for(int s=0;s<k->ns;s++){for(int i=k->a[s];i<k->a[s+1];i++){t.x[m]=k->x[i];t.y[m++]=k->y[i];}
      int join=0;if(s+1<k->ns){int e=k->a[s+1]-1;float d=hypotf(k->x[e+1]-k->x[e],k->y[e+1]-k->y[e]);join=d<.45f&&U(r)<pj;}if(!join)t.a[++t.ns]=m;}
    k->ns=t.ns;memcpy(k->a,t.a,sizeof t.a);
  }
}
// messy finger writing (training and the messy check only): joined strokes, rounded corners, tiny coarse writing, strong slant
float MESS=0; void setmess(float m){MESS=m;}
static void messy(Ink*k,Rng*r,float A){
  static _Thread_local Ink t;
  if(U(r)<.65f&&k->ns>1){                                    // the finger stays on the screen between close strokes
    float pj=.25f+.65f*U(r),far=.3f+.3f*U(r);int m=0;t.ns=0;t.a[0]=0;
    for(int s=0;s<k->ns;s++){for(int i=k->a[s];i<k->a[s+1]&&m<MAXP;i++){t.x[m]=k->x[i];t.y[m++]=k->y[i];}
      int join=0;if(s+1<k->ns){int e=k->a[s+1]-1;join=hypotf(k->x[e+1]-k->x[e],k->y[e+1]-k->y[e])<far&&U(r)<pj;}if(!join)t.a[++t.ns]=m;}
    k->ns=t.ns;k->n=m;memcpy(k->a,t.a,sizeof t.a);memcpy(k->x,t.x,m*4);memcpy(k->y,t.y,m*4);
  }
  if(U(r)<.7f){                                              // corners cut round: even steps, then a blur along the stroke
    float sg=(.006f+.03f*U(r)*U(r))*A,st=.012f;int R=(int)(2.5f*sg/st)+1;int m=0;t.a[0]=0;
    for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1],m0=m;float left=0;t.x[m]=k->x[a];t.y[m++]=k->y[a];
      for(int i=a+1;i<b;i++){float dx=k->x[i]-k->x[i-1],dy=k->y[i]-k->y[i-1],l=hypotf(dx,dy);while(left+l>=st&&m<MAXP-2){float q=st-left;t.x[m]=k->x[i]-dx*(l-q)/l;t.y[m]=k->y[i]-dy*(l-q)/l;m++;l-=q;left=0;}left+=l;}
      if(b-a>1&&m<MAXP-1){t.x[m]=k->x[b-1];t.y[m++]=k->y[b-1];}t.a[s+1]=m;(void)m0;}
    if(m<MAXP-2){k->n=m;memcpy(k->a,t.a,sizeof t.a);
      for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];for(int i=a;i<b;i++){int rr=R;if(i-a<rr)rr=i-a;if(b-1-i<rr)rr=b-1-i;float w=0,x=0,y=0;for(int q=-rr;q<=rr;q++){float g=expf(-.5f*q*q*st*st/(sg*sg+1e-9f));w+=g;x+=g*t.x[i+q];y+=g*t.y[i+q];}k->x[i]=x/w;k->y[i]=y/w;}}}
  }
  {float sh=Nrm(r)*.16f*A,sv=Nrm(r)*.12f*A,zx=expf(Nrm(r)*.18f*A),dr=Nrm(r)*.12f*A;for(int i=0;i<k->n;i++){float u=(k->x[i]-.5f)*zx,v=k->y[i]-.5f;float z=1+dr*u;k->x[i]=u+sh*v+.5f;k->y[i]=(v+sv*u)*z+.5f;}}
  if(U(r)<.5f){float q=16+50*U(r);int m=0,f=0;              // written very small: points snap to a coarse grid
    for(int s=0;s<k->ns;s++){int a=f;f=k->a[s+1];int m0=m;for(int i=a;i<f;i++){float x=roundf(k->x[i]*q)/q,y=roundf(k->y[i]*q)/q;if(m>m0&&x==k->x[m-1]&&y==k->y[m-1])continue;k->x[m]=x;k->y[m++]=y;}k->a[s+1]=m;}k->n=m;smooth(k);}
}
#include "scribble.h"
static void reorder(Ink*k,Rng*r,float A){                    // other stroke orders and directions (path view only)
  static _Thread_local Ink t; if(U(r)>=.22f*A*REORD||k->ns<2)return; int o[MAXS];for(int s=0;s<k->ns;s++)o[s]=s;
  int nsw=1+(int)(U(r)*3);if(REORD>1&&U(r)<.3f)nsw+=k->ns;for(int q=0;q<nsw;q++){int i=(int)(U(r)*(k->ns-1)),j=U(r)<.75f?i+1:(int)(U(r)*k->ns);int z=o[i];o[i]=o[j];o[j]=z;}
  int m=0;t.a[0]=0;for(int s=0;s<k->ns;s++){int a=k->a[o[s]],b=k->a[o[s]+1],rev=U(r)<.06f;for(int i=a;i<b;i++){int z=rev?b-1-(i-a):i;t.x[m]=k->x[z];t.y[m++]=k->y[z];}t.a[s+1]=m;}
  memcpy(k->x,t.x,m*4);memcpy(k->y,t.y,m*4);memcpy(k->a,t.a,sizeof t.a);
}
// centre on the ink and scale by how far it spreads (the idea that worked best in round 7 of the first version)
static void frame(Ink*k,float sq,float zoom,float ox,float oy){
  double w=1e-6,mx=0,my=0,vx=0,vy=0;
  for(int pass=0;pass<2;pass++){if(pass){mx/=w;my/=w;}
    for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];for(int i=a;i<b;i++){int j=i>a?i-1:i;double d=hypotf(k->x[i]-k->x[j],k->y[i]-k->y[j])+(i==a?.01:0),x=(k->x[i]+k->x[j])/2,y=(k->y[i]+k->y[j])/2;
      if(!pass){w+=d;mx+=d*x;my+=d*y;}else{double q=d*d/12;vx+=d*((x-mx)*(x-mx)+q*0);vy+=d*((y-my)*(y-my));}}}}
  float ux=4*sqrtf(vx/w+2e-4),uy=4*sqrtf(vy/w+2e-4),m=fmaxf(ux,uy),W=m*powf(ux/m,sq),H=m*powf(uy/m,sq);
  for(int i=0;i<k->n;i++){k->x[i]=(k->x[i]-(float)mx)/W*zoom+.5f+ox;k->y[i]=(k->y[i]-(float)my)/H*zoom+.5f+oy;}
}
static inline void put(float*m,int c,float x,float y,float w){
  int i=(int)floorf(x),j=(int)floorf(y);if(i<0||j<0||i>=G-1||j>=G-1)return;float p=x-i,q=y-j;float*o=m+c*G*G+j*G+i;o[0]+=w*(1-p)*(1-q);o[1]+=w*p*(1-q);o[G]+=w*(1-p)*q;o[G+1]+=w*p*q;}
static void picture(const Ink*k,float*m){
  memset(m,0,MAPN*4);
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];
    for(int i=a+1;i<b;i++){float x=k->x[i-1]*G-.5f,y=k->y[i-1]*G-.5f,dx=k->x[i]*G-.5f-x,dy=k->y[i]*G-.5f-y,l=hypotf(dx,dy);if(l<1e-4f)continue;
      // direction from a wider window, so single jitters do not count
      int p=i-1,q=i;while(p>a&&hypotf(k->x[q]-k->x[p],k->y[q]-k->y[p])<.05f){p--;if(q<b-1)q++;}
      float an=atan2f(k->y[q]-k->y[p],k->x[q]-k->x[p])/3.14159265f*6;if(an<0)an+=6;if(an>=6)an-=6;int c=(int)an;if(c>5)c=5;float f=an-c;int c2=(c+1)%6;
      int n=(int)ceilf(l*3);for(int t=0;t<n;t++){float u=x+dx*(t+.5f)/n,v=y+dy*(t+.5f)/n;put(m,c,u,v,(1-f)*l/n);put(m,c2,u,v,f*l/n);}}
    put(m,6,k->x[a]*G-.5f,k->y[a]*G-.5f,1);put(m,6,k->x[b-1]*G-.5f,k->y[b-1]*G-.5f,1);}
  for(int i=0;i<MAPN;i++)m[i]=m[i]>1.2f?1.2f:m[i];
}
static int path(const Ink*k,float*o){
  memset(o,0,SEQN*4);float len[MAXS],T=0;for(int s=0;s<k->ns;s++){len[s]=0;for(int i=k->a[s]+1;i<k->a[s+1];i++)len[s]+=hypotf(k->x[i]-k->x[i-1],k->y[i]-k->y[i-1]);T+=len[s];}
  float step=.055f;int cnt[MAXS],tot;for(;;){tot=0;for(int s=0;s<k->ns;s++){cnt[s]=2+(int)(len[s]/step);tot+=cnt[s];}if(tot<=L||step>5)break;step*=1.07f;}
  int z=0;for(int s=0;s<k->ns&&z<L;s++){int a=k->a[s],b=k->a[s+1],i=a;float done=0,seg=0;
    for(int t=0;t<cnt[s]&&z<L;t++,z++){float want=len[s]*t/(cnt[s]-1);while(i<b-1){seg=hypotf(k->x[i+1]-k->x[i],k->y[i+1]-k->y[i]);if(done+seg>=want)break;done+=seg;i++;}
      float f=i<b-1&&seg>1e-9f?(want-done)/seg:0;float X=k->x[i]+(i<b-1?f*(k->x[i+1]-k->x[i]):0),Y=k->y[i]+(i<b-1?f*(k->y[i+1]-k->y[i]):0);
      o[z]=(X-.5f)*2;o[L+z]=(Y-.5f)*2;o[4*L+z]=1;o[5*L+z]=t==0;o[6*L+z]=t==cnt[s]-1;o[7*L+z]=(float)z/L;}}
  for(int i=0;i<z;i++){int p=i>0?i-1:i,q=i<z-1?i+1:i;if(o[5*L+i])p=i;if(o[6*L+i])q=i;float dx=o[q]-o[p],dy=o[L+q]-o[L+p],d=hypotf(dx,dy)+1e-6f;o[2*L+i]=dx/d;o[3*L+i]=dy/d;}
  return z;
}
// aug 0: as written. Otherwise strength; seed picks the distortion. look: small fixed tilt for a second opinion
void view(const short*p,int n,float aug,unsigned seed,float look,float*map,float*seq){
  static _Thread_local Ink k;Rng r={seed*2654435761ull+88172645463325252ull};for(int i=0;i<4;i++)U(&r);
  load(p,n,&k);if(!k.ns){memset(map,0,MAPN*4);memset(seq,0,SEQN*4);return;}
  tidy(&k);smooth(&k);if(aug>0&&PARTS>0)scribble(&k,&r,aug);if(aug>0)distort(&k,&r,aug);if(aug<0||(aug>0&&MESS>0&&U(&r)<MESS))messy(&k,&r,fabsf(aug));
  if(look){float c=cosf(look),s=sinf(look);for(int i=0;i<k.n;i++){float u=k.x[i]-.5f,v=k.y[i]-.5f;k.x[i]=c*u-s*v+.5f;k.y[i]=s*u+c*v+.5f;}}
  frame(&k,.75f,.88f*(aug>0?expf(Nrm(&r)*.06f):1),aug>0?Nrm(&r)*.02f:0,aug>0?Nrm(&r)*.02f:0);
  picture(&k,map);if(aug>0)reorder(&k,&r,aug);path(&k,seq);
}
#ifndef __wasm__
#include <pthread.h>
typedef struct{const short*P;const long*off;const long*idx;int lo,hi;float aug;unsigned seed;float look;float*A,*B;}Job;
static void*run(void*v){Job*j=v;for(int i=j->lo;i<j->hi;i++){long q=j->idx[i];view(j->P+2*j->off[q],(int)(j->off[q+1]-j->off[q]),j->aug,j->seed+i*7919u,j->look,j->A+(long)i*MAPN,j->B+(long)i*SEQN);}return 0;}
void batch(const short*P,const long*off,const long*idx,int n,float aug,unsigned seed,float look,int th,float*A,float*B){
  pthread_t t[16];Job j[16];for(int i=0;i<th;i++){j[i]=(Job){P,off,idx,(int)((long)n*i/th),(int)((long)n*(i+1)/th),aug,seed,look,A,B};pthread_create(t+i,0,run,j+i);}for(int i=0;i<th;i++)pthread_join(t[i],0);}
typedef struct{const short*P[2];const long*off[2];const unsigned char*syn;const long*idx;const unsigned*seed;const float*aug;int lo,hi;float*A,*B;}JobS;
static void*runs(void*v){JobS*j=v;static _Thread_local float dump_[MAPN];for(int i=j->lo;i<j->hi;i++){int s=j->syn[i];long q=j->idx[i];view(j->P[s]+2*j->off[s][q],(int)(j->off[s][q+1]-j->off[s][q]),j->aug[i],j->seed[i],0,j->A?j->A+(long)i*MAPN:dump_,j->B+(long)i*SEQN);}return 0;}
void batchs(const short*P0,const long*o0,const short*P1,const long*o1,const unsigned char*syn,const long*idx,const unsigned*seed,const float*aug,int n,int th,float*A,float*B){
  pthread_t t[16];JobS j[16];for(int i=0;i<th;i++){j[i]=(JobS){{P0,P1},{o0,o1},syn,idx,seed,aug,(int)((long)n*i/th),(int)((long)n*(i+1)/th),A,B};pthread_create(t+i,0,runs,j+i);}for(int i=0;i<th;i++)pthread_join(t[i],0);}
#endif

#endif
