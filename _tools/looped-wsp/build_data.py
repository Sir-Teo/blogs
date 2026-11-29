#!/usr/bin/env python3
"""Compile verified outputs of Experiments 1-5 + live GoL weights + maze wavefront frames
into assets/data/looped-wsp/data.json for the interactive blog post.
"""
import json
import math
import os
import sys
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, "..", ".."))
WSP_ROOT = "/tmp/LoopedWSP/weights"
sys.path.insert(0, WSP_ROOT)
sys.path.insert(0, os.path.join(WSP_ROOT, "more_networks/runner"))
sys.path.insert(0, ROOT)

import run as core_run
import looped as more_run
import exp5_our_transformers as e5


def rlist(arr, nd=6):
    return np.round(arr, nd).tolist()


def record_maze_wavefront():
    """Run real maze_core_19k on official 30x30 maze and extract exact BFS + traceback frames."""
    d1k = os.path.join(WSP_ROOT, "more_networks/maze_size_1k")
    ex30 = open(os.path.join(d1k, "example_input.txt"), encoding="utf-8", newline="").read()
    q_flat = ex30.replace("\n", "")
    net = core_run.load("maze")
    io = net["cfg"]["io"]
    toks = core_run.prompt("maze", io, ex30)
    T = np.asarray(toks, dtype=np.int64)
    if net["cfg"].get("position_field"):
        T = np.column_stack([T, np.arange(len(T))])
    h = net["emb"][0][T[:, 0]].copy()
    for f in range(1, T.shape[1]):
        h += net["emb"][f][T[:, f]]
    h0 = h.copy()
    frames = []
    snap_loops = [0, 14, 28, 42, 56, 70, 84, 98, 112, 126, 140, 154, 168, 182, 196, 210, 224]
    snap_set = set(snap_loops)

    def encode_frame(t, h_cur):
        lg = h_cur @ net["W_out"] + net["b_out"]
        gen = [int(i) for i in lg.argmax(-1)]
        pred = core_run.answer("maze", io, gen).replace("\n", "")
        delta = np.linalg.norm(h_cur - h0, axis=-1)
        chars = []
        vis_cnt = 0
        o_cnt = 0
        for idx, ch in enumerate(q_flat):
            if ch in ("#", "S", "G"):
                chars.append(ch)
            elif pred[idx] == "o":
                chars.append("o")
                o_cnt += 1
                vis_cnt += 1
            elif delta[idx] > 0.5:
                chars.append(".")
                vis_cnt += 1
            else:
                chars.append(" ")
        return {"loop": t, "visited": vis_cnt, "o_count": o_cnt, "grid": "".join(chars)}

    frames.append(encode_frame(0, h))
    for t in range(1, 225):
        for L in net["layers"]:
            h = core_run.layer(L, h, None)
        if t in snap_set:
            frames.append(encode_frame(t, h))
    return {"side": 30, "input": q_flat, "frames": frames}


def record_snake_comparison():
    """Capture the 30x30 snake_405 grid for maze_size_1k at R=1415 (o=67) vs R=1850 (o=403)."""
    import exp3_stress_generalization as e3
    snake = e3.make_snake_maze(30)
    d1k = os.path.join(WSP_ROOT, "more_networks/maze_size_1k")
    net1k = more_run.load(d1k)
    tok1k = more_run.load_tokenizer(d1k)
    T = more_run.tokens(net1k, tok1k, snake)
    r1415 = more_run.emit(net1k, more_run.forward_numpy(net1k, T, 1415, np.float64)).replace("\n", "")
    r1850 = more_run.emit(net1k, more_run.forward_numpy(net1k, T, 1850, np.float64)).replace("\n", "")
    return {
        "side": 30,
        "input": snake.replace("\n", ""),
        "r1415": r1415,
        "r1415_o": r1415.count("o"),
        "r1850": r1850,
        "r1850_o": r1850.count("o"),
    }


def export_gol_live():
    """Export compact live-runnable Conway's Game of Life 16x16 transformer weights + presets."""
    net = e5.build_gol_transformer(16, 16, beta=160.0)
    L = net["layers"][0]
    pats = e5.gol_patterns()
    # Convert 16x16 patterns + add a 16x16 pulsar-like symmetric oscillator / acorn
    presets = {}
    for k in ("glider_16x16", "oscillators_16x16", "r_pentomino_16x16"):
        g0, gens = pats[k]
        presets[k] = {
            "label": {"glider_16x16": "Glider", "oscillators_16x16": "Oscillators", "r_pentomino_16x16": "R-pentomino"}[k],
            "grid": g0.flatten().tolist(),
            "tested_gens": gens,
        }
    # Add Acorn methuselah on 16x16
    ac = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(7, 5), (8, 7), (9, 4), (9, 5), (9, 8), (9, 9), (9, 10)]:
        ac[r, c] = 1
    presets["acorn_16x16"] = {"label": "Acorn", "grid": ac.flatten().tolist(), "tested_gens": 40}

    return {
        "H": 16, "W": 16, "d_model": 10, "dk": 8, "dv": 1, "d_ff": 6,
        "stats": e5.count_params_more(net),
        "weights": {
            "E_char": rlist(net["emb"][0], 6),
            "E_row": rlist(net["emb"][1], 6),
            "E_col": rlist(net["emb"][2], 6),
            "Wq": rlist(L["Wq"], 6),
            "Wk": rlist(L["Wk"], 6),
            "Wv": rlist(L["Wv"], 6),
            "Wo": rlist(L["Wo"], 6),
            "W1": rlist(L["W1"], 6),
            "b1": rlist(L["b1"], 6),
            "W2": rlist(L["W2"], 6),
            "b2": rlist(L["b2"], 6),
            "W_out": rlist(net["W_out"], 6),
            "b_out": rlist(net["b_out"], 6),
        },
        "presets": presets,
    }


def main():
    e1 = json.load(open(os.path.join(ROOT, "exp1_results.json")))
    e2 = json.load(open(os.path.join(ROOT, "exp2_results.json")))
    e3 = json.load(open(os.path.join(ROOT, "exp3_results.json")))
    e4 = json.load(open(os.path.join(ROOT, "exp4_results.json")))
    e5_res = json.load(open(os.path.join(ROOT, "exp5_results.json")))

    print("Recording exact maze_core_19k wavefront frames (17 loops)...", flush=True)
    wavefront = record_maze_wavefront()
    print(f"  wavefront t=224 o_count={wavefront['frames'][-1]['o_count']}", flush=True)

    print("Recording snake_405 R=1415 vs R=1850 grids...", flush=True)
    snake_cmp = record_snake_comparison()
    print(f"  snake_405: R=1415 o={snake_cmp['r1415_o']}, R=1850 o={snake_cmp['r1850_o']}", flush=True)

    print("Exporting live Conway GoL weights...", flush=True)
    gol_live = export_gol_live()

    # Slim down exp4 scratch histories to every 10th step to keep JSON compact
    e4_slim = dict(e4)
    if "parity_adam_scratch" in e4_slim:
        slim_sc = []
        for s in e4_slim["parity_adam_scratch"]:
            s2 = {k: v for k, v in s.items() if k != "history"}
            if "history" in s:
                s2["history"] = [pt for idx, pt in enumerate(s["history"]) if idx == 0 or (idx + 1) % 5 == 0 or idx == len(s["history"]) - 1]
            slim_sc.append(s2)
        e4_slim["parity_adam_scratch"] = slim_sc

    bundle = {
        "meta": {
            "source_repo": "mbzuai-oryx/LoopedWSP",
            "networks_audited": len(e1["census"]),
            "precision_tested": len(e1["precision"]),
        },
        "exp1": e1,
        "exp2": e2,
        "exp3": e3,
        "exp4": e4_slim,
        "exp5": e5_res,
        "maze_wavefront": wavefront,
        "snake_comparison": snake_cmp,
        "gol_live": gol_live,
    }

    out_dir = os.path.join(REPO, "assets", "data", "looped-wsp")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "data.json")
    with open(out_path, "w") as f:
        json.dump(bundle, f, separators=(",", ":"))
    kb = os.path.getsize(out_path) / 1024.0
    print(f"Wrote {out_path} ({kb:.1f} KB)", flush=True)


if __name__ == "__main__":
    main()
