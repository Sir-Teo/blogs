---
layout: post
title: "Unpacking the one-line Lean proof of the Riemann Hypothesis"
description: >-
  An interactive observatory and concise walkthrough of
  1337isnot1337/riemann-hypothesis-minimal: one 7,279,198-character line of
  Lean 4 that unpacks into Luke Sernau and Anthropic's 228× compressed,
  794-module proof of the Riemann Hypothesis and Dirichlet GRH.
image: /assets/social/unpacking-the-one-line-lean-proof-of-the-riemann-hypothesis.png
date: 2026-11-30 01:00:00 -0500
excerpt: >-
  Five days after Alpöge's 17.4-million-line Riemann Hypothesis archive, a
  228× smaller rewrite landed in 76,149 lines of Lean 4—and a day later, all
  807 files were packed onto a single 7.28-million-character line. Here is the
  entire line unpacked in one interactive observatory.
links:
  - title: OneLineRH.lean
    url: https://github.com/1337isnot1337/riemann-hypothesis-minimal
  - title: grh-compact
    url: https://github.com/lsernau/grh-lean
  - title: First walkthrough
    url: /blogs/2026/11/21/walking-through-the-lean-proof-of-the-riemann-hypothesis.html
styles:
  - /assets/css/riemann-minimal.css
scripts:
  - /assets/js/riemann-minimal.js
---

In our [previous walkthrough]({{ '/2026/11/21/walking-through-the-lean-proof-of-the-riemann-hypothesis.html' | relative_url }}), we mapped Levent Alpöge and Claude's November 20, 2026 proof of the Riemann Hypothesis: 175,187 comment-free Lean files and 17,374,215 lines of code. Five days later, on November 25, Luke Sernau and colleagues at Anthropic—again with Claude—released [`lsernau/grh-lean`](https://github.com/lsernau/grh-lean), rewriting the entire argument from scratch into a clean library (`grh/`) and a hyper-compressed edition (`grh-compact/`) spanning **794 source files and 76,149 lines of Lean 4 code**—a **228× reduction**.

One day after that, on November 26, Cinna Davis published [`1337isnot1337/riemann-hypothesis-minimal`](https://github.com/1337isnot1337/riemann-hypothesis-minimal): a single file, `OneLineRH.lean`, **one physical line tall** and **7,279,198 characters wide**.

Below is the entire line unpacked directly from commit `a035fea0`. Scrub the top ribbon to jump to any character column across all **807 embedded files**, press <a class="act" href="#ol-mega" data-unpack-demo="1"><code>⇄ Line 1</code></a> to watch all **794 `src/` modules** collapse onto physical line 1 and unfold back into their concentric radial cosmos, or click any star or theorem to trace its **1,398 real `import` edges** and toggle between verbatim Lean 4 and its raw escaped line-1 tuple.

<figure class="fig wide ol-fig" id="ol-mega" data-atlas="{{ '/assets/data/riemann-minimal/atlas.json' | relative_url }}" style="--reserve: 670px">
<figcaption>The complete <code>OneLineRH.lean</code> observatory: top, the exact 7,279,198-character physical line across all 807 embedded files; below, all 794 <code>src/</code> Lean modules and 1,398 real <code>import</code> edges arranged into an outer <code>src/Lib/</code> halo (573 files), a dashed zero-backflow wall (0 imports <code>Lib → New</code>, 102 bridges <code>New → Lib</code>), a middle <code>src/New/</code> proof ring (219 files), and 45 inner spine landmarks converging into the 13 lines of <code>src/Main.lean</code>. Click any star, theorem, or ribbon column to inspect its Lean 4 proof and <code>Raw line 1</code> literal; press <code>⇄ Line 1</code> (<code>U</code>) or <code>▶ Cascade</code> (<code>Space</code>).</figcaption>
</figure>

## Inside Line 1

`OneLineRH.lean` does not concatenate 794 modules into one giant Lean namespace—the elaborator would run out of memory long before finishing. It is a **self-extracting Lean 4 archive** (7,663,685 UTF-8 bytes) split into three ranges on line 1: a **260-char header** (`cols 0–259`) declaring `def proofSources : Array (String × String) := #[`, a **7,278,231-char payload** (`cols 260–7,278,490`) holding all **807 `(path, content)` pairs** in lexicographical order with just **2.16% escaping overhead**, and a **707-char `main` trailer** (`cols 7,278,491–7,279,197`) written with brace-delimited `do { ... }` blocks so it needs zero newlines.

That alphabetical sort makes the ribbon above an unintended map of the proof: `src/Lib/` occupies columns `85,786–4,967,427` (67.0% of the line), <a class="act" href="#ol-mega" data-mod="Main" data-raw="1"><code>src/Main.lean</code></a> lands right at the hinge (`col 4,967,428`), `src/New/` fills `4,967,976–7,277,744` (31.7%), and the 16-line specification <a class="act" href="#ol-mega" data-mod="Statements" data-raw="1"><code>src/Statements.lean</code></a> sits at the very end (`col 7,277,745`). Running `lean --run OneLineRH.lean grh-compact --build` writes the byte-identical project tree to disk and builds it normally with Lake.

## How 17.4M lines shrank 228×

Packing 807 files onto one line is neat; shrinking **17,374,215 lines** to **76,149 code lines** is the real breakthrough. Three changes visible directly in the observatory drove the 228× compression:

- **Zero dead code and a one-way wall:** All 794 `src/` modules are reachable from <a class="act" href="#ol-mega" data-lm="main-rh"><code>Main.lean</code></a> in at most **22 hops** (hit <a class="act" href="#ol-mega" data-cascade-demo="1"><code>▶ Cascade</code></a> to watch the graph verify inward). The outer ring—**`src/Lib/`** (573 files, 51,280 code lines, indexed against 196 papers in `REFERENCES.md`)—imports **zero** files from `src/New/`, while the inner ring—**`src/New/`** (219 files, 24,850 code lines)—crosses the dashed wall along exactly **102 bridge imports**. Where the November 20 archive expanded 99,187 files of `AbelianVarietyTheory`, `grh-compact` uses clean modular interfaces.
- **Lean 4.35 automation:** Modern tactics replace megabytes of hand-built proof terms—`simp` (12,789×), `grind` (2,713×), `grw` (1,330×), `aesop` (1,258×), `fun_prop` (1,166×), `field` (725×), `bound` (581×), and `lia` (349×). Even the most-imported module, <a class="act" href="#ol-mega" data-lm="lib-base"><code>Lib.General.LinearAlgebra.Base</code></a>, exists to tune `simp`/`grind` priorities globally, while <a class="act" href="#ol-mega" data-lm="has-log-bound"><code>HasLogBound</code></a> solves scale-ladder inequalities automatically via typeclass inference.
- **One surprise survived:** On November 21 we guessed Behrend's 1946 digit sphere would vanish in a rewrite. It didn't—<a class="act" href="#ol-mega" data-lm="behrend"><code>exists_three_term_free</code></a> still uses a Behrend sphere to pick thick infinite places free of short multiplicative relations.

## The spine: A, B, C and `(⋆)`

The entire top-level proof now fits in **204 lines** of <a class="act" href="#ol-mega" data-mod="New.Main"><code>src/New/Main.lean</code></a>. It squeezes one positive number—the normalized logarithmic covolume $$(V + 2\delta)/D$$ of a space of automorphic rows of dimension $$D = \operatorname{rowDim}$$—between three pillars:

- **Theorem A (<a class="act" href="#ol-mega" data-lm="short-forms"><code>short_forms</code></a>) & Theorem B (<a class="act" href="#ol-mega" data-lm="enough-forms"><code>enough_forms</code></a>):** Combining the $$m$$-step <a class="act" href="#ol-mega" data-lm="seesaw">seesaw identity</a>, local <a class="act" href="#ol-mega" data-lm="col-local">column divisibility</a>, and $$p$$-adic <a class="act" href="#ol-mega" data-lm="jet-div">Schur-jet bounds</a> caps the height of projected Poincaré lifts by $$\exp(h_{\mathrm{main}} - m\cdot\mathrm{rem} + L)$$, while <a class="act" href="#ol-mega" data-lm="filling"><code>FillingTheorem</code></a> and greedy covering (<a class="act" href="#ol-mega" data-lm="few-trans"><code>exists_few_translates</code></a>) select enough independent rows to bound $$(V + 2\delta)/D$$ from above.
- **Theorem C (<a class="act" href="#ol-mega" data-lm="long-forms"><code>integral_forms_long</code></a>):** For every prime $$\ell$$ and $$\iota : \mathbb{C} \simeq \overline{\mathbb{Q}}_\ell$$, <a class="act" href="#ol-mega" data-lm="fit-twists"><code>exists_isFitFamily</code></a> builds a fit $$m$$-fold twist using <a class="act" href="#ol-mega" data-lm="lib-galois">Galois avatars</a>, <a class="act" href="#ol-mega" data-lm="lib-crys">crystalline limits</a>, <a class="act" href="#ol-mega" data-lm="patching">Taylor–Wiles ties</a>, and <a class="act" href="#ol-mega" data-lm="lib-sha">odd-Sha bounds</a>. Applying the **product formula on $$\mathbb{Q}$$** (<a class="act" href="#ol-mega" data-lm="prod-formula"><code>HeightLe.nonneg</code></a>) forces the matching lower bound $$D(h_{\mathrm{main}} - 3L) \le V + 2\delta$$.

Squeezing Theorems A, B, and C inside <a class="act" href="#ol-mega" data-lm="star-ineq"><code>star_inequality</code></a> cancels the towering main term $$h_{\mathrm{main}} = m k \mathfrak{U}$$ identically, leaving

$$
m \cdot \mathrm{rem} \;\le\; f\, a\, (\log b)^5. \tag{$\star$}
$$

Setting $$m \in [\sqrt{x}, 2\sqrt{x}]$$, dodging the second scale $$x_1$$ inside $$[t, t^2]$$ via <a class="act" href="#ol-mega" data-lm="window-dodge"><code>exists_window_sub_mul_le</code></a>, and dividing by $$m$$ sharpens the November 20 exponent from $$9\varepsilon$$ down to **$$8\varepsilon$$** (<a class="act" href="#ol-mega" data-lm="prime-rpow"><code>eventually_primeError_le_rpow</code></a>):

$$
R_{N_0}(x) \;\le\; x^{8\varepsilon - 1/2}.
$$

Finally, <a class="act" href="#ol-mega" data-lm="new-grh"><code>New.grh</code></a> picks $$\varepsilon = (\min(\operatorname{Re}\rho, 1) - \frac{1}{2})/51$$, twists away from $$\rho$$ (<a class="act" href="#ol-mega" data-lm="lib-qtwist"><code>exists_entireL_quadTwist_ne_zero</code></a>), and hands the one-sided ceiling to <a class="act" href="#ol-mega" data-lm="lib-landau"><code>IsPolar.landau</code></a> for an immediate contradiction.

## Trust boundary

Grepping the unpacked archive for `sorry` returns **5 hits**—all inside top-level `Challenge.lean`, which is **not** part of the proof (`src/` has **0 `sorry`** across all 794 files). `Challenge.lean` is the specification stub required by Comparator (`comparator.json`, `enable_nanoda: true`) so the verifier can confirm `Main.lean` proves the exact Mathlib-only signatures in `Statements.lean`.

Unlike the November 20 archive, `src/` contains **0 `axiom`**, **0 `native_decide`**, **0 `unsafe`**, and **0 `kexactB`/`run_tac`** elaborator shortcuts—every exported theorem depends strictly on `[propext, Classical.choice, Quot.sound]`, checked on Lean `v4.35.0` and Comparator's Rust `nanoda` kernel. In six days, a 17.4-million-line machine artifact shrank into 76,149 readable lines small enough to fit on a single line of Lean 4—and clean enough to explore node by node above.

<details class="rh-methods" markdown="1">
<summary>Sources, verification audit, and atlas construction</summary>

Every offset, line tally, tactic count, and import arc in this post was parsed directly from `OneLineRH.lean`:

- **One-line archive:** Cinna Davis, [`1337isnot1337/riemann-hypothesis-minimal`](https://github.com/1337isnot1337/riemann-hypothesis-minimal) (`a035fea0`, Nov 26, 2026): 1 physical line, 7,279,198 chars (7,663,685 UTF-8 bytes), 807 embedded files (260-char header, 7,278,231-char payload, 707-char `main`, 2.16% escape overhead).
- **Upstream compact proof:** Luke Sernau and colleagues at Anthropic with Claude, [`lsernau/grh-lean`](https://github.com/lsernau/grh-lean) (`72fead10`, `grh-compact/`, Nov 25, 2026): 794 `src/` files (573 `Lib`, 219 `New`, `Main`, `Statements`), 112,827 total lines (76,149 code lines), 7,093 theorems/lemmas, 1,398 internal imports (100% reachable, max depth 22, 0 `Lib → New`, 102 `New → Lib`), Lean `v4.35.0`, Mathlib `56a00585`, Comparator `v4.35.0` (`nanoda`).
- **Observatory build:** `_tools/riemann-minimal/build_atlas.py` parses `OneLineRH.lean` directly, extracts exact `[col0, col1]` offsets and all 1,398 `import` edges, verifies transitive reachability for all 50 curated spine arcs, and emits the 277 KB JSON atlas. Verbatim Lean 4 files load on demand from `lsernau/grh-lean@72fead10`.

[Atlas dataset (JSON)]({{ '/assets/data/riemann-minimal/atlas.json' | relative_url }})

</details>
