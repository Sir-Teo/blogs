// Everything the blog post runs: three readers, the code that invents messy handwriting, and the steps the figures show.
#define PATCH (1024*1024)
#define ARENA (12*1024*1024)
#define FILEMAX (3*1024*1024)
#include "engine.c"
#include "hl.c"
#include "codec.h"
#define MF 8192
#define MD 256
typedef struct{int K,F,D,k,nb,bt[16],bp[16],bn[16];float even;float*mu,*vs;int8_t*V,*M;float sM;float*m2;}Small;
static Small hs;static int8_t bytes_[9*1024*1024];static long bu;static Prob odds_[512*ODDS];
static int8_t*btake(long n){int8_t*p=bytes_+bu;bu+=(n+15)/16*16;return p;}
static float half(uint16_t h){int s=h>>15,e=h>>10&31,m=h&1023;float v=e?ldexpf(1+m/1024.f,e-15):ldexpf(m/1024.f,-14);return s?-v:v;}
static int nnet,nB;static const uint8_t*rp;static int ri(void){int32_t v;memcpy(&v,rp,4);rp+=4;return v;}static float rf(void){float v;memcpy(&v,rp,4);rp+=4;return v;}
static float*halves(long n){float*o=take(n);for(long i=0;i<n;i++){uint16_t h;memcpy(&h,rp+2*i,2);o[i]=half(h);}rp+=(2*n+3)/4*4;return o;}
static int8_t*packed(long rows,long cols,long cg){int8_t*o=btake(rows*cols);int n=ri();unpack_rows(rp,rows,cols,cg,o,odds_);rp+=(n+3)/4*4;return o;}
static void net_(int n){
  for(int e=nops+n;nops<e;nops++){int kind=ri(),cin=ri(),cout=ri(),k=ri(),dep=ri(),cc=(cout+PW-1)/PW*PW;long b0=bu;float*b=take(cc),*w=take((long)cc*dep);long u0=used;float*sc=halves(cout),*bb=halves(cout);float bs=rf(),ss=rf();memset(b,0,cc*4);for(int c=0;c<cout;c++)b[c]=bb[c]*bs;
    int8_t*q=packed(cout,dep,dep);for(int c=0;c<cc;c++)for(int d=0;d<dep;d++)w[(long)(c/PW*PW)*dep+(long)d*PW+c%PW]=c<cout?sc[c]*ss*q[(long)c*dep+d]:0;ops[nops]=(Op){kind,cin,cout,k,w,b};bu=b0;used=u0;}
}
// file 1 "HZ01": the rules. file 2 "HZ02": the path network. file 3 "HZ03": the picture network
int hz_load(const uint8_t*f){
  rp=f;int m=ri();
  if(m==0x31305a48){used=0;bu=0;nops=0;nnet=0;Small*r=&hs;r->K=ri();r->F=ri();r->D=ri();r->nb=ri();for(int i=0;i<r->nb;i++){r->bt[i]=ri();r->bp[i]=ri();r->bn[i]=ri();}r->even=rf();float sV=rf();r->sM=rf();
    r->mu=halves(r->F);r->vs=halves(r->F);for(int i=0;i<r->F;i++)r->vs[i]*=sV;r->V=packed(r->F,r->D,1);r->M=packed(r->K,r->D,1);r->m2=take(r->K);for(int c=0;c<r->K;c++){float s=0;for(int d=0;d<r->D;d++){float z=r->M[(long)c*r->D+d]*r->sM;s+=z*z;}r->m2[c]=s;}}
  else if(m==0x32305a48&&nnet==0){net_(ri());nB=nops;nnet=1;}
  else if(m==0x33305a48&&nnet==1){net_(ri());nnet=2;}
  else return 0;
  return (int)(rp-f);
}
static float hfv[MF],hz[MD],tc[32768];
static void signs(const short*p,int n){const Small*r=&hs;blocks(r->nb,r->bt,r->bp,r->bn);EVEN=r->even;hlfeat(p,n,0,1,0,hfv);memset(hz,0,sizeof hz);for(int i=0;i<r->F;i++){float q=(hfv[i]-r->mu[i])*r->vs[i];if(q==0)continue;const int8_t*v=r->V+(long)i*r->D;for(int d=0;d<r->D;d++)hz[d]+=q*v[d];}}
static float fit(int c){const Small*r=&hs;const int8_t*m=r->M+(long)c*r->D;float s=0;for(int d=0;d<r->D;d++)s+=hz[d]*m[d];return 2*r->sM*s-r->m2[c];}      // closeness to the average of this character
static int best[4][20];static float bsc[4][20];
static int topk(const float*v,int n,int k,int*o){int m=0;for(int c=0;c<n;c++)if(m<k||v[c]>v[o[m-1]]){int j=m<k?m++:m-1;while(j>0&&v[o[j-1]]<v[c]){o[j]=o[j-1];j--;}o[j]=c;}return m;}
static void answer(int a,const float*v){int m=topk(v,hs.K,20,best[a]);for(int j=0;j<m;j++)bsc[a][j]=v[best[a][j]];}
// readers: 0 rules, 1 path network, 2 picture network, 3 all of them. wr, wp: how much the rules and the picture network count
int hz_read(const short*p,int n,float wr,float wp){
  int C=hs.K;signs(p,n);float mx=-1e30f;for(int c=0;c<C;c++){tc[c]=fit(c);if(tc[c]>mx)mx=tc[c];}for(int c=0;c<C;c++)tc[c]-=mx;answer(0,tc);for(int c=0;c<C;c++)tc[c]*=nnet?wr:.05f;
  if(nnet){view(p,n,0,1,0,mapb,seqb);netB(0,seqb,tb);softlog(tb,C);answer(1,tb);float w=nnet>1?1-wp:1;for(int c=0;c<C;c++)tc[c]+=w*tb[c];}
  if(nnet>1){netA(nB,mapb,ta);softlog(ta,C);answer(2,ta);for(int c=0;c<C;c++)tc[c]+=wp*ta[c];}
  softlog(tc,C);answer(3,tc);return 1+nnet;
}
int*hz_best(int a){return best[a];}float*hz_score(int a){return bsc[a];}
// Which straight pieces decided it: take each one away and see how much of the lead over the rival goes.
typedef struct{int stroke,from,to;float lead;}Why;static Why why_[64];
static float lead(const short*p,int n,int a,int b){signs(p,n);return fit(a)-fit(b);}
static int split_(const short*p,int a,int b,float tol,int*o,int m){
  float dx=p[2*b]-p[2*a],dy=p[2*b+1]-p[2*a+1],l=hypotf(dx,dy)+1e-3f,bst=0;int at=-1;
  for(int i=a+1;i<b;i++){float u=((p[2*i]-p[2*a])*dx+(p[2*i+1]-p[2*a+1])*dy)/(l*l);u=u<0?0:u>1?1:u;float d=hypotf(p[2*i]-p[2*a]-u*dx,p[2*i+1]-p[2*a+1]-u*dy);if(d>bst){bst=d;at=i;}}
  if(bst>tol&&m<40){m=split_(p,a,at,tol,o,m);o[m++]=at;return split_(p,at,b,tol,o,m);}return m;
}
int hz_why(const short*pt,int n,int a,int b){
  int x0=32767,x1=-32768,y0=32767,y1=-32768;for(int i=0;i<n;i++)if(pt[2*i]!=-9999){int x=pt[2*i],y=pt[2*i+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  float size=fmaxf(x1-x0,y1-y0),full=lead(pt,n,a,b);int m=0,s=0,st0=0;static short q[2*MAXP+256];
  for(int i=0;i<n;i++)if(pt[2*i]==-9999){int c[64],k=1;c[0]=st0;if(i-1>st0)k=1+split_(pt,st0,i-1,.09f*size,c+1,0);c[k]=i-1;
      for(int j=0;j<k&&m<64;j++){int u=c[j],v=c[j+1],z=0;for(int t=0;t<n;t++){if(t>u&&t<v)continue;if(t==u&&(u==st0||v==u))continue;if(t==v&&v==i-1)continue;if(t==v&&u!=st0){q[2*z]=q[2*z+1]=-9999;z++;}q[2*z]=pt[2*t];q[2*z+1]=pt[2*t+1];z++;}
        int ink=0;for(int t=0;t<z;t++)ink+=q[2*t]!=-9999;why_[m++]=(Why){s,u-st0,v-st0,ink<2?0:full-lead(q,z,a,b)};}
      s++;st0=i+1;}
  return m;
}
// The steps before measuring. 0 as drawn, 1 centred and scaled by where the ink sits, 2 crowded parts evened out
static float fout[2*MAXP+4*MAXS];
static int put_(const Ink*k){int m=0;for(int s=0;s<k->ns;s++){for(int i=k->a[s];i<k->a[s+1];i++){fout[2*m]=k->x[i];fout[2*m+1]=k->y[i];m++;}fout[2*m]=fout[2*m+1]=-9999;m++;}return m;}
static Ink ink_;
int hz_step(const short*p,int n,int w){load(p,n,&ink_);if(!ink_.ns)return 0;tidy(&ink_);smooth(&ink_);if(w>0)frame(&ink_,.75f,.9f,0,0);if(w>1){evenout(&ink_,hs.even);frame(&ink_,.75f,.9f,0,0);}return put_(&ink_);}
static float raw_[D8*G*G],grid_[D8*8*8];
float*hz_dirs(const short*p,int n){hz_step(p,n,2);dirmap(&ink_,raw_,0);blurmap(raw_,D8,G,8,.55f*G/8,grid_);return grid_;}
// One invented drawing from a neat one, by the same code that made the lessons
int hz_mess(const short*p,int n,float aug,float mess,float parts,unsigned seed){
  Rng r={seed*2654435761ull+88172645463325252ull};for(int i=0;i<4;i++)U(&r);load(p,n,&ink_);if(!ink_.ns)return 0;tidy(&ink_);smooth(&ink_);PARTS=parts;
  if(aug>0){if(parts>0)scribble(&ink_,&r,aug);distort(&ink_,&r,aug);}if(U(&r)<mess)messy(&ink_,&r,aug);tidy(&ink_);return put_(&ink_);
}
#ifdef __wasm__
#define EX(n) __attribute__((export_name(n)))
EX("load")int l_(void){return hz_load(file);}
EX("read")int r_(int n,float a,float b){return hz_read(pts,n,a,b);}
EX("best_at")int*b_(int a){return best[a];}
EX("score_at")float*s_(int a){return bsc[a];}
EX("why")int w_(int n,int a,int b){return hz_why(pts,n,a,b);}
EX("why_at")Why*wa_(void){return why_;}
EX("step")int p_(int n,int w){return hz_step(pts,n,w);}
EX("dirs")float*d_(int n){return hz_dirs(pts,n);}
EX("mess")int m_(int n,float a,float b,float c,unsigned s){return hz_mess(pts,n,a,b,c,s);}
EX("out_at")float*o_(void){return fout;}
EX("file_at")uint8_t*f_(void){return file;}
EX("points_at")short*q_(void){return pts;}
#endif
