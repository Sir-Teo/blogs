"""Validate the Colab export, build web assets and measure scene retrieval on the rendered gallery."""
import argparse
import json
from pathlib import Path
from io import BytesIO
import zipfile

import numpy as np
import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor

OUT=Path(__file__).resolve().parents[2]/'assets/data/photo-lora'


def interaction_shares(centered):
    subject = centered.mean(axis=(1,2),keepdims=True)
    view = centered.mean(axis=(0,2),keepdims=True)
    seed = centered.mean(axis=(0,1),keepdims=True)
    subject_view = centered.mean(axis=2,keepdims=True)-subject-view
    subject_seed = centered.mean(axis=1,keepdims=True)-subject-seed
    view_seed = centered.mean(axis=0,keepdims=True)-view-seed
    three_way = centered-subject-view-seed-subject_view-subject_seed-view_seed
    total = np.sum(centered**2)
    return {key:round(float(np.sum(values**2)*repeats/total),6) for key,values,repeats in [
        ('subject_camera',subject_view,8),('subject_seed',subject_seed,4),
        ('camera_seed',view_seed,64),('three_way',three_way,1)]}


def main(pack):
    with zipfile.ZipFile(pack) as z:
        spec=json.loads(z.read('manifest.json'))
        rows=spec['prompts']
        assert len(rows)==256 and len(set(r['prompt'] for r in rows))==256
        assert len(set(spec['seeds']))==8
        (OUT/'sheets').mkdir(exist_ok=True)
        hashes=set()
        for i,row in enumerate(rows):
            name=f'p{i:03}'
            rec=json.loads(z.read(name+'.json'))
            assert rec['prompt']==row['prompt'] and [x['seed'] for x in rec['images']]==spec['seeds']
            hashes.update(x['sha256'] for x in rec['images'])
            sheet=z.read(name+'.webp')
            with Image.open(BytesIO(sheet)) as im:
                im.load()
                assert im.size==(1024,512)
            (OUT/'sheets'/(name+'.webp')).write_bytes(sheet)
    scenes=list(dict.fromkeys(r['scene'] for r in rows))
    families=list(dict.fromkeys(r['family'] for r in rows))
    assert len(scenes)==64
    assert len(hashes)==2048 and len(rows)==len(families)*8*4
    device='mps' if torch.backends.mps.is_available() else 'cpu'
    model_id='openai/clip-vit-base-patch32'
    revision='3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268'
    model=CLIPModel.from_pretrained(model_id,revision=revision,local_files_only=True).eval().to(device)
    processor=CLIPProcessor.from_pretrained(model_id,revision=revision,local_files_only=True)
    features=[]
    hero=Image.new('RGB',(16*80,8*80))
    wall=Image.new('RGB',(64*24,32*24))
    with torch.inference_mode():
        desc=processor(text=['a photograph of '+x for x in scenes],padding=True,return_tensors='pt').to(device)
        text=model.get_text_features(**desc)
        text=torch.nn.functional.normalize(text).cpu().numpy()
        batch=[]
        for i in range(len(rows)):
            with Image.open(OUT/'sheets'/f'p{i:03}.webp') as sheet:
                for j in range(8):
                    x,y=(j%4)*256,(j//4)*256
                    tile=sheet.crop((x,y,x+256,y+256)).convert('RGB')
                    batch.append(tile)
                    wall.paste(tile.resize((24,24),Image.Resampling.LANCZOS),(((i//32)*8+j)*24,(i%32)*24))
                    if i%4==0 and j<2:
                        col=(i//4%8)*2+j
                        hero.paste(tile.resize((80,80),Image.Resampling.LANCZOS),(col*80,i//32*80))
            if len(batch)==32:
                pixels=processor(images=batch,return_tensors='pt').pixel_values.to(device)
                features.append(torch.nn.functional.normalize(model.get_image_features(pixel_values=pixels)).cpu().numpy())
                batch=[]
    hero.save(OUT/'atlas-cover.webp',quality=91)
    wall.save(OUT/'all-samples.webp',quality=94)
    emb=np.concatenate(features)
    private=Path(__file__).resolve().parent/'private/clip-neighbors'
    private.mkdir(parents=True,exist_ok=True)
    np.save(private/'gallery.npy',emb)
    ranked=np.argsort(-(emb@text.T),axis=1)
    target=np.repeat([scenes.index(r['scene']) for r in rows],8)
    rank=np.argmax(ranked==target[:,None],axis=1)+1
    centered=emb-emb.mean(0)
    _,s,vt=np.linalg.svd(centered,full_matrices=False)
    coords=centered@vt[:2].T
    variance=(s[:2]**2/(s**2).sum()).tolist()
    def scores(indices):
        return [round(float((rank[indices]<=n).mean()),4) for n in [1,5]]
    report=dict(model=model_id, revision=revision, families=families, prompts=rows, seeds=spec['seeds'],
        adapter_sha256=spec['adapter_sha256'],distinct_png_hashes=len(hashes),variance=variance,
        rank=scores(slice(None)),by_family=[scores(slice(256*f,256*(f+1))) for f in range(8)],
        points=[[round(float(x),5),round(float(y),5),int(r),int(pred[0])] for (x,y),r,pred in zip(coords,rank,ranked)])
    cube=emb.reshape(64,4,8,-1).astype('float64')
    centered_cube=cube-cube.mean(axis=(0,1,2),keepdims=True)
    total=np.sum(centered_cube**2)
    scene_means=centered_cube.mean(axis=(1,2),keepdims=True)
    family_means=scene_means.reshape(8,8,1,1,-1).mean(axis=1,keepdims=True)
    between_families=np.sum(family_means**2)*256/total
    within_families=np.sum((scene_means.reshape(8,8,1,1,-1)-family_means)**2)*32/total
    views=np.sum(centered_cube.mean(axis=(0,2))**2)*512/total
    seeds=np.sum(centered_cube.mean(axis=(0,1))**2)*256/total
    shares=[between_families,within_families,views,seeds]
    shares.append(1-sum(shares))
    report['variance_partition']=[round(float(x),5) for x in shares]
    report['interactions']=interaction_shares(centered_cube)
    confusion=np.zeros((8,8),dtype=int)
    np.add.at(confusion,(target//8,ranked[:,0]//8),1)
    report['confusion']=confusion.tolist()
    report['family_top1']=round(float(np.trace(confusion)/len(emb)),4)
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    plt.rcParams.update({'svg.fonttype':'none','font.size':10,'svg.hashsalt':'teo-photo-lora'})
    fig,axis=plt.subplots(figsize=(8,4.1),layout='constrained')
    colors=['#a03d29','#206b50','#bb6605','#7063ab','#157a94','#b34577','#65753d','#604631']
    for f,family in enumerate(families):
        subset=coords[f*256:(f+1)*256]
        axis.scatter(subset[:,0],subset[:,1],s=7,alpha=.66,color=colors[f],label=family,linewidths=0)
    axis.set_aspect('equal',adjustable='datalim')
    axis.set_xlabel(f'PC1 ({variance[0]:.1%})');axis.set_ylabel(f'PC2 ({variance[1]:.1%})')
    axis.legend(frameon=False,ncol=2,fontsize=8,loc='center left',bbox_to_anchor=(1,0.5))
    axis.spines[['right','top']].set_visible(False)
    fig.savefig(OUT/'embedding-map.png',dpi=140,bbox_inches='tight')
    plt.close(fig)
    fig,(left,right)=plt.subplots(1,2,figsize=(11,4.4),layout='constrained',
                                gridspec_kw={'width_ratios':[1,1.18]})
    matrix=100*confusion/256
    left.imshow(matrix,cmap='BuGn',vmin=0,vmax=100)
    left.set_xticks(range(8),labels=families,rotation=55,ha='right')
    left.set_yticks(range(8),labels=families)
    left.set_xlabel('Family of first-ranked subject');left.set_ylabel('Requested family')
    for i,j in np.ndindex(8,8):
        if confusion[i,j]:
            left.text(j,i,str(confusion[i,j]),ha='center',va='center',fontsize=8,
                      color='white' if matrix[i,j]>60 else '#162722')
    names=['Family','Subject within family','Camera phrase','Seed','Interactions']
    right.barh(names,100*np.array(shares),color=['#265d52','#499481','#db9e48','#bb6840','#9a9a91'])
    right.invert_yaxis();right.set_xlabel('Share of embedding variation (%)')
    right.spines[['right','top']].set_visible(False)
    for i,share in enumerate(shares):
        right.text(share*100+0.5,i,f'{share*100:.1f}%',va='center')
    right.set_xlim(0,8+max(shares)*100)
    fig.savefig(OUT/'retrieval.svg',bbox_inches='tight',metadata={'Date':None})
    plt.close(fig)
    (OUT/'atlas.json').write_text(json.dumps(report,separators=(',',':')))
    print('Hashes',len(hashes),'top1/top5',report['rank'],'by family',report['by_family'],'PCA shares',variance)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('pack',type=Path)
    main(ap.parse_args().pack)
