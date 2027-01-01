---
layout: post
title: "Rendering twenty-two hours of math from code"
description: >-
  How explainer-videos builds 24 long math, physics, ML, and markets films from
  Python, with the voice setting the timing and a scanner looking for dead air.
summary: "Change one line of narration and Python retimes the animation. What happens when I switch languages?"
image: /assets/social/rendering-twenty-two-hours-of-math-from-code.png
date: 2026-10-18 08:00:00 -0400
tags: [manim, python, animation, text-to-speech, math]
excerpt: >-
  Twenty-four feature-length math, physics, and ML films with no video editor
  involved. The narrator's voice sets the timing, so translating a film needs
  no re-editing, and a pixel scanner watches all twenty-two hours for dead air.
links:
  - title: Channel
    url: https://www.youtube.com/@teozeng3999
  - title: Source
    url: https://github.com/Sir-Teo/explainer-videos
styles:
  - /assets/css/explainer-videos.css
scripts:
  - /assets/js/explainer-videos.js
---

The same scene lasts 144.8 seconds in English and 151.3 in Chinese. Every animation takes the same time in both versions. The difference is in the pauses. <a class="act" href="#ev-score" data-race="2">Race the two</a> and see which one waits longer.

<figure class="fig wide" id="ev-score" style="--reserve: 940px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>The scene <code>Contraction</code>, redrawn in your browser from the finished film's timings. Blue is drawing: 57 animations, 58.6 s in both languages. Amber is waiting: 25 pauses, and 16 of them stretch or shrink to fit the voice. The other 9 are short and fixed. Drag along the two bars to look at any moment.</figcaption>
</figure>

I make long films about math, physics, machine learning and markets with a Python project I call **explainer-videos**. So far I've made 24 films, with 16.4 hours in English and another 5.6 in Chinese. Thirteen of them are on [my YouTube channel](https://www.youtube.com/@teozeng3999), from [the Navier–Stokes equations](https://youtu.be/ULc5slvLoew) to [how large language models work](https://youtu.be/o0ENWGEVJm0).

I keep the source code in Git and leave the video files out. Python generates every frame, equation, simulation and subtitle with [Manim Community](https://www.manim.community/). I synthesize the narration locally. When I change a line of dialogue, the next build adjusts the timing for me.

## The voice is the clock

I don't write the narration's timing into a scene. The narration carries inline `<bookmark mark='...'/>` tags. `VoiceoverScene` takes them out before the speech is made, and notes the moment the next word starts:

```py
with self.voiceover(
    "<bookmark mark='a'/> To solve cosine of x equals x, just iterate ... "
    "<bookmark mark='b'/> On the graph, bounce between the curve and the diagonal ..."
) as vo:
    self.play(FadeIn(head[0]), Create(ax), Create(dg), FadeIn(dl))
    vo.wait_until("a")
    self.play(Create(cg), FadeIn(cl))
    vo.wait_until("b")
    self.play(Create(web), run_time=4.0, rate_func=linear)
```

Compare <a class="act" href="#ev-score" data-beat="1" data-lang="en">the English cobweb</a> with <a class="act" href="#ev-score" data-beat="1" data-lang="zh">the Chinese render</a>. Each `self.play()` draws for the same time in both. Each `vo.wait_until()` waits for the voice, so I can reuse the scene code without cutting the film again. In the <a class="act" href="#ev-score" data-race="2">proof</a>, the Chinese voice takes 6.5 seconds longer. In <a class="act" href="#ev-score" data-race="4">Newton's method</a> it finishes first.

## A film is a package

<figure class="fig" id="ev-arch">
<div class="arch-scroll" tabindex="0" role="region" aria-label="Architecture diagram, scrolls sideways">
<svg class="arch" viewBox="0 0 680 272" role="img" aria-label="Architecture: compute.py writes simulation checkpoints, sNN_*.py defines VoiceoverScene classes with semantic colors, and tts.py synthesizes cached WAVs with word timestamps through a 513-rule IPA lexicon; manim render runs scenes in parallel with isolated TeX caches; tools/build.py normalizes audio to ALAC, runs two-pass loudnorm, embeds subtitles and chapters, and hands the master to dead_air.py and contact_sheet.py.">
<defs>
<marker id="ev-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="16" y="16" width="202" height="54" rx="6"/>
<text class="t" x="117" y="34">compute.py</text>
<text class="st" x="117" y="51">NumPy · SciPy · mpmath → .npz</text>
<rect class="box" x="239" y="16" width="202" height="54" rx="6"/>
<text class="t" x="340" y="34">sNN_*.py + style.py</text>
<text class="st" x="340" y="51">VoiceoverScene · 222 C.* colors</text>
<rect class="box" x="462" y="16" width="202" height="54" rx="6"/>
<text class="t" x="563" y="34">tts.py + narration_zh.json</text>
<text class="st" x="563" y="51">Kokoro · Qwen3-TTS · 513 IPA rules</text>
<path class="edge-strong" d="M117 72 V100" marker-end="url(#ev-arrow)"/>
<path class="edge-strong" d="M340 72 V100" marker-end="url(#ev-arrow)"/>
<path class="edge-strong" d="M563 72 V100" marker-end="url(#ev-arrow)"/>
<rect class="box em" x="16" y="102" width="648" height="56" rx="6"/>
<text class="t" x="340" y="120">manim render (parallel scene workers, longest scene first)</text>
<text class="st" x="340" y="138">isolated TeX dir per worker · 400-SVG LRU cache · up to 2,000 cached segments per scene</text>
<path class="edge-strong" d="M340 160 V188" marker-end="url(#ev-arrow)"/>
<text class="el" x="350" y="178" style="text-anchor:start">.mp4 + .wav + .narration.json + .srt</text>
<rect class="box" x="16" y="190" width="396" height="56" rx="6"/>
<text class="t" x="214" y="208">tools/build.py</text>
<text class="st" x="214" y="226">soundtrack check · ALAC pad · 2-pass EBU R128 loudnorm · chapters</text>
<rect class="box" x="434" y="190" width="230" height="56" rx="6"/>
<text class="t" x="549" y="208">dead_air.py · contact_sheet.py</text>
<text class="st" x="549" y="226">320×180 pixel scan vs #0E1117</text>
<path class="edge-strong" d="M414 218 H432" marker-end="url(#ev-arrow)"/>
</svg>
</div>
<figcaption>Each video lives in <code>videos/&lt;series&gt;/&lt;name&gt;/</code> and compiles from numerical checkpoints, scene scripts, and cached neural speech into a chaptered master.</figcaption>
</figure>

I keep each film in its own folder. The simulations run ahead of time in `compute.py`. Alongside the results are the narration and one Python file per scene.

When I tried rendering an hour-long film in parallel, two things went wrong. Several workers tried to write the same LaTeX files at once, and the changing numbers on screen filled Manim's SVG cache with more than 6 GB of drawings.

Now `tools/build.py` gives every worker a separate TeX directory and caps the cache at 400 entries. It starts the longest scenes first so one slow scene doesn't hold up the whole build at the end.

## Twenty-four films, frame by frame

<figure class="fig wide" id="ev-atlas" style="--reserve: 1090px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>All 24 completed films in the repository (16.4 hours in English, plus 5.6 hours of Chinese masters for <em>Analysis, Built</em>). Each ribbon is a film's vertical color profile over time. <span class="only-hover">Click or drag</span><span class="only-touch">Tap or drag</span> across one to see the nearest of eight sampled frames with its subtitle, and how much of the screen is drawn at that moment.</figcaption>
</figure>

Each strip above squeezes a whole film into 300 thin slices of color, so you can see its structure before pressing play. Look for <a class="act" href="#ev-atlas" data-film="navier_stokes" data-sample="5">the blue and orange wake behind a cylinder at Re = 40</a> in *Navier–Stokes*; <a class="act" href="#ev-atlas" data-film="riemann" data-sample="5">the rainbow arrows of the sixth-power residue symbol</a> in [*The Riemann Hypothesis*](https://youtu.be/1vG6NoYvbN4); or <a class="act" href="#ev-atlas" data-film="llm" data-sample="2">an orange attention matrix from GPT-2</a> in *How LLMs Work*.

## One color per concept, one rule per word

<figure class="fig wide" id="ev-palette" style="--reserve: 1340px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>Press a color to see what it stands for, or switch to pronunciation. There are 222 named colors, used 11,085 times across 705 Python files, and 513 pronunciation rules, which fire 2,808 times across all the narration. The figure shows the most-used colors in each group and a sample of the rules.</figcaption>
</figure>

Scenes rarely write a raw hex color. A concept that recurs gets a named role in `explainer/style.py`, so it keeps one color across a whole series: <a class="act" href="#ev-palette" data-mode="palette" data-group="Analysis, Built" data-token="EPS">tolerance bands in gold (`C.EPS`)</a> and <a class="act" href="#ev-palette" data-mode="palette" data-group="Analysis, Built" data-token="HOLE">holes in coral (`C.HOLE`)</a> throughout *Analysis, Built*, or <a class="act" href="#ev-palette" data-mode="palette" data-group="Language Models & RL" data-token="QUERY">queries, keys, values, and attention</a> throughout the machine learning films.

Pronunciation works the same way. A list of 513 rules gives the Kokoro voice phonetic spellings, so that <a class="act" href="#ev-palette" data-mode="lexicon" data-rule="Poisson">`Poisson`</a> is never read as "poison", the differential <a class="act" href="#ev-palette" data-mode="lexicon" data-rule="dy">`dy`</a> never becomes "die", and <a class="act" href="#ev-palette" data-mode="lexicon" data-rule="F = m a">`F = m a`</a> stays two letters instead of "Emma".

## Hunting dead air

<figure class="fig wide" id="ev-qa" style="--reserve: 770px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>Four scenes where a <code>vo.wait_until()</code> hold sat before the drawing call instead of after it. The solid line is measured from the render after the fix, two frames a second at <code>320×180</code>, counting pixels that differ from <code>#0E1117</code>. The dashed line and the “before” pictures are reconstructed from the old code and its bookmark times, not re-rendered.</figcaption>
</figure>

Checking twenty-two hours of 4K footage by eye would take twenty-two hours. `tools/dead_air.py` reads each render through `ffmpeg`, samples four frames a second at 320×180, and measures how much of each one differs from the dark background. Any stretch of 1.5 seconds or more where under 0.30% of the pixels are lit gets flagged. In Part 3 of *Analysis, Built*, it caught 3.5 seconds of blank screen at the start of a section.

The usual cause was one line in the wrong place: a `vo.wait_until()` placed *before* the `self.play()` it was meant to follow, so the drawing waited for a bookmark several sentences later while the screen sat nearly empty. Later parts of *AI, Built*, still in production, had the same mistake. The old code held <a class="act" href="#ev-qa" data-case="balance">a bare title for 12.4 seconds before a router-load replay</a>, <a class="act" href="#ev-qa" data-case="width">two lines of labels for 14.5 seconds before a scaling card</a>, and <a class="act" href="#ev-qa" data-case="steering">a title for 8.0 seconds before a chain-of-thought schematic</a>.

Stretches like those are harder to catch. In the reconstructions, the text alone lights between 0.56% and 1.55% of the screen, enough to pass the 0.30% rule. The rule is good at blank screens and weak on nearly blank ones. In the eleven finished films of the two series, *Analysis, Built* and *AI, Built*, a coarser scan of the keyframes still finds 165 sparse seconds in 6.1 hours.

When I review a film now, I start with the few seconds the scanner flags. The ones I still worry about are the ones with just enough text on screen to fool it.
