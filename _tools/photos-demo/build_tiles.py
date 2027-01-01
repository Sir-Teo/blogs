#!/usr/bin/env python3
"""
Builds a two-tier, spatially-coherent Morton Z-order WebP sprite pyramid for all
embedded personal photos, plus a zero-overlap KD-partition mosaic grid.

Output layout under assets/data/photos/tiles/:
  - t0_0.webp .. t0_3.webp   : Tier 0 overview (16x16 px, 128x64 = 8,192 sprites/sheet)
                               Loaded upfront (~0.9 MB total) into one WebGL2 TEXTURE_2D_ARRAY.
  - t1_00.webp .. t1_24.webp : Tier 1 lazy zoom tiles (40x40 px, 32x32 = 1,024 sprites/sheet)
                               Morton Z-order spatial clusters (~4.3 MB total; only 1-3 tiles
                               [~180 KB each] fetched on demand when zooming or hovering).

Photos of people and screens are published as a 4x4 mosaic in both tiers: every
screenshot, every photo in the clusters listed in HIDE_CLUSTERS, and every photo in
which Apple detected a face.

Pure bit-shift addressing for Morton-ordered photo index i in [0, N):
  - Tier 0: sheet = i >> 13,  cell = i & 8191, col = cell & 127, row = cell >> 7
  - Tier 1: tile  = i >> 10,  cell = i & 1023, col = cell & 31,  row = cell >> 5
"""

import json
import multiprocessing
import os
import shutil
import sqlite3
import subprocess
import tempfile
import time

import numpy as np
from PIL import Image

from run_embeddings import load_scene_taxonomy

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TILES_DIR = os.path.join(REPO_ROOT, "assets", "data", "photos", "tiles")
SCRATCH = os.environ.get("PHOTOS_CACHE_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache"))
CLIP_CACHE = os.path.join(SCRATCH, "photos_clip_cache.npz")
TILES_CACHE = os.path.join(SCRATCH, "photos_tiles_meta.json")
PHOTOS_LIB = os.path.expanduser("~/Pictures/Photos Library.photoslibrary")

T0_SZ, T0_COLS, T0_ROWS, T0_Q = 16, 128, 64, 54   # 8,192 / sheet -> 4 sheets
T1_SZ, T1_COLS, T1_ROWS, T1_Q = 40, 32, 32, 54    # 1,024 / sheet -> 25 sheets
HIDE_CLUSTERS = (5, 11)  # Screenshots & Documents, Indoor Gatherings, Close-Ups & Selfies
MOSAIC = 4                   # cells per side; divides both 16 and 40
GRID_COLS = 200


def morton_codes(xn, yn):
    ix = np.clip((xn * 1023.0).astype(np.uint32), 0, 1023)
    iy = np.clip((yn * 1023.0).astype(np.uint32), 0, 1023)

    def part(n):
        n = (n | (n << 8)) & 0x00FF00FF
        n = (n | (n << 4)) & 0x0F0F0F0F
        n = (n | (n << 2)) & 0x33333333
        n = (n | (n << 1)) & 0x55555555
        return n

    return part(ix) | (part(iy) << 1)


def kd_grid_assign(xn, yn, cols, rows):
    """
    Neighborhood-preserving, zero-overlap assignment of N points onto a cols x rows grid
    via recursive exact-capacity binary space partitioning (~0.04s for 25k points).
    """
    n = len(xn)
    gx = np.zeros(n, dtype=np.uint8)
    gy = np.zeros(n, dtype=np.uint8)

    def rec(idxs, c0, r0, nc, nr):
        m = len(idxs)
        if m == 0:
            return
        if m == 1 or (nc == 1 and nr == 1):
            gx[idxs] = c0
            gy[idxs] = r0
            return
        if nc >= nr:
            left_c = nc // 2
            right_c = nc - left_c
            # Exact proportional split matching cell capacities (with total capacity >= m)
            cap_l = left_c * nr
            cap_r = right_c * nr
            k_l = int(round(m * (cap_l / (cap_l + cap_r))))
            k_l = max(m - cap_r, min(cap_l, k_l))
            part = np.argpartition(xn[idxs], k_l - 1) if 0 < k_l < m else np.arange(m)
            rec(idxs[part[:k_l]], c0, r0, left_c, nr)
            rec(idxs[part[k_l:]], c0 + left_c, r0, right_c, nr)
        else:
            top_r = nr // 2
            bot_r = nr - top_r
            cap_t = nc * top_r
            cap_b = nc * bot_r
            k_t = int(round(m * (cap_t / (cap_t + cap_b))))
            k_t = max(m - cap_b, min(cap_t, k_t))
            part = np.argpartition(yn[idxs], k_t - 1) if 0 < k_t < m else np.arange(m)
            rec(idxs[part[:k_t]], c0, r0, nc, top_r)
            rec(idxs[part[k_t:]], c0, r0 + top_r, nc, bot_r)

    rec(np.arange(n, dtype=np.int32), 0, 0, cols, rows)
    return gx, gy


def mosaic(im, size):
    return im.resize((MOSAIC, MOSAIC), Image.BOX).resize((size, size), Image.NEAREST)


def _build_t1_tile(args):
    tile_idx, paths, hidden, out_path = args
    sheet_t1 = Image.new("RGB", (T1_COLS * T1_SZ, T1_ROWS * T1_SZ), (12, 15, 22))
    t0_strip = np.full((len(paths), T0_SZ, T0_SZ, 3), 16, dtype=np.uint8)
    for k, p in enumerate(paths):
        if not p:
            continue
        try:
            with Image.open(p) as im:
                im.draft("RGB", (128, 128))
                im = im.convert("RGB")
                w, h = im.size
                s = min(w, h)
                crop = im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2))
                im1 = crop.resize((T1_SZ, T1_SZ), Image.LANCZOS)
                im0 = im1.resize((T0_SZ, T0_SZ), Image.LANCZOS)
                if hidden[k]:
                    im0 = mosaic(im1, T0_SZ)
                    im1 = mosaic(im1, T1_SZ)
                r, c = divmod(k, T1_COLS)
                sheet_t1.paste(im1, (c * T1_SZ, r * T1_SZ))
                t0_strip[k] = np.asarray(im0, dtype=np.uint8)
        except Exception:
            pass
    sheet_t1.save(out_path, format="WEBP", quality=T1_Q, method=5)
    return tile_idx, os.path.getsize(out_path), t0_strip


def main():
    t0 = time.time()
    print("[Tiles 1/3] Computing Morton Z-order & KD-mosaic grid...")
    c = np.load(CLIP_CACHE)
    pks = c["pks"]
    xn = c["xn"].astype(np.float32)
    yn = c["yn"].astype(np.float32)
    N = len(pks)

    # Sort all photos by 2D Morton Z-order of their normalized t-SNE coordinates
    m_order = np.argsort(morton_codes(xn, yn), kind="mergesort")
    pks_m = pks[m_order]
    xn_m = xn[m_order]
    yn_m = yn[m_order]

    grid_rows = (N + GRID_COLS - 1) // GRID_COLS
    assert grid_rows <= 256, "Atlas grid coordinates must fit in one byte"
    gx_m, gy_m = kd_grid_assign(xn_m, yn_m, GRID_COLS, grid_rows)
    # Verify zero collisions
    slots = set(zip(gx_m.tolist(), gy_m.tolist()))
    assert len(slots) == N, f"Grid collision detected: {len(slots)} != {N}"
    print(f"    Morton order & zero-overlap {GRID_COLS}x{grid_rows} mosaic computed in {time.time() - t0:.2f}s.")

    # Map Z_PK -> derivative thumbnail path via read-only APFS clone
    print("[Tiles 2/3] Resolving local derivative thumbnails & rendering 25 Tier-1 + 4 Tier-0 WebP sheets...")
    tmp = tempfile.mkdtemp(prefix="photos_tiles_")
    try:
        db_src = os.path.join(PHOTOS_LIB, "database")
        for fn in ("Photos.sqlite", "Photos.sqlite-wal", "Photos.sqlite-shm"):
            src = os.path.join(db_src, fn)
            if os.path.exists(src):
                subprocess.run(["cp", "-c", src, os.path.join(tmp, fn)], check=True)
        con = sqlite3.connect(os.path.join(tmp, "Photos.sqlite"))
        pk_uuid = dict(con.execute(
            "SELECT Z_PK, ZUUID FROM ZASSET WHERE ZTRASHEDSTATE=0 AND ZBUNDLESCOPE=0 AND ZKIND=0"
        ).fetchall())
        hide_pks = {pk for (pk,) in con.execute("""
            SELECT Z_PK FROM ZASSET WHERE ZISDETECTEDSCREENSHOT = 1
            UNION SELECT ZASSETFORFACE FROM ZDETECTEDFACE WHERE ZASSETFORFACE IS NOT NULL
        """)}
        # A new projection can move people outside the curated clusters.
        sensitive = {sid for sid, name in load_scene_taxonomy().items()
                     if name in {"People", "Selfie", "Portrait", "Self-Portrait", "Crowd", "Close-up"}}
        hide_pks.update(pk for pk, sid in con.execute("""
            SELECT aa.ZASSET, sc.ZSCENEIDENTIFIER
            FROM ZSCENECLASSIFICATION sc
            JOIN ZADDITIONALASSETATTRIBUTES aa ON sc.ZASSETATTRIBUTES = aa.Z_PK
            WHERE sc.ZCLASSIFICATIONTYPE = 0
        """) if sid in sensitive)
        con.close()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    clusters_m = c["clusters"][m_order]
    hide_m = np.array([int(pk) in hide_pks for pk in pks_m]) | np.isin(clusters_m, HIDE_CLUSTERS)
    print(f"    Publishing {int(hide_m.sum()):,}/{N:,} thumbnails as a {MOSAIC}x{MOSAIC} mosaic.")

    deriv_root = os.path.join(PHOTOS_LIB, "resources", "derivatives")
    u2p = {}
    for rdir, _, files in os.walk(deriv_root):
        for fn in files:
            if fn.endswith(".jpeg"):
                u = fn.split("_", 1)[0]
                if "_1_105_c." in fn or u not in u2p:
                    u2p[u] = os.path.join(rdir, fn)

    paths_m = [u2p.get(pk_uuid.get(int(pk), ""), "") for pk in pks_m]
    missing = sum(1 for p in paths_m if not p)
    print(f"    Matched {N - missing:,}/{N:,} local thumbnails (missing={missing}).")

    assert not missing and set(pks_m) == set(pk_uuid), "Photos changed since embedding"
    os.makedirs(TILES_DIR, exist_ok=True)
    # Clean any stale tiles
    for fn in os.listdir(TILES_DIR):
        if fn.endswith(".webp"):
            os.remove(os.path.join(TILES_DIR, fn))

    t1_per = T1_COLS * T1_ROWS  # 1,024
    n_t1 = (N + t1_per - 1) // t1_per  # 25
    jobs = []
    t1_bboxes = []
    for ti in range(n_t1):
        i0 = ti * t1_per
        i1 = min(N, i0 + t1_per)
        out_p = os.path.join(TILES_DIR, f"t1_{ti:02d}.webp")
        jobs.append((ti, paths_m[i0:i1], hide_m[i0:i1], out_p))
        t1_bboxes.append([
            round(float(xn_m[i0:i1].min()), 4),
            round(float(yn_m[i0:i1].min()), 4),
            round(float(xn_m[i0:i1].max()), 4),
            round(float(yn_m[i0:i1].max()), 4),
        ])

    t1_bytes = [0] * n_t1
    t0_strips = [None] * n_t1
    ncpu = max(2, min(8, multiprocessing.cpu_count()))
    with multiprocessing.Pool(ncpu) as pool:
        for ti, bsz, strip in pool.imap_unordered(_build_t1_tile, jobs):
            t1_bytes[ti] = bsz
            t0_strips[ti] = strip

    # Assemble the 4 Tier-0 overview sheets (each covers 8 exact Tier-1 tiles = 8,192 sprites!)
    print("[Tiles 3/3] Assembling 4 Tier-0 overview WebP sheets (16x16, 128x64 = 8,192 sprites/sheet)...")
    t0_per = T0_COLS * T0_ROWS  # 8,192
    n_t0 = (N + t0_per - 1) // t0_per  # 4
    t0_bytes = []
    all_t0 = np.concatenate(t0_strips, axis=0)  # (N, 16, 16, 3)
    assert len(all_t0) == N

    for s0 in range(n_t0):
        i0 = s0 * t0_per
        i1 = min(N, i0 + t0_per)
        canvas = np.full((T0_ROWS * T0_SZ, T0_COLS * T0_SZ, 3), 12, dtype=np.uint8)
        for k in range(i1 - i0):
            r, col = divmod(k, T0_COLS)
            canvas[r * T0_SZ:(r + 1) * T0_SZ, col * T0_SZ:(col + 1) * T0_SZ] = all_t0[i0 + k]
        out_p = os.path.join(TILES_DIR, f"t0_{s0}.webp")
        Image.fromarray(canvas, "RGB").save(out_p, format="WEBP", quality=T0_Q, method=5)
        t0_bytes.append(os.path.getsize(out_p))

    t0_mb = sum(t0_bytes) / (1024 * 1024)
    t1_mb = sum(t1_bytes) / (1024 * 1024)
    tot_mb = t0_mb + t1_mb

    # Save Morton order + grid coords + tile manifest to scratch for build_data.py
    np.savez_compressed(
        os.path.join(SCRATCH, "photos_morton_grid.npz"),
        pks_m=pks_m,
        gx_m=gx_m,
        gy_m=gy_m,
        hide_m=hide_m,
    )
    meta = {
        "n": N,
        "grid_cols": GRID_COLS,
        "grid_rows": grid_rows,
        "t0": {
            "count": n_t0, "tile_px": T0_SZ, "cols": T0_COLS, "rows": T0_ROWS,
            "per_sheet": t0_per, "width": T0_COLS * T0_SZ, "height": T0_ROWS * T0_SZ,
            "quality": T0_Q, "total_bytes": sum(t0_bytes), "total_mb": round(t0_mb, 2),
        },
        "t1": {
            "count": n_t1, "tile_px": T1_SZ, "cols": T1_COLS, "rows": T1_ROWS,
            "per_sheet": t1_per, "width": T1_COLS * T1_SZ, "height": T1_ROWS * T1_SZ,
            "quality": T1_Q, "total_bytes": sum(t1_bytes), "total_mb": round(t1_mb, 2),
            "avg_kb": round(sum(t1_bytes) / n_t1 / 1024, 1),
            "bboxes": t1_bboxes,
        },
        "total_mb": round(tot_mb, 2),
    }
    with open(TILES_CACHE, "w", encoding="utf-8") as f:
        json.dump(meta, f, separators=(",", ":"))

    print(f"\nDONE in {time.time() - t0:.1f}s!")
    print(f"  Tier 0 (16x16 overview, {n_t0} sheets): {t0_mb:.2f} MB ({[round(b/1024) for b in t0_bytes]} KB)")
    print(f"  Tier 1 (40x40 spatial, {n_t1} tiles):   {t1_mb:.2f} MB (avg {meta['t1']['avg_kb']} KB/tile)")
    print(f"  Combined {N:,}-photo WebP pyramid:    {tot_mb:.2f} MB")


if __name__ == "__main__":
    main()
