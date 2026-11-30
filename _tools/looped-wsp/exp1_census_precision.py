#!/usr/bin/env python3
"""Experiment 1: Full 25-network weight-space census + float64 vs float32 precision audit."""
import copy
import glob
import json
import math
import os
import sys
import time
import numpy as np

WSP_ROOT = "/tmp/LoopedWSP/weights"
sys.path.insert(0, WSP_ROOT)
sys.path.insert(0, os.path.join(WSP_ROOT, "more_networks", "runner"))
import run as core_run
import looped as more_run


def audit_core_network(jpath):
    name = os.path.basename(jpath)[:-5]
    cfg = json.load(open(jpath))
    z = np.load(jpath[:-5] + ".npz")
    keys = sorted({k.rsplit(".", 1)[0] for k in z.files if k.endswith(".shape")})
    tot = 0
    nnz = 0
    emb_tot = 0
    emb_nnz = 0
    vals = []
    for k in keys:
        sh = tuple(int(s) for s in z[k + ".shape"])
        sz = math.prod(sh)
        v = z[k + ".val"]
        nz_v = v[v != 0]
        tot += sz
        nnz += len(nz_v)
        if k.startswith("emb."):
            emb_tot += sz
            emb_nnz += len(nz_v)
        if len(nz_v):
            vals.append(nz_v)
    allv = np.concatenate(vals) if vals else np.array([0.0])
    clean_v = allv[np.abs(allv) > 1e-12]
    n_heads = sum(len(L) for L in cfg["layers"])
    return {
        "name": name,
        "group": "core",
        "d_model": cfg["d_model"],
        "n_layers": len(cfg["layers"]),
        "n_heads": n_heads,
        "total_params": int(tot),
        "nonzero_params": int(nnz),
        "emb_params": int(emb_tot),
        "emb_nonzero": int(emb_nnz),
        "sparsity_pct": round(100.0 * (1.0 - nnz / tot), 2),
        "unique_vals": int(len(np.unique(np.round(allv, 10)))),
        "max_abs": float(np.max(np.abs(allv))),
        "min_abs": float(np.min(np.abs(allv))),
        "min_abs_clean": float(np.min(np.abs(clean_v))) if len(clean_v) else 0.0,
        "dynamic_range_clean": float(np.max(np.abs(clean_v)) / np.min(np.abs(clean_v))) if len(clean_v) else 0.0,
        "mask": cfg["mask"],
        "loops": cfg["loops"],
    }


def audit_more_network(dpath):
    name = os.path.basename(dpath)
    cfg = json.load(open(os.path.join(dpath, "network.json")))
    z = np.load(os.path.join(dpath, "weights.npz"))
    tot = 0
    nnz = 0
    emb_tot = 0
    emb_nnz = 0
    vals = []
    seen = set()
    for k in z.files:
        if k.endswith(".shape"):
            basek = k[:-6]
            if basek in seen:
                continue
            seen.add(basek)
            sh = tuple(int(s) for s in z[k])
            sz = math.prod(sh)
            v = z[basek + ".val"]
            nz_v = v[v != 0]
            tot += sz
            nnz += len(nz_v)
            if basek.startswith("emb."):
                emb_tot += sz
                emb_nnz += len(nz_v)
            if len(nz_v):
                vals.append(nz_v)
        elif "." not in k or k.rsplit(".", 1)[1] not in ("idx", "val", "shape"):
            if k in seen:
                continue
            seen.add(k)
            a = z[k]
            sz = a.size
            nz_v = a[a != 0]
            tot += sz
            nnz += len(nz_v)
            if k.startswith("emb."):
                emb_tot += sz
                emb_nnz += len(nz_v)
            if len(nz_v):
                vals.append(nz_v)
    allv = np.concatenate(vals) if vals else np.array([0.0])
    clean_v = allv[np.abs(allv) > 1e-12]
    n_heads = sum(len(L["heads"]) for L in cfg["layers"])
    return {
        "name": name,
        "group": "more",
        "d_model": cfg["d_model"],
        "n_layers": len(cfg["layers"]),
        "n_heads": n_heads,
        "total_params": int(tot),
        "nonzero_params": int(nnz),
        "emb_params": int(emb_tot),
        "emb_nonzero": int(emb_nnz),
        "sparsity_pct": round(100.0 * (1.0 - nnz / tot), 2),
        "unique_vals": int(len(np.unique(np.round(allv, 10)))),
        "max_abs": float(np.max(np.abs(allv))),
        "min_abs": float(np.min(np.abs(allv))),
        "min_abs_clean": float(np.min(np.abs(clean_v))) if len(clean_v) else 0.0,
        "dynamic_range_clean": float(np.max(np.abs(clean_v)) / np.min(np.abs(clean_v))) if len(clean_v) else 0.0,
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


def test_precision():
    results = []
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
    core_tests = [
        ("parity", "10110101100111010010110101110010"),
        ("chains", "x3 = 7; x5 = x3 + 4; x9 = x5 - 2; x12 = x9 + 8; x1 = x12 - 5; x20 = x1 + 9; ? x20"),
        ("graph", "0>1 1>2 2>3 3>4 4>5 5>6 0>7 7>8 8>5 9>0 ? 0 6"),
        ("hanoi", "6"),
        ("checker", "4"),
        ("boolean_expressions", "( ( not False ) and ( True or False ) ) or ( not ( True and True ) ) is"),
        ("dyck_languages", "Complete the rest of the sequence, making sure that the parentheses are closed properly. Input: [ { [ ( ) ] } < ( [ { } ]"),
        ("web_of_lies", wol_bbeh),
        ("shuffled_objects", shuf_bbeh),
    ]
    ex_maze30 = open(os.path.join(WSP_ROOT, "more_networks/maze_size_1k/example_input.txt"), encoding="utf-8", newline="").read()

    print("=== PRECISION AUDIT: CORE NETWORKS ===", flush=True)
    for name, arg in core_tests:
        net64 = core_run.load(name)
        net32 = cast_sparse_f32(net64)
        io = net64["cfg"]["io"]
        toks = core_run.prompt(name, io, arg)
        t0 = time.time()
        g64 = generate_core_dtype(net64, toks, np.float64)
        a64 = core_run.answer(name, io, g64)
        t64 = time.time() - t0
        t0 = time.time()
        g32 = generate_core_dtype(net32, toks, np.float32)
        a32 = core_run.answer(name, io, g32)
        t32 = time.time() - t0
        match = (a64 == a32)
        ok64 = True
        if name in ("parity", "chains", "graph"):
            ok64 = (a64 == core_run.truth(name, toks, io))
            ok32 = (a32 == core_run.truth(name, toks, io))
        elif name in ("hanoi", "checker"):
            v64, gl64, _, _ = core_run.check(name, int(arg), io, g64)
            v32, gl32, _, _ = core_run.check(name, int(arg), io, g32)
            ok64, ok32 = (v64 and gl64), (v32 and gl32)
        else:
            ok32 = match
        print(f"  {name:22s}: f64_ok={str(ok64):5s} ({t64:.2f}s) | f32_ok={str(ok32):5s} ({t32:.2f}s) | match={match} | a64={a64[:35]!r} a32={a32[:35]!r}", flush=True)
        results.append({"name": name, "group": "core", "f64_ok": bool(ok64), "f32_ok": bool(ok32), "match": bool(match), "t64": round(t64, 3), "t32": round(t32, 3)})

    # Core maze on 30x30 official example (R=300 covers path=111 cleanly; also test R=1800)
    net_m64 = core_run.load("maze")
    net_m32 = cast_sparse_f32(net_m64)
    io_m = net_m64["cfg"]["io"]
    toks_m = core_run.prompt("maze", io_m, ex_maze30)
    q30 = ex_maze30.replace("\n", "")
    R_m = 300
    t0 = time.time()
    g64 = [int(i) for i in forward_core_dtype(net_m64, toks_m, 0, R_m, np.float64).argmax(-1)]
    t64 = time.time() - t0
    a64 = core_run.answer("maze", io_m, g64)
    v64, s64, sm64 = core_run.maze_check(q30, a64.replace("\n", ""), 30)
    t0 = time.time()
    g32 = [int(i) for i in forward_core_dtype(net_m32, toks_m, 0, R_m, np.float32).argmax(-1)]
    t32 = time.time() - t0
    a32 = core_run.answer("maze", io_m, g32)
    v32, s32, sm32 = core_run.maze_check(q30, a32.replace("\n", ""), 30)
    print(f"  {'maze (30x30, R=300)':22s}: f64_ok={str(sm64):5s} ({t64:.2f}s) | f32_ok={str(sm32):5s} ({t32:.2f}s) | match={a64==a32} | o64={a64.count('o')} o32={a32.count('o')}", flush=True)
    results.append({"name": "maze", "group": "core", "f64_ok": bool(sm64), "f32_ok": bool(sm32), "match": bool(a64 == a32), "t64": round(t64, 3), "t32": round(t32, 3)})

    print("\n=== PRECISION AUDIT: MORE NETWORKS ===", flush=True)
    more_names = [
        "maze_size_1k", "maze_size_5k", "maze_size_10k", "maze_size_20k", "maze_size_40k",
        "clrs_lcs_length", "clrs_mst_prim", "clrs_scc",
        "planbench_blocksworld", "planbench_mystery_blocksworld", "planbench_logistics",
        "satlib", "graphwalks", "sudoku_loop_limit",
    ]
    for name in more_names:
        d = os.path.join(WSP_ROOT, "more_networks", name)
        net = more_run.load(d)
        tok = more_run.load_tokenizer(d)
        txt = open(os.path.join(d, "example_input.txt"), encoding="utf-8", newline="").read()
        t0 = time.time()
        r64, info64 = more_run.run(net, tok, txt, backend="numpy")
        t64 = time.time() - t0
        t0 = time.time()
        r32, info32 = more_run.run(net, tok, txt, backend="numpy32")
        t32 = time.time() - t0
        match = (r64 == r32)
        if name.startswith("maze_size"):
            v64, s64, ok64 = core_run.maze_check(txt.replace("\n", ""), r64.replace("\n", ""), 30)
            v32, s32, ok32 = core_run.maze_check(txt.replace("\n", ""), r32.replace("\n", ""), 30) if len(r32.replace("\n", "")) == 900 else (False, False, False)
        else:
            ok64 = len(r64.strip()) > 0
            ok32 = match
        print(f"  {name:30s}: f64_ok={str(ok64):5s} ({t64:5.2f}s) | f32_ok={str(ok32):5s} ({t32:5.2f}s) | match={match} | R={info64['R']} | r64={r64.strip()[:30]!r} | r32={r32.strip()[:30]!r}", flush=True)
        results.append({
            "name": name, "group": "more", "f64_ok": bool(ok64), "f32_ok": bool(ok32),
            "match": bool(match), "R": info64["R"], "flops": info64["flops"],
            "t64": round(t64, 3), "t32": round(t32, 3),
            "sample_f64": r64.strip()[:80], "sample_f32": r32.strip()[:80],
        })
    return results


def main():
    census = []
    for jpath in sorted(glob.glob(os.path.join(WSP_ROOT, "networks/*.json"))):
        census.append(audit_core_network(jpath))
    for dpath in sorted(glob.glob(os.path.join(WSP_ROOT, "more_networks/*"))):
        if os.path.isfile(os.path.join(dpath, "network.json")):
            census.append(audit_more_network(dpath))

    precision = test_precision()
    out = {"census": census, "precision": precision}
    out_path = os.path.join(os.path.dirname(__file__), "exp1_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
