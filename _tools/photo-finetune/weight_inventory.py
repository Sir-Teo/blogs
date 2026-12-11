"""Count tensor shapes in the saved public Ming snapshot using only SafeTensors headers."""
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
import json
from math import prod
from pathlib import Path
import struct

import requests


HERE = Path(__file__).resolve().parent


def main():
    model = json.loads((HERE/'sources.lock.json').read_text())['model']
    name, revision = model['repo_id'], model['sha']
    repo = requests.get(f'https://huggingface.co/api/models/{name}/revision/{revision}',timeout=30)
    repo.raise_for_status()
    listing = repo.json()
    assert listing['sha'] == revision
    files = [item['rfilename'] for item in listing['siblings'] if item['rfilename'].endswith('.safetensors')]
    def inspect(file):
        url = f'https://huggingface.co/{name}/resolve/{revision}/{file}'
        with requests.get(url,headers={'Range':'bytes=0-8388607','Accept-Encoding':'identity'},
                          stream=True,timeout=45) as response:
            response.raise_for_status()
            length, = struct.unpack('<Q', response.raw.read(8))
            if not 0 < length < 8388600:
                raise ValueError(f'Unexpected SafeTensors header size for {file}.')
            table = json.loads(response.raw.read(length))
        values = Counter()
        byte_count = 0
        table.pop('__metadata__',None)
        for tensor in table.values():
            values[tensor['dtype']] += prod(tensor['shape'])
            start, end = tensor['data_offsets']
            byte_count += end-start
        return file.split('/')[0], len(table), byte_count, values
    groups = defaultdict(lambda: {'tensors':0,'bytes':0,'by_dtype':Counter()})
    with ThreadPoolExecutor(max_workers=4) as pool:
        for group, tensors, size, values in pool.map(inspect,files):
            entry=groups[group]
            entry['tensors']+=tensors
            entry['bytes']+=size
            entry['by_dtype'].update(values)
    for group in groups.values():
        group['elements']=sum(group['by_dtype'].values())
    assert groups['transformer']['bytes'] == 12309802112 and groups['transformer']['tensors'] == 519
    report={'snapshot':revision,'shards':len(files),'components':groups}
    output=HERE.parents[1]/'assets/data/photo-lora/weights.json'
    output.write_text(json.dumps(report,indent=2)+'\n')
    print(output.read_text(),flush=True)


if __name__=='__main__':
    main()
