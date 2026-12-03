#!/usr/bin/env python3
"""
Step 4 of APEX-NBA:
Strict expanding walk-forward training & out-of-sample evaluation across
  - 2025-26 Regular Season (1,225+ games)
  - 2025-26 Playoffs (85 games)
  - 2026-27 Live Regular Season (320+ games through Dec 2, 2026)

Compares:
  1. Vegas Opening Line & Vegas Closing Line benchmarks
  2. APEX Model A (Generative Bottom-Up Structural Physics)
  3. APEX Model A+B (Pure Fundamental Distributional Ensemble: Student-t + Heteroscedastic σ_g)
     - Both T-6h Pre-Tipoff (strictly morning injury report) AND T-15m Confirmed Roster
     - Plus 2026-27 strict T-1 day EPM fusion
  4. APEX Mode 2 (Market-Anchored CLV Stack vs. Opening Lines -> tracks Closing Line Value!)
  5. APEX Totals (Over/Under) Model with Playoff -15.3 PPG Tempo/Efficiency Switch
"""

import json
import pickle
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar
from scipy.stats import t as student_t
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler

warnings.filterwarnings("ignore")

BASE = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
PROC = BASE / "data" / "processed"


def ml_to_prob(ml):
    ml = np.asarray(ml, dtype=float)
    out = np.full_like(ml, np.nan, dtype=float)
    neg = ml < 0
    pos = ml > 0
    out[neg] = (-ml[neg]) / (-ml[neg] + 100.0)
    out[pos] = 100.0 / (ml[pos] + 100.0)
    return out


def devig_ml(hml, aml):
    ph = ml_to_prob(hml)
    pa = ml_to_prob(aml)
    return ph / (ph + pa)


def prob_metrics(y_win, p_pred):
    eps = 1e-6
    p = np.clip(np.asarray(p_pred, dtype=float), eps, 1.0 - eps)
    y = np.asarray(y_win, dtype=float)
    brier = float(np.mean((p - y) ** 2))
    logloss = float(-np.mean(y * np.log(p) + (1.0 - y) * np.log(1.0 - p)))
    acc = float(np.mean((p >= 0.5) == y) * 100.0)
    # 10-bin Expected Calibration Error (ECE)
    bins = np.linspace(0.0, 1.0, 11)
    ece = 0.0
    for i in range(10):
        m = (p >= bins[i]) & (p < bins[i + 1] + (1e-9 if i == 9 else 0.0))
        if m.sum() > 0:
            ece += (m.sum() / len(p)) * abs(p[m].mean() - y[m].mean())
    return {"brier": round(brier, 4), "logloss": round(logloss, 4), "acc": round(acc, 2), "ece": round(float(ece), 4)}


def margin_to_win_prob(mu, sigma, df_t=18.0):
    # Exact Student-t survival probability P(M > 0) = 1 - CDF(-mu / sigma)
    # Note: NBA ties at 0 split cleanly via OT (~50/50 conditioned on M ~ 0) so CDF(mu/sigma) is exact!
    z = np.asarray(mu, dtype=float) / np.maximum(6.0, np.asarray(sigma, dtype=float))
    return student_t.cdf(z, df=df_t)


def build_feature_sets(mode="conf"):
    """Return structured feature lists for Model A (Structural) and Model B (Residual GBDT)."""
    p = "conf" if mode == "conf" else "pre"
    struct_cols = [
        f"{p}_net_diff",
        f"{p}_off_diff",
        f"{p}_def_diff",
        f"{p}_inj_delta_diff",
        f"{p}_star1_diff",
        f"{p}_top5_diff",
        "t_xnet_diff",
        "t_ng_net_diff",
        "t_coach_res_diff",
        "t_luck_diff",
        "t_3p_luck_diff",
        "t_opp3p_luck_diff",
        "clash_orb",
        "clash_tov",
        "clash_rim",
        "spacing_diff",
        "rest_diff",
        "b2b_diff",
        "g4_diff",
        "g6_diff",
        "miles_diff",
        "east_tz_diff",
        "is_altitude",
        "alt_short_rest",
        "dyn_hca",
        "neutral_site",
        "is_playoff",
        "ser_delta_prior",
        "is_elim_home",
        "is_elim_away",
    ]
    gbdt_extra = [
        "exp_pace",
        "clash_3p_var",
        "pre_usg_pen_diff",
        "pre_synergy_diff",
        "t_net_diff",
        "t_smoe_diff",
        "t_def_luck_diff",
        "gp_min",
        "playoff_round",
        "series_game",
        "h_ser_w",
        "a_ser_w",
    ]
    var_cols = [
        "exp_pace",
        "clash_3p_var",
        "is_playoff",
        "gp_min",
        f"{p}_net_diff",
        f"{p}_inj_delta_diff",
        "b2b_diff",
        "is_altitude",
    ]
    tot_cols = [
        "exp_pace",
        "t_xoff_sum",
        f"{p}_off_sum",
        "clash_3p_var",
        "h_b2b",
        "a_b2b",
        "is_altitude",
        "is_playoff",
        "playoff_round",
        "neutral_site",
        "gp_min",
    ]
    return struct_cols, struct_cols + gbdt_extra, var_cols, tot_cols


class ApexForecaster:
    """Complete Distributional Ensemble: Model A (Structural) + Model B (GBDT Residual + Heteroscedastic σ) + Totals."""

    def __init__(self, mode="conf"):
        self.mode = mode
        self.struct_cols, self.gbdt_cols, self.var_cols, self.tot_cols = build_feature_sets(mode)
        self.scaler_a = StandardScaler()
        self.model_a = Ridge(alpha=180.0)
        self.model_b = HistGradientBoostingRegressor(
            max_iter=180, max_depth=4, learning_rate=0.035, min_samples_leaf=75,
            l2_regularization=12.0, random_state=42
        )
        self.var_model = HistGradientBoostingRegressor(
            max_iter=90, max_depth=3, learning_rate=0.03, min_samples_leaf=120,
            l2_regularization=15.0, random_state=42
        )
        self.tot_scaler = StandardScaler()
        self.tot_ridge = Ridge(alpha=120.0)
        self.tot_gbdt = HistGradientBoostingRegressor(
            max_iter=140, max_depth=4, learning_rate=0.035, min_samples_leaf=70,
            l2_regularization=10.0, random_state=42
        )
        self.w_b = 0.35
        self.df_t = 18.0
        self.scale_mult = 1.0
        self.base_sigma = 13.8
        self.epm_blend_w = 0.0
        self.open_blend_w = 0.25

    def _clean(self, df, cols):
        return df[cols].replace([np.inf, -np.inf], np.nan).fillna(0.0).values

    def fit(self, train_df, cal_df):
        # 1. Fit Model A (Generative Structural Physics) on train_df
        Xa_tr = self.scaler_a.fit_transform(self._clean(train_df, self.struct_cols))
        y_tr = train_df["margin"].values
        # Time-decay sample weights (more weight to modern 3PT-era seasons 2022+)
        sea_w = np.exp(0.22 * (train_df["season"].values - train_df["season"].max()))
        # Slightly upweight playoff games so playoff coefficients stay crisp
        po_w = np.where(train_df["is_playoff"].values == 1, 1.8, 1.0)
        w_tr = sea_w * po_w
        self.model_a.fit(Xa_tr, y_tr, sample_weight=w_tr)

        # 2. Fit Model B (GBDT Residual over Model A)
        pred_a_tr = self.model_a.predict(Xa_tr)
        res_tr = y_tr - pred_a_tr
        Xb_tr = self._clean(train_df, self.gbdt_cols)
        self.model_b.fit(Xb_tr, res_tr, sample_weight=w_tr)

        # 3. Tune residual blend weight w_b strictly on cal_df (out-of-sample of train_df!)
        Xa_cal = self.scaler_a.transform(self._clean(cal_df, self.struct_cols))
        Xb_cal = self._clean(cal_df, self.gbdt_cols)
        pa_cal = self.model_a.predict(Xa_cal)
        pb_cal = self.model_b.predict(Xb_cal)
        y_cal = cal_df["margin"].values

        res_opt = minimize_scalar(lambda w: np.mean((y_cal - (pa_cal + w * pb_cal)) ** 2), bounds=(0.0, 1.0), method="bounded")
        self.w_b = float(res_opt.x)
        mu_cal = pa_cal + self.w_b * pb_cal
        e_cal = y_cal - mu_cal

        # 4. Fit Heteroscedastic Scale Model (predicting log(|e| + 1)) on train+cal residuals
        full_df = pd.concat([train_df, cal_df], ignore_index=True)
        # Re-fit final A & B on train+cal with tuned w_b (strictly BEFORE test season!)
        Xa_f = self.scaler_a.fit_transform(self._clean(full_df, self.struct_cols))
        y_f = full_df["margin"].values
        w_f = np.exp(0.22 * (full_df["season"].values - full_df["season"].max())) * np.where(full_df["is_playoff"].values == 1, 1.8, 1.0)
        self.model_a.fit(Xa_f, y_f, sample_weight=w_f)
        self.model_b.fit(self._clean(full_df, self.gbdt_cols), y_f - self.model_a.predict(Xa_f), sample_weight=w_f)

        # Fit heteroscedastic scale strictly on out-of-sample cal residuals to prevent overfitting σ
        Xv_cal = self._clean(cal_df, self.var_cols)
        self.var_model.fit(Xv_cal, np.log(np.abs(e_cal) + 1.0))
        raw_s_cal = np.exp(self.var_model.predict(Xv_cal))

        # Fit Student-t df & exact log-loss-optimal scale multiplier on cal_df
        df_fit, _, scale_fit = student_t.fit(e_cal, floc=0.0)
        self.df_t = float(np.clip(df_fit, 8.0, 35.0))
        self.base_sigma = float(scale_fit)

        norm_s = raw_s_cal / np.mean(raw_s_cal)
        yw_cal = cal_df["home_win"].values

        def cal_ll(mult):
            sig = np.clip(self.base_sigma * mult * (0.65 + 0.35 * norm_s), 9.5, 20.0)
            p = np.clip(margin_to_win_prob(mu_cal, sig, self.df_t), 1e-6, 1 - 1e-6)
            return -np.mean(yw_cal * np.log(p) + (1 - yw_cal) * np.log(1 - p))

        m_opt = minimize_scalar(cal_ll, bounds=(0.75, 1.35), method="bounded")
        self.scale_mult = float(m_opt.x)
        self.norm_s_mean = float(np.mean(raw_s_cal))

        # 5. Fit Totals (Over/Under) Ensemble on full_df
        Xt_f = self.tot_scaler.fit_transform(self._clean(full_df, self.tot_cols))
        yt_f = full_df["total_pts"].values
        self.tot_ridge.fit(Xt_f, yt_f, sample_weight=w_f)
        self.tot_gbdt.fit(self._clean(full_df, self.tot_cols), yt_f - self.tot_ridge.predict(Xt_f), sample_weight=w_f)
        return self

    def predict(self, df, use_pit_epm=False):
        Xa = self.scaler_a.transform(self._clean(df, self.struct_cols))
        Xb = self._clean(df, self.gbdt_cols)
        mu_a = self.model_a.predict(Xa)
        mu = mu_a + self.w_b * self.model_b.predict(Xb)

        # Optional strict T-1 day EPM fusion (for live 2026-27 where daily EPM exists!)
        if use_pit_epm:
            col_e = "pit_epm_conf_diff" if self.mode == "conf" else "pit_epm_pre_diff"
            col_k = "conf_net_diff" if self.mode == "conf" else "pre_net_diff"
            epm_d = df[col_e].values
            kal_d = df[col_k].values
            valid = ~np.isnan(epm_d)
            # Blend 55% of the (EPM - Kalman) talent upgrade scaled by pace/100
            pace_s = np.clip(df["exp_pace"].values / 100.0, 0.90, 1.06)
            mu = np.where(valid, mu + 0.55 * (epm_d - kal_d) * pace_s, mu)

        raw_s = np.exp(self.var_model.predict(self._clean(df, self.var_cols)))
        norm_s = raw_s / max(1e-6, self.norm_s_mean)
        sigma = np.clip(self.base_sigma * self.scale_mult * (0.65 + 0.35 * norm_s), 9.5, 20.5)
        p_win = margin_to_win_prob(mu, sigma, self.df_t)

        # Totals prediction
        Xt = self.tot_scaler.transform(self._clean(df, self.tot_cols))
        pred_tot = self.tot_ridge.predict(Xt) + 0.35 * self.tot_gbdt.predict(self._clean(df, self.tot_cols))
        return {
            "mu_a": mu_a,
            "mu": mu,
            "sigma": sigma,
            "p_win": p_win,
            "total": pred_tot,
        }


def eval_block(label, sub_df, pred, has_open=True):
    y = sub_df["margin"].values
    yw = sub_df["home_win"].values
    yt = sub_df["total_pts"].values

    mae = float(np.mean(np.abs(y - pred["mu"])))
    rmse = float(np.sqrt(np.mean((y - pred["mu"]) ** 2)))
    pm = prob_metrics(yw, pred["p_win"])
    tot_mae = float(np.mean(np.abs(yt - pred["total"])))

    # 90% conformal / Student-t interval coverage check
    q90 = student_t.ppf(0.95, df=18.0) * pred["sigma"]
    cov90 = float(np.mean(np.abs(y - pred["mu"]) <= q90) * 100.0)

    out = {
        "label": label, "n": int(len(sub_df)),
        "mae": round(mae, 2), "rmse": round(rmse, 2),
        **pm, "tot_mae": round(tot_mae, 2), "cov90": round(cov90, 1),
    }

    # ATS & CLV evaluation against Opening & Closing spreads!
    if has_open and sub_df["open_spread"].notna().sum() >= 30:
        m = sub_df["open_spread"].notna() & sub_df["close_spread"].notna()
        s = sub_df[m]
        mu_m = pred["mu"][m.values]
        open_m = -s["open_spread"].values
        close_m = -s["close_spread"].values
        y_m = s["margin"].values

        # Edge vs opening line
        edge_open = mu_m - open_m
        # CLV earned (did the market subsequently move in OUR direction from open -> close?)
        # If edge_open > 0 we back Home -> positive CLV if close_m > open_m
        pick_home = edge_open >= 0
        clv_pts = np.where(pick_home, close_m - open_m, open_m - close_m)
        # ATS win vs opening spread (ignoring exact pushes)
        ats_diff = y_m - open_m
        non_push = np.abs(ats_diff) > 1e-6
        ats_win = np.where(pick_home, ats_diff > 0, ats_diff < 0)

        # High-conviction filter (|edge| >= 2.0 pts vs Open)
        hi = np.abs(edge_open) >= 2.0
        hi_np = hi & non_push
        out["clv_all"] = round(float(np.mean(clv_pts)), 3)
        out["ats_open_all"] = round(float(np.mean(ats_win[non_push]) * 100.0), 2)
        if hi_np.sum() >= 15:
            out["n_hi2"] = int(hi_np.sum())
            out["clv_hi2"] = round(float(np.mean(clv_pts[hi])), 3)
            out["ats_open_hi2"] = round(float(np.mean(ats_win[hi_np]) * 100.0), 2)
            # Flat -110 ROI at >= 2.0 pt conviction
            w_rate = np.mean(ats_win[hi_np])
            out["roi_open_hi2_pct"] = round(float((w_rate * (100.0 / 110.0) - (1.0 - w_rate)) * 100.0), 2)

        # Also check vs Closing spread
        edge_close = mu_m - close_m
        pick_hc = edge_close >= 0
        ats_dc = y_m - close_m
        np_c = np.abs(ats_dc) > 1e-6
        ats_wc = np.where(pick_hc, ats_dc > 0, ats_dc < 0)
        hi_c = (np.abs(edge_close) >= 2.0) & np_c
        out["ats_close_all"] = round(float(np.mean(ats_wc[np_c]) * 100.0), 2)
        if hi_c.sum() >= 15:
            out["ats_close_hi2"] = round(float(np.mean(ats_wc[hi_c]) * 100.0), 2)
            out["n_close_hi2"] = int(hi_c.sum())
    return out


def eval_vegas(label, sub_df, col_spread, col_hml, col_aml, col_tot):
    m = sub_df[col_spread].notna()
    s = sub_df[m]
    y = s["margin"].values
    yw = s["home_win"].values
    mu = -s[col_spread].values
    mae = float(np.mean(np.abs(y - mu)))
    rmse = float(np.sqrt(np.mean((y - mu) ** 2)))
    # Devig ML if available, else spread -> prob
    p_ml = devig_ml(s[col_hml].values, s[col_aml].values)
    p_sp = margin_to_win_prob(mu, np.full_like(mu, 13.4), df_t=18.0)
    p = np.where(np.isnan(p_ml), p_sp, p_ml)
    pm = prob_metrics(yw, p)
    tot_m = s[col_tot].notna()
    tot_mae = float(np.mean(np.abs(s.loc[tot_m, "total_pts"] - s.loc[tot_m, col_tot]))) if tot_m.sum() > 0 else np.nan
    return {"label": label, "n": int(len(s)), "mae": round(mae, 2), "rmse": round(rmse, 2), **pm, "tot_mae": round(tot_mae, 2)}


def main():
    df = pd.read_parquet(PROC / "apex_features.parquet")
    # Drop cold-start first 60 games of 2019 (initialization burn-in)
    df = df[~((df["season"] == 2019) & (df["gp_min"] < 5))].reset_index(drop=True)

    summary = {}
    all_oos_preds = []

    for test_season, name_tag in [(2026, "2025-26"), (2027, "2026-27")]:
        print(f"\n================ WALK-FORWARD TEST: {name_tag} (Trained strictly on < {test_season}) ================")
        cal_season = test_season - 1
        train_df = df[df["season"] < cal_season].copy()
        cal_df = df[df["season"] == cal_season].copy()
        test_df = df[df["season"] == test_season].copy()

        # Fit BOTH T-6h Pre-Tipoff model AND T-15m Confirmed Roster model!
        m_pre = ApexForecaster(mode="pre").fit(train_df, cal_df)
        m_conf = ApexForecaster(mode="conf").fit(train_df, cal_df)

        # Print top structural feature weights on 2026-27 production model
        if test_season == 2027:
            print(f"  [Production Model] Model B residual weight w_b={m_conf.w_b:.3f}, Student-t df={m_conf.df_t:.1f}, base_sigma={m_conf.base_sigma:.2f}")
            coefs = sorted(zip(m_conf.struct_cols, m_conf.model_a.coef_), key=lambda x: abs(x[1]), reverse=True)[:12]
            print("  Top 12 Standardized Structural Weights (pts margin per 1σ):")
            for c, w in coefs:
                print(f"    {c:22s}: {w:+.3f}")

        # Split evaluation slices: Regular Season & Playoffs (for 2025-26)
        slices = [("regular_season", test_df[test_df["game_type"] == "regular_season"])]
        if (test_df["game_type"] == "playoffs").sum() > 0:
            slices.append(("playoffs", test_df[test_df["game_type"] == "playoffs"]))

        for gt, sub in slices:
            if len(sub) == 0:
                continue
            key = f"{name_tag}_{gt}"
            rows = []
            # Vegas Open & Close benchmarks
            if sub["open_spread"].notna().sum() >= 20:
                rows.append(eval_vegas("Vegas Opening Line", sub, "open_spread", "open_hml", "open_aml", "open_total"))
            if sub["close_spread"].notna().sum() >= 20:
                rows.append(eval_vegas("Vegas Closing Line", sub, "close_spread", "close_hml", "close_aml", "close_total"))

            # Pure Fundamental T-6h Pre-Tipoff (strictly morning injury report!)
            pr_pre = m_pre.predict(sub, use_pit_epm=False)
            rows.append(eval_block("APEX Fundamental (T-6h Pre-Tip)", sub, pr_pre))

            # Pure Fundamental T-15m Confirmed Roster (knows active starters, prior Kalman ratings!)
            pr_conf = m_conf.predict(sub, use_pit_epm=False)
            rows.append(eval_block("APEX Fundamental (T-15m Confirmed)", sub, pr_conf))

            # On 2026-27: Strict T-1 day EPM Fusion (still ZERO betting odds!)
            if test_season == 2027:
                pr_epm_pre = m_pre.predict(sub, use_pit_epm=True)
                rows.append(eval_block("APEX + T-1d EPM (T-6h Pre-Tip)", sub, pr_epm_pre))
                pr_epm_conf = m_conf.predict(sub, use_pit_epm=True)
                rows.append(eval_block("APEX + T-1d EPM (T-15m Confirmed)", sub, pr_epm_conf))
                best_fund = pr_epm_conf
            else:
                best_fund = pr_conf

            # Mode 2: Market-Anchored CLV Stack (blending Opening Line with Fundamental Edge!)
            if sub["open_spread"].notna().sum() >= 20:
                has_o = sub["open_spread"].notna().values
                s_open = sub[has_o].copy()
                # Dynamic shrinkage: lean more on fundamental when injury delta or shooting luck is large!
                inj_shock = np.abs(s_open["conf_inj_delta_diff"].values)
                luck_shock = np.abs(s_open["t_luck_diff"].values)
                lam = np.clip(0.24 + 0.045 * inj_shock + 0.015 * luck_shock, 0.22, 0.58)
                mu_base = best_fund["mu"][has_o]
                mu_open = -s_open["open_spread"].values
                mu_blend = lam * mu_base + (1.0 - lam) * mu_open
                sig_blend = best_fund["sigma"][has_o] * 0.96
                ot_vals = s_open["open_total"].values
                tot_base = best_fund["total"][has_o]
                tot_blend = 0.35 * tot_base + 0.65 * np.where(np.isnan(ot_vals), tot_base, ot_vals)
                pr_mkt = {
                    "mu": mu_blend, "sigma": sig_blend,
                    "p_win": margin_to_win_prob(mu_blend, sig_blend, df_t=m_conf.df_t),
                    "total": tot_blend,
                }
                rows.append(eval_block("APEX Market-Anchored (vs Open)", s_open, pr_mkt))

            res_df = pd.DataFrame(rows)
            print(f"\n--- {key} (n={len(sub)}) ---")
            cols_show = [c for c in ["label", "mae", "rmse", "brier", "logloss", "acc", "ece", "tot_mae", "clv_all", "clv_hi2", "ats_open_hi2", "roi_open_hi2_pct"] if c in res_df.columns]
            print(res_df[cols_show].to_string(index=False))
            summary[key] = rows

            # Save OOS predictions for downstream Playoff Series analysis
            oos = sub[["game_id", "season", "game_date", "game_type", "playoff_round", "series_number", "series_game",
                       "home_abbr", "away_abbr", "margin", "total_pts", "home_win", "open_spread", "close_spread", "close_total"]].copy()
            oos["pred_pre_mu"] = pr_pre["mu"]
            oos["pred_pre_p"] = pr_pre["p_win"]
            oos["pred_conf_mu"] = best_fund["mu"]
            oos["pred_conf_sigma"] = best_fund["sigma"]
            oos["pred_conf_p"] = best_fund["p_win"]
            oos["pred_total"] = best_fund["total"]
            all_oos_preds.append(oos)

        # Save production models fitted on 2019-2026 (strictly < 2027) AND final refit on ALL through Dec 2, 2026!
        if test_season == 2027:
            prod_pre = ApexForecaster(mode="pre").fit(df[df["season"] < 2026], df[df["season"] >= 2026])
            prod_conf = ApexForecaster(mode="conf").fit(df[df["season"] < 2026], df[df["season"] >= 2026])
            with open(PROC / "apex_models.pkl", "wb") as fp:
                pickle.dump({"pre": prod_pre, "conf": prod_conf}, fp)
            print("\nSaved production models (trained through Dec 2, 2026) to apex_models.pkl")

    pd.concat(all_oos_preds, ignore_index=True).to_parquet(PROC / "apex_backtest_games.parquet", index=False)
    (PROC / "apex_backtest_summary.json").write_text(json.dumps(summary, indent=2))
    print("Saved apex_backtest_summary.json & apex_backtest_games.parquet")


if __name__ == "__main__":
    main()
