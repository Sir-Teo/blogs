# Part 5 of the three sets, 60,000 drawings, once, after everything is fixed.
from exam import *;import json
ix=np.where((T['part']==5)&(T['set']<3))[0];F=['rules.bin','path.bin','picture.bin'];o=run(F,.07,.4,ix);n=run(F,0.,.4,ix)
np.savez('final.npz',ix=ix,o=o,net=n[:,3]);show(o,ix);t=y[ix];S=T['set'][ix];kn=t>=0;r=ns[ix]/np.maximum(NS[np.maximum(t,0)],1)
print('networks',[round((n[:,3,0]==t)[S==i].mean()*100,2) for i in range(3)],'all',round((n[:,3,0]==t).mean()*100,2),'five',round((n[:,3,:5]==t[:,None]).any(1).mean()*100,2))
for k in(0,1,2,3): print(k,'all 60,000 first',round((o[:,k,0]==t).mean()*100,2),'five',round((o[:,k,:5]==t[:,None]).any(1).mean()*100,2))
H=o[:,0,0]==t;N=n[:,3,0]==t;A=o[:,3,0]==t
out=[]
for name,m in(('All',kn),('Neat',kn&(r>=.95)),('Joined up',kn&(r<.7))):
    c=[int((H&N&m).sum()),int((~H&N&m).sum()),int((H&~N&m).sum()),int((~H&~N&m).sum())];out.append(dict(name=name,counts=c));print(name,c,m.sum(),'together right',[int((A&q&m).sum()) for q in(H&N,~H&N,H&~N,~H&~N)],'same answer',round((o[:,0,0]==n[:,3,0])[m].mean()*100,1),'right when same',round(H[m&(o[:,0,0]==n[:,3,0])].mean()*100,1))
CH=json.load(open('chars.json'));import collections;c=collections.Counter((CH[a],CH[b]) for a,b in zip(t[kn&~A],o[kn&~A,3,0]));print(c.most_common(24))
com=json.load(open('common.json'));f=np.array([com.get(q,0) for q in CH]);json.dump(out,open('agree.json','w'))
s=[[round((A)[S==i].mean()*100,2) for i in range(3)],[round(H[S==i].mean()*100,2) for i in range(3)]];print(s)
for lo in range(0,20): pass
b=[(.0,.3),(.3,.45),(.45,.6),(.6,.7),(.7,.8),(.8,.9),(.9,1.01)];print([(q,round(A[kn&(r>=q[0])&(r<q[1])].mean()*100,1)) for q in b])
K=dict(Simplified=(72.94,88.50,95.40,89.65,80.20,92.48),Traditional=(67.48,90.83,96.14,90.13,81.52,91.13),Mixed=(70.08,89.77,96.29,90.18,78.97,90.71));k=list(zip(*K.values()))
rows=[dict(name='This page',kind='here',scores=s[0]),dict(name='This page, rules alone',kind='here2',scores=s[1]),dict(name='The one I can’t share',kind='real',scores=[97.24,97.72,97.32]),dict(name='The first run’s program',kind='old',scores=[40.1,58.5,47.9])]+[dict(name=f'Phone keyboard {"ABCDEF"[i]}, 2014',kind='phone',scores=list(k[i])) for i in range(6)]
json.dump(dict(agree=out,ladder=dict(sets=list(K),rows=rows)),open('../../assets/data/handwriting/scores.json','w'),ensure_ascii=False,separators=(',',':'))
