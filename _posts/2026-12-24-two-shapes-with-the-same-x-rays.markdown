---
layout: post
title: "Two shapes with the same X-rays"
series: proofs
summary: "A crate you cannot see into, two perfect X-ray pictures, and a question from 1961 that an AI model answered by bouncing a point."
description: >-
  In 1961 Preston Hammer asked how many X-ray pictures pin down a shape. One stubborn two-lamp case stayed open until an AI model found two shapes that two lamps cannot tell apart. Try it by hand.
tags: [mathematics, geometry, ai, dynamical-systems]
image: /assets/social/two-shapes-with-the-same-x-rays.png
date: 2026-12-24 13:10:00 -0500
excerpt: >-
  One of two shapes is in the crate. You get two perfect X-ray pictures and one guess. It took until 2026, and an AI model, to show why nobody can do better than a coin.
links:
  - title: The proof
    url: https://github.com/Tencent-Hunyuan/Hyra-results/blob/main/AI4Science/Results%20of%20benchmark%20HYM140/52%20open%20mathematical%20problems%20solved%20by%20Hy4/HYM032/Solution.md
  - title: The transcripts
    url: https://github.com/Tencent-Hunyuan/Hyra-results/releases/tag/hym140-hy4-trajectories
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-xray.css
scripts:
  - /assets/js/proof-xray-core.js
  - /assets/js/proof-xray.js
---

There is a crate on the floor, and one of two shapes is inside it. You get two X-ray pictures, as sharp as you like, and then you have to say which.

<figure class="fig wide quiet xr" id="xr-crate">
  <div class="xr-body"></div>
  <figcaption>Each X-ray is a line: how much shape every beam went through, from the leftmost beam to the rightmost. Point at one to move its beam. The lines are worked out from the shapes.</figcaption>
</figure>

If you got it right, that was luck. <a class="act" href="#xr-crate" data-go='{"open":1}'>Open the crate</a>, then <a class="act" href="#xr-crate" data-go='{"open":1,"swap":1}'>put the other shape in</a>. The X-rays do not move. The egg and the drop differ over about a third of the space they cover. Still, every single beam, from either lamp, passes through the same length of one as of the other, as closely as a computer can draw it.

Until a few weeks ago nobody knew whether two such shapes could exist. The question is from 1961. The answer turned up on 1 December 2026 in a folder on GitHub, and an AI model had worked it out. I wanted to understand it well enough to hold it in my hands, so this page lets you do that. Lay a finger on an X-ray, or move the mouse over it, and you see the beam behind that spot, here and wherever an X-ray is drawn below.

## A hole in a solid

At a meeting on convex shapes in 1961, the mathematician [Preston Hammer](https://mumble.net/~jar/hammer/biography.html) [asked a question](https://data.math.au.dk/publications/thiele/2006/imf-thiele-2006-13.pdf) that began: “Suppose there is a convex hole in an otherwise homogeneous solid”. Convex means no dents: a straight line goes in once and comes out once. He imagined pictures so sharp that the darkness at each point tells you the length of the beam inside the hole. “(No diffusion, please.)” Then: “How many pictures must be taken to permit exact reconstruction of the body”?

A cousin of this question was already sitting in a hospital. In Cape Town in 1955 the physicist at Groote Schuur Hospital resigned, the law said a physicist had to look after the isotopes, and Allan Cormack was the only nuclear physicist in town. He worked out how to map the inside of a body from the outside and published it in 1963 and 1964. [“There was virtually no response,”](https://www.nobelprize.org/uploads/2018/06/cormack-lecture.pdf) he said later. His most interesting reprint request came from a Swiss avalanche centre. In 1979 he shared the Nobel Prize in medicine for it. Hospital scanners take a great many views. Hammer wanted to know how few would do.

He asked it twice, once for parallel beams and once for a lamp whose beams fan out. Take the parallel kind first. Surely if you take enough pictures, you win?

<figure class="fig wide quiet xr" id="xr-parallel">
  <div class="xr-body"></div>
  <figcaption>An orange polygon and a blue copy, turned by half a step, crossed by parallel beams. Drag the handle on the circle to turn the beams. Exact for every number of corners.</figcaption>
</figure>

With five corners there are <a class="act" href="#xr-parallel" data-go='{"n":5}'>five directions</a> where the X-rays agree. With twelve corners <a class="act" href="#xr-parallel" data-go='{"n":12,"all":1}'>there are twelve</a>. You can be fooled as often as you like, if you stand in the wrong places. In 1980 Richard Gardner and Peter McMullen [closed this half](https://academic.oup.com/jlms/article-abstract/s2-21/1/171/927017): no three directions are ever enough, but some sets of four always are. What matters is where you stand.

## What one lamp cannot see

Lamps are harder, and the reason is easy to feel. An X-ray tells you how much shape a beam met. It says nothing about where along the beam it met it.

<figure class="fig wide quiet xr" id="xr-slide">
  <div class="xr-body"></div>
  <figcaption>A round shape (orange, dashed) and what you make of it (blue). A handle slides the part of the shape on its beam; the beams in between follow smoothly. Grey between the lines is what an X-ray would notice.</figcaption>
</figure>

<a class="act" href="#xr-slide" data-go='{"off":[-0.07,-0.04,-0.01,0.03,0.07]}'>Push the beams around</a> as much as you want: lamp 1 never notices. Lamp 2 stands somewhere else, so it does. To fool both, your slide along lamp 1’s beams would have to look, from lamp 2, like a slide along *its* beams.

In 1983 Kenneth Falconer and, separately, Gardner [showed](https://sites.science.oregonstate.edu/math_reu/proceedings/REU_Proceedings/Proceedings2002/2002DF.pdf) that this is impossible when the straight line through the two lamps cuts the shape. Falconer named one of his papers after his tool, the stable manifold theorem, which is about moving points that rush in and fly out. Remember that. In 1986 Aljoša Volčič showed that three lamps, not in a line, always settle it. One two-lamp case would not close.

<ol class="xr-cases">
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path d="M42 8L68 96M52 8L78 96M62 8L88 96M72 8L98 96M82 8L108 96M92 8L118 96M8 42L152 28M8 51L152 37M8 60L152 46M8 69L152 55"/><ellipse cx="80" cy="52" rx="19" ry="15"/></svg><small>1980</small><b>Parallel beams</b><span>Four well-chosen directions are enough. Three never are.</span></li>
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path stroke-dasharray="3 4" d="M6 52H154"/><path d="M16 52L150 22M16 52L150 82M144 52L10 22M144 52L10 82"/><ellipse cx="80" cy="52" rx="19" ry="15"/><circle cx="16" cy="52" r="3.4"/><circle cx="144" cy="52" r="3.4"/></svg><small>1983</small><b>The lamps’ line cuts the shape</b><span>Two lamps are enough.</span></li>
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path d="M18 92L104 14M18 92L132 30M142 92L56 14M142 92L28 30M80 12L62 92M80 12L98 92"/><ellipse cx="80" cy="50" rx="19" ry="15"/><circle cx="18" cy="92" r="3.4"/><circle cx="142" cy="92" r="3.4"/><circle cx="80" cy="12" r="3.4"/></svg><small>1986</small><b>Three lamps, not in a line</b><span>Always enough.</span></li>
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path stroke-dasharray="3 4" d="M6 90H154"/><path d="M22 90L100 8M22 90L126 14M138 90L60 8M138 90L34 14"/><path class="a" d="M69 57C62 47 68 30 82 25C94 22 99 32 95 45C91 58 78 66 69 57Z"/><path class="b" d="M75 65C67 55 71 33 82 21C92 15 97 24 92 41C89 53 82 70 75 65Z"/><circle cx="22" cy="90" r="3.4"/><circle cx="138" cy="90" r="3.4"/></svg><small>Open until 2026</small><b>The line misses the shape</b><span>Are two lamps enough?</span></li>
</ol>

In 2002 a student named David Fithian wrote that “it is not known if there is any convex body that can be uniquely determined” by two lamps in that last case. A [thesis from Calabria](https://lisa.unical.it/server/api/core/bitstreams/65d30afb-dd49-406f-97e7-f1cc0763803a/content) called it “the major open problem in this part of geometric tomography.” In Gardner’s book on the subject it is Problem 5.1.

## Eight tries at once

On 12 November 2026 Tencent gave Problem 5.1 to its open-weight model Hy4, eight times over, with all eight starts inside seventeen minutes. The prompt said: “Partial progress does not count. Please try your best and make a breakthrough.” The [transcripts are public](https://github.com/Tencent-Hunyuan/Hyra-results/releases/tag/hym140-hy4-trajectories), so we can watch.

<ol class="xr-runs">
  <li class="won"><span>Run 1</span><i>solved, 3 h 58 min</i><u style="--s:0.0;--w:60.8"></u></li>
  <li><span>Run 2</span><i>gave up, 2 h 9 min</i><u style="--s:0.8;--w:32.8"></u></li>
  <li><span>Run 3</span><i>gave up, 2 h 35 min</i><u style="--s:1.9;--w:39.5"></u></li>
  <li><span>Run 4</span><i>gave up, 2 h 39 min</i><u style="--s:2.3;--w:40.5"></u></li>
  <li><span>Run 5</span><i>gave up, 3 h 45 min</i><u style="--s:3.1;--w:57.4"></u></li>
  <li><span>Run 6</span><i>gave up, 3 h 16 min</i><u style="--s:3.4;--w:50.0"></u></li>
  <li class="near"><span>Run 7</span><i>one question short, 6 h 16 min</i><u style="--s:3.7;--w:95.8"></u></li>
  <li><span>Run 8</span><i>gave up, 2 h 17 min</i><u style="--s:4.1;--w:35.0"></u></li>
</ol>

Seven runs gave up, and said so. A solution, wrote run 2, “cannot honestly be supplied by citing an existing theorem.” Run 1 turned the question round. Don’t start with a shape and ask which slides it allows. Pick two slides first, one for each lamp, and then hunt for a shape that suits them both.

Here is what “suits” means. Slide the orange shape along lamp 1’s beams and you get a blue one with the same X-ray 1. Slide the orange shape along lamp 2’s beams and you get a blue one with the same X-ray 2. If both slides land on the *same* blue shape, you have won. Put another way: go out along lamp 1, come back along lamp 2, and the orange shape must end up exactly where it was. So follow one point on that round trip, again and again.

<figure class="fig wide quiet xr" id="xr-bounce">
  <div class="xr-body"></div>
  <figcaption>One point, sent out by the first slide and back by undoing the second. Tap anywhere to start another. Both slides are the ones in the proof; the slider changes the strength of the second.</figcaption>
</figure>

This is my favourite part. <a class="act" href="#xr-bounce" data-go='{"d":0.5,"one":1}'>Drop one point</a> and leave it. It never settles and never leaves. Its orange landings draw one closed outline, its blue landings another, and those are the egg and the drop.

Why doesn’t it spiral in, or out? Think of a deck of cards. Push it sideways and it leans, but no card grows or shrinks. Each slide is a push like that. It keeps area, as long as you count area near the lamps as worth more. So a round trip can neither shrink a patch of points nor swell it, and nothing draws our point in or drives it out. Round it goes.

Not every pair of slides does this. <a class="act" href="#xr-bounce" data-go='{"d":-0.3}'>Point the second slide the other way</a> and everything flies off, the kind of motion Falconer’s tool was made for. Run 1 first tried <a class="act" href="#xr-bounce" data-go='{"d":2}'>strength 2</a>, where a round near the centre is exactly a quarter turn, and backed off. <a class="act" href="#xr-bounce" data-go='{"d":1}'>Strength 1</a> gives exactly a sixth. It settled on <a class="act" href="#xr-bounce" data-go='{"d":0.5}'>one half</a>, where a round near the centre is never an exact fraction of a turn.

## Two false dawns

A ring of dots is not yet a shape. Could you skip the ring? Near the centre the rings look like <a class="act" href="#xr-landing" data-go='{"from":"ellipse"}'>ellipses</a>, so I tried a real ellipse. At this size it is off by 16%. <a class="act" href="#xr-landing" data-go='{"from":"ellipse","r":0.03}'>Make it smaller</a> and the error shrinks along with it, but it never reaches zero.

Run 1 had already tried to skip the ring in its own way. Let the point land for ever and pull a tight band round all the landings. The round trip only moves landings to other landings, so surely the band stays put. “This is brilliant,” says its scratch text. A little later it takes that back. You can see why with <a class="act" href="#xr-landing" data-go='{"from":"nine"}'>nine special landings</a> that only trade places with each other. The nails are fine. But a slide bends the straight stretches of band between them, and X-ray 2 notices.

<figure class="fig wide quiet xr" id="xr-landing">
  <div class="xr-body"></div>
  <figcaption>A close-up: the orange shape slides along the beams of one lamp and becomes the blue one. The tinted crescents belong to only one of the two. Drag the blue handle to go back and forth.</figcaption>
</figure>

Of the three, only <a class="act" href="#xr-landing" data-go='{"from":"ring","way":1}'>the ring itself</a> works. Watch X-ray 2 on the way. It goes wrong, is worst halfway, and then comes all the way back. Then take <a class="act" href="#xr-landing" data-go='{"from":"ring","way":2}'>the other route</a>. Now X-ray 1 is the one that wobbles, and you arrive at the same drop.

## Why the ring is really there

Dots on a screen could have tiny gaps. To have a proof, you need a closed curve that maps exactly onto itself. This is where an old theorem walks in.

<figure class="fig wide quiet xr" id="xr-rhythm">
  <div class="xr-body"></div>
  <figcaption>One panel shows the landings of one point, seen through the lens in which the smallest rings are round. The graph shows how far each round turns, measured from the orbit itself; drag its handle. The dashed line is a first guess from the number 81/35, explained below. Broken rings are everywhere, and most of the breaks are far too thin to see.</figcaption>
</figure>

Each round turns the point by some part of a circle. Close to the centre that is 0.1150 of a turn, and it drops as you move out. Where it is <a class="act" href="#xr-rhythm" data-go='{"r":0.0845}'>exactly one ninth</a>, on average, every ninth landing comes back to the same neighbourhood. It gets nearly the same small push each time, the pushes add up, and the ring tears into nine islands. <a class="act" href="#xr-rhythm" data-go='{"r":0.06}'>A little further in</a> or <a class="act" href="#xr-rhythm" data-go='{"r":0.12}'>further out</a>, the ninth landings creep all the way round, the pushes cancel, and the ring survives. Go <a class="act" href="#xr-rhythm" data-go='{"r":0.134}'>further still</a> and you hit 2/19: nineteen islands.

Andrei Kolmogorov announced this in [a four-page note in 1954](https://arxiv.org/pdf/2402.00178), and Vladimir Arnold and Jürgen Moser worked it out over the next decade. It is called KAM after the three of them. Close to the centre a round trip is a plain turn plus a small error, and the closer you go, the smaller the error. KAM says that rings whose turning number stays well away from every simple fraction survive such an error, only slightly bent. It needs the turning speed to really change from ring to ring. Run 1 computed how fast it changes and got 81/35. Any number but zero would have done.

The rest is short. There are such rings as small as you like, the small ones look more and more like ellipses, and ellipses have no dents. So for a small enough ring, both shapes are convex, both X-rays agree, and the shapes differ. Neither ingredient was new. The old proof had used the tool for points that rush in and fly out. This case wanted the one for points that go round for ever. Run 1 even asks itself: “If nonuniqueness construct via KAM, why problem open?”

Run 7 deserves a word. It worked the longest, wrote down essentially the same machine, and proved that the places where two such shapes differ must pair up in closed cycles. It stopped at the last step: “I could not realize a finite cycle by a convex K, L while preserving both full X-ray records.” <a class="act" href="#xr-landing" data-go='{"from":"ring","t":1}'>Look at the egg on the drop</a>: four crescents, two orange and two blue. That is a cycle of four, the simplest one it allowed.

## A third lamp

Four days later another Tencent system, HyProver, claimed [a wider version](https://github.com/Tencent-Hunyuan/Hyra-results/tree/main/AI4Science/Results%20of%20benchmark%20HYM140/13%20more%20open%20mathematical%20problems%20solved%20by%20HyProve/HYM034). Wherever you put the two lamps, there is a pair that fools them, off to the side of the line through them, in any dimension from two up.

The step from flat to solid is a small one. Take the flat pair and give both shapes a thickness that grows in proportion to their distance from the line through the lamps, like a wedge. A beam from either lamp stays inside one tilted slice of that wedge, and in every slice it meets the flat pair again, stretched by the same amount for both. So two different solids leave the same two X-rays as well.

What ends the game is one more lamp.

<figure class="fig wide quiet xr" id="xr-third">
  <div class="xr-body"></div>
  <figcaption>The same egg and drop, with a third lamp you can drag anywhere. Grey between the lines is what gives the pair away.</figcaption>
</figure>

<a class="act" href="#xr-third" data-go='{"at":[0.5,0.2]}'>Put a third lamp between the two</a> and this pair is caught at once. <a class="act" href="#xr-third" data-go='{"at":[0.06,0.03]}'>Bring it close to lamp 1</a> and it learns much less. <a class="act" href="#xr-third" data-go='{"map":1}'>Try every place at once</a> and you see where it pays to stand: well away from the lamps you already have. Near lamp 2 there is a wide patch where a third lamp would learn very little, but only exactly at lamps 1 and 2 would it learn nothing.

## Who has checked it

First, a machine. Another AI model, GPT-6 Astra, graded all eight answers. For run 1 it recomputed 81/35 in exact fractions and accepted the proof, with four small slips that the published text corrects.

On 1 December Tencent [published it](https://github.com/Tencent-Hunyuan/Hyra-results), one of 52 problems credited to Hy4 and 13 more to HyProver. Next to the proof is a version for Lean, a program that checks proofs line by line, about 19,500 lines long. Its final statement says what it should. I have not run it, and I have not found anyone else’s report of doing so.

Then, people. Here I can say less. Tencent [says](https://www.heise.de/en/news/Tencent-says-its-open-AI-model-solved-52-math-problems-11553800.html) experts reviewed results as well, but I found no names for this one, and the German news site Heise wrote that “comprehensive independent confirmation is still lacking”. It also passes on Tencent’s own count: of all the proofs in this test that Hy4 called complete, 9.5% had errors or gaps. That is no mark against this one, but worth knowing. Gardner keeps a [running update](https://faculty.gardner.wwu.edu/Update%20Version%203_0.pdf) to his book. September’s version speaks of “A phase transition in 2026, when mathematics entered a different era with the widespread use of AI”. It mentions tentative solutions that Kaiwen Yang of Tencent had sent him for other problems. It came out before this one, and I found no comment from him since.

There is plenty left to want. The proof says pairs exist if they are small enough, without saying how small. Nobody has said which shapes have a double, or whether that is rare. A neighbour in the same chapter of the book, Problem 5.2, also about two X-ray sources, was still open in that update. Students found numbers that point to more doubles there, but Gardner writes that a look with ChatGPT in August “has somewhat undermined my opinion that counterexamples really exist.” And the crate is still there. <a class="act" href="#xr-crate" data-go='{"shoot":1}'>Have another go</a>. You now know everything there is to know about it, and it will not help.

<details class="methods" markdown="1">
<summary>For the record</summary>

**The statement.** There are two distinct points and two different planar convex bodies, both missing the whole line through the points, whose directed X-rays agree at both points in every direction. A directed X-ray at a point gives, for each ray from it, the length of the ray inside the body. This is an existence result. It says nothing against two lamps whose line cuts the body, against three lamps, or against hospital CT, which uses many views of a varying density.

**The machine.** Put the lamps at $$(0,0)$$ and $$(1,0)$$. With $$s=x/y$$ and $$q=y$$, the first slide is $$V(s,q)=(s,\,q-s)$$. With $$z=(x-1)/y$$, the second is $$H(z,q)=(z,\,q+\tfrac12(z+1))$$. A body is what we need if $$T=H^{-1}V$$ maps it to itself. Both slides keep $$ds\,dq$$, which is area weighted by $$1/y$$, so the four crescents have equal weighted areas, though not equal areas. At the fixed point $$(0,1)$$ the derivative of $$T$$ has determinant 1 and trace $$3/2$$, a rotation by $$\arccos(3/4)$$, about 41.4°. In the dial, the trace is $$2-D$$ for strength $$D$$. The rotation angle changes by $$\tfrac{81}{35}\lvert\zeta\rvert^2$$ in area-preserving coordinates $$\zeta$$. The proof takes invariant curves from Moser’s theorem and the turning numbers it needs from Baker’s theorem on logarithms.

**The pictures.** They are computed curves, not certified examples. The rings are 6,000 landings of one point joined up; both X-rays then agree to better than 1 part in 100,000 at the sizes used at rest. The theorem does not say that these particular sizes work. I drew the plane tilted and squashed, $$(x,y)\mapsto(x+y/2,\,0.56\,y)$$, so that the shapes stand between the lamps; a linear map stretches both shapes equally along each beam. The mismatch is the total difference between two X-rays divided by the total reading. The size slider skips the band of nine islands, where there is no ring to use. The nine nails are a point that comes back to itself after nine rounds. Run 1’s band went round endless landings; on a good ring that band is the ring itself. The dots of the last figure come from trying lamp 3 in about 440 places, with the flat pair of the other figures. Volčič’s theorem covers a third lamp off the line through the other two; for one on that line I only show that it tells this pair apart.

**Quotes from the runs** are a machine’s scratch text and final reports, shortened but not corrected; I wrote run 7’s formula as plain text. The numbering of the runs does not say who finished first: six had already stopped when run 1 finished, and run 7 went on.

**Sources.** I could not open Hammer’s printed page, Falconer’s, Gardner’s 1983 and Volčič’s papers, or Gardner’s book. Hammer’s words come from Gardner and Kiderlen’s paper, the 1983 and 1986 results from Fithian’s report. What I say about Falconer’s method leans on his title and on Marina Dicosta’s thesis.
</details>
