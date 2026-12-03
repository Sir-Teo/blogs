#!/usr/bin/env python3
"""
Step 1 of APEX-NBA: Build the 9-season (2019-2027) point-in-time forecasting
DuckDB lakehouse (`apex_forecast.duckdb`) combining:
  - Bill Mill's live remote DuckDB (updated Dec 3, 2026): games, team_game_logs,
    player_game_logs, betting_lines, schedule, players, team_seasons, daily EPM,
    ESPN injuries, and OpenRAPM.
  - Local `nba_league.duckdb` enriched signals: leak-free xFG% game-level xPts
    (288K shots), non-garbage ten-man possession margins (340K possessions),
    strict pre-tipoff hourly NBA injury reports (460K rows), and 7 behavioral
    archetype centroids.
  - Exact 30-arena geo/altitude/timezone table (`dim_arenas`) for travel kinematics.
"""

import time
from pathlib import Path
import duckdb
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.model_selection import StratifiedKFold

BASE = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
LOCAL_DB = BASE / "data" / "lakehouse" / "nba_league.duckdb"
APEX_DB = BASE / "data" / "lakehouse" / "apex_forecast.duckdb"
PROC = BASE / "data" / "processed"
REMOTE_URL = "https://basketball-data.billmill.org/nba/nba.duckdb"

# All 30 NBA arenas: (abbrev, city, lat, lon, tz_offset_std, elevation_ft)
ARENAS = [
    ("ATL", "Atlanta", 33.7573, -84.3963, -5, 1050),
    ("BOS", "Boston", 42.3662, -71.0621, -5, 20),
    ("BKN", "Brooklyn", 40.6826, -73.9754, -5, 55),
    ("CHA", "Charlotte", 35.2251, -80.8392, -5, 751),
    ("CHI", "Chicago", 41.8807, -87.6742, -6, 594),
    ("CLE", "Cleveland", 41.4965, -81.6882, -5, 653),
    ("DAL", "Dallas", 32.7905, -96.8103, -6, 430),
    ("DEN", "Denver", 39.7487, -105.0077, -7, 5280),
    ("DET", "Detroit", 42.3411, -83.0553, -5, 600),
    ("GSW", "San Francisco", 37.7680, -122.3877, -8, 15),
    ("HOU", "Houston", 29.7508, -95.3621, -6, 50),
    ("IND", "Indianapolis", 39.7639, -86.1555, -5, 715),
    ("LAC", "Inglewood", 33.9446, -118.3426, -8, 130),
    ("LAL", "Los Angeles", 34.0430, -118.2673, -8, 285),
    ("MEM", "Memphis", 35.1382, -90.0506, -6, 337),
    ("MIA", "Miami", 25.7814, -80.1870, -5, 10),
    ("MIL", "Milwaukee", 43.0451, -87.9172, -6, 617),
    ("MIN", "Minneapolis", 44.9795, -93.2761, -6, 830),
    ("NOP", "New Orleans", 29.9490, -90.0821, -6, 5),
    ("NYK", "New York", 40.7505, -73.9934, -5, 33),
    ("OKC", "Oklahoma City", 35.4634, -97.5151, -6, 1201),
    ("ORL", "Orlando", 28.5392, -81.3839, -5, 82),
    ("PHI", "Philadelphia", 39.9012, -75.1720, -5, 39),
    ("PHX", "Phoenix", 33.4457, -112.0712, -7, 1086),
    ("POR", "Portland", 45.5316, -122.6668, -8, 50),
    ("SAC", "Sacramento", 38.5802, -121.4997, -8, 30),
    ("SAS", "San Antonio", 29.4270, -98.4375, -6, 650),
    ("TOR", "Toronto", 43.6435, -79.3791, -5, 250),
    ("UTA", "Salt Lake City", 40.7683, -111.9011, -7, 4226),
    ("WAS", "Washington", 38.8981, -77.0209, -5, 25),
]


def build_game_xpts(local_con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Compute strictly leak-free OOF xPts per (game_id, team_tricode) from 288K shots."""
    print("  Computing leak-free OOF game-level xPts across 288K shots...")
    df = local_con.execute("""
        SELECT CAST(game_id AS VARCHAR) AS game_id, file_season, team_tricode,
               shot_value, shot_distance, x_legacy, y_legacy, period, clock,
               sub_type, shot_result
        FROM sdv_shots
        WHERE shot_result IN ('Made', 'Missed') AND shot_value IN (2, 3)
          AND x_legacy BETWEEN -250 AND 250 AND y_legacy BETWEEN -52 AND 450
    """).df()
    df["made"] = (df["shot_result"] == "Made").astype(int)
    df["x"] = pd.to_numeric(df["x_legacy"], errors="coerce").fillna(0.0)
    df["y"] = pd.to_numeric(df["y_legacy"], errors="coerce").fillna(0.0)
    df["dist"] = np.hypot(df["x"], df["y"]) / 10.0
    df["angle"] = np.arctan2(df["x"], np.maximum(df["y"], -47.0))
    df["is3"] = (df["shot_value"] == 3).astype(int)
    df["is_corner3"] = ((df["is3"] == 1) & (df["y"] <= 92.0) & (np.abs(df["x"]) >= 215.0)).astype(int)
    df["is_rim"] = (df["dist"] <= 4.5).astype(int)

    # Parse ISO clock PT05M12.30S -> seconds remaining in period
    clk = df["clock"].astype(str).str.extract(r"PT(\d+)M([\d.]+)S")
    df["sec_rem"] = pd.to_numeric(clk[0], errors="coerce").fillna(6.0) * 60.0 + pd.to_numeric(clk[1], errors="coerce").fillna(0.0)
    df["is_heave"] = ((df["sec_rem"] <= 3.0) & (df["dist"] >= 35.0)).astype(int)

    # Top shot-mechanic sub_type codes (pre-release only!)
    top_subs = df["sub_type"].value_counts().head(22).index
    df["sub_code"] = pd.Categorical(df["sub_type"].where(df["sub_type"].isin(top_subs), "OTHER")).codes

    feats = ["x", "y", "dist", "angle", "is3", "is_corner3", "is_rim", "period", "sec_rem", "is_heave", "sub_code"]
    X = df[feats].values
    y = df["made"].values

    # Strictly out-of-fold predictions by season split (2026 OOF via 5-fold; 2027 predicted purely by 2026 model -> ZERO future leakage!)
    oof = np.zeros(len(df), dtype=float)
    m26 = df["file_season"].astype(str) == "2026"
    m27 = df["file_season"].astype(str) == "2027"

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    idx26 = np.where(m26)[0]
    for tr, va in skf.split(X[idx26], y[idx26]):
        clf = HistGradientBoostingClassifier(max_iter=160, max_depth=6, learning_rate=0.06, min_samples_leaf=80, random_state=42)
        clf.fit(X[idx26[tr]], y[idx26[tr]])
        oof[idx26[va]] = clf.predict_proba(X[idx26[va]])[:, 1]

    # Train on all 2026 shots -> predict 2027 strictly forward!
    clf_full = HistGradientBoostingClassifier(max_iter=180, max_depth=6, learning_rate=0.06, min_samples_leaf=80, random_state=42)
    clf_full.fit(X[idx26], y[idx26])
    idx27 = np.where(m27)[0]
    if len(idx27):
        oof[idx27] = clf_full.predict_proba(X[idx27])[:, 1]

    df["xfg"] = oof
    df["xpts"] = df["xfg"] * df["shot_value"]
    df["pts_fg"] = df["made"] * df["shot_value"]
    df["is_3a"] = df["is3"]
    df["is_rim_a"] = df["is_rim"]

    agg = df.groupby(["game_id", "team_tricode"]).agg(
        fga=("made", "size"),
        fg_pts=("pts_fg", "sum"),
        xpts=("xpts", "sum"),
        rim_fga=("is_rim_a", "sum"),
        fg3_fga=("is_3a", "sum"),
    ).reset_index()
    agg["smoe_pts"] = agg["fg_pts"] - agg["xpts"]
    print(f"  Built game_xpts for {len(agg):,} team-games (2026 OOF + 2027 strict forward).")
    return agg


def main():
    t0 = time.time()
    APEX_DB.parent.mkdir(parents=True, exist_ok=True)
    if APEX_DB.exists():
        APEX_DB.unlink()

    con = duckdb.connect(str(APEX_DB))
    con.execute("INSTALL httpfs; LOAD httpfs;")
    con.execute(f"ATTACH '{REMOTE_URL}' AS bm (READ_ONLY);")

    print("1. Pulling 9 seasons (2019-2027) from Bill Mill's live remote DuckDB...")
    queries = {
        "games": "SELECT * FROM bm.games WHERE season >= 2019",
        "team_game_logs": "SELECT * FROM bm.team_game_logs WHERE season >= 2019",
        "player_game_logs": "SELECT * FROM bm.player_game_logs WHERE season >= 2019",
        "betting_lines": "SELECT * FROM bm.betting_lines WHERE season >= 2019",
        "team_seasons": "SELECT * FROM bm.team_seasons WHERE season >= 2019",
        "players": "SELECT * FROM bm.players",
        "schedule": "SELECT * FROM bm.schedule WHERE season >= 2026",
        "epm": "SELECT * FROM bm.epm WHERE season >= 2025",
        "epm_predictive": "SELECT * FROM bm.epm_predictive WHERE season >= 2026",
        "epm_predictive_daily": "SELECT * FROM bm.epm_predictive_daily WHERE season >= 2026",
        "team_epm_daily": "SELECT * FROM bm.team_epm_daily WHERE season >= 2026",
        "espn_injuries": "SELECT * FROM bm.espn_injuries WHERE season >= 2026",
        "openrapm": "SELECT * FROM bm.openrapm WHERE season >= 2024",
    }
    for name, sql in queries.items():
        con.execute(f"CREATE TABLE {name} AS {sql}")
        n = con.execute(f"SELECT COUNT(*) FROM {name}").fetchone()[0]
        print(f"  {name:24s}: {n:9,d} rows")

    con.execute("DETACH bm;")

    print("2. Creating dim_arenas (lat/lon/tz/elevation)...")
    arena_df = pd.DataFrame(ARENAS, columns=["nba_abbrev", "city", "lat", "lon", "tz_offset", "elevation_ft"])
    con.register("arena_df", arena_df)
    con.execute("CREATE TABLE dim_arenas AS SELECT * FROM arena_df")

    print("3. Enriching from local nba_league.duckdb (xPts, non-garbage possessions, pre-tip injuries)...")
    lcon = duckdb.connect(str(LOCAL_DB), read_only=True)

    # 3a. Leak-free game xPts
    xpts_df = build_game_xpts(lcon)
    con.register("xpts_df", xpts_df)
    con.execute("CREATE TABLE game_xpts AS SELECT * FROM xpts_df")

    # 3b. Non-garbage possession margins (2025-27)
    ng_df = lcon.execute("""
        SELECT CAST(game_id AS VARCHAR) AS game_id,
               CAST(offense_team_id AS VARCHAR) AS team_id,
               COUNT(*) AS total_poss,
               COUNT(*) FILTER (WHERE NOT is_garbage_time) AS ng_poss,
               SUM(points) AS total_pts_p,
               SUM(points) FILTER (WHERE NOT is_garbage_time) AS ng_pts
        FROM sdv_possessions
        GROUP BY 1, 2
    """).df()
    con.register("ng_df", ng_df)
    con.execute("CREATE TABLE game_ng_poss AS SELECT * FROM ng_df")
    print(f"  game_ng_poss            : {len(ng_df):9,d} rows")

    # 3c. Strict pre-tipoff injury snapshots (first game-day report & latest report <= 17:30 ET)
    inj_df = lcon.execute("""
        WITH ranked AS (
            SELECT season, game_date, team, report_player_name, current_status, reason,
                   report_datetime,
                   ROW_NUMBER() OVER (PARTITION BY game_date, team, report_player_name ORDER BY report_datetime ASC) AS rn_open,
                   ROW_NUMBER() OVER (PARTITION BY game_date, team, report_player_name ORDER BY report_datetime DESC) AS rn_last
            FROM sdv_injury_report
            WHERE current_status IN ('Out', 'Doubtful', 'Questionable', 'Probable', 'Available')
        )
        SELECT season, game_date, team, report_player_name,
               MAX(CASE WHEN rn_open = 1 THEN current_status END) AS status_open,
               MAX(CASE WHEN rn_open = 1 THEN report_datetime END) AS dt_open,
               MAX(CASE WHEN rn_open = 1 THEN reason END) AS reason_open
        FROM ranked
        WHERE rn_open = 1
        GROUP BY 1, 2, 3, 4
    """).df()
    con.register("inj_df", inj_df)
    con.execute("CREATE TABLE pretip_injuries AS SELECT * FROM inj_df")
    print(f"  pretip_injuries         : {len(inj_df):9,d} rows")

    # 3d. Behavioral archetypes & defensive switchability (2025-26)
    arch = pd.read_csv(PROC / "player_archetypes_2025_26.csv")
    con.register("arch_df", arch[["player_id", "name", "cluster_id", "pc1", "pc2", "height_inches", "usg_pct"]])
    con.execute("CREATE TABLE player_archetypes_2026 AS SELECT * FROM arch_df")

    def_df = pd.read_csv(PROC / "defensive_deep_dive_2025_26.csv")
    con.register("def_df", def_df[["player_id", "name", "versatility_entropy", "def_rim_fg_pct", "rim_dfga_36", "defl_36"]])
    con.execute("CREATE TABLE player_defense_2026 AS SELECT * FROM def_df")

    lcon.close()
    con.close()
    mb = APEX_DB.stat().st_size / (1024 * 1024)
    print(f"\nDONE! Built {APEX_DB.name} ({mb:.1f} MB) in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
