---
layout: post
title: "The most a crossroads in an empty field can save"
series: proofs
summary: "A phone-bill trick, a guess from 1968, a proof that came apart, and five manuscripts in four days."
description: >-
  Adding a stop where nobody lives can shorten a road network, but never by more than 13.4%. The story of the
  Gilbert–Pollak conjecture and its AI-assisted proofs, with seven figures to play with.
tags: [mathematics, geometry, ai, proofs]
image: /assets/social/finding-the-shortest-road-between-towns.png
date: 2026-12-24 13:00:00 -0500
excerpt: >-
  Customers of the old phone company found that an office with nobody in it could make the bill smaller. How much
  smaller? Two mathematicians guessed the answer in 1968. Proofs arrived this month, found by AI systems or with their help.
links:
  - title: Zeng's paper
    url: https://arxiv.org/abs/2612.29841
  - title: Bardamov's paper
    url: https://arxiv.org/abs/2612.20640
  - title: A history of the problem
    url: https://mathweb.ucsd.edu/~ronspubs/14_02_Steiner.pdf
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-steiner.css
scripts:
  - /assets/js/proof-steiner-core.js
  - /assets/js/proof-steiner-stage.js
  - /assets/js/proof-steiner.js
---

How could adding an office cut a company’s phone bill?

If your company rented private phone lines in the old Bell System, the bill could depend on the shortest set of links between your offices. Doug McIlroy of Bell Labs recalled that customers found "they could beat the system by [inventing offices in the middle of Tennessee](https://research.swtch.com/bell-labs) that had nothing to do with their business."

Imagine you have three offices. I’ve added an empty one to the map. Drag the empty office around and see how low you can get the bill.

<figure class="fig wide quiet st" id="st-phone">
  <div class="st-body"></div>
  <figcaption>The grey lines are the shortest links joining the three offices directly. The blue lines go through the empty office. Anywhere in the shaded area, an empty office lowers the bill. Point at a line, here or in the figures below, to read its length.</figcaption>
</figure>

With equal sides, <a class="act" href="#st-phone" data-go='{"shape":"equal","at":"best"}'>the best spot</a> saves 13.4%. With <a class="act" href="#st-phone" data-go='{"shape":"cities","at":"best"}'>a triangle shaped like Atlanta, Chicago and New York</a>, 1,300 miles of line become 1,176. And if one corner is <a class="act" href="#st-phone" data-go='{"shape":"wide"}'>120° or wider</a>, no empty office helps at all.

When an empty office does help, you can recognise the best spot by the angles. Three roads meet there, each 120° from the next. That holds at every crossroads of every shortest network. If two roads met at a sharper angle, you could slide the junction a little way between them and save some length. We’ll need that angle again when we fold the map.

Now take any number of towns, and as many crossroads in empty fields as you like. How much can you save? For 58 years the best guess was that the three offices already give the biggest possible percentage saving. This December several people posted proofs, and say that AI systems found the argument or helped with it.

## Asking a soap film

Fermat asked about three points around 1643. The question for many towns is [first known from 1811](https://mathweb.ucsd.edu/~ronspubs/14_02_Steiner.pdf), when Joseph Gergonne wanted cities joined by "a system of canals whose total length is as small as possible". In 1836 Gauss told a friend he had "on occasion considered the railroad connection between Harburg, Bremen, Hannover and Braunschweig". People kept forgetting the problem and finding it again.

It became famous in 1941 through *What is Mathematics?* by Richard Courant and Herbert Robbins. They named it after Jakob Steiner, who had only touched the case of three points, and they showed a lovely way to attack it. Stand pegs between two glass plates and dip them in soap water. The film pulls itself as short as it can.

<figure class="fig wide quiet st" id="st-soap">
  <div class="st-body"></div>
  <figcaption>An ideal film between four pegs, seen from above. Drag any peg to change the frame. The dashed line is the shorter shape, once there is one. The lengths and the moment it snaps are exact.</figcaption>
</figure>

But the film only feels its surroundings. <a class="act" href="#st-soap" data-go='{"from":1,"ratio":1.45}'>Stretch the frame</a> and it hangs on to its old shape, even after another has become shorter. <a class="act" href="#st-soap" data-go='{"from":1.45,"ratio":1.86}'>Keep going</a> and it snaps. Marshall Bern and Ron Graham once showed [a soap map of 29 North American cities](https://mathweb.ucsd.edu/~ronspubs/89_01_shortest_network.pdf) in *Scientific American*, and warned that a film gives "a short network, but not necessarily the shortest one". Finding the shortest network is what computer scientists call NP-hard: nobody knows a method that stays fast as towns are added.

## A guess from Bell Labs

In 1968 Edgar Gilbert and Henry Pollak of Bell Labs asked something humbler. Forget finding the best network. Compare its length S with the length M of the shortest links between towns only. How small can S ÷ M get? They guessed

<div class="st-formula">$$\frac{S}{M}\ \ge\ \frac{\sqrt3}{2}\approx 0.8660,$$</div>

which is the 13.4% again. Try to beat them.

<figure class="fig wide quiet st" id="st-hunt">
  <div class="st-body"></div>
  <figcaption>Grey: town to town, length M. Blue: the shortest network, length S. The line below shows S ÷ M, with the part that had been ruled out shaded. Both networks are computed exactly, for 3 to 6 towns.</figcaption>
</figure>

A <a class="act" href="#st-hunt" data-go='{"set":"square"}'>square</a> saves 8.9% and a <a class="act" href="#st-hunt" data-go='{"set":"hexagon"}'>regular hexagon</a> nothing. A <a class="act" href="#st-hunt" data-go='{"set":"zigzag"}'>zigzag of five towns</a> ties the triangle exactly. <a class="act" href="#st-hunt" data-go='{"roll":true}'>Let the computer nudge the towns downhill</a> and it often lands on the same number.

Seeing no counterexample is not a proof, though. What people could prove crept up: <a class="act" href="#st-hunt" data-go='{"year":0}'>0.5</a> by 1968, <a class="act" href="#st-hunt" data-go='{"year":2}'>0.743</a> ten years later, <a class="act" href="#st-hunt" data-go='{"year":4}'>0.824</a> in 1985, by Fan Chung and Ron Graham. Then the general bound stood still for four decades.

## Solved, for a while

One reason may be that the problem was thought to be solved. In 1990 Ding-Zhu Du and Frank Hwang announced [a proof](https://pmc.ncbi.nlm.nih.gov/articles/PMC55186/), and it made the *New York Times*. Their idea was fresh. Wrap a region around the network, allow only links that stay inside it, slide the towns around, and watch the lengths.

For that to work, the length has to change smoothly. Pull town p down to the crossroads and watch the grey links.

<figure class="fig wide quiet st" id="st-jump">
  <div class="st-body"></div>
  <figcaption>My own small example, in the spirit of one by Ivanov and Tuzhilin. The blue roads all meet at 120°, but they are not the shortest network for these four towns. What breaks here is the definition of the region. The conjecture itself is in no danger.</figcaption>
</figure>

<a class="act" href="#st-jump" data-go='{"t":0,"keep":false}'>At the moment of contact</a> the network splits into two pieces. If each piece brings its own region, a link that was allowed a moment ago is suddenly forbidden, and the length jumps. You can <a class="act" href="#st-jump" data-go='{"t":0,"keep":true}'>keep the last region</a> instead. Then the jump is gone, but for other networks the region no longer contains the regions of its pieces, which the proof also needs. Alexandr Ivanov and Alexey Tuzhilin called their note about this [*Catch-22*](https://arxiv.org/abs/1402.6079).

The doubts had started in the 1990s, with criticism in Chinese by Minyi Yue. In 2019 Ron Graham raised it at a conference. In [the article based on that talk](https://mathweb.ucsd.edu/~ronspubs/20_02_favorite.pdf) he wrote that "several experts have now concluded" that the proof was incomplete, and he offered $1,000 for a real one. The conjecture was open again. Gaps like these are ordinary in hard mathematics; it just took a long time for everyone to hear about this one.

Graham died in 2020. Henry Pollak died [this July, aged 98](https://dimacs.rutgers.edu/news/news-details/henry-pollak-memories). By then the old bound had begun to move. In January a team with Yisi Ke as first author let language models propose lemmas and reached [0.8559](https://arxiv.org/abs/2601.22365), for "just a few hundred dollars" of model calls. In November it reached 0.8564.

## Four days in December

Then, within four days, five manuscripts.

<ol class="st-days">
  <li><b>12 December</b><strong>Jialin He</strong><span>Shanghai</span><p>Puts <a href="https://github.com/jeffreyhe2048/gilbert-pollak-conjecture">a 12-page proof</a> on GitHub. ChatGPT and Claude helped to “prepare, revise and review the manuscript”.</p></li>
  <li><b>13 December</b><strong>Ilia Bardamov</strong><span>Moscow</span><p>Posts <a href="https://arxiv.org/abs/2612.20640">a proof on arXiv</a>, finished the day before: “OpenAI’s Codex found the proof after exploratory work with ChatGPT.”</p></li>
  <li><b>13 December</b><strong>Ji Zeng</strong><span>Budapest</span><p>Posts <a href="https://hexagonmath.org/2612.01790v1">an AI-written proof</a> labelled “Human understanding: no parts”, and a promise: “I will de-slop this and post on arxiv later.”</p></li>
  <li><b>13 December</b><strong>An unnamed project</strong><span>GitHub</span><p>Releases <a href="https://github.com/cxd000369-a11y/gilbert-pollak-formal-proof">a manuscript and a machine-checked proof</a>, and “makes no claim of academic priority”.</p></li>
  <li><b>15 December</b><strong>Yisi Ke</strong><span>GitHub</span><p>The first author of January’s 0.8559 posts <a href="https://github.com/keyisi2006/gilbert-pollak">a slightly stronger inequality</a>. Codex was used in developing the argument.</p></li>
</ol>

By coincidence, 13 December would have been [Pollak's 99th birthday](https://en.wikipedia.org/wiki/Henry_O._Pollak).

Five days later Zeng kept his promise. [His arXiv version](https://arxiv.org/abs/2612.29841) says "The proof was found by ChatGPT-6.3 Astra", and that he "interpreted the proof and wrote this version mostly in their own words". I like that version a lot, because every step of it can be drawn.

## Turn the map into a roof {#fold-the-map}

The trouble with crossroads is that you can't just delete them. They are what holds the network together. Zeng's proof gets rid of them without losing track of the length.

Print the network on a stretchy cloth. Push the roads up from below until each one is a ridge between two flat slopes, and make all ridges equally sharp. Sharpness here means how much the slope changes as you step across. Because roads meet at 120°, the slopes always close up around a crossroads, with no gap and no overlap.

<figure class="fig wide quiet st" id="st-fold">
  <div class="st-body"></div>
  <figcaption>Drag sideways to turn the roof, or move a town and watch the creases change. A thicker crease is a sharper one. Both shapes come from the proof's formulas, turned upside down and drawn a bit flatter than they are. Paper would have to be cut to do this, and a real cloth would curve. The proof needs flat panels.</figcaption>
</figure>

<a class="act" href="#st-fold" data-go='{"way":1}'>Now you have a roof.</a> Multiply the length of each ridge by its sharpness, which we set to 1, and add up. You get the length of the roads.

Next, pull out the posts under the crossroads and <a class="act" href="#st-fold" data-go='{"way":2}'>let the cloth drop</a> until it is taut over the towns alone. The crossroads vanish. Every crease now runs straight from one town to another, some sharp, some faint. Add up length times sharpness again: <a class="act" href="#st-fold" data-go='{"towns":"six","way":2}'>the same total</a>.

That is no accident. Think of each crease as a string that pulls on its two ends, as hard as it is sharp. At a crossroads the three pulls are equal and 120° apart, so they cancel. Only the pulls on the towns are left, and dropping the cloth doesn't change those. The total depends on nothing but where the towns are and how each one is pulled, so it can't change either. All the length has moved onto links between towns, which is where we wanted it.

## Let marbles choose

There are now too many links, though. A few must go, and no town may be cut off.

Look at how each panel tilts, and put a marble on a board to mark that tilt. Since the ridges are equally sharp and run in only three directions, the marbles of the outer panels sit exactly in the holes of a triangular peg board. The marbles for the inner panels sit between the holes.

Let each loose marble drop at random into a nearby hole. The closer the hole, the likelier it is to catch the marble. If the marbles on both sides of a link land in the same hole, throw the link away.

<figure class="fig wide quiet st" id="st-dice">
  <div class="st-body"></div>
  <figcaption>Each panel carries the letter of its hole. The same letter on both sides of a link means the link goes. Point at a marble or a hole to see its panels. The cap for the average is 2/√3 times the length of the roads.</figcaption>
</figure>

There is one more rule. Neighbouring marbles are tied together: each copies its neighbour as often as its own odds allow. A faint crease separates two almost equal tilts, so its two marbles nearly always agree and it rarely survives. A sharp one usually does. The spacing of the holes then puts a cap on it all: on average, what you keep is at most $$2/\sqrt3$$ times the length of the roads. <a class="act" href="#st-dice" data-go='{"mode":"fair","roll":100}'>Roll a hundred times</a> and look at the average.

The surprise is that the towns always stay joined. That isn't automatic. <a class="act" href="#st-dice" data-go='{"mode":"coins","towns":"four","roll":100}'>Toss a separate coin for each link</a>, with the very same odds, and with these four towns it goes wrong about one time in four. With marbles, two panels in the same hole can never form a corridor that cuts the map in two. Zeng's first draft calls proving that the main difficulty.

And then we are done. If the average is at most $$2/\sqrt3$$ times S, some roll is at most that long. It joins all the towns, so M is no longer than it either. Turn the inequality around and you have Gilbert and Pollak's guess.

## The other idea, in jars

Bardamov's proof goes a different way. Suppose the guess is wrong, and take the smallest, worst counterexample. He shows that it would have no freedom left to move: all its links would have the same length, and its towns would sit on a triangular grid. On such a grid there is a neat argument against it.

Stand a jar at each grid point. As a pen draws the network, each jar fills according to the closest the pen has ever come. It never empties, and it is full when the pen reaches it.

<figure class="fig wide quiet st" id="st-jars">
  <div class="st-body"></div>
  <figcaption>Drag the pen to draw. Going back over old ink is free. Ink is blue where it pours almost as fast as possible. The level in each jar is a "tent": 1 at its own point, 0 at every other, straight in between.</figcaption>
</figure>

<a class="act" href="#st-jars" data-go='{"towns":"three","way":"links"}'>Drawing from town to town</a> pours one jar per unit of ink. The fastest any pen can pour is $$2/\sqrt3\approx1.155$$, and that is exactly what the 120° roads do: <a class="act" href="#st-jars" data-go='{"towns":"three","way":"roads"}'>straight up the line</a>. With <a class="act" href="#st-jars" data-go='{"towns":"five","way":"roads"}'>five towns in a zigzag</a> it works again. So filling n jars, when the first starts full, takes at least $$\tfrac{\sqrt3}{2}(n-1)$$ of ink. Links between towns take n − 1. No counterexample.

One thing I noticed while drawing these: both proofs end on a triangular grid and the number $$2/\sqrt3$$. In one the grid is on the map. In the other it is on the peg board.

## Who has checked it

A computer has, in several versions. Bardamov, Zeng, Ke and the unnamed project all wrote their proofs in Lean, a language in which a small program checks every step. But they checked their own work. By 24 December I had found no referee report and no public word from an outside expert who had read a proof. Zeng's own Lean page says that "independent reproduction and mathematical review [remain valuable](https://github.com/ji-zeng/gilbert-pollak-lean)." After 1990, waiting a little seems wise.

In three dimensions the best possible ratio is conjectured to be about 0.7842, and nobody has proved it. Graham offered $500 for that one.

To cut your phone bill you’d still have to find a good network. The bound tells you how much you can hope to save. The empty office is worth at most 13.4%. Bern and Graham put the usual saving at 3 to 4 percent.

<details class="methods" markdown="1">
<summary>For the record</summary>

**The theorem.** For a finite set P of at least two points in the plane, let M(P) be the length of a minimum spanning tree and S(P) the length of a Steiner minimum tree. Then $$S(P)\ge\frac{\sqrt3}{2}\,M(P)$$. The unit equilateral triangle has M = 2 and S = √3, so the constant can't be raised. He and Ke each characterise equality in their preprints: the links of some minimum spanning tree can be paired into pairs that are two sides of an equilateral triangle.

**Status on 24 December 2026.** Two arXiv preprints, both first versions, and at least three more public manuscripts. None is refereed as far as I could find. Zeng's Lean proof follows his earlier text, so it certifies the theorem and not every line of the arXiv paper. I did not run the Lean files myself. Neither Zeng's nor Bardamov's paper gives prompts, running time or cost, and I make no claim about who was first.

**The phone bills.** McIlroy and [Graham](https://mathweb.ucsd.edu/~ronspubs/20_02_favorite.pdf) both tell the story from memory. Pollak's own account, as retold in the history paper, says customers could in theory have done it. The three-city example is my illustration, treating great-circle distances as a flat triangle. The bills are not documented as the reason for the conjecture.

**The 1990 proof.** I could not open the original papers, and describe them through Ivanov and Tuzhilin's note. There were two gaps: continuity, and the reduction to networks in one piece. Yue's criticism is known to me only through later accounts. Small cases had independent proofs, up to eight towns by 2014.

**What the figures skip.** If a town has more than one road, Zeng's proof first cuts the network there and handles each piece alone; the links of the pieces then join into one network for all the towns. In general the panels of the fold can overlap and must be treated as an abstract surface. Bardamov's proof also allows stops along links and needs a long argument to reach the grid; only its last step is shown. In my tests every one of 16,000 marble rolls on 400 random networks stayed joined, which is a check of my code and no proof.

**Older bounds.** 0.5 (E. F. Moore, by 1968), 0.5774 (Graham and Hwang, 1976), 0.7431 (Chung and Hwang, 1978), 0.8 (Du and Hwang, 1983), 0.8242 (Chung and Graham, 1985), 0.8559 (Ke and others, 2026), [0.8564](https://hexagonmath.org/2611.00379v2) (Tomar, 2026).
</details>
