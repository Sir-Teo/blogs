---
layout: post
title: "TeoGPT and the missing 47 minutes"
summary: "I fine-tuned two models on my writing. One blamed the spreadsheet for missing lunch."
description: >-
  I fine-tuned two models on 5,668 examples of my writing. Scrub through a joke,
  track 209 requests across ten checkpoints and pick your favorite drafts.
tags: [TeoGPT, fine-tuning, Fireworks, language models, GLM, Inkling, personal data, LoRA]
excerpt: >-
  I spent 47 minutes building a spreadsheet to choose lunch. At one point
  in training, TeoGPT decided the spreadsheet had spent those minutes thinking.
date: 2026-12-28 21:50:00 -0500
series: exports
image: /assets/social/teogpt-and-the-missing-47-minutes.png
styles:
  - /assets/css/quiet.css
  - /assets/css/teogpt.css
  - /assets/css/teogpt-duel.css
scripts:
  - /assets/js/teogpt-scenes.js
  - /assets/js/teogpt.js
  - /assets/js/teogpt-duel.js
---

I made up a story for a language model. I spent 47 minutes building a spreadsheet to pick between two lunch spots. Both closed at two. At 2:03 I had a winner.

I’d forgotten a column for time.

I was trying to teach two models to write like me. I called the experiment **TeoGPT**. Of the 4,184 replies I got back, this is the one I keep coming back to. Move GLM from update **130** to **183**. Who took 47 minutes?

<figure class="fig wide quiet tg" id="tg-lunch" data-no-zh>
  <div class="tg-mount"></div>
  <figcaption>One fictional brief, five saves during training for each model. The numbers count training updates. Switch to Inkling and try to make the minutes change hands.</figcaption>
</figure>

By 224 I was building the spreadsheet again. For one draft, though, I’d built a perfectly good spreadsheet and it was *the spreadsheet* that took forever. I like that joke better. I wouldn’t want the same edit in an email about a missed deadline.

## A test I could score {#a-test}

I’d already [read through my OpenAI export]({{ site.baseurl }}{% post_url 2026-11-15-reading-my-own-openai-export %}). This time I turned my messages, essays and other writing into 5,668 training examples. Given notes, could a model predict the words I’d actually used?

Both got better at that. I still wanted to see what they’d write given a choice. So I made up 30 situations and asked for things I could check, like keeping a number and avoiding a word.

Switch from **Passed all four** to **Same wording**. Each dot stays put so you can follow one request through training.

<figure class="fig wide quiet tg" id="tg-grid" data-no-zh>
  <div class="tg-mount"></div>
  <figcaption>Each little grid holds the same 209 requests. A colored dot meets the selected condition. The two runs saved at different times. Pick a dot to inspect its history.</figcaption>
</figure>

On **178 of the 209 requests**, every single reply passed all four checks. In neither run did a single request get the same wording at all five saves.

And my four checks would have been useless at lunch. I could check for “47” all day without finding out who spent it.

## Two ways to keep a straight face {#a-straight-face}

I asked for the opening of an essay on ambition. My paper airplane flew 11 centimeters. I dropped the tape measure and it went farther. I asked the writer to keep a straight face.

Pick a draft to reveal where it came from. Try the apology cake next.

<figure class="fig wide quiet tg" id="tg-duel" data-no-zh>
  <div class="tg-mount"></div>
  <figcaption>Twenty pairs from four fictional writing tasks. I paired the first save with the first, the second with the second, and so on. Your choices stay in this tab.</figcaption>
</figure>

I meant “keep a straight face” as a direction. All ten airplane drafts worked “straight face” into the essay. One gave those two words a sentence of their own.

I’d keep that one.

<details class="methods" markdown="1">
<summary>What I trained and what the dots measure</summary>

I used [Fireworks](https://docs.fireworks.ai/fine-tuning/training-api/free-training) to fine-tune GLM 5.3 Flash and Inkling 2 Small for one pass with rank-8 LoRA, a small set of adjustable weights. I kept 371 examples for validation and another 175 offline. In the completed pair with shuffle seed 0, the average bits needed to predict a byte of my answers fell from 0.823 to 0.404 for GLM and from 0.737 to 0.381 for Inkling. I weighted the five tasks equally and gave each source group equal weight within its task. One completed pair is too little to call a winner.

The replies come from intermediate saves of Inkling with shuffle 0 and GLM with shuffle 17. The GLM run stopped early. A later shuffle 42 run ended before sampling. The examples show what came back on those draws. Training, the order of examples and random sampling can all affect the wording.

The grid uses the first draw for every combination of situation, format, sampling method and requested seed available at all ten saves. Several requests share one situation. I checked for one nonempty line, the required digits, an exact phrase and the absence of a forbidden word. I compared wording after trimming the ends and normalizing Unicode. “Close to notes” requires at least 90% of both sequences to match in order after removing the required phrase and number. I counted words and numbers in English and individual letters, digits and Han characters in Chinese.

The lunch story and the four briefs in the blind comparison were separate open-ended exercises. This page contains 50 replies to fictional prompts and the [anonymous results behind the dots]({{ '/assets/js/teogpt-scenes.js' | relative_url }}). My original writing stays out of the post.
</details>
