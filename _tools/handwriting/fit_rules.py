# the heuristic reader for the blog: everything is an average, a spread or a direction worked out from invented handwriting. No gradients.
from common import *
n=int(sys.argv[1]);d=200;kx=0;lib.setmess(.8);lib.setparts(float(os.environ.get('PARTS','.7')));lib.setreorder.argtypes=[ctypes.c_float];lib.setreorder(1.5)
AUG=eval(os.environ.get('AUG','[.7,1.,1.3]'));t0=time.time();B=4787
def draws():
    for s in range(n):
        for q in range(0,K,B): i=np.arange(q,min(K,q+B));yield s,q,len(i),feat(i,AUG[s%3],7919*s+q+11)
C=torch.zeros(FD,FD);M=torch.zeros(K,FD);N=0;c=None
for s,q,m,X in draws():
    if c is None: c=X.mean(0)
    X-=c;M[q:q+m]+=X;C+=X.T@X;N+=m
    if s%5==0 and q==0: print('pass 1',s,f'{time.time()-t0:.0f}s',flush=True)
M/=n;mu=M.mean(0);M-=mu;c=c+mu;W=(C/N-torch.outer(mu,mu)-M.T@M/K).double();W=(W+W.T)/2;W.diagonal().add_(.07*W.trace()/FD);Lc=torch.linalg.cholesky(W);MW=torch.linalg.solve_triangular(Lc,M.double().T,upper=False).T.float()
def near(Z,k):
    r=[]
    for i in range(0,K,1000): s=2*Z[i:i+1000]@Z.T-(Z**2).sum(1);s[torch.arange(len(s)),torch.arange(i,i+len(s))]=-1e18;r.append(s.topk(k,1).indices)
    return torch.cat(r)
U,S,V=torch.svd_lowrank(MW,q=256,niter=4);nb=near(MW@V,3)                   # first look: who are the look-alikes
R=torch.cat([(lambda D:D/(D**2).sum(1,keepdim=True)**.75)(MW-MW[nb[:,j]]) for j in range(3)]);U,S,V=torch.svd_lowrank(R,q=d+56,niter=5);V=torch.linalg.solve_triangular(Lc.T,V[:,:d].double(),upper=True).float();print('solved',f'{time.time()-t0:.0f}s',flush=True)
Z=torch.zeros(n,K,d)                                                        # second pass over the same drawings, now in the chosen directions
for s,q,m,X in draws(): Z[s,q:q+m]=(X-c)@V
Mz=Z.mean(0);E=Z-Mz;print('projected',f'{time.time()-t0:.0f}s',flush=True)
g=torch.einsum('nid,nie->de',E,E)/(n*K);W_=torch.linalg.cholesky(torch.linalg.inv(g.double())).float();Uo=torch.zeros(K,1,d);LG=torch.zeros(K,1)
Mw=Mz@W_;Mw-=Mw.mean(0);e,R_=torch.linalg.eigh(Mw.T@Mw);R_=R_.flip(1);T_=W_@R_;Xs=feat(np.arange(K),1.,5);sd=(Xs-c).pow(2).mean(0).sqrt()+1e-6
r=dict(mu=c.numpy(),V=(V@T_).numpy(),M=(Mz@T_).numpy(),U=(Uo@R_).numpy(),LG=LG.numpy(),sd=sd.numpy());np.savez(os.environ.get('OUT','rules.npz'),**r);print('saved',f'{time.time()-t0:.0f}s',flush=True)
