#!/usr/bin/env python3
"""
Institutional Betting-Odds Cross-Validation Suite for APEX-NBA.
Tests:
  1. 6-Season Expanding Walk-Forward CV (2021-22 through 2026-27, ~6,900 OOS games)
     vs. Vegas Closing Lines (all 6 seasons) & Vegas Opening Lines (2022, 2026, 2027).
  2. Statistical Significance Audit: Paired CLV t-test & p-value, Exact Binomial ATS p-values
     (vs 50.0% skill and vs 52.38% -110 breakeven), 2,000-draw bootstrap 95% CIs.
  3. Anti-Leakage & Market-Efficiency Decomposition:
     - Quiet / No-News games (|Open - Close| <= 1.0 pt) vs. News-Moved games (> 1.0 pt)
     - Monotonicity across edge buckets (0-1, 1-2, 2-3, 3-4, 4+ pts) vs. Open & Close
  4. Multi-Market Cross-Check: Spreads, Real Moneyline ROI (DraftKings/ESPN Bet), Totals O/U,
     and Multi-Book Consensus (The Odds API vs DraftKings vs ESPN Bet on 2025-26).
  5. Calendar & Situational Regime Audit: Oct-Nov, Dec-Feb, Mar-Apr Tanking, Playoffs,
     Favorites vs Underdogs, Home vs Road.
  6. Live Forward Slate Cross-Validation: Dec 3-5, 2026 live ESPN/DraftKings spreads & totals.
"""

import json
import math
import sys
import warnings
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
from scipy.stats import binomtest, ttest_1samp

warnings.filterwarnings("ignore")

sys.path.insert(0, str(Path(__file__).resolve().parent))
import predict_slate as ps_mod  # noqa: E402
from train_and_backtest import ApexForecaster, devig_ml, margin_to_win_prob, ml_to_prob, prob_metrics  # noqa: E402

BASE = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
APEX_DB = BASE / "data" / "lakehouse" / "apex_forecast.duckdb"
PROC = BASE / "data" / "processed"


def ats_stats(y_margin, pred_mu, mkt_spread, min_edge=0.0, max_edge=999.0):
    """Evaluate ATS win rate, exact binomial p-values, flat -110 ROI, and unit PnL."""
    valid = ~np.isnan(mkt_spread)
    y = y_margin[valid]
    mu = pred_mu[valid]
    sp = mkt_spread[valid]
    mkt_mu = -sp
    edge = mu - mkt_mu
    ae = np.abs(edge)
    pick_home = edge > 0
    cover_val = y + sp
    non_push = np.abs(cover_val) > 1e-6
    mask = (ae >= min_edge) & (ae < max_edge) & non_push & (ae > 1e-6)
    n = int(mask.sum())
    if n == 0:
        return {"n": 0}
    wins = int(np.where(pick_home[mask], cover_val[mask] > 0, cover_val[mask] < 0).sum())
    wp = wins / n
    units = wins * (100.0 / 110.0) - (n - wins)
    roi = (units / n) * 100.0
    p_50 = float(binomtest(wins, n, 0.50, alternative="greater").pvalue)
    p_be = float(binomtest(wins, n, 110.0 / 210.0, alternative="greater").pvalue)
    return {
        "n": n, "wins": wins, "ats_pct": round(wp * 100.0, 2),
        "units": round(units, 2), "roi_pct": round(roi, 2),
        "p_vs_50": round(p_50, 4), "p_vs_vig": round(p_be, 4),
    }


def clv_stats(pred_mu, open_sp, close_sp, min_edge=0.0, max_edge=999.0):
    """Evaluate Closing Line Value with paired t-stat, p-value, and % directional agreement."""
    valid = (~np.isnan(open_sp)) & (~np.isnan(close_sp))
    mu = pred_mu[valid]
    mo = -open_sp[valid]
    mc = -close_sp[valid]
    edge = mu - mo
    ae = np.abs(edge)
    mask = (ae >= min_edge) & (ae < max_edge) & (ae > 1e-6)
    n = int(mask.sum())
    if n < 5:
        return {"n": n}
    clv = np.sign(edge[mask]) * (mc[mask] - mo[mask])
    t_res = ttest_1samp(clv, 0.0)
    moved = np.abs(mc[mask] - mo[mask]) >= 0.25
    beat_pct = float((clv[moved] > 0).mean() * 100.0) if moved.sum() > 0 else np.nan
    return {
        "n": n, "clv_mean": round(float(clv.mean()), 3), "clv_se": round(float(clv.std(ddof=1) / math.sqrt(n)), 3),
        "t_stat": round(float(t_res.statistic), 2), "p_val": float(t_res.pvalue),
        "beat_close_pct": round(beat_pct, 1) if not np.isnan(beat_pct) else None,
    }


def ml_roi_stats(y_win, p_pred, hml, aml, min_ev=0.02):
    """Simulate flat 1-unit moneyline betting whenever model EV > min_ev."""
    valid = (~np.isnan(hml)) & (~np.isnan(aml))
    y = y_win[valid]
    p = np.clip(p_pred[valid], 1e-4, 1 - 1e-4)
    hm = hml[valid]
    am = aml[valid]

    def dec_odds(us):
        return np.where(us < 0, 1.0 + 100.0 / (-us), 1.0 + us / 100.0)

    dh = dec_odds(hm)
    da = dec_odds(am)
    ev_h = p * (dh - 1.0) - (1.0 - p)
    ev_a = (1.0 - p) * (da - 1.0) - p

    pnl = []
    bet_evs = []
    for i in range(len(y)):
        if ev_h[i] >= min_ev and ev_h[i] >= ev_a[i]:
            pnl.append((dh[i] - 1.0) if y[i] == 1 else -1.0)
            bet_evs.append(ev_h[i])
        elif ev_a[i] >= min_ev and ev_a[i] > ev_h[i]:
            pnl.append((da[i] - 1.0) if y[i] == 0 else -1.0)
            bet_evs.append(ev_a[i])
    if not pnl:
        return {"n": 0}
    arr = np.array(pnl)
    return {
        "n": len(arr),
        "units": round(float(arr.sum()), 2),
        "roi_pct": round(float(arr.mean() * 100.0), 2),
        "avg_ev_pct": round(float(np.mean(bet_evs) * 100.0), 2),
        "win_pct": round(float((arr > 0).mean() * 100.0), 1),
    }


def main():
    df = pd.read_parquet(PROC / "apex_features.parquet")
    df = df[~((df["season"] == 2019) & (df["gp_min"] < 5))].reset_index(drop=True)
    df["game_date"] = pd.to_datetime(df["game_date"])

    print("=" * 96)
    print("1. SIX-SEASON EXPANDING WALK-FORWARD CROSS-VALIDATION VS. VEGAS (2021-22 TO 2026-27)")
    print("=" * 96)
    oos_frames = []
    season_rows = []

    for test_sea in [2022, 2023, 2024, 2025, 2026, 2027]:
        cal_sea = test_sea - 1
        tr = df[df["season"] < cal_sea].copy()
        ca = df[df["season"] == cal_sea].copy()
        te = df[df["season"] == test_sea].copy()

        m_pre = ApexForecaster(mode="pre").fit(tr, ca)
        m_conf = ApexForecaster(mode="conf").fit(tr, ca)

        pr_pre = m_pre.predict(te, use_pit_epm=(test_sea == 2027))
        pr_conf = m_conf.predict(te, use_pit_epm=(test_sea == 2027))

        # Market-Anchored vs Open (only when open_spread exists)
        has_o = te["open_spread"].notna().values
        mu_mkt = np.full(len(te), np.nan)
        p_mkt = np.full(len(te), np.nan)
        if has_o.sum() > 20:
            inj_s = np.abs(te.loc[has_o, "conf_inj_delta_diff"].values)
            luck_s = np.abs(te.loc[has_o, "t_luck_diff"].values)
            lam = np.clip(0.24 + 0.045 * inj_s + 0.015 * luck_s, 0.22, 0.58)
            mu_m = lam * pr_conf["mu"][has_o] + (1.0 - lam) * (-te.loc[has_o, "open_spread"].values)
            mu_mkt[has_o] = mu_m
            p_mkt[has_o] = margin_to_win_prob(mu_m, pr_conf["sigma"][has_o] * 0.96, df_t=m_conf.df_t)

        # Also Market-Anchored vs Close (tests whether stacking on Close improves over Close!)
        has_c = te["close_spread"].notna().values
        mu_c_stack = 0.22 * pr_conf["mu"] + 0.78 * (-te["close_spread"].values)

        te = te.copy()
        te["pre_mu"] = pr_pre["mu"]
        te["pre_p"] = pr_pre["p_win"]
        te["conf_mu"] = pr_conf["mu"]
        te["conf_p"] = pr_conf["p_win"]
        te["conf_sig"] = pr_conf["sigma"]
        te["pred_tot"] = pr_conf["total"]
        te["mkt_mu"] = mu_mkt
        te["mkt_p"] = p_mkt
        te["c_stack_mu"] = mu_c_stack
        oos_frames.append(te)

        # Metrics vs Close
        vc_mask = te["close_spread"].notna()
        s = te[vc_mask]
        y = s["margin"].values
        vc_mu = -s["close_spread"].values
        r_close = float(np.corrcoef(s["conf_mu"].values, vc_mu)[0, 1])
        r_pre_close = float(np.corrcoef(s["pre_mu"].values, vc_mu)[0, 1])
        mae_vc = float(np.mean(np.abs(y - vc_mu)))
        mae_pre = float(np.mean(np.abs(y - s["pre_mu"].values)))
        mae_conf = float(np.mean(np.abs(y - s["conf_mu"].values)))
        mae_cstack = float(np.mean(np.abs(y - s["c_stack_mu"].values)))

        # Devigged close prob
        p_ml_c = devig_ml(s["close_hml"].values, s["close_aml"].values)
        p_vc = np.where(np.isnan(p_ml_c), margin_to_win_prob(vc_mu, np.full_like(vc_mu, 13.4), 18.0), p_ml_c)
        brier_vc = prob_metrics(s["home_win"].values, p_vc)["brier"]
        brier_conf = prob_metrics(s["home_win"].values, s["conf_p"].values)["brier"]

        ats_c_pre = ats_stats(y, s["pre_mu"].values, s["close_spread"].values, min_edge=2.0)
        ats_c_conf = ats_stats(y, s["conf_mu"].values, s["close_spread"].values, min_edge=2.0)
        ats_o_pre = ats_stats(y, s["pre_mu"].values, s["open_spread"].values, min_edge=2.0) if has_o.sum() > 20 else {"n": 0}
        ats_o_conf = ats_stats(y, s["conf_mu"].values, s["open_spread"].values, min_edge=2.0) if has_o.sum() > 20 else {"n": 0}
        clv_c = clv_stats(s["conf_mu"].values, s["open_spread"].values, s["close_spread"].values, min_edge=2.0) if has_o.sum() > 20 else {"n": 0}

        tot_m = s["close_total"].notna()
        tot_mae_vc = float(np.mean(np.abs(s.loc[tot_m, "total_pts"] - s.loc[tot_m, "close_total"])))
        tot_mae_ax = float(np.mean(np.abs(s.loc[tot_m, "total_pts"] - s.loc[tot_m, "pred_tot"])))
        r_tot = float(np.corrcoef(s.loc[tot_m, "pred_tot"], s.loc[tot_m, "close_total"])[0, 1])

        row = {
            "season": f"{test_sea-1}-{str(test_sea)[2:]}",
            "n": len(s),
            "r_conf_vc": round(r_close, 3),
            "r_pre_vc": round(r_pre_close, 3),
            "mae_vc": round(mae_vc, 2),
            "mae_pre": round(mae_pre, 2),
            "mae_conf": round(mae_conf, 2),
            "mae_cstack": round(mae_cstack, 2),
            "brier_vc": brier_vc,
            "brier_conf": brier_conf,
            "ats_close_conf2": ats_c_conf.get("ats_pct"),
            "ats_open_pre2": ats_o_pre.get("ats_pct"),
            "ats_open_conf2": ats_o_conf.get("ats_pct"),
            "clv_conf2": clv_c.get("clv_mean"),
            "tot_mae_vc": round(tot_mae_vc, 2),
            "tot_mae_ax": round(tot_mae_ax, 2),
            "r_tot": round(r_tot, 3),
        }
        season_rows.append(row)

    sdf = pd.DataFrame(season_rows)
    print(sdf.to_string(index=False))

    oos = pd.concat(oos_frames, ignore_index=True)
    oos_c = oos[oos["close_spread"].notna()].copy()
    oos_o = oos[oos["open_spread"].notna() & oos["close_spread"].notna()].copy()
    oos_inj = oos_o[oos_o["season"] >= 2026].copy()  # Genuine timestamped pretip_injuries!

    print("\n" + "=" * 96)
    print(f"2. POOLED 6-SEASON OUT-OF-SAMPLE SUMMARY (n = {len(oos_c):,} vs Close | n = {len(oos_o):,} vs Open)")
    print("=" * 96)
    y_all = oos_c["margin"].values
    vc_all = -oos_c["close_spread"].values
    print(f"  Correlation r(APEX T-15m, Vegas Close): {np.corrcoef(oos_c['conf_mu'], vc_all)[0,1]:.4f}  |  MAE(APEX - Vegas Close): {np.mean(np.abs(oos_c['conf_mu'] - vc_all)):.2f} pts")
    print(f"  Correlation r(APEX T-6h,  Vegas Close): {np.corrcoef(oos_c['pre_mu'],  vc_all)[0,1]:.4f}")
    print(f"  Margin MAE -> Vegas Close: {np.mean(np.abs(y_all - vc_all)):.3f} | APEX T-15m: {np.mean(np.abs(y_all - oos_c['conf_mu'])):.3f} | APEX T-6h: {np.mean(np.abs(y_all - oos_c['pre_mu'])):.3f} | Close+APEX Stack: {np.mean(np.abs(y_all - oos_c['c_stack_mu'])):.3f}")
    tot_all = oos_c[oos_c["close_total"].notna()]
    print(f"  Totals MAE -> Vegas Close: {np.mean(np.abs(tot_all['total_pts'] - tot_all['close_total'])):.3f} | APEX Totals: {np.mean(np.abs(tot_all['total_pts'] - tot_all['pred_tot'])):.3f} | r(APEX, Close Tot): {np.corrcoef(tot_all['pred_tot'], tot_all['close_total'])[0,1]:.4f}")

    # Totals O/U ATS vs Close & Open
    ou_c = ats_stats(tot_all["total_pts"].values, tot_all["pred_tot"].values, -tot_all["close_total"].values, min_edge=2.0)
    tot_o = oos_o[oos_o["open_total"].notna()]
    ou_o = ats_stats(tot_o["total_pts"].values, tot_o["pred_tot"].values, -tot_o["open_total"].values, min_edge=2.0)
    print(f"  Totals O/U (>=2pt) -> vs Close: {ou_c} | vs Open: {ou_o}")

    print("\n" + "=" * 96)
    print("3. EDGE-BUCKET MONOTONICITY & SIGNIFICANCE (ATS & CLV)")
    print("=" * 96)
    buckets = [(0.0, 1.0), (1.0, 2.0), (2.0, 3.0), (3.0, 4.0), (4.0, 99.0), (2.0, 99.0)]
    print("  --- A. ALL 6 SEASONS vs. VEGAS CLOSING LINE (APEX T-15m Confirmed, n=6,920) ---")
    for lo, hi in buckets:
        lbl = f"{lo:.0f}-{hi:.0f}pt" if hi < 50 else f">={lo:.0f}pt"
        st = ats_stats(oos_c["margin"].values, oos_c["conf_mu"].values, oos_c["close_spread"].values, lo, hi)
        print(f"    {lbl:8s} | n={st['n']:4d} | ATS={st.get('ats_pct',0):5.2f}% | Units={st.get('units',0):+6.1f} | ROI={st.get('roi_pct',0):+6.2f}% | p(>50%)={st.get('p_vs_50',1):.4f} | p(>52.4%)={st.get('p_vs_vig',1):.4f}")

    print("  --- B. GENUINE MORNING-INJURY SEASONS 2025-27 vs. VEGAS OPENING LINE (APEX T-6h Pre-Tip, n=1,637) ---")
    for lo, hi in buckets:
        lbl = f"{lo:.0f}-{hi:.0f}pt" if hi < 50 else f">={lo:.0f}pt"
        st = ats_stats(oos_inj["margin"].values, oos_inj["pre_mu"].values, oos_inj["open_spread"].values, lo, hi)
        cl = clv_stats(oos_inj["pre_mu"].values, oos_inj["open_spread"].values, oos_inj["close_spread"].values, lo, hi)
        print(f"    {lbl:8s} | n={st['n']:4d} | ATS={st.get('ats_pct',0):5.2f}% | ROI={st.get('roi_pct',0):+6.2f}% | p(>50%)={st.get('p_vs_50',1):.4f} | p(>52.4%)={st.get('p_vs_vig',1):.4f} | CLV={cl.get('clv_mean',0):+.3f} (t={cl.get('t_stat',0):+.2f}, p={cl.get('p_val',1):.2e}, {cl.get('beat_close_pct','—')}%↑)")

    print("  --- C. GENUINE MORNING-INJURY SEASONS 2025-27 vs. VEGAS OPENING LINE (APEX Market-Anchored, n=1,637) ---")
    for lo, hi in [(0.5, 1.0), (1.0, 2.0), (2.0, 99.0), (1.5, 99.0)]:
        lbl = f"{lo:.1f}-{hi:.1f}pt" if hi < 50 else f">={lo:.1f}pt"
        st = ats_stats(oos_inj["margin"].values, oos_inj["mkt_mu"].values, oos_inj["open_spread"].values, lo, hi)
        cl = clv_stats(oos_inj["mkt_mu"].values, oos_inj["open_spread"].values, oos_inj["close_spread"].values, lo, hi)
        print(f"    {lbl:8s} | n={st['n']:4d} | ATS={st.get('ats_pct',0):5.2f}% | ROI={st.get('roi_pct',0):+6.2f}% | p(>50%)={st.get('p_vs_50',1):.4f} | p(>52.4%)={st.get('p_vs_vig',1):.4f} | CLV={cl.get('clv_mean',0):+.3f} (t={cl.get('t_stat',0):+.2f}, p={cl.get('p_val',1):.2e})")

    print("\n" + "=" * 96)
    print("4. CRITICAL ANTI-LEAKAGE CHECK: QUIET (NO-NEWS) GAMES VS. NEWS-MOVED GAMES (2025-27)")
    print("=" * 96)
    move_abs = np.abs(oos_inj["close_spread"].values - oos_inj["open_spread"].values)
    for tag, msk in [("QUIET GAMES (|Open-Close| <= 1.0 pt)", move_abs <= 1.0), ("NEWS-MOVED GAMES (|Open-Close| > 1.0 pt)", move_abs > 1.0)]:
        sub = oos_inj[msk]
        st_pre_o = ats_stats(sub["margin"].values, sub["pre_mu"].values, sub["open_spread"].values, 2.0)
        st_pre_c = ats_stats(sub["margin"].values, sub["pre_mu"].values, sub["close_spread"].values, 2.0)
        st_cnf_o = ats_stats(sub["margin"].values, sub["conf_mu"].values, sub["open_spread"].values, 2.0)
        st_cnf_c = ats_stats(sub["margin"].values, sub["conf_mu"].values, sub["close_spread"].values, 2.0)
        cl_pre = clv_stats(sub["pre_mu"].values, sub["open_spread"].values, sub["close_spread"].values, 2.0)
        print(f"  {tag} (n={len(sub)}):")
        print(f"    T-6h Pre-Tip  >=2pt -> vs Open: {st_pre_o['ats_pct']}% (n={st_pre_o['n']}, ROI {st_pre_o['roi_pct']:+.1f}%, p={st_pre_o['p_vs_50']:.4f}) | vs Close: {st_pre_c['ats_pct']}% (n={st_pre_c['n']}) | CLV {cl_pre.get('clv_mean',0):+.3f}")
        print(f"    T-15m Confirm >=2pt -> vs Open: {st_cnf_o['ats_pct']}% (n={st_cnf_o['n']}, ROI {st_cnf_o['roi_pct']:+.1f}%, p={st_cnf_o['p_vs_50']:.4f}) | vs Close: {st_cnf_c['ats_pct']}% (n={st_cnf_c['n']})")

    print("\n" + "=" * 96)
    print("5. REAL MONEYLINE ROI (DRAFTKINGS / ESPN BET 2025-27) & REGIME BREAKDOWN (6 SEASONS)")
    print("=" * 96)
    for lbl, p_col, h_col, a_col in [
        ("APEX T-6h Pre-Tip vs Open ML  (EV>=3%)", "pre_p", "open_hml", "open_aml"),
        ("APEX T-15m Conf   vs Open ML  (EV>=3%)", "conf_p", "open_hml", "open_aml"),
        ("APEX Mkt-Anchored vs Open ML  (EV>=2%)", "mkt_p", "open_hml", "open_aml"),
        ("APEX T-15m Conf   vs Close ML (EV>=3%)", "conf_p", "close_hml", "close_aml"),
    ]:
        ev_t = 0.02 if "2%" in lbl else 0.03
        res = ml_roi_stats(oos_inj["home_win"].values, oos_inj[p_col].values, oos_inj[h_col].values, oos_inj[a_col].values, min_ev=ev_t)
        print(f"  {lbl:42s} -> {res}")

    # Regime breakdown across ALL 6 seasons (vs Close) and 2025-27 (vs Open)
    oos_c["month"] = oos_c["game_date"].dt.month
    oos_inj["month"] = oos_inj["game_date"].dt.month
    print("\n  --- Calendar & Playoff Regimes (6-Season vs Close | 2025-27 T-6h vs Open, >=2pt) ---")
    for r_lbl, fn in [
        ("Early Season (Oct-Nov)", lambda d: (d["is_playoff"] == 0) & (d["month"].isin([10, 11]))),
        ("Mid Season   (Dec-Feb)", lambda d: (d["is_playoff"] == 0) & (d["month"].isin([12, 1, 2]))),
        ("Late / Tank  (Mar-Apr)", lambda d: (d["is_playoff"] == 0) & (d["month"].isin([3, 4]))),
        ("Playoffs     (Apr-Jun)", lambda d: d["is_playoff"] == 1),
    ]:
        sc = oos_c[fn(oos_c)]
        so = oos_inj[fn(oos_inj)]
        ac = ats_stats(sc["margin"].values, sc["conf_mu"].values, sc["close_spread"].values, 2.0)
        ao = ats_stats(so["margin"].values, so["pre_mu"].values, so["open_spread"].values, 2.0)
        cl = clv_stats(so["pre_mu"].values, so["open_spread"].values, so["close_spread"].values, 2.0)
        print(f"    {r_lbl:24s} | 6-Sea vs Close: {ac.get('ats_pct','—')}% (n={ac['n']:4d}) | 25-27 T-6h vs Open: {ao.get('ats_pct','—')}% (n={ao['n']:3d}, ROI {ao.get('roi_pct',0):+5.1f}%, CLV {cl.get('clv_mean',0):+.2f})")

    # Multi-sportsbook check on 2025-26
    print("\n" + "=" * 96)
    print("6. MULTI-SPORTSBOOK CROSS-CHECK ON 2025-26 (Odds API Consensus vs DraftKings vs ESPN BET)")
    print("=" * 96)
    con = duckdb.connect(str(APEX_DB), read_only=True)
    b26 = con.execute("SELECT game_id, provider, open_spread, close_spread FROM betting_lines WHERE season = 2026").df()
    s26 = oos[oos["season"] == 2026][["game_id", "margin", "pre_mu", "conf_mu"]].merge(b26, on="game_id", how="inner")
    for prov, grp in s26.groupby("provider"):
        ac = ats_stats(grp["margin"].values, grp["conf_mu"].values, grp["close_spread"].values, 2.0)
        ao = ats_stats(grp["margin"].values, grp["pre_mu"].values, grp["open_spread"].values, 2.0) if grp["open_spread"].notna().sum() > 20 else {"n": 0}
        cl = clv_stats(grp["pre_mu"].values, grp["open_spread"].values, grp["close_spread"].values, 2.0) if grp["open_spread"].notna().sum() > 20 else {"n": 0}
        r_v = float(np.corrcoef(grp["conf_mu"].values, -grp["close_spread"].values)[0, 1])
        print(f"  {prov:26s} | n={len(grp):4d} | r={r_v:.4f} | T-15m vs Close >=2pt: {ac.get('ats_pct','—')}% (n={ac['n']}) | T-6h vs Open >=2pt: {ao.get('ats_pct','—')}% (CLV {cl.get('clv_mean','—')})")

    # Live forward cross-check across Dec 3, 4, 5, 2026 live ESPN/DraftKings odds!
    print("\n" + "=" * 96)
    print("7. LIVE FORWARD CROSS-CHECK VS. REAL DEC 3-5, 2026 ESPN BET / DRAFTKINGS ODDS")
    print("=" * 96)
    with open(PROC / "apex_live_state.pkl", "rb") as fp:
        live = ps_mod._ApexUnpickler(fp).load()
    with open(PROC / "apex_models.pkl", "rb") as fp:
        models = ps_mod._ApexUnpickler(fp).load()
    abbr_to_ts = {ts.abbr: ts for ts in live["t_states"].values() if ts.last_season == 2027}

    live_pairs = []
    for dstr in ["2026-12-03", "2026-12-04", "2026-12-05"]:
        inj_map = ps_mod.load_live_injuries(con, target_date_str=dstr)
        live_odds = ps_mod.fetch_espn_live_odds(dstr)
        sched = con.execute("""
            SELECT a.nba_abbrev AS away, h.nba_abbrev AS home
            FROM schedule s
            JOIN team_seasons h ON s.home_team_id = h.team_id AND h.season = 2027
            JOIN team_seasons a ON s.away_team_id = a.team_id AND a.season = 2027
            WHERE s.season = 2027 AND CAST(s.game_date AS VARCHAR) = ?
        """, [dstr]).df()
        for r in sched.itertuples(index=False):
            mkt = live_odds.get((r.away, r.home))
            if not mkt or mkt.get("spread") is None:
                continue
            ht, at = abbr_to_ts.get(r.home), abbr_to_ts.get(r.away)
            if not ht or not at:
                continue
            res = ps_mod.predict_game_with_scenarios(ht, at, pd.Timestamp(dstr), live, models["conf"], inj_map, is_playoff=False)
            live_pairs.append({
                "date": dstr, "game": f"{r.away}@{r.home}",
                "apex_sp": res["home_spread"], "mkt_sp": mkt["spread"],
                "diff": round(res["home_spread"] - mkt["spread"], 1),
                "apex_tot": res["pred_total"], "mkt_tot": mkt.get("total"),
            })
    if live_pairs:
        ldf = pd.DataFrame(live_pairs)
        print(ldf.to_string(index=False))
        r_live = float(np.corrcoef(ldf["apex_sp"], ldf["mkt_sp"])[0, 1]) if len(ldf) > 2 else np.nan
        mae_live = float(np.mean(np.abs(ldf["apex_sp"] - ldf["mkt_sp"])))
        med_live = float(np.median(np.abs(ldf["apex_sp"] - ldf["mkt_sp"])))
        tot_ok = ldf["mkt_tot"].notna()
        mae_ltot = float(np.mean(np.abs(ldf.loc[tot_ok, "apex_tot"] - ldf.loc[tot_ok, "mkt_tot"]))) if tot_ok.sum() else np.nan
        print(f"  LIVE SLATE AGREEMENT (n={len(ldf)}): Pearson r = {r_live:.4f} | Mean |APEX - Mkt| = {mae_live:.2f} pts (Median {med_live:.2f} pts) | Totals MAE vs Mkt = {mae_ltot:.2f} pts")

    # Save structured JSON audit summary
    out_audit = {
        "seasons": season_rows,
        "pooled_n_close": int(len(oos_c)),
        "pooled_r_close": round(float(np.corrcoef(oos_c["conf_mu"], vc_all)[0, 1]), 4),
        "pooled_mae_close_diff": round(float(np.mean(np.abs(oos_c["conf_mu"] - vc_all))), 2),
        "live_slate": live_pairs,
    }
    (PROC / "apex_betting_cv_audit.json").write_text(json.dumps(out_audit, indent=2))
    con.close()


if __name__ == "__main__":
    main()
