#!/usr/bin/env python3
"""
Step 6 of APEX-NBA: Live Pre-Tipoff Game & Playoff Series Forecaster CLI.
Usage:
  python predict_slate.py --dates 2026-12-03 2026-12-04
  python predict_slate.py --series SAS BOS
  python predict_slate.py --series BOS PHI

Features:
  - Uses frozen Dec 3, 2026 Kalman + Dec 3 predictive EPM states + trained
    2019-2026 production models (`apex_models.pkl`).
  - Pulls latest Dec 3, 2026 ESPN injury designations (`espn_injuries`) AND
    live ESPN public scoreboard odds (spreads/totals) for upcoming slates.
  - Performs exact 2^q scenario mixing over Questionable/Doubtful rotation
    players so bimodal star-availability risk is priced accurately.
  - Prints full driver decomposition (Talent, Injury Delta, Process/Luck Fade,
    Rest/Travel/Altitude, Dynamic HCA), 90% Student-t intervals, predicted
    scores, and live market edge.
"""

import argparse
import itertools
import json
import math
import pickle
import sys
from pathlib import Path

import duckdb
import numpy as np
import pandas as pd
import requests
from scipy.stats import t as student_t

sys.path.insert(0, str(Path(__file__).resolve().parent))
import train_and_backtest as tb  # noqa: E402
from feature_pipeline import (  # noqa: E402
    PlayerState, TeamState, STATUS_PLAY_PROB, haversine_miles, norm_name, solve_240_minutes,
)
from playoff_simulator import sim_7game_series_exact  # noqa: E402

# Allow unpickling classes saved from __main__ in train_and_backtest.py / feature_pipeline.py
class _ApexUnpickler(pickle.Unpickler):
    def find_class(self, module, name):
        if name == "ApexForecaster":
            return tb.ApexForecaster
        if name == "PlayerState":
            return PlayerState
        if name == "TeamState":
            return TeamState
        return super().find_class(module, name)


BASE = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
APEX_DB = BASE / "data" / "lakehouse" / "apex_forecast.duckdb"
PROC = BASE / "data" / "processed"

ESPN_ABBR_FIX = {"GS": "GSW", "NO": "NOP", "NY": "NYK", "SA": "SAS", "UTAH": "UTA", "WSH": "WAS"}


def fetch_espn_live_odds(date_str: str):
    """Fetch live public DraftKings/ESPN Bet spread & total for date_str (YYYY-MM-DD)."""
    ymd = date_str.replace("-", "")
    url = f"https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates={ymd}"
    odds_map = {}
    try:
        r = requests.get(url, timeout=8)
        if r.status_code != 200:
            return odds_map
        data = r.json()
        for ev in data.get("events", []):
            comps = ev.get("competitions", [])
            if not comps:
                continue
            c = comps[0]
            home_ab = away_ab = None
            for tm in c.get("competitors", []):
                ab = tm.get("team", {}).get("abbreviation", "")
                ab = ESPN_ABBR_FIX.get(ab, ab)
                if tm.get("homeAway") == "home":
                    home_ab = ab
                else:
                    away_ab = ab
            odds_list = c.get("odds", [])
            spread = total = None
            details = ""
            if odds_list:
                o0 = odds_list[0]
                details = o0.get("details", "")
                total = o0.get("overUnder")
                if o0.get("spread") is not None:
                    # ESPN spread convention: negative if home favored; check details string to be 100% certain
                    sp = float(o0["spread"])
                    if details and away_ab and details.startswith(away_ab) and sp < 0:
                        sp = -sp
                    spread = sp
            if home_ab and away_ab:
                odds_map[(away_ab, home_ab)] = {"spread": spread, "total": total, "details": details}
    except Exception:
        pass
    return odds_map


def load_live_injuries(con, target_date_str=None):
    """Load latest Dec 3, 2026 ESPN injury designations per player_id (weekday-aware for GTD carryover)."""
    df = con.execute("""
        WITH ranked AS (
            SELECT CAST(player_id AS VARCHAR) AS pid, CAST(team_id AS VARCHAR) AS tid,
                   LOWER(TRIM(COALESCE(status, ''))) AS st_low,
                   UPPER(TRIM(COALESCE(fantasy_status, ''))) AS f_st,
                   injury_type, location, short_comment,
                   ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY fetched_at DESC) AS rn
            FROM espn_injuries
            WHERE season = 2027 AND as_of_date = (SELECT MAX(as_of_date) FROM espn_injuries WHERE season = 2027)
        )
        SELECT pid, tid, st_low, f_st, injury_type, location, short_comment
        FROM ranked WHERE rn = 1
    """).df()
    target_day = pd.Timestamp(target_date_str).day_name().lower() if target_date_str else ""
    weekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    other_days = [d for d in weekdays if d != target_day]
    smap = {
        "out": "Out", "suspension": "Out", "ofs": "Out",
        "doubtful": "Doubtful",
        "day_to_day": "Questionable", "day-to-day": "Questionable", "questionable": "Questionable", "gtd": "Questionable",
        "probable": "Probable",
    }
    out = {}
    for r in df.itertuples(index=False):
        cmt = str(r.short_comment or "").lower()
        if "is available" in cmt or "will play" in cmt or "not on the injury report" in cmt:
            continue
        is_long_term = any(k in cmt for k in ("weeks", "months", "season", "surgery", "torn", "fracture", "indefinitely"))
        mentions_prior_day = target_day and any(d in cmt for d in other_days) and (target_day not in cmt)

        if r.f_st in ("OFS", "OUT") or is_long_term:
            st = "Out"
        elif r.f_st == "GTD" and mentions_prior_day:
            # Ruled out for an earlier game (e.g., Wednesday) — still Questionable (GTD) for target_day!
            st = "Questionable"
        else:
            st = smap.get(r.st_low, "Questionable")
            if st == "Questionable" and "probable" in cmt:
                st = "Probable"
            elif st == "Questionable" and "doubtful" in cmt:
                st = "Doubtful"
            elif st == "Questionable" and not mentions_prior_day and ("ruled out" in cmt or "will not play" in cmt or "won't play" in cmt):
                st = "Out"
        out[r.pid] = {"status": st, "raw": r.st_low, "desc": f"{r.injury_type or ''} {r.location or ''}".strip()}
    return out


def build_single_game_row(ht, at, h_rot, a_rot, h_hlth, a_hlth, gdate, arenas, venue_hca, is_playoff=False, neutral_site=False):
    h_abbr, a_abbr = ht.abbr, at.abbr
    game_arena = h_abbr

    def sched(ts):
        if ts.last_game_date is None:
            return 4, 0, 0, 0, 0.0, 0.0
        rest = min(5, max(1, (gdate - ts.last_game_date).days))
        g4 = sum(1 for d in ts.recent_dates if 0 < (gdate - d).days <= 3)
        g6 = sum(1 for d in ts.recent_dates if 0 < (gdate - d).days <= 5)
        pa, ca = arenas.get(ts.last_arena_abbr), arenas.get(game_arena)
        if pa and ca:
            leg = haversine_miles(pa["lat"], pa["lon"], ca["lat"], ca["lon"])
            etz = max(0.0, float(ca["tz_offset"] - pa["tz_offset"]))
        else:
            leg, etz = 0.0, 0.0
        miles = (leg + sum(m for d, m in zip(ts.recent_dates, ts.recent_miles) if 0 < (gdate - d).days <= 6)) / 1000.0
        return rest, int(rest == 1), g4, g6, miles, etz

    h_rest, h_b2b, h_g4, h_g6, h_miles, h_etz = sched(ht)
    a_rest, a_b2b, a_g4, a_g6, a_miles, a_etz = sched(at)
    if is_playoff:
        h_rest = a_rest = 2
        h_b2b = a_b2b = h_g4 = a_g4 = h_g6 = a_g6 = 0
        h_miles = a_miles = h_etz = a_etz = 0.0

    arena_info = arenas.get(game_arena, {"elevation_ft": 300})
    is_alt = 1 if (not neutral_site and arena_info["elevation_ft"] >= 4000) else 0
    alt_sr = is_alt * (1 if a_rest <= 1 else 0)
    dyn_hca = 0.0 if neutral_site else venue_hca.get(h_abbr, 1.65)

    exp_pace = (min(ht.pace_ewma, at.pace_ewma) + 0.35 * abs(ht.pace_ewma - at.pace_ewma) - 2.6) if is_playoff else (
        99.4 + 0.52 * (ht.pace_ewma - 99.4) + 0.48 * (at.pace_ewma - 99.4) - 0.55 * (h_b2b + a_b2b)
    )
    clash_orb = (ht.orb_pct_ewma - at.drb_pct_ewma + 0.5) - (at.orb_pct_ewma - ht.drb_pct_ewma + 0.5)
    clash_tov = (at.tov_pct_ewma * ht.stl_rate_ewma) - (ht.tov_pct_ewma * at.stl_rate_ewma)
    clash_3p_var = (ht.par3_ewma + at.par3_ewma) * 0.5
    clash_rim = (ht.rim_rate_ewma * (0.06 - at.blk_rate_ewma)) - (at.rim_rate_ewma * (0.06 - ht.blk_rate_ewma))

    row = {
        "is_playoff": int(is_playoff), "playoff_round": 2 if is_playoff else 0, "series_game": 1 if is_playoff else 0,
        "neutral_site": int(neutral_site),
        "conf_net_diff": h_rot["net"] - a_rot["net"],
        "conf_off_diff": h_rot["off"] - a_rot["off"],
        "conf_def_diff": h_rot["def"] - a_rot["def"],
        "conf_off_sum": h_rot["off"] + a_rot["off"] - h_rot["def"] - a_rot["def"],
        "conf_inj_delta_diff": (h_rot["net"] - h_hlth["net"]) - (a_rot["net"] - a_hlth["net"]),
        "conf_star1_diff": h_rot["star1_net"] - a_rot["star1_net"],
        "conf_top5_diff": h_rot["top5_net"] - a_rot["top5_net"],
        "pre_net_diff": h_rot["net"] - a_rot["net"],
        "pre_off_diff": h_rot["off"] - a_rot["off"],
        "pre_def_diff": h_rot["def"] - a_rot["def"],
        "pre_off_sum": h_rot["off"] + a_rot["off"] - h_rot["def"] - a_rot["def"],
        "pre_inj_delta_diff": (h_rot["net"] - h_hlth["net"]) - (a_rot["net"] - a_hlth["net"]),
        "pre_star1_diff": h_rot["star1_net"] - a_rot["star1_net"],
        "pre_top5_diff": h_rot["top5_net"] - a_rot["top5_net"],
        "pre_usg_pen_diff": a_rot["usg_pen"] - h_rot["usg_pen"],
        "pre_synergy_diff": a_rot["creator_pen"] - h_rot["creator_pen"],
        "pit_epm_conf_diff": h_rot["epm_net"] - a_rot["epm_net"],
        "pit_epm_pre_diff": h_rot["epm_net"] - a_rot["epm_net"],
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
        "exp_pace": exp_pace, "clash_orb": clash_orb, "clash_tov": clash_tov,
        "clash_3p_var": clash_3p_var, "clash_rim": clash_rim,
        "spacing_diff": h_rot["spacing"] - a_rot["spacing"],
        "rest_diff": h_rest - a_rest, "h_b2b": h_b2b, "a_b2b": a_b2b, "b2b_diff": a_b2b - h_b2b,
        "g4_diff": a_g4 - h_g4, "g6_diff": a_g6 - h_g6,
        "miles_diff": a_miles - h_miles, "east_tz_diff": a_etz - h_etz,
        "is_altitude": is_alt, "alt_short_rest": alt_sr, "dyn_hca": dyn_hca,
        "gp_min": min(ht.gp_season, at.gp_season),
        "h_ser_w": 0, "a_ser_w": 0, "ser_delta_prior": 0.0, "is_elim_home": 0, "is_elim_away": 0,
    }
    return pd.DataFrame([row]), {"h_rest": h_rest, "a_rest": a_rest, "h_b2b": h_b2b, "a_b2b": a_b2b, "dyn_hca": dyn_hca, "exp_pace": exp_pace}


def predict_game_with_scenarios(ht, at, gdate, live, model_conf, inj_map, is_playoff=False):
    p_states = live["p_states"]
    latest_epm = live["latest_epm"]
    arenas = live["arenas"]
    venue_hca = live["venue_hca"]

    def get_roster(ts):
        base = []
        uncertain = []
        out_list = []
        for pid in ts.roster_ids:
            ps = p_states.get(pid)
            if not ps or ps.last_team != ts.tid:
                continue
            bmin = ps.expected_min()
            ij = inj_map.get(pid)
            if ij is None:
                prob = 1.0
            else:
                prob = STATUS_PLAY_PROB.get((is_playoff, ij["status"]), 0.75)
                if ij["status"] in ("Out", "Doubtful") and bmin >= 14:
                    out_list.append(f"{ps.name.split()[-1]} ({ij['status']})")
                elif ij["status"] == "Questionable" and bmin >= 18:
                    uncertain.append((pid, ps.name, prob, bmin))
            base.append((ps, prob, bmin))
        return base, uncertain, out_list

    h_base, h_unc, h_out = get_roster(ht)
    a_base, a_unc, a_out = get_roster(at)

    h_hlth = solve_240_minutes([(ps, 1.0, bm) for ps, _, bm in h_base], is_playoff=is_playoff, pit_epm_map=latest_epm)
    a_hlth = solve_240_minutes([(ps, 1.0, bm) for ps, _, bm in a_base], is_playoff=is_playoff, pit_epm_map=latest_epm)

    # Exact 2^q Scenario Mixing over up to 4 highest-impact Questionable rotation players!
    all_unc = [("H", u) for u in h_unc] + [("A", u) for u in a_unc]
    all_unc.sort(key=lambda x: x[1][3], reverse=True)
    top_unc = all_unc[:4]

    if not top_unc:
        h_rot = solve_240_minutes(h_base, is_playoff=is_playoff, pit_epm_map=latest_epm)
        a_rot = solve_240_minutes(a_base, is_playoff=is_playoff, pit_epm_map=latest_epm)
        df1, ctx = build_single_game_row(ht, at, h_rot, a_rot, h_hlth, a_hlth, gdate, arenas, venue_hca, is_playoff=is_playoff)
        pr = model_conf.predict(df1, use_pit_epm=True)
        mu, sig, p_win, tot = float(pr["mu"][0]), float(pr["sigma"][0]), float(pr["p_win"][0]), float(pr["total"][0])
        scenarios = []
    else:
        w_sum = 0.0
        mu_mix = 0.0
        p_mix = 0.0
        tot_mix = 0.0
        sig_acc = 0.0
        sc_list = []
        for bits in itertools.product([0, 1], repeat=len(top_unc)):
            w = 1.0
            ov = {}
            tag_parts = []
            for (side, (pid, pname, prob, _)), bit in zip(top_unc, bits):
                w *= prob if bit == 1 else (1.0 - prob)
                ov[pid] = 1.0 if bit == 1 else 0.0
                tag_parts.append(f"{pname.split()[-1]}:{'IN' if bit else 'OUT'}")
            h_sc = [(ps, ov.get(ps.pid, prb), bm) for ps, prb, bm in h_base]
            a_sc = [(ps, ov.get(ps.pid, prb), bm) for ps, prb, bm in a_base]
            h_rot = solve_240_minutes(h_sc, is_playoff=is_playoff, pit_epm_map=latest_epm)
            a_rot = solve_240_minutes(a_sc, is_playoff=is_playoff, pit_epm_map=latest_epm)
            df1, ctx = build_single_game_row(ht, at, h_rot, a_rot, h_hlth, a_hlth, gdate, arenas, venue_hca, is_playoff=is_playoff)
            pr = model_conf.predict(df1, use_pit_epm=True)
            m_s, s_s, p_s, t_s = float(pr["mu"][0]), float(pr["sigma"][0]), float(pr["p_win"][0]), float(pr["total"][0])
            w_sum += w
            mu_mix += w * m_s
            p_mix += w * p_s
            tot_mix += w * t_s
            sig_acc += w * (s_s ** 2 + m_s ** 2)
            sc_list.append((w, ", ".join(tag_parts), m_s, p_s))

        mu = mu_mix / w_sum
        p_win = p_mix / w_sum
        tot = tot_mix / w_sum
        sig = math.sqrt(max(100.0, sig_acc / w_sum - mu ** 2))
        # Preserve extreme endpoints (all-OUT, all-IN) plus highest-probability branch
        all_out_sc = sc_list[0]
        all_in_sc = sc_list[-1]
        sc_sorted = sorted(sc_list, key=lambda x: x[0], reverse=True)
        chosen = []
        for cand in [all_in_sc, all_out_sc] + sc_sorted:
            if cand[1] not in {c[1] for c in chosen}:
                chosen.append(cand)
            if len(chosen) >= 3:
                break
        scenarios = chosen

        # Recompute expected rot for clean driver decomposition
        h_rot = solve_240_minutes(h_base, is_playoff=is_playoff, pit_epm_map=latest_epm)
        a_rot = solve_240_minutes(a_base, is_playoff=is_playoff, pit_epm_map=latest_epm)

    # Clean human-readable driver breakdown
    inj_delta_pts = ((h_rot["net"] - h_hlth["net"]) - (a_rot["net"] - a_hlth["net"])) * 0.85
    luck_fade_pts = -0.55 * (ht.luck_ewma - at.luck_ewma)
    rest_pts = 1.65 * (ctx["a_b2b"] - ctx["h_b2b"])
    q90 = float(student_t.ppf(0.95, df=model_conf.df_t) * sig)

    return {
        "away": at.abbr, "home": ht.abbr,
        "home_margin": round(mu, 2),
        "home_spread": round(-mu, 1),
        "home_win_pct": round(p_win * 100.0, 1),
        "away_win_pct": round((1.0 - p_win) * 100.0, 1),
        "pred_total": round(tot, 1),
        "pred_home_pts": round((tot + mu) * 0.5, 1),
        "pred_away_pts": round((tot - mu) * 0.5, 1),
        "sigma": round(sig, 2),
        "ci90": [round(mu - q90, 1), round(mu + q90, 1)],
        "exp_pace": round(ctx["exp_pace"], 1),
        "drivers": {
            "talent_epm_net": round((h_rot["epm_net"] - a_rot["epm_net"]) if not math.isnan(h_rot["epm_net"] - a_rot["epm_net"]) else (h_rot["net"] - a_rot["net"]), 2),
            "inj_delta": round(inj_delta_pts, 2),
            "luck_fade": round(luck_fade_pts, 2),
            "rest_b2b": round(rest_pts, 2),
            "dyn_hca": round(ctx["dyn_hca"], 2),
        },
        "home_out": h_out,
        "away_out": a_out,
        "scenarios": [{"prob": round(w * 100, 1), "desc": d, "home_spread": round(-ms, 1), "home_win_pct": round(ps * 100, 1)} for w, d, ms, ps in scenarios],
    }


def main():
    ap = argparse.ArgumentParser(description="APEX-NBA Live Game & Playoff Series Forecaster")
    ap.add_argument("--dates", nargs="+", default=["2026-12-03", "2026-12-04"])
    ap.add_argument("--series", nargs=2, action="append", default=None)
    args = ap.parse_args()
    if not args.series:
        args.series = [["SAS", "BOS"], ["NYK", "PHI"], ["SAS", "HOU"], ["BOS", "PHI"]]

    con = duckdb.connect(str(APEX_DB), read_only=True)
    with open(PROC / "apex_live_state.pkl", "rb") as fp:
        live = _ApexUnpickler(fp).load()
    with open(PROC / "apex_models.pkl", "rb") as fp:
        models = _ApexUnpickler(fp).load()

    model_conf = models["conf"]
    t_states = live["t_states"]
    abbr_to_ts = {ts.abbr: ts for ts in t_states.values() if ts.last_season == 2027}

    slate_results = []
    print("=" * 98)
    print("APEX-NBA LIVE SLATE FORECASTS (Kalman + Dec 3 xEPM + Pre-Tip Injuries + 2^q Scenario Mixing)")
    print("=" * 98)
    for dstr in args.dates:
        inj_map = load_live_injuries(con, target_date_str=dstr)
        sched = con.execute("""
            SELECT s.game_date, s.start_time, a.nba_abbrev AS away, h.nba_abbrev AS home
            FROM schedule s
            JOIN team_seasons h ON s.home_team_id = h.team_id AND h.season = 2027
            JOIN team_seasons a ON s.away_team_id = a.team_id AND a.season = 2027
            WHERE s.season = 2027 AND CAST(s.game_date AS VARCHAR) = ?
            ORDER BY s.start_time
        """, [dstr]).df()
        live_odds = fetch_espn_live_odds(dstr)
        print(f"\n--- SLATE: {dstr} ({len(sched)} games) ---")
        for r in sched.itertuples(index=False):
            ht, at = abbr_to_ts.get(r.home), abbr_to_ts.get(r.away)
            if not ht or not at:
                continue
            res = predict_game_with_scenarios(ht, at, pd.Timestamp(dstr), live, model_conf, inj_map, is_playoff=False)
            mkt = live_odds.get((r.away, r.home), {})
            res["date"] = dstr
            res["market_spread"] = mkt.get("spread")
            res["market_total"] = mkt.get("total")
            res["market_details"] = mkt.get("details", "")
            if mkt.get("spread") is not None:
                res["edge_vs_mkt"] = round(res["home_margin"] - (-mkt["spread"]), 1)
            slate_results.append(res)

            mkt_str = f"Mkt: {mkt.get('details','—')} (O/U {mkt.get('total','—')})" if mkt else "Mkt: pending"
            edge_str = f" | Edge: {res['edge_vs_mkt']:+.1f}pt Home" if "edge_vs_mkt" in res else ""
            print(f"  {res['away']} @ {res['home']}  |  APEX: {res['home']} {res['home_spread']:+5.1f}  "
                  f"({res['home_win_pct']:4.1f}% {res['home']} / {res['away_win_pct']:4.1f}% {res['away']})  "
                  f"Score: {res['pred_away_pts']:.0f}-{res['pred_home_pts']:.0f} (Tot {res['pred_total']:.1f})  "
                  f"90%CI [{res['ci90'][0]:+.0f}, {res['ci90'][1]:+.0f}]")
            print(f"      {mkt_str}{edge_str}")
            dv = res["drivers"]
            print(f"      Drivers -> Talent(EPM): {dv['talent_epm_net']:+.1f} | InjΔ: {dv['inj_delta']:+.1f} | LuckFade: {dv['luck_fade']:+.1f} | Rest/B2B: {dv['rest_b2b']:+.1f} | HCA: {dv['dyn_hca']:+.1f} | Pace: {res['exp_pace']:.1f}")
            if res["away_out"] or res["home_out"]:
                print(f"      Key Out/Doubtful -> {res['away']}: {', '.join(res['away_out']) or 'None'} | {res['home']}: {', '.join(res['home_out']) or 'None'}")
            if res["scenarios"]:
                sc_txt = "  //  ".join([f"{s['desc']} ({s['prob']:.0f}%): {res['home']} {s['home_spread']:+.1f} ({s['home_win_pct']:.0f}%)" for s in res["scenarios"]])
                print(f"      Scenarios -> {sc_txt}")

    # Hypothetical 7-Game Playoff Series Matchups (Healthy Playoff Compression Mode!)
    print("\n" + "=" * 98)
    print("HYPOTHETICAL 7-GAME PLAYOFF SERIES FORECASTS (2-2-1-1-1, Playoff Compression + 30K Correlated Sims)")
    print("=" * 98)
    series_out = []
    rng = np.random.default_rng(2027)
    for high_ab, low_ab in args.series:
        ht, lt = abbr_to_ts.get(high_ab), abbr_to_ts.get(low_ab)
        if not ht or not lt:
            continue
        # Evaluate Game 1 (at High) and Game 3 (at Low) assuming healthy playoff rotations
        g_hi = predict_game_with_scenarios(ht, lt, pd.Timestamp("2027-05-15"), live, model_conf, {}, is_playoff=True)
        g_lo = predict_game_with_scenarios(lt, ht, pd.Timestamp("2027-05-19"), live, model_conf, {}, is_playoff=True)
        p_hi, lens = sim_7game_series_exact(
            g_hi["home_margin"], g_lo["home_margin"],
            sigma_g=0.5 * (g_hi["sigma"] + g_lo["sigma"]), df_t=14.0, tau_series=4.2, n_sims=30000, rng=rng
        )
        rec = {
            "high": high_ab, "low": low_ab,
            "g1_spread_high": g_hi["home_spread"], "g3_spread_low": g_lo["home_spread"],
            "po_total": g_hi["pred_total"], "po_pace": g_hi["exp_pace"],
            "high_series_pct": round(p_hi * 100.0, 1), "low_series_pct": round((1.0 - p_hi) * 100.0, 1),
            "lengths": lens,
        }
        series_out.append(rec)
        print(f"  {high_ab} (HCA) vs {low_ab}  |  Series Win%: {high_ab} {rec['high_series_pct']:4.1f}% – {low_ab} {rec['low_series_pct']:4.1f}%  "
              f"|  G1: {high_ab} {rec['g1_spread_high']:+.1f}, G3: {low_ab} {rec['g3_spread_low']:+.1f}  "
              f"|  Playoff O/U: {rec['po_total']:.1f} (Pace {rec['po_pace']:.1f})  "
              f"|  Games: 4g {lens[4]}% · 5g {lens[5]}% · 6g {lens[6]}% · 7g {lens[7]}%")

    (PROC / "apex_live_predictions.json").write_text(json.dumps({"slate": slate_results, "series": series_out}, indent=2))
    print("\nSaved apex_live_predictions.json")
    con.close()


if __name__ == "__main__":
    main()
