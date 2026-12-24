#!/usr/bin/env python3
"""Put the forecasts, the markets and the track record into the files the page reads.
    python build.py FOLDER_WITH_FORECASTS [results.json]"""
import json, re, shutil, sys, unicodedata
from pathlib import Path
import numpy as np
F = Path(sys.argv[1]); OUT = Path(__file__).parents[2] / 'assets/data/nba-christmas'; OUT.mkdir(exist_ok=True, parents=True)
j = lambda n: json.loads((F / n).read_text())
G, M, R, Z = j('games.json'), j('market.json'), j('record.json'), j('names_zh.json'); E = j('edition.json')['data']
key = lambda s: re.sub(r'(jr|iii|ii)$', '', re.sub('[^a-z]', '', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()))
ID = {'NYK': '1610612752', 'SAS': '1610612759', 'BOS': '1610612738', 'MIA': '1610612748', 'LAL': '1610612747', 'PHI': '1610612755', 'MIN': '1610612750', 'OKC': '1610612760', 'GSW': '1610612744', 'DEN': '1610612743'}
CODE = {v: k for k, v in ID.items()}; N = G['names']; games, points, sims, used = [], [], [], set()
def score(g):
    h, a = round((g['total'] + g['margin']) / 2), round((g['total'] - g['margin']) / 2)
    return [h, a] if h != a else [h + 1, a] if g['margin'] > 0 else [h, a + 1]
three = lambda v: round(v, 3)
for g in G['games']:
    m = M['games'][g['id']]; e = next(x for x in E['games'] if x['id'] == g['id']); H, A = g['hteam'], g['ateam']; st = {}
    for s in e['stakes']:
        if not s['swing']['clear']: continue
        side = CODE[s['team']]; won, lost = ('home', 'away') if side == H else ('away', 'home')
        st.setdefault(side, {})[{'reaches first_round': 'playoffs', 'champion': 'title'}.get(s['what'], s['what'])] = [three(s['now']['chance']), three(s['if'][won]['chance']), three(s['if'][lost]['chance'])]
    pl = []
    for p, v in g['players'].items():
        if v['play'] * v['min'] < 7: continue
        used.add(p); pl.append(dict(id=p, t=v['team'], play=three(v['play']), min=v['min'], pts=v['pts'], reb=v['reb'], ast=v['ast'], fg3=v['fg3m'], r=[v['pts80'], v['reb80'], v['ast80'], v['fg3m80']], p=[three(v[k]) for k in ('p20', 'p25', 'p30', 'p35', 'p40')], dd=three(v['dd']), td=three(v['td']), top=three(v['top'])))
    pl.sort(key=lambda v: (v['t'] != A, -v['pts'] * v['play'])); what = []
    for p, v in g['what'].items():
        star = g['players'].get(p, {}).get('pts', 0) >= 17; doubt = p in G['status'] and G['status'][p][2] not in ('Out', 'Available')
        if set(v) == {'in', 'out'} and (star or doubt) and g['players'].get(p, {}).get('pts', 0) > 7:
            used.add(p); mates = sorted(((q, v['out']['mates'].get(q, 0) - a) for q, a in v['in']['mates'].items() if q != p), key=lambda z: -z[1])[:3]; used |= {q for q, _ in mates}
            what.append(dict(id=p, t=g['players'][p]['team'], inn=[three(v['in']['home']), v['in']['margin']], out=[three(v['out']['home']), v['out']['margin']], mates=[[q, round(d, 1)] for q, d in mates]))
    by = {key(N[p]): p for p in g['players']}
    for name, line, q in m['points']:
        p = by.get(key(name)); k = f'p{line}'
        if p and k in g['players'][p] and .03 < q < .97: used.add(p); points.append([p, line, q, three(g['players'][p][k])])
    keep = g['keep']; used |= {p for s in keep for p in s}; a = np.fromfile(F / f"{g['id']}.bin", np.uint8).reshape(-1, 3 + 4 * sum(map(len, keep))).astype(int)
    pts = a[:, 3::4]; top = pts.argmax(1); flat = keep[0] + keep[1]
    sims.append(np.column_stack([a[:, 1], a[:, 2], a[:, 0], top, pts.max(1), ((a[:, 3:].reshape(len(a), -1, 4)[:, :, :3] >= 10).all(2)).any(1), (pts >= 30).sum(1)]))
    shutil.copy(F / f"{g['id']}.bin", OUT / f"{A.lower()}-{H.lower()}.bin")
    games.append(dict(id=g['id'], tip=int(g['tip']), home=H, away=A, p=three(g['home']), margin=round(g['margin'], 1), m80=g['margin80'], total=round(g['total'], 1), t80=g['total80'], score=score(g), why=g['why'],
        margins=g['margins'], totals=g['totals'], sim={k: (v if isinstance(v, list) else three(v)) for k, v in g['sim'].items()}, market=dict(spread=m['spread'], total=m['total'], p=m.get('kalshi_home')), stakes=st, keep=keep, what=what, players=pl))
S = np.stack(sims, 1); n = len(S); best = S[:, :, 4].argmax(1); who = {}
flat = [g['keep'][0] + g['keep'][1] for g in games]
for i, b in enumerate(best): who[flat[b][S[i, b, 3]]] = who.get(flat[b][S[i, b, 3]], 0) + 1 / n
fav = np.array([(S[:, i, 0] > S[:, i, 1]) == (g['p'] > .5) for i, g in enumerate(games)]).sum(0)
day = dict(top=[[p, three(c)] for p, c in sorted(who.items(), key=lambda z: -z[1])[:8]], fav=[three((fav == k).mean()) for k in range(6)], expect=round(sum(max(g['p'], 1 - g['p']) for g in games), 2), overtime=three(1 - np.prod([1 - g['sim']['overtime'] for g in games])), triple=three(1 - np.prod([1 - g['sim']['triple'] for g in games])), forty=three(1 - np.prod([1 - g['sim']['forty'] for g in games])), thirty=round(sum(g['sim']['thirty'] for g in games), 1), high=[int(x) for x in np.quantile(S[:, :, 4].max(1), [.1, .5, .9])], points=round(sum(g['total'] for g in games)), sims=[[[int(v) for v in S[i, k, :5]] for k in range(5)] for i in range(240)])
c = R['joint']['checks']; allk = next(k for k in c if k.startswith('all')); rec = dict(seasons={y: {k: (round(v, 4) if isinstance(v, float) else v) for k, v in s.items()} for y, s in R['seasons'].items()}, joint=c[allk], players=R['joint']['players'], play=R['play'])
status = [[t, p, s if isinstance(s, str) else ('Questionable' if s >= .3 else 'Doubtful'), w] for p, (t, _, s, w) in G['status'].items()]; used |= {s[1] for s in status}
names = {p: [N.get(p) or next(v[1] for q, v in G['status'].items() if q == p)] for p in used}
for v in names.values(): v.append(Z.get(v[0], v[0]))
res = json.loads(Path(sys.argv[2]).read_text()) if len(sys.argv) > 2 else None
(OUT / 'christmas.json').write_text(json.dumps(dict(asof=G['asof'], report=G['report'], filed=G['filed'], market=M['asof'], edition=E['as_of'], status=status, names=names, games=games, points=points, day=day, record=rec, results=res), ensure_ascii=False, separators=(',', ':')))
print({f.name: f.stat().st_size for f in OUT.iterdir()}); print({k: v for k, v in day.items() if k != 'sims'}); print([[names[p][0] for p in s] for g in games for s in g['keep']]); print([v for v in names.values() if v[0] == v[1]])
