#!/usr/bin/env python3
"""
Builds assets/data/riemann-minimal/atlas.json directly from OneLineRH.lean
(1337isnot1337/riemann-hypothesis-minimal, commit a035fea0) packing Luke Sernau
& Anthropic's compact edition (lsernau/grh-lean, commit 72fead10).

Extracts every single one of the 807 embedded files with its exact character
column span [colStart, colEnd] inside the single 7,279,198-character physical
line of OneLineRH.lean, parses all 794 src/ Lean modules and all 1,398 real
in-repo import edges, verifies reachability and the zero-backflow Lib/New
boundary, and computes a clean 3-tier radial layout:
  - Center (0, 0): src/Main.lean (13 lines, 5 theorems) + src/Statements.lean
  - Inner mandala (r = 72..204): 45 curated landmark declarations + real arcs
  - Middle ring (r = 258..406): all 219 src/New/ proof modules
  - Outer ring (r = 446..672): all 573 src/Lib/ background modules
Plus the complete 807-entry 1-line ribbon manifest for live column scrubbing
and unpack animation.
"""
from __future__ import annotations

import collections
import json
import math
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
ONE_LINE_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/riemann-hypothesis-minimal/OneLineRH.lean")
OUT = REPO_ROOT / "assets/data/riemann-minimal/atlas.json"

MINIMAL_COMMIT = "a035fea0c2d86e6f6dbcfc5a11e596daba2e0a7a"
COMPACT_COMMIT = "72fead102f663d5c7a407964a13dc0cf9d977207"
TWO_PI = 2.0 * math.pi

SECTORS = [
    ("EndgameAnalytic", "Endgame · Analytic · CM",      "Endgame & Analytic", "blue"),
    ("DataClassField",  "Data · ClassField · Cyclo",    "Data & ClassField",  "teal"),
    ("CurveColumns",    "Curve · Columns · GLn",        "Curve & Columns",    "amber"),
    ("SeesawWeil",      "Seesaw · Weil",                "Seesaw & Weil",      "orange"),
    ("FillingAdelic",   "Filling · Adelic",             "Filling & Adelic",   "gold"),
    ("DiscreteReal",    "RealPlace · DiscreteSeries",   "Real & Discrete",    "amber"),
    ("TraceExchange",   "Trace · Exchange · LocalGL",   "Trace & Exchange",   "blue"),
    ("RowsSiegelWeil",  "Rows · Forms · Siegel–Weil",   "Rows & Siegel–Weil", "orange"),
    ("HeightsGeneral",  "Heights · General",            "Heights & General",  "good"),
    ("SelmerGalois",    "Selmer · Patching · Galois",   "Selmer & Galois",    "violet"),
    ("PadicHodge",      "Lift · p-adic Hodge · Cohom",  "Lift & p-adic",      "violet"),
    ("Shimura",         "Shimura Varieties",            "Shimura",            "slate"),
]

SUBFOLDER_TO_SECTOR = {
    "root": 0,
    "New/Main": 0, "New/Endgame": 0,
    "New/Data": 1, "New/Core": 1,
    "New/Curve": 2, "New/Columns": 2, "New/TwistedHecke": 2,
    "New/Seesaw": 3, "New/Weil": 3,
    "New/Filling": 4,
    "New/RealPlace": 5, "New/DiscreteSeries": 5,
    "New/Trace": 6, "New/Exchange": 6,
    "New/Rows": 7, "New/Forms": 7, "New/SiegelWeil": 7,
    "New/Heights": 8,
    "New/Selmer": 9, "New/Patching": 9, "New/GaloisRep": 9,
    "New/Lift": 10,
    "Lib/Analytic": 0, "Lib/CM": 0,
    "Lib/ClassField": 1, "Lib/Cyclotomic": 1,
    "Lib/GLn": 2,
    "Lib/Weil": 3,
    "Lib/Adelic": 4,
    "Lib/DiscreteSeries": 5,
    "Lib/LocalGL": 6,
    "Lib/SiegelWeil": 7,
    "Lib/General": 8,
    "Lib/GaloisRep": 9, "Lib/PadicHodge": 9,
    "Lib/PadicComparison": 10, "Lib/Cohomology": 10,
    "Lib/Shimura": 11,
}

LANDMARKS = [
    ("main-rh",         "Main",                                         "riemannHypothesis",                       "RiemannHypothesis",              "dest",     "Top export matching Mathlib's RiemannHypothesis; 13-line entry point with all five GRH theorems."),
    ("main-grh",        "Main",                                         "LFunction_eq_zero_re",                    "Dirichlet GRH (all χ)",          "dest",     "Every strip zero of every Dirichlet L(s, χ), primitive or imprimitive, has Re s = 1/2."),
    ("stmts",           "Statements",                                   "DirichletLNonvanishingRightOfHalf",       "Statements.lean (Mathlib-only)", "dest",     "16-line specification file importing only Mathlib; defines the four GRH predicates."),
    ("new-grh",         "New.Main",                                     "New.grh",                                 "New.grh (Re s > 1/2)",           "spine",    "Sets ε = (min(Re ρ, 1) − 1/2)/51 and passes to modulus N₀ = 18480q to rule out zeros in Re s > 1/2."),
    ("prime-rpow",      "New.Main",                                     "eventually_primeError_le_rpow",           "One-sided x^(8ε−1/2) bound",     "spine",    "Slides log x₁ into [t, t²] to turn (⋆) into R_{N₀}(x) ≤ x^(8ε − 1/2) for all large x."),
    ("star-ineq",       "New.Main",                                     "star_inequality",                         "Main inequality (⋆)",            "spine",    "Combines Theorems A, B, and C; cancels h_main = m·k·U to yield m·rem ≤ (log b)² · 𝓑."),
    ("short-forms",     "New.Endgame.ShortAndEnough",                   "Data.short_forms",                        "Theorem A: Short forms",         "thmA",     "Projected Poincaré series of integral ramified columns have small lifts and bounded index δ."),
    ("enough-forms",    "New.Endgame.ShortAndEnough",                   "Data.enough_forms",                       "Theorem B: Enough forms",        "thmB",     "At most 5D log(1+b²) column-dimensions of translates span at least (1 − 4/b²)D rows."),
    ("height-row",      "New.Endgame.ShortAndEnough",                   "Data.heightPerRow_le",                    "Level N pays m excesses",        "thmA",     "Choice of prime level N makes log N cancel m(w̄ + G) and Stirling/Chowla–Selberg terms."),
    ("rem-eq",          "New.Endgame.ShortAndEnough",                   "Data.remainder_eq",                       "Remainder as primeError",        "spine",    "Rewrites rem = a(#thick(R_{N₀}(x) − R_{N₀}(x₁)) + #tops·R₁(x₁)); cancels mainAsk."),
    ("long-forms",      "New.Endgame.LongForms",                        "Data.integral_forms_long",                "Theorem C: Integral forms long", "thmC",     "Product formula on (𝔷 θ / 𝔷 1)²(𝔷 1² / 𝔷 θ²) = 1 forces D(h_main − 3L) ≤ V + 2δ."),
    ("covol-fam",       "New.Endgame.LongForms",                        "Data.exists_family_covolumeSq_le",        "A + B covolume upper bound",     "thmA",     "Combines Theorems A and B into n ≥ (1 − 4/b²)D independent rows with bounded covolumeSq."),
    ("onesided",        "New.Endgame.OneSidedCriterion",                "entireL_ne_zero_of_primeError_le",        "One-sided zero-free criterion",  "analytic", "Turns R_M(x) ≤ x^(β−1) plus quadratic-twist avoidance into L̃(χ, ρ) ≠ 0 for Re ρ > β."),
    ("window-dodge",    "New.Endgame.OneSidedCriterion",                "IsPolar.exists_window_sub_mul_le",        "Second-scale window dodging",    "analytic", "Finds u ∈ [t, t²] where E(u) − X·E'(u) ≤ e^(−t), killing the x₁ error without pointwise PNT."),
    ("polar-err",       "New.Endgame.PrimeError",                       "isPolar_primeError",                      "Mellin poles of primeError",     "analytic", "Proves v ↦ R_M(e^v) is polar with residues at zeros of L̃(ξ) and L̃(ξ·(·/d))."),
    ("data-exist",      "New.Data.DataExist",                           "exists_data",                             "Admissible data existence",      "data",     "Constructs scales log b = x^ε, log x₁ = x^(ε/6), m ∈ [√x, 2√x], r ≈ x⁵, #tops ≈ x¹¹."),
    ("behrend",         "New.Data.DataExist",                           "exists_three_term_free",                  "Behrend digit sphere (1946)",    "data",     "Constructs thick infinite places avoiding all short multiplicative relations φ(τ/σ)^j = φ(ρ/σ)^i."),
    ("has-log-bound",   "New.Data.Magnitudes",                          "Data.HasLogBound",                        "Logarithmic scale calculus",     "data",     "Typeclass automating asymptotic monomial comparisons on log b ≪ x ≪ x₁ ≪ b via grind."),
    ("seesaw",          "New.Seesaw.SeesawTheorem",                     "Data.seesaw",                             "m-step seesaw identity",         "thmA",     "Transfers definite theta-lift chain to indefinite Poincaré lifts with controlled denominators."),
    ("stage-cut",       "New.Seesaw.SeesawTheorem",                     "Data.exists_stage_cut",                   "Finite coset cuts",              "thmA",     "Bounds inverse stabiliser multiplicities by powers of the twist conductor norm."),
    ("col-local",       "New.Columns.LocalStatement",                   "Data.exists_indexDvd_Bmu_divisible",      "Local column divisibility",      "thmA",     "Forces divisibility of ramified column lifts by prime-power jet ceilings."),
    ("jet-div",         "New.Curve.JetDivisibility",                    "norm_schurJet_le",                        "p-adic jet divisibility",        "thmA",     "Controls Schur-jet norms on CM curves via Bannai–Kobayashi–Yasuda formal parameters."),
    ("twisted-hecke",   "New.TwistedHecke.ElementaryDivisors",          "hasType_twisted_hecke",                   "Twisted Hecke divisors",         "thmA",     "Elementary divisor structure of twisted Hecke operators via Schur–Weyl duality."),
    ("filling",         "New.Filling.FillingTheorem",                   "Data.ramifiedColumns_fill_rows",          "Poincaré filling (IsSpread)",    "thmB",     "Proves translates of projected Poincaré series spread uniformly modulo every subspace F."),
    ("moments",         "New.Filling.Moments",                          "Filling.Fits.exists_translate_finrank_comap_le", "Second-moment frame bound", "thmB",     "Positive-type second moment bound on Poincaré translates giving tight-frame spread."),
    ("real-place",      "New.RealPlace.LocalTheorem",                   "Gauge.formModulus_sq_le_of_heads",        "Archimedean local theorem",      "thmB",     "Archimedean gauge bound at infinite places feeding the norm estimates of lifts."),
    ("few-trans",       "New.Heights.OneDeterminant",                   "exists_few_translates",                   "Greedy translate covering",      "thmB",     "Wolsey-style submodular covering: spread translates span (1−4η)D in 5D log(1+1/η) steps."),
    ("one-det",         "New.Heights.OneDeterminant",                   "one_determinant",                         "Gram determinant height",        "thmC",     "Bost–Laurent interpolation bound for the height of a completed basis Gram determinant."),
    ("prod-formula",    "New.Heights.Heights",                          "HeightLe.nonneg",                         "Product formula on ℚ",           "thmC",     "Any height bound c for the constant family 1 satisfies 0 ≤ c; closes Theorem C."),
    ("fit-twists",      "New.Selmer.FitTwistsExist",                    "exists_isFitFamily",                      "Fit twists θ_ι for every ℓ",     "thmC",     "For each prime ℓ and ι : ℂ ≃ ℚ̄_ℓ, produces an m-fold twist with small Selmer/congruence loss."),
    ("lift-vol-ht",     "New.Rows.LiftVolumeHeight",                    "Data.heightLe_liftVolume_ratio",          "Rows repay idle directions",     "thmC",     "Each single lift's untwisted/twisted volume ratio gains rowDim·k·U on the trivial twist."),
    ("crude-rows",      "New.Exchange.CrudeRows",                       "Data.crude_rows",                         "Crude rows basis completion",    "thmC",     "Supplies auxiliary forms to complete the (1 − 4/b²)D independent rows to a full basis."),
    ("exchange",        "New.Exchange.ExchangeTheorem",                 "exchange_theorem",                        "Theta exchange theorem",         "thmC",     "Matches twisted theta lifts of automorphic characters across dual pairs."),
    ("good-transfer",   "New.Trace.GoodFormTransfer",                   "Data.finrank_rows_eq_finrank_goodForms",  "Trace-formula row transfer",     "thmC",     "Identifies dimension of rows with good forms via Arthur–Clozel / Harris–Labesse transfer."),
    ("patching",        "New.Patching.OnePrimeTie",                     "BaseLevel.exists_tie",                    "Taylor–Wiles prime tie",         "thmC",     "Constructs auxiliary diagonal Hecke operators integral at ℓ for Selmer patching."),
    ("long-gap",        "New.Lift.LongGap",                             "PairingSide.pointsOver_nonempty_of_long_gap", "Long-gap lift points",       "thmC",     "496-line lift non-vanishing argument across long weight gaps h = 2r⁸."),
    ("lib-landau",      "Lib.Analytic.Landau.PolarLandau",              "IsPolar.landau",                          "Polar Landau lemma",             "lib",      "Classical Landau positivity argument turning one-sided exponential bounds into zero-free regions."),
    ("lib-qtwist",      "Lib.Analytic.QuadraticTwist.ZeroFreeTwist",    "exists_entireL_quadTwist_ne_zero",        "Non-vanishing quadratic twist",  "lib",      "Jutila-type zero-density estimate finding a prime d ≡ a mod M where L̃(ξ·(·/d), ρ) ≠ 0."),
    ("lib-cs",          "Lib.CM.FormalGroup.FormalHeight",              "CMLattice.chowla_selberg",                "Chowla–Selberg period formula",  "lib",      "Relates CM periods to Γ values and L'(1, χ_K)/L(1, χ_K); cancels cleanly in heightPerRow_le."),
    ("lib-siegel",      "Lib.SiegelWeil.Formula.SiegelWeilFormula",     "siegel_weil",                             "Siegel–Weil formula",            "lib",      "Matches theta integrals with special values of Eisenstein series (Weil 1965)."),
    ("lib-rallis",      "Lib.Weil.CompactLift.RallisFormula",           "rallis_inner_product_euler",              "Rallis inner product formula",   "lib",      "Relates Petersson inner products of theta lifts to doubling L-values."),
    ("lib-galois",      "Lib.GaloisRep.Main.AvatarCompatibility",       "avatarCompatAt_of_stablyUnram",           "Automorphic Galois avatars",     "lib",      "Attaches compatible ℓ-adic Galois representations to regular algebraic unitary eigenforms."),
    ("lib-crys",        "Lib.PadicHodge.Comparison.CrystallineLimit",   "isCrystalline_of_trace_limit",            "Prismatic crystalline limit",    "lib",      "Bhatt–Scholze / Kisin p-adic Hodge theory criterion for crystalline Galois representations."),
    ("lib-sha",         "Lib.Cyclotomic.OddSha.OddShaBound",            "exists_length_shaOdd_le",                 "Cyclotomic odd-Sha bound",       "lib",      "Mazur–Wiles / Greither / Kolyvagin Euler-system bound on odd parts of class groups."),
    ("lib-base",        "Lib.General.LinearAlgebra.Base",               "IsVoid",                                  "Global simp & classical setup",  "lib",      "Shared instance priorities, Classical.decEq, and simp-set pruning across all 792 proof files."),
]


def parse_one_line(path: Path):
    src = path.read_text(encoding="utf-8")
    raw_bytes = path.read_bytes()
    trimmed = src.rstrip("\n")
    marker = "def proofSources : Array (String × String) := #["
    header_end = src.index(marker) + len(marker)
    idx = header_end

    def parse_str(i: int):
        assert src[i] == '"', f"Expected quote at {i}"
        i += 1
        out = []
        while i < len(src):
            c = src[i]
            if c == '"':
                return "".join(out), i + 1
            if c == "\\":
                i += 1
                e = src[i]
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
                    out.append(chr(int(src[i + 1 : i + 3], 16)))
                    i += 2
                elif e == "u":
                    out.append(chr(int(src[i + 1 : i + 5], 16)))
                    i += 4
                else:
                    raise ValueError(f"Unknown escape \\{e} at {i}")
                i += 1
            else:
                out.append(c)
                i += 1
        raise ValueError("Unterminated Lean string literal")

    entries = []
    while src[idx] != "]":
        es = idx
        assert src[idx] == "("
        idx += 1
        fpath, idx = parse_str(idx)
        assert src[idx] == ","
        idx += 1
        content, idx = parse_str(idx)
        assert src[idx] == ")"
        idx += 1
        ee = idx
        if src[idx] == ",":
            idx += 1
        entries.append((fpath, es, ee, content))

    trailer_start = idx
    return {
        "line_chars": len(trimmed),
        "line_bytes": len(raw_bytes),
        "header_end": header_end,
        "trailer_start": trailer_start,
        "trailer_chars": len(trimmed) - trailer_start,
        "entries": entries,
        "raw_src": trimmed,
    }


def count_lines(txt: str):
    in_block = 0
    code = 0
    nonblank = 0
    lines = txt.splitlines()
    for line in lines:
        s = line.strip()
        if s:
            nonblank += 1
        i = 0
        has_code = False
        while i < len(s):
            if in_block == 0 and s[i : i + 2] == "--":
                break
            elif s[i : i + 2] == "/-":
                in_block += 1
                i += 2
            elif s[i : i + 2] == "-/" and in_block > 0:
                in_block -= 1
                i += 2
            else:
                if in_block == 0 and not s[i].isspace():
                    has_code = True
                i += 1
        if has_code:
            code += 1
    return len(lines), nonblank, code


def extract_file_summary(txt: str) -> str:
    m = re.search(r"/\-!(.*?)\-/", txt, re.S)
    if not m:
        return ""
    body = m.group(1)
    tf = re.search(r"This file:\s*(.+)", body, re.S)
    pick = tf.group(1) if tf else body
    pick = re.sub(r"\s+", " ", pick).strip()
    if len(pick) > 190:
        pick = pick[:189].rstrip() + "…"
    return pick


def find_decl_line(lines: list[str], decl_name: str):
    pat = re.compile(
        r"^(?:@\[.*?\]\s+)?(?:(?:private|protected|noncomputable|unsafe|partial)\s+)*"
        r"(theorem|lemma|def|abbrev|structure|class|inductive)\s+([^\s:({\[=]+)"
    )
    short = decl_name.split(".")[-1]
    exact_hit = None
    suffix_hit = None
    for idx, ln in enumerate(lines, 1):
        m = pat.match(ln.lstrip())
        if not m:
            continue
        nm = m.group(2)
        if nm == decl_name:
            exact_hit = idx
            break
        if nm == short or nm.endswith("." + short):
            suffix_hit = idx
    return exact_hit or suffix_hit or 1


def extract_excerpt(lines: list[str], line_no: int, max_lines: int = 7, max_chars: int = 420) -> str:
    chunk = []
    for ln in lines[line_no - 1 : line_no - 1 + max_lines]:
        if chunk and not ln.strip():
            break
        chunk.append(ln.rstrip())
    out = "\n".join(chunk)
    if len(out) > max_chars:
        out = out[: max_chars - 1].rstrip() + "…"
    return out


def subfolder_of(path: str) -> str:
    parts = path.split("/")
    if path.startswith("src/Lib/"):
        return "Lib/" + parts[2]
    if path.startswith("src/New/"):
        if len(parts) == 3 and parts[2].endswith(".lean"):
            return "New/Main"
        return "New/" + parts[2]
    if path.startswith("src/"):
        return "root"
    return "meta"


def main():
    parsed = parse_one_line(ONE_LINE_PATH)
    entries = parsed["entries"]
    assert len(entries) == 807, f"Expected 807 entries, got {len(entries)}"

    src_entries = []
    mod_to_idx = {}
    for fpath, es, ee, content in entries:
        if fpath.startswith("src/") and fpath.endswith(".lean"):
            mod = fpath[4:-5].replace("/", ".")
            mod_to_idx[mod] = len(src_entries)
            src_entries.append((mod, fpath, es, ee, content))

    assert len(src_entries) == 794, f"Expected 794 src modules, got {len(src_entries)}"

    adj_in = [[] for _ in src_entries]
    adj_out = [[] for _ in src_entries]
    mod_stats = []
    total_thms = 0
    total_defs = 0
    total_lines_src = 0
    total_code_src = 0
    lib_to_new = 0
    new_to_lib = 0

    for i, (mod, fpath, es, ee, content) in enumerate(src_entries):
        tl, nb, cl = count_lines(content)
        thms = len(re.findall(r"^(?:@\[.*?\]\s+)?(?:private |protected )?(?:theorem|lemma)\s+", content, re.M))
        defs = len(re.findall(r"^(?:@\[.*?\]\s+)?(?:private |protected |noncomputable |abbrev )?(?:def|structure|class|inductive|abbrev)\s+", content, re.M))
        total_thms += thms
        total_defs += defs
        total_lines_src += tl
        total_code_src += cl
        imps = []
        for ln in content.splitlines():
            m = re.match(r"^import\s+([A-Za-z0-9_.]+)", ln)
            if m and m.group(1) in mod_to_idx:
                j = mod_to_idx[m.group(1)]
                imps.append(j)
                adj_in[i].append(j)
                adj_out[j].append(i)
                if mod.startswith("Lib.") and src_entries[j][0].startswith("New."):
                    lib_to_new += 1
                if mod.startswith("New.") and src_entries[j][0].startswith("Lib."):
                    new_to_lib += 1
        sub = subfolder_of(fpath)
        sec = SUBFOLDER_TO_SECTOR[sub]
        tier = "root" if sub == "root" else ("new" if sub.startswith("New/") else "lib")
        summary = extract_file_summary(content)
        mod_stats.append({
            "idx": i,
            "mod": mod,
            "path": fpath,
            "col0": es,
            "col1": ee,
            "lines": tl,
            "code": cl,
            "thms": thms,
            "defs": defs,
            "sub": sub,
            "sec": sec,
            "tier": tier,
            "imps": imps,
            "summary": summary,
        })

    assert lib_to_new == 0, f"Expected 0 Lib->New edges, got {lib_to_new}"

    main_idx = mod_to_idx["Main"]
    dist = [-1] * len(src_entries)
    dist[main_idx] = 0
    q = collections.deque([main_idx])
    while q:
        u = q.popleft()
        for v in adj_in[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                q.append(v)
    assert all(d >= 0 for d in dist), "Found unreachable src/ modules!"
    max_dist = max(dist)

    sec_counts = collections.Counter(m["sec"] for m in mod_stats)
    sec_new_counts = collections.Counter(m["sec"] for m in mod_stats if m["tier"] == "new")
    sec_lib_counts = collections.Counter(m["sec"] for m in mod_stats if m["tier"] == "lib")
    sec_code = collections.Counter()
    for m in mod_stats:
        sec_code[m["sec"]] += m["code"]

    gap = 0.036
    usable = TWO_PI - gap * len(SECTORS)
    weights = [max(16, sec_counts[i]) ** 0.68 for i in range(len(SECTORS))]
    w_sum = sum(weights)
    cur_ang = math.radians(-105.0)
    sec_arcs = {}
    terr_out = []
    for i, (sid, label, short, col_key) in enumerate(SECTORS):
        span = usable * (weights[i] / w_sum)
        a0, a1 = cur_ang, cur_ang + span
        sec_arcs[i] = (a0, a1)
        terr_out.append({
            "id": sid,
            "label": label,
            "short": short,
            "files": sec_counts[i],
            "newFiles": sec_new_counts[i],
            "libFiles": sec_lib_counts[i],
            "codeLines": sec_code[i],
            "color": col_key,
            "a0": round(a0, 4),
            "a1": round(a1, 4),
        })
        cur_ang = a1 + gap

    by_sec_tier = collections.defaultdict(list)
    for m in mod_stats:
        by_sec_tier[(m["sec"], m["tier"])].append(m)

    clusters_out = []
    for sec_i in range(len(SECTORS)):
        a0, a1 = sec_arcs[sec_i]
        pad = min(0.025, (a1 - a0) * 0.06)
        ua0, ua1 = a0 + pad, a1 - pad
        for tier, r_min, r_max in [("new", 262.0, 404.0), ("lib", 452.0, 666.0)]:
            grp = by_sec_tier[(sec_i, tier)]
            if not grp:
                continue
            by_sub = collections.defaultdict(list)
            for m in grp:
                by_sub[m["sub"]].append(m)
            subs = sorted(by_sub.keys())
            sub_weights = [len(by_sub[s]) ** 0.85 for s in subs]
            sw_sum = sum(sub_weights)
            sub_gap = 0.012 if len(subs) > 1 else 0.0
            sub_usable = max(0.02, (ua1 - ua0) - sub_gap * (len(subs) - 1))
            sa = ua0
            for si, sub in enumerate(subs):
                sspan = sub_usable * (sub_weights[si] / sw_sum)
                sa0, sa1 = sa, sa + sspan
                sa = sa1 + sub_gap
                items = sorted(by_sub[sub], key=lambda x: (dist[x["idx"]], x["mod"]))
                n_it = len(items)
                cidx = len(clusters_out)

                n_rings = max(1, min(6, int(math.ceil(math.sqrt(n_it * 0.75)))))
                ring_buckets = [[] for _ in range(n_rings)]
                for k_i, it in enumerate(items):
                    r_slot = min(n_rings - 1, int((k_i / max(1, n_it)) * n_rings))
                    ring_buckets[r_slot].append(it)

                cx_sum = cy_sum = 0.0
                for ri, bucket in enumerate(ring_buckets):
                    if not bucket:
                        continue
                    frac_r = (ri + 0.5) / n_rings if n_rings > 1 else 0.45
                    r_base = r_min + frac_r * (r_max - r_min)
                    nb_k = len(bucket)
                    for bi, it in enumerate(bucket):
                        frac_a = (bi + 0.5) / nb_k
                        r_off = ((bi % 2) - 0.5) * min(11.0, (r_max - r_min) / max(3, n_rings * 2.2))
                        ang = sa0 + frac_a * (sa1 - sa0)
                        rad = max(r_min, min(r_max, r_base + r_off))
                        x = rad * math.cos(ang)
                        y = rad * math.sin(ang)
                        it["x"] = round(x, 1)
                        it["y"] = round(y, 1)
                        it["cidx"] = cidx
                        cx_sum += x
                        cy_sum += y

                short_sub = sub.split("/", 1)[1] if "/" in sub else sub
                clusters_out.append([
                    sec_i,
                    0 if tier == "new" else 1,
                    n_it,
                    sum(x["code"] for x in items),
                    round(cx_sum / n_it, 1),
                    round(cy_sum / n_it, 1),
                    short_sub,
                    sub,
                ])

    root_cidx = len(clusters_out)
    clusters_out.append([0, 0, 2, 19, 0.0, 0.0, "Main", "root"])
    for m in by_sec_tier[(0, "root")]:
        m["cidx"] = root_cidx
        if m["mod"] == "Main":
            m["x"], m["y"] = 0.0, 0.0
        else:
            m["x"], m["y"] = 24.0, -34.0

    reach = {}
    for i in range(len(src_entries)):
        seen = set()
        stk = list(adj_in[i])
        while stk:
            u = stk.pop()
            if u not in seen:
                seen.add(u)
                stk.extend(adj_in[u])
        reach[i] = seen

    lm_nodes = []
    for lid, mod, decl, title, grp, desc in LANDMARKS:
        fi = mod_to_idx[mod]
        m = mod_stats[fi]
        raw_lines = src_entries[fi][4].splitlines()
        ln = find_decl_line(raw_lines, decl)
        excerpt = extract_excerpt(raw_lines, ln)
        lm_nodes.append({
            "id": lid,
            "mod": mod,
            "fi": fi,
            "sec": m["sec"],
            "decl": decl,
            "t": title,
            "g": grp,
            "d": dist[fi],
            "ln": ln,
            "col0": m["col0"],
            "col1": m["col1"],
            "desc": desc,
            "code": excerpt,
        })

    ring_assign = {}
    for idx_l, lm in enumerate(lm_nodes):
        if lm["id"] == "main-rh":
            ring_assign[idx_l] = 0
        elif lm["id"] in ("main-grh", "stmts", "new-grh", "prime-rpow", "star-ineq"):
            ring_assign[idx_l] = 1
        elif lm["id"] in ("short-forms", "enough-forms", "height-row", "rem-eq", "long-forms", "covol-fam",
                          "onesided", "window-dodge", "polar-err", "data-exist", "prod-formula", "fit-twists"):
            ring_assign[idx_l] = 2
        else:
            ring_assign[idx_l] = 3

    ring_radii = {0: 0.0, 1: 72.0, 2: 136.0, 3: 204.0}
    by_ring = collections.defaultdict(list)
    for idx_l, r_id in ring_assign.items():
        by_ring[r_id].append(idx_l)

    for r_id, idxs in by_ring.items():
        if r_id == 0:
            lm_nodes[idxs[0]]["x"] = 0.0
            lm_nodes[idxs[0]]["y"] = 0.0
            continue

        def target_ang(i_l):
            m = mod_stats[lm_nodes[i_l]["fi"]]
            if m["x"] == 0 and m["y"] == 0:
                a0, a1 = sec_arcs[m["sec"]]
                return 0.5 * (a0 + a1)
            return math.atan2(m["y"], m["x"]) % TWO_PI

        idxs.sort(key=target_ang)
        n_r = len(idxs)
        base_a = target_ang(idxs[0])
        rad = ring_radii[r_id]
        for k_i, i_l in enumerate(idxs):
            unif_a = (base_a + TWO_PI * (k_i / n_r)) % TWO_PI
            nat_a = target_ang(i_l)
            diff = (nat_a - unif_a + math.pi) % TWO_PI - math.pi
            ang = unif_a + 0.25 * diff
            lm_nodes[i_l]["x"] = round(rad * math.cos(ang), 1)
            lm_nodes[i_l]["y"] = round(rad * math.sin(ang), 1)

    for r_id in (1, 2, 3):
        idxs = by_ring[r_id]
        rad = ring_radii[r_id]
        min_ang = 32.0 / rad
        angs = [math.atan2(lm_nodes[i]["y"], lm_nodes[i]["x"]) % TWO_PI for i in idxs]
        order = sorted(range(len(idxs)), key=lambda k: angs[k])
        for _ in range(12):
            for p in range(len(order)):
                q_p = (p + 1) % len(order)
                i1, i2 = order[p], order[q_p]
                d_a = (angs[i2] - angs[i1]) % TWO_PI
                if d_a < min_ang:
                    push = 0.5 * (min_ang - d_a)
                    angs[i1] = (angs[i1] - push) % TWO_PI
                    angs[i2] = (angs[i2] + push) % TWO_PI
        for k, i_l in enumerate(idxs):
            lm_nodes[i_l]["x"] = round(rad * math.cos(angs[k]), 1)
            lm_nodes[i_l]["y"] = round(rad * math.sin(angs[k]), 1)

    CURATED_LINKS = [
        ("main-grh", "main-rh"), ("stmts", "main-grh"), ("new-grh", "main-rh"), ("new-grh", "main-grh"),
        ("prime-rpow", "new-grh"), ("onesided", "new-grh"),
        ("star-ineq", "prime-rpow"), ("window-dodge", "prime-rpow"), ("data-exist", "prime-rpow"), ("rem-eq", "prime-rpow"),
        ("covol-fam", "star-ineq"), ("long-forms", "star-ineq"),
        ("short-forms", "covol-fam"), ("enough-forms", "covol-fam"),
        ("height-row", "short-forms"), ("seesaw", "short-forms"), ("col-local", "short-forms"),
        ("filling", "enough-forms"), ("few-trans", "enough-forms"),
        ("prod-formula", "long-forms"), ("fit-twists", "long-forms"), ("lift-vol-ht", "long-forms"),
        ("crude-rows", "long-forms"), ("one-det", "long-forms"),
        ("polar-err", "onesided"), ("lib-qtwist", "onesided"), ("polar-err", "window-dodge"),
        ("lib-landau", "polar-err"), ("lib-cs", "jet-div"), ("lib-cs", "height-row"),
        ("behrend", "data-exist"), ("has-log-bound", "data-exist"),
        ("stage-cut", "seesaw"), ("filling", "seesaw"), ("filling", "lift-vol-ht"),
        ("jet-div", "col-local"), ("twisted-hecke", "col-local"),
        ("moments", "filling"), ("real-place", "moments"),
        ("good-transfer", "lift-vol-ht"), ("good-transfer", "filling"), ("exchange", "crude-rows"),
        ("patching", "fit-twists"), ("long-gap", "fit-twists"), ("lib-sha", "fit-twists"),
        ("lib-siegel", "crude-rows"), ("lib-rallis", "crude-rows"),
        ("lib-galois", "fit-twists"), ("lib-crys", "lib-galois"), ("lib-base", "has-log-bound"),
    ]
    lm_by_id = {lm["id"]: i for i, lm in enumerate(lm_nodes)}
    lm_edges = []
    for src_id, dst_id in CURATED_LINKS:
        u, v = lm_by_id[src_id], lm_by_id[dst_id]
        fi_u, fi_v = lm_nodes[u]["fi"], lm_nodes[v]["fi"]
        assert fi_u == fi_v or fi_u in reach[fi_v], f"Unverified edge {src_id} ({lm_nodes[u]['mod']}) -> {dst_id} ({lm_nodes[v]['mod']})"
        lm_edges.append([u, v])

    files_out = []
    for m in mod_stats:
        t_code = 0 if m["tier"] == "root" else (1 if m["tier"] == "new" else 2)
        files_out.append([
            m["mod"],
            m["cidx"],
            m["sec"],
            t_code,
            m["lines"],
            m["code"],
            m["thms"],
            dist[m["idx"]],
            m["x"],
            m["y"],
            m["col0"],
            m["col1"],
            m["imps"],
            m["summary"],
        ])

    ribbon_out = []
    for fpath, es, ee, content in entries:
        tl, nb, cl = count_lines(content)
        if fpath.startswith("src/") and fpath.endswith(".lean"):
            mod = fpath[4:-5].replace("/", ".")
            fi = mod_to_idx[mod]
            ribbon_out.append([fpath, es, ee, tl, cl, mod_stats[fi]["sec"], fi])
        else:
            ribbon_out.append([fpath, es, ee, tl, cl, -1, -1])

    bands = []

    def band_key(fpath):
        if fpath.startswith("src/Lib/"):
            return ("Lib/" + fpath.split("/")[2], "lib", SUBFOLDER_TO_SECTOR["Lib/" + fpath.split("/")[2]])
        if fpath.startswith("src/New/"):
            p = fpath.split("/")
            sub = "New/Main" if len(p) == 3 and p[2].endswith(".lean") else "New/" + p[2]
            return (sub, "new", SUBFOLDER_TO_SECTOR[sub])
        if fpath.startswith("src/"):
            return ("src/Main", "root", 0)
        return ("Meta & Docs", "meta", -1)

    for fpath, es, ee, content in entries:
        lbl, kind, sec = band_key(fpath)
        if bands and bands[-1]["label"] == lbl:
            bands[-1]["col1"] = ee
            bands[-1]["files"] += 1
        else:
            bands.append({"label": lbl, "kind": kind, "sec": sec, "col0": es, "col1": ee, "files": 1})

    atlas = {
        "meta": {
            "minimalRepo": "1337isnot1337/riemann-hypothesis-minimal",
            "minimalCommit": MINIMAL_COMMIT,
            "compactRepo": "lsernau/grh-lean",
            "compactCommit": COMPACT_COMMIT,
            "lineChars": parsed["line_chars"],
            "lineBytes": parsed["line_bytes"],
            "headerChars": parsed["header_end"],
            "trailerStart": parsed["trailer_start"],
            "trailerChars": parsed["trailer_chars"],
            "totalEntries": len(entries),
            "srcFiles": len(src_entries),
            "libFiles": sum(1 for m in mod_stats if m["tier"] == "lib"),
            "newFiles": sum(1 for m in mod_stats if m["tier"] == "new"),
            "totalLines": total_lines_src,
            "codeLines": total_code_src,
            "theorems": total_thms,
            "defs": total_defs,
            "edges": sum(len(a) for a in adj_in),
            "newToLibEdges": new_to_lib,
            "libToNewEdges": lib_to_new,
            "maxDist": max_dist,
            "headerSnippet": parsed["raw_src"][:parsed["header_end"]],
            "trailerSnippet": parsed["raw_src"][parsed["trailer_start"]:],
        },
        "world": {
            "radius": 690,
            "wallR": 428,
            "newR": [254, 412],
            "libR": [444, 676],
            "maxDist": max_dist,
        },
        "territories": terr_out,
        "clusters": clusters_out,
        "files": files_out,
        "landmarks": lm_nodes,
        "edges": lm_edges,
        "ribbon": ribbon_out,
        "bands": bands,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(atlas, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    sz = OUT.stat().st_size
    print(f"Wrote {OUT} ({sz:,} bytes = {sz/1024:.1f} KB)")
    print(f"Verified: {len(src_entries)} src modules, {len(lm_nodes)} landmarks, {len(lm_edges)} verified spine arcs, {atlas['meta']['edges']} real import edges, {len(ribbon_out)} ribbon entries, {len(bands)} ribbon bands")


if __name__ == "__main__":
    main()
