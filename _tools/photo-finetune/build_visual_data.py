#!/usr/bin/env python3
"""Compile enriched, 100% privacy-safe public analytics for the interactive figures.

Reads local experiment receipts, generated-image CLIP embeddings (gallery.npy),
LoRA adapter weights (adapter.safetensors), and anonymous binned/aggregate stats.
NEVER exports private photos, per-photo captions, filenames, UUIDs, or catalog IDs.
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image
from safetensors import safe_open
from sklearn.manifold import TSNE

HERE = Path(__file__).resolve().parent
PUB = HERE.parents[1] / "assets/data/photo-lora"
READS = HERE / "private/drive-reads"
CLIP_DIR = HERE / "private/clip-neighbors"
DATASET_DIR = HERE.parent / "photo-diffusion/private/dataset"

LAYERS = [
    ("noise_refiner", 2, "Image refiner"),
    ("context_refiner", 2, "Context refiner"),
    ("layers", 30, "Joint block"),
]
WEIGHTS = [
    "attention.to_q",
    "attention.to_k",
    "attention.to_v",
    "attention.to_out.0",
    "feed_forward.w1",
    "feed_forward.w2",
    "feed_forward.w3",
]


def read_jsonl(path: Path):
    with path.open() as f:
        for line in f:
            yield json.loads(line)


def build_first16():
    prompts = [
        "teophoto, a candid photograph of a sunlit city street after rain, reflections on the pavement",
        "teophoto, a photograph of a mountain lake at sunrise, soft mist and natural colors",
        "teophoto, a close-up photograph of a small dog resting beside a window, soft afternoon light",
        "teophoto, a photograph of a bowl of noodles on a wooden table in a cozy restaurant",
    ]
    short_labels = ["Wet city street", "Mountain lake", "Dog by window", "Bowl of noodles"]
    notes = {
        0: "Floating window panes detached from the facade.",
        4: "A strip of sunlit wet pavement.",
        10: "The third dog nearly dissolves into bright window glare.",
        11: "Looks more like a plated restaurant entrée than a bowl of noodles.",
    }
    im = Image.open(PUB / "first-sixteen.webp").convert("RGB")
    assert im.size == (1024, 1024)
    tiles = []
    for i in range(16):
        col, row = i % 4, i // 4
        crop = np.asarray(im.crop((col * 256, row * 256, (col + 1) * 256, (row + 1) * 256)), dtype=np.float32)
        lum = 0.2126 * crop[:, :, 0] + 0.7152 * crop[:, :, 1] + 0.0722 * crop[:, :, 2]
        hist, _ = np.histogram(lum, bins=16, range=(0, 256))
        hist_norm = (hist / hist.max()).round(3).tolist()
        mean_rgb = crop.mean(axis=(0, 1)).round(0).astype(int).tolist()
        tiles.append({
            "index": i,
            "order": i + 1,
            "col": col,
            "row": row,
            "seed": 20261209 + i,
            "label": short_labels[col],
            "prompt": prompts[col],
            "note": notes.get(i, ""),
            "luma_mean": round(float(lum.mean()), 1),
            "luma_hist": hist_norm,
            "rgb": mean_rgb,
        })
    return {"prompts": prompts, "labels": short_labels, "tiles": tiles}


def build_galaxy():
    atlas = json.loads((PUB / "atlas.json").read_text())
    neighbors = json.loads((PUB / "neighbors.json").read_text())
    emb = np.load(CLIP_DIR / "gallery.npy").astype(np.float64)
    assert emb.shape == (2048, 512)
    # Normalize safety check
    emb = emb / np.linalg.norm(emb, axis=1, keepdims=True)
    centered = emb - emb.mean(axis=0, keepdims=True)
    u, s, vt = np.linalg.svd(centered, full_matrices=False)
    var = (s ** 2) / (s ** 2).sum()

    # Exact 3D PCA coordinates
    pca3 = centered @ vt[:3].T
    pca3_norm = pca3 / np.max(np.abs(pca3), axis=0, keepdims=True)

    # 2D t-SNE on top 50 PCs + normalized PC3 for 3D organic CLIP galaxy
    pca50 = centered @ vt[:50].T
    tsne = TSNE(
        n_components=2,
        perplexity=32,
        learning_rate="auto",
        init="pca",
        random_state=42,
        max_iter=1000,
    )
    t2 = tsne.fit_transform(pca50)
    t2 = (t2 - t2.mean(axis=0)) / np.max(np.abs(t2 - t2.mean(axis=0)))
    # Smooth Z depth from PC3 + PC4 blend, normalized to [-0.65, 0.65]
    z3 = pca3_norm[:, 2] * 0.62
    tsne3 = np.column_stack([t2[:, 0], t2[:, 1], z3])

    # 4 closest cross-subject 512-d visual twins for every one of the 2,048 generated images
    sim = emb @ emb.T  # (2048, 2048)
    subj_ids = np.arange(2048) // 32  # 0..63
    same_subj = subj_ids[:, None] == subj_ids[None, :]
    sim_cross = np.where(same_subj, -2.0, sim)
    twins = []
    for i in range(2048):
        top4 = np.argpartition(-sim_cross[i], 4)[:4]
        top4 = top4[np.argsort(-sim_cross[i, top4])]
        twins.append([[int(j), int(round(float(sim_cross[i, j]) * 1000))] for j in top4])

    # Shared-seed pairwise similarity (same seed, same camera, across different subjects) vs cross-seed
    seed_stats = []
    for s_idx, seed_val in enumerate(atlas["seeds"]):
        same_vals = []
        diff_vals = []
        for cam in range(4):
            idxs = np.array([(subj * 4 + cam) * 8 + s_idx for subj in range(64)])
            sub = sim[np.ix_(idxs, idxs)]
            tri = sub[np.triu_indices(64, k=1)]
            same_vals.append(tri.mean())
            other_s = (s_idx + 1) % 8
            idxs_o = np.array([(subj * 4 + cam) * 8 + other_s for subj in range(64)])
            sub_o = sim[np.ix_(idxs, idxs_o)]
            mask = ~np.eye(64, dtype=bool)
            diff_vals.append(sub_o[mask].mean())
        seed_stats.append({
            "seed": seed_val,
            "same_seed_cos": round(float(np.mean(same_vals)), 4),
            "cross_seed_cos": round(float(np.mean(diff_vals)), 4),
            "lift": round(float(np.mean(same_vals) - np.mean(diff_vals)), 4),
        })

    # Confusion cell drill-down: for every off-diagonal (reqFam, predFam) with count > 0, top subject pairs + sample indices
    scenes = [row["scene"] for row in atlas["prompts"][::4]]
    confusion_cells = {}
    for idx, pt in enumerate(atlas["points"]):
        req_subj = idx // 32
        req_fam = req_subj // 8
        pred_subj = pt[3]
        pred_fam = pred_subj // 8
        key = f"{req_fam}-{pred_fam}"
        cell = confusion_cells.setdefault(key, {"count": 0, "pairs": {}, "samples": []})
        cell["count"] += 1
        if req_fam != pred_fam or req_subj != pred_subj:
            pkey = f"{req_subj}>{pred_subj}"
            cell["pairs"][pkey] = cell["pairs"].get(pkey, 0) + 1
            if len(cell["samples"]) < 12:
                cell["samples"].append(idx)
    confusion_top = {}
    for key, cell in confusion_cells.items():
        if not cell["pairs"]:
            continue
        sorted_pairs = sorted(cell["pairs"].items(), key=lambda kv: -kv[1])[:5]
        # Gather up to 8 representative samples for the top pairs
        rep_samples = []
        for pkey, _ in sorted_pairs:
            rs, ps = map(int, pkey.split(">"))
            for idx in range(rs * 32, (rs + 1) * 32):
                if atlas["points"][idx][3] == ps:
                    rep_samples.append(idx)
                    if len(rep_samples) >= 8:
                        break
            if len(rep_samples) >= 8:
                break
        confusion_top[key] = {
            "count": cell["count"],
            "pairs": [
                {
                    "req": scenes[int(k.split(">")[0])],
                    "pred": scenes[int(k.split(">")[1])],
                    "count": c,
                }
                for k, c in sorted_pairs
            ],
            "samples": rep_samples[:8],
        }

    # Family nearest-training-neighbor statistics + closest & most novel specimens
    gal_cos = np.array(neighbors["gallery_cosines"], dtype=np.float64)
    assert len(gal_cos) == 2048
    fam_nbrs = []
    for f_idx, fam in enumerate(atlas["families"]):
        sub = gal_cos[f_idx * 256 : (f_idx + 1) * 256]
        local_max = int(np.argmax(sub))
        local_min = int(np.argmin(sub))
        fam_nbrs.append({
            "family": fam,
            "p10": round(float(np.percentile(sub, 10)), 4),
            "p25": round(float(np.percentile(sub, 25)), 4),
            "p50": round(float(np.percentile(sub, 50)), 4),
            "p75": round(float(np.percentile(sub, 75)), 4),
            "p90": round(float(np.percentile(sub, 90)), 4),
            "max": round(float(sub[local_max]), 4),
            "max_idx": f_idx * 256 + local_max,
            "min": round(float(sub[local_min]), 4),
            "min_idx": f_idx * 256 + local_min,
        })

    order_desc = np.argsort(-gal_cos)
    order_asc = np.argsort(gal_cos)
    top_closest = [[int(i), round(float(gal_cos[i]), 4)] for i in order_desc[:10]]
    top_novel = [[int(i), round(float(gal_cos[i]), 4)] for i in order_asc[:10]]

    # Per-subject top1 accuracy for spotlight/diagnostics
    subj_acc = []
    for s_idx in range(64):
        sub_pts = atlas["points"][s_idx * 32 : (s_idx + 1) * 32]
        hits = sum(1 for p in sub_pts if p[2] == 1)
        subj_acc.append(hits)

    return {
        "pca_var3": [round(float(v), 5) for v in var[:3]],
        "pca3": np.round(pca3_norm, 4).tolist(),
        "tsne3": np.round(tsne3, 4).tolist(),
        "twins": twins,
        "seed_stats": seed_stats,
        "confusion_top": confusion_top,
        "family_neighbors": fam_nbrs,
        "top_closest": top_closest,
        "top_novel": top_novel,
        "subject_hits": subj_acc,
    }


def build_dataset():
    photos = list(read_jsonl(DATASET_DIR / "manifest.jsonl"))
    captions = list(read_jsonl(HERE / "private/captions/captions.jsonl"))
    assert len(photos) == len(captions) == 25002
    screenshot_map = {p["id"]: bool(p["screenshot"]) for p in photos}
    s_arr = np.array([bool(p["screenshot"]) for p in photos])
    keep = np.array([min(p["source_dimensions"]) / max(p["source_dimensions"]) for p in photos])
    upscaled = int(sum(1 for p in photos if min(p["source_dimensions"]) < 256))
    distinct_hashes = len({p["pixel_sha256"] for p in photos})
    wc = np.array([len(c["caption"].split()) for c in captions])
    c_scr = np.array([screenshot_map[c["id"]] for c in captions])

    # Crop bins: 0..100 in steps of 5
    crop_edges = np.arange(0, 105, 5)
    h_other, _ = np.histogram(keep[~s_arr] * 100.0, bins=crop_edges)
    h_scr, _ = np.histogram(keep[s_arr] * 100.0, bins=crop_edges)

    # Caption word count bins: 40..120 in steps of 5 (clamp outliers into end bins for clean plotting)
    cap_edges = np.arange(45, 115, 5)
    wc_other = np.clip(wc[~c_scr], 45, 109.9)
    wc_scr = np.clip(wc[c_scr], 45, 109.9)
    ch_other, _ = np.histogram(wc_other, bins=cap_edges)
    ch_scr, _ = np.histogram(wc_scr, bins=cap_edges)

    # Aspect-ratio archetypes (anonymous counts)
    ar_buckets = [
        ("Phone screenshot (~9:19.5)", 0.46, int(((keep >= 0.42) & (keep < 0.50)).sum())),
        ("Widescreen 16:9", 0.5625, int(((keep >= 0.50) & (keep < 0.62)).sum())),
        ("Full-frame 3:2", 0.6667, int(((keep >= 0.62) & (keep < 0.71)).sum())),
        ("iPhone / 4:3", 0.75, int(((keep >= 0.71) & (keep < 0.85)).sum())),
        ("Near-square / 1:1", 1.0, int((keep >= 0.85).sum())),
        ("More stretched than a phone screen", 0.42, int((keep < 0.42).sum())),
    ]

    return {
        "total": len(photos),
        "other_count": int((~s_arr).sum()),
        "screenshot_count": int(s_arr.sum()),
        "distinct_rgb": distinct_hashes,
        "extra_duplicates": len(photos) - distinct_hashes,
        "upscaled": upscaled,
        "crop_p10": round(float(np.percentile(keep * 100, 10)), 1),
        "crop_p50": round(float(np.percentile(keep * 100, 50)), 1),
        "crop_p90": round(float(np.percentile(keep * 100, 90)), 1),
        "crop_edges": crop_edges.tolist(),
        "crop_other_pct": np.round(100.0 * h_other / (~s_arr).sum(), 2).tolist(),
        "crop_scr_pct": np.round(100.0 * h_scr / s_arr.sum(), 2).tolist(),
        "cap_p10": int(np.percentile(wc, 10)),
        "cap_p50": int(np.percentile(wc, 50)),
        "cap_p90": int(np.percentile(wc, 90)),
        "cap_edges": cap_edges.tolist(),
        "cap_other_pct": np.round(100.0 * ch_other / (~c_scr).sum(), 2).tolist(),
        "cap_scr_pct": np.round(100.0 * ch_scr / c_scr.sum(), 2).tolist(),
        "aspect_buckets": [{"label": lbl, "keep": k, "count": cnt, "pct": round(100.0 * cnt / len(photos), 1)} for lbl, k, cnt in ar_buckets],
    }


def build_training():
    first = max(READS.glob("*events-20261210T060347.jsonl"), key=lambda p: p.stat().st_size)
    second = READS / "final-events-20261210T210056.jsonl"
    resume = next(r["step"] for r in read_jsonl(second) if r["event"] == "resumed")
    steps = {}
    abandoned = {}
    replay_rows = []
    for f in (first, second):
        for r in read_jsonl(f):
            if r["event"] != "update":
                continue
            i = r["step"]
            if f == first and i > resume:
                abandoned[i] = (r["timestep"], r["loss"])
                continue
            steps[i] = (r["loss"], r["timestep"], r["seconds"])
            if i in abandoned:
                t1, l1 = abandoned[i]
                assert t1 == r["timestep"]
                replay_rows.append([int(i), float(t1), round(float(l1), 7), round(float(r["loss"]), 7), int(l1 == r["loss"])])
    assert len(steps) == 125010 and len(replay_rows) == 289

    arr = np.asarray([steps[i] for i in range(1, 125011)], dtype=np.float64)
    losses = arr[:, 0]
    ts = arr[:, 1]

    # 20 x 125 heatmap matching measurements.json windows
    n_win = 125
    xx = np.linspace(0, len(arr), n_win + 1, dtype=int)
    tbin = np.minimum((ts / 50.0).astype(int), 19)
    heat = []
    for k in range(20):
        row = []
        for j in range(n_win):
            lo, hi = xx[j], xx[j + 1]
            v = losses[lo:hi][tbin[lo:hi] == k]
            row.append(None if len(v) == 0 else round(float(v.mean()), 3))
        heat.append(row)

    # 20 timestep band summaries
    t_bands = []
    for k in range(20):
        mask = tbin == k
        v = losses[mask]
        t_bands.append({
            "lo": k * 50,
            "hi": (k + 1) * 50,
            "count": int(mask.sum()),
            "share": round(float(100.0 * mask.mean()), 2),
            "mean": round(float(v.mean()), 4) if len(v) else None,
            "median": round(float(np.median(v)), 4) if len(v) else None,
            "zeros": int((v == 0).sum()),
        })

    # All 267 distinct BF16 timesteps: [t, count, mean_loss, ulp]
    uniq_t, cnts = np.unique(ts, return_counts=True)
    assert len(uniq_t) == 267
    bf16_points = []
    for ut, cnt in zip(uniq_t, cnts):
        v = losses[ts == ut]
        if ut < 64:
            ulp = 0.25
        elif ut < 128:
            ulp = 0.5
        elif ut < 256:
            ulp = 1.0
        elif ut < 512:
            ulp = 2.0
        else:
            ulp = 4.0
        bf16_points.append([float(ut), int(cnt), round(float(v.mean()), 4), ulp])

    # Analytical shifted scheduler grid matching blog_figures.py / DiffSynth FlowMatchScheduler
    import torch
    sig0 = 6.0 * 0.001 / (1.0 + 5.0 * 0.001)
    u = torch.linspace(1.0, sig0, 1000, dtype=torch.float32)
    sig = 6.0 * u / (1.0 + 5.0 * u)
    t_bf16 = (sig * 1000.0).to(torch.bfloat16).float().numpy()
    exact_1000_indices = int((t_bf16 == 1000.0).sum())
    exact_distinct_bf16 = int(len(np.unique(t_bf16)))
    assert exact_distinct_bf16 == 267 and exact_1000_indices == 12
    grid_mult = {float(k): int(c) for k, c in zip(*np.unique(t_bf16, return_counts=True))}
    for pt in bf16_points:
        pt.append(grid_mult.get(pt[0], 0))

    return {
        "heat": heat,
        "t_bands": t_bands,
        "bf16_points": bf16_points,
        "bf16_distinct": exact_distinct_bf16,
        "bf16_at_1000": exact_1000_indices,
        "replay": replay_rows,
    }


def build_spectra_extra():
    file = READS / "run-spec/adapter.safetensors"
    blocks = []
    total_frob_sq = 0.0
    raw_frob_sq = []
    with safe_open(file, framework="pt", device="cpu") as archive:
        for stack, size, _ in LAYERS:
            for index in range(size):
                projs = []
                for weight in WEIGHTS:
                    stem = f"{stack}.{index}.{weight}.lora_"
                    a = archive.get_tensor(stem + "A.default.weight").double().numpy()
                    b = archive.get_tensor(stem + "B.default.weight").double().numpy()
                    ra = np.linalg.qr(a.T, mode="r")
                    rb = np.linalg.qr(b, mode="r")
                    sv = np.linalg.svd(rb @ ra.T, compute_uv=False)
                    frob_sq = float(np.sum(sv ** 2))
                    total_frob_sq += frob_sq
                    raw_frob_sq.append(frob_sq)
                    projs.append({
                        "frob": round(float(np.sqrt(frob_sq)), 4),
                        "s1": round(float(sv[0]), 4),
                        "s2": round(float(sv[1]), 4),
                        "top1_pct": round(float(100.0 * (sv[0] ** 2) / frob_sq), 2),
                        "sv": [round(float(x), 4) for x in sv[:12]],
                    })
                blocks.append(projs)
    return {
        "total_frob": round(float(np.sqrt(total_frob_sq)), 3),
        "blocks": blocks,
    }


def build_neighbors_cdf():
    ref = np.load(CLIP_DIR / "distinct-neighbor-scores.npy").astype(np.float64)
    neighbors = json.loads((PUB / "neighbors.json").read_text())
    gal = np.array(neighbors["gallery_cosines"], dtype=np.float64)
    xs = np.linspace(0.52, 1.00, 121)
    ref_sorted = np.sort(ref)
    gal_sorted = np.sort(gal)
    ref_cdf = np.searchsorted(ref_sorted, xs, side="right") / len(ref_sorted)
    gal_cdf = np.searchsorted(gal_sorted, xs, side="right") / len(gal_sorted)
    # Also binned PDF densities (48 bins over [0.52, 1.00])
    edges = np.linspace(0.52, 1.00, 49)
    ref_pdf, _ = np.histogram(ref, bins=edges)
    gal_pdf, _ = np.histogram(gal, bins=edges)
    return {
        "xs": np.round(xs, 4).tolist(),
        "real_cdf": np.round(ref_cdf * 100.0, 2).tolist(),
        "gen_cdf": np.round(gal_cdf * 100.0, 2).tolist(),
        "pdf_edges": np.round(edges, 4).tolist(),
        "real_pdf": np.round(100.0 * ref_pdf / len(ref), 2).tolist(),
        "gen_pdf": np.round(100.0 * gal_pdf / len(gal), 2).tolist(),
    }


def main():
    print("Building first16...", flush=True)
    first16 = build_first16()
    print("Building galaxy (3D PCA + t-SNE + 512-d cross-subject twins)...", flush=True)
    galaxy = build_galaxy()
    print("Building anonymous dataset histograms...", flush=True)
    dataset = build_dataset()
    print("Building anonymous training heatmap, BF16 collapse & 289 replay...", flush=True)
    training = build_training()
    print("Building LoRA adapter Frobenius norms & singular values...", flush=True)
    spectra_extra = build_spectra_extra()
    print("Building real-vs-generated neighbor CDF...", flush=True)
    neighbors_cdf = build_neighbors_cdf()

    payload = {
        "first16": first16,
        "galaxy": galaxy,
        "dataset": dataset,
        "training": training,
        "spectra_extra": spectra_extra,
        "neighbors_cdf": neighbors_cdf,
    }
    text = json.dumps(payload, separators=(",", ":"))
    # Privacy firewall sanity assertions
    assert "photo_id" not in text
    assert "ZASSET" not in text
    out_path = PUB / "visual-data.json"
    out_path.write_text(text)
    print(f"Wrote {out_path} ({len(text) / 1024:.1f} KB)", flush=True)
    print("BF16 distinct:", training["bf16_distinct"], "at 1000:", training["bf16_at_1000"])
    print("Seed stats:", galaxy["seed_stats"][:3])
    print("Top closest:", galaxy["top_closest"][:3])
    print("Top novel:", galaxy["top_novel"][:3])


if __name__ == "__main__":
    main()
