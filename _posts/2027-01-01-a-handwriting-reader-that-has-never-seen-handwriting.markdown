---
layout: post
title: "A handwriting reader that has never seen handwriting"
summary: "Draw a Chinese character. Three small readers, taught from printed diagrams, try to read it."
description: >-
  It learned 9,574 Chinese characters from printed diagrams and invented mess, and reads 81% of real
  handwriting right first time. Draw one and watch three readers decide.
image: /assets/social/a-handwriting-reader-that-has-never-seen-handwriting.png
date: 2027-01-01 01:00:00 -0500
tags: [Chinese, handwriting recognition, heuristic learning, neural networks, hanzi, machine learning, WebAssembly]
excerpt: >-
  Draw a Chinese character and three readers will try to name it. None of them has seen a person's handwriting. They
  learned from one printed diagram per character, and from mess that a program made up.
links:
  - title: Code
    url: https://github.com/Sir-Teo/blogs/tree/main/_tools/handwriting
  - title: Stroke diagrams
    url: https://github.com/skishore/makemeahanzi
styles:
  - /assets/css/quiet.css
  - /assets/css/handwriting.css
scripts:
  - /assets/js/handwriting.js
---

Draw a Chinese character in the square. The page knows 9,574 of them, and it learned them without seeing anyone's handwriting.

<figure class="fig wide quiet hz" id="hz-pad" data-src="{{ '/assets/data/handwriting/' | relative_url }}">
  <div class="hz-body"></div>
  <figcaption>The big character is the three readers' joint answer. A reader in orange disagrees with it. Tap a character to keep it and draw the next. Everything runs in your browser, and your drawing stays there.</figcaption>
</figure>

I tested it on 60,000 characters that people had written on screens. Its first guess was right 81% of the time. I also have a version that gets 97%, and I can't put that one here.

Three readers look at your drawing. The **rules** count which way your pen moved, and where. A small neural network follows the **pen path**. Another looks at the finished **picture**. Trace <a class="act" href="#hz-pad" data-go='{"char":"永"}'>永</a> first. Then write it again, as fast as you'd sign for a parcel, and watch them start to argue.

## Nobody wrote the rules by hand {#nobody-wrote-the-rules}

I didn't write them, at least. I tried an idea that Jiayi Weng calls [heuristic learning](https://trinkle23897.github.io/beating-neural-nets/): an AI agent writes a program, runs it, reads its own mistakes and rewrites the code. A neural network improves by nudging millions of numbers. Here the thing that improves is the source code.

I pointed Claude at 200,000 small pictures of handwritten characters. Its first program laid each drawing over examples, dot by dot, and got 13% right. Press **Next** to follow what came after.

<figure class="fig wide quiet hz" id="hz-climb">
  <div class="hz-body"></div>
  <figcaption>Each dot is one rewrite, scored on practice drawings it hadn't learned from. The orange dot is the finished first program on drawings from a screen. Hollow dots are ideas that were tried and dropped.</figcaption>
</figure>

Ten rewrites took it to 93%, and a sealed test came back at 95.5%. Then I gave it characters that people had written on a screen. It got <a class="act" href="#hz-climb" data-go='"fall"'>58.5%</a>.

The first test had been too kind. Thousands of its pictures were exact copies of the examples. We'd left those out of the 95.5%, but many of the rest looked like the same people writing the same character again. When Claude held out whole groups of similar handwriting, the score was already down to 71%.

So the second run started over, from pen strokes, and was also scored on a source of drawings it had never learned from. The best ideas came from reading mistakes. In one batch of 232, small dots were drowning in long lines. The fix was to cut the drawing into straight pieces and <a class="act" href="#hz-climb" data-go='"pieces"'>count each piece once</a>, however long it is. Cleverer-sounding ideas, like <a class="act" href="#hz-climb" data-go='"marks"'>comparing with 4,000 landmark drawings</a>, did nothing.

## What the rules look at {#what-the-rules-look-at}

First they tidy up. They center your drawing on its ink and spread out the crowded parts. Then they ask which way the pen was moving, in each of 64 places. They do the same for corners, and for lines that sit side by side. That makes 5,856 numbers, which get boiled down to 200 and compared with the average of every character.

Pick <a class="act" href="#hz-why" data-go='{"char":"己","rival":"已"}'>己 against 已</a>. The two differ in how high the last stroke starts. Here that start is orange: on its own it would have said 已, and the rest outvoted it. Or draw something above and choose **Your drawing**.

<figure class="fig wide quiet hz" id="hz-why">
  <div class="hz-body"></div>
  <figcaption>Left: your drawing after tidying. I take one piece away at a time and see how much of the lead goes with it. Blue pieces helped the winner, orange ones the runner-up. Right: one small map for each direction of the pen.</figcaption>
</figure>

I like this about the rules. When they get <a class="act" href="#hz-why" data-go='{"char":"土","rival":"士"}'>土 and 士</a> the wrong way round, I can point at the line that did it.

## Why the good one isn't here {#why-the-good-one-isnt-here}

The version that gets 97% learned from [real drawings](https://github.com/HCIILAB/IME_Test) gathered by a lab at South China University of Technology. The lab offers them as "publicly available for academic research usage". It doesn't say whether I may publish a reader that learned from them, so I haven't.

Stroke diagrams come with clearer terms. In 1999 a Taiwanese font company, Arphic, released some of its fonts under a license that lets anyone change them and pass them on. [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) turned two of those fonts into diagrams of every stroke. That gave me one neat drawing per character, and no handwriting at all.

So a program makes the handwriting up. It bends strokes, drops hooks, slides parts around, runs strokes together and sometimes shuffles their order. Drag **Mess** to the right.

<figure class="fig wide quiet hz" id="hz-hands">
  <div class="hz-body"></div>
  <figcaption>Twelve drawings invented from one diagram, by the code that made the lessons. Underneath is what the page reads. The lessons went up to about 2.3. Tap a drawing to put it on the pad.</figcaption>
</figure>

The rules worked out their averages from 670,000 of these. Each network saw about three million.

## The rules won {#the-rules-won}

When all of them could learn from real handwriting, the networks beat the rules, 96.9% to 95.9% on simplified characters. With only invented handwriting to learn from, it flipped. The rules got 76% of the 60,000 drawings right. The two networks together got 71%.

I think the networks learned my mess too well. They pick up whatever tells the examples apart, including habits that no person has. The rules can only count what they were built to count. They also had a head start: Claude chose what to count while reading real mistakes, on real handwriting. None of those drawings are in the files this page loads, but what they taught is in the code.

Neither side is enough. Look at <a class="act" href="#hz-agree" data-go='{"tab":2}'>joined-up writing</a>, where people skip lifts and run strokes together.

<figure class="fig wide quiet hz" id="hz-agree">
  <div class="hz-body"></div>
  <figcaption>The 58,501 test drawings of characters this page knows, shown as 2,000 dots. Neat drawings have at least 95% of the standard number of strokes, joined-up ones under 70%. "The networks" means both of them together.</figcaption>
</figure>

On joined-up drawings the two sides name the same character less than half the time. When they do, they're right 91% of the time. Adding their scores together gets 69% of those drawings, against 61% for the rules alone.

## The same test for everyone {#the-same-test}

In 2015 the lab ran [six Android handwriting keyboards](https://arxiv.org/abs/1506.00176) through drawings like these. That makes a yardstick, if an old one.

<figure class="fig wide quiet hz" id="hz-ladder">
  <div class="hz-body"></div>
  <figcaption>First guess right on 20,000 drawings per set. The paper names the keyboards by initials, so I use letters. The first run's program took a sample of 1,500.</figcaption>
</figure>

On simplified characters this page beats two of the six. The one I can't publish beats them all, though it learned from the same collection that the test comes from, and the keyboards may not have. I found no score for the keyboard on a phone you'd buy today. I'd bet on the phone.

The two versions share the same rules, the same kind of networks and the same test. About 16 points separate them. Some of that is size and training time. Most of it, I think, is other people's handwriting. I can change the code in an afternoon. I still can't make up how a stranger writes 我.

<details class="methods" markdown="1">
<summary>Data, terms, tests and what I don't know</summary>

**What this page learned from.** One set of stroke middle lines per character, 9,574 in all, from [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) 2.0.1. It comes from Make Me a Hanzi and Arphic's fonts, under the [Arphic Public License]({{ '/assets/data/handwriting/ARPHICPL.TXT' | relative_url }}). The reader files are built from those lines, so I share them [under the same license]({{ '/assets/data/handwriting/README.txt' | relative_url }}). No network here learned from the answers of a network that had seen real handwriting.

**What real handwriting was used for.** The measurements were designed on real drawings in the second run. I also used 9,000 real drawings to choose how messy the lessons should be and how much each reader counts. So the design has seen handwriting, and the averages and weights haven't.

**The test.** SCUT-onHCCTestDB, part 5 of the simplified, traditional and mixed sets, 20,000 drawings each. This page's readers took it once, after everything was fixed. Earlier versions had taken the same part several times, so it is no longer a fresh test for the method. The page doesn't know 5% of the traditional drawings' characters and 2% of the mixed ones, and those count as wrong. The right character was among the first five guesses 92% of the time.

**The pad above** leans a little towards common characters in close calls, which the scores leave out. Each reader alone: rules 76.5%, pen path 64.6%, picture 59.6%.

**The 97% version** got 97.24% on simplified, 97.72% on traditional and 97.32% on the mixed set. It learned from parts 1 to 4 of the same collection, with exact copies removed, so some writers are probably in both. It also learned from the [Traditional Chinese Handwriting Dataset](https://github.com/AI-FREE-Team/Traditional-Chinese-Handwriting-Dataset) by AI.FREE Team (CC BY-NC-SA 4.0), which the first run used too. It isn't published.

**The rounds.** The first run is scored on practice pictures with copies left out. The second is scored on 6,000 drawings from a source kept out of learning. Its steps 6 and 7 were scored before the variation step was added back. I compared ideas on these practice drawings, so their scores flatter the method a little. Gains of a tenth or two may be chance.

**Size.** The rules are 1.1 MB and start reading first. The networks add 2.9 MB. The engine is C compiled to WebAssembly.

**Joined-up** is measured by counting strokes against the diagram. People also skip strokes, or write another form of the character.

</details>

<p class="credit">Stroke diagrams: Make Me a Hanzi and hanzi-writer-data, from fonts © 1999 Arphic Technology Co., Ltd. Test drawings: HCII Lab, South China University of Technology. None of them are shown or included here. Keyboard scores: Qiu, Jin, Dai, Zhang and Li, 2015. Word counts: jieba (MIT) and OpenCC (Apache 2.0).</p>
