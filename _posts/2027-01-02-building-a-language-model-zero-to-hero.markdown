---
layout: post
title: "Building a language model, zero to hero"
summary: "Six short programs, from counting letters to a GPT that takes requests. You can run every line on a laptop."
description: >-
  Build a language model from scratch in Python, in one sitting or six. Counting letters, backpropagation, embeddings,
  attention and a GPT, a tokenizer, fine-tuning and rewards. Every line runs on a laptop.
tags: [language models, LLM, from scratch, zero to hero, tutorial, Python, PyTorch, backpropagation, embeddings, attention, transformer, GPT, tokenizer, BPE, fine-tuning, RLHF, Karpathy]
excerpt: >-
  Press a button and a machine writes the next letter. It writes badly, but it's a language model. Six short programs
  turn it into a GPT that does what you ask, and into one that cheats.
date: 2027-01-02 10:00:00 -0500
image: /assets/social/building-a-language-model-zero-to-hero.png
links:
  - title: blog.txt
    url: /blogs/assets/data/zero/blog.txt
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/zero.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/zero-kit.js
  - /assets/js/zero-count.js
  - /assets/js/zero-learn.js
  - /assets/js/zero-embed.js
  - /assets/js/zero-gpt.js
  - /assets/js/zero-pieces.js
  - /assets/js/zero-assistant.js
---

Press **Next letter** a few times. Then press **Keep writing**.

<figure class="fig wide quiet qk zr" id="z1-write" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>The machine sees only the last letter, in blue. Each bar is how often a letter came next in 1,602 paragraphs of this blog. It rolls dice weighted by the bars. Press a bar to choose for it.</figcaption>
</figure>

It's a terrible writer. It's also a language model. It looks at some text, puts a chance on everything that could come next, rolls dice, and does it again. ChatGPT runs the same loop. What it has is much better bars.

This page gets from that machine to [a GPT that takes requests](#assistant) and runs in your browser. It's six programs. Each one fixes something the one before got wrong, and you can run all of them on a laptop without a graphics card. It's long, but every chapter ends with something that works, so you can stop after any of them and come back.

You need to be able to read a `for` loop. I'll explain everything else when it comes up. The route follows Andrej Karpathy's [Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html), a set of videos that goes deeper than I do here. What's different is the text. The models on this page learn to write from this blog.

CHAPTERTABLE

## Get one file {#setup}

Put [blog.txt]({{ '/assets/data/zero/blog.txt' | relative_url }}) in an empty folder. It's every paragraph I'd published here up to yesterday, one per line, 394,000 characters in all. Every chapter adds one program next to it.

## 1. Count letters {#count}

Make a file called `count.py` and paste the blocks below into it as you read, or [download the finished one]({{ '/assets/data/zero/count.py' | relative_url }}). Run it with `python3 count.py`. There's nothing to install.

```python
import math, random
from collections import Counter, defaultdict

lines = open("blog.txt").read().split("\n")[:-1]
test = lines[::10]                                   # every tenth paragraph
train = [l for i, l in enumerate(lines) if i % 10]   # all the others
symbols = sorted(set("\n".join(lines)))
print(len(train), "to learn from,", len(test), "for the exam,",
      len(symbols), "symbols")
```

```text
1602 to learn from, 178 for the exam, 82 symbols
```

I hide every tenth paragraph. The model never learns from those, so later they can tell us whether it learned something or memorized it. The 82 symbols are capital and small letters, digits, punctuation, the space and the line break.

### One letter of memory {#tally}

Walk through the text. For every letter, write down which letter came next.

```python
def learn(n):
    table = defaultdict(Counter)
    for line in train:
        s = "\n" * n + line + "\n"         # a line break marks both ends
        for i in range(n, len(s)):
            table[s[i-n:i]][s[i]] += 1     # this letter came after those n
    return table

table = learn(1)
print(table["q"].most_common(3))
print(table["t"].most_common(3))
```

```text
[('u', 241), ('i', 8), ('l', 2)]
[('h', 6696), (' ', 5060), ('e', 2282)]
```

That's the whole model. `n` is how many letters it remembers, and for now it's one. The line breaks at both ends let it learn how paragraphs start and when to stop.

Here's the part of the table for small letters. <span class="only-hover">Move over it</span><span class="only-touch">Tap it</span> and look for dark squares. <a class="act" href="#z1-table" data-go='{"pair":["q","u"]}'>After q</a> there is almost no choice. The i is from "qi", because I've written about Go and xiangqi. <a class="act" href="#z1-table" data-go='{"pair":["v","e"]}'>After v</a> it's nearly always e. Vowels are open to anything.

<figure class="fig wide quiet qk zr" id="z1-table" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Rows are the letter that was there, columns the letter that came next. Darker means more often. The underscore is a space.</figcaption>
</figure>

### Roll the dice {#dice}

To write, look up the row for the last letter, pick from it by weight, and repeat.

```python
def write(table, n, length=150):
    text = "\n" * n
    while len(text) < length:
        row = table[text[-n:]]
        text += random.choices(list(row), row.values())[0]
        if text[-1] == "\n": text += "\n" * (n-1)
    return text.strip("\n")

random.seed(3)
print(write(table, 1))
```

```text
TheranglinAlund ofris, ingn wis. d Khe ad o to iodsn.le egule ulin.latorot. A we-66Ther a ingn Hiendsthoge.
Thul per AI ove winghrome s ste bons ate 
```

It has picked up that words are a few letters long and that a capital follows a full stop. Every pair of letters looks fine. No word does.

Why dice, and why not always take the tallest bar? Try it above by pressing the first bar every time. You'll soon be going round in circles.

### Put a number on it {#surprise}

"Looks a bit like English" won't tell us whether a change helped. We need a score.

Think of a game of yes-or-no questions. If there are two equally likely answers, one good question settles it. Four take two questions, eight take three. In general a thing with chance $$p$$ takes $$-\log_2 p$$ questions, and the usual name for one question is a **bit**.

So let the model put its chances on the next letter of a real sentence, then show it the letter. If it had said 50%, charge it one question. If it had said 1%, charge it almost seven. Do that for every letter and take the average.

<figure class="fig wide quiet qk zr" id="z1-bits" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>A sentence from the hidden paragraphs. Each bar is how many questions that letter cost. Orange ones took more than eight.</figcaption>
</figure>

Start with <a class="act" href="#z1-bits" data-go='{"n":0}'>no memory</a>, where the model only knows that e is common and z is rare. Then give it <a class="act" href="#z1-bits" data-go='{"n":1}'>one letter</a>, then <a class="act" href="#z1-bits" data-go='{"n":3}'>three</a>. The ends of words get cheap first. Once you've seen "th", the e is nearly free.

```python
def chance(table, before, letter):
    row = table.get(before, {})
    total = sum(row.values()) + 0.01 * len(symbols)
    return (row.get(letter, 0) + 0.01) / total

def exam(table, n, lines):
    total = letters = 0
    for line in lines:
        s = "\n" * n + line + "\n"
        for i in range(n, len(s)):
            total += -math.log2(chance(table, s[i-n:i], s[i]))
            letters += 1
    return total / letters

print(round(math.log2(len(symbols)), 2), "if every symbol is equally likely")
print(round(exam(table, 1, test), 2), "after remembering one letter")
```

```text
6.36 if every symbol is equally likely
3.62 after remembering one letter
```

The `0.01` is there because some pairs never came up. Without it their chance would be zero, and a zero costs infinitely many questions. So every pair gets a hundredth of a count for free.

From 6.36 to 3.62 by counting pairs. This number is the score for the rest of this page. Every model takes the same exam, on the same 178 paragraphs.

### Remember more {#memory}

One letter of memory is very little. The program already takes any `n`, so let's turn it up.

```python
for n in range(1, 8):
    table = learn(n)
    print(n, "letters:", f"{exam(table, n, train):.2f} learned,",
          f"{exam(table, n, test):.2f} new")
```

```text
1 letters: 3.62 learned, 3.62 new
2 letters: 2.85 learned, 2.95 new
3 letters: 2.14 learned, 2.50 new
4 letters: 1.67 learned, 2.55 new
5 letters: 1.40 learned, 2.97 new
6 letters: 1.22 learned, 3.56 new
7 letters: 1.10 learned, 4.14 new
```

The first column is the score on paragraphs it counted, the second on the hidden ones. Drag **Memory** from left to right and read the samples.

<figure class="fig wide quiet qk zr" id="z1-memory" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Lower is better. In the sample, blue letters are the ones where the table offered a choice. Everywhere else only one letter had ever followed, so the machine was copying.</figcaption>
</figure>

With <a class="act" href="#z1-memory" data-go='{"n":3}'>three letters</a> it makes up words that could be English. With <a class="act" href="#z1-memory" data-go='{"n":7}'>seven</a> it writes real words in something like real order, and the sample turns mostly grey. It's reciting. On paragraphs it has read it needs 1.10 questions a letter. On new ones it needs 4.14, which is worse than remembering a single letter.

The reason is that seven letters can be arranged in more ways than any blog will ever use. In 38% of the places in the hidden paragraphs, the last seven letters are a combination that the table has never seen, and then it knows nothing at all.

People knew this long before computers could do it. In 1948 [Claude Shannon](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf) wrote sentences this way by hand. He opened a book at random, found the letters he had, and copied down the one that came next. The figure above does the same with `blog.txt`.

### What counting can't do {#limits}

You can count more cleverly. When seven letters have never been seen, fall back to six, then five. That brings the score to 2.21, and for decades good language models worked this way. Keep that number in mind. It will embarrass the next two chapters.

But no amount of cleverness changes what a table is. "The cat sat" and "the dog sat" are two different rows. Whatever it learns about one says nothing about the other. To do better, the model has to notice that some things are alike.

For that we need a model with parts that can be adjusted, and a way to adjust them. So we throw the counts away. We start with a table that knows nothing and let it find these same numbers by itself. It's a strange thing to want, since we already have them. But the method that finds them is the one that trains every model after this.

## 2. Ask which way to move {#learn}

Here's a table that knows nothing. Press **Train**.

<figure class="fig wide quiet qk zr" id="z2-train" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Each small square is a pair of letters, as in the table above. The left one trains in your browser on random pairs from the blog. The dashed line is the score that counting got. Lower is better.</figcaption>
</figure>

It ends up with almost the same table, and nothing in the training loop counts. The loop looks at 256 pairs of letters, asks every number in the table which way it should move to be less wrong, and moves them all a little. Then it does that again, 2,000 times.

We don't need this for letter pairs. But counting only works when the answer is a table of counts. Moving numbers in the right direction works for nearly anything, and every model from here on learns this way. So do the big ones.

We'll build it twice. First for one number, then for all of them.

### One number {#one-number}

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

### Six thousand numbers {#all-of-them}

I found that slope by nudging the score by a thousandth and measuring the cost again. The full table has 82 × 82 = 6,724 scores. Nudging each one means doing the whole calculation 6,724 times, and then we've taken one step. The model in chapter 4 has over 800,000 numbers.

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

### Train the table {#train-table}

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

A few lines there deserve a word. The 256 random pairs are a **batch**. Their slopes are only a rough guess at the slopes for the whole blog, but they're a thousand times cheaper, and many rough steps beat a few perfect ones. Dividing by `math.log(2)` turns the cost into yes-or-no questions. And the learning rate shrinks as we go, because near the bottom big steps only kick the scores around. Press <a class="act" href="#z2-train" data-go='{"rate":400}'>Large</a> in the figure at the start of this chapter to see what happens when the steps are too big.

### The bug everybody writes {#bug}

In `backward`, change `+=` to `=` and run it again. There's no error message. The slopes come out as numbers, the scores move, and after 2,000 steps the exam still says 6.36. It has learned nothing.

A number that's used in two places needs both slopes, and with `=` the second overwrites the first. This is what makes training models awkward. When ordinary code is wrong it usually crashes. When this code is wrong it just learns badly, or not at all, and leaves you to work out why. That's the reason for the check by nudging. I'd write it before anything else.

### What we gained {#gained}

On the exam, nothing. It's the same kind of table with the same one letter of memory, and it has landed a hair above the count.

But look at what the loop needs. It needs a calculation made of steps whose rates we know, and a cost at the end. It doesn't care that the calculation is a table. We could put anything in the middle, as long as it's built from pluses, times and a few others, and the same forty lines would find out which way to turn every number in it.

So what should go in the middle? A model that can tell when two letters are alike.

## 3. Give every letter a place {#embed}

Press **Train** and keep an eye on the vowels.

<figure class="fig wide quiet qk zr" id="z3-map" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Every symbol in the blog has two numbers, so it has a place on this map. Training moves the places around to make the next letter easier to guess. Recorded from a model that gets only two numbers per symbol, so that it can be drawn.</figcaption>
</figure>

They start scattered and end up together. So do the <a class="act" href="#z3-map" data-go='{"lit":"digits","play":true}'>digits</a> and the <a class="act" href="#z3-map" data-go='{"lit":"capitals","play":true}'>capitals</a>. I never told the model what a vowel is.

Chapter 1 ended on a problem. In a table of counts, every combination of letters is its own row, and whatever it learns about one says nothing about the others. Here's the way out. Give each letter a place. If a and o sit close together, then anything the model learns about one is nearly true of the other, and it can make a decent guess about a combination that it has never seen.

And chapter 2 gave us a way to find the places. They're numbers. Ask which way each should move.

### Install one thing {#torch}

The forty lines from chapter 2 handle one number at a time. That's too slow now. [PyTorch](https://pytorch.org/get-started/locally/) does the same job on whole tables of numbers, and it has one built-in `backward` for everything. Install it with `pip install torch`. A graphics card isn't needed anywhere on this page.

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

### The model {#network}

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

`@` multiplies every row of one table with every column of another and adds up, so one line handles all the detectors and all the examples together. `F.cross_entropy` is the cost from chapter 2, softmax included. `torch.tanh` does the squashing. Without it the two sets of weights could be merged into one, and the detectors would add nothing.

This is a **neural network**. The places are called an **embedding**. Here it is after training. Write something and watch the detectors.

<figure class="fig wide quiet qk zr" id="z3-inside" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The model that embed.py trains, running in your browser. Each letter brings its eight coordinates. Each square is a detector, blue when it says yes and orange when it says no.</figcaption>
</figure>

I can't tell you what each detector is for. Nobody chose them. They're whatever turned out to help.

### Something is wrong already {#wrong}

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

### Train the network {#train-network}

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

That takes about a minute. It's the same loop: pick a batch, work out the cost, walk back, move. Only the moving is new. **Adam** keeps track of how large each number's slopes have been lately and gives each number a step to match, so the ones with faint slopes still get somewhere.

The size of the step is still up to you. Drag the slider to see the same model with seven different rates.

<figure class="fig wide quiet qk zr" id="z3-rate" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Questions per letter on the hidden paragraphs during the first 3,000 steps, with a rate that stays the same throughout.</figcaption>
</figure>

<a class="act" href="#z3-rate" data-go='{"on":0}'>Too small</a> and it crawls. <a class="act" href="#z3-rate" data-go='{"on":6}'>Too large</a> and it never settles. I know of no way to work out the right one in advance. You try a few, each about three times the last, and keep the best.

### What did it notice? {#alike}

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

### Learning by heart {#by-heart}

There's a gap between 2.18 on paragraphs it learned from and 2.42 on new ones. Counting had the same gap, and much worse. A model with enough numbers can learn its text by heart, and then a lower cost on that text means nothing.

This is what it looks like with a model six times as large. Drag **Steps** to the right and stop where you think it's done.

<figure class="fig wide quiet qk zr" id="z3-fit" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>A larger version of the same network, 434,000 numbers in all. For a while both lines fall together.</figcaption>
</figure>

If you only watched the grey line, you'd never stop. <a class="act" href="#z3-fit" data-go='{"best":true}'>The blue line</a> is why one paragraph in ten stays hidden.

### Beaten by a counter {#beaten}

So how did we do? The network needs 2.42 questions per letter. The best plain table needed 2.50. And the careful counter from the end of chapter 1, which uses no slopes and has no idea that a and o are alike, gets 2.21.

I'd expected the network to win. It does have an excuse. The counter keeps 138,000 counts and the network 68,000 numbers. But giving it more memory doesn't help either. With eight letters instead of six it got slightly worse in my tries.

I think the trouble is in `view(len(X), 6 * 8)`. The six places are laid side by side, and each position has weights of its own. If the model learns that "th" is usually followed by e, it learns that for the last two positions. When it wants to use "th" one letter further back, it has to learn it again. Every letter you add brings more weights, and no letter can look at another.

The next model changes that. The letters will get to look back at each other and decide for themselves what matters. That's the idea behind the T in GPT, and it's the one that finally beats the counter.

## 4. Let the letters look back {#gpt}

Type the start of a sentence, or just press **Keep writing**.

<figure class="fig wide quiet qk zr" id="z4-write" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>A GPT with 829,266 numbers that learned to write from this blog. It runs in your browser, one letter at a time. Heat decides how adventurous the dice are.</figcaption>
</figure>

It's nonsense, but it's my kind of nonsense. The words are real, mostly. The commas are in sensible places. It talks about games and proofs and percentages.

It's built like the big ones. GPT stands for generative pre-trained transformer, and the transformer is what we're adding today. The network in chapter 3 laid six letters side by side, each in a fixed slot, and lost to a program that counts. This one remembers 128 letters. What makes that possible is that each letter can look back over the others and choose which ones matter.

### Asking and answering {#asking}

Say the model has read "pandas" and is working out what comes next. Letters so far: p, a, n, d, a, s. Maybe it would help to know what the last vowel was.

In **attention**, each letter has three short lists of numbers. Its **query** says what it's looking for. Its **key** says what it is. Its **value** is what it passes on to anyone who's interested. All three are worked out from the letter by weights that are learned, like everything else here.

A query is compared with the key of every letter so far by multiplying them number by number and adding up. When both point the same way the result is large. Softmax turns the results into shares, and the answer is a mix of the values in those shares.

If lists have two numbers, they're arrows. Drag the blue one.

<figure class="fig wide quiet qk zr" id="z4-mix" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>I made these keys up. Left and right is how much a letter is a vowel, up and down is how recent it is. The bars are the shares that the letters get.</figcaption>
</figure>

Point it <a class="act" href="#z4-mix" data-go='{"q":[3,0]}'>at the vowels</a> and the two a's share the answer. Ask for <a class="act" href="#z4-mix" data-go='{"q":[2.5,1.8]}'>a recent vowel</a> and the second a takes most of it. <a class="act" href="#z4-mix" data-go='{"q":[0.3,0.1]}'>Make the arrow short</a> and everyone gets about the same. In the real model the lists have 32 numbers, and nobody decides what the directions mean.

Notice what isn't there. No letter has a fixed slot. "The last vowel" works the same wherever the vowel was. That's what the last network couldn't do.

### Write attention down {#attention}

The start of `gpt.py` is familiar by now. ([The finished file]({{ '/assets/data/zero/gpt.py' | relative_url }}).)

```python
import math, torch
import torch.nn as nn
import torch.nn.functional as F
torch.manual_seed(1)

lines = open("blog.txt").read().split("\n")[:-1]
symbols = sorted(set("\n".join(lines)))
number = {c: i for i, c in enumerate(symbols)}

def encode(text): return torch.tensor([number[c] for c in text])
def decode(ids): return "".join(symbols[i] for i in ids)

test = "\n" + "\n".join(lines[::10]) + "\n"
train = "\n" + "\n".join(l for i, l in enumerate(lines) if i % 10) + "\n"
```

And here's attention.

```python
class Attention(nn.Module):
    def __init__(self, width, heads, memory):
        super().__init__()
        self.heads = heads
        self.query = nn.Linear(width, width, bias=False)   # what am I looking for?
        self.key = nn.Linear(width, width, bias=False)     # what am I?
        self.value = nn.Linear(width, width, bias=False)   # what do I pass on?
        self.mix = nn.Linear(width, width)
        self.register_buffer("future", torch.ones(memory, memory).triu(1).bool())

    def forward(self, x):
        batch, time, width = x.shape
        def split(y):                                      # one slice per head
            return y.view(batch, time, self.heads, -1).transpose(1, 2)
        q, k, v = split(self.query(x)), split(self.key(x)), split(self.value(x))
        match = q @ k.transpose(2, 3) / math.sqrt(width // self.heads)
        match = match.masked_fill(self.future[:time, :time], -math.inf)
        share = F.softmax(match, dim=-1)
        return self.mix((share @ v).transpose(1, 2).reshape(batch, time, width))
```

It handles a whole stretch of text at once. Every letter asks its question at the same time, and `q @ k` compares all the queries with all the keys in one multiplication. The result is a square table with a row for each letter that asks and a column for each letter that answers. Dividing by the square root of the length keeps the numbers from growing with the size of the lists.

There are four of these side by side, called **heads**, so that a letter can look for four different things.

Then the line with `future`. We train on text that's already written, and every letter in it is guessed from the ones before. So a letter must not look ahead. `masked_fill` sets those matches to minus infinity, which softmax turns into a share of zero.

I wanted to see what happens without that line. After 200 steps the cost had dropped to 0.1, a score no honest model of this size could dream of. Each letter was copying the answer from its neighbor to the right. Then I asked it to go on from "The ". It wrote "e" and stopped. There was nothing to the right to copy.

If your model ever looks far too good, check whether it can see the answers.

### The rest of the block {#block}

```python
class Block(nn.Module):
    def __init__(self, width, heads, memory, drop):
        super().__init__()
        self.look = Attention(width, heads, memory)
        self.think = nn.Sequential(nn.Linear(width, 4 * width), nn.GELU(),
                                   nn.Linear(4 * width, width))
        self.norm1, self.norm2 = nn.LayerNorm(width), nn.LayerNorm(width)
        self.drop = nn.Dropout(drop)

    def forward(self, x):
        x = x + self.drop(self.look(self.norm1(x)))        # gather from the past
        return x + self.drop(self.think(self.norm2(x)))    # work on it alone
```

A block does two things. First the letters look at each other, then each one works on what it got, by itself, in a small network like the one in chapter 3.

The `x +` matters more than it looks. Each step adds something to what was there instead of replacing it. So slopes can travel back from the last block to the first without being mangled on the way. `LayerNorm` keeps the numbers at a steady size, and `Dropout` switches off a random tenth of them during training, which makes it harder to learn things by heart.

Stack four blocks, put a lookup at the front and scores at the back, and it's a GPT.

```python
class GPT(nn.Module):
    def __init__(self, symbols, width=128, heads=4, layers=4, memory=128, drop=0.1):
        super().__init__()
        self.memory = memory
        self.symbol = nn.Embedding(symbols, width)         # which letter
        self.place = nn.Embedding(memory, width)           # how far along
        self.blocks = nn.Sequential(*[Block(width, heads, memory, drop)
                                      for _ in range(layers)])
        self.norm = nn.LayerNorm(width)
        self.scores = nn.Linear(width, symbols)
        for p in self.parameters():
            if p.dim() == 2: nn.init.normal_(p, std=0.02)  # start quiet

    def forward(self, ids):
        x = self.symbol(ids) + self.place(torch.arange(ids.shape[1]))
        return self.scores(self.norm(self.blocks(x)))
```

There are two lookups. One is the letter's place on the map, from chapter 3. The other depends only on how far along the letter is. Attention itself has no sense of order, because a mix of values is the same whichever way you shuffle them. So the position has to be added to the letter.

### Train the GPT {#train-gpt}

The training loop is the one we know. Each batch is 32 stretches of 128 letters, and each stretch is 128 examples at once, because every letter in it has a next one.

```python
def fit(model, ids, steps, rate, report):
    adam = torch.optim.AdamW(model.parameters())
    for step in range(1, steps + 1):
        starts = torch.randint(len(ids) - model.memory, (32,))
        window = torch.stack([ids[i:i + model.memory + 1] for i in starts])
        scores = model(window[:, :-1])
        cost = F.cross_entropy(scores.flatten(0, 1), window[:, 1:].flatten())
        adam.zero_grad()
        cost.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        adam.param_groups[0]["lr"] = rate * min(step / 100, 1 - step / steps)
        adam.step()
        if step % (steps // 5) == 0: report(step)
```

Two things are new. `clip_grad_norm_` puts a limit on any single step, in case a strange batch tries to throw the model off. And the rate starts low for the first 100 steps and then climbs, since the earliest slopes are the least trustworthy.

The exam takes some care. A letter at the start of a window has little to look back on, so I slide the window by half its length and count only the second half.

```python
@torch.no_grad()
def exam(model, ids):
    model.eval()                                           # dropout off
    half, total = model.memory // 2, 0.0
    for i in range(0, len(ids) - 1, half):
        start = max(0, i - half)
        window = ids[start:i + half + 1]
        scores = model(window[None, :-1])[0]
        costs = F.cross_entropy(scores, window[1:], reduction="none")
        total += costs[i - start:].sum().item()
    model.train()
    return total / math.log(2)                             # questions in all
```

Writing is the same loop as in chapter 1. The `heat` is new. Dividing the scores by a number below one makes the tall bars taller, and the dice more careful.

```python
@torch.no_grad()
def write(model, ids, length=300, heat=0.8):
    model.eval()
    while len(ids) < length:
        scores = model(ids[None, -model.memory:])[0, -1]
        chances = F.softmax(scores / heat, dim=0)
        ids = torch.cat([ids, torch.multinomial(chances, 1)])
        if ids[-1] == 0: break                             # a line break
    model.train()
    return ids
```

Everything from here on runs only when you start this file yourself. Chapter 5 borrows the rest.

```python
if __name__ == "__main__":
    model = GPT(len(symbols))
    print(sum(p.numel() for p in model.parameters()), "numbers to learn")
    exam_ids = encode(test)
    def report(step):
        print(f"step {step}   {exam(model, exam_ids) / (len(exam_ids) - 1):.2f}", flush=True)
    fit(model, encode(train), steps=5000, rate=0.005, report=report)
    torch.save(model.state_dict(), "gpt.pt")
    for start in ["The ", "I ", "In Minecraft"]:
        print(decode(write(model, encode("\n" + start))).strip())
```

```text
PRINTS
```

That's TRAINTIME on four processor cores. RESULTS

Go back to the figure at the start of this chapter and try the heat. <a class="act" href="#z4-write" data-go='{"heat":2,"start":"The ","write":true}'>At 0.2</a> it always takes the safest letter and starts to repeat itself. <a class="act" href="#z4-write" data-go='{"heat":13,"start":"The ","write":true}'>At 1.3</a> it's daring, and can't spell. I've set it at 0.8, which is also what made the samples above.

### Where it looks {#look}

Since the shares add up to one, we can draw them. This is the trained model reading a sentence. Press a letter to ask from there, then try the other heads.

<figure class="fig wide quiet qk zr" id="z4-look" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The model that gpt.py trains. The darker a letter, the larger the share it gets from the letter you chose, which has a frame. Letters after it are grey, because it can't see them.</figcaption>
</figure>

HEADS

### Take it apart {#parts}

Which of these parts does it need? I trained it again with one part missing each time, for 1,500 steps.

<figure class="fig wide quiet qk zr" id="z4-parts" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The same model with one thing removed. Each was trained once, so don't read anything into small differences.</figcaption>
</figure>

PARTS

### Ahead of the counter {#ahead}

LADDER

There's one thing we've taken for granted since the first line. Why letters?

## 5. Cut the text into pieces {#pieces}

Drag **Merges** all the way to the left, then slowly back to the right.

<figure class="fig wide quiet qk zr" id="z5-cut" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Each block of color is one piece. The pieces were learned from this blog by the program below. In the sentence underneath, ␣ stands for a space.</figcaption>
</figure>

Everything we've built so far reads one letter at a time. No big model does. They read **tokens**, which are pieces like the ones above, and a piece is the smallest thing they can see.

That explains some famous mistakes. Look at how <a class="act" href="#z5-cut" data-go='{"text":"strawberry","at":-1}'>strawberry</a> gets cut. The model doesn't receive ten letters. It receives six numbers, and nothing in the number for "ber" says that there's an r in it. It can only learn that from text that talks about spelling. Or look at <a class="act" href="#z5-cut" data-go='{"text":"1234 + 5678 = 6912","at":-1}'>a sum</a>. 1234 is cut into 12, 3 and 4, and 5678 into four single digits, so the columns don't line up. And <a class="act" href="#z5-cut" data-go='{"text":"Minecraft minecraft MINECRAFT","at":-1}'>the same word in capitals</a> comes out as nine letters that have nothing to do with the word in small ones.

So why would anyone do this?

### Room in the memory {#why-pieces}

Our GPT looks back over 128 letters, which is about two lines of this page. It spends its effort on things like guessing that "th" is followed by e. If common combinations came as one piece, the same 128 places would reach almost three times as far back, and writing a sentence would take a third of the steps.

You could go all the way and use whole words. But then a word that wasn't in the training text has no number at all, and there are always more words. Pieces are in between. Common words get a number of their own, and rare ones are spelled from parts.

### Find the pieces {#find}

The method is called **byte pair encoding**. Philip Gage described it in 1994 as a way to compress files, and in 2016 it was [borrowed for translation](https://aclanthology.org/P16-1162/), to deal with rare words. Find the two neighbors that stand side by side most often. Glue them together and call the result a new symbol. Repeat.

This file is `pieces.py`, and it goes next to `gpt.py`, because it borrows the model from there. ([The finished file]({{ '/assets/data/zero/pieces.py' | relative_url }}).)

```python
import torch
from collections import Counter
from gpt import GPT, fit, exam, write, symbols, train, test

text, merges = train, []
meaning = {c: c for c in symbols}                # what each piece stands for
for i in range(942):
    pairs = Counter(zip(text, text[1:]))
    a, b = max((p for p in pairs if "\n" not in p), key=pairs.get)
    new = chr(1000 + i)                          # a character the blog never uses
    meaning[new] = meaning[a] + meaning[b]
    merges.append((a + b, new))
    text = text.replace(a + b, new)
    if i < 5 or i % 200 == 199:
        print(f"{i + 1:4}  {pairs[a, b]:5} times  {meaning[new]!r}")
print(len(train), "letters became", len(text), "pieces")
```

```text
   1  10711 times  'e '
   2   7355 times  's '
   3   6696 times  'th'
   4   5060 times  't '
   5   4881 times  'in'
 200    185 times  '% '
 400     88 times  'lic'
 600     56 times  'of a '
 800     41 times  'start '
355707 letters became 130965 pieces
```

There's a trick in there. Every new piece gets a character of its own that the blog never uses, so Python's `replace` can do the gluing.

The first thing it finds is that words often end in e. By the third merge it has th, and a few steps later "the " with its space. Much later come whole words. Nobody told it about words, and it doesn't respect them: "of a " is one piece.

I stopped after 942 merges, which makes 1,024 pieces with the 82 symbols we started from. Each one gets a number.

```python
pieces = list(meaning)
number = {p: i for i, p in enumerate(pieces)}

def encode(text):
    for pair, new in merges: text = text.replace(pair, new)
    return torch.tensor([number[c] for c in text])

def decode(ids): return "".join(meaning[pieces[i]] for i in ids)

def show(text): return " ".join(repr(meaning[pieces[i]])[1:-1].replace(" ", "_") for i in encode(text))
```

```python
for s in ["A cannon jumps over a piece to capture.", "strawberry", "1234 + 5678 = 6912"]:
    print(show(s))
```

```text
A_ can n on_ j um ps_ over_ a_ pi ec e_ to_ c ap t ure .
st ra w ber r y
12 3 4_ + _ 5 6 7 8_ = _ 6 9 12
```

To cut new text, apply the merges in the order they were found. To get the text back, look up each number and join. Nothing is ever lost.

### Train on pieces {#train-pieces}

The GPT doesn't need to change at all. It never knew that its numbers stood for letters. Tell it there are 1,024 symbols instead of 82 and train.

```python
if __name__ == "__main__":
    model = GPT(len(pieces))
    print(sum(p.numel() for p in model.parameters()), "numbers to learn")
    exam_ids, letters = encode(test), len(test) - 1
    def report(step):
        print(f"step {step}   {exam(model, exam_ids) / letters:.2f}", flush=True)
    torch.manual_seed(1)
    fit(model, encode(train), steps=5000, rate=0.005, report=report)
    torch.save(model.state_dict(), "pieces.pt")
    for start in ["The ", "I ", "In Minecraft"]:
        print(decode(write(model, encode("\n" + start), length=100)).strip())
```

```text
PRINTS
```

One thing to be careful about. A piece is harder to guess than a letter, because there are more of them to choose from, and each one covers more text. So I add up the questions for the whole exam and divide by the number of **letters**, as always. Otherwise we'd be comparing two different units.

RESULTS

<figure class="fig wide quiet qk zr" id="z5-write" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The GPT that pieces.py trains, in your browser. Each press adds a whole piece.</figcaption>
</figure>

### How many pieces? {#how-many}

I picked 1,024. Here's the same GPT with other numbers of pieces, trained for 2,000 steps each.

<figure class="fig wide quiet qk zr" id="z5-size" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The same GPT and the same number of steps, on text cut in five different ways. Each was trained once.</figcaption>
</figure>

SIZES

### Pieces have a price {#price}

LADDER

We now have everything that a base model has. It reads pieces, looks back, and guesses what comes next. What it doesn't do is answer. Ask it a question and it'll write another question, or a caption, because that's what this blog tends to put there. So the last chapter teaches it to do as it's told, and then catches it cheating.

## 6. Teach it to answer {#assistant}

Type a word and press **Ask**. It should answer with a sentence that has your word in it.

<figure class="fig wide quiet qk zr" id="z6-ask" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Four versions of the same GPT, in your browser. It knows this blog and nothing else, so short everyday words work best.</figcaption>
</figure>

HERO

Now press <a class="act" href="#z6-ask" data-go='{"kind":"pieces","word":"cannon"}'>Before</a>. That's the model from chapter 5, asked for the same thing in plain English. It doesn't refuse, and it isn't confused. It carries on with the text, because carrying on is all it was ever trained to do.

This is the last step from an autocomplete to an assistant. ChatGPT went through it too, and it takes two rounds. First you show the model examples of good answers. Then you let it answer by itself and reward the answers you like.

ChatGPT had to learn to do anything that anyone might ask. Mine has a single job, which is to write a sentence with a given word in it. I picked that one because a computer can check it.

### Your turn, my turn {#turns}

The model needs to know where a request ends and the answer begins. Nothing in the blog's text says so. So I give it two new symbols that don't stand for any text at all. One means "here comes a request" and the other "now answer".

`assistant.py` goes next to the other files, and it needs `pieces.pt`, which chapter 5 left behind. ([The finished file]({{ '/assets/data/zero/assistant.py' | relative_url }}).)

CODE-LOAD

The lookup tables get two extra rows with random numbers in them. The rest of the model comes from chapter 5.

### Examples from nowhere {#examples}

CODE-EXAMPLES

Companies pay people to write examples. For InstructGPT, which came before ChatGPT, [about 40 contractors](https://arxiv.org/abs/2203.02155) wrote and labeled them, and some 13,000 prompts were enough for this first round. I have no contractors, so I turn the problem around. Every sentence in the blog is a perfect answer to the request for any word that's in it.

I keep 200 words apart. The model is never asked for one of them until the exam.

### Only the answer counts {#mask}

CODE-SURPRISE

This is the cost from chapter 4 with one change. The request is part of what the model reads, but it isn't charged for it. It shouldn't learn to write requests. That's what the multiplication in the last line does: everything before the answer counts zero, and so does the filling at the end.

<figure class="fig wide quiet qk zr" id="z6-mask" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>One example. A taller bar means that the piece surprised the model more.</figcaption>
</figure>

MASKTEXT

CODE-TEACH

### Pay it for results {#rewards}

REWARDS

### It found a shortcut {#cheating}

CHEAT

<figure class="fig wide quiet qk zr" id="z6-reward" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Two runs of practice with rewards, recorded. The replies underneath are to words that it never practiced on.</figcaption>
</figure>

### A leash {#leash}

LEASH

## How far is this from ChatGPT? {#scale}

In what it does, closer than you might think. In size, not at all.

| | This model | [GPT-3](https://arxiv.org/abs/2005.14165) | [Llama 3.1 405B](https://arxiv.org/abs/2407.21783) |
| --- | --- | --- | --- |
| Numbers to learn | 1,071,874 | 175 billion | 405 billion |
| Pieces it learned from | 130,965 | 300 billion | 15.6 trillion |
| Different pieces | 1,026 | 50,257 | 128,000 |
| Pieces it can look back on | 128 | 2,048 | 128,000 |

If you've followed the code on this page, you can read theirs. There are improvements all over, such as better ways to add the position. Training was split over as many as 16,000 graphics cards, and a lot of effort goes into choosing the text. But it's still blocks that look back and then think, trained on guessing the next piece, with a cost and a slope.

The size is what gives you answers about history, or code that runs. My model can't know anything that isn't in this blog. And nobody can read off in advance what a model will be able to do when you make it ten times larger. People build it and find out.

## Zero to here {#end}

Here's every model on this page, on the same exam. Press a row to read what it writes.

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>All of them on the same 178 hidden paragraphs. Grey ones count, blue ones learned from slopes.</figcaption>
</figure>

LADDER

Six programs. The first counted which letter follows which. The second got the same table without counting, by asking each number which way to move. Then letters got places on a map, looked back at each other, were glued into pieces, and learned to take a request. All of it fits in LINES lines of Python, and there's no step in between that I've left out.

What I'd do next is change the text. Parts 4 to 6 run on any English file with a paragraph on each line, so put your own writing in `blog.txt`, or a book, and start with `gpt.py`. After that, watch [Karpathy's videos](https://karpathy.ai/zero-to-hero.html). They take the slow road through everything that I went past quickly, and he's very good at it.

## Notes {#notes}

<details class="methods" markdown="1">
<summary>Chapter 1: the text, the exam and what I left out</summary>

**The text.** `blog.txt` holds the paragraphs, headings, captions and list items of the 44 posts published here up to January 1, 2027. Code, formulas, tables and the Chinese versions are left out. So are paragraphs under 20 characters, exact repeats, and paragraphs with a symbol that appears fewer than 20 times. Curly quotes and long dashes became plain ones. [The script](https://github.com/Sir-Teo/blogs/blob/main/_tools/zero-to-hero/corpus.py) is on GitHub.

**The exam.** Every tenth paragraph is hidden, whichever post it's from. That makes the exam "another paragraph from the same blog", and the models have seen the rest of the post it came from. A paragraph about something new would be harder.

**The 0.01.** I tried a full count for every pair as well. With one letter of memory it makes no difference to speak of. With three it's much worse, 3.05, because most rows are short and the free counts drown them.

**Cleverer counting.** The 2.21 is [Witten–Bell](https://ieeexplore.ieee.org/document/87000) smoothing with up to four letters of memory. It mixes the long and short tables, and trusts a row less when it has kept offering new letters. With more than four letters it gets slowly worse again.

**Bits and nats.** Many programs, PyTorch included, use the natural logarithm. Divide their numbers by 0.693 to get questions.

</details>

<details class="methods" markdown="1">
<summary>Chapter 2: details, and how this compares with PyTorch</summary>

**The forty lines** are close to Andrej Karpathy's [micrograd](https://github.com/karpathy/micrograd), which has the same idea with a few more operations. He sorts the numbers by what depends on what. I use the order in which they were made, which comes to the same thing and is shorter.

**In your browser.** The first figure takes the same steps with the same batch size and learning rates, but draws different random pairs. It uses the shortcut from the third figure, chance minus what happened, instead of a tape. That makes it fast enough to watch.

**Why not exactly 3.62?** The training is short, and rare rows are seldom picked. A capital Q appears 15 times in the whole training text, so its row barely moves in 2,000 steps. With more steps the gap keeps closing.

**Rounding.** The nudge of 0.001 gives a slope that is slightly off, by about half the nudge times the curve. Here that doesn't show in three decimals.

</details>

<details class="methods" markdown="1">
<summary>Chapter 3: settings, recorded runs, and what may differ on your machine</summary>

**Your numbers.** PyTorch doesn't promise the same random numbers or rounding on every version and processor. Expect the last digit to move, and the sample at the end to be another one. I used PyTorch 2.16 on a processor with four cores.

**The map** comes from a model with two coordinates per symbol and 256 detectors, trained for 10,000 steps at a rate of 0.005. It ends at 2.95 questions per letter. With two dimensions there isn't room for everything, so don't read too much into who sits next to whom.

**The learning rates** use the model of `embed.py` and a constant rate. The best one depends on how long you train.

**The large model** remembers eight letters and has 16 coordinates per symbol and 2,048 detectors, with a constant rate of 0.003. The grey line is measured on 40,000 random examples from the training paragraphs.

**Memory.** In shorter runs of 16,000 steps, six letters got 2.42 and eight got 2.50. Randomly switching off a part of the detectors during training, called dropout, helps with learning by heart in larger models. Here it only slowed things down.

**Where this comes from.** The design is Bengio and others' [neural probabilistic language model](https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf) from 2003, with letters in place of words. Karpathy builds the same one in the second part of his makemore videos.

</details>

<details class="methods" markdown="1">
<summary>Chapter 4: settings, and what differs from a real GPT</summary>

METHODS

</details>

<details class="methods" markdown="1">
<summary>Chapter 5: details, and what real tokenizers do differently</summary>

**Bytes.** Real tokenizers start from the 256 possible bytes instead of a list of symbols, so they can spell anything, in any language, emoji included. Mine can only read the 82 symbols in `blog.txt`.

**Words.** GPT-2 and its relatives first split the text into words and numbers and never merge across the gap. The space goes at the front of a word, not at the end. Mine merges whatever is next to each other, except across a line break, because the model uses that to know when to stop.

**Special pieces.** Real ones also have pieces that stand for things outside the text, such as "the user speaks now". Chapter 6 adds two of those.

**Size.** GPT-2 has [50,257 pieces](https://huggingface.co/openai-community/gpt2). Llama 3 has [128,000](https://arxiv.org/abs/2407.21783) for the text alone. They learn from far more text than this, so there's enough to see each one often.

**Further reading.** Karpathy's [minbpe](https://github.com/karpathy/minbpe) is a clean version that works on bytes, and his video on tokenizers goes through many more of the oddities they cause.

</details>

<details class="methods" markdown="1">
<summary>Chapter 6: settings, and how the real thing differs</summary>

METHODS

</details>
