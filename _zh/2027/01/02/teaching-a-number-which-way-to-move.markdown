---
layout: post
title: "教一个数字该往哪边走"
summary: "第二篇。四十行纯 Python 就能训练模型，推着它走的是坡度。"
description: >-
  从零开始造语言模型，第二篇。用四十行纯 Python 写出反向传播，再让一张全是零的表不靠数数，自己找到字母出现的规律。
tags: [语言模型, LLM, 从零开始, 零基础, 教程, Python, 反向传播, 自动求导, 梯度下降, micrograd]
excerpt: >-
  从一张什么都不知道的表开始。问问每个数该往哪边挪一点，才能让模型少一点意外，把它们都挪一挪，再重复。四十行 Python 就能做到，里面没有一行在数数。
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

在[第一篇]({{ site.baseurl }}/zh{% post_url 2027-01-02-counting-letters-until-they-talk %})里，我们数了哪个字母后面跟着哪个字母，结果数出了一个语言模型。下面这张表什么都不知道。按一下**训练**。

<figure class="fig wide quiet qk zr" id="z2-train" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>每个小方格是两个相邻的字母，和第一篇一样。左边的表在你的浏览器里训练，用的是从博客里随机挑出的字母对。虚线是数数得到的分数。越低越好。</figcaption>
</figure>

它最后得到的表几乎一模一样，而训练的循环里没有一处在数数。循环每次看 256 对字母，问表里的每个数该往哪边挪才能错得少一点，然后把它们都挪一小步。这样重复 2,000 遍。

光是字母对，用不着这么做。可是只有当答案是一张计数表的时候，数数才管用。把数往对的方向挪，几乎对什么都管用。这个系列后面的每个模型都是这样学的，那些大模型也是。

我们造两遍。先对一个数，再对所有的数。

## 一个数 {#one-number}

把它存成 `learn.py`，放在 [blog.txt]({{ '/assets/data/zero/blog.txt' | relative_url }}) 旁边，或者[直接拿写好的文件]({{ '/assets/data/zero/learn.py' | relative_url }})。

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

现在表里放的是**分数**，不再是次数。分数可以是任何数，越高越可能。要把一行分数变成机会，就算出 $$e$$（大约 2.718）的各个分数次方，再除以总和：

$$
\text{chance of } b = \frac{e^{\,\text{score of } b}}{\text{sum of } e^{\,\text{score}} \text{ over the row}}
$$

这样不管分数是多少，每个机会都是正的，加起来正好是一。这个算法叫 **softmax**。

拿 q 那一行来说。其他 81 个分数都留在零，只调 u 的分数。在博客里，q 出现了 253 次，后面是 u 的有 241 次。u 的分数该是多高？

<figure class="fig wide quiet qk zr" id="z2-slope" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>u 的分数变化时，q 这一行的代价。短线是你所在位置的坡度。拖动圆点，或者让它自己一步步走。</figcaption>
</figure>

你看得见谷底，程序看不见。它只能站在某个地方，感觉哪边是下坡。所以它量一量坡度，朝反方向走一步，再量。

```python
def cost(score):                     # q 后面 253 次里有 241 次是 u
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

这就是**梯度下降**。那个 3 是每单位坡度走多远，叫作**学习率**。没有人会告诉你它该是多少。试试<a class="act" href="#z2-slope" data-go='{"size":0.5,"steps":6}'>小步</a>，你得走上一整天。试试<a class="act" href="#z2-slope" data-go='{"size":12,"steps":6}'>大步</a>，第一步就飞过山谷，落到对面。那边的地太平了，要很久才走得回来。

## 六千个数 {#all-of-them}

刚才的坡度，是把分数推动千分之一、再算一次代价得到的。整张表有 82 × 82 = 6,724 个分数。一个个推，就要把整个计算做 6,724 遍，然后才走了一步。第四篇里的模型有 80 多万个数。

有一个办法，只算一次就能得到所有的坡度。它靠的是一个事实：如果 b 变化的速度是 a 的两倍，c 变化的速度是 b 的三倍，那么 c 就是 a 的六倍。沿着一条链，坡度是相乘的。

任何计算都是一串小步骤，每个小步骤的倍数都很容易知道。所以把计算做一遍，记住每个数是从哪些数来的，再从终点往回走，一路乘过去。按**下一步**，跟着走一遍。

<figure class="fig wide quiet qk zr" id="z2-graph" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>只有 u 和 i 两个字母、而下一个是 u 时的代价。数从左往右算，坡度（蓝色）从右往左算。</figcaption>
</figure>

看看<a class="act" href="#z2-graph" data-go='{"at":9,"u":1,"i":2}'>最后一步</a>。字母 u 用在两个地方，所以得到两个坡度，要加起来。加出来正好是它的机会减一。i 的坡度是它的机会减零。也就是说，对每个字母，**坡度等于模型预期的减去实际发生的**。如果模型给了 u 27%，结果来的正是 u，那就按差的那 73% 把 u 往上推。算了这么多，最后得到的是你本来就猜得到的东西，我觉得这很美。

写成程序是这样。

```python
tape = []                            # 每个数，按造出来的先后

class Value:
    def __init__(self, data, parents=(), rates=()):
        self.data = data             # 这个数
        self.slope = 0.0             # 它动的时候，代价动多快
        self.parents = parents       # 它是从哪些数来的
        self.rates = rates           # 那些数动的时候，它动多快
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

`Value` 是一个记得自己从哪里来的数。每次运算都造出一个新的，并写下它的来源和倍数。`backward` 从代价开始，把这条带子倒着走一遍。一个数总是在它的来源之后才造出来，所以轮到它的时候，用过它的每个数都已经把消息传回来了。这叫**反向传播**。

它对吗？让它算出图里的坡度，再用笨办法推一推，比较一下。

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

## 训练这张表 {#train}

现在来真的。所有分数都从零开始，每个符号机会均等。

```python
table = {a: {b: Value(0.0) for b in symbols} for a in symbols}

def exam(pairs):
    chances = {}
    for a, row in table.items():
        total = sum(math.exp(v.data) for v in row.values())
        chances[a] = {b: math.exp(v.data) / total for b, v in row.items()}
    return -sum(math.log2(chances[a][b]) for a, b in pairs) / len(pairs)
```

然后是四件事，一遍又一遍。挑一些字母对，算出代价，往回走得到坡度，把每个分数往下坡挪一点。

```python
steps, size = 2000, 256
random.seed(1)
print(f"step    0   {exam(test):.2f}")
for step in range(1, steps + 1):
    tape.clear()
    cost, totals = Value(0.0), {}
    for a, b in random.choices(train, k=size):
        if a not in totals:          # 每一行只加一次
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

大约要 15 秒。数数得到的是 3.62 和 95%。我们得到 3.64 和 96%，没有数数，没有用任何库，也不知道答案该是什么。

有几行值得说一说。256 个随机的字母对叫作一个**批次**。用它们算出的坡度，只是对整个博客的坡度的粗略估计，可是便宜了一千多倍，而许多粗略的步子胜过几个完美的。除以 `math.log(2)` 是把代价换算成是非题的个数。学习率会越走越小，因为快到谷底时，大步子只会把分数踢来踢去。在第一张图里按<a class="act" href="#z2-train" data-go='{"rate":400}'>大步</a>，看看一开始步子就太大会怎样。

## 每个人都会写的错 {#bug}

把 `backward` 里的 `+=` 改成 `=`，再运行一次。没有报错。坡度照样是数，分数照样在动，可是 2,000 步之后，考试成绩还是 6.36。它什么都没学到。

用在两个地方的数需要两个坡度，用 `=` 的话，后一个会盖掉前一个。训练模型难就难在这里。普通的代码错了，通常会崩溃。这种代码错了，只是学得很差，或者根本学不会，原因得你自己去找。所以才要用推一推的办法来核对。我会先写核对，再写别的。

## 得到了什么 {#gained}

从阶梯上看，什么都没得到。它还是同一种表，还是只记一个字母，成绩比数数差了一点点。

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>这个系列的所有模型，考的都是同样的 178 段隐藏文字。蓝色是你正在读的这一篇。</figcaption>
</figure>

可是看看这个循环需要什么。它需要一个由已知倍数的步骤组成的计算，最后有一个代价。它不在乎这个计算是不是一张表。中间放什么都行，只要是用加法、乘法和另外几种运算搭出来的，同样这四十行就能找出里面每个数该往哪边转。

那么中间该放什么？在[第三篇]({{ site.baseurl }}/zh{% post_url 2027-01-02-giving-every-letter-a-place-on-a-map %})里，会是一个看得出两个字母相似的模型。

<details class="methods" markdown="1">
<summary>细节，以及和 PyTorch 的比较</summary>

**那四十行**和 Andrej Karpathy 的 [micrograd](https://github.com/karpathy/micrograd) 很接近，思路一样，他的运算更多一些。他按谁依赖谁来排序，我用的是造出来的先后，效果一样，代码更短。

**在你的浏览器里。** 第一张图走的是同样的步子，批次大小和学习率都一样，只是随机挑的字母对不同。它用的是第三张图得出的捷径，机会减去实际发生的，没有用带子。这样才快得可以看着它学。

**为什么不正好是 3.62？** 训练很短，而少见的行很少被挑中。大写的 Q 在全部训练文字里只出现 15 次，所以它那一行在 2,000 步里几乎没动。步数越多，差距越小。

**误差。** 推动 0.001 得到的坡度略有偏差，大约是推动量的一半乘以弯曲的程度。在这里，三位小数看不出来。

</details>
