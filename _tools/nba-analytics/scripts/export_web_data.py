#!/usr/bin/env python3
"""
Compile compact, zero-dependency static JSON datasets under /assets/data/nba/
for the interactive blog post "Reading the whole NBA in 2.76 million rows".
"""

import json
import math
import re
import unicodedata
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd

ROOT = Path("/Users/teo/Developer/blogs")
BASE_DIR = ROOT / "_tools" / "nba-analytics"
DB_PATH = BASE_DIR / "data" / "lakehouse" / "nba_league.duckdb"
PROC = BASE_DIR / "data" / "processed"
WEB_DATA = ROOT / "assets" / "data" / "nba"
WEB_DATA.mkdir(parents=True, exist_ok=True)


def rnum(v, nd=2):
    if v is None or (isinstance(v, float) and (math.isnan(v) or math.isinf(v))):
        return None
    try:
        f = float(v)
        if math.isnan(f) or math.isinf(f):
            return None
        return round(f, nd)
    except Exception:
        return None


def norm_ascii(s: str) -> str:
    if pd.isna(s):
        return ""
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode("ascii").lower().strip()
    s = re.sub(r"[^a-z0-9 ]+", "", s)
    s = re.sub(r"\b(jr|sr|ii|iii|iv)\b", "", s)
    return re.sub(r"\s+", " ", s).strip()


def hex_bin(xs: np.ndarray, ys: np.ndarray, radius: float = 16.0):
    """Pointy-top axial hex binning in NBA court coordinates (tenths of a foot)."""
    sqrt3 = math.sqrt(3.0)
    q = (sqrt3 / 3.0 * xs - 1.0 / 3.0 * ys) / radius
    r = (2.0 / 3.0 * ys) / radius
    s = -q - r
    rq, rr, rs = np.round(q), np.round(r), np.round(s)
    dq, dr, ds = np.abs(rq - q), np.abs(rr - r), np.abs(rs - s)
    m1 = (dq > dr) & (dq > ds)
    m2 = (~m1) & (dr > ds)
    rq = np.where(m1, -rr - rs, rq)
    rr = np.where(m2, -rq - rs, rr)
    cx = radius * sqrt3 * (rq + rr / 2.0)
    cy = radius * 1.5 * rr
    return rq.astype(int), rr.astype(int), np.round(cx, 1), np.round(cy, 1)


def main() -> None:
    con = duckdb.connect(str(DB_PATH), read_only=True)

    # =========================================================================
    # 1. league.json
    # =========================================================================
    hist = pd.read_csv(PROC / "league_history_12yr.csv").iloc[::-1].reset_index(drop=True)
    history = []
    for _, r in hist.iterrows():
        fga = float(r["Per Game_FGA"])
        fg3a = float(r["Per Game_3PA"])
        history.append({
            "season": str(r["Season"]),
            "pts": rnum(r["Per Game_PTS"], 1),
            "fga": rnum(fga, 1),
            "fg3a": rnum(fg3a, 1),
            "three_par": rnum(fg3a / fga * 100.0, 1),
            "orb": rnum(r["Per Game_ORB"], 1),
            "ortg": rnum(r["Advanced_ORtg"], 1),
            "pace": rnum(r.get("Advanced_Pace", r.get("Per Game_Pace", None)), 1),
            "efg": rnum(float(r["Shooting_eFG%"]) * 100.0, 1) if "Shooting_eFG%" in r and pd.notna(r["Shooting_eFG%"]) else None,
        })

    cap27 = pd.read_csv(PROC / "team_cap_apron_2026_27.csv").set_index("nba_abbrev")
    inj27 = pd.read_csv(PROC / "team_injury_burden_2026_27.csv")
    ats26 = pd.read_csv(PROC / "team_ats_2025_26.csv")

    # Map full team name -> abbr
    tmap_df = con.execute("SELECT DISTINCT nba_abbrev, full_name FROM bm_team_seasons WHERE season = 2027 AND is_nba = TRUE").df()
    name_to_abbr = {}
    for _, tr in tmap_df.iterrows():
        name_to_abbr[tr["full_name"].lower()] = tr["nba_abbrev"]
    name_to_abbr["la clippers"] = "LAC"
    name_to_abbr["los angeles clippers"] = "LAC"

    inj_map = {}
    for _, ir in inj27.iterrows():
        ab = name_to_abbr.get(str(ir["team"]).lower())
        if ab:
            inj_map[ab] = int(ir["player_games_out"])

    ats_map = {}
    for _, ar in ats26.iterrows():
        ab = name_to_abbr.get(str(ar["team"]).lower())
        if ab:
            ats_map[ab] = round(float(ar["ats_pct"]) * 100.0, 1)

    # Best 5-man lineup per team (2027 min 40m, 2026 min 120m)
    top_lin = {}
    for yr, mm in [("2026", 120), ("2027", 40)]:
        ldf = con.execute(f"""
            WITH r AS (
                SELECT team_abbreviation, group_name, adv_min, adv_net_rating, adv_off_rating, adv_def_rating,
                       ROW_NUMBER() OVER (PARTITION BY team_abbreviation ORDER BY adv_min DESC) AS rn
                FROM sdv_lineups_master
                WHERE file_season = '{yr}' AND group_quantity = 5 AND adv_min >= {mm}
            )
            SELECT * FROM r WHERE rn = 1
        """).df()
        top_lin[yr] = ldf.set_index("team_abbreviation").to_dict("index")

    def build_teams(yr_int: int):
        df = pd.read_csv(PROC / f"team_master_{yr_int}.csv")
        out = []
        for _, r in df.iterrows():
            ab = r["nba_abbrev"]
            tl = top_lin[str(yr_int)].get(ab, {})
            out.append({
                "abbr": ab,
                "name": r["full_name"],
                "conf": r["conference"],
                "w": int(r["wins"]) if pd.notna(r["wins"]) else 0,
                "l": int(r["losses"]) if pd.notna(r["losses"]) else 0,
                "off": rnum(r["ctg_off_rtg"], 1),
                "def": rnum(r["ctg_def_rtg"], 1),
                "net": rnum(r["ctg_net_rtg"], 1),
                "exp_w82": rnum(r["exp_wins_82"], 1),
                "exp_w": rnum(r["exp_wins"], 1),
                "win_diff": rnum(r["win_diff"], 1),
                "team_epm": rnum(r.get("team_epm"), 2),
                "openrapm": rnum(r.get("openrapm_team"), 2),
                "off_smoe": rnum(r["off_smoe_pbp"], 2),
                "def_luck": rnum(r["def_luck_pbp"], 2),
                "opp_sq": rnum(r["opp_sq"] * 100.0, 2) if pd.notna(r["opp_sq"]) else None,
                "opp_efg": rnum(r["opp_efg"] * 100.0, 2) if pd.notna(r["opp_efg"]) else None,
                "rim_3": rnum(r["rim_plus_3_rate"], 1),
                "mid": rnum(r["midrange_rate"], 1),
                "orb_pct": rnum(r["OffFGReboundPct"] * 100.0, 1) if pd.notna(r["OffFGReboundPct"]) else None,
                "live_tov": rnum(r["LiveBallTurnoverPct"] * 100.0, 1) if pd.notna(r["LiveBallTurnoverPct"]) else None,
                "payroll": rnum(cap27.loc[ab, "payroll_2027_m"], 2) if ab in cap27.index else None,
                "inj_out": inj_map.get(ab) if yr_int == 2027 else None,
                "ats_26": ats_map.get(ab),
                "lineup": tl.get("group_name"),
                "lineup_net": rnum(tl.get("adv_net_rating"), 1),
                "lineup_min": rnum(tl.get("adv_min"), 0),
            })
        return out

    syn_lg = pd.read_csv(PROC / "synergy_playtype_landscape_2025_26.csv")
    syn_ld = pd.read_csv(PROC / "synergy_leaders_2025_26.csv")
    synergy = []
    for _, r in syn_lg[syn_lg["play_type"] != "Misc"].iterrows():
        pt = r["play_type"]
        lds = syn_ld[syn_ld["play_type"] == pt]
        synergy.append({
            "type": pt,
            "poss": int(r["total_poss"]),
            "ppp": rnum(r["lg_ppp"], 3),
            "fg": rnum(r["lg_fg_pct"] * 100.0, 1),
            "tov": rnum(r["avg_tov_pct"] * 100.0, 1),
            "leaders": [
                {"name": lr["player_name"], "team": lr["team_abbreviation"], "poss": int(lr["poss"]), "ppp": rnum(lr["ppp"], 3), "pct": rnum(lr["percentile"] * 100.0, 1)}
                for _, lr in lds.iterrows()
            ],
        })

    league_obj = {
        "snapshot": "2026-12-02",
        "totals": {"tables": 71, "rows": 2763152, "shots": 288059, "possessions": 326174},
        "history": history,
        "teams_2027": build_teams(2027),
        "teams_2026": build_teams(2026),
        "synergy": synergy,
        "betting_2026": {
            "n_games": 1315, "auc": 0.7582, "brier": 0.1970, "home_win": 55.6, "home_ats": 51.9,
            "top_ats": [{"team": "CHA", "pct": 59.5}, {"team": "PHX", "pct": 57.5}, {"team": "MIA", "pct": 57.3}, {"team": "BOS", "pct": 57.3}, {"team": "SAS", "pct": 57.3}],
            "bot_ats": [{"team": "CLE", "pct": 39.0}, {"team": "WAS", "pct": 40.2}, {"team": "GSW", "pct": 42.9}, {"team": "HOU", "pct": 43.2}, {"team": "SAC", "pct": 43.9}],
        },
    }
    (WEB_DATA / "league.json").write_text(json.dumps(league_obj, separators=(",", ":")))
    print(f"Wrote league.json: {(WEB_DATA / 'league.json').stat().st_size / 1024:.1f} KB")

    # =========================================================================
    # 2. shots.json (Hardwood Hex Surface from 288K shots + 14 Star Hex Maps + SMOE)
    # =========================================================================
    print("Building 288,059-shot hardwood hex surface & star shot maps...")
    shots_df = con.execute("""
        SELECT file_season, CAST(person_id AS VARCHAR) AS player_id, player_name,
               sub_type, shot_result, shot_value, shot_distance, x_legacy, y_legacy
        FROM sdv_shots
        WHERE shot_result IN ('Made', 'Missed') AND shot_value IN (2, 3)
          AND x_legacy BETWEEN -250 AND 250 AND y_legacy BETWEEN -52 AND 360
    """).df()
    shots_df["made"] = (shots_df["shot_result"] == "Made").astype(int)
    shots_df["pts"] = shots_df["made"] * shots_df["shot_value"]
    shots_df["x"] = pd.to_numeric(shots_df["x_legacy"], errors="coerce")
    shots_df["y"] = pd.to_numeric(shots_df["y_legacy"], errors="coerce")
    shots_df = shots_df.dropna(subset=["x", "y"])

    # Fast axial hex bin (radius = 15 tenths-of-ft = 1.5 ft)
    hq, hr, cx, cy = hex_bin(shots_df["x"].values, shots_df["y"].values, radius=15.0)
    shots_df["hq"] = hq
    shots_df["hr"] = hr
    shots_df["cx"] = cx
    shots_df["cy"] = cy

    lg_hex = shots_df.groupby(["hq", "hr", "cx", "cy"]).agg(
        n=("made", "size"),
        fg=("made", "mean"),
        xpts=("pts", "mean"),
        is3=("shot_value", lambda s: float((s == 3).mean())),
    ).reset_index()
    lg_hex = lg_hex[lg_hex["n"] >= 20].copy()
    lg_hex_lookup = lg_hex.set_index(["hq", "hr"])["fg"].to_dict()

    league_hex_list = [
        [rnum(r["cx"], 1), rnum(r["cy"], 1), int(r["n"]), rnum(r["fg"] * 100.0, 1), rnum(r["xpts"], 3), rnum(r["is3"], 2)]
        for _, r in lg_hex.iterrows()
    ]

    # Star maps (2025-27 combined for rich density; match canonical player_id via bm_players)
    pid_name = con.execute("SELECT CAST(player_id AS VARCHAR) AS player_id, name FROM bm_players").df()
    pid_name["u"] = pid_name["name"].map(norm_ascii)
    star_names = [
        "Victor Wembanyama", "LeBron James", "Luka Doncic", "Stephen Curry", "Shai Gilgeous-Alexander",
        "Nikola Jokic", "Kevin Durant", "Giannis Antetokounmpo", "Jayson Tatum",
        "Jamal Murray", "Cam Spencer", "Cooper Flagg", "Cade Cunningham",
        "Brandon Miller", "Joel Embiid"
    ]
    star_ids = {}
    for sn in star_names:
        m = pid_name[pid_name["u"] == norm_ascii(sn)]
        if len(m) > 0:
            star_ids[m.iloc[0]["name"]] = m.iloc[0]["player_id"]

    star_hexes = {}
    for full_n, pid in star_ids.items():
        sub = shots_df[shots_df["player_id"] == pid]
        sh = sub.groupby(["hq", "hr", "cx", "cy"]).agg(
            n=("made", "size"),
            fg=("made", "mean"),
            xpts=("pts", "mean"),
        ).reset_index()
        sh = sh[sh["n"] >= 3].copy()
        cells = []
        for _, r in sh.iterrows():
            lg_fg = lg_hex_lookup.get((int(r["hq"]), int(r["hr"])), 0.45)
            delta = (r["fg"] - lg_fg) * 100.0
            cells.append([rnum(r["cx"], 1), rnum(r["cy"], 1), int(r["n"]), rnum(r["fg"] * 100.0, 1), rnum(lg_fg * 100.0, 1), rnum(delta, 1)])
        star_hexes[full_n] = {
            "fga": int(len(sub)),
            "fg": rnum(sub["made"].mean() * 100.0, 1),
            "efg": rnum(sub["pts"].sum() / (2.0 * len(sub)) * 100.0, 1),
            "cells": cells,
        }

    # Player SMOE tables (2027 & 2026)
    def pack_smoe(fn: str, min_fga: int):
        df = pd.read_csv(PROC / fn)
        df = df[df["fga"] >= min_fga].sort_values("paoe", ascending=False)
        return [
            {
                "name": r["player_name"], "team": r["team"], "fga": int(r["fga"]),
                "xefg": rnum(r["xefg_pct"] * 100.0, 1), "efg": rnum(r["efg_pct"] * 100.0, 1),
                "smoe": rnum(r["smoe_efg_pct"], 2), "paoe": rnum(r["paoe"], 1),
                "xfg": rnum(r["xfg_pct"] * 100.0, 1), "fg": rnum(r["fg_pct"] * 100.0, 1),
            }
            for _, r in df.iterrows()
        ]

    aws_sd = con.execute("SELECT * FROM aws_aws_shot_difficulty_2026_27").df()
    p27 = pd.read_csv(PROC / "player_smoe_2027.csv")
    p27["u"] = p27["player_name"].map(norm_ascii)
    aws_sd["u"] = aws_sd["player"].map(norm_ascii)
    m_aws = aws_sd.merge(p27, on="u", how="inner")
    aws_val = [
        {
            "name": r["player_name"], "team": r["team_x"],
            "aws_xfg": rnum(r["xfg_pct_x"], 1), "our_xfg": rnum(r["xfg_pct_y"] * 100.0, 1),
            "aws_fgp": rnum(r["fg_plus"], 1), "our_fgp": rnum(r["fg_plus_pct"], 1),
            "def_ps": rnum(r["def_ps"], 3), "def_dist": rnum(r["def_dist"], 1),
        }
        for _, r in m_aws.iterrows()
    ]

    shots_obj = {
        "model": {"n": 288059, "auc": 0.6621, "brier": 0.2238, "logloss": 0.6364, "aws_r_xfg": 0.948, "aws_r_fgp": 0.806, "hex_r": 15.0},
        "league_hex": league_hex_list,
        "star_hexes": star_hexes,
        "players_2027": pack_smoe("player_smoe_2027.csv", 120),
        "players_2026": pack_smoe("player_smoe_2026.csv", 400),
        "aws_validation": aws_val,
    }
    (WEB_DATA / "shots.json").write_text(json.dumps(shots_obj, separators=(",", ":")))
    print(f"Wrote shots.json: {(WEB_DATA / 'shots.json').stat().st_size / 1024:.1f} KB")

    # =========================================================================
    # 3. impact.json (276 Qualified Players, 8x8 Corr, Daily Movers, Playoff Shift)
    # =========================================================================
    q27 = pd.read_csv(PROC / "player_master_2027_consensus.csv")
    corr_cols = ["epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100", "on_net_rtg", "smoe_efg_pct"]
    cmat = q27[corr_cols].corr(method="spearman").values
    corr_labels = ["Actual EPM", "Expected EPM", "OpenRAPM", "Custom RAPM", "BRef BPM", "ESPN NetPts", "On-Court Net", "Shot-Making"]

    imp_players = []
    for idx, r in q27.iterrows():
        imp_players.append({
            "rk": int(idx) + 1,
            "name": r["name"], "team": r["team"], "age": int(r["age"]) if pd.notna(r["age"]) else None,
            "pos": r["position"] if pd.notna(r["position"]) else "",
            "min": int(round(r["min"])),
            "epm": rnum(r["epm"], 2), "o_epm": rnum(r["o_epm"], 2), "d_epm": rnum(r["d_epm"], 2), "ew": rnum(r["ewins"], 1),
            "x_epm": rnum(r["x_epm"], 2), "x_o": rnum(r["x_o_epm"], 2), "x_d": rnum(r["x_d_epm"], 2),
            "orapm": rnum(r["openrapm"], 2), "orapm_o": rnum(r["openrapm_o"], 2), "orapm_d": rnum(r["openrapm_d"], 2),
            "rapm": rnum(r["custom_rapm"], 2), "rapm_o": rnum(r["custom_orapm"], 2), "rapm_d": rnum(r["custom_drapm"], 2),
            "bpm": rnum(r["BPM"], 1), "netpts": rnum(r["net_pts_per_100"], 2),
            "on_net": rnum(r["on_net_rtg"], 1), "smoe": rnum(r["smoe_efg_pct"], 1),
            "darko": rnum(r["darko_dpm"], 1), "lebron": rnum(r["lebron"], 2),
            "grav": rnum(r["aws_gravity"], 1), "lvg": rnum(r["aws_tot_lvg"], 2), "def_lvg": rnum(r["aws_def_lvg"], 2),
            "z": rnum(r["consensus_z"], 2),
            "gap": rnum(r["z_custom_rapm"] - r["z_BPM"], 2) if pd.notna(r["z_custom_rapm"]) and pd.notna(r["z_BPM"]) else None,
            "zs": [rnum(r[f"z_{m}"], 2) for m in ["epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100"]],
        })

    # Daily Expected EPM Trajectories for key 2026-27 risers, superstars, and fallers
    movers_df = pd.read_csv(PROC / "daily_xepm_movers_2026_27.csv")
    track_names = [
        "Victor Wembanyama", "LeBron James", "Cooper Flagg", "Stephen Curry", "Cam Spencer",
        "Joan Beringer", "Cameron Boozer", "Luka Dončić", "Shai Gilgeous-Alexander",
        "Nikola Jokić", "Giannis Antetokounmpo", "Jarrett Allen", "Draymond Green", "DeMar DeRozan"
    ]
    tr_ids = movers_df[movers_df["name"].isin(track_names)][["player_id", "name", "team", "xepm_delta"]].drop_duplicates("player_id")
    pids_sql = ",".join(f"'{p}'" for p in tr_ids["player_id"].astype(str).tolist())
    daily_raw = con.execute(f"""
        SELECT CAST(player_id AS VARCHAR) AS player_id, CAST(as_of_date AS VARCHAR) AS dt, epm, o_epm, d_epm
        FROM bm_epm_predictive_daily
        WHERE season = 2027 AND CAST(player_id AS VARCHAR) IN ({pids_sql})
        ORDER BY dt
    """).df()
    all_dates = sorted(daily_raw["dt"].unique().tolist())
    daily_series = []
    for _, tr in tr_ids.sort_values("xepm_delta", ascending=False).iterrows():
        pid = str(tr["player_id"])
        s = daily_raw[daily_raw["player_id"] == pid].set_index("dt")["epm"]
        vals = [rnum(s.get(d, None), 2) for d in all_dates]
        daily_series.append({"name": tr["name"], "team": tr["team"], "delta": rnum(tr["xepm_delta"], 2), "vals": vals})

    # 2025-26 Playoff Shift
    po_df = pd.read_csv(PROC / "playoff_translation_2025_26.csv")
    po_pick = pd.concat([po_df.head(10), po_df.tail(10)]).drop_duplicates("player_id")
    playoff_shift = [
        {"name": r["name"], "reg": rnum(r["reg_epm"], 2), "po": rnum(r["po_epm"], 2), "delta": rnum(r["po_delta"], 2), "po_min": int(round(r["po_min"]))}
        for _, r in po_pick.iterrows()
    ]

    impact_obj = {
        "players": imp_players,
        "corr_labels": corr_labels,
        "corr": [[rnum(v, 2) for v in row] for row in cmat],
        "daily_dates": [d[:10] for d in all_dates],
        "daily_series": daily_series,
        "playoff_shift": playoff_shift,
    }
    (WEB_DATA / "impact.json").write_text(json.dumps(impact_obj, separators=(",", ":")))
    print(f"Wrote impact.json: {(WEB_DATA / 'impact.json').stat().st_size / 1024:.1f} KB")

    # =========================================================================
    # 4. archetypes_defense.json
    # =========================================================================
    arch = pd.read_csv(PROC / "player_archetypes_2025_26.csv")
    cmeta = {
        5: ("Unicorn Hub Bigs", "Hub Bigs", "#ad2111"),
        1: ("Primary On-Ball Engines", "On-Ball Engines", "#0155bf"),
        3: ("Vertical Rim Anchors", "Rim Anchors", "#0e9972"),
        4: ("Stretch Modern Bigs", "Stretch Bigs", "#0891b2"),
        2: ("Secondary Scoring Wings", "Scoring Wings", "#b57614"),
        0: ("Perimeter Gravity Shooters", "Gravity Shooters", "#6d52b3"),
        6: ("Low-Usage 3&D Disruptors", "3&D Disruptors", "#676767"),
    }
    # 6 normalized percentile radar axes (0-100): Height, Time of Poss, Drives, 3PA Diet, Screen Assists, Rim+Blk
    arch["three_diet"] = arch["Corner3Frequency"].fillna(0) + arch["Arc3Frequency"].fillna(0)
    arch["rim_blk"] = arch["AtRimFrequency"].fillna(0) * 0.5 + arch["blk_pct"].fillna(0) * 12.0
    r_cols = ["height_inches", "top_36", "drives_36", "three_diet", "scr_ast_36", "rim_blk"]
    for c in r_cols:
        arch[c + "_pct"] = arch[c].rank(pct=True) * 100.0

    clusters = []
    for cid in [5, 1, 3, 4, 2, 0, 6]:
        sub = arch[arch["cluster_id"] == cid]
        nm, sh, col = cmeta[cid]
        clusters.append({
            "id": cid, "name": nm, "short": sh, "color": col, "n": int(len(sub)),
            "epm": rnum(sub["epm"].mean(), 2),
            "radar": [rnum(sub[c + "_pct"].mean(), 1) for c in r_cols],
            "top": sub.nlargest(5, "epm")["name"].tolist(),
        })

    arch_players = [
        {
            "name": r["name"], "team": r["team"], "cid": int(r["cluster_id"]),
            "pc1": rnum(r["pc1"], 2), "pc2": rnum(r["pc2"], 2),
            "epm": rnum(r["epm"], 2), "o": rnum(r["o_epm"], 2), "d": rnum(r["d_epm"], 2),
            "ht": rnum(r["height_inches"], 1), "usg": rnum(r["usg_pct"] * 100.0, 1) if pd.notna(r["usg_pct"]) else None,
            "radar": [rnum(r[c + "_pct"], 1) for c in r_cols],
        }
        for _, r in arch.iterrows()
    ]

    def26 = pd.read_csv(PROC / "defensive_deep_dive_2025_26.csv").dropna(subset=["versatility_entropy", "d_epm"])
    defenders = [
        {
            "name": r["name"], "team": r["team"], "min": int(round(r["min"])),
            "d_epm": rnum(r["d_epm"], 2), "drapm": rnum(r["custom_drapm"], 2),
            "ent": rnum(r["versatility_entropy"], 3),
            "g": rnum(r["pct_G"] * 100.0, 0), "f": rnum(r["pct_F"] * 100.0, 0), "c": rnum(r["pct_C"] * 100.0, 0),
            "defl": rnum(r["defl_36"], 2), "blk": rnum(r["blk_36"], 2),
            "rim_fga": rnum(r["rim_dfga_36"], 1), "rim_fg": rnum(r["def_rim_fg_pct"] * 100.0, 1) if pd.notna(r["def_rim_fg_pct"]) else None,
        }
        for _, r in def26.iterrows()
    ]

    t27 = pd.read_csv(PROC / "team_master_2027.csv")
    def_luck = [
        {
            "abbr": r["nba_abbrev"], "name": r["full_name"],
            "opp_sq": rnum(r["opp_sq"] * 100.0, 2), "opp_efg": rnum(r["opp_efg"] * 100.0, 2),
            "luck": rnum(r["def_luck_pbp"], 2), "drtg": rnum(r["ctg_def_rtg"], 1), "net": rnum(r["ctg_net_rtg"], 1),
        }
        for _, r in t27.iterrows()
    ]

    ad_obj = {
        "radar_axes": ["Height", "Time of Poss", "Drives", "3PA Diet", "Screen Ast", "Rim / Blk"],
        "clusters": clusters,
        "players": arch_players,
        "defenders": defenders,
        "team_def_luck": def_luck,
    }
    (WEB_DATA / "archetypes_defense.json").write_text(json.dumps(ad_obj, separators=(",", ":")))
    print(f"Wrote archetypes_defense.json: {(WEB_DATA / 'archetypes_defense.json').stat().st_size / 1024:.1f} KB")

    # =========================================================================
    # 5. cap.json (30 Teams + 400+ Player Contracts & Surplus)
    # =========================================================================
    cap_t = pd.read_csv(PROC / "team_cap_apron_2026_27.csv")
    pcap = pd.read_csv(PROC / "player_contract_surplus_2026_27.csv").sort_values("surplus_value_m", ascending=False)

    cap_teams = []
    for _, r in cap_t.iterrows():
        ab = r["nba_abbrev"]
        roster = pcap[pcap["team"] == ab].sort_values("salary_m", ascending=False).head(8)
        rookie_surp = pcap[(pcap["team"] == ab) & (pcap["is_rookie_scale"]) & (pcap["surplus_value_m"] > 0)]["surplus_value_m"].sum()
        cap_teams.append({
            "abbr": ab, "name": r["Team"], "pay27": rnum(r["payroll_2027_m"], 2), "pay28": rnum(r["payroll_2028_m"], 2),
            "tier": r["apron_tier"], "w": int(r["wins"]), "l": int(r["losses"]),
            "exp_w": rnum(r["exp_wins_82"], 1), "epm": rnum(r["team_epm"], 2),
            "usd_win": rnum(r["dollars_per_exp_win_m"], 2),
            "inj_out": inj_map.get(ab, 0),
            "rookie_surplus": rnum(rookie_surp, 1),
            "roster": [
                {"name": pr["name"], "sal": rnum(pr["salary_m"], 2), "surp": rnum(pr["surplus_value_m"], 1), "x_epm": rnum(pr["x_epm"], 1), "rookie": bool(pr["is_rookie_scale"])}
                for _, pr in roster.iterrows()
            ],
        })

    cap_players = [
        {
            "name": r["name"], "team": r["team"], "age": int(r["age"]) if pd.notna(r["age"]) else None,
            "ry": int(r["rookie_year"]) if pd.notna(r["rookie_year"]) else None,
            "rookie": bool(r["is_rookie_scale"]),
            "sal": rnum(r["salary_m"], 2), "fair": rnum(r["fair_market_m"], 2),
            "surp": rnum(r["surplus_value_m"], 2), "ew": rnum(r["proj_ewins_82"], 2),
            "x_epm": rnum(r["x_epm"], 2), "epm": rnum(r["epm"], 2),
        }
        for _, r in pcap.iterrows()
    ]

    cap_obj = {
        "thresholds": {"cap": 164.961, "tax": 200.428, "apron1": 209.015, "apron2": 221.686},
        "curve": {"intercept": 6.68, "slope": 3.77},
        "teams": cap_teams,
        "players": cap_players,
    }
    (WEB_DATA / "cap.json").write_text(json.dumps(cap_obj, separators=(",", ":")))
    print(f"Wrote cap.json: {(WEB_DATA / 'cap.json').stat().st_size / 1024:.1f} KB")

    # Compact ingestion audit manifest for methods disclosure
    audit = pd.read_csv(PROC / "ingestion_audit.csv")
    summary_manifest = {
        "generated_at": "2026-12-02",
        "duckdb_tables": 71,
        "duckdb_rows": 2763152,
        "groups": audit.groupby(["source_group", "status"]).size().reset_index(name="count").to_dict("records"),
    }
    (WEB_DATA / "sources.json").write_text(json.dumps(summary_manifest, indent=2))
    total_kb = sum(p.stat().st_size for p in WEB_DATA.glob("*.json")) / 1024
    print(f"ALL WEB DATASETS EXPORTED ({total_kb:.1f} KB total across {len(list(WEB_DATA.glob('*.json')))} files)")
    con.close()


if __name__ == "__main__":
    main()
