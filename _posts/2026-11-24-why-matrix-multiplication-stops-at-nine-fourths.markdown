---
layout: post
title: "Why matrix multiplication stops at nine fourths"
series: lean
tags: [math, lean, matrix-multiplication, openai, algorithms]
summary: Guess how fast the work must grow, then see how OpenAI’s proposed proof gets 9/4.
description: >-
  A visual guide to OpenAI's November 24, 2026 preprint and Lean 4
  proof showing that the matrix multiplication exponent is exactly 9/4 over
  every field.
image: /assets/social/why-matrix-multiplication-stops-at-nine-fourths.png
date: 2026-11-24 22:00:00 -0500
excerpt: >-
  Double the side of two matrices, and their product has four times as many
  numbers. OpenAI's preprint says the work has to grow by about 4.76 times,
  however clever the method. Seven figures show where that number comes from.
links:
  - title: Preprint (GitHub)
    url: https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026
  - title: Paper (PDF)
    url: https://github.com/openai/math/blob/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf
  - title: Lean proof
    url: https://github.com/openai/math/blob/main/lean/OAI/LinearAlgebra/SpectralBooks/ExactExponent.lean
  - title: Formalization scope
    url: https://github.com/openai/math/blob/main/lean/docs/107.md
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/matrix-exponent.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/matrix-floor.js
  - /assets/js/matrix-exponent.js
---

Multiply two square matrices. Now double the side of both and do it again. The answer has four times as many numbers in it. How many times more multiplying does it take?

The schoolbook way takes eight times as much. In 1969 Volker Strassen found a way that takes seven. For fifty-seven years many researchers thought it could get down to <a class="act" href="#mm-guess" data-go='{"g":2}'>four</a>, so that multiplying would grow no faster than writing out the answer. Draw your own line.

<figure class="fig wide quiet qk fl" id="mm-guess" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Both scales double at every step, so a method is a straight line and a better method is a flatter one. The labels say what one doubling costs in the long run.</figcaption>
</figure>

On November 24, 2026, OpenAI released a 111-page preprint claiming that the answer is $$2^{9/4}$$, about 4.76. Written with the side $$n$$, the work grows like $$n^{9/4}$$. The exponent is called $$\omega$$, so the claim is $$\omega_F = 9/4$$. The $$F$$ stands for the kind of numbers you use: real, complex, or any other system where you can add, subtract, multiply and divide. Mathematicians call such a system a field, and the claim covers every one.

The paper allows methods that divide as well as multiply. The companion Lean 4 proof covers only methods without division. Independent checks are just beginning.

## Two lines that met {#two-lines-that-met}

A new method pulls the best known exponent down. A proof that something can’t be done pushes the floor up. You have to write out $$n^2$$ numbers, so the floor starts at 2. Before November nobody had got it any higher.

<figure class="fig wide quiet qk fl" id="mm-history" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>The exponent of the best known method (blue) and the proven floor (orange). The last four months are stretched out on the right. Tap any step to see who made it.</figcaption>
</figure>

After 1990 the blue line hardly moved for <a class="act" href="#mm-history" data-go='{"k":14}'>thirty-five years</a>. Then, in September 2026, OpenAI left that family of methods behind and <a class="act" href="#mm-history" data-go='{"k":17}'>got below 2.258</a>. By October 2 it was at 9/4. Less than eight weeks later <a class="act" href="#mm-history" data-go='{"k":19}'>the floor jumped up to meet it</a>.

The floor also holds at each size, not only in the long run. The fewest multiplications that will do is called the *rank*. The *border rank* can be smaller: it’s how few you can get away with if you settle for answers as close as you like to the right ones. For every $$n \ge 2$$ the border rank is at least $$n^{9/4}$$. A full recipe of arithmetic steps needs at least $$\lceil n^{9/4}/2\rceil$$ multiplications and divisions that aren’t just by a constant.

## Where 9/4 comes from {#where-nine-fourths-comes-from}

Picture three machines, A, B and C. Each pair shares a private wire, and each wire carries one index of the product: the row, the column, or the one you sum over. An index has $$n$$ possible values.

A method with $$r$$ multiplications gets by without the wires. It makes one announcement, a number from 1 to $$r$$, that all three machines hear. So that announcement has to be worth at least as much as the three wires.

Now put the machines somewhere, and charge by distance. A wire costs the distance between its ends. The announcement costs some rate $$D$$. Comparing the two gives $$\omega \ge \text{perimeter}/D$$.

On a flat plane, $$D$$ is half the perimeter. That gives $$\omega \ge 2$$, which you knew already. On a tripod, where every trip passes through the hub, the announcement can be cheaper:

$$
D_*(a_1, a_2, a_3) \;=\; a_1 + a_2 + a_3 - \left(\frac{1}{a_1} + \frac{1}{a_2} + \frac{1}{a_3}\right)^{-1}.
$$

You might recognise the last term from the formula for resistors in parallel. Move the corners and try to get the exponent <a class="act" href="#mm-tripod" data-go='{"even":1}'>as high as it goes</a>. Then try the same on <a class="act" href="#mm-tripod" data-go='{"mode":"flat"}'>a flat plane</a>.

<figure class="fig wide quiet qk fl" id="mm-tripod" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Blue: the three wires. Orange: the announcement. On the tripod, distance runs along the arms, so A to B is A’s arm plus B’s. The paper works in curved spaces called $$\operatorname{CAT}(0)$$, and a tripod is the simplest one that bends this way.</figcaption>
</figure>

With three arms of length 1, the wires cost 6 and the announcement costs 8/3. Divide one by the other and you get 9/4.

There is a catch. That formula is the least an announcement can cost, and it might cost more. The paper shows that if even one corner can move while staying the cheapest place to be, the cost is forced down to the formula, and 9/4 follows.

So suppose someone had a method that beats 9/4. Then nothing could move at all.

## If nothing can move {#if-nothing-can-move}

That sounds like a dead end, but it is a strong thing to know. If no corner can move, then a single price list fits a whole family of tensors at once. (A tensor is a table of numbers with more than two sides. Matrix multiplication is one.)

The paper picks a family that physicists use, called free fermions. Put some points on a sphere. Join them in pairs in every possible way. A pair $$z_i, z_j$$ contributes $$1/(z_j - z_i)$$, so the closer two points are, the more their pairing weighs. <a class="act" href="#mm-fermion" data-go='{"collide":1}'>Let z₄ run into z₁</a>.

<figure class="fig wide quiet qk fl" id="mm-fermion" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Drag any point. The bars compare the sizes of the three pairings of four points. The sphere is drawn flat here, as the complex plane.</figcaption>
</figure>

When two points meet, one pairing swamps the rest and what is left behaves like a single wire. Because the price list can’t change along the way, the paper can read prices off such collisions. They come out as the cheapest way to bring everything to one meeting place.

Knowing those prices, it builds two things. One is a network that sorts $$n$$ records of about $$h = \log_2 n$$ bits at a cost of $$O(n h^p)$$, with $$p$$ below 2. The other moves the busiest pieces of a network across seams between spheres, into a few fixed stations, and cuts the wires left between the others to about half their width.

## Too cheap to be true {#too-cheap-to-be-true}

Now take an ordinary job: given a long list of words, check that no two are the same. Let $$w$$ set the length of the words. The paper proves that, once $$w$$ is large enough, no network can check many such lists for less than $$w^\sigma$$ per bit, for some $$\sigma > 0$$.

Start from a known network for the job, Batcher’s, which costs about $$w^2$$ per bit. Then compress it, round after round, with the two things from the last section. Each round multiplies the cost by

$$
h^{-a\bigl[(1-\delta) - (1+\delta)(p-1)\bigr]}.
$$

Here $$\delta$$ can be as small as you like, so a round saves something exactly when $$p < 2$$. Run it <a class="act" href="#mm-engine" data-go='{"p":1.72}'>at p = 1.72</a>, then <a class="act" href="#mm-engine" data-go='{"p":2.02}'>at p = 2.02</a>.

<figure class="fig wide quiet qk fl" id="mm-engine" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>A toy version. I chose $$a = 1.65$$, $$\sigma = 0.44$$ and a leftover of $$w^{0.24}$$ per round for the illustration. The paper only proves that some $$\sigma > 0$$ exists.</figcaption>
</figure>

Below 2, the job ends up cheaper than it can possibly be. That’s the contradiction, so no method beats 9/4. Strictly, this argument works over finite fields. One last step carries it to every field.

## Thin strips are free {#thin-strips-are-free}

Multiply an $$n \times n^t$$ strip by an $$n^t \times n$$ one. The answer still has $$n^2$$ numbers. How thick can the strips get before the multiplying costs more than writing that down?

<figure class="fig wide quiet qk fl" id="mm-rect" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Drag the blue dot. The strips are drawn for $$n = 16$$. Blue: the exact exponent from the Lean proof, for methods without division. Orange: the lower bound in the paper.</figcaption>
</figure>

Here the paper and the Lean proof say different things. The paper puts the tipping point $$\alpha_F$$ somewhere between $$1/2$$ and $$2/3$$. The Lean proof (`ExactExponent.lean`) says it is <a class="act" href="#mm-rect" data-go='{"t":0.5}'>exactly 1/2</a> for methods without division. It also gives the exact exponent for every shape, with the three sides sorted so that $$x \ge y \ge z > 0$$:

$$
\begin{aligned}
\omega(F; x, y, z) &= x + y + \frac{e^2}{4xyz}, \\
e &= \max\bigl(0,\,(x + y)z - xy\bigr).
\end{aligned}
$$

For the strips above, once $$t$$ is past 1/2 that comes to $$1 + t + 1/(4t)$$. It reaches 9/4 at $$t = 1$$, when both strips are squares.

## The whole argument on one map {#the-whole-argument-on-one-map}

Every `.tex` file of the paper and the 48 statements I parsed out of them are points on this map, with the main theorem in the middle. <a class="act" href="#mm-map" data-go='{"walk":1}'>Walk the argument</a> in fourteen steps, or jump to <a class="act" href="#mm-map" data-go='{"node":"lean:exact"}'>the Lean proof</a>.

<figure class="fig wide mm" id="mm-map" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>28 files, 48 statements and 21 milestones, 20 of which are statements drawn a second time. Tap a point to read the paper’s own words, or the Lean code. Drag to move the map.</figcaption>
</figure>

## What isn’t settled {#what-isnt-settled}

OpenAI released this as raw AI-generated mathematics. It leans on two other preprints from the same day. The Lean proof uses only Lean’s three standard axioms (`propext`, `Quot.sound`, `Classical.choice`), but the setting for a second, independent checker is off (`"enable_nanoda": false`). Peer review is just beginning.

And I can still speed up matrix multiplication on a GPU. The bound limits how slowly the amount of work can grow as the matrices get larger. It says nothing about how many seconds I could save on a given matrix.

<details class="mm-methods" markdown="1">
<summary>Sources</summary>

Parsed from [`openai/math`](https://github.com/openai/math) (Nov 24, 2026) via `_tools/matrix-exponent/build_data.py` into a 71.8 KB [dataset]({{ '/assets/data/matrix-exponent/data.json' | relative_url }}):

- **Preprints:** [*The matrix multiplication exponent is nine fourths*](https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026) (111 pp., 28 `.tex` files, 7,415 lines, 48 statements), [*Euclidean geometry in the asymptotic spectrum of tensors*](https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026), and [*Circuit lower bounds for Hamiltonian cycle and the permanent*](https://github.com/openai/math/tree/main/preprints/Circuit-lower-bounds-for-Hamiltonian-cycle-and-the-permanent-November-24-2026).
- **Lean 4 (Family 107):** [`ExactExponent.lean`](https://github.com/openai/math/blob/main/lean/OAI/LinearAlgebra/SpectralBooks/ExactExponent.lean), [`ComparatorChallenges/MatrixExponent.lean`](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/MatrixExponent.lean), [`MatrixExponent.json`](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/MatrixExponent.json), [`docs/107.md`](https://github.com/openai/math/blob/main/lean/docs/107.md).
- **Terms:** the paper places the three factors of the tensor $$T_n = \sum e_{ij}\otimes e_{jk}\otimes e_{ki}$$ at sites $$A, B, C$$ of a spectral metric space. My “announcement” is the shared label $$\ell \in [r]$$ of a rank-$$r$$ decomposition, and the “rate” is the common-label rate. The word-checking job is the tensor $$D_w$$ for list distinctness, with $$2^w$$ words of $$2w$$ bits, and the last step to every field is a Zariski specialization. Adding up all the pairings of the fermions, each with its sign, gives a Pfaffian.

</details>
