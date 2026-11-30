#!/usr/bin/env python3
"""Experiment 4: Loss landscape around analytic weights W* and Adam optimization from scratch vs W* + noise.

Tests:
  4A. 1D loss & accuracy cross-sections L(W* + alpha * u) across parity, chains, graph, and maze_19k,
      comparing dense random directions vs sparse-support-only directions (unit L2 norm).
  4B. Exact analytical BPTT (NumPy reverse-mode autodiff through all R loops) on LoopedWSP's exact
      parity architecture (d=6, 1L, 1H, d_ff=8; 24,766 total / 8,227 nnz; 172 non-embedding core
      params: 33 nonzero + 139 exact zero isolation walls):
        - Gradient zero-wall vs active-circuit decomposition at W*
        - Adam from random Xavier initialization (5 seeds, 300 steps)
        - Adam recovery from perturbed W* + sigma * eps across sigma in [1e-4 .. 0.5] (dense & sparse-support)
        - Dense vs sparse-support masked Adam (locking the 139 zero walls) from W* and W* + nz_rel noise.
"""
import copy
import json
import math
import os
import random
import sys
import numpy as np

WSP_ROOT = "/tmp/LoopedWSP/weights"
sys.path.insert(0, WSP_ROOT)
import run as core_run

from exp2_perturbation_basin import densify_core, forward_core_dense, make_test_mazes


def pack_params(dnet):
    """Flatten all weights of a dense core net into one 1D vector + metadata."""
    arrays = []
    for e in dnet["emb"]:
        arrays.append(e)
    for L in dnet["layers"]:
        for k in ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2"):
            if k in L:
                arrays.append(L[k])
    arrays.append(dnet["W_out"])
    arrays.append(dnet["b_out"])
    shapes = [a.shape for a in arrays]
    vec = np.concatenate([a.ravel() for a in arrays])
    return vec, shapes


def unpack_params(dnet_template, vec):
    n2 = copy.deepcopy(dnet_template)
    idx = 0
    for i in range(len(n2["emb"])):
        s = n2["emb"][i].shape
        n = math.prod(s)
        n2["emb"][i] = vec[idx:idx + n].reshape(s).copy()
        idx += n
    for L in n2["layers"]:
        for k in ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2"):
            if k in L:
                s = L[k].shape
                n = math.prod(s)
                L[k] = vec[idx:idx + n].reshape(s).copy()
                idx += n
    for k in ("W_out", "b_out"):
        s = n2[k].shape
        n = math.prod(s)
        n2[k] = vec[idx:idx + n].reshape(s).copy()
        idx += n
    return n2


def ce_loss_scalar(dnet, name, cases):
    io = dnet["cfg"]["io"]
    losses = []
    ok = 0
    for arg in cases:
        toks = core_run.prompt(name, io, arg)
        R = core_run.loops(dnet["cfg"]["loops"], len(toks), len(toks))
        logits = forward_core_dense(dnet, toks, R)[-1]
        if not np.all(np.isfinite(logits)):
            losses.append(50.0)
            continue
        truth_str = core_run.truth(name, toks, io)
        # Find target class index
        target = None
        for idx_c in range(len(logits)):
            if core_run.answer(name, io, [idx_c]) == truth_str:
                target = idx_c
                break
        m = np.max(logits)
        lse = m + math.log(float(np.sum(np.exp(logits - m))))
        loss = min(50.0, float(lse - logits[target]))
        losses.append(loss)
        if int(np.argmax(logits)) == target:
            ok += 1
    return float(np.mean(losses)), ok / len(cases)


def ce_loss_maze(dnet, mazes, n_side, R):
    io = dnet["cfg"]["io"]
    # Ground truth token indices from clean dnet (verified 100% exact)
    losses = []
    exact = 0
    for mz, tgt_toks in mazes:
        toks = core_run.prompt("maze", io, mz)
        logits = forward_core_dense(dnet, toks, R)
        if not np.all(np.isfinite(logits)):
            losses.append(50.0)
            continue
        m = logits.max(axis=-1, keepdims=True)
        lse = m[:, 0] + np.log(np.exp(logits - m).sum(axis=-1))
        nll = lse - logits[np.arange(len(tgt_toks)), tgt_toks]
        losses.append(float(np.clip(nll, 0.0, 50.0).mean()))
        gen = [int(i) for i in logits.argmax(-1)]
        ans = core_run.answer("maze", io, gen)
        _, _, sm = core_run.maze_check(mz.replace("\n", ""), ans.replace("\n", ""), n_side)
        if sm:
            exact += 1
    return float(np.mean(losses)), exact / len(mazes)


# === Exact NumPy BPTT for LoopedWSP's parity architecture (1 layer, 1 causal head, readout last) ===
def parity_forward_and_grad(params, batch_T, batch_y, R):
    """Exact forward + reverse-mode autodiff through R loops of parity transformer.
    params keys: E0, E1, Wq, Wk, Wv, Wo, W1, b1, W2, b2, W_out, b_out.
    batch_T: list of (n, 2) int arrays (varying or fixed n); batch_y: int array (B,).
    """
    grads = {k: np.zeros_like(v) for k, v in params.items()}
    total_loss = 0.0
    correct = 0
    B = len(batch_T)
    E0, E1 = params["E0"], params["E1"]
    Wq, Wk, Wv, Wo = params["Wq"], params["Wk"], params["Wv"], params["Wo"]
    W1, b1, W2, b2 = params["W1"], params["b1"], params["W2"], params["b2"]
    W_out, b_out = params["W_out"], params["b_out"]
    dk = Wq.shape[1]
    scale = 1.0 / math.sqrt(dk)

    for b_idx in range(B):
        T = batch_T[b_idx]
        y = int(batch_y[b_idx])
        n = len(T)
        causal_mask = np.arange(n)[:, None] < np.arange(n)[None, :]
        h = E0[T[:, 0]] + E1[T[:, 1]]
        cache = []
        overflow = False
        for _ in range(R):
            h_in = h
            Q = h_in @ Wq
            K = h_in @ Wk
            V = h_in @ Wv
            S = (Q * scale) @ K.T
            S[causal_mask] = -np.inf
            S_shift = S - S.max(axis=-1, keepdims=True)
            expS = np.exp(S_shift)
            A = expS / expS.sum(axis=-1, keepdims=True)
            AV = A @ V
            h_mid = h_in + AV @ Wo
            Z = h_mid @ W1 + b1
            U = np.maximum(Z, 0.0)
            h = h_mid + U @ W2 + b2
            if not np.all(np.isfinite(h)) or np.max(np.abs(h)) > 1e12:
                overflow = True
                break
            cache.append((h_in, Q, K, V, A, AV, h_mid, Z, U))

        if overflow:
            total_loss += 50.0
            continue

        h_last = h[-1]
        logits = h_last @ W_out + b_out
        m = np.max(logits)
        ex = np.exp(logits - m)
        probs = ex / np.sum(ex)
        total_loss += float(-math.log(max(float(probs[y]), 1e-30)))
        if int(np.argmax(logits)) == y:
            correct += 1

        # Backward
        dlogits = probs.copy()
        dlogits[y] -= 1.0
        dlogits /= B
        grads["W_out"] += np.outer(h_last, dlogits)
        grads["b_out"] += dlogits
        dh = np.zeros_like(h)
        dh[-1] = dlogits @ W_out.T

        for h_in, Q, K, V, A, AV, h_mid, Z, U in reversed(cache):
            # MLP backward: h = h_mid + U @ W2 + b2
            grads["W2"] += U.T @ dh
            grads["b2"] += dh.sum(axis=0)
            dU = dh @ W2.T
            dZ = dU * (Z > 0.0)
            grads["W1"] += h_mid.T @ dZ
            grads["b1"] += dZ.sum(axis=0)
            dh_mid = dh + dZ @ W1.T

            # Attention backward: h_mid = h_in + AV @ Wo
            grads["Wo"] += AV.T @ dh_mid
            dAV = dh_mid @ Wo.T
            dA = dAV @ V.T
            dV = A.T @ dAV
            # Softmax backward rowwise: dS = A * (dA - sum(dA * A, axis=-1, keepdims=True))
            dS = A * (dA - np.sum(dA * A, axis=-1, keepdims=True))
            dS[causal_mask] = 0.0
            dQ = (dS @ K) * scale
            dK = (dS.T @ Q) * scale
            grads["Wq"] += h_in.T @ dQ
            grads["Wk"] += h_in.T @ dK
            grads["Wv"] += h_in.T @ dV
            dh = dh_mid + dQ @ Wq.T + dK @ Wk.T + dV @ Wv.T

        np.add.at(grads["E0"], T[:, 0], dh)
        np.add.at(grads["E1"], T[:, 1], dh)

    return total_loss / B, correct / B, grads


def dnet_to_parity_params(dnet):
    L = dnet["layers"][0]
    return {
        "E0": dnet["emb"][0].copy(),
        "E1": dnet["emb"][1].copy(),
        "Wq": L["Wq"].copy(),
        "Wk": L["Wk"].copy(),
        "Wv": L["Wv"].copy(),
        "Wo": L["Wo"].copy(),
        "W1": L["W1"].copy(),
        "b1": L["b1"].copy(),
        "W2": L["W2"].copy(),
        "b2": L["b2"].copy(),
        "W_out": dnet["W_out"].copy(),
        "b_out": dnet["b_out"].copy(),
    }


def make_parity_batch(dnet, n_bits, count, seed):
    rng = random.Random(seed)
    io = dnet["cfg"]["io"]
    Ts, ys = [], []
    for _ in range(count):
        bits = "".join(rng.choice("01") for _ in range(n_bits))
        toks = core_run.prompt("parity", io, bits)
        T = np.column_stack([np.asarray(toks, dtype=np.int64), np.arange(len(toks))])
        truth = core_run.truth("parity", toks, io)
        # parity output classes: '0' -> 0, '1' -> 1 (verify via answer())
        y = 0 if core_run.answer("parity", io, [0]) == truth else 1
        Ts.append(T)
        ys.append(y)
    return Ts, np.array(ys, dtype=np.int64)


def run_adam(init_params, train_T, train_y, test_T, test_y, R, steps=300, lr=3e-3, grad_clip=5.0, sparse_mask=None):
    params = {k: v.copy() for k, v in init_params.items()}
    m = {k: np.zeros_like(v) for k, v in params.items()}
    v = {k: np.zeros_like(v) for k, v in params.items()}
    b1, b2, eps = 0.9, 0.999, 1e-8
    init_loss, init_acc, _ = parity_forward_and_grad(params, test_T, test_y, R)
    best_test_acc = init_acc
    best_test_loss = init_loss
    history = []
    rng = np.random.default_rng(777)
    N = len(train_T)
    batch_size = min(32, N)

    for step in range(1, steps + 1):
        idx = rng.choice(N, size=batch_size, replace=False)
        bT = [train_T[i] for i in idx]
        by = train_y[idx]
        loss, acc, grads = parity_forward_and_grad(params, bT, by, R)
        if sparse_mask is not None:
            for k in grads:
                grads[k] = grads[k] * sparse_mask[k]
        gnorm = math.sqrt(sum(float(np.sum(g * g)) for g in grads.values()))
        if not math.isfinite(gnorm):
            break
        if gnorm > grad_clip:
            s = grad_clip / gnorm
            for k in grads:
                grads[k] *= s
        for k in params:
            m[k] = b1 * m[k] + (1.0 - b1) * grads[k]
            v[k] = b2 * v[k] + (1.0 - b2) * (grads[k] * grads[k])
            mhat = m[k] / (1.0 - b1 ** step)
            vhat = v[k] / (1.0 - b2 ** step)
            params[k] -= lr * mhat / (np.sqrt(vhat) + eps)
        if step in (1, 10, 25, 50, 100, 150, 200, 300) or step == steps:
            tloss, tacc, _ = parity_forward_and_grad(params, test_T, test_y, R)
            best_test_acc = max(best_test_acc, tacc)
            best_test_loss = min(best_test_loss, tloss)
            history.append({"step": step, "train_loss": round(loss, 4), "test_loss": round(tloss, 4), "test_acc": round(tacc, 4)})
    final_loss, final_acc, _ = parity_forward_and_grad(params, test_T, test_y, R)
    return {
        "init_loss": round(init_loss, 4),
        "init_acc": round(init_acc, 4),
        "final_loss": round(final_loss, 4),
        "final_acc": round(final_acc, 4),
        "best_test_acc": round(best_test_acc, 4),
        "best_test_loss": round(best_test_loss, 4),
        "history": history,
    }


def main():
    out = {"loss_slices_1d": {}, "parity_adam_scratch": [], "parity_adam_recovery": {}, "parity_gradient_profile": []}

    # Build small deterministic test sets for 1D loss slices
    rng_py = random.Random(303)
    parity_cases = ["".join(rng_py.choice("01") for _ in range(32)) for _ in range(20)]

    def gen_chains(k=15):
        res = []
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
            res.append("; ".join(st) + f"; ? x{ids[15]}")
        return res

    def gen_graphs(k=15):
        res = []
        for _ in range(k):
            ids = rng_py.sample(range(64), 20)
            edges = set()
            while len(edges) < 30:
                edges.add(tuple(rng_py.sample(ids, 2)))
            a, b = rng_py.sample(ids, 2)
            res.append(" ".join(f"{u}>{v}" for u, v in edges) + f" ? {a} {b}")
        return res

    chains_cases = gen_chains(15)
    graph_cases = gen_graphs(15)
    mazes11 = make_test_mazes(11, 6, seed=404)

    # 4A. 1D loss slices along unit-norm random directions (dense vs sparse-support)
    print("=== 4A: 1D LOSS LANDSCAPE SLICES AROUND W* ===", flush=True)
    alphas = [0.0, 1e-6, 1e-5, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1, 3e-1, 1.0, 3.0]
    for name, cases in [("parity", parity_cases), ("chains", chains_cases), ("graph", graph_cases)]:
        dnet = densify_core(core_run.load(name))
        w_star, _ = pack_params(dnet)
        nz_mask = w_star != 0
        out["loss_slices_1d"][name] = {"n_params": int(len(w_star)), "nnz": int(nz_mask.sum()), "w_norm": round(float(np.linalg.norm(w_star)), 3)}
        for mode in ("dense_unit", "sparse_unit"):
            rng = np.random.default_rng(500)
            # Average over 3 random directions
            dirs = []
            for _ in range(3):
                u = rng.normal(0, 1, size=w_star.shape)
                if mode == "sparse_unit":
                    u[~nz_mask] = 0.0
                u /= np.linalg.norm(u)
                dirs.append(u)
            curve = []
            for a in alphas:
                ls, acs = [], []
                for u in (dirs[:1] if a == 0.0 else dirs):
                    pnet = unpack_params(dnet, w_star + a * u)
                    l, ac = ce_loss_scalar(pnet, name, cases)
                    ls.append(l)
                    acs.append(ac)
                curve.append({"alpha": a, "loss": round(float(np.mean(ls)), 4), "acc": round(float(np.mean(acs)), 4)})
            out["loss_slices_1d"][name][mode] = curve
            print(f"  {name:8s} [{mode:11s}]: " + " ".join(f"{c['alpha']:.0e}:L={c['loss']:.2f}({c['acc']*100:.0f}%)" for c in curve[::2]), flush=True)

    # Maze_19k 1D loss slice on 11x11 mazes (fast!)
    dnet_m = densify_core(core_run.load("maze"))
    io_m = dnet_m["cfg"]["io"]
    maze_pairs = []
    for mz in mazes11:
        toks = core_run.prompt("maze", io_m, mz)
        tgt = forward_core_dense(dnet_m, toks, 100).argmax(-1)
        maze_pairs.append((mz, tgt))
    w_m, _ = pack_params(dnet_m)
    nz_m = w_m != 0
    out["loss_slices_1d"]["maze_19k"] = {"n_params": int(len(w_m)), "nnz": int(nz_m.sum()), "w_norm": round(float(np.linalg.norm(w_m)), 3)}
    for mode in ("dense_unit", "sparse_unit"):
        rng = np.random.default_rng(600)
        dirs = []
        for _ in range(2):
            u = rng.normal(0, 1, size=w_m.shape)
            if mode == "sparse_unit":
                u[~nz_m] = 0.0
            u /= np.linalg.norm(u)
            dirs.append(u)
        curve = []
        for a in alphas:
            ls, acs = [], []
            for u in (dirs[:1] if a == 0.0 else dirs):
                pnet = unpack_params(dnet_m, w_m + a * u)
                l, ac = ce_loss_maze(pnet, maze_pairs, 11, R=100)
                ls.append(l)
                acs.append(ac)
            curve.append({"alpha": a, "loss": round(float(np.mean(ls)), 4), "acc": round(float(np.mean(acs)), 4)})
        out["loss_slices_1d"]["maze_19k"][mode] = curve
        print(f"  {'maze_19k':8s} [{mode:11s}]: " + " ".join(f"{c['alpha']:.0e}:L={c['loss']:.2f}({c['acc']*100:.0f}%)" for c in curve[::2]), flush=True)

    # 4B. Exact BPTT + Adam on Parity (16-bit strings, d=6, 1L, 1H, d_ff=8: 172 core = 33 nz + 139 zero walls)
    print("\n=== 4B: EXACT BPTT & ADAM ON PARITY (n=16, d=6, 172 core = 33 nz + 139 zero walls) ===", flush=True)
    dnet_p = densify_core(core_run.load("parity"))
    p_star = dnet_to_parity_params(dnet_p)
    train_T, train_y = make_parity_batch(dnet_p, 16, 128, seed=11)
    test_T, test_y = make_parity_batch(dnet_p, 16, 64, seed=22)
    R_p = core_run.loops(dnet_p["cfg"]["loops"], len(train_T[0]), len(train_T[0]))

    # Sanity check & exact zero-wall vs active-circuit gradient decomposition at W*
    l0, acc0, g0 = parity_forward_and_grad(p_star, test_T, test_y, R_p)
    core_keys = ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2", "W_out", "b_out")
    gnorm0 = math.sqrt(sum(float(np.sum(v * v)) for v in g0.values()))
    zero_sq = sum(float(np.sum((g0[k] * (p_star[k] == 0.0)) ** 2)) for k in core_keys)
    nz_sq = sum(float(np.sum((g0[k] * (p_star[k] != 0.0)) ** 2)) for k in core_keys)
    w1_zero_sq = float(np.sum((g0["W1"] * (p_star["W1"] == 0.0)) ** 2))
    out["parity_grad_decomposition"] = {
        "total_params": int(sum(v.size for v in p_star.values())),
        "total_nnz": int(sum(int(np.count_nonzero(v)) for v in p_star.values())),
        "core_params": int(sum(p_star[k].size for k in core_keys)),
        "core_nnz": int(sum(int(np.count_nonzero(p_star[k])) for k in core_keys)),
        "core_zeros": int(sum(int(np.sum(p_star[k] == 0.0)) for k in core_keys)),
        "loss_at_wstar": round(float(l0), 5),
        "acc_at_wstar": round(float(acc0), 4),
        "grad_norm_total": round(float(gnorm0), 4),
        "grad_norm_zero_walls": round(math.sqrt(zero_sq), 4),
        "grad_norm_active_nz": round(math.sqrt(nz_sq), 4),
        "w1_zero_norm": round(math.sqrt(w1_zero_sq), 4),
        "w1_zero_energy_pct": round(100.0 * w1_zero_sq / max(1e-18, gnorm0 ** 2), 4),
        "zero_to_nz_ratio": round(math.sqrt(zero_sq) / max(1e-18, math.sqrt(nz_sq)), 1),
    }
    print(f"  At W* (R={R_p}): loss={l0:.5f}, acc={acc0*100:.1f}%, ||g||={gnorm0:.4f} (zero_walls={math.sqrt(zero_sq):.4f}, active_nz={math.sqrt(nz_sq):.4f}, W1_zeros={100*w1_zero_sq/gnorm0**2:.2f}% energy)", flush=True)

    # Finite-difference gradient check at a slightly perturbed point
    rng_fd = np.random.default_rng(123)
    p_chk = {k: v + rng_fd.normal(0, 0.01, size=v.shape) for k, v in p_star.items()}
    _, _, g_an = parity_forward_and_grad(p_chk, test_T[:4], test_y[:4], R_p)
    eps_fd = 1e-6
    max_rel_err = 0.0
    for k in ("Wq", "W1", "W2", "W_out"):
        for _ in range(3):
            idx = tuple(int(rng_fd.integers(0, s)) for s in p_chk[k].shape)
            p_p = copy.deepcopy(p_chk); p_p[k][idx] += eps_fd
            p_m = copy.deepcopy(p_chk); p_m[k][idx] -= eps_fd
            lp, _, _ = parity_forward_and_grad(p_p, test_T[:4], test_y[:4], R_p)
            lm, _, _ = parity_forward_and_grad(p_m, test_T[:4], test_y[:4], R_p)
            fd = (lp - lm) / (2 * eps_fd)
            an = float(g_an[k][idx])
            rel = abs(fd - an) / max(1e-8, abs(fd) + abs(an))
            max_rel_err = max(max_rel_err, rel)
    print(f"  Finite-diff grad check max rel err = {max_rel_err:.3e}", flush=True)
    out["bptt_grad_check_err"] = max_rel_err

    # Gradient norm profile vs distance from W*
    for mode in ("dense_add", "nz_rel"):
        prof = []
        for s in [0.0, 1e-5, 1e-4, 3e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1, 3e-1]:
            rng = np.random.default_rng(900)
            p_pert = {}
            for k, v in p_star.items():
                if s == 0.0:
                    p_pert[k] = v.copy()
                elif mode == "dense_add":
                    p_pert[k] = v + rng.normal(0, s, size=v.shape)
                else:
                    nz = v != 0
                    a = v.copy()
                    a[nz] = a[nz] * (1.0 + rng.normal(0, s, size=int(nz.sum())))
                    p_pert[k] = a
            l, ac, g = parity_forward_and_grad(p_pert, test_T[:32], test_y[:32], R_p)
            gn = math.sqrt(sum(float(np.sum(x * x)) for x in g.values()))
            prof.append({"sigma": s, "loss": round(l, 5), "acc": round(ac, 4), "grad_norm": round(gn, 5) if math.isfinite(gn) else None})
        out["parity_gradient_profile"].append({"mode": mode, "points": prof})

    # Adam from random Xavier init (5 seeds, 300 steps)
    print("  Training parity from random Xavier init (5 seeds x 300 Adam steps)...", flush=True)
    for seed in range(5):
        rng = np.random.default_rng(42 + seed)
        init_p = {}
        for k, v in p_star.items():
            if v.ndim == 1:
                init_p[k] = np.zeros_like(v)
            else:
                fan = math.sqrt(2.0 / sum(v.shape))
                init_p[k] = rng.normal(0, fan, size=v.shape)
        res = run_adam(init_p, train_T, train_y, test_T, test_y, R_p, steps=300, lr=5e-3)
        res["seed"] = seed
        out["parity_adam_scratch"].append(res)
        print(f"    scratch seed {seed}: init_acc={res['init_acc']*100:.1f}% -> final_acc={res['final_acc']*100:.1f}% (best={res['best_test_acc']*100:.1f}%, loss={res['final_loss']:.3f})", flush=True)

    # Adam recovery from W* + sigma * eps!
    print("  Testing Adam recovery basin around W*...", flush=True)
    for mode, sigmas in [
        ("dense_add", [1e-4, 3e-4, 1e-3, 3e-3, 1e-2, 3e-2, 1e-1]),
        ("nz_rel", [1e-4, 1e-3, 1e-2, 3e-2, 1e-1, 3e-1, 5e-1]),
    ]:
        rows = []
        for s in sigmas:
            rec_trials = []
            for tr in range(2):
                rng = np.random.default_rng(8000 + tr)
                p_init = {}
                for k, v in p_star.items():
                    if mode == "dense_add":
                        p_init[k] = v + rng.normal(0, s, size=v.shape)
                    else:
                        nz = v != 0
                        a = v.copy()
                        a[nz] = a[nz] * (1.0 + rng.normal(0, s, size=int(nz.sum())))
                        p_init[k] = a
                lr_use = 1e-3 if s < 1e-2 else 3e-3
                res = run_adam(p_init, train_T, train_y, test_T, test_y, R_p, steps=200, lr=lr_use)
                rec_trials.append(res)
            row = {
                "sigma": s,
                "init_acc": round(float(np.mean([r["init_acc"] for r in rec_trials])), 4),
                "final_acc": round(float(np.mean([r["final_acc"] for r in rec_trials])), 4),
                "best_acc": round(float(np.mean([r["best_test_acc"] for r in rec_trials])), 4),
                "final_loss": round(float(np.mean([r["final_loss"] for r in rec_trials])), 4),
            }
            rows.append(row)
            print(f"    recovery [{mode:9s}] sigma={s:.0e}: init={row['init_acc']*100:5.1f}% -> final={row['final_acc']*100:5.1f}% (best={row['best_acc']*100:5.1f}%, L={row['final_loss']:.3f})", flush=True)
        out["parity_adam_recovery"][mode] = rows

    # Dense vs Sparse-Support-Masked Adam from W* and W* + nz_rel noise
    print("  Testing Dense vs Sparse-Support-Masked Adam around W*...", flush=True)
    nz_mask_p = {k: (v != 0.0).astype(np.float64) for k, v in p_star.items()}
    sd_specs = [
        ("W* exact, dense Adam lr=3e-3", 0.0, 3e-3, False),
        ("W* exact, dense Adam lr=1e-4", 0.0, 1e-4, False),
        ("W* exact, sparse-grad Adam lr=3e-3", 0.0, 3e-3, True),
        ("W* + 5% nz_rel, dense Adam lr=3e-3", 0.05, 3e-3, False),
        ("W* + 5% nz_rel, sparse-grad Adam lr=3e-3", 0.05, 3e-3, True),
        ("W* + 10% nz_rel, sparse-grad Adam lr=3e-3", 0.10, 3e-3, True),
        ("W* + 20% nz_rel, sparse-grad Adam lr=3e-3", 0.20, 3e-3, True),
        ("W* + 30% nz_rel, sparse-grad Adam lr=3e-3", 0.30, 3e-3, True),
    ]
    sd_rows = []
    for label, sig, lr_u, sp_flag in sd_specs:
        rng = np.random.default_rng(9100)
        p_init = {}
        for k, v in p_star.items():
            a = v.copy()
            if sig > 0.0:
                nz = v != 0.0
                a[nz] = a[nz] * (1.0 + rng.normal(0, sig, size=int(nz.sum())))
            p_init[k] = a
        res = run_adam(p_init, train_T, train_y, test_T, test_y, R_p, steps=200, lr=lr_u,
                       sparse_mask=(nz_mask_p if sp_flag else None))
        sd_rows.append({
            "label": label, "sigma": sig, "lr": lr_u, "sparse_grad": sp_flag,
            "init_loss": res["init_loss"], "init_acc": res["init_acc"],
            "final_loss": res["final_loss"], "final_acc": res["final_acc"],
            "best_loss": res["best_test_loss"], "best_acc": res["best_test_acc"],
        })
        print(f"    {label:42s}: {res['init_acc']*100:5.1f}% -> {res['final_acc']*100:5.1f}% (L: {res['init_loss']:.4f}->{res['final_loss']:.4f})", flush=True)
    out["parity_sparse_vs_dense_adam"] = sd_rows

    out_path = os.path.join(os.path.dirname(__file__), "exp4_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
