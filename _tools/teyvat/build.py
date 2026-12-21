"""Compile the English 7.3 catalogue, original recaps and portrait index offline."""
from pathlib import Path
from collections import Counter
import json

base = Path(__file__).resolve().parent
dest = base.parents[1] / 'assets/data/teyvat.json'
quests = json.loads((dest.parent/'teyvat-quests.json').read_text())
stories, paths, used = [], [], set()


def expand(ids):
    """Expand abbreviated inclusive ranges, e.g. 73697-702."""
    for word in ids.replace(',', ' ').split():
        start, _, suffix = word.partition('-')
        end = start[:-len(suffix)] + suffix if suffix else start
        assert int(end) >= int(start), word
        yield from map(str, range(int(start), int(end) + 1))


for name in ('stories', 'shorts'):
    for line in (base/f'{name}.txt').read_text().splitlines():
        if line.startswith('# '):
            kind = line[2:]
            continue
        region, ids, title, body = line.split('|')
        ids = list(expand(ids))
        assert len(set(ids)) == len(ids) and not set(ids) & used, line
        assert ids and all(i in quests for i in ids), line
        assert 0 <= int(region) < 8 and len(body) > 90 and title, line
        used.update(ids)
        story = dict(r=int(region), ids=ids, title=title, body=body, kind=kind)
        if name == 'shorts':
            story['short'] = True
        stories.append(story)
assert used == set(quests), set(quests) - used

history = []
for line in (base/'history.txt').read_text().splitlines():
    region, slug, era, title, body, related = line.split('|')
    assert any(s['ids'][0] == related for s in stories)
    assert slug not in history and slug not in used and 0 <= int(region) < 8
    history.append(slug)
    stories.append(dict(r=int(region), ids=[slug], title=title, body=body,
                        kind='History', era=era, related=related))

primary = {s['ids'][0] for s in stories}
for line in (base/'paths.txt').read_text().splitlines():
    title, steps = line.split('|')
    ids = history if steps == 'HISTORY' else steps.split()
    assert len(ids) == len(set(ids)) and set(ids) <= primary, (title, set(ids)-primary)
    paths.append(dict(title=title, ids=ids))

journey = {s['ids'][0]: s for s in stories if s['kind'] == 'Journey'}
for line in (base/'connections.txt').read_text().splitlines():
    origin, related, note = line.split('|')
    assert origin in journey and related in primary and origin != related and note, line
    assert 'related' not in journey[origin], line
    journey[origin].update(related=related, note=note)
assert all('note' in s for s in journey.values())

guides = {
    'gamesradar': 'https://www.gamesradar.com/genshin-impact-hangout-event-dialogue-options-endings/',
    'gosunoob': 'https://www.gosunoob.com/genshin-impact/heizou-hangout-all-endings-2-8/',
}
hangouts = {s['ids'][0]: s for s in stories if s['kind'] == 'Hangout'}
for line in (base/'hangouts.txt').read_text().splitlines():
    if line.startswith('# '):
        _, quest, source = line.split()
        assert source in guides or source.isdigit()
        url = guides.get(source, 'https://gamewith.net/genshin-impact/article/show/' + source)
        entry = hangouts[quest]
        assert 'routes' not in entry
        entry.update(guide=url, routes=[])
    else:
        route, outcome = line.split('|')
        assert route and outcome and all(r[0] != route for r in entry['routes'])
        entry['routes'].append([route, outcome])
for i, story in hangouts.items():
    assert len(story['routes']) == (6 if i in {'103201','103401','103402','103601','105301','105001','107401'} else 5)
print(sum(len(s['routes']) for s in hangouts.values()), 'Hangout outcomes')

people = json.loads((base/'people.json').read_text())
assert len(people) == len(set(p['icon'] for p in people)) <= 12 * 11
for p in people:
    assert p['ids'] and set(p['ids']) <= used, p
    del p['icon']  # Sprite positions follow array order.
print(Counter(s['kind'] for s in stories), len(stories), 'stories;', len(used), 'linked records;',
      len(paths), 'paths;', len(people), 'portraits')
dest.write_text(json.dumps(dict(stories=stories, paths=paths, people=people),
                           ensure_ascii=False, separators=(',', ':'))+'\n')
