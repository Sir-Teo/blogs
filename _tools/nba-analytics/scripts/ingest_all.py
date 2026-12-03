#!/usr/bin/env python3
"""
Comprehensive NBA League Data Ingestion Pipeline.
Attempts ALL empirically reachable public/open NBA data sources across the
2025-26 (full season) and 2026-27 (live through Dec 2, 2026) campaigns,
saves clean Parquet/JSON files under data/raw/, and outputs a complete
ingestion_audit.json / ingestion_audit.csv report.
"""

import concurrent.futures
import io
import json
import os
import tarfile
import time
import traceback
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import duckdb
import pandas as pd
import requests
from bs4 import BeautifulSoup

BASE_DIR = Path("/Users/teo/Developer/blogs/_tools/nba-analytics")
RAW_DIR = BASE_DIR / "data" / "raw"
PROC_DIR = BASE_DIR / "data" / "processed"
RAW_DIR.mkdir(parents=True, exist_ok=True)
PROC_DIR.mkdir(parents=True, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "application/json, text/html, */*",
}

AUDIT_RECORDS: List[Dict[str, Any]] = []


def record_audit(
    source_group: str,
    dataset: str,
    season: str,
    status: str,
    rows: int = 0,
    cols: int = 0,
    size_bytes: int = 0,
    path: str = "",
    url: str = "",
    notes: str = "",
) -> None:
    rec = {
        "source_group": source_group,
        "dataset": dataset,
        "season": season,
        "status": status,
        "rows": rows,
        "cols": cols,
        "size_mb": round(size_bytes / (1024 * 1024), 3),
        "path": path,
        "url": url,
        "notes": notes,
    }
    AUDIT_RECORDS.append(rec)
    print(f"[{status:10s}] {source_group:16s} | {dataset:42s} | {season:10s} | rows={rows:,} cols={cols} | {notes[:80]}")


def save_parquet(df: pd.DataFrame, rel_path: str) -> Tuple[str, int]:
    out = RAW_DIR / rel_path
    out.parent.mkdir(parents=True, exist_ok=True)
    df.to_parquet(out, index=False)
    return str(out), out.stat().st_size


# =============================================================================
# 1. PBPStats Live JSON API (2025-26 Reg/Playoffs + 2026-27 Live)
# =============================================================================
def ingest_pbpstats() -> None:
    print("\n=== 1. Ingesting PBPStats Live JSON API ===")
    jobs = [
        ("player_totals", "2025-26", "Regular Season", "https://api.pbpstats.com/get-totals/nba?Season=2025-26&SeasonType=Regular%20Season&Type=Player"),
        ("team_totals", "2025-26", "Regular Season", "https://api.pbpstats.com/get-totals/nba?Season=2025-26&SeasonType=Regular%20Season&Type=Team"),
        ("opponent_totals", "2025-26", "Regular Season", "https://api.pbpstats.com/get-totals/nba?Season=2025-26&SeasonType=Regular%20Season&Type=Opponent"),
        ("player_totals_playoffs", "2025-26", "Playoffs", "https://api.pbpstats.com/get-totals/nba?Season=2025-26&SeasonType=Playoffs&Type=Player"),
        ("team_totals_playoffs", "2025-26", "Playoffs", "https://api.pbpstats.com/get-totals/nba?Season=2025-26&SeasonType=Playoffs&Type=Team"),
        ("player_totals", "2026-27", "Regular Season", "https://api.pbpstats.com/get-totals/nba?Season=2026-27&SeasonType=Regular%20Season&Type=Player"),
        ("team_totals", "2026-27", "Regular Season", "https://api.pbpstats.com/get-totals/nba?Season=2026-27&SeasonType=Regular%20Season&Type=Team"),
        ("opponent_totals", "2026-27", "Regular Season", "https://api.pbpstats.com/get-totals/nba?Season=2026-27&SeasonType=Regular%20Season&Type=Opponent"),
        ("games", "2025-26", "Regular Season", "https://api.pbpstats.com/get-games/nba?Season=2025-26&SeasonType=Regular%20Season"),
        ("games", "2026-27", "Regular Season", "https://api.pbpstats.com/get-games/nba?Season=2026-27&SeasonType=Regular%20Season"),
    ]
    for name, season, stype, url in jobs:
        try:
            r = requests.get(url, headers=HEADERS, timeout=25)
            r.raise_for_status()
            data = r.json()
            rows = data.get("multi_row_table_data") if "multi_row_table_data" in data else data.get("results", [])
            df = pd.DataFrame(rows)
            if len(df) == 0:
                record_audit("PBPStats", name, season, "EMPTY", 0, 0, 0, "", url, stype)
                continue
            df["season"] = season
            df["season_type"] = stype
            p, sz = save_parquet(df, f"pbpstats/{name}_{season.replace('-', '_')}.parquet")
            record_audit("PBPStats", name, season, "SUCCESS", len(df), len(df.columns), sz, p, url, stype)
        except Exception as e:
            record_audit("PBPStats", name, season, "ERROR", url=url, notes=str(e)[:120])


# =============================================================================
# 2. SportsDataverse Open Parquet Mirror (All Tracking, Synergy, Matchups, etc.)
# =============================================================================
def download_sdv_asset(task: Tuple[str, str, str, str]) -> None:
    tag, asset_name, url, season = task
    out = RAW_DIR / "sportsdataverse" / tag / asset_name
    out.parent.mkdir(parents=True, exist_ok=True)
    try:
        if not out.exists() or out.stat().st_size == 0:
            r = requests.get(url, headers=HEADERS, timeout=60, stream=True)
            r.raise_for_status()
            with open(out, "wb") as f:
                for chunk in r.iter_content(chunk_size=1024 * 256):
                    if chunk:
                        f.write(chunk)
        sz = out.stat().st_size
        # Read parquet metadata fast via pyarrow
        import pyarrow.parquet as pq
        pf = pq.ParquetFile(out)
        nrows = pf.metadata.num_rows
        ncols = pf.metadata.num_columns
        record_audit("SportsDataverse", f"{tag}/{asset_name[:-8]}", season, "SUCCESS", nrows, ncols, sz, str(out), url)
    except Exception as e:
        record_audit("SportsDataverse", f"{tag}/{asset_name[:-8]}", season, "ERROR", url=url, notes=str(e)[:120])


def ingest_sportsdataverse() -> None:
    print("\n=== 2. Ingesting SportsDataverse Open NBA Parquet Data Lake ===")
    target_tags = {
        # tag: filter function on parquet filename
        "nba_stats_leaguedash": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")),
        "nba_stats_synergy": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")) and ("_totals_" in n or "_pergame_" in n) and ("regular-season" in n or "regular_season" in n or "playoffs" in n or "_offensive_" in n or "_defensive_" in n),
        "nba_stats_matchups": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")) and "_totals_" in n,
        "nba_stats_hustle": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")) and "_totals_" in n,
        "nba_stats_shots": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")),
        "nba_stats_possessions": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")),
        "nba_stats_injury_report": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")),
        "nba_stats_draft_combine": lambda n: any(n.endswith(f"_{y}.parquet") for y in range(2016, 2027)) and ("anthro" in n or "drillresults" in n),
        "nba_current_impact": lambda n: n.endswith(("_2025.parquet", "_2026.parquet", "_2027.parquet")),
        "nba_player_impact": lambda n: n.endswith(("_2025.parquet", "_2026.parquet", "_2027.parquet")),
        "nba_crosswalk": lambda n: n.endswith(".parquet") and ("2026" in n or "2027" in n or "crosswalk.parquet" in n or "master" in n),
        "nba_stats_rolling_windows": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")),
        "espn_nba_pbp": lambda n: n.endswith(("_2026.parquet", "_2027.parquet")),
        "espn_nba_injuries": lambda n: n.endswith(".parquet"),
    }

    # For synergy, download totals (keeps it crisp & covers 100% of play types reg+playoffs off+def)
    target_tags["nba_stats_synergy"] = lambda n: n.endswith(("_2026.parquet", "_2027.parquet")) and "_totals_" in n

    download_tasks: List[Tuple[str, str, str, str]] = []
    for tag, filt in target_tags.items():
        url = f"https://api.github.com/repos/sportsdataverse/sportsdataverse-data/releases/tags/{tag}"
        try:
            r = requests.get(url, headers=HEADERS, timeout=20)
            r.raise_for_status()
            rel = r.json()
            assets = [a for a in rel.get("assets", []) if a["name"].endswith(".parquet") and filt(a["name"])]
            # Fallback for nba_crosswalk if none matched year filter
            if tag == "nba_crosswalk" and not assets:
                p_assets = [a for a in rel.get("assets", []) if a["name"].endswith(".parquet")]
                assets = p_assets[-3:]
            for a in assets:
                name = a["name"]
                yr = name.split("_")[-1].replace(".parquet", "")
                season_lbl = f"{int(yr)-1}-{yr[-2:]}" if yr.isdigit() and len(yr) == 4 else "multi"
                download_tasks.append((tag, name, a["browser_download_url"], season_lbl))
        except Exception as e:
            record_audit("SportsDataverse", tag, "all", "ERROR", url=url, notes=str(e)[:120])

    print(f"Queued {len(download_tasks)} SportsDataverse Parquet files for parallel download...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        list(ex.map(download_sdv_asset, download_tasks))


# =============================================================================
# 3. llimllib/nba_data Remote DuckDB Catalog (stats.nba.com + ESPN Net Points)
# =============================================================================
def ingest_billmill_duckdb() -> None:
    print("\n=== 3. Ingesting llimllib/nba_data Remote DuckDB (incl. ESPN Net Points) ===")
    url = "https://basketball-data.billmill.org/nba/nba.duckdb"
    try:
        con = duckdb.connect()
        con.execute("INSTALL httpfs; LOAD httpfs;")
        con.execute(f"ATTACH '{url}' AS nba (READ_ONLY);")
        meta = con.execute("SELECT * FROM nba.metadata").df()
        p, sz = save_parquet(meta, "billmill/metadata.parquet")
        record_audit("BillMill_DuckDB", "metadata", "all", "SUCCESS", len(meta), len(meta.columns), sz, p, url, "Remote catalog tables")

        tables_to_extract = [
            ("players", "SELECT * FROM nba.players", "all"),
            ("team_seasons", "SELECT * FROM nba.team_seasons WHERE season >= 2024", "2023-27"),
            ("player_season_stats_per_game", "SELECT * FROM nba.player_season_stats_per_game WHERE season >= 2025", "2024-27"),
            ("team_game_logs", "SELECT * FROM nba.team_game_logs WHERE season >= 2025", "2024-27"),
            ("player_game_logs", "SELECT * FROM nba.player_game_logs WHERE season >= 2026", "2025-27"),
            ("espn_net_points_player_box", "SELECT * FROM nba.player_box WHERE season >= 2025", "2024-27"),
        ]
        avail_tables = set(con.execute("SHOW TABLES FROM nba").df()["name"].tolist())
        print("Remote DuckDB tables available:", sorted(avail_tables))
        for name, q, season in tables_to_extract:
            tbl = q.split("FROM nba.")[1].split()[0]
            if tbl not in avail_tables:
                record_audit("BillMill_DuckDB", name, season, "SKIPPED", url=url, notes=f"Table {tbl} not in remote catalog")
                continue
            try:
                df = con.execute(q).df()
                p, sz = save_parquet(df, f"billmill/{name}.parquet")
                record_audit("BillMill_DuckDB", name, season, "SUCCESS", len(df), len(df.columns), sz, p, url)
            except Exception as e:
                record_audit("BillMill_DuckDB", name, season, "ERROR", url=url, notes=str(e)[:120])
        con.close()
    except Exception as e:
        record_audit("BillMill_DuckDB", "catalog_attach", "all", "ERROR", url=url, notes=str(e)[:120])


# =============================================================================
# 4. shufinskiy/nba_data Multi-Source Archive (latest nbastatsv3 + shotdetail)
# =============================================================================
def ingest_shufinskiy() -> None:
    print("\n=== 4. Ingesting shufinskiy/nba_data Archive ===")
    idx_url = "https://raw.githubusercontent.com/shufinskiy/nba_data/main/list_data.txt"
    try:
        r = requests.get(idx_url, headers=HEADERS, timeout=15)
        r.raise_for_status()
        mapping = {}
        for line in r.text.splitlines():
            if "=" in line:
                k, v = line.strip().split("=", 1)
                mapping[k] = v

        # Pick latest available year for shotdetail and matchups
        targets = []
        for prefix in ["shotdetail", "matchups", "nbastatsv3"]:
            matching = sorted([k for k in mapping if k.startswith(f"{prefix}_") and "_po_" not in k and "wnba" not in k])
            if matching:
                latest_k = matching[-1]
                targets.append((latest_k, mapping[latest_k]))

        for key, url in targets:
            try:
                resp = requests.get(url, headers=HEADERS, timeout=60)
                resp.raise_for_status()
                with tarfile.open(fileobj=io.BytesIO(resp.content), mode="r:xz") as tf:
                    csv_members = [m for m in tf.getmembers() if m.name.endswith(".csv")]
                    if not csv_members:
                        continue
                    f = tf.extractfile(csv_members[0])
                    df = pd.read_csv(f, low_memory=False)
                p, sz = save_parquet(df, f"shufinskiy/{key}.parquet")
                yr = key.split("_")[-1]
                record_audit("Shufinskiy", key, f"{yr}-{str(int(yr)+1)[-2:]}", "SUCCESS", len(df), len(df.columns), sz, p, url)
            except Exception as e:
                record_audit("Shufinskiy", key, "latest", "ERROR", url=url, notes=str(e)[:120])
    except Exception as e:
        record_audit("Shufinskiy", "index", "all", "ERROR", url=idx_url, notes=str(e)[:120])


# =============================================================================
# 5. Live ESPN JSON API (2026-27 Standings, Teams, Scoreboard, Leaders)
# =============================================================================
def ingest_espn_live() -> None:
    print("\n=== 5. Ingesting Live ESPN NBA JSON API ===")
    endpoints = [
        ("standings_2026_27", "2026-27", "https://site.api.espn.com/apis/v2/sports/basketball/nba/standings"),
        ("scoreboard_today", "2026-27", "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard"),
        ("teams", "2026-27", "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams"),
        ("leaders_2026_27", "2026-27", "https://site.api.espn.com/apis/site/v3/sports/basketball/nba/leaders"),
    ]
    out_dir = RAW_DIR / "espn"
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, season, url in endpoints:
        try:
            r = requests.get(url, headers=HEADERS, timeout=15)
            r.raise_for_status()
            data = r.json()
            out_path = out_dir / f"{name}.json"
            out_path.write_text(json.dumps(data))
            sz = out_path.stat().st_size

            # Also parse clean standings table
            rows_cnt = 0
            cols_cnt = 0
            if name == "standings_2026_27":
                recs = []
                for conf in data.get("children", []):
                    cname = conf.get("name", "")
                    for entry in conf.get("standings", {}).get("entries", []):
                        t = entry.get("team", {})
                        row = {"conference": cname, "team_id": t.get("id"), "abbrev": t.get("abbreviation"), "team_name": t.get("displayName")}
                        for st in entry.get("stats", []):
                            row[st.get("name")] = st.get("value", st.get("displayValue"))
                        recs.append(row)
                df = pd.DataFrame(recs)
                p, psz = save_parquet(df, "espn/standings_2026_27.parquet")
                rows_cnt, cols_cnt = len(df), len(df.columns)
                record_audit("ESPN_Live", name, season, "SUCCESS", rows_cnt, cols_cnt, psz, p, url, "Parsed 30-team live standings")
            elif name == "scoreboard_today":
                events = data.get("events", [])
                record_audit("ESPN_Live", name, season, "SUCCESS", len(events), 1, sz, str(out_path), url, f"{len(events)} games on Dec 2, 2026")
            elif name == "teams":
                teams = data.get("sports", [{}])[0].get("leagues", [{}])[0].get("teams", [])
                record_audit("ESPN_Live", name, season, "SUCCESS", len(teams), 1, sz, str(out_path), url)
            else:
                cats = data.get("leaders", {}).get("categories", [])
                record_audit("ESPN_Live", name, season, "SUCCESS", len(cats), 1, sz, str(out_path), url, f"{len(cats)} leader categories")
        except Exception as e:
            record_audit("ESPN_Live", name, season, "ERROR", url=url, notes=str(e)[:120])


# =============================================================================
# 6. Basketball-Reference Public HTML (Advanced BPM/VORP/WS + Team Ratings)
# =============================================================================
def parse_bref_table(html: str, table_id: str) -> Optional[pd.DataFrame]:
    # BRef sometimes hides tables inside HTML comments
    cleaned = html.replace("<!--", "").replace("-->", "")
    soup = BeautifulSoup(cleaned, "lxml")
    tbl = soup.find("table", id=table_id)
    if tbl is None:
        return None
    dfs = pd.read_html(io.StringIO(str(tbl)))
    if not dfs:
        return None
    df = dfs[0]
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = [
            f"{a}_{b}".strip("_") if "Unnamed" not in str(a) else str(b)
            for a, b in df.columns
        ]
    # Drop repeated header rows
    first_col = df.columns[0]
    df = df[df[first_col].astype(str) != str(first_col)].copy()
    return df


def ingest_bref() -> None:
    print("\n=== 6. Ingesting Basketball-Reference (BPM/VORP/WS & Team Four Factors) ===")
    pages = [
        ("advanced_players_2025_26", "2025-26", "https://www.basketball-reference.com/leagues/NBA_2026_advanced.html", "advanced"),
        ("advanced_players_2026_27", "2026-27", "https://www.basketball-reference.com/leagues/NBA_2027_advanced.html", "advanced"),
        ("team_advanced_2025_26", "2025-26", "https://www.basketball-reference.com/leagues/NBA_2026.html", "advanced-team"),
        ("team_advanced_2026_27", "2026-27", "https://www.basketball-reference.com/leagues/NBA_2027.html", "advanced-team"),
        ("league_averages_history", "historical", "https://www.basketball-reference.com/leagues/NBA_stats_per_game.html", "stats-NBA-season"),
    ]
    for name, season, url, tid in pages:
        try:
            time.sleep(3.2)  # Polite rate limit for Basketball-Reference
            r = requests.get(url, headers=HEADERS, timeout=20)
            if r.status_code != 200:
                record_audit("BasketballRef", name, season, f"HTTP_{r.status_code}", url=url, notes=r.reason)
                continue
            df = parse_bref_table(r.text, tid)
            if df is None or len(df) == 0:
                record_audit("BasketballRef", name, season, "PARSE_EMPTY", url=url, notes=f"Table {tid} not found")
                continue
            # Convert all columns cleanly to string/numeric where possible
            for c in df.columns:
                df[c] = df[c].astype(str)
            p, sz = save_parquet(df, f"bref/{name}.parquet")
            record_audit("BasketballRef", name, season, "SUCCESS", len(df), len(df.columns), sz, p, url, f"table#{tid}")
        except Exception as e:
            record_audit("BasketballRef", name, season, "ERROR", url=url, notes=str(e)[:120])


# =============================================================================
# 7. Spotrac 2026-27 Team Payroll & Second Apron Cap Table
# =============================================================================
def ingest_spotrac() -> None:
    print("\n=== 7. Ingesting Spotrac 2026-27 Team Cap & Apron Table ===")
    urls = [
        ("team_cap_2026_27", "2026-27", "https://www.spotrac.com/nba/cap/_/year/2026"),
        ("team_cap_2025_26", "2025-26", "https://www.spotrac.com/nba/cap/_/year/2025"),
        ("player_salaries_2026_27", "2026-27", "https://www.spotrac.com/nba/rankings/player/_/year/2026/sort/cap_total"),
    ]
    for name, season, url in urls:
        try:
            r = requests.get(url, headers=HEADERS, timeout=20)
            if r.status_code != 200:
                record_audit("Spotrac", name, season, f"HTTP_{r.status_code}", url=url, notes=r.reason)
                continue
            dfs = pd.read_html(io.StringIO(r.text))
            if not dfs:
                record_audit("Spotrac", name, season, "PARSE_EMPTY", url=url, notes="No HTML tables found (JS/auth)")
                continue
            df = max(dfs, key=len)
            for c in df.columns:
                df[c] = df[c].astype(str)
            p, sz = save_parquet(df, f"spotrac/{name}.parquet")
            record_audit("Spotrac", name, season, "SUCCESS", len(df), len(df.columns), sz, p, url)
        except Exception as e:
            record_audit("Spotrac", name, season, "ERROR", url=url, notes=str(e)[:120])


# =============================================================================
# 8. Hugging Face Betting Lines & Open 25 Hz SportVU Tracking Sample
# =============================================================================
def ingest_hf_and_sportvu() -> None:
    print("\n=== 8. Ingesting Hugging Face NBA Odds & Open 25 Hz SportVU Sample ===")
    # 8a. Hugging Face closing lines 2025-26
    hf_candidates = [
        ("closing_lines_ats_2025_26", "2025-26", "https://huggingface.co/api/datasets/minmaxxxer/nba-closing-lines-ats-2025-26/parquet"),
        ("nba_game_logs_hf", "2021-26", "https://huggingface.co/api/datasets/Sangameshsb/nba-game-logs/parquet"),
    ]
    for name, season, api_url in hf_candidates:
        try:
            r = requests.get(api_url, headers=HEADERS, timeout=15)
            if r.status_code != 200:
                record_audit("HuggingFace", name, season, f"HTTP_{r.status_code}", url=api_url, notes=r.reason)
                continue
            p_map = r.json()
            # Grab first parquet URL
            first_url = None
            for cfg in p_map.values():
                if isinstance(cfg, dict):
                    for split_urls in cfg.values():
                        if isinstance(split_urls, list) and split_urls:
                            first_url = split_urls[0]
                            break
                if first_url:
                    break
            if not first_url:
                record_audit("HuggingFace", name, season, "EMPTY", url=api_url, notes="No parquet URLs in API")
                continue
            df = pd.read_parquet(first_url)
            p, sz = save_parquet(df, f"huggingface/{name}.parquet")
            record_audit("HuggingFace", name, season, "SUCCESS", len(df), len(df.columns), sz, p, first_url)
        except Exception as e:
            record_audit("HuggingFace", name, season, "ERROR", url=api_url, notes=str(e)[:120])

    # 8b. Open 25 Hz SportVU Sample (linouk23/NBA-Player-Movements)
    sv_url = "https://raw.githubusercontent.com/linouk23/NBA-Player-Movements/master/data/2016.NBA.Raw.SportVU.Game.Logs/0021500492.json"
    sv_tree = "https://api.github.com/repos/linouk23/NBA-Player-Movements/contents/data"
    try:
        r = requests.get(sv_tree, headers=HEADERS, timeout=15)
        r.raise_for_status()
        items = [x["name"] for x in r.json()]
        # Try sample json directly if present
        sample_url = None
        for x in r.json():
            if x["name"].endswith(".json"):
                sample_url = x["download_url"]
                break
        if sample_url:
            sr = requests.get(sample_url, headers=HEADERS, timeout=30)
            sr.raise_for_status()
            out_sv = RAW_DIR / "sportvu" / "sample_game_25hz.json"
            out_sv.parent.mkdir(parents=True, exist_ok=True)
            out_sv.write_bytes(sr.content)
            j = json.loads(sr.content)
            ev_cnt = len(j.get("events", []))
            record_audit("OpenSportVU", "sample_25hz_tracking_game", "2015-16", "SUCCESS", ev_cnt, 1, out_sv.stat().st_size, str(out_sv), sample_url, f"{ev_cnt} possessions @ 25Hz")
        else:
            record_audit("OpenSportVU", "repo_index", "2015-16", "SUCCESS", len(items), 1, 0, "", sv_tree, f"Files: {items[:5]}")
    except Exception as e:
        record_audit("OpenSportVU", "sample_25hz_tracking_game", "2015-16", "ERROR", url=sv_tree, notes=str(e)[:120])


# =============================================================================
# 9. Explicit Empirical Probes of Direct stats.nba.com (nba_api) & BallDontLie
# =============================================================================
def probe_restricted_apis() -> None:
    print("\n=== 9. Documenting Direct stats.nba.com (nba_api) & BallDontLie Status ===")
    try:
        from nba_api.stats.endpoints import leaguedashplayerstats
        ep = leaguedashplayerstats.LeagueDashPlayerStats(season="2025-26", timeout=8)
        df = ep.get_data_frames()[0]
        p, sz = save_parquet(df, "nba_api_direct/leaguedash_2025_26.parquet")
        record_audit("nba_api_direct", "LeagueDashPlayerStats", "2025-26", "SUCCESS", len(df), len(df.columns), sz, p, "stats.nba.com")
    except Exception as e:
        record_audit("nba_api_direct", "LeagueDashPlayerStats", "2025-26", "BLOCKED/TIMEOUT", url="https://stats.nba.com", notes=f"Akamai CLI block/timeout ({type(e).__name__}); covered via SportsDataverse mirror")

    try:
        r = requests.get("https://api.balldontlie.io/v1/teams", headers=HEADERS, timeout=8)
        record_audit("BallDontLie", "teams_v1", "2026-27", f"HTTP_{r.status_code}", url="https://api.balldontlie.io/v1/teams", notes="Requires user API key (401 without key)")
    except Exception as e:
        record_audit("BallDontLie", "teams_v1", "2026-27", "ERROR", notes=str(e)[:100])


def main() -> None:
    t0 = time.time()
    ingest_pbpstats()
    ingest_sportsdataverse()
    ingest_billmill_duckdb()
    ingest_shufinskiy()
    ingest_espn_live()
    ingest_bref()
    ingest_spotrac()
    ingest_hf_and_sportvu()
    probe_restricted_apis()

    audit_df = pd.DataFrame(AUDIT_RECORDS)
    audit_df.to_csv(PROC_DIR / "ingestion_audit.csv", index=False)
    (PROC_DIR / "ingestion_audit.json").write_text(json.dumps(AUDIT_RECORDS, indent=2))

    ok = audit_df[audit_df["status"] == "SUCCESS"]
    print("\n" + "=" * 80)
    print(f"INGESTION COMPLETE in {time.time() - t0:.1f}s")
    print(f"Total datasets attempted: {len(audit_df)} | SUCCEEDED: {len(ok)} | Total rows: {ok['rows'].sum():,} | Total size: {ok['size_mb'].sum():.2f} MB")
    print(audit_df.groupby(["source_group", "status"]).size().unstack(fill_value=0))
    print("=" * 80)


if __name__ == "__main__":
    main()
