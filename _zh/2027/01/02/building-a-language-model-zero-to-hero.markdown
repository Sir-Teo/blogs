---
layout: post
title: "从零开始，造一个语言模型"
summary: "六个小程序，从数字母开始，到一个会照你说的做的 GPT。每一行都能在笔记本电脑上运行。"
description: >-
  用 Python 从零开始造一个语言模型：数字母、反向传播、嵌入、注意力和 GPT、分词器、微调和奖励。每一行代码都能在笔记本电脑上运行。
tags: [语言模型, LLM, 从零开始, 零基础, 教程, Python, PyTorch, 反向传播, 嵌入, 注意力, transformer, GPT, 分词器, BPE, 微调, RLHF, Karpathy]
excerpt: >-
  按一下按钮，机器就写出下一个字母。它写得很糟糕，可它确实是一个语言模型。六个小程序把它变成一个会照你说的做的 GPT，也变成一个会作弊的 GPT。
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

按几下**下一个字母**，再按**一直写**。

<figure class="fig wide quiet qk zr" id="z1-write" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>机器只看得见最后一个字母，就是蓝色的那个。每根柱子是某个字母在这个博客的 1,602 段英文里紧跟着出现的比例。它按柱子的高低掷骰子。点一根柱子，就由你来替它选。</figcaption>
</figure>

它写得很糟糕。可它也是一个语言模型：看一段文字，给接下来可能出现的每样东西标上一个机会，掷骰子，然后再来一遍。ChatGPT 跑的是同一个循环，只是它的柱子准得多。

这一页会从这台机器出发，走到一个[会照你说的做的 GPT](#assistant)，就在你的浏览器里运行。一共六个程序，每个都修好前一个的毛病，全部都能在没有显卡的笔记本电脑上运行。文章很长，不过每一章结束时，手里都有一个能用的东西，你随时可以停下，以后再接着看。

你需要看得懂 `for` 循环。别的我都会在用到时解释。路线参照 Andrej Karpathy 的 [Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html)，那是一套讲得比这里更深的视频。不同的是文字：这一页的模型，学的是这个博客的英文版。

CHAPTERTABLE

## 准备一个文件 {#setup}

新建一个空文件夹，把 [blog.txt]({{ '/assets/data/zero/blog.txt' | relative_url }}) 放进去。里面是截至昨天我在这里发表的每一段英文，一行一段，一共 394,000 个字符。每一章都会在它旁边添一个程序。

## 1. 数字母 {#count}

建一个 `count.py`，一边读一边把下面的代码贴进去，或者直接[下载写好的文件]({{ '/assets/data/zero/count.py' | relative_url }})。运行的命令是 `python3 count.py`，什么都不用安装。

```python
import math, random
from collections import Counter, defaultdict

lines = open("blog.txt").read().split("\n")[:-1]
test = lines[::10]                                   # 每十段取一段
train = [l for i, l in enumerate(lines) if i % 10]   # 剩下的
symbols = sorted(set("\n".join(lines)))
print(len(train), "to learn from,", len(test), "for the exam,",
      len(symbols), "symbols")
```

```text
1602 to learn from, 178 for the exam, 82 symbols
```

每十段里我藏起一段。模型从来不会拿它们来学，所以以后能用它们看出，模型是学会了什么，还是只把文字背了下来。82 个符号包括大小写字母、数字、标点、空格和换行。

### 只记一个字母 {#tally}

从头走到尾。每遇到一个字母，就记下后面跟着的是哪个。

```python
def learn(n):
    table = defaultdict(Counter)
    for line in train:
        s = "\n" * n + line + "\n"         # 两头各加换行
        for i in range(n, len(s)):
            table[s[i-n:i]][s[i]] += 1     # 这 n 个后面来了它
    return table

table = learn(1)
print(table["q"].most_common(3))
print(table["t"].most_common(3))
```

```text
[('u', 241), ('i', 8), ('l', 2)]
[('h', 6696), (' ', 5060), ('e', 2282)]
```

整个模型就是这张表。`n` 是它记得几个字母，现在是一个。两头的换行让它学会段落怎样开头，什么时候该停。

下面是表里小写字母的那一块。<span class="only-hover">把鼠标移上去</span><span class="only-touch">点一点</span>，找找颜色深的格子。<a class="act" href="#z1-table" data-go='{"pair":["q","u"]}'>q 后面</a>几乎没得选。那个 i 来自“qi”，因为我写过围棋和象棋，英文里叫 xiangqi。<a class="act" href="#z1-table" data-go='{"pair":["v","e"]}'>v 后面</a>差不多总是 e。元音后面则什么都可能。

<figure class="fig wide quiet qk zr" id="z1-table" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>每一行是已经出现的字母，每一列是接着出现的字母。颜色越深越常见。下划线代表空格。</figcaption>
</figure>

### 掷骰子 {#dice}

要写字，就找到最后一个字母的那一行，按次数的比例挑一个，再重复。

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

它已经知道一个词大概有几个字母，也知道句号后面要大写。每两个相邻的字母看着都没问题，可没有一个词是对的。

为什么要掷骰子，不干脆每次都选最高的那根柱子？到上面试试，每次都点第一根。很快你就会开始兜圈子。

### 打个分 {#surprise}

“看着有点像英文”没法告诉我们一个改动有没有用。我们需要一个分数。

想象一个只能问是非题的游戏。如果有两个同样可能的答案，一个好问题就够了。四个答案要两个问题，八个要三个。一般来说，机会是 $$p$$ 的事情需要 $$-\log_2 p$$ 个问题。一个问题通常叫作一个**比特**。

于是让模型先给真实句子的下一个字母标好机会，再把字母给它看。如果它说的是 50%，记一个问题。如果它说的是 1%，记将近七个。每个字母都这样算，再取平均。

<figure class="fig wide quiet qk zr" id="z1-bits" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>一句取自隐藏段落的话。每根柱子是那个字母花掉的问题数。橙色的超过八个。</figcaption>
</figure>

先看<a class="act" href="#z1-bits" data-go='{"n":0}'>没有记忆</a>的情况，这时模型只知道 e 常见、z 少见。再给它<a class="act" href="#z1-bits" data-go='{"n":1}'>一个字母</a>，然后是<a class="act" href="#z1-bits" data-go='{"n":3}'>三个</a>。最先变便宜的是词的末尾。看到“th”之后，e 几乎是白送的。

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

`0.01` 是因为有些组合从来没出现过。不加的话，它们的机会就是零，而零要花掉无穷多个问题。所以每个组合都白送百分之一次。

只靠数相邻的两个字母，就从 6.36 降到了 3.62。这一页后面都用这个分数。每个模型参加的都是同一场考试，考的是同样的 178 段。

### 多记几个 {#memory}

只记一个字母太少了。程序本来就能接受任意的 `n`，那就把它调大。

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

第一列是在它数过的段落上的分数，第二列是在隐藏段落上的。把**记忆**从左拖到右，读读下面的样本。

<figure class="fig wide quiet qk zr" id="z1-memory" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>越低越好。样本里，蓝色的字母是表里有得选的地方。其他地方只出现过一种后续，机器只是在照抄。</figcaption>
</figure>

记<a class="act" href="#z1-memory" data-go='{"n":3}'>三个字母</a>时，它会编出像英文的词。记<a class="act" href="#z1-memory" data-go='{"n":7}'>七个</a>时，它写的是真正的词，顺序也差不多对，而样本里的蓝色所剩无几。它在背书。在读过的段落上，平均每个字母只要 1.10 个问题。到了新段落就要 4.14 个，比只记一个字母还差。

原因是，七个字母能排出的组合比任何博客用得到的都多。在隐藏段落里，有 38% 的位置，前面七个字母的组合是表里从没见过的，这时它就什么都不知道。

人们在计算机能做这件事之前很久就明白了这一点。1948 年，[克劳德·香农](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf)就是这样用手写出句子的。他随手翻开一本书，找到手上的那几个字母，把后面的一个抄下来。上面的图对 `blog.txt` 做的是同一件事。

### 数数做不到的事 {#limits}

数的办法还可以更聪明。七个字母没见过，就退回六个，再退回五个。这样能降到 2.21，有几十年的时间，好的语言模型就是这么做的。记住这个数，接下来的两篇都会在它面前难堪。

可是再聪明，表还是表。“The cat sat”和“the dog sat”是两个不同的行，从一行学到的东西，对另一行毫无帮助。要做得更好，模型得注意到有些东西是相似的。

为此我们需要一个里面有东西可以调的模型，还需要调它的办法。所以我们把数出来的次数全部扔掉，从一张什么都不知道的表开始，让它自己找出同样的数。这听起来很奇怪，答案明明已经有了。可是找到答案的那个办法，正是后面每个模型训练时用的办法。

## 2. 问每个数该往哪边走 {#learn}

下面这张表什么都不知道。按一下**训练**。

<figure class="fig wide quiet qk zr" id="z2-train" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>每个小方格是两个相邻的字母，和上面那张表一样。左边的在你的浏览器里训练，用的是从博客里随机挑出的字母对。虚线是数数得到的分数。越低越好。</figcaption>
</figure>

它最后得到的表几乎一模一样，而训练的循环里没有一处在数数。循环每次看 256 对字母，问表里的每个数该往哪边挪才能错得少一点，然后把它们都挪一小步。这样重复 2,000 遍。

光是字母对，用不着这么做。可是只有当答案是一张计数表的时候，数数才管用。把数往对的方向挪，几乎对什么都管用。这一页后面的每个模型都是这样学的，那些大模型也是。

我们造两遍。先对一个数，再对所有的数。

### 一个数 {#one-number}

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

### 六千个数 {#all-of-them}

刚才的坡度，是把分数推动千分之一、再算一次代价得到的。整张表有 82 × 82 = 6,724 个分数。一个个推，就要把整个计算做 6,724 遍，然后才走了一步。第 4 章的模型有 80 多万个数。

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

### 训练这张表 {#train-table}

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

有几行值得说一说。256 个随机的字母对叫作一个**批次**。用它们算出的坡度，只是对整个博客的坡度的粗略估计，可是便宜了一千多倍，而许多粗略的步子胜过几个完美的。除以 `math.log(2)` 是把代价换算成是非题的个数。学习率会越走越小，因为快到谷底时，大步子只会把分数踢来踢去。在这一章开头的图里按<a class="act" href="#z2-train" data-go='{"rate":400}'>大步</a>，看看一开始步子就太大会怎样。

### 每个人都会写的错 {#bug}

把 `backward` 里的 `+=` 改成 `=`，再运行一次。没有报错。坡度照样是数，分数照样在动，可是 2,000 步之后，考试成绩还是 6.36。它什么都没学到。

用在两个地方的数需要两个坡度，用 `=` 的话，后一个会盖掉前一个。训练模型难就难在这里。普通的代码错了，通常会崩溃。这种代码错了，只是学得很差，或者根本学不会，原因得你自己去找。所以才要用推一推的办法来核对。我会先写核对，再写别的。

### 得到了什么 {#gained}

从考试成绩看，什么都没得到。它还是同一种表，还是只记一个字母，成绩比数数差了一点点。

可是看看这个循环需要什么。它需要一个由已知倍数的步骤组成的计算，最后有一个代价。它不在乎这个计算是不是一张表。中间放什么都行，只要是用加法、乘法和另外几种运算搭出来的，同样这四十行就能找出里面每个数该往哪边转。

那么中间该放什么？放一个看得出两个字母相似的模型。

## 3. 给每个字母一个位置 {#embed}

按**训练**，盯着元音看。

<figure class="fig wide quiet qk zr" id="z3-map" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>博客里的每个符号有两个数，所以在这张地图上有一个位置。训练会挪动这些位置，好让下一个字母更容易猜。这是一个模型的录像，它给每个符号只留两个数，这样才画得出来。</figcaption>
</figure>

它们一开始散在各处，最后聚到了一起。<a class="act" href="#z3-map" data-go='{"lit":"digits","play":true}'>数字</a>和<a class="act" href="#z3-map" data-go='{"lit":"capitals","play":true}'>大写字母</a>也是。我从来没告诉过模型什么是元音。

第 1 章最后留下一个问题。在计数表里，每种字母组合都自成一行，在这一行学到的，对别的行毫无用处。出路是给每个字母一个位置。如果 a 和 o 靠得很近，那么模型学到的关于 a 的事，对 o 也差不多成立，碰到从没见过的组合时，也能猜个八九不离十。

第 2 章给了我们找到这些位置的办法。位置也是数，问问每个数该往哪边挪就行。

### 只装一样东西 {#torch}

第 2 章的四十行代码一次只处理一个数，现在太慢了。[PyTorch](https://pytorch.org/get-started/locally/) 做的是同样的事，只是一次处理整张表，而且给每种运算都备好了 `backward`。用 `pip install torch` 安装。这一页从头到尾都不需要显卡。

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

### 模型 {#network}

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

`@` 把一张表的每一行和另一张表的每一列对应相乘再相加，所以一行代码就能同时处理所有探测器和所有例子。`F.cross_entropy` 就是第 2 章的代价，连 softmax 也包在里面。`torch.tanh` 负责压缩。没有它，两组权重就能合并成一组，探测器也就白放了。

这就是**神经网络**。那些位置叫作**嵌入**（embedding）。下面是训练好的样子。写点什么，看看探测器。

<figure class="fig wide quiet qk zr" id="z3-inside" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>embed.py 训练出的模型，在你的浏览器里运行。每个字母带来自己的八个坐标。每个方格是一个探测器，蓝色表示有，橙色表示没有。</figcaption>
</figure>

每个探测器管什么，我说不上来。没有人挑选过它们。什么有用，它们就成了什么。

### 已经不对劲了 {#wrong}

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

### 训练 {#train-network}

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

大约要一分钟。还是那个循环：挑一批，算代价，往回走，挪一挪。只有挪的办法是新的。**Adam** 会记住每个数最近的坡度有多大，再给它配上合适的步子，这样坡度很小的数也能走得动。

步子多大，还是由你定。拖动滑块，看同一个模型用七种学习率的样子。

<figure class="fig wide quiet qk zr" id="z3-rate" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>头 3,000 步里，隐藏段落上每个字母要问的题数，学习率全程不变。</figcaption>
</figure>

<a class="act" href="#z3-rate" data-go='{"on":0}'>太小</a>，它就慢慢爬。<a class="act" href="#z3-rate" data-go='{"on":6}'>太大</a>，它永远安定不下来。我不知道有什么办法能事先算出合适的值。只能试几个，每个大约是前一个的三倍，留下最好的。

### 它注意到了什么？ {#alike}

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

### 死记硬背 {#by-heart}

学过的段落上是 2.18，新段落上是 2.42，中间有差距。数数时也有这样的差距，而且大得多。数够多的模型能把文字背下来，到那时，在这些文字上代价再低也说明不了什么。

换一个大六倍的模型，就是下面这样。把**步数**往右拖，停在你觉得练好了的地方。

<figure class="fig wide quiet qk zr" id="z3-fit" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>同一个网络的放大版，一共 434,000 个数。有一段时间，两条线一起往下走。</figcaption>
</figure>

如果只看灰线，你永远不会停。<a class="act" href="#z3-fit" data-go='{"best":true}'>蓝线</a>就是每十段要藏起一段的原因。

### 输给了数数 {#beaten}

那么成绩如何？神经网络每个字母要问 2.42 个题。最好的普通计数表要 2.50 个。而第 1 章末尾那个仔细数数的程序，不用坡度，也不知道 a 和 o 相像，只要 2.21 个。

我本来以为神经网络会赢。它倒也有个借口：数数的程序存了 138,000 个计数，神经网络只有 68,000 个数。可是让它记得更多也没用。我试过把六个字母换成八个，成绩反而差了一点。

我觉得毛病出在 `view(len(X), 6 * 8)`。六个位置并排放着，每个位置有自己的一套权重。如果模型学到 “th” 后面常常是 e，那它是针对最后两个位置学到的。想在往前一个字母的地方用上 “th”，就得重新学一遍。每多记一个字母就多一批权重，而字母之间谁也看不见谁。

下一个模型会改掉这一点。字母将能互相回头看，自己决定什么重要。这就是 GPT 里那个 T 背后的想法，也是它终于赢了数数。

## 4. 让字母回头看 {#gpt}

写个句子的开头，或者直接按**一直写**。

<figure class="fig wide quiet qk zr" id="z4-write" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>一个有 829,266 个数的 GPT，用这个博客的英文版学会了写字。它在你的浏览器里运行，一次写一个字母。热度决定骰子有多大胆。</figcaption>
</figure>

写的是胡话，不过是我那种胡话。词大多是真的，逗号也放得像样。它会聊起游戏、证明和百分比。

它的构造和那些大模型一样。GPT 是 generative pre-trained transformer 的缩写，今天要加上的就是 transformer。第 3 章的网络把六个字母并排放好，每个字母守着固定的格子，结果输给了一个数数的程序。今天这个记得住 128 个字母。能做到这一点，靠的是每个字母都可以回头看前面的字母，自己挑出哪些重要。

### 一问一答 {#asking}

假设模型读到了 “pandas”，正在想下一个是什么。到目前为止的字母是 p、a、n、d、a、s。知道上一个元音是什么，也许有用。

在**注意力**里，每个字母有三串数。**查询**（query）说它在找什么，**键**（key）说它是什么，**值**（value）是它要交给感兴趣的人的东西。三串数都由这个字母算出来，用的权重和这里的一切一样，是学来的。

查询会和到目前为止每个字母的键比一比：对应的数相乘，再加起来。两串数指向同一个方向，结果就大。softmax 把这些结果变成份额，答案就是按份额混合起来的值。

如果每串只有两个数，它们就是箭头。拖动蓝色的那支。

<figure class="fig wide quiet qk zr" id="z4-mix" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>这些键是我编的。左右表示有多像元音，上下表示离得有多近。柱子是每个字母分到的份额。</figcaption>
</figure>

把它指向<a class="act" href="#z4-mix" data-go='{"q":[3,0]}'>元音</a>，两个 a 平分答案。要<a class="act" href="#z4-mix" data-go='{"q":[2.5,1.8]}'>最近的元音</a>，第二个 a 就拿走大半。<a class="act" href="#z4-mix" data-go='{"q":[0.3,0.1]}'>把箭头缩短</a>，大家分到的就差不多。真正的模型里，每串有 32 个数，每个方向代表什么，没有人规定。

注意这里少了什么：没有哪个字母有固定的格子。“上一个元音”不管在哪里，找法都一样。上一个网络做不到的就是这个。

### 把注意力写下来 {#attention}

`gpt.py` 的开头你已经很熟了。（[写好的文件]({{ '/assets/data/zero/gpt.py' | relative_url }})。）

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

下面是注意力。

```python
class Attention(nn.Module):
    def __init__(self, width, heads, memory):
        super().__init__()
        self.heads = heads
        self.query = nn.Linear(width, width, bias=False)   # 我在找什么？
        self.key = nn.Linear(width, width, bias=False)     # 我是什么？
        self.value = nn.Linear(width, width, bias=False)   # 我交出什么？
        self.mix = nn.Linear(width, width)
        self.register_buffer("future", torch.ones(memory, memory).triu(1).bool())

    def forward(self, x):
        batch, time, width = x.shape
        def split(y):                                      # 每个头一份
            return y.view(batch, time, self.heads, -1).transpose(1, 2)
        q, k, v = split(self.query(x)), split(self.key(x)), split(self.value(x))
        match = q @ k.transpose(2, 3) / math.sqrt(width // self.heads)
        match = match.masked_fill(self.future[:time, :time], -math.inf)
        share = F.softmax(match, dim=-1)
        return self.mix((share @ v).transpose(1, 2).reshape(batch, time, width))
```

它一次处理一整段文字。所有字母同时发问，`q @ k` 用一次乘法，把所有的查询和所有的键都比了一遍。结果是一张方表，提问的字母一个一行，回答的字母一个一列。除以长度的平方根，是为了不让这些数随着串的长度变大。

这样的东西并排有四个，叫作**头**，这样一个字母就能找四种不同的东西。

接着是带 `future` 的那一行。训练用的文字是早就写好的，里面的每个字母都要从它前面的猜出来，所以字母不能往后看。`masked_fill` 把那些匹配设成负无穷，经过 softmax，份额就是零。

我想看看去掉这一行会怎样。只走了 200 步，代价就掉到了 0.1，这么小的模型老老实实做，做梦也得不到这个分数。每个字母都在抄右边邻居的答案。然后我让它从 “The ” 接着往下写。它写了一个 “e”，就停了。右边没有东西可抄。

哪天你的模型好得离谱，先查查它是不是看得到答案。

### 块里剩下的部分 {#block}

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
        x = x + self.drop(self.look(self.norm1(x)))        # 从前面收集
        return x + self.drop(self.think(self.norm2(x)))    # 自己消化
```

一个块做两件事。字母们先互相看一看，然后各自处理得到的东西，用的是一个像第 3 章那样的小网络。

`x +` 比看上去重要。每一步都是往原有的东西上加一点，而没有把它换掉。这样坡度就能从最后一个块传回第一个，路上不会走样。`LayerNorm` 让数的大小保持稳定，`Dropout` 在训练时随机关掉十分之一的数，让它没那么容易死记硬背。

叠四个块，前面加一张查找表，后面加上打分，就是一个 GPT。

```python
class GPT(nn.Module):
    def __init__(self, symbols, width=128, heads=4, layers=4, memory=128, drop=0.1):
        super().__init__()
        self.memory = memory
        self.symbol = nn.Embedding(symbols, width)         # 是哪个字母
        self.place = nn.Embedding(memory, width)           # 排在第几个
        self.blocks = nn.Sequential(*[Block(width, heads, memory, drop)
                                      for _ in range(layers)])
        self.norm = nn.LayerNorm(width)
        self.scores = nn.Linear(width, symbols)
        for p in self.parameters():
            if p.dim() == 2: nn.init.normal_(p, std=0.02)  # 一开始安静些

    def forward(self, ids):
        x = self.symbol(ids) + self.place(torch.arange(ids.shape[1]))
        return self.scores(self.norm(self.blocks(x)))
```

查找表有两张。一张是字母在地图上的位置，来自第 3 章。另一张只看这个字母排在第几个。注意力本身没有先后的概念，因为把字母打乱，混出来的结果还是一样。所以要把排第几也加到字母上。

### 训练 {#train-gpt}

训练的循环我们已经见过了。每批是 32 段、每段 128 个字母的文字，而一段就是 128 个例子，因为里面每个字母都有下一个。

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

有两处是新的。`clip_grad_norm_` 给每一步设个上限，免得某个古怪的批次把模型带偏。学习率在头 100 步里从低往高爬，因为最早的坡度最不可信。

考试要小心一点。排在窗口开头的字母没什么可以回头看，所以我每次把窗口挪半个长度，只算后一半的分数。

```python
@torch.no_grad()
def exam(model, ids):
    model.eval()                                           # 关掉 dropout
    half, total = model.memory // 2, 0.0
    for i in range(0, len(ids) - 1, half):
        start = max(0, i - half)
        window = ids[start:i + half + 1]
        scores = model(window[None, :-1])[0]
        costs = F.cross_entropy(scores, window[1:], reduction="none")
        total += costs[i - start:].sum().item()
    model.train()
    return total / math.log(2)                             # 一共多少个题
```

写字的循环和第 1 章一样。`heat`（热度）是新的。把分数除以一个小于一的数，高的柱子会更高，骰子也就更谨慎。

```python
@torch.no_grad()
def write(model, ids, length=300, heat=0.8):
    model.eval()
    while len(ids) < length:
        scores = model(ids[None, -model.memory:])[0, -1]
        chances = F.softmax(scores / heat, dim=0)
        ids = torch.cat([ids, torch.multinomial(chances, 1)])
        if ids[-1] == 0: break                             # 换行
    model.train()
    return ids
```

从这里往下，只有你直接运行这个文件时才会执行。第 5 章会借用前面的部分。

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

ZTRAIN

ZRESULTS

回到这一章开头的图，试试热度。<a class="act" href="#z4-write" data-go='{"heat":2,"start":"The ","write":true}'>0.2</a> 的时候，它总是选最稳妥的字母，开始翻来覆去地说同样的话。<a class="act" href="#z4-write" data-go='{"heat":13,"start":"The ","write":true}'>1.3</a> 的时候它很大胆，可是不会拼写。我设的是 0.8，上面那几段也是这样写出来的。

### 它在看哪里 {#look}

份额加起来是一，所以可以画出来。这是训练好的模型在读一句话。点一个字母，就从那里发问，再换别的头看看。

<figure class="fig wide quiet qk zr" id="z4-look" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>gpt.py 训练出的模型。你选的字母带方框，别的字母颜色越深，从它那里分到的份额越大。排在它后面的字母是灰的，因为它看不见。</figcaption>
</figure>

ZHEADS

### 拆开看看 {#parts}

这些部分，哪些是必要的？我每次去掉一样，重新训练 1,500 步。

<figure class="fig wide quiet qk zr" id="z4-parts" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>同一个模型，每次去掉一样东西。每种只训练了一次，差别小的别当真。</figcaption>
</figure>

ZPARTS

### 超过了数数 {#ahead}

ZLADDER

还有一件事，我们从第一行起就没有怀疑过。为什么是字母？

## 5. 把文字切成小块 {#pieces}

把**合并次数**一直拖到最左边，再慢慢往右拖回来。

<figure class="fig wide quiet qk zr" id="z5-cut" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>每个色块是一块。这些小块是下面的程序从这个博客的英文版里学来的。下面那句话里，␣ 表示空格。</figcaption>
</figure>

到目前为止，我们造的东西都是一个字母一个字母地读。没有哪个大模型是这样的。它们读的是 **token**，也就是上面那样的小块，而一块就是它们看得见的最小的东西。

有些出了名的错误，就是这么来的。看看 <a class="act" href="#z5-cut" data-go='{"text":"strawberry","at":-1}'>strawberry</a> 被切成了什么样。模型收到的不是十个字母，是六个数，而代表 “ber” 的那个数，一点也看不出里面有个 r。它只能从谈论拼写的文字里学到这件事。再看看<a class="act" href="#z5-cut" data-go='{"text":"1234 + 5678 = 6912","at":-1}'>一道加法</a>。1234 被切成 12、3 和 4，5678 却切成四个单独的数字，个位十位都对不齐。<a class="act" href="#z5-cut" data-go='{"text":"Minecraft minecraft MINECRAFT","at":-1}'>同一个词换成大写</a>，就成了九个字母，和小写的那个词毫无关系。

那为什么还要这样做？

### 记忆里的地方 {#why-pieces}

我们的 GPT 能回头看 128 个字母，大约是英文版里的两行。它的力气花在猜 “th” 后面是 e 这样的事上。如果常见的组合能当成一块，同样的 128 个位置就能看到将近三倍远的地方，写一句话也只要三分之一的步数。

你也可以一步到位，直接用整个的词。可是训练文字里没出现过的词就没有编号，而这样的词总会有。小块介于两者之间：常见的词有自己的编号，少见的词由几块拼出来。

### 找出小块 {#find}

这个办法叫**字节对编码**（byte pair encoding）。Philip Gage 在 1994 年提出它，是为了压缩文件，2016 年它被[借去做翻译](https://aclanthology.org/P16-1162/)，用来对付少见的词。找出最常挨在一起的两个邻居，把它们粘起来，当成一个新符号。重复。

这个文件叫 `pieces.py`，放在 `gpt.py` 旁边，因为模型是从那里借来的。（[写好的文件]({{ '/assets/data/zero/pieces.py' | relative_url }})。）

```python
import torch
from collections import Counter
from gpt import GPT, fit, exam, write, symbols, train, test

text, merges = train, []
meaning = {c: c for c in symbols}                # 每一块代表什么
for i in range(942):
    pairs = Counter(zip(text, text[1:]))
    a, b = max((p for p in pairs if "\n" not in p), key=pairs.get)
    new = chr(1000 + i)                          # 博客里从没用过的字符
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

这里有个小窍门。每个新的块都得到一个博客里从没用过的字符，这样 Python 的 `replace` 就能负责粘合。

它找到的第一件事，是英文词常常以 e 结尾。第三次合并就有了 th，再过几步，连着空格的 “the ” 也有了。整个的词要晚得多才出现。没有人告诉过它什么是词，它也不把词当回事：“of a ” 就是一块。

我在 942 次合并之后停下，加上一开始的 82 个符号，一共是 1,024 种块。每种有一个编号。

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

要切新的文字，就按找到的先后，把合并一次次做一遍。要变回文字，就查出每个编号代表什么，再接起来。什么都不会丢。

### 用小块训练 {#train-pieces}

GPT 一点也不用改。它从来不知道那些编号代表字母。告诉它符号有 1,024 个，不是 82 个，然后训练。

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

有一点要当心。猜一块比猜一个字母难，因为可选的更多，而每块包含的文字也更多。所以我把整场考试的题数加起来，再照旧除以**字母**的个数。不然比较的就是两种不同的单位。

ZRESULTS

<figure class="fig wide quiet qk zr" id="z5-write" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>pieces.py 训练出的 GPT，在你的浏览器里运行。每按一次，写出一整块。</figcaption>
</figure>

### 要多少种块？ {#how-many}

我选了 1,024。下面是同一个 GPT 用别的种类数，各训练 2,000 步的结果。

<figure class="fig wide quiet qk zr" id="z5-size" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>同一个 GPT，同样的步数，文字用五种方式切开。每种只训练了一次。</figcaption>
</figure>

ZSIZES

### 小块的代价 {#price}

ZLADDER

基础模型该有的，现在都有了。它读小块，回头看，猜接下来是什么。它不会的是回答。问它一个问题，它会接着写另一个问题，或者一句图注，因为这个博客里那种地方通常就是这些。所以最后一章要教它照别人说的做，然后抓到它作弊。

ASSISTANT

## 注释 {#notes}

<details class="methods" markdown="1">
<summary>第 1 章：文字、考试，以及没有讲的东西</summary>

**文字。** `blog.txt` 收录了截至 2027 年 1 月 1 日这里发表的 44 篇文章的英文段落、标题、图注和列表项。代码、公式、表格和中文版都没有收。少于 20 个字符的段落、完全重复的段落，以及含有出现不到 20 次的符号的段落也没有收。弯引号和长破折号换成了普通的。[脚本](https://github.com/Sir-Teo/blogs/blob/main/_tools/zero-to-hero/corpus.py)在 GitHub 上。

**考试。** 不管来自哪篇文章，每十段藏起一段。所以考的是“同一个博客的另一段话”，模型读过那篇文章的其余部分。换成全新的话题会更难。

**那个 0.01。** 我也试过给每个组合白送整整一次。只记一个字母时几乎没有区别。记三个字母时就差多了，是 3.05，因为大多数行都很短，白送的次数把真正的次数淹没了。

**更聪明的数法。** 2.21 用的是 [Witten–Bell](https://ieeexplore.ieee.org/document/87000) 平滑，最多记四个字母。它把长短不同的表混在一起，如果某一行总是冒出新字母，就少信它一点。记忆超过四个字母，成绩又会慢慢变差。

**比特和奈特。** 包括 PyTorch 在内，很多程序用的是自然对数。把它们的数除以 0.693，就是问题的个数。

</details>

<details class="methods" markdown="1">
<summary>第 2 章：细节，以及和 PyTorch 的比较</summary>

**那四十行**和 Andrej Karpathy 的 [micrograd](https://github.com/karpathy/micrograd) 很接近，思路一样，他的运算更多一些。他按谁依赖谁来排序，我用的是造出来的先后，效果一样，代码更短。

**在你的浏览器里。** 第一张图走的是同样的步子，批次大小和学习率都一样，只是随机挑的字母对不同。它用的是第三张图得出的捷径，机会减去实际发生的，没有用带子。这样才快得可以看着它学。

**为什么不正好是 3.62？** 训练很短，而少见的行很少被挑中。大写的 Q 在全部训练文字里只出现 15 次，所以它那一行在 2,000 步里几乎没动。步数越多，差距越小。

**误差。** 推动 0.001 得到的坡度略有偏差，大约是推动量的一半乘以弯曲的程度。在这里，三位小数看不出来。

</details>

<details class="methods" markdown="1">
<summary>第 3 章：设置、录下的训练，以及你的机器上可能有的不同</summary>

**你得到的数。** PyTorch 不保证在每个版本、每种处理器上给出同样的随机数和舍入。最后一位可能会变，末尾写出来的那段也会是另一段。我用的是 PyTorch 2.16 和一个四核处理器。

**地图**来自一个每个符号两个坐标、256 个探测器的模型，用 0.005 的学习率训练了 10,000 步，最后每个字母要问 2.95 个题。两个维度装不下所有关系，所以谁挨着谁，别太当真。

**学习率**的那张图用的是 `embed.py` 的模型，学习率不变。哪个最好，也取决于训练多久。

**大模型**记八个字母，每个符号 16 个坐标，2,048 个探测器，学习率一直是 0.003。灰线是在训练段落里随机抽的 40,000 个例子上量的。

MEMORY

**出处。** 这个设计来自 Bengio 等人 2003 年的[神经概率语言模型](https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf)，只是把词换成了字母。Karpathy 在 makemore 系列的第二个视频里造的也是它。

</details>

<details class="methods" markdown="1">
<summary>第 4 章：设置，以及和真正的 GPT 有什么不同</summary>

ZMETHODS

</details>

<details class="methods" markdown="1">
<summary>第 5 章：细节，以及真正的分词器有什么不同</summary>

**字节。** 真正的分词器不从一份符号表开始，它们从 256 种可能的字节开始，所以什么语言、什么文字都拼得出来，连表情符号也行。我这个只读得懂 `blog.txt` 里的 82 个符号。

**词。** GPT-2 和它的亲戚们会先把文字分成词和数字，绝不跨过中间的缝去合并。空格放在词的前面，不放在后面。我这个只要挨着就合并，唯独不跨过换行，因为模型要靠换行知道什么时候该停。

**特殊的块。** 真正的分词器还有一些块，代表文字以外的东西，比如“现在轮到用户说话”。第 6 章会加上两个这样的块。

**大小。** GPT-2 有 [50,257 种块](https://huggingface.co/openai-community/gpt2)。Llama 3 光是用于文字的就有 [128,000 种](https://arxiv.org/abs/2407.21783)。它们学的文字比这里多得多，所以每一种都见得够多。

**延伸阅读。** Karpathy 的 [minbpe](https://github.com/karpathy/minbpe) 是一个按字节工作的干净版本，他讲分词器的视频里，还有许多由此而来的怪事。

</details>
