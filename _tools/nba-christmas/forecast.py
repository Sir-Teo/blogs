#!/usr/bin/env python3
"""Everything StatsEye can say about the five Christmas games of 2026, and how it did this season.

Run inside a StatsEye checkout (archive in .data/nba, model and features built as in README.md):
    PYTHONPATH=.:TOOLS .venv/bin/python TOOLS/forecast.py record|games NEWS.json OUT.json

NEWS.json: {"asof": iso, "status": {player_id: status or chance}, "roster": {player_id: team_id}}"""
import copy, json, math, os, sys
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
import duckdb, numpy as np
from statseye.core import canonical, digest
from statseye.predict import distribution, forecast
from research.paths import engine
from strength import CHANCE, D, EDGES, NOW, Walk, cuts, phi, record

GAMES = ['0022600010', '0022600011', '0022600012', '0022600013', '0022600014']
STATS = ['pts', 'reb', 'ast', 'fg3m']; COL = {'min': 0, 'pts': 1, 'reb': 2, 'ast': 3, 'fg3m': 4}
MODEL = json.load(open('.data/models/nba-2027.json'))
db = duckdb.connect()

def top_five():
    """How often each player was among a side's five with most minutes: a stand-in for starting."""
    seen = defaultdict(list)
    for p, t, k in db.sql(f"select player_id, team_id, row_number() over (partition by game_id, team_id order by min desc) from '{D}/player_game_logs-2027.parquet' where min>0 and game_id like '002%' order by game_date").fetchall(): seen[str(p)].append(k <= 5)
    return {p: (sum(v[-10:]) + .5) / (len(v[-10:]) + 1) for p, v in seen.items()}
START = top_five()
TIE, JITTER = 2.0, .15
JS = tuple(map(float, os.environ.get('JITTERS', str(JITTER)).split(',')))

def side(pred, roles):
    """The twenty likeliest of a side, as the path simulator wants them."""
    ps = sorted((p for p in roles if pred[p]['play'] > .02 and pred[p]['if_playing'] and pred[p]['if_playing']['min'] > 0), key=lambda p: -pred[p]['expected']['min'])[:engine.MAX]
    x = np.zeros((engine.MAX, 8)); q = np.zeros((engine.MAX + 1,) * 2)
    for i, p in enumerate(ps):
        v = pred[p]['if_playing']; m = min(44, max(1, v['min']))
        x[i] = [pred[p]['play'], START.get(p, .05), m, v['pts'], v['reb'], v['ast'], v['fg3m'], v['pts'] * .72 + .5]
    n = len(ps); s = x[:n, 1]
    for i in range(n):
        for j in range(n + 1): q[i, j] = 0 if i == j else s[i] * (x[j, 2] * (1.02 - x[j, 1]) if j < n else 2)
    return ps, x, q / q.sum()

def agree(x, points):
    """Make a side's forecasts add up to 240 minutes and to its own score. What there is too much
    or too little of is taken from the bench first, whose forecasts forget that all of it is there."""
    x = x.copy(); play, main = x[:, 0], x[:, 2] >= 24
    for col, goal, cols in ((2, 240.0, [2, 3, 4, 5, 6, 7]), (3, points, [3, 6, 7])):
        for who, lo, hi in ((~main, .45, 1.3), (x[:, 2] > 0, .8, 1.25)):
            have = (play * x[:, col])[who].sum(); rest = goal - (play * x[:, col])[~who].sum()
            if have > 0: x[np.ix_(who, cols)] *= np.clip(rest / have, lo, hi)
    x[:, 2] = np.minimum(x[:, 2], 44); return x

def paths(id, sides, total, margin, draws, seed=290, tune=3, jitter=JITTER, lot=2048):
    """Whole games, tuned so that their averages are those of the forecasts they start from.
    ``jitter`` gives every player nights better and worse than usual, new every 32 games."""
    ps, xs, qs = zip(*sides); goal = np.array([total, margin]); g = goal.copy(); n = engine.MAX
    x = np.stack([agree(v, (total + s * margin) / 2) for v, s in zip(xs, (1, -1))]); want = x[:, :, 3:7].copy(); counts = np.array([len(p) for p in ps]); rng = np.random.default_rng(int(id) + seed)
    def run(draws, seed, each=32):
        k = draws // each; y = np.repeat(x[None], k, 0); y[..., 3:7] = np.minimum(y[..., 3:7] * np.exp(jitter * rng.normal(size=(k, 2, n, 4)) - jitter ** 2 / 2), [120, 40, 40, 20]); y = y.reshape(2 * k, n, 8)
        a = dict(event=[f'{id}-{i}' for i in range(k)], game=np.tile(g, (k, 1)), counts=np.tile(counts, k), x=np.stack([y, y]), q=np.stack([np.tile(np.stack(qs), (k, 1, 1))] * 2))
        meta, box, _ = engine.simulate(a, range(k), draws=each, seed=seed); return meta.reshape(-1, meta.shape[-1]).astype(int), box.reshape(-1, *box.shape[2:]).astype(int)
    for k in range(tune):
        meta, box = run(lot, seed + 1 + k); g = g + (goal - [meta[:, 4:6].sum(1).mean(), (meta[:, 4] - meta[:, 5]).mean()])
        b = box[:, :, :n, 1:5].sum(0) / np.maximum(1, (box[:, :, :n, 0] > 0).sum(0))[..., None]
        r = np.where((b > .05) & (want > .05), np.clip(want / np.maximum(b, .05), .6, 1.6), 1)
        x[:, :, 3:7] = np.minimum(x[:, :, 3:7] * r, [90, 40, 40, 20]); x[:, :, 7] *= r[..., 0]
    return ps, *run(draws, seed + 100)

def weigh(meta, cut):
    """How much each simulated game counts, so that margins and totals spread as the filter says.
    The simulator plays its possessions one by one and strays too far. A level game goes to
    overtime ``TIE`` times as often as in the simulator, as in the seasons before this one."""
    w = np.where(meta[:, 0] > 0, TIE, 1.0); bt = np.digitize(meta[:, 4:6].sum(1), cut['te']); bm = np.digitize(meta[:, 4] - meta[:, 5], EDGES)
    for _ in range(12):
        for b, goal in ((bt, cut['total']), (bm, cut['margin'])):
            have = np.bincount(b, w, len(goal)); have /= have.sum(); w = w * np.where(have > 0, np.array(goal) / np.maximum(have, 1e-9), 0)[b]
    return w / w.sum()

def news_row(id, status, roster):
    f = json.load(open(f'.data/now/{id}.json'))
    for t, v in f['teams'].items():
        v['roles'] = {p: r for p, r in v['roles'].items() if roster.get(p, t) == t and roster.get(p)}
        v['listed'] = {p: s for p, s in status.items() if roster.get(p) == t and p in v['roles']}; v['coverage'] = 'listed'
    f.pop('feature_id'); w = f.pop('watermark'); return {**f, 'feature_id': digest(canonical(f)), 'watermark': w}

def reorder(preds, h, a): return [side(preds, r) for r in (h, a)]

def answers(ps, meta, box, w, y=None):
    """Chances of what may happen in a game, each beside what did when ``y`` has the box score."""
    m = meta[:, 4] - meta[:, 5]; t = meta[:, 4:6].sum(1); f = box[:, :, :engine.MAX]; n = [len(p) for p in ps]; P = lambda e: float((w * e).sum()); got = lambda p: (y or {}).get(p, [0] * 5)
    d = f[..., 1:4] >= 10; each = lambda e: float(sum(P(e[:, s, i]) for s in (0, 1) for i in range(n[s]))); did = lambda fn: sum(bool(fn(v)) for v in y.values()) if y else None
    lead = np.array([P(box[..., 1].reshape(len(box), -1).argmax(1) == k) for k in range(2 * engine.SLOTS)]); b = int(lead.argmax()); s, i = divmod(b, engine.SLOTS); who = ps[s][i] if i < n[s] else None
    return dict(overtime=(P(meta[:, 0] > 0), None), triple=(each(d.all(-1)), did(lambda v: min(v[2:4] + v[1:2]) >= 10)), double=(each(d.sum(-1) >= 2), did(lambda v: sum(k >= 10 for k in v[1:4]) >= 2)),
        thirty=(each(f[..., 1] >= 30), did(lambda v: v[1] >= 30)), forty=(each(f[..., 1] >= 40), did(lambda v: v[1] >= 40)), leader=(float(lead[b]), who == max(y, key=lambda p: y[p][1]) if y else None))

def play(job, jitters):
    f, r, y = job; g = f['event_id']; sides = [side(f['players'], f['rotation'][f[k]]['minutes']) for k in ('home', 'away')]
    if min(len(s[0]) for s in sides) < 8: return None
    real = r[0]['pts'][0] - r[0]['pts'][1]; out = [f['starts_at'][:10]]
    for j in jitters:
        ps, meta, box = paths(g, sides, r[3], r[2], 2048, jitter=j); w = weigh(meta, r[6]); m = meta[:, 4] - meta[:, 5]; a = answers(ps, meta, box, w, y); P = lambda e: float((w * e).sum())
        a['overtime'] = (a['overtime'][0], sum(v[0] for v in y.values()) / 2 > 250); a |= dict(home=(P(m > 0), real > 0), close=(P(abs(m) <= 5), abs(real) <= 5), rout=(P(abs(m) >= 20), abs(real) >= 20)); out.append(a)
    rows = []
    for s in (0, 1):
        for i, p in enumerate(ps[s]):
            v = f['players'][p]['if_playing']; o = y.get(p)
            if o and v['min'] >= 24:
                on = box[:, s, i, 0] > 0; z = w * on; z = z / z.sum()
                for k in STATS:
                    x = box[:, s, i, COL[k]]; o_ = np.argsort(x); c = np.cumsum(z[o_]); lo, hi = (x[o_][min(len(x) - 1, np.searchsorted(c, q))] for q in (.1, .9)); rows.append((k, float((z * x).sum()), v[k], o[COL[k]], bool(lo <= o[COL[k]] <= hi)))
    out.append(rows)
    return out

def season_record():
    w = Walk(); rows = {r[0]['id']: r for r in w.run()}; cal = {y: record(rows.values(), y) for y in (2023, 2024, 2025, 2026, 2027)}
    truth = defaultdict(dict); names = {}
    for g, p, t, *x in db.sql(f"select game_id, player_id, team_id, coalesce(min,0), pts, reb, ast, fg3m from '{D}/player_game_logs-2027.parquet' where game_id like '002%'").fetchall():
        if x[0] > 0: truth[g][str(p)] = [float(v or 0) for v in x]
    mean = defaultdict(list); err = defaultdict(list); base = defaultdict(list); band = defaultdict(list); jobs = []; brier = []
    log = [json.loads(l) for l in open('.data/now/season.jsonl')]
    avg = defaultdict(list)
    for f in sorted(log, key=lambda f: f['starts_at']):
        g = f['event_id']
        if g not in rows or g not in truth: continue
        for p, v in f['players'].items():
            y = truth[g].get(p); brier.append((v['play'], y is not None))
            if y and v['if_playing'] and len(avg[p]) >= 5 and v['if_playing']['min'] >= 24:
                for s in ('min', *STATS):
                    k = COL[s]; err[s].append(abs(v['if_playing'][s] - y[k])); base[s].append(abs(np.mean([a[k] for a in avg[p]]) - y[k]))
                    if s != 'min':
                        c = np.cumsum(distribution(MODEL, s, v['if_playing'][s])); lo, hi = np.searchsorted(c, .1), np.searchsorted(c, .9); band[s].append(lo <= y[k] <= hi)
        for p, y in truth[g].items(): avg[p].append(y)
        if f['players']: jobs.append(f)
    past = float(db.sql(f"select avg((m>250)::int) from (select game_id, sum(min)/2 m from read_parquet(['{D}/player_game_logs-2023.parquet','{D}/player_game_logs-2024.parquet','{D}/player_game_logs-2025.parquet','{D}/player_game_logs-2026.parquet']) where game_id like '002%' group by 1)").fetchone()[0])
    J = JS; need = [(f, rows[f['event_id']], truth[f['event_id']]) for f in jobs]
    with ProcessPoolExecutor(4) as pool: res = [r for r in pool.map(play, need, [J] * len(need), chunksize=6) if r]
    joint = {}
    for half, keep in (('to 30 Nov', lambda d: d < '2026-12'), ('December', lambda d: d >= '2026-12'), ('all', lambda d: True)):
        for i, j in enumerate(J):
            rs = [r[i + 1] for r in res if keep(r[0])]; joint[f'{half} {j}'] = dict(games=len(rs), **{k: [round(float(np.mean([r[k][0] for r in rs])), 4), round(float(np.mean([r[k][1] for r in rs])), 4)] for k in rs[0]})
    j = dict(past_overtime=past, checks=joint); sim = {}
    for k in STATS:
        z = np.array([q[1:] for r in res for q in r[-1] if q[0] == k], float); sim[k] = dict(n=len(z), sim=float(abs(z[:, 0] - z[:, 2]).mean()), raw=float(abs(z[:, 1] - z[:, 2]).mean()), sim_bias=float((z[:, 0] - z[:, 2]).mean()), raw_bias=float((z[:, 1] - z[:, 2]).mean()), in80=float(z[:, 3].mean()))
    j['players'] = sim
    b = np.array(brier, float)
    return dict(seasons=cal, players={s: dict(n=len(err[s]), mae=float(np.mean(err[s])), average=float(np.mean(base[s])), in80=float(np.mean(band[s])) if s != 'min' else None) for s in err},
        play=dict(n=len(b), brier=float(((b[:, 0] - b[:, 1]) ** 2).mean()), said=float(b[:, 0].mean()), did=float(b[:, 1].mean())), joint=j, joint_games=len(res))

TEAM = {'1610612752': 'NYK', '1610612759': 'SAS', '1610612738': 'BOS', '1610612748': 'MIA', '1610612747': 'LAL', '1610612755': 'PHI', '1610612750': 'MIN', '1610612760': 'OKC', '1610612744': 'GSW', '1610612743': 'DEN'}
KEEP = 3000
CAP = {'1628978': 16.0}
"""Minutes at most for somebody back after a very long time away: Donte DiVincenzo's first game since April."""

def games(news):
    w = Walk(); w.until(NOW); by = {g['id']: g for g in w.games}; st = {p: (0.0 if s == 'Out' else CHANCE.get(s, 1.0)) if isinstance(s, str) else s for p, s in news['status'].items()}
    for p, t in news['roster'].items(): w.book.join(p, t)
    for t in TEAM:
        for p in list(w.book._squad[t]):
            if news['roster'].get(p) != t: st[p] = 0.0
    for p, m in CAP.items():
        if w.book.times.get(p, 0) > m: st[p] = st.get(p, 1) * m / w.book.times[p]
    listed = {p: s if isinstance(s, str) else ('Questionable' if s >= .3 else 'Doubtful') for p, s in news['status'].items()}
    out = []
    with ProcessPoolExecutor(4) as pool:
        todo = []
        for id in GAMES:
            g = by[id]; row = news_row(id, listed, news['roster']); f = forecast(MODEL, row); f = json.loads(json.dumps(f)); t, tt, sides = w.ask(g, st)
            forced = {p: st[p] for p, s in news['status'].items() if (s == 'Questionable' or not isinstance(s, str)) and p in f['players']}  # the player model takes a questionable tag too lightly the night before
            for p, s in forced.items(): f['players'][p]['play'] = s; f['players'][p]['expected'] = {k: s * v for k, v in f['players'][p]['if_playing'].items()}
            lo, hi = t.range(.8); a, b = tt.range(.8); each = [t.above(k - .5) - t.above(k + .5) for k in range(-40, 41)]; level, each[40] = each[40], 0
            for k in range(1, 11):  # a level game is settled in overtime, by one to ten points
                for at in (40 - k, 40 + k): each[at] += level * (11 - k) / 110
            head = dict(home=t.home, margin=t.mean, cut=cuts(t, tt), margins=[round(v, 4) for v in each], total=tt.mean, margin80=[lo, hi], total80=[a, b])
            why = defaultdict(float)
            for k, v in t.parts.items():
                kind = k.split(':')[0]; key_ = 'court' if k == 'home:edge' or kind == 'home' else 'rest' if k in ('factor:back_to_back', 'factor:short_rest') else 'teams' if kind == 'team' else 'players'; why[key_] += v
            what = {}
            stars = sorted((p for p in f['players'] if (listed.get(p) != 'Out') and f['players'][p]['if_playing']), key=lambda p: -f['players'][p]['if_playing']['pts'])
            pick = [p for s in (g['h'], g['a']) for p in [q for q in stars if news['roster'].get(q) == s][:3]]
            for p in dict.fromkeys(pick + [p for p, v in st.items() if .05 < v < .95 and p in f['players']]):
                each = {}
                for name, c in (('in', 1.0), ('out', 0.0)):
                    if listed.get(p) == 'Out': continue
                    z, _, _ = w.ask(g, {**st, p: c}); k = forecast(MODEL, row, overrides={p: 'Available' if c else 'Out'}); mates = {q: round(v['expected']['pts'], 1) for q, v in k['players'].items() if news['roster'].get(q) == news['roster'][p] and v['expected']['min'] > 8}
                    each[name] = dict(home=round(z.home, 4), margin=round(z.mean, 2), mates=mates)
                what[p] = each
            todo.append((g, f, head, dict(why), what))
        for r in pool.map(whole, todo): out.append(r)
    names = news['names'] | {str(p): n for p, n in db.sql(f"select player_id, name from '{D}/player_seasons-2027.parquet'").fetchall()}
    used = {p for g in out for p in [*g['players'], *g['what']]}
    return dict(asof=news['asof'], report=news['report'], filed=news['filed'], names={p: names[p] for p in used}, status={p: [TEAM[news['roster'][p]], names.get(p, p), s, news['why'].get(p, '')] for p, s in news['status'].items() if p in news['roster']}, games=out)

def whole(job, draws=65536):
    g, f, head, why, what = job; sides = [side(f['players'], f['rotation'][f[k]]['minutes']) for k in ('home', 'away')]
    ps, meta, box = paths(g['id'], sides, head['total'], head['margin'], draws, tune=6, lot=16384); w = weigh(meta, head['cut'])
    P = lambda e: round(float((w * e).sum()), 4); m = meta[:, 4] - meta[:, 5]; t = meta[:, 4:6].sum(1); f8 = box[:, :, :engine.MAX]; d = f8[..., 1:4] >= 10
    pts = box[..., 1].reshape(len(box), -1); top = pts.argmax(1); players = {}
    for s in (0, 1):
        for i, p in enumerate(ps[s]):
            v = f['players'][p]; x = f8[:, s, i]; mean = v['if_playing']; r = dict(team=TEAM[g['ha'[s]]], play=round(v['play'], 3))
            on = w * (x[:, 0] > 0); on = on / on.sum()
            for k in ('min', *STATS): r[k] = round(float((on * x[:, COL[k]]).sum()), 1); r['raw'] = {**r.get('raw', {}), k: round(mean[k], 1)}
            for k in STATS: y = x[:, COL[k]]; o = np.argsort(y); c = np.cumsum(on[o]); r[k + '80'] = [int(y[o][min(len(y) - 1, np.searchsorted(c, q))]) for q in (.1, .9)]
            r |= dict(p20=P(x[:, 1] >= 20), p25=P(x[:, 1] >= 25), p30=P(x[:, 1] >= 30), p35=P(x[:, 1] >= 35), p40=P(x[:, 1] >= 40), dd=P(d[:, s, i].sum(1) >= 2), td=P(d[:, s, i].all(1)), top=P(top == s * engine.SLOTS + i)); players[p] = r
    rng = np.random.default_rng(int(g['id'])); at = np.searchsorted(np.cumsum(w), (np.arange(KEEP) + rng.random()) / KEEP).clip(0, len(w) - 1); rng.shuffle(at)
    keep = [[p for p in ps[s] if players[p]['play'] * players[p]['min'] > 4][:12] for s in (0, 1)]; k2 = [[ps[s].index(p) for p in keep[s]] for s in (0, 1)]
    raw = np.concatenate([meta[at][:, [0, 4, 5]], *(np.minimum(255, box[at][:, s][:, k2[s]][:, :, 1:5]).reshape(KEEP, -1) for s in (0, 1))], 1).astype(np.uint8); raw.tofile(f'.data/now/{g["id"]}.bin')
    hist = lambda v, a, b, step: [round(float(w[(v >= k) & (v < k + step)].sum()), 4) for k in range(a, b, step)]
    any_ = lambda e: P(e.reshape(len(e), -1).any(1))
    return dict(id=g['id'], tip=g['tip'], hteam=TEAM[g["h"]], ateam=TEAM[g['a']], rest=[round(g['rest_h'], 2), round(g['rest_a'], 2)], **{k: ([round(x, 2) for x in v] if isinstance(v, list) else round(v, 4)) for k, v in head.items() if k not in ('cut', 'margins')}, why={k: round(v, 2) for k, v in why.items()},
        sim=dict(home=P(m > 0), margin=float((w * m).sum()), total=float((w * t).sum()), overtime=P(meta[:, 0] > 0), close=P(abs(m) <= 5), rout=P(abs(m) >= 20), triple=any_(d.all(-1)), double=float(sum(P(d[:, s, i].sum(1) >= 2) for s in (0, 1) for i in range(len(ps[s])))), forty=any_(f8[..., 1] >= 40), thirty=float(sum(P(f8[:, s, i, 1] >= 30) for s in (0, 1) for i in range(len(ps[s])))), high=[int(k) for k in np.quantile(pts.max(1)[at], [.1, .5, .9])], topscore=[int(k) for k in np.quantile(np.maximum(meta[at, 4], meta[at, 5]), [.1, .5, .9])]),
        margins=head['margins'], totals=hist(t, 160, 300, 5), players=players, keep=keep, what={p: v for p, v in what.items() if v})

if __name__ == '__main__':
    os.path.exists('.data/paths/path') or engine.compile_engine()
    if sys.argv[1] == 'record': json.dump(r := season_record(), open(sys.argv[2], 'w')); print(json.dumps({k: v for k, v in r.items() if k != 'seasons'}, indent=1))
    else:
        news = json.load(open(sys.argv[2])); json.dump(games(news), open(sys.argv[3], 'w'), ensure_ascii=False, separators=(',', ':'))
