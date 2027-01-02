---
layout: post
title: "一台什么都不留在原位的机器"
summary: "一份五页长的反例，关键是把一个微小的改动重复无穷多次。"
description: >-
  希尔伯特空间上的每台机器，是不是总会把什么东西留在原位？这个问题悬了几十年。2026 年，一个 AI 造出了一台不会的。六张图，可以亲手试。
image: /assets/social/a-machine-that-leaves-nothing-in-place.png
date: 2026-12-24 13:30:00 -0500
series: proofs
tags: [mathematics, functional analysis, invariant subspace problem, ai proofs]
excerpt: >-
  每台机器都一定会把什么东西留在原位吗？数学家们拉锯了几十年。后来 Anthropic 的一个 AI 写了五页纸，用一台小机器的许多副本和一根长长的线，造出了一台不会的。
links:
  - title: 论文
    url: https://github.com/anthropics/formal-math/blob/main/isp-hilbert-spaces/paper.pdf
  - title: Lean 证明
    url: https://github.com/anthropics/formal-math/tree/main/isp-hilbert-spaces
  - title: 陶哲轩的讲解
    url: https://arxiv.org/abs/2612.21477
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-isp.css
scripts:
  - /assets/js/proof-isp-core.js
  - /assets/js/proof-isp.js
---

先看平面上的一台机器。给它一个箭头，它还你另一个。拖动蓝点。你能找到一个它不会转动的箭头吗？

<figure class="fig wide quiet isp isp-hoop" id="isp-hoop">
  <div class="isp-body"></div>
  <figcaption>蓝色箭头是你选的，黑色箭头是机器把它送到的地方，网格显示平面上其余的部分怎样跟着动。拖动蓝点，或者选中它以后用方向键。</figcaption>
</figure>

2023 年 5 月，年近 80 岁的佩尔·恩弗洛（Per Enflo）[贴出一篇论文](https://arxiv.org/abs/2305.15442)，说某一类机器无论怎么造，总会把什么东西留在原位。三年半以后，一个 AI 用五页纸写出了一台不会的。

我想带你看看什么叫“留在原位”，也看看为什么那么熟悉这些机器的数学家还会各执一词。我一直惦记着两件事。每一步的改动怎么能这么小？为什么得无休无止地做下去？

## 总有东西留下来 {#something-always-stays}

这里说的机器，是一条规则，决定空间里的每个箭头怎么移动。拿两个箭头试试。你可以先移动，再把结果相加。也可以先相加，再移动。两种做法的结果一样。机器把箭头拉长的倍数还有个固定的上限。

在开头那张图里，大多数箭头会指向新的方向。<a class="act" href="#isp-hoop" data-go='{"kind":"stretch","twist":12,"found":true}'>有几个不会</a>。在这种线上的箭头，会变长或变短，但永远不离开这条线。我把这样的线叫作**房间**：从里面出发的东西，不管机器运行多少次，都还在里面。

扭得再狠一点，刚过 25°，<a class="act" href="#isp-hoop" data-go='{"kind":"stretch","twist":40,"angle":35}'>最后一条线就消失了</a>。就算这样，还是有东西留了下来。<a class="act" href="#isp-hoop" data-go='{"kind":"stretch","twist":40,"loop":true}'>这个椭圆</a>会正好落在它自己的缩放版上。在数学家眼里，这个椭圆也是一条线，只不过坐标用的是复数。只要允许复数，在方向有限（至少两个）的空间里，每台机器都有一个房间。

现在让空间有无穷多个方向。这类空间里最自然的一个，叫希尔伯特空间。它上面的每台机器都有房间吗？当然，要排除两个没意思的答案：只有零那一个点，以及整个空间。这就是不变子空间问题。

## 最顺手的主意掉下了边缘 {#the-obvious-idea-runs-off-the-edge}

从一台有限的机器开始，让它越长越大。下面每个点代表空间的一个方向。一个箭头就是一串数，每个点上一个，画成大小不同的东西。推一下，所有东西都往右前进一个点。这种单向的一排，我叫它**链**。

<figure class="fig wide quiet isp isp-pegs" id="isp-pegs">
  <div class="isp-body"></div>
  <figcaption>这台机器叫右移算子。每个编号的点是空间的一个方向，蓝点的大小表示上面放了多少东西。点一下某个点，可以放上或拿走东西；拖动黑色把手，可以移动那道墙。</figcaption>
</figure>

有八个点时，最后一个点上的东西一推就归零，所以这一条线是留在原位的。<a class="act" href="#isp-pegs" data-go='{"n":40,"wall":0}'>四十个点</a>，故事一样，只是更远。<a class="act" href="#isp-pegs" data-go='{"n":"inf","wall":0,"push":true}'>无穷多个</a>，最后一个点就不存在了。那个留在原位的箭头，掉下了边缘。

那么，这台机器没有房间了吗？<a class="act" href="#isp-pegs" data-go='{"n":"inf","wall":4,"push":true}'>立一道墙</a>。从墙后面出发的东西再也回不来，墙后的一切就是一个大房间。让每条留在原位的线都消失，很容易。让每个房间都消失，才是难处。

墙之所以管用，是因为链是单向的。从后面出发的东西，永远到不了前面的点。

由此可以得到一个检验任何机器的办法。如果它有房间，就在房间里选一个**出发点**，再选一个和整个房间垂直的**目标**。不管把出发点推多少次，不管把各次的结果怎样加起来，都得不到一丁点目标。所以，没有房间的机器，就是每个出发点都能到达每个目标的机器，哪怕只到达一点点。我们要造的就是这个。

## 一场拔河 {#a-tug-of-war}

四十年里，结果都往同一边拉：只要机器足够接近有限，它就有房间。其中最有名的是 1973 年维克托·洛莫诺索夫（Victor Lomonosov）的定理，<a class="act" href="#isp-hunt" data-go='{"at":3}'>期刊上的两页纸</a>，一次解决了一大类机器。

<figure class="fig wide quiet isp isp-hunt" id="isp-hunt">
  <div class="isp-body"></div>
  <figcaption>点一下某个点，或者用方向键，按时间顺序逐个看这些结果。图上相邻的点间隔相等。横线上方的证据支持“每台机器都有房间”，下方的证据指向相反的方向。实心点讲的是希尔伯特空间本身，空心点讲的是别的空间或相关问题。虚线圈标出的是一项声明。</figcaption>
</figure>

然后<a class="act" href="#isp-hunt" data-go='{"at":4}'>恩弗洛往回拉了一把</a>。他以前就攻下过一个有名的难题。1972 年，有人[递给他一只活鹅](https://theconversation.com/has-a-mathematician-solved-the-invariant-subspace-problem-and-what-does-that-even-mean-206859)，那是 1936 年就为它许下的奖品。1975 年，他宣布造出了一台完全没有房间的机器。它住在一个专门造出来的古怪空间里，完整论文等到 1987 年才刊出。

<a class="act" href="#isp-hunt" data-go='{"at":6}'>查尔斯·里德（Charles Read）</a>抢先刊出，那是 1984 年。他考虑过当钢琴演奏家，喜欢独自洞穴潜水，还曾一个人出发横渡大西洋，直到双体船断成两截。他去世后，[贝拉·博洛巴什（Béla Bollobás）写道](https://www.lms.ac.uk/sites/lms.ac.uk/files/files/October%202015.pdf)：“他真的被这个问题迷住了”，“尽管他的构造一次次垮掉，他仍然不断想出新的办法。”

一年后，里德在一个很平常的空间上也造出了一台。希尔伯特空间依旧没有松动。有人把他的方法带到那里，得到一些狂野的机器，<a class="act" href="#isp-hunt" data-go='{"at":7}'>结果发现它们还是有房间</a>。没有人能给每台机器找到房间，也没有人拿得出一台没有房间的机器。2023 年，<a class="act" href="#isp-hunt" data-go='{"at":9}'>恩弗洛回来了</a>，这次他说，希尔伯特空间上总有房间。

## 一根线穿过所有副本 {#one-thread-through-every-copy}

2026 年 11 月 5 日，Anthropic 内部的一个研究模型，也就是某个版本的 Claude，正在做这个问题。它[读到一份综述](https://arxiv.org/abs/2610.17090)，里面概述了 OpenAI 的 AI 为一个相邻问题找到的构造。那个构造用的是单向的积木块，有点像我们那条链，并且小心地把它们隔开。Claude 借用了这种积木块的想法，却[把它们绑在了一起](https://github.com/anthropics/formal-math/blob/main/isp-hilbert-spaces/paper.pdf)。到 11 月 14 日，它有了证明。

先看一台小机器：三个点连成的一条链。从最后一个点出发，想到第一个点去。<a class="act" href="#isp-loom" data-go='{"view":"one","play":true}'>办不到</a>，因为东西只会往右走。

解决的办法从复制开始。这里有<a class="act" href="#isp-loom" data-go='{"view":"apart"}'>十份</a>，一行一份。每样东西现在存两处，一半在第一份，一半在最后一份。光这样还不起作用，因为在每一行里，出发点都还排在目标后面。

现在用很弱的接头，把每一行的末尾接到下一行的开头。十行就成了一条长链，可以像读书一样一行一行读下去。于是，**第一份**里的出发点，排到了**最后一份**里的目标前面。<a class="act" href="#isp-loom" data-go='{"view":"ten","play":true}'>运行一下</a>，第 25 推，它们碰上了。

<figure class="fig wide quiet isp isp-loom" id="isp-loom">
  <div class="isp-body"></div>
  <figcaption>选一个点，从那里出发。有底色的点都能到。现在点接头上的小圆圈，剪断它。哪些点还能到？再点一下就接回去了。每行是一份，30 个点各代表一个方向。我用的是论文里那种机器的简化版。“下一轮”只是示意。</figcaption>
</figure>

换成小机器里别的出发点和目标也一样。出发点有一半在第一行，目标有一半在最后一行，线从前者通到后者。

起作用的全是接头。<a class="act" href="#isp-loom" data-go='{"view":"ten","cut":4,"play":true}'>只剪断一个</a>，线就散成两段，每一段都是一个房间。<a class="act" href="#isp-loom" data-go='{"view":"ten","cut":4,"flip":4}'>再接上</a>，接得多弱都行，前一段就不再是房间了，因为从那里出发的东西会漏到后一段去。后一段<a class="act" href="#isp-loom" data-go='{"view":"ten","from":15}'>仍然是房间</a>，就像墙后面那样。

所以只做一轮还不够。长链里靠后的点也到不了靠前的点，和短链一模一样。

<a class="act" href="#isp-loom" data-go='{"view":"next"}'>再来一遍</a>。把整根线当成新的小机器，复制它，每样东西都存在第一份和最后一份里，再把各份接起来。每一轮都会修好上一轮所有碰不上的配对，也会产生新的，留给下一轮去修。永远不停。

后来的一轮为什么不会弄坏前面修好的？因为改动越来越小。在证明里，各份之间接得非常弱，大机器和它那些并排工作的小机器几乎没有差别。（上面的十行是个粗糙的例子，那里的改动和小机器本身一样大。）所以这些机器会稳定到一个极限。沿途每一阶段都还有房间，有限的机器必然如此。而那个极限，在希尔伯特空间上，一个房间也没有。

## 推一台机器，两个开关 {#two-switches-on-one-wire}

有了一根线，只算做完一半。许多轮以后，大机器里有小机器的许许多多份，推一下，所有份都一起动。这一份得到的，可能被那一份抵消。所以我们得能对不同的份说不同的话，而我们能做的只有推整台机器。

推两次的结果取多少，推三次的结果取多少，再把它们加起来，这些都由我们定。我把它叫作配方。而论文给每一份都装了一个隐藏的标签：第一份是 −1，最后一份是 +1，中间的帮手都接近 0。选得好的配方，对某一份的作用，就等于一条曲线在它标签处的高度。经过这样的三个点，总能画出一条抛物线。所以，在 −1 处选一个高度，在 +1 处选一个高度，再要求中间为零。

<figure class="fig wide quiet isp isp-switch" id="isp-switch">
  <div class="isp-body"></div>
  <figcaption>同一份配方，两个互不相干的结果。拖动蓝点和橙点。右边（手机上是下边）每条灰色竖条的高度，是那一份剩下的杂音，一份一份算出来的，两端也包括在内。文字里的数是整台机器的杂音。这里画的是接头极弱时的极限情形。</figcaption>
</figure>

<a class="act" href="#isp-switch" data-go='{"l":1,"r":-1,"m":64}'>第一份向上，最后一份向下</a>。<a class="act" href="#isp-switch" data-go='{"l":1,"r":0,"m":64}'>只动第一份</a>。推的是一台机器，开关却有两个。帮手的标签并不正好是零，所以它们会抖，而且<a class="act" href="#isp-switch" data-go='{"l":1,"r":-0.6,"m":4}'>份数少的时候，杂音会盖过信号</a>。<a class="act" href="#isp-switch" data-go='{"l":1,"r":-0.6,"m":1024}'>两千份</a>，就几乎安静了。

证明要的更多。在[Catalin Badea 算出的例子](https://hexagonmath.org/abs/2612.00458)里，第一台机器有 3 行，第二台有 <a class="act" href="#isp-switch" data-go='{"l":1,"r":-0.6,"proof":true}'>2,038,431,750</a> 行。再往后更夸张。永远不会有人把这台机器写出来。

## 左边、右边，还是抛硬币 {#left-right-or-a-coin}

还剩一个缺口。出发点和目标可以是希尔伯特空间里的任何东西，不会整整齐齐地待在我们的小机器里。不过，做了足够多轮以后，它们各自都是一个整齐的东西加上一点噪声。现在要把整齐的那部分读出来。

每一轮，它都存在两个地方，所以往下读的时候有两种读法：读左边的第一份，或者读右边的最后一份。没有噪声的时候，两种都对。有噪声的时候，每下一层，误差最多会放大到 √2 倍。

<figure class="fig wide quiet isp isp-coins" id="isp-coins">
  <div class="isp-body"></div>
  <figcaption>六轮，所以读数可能落在 64 个角落。竖条表示在那个角落读会偏多少，橙色、标着 × 的偏差达到四分之一或更多。噪声总量有限，所以到了一定程度，一条要变长，别的就得变短。在角落下方拖动，可以移动噪声。这里把信息画成一个数，比真实情形简单。</figcaption>
</figure>

如果总是读左边，<a class="act" href="#isp-coins" data-go='{"ink":"drop","read":"left"}'>噪声落错了角落</a>就全毁了。那就每层抛一次硬币。这样，噪声有限的对手<a class="act" href="#isp-coins" data-go='{"ink":"best"}'>最多只能毁掉四分之一的角落</a>。你可以<a class="act" href="#isp-coins" data-go='{"ink":"clear"}'>试试打破这个上限</a>。

出发点的读数，至少四分之三没问题；目标的读数，也至少四分之三没问题。所以至少有一半，两边都没问题。

读数没问题的时候，小机器会在第一份里看到一个真正的出发点，在最后一份里看到一个真正的目标，那根线至少以某个固定的量把它们连起来。读数有问题的时候，就让它什么也不做。

每一层的开关合起来，能把这些不同的指令装进同一份配方。平均下来，从出发点传到目标的量至少有那个固定量的一半，再扣掉一点小损耗。各路传来的量不会互相抵消。

硬币只出现在证明里，机器本身没有任何随机的东西。

这对任何出发点、任何目标都成立。一个房间需要里面有个出发点，还有个和它垂直的目标，两者永远碰不上。这样的一对不存在，所以房间也不存在。

## 五页纸，然后是读懂它 {#five-pages-then-the-reading}

Anthropic 在 12 月 2 日公布了论文，同时放出一份用 Lean 写成的版本。Lean 是一种让计算机逐步检查证明的语言。计算机检查的是一个形式化的命题。它和英文原文说的是不是同一件事，仍然要靠人来核对。公司里的一位读者[亲手把证明推了一遍](https://hexagonmath.org/abs/2612.00240)，然后写道：“构造里有些部分对我来说并不直观，不过我确信它们是对的（这要归功于 Lean 形式化，也因为我把证明走了一遍）。”

接着，别人开始弄明白它**为什么**成立。Badea 写了 48 页。[Soumyashant Nayak](https://hexagonmath.org/abs/2612.00541)写了 27 页。陶哲轩[把自己读论文的过程拍了下来](https://www.youtube.com/watch?v=uMrZxpr8gWE)，然后自己写了 35 页的讲解。发布时他说：“[我花了将近一个小时](https://terrytao.wordpress.com/2026/12/15/a-motivated-explanation-of-the-negative-solution-to-the-invariant-subspace-problem/)，才读到能理解论证基本策略的程度。”在那之前，一个 AI 校对在**他的**草稿里抓到了错误的一步。

他对 [Quanta](https://www.quantamagazine.org/the-ai-avalanche-continues-to-sweep-over-math-20261211/) 说，这个反例“出人意料地初等”。Badea 提到，在这之前，“对答案是肯定还是否定，专家们意见不一。”

有些事我们还不知道。Anthropic 没有公布提示词、失败的尝试、计算成本，也没有说人引导了多少。这条定理和恩弗洛 2023 年的论文相矛盾，也和 Charles Neville 的[另一篇](https://arxiv.org/abs/2307.08176)相矛盾。我没找到有人公开指出这两篇错在哪里，也没找到两位作者的公开回应。

旧的定理全都还成立。它们覆盖的每一类机器仍然有房间。还有哪些自然的机器家族总有房间，尚无答案。有没有一台简单的、能讲给朋友听的机器也没有房间，同样没有答案。

回头看那十行点，动手剪断一个接头。出发点再也碰不到目标了。在真正的机器里，每个这样的接头都几乎没什么分量。

<details class="methods" markdown="1">
<summary>备查：准确的陈述、验证状态，以及我简化了什么</summary>

**陈述。** 在复希尔伯特空间 $$\ell^2$$ 上，存在有界线性算子 $$T$$，它的闭不变子空间只有 $$\{0\}$$ 和 $$\ell^2$$。构造出来的那个满足 $$\lVert T\rVert \le 1$$。文中的“机器”指有界线性算子，“房间”指除这两个以外的闭不变子空间。“闭”字很重要：去掉它，一个向量和它的各次像张成的空间总是不变的。等价的说法是，对任意非零的 $$v, w$$，存在多项式 $$q$$ 使得 $$\langle q(T)v, w\rangle \neq 0$$。这里没有说 $$v$$ 的轨道本身稠密，只说轨道的线性组合稠密。

**2026 年 12 月 24 日的状态。** Lean 4 形式化证明没有缺口，只用了 Lean 的三条标准公理，Lean 自带的检查程序之外，另外几个独立的检查程序也接受了它。它证明的是一个形式化的命题，构造极限的方式和论文略有不同，[说明](https://github.com/anthropics/formal-math/tree/main/isp-hilbert-spaces)里写明了这一点。Badea、Nayak 和陶哲轩都各自写出了详细的讲解。我还没有找到期刊发表的版本。

**仍然成立的。** 紧算子、正规算子、次正规算子，以及每个能和某个非零紧算子交换的非标量算子，都有房间。新的 $$T$$ 不和任何非零紧算子交换。有限矩阵的范数极限会是紧的，所以 $$T$$ 是另一种极限：其中每个算子都把同一个有限矩阵重复无穷多次。

**那十行。** 它们是论文引理 3.2 中的一步，取 $$t = \tfrac12\cdot$$移位算子，作用在 $$\mathbb{C}^3$$ 上，共十份，$$\tau = \tfrac12$$，接头强度 $$\varepsilon = 1/34$$。以图中的点为基（这组基并不正交），它正好是一条链，权重为 $$1, 1, \varepsilon, 1, 1, \varepsilon, \dots$$ 首尾之间的各份带有标签 $$u_j$$，使 $$\prod_j (1 - u_j z)$$ 在相差 $$z^3$$ 及更高次项的意义下等于 1。它们的平方和必须是 −2，实数做不到，所以标签取 $$\pm i/2$$。证明只用能被 $$z^2$$ 整除的配方，因为每个标签都带着一个 $$t$$。在这个尺寸下，这一步对十份互不相连的副本所做的改动，算子范数正好是 1/2，和 $$\lVert t\rVert$$ 一样大。证明要求的改动比这小得多。

**开关。** 图中的杂音是 $$2l\,(y^2 - xy) + 2r\,(y^2 + xy)$$ 减去目标后的算子范数，取 $$\varepsilon \to 0$$ 的极限，并省去最后的缩放。2,038,431,750 这个大小按 Badea 的规则算出。论文自己的不等式更严，会得到更大的机器。

**硬币。** 噪声的范数至多 1/8 时，所有读数的均方误差至多 1/64。由切比雪夫不等式，偏差达到 1/4 或更多的读数至多占四分之一。

**后续。** 已有预印本声称解决了实数标量的情形（[Badea](https://arxiv.org/abs/2612.11974)）和正算子的情形（[Tradacete](https://hexagonmath.org/abs/2612.00658)）。我没有核对过。

</details>
