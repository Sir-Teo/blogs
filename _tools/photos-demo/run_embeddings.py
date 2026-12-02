#!/usr/bin/env python3
"""
Two-stage CLIP ViT-B/32 embedding + Barnes-Hut t-SNE + K-Means(14) pipeline.
Stage 1 (--stage embed): runs PyTorch MPS GPU inference on all ~25k photos and saves raw embeddings.
Stage 2 (--stage project): runs in a clean process (no libtorch OpenMP clash) for PCA(50),
  MiniBatchKMeans(14), Barnes-Hut t-SNE(2D), and Apple Vision tag profiling.
"""

import argparse
import bz2
import collections
import json
import os
import plistlib
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import time

import numpy as np
from PIL import Image

PHOTOS_LIB = os.path.expanduser("~/Pictures/Photos Library.photoslibrary")
TAXONOMY_DIR = "/System/Library/PrivateFrameworks/PhotosFormats.framework/Versions/A/Resources"
SCRATCH = os.environ.get("PHOTOS_CACHE_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache"))
RAW_CACHE = os.path.join(SCRATCH, "photos_clip_raw.npz")
CACHE_PATH = os.path.join(SCRATCH, "photos_clip_cache.npz")
META_CACHE = os.path.join(SCRATCH, "photos_clip_meta.json")

CLIP_MEAN = np.array([0.48145466, 0.4578275, 0.40821073], dtype=np.float32).reshape(3, 1, 1)
CLIP_STD = np.array([0.26862954, 0.26130258, 0.27577711], dtype=np.float32).reshape(3, 1, 1)

ZERO_SHOT_PROBES = [
    ("milkyway", "Milky Way & Stars", "a night sky photograph of the Milky Way galaxy and stars"),
    ("alpine", "Peaks & Fjords", "dramatic snow-capped mountain peaks, alpine glaciers, and fjords"),
    ("desert", "Deserts & Canyons", "vast desert sand dunes, arid canyon cliffs, and red rocks"),
    ("basketball", "Basketball", "an indoor basketball court, hoop, or basketball game"),
    ("aviation", "Airplanes & Windows", "an airplane wing viewed through a window or airport runway"),
    ("food", "Food & Dining", "a close-up photograph of restaurant food, noodles, or dinner plates"),
    ("screenshot", "Screenshots & Text", "a smartphone screenshot of a webpage, text messages, or document"),
    ("skyline", "City & Architecture", "an urban city skyline, historic architecture, bridge, or streetscape"),
]

AESTHETIC_POS = [
    "an award-winning breathtaking landscape photograph with dramatic golden hour lighting and composition",
    "a stunning professional fine-art photograph shot on a full-frame camera",
]
AESTHETIC_NEG = [
    "a mundane smartphone screenshot of text, a document, or an accidental blurry snapshot",
    "an ugly cluttered snapshot with harsh indoor lighting and poor framing",
]


def clone_db():
    tmpdir = tempfile.mkdtemp(prefix="photos_clip_")
    db_src = os.path.join(PHOTOS_LIB, "database")
    for fn in ("Photos.sqlite", "Photos.sqlite-wal", "Photos.sqlite-shm"):
        src = os.path.join(db_src, fn)
        if os.path.exists(src):
            dst = os.path.join(tmpdir, fn)
            try:
                subprocess.run(["cp", "-c", src, dst], check=True)
            except Exception:
                shutil.copy2(src, dst)
    return tmpdir, os.path.join(tmpdir, "Photos.sqlite")


class ThumbDataset:
    def __init__(self, paths):
        self.paths = paths

    def __len__(self):
        return len(self.paths)

    def __getitem__(self, idx):
        p = self.paths[idx]
        try:
            with Image.open(p) as im:
                im = im.convert("RGB")
                w, h = im.size
                s = min(w, h)
                im = im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2)).resize((224, 224), Image.BICUBIC)
                arr = np.asarray(im, dtype=np.float32) / 255.0
                arr = (arr.transpose(2, 0, 1) - CLIP_MEAN) / CLIP_STD
                return idx, arr
        except Exception:
            return idx, np.zeros((3, 224, 224), dtype=np.float32)


def stage_embed():
    import torch
    from torch.utils.data import DataLoader
    from transformers import CLIPModel, CLIPTokenizer

    print("[Stage 1] Indexing active personal photos & running CLIP ViT-B/32 on MPS GPU...")
    tmpdir, db_path = clone_db()
    try:
        con = sqlite3.connect(db_path)
        cur = con.cursor()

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

        rows = cur.execute("""
            SELECT a.Z_PK, a.ZUUID, a.ZOVERALLAESTHETICSCORE, a.ZISDETECTEDSCREENSHOT,
                   e.ZCAMERAMAKE, a.ZDATECREATED
            FROM ZASSET a
            LEFT JOIN ZEXTENDEDATTRIBUTES e ON a.ZEXTENDEDATTRIBUTES = e.Z_PK
            WHERE a.ZTRASHEDSTATE = 0 AND a.ZBUNDLESCOPE = 0 AND a.ZKIND = 0
            ORDER BY COALESCE(a.ZDATECREATED, 0) ASC, a.Z_PK ASC
        """).fetchall()
        con.close()

        pks, paths, aes_arr, is_ded, is_scr = [], [], [], [], []
        for pk, uuid, aes, scr, mk, _ in rows:
            if uuid in uuid_to_thumb:
                pks.append(pk)
                paths.append(uuid_to_thumb[uuid])
                aes_arr.append(float(aes) if aes is not None else np.nan)
                is_scr.append(1 if scr == 1 else 0)
                is_ded.append(1 if mk in ("SONY", "Canon", "NIKON CORPORATION", "DJI", "Hasselblad") else 0)

        N = len(pks)
        t_gpu = time.time()
        device = "mps" if torch.backends.mps.is_available() else "cpu"
        model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").to(device).eval()
        tokenizer = CLIPTokenizer.from_pretrained("openai/clip-vit-base-patch32")

        loader = DataLoader(ThumbDataset(paths), batch_size=256, shuffle=False, num_workers=6, prefetch_factor=2)
        embs = np.zeros((N, 512), dtype=np.float32)
        done = 0
        with torch.no_grad():
            for idxs, batch in loader:
                batch = batch.to(device, non_blocking=True)
                with torch.autocast(device_type=device, dtype=torch.float16):
                    feats = model.get_image_features(pixel_values=batch)
                feats = feats.float()
                feats = feats / feats.norm(dim=-1, keepdim=True).clamp(min=1e-6)
                embs[idxs.numpy()] = feats.cpu().numpy()
                done += len(idxs)
                if done % 5120 == 0 or done == N:
                    print(f"    Embedded {done:,}/{N:,} ({done / (time.time() - t_gpu):.0f} imgs/sec)")

        def encode_texts(texts):
            toks = tokenizer(texts, padding=True, truncation=True, return_tensors="pt").to(device)
            with torch.no_grad():
                tf = model.get_text_features(**toks).float()
                tf = tf / tf.norm(dim=-1, keepdim=True).clamp(min=1e-6)
            return tf.cpu().numpy()

        probe_vecs = encode_texts([p[2] for p in ZERO_SHOT_PROBES])
        probe_sims = (embs @ probe_vecs.T).astype(np.float16)

        pos_v = encode_texts(AESTHETIC_POS).mean(axis=0); pos_v /= np.linalg.norm(pos_v)
        neg_v = encode_texts(AESTHETIC_NEG).mean(axis=0); neg_v /= np.linalg.norm(neg_v)
        clip_aes = ((embs @ pos_v) - (embs @ neg_v)).astype(np.float32)

        np.savez_compressed(
            RAW_CACHE,
            pks=np.array(pks, dtype=np.int64),
            embs=embs.astype(np.float16),
            aes=np.array(aes_arr, dtype=np.float32),
            is_ded=np.array(is_ded, dtype=np.int8),
            is_scr=np.array(is_scr, dtype=np.int8),
            probe_sims=probe_sims,
            clip_aes=clip_aes,
        )
        print(f"    Saved raw CLIP embeddings ({N:,} x 512) to {RAW_CACHE} in {time.time() - t_gpu:.1f}s")
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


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
                    lbl = loc_en.get(parts[-1], parts[-1])
                    sid_map[sid] = lbl
                    if sid >= 2 ** 31:
                        sid_map[sid - 2 ** 32] = lbl
    return sid_map


def stage_project():
    from scipy.stats import pearsonr, spearmanr
    from sklearn.cluster import MiniBatchKMeans
    from sklearn.decomposition import PCA
    from sklearn.manifold import TSNE

    print("[Stage 2] Loading cached CLIP embeddings (clean process, zero torch/OMP clash)...")
    raw = np.load(RAW_CACHE)
    pks = raw["pks"]
    embs = raw["embs"].astype(np.float32)
    aes_arr = raw["aes"]
    is_ded = raw["is_ded"]
    is_scr = raw["is_scr"]
    probe_sims = raw["probe_sims"].astype(np.float32)
    clip_aes = raw["clip_aes"]
    N = len(pks)

    valid = ~np.isnan(aes_arr)
    r_pear, _ = pearsonr(clip_aes[valid], aes_arr[valid])
    r_spear, _ = spearmanr(clip_aes[valid], aes_arr[valid])
    print(f"    CLIP vs Apple Aesthetic: Pearson r = {r_pear:.4f}, Spearman rho = {r_spear:.4f}")

    ded_embs = embs[is_ded == 1]
    iph_embs = embs[(is_ded == 0) & (is_scr == 0)]
    ded_cent = ded_embs.mean(axis=0); ded_cent /= np.linalg.norm(ded_cent)
    iph_cent = iph_embs.mean(axis=0); iph_cent /= np.linalg.norm(iph_cent)
    ded_spread = float(1.0 - (ded_embs @ ded_cent).mean())
    iph_spread = float(1.0 - (iph_embs @ iph_cent).mean())
    print(f"    Semantic cosine spread: Dedicated={ded_spread:.4f}, iPhone={iph_spread:.4f}")

    # PCA(50) + K-Means(14) + Barnes-Hut t-SNE
    t0 = time.time()
    pca = PCA(n_components=50, random_state=42)
    emb50 = pca.fit_transform(embs)
    var_explained = float(pca.explained_variance_ratio_.sum())
    print(f"    PCA(50) explains {var_explained*100:.1f}% variance ({time.time()-t0:.1f}s)")

    km = MiniBatchKMeans(n_clusters=14, random_state=42, batch_size=2048, n_init=10)
    clusters = km.fit_predict(embs)

    t1 = time.time()
    tsne = TSNE(
        n_components=2,
        perplexity=42,
        learning_rate="auto",
        init="pca",
        max_iter=850,
        method="barnes_hut",
        angle=0.5,
        random_state=42,
        n_jobs=-1,
    )
    xy = tsne.fit_transform(emb50).astype(np.float32)
    print(f"    Barnes-Hut t-SNE finished in {time.time()-t1:.1f}s | X=[{xy[:,0].min():.1f},{xy[:,0].max():.1f}] Y=[{xy[:,1].min():.1f},{xy[:,1].max():.1f}]")

    # Profile clusters against Apple Vision scene tags
    tmpdir, db_path = clone_db()
    try:
        con = sqlite3.connect(db_path)
        cur = con.cursor()
        sid_map = load_scene_taxonomy()
        pk_to_ci = {int(pk): int(clusters[i]) for i, pk in enumerate(pks)}
        c_tags = [collections.Counter() for _ in range(14)]
        SKIP = {
            "Sky", "Blue Sky", "Outdoor", "Land", "People", "Adult", "Man", "Woman", "Girl",
            "Human Body", "Head", "Arm", "Hair", "Equipment", "Structure", "Cloudy", "Water",
            "Liquid", "Natural Environment", "Wood Processed", "Face", "Cheek",
        }
        for pk, sid in cur.execute("""
            SELECT a.Z_PK, sc.ZSCENEIDENTIFIER
            FROM ZSCENECLASSIFICATION sc
            JOIN ZADDITIONALASSETATTRIBUTES aa ON sc.ZASSETATTRIBUTES = aa.Z_PK
            JOIN ZASSET a ON aa.ZASSET = a.Z_PK
            WHERE a.ZTRASHEDSTATE=0 AND a.ZBUNDLESCOPE=0 AND a.ZKIND=0
              AND sc.ZCLASSIFICATIONTYPE=0 AND sc.ZCONFIDENCE >= 0.55
        """):
            ci = pk_to_ci.get(pk)
            if ci is None:
                continue
            lbl = sid_map.get(sid)
            if lbl and not lbl.startswith("UNKNOWN_") and lbl not in SKIP:
                c_tags[ci][lbl] += 1
        con.close()
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

    # Compute 2D nearest-neighbor camera purity (in 50-d PCA CLIP space, sample 4k pts for speed)
    from sklearn.neighbors import NearestNeighbors
    rng = np.random.default_rng(42)
    samp = rng.choice(N, size=min(6000, N), replace=False)
    nn = NearestNeighbors(n_neighbors=6, metric="cosine", n_jobs=-1).fit(emb50)
    _, nbrs = nn.kneighbors(emb50[samp])
    nbrs = nbrs[:, 1:]  # exclude self
    ded_mask_s = is_ded[samp] == 1
    iph_mask_s = (is_ded[samp] == 0) & (is_scr[samp] == 0)
    ded_nn_purity = float(is_ded[nbrs[ded_mask_s]].mean() * 100)
    iph_nn_purity = float(((is_ded[nbrs[iph_mask_s]] == 0) & (is_scr[nbrs[iph_mask_s]] == 0)).mean() * 100)
    print(f"    5-NN visual neighborhood purity: Dedicated={ded_nn_purity:.1f}%, iPhone={iph_nn_purity:.1f}%")

    # Compute 2D Gaussian KDE grid (80x80) for topographic density contours!
    x_min, x_max = float(np.percentile(xy[:, 0], 0.2)), float(np.percentile(xy[:, 0], 99.8))
    y_min, y_max = float(np.percentile(xy[:, 1], 0.2)), float(np.percentile(xy[:, 1], 99.8))
    pad_x = (x_max - x_min) * 0.04
    pad_y = (y_max - y_min) * 0.04
    x0, x1 = x_min - pad_x, x_max + pad_x
    y0, y1 = y_min - pad_y, y_max + pad_y
    xn = np.clip((xy[:, 0] - x0) / (x1 - x0), 0.0, 1.0)
    yn = np.clip((xy[:, 1] - y0) / (y1 - y0), 0.0, 1.0)

    from scipy.ndimage import gaussian_filter
    G = 72
    hist, _, _ = np.histogram2d(xn, yn, bins=G, range=[[0, 1], [0, 1]])
    kde_grid = gaussian_filter(hist.T, sigma=1.6)
    kde_grid = (kde_grid / max(1e-6, kde_grid.max())).astype(np.float32)

    cluster_info = []
    for ci in range(14):
        mask = clusters == ci
        cnt = int(mask.sum())
        cx = float(np.median(xn[mask]))
        cy = float(np.median(yn[mask]))
        ded_pct = float(is_ded[mask].mean() * 100)
        scr_pct = float(is_scr[mask].mean() * 100)
        mean_aes = float(np.nanmean(aes_arr[mask]))
        top_t = [t for t, _ in c_tags[ci].most_common(6)]
        top_p = ZERO_SHOT_PROBES[int(probe_sims[mask].mean(axis=0).argmax())][1]
        print(f"  Cluster {ci:2d}: n={cnt:5,} | ded={ded_pct:4.1f}% scr={scr_pct:4.1f}% aes={mean_aes:.3f} | clip={top_p:18s} | tags={top_t}")
        cluster_info.append({
            "id": ci, "count": cnt, "cx": round(cx, 4), "cy": round(cy, 4),
            "ded_pct": round(ded_pct, 1), "scr_pct": round(scr_pct, 1),
            "avg_aes": round(mean_aes, 3), "top_tags": top_t, "clip_match": top_p,
        })

    np.savez_compressed(
        CACHE_PATH,
        pks=pks,
        xn=xn.astype(np.float32),
        yn=yn.astype(np.float32),
        clusters=clusters.astype(np.uint8),
        probe_sims=probe_sims.astype(np.float16),
        clip_aes=clip_aes.astype(np.float32),
        kde_grid=kde_grid,
    )
    with open(META_CACHE, "w") as f:
        json.dump({
            "model": "openai/clip-vit-base-patch32",
            "n_embedded": N,
            "dim": 512,
            "pca_var_50": round(var_explained, 4),
            "clip_vs_apple_pearson_r": round(float(r_pear), 4),
            "clip_vs_apple_spearman_rho": round(float(r_spear), 4),
            "ded_semantic_spread": round(ded_spread, 4),
            "iph_semantic_spread": round(iph_spread, 4),
            "ded_nn_purity": round(ded_nn_purity, 1),
            "iph_nn_purity": round(iph_nn_purity, 1),
            "probes": [{"id": p[0], "label": p[1], "prompt": p[2]} for p in ZERO_SHOT_PROBES],
            "clusters": cluster_info,
        }, f, indent=2)
    print(f"SAVED {CACHE_PATH} and {META_CACHE} cleanly!")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stage", choices=["all", "embed", "project"], default="all")
    args = ap.parse_args()
    if args.stage == "embed":
        stage_embed()
    elif args.stage == "project":
        stage_project()
    else:
        if not os.path.exists(RAW_CACHE):
            subprocess.run([sys.executable, __file__, "--stage", "embed"], check=True)
        subprocess.run([sys.executable, __file__, "--stage", "project"], check=True)


if __name__ == "__main__":
    main()
