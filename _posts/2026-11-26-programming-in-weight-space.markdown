---
layout: post
title: "Inside looped weight-space programs"
summary: "A maze solver with 928 weights failed all 20 tests. I traced the problem to a rounding error."
description: >-
  An audit of 29 looped transformers with hand-written weights: where float32
  breaks them, why Adam rejects them, and a live 338-weight Game of Life.
image: /assets/social/programming-in-weight-space.png
date: 2026-11-26 10:00:00 -0500
tags: [transformers, interpretability, float32, optimization, game of life]
excerpt: >-
  Claude Opus analytically wrote the weights of 29 looped transformers with zero
  gradient descent. I visualized how the loop computes, audited all 29 models in
  NumPy and PyTorch, tested why Adam breaks them, rescued the 928-weight maze
  in float32, and built a 338-weight Game of Life transformer running live in
  this tab.
links:
  - title: LoopedWSP repo
    url: https://github.com/mbzuai-oryx/LoopedWSP
  - title: Experiment scripts
    url: https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp
styles:
  - /assets/css/looped-wsp.css
scripts:
  - /assets/js/looped-wsp.js
---

The smallest maze solver in MBZUAI's [LoopedWSP](https://github.com/mbzuai-oryx/LoopedWSP) uses just 928 weights. When I ran it in `float32`, it couldn't trace a path through a single one of my 20 test mazes. The solver needed to distinguish two integers that round to the same value at that precision.

MBZUAI released 29 transformers earlier this month. Claude Opus derived the weights for standard attention and ReLU layers without training data or gradient descent. Four of the newer models play chess at up to 3,009 Elo with about 159,000 to 161,000 active parameters each.

I wanted to know which of these programs would survive a change in precision, a bigger input or a single optimizer step. I cloned all 29, reran the audits in NumPy and PyTorch, then built two circuits of my own.

## How a looped transformer computes

A standard transformer stacks $$L$$ different blocks in depth, so deeper work costs more weights. A looped transformer keeps one small block and feeds its output back into itself $$R$$ times (the same idea behind [Inkling 2 Mini]({{ '/2026/11/23/inside-inkling-2-mini.html' | relative_url }}), stretched from three passes to hundreds).

Each loop acts like one clock cycle. Residual channels serve as named registers, attention reads from neighbors, and the ReLU layer updates local state. Press **Play** below to watch LoopedWSP's 33-nonzero `parity` circuit walk a running XOR across an editable bit string, or open the <a class="act" href="#lt-how" data-fig="lt-how" data-cmd='{"mode":"maze","t":140}'>4-head maze solver</a> to watch BFS expand from the goal and trace back from the start.

<figure class="fig wide lt-fig" id="lt-how" data-src="{{ '/assets/data/looped-wsp/data.json' | relative_url }}" style="--reserve: 880px;">
  <figcaption>
    <strong>Inside a looped transformer.</strong> <em>Tab 1</em> runs LoopedWSP's exact 33-nonzero <code>parity</code> weights in JavaScript — drag to orbit, morph between <em>Looped (1×6)</em> and <em>Standard (6×)</em>, or flip input bits live. <em>Tab 2</em> renders <code>maze_core_19k</code> as a 3D voxel labyrinth; drag to orbit and click open tiles to probe the four compass heads.
  </figcaption>
</figure>

In `parity`, one head scores position $$j$$ from position $$i$$ via $$-50\bigl(j - (i-1)\bigr)^2$$, copying left-neighbor parity `c2` into scratch register `c3`; eight ReLUs compute `c1 ⊕ c3` and clear `c3`, shifting the answer one token right per loop. In `maze_core_19k`, four heads point straight down, left, right, and up. One loop advances the BFS wave by one step, and after reaching `S` the shortest path traces back until the state locks onto a fixed point at loop 224 (unchanged out to loop 900).

## The 2²⁴ float32 wall

I audited all 29 weight files and ran all 25 algorithmic models end-to-end in `float64` and native `float32`, including `sudoku_extreme` (verified to 10,000 loops in PyTorch) and five real `google-deepmind/bbeh` prompts each for `web_of_lies` and `shuffled_objects`, plus a 5-loop sparse check on 471M-parameter `chess_v16`.

<figure class="fig wide lt-fig" id="lt-audit" style="--reserve: 680px;">
  <figcaption>
    <strong>All 29 LoopedWSP networks plus our two constructions.</strong> <span class="only-hover">Hover</span><span class="only-touch">Tap</span> any dot in the <em>2²⁴ Float32 Wall</em> to inspect its exact 32-bit IEEE-754 bit strip below, check binary-searched limits in <em>Exact Mantissa Floors</em>, or sort all 31 rows.
  </figcaption>
</figure>

A 32-bit float has 24 bits of precision. Past $$2^{24} = 16{,}777{,}216$$, the gap between representable floats (`ULP`) jumps to 2 and odd integers vanish.

Every tested network below $$2^{24}$$ passes native `float32` (20 of 20 algorithmic models, and `chess_v16` drifts by just $$2.8\times 10^{-13}$$). Above $$2^{24}$$, <a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"wall","filter":"fail"}'>four of five fail</a>: `clrs_mst_prim` ($$2.0\times 10^{10}$$), `web_of_lies` (0 of 5 on BBEH), `shuffled_objects` (passes 200-token toys yet solves 0 of 5 full 3,000-token BBEH prompts), and `maze_size_1k` (outputs zero path cells).

Only `dyck_languages` survives. Its single weight above $$2^{24}$$, a $$-2\times 10^{8}$$ entry in an attention query matrix, is exactly representable in `float32`.

Switch to <a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"floors"}'>Exact Mantissa Floors</a> to see each circuit's binary-searched limit: `maze_core_19k` stays exact down to 9 bits (below FP16), while `maze_size_1k` requires 38 bits.

## Exact zeros are wire insulation

Almost every parameter across the 29 models is an exact `0.0`, reaching 99.97% on `chess_v16` (160,878 active weights inside 470.6 million). Those zeros are wire insulation. When one residual channel carries $$i^2$$ up to 16.8 million beside a 1-volt logic bit, exact zeros in the weight matrices keep high-voltage wires from shorting into logic neurons on every pass.

To test that causally, I compared adding noise **only to exact zeros** (active weights frozen) against perturbing **only active nonzeros** (exact zeros intact). Zeros receive additive noise $$N(0, \sigma^2)$$; active weights receive relative noise, $$w\,(1 + N(0, \sigma^2))$$. So $$\sigma$$ is an absolute size in one arm and a fraction of each weight in the other.

<figure class="fig wide lt-fig" id="lt-zeros" style="--reserve: 710px;">
  <figcaption>
    <strong>Exact zeros as circuit insulation.</strong> <em>Circuit:</em> high-voltage <code>c5 (i²)</code> rail crossing <code>parity</code>'s 6×8 <code>W₁</code> dielectric shield (toggle <em>Puncture Zeros</em> vs. <em>Jitter Active</em> and scrub σ below). <em>Chart:</em> causal accuracy sweep and compounding <em>Loop-by-Loop Drift</em>.
  </figcaption>
</figure>

Puncturing only the exact zeros kills circuits at a smaller $$\sigma$$ than jittering the active weights: about 1,000× smaller on `chains` and `graph`, 10× to 100× on `maze_core_19k` and Game of Life, and under 10× on `parity`. In <a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"chains"}'>Loop-by-Loop Drift</a> on `chains` at $$\sigma = 10^{-6}$$, noise inside the zeros compounds across 17 loops to a deviation of 37.0 versus 0.051 for active-only noise (a 727× gap, and 6,400× on <a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"graph"}'>`graph`</a>).

## Why Adam rejects these weights

To see why gradient descent neither finds nor keeps hand-written solutions $$W^{\star}$$, I ported `parity` to PyTorch (0.0 logit difference from NumPy) and ran exact backpropagation through all 16 loops.

<figure class="fig wide lt-fig" id="lt-train" style="--reserve: 730px;">
  <figcaption>
    <strong>PyTorch BPTT around W*.</strong> <em>Tab 1:</em> drag-to-orbit real 29×29 loss canyon around W* with live Adam replay and OOD length bars (16 → 64 bits). Switch tabs for <em>3D Gradient Skyscrapers</em> (<code>|∂L/∂W₁|</code>) and the <em>Recovery Basin</em>.
  </figcaption>
</figure>

Three findings stand out. First, in <a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"grad"}'>Gradient Anatomy</a>, 99.995% of squared gradient energy at $$W^{\star}$$ hits exact zeros (norm 64.5 versus 0.45 on all 33 active weights combined) because the $$i^2$$ wire sits beside active XOR neurons in `W1`.

Second, Adam's adaptive normalization turns even tiny loss into collapse. Scaling `W_out` by 10× drops cross-entropy to 0.0000, yet dense Adam still crashes accuracy from 100% to 55% because dividing by $$\sqrt{\hat{v}}$$ blows any tiny nonzero gradient into a full step through the zero wall. Lowering the learning rate to $$10^{-4}$$ ends at 100% on 16-bit strings, after a mid-run dip to 49%, until you test 32 bits: the leak into the zero weights (L2 norm 0.028 across all ten matrices) meets a 4× larger $$i^2$$ and accuracy collapses to 48%.

Third, freeze the 139 zeros and Adam improves smoothly, cutting loss from 0.313 to 0.048 while holding 100% accuracy across 16, 32, and 64 bits. In <a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"basin"}'>Recovery Basin</a>, masked Adam even heals damaged active weights from 82% back to 100% at $$\sigma = 0.001$$ before the basin vanishes at $$\sigma = 0.002$$. From random weights, a wide 8,642-parameter Pre-LN looped transformer trained with AdamW never clears 67% on 4-bit strings.

## Shortcuts, clocks, and rescuing the 928-weight maze

To check whether the six maze models run real BFS or memorized 30×30 shortcuts, I tested three random mazes at each of seven sizes (10×10 to 40×40) plus `open_room` ($$1.9\times 10^{15}$$ tied paths), `unsolvable`, and `snake_405` (a 404-step corridor).

<figure class="fig wide lt-fig" id="lt-maze" style="--reserve: 690px;">
  <figcaption>
    <strong>Why the maze solver stalls.</strong> Follow the four stages of the fix. Drag the slider to see how <code>Math.fround()</code> changes the trapezoid. You can also test seven maze sizes or compare <code>snake_405</code> at 1,415 vs. 1,850 loops.
  </figcaption>
</figure>

In the <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":false}'>Generalization tab</a>, `maze_core_19k` solves all 21 mazes from 10×10 to 40×40, and every model handles ties and unsolvable grids cleanly.

`maze_size_10k` seems to need a 30×30 grid. Try turning on <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":true}'>Mask `\n`</a>: it solves all 12 smaller grids. Only the way it reads newlines breaks. At 31×31 and 40×40 it still fails.

On <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"snake"}'>`snake_405`</a>, `maze_size_1k` stops after just 67 of 403 cells. Of its 1,415 loops, 945 go to setting up coordinates and 403 to BFS. That leaves just 67 to trace the path back. I raised $$R$$ to 1,850 without changing a single weight. It solved all 403 cells.

I found two rounding errors in `maze_size_1k` when I ran it in native `float32`. The first happens at startup. The bias is −30,998,529, whose magnitude exceeds $$2^{24}$$. At that scale, adjacent floats are two units apart (`ULP = 2`). The bias rounds to an even number and traceback never starts in any of the 20 mazes.

Shrinking that gate by a factor of 16 fixes startup. Try <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"half_fix_f32"}'>Fix 1 only</a>. Traceback starts on loop 1057 (`o = 1`) and immediately stalls.

Here’s the second error. Near a bias of 64,576 (`ULP = 1/256`), decimal trapezoid knots ±0.4 and ±0.6 round off-grid, lifting the plateau from 1.000000 to 1.015625 (+1/64), which a 1000× gate blows into +15.625 one loop later.

Swapping in binary fractions ±0.25 and ±0.75 (with `W2 = ±2`) lands every knot on the 1/256 grid and drops the mantissa floor from 38 bits to 20 bits.

Trimming two unused hash rows yields `maze_904_fp32` (spec-compatible), and removing the unused empty-string logit yields <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"maze_891_f32"}'>`maze_891_fp32`</a> (891 dense, 135 nonzero). Both solve **20 of 20** test mazes in native PyTorch `float32`. `maze_891_fp32` also solves `open_room`, `unsolvable`, and `snake_405` ($$R = 1{,}850$$), and matches in native NumPy `float32` on the five mazes I cross-checked.

## Game of Life in 338 weights

Applying those rules from scratch, I wrote a 1-layer, 1-head looped transformer (338 core weights, 42 nonzero, $$d = 10$$) that runs exact Conway's Game of Life on a 16×16 torus, one generation per loop.

<figure class="fig wide lt-fig" id="lt-gol" style="--reserve: 670px;">
  <figcaption>
    <strong>Live 338-weight Conway's Game of Life transformer.</strong> Executes the unmodified matrices in JavaScript on a drag-to-orbit 3D torus and checks all 256 cells every loop against exact Life. Click tiles to inspect the wrapping 3×3 Moore kernel, or switch to <em>Flat 16×16 / Draw</em> to paint.
  </figcaption>
</figure>

Each cell embeds eight toroidal harmonics plus its alive bit $$a_i \in \{0,1\}$$. Attention scores row and column offset $$\Delta$$ with a flat-topped cosine kernel,

$$
f(\Delta) = \Bigl(1 + \cos\tfrac{2\pi}{H}\Bigr)\cos\tfrac{2\pi\Delta}{H} - \tfrac{1}{2}\cos\tfrac{4\pi\Delta}{H},
$$

which ties on $$\Delta \in \{-1, 0, +1\}$$ and drops strictly below for $$\lvert\Delta\rvert \ge 2$$. Softmax averages the 3×3 Moore neighborhood into channel 9, and four ReLUs apply a dyadic trapezoid over $$u_i = 9s_i - \tfrac{1}{2}a_i \in [2.375, 3.625]$$ to snap channel 8 back to 0 or 1.

Because every threshold is a binary fraction and $$\max\lvert w\rvert = 32.07$$, the live matrices stay exact across `FP64`, `FP32`, `FP16`, and 50 chaotic generations of <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"bf16","steps":20}'>R-pentomino in 8-bit BF16</a>. Switch to <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"b10","steps":12}'>10-bit clip</a> or <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"glider_16x16","prec":"zleak","steps":10}'>Zero leak</a> to watch rounding and cross-channel leakage corrupt the board live.

All twenty models below $$2^{24}$$ passed my native `float32` tests. `maze_core_19k` still worked with 9 bits of precision. The 338-weight Game of Life circuit runs in BF16 in a browser tab.

The hard part is getting an optimizer to leave the right connections alone. In these circuits a zero can be as important as any other weight. Can an optimizer learn which wires to keep apart?

<details class="lt-methods" markdown="1">
  <summary>Reproducibility &amp; experimental methodology</summary>

All 29 models from [`mbzuai-oryx/LoopedWSP`](https://github.com/mbzuai-oryx/LoopedWSP) (10 core, 15 algorithmic `more_networks`, 4 chess models `chess_v13`–`chess_v16`) were audited in NumPy 2.4.6 and PyTorch 2.12.0. All 25 algorithmic models ran end-to-end (`web_of_lies` and `shuffled_objects` on 5 real `google-deepmind/bbeh` tasks each; `sudoku_extreme` verified to 10,000 loops in PyTorch `float32`; `chess_v16` checked across 5 sparse loops, `rel_l2_diff = 2.84e-13`). Mantissa floors were binary-searched over bits 5–53 via IEEE-754 uint64 bit-masking (`gol_338_core` is exact down to 11 bits monotonically and also at 8-bit BF16).

PyTorch BPTT matched LoopedWSP's NumPy `parity` logits to `0.000e+00`. Maze generalization tested 3 random mazes per size across 7 sizes plus `open_room`, `unsolvable`, and `snake_405`. Float32 rescue was validated for both fixed networks across 20 diverse 30×30 mazes in PyTorch `float32`. `maze_891_fp32` alone also ran `open_room` and `unsolvable` at `R = 1,415` and `snake_405` at `R = 1,850` in PyTorch, plus a 5-maze NumPy `float32` cross-check. Scripts live in [`_tools/looped-wsp/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp) and compile to [`assets/data/looped-wsp/data.json`]({{ '/assets/data/looped-wsp/data.json' | relative_url }}).

The published `exp3_pytorch_training.py` does not regenerate three of the training results: the 32-bit and 64-bit accuracies, the 29×29 loss landscape, and the Recovery Basin's fine σ grid. Their stored outputs are in `exp3_results.json`.

</details>
