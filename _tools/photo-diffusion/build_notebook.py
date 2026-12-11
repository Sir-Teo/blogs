#!/usr/bin/env python3
"""Build a self-contained Colab notebook; embeds code/config, never photos or credentials."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def main():
    bundle = {name: (ROOT / name).read_text() for name in ('train.py', 'generate.py', 'config.json', 'requirements.txt')}
    receipt = json.loads((ROOT / 'private/archive.json').read_text())
    cells = []
    def md(text):
        cells.append(dict(cell_type='markdown', metadata={}, source=text.splitlines(keepends=True)))
    def code(text):
        cells.append(dict(cell_type='code', metadata={}, source=text.splitlines(keepends=True),
                          execution_count=None, outputs=[]))
    md('''# Full photo library · diffusion from scratch · 256×256

Every active personal photo in the captured catalog participates in training, including duplicates
and screenshots. No pretrained image generator, text encoder, API key, or paid API is used.
The source images are cached Apple rendered previews, center-cropped and resized to 256×256.

Select **Runtime → Change runtime type → GPU**. Run all cells. Enter the **current CU/hour rate**
and **remaining CU balance** displayed by Colab when prompted. This notebook does not buy compute.
Training targets 100 epochs, with an earlier checkpointed stop when its estimated CU allowance is
reached. Budget stops and interrupted sessions are not reported as finished training.

All training metrics, per-image exposures/losses, source manifests, exact code, environment,
sample images, denoising GIFs, full checkpoints and final model go to your private Drive folder.
It uses all images for training: the fixed noise monitor is **in-sample**, not held-out validation.

Colab may interrupt long sessions. Re-run this notebook to continue from the last verified checkpoint.
Cross-GPU floating-point execution may differ even with recorded RNG states.
''')
    code('''from google.colab import drive
drive.mount('/content/drive')
from pathlib import Path
import json, hashlib, os, sys, subprocess, shutil, tarfile, datetime
DRIVE_FOLDER = Path('/content/drive/MyDrive/PhotoDiffusion256')
assert (DRIVE_FOLDER / 'photos-256.tar').is_file(), f'Upload photos-256.tar into {DRIVE_FOLDER}'
WORK = Path('/content/photo-diffusion')
WORK.mkdir(exist_ok=True)
''')
    code('BUNDLE = ' + repr(bundle) + '''
for name, contents in BUNDLE.items():
    (WORK / name).write_text(contents)
subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-q', '-r', str(WORK / 'requirements.txt')])
import torch
assert torch.cuda.is_available(), 'Select a GPU runtime before starting.'
print('GPU:', torch.cuda.get_device_name(), '| torch:', torch.__version__)
''')
    md('''## Verify and extract the complete dataset

The archive checksum is bound to the captured dataset. Every prepared image is also checked before
training. Copy and extraction occur on the VM disk; only records/checkpoints are written to Drive.
''')
    code('RECEIPT = ' + repr(receipt) + '''
def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(2**20), b''):
            h.update(block)
    return h.hexdigest()
archive = WORK / RECEIPT['file']
shutil.copy2(DRIVE_FOLDER / RECEIPT['file'], archive)
assert archive.stat().st_size == RECEIPT['bytes']
assert sha256(archive) == RECEIPT['sha256'], 'Archive checksum mismatch'
with tarfile.open(archive) as tar:
    for member in tar.getmembers():
        target = (WORK / member.name).resolve()
        assert target.is_relative_to(WORK.resolve()) and not member.issym() and not member.islnk()
    tar.extractall(WORK)
summary = json.loads((WORK / 'dataset/summary.json').read_text())
assert summary['failed_count'] == 0 and summary['exported_count'] == summary['catalog_count']
print(json.dumps(summary, indent=2))
''')
    md('''## Record the existing compute allowance

Use the actual CU/hour rate shown for this session. Reserve at least 5 units for sampling/checkpoint
overhead. Accounting is an **estimate**, not access to Google's billing meter; no automatic top-ups
or purchases occur. Notebook installation/extraction also consume resources, so enter the balance
after setup. For a resumed run, the new available balance is added to the previously recorded usage.
''')
    code('''cfg = json.loads((WORK / 'config.json').read_text())
rate = float(input('Current Colab compute units per hour: '))
remaining = float(input('Remaining existing compute units (maximum 200): '))
assert rate > 0 and 5 < remaining <= 200
RUN_NAME = 'full-library-ddpm-256'
REMOTE_RUN = DRIVE_FOLDER / 'runs' / RUN_NAME
LOCAL_RUN = WORK / 'runs' / RUN_NAME
REMOTE_RUN.mkdir(parents=True, exist_ok=True)
LOCAL_RUN.mkdir(parents=True, exist_ok=True)
resume = (REMOTE_RUN / 'latest-checkpoint.json').exists()
previous = json.loads((REMOTE_RUN / 'latest-checkpoint.json').read_text()) if resume else None
prior_units = previous['progress']['estimated_compute_units'] if previous else 0
cfg['compute_units_per_hour'] = rate
cfg['compute_unit_budget'] = prior_units + remaining
cfg['compute_unit_reserve'] = max(5, rate * 0.5)
assert remaining > cfg['compute_unit_reserve']
# On a fresh VM, restore the originally recorded training config before resuming.
if resume:
    old_cfg = json.loads((REMOTE_RUN / 'config.json').read_text())
    for key in cfg:
        if key not in ('compute_units_per_hour', 'compute_unit_budget', 'compute_unit_reserve'):
            assert cfg[key] == old_cfg[key], f'Training config changed: {key}'
(WORK / 'runtime-config.json').write_text(json.dumps(cfg, indent=2))
session = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S')
receipt = dict(session_utc=session, starting_balance=remaining, units_per_hour=rate,
               reserve=cfg['compute_unit_reserve'], prior_estimated_units=prior_units,
               accounting='Entered from Colab resources panel; no purchase or top-up')
(REMOTE_RUN / f'compute-receipt-{session}.json').write_text(json.dumps(receipt, indent=2))
shutil.copy2(WORK / 'requirements.txt', REMOTE_RUN / 'requirements.txt')
print('RESUME' if resume else 'NEW RUN', '| photos:', summary['exported_count'], '| resolution: 256×256')
print('At least', cfg['compute_unit_reserve'], 'CU reserved; stop before existing allowance is exhausted.')
''')
    md('''## Train on the full library

Default effective batch: 32 images, accumulated from batches of 4. On an out-of-memory error,
reduce the physical batch and increase accumulation to preserve the effective batch **before a new
run**. A resumed run intentionally rejects changed training configuration.

Records sync to Drive roughly every minute and every checkpoint. Each checkpoint remains on Drive;
leave adequate Drive space. A hard VM termination can lose records since the last sync and updates
since the last full checkpoint. Colab limits still apply independently of the CU allowance.
''')
    code('''command = [sys.executable, '-u', str(WORK / 'train.py'),
    '--config', str(WORK / 'runtime-config.json'), '--data', str(WORK / 'dataset'),
    '--output', str(LOCAL_RUN), '--drive-output', str(REMOTE_RUN)]
if resume:
    command.append('--resume')
console_path = LOCAL_RUN / f'console-{session}.log'
with open(console_path, 'a', buffering=1) as log:
    process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                               text=True, bufsize=1)
    try:
        for line in process.stdout:
            print(line, end='')
            log.write(line)
        return_code = process.wait()
    except KeyboardInterrupt:
        process.send_signal(__import__('signal').SIGTERM)
        for line in process.stdout:
            print(line, end=''); log.write(line)
        return_code = process.wait()
shutil.copy2(console_path, REMOTE_RUN / console_path.name)
if return_code:
    raise RuntimeError(f'Training exited with code {return_code}; inspect failure records and console log.')
print((REMOTE_RUN / 'result.json').read_text())
# Uses the reserved compute to generate fresh pictures after a normal or budget stop.
subprocess.check_call([sys.executable, '-u', str(WORK / 'generate.py'),
    '--run', str(LOCAL_RUN), '--drive-run', str(REMOTE_RUN)])
''')
    md('## Inspect recorded samples and metrics')
    code('''from IPython.display import display
from PIL import Image
for grid in sorted((LOCAL_RUN / 'samples').glob('*/grid.png'))[-5:]:
    print(grid.parent.name)
    display(Image.open(grid))
for grid in sorted((REMOTE_RUN / 'generated').glob('*/grid.png'))[-1:]:
    print('Fresh pictures from exported EMA model:', grid)
    display(Image.open(grid))
print('All durable records:', REMOTE_RUN)
# Optional: enter the ending balance from Colab for actual charged-unit reconciliation.
ending_balance = input('Ending CU balance (optional; Enter to skip): ').strip()
if ending_balance:
    receipt['ending_balance'] = float(ending_balance)
    receipt['actual_units_consumed_this_session'] = remaining - float(ending_balance)
    (REMOTE_RUN / f'compute-receipt-{session}.json').write_text(json.dumps(receipt, indent=2))
''')
    md('''## Sources

- [Diffusers: training from scratch](https://huggingface.co/docs/diffusers/tutorials/basic_training)
- [Unconditional training](https://huggingface.co/docs/diffusers/training/unconditional_training)
- [Checkpoint state](https://huggingface.co/docs/accelerate/usage_guides/checkpoint)
- [DDIM sampling](https://huggingface.co/docs/diffusers/api/schedulers/ddim)
- [Colab resources and Drive guidance](https://research.google.com/colaboratory/faq.html)
''')
    notebook = dict(nbformat=4, nbformat_minor=5, metadata=dict(
        accelerator='GPU', kernelspec=dict(name='python3', display_name='Python 3'),
        colab=dict(name='FullPhotoLibrary256.ipynb', provenance=[])), cells=cells)
    target = ROOT / 'FullPhotoLibrary256.ipynb'
    # Stable cell IDs make the generated notebook valid nbformat 4.5.
    for i, cell in enumerate(cells):
        cell['id'] = f'photo-diffusion-{i:03d}'
    target.write_text(json.dumps(notebook, indent=1) + '\n')
    print(target)


if __name__ == '__main__':
    main()
