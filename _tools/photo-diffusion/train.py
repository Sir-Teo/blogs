#!/usr/bin/env python3
"""Single-GPU, from-scratch DDPM with full-library coverage and durable experiment records."""
import argparse
import contextlib
from datetime import datetime, timezone
import gzip
import hashlib
import json
import math
import os
from pathlib import Path
import platform
import random
import shutil
import signal
import subprocess
import sys
import time
import traceback

import numpy as np
from PIL import Image
import torch
import torch.nn.functional as F
from torch.utils.data import DataLoader, Dataset
from torch.utils.tensorboard import SummaryWriter
from diffusers import UNet2DModel, DDPMScheduler, DDIMScheduler
from diffusers.training_utils import EMAModel


def utc():
    return datetime.now(timezone.utc).isoformat()


def digest(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(2 ** 20), b''):
            h.update(block)
    return h.hexdigest()


def write_json(path, value):
    tmp = path.with_name(path.name + '.partial')
    tmp.write_text(json.dumps(value, indent=2, default=str) + '\n')
    os.replace(tmp, path)


class Photos(Dataset):
    def __init__(self, root):
        self.root = root
        self.rows = [json.loads(line) for line in (root / 'manifest.jsonl').read_text().splitlines()]
        if not self.rows or any(r['status'] != 'ok' for r in self.rows):
            raise ValueError('Manifest must contain every catalog photo with status=ok.')
        summary = json.loads((root / 'summary.json').read_text())
        if len(self.rows) != summary['catalog_count']:
            raise ValueError('Manifest does not cover the full catalog.')
        if digest(root / 'manifest.jsonl') != summary['manifest_sha256']:
            raise ValueError('Manifest checksum mismatch.')
        self.summary = summary

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, index):
        row = self.rows[index]
        path = (self.root / row['file']).resolve()
        if not path.is_relative_to(self.root.resolve()):
            raise ValueError('Image path escapes dataset directory.')
        with Image.open(path) as im:
            if im.size != (256, 256) or im.mode != 'RGB':
                raise ValueError('Expected prepared RGB 256x256 image: ' + row['id'])
            arr = np.array(im, dtype=np.float32, copy=True)
        return torch.from_numpy(arr).permute(2, 0, 1) / 127.5 - 1, row['id']


class Recorder:
    def __init__(self, local, remote):
        self.local, self.remote = local, remote
        local.mkdir(parents=True, exist_ok=True)
        remote.mkdir(parents=True, exist_ok=True)
        self.session = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S')
        self.events = open(local / ('events-' + self.session + '.jsonl'), 'a', buffering=1)
        self.metrics = open(local / ('metrics-' + self.session + '.jsonl'), 'a', buffering=1)
        self.exposures = gzip.open(local / ('exposures-' + self.session + '.jsonl.gz'), 'at')
        self.writer = SummaryWriter(str(local / 'tensorboard' / self.session))
        self.last_sync = time.monotonic()

    def event(self, kind, **data):
        row = {'time_utc': utc(), 'event': kind, **data}
        self.events.write(json.dumps(row, default=str) + '\n')
        print(json.dumps(row, default=str), flush=True)

    def sync(self):
        self.writer.flush()
        self.exposures.flush()
        for source in self.local.rglob('*'):
            if not source.is_file() or source.suffix == '.partial' or 'checkpoints' in source.parts:
                continue
            target = self.remote / source.relative_to(self.local)
            target.parent.mkdir(parents=True, exist_ok=True)
            if self.local.resolve() != self.remote.resolve():
                shutil.copy2(source, target)
        self.last_sync = time.monotonic()

    def close(self):
        self.writer.close()
        self.exposures.close()
        self.metrics.close()
        self.events.close()
        self.sync_closed()

    def sync_closed(self):
        for source in self.local.rglob('*'):
            if source.is_file() and source.suffix != '.partial' and 'checkpoints' not in source.parts:
                target = self.remote / source.relative_to(self.local)
                target.parent.mkdir(parents=True, exist_ok=True)
                if self.local.resolve() != self.remote.resolve():
                    shutil.copy2(source, target)


def run(args):
    cfg = json.loads(args.config.read_text())
    if cfg['resolution'] != 256:
        raise ValueError('This experiment requires native 256x256 training.')
    cuda = torch.cuda.is_available() and not args.cpu
    if not cuda and not args.cpu:
        raise RuntimeError('Select a GPU runtime in Colab. CPU mode is only for verification.')
    rate = cfg.get('compute_units_per_hour')
    if cuda and (not isinstance(rate, (int, float)) or rate <= 0):
        raise ValueError('Record the current Colab CU/hour rate before starting.')
    if cfg['compute_unit_budget'] <= cfg['compute_unit_reserve']:
        raise ValueError('Remaining budget must exceed reserve.')
    device = torch.device('cuda' if cuda else 'cpu')
    dtype = (torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16) if cuda else torch.float32
    random.seed(cfg['seed']); np.random.seed(cfg['seed']); torch.manual_seed(cfg['seed'])
    if cuda:
        torch.cuda.manual_seed_all(cfg['seed'])
    torch.set_float32_matmul_precision('high')
    data = Photos(args.data)
    # Validate ALL images before the first parameter update; never skip a failed item.
    for i, row in enumerate(data.rows):
        if digest(data.root / row['file']) != row['sha256']:
            raise ValueError('Image checksum mismatch: ' + row['id'])
    levels = len(cfg['channels'])
    model = UNet2DModel(sample_size=256, in_channels=3, out_channels=3,
        block_out_channels=tuple(cfg['channels']), layers_per_block=cfg['layers_per_block'],
        norm_num_groups=cfg['norm_num_groups'], attention_head_dim=8,
        down_block_types=tuple(['DownBlock2D'] * (levels - 1) + ['AttnDownBlock2D']),
        up_block_types=tuple(['AttnUpBlock2D'] + ['UpBlock2D'] * (levels - 1))).to(device)
    if cfg['gradient_checkpointing']:
        model.enable_gradient_checkpointing()
    noise_scheduler = DDPMScheduler(num_train_timesteps=cfg['num_train_timesteps'],
        beta_schedule=cfg['beta_schedule'], prediction_type=cfg['prediction_type'])
    optimizer = torch.optim.AdamW(model.parameters(), lr=cfg['learning_rate'],
                                 betas=(0.9, 0.999), weight_decay=cfg['weight_decay'])
    micro = cfg['micro_batch_size']
    accum = cfg['gradient_accumulation_steps']
    batches_per_epoch = math.ceil(len(data) / micro)
    total_updates = math.ceil(batches_per_epoch / accum) * cfg['epochs']
    def lr_factor(step):
        if step < cfg['warmup_steps']:
            return (step + 1) / max(1, cfg['warmup_steps'])
        phase = (step - cfg['warmup_steps']) / max(1, total_updates - cfg['warmup_steps'])
        return 0.5 * (1 + math.cos(math.pi * min(1, phase)))
    lr_scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lr_factor)
    scaler = torch.amp.GradScaler('cuda', enabled=cuda and dtype == torch.float16)
    ema = EMAModel(model.parameters(), decay=cfg['ema_decay'], use_ema_warmup=True,
                   model_cls=UNet2DModel, model_config=model.config)
    ema.to(device)
    cfg_fingerprint = hashlib.sha256((digest(Path(__file__)) + json.dumps({k: v for k, v in cfg.items()
        if k not in ('compute_units_per_hour', 'compute_unit_budget', 'compute_unit_reserve')},
        sort_keys=True)).encode()).hexdigest()
    state = dict(step=0, epoch=0, offset=0, images_seen=0, elapsed_seconds=0., estimated_compute_units=0.)
    rec = Recorder(args.output, args.drive_output)
    manifest_hash = data.summary['manifest_sha256']
    if args.resume:
        pointer = json.loads((args.drive_output / 'latest-checkpoint.json').read_text())
        source = args.drive_output / 'checkpoints' / pointer['file']
        if digest(source) != pointer['sha256']:
            raise ValueError('Checkpoint is incomplete or corrupt; do not resume.')
        # Only load checkpoints generated by this private run, never third-party .pt files.
        checkpoint = torch.load(source, map_location='cpu', weights_only=False)
        if checkpoint['manifest_sha256'] != manifest_hash or checkpoint['config_sha256'] != cfg_fingerprint:
            raise ValueError('Dataset or training configuration changed since checkpoint.')
        model.load_state_dict(checkpoint['model']); optimizer.load_state_dict(checkpoint['optimizer'])
        lr_scheduler.load_state_dict(checkpoint['lr_scheduler']); scaler.load_state_dict(checkpoint['scaler'])
        ema.load_state_dict(checkpoint['ema']); ema.to(device)
        state = checkpoint['progress']
        random.setstate(checkpoint['python_rng']); np.random.set_state(checkpoint['numpy_rng'])
        torch.set_rng_state(checkpoint['torch_rng'])
        if cuda:
            torch.cuda.set_rng_state_all(checkpoint['cuda_rng'])
        rec.event('resumed', checkpoint=pointer['file'], **state)
    elif (args.drive_output / 'latest-checkpoint.json').exists():
        raise ValueError('Existing run found. Use --resume to preserve its records.')
    session_started = time.monotonic()
    base_seconds, base_units = state['elapsed_seconds'], state['estimated_compute_units']
    def usage():
        seconds = time.monotonic() - session_started
        return base_seconds + seconds, base_units + seconds * (rate or 0) / 3600
    def budget_reached():
        return usage()[1] >= cfg['compute_unit_budget'] - cfg['compute_unit_reserve']
    def checkpoint_save(reason):
        state['elapsed_seconds'], state['estimated_compute_units'] = usage()
        checkpoints = args.output / 'checkpoints'; checkpoints.mkdir(exist_ok=True)
        name = f"step-{state['step']:09d}.pt"
        temp = checkpoints / (name + '.partial')
        payload = dict(model=model.state_dict(), optimizer=optimizer.state_dict(),
            lr_scheduler=lr_scheduler.state_dict(), scaler=scaler.state_dict(), ema=ema.state_dict(),
            progress=state.copy(), config_sha256=cfg_fingerprint, manifest_sha256=manifest_hash,
            python_rng=random.getstate(), numpy_rng=np.random.get_state(), torch_rng=torch.get_rng_state(),
            cuda_rng=torch.cuda.get_rng_state_all() if cuda else None)
        torch.save(payload, temp)
        final = checkpoints / name; os.replace(temp, final)
        remote = args.drive_output / 'checkpoints' / name; remote.parent.mkdir(exist_ok=True)
        if final.resolve() != remote.resolve():
            partial = remote.with_name(remote.name + '.partial')
            shutil.copy2(final, partial)
            expected = digest(final)
            if digest(partial) != expected:
                raise IOError('Drive checkpoint copy failed checksum verification.')
            os.replace(partial, remote)
        else:
            expected = digest(final)
        write_json(args.drive_output / 'latest-checkpoint.json',
                   dict(file=name, sha256=expected, time_utc=utc(), progress=state.copy()))
        rec.event('checkpoint', reason=reason, file=name, sha256=expected, **state)
        rec.sync()
        # Every checkpoint remains on Drive; only the newest local copy is needed.
        if checkpoints.resolve() != remote.parent.resolve():
            for old in checkpoints.glob('step-*.pt'):
                if old != final:
                    old.unlink()
    @torch.no_grad()
    def preview():
        model.eval(); ema.store(model.parameters()); ema.copy_to(model.parameters())
        try:
            sampler = DDIMScheduler.from_config(noise_scheduler.config)
            sampler.set_timesteps(cfg['sample_steps'], device=device)
            frames = []
            results = []
            for first in range(0, cfg['sample_count'], micro):
                count = min(micro, cfg['sample_count'] - first)
                # Separate generators make preview seeds independent of batch size and training RNG.
                x = torch.cat([torch.randn((1, 3, 256, 256), device=device,
                    generator=torch.Generator(device=device).manual_seed(cfg['seed'] + j))
                    for j in range(first, first + count)])
                for i, t in enumerate(sampler.timesteps):
                    with torch.autocast(device_type=device.type, dtype=dtype, enabled=cuda):
                        predicted = model(x, t).sample
                    x = sampler.step(predicted.float(), t, x).prev_sample
                    if first == 0 and (i % 5 == 0 or i == len(sampler.timesteps) - 1):
                        frames.append(Image.fromarray(((x[0].clamp(-1, 1) + 1) * 127.5)
                            .byte().permute(1, 2, 0).cpu().numpy()))
                results.extend(((x.clamp(-1, 1) + 1) * 127.5).byte().permute(0, 2, 3, 1).cpu().numpy())
            folder = args.output / 'samples' / f"step-{state['step']:09d}"; folder.mkdir(parents=True)
            cols = min(4, len(results)); grid = Image.new('RGB', (cols * 256, math.ceil(len(results) / cols) * 256))
            for i, arr in enumerate(results):
                im = Image.fromarray(arr); im.save(folder / f'seed-{cfg["seed"] + i}.png')
                grid.paste(im, ((i % cols) * 256, (i // cols) * 256))
            grid.save(folder / 'grid.png')
            if frames:
                frames[0].save(folder / 'denoising.gif', save_all=True, append_images=frames[1:], duration=160, loop=0)
            write_json(folder / 'sampling.json', dict(time_utc=utc(), step=state['step'],
                sampler=dict(sampler.config), inference_steps=cfg['sample_steps'],
                seeds=list(range(cfg['seed'], cfg['seed'] + len(results))), weights='EMA'))
            rec.writer.add_image('samples/grid', np.asarray(grid).transpose(2, 0, 1), state['step'])
            rec.event('samples', step=state['step'], count=len(results))
        finally:
            ema.restore(model.parameters()); model.train()
    @torch.no_grad()
    def monitor():
        # Full-library training deliberately has NO withheld images. Label this metric honestly.
        model.eval(); generator = torch.Generator(device=device).manual_seed(cfg['seed'] + 987)
        indices = torch.randperm(len(data), generator=torch.Generator().manual_seed(cfg['seed'] + 987))
        losses = []
        for start in range(0, min(cfg['validation_count'], len(data)), micro):
            x = torch.stack([data[i][0] for i in indices[start:start + micro].tolist()]).to(device)
            noise = torch.randn(x.shape, generator=generator, device=device)
            t = torch.randint(cfg['num_train_timesteps'], (len(x),), generator=generator, device=device)
            with torch.autocast(device_type=device.type, dtype=dtype, enabled=cuda):
                pred = model(noise_scheduler.add_noise(x, noise, t), t).sample
            losses.extend((pred.float() - noise).square().mean((1, 2, 3)).cpu().tolist())
        value = sum(losses) / len(losses)
        rec.writer.add_scalar('monitor/in_sample_fixed_noise_mse', value, state['step'])
        rec.event('in_sample_monitor', step=state['step'], mse=value, count=len(losses))
        model.train()
    info = dict(time_utc=utc(), python=sys.version, platform=platform.platform(), torch=torch.__version__,
        cuda=torch.version.cuda, device=str(device), precision=str(dtype),
        gpu=torch.cuda.get_device_name() if cuda else None,
        parameters=sum(p.numel() for p in model.parameters()), dataset_count=len(data),
        manifest_sha256=manifest_hash, planned_epochs=cfg['epochs'], planned_updates=total_updates,
        budget_accounting='estimated from entered CU/hour and training wall time; excludes notebook setup',
        evaluation='in-sample monitor only; all photos participate in training',
        reproducibility='all RNG states saved; GPU kernels may be nondeterministic across hardware')
    write_json(args.output / ('environment-' + rec.session + '.json'), info)
    write_json(args.output / ('config-' + rec.session + '.json'), cfg)
    shutil.copy2(args.config, args.output / 'config.json')
    shutil.copy2(__file__, args.output / 'train.py')
    for name in ('manifest.jsonl', 'summary.json'):
        shutil.copy2(args.data / name, args.output / name)
    freeze = subprocess.run([sys.executable, '-m', 'pip', 'freeze'], capture_output=True, text=True)
    (args.output / ('packages-' + rec.session + '.txt')).write_text(freeze.stdout)
    if cuda:
        smi = subprocess.run(['nvidia-smi', '-q'], capture_output=True, text=True)
        (args.output / ('nvidia-smi-' + rec.session + '.txt')).write_text(smi.stdout)
    rec.event('started', **info); rec.sync()
    requested_stop = []
    for sig in (signal.SIGTERM, signal.SIGINT):
        signal.signal(sig, lambda number, frame: requested_stop.append(number))
    last_checkpoint = time.monotonic()
    reason = 'epochs_complete'
    try:
        if state['step'] == 0 and not args.cpu:
            preview()
            checkpoint_save('initial_state')
        while state['epoch'] < cfg['epochs']:
            if budget_reached() or requested_stop:
                reason = 'budget_stop' if budget_reached() else 'requested_stop'; break
            order = torch.randperm(len(data), generator=torch.Generator().manual_seed(cfg['seed'] + state['epoch'])).tolist()
            remaining = order[state['offset']:]
            loader = DataLoader(torch.utils.data.Subset(data, remaining), batch_size=micro, shuffle=False,
                num_workers=cfg['num_workers'], pin_memory=cuda,
                generator=torch.Generator().manual_seed(cfg['seed'] + state['epoch']))
            iterator = iter(loader)
            while state['offset'] < len(data):
                if budget_reached() or requested_stop:
                    reason = 'budget_stop' if budget_reached() else 'requested_stop'; break
                started = time.monotonic(); optimizer.zero_grad(set_to_none=True)
                count = min(accum, math.ceil((len(data) - state['offset']) / micro))
                consumed, loss_sum, exposure_rows = 0, 0., []
                for _ in range(count):
                    x, ids = next(iterator); x = x.to(device, non_blocking=cuda)
                    if cfg['horizontal_flip']:
                        flips = torch.rand(len(x), device=device) < 0.5
                        x[flips] = x[flips].flip(-1)
                    noise = torch.randn_like(x)
                    t = torch.randint(0, cfg['num_train_timesteps'], (len(x),), device=device)
                    with torch.autocast(device_type=device.type, dtype=dtype, enabled=cuda):
                        pred = model(noise_scheduler.add_noise(x, noise, t), t).sample
                        per_image = (pred.float() - noise.float()).square().mean((1, 2, 3))
                        # Weight each image equally, including the short final batch.
                        group_images = min(micro * count, len(data) - state['offset'])
                        loss = per_image.sum() / group_images
                    if not torch.isfinite(loss):
                        raise FloatingPointError('Non-finite training loss; preserving previous checkpoint.')
                    scaler.scale(loss).backward()
                    values = per_image.detach().cpu().tolist(); times = t.cpu().tolist()
                    exposure_rows.extend(dict(step=state['step'] + 1, epoch=state['epoch'], image_id=key,
                        timestep=ti, mse=value) for key, ti, value in zip(ids, times, values))
                    consumed += len(x); loss_sum += sum(values)
                scaler.unscale_(optimizer)
                grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                if not torch.isfinite(grad_norm):
                    raise FloatingPointError('Non-finite gradients; preserving previous checkpoint.')
                scaler.step(optimizer); scaler.update(); lr_scheduler.step(); ema.step(model.parameters())
                state['step'] += 1; state['offset'] += consumed; state['images_seen'] += consumed
                rec.exposures.write(''.join(json.dumps(row) + '\n' for row in exposure_rows))
                elapsed, units = usage()
                metric = dict(time_utc=utc(), step=state['step'], epoch=state['epoch'], offset=state['offset'],
                    images_seen=state['images_seen'], mse=loss_sum / consumed,
                    lr=optimizer.param_groups[0]['lr'], gradient_norm=float(grad_norm), ema_decay=ema.cur_decay_value,
                    update_seconds=time.monotonic() - started, elapsed_seconds=elapsed,
                    estimated_compute_units=units,
                    gpu_peak_allocated_bytes=torch.cuda.max_memory_allocated() if cuda else 0)
                rec.metrics.write(json.dumps(metric) + '\n')
                for key in ('mse', 'lr', 'gradient_norm', 'update_seconds', 'estimated_compute_units'):
                    rec.writer.add_scalar('train/' + key, metric[key], state['step'])
                if state['step'] % 10 == 0:
                    print(json.dumps(metric), flush=True)
                if state['offset'] == len(data):
                    rec.event('epoch_complete', epoch=state['epoch'], images_this_epoch=len(data), step=state['step'])
                    state['epoch'] += 1; state['offset'] = 0
                    finished_epoch = True
                else:
                    finished_epoch = False
                if not budget_reached():
                    if state['step'] % cfg['validation_every_steps'] == 0:
                        monitor()
                    if state['step'] % cfg['sample_every_steps'] == 0:
                        preview()
                if time.monotonic() - last_checkpoint >= cfg['checkpoint_minutes'] * 60:
                    checkpoint_save('periodic'); last_checkpoint = time.monotonic()
                elif time.monotonic() - rec.last_sync > 60:
                    rec.sync()
                if args.max_steps and state['step'] >= args.max_steps:
                    reason = 'verification_stop'; requested_stop.append(0)
                if finished_epoch or requested_stop:
                    break
            if requested_stop or budget_reached():
                if reason != 'verification_stop':
                    reason = 'budget_stop' if budget_reached() else 'requested_stop'
                break
        checkpoint_save(reason)
        if not budget_reached() and state['step'] % cfg['sample_every_steps'] != 0:
            preview()
        # Export EMA weights as a standalone Diffusers pipeline for later generation.
        ema.store(model.parameters()); ema.copy_to(model.parameters())
        from diffusers import DDPMPipeline
        export = args.output / 'model'
        DDPMPipeline(unet=model, scheduler=noise_scheduler).save_pretrained(export)
        ema.restore(model.parameters())
        elapsed, units = usage()
        result = dict(time_utc=utc(), status=reason, **{**state, 'elapsed_seconds': elapsed,
                     'estimated_compute_units': units}, dataset_count=len(data), planned_epochs=cfg['epochs'])
        write_json(args.output / 'result.json', result); rec.event('finished', **result)
    except BaseException as exc:
        write_json(args.output / ('failure-' + rec.session + '.json'),
                   dict(time_utc=utc(), type=type(exc).__name__, message=str(exc), traceback=traceback.format_exc(),
                        progress=state, last_complete_checkpoint='latest-checkpoint.json'))
        rec.event('failed', type=type(exc).__name__, message=str(exc))
        raise
    finally:
        rec.close()


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--config', type=Path, required=True)
    ap.add_argument('--data', type=Path, required=True)
    ap.add_argument('--output', type=Path, required=True)
    ap.add_argument('--drive-output', type=Path, required=True)
    ap.add_argument('--resume', action='store_true')
    ap.add_argument('--cpu', action='store_true', help='Verification only; production requires CUDA.')
    ap.add_argument('--max-steps', type=int, help='Verification only; production uses epoch/budget limits.')
    run(ap.parse_args())
