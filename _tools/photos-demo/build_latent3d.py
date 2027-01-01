#!/usr/bin/env python3
"""
Compute true 3D orthogonal CLIP latent depth (z3) and exact 512-d CLIP visual twin graph
for all embedded photographs, packed in exact Morton Z-order into assets/data/photos/latent3d.bin
(12 bytes per photograph):
  - z3_u16  (2B): 3D latent depth normalized to 0..65535 (mapped to [-1, +1] in WebGL2)
  - nn0..3  (8B): 4 exact 512-d CLIP visual twin Morton indices (cross-day diverse!)
  - s01_u8  (1B): packed 4-bit cosine similarities for nn0 (hi) & nn1 (lo) [0.65..0.99]
  - s23_u8  (1B): packed 4-bit cosine similarities for nn2 (hi) & nn3 (lo) [0.65..0.99]
"""
import json
import os
import shutil
import sqlite3
import struct
import subprocess
import tempfile
import time
import numpy as np
import torch
from sklearn.decomposition import PCA

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SCRATCH = os.environ.get("PHOTOS_CACHE_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache"))
CLIP_RAW = os.path.join(SCRATCH, "photos_clip_raw.npz")
CLIP_CACHE = os.path.join(SCRATCH, "photos_clip_cache.npz")
MORTON_CACHE = os.path.join(SCRATCH, "photos_morton_grid.npz")
PHOTOS_LIB = os.path.expanduser("~/Pictures/Photos Library.photoslibrary")
OUT_BIN = os.path.join(REPO, "assets", "data", "photos", "latent3d.bin")
OUT_META = os.path.join(SCRATCH, "photos_latent3d_meta.json")


def load_pk_timestamps():
    """Read ZDATECREATED for every photo pk via safe APFS read-only clone."""
    tmpdir = tempfile.mkdtemp(prefix="photos_ts_")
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
        rows = con.execute(
            "SELECT Z_PK, COALESCE(ZDATECREATED, 0), COALESCE(ZOVERALLAESTHETICSCORE, 0.45) "
            "FROM ZASSET WHERE ZTRASHEDSTATE=0 AND ZBUNDLESCOPE=0 AND ZKIND=0"
        ).fetchall()
        con.close()
        return {int(r[0]): (float(r[1]), float(r[2])) for r in rows}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def main():
    t0 = time.time()
    print("[1/4] Loading 512-d CLIP embeddings, Morton order, and timestamps...")
    raw = np.load(CLIP_RAW)
    cache = np.load(CLIP_CACHE)
    morton = np.load(MORTON_CACHE)

    raw_pks = raw["pks"]
    raw_embs = raw["embs"].astype(np.float32)
    cache_pks = cache["pks"]
    xn_c = cache["xn"].astype(np.float32)
    yn_c = cache["yn"].astype(np.float32)
    clusters_c = cache["clusters"].astype(np.int32)
    probe_sims_c = cache["probe_sims"].astype(np.float32)
    pks_m = morton["pks_m"]
    hide_m = morton["hide_m"]

    N = len(pks_m)
    raw_map = {int(pk): i for i, pk in enumerate(raw_pks)}
    cache_map = {int(pk): i for i, pk in enumerate(cache_pks)}
    pk_ts_aes = load_pk_timestamps()

    # Reorder all arrays into exact Morton Z-order (0..N-1) so indices match atlas25k.bin 1:1!
    embs_m = np.zeros((N, 512), dtype=np.float32)
    xn_m = np.zeros(N, dtype=np.float32)
    yn_m = np.zeros(N, dtype=np.float32)
    cl_m = np.zeros(N, dtype=np.int32)
    ts_m = np.zeros(N, dtype=np.float64)
    aes_m = np.zeros(N, dtype=np.float32)
    probes_m = np.zeros((N, 8), dtype=np.float32)

    for mi, pk in enumerate(pks_m):
        pki = int(pk)
        embs_m[mi] = raw_embs[raw_map[pki]]
        ci = cache_map[pki]
        xn_m[mi] = xn_c[ci]
        yn_m[mi] = yn_c[ci]
        cl_m[mi] = clusters_c[ci]
        probes_m[mi] = probe_sims_c[ci]
        ts, av = pk_ts_aes.get(pki, (0.0, 0.45))
        ts_m[mi] = ts
        aes_m[mi] = av

    # L2-normalize embeddings
    embs_m /= np.maximum(1e-8, np.linalg.norm(embs_m, axis=1, keepdims=True))

    print(f"[2/4] Computing exact {N:,} x {N:,} 512-d CLIP top-256 neighbor graph on Apple Silicon GPU...")
    device = torch.device("mps" if torch.backends.mps.is_available() else "cpu")
    E = torch.from_numpy(embs_m).to(device)
    K_SEARCH = 256
    top_idx = np.zeros((N, K_SEARCH), dtype=np.int32)
    top_sim = np.zeros((N, K_SEARCH), dtype=np.float32)
    t_mm = time.time()
    for s in range(0, N, 2048):
        sims = E[s:s + 2048] @ E.T
        vals, inds = torch.topk(sims, k=K_SEARCH, dim=1)
        top_idx[s:s + 2048] = inds.cpu().numpy()
        top_sim[s:s + 2048] = vals.cpu().numpy()
    print(f"    Exact {N*N/1e6:.0f}M cosine comparisons finished in {time.time() - t_mm:.2f}s on {device}.")

    print("[3/4] Computing sculptural 3D latent Z-axis (orthogonal CLIP semantic PC + graph smoothing)...")
    # Regress out (xn, yn, 1) from top-12 PCA components of 512-d CLIP to extract true orthogonal 3D structure!
    pca = PCA(n_components=12, random_state=42)
    pcs = pca.fit_transform(embs_m)
    X_xy = np.column_stack([xn_m - 0.5, yn_m - 0.5, np.ones(N, dtype=np.float32)])
    coef, _, _, _ = np.linalg.lstsq(X_xy, pcs, rcond=None)
    resid = pcs - X_xy @ coef
    # Pick dominant residual principal axis
    resid_var = resid.var(axis=0)
    z_raw = resid[:, int(np.argmax(resid_var))].astype(np.float32)
    z_raw = (z_raw - z_raw.mean()) / (z_raw.std() + 1e-6)

    # Blend 70% orthogonal semantic PC + 30% standardized aesthetic elevation
    aes_z = (aes_m - aes_m.mean()) / (aes_m.std() + 1e-6)
    z = 0.70 * z_raw + 0.30 * aes_z

    # Two light 12-NN CLIP graph smoothing passes so clusters form cohesive floating 3D nebulae
    nbr12 = top_idx[:, 1:13]
    for _ in range(2):
        z = 0.58 * z + 0.42 * z[nbr12].mean(axis=1)

    # Normalize cleanly to [0, 1] with gentle percentile clipping so tails stay sculptural
    lo, hi = np.percentile(z, 0.5), np.percentile(z, 99.5)
    z_norm = np.clip((z - lo) / max(1e-5, hi - lo), 0.0, 1.0)
    z_u16 = np.round(z_norm * 65535.0).astype(np.uint16)

    print("[4/4] Selecting 4 diverse cross-trip visual twins per photo & packing latent3d.bin...")
    nn4 = np.zeros((N, 4), dtype=np.uint16)
    sim4 = np.zeros((N, 4), dtype=np.float32)
    span4 = np.zeros(N, dtype=np.float32)

    cross_trip_hits = 0
    cross_day_hits = 0
    # Progressive diversity tiers: (min_time_gap_sec, min_xy_dist, min_sim)
    TIERS = (
        (3024000.0, 0.065, 0.78),  # >= 35 days (different trip!) + spatially sweeping arc + strong visual twin
        (3024000.0, 0.0,   0.75),  # >= 35 days (different trip!)
        (604800.0,  0.045, 0.76),  # >= 7 days + visible arc
        (43200.0,   0.0,   0.0),   # >= 12 hours (different day)
        (3600.0,    0.0,   0.0),   # >= 1 hour
        (120.0,     0.0,   0.0),   # >= 2 min
        (0.0,       0.0,   0.0),   # any distinct photo
    )

    for i in range(N):
        ti = ts_m[i]
        xi, yi = float(xn_m[i]), float(yn_m[i])
        cands = top_idx[i]
        csims = top_sim[i]
        chosen = []
        chosen_ts = []

        # Slot 0: closest non-burst distinct frame (>= 15s away, fallback closest non-self)
        for j, sv in zip(cands, csims):
            j = int(j)
            if j == i:
                continue
            if abs(ts_m[j] - ti) >= 15.0:
                chosen.append((j, float(sv)))
                chosen_ts.append(ts_m[j])
                break
        if not chosen:
            for j, sv in zip(cands, csims):
                if int(j) != i:
                    chosen.append((int(j), float(sv)))
                    chosen_ts.append(ts_m[int(j)])
                    break

        # Slots 1..3: prefer cross-trip / cross-year visual soulmates that send sweeping arcs across the galaxy!
        for min_gap, min_xy, min_sim in TIERS:
            if len(chosen) >= 4:
                break
            for j, sv in zip(cands, csims):
                if float(sv) < min_sim:
                    break
                j = int(j)
                if j == i or any(c[0] == j for c in chosen):
                    continue
                tj = ts_m[j]
                if min_gap > 0.0 and (abs(tj - ti) < min_gap or any(abs(tj - ct) < min_gap for ct in chosen_ts)):
                    continue
                if min_xy > 0.0:
                    dx = float(xn_m[j]) - xi
                    dy = float(yn_m[j]) - yi
                    if dx * dx + dy * dy < min_xy * min_xy:
                        continue
                chosen.append((j, float(sv)))
                chosen_ts.append(tj)
                if min_gap >= 3024000.0:
                    cross_trip_hits += 1
                if min_gap >= 43200.0:
                    cross_day_hits += 1
                if len(chosen) >= 4:
                    break

        d_sum = 0.0
        for k in range(4):
            j = chosen[k][0]
            nn4[i, k] = j
            sim4[i, k] = chosen[k][1]
            if k >= 1:
                d_sum += float(np.hypot(xn_m[j] - xi, yn_m[j] - yi))
        span4[i] = d_sum / 3.0

    # Quantize similarities [0.65..0.99] into 4-bit nibbles (0..15)
    qsim = np.clip(np.round((sim4 - 0.65) / (0.99 - 0.65) * 15.0), 0, 15).astype(np.uint8)

    # Pick 6 showcase tour anchors (highest-aesthetic photos with sweeping cross-trip twin arcs!)
    # Also compute true 3D cluster centroids (cx, cy, cz)
    cl_cz = {}
    for c in range(14):
        mask = cl_m == c
        cl_cz[str(c)] = round(float(z_norm[mask].mean()), 4) if mask.any() else 0.5

    def best_photo(mask, score_arr):
        idxs = np.where(mask)[0]
        if len(idxs) == 0:
            return 0
        # Reward aesthetic/probe relevance + strong cross-trip twin match + sweeping arc span (capped at 0.35)
        sc = score_arr[idxs] + 0.45 * sim4[idxs, 1] + 0.55 * np.minimum(span4[idxs], 0.35)
        return int(idxs[int(np.argmax(sc))])

    tour_anchors = [
        {"title": "Scenic Overlooks", "desc": "Full-frame landscapes suspended high on the western wilderness continent", "idx": best_photo((cl_m == 3) & ~hide_m, aes_m), "probe": -1},
        {"title": "Deserts & Canyons", "desc": "Ochre dunes and red-rock horizons linked across Atacama, Gansu, and Utah", "idx": best_photo(probes_m[:, 2] > np.percentile(probes_m[:, 2], 97), aes_m), "probe": 2},
        {"title": "Milky Way & Stars", "desc": "152 dedicated-camera night skies floating in their own deep-indigo hollow", "idx": best_photo(probes_m[:, 0] > np.percentile(probes_m[:, 0], 98), aes_m), "probe": 0},
        {"title": "Coasts & Sunsets", "desc": "Golden-hour ocean horizons bridging Pacific cliffs and Norwegian fjords", "idx": best_photo((cl_m == 13) & ~hide_m, aes_m), "probe": -1},
        {"title": "Basketball & Arenas", "desc": "Courtside shots and score screenshots, about three in four from an iPhone", "idx": best_photo(probes_m[:, 3] > np.percentile(probes_m[:, 3], 98.5), probes_m[:, 3]), "probe": 3},
        {"title": "Screenshots & Documents", "desc": "Utility captures pressed flat onto the low-aesthetic edge of the cloud", "idx": best_photo(cl_m == 5, probes_m[:, 6]), "probe": 6},
    ]

    buf = bytearray()
    for i in range(N):
        s01 = (int(qsim[i, 0]) << 4) | int(qsim[i, 1])
        s23 = (int(qsim[i, 2]) << 4) | int(qsim[i, 3])
        buf.extend(struct.pack("<HHHHHBB", int(z_u16[i]), int(nn4[i, 0]), int(nn4[i, 1]), int(nn4[i, 2]), int(nn4[i, 3]), s01, s23))

    os.makedirs(os.path.dirname(OUT_BIN), exist_ok=True)
    with open(OUT_BIN, "wb") as f:
        f.write(buf)
    with open(OUT_META, "w", encoding="utf-8") as f:
        json.dump({"cluster_cz": cl_cz, "tour": tour_anchors}, f, indent=2)

    print(f"Wrote {OUT_BIN} ({len(buf)/1024:.1f} KB, {N:,} photos x 12 bytes) in {time.time()-t0:.2f}s")
    print(f"Cross-trip (>=35d) rate: {cross_trip_hits / (N * 3) * 100:.1f}% | Cross-day (>=12h) rate: {cross_day_hits / (N * 3) * 100:.1f}% | median sims: {[round(float(np.median(sim4[:,k])), 3) for k in range(4)]} | median arc span: {np.median(span4):.3f}")
    print("Tour anchors:", [(t["title"], t["idx"]) for t in tour_anchors])


if __name__ == "__main__":
    main()
