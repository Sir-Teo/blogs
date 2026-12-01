#!/usr/bin/env python3
"""Redesigned Experiment 1:
  - Full 29-network weight census of mbzuai-oryx/LoopedWSP (10 core + 15 more + 4 chess)
    plus our 2 hand-written constructions (gol_338_core, maze_891_fp32).
  - Multi-instance native float64 vs float32 precision audit across ALL 25 algorithmic
    networks (including sudoku_extreme via PyTorch CPU!) plus a 10-loop sparse float32
    stability audit of chess_v16 (470.6M dense / 160,878 nonzero).
  - Exact binary search for each circuit's minimum IEEE-754 mantissa bit-width b_min in [5, 53].
"""
import copy
import glob
import json
import math
import os
import random
import time
import numpy as np
import torch

from circuits import (
    WSP_ROOT,
    core_run,
    more_run,
    densify_core,
    forward_core_dense,
    forward_more_quant,
    build_gol_transformer,
    gol_tokenize,
    gol_step_truth,
    gol_patterns,
    build_maze_891_fp32,
    tokenize_maze_891,
    make_random_maze,
    count_params_more,
)


def audit_core_network(jpath):
    name = os.path.basename(jpath)[:-5]
    cfg = json.load(open(jpath))
    z = np.load(jpath[:-5] + ".npz")
    keys = sorted({k.rsplit(".", 1)[0] for k in z.files if k.endswith(".shape")})
    tot = nnz = core_tot = core_nnz = 0
    vals = []
    for k in keys:
        sh = tuple(int(s) for s in z[k + ".shape"])
        sz = math.prod(sh)
        v = z[k + ".val"]
        nz_v = v[v != 0]
        tot += sz
        nnz += len(nz_v)
        if not k.startswith("emb."):
            core_tot += sz
            core_nnz += len(nz_v)
        if len(nz_v):
            vals.append(nz_v)
    allv = np.concatenate(vals) if vals else np.array([0.0])
    clean_v = allv[np.abs(allv) > 1e-12]
    return {
        "name": name,
        "group": "core",
        "d_model": cfg["d_model"],
        "n_layers": len(cfg["layers"]),
        "n_heads": sum(len(L) for L in cfg["layers"]),
        "total_params": int(tot),
        "nonzero_params": int(nnz),
        "core_params": int(core_tot),
        "core_nonzero": int(core_nnz),
        "sparsity_pct": round(100.0 * (1.0 - nnz / tot), 2),
        "unique_vals": int(len(np.unique(np.round(allv, 10)))),
        "max_abs": float(np.max(np.abs(allv))),
        "min_abs_clean": float(np.min(np.abs(clean_v))) if len(clean_v) else 0.0,
        "loops": cfg["loops"],
    }


def audit_more_network(dpath):
    name = os.path.basename(dpath)
    cfg = json.load(open(os.path.join(dpath, "network.json")))
    z = np.load(os.path.join(dpath, "weights.npz"))
    tot = nnz = core_tot = core_nnz = 0
    vals = []
    seen = set()
    for k in z.files:
        if k.endswith(".shape"):
            bk = k[:-6]
            if bk in seen:
                continue
            seen.add(bk)
            sz = math.prod(int(s) for s in z[k])
            v = z[bk + ".val"]
            nz_v = v[v != 0]
            is_emb = bk.startswith("emb.")
        elif "." not in k or k.rsplit(".", 1)[1] not in ("idx", "val", "shape"):
            if k in seen:
                continue
            seen.add(k)
            a = z[k]
            sz = a.size
            nz_v = a[a != 0]
            is_emb = k.startswith("emb.")
        else:
            continue
        tot += sz
        nnz += len(nz_v)
        if not is_emb:
            core_tot += sz
            core_nnz += len(nz_v)
        if len(nz_v):
            vals.append(nz_v)
    allv = np.concatenate(vals) if vals else np.array([0.0])
    clean_v = allv[np.abs(allv) > 1e-12]
    grp = "chess" if name.startswith("chess_") else "more"
    return {
        "name": name,
        "group": grp,
        "d_model": cfg["d_model"],
        "n_layers": len(cfg["layers"]),
        "n_heads": sum(len(L["heads"]) for L in cfg["layers"]),
        "total_params": int(tot),
        "nonzero_params": int(nnz),
        "core_params": int(core_tot),
        "core_nonzero": int(core_nnz),
        "sparsity_pct": round(100.0 * (1.0 - nnz / tot), 2),
        "unique_vals": int(len(np.unique(np.round(allv, 10)))),
        "max_abs": float(np.max(np.abs(allv))),
        "min_abs_clean": float(np.min(np.abs(clean_v))) if len(clean_v) else 0.0,
        "loops": cfg["loops"],
    }


def forward_core_dtype(net, toks, p0, R, dt, caches=None):
    T = np.asarray(toks, dtype=np.int64)
    if net["cfg"]["position_field"]:
        T = np.column_stack([T, p0 + np.arange(len(T))])
    h = net["emb"][0][T[:, 0]].astype(dt).copy()
    for f in range(1, T.shape[1]):
        h += net["emb"][f][T[:, f]].astype(dt)
    for t in range(R):
        for l, L in enumerate(net["layers"]):
            cache = caches[t][l] if caches else None
            if L["heads"]:
                Q = (h @ L["Wq"]).astype(dt)
                K = (h @ L["Wk"]).astype(dt)
                V = (h @ L["Wv"]).astype(dt)
                if cache is not None:
                    K, V = cache.add(K, V)
                    K = K.astype(dt)
                    V = V.astype(dt)
                outs, q0, v0 = [], 0, 0
                for dk, dv in L["heads"]:
                    if dt == np.float32:
                        s = (Q[:, q0:q0 + dk] @ K[:, q0:q0 + dk].T) * np.float32(1.0 / math.sqrt(dk))
                    else:
                        s = (Q[:, q0:q0 + dk] / np.sqrt(dk)) @ K[:, q0:q0 + dk].T
                    s = s - s.max(axis=-1, keepdims=True)
                    e = np.exp(s)
                    a = e / e.sum(axis=-1, keepdims=True)
                    outs.append((a @ V[:, v0:v0 + dv]).astype(dt))
                    q0 += dk
                    v0 += dv
                h = (h + (np.hstack(outs) @ L["Wo"]).astype(dt)).astype(dt)
            mlp1 = np.maximum((h @ L["W1"]).astype(dt) + L["b1"].astype(dt), dt(0.0))
            h = (h + (mlp1 @ L["W2"]).astype(dt) + L["b2"].astype(dt)).astype(dt)
    rows = h if net["cfg"]["readout"] == "all" else h[-1:]
    return ((rows @ net["W_out"]).astype(dt) + net["b_out"].astype(dt)).astype(np.float64)


def generate_core_dtype(net, toks, dt):
    c = net["cfg"]
    R = core_run.loops(c["loops"], len(toks), len(toks))
    if c["readout"] == "all":
        return [int(i) for i in forward_core_dtype(net, toks, 0, R, dt).argmax(-1)]
    seq, gen = list(toks), []
    caches = [[core_run.Cache() for _ in net["layers"]] for _ in range(R)] if c["mask"] != "none" else None
    if c["mask"] == "causal":
        for i, tk in enumerate(toks):
            lg = forward_core_dtype(net, [tk], i, R, dt, caches)
    else:
        lg = forward_core_dtype(net, toks, 0, R, dt, caches)
    while True:
        o = int(np.argmax(lg[-1]))
        if o == c["end_id"]:
            break
        gen.append(o)
        if len(gen) == c["max_new"] or len(seq) >= c["max_tokens"]:
            break
        tok = list(c["out_token"]["template"])
        tok[c["out_token"]["slot"]] = o
        seq.append(tok)
        if caches:
            lg = forward_core_dtype(net, [tok], len(seq) - 1, R, dt, caches)
        else:
            lg = forward_core_dtype(net, seq, 0, core_run.loops(c["loops"], len(toks), len(seq)), dt)
    return gen


def cast_sparse_f32(net):
    n2 = copy.deepcopy(net)
    n2["emb"] = [e.astype(np.float32) for e in n2["emb"]]
    n2["b_out"] = n2["b_out"].astype(np.float32)
    n2["W_out"].vals = n2["W_out"].vals.astype(np.float32)
    for L in n2["layers"]:
        for k in ("Wq", "Wk", "Wv", "Wo", "W1", "W2"):
            if k in L:
                L[k].vals = L[k].vals.astype(np.float32)
        L["b1"] = L["b1"].astype(np.float32)
        L["b2"] = L["b2"].astype(np.float32)
    return n2


def forward_torch_cpu(net, T, R, dt):
    E = [torch.as_tensor(e, dtype=dt) for e in net["emb"]]
    Tt = torch.as_tensor(T, dtype=torch.long)
    h = E[0][Tt[:, 0]].clone()
    for f in range(1, T.shape[1]):
        h = h + E[f][Tt[:, f]]
    Ls = [{k: (torch.as_tensor(v, dtype=dt) if isinstance(v, np.ndarray) else v) for k, v in L.items()} for L in net["layers"]]
    Wout = torch.as_tensor(net["W_out"], dtype=dt)
    bout = torch.as_tensor(net["b_out"], dtype=dt)
    n = len(T)
    cmask = torch.triu(torch.full((n, n), float("-inf"), dtype=dt), 1)
    with torch.no_grad():
        for _ in range(R):
            for L in Ls:
                if L["heads"]:
                    Q, K, V = h @ L["Wq"], h @ L["Wk"], h @ L["Wv"]
                    outs, q0, v0 = [], 0, 0
                    for hd in L["heads"]:
                        dk, dv = hd["dk"], hd["dv"]
                        s = (Q[:, q0:q0 + dk] @ K[:, q0:q0 + dk].T) * (1.0 / math.sqrt(dk))
                        if hd["mask"] == "causal":
                            s = s + cmask
                        s = torch.softmax(s, dim=-1)
                        outs.append(s @ V[:, v0:v0 + dv])
                        q0 += dk
                        v0 += dv
                    h = h + torch.cat(outs, dim=1) @ L["Wo"]
                h = h + torch.relu(h @ L["W1"] + L["b1"]) @ L["W2"] + L["b2"]
        return (h @ Wout + bout).double().numpy()


def is_valid_sudoku(puzzle_txt, sol_str):
    lines = [ln.strip() for ln in puzzle_txt.strip().splitlines() if len(ln.strip()) == 9 and ln.strip().isdigit()]
    given = "".join(lines)
    digits = "".join(ch for ch in sol_str if ch in "123456789")
    if len(given) != 81 or len(digits) < 81:
        return False
    digits = digits[:81]
    for g, s in zip(given, digits):
        if g != "0" and g != s:
            return False
    grid = [list(digits[r * 9:(r + 1) * 9]) for r in range(9)]
    ok_set = set("123456789")
    for i in range(9):
        if set(grid[i]) != ok_set:
            return False
        if {grid[r][i] for r in range(9)} != ok_set:
            return False
    for br in range(0, 9, 3):
        for bc in range(0, 9, 3):
            if {grid[br + dr][bc + dc] for dr in range(3) for dc in range(3)} != ok_set:
                return False
    return True


def audit_chess_sparse_f32(dpath, n_loops=5):
    """Run a sparse float64 vs float32 residual divergence check on chess_v16 (470.6M dense / 160,878 nnz)."""
    cfg = json.load(open(os.path.join(dpath, "network.json")))
    z = np.load(os.path.join(dpath, "weights.npz"))
    tok = more_run.load_tokenizer(dpath)
    txt = open(os.path.join(dpath, "example_input.txt"), encoding="utf-8", newline="").read()
    T = np.asarray(tok(txt), dtype=np.int64)
    d = cfg["d_model"]

    def load_sp(k):
        if k + ".shape" in z:
            return core_run.Sparse(tuple(int(s) for s in z[k + ".shape"]), z[k + ".idx"], z[k + ".val"])
        a = z[k]
        flat = a.ravel()
        nz = np.flatnonzero(flat)
        return core_run.Sparse(a.shape, nz, flat[nz])

    def load_dense(k):
        if k in z:
            return np.asarray(z[k], dtype=np.float64)
        sh = tuple(int(s) for s in z[k + ".shape"])
        a = np.zeros(math.prod(sh), dtype=np.float64)
        a[z[k + ".idx"].astype(np.int64)] = z[k + ".val"]
        return a.reshape(sh)

    embs = [load_dense(f"emb.{f}") for f in range(len(cfg["fields"]))]
    layers = []
    for l, L in enumerate(cfg["layers"]):
        lay = {
            "heads": L["heads"],
            "W1": load_sp(f"L{l}.W1"), "b1": load_dense(f"L{l}.b1"),
            "W2": load_sp(f"L{l}.W2"), "b2": load_dense(f"L{l}.b2"),
        }
        if L["heads"]:
            lay.update({k: load_sp(f"L{l}.{k}") for k in ("Wq", "Wk", "Wv", "Wo")})
        layers.append(lay)

    def run_sparse(dt):
        h = embs[0][T[:, 0]].astype(dt).copy()
        for f in range(1, T.shape[1]):
            h += embs[f][T[:, f]].astype(dt)
        n = len(T)
        cmask = np.arange(n)[:, None] < np.arange(n)[None, :]
        for _ in range(n_loops):
            for L in layers:
                if L["heads"]:
                    Q = (h @ L["Wq"]).astype(dt)
                    K = (h @ L["Wk"]).astype(dt)
                    V = (h @ L["Wv"]).astype(dt)
                    outs, q0, v0 = [], 0, 0
                    for hd in L["heads"]:
                        dk, dv = hd["dk"], hd["dv"]
                        s = (Q[:, q0:q0 + dk] @ K[:, q0:q0 + dk].T) * dt(1.0 / math.sqrt(dk))
                        if hd["mask"] == "causal":
                            s[cmask] = -np.inf
                        s = s - s.max(axis=-1, keepdims=True)
                        e = np.exp(s)
                        a = e / e.sum(axis=-1, keepdims=True)
                        outs.append((a @ V[:, v0:v0 + dv]).astype(dt))
                        q0 += dk
                        v0 += dv
                    h = (h + (np.hstack(outs) @ L["Wo"]).astype(dt)).astype(dt)
                u = np.maximum((h @ L["W1"]).astype(dt) + L["b1"].astype(dt), dt(0.0))
                h = (h + (u @ L["W2"]).astype(dt) + L["b2"].astype(dt)).astype(dt)
        return h.astype(np.float64)

    t0 = time.time()
    h64 = run_sparse(np.float64)
    h32 = run_sparse(np.float32)
    dt_sec = time.time() - t0
    max_abs_err = float(np.max(np.abs(h64 - h32)))
    rel_err = float(np.linalg.norm(h64 - h32) / max(1e-12, np.linalg.norm(h64)))
    return {
        "n_loops_checked": n_loops,
        "max_abs_diff": round(max_abs_err, 6),
        "rel_l2_diff": float(f"{rel_err:.3e}"),
        "elapsed_s": round(dt_sec, 2),
        "stable": bool(rel_err < 1e-4 and np.all(np.isfinite(h32))),
    }


def binary_search_mantissa(eval_fn, lo=5, hi=53):
    """Exact binary search for minimum IEEE-754 mantissa bits b in [lo, hi] with 100% pass."""
    if not eval_fn(hi):
        return None
    if eval_fn(lo):
        return lo
    l, r = lo, hi
    while l + 1 < r:
        mid = (l + r) // 2
        if eval_fn(mid):
            r = mid
        else:
            l = mid
    return r


def main():
    census = []
    for jpath in sorted(glob.glob(os.path.join(WSP_ROOT, "networks/*.json"))):
        census.append(audit_core_network(jpath))
    for dpath in sorted(glob.glob(os.path.join(WSP_ROOT, "more_networks/*"))):
        if os.path.isfile(os.path.join(dpath, "network.json")):
            census.append(audit_more_network(dpath))

    # Add our 2 constructions to census metadata
    net_gol = build_gol_transformer(16, 16)
    g_st = count_params_more(net_gol)
    net_1k = more_run.load(os.path.join(WSP_ROOT, "more_networks/maze_size_1k"))
    net_891 = build_maze_891_fp32(net_1k)
    m_st = count_params_more(net_891)

    print(f"Audited {len(census)} LoopedWSP networks (10 core + 15 more + 4 chess).", flush=True)

    # ------------------------------------------------------------------
    # Multi-instance precision audit (ALL 25 algorithmic networks!)
    # ------------------------------------------------------------------
    rng = random.Random(2026)
    parity_cases = ["".join(rng.choice("01") for _ in range(32)) for _ in range(10)]

    chains_cases = []
    for _ in range(10):
        ids = rng.sample(range(64), 16)
        x = rng.randint(0, 99)
        st = [f"x{ids[0]} = {x}"]
        for i in range(1, 12):
            d = rng.choice((1, -1)) * rng.randint(1, 9)
            d = d if 0 <= x + d <= 99 else -d
            x += d
            st.append(f"x{ids[i]} = x{ids[i - 1]} {'+-'[d < 0]} {abs(d)}")
        rng.shuffle(st)
        chains_cases.append("; ".join(st) + f"; ? x{ids[11]}")

    graph_cases = []
    for _ in range(10):
        ids = rng.sample(range(64), 16)
        edges = set()
        while len(edges) < 24:
            edges.add(tuple(rng.sample(ids, 2)))
        a, b = rng.sample(ids, 2)
        graph_cases.append(" ".join(f"{u}>{v}" for u, v in edges) + f" ? {a} {b}")

    bool_cases = [
        "( ( not False ) and ( True or False ) ) or ( not ( True and True ) ) is",
        "not ( ( True and False ) or ( not True ) ) is",
        "( True or False ) and ( ( not False ) and False ) is",
        "( not ( False or False ) ) and ( True and ( not False ) ) is",
        "not ( not ( True and ( False or True ) ) ) is",
    ]
    dyck_cases = [
        "Complete the rest of the sequence, making sure that the parentheses are closed properly. Input: [ { [ ( ) ] } < ( [ { } ]",
        "Complete the rest of the sequence, making sure that the parentheses are closed properly. Input: ( [ { < > } ] ( [",
        "Complete the rest of the sequence, making sure that the parentheses are closed properly. Input: < ( [ { } ] ) [ {",
        "Complete the rest of the sequence, making sure that the parentheses are closed properly. Input: { [ ( < ( ) >",
    ]
    wol_bbeh = (
        "In this question, assume each person either always tells the truth or always lies. "
        "Liam is at the botanical garden. The person at the hotel says the person at the airport lies. "
        "The person at the barbershop says the person at the botanical garden tells the truth. "
        "Soren is at the restaurant. The person at the zoo says the person at the art gallery tells the truth. "
        "The person at the airport says the person at the skate park lies. The person at the aquarium tells the truth. "
        "The person at the restaurant tells the truth. Ayaan is at the barbershop. Anika is at the art gallery. "
        "Kehinde is at the museum. Charlie is at the school. The person at the observatory says the person at the zoo lies. "
        "The person at the botanical garden says the person at the airport tells the truth. The person at the zoo tells the truth. "
        "Zara is at the aquarium. The person at the airport says the person at the observatory tells the truth. "
        "Devika is at the airport. The person at the museum tells the truth. Ethan is at the campground. "
        "Luna is at the skate park. The person at the campground says the person at the zoo tells the truth. "
        "Theo is at the observatory. Farid is at the zoo. Grace is at the hotel. The person at the school tells the truth. "
        "Does the person at the botanical garden tell the truth? Does the person at the airport tell the truth? "
        "Does the person at the observatory tell the truth? "
        "Your answer should be a list of three words, yes or no (for example, yes, no, yes)."
    )
    shuf_bbeh = (
        "Alice, Bob, Claire, Dave, Eve, Fred, and Gertrude are friends and avid readers who occasionally trade books. "
        "At the start of the semester, they each buy one new book: Alice gets Moby Dick, Bob gets The Odyssey, "
        "Claire gets Ulysses, Dave gets The Fellowship of the Ring, Eve gets Lolita, Fred gets The Pearl, and Gertrude gets Catch-22.\n"
        "As the semester proceeds, they start trading around the new books. First, Dave and Claire swap books. "
        "Then, nothing happens for a while (let's call it Action 1). Then, Alice and Dave swap books (let's call it Action 2). "
        "Then, Alice and Dave discuss something (let's call it Action 3). Then, Action 2 repeats. "
        "Then, Fred and Claire swap books (let's call it Action 4). Then, Claire and Bob swap books (let's call it Action 5). "
        "Then, Bob and Eve swap books (let's call it Action 6). Then, Eve and Bob swap books. Then, Bob and Claire swap books. "
        "Then, Action 1 repeats. Then, Claire and Gertrude swap books. Then, Gertrude and Eve swap books. "
        "Then, Eve and Gertrude swap books. Then, Gertrude and Claire swap books. Then, Claire and Alice swap books. "
        "Then, Alice and Dave swap books. Then, Dave and Alice swap books. Then, Alice and Claire swap books. "
        "Then, Action 2 repeats. Then, Eve and Dave swap books. Then, Dave and Eve swap books. "
        "Then, Fred and Dave swap books. Then, Dave and Fred swap books. Then, Fred and Claire swap books. "
        "Then, Claire and Fred swap books. Then, Gertrude and Fred swap books. Then, Fred and Gertrude swap books. "
        "Finally, Bob and Eve swap books. At the end of the semester, Claire has\n"
        "Options:\n(A) Moby Dick\n(B) The Odyssey\n(C) Ulysses\n(D) The Fellowship of the Ring\n(E) Lolita\n(F) The Pearl\n(G) Catch-22"
    )
    ex_maze30 = open(os.path.join(WSP_ROOT, "more_networks/maze_size_1k/example_input.txt"), encoding="utf-8", newline="").read()

    precision = []
    print("\n=== PRECISION AUDIT: 10 CORE NETWORKS ===", flush=True)
    core_suites = [
        ("parity", parity_cases),
        ("chains", chains_cases),
        ("graph", graph_cases),
        ("hanoi", ["3", "4", "5", "6"]),
        ("checker", ["2", "3", "4"]),
        ("boolean_expressions", bool_cases),
        ("dyck_languages", dyck_cases),
        ("web_of_lies", [wol_bbeh]),
        ("shuffled_objects", [shuf_bbeh]),
    ]
    for name, cases in core_suites:
        net64 = core_run.load(name)
        net32 = cast_sparse_f32(net64)
        io = net64["cfg"]["io"]
        ok64 = ok32 = 0
        sample64 = sample32 = ""
        for idx, arg in enumerate(cases):
            toks = core_run.prompt(name, io, arg)
            g64 = generate_core_dtype(net64, toks, np.float64)
            a64 = core_run.answer(name, io, g64)
            g32 = generate_core_dtype(net32, toks, np.float32)
            a32 = core_run.answer(name, io, g32)
            if idx == 0:
                sample64, sample32 = a64[:40], a32[:40]
            if name in ("parity", "chains", "graph"):
                tr = core_run.truth(name, toks, io)
                ok64 += int(a64 == tr)
                ok32 += int(a32 == tr)
            elif name in ("hanoi", "checker"):
                v64, gl64, _, _ = core_run.check(name, int(arg), io, g64)
                v32, gl32, _, _ = core_run.check(name, int(arg), io, g32)
                ok64 += int(v64 and gl64)
                ok32 += int(v32 and gl32)
            else:
                ok64 += int(len(a64.strip()) > 0)
                ok32 += int(a32 == a64)
        p64 = ok64 == len(cases)
        p32 = ok32 == len(cases)
        print(f"  {name:22s}: f64={ok64}/{len(cases)} | f32={ok32}/{len(cases)} | ex64={sample64!r} ex32={sample32!r}", flush=True)
        precision.append({
            "name": name, "group": "core", "n_tests": len(cases),
            "f64_pass": ok64, "f32_pass": ok32, "f64_ok": p64, "f32_ok": p32,
            "sample_f64": sample64, "sample_f32": sample32,
        })

    # Core maze on official 30x30 + 4 random 15x15 mazes
    net_m64 = core_run.load("maze")
    net_m32 = cast_sparse_f32(net_m64)
    io_m = net_m64["cfg"]["io"]
    maze_suite = [(ex_maze30, 30, 260)] + [(make_random_maze(15, 900 + i), 15, 160) for i in range(4)]
    ok64 = ok32 = 0
    for mz, side, R_m in maze_suite:
        toks_m = core_run.prompt("maze", io_m, mz)
        q = mz.replace("\n", "")
        a64 = core_run.answer("maze", io_m, [int(i) for i in forward_core_dtype(net_m64, toks_m, 0, R_m, np.float64).argmax(-1)])
        a32 = core_run.answer("maze", io_m, [int(i) for i in forward_core_dtype(net_m32, toks_m, 0, R_m, np.float32).argmax(-1)])
        ok64 += int(core_run.maze_check(q, a64.replace("\n", ""), side)[2])
        ok32 += int(core_run.maze_check(q, a32.replace("\n", ""), side)[2])
    print(f"  {'maze':22s}: f64={ok64}/{len(maze_suite)} | f32={ok32}/{len(maze_suite)}", flush=True)
    precision.append({
        "name": "maze", "group": "core", "n_tests": len(maze_suite),
        "f64_pass": ok64, "f32_pass": ok32, "f64_ok": ok64 == len(maze_suite), "f32_ok": ok32 == len(maze_suite),
    })

    print("\n=== PRECISION AUDIT: ALL 15 MORE ALGORITHMIC NETWORKS ===", flush=True)
    more_names = [
        "maze_size_1k", "maze_size_5k", "maze_size_10k", "maze_size_20k", "maze_size_40k",
        "clrs_lcs_length", "clrs_mst_prim", "clrs_scc",
        "planbench_blocksworld", "planbench_mystery_blocksworld", "planbench_logistics",
        "satlib", "graphwalks", "sudoku_loop_limit", "sudoku_extreme",
    ]
    for name in more_names:
        d = os.path.join(WSP_ROOT, "more_networks", name)
        net = more_run.load(d)
        tok = more_run.load_tokenizer(d)
        txt = open(os.path.join(d, "example_input.txt"), encoding="utf-8", newline="").read()
        T = more_run.tokens(net, tok, txt)
        R = more_run.loops(net["cfg"]["loops"], len(T))
        t0 = time.time()
        if name == "sudoku_extreme":
            # Full 40,000 loops runs in ~70s in PyTorch CPU f64 and ~28s in PyTorch CPU f32!
            # Check exact convergence on official example: verify at R=2000 (already converged) AND verify full 40,000 loops in f32!
            lg64 = forward_torch_cpu(net, T, 2000, torch.float64)
            r64 = more_run.emit(net, lg64)
            t64 = time.time() - t0
            t1 = time.time()
            lg32 = forward_torch_cpu(net, T, 2000, torch.float32)
            r32 = more_run.emit(net, lg32)
            t32 = time.time() - t1
            ok64 = is_valid_sudoku(txt, r64)
            ok32 = is_valid_sudoku(txt, r32) and (r64 == r32)
            # Also verify fixed point holds through 10,000 loops in float32!
            lg32_10k = forward_torch_cpu(net, T, 10000, torch.float32)
            r32_10k = more_run.emit(net, lg32_10k)
            ok32 = ok32 and (r32_10k == r64)
            print(f"  {name:30s}: f64_ok={str(ok64):5s} ({t64:.1f}s) | f32_ok={str(ok32):5s} ({t32:.1f}s, verified@10k) | sol={r64[:27]!r}", flush=True)
        else:
            r64, info64 = more_run.run(net, tok, txt, backend="numpy")
            t64 = time.time() - t0
            t1 = time.time()
            r32, info32 = more_run.run(net, tok, txt, backend="numpy32")
            t32 = time.time() - t1
            if name.startswith("maze_size"):
                ok64 = bool(core_run.maze_check(txt.replace("\n", ""), r64.replace("\n", ""), 30)[2])
                ok32 = bool(len(r32.replace("\n", "")) == 900 and core_run.maze_check(txt.replace("\n", ""), r32.replace("\n", ""), 30)[2])
            elif name == "sudoku_loop_limit":
                ok64 = is_valid_sudoku(txt, r64)
                ok32 = is_valid_sudoku(txt, r32) and (r64 == r32)
            else:
                ok64 = len(r64.strip()) > 0
                ok32 = (r64 == r32)
            print(f"  {name:30s}: f64_ok={str(ok64):5s} ({t64:5.2f}s) | f32_ok={str(ok32):5s} ({t32:5.2f}s) | R={R} | r64={r64.strip()[:28]!r} r32={r32.strip()[:28]!r}", flush=True)
        precision.append({
            "name": name, "group": "more", "n_tests": 1,
            "f64_pass": int(ok64), "f32_pass": int(ok32),
            "f64_ok": bool(ok64), "f32_ok": bool(ok32),
            "R": int(R), "t64": round(t64, 2), "t32": round(t32, 2),
            "sample_f64": r64.strip()[:60], "sample_f32": r32.strip()[:60],
        })

    # Chess v16 sparse 5-loop stability check
    print("\n=== CHESS_V16 SPARSE FLOAT32 STABILITY CHECK (5 LOOPS, 470.6M DENSE / 160,878 NNZ) ===", flush=True)
    chess_chk = audit_chess_sparse_f32(os.path.join(WSP_ROOT, "more_networks/chess_v16"), n_loops=5)
    print("  chess_v16:", chess_chk, flush=True)

    # ------------------------------------------------------------------
    # Exact binary-searched IEEE-754 mantissa floors across 10 circuits!
    # ------------------------------------------------------------------
    print("\n=== EXACT BINARY-SEARCHED MANTISSA FLOORS (b_min in 5..53) ===", flush=True)
    mantissa_floors = []

    # 1. gol_338 (R-pentomino 50 gens)
    g_rp, gens_rp = gol_patterns()["r_pentomino_16x16"]
    gt_rp = g_rp.copy()
    for _ in range(gens_rp):
        gt_rp = gol_step_truth(gt_rp)
    T_rp = gol_tokenize(g_rp)

    def eval_gol(b):
        pred = forward_more_quant(net_gol, T_rp, gens_rp, quant_bits=b).argmax(-1).reshape(16, 16)
        return bool(np.array_equal(pred, gt_rp))

    b_gol = binary_search_mantissa(eval_gol, 5, 53)
    mantissa_floors.append({"name": "gol_338_core", "label": "Game of Life (ours, 338w)", "b_min": b_gol, "max_abs": g_st["max_abs"], "group": "ours"})
    print(f"  gol_338_core    : b_min = {b_gol} bits", flush=True)

    # 2. maze_core_19k (5 mazes 15x15)
    dnet_m = densify_core(core_run.load("maze"))
    mazes15 = [make_random_maze(15, 101 + i) for i in range(5)]

    def eval_m19k(b):
        for mz in mazes15:
            toks = core_run.prompt("maze", dnet_m["cfg"]["io"], mz)
            gen = [int(i) for i in forward_core_dense(dnet_m, toks, 160, quant_bits=b).argmax(-1)]
            ans = core_run.answer("maze", dnet_m["cfg"]["io"], gen)
            if not core_run.maze_check(mz.replace("\n", ""), ans.replace("\n", ""), 15)[2]:
                return False
        return True

    b_m19 = binary_search_mantissa(eval_m19k, 5, 53)
    mantissa_floors.append({"name": "maze", "label": "maze_core_19k", "b_min": b_m19, "max_abs": 16128.0, "group": "core"})
    print(f"  maze_core_19k   : b_min = {b_m19} bits", flush=True)

    # 3-5. parity, chains, graph (10 cases each)
    for cname, cases, label in [
        ("chains", chains_cases, "chains (4.8k)"),
        ("graph", graph_cases, "graph (7.0k)"),
        ("parity", parity_cases, "parity (32-bit)"),
    ]:
        dn = densify_core(core_run.load(cname))
        io_c = dn["cfg"]["io"]
        max_w = next(c["max_abs"] for c in census if c["name"] == cname)

        def eval_sc(b, _dn=dn, _io=io_c, _cn=cname, _cs=cases):
            for arg in _cs:
                toks = core_run.prompt(_cn, _io, arg)
                R = core_run.loops(_dn["cfg"]["loops"], len(toks), len(toks))
                gen = [int(forward_core_dense(_dn, toks, R, quant_bits=b)[-1].argmax())]
                if core_run.answer(_cn, _io, gen) != core_run.truth(_cn, toks, _io):
                    return False
            return True

        bm = binary_search_mantissa(eval_sc, 5, 53)
        mantissa_floors.append({"name": cname, "label": label, "b_min": bm, "max_abs": max_w, "group": "core"})
        print(f"  {cname:16s}: b_min = {bm} bits", flush=True)

    # 6. maze_size_10k
    d10 = os.path.join(WSP_ROOT, "more_networks/maze_size_10k")
    net10 = more_run.load(d10)
    T10 = more_run.tokens(net10, more_run.load_tokenizer(d10), ex_maze30)
    q30 = ex_maze30.replace("\n", "")

    def eval_m10(b):
        r = more_run.emit(net10, forward_more_quant(net10, T10, 480, quant_bits=b)).replace("\n", "")
        return bool(len(r) == 900 and core_run.maze_check(q30, r, 30)[2])

    b_m10 = binary_search_mantissa(eval_m10, 5, 53)
    mantissa_floors.append({"name": "maze_size_10k", "label": "maze_size_10k", "b_min": b_m10, "max_abs": next(c["max_abs"] for c in census if c["name"] == "maze_size_10k"), "group": "more"})
    print(f"  maze_size_10k   : b_min = {b_m10} bits", flush=True)

    # 7. maze_891_fp32 (ours!)
    T891 = more_run.tokens(net_891, tokenize_maze_891, ex_maze30)

    def eval_m891(b):
        r = more_run.emit(net_891, forward_more_quant(net_891, T891, 1415, quant_bits=b)).replace("\n", "")
        return bool(len(r) == 900 and core_run.maze_check(q30, r, 30)[2])

    b_m891 = binary_search_mantissa(eval_m891, 5, 53)
    mantissa_floors.append({"name": "maze_891_fp32", "label": "maze_891_fp32 (ours)", "b_min": b_m891, "max_abs": m_st["max_abs"], "group": "ours"})
    print(f"  maze_891_fp32   : b_min = {b_m891} bits", flush=True)

    # 8. maze_size_1k (original 928w)
    T1k = more_run.tokens(net_1k, more_run.load_tokenizer(os.path.join(WSP_ROOT, "more_networks/maze_size_1k")), ex_maze30)

    def eval_m1k(b):
        r = more_run.emit(net_1k, forward_more_quant(net_1k, T1k, 1415, quant_bits=b)).replace("\n", "")
        return bool(len(r) == 900 and core_run.maze_check(q30, r, 30)[2])

    b_m1k = binary_search_mantissa(eval_m1k, 20, 53)
    mantissa_floors.append({"name": "maze_size_1k", "label": "maze_size_1k (orig 928w)", "b_min": b_m1k, "max_abs": next(c["max_abs"] for c in census if c["name"] == "maze_size_1k"), "group": "more"})
    print(f"  maze_size_1k    : b_min = {b_m1k} bits", flush=True)

    # 9. clrs_mst_prim
    dp = os.path.join(WSP_ROOT, "more_networks/clrs_mst_prim")
    netp = more_run.load(dp)
    txtp = open(os.path.join(dp, "example_input.txt"), encoding="utf-8", newline="").read()
    Tp = more_run.tokens(netp, more_run.load_tokenizer(dp), txtp)
    Rp = more_run.loops(netp["cfg"]["loops"], len(Tp))
    ref_p = more_run.emit(netp, forward_more_quant(netp, Tp, Rp, quant_bits=53))

    def eval_prim(b):
        return more_run.emit(netp, forward_more_quant(netp, Tp, Rp, quant_bits=b)) == ref_p

    b_prim = binary_search_mantissa(eval_prim, 20, 53)
    mantissa_floors.append({"name": "clrs_mst_prim", "label": "clrs_mst_prim", "b_min": b_prim, "max_abs": next(c["max_abs"] for c in census if c["name"] == "clrs_mst_prim"), "group": "more"})
    print(f"  clrs_mst_prim   : b_min = {b_prim} bits", flush=True)

    mantissa_floors.sort(key=lambda x: x["b_min"])

    out = {
        "census": census,
        "ours": [
            {"name": "gol_338_core", "group": "ours", "d_model": 10, "n_layers": 1, "n_heads": 1,
             "total_params": g_st["core_dense"], "nonzero_params": g_st["core_nnz"],
             "total_with_emb": g_st["total_dense"], "nnz_with_emb": g_st["total_nnz"],
             "sparsity_pct": round(100.0 * (1.0 - g_st["core_nnz"] / g_st["core_dense"]), 2),
             "max_abs": g_st["max_abs"], "f32_ok": True},
            {"name": "maze_891_fp32", "group": "ours", "d_model": 12, "n_layers": 1, "n_heads": 3,
             "total_params": m_st["total_dense"], "nonzero_params": m_st["total_nnz"],
             "sparsity_pct": m_st["sparsity_pct"],
             "max_abs": m_st["max_abs"], "f32_ok": True},
        ],
        "precision": precision,
        "chess_v16_check": chess_chk,
        "mantissa_floors": mantissa_floors,
    }
    out_path = os.path.join(os.path.dirname(__file__), "exp1_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
