#!/usr/bin/env python3
"""Shared utilities, quantization primitives, maze generators, and our two hand-written
looped transformers (338-core-weight Game of Life and 891/904-weight float32-safe Maze).
"""
import copy
import math
import os
import random
import sys
import numpy as np

WSP_ROOT = "/tmp/LoopedWSP/weights"
if WSP_ROOT not in sys.path:
    sys.path.insert(0, WSP_ROOT)
MORE_RUNNER = os.path.join(WSP_ROOT, "more_networks", "runner")
if MORE_RUNNER not in sys.path:
    sys.path.insert(0, MORE_RUNNER)

import run as core_run
import looped as more_run


def truncate_mantissa(arr, keep_bits):
    """Exact IEEE-754 significand rounding to `keep_bits` total precision bits
    (fp64=53, fp32=24, fp16=11, bf16=8) via uint64 bit-masking.
    """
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
    """Convert core Sparse network into dense float64 numpy dict."""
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


def forward_core_dense(dnet, toks, R, quant_bits=None, record_traj=False):
    """Exact forward pass for dense core net with optional IEEE-754 mantissa truncation."""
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
    traj = [h.copy()] if record_traj else None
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
        if record_traj:
            traj.append(h.copy())
    rows = h if dnet["cfg"]["readout"] == "all" else h[-1:]
    logits = q(rows @ q(dnet["W_out"]) + q(dnet["b_out"]))
    return (logits, traj) if record_traj else logits


def forward_more_quant(net, T, R, quant_bits=None, record_traj=False):
    """Forward pass for more_networks format with optional mantissa truncation."""
    q = (lambda x: x) if quant_bits is None else (lambda x: truncate_mantissa(x, quant_bits))
    E = [q(e) for e in net["emb"]]
    h = E[0][T[:, 0]].copy()
    for f in range(1, T.shape[1]):
        h = q(h + E[f][T[:, f]])
    n = len(T)
    causal_mask = np.arange(n)[:, None] < np.arange(n)[None, :]
    Ls = [{k: (q(v) if isinstance(v, np.ndarray) else v) for k, v in L.items()} for L in net["layers"]]
    W_out, b_out = q(net["W_out"]), q(net["b_out"])
    traj = [h.copy()] if record_traj else None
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
        if record_traj:
            traj.append(h.copy())
    logits = q(h @ W_out + b_out)
    return (logits, traj) if record_traj else logits


def perturb_net(dnet, sigma, mode, rng):
    """Perturb network weights with three clean causal modes:
      - 'zeros_only':  add N(0, sigma^2) ONLY to exact 0.0 entries (active weights untouched!)
      - 'active_only': multiply ONLY nonzero entries by (1 + N(0, sigma^2)) (zeros untouched!)
      - 'dense_all':   add N(0, sigma^2) to every entry
    """
    n2 = copy.deepcopy(dnet)

    def apply_w(w):
        if mode == "zeros_only":
            zmask = w == 0.0
            out = w.copy()
            out[zmask] = rng.normal(0.0, sigma, size=int(np.sum(zmask)))
            return out
        elif mode == "active_only":
            nz = w != 0.0
            out = w.copy()
            out[nz] = out[nz] * (1.0 + rng.normal(0.0, sigma, size=int(np.sum(nz))))
            return out
        elif mode == "dense_all":
            return w + rng.normal(0.0, sigma, size=w.shape)
        raise ValueError(mode)

    n2["emb"] = [apply_w(e) for e in n2["emb"]]
    n2["W_out"] = apply_w(n2["W_out"])
    n2["b_out"] = apply_w(n2["b_out"])
    for L in n2["layers"]:
        for k in ("Wq", "Wk", "Wv", "Wo", "W1", "b1", "W2", "b2"):
            if k in L:
                L[k] = apply_w(L[k])
    return n2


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
        "core_dense": core_dense,
        "core_nnz": core_nnz,
        "total_dense": total_dense,
        "total_nnz": total_nnz,
        "sparsity_pct": round(100.0 * (1.0 - total_nnz / total_dense), 2),
        "max_abs": round(max_abs, 4),
    }


# ---------------------------------------------------------------------------
# Maze generators & exact BFS verifier
# ---------------------------------------------------------------------------
def make_random_maze(n, seed):
    rng = random.Random(seed)
    g, queue = [["#"] * n for _ in range(n)], [(1, 1)]
    g[1][1] = " "
    while queue:
        r, c = queue[-1]
        nxt = [
            (r + a, c + b)
            for a, b in ((2, 0), (-2, 0), (0, 2), (0, -2))
            if 0 < r + a < n - 1 and 0 < c + b < n - 1 and g[r + a][c + b] == "#"
        ]
        if not nxt:
            queue.pop()
            continue
        r2, c2 = rng.choice(nxt)
        g[(r + r2) // 2][(c + c2) // 2] = g[r2][c2] = " "
        queue.append((r2, c2))
    for _ in range(n):
        g[rng.randrange(1, n - 1)][rng.randrange(1, n - 1)] = " "
    opens = [(r, c) for r in range(n) for c in range(n) if g[r][c] == " "]
    (a, b), (c, d) = rng.sample(opens, 2)
    g[a][b], g[c][d] = "S", "G"
    return "\n".join("".join(row) for row in g)


def make_snake_maze(n=30):
    """Valid n x n serpentine corridor with a single long shortest path (404 steps at n=30)."""
    g = [["#"] * n for _ in range(n)]
    rows = list(range(1, n - 1, 2))
    for idx, r in enumerate(rows):
        for c in range(1, n - 1):
            g[r][c] = " "
        if idx + 1 < len(rows):
            conn_c = (n - 2) if (idx % 2 == 0) else 1
            g[r + 1][conn_c] = " "
    g[rows[0]][1] = "S"
    last_c = (n - 2) if ((len(rows) - 1) % 2 == 0) else 1
    g[rows[-1]][last_c] = "G"
    return "\n".join("".join(row) for row in g)


def make_open_room_maze(n=30):
    """Empty room with C(54, 27) ~= 1.94e15 tied shortest paths at n=30."""
    g = [["#"] * n for _ in range(n)]
    for r in range(1, n - 1):
        for c in range(1, n - 1):
            g[r][c] = " "
    g[1][1] = "S"
    g[n - 2][n - 2] = "G"
    return "\n".join("".join(row) for row in g)


def make_unsolvable_maze(n=30):
    """Walled-off S and G with no valid path."""
    g = [["#"] * n for _ in range(n)]
    for r in range(1, n - 1):
        for c in range(1, n - 1):
            if c != n // 2:
                g[r][c] = " "
    g[1][1] = "S"
    g[n - 2][n - 2] = "G"
    return "\n".join("".join(row) for row in g)


def bfs_dist(mz, n):
    q = mz.replace("\n", "")
    s, g = (divmod(q.index(ch), n) for ch in "SG")
    dist, queue = {g: 0}, [g]
    for r, c in queue:
        for dr, dc in ((1, 0), (0, -1), (0, 1), (-1, 0)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and q[nr * n + nc] != "#" and (nr, nc) not in dist:
                dist[(nr, nc)] = dist[(r, c)] + 1
                queue.append((nr, nc))
    return dist.get(s, None)


# ---------------------------------------------------------------------------
# Hand-written Conway's Game of Life transformer (338 core dense / 42 nonzero)
# ---------------------------------------------------------------------------
def build_gol_transformer(H=16, W=16, beta=160.0):
    d = 10
    E_char = np.zeros((2, d), dtype=np.float64)
    E_char[1, 8] = 1.0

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

    W1 = np.zeros((d, 6), dtype=np.float64)
    b1 = np.zeros(6, dtype=np.float64)
    W2 = np.zeros((6, d), dtype=np.float64)
    b2 = np.zeros(d, dtype=np.float64)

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
    return {
        "cfg": cfg,
        "emb": [E_char, E_row, E_col],
        "layers": [{
            "heads": cfg["layers"][0]["heads"],
            "Wq": Wq, "Wk": Wk, "Wv": Wv, "Wo": Wo,
            "W1": W1, "b1": b1, "W2": W2, "b2": b2,
        }],
        "W_out": W_out,
        "b_out": b_out,
    }


def gol_tokenize(grid):
    H, W = grid.shape
    return np.asarray([(int(grid[r, c]), r, c) for r in range(H) for c in range(W)], dtype=np.int64)


def gol_step_truth(grid):
    nbr = (
        np.roll(grid, 1, 0) + np.roll(grid, -1, 0)
        + np.roll(grid, 1, 1) + np.roll(grid, -1, 1)
        + np.roll(np.roll(grid, 1, 0), 1, 1) + np.roll(np.roll(grid, 1, 0), -1, 1)
        + np.roll(np.roll(grid, -1, 0), 1, 1) + np.roll(np.roll(grid, -1, 0), -1, 1)
    )
    return ((nbr == 3) | ((grid == 1) & (nbr == 2))).astype(np.int64)


def gol_patterns():
    pats = {}
    g = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(1, 2), (2, 3), (3, 1), (3, 2), (3, 3)]:
        g[r, c] = 1
    pats["glider_16x16"] = (g, 40)

    g = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(2, 2), (2, 3), (2, 4)]:
        g[r, c] = 1
    for r, c in [(2, 10), (2, 11), (2, 12), (3, 9), (3, 10), (3, 11)]:
        g[r, c] = 1
    for r, c in [(10, 2), (10, 3), (11, 2), (12, 5), (13, 4), (13, 5)]:
        g[r, c] = 1
    pats["oscillators_16x16"] = (g, 20)

    g = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(7, 8), (7, 9), (8, 7), (8, 8), (9, 8)]:
        g[r, c] = 1
    pats["r_pentomino_16x16"] = (g, 50)

    g = np.zeros((16, 16), dtype=np.int64)
    for r, c in [(7, 5), (8, 7), (9, 4), (9, 5), (9, 8), (9, 9), (9, 10)]:
        g[r, c] = 1
    pats["acorn_16x16"] = (g, 40)

    g = np.zeros((17, 17), dtype=np.int64)
    quarter = [
        (2, 4), (2, 5), (2, 6), (4, 2), (5, 2), (6, 2),
        (4, 7), (5, 7), (6, 7), (7, 4), (7, 5), (7, 6),
    ]
    for r, c in quarter:
        for rr, cc in [(r, c), (r, 16 - c), (16 - r, c), (16 - r, 16 - c)]:
            g[rr, cc] = 1
    pats["pulsar_17x17"] = (g, 18)
    return pats


# ---------------------------------------------------------------------------
# Float32-safe & trimmed maze_size_1k -> maze_904_fp32 (spec) / maze_891_fp32
# ---------------------------------------------------------------------------
def tokenize_maze_891(text: str):
    return [((ord(ch) ^ (ord(ch) >> 4)) % 5, 0 if i == 0 else (1 if i % 2 else 2)) for i, ch in enumerate(text)]


def build_maze_891_fp32(orig_net, s23=64.0, s4=2048.0, s58_c5=64.0, s58_c8=4096.0):
    n2 = copy.deepcopy(orig_net)
    E0_old = orig_net["emb"][0]
    E0_new = np.zeros((5, 12), dtype=np.float64)
    for ch in ("#", "G", "\n", " ", "S"):
        E0_new[(ord(ch) ^ (ord(ch) >> 4)) % 5] = E0_old[ord(ch) % 7]
    n2["emb"][0] = E0_new

    n2["cfg"]["alphabet"] = orig_net["cfg"]["alphabet"][1:]
    n2["cfg"]["fields"] = ["char_xor_mod5", "position_class"]
    n2["W_out"] = orig_net["W_out"][:, 1:].copy()
    n2["b_out"] = orig_net["b_out"][1:].copy()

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
    n2 = build_maze_891_fp32(orig_net, s23=s23, s4=s4, s58_c5=s58_c5, s58_c8=s58_c8)
    n2["cfg"]["alphabet"] = list(orig_net["cfg"]["alphabet"])
    n2["W_out"] = orig_net["W_out"].copy()
    n2["b_out"] = orig_net["b_out"].copy()
    return n2


def build_maze_half_fix(orig_net, s23=64.0, s4=2048.0, s58_c5=64.0, s58_c8=4096.0):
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
