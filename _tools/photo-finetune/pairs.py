"""Cut the last frame of every trace strip into one small sheet: base on top, adapter below, one column per prompt."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2] / 'assets/data/photo-lora'
INDICES = range(0, 256, 32)

if __name__ == '__main__':
    sheet = Image.new('RGB', (256 * len(INDICES), 512))
    for x, i in enumerate(INDICES):
        for y, kind in enumerate(['base', 'lora']):
            strip = Image.open(ROOT / 'traces' / f'{kind}-{i}.webp').convert('RGB')
            sheet.paste(strip.crop((12 * 256, 0, 13 * 256, 256)), (x * 256, y * 256))
    sheet.save(ROOT / 'pairs.webp', quality=88, method=6)
