---
layout: post
title: "Giving every letter a place on a map"
summary: "Part 3. A small neural network works out by itself which letters are alike."
description: >-
  Build a language model from zero, part 3. Give each letter a few coordinates, train a small neural network in
  PyTorch, and see it group vowels, digits and capitals by itself.
tags: [language models, LLM, from scratch, zero to hero, tutorial, PyTorch, embeddings, neural network, learning rate, overfitting, makemore]
excerpt: >-
  Nobody tells the model what a vowel is, or that 7 and 8 are both digits. It puts letters near each other because
  that makes the next letter easier to guess. This is where a language model starts to notice that things are alike.
date: 2027-01-02 10:20:00 -0500
series: llm
image: /assets/social/giving-every-letter-a-place-on-a-map.png
links:
  - title: embed.py
    url: /blogs/assets/data/zero/embed.py
  - title: blog.txt
    url: /blogs/assets/data/zero/blog.txt
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/zero.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/zero-kit.js
  - /assets/js/zero-embed.js
---

Press **Train** and keep an eye on the vowels.

<figure class="fig wide quiet qk zr" id="z3-map" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Every symbol in the blog has two numbers, so it has a place on this map. Training moves the places around to make the next letter easier to guess. Recorded from a model that gets only two numbers per symbol, so that it can be drawn.</figcaption>
</figure>

They start scattered and end up together. So do the <a class="act" href="#z3-map" data-go='{"lit":"digits","play":true}'>digits</a> and the <a class="act" href="#z3-map" data-go='{"lit":"capitals","play":true}'>capitals</a>. I never told the model what a vowel is.

[Part 1]({{ site.baseurl }}{% post_url 2027-01-02-counting-letters-until-they-talk %}) ended on a problem. In a table of counts, every combination of letters is its own row, and whatever it learns about one says nothing about the others. Here's the way out. Give each letter a place. If a and o sit close together, then anything the model learns about one is nearly true of the other, and it can make a decent guess about a combination that it has never seen.

And [Part 2]({{ site.baseurl }}{% post_url 2027-01-02-teaching-a-number-which-way-to-move %}) gave us a way to find the places. They're numbers. Ask which way each should move.

## Install one thing {#setup}

The forty lines from Part 2 handle one number at a time. That's too slow now. [PyTorch](https://pytorch.org/get-started/locally/) does the same job on whole tables of numbers, and it has one built-in `backward` for everything. Install it with `pip install torch`. A graphics card isn't needed anywhere in this series.

The model will look at the last six letters. So the examples are rows of six numbers, one per letter, each with the number of the letter that came next. Call this file `embed.py`, or [download it]({{ '/assets/data/zero/embed.py' | relative_url }}).

```python
import math, torch
import torch.nn.functional as F
torch.manual_seed(1)

lines = open("blog.txt").read().split("\n")[:-1]
symbols = sorted(set("\n".join(lines)))
number = {c: i for i, c in enumerate(symbols)}
memory = 6

def examples(lines):
    X, Y = [], []
    for line in lines:
        s = [number[c] for c in "\n" * memory + line + "\n"]
        for i in range(memory, len(s)):
            X.append(s[i-memory:i])          # six letters
            Y.append(s[i])                   # the one that came next
    return torch.tensor(X), torch.tensor(Y)

test_X, test_Y = examples(lines[::10])
train_X, train_Y = examples([l for i, l in enumerate(lines) if i % 10])
print("questions", tuple(train_X.shape), "answers", tuple(train_Y.shape))
```

```text
questions (355706, 6) answers (355706,)
```

## The model {#model}

Three steps. Look up the places of the six letters and lay them side by side, which gives 48 numbers. Show those to 512 **detectors**. Each detector multiplies the 48 numbers by weights of its own, adds them up, and squashes the result to between −1 and 1. Then every symbol gets a score, which is a weighted sum of the detectors.

```python
place = torch.randn(82, 8) * 0.5             # eight coordinates per symbol
W1 = torch.randn(6 * 8, 512) * 0.3           # from coordinates to detectors
b1 = torch.zeros(512)
W2 = torch.randn(512, 82)                    # from detectors to scores
b2 = torch.zeros(82)
model = [place, W1, b1, W2, b2]

def scores(X):
    x = place[X].view(len(X), 6 * 8)         # look up six places, side by side
    h = torch.tanh(x @ W1 + b1)              # what do the detectors see?
    return h @ W2 + b2                       # a score for every symbol

def exam(X, Y):
    with torch.no_grad():
        return F.cross_entropy(scores(X), Y).item() / math.log(2)

print(sum(p.numel() for p in model), "numbers to learn")
print(f"before training: {exam(test_X, test_Y):.2f}")
```

```text
67810 numbers to learn
before training: 49.93
```

`@` multiplies every row of one table with every column of another and adds up, so one line handles all the detectors and all the examples together. `F.cross_entropy` is the cost from Part 2, softmax included. `torch.tanh` does the squashing. Without it the two sets of weights could be merged into one, and the detectors would add nothing.

This is a **neural network**. The places are called an **embedding**. Here it is after training. Write something and watch the detectors.

<figure class="fig wide quiet qk zr" id="z3-inside" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The model that embed.py trains, running in your browser. Each letter brings its eight coordinates. Each square is a detector, blue when it says yes and orange when it says no.</figcaption>
</figure>

I can't tell you what each detector is for. Nobody chose them. They're whatever turned out to help.

## Something is wrong already {#wrong}

Look at that number again. Before training, the model knows nothing, so it ought to score 6.36, the same as guessing blindly. It scores 49.93.

It isn't ignorant. It's sure of itself, and wrong. The random weights in `W2` make random scores, some of them very large, and after softmax a large score means near certainty. The first part of the training would go into teaching it to be less sure. So make the last layer quiet to begin with.

```python
W2 *= 0.01
print(f"with quiet scores: {exam(test_X, test_Y):.2f}")
```

```text
with quiet scores: 6.38
```

It's worth checking this number before you train anything. You know what blind guessing should cost, and if the model doesn't start there, something is off.

## Train it {#train}

```python
for p in model: p.requires_grad = True       # keep a tape for these
steps, rate = 20000, 0.003
adam = torch.optim.Adam(model)
for step in range(1, steps + 1):
    i = torch.randint(len(train_X), (256,))
    cost = F.cross_entropy(scores(train_X[i]), train_Y[i])
    adam.zero_grad()
    cost.backward()
    adam.param_groups[0]["lr"] = rate * (1 - step / steps)
    adam.step()
    if step % 5000 == 0:
        print(f"step {step:5}   {exam(test_X, test_Y):.2f}")
print(f"on text it learned from: {exam(train_X, train_Y):.2f}")
```

```text
step  5000   2.67
step 10000   2.55
step 15000   2.48
step 20000   2.42
on text it learned from: 2.18
```

That takes about a minute. It's the loop from Part 2: pick a batch, work out the cost, walk back, move. Only the moving is new. **Adam** keeps track of how large each number's slopes have been lately and gives each number a step to match, so the ones with faint slopes still get somewhere.

The size of the step is still up to you. Drag the slider to see the same model with seven different rates.

<figure class="fig wide quiet qk zr" id="z3-rate" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Questions per letter on the hidden paragraphs during the first 3,000 steps, with a rate that stays the same throughout.</figcaption>
</figure>

<a class="act" href="#z3-rate" data-go='{"on":0}'>Too small</a> and it crawls. <a class="act" href="#z3-rate" data-go='{"on":6}'>Too large</a> and it never settles. I know of no way to work out the right one in advance. You try a few, each about three times the last, and keep the best.

## What did it notice? {#alike}

Ask for the closest neighbors of a few symbols, this time with all eight coordinates.

```python
def nearest(c):
    away = (place - place[number[c]]).norm(dim=1)
    return " ".join(symbols[i] for i in away.argsort()[1:5])

for c in "7aTw,e": print(c, "is closest to", nearest(c))
```

```text
7 is closest to 6 8 5 4
a is closest to u A 2 0
T is closest to t G d N
w is closest to W d t m
, is closest to ; : > d
e is closest to + " y d
```

Digits are near digits. Three letters are near their own capitals, which look nothing alike to a computer. A comma is near a semicolon and a colon. But e is near nothing that makes sense. I suspect that it's so common that it gets a corner to itself, and that what's left nearby are rare symbols that hardly ever moved from where they started.

```python
def write(start="", length=200):
    text = "\n" * memory + start
    while len(text) < length:
        X = torch.tensor([[number[c] for c in text[-memory:]]])
        chances = F.softmax(scores(X)[0], dim=0)
        text += symbols[torch.multinomial(chances, 1)]
        if text[-1] == "\n": break
    return text.strip("\n")

print(write("The "))
```

```text
The stiller) a good and checked fachat set 51, dive why line bas reason. Tup: above partside apread the trawn like there and saps. Every points.
```

## Learning by heart {#by-heart}

There's a gap between 2.18 on paragraphs it learned from and 2.42 on new ones. Part 1 had the same gap, and much worse. A model with enough numbers can learn its text by heart, and then a lower cost on that text means nothing.

This is what it looks like with a model six times as large. Drag **Steps** to the right and stop where you think it's done.

<figure class="fig wide quiet qk zr" id="z3-fit" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>A larger version of the same network, 434,000 numbers in all. For a while both lines fall together.</figcaption>
</figure>

If you only watched the grey line, you'd never stop. <a class="act" href="#z3-fit" data-go='{"best":true}'>The blue line</a> is why one paragraph in ten stays hidden.

## Beaten by a counter {#beaten}

So how did we do? The network needs 2.42 questions per letter. The best plain table needed 2.50. And the careful counter from the end of Part 1, which uses no slopes and has no idea that a and o are alike, gets 2.21.

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The models of this series on the same 178 hidden paragraphs. Blue is the part you're reading.</figcaption>
</figure>

I'd expected the network to win. It does have an excuse. The counter keeps 138,000 counts and the network 68,000 numbers. But giving it more memory doesn't help either. With eight letters instead of six it got slightly worse in my tries.

I think the trouble is in `view(len(X), 6 * 8)`. The six places are laid side by side, and each position has weights of its own. If the model learns that "th" is usually followed by e, it learns that for the last two positions. When it wants to use "th" one letter further back, it has to learn it again. Every letter you add brings more weights, and no letter can look at another.

[Part 4]({{ site.baseurl }}{% post_url 2027-01-02-building-a-gpt-that-writes-like-this-blog %}) changes that. The letters will get to look back at each other and decide for themselves what matters. That's the idea behind the T in GPT, and it's the one that finally beats the counter.

<details class="methods" markdown="1">
<summary>Settings, the recorded runs, and what may differ on your machine</summary>

**Your numbers.** PyTorch doesn't promise the same random numbers or rounding on every version and processor. Expect the last digit to move, and the sample at the end to be another one. I used PyTorch 2.16 on a processor with four cores.

**The map** comes from a model with two coordinates per symbol and 256 detectors, trained for 10,000 steps at a rate of 0.005. It ends at 2.95 questions per letter. With two dimensions there isn't room for everything, so don't read too much into who sits next to whom.

**The learning rates** use the model of `embed.py` and a constant rate. The best one depends on how long you train.

**The large model** remembers eight letters and has 16 coordinates per symbol and 2,048 detectors, with a constant rate of 0.003. The grey line is measured on 40,000 random examples from the training paragraphs.

**Memory.** In shorter runs of 16,000 steps, six letters got 2.42 and eight got 2.50. Randomly switching off a part of the detectors during training, called dropout, helps with learning by heart in larger models. Here it only slowed things down.

**Where this comes from.** The design is Bengio and others' [neural probabilistic language model](https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf) from 2003, with letters in place of words. Karpathy builds the same one in the second part of his makemore videos.

</details>
