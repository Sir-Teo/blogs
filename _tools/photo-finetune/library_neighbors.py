"""Compare gallery images with the prepared training crops without exporting private photos."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor


HERE = Path(__file__).resolve().parent
DATA = HERE.parent / 'photo-diffusion/private/dataset'
CACHE = HERE / 'private/clip-neighbors'
PUBLIC = HERE.parents[1] / 'assets/data/photo-lora'
MODEL = 'openai/clip-vit-base-patch32'
REVISION = '3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268'


def prepare_library():
    manifest = (DATA / 'manifest.jsonl').read_bytes()
    records = [json.loads(line) for line in manifest.splitlines()]
    CACHE.mkdir(parents=True, exist_ok=True)
    contract = dict(manifest=sha256(manifest).hexdigest(), model=MODEL, revision=REVISION,
                    crops=len(records), batch=64, torch=torch.__version__)
    identity = CACHE / 'contract.json'
    if identity.exists() and json.loads(identity.read_text()) != contract:
        raise ValueError('Library crop or embedding configuration changed.')
    identity.write_text(json.dumps(contract))
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    model = CLIPModel.from_pretrained(MODEL, revision=REVISION, local_files_only=True).eval().to(device)
    processor = CLIPProcessor.from_pretrained(MODEL, revision=REVISION, local_files_only=True)
    with torch.inference_mode():
        for start in range(0, len(records), contract['batch']):
            part = CACHE / f'crop-{start:05d}.npy'
            if part.exists():
                continue
            images = []
            for record in records[start:start + contract['batch']]:
                with Image.open(DATA / record['file']) as image:
                    images.append(image.convert('RGB'))
            pixels = processor(images=images, return_tensors='pt').pixel_values.to(device)
            values = torch.nn.functional.normalize(model.get_image_features(pixel_values=pixels))
            with part.with_suffix('.partial').open('wb') as file:
                np.save(file, values.cpu().numpy())
            part.with_suffix('.partial').replace(part)
            if start % 2048 == 0:
                print(f'Encoded {start + len(images):,} / {len(records):,} training crops.', flush=True)


def nearest_distinct(library, records):
    cached = CACHE / 'distinct-neighbor-scores.npy'
    if cached.exists():
        values = np.load(cached)
        assert values.shape == (len(records),)
        return values
    pixel_groups = np.array([r['pixel_sha256'] for r in records])
    _, groups = np.unique(pixel_groups, return_inverse=True)
    best = []
    for start in range(0, len(records), 192):
        subset = slice(start, start + 192)
        similarity = library[subset] @ library.T
        similarity[groups[subset, None] == groups[None, :]] = -np.inf
        best.extend(similarity.max(axis=1))
    result = np.array(best)
    with cached.with_suffix('.partial').open('wb') as file:
        np.save(file, result)
    cached.with_suffix('.partial').replace(cached)
    return result


def report(gallery_path):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt

    records = [json.loads(line) for line in (DATA / 'manifest.jsonl').read_text().splitlines()]
    library = np.concatenate([np.load(p) for p in sorted(CACHE.glob('crop-*.npy'))])
    gallery = np.load(gallery_path)
    assert library.shape == (len(records), 512) and gallery.shape == (2048, 512)
    reference = nearest_distinct(library, records)
    nearest = []
    for start in range(0, len(gallery), 192):
        scores = gallery[start:start + 192] @ library.T
        nearest.extend(scores.max(axis=1))
    nearest = np.array(nearest)
    def quantiles(values):
        return {str(q): round(float(np.percentile(values, q)), 5) for q in [10, 50, 90, 95, 99, 100]}
    summary = dict(encoder=MODEL, revision=REVISION, library=len(records), gallery=len(gallery),
                   training_to_distinct_training=quantiles(reference),
                   gallery_to_training=quantiles(nearest), gallery_cosines=nearest.round(5).tolist())
    (PUBLIC / 'neighbors.json').write_text(json.dumps(summary, separators=(',', ':')))
    plt.rcParams.update({'svg.fonttype':'none', 'svg.hashsalt':'photo-neighbors', 'font.size':10})
    fig, ax = plt.subplots(figsize=(8.8, 3.6), layout='constrained')
    for values, color, label in [(reference, '#ad6639', 'Training crop → other, pixel-distinct crop'),
                                 (nearest, '#236b5b', 'Generated image → training crop')]:
        sorted_values = np.sort(values)
        ax.plot(sorted_values, 100*np.arange(1, len(values)+1)/len(values),
                color=color, lw=2.3, label=f'{label}  (median {np.median(values):.3f})')
    ax.set(xlabel='Cosine similarity to the nearest training crop',
           ylabel='Cumulative share of images (%)', ylim=(-1, 101))
    ax.spines[['right','top']].set_visible(False)
    ax.legend(frameon=False, loc='upper left')
    fig.savefig(PUBLIC/'neighbors.svg', bbox_inches='tight', metadata={'Date':None})
    plt.close(fig)
    print({k:v for k,v in summary.items() if k != 'gallery_cosines'}, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--gallery-embeddings', type=Path)
    args = parser.parse_args()
    if args.gallery_embeddings:
        report(args.gallery_embeddings)
    else:
        prepare_library()
