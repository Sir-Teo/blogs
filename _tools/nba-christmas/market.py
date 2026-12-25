#!/usr/bin/env python3
"""What the betting markets say now, to print beside the forecasts. Never read by the forecasts.
    python market.py OUT.json"""
import json, sys, time, urllib.request
from datetime import datetime, timezone
def get(u):
    for k in range(8):
        try: return json.load(urllib.request.urlopen(u, timeout=60))
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(3 * (k + 1))
E = {'0022600010': '401909097', '0022600011': '401909098', '0022600012': '401909099', '0022600013': '401909100', '0022600014': '401909101'}
CODE = {'SASNYK': '0022600010', 'MIABOS': '0022600011', 'PHILAL': '0022600012', 'OKCMIN': '0022600013', 'DENGSW': '0022600014'}
out = {g: dict(points=[]) for g in E}
for g, e in E.items():
    p = (get(f'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event={e}').get('pickcenter') or [{}])[0]
    out[g] |= dict(provider=p.get('provider', {}).get('name'), spread=p.get('spread'), total=p.get('overUnder'), home_ml=p.get('homeTeamOdds', {}).get('moneyLine'), away_ml=p.get('awayTeamOdds', {}).get('moneyLine'))
for series in ('KXNBAGAME', 'KXNBAPTS'):
    cursor = ''
    while True:
        r = get(f'https://api.elections.kalshi.com/trade-api/v2/markets?series_ticker={series}&status=open&limit=500&cursor={cursor}')
        for m in r.get('markets') or []:
            _, d, tail = m['ticker'].split('-')[:3]
            if not d.startswith('26DEC25'): continue
            g = CODE[d[7:]]; bid, ask = float(m['yes_bid_dollars']), float(m['yes_ask_dollars'])
            if ask - bid > .12 or not ask: continue
            if series == 'KXNBAGAME':
                if tail == d[-3:]: out[g]['kalshi_home'] = round((bid + ask) / 2, 3)
            else: name, line = m['yes_sub_title'].rsplit(': ', 1); out[g]['points'].append([name, int(line.strip('+')), round((bid + ask) / 2, 3)])
        cursor = r.get('cursor')
        if not cursor: break
        time.sleep(1.5)
json.dump(dict(asof=datetime.now(timezone.utc).isoformat()[:16] + 'Z', games=out), open(sys.argv[1], 'w'), ensure_ascii=False)
for g, v in out.items(): print(g, {k: x for k, x in v.items() if k != 'points'}, len(v['points']))
