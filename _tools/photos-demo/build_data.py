#!/usr/bin/env python3
"""
Privacy-safe data & 25k-photo binary atlas builder for "Reading my own Apple Photos library".

Combines:
1. Read-only APFS clone of ~/Pictures/Photos Library.photoslibrary/database/Photos.sqlite
2. Cached openai/clip-vit-base-patch32 embeddings + Barnes-Hut t-SNE + K-Means(14) + 8 zero-shot probes
3. Parallel local thumbnail chromatic extraction (RGB + HSV) from resources/derivatives/
4. Read-only Luminar AI / Neo / 4 catalog totals

Outputs (strictly privacy-audited, zero PII / raw photos / filenames / UUIDs):
- assets/data/photos/overview.json  (aggregated metrics, contours, ridgelines, hubs, clusters)
- assets/data/photos/atlas25k.bin   (34 bytes per photo, month-level dates, for 60fps Canvas embedding atlas,
                                     Phototrails color wheel & movie barcode, and 365-day analemma)
"""

import bz2
import collections
import colorsys
import datetime
import json
import math
import multiprocessing
import os
import plistlib
import shutil
import sqlite3
import struct
import subprocess
import tempfile
import time

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

import coarsen

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_JSON = os.path.join(REPO_ROOT, "assets", "data", "photos", "overview.json")
OUT_BIN = os.path.join(REPO_ROOT, "assets", "data", "photos", "atlas25k.bin")
OUT_GEO = os.path.join(REPO_ROOT, "assets", "data", "photos", "geo16k.bin")
PHOTOS_LIB = os.path.expanduser("~/Pictures/Photos Library.photoslibrary")
TAXONOMY_DIR = "/System/Library/PrivateFrameworks/PhotosFormats.framework/Versions/A/Resources"
SCRATCH = os.environ.get("PHOTOS_CACHE_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache"))
CLIP_CACHE = os.path.join(SCRATCH, "photos_clip_cache.npz")
CLIP_META = os.path.join(SCRATCH, "photos_clip_meta.json")
MORTON_CACHE = os.path.join(SCRATCH, "photos_morton_grid.npz")
TILES_META = os.path.join(SCRATCH, "photos_tiles_meta.json")
APPLE_EPOCH = datetime.datetime(2001, 1, 1, tzinfo=datetime.timezone.utc)

# Curated editorial names for the 14 K-Means clusters discovered in 512-d CLIP space
CLUSTER_NAMES = {
    0: "Wildlife & Plants",
    1: "Parks, Paths & Walks",
    2: "Coastal Views & Portraits",
    3: "Scenic Overlooks & Portraits",
    4: "Everyday City Streets",
    5: "Screenshots & Documents",
    6: "Night Skylines & Stars",
    7: "Alpine Peaks & Wilderness",
    8: "Food, Plates & Dining",
    9: "Deserts, Canyons & Badlands",
    10: "Historic Architecture & Arches",
    11: "Indoor Gatherings, Close-Ups & Selfies",
    12: "Snow & Ice",
    13: "Coasts, Oceans & Sunsets",
}


def haversine_mi(la1, lo1, la2, lo2):
    R = 3958.7613
    p1, p2 = math.radians(la1), math.radians(la2)
    dp = math.radians(la2 - la1)
    dl = math.radians(lo2 - lo1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2.0 * R * math.asin(min(1.0, math.sqrt(a)))


def solar_elevation(dt_utc, lat, lon):
    doy = dt_utc.timetuple().tm_yday
    utc_hrs = dt_utc.hour + dt_utc.minute / 60.0 + dt_utc.second / 3600.0
    gamma = 2.0 * math.pi / 365.0 * (doy - 1 + (utc_hrs - 12.0) / 24.0)
    eqtime = 229.18 * (
        0.000075
        + 0.001868 * math.cos(gamma)
        - 0.032077 * math.sin(gamma)
        - 0.014615 * math.cos(2 * gamma)
        - 0.040849 * math.sin(2 * gamma)
    )
    decl = (
        0.006918
        - 0.399912 * math.cos(gamma)
        + 0.070257 * math.sin(gamma)
        - 0.006758 * math.cos(2 * gamma)
        + 0.000907 * math.sin(2 * gamma)
        - 0.002697 * math.cos(3 * gamma)
        + 0.00148 * math.sin(3 * gamma)
    )
    tst = utc_hrs * 60.0 + eqtime + 4.0 * lon
    ha = math.radians(tst / 4.0 - 180.0)
    lat_r = math.radians(lat)
    cos_z = math.sin(lat_r) * math.sin(decl) + math.cos(lat_r) * math.cos(decl) * math.cos(ha)
    return 90.0 - math.degrees(math.acos(max(-1.0, min(1.0, cos_z))))


def deref(objs, v):
    while isinstance(v, plistlib.UID):
        v = objs[v.data]
    return v


def rgb_to_hex(r, g, b):
    return "#{:02x}{:02x}{:02x}".format(
        max(0, min(255, int(round(r)))),
        max(0, min(255, int(round(g)))),
        max(0, min(255, int(round(b)))),
    )


def _sample_thumb(args):
    idx, path = args
    try:
        with Image.open(path) as im:
            im.draft("RGB", (32, 32))
            arr = np.asarray(im.convert("RGB").resize((16, 16), Image.BILINEAR), dtype=np.float32)
        pixels = arr.reshape(-1, 3) / 255.0
        mean_rgb = pixels.mean(axis=0)
        mx = pixels.max(axis=1)
        mn = pixels.min(axis=1)
        diff = mx - mn
        sat = np.where(mx > 1e-4, diff / np.maximum(mx, 1e-4), 0.0)
        lum = 0.2126 * pixels[:, 0] + 0.7152 * pixels[:, 1] + 0.0722 * pixels[:, 2]
        w = (sat ** 1.6) * (1.0 - np.abs(lum - 0.5) * 1.4).clip(0.05, 1.0)
        dom_rgb = (pixels * w[:, None]).sum(axis=0) / w.sum() if w.sum() > 0.5 else mean_rgb
        dh, ds, dv = colorsys.rgb_to_hsv(float(dom_rgb[0]), float(dom_rgb[1]), float(dom_rgb[2]))
        warm = float(mean_rgb[0] - mean_rgb[2])
        return (
            idx,
            float(mean_rgb[0] * 255), float(mean_rgb[1] * 255), float(mean_rgb[2] * 255),
            float(dom_rgb[0] * 255), float(dom_rgb[1] * 255), float(dom_rgb[2] * 255),
            float(sat.mean()), float(lum.mean()), warm, float(dh), float(ds),
        )
    except Exception:
        return None


def summarize_palette(dom_rgbs, k=5):
    if not dom_rgbs:
        return ["#888888"] * k
    arr = np.array(dom_rgbs, dtype=np.float32)
    if len(arr) <= k:
        out = [rgb_to_hex(*p) for p in arr]
        while len(out) < k:
            out.append(out[-1])
        return out
    lum = 0.2126 * arr[:, 0] + 0.7152 * arr[:, 1] + 0.0722 * arr[:, 2]
    order = np.argsort(lum)
    qs = [int(len(order) * (i + 0.5) / k) for i in range(k)]
    centers = arr[order[qs]].copy()
    for _ in range(8):
        d2 = ((arr[:, None, :] - centers[None, :, :]) ** 2).sum(axis=2)
        labels = d2.argmin(axis=1)
        for ci in range(k):
            mask = labels == ci
            if mask.any():
                centers[ci] = arr[mask].mean(axis=0)

    def sort_key(c):
        hv, sv, vv = colorsys.rgb_to_hsv(c[0] / 255.0, c[1] / 255.0, c[2] / 255.0)
        return (0.35 * vv + 0.65 * ((hv + 0.15) % 1.0)) if sv > 0.14 else (-0.5 + 0.3 * vv)

    return [rgb_to_hex(*c) for c in sorted(centers.tolist(), key=sort_key)]


def load_scene_taxonomy():
    with open(os.path.join(TAXONOMY_DIR, "scenetaxonomy.loctable"), "rb") as f:
        loc_en = plistlib.load(f).get("en", {})
    sid_map = {}
    for fname in ("PFSceneTaxonomyData_84.bz2", "PFSceneTaxonomyData_99.bz2"):
        with open(os.path.join(TAXONOMY_DIR, fname), "rb") as f:
            for ln in bz2.decompress(f.read()).decode("utf-8", errors="replace").splitlines():
                if ln.startswith("n:"):
                    parts = ln[2:].split(",")
                    sid = int(parts[0])
                    key = parts[-1]
                    label = loc_en.get(key, key)
                    sid_map[sid] = (key, label)
                    if sid >= 2 ** 31:
                        sid_map[sid - 2 ** 32] = (key, label)
    return sid_map


def dir_bytes_and_files(path):
    tot = 0
    cnt = 0
    for r, _, files in os.walk(path):
        for fn in files:
            try:
                tot += os.path.getsize(os.path.join(r, fn))
                cnt += 1
            except OSError:
                pass
    return tot, cnt


def classify_gear_group(make, model, is_screenshot):
    if is_screenshot == 1:
        return "Screenshot"
    if make == "SONY":
        return "Sony Mirrorless"
    if make == "Canon":
        return "Canon DSLR"
    if make == "NIKON CORPORATION":
        return "Nikon DSLR"
    if make in ("DJI", "Hasselblad"):
        return "DJI / Hasselblad Drone"
    if make == "Apple":
        if model and model.startswith("iPhone 15"):
            return "iPhone 15 Pro Max"
        if model and model.startswith("iPhone 12"):
            return "iPhone 12 Pro Max/12"
        if model and (model.startswith("iPhone XS") or model == "iPhone X"):
            return "iPhone X/XS Max"
        return "Other iPhone"
    return "No Camera / Saved"


def classify_broad(make, is_screenshot):
    if is_screenshot == 1:
        return "screenshot"
    if make == "SONY":
        return "sony"
    if make in ("Canon", "NIKON CORPORATION"):
        return "canon_nikon"
    if make in ("DJI", "Hasselblad"):
        return "drone"
    if make == "Apple":
        return "iphone"
    return "other"


BROAD_TO_CODE = {"iphone": 0, "sony": 1, "canon_nikon": 2, "drone": 3, "screenshot": 4, "other": 5}

METRO_HUBS = [
    ("Greater Boston, MA", "United States", 42.36, -71.06, 36, "home"),
    ("New York Metro, NY/NJ", "United States", 40.73, -73.99, 35, "home"),
    ("Philadelphia Metro, PA", "United States", 39.95, -75.17, 32, "home"),
    ("Santa Barbara, CA", "United States", 34.42, -119.80, 30, "home"),
    ("Guangdong, China", "China", 23.13, 113.26, 95, "home"),
    ("Western Fjords, Norway", "Norway", 61.50, 7.20, 180, "intl"),
    ("Torres del Paine, Chile", "Chile", -51.00, -73.01, 160, "intl"),
    ("Atacama Desert, Chile", "Chile", -22.92, -68.19, 150, "intl"),
    ("Santiago & Valparaíso, Chile", "Chile", -33.45, -70.65, 130, "intl"),
    ("Tanzania (Kilimanjaro & Serengeti)", "Tanzania", -3.05, 36.20, 260, "intl"),
    ("Hong Kong SAR", "China", 22.32, 114.17, 24, "intl"),
    ("Eastern Tibet & Deqen, China", "China", 29.00, 98.10, 220, "intl"),
    ("Qinghai & Qaidam Basin, China", "China", 37.80, 95.30, 320, "intl"),
    ("Gansu & Silk Road, China", "China", 39.80, 98.50, 240, "intl"),
    ("Chengdu & Sichuan, China", "China", 30.67, 104.07, 160, "intl"),
    ("Guilin & Guangxi, China", "China", 25.27, 110.29, 110, "intl"),
    ("Shanghai & Zhejiang, China", "China", 30.20, 121.00, 160, "intl"),
    ("Greater Khingan / Mohe, China", "China", 51.00, 122.90, 220, "intl"),
    ("Montréal, Canada", "Canada", 45.51, -73.57, 60, "intl"),
    ("Toronto & Ontario, Canada", "Canada", 43.65, -79.38, 90, "intl"),
    ("Doha, Qatar", "Qatar", 25.27, 51.61, 50, "intl"),
    ("Los Angeles, CA", "United States", 34.05, -118.25, 45, "us"),
    ("SF Bay Area, CA", "United States", 37.76, -122.38, 45, "us"),
    ("Lake Tahoe, CA/NV", "United States", 38.94, -120.05, 55, "us"),
    ("Washington, D.C.", "United States", 38.90, -77.04, 38, "us"),
    ("Virginia Beach & Outer Banks", "United States", 36.70, -75.95, 70, "us"),
    ("Badlands & Black Hills, SD/WY", "United States", 44.10, -103.20, 150, "us"),
    ("Sedona & Grand Canyon, AZ", "United States", 35.20, -111.75, 130, "us"),
    ("Utah Canyons & National Parks", "United States", 38.30, -110.80, 160, "us"),
    ("New Mexico & White Sands", "United States", 34.40, -106.50, 180, "us"),
    ("White Mountains & Maine", "United States", 44.25, -71.30, 95, "us"),
    ("Acadia & Downeast Maine", "United States", 44.50, -67.80, 90, "us"),
    ("Atlanta, GA", "United States", 33.75, -84.39, 55, "us"),
    ("Charleston & Lowcountry, SC", "United States", 32.78, -79.93, 75, "us"),
    ("Blue Ridge & Asheville, NC", "United States", 35.59, -82.55, 85, "us"),
    ("New Orleans, LA", "United States", 29.95, -90.07, 60, "us"),
    ("Houston & Dallas, TX", "United States", 31.20, -96.20, 190, "us"),
    ("Florida Coast & Keys", "United States", 27.60, -81.40, 260, "us"),
    ("Chicago & Great Lakes", "United States", 41.88, -87.63, 75, "us"),
    ("Cleveland & Pittsburgh", "United States", 41.10, -81.00, 105, "us"),
    ("Niagara Falls & Upstate NY", "United States", 43.09, -79.04, 65, "us"),
    ("Minneapolis & Northwoods, MN", "United States", 44.98, -93.27, 90, "us"),
    ("Denver & Rockies, CO", "United States", 39.74, -105.00, 90, "us"),
    ("Seattle & Pacific NW, WA", "United States", 47.61, -122.33, 80, "us"),
]


def assign_hub(lat, lon):
    best_i = -1
    best_d = 1e9
    for idx, (_, _, hla, hlo, rad, _) in enumerate(METRO_HUBS):
        d = haversine_mi(lat, lon, hla, hlo)
        if d <= rad and d < best_d:
            best_d = d
            best_i = idx
    return best_i


def kde_density_1d(vals, lo=0.0, hi=1.0, bins=40, sigma=1.35):
    if not vals:
        return [0.0] * bins
    h, _ = np.histogram(vals, bins=bins, range=(lo, hi))
    sm = gaussian_filter(h.astype(np.float32), sigma=sigma)
    mx = float(sm.max()) or 1.0
    return [round(float(v / mx), 3) for v in sm]


def build():
    t_start = time.time()
    print("[1/6] Loading cached CLIP ViT-B/32 embeddings & cloning Photos.sqlite...")
    assert os.path.exists(CLIP_CACHE) and os.path.exists(CLIP_META), "Run run_embeddings.py first!"
    assert os.path.exists(MORTON_CACHE) and os.path.exists(TILES_META), "Run build_tiles.py first!"
    clip_npz = np.load(CLIP_CACHE)
    with open(CLIP_META, "r", encoding="utf-8") as f:
        clip_meta = json.load(f)
    morton_npz = np.load(MORTON_CACHE)
    pks_m = morton_npz["pks_m"]
    gx_m = morton_npz["gx_m"]
    gy_m = morton_npz["gy_m"]
    pk_to_morton = {int(pk): mi for mi, pk in enumerate(pks_m)}
    with open(TILES_META, "r", encoding="utf-8") as f:
        tiles_meta = json.load(f)

    clip_pks = clip_npz["pks"]
    clip_xn = clip_npz["xn"]
    clip_yn = clip_npz["yn"]
    clip_clusters = clip_npz["clusters"]
    clip_probe_sims = clip_npz["probe_sims"].astype(np.float32)
    clip_aes_arr = clip_npz["clip_aes"].astype(np.float32)
    clip_aes_lo = float(np.percentile(clip_aes_arr, 0.2))
    clip_aes_hi = float(np.percentile(clip_aes_arr, 99.8))
    clip_kde = clip_npz["kde_grid"].astype(np.float32)  # 72x72

    # Per-probe quantile normalization to 0..15 (4-bit) so highlights pop cleanly
    probe_q4 = np.zeros((len(clip_pks), 8), dtype=np.uint8)
    for pi in range(8):
        col = clip_probe_sims[:, pi]
        lo = float(np.percentile(col, 62))
        hi = float(np.percentile(col, 99.6))
        norm = np.clip((col - lo) / max(1e-4, hi - lo), 0.0, 1.0)
        probe_q4[:, pi] = np.round(norm * 15.0).astype(np.uint8)

    pk_to_clip = {int(pk): i for i, pk in enumerate(clip_pks)}

    tmpdir = tempfile.mkdtemp(prefix="photos_build_")
    try:
        db_src = os.path.join(PHOTOS_LIB, "database")
        for fn in ("Photos.sqlite", "Photos.sqlite-wal", "Photos.sqlite-shm"):
            src = os.path.join(db_src, fn)
            if os.path.exists(src):
                dst = os.path.join(tmpdir, fn)
                try:
                    subprocess.run(["cp", "-c", src, dst], check=True)
                except Exception:
                    shutil.copy2(src, dst)
        con = sqlite3.connect(os.path.join(tmpdir, "Photos.sqlite"))
        cur = con.cursor()

        # 1. Local SSD & Luminar
        print("[2/6] Measuring local SSD footprint and Luminar catalogs...")
        pkg_dirs = {}
        pkg_total_b = 0
        pkg_total_f = 0
        for name in ("resources", "database", "originals", "private", "internal", "scopes"):
            b, c = dir_bytes_and_files(os.path.join(PHOTOS_LIB, name))
            pkg_dirs[name] = {"bytes": b, "gb": round(b / 1e9, 3), "files": c}
            pkg_total_b += b
            pkg_total_f += c
        db_search_b, db_search_f = dir_bytes_and_files(os.path.join(PHOTOS_LIB, "database", "search"))
        db_sqlite_b = sum(
            os.path.getsize(os.path.join(PHOTOS_LIB, "database", fn))
            for fn in ("Photos.sqlite", "Photos.sqlite-wal", "Photos.sqlite-shm")
            if os.path.exists(os.path.join(PHOTOS_LIB, "database", fn))
        )
        lum_total_n = 0
        lum_total_b = 0
        for lp in (
            os.path.expanduser("~/Pictures/Luminar AI Catalog/Luminar AI Catalog.luminarai"),
            os.path.expanduser("~/Pictures/Luminar Neo Catalog/Luminar Neo Catalog.luminarneo"),
            os.path.expanduser("~/Pictures/Luminar 4 Catalog/Luminar 4 Catalog.luminar"),
        ):
            if os.path.exists(lp):
                lc = sqlite3.connect(f"file:{lp}?mode=ro", uri=True)
                n, sz = lc.execute("SELECT count(*), COALESCE(sum(file_size_int_64), 0) FROM images").fetchone()
                lum_total_n += n
                lum_total_b += sz
                lc.close()

        # 2. Query ZASSET
        print("[3/6] Querying ZASSET + EXIF + Vision + ML scores...")
        total_zasset = cur.execute("SELECT count(*) FROM ZASSET").fetchone()[0]
        achange_rows = cur.execute("SELECT count(*) FROM ACHANGE").fetchone()[0]
        scene_rows_total = cur.execute("SELECT count(*) FROM ZSCENECLASSIFICATION").fetchone()[0]
        memories_total = cur.execute("SELECT count(*) FROM ZMEMORY").fetchone()[0]
        highlights_total = cur.execute("SELECT count(*) FROM ZPHOTOSHIGHLIGHT").fetchone()[0]
        moments_total = cur.execute("SELECT count(*) FROM ZMOMENT").fetchone()[0]

        SQLITE_SCHEMA_SPECS = [
            ("ZASSET", "Core asset ledger: UUID, timestamps, GPS, duration, favorite, aesthetic/curation/iconic scores"),
            ("ZADDITIONALASSETATTRIBUTES", "File size, timezone offset/IANA name, view/play/share counts, import source, reverse-geocode plist"),
            ("ZEXTENDEDATTRIBUTES", "EXIF camera make/model, lens string, 35mm focal length, aperture, shutter, ISO, video codec & FPS"),
            ("ZCOMPUTEDASSETATTRIBUTES", "21 hidden CoreML scores: composition, lighting, color harmony, bokeh, sharpness, failure, noise"),
            ("ZMEDIAANALYSISASSETATTRIBUTES", "Wallpaper score, face counts, video playback metadata, and link to Live Text OCR blobs"),
            ("ZSCENECLASSIFICATION", "On-device Apple Vision scene & object tags with confidence scores (PFSceneTaxonomy)"),
            ("ZDETECTEDFACE", "Human, dog, and cat face boxes, smile/blink booleans, and eyewear flags"),
            ("ZINTERNALRESOURCE", "Cloud vs. local file availability, derivative sizes, and Live Photo companion video streams"),
            ("ZMEMORY", "Auto-generated Memories curated by Apple Photos"),
            ("ACHANGE", "Core Data persistent change-history journal tracking every sync mutation"),
        ]
        sqlite_tables = []
        for tname, trole in SQLITE_SCHEMA_SPECS:
            try:
                rcnt = cur.execute(f"SELECT count(*) FROM {tname}").fetchone()[0]
            except Exception:
                rcnt = 0
            sqlite_tables.append({"table": tname, "rows": rcnt, "role": trole})

        scope_counts = {}
        for bs, tr, k, cnt, b_sum in cur.execute("""
            SELECT a.ZBUNDLESCOPE, a.ZTRASHEDSTATE, a.ZKIND, count(*), COALESCE(sum(aa.ZORIGINALFILESIZE), 0)
            FROM ZASSET a JOIN ZADDITIONALASSETATTRIBUTES aa ON a.ZADDITIONALATTRIBUTES = aa.Z_PK
            GROUP BY a.ZBUNDLESCOPE, a.ZTRASHEDSTATE, a.ZKIND
        """):
            scope_counts[(bs, tr, k)] = (cnt, b_sum)

        shared_n = sum(v[0] for (bs, tr, _), v in scope_counts.items() if bs == 2 and tr == 0)
        shared_b = sum(v[1] for (bs, tr, _), v in scope_counts.items() if bs == 2 and tr == 0)
        synd_n = sum(v[0] for (bs, tr, _), v in scope_counts.items() if bs == 3 and tr == 0)
        other_n = sum(v[0] for (bs, tr, _), v in scope_counts.items() if bs not in (0, 2, 3) and tr == 0)
        trashed_n = sum(v[0] for (_, tr, _), v in scope_counts.items() if tr == 1)
        trashed_b = sum(v[1] for (_, tr, _), v in scope_counts.items() if tr == 1)

        mcols = [r[1] for r in cur.execute("PRAGMA table_info(Z_3MEMORIESBEINGCURATEDASSETS)")]
        mem_asset_col = [c for c in mcols if "ASSET" in c][0]
        mem_assets = set(r[0] for r in cur.execute(f"SELECT DISTINCT {mem_asset_col} FROM Z_3MEMORIESBEINGCURATEDASSETS"))

        live_mov_n, live_mov_b = cur.execute("""
            SELECT count(*), COALESCE(sum(r.ZDATALENGTH), 0)
            FROM ZINTERNALRESOURCE r JOIN ZASSET a ON r.ZASSET = a.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0 AND r.ZVERSION=0 AND r.ZRESOURCETYPE=3 AND r.ZDATASTORESUBTYPE=18
        """).fetchone()

        dup_meta_groups, _ = cur.execute("""
            SELECT count(DISTINCT ZDUPLICATEMETADATAMATCHINGALBUM), count(*)
            FROM ZASSET WHERE ZTRASHEDSTATE=0 AND ZBUNDLESCOPE=0 AND ZDUPLICATEMETADATAMATCHINGALBUM IS NOT NULL
        """).fetchone()
        dup_perc_groups, _ = cur.execute("""
            SELECT count(DISTINCT ZDUPLICATEPERCEPTUALMATCHINGALBUM), count(*)
            FROM ZASSET WHERE ZTRASHEDSTATE=0 AND ZBUNDLESCOPE=0 AND ZDUPLICATEPERCEPTUALMATCHINGALBUM IS NOT NULL
        """).fetchone()
        dup_any_n, dup_any_b = cur.execute("""
            SELECT count(*), COALESCE(sum(aa.ZORIGINALFILESIZE), 0)
            FROM ZASSET a JOIN ZADDITIONALASSETATTRIBUTES aa ON a.ZADDITIONALATTRIBUTES = aa.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0
              AND (a.ZDUPLICATEMETADATAMATCHINGALBUM IS NOT NULL OR a.ZDUPLICATEPERCEPTUALMATCHINGALBUM IS NOT NULL)
        """).fetchone()

        rows = cur.execute("""
            SELECT
                a.Z_PK, a.ZUUID, a.ZKIND, a.ZKINDSUBTYPE, a.ZISDETECTEDSCREENSHOT,
                a.ZFAVORITE, a.ZADJUSTMENTSSTATE, a.ZDATECREATED, a.ZADDEDDATE,
                a.ZDURATION, a.ZWIDTH, a.ZHEIGHT, a.ZLATITUDE, a.ZLONGITUDE,
                a.ZOVERALLAESTHETICSCORE, a.ZCURATIONSCORE, a.ZICONICSCORE,
                a.ZSTICKERCONFIDENCESCORE, a.ZUNIFORMTYPEIDENTIFIER, a.ZHDRTYPE, a.ZDEPTHTYPE,
                aa.ZORIGINALFILESIZE, aa.ZTIMEZONEOFFSET, aa.ZTIMEZONENAME,
                aa.ZVIEWCOUNT, aa.ZPLAYCOUNT, aa.ZSHARECOUNT,
                aa.ZIMPORTEDBY, aa.ZIMPORTEDBYBUNDLEIDENTIFIER, aa.ZIMPORTEDBYDISPLAYNAME,
                aa.ZREVERSELOCATIONDATA,
                e.ZCAMERAMAKE, e.ZCAMERAMODEL, e.ZLENSMODEL,
                e.ZFOCALLENGTHIN35MM, e.ZAPERTURE, e.ZSHUTTERSPEED, e.ZISO,
                e.ZCODEC, e.ZFPS, e.ZFLASHFIRED,
                c.ZPLEASANTCOMPOSITIONSCORE, c.ZPLEASANTLIGHTINGSCORE,
                c.ZHARMONIOUSCOLORSCORE, c.ZTASTEFULLYBLURREDSCORE,
                c.ZSHARPLYFOCUSEDSUBJECTSCORE, c.ZFAILURESCORE, c.ZNOISESCORE,
                m.ZWALLPAPERSCORE, m.ZFACECOUNT,
                CASE WHEN cr.ZCHARACTERRECOGNITIONDATA IS NOT NULL THEN 1 ELSE 0 END as has_ocr
            FROM ZASSET a
            JOIN ZADDITIONALASSETATTRIBUTES aa ON a.ZADDITIONALATTRIBUTES = aa.Z_PK
            LEFT JOIN ZEXTENDEDATTRIBUTES e ON a.ZEXTENDEDATTRIBUTES = e.Z_PK
            LEFT JOIN ZCOMPUTEDASSETATTRIBUTES c ON a.ZCOMPUTEDATTRIBUTES = c.Z_PK
            LEFT JOIN ZMEDIAANALYSISASSETATTRIBUTES m ON a.ZMEDIAANALYSISATTRIBUTES = m.Z_PK
            LEFT JOIN ZCHARACTERRECOGNITIONATTRIBUTES cr ON m.ZCHARACTERRECOGNITIONATTRIBUTES = cr.Z_PK
            WHERE a.ZTRASHEDSTATE = 0 AND a.ZBUNDLESCOPE = 0
            ORDER BY COALESCE(a.ZDATECREATED, 0) ASC, a.Z_PK ASC
        """).fetchall()

        # 3. Chromatic sampling (RGB + HSV)
        print("[4/6] Sampling RGB + HSV across all local photo thumbnails...")
        t_col = time.time()
        deriv_root = os.path.join(PHOTOS_LIB, "resources", "derivatives")
        uuid_to_thumb = {}
        for rdir, _, files in os.walk(deriv_root):
            for fn in files:
                if not fn.endswith(".jpeg"):
                    continue
                u = fn.split("_", 1)[0]
                p = os.path.join(rdir, fn)
                if "_1_105_c." in fn or u not in uuid_to_thumb:
                    uuid_to_thumb[u] = p

        thumb_jobs = [(idx, uuid_to_thumb[row[1]]) for idx, row in enumerate(rows) if row[2] == 0 and row[1] in uuid_to_thumb]
        color_by_idx = {}
        ncpu = max(2, min(8, multiprocessing.cpu_count()))
        with multiprocessing.Pool(ncpu) as pool:
            for res in pool.imap_unordered(_sample_thumb, thumb_jobs, chunksize=64):
                if res is not None:
                    color_by_idx[res[0]] = res[1:]
        print(f"    Sampled {len(color_by_idx):,} photos in {time.time() - t_col:.1f}s.")

        # 4. Aggregate everything + pack atlas25k.bin!
        print("[5/6] Aggregating analytics, KDE exposure planes, ridgelines, and atlas25k.bin...")
        stor = collections.defaultdict(lambda: [0, 0])
        photo_count = video_count = photo_bytes = video_bytes = 0
        video_sec = 0.0
        raw_count = live_count = portrait_count = hdr_count = ocr_count = sticker_count = 0

        months_list = [f"{y}-{m:02d}" for y in range(2019, 2027) for m in range(1, 13)]
        m_counts = {ym: collections.Counter() for ym in months_list}
        m_dom_all = collections.defaultdict(list)
        m_dom_ded = collections.defaultdict(list)
        m_dom_iph = collections.defaultdict(list)
        m_mean_all = collections.defaultdict(list)
        m_sat_all = collections.defaultdict(list)
        m_lum_all = collections.defaultdict(list)
        m_warm_all = collections.defaultdict(list)
        m_hubs = collections.defaultdict(collections.Counter)
        m_cams = collections.defaultdict(collections.Counter)
        m_aes = collections.defaultdict(list)
        pre_2019_n = 0

        gear_sat = collections.defaultdict(list)
        gear_lum = collections.defaultdict(list)
        gear_warm = collections.defaultdict(list)
        gear_dom = collections.defaultdict(list)
        cluster_doms = collections.defaultdict(list)

        hub_stats = [
            {
                "name": h[0], "country": h[1], "lat": h[2], "lon": h[3], "region": h[5],
                "count": 0, "photos": 0, "videos": 0, "yms": set(), "aes": [], "cams": collections.Counter(), "doms": []
            }
            for h in METRO_HUBS
        ]
        gps_count = no_gps_count = ded_gps_count = ded_no_gps_count = 0
        countries_c = collections.Counter()
        us_states_c = collections.Counter()
        iphone_gps_pts = []
        lat_min, lat_max = 999.0, -999.0

        # Optics + Continuous 2D log2(shutter) x log2(aperture) points for KDE contours!
        focal_iph = collections.Counter()
        focal_ded = collections.Counter()
        exp_pts = {k: [] for k in ("all", "sony", "canon", "iphone15", "drone", "astro")}  # (log2_sh, log2_ap, iso, aes)
        cam_table = collections.defaultdict(lambda: {
            "make": "", "group": "", "count": 0, "photos": 0, "videos": 0, "bytes": 0,
            "aes": [], "comp": [], "light": [], "bokeh": [],
            "viewed": 0, "shared": 0, "edited": 0, "lags": [], "yrs": set()
        })
        lens_counts = collections.Counter()
        lens_stats = collections.defaultdict(lambda: {"count": 0, "fl": [], "ap": [], "iso": [], "aes": []})
        import_sources = collections.Counter()
        cluster_clip_aes = collections.defaultdict(list)

        # Clocks & Solar
        hr_dist = {k: [0] * 24 for k in ("iphone", "dedicated", "dedicated_bright", "dedicated_astro", "screenshot")}
        drift_aug20_iph = [0] * 24; drift_aug20_sony = [0] * 24; drift_aug20_sony_b = [0] * 24
        drift_fall23_iph = [0] * 24; drift_fall23_sony = [0] * 24; drift_fall23_sony_b = [0] * 24
        drift_tibet_dji_raw = [0] * 24; drift_tibet_dji_fix = [0] * 24
        future_gt1d_n = 0
        future_batches = collections.Counter()
        future_month_counts = collections.Counter()

        SOLAR_LABELS = [
            ("Night (<-12°)", -90, -12),
            ("Twilight (-12 to -6°)", -12, -6),
            ("Blue Hour (-6 to 0°)", -6, 0),
            ("Golden Hour (0 to 6°)", 0, 6),
            ("Low Sun (6 to 20°)", 6, 20),
            ("High Sun (>20°)", 20, 95),
        ]
        solar_stats = {lbl: {"count": 0, "aes": [], "shared": 0} for lbl, _, _ in SOLAR_LABELS}

        # AI & Engagement
        gear_ai = collections.defaultdict(lambda: {"n": 0, "aes": [], "cur": [], "ico": [], "comp": [], "light": [], "color": [], "bokeh": [], "sharp": [], "fail": [], "noise": [], "wallp": [], "viewed": 0, "shared": 0, "edited": 0, "cands": []})
        deciles = {d: {"n": 0, "viewed": 0, "shared": 0, "edited": 0, "memory": 0, "ded": 0} for d in range(10)}
        iconic_matrix = collections.defaultdict(lambda: [0, 0, []])
        manifold_pool = collections.defaultdict(list)
        favorites_list = []
        top3_list = []
        never_viewed_n = viewed_n = shared_n_assets = total_shares = total_views = 0
        face_buckets = collections.Counter()
        pk_to_broad = {}
        pk_to_aes = {}

        # Per-photo record staging (re-ordered into Morton Z-order after loop for atlas25k.bin V4)
        pk_to_bin_rec = {}
        geo_records = []  # All geotagged assets for geo16k.bin!
        clip_vs_apple_pairs = []  # (clip_aes, apple_aes)

        for idx, row in enumerate(rows):
            (
                pk, uuid, kind, subtype, is_scr, fav, adj, dc, da, dur, w, h, lat, lon,
                aes, cur_s, ico, stick, uti, hdr, depth,
                fsz, tz_off, tz_nm, vc, pc, sc, imp_by, imp_bun, imp_disp, rev_blob,
                mk, mod, lens, fl35, aper, shut, iso, codec, fps, flash,
                comp, light, hcol, bokeh, sharp, fail, noise, wallp, fcnt, has_ocr
            ) = row

            fsz = fsz or 0
            broad = classify_broad(mk, is_scr)
            ggrp = classify_gear_group(mk, mod, is_scr)
            is_ded = broad in ("sony", "canon_nikon", "drone")
            pk_to_broad[pk] = broad
            if aes is not None:
                pk_to_aes[pk] = aes

            if kind == 0:
                photo_count += 1
                photo_bytes += fsz
                if uti in ("com.nikon.raw-image", "com.adobe.raw-image", "com.sony.arw-raw-image"):
                    raw_count += 1
                if subtype == 2: live_count += 1
                if depth and depth > 0: portrait_count += 1
                if hdr and hdr > 0: hdr_count += 1
                if fcnt is not None:
                    face_buckets["6+" if fcnt >= 6 else str(int(fcnt))] += 1
            else:
                video_count += 1
                video_bytes += fsz
                video_sec += dur or 0.0

            if has_ocr: ocr_count += 1
            if stick is not None and stick > 0.5: sticker_count += 1

            # Storage bucket
            if kind == 1:
                if codec == "hvc1" and fps and fps >= 55 and w == 2160 and h == 3840:
                    sb = "4K 60fps Vertical Video"
                elif codec == "hvc1" and fps and fps >= 55 and w == 3840 and h == 2160:
                    sb = "4K 60fps Horizontal Video"
                else:
                    sb = "Other Video (HD / 30fps / H.264)"
            elif is_scr == 1:
                sb = "Screenshots"
            elif is_ded:
                sb = "Dedicated Camera Photos (Sony/Canon/DJI)"
            elif mk == "Apple":
                sb = "iPhone Photos (HEIC / JPEG)"
            else:
                sb = "Saved / Received Photos"
            stor[sb][0] += 1
            stor[sb][1] += fsz

            # Engagement
            vc = vc or 0; sc = sc or 0
            total_views += vc; total_shares += sc
            if vc > 0: viewed_n += 1
            else: never_viewed_n += 1
            if sc > 0: shared_n_assets += 1

            # Dates
            dt_utc = None; dt_loc = None; ym = None; local_hr = None; mon = 1; yr_num = 2024
            if dc is not None:
                dt_utc = APPLE_EPOCH + datetime.timedelta(seconds=dc)
                off = tz_off if tz_off is not None else -18000
                dt_loc = dt_utc + datetime.timedelta(seconds=off)
                local_hr = dt_loc.hour
                mon = dt_loc.month
                yr_num = dt_loc.year
                ym = f"{dt_loc.year}-{dt_loc.month:02d}"
                if dt_loc.year < 2019:
                    pre_2019_n += 1
                elif ym in m_counts:
                    m_counts[ym][broad] += 1
                    if mod: m_cams[ym][mod] += 1
                    if aes is not None and kind == 0: m_aes[ym].append(aes)

            # Color
            col = color_by_idx.get(idx)
            if col is not None:
                mr, mg, mb, dr, dg, db, sat_v, lum_v, warm_v, dh_v, ds_v = col
                if ym in m_counts:
                    m_dom_all[ym].append((dr, dg, db))
                    m_mean_all[ym].append((mr, mg, mb))
                    m_sat_all[ym].append(sat_v)
                    m_lum_all[ym].append(lum_v)
                    m_warm_all[ym].append(warm_v)
                    if is_ded: m_dom_ded[ym].append((dr, dg, db))
                    elif broad == "iphone": m_dom_iph[ym].append((dr, dg, db))
                gb_col = "dedicated" if is_ded else ("iphone" if broad == "iphone" else "other")
                gear_sat[gb_col].append(sat_v); gear_lum[gb_col].append(lum_v); gear_warm[gb_col].append(warm_v)
                gear_dom[gb_col].append((dr, dg, db))

            # Geo & Solar
            has_gps = lat is not None and lon is not None and -90 <= lat <= 90 and lat != 0 and -180 <= lon <= 180
            solar_alt_deg = None
            if has_gps:
                gps_count += 1
                if is_ded: ded_gps_count += 1
                if lat < lat_min: lat_min = lat
                if lat > lat_max: lat_max = lat
                hi = assign_hub(lat, lon)
                if hi >= 0:
                    hs = hub_stats[hi]
                    hs["count"] += 1
                    if kind == 0: hs["photos"] += 1
                    else: hs["videos"] += 1
                    if ym:
                        hs["yms"].add(ym)
                        if ym in m_counts: m_hubs[ym][hs["name"]] += 1
                    if aes is not None and kind == 0: hs["aes"].append(aes)
                    if mod: hs["cams"][mod] += 1
                    if col is not None: hs["doms"].append((col[3], col[4], col[5]))
                if mk == "Apple" and is_scr == 0 and imp_by in (1, 2) and dc is not None and dc >= 567993600:
                    iphone_gps_pts.append((dc, lat, lon, hi))
                if dt_utc is not None and kind == 0 and is_scr == 0:
                    alt = solar_elevation(dt_utc, lat, lon)
                    solar_alt_deg = alt
                    for slbl, slo, shi in SOLAR_LABELS:
                        if slo <= alt < shi:
                            solar_stats[slbl]["count"] += 1
                            if aes is not None: solar_stats[slbl]["aes"].append(aes)
                            if sc > 0: solar_stats[slbl]["shared"] += 1
                            break
                # Record EVERY SINGLE geotagged asset (photos + videos) for geo16k.bin!
                lat_i16 = coarsen.pack_lat(lat)
                lon_i16 = coarsen.pack_lon(lon)
                if col is not None:
                    gr_u, gg_u, gb_u = max(0, min(255, int(round(col[3])))), max(0, min(255, int(round(col[4])))), max(0, min(255, int(round(col[5]))))
                elif kind == 1:
                    gr_u, gg_u, gb_u = 68, 178, 224
                else:
                    gr_u, gg_u, gb_u = 138, 152, 176
                ga_u = max(0, min(255, int(round((aes if aes is not None else 0.45) * 255))))
                g_meta = ((1 if kind == 1 else 0) << 7) | ((max(0, min(15, yr_num - 2018)) & 0xF) << 3) | (BROAD_TO_CODE.get(broad, 5) & 0x7)
                p_mi = pk_to_morton.get(pk, 65535) if kind == 0 else 65535
                day_2018 = max(0, min(65535, (dt_loc - datetime.datetime(2018, 1, 1, tzinfo=datetime.timezone.utc)).days)) if dt_loc is not None else 2190
                day_2018 = coarsen.month_day(day_2018)
                g_hub_nm = METRO_HUBS[hi][0] if hi >= 0 else ""
                geo_records.append((lat_i16, lon_i16, gr_u, gg_u, gb_u, ga_u, g_meta, p_mi, day_2018, g_hub_nm))
            else:
                no_gps_count += 1
                if is_ded: ded_no_gps_count += 1

            if rev_blob:
                try:
                    objs = plistlib.loads(rev_blob)["$objects"]
                    c_nm = None
                    for o in objs:
                        if isinstance(o, dict) and "placeType" in o and "name" in o:
                            if deref(objs, o["placeType"]) == 1:
                                nm = deref(objs, o["name"])
                                if isinstance(nm, str) and nm:
                                    c_nm = nm; break
                    if c_nm: countries_c[c_nm] += 1
                    for o in objs:
                        if isinstance(o, dict) and "_state" in o and "_country" in o:
                            if deref(objs, o["_country"]) == "United States":
                                st = deref(objs, o["_state"])
                                if isinstance(st, str) and st and st != "$null" and len(st) == 2:
                                    us_states_c[st] += 1
                                break
                except Exception:
                    pass

            # Camera inventory table (all active assets)
            cam_key = "Screenshot" if is_scr == 1 else (mod or ("Saved / No EXIF" if not mk else mk))
            ct = cam_table[cam_key]
            if not ct["make"]:
                ct["make"] = "Screenshot" if is_scr == 1 else (mk or "Other")
                ct["group"] = ggrp
            ct["count"] += 1
            if kind == 0: ct["photos"] += 1
            else: ct["videos"] += 1
            ct["bytes"] += fsz
            if yr_num >= 2010: ct["yrs"].add(yr_num)
            if vc > 0: ct["viewed"] += 1
            if sc > 0: ct["shared"] += 1
            if adj and adj > 0: ct["edited"] += 1
            if dc is not None and da is not None and da >= dc:
                ct["lags"].append(da - dc)
            if kind == 0:
                if aes is not None: ct["aes"].append(aes)
                if comp is not None: ct["comp"].append(comp)
                if light is not None: ct["light"].append(light)
                if bokeh is not None: ct["bokeh"].append(bokeh)

            # Optics
            if kind == 0 and is_scr == 0:
                if fl35 and 10 <= fl35 <= 600:
                    fl_i = int(round(fl35))
                    if mk == "Apple": focal_iph[fl_i] += 1
                    elif is_ded: focal_ded[fl_i] += 1
                if lens:
                    lens_counts[lens] += 1
                    ls = lens_stats[lens]
                    ls["count"] += 1
                    if fl35 and 10 <= fl35 <= 600: ls["fl"].append(fl35)
                    if aper and aper > 0: ls["ap"].append(aper)
                    if iso and iso > 0: ls["iso"].append(iso)
                    if aes is not None: ls["aes"].append(aes)
                if aper and shut and aper > 0 and shut > 0:
                    lsh = math.log2(max(1.0 / 8192.0, min(64.0, shut)))
                    lap = math.log2(max(1.2, min(32.0, aper)))
                    tup = (lsh, lap, float(iso or 100), float(aes or 0.5))
                    exp_pts["all"].append(tup)
                    if mk == "SONY": exp_pts["sony"].append(tup)
                    elif mk == "Canon": exp_pts["canon"].append(tup)
                    elif mod == "iPhone 15 Pro Max": exp_pts["iphone15"].append(tup)
                    elif mk in ("DJI", "Hasselblad"): exp_pts["drone"].append(tup)
                    if shut >= 1.0: exp_pts["astro"].append(tup)

            # Clocks & drift
            is_bright_drift = False
            is_astro_shot = bool(kind == 0 and shut is not None and shut >= 1.0)
            if local_hr is not None:
                if is_scr == 1:
                    hr_dist["screenshot"][local_hr] += 1
                elif mk == "Apple":
                    hr_dist["iphone"][local_hr] += 1
                elif is_ded and kind == 0:
                    hr_dist["dedicated"][local_hr] += 1
                    is_bright = (iso is not None and iso <= 200 and shut is not None and shut <= 0.004)
                    if is_bright:
                        hr_dist["dedicated_bright"][local_hr] += 1
                        if local_hr < 6:
                            is_bright_drift = True
                    if is_astro_shot:
                        hr_dist["dedicated_astro"][local_hr] += 1

                if ym == "2020-08" and kind == 0 and is_scr == 0:
                    if mk == "Apple": drift_aug20_iph[local_hr] += 1
                    elif mk == "SONY":
                        drift_aug20_sony[local_hr] += 1
                        if iso and iso <= 200 and shut and shut <= 0.004: drift_aug20_sony_b[local_hr] += 1
                if ym in ("2023-09", "2023-10") and kind == 0 and is_scr == 0:
                    if mk == "Apple": drift_fall23_iph[local_hr] += 1
                    elif mk == "SONY":
                        drift_fall23_sony[local_hr] += 1
                        if iso and iso <= 200 and shut and shut <= 0.004: drift_fall23_sony_b[local_hr] += 1
                if ym == "2021-03" and mod == "FC3170" and tz_nm == "Asia/Kolkata" and dt_utc is not None:
                    drift_tibet_dji_raw[local_hr] += 1
                    drift_tibet_dji_fix[(dt_utc + datetime.timedelta(seconds=28800)).hour] += 1
                if da is not None and (dc - da) > 86400:
                    future_gt1d_n += 1
                    da_dt = APPLE_EPOCH + datetime.timedelta(seconds=da)
                    a_ym = f"{da_dt.year}-{da_dt.month:02d}"
                    c_ym_u = f"{dt_utc.year}-{dt_utc.month:02d}"
                    future_batches[(mod or "Unknown", c_ym_u, a_ym)] += 1
                    future_month_counts[c_ym_u] += 1

            # Stage rich per-photo binary record (packed in Morton Z-order after loop!)
            if kind == 0 and pk in pk_to_clip:
                ci_idx = pk_to_clip[pk]
                cl_id = int(clip_clusters[ci_idx])
                cluster_clip_aes[cl_id].append(float(clip_aes_arr[ci_idx]))
                x_u16 = int(round(float(clip_xn[ci_idx]) * 65535))
                y_u16 = int(round(float(clip_yn[ci_idx]) * 65535))
                if col is not None:
                    r_u8 = max(0, min(255, int(round(col[3]))))
                    g_u8 = max(0, min(255, int(round(col[4]))))
                    b_u8 = max(0, min(255, int(round(col[5]))))
                    h_u8 = max(0, min(255, int(round(col[9] * 255))))
                    s_u8 = max(0, min(255, int(round(col[6] * 255))))
                    l_u8 = max(0, min(255, int(round(col[7] * 255))))
                    cluster_doms[cl_id].append((col[3], col[4], col[5]))
                else:
                    r_u8 = g_u8 = b_u8 = 128; h_u8 = 0; s_u8 = 0; l_u8 = 128

                g_code = BROAD_TO_CODE.get(broad, 5)
                cg_byte = ((cl_id & 0x0F) << 4) | (g_code & 0x0F)
                aes_u8 = max(0, min(255, int(round((aes if aes is not None else 0.45) * 255))))
                yr_nib = max(0, min(15, yr_num - 2018))
                flags = yr_nib | ((1 if sc > 0 else 0) << 4) | ((1 if vc > 0 else 0) << 5) | ((1 if adj and adj > 0 else 0) << 6) | ((1 if has_gps else 0) << 7)
                hr_v = local_hr if local_hr is not None else 12
                doy_hr_u16 = (coarsen.random_doy(mon) & 0x1FF) | ((hr_v & 0x1F) << 9) | ((1 if is_bright_drift else 0) << 14) | ((1 if is_astro_shot else 0) << 15)
                pq = probe_q4[ci_idx]
                p01 = ((int(pq[0]) & 0xF) << 4) | (int(pq[1]) & 0xF)
                p23 = ((int(pq[2]) & 0xF) << 4) | (int(pq[3]) & 0xF)
                p45 = ((int(pq[4]) & 0xF) << 4) | (int(pq[5]) & 0xF)
                p67 = ((int(pq[6]) & 0xF) << 4) | (int(pq[7]) & 0xF)

                fl_u8 = max(0, min(255, int(round(fl35)))) if (fl35 and fl35 > 0) else 0
                ap_u8 = max(0, min(255, int(round(aper * 10.0)))) if (aper and aper > 0) else 0
                sh_u8 = max(1, min(255, int(round((math.log2(max(1.0 / 8192.0, min(32.0, shut))) + 13.0) / 18.0 * 254.0)) + 1)) if (shut and shut > 0) else 0
                iso_u8 = max(1, min(255, int(round((math.log2(max(25.0, min(65536.0, float(iso)))) - 4.5) / 11.5 * 254.0)) + 1)) if (iso and iso > 0) else 0
                cur_u8 = max(0, min(255, int(round((cur_s if cur_s is not None else 0.5) * 255.0))))
                ico_u8 = 0 if (ico is None or ico < 0) else max(1, min(255, int(round(min(1.0, ico) * 254.0)) + 1))
                ca_norm = (float(clip_aes_arr[ci_idx]) - clip_aes_lo) / max(1e-4, clip_aes_hi - clip_aes_lo)
                clip_aes_u8 = max(0, min(255, int(round(ca_norm * 255.0))))
                solar_u8 = max(1, min(255, int(round((max(-75.0, min(90.0, solar_alt_deg)) + 75.0) / 165.0 * 254.0)) + 1)) if solar_alt_deg is not None else 0
                has_exp = 1 if (is_scr == 0 and aper and shut and aper > 0 and shut > 0) else 0
                ex_flags = (
                    (1 if fav == 1 else 0)
                    | ((1 if mk == "SONY" else 0) << 1)
                    | ((1 if mk == "Canon" else 0) << 2)
                    | ((1 if mod == "iPhone 15 Pro Max" else 0) << 3)
                    | ((1 if mk in ("DJI", "Hasselblad") else 0) << 4)
                    | (has_exp << 5)
                )
                hub_nm = METRO_HUBS[hi][0] if (has_gps and hi >= 0) else ""
                lens_key = lens or (mod or "")

                pk_to_bin_rec[pk] = (
                    x_u16, y_u16, (yr_num, mon), r_u8, g_u8, b_u8, h_u8, s_u8, l_u8,
                    cg_byte, aes_u8, flags, doy_hr_u16, p01, p23, p45, p67,
                    lens_key, hub_nm, fl_u8, ap_u8, sh_u8, iso_u8,
                    cur_u8, ico_u8, clip_aes_u8, solar_u8, ex_flags,
                )
                if aes is not None:
                    clip_vs_apple_pairs.append((float(clip_aes_arr[ci_idx]), float(aes)))

            # AI & Engagement (photos)
            if kind == 0:
                ga = gear_ai[ggrp]
                ga["n"] += 1
                if aes is not None: ga["aes"].append(aes)
                if cur_s is not None: ga["cur"].append(cur_s)
                if ico is not None: ga["ico"].append(ico)
                if comp is not None: ga["comp"].append(comp)
                if light is not None: ga["light"].append(light)
                if hcol is not None: ga["color"].append(hcol)
                if bokeh is not None: ga["bokeh"].append(bokeh)
                if sharp is not None: ga["sharp"].append(sharp)
                if fail is not None: ga["fail"].append(fail)
                if noise is not None: ga["noise"].append(noise)
                if wallp is not None: ga["wallp"].append(wallp)
                if vc > 0: ga["viewed"] += 1
                if sc > 0: ga["shared"] += 1
                if adj and adj > 0: ga["edited"] += 1
                mi_p = pk_to_morton.get(pk)
                if mi_p is not None:
                    ga["cands"].append((aes if aes is not None else 0.4, mi_p))

                if aes is not None:
                    d_i = min(9, max(0, int(aes * 10)))
                    deciles[d_i]["n"] += 1
                    if vc > 0: deciles[d_i]["viewed"] += 1
                    if sc > 0: deciles[d_i]["shared"] += 1
                    if adj and adj > 0: deciles[d_i]["edited"] += 1
                    if pk in mem_assets: deciles[d_i]["memory"] += 1
                    if is_ded: deciles[d_i]["ded"] += 1

                    mk_cat = "Apple" if mk == "Apple" else ("Dedicated" if is_ded else "Other")
                    im_key = (has_gps, mk_cat)
                    if ico is not None and ico >= 0:
                        iconic_matrix[im_key][0] += 1; iconic_matrix[im_key][2].append(ico)
                    else:
                        iconic_matrix[im_key][1] += 1

                    if fav == 1:
                        favorites_list.append({
                            "date": dt_utc.strftime("%Y-%m") if dt_utc else "",
                            "camera": mod or "iPhone", "aes": round(aes, 3),
                            "cur": round(cur_s or 0, 3), "ico": round(ico if ico is not None else -1, 3),
                            "views": vc, "shares": sc, "idx": mi_p if mi_p is not None else -1,
                        })
                    if aes >= 0.90:
                        top3_list.append({
                            "date": dt_utc.strftime("%Y-%m") if dt_utc else "",
                            "camera": mod or "Edited Export", "aes": round(aes, 4),
                            "cur": round(cur_s or 0, 3), "ico": round(ico if ico is not None else -1, 3),
                            "views": vc, "shares": sc, "idx": mi_p if mi_p is not None else -1,
                        })
                    if cur_s is not None and ico is not None:
                        m_grp = 0 if broad == "iphone" else (1 if is_ded else (2 if is_scr == 1 else 3))
                        manifold_pool[m_grp].append((round(aes, 3), round(cur_s, 3), round(ico, 3), m_grp, 1 if sc > 0 else 0, 1 if fav == 1 else 0))

        # 5. Vision tags + face census
        print("[6/6] Computing Vision constellations, continuous EV KDE grids, and writing outputs...")
        sid_map = load_scene_taxonomy()
        scene_all = collections.Counter(); scene_ded = collections.Counter(); scene_iph = collections.Counter()
        scene_aes_sum = collections.defaultdict(float); scene_aes_n = collections.Counter()
        scene_top_ded = collections.defaultdict(list)
        scene_top_iph = collections.defaultdict(list)
        for pk, sid, conf in cur.execute("""
            SELECT a.Z_PK, sc.ZSCENEIDENTIFIER, sc.ZCONFIDENCE
            FROM ZSCENECLASSIFICATION sc
            JOIN ZADDITIONALASSETATTRIBUTES aa ON sc.ZASSETATTRIBUTES = aa.Z_PK
            JOIN ZASSET a ON aa.ZASSET = a.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0 AND a.ZKIND=0
              AND sc.ZCLASSIFICATIONTYPE=0 AND sc.ZCONFIDENCE >= 0.5
        """):
            if sid not in sid_map: continue
            _, lbl = sid_map[sid]
            if lbl.startswith("UNKNOWN_"): continue
            scene_all[lbl] += 1
            b = pk_to_broad.get(pk, "other")
            av = pk_to_aes.get(pk)
            if av is not None: scene_aes_sum[lbl] += av; scene_aes_n[lbl] += 1
            mi_s = pk_to_morton.get(pk)
            sc_rank = float(conf) * 0.65 + (float(av) if av is not None else 0.45) * 0.35
            if b in ("sony", "canon_nikon", "drone"):
                scene_ded[lbl] += 1
                if mi_s is not None: scene_top_ded[lbl].append((sc_rank, mi_s))
            elif b == "iphone":
                scene_iph[lbl] += 1
                if mi_s is not None: scene_top_iph[lbl].append((sc_rank, mi_s))

        def pick_diverse(cands, k=3):
            if not cands: return []
            cands.sort(key=lambda x: -x[0])
            out_m = []
            for _, mi_c in cands:
                # Spread across Morton indices so samples are visually distinct (not burst frames)
                if all(abs(mi_c - prev_m) > 85 for prev_m in out_m):
                    out_m.append(int(mi_c))
                    if len(out_m) >= k:
                        break
            if len(out_m) < k:
                for _, mi_c in cands:
                    if int(mi_c) not in out_m:
                        out_m.append(int(mi_c))
                        if len(out_m) >= k:
                            break
            return out_m

        tot_ded_p = cur.execute("""
            SELECT count(*) FROM ZASSET a JOIN ZEXTENDEDATTRIBUTES e ON a.ZEXTENDEDATTRIBUTES=e.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0 AND a.ZKIND=0
              AND e.ZCAMERAMAKE IN ('SONY','Canon','NIKON CORPORATION','DJI','Hasselblad')
        """).fetchone()[0]
        tot_iph_p = cur.execute("""
            SELECT count(*) FROM ZASSET a JOIN ZEXTENDEDATTRIBUTES e ON a.ZEXTENDEDATTRIBUTES=e.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0 AND a.ZKIND=0
              AND e.ZCAMERAMAKE='Apple' AND a.ZISDETECTEDSCREENSHOT=0
        """).fetchone()[0]

        SKIP_GENERIC = {"Man", "Woman", "Girl", "Boy", "Human Body", "Head", "Arm", "Cheek", "Hair", "Brown", "Green", "Blue", "Black", "White"}
        div_rows = []
        for lbl, _ in scene_all.items():
            pn, in_ = scene_ded[lbl], scene_iph[lbl]
            if (pn + in_) < 120 or lbl in SKIP_GENERIC: continue
            pr = (pn + 1.0) / (tot_ded_p + 2.0)
            ir = (in_ + 1.0) / (tot_iph_p + 2.0)
            ratio = pr / ir
            l2 = math.log2(ratio)
            pool = (scene_top_ded[lbl] if l2 >= 0 else scene_top_iph[lbl]) or (scene_top_ded[lbl] + scene_top_iph[lbl])
            samples = pick_diverse(pool, 3)
            div_rows.append({
                "label": lbl, "ded": pn, "iph": in_,
                "ded_pct": round(pn / tot_ded_p * 100, 2), "iph_pct": round(in_ / tot_iph_p * 100, 2),
                "ratio": round(ratio, 5), "log2": round(l2, 3),
                "avg_aes": round(scene_aes_sum[lbl] / scene_aes_n[lbl], 3) if scene_aes_n[lbl] else 0.5,
                "samples": samples,
            })
        div_rows.sort(key=lambda x: x["log2"], reverse=True)
        top_ded_scenes = div_rows[:16]
        top_iph_scenes = list(reversed(div_rows[-16:]))

        det_types = dict(cur.execute("""
            SELECT f.ZDETECTIONTYPE, count(*)
            FROM ZDETECTEDFACE f JOIN ZASSET a ON f.ZASSETFORFACE = a.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0 AND f.ZHIDDEN=0 AND f.ZISINTRASH=0
            GROUP BY f.ZDETECTIONTYPE
        """).fetchall())
        human_faces = det_types.get(1, 0); dog_faces = det_types.get(3, 0); cat_faces = det_types.get(4, 0)
        smile_n, blink_n, glasses_eval, eye_g, sun_g = cur.execute("""
            SELECT
                sum(CASE WHEN f.ZHASSMILE=1 THEN 1 ELSE 0 END),
                sum(CASE WHEN f.ZISLEFTEYECLOSED=1 OR f.ZISRIGHTEYECLOSED=1 THEN 1 ELSE 0 END),
                sum(CASE WHEN f.ZGLASSESTYPE > 0 THEN 1 ELSE 0 END),
                sum(CASE WHEN f.ZGLASSESTYPE = 1 THEN 1 ELSE 0 END),
                sum(CASE WHEN f.ZGLASSESTYPE = 2 THEN 1 ELSE 0 END)
            FROM ZDETECTEDFACE f JOIN ZASSET a ON f.ZASSETFORFACE = a.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0 AND f.ZHIDDEN=0 AND f.ZISINTRASH=0 AND f.ZDETECTIONTYPE=1
        """).fetchone()

        # Continuous 2D Exposure KDE Grids (36 x 24 in log2_shutter [-13..5] x log2_aperture [0.5..4.5])
        GX, GY = 36, 24
        SH_LO, SH_HI = -13.0, 5.0   # 1/8192s .. 32s
        AP_LO, AP_HI = 0.45, 4.55   # f/1.37 .. f/23.4
        exp_kde = {}
        for ek, plist in exp_pts.items():
            if not plist:
                exp_kde[ek] = {"n": 0, "grid": [], "iso_grid": []}
                continue
            arr = np.array(plist, dtype=np.float32)
            H_cnt, _, _ = np.histogram2d(arr[:, 0], arr[:, 1], bins=[GX, GY], range=[[SH_LO, SH_HI], [AP_LO, AP_HI]])
            H_iso, _, _ = np.histogram2d(arr[:, 0], arr[:, 1], bins=[GX, GY], range=[[SH_LO, SH_HI], [AP_LO, AP_HI]], weights=np.log2(np.clip(arr[:, 2], 50, 51200)))
            sm_c = gaussian_filter(H_cnt.T, sigma=0.95)
            sm_i = gaussian_filter(H_iso.T, sigma=0.95) / np.maximum(sm_c, 1e-4)
            # Log-compress density so both 5,000-shot iPhone ridge and 163-shot astro tail glow visibly!
            log_d = np.log1p(sm_c * 3.0)
            mx = float(log_d.max()) or 1.0
            norm_d = np.round((log_d / mx) * 99).astype(int)
            # Sparse non-zero cells [gy, gx, density_0_99, med_iso_log2_x10]
            cells = []
            for gy in range(GY):
                for gx in range(GX):
                    if norm_d[gy, gx] >= 4:
                        cells.append([gx, gy, int(norm_d[gy, gx]), int(round(float(sm_i[gy, gx]) * 10))])
            exp_kde[ek] = {"n": len(plist), "cells": cells}

        # Chronological travel legs
        iphone_gps_pts.sort(key=lambda x: x[0])
        travel_miles = 0.0; yr_miles = collections.Counter(); travel_legs = []; filtered_jumps = 0; prev = None
        for dc, la, lo, hi in iphone_gps_pts:
            if prev is None: prev = (dc, la, lo, hi); continue
            d = haversine_mi(prev[1], prev[2], la, lo)
            dt_h = max((dc - prev[0]) / 3600.0, 1e-4)
            if d > 50:
                if d / dt_h > 650: filtered_jumps += 1; continue
                travel_miles += d
                yr_miles[(APPLE_EPOCH + datetime.timedelta(seconds=dc)).year] += d
                if d >= 150 or (prev[3] >= 0 and hi >= 0 and prev[3] != hi):
                    leg_dt = APPLE_EPOCH + datetime.timedelta(seconds=dc)
                    leg_day = max(0, min(65535, (leg_dt - datetime.datetime(2018, 1, 1, tzinfo=datetime.timezone.utc)).days))
                    travel_legs.append({
                        "date": leg_dt.strftime("%Y-%m"),
                        "day": coarsen.month_day(leg_day),
                        "la1": round(METRO_HUBS[prev[3]][2] if prev[3] >= 0 else coarsen.snap(prev[1]), 3),
                        "lo1": round(METRO_HUBS[prev[3]][3] if prev[3] >= 0 else coarsen.snap(prev[2]), 3),
                        "la2": round(METRO_HUBS[hi][2] if hi >= 0 else coarsen.snap(la), 3),
                        "lo2": round(METRO_HUBS[hi][3] if hi >= 0 else coarsen.snap(lo), 3),
                        "from": METRO_HUBS[prev[3]][0] if prev[3] >= 0 else "En route",
                        "to": METRO_HUBS[hi][0] if hi >= 0 else "En route",
                        "mi": coarsen.round_miles(d), "cum_mi": coarsen.round_miles(travel_miles),
                    })
                prev = (dc, la, lo, hi)

        if travel_legs:
            travel_legs[-1]["cum_mi"] = round(travel_miles)

        # Timeline months
        timeline_months = []
        for ym in months_list:
            c = m_counts[ym]
            avg_rgb = np.mean(m_mean_all[ym], axis=0) if m_mean_all[ym] else [136, 136, 136]
            timeline_months.append({
                "ym": ym, "total": sum(c.values()),
                "iphone": c["iphone"], "sony": c["sony"], "canon_nikon": c["canon_nikon"],
                "drone": c["drone"], "screenshot": c["screenshot"], "other": c["other"],
                "avg_hex": rgb_to_hex(*avg_rgb),
                "pal": summarize_palette(m_dom_all[ym], 5) if m_dom_all[ym] else ["#9a9892"] * 5,
                "pal_ded": summarize_palette(m_dom_ded[ym], 5) if len(m_dom_ded[ym]) >= 3 else None,
                "pal_iph": summarize_palette(m_dom_iph[ym], 5) if len(m_dom_iph[ym]) >= 3 else None,
                "sat": round(float(np.mean(m_sat_all[ym])), 3) if m_sat_all[ym] else 0.0,
                "lum": round(float(np.mean(m_lum_all[ym])), 3) if m_lum_all[ym] else 0.0,
                "warm": round(float(np.mean(m_warm_all[ym])), 3) if m_warm_all[ym] else 0.0,
                "aes": round(float(np.mean(m_aes[ym])), 3) if m_aes[ym] else 0.0,
                "top_hub": m_hubs[ym].most_common(1)[0][0] if m_hubs[ym] else "",
                "top_cam": m_cams[ym].most_common(1)[0][0] if m_cams[ym] else "",
                "future_n": future_month_counts.get(ym, 0),
            })

        # Atlas hubs
        atlas_hubs = []
        for hs in hub_stats:
            if hs["count"] == 0: continue
            yms_sorted = sorted(hs["yms"])
            atlas_hubs.append({
                "name": hs["name"], "country": hs["country"], "lat": hs["lat"], "lon": hs["lon"],
                "region": hs["region"], "count": hs["count"], "photos": hs["photos"], "videos": hs["videos"],
                "first_ym": yms_sorted[0] if yms_sorted else "", "last_ym": yms_sorted[-1] if yms_sorted else "",
                "avg_aes": round(float(np.mean(hs["aes"])), 3) if hs["aes"] else 0.0,
                "top_cam": hs["cams"].most_common(1)[0][0] if hs["cams"] else "iPhone",
                "pal": summarize_palette(hs["doms"], 3) if hs["doms"] else ["#5b78a8", "#8ea5c4", "#c5b699"],
            })
        atlas_hubs.sort(key=lambda x: -x["count"])

        # Focal series
        focal_series = []
        for fl in sorted(set(focal_iph.keys()) | set(focal_ded.keys())):
            if fl <= 135 and (focal_iph[fl] + focal_ded[fl]) >= 12:
                focal_series.append({"mm": fl, "iph": focal_iph[fl], "ded": focal_ded[fl]})
        gt135_i = sum(v for k, v in focal_iph.items() if k > 135)
        gt135_d = sum(v for k, v in focal_ded.items() if k > 135)
        if gt135_i + gt135_d > 0:
            focal_series.append({"mm": 150, "label": "136+", "iph": gt135_i, "ded": gt135_d})

        # Gear AI profiles WITH 40-bin smooth ridgelines (Joyplot)!
        GEAR_ORDER = [
            "Nikon DSLR", "Sony Mirrorless", "DJI / Hasselblad Drone", "Canon DSLR",
            "iPhone 12 Pro Max/12", "iPhone 15 Pro Max", "iPhone X/XS Max", "No Camera / Saved", "Screenshot"
        ]
        gear_profiles = []
        for gname in GEAR_ORDER:
            ga = gear_ai.get(gname)
            if not ga or ga["n"] == 0: continue
            avg = lambda lst: round(float(np.mean(lst)), 4) if lst else 0.0
            gear_profiles.append({
                "name": gname, "n": ga["n"],
                "aes": avg(ga["aes"]), "cur": avg(ga["cur"]), "ico": avg(ga["ico"]),
                "comp": avg(ga["comp"]), "light": avg(ga["light"]), "color": avg(ga["color"]),
                "bokeh": avg(ga["bokeh"]), "sharp": avg(ga["sharp"]), "wallp": avg(ga["wallp"]),
                "view_pct": round(ga["viewed"] / ga["n"] * 100, 1),
                "share_pct": round(ga["shared"] / ga["n"] * 100, 1),
                "edit_pct": round(ga["edited"] / ga["n"] * 100, 1),
                "ridge": kde_density_1d(ga["aes"], 0.0, 1.0, bins=40, sigma=1.35),
                "samples": pick_diverse(ga["cands"], 4),
            })

        # Deciles
        deciles_out = []
        for d in range(10):
            dd = deciles[d]; n = max(1, dd["n"])
            deciles_out.append({
                "bin": f"{d/10:.1f}–{(d+1)/10:.1f}", "lo": d / 10.0, "n": dd["n"],
                "viewed_pct": round(dd["viewed"] / n * 100, 1),
                "shared_pct": round(dd["shared"] / n * 100, 1),
                "edited_pct": round(dd["edited"] / n * 100, 1),
                "memory_pct": round(dd["memory"] / n * 100, 1),
                "ded_pct": round(dd["ded"] / n * 100, 1),
            })

        # CLIP-vs-Apple binned curve (18 equal-frequency quantiles)
        cva_arr = np.array(clip_vs_apple_pairs, dtype=np.float32)
        cva_bins = []
        if len(cva_arr) > 100:
            order = np.argsort(cva_arr[:, 0])
            cva_s = cva_arr[order]
            nb = 18
            for bi in range(nb):
                sl = cva_s[int(bi * len(cva_s) / nb):int((bi + 1) * len(cva_s) / nb)]
                cva_bins.append({
                    "clip": round(float(sl[:, 0].mean()), 4),
                    "apple": round(float(sl[:, 1].mean()), 3),
                    "p25": round(float(np.percentile(sl[:, 1], 25)), 3),
                    "p75": round(float(np.percentile(sl[:, 1], 75)), 3),
                })

        # 3D Manifold sample
        manifold_pts = []
        for mg, target_n in {0: 180, 1: 150, 2: 50, 3: 30}.items():
            pool = sorted(manifold_pool[mg])
            if not pool: continue
            step = max(1, len(pool) / target_n)
            for k_i in range(min(target_n, len(pool))):
                manifold_pts.append(list(pool[int(k_i * step)]))
        for fv in favorites_list:
            manifold_pts.append([fv["aes"], fv["cur"], fv["ico"], 0, 1, 1])
        for tp in top3_list:
            manifold_pts.append([round(tp["aes"], 3), tp["cur"], tp["ico"], 1, 1, 0])

        # Enrich 14 CLIP clusters with human names + real 3-color swatches + mean CLIP aesthetic + 3D depth cz
        latent3d_meta_path = os.path.join(os.path.dirname(CLIP_META), "photos_latent3d_meta.json")
        latent3d_meta = {}
        if os.path.exists(latent3d_meta_path):
            with open(latent3d_meta_path, "r", encoding="utf-8") as lf:
                latent3d_meta = json.load(lf)
        cl_cz_map = latent3d_meta.get("cluster_cz", {})
        clusters_out = []
        for cl in clip_meta["clusters"]:
            cid = cl["id"]
            clusters_out.append({
                "id": cid,
                "name": CLUSTER_NAMES.get(cid, f"Cluster {cid}"),
                "count": cl["count"],
                "cx": cl["cx"], "cy": cl["cy"], "cz": cl_cz_map.get(str(cid), 0.5),
                "ded_pct": cl["ded_pct"], "scr_pct": cl["scr_pct"],
                "avg_aes": cl["avg_aes"],
                "avg_clip_aes": round(float(np.mean(cluster_clip_aes[cid])), 4) if cluster_clip_aes[cid] else 0.0,
                "top_tags": cl["top_tags"][:5],
                "pal": summarize_palette(cluster_doms[cid], 3) if cluster_doms[cid] else ["#667892", "#9aa4b0", "#444c58"],
            })

        # Compact lens/camera lookup table (max 63 entries) for 1-byte per-photo EXIF inspector
        def clean_lens_lbl(s):
            return (
                s.replace(" back triple camera ", " ")
                 .replace(" back dual wide camera ", " ")
                 .replace(" back dual camera ", " ")
                 .replace(" back camera ", " ")
                 .replace(" front TrueDepth camera ", " front ")
                 .replace(" front camera ", " front ")
                 .replace("iPhone ", "iPh ")
                 .strip()
            )

        all_lens_keys = collections.Counter()
        for rec in pk_to_bin_rec.values():
            if rec[17]:
                all_lens_keys[rec[17]] += 1
        top_lens_keys = [k for k, _ in all_lens_keys.most_common(63)]
        lens_key_to_id = {k: i + 1 for i, k in enumerate(top_lens_keys)}
        lens_lut = ["—"] + [clean_lens_lbl(k) for k in top_lens_keys]
        hub_name_to_id = {hb["name"]: i for i, hb in enumerate(atlas_hubs)}

        # Pack atlas25k.bin V4 in exact Morton Z-order (34 bytes per photo)
        # Rank by month only, in a random order inside each month.
        month_rank = {pk: k for k, pk in enumerate(coarsen.shuffle_by(pk_to_bin_rec, lambda pk: pk_to_bin_rec[pk][2]))}
        bin_chunks = bytearray()
        bin_count = 0
        for mi, pk_val in enumerate(pks_m):
            pk_i = int(pk_val)
            rec = pk_to_bin_rec.get(pk_i)
            assert rec is not None, f"Missing bin record for Morton pk={pk_i}"
            (
                x_u16, y_u16, _, r_u8, g_u8, b_u8, h_u8, s_u8, l_u8,
                cg_byte, aes_u8, flags, doy_hr_u16, p01, p23, p45, p67,
                lens_key, hub_nm, fl_u8, ap_u8, sh_u8, iso_u8,
                cur_u8, ico_u8, clip_aes_u8, solar_u8, ex_flags,
            ) = rec
            lens_id = lens_key_to_id.get(lens_key, 0)
            hub_id = hub_name_to_id.get(hub_nm, 255)
            bin_chunks.extend(struct.pack(
                "<HHBBHBBBBBBBBBHBBBBBBBBBBBBBBB",
                x_u16, y_u16, int(gx_m[mi]), int(gy_m[mi]), month_rank[pk_i],
                r_u8, g_u8, b_u8, h_u8, s_u8, l_u8,
                cg_byte, aes_u8, flags, doy_hr_u16,
                p01, p23, p45, p67,
                lens_id, hub_id, fl_u8, ap_u8, sh_u8, iso_u8,
                cur_u8, ico_u8, clip_aes_u8, solar_u8, ex_flags,
            ))
            bin_count += 1

        # Pack geo16k.bin V5 (14 bytes per geotagged asset, 0.25-degree cell + month + hub_id)
        geo_chunks = bytearray()
        n_geo = len(geo_records)
        yr_geo_counts = collections.Counter()
        yr_geo_hubs = collections.defaultdict(collections.Counter)
        home_hub_names = {h[0] for h in METRO_HUBS if h[5] == "home"}
        for la_i, lo_i, gr_u, gg_u, gb_u, ga_u, g_meta, p_mi, day_2018, g_hub_nm in coarsen.shuffle_by(geo_records, lambda rec: rec[8]):
            gh_id = hub_name_to_id.get(g_hub_nm, 255)
            geo_chunks.extend(struct.pack("<hhBBBBBHHB", la_i, lo_i, gr_u, gg_u, gb_u, ga_u, g_meta, p_mi, day_2018, gh_id))
            gy = 2018 + ((g_meta >> 3) & 0xF)
            yr_geo_counts[gy] += 1
            if g_hub_nm:
                yr_geo_hubs[gy][g_hub_nm] += 1

        atlas_years = []
        # Round cumulative distances so the yearly totals add up to the trip total.
        cumulative_miles = 0.0
        for yr in range(2019, 2027):
            hc = yr_geo_hubs[yr]
            trips = [k.split(",")[0].replace(" (Kilimanjaro & Serengeti)", "") for k, _ in hc.most_common() if k not in home_hub_names]
            homes = [k.split(",")[0] for k, _ in hc.most_common() if k in home_hub_names]
            top_places = (trips[:3] if len(trips) >= 2 else (trips + homes)[:3])
            before = round(cumulative_miles)
            cumulative_miles += yr_miles[yr]
            atlas_years.append({
                "year": yr,
                "count": yr_geo_counts[yr],
                "miles": round(cumulative_miles) - before,
                "places": top_places,
            })

        # Full Appendix tables: Cameras, Lenses, Top 60 Vision Tags, SQLite Schema
        cameras_appendix = []
        for cname, ct in sorted(cam_table.items(), key=lambda kv: -kv[1]["count"]):
            if ct["count"] < 15:
                continue
            yrs = sorted(ct["yrs"])
            span = f"{yrs[0]}–{yrs[-1]}" if len(yrs) > 1 else (str(yrs[0]) if yrs else "—")
            med_lag = round(float(np.median(ct["lags"])), 1) if ct["lags"] else None
            cameras_appendix.append({
                "model": cname, "make": ct["make"], "group": ct["group"],
                "count": ct["count"], "photos": ct["photos"], "videos": ct["videos"],
                "gb": round(ct["bytes"] / 1e9, 2), "span": span, "med_lag_s": med_lag,
                "aes": round(float(np.mean(ct["aes"])), 3) if ct["aes"] else None,
                "comp": round(float(np.mean(ct["comp"])), 3) if ct["comp"] else None,
                "light": round(float(np.mean(ct["light"])), 3) if ct["light"] else None,
                "bokeh": round(float(np.mean(ct["bokeh"])), 3) if ct["bokeh"] else None,
                "share_pct": round(ct["shared"] / ct["count"] * 100, 1),
                "edit_pct": round(ct["edited"] / ct["count"] * 100, 1),
            })

        lenses_appendix = []
        for lname, cnt in lens_counts.most_common(25):
            ls = lens_stats[lname]
            lenses_appendix.append({
                "name": lname, "count": cnt,
                "pct": round(cnt / max(1, photo_count) * 100, 1),
                "med_fl": int(round(float(np.median(ls["fl"])))) if ls["fl"] else None,
                "med_ap": round(float(np.median(ls["ap"])), 2) if ls["ap"] else None,
                "med_iso": int(round(float(np.median(ls["iso"])))) if ls["iso"] else None,
                "aes": round(float(np.mean(ls["aes"])), 3) if ls["aes"] else None,
            })

        vision_top_appendix = sorted(div_rows, key=lambda x: -(x["ded"] + x["iph"]))[:60]

        # Quantize 72x72 KDE topographic grid to compact 0..255 flat array (only non-zero contour band)
        kde_u8 = [int(round(float(v) * 255)) for v in clip_kde.flatten()]

        total_orig_b = photo_bytes + video_bytes
        local_orig_b = pkg_dirs["originals"]["bytes"]
        cloud_only_orig_b = max(0, total_orig_b - local_orig_b)

        storage_data = {
            "cloud_bytes_gb": round(total_orig_b / 1e9, 2),
            "local_orig_gb": round(local_orig_b / 1e9, 3),
            "local_orig_files": pkg_dirs["originals"]["files"],
            "cloud_only_gb": round(cloud_only_orig_b / 1e9, 2),
            "cloud_only_pct": round(cloud_only_orig_b / total_orig_b * 100, 3),
            "pkg_total_gb": round(pkg_total_b / 1e9, 2),
            "pkg_total_files": pkg_total_f,
            "pkg_non_orig_gb": round((pkg_total_b - local_orig_b) / 1e9, 2),
            "pkg_non_orig_pct": round((pkg_total_b - local_orig_b) / pkg_total_b * 100, 1),
            "live_mov_count": live_mov_n,
            "live_mov_gb": round(live_mov_b / 1e9, 2),
            "dup_meta_groups": dup_meta_groups,
            "dup_perc_groups": dup_perc_groups,
            "dup_assets": dup_any_n,
            "dup_gb": round(dup_any_b / 1e9, 2),
            "luminar_count": lum_total_n,
            "luminar_gb": round(lum_total_b / 1e9, 2),
            "raw_in_photos": raw_count,
            "media_bars": [
                {"label": k, "count": stor[k][0], "gb": round(stor[k][1] / 1e9, 2),
                 "pct_bytes": round(stor[k][1] / total_orig_b * 100, 1),
                 "pct_count": round(stor[k][0] / len(rows) * 100, 1)}
                for k in (
                    "4K 60fps Vertical Video",
                    "4K 60fps Horizontal Video",
                    "Other Video (HD / 30fps / H.264)",
                    "Dedicated Camera Photos (Sony/Canon/DJI)",
                    "iPhone Photos (HEIC / JPEG)",
                    "Screenshots",
                    "Saved / Received Photos",
                )
            ],
            "local_ssd_bars": [
                {"label": "Cached Thumbnails & Renders (resources/)", "gb": round(pkg_dirs["resources"]["bytes"] / 1e9, 2), "files": pkg_dirs["resources"]["files"], "kind": "cache"},
                {"label": "Spotlight & Semantic Search Index (database/search/)", "gb": round(db_search_b / 1e9, 2), "files": db_search_f, "kind": "index"},
                {"label": "Local Original Photos (originals/ · 0 videos)", "gb": round(local_orig_b / 1e9, 3), "files": pkg_dirs["originals"]["files"], "kind": "orig"},
                {"label": "SQLite Catalog Brain (Photos.sqlite + WAL)", "gb": round(db_sqlite_b / 1e9, 2), "files": 3, "kind": "db"},
                {"label": "Private, Internal & Shared Scopes", "gb": round((pkg_dirs["private"]["bytes"] + pkg_dirs["internal"]["bytes"] + pkg_dirs["scopes"]["bytes"]) / 1e9, 2), "files": pkg_dirs["private"]["files"] + pkg_dirs["internal"]["files"] + pkg_dirs["scopes"]["files"], "kind": "other"},
            ],
        }

        out = {
            "meta": {
                "generated": datetime.date.today().isoformat(),
                "zasset_total": total_zasset,
                "active_personal": len(rows),
                "photos": photo_count,
                "videos": video_count,
                "video_hours": round(video_sec / 3600.0, 2),
                "shared_album_assets": shared_n,
                "shared_album_gb": round(shared_b / 1e9, 2),
                "syndication_assets": synd_n,
                "other_scope_assets": other_n,
                "trashed_assets": trashed_n,
                "trashed_gb": round(trashed_b / 1e9, 2),
                "pre_2019_assets": pre_2019_n,
                "achange_rows": achange_rows,
                "scene_tags_total": scene_rows_total,
                "thumbs_sampled": len(color_by_idx),
                "atlas_bin_count": bin_count,
                "live_photos": live_count,
                "portrait_photos": portrait_count,
                "hdr_photos": hdr_count,
                "sqlite_gb": round(db_sqlite_b / 1e9, 2),
            },
            "embedding": {
                "model": clip_meta["model"],
                "n_embedded": bin_count,
                "dim": 512,
                "bin_stride": 34,
                "clip_aes_range": [round(clip_aes_lo, 4), round(clip_aes_hi, 4)],
                "morton_ordered": True,
                "pca_var_50": clip_meta["pca_var_50"],
                "clip_vs_apple_r": clip_meta["clip_vs_apple_pearson_r"],
                "clip_vs_apple_rho": clip_meta["clip_vs_apple_spearman_rho"],
                "ded_spread": clip_meta["ded_semantic_spread"],
                "iph_spread": clip_meta["iph_semantic_spread"],
                "ded_nn_purity": clip_meta["ded_nn_purity"],
                "iph_nn_purity": clip_meta["iph_nn_purity"],
                "probes": clip_meta["probes"],
                "clusters": clusters_out,
                "kde_size": 72,
                "kde": kde_u8,
                "clip_vs_apple_bins": cva_bins,
                "lens_lut": lens_lut,
                "tiles": tiles_meta,
                "tour": latent3d_meta.get("tour", []),
            },
            "storage": storage_data,
            "timeline": {
                "months": timeline_months,
                "gear_chroma": {
                    g: {
                        "sat": round(float(np.mean(gear_sat[g])), 3) if gear_sat[g] else 0.0,
                        "lum": round(float(np.mean(gear_lum[g])), 3) if gear_lum[g] else 0.0,
                        "warm": round(float(np.mean(gear_warm[g])), 3) if gear_warm[g] else 0.0,
                        "pal": summarize_palette(gear_dom[g], 6) if gear_dom[g] else [],
                    }
                    for g in ("dedicated", "iphone", "other")
                },
            },
            "atlas": {
                "hubs": atlas_hubs,
                "legs": travel_legs,
                "years": atlas_years,
                "stats": {
                    "total_miles": round(travel_miles),
                    "legs_count": len(travel_legs),
                    "filtered_jumps": filtered_jumps,
                    "countries_count": len([k for k in countries_c if not k.startswith("Hong Kong")]),
                    "countries": [{"name": k, "count": v} for k, v in countries_c.most_common()],
                    "us_states_count": len([s for s in us_states_c if s != "DC"]),
                    "us_states": sorted(us_states_c.keys()),
                    "has_dc": "DC" in us_states_c,
                    "lat_min": round(lat_min, 2),
                    "lat_max": round(lat_max, 2),
                    "lat_span": round(lat_max - lat_min, 2),
                    "gps_count": gps_count,
                    "no_gps_count": no_gps_count,
                    "no_gps_pct": round(no_gps_count / len(rows) * 100, 1),
                    "ded_no_gps_count": ded_no_gps_count,
                    "ded_total": ded_gps_count + ded_no_gps_count,
                    "ded_no_gps_pct": round(ded_no_gps_count / max(1, ded_gps_count + ded_no_gps_count) * 100, 1),
                },
            },
            "optics": {
                "focal": focal_series,
                "kde_dims": [GX, GY, SH_LO, SH_HI, AP_LO, AP_HI],
                "exp_kde": exp_kde,
                "top_lenses": [{"name": k, "count": v} for k, v in lens_counts.most_common(12)],
            },
            "clocks": {
                "hourly": hr_dist,
                "dedicated_night_total": sum(hr_dist["dedicated"][:6]),
                "dedicated_night_bright": sum(hr_dist["dedicated_bright"][:6]),
                "dedicated_night_astro": sum(hr_dist["dedicated_astro"][:6]),
                "future_gt1d_total": future_gt1d_n,
                "future_batches": [
                    {"camera": cam, "stamped_ym": c_ym, "imported_ym": a_ym, "count": cnt}
                    for (cam, c_ym, a_ym), cnt in future_batches.most_common(6)
                ],
                "drift_cases": [
                    {
                        "id": "aug2020",
                        "title": "Aug 2020 · Western China (−15h California clock lag)",
                        "shift_h": 15,
                        "note": "Sony A7R II kept California time while shooting Gansu & Guilin, stamping 199 bright-daylight frames across 10 pm–4 am.",
                        "iphone": drift_aug20_iph, "camera": drift_aug20_sony, "bright": drift_aug20_sony_b,
                    },
                    {
                        "id": "fall2023",
                        "title": "Sep–Oct 2023 · US East Coast (+12h Beijing clock lag)",
                        "shift_h": -12,
                        "note": "Sony A7 IV stayed on GMT+8 after returning from China, flipping afternoon sunlight into 1–2 am.",
                        "iphone": drift_fall23_iph, "camera": drift_fall23_sony, "bright": drift_fall23_sony_b,
                    },
                    {
                        "id": "tibet2021",
                        "title": "Mar 2021 · Eastern Tibet (Apple Asia/Kolkata −2.5h bug)",
                        "shift_h": 2.5,
                        "note": "62 DJI Mavic Air 2 drone frames in Yunnan–Tibet (UTC+8) snapped across the border to India time (UTC+5:30).",
                        "iphone": drift_tibet_dji_fix, "camera": drift_tibet_dji_raw, "bright": drift_tibet_dji_raw,
                    },
                ],
                "solar": [
                    {
                        "label": lbl, "count": solar_stats[lbl]["count"],
                        "pct": round(solar_stats[lbl]["count"] / max(1, sum(v["count"] for v in solar_stats.values())) * 100, 1),
                        "avg_aes": round(float(np.mean(solar_stats[lbl]["aes"])), 3) if solar_stats[lbl]["aes"] else 0.0,
                        "share_pct": round(solar_stats[lbl]["shared"] / max(1, solar_stats[lbl]["count"]) * 100, 1),
                    }
                    for lbl, _, _ in SOLAR_LABELS
                ],
            },
            "vision": {
                "tot_ded_photos": tot_ded_p, "tot_iph_photos": tot_iph_p,
                "ded_skew": top_ded_scenes, "iph_skew": top_iph_scenes,
                "all_tags": [[r["label"], r["ded"], r["iph"], r["log2"], r["avg_aes"], r["samples"][0] if r["samples"] else -1] for r in div_rows],
                "census": {
                    "face_buckets": [{"faces": k, "count": face_buckets[k], "pct": round(face_buckets[k] / photo_count * 100, 1)} for k in ("0", "1", "2", "3", "4", "5", "6+")],
                    "human_faces": human_faces, "dog_faces": dog_faces, "cat_faces": cat_faces,
                    "smile_pct": round(smile_n / max(1, human_faces) * 100, 1),
                    "blink_pct": round(blink_n / max(1, human_faces) * 100, 1),
                    "eyeglasses_pct": round(eye_g / max(1, glasses_eval) * 100, 1),
                    "sunglasses_pct": round(sun_g / max(1, glasses_eval) * 100, 1),
                    "ocr_count": ocr_count, "ocr_pct": round(ocr_count / len(rows) * 100, 1),
                    "sticker_count": sticker_count, "sticker_pct": round(sticker_count / len(rows) * 100, 1),
                    "memories": memories_total, "highlights": highlights_total, "moments": moments_total,
                },
            },
            "ai": {
                "gear_profiles": gear_profiles,
                "deciles": deciles_out,
                "iconic_cliff": [
                    {
                        "gps": gps, "group": grp,
                        "scored": iconic_matrix[(gps, grp)][0],
                        "unscored": iconic_matrix[(gps, grp)][1],
                        "avg_pos": round(float(np.mean(iconic_matrix[(gps, grp)][2])), 3) if iconic_matrix[(gps, grp)][2] else None,
                    }
                    for gps in (True, False) for grp in ("Apple", "Dedicated", "Other")
                ],
                "manifold": manifold_pts,
                "favorites": favorites_list,
                "top3": sorted(top3_list, key=lambda x: -x["aes"]),
                "engagement": {
                    "never_viewed": never_viewed_n, "never_viewed_pct": round(never_viewed_n / len(rows) * 100, 1),
                    "viewed": viewed_n, "viewed_pct": round(viewed_n / len(rows) * 100, 1),
                    "shared_assets": shared_n_assets, "shared_pct": round(shared_n_assets / len(rows) * 100, 1),
                    "total_shares": total_shares, "total_views": total_views,
                },
            },
            "appendix": {
                "cameras": cameras_appendix,
                "lenses": lenses_appendix,
                "vision_top": vision_top_appendix,
                "sqlite_tables": sqlite_tables,
                "efficiency": {
                    "bin_kb": round(len(bin_chunks) / 1024, 1),
                    "bin_bytes_per_photo": 34,
                    "geo_kb": round(len(geo_chunks) / 1024, 1),
                    "geo_bytes_per_pt": 14,
                    "geo_count": n_geo,
                    "t0_sheets": tiles_meta["t0"]["count"],
                    "t0_px": tiles_meta["t0"]["tile_px"],
                    "t0_mb": tiles_meta["t0"]["total_mb"],
                    "t1_tiles": tiles_meta["t1"]["count"],
                    "t1_px": tiles_meta["t1"]["tile_px"],
                    "t1_mb": tiles_meta["t1"]["total_mb"],
                    "t1_avg_kb": tiles_meta["t1"]["avg_kb"],
                    "pyramid_total_mb": tiles_meta["total_mb"],
                },
            },
        }

        os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
        with open(OUT_JSON, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        with open(OUT_BIN, "wb") as f:
            f.write(bin_chunks)
        with open(OUT_GEO, "wb") as f:
            f.write(geo_chunks)

        print(f"\nWrote {OUT_JSON} ({os.path.getsize(OUT_JSON)/1024:.1f} KB)")
        print(f"Wrote {OUT_BIN} ({os.path.getsize(OUT_BIN)/1024:.1f} KB, {bin_count:,} photos x 34 bytes Morton-ordered)")
        print(f"Wrote {OUT_GEO} ({os.path.getsize(OUT_GEO)/1024:.1f} KB, {n_geo:,} GPS assets x 14 bytes) in {time.time()-t_start:.1f}s")
        print(f"Summary: active={len(rows):,} ({photo_count:,} photos, {video_count:,} videos) | {total_orig_b/1e9:.2f} GB cloud | {local_orig_b/1e9:.2f} GB local | {pkg_total_b/1e9:.2f} GB pkg")
        con.close()
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    build()
