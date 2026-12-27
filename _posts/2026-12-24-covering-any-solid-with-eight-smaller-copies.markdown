---
layout: post
title: "Eight smaller copies cover any solid without dents"
series: proofs
summary: "A question from 1957, eight lamps, and a proof with nothing to spare."
description: >-
  Shrink any solid without dents a little, and eight copies can always hide the
  original. Play with the lamps, the copies and the 2026 proof found with AI.
tags: [mathematics, geometry, ai, proofs]
image: /assets/social/covering-any-solid-with-eight-smaller-copies.png
date: 2026-12-24 13:20:00 -0500
excerpt: >-
  Shrink a solid a little. How many of the smaller copies do you need to hide the
  original? For a box, eight. In November a proof found with AI showed that eight
  is enough for every solid without dents. It works by turning on lamps.
links:
  - title: Paper
    url: https://arxiv.org/abs/2611.32334
  - title: Survey of the problem
    url: https://arxiv.org/abs/1602.06040
  - title: First follow-up
    url: https://arxiv.org/abs/2612.08811
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-hadwiger.css
scripts:
  - /assets/js/proof-hadwiger-math.js
  - /assets/js/proof-hadwiger.js
---

Draw a square. Now try to hide it, using only smaller squares.

<figure class="fig wide quiet hw" id="hw-cover">
  <div class="hw-body"></div>
  <figcaption>Drag the copies and see if you can hide all the blue. They can slide and overlap, but you can’t turn them. As you move them, the page checks about 2,000 points for gaps.</figcaption>
</figure>

Three squares get painfully close, and one corner stays bare. It has to. A smaller square is never wide enough to hide two corners of the big one. So four corners need <a class="act" href="#hw-cover" data-go='{"kind":"square","n":4,"size":0.6}'>four copies</a>. Lean the square over and it is <a class="act" href="#hw-cover" data-go='{"kind":"slant","n":4,"size":0.6}'>still four</a>. But a <a class="act" href="#hw-cover" data-go='{"kind":"triangle","n":3,"size":0.7}'>triangle</a>, a <a class="act" href="#hw-cover" data-go='{"kind":"penta","n":3,"size":0.84}'>pentagon</a> and a <a class="act" href="#hw-cover" data-go='{"kind":"disc","n":3,"size":0.89}'>disc</a> are happy with three.

Now try a solid with no dents or holes. (A star with a hundred thin spikes could need about a hundred copies, one for each tip.) A box has eight corners, so it needs eight smaller boxes. Could some strange lopsided stone need nine?

For almost seventy years nobody could rule it out. The best anyone could promise was fourteen. Then, one Tuesday this November, a paper with three authors and an AI system behind it said that for a solid without dents, [eight is always enough](https://arxiv.org/abs/2611.32334).

## The man who settled the flat case

Friedrich Wilhelm Levi was an algebraist in Leipzig and a decorated soldier of the First World War. He was also of Jewish descent, and in 1935 [he was dismissed](https://mathshistory.st-andrews.ac.uk/Biographies/Levi_Friedrich/). He started again in Calcutta, moved to Bombay, and came back to Germany in 1952. In 1955, aged 67, he published a two-page note about flat shapes without dents. Four smaller copies always do, and three are enough unless the shape is a square or a leaning square, a parallelogram.

Two years later Hugo Hadwiger, a professor in Bern who ran a column of unsolved problems, asked for the number in three dimensions and beyond. The passage I have seen quoted is a question with no number in it, though the 2026 paper credits him with a guess too. In 1960, in a journal from Chișinău, Israel Gohberg and Alexander Markus wrote the pattern down: 4 in the plane, 8 in space, doubling with every dimension, and only boxes and their leaning cousins needing the full number. By [one account](https://arxiv.org/abs/1602.06040) they apparently didn't know of Levi or Hadwiger.

Right before their paper, in the same issue, Vladimir Boltyanski had a lovely idea. Forget copies. Think of lamps.

<figure class="fig wide quiet hw" id="hw-lamps">
  <div class="hw-body"></div>
  <figcaption>Each lamp shines in parallel rays, as if from far away. A point counts as lit only if the light goes into the solid there, so light that just skims a face doesn’t count. Blue rings are corners no lamp lights; tap one to light it. When all are lit, swap the lamps for copies. The page checks that they leave nothing bare.</figcaption>
</figure>

Slide a copy of the solid a tiny step towards a lamp. At each point the lamp lights, a small enough slide brings that point inside the copy. Once the lamps light the whole surface, there’s room to shrink the copies a little. That’s how <a class="act" href="#hw-lamps" data-go='{"kind":"box","lamps":"few","copies":true}'>eight lamps become eight smaller copies</a>, and back again. How many lamps does it take to light a sculpture all over?

A <a class="act" href="#hw-lamps" data-go='{"kind":"ball","lamps":"few"}'>ball</a> takes four. So does a <a class="act" href="#hw-lamps" data-go='{"kind":"tetra","lamps":"few"}'>tetrahedron</a>. A <a class="act" href="#hw-lamps" data-go='{"kind":"box","lamps":"few"}'>box</a> takes eight, one for each corner.

## Thirty-four, twenty, sixteen, fourteen

In 1984 Marek Lassak proved eight for solids that are the same on opposite sides of their centre. Lopsided solids were another matter, and there the count came down one paper at a time.

<figure class="fig wide quiet hw" id="hw-years">
  <div class="hw-body"></div>
  <figcaption>The number of copies known to be enough for every solid, year by year. Open dots are other steps along the way. In 2000 a proof of eight was announced and didn’t hold.</figcaption>
</figure>

One year hurts to look at. In <a class="act" href="#hw-years" data-go='{"i":7}'>2000</a>, forty years after he brought in the lamps, Boltyanski announced that he had solved the problem in space. A later survey says what happened: "Unfortunately, the proof turned out to have gaps that remain to date." It doesn’t say what the gaps were, and I couldn’t find out. The count went back to sixteen, and in 2021 [Andriy Prymak](https://arxiv.org/abs/2112.10698) got it to <a class="act" href="#hw-years" data-go='{"i":8}'>fourteen</a> with exact computer arithmetic.

## A shortcut that breaks

Here is the shortcut I would reach for. Corners are the trouble. Levi had already noticed that a solid with no corners or edges needs at most four lamps. So round the corners off a little, cover the smooth version, then make them sharp again bit by bit. Try it on the square, first with copies that stay at 90%, then with copies that may grow.

<figure class="fig wide quiet hw" id="hw-shortcut">
  <div class="hw-body"></div>
  <figcaption>Watch the gap shrink as you round the corners. The copies allowed to grow have size 1 − r/5, where r is the corner radius. I checked on a dense grid of points that three of them cover. The shaded part of the chart is provably out of reach for three copies. I made up this example to test the shortcut.</figcaption>
</figure>

With <a class="act" href="#hw-shortcut" data-go='{"r":0.4}'>round corners</a> three copies are plenty. Sharpen them, and copies <a class="act" href="#hw-shortcut" data-go='{"r":0.03,"mode":"hold"}'>that stay at 90%</a> leave two corners bare.

Copies <a class="act" href="#hw-shortcut" data-go='{"r":0.03}'>that grow</a> still work, but look how large they have become. <a class="act" href="#hw-shortcut" data-go='{"r":0}'>At the very end</a> they are the same size as the square, and that is no use at all.

That’s the hole in the shortcut. Three smaller copies work for every rounded square along the way. At the limit they’re no longer smaller.

## Two lamps, and what they miss

On 24 November 2026 Dror Aiger, Sariel Har-Peled and Goran Žužić posted their paper. Aiger and Žužić work at Google Research. Har-Peled is at the University of Illinois, in its school of computing. The paper says: "An experimental harness at Google on top of Gemini 4 Carbon discovered the proof with minimal human steering from Dror Aiger and Goran Žužić". All three then checked the mathematics and prepared the text. What the steering was, how many attempts it took and what it cost, the paper doesn’t say. I would love to know.

I can show you how the proof works. Start with <a class="act" href="#hw-lamps" data-go='{"kind":"box","lamps":"pair"}'>two lamps shining straight at each other</a>, with the solid in between. Aim them almost anywhere, and together they light everything except a thin closed line where the light just grazes the surface. It runs around the solid where day meets night, and its shadow is the outline on the wall. Call it the rim.

That leaves six lamps for the rim. How much of it can one lamp take care of? For that you need the right ruler. Measure each step against the solid itself: the longest line you can fit inside in that direction counts as 2, half of it counts as 1.

<figure class="fig wide quiet hw" id="hw-reach">
  <div class="hw-body"></div>
  <figcaption>Drag the ends of the blue arc. Tap a piece of it to see what it is measured against. The grey copy is the one the lemma gives, computed exactly. Past 2 the guarantee ends, though for some arcs a smaller copy may still exist.</figcaption>
</figure>

On this ruler the answer is clean. <a class="act" href="#hw-reach" data-go='{"kind":"stone","long":1.6,"a":0.4}'>Any arc shorter than 2</a> fits inside one smaller copy, however lopsided the solid is, and so one lamp lights all of it.

Here is why. Take <a class="act" href="#hw-reach" data-go='{"kind":"stone","long":1.6,"a":0.4,"step":0}'>one straight step</a>. If it is 30% of the longest line inside, a copy at 30% can hold it. The next step is, say, 20%, and a copy at 20% holds that. Now slide one copy along every point of the other. Together they sweep out exactly one copy at 50%, and in the right place it holds both steps. So the fractions add up. As long as they stay below 100%, one smaller copy holds the whole arc. A <a class="act" href="#hw-reach" data-go='{"kind":"square","a":0,"long":2}'>full side of a square</a> measures exactly 2, and no smaller square holds it.

So here is the whole budget. Two lamps for the bulk. Six for the rim, each good for a stretch just under 2. If the rim is shorter than 12, eight lamps are enough.

<figure class="fig wide quiet hw" id="hw-rim">
  <div class="hw-body"></div>
  <figcaption>Turn the solid, or drag a lamp, and watch its rim change. The bar is the rim pulled straight. White faces look towards the first lamp, grey ones towards the second. In step 4 the page searches for a size that suits all eight copies, then checks every patch of the surface. A smaller size may exist.</figcaption>
</figure>

Take <a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":0}'>the pebble</a>, which is short of 12 from nearly every side. Now <a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":1}'>cut its rim into six equal arcs</a>, <a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":2}'>give each arc its lamp</a>, and <a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":3}'>trade the eight lamps for eight copies</a>. No blue is left, so nothing is bare.

Then try <a class="act" href="#hw-rim" data-go='{"kind":"box","phase":0}'>the box</a>. Turn it as you like, the bar stays at 12. Six arcs of exactly 2 are a hair too long, and <a class="act" href="#hw-rim" data-go='{"kind":"box","phase":2}'>corners stay dark</a>. The method fails on the one shape anybody could do by hand.

## Nothing to spare

Why should every other solid have a rim shorter than 12? You don’t have to find the good direction. You only have to know the average.

An edge of a solid is on the rim when one of its two faces looks towards the lamp and the other looks away. The sharper the edge, the more directions do that. Add up length times sharpness over all edges and you have the average rim over all possible aims, a rule that goes back to Cauchy. If the average is below 12, some aim is below 12 too.

<figure class="fig wide quiet hw" id="hw-aims">
  <div class="hw-body"></div>
  <figcaption>The disc is a map of all lamp directions, with equal areas for equal shares. Orange is a rim of 12 or more, blue is shorter, and white lines are directions that graze a face. The average is exact. The bars count the random aims tried so far.</figcaption>
</figure>

For <a class="act" href="#hw-aims" data-go='{"kind":"chip","t":0}'>the box</a> the map is one flat orange: 12 everywhere. <a class="act" href="#hw-aims" data-go='{"kind":"chip","t":0.05}'>Chip off a tiny corner</a> and blue appears. About 59% of all aims now miss a little of the rim, and the average dips under 12. <a class="act" href="#hw-aims" data-go='{"kind":"chip","t":1}'>Cut deeper</a> and it drops further.

But why can’t some odd solid average more than 12? Here the proof plays an old trick: it stretches the solid first, which doesn’t change how many copies you need. Fritz John found in 1948 that there is a best stretch, one that makes a shape as round as it can be. Apply it to the shape of the ruler itself, the one made of all steps that measure 1 or less. Afterwards a ball of radius 1 just fits inside that shape.

Now three facts click together. No step measures longer on the solid’s ruler than on an ordinary one. On an ordinary ruler the average rim of a flat-faced solid is four times its average width. And a shape that hugs its ball like this has an average width of at most 3, which only the cube reaches. Four times three is twelve.

So every solid either has an aim with a short rim, or it is a box, and a box we can do by hand: one copy for each corner. The paper says its ingredients "fit together with no slack".

So why doesn’t this run into the same trouble as the rounded square? The proof computes the average for solids with flat faces, then takes a limit to reach the curved ones. This time it tracks the length of the rim. The limiting curve can get shorter, but it can’t get longer. That’s exactly the direction we need.

Almost everything here is old: the lamps are from 1960, the stretch from 1948. In 2024 [three specialists](https://arxiv.org/abs/2404.00547), Prymak among them, used John’s stretch and average widths on this same problem in other dimensions. The tools lay on the bench. What was new was to follow the rim.

## Who checked it

A second system built on the same model wrote the proof out in Lean, a language in which a computer checks every step. The version from 27 November comes with about 15,000 lines of it. The authors say they verified the mathematics themselves, and that "real effort and time were spent on clarifying and improving the writeup generated by the AI."

Žužić announced it on X as ["The 70-year-old 3D Hadwiger conjecture is solved!"](https://officechai.com/ai/google-researchers-use-gemini-4-solver-to-produce-6-page-proof-of-70-year-old-hadwiger-conjecture/) John D. Cook [wrote](https://www.johndcook.com/blog/2026/11/25/hadwiger-covering/) that it was the first major theorem proved with a Google model that he had noticed. Hacker News [barely looked up](https://news.ycombinator.com/item?id=50706924). I found no referee report yet, and no public verdict from the people who held the earlier records.

It wasn’t the first AI at this bench either. In September Yegor Gorodzha in Zurich proved [the version with dimmers](https://arxiv.org/abs/2609.23913), where lamps may burn at half strength and only <a class="act" href="#hw-years" data-go='{"i":9}'>the total brightness</a> counts. His footnote says the main argument was "found in conversation with OpenAI’s GPT-6 Pro." He links the whole conversation, and says the result turned up on the way to a different goal. That is the kind of record I miss in the Google paper. His theorem works in every dimension, but dimmed lamps don’t add up to eight real ones.

## Is the box alone?

The guess of 1960 had two halves, and only one is proved. Does anything except a box really need all eight? Nobody knows. Eleven days after the paper, Senlin Wu [took a first bite](https://arxiv.org/abs/2612.08811). Suppose five points of a solid are spread so that each pair sits on two parallel walls with the solid squeezed between them. Then either it is a box, straight or leaning, or seven lamps will do. A <a class="act" href="#hw-lamps" data-go='{"kind":"corner","lamps":"few"}'>box with one corner gone</a> needs exactly seven. A rival to the box, if there is one, has at most four such points.

In four dimensions the guess is sixteen, and this proof doesn’t get there. The edge of a shadow is a curve only in our world. One dimension up it is a surface, and a surface can’t be cut into arcs.

I like that the box, the plainest solid of all, is the one that uses up every last bit of the budget. Levi’s square had already said so.

<details class="hw-methods" markdown="1">
<summary>For the record</summary>

**The theorem.** Let $$K\subset\mathbb{R}^3$$ be compact and convex with nonempty interior. There are $$\lambda\in(0,1)$$ and vectors $$v_1,\dots,v_8$$ with $$K\subseteq\bigcup_{i=1}^{8}(\lambda K+v_i)$$. The theorem gives no value for $$\lambda$$. A compactness argument shows that a single $$\lambda$$ below 1 works for every such solid, but the paper doesn’t say how far below. Copies are not turned or mirrored.

**The ruler.** Put $$\Delta=\tfrac12(K-K)$$ and measure steps in the norm with unit ball $$\Delta$$. An arc of length $$2\zeta$$ lies in a translate of $$\zeta K$$. In John’s position $$\Delta$$ contains the unit ball, so the average rim is at most four times the mean width of $$\Delta$$, which is at most 3, with equality only for a cube. If $$\Delta$$ is a parallelepiped, so is $$K$$.

**The two opposite lamps.** Aimed parallel to a face or an edge they can leave more than a line dark. Such aims have measure zero, by a theorem of Ewald, Larman and Rogers from 1970, so the proof can skip them.

**Status on 24 December 2026.** The preprint is at its third version, which I followed. I found no peer review. A text search of the Lean files finds the placeholder for a missing proof only in the file that states the challenge, where it belongs, and none in the proof itself. I haven’t compiled them, and [a public table of constants](https://teorth.github.io/optimizationproblems/constants/39a.html) that lists the result says it hasn’t replayed them either. MathWorld [says](https://mathworld.wolfram.com/HadwigerCoveringConjecture.html) the authors "reported a proof".

**What I haven’t read.** The papers of Levi, Hadwiger, Boltyanski, Gohberg and Markus, and Lassak I know from later papers, mainly the [survey by Bezdek and Khan](https://arxiv.org/abs/1602.06040). The post on X I know from press quotes.

**Not the same thing.** Hadwiger’s conjecture about colouring graphs is a different problem.

**The figures.** The solids in the last two 3D figures are already stretched to John’s position. My code for rims, arcs and lamps is tested against known values and random aims. Sizes of copies come from a search, so smaller ones may exist, but each is checked: the page splits the surface into triangles until every one lies inside a single copy. The smallest numbers of lamps come from a search that agrees with the known results for the box and the box without a corner.
</details>
