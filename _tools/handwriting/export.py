# files the page loads. python3 export.py rules | path S1.pt | picture A1.pt
import sys,struct,numpy as np,json,os
from codec import pack
pad4=lambda b:b+b'\0'*(-len(b)%4)
f16=lambda a:pad4(np.asarray(a,np.float32).astype(np.float16).tobytes())
def packed(a,cg): b=pack(a,cg);return struct.pack('<i',len(b))+pad4(b)
def net_bytes(net):
    import torch,squeeze
    BN=(torch.nn.BatchNorm1d,torch.nn.BatchNorm2d);I={n:(q,g) for n,q,g in squeeze.ints(net)};M=[(n,m) for n,m in net.named_modules() if isinstance(m,(torch.nn.Conv1d,torch.nn.Conv2d,torch.nn.Linear)+BN)];o=[];i=0;cnt=0
    while i<len(M):
        n,m=M[i];q,g=I[n];b=m.bias.detach().numpy().copy() if m.bias is not None else np.zeros(len(q),np.float32);g=g.copy()
        if i+1<len(M) and isinstance(M[i+1][1],BN): z=M[i+1][1];k=(z.weight/torch.sqrt(z.running_var+z.eps)).detach().numpy();b=(b-z.running_mean.numpy())*k+z.bias.detach().numpy();g=g*k;i+=1
        i+=1;ks=q.shape[-1] if q.ndim>2 else 1;cin=q.shape[1];w=(q.transpose(0,2,3,1) if q.ndim==4 else q.transpose(0,2,1) if q.ndim==3 else q).reshape(len(q),-1);ss=np.abs(g).max();bs=max(np.abs(b).max(),1e-9)
        o.append(struct.pack('<5i',int(q.ndim==2),cin,len(q),ks,w.shape[1])+f16(g/ss)+f16(b/bs)+struct.pack('<ff',bs,ss)+packed(w,w.shape[1]));cnt+=1
    return struct.pack('<i',cnt)+b''.join(o)
def rules(out,sV=.012,sM=.8,src='rules.npz'):
    from common import RA
    r=np.load(src);sd=r['sd'];V,M=r['V'],r['M'];qV=np.clip(np.round(V*sd[:,None]/sV),-127,127).astype(np.int8);qM=np.clip(np.round(M/sM),-127,127).astype(np.int8)
    b=b'HZ01'+struct.pack('<4i',len(qM),len(qV),V.shape[1],len(RA))+b''.join(struct.pack('<3i',*x) for x in RA)+struct.pack('<3f',.7,sV,sM)+f16(r['mu'])+f16(np.minimum(1/sd,60000))+packed(qV,1)+packed(qM,1);open(out,'wb').write(b);print(out,len(b)/1e6,'MB V',len(pack(qV))/1e6,'M',len(pack(qM))/1e6)
def net(kind,pt,out):
    import torch,nets,squeeze
    C=len(json.load(open('chars.json')));n=nets.A(C,w=(32,48,96,160,256),d=256,drop=.1) if kind=='picture' else nets.S(C);squeeze.prepare(n,{'all':float(os.environ.get('STEP',.8))});n.load_state_dict(torch.load(pt));n.eval();b=(b'HZ03' if kind=='picture' else b'HZ02')+net_bytes(n);open(out,'wb').write(b);print(out,len(b)/1e6,'MB')
if __name__=='__main__':
    k=sys.argv[1]
    if k=='rules': rules('rules.bin',*map(float,sys.argv[2:4]))
    else: net(k,sys.argv[2],k+'.bin')
