"""Aggregate the private full-run receipts into public, anonymous figures."""
import json
from collections import Counter
from pathlib import Path

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.ticker import FuncFormatter
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1]/'assets/data/photo-lora'
READS = HERE/'private/drive-reads'
OUT.mkdir(exist_ok=True, parents=True)
def read_lines(path):
    with path.open() as file:
        for line in file:
            yield json.loads(line)
def save(name,fig):
    fig.savefig(OUT/(name+'.svg'),bbox_inches='tight',metadata={'Date':None})
    plt.close(fig)
def stats(vec):
    return [round(float(x),3) for x in np.percentile(vec,[10,50,90])]
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.spines.right':False,
                     'axes.spines.top':False,'svg.fonttype':'none','axes.edgecolor':'#96968d',
                     'axes.labelcolor':'#403e39','text.color':'#25291f','figure.facecolor':'#faf9f4',
                     'axes.facecolor':'#faf9f4','svg.hashsalt':'teo-photo-lora'})
first=max(READS.glob('*events-20261210T060347.jsonl'),key=lambda p:p.stat().st_size)
second=READS/'final-events-20261210T210056.jsonl'
steps={}
checkpoints=[]
abandoned={}
replayed=[]
epoch_ids=[set() for _ in range(5)]
resume=next(r['step'] for r in read_lines(second) if r['event']=='resumed')
for file in (first,second):
    for r in read_lines(file):
        i=r.get('step',0)
        if file==first and i>resume:
            if r['event']=='update':
                abandoned[i]=(r['photo_id'],r['timestep'],r['lr'],r['loss'])
            continue
        if r['event']=='update':
            steps[i] = [r['loss'],r['timestep'],r['seconds']]
            epoch_ids[(i-1)//25002].add(r['photo_id'])
            if i in abandoned:
                old=abandoned[i]
                assert old[:3]==(r['photo_id'],r['timestep'],r['lr'])
                replayed.append(abs(r['loss']-old[3]))
        if r['event']=='checkpoint': checkpoints.append(i)
assert set(steps)==set(range(1,125011))
a=np.asarray([steps[i] for i in sorted(steps)])
photos=list(read_lines(HERE.parent/'photo-diffusion/private/dataset/manifest.jsonl'))
captions=list(read_lines(HERE/'private/captions/captions.jsonl'))
assert len(photos)==len(captions)==25002
catalog_ids={p['id'] for p in photos}
assert all(observed==catalog_ids for observed in epoch_ids)
assert len(replayed)==len(abandoned)==289
assert all(p['id']==c['id'] for p,c in zip(sorted(photos,key=lambda r:r['id']),sorted(captions,key=lambda r:r['id'])))
screenshot={p['id']:p['screenshot'] for p in photos}
s=np.asarray([p['screenshot'] for p in photos])
keep=np.asarray([min(p['source_dimensions'])/max(p['source_dimensions']) for p in photos])
wc=np.asarray([len(c['caption'].split()) for c in captions])
fig,ax=plt.subplots(1,2,figsize=(9.5,3.1),layout='constrained')
for yes,color,label in [(False,'#337970','Other stills'),(True,'#b15d37','Screenshots')]:
    # Normalize each series separately to compare their shapes.
    for x,axis,bins in [(keep[s==yes]*100,ax[0],np.arange(0,106,5)),
                         (wc[np.asarray([screenshot[c['id']]==yes for c in captions])],ax[1],np.arange(0,max(wc)+5,5))]:
        h,b=np.histogram(x,bins)
        axis.stairs(100*h/len(x),b,color=color,label=label,lw=2)
for axis in ax: axis.set_ylabel('Share within group (%)')
ax[0].set_xlabel('Preview area kept by square crop (%)')
ax[1].set_xlabel('Caption length (whitespace words)')
ax[1].legend(frameon=False)
save('dataset',fig)
# Slice by both training time and noise level. One cell is one arithmetic mean.
fig,ax=plt.subplots(2,1,figsize=(9.7,4.9),height_ratios=[1,2],layout='constrained',sharex=True)
n=125
xx=np.linspace(0,len(a),n+1,dtype=int)
tbin=np.minimum((a[:,1]/50).astype(int),19)
heat=np.full((20,n),np.nan)
buckets=[]
for j,(lo,hi) in enumerate(zip(xx,xx[1:])):
    chunk=a[lo:hi]
    buckets.append(dict(first=int(lo+1),last=int(hi),loss=stats(chunk[:,0]),seconds=stats(chunk[:,2]),mean_loss=round(float(chunk[:,0].mean()),4)))
    for k in range(20):
        v=chunk[tbin[lo:hi]==k,0]
        if len(v):heat[k,j]=v.mean()
pos=(xx[1:]+xx[:-1])/2
loss=np.array([b['loss'] for b in buckets])
ax[0].fill_between(pos,loss[:,0],loss[:,2],color='#b6d2c2')
ax[0].plot(pos,loss[:,1],color='#254b43',lw=1.5)
ax[0].set_ylabel('Weighted loss')
ax[0].set_title('Middle 80% of updates and median',loc='left',fontsize=11)
im=ax[1].pcolormesh(xx,np.linspace(0,1000,21),heat,cmap='magma',shading='flat')
fig.colorbar(im,ax=ax[1],label='Mean loss')
for axis in ax:
    axis.axvline(resume,color='#1797ac',ls='--',lw=1.3)
ax[1].set_xlabel('Optimizer step');ax[1].set_ylabel('Logged timestep')
ax[1].xaxis.set_major_formatter(FuncFormatter(lambda x,pos:f'{x/1000:g}k'))
save('training',fig)
sig0=6*.001/(1+5*.001)
u=np.linspace(1,sig0,12); sig=6*u/(1+5*u)
report={'windows':buckets,'resume':resume,'checkpoint_steps':sorted(set(checkpoints)),'noise':sig.round(6).tolist(),
        'epoch': [dict(loss=stats(e[:,0]),mean_loss=round(float(e[:,0].mean()),4),seconds=stats(e[:,2])) for e in np.split(a,5)],
        'distinct_ids_each_epoch':[len(ids) for ids in epoch_ids],
        'replay':{'matched_inputs_and_lr':len(replayed),'exact_losses':replayed.count(0),
                  'median_absolute_loss_change':float(np.median(replayed)),'max_absolute_loss_change':max(replayed)},
        'screenshots':int(s.sum()),'crop':stats(keep),'caption_words':stats(wc),'zero_loss':int((a[:,0]==0).sum()),
        't_ge_800':round(float((a[:,1]>=800).mean()),4),'seconds':stats(a[:,2])}
(OUT/'measurements.json').write_text(json.dumps(report,separators=(',',':')))
print({k:v for k,v in report.items() if k not in ['windows','checkpoint_steps']})
