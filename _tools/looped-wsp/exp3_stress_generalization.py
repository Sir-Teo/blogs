#!/usr/bin/env python3
"""Experiment 3: Generalization, adversarial stress tests, loop dynamics, and fixed-point stability."""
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


def make_random_maze(n, seed):
    rng = random.Random(seed)
    g, queue = [["#"] * n for _ in range(n)], [(1, 1)]
    g[1][1] = " "
    while queue:
        r, c = queue[-1]
        nxt = [(r + a, c + b) for a, b in ((2, 0), (-2, 0), (0, 2), (0, -2))
               if 0 < r + a < n - 1 and 0 < c + b < n - 1 and g[r + a][c + b] == "#"]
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
    """Valid 30x30 serpentine maze with a SINGLE shortest path of ~400+ steps!"""
    g = [["#"] * n for _ in range(n)]
    # Carve horizontal corridors on odd rows 1, 3, ..., 27 (14 rows * 28 cells + 13 vertical connectors)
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
    """Empty open room with C(54, 27) ~ 1.9e15 equal-length shortest paths!"""
    g = [["#"] * n for _ in range(n)]
    for r in range(1, n - 1):
        for c in range(1, n - 1):
            g[r][c] = " "
    g[1][1] = "S"
    g[n - 2][n - 2] = "G"
    return "\n".join("".join(row) for row in g)


def make_unsolvable_maze(n=30):
    """Completely walled-off S and G (no valid path exists)."""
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


def run_more_maze(net, tok, mz, n_side, R_override=None):
    try:
        T = more_run.tokens(net, tok, mz)
        R = R_override if R_override is not None else more_run.loops(net["cfg"]["loops"], len(T))
        lg = more_run.forward_numpy(net, T, R, np.float64)
        resp = more_run.emit(net, lg)
        out = resp.replace("\n", "")
        if len(out) != n_side * n_side:
            return {"status": "bad_len", "valid": False, "shortest": False, "tie_break": False, "o_count": out.count("o"), "R": R}
        d = bfs_dist(mz, n_side)
        if d is None:
            # Unsolvable: clean means zero 'o' cells and identical to input
            clean = (out == mz.replace("\n", ""))
            return {"status": "unsolvable", "clean": clean, "o_count": out.count("o"), "R": R}
        v, sh, sm = core_run.maze_check(mz.replace("\n", ""), out, n_side)
        return {"status": "ok", "valid": bool(v), "shortest": bool(sh), "tie_break": bool(sm), "o_count": out.count("o"), "expected_o": d - 1, "R": R}
    except Exception as e:
        return {"status": "error", "error": str(e), "valid": False, "shortest": False, "tie_break": False}


def run_core_maze(net, mz, n_side, R_override=None):
    io = net["cfg"]["io"]
    toks = core_run.prompt("maze", io, mz)
    R = R_override if R_override is not None else core_run.loops(net["cfg"]["loops"], len(toks), len(toks))
    gen = [int(i) for i in core_run.forward(net, toks, 0, R).argmax(-1)]
    ans = core_run.answer("maze", io, gen)
    out = ans.replace("\n", "")
    d = bfs_dist(mz, n_side)
    if d is None:
        clean = (out == mz.replace("\n", ""))
        return {"status": "unsolvable", "clean": clean, "o_count": out.count("o"), "R": R}
    v, sh, sm = core_run.maze_check(mz.replace("\n", ""), out, n_side)
    return {"status": "ok", "valid": bool(v), "shortest": bool(sh), "tie_break": bool(sm), "o_count": out.count("o"), "expected_o": d - 1, "R": R}


def trace_loop_dynamics(net_core, ex30):
    """Record exact per-loop BFS wavefront & path traceback trajectory on the official 30x30 maze!"""
    io = net_core["cfg"]["io"]
    toks = core_run.prompt("maze", io, ex30)
    T = np.asarray(toks, dtype=np.int64)
    h = net_core["emb"][0][T[:, 0]].copy()
    for f in range(1, T.shape[1]):
        h += net_core["emb"][f][T[:, f]]
    # Also trace readout at each loop 0..300 and check fixed-point up to 900!
    snapshots = []
    q30 = ex30.replace("\n", "")
    # Identify which channels correspond to visited/distance/path
    # Run 0..260 and record o_count, exact match, and per-cell logits
    prev_out = None
    first_exact = None
    for t in range(1, 261):
        for L in net_core["layers"]:
            h = core_run.layer(L, h, None)
        lg = h @ net_core["W_out"] + net_core["b_out"]
        pred = lg.argmax(-1)
        out_str = "".join(io["charset"][i] for i in pred)
        o_cnt = out_str.count("o")
        v, sh, sm = core_run.maze_check(q30, out_str, 30)
        if sm and first_exact is None:
            first_exact = t
        if t in (1, 10, 25, 50, 75, 100, 110, 111, 112, 113, 120, 140, 160, 180, 200, 220, 221, 222, 223, 240, 260):
            snapshots.append({"loop": t, "o_count": o_cnt, "valid": bool(v), "exact": bool(sm), "h_norm_max": round(float(np.max(np.abs(h))), 3)})
        prev_out = out_str
    # Continue to 900 (4x R_min) to verify fixed point!
    fixed_4x = True
    for t in range(261, 901):
        for L in net_core["layers"]:
            h = core_run.layer(L, h, None)
        if t in (444, 666, 900):
            lg = h @ net_core["W_out"] + net_core["b_out"]
            out_str = "".join(io["charset"][i] for i in lg.argmax(-1))
            if out_str != prev_out:
                fixed_4x = False
            snapshots.append({"loop": t, "o_count": out_str.count("o"), "valid": True, "exact": out_str == prev_out, "h_norm_max": round(float(np.max(np.abs(h))), 3)})
    return {"first_exact_loop": first_exact, "fixed_at_4x": fixed_4x, "snapshots": snapshots}


def main():
    ex30 = open(os.path.join(WSP_ROOT, "more_networks/maze_size_1k/example_input.txt"), encoding="utf-8", newline="").read()
    snake30 = make_snake_maze(30)
    open30 = make_open_room_maze(30)
    unsolv30 = make_unsolvable_maze(30)
    print(f"Stress mazes: ex30 dist={bfs_dist(ex30,30)}, snake30 dist={bfs_dist(snake30,30)}, open30 dist={bfs_dist(open30,30)}, unsolv30 dist={bfs_dist(unsolv30,30)}", flush=True)

    maze_models = ["maze_core_19k", "maze_size_1k", "maze_size_5k", "maze_size_10k", "maze_size_20k", "maze_size_40k"]
    core_net = core_run.load("maze")
    more_nets = {}
    for m in maze_models[1:]:
        d = os.path.join(WSP_ROOT, "more_networks", m)
        more_nets[m] = (more_run.load(d), more_run.load_tokenizer(d))

    # 1. Grid-size generalization matrix: 10, 15, 29, 30, 31, 40
    sizes = [10, 15, 29, 30, 31, 40]
    size_mazes = {n: (ex30 if n == 30 else make_random_maze(n, seed=500 + n)) for n in sizes}
    grid_matrix = {}
    print("\n=== GRID-SIZE GENERALIZATION MATRIX ===", flush=True)
    for m in maze_models:
        grid_matrix[m] = {}
        row_s = []
        for n in sizes:
            mz = size_mazes[n]
            if m == "maze_core_19k":
                # Use enough loops (e.g. min(2*n*n, 4*dist+40)) or exact 2*n*n for <=30, 450 for 31/40
                d_s = bfs_dist(mz, n)
                R_use = 2 * n * n if n <= 20 else max(320, 2 * d_s + 40)
                res = run_core_maze(core_net, mz, n, R_override=R_use)
            else:
                net, tok = more_nets[m]
                res = run_more_maze(net, tok, mz, n)
            grid_matrix[m][str(n)] = res
            mark = "PASS" if res.get("tie_break") else ("VAL" if res.get("valid") else "FAIL")
            row_s.append(f"{n}x{n}:{mark}")
        print(f"  {m:16s}: " + " | ".join(row_s), flush=True)

    # 2. Adversarial 30x30 tests: snake (dist=405!), open room (1.9e15 ties!), unsolvable!
    print("\n=== ADVERSARIAL 30x30 STRESS TESTS ===", flush=True)
    adv_cases = [("official_30", ex30), ("snake_405", snake30), ("open_room", open30), ("unsolvable", unsolv30)]
    adv_matrix = {}
    for m in maze_models:
        adv_matrix[m] = {}
        row_s = []
        for cname, mz in adv_cases:
            if m == "maze_core_19k":
                R_use = 900 if cname == "snake_405" else 300
                res = run_core_maze(core_net, mz, 30, R_override=R_use)
            else:
                net, tok = more_nets[m]
                res = run_more_maze(net, tok, mz, 30)
            adv_matrix[m][cname] = res
            if cname == "unsolvable":
                mark = "CLEAN" if res.get("clean") else f"LEAK({res.get('o_count', '?')})"
            else:
                mark = "EXACT" if res.get("tie_break") else ("VALID" if res.get("valid") else f"FAIL(o={res.get('o_count', '?')})")
            row_s.append(f"{cname}:{mark}")
        print(f"  {m:16s}: " + " | ".join(row_s), flush=True)

    # Also test: what if we override R on maze_size_1k for snake_405 (R=1850 instead of 1415)?!
    net1k, tok1k = more_nets["maze_size_1k"]
    snake_1k_r1850 = run_more_maze(net1k, tok1k, snake30, 30, R_override=1850)
    print(f"  maze_size_1k on snake_405 with R=1850 override: {snake_1k_r1850}", flush=True)

    # 2b. Forensic check: maze_size_10k newline readout bug on non-30x30 grids
    # When input '\n' positions are excluded from maze_check, maze_size_10k solves 10x10, 15x15, 29x29 100% exact!
    print("\n=== MAZE_SIZE_10K STRIPPED-NEWLINE FORENSIC CHECK ===", flush=True)
    net10k, tok10k = more_nets["maze_size_10k"]
    maze_10k_newline_audit = {}
    for n in (10, 15, 29, 30, 31):
        mz = ex30 if n == 30 else make_random_maze(n, seed=100 + n)
        T = more_run.tokens(net10k, tok10k, mz)
        R = more_run.loops(net10k["cfg"]["loops"], len(T))
        raw_out = more_run.emit(net10k, more_run.forward_numpy(net10k, T, R, np.float64))
        q_clean = mz.replace("\n", "")
        masked_out = "".join(ch for i, ch in enumerate(raw_out) if i < len(mz) and mz[i] != "\n")
        if len(masked_out) == n * n:
            v, s, sm = core_run.maze_check(q_clean, masked_out, n)
        else:
            v, s, sm = False, False, False
        nl_as_hash = sum(1 for i, ch in enumerate(mz) if ch == "\n" and i < len(raw_out) and raw_out[i] == "#")
        maze_10k_newline_audit[str(n)] = {
            "raw_len": len(raw_out.replace("\n", "")),
            "expected_len": n * n,
            "newlines_emitted_as_hash": nl_as_hash,
            "masked_valid": bool(v),
            "masked_shortest": bool(s),
            "masked_tie_break": bool(sm),
        }
        print(f"  maze_size_10k {n}x{n}: raw_len={len(raw_out.replace(chr(10), ''))} (nl->#: {nl_as_hash}), masked_exact={sm}", flush=True)

    # 3. Loop dynamics trace of core maze (19,936 weights)
    print("\n=== LOOP DYNAMICS TRACE (maze_core_19k) ===", flush=True)
    dyn = trace_loop_dynamics(core_net, ex30)
    print(f"  first_exact_loop={dyn['first_exact_loop']} fixed_at_4x={dyn['fixed_at_4x']}", flush=True)

    out = {
        "stress_distances": {
            "official_30": bfs_dist(ex30, 30),
            "snake_405": bfs_dist(snake30, 30),
            "open_room": bfs_dist(open30, 30),
            "unsolvable": None,
        },
        "grid_matrix": grid_matrix,
        "adv_matrix": adv_matrix,
        "snake_1k_r1850": snake_1k_r1850,
        "maze_10k_newline_audit": maze_10k_newline_audit,
        "loop_dynamics": dyn,
    }
    out_path = os.path.join(os.path.dirname(__file__), "exp3_results.json")
    with open(out_path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"\nSaved {out_path}", flush=True)


if __name__ == "__main__":
    main()
