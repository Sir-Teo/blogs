#!/usr/bin/env python3
"""Chinese copies of the two big databases (the MCU timeline and Teyvat).

    python3 _tools/zh/data.py split DIR   write the texts that have no translation yet to DIR, in chunks
    python3 _tools/zh/data.py join DIR    check the finished chunks in DIR and add them to _tools/zh/data/
    python3 _tools/zh/data.py terms FILE  the agreed names that occur in one chunk
    python3 _tools/zh/data.py build       write assets/data/zh/*.json from the English files and _tools/zh/data/

_tools/zh/data/<set>.json maps each English text to its Chinese one, so a changed English text shows up as missing."""
import glob, json, os, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]; D = ROOT / 'assets/data'; T = ROOT / '_tools/zh/data'
load = lambda p: json.loads(pathlib.Path(p).read_text())
FILES = {'mcu-timeline': 'mcu', 'mcu-timeline-text': 'mcu', 'teyvat-wiki': 'teyvat', 'teyvat-wiki-text': 'teyvat', 'teyvat': 'teyvat', 'teyvat-quests': 'teyvat'}
SIZE = 17000

def fields(name, d):
    """Every text to read, as (holder, key, group, note). Ids, file names and video titles are left out."""
    def lst(o, *idx, g, note=''):
        for i in (idx or range(len(o))):
            if i < len(o) and isinstance(o[i], str) and o[i]: yield o, i, g, note
    def key(o, *ks, g, note=''):
        for k in ks:
            if isinstance(o.get(k), str) and o[k]: yield o, k, g, note
    if name == 'mcu-timeline':
        for t in d['ticks']: yield from lst(t, 1, g='names', note='date on the axis')
        for t in d['eras']: yield from lst(t, 0, g='names', note='short name of an age')
        yield from lst(d['story'], g='story')
        for c in d['chapters']: yield from key(c, 'title', 'when', g='story', note='chapter ' + c['id'])
        for s in d['strands']: yield from key(s, 'name', 'short', g='names', note='a reality'); yield from key(s, 'note', g='story')
        for s in d['sources'].values(): yield from lst(s, 0, 3, g='names', note='film or series')
        for s in d['tales']: yield from key(s, 'n', g='story', note='name of a storyline')
        for s in d['people'].values(): yield from lst(s, 0, g='names', note='character, team, place or object'); yield from lst(s, 3, g='actors', note='actors')
        for e in d['events']: yield from key(e, 'title', g='src:' + e['src'], note='title of moment ' + e['id']); yield from key(e, 'd', g='names', note='date')
        for b in d['groups']:
            yield from key(b, 'label', g='groups', note='name of a group of small branches')
            for r in b['rows']: yield from lst(r, 0, 1, g='groups', note='row of ' + b['label'])
        for s in d['facts'].values(): yield from lst(s, 0, 1, g='actors', note='director, writer or length')
    elif name == 'mcu-timeline-text':
        src = {e['id']: e['src'] for e in load(D / 'mcu-timeline.json')['events']}
        for i in d['e']: yield d['e'], i, 'src:' + src[i], 'text of moment ' + i
        for k, g in (('p', 'people'), ('f', 'films'), ):
            for i in d[k]: yield d[k], i, g, i
        for k, g in (('s', 'groups'), ('g', 'groups'), ('c', 'story'), ('t', 'story')):
            for i in d[k]: yield from lst(d[k][i], g=g, note=k + ' ' + i)
    elif name == 'teyvat-wiki':
        for e in d['eras']: yield from key(e, 'name', 'short', 'when', g='chapters', note='an age')
        yield from lst(d['story'], g='chapters')
        for c in d['chapters']: yield from key(c, 'title', 'when', g='chapters', note='chapter ' + c['id'])
        for e in d['entries']: yield from key(e, 'name', g='names', note='wiki page ' + e['id']); yield from lst(e.get('aka') or [], g='aka', note='other name of ' + e['name']); yield from key(e, 'one', g='wiki:' + e['land'], note='page ' + e['name'])
        for e in d['events']: yield from key(e, 'title', g='era:%02d' % e['era'], note='title of event ' + e['id']); yield from key(e, 'when', g='dates', note='date')
        for i in d['told']: yield d['told'], i, 'told', 'recap title'
    elif name == 'teyvat-wiki-text':
        w = load(D / 'teyvat-wiki.json'); land = {e['id']: e['land'] for e in w['entries']}; era = {e['id']: e['era'] for e in w['events']}
        for i in d['chapters']: yield from lst(d['chapters'][i], g='chapters', note='chapter ' + i)
        for i, e in d['entries'].items():
            for f in e.get('facts') or []: yield from lst(f, 0, 1, g='wiki:' + land[i], note='fact on page ' + i)
            yield from key(e, 'body', g='wiki:' + land[i], note='page ' + i); yield from lst(e.get('src') or [], g='pages')
        for i, e in d['events'].items(): yield from key(e, 'text', g='era:%02d' % era[i], note='event ' + i); yield from lst(e.get('src') or [], g='pages')
    elif name == 'teyvat':
        for s in d['stories']:
            yield from key(s, 'title', g='told', note='recap title'); yield from key(s, 'body', 'note', g='told', note='recap ' + s['title']); yield from key(s, 'era', g='dates')
            for r in s.get('routes') or []: yield from lst(r, g='told', note='route in ' + s['title'])
        for p in d['paths']: yield from key(p, 'title', g='told', note='name of a thread')
        for p in d['people']: yield from key(p, 'name', g='names', note='character')
    elif name == 'teyvat-quests':
        for q in d if isinstance(d, list) else d.values():
            yield from key(q, 'title', 'label', g='pages'); yield from lst(q.get('parts') or [], g='pages'); yield from lst(q.get('cast') or [], g='pages')

MARK = re.compile(r'\[\[[\w-]+|\[(?:event:|who:|title:)?[\w-]+\||~~')
def marks(s): return sorted(MARK.findall(s))
def memory(name): p = T / f'{name}.json'; return load(p) if p.exists() else {}
def save(p, o): p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(o, ensure_ascii=False, indent=0, sort_keys=True) + '\n')

def split(out):
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True); left = {}
    for f, s in FILES.items():
        known = memory(s)
        for o, k, g, note in fields(f, load(D / f'{f}.json')):
            if o[k] not in known and re.search('[A-Za-z]', o[k]): left.setdefault((s, g.split(':')[0] if g[:4] in ('src:', 'era:', 'wiki') else g), {}).setdefault(g, {}).setdefault(o[k], note)
    for (s, g), subs in left.items():
        chunks, size = [[]], 0
        for sub in subs.values():
            for en, note in sub.items():
                n = len(en.split())
                if size + n > SIZE * (1 if len(sub) < 400 else 1) and chunks[-1]: chunks.append([]); size = 0
                chunks[-1].append({'n': len(chunks[-1]), 'about': note, 'en': en}); size += n
        for i, c in enumerate(chunks):
            p = out / f'{s}.{g}.{i:02d}.json'; p.write_text(json.dumps(c, ensure_ascii=False, indent=0)); print(p.name, len(c), sum(len(x['en'].split()) for x in c), 'words')

def problems(en, zh):
    out = []
    if not isinstance(zh, str) or not zh.strip(): return ['empty']
    if marks(en) != marks(zh): out.append(f'links changed: {[m for m in marks(en) if m not in marks(zh)]} {[m for m in marks(zh) if m not in marks(en)]}')
    if len(en.split()) > 12 and not re.search('[\u4e00-\u9fff]', zh): out.append('still English')
    if len(en.split()) > 30 and len(re.findall('[\u4e00-\u9fff]', zh)) < .75 * len(en.split()): out.append('much shorter than the English')
    if re.search(r'[\u4e00-\u9fff][,;:?!](?!\d)', zh): out.append('half-width punctuation')
    if re.search(r' [，。；：、]|[，。；：、] ', zh): out.append('space beside punctuation')
    return out

def join(src, write=True):
    bad = 0
    for p in sorted(glob.glob(str(src) + '/*.json')):
        if p.endswith('.zh.json'): continue
        q = p[:-5] + '.zh.json'; name = os.path.basename(p); c = load(p)
        if not os.path.exists(q): print('no translation yet:', name); continue
        zh = load(q); out = {}
        for x in c:
            z = zh.get(str(x['n'])); e = problems(x['en'], z)
            if e: bad += 1; print(name, x['n'], '; '.join(e), '|', x['en'][:60])
            if z and 'empty' not in e and not any(y.startswith('links') for y in e): out[x['en']] = z
        if write: s = name.split('.')[0]; m = memory(s); m.update(out); save(T / f'{s}.json', m)
        print(name, f'{len(out)}/{len(c)}')
    return bad

def terms(p):
    """The agreed names that occur in one chunk."""
    s = os.path.basename(p).split('.')[0]; text = ' '.join(x['en'] for x in load(p))
    for en, zh in sorted(memory(s).items()):
        if len(en) > 2 and len(en.split()) < 8 and re.search(r'(?<!\w)' + re.escape(en) + r'(?!\w)', text): print(en, '=', zh)

def build():
    (D / 'zh').mkdir(exist_ok=True)
    for f, s in FILES.items():
        d = load(D / f'{f}.json'); known = memory(s); miss = n = 0
        if f == 'teyvat':
            for p in d['people']: p['en'] = p['name']
        if f == 'teyvat-wiki':
            for e in d['entries']: e['en'] = ' '.join([e['name'], *(e.get('aka') or [])])
        for o, k, g, note in list(fields(f, d)):
            # 'source:Logan' is the film and 'Logan' the man.
            z = (note == 'film or series' and known.get('source:' + o[k])) or known.get(o[k]); n += 1
            if z and note.startswith('date'): z = re.sub(r'(?<=\d) (?=[年月日])|(?<=[年月日]) (?=\d)', '', z)
            if note.startswith('chapter') and re.fullmatch(r'\d{4}', o[k]): z = o[k] + ' 年'
            if g == 'pages' and z and f == 'teyvat-wiki-text' and z != o[k]: z = f'{z}|{o[k]}'  # the wiki's own title is its address
            if z: o[k] = z
            elif re.search('[A-Za-z]', o[k]): miss += 1
        (D / 'zh' / f'{f}.json').write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':'))); print(f, f'{n - miss} of {n} texts in Chinese')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['split']: split(a[1])
    elif a[:1] == ['join']: sys.exit(bool(join(a[1])))
    elif a[:1] == ['check']: sys.exit(bool(join(a[1], False)))
    elif a[:1] == ['terms']: terms(a[1])
    elif a[:1] == ['build']: build()
    else: print(__doc__)
