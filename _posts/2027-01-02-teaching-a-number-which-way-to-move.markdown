---
layout: post
title: "Teaching a number which way to move"
summary: "Part 2. Forty lines of plain Python that can train a model, and the slope that drives them."
description: >-
  Build a language model from zero, part 2. Write backpropagation in forty lines of plain Python, then let a table of
  zeros find the letter counts without counting.
tags: [language models, LLM, from scratch, zero to hero, tutorial, Python, backpropagation, autograd, gradient descent, micrograd]
excerpt: >-
  Start with a table that knows nothing. Ask which way each number should move to make the model a little less
  surprised, move them all, and repeat. Forty lines of Python do it, and nothing in them counts.
date: 2027-01-02 10:10:00 -0500
series: llm
image: /assets/social/teaching-a-number-which-way-to-move.png
links:
  - title: learn.py
    url: /blogs/assets/data/zero/learn.py
  - title: blog.txt
    url: /blogs/assets/data/zero/blog.txt
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/zero.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/zero-kit.js
  - /assets/js/zero-learn.js
---

In [Part 1]({{ site.baseurl }}{% post_url 2027-01-02-counting-letters-until-they-talk %}) we counted which letter follows which, and the counts turned out to be a language model. Here's a table that knows nothing. Press **Train**.

<figure class="fig wide quiet qk zr" id="z2-train" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Each small square is a pair of letters, as in Part 1. The left table trains in your browser on random pairs from the blog. The dashed line is the score that counting got. Lower is better.</figcaption>
</figure>

It ends up with almost the same table, and nothing in the training loop counts. The loop looks at 256 pairs of letters, asks every number in the table which way it should move to be less wrong, and moves them all a little. Then it does that again, 2,000 times.

We don't need this for letter pairs. But counting only works when the answer is a table of counts. Moving numbers in the right direction works for nearly anything, and every model in the rest of this series learns this way. So do the big ones.

We'll build it twice. First for one number, then for all of them.

## One number {#one-number}

Save this as `learn.py` next to [blog.txt]({{ '/assets/data/zero/blog.txt' | relative_url }}), or [take the finished file]({{ '/assets/data/zero/learn.py' | relative_url }}).

```python
import math, random

lines = open("blog.txt").read().split("\n")[:-1]
symbols = sorted(set("\n".join(lines)))

def pairs(lines):
    found = []
    for line in lines:
        s = "\n" + line + "\n"
        found += zip(s, s[1:])
    return found

test = pairs(lines[::10])
train = pairs([l for i, l in enumerate(lines) if i % 10])
print(len(train), "pairs, and the first few are", train[:3])
```

```text
355706 pairs, and the first few are [('\n', 'I'), ('I', 'f'), ('f', ' ')]
```

The table now holds **scores** instead of counts. A score can be any number, and higher means more likely. To turn a row of scores into chances, raise $$e$$ (about 2.718) to each of them and divide by the total:

$$
\text{chance of } b = \frac{e^{\,\text{score of } b}}{\text{sum of } e^{\,\text{score}} \text{ over the row}}
$$

That makes every chance positive and makes them add up to one, whatever the scores are. The recipe is called **softmax**.

Take the row for q. Leave the other 81 scores at zero and turn only the one for u. In the blog, u came next 241 times out of 253. How high should its score be?

<figure class="fig wide quiet qk zr" id="z2-slope" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The cost of the q row as the score of u changes. The short line shows the slope where you are. Drag the dot, or let it take steps.</figcaption>
</figure>

You can see the bottom of the valley. The program can't. All it can do is stand somewhere and feel which way is down. So it measures the slope, steps the other way, and measures again.

```python
def cost(score):                     # u came after q 241 times out of 253
    u = math.exp(score) / (math.exp(score) + 81)
    other = 1 / (math.exp(score) + 81)
    return -(241 * math.log2(u) + 12 * math.log2(other)) / 253

score = 0.0
for step in range(6):
    slope = (cost(score + 0.001) - cost(score)) / 0.001
    print(f"score {score:5.2f}   cost {cost(score):.2f}   slope {slope:+.2f}")
    score -= 3 * slope
```

```text
score  0.00   cost 6.36   slope -1.36
score  4.07   cost 1.53   slope -0.77
score  6.38   cost 0.62   slope -0.11
score  6.69   cost 0.60   slope -0.06
score  6.88   cost 0.59   slope -0.04
score  7.01   cost 0.58   slope -0.03
```

This is **gradient descent**. The 3 is how far to go for each unit of slope, and it's called the **learning rate**. Nobody tells you what it should be. Try <a class="act" href="#z2-slope" data-go='{"size":0.5,"steps":6}'>small steps</a> and you'll be walking all day. Try <a class="act" href="#z2-slope" data-go='{"size":12,"steps":6}'>large ones</a> and the first step flies over the valley to the far side, where the ground is so flat that it takes ages to come back.

## Six thousand numbers {#all-of-them}

I found that slope by nudging the score by a thousandth and measuring the cost again. The full table has 82 × 82 = 6,724 scores. Nudging each one means doing the whole calculation 6,724 times, and then we've taken one step. The model in Part 4 has over 800,000 numbers.

There's a way to get every slope from a single calculation. It rests on one fact. If b moves twice as fast as a, and c moves three times as fast as b, then c moves six times as fast as a. Slopes along a chain multiply.

Any calculation is a chain of small steps, and for each small step the rate is easy. So do the calculation once, remember what was made from what, and walk back from the end, multiplying as you go. Press **Next** to follow one.

<figure class="fig wide quiet qk zr" id="z2-graph" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The cost when there are only two letters, u and i, and u came next. Numbers are worked out from left to right. Slopes, in blue, are worked out from right to left.</figcaption>
</figure>

Look at <a class="act" href="#z2-graph" data-go='{"at":9,"u":1,"i":2}'>the last step</a>. The letter u is used in two places, so it gets two slopes, and they add up. The sum is its chance minus one. The slope of i is its chance minus zero. So for every letter, **the slope is what the model expected minus what happened**. If the model gave u 27% and u came, push u up by the missing 73%. I find it lovely that so much arithmetic ends in something you could have guessed.

Here it is as a program.

```python
tape = []                            # every number, in the order it was made

class Value:
    def __init__(self, data, parents=(), rates=()):
        self.data = data             # the number
        self.slope = 0.0             # how fast the cost moves when it moves
        self.parents = parents       # the numbers it was made from
        self.rates = rates           # how fast it moves when each of those moves
        tape.append(self)

    def __add__(self, other):
        return Value(self.data + other.data, (self, other), (1, 1))

    def __sub__(self, other):
        return Value(self.data - other.data, (self, other), (1, -1))

    def __mul__(self, other):
        return Value(self.data * other.data, (self, other), (other.data, self.data))

    def exp(self):
        return Value(math.exp(self.data), (self,), (math.exp(self.data),))

    def log(self):
        return Value(math.log(self.data), (self,), (1 / self.data,))

def backward(cost):
    cost.slope = 1.0
    for value in reversed(tape):
        for parent, rate in zip(value.parents, value.rates):
            parent.slope += value.slope * rate
```

A `Value` is a number that remembers where it came from. Each operation makes a new one and writes down its parents and the rates. `backward` starts at the cost and goes through the tape in reverse. A number is always made after its parents, so by the time we reach it, everything that used it has already reported back. This is called **backpropagation**.

Does it work? Ask it for the slopes in the figure, then get them the slow way, by nudging.

```python
u, i = Value(1.0), Value(2.0)
backward((u.exp() + i.exp()).log() - u)
print(f"slopes {u.slope:+.3f} and {i.slope:+.3f}")

def by_hand(u, i): return math.log(math.exp(u) + math.exp(i)) - u
print(f"nudged {(by_hand(1.001, 2) - by_hand(1, 2)) / 0.001:+.3f}",
      f"and {(by_hand(1, 2.001) - by_hand(1, 2)) / 0.001:+.3f}")
```

```text
slopes -0.731 and +0.731
nudged -0.731 and +0.731
```

## Train the table {#train}

Now the whole thing. Start every score at zero, which gives each symbol the same chance.

```python
table = {a: {b: Value(0.0) for b in symbols} for a in symbols}

def exam(pairs):
    chances = {}
    for a, row in table.items():
        total = sum(math.exp(v.data) for v in row.values())
        chances[a] = {b: math.exp(v.data) / total for b, v in row.items()}
    return -sum(math.log2(chances[a][b]) for a, b in pairs) / len(pairs)
```

Then four things, over and over. Pick some pairs. Work out the cost. Walk back to get the slopes. Move every score a little way downhill.

```python
steps, size = 2000, 256
random.seed(1)
print(f"step    0   {exam(test):.2f}")
for step in range(1, steps + 1):
    tape.clear()
    cost, totals = Value(0.0), {}
    for a, b in random.choices(train, k=size):
        if a not in totals:          # add up each row only once
            total = Value(0.0)
            for v in table[a].values(): total = total + v.exp()
            totals[a] = total.log()
        cost = cost + totals[a] - table[a][b]
    backward(cost * Value(1 / size / math.log(2)))

    rate = 60 * (1 - step / steps)
    for row in table.values():
        for v in row.values():
            v.data -= rate * v.slope
            v.slope = 0.0
    if step % 400 == 0: print(f"step {step:4}   {exam(test):.2f}")

row = {b: math.exp(v.data) for b, v in table["q"].items()}
print(f"after q, u: {row['u'] / sum(row.values()):.0%}")
```

```text
step    0   6.36
step  400   3.83
step  800   3.71
step 1200   3.68
step 1600   3.66
step 2000   3.64
after q, u: 96%
```

It takes about 15 seconds. Counting got 3.62 and 95%. We got 3.64 and 96% with no counting, no libraries and no idea what the answer should be.

A few lines there deserve a word. The 256 random pairs are a **batch**. Their slopes are only a rough guess at the slopes for the whole blog, but they're a thousand times cheaper, and many rough steps beat a few perfect ones. Dividing by `math.log(2)` turns the cost into yes-or-no questions. And the learning rate shrinks as we go, because near the bottom big steps only kick the scores around. Press <a class="act" href="#z2-train" data-go='{"rate":400}'>Large</a> in the first figure to see what happens when it starts too big.

## The bug everybody writes {#bug}

In `backward`, change `+=` to `=` and run it again. There's no error message. The slopes come out as numbers, the scores move, and after 2,000 steps the exam still says 6.36. It has learned nothing.

A number that's used in two places needs both slopes, and with `=` the second overwrites the first. This is what makes training models awkward. When ordinary code is wrong it usually crashes. When this code is wrong it just learns badly, or not at all, and leaves you to work out why. That's the reason for the check by nudging. I'd write it before anything else.

## What we gained {#gained}

On the ladder, nothing. It's the same kind of table with the same one letter of memory, and it has landed a hair above the count.

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The models of this series on the same 178 hidden paragraphs. Blue is the part you're reading.</figcaption>
</figure>

But look at what the loop needs. It needs a calculation made of steps whose rates we know, and a cost at the end. It doesn't care that the calculation is a table. We could put anything in the middle, as long as it's built from pluses, times and a few others, and the same forty lines would find out which way to turn every number in it.

So what should go in the middle? In [Part 3]({{ site.baseurl }}{% post_url 2027-01-02-giving-every-letter-a-place-on-a-map %}) it'll be a model that can tell when two letters are alike.

<details class="methods" markdown="1">
<summary>Details, and how this compares with PyTorch</summary>

**The forty lines** are close to Andrej Karpathy's [micrograd](https://github.com/karpathy/micrograd), which has the same idea with a few more operations. He sorts the numbers by what depends on what. I use the order in which they were made, which comes to the same thing and is shorter.

**In your browser.** The first figure takes the same steps with the same batch size and learning rates, but draws different random pairs. It uses the shortcut from the third figure, chance minus what happened, instead of a tape. That makes it fast enough to watch.

**Why not exactly 3.62?** The training is short, and rare rows are seldom picked. A capital Q appears 15 times in the whole training text, so its row barely moves in 2,000 steps. With more steps the gap keeps closing.

**Rounding.** The nudge of 0.001 gives a slope that is slightly off, by about half the nudge times the curve. Here that doesn't show in three decimals.

</details>
