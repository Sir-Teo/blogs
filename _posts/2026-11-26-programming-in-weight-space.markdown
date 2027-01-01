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
  - /assets/css/quiet.css
  - /assets/css/looped-wsp.css
scripts:
  - /assets/js/looped-wsp.js
---

The smallest maze solver in MBZUAI's [LoopedWSP](https://github.com/mbzuai-oryx/LoopedWSP) uses just 928 weights. When I ran it in `float32`, it couldn't trace a path through a single one of my 20 test mazes. It needed to tell two whole numbers apart, and at that precision they round to the same one.

You can watch that happen. Press <a class="act" href="#lt-stick" data-stick="add">+1</a> a few times.

<figure class="fig wide quiet lt-stick" id="lt-stick">
  <div class="lt-stick-body"></div>
  <figcaption>Both counters start at 16,777,213 and gain 1 per press. The hollow dot is the exact count and the filled one is what <code>float32</code> keeps, rounded by your browser.</figcaption>
</figure>

Counting sticks at 16,777,216. Past it, `float32` can hold only every second whole number, and <a class="act" href="#lt-stick" data-stick="solver">the number the solver starts its last stage with</a> is one of those it drops.

MBZUAI released 29 transformers earlier this month. Claude Opus derived the weights for standard attention and ReLU layers without training data or gradient descent. Four of the newer models play chess at up to 3,009 Elo with about 159,000 to 161,000 active parameters each.

I wanted to know which of these programs would survive a change in precision, a bigger input or a single optimizer step. I cloned all 29, reran the audits in NumPy and PyTorch, then built two circuits of my own.

## How a looped transformer computes

A standard transformer stacks $$L$$ different blocks in depth, so deeper work costs more weights. A looped transformer keeps one small block and feeds its output back into itself $$R$$ times (the same idea behind [Inkling 2 Mini]({{ '/2026/11/23/inside-inkling-2-mini.html' | relative_url }}), stretched from three passes to hundreds).

Each loop acts like one clock cycle. Every token carries a short list of numbers, and each slot in it serves as a named register. Attention reads from the neighbors, and the ReLU layer updates the token's own registers. Press **Play** below to watch LoopedWSP's `parity` circuit walk along a string of bits you can edit, keeping track of whether the number of 1s so far is odd or even. Its attention and ReLU layers have 33 nonzero weights. Or open the <a class="act" href="#lt-how" data-fig="lt-how" data-cmd='{"mode":"maze","t":140}'>4-head maze solver</a> to watch a breadth-first search (BFS) spread from the goal, one step per loop, and then trace the path back from the start.

<figure class="fig wide lt-fig" id="lt-how" data-src="{{ '/assets/data/looped-wsp/data.json' | relative_url }}" style="--reserve: 880px;">
  <figcaption>
    <strong>Inside a looped transformer.</strong> <em>Tab 1</em> runs LoopedWSP's <code>parity</code> weights in JavaScript. Flip an input bit, drag to turn it, or switch between <em>Looped (1×6)</em> and <em>Standard (6×)</em>. <em>Tab 2</em> shows <code>maze_core_19k</code> on a 30×30 maze. Click an open tile to see what the four heads read from there.
  </figcaption>
</figure>

In `parity`, one head scores position $$j$$ from position $$i$$ via $$-50\bigl(j - (i-1)\bigr)^2$$, copying left-neighbor parity `c2` into scratch register `c3`; eight ReLUs compute `c1 ⊕ c3` and clear `c3`, shifting the answer one token right per loop. In `maze_core_19k`, four heads point straight down, left, right, and up. One loop advances the BFS wave by one step, and after reaching `S` the shortest path traces back until the state locks onto a fixed point at loop 224 (unchanged out to loop 900).

## The 2²⁴ float32 wall

I audited all 29 weight files and ran all 25 algorithmic models end to end, once in `float64` and once in native `float32`. `sudoku_extreme` ran for 10,000 loops. `web_of_lies` and `shuffled_objects` each got five real `google-deepmind/bbeh` prompts. `chess_v16`, with 471M parameters, got a check over five loops.

<figure class="fig wide lt-fig" id="lt-audit" style="--reserve: 680px;">
  <figcaption>
    <strong>All 29 LoopedWSP networks plus our two constructions.</strong> <span class="only-hover">Hover</span><span class="only-touch">Tap</span> any dot in the <em>2²⁴ Float32 Wall</em> to see its largest weight as 32 bits. <em>Exact Mantissa Floors</em> shows how few bits each circuit can live with, and the third tab lists all 31.
  </figcaption>
</figure>

A 32-bit float has 24 bits for its digits. They are called the mantissa. Past $$2^{24} = 16{,}777{,}216$$ that is no longer enough for every whole number. The gap between neighboring floats (`ULP`) becomes 2, and the odd numbers vanish.

Every tested network below $$2^{24}$$ passes native `float32` (20 of 20 algorithmic models, and `chess_v16` drifts by just $$2.8\times 10^{-13}$$). Above $$2^{24}$$, <a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"wall","filter":"fail"}'>four of five fail</a>: `clrs_mst_prim` ($$2.0\times 10^{10}$$), `web_of_lies` (0 of 5 on BBEH), `shuffled_objects` (passes 200-token toys yet solves 0 of 5 full 3,000-token BBEH prompts), and `maze_size_1k` (outputs zero path cells).

Only `dyck_languages` survives. Its single weight above $$2^{24}$$, a $$-2\times 10^{8}$$ entry in an attention query matrix, is exactly representable in `float32`.

Switch to <a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"floors"}'>Exact Mantissa Floors</a> to see how few mantissa bits each circuit can live with. `maze_core_19k` stays exact down to 9, fewer than a 16-bit float has. `maze_size_1k` needs 38.

## Exact zeros are wire insulation

Almost every parameter across the 29 models is an exact `0.0`, reaching 99.97% on `chess_v16` (160,878 active weights inside 470.6 million). Those zeros are wire insulation. In `parity`, one channel carries the square of the token's position, $$i^2$$, which can reach 16.8 million. Right beside it runs a logic bit that is 0 or 1. Think of a high-voltage cable next to a 1-volt signal. The exact zeros in the weight matrices keep the first from shorting into the second on every pass.

To test that, I compared adding noise **only to exact zeros** (active weights frozen) against perturbing **only active nonzeros** (exact zeros intact). Zeros receive additive noise $$N(0, \sigma^2)$$; active weights receive relative noise, $$w\,(1 + N(0, \sigma^2))$$. So $$\sigma$$ is an absolute size in one case and a fraction of each weight in the other.

<figure class="fig wide lt-fig" id="lt-zeros" style="--reserve: 710px;">
  <figcaption>
    <strong>Exact zeros as circuit insulation.</strong> Left: the <code>c5 (i²)</code> wire crosses <code>parity</code>'s 6×8 weight matrix <code>W₁</code>. Switch between <em>Puncture Zeros</em> and <em>Jitter Active</em>, then drag σ. Right: accuracy at each noise level. <em>Loop-by-Loop Drift</em> shows how the error grows.
  </figcaption>
</figure>

Noise in the exact zeros breaks a circuit at a smaller $$\sigma$$ than noise in the active weights: about 1,000× smaller on `chains` and `graph`, 10× to 100× on `maze_core_19k` and Game of Life, and under 10× on `parity`. In <a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"chains"}'>Loop-by-Loop Drift</a> on `chains` at $$\sigma = 10^{-6}$$, noise in the zeros builds up over 17 loops to an error of 37.0. Noise in the active weights ends at 0.051. That is a 727× gap (and 6,400× on <a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"graph"}'>`graph`</a>).

## Why Adam rejects these weights

To see why gradient descent neither finds nor keeps hand-written solutions $$W^{\star}$$, I ported `parity` to PyTorch, where it gives the same outputs as in NumPy, and ran exact backpropagation through all 16 loops.

<figure class="fig wide lt-fig" id="lt-train" style="--reserve: 730px;">
  <figcaption>
    <strong>Training from the hand-written weights W*.</strong> <em>Tab 1</em> is the measured loss around W*. Replay Adam to see where each version goes, and compare accuracy on strings of 16, 32 and 64 bits. The other tabs show the gradient on each weight (<code>|∂L/∂W₁|</code>) and how much damage training can repair.
  </figcaption>
</figure>

Three findings stand out. First, in <a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"grad"}'>Gradient Anatomy</a>, 99.995% of the squared gradient at $$W^{\star}$$ falls on exact zeros (norm 64.5, versus 0.45 on all 33 active weights combined). The $$i^2$$ wire sits right beside the neurons that do the work in `W1`, so training pulls hardest on the connections that must stay at zero.

Second, Adam turns even a tiny loss into a collapse. Scaling `W_out` by 10× drops the loss to 0.0000, yet dense Adam, which may change every weight, still takes accuracy from 100% to 55%. Adam divides each gradient by its own recent size, $$\sqrt{\hat{v}}$$, so a tiny gradient still becomes a full step, also on the zeros.

A lower learning rate of $$10^{-4}$$ seems to work. After a dip to 49% it ends at 100% on 16-bit strings. Then test it on 32 bits. A little has leaked into the zero weights (L2 norm 0.028 across all ten matrices), $$i^2$$ is four times larger, and accuracy falls to 48%.

Third, freeze the 139 zeros and Adam improves smoothly, cutting loss from 0.313 to 0.048 while holding 100% accuracy across 16, 32, and 64 bits. In <a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"basin"}'>Recovery Basin</a>, this masked Adam even repairs damaged active weights, from 82% back to 100% at $$\sigma = 0.001$$. By $$\sigma = 0.002$$ it no longer can. Starting from random weights didn't work either. A wider looped transformer with 8,642 parameters, trained with AdamW, never gets past 67% on 4-bit strings.

## Shortcuts, clocks, and rescuing the 928-weight maze

To check whether the six maze models run real BFS or memorized 30×30 shortcuts, I tested three random mazes at each of seven sizes (10×10 to 40×40) plus three hard cases: `open_room`, with $$1.9\times 10^{15}$$ paths of the same length, `unsolvable`, and `snake_405`, a corridor of 404 steps.

<figure class="fig wide lt-fig" id="lt-maze" style="--reserve: 690px;">
  <figcaption>
    <strong>Why the maze solver stalls.</strong> Follow the four stages of the fix. Drag across the trapezoid to see what rounding does to it. The other tabs test seven maze sizes and run <code>snake_405</code> for 1,415 and 1,850 loops.
  </figcaption>
</figure>

In the <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":false}'>Generalization tab</a>, `maze_core_19k` solves all 21 mazes from 10×10 to 40×40, and every model handles ties and unsolvable grids cleanly.

`maze_size_10k` seems to need a 30×30 grid. Try turning on <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":true}'>Mask `\n`</a>: it solves all 12 smaller grids. Only the way it reads newlines breaks. At 31×31 and 40×40 it still fails.

On <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"snake"}'>`snake_405`</a>, `maze_size_1k` stops after just 67 of 403 cells. Of its 1,415 loops, 945 go to setting up coordinates and 403 to BFS. That leaves just 67 to trace the path back. I raised $$R$$ to 1,850 without changing a single weight. It solved all 403 cells.

I found two rounding errors in `maze_size_1k` when I ran it in native `float32`. The first happens at startup. It is the number from the opening figure. The bias is −30,998,529, and out there neighboring floats are two apart (`ULP = 2`). The bias rounds to an even number, and the path back never starts in any of the 20 mazes.

Shrinking that gate by a factor of 16 fixes startup. Try <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"half_fix_f32"}'>Fix 1 only</a>. Traceback starts on loop 1057 (`o = 1`) and immediately stalls.

Here’s the second error. The solver checks for one exact value with a trapezoid, a bump that is 1 around that value and 0 away from it. Its corners sit at ±0.4 and ±0.6. Near a bias of 64,576, floats come in steps of 1/256, and those corners fall between the steps. The top of the bump rises from 1.000000 to 1.015625. That is only 1/64 too much, but a 1000× gate turns it into +15.625 one loop later.

Moving the corners to the binary fractions ±0.25 and ±0.75 (with `W2 = ±2`) puts every one of them on a step. Now 20 mantissa bits are enough, down from 38.

Trimming two unused hash rows yields `maze_904_fp32` (spec-compatible), and removing the unused empty-string logit yields <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"maze_891_f32"}'>`maze_891_fp32`</a> (891 dense, 135 nonzero). Both solve **20 of 20** test mazes in native PyTorch `float32`. `maze_891_fp32` also solves `open_room`, `unsolvable`, and `snake_405` ($$R = 1{,}850$$), and matches in native NumPy `float32` on the five mazes I cross-checked.

## Game of Life in 338 weights

Applying those rules from scratch, I wrote a 1-layer, 1-head looped transformer (338 core weights, 42 nonzero, $$d = 10$$) that runs exact Conway's Game of Life on a 16×16 torus, one generation per loop.

<figure class="fig wide lt-fig" id="lt-gol" style="--reserve: 670px;">
  <figcaption>
    <strong>Live 338-weight Conway's Game of Life transformer.</strong> The same matrices run in JavaScript, and every loop checks all 256 cells against exact Life. Click a tile to see the nine cells it reads, or switch to <em>Flat 16×16 / Draw</em> and draw your own pattern.
  </figcaption>
</figure>

Each cell carries eight sines and cosines of its row and column, which makes the board wrap around, plus a bit for alive or dead, $$a_i \in \{0,1\}$$. Attention scores row and column offset $$\Delta$$ with a flat-topped cosine kernel,

$$
f(\Delta) = \Bigl(1 + \cos\tfrac{2\pi}{H}\Bigr)\cos\tfrac{2\pi\Delta}{H} - \tfrac{1}{2}\cos\tfrac{4\pi\Delta}{H},
$$

which ties on $$\Delta \in \{-1, 0, +1\}$$ and drops strictly below for $$\lvert\Delta\rvert \ge 2$$. Softmax averages the 3×3 neighborhood into channel 9. Then four ReLUs build a trapezoid like the one in the maze, with corners at binary fractions. It is high for $$u_i = 9s_i - \tfrac{1}{2}a_i \in [2.375, 3.625]$$ and snaps channel 8 back to 0 or 1.

Because every threshold is a binary fraction and $$\max\lvert w\rvert = 32.07$$, the live matrices stay exact across `FP64`, `FP32`, `FP16`, and 50 chaotic generations of <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"bf16","steps":20}'>R-pentomino in 8-bit BF16</a>. Switch to <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"b10","steps":12}'>10-bit clip</a> or <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"glider_16x16","prec":"zleak","steps":10}'>Zero leak</a> to watch rounding, or a small leak between channels, corrupt the board.

All twenty models below $$2^{24}$$ passed my native `float32` tests. `maze_core_19k` still worked with 9 bits of precision. The 338-weight Game of Life circuit runs in BF16 in a browser tab.

The hard part is getting an optimizer to leave the right connections alone. In these circuits a zero can be as important as any other weight. Can an optimizer learn which wires to keep apart?

<details class="lt-methods" markdown="1">
  <summary>Reproducibility &amp; experimental methodology</summary>

All 29 models from [`mbzuai-oryx/LoopedWSP`](https://github.com/mbzuai-oryx/LoopedWSP) (10 core, 15 algorithmic `more_networks`, 4 chess models `chess_v13`–`chess_v16`) were audited in NumPy 2.4.6 and PyTorch 2.12.0. All 25 algorithmic models ran end-to-end (`web_of_lies` and `shuffled_objects` on 5 real `google-deepmind/bbeh` tasks each; `sudoku_extreme` verified to 10,000 loops in PyTorch `float32`; `chess_v16` checked across 5 sparse loops, `rel_l2_diff = 2.84e-13`). Mantissa floors were binary-searched over bits 5–53 via IEEE-754 uint64 bit-masking (`gol_338_core` is exact down to 11 bits monotonically and also at 8-bit BF16).

PyTorch BPTT matched LoopedWSP's NumPy `parity` logits to `0.000e+00`. Maze generalization tested 3 random mazes per size across 7 sizes plus `open_room`, `unsolvable`, and `snake_405`. Float32 rescue was validated for both fixed networks across 20 diverse 30×30 mazes in PyTorch `float32`. `maze_891_fp32` alone also ran `open_room` and `unsolvable` at `R = 1,415` and `snake_405` at `R = 1,850` in PyTorch, plus a 5-maze NumPy `float32` cross-check. Scripts live in [`_tools/looped-wsp/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp) and compile to [`assets/data/looped-wsp/data.json`]({{ '/assets/data/looped-wsp/data.json' | relative_url }}).

The published `exp3_pytorch_training.py` does not regenerate three of the training results: the 32-bit and 64-bit accuracies, the 29×29 loss landscape, and the Recovery Basin's fine σ grid. Their stored outputs are in `exp3_results.json`.

</details>
