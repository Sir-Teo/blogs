---
layout: post
title: "Can TeoGPT finish my sentences?"
summary: "Guess the next letter of something I wrote, then see how two models trained on me did."
description: >-
  I trained two language models on 5,668 things I've written. They got about twice as good at predicting me.
  Play the same guessing game, then watch one joke change hands during training.
tags: [TeoGPT, fine-tuning, Fireworks, GLM, Inkling, personal data, LoRA, bits per byte, language models]
excerpt: >-
  Here are my notes and the start of a paragraph. What did I write next? I trained two language models to answer
  that. They got about twice as good at it, and I still can't tell you whether they sound like me.
date: 2026-12-28 21:50:00 -0500
series: exports
image: /assets/social/teogpt-and-the-missing-47-minutes.png
math: true
links:
  - title: Technical report (PDF)
    url: /blogs/assets/data/teogpt/teogpt-report.pdf
  - title: Data and checks
    url: /blogs/assets/data/teogpt/teogpt-checks.zip
styles:
  - /assets/css/quiet.css
  - /assets/css/teogpt-play.css
  - /assets/css/teogpt-report.css
  - /assets/css/teogpt-duel.css
scripts:
  - /assets/js/teogpt-scenes.js
  - /assets/js/teogpt-play.js
  - /assets/js/teogpt-report.js
  - /assets/js/teogpt-duel.js
---

Here are the notes for a paragraph on this blog, and the paragraph without its ending. What did I write next?

<figure class="fig wide quiet tp" id="tp-guess" data-no-zh data-src="{{ '/assets/data/teogpt/' | relative_url }}">
  <div class="tp-body"></div>
  <figcaption>Spaces and punctuation are free. Your score assumes you put 90% on every first guess. GLM, one of the two models, is scored on the whole paragraph and you on the ending, so call it a friendly match.</figcaption>
</figure>

That's the exam I gave **TeoGPT**, my name for two language models I trained on my own writing. A model gets the notes and every word so far, and puts a probability on what comes next. The less surprised it is by what I wrote, the better its score.

I count surprise in bits. One bit is the answer to one perfect yes-or-no question. Before training, GLM was 87 questions short of the first paragraph above. Afterwards it was 43.

Over the 371 answers I kept out of training, both models cut their surprise by about half. So they learned to predict me. Did they learn to sound like me? I thought those were the same question.

## Mostly, I text {#corpus}

I gathered 6,214 things I'd written: messages, requests to AI assistants, essays, emails and posts from this blog. An AI called Terra turned each one into short notes, so that every example says: given these notes, here's what I wrote. Training used 5,668 of them.

<figure class="fig wide quiet tp" id="tp-diet" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>The training examples, in columns from left to right. Dark blue is the one big group of messages and light blue the other messages. My private writing stays private, so the 24 you can read come from published posts.</figcaption>
</figure>

It turns out that I mostly text. Switch to <a class="act" href="#tp-diet" data-go='"bytes"'>Length</a> and the blog gets its share back.

## Half the surprise {#before-after}

Each dot below is something I've published: a paragraph, a caption, a button label, a translation. Under the grey line, training helped. Tap one to read it.

<figure class="fig wide quiet tp" id="tp-points" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>All 212 published answers that were kept out of training. Blue dots got easier to predict, orange ones harder. The other 159 answers are private, and only count in the averages.</figcaption>
</figure>

Both models improved on 209 of the 212. One that got away from GLM is <a class="act" href="#tp-points" data-go='{"model":"glm","worse":true}'>a caption about noise</a>, by a hair.

The notes do some of the work. In 75 of the 350 answers long enough to check, six words in a row were already in the prompt. Leaving those out hardly moves the gap between the two models, but it does mean the game is easier than guessing me cold. You may have noticed.

Most of the progress came almost at once. Drag the line to the point where you'd have stopped.

<figure class="fig wide quiet tp" id="tp-early" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>Measured on the first 128 of the 371 answers. Small dots are the measurements, with straight lines between them. Hours include waiting and scoring on a free shared service, so they don't say which model is faster.</figcaption>
</figure>

By update 36 of 709, GLM had made 77% of all the progress it would ever make. I then waited another <a class="act" href="#tp-early" data-go='{"at":36,"by":"hour"}'>33 hours</a> for the rest.

## Who spent the 47 minutes? {#drafts}

Predicting me is one thing. I also wanted to see what the models would write on their own. So I made up some stories and asked for a draft at five points during training.

In this one, I spend 47 minutes building a spreadsheet to choose between two lunch places. Both close at two. At 2:03 I have a winner. I'd forgotten a column for time.

Press **Next** and watch who does the work.

<figure class="fig wide quiet tp" id="tp-words" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>The same request at five points during training. Words that stay slide to their new place, new ones turn blue and dropped ones fade out in orange. These GLM drafts come from a second run, which stopped early. I didn't save drafts from the untrained or finished models.</figcaption>
</figure>

For one draft, I'd built a perfectly good spreadsheet and it was *the spreadsheet* that took forever. By update 224 I was building it again. I like the wrong version better. I wouldn't want the same edit in an email about a missed deadline.

Try the <a class="act" href="#tp-words" data-go='{"story":"flight","model":"inkling","at":4}'>paper airplane</a> too. I asked for a straight face and meant the tone. All ten drafts put the face in the story.

## My checks missed it {#stability}

I did have a test for the drafts. I made up 30 situations and asked for things a program can check: one line, a certain number, an exact phrase, and one word to avoid. I could follow 209 requests through all ten saves.

<figure class="fig wide quiet tp" id="tp-checks" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>Each little grid holds the same 209 requests in the same places. The number on top counts the colored dots. Inkling's drafts come from its finished run and GLM's from the one that stopped early.</figcaption>
</figure>

178 of them passed every single time. Now switch to <a class="act" href="#tp-checks" data-go='"same"'>Never changed</a>. The wording kept moving, and no request came back the same at all five saves of either model.

And my checks would have been useless at lunch. I could look for "47" all day without finding out who spent it.

## Try to make GLM win {#inference}

GLM improved more. Inkling started ahead and finished ahead, by a little. How much depends on what you count, so here are the weights.

<figure class="fig wide quiet tp" id="tp-weights" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>Each slider sets how much one kind of writing counts. On the right is the gap for that kind alone, in bits per byte. I used a fifth each.</figcaption>
</figure>

On the final score you can't do it. On progress, <a class="act" href="#tp-weights" data-go='"gain"'>GLM wins almost everywhere</a>.

Don't read much into the size of the gap. With a fifth each, nearly half of it comes from three emails, 182 bytes in all. I'd also planned three pairs of runs and finished one. Run it again and the order might flip.

## What I still don't know {#availability}

None of this says whether TeoGPT sounds like me. Another study shows how far apart the two can be. [Liu, Diddee and Ippolito](https://aclanthology.org/2024.inlg-main.34.pdf#page=4) trained models on ten authors with two amounts of text. Both predicted the authors about equally well. But a classifier that named the author of what they wrote was right 44% of the time for one and 88% for the other.

To find out here, I'd train on a second author too, and ask readers who don't know which is which. I haven't done that yet.

For now I have two models that are half as surprised by me as they used to be. Once in a while, one of them still surprises me.

<details class="methods tr-report" id="corpus-record" markdown="1">
<summary>How I built and split the examples</summary>

I paired short briefs with 6,214 examples of my writing, including outgoing messages, requests, essays, sent emails and published work. Blog tasks included translation, captions and interface labels. For private material, Terra derived notes from de-identified answers and helped grade the pairs. Errors in note generation could survive that review.

I kept each source, conversation and related set of drafts in a single split. One message group supplied **4,103 of 5,668 training examples**. The splits contained 591 training groups, 52 validation groups and 56 test groups. The 175 test examples were checked for duplicates offline and excluded from fitting and scoring.

<figure id="tr-mix" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>How the unit of analysis changes the task mix.</b> Ribbon width encodes each task’s share within a column. Each ribbon links a task across three weighting schemes. The training and validation records are disjoint.</figcaption>
</figure>

**How much wording did the notes supply?** I looked for runs of six units, counting English words and individual Han characters and skipping digits and punctuation. Of 350 eligible answers, 75 matched their own prompt and 15 matched a training field. Two matched both. Published paragraphs accounted for 73 of the 75 prompt matches. Excluding all 88 flagged answers moved the final gap from −0.0235 to −0.0246 BPB. This post hoc check leaves 262 answers in 44 groups and cannot rule out shorter clues.

<details class="tr-inspect tr-audit" data-no-zh data-check="overlap"><summary>Compare six definitions of text overlap</summary><div class="tr-graphic"></div></details>

</details>

<details class="methods tr-report" id="recipe" markdown="1">
<summary>Training recipe and how the score works</summary>

I used [low-rank adaptation](https://openreview.net/forum?id=nZeVKeeFYf9) on Fireworks. For shuffle seed 0, the client submitted the same examples in the same order. Training loss included the answer plus two template positions for GLM and four for Inkling. I excluded those markers from the comparison.

<div class="tr-protocol"><span>LoRA <b>rank 8 · α 32</b></span><span>Schedule <b>1 epoch · 709 updates</b></span><span>Batch <b>8 rows · last 4</b></span><span>Context <b>4,096 tokens</b></span><span>AdamW <b>β = (0.9, 0.95) · ε = 10⁻¹²</b></span><span>Learning rate <b>10⁻⁴ constant</b></span><span>Weight decay <b>0.01</b></span><span>Warmup / clipping <b>none</b></span></div>

For prompt $$x_i$$ and reference answer $$y_i$$ of $$B_i$$ UTF-8 bytes, I scored each token given the correct preceding tokens. Bytes provide a common unit. Each score follows [one tokenization of the answer](https://aclanthology.org/2021.emnlp-main.161/), so other token sequences that spell the same text receive no credit.

<div class="math-display" data-tex="s_i(\theta) = -\frac{1}{B_i}\sum_{t=1}^{|y_i|} \log_2 p_\theta(y_{it}\mid x_i,y_{i,&lt;t})."></div>

<figure id="tr-training" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Training dynamics.</b> Panel A shows the trailing 25-update mean on each model’s own token scale. Compare changes within each run. Panel B connects measurements on the first 128 validation answers. Both models were evaluated at updates 0, 36 and 709.</figcaption>
</figure>

By **update 36 of 709**, GLM had achieved 77.0% of its eventual BPB reduction on this subset and Inkling 78.8%. These 128 answers represent 18 source groups. The subset average weights each row equally, so its endpoint differs from the full validation result.

### Training recipe and loss masking

**Inputs.** I rendered one system–user–assistant exchange per example using Fireworks Training Cookbook 2026.12.18.1 and SDK 1.2.49. Both native tokenizers accepted every row without packing or truncation. The longest training sequences were 630 tokens for GLM and 637 for Inkling. One GLM training answer lost a leading space during rendering and remained in the dataset. All 371 validation answers aligned exactly.

**Objective.** I shifted the labels one token left and masked the prompt. For each example, every supervised position received weight $$1/m_i$$, where $$m_i$$ counts the answer and the supervised framing tokens. For batch $$\mathcal B$$ and supervised positions $$M_i$$ the reported loss is

<div class="math-display" data-tex="\mathcal L_{\mathcal B}=-\frac{1}{|\mathcal B|}\sum_{i\in\mathcal B}\frac{1}{m_i}\sum_{t\in M_i}\ln p_\theta(z_{it}\mid z_{i,&lt;t})."></div>

<figure id="tr-mask" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Where the loss weight goes.</b> Each example has unit weight, so framing takes a larger share on shorter answers. The bars show how the objective weights positions. They do not measure the fraction of the realized loss attributable to each kind of token.</figcaption>
</figure>

GLM supervised the closing reasoning marker and the next user marker around the answer. Inkling supervised two opening and two closing markers. For BPB, I checked the shifted token IDs against the rendered sequence, extracted only the answer span and summed its log probabilities in double precision.

**Adapters.** I requested fresh rank-8 LoRA adapters with α = 32 on attention, feed-forward and output projections. The service did not report exact module assignments, initialization seed, dropout, arithmetic precision or GPU allocation. Tokenizer revisions were unpinned. The [training configuration]({{ '/assets/data/teogpt/training.json' | relative_url }}) includes both model and tokenizer names, template markers, client versions and evaluation results.

</details>

<details class="methods tr-report" id="inference-record" markdown="1">
<summary>Full results and how far to trust them</summary>

<figure id="tr-effects" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Paired validation results.</b> Open markers show the base model and filled markers the final checkpoint. Lower bits per byte (BPB) indicate better prediction. The overall estimate gives each task equal weight, then each source group equal weight within its task.</figcaption>
</figure>

I averaged answer BPB within each source group, groups within each task, then the five task means. The paired gap $$\Delta=S_{\mathrm{Inkling}}-S_{\mathrm{GLM}}$$ narrowed from −0.0863 to −0.0234 BPB. GLM’s loss fell by 0.4191 BPB and Inkling’s by 0.3562. Inkling finished with lower loss on all five tasks.

<figure id="tr-uncertainty" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Sensitivity to the validation sample.</b> The shaded band spans the middle 95% of 10,000 paired bootstrap draws. Panel B holds the predictions fixed and changes the weighting rule. The red square marks the primary estimate.</figcaption>
</figure>

I resampled groups with replacement within tasks, reusing each draw across models and phases. The final gap’s 95% percentile interval was **[−0.0298, −0.0174] BPB**. Omitting any one group gave −0.0250 to −0.0216. Forty of 52 groups contain just one answer. Neither check captures variation across training runs.

Three emails account for 182 of 60,496 validation bytes. Giving email one fifth of the weight makes it responsible for **47.4% of the final gap**. Removing email and weighting the remaining tasks equally gives −0.0154 BPB. Weighting every byte equally gives −0.0182 BPB, with blog material contributing 92.9% of that gap.

<details class="tr-inspect tr-audit" data-no-zh data-check="weights"><summary>See which tasks account for the final gap</summary><div class="tr-graphic"></div></details>

**Replication boundary.** The protocol required three completed pairs and stable signs. Only shuffle 0 finished for both models. GLM shuffle 17 stopped at update 281. I ended a subsequent shuffle 42 run at update 27, before sampling. The model ordering remains provisional.

</details>

<details class="methods tr-report" id="stability-record" markdown="1">
<summary>How I tested the drafts</summary>

I sampled fictional tasks at five intermediate checkpoints per run, using Inkling shuffle 0 and GLM shuffle 17. The archive contains 4,184 returns. Of these, 4,114 were structured responses and 70 were open-ended, including one empty return. Neither base nor final checkpoints were sampled.

Thirty situations × two formats × four decoding policies gave 240 requests per checkpoint. I obtained 2,323 of 2,400 planned first draws. For 209 requests, the same situation, format, policy and requested seed appeared at all ten saves. The matched-draws figure uses those 2,090 replies. Coverage varied by policy because some requests ran first.

<figure id="tr-stability" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Matched first draws.</b> The vertical ranges differ. Panel B compares each reply with the first saved reply for that request after Unicode NFC normalization and trimming outer whitespace. Panel C measures overlap with the notes.</figcaption>
</figure>

**178 of 209 requests passed at all ten saves.** The checks required one line, specified digits, an exact phrase and no forbidden word. A reply containing only the digits and phrase could pass. Between the first and last saves, pass counts fell from 206 to 197 for Inkling and from 208 to 205 for GLM.

After normalizing case and removing the required digits and phrase, I divided the longest common subsequence length by the longer remaining sequence. I counted English words and number runs, or individual Chinese alphanumeric characters. At a post hoc 90% cutoff, first-to-last restatement counts went from 25 to 45 for Inkling and 28 to 19 for GLM. Both fluctuated in between. Different shuffles and save times limit comparisons.

<details class="tr-inspect tr-audit" data-no-zh data-check="thresholds"><summary>Test the 90% cutoff and missing first draws</summary><div class="tr-graphic"></div></details>

<details class="tr-inspect" id="examples" data-no-zh><summary>Read annotations for 50 replies to five open-ended prompts</summary><div id="tr-examples"></div></details>

### Variation across repeated draws {#variation}

How much would the wording change if I sampled the same checkpoint again? All 1,791 additional structured draws came from GLM. For 21 of 30 situations (10 English and 11 Chinese), I had both formats, three stochastic policies, three draws and five checkpoints. This gave 1,890 replies, of which 550 also appear in the matched-draws figure.

Each call requested one reply of up to 512 tokens. The temperature and top-p pairs were (0.4, 0.95) for Cool, (0.8, 0.95) for Nucleus and (0.8, 1.0) for Open. The matched-draws figure includes greedy decoding. I excluded it from the repeated-draw analysis.

I collapsed whitespace, kept punctuation and required phrases, and compared sets of three-character sequences using Jaccard distance $$1-\lvert A\cap B\rvert/\lvert A\cup B\rvert$$. For each pair of saves, I took the mean of three cross-save distances at matched requested seeds and subtracted the mean of six within-save distances. I averaged formats, then situations within each genre, then the five genres equally within language.

<figure id="tr-variation" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Excess wording distance across checkpoints.</b> Each cell compares two GLM saves under one decoding policy and language. In the excess view, positive values indicate more variation across saves than within them. The comparisons reuse replies and are statistically dependent.</figcaption>
</figure>

**58 of 60 contrasts were positive.** Cool had the largest mean excess in English (0.055) and Chinese (0.071). Within some genres a single situation carries the entire weight. Requested seeds cannot guarantee identical service randomness, so these contrasts cannot isolate an effect of training.

</details>

<details class="methods tr-report" id="history" markdown="1">
<summary>Run history, versions and references</summary>

**Schedule.** PyTorch 2.16.0 shuffled rows without replacement using the shuffle seed plus the zero-based epoch. I disabled length grouping, kept the four-row final batch and used one rendering worker. Each batch triggered one forward/backward pass and one AdamW update. Up to four batches could be in flight. I used the free Fireworks serverless tier throughout.

<figure id="tr-history-plot" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>Progress and completed saves.</b> Time starts with each recipe invocation and includes initial scoring, waiting, updates, evaluation and saving. Points mark completed saves. The clock stops at the last observed recipe event. These durations cannot establish relative GPU speed.</figcaption>
</figure>

**Checkpoint rule.** The timed interval was the larger of 30 minutes and one twentieth of projected training time. A full pass over validation preceded training and followed the last update. The recipe also scored the fixed 128-row subset before saving. Each save produced a training record and an inference record. A complete run used its last checkpoint regardless of validation results.

**Interruptions.** An earlier startup pilot and a failed allocation produced zero updates. The last GLM shuffle 17 event recorded 56 of 128 monitored answers at update 281. The run later expired. I stopped the separate shuffle 42 attempt before its first save. Neither matching Inkling run started. The 30-minute inactivity limit never fired during observed training.

The [update log]({{ '/assets/data/teogpt/updates.csv' | relative_url }}) contains all 1,726 reported steps, with batch sizes, elapsed seconds, learning rates, losses, gradient norms and save times. The [run record]({{ '/assets/data/teogpt/training.json' | relative_url }}) distinguishes full evaluations from subset checks.
<details class="tr-inspect tr-log" data-no-zh data-src="{{ '/assets/data/teogpt/updates.csv' | relative_url }}"><summary>Inspect all 1,726 updates by model, shuffle and step</summary><div class="tr-graphic"></div></details>

### Replication record {#record}

**Selection.** Of 7,196 private candidates, 6,549 received the highest grade. Privacy and format checks removed 165, filler and echo checks 527, exact duplicates 24, overlapping messages 281 and near duplicates 30. The remaining 5,522 examples joined 692 published examples. These filters favor cleaner text and can erase stylistic habits.

<div class="tr-record"><div class="tr-label">Model and renderer identifiers</div><table class="tr-tbl"><thead><tr><th scope="col">Setting</th><th scope="col">GLM 5.3 Flash</th><th scope="col">Inkling 2 Small</th></tr></thead><tbody><tr><th scope="row">Fireworks model</th><td>glm-5p3-flash</td><td>inkling-2-small</td></tr><tr><th scope="row">Tokenizer</th><td>zai-org/GLM-5.3-Flash</td><td>thinkingmachines/Inkling-2-Small</td></tr><tr><th scope="row">Renderer</th><td>glm53_flash</td><td>inkling2</td></tr><tr><th scope="row">Reasoning effort in context</th><td>Max</td><td>0.9</td></tr><tr><th scope="row">Input positions after shift</th><td>510,324</td><td>620,979</td></tr><tr><th scope="row">Native loss at step 0</th><td>2.36039</td><td>3.15374</td></tr><tr><th scope="row">Native loss at step 709</th><td>0.91919</td><td>0.67745</td></tr></tbody></table></div>

The two native losses average cross-entropy over the complete validation set with template markers. Differences in tokenization and supervision make them unsuitable for ranking models. The input counts cover one complete training epoch.

<div class="tr-record"><div class="tr-label">Checkpoint ledger · observed optimizer updates</div><table class="tr-tbl"><thead><tr><th scope="col">Model · shuffle</th><th scope="col">Saved at update</th><th scope="col">Final</th></tr></thead><tbody><tr><th scope="row">GLM · 0</th><td>36, 76, 120, 166, 212, 252, 304, 358, 410, 462, 516, 540, 580, 622, 662, 706, 709</td><td>Yes</td></tr><tr><th scope="row">Inkling · 0</th><td>36, 80, 140, 214, 275, 359, 460, 709</td><td>Yes</td></tr><tr><th scope="row">GLM · 17</th><td>36, 79, 130, 183, 224</td><td>No</td></tr><tr><th scope="row">GLM · 42</th><td>—</td><td>No</td></tr></tbody></table></div>

**Order check.** I replayed the CPU sampler from each shuffle seed, accounting for the loader’s initial random draw. Every logged batch matched the predicted size and aggregate sequence lengths. These checks cannot establish the order of individual items inside the server.

**Client environment.** The <span class="tr-code">training.recipes.sft_loop</span> recipe ran with CPython 3.12.11, PyTorch 2.16.0, Transformers 5.13.0, tokenizers 0.22.2 and NumPy 2.5.5. I required 709 updates, a final save, complete baseline and endpoint scores, and finite validation loss. The protocol was fixed locally after a pilot. Only the first pair satisfied these criteria.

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

</details>
