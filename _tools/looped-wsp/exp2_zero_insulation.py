#!/usr/bin/env python3
"""Redesigned Experiment 2: Exact Zeros Are Wire Insulation.
  2A. Export exact sparse weight matrices & channel register annotations for `parity`
      (172 core = 33 nonzero + 139 exact zeros) and `maze_size_1k` (808 core = 117 nonzero).
  2B. Three-way causal perturbation sweep across 5 circuits (parity, chains, graph, maze_19k, gol_338):
        - zeros_only : add N(0, sigma^2) ONLY to exact 0.0 weights (all active weights frozen!)
        - active_only: multiply ONLY nonzero weights by (1 + N(0, sigma^2)) (all 0.0 walls intact!)
        - dense_all  : add N(0, sigma^2) to every weight
  2C. Per-loop residual error amplification ||h_noisy(t) - h_clean(t)||_inf across t = 0..R
      comparing zeros_only vs active_only at matched noise!
"""
import json
import os
import random
import numpy as np

from circuits import (
    WSP_ROOT,
    core_run,
    more_run,
    densify_core,
    forward_core_dense,
    forward_more_quant,
    perturb_net,
    build_gol_transformer,
    gol_tokenize,
    gol_step_truth,
    gol_patterns,
    make_random_maze,
)


def eval_scalar(name, dnet, cases):
    io = dnet["cfg"]["io"]
    ok = 0
    for arg in cases:
        toks = core_run.prompt(name, io, arg)
        R = core_run.loops(dnet["cfg"]["loops"], len(toks), len(toks))
        gen = [int(forward_core_dense(dnet, toks, R)[-1].argmax())]
        if core_run.answer(name, io, gen) == core_run.truth(name, toks, io):
            ok += 1
    return ok / len(cases)


def eval_maze19k(dnet, mazes, side, R):
    io = dnet["cfg"]["io"]
    ok = 0
    for mz in mazes:
        toks = core_run.prompt("maze", io, mz)
        gen = [int(i) for i in forward_core_dense(dnet, toks, R).argmax(-1)]
        ans = core_run.answer("maze", io, gen)
        if core_run.maze_check(mz.replace("\n", ""), ans.replace("\n", ""), side)[2]:
            ok += 1
    return ok / len(mazes)


def export_parity_anatomy():
    """Export exact 6-channel register wiring and sparse matrices of parity (33 nonzero / 172 core)."""
    dnet = densify_core(core_run.load("parity"))
    L = dnet["layers"][0]
    channels = [
        {"idx": 0, "name": "c0 · bias 1", "role": "const", "scale": 1.0, "desc": "Constant 1.0 reference wire"},
        {"idx": 1, "name": "c1 · bit_i", "role": "input", "scale": 1.0, "desc": "Input bit (0 or 1)"},
        {"idx": 2, "name": "c2 · parity", "role": "state", "scale": 1.0, "desc": "Running XOR prefix state"},
        {"idx": 3, "name": "c3 · inbox", "role": "scratch", "scale": 1.0, "desc": "Attention scratch (parity_{i-1})"},
        {"idx": 4, "name": "c4 · pos i", "role": "pos", "scale": 16.0, "desc": "Token index i (up to 4,095)"},
        {"idx": 5, "name": "c5 · pos i²", "role": "pos_hi", "scale": 256.0, "desc": "Quadratic index i² (up to 16.77M!)"},
    ]
    mats = {}
    for k in ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2"):
        mats[k] = np.round(L[k], 4).tolist()
    mats["W_out"] = np.round(dnet["W_out"], 4).tolist()
    mats["b_out"] = np.round(dnet["b_out"], 4).tolist()
    return {
        "d_model": 6,
        "d_ff": 8,
        "channels": channels,
        "matrices": mats,
    }


def main():
    sigmas = [0.0, 1e-10, 1e-9, 1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1]
    rng_py = random.Random(2026)

    parity_cases = ["".join(rng_py.choice("01") for _ in range(32)) for _ in range(20)]
    chains_cases = []
    for _ in range(20):
        ids = rng_py.sample(range(64), 64)
        x = rng_py.randint(0, 99)
        st = [f"x{ids[0]} = {x}"]
        for i in range(1, 16):
            d = rng_py.choice((1, -1)) * rng_py.randint(1, 9)
            d = d if 0 <= x + d <= 99 else -d
            x += d
            st.append(f"x{ids[i]} = x{ids[i - 1]} {'+-'[d < 0]} {abs(d)}")
        rng_py.shuffle(st)
        chains_cases.append("; ".join(st) + f"; ? x{ids[15]}")

    graph_cases = []
    for _ in range(20):
        ids = rng_py.sample(range(64), 20)
        edges = set()
        while len(edges) < 30:
            edges.add(tuple(rng_py.sample(ids, 2)))
        a, b = rng_py.sample(ids, 2)
        graph_cases.append(" ".join(f"{u}>{v}" for u, v in edges) + f" ? {a} {b}")

    mazes15 = [make_random_maze(15, 700 + i) for i in range(8)]

    sweeps = {}
    print("=== CAUSAL 3-WAY PERTURBATION SWEEP (zeros_only vs active_only vs dense_all) ===", flush=True)
    for name, cases in [("parity", parity_cases), ("chains", chains_cases), ("graph", graph_cases)]:
        dnet = densify_core(core_run.load(name))
        sweeps[name] = {}
        for mode in ("zeros_only", "active_only", "dense_all"):
            curve = []
            for s in sigmas:
                n_tr = 1 if s == 0.0 else 5
                accs = []
                for tr in range(n_tr):
                    rng = np.random.default_rng(1000 + tr)
                    pnet = dnet if s == 0.0 else perturb_net(dnet, s, mode, rng)
                    accs.append(eval_scalar(name, pnet, cases))
                curve.append({"sigma": s, "acc": round(float(np.mean(accs)), 4)})
            sweeps[name][mode] = curve
            print(f"  {name:10s} [{mode:11s}]: " + " ".join(f"{c['sigma']:.0e}:{c['acc']*100:3.0f}%" for c in curve[::2]), flush=True)

    # Maze 19k
    dnet_m = densify_core(core_run.load("maze"))
    sweeps["maze_19k"] = {}
    for mode in ("zeros_only", "active_only", "dense_all"):
        curve = []
        for s in sigmas:
            n_tr = 1 if s == 0.0 else 3
            accs = []
            for tr in range(n_tr):
                rng = np.random.default_rng(2000 + tr)
                pnet = dnet_m if s == 0.0 else perturb_net(dnet_m, s, mode, rng)
                accs.append(eval_maze19k(pnet, mazes15, 15, 160))
            curve.append({"sigma": s, "acc": round(float(np.mean(accs)), 4)})
        sweeps["maze_19k"][mode] = curve
        print(f"  {'maze_19k':10s} [{mode:11s}]: " + " ".join(f"{c['sigma']:.0e}:{c['acc']*100:3.0f}%" for c in curve[::2]), flush=True)

    # Game of Life 338 (R-pentomino 20 gens)
    net_gol = build_gol_transformer(16, 16)
    g_rp, _ = gol_patterns()["r_pentomino_16x16"]
    gt20 = g_rp.copy()
    for _ in range(20):
        gt20 = gol_step_truth(gt20)
    T_rp = gol_tokenize(g_rp)
    sweeps["gol_338"] = {}
    for mode in ("zeros_only", "active_only", "dense_all"):
        curve = []
        for s in sigmas:
            n_tr = 1 if s == 0.0 else 5
            ex = 0
            for tr in range(n_tr):
                rng = np.random.default_rng(3000 + tr)
                pnet = net_gol if s == 0.0 else perturb_net(net_gol, s, mode, rng)
                pred = more_run.forward_numpy(pnet, T_rp, 20, np.float64).argmax(-1).reshape(16, 16)
                ex += int(np.array_equal(pred, gt20))
            curve.append({"sigma": s, "acc": round(ex / n_tr, 4)})
        sweeps["gol_338"][mode] = curve
        print(f"  {'gol_338':10s} [{mode:11s}]: " + " ".join(f"{c['sigma']:.0e}:{c['acc']*100:3.0f}%" for c in curve[::2]), flush=True)

    # ------------------------------------------------------------------
    # 2C. Per-loop residual drift ||h_pert(t) - h_clean(t)||_inf at matched sigma!
    # ------------------------------------------------------------------
    print("\n=== PER-LOOP RESIDUAL DRIFT (zeros_only vs active_only) ===", flush=True)
    drift = {}
    for name, case, sigma_ref in [
        ("parity", parity_cases[0], 1e-4),
        ("chains", chains_cases[0], 1e-6),
        ("graph", graph_cases[0], 1e-6),
    ]:
        dnet = densify_core(core_run.load(name))
        toks = core_run.prompt(name, dnet["cfg"]["io"], case)
        R = core_run.loops(dnet["cfg"]["loops"], len(toks), len(toks))
        _, clean_traj = forward_core_dense(dnet, toks, R, record_traj=True)
        series = {"R": R, "sigma": sigma_ref}
        for mode in ("zeros_only", "active_only"):
            errs_per_t = [[] for _ in range(R + 1)]
            for tr in range(5):
                rng = np.random.default_rng(4000 + tr)
                pnet = perturb_net(dnet, sigma_ref, mode, rng)
                _, ptraj = forward_core_dense(pnet, toks, R, record_traj=True)
                for t in range(R + 1):
                    dval = float(np.max(np.abs(ptraj[t] - clean_traj[t])))
                    errs_per_t[t].append(min(dval, 1e6))
            series[mode] = [round(float(np.median(e)), 8) for e in errs_per_t]
        drift[name] = series
        print(f"  {name:8s} (sigma={sigma_ref:.0e}, R={R}): zeros_only t=R -> {series['zeros_only'][-1]:.3e} | active_only t=R -> {series['active_only'][-1]:.3e}", flush=True)

    # Also GoL per-loop drift at sigma=1e-3 across 20 gens
    _, clean_g = forward_more_quant(net_gol, T_rp, 20, quant_bits=None, record_traj=True)
    g_series = {"R": 20, "sigma": 1e-3}
    for mode in ("zeros_only", "active_only"):
        errs_per_t = [[] for _ in range(21)]
        for tr in range(5):
            rng = np.random.default_rng(4500 + tr)
            pnet = perturb_net(net_gol, 1e-3, mode, rng)
            _, ptraj = forward_more_quant(pnet, T_rp, 20, quant_bits=None, record_traj=True)
            for t in range(21):
                errs_per_t[t].append(min(float(np.max(np.abs(ptraj[t] - clean_g[t]))), 1e4))
        g_series[mode] = [round(float(np.median(e)), 8) for e in errs_per_t]
    drift["gol_338"] = g_series
    print(f"  {'gol_338':8s} (sigma=1e-03, R=20): zeros_only t=20 -> {g_series['zeros_only'][-1]:.3e} | active_only t=20 -> {g_series['active_only'][-1]:.3e}", flush=True)

    out = {
        "parity_anatomy": export_parity_anatomy(),
        "causal_sweeps": sweeps,
        "loop_drift": drift,
    }
    out_path = os.path.join(os.path.dirname(__file__), "exp2_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
