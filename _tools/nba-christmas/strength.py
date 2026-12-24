#!/usr/bin/env python3
"""Who wins and how much is scored: StatsEye's strength filter, walked through six seasons.

Run inside a StatsEye checkout with the archive in .data/nba:
    PYTHONPATH=. .venv/bin/python .../strength.py OUT.json

Every forecast uses only what was public 30 minutes before its game (results count 12 hours after
a tip). The Christmas games are asked with what is known now. Past closing lines teach the filter;
no line of a game being forecast is read."""
import json, math, sys, time
from collections import defaultdict
from datetime import datetime, timezone
import duckdb, numpy as np
from statseye.presets import preset
from statseye.skill import Contest, Skill
from statseye.squad import Squad
from statseye.totals import Totals

D = '.data/nba'; YEARS = range(2022, 2028); NOW = time.time()
RATES = ('pts', 'fga', 'fta', 'fg3m', 'ast', 'oreb', 'dreb', 'tov', 'stl', 'blk', 'pf', 'plus_minus')
MEAN = dict(pts=.47, fga=.37, fta=.092, fg3m=.053, ast=.11, oreb=.044, dreb=.14, tov=.057, stl=.032, blk=.021, pf=.084, plus_minus=0.0)
CHANCE = {'Out': 0.0, 'Doubtful': 0.02, 'Questionable': 0.57, 'Probable': 0.92, 'Available': 1.0}
db = duckdb.connect(); db.execute("set timezone='UTC'")

def load():
    games, logs, news, camps = [], defaultdict(lambda: defaultdict(dict)), defaultdict(list), defaultdict(dict)
    for y in YEARS:
        lines = {g: (-s if s is not None else None, t) for g, s, t in db.sql(f"select game_id, any_value(close_spread), any_value(close_total) from '{D}/betting_lines-{y}.parquet' where close_spread is not null group by 1").fetchall()}
        done = set()
        for g, p, t, at, *x in db.sql(f"select game_id, player_id, team_id, epoch(game_date::timestamp), coalesce(min,0), {','.join(f'coalesce({k},0)' for k in RATES)} from '{D}/player_game_logs-{y}.parquet' where game_id[1:3] in ('001','002') order by 4,1,2").fetchall():
            if g[:3] == '001': camps[at + 1.5 * 86400, g, str(t)][str(p)] = np.array(x, float)
            else: logs[g][str(t)][str(p)] = np.array(x, float); done.add(g)
        for g, at, p, t, s in db.sql(f"select game_id, epoch(report_time), player_id, team_id, status from '{D}/injury_report-{y}.parquet' where player_id is not null and game_id[1:3]='002' order by 2").fetchall():
            news[g].append((at, str(p), str(t), s))
        score = {(g, str(t)): p for g, t, p in db.sql(f"select game_id, team_id, pts from '{D}/team_game_logs-{y}.parquet'").fetchall()}
        for g, at, h, a, n in db.sql(f"select game_id, epoch(start_time), home_team_id, away_team_id, neutral_site from '{D}/schedule-{y}.parquet' where game_id[1:3]='002' order by 2,1").fetchall():
            h, a = str(h), str(a); r = (score[g, h], score[g, a]) if g in done else None
            games.append(dict(id=g, y=y, tip=at, ready=at + 43200, h=h, a=a, neutral=bool(n), pts=r, line=lines.get(g, (None, None))))
    return games, logs, news, sorted(camps.items(), key=lambda kv: kv[0])

EDGES = [-24.5, -19.5, -15.5, -11.5, -7.5, -5.5, -2.5, 0, 2.5, 5.5, 7.5, 11.5, 15.5, 19.5, 24.5]; STEPS = [-30, -20, -12, -4, 4, 12, 20, 30]
def cuts(f, tt):
    """The two forecasts as chances of falling between a few edges."""
    te = [round(tt.mean + s) + .5 for s in STEPS]; share = lambda f, e: np.diff([0, *(1 - f.above(x) for x in e), 1]).tolist()
    return dict(margin=share(f, EDGES), te=te, total=share(tt, te))

class Walk:
    def __init__(self):
        self.games, self.logs, self.news, self.camps = load()
        self.book = Squad(240.0, 40.0, MEAN); self.model = Skill(preset('nba')); self.last = {}
        self.totals = Totals(typical=226, scale=19.5)
        self.done = sorted((g for g in self.games if g['pts'] and g['ready'] <= NOW), key=lambda g: (g['ready'], g['id'])); self.i = self.j = 0
        self.asked = {}
        prev = {}
        for g in self.games:
            for s in 'ha':
                k = g['y'], g[s]; gap = min(10, (g['tip'] - prev[k]) / 86400) if k in prev else 10; prev[k] = g['tip']; g['rest_' + s] = gap
    def contest(self, g, sides):
        f = {'back_to_back': float(g['rest_h'] <= 1.4) - float(g['rest_a'] <= 1.4), 'short_rest': float(g['rest_h'] <= 5) - float(g['rest_a'] <= 5)}
        f |= {f'r_{k}': v / 5 for k, v in self.book.factors(*sides).items()}
        home, away = ({f'team:{t}': 1.0, **{f'player:{p}': x / 48 for p, x in s.items()}} for t, s in zip((g['h'], g['a']), sides))
        return Contest(g['id'], g['tip'] - 1800, str(g['y']), home, away, g['neutral'], f)
    def finish(self, g):
        final = {p: s for _, p, _t, s in self.news[g['id']]}; box = self.logs[g['id']]
        sides = [self.book.usual(t, {p: x[0] for p, x in box[t].items() if x[0] > 0}) for t in (g['h'], g['a'])]
        spread, total = g['line']; m = g['pts'][0] - g['pts'][1]
        self.model.learn(self.contest(g, sides), m, spread)
        self.totals.learn(g['id'], g['tip'], str(g['y']), g['h'], g['a'], sum(g['pts']), total)
        for t in (g['h'], g['a']): self.book.played(t, {p: (x[0], x[1:]) for p, x in box[t].items() if x[0] > 0}, {p for p, s in final.items() if s in ('Out', 'Doubtful', 'Questionable')})
    def until(self, at):
        while (self.i < len(self.done) and self.done[self.i]['ready'] <= at) or (self.j < len(self.camps) and self.camps[self.j][0][0] <= at):
            first = self.done[self.i]['ready'] if self.i < len(self.done) else math.inf
            if self.j < len(self.camps) and self.camps[self.j][0][0] <= min(first, at):
                (_, _, t), x = self.camps[self.j]; self.book.camped(t, x); self.j += 1
            else: self.finish(self.done[self.i]); self.i += 1
    def ask(self, g, status):
        for p, t in g.get('joined', {}).items(): self.book.join(p, t)
        sides = [self.book.expected(t, status) for t in (g['h'], g['a'])]; c = self.contest(g, sides)
        return self.model.forecast(c), self.totals.forecast(g['id'], g['tip'], str(g['y']), g['h'], g['a']), sides
    def run(self):
        out = []
        for g in self.games:
            if not g['pts'] or g['ready'] > NOW: continue
            self.until(g['tip'] - 1800); status = {}
            for at, p, t, s in self.news[g['id']]:
                if at <= g['tip'] - 1800 and t in (g['h'], g['a']): status[p] = CHANCE.get(s, 1.0); self.book.join(p, t)
            f, tt, _ = self.ask(g, status)
            out.append((g, f.home, f.mean, tt.mean, tt.range(.8), f.range(.8), cuts(f, tt)))
        self.until(NOW); return out

phi = lambda x: .5 * (1 + math.erf(x / 2 ** .5))
def record(rows, year):
    r = [x for x in rows if x[0]['y'] == year and x[0]['line'][0] is not None]; won = np.array([x[0]['pts'][0] > x[0]['pts'][1] for x in r]); m = np.array([x[0]['pts'][0] - x[0]['pts'][1] for x in r]); t = np.array([sum(x[0]['pts']) for x in r])
    p = np.array([x[1] for x in r]); q = np.array([phi(x[0]['line'][0] / 13) for x in r]); ll = lambda p: float(-np.log(np.where(won, p, 1 - p)).mean())
    lt = np.array([x[0]['line'][1] or np.nan for x in r], float)
    return dict(games=len(r), right=int(((p > .5) == won).sum()), line_right=int(((q > .5) == won).sum()), loss=ll(p), line_loss=ll(q), home=float(won.mean()),
        margin_mae=float(abs(m - [x[2] for x in r]).mean()), line_margin_mae=float(abs(m - [x[0]['line'][0] for x in r]).mean()),
        total_mae=float(abs(t - [x[3] for x in r]).mean()), line_total_mae=float(np.nanmean(abs(t - lt))), total_bias=float((np.array([x[3] for x in r]) - t).mean()), total_in80=float(np.mean([x[4][0] <= s <= x[4][1] for x, s in zip(r, t)])), margin_in80=float(np.mean([x[5][0] <= s <= x[5][1] for x, s in zip(r, m)])),
        bins=[[float(p[k].mean()), float(won[k].mean()), int(k.sum())] for lo in range(0, 10) if (k := (p >= lo / 10) & (p < (lo + 1) / 10)).any()])

if __name__ == '__main__':
    w = Walk(); rows = w.run()
    for y in YEARS: print(y, {k: (round(v, 4) if isinstance(v, float) else v) for k, v in record(rows, y).items() if k != 'bins'})
