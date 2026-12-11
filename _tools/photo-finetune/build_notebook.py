#!/usr/bin/env python3
"""Build a separate self-contained Colab notebook; includes code, never keys or photos."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent


def main():
    names=['run.py','generate.py','caption.py','launch.py','config.json','sources.lock.json',
           'dataset-receipt.json','requirements-caption.txt','README.md']
    bundle={n:(ROOT/n).read_text() for n in names}
    cells=[]
    def md(s):cells.append(dict(cell_type='markdown',metadata={},source=s.splitlines(keepends=True)))
    def code(s):cells.append(dict(cell_type='code',metadata={},source=s.splitlines(keepends=True),execution_count=None,outputs=[]))
    md('''# Photo library · Ming 0.2 pretrained LoRA · 256×256

This is a **new experiment**. It fine-tunes `inclusionAI/Ming-Image-0.2-Design` using captions from
**GPT‑6.1 Terra**, then accepts a text prompt and generates pictures. It does not resume the old
unconditional DDPM. Every one of the 25,002 prepared library photos participates.

The model and official DiffSynth training code are pinned to immutable revisions in `sources.lock.json`.
Rank 32, automatic official LoRA targets, learning rate 1e-4, AdamW, five-step warm-up,
gradient checkpointing and the official flow-matching loss follow the Ming recipe.
User/dataset adaptations are explicit: native **256×256** instead of the 1024-pixel example,
one dataset repeat instead of repeating the small example 50 times, full-state checkpointing,
and NF4 for the **frozen text encoder**. The image transformer stays BF16. These are adaptations
of documented APIs, not a claim that the example command was copied unchanged.

## Execution order

1. Run setup and dataset verification on a **CPU runtime**.
2. Finish Terra captioning using the authorized local environment key and included API credit; no API key is stored here.
3. Use an **A100**, **G4**, or **L4** that passes the hardware check. Run a hardware pilot on a new GPU type before committing the full run.
4. Cache frozen encoder/latent outputs once, then train/resume the LoRA.
5. Generate 16 pictures, or enter your own prompt in the final cell.

Five epochs are the recipe's target; the existing Colab allowance can stop the run earlier.
The notebook never buys or tops up credit. It retains a five-unit reserve for checkpointing/sampling.
Colab may assign a different GPU than requested. Compare measured throughput and compute units per hour.

The first hardware pilot ran on Colab's assigned L4, completing eight preprocessing records and
eight LoRA updates. Production preprocessing can begin with completed caption shards. The launcher
checks full coverage before starting the five-epoch training job.

**Dataset source:** cached Apple rendered previews, center-cropped to RGB 256×256; 89 images were
upscaled. All photos, screenshots, hidden photos and duplicates remain. No held-out evaluation set.
Image quality cannot be established from training loss alone.
''')
    code('''from google.colab import drive
drive.mount('/content/drive')
from pathlib import Path
import json, hashlib, shutil, subprocess, sys, datetime, tarfile, os
HANDOFF=Path('/content/drive/MyDrive/PhotoFineTune256')
SOURCE=Path('/content/drive/MyDrive/PhotoDiffusion256')
WORK=Path('/content/photo-finetune')
WORK.mkdir(exist_ok=True); HANDOFF.mkdir(exist_ok=True)
REMOTE=HANDOFF/'runs/ming-photo-library-lora-256'
LOCAL=WORK/'run'
REMOTE.mkdir(parents=True,exist_ok=True); LOCAL.mkdir(parents=True,exist_ok=True)
for name in ('launch-status.json', 'cache-status.json', 'latest-checkpoint.json', 'training-result.json'):
    receipt=REMOTE/name
    if receipt.exists():
        result=json.loads(receipt.read_text())
        print(name, result.get('status', result.get('progress', result)))
''')
    code('BUNDLE='+repr(bundle)+'''
for name,contents in BUNDLE.items():(WORK/name).write_text(contents)
LOCK=json.loads((WORK/'sources.lock.json').read_text())
REPO=WORK/'DiffSynth-Studio'
if not (REPO/'.git').exists():
    subprocess.check_call(['git','clone','--filter=blob:none','--no-checkout',
        'https://github.com/modelscope/DiffSynth-Studio.git',str(REPO)])
subprocess.check_call(['git','-C',str(REPO),'fetch','--depth','1','origin',LOCK['diffsynth']['sha']])
subprocess.check_call(['git','-C',str(REPO),'checkout','--detach',LOCK['diffsynth']['sha']])
def sha(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda:f.read(2**20),b''):h.update(b)
    return h.hexdigest()
for name,expected in LOCK['official_sources'].items():assert sha(REPO/name)==expected,name
# Official editable install with its documented quantization/logging extras.
subprocess.check_call([sys.executable,'-m','pip','install','-q','-e',str(REPO)+'[quant,logger]'])
if (REMOTE/'critical-package-versions.json').exists():
    versions=json.loads((REMOTE/'critical-package-versions.json').read_text())
    subprocess.check_call([sys.executable,'-m','pip','install','-q',
        *[name+'=='+v for name,v in versions.items() if name!='diffsynth']])
for name in ('sources.lock.json','config.json','dataset-receipt.json','README.md','run.py','generate.py'):
    shutil.copy2(WORK/name,REMOTE/name)
print('Pinned official source:',LOCK['diffsynth']['sha'])
''')
    md('''## Verify the complete 256×256 dataset

Reuses the existing private Drive archive; there is no new upload of original photos.
The archive and all per-image hashes are checked. Failed or missing photos are never silently skipped.
''')
    code('''RECEIPT=json.loads((WORK/'dataset-receipt.json').read_text())
ARCHIVE=WORK/'photos-256.tar'
if not ARCHIVE.exists() or sha(ARCHIVE)!=RECEIPT['sha256']:
    shutil.copy2(SOURCE/RECEIPT['file'],ARCHIVE)
assert ARCHIVE.stat().st_size==RECEIPT['bytes'] and sha(ARCHIVE)==RECEIPT['sha256']
if not (WORK/'dataset/manifest.jsonl').exists():
    with tarfile.open(ARCHIVE) as tar:
        for member in tar.getmembers():
            assert (WORK/member.name).resolve().is_relative_to(WORK.resolve())
            assert member.isfile() or member.isdir()
        tar.extractall(WORK)
DATA=WORK/'dataset'
summary=json.loads((DATA/'summary.json').read_text())
assert summary['exported_count']==summary['catalog_count']==25002
assert sha(DATA/'manifest.jsonl')==summary['manifest_sha256']
print('All',summary['catalog_count'],'prepared photos available at 256×256.')
''')
    md('''## GPT‑6.1 Terra captions

The companion `caption.py` runs locally against the prepared dataset with the authorized existing environment API key in Personal.
It uses `gpt-6.1-terra`, image inputs and `store=False`, counts input tokens before each generation,
reserves worst-case token costs in a durable ledger, disables hidden retries, and caps this job at
**70 USD of the issued 82 USD grant**. Unknown request outcomes retain their reservations.

Successful captions survive restarts. A complete `metadata.json` is produced only after all 25,002
photos have valid captions. Copy `metadata.json`, `captions.jsonl` and `caption-config.json` into
this notebook's `PhotoFineTune256/captions/` Drive folder. Codex handles this after the local captioning job completes.
No API credential is embedded in this notebook, included in the bundle, or uploaded to Drive.
''')
    code('''CAPTIONS=HANDOFF/'captions'
assert (CAPTIONS/'metadata.json').is_file(), 'Terra captioning is pending.'
metadata=json.loads((CAPTIONS/'metadata.json').read_text())
assert len(metadata)==25002 and len({r['photo_id'] for r in metadata})==25002
assert all(r['prompt'].startswith('teophoto, ') for r in metadata)
shutil.copy2(CAPTIONS/'metadata.json',WORK/'metadata.json')
print('Complete caption coverage:',len(metadata))
''')
    md('''## Hardware and model-size check

Select a tested GPU from Colab's available runtimes. After switching runtimes, rerun setup and verification.
The generator has about 6B parameters; the separate frozen multimodal text encoder makes the
complete BF16 package much larger. The documented split-training and NF4 paths keep the frozen
encoder out of the training stage. The first cache item measures the actual cache-space requirement.
Run a pilot to measure peak memory and throughput before committing the full budget.
''')
    code('''sys.path.insert(0,str(WORK))
from run import gpu_profile
name, memory=gpu_profile()
print(name,round(memory,1),'GiB')
from huggingface_hub import snapshot_download
WEIGHTS=Path(snapshot_download(LOCK['model']['repo_id'],revision=LOCK['model']['sha'],
    allow_patterns=['*.json','*.md','LICENSE*','transformer/*','vae/*','mllm/*','connector/*','mlp/*']))
print('Official model revision:',LOCK['model']['sha'])
''')
    md('''## Record the existing allowance and run each stage

Enter the current resource-panel balance after setup and the measured CU/hour rate once per session.
The notebook deducts estimated elapsed usage between stages and reserves five units for the last save and samples.
Full state includes LoRA parameters, optimizer, scheduler, random states and epoch position.
The immutable base model is restored from its pinned snapshot instead of copied into every checkpoint.
Drive checkpoints are published only after every file has passed a checksum check.
''')
    code('''import time
rate=float(input('Current Colab CU/hour: '))
starting_balance=min(200.,float(input('Current remaining existing CU balance: ')))
session_start=time.monotonic()
assert rate>0 and starting_balance>5
def run_stage(stage):
    balance=starting_balance - rate*(time.monotonic()-session_start)/3600
    assert 5<balance<=200, 'Existing compute-unit allowance reached.'
    command=[sys.executable,'-u',str(WORK/'run.py'),stage,
        '--repo',str(REPO),'--weights',str(WEIGHTS),'--lock',str(WORK/'sources.lock.json'),
        '--config',str(WORK/'config.json'),'--data',str(DATA),'--metadata',str(WORK/'metadata.json'),
        '--output',str(LOCAL),'--drive-output',str(REMOTE),
        '--rate',str(rate),'--remaining-units',str(balance)]
    stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S')
    log_path=REMOTE/f'console-{stage}-{stamp}.log'
    with log_path.open('a',buffering=1) as log:
        process=subprocess.Popen(command,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1)
        try:
            for line in process.stdout:
                log.write(line)
                if line.startswith('{"time_utc"'):
                    record=json.loads(line)
                    if record['event']=='cached' or (record['event']=='update' and record['step']%100):
                        continue
                print(line,end='')
            result=process.wait()
        except KeyboardInterrupt:
            process.send_signal(__import__('signal').SIGTERM)
            for line in process.stdout:print(line,end='');log.write(line)
            result=process.wait()
    if result:raise RuntimeError(f'{stage} failed; inspect {log_path}')
''')
    md('''## Stage 1 — official frozen preprocessing, once per photo

Resumes from verified shards of 64 input records. The resident frozen text encoder uses documented NF4;
the DiT is omitted because this stage never calls it. The official `sft:data_process` forward computes
the caption embeddings and VAE latents. This documented split feature is marked experimental upstream.
After all 25,002 photos are cached, this cell skips encoder loading on resume. The training stage
still validates the cache receipts and shard checksums before it loads the transformer.
''')
    code('''from launch import read_cache_status, cache_is_complete
if not cache_is_complete(read_cache_status(REMOTE)):
    run_stage('cache')
assert cache_is_complete(read_cache_status(REMOTE)), 'Resume caching before training.'
print('The full-library cache is ready for training checks.')
''')
    md('''## Stage 2 — pretrained LoRA training, or full-state resume

The official `MingImageTrainingModule` implements LoRA, flow matching, noise/timesteps and gradients.
The runner adds deterministic full-library ordering, budget stops, loss/image/timestep records and
the documented Accelerate save/load state hooks. A fresh VM automatically restores its latest verified
checkpoint. A hard VM termination can replay updates since the last checkpoint (up to ~20 minutes).

The plan targets five epochs with one repeat of the full dataset. A budget stop is labelled as such,
with the exact number of completed updates. Use the observed update times to estimate the remaining time.
''')
    code('''run_stage('train')
print((REMOTE/'training-result.json').read_text())
''')
    md('''## Generate 16 pictures after training stops

Uses your trained adapter, the pinned official base model, and the official Ming inference defaults:
12 steps and CFG 1.0. Output size remains your requested native 256×256. Prompt and seed receipts
are saved with the PNGs. This step uses the reserved Colab allowance and no image-generation API.
''')
    code('''stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S')
GENERATED=REMOTE/'generated'/stamp
subprocess.check_call([sys.executable,'-u',str(WORK/'generate.py'),
    '--weights',str(WEIGHTS),'--lock',str(WORK/'sources.lock.json'),
    '--adapter',str(REMOTE/'adapter.safetensors'),'--output',str(GENERATED)])
from IPython.display import display
from PIL import Image
display(Image.open(GENERATED/'grid.png'))
''')
    md('## Enter your own prompt')
    code('''prompt=input('Describe the picture you want: ').strip()
assert prompt
if not prompt.startswith('teophoto'):prompt='teophoto, '+prompt
custom=REMOTE/'generated'/datetime.datetime.now(datetime.timezone.utc).strftime('prompt-%Y%m%dT%H%M%S')
subprocess.check_call([sys.executable,'-u',str(WORK/'generate.py'),
    '--weights',str(WEIGHTS),'--lock',str(WORK/'sources.lock.json'),
    '--adapter',str(REMOTE/'adapter.safetensors'),'--output',str(custom),'--prompt',prompt])
display(Image.open(custom/'grid.png'))
''')
    md('''## Official sources and exact revisions

- [Model card and license](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design)
- [Official Ming training and inference guide](https://diffsynth-studio-doc.readthedocs.io/en/latest/Model_Details/Ming-Image.html)
- [Official two-stage split training](https://diffsynth-studio-doc.readthedocs.io/en/latest/Training/Split_Training.html)
- [Accelerate full-state checkpoints](https://huggingface.co/docs/accelerate/usage_guides/checkpoint)
- [GPT‑6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra)
- [Official image-input token counting](https://developers.openai.com/api/docs/guides/token-counting)

The exact model/source commits and hashes are embedded in `sources.lock.json`. The current
Artificial Analysis board favors Ming among downloadable open-weight entries; leaderboard rank
does not by itself establish personal-photo likeness or fine-tuning quality.
''')
    for i,c in enumerate(cells):c['id']=f'photo-finetune-{i:03d}'
    notebook=dict(nbformat=4,nbformat_minor=5,cells=cells,metadata=dict(
        kernelspec=dict(name='python3',display_name='Python 3'),
        colab=dict(name='PhotoLibrary_Ming02_LoRA_256.ipynb',provenance=[])))
    target=ROOT/'PhotoLibrary_Ming02_LoRA_256.ipynb'
    target.write_text(json.dumps(notebook,indent=1)+'\n')
    print(target)


if __name__=='__main__':main()
