---
layout: post
title: "Single-author fine‑tuning with TeoGPT"
kicker: "Technical report   /   NLP"
deck: "Predicting one author’s words and tracing how generated replies change during training"
summary: "Two LoRA runs reduced prediction loss by about half. What changed in the writing?"
description: >-
  GLM and Inkling reduced validation loss by 50.9% and 48.3% on one author's writing.
  Eight figures examine task weighting, generation stability and the training recipe.
tags: [TeoGPT, fine-tuning, Fireworks, GLM, Inkling, personal data, LoRA, bits per byte]
excerpt: >-
  A single-author study of 5,668 training examples, 371 validation answers and
  4,184 generation records. The model with the larger improvement still had higher final loss.
date: 2026-12-28 21:50:00 -0500
series: exports
image: /assets/social/teogpt-and-the-missing-47-minutes.png
article_class: tr-report
math: true
styles:
  - /assets/css/teogpt-report.css
  - /assets/css/teogpt-duel.css
  - /assets/css/teogpt-samples.css
scripts:
  - /assets/js/teogpt-scenes.js
  - /assets/js/teogpt-report.js
  - /assets/js/teogpt-duel.js
  - /assets/js/teogpt-samples.js
---

<div class="tr-resources"><a href="#drafts">Model replies</a><a href="#before-after">Before &amp; after</a><a href="#training-examples">Training pairs</a><a href="#recipe">Training details</a><a href="{{ '/assets/data/teogpt/teogpt-report.pdf' | relative_url }}">Download PDF</a></div>

<section id="drafts" class="ts-samples" data-no-zh data-source="{{ '/assets/data/teogpt/examples.json' | relative_url }}" aria-labelledby="drafts-title">
  <div class="ts-heading" role="heading" aria-level="2" id="drafts-title">One prompt, two drafts</div>
  <div class="ts-intro">I saved replies at five points during training. For the base and final models I saved <a href="#before-after">scores on my writing</a> only.</div>
  <div class="ts-panel"><div class="ts-brief"><div class="ts-half"><div class="ts-label">Prompt</div><div class="ts-text">Write a reflective essay passage in English.<br><br>Open a short personal essay on ambition. My paper airplane flew 11 cm. I dropped the tape measure and it went farther. Keep a straight face.</div></div></div><div class="ts-pair"><div class="ts-half"><div class="ts-label">Inkling 2 Small · Update 36</div><div class="ts-text">On Ambition<br><br>This is a short piece on ambition. My paper plane flies 11 cm. I dropped the tape measure and it flew farther. I had a straight face.</div></div><div class="ts-half"><div class="ts-label">Inkling 2 Small · Update 275</div><div class="ts-text">As a self-proclaimed master of paper airplanes, I folded mine with great ambition. I launched it and yelled, &quot;11 centimeters!&quot; A couple of seconds later, I dropped the tape measure. &quot;And it went further!&quot; I shouted, keeping a straight face.</div></div></div></div>
</section>

<p class="tr-abstract"><strong>Abstract</strong> Can a model learn to predict my writing without learning to sound like me? I fine-tuned two language models on 5,668 English and Chinese examples and measured how well each predicted the same 371 reference answers from notes. GLM 5.3 Flash improved more, reducing task-balanced loss by 50.9% versus 48.3% for Inkling 2 Small. Inkling started ahead and finished 0.0234 bits per byte ahead. Only one training pair finished. In a separate study, 2,051 of 2,090 matched replies met four literal constraints, yet no request produced identical wording at all five checkpoints of either model. Whether readers could recognize my writing remains an open question.</p>

<figure class="fig wide tr-fig" id="tr-effects" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Paired validation results.</b> Open markers show the base model and filled markers the final checkpoint. Lower bits per byte (BPB) indicate better prediction. The overall estimate gives each task equal weight, then each source group equal weight within its task.</figcaption>
</figure>

<section id="before-after" class="ts-samples" data-no-zh data-source="{{ '/assets/data/teogpt/examples.json' | relative_url }}" aria-labelledby="before-after-title">
  <div class="ts-heading" role="heading" aria-level="2" id="before-after-title">Before and after fine-tuning</div>
  <div class="ts-intro">Both models improved on the same 209 of 212 public answers, including all 96 blog paragraphs. I scored each answer one token at a time, giving the model the prompt and the correct text so far. Terra made the writing prompts from the published paragraphs.</div>
  <div class="ts-panel"><div class="ts-pair"><div class="ts-half"><div class="ts-label">Prompt</div><div class="ts-text">Write in English for a curious reader. Turn these notes into a blog paragraph.<br><br>Two clients mine the same stone; both requests initially appear valid, but only one can remove the existing block.</div></div><div class="ts-half"><div class="ts-label">My reference answer</div><div class="ts-text">Now both clients start mining the same stone. Each request is plausible when it starts. Only one can remove the block that is actually there.</div></div></div><div class="ts-intro">Updates 0 → 709, lower is better. GLM 0.753 → 0.408 BPB · Inkling 0.705 → 0.470 BPB</div><div class="ts-intro">On the Chinese version of this paragraph, GLM 0.516 → 0.251 BPB · Inkling 0.491 → 0.247 BPB</div></div>
</section>

## 1. Corpus and split design {#corpus}

I paired short briefs with 6,214 examples of my writing, including outgoing messages, requests, essays, sent emails and published work. Blog tasks included translation, captions and interface labels. For private material, Terra derived notes from de-identified answers and helped grade the pairs. Errors in note generation could survive that review.

<section id="training-examples" class="ts-samples" data-no-zh data-source="{{ '/assets/data/teogpt/examples.json' | relative_url }}" aria-labelledby="training-examples-title">
  <div class="ts-heading" role="heading" aria-level="2" id="training-examples-title">What the models trained on</div>
  <div class="ts-intro">Here are 24 training pairs from six public articles. Terra worked backward from my published paragraphs to make the notes. The target is my text with formatting removed.</div>
  <div class="ts-panel"><div class="ts-pair"><div class="ts-half"><div class="ts-label">Training prompt</div><div class="ts-text">Write in English for a curious reader. Turn these notes into a blog paragraph.<br><br>First-person release priorities: collection, exports and history first; detection after the comparison behind a warning can be reproduced. An analyst receives a useful initial product, and the speaker gains a way to debug it.</div></div><div class="ts-half"><div class="ts-label">My training target</div><div class="ts-text">I’d ship collection, exports and history first. Detection comes once I can reproduce the comparison behind a warning. That gives an analyst a useful first product—and gives me a way to debug it.</div></div></div></div>
</section>

I kept each source, conversation and related set of drafts in a single split. One message group supplied **4,103 of 5,668 training examples**. The splits contained 591 training groups, 52 validation groups and 56 test groups. The 175 test examples were checked for duplicates offline and excluded from fitting and scoring.

<figure class="fig wide tr-fig" id="tr-mix" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>How the unit of analysis changes the task mix.</b> Ribbon width encodes each task’s share within a column. Each ribbon links a task across three weighting schemes. The training and validation records are disjoint.</figcaption>
</figure>

**How much wording did the notes supply?** I looked for runs of six units, counting English words and individual Han characters and skipping digits and punctuation. Of 350 eligible answers, 75 matched their own prompt and 15 matched a training field. Two matched both. Published paragraphs accounted for 73 of the 75 prompt matches. Excluding all 88 flagged answers moved the final gap from −0.0235 to −0.0246 BPB. This post hoc check leaves 262 answers in 44 groups and cannot rule out shorter clues.

<details class="tr-inspect tr-audit" data-no-zh data-check="overlap"><summary>Compare six definitions of text overlap</summary><div class="tr-graphic"></div></details>

## 2. Optimization and measurement {#optimization}

I used [low-rank adaptation](https://openreview.net/forum?id=nZeVKeeFYf9) on Fireworks. For shuffle seed 0, the client submitted the same examples in the same order. Training loss included the answer plus two template positions for GLM and four for Inkling. I excluded those markers from the comparison.

<div class="tr-protocol"><span>LoRA <b>rank 8 · α 32</b></span><span>Schedule <b>1 epoch · 709 updates</b></span><span>Batch <b>8 rows · last 4</b></span><span>Context <b>4,096 tokens</b></span><span>AdamW <b>β = (0.9, 0.95) · ε = 10⁻¹²</b></span><span>Learning rate <b>10⁻⁴ constant</b></span><span>Weight decay <b>0.01</b></span><span>Warmup / clipping <b>none</b></span></div>

For prompt $$x_i$$ and reference answer $$y_i$$ of $$B_i$$ UTF-8 bytes, I scored each token given the correct preceding tokens. Bytes provide a common unit. Each score follows [one tokenization of the answer](https://aclanthology.org/2021.emnlp-main.161/), so other token sequences that spell the same text receive no credit.

<div class="math-display" data-tex="s_i(\theta) = -\frac{1}{B_i}\sum_{t=1}^{|y_i|} \log_2 p_\theta(y_{it}\mid x_i,y_{i,&lt;t})."></div>

<figure class="fig wide tr-fig" id="tr-training" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Training dynamics.</b> Panel A shows the trailing 25-update mean on each model’s own token scale. Compare changes within each run. Panel B connects measurements on the first 128 validation answers. Both models were evaluated at updates 0, 36 and 709.</figcaption>
</figure>

By **update 36 of 709**, GLM had achieved 77.0% of its eventual BPB reduction on this subset and Inkling 78.8%. These 128 answers represent 18 source groups. The subset average weights each row equally, so its endpoint differs from the full result in Figure 1.

## 3. Paired inference and sensitivity {#inference}

I averaged answer BPB within each source group, groups within each task, then the five task means. The paired gap $$\Delta=S_{\mathrm{Inkling}}-S_{\mathrm{GLM}}$$ narrowed from −0.0863 to −0.0234 BPB. GLM’s loss fell by 0.4191 BPB and Inkling’s by 0.3562. Inkling finished with lower loss on all five tasks.

<figure class="fig wide tr-fig" id="tr-uncertainty" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Sensitivity to the validation sample.</b> The shaded band spans the middle 95% of 10,000 paired bootstrap draws. Panel B holds the predictions fixed and changes the weighting rule. The red square marks the primary estimate.</figcaption>
</figure>

I resampled groups with replacement within tasks, reusing each draw across models and phases. The final gap’s 95% percentile interval was **[−0.0298, −0.0174] BPB**. Omitting any one group gave −0.0250 to −0.0216. Forty of 52 groups contain just one answer. Neither check captures variation across training runs.

Three emails account for 182 of 60,496 validation bytes. Giving email one fifth of the weight makes it responsible for **47.4% of the final gap**. Removing email and weighting the remaining tasks equally gives −0.0154 BPB. Weighting every byte equally gives −0.0182 BPB, with blog material contributing 92.9% of that gap.

<details class="tr-inspect tr-audit" data-no-zh data-check="weights"><summary>See which tasks account for the final gap</summary><div class="tr-graphic"></div></details>

**Replication boundary.** The protocol required three completed pairs and stable signs. Only shuffle 0 finished for both models. GLM shuffle 17 stopped at update 281. I ended a subsequent shuffle 42 run at update 27, before sampling. The model ordering remains provisional.

## 4. Stability of generated replies {#stability}

I sampled fictional tasks at five intermediate checkpoints per run, using Inkling shuffle 0 and GLM shuffle 17. The archive contains 4,184 returns. Of these, 4,114 were structured responses and 70 were open-ended, including one empty return. Neither base nor final checkpoints were sampled.

Thirty situations × two formats × four decoding policies gave 240 requests per checkpoint. I obtained 2,323 of 2,400 planned first draws. For 209 requests, the same situation, format, policy and requested seed appeared at all ten saves. Figure 5 uses those 2,090 replies. Coverage varied by policy because some requests ran first.

<figure class="fig wide tr-fig" id="tr-stability" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Matched first draws.</b> The vertical ranges differ. Panel B compares each reply with the first saved reply for that request after Unicode NFC normalization and trimming outer whitespace. Panel C measures overlap with the notes.</figcaption>
</figure>

**178 of 209 requests passed at all ten saves.** The checks required one line, specified digits, an exact phrase and no forbidden word. A reply containing only the digits and phrase could pass. Between the first and last saves, pass counts fell from 206 to 197 for Inkling and from 208 to 205 for GLM.

After normalizing case and removing the required digits and phrase, I divided the longest common subsequence length by the longer remaining sequence. I counted English words and number runs, or individual Chinese alphanumeric characters. At a post hoc 90% cutoff, first-to-last restatement counts went from 25 to 45 for Inkling and 28 to 19 for GLM. Both fluctuated in between. Different shuffles and save times limit comparisons.

<details class="tr-inspect tr-audit" data-no-zh data-check="thresholds"><summary>Test the 90% cutoff and missing first draws</summary><div class="tr-graphic"></div></details>

<details class="tr-inspect" id="examples" data-no-zh><summary>Read annotations for 50 replies to five open-ended prompts</summary><div id="tr-examples"></div></details>

## 5. Variation across repeated draws {#variation}

How much would the wording change if I sampled the same checkpoint again? All 1,791 additional structured draws came from GLM. For 21 of 30 situations (10 English and 11 Chinese), I had both formats, three stochastic policies, three draws and five checkpoints. This gave 1,890 replies, of which 550 also appear in Figure 5.

Each call requested one reply of up to 512 tokens. The temperature and top-p pairs were (0.4, 0.95) for Cool, (0.8, 0.95) for Nucleus and (0.8, 1.0) for Open. Figure 5 includes greedy decoding. I excluded it from the repeated-draw analysis.

I collapsed whitespace, kept punctuation and required phrases, and compared sets of three-character sequences using Jaccard distance $$1-\lvert A\cap B\rvert/\lvert A\cup B\rvert$$. For each pair of saves, I took the mean of three cross-save distances at matched requested seeds and subtracted the mean of six within-save distances. I averaged formats, then situations within each genre, then the five genres equally within language.

<figure class="fig wide tr-fig" id="tr-variation" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Excess wording distance across checkpoints.</b> Each cell compares two GLM saves under one decoding policy and language. In the excess view, positive values indicate more variation across saves than within them. The comparisons reuse replies and are statistically dependent.</figcaption>
</figure>

**58 of 60 contrasts were positive.** Cool had the largest mean excess in English (0.055) and Chinese (0.071). Within some genres a single situation carries the entire weight. Requested seeds cannot guarantee identical service randomness, so these contrasts cannot isolate an effect of training.

## 6. Interpretation and reproducibility {#availability}

**What a count misses.** In a separate open-ended task, I asked GLM to describe spending 47 minutes building a spreadsheet to choose lunch. At update 183 it wrote, “My spreadsheet needed 47 minutes to pick between two lunch places.” By update 224, the writer was building it again. The number survived while the meaning changed.

The evidence supports better prediction given notes and a correct prefix. In [Liu et al.’s ten-author study](https://aclanthology.org/2024.inlg-main.34.pdf#page=4), two training sizes gave similar validation perplexity (12.68 and 12.72), yet an authorship classifier scored 44% and 88% on generated text. To test voice here, I would add a [matched second-author control](https://aclanthology.org/2020.lrec-1.299/) and ask blinded readers to identify the author on unseen topics.

The [data and verification script]({{ '/assets/data/teogpt/teogpt-checks.zip' | relative_url }}), [aggregate results]({{ '/assets/data/teogpt/report.json' | relative_url }}) and [figure code](https://github.com/Sir-Teo/blogs/blob/main/assets/js/teogpt-report.js) support figure checks. Rerunning the bootstrap or scoring would require unpublished records. The [example data]({{ '/assets/data/teogpt/examples.json' | relative_url }}) include public writing and replies to fictional prompts. Private texts, private prompts and model weights are excluded.

<div class="tr-refs" markdown="1">
**Selected references**

1. King & Cook (2020). [Evaluating approaches to personalizing language models](https://aclanthology.org/2020.lrec-1.299/). LREC.
2. Cao & Rimell (2021). [You should evaluate your language model on marginal likelihood over tokenisations](https://aclanthology.org/2021.emnlp-main.161/). EMNLP.
3. Hu et al. (2022). [LoRA: Low-Rank Adaptation of Large Language Models](https://openreview.net/forum?id=nZeVKeeFYf9). ICLR.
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

**Interruptions.** An earlier startup pilot and a failed allocation produced zero updates. The last GLM shuffle 17 event recorded 56 of 128 monitored answers at update 281. The run later expired. I stopped the separate shuffle 42 attempt before its first save. Neither matching Inkling run started. The 30-minute inactivity limit never fired during observed training.

The [update log]({{ '/assets/data/teogpt/updates.csv' | relative_url }}) contains all 1,726 reported steps, with batch sizes, elapsed seconds, learning rates, losses, gradient norms and save times. The [run record]({{ '/assets/data/teogpt/training.json' | relative_url }}) distinguishes full evaluations from subset checks.
<details class="tr-inspect tr-log" data-no-zh data-src="{{ '/assets/data/teogpt/updates.csv' | relative_url }}"><summary>Inspect all 1,726 updates by model, shuffle and step</summary><div class="tr-graphic"></div></details>

## C. Replication record {#record}

**Selection.** Of 7,196 private candidates, 6,549 received the highest grade. Privacy and format checks removed 165, filler and echo checks 527, exact duplicates 24, overlapping messages 281 and near duplicates 30. The remaining 5,522 examples joined 692 published examples. These filters favor cleaner text and can erase stylistic habits.

<div class="tr-record"><div class="tr-label">Model and renderer identifiers</div><table class="tr-tbl"><thead><tr><th scope="col">Setting</th><th scope="col">GLM 5.3 Flash</th><th scope="col">Inkling 2 Small</th></tr></thead><tbody><tr><th scope="row">Fireworks model</th><td>glm-5p3-flash</td><td>inkling-2-small</td></tr><tr><th scope="row">Tokenizer</th><td>zai-org/GLM-5.3-Flash</td><td>thinkingmachines/Inkling-2-Small</td></tr><tr><th scope="row">Renderer</th><td>glm53_flash</td><td>inkling2</td></tr><tr><th scope="row">Reasoning effort in context</th><td>Max</td><td>0.9</td></tr><tr><th scope="row">Input positions after shift</th><td>510,324</td><td>620,979</td></tr><tr><th scope="row">Native loss at step 0</th><td>2.36039</td><td>3.15374</td></tr><tr><th scope="row">Native loss at step 709</th><td>0.91919</td><td>0.67745</td></tr></tbody></table></div>

The two native losses average cross-entropy over the complete validation set with template markers. Differences in tokenization and supervision make them unsuitable for ranking models. The input counts cover one complete training epoch.

<div class="tr-record"><div class="tr-label">Checkpoint ledger · observed optimizer updates</div><table class="tr-tbl"><thead><tr><th scope="col">Model · shuffle</th><th scope="col">Saved at update</th><th scope="col">Final</th></tr></thead><tbody><tr><th scope="row">GLM · 0</th><td>36, 76, 120, 166, 212, 252, 304, 358, 410, 462, 516, 540, 580, 622, 662, 706, 709</td><td>Yes</td></tr><tr><th scope="row">Inkling · 0</th><td>36, 80, 140, 214, 275, 359, 460, 709</td><td>Yes</td></tr><tr><th scope="row">GLM · 17</th><td>36, 79, 130, 183, 224</td><td>No</td></tr><tr><th scope="row">GLM · 42</th><td>—</td><td>No</td></tr></tbody></table></div>

**Order check.** I replayed the CPU sampler from each shuffle seed, accounting for the loader’s initial random draw. Every logged batch matched the predicted size and aggregate sequence lengths. These checks cannot establish the order of individual items inside the server.

**Client environment.** The <span class="tr-code">training.recipes.sft_loop</span> recipe ran with CPython 3.12.11, PyTorch 2.16.0, Transformers 5.13.0, tokenizers 0.22.2 and NumPy 2.5.5. I required 709 updates, a final save, complete baseline and endpoint scores, and finite validation loss. The protocol was fixed locally after a pilot. Only the first pair satisfied these criteria.
