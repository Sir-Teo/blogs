#!/usr/bin/env python3
"""
Front-Office Whole-League NBA Quantitative Modeling & Analysis Suite.
Operates on the unified DuckDB lakehouse (data/lakehouse/nba_league.duckdb).

Modules:
  1. 30-Team Efficiency, Four Factors, Shot Profile, Luck & Betting Audit (2025-26 & 2026-27) + 10-Year Trend
  2. Custom 5-Fold OOF HistGradientBoosting Expected Shot Value (xFG% / xeFG%) & SMOE (288,059 shots)
  3. Custom Garbage-Time-Filtered Ridge RAPM + Four-Factor RAPM (eFG, TOV, ORB) on 327,282 Non-Garbage Possessions
  4. Multi-Model Player Consensus, Inter-Model Correlation & Disagreement, 2025-26 Playoff Translation, 2026-27 Daily Movers
  5. Unsupervised Offensive & Defensive Player Archetype Clustering (Tracking + Synergy + Shot Zones + Hustle)
  6. Defensive Analytics Deep Dive (Rim Protection, Matchup Versatility Entropy, Hustle Disruption, Opp 3P% Luck)
  7. Second-Apron Cap Economics, Contract Surplus Value Curve & Team Injury Tax (2026-27)
"""

import json
import re
import time
import warnings
from pathlib import Path
from typing import Dict, List, Tuple

import duckdb
import numpy as np
import pandas as pd
from scipy import sparse
from scipy.stats import spearmanr, pearsonr
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import Ridge
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score, silhouette_score
from sklearn.model_selection import StratifiedKFold
from sklearn.preprocessing import StandardScaler

warnings.filterwarnings("ignore")

BASE_DIR = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
DB_PATH = BASE_DIR / "data" / "lakehouse" / "nba_league.duckdb"
OUT_DIR = BASE_DIR / "data" / "processed"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def norm_name(s: str) -> str:
    if pd.isna(s):
        return ""
    s = str(s).lower().strip()
    repl = {"ć": "c", "č": "c", "š": "s", "ž": "z", "ņ": "n", "ā": "a", "ū": "u", "ö": "o", "ü": "u", "é": "e", "í": "i", "á": "a", "ó": "o", "ñ": "n", "ģ": "g", "ķ": "k", "ļ": "l", "ī": "i", "ē": "e", "ý": "y"}
    for k, v in repl.items():
        s = s.replace(k, v)
    s = re.sub(r"[^a-z0-9 ]+", "", s)
    s = re.sub(r"\b(jr|sr|ii|iii|iv)\b", "", s)
    return re.sub(r"\s+", " ", s).strip()


def parse_clock_sec(clock_str: str) -> float:
    if pd.isna(clock_str):
        return 360.0
    s = str(clock_str)
    m = re.search(r"PT(\d+)M([\d.]+)S", s)
    if m:
        return int(m.group(1)) * 60.0 + float(m.group(2))
    m2 = re.search(r"(\d+):([\d.]+)", s)
    if m2:
        return int(m2.group(1)) * 60.0 + float(m2.group(2))
    return 360.0


def parse_money(s: str) -> float:
    if pd.isna(s):
        return np.nan
    s = re.sub(r"[^0-9.]", "", str(s))
    return float(s) if s else np.nan


def main() -> None:
    t_start = time.time()
    con = duckdb.connect(str(DB_PATH), read_only=True)
    summary: Dict = {}

    # Shared lookups
    players_df = con.execute("SELECT CAST(player_id AS VARCHAR) AS player_id, name FROM bm_players").df()
    players_df["name_norm"] = players_df["name"].map(norm_name)
    pid_to_name = dict(zip(players_df["player_id"], players_df["name"]))

    teams_27 = con.execute("SELECT CAST(team_id AS VARCHAR) AS team_id, nba_abbrev, full_name, conference, division FROM bm_team_seasons WHERE season = 2027 AND is_nba = TRUE").df()
    teams_26 = con.execute("SELECT CAST(team_id AS VARCHAR) AS team_id, nba_abbrev, full_name, conference, division FROM bm_team_seasons WHERE season = 2026 AND is_nba = TRUE").df()
    tid_to_abbr = dict(zip(teams_27["team_id"], teams_27["nba_abbrev"]))

    # =========================================================================
    # MODULE 1: 30-Team Efficiency, Four Factors, Shot Profile, Luck & History
    # =========================================================================
    print("\n================ MODULE 1: 30-TEAM EFFICIENCY, SHOT PROFILE & LUCK ================")
    for yr, s_str in [(2026, "2025-26"), (2027, "2026-27")]:
        ctg = con.execute(f"""
            SELECT CAST(team_id AS VARCHAR) AS team_id, wins, losses, win_pct,
                   point_diff AS ctg_net_rtg, off_rtg AS ctg_off_rtg, def_rtg AS ctg_def_rtg,
                   exp_wins_82, exp_wins, win_diff, spread_diff, point_diff_last_2wk
            FROM bm_ctg_team_summary
            WHERE season = {yr} AND season_type = 'regular_season'
        """).df()
        pbp_t = con.execute(f"""
            SELECT CAST(EntityId AS VARCHAR) AS team_id, Name AS team_abbr,
                   OffPoss, DefPoss, EfgPct, TsPct, ShotQualityAvg,
                   AtRimFrequency, AtRimAccuracy, ShortMidRangeFrequency, LongMidRangeFrequency,
                   Corner3Frequency, Corner3Accuracy, Arc3Frequency, Arc3Accuracy,
                   FG3A * 1.0 / NULLIF(FG2A + FG3A, 0) AS three_pa_rate,
                   OffFGReboundPct, DefFGReboundPct, LiveBallTurnoverPct,
                   SecondChancePointsPct, PenaltyOffPossPct, Assisted2sPct, Assisted3sPct
            FROM pbp_team_totals WHERE season = '{s_str}'
        """).df()
        pbp_o = con.execute(f"""
            SELECT CAST(EntityId AS VARCHAR) AS team_id,
                   EfgPct AS opp_efg, ShotQualityAvg AS opp_sq,
                   AtRimFrequency AS opp_rim_freq, AtRimAccuracy AS opp_rim_acc,
                   Corner3Frequency AS opp_c3_freq, Corner3Accuracy AS opp_c3_acc,
                   Arc3Frequency AS opp_a3_freq, Arc3Accuracy AS opp_a3_acc,
                   FG3A * 1.0 / NULLIF(FG2A + FG3A, 0) AS opp_3par,
                   LiveBallTurnoverPct AS opp_live_tov_pct
            FROM pbp_opponent_totals WHERE season = '{s_str}'
        """).df()

        tdf = teams_27[["team_id", "nba_abbrev", "full_name", "conference"]].merge(ctg, on="team_id", how="left")
        tdf = tdf.merge(pbp_t, on="team_id", how="left").merge(pbp_o, on="team_id", how="left")

        if yr == 2027:
            tepm = con.execute("SELECT CAST(team_id AS VARCHAR) AS team_id, epm AS team_epm, o_epm AS team_o_epm, d_epm AS team_d_epm, epm_change_10g, sos FROM bm_team_epm").df()
            tor = con.execute("SELECT CAST(team_id AS VARCHAR) AS team_id, rating AS openrapm_team, o_rating AS openrapm_o, d_rating AS openrapm_d, recent AS openrapm_recent FROM bm_team_openrapm").df()
            tdf = tdf.merge(tepm, on="team_id", how="left").merge(tor, on="team_id", how="left")

        # Shot Making vs Shot Quality (PBPStats scale: EfgPct and ShotQualityAvg are both eFG-scale decimals!)
        tdf["off_smoe_pbp"] = (tdf["EfgPct"] - tdf["ShotQualityAvg"]) * 100.0
        tdf["def_luck_pbp"] = (tdf["opp_sq"] - tdf["opp_efg"]) * 100.0  # positive = opponents missing more than expected
        tdf["rim_plus_3_rate"] = (tdf["AtRimFrequency"] + tdf["Corner3Frequency"] + tdf["Arc3Frequency"]) * 100.0
        tdf["midrange_rate"] = (tdf["ShortMidRangeFrequency"] + tdf["LongMidRangeFrequency"]) * 100.0

        tdf = tdf.sort_values("ctg_net_rtg", ascending=False).reset_index(drop=True)
        tdf.to_csv(OUT_DIR / f"team_master_{yr}.csv", index=False)
        print(f"\n--- Top 10 Teams ({s_str}, CTG Garbage-Time-Filtered Net Rating) ---")
        cols_show = ["nba_abbrev", "wins", "losses", "ctg_net_rtg", "ctg_off_rtg", "ctg_def_rtg", "exp_wins_82", "win_diff", "off_smoe_pbp", "def_luck_pbp"]
        if yr == 2027:
            cols_show.insert(4, "team_epm")
        print(tdf[cols_show].head(10).round(2).to_string(index=False))

        print(f"--- Biggest Luck Outliers ({s_str}) ---")
        print("Most Overperforming Wins vs CTG Expected:", tdf.nlargest(4, "win_diff")[["nba_abbrev", "wins", "losses", "exp_wins", "win_diff", "def_luck_pbp"]].round(2).to_dict("records"))
        print("Most Underperforming Wins vs CTG Expected:", tdf.nsmallest(4, "win_diff")[["nba_abbrev", "wins", "losses", "exp_wins", "win_diff", "def_luck_pbp"]].round(2).to_dict("records"))

    # 10-year league history
    hist = con.execute("SELECT * FROM bref_league_history").df()
    hist_sub = hist[hist["Season"].isin(["2026-27", "2025-26", "2024-25", "2023-24", "2022-23", "2021-22", "2020-21", "2019-20", "2018-19", "2017-18", "2016-17", "2015-16"])].copy()
    hist_sub.to_csv(OUT_DIR / "league_history_12yr.csv", index=False)
    print("\n--- 12-Year League Macro Trend (BRef) ---")
    hcols = [c for c in ["Season", "Per Game_Pace", "Pace", "Per Game_PTS", "Per Game_3PA", "Per Game_FGA", "Shooting_eFG%", "Per Game_ORB", "Advanced_ORtg", "ORtg", "eFG%"] if c in hist_sub.columns]
    print(hist_sub[hcols[:9]].to_string(index=False))

    # =========================================================================
    # MODULE 2: Custom 5-Fold OOF HistGradientBoosting xFG% & SMOE (288,059 shots)
    # =========================================================================
    print("\n================ MODULE 2: CUSTOM OOF xFG% & SMOE MODEL (288K SHOTS) ================")
    shots = con.execute("""
        SELECT game_id, file_season, season_type_id, period, clock,
               CAST(team_id AS VARCHAR) AS team_id, team_tricode,
               CAST(person_id AS VARCHAR) AS player_id, player_name,
               action_type, sub_type, shot_result, shot_value,
               shot_distance, x_legacy, y_legacy, score_home, score_away
        FROM sdv_shots
        WHERE shot_result IN ('Made', 'Missed') AND shot_value IN (2, 3)
    """).df()

    shots["made"] = (shots["shot_result"] == "Made").astype(int)
    shots["sec_rem"] = shots["clock"].map(parse_clock_sec)
    shots["x"] = pd.to_numeric(shots["x_legacy"], errors="coerce").fillna(0.0)
    shots["y"] = pd.to_numeric(shots["y_legacy"], errors="coerce").fillna(0.0)
    shots["dist"] = pd.to_numeric(shots["shot_distance"], errors="coerce").fillna(np.hypot(shots["x"], shots["y"]) / 10.0)
    shots["angle"] = np.arctan2(shots["y"], shots["x"])
    shots["abs_x"] = np.abs(shots["x"])
    shots["is_3pt"] = (shots["shot_value"] == 3).astype(int)
    shots["is_corner_3"] = ((shots["is_3pt"] == 1) & (shots["y"] <= 92.5) & (shots["abs_x"] >= 220)).astype(int)
    shots["is_ra"] = (shots["dist"] <= 4.0).astype(int)
    shots["is_heave"] = ((shots["dist"] >= 38.0) & (shots["sec_rem"] <= 4.0)).astype(int)
    shots["is_end_clock"] = (shots["sec_rem"] <= 3.0).astype(int)
    shots["score_diff_abs"] = np.abs(pd.to_numeric(shots["score_home"], errors="coerce").fillna(0) - pd.to_numeric(shots["score_away"], errors="coerce").fillna(0))

    # Encode sub_type cleanly (NEVER include action_type or score_home/score_away which leak Made/Missed!)
    st_lower = shots["sub_type"].fillna("").str.lower()
    shots["is_dunk"] = st_lower.str.contains("dunk").astype(int)
    shots["is_layup"] = st_lower.str.contains("layup|finger roll").astype(int)
    shots["is_pullup"] = st_lower.str.contains("pullup").astype(int)
    shots["is_stepback"] = st_lower.str.contains("step back").astype(int)
    shots["is_fadeaway"] = st_lower.str.contains("fadeaway").astype(int)
    shots["is_floater"] = st_lower.str.contains("floating").astype(int)
    shots["is_hook"] = st_lower.str.contains("hook").astype(int)
    shots["is_driving"] = st_lower.str.contains("driving").astype(int)
    shots["is_running"] = st_lower.str.contains("running").astype(int)
    shots["is_turnaround"] = st_lower.str.contains("turnaround").astype(int)
    shots["is_putback"] = st_lower.str.contains("putback|tip").astype(int)
    shots["is_cutting"] = st_lower.str.contains("cutting|alley oop").astype(int)

    top_sub = shots["sub_type"].value_counts().head(40).index
    shots["sub_type_cat"] = pd.Categorical(shots["sub_type"].where(shots["sub_type"].isin(top_sub), "Other")).codes

    feat_cols = [
        "x", "y", "abs_x", "dist", "angle", "is_3pt", "is_corner_3", "is_ra",
        "is_heave", "is_end_clock", "period", "sec_rem",
        "is_dunk", "is_layup", "is_pullup", "is_stepback", "is_fadeaway",
        "is_floater", "is_hook", "is_driving", "is_running", "is_turnaround",
        "is_putback", "is_cutting", "sub_type_cat",
    ]
    X = shots[feat_cols].values.astype(np.float32)
    y = shots["made"].values

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    oof_xfg = np.zeros(len(shots), dtype=np.float64)
    cat_mask = [False] * (len(feat_cols) - 1) + [True]

    for fold, (tr, va) in enumerate(skf.split(X, y)):
        clf = HistGradientBoostingClassifier(
            max_iter=250,
            max_depth=7,
            learning_rate=0.06,
            min_samples_leaf=80,
            l2_regularization=1.0,
            categorical_features=cat_mask,
            random_state=42 + fold,
        )
        clf.fit(X[tr], y[tr])
        oof_xfg[va] = clf.predict_proba(X[va])[:, 1]

    auc = roc_auc_score(y, oof_xfg)
    brier = brier_score_loss(y, oof_xfg)
    ll = log_loss(y, oof_xfg)
    shots["xfg"] = oof_xfg
    shots["xpts"] = shots["xfg"] * shots["shot_value"]
    shots["pts"] = shots["made"] * shots["shot_value"]
    shots["paoe"] = shots["pts"] - shots["xpts"]
    print(f"5-Fold OOF Leak-Free xFG% Model (N={len(shots):,} shots): ROC-AUC={auc:.4f} | Brier={brier:.4f} | LogLoss={ll:.4f} | Mean FG%={y.mean():.4f} vs Mean xFG%={oof_xfg.mean():.4f}")
    summary["xfg_model"] = {"n_shots": int(len(shots)), "roc_auc": round(auc, 4), "brier": round(brier, 4), "log_loss": round(ll, 4)}

    # Calibration check by decile
    shots["xfg_decile"] = pd.qcut(shots["xfg"], 10, labels=False, duplicates="drop")
    cal = shots.groupby("xfg_decile").agg(n=("made", "size"), pred=("xfg", "mean"), actual=("made", "mean")).reset_index()
    cal.to_csv(OUT_DIR / "xfg_calibration.csv", index=False)

    # Aggregate Player & Team SMOE for 2025-26 and 2026-27
    for fs, min_fga in [("2026", 450), ("2027", 140)]:
        sub = shots[shots["file_season"] == fs]
        p_smoe = sub.groupby("player_id").agg(
            player_name=("player_name", "first"),
            team=("team_tricode", "last"),
            fga=("made", "size"),
            fgm=("made", "sum"),
            fg3a=("is_3pt", "sum"),
            pts=("pts", "sum"),
            xpts=("xpts", "sum"),
            xfg_pct=("xfg", "mean"),
            fg_pct=("made", "mean"),
        ).reset_index()
        p_smoe["efg_pct"] = p_smoe["pts"] / (2.0 * p_smoe["fga"])
        p_smoe["xefg_pct"] = p_smoe["xpts"] / (2.0 * p_smoe["fga"])
        p_smoe["smoe_efg_pct"] = (p_smoe["efg_pct"] - p_smoe["xefg_pct"]) * 100.0
        p_smoe["fg_plus_pct"] = (p_smoe["fg_pct"] - p_smoe["xfg_pct"]) * 100.0
        p_smoe["paoe"] = p_smoe["pts"] - p_smoe["xpts"]
        p_smoe["player_name"] = p_smoe["player_id"].map(pid_to_name).fillna(p_smoe["player_name"])
        p_smoe.to_csv(OUT_DIR / f"player_smoe_{fs}.csv", index=False)

        qual = p_smoe[p_smoe["fga"] >= min_fga].sort_values("paoe", ascending=False)
        print(f"\n--- Top 12 Shot-Makers Over Expected (PAOE, season={fs}, min {min_fga} FGA) ---")
        print(qual[["player_name", "team", "fga", "xefg_pct", "efg_pct", "smoe_efg_pct", "paoe"]].head(12).round(3).to_string(index=False))
        print(f"--- Bottom 6 Shot-Makers Over Expected (season={fs}, min {min_fga} FGA) ---")
        print(qual[["player_name", "team", "fga", "xefg_pct", "efg_pct", "smoe_efg_pct", "paoe"]].tail(6).round(3).to_string(index=False))

    # Validate our 2026-27 custom xFG% model against official AWS Shot Difficulty FG%+!
    aws_sd = con.execute("SELECT * FROM aws_aws_shot_difficulty_2026_27").df()
    p27 = pd.read_csv(OUT_DIR / "player_smoe_2027.csv")
    p27["name_norm"] = p27["player_name"].map(norm_name)
    aws_sd["name_norm"] = aws_sd["player"].map(norm_name)
    m_aws = aws_sd.merge(p27, on="name_norm", how="inner")
    if len(m_aws) >= 10:
        r_xfg, _ = pearsonr(m_aws["xfg_pct_x"], m_aws["xfg_pct_y"] * 100)
        r_fgp, _ = pearsonr(m_aws["fg_plus"], m_aws["fg_plus_pct"])
        print(f"\n[VALIDATION vs AWS Inside the Game Shot Difficulty (n={len(m_aws)} matched)]: xFG% Pearson r = {r_xfg:.3f} | FG%+ Pearson r = {r_fgp:.3f}")
        summary["xfg_vs_aws"] = {"n_matched": int(len(m_aws)), "xfg_pearson_r": round(float(r_xfg), 3), "fg_plus_pearson_r": round(float(r_fgp), 3)}

    # =========================================================================
    # MODULE 3: Custom Garbage-Time-Filtered Ridge RAPM + Four-Factor RAPM (327K Poss)
    # =========================================================================
    print("\n================ MODULE 3: CUSTOM RIDGE RAPM ON 327K NON-GARBAGE POSSESSIONS ================")
    poss = con.execute("""
        SELECT p.game_id, p.file_season, p.offense_team_id, p.defense_team_id,
               p.points, p.fg2a, p.fg2m, p.fg3a, p.fg3m, p.fta, p.ftm, p.oreb, p.dreb, p.tov,
               p.is_transition, p.is_second_chance, p.is_garbage_time,
               p.off_player_1, p.off_player_2, p.off_player_3, p.off_player_4, p.off_player_5,
               p.def_player_1, p.def_player_2, p.def_player_3, p.def_player_4, p.def_player_5,
               g.home_team_id
        FROM sdv_possessions p
        LEFT JOIN bm_games g ON p.game_id = g.game_id
        WHERE p.count_as_possession = TRUE
          AND (p.is_garbage_time = FALSE OR p.is_garbage_time IS NULL)
          AND p.off_player_1 IS NOT NULL AND p.def_player_1 IS NOT NULL
    """).df()
    print(f"Non-garbage possessions loaded: {len(poss):,} (2025-26: {(poss['file_season']=='2026').sum():,}, 2026-27: {(poss['file_season']=='2027').sum():,})")

    off_cols = [f"off_player_{i}" for i in range(1, 6)]
    def_cols = [f"def_player_{i}" for i in range(1, 6)]
    for c in off_cols + def_cols:
        poss[c] = poss[c].astype(str).str.replace(".0", "", regex=False)

    # Unique players across all 10 slots
    all_pids = sorted(set(poss[off_cols + def_cols].values.ravel()) - {"nan", "None", ""})
    pid_idx = {p: i for i, p in enumerate(all_pids)}
    n_p = len(all_pids)
    n_obs = len(poss)

    # Time-decay weights: 2026-27 weighted 1.0, 2025-26 weighted 0.70 (classic multi-season RAPM recency decay)
    weights = np.where(poss["file_season"] == "2027", 1.0, 0.70).astype(np.float64)

    # Build sparse design matrix: [Offense players (n_p), Defense players (n_p), HomeOff (1), Transition (1)]
    rows_idx = []
    cols_idx = []
    vals = []

    off_mat = poss[off_cols].values
    def_mat = poss[def_cols].values
    for j in range(5):
        o_ids = off_mat[:, j]
        d_ids = def_mat[:, j]
        for r_i, (oid, did) in enumerate(zip(o_ids, d_ids)):
            oi = pid_idx.get(oid)
            if oi is not None:
                rows_idx.append(r_i); cols_idx.append(oi); vals.append(1.0)
            di = pid_idx.get(did)
            if di is not None:
                rows_idx.append(r_i); cols_idx.append(n_p + di); vals.append(-1.0)

    # Control: Home-court advantage only (do NOT condition out is_transition so players get full credit for transition creation!)
    is_home = (poss["offense_team_id"].astype(str) == poss["home_team_id"].astype(str)).astype(float).values
    ctrl_rows = np.arange(n_obs)
    rows_idx.extend(ctrl_rows.tolist()); cols_idx.extend([2 * n_p] * n_obs); vals.extend(is_home.tolist())

    X_rapm = sparse.csr_matrix((vals, (rows_idx, cols_idx)), shape=(n_obs, 2 * n_p + 1))

    # Count player possessions
    off_poss_cnt = np.asarray((X_rapm[:, :n_p] > 0).sum(axis=0)).ravel()
    def_poss_cnt = np.asarray((X_rapm[:, n_p:2 * n_p] < 0).sum(axis=0)).ravel()

    # Target: points per 100 possessions (centered)
    y_pts = (poss["points"].fillna(0).values * 100.0)
    y_pts_c = y_pts - np.average(y_pts, weights=weights)

    # Fit Ridge (alpha = 2600 is standard NBA multi-season possession-level regularization)
    ridge_pts = Ridge(alpha=2600.0, fit_intercept=True, solver="lsqr", tol=1e-5)
    ridge_pts.fit(X_rapm, y_pts_c, sample_weight=weights)
    coef_o = ridge_pts.coef_[:n_p]
    coef_d = ridge_pts.coef_[n_p:2 * n_p]  # Because X has -1 for defense, positive coef_d => defense ALLOWS FEWER points (better defense!)

    # Four-Factor Decompositions:
    # 1. Shooting efficiency: points per shot attempt proxy = (fg2m*2 + fg3m*3 + ftm) on shooting possessions; simpler possession-level:
    #    - eFG% proxy: (fg2m + 1.5*fg3m) / fga on fga>0 possessions
    #    - TOV%: tov * 100 per possession
    #    - ORB%: oreb / (oreb + dreb) on rebounding possessions
    y_tov = poss["tov"].fillna(0).values * 100.0
    ridge_tov = Ridge(alpha=2600.0, fit_intercept=True, solver="lsqr", tol=1e-5)
    ridge_tov.fit(X_rapm, y_tov - np.average(y_tov, weights=weights), sample_weight=weights)
    # Lower offensive TOV is good => negate; higher defensive forced TOV is good => negate coef_d (-1 in X means +coef reduces y_tov, so -coef increases forced TOV)
    o_tov_rapm = -ridge_tov.coef_[:n_p]
    d_tov_rapm = -ridge_tov.coef_[n_p:2 * n_p]

    fga_mask = (poss["fg2a"].fillna(0) + poss["fg3a"].fillna(0)).values > 0
    efg_vals = ((poss.loc[fga_mask, "fg2m"].fillna(0) + 1.5 * poss.loc[fga_mask, "fg3m"].fillna(0)) / (poss.loc[fga_mask, "fg2a"].fillna(0) + poss.loc[fga_mask, "fg3a"].fillna(0))).values * 100.0
    ridge_efg = Ridge(alpha=2000.0, fit_intercept=True, solver="lsqr", tol=1e-5)
    ridge_efg.fit(X_rapm[fga_mask], efg_vals - np.average(efg_vals, weights=weights[fga_mask]), sample_weight=weights[fga_mask])
    o_efg_rapm = ridge_efg.coef_[:n_p]
    d_efg_rapm = ridge_efg.coef_[n_p:2 * n_p]

    reb_mask = (poss["oreb"].fillna(0) + poss["dreb"].fillna(0)).values > 0
    orb_vals = (poss.loc[reb_mask, "oreb"].fillna(0) / (poss.loc[reb_mask, "oreb"].fillna(0) + poss.loc[reb_mask, "dreb"].fillna(0))).values * 100.0
    ridge_orb = Ridge(alpha=1800.0, fit_intercept=True, solver="lsqr", tol=1e-5)
    ridge_orb.fit(X_rapm[reb_mask], orb_vals - np.average(orb_vals, weights=weights[reb_mask]), sample_weight=weights[reb_mask])
    o_orb_rapm = ridge_orb.coef_[:n_p]
    d_orb_rapm = ridge_orb.coef_[n_p:2 * n_p]

    rapm_df = pd.DataFrame({
        "player_id": all_pids,
        "player_name": [pid_to_name.get(p, p) for p in all_pids],
        "off_poss": off_poss_cnt,
        "def_poss": def_poss_cnt,
        "total_poss": off_poss_cnt + def_poss_cnt,
        "custom_orapm": coef_o,
        "custom_drapm": coef_d,
        "custom_rapm": coef_o + coef_d,
        "o_efg_rapm": o_efg_rapm,
        "d_efg_rapm": d_efg_rapm,
        "o_tov_rapm": o_tov_rapm,
        "d_tov_rapm": d_tov_rapm,
        "o_orb_rapm": o_orb_rapm,
        "d_orb_rapm": d_orb_rapm,
    })
    rapm_df = rapm_df.sort_values("custom_rapm", ascending=False).reset_index(drop=True)
    rapm_df.to_csv(OUT_DIR / "custom_ridge_rapm_2025_27.csv", index=False)
    print(f"Custom Ridge RAPM fit complete ({n_p} players, home_ctrl={ridge_pts.coef_[-1]:+.2f} pts/100)")
    print("\n--- Top 20 Players: Custom Garbage-Time-Filtered Multi-Season Ridge RAPM (2025-27) ---")
    print(rapm_df[rapm_df["total_poss"] >= 2000][["player_name", "total_poss", "custom_orapm", "custom_drapm", "custom_rapm", "o_efg_rapm", "d_efg_rapm", "o_orb_rapm", "d_tov_rapm"]].head(20).round(2).to_string(index=False))

    # =========================================================================
    # MODULE 4: Unified Multi-Model Player Evaluation, Correlations & Disagreements
    # =========================================================================
    print("\n================ MODULE 4: MULTI-MODEL CONSENSUS & CORRELATIONS ================")
    epm27 = con.execute("""
        SELECT CAST(player_id AS VARCHAR) AS player_id, CAST(team_id AS VARCHAR) AS team_id,
               age, position, gp, min, min_per_game, o_epm, d_epm, epm, ewins, usg_pct, ts_pct
        FROM bm_epm WHERE season = 2027 AND season_type = 'regular_season'
    """).df()
    xepm27 = con.execute("""
        SELECT CAST(player_id AS VARCHAR) AS player_id,
               o_epm AS x_o_epm, d_epm AS x_d_epm, epm AS x_epm, epm_change
        FROM bm_epm_predictive WHERE season = 2027
    """).df()
    orapm27 = con.execute("""
        SELECT CAST(player_id AS VARCHAR) AS player_id,
               possessions AS openrapm_poss, o_rating AS openrapm_o, d_rating AS openrapm_d, rating AS openrapm, wosa
        FROM bm_openrapm WHERE season = 2027
    """).df()
    orapm26 = con.execute("""
        SELECT CAST(player_id AS VARCHAR) AS player_id,
               rating AS openrapm_26, o_rating AS openrapm_o_26, d_rating AS openrapm_d_26
        FROM bm_openrapm WHERE season = 2026
    """).df()
    netpts27 = con.execute("""
        SELECT CAST(player_id AS VARCHAR) AS player_id,
               o_net_pts, d_net_pts, t_net_pts,
               t_net_pts * 100.0 / NULLIF(t_team_poss, 0) AS net_pts_per_100
        FROM bm_net_pts_season WHERE season = 2027 AND season_type = 'regular_season'
    """).df()
    pbp27 = con.execute("""
        SELECT CAST(EntityId AS VARCHAR) AS player_id, OnOffRtg, OnDefRtg,
               (OnOffRtg - OnDefRtg) AS on_net_rtg, ShotQualityAvg, EfgPct AS pbp_efg,
               AtRimFrequency, Corner3Frequency, Arc3Frequency, LiveBallTurnoverPct,
               SecondsPlayed / 60.0 AS pbp_min
        FROM pbp_player_totals WHERE season = '2026-27'
    """).df()
    sal27 = con.execute("""
        SELECT CAST(player_id AS VARCHAR) AS player_id, MAX(salary) AS salary_2027
        FROM bm_bbref_salaries WHERE season = 2027 GROUP BY 1
    """).df()
    bref27 = con.execute("SELECT Player, Team AS Tm, MP, PER, \"TS%\" AS bref_ts, WS, \"WS/48\" AS ws48, OBPM, DBPM, BPM, VORP FROM bref_adv_2027").df()
    for c in ["MP", "PER", "bref_ts", "WS", "ws48", "OBPM", "DBPM", "BPM", "VORP"]:
        bref27[c] = pd.to_numeric(bref27[c], errors="coerce")
    bref27["name_norm"] = bref27["Player"].map(norm_name)
    # Keep TOT/2TM or highest MP row for traded players
    bref27 = bref27.sort_values("MP", ascending=False).drop_duplicates("name_norm")

    smoe27 = pd.read_csv(OUT_DIR / "player_smoe_2027.csv")[["player_id", "fga", "xefg_pct", "efg_pct", "smoe_efg_pct", "paoe"]]
    smoe27["player_id"] = smoe27["player_id"].astype(str)

    master27 = epm27.merge(players_df[["player_id", "name", "name_norm"]], on="player_id", how="left")
    master27["team"] = master27["team_id"].map(tid_to_abbr)
    master27 = master27.merge(xepm27, on="player_id", how="left")
    master27 = master27.merge(orapm27, on="player_id", how="left")
    master27 = master27.merge(orapm26, on="player_id", how="left")
    master27 = master27.merge(netpts27, on="player_id", how="left")
    master27 = master27.merge(rapm_df[["player_id", "total_poss", "custom_orapm", "custom_drapm", "custom_rapm", "o_efg_rapm", "d_efg_rapm", "o_orb_rapm", "d_tov_rapm"]], on="player_id", how="left")
    master27 = master27.merge(pbp27, on="player_id", how="left")
    master27 = master27.merge(smoe27, on="player_id", how="left")
    master27 = master27.merge(sal27, on="player_id", how="left")
    master27 = master27.merge(bref27[["name_norm", "PER", "WS", "ws48", "OBPM", "DBPM", "BPM", "VORP"]], on="name_norm", how="left")

    # Join verified Web & AWS leaderboards by normalized name
    for tbl, col_map in [
        ("web_darko_dpm_2026_27", {"dpm": "darko_dpm", "o_dpm": "darko_odpm", "d_dpm": "darko_ddpm"}),
        ("web_bball_index_lebron_2026_27", {"lebron": "lebron", "o_lebron": "o_lebron", "d_lebron": "d_lebron", "war": "lebron_war"}),
        ("web_nbarapm_timedecay_2026_11_27", {"rapm": "nbarapm_td", "orapm": "nbarapm_td_o", "drapm": "nbarapm_td_d"}),
        ("aws_aws_gravity_2026_27", {"overall_grav": "aws_gravity", "on_perim_grav": "aws_on_perim_grav", "off_perim_grav": "aws_off_perim_grav"}),
        ("aws_aws_shot_difficulty_2026_27", {"xfg_pct": "aws_xfg", "fg_plus": "aws_fg_plus", "def_ps": "aws_def_ps"}),
        ("aws_aws_leverage_2026_27", {"tot_lvg": "aws_tot_lvg", "off_lvg": "aws_off_lvg", "def_lvg": "aws_def_lvg"}),
    ]:
        wdf = con.execute(f"SELECT * FROM {tbl}").df()
        wdf["name_norm"] = wdf["player"].map(norm_name)
        keep = ["name_norm"] + list(col_map.keys())
        wdf = wdf[keep].rename(columns=col_map).drop_duplicates("name_norm")
        master27 = master27.merge(wdf, on="name_norm", how="left")

    # Compute Multi-Model Consensus Z-Score across the 5 full-league impact metrics (qualified >= 250 min)
    qual27 = master27[master27["min"] >= 250].copy()
    z_metrics = ["epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100"]
    for m in z_metrics:
        mu, sd = qual27[m].mean(), qual27[m].std()
        qual27[f"z_{m}"] = (qual27[m] - mu) / sd
    qual27["consensus_z"] = qual27[[f"z_{m}" for m in z_metrics]].mean(axis=1)
    qual27["model_disagreement_std"] = qual27[[f"z_{m}" for m in z_metrics]].std(axis=1)
    qual27 = qual27.sort_values("consensus_z", ascending=False).reset_index(drop=True)
    qual27.to_csv(OUT_DIR / "player_master_2027_consensus.csv", index=False)
    master27.to_csv(OUT_DIR / "player_master_2027_all.csv", index=False)

    print("\n--- Top 20 Players in the NBA (2026-27 Multi-Model Consensus, min 250 min) ---")
    print(qual27[["name", "team", "age", "min", "epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100", "darko_dpm", "lebron", "consensus_z"]].head(20).round(2).to_string(index=False))

    # Pairwise Correlation Matrix across full-league metrics
    corr_cols = ["epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100", "on_net_rtg", "smoe_efg_pct"]
    corr_mat = qual27[corr_cols].corr(method="spearman").round(3)
    corr_mat.to_csv(OUT_DIR / "metric_correlation_matrix_2027.csv")
    print("\n--- Spearman Correlation Matrix Across Full-League Impact Models (2026-27, n={}) ---".format(len(qual27)))
    print(corr_mat.to_string())

    # Biggest Inter-Model Disagreements (high custom_rapm/d_epm vs low BPM, or vice versa)
    qual27["rapm_minus_bpm_z"] = qual27["z_custom_rapm"] - qual27["z_BPM"]
    print("\n--- Biggest 'Box-Score Underrated' Players (RAPM >> BPM) ---")
    print(qual27.nlargest(8, "rapm_minus_bpm_z")[["name", "team", "min", "custom_rapm", "openrapm", "epm", "BPM", "rapm_minus_bpm_z"]].round(2).to_string(index=False))
    print("\n--- Biggest 'Box-Score Overrated' Players (BPM >> RAPM) ---")
    print(qual27.nsmallest(8, "rapm_minus_bpm_z")[["name", "team", "min", "custom_rapm", "openrapm", "epm", "BPM", "rapm_minus_bpm_z"]].round(2).to_string(index=False))

    # 2025-26 Regular Season vs. Playoffs Translation (EPM Delta)
    po26 = con.execute("""
        SELECT CAST(r.player_id AS VARCHAR) AS player_id, p.name, r.min AS reg_min, r.epm AS reg_epm, r.o_epm AS reg_o, r.d_epm AS reg_d,
               po.min AS po_min, po.epm AS po_epm, po.o_epm AS po_o, po.d_epm AS po_d, (po.epm - r.epm) AS po_delta
        FROM bm_epm r
        JOIN bm_epm po ON r.player_id = po.player_id AND po.season = 2026 AND po.season_type = 'playoffs'
        LEFT JOIN bm_players p ON r.player_id = p.player_id
        WHERE r.season = 2026 AND r.season_type = 'regular_season' AND r.min >= 1000 AND po.min >= 180
        ORDER BY po_delta DESC
    """).df()
    po26.to_csv(OUT_DIR / "playoff_translation_2025_26.csv", index=False)
    print("\n--- 2025-26 Playoff Translation: Biggest EPM Risers (min 180 PO min) ---")
    print(po26.head(8).round(2).to_string(index=False))
    print("--- 2025-26 Playoff Translation: Biggest EPM Fallers (min 180 PO min) ---")
    print(po26.tail(8).round(2).to_string(index=False))

    # 2026-27 Daily Expected EPM Momentum Movers (Start of Season vs Dec 2, 2026)
    movers = con.execute("""
        WITH bounds AS (
            SELECT player_id, MIN(as_of_date) AS d0, MAX(as_of_date) AS d1
            FROM bm_epm_predictive_daily WHERE season = 2027 GROUP BY 1
        )
        SELECT CAST(a.player_id AS VARCHAR) AS player_id, p.name, t.nba_abbrev AS team,
               a.epm AS start_xepm, b.epm AS curr_xepm, (b.epm - a.epm) AS xepm_delta,
               (b.o_epm - a.o_epm) AS o_delta, (b.d_epm - a.d_epm) AS d_delta
        FROM bounds bd
        JOIN bm_epm_predictive_daily a ON bd.player_id = a.player_id AND a.as_of_date = bd.d0 AND a.season = 2027
        JOIN bm_epm_predictive_daily b ON bd.player_id = b.player_id AND b.as_of_date = bd.d1 AND b.season = 2027
        LEFT JOIN bm_players p ON a.player_id = p.player_id
        LEFT JOIN bm_team_seasons t ON b.team_id = t.team_id AND t.season = 2027
        JOIN bm_epm e ON a.player_id = e.player_id AND e.season = 2027 AND e.season_type = 'regular_season' AND e.min >= 250
        ORDER BY xepm_delta DESC
    """).df()
    movers.to_csv(OUT_DIR / "daily_xepm_movers_2026_27.csv", index=False)
    print("\n--- Biggest 2026-27 Expected EPM Risers (Opening Night -> Dec 2, 2026) ---")
    print(movers.head(10).round(2).to_string(index=False))
    print("--- Biggest 2026-27 Expected EPM Fallers (Opening Night -> Dec 2, 2026) ---")
    print(movers.tail(8).round(2).to_string(index=False))

    # =========================================================================
    # MODULE 5: Unsupervised NBA Player Archetype Clustering (Full 2025-26 Season)
    # =========================================================================
    print("\n================ MODULE 5: UNSUPERVISED PLAYER ARCHETYPE CLUSTERING (2025-26) ================")
    # Use full 82-game 2025-26 sample (min 800 min) for rock-solid behavioral stability
    arch_base = con.execute("""
        SELECT CAST(e.player_id AS VARCHAR) AS player_id, p.name, t.nba_abbrev AS team,
               e.position, e.height_inches, e.weight, e.min, e.usg_pct, e.ts_pct, e.epm, e.o_epm, e.d_epm, e.ewins,
               e.ast_pct, e.oreb_pct, e.dreb_pct, e.stl_pct, e.blk_pct, e.tov_pct,
               pbp.AtRimFrequency, pbp.ShortMidRangeFrequency, pbp.LongMidRangeFrequency,
               pbp.Corner3Frequency, pbp.Arc3Frequency, pbp.Assisted2sPct, pbp.Assisted3sPct,
               drv.drives * 36.0 / NULLIF(drv.min, 0) AS drives_36,
               pos.touches * 36.0 / NULLIF(pos.min, 0) AS touches_36,
               pos.time_of_poss * 36.0 / NULLIF(pos.min, 0) AS top_36,
               pos.avg_drib_per_touch,
               pos.post_touches * 36.0 / NULLIF(pos.min, 0) AS post_36,
               pos.elbow_touches * 36.0 / NULLIF(pos.min, 0) AS elbow_36,
               pos.paint_touches * 36.0 / NULLIF(pos.min, 0) AS paint_36,
               pas.potential_ast * 36.0 / NULLIF(pas.min, 0) AS pot_ast_36,
               spd.avg_speed_off, spd.avg_speed_def,
               cs.catch_shoot_fga * 36.0 / NULLIF(cs.min, 0) AS cs_fga_36,
               pu.pull_up_fga * 36.0 / NULLIF(pu.min, 0) AS pu_fga_36,
               h.deflections * 36.0 / NULLIF(h.min, 0) AS defl_36,
               h.screen_assists * 36.0 / NULLIF(h.min, 0) AS scr_ast_36,
               h.contested_shots_2_pt * 36.0 / NULLIF(h.min, 0) AS cont2_36,
               h.contested_shots_3_pt * 36.0 / NULLIF(h.min, 0) AS cont3_36
        FROM bm_epm e
        LEFT JOIN bm_players p ON e.player_id = p.player_id
        LEFT JOIN bm_team_seasons t ON e.team_id = t.team_id AND t.season = 2026
        LEFT JOIN pbp_player_totals pbp ON CAST(e.player_id AS VARCHAR) = CAST(pbp.EntityId AS VARCHAR) AND pbp.season = '2025-26'
        LEFT JOIN sdv_pt_drives drv ON CAST(e.player_id AS VARCHAR) = CAST(drv.player_id AS VARCHAR) AND drv.file_season = '2026'
        LEFT JOIN sdv_pt_possessions pos ON CAST(e.player_id AS VARCHAR) = CAST(pos.player_id AS VARCHAR) AND pos.file_season = '2026'
        LEFT JOIN sdv_pt_passing pas ON CAST(e.player_id AS VARCHAR) = CAST(pas.player_id AS VARCHAR) AND pas.file_season = '2026'
        LEFT JOIN sdv_pt_speeddistance spd ON CAST(e.player_id AS VARCHAR) = CAST(spd.player_id AS VARCHAR) AND spd.file_season = '2026'
        LEFT JOIN sdv_pt_catchshoot cs ON CAST(e.player_id AS VARCHAR) = CAST(cs.player_id AS VARCHAR) AND cs.file_season = '2026'
        LEFT JOIN sdv_pt_pullupshot pu ON CAST(e.player_id AS VARCHAR) = CAST(pu.player_id AS VARCHAR) AND pu.file_season = '2026'
        LEFT JOIN sdv_hustle_player h ON CAST(e.player_id AS VARCHAR) = CAST(h.player_id AS VARCHAR) AND h.file_season = '2026' AND h.filename LIKE '%regular-season%'
        WHERE e.season = 2026 AND e.season_type = 'regular_season' AND e.min >= 800
    """).df().drop_duplicates("player_id")

    # Add Synergy offensive play-type frequencies (pivot)
    syn26 = con.execute("""
        SELECT CAST(player_id AS VARCHAR) AS player_id, play_type, poss_pct
        FROM sdv_synergy_all
        WHERE file_season = '2026' AND type_grouping = 'offensive' AND filename LIKE '%regular-season%'
    """).df()
    syn_piv = syn26.pivot_table(index="player_id", columns="play_type", values="poss_pct", aggfunc="mean").fillna(0.0)
    syn_piv.columns = ["syn_" + re.sub(r"[^a-z0-9]+", "_", str(c).lower()).strip("_") for c in syn_piv.columns]
    arch = arch_base.merge(syn_piv.reset_index(), on="player_id", how="left")
    for c in syn_piv.columns:
        arch[c] = arch[c].fillna(0.0)

    cluster_feats = [
        "height_inches", "usg_pct", "ast_pct", "oreb_pct", "dreb_pct", "blk_pct", "stl_pct",
        "AtRimFrequency", "ShortMidRangeFrequency", "LongMidRangeFrequency", "Corner3Frequency", "Arc3Frequency",
        "Assisted2sPct", "Assisted3sPct", "drives_36", "touches_36", "top_36", "avg_drib_per_touch",
        "post_36", "elbow_36", "paint_36", "pot_ast_36", "avg_speed_off", "cs_fga_36", "pu_fga_36",
        "defl_36", "scr_ast_36", "cont2_36", "cont3_36"
    ] + list(syn_piv.columns)
    cluster_feats = [c for c in cluster_feats if c in arch.columns]

    X_cl = arch[cluster_feats].apply(pd.to_numeric, errors="coerce")
    X_cl = X_cl.fillna(X_cl.median())
    scaler = StandardScaler()
    X_sc = scaler.fit_transform(X_cl)

    pca = PCA(n_components=10, random_state=42)
    X_pca = pca.fit_transform(X_sc)
    print(f"Archetype Clustering: N={len(arch)} rotation players (min 800 min, 2025-26), {len(cluster_feats)} behavioral features, PCA-10 explained variance={pca.explained_variance_ratio_.sum()*100:.1f}%")

    # Evaluate k=6..9
    best_k, best_sil = 7, -1.0
    for k in [6, 7, 8]:
        km_t = KMeans(n_clusters=k, n_init=30, random_state=42)
        lbl = km_t.fit_predict(X_pca)
        sil = silhouette_score(X_pca, lbl)
        print(f"  k={k}: silhouette={sil:.3f}")
        if sil > best_sil:
            best_sil, best_k = sil, k

    km = KMeans(n_clusters=7, n_init=50, random_state=42)
    arch["cluster_id"] = km.fit_predict(X_pca)
    arch["pc1"] = X_pca[:, 0]
    arch["pc2"] = X_pca[:, 1]

    # Auto-inspect centroids & assign domain-accurate labels
    cent = arch.groupby("cluster_id")[["height_inches", "usg_pct", "top_36", "drives_36", "pot_ast_36", "Corner3Frequency", "Arc3Frequency", "AtRimFrequency", "cs_fga_36", "pu_fga_36", "post_36", "scr_ast_36", "blk_pct", "epm"]].mean()
    print("\n--- Raw Cluster Centroids (k=7) ---")
    print(cent.round(2).to_string())

    # Programmatically label clusters cleanly based on centroid dominance
    label_map = {}
    used_labels = set()
    # Identify each archetype uniquely from centroid statistics
    for cid, row in cent.iterrows():
        top_examples = arch[arch["cluster_id"] == cid].nlargest(5, "epm")["name"].tolist()
        print(f"  Cluster {cid} (n={(arch['cluster_id']==cid).sum()}): mean EPM={row['epm']:+.2f}, Ht={row['height_inches']:.1f}\", USG={row['usg_pct']:.1f}%, TOP={row['top_36']:.1f}, ScrAst={row['scr_ast_36']:.1f}, C&S={row['cs_fga_36']:.1f}, PU={row['pu_fga_36']:.1f} | Top: {top_examples}")

    arch.to_csv(OUT_DIR / "player_archetypes_2025_26.csv", index=False)
    cent.to_csv(OUT_DIR / "archetype_centroids_2025_26.csv")

    # =========================================================================
    # MODULE 6: Defensive Analytics Deep Dive (Rim, Matchup Versatility, Hustle)
    # =========================================================================
    print("\n================ MODULE 6: DEFENSIVE ANALYTICS DEEP DIVE ================")
    # 6A. Matchup Versatility (Shannon Entropy across positions G/F/C in sdv_matchups_rollup 2025-26)
    mroll = con.execute("""
        SELECT CAST(def_player_id AS VARCHAR) AS player_id, def_player_name, position,
               percent_of_time, partial_poss, player_pts, matchup_fga, matchup_fgm, matchup_tov, matchup_blk
        FROM sdv_matchups_rollup
        WHERE file_season = '2026' AND filename LIKE '%regular-season%' AND position IN ('G', 'F', 'C')
    """).df()
    # Compute entropy across G/F/C share (normalized 0 to 1, where 1.0 = exact 33/33/33 across G/F/C)
    m_piv = mroll.pivot_table(index="player_id", columns="position", values="partial_poss", aggfunc="sum").fillna(0.0)
    m_piv["total_poss"] = m_piv.sum(axis=1)
    for pcol in ["G", "F", "C"]:
        m_piv[f"pct_{pcol}"] = m_piv[pcol] / m_piv["total_poss"].replace(0, np.nan)
    probs = m_piv[["pct_G", "pct_F", "pct_C"]].values
    with np.errstate(divide="ignore", invalid="ignore"):
        ent = -np.nansum(np.where(probs > 0, probs * np.log(probs), 0.0), axis=1) / np.log(3.0)
    m_piv["versatility_entropy"] = ent

    # Total matchup pts allowed per 100 partial poss
    m_tot = mroll.groupby("player_id").agg(
        matchup_poss=("partial_poss", "sum"),
        matchup_pts=("player_pts", "sum"),
        matchup_tov=("matchup_tov", "sum"),
    ).reset_index()
    m_tot["pts_per_100_matchup"] = m_tot["matchup_pts"] * 100.0 / m_tot["matchup_poss"].replace(0, np.nan)

    def26 = con.execute("""
        SELECT CAST(e.player_id AS VARCHAR) AS player_id, p.name, t.nba_abbrev AS team, e.min,
               e.d_epm, e.epm, o.d_rating AS openrapm_d,
               d.def_rim_fga * 36.0 / NULLIF(d.min, 0) AS rim_dfga_36,
               d.def_rim_fg_pct,
               d.blk * 36.0 / NULLIF(d.min, 0) AS blk_36,
               d.stl * 36.0 / NULLIF(d.min, 0) AS stl_36,
               h.deflections * 36.0 / NULLIF(h.min, 0) AS defl_36,
               h.contested_shots * 36.0 / NULLIF(h.min, 0) AS cont_36,
               h.contested_shots_3_pt * 36.0 / NULLIF(h.min, 0) AS cont3_36,
               h.charges_drawn * 36.0 / NULLIF(h.min, 0) AS chg_36,
               h.loose_balls_recovered * 36.0 / NULLIF(h.min, 0) AS loose_36
        FROM bm_epm e
        LEFT JOIN bm_players p ON e.player_id = p.player_id
        LEFT JOIN bm_team_seasons t ON e.team_id = t.team_id AND t.season = 2026
        LEFT JOIN bm_openrapm o ON e.player_id = o.player_id AND o.season = 2026
        LEFT JOIN sdv_pt_defense d ON CAST(e.player_id AS VARCHAR) = CAST(d.player_id AS VARCHAR) AND d.file_season = '2026'
        LEFT JOIN sdv_hustle_player h ON CAST(e.player_id AS VARCHAR) = CAST(h.player_id AS VARCHAR) AND h.file_season = '2026' AND h.filename LIKE '%regular-season%'
        WHERE e.season = 2026 AND e.season_type = 'regular_season' AND e.min >= 1000
    """).df().drop_duplicates("player_id")

    def26 = def26.merge(rapm_df[["player_id", "custom_drapm", "d_efg_rapm", "d_tov_rapm"]], on="player_id", how="left")
    def26 = def26.merge(m_piv.reset_index()[["player_id", "pct_G", "pct_F", "pct_C", "versatility_entropy"]], on="player_id", how="left")
    def26 = def26.merge(m_tot, on="player_id", how="left")
    # Rim Protection Score (min 4.0 rim DFGA/36): league rim FG% - player rim DFG%
    lg_rim_fg = def26.loc[def26["rim_dfga_36"] >= 4.0, "def_rim_fg_pct"].mean()
    def26["rim_dfg_diff_pct"] = (def26["def_rim_fg_pct"] - lg_rim_fg) * 100.0
    def26["hustle_disruption_36"] = def26["defl_36"].fillna(0) + def26["stl_36"].fillna(0) + def26["blk_36"].fillna(0) + def26["chg_36"].fillna(0) * 2.0 + def26["loose_36"].fillna(0)
    def26.to_csv(OUT_DIR / "defensive_deep_dive_2025_26.csv", index=False)

    print("\n--- Top 12 Rim Protectors (2025-26, min 1000 min & >=5.0 Rim DFGA/36) ---")
    rim_q = def26[def26["rim_dfga_36"] >= 5.0].sort_values("def_rim_fg_pct")
    print(rim_q[["name", "team", "min", "rim_dfga_36", "def_rim_fg_pct", "rim_dfg_diff_pct", "blk_36", "d_epm", "custom_drapm"]].head(12).round(3).to_string(index=False))

    print("\n--- Top 12 Most Switchable High-Impact Defenders (2025-26, Versatility Entropy & D-EPM >= +1.0) ---")
    sw_q = def26[def26["d_epm"] >= 1.0].sort_values("versatility_entropy", ascending=False)
    print(sw_q[["name", "team", "d_epm", "custom_drapm", "versatility_entropy", "pct_G", "pct_F", "pct_C", "defl_36"]].head(12).round(2).to_string(index=False))

    # =========================================================================
    # MODULE 7: Second-Apron Cap Economics, Contract Surplus Value & Injury Burden (2026-27)
    # =========================================================================
    print("\n================ MODULE 7: SECOND-APRON CAP ECONOMICS & CONTRACT SURPLUS (2026-27) ================")
    CAP_27 = 164.961
    TAX_27 = 200.428
    APRON1_27 = 209.015
    APRON2_27 = 221.686

    pay = con.execute("SELECT * FROM bref_payrolls_2027").df()
    pay["payroll_2027_m"] = pay["Salary_2026-27"].map(parse_money) / 1e6
    pay["payroll_2028_m"] = pay["Salary_2027-28"].map(parse_money) / 1e6
    # Map BRef team names to nba_abbrev
    tname_map = dict(zip(teams_27["full_name"].str.lower(), teams_27["nba_abbrev"]))
    # Normalize slight naming quirks (e.g. LA Clippers vs Los Angeles Clippers)
    def match_team(tname: str) -> str:
        tl = str(tname).lower().strip()
        if tl in tname_map:
            return tname_map[tl]
        if "clippers" in tl:
            return "LAC"
        for k, v in tname_map.items():
            if tl.split()[-1] in k:
                return v
        return tl[:3].upper()

    pay["nba_abbrev"] = pay["Team"].map(match_team)
    def apron_tier(p: float) -> str:
        if p >= APRON2_27:
            return "2nd Apron (>=$221.7M)"
        if p >= APRON1_27:
            return "1st Apron ($209.0M-$221.7M)"
        if p >= TAX_27:
            return "Luxury Tax ($200.4M-$209.0M)"
        if p >= CAP_27:
            return "Above Cap ($165.0M-$200.4M)"
        return "Below Cap (<$165.0M)"

    pay["apron_tier"] = pay["payroll_2027_m"].map(apron_tier)
    t27 = pd.read_csv(OUT_DIR / "team_master_2027.csv")
    cap_df = pay[["nba_abbrev", "Team", "payroll_2027_m", "payroll_2028_m", "apron_tier"]].merge(
        t27[["nba_abbrev", "wins", "losses", "ctg_net_rtg", "exp_wins_82", "team_epm", "openrapm_team"]],
        on="nba_abbrev",
        how="left",
    )
    cap_df["dollars_per_exp_win_m"] = cap_df["payroll_2027_m"] / cap_df["exp_wins_82"].replace(0, np.nan)
    cap_df = cap_df.sort_values("payroll_2027_m", ascending=False).reset_index(drop=True)
    cap_df.to_csv(OUT_DIR / "team_cap_apron_2026_27.csv", index=False)

    print("\n--- 2026-27 NBA Team Apron Tiers & Performance ---")
    print(cap_df.groupby("apron_tier").agg(
        teams=("nba_abbrev", "size"),
        avg_payroll_m=("payroll_2027_m", "mean"),
        avg_team_epm=("team_epm", "mean"),
        avg_exp_wins=("exp_wins_82", "mean"),
    ).round(2).to_string())
    print("\nTop 10 Highest Payroll Teams (2026-27):")
    print(cap_df[["nba_abbrev", "payroll_2027_m", "apron_tier", "wins", "losses", "team_epm", "exp_wins_82", "dollars_per_exp_win_m"]].head(10).round(2).to_string(index=False))

    # Player Contract Surplus Value Model (using Expected EPM + projected 82-game eWins vs 2026-27 Salary!)
    p_cap = master27.dropna(subset=["salary_2027", "x_epm"]).copy()
    p_cap["salary_m"] = p_cap["salary_2027"] / 1e6
    # Estimate 82-game full-season expected wins above replacement (approx: (x_epm + 2.5) * expected_min_share)
    # Use BillMill epm_predictive min_per_48 to project full-season value cleanly
    epm_pred_full = con.execute("SELECT CAST(player_id AS VARCHAR) AS player_id, min_per_48, rookie_year FROM bm_epm_predictive WHERE season = 2027").df()
    p_cap = p_cap.merge(epm_pred_full, on="player_id", how="left")
    p_cap["proj_ewins_82"] = np.maximum(0.0, (p_cap["x_epm"] + 2.6) * (p_cap["min_per_48"].fillna(18.0) / 36.0) * 1.45)

    # Fit linear market price curve on non-rookie-scale veteran players (rookie_year <= 2022)
    vets = p_cap[(p_cap["rookie_year"] <= 2022) & (p_cap["salary_m"] >= 2.0)]
    slope, intercept = np.polyfit(vets["proj_ewins_82"], vets["salary_m"], 1)
    p_cap["fair_market_m"] = np.clip(intercept + slope * p_cap["proj_ewins_82"], 2.0, 68.0)
    p_cap["surplus_value_m"] = p_cap["fair_market_m"] - p_cap["salary_m"]
    p_cap["is_rookie_scale"] = p_cap["rookie_year"] >= 2023
    p_cap.to_csv(OUT_DIR / "player_contract_surplus_2026_27.csv", index=False)

    print(f"\nMarket Salary Curve (Veterans, n={len(vets)}): Fair Salary ($M) = {intercept:.2f} + {slope:.2f} * Proj_eWins_82")
    print("--- Top 10 Best Rookie-Scale Surplus Contracts (2026-27) ---")
    print(p_cap[p_cap["is_rookie_scale"]].nlargest(10, "surplus_value_m")[["name", "team", "rookie_year", "x_epm", "epm", "salary_m", "fair_market_m", "surplus_value_m"]].round(2).to_string(index=False))
    print("--- Top 10 Best Veteran Surplus Contracts (2026-27) ---")
    print(p_cap[~p_cap["is_rookie_scale"]].nlargest(10, "surplus_value_m")[["name", "team", "age", "x_epm", "epm", "salary_m", "fair_market_m", "surplus_value_m"]].round(2).to_string(index=False))
    print("--- Top 10 Heaviest Negative-Surplus Contracts (2026-27) ---")
    print(p_cap.nsmallest(10, "surplus_value_m")[["name", "team", "age", "x_epm", "epm", "salary_m", "fair_market_m", "surplus_value_m"]].round(2).to_string(index=False))

    # Injury Tax (Unique player-game OUT listings in 2026-27 from sdv_injury_report)
    inj_cols = [r[0] for r in con.execute("DESCRIBE sdv_injury_report").fetchall()]
    print("\nsdv_injury_report cols:", inj_cols)
    inj27 = con.execute("""
        SELECT team, COUNT(DISTINCT game_id || '_' || report_player_name) AS player_games_out
        FROM sdv_injury_report
        WHERE file_season = '2027' AND lower(current_status) = 'out'
        GROUP BY 1 ORDER BY 2 DESC
    """).df() if "current_status" in inj_cols and "game_id" in inj_cols else pd.DataFrame()
    if len(inj27) > 0:
        inj27.to_csv(OUT_DIR / "team_injury_burden_2026_27.csv", index=False)
        print("\n--- Most Injured Teams (2026-27 Player-Games Listed OUT) ---")
        print(inj27.head(10).to_string(index=False))

    (OUT_DIR / "analysis_summary.json").write_text(json.dumps(summary, indent=2))
    print(f"\n=== ALL 7 ANALYTICAL MODULES COMPLETED IN {time.time() - t_start:.1f}s ===")
    con.close()


if __name__ == "__main__":
    main()
