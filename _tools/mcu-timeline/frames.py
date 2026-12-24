#!/usr/bin/env python3
"""Measure the trailer frames used as pictures: python3 frames.py  (needs Pillow)

YouTube publishes four stills per video: 0 is the thumbnail, 1 to 3 come from a
quarter, half and three quarters of the way in. The page loads them from YouTube,
so nothing is copied here. This script only notes, for every frame in the events,
how far to zoom in to hide black bars and whether a 1280 px version exists.
The result goes to data/frames.json; frames already in it are skipped. A frame with
words printed on it has six numbers, set by hand: zoom, large version, brightness,
measured zoom, and the point to zoom in on (0 to 1 from the left and from the top).
"""
import io, json, pathlib, re, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D = pathlib.Path(__file__).parent / 'data'; OUT = D / 'frames.json'
SMALL, BIG = ['mqdefault', 'mq1', 'mq2', 'mq3'], ['maxresdefault', 'maxres1', 'maxres2', 'maxres3']

def get(url):
    for n in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'timeline-research/1.0'}), timeout=20).read()
        except urllib.error.HTTPError as e:
            if e.code in (400, 403, 404): return None
        except OSError: pass
        time.sleep(1 + 2 * n)
    raise SystemExit('no answer for ' + url)

def edge(lines):                                  # dark rows or columns before the picture starts
    n = 0
    for mx in lines:
        if mx > 20: break
        n += 1
    return n

def bars(im):                                     # black rows and columns around the picture
    W, H = im.size; px = im.load()
    # A row is black if 6 in 7 samples are, so a small caption printed on a bar doesn't count.
    row = lambda y: sorted(px[x, y] for x in range(0, W, 2))[-W // 14]
    col = lambda x: sorted(px[x, y] for y in range(0, H, 2))[-6]
    return min(edge(map(row, range(H))), edge(map(row, range(H - 1, -1, -1)))), min(edge(map(col, range(W))), edge(map(col, range(W - 1, -1, -1))))

def video(v):
    """Bars count when another still of the video has the same ones. Otherwise the
    smallest of them wins, because a dark scene isn't a bar."""
    ims = {}
    for f in range(4):
        b = get(f'https://i.ytimg.com/vi/{v}/{SMALL[f]}.jpg')
        if b: ims[f] = Image.open(io.BytesIO(b)).convert('L')
    out = {}; every = {f: bars(im) for f, im in ims.items()}; still = [b for f, b in every.items() if f]
    def one(f, k):
        own = every[f][k]
        return own if any(g != f and abs(b[k] - own) <= 2 for g, b in every.items()) else min([own] + [b[k] for b in still])
    for f, im in ims.items():
        if f'{v}/{f}' not in used: continue
        W, H = im.size; y, x = one(f, 0), one(f, 1)
        y, x = (y + 1 if 2 < y < H * .16 else 0), (x + 1 if 2 < x < W * .15 else 0)
        out[f'{v}/{f}'] = [round(1 / min(1 - 2 * y / H, 1 - 2 * x / W), 3), int(bool(get(f'https://i.ytimg.com/vi/{v}/{BIG[f]}.jpg'))), round(sum(i * n for i, n in enumerate(im.histogram())) / (W * H))]
    return out

if __name__ == '__main__':
    used = sorted({m for p in D.glob('events-*.txt') for m in re.findall(r'\bpic=([\w-]{11}/[0-3])', p.read_text())})
    have = json.loads(OUT.read_text()) if OUT.exists() else {}
    new = {}; todo = sorted({k.split('/')[0] for k in used if k not in have})
    with ThreadPoolExecutor(8) as ex:
        for d in ex.map(video, todo): new.update(d)
    gone = [k for k in used if k not in have and k not in new]
    res = {k: have.get(k) or new[k] for k in used if k not in gone}
    OUT.write_text('{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v)}' for k, v in res.items()) + '\n}\n')
    print(len(res), 'frames,', len(new), 'new;', sum(v[0] > 1 for v in res.values()), 'with bars;', sum(v[1] for v in res.values()), 'with a large version;', 'dark:', [k for k, v in res.items() if v[2] < 14])
    if gone: sys.exit('missing: ' + ' '.join(gone))
