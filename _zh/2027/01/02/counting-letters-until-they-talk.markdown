---
layout: post
title: "数字母，数到它开口说话"
summary: "从零开始造一个语言模型。第一篇只要会一点 Python，用不到你没学过的数学。"
description: >-
  从零开始造语言模型，第一篇。数一数哪个字母后面跟着哪个字母，掷骰子来写字，再用是非题的个数衡量它有多意外。每一行代码都能运行。
tags: [语言模型, LLM, 从零开始, 零基础, 教程, Python, bigram, n-gram, 熵, 比特, Karpathy]
excerpt: >-
  按一下按钮，机器就写出下一个字母。它写得很糟糕，可它确实是一个语言模型。这是六篇文章里的第一篇，我们会用一个个能运行的小程序，把它变成一个会照你说的做的模型。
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

按几下**下一个字母**，再按**一直写**。

<figure class="fig wide quiet qk zr" id="z1-write" data-no-zh data-zero="{{ '/assets/data/zero/' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>机器只看得见最后一个字母，就是蓝色的那个。每根柱子是某个字母在这个博客的 1,602 段英文里紧跟着出现的比例。它按柱子的高低掷骰子。点一根柱子，就由你来替它选。</figcaption>
</figure>

它写得很糟糕。可它也是一个语言模型：看一段文字，给接下来可能出现的每样东西标上一个机会，掷骰子，然后再来一遍。ChatGPT 跑的是同一个循环，只是它的柱子准得多。

这是六篇文章里的第一篇。我们会从这台机器出发，走到一个会照你说的做的小模型。每篇是一个程序，每个程序都修好前一个的毛病，全部都能在没有显卡的笔记本电脑上运行。

你需要看得懂 `for` 循环。别的我都会在用到时解释。路线参照 Andrej Karpathy 的 [Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html)，那是一套讲得比这里更深的视频。不同的是文字：这个系列里的模型，学的是这个博客的英文版。

## 准备两个文件 {#setup}

新建一个空文件夹，把 [blog.txt]({{ '/assets/data/zero/blog.txt' | relative_url }}) 放进去。里面是截至昨天我在这里发表的每一段英文，一行一段，一共 394,000 个字符。再在旁边建一个 `count.py`，一边读一边把下面的代码贴进去，或者直接[下载写好的文件]({{ '/assets/data/zero/count.py' | relative_url }})。运行的命令是 `python3 count.py`，什么都不用安装。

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

## 数 {#count}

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

## 掷骰子 {#write}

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

## 打个分 {#surprise}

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

只靠数相邻的两个字母，就从 6.36 降到了 3.62。后面整个系列都用这个分数。每个模型参加的都是同一场考试，考的是同样的 178 段。

## 多记几个 {#memory}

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

## 数数做不到的事 {#limits}

数的办法还可以更聪明。七个字母没见过，就退回六个，再退回五个。这样能降到 2.21，有几十年的时间，好的语言模型就是这么做的。记住这个数，接下来的两篇都会在它面前难堪。

可是再聪明，表还是表。“The cat sat”和“the dog sat”是两个不同的行，从一行学到的东西，对另一行毫无帮助。要做得更好，模型得注意到有些东西是相似的。

为此我们需要一个里面有东西可以调的模型，还需要调它的办法。下面就是整个系列要去的地方。点一行，看看那个模型写出来是什么样。

<figure class="fig wide quiet qk zr" id="zr-ladder" data-no-zh>
  <div class="qk-body"></div>
  <figcaption>这个系列的所有模型，考的都是同样的 178 段隐藏文字。蓝色是你正在读的这一篇。</figcaption>
</figure>

在[第二篇]({{ site.baseurl }}/zh{% post_url 2027-01-02-teaching-a-number-which-way-to-move %})里，我们会把数出来的次数全部扔掉，从一张什么都不知道的表开始，让它自己找出同样的数。这听起来很奇怪，答案明明已经有了。可是找到它们的那个办法，正是后面每一个模型的训练方法。

<details class="methods" markdown="1">
<summary>文字、考试，以及我没讲的</summary>

**文字。** `blog.txt` 收录了截至 2027 年 1 月 1 日这里发表的 44 篇文章的英文段落、标题、图注和列表项。代码、公式、表格和中文版都没有收。少于 20 个字符的段落、完全重复的段落，以及含有出现不到 20 次的符号的段落也没有收。弯引号和长破折号换成了普通的。[脚本](https://github.com/Sir-Teo/blogs/blob/main/_tools/zero-to-hero/corpus.py)在 GitHub 上。

**考试。** 不管来自哪篇文章，每十段藏起一段。所以考的是“同一个博客的另一段话”，模型读过那篇文章的其余部分。换成全新的话题会更难。

**那个 0.01。** 我也试过给每个组合白送整整一次。只记一个字母时几乎没有区别。记三个字母时就差多了，是 3.05，因为大多数行都很短，白送的次数把真正的次数淹没了。

**更聪明的数法。** 2.21 用的是 [Witten–Bell](https://ieeexplore.ieee.org/document/87000) 平滑，最多记四个字母。它把长短不同的表混在一起，如果某一行总是冒出新字母，就少信它一点。记忆超过四个字母，成绩又会慢慢变差。

**比特和奈特。** 包括 PyTorch 在内，很多程序用的是自然对数。把它们的数除以 0.693，就是问题的个数。

</details>
