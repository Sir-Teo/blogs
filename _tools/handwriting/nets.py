import torch,torch.nn as nn,torch.nn.functional as F
def cb(a,b,k=3): return nn.Sequential(nn.Conv2d(a,b,k,1,k//2,bias=False),nn.BatchNorm2d(b),nn.ReLU(True))
def c1(a,b,k=5): return nn.Sequential(nn.Conv1d(a,b,k,1,k//2,bias=False),nn.BatchNorm1d(b),nn.ReLU(True))
class Res(nn.Module):
    def __init__(s,*m): super().__init__();s.m=nn.Sequential(*m)
    def forward(s,x): return x+s.m(x)
class A(nn.Module):   # picture view
    def __init__(s,C,w=(32,48,96,192,384),d=384,drop=.3):
        super().__init__();a,b,c,e,f=w
        s.f=nn.Sequential(cb(7,a),cb(a,b),nn.MaxPool2d(2),cb(b,c),Res(cb(c,c)),nn.MaxPool2d(2),cb(c,e),Res(cb(e,e),cb(e,e)),nn.MaxPool2d(2),cb(e,f),Res(cb(f,f),cb(f,f)))
        s.h=nn.Sequential(nn.Dropout(drop),nn.Linear(f*4*4,d,bias=False),nn.BatchNorm1d(d),nn.ReLU(True),nn.Dropout(drop));s.o=nn.Linear(d,C)
    def forward(s,a,b): return s.o(s.h(s.f(a.contiguous(memory_format=torch.channels_last)).flatten(1)))
class B(nn.Module):   # path view
    def __init__(s,C,w=(96,192,320,448),d=384,drop=.3):
        super().__init__();a,b,c,e=w
        s.f=nn.Sequential(c1(8,a),Res(c1(a,a)),nn.MaxPool1d(2),c1(a,b),Res(c1(b,b)),nn.MaxPool1d(2),c1(b,c),Res(c1(c,c)),nn.MaxPool1d(2),c1(c,e),Res(c1(e,e),c1(e,e)))
        s.h=nn.Sequential(nn.Dropout(drop),nn.Linear(e*2+e*4,d,bias=False),nn.BatchNorm1d(d),nn.ReLU(True),nn.Dropout(drop));s.o=nn.Linear(d,C)
    def forward(s,a,b):
        z=s.f(b);m=F.max_pool1d(b[:,4:5],8);w=m/(m.sum(2,keepdim=True)+1e-6);mean=(z*w).sum(2);mx=(z*m).amax(2)
        n=m.sum(2,keepdim=True);p=torch.arange(z.shape[2])[None,None]/n.clamp(min=1);q=[]   # which quarter of the writing
        for t in range(4): g=((p>=t/4)&(p<(t+1)/4)).to(z.dtype)*m;q.append((z*g).sum(2)/(g.sum(2)+1e-6))
        return s.o(s.h(torch.cat([mean,mx]+q,1)))
class S(nn.Module):   # small path reader
    def __init__(s,C,w=(96,160,256,320),d=256,drop=.1):
        super().__init__();a,b,c,e=w
        s.f=nn.Sequential(c1(8,a),Res(c1(a,a)),nn.MaxPool1d(2),c1(a,b),Res(c1(b,b)),nn.MaxPool1d(2),c1(b,c),Res(c1(c,c)),nn.MaxPool1d(2),c1(c,e),Res(c1(e,e),c1(e,e)))
        s.h=nn.Sequential(nn.Dropout(drop),nn.Linear(e*6,d,bias=False),nn.BatchNorm1d(d),nn.ReLU(True),nn.Dropout(drop));s.o=nn.Linear(d,C)
    forward=B.forward
class Att(nn.Module):   # every part of the path looks at every other part
    def __init__(s,d,q=32,h=8,ff=640):
        super().__init__();s.h=h;s.q=q;s.n1=nn.BatchNorm1d(d);s.k=nn.Linear(d,q*h*2,bias=False);s.v=nn.Linear(d,q*h,bias=False);s.u=nn.Linear(q*h,d,bias=False);s.n2=nn.BatchNorm1d(d);s.f1=nn.Linear(d,ff);s.f2=nn.Linear(ff,d,bias=False);s.g1=nn.Parameter(torch.full((d,),.1));s.g2=nn.Parameter(torch.full((d,),.1))
    def forward(s,x,m):   # x: n,d,t  m: n,1,t
        n,d,t=x.shape;y=s.n1(x).transpose(1,2);k,q=s.k(y).view(n,t,2,s.h,s.q).permute(2,0,3,1,4);v=s.v(y).view(n,t,s.h,s.q).transpose(1,2)
        a=(q@k.transpose(2,3)).float()/s.q**.5;a=a.masked_fill(m[:,:,None]<.5,-1e4).softmax(3).to(v.dtype);x=x+s.g1[None,:,None]*s.u((a@v).transpose(1,2).reshape(n,t,-1)).transpose(1,2)
        return x+s.g2[None,:,None]*s.f2(F.relu(s.f1(s.n2(x).transpose(1,2)))).transpose(1,2)
class T(B):   # path view with looking back and forth
    def __init__(s,C,na=2,**k): super().__init__(C,**k);s.a=nn.ModuleList(Att(448) for _ in range(na))
    def forward(s,a,b):
        z=s.f(b);m=F.max_pool1d(b[:,4:5],8)
        for t in s.a: z=t(z,m)
        w=m/(m.sum(2,keepdim=True)+1e-6);mean=(z*w).sum(2);mx=(z*m).amax(2);n=m.sum(2,keepdim=True);p=torch.arange(z.shape[2])[None,None]/n.clamp(min=1);q=[]
        for t in range(4): g=((p>=t/4)&(p<(t+1)/4)).to(z.dtype)*m;q.append((z*g).sum(2)/(g.sum(2)+1e-6))
        return s.o(s.h(torch.cat([mean,mx]+q,1)))
