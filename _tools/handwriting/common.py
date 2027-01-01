import numpy as np,ctypes,json,os,time,sys,torch
H_='./';TH=int(os.environ.get('TH',4));torch.set_num_threads(TH);f=np.ctypeslib.ndpointer
lib=ctypes.CDLL(H_+'hl.so');lib.hbatch.argtypes=[f(np.int16),f(np.int64),f(np.int64),ctypes.c_int,ctypes.c_float,ctypes.c_uint,ctypes.c_float,ctypes.c_int,f(np.float32),ctypes.c_int]
for n in('setmess','seteven','setparts'): getattr(lib,n).argtypes=[ctypes.c_float]
Z=np.load(H_+'all.npz');P=np.ascontiguousarray(Z['P']);off=np.ascontiguousarray(Z['off']);NS=Z['ns'];K=len(NS);CH=json.load(open(H_+'chars.json'))
T=np.load(H_+'test.npz');tP=np.ascontiguousarray(T['P']);tO=np.ascontiguousarray(T['off']);ty=T['y'];DEV=T['dev']
e_=np.cumsum(np.r_[0,tP[:,0]==-9999]);tns=e_[tO[1:]]-e_[tO[:-1]]
RA=[(0,0,8),(1,0,5),(2,3,5),(4,4,5),(3,3,3)];DIMS={0:8,1:8,2:64,3:216,4:64}
def blocks(l): ia=[np.array(x,np.int32) for x in zip(*l)];lib.blocks(len(l),*[a.ctypes.data_as(ctypes.c_void_p) for a in ia]);return sum(DIMS[a]*n*n for a,_,n in l)
FD=blocks(RA);lib.seteven(.7)
def feat(idx,aug=0.,seed=1,test=False):
    A=np.zeros((len(idx),FD),np.float32);lib.hbatch(tP if test else P,tO if test else off,np.ascontiguousarray(idx,np.int64),len(idx),aug,seed,0.,TH,A,FD);return torch.from_numpy(A)
def report(top,ix,tag=''):
    t=ty[ix];h=top==t[:,None];r=tns[ix]/np.maximum(NS[np.maximum(t,0)],1);kn=t>=0;jo=(r<.7)&kn;s=T['set'][ix]
    print(tag,'known',round(h[kn,0].mean()*100,2),'five',round(h[kn,:5].any(1).mean()*100,2),'| simp/trad/mixed all',[round(h[s==i,0].mean()*100,2) for i in range(3)],'| joined',round(h[jo,0].mean()*100,2),'neat',round(h[kn&(r>=.95),0].mean()*100,2),flush=True)
def score_tiny(r,ix,k=2,Tn=20,q=None):
    V,M,U,LG,mu=[torch.from_numpy(np.asarray(r[n],np.float32)) for n in('V','M','U','LG','mu')];out=[];m2=(M**2).sum(1)
    for a in range(0,len(ix),3000):
        z=(feat(ix[a:a+3000],test=True)-mu)@V;s=2*z@M.T-m2;v,t=s.topk(Tn,1)
        if k: D=z[:,None]-M[t];v=v+(torch.einsum('nqd,nqkd->nqk',D,U[t][:,:,:k])**2).sum(2)-LG[t][:,:,:k].sum(2)
        out.append(t.gather(1,v.argsort(1,descending=True)[:,:10]))
    return torch.cat(out).numpy()
