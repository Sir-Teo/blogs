---
layout: post
title: "How long can you avoid a sunflower?"
summary: "A word game with one rule and a proof that never looks for the flower."
description: >-
  Collect sets for long enough and three of them will form a sunflower. In 2026
  an AI proved how fast that has to happen. Seven figures to play with.
image: /assets/social/how-long-can-you-avoid-a-sunflower.png
date: 2026-12-24 13:40:00 -0500
series: proofs
tags: [mathematics, combinatorics, sunflower conjecture, ai proofs]
excerpt: >-
  A game with one rule, a 1960 remark by Erdős and Rado, a $1000 prize, and a
  proof from an unnamed OpenAI model that never looks for the flower.
links:
  - title: The paper
    url: https://github.com/openai/math/blob/main/preprints/An-exponential-bound-for-sunflowers-November-24-2026/paper.pdf
  - title: Lean scope note
    url: https://github.com/openai/math/blob/main/lean/docs/379.md
  - title: Kalai's account
    url: https://gilkalai.wordpress.com/2026/12/09/the-sunflower-conjecture-matrix-multiplication-factoring-large-girth-graphs-and-a-million-other-things/
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-sunflower.css
scripts:
  - /assets/js/proof-sunflower-core.js
  - /assets/js/proof-sunflower.js
---

How many of these words can you keep before three of them form a sunflower?

<figure class="fig wide quiet sf" id="sf-words">
  <div class="sf-body"></div>
  <figcaption>Tap a word to keep it. Tap it again to put it back. Each circle holds the letters of one word. A letter in the middle is in all three words, and an orange letter is in exactly two. Look for orange to see what saves you.</figcaption>
</figure>

Each word is a set of three letters. Three sets make a sunflower when whatever two of them share, the third shares as well. <a class="act" href="#sf-words" data-go='{"look":[0,12,24]}'>These three share a t</a> and nothing else. The t is the middle and the rest are petals. <a class="act" href="#sf-words" data-go='{"look":[0,13,26]}'>Sharing nothing at all</a> counts too. The only thing that saves you is <a class="act" href="#sf-words" data-go='{"look":[0,1,5]}'>a letter in two of the words but not in the third</a>.

With these 27 words the most you can keep is <a class="act" href="#sf-words" data-go='{"keep":[5,6,8,10,11,16,19,20,25]}'>nine</a>. With any letters you like, the record is 20, and Abbott proved that nobody can beat it, [Erdős reported](https://users.renyi.hu/~p_erdos/1981-16.pdf).

What happens to that limit if a set can hold four things? Or forty? Or a million? It took 66 years to answer, and the answer came from a machine.

## Two friends and a short proof {#two-friends-and-a-short-proof}

[Richard Rado](https://mathshistory.st-andrews.ac.uk/Biographies/Rado_Richard/) was born in Berlin and chose mathematics over the concert piano. In 1933 a new law barred him, as a Jew, from an academic career in Germany. A scholarship took him to Cambridge, and in 1934 he met Paul Erdős.

In 1960 they published [six pages](https://users.renyi.hu/~p_erdos/1960-04.pdf) showing that you can't avoid a sunflower for ever. Their argument is a machine you can run.

<figure class="fig wide quiet sf" id="sf-1960">
  <div class="sf-body"></div>
  <figcaption>The proof of 1960, run on random sets of three letters out of eight. Tap a bar to see which sets hold that letter.</figcaption>
</figure>

<a class="act" href="#sf-1960" data-go='{"sets":49,"seed":2}'>Pick sets that don't touch</a>. If you find three, you have your flower with an empty middle. If only two fit, they hold six letters, and every other set must hold one of the six. So one letter is in at least a sixth of all the sets. Put it in the middle, keep only the sets that hold it, and repeat.

With more than 6 × 4 × 2 = 48 sets this can't fail. With fewer it can, <a class="act" href="#sf-1960" data-go='{"sets":12,"seed":1,"end":true}'>even when a sunflower is there</a>.

For sets of $$k$$ things, the same steps give a limit of $$2k \times (2k-2) \times \dots \times 2$$. The factor for each extra thing grows with $$k$$. Erdős and Rado suspected that was wasteful. "It is not improbable", they wrote, that a fixed factor would do.

That polite remark became the sunflower conjecture. In 1981 Erdős put it [first among his three favourite problems](https://users.renyi.hu/~p_erdos/1981-16.pdf) and offered $1000 for the case of three petals. "I really do not see why this question is so difficult", he added.

## Sixty years of small change {#sixty-years-of-small-change}

For about 20 years it was called a Δ-system. "Sunflower" first shows up in the title of a 1981 paper by Michel Deza and Peter Frankl, and [Frankl has confirmed](https://arxiv.org/abs/2508.20132) that the word was his.

The bound was harder to improve than the name. Abbott, Hanson and Sauer shaved a little off, then Spencer. According to [erdosproblems.com](https://www.erdosproblems.com/20), Erdős paid Alexandr Kostochka a $100 consolation prize for another shave. In 2015 Gil Kalai opened the problem to [everyone on his blog](https://gilkalai.wordpress.com/2015/11/03/polymath10-the-erdos-rado-delta-system-conjecture/), as the tenth Polymath project. Shachar Lovett wrote the first comment. The project ran into 2016, and the bound stood.

## Leaving it to chance {#leaving-it-to-chance}

In August 2019 Lovett was back with Ryan Alweiss, Kewen Wu and Jiapeng Zhang, and [a bound that really moved](https://arxiv.org/abs/1908.08483). Kalai's post the next day opened with "WOW!".

Give each element one of three colours at random. Now look for a set that’s all one colour. If you can find one for each colour, no two of those sets can share an element. That gives you a sunflower with an empty middle.

In my example a set takes one dot from every column. To find a set of one colour, you only need to check that the colour appears in every column.

<figure class="fig wide quiet sf" id="sf-net">
  <div class="sf-body"></div>
  <figcaption>A simple family that shows where the random method strains. A line marks a column where a colour is missing. The example in the paper is a carefully chosen part of such a family. The chance is exact.</figcaption>
</figure>

<a class="act" href="#sf-net" data-go='{"k":4,"m":8}'>Four columns of eight</a> work about six times in ten. <a class="act" href="#sf-net" data-go='{"k":64,"m":8}'>Sixty-four columns of eight</a> practically never do. One unlucky column is enough to fail. To keep up, the columns must get taller, slowly, like the logarithm of their number.

The painful part is that sunflowers are in plain sight. <a class="act" href="#sf-net" data-go='{"k":64,"m":8,"look":true}'>Just look</a>. Chance can't see them, and the authors included an example showing that this kind of colouring can't get past the logarithm.

"Everyone had tried all the ideas that people were comfortable with", Anup Rao [told Quanta](https://www.quantamagazine.org/mathematicians-begin-to-tame-wild-sunflower-problem-20191021/). He [simplified the proof](https://arxiv.org/abs/1909.04774) within weeks. Terence Tao [retold it](https://terrytao.wordpress.com/2020/07/20/the-sunflower-lemma-via-shannon-entropy/) with entropy. In 2020 Tolson Bell, Suchakree Chueluecha and Lutz Warnke [trimmed it](https://arxiv.org/abs/2009.09327) in three pages that came out of an undergraduate research programme.

## A flat line {#a-flat-line}

In October 2026 OpenAI opened [a public repository](https://github.com/openai/math) of mathematics written by "an unnamed internal OpenAI model". On 24 November it added nine manuscripts, and one was called *An exponential bound for sunflowers*. It says that a fixed factor is enough, for every fixed number of petals.

<figure class="fig wide quiet sf" id="sf-race">
  <div class="sf-body"></div>
  <figcaption>How much each thing in a set lets the limit grow, for three petals. The 2020 line uses <a href="https://mstoeckl.com/notes/research/sunflower_notes.html">the best constant I found written down</a>, 64. Both scales are logarithmic. Drag across the chart to change the size of the sets.</figcaption>
</figure>

<a class="act" href="#sf-race" data-go='{"year":1960,"k":1000}'>The 1960 line climbs</a> with the size of the sets. <a class="act" href="#sf-race" data-go='{"year":2020,"k":3011}'>The 2020 line</a> climbs too, much more slowly, and with the published constant it only wins from size 3,011. <a class="act" href="#sf-race" data-go='{"year":2026,"k":1000}'>The 2026 line is flat</a>. Nobody knows its height, except that it is at least √10, about 3.16, because of the best collections anyone has built.

I would love to describe how the model found this. The repository says that about 4,000 problems were posed, that the vast majority of results came from one fixed procedure, and that a result took three hours of computing on average. For this paper it says nothing about the reasoning, the false starts or any help from people. What I can show you is the step of the proof that surprised me most.

## Count, don't look {#count-dont-look}

The proofs of 1960 and 2019 hunt for the flower. This one supposes there is none and shows that something would then be too cheap.

Say three teams each pick a set from the same collection, without talking. Give every possible outcome a dot in a cube. Then go through the letters. If exactly two of the teams hold a letter, that outcome is thrown out.

<figure class="fig wide quiet sf" id="sf-cube">
  <div class="sf-body"></div>
  <figcaption>Drag sideways to turn the cube, and tap a dot to see its three picks. The counts are exact. In the proof the teams work separately, so each check has a price. “Your words” are the ones you kept in figure 1, or my nine if you kept fewer than three.</figcaption>
</figure>

<a class="act" href="#sf-cube" data-go='{"family":"ten","play":true}'>Start with 1,000 dots</a>. The checks leave 625, then 382, and in the end <a class="act" href="#sf-cube" data-go='{"family":"ten","at":6}'>only the blue line</a>, where all three teams picked the same set. Any other survivor <a class="act" href="#sf-cube" data-go='{"family":"bad","at":3,"cell":71}'>would be a sunflower</a>.

Look at what’s left on that blue line. At the start the teams held three unrelated secrets. In every surviving case they all hold the same one. So a collection without a sunflower turns three private choices into one shared choice, and the only cost is the checks. For a huge collection that sounds too good to be true.

## What does a secret cost? {#what-does-a-secret-cost}

To say how good is too good, you need prices. Suppose shared knowledge has a price that never goes up as long as everybody works alone. The paper finds one in geometry. Put the people who share a secret at points on a plane and stretch a rubber band around them. The price, for each digit of the secret, is half the length of the band.

<figure class="fig wide quiet sf" id="sf-price">
  <div class="sf-body"></div>
  <figcaption>Move the person in the middle around inside the rubber band. What happens to the price when you pull them outside? In “Three teams” the small map shows every layout at once. I’ve drawn the prices for these cases. Proving they’re consistent for every move the teams could make takes a separate argument.</figcaption>
</figure>

For two people it is <a class="act" href="#sf-price" data-go='{"mode":"free","points":[[0.3,0.5],[1.3,0.5]]}'>the distance between them</a>. For <a class="act" href="#sf-price" data-go='{"mode":"free","points":[[0.3,0.1],[1.3,0.1],[0.8,0.9660254]]}'>an even triangle</a>, one shared secret costs half as much as three separate ones. <a class="act" href="#sf-price" data-go='{"mode":"free","points":[[0.2,0],[1.4,0],[0.8,1.05],[0.8,0.4]]}'>Anyone inside the band joins for free</a>.

Next, <a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.55,"eta":0.12}'>give each team its place</a>. A stands at both ends of one wall and B at both ends of another, a little more than one step away. C stands in between. A secret shared by everyone now costs slightly more than the teams' own secrets added up. I'll call the difference the profit.

Prices can't go up, so the checks must pay for that profit. It is due once for every digit in the number of sets, and there are $$k$$ rounds of checks. If a round has a fixed price, the number of digits is at most a fixed multiple of $$k$$. So the number of sets is at most a fixed number to the power $$k$$, which is what Erdős and Rado hoped.

Everything hangs on that "if". <a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.25,"eta":0.2}'>Push the walls apart</a> for a bigger profit, and one of the checks loses its slack. <a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.55,"eta":0}'>At exactly one step</a> there is no profit at all. The proof lives <a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.25,"eta":0.015625}'>in the window between</a>, and for <a class="act" href="#sf-price" data-go='{"mode":"plan","r":5,"t":0.24,"eta":0.035}'>more petals</a> the window shrinks.

## One lie among many {#one-lie-among-many}

A check asks something like "do A and B hold the same thing?" Names can be as long as you like. How can the price of comparing two of them not depend on their length?

This is the part I like best. Pair up all possible names, in every way that flips a fixed pattern of digits, and ask only whether the two names fall in the same pair.

<figure class="fig wide quiet sf" id="sf-names">
  <div class="sf-body"></div>
  <figcaption>Each ring pairs up all the names in one way, labelled by the digits it flips. The coloured lines are the pairs that hold your two names. Tap a digit to flip it, or a ring to read it. The chart leaves out a smaller term from the paper.</figcaption>
</figure>

Equal names <a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":5}'>always agree</a>. Different names are confused by <a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":3}'>exactly one pairing</a>, the one that flips the digits where they differ. <a class="act" href="#sf-names" data-go='{"b":4,"x":9,"y":6}'>Longer names</a>, more pairings, still one lie. You can predict a single known lie and subtract it.

What remains is the same question about pairs, whose names are one digit shorter. Repeat. When the check has slack, each extra digit adds less to the bill than the one before, and <a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":3,"slack":0.5}'>the bill levels off</a>. <a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":3,"slack":-0.1}'>Without slack</a> it climbs for ever. That is why the places of the teams mattered so much.

That closes the argument. No flower was found at any point.

## "Is correct!" {#is-correct}

Four days later Kalai [wrote](https://gilkalai.wordpress.com/2026/11/28/the-polynomial-hirsch-conjecture-is-false-and-other-big-news-on-linear-programming/): "The Erdos-Rado sunflower conjecture that we tried to solve in Polymath10 is correct!" The proof assistant Lean has checked the theorem for a fixed number of petals. In early December [volunteers rebuilt that check](https://github.com/lefttosolve2/open-math-agents/issues/184577) and ran it through a second checker. I found no signed report by an expert who has read the paper, no journal that has accepted it, and no sign that anyone has claimed the $1000, which is paid only [after publication](https://www.erdosproblems.com/faq).

There was an argument about how new it is. Paul Tupper and David Bryant had studied similar "diversities" of finite sets since 2012, and the paper didn't cite them. Bryant's verdict, on Kalai's blog, was that the existence of the prices is "a genuine and significant contribution by the LLM", and that "It is not, however, evidence of a “new field of mathematics”."

On the same day the same toolbox, with a stranger geometry, gave the missing half of the answer to [how fast matrices can be multiplied]({{ site.baseurl }}{% post_url 2026-11-24-why-matrix-multiplication-stops-at-nine-fourths %}). The two problems had met before. In 2011 Noga Alon, Amir Shpilka and Christopher Umans [showed](https://web.math.princeton.edu/~nalon/PDFS/sfmmccc2.pdf) that if the sunflower conjecture was true, one hoped-for road to very fast multiplication was closed.

Plenty is left. Nobody knows the fixed number, even for three petals. Erdős and Rado had hoped for more, a number that grows only in proportion to the petals, and that is still open. And Kalai, who had tried a different route, wrote that having the problem solved by another method "makes my (rather speculative) homological approach less appealing", though it may still be worth pursuing.

Go back to the words and try again. You’ll still lose. We now know that a fixed factor per extra letter is enough to bound how long you can hold out. Nobody knows the best factor, even for three petals.

<details class="methods" markdown="1"><summary>For the record</summary>

**The statement.** For each integer $$r \ge 3$$ there is a constant $$B_r$$ such that every family of distinct sets of size at most $$k$$ with no $$r$$-petal sunflower has at most $$B_r^k$$ members. One may take $$\log_2 B_r = C H^4 L^{5/2}$$ with $$H = \log_2(2r)$$, $$L = \log_2(2H)$$ and an absolute constant $$C$$ that the paper doesn't compute.

**What the post explains.** Part I of the paper, which gives $$\log B_r = O(r^5)$$. To make sets into words, colour all elements with $$k$$ colours at random and keep the sets with one element of each colour. Some colouring keeps at least $$k!/k^k \ge e^{-k}$$ of them, which only changes the constant. Part II improves only the dependence on $$r$$.

**What I left out.** Dots are summands of a tensor, checks are maps that act at one site at a time, and "price" is the logarithm of a point of Strassen's asymptotic spectrum. In higher dimensions half the perimeter becomes the Gaussian mean width. That these prices exist is the hard theorem of a companion paper, of which I read only the introduction and overview. A second kind of check copies a value to someone inside the band, at a bounded price. The curve in figure 7 is $$\log_2(1 + \sum_m 2^{1-gm})$$ for slack $$g$$, without the paper's term $$C_0\sqrt{m\ell}$$ in the exponent.

**Status on 24 December 2026.** Not peer reviewed. [Lean](https://github.com/openai/math/blob/main/lean/docs/379.md) covers sets of size exactly $$k$$ and a fixed number of petals, including the geometric prices. It does not cover the explicit $$B_r$$ or sets of size at most $$k$$. I did not rebuild it myself. OpenAI calls the manuscripts "best understood as a form of raw research data, rather than polished academic papers". Erdosproblems.com lists the paper as one that "claims a proof".

**Another claim.** Junichiro Fukuyama has had [a paper](https://arxiv.org/abs/2212.13609) claiming the conjecture on arXiv since December 2022. Its third version, from June 2026, is under review according to his site.

**A cousin.** The Erdős–Szemerédi sunflower problem, about subsets of $$\{1,\dots,N\}$$, is a different question. The case of three petals was settled in 2016, and Eric Naslund and Will Sawin gave [a direct proof](https://arxiv.org/abs/1606.09575). A [preprint of October 2026](https://arxiv.org/abs/2610.26686) does every number of petals.

**The figures.** Everything is computed in the page, and nine words is the maximum by exhaustive search. The 2019 paper doesn't state its constant, so that year has no curve.

</details>
