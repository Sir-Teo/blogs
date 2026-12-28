"""Rebuild the two data files and audit every one- and two-show deletion.

Run from the repository with python3 _tools/variety-covers/build.py
The input is the dated *classified* snapshot, not live programme listings.
Pass --check to compare the committed files without writing.
"""
import csv
import io
import itertools
import json
import sys
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE if (HERE / 'performances.csv').exists() else HERE.parent.parent / 'assets/data/variety-covers'
source = ROOT / 'credits.zip'


def read(name):
    if ROOT == HERE:
        with (ROOT / (name + '.csv')).open(encoding='utf-8-sig', newline='') as f:
            return list(csv.DictReader(f))
    with zipfile.ZipFile(source) as archive, archive.open(name + '.csv') as f:
        return list(csv.DictReader(io.TextIOWrapper(f, encoding='utf-8-sig', newline='')))


def export(filename, obj):
    path = ROOT / filename
    content = json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '\n'
    if '--check' in sys.argv:
        assert path.read_text(encoding='utf-8') == content, filename
    else:
        path.write_text(content, encoding='utf-8')


def audit(counts, shows):
    # Evaluate the entire candidate set, including ties, rather than only the two leaders.
    ranked = sorted(counts, key=lambda title: -sum(counts[title].values()))
    totals = [sum(counts[title].values()) for title in ranked]
    columns = [[counts[title][i] for title in ranked] for i in range(len(shows))]
    assert ranked[:2] == ['映山红', '月亮代表我的心']
    for size in [1, 2]:
        winners = Counter()
        for drop in itertools.combinations(range(len(shows)), size):
            scores = totals.copy()
            for i in drop:
                scores = [v - removed for v, removed in zip(scores, columns[i])]
            high = max(scores)
            leaders = tuple(ranked[i] for i, v in enumerate(scores) if v == high)
            winners[leaders] += 1
            if leaders != ('映山红',):
                print([shows[i][0] for i in drop], leaders, scores[:2])
        print(size, winners)
        if size == 1:
            assert winners == {('映山红',): 382}
        else:
            assert winners == {('映山红',): 72769, ('映山红', '月亮代表我的心'): 1,
                               ('月亮代表我的心',): 1}


def main():
    records = read('performances')
    shows = [[row['节目系列'], int(row['采集记录数']), int(row['央视节目'])]
             for row in read('shows')]
    index = {row[0]: i for i, row in enumerate(shows)}
    assert Counter(r['节目系列'] for r in records) == {s: n for s, n, _ in shows}
    assert (len(shows), len(records)) == (382, 89217)
    assert sum(tv for _, _, tv in shows) == 105
    assert sum(n for _, n, tv in shows if tv) == 59953

    counts = defaultdict(Counter)
    urls, credits, works, titles = {}, defaultdict(list), {}, defaultdict(Counter)
    for row in records:
        title, key = row['高频作品'], row['规范检索键']
        status = row['分类']
        if key in ('映山红', '我爱你中国', '海阔天空', '父亲'):
            if status == '其他歌手':
                label = 'cover'
            elif status.startswith('参考歌手'):
                label = 'self'
            else:
                assert row['判定依据'] == '版本待核'
                label = 'unknown'
            titles[key][label] += 1
        if status != '其他歌手':
            continue
        i = index[row['节目系列']]
        counts[title][i] += 1
        if not (row['榜单名次'] or row['覆盖榜名次'] or row['对照榜名次']):
            continue
        works[title] = row['参考歌手或版本']
        link = row['节目来源']
        assert link.startswith('https://')
        credits[title].append([i, row['季或年份'], row['期次或表位'], row['演唱者或组合'],
                               urls.setdefault(link, len(urls)), int(row['判定依据']=='本行有版本署名')])
    assert len(counts) == 450
    audit(counts, shows)
    charts = []
    for filename, cutoff, by_reach, outside in [
            ('top100', 100, False, False), ('breadth100', 100, True, False),
            ('other50', 50, False, True)]:
        rows = read(filename)
        measure = {}
        for title, by_show in counts.items():
            hits = [v for i, v in by_show.items() if not outside or not shows[i][2]]
            measure[title] = len(hits) if by_reach else sum(hits)
        floor = sorted(measure.values(), reverse=True)[cutoff-1]
        assert {k for k,v in measure.items() if v>=floor} == {r['作品'] for r in rows}
        for r in rows:
            key = r['作品']
            assert int(r['名次']) == 1 + sum(n > measure[key] for n in measure.values())
            hits = [x for x in credits[key] if not outside or not shows[x[0]][2]]
            assert len(hits) == int(r['其他歌手重唱次数'])
            assert len({h[0] for h in hits}) == int(r['重唱节目系列数'])
            assert sum(h[-1] for h in hits) == int(r['原表有版本署名的重唱'])
        charts.append([[int(r['名次']), r['作品']] for r in rows])
    songs = {t: [works[t], sorted(counts[t].items(), key=lambda p: (-p[1], p[0]))]
             for t in works}
    print(len(songs), 'chart tracks,', len(urls), 'sources')
    export('charts.json', dict(shows=shows, songs=songs, charts=charts, titles=titles))
    export('sources.json', dict(urls=list(urls), credits=credits))


if __name__ == '__main__':
    main()
