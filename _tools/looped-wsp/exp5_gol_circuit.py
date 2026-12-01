#!/usr/bin/env python3
"""Redesigned Experiment 5: Hand-Written 338-Core-Weight Conway's Game of Life Looped Transformer.
Verifies exact execution across 5 classic patterns (Glider, Oscillators, R-pentomino, Acorn, Pulsar 17x17)
across FP64, FP32, FP16, BF16, computes exact mantissa curve & exports compact JS-runnable weights.
"""
import json
import os
import numpy as np

from circuits import (
    more_run,
    build_gol_transformer,
    gol_tokenize,
    gol_step_truth,
    gol_patterns,
    forward_more_quant,
    count_params_more,
)


def rlist(arr, nd=6):
    return np.round(arr, nd).tolist()


def main():
    net16 = build_gol_transformer(16, 16, beta=160.0)
    stats16 = count_params_more(net16)
    print("GoL 16x16 stats:", stats16, flush=True)

    pats = gol_patterns()
    pat_results = {}
    for pname, (g0, gens) in pats.items():
        H, W = g0.shape
        net_g = build_gol_transformer(H, W, beta=160.0)
        T = gol_tokenize(g0)
        gt = g0.copy()
        for _ in range(gens):
            gt = gol_step_truth(gt)
        pred64 = more_run.forward_numpy(net_g, T, gens, np.float64).argmax(-1).reshape(H, W)
        pred32 = more_run.forward_numpy(net_g, T, gens, np.float32).argmax(-1).reshape(H, W)
        pred16 = forward_more_quant(net_g, T, gens, quant_bits=11).argmax(-1).reshape(H, W)
        pred_bf = forward_more_quant(net_g, T, gens, quant_bits=8).argmax(-1).reshape(H, W)
        pat_results[pname] = {
            "shape": [H, W],
            "generations": gens,
            "alive_start": int(g0.sum()),
            "alive_end": int(gt.sum()),
            "f64_exact": bool(np.array_equal(pred64, gt)),
            "f32_exact": bool(np.array_equal(pred32, gt)),
            "fp16_exact": bool(np.array_equal(pred16, gt)),
            "bf16_exact": bool(np.array_equal(pred_bf, gt)),
        }
        print(f"  {pname:20s} ({gens:2d}g): f64={pat_results[pname]['f64_exact']} f32={pat_results[pname]['f32_exact']} fp16={pat_results[pname]['fp16_exact']} bf16={pat_results[pname]['bf16_exact']}", flush=True)

    # Fine mantissa curve on R-pentomino (50 gens)
    g_rp, gens_rp = pats["r_pentomino_16x16"]
    gt_rp = g_rp.copy()
    for _ in range(gens_rp):
        gt_rp = gol_step_truth(gt_rp)
    T_rp = gol_tokenize(g_rp)
    mantissa = []
    for b in [53, 24, 16, 12, 11, 10, 9, 8, 7, 6]:
        pred = forward_more_quant(net16, T_rp, gens_rp, quant_bits=b).argmax(-1).reshape(16, 16)
        mantissa.append({
            "bits": b,
            "exact": bool(np.array_equal(pred, gt_rp)),
            "cell_acc": round(float(np.mean(pred == gt_rp)), 4),
        })
    print("  R-pentomino 50g mantissa:", " ".join(f"{x['bits']}b:{'OK' if x['exact'] else int(x['cell_acc']*100)}" for x in mantissa), flush=True)

    L = net16["layers"][0]
    presets = {}
    labels = {
        "r_pentomino_16x16": "R-pentomino",
        "glider_16x16": "Glider",
        "oscillators_16x16": "Oscillators",
        "acorn_16x16": "Acorn",
    }
    for k, lbl in labels.items():
        g0, gens = pats[k]
        presets[k] = {"label": lbl, "grid": g0.flatten().tolist(), "tested_gens": gens}

    out = {
        "stats_16x16": stats16,
        "patterns": pat_results,
        "mantissa_rpentomino_50g": mantissa,
        "live": {
            "H": 16, "W": 16, "d_model": 10, "dk": 8, "dv": 1, "d_ff": 6,
            "stats": stats16,
            "weights": {
                "E_char": rlist(net16["emb"][0], 6),
                "E_row": rlist(net16["emb"][1], 6),
                "E_col": rlist(net16["emb"][2], 6),
                "Wq": rlist(L["Wq"], 6),
                "Wk": rlist(L["Wk"], 6),
                "Wv": rlist(L["Wv"], 6),
                "Wo": rlist(L["Wo"], 6),
                "W1": rlist(L["W1"], 6),
                "b1": rlist(L["b1"], 6),
                "W2": rlist(L["W2"], 6),
                "b2": rlist(L["b2"], 6),
                "W_out": rlist(net16["W_out"], 6),
                "b_out": rlist(net16["b_out"], 6),
            },
            "presets": presets,
        },
    }
    out_path = os.path.join(os.path.dirname(__file__), "exp5_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"Saved {out_path}", flush=True)


if __name__ == "__main__":
    main()
