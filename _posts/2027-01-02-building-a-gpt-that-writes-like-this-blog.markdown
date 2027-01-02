---
layout: post
title: "Building a GPT that writes like this blog"
summary: "Part 4. Letters look back at each other, and the model finally beats the counter."
description: >-
  Build a language model from zero, part 4. Write attention and a small GPT in about a hundred lines of PyTorch,
  train it on this blog without a graphics card, and run it in your browser.
tags: [language models, LLM, from scratch, zero to hero, tutorial, PyTorch, GPT, transformer, attention, self-attention, nanoGPT]
excerpt: >-
  This GPT has 829,266 numbers, learned to write from this blog in a quarter of an hour, and runs in the page. About a
  hundred lines of Python build it. The one new idea is that letters may look back at each other.
date: 2027-01-02 10:30:00 -0500
series: llm
image: /assets/social/building-a-gpt-that-writes-like-this-blog.png
links:
  - title: gpt.py
    url: /blogs/assets/data/zero/gpt.py
  - title: blog.txt
    url: /blogs/assets/data/zero/blog.txt
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/zero.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/zero-kit.js
  - /assets/js/zero-gpt.js
---

Type the start of a sentence, or just press **Keep writing**.

<figure class="fig wide quiet qk zr" id="z4-write" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>A GPT with 829,266 numbers that learned to write from this blog. It runs in your browser, one letter at a time. Heat decides how adventurous the dice are.</figcaption>
</figure>

It's nonsense, but it's my kind of nonsense. The words are real, mostly. The commas are in sensible places. It talks about games and proofs and percentages.

It's built like the big ones. GPT stands for generative pre-trained transformer, and the transformer is what we're adding today. In [Part 3]({{ site.baseurl }}{% post_url 2027-01-02-giving-every-letter-a-place-on-a-map %}) the network laid six letters side by side, each in a fixed slot, and lost to a program that counts. This one remembers 128 letters. What makes that possible is that each letter can look back over the others and choose which ones matter.

## Asking and answering {#asking}

Say the model has read "pandas" and is working out what comes next. Letters so far: p, a, n, d, a, s. Maybe it would help to know what the last vowel was.

In **attention**, each letter has three short lists of numbers. Its **query** says what it's looking for. Its **key** says what it is. Its **value** is what it passes on to anyone who's interested. All three are worked out from the letter by weights that are learned, like everything else here.

A query is compared with the key of every letter so far by multiplying them number by number and adding up. When both point the same way the result is large. Softmax turns the results into shares, and the answer is a mix of the values in those shares.

If lists have two numbers, they're arrows. Drag the blue one.

<figure class="fig wide quiet qk zr" id="z4-mix" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>I made these keys up. Left and right is how much a letter is a vowel, up and down is how recent it is. The bars are the shares that the letters get.</figcaption>
</figure>

Point it <a class="act" href="#z4-mix" data-go='{"q":[3,0]}'>at the vowels</a> and the two a's share the answer. Ask for <a class="act" href="#z4-mix" data-go='{"q":[2.5,1.8]}'>a recent vowel</a> and the second a takes most of it. <a class="act" href="#z4-mix" data-go='{"q":[0.3,0.1]}'>Make the arrow short</a> and everyone gets about the same. In the real model the lists have 32 numbers, and nobody decides what the directions mean.

Notice what isn't there. No letter has a fixed slot. "The last vowel" works the same wherever the vowel was. That's what the network in Part 3 couldn't do.

## Write it down {#attention}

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

## The rest of the block {#block}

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

A block does two things. First the letters look at each other, then each one works on what it got, by itself, in a small network like the one in Part 3.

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

There are two lookups. One is the letter's place on the map, from Part 3. The other depends only on how far along the letter is. Attention itself has no sense of order, because a mix of values is the same whichever way you shuffle them. So the position has to be added to the letter.

## Train it {#train}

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

Writing is the same loop as in Part 1. The `heat` is new. Dividing the scores by a number below one makes the tall bars taller, and the dice more careful.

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

Everything from here on runs only when you start this file yourself. Part 5 borrows the rest.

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

Go back to the first figure and try the heat. <a class="act" href="#z4-write" data-go='{"heat":2,"start":"The ","write":true}'>At 0.2</a> it always takes the safest letter and starts to repeat itself. <a class="act" href="#z4-write" data-go='{"heat":13,"start":"The ","write":true}'>At 1.3</a> it's daring, and can't spell. I've set it at 0.8, which is also what made the samples above.

## Where it looks {#look}

Since the shares add up to one, we can draw them. This is the trained model reading a sentence. Press a letter to ask from there, then try the other heads.

<figure class="fig wide quiet qk zr" id="z4-look" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The model from the first figure. The darker a letter, the larger the share it gets from the letter you chose, which has a frame. Letters after it are grey, because it can't see them.</figcaption>
</figure>

HEADS

## Take it apart {#parts}

Which of these parts does it need? I trained it again with one part missing each time, for 1,500 steps.

<figure class="fig wide quiet qk zr" id="z4-parts" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The same model with one thing removed. Each was trained once, so don't read anything into small differences.</figcaption>
</figure>

PARTS

## The ladder {#ladder}

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The models of this series on the same 178 hidden paragraphs. Blue is the part you're reading.</figcaption>
</figure>

LADDER

[Part 5]({{ site.baseurl }}{% post_url 2027-01-02-cutting-text-into-pieces-a-model-can-read %}) is about something we've taken for granted since the first line. Why letters?

<details class="methods" markdown="1">
<summary>Settings, sizes and what differs from a real GPT</summary>

METHODS

</details>
