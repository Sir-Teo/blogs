// What the heuristic learning reader measures on a drawing. No network: every number is counted from the strokes.
#include "ink.c"
#define D8 8
#define N1 8
#define NMAP (D8*N1*N1)
// Chinese strokes run right or down. A line that runs left or up is nearly always the pen travelling, even when it stays on the paper
int TRAVEL=0;void settravel(int t){TRAVEL=t;}
static inline int travels(float an){float a=an/3.14159265f;return a<-.28f||a>.93f;}      // y grows downwards: up-right (beyond a rising stroke), up, left
static void blurmap(const float*m,int nd,int g,int n,float sig,float*o){          // n x n Gaussian windows
  static _Thread_local float w[64*32];for(int a=0;a<n;a++){float c=(a+.5f)*g/n-.5f;for(int i=0;i<g;i++){float d=(i-c)/sig;w[a*g+i]=expf(-.5f*d*d);}}
  for(int d=0;d<nd;d++){float t[8*32];memset(t,0,sizeof t);const float*z=m+d*g*g;for(int j=0;j<g;j++){float any=0;for(int i=0;i<g;i++)any+=z[j*g+i];if(any==0)continue;for(int a=0;a<n;a++){float q=w[a*g+j];for(int i=0;i<g;i++)t[a*g+i]+=q*z[j*g+i];}}
    for(int a=0;a<n;a++)for(int b=0;b<n;b++){float s=0;for(int i=0;i<g;i++)s+=w[b*g+i]*t[a*g+i];o[d*n*n+a*n+b]=s;}}
}
static void dirmap(const Ink*k,float*m,int air){                                  // 8 directed stroke directions on a 32 grid; air: pen-up moves
  memset(m,0,D8*G*G*4);
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];if(air){if(s+1>=k->ns)break;a=k->a[s+1]-1;b=a+2;}
    for(int i=a+1;i<b;i++){float x=k->x[i-1]*G-.5f,y=k->y[i-1]*G-.5f,dx=k->x[i]*G-.5f-x,dy=k->y[i]*G-.5f-y,l=hypotf(dx,dy);if(l<1e-4f)continue;
      int p=i-1,q=i;if(!air)while(p>a&&hypotf(k->x[q]-k->x[p],k->y[q]-k->y[p])<.05f){p--;if(q<b-1)q++;}
      float an=atan2f(k->y[q]-k->y[p],k->x[q]-k->x[p])/3.14159265f*4;if(an<0)an+=8;if(an>=8)an-=8;int c=(int)an;if(c>7)c=7;float f=an-c;int c2=(c+1)&7;
      if(TRAVEL&&!air){float g=an/8*6.2831853f;if(g>3.14159265f)g-=6.2831853f;g/=3.14159265f;if(g<-.28f||g>.93f)continue;}
      int n=(int)ceilf(l*2);for(int t=0;t<n;t++){float u=x+dx*(t+.5f)/n,v=y+dy*(t+.5f)/n;put(m,c,u,v,(1-f)*l/n);put(m,c2,u,v,f*l/n);}}}
  if(TRAVEL&&air==1)for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];for(int i=a+1;i<b;i++){float x=k->x[i-1]*G-.5f,y=k->y[i-1]*G-.5f,dx=k->x[i]*G-.5f-x,dy=k->y[i]*G-.5f-y,l=hypotf(dx,dy);if(l<1e-4f)continue;int p=i-1,q=i;while(p>a&&hypotf(k->x[q]-k->x[p],k->y[q]-k->y[p])<.05f){p--;if(q<b-1)q++;}
      float an=atan2f(k->y[q]-k->y[p],k->x[q]-k->x[p]),g=an/3.14159265f;if(!(g<-.28f||g>.93f))continue;an=g*4;if(an<0)an+=8;if(an>=8)an-=8;int c=(int)an;if(c>7)c=7;float f=an-c;int c2=(c+1)&7,n=(int)ceilf(l*2);for(int t=0;t<n;t++){float u=x+dx*(t+.5f)/n,v=y+dy*(t+.5f)/n;put(m,c,u,v,(1-f)*l/n);put(m,c2,u,v,f*l/n);}}}
}
// path in T even steps over pen-down ink: position and direction at each step
static void steps(const Ink*k,int T,float*o){
  float tot=0;for(int s=0;s<k->ns;s++)for(int i=k->a[s]+1;i<k->a[s+1];i++)tot+=hypotf(k->x[i]-k->x[i-1],k->y[i]-k->y[i-1]);
  int s=0,i=k->a[0];float done=0;
  for(int t=0;t<T;t++){float want=tot*(t+.5f)/T;float seg=0;
    for(;;){if(i+1>=k->a[s+1]){if(s+1<k->ns){s++;i=k->a[s];continue;}break;}seg=hypotf(k->x[i+1]-k->x[i],k->y[i+1]-k->y[i]);if(done+seg>=want)break;done+=seg;i++;}
    float f=0,dx=0,dy=0;if(i+1<k->a[s+1]&&seg>1e-9f){f=(want-done)/seg;dx=k->x[i+1]-k->x[i];dy=k->y[i+1]-k->y[i];}
    o[4*t]=k->x[i]+f*dx-.5f;o[4*t+1]=k->y[i]+f*dy-.5f;int p=i>k->a[s]?i-1:i,q=i+2<k->a[s+1]?i+2:k->a[s+1]-1;dx=k->x[q]-k->x[p];dy=k->y[q]-k->y[p];float l=hypotf(dx,dy)+1e-6f;o[4*t+2]=dx/l;o[4*t+3]=dy/l;}
}
// the pen's journey in even steps, pen-up moves included, because quick writers draw them
typedef struct{float x[1200],y[1200],a[1200],w[1200];int n;}Trip;
static void trip(const Ink*k,float h,float airw,Trip*t){
  int m=0;float left=h*.5f;
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];if(s+1<k->ns)b++;                // b++: the pen-up move to the next stroke
    for(int i=a+1;i<b;i++){int air=i==k->a[s+1];float dx=k->x[i]-k->x[i-1],dy=k->y[i]-k->y[i-1],l=hypotf(dx,dy);if(l<1e-5f)continue;
      int p=i-1,q=i;if(!air)while(p>a&&hypotf(k->x[q]-k->x[p],k->y[q]-k->y[p])<.05f){p--;if(q<k->a[s+1]-1)q++;}
      float an=atan2f(k->y[q]-k->y[p],k->x[q]-k->x[p]);while(left<=l&&m<1200){t->x[m]=k->x[i-1]+dx*left/l;t->y[m]=k->y[i-1]+dy*left/l;t->a[m]=an;t->w[m]=air||(TRAVEL&&travels(an))?airw:1;m++;left+=h;}left-=l;}
    if(a+1>=k->a[s+1]&&m<1200){t->x[m]=k->x[a];t->y[m]=k->y[a];t->a[m]=.8f;t->w[m]=.5f;m++;}}
  t->n=m;
}
static inline void cellw(float x,int n,float*w){float v=x*n-.5f;for(int i=0;i<n;i++){float d=v-i;w[i]=expf(-d*d*.9f);}}   // soft position in n cells
// "this direction here, that direction a little later": corners, hooks and joins
static void pairs2(const Trip*t,int gap,int n,float*o){
  memset(o,0,64*n*n*4);for(int i=0;i+gap<t->n;i++){int j=i+gap;float w=t->w[i]*t->w[j];float wx[8],wy[8];cellw((t->x[i]+t->x[j])/2,n,wx);cellw((t->y[i]+t->y[j])/2,n,wy);
    float a=t->a[i]/3.14159265f*4,b=t->a[j]/3.14159265f*4;a-=8*floorf(a/8);b-=8*floorf(b/8);int c=(int)a&7,d=(int)b&7;float f=a-floorf(a),g=b-floorf(b);int c2=(c+1)&7,d2=(d+1)&7;
    int id[4]={c*8+d,c*8+d2,c2*8+d,c2*8+d2};float iw[4]={(1-f)*(1-g)*w,(1-f)*g*w,f*(1-g)*w,f*g*w};
    for(int y=0;y<n;y++)for(int x=0;x<n;x++){float q=wy[y]*wx[x];if(q<.01f)continue;for(int e=0;e<4;e++)o[id[e]*n*n+y*n+x]+=q*iw[e];}}
}
static void rootnorm(float*o,int n){float s=1e-9f;for(int i=0;i<n;i++){float v=o[i]>1e-7f?o[i]:0;s+=v;o[i]=sqrtf(v);}s=1/sqrtf(s);for(int i=0;i<n;i++)o[i]*=s;}
// even out the page: stretch crowded columns and rows, squeeze empty ones
float EVEN=0;void seteven(float e){EVEN=e;}
static void evenout(Ink*k,float e){
  enum{N=64};for(int ax=0;ax<2;ax++){float*v=ax?k->y:k->x,h[N+1]={0},c[N+1];
    for(int s=0;s<k->ns;s++)for(int i=k->a[s]+1;i<k->a[s+1];i++){float l=hypotf(k->x[i]-k->x[i-1],k->y[i]-k->y[i-1]),along=fabsf(v[i]-v[i-1]);float q=l-along*.7f;   // ink crossing this column counts more than ink running along it
      int m=1+(int)(along*N*2);for(int t=0;t<m;t++){float p=(v[i-1]+(v[i]-v[i-1])*(t+.5f)/m)*N;int j=(int)p;if(j<0)j=0;if(j>=N)j=N-1;h[j]+=q/m;}}
    float b[N],tot=0;for(int j=0;j<N;j++){float z=0,w=0;for(int d=-7;d<=7;d++){int g=j+d;if(g<0||g>=N)continue;float f=expf(-d*d/18.f);z+=f*h[g];w+=f;}b[j]=z/w;tot+=b[j];}
    float base=tot/N*.8f;c[0]=0;for(int j=0;j<N;j++)c[j+1]=c[j]+b[j]+base;for(int j=0;j<=N;j++)c[j]/=c[N];
    for(int i=0;i<k->n;i++){float p=v[i]*N;if(p<0||p>=N)continue;int j=(int)p;float g=c[j]+(c[j+1]-c[j])*(p-j);v[i]=(1-e)*v[i]+e*g;}}
}
float STEP=.05f,AIRW=.6f;void setp(float a,float b){STEP=a;AIRW=b;}
static inline void soft8(float an,int nd,int*c,int*c2,float*f){float a=an/6.2831853f*nd;a-=nd*floorf(a/nd);*c=(int)a;*f=a-*c;*c%=nd;*c2=(*c+1)%nd;}
// three directions in a row: the shape of a hook or a join
static void triples(const Trip*t,int gap,int n,float*o){
  memset(o,0,216*n*n*4);for(int i=0;i+2*gap<t->n;i++){int j=i+gap,l=i+2*gap;float w=t->w[i]*t->w[j]*t->w[l],wx[8],wy[8];cellw(t->x[j],n,wx);cellw(t->y[j],n,wy);
    int c[3],d[3];float f[3];soft8(t->a[i],6,c,d,f);soft8(t->a[j],6,c+1,d+1,f+1);soft8(t->a[l],6,c+2,d+2,f+2);
    for(int e=0;e<8;e++){int id=((e&1?d[0]:c[0])*6+(e&2?d[1]:c[1]))*6+(e&4?d[2]:c[2]);float g=w*(e&1?f[0]:1-f[0])*(e&2?f[1]:1-f[1])*(e&4?f[2]:1-f[2]);if(g<1e-3f)continue;
      for(int y=0;y<n;y++)for(int x=0;x<n;x++)o[id*n*n+y*n+x]+=wy[y]*wx[x]*g;}}
}
// "that stroke, then this far away in that direction": where the pen has got to a while later
static void moves(const Trip*t,int gap,int n,float*o){                              // direction now (8) x displacement direction (8) x near/far (2)
  memset(o,0,128*n*n*4);for(int i=0;i+gap<t->n;i++){int j=i+gap;float dx=t->x[j]-t->x[i],dy=t->y[j]-t->y[i],l=hypotf(dx,dy)/(gap*STEP),w=t->w[i]*t->w[j],wx[8],wy[8];cellw((t->x[i]+t->x[j])/2,n,wx);cellw((t->y[i]+t->y[j])/2,n,wy);
    int c,d,c2,d2;float f,g;soft8(t->a[j],8,&c,&c2,&f);soft8(atan2f(dy,dx),8,&d,&d2,&g);float far=l*1.6f-.3f;far=far<0?0:far>1?1:far;
    for(int e=0;e<8;e++){int id=((e&1?c2:c)*8+(e&2?d2:d))*2+(e&4?1:0);float q=w*(e&1?f:1-f)*(e&2?g:1-g)*(e&4?far:1-far);if(q<1e-3f)continue;for(int y=0;y<n;y++)for(int x=0;x<n;x++)o[id*n*n+y*n+x]+=wy[y]*wx[x]*q;}}
}
// strokes that sit beside each other, whatever the writing order: 4 plain directions seen at two places at once
static void beside(const Ink*k,int dist,int n,float*o){
  static _Thread_local float m[CA*G*G],b[4*G*G],p_unused;static const int ox[4]={1,0,1,-1},oy[4]={0,1,1,1};
  memset(b,0,sizeof b);for(int s=0;s<k->ns;s++)for(int i=k->a[s]+1;i<k->a[s+1];i++){float x=k->x[i-1]*G-.5f,y=k->y[i-1]*G-.5f,dx=k->x[i]*G-.5f-x,dy=k->y[i]*G-.5f-y,l=hypotf(dx,dy);if(l<1e-4f)continue;int a=k->a[s],e=k->a[s+1],u=i-1,q=i;while(u>a&&hypotf(k->x[q]-k->x[u],k->y[q]-k->y[u])<.05f){u--;if(q<e-1)q++;}
    int c,c2;float f;soft8(2*atan2f(k->y[q]-k->y[u],k->x[q]-k->x[u]),4,&c,&c2,&f);int nn=(int)ceilf(l*2);for(int t=0;t<nn;t++){float X=x+dx*(t+.5f)/nn,Y=y+dy*(t+.5f)/nn;put(b,c,X,Y,(1-f)*l/nn);put(b,c2,X,Y,f*l/nn);}}
  (void)m;for(int c=0;c<4;c++){float t[G*G];float*z=b+c*G*G;memcpy(t,z,sizeof t);for(int y=1;y<G-1;y++)for(int x=1;x<G-1;x++){int q=y*G+x;z[q]=.25f*t[q]+.125f*(t[q-1]+t[q+1]+t[q-G]+t[q+G])+.0625f*(t[q-G-1]+t[q-G+1]+t[q+G-1]+t[q+G+1]);}}
  float w[8*32];for(int a=0;a<n;a++){float c=(a+.5f)*G/n-.5f,sig=.62f*G/n*.8f;for(int i=0;i<G;i++){float d=(i-c)/sig;w[a*G+i]=expf(-.5f*d*d);}}memset(o,0,64*n*n*4);
  static _Thread_local float bb[4*(G+0)*G];char on[G*G];for(int q=0;q<G*G;q++){float a=0;for(int c=0;c<4;c++)a+=bb[q*4+c]=b[c*G*G+q];on[q]=a>1e-4f;}
  for(int h=0;h<4;h++){int dx=ox[h]*dist,dy=oy[h]*dist;for(int y=0;y+dy<G;y++){float row[8][16];memset(row,0,sizeof row);int any=0;
      for(int x=dx<0?-dx:0;x<G&&x+dx<G;x++){int q=y*G+x,q2=(y+dy)*G+x+dx;if(!on[q]||!on[q2])continue;any=1;const float*u=bb+q*4,*v=bb+q2*4;float g[16];for(int a=0;a<4;a++)for(int c=0;c<4;c++)g[a*4+c]=sqrtf(u[a]*v[c]+1e-9f)-3.1e-5f;
        int mx=(2*x+dx)/2;for(int e=0;e<n;e++){float z=w[e*G+mx];for(int i=0;i<16;i++)row[e][i]+=z*g[i];}}
      if(any){int my=(2*y+dy)/2;for(int f=0;f<n;f++){float z=w[f*G+my];for(int e=0;e<n;e++)for(int i=0;i<16;i++)o[(h*16+i)*n*n+f*n+e]+=z*row[e][i];}}}}
}
// when it was written: which tenth of the writing, where on the page, which way the pen moved
static void when(const Trip*t,int nt,int n,float*o){
  memset(o,0,8*nt*n*n*4);for(int i=0;i<t->n;i++){float wx[8],wy[8],wt[16];cellw(t->x[i],n,wx);cellw(t->y[i],n,wy);cellw((i+.5f)/t->n,nt,wt);int c,d;float f;soft8(t->a[i],8,&c,&d,&f);
    for(int h=0;h<nt;h++){float q=wt[h]*t->w[i];if(q<.01f)continue;for(int y=0;y<n;y++)for(int x=0;x<n;x++){float g=q*wy[y]*wx[x];o[((h*8+c)*n+y)*n+x]+=g*(1-f);o[((h*8+d)*n+y)*n+x]+=g*f;}}}
}
static void whenpair(const Trip*t,int gap,int nt,float*o){                          // corners by when they were written
  memset(o,0,64*nt*4);for(int i=0;i+gap<t->n;i++){int j=i+gap,c,d,c2,d2;float f,g,wt[24],w=t->w[i]*t->w[j];cellw((i+j+1)*.5f/t->n,nt,wt);soft8(t->a[i],8,&c,&c2,&f);soft8(t->a[j],8,&d,&d2,&g);
    float q[4]={(1-f)*(1-g)*w,(1-f)*g*w,f*(1-g)*w,f*g*w};int id[4]={c*8+d,c*8+d2,c2*8+d,c2*8+d2};for(int e=0;e<4;e++)for(int h=0;h<nt;h++)o[id[e]*nt+h]+=q[e]*wt[h];}
}
// cut the pen's journey into straight pieces, so that a dot counts as much as a long line
typedef struct{float x,y,a,l,w;}Piece;
static void cut(const Ink*k,int a,int b,float tol,Piece*o,int*m){
  if(b<=a||*m>=400)return;float dx=k->x[b]-k->x[a],dy=k->y[b]-k->y[a],l=hypotf(dx,dy)+1e-6f,best=0;int at=-1;
  for(int i=a+1;i<b;i++){float u=((k->x[i]-k->x[a])*dx+(k->y[i]-k->y[a])*dy)/(l*l);u=u<0?0:u>1?1:u;float d=hypotf(k->x[i]-k->x[a]-u*dx,k->y[i]-k->y[a]-u*dy);if(d>best){best=d;at=i;}}
  if(best>tol&&at>0){cut(k,a,at,tol,o,m);cut(k,at,b,tol,o,m);return;}
  if(l<.02f)return;o[(*m)++]=(Piece){(k->x[a]+k->x[b])/2,(k->y[a]+k->y[b])/2,atan2f(dy,dx),l,1};
}
static int pieces(const Ink*k,float tol,float airw,Piece*o){int m=0;for(int s=0;s<k->ns;s++){int z0=m;cut(k,k->a[s],k->a[s+1]-1,tol,o,&m);if(TRAVEL)for(int i=z0;i<m;i++)if(travels(o[i].a))o[i].w=airw;if(s+1<k->ns){int z=m;cut(k,k->a[s+1]-1,k->a[s+1],9,o,&m);if(m>z)o[z].w=airw;}}return m;}
static inline float longish(float l){float f=(l-.08f)/.22f;return f<0?0:f>1?1:f;}
static void piecemap(const Piece*p,int m,int n,float*o){                            // piece position x 12 directions x short/long x pen down/up
  memset(o,0,48*n*n*4);for(int i=0;i<m;i++){float wx[10],wy[10],f,g=longish(p[i].l);int c,d,z=p[i].w<1;cellw(p[i].x,n,wx);cellw(p[i].y,n,wy);soft8(p[i].a,12,&c,&d,&f);
    for(int e=0;e<4;e++){int id=((e&1?d:c)*2+(e>>1))*2+z;float q=(e&1?f:1-f)*(e>>1?g:1-g);if(q<.01f)continue;for(int y=0;y<n;y++)for(int x=0;x<n;x++)o[(id*n+y)*n+x]+=q*wy[y]*wx[x];}}
}
static void piecepair(const Piece*p,int m,int skip,int n,float*o){                  // piece, then the next one: directions and short/long of both
  memset(o,0,256*n*n*4);for(int i=0;i+skip<m;i++){const Piece*u=p+i,*v=p+i+skip;float wx[10],wy[10],f,g,s=longish(u->l),t=longish(v->l),w=u->w*v->w;int c,c2,d,d2;cellw((u->x+v->x)/2,n,wx);cellw((u->y+v->y)/2,n,wy);soft8(u->a,8,&c,&c2,&f);soft8(v->a,8,&d,&d2,&g);
    for(int e=0;e<16;e++){int id=(((e&1?c2:c)*8+(e&2?d2:d))*2+(e>>2&1))*2+(e>>3);float q=w*(e&1?f:1-f)*(e&2?g:1-g)*(e&4?s:1-s)*(e&8?t:1-t);if(q<.01f)continue;for(int y=0;y<n;y++)for(int x=0;x<n;x++)o[(id*n+y)*n+x]+=q*wy[y]*wx[x];}}
}
// every piece with every other one: "a flat line, and a slanted one below it, close by", whatever the order
static void constellation(const Piece*p,int m,int n,float*o){                       // 6 plain directions x 6 x 8 displacement directions x near/middle/far
  memset(o,0,864*n*n*4);for(int i=0;i<m;i++)for(int j=0;j<m;j++){if(i==j||p[i].w<1||p[j].w<1)continue;const Piece*u=p+i,*v=p+j;float dx=v->x-u->x,dy=v->y-u->y,r=hypotf(dx,dy);if(r>.75f)continue;if(dy<0||(dy==0&&dx<0))continue;
    float wx[10],wy[10],f,g,h,b=r<.1f?0:r<.28f?(r-.1f)/.18f:r<.55f?1+(r-.28f)/.27f:2;int c,c2,d,d2,e_,e2,b0=b>=2?1:(int)b;float bf=b-b0;cellw((u->x+v->x)/2,n,wx);cellw((u->y+v->y)/2,n,wy);soft8(2*u->a,6,&c,&c2,&f);soft8(2*v->a,6,&d,&d2,&g);
    float t=atan2f(dy,dx)/3.14159265f*7;if(t<0)t=0;if(t>6.999f)t=6.999f;e_=(int)t;e2=e_+1;h=t-e_;
    float w=expf(-r*r*2.5f);
    for(int e=0;e<16;e++){int id=(((e&1?c2:c)*6+(e&2?d2:d))*8+(e&4?e2:e_))*3+b0+(e>>3);float q=w*(e&1?f:1-f)*(e&2?g:1-g)*(e&4?h:1-h)*(e&8?bf:1-bf);if(q<.02f)continue;for(int y=0;y<n;y++)for(int x=0;x<n;x++)o[(id*n+y)*n+x]+=q*wy[y]*wx[x];}}
}
int NB=0,BT[32],BP[32],BN[32];int blocks(int n,const int*t,const int*p,const int*g){NB=n;for(int i=0;i<n;i++){BT[i]=t[i];BP[i]=p[i];BN[i]=g[i];}return 0;}
int hlfeat(const short*p,int n,float aug,unsigned seed,float look,float*o){
  static _Thread_local Ink k;static _Thread_local float m[D8*G*G];static _Thread_local Trip t;Rng r={seed*2654435761ull+88172645463325252ull};for(int i=0;i<4;i++)U(&r);
  load(p,n,&k);if(!k.ns)return 0;tidy(&k);smooth(&k);if(aug>0&&PARTS>0)scribble(&k,&r,aug);if(aug>0)distort(&k,&r,aug);if(aug<0||(aug>0&&MESS>0&&U(&r)<MESS))messy(&k,&r,fabsf(aug));
  if(look){float c=cosf(look),s=sinf(look);for(int i=0;i<k.n;i++){float u=k.x[i]-.5f,v=k.y[i]-.5f;k.x[i]=c*u-s*v+.5f;k.y[i]=s*u+c*v+.5f;}}
  frame(&k,.75f,.9f,0,0);if(EVEN>0){evenout(&k,EVEN);frame(&k,.75f,.9f,0,0);}int z=0;if(aug>0)reorder(&k,&r,aug);trip(&k,STEP,AIRW,&t);static _Thread_local Piece pc[420];int np=pieces(&k,.03f,.6f,pc);
  for(int b=0;b<NB;b++){int c=BN[b],q=BP[b],d=0;
    if(BT[b]==0){dirmap(&k,m,0);blurmap(m,D8,G,c,.55f*G/c,o+z);d=8*c*c;}
    if(BT[b]==1){dirmap(&k,m,1);blurmap(m,D8,G,c,.55f*G/c,o+z);d=8*c*c;}
    if(BT[b]==2){pairs2(&t,q,c,o+z);d=64*c*c;}
    if(BT[b]==3){triples(&t,q,c,o+z);d=216*c*c;}
    if(BT[b]==4){beside(&k,q,c,o+z);d=64*c*c;}
    if(BT[b]==5){moves(&t,q,c,o+z);d=128*c*c;}
    if(BT[b]==6){when(&t,q,c,o+z);d=8*q*c*c;}
    if(BT[b]==7){whenpair(&t,q,c,o+z);d=64*c;}
    if(BT[b]==8){piecemap(pc,np,c,o+z);d=48*c*c;}
    if(BT[b]==9){piecepair(pc,np,q,c,o+z);d=256*c*c;}
    if(BT[b]==10){constellation(pc,np,c,o+z);d=864*c*c;}
    rootnorm(o+z,d);z+=d;}
  return z;
}
#ifndef __wasm__
typedef struct{const short*P;const long*off;const long*idx;int lo,hi;float aug;unsigned seed;float look;float*A;int d;}HJ;
static void*hrun(void*v){HJ*j=v;for(int i=j->lo;i<j->hi;i++){long q=j->idx[i];hlfeat(j->P+2*j->off[q],(int)(j->off[q+1]-j->off[q]),j->aug,j->seed+i*7919u,j->look,j->A+(long)i*j->d);}return 0;}
void hbatch(const short*P,const long*off,const long*idx,int n,float aug,unsigned seed,float look,int th,float*A,int d){
  pthread_t t[16];HJ j[16];for(int i=0;i<th;i++){j[i]=(HJ){P,off,idx,(int)((long)n*i/th),(int)((long)n*(i+1)/th),aug,seed,look,A,d};pthread_create(t+i,0,hrun,j+i);}for(int i=0;i<th;i++)pthread_join(t[i],0);}
typedef struct{const short*P[2];const long*off[2];const unsigned char*syn;const long*idx;const unsigned*seed;const float*aug;int lo,hi;float*A;int d;}HS;
static void*hruns(void*v){HS*j=v;for(int i=j->lo;i<j->hi;i++){int s=j->syn[i];long q=j->idx[i];hlfeat(j->P[s]+2*j->off[s][q],(int)(j->off[s][q+1]-j->off[s][q]),j->aug[i],j->seed[i],0,j->A+(long)i*j->d);}return 0;}
void hbatchs(const short*P0,const long*o0,const short*P1,const long*o1,const unsigned char*syn,const long*idx,const unsigned*seed,const float*aug,int n,int th,float*A,int d){
  pthread_t t[16];HS j[16];for(int i=0;i<th;i++){j[i]=(HS){{P0,P1},{o0,o1},syn,idx,seed,aug,(int)((long)n*i/th),(int)((long)n*(i+1)/th),A,d};pthread_create(t+i,0,hruns,j+i);}for(int i=0;i<th;i++)pthread_join(t[i],0);}
#endif
