# run the page's own engine (compiled natively) on real drawings
import numpy as np,ctypes,sys,os
from multiprocessing import Pool
T=np.load('test.npz');P=T['P'];off=T['off'];y=T['y'];NS=np.load('all.npz')['ns'];e_=np.cumsum(np.r_[0,P[:,0]==-9999]);ns=e_[off[1:]]-e_[off[:-1]]
def go(a):
    fs,wr,wp,ix=a;e=ctypes.CDLL('./open.so');e.hz_best.restype=ctypes.POINTER(ctypes.c_int);e.hz_score.restype=ctypes.POINTER(ctypes.c_float);e.hz_read.argtypes=[ctypes.c_void_p,ctypes.c_int,ctypes.c_float,ctypes.c_float]
    for f in fs: b=open(f,'rb').read();n=e.hz_load(b);assert n==len(b),(f,n,len(b))
    o=np.full((len(ix),4,10),-1)
    for i,j in enumerate(ix):
        p=P[off[j]:off[j+1]].copy();m=e.hz_read(p.ctypes.data,len(p),wr,wp)
        for k in range(4):
            if k==3 or k<m: o[i,k]=e.hz_best(k)[:10]
    return o
def run(fs,wr,wp,ix,n=4):
    with Pool(n) as q: return np.concatenate(q.map(go,[(fs,wr,wp,s) for s in np.array_split(ix,n*4)]))
def show(o,ix):
    t=y[ix];kn=t>=0;r=ns[ix]/np.maximum(NS[np.maximum(t,0)],1);jo=(r<.7)&kn;S=T['set'][ix]
    for k,n in enumerate(('rules','path','picture','together')):
        if (o[:,k]<0).all(): continue
        h=o[:,k]==t[:,None];print(f'{n:9s} known {h[kn,0].mean()*100:.2f} five {h[kn,:5].any(1).mean()*100:.2f} | sets',[round(h[S==i,0].mean()*100,2) for i in range(3)],f'| joined {h[jo,0].mean()*100:.2f} neat {h[kn&(r>=.95),0].mean()*100:.2f}',flush=True)
if __name__=='__main__': D=T['dev'];o=run(sys.argv[1].split(','),float(sys.argv[2]),float(sys.argv[3]),D);show(o,D);np.save('dev_out.npy',o)
