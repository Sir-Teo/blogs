#!/usr/bin/env python3
"""
Compile compact, zero-leakage static JSON datasets for the APEX-NBA interactive blog post:
  /Users/teo/Developer/blogs/assets/data/apex/
    1. backtest.json        — Walk-forward scorecards, game-by-game CLV & -110 profit curves, 10-bin calibration
    2. kalman.json          — 2019-2027 daily Kalman trajectories (12 stars), 327-player xEPM scatter (r=0.802), physical weights
    3. matchup_engine.json  — Live Dec 3-4 slate, frozen 30-team states + top-10 rosters, exact trained Ridge/Totals/Student-t engine
    4. playoffs_title.json  — 30-team Playoff Compression lift, 10K-sim championship funnel, luck mirages, 2025-26 15-series OOS & 4 benchmark series
"""

import json
import math
import sys
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
from scipy.stats import t as student_t

sys.path.insert(0, str(Path(__file__).resolve().parent))
import predict_slate as ps_mod  # noqa: E402
from feature_pipeline import (  # noqa: E402
    PlayerState, STATUS_PLAY_PROB, clamp_f, norm_name, solve_240_minutes,
)
from train_and_backtest import devig_ml, margin_to_win_prob  # noqa: E402

BASE = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
APEX_DB = BASE / "data" / "lakehouse" / "apex_forecast.duckdb"
PROC = BASE / "data" / "processed"
OUT = Path("/Users/teo/Developer/blogs/assets/data/apex")
OUT.mkdir(parents=True, exist_ok=True)

SHORT_MAP = {
    "Victor Wembanyama": "Wembanyama",
    "LeBron James": "LeBron",
    "Luka Doncic": "Luka",
    "Luka Dončić": "Luka",
    "Stephen Curry": "Curry",
    "Giannis Antetokounmpo": "Giannis",
    "Nikola Jokic": "Jokić",
    "Nikola Jokić": "Jokić",
    "Shai Gilgeous-Alexander": "SGA",
    "Joel Embiid": "Embiid",
    "Jaylen Brown": "J. Brown",
    "Karl-Anthony Towns": "KAT",
    "Anthony Edwards": "Edwards",
    "Cooper Flagg": "C. Flagg",
    "Cade Cunningham": "Cunningham",
    "Jalen Brunson": "Brunson",
    "Jayson Tatum": "Tatum",
    "Anthony Davis": "A. Davis",
    "James Harden": "Harden",
    "Evan Mobley": "Mobley",
    "Stephon Castle": "Castle",
    "Damian Lillard": "Lillard",
    "CJ McCollum": "McCollum",
    "Jaren Jackson Jr.": "JJJ",
    "Nickeil Alexander-Walker": "NAW",
    "Trey Murphy III": "Trey Murphy",
}


def short_nm(name: str) -> str:
    if name in SHORT_MAP:
        return SHORT_MAP[name]
    parts = str(name or "").strip().split()
    return parts[-1] if len(parts) > 1 else (parts[0] if parts else "")


def r1(x):
    return None if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))) else round(float(x), 1)


def r2(x):
    return None if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))) else round(float(x), 2)


def r3(x):
    return None if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))) else round(float(x), 3)


def r4(x):
    return None if x is None or (isinstance(x, float) and (math.isnan(x) or math.isinf(x))) else round(float(x), 4)


# =============================================================================
# 1. BACKTEST.JSON — Walk-forward curves, calibration, scorecards
# =============================================================================
def build_backtest_json(models):
    summary = json.loads((PROC / "apex_backtest_summary.json").read_text())
    bg = pd.read_parquet(PROC / "apex_backtest_games.parquet")
    feats = pd.read_parquet(PROC / "apex_features.parquet")

    # Merge needed shock & ML columns from apex_features
    join_cols = ["game_id", "conf_inj_delta_diff", "t_luck_diff", "open_hml", "open_aml", "close_hml", "close_aml"]
    fsub = feats[join_cols].drop_duplicates("game_id")
    df = bg.merge(fsub, on="game_id", how="left")
    df["game_date"] = pd.to_datetime(df["game_date"])
    df = df.sort_values(["game_date", "game_id"]).reset_index(drop=True)

    # Exact Market-Anchored predictions (matches train_and_backtest.py lines 437-449)
    inj_shock = np.abs(df["conf_inj_delta_diff"].fillna(0.0).values)
    luck_shock = np.abs(df["t_luck_diff"].fillna(0.0).values)
    lam = np.clip(0.24 + 0.045 * inj_shock + 0.015 * luck_shock, 0.22, 0.58)
    mu_open = -df["open_spread"].values
    mu_mkt = lam * df["pred_conf_mu"].values + (1.0 - lam) * mu_open
    sig_mkt = df["pred_conf_sigma"].values * 0.96
    df["pred_mkt_mu"] = mu_mkt
    df["pred_mkt_p"] = margin_to_win_prob(mu_mkt, sig_mkt, df_t=models["conf"].df_t)

    def vegas_p(sub, sp_col, hml_col, aml_col):
        mu = -sub[sp_col].values
        p_ml = devig_ml(sub[hml_col].values, sub[aml_col].values)
        p_sp = margin_to_win_prob(mu, np.full_like(mu, 13.4), df_t=18.0)
        return np.where(np.isnan(p_ml), p_sp, p_ml)

    def cal_bins(y_win, p_pred, n_bins=10):
        edges = np.linspace(0.0, 1.0, n_bins + 1)
        out = []
        p = np.clip(np.asarray(p_pred, dtype=float), 1e-6, 1 - 1e-6)
        y = np.asarray(y_win, dtype=float)
        for i in range(n_bins):
            m = (p >= edges[i]) & (p < edges[i + 1] + (1e-9 if i == n_bins - 1 else 0.0))
            if m.sum() >= 3:
                out.append([r3(p[m].mean()), r3(y[m].mean()), int(m.sum())])
        return out

    def regime_curve(sub):
        sub = sub[sub["open_spread"].notna()].sort_values(["game_date", "game_id"]).reset_index(drop=True)
        # Running stats
        u_pre = u_conf = u_mkt = u_close = 0.0
        n_pre = n_conf = n_mkt = n_close = 0
        w_pre = w_conf = w_mkt = w_close = 0
        clv_pre_s = clv_conf_s = clv_mkt_s = 0.0
        clv_n = 0

        pts = []
        n_tot = len(sub)
        # Keep every game on playoffs/live27, stride cleanly (every 3rd + endpoints + big moves) on 1,225-game reg26
        stride = 5 if n_tot > 400 else (2 if n_tot > 150 else 1)

        for idx, r in enumerate(sub.itertuples(index=False)):
            y = float(r.margin)
            os_v = float(r.open_spread)
            cs_v = float(r.close_spread) if pd.notna(r.close_spread) else os_v
            mu_o = -os_v
            mu_c = -cs_v

            # CLV (signed toward model's pick vs open)
            for tag, mu_p in [("pre", float(r.pred_pre_mu)), ("conf", float(r.pred_conf_mu)), ("mkt", float(r.pred_mkt_mu))]:
                edge_o = mu_p - mu_o
                sgn_o = 1.0 if edge_o > 0 else (-1.0 if edge_o < 0 else 0.0)
                clv_g = sgn_o * (mu_c - mu_o)
                if tag == "pre":
                    clv_pre_s += clv_g
                elif tag == "conf":
                    clv_conf_s += clv_g
                else:
                    clv_mkt_s += clv_g

                # >= 2pt ATS vs Open (-110 flat unit: +0.9091 win, -1.0 loss, 0 push)
                if abs(edge_o) >= 2.0:
                    cov = y + os_v
                    if abs(cov) > 1e-6:
                        won = (cov > 0) if edge_o > 0 else (cov < 0)
                        du = (100.0 / 110.0) if won else -1.0
                        if tag == "pre":
                            u_pre += du; n_pre += 1; w_pre += int(won)
                        elif tag == "conf":
                            u_conf += du; n_conf += 1; w_conf += int(won)
                        else:
                            u_mkt += du; n_mkt += 1; w_mkt += int(won)

            # Confirmed ATS vs Close (>= 2pt)
            edge_c = float(r.pred_conf_mu) - mu_c
            if abs(edge_c) >= 2.0:
                cov_c = y + cs_v
                if abs(cov_c) > 1e-6:
                    won_c = (cov_c > 0) if edge_c > 0 else (cov_c < 0)
                    u_close += (100.0 / 110.0) if won_c else -1.0
                    n_close += 1; w_close += int(won_c)

            clv_n += 1
            if idx % stride == 0 or idx == n_tot - 1:
                pts.append({
                    "i": idx + 1,
                    "d": r.game_date.strftime("%Y-%m-%d"),
                    "m": f"{r.away_abbr} @ {r.home_abbr}",
                    "y": int(round(y)),
                    "os": r1(os_v),
                    "cs": r1(cs_v),
                    "pm": r1(-float(r.pred_conf_mu)),
                    "up": r2(u_pre),
                    "uc": r2(u_conf),
                    "um": r2(u_mkt),
                    "ux": r2(u_close),
                    "cp": r2(clv_pre_s / clv_n),
                    "cc": r2(clv_conf_s / clv_n),
                    "np": n_pre, "wp": w_pre,
                    "nc": n_conf, "wc": w_conf,
                    "nm": n_mkt, "wm": w_mkt,
                    "nx": n_close, "wx": w_close,
                })
        return pts

    reg26 = df[(df["season"] == 2026) & (df["game_type"] == "regular_season")]
    po26 = df[(df["season"] == 2026) & (df["game_type"] == "playoffs")]
    live27 = df[(df["season"] == 2027) & (df["game_type"] == "regular_season")]

    reg26_o = reg26[reg26["open_spread"].notna()]
    all_o = df[df["open_spread"].notna()]

    cal = {
        "reg26": {
            "vegas_open": cal_bins(reg26_o["home_win"], vegas_p(reg26_o, "open_spread", "open_hml", "open_aml")),
            "vegas_close": cal_bins(reg26_o["home_win"], vegas_p(reg26_o, "close_spread", "close_hml", "close_aml")),
            "apex_conf": cal_bins(reg26_o["home_win"], reg26_o["pred_conf_p"]),
            "apex_mkt": cal_bins(reg26_o["home_win"], reg26_o["pred_mkt_p"]),
        },
        "all_oos": {
            "vegas_open": cal_bins(all_o["home_win"], vegas_p(all_o, "open_spread", "open_hml", "open_aml")),
            "vegas_close": cal_bins(all_o["home_win"], vegas_p(all_o, "close_spread", "close_hml", "close_aml")),
            "apex_conf": cal_bins(all_o["home_win"], all_o["pred_conf_p"]),
            "apex_mkt": cal_bins(all_o["home_win"], all_o["pred_mkt_p"]),
        },
    }

    payload = {
        "regimes": {
            "reg26": {"title": "2025–26 Regular Season", "n": len(reg26), "summary": summary["2025-26_regular_season"], "curve": regime_curve(reg26)},
            "po26": {"title": "2025–26 Playoffs", "n": len(po26), "summary": summary["2025-26_playoffs"], "curve": regime_curve(po26)},
            "live27": {"title": "2026–27 Live (through Dec 2)", "n": len(live27), "summary": summary["2026-27_regular_season"], "curve": regime_curve(live27)},
        },
        "calibration": cal,
    }
    (OUT / "backtest.json").write_text(json.dumps(payload, separators=(",", ":")))
    print(f"1. Wrote backtest.json ({(OUT / 'backtest.json').stat().st_size / 1024:.1f} KB)")


# =============================================================================
# 2. KALMAN.JSON — Daily 2019-2027 Kalman trajectories, 327-player xEPM scatter, Ridge weights
# =============================================================================
def build_kalman_json(con, live, models):
    p_states = live["p_states"]
    t_states = live["t_states"]
    latest_epm = live["latest_epm"]
    tid_to_abbr = {ts.tid: ts.abbr for ts in t_states.values() if ts.last_season == 2027}

    # 327-player Kalman vs Dec 3 xEPM scatter
    scatter = []
    xs, ys = [], []
    for pid, ps in p_states.items():
        if pid in latest_epm and ps.season_min >= 200 and ps.last_season == 2027:
            k_net = ps.o + ps.d
            eo, ed = latest_epm[pid]
            e_net = eo + ed
            xs.append(k_net)
            ys.append(e_net)
            nk = norm_name(ps.name)
            flag = 1 if nk == "victor wembanyama" else (2 if nk == "lebron james" else 0)
            scatter.append({
                "nm": ps.name,
                "sn": short_nm(ps.name),
                "tm": tid_to_abbr.get(ps.last_team, ""),
                "k": r2(k_net), "ko": r2(ps.o), "kd": r2(ps.d),
                "e": r2(e_net), "eo": r2(eo), "ed": r2(ed),
                "m": int(round(ps.season_min)),
                "f": flag,
            })
    corr_r = float(np.corrcoef(xs, ys)[0, 1])

    # Replay exact daily Kalman filter ONLY for 12 marquee stars across 2019-2027!
    STAR_NORMS = [
        "victor wembanyama", "lebron james", "luka doncic", "stephen curry",
        "giannis antetokounmpo", "nikola jokic", "shai gilgeousalexander",
        "joel embiid", "jaylen brown", "karlanthony towns", "anthony edwards", "cooper flagg",
    ]
    star_pids = {}
    for pid, ps in p_states.items():
        nk = norm_name(ps.name)
        if nk in STAR_NORMS and (nk not in star_pids or ps.career_min > p_states[star_pids[nk]].career_min):
            star_pids[nk] = pid

    meta_df = con.execute("SELECT CAST(player_id AS VARCHAR) AS pid, name, first_season FROM players").df()
    first_sea = {r.pid: int(r.first_season) if pd.notna(r.first_season) else 2020 for r in meta_df.itertuples(index=False)}

    pid_list = list(star_pids.values())
    placeholders = ",".join([f"'{p}'" for p in pid_list])
    logs = con.execute(f"""
        SELECT CAST(p.player_id AS VARCHAR) AS pid, p.season, CAST(p.game_date AS VARCHAR) AS gdate,
               p.min, p.poss, p.pts, p.fga, p.fg3a, p.fta, p.ast, p.tov,
               p.oreb, p.dreb, p.stl, p.blk, p.pf, p.plus_minus, p.off_rating, p.def_rating
        FROM player_game_logs p
        WHERE CAST(p.player_id AS VARCHAR) IN ({placeholders})
          AND p.season BETWEEN 2019 AND 2027
          AND COALESCE(p.min, 0) > 0.5
        ORDER BY p.game_date, p.game_id
    """).df()

    trajs = []
    for nk in STAR_NORMS:
        pid = star_pids.get(nk)
        if not pid:
            continue
        final_ps = p_states[pid]
        sub = logs[logs["pid"] == pid]
        st = PlayerState(pid, final_ps.name, first_sea.get(pid, 2020))
        pts = []
        n_sub = len(sub)
        stride = max(1, n_sub // 46)
        for idx, pl in enumerate(sub.itertuples(index=False)):
            sea = int(pl.season)
            if st.last_season != sea:
                st.offseason_transition(sea, first_sea.get(pid, sea))
            m = float(pl.min or 0.0)
            p_poss = float(pl.poss) if (pd.notna(pl.poss) and pl.poss >= 5) else m * (99.5 / 48.0)
            p_poss = max(4.0, p_poss)
            inv100 = 100.0 / p_poss
            fga = float(pl.fga or 0); fg3a = float(pl.fg3a or 0); fta = float(pl.fta or 0); p_pts = float(pl.pts or 0)
            ast = float(pl.ast or 0); tov = float(pl.tov or 0); oreb = float(pl.oreb or 0)
            dreb = float(pl.dreb or 0); stl = float(pl.stl or 0); blk = float(pl.blk or 0)
            pm = float(pl.plus_minus or 0)
            tsa = fga + 0.44 * fta
            ts_excess = p_pts - 1.155 * tsa
            on_o = (float(pl.off_rating) - 114.0) if pd.notna(pl.off_rating) else 0.0
            on_d = (114.0 - float(pl.def_rating)) if pd.notna(pl.def_rating) else 0.0
            pm100_adj = clamp_f(pm * inv100, -35.0, 35.0)
            box_o = -5.386 + (0.110 * p_pts + 0.183 * ts_excess + 0.163 * fg3a + 0.129 * fta + 0.326 * ast - 0.438 * tov + 0.248 * oreb) * inv100 + 0.059 * pm100_adj
            box_d = -2.603 + (0.225 * dreb + 0.726 * stl + 0.681 * blk - 0.046 * p_pts) * inv100 + 0.077 * pm100_adj
            y_o = clamp_f(0.86 * box_o + 0.14 * clamp_f(on_o * 0.30, -6.0, 6.0), -10.0, 14.0)
            y_d = clamp_f(0.84 * box_d + 0.16 * clamp_f(on_d * 0.30, -6.0, 6.0), -8.0, 10.0)
            q_scale = 0.028 if st.career_min < 2000 else (0.014 if st.career_min < 6000 else 0.008)
            st.po += q_scale; st.pd += q_scale * 0.85
            ko = st.po / (st.po + 190.0 / max(6.0, m))
            kd = st.pd / (st.pd + 240.0 / max(6.0, m))
            st.o = clamp_f(st.o + ko * (y_o - st.o), -7.5, 10.5)
            st.d = clamp_f(st.d + kd * (y_d - st.d), -5.5, 7.5)
            st.po = max(0.18, (1.0 - ko) * st.po)
            st.pd = max(0.18, (1.0 - kd) * st.pd)
            st.career_min += m

            if idx == 0 or idx % stride == 0 or idx == n_sub - 1:
                pts.append([pl.gdate, r2(st.o + st.d), r2(st.o), r2(st.d)])

        # Anchor final Dec 3 point to exact full-pipeline opponent-adjusted Kalman value!
        if pts:
            pts[-1] = ["2026-12-03", r2(final_ps.o + final_ps.d), r2(final_ps.o), r2(final_ps.d)]
        eo, ed = latest_epm.get(pid, (None, None))
        trajs.append({
            "nm": final_ps.name,
            "sn": short_nm(final_ps.name),
            "tm": tid_to_abbr.get(final_ps.last_team, ""),
            "k": r2(final_ps.o + final_ps.d),
            "ko": r2(final_ps.o),
            "kd": r2(final_ps.d),
            "e": r2(eo + ed) if eo is not None else None,
            "flag": 1 if nk == "victor wembanyama" else (2 if nk == "lebron james" else 0),
            "pts": pts,
        })

    # Exact learned physical weights from production Model A (models['conf'].model_a)
    mc = models["conf"]
    LABEL_MAP = {
        "conf_off_diff": ("Confirmed Offense Talent", "talent", "Minute-weighted offensive Kalman rating of active 240-min rotation."),
        "t_xnet_diff": ("Shot-Quality Process (xNet)", "talent", "Opponent-adjusted expected points per 100 from 288K leak-free xFG% shots."),
        "conf_net_diff": ("Confirmed Net Talent", "talent", "Total net Kalman talent differential after exact 240-minute redistribution."),
        "t_ng_net_diff": ("Non-Garbage Net Rating", "talent", "Score-filtered efficiency stripping blowout bench minutes."),
        "conf_def_diff": ("Confirmed Defense Talent", "talent", "Minute-weighted defensive Kalman rating of active rotation."),
        "b2b_diff": ("Opponent Back-to-Back", "fatigue", "Home team boost when opponent plays on zero days of rest (~+1.7 pts raw)."),
        "conf_inj_delta_diff": ("Active Injury Shock (Δ)", "talent", "Net rating lost between a club's healthy baseline and tonight's 240-min lineup."),
        "t_opp3p_luck_diff": ("Opp Cold 3PT Mirage Fade", "luck", "Negative weight systematically fades defenses propped up by opponent cold 3PT luck."),
        "t_3p_luck_diff": ("Own Hot 3PT Streak Fade", "luck", "Negative weight sells offenses shooting unsustainably above 36.2% from three."),
        "east_tz_diff": ("Eastward Timezone Jet Lag", "fatigue", "Circadian penalty on road teams flying east across time zones."),
        "t_coach_res_diff": ("Coaching System Residual", "context", "Regularized scheme surplus beyond raw player Kalman talent."),
        "dyn_hca": ("Dynamic Venue Home Court", "context", "Arena-specific post-2020 HCA (peaking in Denver & Utah altitude)."),
        "clash_orb": ("Glass Crash Matchup Clash", "context", "Offensive rebounding rate vs opponent defensive glass vulnerability."),
        "g4_diff": ("3-in-4 Schedule Density", "fatigue", "Cumulative travel and schedule compression penalty across four nights."),
    }
    weights = []
    for col, coef in zip(mc.struct_cols, mc.model_a.coef_):
        if col in LABEL_MAP:
            lbl, grp, desc = LABEL_MAP[col]
            weights.append({"k": col, "lbl": lbl, "grp": grp, "w": r3(coef), "desc": desc})
    weights.sort(key=lambda x: abs(x["w"]), reverse=True)

    payload = {
        "corr_r": r4(corr_r),
        "n_rot": len(scatter),
        "trajectories": trajs,
        "scatter": scatter,
        "weights": weights,
    }
    (OUT / "kalman.json").write_text(json.dumps(payload, separators=(",", ":")))
    print(f"2. Wrote kalman.json ({(OUT / 'kalman.json').stat().st_size / 1024:.1f} KB, r={corr_r:.4f}, n={len(scatter)})")


# =============================================================================
# 3. MATCHUP_ENGINE.JSON — Live JS 240-min Simplex + Student-t Lab (30 teams + Dec 3-4 slate)
# =============================================================================
def build_matchup_engine_json(con, live, models):
    p_states = live["p_states"]
    t_states = live["t_states"]
    latest_epm = live["latest_epm"]
    arenas = live["arenas"]
    venue_hca = live["venue_hca"]
    mc = models["conf"]

    sim_data = json.loads((PROC / "apex_playoff_sims.json").read_text())["live_2027_championship"]
    sim_by_ab = {r["abbr"]: r for r in sim_data}
    live_preds = json.loads((PROC / "apex_live_predictions.json").read_text())

    inj_dec3 = ps_mod.load_live_injuries(con, "2026-12-03")
    inj_dec4 = ps_mod.load_live_injuries(con, "2026-12-04")

    abbr_to_ts = {ts.abbr: ts for ts in t_states.values() if ts.last_season == 2027}
    teams_out = {}

    for ab in sorted(abbr_to_ts.keys()):
        ts = abbr_to_ts[ab]
        sm = sim_by_ab.get(ab, {})
        ar = arenas.get(ab, {"elevation_ft": 300})
        roster = []
        for pid in ts.roster_ids:
            ps = p_states.get(pid)
            if not ps or ps.last_team != ts.tid:
                continue
            bmin = ps.expected_min()
            eo, ed = latest_epm.get(pid, (None, None))
            nk = norm_name(ps.name)
            roster.append({
                "id": pid,
                "nm": ps.name,
                "sn": short_nm(ps.name),
                "o": r2(ps.o), "d": r2(ps.d),
                "eo": r2(eo) if eo is not None else r2(ps.o),
                "ed": r2(ed) if ed is not None else r2(ps.d),
                "has_e": 1 if eo is not None else 0,
                "bm": r1(bmin),
                "usg": r3(ps.usg),
                "par3": r3(ps.par3),
                "blk": r3(ps.blk_r),
                "role": int(ps.role_bucket()),
                "i3": (inj_dec3.get(pid) or {}).get("status", "Healthy"),
                "i4": (inj_dec4.get(pid) or {}).get("status", "Healthy"),
                "lbj": 1 if nk == "lebron james" else 0,
                "wem": 1 if nk == "victor wembanyama" else 0,
            })
        roster.sort(key=lambda x: x["bm"], reverse=True)
        roster = roster[:13]

        teams_out[ab] = {
            "ab": ab,
            "conf": sm.get("conf", ""),
            "rec": sm.get("rec", ""),
            "off": r2(ts.off_ewma), "def": r2(ts.def_ewma),
            "xoff": r2(ts.xoff_ewma), "xdef": r2(ts.xdef_ewma),
            "ng": r2(ts.ng_net_ewma), "pace": r2(ts.pace_ewma),
            "par3": r3(ts.par3_ewma), "fg3": r3(ts.fg3_pct_ewma), "ofg3": r3(ts.opp_fg3_pct_ewma),
            "orb": r3(ts.orb_pct_ewma), "drb": r3(ts.drb_pct_ewma),
            "tov": r3(ts.tov_pct_ewma), "stl": r3(ts.stl_rate_ewma),
            "blk": r3(ts.blk_rate_ewma), "rim": r3(ts.rim_rate_ewma),
            "coach": r2(ts.coach_res_o + ts.coach_res_d),
            "luck": r2(ts.luck_ewma),
            "hca": r2(venue_hca.get(ab, 1.65)),
            "alt": 1 if ar.get("elevation_ft", 300) >= 4000 else 0,
            "gp": int(ts.gp_season),
            "reg_rtg": sm.get("reg_rtg", 0.0),
            "po_rtg": sm.get("po_rtg", 0.0),
            "po_lift": sm.get("po_lift", 0.0),
            "roster": roster,
        }

    # Compute exact linear Model A baseline for each live slate game so JS matches Python A+B seamlessly
    slate_out = []
    for g in live_preds["slate"]:
        ht, at = abbr_to_ts[g["home"]], abbr_to_ts[g["away"]]
        inj_m = inj_dec3 if g["date"] == "2026-12-03" else inj_dec4

        def rot_for(ts, healthy=False):
            cands = []
            for pid in ts.roster_ids:
                ps = p_states.get(pid)
                if not ps or ps.last_team != ts.tid:
                    continue
                bmin = ps.expected_min()
                prob = 1.0 if healthy else STATUS_PLAY_PROB.get((False, (inj_m.get(pid) or {}).get("status", "Available")), 1.0)
                if not healthy and pid not in inj_m:
                    prob = 1.0
                cands.append((ps, prob, bmin))
            return solve_240_minutes(cands, is_playoff=False, pit_epm_map=latest_epm)

        # Compute exact 2^q binary-mixture linear baseline matching JS scoreMatchup() so default slate matches Python to 0.0 pt!
        import itertools
        def eval_lin(h_ov, a_ov):
            def mk_rot(ts, ov, healthy=False):
                cands = []
                for pid in ts.roster_ids:
                    ps = p_states.get(pid)
                    if not ps or ps.last_team != ts.tid:
                        continue
                    bmin = ps.expected_min()
                    if healthy:
                        prob = 1.0
                    elif pid in ov:
                        prob = ov[pid]
                    elif pid in inj_m:
                        prob = STATUS_PLAY_PROB.get((False, inj_m[pid]["status"]), 1.0)
                    else:
                        prob = 1.0
                    cands.append((ps, prob, bmin))
                return solve_240_minutes(cands, is_playoff=False, pit_epm_map=latest_epm)
            df1, _ = ps_mod.build_single_game_row(
                ht, at, mk_rot(ht, h_ov), mk_rot(at, a_ov), mk_rot(ht, {}, True), mk_rot(at, {}, True),
                pd.Timestamp(g["date"]), arenas, venue_hca, is_playoff=False
            )
            for zcol in ("rest_diff", "b2b_diff", "h_b2b", "a_b2b", "g4_diff", "g6_diff", "miles_diff", "east_tz_diff", "alt_short_rest"):
                if zcol in df1.columns:
                    df1[zcol] = 0.0
            Xa = mc.scaler_a.transform(mc._clean(df1, mc.struct_cols))
            mu_a = float(mc.model_a.predict(Xa)[0])
            epm_d = float(df1["pit_epm_conf_diff"].iloc[0])
            kal_d = float(df1["conf_net_diff"].iloc[0])
            pace_s = float(np.clip(df1["exp_pace"].iloc[0] / 100.0, 0.90, 1.06))
            Xt = mc.tot_scaler.transform(mc._clean(df1, mc.tot_cols))
            return mu_a + 0.55 * (epm_d - kal_d) * pace_s, float(mc.tot_ridge.predict(Xt)[0])

        unc_js = []
        for side, ab_s in [("H", g["home"]), ("A", g["away"])]:
            for p_item in teams_out[ab_s]["roster"]:
                if (p_item["i3"] if g["date"] == "2026-12-03" else p_item["i4"]) == "Questionable":
                    unc_js.append((side, p_item["id"], p_item["bm"], 0.45))
        unc_js.sort(key=lambda x: x[2], reverse=True)
        top_u = unc_js[:4]
        if not top_u:
            mu_lin, tot_lin = eval_lin({}, {})
        else:
            ws = ml = tl = 0.0
            for bits in itertools.product([0, 1], repeat=len(top_u)):
                w = 1.0; ho = {}; ao = {}
                for (side, pid, _, prb), bit in zip(top_u, bits):
                    w *= prb if bit else (1.0 - prb)
                    (ho if side == "H" else ao)[pid] = 1.0 if bit else 0.0
                m_b, t_b = eval_lin(ho, ao)
                ws += w; ml += w * m_b; tl += w * t_b
            mu_lin, tot_lin = ml / ws, tl / ws

        slate_out.append({
            "date": g["date"],
            "away": g["away"],
            "home": g["home"],
            "mkt_sp": g.get("market_spread"),
            "mkt_tot": g.get("market_total"),
            "mkt_det": g.get("market_details", ""),
            "apex_sp": g["home_spread"],
            "apex_wp": g["home_win_pct"],
            "apex_tot": g["pred_total"],
            "sigma": g["sigma"],
            "mu_adj": r3(g["home_margin"] - mu_lin),
            "tot_adj": r3(g["pred_total"] - tot_lin),
            "scenarios": g.get("scenarios", []),
        })

    payload = {
        "model": {
            "s_cols": list(mc.struct_cols),
            "s_coef": [r4(x) for x in mc.model_a.coef_],
            "s_mean": [r4(x) for x in mc.scaler_a.mean_],
            "s_scale": [r4(x) for x in mc.scaler_a.scale_],
            "s_int": r4(mc.model_a.intercept_),
            "t_cols": list(mc.tot_cols),
            "t_coef": [r4(x) for x in mc.tot_ridge.coef_],
            "t_mean": [r4(x) for x in mc.tot_scaler.mean_],
            "t_scale": [r4(x) for x in mc.tot_scaler.scale_],
            "t_int": r4(mc.tot_ridge.intercept_),
            "df_t": r2(mc.df_t),
            "base_sig": r2(mc.base_sigma * mc.scale_mult),
        },
        "slate": slate_out,
        "teams": teams_out,
    }
    (OUT / "matchup_engine.json").write_text(json.dumps(payload, separators=(",", ":")))
    print(f"3. Wrote matchup_engine.json ({(OUT / 'matchup_engine.json').stat().st_size / 1024:.1f} KB, 30 teams + {len(slate_out)} live games)")


# =============================================================================
# 4. PLAYOFFS_TITLE.JSON — Compression Lift, 10K Title Funnel, Luck Mirages, Series Backtest
# =============================================================================
def build_playoffs_title_json(live):
    sim = json.loads((PROC / "apex_playoff_sims.json").read_text())
    live_preds = json.loads((PROC / "apex_live_predictions.json").read_text())
    p_states = live["p_states"]
    t_states = live["t_states"]
    latest_epm = live["latest_epm"]
    abbr_to_ts = {ts.abbr: ts for ts in t_states.values() if ts.last_season == 2027}

    teams_out = []
    for r in sim["live_2027_championship"]:
        ab = r["abbr"]
        ts = abbr_to_ts[ab]
        w_str, l_str = r["rec"].split("-")
        w, l = int(w_str), int(l_str)
        gp = max(1, w + l)
        act_wp = w / gp
        # Expected wins through gp from APEX true regular-season rating (logistic 13.5 sigma)
        exp_wp = float(student_t.cdf(r["reg_rtg"] / 13.2, df=17.9))
        win_luck = w - exp_wp * gp
        opp3p_luck = (0.362 - ts.opp_fg3_pct_ewma) * 100.0  # positive = opponents shooting cold vs league avg!

        # Top 3 rotation players
        ro = []
        for pid in ts.roster_ids:
            ps = p_states.get(pid)
            if not ps or ps.last_team != ts.tid:
                continue
            eo, ed = latest_epm.get(pid, (ps.o, ps.d))
            ro.append((ps.expected_min(), short_nm(ps.name), r1(ps.o + ps.d), r1(eo + ed), 1 if norm_name(ps.name) == "lebron james" else 0))
        ro.sort(key=lambda x: x[0], reverse=True)
        top3 = [{"sn": x[1], "k": x[2], "e": x[3], "lbj": x[4]} for x in ro[:3]]

        teams_out.append({
            **r,
            "w": w, "l": l, "gp": gp,
            "wp": r3(act_wp),
            "ew": r1(exp_wp * gp),
            "wluck": r1(win_luck),
            "o3luck": r2(opp3p_luck),
            "hca": r2(live["venue_hca"].get(ab, 1.65)),
            "pace": r1(ts.pace_ewma),
            "top3": top3,
        })

    payload = {
        "teams": teams_out,
        "backtest_series": sim["backtest_2026_series"],
        "featured_series": live_preds["series"],
    }
    (OUT / "playoffs_title.json").write_text(json.dumps(payload, separators=(",", ":")))
    print(f"4. Wrote playoffs_title.json ({(OUT / 'playoffs_title.json').stat().st_size / 1024:.1f} KB)")


def main():
    con = duckdb.connect(str(APEX_DB), read_only=True)
    with open(PROC / "apex_live_state.pkl", "rb") as fp:
        live = ps_mod._ApexUnpickler(fp).load()
    with open(PROC / "apex_models.pkl", "rb") as fp:
        models = ps_mod._ApexUnpickler(fp).load()

    build_backtest_json(models)
    build_kalman_json(con, live, models)
    build_matchup_engine_json(con, live, models)
    build_playoffs_title_json(live)
    con.close()


if __name__ == "__main__":
    main()
