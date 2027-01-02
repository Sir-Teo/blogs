---
layout: post
title: "Cutting text into pieces a model can read"
summary: "Part 5. Why big models can't see letters, in thirty lines of Python."
description: >-
  Build a language model from zero, part 5. Write a tokenizer in thirty lines of Python, see why models miscount the
  r's in strawberry, and train the same GPT on pieces.
tags: [language models, LLM, from scratch, zero to hero, tutorial, Python, tokenizer, BPE, byte pair encoding, tokens, strawberry]
excerpt: >-
  Big models don't read letters. They read pieces like "over " and "ber", and each piece is only a number to them.
  Thirty lines of Python find the pieces, and explain why a model can have trouble counting the r's in strawberry.
date: 2027-01-02 10:40:00 -0500
series: llm
image: /assets/social/cutting-text-into-pieces-a-model-can-read.png
links:
  - title: pieces.py
    url: /blogs/assets/data/zero/pieces.py
  - title: blog.txt
    url: /blogs/assets/data/zero/blog.txt
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/zero.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/zero-kit.js
  - /assets/js/zero-pieces.js
---

Drag **Merges** all the way to the left, then slowly back to the right.

<figure class="fig wide quiet qk zr" id="z5-cut" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Each block of color is one piece. The pieces were learned from this blog by the program below. In the sentence underneath, ␣ stands for a space.</figcaption>
</figure>

Everything we've built so far reads one letter at a time. No big model does. They read **tokens**, which are pieces like the ones above, and a piece is the smallest thing they can see.

That explains some famous mistakes. Look at how <a class="act" href="#z5-cut" data-go='{"text":"strawberry","at":-1}'>strawberry</a> gets cut. The model doesn't receive ten letters. It receives six numbers, and nothing in the number for "ber" says that there's an r in it. It can only learn that from text that talks about spelling. Or look at <a class="act" href="#z5-cut" data-go='{"text":"1234 + 5678 = 6912","at":-1}'>a sum</a>. 1234 is cut into 12, 3 and 4, and 5678 into four single digits, so the columns don't line up. And <a class="act" href="#z5-cut" data-go='{"text":"Minecraft minecraft MINECRAFT","at":-1}'>the same word in capitals</a> comes out as nine letters that have nothing to do with the word in small ones.

So why would anyone do this?

## Room in the memory {#why}

The GPT in [Part 4]({{ site.baseurl }}{% post_url 2027-01-02-building-a-gpt-that-writes-like-this-blog %}) looks back over 128 letters, which is about two lines of this post. It spends its effort on things like guessing that "th" is followed by e. If common combinations came as one piece, the same 128 places would reach almost three times as far back, and writing a sentence would take a third of the steps.

You could go all the way and use whole words. But then a word that wasn't in the training text has no number at all, and there are always more words. Pieces are in between. Common words get a number of their own, and rare ones are spelled from parts.

## Find the pieces {#find}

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

## Train on pieces {#train}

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

## How many pieces? {#how-many}

I picked 1,024. Here's the same GPT with other numbers of pieces, trained for 2,000 steps each.

<figure class="fig wide quiet qk zr" id="z5-size" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The same GPT and the same number of steps, on text cut in five different ways. Each was trained once.</figcaption>
</figure>

SIZES

## Pieces have a price {#price}

LADDER

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The models of this series on the same 178 hidden paragraphs. Blue is the part you're reading.</figcaption>
</figure>

We now have everything that a base model has. It reads pieces, looks back, and guesses what comes next. What it doesn't do is answer. Ask it a question and it'll write another question, or a caption, because that's what this blog tends to put there. [Part 6]({{ site.baseurl }}{% post_url 2027-01-02-turning-autocomplete-into-an-assistant %}) teaches it to do as it's told, and then catches it cheating.

<details class="methods" markdown="1">
<summary>Details, and what real tokenizers do differently</summary>

**Bytes.** Real tokenizers start from the 256 possible bytes instead of a list of symbols, so they can spell anything, in any language, emoji included. Mine can only read the 82 symbols in `blog.txt`.

**Words.** GPT-2 and its relatives first split the text into words and numbers and never merge across the gap. The space goes at the front of a word, not at the end. Mine merges whatever is next to each other, except across a line break, because the model uses that to know when to stop.

**Special pieces.** Real ones also have pieces that stand for things outside the text, such as "the user speaks now". Part 6 adds two of those.

**Size.** GPT-2 has [50,257 pieces](https://huggingface.co/openai-community/gpt2). Llama 3 has [128,000](https://arxiv.org/abs/2407.21783) for the text alone. They learn from far more text than this, so there's enough to see each one often.

**Further reading.** Karpathy's [minbpe](https://github.com/karpathy/minbpe) is a clean version that works on bytes, and his video on tokenizers goes through many more of the oddities they cause.

</details>
