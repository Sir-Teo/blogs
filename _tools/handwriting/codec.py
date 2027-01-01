import ctypes,numpy as np
c=ctypes.CDLL('./libcodec.so');c.pack_rows.restype=ctypes.c_long;c.pack_rows.argtypes=[ctypes.c_void_p]+[ctypes.c_long]*3+[ctypes.c_void_p];c.unpack.argtypes=[ctypes.c_void_p]+[ctypes.c_long]*3+[ctypes.c_void_p]
def pack(a,cg=1):
    a=np.ascontiguousarray(a,np.int8);r,k=a.shape;o=np.zeros(a.size*4+64,np.uint8);n=c.pack_rows(a.ctypes.data,r,k,cg,o.ctypes.data);b=o[:n].copy();z=np.zeros_like(a);c.unpack(b.ctypes.data,r,k,cg,z.ctypes.data);assert (z==a).all();return b.tobytes()
def ent(a): _,n=np.unique(a,return_counts=True);p=n/n.sum();return -(n*np.log2(p)).sum()/8
if __name__=='__main__':
    import time;r=np.random.RandomState(0);a=np.round(r.randn(9621,256)*np.linspace(6,1,256)).astype(np.int8);t=time.time();b=pack(a);print(len(b),'ideal per column',sum(ent(q) for q in a.T),time.time()-t);a=np.round(r.randn(9621,256)/1.).astype(np.int8);print(len(pack(a,256)),ent(a))
