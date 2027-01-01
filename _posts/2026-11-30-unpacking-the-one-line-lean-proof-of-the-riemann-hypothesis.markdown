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

Six days after Levent Alpöge and Claude released a 17.4-million-line proof of the Riemann Hypothesis, written in Lean so that a computer can check every step, Cinna Davis published [`OneLineRH.lean`](https://github.com/1337isnot1337/riemann-hypothesis-minimal). The file is **one line tall** and **7,279,198 characters wide**.

Drag along it to see what is packed where. You can jump to <a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"main"}'>the file where the proof starts</a>, or to <a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"trailer"}'>the last characters</a>, which turn the line back into 807 files.

<figure class="fig wide rm-fig" id="rm-editions" data-src="{{ '/assets/data/riemann-minimal/data.json' | relative_url }}" style="--reserve: 495px">
  <figcaption>
    <strong>The whole proof on one line.</strong> Files from <code>src/</code> that aren’t among the buttons are read from the public repository when you stop on them. The second tab compares the four versions of the proof.
  </figcaption>
</figure>

So how much shorter did the proof get? The line can’t tell you, because it only packs files that were already there. To measure the real reduction, you have to go back a day.

Luke Sernau and his colleagues at Anthropic, working with Claude ([`lsernau/grh-lean`](https://github.com/lsernau/grh-lean)), had rewritten the proof from scratch: first as a readable library of 299,902 lines (`grh/`), then as a compact edition of **76,149 lines** (`grh-compact/`). That’s a **228× reduction**.

I unpacked all 807 files from `OneLineRH.lean`, checked that every byte matches `grh-compact/`, compared both Anthropic editions, and tested the proof’s inequalities numerically. The figures below show how it shrank, and how it puts every nontrivial zero of the zeta function on the line $$\operatorname{Re} s = \tfrac{1}{2}$$, which is what the Riemann Hypothesis claims.

## Two compressions, not one

The first step was writing it again. The [November 20 archive]({{ '/2026/11/21/walking-through-the-lean-proof-of-the-riemann-hypothesis.html' | relative_url }}) had 175,187 files without comments. `grh/` has 803 modules, and is 58× shorter.

The second step was letting Lean do more of the work. `grh-compact/` is another 3.94× shorter and still proves the same five theorems. Lean proofs are written with commands called tactics. Some of them search for a proof by themselves, and the compact edition <a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"compression"}'>leans on them much harder</a>. It calls `grind` **more** often in total (2,713 times against 1,779) in a quarter as many lines. Per line, it uses `aesop` 13× and `bound` 14× as often. It also gets by with 11,141 fewer theorems and lemmas.

Packing all that into one line changes nothing in the proof. It makes the text 2.17% longer, and all 807 files come out identical. They are stored in alphabetical order, so the background files in `src/Lib/` take the first 67%, `src/Main.lean` starts at character 4,967,428, and the proof itself, `src/New/`, fills most of the final third.

## Counting non-split primes to trap zeros

The proof never hunts for zeros directly. It counts primes. A zero off the line would show up in the count as a wave that keeps growing, and the proof shows that the count leaves no room for one.

It doesn’t count every prime. It picks a prime $$d \equiv 7 \pmod 8$$, takes the number field $$K = \mathbb{Q}(\sqrt{-d})$$, and keeps the primes that do **not** split in $$K$$. That is about half of them: for an odd prime $$p$$ other than $$d$$, it means that $$-d$$ is not a square modulo $$p$$. What it tracks is how far the count strays from what you’d expect.

Try <a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":false}'>putting a zero off the line, at Re ρ = 0.72</a>. Its wave, drawn here about 45 times its true size, breaks through a ceiling that the proof says must hold for large $$x$$. Then try <a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":true}'>a bad choice of d</a>, which hides the wave.

<figure class="fig wide rm-fig" id="rm-primes" style="--reserve: 515px">
  <figcaption>
    <strong>A zero off the line makes a wave.</strong> <em>Left:</em> the error in the prime count, $$\sqrt{x}\,R_M(x)$$, computed up to 500,000, against a ceiling drawn as $$0.65\,x^{8\varepsilon}$$. The wave is exaggerated about 45× so that you can see it break through; at true size, a zero at $$\operatorname{Re}\rho = 0.72$$ would not reach this ceiling until $$x$$ is around $$10^{11}$$. <em>Right:</em> real zeta zeros, the zero you can move ($$\rho$$, with its mirror image $$1-\rho$$), and the zone $$\operatorname{Re} s > \tfrac{1}{2} + 8\varepsilon$$ that the ceiling keeps free of zeros.
  </figcaption>
</figure>

To see a wave at its true size, go to [the first walkthrough]({{ '/2026/11/21/walking-through-the-lean-proof-of-the-riemann-hypothesis.html' | relative_url }}#rh-wave), where you can push a zero off the line yourself.

The error in the count is a sum over prime powers $$\nu \equiv 1 \pmod M$$:

$$
R_M(x) \;=\; \sum_{\substack{\nu \le x \\ \nu \equiv 1 \pmod M}} \Lambda(\nu)\bigl(1 - \chi_K(\nu)\bigr)\!\left(\frac{1}{\nu} - \frac{1}{x}\right) - \frac{\log x}{\varphi(M)} - c_M.
$$

Here $$\Lambda(\nu)$$ is $$\log p$$ on prime powers $$p^k$$ and zero elsewhere. $$\chi_K(\nu) = (\nu/d)$$ is the Legendre symbol, so the factor $$1 - \chi_K$$ removes the primes that split. The constant $$c_M$$ is chosen so that $$R_M(x)$$ swings around zero.

A zero $$\rho = \beta + i\gamma$$ to the right of $$\tfrac{1}{2}$$ adds a wave that grows like $$x^{\beta - 1/2}$$. Setting $$\varepsilon = (\min(\beta, 1) - \tfrac{1}{2})/51$$ puts $$8\varepsilon < \beta - \tfrac{1}{2}$$, so the wave outruns the ceiling. There is one way out: for a bad $$d$$, the twisted $$L$$-function also vanishes at $$\rho$$ and cancels the wave. A lemma (`exists_entireL_quadTwist_ne_zero`) picks a prime $$d$$ where $$\tilde L(\chi\chi_K, \rho) \neq 0$$, and Landau’s lemma finishes the contradiction.

## The covolume vise: Theorems A, B, and C

Where does the ceiling come from? From measuring one quantity in two ways. One way shows that it can’t be large and the other that it can’t be small. Once everything the two sides share is cancelled, the error in the prime count is caught in the gap. This main argument fits in 204 lines of `src/New/Main.lean`.

- **Theorem A** makes certain functions with whole-number structure unusually small. It pushes the top jaw down.
- **Theorem B** shows that there are enough of them.
- **Theorem C** shows that such functions can’t be too small. It holds the bottom jaw up.

Theorem C rests on a fact you already know: a whole number that isn’t zero is at least 1 in size. The <a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"product","pf":1}'>product formula</a> is that fact for fractions. However small a fraction is, the primes in its numerator and denominator make up for it exactly.

Press <a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"vise","animate":true}'>▶ Cancel 4 main terms</a> to watch the shared parts go. Then drag the chain exponent away from $$0.50$$ to see where the $$\tfrac{1}{2}$$ in the Riemann Hypothesis enters.

<figure class="fig wide rm-fig" id="rm-squeeze" style="--reserve: 530px">
  <figcaption>
    <strong>One quantity, squeezed from both sides.</strong> The first tab shows the two bounds and the four terms they share, next to the choice of the chain length $$m = x^a$$. The second tab checks the product formula on real fractions.
  </figcaption>
</figure>

After the main term $$h_{\mathrm{main}} = m k \mathfrak{U}$$ cancels, one line is left:

$$
m \cdot \mathrm{rem} \;\le\; f\, a\, (\log b)^5. \tag{$\star$}
$$

Here $$\mathrm{rem}$$ holds the error in the prime count and $$m$$ is how many times the construction is repeated. Dividing by $$m$$ gives the saving of $$x^{-1/2}$$. A chain that is too short leaves too much truncation error ($$x/m$$), a chain that is too long costs too much ($$m$$), and the balance puts $$m$$ in $$[\sqrt{x}, 2\sqrt{x}]$$.

<details class="rm-methods" markdown="1">
  <summary>The three theorems in their own terms</summary>

The quantity is the normalized log-covolume $$(V + 2\delta)/D$$. The proof sends $$D$$ automorphic target forms ("rows") through $$m$$ iterated theta lifts. The term $$V$$ bounds Euclidean volume, and $$\delta$$ bounds prime denominators.

- **Theorem A (`short_forms`):** An $$m$$-step seesaw identity and $$p$$-adic jet divisibility shrink the lifts, pushing the upper bound down by $$m\cdot\mathrm{rem}$$.
- **Theorem B (`enough_forms`):** Translates of those short forms spread across the target space, spanning at least $$(1 - 4/b^2)D$$ independent rows at modest denominator cost.
- **Theorem C (`integral_forms_long`):** Fit $$m$$-fold twists at every prime $$\ell$$ tie the lifts to Galois representations and Selmer bounds. The product formula on $$\mathbb{Q}$$ ($$\log\lvert q\rvert_\infty + \sum_p \log\lvert q\rvert_p = 0$$) stops total height from dropping below zero, locking the lower bound at $$h_{\mathrm{main}} - 3L$$.

</details>

## Behrend's sphere and greedy covering

In November I guessed that **Behrend’s 1946 digit sphere** would disappear as the proof got shorter. I was wrong. It’s the first of two elementary constructions worth a closer look.

The proof has to choose many items (the field’s "thick" infinite places) so that no three of them are tied by a short relation $$\varphi(\tau/\sigma)^j = \varphi(\rho/\sigma)^i$$. Behrend’s idea turns this into geometry. Put the items on a sphere. A straight line meets a sphere at most twice, so no three of them line up. Then read each point’s coordinates as the digits of one number, in a base $$B$$ wide enough that adding never carries.

Turn the sphere below. Then break it: <a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":true,"base":24}'>add the midpoint (1,1,1)</a>, which isn’t on the sphere, or <a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":false,"base":3}'>shrink the base to 3</a>, so that digits carry. Either one brings 48 forbidden collisions.

<figure class="fig wide rm-fig" id="rm-geometry" style="--reserve: 530px">
  <figcaption>
    <strong>Two small constructions inside the proof.</strong> The first tab is Behrend’s sphere, which you can drag: 0 collisions in 1,440 checks at base 24. The second tab is Theorem B’s version of Wolsey’s greedy covering (<code>exists_few_translates</code>).
  </figcaption>
</figure>

The second construction answers a simpler question: how many copies of a small space do you need to <a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"covering","eta":0.04}'>fill a big one</a>? Always take the copy that adds the most. Theorem B shows in about 15 lines that this greedy choice is quick enough, by tracking one number that has to fall with every pick.

That number is $$\psi(F) = 5D\log\bigl(1 + (1 - \varphi)/\eta\bigr)$$, where $$\varphi$$ is the share already filled. Each pick drops it by at least $$k$$, the dimension of the small space, so the picks reach $$(1 - 4\eta)D$$ rows using at most $$5D\log(1 + 1/\eta)$$ dimensions. At $$D = 120, k = 12, \eta = 0.04$$, the worst case I simulated finishes in 48 steps, against a budget of 163. Random copies fill everything in 14.

## How `grh-compact` deleted the Prime Number Theorem

The Prime Number Theorem says how thinly the primes are spread as numbers grow. The readable edition proves a version of it, for primes in arithmetic progressions, in four files and 885 lines. The compact edition deletes all 885 and puts a **25-line lemma** in their place.

Why was it there at all? The inequality $$(\star)$$ mixes the error at $$x$$, which the proof wants, with the error at a much larger number $$x_1$$, which is in the way:

$$
\mathrm{rem} \;=\; a\Bigl(\#\mathrm{thick}\,\bigl(R_{N_0}(x) - R_{N_0}(x_1)\bigr) + \#\mathrm{tops}\, R_1(x_1)\Bigr).
$$

With the theorem, you know that the unwanted part is small at every large $$x_1$$. But the proof is free to choose $$x_1$$, so it’s enough that **one good $$x_1$$ exists**. The short lemma (`IsPolar.exists_window_sub_mul_le`) promises just that. The unwanted part is $$R_{N_0}(x_1) - X\, R_1(x_1)$$ with $$X = \#\mathrm{tops}/\#\mathrm{thick}$$, or $$E(u) - X E'(u)$$ for short, where $$u = \log x_1$$. For any large $$t$$ and any $$X \le e^t$$, it is at most $$e^{-t}$$ somewhere in the window $$[t, t^2]$$.

It works by contradiction. Suppose the unwanted part were larger than $$e^{-t}$$ on the whole window. Multiply it by the weight $$v^k e^{-3v}$$ and add it all up. Three terms then have to outweigh a fourth, and for large $$t$$ each of the three is less than a third of it. Move $$t$$ from <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":20}'>20</a>, where the argument fails, to <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":500}'>500</a>, where it works.

<figure class="fig wide rm-fig" id="rm-window" style="--reserve: 510px">
  <figcaption>
    <strong>One good point is enough.</strong> The first tab shows the weight $$v^k e^{-3v}$$ ($$k = \lceil t^2/9\rceil$$) gathering inside $$[t, t^2]$$. The argument closes once $$t$$ passes about 467, at $$R = 3.5$$. The second tab shows $$E(u) - X E'(u)$$ computed from real primes: it is negative over 63% to 77% of the range.
  </figcaption>
</figure>

In <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"dips","xIdx":2}'>the curves computed from real primes</a>, good points are easy to find.

The shortcut has a price. The readable edition has the tightest error of the three proofs, **$$x^{-1/2 + 6\varepsilon}$$**, and the compact one gets $$x^{-1/2 + 8\varepsilon}$$. That costs the final step nothing, since $$\varepsilon$$ is chosen small enough for either.

## All 794 modules and the trust boundary

Here is the whole compact proof, read from `OneLineRH.lean`: **794 modules** and the **1,398 imports** between them. Everything leads to the 13 lines of `src/Main.lean` in the center, and no module is more than 22 steps away from it.

The dashed circle is a one-way wall. The 573 background files outside it (`src/Lib/`) import **nothing** from the 219 proof files inside (`src/New/`), while the proof files reach out 102 times.

Press <a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"cascade":true}'>▶ Cascade</a> to watch the proof come together from the outside in, or <a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"pack":true}'>lay the map out on line 1</a>. Click any dot to see what it does and read its code.

<figure class="fig wide rm-fig" id="rm-atlas" data-atlas="{{ '/assets/data/riemann-minimal/atlas.json' | relative_url }}" style="--reserve: 700px">
  <figcaption>
    <strong>All 794 modules of the compact proof.</strong> Outer ring: the background files, in 12 groups. Inner ring: the proof files. Center: 45 landmarks of the main argument, which <code>Spine</code> shows alone. You can also search by module name.
  </figcaption>
</figure>

When I checked for missing proofs, I got a false alarm. In Lean, `sorry` marks a step that was left out, and outside comments and documentation it appears 5 times in the unpacked archive. All 5 are in <a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"challenge"}'>`Challenge.lean`</a>, which nothing imports. It’s the empty specification that a tool called Comparator uses to check `src/Main.lean` against `src/Statements.lean`.

In the 794 files of `src/`, I found **0 `sorry`**, **0 `axiom`**, **0 `native_decide`**, **0 `unsafe`**, and **0 elaborator shortcuts** (`kexactB`/`run_tac`). All five theorems rest only on Lean’s three standard axioms, `[propext, Classical.choice, Quot.sound]`.

On November 20 the proof a machine could check ran to 17.4 million lines. Five days later it was down to 76,149 lines. Every module was reachable from the entry point, and I could start reading the main argument in a single 204-line file. That’s what I care about most from those six days. Two orders of magnitude less code means I can follow the main argument and test its inequalities numerically. No mathematician has yet checked every lemma in prose.

<details class="rm-methods" markdown="1">
  <summary>Reproducibility, audit scripts, and datasets</summary>

All tallies, offsets, and numerical checks come from five zero-dependency Python scripts in [`_tools/riemann-minimal/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/riemann-minimal):

- **`exp1_editions_audit.py`:** Parsed `OneLineRH.lean` (`1337isnot1337/riemann-hypothesis-minimal@a035fea0`, 7,279,198 chars, 7,663,685 UTF-8 bytes, 2.60 MB zlib-9), verified 807/807 SHA-256 identity against `lsernau/grh-lean@72fead10/grh-compact/`, and audited `grh/` (803 `src/` files, 299,902 code lines, 18,234 theorems, 885 PNT lines) vs. `grh-compact/` (794 `src/` files, 76,149 code lines, 7,093 theorems, 0 PNT lines, 1,398 imports, 100% reachable, max BFS depth 22, max DAG chain 54, 0 `Lib → New`, 102 `New → Lib`, 0 `sorry`/`axiom`/`native_decide`/`unsafe` in `src/`).
- **`exp2_prime_and_window.py`:** Sieved $$\Lambda(n)$$ up to 500,000, evaluated exact $$L'(1,\psi)/L(1,\psi)$$ via Euler–Maclaurin on Hurwitz zeta for $$d \in \{7, 23, 31, 47\}$$, $$M \in \{1, 4, 8\}$$, cross-checked `primeError_eq_sum` to $$< 10^{-12}$$, computed 60 zeta zeros, and verified the Gamma-kernel three-thirds inequality and sieved $$E(u) - X E'(u)$$ dips.
- **`exp3_squeeze_and_geometry.py`:** Verified rational product-formula identities, simulated `exists_few_translates` (worst-case `IsSpread` and empirical $$\mathbb{F}_2$$ elimination), and exhaustively tested Behrend spheres in $$\{0,1,2\}^3$$ (1,440 checks) and $$\{0..4\}^3$$ (6,048 checks).
- **`build_atlas.py` & `build_data.py`:** Emitted [`atlas.json`]({{ '/assets/data/riemann-minimal/atlas.json' | relative_url }}) (281 KB) and [`data.json`]({{ '/assets/data/riemann-minimal/data.json' | relative_url }}) (73 KB).

</details>
