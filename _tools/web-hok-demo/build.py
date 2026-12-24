#!/usr/bin/env python3
"""python3 build.py WORK_FOLDER : turns run*.jsonl, run*.agg.json, dodge.json, shots.bin, map.bin and match.{json,bin} into assets/data/web-hok/"""
import base64, collections, glob, json, math, pathlib, shutil, sys
import numpy as np
W = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parents[2] / 'assets/data/web-hok'; OUT.mkdir(parents=True, exist_ok=True)
LANES = ['Clash Lane', 'Jungle', 'Mid Lane', 'Farm Lane', 'Roaming']
runs = {(r['d'], r['m'], r['lv']): r for f in sorted(glob.glob(str(W / 'run*.jsonl'))) for r in map(json.loads, open(f))}
pair = [k for k in runs if (k[0], 1 - k[1], k[2]) in runs]  # each draft only counts with its mirror
std = [runs[k] for k in sorted(pair) if k[2] == 'Standard']; roster = {h['id']: h for h in json.load(open(W / 'heroes.json'))}
meet = json.load(open(W / 'match.json'))

def at(trend, t):
    last = trend[0]
    for p in trend:
        if p[0] > t: break
        last = p
    return last
leads = []
for r in std:
    leads.append([r['w'], [at(r['trend'], m * 60)[1] - at(r['trend'], m * 60)[2] for m in range(1, min(16, int(r['t'] // 60)) + 1)]])

heroes = []
by = collections.defaultdict(lambda: collections.defaultdict(list))
for r in std:
    for i, t, k, d, a, g, lv, dmg, *_ in r['h']: by[i][r['d']].append((float(r['w'] == t), k, d, a, g / r['t'] * 60, dmg / r['t'] * 60))
for i, ds in by.items():
    v = np.array([np.mean(x, axis=0) for x in ds.values()]); w = v[:, 0]; p = w.mean()
    # a draft and its mirror are one draw: how much wider or narrower the pair is than a coin toss per draft
    heroes.append(dict(id=i, name=roster[i]['name'], lane=roster[i]['lane'], win=round(p, 3), pairs=len(ds), sd=round(float(w.std(ddof=1) / math.sqrt(max(1e-6, p * (1 - p)))), 3) if len(ds) > 1 else 1,
                       **{k: round(float(v[:, j].mean()), 1) for j, k in ((1, 'k'), (2, 'd'), (3, 'a'))}, gold=round(float(v[:, 4].mean())), dmg=round(float(v[:, 5].mean()))))

aggs = [json.load(open(f)) for f in glob.glob(str(W / 'run*.agg.json'))]
acts = np.sum([a['acts'] for a in aggs], axis=0).reshape(5, 31, 10); spans = [(0, 4), (4, 10), (10, 15), (15, 31)]
traffic = np.sum([[np.frombuffer(base64.b64decode(t), '<u4') for t in a['traffic']] for a in aggs], axis=0).reshape(5, 4, 2, 128, 128).astype(float)
def blur(a, k):
    for ax in (-1, -2): a = sum(np.roll(a, s, ax) * w for s, w in k)
    return a
traffic = np.concatenate([traffic, traffic.sum(1, keepdims=True)], axis=1); spans.append((0, 31))  # a fifth period, the whole match
heat = traffic.reshape(5, 5, 2, 64, 2, 64, 2).sum((4, 6)); heat = blur(heat, [(-1, .25), (0, .5), (1, .25)])
# One scale for all 25 views: the share of that role's time spent in a cell, both sides together, against the busiest cell of all.
# Square roots keep the quiet cells apart in one byte. Nothing is cut off.
heat = heat / heat.sum((2, 3, 4), keepdims=True); peak = heat.sum(2).max(); print('busiest cell holds', peak, 'of the time'); heat = np.sqrt(heat / peak)
(OUT / 'traffic.bin').write_bytes(np.round(heat * 255).astype(np.uint8).tobytes())
dodge = json.load(open(W / 'dodge.json'))
data = dict(games=len(std), drafts=len({r['d'] for r in std}), heroes=heroes, towers=meet['towers'], react=[.33, .15, .08], open=0,
            ground=dict(n=256, lo=-4, span=108), traffic=dict(n=64),
            acts=[[[int(x) for x in acts[r, a:b].sum(0)] for a, b in spans] for r in range(5)],
            dodge=[dict(hit=[dodge[k][lv] for lv in ('Easy', 'Standard', 'Hard')]) for k in ('Angela', 'Cai Yan', 'Hou Yi', 'Daji')])
(OUT / 'data.json').write_text(json.dumps(data, separators=(',', ':'))); [shutil.copy(W / f'match.{e}', OUT / f'match.{e}') for e in ('json', 'bin')]
[shutil.copy(W / f, OUT / f) for f in ('map.bin', 'shots.bin')]
# every match for the strands: winner, seconds, kills by side, the ten heroes, the first high ground tower, the gold lead every half minute, and how far behind the winner ever was
rows = []
for r in std:
    high = next(([round(x[0]), x[1]] for x in r['obj'] if x[2] == 'High ground tower'), 0)
    down = max((((p[2] - p[1]) if r['w'] == 0 else (p[1] - p[2])), p[0]) for p in r['trend'])  # how far behind the winner ever was, and when
    rows.append([r['w'], round(r['t'], 1), r['score'], [[h[0] for h in r['h'] if h[1] == t] for t in (0, 1)], high, [round(at(r['trend'], m * 30)[1] - at(r['trend'], m * 30)[2]) for m in range(int(r['t'] // 30) + 1)] + [round(r['trend'][-1][1] - r['trend'][-1][2])], [max(0, down[0]), round(down[1])]])
ids = [h['id'] for h in meet['heroes']]; shown = next((i for i, r in enumerate(rows) if [x for t in r[3] for x in t] == ids), -1)
(OUT / 'matches.json').write_text(json.dumps(dict(shown=shown, rows=rows), separators=(',', ':')))

# ---- numbers for the text
print('games', len(std), 'blue wins', np.mean([r['w'] == 0 for r in std]), 'length', np.percentile([r['t'] / 60 for r in std], [0, 10, 50, 90, 100]).round(1), 'kills', np.mean([sum(r['score']) for r in std]))
split = collections.Counter(tuple(sorted(h[0] for h in r['h'] if h[1] == r['w'])) for r in std); print('drafts where the same five won from both sides', np.mean([runs[(d, 0, 'Standard')]['w'] != runs[(d, 1, 'Standard')]['w'] for d in {r['d'] for r in std}]))
def rate(name, pick):
    v = [(pick(r), r['w']) for r in std]; v = [(a, b) for a, b in v if a is not None]; print(f'{name}: {np.mean([a == b for a, b in v]):.3f} of {len(v)}')
rate('first kill', lambda r: r['kills'][0][1] if r['kills'] else None)
for o in ('Outer tower', 'Tyrant', 'Overlord', 'Inner tower', 'High ground tower', 'Dark Tyrant', 'Shadow Overlord', 'Tempest Dragon', 'Fire Falcon'): rate('first ' + o, lambda r: next((x[1] for x in r['obj'] if x[2] == o), None))
for m in (2, 4, 6, 8, 10, 12, 15):
    v = [(g[1][m - 1], g[0]) for g in leads if len(g[1]) >= m]; print(m, 'ahead wins', round(np.mean([(a > 0) == (b == 0) for a, b in v if a]), 3), len(v), 'median lead', np.median([abs(a) for a, _ in v]))
back = [r[6][0] for r in rows]; print('biggest comeback', max(back), 'came back from 3k+', np.mean(np.array(back) >= 3000))
for lv in ('Easy', 'Hard'):
    v = [runs[k] for k in pair if k[2] == lv]; w = [runs[(k[0], k[1], 'Standard')] for k in pair if k[2] == lv]
    if v: print(lv, 'opponents: blue wins', round(np.mean([r['w'] == 0 for r in v]), 3), 'of', len(v), '; same drafts on Standard', round(np.mean([r['w'] == 0 for r in w]), 3), 'kills', np.mean([r['score'] for r in v], axis=0).round(1), 'std', np.mean([r['score'] for r in w], axis=0).round(1))
for h in sorted(heroes, key=lambda h: -h['win']): print(h['name'], h['lane'], h['win'], h['pairs'], h['sd'], h['k'], h['d'], h['a'], h['gold'], h['dmg'])
a = acts.sum(1); print((a / a.sum(1, keepdims=True)).round(3)); s = np.sum([x['sight'] for x in aggs], axis=0); print('seen', (s[:, 1] / np.maximum(1, s[:, 0])).round(2)[:20], round(s[:, 1].sum() / s[:, 0].sum(), 3)); print('steals', sum(o[4] for r in std for o in r['obj'] if len(o) > 4))
