#!/usr/bin/env python3
"""Experiment 2: Noise sensitivity, mantissa bit-width cliff, and sparse vs dense perturbation basins."""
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


def truncate_mantissa(arr, keep_bits):
    """Exact IEEE-754 significand rounding to `keep_bits` bits (fp64=53, fp32=24, fp16=11, bf16=8) via bit-masking."""
    a = np.ascontiguousarray(arr, dtype=np.float64)
    if keep_bits >= 53:
        return a.copy()
    shift = 53 - keep_bits
    u = a.view(np.uint64)
    exp = u & np.uint64(0x7FF0000000000000)
    normal = (exp != 0) & (exp != np.uint64(0x7FF0000000000000))
    half = np.uint64(1 << (shift - 1))
    mask = ~np.uint64((1 << shift) - 1)
    rounded = np.where(normal, (u + half) & mask, u)
    return rounded.view(np.float64)


def densify_core(net):
    """Convert core Sparse network into plain dense numpy dict for clean perturbation/quantization."""
    d = net["cfg"]["d_model"]
    def to_dense(sp, d_in):
        W = np.zeros((d_in, sp.ncol), dtype=np.float64)
        if len(sp.vals):
            for idx_c, col in enumerate(sp.cols):
                st = sp.starts[idx_c]
                en = sp.starts[idx_c + 1] if idx_c + 1 < len(sp.cols) else len(sp.vals)
                for p in range(st, en):
                    W[sp.rows[p], col] += sp.vals[p]
        return W
    layers = []
    for L in net["layers"]:
        d_ff = L["b1"].shape[0]
        sv = sum(dv for _, dv in L["heads"])
        lay = {
            "heads": L["heads"],
            "W1": to_dense(L["W1"], d), "b1": L["b1"].copy(),
            "W2": to_dense(L["W2"], d_ff), "b2": L["b2"].copy(),
        }
        if L["heads"]:
            lay.update({
                "Wq": to_dense(L["Wq"], d), "Wk": to_dense(L["Wk"], d),
                "Wv": to_dense(L["Wv"], d), "Wo": to_dense(L["Wo"], sv),
            })
        layers.append(lay)
    return {
        "cfg": net["cfg"],
        "emb": [e.copy() for e in net["emb"]],
        "W_out": to_dense(net["W_out"], d),
        "b_out": net["b_out"].copy(),
        "layers": layers,
    }


def forward_core_dense(dnet, toks, R, quant_bits=None):
    """Exact forward pass for dense core net (bidirectional or readout-last/all), optional activation mantissa truncation."""
    q = (lambda x: x) if quant_bits is None else (lambda x: truncate_mantissa(x, quant_bits))
    T = np.asarray(toks, dtype=np.int64)
    if dnet["cfg"]["position_field"]:
        T = np.column_stack([T, np.arange(len(T))])
    h = q(dnet["emb"][0][T[:, 0]].copy())
    for f in range(1, T.shape[1]):
        h = q(h + q(dnet["emb"][f][T[:, f]]))
    mask_mode = dnet["cfg"]["mask"]
    n = len(T)
    causal_mask = (np.arange(n)[:, None] < np.arange(n)[None, :]) if mask_mode == "causal" else None
    for _ in range(R):
        for L in dnet["layers"]:
            if L["heads"]:
                Q = q(h @ q(L["Wq"]))
                K = q(h @ q(L["Wk"]))
                V = q(h @ q(L["Wv"]))
                outs, q0, v0 = [], 0, 0
                for dk, dv in L["heads"]:
                    s = q((Q[:, q0:q0 + dk] / math.sqrt(dk)) @ K[:, q0:q0 + dk].T)
                    if causal_mask is not None:
                        s[causal_mask] = -np.inf
                    s = s - s.max(axis=-1, keepdims=True)
                    e = q(np.exp(s))
                    a = q(e / q(e.sum(axis=-1, keepdims=True)))
                    outs.append(q(a @ V[:, v0:v0 + dv]))
                    q0 += dk
                    v0 += dv
                h = q(h + q(np.hstack(outs) @ q(L["Wo"])))
            h = q(h + q(np.maximum(q(h @ q(L["W1"]) + q(L["b1"])), 0.0) @ q(L["W2"]) + q(L["b2"])))
    rows = h if dnet["cfg"]["readout"] == "all" else h[-1:]
    return q(rows @ q(dnet["W_out"]) + q(dnet["b_out"]))


def perturb_net(dnet, sigma, mode, rng):
    """mode='dense_add' adds N(0,sigma^2) to ALL weights; 'nz_rel' multiplies nonzeros by (1 + N(0,sigma^2))."""
    n2 = copy.deepcopy(dnet)
    def apply_w(w):
        if mode == "dense_add":
            return w + rng.normal(0.0, sigma, size=w.shape)
        elif mode == "nz_rel":
            nz = w != 0
            out = w.copy()
            out[nz] = out[nz] * (1.0 + rng.normal(0.0, sigma, size=int(np.sum(nz))))
            return out
        raise ValueError(mode)
    n2["emb"] = [apply_w(e) for e in n2["emb"]]
    n2["W_out"] = apply_w(n2["W_out"])
    n2["b_out"] = apply_w(n2["b_out"])
    for L in n2["layers"]:
        for k in ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2"):
            if k in L:
                L[k] = apply_w(L[k])
    return n2


def make_test_mazes(n_side, count, seed=42):
    rng = random.Random(seed)
    mazes = []
    for _ in range(count):
        g, queue = [["#"] * n_side for _ in range(n_side)], [(1, 1)]
        g[1][1] = " "
        while queue:
            r, c = queue[-1]
            nxt = [(r + a, c + b) for a, b in ((2, 0), (-2, 0), (0, 2), (0, -2))
                   if 0 < r + a < n_side - 1 and 0 < c + b < n_side - 1 and g[r + a][c + b] == "#"]
            if not nxt:
                queue.pop()
                continue
            r2, c2 = rng.choice(nxt)
            g[(r + r2) // 2][(c + c2) // 2] = g[r2][c2] = " "
            queue.append((r2, c2))
        for _ in range(n_side):
            g[rng.randrange(1, n_side - 1)][rng.randrange(1, n_side - 1)] = " "
        opens = [(r, c) for r in range(n_side) for c in range(n_side) if g[r][c] == " "]
        (a, b), (c, d) = rng.sample(opens, 2)
        g[a][b], g[c][d] = "S", "G"
        mazes.append("\n".join("".join(row) for row in g))
    return mazes


def eval_core_maze_set(dnet, mazes, n_side, R, quant_bits=None):
    io = dnet["cfg"]["io"]
    exact = 0
    valid_cnt = 0
    for mz in mazes:
        toks = core_run.prompt("maze", io, mz)
        gen = [int(i) for i in forward_core_dense(dnet, toks, R, quant_bits=quant_bits).argmax(-1)]
        ans = core_run.answer("maze", io, gen)
        v, s, sm = core_run.maze_check(mz.replace("\n", ""), ans.replace("\n", ""), n_side)
        if v:
            valid_cnt += 1
        if sm:
            exact += 1
    return exact / len(mazes), valid_cnt / len(mazes)


def eval_core_scalar_set(name, dnet, cases, quant_bits=None):
    io = dnet["cfg"]["io"]
    ok = 0
    for arg in cases:
        toks = core_run.prompt(name, io, arg)
        R = core_run.loops(dnet["cfg"]["loops"], len(toks), len(toks))
        gen = [int(forward_core_dense(dnet, toks, R, quant_bits=quant_bits)[-1].argmax())]
        ans = core_run.answer(name, io, gen)
        if ans == core_run.truth(name, toks, io):
            ok += 1
    return ok / len(cases)


def forward_more_quant(net, T, R, quant_bits=None):
    q = (lambda x: x) if quant_bits is None else (lambda x: truncate_mantissa(x, quant_bits))
    E = [q(e) for e in net["emb"]]
    h = E[0][T[:, 0]].copy()
    for f in range(1, T.shape[1]):
        h = q(h + E[f][T[:, f]])
    n = len(T)
    causal_mask = np.arange(n)[:, None] < np.arange(n)[None, :]
    Ls = [{k: (q(v) if isinstance(v, np.ndarray) else v) for k, v in L.items()} for L in net["layers"]]
    W_out, b_out = q(net["W_out"]), q(net["b_out"])
    for _ in range(R):
        for L in Ls:
            if L["heads"]:
                Q = q(h @ L["Wq"])
                K = q(h @ L["Wk"])
                V = q(h @ L["Wv"])
                outs, q0, v0 = [], 0, 0
                for hd in L["heads"]:
                    dk, dv = hd["dk"], hd["dv"]
                    s = q((Q[:, q0:q0 + dk] / math.sqrt(dk)) @ K[:, q0:q0 + dk].T)
                    if hd["mask"] == "causal":
                        s[causal_mask] = -np.inf
                    s = s - s.max(axis=-1, keepdims=True)
                    e = q(np.exp(s))
                    a = q(e / q(e.sum(axis=-1, keepdims=True)))
                    outs.append(q(a @ V[:, v0:v0 + dv]))
                    q0 += dk
                    v0 += dv
                h = q(h + q(np.hstack(outs) @ L["Wo"]))
            h = q(h + q(np.maximum(q(h @ L["W1"] + L["b1"]), 0.0) @ L["W2"] + L["b2"]))
    return q(h @ W_out + b_out)


def main():
    out = {"noise_sweeps": {}, "mantissa_cliff": {}}
    sigmas = [0.0, 1e-10, 1e-8, 1e-6, 1e-5, 1e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1]

    # Test suites (fixed seeds for reproducibility)
    mazes15 = make_test_mazes(15, 10, seed=101)
    rng_py = random.Random(202)
    parity_cases = ["".join(rng_py.choice("01") for _ in range(64)) for _ in range(25)]

    def gen_chains(k=25):
        out_c = []
        for _ in range(k):
            ids = rng_py.sample(range(64), 64)
            x = rng_py.randint(0, 99)
            st = [f"x{ids[0]} = {x}"]
            for i in range(1, 16):
                d = rng_py.choice((1, -1)) * rng_py.randint(1, 9)
                d = d if 0 <= x + d <= 99 else -d
                x += d
                st.append(f"x{ids[i]} = x{ids[i-1]} {'+-'[d < 0]} {abs(d)}")
            rng_py.shuffle(st)
            out_c.append("; ".join(st) + f"; ? x{ids[15]}")
        return out_c

    def gen_graphs(k=25):
        out_g = []
        for _ in range(k):
            n = 20
            ids = rng_py.sample(range(64), n)
            edges = set()
            while len(edges) < 30:
                edges.add(tuple(rng_py.sample(ids, 2)))
            a, b = rng_py.sample(ids, 2)
            out_g.append(" ".join(f"{u}>{v}" for u, v in edges) + f" ? {a} {b}")
        return out_g

    chains_cases = gen_chains(25)
    graph_cases = gen_graphs(25)

    # 1. Core networks noise sweeps (5 seeds per sigma for chains/graph/parity, 3 seeds for maze15)
    print("=== NOISE SWEEPS (DENSE ADDITIVE & NONZERO RELATIVE) ===", flush=True)
    for name, cases in [("parity", parity_cases), ("chains", chains_cases), ("graph", graph_cases)]:
        dnet = densify_core(core_run.load(name))
        out["noise_sweeps"][name] = {}
        for mode in ["dense_add", "nz_rel"]:
            curve = []
            for s in sigmas:
                accs = []
                n_trials = 1 if s == 0.0 else 5
                for tr in range(n_trials):
                    rng = np.random.default_rng(1000 + tr)
                    pnet = dnet if s == 0.0 else perturb_net(dnet, s, mode, rng)
                    accs.append(eval_core_scalar_set(name, pnet, cases))
                mean_acc = float(np.mean(accs))
                curve.append({"sigma": s, "acc": round(mean_acc, 4)})
            out["noise_sweeps"][name][mode] = curve
            print(f"  {name:14s} [{mode:9s}]: " + " ".join(f"{c['sigma']:.0e}:{c['acc']*100:3.0f}%" for c in curve), flush=True)

    # Core maze (19,936 weights) on 15x15 mazes (R=150 covers max shortest path on 15x15 easily)
    dnet_maze = densify_core(core_run.load("maze"))
    out["noise_sweeps"]["maze_19k"] = {}
    for mode in ["dense_add", "nz_rel"]:
        curve = []
        for s in sigmas:
            accs = []
            n_trials = 1 if s == 0.0 else 3
            for tr in range(n_trials):
                rng = np.random.default_rng(2000 + tr)
                pnet = dnet_maze if s == 0.0 else perturb_net(dnet_maze, s, mode, rng)
                exact, _ = eval_core_maze_set(pnet, mazes15, 15, R=180)
                accs.append(exact)
            curve.append({"sigma": s, "acc": round(float(np.mean(accs)), 4)})
        out["noise_sweeps"]["maze_19k"][mode] = curve
        print(f"  {'maze_19k':14s} [{mode:9s}]: " + " ".join(f"{c['sigma']:.0e}:{c['acc']*100:3.0f}%" for c in curve), flush=True)

    # maze_size_1k (928 weights) on official 30x30 example (fast focused grid: 1 pass ~38s)
    d1k = os.path.join(WSP_ROOT, "more_networks/maze_size_1k")
    net1k = more_run.load(d1k)
    tok1k = more_run.load_tokenizer(d1k)
    ex30 = open(os.path.join(d1k, "example_input.txt"), encoding="utf-8", newline="").read()
    T30 = more_run.tokens(net1k, tok1k, ex30)
    q30 = ex30.replace("\n", "")
    R1k = 1415
    clean_lg = more_run.forward_numpy(net1k, T30, R1k, np.float64)
    clean_grid = more_run.emit(net1k, clean_lg).replace("\n", "")
    sigmas_1k = [0.0, 1e-10, 1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3]
    out["noise_sweeps"]["maze_928"] = {}
    for mode in ["dense_add", "nz_rel"]:
        curve = []
        for s in sigmas_1k:
            if s == 0.0:
                curve.append({"sigma": 0.0, "acc": 1.0, "cell_acc": 1.0})
                continue
            rng = np.random.default_rng(3000)
            pnet = perturb_net(net1k, s, mode, rng)
            lg = more_run.forward_numpy(pnet, T30, R1k, np.float64)
            resp = more_run.emit(pnet, lg)
            out_grid = resp.replace("\n", "")
            ok = False
            cacc = 0.0
            if len(out_grid) == 900:
                _, _, ok = core_run.maze_check(q30, out_grid, 30)
                cacc = sum(a == b for a, b in zip(clean_grid, out_grid)) / 900.0
            curve.append({"sigma": s, "acc": 1.0 if ok else 0.0, "cell_acc": round(cacc, 4)})
        out["noise_sweeps"]["maze_928"][mode] = curve
        print(f"  {'maze_928':14s} [{mode:9s}]: " + " ".join(f"{c['sigma']:.0e}:{c['acc']*100:3.0f}%" for c in curve), flush=True)

    # 2. Mantissa bit-width cliff! (53=fp64, 36, 32, 28, 24=fp32, 20, 16, 11=fp16, 8=bf16)
    print("\n=== MANTISSA BIT-WIDTH CLIFF ===", flush=True)
    bits_list = [53, 36, 32, 28, 24, 20, 16, 11, 8]
    for name, cases in [("parity", parity_cases), ("chains", chains_cases), ("graph", graph_cases)]:
        dnet = densify_core(core_run.load(name))
        curve = []
        for b in bits_list:
            acc = eval_core_scalar_set(name, dnet, cases, quant_bits=b)
            curve.append({"bits": b, "acc": round(acc, 4)})
        out["mantissa_cliff"][name] = curve
        print(f"  {name:14s}: " + " ".join(f"{c['bits']}b:{c['acc']*100:3.0f}%" for c in curve), flush=True)

    # Core maze_19k mantissa cliff on 15x15
    curve_m = []
    for b in bits_list:
        acc, _ = eval_core_maze_set(dnet_maze, mazes15, 15, R=180, quant_bits=b)
        curve_m.append({"bits": b, "acc": round(acc, 4)})
    out["mantissa_cliff"]["maze_19k"] = curve_m
    print(f"  {'maze_19k':14s}: " + " ".join(f"{c['bits']}b:{c['acc']*100:3.0f}%" for c in curve_m), flush=True)

    # maze_928 mantissa cliff on official 30x30 (fast bit-masked truncation)
    curve_1k = []
    for b in [53, 36, 32, 28, 26, 25, 24, 20]:
        if b == 53:
            curve_1k.append({"bits": 53, "acc": 1.0, "o_count": clean_grid.count("o")})
            continue
        lg = forward_more_quant(net1k, T30, R1k, quant_bits=b)
        resp = more_run.emit(net1k, lg)
        out_grid = resp.replace("\n", "")
        ok = False
        if len(out_grid) == 900:
            _, _, ok = core_run.maze_check(q30, out_grid, 30)
        curve_1k.append({"bits": b, "acc": 1.0 if ok else 0.0, "o_count": out_grid.count("o")})
    out["mantissa_cliff"]["maze_928"] = curve_1k
    print(f"  {'maze_928':14s}: " + " ".join(f"{c['bits']}b:{c['acc']*100:3.0f}%" for c in curve_1k), flush=True)

    # clrs_mst_prim mantissa cliff!
    d_prim = os.path.join(WSP_ROOT, "more_networks/clrs_mst_prim")
    net_prim = more_run.load(d_prim)
    tok_prim = more_run.load_tokenizer(d_prim)
    txt_prim = open(os.path.join(d_prim, "example_input.txt"), encoding="utf-8", newline="").read()
    T_prim = more_run.tokens(net_prim, tok_prim, txt_prim)
    R_prim = more_run.loops(net_prim["cfg"]["loops"], len(T_prim))
    ref_prim = more_run.emit(net_prim, forward_more_quant(net_prim, T_prim, R_prim, quant_bits=53))
    curve_prim = []
    for b in [53, 44, 40, 36, 32, 28, 24, 20, 16]:
        r = more_run.emit(net_prim, forward_more_quant(net_prim, T_prim, R_prim, quant_bits=b))
        curve_prim.append({"bits": b, "acc": 1.0 if r == ref_prim else 0.0})
    out["mantissa_cliff"]["clrs_mst_prim"] = curve_prim
    print(f"  {'clrs_mst_prim':14s}: " + " ".join(f"{c['bits']}b:{c['acc']*100:3.0f}%" for c in curve_prim), flush=True)

    out_path = os.path.join(os.path.dirname(__file__), "exp2_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
