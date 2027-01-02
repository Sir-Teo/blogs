---
layout: post
title: "Turning autocomplete into an assistant"
summary: "Part 6. Examples teach it to answer, rewards teach it to cheat, and a leash helps."
description: >-
  Build a language model from zero, part 6. Turn a small GPT into an assistant with examples, then with rewards, catch
  it cheating, and fix that with a penalty. Every line runs on a laptop.
tags: [language models, LLM, from scratch, zero to hero, tutorial, PyTorch, fine-tuning, SFT, RLHF, reinforcement learning, REINFORCE, reward hacking]
excerpt: >-
  The model from Part 5 can write, but it doesn't listen. Eighteen thousand examples teach it to answer. Then I paid
  it for doing as it was told, and it found a way to get paid without doing the work.
date: 2027-01-02 10:50:00 -0500
series: llm
image: /assets/social/turning-autocomplete-into-an-assistant.png
links:
  - title: assistant.py
    url: /blogs/assets/data/zero/assistant.py
  - title: blog.txt
    url: /blogs/assets/data/zero/blog.txt
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/zero.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/zero-kit.js
  - /assets/js/zero-assistant.js
---

Type a word and press **Ask**. It should answer with a sentence that has your word in it.

<figure class="fig wide quiet qk zr" id="z6-ask" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>Four versions of the same GPT, in your browser. It knows this blog and nothing else, so short everyday words work best.</figcaption>
</figure>

HERO

Now press <a class="act" href="#z6-ask" data-go='{"kind":"pieces","word":"cannon"}'>Before</a>. That's the model from [Part 5]({{ site.baseurl }}{% post_url 2027-01-02-cutting-text-into-pieces-a-model-can-read %}), asked for the same thing in plain English. It doesn't refuse, and it isn't confused. It carries on with the text, because carrying on is all it was ever trained to do.

This is the last step from an autocomplete to an assistant. ChatGPT went through it too, and it takes two rounds. First you show the model examples of good answers. Then you let it answer by itself and reward the answers you like.

ChatGPT had to learn to do anything that anyone might ask. Mine has a single job, which is to write a sentence with a given word in it. I picked that one because a computer can check it.

## Your turn, my turn {#turns}

The model needs to know where a request ends and the answer begins. Nothing in the blog's text says so. So I give it two new symbols that don't stand for any text at all. One means "here comes a request" and the other "now answer".

`assistant.py` goes next to the other files, and it needs `pieces.pt`, which Part 5 left behind. ([The finished file]({{ '/assets/data/zero/assistant.py' | relative_url }}).)

CODE-LOAD

The lookup tables get two extra rows with random numbers in them. The rest of the model comes from Part 5.

## Examples from nowhere {#examples}

CODE-EXAMPLES

Companies pay people to write examples. For InstructGPT, which came before ChatGPT, [about 40 contractors](https://arxiv.org/abs/2203.02155) wrote and labeled them, and some 13,000 prompts were enough for this first round. I have no contractors, so I turn the problem around. Every sentence in the blog is a perfect answer to the request for any word that's in it.

I keep 200 words apart. The model is never asked for one of them until the exam.

## Only the answer counts {#mask}

CODE-SURPRISE

This is the cost from Part 4 with one change. The request is part of what the model reads, but it isn't charged for it. It shouldn't learn to write requests. That's what the multiplication in the last line does: everything before the answer counts zero, and so does the filling at the end.

<figure class="fig wide quiet qk zr" id="z6-mask" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>One example. A taller bar means that the piece surprised the model more.</figcaption>
</figure>

MASKTEXT

CODE-TEACH

## Pay it for results {#rewards}

REWARDS

## It found a shortcut {#cheating}

CHEAT

<figure class="fig wide quiet qk zr" id="z6-reward" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>Two runs of practice with rewards, recorded. The replies underneath are to words that it never practiced on.</figcaption>
</figure>

## A leash {#leash}

LEASH

## How far is this from ChatGPT? {#scale}

In what it does, closer than you might think. In size, not at all.

| | This model | [GPT-3](https://arxiv.org/abs/2005.14165) | [Llama 3.1 405B](https://arxiv.org/abs/2407.21783) |
| --- | --- | --- | --- |
| Numbers to learn | 1,071,874 | 175 billion | 405 billion |
| Pieces it learned from | 130,965 | 300 billion | 15.6 trillion |
| Different pieces | 1,026 | 50,257 | 128,000 |
| Pieces it can look back on | 128 | 2,048 | 128,000 |

If you've followed the code in this series, you can read theirs. There are improvements all over. They have better ways to add the position, and attention that reuses its keys. Training is split over thousands of graphics cards, and a lot of effort goes into choosing the text. But it's still blocks that look back and then think, trained on guessing the next piece, with a cost and a slope.

The size is what gives you answers about history, or code that runs. My model can't know anything that isn't in this blog. And nobody can read off in advance what a model will be able to do when you make it ten times larger. People build it and find out.

## Zero to here {#end}

Six programs. The first counted which letter follows which. The second got the same table without counting, by asking each number which way to move. Then letters got places on a map, looked back at each other, were glued into pieces, and learned to take a request. All of it fits in LINES lines of Python, and there's no step in between that I've left out.

What I'd do next is change the text. Parts 4 to 6 run on any English file with a paragraph on each line, so put your own writing in `blog.txt`, or a book, and start with `gpt.py`. After that, watch [Karpathy's videos](https://karpathy.ai/zero-to-hero.html). They take the slow road through everything that I went past quickly, and he's very good at it.

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>The models of this series on the same 178 hidden paragraphs. Blue is the part you're reading.</figcaption>
</figure>

LADDER

<details class="methods" markdown="1">
<summary>Settings, and how the real thing differs</summary>

METHODS

</details>
