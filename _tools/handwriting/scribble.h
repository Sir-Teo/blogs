// Invented handwriting: one neat stroke diagram in, a plausible messy drawing out. Training only.
static void group(Ink*k,int s0,int s1,Rng*r,float A,int depth){     // parts of a character move and resize on their own
  if(s1-s0<1)return;int a=k->a[s0],b=k->a[s1];float x0=1e9f,x1=-1e9f,y0=1e9f,y1=-1e9f;for(int i=a;i<b;i++){x0=fminf(x0,k->x[i]);x1=fmaxf(x1,k->x[i]);y0=fminf(y0,k->y[i]);y1=fmaxf(y1,k->y[i]);}
  if(depth){float cx=(x0+x1)/2,cy=(y0+y1)/2,dx=Nrm(r)*.035f*A,dy=Nrm(r)*.035f*A,zx=expf(Nrm(r)*.13f*A),zy=expf(Nrm(r)*.13f*A),w=Nrm(r)*.05f*A;for(int i=a;i<b;i++){float u=(k->x[i]-cx)*zx,v=(k->y[i]-cy)*zy;k->x[i]=cx+dx+u-w*v;k->y[i]=cy+dy+v+w*u;}}
  if(depth>2||s1-s0<2)return;int best=-1;float bo=1e9f;      // split where the two halves overlap least, now and then anywhere
  if(U(r)<.25f)best=s0+1+(int)(U(r)*(s1-s0-1));else for(int s=s0+1;s<s1;s++){float q[2][4];for(int h=0;h<2;h++){int c=h?k->a[s]:a,d=h?b:k->a[s];q[h][0]=q[h][1]=1e9f;q[h][2]=q[h][3]=-1e9f;for(int i=c;i<d;i++){q[h][0]=fminf(q[h][0],k->x[i]);q[h][1]=fminf(q[h][1],k->y[i]);q[h][2]=fmaxf(q[h][2],k->x[i]);q[h][3]=fmaxf(q[h][3],k->y[i]);}}
      float ox=fminf(q[0][2],q[1][2])-fmaxf(q[0][0],q[1][0]),oy=fminf(q[0][3],q[1][3])-fmaxf(q[0][1],q[1][1]),o=fminf(ox,oy);if(o<bo){bo=o;best=s;}}
  if(best<=s0||best>=s1)return;group(k,s0,best,r,A,depth+1);group(k,best,s1,r,A,depth+1);
}
static void hooks(Ink*k,Rng*r){                               // drop small hooks, cut or overshoot stroke ends
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];if(b-a<3)continue;float len=0;for(int i=a+1;i<b;i++)len+=hypotf(k->x[i]-k->x[i-1],k->y[i]-k->y[i-1]);
    float tail=0;int cutat=-1;for(int i=b-2;i>a;i--){tail+=hypotf(k->x[i+1]-k->x[i],k->y[i+1]-k->y[i]);if(tail>.13f||tail>.35f*len)break;float ux=k->x[i]-k->x[i-1],uy=k->y[i]-k->y[i-1],vx=k->x[b-1]-k->x[i],vy=k->y[b-1]-k->y[i];float c=(ux*vx+uy*vy)/(hypotf(ux,uy)*hypotf(vx,vy)+1e-6f);if(c<.35f)cutat=i;}
    if(cutat>0&&U(r)<.55f){float px=k->x[cutat],py=k->y[cutat];for(int i=cutat;i<b;i++){k->x[i]=px;k->y[i]=py;}}
    for(int e=0;e<2;e++){float f=Nrm(r)*.05f;int p=e?b-1:a,q=e?b-2:a+1,z=e?-1:1;(void)z;while(q>a&&q<b-1&&hypotf(k->x[p]-k->x[q],k->y[p]-k->y[q])<1e-5f)q+=e?-1:1;float dx=k->x[p]-k->x[q],dy=k->y[p]-k->y[q],l=hypotf(dx,dy)+1e-6f;float m=f*len;if(m<-.8f*l)m=-.8f*l;k->x[p]+=dx/l*m;k->y[p]+=dy/l*m;}
    if(U(r)<.3f){float f=U(r)*.8f,x0=k->x[a],y0=k->y[a],x1=k->x[b-1],y1=k->y[b-1],L0=hypotf(x1-x0,y1-y0);if(L0>.9f*len)for(int i=a;i<b;i++){float t=(float)(i-a)/(b-1-a);k->x[i]=(1-f)*k->x[i]+f*(x0+t*(x1-x0));k->y[i]=(1-f)*k->y[i]+f*(y0+t*(y1-y0));}}}
}
static void breaks(Ink*k,Rng*r){                              // people who never learned to write: a corner drawn as two strokes
  static _Thread_local Ink t;if(U(r)>.15f)return;float pc=.2f+.8f*U(r);int m=0;t.ns=0;t.a[0]=0;
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];for(int i=a;i<b&&m<MAXP-2;i++){t.x[m]=k->x[i];t.y[m++]=k->y[i];
      if(i>a+1&&i<b-2&&t.ns<MAXS-2){float ux=k->x[i]-k->x[i-2],uy=k->y[i]-k->y[i-2],vx=k->x[i+2]-k->x[i],vy=k->y[i+2]-k->y[i],c=(ux*vx+uy*vy)/(hypotf(ux,uy)*hypotf(vx,vy)+1e-6f);if(c<.45f&&m-t.a[t.ns]>3&&U(r)<pc){t.a[++t.ns]=m;t.x[m]=k->x[i];t.y[m++]=k->y[i];}}}
    if(t.ns<MAXS)t.a[++t.ns]=m;}
  k->ns=t.ns;k->n=m;memcpy(k->a,t.a,sizeof t.a);memcpy(k->x,t.x,m*4);memcpy(k->y,t.y,m*4);
}
float REORD=1;void setreorder(float p){REORD=p;}
float PARTS=0;void setparts(float p){PARTS=p;}
static void bend(Ink*k,Rng*r,float A){                       // each end of a stroke lands somewhere else, and the middle bows
  for(int s=0;s<k->ns;s++){int a=k->a[s],b=k->a[s+1];if(b-a<2)continue;float e[6],len=0,d=0;for(int i=0;i<4;i++)e[i]=Nrm(r)*.02f*A;e[4]=Nrm(r)*.016f*A;e[5]=Nrm(r)*.016f*A;for(int i=a+1;i<b;i++)len+=hypotf(k->x[i]-k->x[i-1],k->y[i]-k->y[i-1]);if(len<1e-4f)continue;
    float px=k->x[a],py=k->y[a];for(int i=a;i<b;i++){d+=hypotf(k->x[i]-px,k->y[i]-py);px=k->x[i];py=k->y[i];float t=d/len,q=4*t*(1-t);k->x[i]+=(1-t)*e[0]+t*e[2]+q*e[4];k->y[i]+=(1-t)*e[1]+t*e[3]+q*e[5];}}
}
static void scribble(Ink*k,Rng*r,float A){hooks(k,r);bend(k,r,A);breaks(k,r);if(U(r)<.85f)group(k,0,k->ns,r,A*PARTS*(.3f+1.2f*U(r)),0);}
