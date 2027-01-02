---
layout: post
title: "A machine that leaves nothing in place"
summary: "A five-page counterexample turns on one small change repeated infinitely often."
description: >-
  For decades nobody knew whether every machine on Hilbert space must leave
  something in place. In 2026 an AI built one that doesn't. Six figures to try.
image: /assets/social/a-machine-that-leaves-nothing-in-place.png
date: 2026-12-24 13:30:00 -0500
series: proofs
tags: [mathematics, functional analysis, invariant subspace problem, ai proofs]
excerpt: >-
  Must every machine leave something in place? Mathematicians pulled both ways
  for decades. Then an AI at Anthropic wrote five pages and built one that
  doesn't, with many copies of a small machine and one long thread.
links:
  - title: The paper
    url: https://github.com/anthropics/formal-math/blob/main/isp-hilbert-spaces/paper.pdf
  - title: Lean proof
    url: https://github.com/anthropics/formal-math/tree/main/isp-hilbert-spaces
  - title: Tao's explanation
    url: https://arxiv.org/abs/2612.21477
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-isp.css
scripts:
  - /assets/js/proof-isp-core.js
  - /assets/js/proof-isp.js
---

Here is a machine on a flat plane. Give it an arrow and it gives you back another. Drag the blue dot. Can you find an arrow that it doesn't turn?

<figure class="fig wide quiet isp isp-hoop" id="isp-hoop">
  <div class="isp-body"></div>
  <figcaption>The blue arrow is the one you choose, and the black one is where the machine sends it. The grid shows what happens to the rest of the plane. Drag the blue dot, or focus it and use the arrow keys.</figcaption>
</figure>

In May 2023 Per Enflo, close to 80, [posted a paper](https://arxiv.org/abs/2305.15442) saying that every machine of a certain kind must leave something in place. Three and a half years later, an AI wrote five pages describing one that doesn't.

I want to show you what “in place” means, and why mathematicians who knew these machines so well could disagree about it. What I keep coming back to is how little you change at each step, and why you have to keep going forever.

## Something always stays {#something-always-stays}

A machine here is a rule for moving every arrow in a space. Take two arrows. Move them and add the results, or add them first and move the sum. You get the same answer either way. There’s also a fixed limit on the factor by which the machine can stretch an arrow.

In the figure at the top, most arrows end up pointing somewhere new. <a class="act" href="#isp-hoop" data-go='{"kind":"stretch","twist":12,"found":true}'>A few don't</a>. An arrow on one of those lines gets longer or shorter, but it never leaves the line. I'll call such a line a *room*: whatever starts inside stays inside, however often you run the machine.

Twist harder, and just past 25° <a class="act" href="#isp-hoop" data-go='{"kind":"stretch","twist":40,"angle":35}'>the last line disappears</a>. Even then something survives. <a class="act" href="#isp-hoop" data-go='{"kind":"stretch","twist":40,"loop":true}'>This oval</a> lands exactly on a scaled copy of itself. To a mathematician the oval is a line too, one whose coordinates are complex numbers. Once those are allowed, every machine on a space with finitely many directions, from two up, has a room.

Now give the space infinitely many directions. The most natural space of that kind is called Hilbert space. Does every machine on it have a room, apart from the two silly answers, the single point zero and the entire space? That is the invariant subspace problem.

## The obvious idea runs off the edge {#the-obvious-idea-runs-off-the-edge}

Start with a finite machine and let it grow. Below, each dot is one direction of the space. An arrow is a list of numbers, one for each dot, drawn as loads of different sizes. A push moves every load one dot to the right. I'll call such a one-way row a *chain*.

<figure class="fig wide quiet isp isp-pegs" id="isp-pegs">
  <div class="isp-body"></div>
  <figcaption>The machine called the right shift. Each numbered dot is one direction of the space, and the size of a blue dot is the load on it. Tap a dot to put a load there or take it away, and drag the black handle to move the wall.</figcaption>
</figure>

With eight dots, a load on the last one is pushed to nothing, so that single line is kept. <a class="act" href="#isp-pegs" data-go='{"n":40,"wall":0}'>Forty dots</a>, same story, further off. <a class="act" href="#isp-pegs" data-go='{"n":"inf","wall":0,"push":true}'>Endlessly many</a>, and there is no last dot. The kept arrow has run off the edge.

So is this a machine without rooms? <a class="act" href="#isp-pegs" data-go='{"n":"inf","wall":4,"push":true}'>Put up a wall</a>. Loads that start past the wall never come back, so everything beyond it is one big room. Getting rid of every kept line is easy. Getting rid of every room is the hard part.

The wall works because a chain runs one way. A load that starts late can never reach a dot that comes early.

That suggests a test for any machine. If it has a room, pick a *start* inside the room and a *goal* at right angles to it. However often you push the start, and however you add up the results, you never get even a trace of the goal. So a machine without rooms is one where every start can reach every goal, at least faintly. That is what we have to build.

## A tug of war {#a-tug-of-war}

For forty years the results pulled the same way. If a machine is close enough to finite, it has a room. The best known is Victor Lomonosov's theorem of 1973, <a class="act" href="#isp-hunt" data-go='{"at":3}'>two journal pages</a> that settled a huge family of machines at once.

<figure class="fig wide quiet isp isp-hunt" id="isp-hunt">
  <div class="isp-body"></div>
  <figcaption>Tap a dot or use the arrow keys to follow the results in chronological order. The chart gives each result the same amount of space. Above the line, the evidence favours a room in every machine. Below it, the evidence points the other way. Filled dots concern Hilbert space itself, hollow ones another space or a related question. A dashed outline marks a claim.</figcaption>
</figure>

Then <a class="act" href="#isp-hunt" data-go='{"at":4}'>Per Enflo pulled back</a>. He had cracked a famous problem before. In 1972 he was [handed a live goose](https://theconversation.com/has-a-mathematician-solved-the-invariant-subspace-problem-and-what-does-that-even-mean-206859), the prize promised for it in 1936. In 1975 he announced a machine with no rooms at all. It lived on a strange space made for the purpose, and the full paper took until 1987.

<a class="act" href="#isp-hunt" data-go='{"at":6}'>Charles Read</a> got there in print first, in 1984. He had considered becoming a concert pianist, loved solo cave-diving, and once set out to cross the Atlantic alone until his catamaran broke in two. "He was truly obsessed with this problem," [Béla Bollobás wrote](https://www.lms.ac.uk/sites/lms.ac.uk/files/files/October%202015.pdf) after his death, and "although his constructions kept breaking down, he persisted in coming up with new approaches."

A year later Read had a machine on a perfectly ordinary space. Hilbert space still held out. People who carried his method there got wild machines that <a class="act" href="#isp-hunt" data-go='{"at":7}'>turned out to have rooms after all</a>. Nobody had a room for every machine, and nobody had a machine without one. In 2023 <a class="act" href="#isp-hunt" data-go='{"at":9}'>Enflo came back</a>, this time to say that on Hilbert space there is always a room.

## One thread through every copy {#one-thread-through-every-copy}

On 5 November 2026 an internal research model at Anthropic, a version of Claude, was working on the problem. It [read a summary](https://arxiv.org/abs/2610.17090) of a construction that OpenAI's AI had found for a neighbouring question. That construction used one-way blocks, a little like our chain of dots, and took care to keep them apart. Claude took up the idea of such blocks and [tied them together](https://github.com/anthropics/formal-math/blob/main/isp-hilbert-spaces/paper.pdf). By 14 November it had a proof.

Take a small machine: a chain of three dots. Start on the last dot and aim for the first. <a class="act" href="#isp-loom" data-go='{"view":"one","play":true}'>It can't be done</a>, because loads only move right.

The fix begins with copies. Here are <a class="act" href="#isp-loom" data-go='{"view":"apart"}'>ten of them</a>, one to a row. Every load is now kept twice, half in the first copy and half in the last. By itself that changes nothing, since in each row the start still comes after the goal.

Now tie the end of each row to the beginning of the next with a weak link. The ten rows become one long chain, and you can read it like the lines of a page. The start in the *first* copy now comes before the goal in the *last*. <a class="act" href="#isp-loom" data-go='{"view":"ten","play":true}'>Run it</a>, and on push 25 they meet.

<figure class="fig wide quiet isp isp-loom" id="isp-loom">
  <div class="isp-body"></div>
  <figcaption>Tap a dot to start there. The shading shows where the load can go. Now tap the little circle on a tie to cut it. Which dots can you still reach? Tap again to reconnect it. Each row is a copy. The 30 dots each stand for one direction. I’ve used a coarser version of the machine in the paper. “Next round” is only a sketch.</figcaption>
</figure>

Any other start and goal in the small machine would do as well. The start has a half in the first row, the goal has a half in the last, and the thread leads from one to the other.

The ties do all of this. <a class="act" href="#isp-loom" data-go='{"view":"ten","cut":4,"play":true}'>Cut a single one</a> and the thread falls into two pieces, each of them a room. <a class="act" href="#isp-loom" data-go='{"view":"ten","cut":4,"flip":4}'>Tie it again</a>, as weakly as you like, and the first piece is no longer a room, because whatever starts there leaks into the second. The second piece <a class="act" href="#isp-loom" data-go='{"view":"ten","from":15}'>is still a room</a>, just like the space past the wall.

So one round isn't enough. The long chain has late dots that can't reach early ones, exactly as the short one did.

<a class="act" href="#isp-loom" data-go='{"view":"next"}'>Do it again</a>. Call the whole thread the new small machine, copy it, keep every load in the first copy and the last, and tie the copies together. Each round repairs every hopeless pair from the round before. It also makes new ones, and the next round repairs those. Never stop.

Why doesn't a later round spoil the earlier repairs? Because the changes get smaller and smaller. In the proof the copies are tied so weakly that the big machine hardly differs from its small copies working side by side. (The ten rows above are a coarse case. There the change is as big as the small machine itself.) So the machines settle on a limit. Every stage along the way still has rooms, as a finite machine must. The limit, on Hilbert space, has none.

## Two switches on one wire {#two-switches-on-one-wire}

One thread is only half of it. After many rounds the small machine sits inside the big one in a great many copies, and a push moves all of them together. What one copy gains, another could cancel. So we have to be able to tell different copies different things, when all we can do is push the whole machine.

We can add up the results after two pushes, three pushes and so on, choosing how much of each to use. I’ll call that a recipe. And the paper builds a hidden label into each copy: −1 in the first, +1 in the last, close to 0 in the helpers between. A well-chosen recipe acts on a copy by the height of a curve at its label. Through any three points like these there is a parabola. So pick a height at −1, pick one at +1, and ask for zero in the middle.

<figure class="fig wide quiet isp isp-switch" id="isp-switch">
  <div class="isp-body"></div>
  <figcaption>One recipe, two independent results. Drag the blue and orange dots. On the right, or below on a phone, each grey bar is as tall as the leftover in that copy, computed copy by copy, the two ends included. The number is the leftover of the whole machine. This is the limit in which the ties are very weak.</figcaption>
</figure>

<a class="act" href="#isp-switch" data-go='{"l":1,"r":-1,"m":64}'>First copy up, last copy down</a>. <a class="act" href="#isp-switch" data-go='{"l":1,"r":0,"m":64}'>Only the first</a>. One machine to push, two switches. The helpers aren't quite at zero, so they shake, and <a class="act" href="#isp-switch" data-go='{"l":1,"r":-0.6,"m":4}'>with few copies the noise drowns the signal</a>. <a class="act" href="#isp-switch" data-go='{"l":1,"r":-0.6,"m":1024}'>Two thousand copies</a> nearly silence it.

The proof wants more. In [Catalin Badea's worked example](https://hexagonmath.org/abs/2612.00458), the first machine has 3 rows and the second has <a class="act" href="#isp-switch" data-go='{"l":1,"r":-0.6,"proof":true}'>2,038,431,750</a>. After that it gets worse. Nobody will ever write this machine down.

## Left, right, or a coin {#left-right-or-a-coin}

One gap is left. The start and the goal can be anything in Hilbert space, so they won't sit neatly in our small machine. After enough rounds, though, each of them is a neat load plus a little noise. Now we have to read the neat part back.

At every round the load was stored in two places, so on the way down there are two ways to read: from the first copy, on the left, or from the last, on the right. Both give the right answer when there is no noise. When there is, each step can magnify it by up to √2.

<figure class="fig wide quiet isp isp-coins" id="isp-coins">
  <div class="isp-body"></div>
  <figcaption>Six rounds, so 64 corners where a reading can end. A bar shows how far off the reading at that corner would be, and an orange one marked × is off by a quarter or more. The noise is limited, so past a point one bar grows only if others shrink. Drag under the corners to move it. The message is drawn as a single number, which simplifies the real thing.</figcaption>
</figure>

If you always read left, <a class="act" href="#isp-coins" data-go='{"ink":"drop","read":"left"}'>noise in the wrong corner</a> ruins you. So toss a coin at each step. Then an enemy with a limited supply of noise can spoil <a class="act" href="#isp-coins" data-go='{"ink":"best"}'>at most a quarter of the corners</a>. <a class="act" href="#isp-coins" data-go='{"ink":"clear"}'>Try to beat it</a>.

At least three quarters of the readings of the start are good, and at least three quarters of the readings of the goal. So at least half are good for both.

On a good reading, the small machine sees a real start in its first copy and a real goal in its last, and the thread joins them by at least some fixed amount. On a bad reading we tell it to do nothing.

At each level the switches pack all those separate instructions into one recipe. So on average the start reaches the goal by at least half that fixed amount, less some small losses, and nothing cancels.

The coins are only in the proof. The machine itself has nothing random in it.

And that works for any start and any goal. A room would need a start inside it and a goal at right angles to it that never meet. There is no such pair, so there is no room.

## Five pages, then the reading {#five-pages-then-the-reading}

Anthropic released the paper on 2 December, with a version written in Lean, a language in which a computer checks every step. What the computer checks is a formal statement. Making sure it says the same as the English is still a job for people. One of the company's own readers [worked through the proof by hand](https://hexagonmath.org/abs/2612.00240) and wrote that "there are some parts of the construction that are not intuitive to me, though I am confident they are correct (thanks to the Lean formalization and walking through the proof)".

Then others set out to learn *why* it works. Badea wrote 48 pages. [Soumyashant Nayak](https://hexagonmath.org/abs/2612.00541) wrote 27. Terence Tao [filmed himself reading it](https://www.youtube.com/watch?v=uMrZxpr8gWE), then wrote a 35-page account of his own. Announcing it, he said that "[it took close to an hour](https://terrytao.wordpress.com/2026/12/15/a-motivated-explanation-of-the-negative-solution-to-the-invariant-subspace-problem/) for me to read to the point where I could understand the basic strategy of argument". An AI proofreader had caught a wrong step in *his* draft.

He told [Quanta](https://www.quantamagazine.org/the-ai-avalanche-continues-to-sweep-over-math-20261211/) that the counterexample was "surprisingly elementary". Badea noted that before it, "specialists were divided as to whether the answer would be positive or negative."

Some things we don't know. Anthropic hasn't published the prompts, the failed attempts, the computing cost, or how much people steered. The theorem contradicts Enflo's 2023 paper and [a second one](https://arxiv.org/abs/2307.08176) by Charles Neville. I found no published account of where either goes wrong, and no public reply from either author.

And the old theorems all stand. Every family of machines they cover still has its rooms. Which other natural families always do is open, and so is whether some simple machine, one you could describe to a friend, has none.

Go back to the ten rows and cut a single tie. The start can no longer reach the goal. In the real machine every one of those ties is almost weightless.

<details class="methods" markdown="1">
<summary>For the record: the exact statement, its status, and what I simplified</summary>

**Statement.** There is a bounded linear operator $$T$$ on the complex Hilbert space $$\ell^2$$ whose only closed invariant subspaces are $$\{0\}$$ and $$\ell^2$$. The one constructed has $$\lVert T\rVert \le 1$$. "Machine" means bounded linear operator, and "room" means a closed invariant subspace other than those two. "Closed" matters, since without it the span of a vector and its images is always invariant. Equivalently, for all non-zero $$v, w$$ there is a polynomial $$q$$ with $$\langle q(T)v, w\rangle \neq 0$$. It is not claimed that the orbit of $$v$$ itself is dense, only its linear combinations.

**Status on 24 December 2026.** The formal proof in Lean 4 has no gaps and uses only Lean's three standard axioms, and separate proof-checking programs, not only Lean's own, have accepted it. It proves a formal statement, and it builds the limit slightly differently from the paper, as its [notes](https://github.com/anthropics/formal-math/tree/main/isp-hilbert-spaces) say. Badea, Nayak and Tao have each written it out in detail. I found no journal publication yet.

**Still true.** Compact operators, normal and subnormal ones, and every non-scalar operator that commutes with a non-zero compact one have rooms. The new $$T$$ commutes with no non-zero compact operator. A norm limit of finite matrices would be compact, so $$T$$ is built instead as a limit of operators that each repeat one finite matrix infinitely often.

**The ten rows.** They are the step of the paper's Lemma 3.2 for $$t = \tfrac12\cdot$$shift on $$\mathbb{C}^3$$, with ten copies, $$\tau = \tfrac12$$ and ties of strength $$\varepsilon = 1/34$$. In the basis of dots, which is not orthogonal, it is exactly one chain with weights $$1, 1, \varepsilon, 1, 1, \varepsilon, \dots$$ The copies between the first and the last carry labels $$u_j$$ for which $$\prod_j (1 - u_j z)$$ equals 1 up to terms in $$z^3$$. Their squares must add up to −2, which no real numbers can do, so the labels are $$\pm i/2$$. The proof only uses recipes divisible by $$z^2$$, because each label comes multiplied by $$t$$. At this size the step changes the ten idle copies by an operator of norm exactly 1/2, the same as $$\lVert t\rVert$$. The proof asks for a change that is tiny by comparison.

**The switches.** The noise shown is the operator norm of $$2l\,(y^2 - xy) + 2r\,(y^2 + xy)$$ minus its target, in the limit $$\varepsilon \to 0$$ and without the final rescaling. The size 2,038,431,750 follows Badea's rule. The paper's own inequalities are stricter and lead to a larger machine.

**The coins.** With noise of norm at most 1/8, the mean square error over all readings is at most 1/64. By Chebyshev's inequality, at most a quarter of them are off by 1/4 or more.

**After this.** Preprints already claim versions for real scalars ([Badea](https://arxiv.org/abs/2612.11974)) and for positive operators ([Tradacete](https://hexagonmath.org/abs/2612.00658)). I haven't checked them.

</details>
