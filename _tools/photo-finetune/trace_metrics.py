"""Measure the matched base/adapter trajectories and relate their divergence to solver time."""
import json
from pathlib import Path

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image
import torch
from transformers import CLIPModel, CLIPProcessor


ROOT = Path(__file__).resolve().parents[2]/'assets/data/photo-lora'


def main():
    atlas = json.loads((ROOT/'atlas.json').read_text())
    trace = json.loads((ROOT/'traces/trace.json').read_text())
    assert trace['adapter_sha256'] == atlas['adapter_sha256']
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    kwargs = dict(revision=atlas['revision'],local_files_only=True)
    encoder = CLIPModel.from_pretrained(atlas['model'],**kwargs).eval().to(device)
    processor = CLIPProcessor.from_pretrained(atlas['model'],**kwargs)
    subjects = [row['scene'] for row in atlas['prompts'][::4]]
    features = []
    with torch.inference_mode():
        tokens=processor(text=['a photograph of '+scene for scene in subjects],return_tensors='pt',padding=True)
        texts=torch.nn.functional.normalize(encoder.get_text_features(**tokens.to(device))).cpu().numpy()
        for variant in ['base','lora']:
            for idx in trace['indices']:
                with Image.open(ROOT/'traces'/f'{variant}-{idx}.webp') as strip:
                    images=[strip.crop((n*256,0,(n+1)*256,256)).convert('RGB') for n in range(13)]
                inputs=processor(images=images,return_tensors='pt').pixel_values.to(device)
                output=encoder.get_image_features(pixel_values=inputs)
                features.append(torch.nn.functional.normalize(output).cpu().numpy())
    features=np.array(features).reshape(2,8,13,512)
    paired=np.einsum('ijk,ijk->ij',features[0],features[1]).clip(-1,1)
    ranks=np.argsort(-(features[:,:,12,:] @ texts.T),axis=-1)
    wanted=(np.arange(8)*8)[None,:,None]
    finalranks=np.argmax(ranks==wanted,axis=-1)+1
    sigmas=json.loads((ROOT/'measurements.json').read_text())['noise']+[0]
    plt.rcParams.update({'font.size':10,'svg.fonttype':'none','svg.hashsalt':'photo-lora-trace'})
    fig,(left,right)=plt.subplots(1,2,figsize=(10,3.2),layout='constrained')
    steps=np.arange(13)
    left.fill_between(steps,sigmas,color='#cddfca')
    left.plot(steps,sigmas,'o-',color='#28746d',lw=2,ms=4)
    left.set_ylabel('Noise coefficient σ')
    for track in paired:
        right.plot(steps,track,lw=1,alpha=.45,color='#6e8f80')
    right.plot(steps,np.median(paired,axis=0),color='#924b2e',lw=2.7,label='Median of eight pairs')
    right.set_ylabel('Cosine similarity, base vs. LoRA')
    right.legend(frameon=False,fontsize=8)
    for axis in (left,right):
        axis.set_xticks(range(0,13,2));axis.set_xlabel('Completed solver steps')
        axis.spines[['right','top']].set_visible(False)
    fig.savefig(ROOT/'flow-trace.svg',bbox_inches='tight',metadata={'Date':None})
    plt.close(fig)
    report=dict(indices=trace['indices'],seed=trace['seed'],sigma=sigmas,
                cosine=paired.round(5).tolist(),median=np.median(paired,axis=0).round(5).tolist(),
                base_final_ranks=finalranks[0].tolist(),lora_final_ranks=finalranks[1].tolist())
    (ROOT/'trace-analysis.json').write_text(json.dumps(report,separators=(',',':')))
    print('Final ranks',finalranks.tolist(),'median cosine by step',report['median'])


if __name__=='__main__':
    main()
