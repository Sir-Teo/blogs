---
layout: post
title: "Dissecting looped weight-space programs—and beating the 928-weight maze in float32"
description: >-
  Five empirical experiments on MBZUAI's hand-written looped transformers: a
  25-network sparsity and float32 census, structural-zero isolation walls,
  mantissa cliffs, adversarial maze stress tests, why dense Adam destroys exact
  W*, a 338-core-weight Conway's Game of Life transformer running live in your
  browser, and an 891-weight float32-safe maze solver.
image: /assets/social/programming-in-weight-space.png
date: 2026-11-26 10:00:00 -0500
excerpt: >-
  Claude Opus directly wrote the weights of looped transformers down to 928
  parameters with zero gradient descent. I ran five experiments on all 25
  released networks, built a 338-core-weight Game of Life transformer you can
  step live in this tab, and compressed the 928-weight maze solver to 891
  weights while rescuing it in native float32.
links:
  - title: LoopedWSP repo
    url: https://github.com/mbzuai-oryx/LoopedWSP
  - title: Reddit thread
    url: https://www.reddit.com/r/ClaudeCode/comments/1y46ywx/claude_directly_wrote_the_weights_of_a/
  - title: Experiment scripts
    url: https://github.com/Sir-Teo/blogs/tree/looped-wsp-experiments/_tools/looped-wsp
styles:
  - /assets/css/looped-wsp.css
scripts:
  - /assets/js/looped-wsp.js
---

Earlier this month, researchers at MBZUAI released [LoopedWSP](https://github.com/mbzuai-oryx/LoopedWSP)—a collection of 25 looped transformers whose weights were written analytically by Claude Opus with **zero training steps**. No gradient descent, no loss curve, no dataset: just standard scaled dot-product attention, ReLU feed-forward layers, and an outer loop that feeds the residual stream back into the same tiny layer stack $$R$$ times. The headline showcase solves $$30\times 30$$ shortest-path mazes inside **928 dense parameters** (only 136 nonzero floats).

The claim sounds almost suspiciously clean. Hand-compiled neural networks have a long history of hiding fragile tricks—massive weight magnitudes, silent float64 dependence, hardcoded input sizes, or razor-thin precision cliffs that would evaporate on a real GPU. Instead of speculating, I cloned all 25 networks and ran a five-part empirical dissection:

1. **A 25-network census & float32 audit** to measure real sparsity, weight dynamic range, and native single-precision survival.
2. **Noise-basin & IEEE-754 mantissa cliffs** comparing dense additive perturbations against nonzero-only relative perturbations.
3. **Grid-size generalization, adversarial mazes, and loop-budget probes** across all six maze networks.
4. **1D loss landscape slices and exact-BPTT Adam** on `parity`—asking whether gradient descent can even *stay* at the exact analytical solution $$W^*$$.
5. **Two new hand-written looped transformers from scratch**: a **338-core-weight (42 nonzero) Conway’s Game of Life transformer** running live in JavaScript right below, and **`maze_891_fp32`**, which trims 37 parameters off the 928-weight maze solver *and* fixes its float32 collapse by more than 16 bits of mantissa.

---

## Try it live: a 338-core-weight Conway’s Game of Life transformer

Before auditing MBZUAI’s weights, it helps to feel what a hand-programmed looped transformer actually does on every forward pass. Below is a real **1-layer, 1-head** transformer ($$d_{\text{model}} = 10$$, $$d_k = 8$$, $$d_v = 1$$, $$d_{\text{ff}} = 6$$) executing live in this browser tab. Its entire recurrent core has **338 dense parameters**—of which only **42 are nonzero**—plus 16×16 sinusoidal torus position embeddings. Zero training; one transformer loop equals one exact generation of Conway’s Game of Life.

<figure class="fig wide wsp-fig" id="wsp-gol-lab" data-src="{{ '/assets/data/looped-wsp/data.json' | relative_url }}" style="--reserve: 490px;">
  <figcaption>
    <strong>Live in-browser transformer execution.</strong> Clicking <em>Step</em> or <em>Play</em> runs the literal softmax attention + ReLU FFN matrix multiplies of our 338-core-weight Game of Life transformer in JavaScript and checks every cell against exact Game of Life. Switch precision to <em>10-bit</em> or <em>dense_add σ=1e−4</em> to watch structural-zero leakage break the automaton live.
  </figcaption>
</figure>

How does a single attention head count the 8 surrounding cells on a $$16\times 16$$ torus? Each token $$i=(r,c)$$ carries 8 fixed trigonometric coordinate channels—$$\cos(\theta_r), \sin(\theta_r), \cos(2\theta_r), \sin(2\theta_r)$$ for row and column—plus its alive bit $$a_i \in \{0,1\}$$ in channel 8 and a scratch slot $$s_i$$ in channel 9. The key/query dot product computes a **separable quartic-cosine kernel**:

$$S(i, j) = \beta \left[ f(\Delta r) + f(\Delta c) \right], \qquad f(\Delta) = c_1 \cos\!\left(\frac{2\pi \Delta}{H}\right) + c_2 \cos\!\left(\frac{4\pi \Delta}{H}\right)$$

Choosing $$c_1 = 2\cos\!\left(\tfrac{2\pi}{H}\right) + 1$$ and $$c_2 = -\tfrac{1}{2}$$ forces $$f(0) = f(\pm 1)$$ to tie **exactly** as the unique global maximum while every distance $$|\Delta| \ge 2$$ drops strictly below. With $$\beta = 160$$ (max weight magnitude just $$32.07$$), softmax assigns weight **$$1/9 \approx 0.1111$$** to the exact $$3\times 3$$ Moore patch—wrapping seamlessly across torus boundaries—and $$<10^{-7}$$ everywhere else. Click any cell in Figure 1 to inspect its live attention map.

The value projection reads channel 8 ($$a_j$$), so attention writes the Moore neighborhood average $$s_i = \tfrac{1}{9}(a_i + N_i)$$ into channel 9. Now notice an elegant compression of Conway’s birth/survival rules ($$B3/S23$$): define the single linear combination

$$u_i = 9 s_i - \tfrac{1}{2} a_i = N_i + \tfrac{1}{2} a_i.$$

Then $$u_i \in \{2.5, 3.0, 3.5\}$$ if and only if the cell should be **alive** on the next generation, while every dead outcome satisfies $$u_i \le 2.0$$ or $$u_i \ge 4.0$$! A 4-neuron ReLU trapezoid bump centered on $$[2.125, 2.375, 3.625, 3.875]$$ with output weights $$\pm 4$$—pure **dyadic binary fractions**—creates a flat self-restoring digital plateau with a $$0.125$$ noise margin on both sides. On every loop, the FFN cancels the old $$a_i$$ and $$s_i$$ and snaps channel 8 back to exact $$0$$ or $$1$$. Across all four benchmark patterns (`glider` 40 gens, `oscillators` 20 gens, chaotic `r_pentomino` 50 gens, and `pulsar` 18 gens on $$17\times 17$$), it matches ground truth **100% identically in float64, float32, and 11-bit FP16** (and even survives 8-bit BF16 on R-pentomino; 10-bit and 9-bit fail because of mid-bit trigonometric rounding asymmetry).

---

## Experiment 1: Census & float32 audit of all 25 LoopedWSP networks

The repository ships 11 core task networks (`add`, `mul`, `parity`, `chains`, `graph`, `maze`, `cellular`, `sort`, `hanoi`, `regex`, `checker`) and 14 extended networks—including five maze-compression sweep networks (`maze_size_40k` down to `maze_size_1k`), CLRS graph algorithms (`bfs`, `dfs`, `bellman_ford`, `dijkstra`, `mst_prim`, `floyd_warshall`, `dag_shortest`), `sudoku`, and `game_of_life`.

Auditing every `.npz` weight tensor reveals two defining signatures of weight-space programs:

1. **Extreme sparsity is the norm, not an optimization.** Twenty-three of the 25 networks sit between **85.3% and 99.9% exact zeros** (the two exceptions—`parity` at 66.8% and `clrs_lcs_length` at 59.9%—are dominated by dense sinusoidal position embeddings). The 10-million-parameter `checker` network has only **11,062 nonzero weights** (99.89% zeros) drawn from just **7 unique float values**. `hanoi` packs 427,654 dense entries down to 3,686 nonzeros (99.14% zeros), and `planbench_logistics` compresses 33.6 million dense entries to 494,054 nonzeros (98.53% zeros).
2. **18 of 20 executable networks survive native `float32`, but the 2 failures are spectacular.** Running every network with an official test runner in native `np.float32` passes 18/20 identically. The two failures are **`maze_size_1k`** (928 params, `max|w| = 30,999,466`—emits **zero** path cells on every 30×30 maze) and **`clrs_mst_prim`** (`max|w| = 2e10`—corrupts MST parent pointers).

<figure class="fig wide wsp-fig" id="wsp-census" style="--reserve: 430px;">
  <figcaption>
    <strong>25-network census (+ our 2 constructions).</strong> Almost every hand-written transformer lies near or below the 90%–99.9% sparsity diagonals. Click any dot or table column header to sort by dense count, nonzero count, sparsity, or maximum weight magnitude.
  </figcaption>
</figure>

---

## Experiment 2: Structural-zero isolation walls & mantissa cliffs

If 90%–99.9% of weights are exact zeros, what role do those zeros play? Are they merely unused capacity, or are they active architectural structure?

To test this, I perturbed six representative networks (`parity`, `chains`, `graph`, `maze_19k`, `maze_928`, plus our `gol_338`) under two noise regimes across $$\sigma \in [10^{-10}, 10^{-1}]$$:

- **`dense_add`**: add $$\mathcal{N}(0, \sigma^2)$$ to **every** parameter, including the structural zeros.
- **`nz_rel`**: multiply **only the nonzero weights** by $$(1 + \mathcal{N}(0, \sigma^2))$$, keeping every structural zero clamped at exact `0.0`.

<figure class="fig wide wsp-fig" id="wsp-basin" style="--reserve: 380px;">
  <figcaption>
    <strong>Noise survival &amp; IEEE-754 mantissa cliffs.</strong> <em>Left:</em> Perturbing structural zeros (<code>dense_add</code>) kills programs 100×–1,000× earlier than scaling the nonzero circuit (<code>nz_rel</code>). <em>Right:</em> Truncating mantissa bits in both weights and activations reveals massive precision cliffs—and shows how our dyadic <code>maze_891_fp32</code> pushes the floor down by over 16 bits.
  </figcaption>
</figure>

The gap is stark across every network tested:

- **`chains` (4,763 dense / 698 nnz)** collapses under `dense_add` at **$$\sigma = 10^{-8}$$** (accuracy drops to 84%, then 20% at $$10^{-7}$$), yet survives `nz_rel` at **100% through $$\sigma = 10^{-5}$$**—a **1,000×** gap.
- **`graph` (6,966 dense / 642 nnz)** shows the same **1,000×** wall: `dense_add` breaks at $$\sigma = 10^{-8}$$, while `nz_rel` holds 100% to $$\sigma = 10^{-5}$$.
- **`maze_19k` (19,936 dense / 922 nnz)** breaks under `dense_add` at $$\sigma = 10^{-4}$$, while `nz_rel` stays **100% exact through $$\sigma = 3\times 10^{-3}$$** (a 30× margin).
- **`maze_928`** (`maze_size_1k`) collapses to **0% at $$\sigma = 10^{-10}$$** in *both* regimes! Its mantissa cliff tells the same story: `maze_19k` survives all the way down to **11-bit FP16** (100% exact), `clrs_mst_prim` holds to 28 bits and dies at 24-bit FP32, and **`maze_928` dies above 36 bits of mantissa**—requiring nearly full float64 precision just to emit a single path cell.

Why are the zeros so much more fragile than the nonzeros? Because in a looped transformer, the residual stream is a **wire-routed bus**. Each channel holds a dedicated variable (coordinate, BFS distance, phase flag, clock counter). An exact `0.0` in $$W_Q, W_K, W_1, W_2$$ is an **isolation wall** keeping one bus wire from leaking into another. Adding even $$10^{-8}$$ to those zeros shorts every high-magnitude channel (like a $$10^4$$ clock or gate) into every sensitive low-magnitude channel on every single loop, compounding exponentially over $$R$$ iterations.

---

## Experiment 3: Generalization, adversarial mazes, and the `snake_405` loop-budget bug

Hand-compiled algorithms often trade generality for compression. To test where MBZUAI’s six maze networks truly generalize—and where they cheat—I evaluated all six (`maze_core_19k` and the five compression-sweep models `40k`, `20k`, `10k`, `5k`, `1k`) on a 6-size grid sweep (`10×10`, `15×15`, `29×29`, `30×30`, `31×31`, `40×40`) plus three adversarial $$30\times 30$$ stress tests:

- **`open_room`**: an empty $$28\times 28$$ interior with $$\binom{54}{27} \approx 1.9\times 10^{15}$$ tied shortest paths (stress-testing deterministic tie-breaking).
- **`unsolvable`**: a solid wall bisecting `S` and `G` (must emit zero `o` cells).
- **`snake_405`**: a legal $$30\times 30$$ serpentine corridor with a unique shortest path of length $$d = 404$$ (requiring 403 `o` cells).

<figure class="fig wide wsp-fig" id="wsp-generalization" style="--reserve: 430px;">
  <figcaption>
    <strong>Maze generalization, real 30×30 wavefront dynamics, and loop-budget rescue.</strong> Toggle between the 6×6 + stress heatmap, the real <code>maze_core_19k</code> loop scrubber (exact convergence at loop 224 = 2d), and the side-by-side <code>snake_405</code> comparison showing <code>maze_size_1k</code> at default <code>R=1,415</code> vs <code>R=1,850</code>.
  </figcaption>
</figure>

Three crisp empirical discoveries stand out:

1. **Four of the five compressed maze models hardcode the $$30\times 30$$ stride.** `maze_size_40k`, `10k`, `5k`, and `1k` pass *only* $$30\times 30$$ and fail even $$29\times 29$$ and $$31\times 31$$ because their coordinate boot-up bakes in the exact row width $$31$$ (30 cells + newline). `maze_size_20k` generalizes up to $$31\times 31$$ and fails $$40\times 40$$ only because its tokenizer clamps coordinates at 31. Only **`maze_core_19k`** generalizes cleanly across all six sizes from $$10\times 10$$ to $$40\times 40$$.
2. **Every maze model passes `open_room` (6/6) and `unsolvable` (6/6), and `maze_core_19k` is an exact fixed point.** On the official $$30\times 30$$ maze ($$d = 112$$), `maze_core_19k` completes BFS on loop 112, completes traceback to 100% exactness on loop **$$224 = 2d$$**, and stays bit-for-bit frozen if run to $$4\times$$ loops.
3. **All five size-sweep networks fail `snake_405`—not because their algorithm is wrong, but because their loop counter runs out.** On `maze_size_1k`, the config sets $$R = 1{,}415$$. The network spends **945 loops** on its CORDIC coordinate boot-up, leaving $$1{,}415 - 945 = 470$$ solve loops. On `snake_405` ($$d=404$$), BFS consumes 403 loops, leaving exactly **67 loops** for traceback—and sure enough, `maze_size_1k` halts cleanly after emitting **67 of 403** `o` cells! Raising `R` from `1415` to `1850` with **zero changes to any weight** recovers all **403/403** cells identically.

---

## Experiment 4: The razor-edge loss landscape—and why dense Adam destroys exact $$W^*$$

If these analytical solutions $$W^*$$ live inside the exact same parameter space as trained transformers, why doesn’t gradient descent ever discover 928-weight maze solvers—or even 801-weight parity circuits?

I first sampled 1D cross-entropy loss slices $$\mathcal{L}(W^* + \alpha u)$$ along random unit vectors $$u$$ (dense vs restricted to the nonzero support of $$W^*$$). On `chains`, moving just **$$\alpha = 10^{-5}$$** along a dense unit direction catapults cross-entropy from **$$0.57 \to 26.38$$** and crashes accuracy from **100% to 0%**, while the sparse-support direction stays 100% accurate 10×–100× farther.

Next, I wrote an **exact analytical BPTT + Adam** engine in NumPy for `parity`’s recurrent core ($$n = 16, R = 16$$, 801 core parameters / 101 nonzero with fixed positional embeddings; finite-difference gradient check relative error $$1.28\times 10^{-3}$$) and asked two questions: can Adam find a solution from random Xavier initialization, and what happens if we initialize Adam **directly at the exact analytical solution $$W^*$$**?

<figure class="fig wide wsp-fig" id="wsp-landscape" style="--reserve: 380px;">
  <figcaption>
    <strong>1D loss slices &amp; exact-BPTT Adam on parity.</strong> <em>Left:</em> Dense unit perturbations hit a near-vertical loss wall at α = 10⁻⁵ on <code>chains</code> and <code>graph</code>. <em>Right:</em> Starting directly at 100%-accurate <code>W*</code>, dense Adam destroys the circuit even at <code>lr = 1e−4</code>, whereas support-masked Adam lowers loss from 0.313 to 0.075 while keeping 100% accuracy.
  </figcaption>
</figure>

The result is a striking demonstration of why weight-space programs occupy a completely alien region of loss space:

- **$$W^*$$ is NOT a stationary point of cross-entropy.** At exact $$W^*$$, `parity` gets **100.0% accuracy** with cross-entropy $$\mathcal{L}(W^*) = 0.313$$—because its hand-written output logits are finite ($$\pm 1.2$$), not $$\pm\infty$$—so its gradient norm is huge: **$$\|\nabla \mathcal{L}(W^*)\|_2 = 76.4$$**.
- **Five random Xavier Adam seeds** all stall near chance (**31%–48%**) under exact 16-loop BPTT.
- **Dense Adam initialized *at* $$W^*$$ immediately destroys it.** Whether at `lr = 3e-3` or a conservative `lr = 1e-4`, Adam computes tiny nonzero gradients on the 700 structural zeros, normalizes them by $$\sqrt{\hat{v}_t}$$ to take **full $$\pm\text{lr}$$ steps off every zero isolation wall**, and collapses accuracy from **100.0% down to 50.8%** (loss rising $$0.313 \to 0.693$$).
- **Masking gradients to the 101-weight nonzero support flips the outcome completely.** When Adam is only allowed to move the 101 nonzero entries (leaving the 700 isolation walls locked at exact `0.0`), it smoothly amplifies the logit margin, driving cross-entropy down from **$$0.313 \to 0.075$$** while maintaining **100.0% accuracy**!

Hand-written looped transformers aren’t sitting in wide valleys that SGD can roll into; they sit on **razor-thin sparse manifolds** bordered by cliff walls in every zero coordinate. Standard adaptive optimizers like Adam normalize tiny off-manifold gradients into giant steps right off the cliff.

---

## Experiment 5B: Compressing 928 → 891 weights and rescuing `maze_size_1k` in float32

Finally, I went back to the headline failure from Experiment 1: why did LoopedWSP’s 928-weight `maze_size_1k` fail completely in native `float32` (`o = 0` on every maze), and could we both **fix it in float32** and **shrink it below 928 parameters**?

Instrumenting `maze_size_1k`’s 12-channel residual stream loop by loop in float64 vs float32 pinpointed the exact bug to a single loop: **loop `t = 1057`**, the very first step of traceback after BFS reaches the goal! Two separate numerical traps collided:

1. **A 31-million-scale boot-up gate.** Neurons 2–8 of the FFN gate the solve phase behind a `945`-loop clock using gain `32,768` and bias **`-30,998,529`**. At magnitude $$3.1\times 10^7$$, IEEE-754 `float32` has a ULP (spacing between adjacent representable floats) of **`2.0`**—completely wiping out fractional offsets!
2. **Non-dyadic trapezoid offsets (`[-0.6, -0.4, +0.4, +0.6]`, $$W_2 = \pm 5$$).** Even after shrinking the gate bias by $$16\times$$ (from `-30,998,529` down to **`-1,938,346`**, where the float32 ULP shrinks dramatically), neurons 5–8 compute a sharp trapezoid bump around `c8 = 1.0` using decimal offsets `±0.4` and `±0.6`—numbers with infinite repeating binary expansions. Adding `±0.4` to `-64,576` in float32 rounded the bump output from exact `2.0` to **`2.015625`** (`+1/64`), which the downstream `1000×` traceback gate amplified into **`+15.625`** on channel 11, permanently killing traceback after one cell!

Replacing those four decimal offsets with **exact dyadic binary fractions `[-0.75, -0.25, +0.25, +0.75]`** (and halving $$W_2$$ from $$\pm 5 \to \pm 2$$) eliminates the float32 rounding overshoot completely:

| Metric | Original `maze_size_1k` | Our `maze_891_fp32` | Delta |
| :--- | ---: | ---: | ---: |
| **Total dense parameters** | 928 | **891** | **−37 params** |
| **Core dense / nonzero** | 808 / 117 | **795 / 116** | −13 / −1 |
| **Max weight magnitude** | `30,999,466` | **`1,938,346`** | **16× smaller** |
| **5× 30×30 mazes in `float64`** | 5 / 5 exact | **5 / 5 exact** | tied |
| **5× 30×30 mazes in `float32`** | **0 / 5** (`o = 0`) | **5 / 5 exact** (`o = 111, 19, 59, 7, 117`) | **rescued** |
| **Mantissa precision floor** | Fails at **36 bits** | **Exact down to 20 bits** | **>16 bits gained** |

And where did the **−37 parameters** come from? Pure representation hygiene—no new architectural cheats:

1. `maze_size_1k` hashes the 5 input characters (`#`, `G`, `\n`, `' '`, `S`) via `ord(ch) % 7`, leaving 2 of the 7 rows of `emb.0` ($$7 \times 12$$) completely dead. Replacing that with the collision-free 5-bucket bitwise hash `(ord(ch) ^ (ord(ch) >> 4)) % 5` shrinks `emb.0` from $$7\times 12 \to 5\times 12$$ (**−24 parameters**).
2. Its output vocabulary includes an unused empty string `alphabet[0] = ""` that is never emitted. Dropping it shrinks `W_out` from $$12\times 7 \to 12\times 6$$ and `b_out` from $$7 \to 6$$ (**−13 parameters**).

Together, `maze_891_fp32` drops to **891 total weights** (135 nonzero), passes **5/5 30×30 mazes identically in native `float32`**, and survives mantissa truncation all the way down to **20 bits**—four full bits of safety headroom below standard single-precision floats.

---

## What weight-space programming actually teaches us

Putting all five experiments together yields a sharp picture of what LoopedWSP is—and what it is not:

- **It is real, not a parlor trick.** Eighteen of twenty networks run bit-for-bit in `float32`; `maze_core_19k` generalizes from $$10\times 10$$ to $$40\times 40$$ and runs accurately down to **11-bit FP16**; and we built a new 338-core-weight Conway’s Game of Life transformer from scratch that runs in FP16 and BF16 in a browser tab.
- **Exact zeros are load-bearing walls.** Treating a weight-space program like a dense trained network—whether by adding $$10^{-8}$$ noise or running dense Adam from exact $$W^*$$—immediately destroys it because those zeros insulate the residual-stream bus wires from each other.
- **Binary arithmetic matters when you compile into floats.** The single difference between a float64-only curiosity (`maze_size_1k`, dying at 36 bits) and a hardware-viable 20-bit float32 circuit (`maze_891_fp32`) was respecting floating-point ULPs and choosing dyadic trapezoid thresholds.

<details class="wsp-methods">
  <summary>Reproducibility &amp; experimental methodology</summary>
  <p>All 25 original networks were evaluated directly from <code>mbzuai-oryx/LoopedWSP</code> using NumPy 2.5.5 (<code>float64</code> and native <code>float32</code>). All five experiment scripts (<code>exp1_census_precision.py</code> through <code>exp5_our_transformers.py</code>), their raw JSON outputs, and the data compiler (<code>build_data.py</code>) are committed under <code>_tools/looped-wsp/</code> on the <code>looped-wsp-experiments</code> branch. Figure 1 executes the unmodified <code>gol_338_core</code> weight matrices directly in JavaScript via standard softmax attention and ReLU FFN ops, with bit-exact IEEE-754 mantissa masking via <code>DataView</code>.</p>
</details>
