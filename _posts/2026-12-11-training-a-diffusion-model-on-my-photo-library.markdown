---
layout: post
title: "What my camera roll taught a diffusion model"
summary: "I gave two models the same words and the same starting noise. Only one had seen my photos."
series: exports
tags: [apple-photos, diffusion-models, lora, machine-learning, personal-data]
date: 2026-12-11 08:10:42 -0500
description: "Inside a 256-pixel photo generator, from 25,002 Apple Photos previews and 125,010 training steps to a controlled study of prompts and seeds."
excerpt: "I captioned every still in my Apple Photos library, trained a rank-32 adapter for Ming-Image on one Colab L4 at a time, and followed the same noise through the base and personalized models."
deck: "25,002 photographs, 79.4 million trainable weights, and one square of noise."
image: /assets/social/training-a-diffusion-model-on-my-photo-library.png
styles:
  - /assets/css/quiet.css
  - /assets/css/photo-lora.css
scripts:
  - /assets/js/photo-lora-core.js
  - /assets/js/photo-lora.js
---

I gave two models the same words and the same starting noise. Only one of them had seen my photos. Can you tell which?

<figure class="fig wide quiet plp" id="pl-pair" data-src="{{ '/assets/data/photo-lora' | relative_url }}" style="--reserve: 480px">
<div class="plp-body"></div>
<figcaption>Both pictures in a pair follow the same prompt and start from the same noise, seed 20261209. One model is Ming as it was published. The other is Ming after five passes over my photo library.</figcaption>
</figure>

The first prompt I tried after training was a wet city street. One seed gave me a convincing strip of sunlit pavement. Another gave me <a class="act" href="#pl-hero" data-do="hero-floating">a building whose windows seemed to float</a> in front of the facade. Both came from the same model, the one trained on my photos. I wanted to know how much of that difference came from the words, how much came from the starting noise, and what my photographs had actually changed.

<figure class="fig wide pl" id="pl-hero" data-photo-lora="{{ '/assets/data/photo-lora' | relative_url }}" style="--reserve: 420px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/first-sixteen.webp' | relative_url }}" alt="Four rows of generated samples. Columns show wet streets, mountain lakes, dogs by windows, and bowls of noodles." width="1024" height="1024" style="max-width:min(100%,640px)"></div>
<figcaption>The first 16 outputs, in generation order across each row. Read down a column to keep the prompt fixed. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a frame to see it larger: <a class="act" href="#pl-hero" data-do="hero-floating">the floating windows (#01)</a>, <a class="act" href="#pl-hero" data-do="hero-dog">the third dog disappearing into window light (#11)</a>, and <a class="act" href="#pl-hero" data-do="hero-noodles">the third bowl that looks more like a plated entrée (#12)</a>. These are all the outputs from that run.</figcaption>
</figure>

In my [earlier Apple Photos essay]({{ site.baseurl }}{% post_url 2026-12-01-reading-my-own-apple-photos-library %}), I turned each photograph into a list of numbers so I could find pictures that looked alike. This time I wanted to go the other way. Could a few words and some random noise give me a *new* photograph that looked at home in my camera roll?

I started with a model that could already make images from text. I paired each of my 25,002 photos with a caption describing what was in the frame. The adapter is the part I trained, a pair of small matrices for each of 238 projections in the model. I ran five passes over the library on one NVIDIA L4 at a time. The fifth ended at 8:10 a.m. Eastern on December 11. The pictures come first below, and then [how I trained it](#the-library-that-actually-reached-the-gpu).

## The prompt and seed experiment

I made the four columns above to check that the generator worked. I couldn’t tell whether changing the subject or changing the seed mattered more. I used successive seeds across each row, so a street and a dog always started with different noise. For the larger experiment I crossed **64 subjects × four camera instructions × eight shared seeds**. That gives 256 distinct prompts and 2,048 outputs. A seed here identifies the initial 16-channel field of Gaussian noise. Across subjects, seed 20261209 always starts with the same field.

<figure class="fig wide pl" id="pl-wall" style="--reserve: 440px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/all-samples.webp' | relative_url }}" loading="lazy" alt="The entire experiment on one sheet, with one vertical band per subject family." width="1536" height="768"></div>
<figcaption>All 2,048 pictures, in eight bands of related subjects. Move down a band to change the subject or the camera instruction, and across it to change the seed. Show one <a class="act" href="#pl-wall" data-do="wall-seed-10">shared seed</a>, the <a class="act" href="#pl-wall" data-do="wall-misses">280 that a second model, CLIP, took for another subject</a>, or the <a class="act" href="#pl-wall" data-do="wall-library">ones closest to my library</a>, or <span class="only-hover">click</span><span class="only-touch">tap</span> any tile to open it below.</figcaption>
</figure>

<figure class="fig wide pl" id="pl-gallery" style="--reserve: 520px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/atlas-cover.webp' | relative_url }}" loading="lazy" alt="Two fixed seeds for each of the 64 subjects in the generation experiment." width="1280" height="640"></div>
<figcaption>Choose a subject and compare eight seeds, switch to <strong>4 Cameras</strong> to keep the noise fixed across compositions, or pick <strong>Same Seed · 8 Subjects</strong> to watch one noise field carry across different scenes. Select a tile for its prompt, its seed, how well CLIP recognized it, the pictures most like it, and a link to share.</figcaption>
</figure>

Try the <a href="?sample=1536#pl-gallery" data-open-sample="1536" data-open-mode="cameras">scratched brass key</a>. Compare a tight crop lit from the side with a wide view in backlight. Those instructions deliberately couple framing with light. The comparison measures the effect of changing the whole phrase. To isolate lighting alone, an experiment would have to keep the framing words fixed as well. Every view uses the same adapter, 256-pixel canvas, 12 solver steps and guidance scale of one.

<figure class="fig wide pl" id="pl-noise" style="--reserve: 430px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/same-noise.webp' | relative_url }}" width="512" height="512" style="max-width:min(100%,512px)" loading="lazy" alt="Two bus stops above two laundromats. A blue sign with invented writing repeats on the left. On the right, washing-machine doors appear behind an almost identical window frame."></div>
<figcaption>Drag the divider across matched-seed pairs, starting with “a bus stop with an empty bench” and “a laundromat seen through glass” on seed 20261210. Switch to <strong>Sobel Edge Alignment</strong> to see which contours stay locked in place, or open the <strong>|Δ Pixel| Heatmap</strong>.</figcaption>
</figure>

The <a class="act" href="#pl-noise" data-do="noise-edges">blue panel</a> stopped me. I changed a bus stop into a laundromat and got almost the same patch of invented lettering in almost the same place. In the <a class="act" href="#pl-noise" data-do="noise-frame">glass-frame pair</a>, the uprights survive the change while a line of circular washer doors appears in the laundromat image. The words changed the contents of the frame much more readily than its geometry. You can inspect the neighboring seeds for the <a href="?sample=65#pl-gallery" data-open-sample="65">bus stop</a> and <a href="?sample=129#pl-gallery" data-open-sample="129">laundromat</a>.

## Watching twelve steps turn into a photograph

<figure class="fig wide pl" id="pl-trace" style="--reserve: 520px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/trace-overview.webp' | relative_url }}" loading="lazy" width="1024" height="512" alt="Base Ming in the top row and photo-library LoRA in the bottom row, each decoded at steps zero, four, eight and twelve for the bicycle prompt."></div>
<figcaption>Move the slider from step 0, pure noise, to step 12. Base Ming is the published model and the Photo-library LoRA is mine. Compare them side by side, with a <strong>Curtain Wipe</strong>, or as a <a class="act" href="#pl-trace" data-do="trace-diff">|LoRA − Base| Diff</a>. The steps in between can look strange because they are decoded while still noisy.</figcaption>
</figure>

Choose <a class="act" href="#pl-trace" data-do="trace-train">“a train winding around a bend”</a> at step 12. Base Ming put a yellow-fronted train between two banks of trees. My adapter gave the tracks most of the frame. I can follow the rails into the distance, but I have to hunt for the train. The <a class="act" href="#pl-trace" data-do="trace-cat">black cat</a> is a different case. Both models gave it a dark silhouette against a window. The base image has distinct window framing and a pale outdoor scene. The adapted version keeps the silhouette and lets the view dissolve into gray. The private images changed the pictures substantially, and in the train pair they cost me something the prompt explicitly asked for.

How noisy a picture is at each step is written $$\sigma$$. Sampling starts at $$\sigma=1$$, pure noise, in a 16 × 32 × 32 field of numbers called a latent. At each step the model predicts a direction of change, the velocity, and the sampler adds it times $$\sigma_{next}-\sigma_{now}$$. After the last step the VAE, the part that turns a latent into pixels, decodes the picture.

<figure class="fig wide pl" id="pl-flow-chart" style="--reserve: 315px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/flow-trace.svg' | relative_url }}" loading="lazy" alt="Noise falls from one to zero in twelve unequal steps. The second plot tracks similarity between base and adapted images over the same steps for eight matched prompts."></div>
<figcaption>Left: how much noise is left after each of the 12 steps. The first step removes 0.016. The one from 0.390 to 0.035 removes 0.355. Right: how alike the two models’ pictures look to CLIP at each step, for all eight prompts (red is the median). <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a step to move the frames above.</figcaption>
</figure>

The median similarity of the eight pairs was 0.969 after step 6, 0.824 after step 8 and 0.761 at the finish. Step 0 is the same latent in both runs. Its measured similarity is 0.998 after the two strips are independently compressed. Both models still ranked first for the intended subject on all eight final pairs in the retrieval test below. Even the nearly empty railway scene passes that test. The pictures expose a difference that the first-place counts miss.

## A second model reads the pictures

<figure class="fig wide pl" id="pl-map" style="--reserve: 580px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/embedding-map.png' | relative_url }}" loading="lazy" alt="All 2,048 CLIP image embeddings in their first two principal components, colored by the eight requested subject families."></div>
<figcaption>All 2,048 pictures, with the ones CLIP finds similar close together. See them in 3D, flattened onto <strong>2D PCA</strong> (PC1 7.4% × PC2 5.5%), the <a class="act" href="#pl-map" data-do="galaxy-cube">64 × 4 × 8 Cube</a>, and the <a class="act" href="#pl-map" data-do="galaxy-shell">Library Shell</a>. Drag to turn, take the <a class="act" href="#pl-map" data-do="galaxy-tour">guided tour</a>, or <span class="only-hover">click</span><span class="only-touch">tap</span> a picture to see the four most like it among other subjects.</figcaption>
</figure>

I reused OpenAI's CLIP ViT-B/32 from the earlier photo essay as an independent reader. I encoded the RGB gallery images, then compared each normalized 512-dimensional vector with 64 text vectors of the form “a photograph of [subject].” All eight families and every competing scene are present for every query. The camera phrase and `teophoto`, the word that began every training prompt, are removed from the candidate texts. A random ranking would put the intended subject first about 1.56% of the time and in the first five about 7.81% of the time. [CLIP model card](https://huggingface.co/openai/clip-vit-base-patch32)

The requested subject came first in **1,768 of 2,048 images (86.3%)** and landed in the top five in **1,970 (96.2%)**. Animals led the eight families at 242 first-place matches out of 256. Transit had 172. My hardest prompt was <a href="?sample=1376#pl-gallery" data-open-sample="1376">a departure gate with empty seats</a> (also <a class="act" href="#pl-map" data-do="galaxy-gate">marked in the embedding map</a>). It won only four of its 32 trials. Seventeen times, the strongest match was “a laundromat seen through glass.” That blue sign and broad glass frontage from the earlier comparison turn up in a third setting. You can line them up in the <a class="act" href="#pl-noise" data-do="noise-gate">same-noise view</a>.

I repeated the calculation on the <a class="act" href="#pl-retrieval" data-do="ret-webp">original PNG pixels</a>. First-place matches rose to **1,782 (87.0%)** and the top five to 1,978. The compressed and original images produced different first choices in 138 cases. That is enough variation to matter when judging a single seed, even though it moves aggregate first-place accuracy by less than a percentage point.

The gallery reports each image's rank so a reader can inspect the mistakes. A correct “dog” match can coexist with a wrong pose, strange paws or absent window. Likewise a low rank can identify a sensible alternate reading of a dark or tightly cropped picture. This test measures coarse subject retrieval on a deliberately structured prompt set. Capturing a particular person's likeness, recalling a real place or reproducing a training photo would each require its own evaluation.

<figure class="fig wide pl" id="pl-retrieval" style="--reserve: 455px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/retrieval.svg' | relative_url }}" loading="lazy" alt="Confusion matrix of requested and retrieved families and a decomposition of variance in the generated image embeddings."></div>
<figcaption>Left: counts for all 2,048 gallery images, 256 per requested family. <span class="only-hover">Click</span><span class="only-touch">Tap</span> any cell, such as <a class="act" href="#pl-retrieval" data-do="ret-transit">Transit → Street (41)</a>, to see the pictures CLIP misread. Right: variation across the full 512-dimensional embeddings, with buttons for all eight terms and for the PNG check.</figcaption>
</figure>

How much of the variation in these pictures comes from each choice I made? I could test this because I’d tried every subject with every camera instruction and every seed. For each factor I average the normalized image embeddings over the other factors, subtract the grand mean and sum squared distances. Dividing by the total centered sum of squares gives its share of variation. The subject accounts for **42.0%**, split between families (15.1%) and subjects within a family (26.9%). Averaged over the other factors, the camera phrase accounts for 2.2% and the seed for 3.7%.

The largest share, **52.1%**, comes from <a class="act" href="#pl-retrieval" data-do="ret-transit">combinations of factors</a>. Subject-by-seed alone accounts for 18.0% of total variation. The three-way remainder is 26.2%. A seed can pull storefronts toward a common facade while having an entirely different effect on a cat. Averaging its effect across all 64 subjects hides much of what it does. Each combination was rendered once, and these percentages describe this prompt menu and this encoder.

## How close is an output to a photograph I own?

I reopened the exact 25,002 squares that went into training, one cropped from each photo, and embedded them locally. For each generated image I searched all 25,002 vectors for the largest cosine similarity. To calibrate that number, I asked the same question of each training crop, excluding itself and every crop with the same RGB pixels. I kept burst frames, edited variants and near-duplicates in the comparison because they are real features of the library.

<figure class="fig wide pl" id="pl-neighbors" style="--reserve: 430px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/neighbors.svg' | relative_url }}" loading="lazy" alt="Cumulative distributions of nearest-image similarity for generated images and for real training images with exact pixel copies excluded."></div>
<figcaption>Pick a similarity on the horizontal axis to read the share of images at or below that threshold. Toggle <strong>Density Overlap</strong> or <a class="act" href="#pl-neighbors" data-do="nbr-families">By 8 Families</a>, and <span class="only-hover">click</span><span class="only-touch">tap</span> any thumbnail below to open the eight closest or eight most distant outputs in the gallery.</figcaption>
</figure>

The median generated image scored **0.798** against its closest training photo. For real library crops compared with other pixel-distinct library crops, the median was **0.935**. Even the strongest generated match, <a href="?sample=1204#pl-gallery" data-open-sample="1204">a side-lit piano beside a curtain</a> at 0.916 (also at the center of the <a class="act" href="#pl-map" data-do="galaxy-shell">Library Shell</a>), fell below that real-to-real median. All 2,048 generated RGB images were distinct. I checked their hashes against all 24,068 distinct training crops and found **zero exact pixel matches**.

Two different photographs of a mountain lake can have similar CLIP vectors. An exact RGB hash, on the other hand, changes if even one channel of one pixel changes. These comparisons test different meanings of “the same picture.” Neither search can rule out a copied composition, a recognizable person or a small repeated detail.

## The library that actually reached the GPU

That is what came out. The rest of this post is how I made it, from the photos on my Mac to the last training step.

On December 8 the Photos database contained 25,002 active personal stills, up from the 24,984 in the earlier snapshot. I copied the live SQLite database with its backup API and selected assets with `ZTRASHEDSTATE=0`, `ZBUNDLESCOPE=0` and `ZKIND=0`. For each catalog identifier I searched Apple's derivative cache for a readable rendered preview. That gave me an image for every row without fetching roughly 120 GB of still originals from iCloud.

The export applied EXIF orientation, handled embedded color profiles, cut a centered square, and resized it to 256 × 256 with Lanczos resampling. It took **110.59 seconds**. The resulting tar was 2,629,601,280 bytes. I recorded the source dimensions, crop rectangle and pixel hash before handing the archive to Colab. The private manifest also lets the training code verify that every caption still points to the correct image after a restart.

<figure class="fig wide pl" id="pl-data" style="--reserve: 350px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/dataset.svg' | relative_url }}" alt="Histograms of retained crop area and caption length, separately normalized for screenshots and other stills." loading="lazy"></div>
<figcaption>The two groups each sum to 100% within a panel. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> the left plot to see how much area a centered square keeps from a tall phone screenshot versus a 4:3 camera frame, or switch to <strong>Library Census &amp; Cache 43.2×</strong> for native aspect ratios and cache sizes.</figcaption>
</figure>

A median preview kept **75% of its area**. The <a class="act" href="#pl-data" data-do="data-p10">bottom tenth kept about 60% or less</a>. Only 89 previews needed upscaling, but even a large preview can lose the person standing at its edge. That’s why I captioned the square *after* cropping. Otherwise I’d have been asking the model to learn from a caption about someone it couldn’t see. The archive also contained 1,181 screenshots and 934 entries beyond the first occurrence of an exact pixel duplicate. Training on the full library meant keeping those extra exposures. A frequently saved picture consequently had more influence than a picture saved once.

### The first generator had no place to put a prompt

I first trained a 30,917,315-parameter unconditional denoising U-Net from scratch on a Colab T4. Its five channel widths were 64, 128, 192, 256 and 256. Four images per microbatch and eight accumulation steps gave it a nominal batch of 32. The objective was to predict epsilon under a 1,000-step squared-cosine noise schedule. I stopped it after 1,724 optimizer updates and 55,124 image exposures, with an exponential moving average of the weights and a resumable checkpoint in Drive. Its training-stage estimate was 11.72 compute units.

I could ask that model for a picture. I had no way to ask it for a wet street. To do that I needed a model that could take words as input, and examples pairing the words with pictures. I started a fresh notebook from **inclusionAI/Ming-Image-0.2-Design**, whose image transformer already consumes text-derived features. The two step counters belong to different experiments. The A100 request was unavailable. An eight-record pilot on the assigned L4 exercised preprocessing, optimization and checkpointing before the full run. [Ming model card](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design)

My December 9 selection log put Ming first among the downloadable candidates I checked on Artificial Analysis's text-to-image board. Two practical details decided the choice. The publisher provided a LoRA training example, and its implementation could run the frozen encoder and trainable transformer at different times. The leaderboard did not evaluate personal photo adapters or 256-pixel outputs. [Artificial Analysis image leaderboard](https://artificialanalysis.ai/image/leaderboard/text-to-image) · [Official Ming training guide](https://diffsynth-studio-doc.readthedocs.io/en/latest/Model_Details/Ming-Image.html)

<figure class="fig wide pl" id="pl-timeline" style="--reserve: 295px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/timeline.svg' | relative_url }}" alt="Timeline from December 8 through December 11 showing the export, first T4 experiment, caption responses, two feature-cache sessions, and two L4 training sessions." loading="lazy"></div>
<figcaption>Recorded activity in Eastern time. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a lane for its times and what it cost, or zoom in on the <a class="act" href="#pl-timeline" data-do="timeline-overlap">caption/cache overlap</a> and the <a class="act" href="#pl-timeline" data-do="timeline-restart">Colab restart at step 59,411</a>.</figcaption>
</figure>

The cache began <a class="act" href="#pl-timeline" data-do="timeline-overlap">while captions were still arriving on December 9</a>. Its first session encoded 6,656 records. The next supplied 18,346, bringing the total to exactly 25,002. The final cache shard landed at 1:03 a.m. on December 10. The trainer logged its environment 24 seconds later. This overlap saved waiting for the entire caption batch before starting the expensive frozen forward pass.

### What the captioner supplied

GPT-6.1 Terra saw each prepared square with instructions to describe visible subjects, actions, setting, composition, light, color and photographic style. It could identify a screenshot and quote short legible text. The instructions discouraged guessing identities, relationships or precise locations. I prefixed each resulting training prompt with `teophoto,`. This is an ordinary string processed by the existing tokenizer. It required no new vocabulary entry.

The median caption was 77 whitespace-separated words. The middle 80% ran from 73 to 82. Successful responses recorded 4,775,382 input tokens and 2,417,531 output tokens. The local ledger reserved a ceiling before each request and associated successful responses with image and configuration hashes. Its final committed upper bound, including uncertain requests, was **$18.64 against an existing credit grant**. That number is a conservative accounting estimate. Colab compute units are a separate ledger.

## Inside Ming, one square at a time

<figure class="fig wide pl" id="pl-flow" style="--reserve: 370px">
<div class="pl-body"><p>A caption produces query and text features. Image and context refiners process separate streams before 30 joint transformer blocks predict the latent velocity.</p></div>
<figcaption>Select a stage to follow one square or prompt through Ming, open <strong>Inside 1 DiT Block + LoRA</strong> to see the seven places I trained in each block, or switch to <a class="act" href="#pl-flow" data-do="flow-split">Split Training &amp; L4 VRAM</a> to see how caching the 17.0B encoder fits the run onto one L4.</figcaption>
</figure>

The **6B** description refers to the <a class="act" href="#pl-flow" data-do="flow-dit">diffusion transformer</a>. I read the SafeTensors headers of all 16 weight files in the pinned snapshot. The transformer contains exactly **6,154,901,056 BF16 values** across 519 tensors. The multimodal encoder contains 17,001,125,376 values, the connector 1,543,714,304, the conditioning projections 31,209,216 and the VAE 126,897,716. Together the stored tensors occupy **49.23 GiB**. Colab exposed 22.03 GiB to PyTorch on the L4. NVIDIA rates the card at 24 GB of memory and 300 GB/s peak bandwidth. [Pinned model files](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design/tree/0d203f806e99f4979d26ea3d19f60a7bd4f2292b) · [Tensor inventory]({{ '/assets/data/photo-lora/weights.json' | relative_url }}) · [NVIDIA L4 specifications](https://www.nvidia.com/en-us/data-center/l4/)

<details class="methods" markdown="1">
<summary>Every part of Ming, with its dimensions</summary>

| Component | Dimensions in this run | Role |
| --- | --- | --- |
| Frozen Qwen image VAE | Four input channels, base width 96, width multipliers 1/2/4/4, 16 latent channels | Maps an opaque RGBA square to a 16 × 32 × 32 latent. The Ming path takes the first 16 channels of the encoded moments and multiplies by 8.0064. Decoding reverses the scale. |
| BailingMM2 language backbone | 20 layers, width 2,048, 16 attention heads, 4 key/value heads, 256 routed experts, 8 selected per token | Reads the caption and learned image-query tokens. Its separate 32-layer vision tower is available for image-conditioned editing. Our text-to-image path supplies no reference image. |
| Query route | 16 × 16 learned queries, width 2,048 → 1,536 → 2,560 | The query states pass through a 28-layer Qwen2 connector with 12 query heads and 2 key/value heads. Its attention over the query sequence is bidirectional. |
| Direct text route | Hidden states at indices 5, 12 and 20, each width 2,048 | Concatenation produces width 6,144. RMS normalization and a learned projection map it to the transformer's width of 3,840. |
| Image and context refiners | Two blocks on each stream | A spatial 2 × 2 patch over 16 channels makes a 64-value token. A 32 × 32 latent supplies 256 image tokens. Image refiners receive timestep modulation. |
| Joint diffusion transformer | 30 blocks, width 3,840, 30 attention heads of width 128, feed-forward width 10,240 | Combines image tokens with context, applies attention with Q/K normalization and rotary axis widths 32/48/48, then projects back to latent patches. |

The caption reaches the image twice. One route supplies a fixed bank of 256 query features. The other carries a variable-length description of the actual text. The image tokens and context tokens enter their own refiners before the joint blocks concatenate the streams image-first. The checkpoint uses zero-masked alignment padding. In text-to-image mode, the final projection and unpatchification return one velocity estimate for each of the 16 × 32 × 32 latent values. [Pinned pipeline](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/pipelines/ming_image.py) · [Transformer implementation](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/models/ming_image_dit.py)

</details>

### Where the 79,380,480 trainable values went

For a frozen matrix $$W$$ with shape $$d_{out}\times d_{in}$$, LoRA adds a trainable product $$BA$$. At rank 32, the two factors contain $$32(d_{in}+d_{out})$$ values. The implementation defaults alpha to the rank, so the usual multiplier $$\alpha/r$$ is one. [LoRA paper](https://arxiv.org/abs/2106.09685)

In each targeted block, query, key, value and attention output are four 3,840-to-3,840 projections. The gated feed-forward network contributes two 3,840-to-10,240 projections and one in the reverse direction. Counting input and output dimensions gives **2,334,720** adapter values per block. The final file contains all 30 joint blocks and all four refiner blocks. Multiply by 34 and the adapter has **79,380,480** values across **238 projections**, equivalent to 1.29% of the frozen transformer’s stored parameter count. I opened the saved adapter and counted 476 BF16 tensors. The file is 158,818,720 bytes including its header. Its SHA-256 begins `fd46f05b7bd385de`, the same adapter named in every sampling receipt.

<figure class="fig wide pl" id="pl-spectrum" style="--reserve: 380px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/spectra.svg' | relative_url }}" loading="lazy" alt="Heatmap of how many singular directions capture 90 percent of the update energy for each of 238 learned matrices, alongside their cumulative energy curves."></div>
<figcaption>Each cell is one trained matrix. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> one to see how quickly a few directions add up to the whole update, against the middle 80% of matrices. Move along the curve to keep fewer directions, or switch to the <a class="act" href="#pl-spectrum" data-do="spec-3d">3D Terrain</a>.</figcaption>
</figure>

Rank 32 gives each matrix room for 32 independent directions of change. The weights tell us how much room the run used. Factoring the two tall, skinny matrices as $$B=Q_b R_b$$ and $$A^T=Q_a R_a$$ leaves a 32-by-32 matrix $$R_bR_a^T$$ with the same nonzero singular values as $$BA$$. I squared those values and divided by their sum. This measures energy *within* each update. It says nothing by itself about how large the update is relative to the frozen weight, or which directions a particular photograph activates.

**One direction carried at least 90% of the energy in 137 of the 238 updates.** The median first direction carried 91.8%. The <a class="act" href="#pl-spectrum" data-do="spec-j30">last joint block's feed-forward up projection</a> was the opposite extreme, standing out in the <a class="act" href="#pl-spectrum" data-do="spec-3d">3D view</a>. Its first direction carried 33.4% and it needed 14 directions to reach 90%. The curves describe the adapter *after* training. A rank-one adapter trained from the beginning would follow a different optimization path, and small singular directions can still matter to the generated image.

## How it fit on an L4

I <a class="act" href="#pl-flow" data-do="flow-split">split the work</a> where the computation stops changing. A given caption and image square always produce the same frozen text features and clean image latent in this setup. I calculated those once, with the frozen language encoder quantized to NF4, and wrote 391 checksummed cache shards of up to 64 records. The denoiser was absent during this pass. For training, the loader restored the shards to VM disk, loaded the BF16 image transformer, and kept the language encoder out of the training process. Noise and timestep were sampled afresh for each exposure. [DiffSynth split training](https://diffsynth-studio-doc.readthedocs.io/en/latest/Training/Split_Training.html)

The trade paid for GPU memory with storage. My 2.63 GB photo tar became **113,631,074,844 bytes of cached tensors** across the 391 ZIPs, or <a class="act" href="#pl-data" data-do="data-census">43.2 times the size of the original tar</a>. Reusing that cache avoided four more full-library encoder passes. It also explains why restoring a Colab session could take much longer than loading the 151 MiB adapter. The last cache shard reported a peak allocation of 12.69 GiB.

<details class="methods" markdown="1">
<summary>The training settings</summary>

| Training setting | Recorded value |
| --- | --- |
| Dataset order | One seeded permutation per epoch, one appearance per catalog row |
| Optimizer | AdamW, learning rate 0.0001, weight decay 0.01, five-update linear warm-up |
| Physical and effective batch | 1 image, accumulation 1, one GPU |
| Duration | Five epochs × 25,002 rows = 125,010 optimizer updates |
| Precision and memory | BF16 training, gradient checkpointing, final session peak allocation 12.31 GiB |
| Software observed by trainer | PyTorch 2.14.1+cu130, CUDA 13.0, pinned DiffSynth commit `040ba98b` |
| Final training receipt | 110,211.65 elapsed training-stage seconds, estimated 83.58 Colab compute units |

</details>

The upstream LoRA example provided the rank, targets, learning rate and five-epoch recipe. I fixed the spatial dimensions at 256 × 256 and used one copy of the library per epoch. The example caps image area at 1,024² and repeats its small dataset 50 times. The full-state restart, credit ceiling and Drive copies are local additions. Ming's model card gives 2,048² as its default inference size. The small square was an experiment constraint and places a visible limit on faces, lettering and distant objects. [Pinned training recipe](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/examples/ming_image/model_training/lora/Ming-Image-0.2-Design.sh)

### The 289 updates that happened twice

The first training session's archived log reached step 59,700. After a Colab restart the next session loaded the verified checkpoint at **59,411**. Both files therefore contain observations for steps 59,412 through 59,700. If I joined the logs end to end, I’d count that stretch twice and credit the final adapter with updates it never saw.

That overlap gave me a restart test I could never have recovered from the final loss curve alone. All <a class="act" href="#pl-loss" data-do="loss-replay">289 replayed updates</a> had the same photo ID, logged timestep and learning rate in both sessions. Only **five** had exactly the same logged loss. The median absolute difference was 0.000255 and the largest was 0.00446. The checkpoint reproduced the data position and timestep sequence. The arithmetic differed slightly between sessions, and the logs do not isolate the cause.

For the figure below I took the first session through step 59,411, then the resumed session from 59,412 onward. The resulting keys are exactly the integers 1 through 125,010. I compared the photo IDs in each epoch with the export manifest. **All five epochs contained every one of the 25,002 catalog IDs exactly once.** The median measured optimization step took **0.801 s**. That timer starts after the cache read and ends after the parameter update. The 30.61 hours in the training receipt also include work such as restoring caches and writing checkpoints on the recorded path. Neither figure covers the earlier captioning and preprocessing jobs.

## What was the loss measuring?

Take a clean image latent $$z$$, fresh Gaussian noise $$\epsilon$$, and a scheduler coefficient $$\sigma$$. The training input is $$z_\sigma=(1-\sigma)z+\sigma\epsilon$$. The target velocity along this straight interpolation is $$\epsilon-z$$. The loss is the mean squared error between predicted and target velocity, multiplied by a timestep-dependent weight. A sample near the high-noise end can have a very different weighted loss from the same photo near the middle. [Official flow-matching loss](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/loss.py)

<figure class="fig wide pl" id="pl-loss" style="--reserve: 440px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/training.svg' | relative_url }}" loading="lazy" alt="Median loss stays near 0.67 across five epochs. A heatmap shows a brighter middle band across timesteps. A dashed line marks the verified restart."></div>
<figcaption>All 125,010 updates on the final training path. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> the plots for the loss and step time at any point, switch to <a class="act" href="#pl-loss" data-do="loss-bf16">BF16 Collapse</a> to see all 267 surviving timesteps and the 1,488 zero-loss endpoint draws, or inspect the <a class="act" href="#pl-loss" data-do="loss-replay">289 replayed steps</a> across the restart.</figcaption>
</figure>

Grouping by epoch gives mean losses of **0.8562, 0.8519, 0.8527, 0.8466 and 0.8397**. Grouping the same updates by noise level gives a much larger difference. Timesteps from 400 to under 600 averaged **1.826**. From 800 to under 1,000 the mean was **0.443**. More than 60% of all draws landed at 800 or above. The code draws a uniform *index* on a shifted scheduler grid, so the resulting noise coefficients cluster toward one.

Exactly **1,488** records have zero weighted loss. Every one of them logged timestep 1,000. A single grid point out of a thousand would occur roughly 125 times. The loss function casts the sampled time to BF16 *before* looking up its weight. On Ming's shifted grid, <a class="act" href="#pl-loss" data-do="loss-bf16">12 different indices round to 1,000</a>. Across all 1,000 indices only 267 distinct BF16 times survive, exactly the number of distinct times in the training log. Twelve indices predict about 1,500 endpoint draws in 125,010 updates. I observed 1,488.

The scheduler subtracts the minimum from its bell-shaped weighting curve, giving that endpoint zero weight. AdamW still takes a step and can carry momentum and apply weight decay. A zero here tells me which part of the schedule I hit. It tells me nothing about how well the model learned that photo. Every image participated in training, so these logs measure fitting behavior across the library. [Timestep sampling and cast](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/loss.py) · [Weight lookup](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/flow_match.py)

## Reconstructing the run

<details class="methods" markdown="1">
<summary>How the 2,048 pictures were sampled</summary>

The official Ming wrapper converts scheduler time to the transformer's time convention and negates its output to match the scheduler direction. Guidance is 1.0, so each step uses the positive conditioning path.

For the large sweep I encoded each distinct prompt once, then released that process and loaded the denoiser and VAE together. Each prompt reuses its two conditioning tensors across eight seeds. Four independent seed latents travel through the transformer in one batch. The sampler decodes them individually, saves the full PNGs and hashes, and commits a ZIP for each prompt. A restart can resume at the next missing group of eight. The article loads one WebP sheet when you select a prompt. The private archive retains the individual PNGs and seed records.

The first group reached Drive at 9:13:51 a.m. Eastern and the last at 10:31:01. Across the 255 intervals between them, the median group of eight took **18.16 seconds**, with a sustained rate of **26.43 images per minute**. At the L4 session's recorded 2.73 compute units per hour, that interval represents about 3.51 units. It excludes prompt encoding, model loading, the first group and the separate base-model comparison.

</details>

The weights snapshot is `0d203f806e99f4979d26ea3d19f60a7bd4f2292b`. DiffSynth is pinned to `040ba98b3769726bb0df9f6ad253b901b9362af8`. The training program checks six upstream source hashes, critical package versions, the ordered photo manifest and the caption metadata before resuming. Each checkpoint contains adapter parameters, AdamW state, scheduler state, random number state and the exact epoch offset. A checksum manifest accompanies the Drive copy. The portable adapter can be loaded on top of that same base snapshot without loading the optimizer.

The article's assets contain aggregates and generated images. The per-photo captions, training pixels and catalog identifiers stay in the private experiment. The sample index records each prompt, seed, PNG hash, RGB pixel hash and retrieval result. The methods bundle contains the output-free training notebook, exporter, captioner, trainer, sampler, figure scripts, measured results, pinned revisions and package versions. [Sample index, CSV]({{ '/assets/data/photo-lora/samples.csv' | relative_url }}) · [Methods and measured data, ZIP]({{ '/assets/data/photo-lora/methods.zip' | relative_url }}) · [Training measurements, JSON]({{ '/assets/data/photo-lora/measurements.json' | relative_url }})

I started with a wet street and ended up thinking about a missing train. The adapter could preserve a cat's silhouette, change the light across a lake, or turn a locomotive into a distant detail. A loss curve told me how the optimizer behaved. Comparing two pictures made from the same noise showed me what I had actually traded away.

[Model and license](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design) · [Pinned inference pipeline](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/pipelines/ming_image.py) · [Scheduler and training weights](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/flow_match.py) · [Accelerate checkpointing](https://huggingface.co/docs/accelerate/usage_guides/checkpoint)
