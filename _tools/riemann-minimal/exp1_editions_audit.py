#!/usr/bin/env python3
"""
Experiment 1: Four-edition audit and byte-exact verification of OneLineRH.lean.

Directly parses:
  - 1337isnot1337/riemann-hypothesis-minimal/OneLineRH.lean (commit a035fea0)
  - lsernau/grh-lean/grh-compact/                           (commit 72fead10)
  - lsernau/grh-lean/grh/                                   (commit 72fead10)

Verifies:
  1. Unpacking all 807 embedded (path, content) pairs from OneLineRH.lean and
     checking SHA-256 byte-for-byte identity against lsernau/grh-lean/grh-compact/.
  2. Exact line, code-line, comment-line, theorem/lemma, import, and tactic counts
     comparing the readable edition (grh/) vs compact edition (grh-compact/) vs
     original Nov 20 archive (175,187 files / 17,374,215 lines).
  3. Zero-backflow wall check (Lib -> New = 0) and reachability from src/Main.lean.
  4. Trust boundary audit: sorry, axiom, native_decide, unsafe, kexactB, run_tac.
  5. Exact Line-1 column spans, escape overhead, zlib compression, and real raw vs
     decoded excerpts across key landmarks of Line 1.
"""
from __future__ import annotations

import collections
import hashlib
import json
import re
import sys
import zlib
from pathlib import Path

SCRATCH_REPOS = Path(
    "/Users/teo/.gemini/antigravity/brain/8e3cc54d-7c78-4315-89bd-d655e33096b4/scratch/repos"
)
ONE_LINE_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else SCRATCH_REPOS / "riemann-hypothesis-minimal/OneLineRH.lean"
GRH_ROOT = Path(sys.argv[2]) if len(sys.argv) > 2 else SCRATCH_REPOS / "grh-lean"
OUT = Path(__file__).resolve().parent / "exp1_results.json"

TACTICS = [
    ("simp",        r"\b(?:simp|simp_all|simpa|dsimp)\b"),
    ("grind",       r"\bgrind\b"),
    ("grw",         r"\bgrw\b"),
    ("aesop",       r"\baesop\b"),
    ("fun_prop",    r"\bfun_prop\b"),
    ("field",       r"\b(?:field|field_simp)\b"),
    ("bound",       r"\bbound\b"),
    ("linarith",    r"\b(?:linarith|nlinarith)\b"),
    ("lia_omega",   r"\b(?:lia|omega)\b"),
    ("HasLogBound", r"\b(?:le_of_hasLogBound|nat_le_of_hasLogBound|lt_of_hasLogBound|HasLogBound|HasLogUpper|HasLogLower)\b"),
]

DECL_RE = re.compile(
    r"^\s*(?:@\[.*?\]\s+)?(?:(?:private|protected|noncomputable|unsafe|partial)\s+)*"
    r"(theorem|lemma|def|abbrev|structure|class|inductive)\s+([^\s:({\[=]+)"
)


def parse_one_line(path: Path):
    raw_bytes = path.read_bytes()
    src = raw_bytes.decode("utf-8")
    newline_count = src.count("\n")
    trimmed = src.rstrip("\n")
    assert "\n" not in trimmed, "OneLineRH.lean has internal newlines!"

    marker = "def proofSources : Array (String × String) := #["
    header_end = trimmed.index(marker) + len(marker)
    idx = header_end

    def parse_str(i: int):
        assert trimmed[i] == '"', f"Expected quote at {i}"
        i += 1
        out = []
        while i < len(trimmed):
            c = trimmed[i]
            if c == '"':
                return "".join(out), i + 1
            if c == "\\":
                i += 1
                e = trimmed[i]
                if e == "n":
                    out.append("\n")
                elif e == "r":
                    out.append("\r")
                elif e == "t":
                    out.append("\t")
                elif e == "\\":
                    out.append("\\")
                elif e == '"':
                    out.append('"')
                elif e == "x":
                    out.append(chr(int(trimmed[i + 1 : i + 3], 16)))
                    i += 2
                elif e == "u":
                    out.append(chr(int(trimmed[i + 1 : i + 5], 16)))
                    i += 4
                else:
                    raise ValueError(f"Unknown escape \\{e} at {i}")
                i += 1
            else:
                out.append(c)
                i += 1
        raise ValueError("Unterminated string literal")

    entries = []
    while trimmed[idx] != "]":
        es = idx
        assert trimmed[idx] == "("
        idx += 1
        fpath, idx = parse_str(idx)
        assert trimmed[idx] == ","
        idx += 1
        content, idx = parse_str(idx)
        assert trimmed[idx] == ")"
        idx += 1
        ee = idx
        if trimmed[idx] == ",":
            idx += 1
        entries.append((fpath, es, ee, content))

    trailer_start = idx
    return {
        "line_chars": len(trimmed),
        "line_bytes": len(raw_bytes),
        "trailing_newlines": newline_count,
        "header_chars": header_end,
        "payload_chars": trailer_start - header_end,
        "trailer_chars": len(trimmed) - trailer_start,
        "header_snippet": trimmed[:header_end],
        "trailer_snippet": trimmed[trailer_start:],
        "entries": entries,
        "raw_src": trimmed,
    }


def strip_comments_and_count(txt: str):
    in_block = 0
    total = 0
    nonblank = 0
    code_lines = 0
    comment_only_lines = 0
    code_chunks = []
    for line in txt.splitlines():
        total += 1
        s = line.strip()
        if s:
            nonblank += 1
        i = 0
        out_chars = []
        had_comment = False
        while i < len(s):
            if in_block == 0 and s[i : i + 2] == "--":
                had_comment = True
                break
            elif s[i : i + 2] == "/-":
                in_block += 1
                had_comment = True
                i += 2
            elif s[i : i + 2] == "-/" and in_block > 0:
                in_block -= 1
                had_comment = True
                i += 2
            else:
                if in_block == 0:
                    out_chars.append(s[i])
                else:
                    had_comment = True
                i += 1
        clean = "".join(out_chars).strip()
        if clean:
            code_lines += 1
            code_chunks.append(clean)
        elif had_comment or (s and in_block > 0):
            comment_only_lines += 1
    return total, nonblank, code_lines, comment_only_lines, "\n".join(code_chunks)


def audit_tree(edition_dir: Path, name: str):
    src_dir = edition_dir / "src"
    lean_files = sorted(src_dir.rglob("*.lean"))
    mod_set = set()
    file_info = {}
    for fp in lean_files:
        rel = fp.relative_to(src_dir).as_posix()
        mod = rel[:-5].replace("/", ".")
        mod_set.add(mod)
        file_info[mod] = (rel, fp.read_text(encoding="utf-8"))

    total_lines = nonblank_lines = code_lines = comment_lines = 0
    total_chars = 0
    lib_files = new_files = root_files = 0
    lib_code = new_code = root_code = 0
    thm_count = def_count = 0
    tactic_counts = collections.Counter()
    trust_src = collections.Counter()
    edges = []
    lib_to_new = 0
    new_to_lib = 0
    folder_stats = collections.defaultdict(lambda: {"files": 0, "code": 0, "total": 0, "thms": 0})
    line_lengths = []

    imp_re = re.compile(r"^\s*import\s+([A-Za-z0-9_.]+)", re.M)
    sorry_re = re.compile(r"\bsorry\b")
    axiom_re = re.compile(r"^\s*(?:private\s+|protected\s+)?axiom\b", re.M)
    native_re = re.compile(r"\bnative_decide\b")
    unsafe_re = re.compile(r"\bunsafe\b")
    kexact_re = re.compile(r"\b(?:kexactB|kcopy|run_tac)\b")

    for mod, (rel, txt) in file_info.items():
        tot, nb, cd, cm, clean_code = strip_comments_and_count(txt)
        total_lines += tot
        nonblank_lines += nb
        code_lines += cd
        comment_lines += cm
        total_chars += len(txt)
        for ln in clean_code.splitlines():
            line_lengths.append(len(ln))

        parts = rel.split("/")
        if parts[0] == "Lib":
            lib_files += 1
            lib_code += cd
            fkey = "Lib/" + parts[1] if len(parts) > 2 else "Lib"
        elif parts[0] == "New":
            new_files += 1
            new_code += cd
            fkey = "New/" + parts[1] if len(parts) > 2 else "New"
        else:
            root_files += 1
            root_code += cd
            fkey = "root"

        f_thms = 0
        for ln in txt.splitlines():
            dm = DECL_RE.match(ln)
            if dm:
                if dm.group(1) in ("theorem", "lemma"):
                    thm_count += 1
                    f_thms += 1
                else:
                    def_count += 1

        fs = folder_stats[fkey]
        fs["files"] += 1
        fs["code"] += cd
        fs["total"] += tot
        fs["thms"] += f_thms

        for tname, pat in TACTICS:
            tactic_counts[tname] += len(re.findall(pat, clean_code))

        trust_src["sorry"] += len(sorry_re.findall(clean_code))
        trust_src["axiom"] += len(axiom_re.findall(clean_code))
        trust_src["native_decide"] += len(native_re.findall(clean_code))
        trust_src["unsafe"] += len(unsafe_re.findall(clean_code))
        trust_src["metaprog_shortcut"] += len(kexact_re.findall(clean_code))

        for m in imp_re.finditer(clean_code):
            dep = m.group(1)
            if dep in mod_set:
                edges.append((mod, dep))
                if mod.startswith("Lib.") and dep.startswith("New."):
                    lib_to_new += 1
                elif mod.startswith("New.") and dep.startswith("Lib."):
                    new_to_lib += 1

    # Reachability and max hop depth from Main
    adj = collections.defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    dist = {"Main": 0}
    q = collections.deque(["Main"])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)

    # Longest path in DAG from Main
    memo = {}
    def longest(u):
        if u in memo:
            return memo[u]
        if not adj[u]:
            memo[u] = 0
            return 0
        val = 1 + max(longest(v) for v in adj[u])
        memo[u] = val
        return val

    max_dag_depth = longest("Main") if "Main" in mod_set else 0

    # Check Challenge.lean
    chal_path = edition_dir / "Challenge.lean"
    chal_sorries = 0
    if chal_path.is_file():
        _, _, _, _, cclean = strip_comments_and_count(chal_path.read_text(encoding="utf-8"))
        chal_sorries = len(sorry_re.findall(cclean))

    mean_line_len = sum(line_lengths) / max(1, len(line_lengths))
    tactic_per_k = {k: round(1000.0 * tactic_counts[k] / max(1, code_lines), 2) for k, _ in TACTICS}

    # Check PNT presence
    pnt_files = [rel for rel, _ in file_info.values() if "PrimeNumberTheorem" in rel]
    pnt_code = sum(strip_comments_and_count(txt)[2] for rel, txt in file_info.values() if "PrimeNumberTheorem" in rel)

    return {
        "name": name,
        "src_files": len(lean_files),
        "lib_files": lib_files,
        "new_files": new_files,
        "root_files": root_files,
        "total_lines": total_lines,
        "nonblank_lines": nonblank_lines,
        "code_lines": code_lines,
        "comment_lines": comment_lines,
        "comment_pct": round(100.0 * comment_lines / max(1, nonblank_lines), 2),
        "lib_code": lib_code,
        "new_code": new_code,
        "root_code": root_code,
        "total_chars": total_chars,
        "mean_code_line_len": round(mean_line_len, 1),
        "theorems": thm_count,
        "defs": def_count,
        "edges": len(edges),
        "lib_to_new": lib_to_new,
        "new_to_lib": new_to_lib,
        "reachable_from_main": len(dist),
        "reachable_pct": round(100.0 * len(dist) / max(1, len(lean_files)), 2),
        "bfs_max_depth": max(dist.values()) if dist else 0,
        "dag_max_depth": max_dag_depth,
        "tactics": {k: int(tactic_counts[k]) for k, _ in TACTICS},
        "tactics_per_1k_code": tactic_per_k,
        "trust_src": dict(trust_src),
        "challenge_sorries": chal_sorries,
        "pnt_files": pnt_files,
        "pnt_code_lines": pnt_code,
        "folders": sorted(
            [{"folder": k, **v} for k, v in folder_stats.items()],
            key=lambda x: -x["code"],
        ),
    }


def main():
    parsed = parse_one_line(ONE_LINE_PATH)
    compact_dir = GRH_ROOT / "grh-compact"
    readable_dir = GRH_ROOT / "grh"

    # 1. Byte-for-byte SHA-256 verification of all 807 embedded files
    matched = 0
    mismatched = []
    unpacked_chars = 0
    unpacked_bytes = 0
    top_bucket_chars = collections.Counter()
    entry_index = {}
    for fpath, es, ee, content in parsed["entries"]:
        unpacked_chars += len(content)
        cb = content.encode("utf-8")
        unpacked_bytes += len(cb)
        disk_path = compact_dir / fpath
        if disk_path.is_file():
            db = disk_path.read_bytes()
            if hashlib.sha256(cb).digest() == hashlib.sha256(db).digest():
                matched += 1
            else:
                mismatched.append(fpath)
        else:
            mismatched.append(f"MISSING:{fpath}")

        if fpath.startswith("src/Lib/"):
            bkt = "src/Lib/"
        elif fpath.startswith("src/New/"):
            bkt = "src/New/"
        elif fpath in ("src/Main.lean", "src/Statements.lean"):
            bkt = fpath
        else:
            bkt = "metadata & docs"
        top_bucket_chars[bkt] += (ee - es)
        entry_index[fpath] = (es, ee, len(content), content)

    assert matched == len(parsed["entries"]) and not mismatched, f"Mismatch: {mismatched[:5]}"

    # Escape overhead and zlib compression check
    raw_src_bytes = ONE_LINE_PATH.read_bytes()
    zlib_bytes = len(zlib.compress(raw_src_bytes, level=9))
    escape_overhead_pct = round(100.0 * (parsed["payload_chars"] - unpacked_chars) / unpacked_chars, 2)

    # Curated Line-1 microscope checkpoints (real verbatim slices!)
    checkpoints_spec = [
        ("header", "Header (col 0)", None, 0, parsed["header_chars"]),
        ("challenge", "Challenge.lean", "Challenge.lean", None, None),
        ("lib-base", "src/Lib/General/LinearAlgebra/Base.lean", "src/Lib/General/LinearAlgebra/Base.lean", None, None),
        ("main", "src/Main.lean (hinge)", "src/Main.lean", None, None),
        ("new-main", "src/New/Main.lean", "src/New/Main.lean", None, None),
        ("window-dodge", "src/New/Endgame/OneSidedCriterion.lean", "src/New/Endgame/OneSidedCriterion.lean", None, None),
        ("behrend", "src/New/Data/DataExist.lean", "src/New/Data/DataExist.lean", None, None),
        ("statements", "src/Statements.lean", "src/Statements.lean", None, None),
        ("trailer", "main() trailer (end)", None, parsed["line_chars"] - parsed["trailer_chars"], parsed["line_chars"]),
    ]
    checkpoints = []
    for cid, label, fpath, c0, c1 in checkpoints_spec:
        if fpath is None:
            raw_slice = parsed["raw_src"][c0:c1]
            decoded = raw_slice
            n_lines = 1
        else:
            c0, c1, _, content = entry_index[fpath]
            raw_slice = parsed["raw_src"][c0:min(c1, c0 + 460)]
            if c1 - c0 > 460:
                raw_slice += " …"
            decoded_lines = content.splitlines()[:14]
            decoded = "\n".join(decoded_lines)
            if len(content.splitlines()) > 14:
                decoded += f"\n-- … ({len(content.splitlines())} lines total)"
            n_lines = len(content.splitlines())
        checkpoints.append({
            "id": cid,
            "label": label,
            "path": fpath or "OneLineRH.lean",
            "col0": c0,
            "col1": c1,
            "span": c1 - c0,
            "lines": n_lines,
            "rawSnippet": raw_slice,
            "decodedSnippet": decoded,
        })

    # 2. Audit both grh/ (readable) and grh-compact/ (compact)
    readable_audit = audit_tree(readable_dir, "grh (readable)")
    compact_audit = audit_tree(compact_dir, "grh-compact")

    # 3. Four-edition summary
    editions = [
        {
            "id": "original",
            "label": "Original (Nov 20)",
            "author": "Alpöge + Claude",
            "src_files": 175187,
            "code_lines": 17374215,
            "total_lines": 17374215,
            "theorems": 818755,
            "physical_lines": 17374215,
            "exponent": "9ε",
            "exponent_num": 9,
            "x1_method": "Windowed Gamma",
            "comment_pct": 0.0,
            "lean": "v4.33.1",
            "reduction": 1.0,
        },
        {
            "id": "readable",
            "label": "Readable grh/ (Nov 25)",
            "author": "Sernau / Anthropic + Claude",
            "src_files": readable_audit["src_files"],
            "code_lines": readable_audit["code_lines"],
            "total_lines": readable_audit["total_lines"],
            "theorems": readable_audit["theorems"],
            "physical_lines": readable_audit["total_lines"],
            "exponent": "6ε",
            "exponent_num": 6,
            "x1_method": "PNT in AP",
            "comment_pct": readable_audit["comment_pct"],
            "lean": "v4.35.0",
            "reduction": round(17374215 / readable_audit["code_lines"], 1),
        },
        {
            "id": "compact",
            "label": "Compact grh-compact/ (Nov 25)",
            "author": "Sernau / Anthropic + Claude",
            "src_files": compact_audit["src_files"],
            "code_lines": compact_audit["code_lines"],
            "total_lines": compact_audit["total_lines"],
            "theorems": compact_audit["theorems"],
            "physical_lines": compact_audit["total_lines"],
            "exponent": "8ε",
            "exponent_num": 8,
            "x1_method": "25-line window dodge",
            "comment_pct": compact_audit["comment_pct"],
            "lean": "v4.35.0",
            "reduction": round(17374215 / compact_audit["code_lines"], 1),
        },
        {
            "id": "oneline",
            "label": "OneLineRH.lean (Nov 26)",
            "author": "Cinna Davis (packer)",
            "src_files": len(parsed["entries"]),
            "code_lines": compact_audit["code_lines"],
            "total_lines": 1,
            "theorems": compact_audit["theorems"],
            "physical_lines": 1,
            "exponent": "8ε",
            "exponent_num": 8,
            "x1_method": "Self-extracting archive",
            "comment_pct": compact_audit["comment_pct"],
            "lean": "v4.35.0",
            "reduction": round(17374215 / compact_audit["code_lines"], 1),
        },
    ]

    # Exact segment ranges on Line 1 for the X-Ray ribbon
    lib_entries = [(es, ee) for p, es, ee, _ in parsed["entries"] if p.startswith("src/Lib/")]
    new_entries = [(es, ee) for p, es, ee, _ in parsed["entries"] if p.startswith("src/New/")]
    main_es, main_ee, _, _ = entry_index["src/Main.lean"]
    stmt_es, stmt_ee, _, _ = entry_index["src/Statements.lean"]

    result = {
        "oneLine": {
            "lineChars": parsed["line_chars"],
            "lineBytes": parsed["line_bytes"],
            "zlibBytes": zlib_bytes,
            "zlibRatio": round(parsed["line_bytes"] / zlib_bytes, 2),
            "totalEntries": len(parsed["entries"]),
            "sha256Verified": matched,
            "sha256Total": len(parsed["entries"]),
            "headerChars": parsed["header_chars"],
            "payloadChars": parsed["payload_chars"],
            "trailerChars": parsed["trailer_chars"],
            "unpackedChars": unpacked_chars,
            "unpackedBytes": unpacked_bytes,
            "escapeOverheadPct": escape_overhead_pct,
            "ranges": {
                "header": [0, parsed["header_chars"]],
                "metaPrefix": [parsed["header_chars"], lib_entries[0][0]],
                "srcLib": [lib_entries[0][0], lib_entries[-1][1]],
                "srcMain": [main_es, main_ee],
                "srcNew": [new_entries[0][0], new_entries[-1][1]],
                "srcStatements": [stmt_es, stmt_ee],
                "trailer": [parsed["line_chars"] - parsed["trailer_chars"], parsed["line_chars"]],
            },
            "checkpoints": checkpoints,
        },
        "editions": editions,
        "readable": readable_audit,
        "compact": compact_audit,
    }

    OUT.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"SHA-256 verified: {matched}/{len(parsed['entries'])} files byte-identical!")
    print(f"OneLineRH.lean: {parsed['line_chars']:,} chars, {parsed['line_bytes']:,} bytes, zlib={zlib_bytes:,} bytes ({result['oneLine']['zlibRatio']}x), escape overhead={escape_overhead_pct}%")
    print(f"grh/ (readable): {readable_audit['src_files']} src files, {readable_audit['code_lines']:,} code lines, {readable_audit['total_lines']:,} total lines, {readable_audit['theorems']:,} thms, mean line len={readable_audit['mean_code_line_len']}, PNT files={readable_audit['pnt_files']} ({readable_audit['pnt_code_lines']} lines)")
    print(f"grh-compact/:    {compact_audit['src_files']} src files, {compact_audit['code_lines']:,} code lines, {compact_audit['total_lines']:,} total lines, {compact_audit['theorems']:,} thms, mean line len={compact_audit['mean_code_line_len']}, PNT files={compact_audit['pnt_files']} ({compact_audit['pnt_code_lines']} lines)")
    print(f"Reachable: grh={readable_audit['reachable_from_main']}/{readable_audit['src_files']} ({readable_audit['reachable_pct']}%), compact={compact_audit['reachable_from_main']}/{compact_audit['src_files']} ({compact_audit['reachable_pct']}%)")
    print(f"Wall: compact Lib->New={compact_audit['lib_to_new']}, New->Lib={compact_audit['new_to_lib']}, DAG max depth={compact_audit['dag_max_depth']}, BFS max={compact_audit['bfs_max_depth']}")
    print("Tactics per 1k code lines (readable vs compact):")
    for k, _ in TACTICS:
        print(f"  {k:12s}: readable {readable_audit['tactics'][k]:6d} ({readable_audit['tactics_per_1k_code'][k]:5.1f}/k)  ->  compact {compact_audit['tactics'][k]:6d} ({compact_audit['tactics_per_1k_code'][k]:5.1f}/k)")
    print(f"Trust boundary (compact src): {compact_audit['trust_src']}, Challenge.lean sorries={compact_audit['challenge_sorries']}")


if __name__ == "__main__":
    main()
