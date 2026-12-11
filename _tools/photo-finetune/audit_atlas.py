"""Check every original PNG, bundle the full-resolution set and emit a public sample index."""
import argparse
import csv
from datetime import datetime, timezone
from hashlib import sha256
from io import BytesIO, StringIO
import json
from pathlib import Path
from statistics import median
from zipfile import ZipFile, ZIP_DEFLATED

from PIL import Image


HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1] / 'assets/data/photo-lora'
TRAINING_MANIFEST = HERE.parent / 'photo-diffusion/private/dataset/manifest.jsonl'


def audit(directory):
    spec = json.loads((directory / 'manifest.json').read_text())
    assert len(spec['prompts']) == 256 and len(spec['seeds']) == 8
    atlas = json.loads((PUBLIC/'atlas.json').read_text())
    assert atlas['adapter_sha256'] == spec['adapter_sha256'] and atlas['prompts'] == spec['prompts']
    subjects = [row['scene'] for row in spec['prompts'][::4]]
    pixels_seen = set()
    files_seen = set()
    train_pixels = {json.loads(line)['pixel_sha256'] for line in TRAINING_MANIFEST.read_text().splitlines()}
    exact_matches = 0
    public_rows = []
    output = directory / 'photo-library-2048.zip'
    draft = output.with_suffix('.partial')
    with ZipFile(draft, 'w') as bundle:
        bundle.write(directory / 'manifest.json', 'manifest.json')
        for idx, prompt in enumerate(spec['prompts']):
            name = f'p{idx:03d}'
            folder = f"{prompt['family']}/{name}"
            with ZipFile(directory / 'parts' / (name+'.zip')) as part:
                records = json.loads(part.read('records.json'))
                assert all(records[k] == v for k, v in prompt.items())
                assert [r['seed'] for r in records['images']] == spec['seeds']
                bundle.writestr(folder+'/records.json', part.read('records.json'), compress_type=ZIP_DEFLATED)
                for record in records['images']:
                    filename = f"seed-{record['seed']}.png"
                    assert record['file'] == filename
                    data = part.read(filename)
                    file_hash = sha256(data).hexdigest()
                    assert file_hash == record['sha256']
                    with Image.open(BytesIO(data)) as image:
                        assert image.format == 'PNG' and image.size == (spec['width'], spec['height'])
                        pixel_hash = sha256(image.convert('RGB').tobytes()).hexdigest()
                    files_seen.add(file_hash)
                    pixels_seen.add(pixel_hash)
                    exact_matches += int(pixel_hash in train_pixels)
                    entry = folder+'/'+filename
                    bundle.writestr(entry, data)
                    pc1, pc2, rank, top = atlas['points'][len(public_rows)]
                    public_rows.append(dict(prompt_id=name, **prompt, seed=record['seed'], file=entry,
                                            sha256=file_hash, rgb_sha256=pixel_hash, clip_rank=rank,
                                            clip_first_subject=subjects[top], pc1=pc1, pc2=pc2))
        assert len(public_rows) == len(files_seen) == len(pixels_seen) == 2048
        csv_buffer = StringIO(newline='')
        writer = csv.DictWriter(csv_buffer, fieldnames=public_rows[0].keys())
        writer.writeheader()
        writer.writerows(public_rows)
        csv_data = csv_buffer.getvalue().encode()
        bundle.writestr('samples.csv',csv_data,compress_type=ZIP_DEFLATED)
    with ZipFile(draft) as check:
        assert check.testzip() is None
    draft.replace(output)
    (PUBLIC/'samples.csv').write_bytes(csv_data)
    result = dict(adapter_sha256=spec['adapter_sha256'], original_files=len(files_seen),
                  distinct_rgb_images=len(pixels_seen), exact_training_rgb_matches=exact_matches,
                  training_rgb_hashes=len(train_pixels), bundle_sha256=sha256(output.read_bytes()).hexdigest())
    commits = [(directory/'parts'/f'p{i:03d}.zip').stat().st_mtime for i in range(256)]
    intervals = [end-start for start,end in zip(commits,commits[1:])]
    # rclone preserves source modification times. An independently repacked copy can lack this timing evidence.
    if min(intervals) > 0:
        elapsed = sum(intervals)
        result['render'] = dict(first_archive_utc=datetime.fromtimestamp(commits[0],timezone.utc).isoformat(),
                                last_archive_utc=datetime.fromtimestamp(commits[-1],timezone.utc).isoformat(),
                                archive_interval_seconds=round(elapsed,3), intervals=len(intervals),
                                median_seconds_per_eight=round(median(intervals),3),
                                images_per_minute=round(255*8*60/elapsed,3),
                                estimated_interval_units_at_2_73_per_hour=round(elapsed*2.73/3600,3))
    (PUBLIC / 'audit.json').write_text(json.dumps(result, indent=2)+'\n')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('atlas', type=Path)
    audit(parser.parse_args().atlas)
