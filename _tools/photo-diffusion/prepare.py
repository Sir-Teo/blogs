#!/usr/bin/env python3
"""Export every active personal photo's best available preview; never modify Photos."""
import argparse
import collections
import concurrent.futures
import hashlib
import io
import json
import os
from pathlib import Path
import sqlite3
import tarfile
import time
from datetime import datetime, timezone

from PIL import Image, ImageCms, ImageOps


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def export_one(job):
    row, candidates, dest = job
    pk, uuid, created, screenshot = row
    record = {'id': f'{pk:08d}', 'asset_uuid': uuid, 'created_apple_seconds': created,
              'screenshot': bool(screenshot), 'candidates': len(candidates)}
    # Prefer Apple's large rendered preview; fall back to other derivatives if unreadable.
    candidates.sort(key=lambda p: ('_1_105_c.' in p.name, p.stat().st_size), reverse=True)
    errors = []
    for source in candidates:
        try:
            with Image.open(source) as opened:
                im = ImageOps.exif_transpose(opened)
                profile = im.info.get('icc_profile')
                color_status = 'assumed_srgb'
                if profile:
                    try:
                        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(profile)),
                                                       ImageCms.createProfile('sRGB'), outputMode='RGB')
                        color_status = 'converted_to_srgb'
                    except Exception as e:
                        color_status = 'profile_conversion_failed:' + type(e).__name__
                im = im.convert('RGB')
                w, h = im.size
                side = min(w, h)
                left, top = (w - side) // 2, (h - side) // 2
                crop = (left, top, left + side, top + side)
                im = im.crop(crop).resize((256, 256), Image.Resampling.LANCZOS)
                pixel_hash = hashlib.sha256(im.tobytes()).hexdigest()
                target = dest / 'images' / (record['id'] + '.png')
                im.save(target, optimize=False)
            record.update(status='ok', file='images/' + target.name, source=str(source),
                          source_sha256=sha256(source), sha256=sha256(target), pixel_sha256=pixel_hash,
                          source_dimensions=[w, h], crop=list(crop), upscaled=side < 256,
                          color_processing=color_status, source_type='apple_cached_rendered_preview',
                          fallback_errors=errors)
            return record
        except Exception as e:
            errors.append({'source': str(source), 'error': type(e).__name__ + ': ' + str(e)})
    return dict(record, status='missing_or_unreadable', errors=errors)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--library', type=Path, default=Path.home() / 'Pictures/Photos Library.photoslibrary')
    ap.add_argument('--output', type=Path, required=True)
    ap.add_argument('--workers', type=int, default=8)
    args = ap.parse_args()
    out = args.output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    (out / 'images').mkdir(exist_ok=True)
    if (out / 'manifest.jsonl').exists():
        raise SystemExit('Use a new output directory to preserve the existing dataset snapshot.')
    started = time.time()
    source = args.library / 'database/Photos.sqlite'
    snapshot = out / 'catalog.private.sqlite'
    with sqlite3.connect(source.resolve().as_uri() + '?mode=ro', uri=True) as src:
        with sqlite3.connect(snapshot) as dst:
            src.backup(dst)
    with sqlite3.connect(snapshot) as db:
        rows = db.execute('''SELECT Z_PK, ZUUID, ZDATECREATED, ZISDETECTEDSCREENSHOT FROM ZASSET
          WHERE ZTRASHEDSTATE=0 AND ZBUNDLESCOPE=0 AND ZKIND=0 ORDER BY Z_PK''').fetchall()
    by_uuid = collections.defaultdict(list)
    for root, _, names in os.walk(args.library / 'resources/derivatives'):
        for name in names:
            if name.lower().endswith(('.jpeg', '.jpg', '.png', '.heic')):
                by_uuid[name.split('_', 1)[0].lower()].append(Path(root) / name)
    jobs = [(r, by_uuid[r[1].lower()], out) for r in rows]
    records = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        for rec in pool.map(export_one, jobs):
            records.append(rec)
            if len(records) % 1000 == 0:
                print(json.dumps({'exported': len(records), 'total': len(rows),
                                  'elapsed_seconds': round(time.time() - started)}), flush=True)
    with open(out / 'manifest.jsonl', 'w') as f:
        for rec in records:
            f.write(json.dumps(rec, sort_keys=True) + '\n')
    ok = [r for r in records if r['status'] == 'ok']
    hashes = collections.Counter(r['pixel_sha256'] for r in ok)
    summary = {'schema_version': 1, 'created_utc': datetime.now(timezone.utc).isoformat(),
               'catalog_count': len(rows), 'exported_count': len(ok),
               'failed_count': len(rows) - len(ok), 'resolution': [256, 256],
               'scope': 'all active personal still photos, including screenshots, hidden photos and duplicates',
               'source_type': 'Apple cached rendered previews; not a full-resolution original export',
               'crop_policy': 'center square then Lanczos resize; crop recorded per image',
               'upscaled_count': sum(r['upscaled'] for r in ok),
               'color_profile_failures': sum(r['color_processing'].startswith('profile_conversion_failed') for r in ok),
               'exact_pixel_duplicate_excess': sum(n - 1 for n in hashes.values()),
               'duplicate_policy': 'retain every catalog asset; report duplicates',
               'manifest_sha256': sha256(out / 'manifest.jsonl'),
               'dataset_bytes': sum((out / r['file']).stat().st_size for r in ok),
               'elapsed_seconds': round(time.time() - started, 2)}
    (out / 'summary.json').write_text(json.dumps(summary, indent=2) + '\n')
    print(json.dumps(summary, indent=2), flush=True)
    if summary['failed_count']:
        raise SystemExit('Full-library coverage is incomplete; inspect the manifest before training.')
    archive = out.parent / 'photos-256.tar'
    if archive.exists():
        raise SystemExit('Archive already exists; choose a new output directory.')
    with tarfile.open(archive, 'w') as tar:
        for name in ('images', 'manifest.jsonl', 'summary.json'):
            tar.add(out / name, arcname='dataset/' + name)
    receipt = {'file': archive.name, 'bytes': archive.stat().st_size, 'sha256': sha256(archive)}
    (out.parent / 'archive.json').write_text(json.dumps(receipt, indent=2) + '\n')
    print(json.dumps(receipt), flush=True)


if __name__ == '__main__':
    main()
