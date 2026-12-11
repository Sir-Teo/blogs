#!/usr/bin/env python3
"""Official Ming training module + documented split training and Accelerate state persistence."""
import argparse
from datetime import datetime, timezone
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import time
import zipfile

CACHE_SHARD_SIZE = 64


def sha(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda: f.read(2**20), b''):
            h.update(b)
    return h.hexdigest()


def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + '.partial')
    temp.write_text(json.dumps(obj, indent=2) + '\n')
    temp.replace(path)


def checked_copy(source, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_name(target.name + '.partial')
    shutil.copy2(source, temp)
    expected = sha(source)
    if sha(temp) != expected:
        raise IOError('Drive copy checksum mismatch: ' + str(target))
    temp.replace(target)
    return expected


def official_class(repo, lock):
    actual = subprocess.check_output(['git', '-C', str(repo), 'rev-parse', 'HEAD'], text=True).strip()
    assert actual == lock['diffsynth']['sha'], 'Official training code revision changed.'
    for name, expected in lock['official_sources'].items():
        assert sha(repo / name) == expected, 'Official source changed: ' + name
    path = repo / 'examples/ming_image/model_training/train.py'
    spec = importlib.util.spec_from_file_location('official_ming_training', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.MingImageTrainingModule


def model_paths(weights):
    patterns = ['transformer/diffusion_pytorch_model*.safetensors',
                'vae/diffusion_pytorch_model.safetensors', 'mllm/model*.safetensors',
                'connector/model*.safetensors', 'mlp/model.safetensors']
    groups = [sorted(str(p) for p in weights.glob(pattern)) for pattern in patterns]
    assert all(groups), 'Incomplete official model snapshot.'
    return [g[0] if len(g) == 1 else g for g in groups]


def gpu_profile():
    import torch
    if not torch.cuda.is_available() or not torch.cuda.is_bf16_supported():
        raise RuntimeError('A CUDA GPU with BF16 is required.')
    name = torch.cuda.get_device_name()
    memory = torch.cuda.get_device_properties(0).total_memory / 1024**3
    if memory < 21 or not any(kind in name for kind in ('A100', 'RTX PRO 6000', 'L4')):
        raise RuntimeError(f'Unsupported GPU for this run: {name}, {memory:.1f} GiB.')
    return name, memory


def cpu_tree(value):
    import torch
    if isinstance(value, torch.Tensor):
        return value.detach().cpu().contiguous()
    if isinstance(value, dict):
        return {k: cpu_tree(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return type(value)(cpu_tree(v) for v in value)
    return value


def register_adapter_hooks(accelerator):
    """Accelerate's documented hooks omit immutable base weights from each full state save."""
    from safetensors.torch import save_file, load_file
    def save_hook(models, weights, folder):
        for i, (model, state_dict) in enumerate(zip(models, weights)):
            state_dict = model.export_trainable_state_dict(state_dict)
            save_file({k: v.detach().cpu().contiguous() for k, v in state_dict.items()},
                      str(Path(folder) / f'adapter-state-{i}.safetensors'))
        weights.clear()
    def load_hook(models, folder):
        for i, model in enumerate(models):
            state = load_file(str(Path(folder) / f'adapter-state-{i}.safetensors'))
            expected = set(model.trainable_param_names())
            if set(state) != expected:
                raise ValueError('Checkpoint adapter parameters differ from this model.')
            result = model.load_state_dict(state, strict=False)
            if result.unexpected_keys:
                raise ValueError('Unexpected adapter keys in checkpoint.')
        models.clear()
    accelerator.register_save_state_pre_hook(save_hook)
    accelerator.register_load_state_pre_hook(load_hook)


class Progress:
    def __init__(self):
        self.state = dict(epoch=0, offset=0, step=0, images_seen=0,
                          elapsed_seconds=0.0, estimated_compute_units=0.0)
    def state_dict(self):
        return self.state.copy()
    def load_state_dict(self, value):
        self.state = value


def main(args):
    import torch
    from accelerate import Accelerator
    from accelerate.utils import set_seed
    from PIL import Image
    lock = json.loads(args.lock.read_text())
    cfg = json.loads(args.config.read_text())
    assert cfg['resolution'] == 256
    gpu_name, gpu_memory = gpu_profile()
    if not args.rate > 0 or not 5 < args.remaining_units <= 200:
        raise ValueError('Enter the current Colab CU/hour rate and existing balance.')
    summary = json.loads((args.data / 'summary.json').read_text())
    manifest = [json.loads(s) for s in (args.data / 'manifest.jsonl').read_text().splitlines()]
    assert len(manifest) == summary['catalog_count'] == 25002
    assert sha(args.data / 'manifest.jsonl') == summary['manifest_sha256']
    streaming = args.caption_parts is not None
    if streaming and (args.stage != 'cache' or args.pilot):
        raise ValueError('Caption parts can only feed production preprocessing.')
    if not streaming and args.metadata is None:
        raise ValueError('Complete caption metadata is required.')
    metadata = None if streaming else json.loads(args.metadata.read_text())
    if streaming:
        source_rows = manifest
    elif args.pilot:
        if not 1 <= len(metadata) <= 16 or args.drive_output.name != 'hardware-pilot':
            raise ValueError('The hardware pilot accepts at most 16 photos in its dedicated directory.')
        indexed_manifest = {row['id']: row for row in manifest}
        source_rows = [indexed_manifest[row['photo_id']] for row in metadata]
    else:
        assert [row['photo_id'] for row in metadata] == [row['id'] for row in manifest]
        source_rows = manifest
    for source in source_rows:
        if sha(args.data / source['file']) != source['sha256']:
            raise ValueError('Dataset image hash changed: ' + source['id'])
    code = sha(Path(__file__))
    cache_fingerprint = hashlib.sha256((json.dumps(cfg, sort_keys=True) + json.dumps(lock, sort_keys=True)
                                        + summary['manifest_sha256'] + code).encode()).hexdigest()
    fingerprint = None if streaming else hashlib.sha256(
        (cache_fingerprint + sha(args.metadata)).encode()).hexdigest()
    args.output.mkdir(parents=True, exist_ok=True)
    args.drive_output.mkdir(parents=True, exist_ok=True)
    from importlib.metadata import version
    versions={name:version(name) for name in ['torch','transformers','accelerate','peft',
                                           'safetensors','bitsandbytes','diffsynth']}
    env_lock=args.drive_output/'critical-package-versions.json'
    if env_lock.exists():
        assert json.loads(env_lock.read_text())==versions, 'Restore recorded package versions before resuming.'
    else:
        write(env_lock,versions)
    if args.stage == 'train':
        contract = args.drive_output / 'contract.json'
        if contract.exists():
            assert json.loads(contract.read_text())['fingerprint'] == fingerprint, 'Run configuration changed.'
        else:
            write(contract, dict(fingerprint=fingerprint, config=cfg, sources=lock,
                                 metadata_sha256=sha(args.metadata), runner_sha256=code))
    session = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S')
    events_path = args.output / f'events-{session}.jsonl'
    events = events_path.open('a', buffering=1)
    def event(kind, **data):
        row = dict(time_utc=datetime.now(timezone.utc).isoformat(), event=kind, **data)
        events.write(json.dumps(row) + '\n')
        print(json.dumps(row), flush=True)
    started = time.monotonic()
    allowance = args.remaining_units - 5
    requested_stop = []
    for sig in (signal.SIGTERM, signal.SIGINT):
        signal.signal(sig, lambda number, frame: requested_stop.append(number))
    def stop():
        return requested_stop or (time.monotonic() - started) / 3600 * args.rate >= allowance
    def sync_events():
        checked_copy(events_path, args.drive_output / events_path.name)
    write(args.drive_output / f'compute-{session}.json', dict(starting_existing_units=args.remaining_units,
          units_per_hour=args.rate, reserve=5, stage=args.stage, no_purchase=True))
    freeze = subprocess.check_output([os.sys.executable, '-m', 'pip', 'freeze'], text=True)
    (args.drive_output / f'packages-{session}.txt').write_text(freeze)
    event('environment', gpu=gpu_name, gpu_gib=gpu_memory, torch=torch.__version__,
          cuda=torch.version.cuda, precision='bf16', stage=args.stage,
          photos=len(source_rows), resolution=256, fingerprint=fingerprint or cache_fingerprint)
    cls = official_class(args.repo, lock)
    paths = model_paths(args.weights)
    cache_remote = args.drive_output / 'cache'
    cache_local = args.output / 'cache'
    cache_remote.mkdir(exist_ok=True); cache_local.mkdir(exist_ok=True)
    chunks = [source_rows[start:start+CACHE_SHARD_SIZE]
              for start in range(0, len(source_rows), CACHE_SHARD_SIZE)]
    part_payloads = {}
    def caption_chunk(number, sources):
        if streaming:
            rows = part_payloads.get(f'part-{number:05d}.json')
            if rows is None:
                return None, None
        else:
            offset = number * CACHE_SHARD_SIZE
            rows = metadata[offset:offset+len(sources)]
        for row, source in zip(rows, sources, strict=True):
            assert row['photo_id'] == source['id'] and row['image'] == source['file']
            assert row['prompt'].startswith('teophoto, ')
        key = hashlib.sha256(json.dumps(rows, sort_keys=True).encode()).hexdigest()
        return rows, key

    def ready_shards():
        if not streaming:
            for number, sources in enumerate(chunks):
                yield number, sources
            return
        bundles = set()
        pending = dict(enumerate(chunks))
        idle_until = time.monotonic() + 900
        while pending and not stop():
            for path in sorted(args.caption_parts.glob('caption-parts-*.zip')):
                if path.name in bundles:
                    continue
                try:
                    with zipfile.ZipFile(path) as archive:
                        data = {name: json.loads(archive.read(name)) for name in archive.namelist()}
                except (OSError, zipfile.BadZipFile):
                    continue
                for name, rows in data.items():
                    assert name not in part_payloads or part_payloads[name] == rows
                    part_payloads[name] = rows
                bundles.add(path.name)
            ready = [number for number in pending if f'part-{number:05d}.json' in part_payloads]
            if ready:
                for number in ready:
                    yield number, pending.pop(number)
                    if stop():
                        return
                idle_until = time.monotonic() + 900
            elif time.monotonic() >= idle_until:
                event('caption_wait_timeout', pending_shards=len(pending))
                return
            else:
                time.sleep(15)

    cached = 0
    set_seed(cfg['seed'])
    common = dict(tokenizer_path=str(args.weights / 'mllm'), lora_base_model='dit',
                  lora_target_modules='', lora_rank=cfg['lora_rank'],
                  use_gradient_checkpointing=True, device='cuda')
    if args.stage == 'cache':
        # Official split-training path: unused DiT stays on disk. Frozen encoder uses documented NF4.
        base = args.output.parent / 'pinned-models'
        linked = base / lock['model']['repo_id']
        linked.parent.mkdir(parents=True, exist_ok=True)
        if not linked.exists(): linked.symlink_to(args.weights.resolve(), target_is_directory=True)
        assert linked.resolve() == args.weights.resolve()
        os.environ['DIFFSYNTH_MODEL_BASE_PATH'] = str(base)
        os.environ['DIFFSYNTH_SKIP_DOWNLOAD'] = 'True'
        patterns=['vae/diffusion_pytorch_model.safetensors','mllm/model*.safetensors',
                  'connector/model*.safetensors','mlp/model.safetensors']
        origins=[lock['model']['repo_id']+':'+p for p in patterns]
        quant_key = origins[1]
        # Online NF4 requires a resident model. Disk offload requires a prequantized checkpoint.
        model = cls(model_id_with_origin_paths=','.join(origins),
            quant_options=json.dumps({quant_key: {'method': 'bitsandbytes_nf4'}}),
            task='sft:data_process', **common)
        for number, sources in ready_shards():
            if stop():
                break
            rows, caption_hash = caption_chunk(number, sources)
            if rows is None:
                continue
            remote = cache_remote / f'shard-{number:05d}.zip'
            receipt = remote.with_suffix('.json')
            if receipt.exists() and remote.is_file():
                record = json.loads(receipt.read_text())
                if (record['fingerprint'] == cache_fingerprint and record['caption_sha256'] == caption_hash
                        and sha(remote) == record['sha256']):
                    cached += len(rows)
                    continue
            local = cache_local / remote.name
            temp = local.with_suffix('.partial')
            with zipfile.ZipFile(temp, 'w') as archive:
                for row in rows:
                    before = time.monotonic()
                    with Image.open(args.data / row['image']) as im:
                        sample = dict(image=im.convert('RGBA'), prompt=row['prompt'])
                    with torch.no_grad():
                        shared, positive, negative = model(sample)
                    # Training samples fresh noise in the official loss.
                    shared = {key: value for key, value in shared.items()
                              if key not in ('input_image', 'noise', 'latents')}
                    encoded = io.BytesIO()
                    torch.save(cpu_tree((shared, positive, negative)), encoded)
                    archive.writestr(row['photo_id'] + '.pth', encoded.getbuffer())
                    event('cached', photo_id=row['photo_id'], seconds=time.monotonic()-before)
            temp.replace(local)
            if number == 0:
                projected = local.stat().st_size * len(source_rows) // len(rows)
                event('cache_space_projection', bytes=projected)
                if projected > shutil.disk_usage(args.output).free - 8 * 1024**3:
                    raise RuntimeError('Insufficient VM disk for the full cache.')
            expected = checked_copy(local, remote)
            write(receipt, dict(fingerprint=cache_fingerprint, caption_sha256=caption_hash,
                                sha256=expected, photos=len(rows)))
            cached += len(rows)
            event('cache_shard_saved', complete=cached, expected=len(source_rows), shard=number,
                  gpu_peak_gib=torch.cuda.max_memory_allocated()/1024**3)
            sync_events()
        write(args.drive_output / 'cache-status.json', dict(complete=cached == len(source_rows),
              cached=cached, expected=len(source_rows)))
        sync_events(); return
    local_shards = []
    for number, sources in enumerate(chunks):
        rows, caption_hash = caption_chunk(number, sources)
        remote = cache_remote / f'shard-{number:05d}.zip'
        receipt = json.loads(remote.with_suffix('.json').read_text())
        assert receipt['fingerprint'] == cache_fingerprint and receipt['photos'] == len(rows)
        assert receipt['caption_sha256'] == caption_hash
        local = cache_local / remote.name
        if not local.exists() or sha(local) != receipt['sha256']:
            assert checked_copy(remote, local) == receipt['sha256'], 'Invalid cached shard.'
        local_shards.append(local)
    # The official sft:train split needs only the DiT, not the large frozen text encoder.
    model = cls(model_paths=json.dumps([paths[0]]), task='sft:train', **common)
    observed = {}
    official_model_fn = model.pipe.model_fn
    def observe_timestep(*positional, **keyword):
        observed['timestep'] = float(keyword['timestep'].detach().cpu().flatten()[0])
        return official_model_fn(*positional, **keyword)
    model.pipe.model_fn = observe_timestep
    optimizer = torch.optim.AdamW(model.trainable_modules(), lr=cfg['learning_rate'], weight_decay=cfg['weight_decay'])
    scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lambda s: min(1., (s+1)/cfg['warmup_steps']))
    accelerator = Accelerator(mixed_precision='bf16')
    model, optimizer, scheduler = accelerator.prepare(model, optimizer, scheduler)
    register_adapter_hooks(accelerator)
    progress = Progress(); accelerator.register_for_checkpointing(progress)
    pointer = args.drive_output / 'latest-checkpoint.json'
    if pointer.exists():
        receipt = json.loads(pointer.read_text())
        assert receipt['fingerprint'] == fingerprint
        remote = args.drive_output / 'checkpoints' / receipt['folder']
        local = args.output / 'checkpoints' / receipt['folder']
        for name, expected in receipt['files'].items():
            assert sha(remote / name) == expected, 'Incomplete checkpoint.'
            checked_copy(remote / name, local / name)
        accelerator.load_state(str(local))
        event('resumed', **progress.state)
    state = progress.state
    base_seconds = state['elapsed_seconds']; base_units = state['estimated_compute_units']
    def snapshot(reason):
        state['elapsed_seconds'] = base_seconds + time.monotonic() - started
        state['estimated_compute_units'] = base_units + (time.monotonic()-started)/3600*args.rate
        name = f"step-{state['step']:09d}"
        local = args.output / 'checkpoints' / name
        local.mkdir(parents=True, exist_ok=True)
        accelerator.save_state(str(local))
        files = {}
        for source in sorted(local.rglob('*')):
            if source.is_file():
                rel = str(source.relative_to(local))
                files[rel] = checked_copy(source, args.drive_output / 'checkpoints' / name / rel)
        write(pointer, dict(folder=name, files=files, fingerprint=fingerprint,
                             progress=state.copy(), reason=reason,
                             time_utc=datetime.now(timezone.utc).isoformat()))
        raw = accelerator.unwrap_model(model)
        from safetensors.torch import save_file
        adapter = raw.export_trainable_state_dict(raw.state_dict(), remove_prefix='pipe.dit.')
        path = args.output / 'adapter.safetensors'
        save_file({k: v.detach().cpu().contiguous() for k, v in adapter.items()}, str(path))
        checked_copy(path, args.drive_output / 'adapter.safetensors')
        event('checkpoint', reason=reason, **state); sync_events()
    last_save = time.monotonic()
    if state['step'] == 0:
        snapshot('initial')
    target_epochs = 1 if args.pilot else cfg['epochs']
    while state['epoch'] < target_epochs and not stop():
        order = torch.randperm(len(metadata), generator=torch.Generator().manual_seed(
                              cfg['seed'] + state['epoch'])).tolist()
        for index in order[state['offset']:]:
            if stop(): break
            key = metadata[index]['photo_id']
            # Only this private run's hash-verified cache is deserialized.
            with zipfile.ZipFile(local_shards[index // CACHE_SHARD_SIZE]) as archive:
                inputs = torch.load(io.BytesIO(archive.read(key + '.pth')),
                                    map_location='cpu', weights_only=False)
            before = time.monotonic(); optimizer.zero_grad(set_to_none=True)
            loss = model({}, inputs=inputs)
            if not torch.isfinite(loss):
                raise FloatingPointError('Non-finite official flow-matching loss.')
            accelerator.backward(loss)
            optimizer.step(); scheduler.step()
            state['step'] += 1; state['offset'] += 1; state['images_seen'] += 1
            event('update', loss=float(loss.detach()), photo_id=key, timestep=observed['timestep'], seconds=time.monotonic()-before,
                  lr=optimizer.param_groups[0]['lr'], **state)
            if state['offset'] == len(metadata):
                state['epoch'] += 1; state['offset'] = 0
                event('epoch_complete', **state)
            if time.monotonic() - last_save >= cfg['checkpoint_minutes']*60:
                snapshot('periodic'); last_save=time.monotonic()
            elif state['step'] % 50 == 0:
                sync_events()
        if state['offset'] == 0: snapshot('epoch_boundary')
    reason = 'epochs_complete' if state['epoch'] == target_epochs else 'budget_or_requested_stop'
    snapshot(reason)
    write(args.drive_output / 'training-result.json', dict(status=reason, **state))
    event('finished', reason=reason, gpu_peak_gib=torch.cuda.max_memory_allocated()/1024**3,
          **state); sync_events()


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('stage', choices=['cache', 'train'])
    for key in ['repo','weights','lock','config','data','output','drive-output']:
        ap.add_argument('--'+key, type=Path, required=True)
    ap.add_argument('--metadata', type=Path)
    ap.add_argument('--caption-parts', type=Path)
    ap.add_argument('--rate', type=float, required=True)
    ap.add_argument('--remaining-units', type=float, required=True)
    ap.add_argument('--pilot', action='store_true')
    args=ap.parse_args()
    try:
        main(args)
    except BaseException as exc:
        import traceback
        write(args.drive_output / ('failure-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S')+'.json'),
              dict(type=type(exc).__name__,message=str(exc),traceback=traceback.format_exc()))
        raise
