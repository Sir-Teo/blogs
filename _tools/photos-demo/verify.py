#!/usr/bin/env python3
"""
Verification suite for assets/data/photos/overview.json, atlas25k.bin, and post prose.
"""
import json
import os
import re
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from privacy import private_tokens  # noqa: E402

import coarsen  # noqa: E402

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATA_PATH = os.path.join(REPO_ROOT, "assets", "data", "photos", "overview.json")
BIN_PATH = os.path.join(REPO_ROOT, "assets", "data", "photos", "atlas25k.bin")
GEO_PATH = os.path.join(REPO_ROOT, "assets", "data", "photos", "geo16k.bin")
POST_PATH = os.path.join(REPO_ROOT, "_posts", "2026-12-01-reading-my-own-apple-photos-library.markdown")


def main():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        D = json.load(f)
    raw = json.dumps(D, ensure_ascii=False)

    # Generic patterns are listed here; personal values live in a git-ignored local file.
    forbidden = ["IMG_", "DSC0", ".jpeg", ".heic", ".mov", "@gmail", "@", "/Users/"] + private_tokens("photos")
    for tok in forbidden:
        assert tok.lower() not in raw.lower(), f"PRIVACY VIOLATION: found {tok!r} in overview.json"

    uuid_pat = re.compile(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
    assert not uuid_pat.search(raw), "PRIVACY VIOLATION: UUID found in overview.json"

    # Published places and dates stay coarse: 0.25-degree cells and months.
    assert not re.search(r"\d{4}-\d{2}-\d{2}", raw.replace(D["meta"]["generated"], "")), "PRIVACY VIOLATION: exact date in overview.json"
    for leg in D["atlas"]["legs"]:
        assert leg["day"] == coarsen.month_day(leg["day"]), "PRIVACY VIOLATION: exact day in a travel leg"
        for place, la, lo in (("from", "la1", "lo1"), ("to", "la2", "lo2")):
            if leg[place] == "En route":
                assert coarsen.is_snapped(leg[la]) and coarsen.is_snapped(leg[lo]), "PRIVACY VIOLATION: precise leg endpoint"
    assert sum(y["miles"] for y in D["atlas"]["years"]) == D["atlas"]["stats"]["total_miles"]
    geo_raw = Path(GEO_PATH).read_bytes()
    prev_day = 0
    for la, lo, *_, day, _hub in struct.iter_unpack("<hhBBBBBHHB", geo_raw):
        assert coarsen.is_snapped(la / 32767 * 90) and coarsen.is_snapped(lo / 32767 * 180), "PRIVACY VIOLATION: coordinate off the 0.25-degree grid"
        assert day == coarsen.month_day(day) and day >= prev_day, "PRIVACY VIOLATION: exact day in geo16k.bin"
        prev_day = day

    M = D["meta"]
    assert M["active_personal"] == M["photos"] + M["videos"]
    assert M["zasset_total"] == M["active_personal"] + M["shared_album_assets"] + M["syndication_assets"] + M["trashed_assets"] + M["other_scope_assets"]
    assert M["thumbs_sampled"] == M["photos"]
    assert M["atlas_bin_count"] == M["photos"]

    bin_sz = os.path.getsize(BIN_PATH)
    assert bin_sz == M["photos"] * 34, f"atlas25k.bin size {bin_sz} != {M['photos']*34}"
    lat_path = os.path.join(REPO_ROOT, "assets", "data", "photos", "latent3d.bin")
    assert os.path.isfile(lat_path), "Missing latent3d.bin"
    assert os.path.getsize(lat_path) == M["photos"] * 12, f"latent3d.bin size mismatch"
    geo_sz = os.path.getsize(GEO_PATH)
    assert geo_sz == D["atlas"]["stats"]["gps_count"] * 14, f"geo16k.bin size {geo_sz} != {D['atlas']['stats']['gps_count']*14}"
    world_path = os.path.join(REPO_ROOT, "assets", "data", "photos", "world_geo.json")
    assert os.path.isfile(world_path), "Missing world_geo.json"
    with open(world_path, "r", encoding="utf-8") as wf:
        WGEO = json.load(wf)
    assert len(WGEO["land"]) + len(WGEO["visited"]) >= 400, "Expected high-res Natural Earth rings"
    assert len(WGEO["us_states"]) == 51, f"Expected 51 US state polygons, got {len(WGEO['us_states'])}"
    assert len(D["atlas"]["years"]) == 8, "Expected 8 year summaries (2019-2026)"
    assert len(D["vision"]["all_tags"]) >= 120, f"Expected >=120 Vision tags, got {len(D['vision']['all_tags'])}"

    # Verify two-tier Morton WebP sprite pyramid
    tiles_dir = os.path.join(REPO_ROOT, "assets", "data", "photos", "tiles")
    t_meta = D["embedding"]["tiles"]
    t0_tot = 0
    for s0 in range(t_meta["t0"]["count"]):
        p = os.path.join(tiles_dir, f"t0_{s0}.webp")
        assert os.path.isfile(p) and os.path.getsize(p) > 4096, f"Missing/tiny Tier-0 tile {p}"
        t0_tot += os.path.getsize(p)
    t1_tot = 0
    for ti in range(t_meta["t1"]["count"]):
        p = os.path.join(tiles_dir, f"t1_{ti:02d}.webp")
        assert os.path.isfile(p) and os.path.getsize(p) > 4096, f"Missing/tiny Tier-1 tile {p}"
        t1_tot += os.path.getsize(p)
    pyr_mb = (t0_tot + t1_tot) / (1024 * 1024)
    assert pyr_mb < 9.5, f"WebP pyramid unexpectedly large: {pyr_mb:.2f} MB"
    slots = set()
    for col, row in struct.iter_unpack("<4xBB28x", Path(BIN_PATH).read_bytes()):
        assert col < t_meta["grid_cols"] and row < t_meta["grid_rows"]
        slots.add((col, row))
    assert len(slots) == M["photos"], "Photo Wall has overlapping tiles"
    assert len(t_meta["t1"]["bboxes"]) == t_meta["t1"]["count"]

    # Verify full appendix tables
    APP = D["appendix"]
    assert len(APP["cameras"]) >= 8
    assert len(APP["lenses"]) >= 15
    assert len(APP["vision_top"]) == 60
    assert len(APP["sqlite_tables"]) == 10

    E = D["embedding"]
    assert E["n_embedded"] == M["photos"]
    assert len(E["clusters"]) == 14
    assert sum(c["count"] for c in E["clusters"]) == M["photos"]
    assert len(E["probes"]) == 8
    assert len(E["kde"]) == E["kde_size"] ** 2
    assert 0.55 < E["clip_vs_apple_r"] < 0.75

    S = D["storage"]
    assert sum(b["count"] for b in S["media_bars"]) == M["active_personal"]
    assert abs(sum(b["gb"] for b in S["media_bars"]) - S["cloud_bytes_gb"]) <= 0.1
    assert abs(sum(b["gb"] for b in S["local_ssd_bars"]) - S["pkg_total_gb"]) <= 0.1

    T = D["timeline"]
    assert len(T["months"]) == 96
    assert sum(m["total"] for m in T["months"]) + M["pre_2019_assets"] == M["active_personal"]

    A = D["atlas"]
    assert A["stats"]["gps_count"] + A["stats"]["no_gps_count"] == M["active_personal"]
    assert A["stats"]["countries_count"] == 8
    assert A["stats"]["us_states_count"] == 42 and A["stats"]["has_dc"]

    AI = D["ai"]
    assert sum(d["n"] for d in AI["deciles"]) == M["photos"]
    assert AI["engagement"]["never_viewed"] + AI["engagement"]["viewed"] == M["active_personal"]
    assert len(AI["favorites"]) == 4 and len(AI["top3"]) == 3

    needles = [
        f"{M['active_personal']:,}", f"{M['photos']:,}", f"{M['videos']:,}",
        str(S["cloud_bytes_gb"]), str(S["local_orig_gb"]), str(S["pkg_total_gb"]),
        f"{A['stats']['total_miles']:,}", f"{A['stats']['gps_count']:,}",
        f"{E['ded_nn_purity']}%", f"{E['clip_vs_apple_r']:.3f}",
        f"{AI['engagement']['never_viewed_pct']}%", f"{t_meta['grid_cols']}×{t_meta['grid_rows']}",
        "1,848", "1,644",
    ]
    zh_path = Path(REPO_ROOT) / "_zh/2026/12/01/reading-my-own-apple-photos-library.markdown"
    tokens = private_tokens("photos")
    for path in (Path(POST_PATH), zh_path):
        post_txt = path.read_text(encoding="utf-8")
        for tok in tokens:
            assert tok not in post_txt.lower(), "POST PRIVACY VIOLATION: a private value is in the post"
        for needle in needles:
            assert needle in post_txt, f"Expected verified number {needle!r} in {path}"

    print(f"ALL V4 ZERO-SUBSAMPLING CHECKS PASSED ({os.path.getsize(DATA_PATH)/1024:.1f} KB JSON + {bin_sz/1024:.1f} KB BIN + {geo_sz/1024:.1f} KB GEO + {pyr_mb:.2f} MB WEBP).")


if __name__ == "__main__":
    main()
