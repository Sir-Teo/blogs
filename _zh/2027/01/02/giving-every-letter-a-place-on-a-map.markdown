---
layout: post
title: "给每个字母在地图上安个家"
summary: "第三篇。一个小小的神经网络自己看出了哪些字母相像。"
description: >-
  从零开始造语言模型，第三篇。给每个字母几个坐标，用 PyTorch 训练一个小神经网络，看它自己把元音、数字和大写字母归到一起。
tags: [语言模型, LLM, 从零开始, 零基础, 教程, PyTorch, 嵌入, embedding, 神经网络, 学习率, 过拟合, makemore]
excerpt: >-
  没有人告诉模型什么是元音，也没有人说过 7 和 8 都是数字。它把字母放在彼此附近，是因为这样更容易猜下一个字母。语言模型就是从这里开始，注意到有些东西是相像的。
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

按**训练**，盯着元音看。

<figure class="fig wide quiet qk zr" id="z3-map" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>博客里的每个符号有两个数，所以在这张地图上有一个位置。训练会挪动这些位置，好让下一个字母更容易猜。这是一个模型的录像，它给每个符号只留两个数，这样才画得出来。</figcaption>
</figure>

它们一开始散在各处，最后聚到了一起。<a class="act" href="#z3-map" data-go='{"lit":"digits","play":true}'>数字</a>和<a class="act" href="#z3-map" data-go='{"lit":"capitals","play":true}'>大写字母</a>也是。我从来没告诉过模型什么是元音。

[第一篇]({{ site.baseurl }}/zh{% post_url 2027-01-02-counting-letters-until-they-talk %})最后留下一个问题。在计数表里，每种字母组合都自成一行，在这一行学到的，对别的行毫无用处。出路是给每个字母一个位置。如果 a 和 o 靠得很近，那么模型学到的关于 a 的事，对 o 也差不多成立，碰到从没见过的组合时，也能猜个八九不离十。

[第二篇]({{ site.baseurl }}/zh{% post_url 2027-01-02-teaching-a-number-which-way-to-move %})给了我们找到这些位置的办法。位置也是数，问问每个数该往哪边挪就行。

## 只装一样东西 {#setup}

第二篇的四十行代码一次只处理一个数，现在太慢了。[PyTorch](https://pytorch.org/get-started/locally/) 做的是同样的事，只是一次处理整张表，而且给每种运算都备好了 `backward`。用 `pip install torch` 安装。整个系列都不需要显卡。

模型会看最后六个字母。所以每个例子是一行六个数，一个字母一个，再配上紧接着的那个字母的编号。把文件命名为 `embed.py`，或者[直接下载]({{ '/assets/data/zero/embed.py' | relative_url }})。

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
            X.append(s[i-memory:i])          # 六个字母
            Y.append(s[i])                   # 紧接着的那个
    return torch.tensor(X), torch.tensor(Y)

test_X, test_Y = examples(lines[::10])
train_X, train_Y = examples([l for i, l in enumerate(lines) if i % 10])
print("questions", tuple(train_X.shape), "answers", tuple(train_Y.shape))
```

```text
questions (355706, 6) answers (355706,)
```

## 模型 {#model}

分三步。先查出六个字母的位置，并排放好，一共 48 个数。再把它们拿给 512 个**探测器**看。每个探测器用自己的一组权重去乘这 48 个数，加起来，再把结果压到 −1 和 1 之间。最后给每个符号打一个分，这个分是所有探测器的加权和。

```python
place = torch.randn(82, 8) * 0.5             # 每个符号八个坐标
W1 = torch.randn(6 * 8, 512) * 0.3           # 从坐标到探测器
b1 = torch.zeros(512)
W2 = torch.randn(512, 82)                    # 从探测器到分数
b2 = torch.zeros(82)
model = [place, W1, b1, W2, b2]

def scores(X):
    x = place[X].view(len(X), 6 * 8)         # 查六个位置，并排放好
    h = torch.tanh(x @ W1 + b1)              # 探测器看见了什么？
    return h @ W2 + b2                       # 给每个符号打分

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

`@` 把一张表的每一行和另一张表的每一列对应相乘再相加，所以一行代码就能同时处理所有探测器和所有例子。`F.cross_entropy` 就是第二篇的代价，连 softmax 也包在里面。`torch.tanh` 负责压缩。没有它，两组权重就能合并成一组，探测器也就白放了。

这就是**神经网络**。那些位置叫作**嵌入**（embedding）。下面是训练好的样子。写点什么，看看探测器。

<figure class="fig wide quiet qk zr" id="z3-inside" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>embed.py 训练出的模型，在你的浏览器里运行。每个字母带来自己的八个坐标。每个方格是一个探测器，蓝色表示有，橙色表示没有。</figcaption>
</figure>

每个探测器管什么，我说不上来。没有人挑选过它们。什么有用，它们就成了什么。

## 已经不对劲了 {#wrong}

再看看那个数。训练之前，模型什么都不知道，成绩应该是 6.36，和瞎猜一样。它得了 49.93。

它并不是无知。它很有把握，而且错了。`W2` 里的随机权重造出随机的分数，有些非常大，经过 softmax，很大的分数就等于几乎肯定。训练的头一段时间，会全花在教它别那么自信上。所以一开始就让最后一层安静些。

```python
W2 *= 0.01
print(f"with quiet scores: {exam(test_X, test_Y):.2f}")
```

```text
with quiet scores: 6.38
```

训练任何东西之前，都值得先看一眼这个数。你知道瞎猜该花多少，如果模型不是从那里起步，就说明哪里出了问题。

## 训练 {#train}

```python
for p in model: p.requires_grad = True       # 给它们记带子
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

大约要一分钟。还是第二篇的那个循环：挑一批，算代价，往回走，挪一挪。只有挪的办法是新的。**Adam** 会记住每个数最近的坡度有多大，再给它配上合适的步子，这样坡度很小的数也能走得动。

步子多大，还是由你定。拖动滑块，看同一个模型用七种学习率的样子。

<figure class="fig wide quiet qk zr" id="z3-rate" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>头 3,000 步里，隐藏段落上每个字母要问的题数，学习率全程不变。</figcaption>
</figure>

<a class="act" href="#z3-rate" data-go='{"on":0}'>太小</a>，它就慢慢爬。<a class="act" href="#z3-rate" data-go='{"on":6}'>太大</a>，它永远安定不下来。我不知道有什么办法能事先算出合适的值。只能试几个，每个大约是前一个的三倍，留下最好的。

## 它注意到了什么？ {#alike}

问问几个符号，离它们最近的是谁。这回用上全部八个坐标。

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

数字挨着数字。有三个字母挨着自己的大写，而在计算机眼里，它们长得一点也不像。逗号挨着分号和冒号。可是 e 旁边的那些就没什么道理了。我猜是因为它太常见，独占了一个角落，旁边剩下的是些罕见符号，从起点开始几乎没动过。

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

## 死记硬背 {#by-heart}

学过的段落上是 2.18，新段落上是 2.42，中间有差距。第一篇里也有这样的差距，而且大得多。数够多的模型能把文字背下来，到那时，在这些文字上代价再低也说明不了什么。

换一个大六倍的模型，就是下面这样。把**步数**往右拖，停在你觉得练好了的地方。

<figure class="fig wide quiet qk zr" id="z3-fit" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>同一个网络的放大版，一共 434,000 个数。有一段时间，两条线一起往下走。</figcaption>
</figure>

如果只看灰线，你永远不会停。<a class="act" href="#z3-fit" data-go='{"best":true}'>蓝线</a>就是每十段要藏起一段的原因。

## 输给了数数 {#beaten}

那么成绩如何？神经网络每个字母要问 2.42 个题。最好的普通计数表要 2.50 个。而第一篇末尾那个仔细数数的程序，不用坡度，也不知道 a 和 o 相像，只要 2.21 个。

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>这个系列的所有模型，考的都是同样的 178 段隐藏文字。蓝色是你正在读的这一篇。</figcaption>
</figure>

我本来以为神经网络会赢。它倒也有个借口：数数的程序存了 138,000 个计数，神经网络只有 68,000 个数。可是让它记得更多也没用。我试过把六个字母换成八个，成绩反而差了一点。

我觉得毛病出在 `view(len(X), 6 * 8)`。六个位置并排放着，每个位置有自己的一套权重。如果模型学到 “th” 后面常常是 e，那它是针对最后两个位置学到的。想在往前一个字母的地方用上 “th”，就得重新学一遍。每多记一个字母就多一批权重，而字母之间谁也看不见谁。

[第四篇]({{ site.baseurl }}/zh{% post_url 2027-01-02-building-a-gpt-that-writes-like-this-blog %})会改掉这一点。字母将能互相回头看，自己决定什么重要。这就是 GPT 里那个 T 背后的想法，也是它终于赢了数数。

<details class="methods" markdown="1">
<summary>设置、录下的训练，以及你的机器上可能有的不同</summary>

**你得到的数。** PyTorch 不保证在每个版本、每种处理器上给出同样的随机数和舍入。最后一位可能会变，末尾写出来的那段也会是另一段。我用的是 PyTorch 2.16 和一个四核处理器。

**地图**来自一个每个符号两个坐标、256 个探测器的模型，用 0.005 的学习率训练了 10,000 步，最后每个字母要问 2.95 个题。两个维度装不下所有关系，所以谁挨着谁，别太当真。

**学习率**的那张图用的是 `embed.py` 的模型，学习率不变。哪个最好，也取决于训练多久。

**大模型**记八个字母，每个符号 16 个坐标，2,048 个探测器，学习率一直是 0.003。灰线是在训练段落里随机抽的 40,000 个例子上量的。

MEMORY

**出处。** 这个设计来自 Bengio 等人 2003 年的[神经概率语言模型](https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf)，只是把词换成了字母。Karpathy 在 makemore 系列的第二个视频里造的也是它。

</details>
