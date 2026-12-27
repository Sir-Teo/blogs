---
layout: post
title: "Unpacking the one-line Lean proof of the Riemann Hypothesis"
summary: "One line, 7,279,198 characters. I unpacked all 807 files to see what actually got shorter."
description: >-
  How a 17.4-million-line Lean proof of the Riemann Hypothesis shrank 228× and
  then fit on one line, with six interactive figures of how it works.
image: /assets/social/unpacking-the-one-line-lean-proof-of-the-riemann-hypothesis.png
date: 2026-11-30 01:00:00 -0500
series: lean
tags: [lean, riemann hypothesis, number theory, formal verification]
excerpt: >-
  Six days after Levent Alpöge's 17.4-million-line Riemann Hypothesis archive,
  a 228× smaller rewrite landed in 76,149 lines of Lean 4, then packed onto one
  physical line. I unpacked all 807 files, audited every edition, and built six
  interactive visuals of how the compact proof works.
links:
  - title: OneLineRH.lean
    url: https://github.com/1337isnot1337/riemann-hypothesis-minimal
  - title: grh-lean
    url: https://github.com/lsernau/grh-lean
  - title: First walkthrough
    url: /blogs/2026/11/21/walking-through-the-lean-proof-of-the-riemann-hypothesis.html
styles:
  - /assets/css/riemann-minimal.css
scripts:
  - /assets/js/riemann-minimal.js
---

Six days after Levent Alpöge and Claude released a 17.4-million-line Lean proof of the Riemann Hypothesis, Cinna Davis published [`OneLineRH.lean`](https://github.com/1337isnot1337/riemann-hypothesis-minimal). The file is **one line tall** and **7,279,198 characters wide**.

How much shorter did the proof get? The single line unpacks itself. To measure the real reduction, you have to go back a day.

Luke Sernau and his colleagues at Anthropic, working with Claude ([`lsernau/grh-lean`](https://github.com/lsernau/grh-lean)), rewrote the proof from scratch into a readable 299,902-line library (`grh/`) and a **76,149-line** compact edition (`grh-compact/`). That’s a **228× reduction**.

I unpacked all 807 files from `OneLineRH.lean`, verified every byte against `grh-compact/`, audited both Anthropic editions, and tested the proof's inequalities numerically. Six interactive figures below show how it shrank and how the proof locks every nontrivial zero onto $$\operatorname{Re} s = \tfrac{1}{2}$$.

## Two compressions, not one

Rewriting the [November 20 archive]({{ '/2026/11/21/walking-through-the-lean-proof-of-the-riemann-hypothesis.html' | relative_url }}) into `grh/` cut 58× by replacing 175,187 comment-free files with 803 clean modules. Shrinking `grh/` to `grh-compact/` cut another 3.94× while still proving the same five exported theorems.

Compare the four editions and tactic jumps below, or open the <a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"main"}'>Line-1 X-Ray</a> to scrub the physical line and inspect escaped tuples beside their decoded Lean 4 source.

<figure class="fig wide rm-fig" id="rm-editions" data-src="{{ '/assets/data/riemann-minimal/data.json' | relative_url }}" style="--reserve: 495px">
  <figcaption>
    <strong>Four editions and the Line-1 microscope.</strong> <em>Tab 1:</em> code lines across all four releases (left) and Lean 4.35 tactic density per 1,000 lines from <code>grh/</code> to <code>grh-compact/</code> (right). <em>Tab 2:</em> all 7,279,198 characters of <code>OneLineRH.lean</code> with live raw-versus-decoded inspection.
  </figcaption>
</figure>

`grh-compact/` packs **more** total `grind` calls (2,713 vs. 1,779) into a quarter as many lines, alongside 13× denser `aesop`, 14× denser `bound`, and 11,141 fewer theorems and lemmas.

`OneLineRH.lean` then stores all 807 files as escaped string pairs (2.17% overhead, 807/807 SHA-256 identical) in alphabetical order, placing `src/Lib/` across the first 67%, <a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"main"}'>`src/Main.lean`</a> at the hinge (column 4,967,428), and `src/New/` across the final third.

## Counting non-split primes to trap zeros

The proof never hunts for zeros directly. It picks an imaginary quadratic field $$K = \mathbb{Q}(\sqrt{-d})$$ with prime $$d \equiv 7 \pmod 8$$ and tracks a weighted error over prime powers $$\nu \equiv 1 \pmod M$$ that do **not** split in $$K$$:

$$
R_M(x) \;=\; \sum_{\substack{\nu \le x \\ \nu \equiv 1 \pmod M}} \Lambda(\nu)\bigl(1 - \chi_K(\nu)\bigr)\!\left(\frac{1}{\nu} - \frac{1}{x}\right) - \frac{\log x}{\varphi(M)} - c_M.
$$

Here $$\Lambda(\nu)$$ is $$\log p$$ on prime powers $$p^k$$ (zero elsewhere), $$\chi_K(\nu) = (\nu/d)$$ is the Legendre symbol, and $$c_M$$ is the exact constant offset so $$R_M(x)$$ oscillates around zero.

Try <a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":false}'>injecting an off-line zero at Re ρ = 0.72</a> to watch its growing wave, drawn about 45 times its true size, break through the one-sided ceiling $$x^{8\varepsilon - 1/2}$$, then toggle <a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":true}'>Simulate bad d</a> to see a bad quadratic twist erase the spike.

<figure class="fig wide rm-fig" id="rm-primes" style="--reserve: 515px">
  <figcaption>
    <strong>Prime detector and Landau's one-sided trap.</strong> <em>Left:</em> real sieved $$\sqrt{x}\,R_M(x)$$ up to 500,000 against a ceiling drawn as $$0.65\,x^{8\varepsilon}$$. The injected off-line wave is exaggerated about 45× so the breach is visible by 500,000; at true size, a zero at $$\operatorname{Re}\rho = 0.72$$ would not reach this ceiling until $$x$$ is around $$10^{11}$$. <em>Right:</em> critical strip showing real zeta zeros, movable $$\rho$$ and $$1-\rho$$, and the zero-free zone $$\operatorname{Re} s > \tfrac{1}{2} + 8\varepsilon$$.
  </figcaption>
</figure>

Any zero $$\rho = \beta + i\gamma$$ right of $$\tfrac{1}{2}$$ drives a wave growing like $$x^{\beta - 1/2}$$. Setting $$\varepsilon = (\min(\beta, 1) - \tfrac{1}{2})/51$$ puts $$8\varepsilon < \beta - \tfrac{1}{2}$$, letting the wave outrun the ceiling unless the twisted $$L$$-function also vanishes at $$\rho$$ and cancels the pole residue. A zero-density lemma (`exists_entireL_quadTwist_ne_zero`) picks a prime $$d$$ where $$\tilde L(\chi\chi_K, \rho) \neq 0$$, and Landau's lemma finishes the contradiction.

## The covolume vise: Theorems A, B, and C

The top-level proof fits in 204 lines of `src/New/Main.lean`. Three theorems give upper and lower bounds on a single quantity, the normalized log-covolume $$(V + 2\delta)/D$$. Here we have $$D$$ automorphic target forms ("rows") sent through $$m$$ iterated theta lifts. The term $$V$$ bounds Euclidean volume, and $$\delta$$ bounds prime denominators.

- **Theorem A (`short_forms`):** An $$m$$-step seesaw identity and $$p$$-adic jet divisibility shrink the lifts, pushing the upper bound down by $$-m\cdot\mathrm{rem}$$.
- **Theorem B (`enough_forms`):** Translates of those short forms spread across the target space, spanning at least $$(1 - 4/b^2)D$$ independent rows at modest denominator cost.
- **Theorem C (`integral_forms_long`):** Fit $$m$$-fold twists at every prime $$\ell$$ tie the lifts to Galois representations and Selmer bounds. The **product formula on $$\mathbb{Q}$$** ($$\log\lvert q\rvert_\infty + \sum_p \log\lvert q\rvert_p = 0$$) stops total height from dropping below zero, locking the lower bound at $$h_{\mathrm{main}} - 3L$$.

Press <a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"vise","animate":true}'>▶ Cancel 4 main terms</a> to watch the shared terms cancel, leaving $$(\star)$$. Drag the chain exponent $$a$$ off $$0.50$$ to see where $$\tfrac{1}{2}$$ enters. Or open <a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"product","pf":1}'>Product Formula</a> to inspect the exact Archimedean-versus-$$p$$-adic balance.

<figure class="fig wide rm-fig" id="rm-squeeze" style="--reserve: 530px">
  <figcaption>
    <strong>Inside <code>star_inequality</code>.</strong> <em>Tab 1:</em> 3D covolume vise clamping $$(V + 2\delta)/D$$ between Theorems A+B and C, alongside the $$m = x^a$$ tug-of-war and 4-step cancellation ledger. <em>Tab 2:</em> exact product-formula balance powering <code>HeightLe.nonneg</code>.
  </figcaption>
</figure>

Cancelling the main term $$h_{\mathrm{main}} = m k \mathfrak{U}$$ between the two jaws leaves one line:

$$
m \cdot \mathrm{rem} \;\le\; f\, a\, (\log b)^5. \tag{$\star$}
$$

Dividing by $$m$$ yields the square-root saving $$x^{-1/2}$$: shorter chains leave too much truncation error ($$x/m$$), longer chains pay too much lift cost ($$m$$), and balancing them locks $$m \in [\sqrt{x}, 2\sqrt{x}]$$.

## Behrend's sphere and greedy covering

In November I guessed that **Behrend’s 1946 digit sphere** would disappear as the proof got shorter. I was wrong. It’s the first of two elementary constructions worth a closer look. To pick thick infinite places free of short multiplicative relations $$\varphi(\tau/\sigma)^j = \varphi(\rho/\sigma)^i$$, `exists_three_term_free` places lattice points on a sphere inside a cube and encodes them in a wide base $$B$$. A line meets a sphere at most twice, so no three vectors are collinear, and wide digits prevent carries.

Orbit the 3D sphere below, then try <a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":true,"base":24}'>adding the midpoint (1,1,1)</a> or <a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":false,"base":3}'>shrinking the base to 3</a> to trigger 48 forbidden collisions. Switch to <a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"covering","eta":0.04}'>Wolsey Greedy Covering</a> to watch Theorem B's 15-line logarithmic potential prove coverage.

<figure class="fig wide rm-fig" id="rm-geometry" style="--reserve: 530px">
  <figcaption>
    <strong>Combinatorics inside the proof.</strong> <em>Tab 1:</em> drag-to-orbit 3D Behrend sphere (0/1,440 collisions at base 24; 48 collisions if you break the sphere or shrink to base 3). <em>Tab 2:</em> Theorem B's greedy covering (<code>exists_few_translates</code>), tracking span and the non-increasing Lyapunov sum $$\#t\cdot k + \psi(F_t)$$.
  </figcaption>
</figure>

For Theorem B, `exists_few_translates` tracks a single potential, $$\psi(F) = 5D\log\bigl(1 + (1 - \varphi)/\eta\bigr)$$. Because translates are spread, each greedy pick drops $$\psi$$ by at least the source dimension $$k$$, guaranteeing $$(1 - 4\eta)D$$ rows inside $$5D\log(1 + 1/\eta)$$ dimensions. At $$D = 120, k = 12, \eta = 0.04$$, worst-case spread finishes in 48 steps against a 163-step budget; random $$\mathbb{F}_2$$ translates reach 100% in 14 steps.

## How `grh-compact` deleted the Prime Number Theorem

Inequality $$(\star)$$ mixes the prime error at $$x$$ with a much larger scale $$x_1$$:

$$
\mathrm{rem} \;=\; a\Bigl(\#\mathrm{thick}\,\bigl(R_{N_0}(x) - R_{N_0}(x_1)\bigr) + \#\mathrm{tops}\, R_1(x_1)\Bigr).
$$

To isolate $$R_{N_0}(x)$$, the proof must bound $$R_{N_0}(x_1) - X\, R_1(x_1)$$ where $$X = \#\mathrm{tops}/\#\mathrm{thick}$$. The readable edition `grh/` proves a full Prime Number Theorem in arithmetic progressions across four files (885 code lines), achieving the tightest error exponent of all three proofs: **$$x^{-1/2 + 6\varepsilon}$$**.

`grh-compact/` deletes all 885 lines of PNT and replaces them with a **25-line Gamma-kernel lemma** (`IsPolar.exists_window_sub_mul_le`). For any large $$t$$ and $$X \le e^t$$, it guarantees one point $$u = \log x_1 \in [t, t^2]$$ with $$E(u) - X E'(u) \le e^{-t}$$.

Drag $$t$$ from <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":20}'>t = 20</a> to <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":500}'>t = 500</a> to watch the weighting function $$v^k e^{-3v}$$ concentrate on $$[t, t^2]$$ and push all three integral terms below $$\tfrac{1}{3}$$.

Open <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"dips","xIdx":2}'>Real Sieved Dips</a> to inspect actual sieved curves and the $$9\varepsilon \to 8\varepsilon \to 6\varepsilon$$ trade.

<figure class="fig wide rm-fig" id="rm-window" style="--reserve: 510px">
  <figcaption>
    <strong>Deleting the Prime Number Theorem.</strong> <em>Tab 1:</em> Gamma spotlight $$v^k e^{-3v}$$ ($$k = \lceil t^2/9\rceil$$) locking onto $$[t, t^2]$$ and closing the three-thirds contradiction past $$t \approx 467$$ at $$R = 3.5$$. <em>Tab 2:</em> real sieved $$E(u) - X E'(u)$$ dipping negative across 63%–77% of the range, plus the three-edition exponent ladder.
  </figcaption>
</figure>

If $$E(v) - X E'(v) > e^{-t}$$ held everywhere on $$[t, t^2]$$, two outer exponentials would keep the integrand nonnegative on $$(0, \infty)$$, yet integrating against $$v^k$$ makes all three positive terms fall below $$\tfrac{1}{3}$$ of the negative $$-e^{-t}$$ term. Trading $$6\varepsilon$$ for $$8\varepsilon$$ costs Landau's lemma nothing and deletes an entire analytic chapter.

## All 794 modules and the trust boundary

Below is the complete compact codebase parsed from `OneLineRH.lean`: all **794 `src/` modules**, **169 directory branches**, **1,398 real `import` edges**, and **45 spine landmarks** converging into the 13 lines of `src/Main.lean`.

Every module is reachable from `Main.lean` in at most 22 hops, and the dashed circle enforces a one-way wall: `src/Lib/` (573 background files) imports **zero** files from `src/New/` (219 proof files), while `New/` crosses outward along 102 bridges. Press <a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"pack":true}'>⇄ Line 1</a> to collapse the graph onto physical line 1, press <a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"cascade":true}'>▶ Cascade</a> to replay verification inward, or click any star and open `{ } Code`.

<figure class="fig wide rm-fig" id="rm-atlas" data-atlas="{{ '/assets/data/riemann-minimal/atlas.json' | relative_url }}" style="--reserve: 700px">
  <figcaption>
    <strong>The 794-module proof observatory.</strong> Outer ring: 573 background modules in <code>src/Lib/</code> across 12 sectors. Dashed wall: 0 imports <code>Lib → New</code>. Middle ring: 219 proof modules in <code>src/New/</code>. Center: 45 landmarks converging into <code>src/Main.lean</code>. Toggle <code>Cosmos</code>, filter to <code>Spine</code>, or search by module name.
  </figcaption>
</figure>

When I checked for missing proofs, I got a false alarm. Outside comments and documentation, `sorry` appears 5 times in the unpacked archive, all inside top-level `Challenge.lean`. Nothing imports `Challenge.lean`. It’s the empty specification stub used by Comparator (`comparator.json`) to verify `src/Main.lean` against `src/Statements.lean`.

Across all 794 files in `src/`, scans find **0 `sorry`**, **0 `axiom`**, **0 `native_decide`**, **0 `unsafe`**, and **0 elaborator shortcuts** (`kexactB`/`run_tac`), with all five exported theorems resting strictly on `[propext, Classical.choice, Quot.sound]`.

On November 20 the proof a machine could check ran to 17.4 million lines. Five days later it was down to 76,149 lines. Every module was reachable from the entry point, and I could start reading the main argument in a single 204-line file. That’s what I care about most from those six days. Two orders of magnitude less code means I can follow the main argument and test its inequalities numerically. No mathematician has yet checked every lemma in prose.

<details class="rm-methods" markdown="1">
  <summary>Reproducibility, audit scripts, and datasets</summary>

All tallies, offsets, and numerical checks come from five zero-dependency Python scripts in [`_tools/riemann-minimal/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/riemann-minimal):

- **`exp1_editions_audit.py`:** Parsed `OneLineRH.lean` (`1337isnot1337/riemann-hypothesis-minimal@a035fea0`, 7,279,198 chars, 7,663,685 UTF-8 bytes, 2.60 MB zlib-9), verified 807/807 SHA-256 identity against `lsernau/grh-lean@72fead10/grh-compact/`, and audited `grh/` (803 `src/` files, 299,902 code lines, 18,234 theorems, 885 PNT lines) vs. `grh-compact/` (794 `src/` files, 76,149 code lines, 7,093 theorems, 0 PNT lines, 1,398 imports, 100% reachable, max BFS depth 22, max DAG chain 54, 0 `Lib → New`, 102 `New → Lib`, 0 `sorry`/`axiom`/`native_decide`/`unsafe` in `src/`).
- **`exp2_prime_and_window.py`:** Sieved $$\Lambda(n)$$ up to 500,000, evaluated exact $$L'(1,\psi)/L(1,\psi)$$ via Euler–Maclaurin on Hurwitz zeta for $$d \in \{7, 23, 31, 47\}$$, $$M \in \{1, 4, 8\}$$, cross-checked `primeError_eq_sum` to $$< 10^{-12}$$, computed 60 zeta zeros, and verified the Gamma-kernel three-thirds inequality and sieved $$E(u) - X E'(u)$$ dips.
- **`exp3_squeeze_and_geometry.py`:** Verified rational product-formula identities, simulated `exists_few_translates` (worst-case `IsSpread` and empirical $$\mathbb{F}_2$$ elimination), and exhaustively tested Behrend spheres in $$\{0,1,2\}^3$$ (1,440 checks) and $$\{0..4\}^3$$ (6,048 checks).
- **`build_atlas.py` & `build_data.py`:** Emitted [`atlas.json`]({{ '/assets/data/riemann-minimal/atlas.json' | relative_url }}) (281 KB) and [`data.json`]({{ '/assets/data/riemann-minimal/data.json' | relative_url }}) (73 KB).

</details>
