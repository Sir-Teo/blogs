#!/usr/bin/env python3
"""
Compiles exp1_results.json, exp2_results.json, and exp3_results.json into the
lean production bundle assets/data/riemann-minimal/data.json powering Figures 1-5.
"""
from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "assets/data/riemann-minimal/data.json"


def main():
    e1 = json.loads((HERE / "exp1_results.json").read_text(encoding="utf-8"))
    e2 = json.loads((HERE / "exp2_results.json").read_text(encoding="utf-8"))
    e3 = json.loads((HERE / "exp3_results.json").read_text(encoding="utf-8"))

    # Keep top folders and tactic comparisons lean
    tactic_keys = ["simp", "grind", "grw", "aesop", "fun_prop", "field", "bound", "lia_omega", "HasLogBound"]
    tactic_compare = []
    for k in tactic_keys:
        tactic_compare.append({
            "key": k,
            "label": "lia/omega" if k == "lia_omega" else k,
            "readableTotal": e1["readable"]["tactics"][k],
            "compactTotal": e1["compact"]["tactics"][k],
            "readablePerK": e1["readable"]["tactics_per_1k_code"][k],
            "compactPerK": e1["compact"]["tactics_per_1k_code"][k],
            "mult": round(
                e1["compact"]["tactics_per_1k_code"][k]
                / max(0.01, e1["readable"]["tactics_per_1k_code"][k]),
                1,
            ),
        })

    bundle = {
        "editions": e1["editions"],
        "oneLine": e1["oneLine"],
        "tactics": tactic_compare,
        "audit": {
            "readable": {
                k: e1["readable"][k]
                for k in (
                    "src_files", "lib_files", "new_files", "code_lines", "total_lines",
                    "comment_lines", "comment_pct", "mean_code_line_len", "theorems",
                    "edges", "lib_to_new", "new_to_lib", "reachable_from_main",
                    "bfs_max_depth", "dag_max_depth", "pnt_code_lines", "trust_src",
                    "challenge_sorries",
                )
            },
            "compact": {
                k: e1["compact"][k]
                for k in (
                    "src_files", "lib_files", "new_files", "code_lines", "total_lines",
                    "comment_lines", "comment_pct", "mean_code_line_len", "theorems",
                    "edges", "lib_to_new", "new_to_lib", "reachable_from_main",
                    "bfs_max_depth", "dag_max_depth", "pnt_code_lines", "trust_src",
                    "challenge_sorries",
                )
            },
            "compactFolders": e1["compact"]["folders"][:16],
        },
        "primes": {
            "xMax": e2["xMax"],
            "us": e2["us"],
            "constants": e2["constants"],
            "curves": e2["curves"],
            "zeros": e2["zeros"],
        },
        "windowDodge": {
            "theory": e2["windowDodgeTheory"],
            "realDips": e2["windowDodgeRealDips"],
        },
        "squeeze": {
            "cancellations": e3["cancellations"],
            "exponents": e3["exponents"],
            "productFormula": e3["productFormula"],
        },
        "covering": e3["covering"],
        "behrend": e3["behrend"],
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(bundle, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    sz = OUT.stat().st_size
    print(f"Wrote {OUT} ({sz:,} bytes = {sz/1024:.1f} KB)")


if __name__ == "__main__":
    main()
