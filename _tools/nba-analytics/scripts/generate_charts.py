#!/usr/bin/env python3
"""
Generate 6 Publication-Grade Figures for the Whole-League NBA Analytics Report.
Also fixes Latin-1/UTF-8 mojibake in Basketball-Reference BPM join before plotting.
"""

import shutil
import unicodedata
import re
from pathlib import Path

import duckdb
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
import numpy as np
import pandas as pd
import seaborn as sns

BASE_DIR = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
DB_PATH = BASE_DIR / "data" / "lakehouse" / "nba_league.duckdb"
PROC = BASE_DIR / "data" / "processed"
CHARTS = BASE_DIR / "charts"
ARTIFACT_DIR = Path("/Users/teo/.gemini/antigravity/brain/43143087-c0b5-48d6-980d-68a56517384a")
CHARTS.mkdir(parents=True, exist_ok=True)

# Clean editorial style
plt.rcParams.update({
    "figure.facecolor": "#FFFFFF",
    "axes.facecolor": "#FAFBFD",
    "axes.edgecolor": "#CBD5E1",
    "axes.linewidth": 0.9,
    "grid.color": "#E2E8F0",
    "grid.linestyle": "--",
    "grid.linewidth": 0.7,
    "font.family": "DejaVu Sans",
    "axes.titlesize": 13,
    "axes.titleweight": "bold",
    "axes.labelsize": 10.5,
    "xtick.labelsize": 9.5,
    "ytick.labelsize": 9.5,
    "legend.fontsize": 9.0,
})

PALETTE = ["#0F172A", "#2563EB", "#DC2626", "#059669", "#D97706", "#7C3AED", "#0891B2"]


def fix_mojibake(s: str) -> str:
    if pd.isna(s):
        return ""
    try:
        return str(s).encode("latin1").decode("utf-8")
    except Exception:
        return str(s)


def norm_ascii(s: str) -> str:
    s = fix_mojibake(s)
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii").lower().strip()
    s = re.sub(r"[^a-z0-9 ]+", "", s)
    s = re.sub(r"\b(jr|sr|ii|iii|iv)\b", "", s)
    return re.sub(r"\s+", " ", s).strip()


def repair_consensus_bref() -> pd.DataFrame:
    con = duckdb.connect(str(DB_PATH), read_only=True)
    bref27 = con.execute('SELECT Player, MP, PER, WS, "WS/48" AS ws48, OBPM, DBPM, BPM, VORP FROM bref_adv_2027').df()
    con.close()
    for c in ["MP", "PER", "WS", "ws48", "OBPM", "DBPM", "BPM", "VORP"]:
        bref27[c] = pd.to_numeric(bref27[c], errors="coerce")
    bref27["u_norm"] = bref27["Player"].map(norm_ascii)
    bref27 = bref27.sort_values("MP", ascending=False).drop_duplicates("u_norm")
    b_map = bref27.set_index("u_norm")

    q27 = pd.read_csv(PROC / "player_master_2027_consensus.csv")
    q27["u_norm"] = q27["name"].map(norm_ascii)
    for c in ["PER", "WS", "ws48", "OBPM", "DBPM", "BPM", "VORP"]:
        q27[c] = q27[c].fillna(q27["u_norm"].map(b_map[c]))

    z_metrics = ["epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100"]
    for m in z_metrics:
        q27[f"z_{m}"] = (q27[m] - q27[m].mean()) / q27[m].std()
    q27["consensus_z"] = q27[[f"z_{m}" for m in z_metrics]].mean(axis=1)
    q27["model_disagreement_std"] = q27[[f"z_{m}" for m in z_metrics]].std(axis=1)
    q27 = q27.sort_values("consensus_z", ascending=False).reset_index(drop=True)
    q27.to_csv(PROC / "player_master_2027_consensus.csv", index=False)
    print("Repaired Top 12 Consensus (with Luka/Jokic/Sengun BPMs):")
    print(q27[["name", "team", "epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100", "darko_dpm", "lebron", "consensus_z"]].head(12).round(2).to_string(index=False))
    return q27


def save_both(fig, filename: str) -> None:
    p1 = CHARTS / filename
    p2 = ARTIFACT_DIR / filename
    fig.savefig(p1, dpi=220, bbox_inches="tight", facecolor="white")
    shutil.copy2(p1, p2)
    plt.close(fig)
    print(f"Saved chart: {p1.name}")


def fig1_macro_and_teams() -> None:
    hist = pd.read_csv(PROC / "league_history_12yr.csv").iloc[::-1].reset_index(drop=True)
    t27 = pd.read_csv(PROC / "team_master_2027.csv")

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.5, 6.4), gridspec_kw={"width_ratios": [1.0, 1.15]})
    fig.suptitle("NBA Structural Evolution (2015–2027) & 2026–27 Team Efficiency Landscape", fontsize=15, fontweight="bold", y=1.01)

    # Left: 12-year 3PA/G, ORB/G, ORtg
    x = np.arange(len(hist))
    seasons = [s[2:] for s in hist["Season"]]
    ax1_r = ax1.twinx()

    l1 = ax1.plot(x, hist["Per Game_3PA"].astype(float), marker="o", lw=2.6, color="#2563EB", label="3PA / Game (Left)")
    l2 = ax1.plot(x, hist["Per Game_ORB"].astype(float), marker="s", lw=2.4, color="#059669", label="ORB / Game (Left)")
    l3 = ax1_r.plot(x, hist["Advanced_ORtg"].astype(float), marker="^", lw=2.4, ls="--", color="#DC2626", label="League ORtg (Right)")

    ax1.set_xticks(x)
    ax1.set_xticklabels(seasons, rotation=40, ha="right")
    ax1.set_ylabel("Attempts / Rebounds per Game", fontweight="bold")
    ax1_r.set_ylabel("League Offensive Rating (Pts / 100)", color="#DC2626", fontweight="bold")
    ax1.set_title("12-Year Macro Shift: 3PA Surge & ORB Renaissance")
    ax1.grid(True, alpha=0.6)
    ax1.annotate("37.8 3PA/G\n(43.1% 3PAr)", xy=(x[-1], float(hist["Per Game_3PA"].iloc[-1])), xytext=(x[-4]-0.4, 39.2),
                 fontsize=8.5, fontweight="bold", color="#1D4ED8", arrowprops=dict(arrowstyle="->", color="#2563EB", lw=1.2))
    ax1.annotate("ORB Revival:\n9.8 → 11.9/G", xy=(x[-1], float(hist["Per Game_ORB"].iloc[-1])), xytext=(x[-5], 15.8),
                 fontsize=8.5, fontweight="bold", color="#047857", arrowprops=dict(arrowstyle="->", color="#059669", lw=1.2))
    ax1.set_ylim(7, 43)
    ax1_r.set_ylim(104, 118.5)
    lines = l1 + l2 + l3
    ax1.legend(lines, [l.get_label() for l in lines], loc="center left", frameon=True, facecolor="white")

    # Right: 2026-27 CTG Off Rtg vs Def Rtg (inverted Y), colored by Win Luck
    sc = ax2.scatter(
        t27["ctg_off_rtg"], t27["ctg_def_rtg"],
        c=t27["win_diff"], cmap="RdBu_r", vmin=-3.5, vmax=5.5,
        s=140, edgecolors="#0F172A", linewidth=0.9, zorder=4
    )
    ax2.invert_yaxis()
    ax2.axvline(t27["ctg_off_rtg"].mean(), color="#64748B", ls=":", lw=1.1)
    ax2.axhline(t27["ctg_def_rtg"].mean(), color="#64748B", ls=":", lw=1.1)

    # Diagonal net rating reference lines
    xs = np.linspace(t27["ctg_off_rtg"].min() - 1, t27["ctg_off_rtg"].max() + 1, 50)
    for nr in [-10, 0, 10]:
        ax2.plot(xs, xs - nr, ls="--", lw=0.8, color="#94A3B8", alpha=0.65, zorder=1)
        ax2.text(xs[-1] - 0.3, xs[-1] - nr - 0.3, f"{nr:+d} Net", fontsize=8, color="#64748B", ha="right")

    offsets = {
        "SAS": (0.3, -0.35), "HOU": (0.3, 0.35), "MIN": (-1.3, -0.3), "BOS": (0.3, -0.3),
        "MEM": (0.3, 0.3), "LAL": (0.3, 0.4), "DET": (-1.3, 0.25), "POR": (0.3, 0.3),
        "NYK": (-1.2, 0.35), "OKC": (0.3, 0.35), "PHI": (0.3, 0.35), "MIA": (0.3, -0.3),
        "DEN": (0.3, 0.35), "CLE": (-1.1, -0.35), "DAL": (0.3, -0.35), "GSW": (-1.3, 0.35),
        "WAS": (0.3, -0.35), "UTA": (0.3, 0.35), "BKN": (0.3, -0.35), "NOP": (-1.3, 0.35),
    }
    for _, r in t27.iterrows():
        ab = r["nba_abbrev"]
        dx, dy = offsets.get(ab, (0.25, 0.25))
        wt = "bold" if ab in {"SAS", "HOU", "MIN", "BOS", "LAL", "PHI", "OKC", "MEM"} else "normal"
        ax2.text(r["ctg_off_rtg"] + dx, r["ctg_def_rtg"] + dy, f"{ab}", fontsize=8.5, fontweight=wt, color="#0F172A", zorder=5)

    cb = plt.colorbar(sc, ax=ax2, pad=0.02)
    cb.set_label("Actual Wins − CTG Expected Wins (Luck Delta)", fontsize=9)
    ax2.set_xlabel("CTG Garbage-Time-Filtered Offensive Rating", fontweight="bold")
    ax2.set_ylabel("CTG Defensive Rating (Lower = Better ↑)", fontweight="bold")
    ax2.set_title("2026–27 Efficiency Landscape (as of Dec 2, 2026)")
    ax2.grid(True, alpha=0.5)

    fig.tight_layout()
    save_both(fig, "fig1_league_macro_and_teams_2027.png")


def fig2_xfg_smoe_and_aws() -> None:
    con = duckdb.connect(str(DB_PATH), read_only=True)
    aws_sd = con.execute("SELECT * FROM aws_aws_shot_difficulty_2026_27").df()
    con.close()
    p27 = pd.read_csv(PROC / "player_smoe_2027.csv")
    p27["u_norm"] = p27["player_name"].map(norm_ascii)
    aws_sd["u_norm"] = aws_sd["player"].map(norm_ascii)
    m = aws_sd.merge(p27, on="u_norm", how="inner")

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.5, 6.4))
    fig.suptitle("Custom Leak-Free OOF xFG% Model (288K Shots) & Shot-Making Over Expected (2026–27)", fontsize=14.5, fontweight="bold", y=1.01)

    # Left: Validation vs AWS Shot Difficulty xFG%
    x_aws = m["xfg_pct_x"]
    y_ours = m["xfg_pct_y"] * 100.0
    r_val = np.corrcoef(x_aws, y_ours)[0, 1]
    ax1.scatter(x_aws, y_ours, s=85, color="#2563EB", edgecolors="#0F172A", lw=0.8, alpha=0.9, zorder=4)
    lims = [35, 61]
    ax1.plot(lims, lims, ls="--", color="#94A3B8", lw=1.2, label="1:1 Identity")
    b1, b0 = np.polyfit(x_aws, y_ours, 1)
    xs = np.linspace(36, 59, 50)
    ax1.plot(xs, b0 + b1 * xs, color="#DC2626", lw=1.8, label=f"OLS Fit (r = {r_val:.3f})")

    hl_aws = {
        "Stephen Curry": (-12, 7), "Luka Doncic": (-4, -12), "Nikola Jokic": (6, 4),
        "Kevin Durant": (-42, 6), "Zion Williamson": (-18, -13), "Cam Spencer": (5, -10),
        "Shai Gilgeous-Alexander": (6, -4), "Klay Thompson": (6, -3), "Jamal Murray": (6, -11),
    }
    for _, r in m.iterrows():
        if r["player"] in hl_aws:
            dx, dy = hl_aws[r["player"]]
            lbl = "SGA" if "Gilgeous" in r["player"] else r["player"].split()[-1]
            ax1.annotate(lbl, (r["xfg_pct_x"], r["xfg_pct_y"] * 100),
                         xytext=(dx, dy), textcoords="offset points", fontsize=8.4, fontweight="bold", color="#0F172A")
    ax1.set_xlabel("Official AWS Inside the Game xFG% (60 Hz 29-Joint Pose)", fontweight="bold")
    ax1.set_ylabel("Our Public-Data 5-Fold OOF xFG% (Geometry + Shot Type)", fontweight="bold")
    ax1.set_title(f"External Validation vs. AWS Shot Difficulty (n={len(m)}, r = {r_val:.3f})")
    ax1.legend(loc="upper left", frameon=True, facecolor="white")
    ax1.grid(True, alpha=0.55)

    # Right: Shot Diet Quality (xeFG%) vs Shot-Making Over Expected (SMOE %)
    qual = p27[p27["fga"] >= 150].copy()
    sc = ax2.scatter(
        qual["xefg_pct"] * 100, qual["smoe_efg_pct"],
        s=qual["fga"] * 0.45, c=qual["paoe"], cmap="RdYlGn", vmin=-45, vmax=45,
        edgecolors="#1E293B", lw=0.6, alpha=0.85, zorder=4
    )
    ax2.axhline(0, color="#334155", ls="--", lw=1.1)
    ax2.axvline(qual["xefg_pct"].mean() * 100, color="#64748B", ls=":", lw=1.1)

    annot_targets = {
        "Cam Spencer": (5, 4), "Stephen Curry": (5, 3), "Brook Lopez": (5, 3),
        "Jamal Murray": (5, 4), "Zach LaVine": (5, 3), "Nikola Jokić": (5, 3),
        "Kevin Durant": (5, -10), "Luka Dončić": (-38, 6), "Shai Gilgeous-Alexander": (-18, -13),
        "Brandon Miller": (5, -5), "AJ Dybantsa": (5, -5), "Joel Embiid": (-35, -11),
        "Herbert Jones": (-38, 5), "Jalen Johnson": (5, -5), "Victor Wembanyama": (5, 4),
    }
    for _, r in qual.iterrows():
        if r["player_name"] in annot_targets:
            dx, dy = annot_targets[r["player_name"]]
            lbl = r["player_name"].split()[-1] if r["player_name"] != "Shai Gilgeous-Alexander" else "SGA"
            ax2.annotate(f"{lbl} ({r['paoe']:+.0f})", (r["xefg_pct"] * 100, r["smoe_efg_pct"]),
                         xytext=(dx, dy), textcoords="offset points", fontsize=8.2, fontweight="bold", color="#0F172A")

    cb = plt.colorbar(sc, ax=ax2, pad=0.02)
    cb.set_label("Points Added Over Expected (PAOE)", fontsize=9)
    ax2.set_xlabel("Expected eFG% from Shot Diet (Harder Diet ← | → Easier Diet)", fontweight="bold")
    ax2.set_ylabel("Shot-Making Over Expected: Actual eFG% − xeFG% (%)", fontweight="bold")
    ax2.set_title("2026–27 Shot Quality vs. Shot Making (min 150 FGA, size = FGA)")
    ax2.grid(True, alpha=0.55)

    fig.tight_layout()
    save_both(fig, "fig2_xfg_smoe_and_aws_validation.png")


def fig3_multimodel_and_off_def(q27: pd.DataFrame) -> None:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.8, 6.6), gridspec_kw={"width_ratios": [1.0, 1.25]})
    fig.suptitle("Multi-Model Player Impact Validation & 2026–27 Offense vs. Defense Map", fontsize=14.5, fontweight="bold", y=1.01)

    # Left: 8x8 Spearman Correlation Matrix
    corr_cols = ["epm", "x_epm", "openrapm", "custom_rapm", "BPM", "net_pts_per_100", "on_net_rtg", "smoe_efg_pct"]
    pretty = ["Actual\nEPM", "Expected\nEPM", "Open\nRAPM", "Custom\nRAPM", "BRef\nBPM", "ESPN\nNetPts", "On-Court\nNetRtg", "Shot-Making\n(SMOE)"]
    cmat = q27[corr_cols].corr(method="spearman")
    cmat.index = pretty
    cmat.columns = pretty
    sns.heatmap(cmat, annot=True, fmt=".2f", cmap="YlGnBu", vmin=0.0, vmax=1.0,
                linewidths=0.6, linecolor="white", cbar_kws={"shrink": 0.82}, ax=ax1, annot_kws={"size": 8.8, "weight": "bold"})
    ax1.set_title(f"Spearman Correlation Across 8 Impact Lenses (n={len(q27)})")
    ax1.tick_params(axis="x", rotation=35)
    ax1.tick_params(axis="y", rotation=0)

    # Right: Expected O-EPM vs Expected D-EPM (with ISO-EPM lines!)
    sub = q27.dropna(subset=["x_o_epm", "x_d_epm"]).copy()
    sc = ax2.scatter(
        sub["x_o_epm"], sub["x_d_epm"],
        s=sub["min"] * 0.25, c=sub["consensus_z"], cmap="viridis", vmin=-1.0, vmax=3.5,
        edgecolors="#0F172A", lw=0.6, alpha=0.85, zorder=4
    )
    ax2.axhline(0, color="#64748B", ls=":", lw=1.0)
    ax2.axvline(0, color="#64748B", ls=":", lw=1.0)

    # Iso-EPM diagonals (+4, +8, +12)
    xs = np.linspace(-3.5, 9.0, 50)
    for tot in [0, 4, 8, 12]:
        ys = tot - xs
        mask = (ys >= -3.0) & (ys <= 7.0)
        if mask.any():
            ax2.plot(xs[mask], ys[mask], ls="--", lw=0.9, color="#94A3B8", alpha=0.7)
            idx = np.where(mask)[0][-1]
            ax2.text(xs[idx], ys[idx] + 0.12, f"+{tot} EPM", fontsize=7.8, color="#475569", ha="right")

    stars = {
        "Victor Wembanyama": (-62, -14), "Stephen Curry": (-34, -14), "Luka Dončić": (-30, 7),
        "Shai Gilgeous-Alexander": (-18, -14), "Giannis Antetokounmpo": (6, 4), "Nikola Jokić": (6, 4),
        "Karl-Anthony Towns": (6, 4), "Jayson Tatum": (6, 3), "Chet Holmgren": (6, 4),
        "Alex Caruso": (6, 4), "Ausar Thompson": (6, 4), "Dyson Daniels": (6, 4),
        "Rudy Gobert": (6, 4), "Cooper Flagg": (6, -10), "Cade Cunningham": (6, -10),
        "Franz Wagner": (6, 4), "Donovan Clingan": (6, 3),
    }
    for _, r in sub.iterrows():
        if r["name"] in stars:
            dx, dy = stars[r["name"]]
            lbl = "SGA" if r["name"] == "Shai Gilgeous-Alexander" else r["name"].split()[-1]
            if r["name"] == "Victor Wembanyama":
                lbl = "Wembanyama (+12.1)"
            ax2.annotate(lbl, (r["x_o_epm"], r["x_d_epm"]), xytext=(dx, dy), textcoords="offset points",
                         fontsize=8.3, fontweight="bold", color="#0F172A", zorder=6)

    cb = plt.colorbar(sc, ax=ax2, pad=0.02)
    cb.set_label("6-Model Consensus Z-Score", fontsize=9)
    ax2.set_xlim(-3.8, 9.2)
    ax2.set_ylim(-3.0, 7.0)
    ax2.set_xlabel("Expected Offensive EPM (Pts / 100)", fontweight="bold")
    ax2.set_ylabel("Expected Defensive EPM (Pts / 100)", fontweight="bold")
    ax2.set_title("2026–27 Two-Way Impact Map (Wembanyama's Historic Outlier Quadrant)")
    ax2.grid(True, alpha=0.5)

    fig.tight_layout()
    save_both(fig, "fig3_multimodel_consensus_and_correlations.png")


def fig4_archetypes_and_synergy() -> None:
    arch = pd.read_csv(PROC / "player_archetypes_2025_26.csv")
    syn = pd.read_csv(PROC / "synergy_playtype_landscape_2025_26.csv")
    syn_l = pd.read_csv(PROC / "synergy_leaders_2025_26.csv")

    cluster_names = {
        5: "Unicorn Hub Bigs (+3.23 EPM)",
        1: "Primary On-Ball Engines (+1.08)",
        3: "Vertical Rim Anchors (+0.83)",
        4: "Stretch Modern Bigs (-0.29)",
        2: "Secondary Scoring Wings (-0.32)",
        0: "Perimeter Gravity Shooters (-0.93)",
        6: "Low-Usage 3&D Disruptors (-1.21)",
    }
    colors = {5: "#DC2626", 1: "#2563EB", 3: "#059669", 4: "#0891B2", 2: "#D97706", 0: "#7C3AED", 6: "#475569"}

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.8, 6.4), gridspec_kw={"width_ratios": [1.15, 1.0]})
    fig.suptitle("Data-Driven Player Archetypes (PCA + K-Means) & Synergy Play-Type Efficiency (2025–26)", fontsize=14.5, fontweight="bold", y=1.01)

    for cid in [5, 1, 3, 4, 2, 0, 6]:
        sub = arch[arch["cluster_id"] == cid]
        ax1.scatter(sub["pc1"], sub["pc2"], s=58, color=colors[cid], label=cluster_names[cid], alpha=0.82, edgecolors="white", lw=0.5)

    exemplars = ["Nikola Jokić", "Victor Wembanyama", "Giannis Antetokounmpo", "Shai Gilgeous-Alexander", "Luka Dončić",
                 "Stephen Curry", "Jalen Duren", "Jarrett Allen", "Chet Holmgren", "Kevin Durant", "Dyson Daniels", "Alex Caruso", "Isaiah Joe"]
    for _, r in arch[arch["name"].isin(exemplars)].iterrows():
        lbl = "SGA" if r["name"] == "Shai Gilgeous-Alexander" else r["name"].split()[-1]
        ax1.annotate(lbl, (r["pc1"], r["pc2"]), xytext=(4, 4), textcoords="offset points", fontsize=8.0, fontweight="bold", color="#0F172A")

    ax1.set_xlabel("PC1: Interior Size / Screening / Rim Axis ←  |  → Perimeter Creation / Ball Dominance", fontweight="bold")
    ax1.set_ylabel("PC2: High-Usage Hub / Playmaking ←  |  → Off-Ball / Spot-Up Wing", fontweight="bold")
    ax1.set_title("Unsupervised 7-Archetype Behavioral Map (N=327, 29 Tracking Features + Synergy Shares)")
    ax1.legend(loc="lower left", fontsize=8.0, frameon=True, facecolor="white")
    ax1.grid(True, alpha=0.5)

    # Right: Synergy Play-Type Efficiency Horizontal Bar + Leader Annotation
    syn_plot = syn[syn["play_type"] != "Misc"].sort_values("lg_ppp", ascending=True).reset_index(drop=True)
    top_map = syn_l.groupby("play_type").first().to_dict("index")
    bar_colors = ["#059669" if v >= 1.12 else ("#2563EB" if v >= 1.00 else "#D97706") for v in syn_plot["lg_ppp"]]
    bars = ax2.barh(syn_plot["play_type"], syn_plot["lg_ppp"], color=bar_colors, edgecolor="#0F172A", lw=0.6, alpha=0.88)
    ax2.axvline(1.05, color="#DC2626", ls="--", lw=1.1, label="1.05 PPP Benchmark")

    for i, r in syn_plot.iterrows():
        pt = r["play_type"]
        lead = top_map.get(pt)
        txt = f" {r['lg_ppp']:.3f} PPP ({int(r['total_poss']/1000)}k)"
        if lead:
            pname = lead["player_name"]
            if "Gilgeous" in pname:
                lname = "SGA"
            elif "Michael Porter" in pname:
                lname = "MPJ"
            else:
                lname = pname.split()[-1]
            txt += f"  |  #1: {lname} ({lead['ppp']:.2f})"
        ax2.text(r["lg_ppp"] + 0.01, i, txt, va="center", fontsize=8.1, fontweight="bold", color="#0F172A")

    ax2.set_xlim(0.75, 1.82)
    ax2.set_xlabel("League-Wide Points Per Possession (PPP)", fontweight="bold")
    ax2.set_title("Synergy Offensive Play-Type Efficiency & Volume Leaders (2025–26)")
    ax2.grid(True, axis="x", alpha=0.5)

    fig.tight_layout()
    save_both(fig, "fig4_archetypes_and_synergy_landscape.png")


def fig5_defensive_deep_dive() -> None:
    d26 = pd.read_csv(PROC / "defensive_deep_dive_2025_26.csv")
    t27 = pd.read_csv(PROC / "team_master_2027.csv")

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.5, 6.4))
    fig.suptitle("Defensive Analytics Deep Dive: Individual Versatility & Team 3P%/Shot-Quality Luck", fontsize=14.5, fontweight="bold", y=1.01)

    # Left: Versatility Entropy vs D-EPM (2025-26, min 1000 min)
    sub = d26.dropna(subset=["versatility_entropy", "d_epm"]).copy()
    sc = ax1.scatter(
        sub["versatility_entropy"], sub["d_epm"],
        s=sub["defl_36"].fillna(1.5) * 32, c=sub["custom_drapm"].fillna(0), cmap="coolwarm", vmin=-2.0, vmax=4.5,
        edgecolors="#0F172A", lw=0.6, alpha=0.85, zorder=4
    )
    ax1.axhline(0, color="#64748B", ls=":", lw=1.0)
    ax1.axvline(sub["versatility_entropy"].median(), color="#64748B", ls=":", lw=1.0)

    def_hl = {
        "Victor Wembanyama": (-82, -3), "Chet Holmgren": (-48, -14), "Alex Caruso": (8, -2),
        "Isaiah Hartenstein": (-72, 6), "Dyson Daniels": (-48, 6), "Rudy Gobert": (6, 4),
        "Neemias Queta": (-50, 5), "Bam Adebayo": (-46, -13), "Ausar Thompson": (-62, 5),
        "Draymond Green": (-58, -12), "Derrick White": (-48, 5), "OG Anunoby": (-44, -14),
    }
    for _, r in sub.iterrows():
        if r["name"] in def_hl:
            dx, dy = def_hl[r["name"]]
            ax1.annotate(r["name"].split()[-1], (r["versatility_entropy"], r["d_epm"]),
                         xytext=(dx, dy), textcoords="offset points", fontsize=8.3, fontweight="bold", color="#0F172A")

    cb = plt.colorbar(sc, ax=ax1, pad=0.02)
    cb.set_label("Custom Multi-Season DRAPM (Pts / 100)", fontsize=9)
    ax1.set_xlabel("Matchup Versatility Entropy (0 = Single Position → 1.0 = Equal G/F/C)", fontweight="bold")
    ax1.set_ylabel("Defensive EPM (Pts / 100, 2025–26)", fontweight="bold")
    ax1.set_title("Defensive Switchability vs. Impact (size = Deflections / 36)")
    ax1.grid(True, alpha=0.5)

    # Right: 2026-27 Team Defensive Luck Audit (Opp Shot Quality Allowed vs Opp Actual eFG%)
    opp_sq = t27["opp_sq"] * 100.0
    opp_efg = t27["opp_efg"] * 100.0
    sc2 = ax2.scatter(opp_sq, opp_efg, c=t27["def_luck_pbp"], cmap="RdYlGn", vmin=-4.5, vmax=5.5,
                      s=140, edgecolors="#0F172A", lw=0.8, zorder=4)
    lims = [min(opp_sq.min(), opp_efg.min()) - 0.8, max(opp_sq.max(), opp_efg.max()) + 0.8]
    ax2.plot(lims, lims, ls="--", color="#334155", lw=1.2, label="Actual = Expected (Zero Luck)")
    ax2.fill_between(lims, lims, [lims[0], lims[0]], color="#DCFCE7", alpha=0.25, label="Opponents Cold (Regression Risk)")
    ax2.fill_between(lims, lims, [lims[1], lims[1]], color="#FEE2E2", alpha=0.25, label="Opponents Hot (Due to Improve)")

    for _, r in t27.iterrows():
        ab = r["nba_abbrev"]
        wt = "bold" if ab in {"MIN", "NYK", "SAS", "BOS", "OKC", "POR", "DET", "PHI", "HOU", "LAL", "DEN"} else "normal"
        ax2.annotate(ab, (r["opp_sq"] * 100, r["opp_efg"] * 100), xytext=(4, 3), textcoords="offset points",
                     fontsize=8.3, fontweight=wt, color="#0F172A")

    ax2.set_xlim(lims); ax2.set_ylim(lims)
    ax2.set_xlabel("Opponent Expected Shot Quality Allowed (PBPStats SQ eFG%)", fontweight="bold")
    ax2.set_ylabel("Opponent Actual eFG% Allowed (Lower = Better)", fontweight="bold")
    ax2.set_title("2026–27 Defensive Luck Audit: Process vs. Opponent Cold Streaks")
    ax2.legend(loc="upper left", fontsize=8.2, frameon=True, facecolor="white")
    ax2.grid(True, alpha=0.5)

    fig.tight_layout()
    save_both(fig, "fig5_defensive_analytics_deep_dive.png")


def fig6_second_apron_and_surplus() -> None:
    cap = pd.read_csv(PROC / "team_cap_apron_2026_27.csv")
    pcap = pd.read_csv(PROC / "player_contract_surplus_2026_27.csv")

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.8, 6.4))
    fig.suptitle("Second-Apron CBA Economics & Player Contract Surplus Value (2026–27)", fontsize=14.5, fontweight="bold", y=1.01)

    # Left: Team Payroll vs Expected 82-Game Wins + CBA Apron Thresholds
    ax1.scatter(cap["payroll_2027_m"], cap["exp_wins_82"], s=130,
                c=cap["team_epm"], cmap="coolwarm", vmin=-7, vmax=9, edgecolors="#0F172A", lw=0.8, zorder=4)

    for thresh, lbl, col in [
        (164.961, "Cap $165.0M", "#64748B"),
        (200.428, "Tax $200.4M", "#D97706"),
        (209.015, "1st Apron $209.0M", "#EA580C"),
        (221.686, "2nd Apron $221.7M\n(0 Teams Above!)", "#DC2626"),
    ]:
        ax1.axvline(thresh, color=col, ls="--", lw=1.4, zorder=2)
        y_pos = 18.0 if "2nd" not in lbl else 55.0
        ax1.text(thresh - 0.8 if "2nd" not in lbl else thresh + 0.8, y_pos, lbl, rotation=90 if "2nd" not in lbl else 0,
                 color=col, fontsize=8.2, fontweight="bold", va="bottom", ha="right" if "2nd" not in lbl else "left")

    ax1.axvspan(221.686, 238, color="#FEE2E2", alpha=0.45, zorder=1)
    for _, r in cap.iterrows():
        ab = r["nba_abbrev"]
        wt = "bold" if ab in {"SAS", "HOU", "MIN", "BOS", "OKC", "ORL", "NYK", "GSW", "DEN", "PHX", "LAL", "MEM", "DET", "POR"} else "normal"
        dy = 4 if ab not in {"NYK", "DEN", "GSW"} else -10
        ax1.annotate(ab, (r["payroll_2027_m"], r["exp_wins_82"]), xytext=(4, dy), textcoords="offset points",
                     fontsize=8.2, fontweight=wt, color="#0F172A")

    ax1.set_xlim(155, 237)
    ax1.set_ylim(14, 71)
    ax1.set_xlabel("2026–27 Team Payroll ($ Millions)", fontweight="bold")
    ax1.set_ylabel("CTG Expected 82-Game Wins Pace", fontweight="bold")
    ax1.set_title("The Second-Apron Wall: 0 of 30 Teams Crossed $221.7M")
    ax1.grid(True, alpha=0.5)

    # Right: Player Projected eWins vs Salary + Fair Market Curve
    vets = pcap[~pcap["is_rookie_scale"]]
    rooks = pcap[pcap["is_rookie_scale"]]
    ax2.scatter(vets["proj_ewins_82"], vets["salary_m"], s=42, color="#64748B", alpha=0.55, label="Veteran Contracts", zorder=3)
    ax2.scatter(rooks["proj_ewins_82"], rooks["salary_m"], s=58, color="#059669", edgecolors="#0F172A", lw=0.6, alpha=0.85, label="Rookie-Scale (2023–26 Drafts)", zorder=4)

    xs = np.linspace(0, 18.5, 60)
    ys = np.clip(6.68 + 3.77 * xs, 2.0, 68.0)
    ax2.plot(xs, ys, color="#2563EB", lw=2.2, ls="--", label="Veteran Fair-Market Curve", zorder=5)

    p_ann = {
        "Victor Wembanyama": (-96, 8), "Shai Gilgeous-Alexander": (-20, -14), "Luka Dončić": (-30, 8),
        "Donovan Clingan": (5, -10), "Ausar Thompson": (5, 4), "Ajay Mitchell": (5, -10),
        "Dylan Harper": (5, 4), "Cooper Flagg": (5, -11), "Neemias Queta": (5, 4),
        "Ty Jerome": (5, -10), "LeBron James": (5, -10),
        "Jaylen Brown": (5, 3), "Zach LaVine": (5, 3), "Jaren Jackson Jr.": (5, -10),
        "Joel Embiid": (5, 3), "Paul George": (5, -10), "Domantas Sabonis": (5, -10),
    }
    for _, r in pcap.iterrows():
        if r["name"] in p_ann:
            dx, dy = p_ann[r["name"]]
            nm = r["name"]
            if nm == "Shai Gilgeous-Alexander": lbl = "SGA"
            elif nm == "Jaren Jackson Jr.": lbl = "JJJ"
            elif nm == "LeBron James": lbl = "LeBron"
            elif nm == "Victor Wembanyama": lbl = "Wembanyama (+$51M)"
            else: lbl = nm.split()[-1]
            col = "#047857" if r["surplus_value_m"] > 15 else ("#B91C1C" if r["surplus_value_m"] < -20 else "#0F172A")
            ax2.annotate(lbl, (r["proj_ewins_82"], r["salary_m"]), xytext=(dx, dy), textcoords="offset points",
                         fontsize=8.0, fontweight="bold", color=col, zorder=6)

    ax2.set_xlabel("Projected Full-Season Expected Wins (from Expected EPM)", fontweight="bold")
    ax2.set_ylabel("2026–27 Actual Salary ($ Millions)", fontweight="bold")
    ax2.set_title("2026–27 Contract Surplus Value (Above Line = Overpaid | Below = Surplus)")
    ax2.legend(loc="upper left", fontsize=8.5, frameon=True, facecolor="white")
    ax2.grid(True, alpha=0.5)

    fig.tight_layout()
    save_both(fig, "fig6_second_apron_and_surplus_value.png")


def main() -> None:
    q27 = repair_consensus_bref()
    fig1_macro_and_teams()
    fig2_xfg_smoe_and_aws()
    fig3_multimodel_and_off_def(q27)
    fig4_archetypes_and_synergy()
    fig5_defensive_deep_dive()
    fig6_second_apron_and_surplus()
    print("ALL 6 CHARTS GENERATED AND COPIED TO ARTIFACT DIRECTORY.")


if __name__ == "__main__":
    main()
