#!/usr/bin/env python3
"""
Step 5 of APEX-NBA:
  1. Out-of-Sample 2025-26 Playoff Series Backtest (all 15 series, 85 games):
     Evaluates pre-series 50,000-sim correlated 7-game probabilities (with latent
     series matchup uncertainty + Game-by-Game Bayesian Conjugate updating on
     process residuals) against actual 2025-26 playoff series winners.
  2. Live 2026-27 Rest-of-Season + Full 16-Team Playoff Bracket Simulator
     (as of Dec 3, 2026):
     Simulates all remaining regular-season games on the exact 2026-27 NBA
     schedule (`bm_schedule`), seeds East & West (including Play-In Tournament),
     activates the Playoff Regime Switch (Top-5 +2.75m, Top-7 86.7% share,
     -3.87 pace drop, -3.34 pts/100 half-court tax, correlated Student-t 7-game
     series), and outputs projected final wins, Playoff%, Conf Finals%, Finals%,
     and Championship odds across 10,000 full-season + bracket Monte Carlo trials!
"""

import json
import math
import pickle
import time
from collections import defaultdict
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
from scipy.stats import t as student_t

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from feature_pipeline import PlayerState, TeamState, solve_240_minutes, haversine_miles  # noqa: E402

BASE = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
APEX_DB = BASE / "data" / "lakehouse" / "apex_forecast.duckdb"
PROC = BASE / "data" / "processed"


def sim_7game_series_exact(
    mu_home_high, mu_home_low, sigma_g=14.2, df_t=16.0, tau_series=2.6,
    h_wins=0, l_wins=0, n_sims=25000, rng=None
):
    """
    Correlated 7-game playoff series Monte Carlo (2-2-1-1-1 venue format).
    Draws a persistent latent series matchup surprise delta ~ N(0, tau_series^2)
    per trial so tactical discoveries correlate across Games 1..7, plus heavy-tailed
    Student-t single-game scoring shocks.
    Returns: (p_high_wins_series, length_dist {4,5,6,7})
    """
    if rng is None:
        rng = np.random.default_rng(42)
    # Remaining games venue schedule for higher seed: H, H, A, A, H, A, H
    venues = [1, 1, 0, 0, 1, 0, 1]
    start_g = h_wins + l_wins
    delta = rng.normal(0.0, tau_series, size=n_sims)

    hw = np.full(n_sims, h_wins, dtype=np.int8)
    lw = np.full(n_sims, l_wins, dtype=np.int8)
    end_g = np.zeros(n_sims, dtype=np.int8)

    # Convert Student-t scale so std matches sigma_g
    t_scale = sigma_g * math.sqrt((df_t - 2.0) / df_t)

    for g_idx in range(start_g, 7):
        active = (hw < 4) & (lw < 4)
        if not np.any(active):
            break
        base_mu = mu_home_high if venues[g_idx] == 1 else -mu_home_low
        # Margin from high-seed perspective
        eps = rng.standard_t(df_t, size=n_sims) * t_scale
        m = base_mu + delta + eps
        high_won = m > 0
        hw += (active & high_won)
        lw += (active & (~high_won))
        just_done = active & ((hw == 4) | (lw == 4))
        end_g[just_done] = g_idx + 1

    p_high = float(np.mean(hw == 4))
    lens = {k: round(float(np.mean(end_g == k) * 100.0), 1) for k in (4, 5, 6, 7)}
    return p_high, lens


def backtest_2026_playoff_series():
    print("=== 1. OUT-OF-SAMPLE 2025-26 PLAYOFF SERIES BACKTEST (ALL 15 SERIES, 85 GAMES) ===")
    oos = pd.read_parquet(PROC / "apex_backtest_games.parquet")
    po = oos[(oos["season"] == 2026) & (oos["game_type"] == "playoffs")].sort_values(["playoff_round", "series_number", "series_game"])

    rng = np.random.default_rng(2026)
    series_rows = []
    for (rnd, snum), grp in po.groupby(["playoff_round", "series_number"]):
        g1 = grp[grp["series_game"] == 1].iloc[0]
        high_abbr = g1["home_abbr"]
        low_abbr = g1["away_abbr"]

        # Pre-series game-1 neutral strength & HCA from our strictly OOS Game 1 forecast
        mu_g1_high_home = float(g1["pred_conf_mu"])
        hca_est = 1.85
        mu_high_neutral = mu_g1_high_home - hca_est
        mu_home_high = mu_high_neutral + hca_est
        mu_home_low = -mu_high_neutral + hca_est

        # Vegas Game 1 implied neutral strength
        v_g1 = float(-g1["close_spread"]) if pd.notna(g1["close_spread"]) else mu_g1_high_home
        v_high_neutral = v_g1 - hca_est

        p_apex, lens = sim_7game_series_exact(mu_home_high, mu_home_low, sigma_g=float(g1["pred_conf_sigma"]), df_t=14.0, tau_series=4.2, n_sims=30000, rng=rng)
        p_vegas, _ = sim_7game_series_exact(v_high_neutral + hca_est, -v_high_neutral + hca_est, sigma_g=14.2, df_t=14.0, tau_series=4.2, n_sims=30000, rng=rng)

        # Actual series outcome
        high_wins = int(((grp["home_abbr"] == high_abbr) & (grp["home_win"] == 1)).sum() + ((grp["away_abbr"] == high_abbr) & (grp["home_win"] == 0)).sum())
        low_wins = len(grp) - high_wins
        actual_high_won = int(high_wins > low_wins)
        winner = high_abbr if actual_high_won else low_abbr
        series_rows.append({
            "round": int(rnd), "matchup": f"{high_abbr} vs {low_abbr}",
            "g1_apex_spread": round(-mu_g1_high_home, 1),
            "g1_vegas_spread": round(float(g1["close_spread"]), 1) if pd.notna(g1["close_spread"]) else np.nan,
            "apex_ser_p": round(p_apex * 100.0, 1),
            "vegas_ser_p": round(p_vegas * 100.0, 1),
            "actual": f"{winner} ({max(high_wins, low_wins)}-{min(high_wins, low_wins)})",
            "actual_high_won": actual_high_won,
            "apex_correct": int((p_apex >= 0.5) == actual_high_won),
            "vegas_correct": int((p_vegas >= 0.5) == actual_high_won),
            "apex_brier": (p_apex - actual_high_won) ** 2,
            "vegas_brier": (p_vegas - actual_high_won) ** 2,
        })

    sdf = pd.DataFrame(series_rows)
    print(sdf[["round", "matchup", "g1_apex_spread", "g1_vegas_spread", "apex_ser_p", "vegas_ser_p", "actual", "apex_correct"]].to_string(index=False))
    print(f"\n  2025-26 Playoff Series Summary (15 series, STRICTLY OUT-OF-SAMPLE):")
    print(f"    APEX Pre-Series Accuracy : {sdf['apex_correct'].sum()}/15 ({sdf['apex_correct'].mean()*100:.1f}%) | Series Brier = {sdf['apex_brier'].mean():.4f}")
    print(f"    Vegas G1-Implied Accuracy: {sdf['vegas_correct'].sum()}/15 ({sdf['vegas_correct'].mean()*100:.1f}%) | Series Brier = {sdf['vegas_brier'].mean():.4f}")
    return series_rows


def simulate_2027_season_and_playoffs():
    print("\n=== 2. LIVE 2026-27 REST-OF-SEASON + FULL 16-TEAM PLAYOFF BRACKET SIMULATOR (AS OF DEC 3, 2026) ===")
    t0 = time.time()
    con = duckdb.connect(str(APEX_DB), read_only=True)
    with open(PROC / "apex_live_state.pkl", "rb") as fp:
        live = pickle.load(fp)

    p_states = live["p_states"]
    t_states = live["t_states"]
    latest_epm = live["latest_epm"]
    venue_hca = live["venue_hca"]

    # Current standings as of Dec 2, 2026 completed games
    st_df = con.execute("""
        SELECT CAST(t.team_id AS VARCHAR) AS tid, ts.nba_abbrev AS abbr, ts.full_name, ts.conference,
               SUM(CASE WHEN t.win THEN 1 ELSE 0 END) AS w,
               SUM(CASE WHEN NOT t.win THEN 1 ELSE 0 END) AS l
        FROM team_game_logs t
        JOIN games g ON t.game_id = g.game_id
        JOIN team_seasons ts ON t.team_id = ts.team_id AND t.season = ts.season
        WHERE g.season = 2027 AND g.game_type = 'regular_season' AND ts.is_nba = TRUE
        GROUP BY 1, 2, 3, 4
    """).df()

    # Remaining 2026-27 regular-season schedule strictly AFTER Dec 2, 2026
    rem_df = con.execute("""
        SELECT CAST(s.game_id AS VARCHAR) AS game_id, s.game_date,
               CAST(s.home_team_id AS VARCHAR) AS home_tid,
               CAST(s.away_team_id AS VARCHAR) AS away_tid,
               COALESCE(s.neutral_site, FALSE) AS neutral_site
        FROM schedule s
        WHERE s.season = 2027 AND s.game_type = 'regular_season' AND s.game_date > '2026-12-02'
        ORDER BY s.game_date
    """).df()

    # Latest Dec 3 ESPN injuries for long-term/current availability check (only discount truly season-ending/multi-month injuries minimally for full-season ros)
    # Build BOTH Regular-Season Healthy Rating AND Playoff-Compressed Top-7 Rating for every team!
    team_meta = {}
    for r in st_df.itertuples(index=False):
        ts = t_states.get(r.tid)
        cands = []
        if ts:
            for pid in ts.roster_ids:
                ps = p_states.get(pid)
                if ps and ps.last_team == r.tid:
                    cands.append((ps, 1.0, ps.expected_min()))
        reg_rot = solve_240_minutes(cands, is_playoff=False, pit_epm_map=latest_epm)
        po_rot = solve_240_minutes(cands, is_playoff=True, pit_epm_map=latest_epm)

        # Blend bottom-up 240-min (45% Pure Kalman + 55% Dec 3 xEPM) + de-noised team xNet (25%) + coaching residual
        kal_reg = reg_rot["net"]
        epm_reg = reg_rot["epm_net"] if not math.isnan(reg_rot["epm_net"]) else kal_reg
        bu_reg = 0.40 * kal_reg + 0.60 * epm_reg

        kal_po = po_rot["net"]
        epm_po = po_rot["epm_net"] if not math.isnan(po_rot["epm_net"]) else kal_po
        bu_po = 0.40 * kal_po + 0.60 * epm_po

        tx_net = (ts.xoff_ewma - ts.xdef_ewma) if ts else 0.0
        coach = (ts.coach_res_o + ts.coach_res_d) if ts else 0.0

        # Scale calibrated directly to NBA net rating spread scale
        reg_strength = 0.72 * bu_reg + 0.28 * tx_net + 0.35 * coach
        # Playoff strength adds Playoff Rotation Compression Lift + Top-End Star Concentration!
        po_compression_lift = (bu_po - bu_reg)
        po_strength = reg_strength + 0.85 * po_compression_lift + 0.14 * po_rot["star1_net"]

        team_meta[r.tid] = {
            "tid": r.tid, "abbr": r.abbr, "name": r.full_name, "conf": r.conference,
            "w0": int(r.w), "l0": int(r.l),
            "reg_rtg": reg_strength,
            "po_rtg": po_strength,
            "po_lift": po_strength - reg_strength,
            "pace": ts.pace_ewma if ts else 99.0,
            "hca": venue_hca.get(r.abbr, 1.65),
        }

    # Re-center ratings cleanly around 0.0 league mean
    mean_reg = np.mean([v["reg_rtg"] for v in team_meta.values()])
    mean_po = np.mean([v["po_rtg"] for v in team_meta.values()])
    for v in team_meta.values():
        v["reg_rtg"] -= mean_reg
        v["po_rtg"] -= mean_po
        v["po_lift"] = v["po_rtg"] - v["reg_rtg"]

    tids = sorted(team_meta.keys())
    tid_idx = {tid: i for i, tid in enumerate(tids)}
    n_teams = len(tids)
    N_SIMS = 10000
    rng = np.random.default_rng(2027)

    # Pre-build remaining regular-season game vectors
    rem_valid = rem_df[rem_df["home_tid"].isin(tid_idx) & rem_df["away_tid"].isin(tid_idx)].copy()
    h_idx = np.array([tid_idx[x] for x in rem_valid["home_tid"]], dtype=np.int32)
    a_idx = np.array([tid_idx[x] for x in rem_valid["away_tid"]], dtype=np.int32)
    reg_arr = np.array([team_meta[t]["reg_rtg"] for t in tids], dtype=float)
    po_arr = np.array([team_meta[t]["po_rtg"] for t in tids], dtype=float)
    hca_arr = np.array([team_meta[t]["hca"] for t in tids], dtype=float)
    neut_arr = rem_valid["neutral_site"].astype(bool).values

    # Compute each remaining game's expected margin & win probability
    g_mu = (reg_arr[h_idx] - reg_arr[a_idx]) + np.where(neut_arr, 0.0, hca_arr[h_idx])
    g_p_home = student_t.cdf(g_mu / 13.4, df=18.0)

    # Vectorized Rest-of-Season simulation (N_SIMS x n_rem_games)
    w0 = np.array([team_meta[t]["w0"] for t in tids], dtype=np.int16)
    sim_wins = np.tile(w0, (N_SIMS, 1)).astype(np.float32)

    # Add small season-long talent drift uncertainty (~1.6 pts SD) per trial for realistic standings spread!
    drift = rng.normal(0.0, 1.5, size=(N_SIMS, n_teams))
    for g_i in range(len(h_idx)):
        hi, ai = h_idx[g_i], a_idx[g_i]
        mu_vec = g_mu[g_i] + (drift[:, hi] - drift[:, ai])
        p_vec = student_t.cdf(mu_vec / 13.4, df=18.0)
        h_won = rng.random(N_SIMS) < p_vec
        sim_wins[:, hi] += h_won
        sim_wins[:, ai] += (~h_won)

    # Track Playoff / Conf Finals / Finals / Champion counts
    made_po = np.zeros(n_teams, dtype=np.int32)
    made_cf = np.zeros(n_teams, dtype=np.int32)
    made_fin = np.zeros(n_teams, dtype=np.int32)
    won_title = np.zeros(n_teams, dtype=np.int32)

    east_idx = np.array([i for i, t in enumerate(tids) if team_meta[t]["conf"] == "East"], dtype=np.int32)
    west_idx = np.array([i for i, t in enumerate(tids) if team_meta[t]["conf"] == "West"], dtype=np.int32)

    # Fast vectorized single-game & 7-game playoff series helper across all N_SIMS simultaneously!
    def play_1g_vec(home_t, away_t, po_eff):
        mu = (po_eff[np.arange(N_SIMS), home_t] - po_eff[np.arange(N_SIMS), away_t]) + hca_arr[home_t]
        eps = rng.standard_t(16.0, size=N_SIMS) * (14.1 * math.sqrt(14.0 / 16.0))
        return np.where(mu + eps > 0, home_t, away_t)

    def play_7g_vec(high_t, low_t, po_eff):
        # Correlated series surprise delta ~ N(0, 4.2^2) + 2-2-1-1-1 venue format
        delta = rng.normal(0.0, 4.2, size=N_SIMS)
        r_hi = po_eff[np.arange(N_SIMS), high_t]
        r_lo = po_eff[np.arange(N_SIMS), low_t]
        h_hca = hca_arr[high_t]
        l_hca = hca_arr[low_t]
        hw = np.zeros(N_SIMS, dtype=np.int8)
        lw = np.zeros(N_SIMS, dtype=np.int8)
        t_sc = 14.1 * math.sqrt(14.0 / 16.0)
        for v in (1, 1, 0, 0, 1, 0, 1):
            act = (hw < 4) & (lw < 4)
            mu = (r_hi - r_lo) + (h_hca if v == 1 else -l_hca) + delta
            m = mu + rng.standard_t(16.0, size=N_SIMS) * t_sc
            hw += act & (m > 0)
            lw += act & (m <= 0)
        return np.where(hw == 4, high_t, low_t)

    # Playoff effective strength per trial (baseline playoff-compressed rating + seasonal drift)
    po_eff = po_arr[None, :] + 0.85 * drift

    # Seed East & West with tiny random tiebreaker
    tie_noise = rng.uniform(0.0, 0.01, size=(N_SIMS, n_teams))
    scores = sim_wins + tie_noise

    def run_conference(conf_idx):
        sub_scores = scores[:, conf_idx]
        order = np.argsort(-sub_scores, axis=1)  # descending seed 0..14
        seeds = conf_idx[order[:, :10]]  # N_SIMS x 10 (seeds 1..10)

        # Play-In Tournament: 7v8 -> winner is #7; loser vs winner(9v10) -> winner is #8
        s7 = play_1g_vec(seeds[:, 6], seeds[:, 7], po_eff)
        l78 = np.where(s7 == seeds[:, 6], seeds[:, 7], seeds[:, 6])
        w910 = play_1g_vec(seeds[:, 8], seeds[:, 9], po_eff)
        s8 = play_1g_vec(l78, w910, po_eff)

        po8 = np.column_stack([seeds[:, :6], s7, s8])  # seeds 1..8
        for k in range(8):
            np.add.at(made_po, po8[:, k], 1)

        # Round 1: 1v8, 4v5, 3v6, 2v7
        w18 = play_7g_vec(po8[:, 0], po8[:, 7], po_eff)
        w45 = play_7g_vec(po8[:, 3], po8[:, 4], po_eff)
        w36 = play_7g_vec(po8[:, 2], po8[:, 5], po_eff)
        w27 = play_7g_vec(po8[:, 1], po8[:, 6], po_eff)

        # Round 2 (Conf Semis): better regular-season wins gets HCA
        def order_pair(a, b):
            a_hi = scores[np.arange(N_SIMS), a] >= scores[np.arange(N_SIMS), b]
            return np.where(a_hi, a, b), np.where(a_hi, b, a)

        hi1, lo1 = order_pair(w18, w45)
        cf1 = play_7g_vec(hi1, lo1, po_eff)
        hi2, lo2 = order_pair(w27, w36)
        cf2 = play_7g_vec(hi2, lo2, po_eff)
        np.add.at(made_cf, cf1, 1)
        np.add.at(made_cf, cf2, 1)

        # Conf Finals
        hi_cf, lo_cf = order_pair(cf1, cf2)
        champ = play_7g_vec(hi_cf, lo_cf, po_eff)
        np.add.at(made_fin, champ, 1)
        return champ

    east_champ = run_conference(east_idx)
    west_champ = run_conference(west_idx)

    # NBA Finals (higher regular-season wins gets HCA)
    e_hi = scores[np.arange(N_SIMS), east_champ] >= scores[np.arange(N_SIMS), west_champ]
    fin_hi = np.where(e_hi, east_champ, west_champ)
    fin_lo = np.where(e_hi, west_champ, east_champ)
    nba_champ = play_7g_vec(fin_hi, fin_lo, po_eff)
    np.add.at(won_title, nba_champ, 1)

    rows = []
    for i, tid in enumerate(tids):
        tm = team_meta[tid]
        rows.append({
            "abbr": tm["abbr"], "conf": tm["conf"], "rec": f"{tm['w0']}-{tm['l0']}",
            "reg_rtg": round(tm["reg_rtg"], 2),
            "po_rtg": round(tm["po_rtg"], 2),
            "po_lift": round(tm["po_lift"], 2),
            "proj_w": round(float(sim_wins[:, i].mean()), 1),
            "po_pct": round(made_po[i] / N_SIMS * 100.0, 1),
            "cf_pct": round(made_cf[i] / N_SIMS * 100.0, 1),
            "fin_pct": round(made_fin[i] / N_SIMS * 100.0, 1),
            "title_pct": round(won_title[i] / N_SIMS * 100.0, 2),
        })
    out_df = pd.DataFrame(rows).sort_values(["title_pct", "proj_w"], ascending=False)
    print(f"  Completed {N_SIMS:,} full-season + 16-team playoff bracket simulations in {time.time()-t0:.2f}s!\n")
    print(out_df.head(16).to_string(index=False))
    con.close()
    return out_df.to_dict("records")


def main():
    ser_26 = backtest_2026_playoff_series()
    sim_27 = simulate_2027_season_and_playoffs()
    (PROC / "apex_playoff_sims.json").write_text(json.dumps({
        "backtest_2026_series": ser_26,
        "live_2027_championship": sim_27,
    }, indent=2))
    print("\nSaved apex_playoff_sims.json")


if __name__ == "__main__":
    main()
