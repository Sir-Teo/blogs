---
layout: post
title: "没有凹陷的立体，八个缩小的自己就能盖住"
series: proofs
summary: "一个 1957 年的问题，八盏灯，和一个没有半点余量的证明。"
description: >-
  把一个没有凹陷的立体缩小一点，八个副本总能盖住原来的它。动手玩灯光、副本，以及 2026 年借助 AI 找到的证明。
tags: [mathematics, geometry, ai, proofs]
image: /assets/social/covering-any-solid-with-eight-smaller-copies.png
date: 2026-12-24 13:20:00 -0500
excerpt: >-
  把一个立体缩小一点，要用几个副本才能盖住原来的它？盒子要八个。今年十一月，一个借助 AI 找到的证明说：只要没有凹陷，任何立体八个都够。它的办法是开灯。
links:
  - title: 论文
    url: https://arxiv.org/abs/2611.32334
  - title: 问题综述
    url: https://arxiv.org/abs/1602.06040
  - title: 第一篇后续
    url: https://arxiv.org/abs/2612.08811
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-hadwiger.css
scripts:
  - /assets/js/proof-hadwiger-math.js
  - /assets/js/proof-hadwiger.js
---

画一个正方形。现在只准用小一点的正方形，把它盖住。

<figure class="fig wide quiet hw" id="hw-cover">
  <div class="hw-body"></div>
  <figcaption>拖动副本，试着把蓝色全盖住。可以平移，可以重叠，不能转。你每挪一下，页面都会检查大约 2,000 个点，看哪里还没盖住。</figcaption>
</figure>

三个正方形只差一点点，总有一个角还露着。这是逃不掉的。小一号的正方形不够宽，盖不住大正方形的两个角，所以四个角就要<a class="act" href="#hw-cover" data-go='{"kind":"square","n":4,"size":0.6}'>四个副本</a>。把正方形推斜，<a class="act" href="#hw-cover" data-go='{"kind":"slant","n":4,"size":0.6}'>还是四个</a>。可是<a class="act" href="#hw-cover" data-go='{"kind":"triangle","n":3,"size":0.7}'>三角形</a>、<a class="act" href="#hw-cover" data-go='{"kind":"penta","n":3,"size":0.84}'>五边形</a>和<a class="act" href="#hw-cover" data-go='{"kind":"disc","n":3,"size":0.89}'>圆</a>，三个就够了。

现在换个没有凹陷、没有洞的立体试试。（一颗长着一百根细刺的星星，可能要一百来个副本，一个尖一个。）盒子有八个角，所以要八个小盒子。会不会有哪块歪歪扭扭的石头要用九个？

将近七十年，没人能排除这种可能，最好的结果只能保证十四个。今年十一月的一个星期二，一篇有三位作者、背后还有一套 AI 系统的论文说，只要没有凹陷，[八个总是够的](https://arxiv.org/abs/2611.32334)。

## 解决了平面情形的人 {#the-man-who-settled-the-flat-case}

弗里德里希·威廉·列维是莱比锡的代数学家，一战时立过功、得过勋章。他有犹太血统，1935 年[被学校解职](https://mathshistory.st-andrews.ac.uk/Biographies/Levi_Friedrich/)。他在加尔各答从头开始，后来搬到孟买，1952 年回到德国。1955 年，67 岁的他发表了一篇两页的短文，讲没有凹陷的平面图形：四个缩小的副本总是够的；只有正方形和推斜了的正方形，也就是平行四边形，才非要四个，其余的三个就够。

两年后，伯尔尼的教授胡戈·哈德维格在他主持的未解问题专栏里问：三维以及更高维呢？我见到的引文只是一个问题，里面没有数字，不过 2026 年的论文说他也猜过。1960 年，戈赫贝格（Gohberg）和马库斯（Markus）在基希讷乌的一本期刊上写下了规律：平面 4 个，空间 8 个，每多一维就翻一倍，而且只有盒子和推斜了的盒子才用得满。据[一篇综述](https://arxiv.org/abs/1602.06040)说，他们当时似乎并不知道列维和哈德维格的工作。

同一期里，就在他们前面那篇，弗拉基米尔·博尔强斯基有个漂亮的想法。别想副本了，想想灯。

<figure class="fig wide quiet hw" id="hw-lamps">
  <div class="hw-body"></div>
  <figcaption>每盏灯发出平行光，就像从很远的地方照来。光要照进立体里面，那个点才算亮，只是擦着面过去的不算。蓝圈是没有灯照亮的角，点一下就能照亮。全亮以后，把灯换成副本试试；有没有漏掉哪里，网页会检查。</figcaption>
</figure>

把立体的副本朝一盏灯挪一点点。对这盏灯照亮的每个点，只要挪的距离够小，这个点就落在副本内部。几盏灯照亮了整个表面，副本就有余地再缩小一点。于是<a class="act" href="#hw-lamps" data-go='{"kind":"box","lamps":"few","copies":true}'>八盏灯变成八个缩小的副本</a>，反过来也行。要把一座雕塑整个照亮，得用几盏灯？

<a class="act" href="#hw-lamps" data-go='{"kind":"ball","lamps":"few"}'>球</a>要四盏，<a class="act" href="#hw-lamps" data-go='{"kind":"tetra","lamps":"few"}'>四面体</a>也是四盏。<a class="act" href="#hw-lamps" data-go='{"kind":"box","lamps":"few"}'>盒子</a>要八盏，一个角一盏。

## 三十四，二十，十六，十四 {#thirty-four-twenty-sixteen-fourteen}

1984 年，马雷克·拉萨克证明了：中心对称的立体，八盏够用。不对称的就难多了，数字只能一篇论文一篇论文地往下降。

<figure class="fig wide quiet hw" id="hw-years">
  <div class="hw-body"></div>
  <figcaption>每一年已知对任何立体都够用的副本数。空心点是路上的其他几步。2000 年有人宣布证明了八个，后来没有站住。</figcaption>
</figure>

有一年看着让人心疼。<a class="act" href="#hw-years" data-go='{"i":7}'>2000 年</a>，博尔强斯基引入灯的四十年后，他宣布解决了三维的情形。后来的综述写道：很遗憾，这个证明有漏洞，至今没有补上。漏洞是什么，综述没说，我也没查到。数字回到十六。2021 年，[安德里·普里马克（Andriy Prymak）](https://arxiv.org/abs/2112.10698)用计算机的精确算术把它降到了<a class="act" href="#hw-years" data-go='{"i":8}'>十四</a>。

## 一条走不通的近路 {#a-shortcut-that-breaks}

换作是我，会先走这条近路。麻烦都在角上。列维早就发现，没有角也没有棱的立体最多只要四盏灯。那就把角磨圆一点，先盖住光滑的版本，再一点点磨回尖角。拿正方形试试：先用固定在 90% 的副本，再用可以长大的副本。

<figure class="fig wide quiet hw" id="hw-shortcut">
  <div class="hw-body"></div>
  <figcaption>把角磨圆，看看空隙怎样变小。允许长大的副本大小是 1 − r/5，r 是圆角半径。三个就能盖住，我在一张很密的点阵上检查过。图里涂色的部分，可以证明三个副本做不到。这是我为了试这条捷径自己想的例子。</figcaption>
</figure>

<a class="act" href="#hw-shortcut" data-go='{"r":0.4}'>角很圆</a>的时候，三个副本绰绰有余。角一磨尖，<a class="act" href="#hw-shortcut" data-go='{"r":0.03,"mode":"hold"}'>固定在 90% 的副本</a>就露出两个角。

<a class="act" href="#hw-shortcut" data-go='{"r":0.03}'>能长大的副本</a>还是够，可你看它们已经长得多大。<a class="act" href="#hw-shortcut" data-go='{"r":0}'>到了最后</a>，它们和正方形一样大，也就没用了。

这就是捷径里的坑。一路上每个圆角正方形都能用三个小一点的副本盖住。到了极限，副本就不再比原件小了。

## 两盏灯，和它们漏掉的地方 {#two-lamps-and-what-they-miss}

2026 年 11 月 24 日，德罗尔·艾格（Dror Aiger）、萨里尔·哈尔-佩莱德（Sariel Har-Peled）和戈兰·茹日奇（Goran Žužić）贴出了论文。艾格和茹日奇在谷歌研究院工作，哈尔-佩莱德在伊利诺伊大学的计算机学院。论文里说，证明是谷歌内部一套建立在 Gemini 4 Carbon 上的实验系统发现的，艾格和茹日奇只给了极少的人工引导。之后三个人一起核对了数学，整理了文稿。怎么引导的，试了多少次，花了多少钱，论文没有讲。我很想知道。

证明怎么做，我可以演示给你看。先让<a class="act" href="#hw-lamps" data-go='{"kind":"box","lamps":"pair"}'>两盏灯面对面照着</a>，立体放在中间。几乎不管朝哪个方向，它们都能照亮一切，只漏掉光刚好擦过表面的那些点，连成一条细细的闭合曲线。它绕着立体走一圈，正是白天和黑夜交界的地方，墙上影子的轮廓就是它投出来的。我们叫它“边缘”。

剩下六盏灯留给边缘。一盏灯管得了多长一段？这得先选对尺子。每一步都拿立体自己来量：在那个方向上，立体里能放下的最长线段算 2，一半长就算 1。

<figure class="fig wide quiet hw" id="hw-reach">
  <div class="hw-body"></div>
  <figcaption>拖动蓝色弧线的两端。点一下其中一段，看它是和什么比出来的。灰色的副本由引理给出，精确计算。过了 2 就没有保证了，不过有些弧也许仍能装进缩小的副本。</figcaption>
</figure>

用这把尺子，答案很干净。<a class="act" href="#hw-reach" data-go='{"kind":"stone","long":1.6,"a":0.4}'>只要弧长不到 2</a>，不管立体多歪，它都装得进一个缩小的副本，所以一盏灯就能照全。

道理是这样的。先看<a class="act" href="#hw-reach" data-go='{"kind":"stone","long":1.6,"a":0.4,"step":0}'>直直的一步</a>。它要是同方向最长线段的 30%，一个 30% 大小的副本就装得下。下一步比方说是 20%，那就用一个 20% 的副本。让一个副本沿着另一个副本的每一点滑一遍，它们扫过的地方合起来正好是一个 50% 的副本，放对位置，就能把两步都装进去。所以这些百分比可以直接相加。只要加起来不到 100%，一个缩小的副本就装得下整段弧。<a class="act" href="#hw-reach" data-go='{"kind":"square","a":0,"long":2}'>正方形的一整条边</a>恰好是 2，任何小一号的正方形都装不下。

于是整个预算是这样的：两盏灯照大面，六盏灯照边缘，每盏能管将近 2 的一段。只要边缘短于 12，八盏灯就够。

<figure class="fig wide quiet hw" id="hw-rim">
  <div class="hw-body"></div>
  <figcaption>转动立体，或者拖动一盏灯，看它的边缘怎么变。下面的长条是拉直了的边缘。白色的面朝着第一盏灯，灰色的面朝着第二盏。第 4 步里，网页先找一个八个副本都适用的大小，再逐块检查整个表面。也许还能更小。</figcaption>
</figure>

拿起<a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":0}'>卵石</a>，它几乎从哪边看都不到 12。然后<a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":1}'>把边缘切成一样长的六段</a>，<a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":2}'>给每段配一盏灯</a>，再<a class="act" href="#hw-rim" data-go='{"kind":"pebble","phase":3}'>把八盏灯换成八个副本</a>。没有蓝色剩下，就是没有一处露在外面。

再试试<a class="act" href="#hw-rim" data-go='{"kind":"box","phase":0}'>盒子</a>。随你怎么转，长条都停在 12。六段弧每段正好是 2，长了那么一丝，<a class="act" href="#hw-rim" data-go='{"kind":"box","phase":2}'>有些角就一直是暗的</a>。偏偏在人人都会算的那个形状上，这个办法失灵了。

## 没有一点富余 {#nothing-to-spare}

凭什么别的立体就一定有短于 12 的边缘？你用不着找到那个好方向，只要知道平均值。

一条棱的两个面，一个朝着灯，一个背着灯，这条棱就在边缘上。棱越尖，这样的方向就越多。把每条棱的长度乘上它的尖锐程度，全部加起来，就得到所有方向上边缘的平均长度。这个算法可以追溯到柯西。平均值小于 12，就一定有某个方向小于 12。

<figure class="fig wide quiet hw" id="hw-aims">
  <div class="hw-body"></div>
  <figcaption>圆盘是所有灯光方向的地图，面积相等，占的份额就相等。橙色是边缘长 12 或更长，蓝色是更短，白线是刚好擦过某个面的方向。平均值是精确的，柱子数的是目前随机试过的方向。</figcaption>
</figure>

<a class="act" href="#hw-aims" data-go='{"kind":"chip","t":0}'>盒子</a>的地图是一整片橙色：到处都是 12。<a class="act" href="#hw-aims" data-go='{"kind":"chip","t":0.05}'>敲掉一个小小的角</a>，就冒出了蓝色。大约 59% 的方向，边缘短了一点，平均值也就掉到 12 以下。<a class="act" href="#hw-aims" data-go='{"kind":"chip","t":1}'>切得深一些</a>，降得更多。

可是，会不会有哪个古怪的立体，平均值超过 12？证明在这里用了一个老办法：先把立体拉伸一下。拉伸不会改变需要几个副本。弗里茨·约翰在 1948 年发现，总有一种最好的拉法，能把一个形状拉得尽量圆。这里要拉圆的是尺子本身的形状，也就是所有量出来不超过 1 的步子拼成的形状。拉好以后，半径为 1 的球刚好能放进去。

接下来，三件事严丝合缝地扣在一起。第一，用立体的尺子量，每一步都不会比用普通尺子量得更长。第二，用普通尺子量，表面全是平面的立体，边缘的平均长度是它平均宽度的四倍。第三，这样紧贴着球的形状，平均宽度最多是 3，只有立方体才到得了 3。四乘三，等于十二。

所以每个立体要么在某个方向上边缘很短，要么就是盒子。而盒子可以直接解决：一个角放一个副本。论文说，这些材料拼在一起，没有一点松动。

那为什么这次没碰上圆角正方形的麻烦？证明先对表面全是平面的立体算平均值，再取极限，得到表面弯曲的立体。这回一路跟着走的是边缘的长度。取极限时，曲线可能变短，却不会变长。这个方向正是我们要的。

这里几乎每样东西都是旧的：灯是 1960 年的，拉伸是 1948 年的。2024 年，包括普里马克在内的[三位专家](https://arxiv.org/abs/2404.00547)就在同一个问题的其他维数上用过约翰的拉伸和平均宽度。工具就摆在台子上。新的地方，是沿着边缘走。

## 谁检查过 {#who-checked-it}

建立在同一个模型上的另一套系统，把证明用 Lean 写了一遍。Lean 是一种语言，写出来的每一步都由计算机检查。11 月 27 日的版本附了大约 15,000 行 Lean。作者说他们自己核对过数学，还说为了把 AI 写的稿子改清楚，花了实实在在的力气和时间。

茹日奇在 X 上宣布：[“70 年历史的三维哈德维格猜想解决了！”](https://officechai.com/ai/google-researchers-use-gemini-4-solver-to-produce-6-page-proof-of-70-year-old-hadwiger-conjecture/)约翰·D·库克[写道](https://www.johndcook.com/blog/2026/11/25/hadwiger-covering/)，这是他注意到的第一个借助谷歌模型证明的重要定理。Hacker News [几乎没人理会](https://news.ycombinator.com/item?id=50706924)。我还没有找到审稿报告，也没看到之前几项纪录的保持者公开评价。

它也不是第一个来到这张台子边的 AI。九月，苏黎世的叶戈尔·戈罗扎（Yegor Gorodzha）证明了[可以调光的版本](https://arxiv.org/abs/2609.23913)：灯可以只开一半，只算<a class="act" href="#hw-years" data-go='{"i":9}'>总亮度</a>。他在脚注里说，主要的论证是和 OpenAI 的 GPT-6 Pro 对话时找到的。他公开了整段对话，还说这个结果是在奔向另一个目标的路上冒出来的。谷歌那篇论文里，我缺的正是这样一份记录。这个结果在每个维数都成立，但调暗的灯加起来，并不等于八盏真正的灯。

## 只有盒子吗？ {#is-the-box-alone}

1960 年的猜测有两半，现在只证明了一半。除了盒子，还有没有立体非要八个不可？没人知道。论文贴出十一天后，Senlin Wu [啃下了第一口](https://arxiv.org/abs/2612.08811)。假设立体上有五个点，其中任意两个都能分别落在两面平行的墙上，立体正好夹在墙中间。那么它要么是盒子（正的或斜的），要么七盏灯就够。<a class="act" href="#hw-lamps" data-go='{"kind":"corner","lamps":"few"}'>少了一个角的盒子</a>恰好要七盏。如果盒子真有对手，这样的点它最多只有四个。

到了四维，猜测是十六个，这个证明就够不着了。只有在我们的世界里，影子的边缘才是一条曲线。再高一维，它是一张曲面，而曲面没法切成一段段弧。

我喜欢这样的结局：最朴素的盒子，恰好把预算花得一点不剩。列维的正方形早就这么说过了。

<details class="hw-methods" markdown="1">
<summary>备查</summary>

**定理。** 设 $$K\subset\mathbb{R}^3$$ 是内部非空的紧凸集。存在 $$\lambda\in(0,1)$$ 和向量 $$v_1,\dots,v_8$$，使得 $$K\subseteq\bigcup_{i=1}^{8}(\lambda K+v_i)$$。定理没有给出 $$\lambda$$ 的数值。由紧性可知，有一个小于 1 的 $$\lambda$$ 对所有这样的立体都适用，但论文没有说它是多少。副本不能旋转，也不能翻成镜像。

**尺子。** 令 $$\Delta=\tfrac12(K-K)$$，用以 $$\Delta$$ 为单位球的范数来量每一步。长度为 $$2\zeta$$ 的弧落在 $$\zeta K$$ 的某个平移里。在约翰位置上，$$\Delta$$ 包含单位球，所以边缘的平均长度不超过 $$\Delta$$ 平均宽度的四倍，而平均宽度最多是 3，只有立方体取等号。如果 $$\Delta$$ 是平行六面体，$$K$$ 也是。

**面对面的两盏灯。** 灯光如果和某个面或某条棱平行，漏掉的可能就不只是一条线。按照 Ewald、Larman 和 Rogers 1970 年的定理，这样的方向测度为零，证明可以避开它们。

**2026 年 12 月 24 日的状态。** 预印本已经到第三版，本文依据的就是这一版。我没有找到同行评审的消息。用文本搜索查 Lean 文件，“缺一段证明”的占位符只出现在陈述题目的那个文件里，那里本来就该有；证明本身里一个也没有。我没有编译过；收录了这个结果的[一份公开常数表](https://teorth.github.io/optimizationproblems/constants/39a.html)也说没有重跑过。MathWorld 的[说法](https://mathworld.wolfram.com/HadwigerCoveringConjecture.html)是，作者“报告了一个证明”。

**我没读过的。** 列维、哈德维格、博尔强斯基、戈赫贝格和马库斯、拉萨克的原文，我都是从后来的论文里了解的，主要是[贝兹德克和汗的综述](https://arxiv.org/abs/1602.06040)。X 上的帖子，我是从媒体的引用里看到的。

**不是同一个问题。** 图染色里也有一个哈德维格猜想，那是另一回事。

**关于图。** 后两张三维图里的立体已经拉伸到约翰位置。计算边缘、弧和灯的代码，用已知的数值和随机方向测试过。副本的大小是搜索出来的，也许还能更小，但每个都检查过：网页把表面不断切成小三角形，直到每一块都完整地落在某一个副本里。最少灯数来自搜索，在盒子和缺一个角的盒子上与已知结论一致。
</details>
