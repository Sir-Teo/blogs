"""Build the article's fixed-seed comparisons from the verified native images and solver traces."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageDraw, ImageFont


HERE = Path(__file__).resolve().parent
ATLAS = HERE/'private/atlas'
PUBLIC = HERE.parents[1]/'assets/data/photo-lora'


def fixed_noise():
    comparison = Image.new('RGB', (512,512))
    for row, prompt in enumerate((8,16)):
        with ZipFile(ATLAS/'parts'/f'p{prompt:03d}.zip') as archive:
            records = json.loads(archive.read('records.json'))['images']
            for column, record in enumerate(records[1:3]):
                data = archive.read(record['file'])
                assert sha256(data).hexdigest() == record['sha256']
                with Image.open(BytesIO(data)) as source:
                    comparison.paste(source.convert('RGB'),(256*column,256*row))
    comparison.save(PUBLIC/'same-noise.webp',quality=94)


def export_traces():
    spec = json.loads((ATLAS/'manifest.json').read_text())
    output = PUBLIC/'traces'
    output.mkdir(exist_ok=True)
    fallback = Image.new('RGB', (4*256, 2*256))
    with ZipFile(ATLAS/'trajectories.zip') as archive:
        receipt = json.loads(archive.read('trace.json'))
        assert (receipt['adapter_sha256'],receipt['seed'],receipt['steps'],receipt['batch']) == (
            spec['adapter_sha256'],spec['seeds'][0],12,1)
        assert receipt['indices'] == list(range(0,256,32)) and receipt['model'] == spec['model']
        (output/'trace.json').write_text(json.dumps(receipt,indent=2)+'\n')
        for row,variant in enumerate(('base','lora')):
            for index in receipt['indices']:
                filename = f'{variant}-{index}.webp'
                data = archive.read(filename)
                with Image.open(BytesIO(data)) as strip:
                    strip.load()
                    assert strip.size == (3328,256)
                    if index == 0:
                        for column, step in enumerate((0,4,8,12)):
                            fallback.paste(strip.crop((step*256,0,(step+1)*256,256)),(256*column,256*row))
                (output/filename).write_bytes(data)
    fallback.save(PUBLIC/'trace-overview.webp',quality=92)


def social_card():
    from fontTools.ttLib import TTFont
    site = HERE.parents[1]
    font = TTFont(site/'assets/fonts/newsreader-latin.woff2')
    font.flavor = None
    stream = BytesIO()
    font.save(stream)
    stream.seek(0)
    serif = ImageFont.truetype(stream, 65)
    sans = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',25)
    canvas = Image.new('RGB',(1200,630),'white')
    pen = ImageDraw.Draw(canvas)
    pen.text((80,70),'Teo’s blog  ·  Reading my own data',font=sans,fill='#4b4b48')
    for row, title in enumerate(('What my camera roll','taught a diffusion model')):
        pen.text((78,226+row*76),title,font=serif,fill='#242422')
    for tile, idx in enumerate((0,32,64,96,128,160,192,224,248)):
        with ZipFile(ATLAS/'parts'/f'p{idx:03d}.zip') as part:
            with Image.open(BytesIO(part.read('seed-20261209.png'))) as im:
                crop=im.convert('RGB').resize((112,112),Image.Resampling.LANCZOS)
                canvas.paste(crop,(778+tile%3*114,135+tile//3*114))
    pen.line((80,520,1120,520),fill='#d6d6d2',width=2)
    pen.text((80,548),'Dec 11, 2026  ·  25,002 training images  ·  2,048 samples',font=sans,fill='#60605c')
    pen.text((1120,548),'teozeng.dev/blogs',font=sans,anchor='ra',fill='#1b58a7')
    canvas.save(site/'assets/social/training-a-diffusion-model-on-my-photo-library.png',optimize=True)


if __name__=='__main__':
    fixed_noise()
    if (ATLAS/'parts/p255.zip').exists():
        social_card()
    if (ATLAS/'trajectories.zip').exists():
        export_traces()
        from trace_metrics import main as measure_trajectories
        measure_trajectories()
