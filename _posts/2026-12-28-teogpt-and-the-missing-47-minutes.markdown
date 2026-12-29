---
layout: post
title: "Single-author fine‑tuning with TeoGPT"
kicker: "Technical report   /   NLP"
deck: "A paired evaluation of text reconstruction and a longitudinal analysis of generated replies"
summary: "Two LoRA runs reduced prediction loss by about half. What changed in the writing?"
description: >-
  GLM and Inkling reduced validation loss by 50.9% and 48.3% on one author's writing.
  Eight figures examine task weighting, generation stability and the training recipe.
tags: [TeoGPT, fine-tuning, Fireworks, GLM, Inkling, personal data, LoRA, bits per byte]
excerpt: >-
  A single-author study of 5,668 training examples, 371 validation answers and
  4,184 generated replies. The model with the larger improvement still had higher final loss.
date: 2026-12-28 21:50:00 -0500
series: exports
image: /assets/social/teogpt-and-the-missing-47-minutes.png
article_class: tr-report
math: true
styles:
  - /assets/css/teogpt-report.css
  - /assets/css/teogpt-duel.css
scripts:
  - /assets/js/teogpt-scenes.js
  - /assets/js/teogpt-report.js
  - /assets/js/teogpt-duel.js
---

<div class="tr-resources"><a href="{{ '/assets/data/teogpt/teogpt-report.pdf' | relative_url }}">Download PDF</a><a href="{{ '/assets/data/teogpt/report.json' | relative_url }}">Figure data</a><a href="#recipe">Training details</a><a href="#availability">Data &amp; code</a></div>

<p class="tr-abstract"><strong>Abstract</strong> How much does fine-tuning improve a model’s ability to reconstruct one author’s writing from notes? I trained rank-8 adapters on 5,668 English and Chinese examples and evaluated both models on the same 371 answers. GLM 5.3 Flash reduced task-balanced prediction loss by 50.9% and Inkling 2 Small by 48.3%. Inkling retained a final advantage of 0.0234 bits per byte. Only one paired training run finished. A separate study of 4,184 generated replies found stable adherence to literal constraints alongside substantial variation in wording. Neither measure establishes that readers recognize the author.</p>

<figure class="fig wide tr-fig" id="tr-effects" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Paired validation results.</b> Open markers show the base model and filled markers the final checkpoint. Lower bits per byte (BPB) indicate better prediction. The overall estimate gives each task equal weight, then each source group equal weight within its task.</figcaption>
</figure>

## 1. Corpus and split design {#corpus}

The corpus contains 6,214 examples from one author. I converted outgoing messages, requests, blog material, essays and sent email into brief–answer pairs. For the private material, Terra derived notes from de-identified writing and helped grade the pairs. Using one model at both stages can preserve the same errors.

I linked examples that shared a source, conversation or related draft and assigned each connected group to one split. A single message group contributed **4,103 training examples**. The final partitions contained 591 training groups, 52 validation groups and 56 offline test groups. The 175 held-out examples stayed offline. I checked for duplicates during assembly and excluded these examples from fitting and scoring.

<figure class="fig wide tr-fig" id="tr-mix" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>How the unit of analysis changes the task mix.</b> Ribbon width encodes each task’s share within a column. Each ribbon links a task across three weighting schemes. The training and validation records are disjoint.</figcaption>
</figure>

**Prompt overlap.** Of 350 validation answers long enough to check, 75 shared a contiguous six-unit sequence with their own prompt and 15 shared one with a training field. No validation answer exactly equaled a training answer, though one occurred inside a longer training answer. This design measures reconstruction given clues to the wording.

## 2. Optimization and measurement {#optimization}

I ran supervised fine-tuning on Fireworks using [low-rank adaptation](https://arxiv.org/abs/2106.09685). Both models saw the same rows in the same shuffled order. The training loss averaged assistant positions within each example, including two additional template positions for GLM and four for Inkling. The evaluation below excludes template and stop tokens.

<div class="tr-protocol"><span>LoRA <b>rank 8 · α 32</b></span><span>Schedule <b>1 epoch · 709 updates</b></span><span>Batch <b>8 rows · last 4</b></span><span>Context <b>4,096 tokens</b></span><span>AdamW <b>β = (0.9, 0.95) · ε = 10⁻¹²</b></span><span>Learning rate <b>10⁻⁴ constant</b></span><span>Weight decay <b>0.01</b></span><span>Warmup / clipping <b>none</b></span></div>

For prompt $$x_i$$ and reference answer $$y_i$$ with $$B_i$$ UTF-8 bytes, I scored each original token given the correct preceding tokens. The byte denominator makes the units comparable. Each model still uses its [own canonical tokenization](https://aclanthology.org/2021.emnlp-main.161/).

<div class="math-display" data-tex="s_i(\theta) = -\frac{1}{B_i}\sum_{t=1}^{|y_i|} \log_2 p_\theta(y_{it}\mid x_i,y_{i,&lt;t})."></div>

<figure class="fig wide tr-fig" id="tr-training" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Training dynamics.</b> The upper trace averages the preceding 25 optimizer updates, including the current one. The lower trace connects actual evaluation points on the first 128 validation answers. Only updates 0, 36 and 709 coincide across models.</figcaption>
</figure>

By **update 36 of 709**, GLM had achieved 77.0% of its eventual BPB reduction on this subset and Inkling 78.8%. These 128 answers represent 18 source groups. The subset average weights each row equally, so its endpoint differs from the full result in Figure 1.

## 3. Paired inference and sensitivity {#inference}

I averaged answer BPB within groups, then groups within tasks, then the five tasks. Define the paired contrast as $$\Delta=S_{\mathrm{Inkling}}-S_{\mathrm{GLM}}$$. The initial gap of −0.0863 narrowed to −0.0234 after one epoch. GLM gained 0.4191 BPB against Inkling’s 0.3562. Inkling started far enough ahead to finish with the lower loss on all five tasks.

<figure class="fig wide tr-fig" id="tr-uncertainty" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Conditional uncertainty and sensitivity.</b> The histogram summarizes 10,000 paired group resamples. The shaded region spans the 2.5th to 97.5th percentiles. The comparison below changes how the validation set is weighted. Negative differences indicate lower Inkling loss in the base and final views. In the reduction view they indicate a larger improvement for GLM.</figcaption>
</figure>

I sampled source groups with replacement within each task and reused each draw across both models and phases. The 95% interval for the final contrast was **[−0.0298, −0.0174] BPB**. Omitting any one group gave estimates from −0.0250 to −0.0216. Neither analysis measures training-seed uncertainty.

Three emails contain only 182 answer bytes but receive one fifth of the primary weight. They contribute **47.4% of the gap**. Removing email and weighting the other four tasks equally leaves a gap of −0.0154 BPB.

**Replication boundary.** The protocol required three completed pairs and stable signs. Only shuffle 0 finished for both models. GLM shuffle 17 stopped at update 281. I ended a subsequent shuffle 42 run at update 27, before sampling. The model ordering remains provisional.

## 4. Stability of generated replies {#stability}

The generation study used intermediate checkpoints from Inkling shuffle 0 and GLM shuffle 17. Each received fictional briefs. The 4,184 returns comprise 4,114 structured replies and 70 open-ended responses. There were no base-model or final-checkpoint generations.

For 30 situations in English and Chinese, I crossed paragraph and bullet formats with four decoding policies. I retained the 209 of 240 first-draw conditions observed at all ten saves, matching the situation, format, policy and requested seed. These 2,090 replies are a subset of the recorded returns.

<figure class="fig wide tr-fig" id="tr-stability" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Three measures on the same requests.</b> The horizontal axis is optimizer update. The panels use different vertical ranges. Exact identity compares each answer to the first observed answer in that run. Close restatement is an exploratory measure of overlap with the notes.</figcaption>
</figure>

For **178 of 209 conditions**, every observed reply passed all four checks. The checks required one line, specified digits, an exact phrase and the absence of a forbidden word. A reply containing just the digits and phrase could pass. In neither run did any condition produce identical wording across all five saves.

After normalizing Unicode and case and masking the required digits and phrase, I divided longest common subsequence length by the longer sequence length. I used English word and number units and Chinese alphanumeric characters. The 90% threshold was chosen after inspecting early replies. Close restatements rose from 25 to 45 in Inkling and fell from 28 to 19 in GLM. Different shuffles, save times and sampling noise limit cross-model interpretation.

<details class="tr-inspect" data-no-zh><summary>Inspect 50 recorded replies from five open-ended tasks</summary><div id="tr-examples"></div></details>

## 5. Variation across repeated draws {#variation}

Would a second sample from the same checkpoint change just as much? For GLM I found 21 situations with complete coverage of both formats, three stochastic policies, three draws and five checkpoints. This yields 1,890 replies, overlapping the preceding analysis.

I requested three temperature and top-p pairs. Cool used (0.4, 0.95), Nucleus (0.8, 0.95) and Open (0.8, 1.0). The fourth policy in Figure 5 was greedy decoding. All 1,791 later structured draws came from GLM, so I could only estimate within-checkpoint variation for this model.

I compared sets of consecutive three-character strings using Jaccard distance, $$1-\lvert A\cap B\rvert/\lvert A\cup B\rvert$$. For each checkpoint pair I subtracted the mean within-checkpoint distance at its two endpoints from the distance between draws with matching requested seeds. I averaged formats and weighted the five genres equally within language.

<figure class="fig wide tr-fig" id="tr-variation" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Excess wording distance across checkpoints.</b> Each cell compares two GLM saves under one decoding policy and language. Positive values indicate more variation across saves than within them. The comparisons reuse replies and are statistically dependent.</figcaption>
</figure>

**58 of 60 contrasts were positive.** Cool sampling produced the largest mean excess, 0.055 in English and 0.071 in Chinese. Reusing a requested seed does not guarantee identical service randomness. The contrast describes observed drafts and cannot isolate a causal training effect.

## 6. Interpretation and reproducibility {#availability}

**A semantic check.** In one fictional task the writer spent 47 minutes building a spreadsheet to pick lunch. At update 183, GLM wrote “My spreadsheet needed 47 minutes to pick between two lunch places.” At update 224 the writer was building it again. Counting the digits would miss the change in who did what.

Both models improved on reference reconstruction after one epoch. The results leave open how much of that gain comes from learning the task, the subject matter or the author’s style. A stronger design would compare a second author’s matched training corpus and ask blinded readers to identify the writer on unseen topics.

The [aggregate measurements]({{ '/assets/data/teogpt/report.json' | relative_url }}), [anonymous condition records and selected fictional replies]({{ '/assets/js/teogpt-scenes.js' | relative_url }}) and [figure code](https://github.com/Sir-Teo/blogs/blob/main/assets/js/teogpt-report.js) accompany this report. They support figure-level checks. The writing archive, prompts derived from it and model weights are excluded.

<div class="tr-refs" markdown="1">
**Selected references**

1. King & Cook (2020). [Evaluating approaches to personalizing language models](https://aclanthology.org/2020.lrec-1.299/). LREC.
2. Cao & Rimell (2021). [You should evaluate your language model on marginal likelihood over tokenisations](https://aclanthology.org/2021.emnlp-main.161/). EMNLP.
3. Hu et al. (2022). [LoRA, low-rank adaptation of large language models](https://arxiv.org/abs/2106.09685). ICLR.
4. Liu, Diddee & Ippolito (2024). [Customizing large language model generation style using parameter-efficient finetuning](https://aclanthology.org/2024.inlg-main.34/). INLG.
</div>
## A. Training recipe and loss masking {#recipe}

**Inputs.** I rendered one system–user–assistant exchange per example using Fireworks Training Cookbook 2026.12.18.1 and SDK 1.2.49. Both native tokenizers accepted every row without packing or truncation. The longest training sequences were 630 tokens for GLM and 637 for Inkling. One GLM training answer lost a leading space during rendering and remained in the dataset. All 371 validation answers aligned exactly.

**Objective.** I shifted the labels one token left and masked the prompt. For each example, every supervised position received weight $$1/m_i$$, where $$m_i$$ counts the answer and the supervised framing tokens. For batch $$\mathcal B$$ and supervised positions $$M_i$$ the reported loss is

<div class="math-display" data-tex="\mathcal L_{\mathcal B}=-\frac{1}{|\mathcal B|}\sum_{i\in\mathcal B}\frac{1}{m_i}\sum_{t\in M_i}\ln p_\theta(z_{it}\mid z_{i,&lt;t})."></div>

<figure class="fig wide tr-fig" id="tr-mask" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Where the loss weight goes.</b> Each example has unit weight, so framing takes a larger share on shorter answers. The bars show how the objective weights positions. They do not measure the fraction of the realized loss attributable to each kind of token.</figcaption>
</figure>

GLM supervised the closing reasoning marker and the next user marker around the answer. Inkling supervised two opening and two closing markers. For BPB, I checked the shifted token IDs against the rendered sequence, extracted only the answer span and summed its log probabilities in double precision.

**Adapters.** I requested fresh rank-8 LoRA adapters with α = 32 on attention, feed-forward and output projections. The service did not report exact module assignments, initialization seed, dropout, arithmetic precision or GPU allocation. Tokenizer revisions were unpinned. The [training configuration]({{ '/assets/data/teogpt/training.json' | relative_url }}) includes both model and tokenizer names, template markers, client versions and evaluation results.

## B. Execution and checkpoint history {#history}

**Schedule.** PyTorch 2.16.0 shuffled rows without replacement using the shuffle seed plus the zero-based epoch. I disabled length grouping, kept the four-row final batch and used one rendering worker. Each batch triggered one forward/backward pass and one AdamW update. Up to four batches could be in flight. I used the free Fireworks serverless tier throughout.

<figure class="fig wide tr-fig" id="tr-history-plot" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Progress and completed saves.</b> Time starts with each recipe invocation and includes initial scoring, waiting, updates, evaluation and saving. Points mark completed saves. The clock stops at the last observed recipe event. These durations cannot establish relative GPU speed.</figcaption>
</figure>

**Checkpoint rule.** The timed interval was the larger of 30 minutes and one twentieth of projected training time. A full pass over validation preceded training and followed the last update. The recipe also scored the fixed 128-row subset before saving. Each save produced a training record and an inference record. A complete run used its last checkpoint regardless of validation results.

**Interruptions.** An earlier startup pilot and a failed allocation produced zero updates. GLM shuffle 17 lost contact 56 rows into the update-281 monitor and later expired. I stopped the separate shuffle 42 attempt before its first save. Neither matching Inkling run started. The 30-minute inactivity limit never fired during observed training.

The [update log]({{ '/assets/data/teogpt/updates.csv' | relative_url }}) contains all 1,726 reported steps, with batch sizes, elapsed seconds, learning rates, losses, gradient norms and save times. The [run record]({{ '/assets/data/teogpt/training.json' | relative_url }}) distinguishes full evaluations from subset checks.
<details class="tr-inspect tr-log" data-no-zh data-src="{{ '/assets/data/teogpt/updates.csv' | relative_url }}"><summary>Inspect all 1,726 updates by model, shuffle and step</summary><div class="tr-graphic"></div></details>

## C. Replication record {#record}

**Selection.** Of 7,196 private candidates, 6,549 received the highest grade. Privacy and format checks removed 165, filler and echo checks 527, exact duplicates 24, overlapping messages 281 and near duplicates 30. The remaining 5,522 examples joined 692 published examples. These filters favor cleaner text and can erase stylistic habits.

<div class="tr-record"><div class="tr-label">Model and renderer identifiers</div><table class="tr-tbl"><thead><tr><th scope="col">Setting</th><th scope="col">GLM 5.3 Flash</th><th scope="col">Inkling 2 Small</th></tr></thead><tbody><tr><th scope="row">Fireworks model</th><td>glm-5p3-flash</td><td>inkling-2-small</td></tr><tr><th scope="row">Tokenizer</th><td>zai-org/GLM-5.3-Flash</td><td>thinkingmachines/Inkling-2-Small</td></tr><tr><th scope="row">Renderer</th><td>glm53_flash</td><td>inkling2</td></tr><tr><th scope="row">Reasoning effort in context</th><td>Max</td><td>0.9</td></tr><tr><th scope="row">Input positions after shift</th><td>510,324</td><td>620,979</td></tr><tr><th scope="row">Native loss at step 0</th><td>2.36039</td><td>3.15374</td></tr><tr><th scope="row">Native loss at step 709</th><td>0.91919</td><td>0.67745</td></tr></tbody></table></div>

The two native losses average cross-entropy over the complete validation set with template markers. Differences in tokenization and supervision make them unsuitable for ranking models. The input counts cover one complete training epoch.

<div class="tr-record"><div class="tr-label">Checkpoint ledger · observed optimizer updates</div><table class="tr-tbl"><thead><tr><th scope="col">Model · shuffle</th><th scope="col">Saved at update</th><th scope="col">Final</th></tr></thead><tbody><tr><th scope="row">GLM · 0</th><td>36, 76, 120, 166, 212, 252, 304, 358, 410, 462, 516, 540, 580, 622, 662, 706, 709</td><td>Yes</td></tr><tr><th scope="row">Inkling · 0</th><td>36, 80, 140, 214, 275, 359, 460, 709</td><td>Yes</td></tr><tr><th scope="row">GLM · 17</th><td>36, 79, 130, 183, 224</td><td>No</td></tr><tr><th scope="row">GLM · 42</th><td>—</td><td>No</td></tr></tbody></table></div>

**Order check.** I replayed the CPU sampler from each shuffle seed, accounting for the loader’s initial random draw. Every logged batch matched the predicted size and aggregate sequence lengths. These checks cannot establish the order of individual items inside the server.

**Client environment.** The training.recipes.sft_loop recipe ran with CPython 3.12.11, PyTorch 2.16.0, Transformers 5.13.0, tokenizers 0.22.2 and NumPy 2.5.5. I required 709 updates, a final save, complete baseline and endpoint scores, and finite validation loss. The protocol was fixed locally after a pilot. Only the first pair satisfied these criteria.
