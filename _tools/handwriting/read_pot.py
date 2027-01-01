import struct,numpy as np,glob,os
def read(path):
    """list of (code bytes, [stroke arrays])"""
    b=open(path,'rb').read();o=0;out=[]
    while o<len(b):
        L,=struct.unpack_from('<H',b,o);code=b[o+2:o+6];ns,=struct.unpack_from('<H',b,o+6);p=np.frombuffer(b,'<i2',(L-8)//2,o+8).reshape(-1,2);o+=L
        S=[];cur=[]
        for x,y in p:
            if x==-1 and y==-1: break
            if x==-1 and y==0:
                if cur: S.append(np.array(cur,np.int16))
                cur=[]
            else: cur.append((x,y))
        out.append((code,ns,S))
    return out
if __name__=='__main__':
    for n in('SimpleChar','TradChar','SimpTradChar','RarelyUsedChar'):
        d=f'data/scut/onHCCTestDB-{n}/onHCCTestDB-{n}'
        lab=open(f'{d}/label/onHCCTestDB-{n} 1.txt','rb').read(); R=read(f'{d}/pot/onHCCTestDB-{n} 1.pot')
        print(n,len(R),lab[:40],[ (r[0],r[1],len(r[2]),sum(map(len,r[2]))) for r in R[:4]], 'coords',np.concatenate(R[0][2]).min(0),np.concatenate(R[0][2]).max(0))
