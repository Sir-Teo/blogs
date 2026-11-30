#!/usr/bin/env python3
"""Experiment 5: Hand-Writing Our Own Looped Transformers from Scratch.

5A. Conway's Game of Life (`gol_transformer`):
    A Turing-complete 2D cellular automaton compiled into a 1-layer, 1-head,
    d_model=10, d_ff=6 looped transformer (338 core dense params, 42 nonzero core weights;
    0 LayerNorm; 1 loop = 1 exact generation on any H x W toroidal grid).
    Tested on Glider (40 gens + wraparound), Blinker, Toad, Beacon, Pulsar (17x17),
    and chaotic R-pentomino (50 gens), across float64, float32, float16 (11b), bf16 (8b),
    and Gaussian noise sweeps.

5B. Rescuing & Compressing Claude's 928-Weight Maze-Hard Transformer (`maze_891_fp32`):
    Compresses maze_size_1k from 928 -> 891 dense parameters (-37 params, -4.0%) via a
    collision-free 5-bucket bitwise hash `(ord(ch) ^ (ord(ch) >> 4)) % 5` and dropping
    the unused empty-string readout slot, AND fixes the float32 ULP catastrophic cancellation
    by reducing the boot-up gate gain (reducing max|w| by >20x) so it achieves 100% exact
    shortest-path D<L<R<U tie-breaking in BOTH float64 and float32!
"""
import copy
import json
import math
import os
import random
import sys
import time
import numpy as np

WSP_ROOT = "/tmp/LoopedWSP/weights"
sys.path.insert(0, WSP_ROOT)
sys.path.insert(0, os.path.join(WSP_ROOT, "more_networks", "runner"))
import run as core_run
import looped as more_run

from exp2_perturbation_basin import truncate_mantissa, forward_more_quant, perturb_net, make_test_mazes


# =============================================================================
# 5A. CONWAY'S GAME OF LIFE — 1-LAYER, 1-HEAD, 6-NEURON LOOPED TRANSFORMER
# =============================================================================
def build_gol_transformer(H=16, W=16, beta=160.0):
    """Build exact looped.py-format transformer for H x W toroidal Conway's Game of Life.

    Channels (d_model = 10):
      0..3: (cos(2pi r/H), sin(2pi r/H), cos(4pi r/H), sin(4pi r/H))
      4..7: (cos(2pi c/W), sin(2pi c/W), cos(4pi c/W), sin(4pi c/W))
      8:    alive state a in {0, 1}
      9:    scratch s = (1/9) * sum_{3x3 Moore patch} a_j
    """
    d = 10
    E_char = np.zeros((2, d), dtype=np.float64)
    E_char[1, 8] = 1.0  # '#' -> alive=1, '.' -> alive=0

    E_row = np.zeros((H, d), dtype=np.float64)
    for r in range(H):
        th = 2.0 * math.pi * r / H
        E_row[r, 0] = math.cos(th)
        E_row[r, 1] = math.sin(th)
        E_row[r, 2] = math.cos(2.0 * th)
        E_row[r, 3] = math.sin(2.0 * th)

    E_col = np.zeros((W, d), dtype=np.float64)
    for c in range(W):
        th = 2.0 * math.pi * c / W
        E_col[c, 4] = math.cos(th)
        E_col[c, 5] = math.sin(th)
        E_col[c, 6] = math.cos(2.0 * th)
        E_col[c, 7] = math.sin(2.0 * th)

    # Attention: 1 bidirectional head (dk=8, dv=1)
    # Separable quartic-cosine score:
    #   (q_i . k_j) / sqrt(8) = beta_r*(2*m_r*cos(dr) - 0.5*cos(2dr)) + beta_c*(2*m_c*cos(dc) - 0.5*cos(2dc))
    # where m = (1 + cos(2pi/N))/2 so dr in {0, +-1} tie EXACTLY at the maximum!
    # Scale beta automatically for grid size N so gap = beta * ((cos(4pi/N)-m)^2 - ((1-cos(2pi/N))/2)^2) >= 12.0
    def beta_for(N):
        c1 = math.cos(2.0 * math.pi / N)
        c2 = math.cos(4.0 * math.pi / N)
        m = 0.5 * (1.0 + c1)
        gap = (c2 - m) ** 2 - (1.0 - m) ** 2
        return max(beta, 12.0 / gap)

    br = beta_for(H)
    bc = beta_for(W)
    mr = 0.5 * (1.0 + math.cos(2.0 * math.pi / H))
    mc = 0.5 * (1.0 + math.cos(2.0 * math.pi / W))
    s8 = math.sqrt(8.0)

    Wq = np.zeros((d, 8), dtype=np.float64)
    Wk = np.zeros((d, 8), dtype=np.float64)
    # Symmetric factorization of sqrt(8) * coeff between Wq and Wk to minimize max|w|!
    def set_sym(idx, coeff):
        mag = math.sqrt(abs(coeff) * s8)
        Wq[idx, idx] = math.copysign(mag, coeff)
        Wk[idx, idx] = mag

    set_sym(0, 2.0 * br * mr)
    set_sym(1, 2.0 * br * mr)
    set_sym(2, -0.5 * br)
    set_sym(3, -0.5 * br)
    set_sym(4, 2.0 * bc * mc)
    set_sym(5, 2.0 * bc * mc)
    set_sym(6, -0.5 * bc)
    set_sym(7, -0.5 * bc)

    Wv = np.zeros((d, 1), dtype=np.float64)
    Wv[8, 0] = 1.0
    Wo = np.zeros((1, d), dtype=np.float64)
    Wo[0, 9] = 1.0

    # MLP: d_ff = 6 ReLU neurons
    # Unified interval bump on u = 9*s - 0.5*a in [2.5, 3.5]:
    #   next_a = 2*relu(u-2.0) - 2*relu(u-2.5) - 2*relu(u-3.5) + 2*relu(u-4.0)
    # Residual clears old a via -relu(a) and scratch s via -relu(s).
    W1 = np.zeros((d, 6), dtype=np.float64)
    b1 = np.zeros(6, dtype=np.float64)
    W2 = np.zeros((6, d), dtype=np.float64)
    b2 = np.zeros(d, dtype=np.float64)

    # Digital-restoring dyadic trapezoid on u = 9*s - 0.5*a:
    #   dead states u <= 2.0 or u >= 4.0 sit >= 0.125 outside [2.125, 3.875] -> exact 0.0
    #   alive states u in {2.5, 3.0, 3.5} sit >= 0.125 inside flat plateau [2.375, 3.625] -> exact 1.0
    for j, (th, out_w) in enumerate([(2.125, 4.0), (2.375, -4.0), (3.625, -4.0), (3.875, 4.0)]):
        W1[9, j] = 9.0
        W1[8, j] = -0.5
        b1[j] = -th
        W2[j, 8] = out_w
    W1[8, 4] = 1.0
    W2[4, 8] = -1.0
    W1[9, 5] = 1.0
    W2[5, 9] = -1.0

    W_out = np.zeros((d, 2), dtype=np.float64)
    W_out[8, 0] = -1.0
    W_out[8, 1] = 1.0
    b_out = np.array([0.5, -0.5], dtype=np.float64)

    cfg = {
        "d_model": d,
        "fields": ["char", "row", "col"],
        "layers": [{"heads": [{"dk": 8, "dv": 1, "mask": "none"}], "d_ff": 6}],
        "loops": {"const": 1, "lin": 0, "div": 1, "log2": 0},
        "alphabet": [".", "#"],
    }
    net = {
        "cfg": cfg,
        "emb": [E_char, E_row, E_col],
        "layers": [{"heads": cfg["layers"][0]["heads"], "Wq": Wq, "Wk": Wk, "Wv": Wv, "Wo": Wo,
                    "W1": W1, "b1": b1, "W2": W2, "b2": b2}],
        "W_out": W_out,
        "b_out": b_out,
    }
    return net


def gol_tokenize(grid):
    H, W = grid.shape
    toks = []
    for r in range(H):
        for c in range(W):
            toks.append((int(grid[r, c]), r, c))
    return np.asarray(toks, dtype=np.int64)


def gol_step_truth(grid):
    nbr = (
        np.roll(grid, 1, 0) + np.roll(grid, -1, 0)
        + np.roll(grid, 1, 1) + np.roll(grid, -1, 1)
        + np.roll(np.roll(grid, 1, 0), 1, 1) + np.roll(np.roll(grid, 1, 0), -1, 1)
        + np.roll(np.roll(grid, -1, 0), 1, 1) + np.roll(np.roll(grid, -1, 0), -1, 1)
    )
    return ((nbr == 3) | ((grid == 1) & (nbr == 2))).astype(np.int64)


def gol_patterns():
    """Classic Conway's Game of Life test patterns."""
    pats = {}
    # 1. Glider on 16x16 (period 4, moves (+1,+1) every 4 steps -> wraps around torus!)
    g = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(1, 2), (2, 3), (3, 1), (3, 2), (3, 3)]:
        g[r, c] = 1
    pats["glider_16x16"] = (g, 40)

    # 2. Blinker + Toad + Beacon combined on 16x16
    g = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(2, 2), (2, 3), (2, 4)]:  # Blinker
        g[r, c] = 1
    for r, c in [(2, 10), (2, 11), (2, 12), (3, 9), (3, 10), (3, 11)]:  # Toad
        g[r, c] = 1
    for r, c in [(10, 2), (10, 3), (11, 2), (12, 5), (13, 4), (13, 5)]:  # Beacon
        g[r, c] = 1
    pats["oscillators_16x16"] = (g, 20)

    # 3. R-pentomino (chaotic methuselah: sensitive to single-cell errors!)
    g = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(7, 8), (7, 9), (8, 7), (8, 8), (9, 8)]:
        g[r, c] = 1
    pats["r_pentomino_16x16"] = (g, 50)

    # 4. Pulsar (period-3 complex 48-cell oscillator on 17x17 torus!)
    g = np.zeros((17, 17), dtype=np.int64)
    quarter = [(2, 4), (2, 5), (2, 6), (4, 2), (5, 2), (6, 2),
               (4, 7), (5, 7), (6, 7), (7, 4), (7, 5), (7, 6)]
    for r, c in quarter:
        for rr, cc in [(r, c), (r, 16 - c), (16 - r, c), (16 - r, 16 - c)]:
            g[rr, cc] = 1
    pats["pulsar_17x17"] = (g, 18)

    return pats


# =============================================================================
# 5B. COMPRESSING & RESCUING MAZE_SIZE_1K -> 891 WEIGHTS & 100% FLOAT32-SAFE
# =============================================================================
def tokenize_maze_891(text: str):
    """Generic 5-bucket bitwise char hash + 3-class position parity (0 collisions on # G \\n ' ' S)."""
    return [((ord(ch) ^ (ord(ch) >> 4)) % 5, 0 if i == 0 else (1 if i % 2 else 2)) for i, ch in enumerate(text)]


def build_maze_891_fp32(orig_net, s23=64.0, s4=2048.0, s58_c5=64.0, s58_c8=4096.0):
    """Compress LoopedWSP's 928-param maze_size_1k to 891 params (-37 params) and rescue float32.

    Two surgical fixes make native float32 exact:
    1. Reduce boot-up FFN gate gain from 32,768 (bias -30,998,529, float32 ULP=2.0) to tight
       power-of-two margins (max |b1| = 1,938,346, 16x smaller).
    2. Replace non-dyadic trapezoid offsets [-0.6, -0.4, +0.4, +0.6] (W2 = +/-5) with exact
       binary fractions [-0.75, -0.25, +0.25, +0.75] (W2 = +/-2), eliminating the +0.015625
       float32 bump overshoot that previously cascaded 1000x into +15.625 on channel 11.
    """
    n2 = copy.deepcopy(orig_net)
    # 1. Shrink emb.0 from (7, 12) -> (5, 12) using exact collision-free bitwise hash
    # Orig ord(ch)%7 buckets: '#':0, 'G':1, '\n':3, ' ':4, 'S':6
    # New (ord(ch)^(ord(ch)>>4))%5 buckets: '\n':0, 'S':1, 'G':2, '#':3, ' ':4
    E0_old = orig_net["emb"][0]
    E0_new = np.zeros((5, 12), dtype=np.float64)
    for ch in ("#", "G", "\n", " ", "S"):
        old_idx = ord(ch) % 7
        new_idx = (ord(ch) ^ (ord(ch) >> 4)) % 5
        E0_new[new_idx] = E0_old[old_idx]
    n2["emb"][0] = E0_new

    # 2. Drop unused alphabet[0] == "" -> shrink W_out (12,7)->(12,6) and b_out (7,)->(6,)
    n2["cfg"]["alphabet"] = orig_net["cfg"]["alphabet"][1:]
    n2["cfg"]["fields"] = ["char_xor_mod5", "position_class"]
    n2["W_out"] = orig_net["W_out"][:, 1:].copy()
    n2["b_out"] = orig_net["b_out"][1:].copy()

    # 3. Rescue float32: tighter boot-up gate margins + exact dyadic traceback trapezoid
    L2 = n2["layers"][0]
    L2["W1"][5, 2] = s23; L2["W1"][6, 2] = s23; L2["W1"][8, 2] = -s23
    L2["b1"][2] = -(945.0 * s23 + s23 + 1.0)
    L2["W1"][5, 3] = s23; L2["W1"][6, 3] = s23 - 1.0; L2["W1"][8, 3] = -s23
    L2["b1"][3] = -(945.0 * s23 + s23 + 1.0)
    L2["W1"][5, 4] = s4; L2["W1"][6, 4] = s4; L2["W1"][8, 4] = -s4
    L2["b1"][4] = -(945.0 * s4 + s4 + 938.0)
    for k, (off, w2v) in enumerate([(-0.75, 2.0), (-0.25, -2.0), (0.25, -2.0), (0.75, 2.0)]):
        j = 5 + k
        L2["W1"][5, j] = s58_c5
        L2["W1"][8, j] = s58_c8
        L2["b1"][j] = -(945.0 * s58_c5 + s58_c8 + off)
        L2["W2"][j, 8] = w2v
    return n2


def build_maze_904_fp32(orig_net, s23=64.0, s4=2048.0, s58_c5=64.0, s58_c8=4096.0):
    """Spec-compliant variant of maze_891_fp32: keeps alphabet[0] == '' (904 dense / 136 nnz)."""
    n2 = build_maze_891_fp32(orig_net, s23=s23, s4=s4, s58_c5=s58_c5, s58_c8=s58_c8)
    n2["cfg"]["alphabet"] = list(orig_net["cfg"]["alphabet"])
    n2["W_out"] = orig_net["W_out"].copy()
    n2["b_out"] = orig_net["b_out"].copy()
    return n2


def build_maze_half_fix(orig_net, s23=64.0, s4=2048.0, s58_c5=64.0, s58_c8=4096.0):
    """Intermediate diagnostic: Fix 1 ONLY (16x scale shrink) while keeping decimal [-0.6,-0.4,0.4,0.6] trapezoid."""
    n2 = copy.deepcopy(orig_net)
    L2 = n2["layers"][0]
    L2["W1"][5, 2] = s23; L2["W1"][6, 2] = s23; L2["W1"][8, 2] = -s23
    L2["b1"][2] = -(945.0 * s23 + s23 + 1.0)
    L2["W1"][5, 3] = s23; L2["W1"][6, 3] = s23 - 1.0; L2["W1"][8, 3] = -s23
    L2["b1"][3] = -(945.0 * s23 + s23 + 1.0)
    L2["W1"][5, 4] = s4; L2["W1"][6, 4] = s4; L2["W1"][8, 4] = -s4
    L2["b1"][4] = -(945.0 * s4 + s4 + 938.0)
    for k, (off, w2v) in enumerate([(-0.6, 5.0), (-0.4, -5.0), (0.4, -5.0), (0.6, 5.0)]):
        j = 5 + k
        L2["W1"][5, j] = s58_c5
        L2["W1"][8, j] = s58_c8
        L2["b1"][j] = -(945.0 * s58_c5 + s58_c8 + off)
        L2["W2"][j, 8] = w2v
    return n2


def trace_rescue_loops(net, tok_fn, text, dtype, R_stop=1065, snap_start=1054):
    """Record exact channel-11, trapezoid bump height, and traced cell count across loops 1054..1065."""
    T = more_run.tokens(net, tok_fn, text)
    h = sum(net["emb"][f][T[:, f]] for f in range(T.shape[1])).astype(dtype)
    n = len(T)
    cmask = np.triu(np.full((n, n), -np.inf, dtype=dtype), 1)
    layers = [{k: (v.astype(dtype) if isinstance(v, np.ndarray) else v) for k, v in L.items()} for L in net["layers"]]
    Wout = net["W_out"].astype(dtype); bout = net["b_out"].astype(dtype)
    zero = dtype(0.0)
    snaps = []
    for t in range(1, R_stop + 1):
        for l_idx, L in enumerate(layers):
            if L["heads"]:
                Q = h @ L["Wq"]; K = h @ L["Wk"]; V = h @ L["Wv"]
                outs, q0, v0 = [], 0, 0
                for hd in L["heads"]:
                    dk, dv = hd["dk"], hd["dv"]
                    s = ((Q[:, q0:q0+dk] @ K[:, q0:q0+dk].T) * dtype(1.0 / math.sqrt(dk))) if dtype == np.float32 else ((Q[:, q0:q0+dk] / math.sqrt(dk)) @ K[:, q0:q0+dk].T)
                    if hd.get("mask") == "causal":
                        s = s + cmask
                    s -= s.max(axis=-1, keepdims=True)
                    np.exp(s, out=s)
                    s /= s.sum(axis=-1, keepdims=True)
                    outs.append(s @ V[:, v0:v0+dv])
                    q0 += dk; v0 += dv
                h = h + (np.hstack(outs) @ L["Wo"])
            z = h @ L["W1"] + L["b1"]
            u = np.maximum(z, zero)
            if t >= snap_start and l_idx == 0:
                trap_all = u[:, 5:9] @ L["W2"][5:9, 8]
                max_trap = float(np.max(trap_all))
            h = h + (u @ L["W2"] + L["b2"])
        if t >= snap_start:
            out_s = more_run.emit(net, h @ Wout + bout)
            snaps.append({
                "t": t,
                "o": int(out_s.count("o")),
                "trap": round(max_trap, 6),
                "c11": round(float(np.max(h[:, 11])), 4),
            })
    return snaps


def count_params_more(net):
    core_arrs = [net["W_out"], net["b_out"]]
    for L in net["layers"]:
        for k in ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2"):
            if k in L:
                core_arrs.append(L[k])
    all_arrs = list(net["emb"]) + core_arrs
    core_dense = sum(int(a.size) for a in core_arrs)
    core_nnz = sum(int(np.count_nonzero(a)) for a in core_arrs)
    total_dense = sum(int(a.size) for a in all_arrs)
    total_nnz = sum(int(np.count_nonzero(a)) for a in all_arrs)
    max_abs = max(float(np.max(np.abs(a))) for a in all_arrs)
    return {
        "core_dense": core_dense, "core_nnz": core_nnz,
        "total_dense": total_dense, "total_nnz": total_nnz,
        "max_abs": round(max_abs, 4),
    }


def main():
    out = {"gol": {}, "maze_891_fp32": {}}

    # === 5A. Conway's Game of Life ===
    print("=== 5A: HAND-WRITTEN CONWAY'S GAME OF LIFE TRANSFORMER ===", flush=True)
    net_gol16 = build_gol_transformer(16, 16, beta=160.0)
    stats_gol16 = count_params_more(net_gol16)
    out["gol"]["stats_16x16"] = stats_gol16
    print(f"  16x16 GoL stats: {stats_gol16}", flush=True)

    pats = gol_patterns()
    pat_results = {}
    for pname, (g0, gens) in pats.items():
        H, W = g0.shape
        net_g = build_gol_transformer(H, W, beta=160.0)
        T = gol_tokenize(g0)
        # Ground truth after `gens` generations
        gt = g0.copy()
        for _ in range(gens):
            gt = gol_step_truth(gt)
        # Transformer run in float64 and float32
        lg64 = more_run.forward_numpy(net_g, T, gens, np.float64)
        pred64 = lg64.argmax(axis=-1).reshape(H, W)
        lg32 = more_run.forward_numpy(net_g, T, gens, np.float32)
        pred32 = lg32.argmax(axis=-1).reshape(H, W)
        ok64 = bool(np.array_equal(pred64, gt))
        ok32 = bool(np.array_equal(pred32, gt))
        pat_results[pname] = {
            "shape": [H, W], "generations": gens,
            "alive_start": int(g0.sum()), "alive_end": int(gt.sum()),
            "f64_exact": ok64, "f32_exact": ok32,
        }
        print(f"  {pname:20s} ({gens:2d} gens): f64={ok64} f32={ok32} (alive {int(g0.sum())}->{int(gt.sum())})", flush=True)
    out["gol"]["patterns"] = pat_results

    # Mantissa bit-width cliff on R-pentomino (50 chaotic gens!) + Glider (40 gens)
    g_rp, gens_rp = pats["r_pentomino_16x16"]
    gt_rp = g_rp.copy()
    for _ in range(gens_rp):
        gt_rp = gol_step_truth(gt_rp)
    T_rp = gol_tokenize(g_rp)
    gol_bits = []
    for b in [53, 32, 24, 16, 12, 11, 10, 9, 8, 7]:
        lg = forward_more_quant(net_gol16, T_rp, gens_rp, quant_bits=b)
        pred = lg.argmax(axis=-1).reshape(16, 16)
        ok = bool(np.array_equal(pred, gt_rp))
        cacc = float(np.mean(pred == gt_rp))
        gol_bits.append({"bits": b, "exact": ok, "cell_acc": round(cacc, 4)})
    out["gol"]["mantissa_cliff_rpentomino_50g"] = gol_bits
    print("  GoL R-pentomino 50g mantissa cliff: " + " ".join(f"{x['bits']}b:{'OK' if x['exact'] else 'FAIL'}" for x in gol_bits), flush=True)

    # Noise sweep on R-pentomino (20 gens, 5 trials)
    gt_rp20 = g_rp.copy()
    for _ in range(20):
        gt_rp20 = gol_step_truth(gt_rp20)
    gol_noise = {}
    for mode in ("dense_add", "nz_rel"):
        curve = []
        for s in [0.0, 1e-6, 1e-5, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1]:
            n_tr = 1 if s == 0.0 else 5
            ex = 0
            for tr in range(n_tr):
                rng = np.random.default_rng(5000 + tr)
                pnet = net_gol16 if s == 0.0 else perturb_net(net_gol16, s, mode, rng)
                pred = more_run.forward_numpy(pnet, T_rp, 20, np.float64).argmax(-1).reshape(16, 16)
                if np.array_equal(pred, gt_rp20):
                    ex += 1
            curve.append({"sigma": s, "acc": round(ex / n_tr, 4)})
        gol_noise[mode] = curve
        print(f"  GoL noise [{mode:9s}]: " + " ".join(f"{c['sigma']:.0e}:{c['acc']*100:3.0f}%" for c in curve), flush=True)
    out["gol"]["noise_sweep"] = gol_noise

    # === 5B. Compressing & Rescuing maze_size_1k -> maze_891_fp32 ===
    print("\n=== 5B: MAZE_891_FP32 (BEATING 928 PARAMS + RESCUING FLOAT32) ===", flush=True)
    d1k = os.path.join(WSP_ROOT, "more_networks/maze_size_1k")
    net1k = more_run.load(d1k)
    ex30 = open(os.path.join(d1k, "example_input.txt"), encoding="utf-8", newline="").read()
    # Build 5 test mazes: official 30x30 + 4 random 30x30 mazes
    mazes30 = [ex30] + make_test_mazes(30, 4, seed=777)

    # Apply our 891-param + exact-dyadic float32 rescue configuration
    net891 = build_maze_891_fp32(net1k, s23=64.0, s4=2048.0, s58_c5=64.0, s58_c8=4096.0)
    stats_orig = count_params_more(net1k)
    stats_891 = count_params_more(net891)
    print(f"  Orig maze_size_1k : {stats_orig}", flush=True)
    print(f"  Ours maze_891_fp32: {stats_891}", flush=True)

    f64_pass = 0
    f32_pass = 0
    orig_f32_pass = 0
    tok1k = more_run.load_tokenizer(d1k)
    maze_details = []
    for idx, mz in enumerate(mazes30):
        q = mz.replace("\n", "")
        T891 = more_run.tokens(net891, tokenize_maze_891, mz)
        T1k = more_run.tokens(net1k, tok1k, mz)
        # Ours float32
        r891_32 = more_run.emit(net891, more_run.forward_numpy(net891, T891, 1415, np.float32)).replace("\n", "")
        _, _, ok891_32 = core_run.maze_check(q, r891_32, 30) if len(r891_32) == 900 else (False, False, False)
        # Ours float64
        r891_64 = more_run.emit(net891, more_run.forward_numpy(net891, T891, 1415, np.float64)).replace("\n", "")
        _, _, ok891_64 = core_run.maze_check(q, r891_64, 30) if len(r891_64) == 900 else (False, False, False)
        # Orig float32
        r1k_32 = more_run.emit(net1k, more_run.forward_numpy(net1k, T1k, 1415, np.float32)).replace("\n", "")
        _, _, ok1k_32 = core_run.maze_check(q, r1k_32, 30) if len(r1k_32) == 900 else (False, False, False)
        f64_pass += int(ok891_64)
        f32_pass += int(ok891_32)
        orig_f32_pass += int(ok1k_32)
        maze_details.append({
            "maze_idx": idx, "ours_f64": ok891_64, "ours_f32": ok891_32,
            "orig_f32": ok1k_32, "ours_f32_o": r891_32.count("o"), "orig_f32_o": r1k_32.count("o"),
        })
        print(f"  maze {idx}: ours_f64={ok891_64} ours_f32={ok891_32} (o={r891_32.count('o')}) | orig_f32={ok1k_32} (o={r1k_32.count('o')})", flush=True)

    # Also test mantissa cliff of maze_891_fp32 on official 30x30!
    T891_0 = more_run.tokens(net891, tokenize_maze_891, ex30)
    q0 = ex30.replace("\n", "")
    cliff_891 = []
    for b in [53, 28, 24, 22, 20, 18]:
        r = more_run.emit(net891, forward_more_quant(net891, T891_0, 1415, quant_bits=b)).replace("\n", "")
        _, _, ok = core_run.maze_check(q0, r, 30) if len(r) == 900 else (False, False, False)
        cliff_891.append({"bits": b, "exact": ok, "o_count": r.count("o")})
    print("  maze_891_fp32 mantissa cliff: " + " ".join(f"{x['bits']}b:{'OK' if x['exact'] else 'FAIL'}" for x in cliff_891), flush=True)

    # 4-stage loop-1054..1065 surgical rescue trace
    net904 = build_maze_904_fp32(net1k)
    net_half = build_maze_half_fix(net1k)
    rescue_trace = {
        "orig_f64": trace_rescue_loops(net1k, tok1k, ex30, np.float64),
        "orig_f32": trace_rescue_loops(net1k, tok1k, ex30, np.float32),
        "half_fix_f32": trace_rescue_loops(net_half, tok1k, ex30, np.float32),
        "maze_891_f32": trace_rescue_loops(net891, tokenize_maze_891, ex30, np.float32),
    }

    out["maze_891_fp32"] = {
        "orig_stats": stats_orig,
        "spec_904_stats": count_params_more(net904),
        "ours_stats": stats_891,
        "f64_exact": f"{f64_pass}/{len(mazes30)}",
        "f32_exact": f"{f32_pass}/{len(mazes30)}",
        "orig_f32_exact": f"{orig_f32_pass}/{len(mazes30)}",
        "details": maze_details,
        "mantissa_cliff": cliff_891,
        "rescue_trace": rescue_trace,
    }

    out_path = os.path.join(os.path.dirname(__file__), "exp5_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
