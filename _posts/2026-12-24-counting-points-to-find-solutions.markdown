---
layout: post
title: "Counting points to find solutions"
series: proofs
summary: "The Birch and Swinnerton-Dyer conjecture, from a guess made with a computer in 1958 to an 896-page proof found by one."
description: >-
  Two mathematicians and a computer guessed in the 1960s how many solutions an
  equation has. In December 2026 OpenAI posted a proof. Seven figures on what
  was guessed, what has been checked, and what is still open.
tags: [math, number-theory, elliptic-curves, openai, lean]
image: /assets/social/counting-points-to-find-solutions.png
date: 2026-12-24 13:50:00 -0500
excerpt: >-
  Two mathematicians and a computer guessed in the 1960s how many solutions an
  equation has, just by counting remainders. OpenAI has now posted a proof, 896
  pages long. Here is the story, and as much of the proof as I can explain.
links:
  - title: Paper (PDF)
    url: https://github.com/openai/math/blob/main/preprints/On-the-Birch-and-Swinnerton-Dyer-Conjecture-for-elliptic-curves-over-Q-December-19-2026/paper.pdf
  - title: Lean scope note
    url: https://github.com/openai/math/blob/main/lean/docs/386.md
  - title: Sutherland's check
    url: https://math.mit.edu/~drew/openai-bsd/
  - title: Official problem
    url: https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-bsd.css
scripts:
  - /assets/js/proof-bsd-core.js
  - /assets/js/proof-bsd.js
---

In 2008 Peter Swinnerton-Dyer was asked about the guess that made him famous, one he had made with a friend and an early computer. "[Computers will not help to solve it](https://mathshistory.st-andrews.ac.uk/Extras/Swinnerton-Dyer_interview/)," he said. He rather hoped nobody would solve it in his lifetime, "as I should have to try to understand the proof".

He died on 26 December 2018. On 19 December 2026, one week short of eight years later, OpenAI posted [a proof](https://github.com/openai/math/blob/main/preprints/On-the-Birch-and-Swinnerton-Dyer-Conjecture-for-elliptic-curves-over-Q-December-19-2026/paper.pdf). A computer found it. No one’s name appears as author on any of the 896 pages.

The guess was the Birch and Swinnerton-Dyer conjecture. I’ll start with a line you can draw yourself, follow the argument as far as I can, and tell you where I lose the thread.

## A line that finds solutions

Take the equation $$y^2 + y = x^3 - 7x + 6$$. Put in $$x = 0$$ and $$y = 2$$, and both sides are 6. So (0, 2) is a solution. Which other whole numbers or fractions work?

Here is an old trick. Draw a straight line through two solutions. It meets the curve once more, and the new point is a solution too. So is its mirror image.

<figure class="fig wide quiet bsd" id="bsd-line">
  <div class="bsd-body"></div>
  <figcaption>Pull either end of the line along the curve, or tap a dot. With both ends on one dot, the line just touches the curve there. Large dots are whole-number solutions, small ones fractions. All are exact.</figcaption>
</figure>

<a class="act" href="#bsd-line" data-go='{"seeds":1,"all":1}'>Start from one solution</a> and you find 1 of the 18, however long you draw. <a class="act" href="#bsd-line" data-go='{"seeds":2,"all":1}'>Start from two</a> and you get stuck at 6. <a class="act" href="#bsd-line" data-go='{"seeds":3,"all":1}'>Three</a> give you everything.

The number of independent starting solutions a curve needs is its **rank**. This curve has rank 3.

In 1922 [Louis Mordell](https://mathshistory.st-andrews.ac.uk/Biographies/Mordell/) proved that a finite number of starting solutions is always enough. His proof doesn't say how many. If you have found two, how would you know there isn't a third, with a thousand digits, that nobody has tried?

## Counting instead

Hunting for fractions is hard. Counting remainders is easy. Pick a prime number, say 5, and care only about remainders after dividing by 5. Try all 25 pairs, count the ones that work, add one for a point at infinity, and <a class="act" href="#bsd-product" data-go='{"curve":1,"grid":5}'>you get 10</a> for our curve. It is a job for a machine.

Swinnerton-Dyer had a machine because he had lost two jobs. By [his own account](https://mathshistory.st-andrews.ac.uk/Extras/Swinnerton-Dyer_interview/) he was passed over for posts in pure mathematics twice, once for Michael Atiyah and once for Christopher Zeeman, so he went to work at Cambridge's Computing Laboratory. [Bryan Birch](https://mathshistory.st-andrews.ac.uk/Biographies/Birch/) found him there on coming back from Princeton in 1958. Their hope was simple. If a curve has unusually many solutions modulo most primes, Birch later wrote, "[it will have a lot of rational points](https://people.mpim-bonn.mpg.de/zagier/files/doi/10.1515/9783111260440-014/BSD-conjecture.pdf)", which means solutions in fractions.

For a prime $$p$$ you expect about $$p$$ solutions. So divide each count by $$p$$ and multiply the results together, prime after prime. If the rank is $$r$$, the product should grow like $$(\log P)^r$$. On the right kind of graph paper that is a straight line, and its slope is the rank.

<figure class="fig wide quiet bsd" id="bsd-product">
  <div class="bsd-body"></div>
  <figcaption>The five curves have ranks 0 to 4, in no particular order. Try to guess each rank from the slope of the blue line. The blue line is the product of $$N_p/p$$, where $$N_p$$ is the number of points modulo $$p$$, counted live in your browser. I added the straight-line fit myself.</figcaption>
</figure>

It nearly works, which is the cruel part. <a class="act" href="#bsd-product" data-go='{"curve":1,"to":1000,"open":1}'>Curve B up to 1,000</a> looks like 4, and the answer is 3. <a class="act" href="#bsd-product" data-go='{"curve":3,"to":10000,"open":1}'>Curve D up to 10,000</a> looks like 5, and the answer is 4. Birch and Swinnerton-Dyer knew. The product, they warned, "[oscillates vigorously](https://people.mpim-bonn.mpg.de/zagier/files/doi/10.1515/9783111260440-014/BSD-conjecture.pdf)". And in their first paper: "it has become clear to us that we are unlikely to be able to prove these conjectures."

## Where a function touches zero

To avoid the noise, pack all the counts into a single function, $$L(s)$$. Loosely, its value at $$s = 1$$ is that endless product turned upside down. If the product shoots off to infinity, $$L$$ should be zero there. The faster the product grows, the higher the order of that zero.

By the time the conjecture appeared in print in 1965, it fit on one line. The number of times $$L$$ vanishes at $$s = 1$$ is the rank.

<div class="math-display" data-tex="\operatorname{ord}_{s=1} L(E,s) \;=\; \operatorname{rank} E(\mathbb{Q})"></div>

A function like $$z^3$$ vanishes three times at zero. To see that, walk around it. The value is a complex number, so it has a direction, like a compass needle. On one trip round a zero, the needle makes a full turn for each time the function vanishes.

<figure class="fig wide quiet bsd" id="bsd-loop">
  <div class="bsd-body"></div>
  <figcaption>Drag the black dot once around the loop and count how many times the arrow turns. Move the loop to try a different spot. Each arrow shows the direction of $$L$$ at that place, computed from up to 3,000 terms. The filled dot marks the zero at $$s = 1$$. Open dots mark other zeros. The function drawn is $$L$$ times a standard factor, which near $$s = 1$$ has the same zeros.</figcaption>
</figure>

Compare <a class="act" href="#bsd-loop" data-go='{"rank":0}'>rank 0</a>, <a class="act" href="#bsd-loop" data-go='{"rank":1}'>rank 1</a> and <a class="act" href="#bsd-loop" data-go='{"rank":4}'>rank 4</a>. Then <a class="act" href="#bsd-loop" data-go='{"rank":3,"at":[0,3.26244]}'>try a zero off to the side</a>, where the arrow turns just once.

There was an awkward detail. In general, nobody in 1965 knew that $$L$$ made sense at $$s = 1$$. John Tate said the conjecture described a function "[at a point where it is not at present known to be defined](https://people.mpim-bonn.mpg.de/zagier/files/doi/10.1515/9783111260440-014/BSD-conjecture.pdf)". That gap closed fully only in 2001.

## Silence proves nothing

The oldest form of the question is a thousand years old. Which whole numbers are the area of a right triangle with whole or fractional sides? [Fibonacci was challenged](https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf) to do it for 5, and found sides 3/2, 20/3 and 41/6. A number $$n$$ works exactly when the curve $$y^2 = x^3 - n^2x$$ has rank at least 1.

<figure class="fig wide quiet bsd" id="bsd-triangles">
  <div class="bsd-body"></div>
  <figcaption>Every area up to 120 with no square factor (20 is just 5 scaled up). Shaded: a triangle was found. Tap a number to see it.</figcaption>
</figure>

Hunt as far as <a class="act" href="#bsd-triangles" data-go='{"to":2000}'>2,000</a> and you find 28. <a class="act" href="#bsd-triangles" data-go='{"n":53}'>53</a> stays silent. Is there no triangle, or did you give up too soon? <a class="act" href="#bsd-triangles" data-go='{"count":1,"n":53}'>There is one</a>, but its sides are monsters.

In 1983 [Jerrold Tunnell](https://en.wikipedia.org/wiki/Tunnell%27s_theorem) found a way to decide by <a class="act" href="#bsd-triangles" data-go='{"count":1}'>counting instead</a>. If two small counts don't match up, there is no triangle, and he could prove it. If they do, there should be one, provided Birch and Swinnerton-Dyer were right. That half has been waiting ever since.

## The wall at two

In 1976 and 1977 John Coates and his student Andrew Wiles got the first general result: for one special family of curves, if $$L(1)$$ is not zero, there are only finitely many solutions.

The next step came from a forgotten man. Kurt Heegner, a schoolteacher, had published a way to build solutions in 1952, and people thought it had a gap. Birch read it in 1966, once he had worked through a German algebra book. By the end of 1967 he was sure Heegner had been right. "[Sadly, he died in obscurity](https://library.slmath.org/books/Book49/files/01birch.pdf)," he wrote.

Benedict Gross and Don Zagier turned Heegner's method into a theorem: if $$L$$ vanishes exactly once, it gives a solution that generates endlessly many more. Birch had written to Gross in 1982: "you seem to be opening so many doors that I'm almost afraid to push". In the late 1980s Victor Kolyvagin, building on this and with help from others' results, settled the curves where $$L$$ vanishes at most once.

Then came the wall. When $$L$$ vanishes twice, Heegner's method gives zero. Single curves could still be settled: Gross, Zagier and Joe Buhler did the one in Figure 1 in 1985. But a computer can show that a number is 0.000000000, never that it is exactly 0. For rank 4 and up, the standard database said, checking even one curve was "[not possible, even in principle](https://www.lmfdb.org/EllipticCurve/Q/5077.a1/)". In 2000 the Clay Institute offered a million dollars. Swinnerton-Dyer's view: "robbing a bank is really easier".

## A Saturday evening in December

At 17:19 Pacific time on 19 December, four papers and a pile of code appeared in OpenAI's public mathematics repository. There was no blog post. Sam Altman wrote "[Millennials FTW](https://www.quantamagazine.org/updates/transformation/openai-claims-another-millennium-prize-problem/)".

How was it found? We know very little. The [repository](https://github.com/openai/math/blob/main/README.md) credits "an unnamed internal OpenAI model". It gives an average computing effort for its whole collection, and no figure for this proof. What people did, beyond posing problems and running the release, is not described.

With the paper came a second version of the argument in Lean, a language in which a computer can check every step. An OpenAI employee [reportedly noted](https://thenextweb.com/news/openai-birch-swinnerton-dyer-rank-conjecture-proof), "I did not run Lean or Comparator locally." So others did. That same night [Andrew Sutherland](https://math.mit.edu/~drew/openai-bsd/) at MIT, working with Claude Code, re-checked this proof and the ones released with it on separate machines. All 48 checks passed, eight for each of six statements. The code for this theorem is 2,088,968 lines long. [Jack McCarthy](https://jackmccarthy.org/bsd-check) built it independently, and it passed again. Sutherland also found that the formal statement matches, word for word, one that was already public.

Those independent runs give strong evidence that the Lean code passes the checks. The 896 pages of prose are a separate document. I’ve found no published expert review of them.

When Deniz Genlik, of the University of Illinois, invited Altman to come and present the proof, Altman [reportedly answered](https://finance.biggo.com/news/84e3724c-3883-45a9-acdc-de8fc4d4d684): "i don't think i could do a very good job of that". Samit Dasgupta told Quanta: "This is theory-building at the highest level."

## Inside, as far as I can see

I’m working from the introduction, the proof sketch and a few chapters. I haven’t worked through all 896 pages.

**First, calm the noise.** The product of 1958 wobbles because the last primes count as much as the first. So let each prime fade as it nears the cutoff.

<figure class="fig wide quiet bsd" id="bsd-fade">
  <div class="bsd-body"></div>
  <figcaption>The same five curves, read in two ways. Blue readings round to the true rank, orange ones do not. The 2026 reading is Corollary 16.1 of the paper, with a known drift removed. Five curves are an illustration, not evidence for all.</figcaption>
</figure>

<a class="act" href="#bsd-fade" data-go='{"mode":0,"p":10000}'>Counted equally</a>, primes up to 10,000 still give a wrong answer for one curve. <a class="act" href="#bsd-fade" data-go='{"mode":1,"p":55}'>Faded</a>, the 16 primes below 55 get all five right. It settles for every curve because the other zeros of $$L$$ that matter all lie on one line. That is a Riemann hypothesis for these functions, and it comes from another new OpenAI paper, of 988 pages.

**Then, solutions force zeros.** Put the solutions in space so that the squared distance from the middle measures how long their numbers are. They form a regular grid.

<figure class="fig wide quiet bsd" id="bsd-lattice">
  <div class="bsd-body"></div>
  <figcaption>268 solutions of the curve in Figure 1. Blue dots are whole numbers. The places are computed to about five digits. “Slide it” is a toy version of the bookkeeping, not the paper’s construction.</figcaption>
</figure>

<a class="act" href="#bsd-lattice" data-go='{"dim":1}'>One starting solution</a> makes a line, <a class="act" href="#bsd-lattice" data-go='{"dim":2}'>two</a> make a sheet, <a class="act" href="#bsd-lattice" data-go='{"dim":3}'>three</a> fill space. So the rank is a number of directions, and you can count directions by <a class="act" href="#bsd-lattice" data-go='{"dim":3,"slide":1}'>sliding</a>. One step along each raises the average squared distance by exactly the number of directions.

The proof does its accounts on something like this, twice. Counted one way, sliding costs at least 2 per direction. Counted the other way, it costs at most 1 per direction plus a refund, which comes from coincidences modulo primes. So the refund is at least the number of directions. On average the refund is the faded sum from Figure 5, and that measures the zeros of $$L$$. Hence at least as many zeros as directions.

**Last, zeros force solutions.** This half has to make something from nothing. The proof finds one direction for each zero, then a point for each direction. But are the point's coordinates fractions? They might be numbers like $$\sqrt 2$$.

Prime numbers can tell. Modulo 7, the number 3 can play the part of $$\sqrt 2$$, because $$3^2 = 9$$ leaves remainder 2. So can 4, for $$-\sqrt 2$$. <a class="act" href="#bsd-primes" data-go='{"kind":1,"p":5}'>Modulo 5</a> nothing can.

<figure class="fig wide quiet bsd" id="bsd-primes">
  <div class="bsd-body"></div>
  <figcaption>One dot for each prime from 5 to 2,999. The proof asks for 98% of a number’s disguises at every large prime, which for the numbers here means all of them. In the paper the 98% starts as a statement about a more abstract length.</figcaption>
</figure>

<a class="act" href="#bsd-primes" data-go='{"kind":0}'>A fraction</a> shows itself everywhere. <a class="act" href="#bsd-primes" data-go='{"kind":1}'>√2</a> fails half the time, and <a class="act" href="#bsd-primes" data-go='{"kind":4}'>worse numbers</a> almost always. The proof shows that its coordinates turn up in at least 98% of their disguises at every large prime. Only a fraction can keep that up.

And here I stop. I can say what is compared with what, and why the numbers match. Why the objects in the middle exist, and satisfy both accounts at once, takes hundreds of pages. I can't explain those, and I haven't found a published account that does.

## What is still open

The full conjecture also predicts the size of $$L$$ just next to $$s = 1$$. For rank 2 and above that is [still open](https://github.com/openai/math/blob/main/preprints/On-the-Birch-and-Swinnerton-Dyer-Conjecture-for-elliptic-curves-over-Q-December-19-2026/paper.pdf): the paper says it does "not determine" it "in general". Nobody knows whether ranks can grow forever. And there is no prize yet. [Clay's rules](https://www.claymath.org/millennium-problems/rules/) ask for publication, at least two years, and general acceptance.

If this proof stands, Swinnerton-Dyer was wrong about computers. He was right about the other thing. Somebody now has to try to understand the proof.

<details class="methods" markdown="1">
<summary>For the record</summary>

**The statement.** Theorem 1.1 is the displayed equation, for every elliptic curve $$E$$ over the rational numbers. It is the conjecture as the [Clay Institute](https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf) states it. The rank counts independent solutions of infinite order. There can also be finitely many leftover solutions; the curve in Figure 1 has none.

<table class="bs-ledger">
<tr><th>Rank equality, every curve over the rationals</th><td>Manuscript, not refereed. The Lean proof was accepted by independent checkers.</td></tr>
<tr><th>Riemann hypothesis for these functions</th><td>Companion paper. Also in Lean, and used by the proof.</td></tr>
<tr><th>Tunnell's test decides both ways</th><td>Corollary 16.7. Follows from the rank equality.</td></tr>
<tr><th>A method that always finds the rank</th><td>Corollary 16.9, with no estimate of how long it takes.</td></tr>
<tr><th>The leading coefficient, rank 2 and above</th><td>Open.</td></tr>
<tr><th>The Clay prize</th><td>Not awarded.</td></tr>
</table>

**What it is not.** A fast method, or by itself a threat to encryption. ChatGPT did not solve it: the model is internal and unnamed. The Lean code doesn't cover everything in the companion papers.

**Figure 2** skips primes that divide the conductor and fits least squares for $$p > 50$$. Birch and Swinnerton-Dyer's published tables used curves $$y^2 = x^3 - Dx$$. Curves A to E are 37a, 5077a, 11a, 234446a and 389a.

**Figure 5** plots $$2(S - cT)/T^2$$, where $$A(p^j) = p^j + 1 - \#E(\mathbb{F}_{p^j})$$ for primes not dividing the conductor $$N$$, and $$c$$ is the bracket in

<div class="math-display" data-tex="S(T) = -\sum_{p^j &lt; e^T} \frac{A(p^j)\log p}{p^j}(T - j\log p) = \frac r2 T^2 + \Bigl(\log\frac{2\pi}{\sqrt N} + \gamma\Bigr)T + O_E(1)."></div>

**Sliding, in the paper's terms.** For $$m$$ independent points, $$2m \le W \le m + Q$$ up to small errors, and the average of the refund $$Q$$ tends to the order of vanishing.

**In between.** By 2014 Manjul Bhargava, Christopher Skinner and Wei Zhang had shown that [more than 66%](https://arxiv.org/abs/1407.1826) of these curves obey the conjecture, all of rank 0 or 1.

**Second-hand quotes.** Altman's "Millennials FTW" (through Quanta), his reply to Genlik (through reports of an article in The Verge) and the employee's note (through The Next Web).
</details>
