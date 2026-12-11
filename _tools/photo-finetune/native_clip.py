"""Measure how the gallery's WebP compression affects CLIP predictions on the original PNGs."""
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image
import torch
from transformers import CLIPModel, CLIPProcessor


HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1]/'assets/data/photo-lora'
CACHE = HERE/'private/clip-neighbors'


def measure():
    data = json.loads((PUBLIC/'atlas.json').read_text())
    spec = json.loads((HERE/'private/atlas/manifest.json').read_text())
    assert data['adapter_sha256'] == spec['adapter_sha256']
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    args = dict(revision=data['revision'],local_files_only=True)
    encoder = CLIPModel.from_pretrained(data['model'],**args).eval().to(device)
    processor = CLIPProcessor.from_pretrained(data['model'],**args)
    subjects = [row['scene'] for row in data['prompts'][::4]]
    images, vectors = [], []
    with torch.inference_mode():
        tokens = processor(text=['a photograph of '+subject for subject in subjects],return_tensors='pt',padding=True)
        texts = torch.nn.functional.normalize(encoder.get_text_features(**tokens.to(device))).cpu().numpy()
        for prompt in range(256):
            with ZipFile(HERE/'private/atlas/parts'/f'p{prompt:03d}.zip') as archive:
                for seed in data['seeds']:
                    with Image.open(BytesIO(archive.read(f'seed-{seed}.png'))) as image:
                        images.append(image.convert('RGB'))
            if len(images) == 32:
                pixels = processor(images=images,return_tensors='pt').pixel_values.to(device)
                features = torch.nn.functional.normalize(encoder.get_image_features(pixel_values=pixels))
                vectors.append(features.cpu().numpy())
                images.clear()
    original = np.concatenate(vectors)
    preview = np.load(CACHE/'gallery.npy')
    assert original.shape == preview.shape == (2048,512)
    np.save(CACHE/'native-gallery.npy',original)
    ranks = np.argsort(-(original @ texts.T),axis=1)
    target = np.repeat(np.arange(64),32)
    rank = np.argmax(ranks == target[:,None],axis=1)+1
    preview_tops = np.array([p[3] for p in data['points']])
    result = dict(samples=len(original),top1=int((rank==1).sum()),top5=int((rank<=5).sum()),
                  changed_first_choice=int((preview_tops!=ranks[:,0]).sum()),
                  median_paired_cosine=round(float(np.median(np.sum(original*preview,axis=1))),6))
    (PUBLIC/'compression.json').write_text(json.dumps(result,indent=2)+'\n')
    print('PNG versus gallery',result)


if __name__=='__main__':
    measure()
