# all.npz: stroke diagrams (Arphic Public License) = the only thing learned from. test.npz: SCUT drawings = yardstick only.
import json,glob,os,numpy as np,hashlib
from read_pot import read
J=[];
for f in sorted(glob.glob('data/hanzi-writer-data/*.json')):
    c=os.path.basename(f)[:-5]
    if len(c)==1: J.append((c,json.load(open(f))['medians']))
CH=[c for c,_ in J];json.dump(''.join(CH),open('chars.json','w'),ensure_ascii=False);P=[];O=[0]
for c,M in J:
    for s in M:
        q=np.array(s,float)*[1,-1];d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];t=np.linspace(0,d[-1],max(3,int(d[-1]/35)));P+=[np.c_[np.interp(t,d,q[:,0]),np.interp(t,d,q[:,1])].round(),[[-9999,-9999]]]
    O.append(sum(map(len,P[-2*len(M):]))+O[-1])
np.savez('all.npz',P=np.concatenate(P).astype(np.int16),off=np.array(O,np.int64),y=np.arange(len(J)),ns=np.array([len(m) for _,m in J]))
print('characters',len(CH))
I={c:i for i,c in enumerate(CH)};P=[];O=[0];Y=[];L=[];S=[];B=[];H=[]
for si,n in enumerate(('SimpleChar','TradChar','SimpTradChar','RarelyUsedChar')):
    for k in range(1,6):
        d=f'data/scut/onHCCTestDB-{n}/onHCCTestDB-{n}';lab=[x.strip() for x in open(f'{d}/label/onHCCTestDB-{n} {k}.txt',encoding='utf-8-sig').read().split('\n') if x.strip()];R=read(f'{d}/pot/onHCCTestDB-{n} {k}.pot');assert len(R)==len(lab)
        for (c,ns,q),l in zip(R,lab):
            q=np.concatenate([np.concatenate([s,np.full((1,2),-9999,np.int16)]) for s in q]) if q else np.zeros((0,2),np.int16);P.append(q);O.append(O[-1]+len(q));Y.append(I.get(l,-1));L.append(l);S.append(si);B.append(k);H.append(hashlib.md5(q.tobytes()).hexdigest())
Y=np.array(Y);S=np.array(S);B=np.array(B);print('test drawings',len(Y),'known characters by set, part 5',[(Y[(S==i)&(B==5)]>=0).mean().round(4) for i in range(4)],'SCUT characters not known',len(set(np.array(L)[Y<0])))
rs=np.random.RandomState(3);H=np.array(H);ex=set(H[B==5]);ok=np.array([h not in ex for h in H]);dev=np.concatenate([rs.choice(np.where((S==i)&(B<5)&ok)[0],3000,False) for i in range(3)]);np.savez('test.npz',P=np.concatenate(P).astype(np.int16),off=np.array(O,np.int64),y=Y,set=S,part=B,lab=np.array(L),dev=np.sort(dev))
