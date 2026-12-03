#!/usr/bin/env python3
"""
Build Unified NBA League DuckDB Lakehouse (data/lakehouse/nba_league.duckdb).
Registers and materializes clean, crosswalked tables across:
  - SportsDataverse (Tracking, Synergy, Matchups, Hustle, Lineups, Shots, Possessions, Combine, Injuries)
  - PBPStats (247-col Player/Team/Opponent totals for 2025-26 Reg, 2025-26 Playoffs, 2026-27 Live)
  - BillMill Remote DuckDB extracts (Dunks & Threes Actual & Expected EPM, Daily EPM, OpenRAPM,
    Cleaning the Glass Team Summary, ESPN Net Points, Betting Lines, Salaries, Game Rotations)
  - Basketball-Reference (BPM/VORP/WS, Team Four Factors, Payrolls, 85-year League History)
  - ESPN Live (2026-27 Standings)
  - Shufinskiy Multi-Source Archive & Hugging Face ATS Closing Lines
  - Verified Web Leaderboards (DARKO DPM, nbarapm Time-Decay RAPM, BBall Index LEBRON)
"""

import json
from pathlib import Path
import duckdb
import pandas as pd

BASE_DIR = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
RAW_DIR = BASE_DIR / "data" / "raw"
DB_PATH = BASE_DIR / "data" / "lakehouse" / "nba_league.duckdb"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def build() -> None:
    if DB_PATH.exists():
        DB_PATH.unlink()

    con = duckdb.connect(str(DB_PATH))

    def load_pq(table_name: str, rel_glob: str, add_season_from_name: bool = False) -> int:
        paths = sorted(RAW_DIR.glob(rel_glob))
        if not paths:
            return 0
        str_paths = [str(p) for p in paths]
        if add_season_from_name:
            # Union with filename column to derive season cleanly
            con.execute(
                f"""
                CREATE OR REPLACE TABLE {table_name} AS
                SELECT *,
                    regexp_extract(filename, '([0-9]{{4}})\\.parquet$', 1) AS file_season
                FROM read_parquet({str_paths}, union_by_name=true, filename=true)
                """
            )
        else:
            con.execute(
                f"""
                CREATE OR REPLACE TABLE {table_name} AS
                SELECT * FROM read_parquet({str_paths}, union_by_name=true)
                """
            )
        cnt = con.execute(f"SELECT COUNT(*) FROM {table_name}").fetchone()[0]
        cols = len(con.execute(f"DESCRIBE {table_name}").fetchall())
        print(f"  Loaded {table_name:36s}: {cnt:10,d} rows x {cols:3d} cols ({len(paths)} files)")
        return cnt

    print("=== Materializing Unified NBA League DuckDB Lakehouse ===")
    # 1. Core BillMill / Dunks&Threes / OpenRAPM / CTG / ESPN Net Points / Salaries / Betting
    for name in [
        "players",
        "team_seasons",
        "epm",
        "epm_daily",
        "epm_predictive",
        "epm_predictive_daily",
        "team_epm",
        "team_epm_daily",
        "openrapm",
        "team_openrapm",
        "team_openrapm_daily",
        "ctg_team_summary",
        "net_pts_season",
        "espn_net_points_player_box",
        "bbref_salaries",
        "betting_lines",
        "four_factors",
        "game_rotations",
        "espn_injuries",
        "games",
        "schedule",
        "team_game_logs",
        "player_game_logs",
        "player_season_stats_per_game",
    ]:
        load_pq(f"bm_{name}", f"billmill/{name}.parquet")

    # 2. PBPStats
    load_pq("pbp_player_totals", "pbpstats/player_totals_20*.parquet")
    load_pq("pbp_player_totals_playoffs", "pbpstats/player_totals_playoffs_*.parquet")
    load_pq("pbp_team_totals", "pbpstats/team_totals_20*.parquet")
    load_pq("pbp_opponent_totals", "pbpstats/opponent_totals_20*.parquet")
    load_pq("pbp_games", "pbpstats/games_*.parquet")

    # 3. SportsDataverse Tracking, Synergy, Matchups, Hustle, Lineups, Shots, Possessions, Combine
    load_pq("sdv_player_master", "sportsdataverse/nba_stats_leaguedash/player_master_*.parquet", True)
    load_pq("sdv_team_master", "sportsdataverse/nba_stats_leaguedash/team_master_*.parquet", True)
    load_pq("sdv_lineups_master", "sportsdataverse/nba_stats_leaguedash/lineups_master_*.parquet", True)
    for pt in [
        "drives", "catchshoot", "pullupshot", "passing", "possessions",
        "defense", "rebounding", "speeddistance", "painttouch", "elbowtouch",
        "posttouch", "efficiency"
    ]:
        load_pq(f"sdv_pt_{pt}", f"sportsdataverse/nba_stats_leaguedash/player_tracking_{pt}_*.parquet", True)

    load_pq("sdv_synergy_all", "sportsdataverse/nba_stats_synergy/*.parquet", True)
    load_pq("sdv_matchups_season", "sportsdataverse/nba_stats_matchups/leagueseasonmatchups_*.parquet", True)
    load_pq("sdv_matchups_rollup", "sportsdataverse/nba_stats_matchups/matchupsrollup_*.parquet", True)
    load_pq("sdv_hustle_player", "sportsdataverse/nba_stats_hustle/leaguehustlestatsplayer_*.parquet", True)
    load_pq("sdv_hustle_team", "sportsdataverse/nba_stats_hustle/leaguehustlestatsteam_*.parquet", True)
    load_pq("sdv_shots", "sportsdataverse/nba_stats_shots/shots_*.parquet", True)
    load_pq("sdv_possessions", "sportsdataverse/nba_stats_possessions/nba_possessions_*.parquet", True)
    load_pq("sdv_combine_anthro", "sportsdataverse/nba_stats_draft_combine/draftcombineplayeranthro_*.parquet", True)
    load_pq("sdv_combine_drills", "sportsdataverse/nba_stats_draft_combine/draftcombinedrillresults_*.parquet", True)
    load_pq("sdv_injury_report", "sportsdataverse/nba_stats_injury_report/*.parquet", True)
    load_pq("sdv_espn_pbp", "sportsdataverse/espn_nba_pbp/play_by_play_*.parquet", True)

    # 4. Basketball-Reference, ESPN Live, Shufinskiy, Hugging Face
    load_pq("bref_adv_2026", "bref/advanced_players_2025_26.parquet")
    load_pq("bref_adv_2027", "bref/advanced_players_2026_27.parquet")
    load_pq("bref_team_2026", "bref/team_advanced_2025_26.parquet")
    load_pq("bref_team_2027", "bref/team_advanced_2026_27.parquet")
    load_pq("bref_payrolls_2027", "bref/bref_team_payrolls_2026_27.parquet")
    load_pq("bref_contracts_2027", "bref/bref_player_contracts_2026_27.parquet")
    load_pq("bref_league_history", "bref/bref_league_averages.parquet")
    load_pq("espn_standings_2027", "espn/standings_2026_27.parquet")
    load_pq("hf_closing_lines_2026", "huggingface/closing_lines_ats_2025_26.parquet")
    load_pq("shuf_matchups_2026", "shufinskiy/matchups_2025.parquet")

    # 5. Verified Web Leaderboards (DARKO, nbarapm, LEBRON, + AWS Inside the Game if captured)
    web_path = RAW_DIR / "web_leaderboards" / "impact_leaderboards.json"
    if web_path.exists():
        wb = json.loads(web_path.read_text())
        for k, rows in wb.items():
            if isinstance(rows, list) and rows:
                df = pd.DataFrame(rows)
                con.execute(f"CREATE OR REPLACE TABLE web_{k} AS SELECT * FROM df")
                print(f"  Loaded web_{k:32s}: {len(df):10,d} rows x {len(df.columns):3d} cols")

    aws_path = RAW_DIR / "web_leaderboards" / "aws_inside_the_game.json"
    if aws_path.exists():
        aw = json.loads(aws_path.read_text())
        for k, rows in aw.items():
            if isinstance(rows, list) and rows:
                df = pd.DataFrame(rows)
                con.execute(f"CREATE OR REPLACE TABLE aws_{k} AS SELECT * FROM df")
                print(f"  Loaded aws_{k:32s}: {len(df):10,d} rows x {len(df.columns):3d} cols")

    # Summary
    tbls = con.execute("SHOW TABLES").df()["name"].tolist()
    total_rows = sum(con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in tbls)
    print(f"\n=== LAKEHOUSE READY: {DB_PATH} ===")
    print(f"Total tables: {len(tbls)} | Total rows across tables: {total_rows:,} | DB Size: {DB_PATH.stat().st_size / (1024*1024):.1f} MB")
    con.close()


if __name__ == "__main__":
    build()
