"""Package the article's explicitly listed code and public receipts."""
import ast
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED


HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1]/'assets/data/photo-lora'
SOURCE = [
    'run.py','launch.py','generate.py','sample_atlas.py','trace_sampler.py','weight_inventory.py',
    'adapter_spectra.py','blog_figures.py','build_atlas.py','library_neighbors.py','run_timeline.py',
    'audit_atlas.py','story_images.py','trace_metrics.py','native_clip.py',
    'sources.lock.json','config.json','requirements-caption.txt',
]
ABOUT = """# What my camera roll taught a diffusion model

This source bundle accompanies the December 11, 2026 article. The original library, captions,
adapter and full training checkpoints belong to the private experiment. The source uses the
recorded 25,002-row contract and the directory structure of that run.

## Read the implementation

1. `photo-diffusion/prepare.py` selects active personal stills and writes oriented, cropped RGB squares.
2. `photo-finetune/caption.py` records the prompt, request handling, budget and durable caption ledger.
   The article copy obtains its account organization from the `OPENAI_ORG_ID` environment variable.
3. `photo-finetune/launch.py` stages the jobs. `run.py` pins upstream code, caches frozen features,
   configures the optimizer, records updates and restores the full state on interruption.
   The output-free Colab training notebook includes the installation, Drive mount, compute-unit
   settings and custom prompt cell. Its captioner uses the same portable organization setting.
4. `generate.py` produces the initial sixteen or accepts a custom prompt. `sample_atlas.py` encodes
   256 prompts and renders eight seeds per prompt. `trace_sampler.py` decodes thirteen states for
   both base and adapted runs. Use each script's `--help` for its input paths.
5. `audit_atlas.py` verifies every original PNG. `build_atlas.py` turns the gallery export into
   browser images, evaluates prompt retrieval and partitions the image embedding variance.
   `library_neighbors.py` performs the full-library comparison privately. `adapter_spectra.py`
   computes each update's singular values using the exact trained weight factors.

`receipts/` contains the package versions recorded on Colab, the training result and the sampling
contract. The blog also provides the sample-level CSV and the numeric data behind its charts.
The public weight inventory can be regenerated independently with `weight_inventory.py` and a
network connection to Hugging Face. Rendering an exact image requires the same private adapter.
"""


def main():
    run = HERE/'private/drive-reads/run-spec'
    atlas = HERE/'private/atlas/manifest.json'
    sources = {f'photo-finetune/{name}':(HERE/name).read_bytes() for name in SOURCE}
    caption, replacements = re.subn(r"(?m)^PERSONAL_ORG = 'org-[^']+'$",
                                    "PERSONAL_ORG = os.environ.get('OPENAI_ORG_ID')",
                                    (HERE/'caption.py').read_text())
    assert replacements == 1
    sources['photo-finetune/caption.py'] = caption.encode()
    notebook_name = 'PhotoLibrary_Ming02_LoRA_256.ipynb'
    notebook = json.loads((HERE/notebook_name).read_text())
    for cell in notebook['cells']:
        assert not cell.get('outputs')
        code = ''.join(cell['source'])
        if code.startswith('BUNDLE='):
            first_line, instructions = code.split('\n',1)
            embedded = ast.literal_eval(ast.parse(first_line).body[0].value)
            embedded['caption.py'] = caption
            cell['source'] = ('BUNDLE='+repr(embedded)+'\n'+instructions).splitlines(keepends=True)
    sources['photo-finetune/'+notebook_name] = json.dumps(notebook,indent=1).encode()
    for name in ['prepare.py','train.py','config.json']:
        sources['photo-diffusion/'+name] = (HERE.parent/'photo-diffusion'/name).read_bytes()
    for name in ['critical-package-versions.json','training-result.json','cache-size.json']:
        sources['receipts/'+name] = (run/name).read_bytes()
    sources['receipts/sampling-manifest.json'] = atlas.read_bytes()
    for name in ['measurements.json','spectra.json','weights.json','timeline.json','atlas.json',
                 'neighbors.json','audit.json','trace-analysis.json','compression.json','samples.csv']:
        file = PUBLIC/name
        if file.is_file():
            sources['results/'+name] = file.read_bytes()
    sources['README.md'] = ABOUT.encode()
    for name, contents in sources.items():
        if re.search(rb'org-[A-Za-z0-9]{12,}|sk-[A-Za-z0-9_-]{16,}|/Users/[^/ ]+/',contents):
            raise ValueError('Review identifiers in '+name)
    with ZipFile(PUBLIC/'methods.zip','w',compression=ZIP_DEFLATED) as bundle:
        for name, content in sorted(sources.items()):
            bundle.writestr(name,content)
    print(len(sources),'files in methods.zip')


if __name__ == '__main__':
    main()
