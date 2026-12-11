"""Measure the singular-value spectrum of every learned LoRA update from the actual adapter."""
from hashlib import sha256
import json
from pathlib import Path

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from safetensors import safe_open


HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1]/'assets/data/photo-lora'
LAYERS = [('noise_refiner', 2, 'Image refiner'), ('context_refiner', 2, 'Context refiner'),
          ('layers', 30, 'Joint block')]
WEIGHTS = ['attention.to_q', 'attention.to_k', 'attention.to_v', 'attention.to_out.0',
           'feed_forward.w1', 'feed_forward.w2', 'feed_forward.w3']
SHORT = ['Query', 'Key', 'Value', 'Attn out', 'FF gate', 'FF down', 'FF up']


def main():
    file = HERE/'private/drive-reads/run-spec/adapter.safetensors'
    receipt = json.loads((HERE/'private/atlas/manifest.json').read_text())
    digest = sha256(file.read_bytes()).hexdigest()
    assert digest == receipt['adapter_sha256']
    blocks = []
    count = 0
    with safe_open(file, framework='pt', device='cpu') as archive:
        assert len(archive.keys()) == 476
        for stack, size, label in LAYERS:
            for index in range(size):
                projections = []
                for weight in WEIGHTS:
                    stem = f'{stack}.{index}.{weight}.lora_'
                    a = archive.get_tensor(stem+'A.default.weight').double().numpy()
                    b = archive.get_tensor(stem+'B.default.weight').double().numpy()
                    assert a.shape[0] == b.shape[1] == 32
                    count += a.size + b.size
                    # Orthogonal factors do not change the nonzero singular values.
                    ra = np.linalg.qr(a.T, mode='r')
                    rb = np.linalg.qr(b, mode='r')
                    singular = np.linalg.svd(rb @ ra.T, compute_uv=False)
                    energy = singular ** 2
                    fractions = energy / energy.sum()
                    cumulative = np.cumsum(fractions)
                    projections.append(dict(k90=int(np.searchsorted(cumulative, .9)+1),
                                            effective_rank=round(float(np.exp(-np.sum(fractions*np.log(fractions)))),3),
                                            cumulative=cumulative.round(6).tolist()))
                blocks.append(dict(name=f'{label} {index+1}', key=f'{stack}.{index}', projections=projections))
    assert count == 79380480
    k90 = np.array([[p['k90'] for p in block['projections']] for block in blocks])
    cumulative = np.array([[p['cumulative'] for p in block['projections']] for block in blocks])
    spread = np.percentile(cumulative.reshape(-1, 32)*100,[10,50,90],axis=0)
    plt.rcParams.update({'svg.fonttype':'none','svg.hashsalt':'photo-lora-spectra','font.size':10})
    fig,(heat,curve) = plt.subplots(1,2,figsize=(11.3,3.55),layout='constrained',
                                    gridspec_kw={'width_ratios':[1.5,1]})
    image = heat.imshow(k90.T,interpolation='nearest',aspect='auto',cmap='viridis',
                        vmin=max(1,int(k90.min())),vmax=int(k90.max()))
    heat.set_yticks(range(7), labels=SHORT)
    heat.set_xticks([0,2,4,13,23,33],labels=['Img 1','Ctx 1','J1','J10','J20','J30'])
    for boundary in (1.5,3.5):
        heat.axvline(boundary, color='white',lw=1)
    heat.set_xlabel('Refiners and joint transformer blocks')
    fig.colorbar(image,ax=heat,label='Directions for 90% energy',shrink=.86)
    x=np.arange(1,33)
    curve.fill_between(x,spread[0],spread[2],color='#c6dccb',label='Middle 80% of updates')
    curve.plot(x,spread[1],color='#226659',lw=2.5,label='Median')
    curve.axhline(90,color='#ae7547',ls='--',lw=1)
    curve.set(xlim=(1,32),ylim=(0,102),xlabel='Leading singular directions',ylabel='Cumulative energy (%)')
    curve.spines[['right','top']].set_visible(False)
    curve.legend(frameon=False,loc='lower right',fontsize=9)
    fig.savefig(PUBLIC/'spectra.svg',bbox_inches='tight',metadata={'Date':None})
    plt.close(fig)
    report=dict(adapter_sha256=digest,parameters=count,tensors=476,bytes=file.stat().st_size,
                labels=SHORT,blocks=blocks,minimum=int(k90.min()),median=float(np.median(k90)),
                maximum=int(k90.max()),median_first=round(float(spread[1,0]),3))
    (PUBLIC/'spectra.json').write_text(json.dumps(report,separators=(',',':')))
    print({k:v for k,v in report.items() if k not in ('labels','blocks')})


if __name__=='__main__':
    main()
