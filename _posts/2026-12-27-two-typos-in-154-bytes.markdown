---
layout: post
title: "Two typos in a 154-byte digit reader"
summary: "One typo dropped accuracy from 95% to 63%. A second brought back every answer, even the mistakes."
description: >-
  Miles Cranmer’s 154 bytes got 95.11% on MNIST. One typo cost 32 points.
  Try all 5,244 single-character edits and draw a digit in your browser.
image: /assets/social/two-typos-in-154-bytes.png
date: 2026-12-27 15:45:00 -0500
tags: [MNIST, NumPy, machine learning, FFT, integer overflow, code golf, PySR, Miles Cranmer]
excerpt: >-
  I copied a tiny digit classifier, broke it with a single keystroke and
  found two pairs of characters I could swap for free. You can try every
  single-character substitution I tested, or give the model your own handwriting.
links:
  - title: Cranmer’s post
    url: https://x.com/MilesCranmer/status/2137236204248764563
  - title: Experiments
    url: https://github.com/Sir-Teo/blogs/tree/9eb61f473ad51db3ebc545a731d80b9f92023614/_tools/mnist
styles:
  - /assets/css/quiet.css
  - /assets/css/mnist.css
  - /assets/css/mnist-bits.css
scripts:
  - /assets/js/mnist-model.js
  - /assets/js/mnist-bits.js
  - /assets/js/mnist.js
---

I changed a `0` to a `G` in [Miles Cranmer’s digit reader](https://x.com/MilesCranmer/status/2137236204248764563). On the 10,000 handwritten digits in the [MNIST test set](https://keras.io/api/datasets/mnist/), its accuracy fell from 95.11% to 63.05%.

I left the typo in and changed the next `G` to a `0`. Every original answer came back, including all 489 mistakes.

Make <a class="act" href="#mn-typos" data-go='{"edit":1}'>one typo</a>. Watch how far the orange climbs up the 7. Then look at 0, 1, 2 and 3. The program got better at reading all four. Draw in the small square to put your own digit through the same typos.

<figure class="fig wide quiet mn" id="mn-typos" data-src="{{ '/assets/data/mnist.json' | relative_url }}">
  <div class="mn-body"></div>
  <figcaption>One dot per test image, blue for a correct guess and orange for a mistake. Pick a digit to see its most common mix-up and how each version of the program reads one example.</figcaption>
</figure>

The program went from reading 958 sevens correctly to just 177. It called 421 of them threes. Make <a class="act" href="#mn-typos" data-go='{"edit":2}'>the second typo</a> to see the orange retreat.

Here’s the whole program. Give it a 28 × 28 array of ink intensities called `X` and it leaves its guess in `p`.

```python
from numpy import*
d=gradient
p=argmin([*b"+0GZe1hI-YUmra./_J&UyWxx=xq3f+2_e|#p&fw&0 &SsG-R.b%]Ho@9P"]**c_[11:21]@fft.irfftn(X*d(d(X))).T[:,:3].flat[:57])
```

I count 154 bytes if I join the lines at `@` and omit the final newline. That buys you the Python source, weights included. You supply NumPy, Python and the prepared image. Cranmer credits Astra and [PySR](https://github.com/astroautomata/PySR) with finding it.

## What the zero weighs {#what-the-zero-weighs}

The program takes 57 measurements of the handwriting. Each has a matching character in the 57-character string. That character supplies ten weights, one for each possible answer from 0 to 9.

To score a digit, the program multiplies each measurement by its weight for that digit and adds up the 57 products. The **lowest** score wins.

Take the second character, `0`. Its byte value is 48. For the digit 0 the weight is $$48^{11}$$. For the digit 1 it’s $$48^{12}$$. For 5 it’s $$48^{16}$$, and the program gets **zero**.

That last one is worth doing by hand. Since $$48 = 3 \times 2^4$$, raising it to the sixteenth power gives $$3^{16} \times 2^{64}$$. The bottom 64 bits are all zero. [NumPy keeps just those bits](https://numpy.org/doc/stable/user/basics.types.html#overflow-errors), reading the highest of those bits as the sign. Every higher power of 48 has the same fate.

Move the power <a class="act" href="#mn-bits" data-go='{"from":15,"power":16}'>from 15 to 16</a>. Watch the last blue marks cross the line.

<figure class="fig wide quiet mn" id="mn-bits">
  <div class="mn-body"></div>
  <figcaption>Each tall mark is a 1 in binary. The program keeps the 64 bits on the right. Each multiplication by 48 adds four trailing zeros. The character G has byte value 71, and every power of 71 stays odd.</figcaption>
</figure>

I’d [tested what rounding does to hand-written weights]({{ site.baseurl }}{% post_url 2026-11-26-programming-in-weight-space %}) before. This time I computed the powers in floating point so they’d all fit. The program got 12.22% right. Then I computed the powers as signed 64-bit integers and rounded the resulting weights to 32-bit floats. All 10,000 guesses survived. The important thing was *when* I rounded.

## Why the second typo works {#why-the-second-typo-works}

On the image side, `gradient(X)` measures changes in ink going down and going right. Calling [gradient](https://numpy.org/doc/stable/reference/generated/numpy.gradient.html) again gives a surprise. NumPy sees a stack of two pictures. It measures changes down each picture, across each picture, and **from one picture to the other**. With only two pictures it gets the same difference at both ends.

That makes six pictures. Multiplying each by the original ink erases everything outside the strokes. Then `irfftn`, an inverse Fourier transform, mixes the six pictures into a list of numbers. The program keeps 57.

<a class="act" href="#mn-features" data-go='{"next":1,"rows":[2,3]}'>Pick another digit</a> below. Watch measurements 2 and 3. They move together, down to the last decimal place.

<figure class="fig wide quiet mn" id="mn-features">
  <div class="mn-body"></div>
  <figcaption>The six pictures after multiplying by the ink. Blue is positive and orange is negative. The bars show the first six measurements in string order.</figcaption>
</figure>

Look at the three rows of pictures above. To get measurement 2, the transform weights the rows by the cosines of 0°, 120° and 240°. For measurement 3 it uses 0°, 240° and 480°.

Different angles, same three weights. Both lists give **1, −½, −½**.

Call the shared measurement $$m$$. For any digit, the two characters together contribute

<div class="math-display" data-tex="w_{0}m + w_{G}m = (w_{0}+w_{G})m."></div>

With `GG`, I counted the weight of `G` twice. With `G0`, I put the missing weight back. Since both weights multiply the same $$m$$, it makes no difference which comes first.

I tried all 1,578 swaps of two different characters. Only one other swap kept all 10,000 predictions intact. It exchanged `e` and `1`, the characters for measurements 5 and 6.

Here are the ten totals for one picture of a 7. Make <a class="act" href="#mn-race" data-go='{"digit":7,"edit":1}'>the first typo</a> and five of them slide left, which puts 3 just ahead of 2. Make <a class="act" href="#mn-race" data-go='{"digit":7,"edit":2}'>the second</a> and they all slide back.

<figure class="fig wide quiet mn" id="mn-race">
  <div class="mn-body"></div>
  <figcaption>One lane for each possible answer, and the lowest total wins. An open dot marks the total in the original program, a full dot the total now. Each picture has its own scale.</figcaption>
</figure>

## How bad can one typo be? {#how-bad-can-one-typo-be}

I replaced each character in the string with every other printable ASCII character that fits inside the quotes without an escape. That gave me 5,244 versions of the program, each still 154 bytes long.

Try replacing <a class="act" href="#mn-edits" data-go='{"position":1,"to":"&gt;"}'>the first <code>+</code> with <code>&gt;</code></a>. Then try replacing <a class="act" href="#mn-edits" data-go='{"position":42,"to":","}'>the space at position 42 with a comma</a>. Or pick any character and type over it.

<figure class="fig wide quiet mn" id="mn-edits">
  <div class="mn-body"></div>
  <figcaption>A deeper orange means more digits lost. In the program it shows the median of that position’s 92 replacements. A blue key beats the original. On the chart each column is one position, and each dot is one run over 10,000 images. Tap a dot to load it.</figcaption>
</figure>

With `>` the program guessed **8 on 9,197 images**. Look back at the first bar in <a class="act" href="#mn-features" data-go='{"rows":[1]}'>the six measurements</a>. It points left for every digit you can pick. In fact, it was negative on all 10,000 images. The edit flips the weight on that bar for 8 from negative to positive. That big negative contribution gives 8 a head start in a race to the lowest score. Only 1,772 guesses were right.

The comma got 9,520 right, nine more than the original. It fixed 48 mistakes and introduced 39 new ones.

Seven edits beat the original on this test. I’d be wary of shipping that comma. I picked it by looking at thousands of scores on the very images I’d be using to claim an improvement.

## How much does the string buy? {#how-much-does-the-string-buy}

I threw the string away. I kept the part that takes 57 measurements and fitted ten ordinary weighted sums to the 60,000 training digits. This let each digit have its own weights, free of the rule about powers.

That got **97.48%** on the same test. The price was 570 separately stored coefficients plus ten offsets. The little string comes within 2.37 percentage points of that fit.

Then I removed the multiplication by `X` and fitted the weights again from scratch. Accuracy fell to **86.58%**. Without the multiplication, taking differences, mixing them with cosines and adding them up are all linear operations. A pixel always adds the same amount per unit of ink. Multiplying by `X` lets the ink at a pixel decide how much a change in its neighborhood matters.

## Move the paper {#move-the-paper}

MNIST does the program a favor. I checked the center of mass of every test digit. All of them were within half a pixel of (14, 14) on each axis. I moved every digit down three pixels, filling the top with blank paper. Accuracy fell to 53.56%.

Pick the square <a class="act" href="#mn-draw" data-go='{"digit":2,"at":[0,3]}'>three steps below the center</a>. The 2 turns into a 0 without losing a single pixel of ink. Turn on <a class="act" href="#mn-draw" data-go='{"digit":2,"at":[0,3],"center":true}'>Recenter</a> to get the 2 back, or draw your own digit and see where it gets misread.

<figure class="fig wide quiet mn" id="mn-draw" data-src="{{ '/assets/data/mnist-shifts.json' | relative_url }}">
  <div class="mn-body"></div>
  <figcaption>Each step from the center moves the ink one pixel in that direction. The number in each square is the guess for your drawing. Darker blue means higher accuracy on all 10,000 images. Pick a square or use the arrow keys.</figcaption>
</figure>

I worried that I’d just chopped the bottoms off the digits. So I checked the 7,630 images that lost no ink at all. On those, accuracy went from 95.09% to 53.55%. Moving the ink back to the center, using only what was still visible, brought the full set back to 94.83%.

I tried all 81 positions on every image. The worst spot was the top left, <a class="act" href="#mn-draw" data-go='{"at":[-4,-4]}'>four pixels up and four left</a>. The reader got just 5.62% right there. Recenter those same images and it gets 94.97%.

I can move the `0` one place to the right in the program and get away with it, as long as the `G` moves left. Move the 2 three places down on the page and I lose it. Some of the work that makes 154 bytes enough happened when someone centered the handwriting.

<details class="methods" markdown="1">
<summary>How I ran the tests and checked the arithmetic</summary>

**Data.** I ran the [experiment script](https://github.com/Sir-Teo/blogs/tree/9eb61f473ad51db3ebc545a731d80b9f92023614/_tools/mnist) on the 10,000 test images in Keras’s MNIST archive, as unsigned bytes from 0 to 255. The literal snippet and a batched implementation agreed on every prediction. I tested the published string as given. I don’t know which examples informed its search, and I haven’t verified a size record.

**Powers.** Of the 570 powers, 544 exceed the largest signed 64-bit integer. Using unsigned 64-bit powers gave 3.27% accuracy and signed 32-bit powers gave 8.08%. I kept the image processing fixed. The browser uses `BigInt.asIntN` and divides all weights by the same positive constant, $$2^{63}$$. I checked its predictions against NumPy on the entire test set.

**Fourier indices.** The second gradient has shape (3, 2, 28, 28). [NumPy’s inverse real transform](https://numpy.org/doc/stable/reference/generated/numpy.fft.irfftn.html) defaults to a last axis of length $$2(28-1)=54$$. The transpose reverses the axes. The slice keeps three rows at a time, with the length-3 axis changing fastest. For measurements 2 and 3 both spatial indices are zero, so only the three row multipliers differ in angle. Interior input columns count twice in both sums. Measurements 5 and 6 use the same cosines with the second picture in each row subtracted.

**Redundancy.** The 10,000 × 57 measurement matrix had rank 46. Alongside the two duplicate pairs, the last three measurements in each of nine complete groups of six sum to zero. Adding those three Fourier outputs cancels the last two rows of pictures. The first row is a difference of identical pictures, so it contributes zero too.

**Edits and controls.** I excluded the double quote and backslash, skipped unchanged characters and counted positions from one. The median edit got 9,215 right. For each refit I standardized the 57 columns using training statistics, then fitted multinomial logistic regression with an intercept and L2 penalty, using scikit-learn’s default penalty strength. Both fits used all 60,000 training images. For shifts I used integer translations and zero padding. To recenter I moved the surviving ink’s center of mass toward (14, 14), rounding each correction to the nearest whole pixel.

</details>
