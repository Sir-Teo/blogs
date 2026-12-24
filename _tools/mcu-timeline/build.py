#!/usr/bin/env python3
"""Build assets/data/mcu-timeline.json and mcu-timeline-text.json from data/.

Reports every gap it finds (dangling links, unused titles, events outside their
strand, unknown names, thin descriptions) and exits 1 on any of them, so the
page never has to."""
import json, math, re, sys, pathlib, collections
HERE = pathlib.Path(__file__).parent; D = HERE / 'data'
OUT = HERE.parents[1] / 'assets/data/mcu-timeline.json'; TEXT = OUT.with_name('mcu-timeline-text.json')
errs = []
def rows(name, n):
    for i, l in enumerate((D / name).read_text().split('\n'), 1):
        if not l.strip() or l.startswith('#'): continue
        p = [x.strip() for x in l.split('|')]
        if len(p) != n: errs.append(f'{name}:{i} has {len(p)} fields, wants {n}'); continue
        yield p
def day(s):
    """Date string to a day number (proleptic, 365.2425-day years). '-5000', '1942-03', '2012-05-04'."""
    neg = s.startswith('-'); b = [int(x) for x in s.lstrip('-').split('-')]
    y = -b[0] if neg else b[0]
    m, d = (b + [0, 0])[1:3] if len(b) > 1 else (0, 0)
    cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
    return y * 365.2425 + (cum[m - 1] if m else 0) + (d - 1 if d else 0)
MON = 'January February March April May June July August September October November December'.split()
def pretty(s):
    if s.startswith('-'):
        n = int(s[1:]); return f'{n:,} BC' if n >= 10000 else f'{n} BC'
    b = s.split('-')
    if len(b) == 1: return b[0]
    return f'{MON[int(b[1])-1]} {b[0]}' if len(b) == 2 else f'{MON[int(b[1])-1]} {int(b[2])}, {b[0]}'

videos = {p[0]: p for p in rows('videos.txt', 4)}
frames = json.loads((D / 'frames.json').read_text()) if (D / 'frames.json').exists() else {}
first = [l.strip() for l in (D / 'overview.txt').read_text().split('\n') if l.strip() and l[0] != '#'] if (D / 'overview.txt').exists() else []
src = {p[0]: p for p in rows('sources.txt', 5) if p[0] != 'id'}
strands = {p[0]: dict(zip('id name short lane color parent start end fate note'.split(), p)) for p in rows('strands.txt', 10) if p[0] != 'id'}
names = {p[0]: p for p in rows('people.txt', 4)}
facts = {p[0]: p for p in rows('titles.txt', 5)}
profiles = {p[0]: p for p in rows('profiles.txt', 3)}
realities = {p[0]: p for p in rows('realities.txt', 4)}
groups = []
ENDS = 'pruned destroyed incursion erased averted void tva once open inside reborn'.split()
for i, l in enumerate((D / 'branches.txt').read_text().split('\n'), 1):
    if not l.strip() or l.startswith('#'): continue
    p = [x.strip() for x in l.lstrip('>').split('|')]
    if l.startswith('>'):
        if len(p) != 5: errs.append(f'branches.txt:{i} has {len(p)} fields, wants 5'); continue
        groups.append(dict(id=p[0], at=p[1], src=p[2], label=p[3], text=p[4], rows=[]))
    elif len(p) != 4 or p[2] not in ENDS: errs.append(f'branches.txt:{i} is not name|number|ending|text')
    else: groups[-1]['rows'].append(p)
# Storylines: an ordered walk through moments of many titles, with a line on how each step follows from the last.
tales = []
for i, l in enumerate((D / 'stories.txt').read_text().split('\n'), 1):
    if not l.strip() or l.startswith('#'): continue
    p = [x.strip() for x in l.lstrip('>').split('|')]
    if len(p) != (4 if l[0] == '>' else 2): errs.append(f'stories.txt:{i} has {len(p)} fields'); continue
    if l[0] == '>': tales.append(dict(id=p[0], n=p[1], c=p[2], text=p[3], steps=[]))
    else: tales[-1]['steps'].append(p)
words = lambda s: len(s.split())
ev = []
for f in sorted(D.glob('events-*.txt')):
    for p in rows(f.name, 8):
        o = dict(x.split('=', 1) for x in p[7].split(';') if x)
        ev.append(dict(date=p[0], t=day(p[0]), s=p[1], i=int(p[2]), src=p[3], title=p[4], who=[w for w in p[5].split(',') if w],
                       text=p[6], id=o.get('id'), to=[x for x in o.get('to', '').split(',') if x], k=len(ev), d=o.get('d') or pretty(p[0]), sp=int(o.get('spoiler', 0)), pic=o.get('pic', ''), back=int(o.get('back', 0)), at=f.name))
rank = {k: i for i, k in enumerate(strands)}
ev.sort(key=lambda e: (e['t'], e['sp']))
seen = {}
for e in ev:
    if not e['id']: e['id'] = re.sub(r'[^a-z0-9]+', '-', e['title'].lower()).strip('-')[:28]
    if e['id'] in seen: errs.append('duplicate id ' + e['id'])
    seen[e['id']] = e
for e in ev:
    if e['s'] not in strands: errs.append(f"{e['id']}: unknown strand {e['s']}")
    if e['src'] not in src: errs.append(f"{e['id']}: unknown source {e['src']}")
    for x in {x for x in e['to'] if e['to'].count(x) > 1}: errs.append(f"{e['id']} -> {x} is listed twice")
    for x in e['to']:
        if x not in seen: errs.append(f"{e['id']} -> {x} does not exist")
        elif seen[x]['t'] < e['t'] and not e['back']: errs.append(f"{e['id']} ({e['date']}) causes the earlier {x} ({seen[x]['date']})")
    e['to'] = [x for x in e['to'] if x in seen]
    for w in e['who']:
        if w not in names: errs.append(f"{e['id']}: no name for {w}")
for e in ev:
    if words(e['text']) < 50: errs.append(f"{e['id']}: only {words(e['text'])} words")
    if e['pic'] and e['pic'] not in frames: errs.append(f"{e['id']}: no measured frame {e['pic']}")
    if e['pic'] and e['pic'].split('/')[0] not in videos: errs.append(f"{e['id']}: no video {e['pic']}")
    if (e['src'] == 'dd') != bool(e['sp']): errs.append(f"{e['id']}: spoiler=1 belongs on Doomsday only")
for i in first:
    if i not in seen: errs.append('overview.txt names unknown ' + i)
for s in src:
    if not any(e['src'] == s for e in ev): errs.append(f'no event told by {s} ({src[s][1]})')
for k, s in strands.items():
    mine = [e for e in ev if e['s'] == k]
    if not mine: errs.append(f'no event on {k}')
    a = day(s['start']) if s['start'] else -1e18; b = day(s['end']) if s['end'] else 1e18
    for e in mine:
        if not a - 1 <= e['t'] <= b + 1: errs.append(f"{e['id']} {e['date']} outside {k} {s['start']}..{s['end']}")
    if k not in realities: errs.append(f'no text for reality {k}')
for s in src:
    if s not in facts: errs.append(f'no facts for title {s}')
    else:
        for c in facts[s][4].split(';'):
            if c and (c.count('=') != 1): errs.append(f'titles.txt {s}: bad cast entry {c}')
    if not any(e['pic'] for e in ev if e['src'] == s): errs.append(f'no picture for title {s}')
for n in names:
    if n not in profiles: errs.append(f'no profile for {n}')
for q in tales:
    ids = [i for i, _ in q['steps']]
    for i in ids:
        if i not in seen: errs.append(f"storyline {q['id']}: no moment {i}")
    if len(set(ids)) < len(ids): errs.append(f"storyline {q['id']}: a moment comes twice: {[i for i in ids if ids.count(i) > 1][:1]}")
    late = [seen[i]['sp'] for i in ids if i in seen]
    if late != sorted(late): errs.append(f"storyline {q['id']}: an older moment follows a Doomsday one")      # or the visible numbers would have gaps
    if re.search('doomsday|battleworld', q['text'].lower()) and q['id'] != 'doom': errs.append(f"storyline {q['id']}: the introduction mentions Doomsday")
    q['steps'] = [x for x in q['steps'] if x[0] in seen]
for b in groups:
    if b['at'] not in seen: errs.append(f"branches {b['id']}: no moment {b['at']}")
    if b['src'] not in src: errs.append(f"branches {b['id']}: no title {b['src']}")
    if not b['rows']: errs.append(f"branches {b['id']}: empty")
groups = [b for b in groups if b['at'] in seen and b['src'] in src]
used = collections.Counter(w for e in ev for w in e['who'])
for n in names:
    if n not in used: errs.append('unused name ' + n)

# ---- axis: one step per distinct date, plus a little for the gap before it -------------
# Event times and strand ends share the axis, so branches leave at the right place.
marks = sorted({e['t'] for e in ev} | {day(s[k]) for s in strands.values() for k in ('start', 'end') if s[k]})
evt = collections.Counter(e['t'] for e in ev)
STEP, SAME = 0.24, 0.3
X = {}; x = 0; prev = None
for t in marks:
    if prev is not None:
        gap = max(t - prev, 1)
        x += (STEP + 0.22 * math.log10(1 + gap / 10)) if evt[t] else 0.12
    X[t] = x; prev = t
    # Busy dates get room: several events on one lane on one day spread out after it.
    per = collections.Counter(e['s'] for e in ev if e['t'] == t)
    x += SAME * (max(per.values(), default=1) - 1)
def xat(t):
    if t <= marks[0]: return X[marks[0]]
    if t >= marks[-1]: return X[marks[-1]]
    import bisect
    i = bisect.bisect_right(marks, t) - 1
    if marks[i] == t: return X[t]
    a, b = marks[i], marks[i + 1]
    return X[a] + (X[b] - X[a]) * (t - a) / (b - a)
n = collections.Counter()
for e in ev:
    k = (e['s'], e['t']); e['x'] = round(X[e['t']] + SAME * n[k], 3); n[k] += 1
ticks = []
# ---- the whole story in chapters; the era names on the axis are their short names ----------
chapters = []; story = []
for l in (D / 'chapters.txt').read_text().splitlines():
    if not l or l[0] == '#': continue
    if l[0] == '!': story.append(l[1:]); continue
    if l[0] == '>': chapters.append(dict(zip(('id', 'short', 'title', 'when', 'start', 'pic', 'sp'), l[1:].split('|')), p=[], ev=[])); continue
    c = chapters[-1]; c['p'].append(l.replace('*', ''))
    for kind, code in re.findall(r'\[([\w-]+)(?::([\w-]+))?\|', l):
        if code:
            if code not in (names if kind == 'who' else src if kind == 'title' else ()): errs.append(f"chapter {c['id']}: no {kind} {code}")
        elif kind not in seen: errs.append(f"chapter {c['id']}: no moment {kind}")
        elif seen[kind]['sp'] and not c['sp']: errs.append(f"chapter {c['id']}: {kind} belongs to Doomsday")
        elif kind not in c['ev']: c['ev'].append(kind)
for c in chapters:
    if c['pic'] not in seen: errs.append(f"chapter {c['id']}: no picture moment {c['pic']}")
wall_ = round(min(e['x'] for e in ev if e['src'] == 'dd' and e['t'] >= day('2028-12-02')) - .12, 3)
for y, lab in [(-13.8e9, '13.8 bn years ago'), (-5000, '5000 BC'), (-1260, '1260 BC'), (965, '965'), (1521, '1521')] + [(y, str(y)) for y in [1602, 1693, 1750, 1845, 1893, 1918, 1931, 1939, 1943, 1945, 1949, 1960, 1964, 1970, 1980, 1988, 1992, 1995, 1999, 2002, 2005] + list(range(2008, 2030))]:
    ticks.append([round(xat(y * 365.2425), 3), lab])
byT = collections.defaultdict(list)
for e in sorted(ev, key=lambda e: e['k']): byT[e['src']].append(e)
for l in byT.values():
    for i, e in enumerate(l): e['k'] = i
eras = [[c['short'], 0 if n == 0 else wall_ if c['sp'] else round(xat(day(c['start'])), 3)] for n, c in enumerate(chapters)]
out_ev = []
for e in ev:
    o = {k: e[k] for k in ('id', 'x', 's', 'i', 'k', 'src', 'title', 'who', 'text', 'd', 'pic')}
    if not e['pic']: del o['pic']
    if e['to']: o['to'] = e['to']
    if e['sp']: o['sp'] = 1
    if e['id'] in first: o['o'] = first.index(e['id']) + 1
    out_ev.append(o)
st = []
for k, s in strands.items():
    o = dict(id=k, name=s['name'], short=s['short'], lane=int(s['lane']), c=s['color'], fate=s['fate'], note=s['note'], text=realities.get(k, [0, ''])[1])
    if k in realities: o['why'], o['how'] = realities[k][2:]
    if s['parent']: o['p'] = s['parent']
    if s['start']: o['a'] = round(xat(day(s['start'])), 3)
    if s['end']: o['b'] = round(xat(day(s['end'])), 3)
    o['n'] = sum(e['s'] == k for e in ev)
    st.append(o)
wall = round(min(e['x'] for e in ev if e['src'] == 'dd' and e['t'] >= day('2028-12-02')) - .12, 3)      # where Doomsday begins
errs += [f"{e['id']}: lies behind the Doomsday wall" for e in ev if e['src'] != 'dd' and e['x'] > wall]
data = dict(built='2026-12-20', end=round(X[marks[-1]] + 1, 3), wall=wall, hwr=round(seen['hwr']['x'], 3) if 'hwr' in seen else 0,
    ticks=ticks, eras=eras, story=story, chapters=[dict(id=c['id'], title=c['title'], when=c['when'], ev=c['ev'], pic=seen[c['pic']]['pic'], **({'sp': 1} if c['sp'] else {})) for c in chapters if c['pic'] in seen], strands=st, sources={k: [p[1], p[2], p[3], p[4]] for k, p in src.items()},
    tales=[dict(id=q['id'], n=q['n'], c=q['c'], s=[i for i, _ in q['steps']]) for q in tales],
    people={k: [p[1], p[2], p[3]] + profiles.get(k, ['', '', ''])[1:] for k, p in names.items()}, events=out_ev, groups=groups,
    facts={k: [p[1], p[2], p[3], [c.split('=') for c in p[4].split(';') if c.count('=') == 1]] for k, p in facts.items()},
    frames={k: v[:2] + v[4:] if len(v) == 6 else v[:2] for k, v in frames.items()}, videos={k: [v[2], v[3], v[1]] for k, v in videos.items() if any(e['pic'].startswith(k) for e in ev)})
OUT.parent.mkdir(exist_ok=True)
# The map needs names, dates and links; the long texts go in a second file that loads behind it.
text = dict(e={e['id']: e.pop('text') for e in out_ev}, s={s['id']: [s.pop('text'), s.pop('why', ''), s.pop('how', '')] for s in st},
    g={b['id']: [b['text']] + [p[3] for p in b['rows']] for b in groups}, p={k: p[2] for k, p in profiles.items() if k in names}, f={k: p[3] for k, p in facts.items()}, c={c['id']: c['p'] for c in chapters}, t={q['id']: [q['text']] + [x for _, x in q['steps']] for q in tales})
for p in data['people'].values(): del p[4:]
for f in data['facts'].values(): f[2] = ''
data['groups'] = [{**b, 'text': '', 'rows': [p[:3] for p in b['rows']]} for b in groups]
dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
OUT.write_text(dump(data)); TEXT.write_text(dump(text))
print(f'{len(ev)} events, {len(strands)} realities, {len(src)} titles, {len(names)} names, {len(frames)} frames from {len(videos)} videos; {len(groups)} groups with {sum(len(b["rows"]) for b in groups)} branches; '
      f'{sum(len(e["to"]) for e in ev)} links; {len(tales)} storylines with {sum(len(q["steps"]) for q in tales)} steps; axis {data["end"]}; {OUT.stat().st_size/1024:.0f} + {TEXT.stat().st_size/1024:.0f} KB; {sum(words(e["text"]) for e in ev):,} words')
tally = collections.Counter(e['s'] for e in ev); print('616:', tally['616'], 'elsewhere:', len(ev) - tally['616'])
if errs: print(len(errs), 'problems'); print('\n'.join(errs)); sys.exit(1)
