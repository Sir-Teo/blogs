#!/usr/bin/env python3
"""Compile the Teyvat wiki offline: python3 _tools/teyvat/build_wiki.py

Reads wiki/pages.txt, wiki/entries.json, wiki/events.json, wiki/eras.txt and wiki/chapters.txt,
checks every link between them, and writes assets/data/teyvat-wiki.json (names, dates and
links) and assets/data/teyvat-wiki-text.json (everything there is to read)."""
import json, pathlib, re, sys
B = pathlib.Path(__file__).resolve().parent; W = B / 'wiki'; OUT = B.parents[1] / 'assets/data'
LANES = 'world mondstadt liyue inazuma sumeru fontaine natlan nodkrai snezhnaya khaenriah'.split()
rows = lambda f: [l for l in (W / f).read_text().splitlines() if l and l[0] != '#']
err = []
stories = {s['ids'][0]: s for s in json.loads((OUT / 'teyvat.json').read_text())['stories']}
faces = {p['name']: i for i, p in enumerate(json.loads((B / 'people.json').read_text()))}
faces.update({'Ei': faces['Raiden Shogun'], 'Raiden Ei': faces['Raiden Shogun'], 'Scaramouche': faces['Wanderer'], 'Lesser Lord Kusanali': faces['Nahida']})
pages = {}
for l in rows('pages.txt'):
    i, kind, land = l.split('|'); pages[i] = (kind, land)
    if land not in LANES: err.append(f'{i}: nation {land}')
text = {e['id']: e for e in json.loads((W / 'entries.json').read_text())}
events = json.loads((W / 'events.json').read_text())
eras = [dict(zip(('id', 'name', 'short', 'when'), l.split('|'))) for l in rows('eras.txt')]; era = {e['id']: i for i, e in enumerate(eras)}
events.sort(key=lambda e: (era[e['era']], e['sort'])); ev = {e['id']: e for e in events}; pos = {e['id']: i for i, e in enumerate(events)}
if len(ev) != len(events): err.append('two events share an id')
err += [f'page without text: {i}' for i in pages if i not in text] + [f'text without page: {i}' for i in text if i not in pages]

def links(t, where):
    for i in re.findall(r'\[\[([\w-]+)', t):
        if i not in text: err.append(f'{where}: no page {i}')
    for i in re.findall(r'\[event:([\w-]+)', t):
        if i not in ev: err.append(f'{where}: no event {i}')
    if re.search(r"'''|\{\{|—|\[\[[^\]]*$", t): err.append(f'{where}: stray markup')

def article(t):  # a bare link to 'The Abyss' reads 'the Abyss' inside a sentence, and 'Abyss' after 'the' or 'his'
    def f(m):
        name = text[m[2]]['name'] if m[2] in text else ''
        if not name.startswith('The '): return m[0]
        before = t[:m.start()] + m[1]
        if re.search(r"(?i)(\b(the|a|an|his|her|their|its|this|that|own|my|of all)|'s) $", before): return f'{m[1]}[[{m[2]}|{name[4:]}]]'
        return m[0] if not before.strip() or re.search(r'([.!?:]|~~)["”’]?\s*$', before) or before.endswith('~~') else f'{m[1]}[[{m[2]}|the {name[4:]}]]'
    return re.sub(r'(\s|^|~~|[("“])\[\[([\w-]+)\]\]', f, t)

def told(ids, where):
    for i in ids:
        if i not in stories: err.append(f'{where}: no quest {i}')
    return ids

for i, e in text.items():
    links(e['body'] + e['one'] + ' '.join(v for _, v in e['facts']), i); told(e['told'], i)
for e in events:
    links(e['text'], e['id']); told(e['told'], e['id'])
    if set(e['lanes']) - set(LANES) or not e['lanes']: err.append(f"{e['id']}: lanes {e['lanes']}")
    err += [f"{e['id']}: no page {w}" for w in e['who'] if w not in text]
    for t in e['to']:
        if t not in ev: err.append(f"{e['id']}: leads to unknown {t}")
        elif pos[t] <= pos[e['id']]: err.append(f"{e['id']} leads to {t}, which is earlier")

for e in text.values(): e['body'] = article(e['body']); e['one'] = article(e['one']); e['facts'] = [[k, article(v)] for k, v in e['facts']]
for e in events: e['text'] = article(e['text'])

story, chapters, words = [], [], {}
for l in rows('chapters.txt'):
    if l[0] == '!': story.append(l[1:]); links(l, 'introduction'); continue
    if l[0] == '>':
        i, title, when, pic = l[1:].split('|'); chapters.append(dict(id=i, title=title, when=when, pic=int(pic), ev=[])); words[i] = []; continue
    links(l, chapters[-1]['id']); words[chapters[-1]['id']].append(l)
    for i in re.findall(r'\[event:([\w-]+)', l):
        if i not in chapters[-1]['ev']: chapters[-1]['ev'].append(i)
inch = {i for c in chapters for i in c['ev']}
if err: print('\n'.join(err)); sys.exit(f'{len(err)} problems')

used = {i for e in [*text.values(), *events] for i in e['told']}
def entry(i):
    e = text[i]; out = dict(id=i, name=e['name'], type=pages[i][0], land=pages[i][1], one=e['one'])
    if e['aka']: out['aka'] = e['aka']
    if e['name'] in faces and pages[i][0] in ('person', 'god') and i != 'durin-dragon': out['face'] = faces[e['name']]
    return out
data = dict(eras=eras, story=story, chapters=chapters, start=rows('start.txt'), entries=[entry(i) for i in pages],
            events=[dict(id=e['id'], era=era[e['era']], when=e['when'], lanes=e['lanes'], imp=e['imp'], title=e['title'], who=e['who'], to=e['to'], sure=e['sure']) for e in events],
            told={i: s['title'] for i, s in stories.items()})
body = dict(chapters=words, entries={i: dict(facts=e['facts'], body=e['body'], told=e['told'], src=e['src']) for i, e in text.items()},
            events={e['id']: dict(text=e['text'], told=e['told'], src=e['src']) for e in events})
for f, d in (('teyvat-wiki', data), ('teyvat-wiki-text', body)):
    (OUT / f'{f}.json').write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
n = len(re.findall(r"[\w'’-]+", re.sub(r'\[\[[\w-]+\|?|\[event:[\w-]+\|', '', ' '.join([e['one'] + ' ' + e['body'] + ' ' + ' '.join(' '.join(f) for f in e['facts']) for e in text.values()] + [e['title'] + ' ' + e['text'] for e in events] + [p for c in words.values() for p in c]))))
print(f"{len(text)} pages, {len(events)} events with {sum(len(e['to']) for e in events)} links, {len(chapters)} chapters covering {len(inch)} events, {len(used)} of {len(stories)} quest recaps linked, {n:,} words;",
      ' + '.join(f"{(OUT / f'{f}.json').stat().st_size // 1024} KB" for f in ('teyvat-wiki', 'teyvat-wiki-text')))
