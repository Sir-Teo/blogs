#!/usr/bin/env python3
"""Who is in and who is out: the league's own injury report where it is in, ESPN's list where it is not.
    python news.py ARCHIVE_FOLDER OUT.json [HH_MMAM]      (needs pypdf, duckdb)"""
import io, json, re, sys, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
import duckdb, pypdf
D, OUT = sys.argv[1:3]
T = {'NYK': (18, '1610612752'), 'SAS': (24, '1610612759'), 'BOS': (2, '1610612738'), 'MIA': (14, '1610612748'), 'LAL': (13, '1610612747'), 'PHI': (20, '1610612755'), 'MIN': (16, '1610612750'), 'OKC': (25, '1610612760'), 'GSW': (9, '1610612744'), 'DEN': (7, '1610612743')}
FULL = {'NYK': 'New York Knicks', 'SAS': 'San Antonio Spurs', 'BOS': 'Boston Celtics', 'MIA': 'Miami Heat', 'LAL': 'Los Angeles Lakers', 'PHI': 'Philadelphia 76ers', 'MIN': 'Minnesota Timberwolves', 'OKC': 'Oklahoma City Thunder', 'GSW': 'Golden State Warriors', 'DEN': 'Denver Nuggets'}
MISSED = [1, .449, .228, .178, .134, .11, .066]
"""How often somebody ruled out last time plays the next game, by games missed in a row, 2022-27."""
def get(u): return urllib.request.urlopen(u, timeout=60).read()
def key(n): return re.sub(r'\b(jr|sr|ii|iii|iv)\b|[^a-z]', '', re.sub(r"[.'’-]", '', unicodedata.normalize('NFKD', n or '').encode('ascii', 'ignore').decode().lower()))
B = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/'
with ThreadPoolExecutor(6) as pool:
    rost = dict(zip(T, pool.map(lambda v: json.loads(get(f'{B}teams/{v[0]}/roster')), T.values()))); injuries = json.loads(get(B + 'injuries'))
q = lambda s: duckdb.sql(s).fetchall()
ids = {}
for y in (2025, 2026, 2027):
    for p, n in q(f"select player_id, name from '{D}/player_seasons-{y}.parquet'"): ids[key(n)] = (str(p), n)
roster, names, unknown = {}, {}, []
for t, r in rost.items():
    for a in r['athletes']:
        k = ids.get(key(a['displayName']))
        if k: roster[k[0]] = T[t][1]; names[k[0]] = k[1]
        else: unknown.append((t, a['displayName']))
def report():
    et = datetime.now(timezone.utc) - timedelta(hours=5)
    for back in range(0, 40):
        s = et.replace(minute=et.minute // 15 * 15) - timedelta(minutes=15 * back); 
        if len(sys.argv) > 3: s = datetime.strptime('2026-12-24 ' + sys.argv[3], '%Y-%m-%d %I_%M%p')
        try: return s.strftime('%b %-d, %-I:%M %p ET'), '\n'.join(p.extract_text() for p in pypdf.PdfReader(io.BytesIO(get(s.strftime('https://ak-static.cms.nba.com/referee/injury/Injury-Report_%Y-%m-%d_%I_%M%p.pdf')))).pages)
        except urllib.error.HTTPError: pass
at, text = report(); words = ' '.join(text.split()); words = words[words.find('12/25/2026'):]; cut = words.find('12/26/2026'); words = words[:cut] if cut > 0 else words
status, why, filed = {}, {}, {}
marks = sorted((words.find(n), t) for t, n in FULL.items() if words.find(n) >= 0)
for (i, t), nxt in zip(marks, [*marks[1:], (len(words), None)]):
    part = words[i + len(FULL[t]):nxt[0]]; filed[t] = 'NOT YET SUBMITTED' not in part[:40]
    if not filed[t]: continue
    found = list(re.finditer(r"([A-Z][\w'’.\-]*(?: (?:Jr\.?|Sr\.?|II|III|IV))?), ([A-Z][\w'’.\-]*) (Out|Doubtful|Questionable|Probable|Available)\b", part))
    for a, b in zip(found, [*found[1:], None]):
        k = ids.get(key(a[2] + a[1]))
        if not k: unknown.append((t, a[0])); continue
        status[k[0]] = a[3]; why[k[0]] = part[a.end():b.start() if b else None].strip(' -').split(' /')[0][:80]; names[k[0]] = k[1]
missed = {}
for t in injuries['injuries']:
    a = next((a for a, n in FULL.items() if n == t['displayName']), None)
    if not a or filed.get(a): continue
    for i in t['injuries']:
        k = ids.get(key(i['athlete']['displayName']))
        if not k: unknown.append((a, i['athlete']['displayName'])); continue
        back = i.get('details', {}).get('returnDate') or '9'
        gs = [r[0] for r in q(f"select distinct game_id, game_date from '{D}/player_game_logs-2027.parquet' where team_id='{T[a][1]}' and game_id like '002%' order by game_date desc limit 6")]
        on = {r[0] for r in q(f"select game_id from '{D}/player_game_logs-2027.parquet' where player_id='{k[0]}' and min>0")}
        n = next((j for j, g in enumerate(gs) if g in on), 6); missed[k[0]] = n
        status[k[0]] = ('Questionable' if n == 0 else round(MISSED[n], 3)) if back <= '2026-12-25' else 'Out'; why[k[0]] = i.get('details', {}).get('type', '')
json.dump(dict(asof=datetime.now(timezone.utc).isoformat()[:16] + 'Z', report=at, filed=filed, status=status, why=why, roster=roster, names=names, unknown=unknown), open(OUT, 'w'), ensure_ascii=False, indent=1)
print(at, filed); print('unknown', unknown)
for p, s in status.items(): print(roster.get(p), names.get(p, p), s, '|', why.get(p))
