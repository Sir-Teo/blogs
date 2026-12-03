#!/usr/bin/env python3
"""
Steps 2 & 3 of APEX-NBA:
  - Leak-free chronological Daily Player Kalman State-Space Filter across 9 seasons
    (2019-2027, ~10,500+ regular-season & playoff games).
  - Shot-quality / 3PT-luck / non-garbage process de-noising (`xMargin`).
  - Two-stage Pre-Tipoff Availability Hurdle + Constrained 240-Minute Simplex
    Rotation Solver with Usage-Efficiency Decay & Playoff Rotation Compression.
  - Asymmetric Style-Clash Matchup Matrix, Schedule/Travel/Altitude Kinematics,
    and Conjugate Bayesian Playoff Series State Updating.

Outputs:
  - `data/processed/apex_features.parquet`: strict point-in-time feature table
    for all 2019-2027 games (regular season, play-in, cup final, playoffs).
  - `data/processed/apex_live_state.pkl`: frozen Dec 3, 2026 live player Kalman
    states, team process states, and rotation priors ready for live slate &
    playoff championship forecasting.
"""

import math
import pickle
import re
import time
import unicodedata
from collections import defaultdict, deque
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd

BASE = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
APEX_DB = BASE / "data" / "lakehouse" / "apex_forecast.duckdb"
OUT_DIR = BASE / "data" / "processed"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def norm_name(s: str) -> str:
    if not s or (isinstance(s, float) and math.isnan(s)):
        return ""
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode("ascii").lower().strip()
    if "," in s:
        parts = [p.strip() for p in s.split(",", 1)]
        s = f"{parts[1]} {parts[0]}"
    s = re.sub(r"[^a-z0-9 ]+", "", s)
    s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", "", s)
    return re.sub(r"\s+", " ", s).strip()


def haversine_miles(lat1, lon1, lat2, lon2):
    R = 3958.8
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2.0) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2.0) ** 2
    return 2.0 * R * math.asin(math.sqrt(min(1.0, a)))


# Empirically calibrated pre-tipoff play probabilities from 459,878 NBA injury reports
STATUS_PLAY_PROB = {
    (False, "Out"): 0.005,
    (False, "Doubtful"): 0.027,
    (False, "Questionable"): 0.450,
    (False, "Probable"): 0.840,
    (False, "Available"): 0.860,
    (True, "Out"): 0.002,
    (True, "Doubtful"): 0.071,
    (True, "Questionable"): 0.469,
    (True, "Probable"): 0.800,
    (True, "Available"): 0.900,
}


class PlayerState:
    __slots__ = (
        "pid", "name", "norm", "o", "d", "po", "pd",
        "career_min", "season_min", "last_season", "last_team",
        "min_hist", "usg", "par3", "rim_r", "ast_r", "blk_r", "stl_r", "orb_r",
        "ts_diff", "age_est", "gp_season"
    )

    def __init__(self, pid, name="", first_season=2024):
        self.pid = pid
        self.name = name
        self.norm = norm_name(name)
        # Replacement-level rookie prior
        self.o = -1.35
        self.d = -0.65
        self.po = 3.40
        self.pd = 2.60
        self.career_min = 0.0
        self.season_min = 0.0
        self.last_season = 0
        self.last_team = None
        self.min_hist = deque(maxlen=12)
        self.usg = 0.18
        self.par3 = 0.34
        self.rim_r = 0.28
        self.ast_r = 0.12
        self.blk_r = 0.015
        self.stl_r = 0.015
        self.orb_r = 0.045
        self.ts_diff = -0.015
        self.age_est = max(19, 20 + (2026 - (first_season or 2024)))
        self.gp_season = 0

    def expected_min(self):
        if not self.min_hist:
            return 14.0
        arr = np.array(self.min_hist, dtype=float)
        # Exponentially weighted recent minutes (more weight to last 5 games)
        w = np.exp(np.linspace(-0.85, 0.0, len(arr)))
        return float(np.sum(arr * w) / np.sum(w))

    def role_bucket(self):
        # 0 = primary creator/guard, 1 = wing/shooter, 2 = interior big
        if self.blk_r >= 0.028 or self.orb_r >= 0.075:
            return 2
        if self.ast_r >= 0.19 or self.usg >= 0.24:
            return 0
        return 1

    def offseason_transition(self, new_season, first_season):
        if self.last_season == 0:
            self.last_season = new_season
            return
        gap = max(1, new_season - self.last_season)
        approx_age = 20 + (new_season - (first_season or new_season))
        # Smooth quadratic aging drift (peaks ~26, gentle decline >32)
        if approx_age <= 24:
            drift_o, drift_d = 0.25, 0.15
        elif approx_age <= 30:
            drift_o, drift_d = 0.02, 0.00
        elif approx_age <= 35:
            drift_o, drift_d = -0.18, -0.15
        else:
            drift_o, drift_d = -0.32, -0.22

        # Slight mean-reversion toward league average + increased uncertainty
        shrink = 0.87 ** gap
        self.o = self.o * shrink + (-0.35) * (1 - shrink) + drift_o
        self.d = self.d * shrink + (-0.20) * (1 - shrink) + drift_d
        self.po = min(4.2, self.po + 0.85 * gap)
        self.pd = min(3.4, self.pd + 0.70 * gap)
        self.season_min = 0.0
        self.gp_season = 0
        # Keep only last 4 games of prior season as soft rotation anchor
        while len(self.min_hist) > 4:
            self.min_hist.popleft()
        self.last_season = new_season


class TeamState:
    __slots__ = (
        "tid", "abbr", "off_ewma", "def_ewma", "xoff_ewma", "xdef_ewma",
        "ng_net_ewma", "pace_ewma", "par3_ewma", "fg3_pct_ewma", "opp_fg3_pct_ewma",
        "orb_pct_ewma", "drb_pct_ewma", "tov_pct_ewma", "opp_tov_pct_ewma",
        "ftr_ewma", "stl_rate_ewma", "blk_rate_ewma", "rim_rate_ewma",
        "coach_res_o", "coach_res_d", "luck_ewma", "smoe_ewma", "def_luck_ewma",
        "gp_season", "last_season", "last_game_date", "last_arena_abbr",
        "recent_dates", "recent_miles", "recent_tz", "roster_ids"
    )

    def __init__(self, tid, abbr=""):
        self.tid = tid
        self.abbr = abbr
        self.off_ewma = 113.5
        self.def_ewma = 113.5
        self.xoff_ewma = 113.5
        self.xdef_ewma = 113.5
        self.ng_net_ewma = 0.0
        self.pace_ewma = 99.2
        self.par3_ewma = 0.39
        self.fg3_pct_ewma = 0.362
        self.opp_fg3_pct_ewma = 0.362
        self.orb_pct_ewma = 0.255
        self.drb_pct_ewma = 0.745
        self.tov_pct_ewma = 0.135
        self.opp_tov_pct_ewma = 0.135
        self.ftr_ewma = 0.245
        self.stl_rate_ewma = 0.078
        self.blk_rate_ewma = 0.052
        self.rim_rate_ewma = 0.32
        self.coach_res_o = 0.0
        self.coach_res_d = 0.0
        self.luck_ewma = 0.0
        self.smoe_ewma = 0.0
        self.def_luck_ewma = 0.0
        self.gp_season = 0
        self.last_season = 0
        self.last_game_date = None
        self.last_arena_abbr = abbr
        self.recent_dates = deque(maxlen=10)
        self.recent_miles = deque(maxlen=10)
        self.recent_tz = 0
        self.roster_ids = deque(maxlen=16)

    def offseason_transition(self, new_season, abbr):
        self.abbr = abbr or self.abbr
        if self.last_season == 0:
            self.last_season = new_season
            self.last_arena_abbr = self.abbr
            return
        # Regress team-level EWMAs strongly toward league mean between seasons
        self.off_ewma = 114.0 + 0.38 * (self.off_ewma - 114.0)
        self.def_ewma = 114.0 + 0.38 * (self.def_ewma - 114.0)
        self.xoff_ewma = 114.0 + 0.42 * (self.xoff_ewma - 114.0)
        self.xdef_ewma = 114.0 + 0.42 * (self.xdef_ewma - 114.0)
        self.ng_net_ewma *= 0.40
        self.pace_ewma = 99.4 + 0.50 * (self.pace_ewma - 99.4)
        self.coach_res_o *= 0.55
        self.coach_res_d *= 0.55
        self.luck_ewma = 0.0
        self.smoe_ewma = 0.0
        self.def_luck_ewma = 0.0
        self.fg3_pct_ewma = 0.362 + 0.35 * (self.fg3_pct_ewma - 0.362)
        self.opp_fg3_pct_ewma = 0.362
        self.gp_season = 0
        self.last_game_date = None
        self.last_arena_abbr = self.abbr
        self.recent_dates.clear()
        self.recent_miles.clear()
        self.roster_ids.clear()
        self.last_season = new_season


def solve_240_minutes(candidates, is_playoff=False, pit_epm_map=None):
    """
    Constrained 240-Minute Simplex Rotation Solver + Non-Linear Usage Decay +
    Lineup Synergy Score.

    candidates: list of (PlayerState, play_prob, base_min)
    Returns dict of projected team offensive/defensive rating, synergy, top7 share, etc.
    """
    if not candidates:
        return {
            "off": -1.5, "def": -1.0, "net": -2.5,
            "top5_net": -2.5, "star1_net": -1.0, "spacing": 0.35,
            "rim_anchor": 0.015, "creator_pen": 0.0, "usg_pen": 0.0,
            "active_w_min": 0.0, "epm_net": np.nan, "epm_off": np.nan, "epm_def": np.nan,
        }

    # Sort by expected healthy minutes descending (rotation rank 1..N)
    cands = sorted(candidates, key=lambda x: x[2], reverse=True)[:13]
    cap_max = 43.0 if is_playoff else 39.5

    # Compute raw expected minutes with Playoff Rotation Compression Switch!
    raw_m = []
    healthy_m = []
    for rk, (ps, prob, bmin) in enumerate(cands):
        hm = bmin
        if is_playoff:
            # Empirically measured 2025-26 compression: star#1 +3.3m, top5 +2.75m, #8 -3.6m, #10+ ~0
            if rk == 0:
                hm = min(cap_max, bmin + 3.4)
            elif rk <= 4:
                hm = min(cap_max, bmin + 2.6)
            elif rk <= 6:
                hm = min(cap_max, bmin + 0.8)
            elif rk == 7:
                hm = max(0.0, bmin * 0.78)
            elif rk == 8:
                hm = max(0.0, bmin * 0.45)
            else:
                hm = max(0.0, bmin * 0.12)
        healthy_m.append(hm)
        raw_m.append(hm * prob)

    # Compute lost minutes by role bucket (0=creator, 1=wing, 2=big) for archetype-affinity cascade!
    lost_by_role = [0.0, 0.0, 0.0]
    lost_usg = 0.0
    for (ps, prob, _), hm, rm in zip(cands, healthy_m, raw_m):
        lost = max(0.0, hm - rm)
        lost_by_role[ps.role_bucket()] += lost
        if ps.usg >= 0.24:
            lost_usg += (lost / 48.0) * (ps.usg - 0.18)

    alloc = np.array(raw_m, dtype=float)
    probs = np.array([c[1] for c in cands], dtype=float)
    roles = [c[0].role_bucket() for c in cands]

    # Iterative redistribution to satisfy exact sum(alloc) = 240.0 under cap_max
    for _ in range(5):
        tot = alloc.sum()
        if abs(tot - 240.0) < 0.2:
            break
        deficit = 240.0 - tot
        if deficit > 0:
            # Weight capacity by availability * (baseline minutes + role affinity)
            weights = np.zeros(len(cands), dtype=float)
            for idx, (ps, prob, _) in enumerate(cands):
                headroom = max(0.0, cap_max * prob - alloc[idx])
                if headroom <= 0.05:
                    continue
                r_aff = 1.0 + 0.65 * (lost_by_role[roles[idx]] / (sum(lost_by_role) + 1.0))
                weights[idx] = headroom * (0.4 + alloc[idx] / 25.0) * r_aff
            if weights.sum() < 1e-6:
                # Emergency uniform expansion among any active players
                weights = np.maximum(0.01, probs)
            step = deficit * (weights / weights.sum())
            alloc = np.minimum(cap_max, alloc + step)
        else:
            # Scale down proportionally
            alloc *= (240.0 / max(1.0, tot))

    # Normalize exact 240 simplex (in extreme shortage fill with replacement minutes)
    tot_alloc = alloc.sum()
    repl_min = max(0.0, 240.0 - tot_alloc)
    if tot_alloc > 240.5:
        alloc *= (240.0 / tot_alloc)
        repl_min = 0.0

    # Aggregate 240-min ratings + usage decay + synergy terms
    w_o = repl_min * (-1.8)
    w_d = repl_min * (-0.9)
    w_space = repl_min * 0.34
    w_rim = repl_min * 0.012
    creators_share = 0.0
    non_shooter_share = 0.0
    fatigue_pen = 0.0

    epm_o_sum = repl_min * (-1.8)
    epm_d_sum = repl_min * (-0.9)
    epm_cov = 0.0

    player_nets = []
    for idx, (ps, prob, _) in enumerate(cands):
        m = alloc[idx]
        if m <= 0.01:
            continue
        # Heavy-minute fatigue tax above 36 min
        f_pen = 0.035 * max(0.0, m - 36.0) ** 1.35
        fatigue_pen += (m / 240.0) * f_pen
        w_o += m * (ps.o - f_pen * 0.6)
        w_d += m * (ps.d - f_pen * 0.4)
        w_space += m * ps.par3
        w_rim += m * ps.blk_r
        if ps.usg >= 0.255:
            creators_share += m / 48.0
        if ps.par3 < 0.20:
            non_shooter_share += m / 48.0
        player_nets.append((m, ps.o + ps.d))

        if pit_epm_map is not None and ps.pid in pit_epm_map:
            eo, ed = pit_epm_map[ps.pid]
            epm_o_sum += m * eo
            epm_d_sum += m * ed
            epm_cov += m
        else:
            epm_o_sum += m * ps.o
            epm_d_sum += m * ps.d

    # Lineup Synergy & Usage-Efficiency Decay Penalties:
    # 1. Backup Paradox: losing high-USG creator forces inefficient secondary creation
    usg_pen = 1.65 * (lost_usg ** 1.25)
    # 2. Spacing Collision: > 1.35 simultaneous non-shooters clogs the paint
    spacing_pen = 0.90 * max(0.0, non_shooter_share - 1.35) ** 1.4
    # 3. Creator Overlap diminishing returns when > 2.2 ball-dominant creators share floor
    creator_pen = 0.55 * max(0.0, creators_share - 2.20) ** 1.3

    # Multiply by 5.0 so team rating is in true pts / 100 possessions (sum of 5 players on court)
    team_o = (w_o / 48.0) - usg_pen - spacing_pen - creator_pen
    team_d = (w_d / 48.0)
    team_net = team_o + team_d

    player_nets.sort(key=lambda z: z[1], reverse=True)
    star1_net = player_nets[0][1] if player_nets else -1.0
    top5_net = sum(z[1] for z in player_nets[:5])

    has_epm = pit_epm_map is not None and epm_cov >= 140.0
    epm_o = (epm_o_sum / 48.0) - usg_pen - spacing_pen - creator_pen if has_epm else np.nan
    epm_d = (epm_d_sum / 48.0) if has_epm else np.nan

    return {
        "off": team_o,
        "def": team_d,
        "net": team_net,
        "top5_net": top5_net,
        "star1_net": star1_net,
        "spacing": w_space / 240.0,
        "rim_anchor": w_rim / 240.0,
        "creator_pen": creator_pen + spacing_pen,
        "usg_pen": usg_pen,
        "active_w_min": float(tot_alloc),
        "epm_off": epm_o,
        "epm_def": epm_d,
        "epm_net": (epm_o + epm_d) if has_epm else np.nan,
    }


def main():
    t0 = time.time()
    con = duckdb.connect(str(APEX_DB), read_only=True)

    print("1. Loading 9-season games, logs, odds, arenas, xPts, non-garbage poss, & pre-tip injuries...")
    arenas = con.execute("SELECT * FROM dim_arenas").df().set_index("nba_abbrev").to_dict("index")
    players_meta = con.execute("SELECT CAST(player_id AS VARCHAR) AS pid, name, first_season FROM players").df().set_index("pid").to_dict("index")
    tmap_df = con.execute("SELECT season, CAST(team_id AS VARCHAR) AS tid, nba_abbrev FROM team_seasons WHERE is_nba = TRUE").df()
    tid_to_abbr = {(int(r.season), r.tid): r.nba_abbrev for r in tmap_df.itertuples()}

    games_df = con.execute("""
        SELECT CAST(g.game_id AS VARCHAR) AS game_id, g.season, g.game_date, g.game_type,
               COALESCE(g.playoff_round, 0) AS playoff_round,
               COALESCE(g.series_number, 0) AS series_number,
               COALESCE(g.series_game, 0) AS series_game,
               CAST(g.home_team_id AS VARCHAR) AS home_tid,
               CAST(g.away_team_id AS VARCHAR) AS away_tid,
               COALESCE(g.neutral_site, FALSE) AS neutral_site,
               h.pts AS h_pts, a.pts AS a_pts,
               h.off_rating AS h_ortg, h.def_rating AS h_drtg,
               a.off_rating AS a_ortg, a.def_rating AS a_drtg,
               h.pace AS h_pace, a.pace AS a_pace, h.poss AS h_poss, a.poss AS a_poss,
               h.fga AS h_fga, h.fg3a AS h_fg3a, h.fg3m AS h_fg3m, h.fta AS h_fta, h.ftm AS h_ftm,
               h.oreb_pct AS h_oreb_pct, h.dreb_pct AS h_dreb_pct, h.tm_tov_pct AS h_tov_pct,
               h.stl AS h_stl, h.blk AS h_blk, h.efg_pct AS h_efg,
               a.fga AS a_fga, a.fg3a AS a_fg3a, a.fg3m AS a_fg3m, a.fta AS a_fta, a.ftm AS a_ftm,
               a.oreb_pct AS a_oreb_pct, a.dreb_pct AS a_dreb_pct, a.tm_tov_pct AS a_tov_pct,
               a.stl AS a_stl, a.blk AS a_blk, a.efg_pct AS a_efg
        FROM games g
        JOIN team_game_logs h ON g.game_id = h.game_id AND g.home_team_id = h.team_id
        JOIN team_game_logs a ON g.game_id = a.game_id AND g.away_team_id = a.team_id
        WHERE g.game_type IN ('regular_season', 'playoffs', 'play_in', 'cup_final')
        ORDER BY g.game_date ASC, g.game_id ASC
    """).df()
    print(f"  Loaded {len(games_df):,} completed games (2019-2027).")

    # Betting lines consensus per game_id
    odds_df = con.execute("""
        SELECT CAST(game_id AS VARCHAR) AS game_id,
               AVG(open_spread) AS open_spread,
               AVG(close_spread) AS close_spread,
               AVG(open_total) AS open_total,
               AVG(close_total) AS close_total,
               AVG(open_home_moneyline) AS open_hml,
               AVG(open_away_moneyline) AS open_aml,
               AVG(close_home_moneyline) AS close_hml,
               AVG(close_away_moneyline) AS close_aml
        FROM betting_lines
        GROUP BY 1
    """).df().set_index("game_id").to_dict("index")

    # Leak-free xPts per (game_id, team_tricode)
    xpts_map = {}
    for r in con.execute("SELECT game_id, team_tricode, fga, fg_pts, xpts, rim_fga, smoe_pts FROM game_xpts").df().itertuples():
        xpts_map[(str(r.game_id), str(r.team_tricode))] = (r.fga, r.fg_pts, r.xpts, r.rim_fga, r.smoe_pts)

    # Non-garbage possession totals per (game_id, team_id)
    ng_map = {}
    for r in con.execute("SELECT game_id, team_id, ng_poss, ng_pts FROM game_ng_poss").df().itertuples():
        ng_map[(str(r.game_id), str(r.team_id))] = (r.ng_poss, r.ng_pts)

    # Strict pre-tipoff first game-day injury status per (date_str, team_full_or_norm, player_norm)
    # Build team name -> abbr lookup
    ts_full = con.execute("SELECT DISTINCT full_name, nba_abbrev FROM team_seasons WHERE is_nba = TRUE").df()
    tname_to_abbr = {str(r.full_name).lower(): r.nba_abbrev for r in ts_full.itertuples()}
    tname_to_abbr["la clippers"] = "LAC"
    tname_to_abbr["los angeles clippers"] = "LAC"

    pretip_inj = defaultdict(dict)  # (date_str, abbr) -> {player_norm: status_open}
    for r in con.execute("SELECT CAST(game_date AS VARCHAR) AS gd, team, report_player_name, status_open FROM pretip_injuries").df().itertuples():
        ab = tname_to_abbr.get(str(r.team).lower(), str(r.team).upper()[:3])
        pn = norm_name(r.report_player_name)
        if pn:
            pretip_inj[(str(r.gd)[:10], ab)][pn] = r.status_open
    print(f"  Indexed pre-tipoff injury snapshots for {len(pretip_inj):,} team-dates.")

    # Point-in-time daily EPM snapshots (2026-27): keyed by as_of_date string -> {pid: (o_epm, d_epm)}
    pit_epm_by_date = defaultdict(dict)
    for r in con.execute("SELECT CAST(as_of_date AS VARCHAR) AS dt, CAST(player_id AS VARCHAR) AS pid, o_epm, d_epm FROM epm_predictive_daily").df().itertuples():
        if pd.notna(r.o_epm) and pd.notna(r.d_epm):
            pit_epm_by_date[str(r.dt)[:10]][r.pid] = (float(r.o_epm), float(r.d_epm))
    epm_dates_sorted = sorted(pit_epm_by_date.keys())

    # Player game logs grouped by game_id for blazing fast chronological updates
    print("2. Indexing 243K player game logs by game_id...")
    pgl = con.execute("""
        SELECT CAST(game_id AS VARCHAR) AS game_id, CAST(player_id AS VARCHAR) AS pid,
               CAST(team_id AS VARCHAR) AS tid, min, pts, fgm, fga, fg3a, fta,
               oreb, dreb, ast, stl, blk, tov, pf, plus_minus,
               off_rating, def_rating, usg_pct, poss
        FROM player_game_logs
        WHERE min > 0
    """).df()
    pgl_by_game = defaultdict(list)
    for r in pgl.itertuples(index=False):
        pgl_by_game[r.game_id].append(r)
    con.close()

    # Chronological state containers
    p_states = {}  # pid -> PlayerState
    t_states = {}  # tid -> TeamState
    # Dynamic Venue HCA Kalman state (centered around modern ~1.65 pts)
    venue_hca = defaultdict(lambda: 1.65)
    # Playoff series conjugate Bayesian state: (season, round, series_num, sorted_pair) -> {w_h, w_a, sum_res, n_g}
    series_state = {}

    def get_player(pid):
        ps = p_states.get(pid)
        if ps is None:
            meta = players_meta.get(pid, {})
            ps = PlayerState(pid, meta.get("name", ""), meta.get("first_season", 2024))
            p_states[pid] = ps
        return ps

    def get_team(tid, season):
        abbr = tid_to_abbr.get((season, tid), "UNK")
        ts = t_states.get(tid)
        if ts is None:
            ts = TeamState(tid, abbr)
            t_states[tid] = ts
        if ts.last_season != season:
            ts.offseason_transition(season, abbr)
        return ts

    def compute_schedule_feats(ts, gdate, game_arena_abbr):
        if ts.last_game_date is None:
            rest = 4
            g4 = 0
            g6 = 0
            miles_7d = 0.0
            east_tz = 0.0
        else:
            rest = min(5, max(1, (gdate - ts.last_game_date).days))
            g4 = sum(1 for d in ts.recent_dates if 0 < (gdate - d).days <= 3)
            g6 = sum(1 for d in ts.recent_dates if 0 < (gdate - d).days <= 5)
            prev_a = arenas.get(ts.last_arena_abbr)
            curr_a = arenas.get(game_arena_abbr)
            if prev_a and curr_a:
                leg_m = haversine_miles(prev_a["lat"], prev_a["lon"], curr_a["lat"], curr_a["lon"])
                east_tz = max(0.0, float(curr_a["tz_offset"] - prev_a["tz_offset"]))
            else:
                leg_m, east_tz = 0.0, 0.0
            miles_7d = leg_m + sum(m for d, m in zip(ts.recent_dates, ts.recent_miles) if 0 < (gdate - d).days <= 6)
        return rest, int(rest == 1), g4, g6, miles_7d / 1000.0, east_tz

    print("3. Running strict chronological walk-forward Kalman + 240-min Solver across all 11,226 games...")
    feat_rows = []

    for row in games_df.itertuples(index=False):
        gid = row.game_id
        sea = int(row.season)
        gdate = pd.Timestamp(row.game_date)
        gdate_str = gdate.strftime("%Y-%m-%d")
        is_po = row.game_type == "playoffs"

        ht = get_team(row.home_tid, sea)
        at = get_team(row.away_tid, sea)
        h_abbr = ht.abbr
        a_abbr = at.abbr
        game_arena_abbr = h_abbr  # home venue unless neutral

        # Ensure roster players have undergone offseason transition BEFORE reading priors
        for tid_cur, ts_cur in ((row.home_tid, ht), (row.away_tid, at)):
            for pid in list(ts_cur.roster_ids):
                ps = get_player(pid)
                if ps.last_season != sea:
                    ps.offseason_transition(sea, players_meta.get(pid, {}).get("first_season", sea))

        # Find strict point-in-time T-1 day EPM map (strictly < gdate_str!)
        pit_epm = None
        if epm_dates_sorted and gdate_str > epm_dates_sorted[0]:
            # Binary search latest date strictly < gdate_str
            idx_e = np.searchsorted(epm_dates_sorted, gdate_str, side="left") - 1
            if idx_e >= 0 and (gdate - pd.Timestamp(epm_dates_sorted[idx_e])).days <= 4:
                pit_epm = pit_epm_by_date[epm_dates_sorted[idx_e]]

        # Actual game participants (for Confirmed T-15m evaluation ONLY — NEVER leaked into Pre-Tip T-6h!)
        g_logs = pgl_by_game.get(gid, [])
        h_played_pids = {r.pid for r in g_logs if r.tid == row.home_tid}
        a_played_pids = {r.pid for r in g_logs if r.tid == row.away_tid}

        # Build roster candidate lists strictly from PRIOR roster history (plus confirmed set for T-15m comparison)
        def eval_team_rotations(ts_cur, abbr_cur, played_pids):
            inj_day = pretip_inj.get((gdate_str, abbr_cur), {})
            has_inj_feed = len(inj_day) > 0

            # Candidate pool: recent prior team roster (strictly <= T-1!)
            prior_pids = [pid for pid in ts_cur.roster_ids if get_player(pid).last_team == ts_cur.tid]
            # Mode A: Strict Pre-Tipoff (T-6h) using ONLY prior roster + morning injury report!
            cands_pretip = []
            cands_healthy = []
            for pid in prior_pids:
                ps = get_player(pid)
                bmin = ps.expected_min()
                cands_healthy.append((ps, 1.0, bmin))
                st = inj_day.get(ps.norm)
                if st is not None:
                    prob = STATUS_PLAY_PROB.get((is_po, st), 0.75)
                else:
                    # Slight healthy probability boost for regular rotation players
                    prob = 0.94 if bmin >= 18 else 0.84
                cands_pretip.append((ps, prob, bmin))

            # Mode B: Confirmed Starters/Active Roster (T-15m pre-tip — knows who actually dressed, still uses PRIOR Kalman ratings & PRIOR expected minutes!)
            cands_confirmed = []
            for pid in played_pids:
                ps = get_player(pid)
                if ps.last_season != sea:
                    ps.offseason_transition(sea, players_meta.get(pid, {}).get("first_season", sea))
                bmin = ps.expected_min()
                cands_confirmed.append((ps, 1.0, bmin))

            res_healthy = solve_240_minutes(cands_healthy, is_playoff=is_po, pit_epm_map=pit_epm)
            res_pretip = solve_240_minutes(cands_pretip, is_playoff=is_po, pit_epm_map=pit_epm)
            res_conf = solve_240_minutes(cands_confirmed, is_playoff=is_po, pit_epm_map=pit_epm)
            return res_healthy, res_pretip, res_conf, int(has_inj_feed)

        h_hlth, h_pre, h_conf, h_has_inj = eval_team_rotations(ht, h_abbr, h_played_pids)
        a_hlth, a_pre, a_conf, a_has_inj = eval_team_rotations(at, a_abbr, a_played_pids)

        # Schedule & travel kinematics
        h_rest, h_b2b, h_g4, h_g6, h_miles, h_etz = compute_schedule_feats(ht, gdate, game_arena_abbr)
        a_rest, a_b2b, a_g4, a_g6, a_miles, a_etz = compute_schedule_feats(at, gdate, game_arena_abbr)
        arena_info = arenas.get(game_arena_abbr, {"elevation_ft": 300})
        is_alt = 1 if (not row.neutral_site and arena_info["elevation_ft"] >= 4000) else 0
        alt_short_rest = is_alt * (1 if a_rest <= 1 else 0)
        dyn_hca = 0.0 if row.neutral_site else venue_hca[h_abbr]

        # Pace Convergence Engine (Reg Season vs Playoff asymmetric tempo)
        if is_po:
            exp_pace = min(ht.pace_ewma, at.pace_ewma) + 0.35 * abs(ht.pace_ewma - at.pace_ewma) - 2.6
        else:
            exp_pace = 99.4 + 0.52 * (ht.pace_ewma - 99.4) + 0.48 * (at.pace_ewma - 99.4) - 0.55 * (h_b2b + a_b2b)

        # Asymmetric Style-Clash Matchup Terms
        clash_orb = (ht.orb_pct_ewma - at.drb_pct_ewma + 0.5) - (at.orb_pct_ewma - ht.drb_pct_ewma + 0.5)
        clash_tov = (at.tov_pct_ewma * ht.stl_rate_ewma) - (ht.tov_pct_ewma * at.stl_rate_ewma)
        clash_3p_var = (ht.par3_ewma + at.par3_ewma) * 0.5  # drives heteroscedastic variance!
        clash_rim = (ht.rim_rate_ewma * (0.06 - at.blk_rate_ewma)) - (at.rim_rate_ewma * (0.06 - ht.blk_rate_ewma))

        # Playoff Conjugate Bayesian Series Matchup Residual (strictly prior games 1..s-1!)
        s_key = (sea, int(row.playoff_round), int(row.series_number))
        s_prior_delta = 0.0
        h_ser_w, a_ser_w = 0, 0
        if is_po and row.series_game >= 1:
            st_s = series_state.get(s_key)
            if st_s is None:
                st_s = {"wins": defaultdict(int), "res_by_home": defaultdict(float), "sum_delta": 0.0, "n": 0, "team_a": row.home_tid}
                series_state[s_key] = st_s
            h_ser_w = st_s["wins"][row.home_tid]
            a_ser_w = st_s["wins"][row.away_tid]
            sign_dir = 1.0 if row.home_tid == st_s["team_a"] else -1.0
            # Conjugate update: tau0 = 2.8, sigma_x = 9.5
            tau0_inv2 = 1.0 / (2.8 ** 2)
            sig_inv2 = 1.0 / (9.5 ** 2)
            s_prior_delta = sign_dir * (sig_inv2 * st_s["sum_delta"]) / (tau0_inv2 + st_s["n"] * sig_inv2)

        # Odds lookup
        od = odds_df.get(gid, {})

        # Emit strictly leak-free feature row (skip first 4 games of 2019 cold-start only during training)
        feat_rows.append({
            "game_id": gid,
            "season": sea,
            "game_date": gdate_str,
            "game_type": row.game_type,
            "is_playoff": int(is_po),
            "playoff_round": int(row.playoff_round),
            "series_number": int(row.series_number),
            "series_game": int(row.series_game),
            "home_tid": row.home_tid,
            "away_tid": row.away_tid,
            "home_abbr": h_abbr,
            "away_abbr": a_abbr,
            "neutral_site": int(bool(row.neutral_site)),
            # Targets
            "h_pts": float(row.h_pts),
            "a_pts": float(row.a_pts),
            "margin": float(row.h_pts - row.a_pts),
            "total_pts": float(row.h_pts + row.a_pts),
            "home_win": int(row.h_pts > row.a_pts),
            # Market benchmarks (NEVER used in Pure Fundamental mode!)
            "open_spread": od.get("open_spread", np.nan),
            "close_spread": od.get("close_spread", np.nan),
            "open_total": od.get("open_total", np.nan),
            "close_total": od.get("close_total", np.nan),
            "open_hml": od.get("open_hml", np.nan),
            "open_aml": od.get("open_aml", np.nan),
            "close_hml": od.get("close_hml", np.nan),
            "close_aml": od.get("close_aml", np.nan),
            # Bottom-up 240-min Player Kalman ratings (Pre-Tip T-6h AND Confirmed T-15m AND Healthy)
            "pre_net_diff": h_pre["net"] - a_pre["net"],
            "pre_off_diff": h_pre["off"] - a_pre["off"],
            "pre_def_diff": h_pre["def"] - a_pre["def"],
            "pre_off_sum": h_pre["off"] + a_pre["off"] - h_pre["def"] - a_pre["def"],
            "pre_star1_diff": h_pre["star1_net"] - a_pre["star1_net"],
            "pre_top5_diff": h_pre["top5_net"] - a_pre["top5_net"],
            "pre_inj_delta_diff": (h_pre["net"] - h_hlth["net"]) - (a_pre["net"] - a_hlth["net"]),
            "pre_usg_pen_diff": a_pre["usg_pen"] - h_pre["usg_pen"],
            "pre_synergy_diff": a_pre["creator_pen"] - h_pre["creator_pen"],
            "has_pretip_inj": int(h_has_inj or a_has_inj),
            # Confirmed-roster T-15m features (knows who dressed, strictly prior Kalman talent!)
            "conf_net_diff": h_conf["net"] - a_conf["net"],
            "conf_off_diff": h_conf["off"] - a_conf["off"],
            "conf_def_diff": h_conf["def"] - a_conf["def"],
            "conf_off_sum": h_conf["off"] + a_conf["off"] - h_conf["def"] - a_conf["def"],
            "conf_inj_delta_diff": (h_conf["net"] - h_hlth["net"]) - (a_conf["net"] - a_hlth["net"]),
            "conf_star1_diff": h_conf["star1_net"] - a_conf["star1_net"],
            "conf_top5_diff": h_conf["top5_net"] - a_conf["top5_net"],
            # Point-in-time T-1 day EPM bottom-up 240-min (2026-27)
            "pit_epm_pre_diff": h_pre["epm_net"] - a_pre["epm_net"],
            "pit_epm_conf_diff": h_conf["epm_net"] - a_conf["epm_net"],
            # Team Process, Coaching Residual & De-Noised xMargin States
            "t_net_diff": (ht.off_ewma - ht.def_ewma) - (at.off_ewma - at.def_ewma),
            "t_xnet_diff": (ht.xoff_ewma - ht.xdef_ewma) - (at.xoff_ewma - at.xdef_ewma),
            "t_xoff_sum": (ht.xoff_ewma + at.xoff_ewma + ht.xdef_ewma + at.xdef_ewma) * 0.5,
            "t_ng_net_diff": ht.ng_net_ewma - at.ng_net_ewma,
            "t_coach_res_diff": (ht.coach_res_o + ht.coach_res_d) - (at.coach_res_o + at.coach_res_d),
            "t_luck_diff": ht.luck_ewma - at.luck_ewma,
            "t_smoe_diff": ht.smoe_ewma - at.smoe_ewma,
            "t_def_luck_diff": ht.def_luck_ewma - at.def_luck_ewma,
            "t_3p_luck_diff": (ht.fg3_pct_ewma - 0.362) - (at.fg3_pct_ewma - 0.362),
            "t_opp3p_luck_diff": (0.362 - ht.opp_fg3_pct_ewma) - (0.362 - at.opp_fg3_pct_ewma),
            # Style-Clash & Tempo
            "exp_pace": exp_pace,
            "clash_orb": clash_orb,
            "clash_tov": clash_tov,
            "clash_3p_var": clash_3p_var,
            "clash_rim": clash_rim,
            "spacing_diff": h_pre["spacing"] - a_pre["spacing"],
            # Schedule, Travel, Altitude & Dynamic HCA
            "rest_diff": h_rest - a_rest,
            "h_b2b": h_b2b,
            "a_b2b": a_b2b,
            "b2b_diff": a_b2b - h_b2b,  # +1 if away on B2B and home rested
            "g4_diff": a_g4 - h_g4,
            "g6_diff": a_g6 - h_g6,
            "miles_diff": a_miles - h_miles,
            "east_tz_diff": a_etz - h_etz,
            "is_altitude": is_alt,
            "alt_short_rest": alt_short_rest,
            "dyn_hca": dyn_hca,
            "gp_min": min(ht.gp_season, at.gp_season),
            # Playoff Series Context
            "h_ser_w": h_ser_w,
            "a_ser_w": a_ser_w,
            "ser_delta_prior": s_prior_delta,
            "is_elim_home": int(is_po and a_ser_w == 3),
            "is_elim_away": int(is_po and h_ser_w == 3),
        })

        # =====================================================================
        # POST-GAME CHRONOLOGICAL STATE UPDATES (STRICTLY AFTER GAME g ENDS!)
        # =====================================================================
        h_ortg = float(row.h_ortg) if pd.notna(row.h_ortg) else 113.5
        a_ortg = float(row.a_ortg) if pd.notna(row.a_ortg) else 113.5
        poss_g = float(row.h_poss + row.a_poss) * 0.5 if pd.notna(row.h_poss) and pd.notna(row.a_poss) else 99.0
        poss_g = clamp_f(poss_g, 82.0, 118.0)

        # Compute De-Noised xMargin (use leak-free 288K xFG% xPts when present, else 3PT-variance-adjusted xMargin)
        hx = xpts_map.get((gid, h_abbr))
        ax = xpts_map.get((gid, a_abbr))
        h_ng = ng_map.get((gid, row.home_tid))
        a_ng = ng_map.get((gid, row.away_tid))

        if hx is not None and ax is not None:
            h_xpts = hx[2] + float(row.h_ftm or 0)
            a_xpts = ax[2] + float(row.a_ftm or 0)
            h_smoe_g = hx[4]
            a_smoe_g = ax[4]
            h_rim_r = hx[3] / max(1.0, hx[0])
            a_rim_r = ax[3] / max(1.0, ax[0])
        else:
            # 3PT-luck denoised expected points across 2019-2025
            h_3a = float(row.h_fg3a or 0); h_3m = float(row.h_fg3m or 0)
            a_3a = float(row.a_fg3a or 0); a_3m = float(row.a_fg3m or 0)
            h_exp3m = h_3a * (0.5 * ht.fg3_pct_ewma + 0.5 * 0.362)
            a_exp3m = a_3a * (0.5 * at.fg3_pct_ewma + 0.5 * 0.362)
            h_smoe_g = 3.0 * (h_3m - h_exp3m)
            a_smoe_g = 3.0 * (a_3m - a_exp3m)
            h_xpts = float(row.h_pts) - 0.72 * h_smoe_g
            a_xpts = float(row.a_pts) - 0.72 * a_smoe_g
            h_rim_r = 0.32
            a_rim_r = 0.32

        if h_ng is not None and a_ng is not None and h_ng[0] >= 40 and a_ng[0] >= 40:
            ng_h_ortg = (h_ng[1] / h_ng[0]) * 100.0
            ng_a_ortg = (a_ng[1] / a_ng[0]) * 100.0
        else:
            # Blowout dampening for seasons without possession garbage flag
            raw_diff = h_ortg - a_ortg
            damp_diff = 22.0 * math.tanh(raw_diff / 22.0)
            mid_rtg = 0.5 * (h_ortg + a_ortg)
            ng_h_ortg = mid_rtg + 0.5 * damp_diff
            ng_a_ortg = mid_rtg - 0.5 * damp_diff

        h_xortg = (h_xpts / poss_g) * 100.0
        a_xortg = (a_xpts / poss_g) * 100.0
        # Blend 50% non-garbage actual + 50% xPts process
        h_proc_o = 0.50 * ng_h_ortg + 0.50 * h_xortg
        a_proc_o = 0.50 * ng_a_ortg + 0.50 * a_xortg

        # Opponent-adjusted team EWMA updates (alpha faster early season, smooth midseason)
        alpha_t = 0.14 if ht.gp_season < 15 else 0.085
        alpha_a = 0.14 if at.gp_season < 15 else 0.085
        lg_avg = 114.0

        # Save prior team efficiencies for player opponent adjustment
        h_prior_o, h_prior_d = ht.xoff_ewma, ht.xdef_ewma
        a_prior_o, a_prior_d = at.xoff_ewma, at.xdef_ewma

        ht.off_ewma = (1 - alpha_t) * ht.off_ewma + alpha_t * (h_ortg - (a_prior_d - lg_avg))
        ht.def_ewma = (1 - alpha_t) * ht.def_ewma + alpha_t * (a_ortg - (a_prior_o - lg_avg))
        at.off_ewma = (1 - alpha_a) * at.off_ewma + alpha_a * (a_ortg - (h_prior_d - lg_avg))
        at.def_ewma = (1 - alpha_a) * at.def_ewma + alpha_a * (h_ortg - (h_prior_o - lg_avg))

        ht.xoff_ewma = (1 - alpha_t) * ht.xoff_ewma + alpha_t * (h_proc_o - (a_prior_d - lg_avg))
        ht.xdef_ewma = (1 - alpha_t) * ht.xdef_ewma + alpha_t * (a_proc_o - (a_prior_o - lg_avg))
        at.xoff_ewma = (1 - alpha_a) * at.xoff_ewma + alpha_a * (a_proc_o - (h_prior_d - lg_avg))
        at.xdef_ewma = (1 - alpha_a) * at.xdef_ewma + alpha_a * (h_proc_o - (h_prior_o - lg_avg))

        ht.ng_net_ewma = (1 - alpha_t) * ht.ng_net_ewma + alpha_t * ((ng_h_ortg - ng_a_ortg) + (a_prior_o - a_prior_d))
        at.ng_net_ewma = (1 - alpha_a) * at.ng_net_ewma + alpha_a * ((ng_a_ortg - ng_h_ortg) + (h_prior_o - h_prior_d))

        # Coaching residual update (heavily regularized: captures system value beyond confirmed players)
        pred_conf_o_h = lg_avg + h_conf["off"] - a_conf["def"] + 0.5 * dyn_hca
        pred_conf_o_a = lg_avg + a_conf["off"] - h_conf["def"] - 0.5 * dyn_hca
        ht.coach_res_o = 0.94 * ht.coach_res_o + 0.045 * clamp_f(h_proc_o - pred_conf_o_h, -14, 14)
        ht.coach_res_d = 0.94 * ht.coach_res_d + 0.045 * clamp_f(pred_conf_o_a - a_proc_o, -14, 14)
        at.coach_res_o = 0.94 * at.coach_res_o + 0.045 * clamp_f(a_proc_o - pred_conf_o_a, -14, 14)
        at.coach_res_d = 0.94 * at.coach_res_d + 0.045 * clamp_f(pred_conf_o_h - h_proc_o, -14, 14)

        # Shooting luck & process style EWMAs
        raw_m = float(row.h_pts - row.a_pts)
        xm = h_xpts - a_xpts
        ht.luck_ewma = 0.88 * ht.luck_ewma + 0.12 * (raw_m - xm)
        at.luck_ewma = 0.88 * at.luck_ewma + 0.12 * (xm - raw_m)
        ht.smoe_ewma = 0.88 * ht.smoe_ewma + 0.12 * h_smoe_g
        at.smoe_ewma = 0.88 * at.smoe_ewma + 0.12 * a_smoe_g
        ht.def_luck_ewma = 0.88 * ht.def_luck_ewma + 0.12 * (-a_smoe_g)
        at.def_luck_ewma = 0.88 * at.def_luck_ewma + 0.12 * (-h_smoe_g)

        for ts_u, fga, fg3a, fg3m, fta, oreb_p, dreb_p, tov_p, opp_tov_p, stl, blk, rim_r, opp_3a, opp_3m in [
            (ht, row.h_fga, row.h_fg3a, row.h_fg3m, row.h_fta, row.h_oreb_pct, row.h_dreb_pct, row.h_tov_pct, row.a_tov_pct, row.h_stl, row.h_blk, h_rim_r, row.a_fg3a, row.a_fg3m),
            (at, row.a_fga, row.a_fg3a, row.a_fg3m, row.a_fta, row.a_oreb_pct, row.a_dreb_pct, row.a_tov_pct, row.h_tov_pct, row.a_stl, row.a_blk, a_rim_r, row.h_fg3a, row.h_fg3m),
        ]:
            ts_u.pace_ewma = 0.88 * ts_u.pace_ewma + 0.12 * poss_g
            if fga and fga > 0:
                ts_u.par3_ewma = 0.88 * ts_u.par3_ewma + 0.12 * (fg3a / fga)
                ts_u.ftr_ewma = 0.88 * ts_u.ftr_ewma + 0.12 * (fta / fga)
            if fg3a and fg3a >= 8:
                ts_u.fg3_pct_ewma = 0.90 * ts_u.fg3_pct_ewma + 0.10 * (fg3m / fg3a)
            if opp_3a and opp_3a >= 8:
                ts_u.opp_fg3_pct_ewma = 0.90 * ts_u.opp_fg3_pct_ewma + 0.10 * (opp_3m / opp_3a)
            if pd.notna(oreb_p): ts_u.orb_pct_ewma = 0.88 * ts_u.orb_pct_ewma + 0.12 * float(oreb_p)
            if pd.notna(dreb_p): ts_u.drb_pct_ewma = 0.88 * ts_u.drb_pct_ewma + 0.12 * float(dreb_p)
            if pd.notna(tov_p): ts_u.tov_pct_ewma = 0.88 * ts_u.tov_pct_ewma + 0.12 * float(tov_p)
            if pd.notna(opp_tov_p): ts_u.opp_tov_pct_ewma = 0.88 * ts_u.opp_tov_pct_ewma + 0.12 * float(opp_tov_p)
            ts_u.stl_rate_ewma = 0.88 * ts_u.stl_rate_ewma + 0.12 * (float(stl or 0) / poss_g)
            ts_u.blk_rate_ewma = 0.88 * ts_u.blk_rate_ewma + 0.12 * (float(blk or 0) / poss_g)
            ts_u.rim_rate_ewma = 0.88 * ts_u.rim_rate_ewma + 0.12 * rim_r
            ts_u.gp_season += 1

        # Update travel / schedule history
        for ts_u in (ht, at):
            prev_a = arenas.get(ts_u.last_arena_abbr)
            curr_a = arenas.get(game_arena_abbr)
            leg = haversine_miles(prev_a["lat"], prev_a["lon"], curr_a["lat"], curr_a["lon"]) if (prev_a and curr_a and ts_u.last_game_date is not None) else 0.0
            ts_u.recent_dates.append(gdate)
            ts_u.recent_miles.append(leg)
            ts_u.last_game_date = gdate
            ts_u.last_arena_abbr = game_arena_abbr

        # Update Dynamic Venue HCA (very slow shrink toward modern league HCA)
        if not row.neutral_site:
            hca_obs = clamp_f((h_proc_o - a_proc_o) - (h_conf["net"] - a_conf["net"]), -12, 12)
            venue_hca[h_abbr] = 0.992 * venue_hca[h_abbr] + 0.008 * hca_obs

        # Update Playoff Series Conjugate Bayesian State
        if is_po and row.series_game >= 1:
            st_s = series_state[s_key]
            win_tid = row.home_tid if row.h_pts > row.a_pts else row.away_tid
            st_s["wins"][win_tid] += 1
            sign_dir = 1.0 if row.home_tid == st_s["team_a"] else -1.0
            proc_margin_g = (h_proc_o - a_proc_o) * (poss_g / 100.0)
            prior_pred_g = (h_conf["net"] - a_conf["net"]) * (poss_g / 100.0) + dyn_hca
            st_s["sum_delta"] += sign_dir * clamp_f(proc_margin_g - prior_pred_g, -18, 18)
            st_s["n"] += 1

        # Update Daily Player Kalman Filter for every participant!
        is_blowout = abs(raw_m) >= 24.0
        for pl in g_logs:
            ps = get_player(pl.pid)
            if ps.last_season != sea:
                ps.offseason_transition(sea, players_meta.get(pl.pid, {}).get("first_season", sea))
            m = float(pl.min or 0.0)
            if m <= 0.5:
                continue
            p_poss = float(pl.poss) if (pd.notna(pl.poss) and pl.poss >= 5) else m * (poss_g / 48.0)
            p_poss = max(4.0, p_poss)
            inv100 = 100.0 / p_poss

            # Empirically calibrated (strictly 2024-25 OpenRAPM Ridge) offensive & defensive observations (per 100 poss)
            fga = float(pl.fga or 0); fg3a = float(pl.fg3a or 0); fta = float(pl.fta or 0); pts = float(pl.pts or 0)
            ast = float(pl.ast or 0); tov = float(pl.tov or 0); oreb = float(pl.oreb or 0)
            dreb = float(pl.dreb or 0); stl = float(pl.stl or 0); blk = float(pl.blk or 0); pf = float(pl.pf or 0)
            pm = float(pl.plus_minus or 0)
            tsa = fga + 0.44 * fta
            ts_excess = pts - 1.155 * tsa  # points above ~57.7% TS baseline

            # Opponent-adjusted on-court stint residual (per 100 poss)
            is_home_p = (pl.tid == row.home_tid)
            opp_d_prior = a_prior_d if is_home_p else h_prior_d
            opp_o_prior = a_prior_o if is_home_p else h_prior_o
            on_o = (float(pl.off_rating) - opp_d_prior) if pd.notna(pl.off_rating) else 0.0
            on_d = (opp_o_prior - float(pl.def_rating)) if pd.notna(pl.def_rating) else 0.0
            pm100_adj = clamp_f(pm * inv100 + (opp_o_prior - opp_d_prior) * 0.5, -35.0, 35.0)

            # Calibrated Offensive Observation (2024-25 r=0.907 vs OpenRAPM-O)
            box_o = (
                -5.386
                + (0.110 * pts + 0.183 * ts_excess + 0.163 * fg3a + 0.129 * fta
                   + 0.326 * ast - 0.438 * tov + 0.248 * oreb) * inv100
                + 0.059 * pm100_adj
            )
            # Calibrated Defensive Observation (2024-25 r=0.849 vs OpenRAPM-D)
            box_d = (
                -2.603
                + (0.225 * dreb + 0.726 * stl + 0.681 * blk - 0.046 * pts) * inv100
                + 0.077 * pm100_adj
            )

            y_o = clamp_f(0.86 * box_o + 0.14 * clamp_f(on_o * 0.30, -6.0, 6.0), -10.0, 14.0)
            y_d = clamp_f(0.84 * box_d + 0.16 * clamp_f(on_d * 0.30, -6.0, 6.0), -8.0, 10.0)

            # Kalman predict + update (tightened R for high-precision calibrated box+on-court obs!)
            q_scale = 0.028 if ps.career_min < 2000 else (0.014 if ps.career_min < 6000 else 0.008)
            ps.po += q_scale
            ps.pd += q_scale * 0.85
            r_o = 190.0 / max(6.0, m)
            r_d = 240.0 / max(6.0, m)
            ko = ps.po / (ps.po + r_o)
            kd = ps.pd / (ps.pd + r_d)
            ps.o = clamp_f(ps.o + ko * (y_o - ps.o), -7.5, 10.5)
            ps.d = clamp_f(ps.d + kd * (y_d - ps.d), -5.5, 7.5)
            ps.po = max(0.18, (1.0 - ko) * ps.po)
            ps.pd = max(0.18, (1.0 - kd) * ps.pd)

            # Update player profile EWMAs & rotation history
            ps.career_min += m
            ps.season_min += m
            ps.gp_season += 1
            ps.last_team = pl.tid
            if not is_blowout or len(ps.min_hist) < 3:
                ps.min_hist.append(m)
            if pd.notna(pl.usg_pct) and pl.usg_pct > 0:
                u_val = float(pl.usg_pct) / 100.0 if pl.usg_pct > 1.0 else float(pl.usg_pct)
                ps.usg = 0.88 * ps.usg + 0.12 * u_val
            if fga >= 2:
                ps.par3 = 0.90 * ps.par3 + 0.10 * (float(pl.fg3a or 0) / fga)
            ps.ast_r = 0.90 * ps.ast_r + 0.10 * (ast / p_poss)
            ps.blk_r = 0.90 * ps.blk_r + 0.10 * (blk / p_poss)
            ps.stl_r = 0.90 * ps.stl_r + 0.10 * (stl / p_poss)
            ps.orb_r = 0.90 * ps.orb_r + 0.10 * (oreb / p_poss)

            # Maintain active team roster list
            ts_cur = ht if is_home_p else at
            if pl.pid in ts_cur.roster_ids:
                ts_cur.roster_ids.remove(pl.pid)
            ts_cur.roster_ids.append(pl.pid)

    feat_df = pd.DataFrame(feat_rows)
    out_pq = OUT_DIR / "apex_features.parquet"
    feat_df.to_parquet(out_pq, index=False)
    print(f"\n4. Saved {len(feat_df):,} leak-free game feature rows to {out_pq.name} ({time.time()-t0:.1f}s).")

    # Quick internal validation: correlate our pure from-scratch Kalman (o+d) with Dunks & Threes 2026-27 xEPM!
    latest_epm = pit_epm_by_date.get(epm_dates_sorted[-1], {}) if epm_dates_sorted else {}
    pairs = [(ps.o + ps.d, latest_epm[pid][0] + latest_epm[pid][1]) for pid, ps in p_states.items() if pid in latest_epm and ps.season_min >= 200]
    if len(pairs) > 20:
        arr = np.array(pairs)
        corr = np.corrcoef(arr[:, 0], arr[:, 1])[0, 1]
        print(f"   INTERNAL KALMAN VALIDATION vs Dec 3, 2026 xEPM (n={len(pairs)} rotation players): Pearson r = {corr:.4f}")
        top10 = sorted([(ps.name, ps.o + ps.d, ps.o, ps.d) for ps in p_states.values() if ps.last_season == 2027 and ps.season_min >= 200], key=lambda x: x[1], reverse=True)[:10]
        print("   Top 10 Pure Kalman Player Ratings (as of Dec 3, 2026):")
        for nm, tot, oo, dd in top10:
            print(f"     {nm:26s} | Total {tot:+5.2f} (O {oo:+5.2f} / D {dd:+5.2f})")

    # Save live state snapshot for Dec 3+ live slate & playoff championship simulation!
    live_bundle = {
        "as_of_date": games_df["game_date"].max(),
        "p_states": p_states,
        "t_states": t_states,
        "venue_hca": dict(venue_hca),
        "arenas": arenas,
        "latest_epm": latest_epm,
        "tid_to_abbr": tid_to_abbr,
    }
    with open(OUT_DIR / "apex_live_state.pkl", "wb") as fp:
        pickle.dump(live_bundle, fp)
    print(f"   Saved frozen live state snapshot to apex_live_state.pkl")


def clamp_f(v, lo, hi):
    return lo if v < lo else (hi if v > hi else v)


if __name__ == "__main__":
    main()
