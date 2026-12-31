---
layout: post
title: "Inside Inkling 2 Mini: how 24 layers think 48 layers deep"
summary: "Follow a token through the same twelve layers three times and see what carries over."
tags: [language-models, looped-transformers, interpretability, mixture-of-experts]
description: >-
  An interactive walkthrough of Thinking Machines Lab's Inkling 2 Mini, which
  stores 24 layers and runs the middle 12 three times, for 48 layer visits.
image: /assets/social/inside-inkling-2-mini.png
date: 2026-11-23 23:00:00 -0500
excerpt: >-
  Thinking Machines Lab's Inkling 2 Mini packs a 48-layer coding model into 24
  stored layers and a 19.53 GB native 4-bit checkpoint. Scrub through one token
  from prompt to output below.
links:
  - title: Announcement
    url: https://thinkingmachines.ai/news/inkling-2-mini/
  - title: Model card
    url: https://thinkingmachines.ai/model-card/inkling-2-mini/
  - title: Hugging Face
    url: https://huggingface.co/thinkingmachines/Inkling-2-Mini
  - title: modeling_inkling2_loop.py
    url: https://github.com/huggingface/transformers/blob/main/src/transformers/models/inkling2_loop/modeling_inkling2_loop.py
  - title: Goodfire study
    url: https://www.goodfire.com/research/interpreting-inkling-2-mini/
styles:
  - /assets/css/inkling-2-mini.css
scripts:
  - /assets/js/inkling-2-mini.js
---

How does a model with 24 layers get 48 layers of work out of each token? **Inkling 2 Mini** runs its first six layers once, its middle 12 three times and its last six once. The interesting part is what it remembers between passes.

On November 20, 2026, Thinking Machines Lab [released the model](https://thinkingmachines.ai/news/inkling-2-mini/) under Apache 2.0. It has 26.4B parameters, with 5.4B effectively active, and the native 4-bit checkpoint takes up **19.53 GB**.

Follow one token through the diagram. When it gets to the end of the middle layers, drag the slider back a little and watch which blocks feed the next pass. I made up the three example answers to illustrate the process. The architecture and Python code come from the release. Select a block to see the math and the corresponding lines of `modeling_inkling2_loop.py`.

<figure class="fig wide ink-mega" id="ink-mega" data-src="{{ '/assets/data/inkling-2-mini/data.json' | relative_url }}" style="--reserve: 930px">
<figcaption>Animated prompt-to-output walkthrough of <code>thinkingmachines/Inkling-2-Mini</code> built from <code>config.json</code>, <code>model.safetensors.index.json</code>, <code>modeling_inkling2_loop.py</code>, and Goodfire's interpretability study. Pick an example, scrub the timeline, or click any block or telemetry gauge to inspect its math, loop benchmarks, and Python source. The architecture, sizes, and code come from the released files. The steps shown for each prompt, the token probabilities, block-mix weights, active experts, draft tokens, and the <code>d₂₀₂₇</code> curve are illustrative, not measured from the model.</figcaption>
</figure>

## From input token to output in five stages

You can see how Inkling replaces the usual residual stream in [`modeling_inkling2_loop.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/models/inkling2_loop/modeling_inkling2_loop.py). Each pass starts from the same two blocks and selectively reads what the previous pass left behind.

1. **<a class="act" href="#ink-mega" data-u="0.05">Input (`v₀`)</a>:** A prompt token (201K vocab, $$d = 2{,}304$$) and optional 20×20 patches from the 23-layer Vision Transformer (292M) RMS-normalize into Block 0 ($$\mathbf{v}_0$$), preserved untouched for every downstream layer.
2. **<a class="act" href="#ink-mega" data-u="0.17">Prelude (`L0–L5`, 1×)</a>:** Runs once (five sliding-1024 layers plus one global layer at `L5`), summing sublayer outputs into Block 1 ($$\mathbf{v}_1$$). Every layer replaces RoPE with hidden-conditioned relative position bias (`d_rel = 16`, `rel_extent = 1024`), four kernel-4 short convolutions, attention sinks, sigmoid output gating, and softcapped SwiGLU (`4.0 / 25.0`).
3. **<a class="act" href="#ink-mega" data-u="0.40">Loop Core (`L6–L17`, 3×)</a>:** Instead of one growing residual vector, **Block Attention Residuals** take a learned softmax mixture over normalized 6-layer block sums. At the start of <a class="act" href="#ink-mega" data-u="0.42">Pass 2</a> and <a class="act" href="#ink-mega" data-u="0.62">Pass 3</a>, the block list **resets back to the prelude** $$[\mathbf{v}_0, \mathbf{v}_1]$$ and reads Pass $$t-1$$'s core blocks $$[\mathbf{v}_2^{[t-1]}, \mathbf{v}_3^{[t-1]}]$$ through 48 rank-64 gates (28.3M params = 0.11% of the checkpoint):

   $$
   \boldsymbol{\kappa} = 1 - \tanh(\mathbf{F}\mathbf{z}), \qquad \boldsymbol{\gamma} = \tanh(\mathbf{G}\mathbf{z}), \qquad \mathbf{x}' = \boldsymbol{\kappa} \odot \mathbf{x} + \boldsymbol{\gamma} \odot \mathbf{m}_s.
   $$

4. **<a class="act" href="#ink-mega" data-u="0.84">Coda (`L18–L23`, 1×)</a>:** The final six layers run once, the last four in MXFP8, and sum into Block 4 ($$\mathbf{v}_4$$).
5. **<a class="act" href="#ink-mega" data-u="0.96">Output + DSpark</a>:** A last mix over all the blocks feeds softcapped 201K logits (`30.0`) to sample the next word, while the bundled 0.64 GB **DSpark** drafter taps visits `[5, 23, 41, 48]` to propose 7 continuation tokens (~4,400 tok/s/GPU on 1× GB200).

## Coordinate $$d_{2027}$$ and caveats

Scrub to <a class="act" href="#ink-mega" data-u="0.39">Pass 1's return</a> and then <a class="act" href="#ink-mega" data-u="0.76">Pass 3's exit</a>. The curve at the bottom right illustrates what [Goodfire found](https://www.goodfire.com/research/interpreting-inkling-2-mini/). A single coordinate ($$d_{2027}$$) reaches an average RMS-normalized value of **+32.4**, about 46% of the total squared norm.

It surges at the end of Block 3 (`L17`) in Passes 1 and 2, which Goodfire believes tells the next pass to read Block 3. In Pass 3 the same layer makes a **large negative write**, which they take to be cleanup before the coda.

Because mid-block states live inside local sums, naive logit-lens fails mid-block while coda-lens and tuned-lens decode every orbit.

Reusing the middle layers gives the model more time to compute with the same stored weights. On SimpleQA, a test of closed-book recall, it scored 8.4%. On MultiChallenge it scored 50.0%, behind Qwen3.8-27B in multi-turn chat.

When the prompt imposes many constraints at once, the model card puts Inkling at 33.4% on ComplexConstraints, between Qwen3.8-27B (30.1%) and Muse Glimmer (35.6%). For coding, the result that matters most to me is the 10.2% rate of destructive actions in internal tests. It can also get stuck debugging. I'd run it in a sandbox.

<details class="ink-methods" markdown="1">
<summary>Sources, verification records, and dataset build</summary>

Every architecture parameter, byte count, code excerpt, and benchmark score was verified against the primary sources below, most of them published November 20–23, 2026, and compiled by `_tools/inkling-2-mini/build_data.py` into one static JSON file:

- **Primary release & model cards:** Thinking Machines Lab, [*Introducing Inkling 2 Mini*](https://thinkingmachines.ai/news/inkling-2-mini/), [*Inkling 2 Mini Model Card*](https://thinkingmachines.ai/model-card/inkling-2-mini/), [*TML-d24-varloop-research Model Card*](https://thinkingmachines.ai/model-card/tml-d24-varloop-research/), [*End-to-End 4-Bit Training*](https://thinkingmachines.ai/blog/end-to-end-4-bit-training/) (Nov 13, 2026), and [*Introducing Inkling 2 Small*](https://thinkingmachines.ai/news/inkling-2-small/) (Nov 5, 2026).
- **Checkpoints & upstream code:** [`thinkingmachines/Inkling-2-Mini`](https://huggingface.co/thinkingmachines/Inkling-2-Mini) (`19,525,870,752` bytes + `0.64 GB` `mtp.safetensors`), [`thinkingmachines/TML-d24-varloop-research`](https://huggingface.co/thinkingmachines/TML-d24-varloop-research), and Hugging Face Transformers [`modeling_inkling2_loop.py`](https://github.com/huggingface/transformers/blob/046bdb8cc2cee29d233964bb77fe6fd37cfe4aa3/src/transformers/models/inkling2_loop/modeling_inkling2_loop.py) at commit `046bdb8`, the version the excerpts come from.
- **Systems & interpretability:** Goodfire, [*Interpreting Inkling 2 Mini*](https://www.goodfire.com/research/interpreting-inkling-2-mini/) (Nov 20, 2026); [vLLM Day-0 Blog](https://vllm.ai/blog/2026-11-20-inkling2-mini); [Hugging Face Blog](https://huggingface.co/blog/inkling2mini); NDIF [*Looped Lens Challenge*](https://ndif.us/looped-lens-challenge) & [NNsight Guide](https://nnsight.net/blog/2026/11/20/opening-the-box-of-inkling-2-mini-using-nnsight-ndif/); Kimi Team (2026, [arXiv:2603.15031](https://arxiv.org/abs/2603.15031)).

[Compiled dataset (JSON)]({{ '/assets/data/inkling-2-mini/data.json' | relative_url }})

</details>
