---
layout: post
title: "Counting letters until they talk"
summary: "Build a language model from nothing. Part 1 needs Python and no math you don't already know."
description: >-
  Build a language model from zero, part 1. Count which letter follows which, roll dice to write, and measure
  surprise in yes-or-no questions. Every line runs.
tags: [language models, LLM, from scratch, zero to hero, tutorial, Python, bigram, n-gram, entropy, bits, Karpathy]
excerpt: >-
  Press a button and a machine writes the next letter. It is a terrible writer, and it is a language model. This is the
  first of six posts that turn it into one that follows instructions, one runnable program at a time.
date: 2027-01-02 10:00:00 -0500
series: llm
image: /assets/social/counting-letters-until-they-talk.png
links:
  - title: count.py
    url: /blogs/assets/data/zero/count.py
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
---

Press **Next letter** a few times. Then press **Keep writing**.

<figure class="fig wide quiet qk zr" id="z1-write" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>The machine sees only the last letter, in blue. Each bar is how often a letter came next in 1,602 paragraphs of this blog. It rolls dice weighted by the bars. Press a bar to choose for it.</figcaption>
</figure>

It's a terrible writer. It's also a language model. It looks at some text, puts a chance on everything that could come next, rolls dice, and does it again. ChatGPT runs the same loop. What it has is much better bars.

This is the first of six posts that get from this machine to a small model that does what you ask. Each post is one program. Each program fixes something the one before got wrong, and you can run all of them on a laptop without a graphics card.

You need to be able to read a `for` loop. I'll explain everything else when it comes up. The route follows Andrej Karpathy's [Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html), a set of videos that goes deeper than I do here. What's different is the text. The models in this series learn to write from this blog.

## Get two files {#setup}

Put [blog.txt]({{ '/assets/data/zero/blog.txt' | relative_url }}) in an empty folder. It's every paragraph I'd published here up to yesterday, one per line, 394,000 characters in all. Then make a file called `count.py` next to it and paste the blocks below into it as you read, or [download the finished one]({{ '/assets/data/zero/count.py' | relative_url }}). Run it with `python3 count.py`. There's nothing to install.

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

## Count {#count}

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

## Roll the dice {#write}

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

## Put a number on it {#surprise}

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

From 6.36 to 3.62 by counting pairs. This number is the score for the rest of the series. Every model takes the same exam, on the same 178 paragraphs.

## Remember more {#memory}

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

## What counting can't do {#limits}

You can count more cleverly. When seven letters have never been seen, fall back to six, then five. That brings the score to 2.21, and for decades good language models worked this way. Keep that number in mind. It will embarrass the next two parts.

But no amount of cleverness changes what a table is. "The cat sat" and "the dog sat" are two different rows. Whatever it learns about one says nothing about the other. To do better, the model has to notice that some things are alike.

For that we need a model with parts that can be adjusted, and a way to adjust them. Here's where the whole series is heading. Press a row to read what that model writes.

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The models of this series on the same 178 hidden paragraphs. Blue is the part you're reading.</figcaption>
</figure>

In [Part 2]({{ site.baseurl }}{% post_url 2027-01-02-teaching-a-number-which-way-to-move %}) we throw the counts away. We start with a table that knows nothing and let it find these same numbers by itself. It's a strange thing to want, since we already have them. But the method that finds them is the one that trains every model after this.

<details class="methods" markdown="1">
<summary>The text, the exam and what I left out</summary>

**The text.** `blog.txt` holds the paragraphs, headings, captions and list items of the 44 posts published here up to January 1, 2027. Code, formulas, tables and the Chinese versions are left out. So are paragraphs under 20 characters, exact repeats, and paragraphs with a symbol that appears fewer than 20 times. Curly quotes and long dashes became plain ones. [The script](https://github.com/Sir-Teo/blogs/blob/main/_tools/zero-to-hero/corpus.py) is on GitHub.

**The exam.** Every tenth paragraph is hidden, whichever post it's from. That makes the exam "another paragraph from the same blog", and the models have seen the rest of the post it came from. A paragraph about something new would be harder.

**The 0.01.** I tried a full count for every pair as well. With one letter of memory it makes no difference to speak of. With three it's much worse, 3.05, because most rows are short and the free counts drown them.

**Cleverer counting.** The 2.21 is [Witten–Bell](https://ieeexplore.ieee.org/document/87000) smoothing with up to four letters of memory. It mixes the long and short tables, and trusts a row less when it has kept offering new letters. With more than four letters it gets slowly worse again.

**Bits and nats.** Many programs, PyTorch included, use the natural logarithm. Divide their numbers by 0.693 to get questions.

</details>
