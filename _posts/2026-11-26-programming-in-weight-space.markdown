---
layout: post
title: "Dissecting looped weight-space programs—and rescuing the 928-weight maze in float32"
description: >-
  An empirical dissection of MBZUAI's 25 hand-written looped transformers:
  the sharp 2^24 float32 ceiling, exact zeros as wire insulation, why 99.99%
  of parity's gradient hits zero walls, a live 338-weight Game of Life
  transformer, and an 891-weight float32-safe maze solver.
image: /assets/social/programming-in-weight-space.png
date: 2026-11-26 10:00:00 -0500
excerpt: >-
  Claude Opus analytically wrote the weights of 25 looped transformers down to
  928 parameters with zero gradient descent. I audited 24 of them in native
  float32, mapped why zeros act as insulation and break Adam, built a 338-weight
  Game of Life transformer running live in this tab, and rescued the 928-weight
  maze in float32 while trimming it to 891 weights.
links:
  - title: LoopedWSP repo
    url: https://github.com/mbzuai-oryx/LoopedWSP
  - title: Reddit thread
    url: https://www.reddit.com/r/ClaudeCode/comments/1y46ywx/claude_directly_wrote_the_weights_of_a/
  - title: Experiment scripts
    url: https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp
styles:
  - /assets/css/looped-wsp.css
scripts:
  - /assets/js/looped-wsp.js
---

Earlier this month, MBZUAI released [LoopedWSP](https://github.com/mbzuai-oryx/LoopedWSP): 25 looped transformers whose weights were written analytically by Claude Opus with **zero gradient descent**. No training data, no optimizer—just standard attention and ReLU layers run in a loop $$R$$ times. The smallest solver finds shortest paths in $$30\times 30$$ mazes using **928 dense parameters** (136 nonzeros).

Hand-compiled neural networks often hide fragile shortcuts: oversized weights that quietly require `float64`, hardcoded input sizes, or razor-thin numerical margins. I cloned all 25 models to test how real they are—and built two of my own: a **338-core-weight Conway’s Game of Life transformer** running live below, and **`maze_891_fp32`**, which fixes `maze_size_1k` in native `float32` while cutting 37 dead weights.

<div class="wsp-hero-strip" role="navigation" aria-label="Headline experimental findings">
  <a class="wsp-hero-card" href="#wsp-census" data-fig="wsp-census" data-cmd='{"view":"wall","filter":"all","select":"maze_size_1k"}'>
    <span class="wsp-hero-k">Native Float32 Audit</span>
    <span class="wsp-hero-v bad">20 / 24</span>
    <span class="wsp-hero-d">19/19 pass below 2²⁴; 4/5 fail above</span>
  </a>
  <a class="wsp-hero-card" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"r_pentomino_16x16","prec":"bf16"}'>
    <span class="wsp-hero-k">Live Transformer</span>
    <span class="wsp-hero-v good">338 / 42</span>
    <span class="wsp-hero-d">Dense / nonzero GoL · runs in FP16 &amp; BF16</span>
  </a>
  <a class="wsp-hero-card" href="#wsp-landscape" data-fig="wsp-landscape" data-cmd='{"panel":"grad"}'>
    <span class="wsp-hero-k">Parity W* Gradient</span>
    <span class="wsp-hero-v bad">99.99%</span>
    <span class="wsp-hero-d">Squared energy on W₁ exact zeros (76.3 vs 0.8)</span>
  </a>
  <a class="wsp-hero-card" href="#wsp-rescue" data-fig="wsp-rescue" data-cmd='{"stage":"half_fix_f32"}'>
    <span class="wsp-hero-k">Maze FP32 Rescue</span>
    <span class="wsp-hero-v good">928 → 891</span>
    <span class="wsp-hero-d">Dyadic trapezoid fixes loop-1057 deadlock · 7/7</span>
  </a>
</div>

---

## First, watch one run: Game of Life in 338 weights

The quickest way to grasp weight-space programming is to watch a tiny program execute live. Below is a **1-layer, 1-head** looped transformer (**338 dense core weights, 42 nonzero**, $$d_{\text{model}} = 10$$) running its literal matrix multiplies in JavaScript. Each loop computes one exact generation of Conway’s Game of Life on a wrapped $$16\times 16$$ torus.

<figure class="fig wide wsp-fig" id="wsp-gol-lab" data-src="{{ '/assets/data/looped-wsp/data.json' | relative_url }}" style="--reserve: 475px;">
  <figcaption>
    <strong>Live in-browser transformer execution.</strong> <em>Step</em> and <em>Play</em> run the unmodified <code>gol_338_core</code> weights in JavaScript and check all 256 cells against exact Game of Life. Click any cell to inspect its 3×3 attention map, or switch to <em>Draw</em> to paint your own pattern.
  </figcaption>
</figure>

The whole algorithm takes two clean steps per loop:

1. **Attention counts the 8 neighbors.** Each cell carries 8 sinusoidal torus coordinates plus its alive bit $$a_i \in \{0,1\}$$. The query-key dot product scores row and column distance with a flat-topped cosine kernel,
   $$f(\Delta) = \Bigl(1 + \cos\tfrac{2\pi}{H}\Bigr)\cos\tfrac{2\pi\Delta}{H} - \tfrac{1}{2}\cos\tfrac{4\pi\Delta}{H},$$
   which ties **exactly** at $$\Delta \in \{-1, 0, +1\}$$ and drops strictly below for $$\lvert\Delta\rvert \ge 2$$. Softmax therefore puts uniform $$1/9$$ weight on the $$3\times 3$$ Moore neighborhood (wrapping across edges) and writes the local average $$s_i = \tfrac{1}{9}(a_i + N_i)$$ into channel 9.
2. **Four ReLUs apply Conway’s rule.** Birth (`N = 3`) and survival (`a = 1, N ∈ {2,3}`) collapse into one number: $$u_i = 9s_i - \tfrac{1}{2}a_i = N_i + \tfrac{1}{2}a_i$$. The cell lives next turn iff $$u_i \in \{2.5, 3.0, 3.5\}$$. Four ReLUs form a flat trapezoid bump over $$[2.375, 3.625]$$ (see the green plot in Figure 1) that snaps channel 8 cleanly back to `0` or `1` every generation.

Because every threshold is an exact binary fraction and $$\max\lvert w\rvert = 32.07$$, this transformer runs identically in `float64`, `float32`, `FP16`, and even <a class="act" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"r_pentomino_16x16","prec":"bf16","steps":20}'>8-bit BF16 on R-pentomino</a>. Try <a class="act" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"r_pentomino_16x16","prec":"b10","steps":12}'>dropping to 10-bit mantissa</a> or <a class="act" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"glider_16x16","prec":"dense_1e4","steps":10}'>injecting σ = 10⁻⁴ dense noise</a> to watch quantization and cross-channel leakage corrupt the board live.

---

## The 2²⁴ float32 wall

Now let’s audit MBZUAI’s 25 networks. I inspected every weight file and ran **24 of the 25** end-to-end in both `float64` and native `float32` (including `web_of_lies` and `shuffled_objects` on real `google-deepmind/bbeh` prompts; only 40,000-loop `sudoku_extreme` was skipped on CPU).

<figure class="fig wide wsp-fig" id="wsp-census" style="--reserve: 475px;">
  <figcaption>
    <strong>All 25 LoopedWSP networks + our 2 constructions.</strong> Toggle <em>2²⁴ Float32 Wall</em> vs. <em>Sparsity</em>, hover dots or table rows for linked brushing, and click headers to sort.
  </figcaption>
</figure>

The scatter plot splits into a remarkably clean rule:

- **Most weights are exact zeros.** 23 of 25 networks are **85.3%–99.9% zero** (`checker` packs 10M dense params into just 11,062 nonzeros drawn from 7 unique floats).
- **Native `float32` breaks right at $$2^{24} = 16{,}777{,}216$$.** A 32-bit float only has 24 mantissa bits; past $$2^{24}$$, the gap between adjacent floats (`ULP`) jumps to `2`, so odd integers vanish. **19 of 19** networks below $$2^{24}$$ pass `float32` identically (even `parity`, sitting at $$4095^2 = 16{,}769{,}025$$!). Above $$2^{24}$$, **4 of 5** fail—<a class="act" href="#wsp-census" data-fig="wsp-census" data-cmd='{"view":"wall","filter":"fail"}'>filter to all four failures</a>:

| Network | $$\max\lvert w\rvert$$ | `float64` | Native `float32` | Failure cause |
| :--- | ---: | :--- | :--- | :--- |
| `clrs_mst_prim` | `2.00e+10` | exact (`1105`) | wrong (`3164`) | $$10^{10}$$ weights crush tie-breaking |
| `web_of_lies` | `1.46e+09` | **5 / 5** (BBEH) | **0 / 5** (BBEH) | position table exceeds $$2^{24}$$ |
| `shuffled_objects` | `8.57e+08` | **4 / 4** (BBEH) | **0 / 4** (BBEH) | passes 3-person toy, fails 7-person BBEH |
| `maze_size_1k` | `3.10e+07` | exact (`111` cells) | **0 cells** | `−30,998,529` bias rounds by `ULP = 2` |

The sole survivor above $$2^{24}$$ (`dyck_languages`) only passes short prompts because its huge entries live in unused tail positions. And `shuffled_objects` is a great warning against toy smoke tests: it passes a 3-person check in `float32` yet scores `0/4` on real 7-person prompts.

---

## Exact zeros are wire insulation, not dead weight

Think of a looped transformer’s residual stream as a **bundle of copper wires**—one channel for coordinates, one for BFS distance, one for the loop clock. An exact `0.0` in a weight matrix is the **rubber insulation** keeping a `10,000`-volt gate wire from shorting into a `1`-volt logic wire on every iteration.

To test that picture, I added tiny Gaussian noise $$\sigma$$ in two ways: **`dense_add`** perturbs *every* weight (puncturing the zero insulation), while **`nz_rel`** scales *only the nonzero weights* (keeping every `0.0` intact).

<figure class="fig wide wsp-fig" id="wsp-basin" style="--reserve: 425px;">
  <figcaption>
    <strong>Noise survival &amp; IEEE-754 mantissa cliffs.</strong> <em>Left:</em> Puncturing exact zeros (<code>dense_add</code>, red) kills circuits 30×–1,000× earlier than perturbing active weights (<code>nz_rel</code>, blue). <em>Right:</em> Hover the legend to isolate each circuit’s exact mantissa floor.
  </figcaption>
</figure>

The insulation gap is huge everywhere: on <a class="act" href="#wsp-basin" data-fig="wsp-basin" data-cmd='{"model":"chains"}'>`chains`</a> and <a class="act" href="#wsp-basin" data-fig="wsp-basin" data-cmd='{"model":"graph"}'>`graph`</a>, `dense_add` collapses at $$\sigma = 10^{-8}$$ while `nz_rel` holds 100% through $$10^{-5}$$—a **1,000×** gap. On the mantissa cliff (right), `maze_19k` and our `gol_338` both stay exact down to **11-bit FP16**, whereas `maze_928` (`maze_size_1k`) dies above **36 bits**.

---

## Real algorithms vs. baked-in shortcuts

Do the maze solvers actually run breadth-first search, or did compression hardcode the $$30\times 30$$ benchmark? I tested all six maze models across six grid sizes (`10×10` to `40×40`) plus three stress cases: **`open_room`** ($$1.9\times 10^{15}$$ tied shortest paths), **`unsolvable`** (sealed wall), and **`snake_405`** (a valid 404-step serpentine corridor).

<figure class="fig wide wsp-fig" id="wsp-generalization" style="--reserve: 480px;">
  <figcaption>
    <strong>Maze generalization matrix, 30×30 wavefront scrubber, and loop-budget rescue.</strong> Toggle <em>Mask '\n'</em> in the matrix, scrub the live BFS/traceback wavefront, or compare <code>snake_405</code> at <code>R=1,415</code> vs. <code>R=1,850</code>.
  </figcaption>
</figure>

Three surprises stood out:

1. **`maze_size_10k` generalizes to smaller grids—only its newline token breaks.** Under raw string matching it looks hardcoded to `30×30`, yet every path cell on `10×10`, `15×15`, and `29×29` is 100% exact; its output head just emits `#` instead of `\n` whenever `col ≠ 30`. Toggle <a class="act" href="#wsp-generalization" data-fig="wsp-generalization" data-cmd='{"tab":"matrix","masknl":true}'>Mask `\n` ON</a> to see all three flip green. Meanwhile `maze_core_19k` solves every grid from `10×10` to `40×40`, and <a class="act" href="#wsp-generalization" data-fig="wsp-generalization" data-cmd='{"tab":"wavefront"}'>its wavefront</a> locks onto an exact fixed point at $$2d = 224$$ loops.
2. **Zero hallucinations or tie-break glitches.** Every model breaks ties deterministically across $$1.9\times 10^{15}$$ equal paths in `open_room` and leaves `unsolvable` untouched.
3. **`snake_405` fails purely because the clock runs out.** `maze_size_1k` runs for a fixed `R = 1,415` loops: **945** to boot up coordinates, **403** for BFS, leaving just **67** loops for traceback—so it stops cleanly at `67/403` cells. <a class="act" href="#wsp-generalization" data-fig="wsp-generalization" data-cmd='{"tab":"snake"}'>Raising `R` to `1,850`</a> with **zero weight changes** recovers all `403/403` cells.

---

## Why Adam immediately blows them up

If exact algorithms $$W^{\star}$$ live right inside normal transformer weight space, why can’t gradient descent find—or even *hold onto*—them? I measured 1D loss slices around $$W^{\star}$$ and ran exact analytical BPTT + Adam directly on `parity`’s 172-parameter recurrent core (**33 active nonzeros, 139 exact zeros**).

<figure class="fig wide wsp-fig" id="wsp-landscape" style="--reserve: 415px;">
  <figcaption>
    <strong>1D loss slices, Adam collapse, and gradient anatomy at W*.</strong> Switch the right pane between <em>Adam Runs</em> and <em>Gradient Anatomy</em> to see why 36 zero weights inside <code>W₁</code> absorb 99.99% of squared gradient energy.
  </figcaption>
</figure>

The mechanism is strikingly intuitive once you inspect the gradient at $$W^{\star}$$:

- **$$W^{\star}$$ is not a flat minimum.** Its hand-written logits are finite, so even at **100% accuracy** cross-entropy is `0.313`—giving a massive gradient norm $$\lVert\nabla \mathcal{L}(W^{\star})\rVert_2 = 76.4$$.
- **99.99% of that push hits the zero insulation.** <a class="act" href="#wsp-landscape" data-fig="wsp-landscape" data-cmd='{"panel":"grad"}'>In Gradient Anatomy</a>, the 139 zeros carry $$\lVert g_{\text{zero}}\rVert = 76.40$$ while all 33 real weights combined carry just `0.80` (a **95.6×** ratio). Huge $$-i^2$$ positional channels sit right next to active FFN neurons, separated only by `0.0` walls in $$W_1$$—so the very first gradient step blasts straight through those walls.
- **Locking the zeros flips collapse into improvement.** <a class="act" href="#wsp-landscape" data-fig="wsp-landscape" data-cmd='{"panel":"adam"}'>In Adam Runs</a>, dense Adam initialized *at exact $$W^{\star}$$* instantly crashes from **100% → 50.8%** (and random Xavier starts stall at 31%–48%). Freeze the 139 zeros and optimize only the 33 active weights, and Adam glides smoothly to **100% accuracy** with loss dropping from `0.313 → 0.075`.

---

## Rescuing the 928-weight maze in float32 (and trimming it to 891)

Finally, why did `maze_size_1k` emit zero path cells in `float32`? Tracing all 12 channels loop by loop revealed **two stacked floating-point traps**—and the second only appears once you fix the first:

1. **Trap 1 — Boot-up scale overflow.** The FFN gates the solve phase behind the 945-loop clock using bias **`−30,998,529`**. Past $$2^{24}$$, `float32` rounds by `ULP = 2.0`, breaking the clock so traceback never starts (`o = 0`).
2. **Trap 2 — The decimal-knot deadlock at loop `1057`.** Shrinking that gate by $$16\times$$ (`−1,938,346`) fixes boot-up completely—traceback starts on loop `1057` (`o = 1`) and then **freezes forever**. Why? A 4-ReLU trapezoid around `c8 = 1.0` adds **decimal offsets `±0.4, ±0.6`** to a large bias (`64,576`, where `float32` ticks in steps of `1/256`). Because `0.4` and `0.6` don’t terminate in binary, rounding overshoots the trapezoid height from `1.000000` to **`1.015625` (`+1/64`)**. One loop later, a `1000×` downstream gate blows `+1/64` into `+15.625`, jamming the circuit permanently.

<figure class="fig wide wsp-fig" id="wsp-rescue" style="--reserve: 525px;">
  <figcaption>
    <strong>Float32 Surgical Rescue Workbench (loops 1054 → 1065).</strong> Step from <a class="act" href="#wsp-rescue" data-fig="wsp-rescue" data-cmd='{"stage":"orig_f32"}'>Orig FP32</a> (dead at boot-up) to <a class="act" href="#wsp-rescue" data-fig="wsp-rescue" data-cmd='{"stage":"half_fix_f32"}'>Fix 1 only</a> (<code>+1/64</code> overshoot freezes at <code>o=1</code>) to <a class="act" href="#wsp-rescue" data-fig="wsp-rescue" data-cmd='{"stage":"maze_891_f32"}'>Fix 1+2 (891 dyadic)</a>, or scrub the live <code>Math.fround()</code> trapezoid on the right.
  </figcaption>
</figure>

Replacing `±0.4, ±0.6` with **exact binary fractions `±0.25, ±0.75`** (and `W2 = ±2`) snaps every knot onto the `1/256` grid (`trap = 1.000000` exact), dropping the mantissa floor from **>36 bits down to 20 bits**—4 bits of headroom below `float32`.

With `float32` solved, trimming dead slots yields two smaller models: **`maze_904_fp32`** replaces the 7-bucket input hash (2 empty rows) with a 5-bucket bitwise hash `(ord(ch) ^ (ord(ch) >> 4)) % 5` (**−24 params**, 100% spec-compatible), and **`maze_891_fp32`** also drops the never-emitted empty-string logit (**−13 params**):

| Variant | Dense | Nonzero | $$\max\lvert w\rvert$$ | Mantissa floor | 7× $$30\times 30$$ mazes (`float32`) |
| :--- | ---: | ---: | ---: | :--- | :--- |
| Original `maze_size_1k` | 928 | 136 | `30,999,466` | fails at **36 bits** | **0 / 7** (`o = 0`) |
| Fix 1 only (`16×` shrink) | 928 | 136 | `1,938,346` | fails at **24 bits** | **0 / 7** (stuck at `o = 1`) |
| **Our `maze_904_fp32` (spec)** | **904** | 136 | **`1,938,346`** | **exact to 20 bits** | **7 / 7 exact** |
| **Our `maze_891_fp32` (compact)** | **891** | **135** | **`1,938,346`** | **exact to 20 bits** | **7 / 7 exact** |

Looped weight-space programs are genuine, tiny digital machines—not fragile parlor tricks. Twenty of twenty-four run natively in `float32`, `maze_core_19k` solves $$40\times 40$$ mazes in 11-bit FP16, and a 338-weight Game of Life transformer runs cleanly in BF16 right in this browser tab. They only obey two unforgiving engineering rules: **exact zeros insulate wires, and every threshold inside a loop must land on IEEE-754’s binary grid below $$2^{24}$$.** Respect both, and even an 891-weight maze solver runs without losing a single bit.

<details class="wsp-methods" markdown="1">
  <summary>Reproducibility &amp; experimental methodology</summary>

All 25 networks were audited from [`mbzuai-oryx/LoopedWSP`](https://github.com/mbzuai-oryx/LoopedWSP) in NumPy 2.5.5 (`float64` and native `float32`); 24 of 25 were run end-to-end (`web_of_lies` and `shuffled_objects` on `google-deepmind/bbeh` prompts; `hanoi` through $$N=12$$; `sudoku_extreme` omitted on CPU due to its 40,000-loop budget). All scripts, raw JSON results, and `build_data.py` live under [`_tools/looped-wsp/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp). Figure 1 executes the literal `gol_338_core` weights in JavaScript with exact IEEE-754 mantissa masking via `DataView`.
</details>
