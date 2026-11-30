---
layout: post
title: "Dissecting looped weight-space programs—and rescuing the 928-weight maze in float32"
description: >-
  An empirical dissection of all 25 hand-written looped transformers in
  MBZUAI's LoopedWSP: a 24-network float32 audit revealing a sharp 2^24 ceiling,
  1000x structural-zero isolation walls, a hidden newline readout quirk and
  loop-budget cliff, why 99.99% of parity's gradient energy hits W1's exact
  zeros, a live 338-core-weight Game of Life transformer, and an 891-weight
  float32-safe maze solver.
image: /assets/social/programming-in-weight-space.png
date: 2026-11-26 10:00:00 -0500
excerpt: >-
  Claude Opus directly wrote the weights of 25 looped transformers down to 928
  parameters with zero gradient descent. I audited 24 of them in native
  float32, mapped their 2^24 precision cliff and 99.99% zero-wall gradient
  explosion, built a 338-core-weight Game of Life transformer running live in
  this tab, and rescued the 928-weight maze solver in float32 while trimming it
  to 891 weights.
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

Earlier this month, researchers at MBZUAI released [LoopedWSP](https://github.com/mbzuai-oryx/LoopedWSP)—a set of 25 looped transformers whose weights were written analytically by Claude Opus with **zero gradient descent**. There is no training run, no dataset, and no optimizer: just standard scaled dot-product attention, ReLU feed-forward blocks, and an outer loop that feeds the residual stream back through the same tiny layer stack $$R$$ times. The smallest maze solver in the repo solves $$30\times 30$$ shortest-path mazes in **928 dense parameters** (136 nonzero floats).

Hand-compiled neural networks are notorious for hiding fragile shortcuts—huge weights that silently require `float64`, hardcoded input strides, or razor-thin precision margins that would never survive real hardware. I cloned all 25 networks and ran five empirical probes on them, then wrote two new looped transformers of my own: a **338-core-weight (42 nonzero) Conway’s Game of Life transformer** running live in JavaScript below, and **`maze_891_fp32`** (plus a spec-identical **904-weight** variant), which rescues `maze_size_1k` in native `float32` and cuts 37 dead parameters in the process.

<div class="wsp-hero-strip" role="navigation" aria-label="Headline experimental findings">
  <a class="wsp-hero-card" href="#wsp-census" data-fig="wsp-census" data-cmd='{"view":"wall","filter":"all","select":"maze_size_1k"}'>
    <span class="wsp-hero-k">Native Float32 Audit</span>
    <span class="wsp-hero-v bad">20 / 24</span>
    <span class="wsp-hero-d">19/19 pass below 2²⁴; 4/5 fail above</span>
  </a>
  <a class="wsp-hero-card" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"r_pentomino_16x16","prec":"fp64"}'>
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

## Live in your browser: a 338-core-weight Game of Life transformer

Before dissecting MBZUAI’s weights, it helps to watch one of these programs run live. Below is a **1-layer, 1-head** looped transformer ($$d_{\text{model}} = 10$$, $$d_k = 8$$, $$d_v = 1$$, $$d_{\text{ff}} = 6$$) executing its literal attention and ReLU matrix multiplies in JavaScript. Its entire recurrent core has **338 dense weights**—only **42 nonzero**—plus $$16\times 16$$ sinusoidal torus embeddings. One loop equals one exact generation of Conway’s Game of Life.

<figure class="fig wide wsp-fig" id="wsp-gol-lab" data-src="{{ '/assets/data/looped-wsp/data.json' | relative_url }}" style="--reserve: 475px;">
  <figcaption>
    <strong>Live in-browser transformer execution.</strong> Every click of <em>Step</em> or <em>Play</em> runs the unmodified <code>gol_338_core</code> weight matrices in JavaScript and checks all 256 cells against exact Game of Life. Click any cell to inspect its 3×3 toroidal attention map, or switch to <em>Draw</em> to seed your own pattern.
  </figcaption>
</figure>

How does one attention head count the 8 surrounding cells on a $$16\times 16$$ torus? Each token $$i=(r,c)$$ carries 8 fixed trigonometric coordinates—$$\cos(\theta_r), \sin(\theta_r), \cos(2\theta_r), \sin(2\theta_r)$$ for row and column—plus its alive bit $$a_i \in \{0,1\}$$ in channel 8 and a scratch slot $$s_i$$ in channel 9. The query-key dot product evaluates a **separable quartic-cosine kernel**:

$$S(i, j) = \beta \left[ f(\Delta r) + f(\Delta c) \right], \qquad f(\Delta) = c_1 \cos\!\left(\frac{2\pi \Delta}{H}\right) + c_2 \cos\!\left(\frac{4\pi \Delta}{H}\right)$$

Setting $$c_1 = 1 + \cos\!\left(\tfrac{2\pi}{H}\right)$$ and $$c_2 = -\tfrac{1}{2}$$ forces $$f(0) = f(\pm 1) = \tfrac{1}{2} + \cos\!\left(\tfrac{2\pi}{H}\right)$$ to tie **exactly** as the unique global maximum, while every distance $$\lvert\Delta\rvert \ge 2$$ drops strictly below (on $$H = 16$$, $$f(0) = f(\pm 1) = 1.42388 > f(\pm 2) = 1.36039$$). With $$\beta = 160$$ (max weight magnitude just $$32.07$$), softmax puts weight $$1/9 \approx 0.1111$$ on the exact $$3\times 3$$ Moore neighborhood—wrapping cleanly across torus edges—and $$\lt 10^{-7}$$ everywhere else.

The value head copies $$a_j$$ into channel 9, producing the neighborhood average $$s_i = \tfrac{1}{9}(a_i + N_i)$$. Conway’s birth/survival rules ($$B3/S23$$) then collapse into a single linear statistic:

$$u_i = 9 s_i - \tfrac{1}{2} a_i = N_i + \tfrac{1}{2} a_i.$$

A cell is alive on the next generation if and only if $$u_i \in \{2.5, 3.0, 3.5\}$$, while every dead outcome satisfies $$u_i \le 2.0$$ or $$u_i \ge 4.0$$. A 4-neuron ReLU trapezoid bump with knots at **pure dyadic binary fractions** $$[2.125, 2.375, 3.625, 3.875]$$ and output weights $$\pm 4$$ builds a flat, self-restoring digital gate with a $$0.125$$ margin on both sides. On every loop, the FFN cancels the old $$a_i$$ and $$s_i$$ and snaps channel 8 back to exact $$0$$ or $$1$$.

Because every threshold is a dyadic fraction and $$\max\lvert w\rvert = 32.07$$, the circuit passes `glider` (40 gens), `oscillators` (20 gens), chaotic `r_pentomino` (50 gens), and `pulsar` (18 gens on $$17\times 17$$) identically in `float64`, `float32`, and 11-bit `FP16`. Try <a class="act" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"r_pentomino_16x16","prec":"bf16","steps":20}'>running R-pentomino in 8-bit BF16</a> (it survives all 50 generations!), then <a class="act" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"r_pentomino_16x16","prec":"b10","steps":12}'>switch to 10-bit mantissa</a> or <a class="act" href="#wsp-gol-lab" data-fig="wsp-gol-lab" data-cmd='{"preset":"glider_16x16","prec":"dense_1e4","steps":10}'>inject dense σ = 10⁻⁴ noise</a> to watch asymmetric rounding and zero-wall leakage tear the board apart live.

---

## Experiment 1: Census and the 2²⁴ float32 wall

LoopedWSP contains **10 core** networks (`boolean_expressions`, `chains`, `checker`, `dyck_languages`, `graph`, `hanoi`, `maze`, `parity`, `shuffled_objects`, `web_of_lies`) and **15 extended** networks—the five maze-compression models (`maze_size_40k` down to `maze_size_1k`), three CLRS algorithms (`clrs_lcs_length`, `clrs_mst_prim`, `clrs_scc`), three PlanBench domains (`planbench_blocksworld`, `planbench_logistics`, `planbench_mystery_blocksworld`), `graphwalks`, `satlib`, and two Sudoku solvers (`sudoku_extreme`, `sudoku_loop_limit`).

I audited all 25 weight files for sparsity and dynamic range, and executed **24 of the 25** in both `float64` and native `np.float32`—including `web_of_lies` and `shuffled_objects` on genuine prompts from `google-deepmind/bbeh`, `graphwalks`, `hanoi` up through $$N=12$$ (4,095 moves), and the 60-layer × 1,000-loop `sudoku_loop_limit`. Only `sudoku_extreme` (40,000 loops × 5 layers per puzzle) was left unrun on CPU.

<figure class="fig wide wsp-fig" id="wsp-census" style="--reserve: 475px;">
  <figcaption>
    <strong>All 25 LoopedWSP networks + our 2 constructions.</strong> Switch between the <em>2²⁴ Float32 Wall</em> view (plotting <code>max|w|</code> against nonzero count) and <em>Sparsity</em> (dense vs nonzero). Hover any dot or click column headers to inspect exact specs.
  </figcaption>
</figure>

Two sharp patterns jump straight off the scatter plot:

1. **Extreme sparsity is structural, not cosmetic.** Twenty-three of the 25 networks are **85.3% to 99.9% exact zeros** (the two lower ones—`parity` at 66.8% and `clrs_lcs_length` at 59.9%—are padded by dense positional tables). The 10-million-parameter `checker` network has just **11,062 nonzero weights** (99.89% zero) drawn from 7 unique float values; `sudoku_extreme` has 4.24 million dense parameters but only 55,610 nonzeros (98.69% zero).
2. **Native `float32` splits cleanly at IEEE-754’s exact-integer ceiling $$2^{24} = 16{,}777{,}216$$.** Above $$2^{24}$$, `float32` spacing jumps to $$\text{ULP} \ge 2$$—adjacent odd integers can no longer be represented at all. Across all 24 audited networks, **19 of 19** with $$\max\lvert w\rvert \le 2^{24}$$ pass native `float32` identically (including `parity`, sitting at $$4095^2 = 16{,}769{,}025$$, just 8,191 below the wall!). Above $$2^{24}$$, **4 of 5** fail—<a class="act" href="#wsp-census" data-fig="wsp-census" data-cmd='{"view":"wall","filter":"fail"}'>filter to all four FP32 failures</a>:

| Network | $$\max\lvert w\rvert$$ | `float64` result | Native `float32` result | Why it breaks |
| :--- | ---: | :--- | :--- | :--- |
| `clrs_mst_prim` | `2.00e+10` | exact (`1105`) | wrong (`3164`) | $$10^{10}$$ weights crush tie-breaking |
| `web_of_lies` | `1.46e+09` | **5 / 5** (BBEH) | **0 / 5** (BBEH) | huge position table exceeds $$2^{24}$$ |
| `shuffled_objects` | `8.57e+08` | **4 / 4** (BBEH) | **0 / 4** (BBEH) | passes 3-person toy, fails 7-person BBEH |
| `maze_size_1k` | `3.10e+07` | exact (`111` cells) | **0 cells** | `−30,998,529` bias has ULP `2.0` |

The lone network above $$2^{24}$$ that survives short prompts is `dyck_languages` (`2.00e+08`), only because its largest entries sit in unused tail rows of its 4,096-position table. Notice `shuffled_objects` too: on a tiny 3-person sanity prompt it passes `float32`, but on genuine 7-person `google-deepmind/bbeh` prompts it collapses from `4/4` to `0/4`—a good reminder that toy smoke tests hide precision bugs. Similarly, `hanoi` passes `float32` cleanly through $$N = 12$$ (4,095 moves), while MBZUAI’s own runner switches to `float64` for $$N = 20$$ (1,048,575 moves).

---

## Experiment 2: Structural-zero isolation walls & mantissa cliffs

If 85%–99.9% of a weight-space program is exact `0.0`, are those zeros dead padding or load-bearing circuitry?

I perturbed six networks (`parity`, `chains`, `graph`, `maze_19k`, `maze_928`, plus our `gol_338`) across $$\sigma \in [10^{-10}, 10^{-1}]$$ under two regimes: **`dense_add`** adds $$\mathcal{N}(0, \sigma^2)$$ to *every* weight (breaking exact zeros), while **`nz_rel`** multiplies *only the nonzero weights* by $$(1 + \mathcal{N}(0, \sigma^2))$$ (keeping every `0.0` locked).

<figure class="fig wide wsp-fig" id="wsp-basin" style="--reserve: 425px;">
  <figcaption>
    <strong>Noise survival &amp; IEEE-754 mantissa cliffs.</strong> <em>Left:</em> Breaking exact zeros (<code>dense_add</code>, red) destroys circuits 30×–1,000× earlier than scaling active weights (<code>nz_rel</code>, blue). <em>Right:</em> Truncating mantissa bits in both weights and activations reveals the exact precision floor of each circuit.
  </figcaption>
</figure>

The zero-wall gap is dramatic on every circuit. On <a class="act" href="#wsp-basin" data-fig="wsp-basin" data-cmd='{"model":"chains"}'>`chains`</a> and <a class="act" href="#wsp-basin" data-fig="wsp-basin" data-cmd='{"model":"graph"}'>`graph`</a>, `dense_add` collapses accuracy at **$$\sigma = 10^{-8}$$**, while `nz_rel` stays at **100% through $$\sigma = 10^{-5}$$**—a **1,000×** gap. On <a class="act" href="#wsp-basin" data-fig="wsp-basin" data-cmd='{"model":"maze_19k"}'>`maze_19k`</a>, `dense_add` breaks at $$10^{-4}$$ while `nz_rel` holds to $$3\times 10^{-3}$$. And <a class="act" href="#wsp-basin" data-fig="wsp-basin" data-cmd='{"model":"maze_928"}'>`maze_928` (`maze_size_1k`)</a> drops to **0% at $$\sigma = 10^{-10}$$** in *both* regimes—its mantissa curve on the right dies above **36 bits**, whereas `maze_19k` and our `gol_338` both run exact all the way down to **11-bit FP16**.

Why are the zeros so much more fragile than the nonzeros? Because a looped transformer treats its residual stream as a **wire-routed bus**. Each channel holds a separate register (coordinate, BFS distance, phase flag, clock counter). An exact `0.0` in $$W_Q, W_K, W_1, W_2$$ is an **insulating wall** between wires. Adding $$10^{-8}$$ to those zeros shorts every $$10^4$$ gate channel into every sensitive unit-scale wire on every single loop, compounding over $$R$$ iterations.

---

## Experiment 3: Generalization, a newline readout bug, and the `snake_405` loop cutoff

To see where MBZUAI’s six maze networks truly generalize and where compression bakes in shortcuts, I ran all six (`maze_core_19k` plus `maze_size_40k` through `maze_size_1k`) across six grid sizes (`10×10`, `15×15`, `29×29`, `30×30`, `31×31`, `40×40`) and three adversarial $$30\times 30$$ stress mazes: **`open_room`** (an empty interior with $$\binom{54}{27} \approx 1.9\times 10^{15}$$ tied shortest paths), **`unsolvable`** (solid divider wall; must emit zero `o` cells), and **`snake_405`** (a valid serpentine corridor of length $$d = 404$$, requiring 403 `o` cells).

<figure class="fig wide wsp-fig" id="wsp-generalization" style="--reserve: 480px;">
  <figcaption>
    <strong>Maze generalization, 30×30 wavefront scrubber, and loop-budget rescue.</strong> Toggle <em>Mask '\n' readout</em> in the matrix to uncover <code>maze_size_10k</code>'s hidden generalization, scrub the live <code>maze_core_19k</code> wavefront, or compare <code>snake_405</code> at <code>R=1,415</code> vs <code>R=1,850</code>.
  </figcaption>
</figure>

Three concrete results fall out of this matrix:

1. **`maze_size_10k` doesn’t actually fail smaller grids—only its newline readout does.** Under the raw checker, `maze_size_10k` looks just as hardcoded as `40k`, `5k`, and `1k`. Inspecting its raw string output tells a different story: on `10×10`, `15×15`, and `29×29`, every maze cell is **100% shortest-path exact**, but its output head maps `\n` to `#` whenever `col ≠ 30` (corrupting 9, 14, and 28 newlines respectively). Click <a class="act" href="#wsp-generalization" data-fig="wsp-generalization" data-cmd='{"tab":"matrix","masknl":true}'>Mask `\n` readout ON</a> in Figure 4 to watch all three cells flip green—`maze_size_10k` only genuinely fails `31×31` by overflowing its 30-wide coordinate table. Meanwhile `maze_core_19k` passes every size from `10×10` to `40×40` cleanly, and <a class="act" href="#wsp-generalization" data-fig="wsp-generalization" data-cmd='{"tab":"wavefront"}'>its 30×30 wavefront</a> hits exact convergence at loop $$224 = 2d$$ and remains an exact fixed point through $$4\times$$ loops.
2. **All six models pass `open_room` and `unsolvable`.** Tie-breaking is deterministic across $$1.9\times 10^{15}$$ equal paths, and no network hallucinates a path across a sealed wall.
3. **Every size-sweep model fails `snake_405` purely because its loop counter runs out.** `maze_size_1k` hardcodes $$R = 1{,}415$$. Its CORDIC coordinate boot-up spends **945 loops**, leaving $$1{,}415 - 945 = 470$$ solve loops. On `snake_405` ($$d = 404$$), BFS consumes 403 loops, leaving **67 loops** for traceback—and `maze_size_1k` halts cleanly after emitting exactly **67 of 403** `o` cells. <a class="act" href="#wsp-generalization" data-fig="wsp-generalization" data-cmd='{"tab":"snake"}'>Inspect the side-by-side `snake_405` comparison</a>: raising `R` from `1415` to `1850` with **zero edits to any weight** recovers all `403/403` cells identically.

---

## Experiment 4: Why 99.99% of `parity`’s gradient energy lands on exact zeros

If these exact circuits $$W^*$$ live inside the same weight space as trained transformers, why does gradient descent never find them—and can Adam even *stay* at $$W^*$$ if you hand it the exact weights on a silver platter?

First, I probed 1D cross-entropy slices $$\mathcal{L}(W^* + \alpha u)$$ along random unit vectors $$u$$ (dense vs restricted to the nonzero support of $$W^*$$). On `chains`, stepping just $$\alpha = 10^{-5}$$ along a dense direction sends cross-entropy from **$$0.57 \to 26.38$$** and crashes accuracy from **100% to 0%**, while the sparse-support direction survives 10×–100× farther.

Next, I built an exact analytical BPTT + Adam engine in NumPy for `parity`’s recurrent core ($$d=6, L=1, H=1, d_{\text{ff}}=8$$, $$n=16, R=16$$). Counting only the trainable non-embedding recurrent core (keeping the positional embedding table fixed), `parity` has just **172 parameters: 33 active nonzero weights and 139 exact zero isolation walls**.

<figure class="fig wide wsp-fig" id="wsp-landscape" style="--reserve: 415px;">
  <figcaption>
    <strong>1D loss slices, gradient anatomy at W*, and exact-BPTT Adam on parity.</strong> Toggle the right panel between <em>Adam Runs</em> and <em>Gradient Anatomy</em> to see how 36 exact zeros inside <code>W₁</code> absorb 99.99% of squared gradient energy.
  </figcaption>
</figure>

Evaluating exact BPTT **directly at $$W^*$$** reveals why standard optimizers blow up hand-written circuits on step 1:

- **$$W^{\star}$$ is not a stationary point of cross-entropy.** At exact $$W^{\star}$$, `parity` achieves **100.0% accuracy** with cross-entropy $$\mathcal{L}(W^{\star}) = 0.31326$$—its hand-written output logits are finite, not $$\pm\infty$$—so its gradient norm is huge: $$\lVert\nabla \mathcal{L}(W^{\star})\rVert_2 = 76.4043$$.
- **99.99% of that squared gradient energy hits exact zero walls.** <a class="act" href="#wsp-landscape" data-fig="wsp-landscape" data-cmd='{"panel":"grad"}'>Switch Figure 5 to Gradient Anatomy</a>: the **139 exact zeros** carry $$\lVert g_{\text{zero}}\rVert_2 = 76.4001$$ while **all 33 active nonzero weights combined** carry just $$\lVert g_{\text{nz}}\rVert_2 = 0.7991$$—a **95.6× ratio**. The 36 exact zeros inside $$W_1$$ alone absorb $$\lVert g\rVert = 76.3391$$ (**99.83%** of gradient norm, **99.99%** of $$\lVert\nabla \mathcal{L}\rVert^2$$), because `parity` stores huge $$-i^2$$ position values in the residual stream directly beside active FFN neurons, separated only by `0.0` walls in $$W_1$$.
- **Dense Adam destroys $$W^*$$; support-masked Adam improves it.** <a class="act" href="#wsp-landscape" data-fig="wsp-landscape" data-cmd='{"panel":"adam"}'>Switch back to Adam Runs</a>: starting from exact $$W^*$$, dense Adam immediately steps off the 139 zero walls and collapses accuracy from **100.0% → 50.8%** (even at `lr = 1e-4`), while five Xavier-initialized seeds all stall near chance (31%–48%). Locking the 139 zero walls and letting Adam move *only* the 33 active nonzero weights flips the outcome completely: cross-entropy drops smoothly from **$$0.313 \to 0.075$$** at **100.0% accuracy**.

Hand-written weight-space programs do not sit inside wide basins that SGD can roll into; they sit on razor-thin sparse manifolds whose steepest gradient directions point straight off the manifold through exact zeros.

---

## Experiment 5: Surgical float32 rescue of `maze_size_1k` (928 → 904 → 891)

Finally, I went back to the headline failure from Experiment 1: why did LoopedWSP’s 928-weight `maze_size_1k` emit **zero** path cells in native `float32`, and could we rescue it in `float32` *and* beat its 928-parameter footprint?

Tracing all 12 residual channels loop by loop uncovered not one bug, but **two stacked floating-point traps**—and the second one only becomes visible after you fix the first:

1. **Trap 1 (scale overflow at boot-up).** Neurons 2–8 of the FFN gate the solve phase behind the 945-loop coordinate clock using gain `32,768` and bias **`−30,998,529`**. Because $$3.1\times 10^7 > 2^{24}$$, `float32` has $$\text{ULP} = 2.0$$—rounding destroys the boot-up clock, channel 11 freezes at `−2062.0`, and zero cells are ever traced.
2. **Trap 2 (the hidden decimal-knot deadlock at loop `t = 1057`).** Shrinking the gate scale by $$16\times$$ (bias `−30,998,529` → **`−1,938,346`**) rescues boot-up completely: at loop `t = 1056`, channel 11 hits the exact `float64` value `−938`, and traceback begins at `t = 1057` (`o = 1`)! And then it **deadlocks at `o = 1` forever**. Why? Neurons 5–8 compute a 4-ReLU trapezoid bump around `c8 = 1.0` with bias `64,576` (where `float32` has $$\text{ULP} = 1/256$$) using **decimal offsets `±0.4, ±0.6`** and `W2 = ±5`. Because `0.4` and `0.6` have infinite binary expansions, adding them to `64,576` in `float32` rounds off-grid, overshooting the trapezoid height from exact `1.000000` to **`1.015625` (`+1/64`)**. On the very next loop (`t = 1058`), the downstream `1000×` gate amplifies `+1/64` into `+15.625`, pinning channel 11 at `16.625` and killing traceback permanently!

<figure class="fig wide wsp-fig" id="wsp-rescue" style="--reserve: 525px;">
  <figcaption>
    <strong>Float32 Surgical Rescue Workbench (loops 1054 → 1065).</strong> Step through all four stages—watch <a class="act" href="#wsp-rescue" data-fig="wsp-rescue" data-cmd='{"stage":"orig_f32"}'>Orig FP32</a> die at boot-up, <a class="act" href="#wsp-rescue" data-fig="wsp-rescue" data-cmd='{"stage":"half_fix_f32"}'>Fix 1 only</a> overshoot to <code>1.015625</code> and freeze at <code>o=1</code>, and <a class="act" href="#wsp-rescue" data-fig="wsp-rescue" data-cmd='{"stage":"maze_891_f32"}'>Fix 1+2 (891 dyadic)</a> match <code>float64</code> bit-for-bit across all 7 stress mazes.
  </figcaption>
</figure>

Replacing the four decimal knots with **exact dyadic binary fractions `[-0.75, -0.25, +0.25, +0.75]`** and rescaling $$W_2$$ from $$\pm 5 \to \pm 2$$ lands every threshold squarely on the `1/256` IEEE-754 grid (`trap = 1.000000` exact), pushing the circuit’s mantissa floor from **>36 bits down to 20 bits**—four full bits of safety headroom below standard `float32`.

With float32 rescued, trimming dead parameter slots gives two clean variants:

- **`maze_904_fp32` (904 params, 136 nnz — 100% MBZUAI spec-compliant):** `maze_size_1k` hashes its 5 input characters (`#`, `G`, `\n`, `' '`, `S`) via `ord(ch) % 7`, leaving 2 of the 7 rows of `emb.0` ($$7\times 12$$) completely unused. Replacing that with the collision-free 5-bucket bitwise hash `(ord(ch) ^ (ord(ch) >> 4)) % 5` shrinks `emb.0` to $$5\times 12$$ (**−24 parameters**) while keeping the exact 7-token output vocabulary (`""` included).
- **`maze_891_fp32` (891 params, 135 nnz — compact):** Drops the unused empty-string class `alphabet[0] = ""` that is never emitted, shrinking `W_out` ($$12\times 7 \to 12\times 6$$) and `b_out` ($$7 \to 6$$) for another **−13 parameters**.

| Variant | Dense params | Nonzero | $$\max\lvert w\rvert$$ | Mantissa floor | 7× $$30\times 30$$ mazes (`float32`) |
| :--- | ---: | ---: | ---: | :--- | :--- |
| Original `maze_size_1k` | 928 | 136 | `30,999,466` | fails at **36 bits** | **0 / 7** (`o = 0`) |
| Half-fix (16× shrink only) | 928 | 136 | `1,938,346` | fails at **24 bits** | **0 / 7** (stuck at `o = 1`) |
| **Our `maze_904_fp32` (spec)** | **904** | 136 | **`1,938,346`** | **exact to 20 bits** | **7 / 7 exact** |
| **Our `maze_891_fp32` (compact)** | **891** | **135** | **`1,938,346`** | **exact to 20 bits** | **7 / 7 exact** |

Both `maze_904_fp32` and `maze_891_fp32` match `float64` bit-for-bit across all seven $$30\times 30$$ tests shown in the pill bar at the bottom of Figure 6—the official example, three random mazes, `snake_30x30`, `open_room_30x30`, and `unsolvable_30x30` (with `R = 1850` on the long snake corridor).

Looped weight-space programs turn out to be real, compact digital machines—twenty of twenty-four run natively in `float32`, `maze_core_19k` generalizes to $$40\times 40$$ in 11-bit FP16, and a 338-core-weight Game of Life transformer runs cleanly in BF16 right inside this browser tab. What separates them from trained networks isn’t mysticism; it’s two concrete engineering invariants: exact zeros act as electrical insulation between residual wires, and every threshold inside a float32 loop has to respect IEEE-754’s $$2^{24}$$ ceiling and binary grid. Break either invariant and the machine silently shorts out; respect both and even an 891-weight shortest-path solver runs without a single lost bit.

<details class="wsp-methods" markdown="1">
  <summary>Reproducibility &amp; experimental methodology</summary>

All 25 released networks were audited directly from [`mbzuai-oryx/LoopedWSP`](https://github.com/mbzuai-oryx/LoopedWSP) using NumPy 2.5.5 (`float64` and native `float32`). Twenty-four of 25 networks were executed end-to-end in both precisions (`web_of_lies` and `shuffled_objects` evaluated on genuine prompts from `google-deepmind/bbeh`; `hanoi` verified through $$N=12$$; `sudoku_extreme` omitted on CPU due to its 40,000-loop × 5-layer budget). All five experiment scripts (`exp1_census_precision.py` through `exp5_our_transformers.py`), their raw JSON outputs, and the compiler (`build_data.py` → `assets/data/looped-wsp/data.json`) live under [`_tools/looped-wsp/`](https://github.com/Sir-Teo/blogs/tree/looped-wsp-experiments/_tools/looped-wsp). Figure 1 executes the unmodified `gol_338_core` weight matrices directly in JavaScript with bit-exact IEEE-754 mantissa masking via `DataView`.
</details>
