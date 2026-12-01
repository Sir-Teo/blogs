#!/usr/bin/env python3
"""Compile verified outputs of Redesigned Experiments 1-5 into assets/data/looped-wsp/data.json."""
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(ROOT, "..", ".."))


def main():
    e1 = json.load(open(os.path.join(ROOT, "exp1_results.json")))
    e2 = json.load(open(os.path.join(ROOT, "exp2_results.json")))
    e3 = json.load(open(os.path.join(ROOT, "exp3_results.json")))
    e4 = json.load(open(os.path.join(ROOT, "exp4_results.json")))
    e5 = json.load(open(os.path.join(ROOT, "exp5_results.json")))

    # Merge precision results into census rows
    prec_map = {p["name"]: p for p in e1["precision"]}
    networks = []
    for c in e1["census"]:
        row = dict(c)
        p = prec_map.get(c["name"])
        if p:
            row["tested"] = True
            row["f64_ok"] = p["f64_ok"]
            row["f32_ok"] = p["f32_ok"]
            row["n_tests"] = p.get("n_tests", 1)
            row["f64_pass"] = p.get("f64_pass", int(p["f64_ok"]))
            row["f32_pass"] = p.get("f32_pass", int(p["f32_ok"]))
            if "sample_f64" in p:
                row["sample_f64"] = p["sample_f64"]
            if "sample_f32" in p:
                row["sample_f32"] = p["sample_f32"]
            if "note" in p:
                row["note"] = p["note"]
        else:
            row["tested"] = False
            row["f64_ok"] = None
            row["f32_ok"] = None
            if c["name"] == "chess_v16":
                row["chess_check"] = e1["chess_v16_check"]
        networks.append(row)

    for o in e1["ours"]:
        row = dict(o)
        row["tested"] = True
        row["f64_ok"] = True
        row["f32_ok"] = True
        networks.append(row)

    algo_tested = [n for n in networks if n["group"] in ("core", "more") and n["tested"]]
    below = [n for n in algo_tested if n["max_abs"] <= 2 ** 24]
    above = [n for n in algo_tested if n["max_abs"] > 2 ** 24]

    bundle = {
        "meta": {
            "source_repo": "mbzuai-oryx/LoopedWSP",
            "networks_audited": len(e1["census"]),
            "algorithmic_tested": len(algo_tested),
            "fp32_pass": sum(1 for n in algo_tested if n["f32_ok"]),
            "below_2_24_pass": sum(1 for n in below if n["f32_ok"]),
            "below_2_24_total": len(below),
            "above_2_24_fail": sum(1 for n in above if not n["f32_ok"]),
            "above_2_24_total": len(above),
        },
        "audit": {
            "networks": networks,
            "chess_v16_check": e1["chess_v16_check"],
            "mantissa_floors": e1["mantissa_floors"],
        },
        "parity_anatomy": e2["parity_anatomy"],
        "zeros": {
            "causal_sweeps": e2["causal_sweeps"],
            "loop_drift": e2["loop_drift"],
        },
        "train": e3,
        "maze": e4,
        "gol": e5,
    }

    out_dir = os.path.join(REPO, "assets", "data", "looped-wsp")
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, "data.json")
    with open(out_path, "w") as f:
        json.dump(bundle, f, separators=(",", ":"))
    kb = os.path.getsize(out_path) / 1024.0
    print(f"Wrote {out_path} ({kb:.1f} KB)")
    print("Meta:", json.dumps(bundle["meta"]))


if __name__ == "__main__":
    main()
