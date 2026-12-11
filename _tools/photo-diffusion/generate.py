#!/usr/bin/env python3
"""Generate private 256px pictures from this run's exported EMA model, offline."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import shutil
import time


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def generate(args):
    result_path = args.run / 'result.json'
    while not result_path.exists():
        if not args.wait:
            raise FileNotFoundError('Training has not exported a result yet.')
        time.sleep(30)
    result = json.loads(result_path.read_text())
    if result['status'] not in ('epochs_complete', 'budget_stop', 'requested_stop', 'verification_stop'):
        raise ValueError('Training did not finish with a usable exported model.')
    if args.count < 1 or args.steps < 1 or args.batch_size < 1:
        raise ValueError('Count, steps and batch size must be positive.')
    seeds = list(range(args.seed, args.seed + args.count))
    folder = args.drive_run / 'generated' / f"step-{result['step']:09d}-seed-{args.seed}-n-{args.count}-ddim-{args.steps}"
    receipt = folder / 'generation.json'
    result_hash = digest(result_path)
    if receipt.exists():
        prior = json.loads(receipt.read_text())
        if prior['result_sha256'] == result_hash and all(
                (folder / name).is_file() and digest(folder / name) == value
                for name, value in prior['files_sha256'].items()):
            print('Already generated and verified:', folder, flush=True)
            return
        raise ValueError('Existing generation differs or is incomplete; choose a new seed.')
    # Keep the waiting process small; load Torch only after training exports its model.
    from PIL import Image
    import torch
    from diffusers import DDPMPipeline, DDIMScheduler
    device = 'cpu' if args.cpu else 'cuda'
    if device == 'cuda' and not torch.cuda.is_available():
        raise RuntimeError('Generation requires a GPU; --cpu is for verification.')
    dtype = torch.float32 if device == 'cpu' else torch.float16
    model_path = args.run / 'model'
    model_hashes = {str(p.relative_to(model_path)): digest(p)
                    for p in sorted(model_path.rglob('*')) if p.is_file()}
    pipe = DDPMPipeline.from_pretrained(model_path, local_files_only=True, torch_dtype=dtype).to(device)
    if pipe.unet.config.sample_size != 256:
        raise ValueError('Expected the trained 256x256 model.')
    sampler = DDIMScheduler.from_config(pipe.scheduler.config)
    sampler.set_timesteps(args.steps, device=device)
    pipe.unet.eval()
    local = args.run / 'generated' / folder.name
    local.mkdir(parents=True, exist_ok=True)
    images = []
    with torch.inference_mode():
        for first in range(0, args.count, args.batch_size):
            x = torch.cat([torch.randn((1, 3, 256, 256), device=device, dtype=dtype,
                generator=torch.Generator(device=device).manual_seed(seed))
                for seed in seeds[first:first + args.batch_size]])
            for timestep in sampler.timesteps:
                predicted = pipe.unet(x, timestep).sample
                x = sampler.step(predicted, timestep, x).prev_sample.to(dtype)
            for offset, array in enumerate(((x.float().clamp(-1, 1) + 1) * 127.5)
                                          .byte().permute(0, 2, 3, 1).cpu().numpy()):
                im = Image.fromarray(array)
                im.save(local / f'seed-{seeds[first + offset]}.png')
                images.append(im)
    cols = min(4, len(images))
    grid = Image.new('RGB', (256 * cols, 256 * ((len(images) + cols - 1) // cols)))
    for i, im in enumerate(images):
        grid.paste(im, (256 * (i % cols), 256 * (i // cols)))
    grid.save(local / 'grid.png')
    files = {p.name: digest(p) for p in sorted(local.glob('*.png'))}
    record = dict(time_utc=datetime.now(timezone.utc).isoformat(), training_status=result['status'],
        step=result['step'], result_sha256=result_hash, model_files_sha256=model_hashes,
        weights='exported EMA', resolution=[256, 256], sampler='DDIM', inference_steps=args.steps,
        seeds=seeds, device=device, precision=str(dtype), torch=torch.__version__,
        files_sha256=files, source='This private trained model; no API or pretrained generator')
    (local / 'generation.json').write_text(json.dumps(record, indent=2) + '\n')
    folder.mkdir(parents=True, exist_ok=True)
    for p in local.iterdir():
        if p.is_file() and p.name != 'generation.json' and local.resolve() != folder.resolve():
            shutil.copy2(p, folder / p.name)
    for name, expected in files.items():
        if digest(folder / name) != expected:
            raise IOError('Generated picture failed Drive checksum verification: ' + name)
    if local.resolve() != folder.resolve():
        shutil.copy2(local / 'generation.json', receipt)
    print('Generated and verified', len(images), 'pictures:', folder, flush=True)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--run', type=Path, required=True)
    ap.add_argument('--drive-run', type=Path, required=True)
    ap.add_argument('--wait', action='store_true', help='Wait for the current session to export result.json.')
    ap.add_argument('--count', type=int, default=16)
    ap.add_argument('--steps', type=int, default=50)
    ap.add_argument('--seed', type=int, default=20261209)
    ap.add_argument('--batch-size', type=int, default=4)
    ap.add_argument('--cpu', action='store_true', help='Verification only.')
    generate(ap.parse_args())
