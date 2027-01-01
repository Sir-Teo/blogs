// Small neural-network runner. Compiled to WebAssembly for the page, and natively to check it gives the same answers.
#include "ink.c"
#include <stdint.h>
typedef float v4 __attribute__((vector_size(16),aligned(4)));
static inline v4 ld(const float*p){v4 v;memcpy(&v,p,16);return v;}
static inline void st(float*p,v4 v){memcpy(p,&v,16);}
#define SPLAT(a) ((v4){a,a,a,a})
#define PW 8                                                 // weights are packed for 8 output channels at a time
// out[r][c] = bias[c] + sum_d in[r][d]*w[d][c];  in rows are `is` apart, out rows `os` apart
static void gemm(const float*in,int rows,int is,int depth,const float*w,const float*bias,int cols,float*out,int os,int relu){
  float tmp[4*PW];
  for(int r=0;r<rows;r+=4){int nr=rows-r<4?rows-r:4;const float*a[4];for(int i=0;i<4;i++)a[i]=in+(r+(i<nr?i:0))*(long)is;
    for(int c=0;c<cols;c+=PW){const float*p=w+(long)c*depth;v4 s00={0},s01={0},s10={0},s11={0},s20={0},s21={0},s30={0},s31={0};
      for(int d=0;d<depth;d++,p+=PW){v4 u=ld(p),v=ld(p+4),x;x=SPLAT(a[0][d]);s00+=x*u;s01+=x*v;x=SPLAT(a[1][d]);s10+=x*u;s11+=x*v;x=SPLAT(a[2][d]);s20+=x*u;s21+=x*v;x=SPLAT(a[3][d]);s30+=x*u;s31+=x*v;}
      st(tmp,s00);st(tmp+4,s01);st(tmp+8,s10);st(tmp+12,s11);st(tmp+16,s20);st(tmp+20,s21);st(tmp+24,s30);st(tmp+28,s31);
      for(int i=0;i<nr;i++)for(int k=0;k<PW&&c+k<cols;k++){float v=tmp[i*PW+k]+bias[c+k];out[(r+i)*(long)os+c+k]=relu&&v<0?0:v;}}}
}
typedef struct{int kind,cin,cout,k;const float*w,*b;}Op;     // kind 0 conv, 1 dense
#ifndef PATCH
#define PATCH (1024*4096)
#endif
static float patch[PATCH];
// maps are stored point by point, channels together. H=1 for the path view
static void conv(const Op*o,const float*x,int H,int W,float*y){
  int k=o->k,ky=H>1?k:1,c=o->cin,dep=ky*k*c,pad=k/2,cap=PATCH/dep/4*4,n=0,done=0;
  for(int i=0;i<H*W;i++){int r=i/W,q=i%W;float*p=patch+(long)n*dep;
    for(int a=0;a<ky;a++)for(int b=0;b<k;b++,p+=c){int u=r+a-(ky/2),v=q+b-pad;if(u<0||v<0||u>=H||v>=W)memset(p,0,c*4);else memcpy(p,x+(long)(u*W+v)*c,c*4);}
    if(++n==cap||i==H*W-1){gemm(patch,n,dep,dep,o->w,o->b,o->cout,y+(long)done*o->cout,o->cout,1);done+=n;n=0;}}
}
static int pool(float*x,int H,int W,int c){int ph=H>1?2:1,h=H/ph,w=W/2;for(int i=0;i<h;i++)for(int j=0;j<w;j++)for(int k=0;k<c;k++){float m=-1e30f;for(int a=0;a<ph;a++)for(int b=0;b<2;b++){float v=x[(long)((i*ph+a)*W+j*2+b)*c+k];if(v>m)m=v;}x[(long)(i*w+j)*c+k]=m;}return w;}
static void add(float*a,const float*b,long n){for(long i=0;i<n;i++)a[i]+=b[i];}
// model file: int32 n; then per layer int32 kind,cin,cout,k (depth = cin*k*k or cin*k or cin); then per layer scale[cout], bias[cout], int8 w[cout][depth]
#define MAXO 40
static Op ops[MAXO];static int nops;
#ifndef ARENA
#define ARENA (24*1024*1024)
#define FILEMAX (20*1024*1024)
#endif
static float arena[ARENA];static long used;
static float*take(long n){float*p=arena+used;used+=(n+3)/4*4;return p;}
int setup(const uint8_t*f){
  int32_t n;memcpy(&n,f,4);f+=4;const uint8_t*h=f;f+=n*20;used=0;nops=n;
  for(int i=0;i<n;i++){int32_t m[5];memcpy(m,h+i*20,20);int cout=m[2],dep=m[4],cc=(cout+PW-1)/PW*PW;float*b=take(cc),*w=take((long)cc*dep);const float*sc=(const float*)f;f+=cout*4;memcpy(b,f,cout*4);f+=cout*4;const int8_t*q=(const int8_t*)f;f+=((long)cout*dep+3)/4*4;
    for(int c=0;c<cc;c++)for(int d=0;d<dep;d++){float s=0;if(c<cout){memcpy(&s,sc+c,4);s*=q[(long)c*dep+d];}w[(long)(c/PW*PW)*dep+(long)d*PW+c%PW]=s;}
    ops[i]=(Op){m[0],m[1],cout,m[3],w,b};}
  return used;
}
static float x1[32*32*1024],x2[32*32*1024],x3[32*32*1024],feat[16384],hid[1024];
#define SW {float*t_=x;x=y;y=t_;}
static float mapb[MAPN],seqb[SEQN];
// picture network: layers 0..; path network follows. out gets both sets of scores
static int netA(int o,const float*m,float*out){
  float*x=x1,*y=x2,*z=x3;for(int i=0;i<G*G;i++)for(int c=0;c<CA;c++)x[i*CA+c]=m[c*G*G+i];int H=G;
  conv(ops+o++,x,H,H,y);SW conv(ops+o++,x,H,H,y);SW int c=ops[o-1].cout;pool(x,H,H,c);H/=2;
  conv(ops+o++,x,H,H,y);SW c=ops[o-1].cout;conv(ops+o++,x,H,H,y);add(x,y,(long)H*H*c);pool(x,H,H,c);H/=2;
  for(int s=0;s<2;s++){conv(ops+o++,x,H,H,y);SW c=ops[o-1].cout;conv(ops+o++,x,H,H,y);conv(ops+o++,y,H,H,z);add(x,z,(long)H*H*c);if(!s){pool(x,H,H,c);H/=2;}}
  for(int k=0;k<c;k++)for(int i=0;i<H*H;i++)feat[k*H*H+i]=x[i*c+k];
  gemm(feat,1,0,ops[o].cin,ops[o].w,ops[o].b,ops[o].cout,hid,0,1);o++;gemm(hid,1,0,ops[o].cin,ops[o].w,ops[o].b,ops[o].cout,out,0,0);return o+1;
}
static int netB(int o,const float*s,float*out){
  float*x=x1,*y=x2,*z=x3;int W=L;for(int i=0;i<L;i++)for(int c=0;c<CB;c++)x[i*CB+c]=s[c*L+i];int c=0;
  for(int t=0;t<3;t++){conv(ops+o++,x,1,W,y);SW c=ops[o-1].cout;conv(ops+o++,x,1,W,y);add(x,y,(long)W*c);W=pool(x,1,W,c);}
  conv(ops+o++,x,1,W,y);SW c=ops[o-1].cout;conv(ops+o++,x,1,W,y);conv(ops+o++,y,1,W,z);add(x,z,(long)W*c);
  float m[L];int n=0;for(int i=0;i<W;i++){m[i]=0;for(int j=0;j<8;j++)if(s[4*L+i*8+j]>m[i])m[i]=s[4*L+i*8+j];n+=m[i]>0;}int nn=n<1?1:n;
  for(int k=0;k<c;k++){float a=0,mx=-1e30f,q[4]={0},qn[4]={0};for(int i=0;i<W;i++){float v=x[i*c+k];if(v*m[i]>mx)mx=v*m[i];if(!m[i])continue;a+=v;int t=(int)((float)i/nn*4);if(t>3)t=3;q[t]+=v;qn[t]++;}
    feat[k]=a/(n+1e-6f);feat[c+k]=mx;for(int t=0;t<4;t++)feat[(2+t)*c+k]=q[t]/(qn[t]+1e-6f);}
  gemm(feat,1,0,ops[o].cin,ops[o].w,ops[o].b,ops[o].cout,hid,0,1);o++;gemm(hid,1,0,ops[o].cin,ops[o].w,ops[o].b,ops[o].cout,out,0,0);return o+1;
}
int classes(void){return ops[nops-1].cout;}
static void softlog(float*v,int n){float m=-1e30f,s=0;for(int i=0;i<n;i++)if(v[i]>m)m=v[i];for(int i=0;i<n;i++)s+=expf(v[i]-m);s=logf(s)+m;for(int i=0;i<n;i++)v[i]-=s;}
// pts: rows x,y; -9999 row ends a stroke. looks: 1 or 3. out: average log score of both networks
static float ta[32768],tb[32768];
void read_ink(const short*pts,int n,int looks,float wa,float*out){
  int C=classes();memset(out,0,C*4);static const float T[3]={0,.07f,-.07f};
  for(int l=0;l<looks;l++){view(pts,n,0,1,T[l],mapb,seqb);int o=netA(0,mapb,ta);netB(o,seqb,tb);softlog(ta,C);softlog(tb,C);for(int i=0;i<C;i++)out[i]+=(wa*ta[i]+(1-wa)*tb[i])/looks;}
}
#ifdef __wasm__
static uint8_t file[FILEMAX] __attribute__((aligned(16)));static short pts[2*MAXP+256];
#endif
