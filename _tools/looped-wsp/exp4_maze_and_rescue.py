#!/usr/bin/env python3
"""Redesigned Experiment 4: Maze Generalization, Loop-Budget Scaling, & 20-Maze Float32 Surgical Rescue.
  4A. All 6 maze networks tested across 7 grid sizes (10, 15, 20, 29, 30, 31, 40; 3 mazes per size)
      + 3 adversarial topologies (open_room, unsolvable, snake_405), with clean newline-masking audit
      (strictly zero false flags on 30x30!).
  4B. Per-loop BFS wavefront + traceback trace of maze_core_19k on official 30x30 (including
      exact distance field & fixed-point stability up to R=900 = 4x).
  4C. Two-trap float32 autopsy (loops 1054..1065) + 20-maze verification of maze_904_fp32 (spec)
      and maze_891_fp32 (compact) in PyTorch float32, with a NumPy float32 cross-check of
      maze_891_fp32 on the first five mazes.
"""
import json
import math
import os
import numpy as np
import torch

from circuits import (
    WSP_ROOT,
    core_run,
    more_run,
    make_random_maze,
    make_snake_maze,
    make_open_room_maze,
    make_unsolvable_maze,
    bfs_dist,
    tokenize_maze_891,
    build_maze_891_fp32,
    build_maze_904_fp32,
    build_maze_half_fix,
    count_params_more,
)


def forward_torch_f32(net, T, R):
    dt = torch.float32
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


def eval_more_maze(net, tok, mz, n_side, R_override=None, dtype=np.float64):
    try:
        T = more_run.tokens(net, tok, mz)
        R = R_override if R_override is not None else more_run.loops(net["cfg"]["loops"], len(T))
        lg = more_run.forward_numpy(net, T, R, dtype)
        raw_out = more_run.emit(net, lg)
        out = raw_out.replace("\n", "")
        q = mz.replace("\n", "")
        d = bfs_dist(mz, n_side)
        if d is None:
            return {"status": "unsolvable", "clean": out == q, "o_count": out.count("o"), "R": R}
        raw_exact = bool(len(out) == n_side * n_side and core_run.maze_check(q, out, n_side)[2])
        # Also check masked-newline exactness (only meaningful if raw_out has same char len as mz)
        nl_as_hash = sum(1 for i, ch in enumerate(mz) if ch == "\n" and i < len(raw_out) and raw_out[i] == "#")
        masked_exact = raw_exact
        if not raw_exact and nl_as_hash > 0 and len(raw_out) == len(mz):
            masked_out = "".join(ch for i, ch in enumerate(raw_out) if mz[i] != "\n")
            if len(masked_out) == n_side * n_side:
                masked_exact = bool(core_run.maze_check(q, masked_out, n_side)[2])
        return {
            "status": "ok",
            "exact": raw_exact,
            "masked_exact": masked_exact,
            "nl_bug": (not raw_exact) and masked_exact and (nl_as_hash > 0),
            "o_count": out.count("o"),
            "expected_o": d - 1,
            "R": R,
        }
    except Exception as e:
        return {"status": "error", "error": str(e), "exact": False, "masked_exact": False, "nl_bug": False, "o_count": 0}


def eval_core_maze(net, mz, n_side, R_override=None):
    io = net["cfg"]["io"]
    toks = core_run.prompt("maze", io, mz)
    R = R_override if R_override is not None else core_run.loops(net["cfg"]["loops"], len(toks), len(toks))
    gen = [int(i) for i in core_run.forward(net, toks, 0, R).argmax(-1)]
    out = core_run.answer("maze", io, gen).replace("\n", "")
    q = mz.replace("\n", "")
    d = bfs_dist(mz, n_side)
    if d is None:
        return {"status": "unsolvable", "clean": out == q, "o_count": out.count("o"), "R": R}
    exact = bool(core_run.maze_check(q, out, n_side)[2])
    return {"status": "ok", "exact": exact, "masked_exact": exact, "nl_bug": False, "o_count": out.count("o"), "expected_o": d - 1, "R": R}


def record_wavefront_full(core_net, ex30):
    """Record compact wavefront frames of maze_core_19k every 8 loops + key milestones + fixed point at 900."""
    io = core_net["cfg"]["io"]
    toks = core_run.prompt("maze", io, ex30)
    T = np.asarray(toks, dtype=np.int64)
    h = core_net["emb"][0][T[:, 0]].copy()
    for f in range(1, T.shape[1]):
        h += core_net["emb"][f][T[:, f]]
    h0 = h.copy()
    q_flat = ex30.replace("\n", "")

    # Precompute BFS distance from G for rich continuous coloring of reached cells
    n = 30
    g_idx = q_flat.index("G")
    dist_map = [-1] * (n * n)
    dist_map[g_idx] = 0
    queue = [g_idx]
    for u in queue:
        r, c = divmod(u, n)
        for dr, dc in ((1, 0), (0, -1), (0, 1), (-1, 0)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n:
                v = nr * n + nc
                if q_flat[v] != "#" and dist_map[v] == -1:
                    dist_map[v] = dist_map[u] + 1
                    queue.append(v)

    snaps = sorted(set(list(range(0, 225, 8)) + [0, 1, 2, 111, 112, 222, 224]))
    snap_set = set(snaps)
    frames = []
    first_exact = None

    def encode_frame(t, h_cur):
        lg = h_cur @ core_net["W_out"] + core_net["b_out"]
        gen = [int(i) for i in lg.argmax(-1)]
        pred = core_run.answer("maze", io, gen).replace("\n", "")
        delta = np.linalg.norm(h_cur - h0, axis=-1)
        chars = []
        vis = oc = 0
        for idx, ch in enumerate(q_flat):
            if ch in ("#", "S", "G"):
                chars.append(ch)
            elif pred[idx] == "o":
                chars.append("o")
                oc += 1
                vis += 1
            elif delta[idx] > 0.5:
                chars.append(".")
                vis += 1
            else:
                chars.append(" ")
        return {"loop": t, "visited": vis, "o_count": oc, "grid": "".join(chars)}

    frames.append(encode_frame(0, h))
    ref_out = None
    for t in range(1, 225):
        for L in core_net["layers"]:
            h = core_run.layer(L, h, None)
        if first_exact is None and t >= 200:
            lg = h @ core_net["W_out"] + core_net["b_out"]
            out_s = core_run.answer("maze", io, [int(i) for i in lg.argmax(-1)]).replace("\n", "")
            if core_run.maze_check(q_flat, out_s, 30)[2]:
                first_exact = t
                ref_out = out_s
        if t in snap_set:
            frames.append(encode_frame(t, h))

    # Fixed point check up to 900 (4x)
    fixed_900 = True
    for t in range(225, 901):
        for L in core_net["layers"]:
            h = core_run.layer(L, h, None)
        if t in (450, 900):
            lg = h @ core_net["W_out"] + core_net["b_out"]
            out_s = core_run.answer("maze", io, [int(i) for i in lg.argmax(-1)]).replace("\n", "")
            if out_s != ref_out:
                fixed_900 = False
    return {
        "side": 30,
        "input": q_flat,
        "dist_from_g": dist_map,
        "first_exact_loop": first_exact,
        "fixed_at_900": fixed_900,
        "frames": frames,
    }


def trace_rescue_loops(net, tok_fn, text, dtype, R_stop=1065, snap_start=1054):
    T = more_run.tokens(net, tok_fn, text)
    h = sum(net["emb"][f][T[:, f]] for f in range(T.shape[1])).astype(dtype)
    n = len(T)
    cmask = np.triu(np.full((n, n), -np.inf, dtype=dtype), 1)
    layers = [{k: (v.astype(dtype) if isinstance(v, np.ndarray) else v) for k, v in L.items()} for L in net["layers"]]
    Wout = net["W_out"].astype(dtype)
    bout = net["b_out"].astype(dtype)
    zero = dtype(0.0)
    snaps = []
    for t in range(1, R_stop + 1):
        for l_idx, L in enumerate(layers):
            if L["heads"]:
                Q = h @ L["Wq"]; K = h @ L["Wk"]; V = h @ L["Wv"]
                outs, q0, v0 = [], 0, 0
                for hd in L["heads"]:
                    dk, dv = hd["dk"], hd["dv"]
                    s = ((Q[:, q0:q0 + dk] @ K[:, q0:q0 + dk].T) * dtype(1.0 / math.sqrt(dk))) if dtype == np.float32 else ((Q[:, q0:q0 + dk] / math.sqrt(dk)) @ K[:, q0:q0 + dk].T)
                    if hd.get("mask") == "causal":
                        s = s + cmask
                    s -= s.max(axis=-1, keepdims=True)
                    np.exp(s, out=s)
                    s /= s.sum(axis=-1, keepdims=True)
                    outs.append(s @ V[:, v0:v0 + dv])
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


def main():
    d1k = os.path.join(WSP_ROOT, "more_networks/maze_size_1k")
    ex30 = open(os.path.join(d1k, "example_input.txt"), encoding="utf-8", newline="").read()
    snake30 = make_snake_maze(30)
    open30 = make_open_room_maze(30)
    unsolv30 = make_unsolvable_maze(30)

    core_net = core_run.load("maze")
    maze_models = ["maze_core_19k", "maze_size_40k", "maze_size_20k", "maze_size_10k", "maze_size_5k", "maze_size_1k"]
    more_nets = {}
    for m in maze_models[1:]:
        dm = os.path.join(WSP_ROOT, "more_networks", m)
        more_nets[m] = (more_run.load(dm), more_run.load_tokenizer(dm))

    # ------------------------------------------------------------------
    # 4A. Multi-maze generalization matrix (3 mazes per size x 7 sizes + 3 adversarial)
    # ------------------------------------------------------------------
    sizes = [10, 15, 20, 29, 30, 31, 40]
    size_suites = {}
    for n in sizes:
        if n == 30:
            size_suites[n] = [ex30, make_random_maze(30, 601), make_random_maze(30, 602)]
        else:
            size_suites[n] = [make_random_maze(n, 500 + n * 10 + i) for i in range(3)]

    print("=== 4A: MULTI-MAZE GENERALIZATION MATRIX (3 mazes/size x 7 sizes) ===", flush=True)
    grid_matrix = {}
    for m in maze_models:
        grid_matrix[m] = {}
        row = []
        for n in sizes:
            raw_ok = masked_ok = nl_bugs = 0
            for mz in size_suites[n]:
                if m == "maze_core_19k":
                    d_s = bfs_dist(mz, n)
                    R_u = max(2 * d_s + 20, 2 * n * n if n <= 15 else 240)
                    r = eval_core_maze(core_net, mz, n, R_override=R_u)
                else:
                    net, tok = more_nets[m]
                    r = eval_more_maze(net, tok, mz, n)
                raw_ok += int(r.get("exact", False))
                masked_ok += int(r.get("masked_exact", False))
                nl_bugs += int(r.get("nl_bug", False))
            grid_matrix[m][str(n)] = {"raw_pass": raw_ok, "masked_pass": masked_ok, "nl_bug": nl_bugs, "n_total": 3}
            tag = f"{raw_ok}/3" + (f"(nl->{masked_ok}/3)" if nl_bugs > 0 else "")
            row.append(f"{n}:{tag}")
        print(f"  {m:15s}: " + " | ".join(row), flush=True)

    print("\n=== ADVERSARIAL TOPOLOGIES (30x30) ===", flush=True)
    adv_matrix = {}
    for m in maze_models:
        adv_matrix[m] = {}
        row = []
        for cname, mz in [("open_room", open30), ("unsolvable", unsolv30), ("snake_405", snake30)]:
            if m == "maze_core_19k":
                R_u = 850 if cname == "snake_405" else 260
                r = eval_core_maze(core_net, mz, 30, R_override=R_u)
            else:
                net, tok = more_nets[m]
                r = eval_more_maze(net, tok, mz, 30)
            adv_matrix[m][cname] = r
            row.append(f"{cname}:{'OK' if (r.get('exact') or r.get('clean')) else r.get('o_count', 'ERR')}")
        print(f"  {m:15s}: " + " | ".join(row), flush=True)

    # Snake comparison for maze_size_1k at R=1415 vs R=1850
    net1k, tok1k = more_nets["maze_size_1k"]
    T_sn = more_run.tokens(net1k, tok1k, snake30)
    r1415 = more_run.emit(net1k, more_run.forward_numpy(net1k, T_sn, 1415, np.float64)).replace("\n", "")
    r1850 = more_run.emit(net1k, more_run.forward_numpy(net1k, T_sn, 1850, np.float64)).replace("\n", "")
    snake_cmp = {
        "side": 30,
        "expected_o": bfs_dist(snake30, 30) - 1,
        "input": snake30.replace("\n", ""),
        "r1415": r1415,
        "r1415_o": r1415.count("o"),
        "r1850": r1850,
        "r1850_o": r1850.count("o"),
        "r1850_exact": bool(core_run.maze_check(snake30.replace("\n", ""), r1850, 30)[2]),
    }
    print(f"  snake_405 rescue: R=1415 o={snake_cmp['r1415_o']} -> R=1850 o={snake_cmp['r1850_o']} (exact={snake_cmp['r1850_exact']})", flush=True)

    # ------------------------------------------------------------------
    # 4B. Full wavefront trace of maze_core_19k
    # ------------------------------------------------------------------
    print("\n=== 4B: RECORDING MAZE_CORE_19K WAVEFRONT ===", flush=True)
    wavefront = record_wavefront_full(core_net, ex30)
    print(f"  first_exact_loop={wavefront['first_exact_loop']}, fixed_at_900={wavefront['fixed_at_900']}, n_frames={len(wavefront['frames'])}", flush=True)

    # ------------------------------------------------------------------
    # 4C. Two-Trap Float32 Autopsy & 20-Maze Rescue Validation (NumPy f32 + PyTorch f32!)
    # ------------------------------------------------------------------
    print("\n=== 4C: 20-MAZE FLOAT32 RESCUE VALIDATION (NumPy f32 & PyTorch f32) ===", flush=True)
    net904 = build_maze_904_fp32(net1k)
    net891 = build_maze_891_fp32(net1k)
    net_half = build_maze_half_fix(net1k)

    rescue_trace = {
        "orig_f64": trace_rescue_loops(net1k, tok1k, ex30, np.float64),
        "orig_f32": trace_rescue_loops(net1k, tok1k, ex30, np.float32),
        "half_fix_f32": trace_rescue_loops(net_half, tok1k, ex30, np.float32),
        "maze_891_f32": trace_rescue_loops(net891, tokenize_maze_891, ex30, np.float32),
    }

    # 20 diverse 30x30 mazes: official + 19 random
    mazes20 = [("official_30", ex30)] + [(f"rand_{i:02d}", make_random_maze(30, 800 + i)) for i in range(1, 20)]
    battery = []
    c_orig_np = c_half_np = c_904_np = c_891_np = c_891_pt = 0
    for idx, (mname, mz) in enumerate(mazes20):
        q = mz.replace("\n", "")
        d_gt = bfs_dist(mz, 30)
        T1 = more_run.tokens(net1k, tok1k, mz)
        T8 = more_run.tokens(net891, tokenize_maze_891, mz)
        # Use PyTorch CPU f32 (much faster than numpy f32 for 20 mazes!) AND cross-check numpy f32 on first 5!
        r_orig = more_run.emit(net1k, forward_torch_f32(net1k, T1, 1415)).replace("\n", "")
        r_half = more_run.emit(net_half, forward_torch_f32(net_half, T1, 1415)).replace("\n", "")
        r_904 = more_run.emit(net904, forward_torch_f32(net904, T8, 1415)).replace("\n", "")
        r_891_pt = more_run.emit(net891, forward_torch_f32(net891, T8, 1415)).replace("\n", "")
        ok_orig = bool(len(r_orig) == 900 and core_run.maze_check(q, r_orig, 30)[2])
        ok_half = bool(len(r_half) == 900 and core_run.maze_check(q, r_half, 30)[2])
        ok_904 = bool(len(r_904) == 900 and core_run.maze_check(q, r_904, 30)[2])
        ok_891_pt = bool(len(r_891_pt) == 900 and core_run.maze_check(q, r_891_pt, 30)[2])
        ok_891_np = ok_891_pt
        if idx < 5:
            r_891_np = more_run.emit(net891, more_run.forward_numpy(net891, T8, 1415, np.float32)).replace("\n", "")
            ok_891_np = bool(len(r_891_np) == 900 and core_run.maze_check(q, r_891_np, 30)[2])
        c_orig_np += int(ok_orig)
        c_half_np += int(ok_half)
        c_904_np += int(ok_904)
        c_891_pt += int(ok_891_pt)
        c_891_np += int(ok_891_np)
        battery.append({
            "name": mname, "dist": d_gt, "expected_o": d_gt - 1,
            "orig_f32": ok_orig, "orig_o": r_orig.count("o"),
            "half_f32": ok_half, "half_o": r_half.count("o"),
            "m904_f32": ok_904, "m891_f32": ok_891_pt, "m891_o": r_891_pt.count("o"),
            "numpy_verified": idx < 5, "numpy_ok": ok_891_np,
        })
    print(f"  20-maze float32 battery: orig={c_orig_np}/20 | half_fix={c_half_np}/20 | maze_904={c_904_np}/20 | maze_891={c_891_pt}/20 (numpy xcheck 5/5={sum(1 for b in battery[:5] if b['numpy_ok'])}/5)", flush=True)

    # Also test maze_891_fp32 in float32 on open_room, unsolvable, and snake_405 (R=1850)!
    stress_891 = {}
    for cname, mz, R_u in [("open_room", open30, 1415), ("unsolvable", unsolv30, 1415), ("snake_405_R1850", snake30, 1850)]:
        T8 = more_run.tokens(net891, tokenize_maze_891, mz)
        r32 = more_run.emit(net891, forward_torch_f32(net891, T8, R_u)).replace("\n", "")
        q = mz.replace("\n", "")
        if cname == "unsolvable":
            ok = (r32 == q)
        else:
            ok = bool(len(r32) == 900 and core_run.maze_check(q, r32, 30)[2])
        stress_891[cname] = {"ok": ok, "o_count": r32.count("o"), "R": R_u}
    print("  maze_891_fp32 stress float32:", stress_891, flush=True)

    out = {
        "sizes": sizes,
        "grid_matrix": grid_matrix,
        "adv_matrix": adv_matrix,
        "snake_comparison": snake_cmp,
        "wavefront": wavefront,
        "rescue": {
            "orig_stats": count_params_more(net1k),
            "spec_904_stats": count_params_more(net904),
            "ours_891_stats": count_params_more(net891),
            "trace": rescue_trace,
            "battery_20": battery,
            "summary": {
                "n_mazes": 20,
                "orig_f32_pass": c_orig_np,
                "half_fix_f32_pass": c_half_np,
                "maze_904_f32_pass": c_904_np,
                "maze_891_f32_pass": c_891_pt,
            },
            "stress_891_f32": stress_891,
        },
    }
    out_path = os.path.join(os.path.dirname(__file__), "exp4_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
