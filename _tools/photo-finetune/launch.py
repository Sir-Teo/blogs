#!/usr/bin/env python3
"""Start or resume photo preprocessing, training, and sampling in the Colab workspace."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
import sys
import time

from huggingface_hub import snapshot_download
from run import gpu_profile, write


def read_cache_status(directory):
    try:
        status = json.loads((directory/'cache-status.json').read_text())
    except (FileNotFoundError, json.JSONDecodeError):
        return {}
    return status if isinstance(status, dict) else {}


def cache_is_complete(status):
    return status.get('complete') is True and status.get('cached') == status.get('expected') == 25002


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rate', type=float, required=True)
    parser.add_argument('--units', type=float, required=True)
    args = parser.parse_args()
    if not 5 < args.units <= 200 or args.rate <= 0:
        parser.error('Enter the available units and the current Colab rate.')

    work = Path(__file__).resolve().parent
    handoff = Path('/content/drive/MyDrive/PhotoFineTune256')
    remote = handoff / 'runs' / 'ming-photo-library-lora-256'
    remote.mkdir(parents=True, exist_ok=True)
    metadata = handoff / 'captions' / 'metadata.json'
    lock = json.loads((work/'sources.lock.json').read_text())
    started = time.monotonic()
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S')
    gpu, memory = gpu_profile()
    weights = snapshot_download(lock['model']['repo_id'], revision=lock['model']['sha'],
                                allow_patterns=['*.json', '*.md', 'LICENSE*', 'transformer/*',
                                                'vae/*', 'mllm/*', 'connector/*', 'mlp/*'])
    write(remote/'launch-status.json', dict(status='starting', gpu=gpu, gpu_gib=memory,
          units_available=args.units, units_per_hour=args.rate, session=stamp))

    def balance():
        return args.units - args.rate * (time.monotonic()-started) / 3600

    def run_stage(stage, supplied_metadata):
        command = [sys.executable, '-u', str(work/'run.py'), stage,
                   '--repo', str(work/'DiffSynth-Studio'), '--weights', weights,
                   '--lock', str(work/'sources.lock.json'), '--config', str(work/'config.json'),
                   '--data', str(work/'dataset'), '--output', str(work/'run'),
                   '--drive-output', str(remote), '--rate', str(args.rate),
                   '--remaining-units', str(balance()), *supplied_metadata]
        with (remote/f'console-{stage}-{stamp}.log').open('w', buffering=1) as log:
            with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                  text=True, bufsize=1) as process:
                for line in process.stdout:
                    log.write(line)
                    print(line, end='', flush=True)
                if process.wait():
                    raise RuntimeError(f'{stage} failed. See {log.name}.')

    try:
        cached = read_cache_status(remote)
        if metadata.is_file() and cache_is_complete(cached):
            print('Full cache recorded. Training will verify its shards before loading the transformer.', flush=True)
        else:
            cache_input = (['--metadata', str(metadata)] if metadata.is_file()
                           else ['--caption-parts', str(handoff)])
            run_stage('cache', cache_input)
            cached = read_cache_status(remote)
        if not cache_is_complete(cached) or not metadata.is_file():
            write(remote/'launch-status.json', dict(status='waiting_for_captions_or_units',
                  cache=cached, session=stamp))
            return
        run_stage('train', ['--metadata', str(metadata)])
        result = json.loads((remote/'training-result.json').read_text())
        if result['step'] > 0 and balance() > 0:
            generated = remote/'generated'/stamp
            subprocess.run([sys.executable, '-u', str(work/'generate.py'),
                            '--weights', weights, '--lock', str(work/'sources.lock.json'),
                            '--adapter', str(remote/'adapter.safetensors'),
                            '--output', str(generated)], check=True,
                           timeout=max(1, 3600*balance()/args.rate))
        write(remote/'launch-status.json', dict(status='training_stopped', training=result,
              session=stamp))
    except BaseException as exc:
        write(remote/'launch-status.json', dict(status='failed', error=str(exc), session=stamp))
        raise


if __name__ == '__main__':
    main()
