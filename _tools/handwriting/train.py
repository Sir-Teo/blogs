# teach a small network from stroke diagrams + invented mess only. python3 train.py A out.pt minutes
import sys,time,copy,json,math,torch,numpy as np,threading,queue,ctypes,os,torch.nn.functional as F
import nets,squeeze
kind,out,mins=sys.argv[1],sys.argv[2],float(sys.argv[3]);init=sys.argv[4] if len(sys.argv)>4 else '';lr0=float(os.environ.get('LR',3e-3));bs=256;TH=int(os.environ.get('TH',2));torch.set_num_threads(TH);torch.manual_seed(1);rs=np.random.RandomState(int(os.environ.get('SEED',1)));f_=np.ctypeslib.ndpointer
lib=ctypes.CDLL('./ink.so');lib.batchs.argtypes=[f_(np.int16),f_(np.int64),f_(np.int16),f_(np.int64),f_(np.uint8),f_(np.int64),f_(np.uint32),f_(np.float32),ctypes.c_int,ctypes.c_int,ctypes.c_void_p,ctypes.c_void_p]
for n in('setmess','setparts','setreorder'): getattr(lib,n).argtypes=[ctypes.c_float]
lib.setmess(.8);lib.setparts(1.);lib.setreorder(2.)
Z=np.load('all.npz');P=np.ascontiguousarray(Z['P']);off=np.ascontiguousarray(Z['off']);C=len(Z['ns']);T=np.load('test.npz');tP=np.ascontiguousarray(T['P']);tO=np.ascontiguousarray(T['off']);ty=T['y'];D=T['dev'][::2];PIC=kind=='A'
def feats(syn,idx,seed,aug,th=1):
    A=np.empty((len(idx),7,32,32),np.float32) if PIC else None;B=np.empty((len(idx),8,160),np.float32);lib.batchs(P,off,tP,tO,syn,np.ascontiguousarray(idx,np.int64),seed,aug,len(idx),th,A.ctypes.data if PIC else None,B.ctypes.data);return torch.from_numpy(A if PIC else B)
net=nets.A(C,w=(32,48,96,160,256),d=256,drop=.1) if PIC else nets.S(C)
squeeze.prepare(net,{'all':float(os.environ.get('STEP',.8))})
if init: net.load_state_dict(torch.load(init))
call=(lambda n,x:n(x,None)) if PIC else (lambda n,x:n(None,x));print(kind,sum(q.numel() for q in net.parameters())/1e6,'M',flush=True)
ema=copy.deepcopy(net).eval();dec=[q for q in net.parameters() if q.ndim>1];nod=[q for q in net.parameters() if q.ndim<=1];opt=torch.optim.AdamW([dict(params=dec,weight_decay=.02),dict(params=nod,weight_decay=0)],lr=lr0,betas=(.9,.98))
def score(n):
    h=[]
    with torch.no_grad(),torch.autocast('cpu',torch.bfloat16):
        for i in range(0,len(D),500): j=D[i:i+500];m=len(j);h.append(call(n,feats(np.ones(m,np.uint8),j,np.ones(m,np.uint32),np.zeros(m,np.float32),2)).float().topk(5).indices.numpy()==ty[j][:,None])
    h=np.concatenate(h);k=ty[D]>=0;return round(h[k,0].mean()*100,2),round(h[k].any(1).mean()*100,2)
q=queue.Queue(12);stop=False
def feed():
    while not stop:
        o=rs.permutation(C)
        for i in range(0,C-bs+1,bs): j=o[i:i+bs];q.put((feats(np.zeros(bs,np.uint8),j,rs.randint(1,2**31,bs).astype(np.uint32),np.clip(rs.uniform(.5,2.3,bs),.1,3).astype(np.float32)),j))
threading.Thread(target=feed,daemon=True).start();it=0;tot=0;last=0;used=0.;st=out+'.state'
if os.path.exists(st):
    b=torch.load(st,weights_only=False);net.load_state_dict(b['net']);ema.load_state_dict(b['ema']);opt.load_state_dict(b['opt']);it=b['it'];used=b['used'];print('resumed at',it,flush=True)
t0=time.time()-used;it0=it;rs=np.random.RandomState(it+5);ck=time.time()
def save(): torch.save(dict(net=net.state_dict(),ema=ema.state_dict(),opt=opt.state_dict(),it=it,used=time.time()-t0),st+'.tmp');os.replace(st+'.tmp',st)
while True:
    p=(time.time()-t0)/60/mins
    if p>=1: break
    x,t=q.get();lr=lr0*min(1,p/.03+.01)*(.5+.5*math.cos(math.pi*p))+1e-6
    for g in opt.param_groups: g['lr']=lr
    with torch.autocast('cpu',torch.bfloat16): z=call(net,x)
    l=F.cross_entropy(z.float(),torch.from_numpy(t.astype(np.int64)),label_smoothing=.05);opt.zero_grad();l.backward();torch.nn.utils.clip_grad_norm_(net.parameters(),5.);opt.step();it+=1;tot+=l.item();d=min(.9995,it/(it+20))
    with torch.no_grad():
        for u,v in zip(ema.state_dict().values(),net.state_dict().values()): u.lerp_(v,1-d) if u.dtype.is_floating_point else u.copy_(v)
    if it%500==0: print(f'{it} loss {tot/500:.3f} {(time.time()-t0)/60:.0f}min {p*100:.0f}%',flush=True);tot=0
    if time.time()-ck>90: save();ck=time.time()
    if time.time()-last>240 and it>1500: last=time.time();torch.save(ema.state_dict(),out);print('CHECK',it,score(ema),flush=True)
stop=True;torch.save(ema.state_dict(),out);print('FINAL',it,score(ema),squeeze.size(ema),flush=True);os._exit(0)
