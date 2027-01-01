---
layout: post
title: "数点，求解"
series: proofs
summary: "伯奇和斯温纳顿-戴尔猜想：从 1958 年借助计算机作出的猜测，到一份由计算机找到的 896 页证明。"
description: >-
  20 世纪 60 年代，两位数学家和一台计算机猜出了一个方程有多少解。2026 年 12 月，OpenAI 发布了证明。七张图，讲清当年猜了什么、哪些已经核查过，以及还有什么没解决。
tags: [math, number-theory, elliptic-curves, openai, lean]
image: /assets/social/counting-points-to-find-solutions.png
date: 2026-12-24 13:50:00 -0500
excerpt: >-
  20 世纪 60 年代，两位数学家和一台计算机靠数余数，猜出了一个方程有多少解。现在 OpenAI 发布了一份 896 页的证明。这是它的故事，以及我能讲明白的那部分证明。
links:
  - title: 论文（PDF）
    url: https://github.com/openai/math/blob/main/preprints/On-the-Birch-and-Swinnerton-Dyer-Conjecture-for-elliptic-curves-over-Q-December-19-2026/paper.pdf
  - title: Lean 范围说明
    url: https://github.com/openai/math/blob/main/lean/docs/386.md
  - title: Sutherland 的核查
    url: https://math.mit.edu/~drew/openai-bsd/
  - title: 官方问题
    url: https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-bsd.css
scripts:
  - /assets/js/proof-bsd-core.js
  - /assets/js/proof-bsd.js
---

2008 年，有人向彼得·斯温纳顿-戴尔（Peter Swinnerton-Dyer）问起让他成名的那个猜想，那是他和一位朋友、一台早期计算机一起猜出来的。他说：“[计算机帮不上忙](https://mathshistory.st-andrews.ac.uk/Extras/Swinnerton-Dyer_interview/)。”他还挺希望自己有生之年没人解决它，“因为那样我就得去试着读懂证明”。

他在 2018 年 12 月 26 日去世。2026 年 12 月 19 日，离他去世满八年还差一周，OpenAI 发布了[一份证明](https://github.com/openai/math/blob/main/preprints/On-the-Birch-and-Swinnerton-Dyer-Conjecture-for-elliptic-curves-over-Q-December-19-2026/paper.pdf)。计算机找到了证明。整整 896 页，没署一个人的名字。

当年的猜想就是伯奇和斯温纳顿-戴尔猜想（BSD 猜想）。我想从一条你自己就能画的直线讲起，顺着证明往下走。哪一步我跟不上了，我会直说。

## 一条能找到解的直线 {#a-line-that-finds-solutions}

来看方程 $$y^2 + y = x^3 - 7x + 6$$。代入 $$x = 0$$、$$y = 2$$，两边都是 6，所以 (0, 2) 是一个解。还有哪些整数或分数满足它？

有个很老的办法。过两个解画一条直线，它会再碰到曲线一次，那个新的交点也是解，它的上下镜像也是。

<figure class="fig wide quiet bsd" id="bsd-line">
  <div class="bsd-body"></div>
  <figcaption>沿着曲线拉动直线的任意一头，或者点一个圆点。两头放在同一个点上，直线就在那里刚好贴着曲线。大圆点是整数解，小圆点是分数解，全都是精确的。</figcaption>
</figure>

<a class="act" href="#bsd-line" data-go='{"seeds":1,"all":1}'>从一个解出发</a>，不管画多久，18 个里只能找到 1 个。<a class="act" href="#bsd-line" data-go='{"seeds":2,"all":1}'>从两个出发</a>，会停在 6 个。<a class="act" href="#bsd-line" data-go='{"seeds":3,"all":1}'>三个</a>就能得到全部。

一条曲线需要多少个互相独立的起点，这个数就叫它的**秩**。这条曲线的秩是 3。

1922 年，[路易斯·莫德尔](https://mathshistory.st-andrews.ac.uk/Biographies/Mordell/)证明，有限个起点总是够用的。但他的证明没说到底要几个。假如你找到了两个，怎么知道没有第三个？它也许有一千位数字，只是没人试过。

## 改用计数 {#counting-instead}

找分数很难，数余数很容易。选一个素数，比如 5，只看除以 5 的余数。把 25 对全试一遍，数出成立的，再加上一个无穷远点，我们这条曲线<a class="act" href="#bsd-product" data-go='{"curve":1,"grid":5}'>得到 10</a>。这种活儿正适合交给机器。

斯温纳顿-戴尔手边有机器，是因为他两次没争到工作。据[他自己说](https://mathshistory.st-andrews.ac.uk/Extras/Swinnerton-Dyer_interview/)，他两次申请纯数学教职都落选了，一次输给迈克尔·阿蒂亚，一次输给克里斯托弗·齐曼，于是去了剑桥的计算实验室。1958 年，[布赖恩·伯奇](https://mathshistory.st-andrews.ac.uk/Biographies/Birch/)从普林斯顿回来，发现他在那里。两人的想法很简单。伯奇后来写道，如果一条曲线模大多数素数都有特别多的解，那么“[它就会有很多有理点](https://people.mpim-bonn.mpg.de/zagier/files/doi/10.1515/9783111260440-014/BSD-conjecture.pdf)”，也就是有很多分数解。

对素数 $$p$$，大致该有 $$p$$ 个解。所以把每次数到的个数除以 $$p$$，再一个素数接一个素数地乘起来。如果秩是 $$r$$，这个乘积应该像 $$(\log P)^r$$ 那样增长。画在合适的坐标纸上，它是一条直线，斜率就是秩。

<figure class="fig wide quiet bsd" id="bsd-product">
  <div class="bsd-body"></div>
  <figcaption>五条曲线的秩从 0 到 4，我把顺序打乱了。试试能不能从蓝线的斜率猜出每条曲线的秩。蓝线是 $$N_p/p$$ 的累乘，其中 $$N_p$$ 是模 $$p$$ 的点数，全部在你的浏览器里现场数出来。拟合的直线是我自己加的。</figcaption>
</figure>

它差一点就管用了，气人就气人在这里。<a class="act" href="#bsd-product" data-go='{"curve":1,"to":1000,"open":1}'>曲线 B 数到 1,000</a>，看上去是 4，答案却是 3。<a class="act" href="#bsd-product" data-go='{"curve":3,"to":10000,"open":1}'>曲线 D 数到 10,000</a>，看上去是 5，答案却是 4。伯奇和斯温纳顿-戴尔心里有数。他们提醒说，这个乘积“[剧烈振荡](https://people.mpim-bonn.mpg.de/zagier/files/doi/10.1515/9783111260440-014/BSD-conjecture.pdf)”。他们的第一篇论文里还写着：“我们已经清楚，我们不太可能证明这些猜想。”

## 函数在哪里碰到零 {#where-a-function-touches-zero}

想绕开这些噪声，可以把所有计数打包进一个函数 $$L(s)$$。粗略地说，它在 $$s = 1$$ 处的值，就是那个无穷乘积的倒数。如果乘积冲向无穷，$$L$$ 在那里就该是零。乘积长得越快，零点的重数就越大。

到 1965 年发表时，猜想用一行就能写完。$$L$$ 在 $$s = 1$$ 处是几重零点，秩就是几。

<div class="math-display" data-tex="\operatorname{ord}_{s=1} L(E,s) \;=\; \operatorname{rank} E(\mathbb{Q})"></div>

像 $$z^3$$ 这样的函数，在零处就有三重零点。想看出来，就绕着它走一圈。函数的值是复数，所以有方向，像指南针的指针。绕零点一圈，零点有几重，指针就转几整圈。

<figure class="fig wide quiet bsd" id="bsd-loop">
  <div class="bsd-body"></div>
  <figcaption>拖着黑点沿圆圈走一圈，数数箭头转了几圈。再把圆圈拉到别处试试。每个箭头表示 $$L$$ 在那一处的方向，最多用 3,000 项算出。实心点是 $$s = 1$$ 处的零点，空心点是别的零点。画的是 $$L$$ 乘上一个标准因子，在 $$s = 1$$ 附近两者的零点相同。</figcaption>
</figure>

比一比<a class="act" href="#bsd-loop" data-go='{"rank":0}'>秩 0</a>、<a class="act" href="#bsd-loop" data-go='{"rank":1}'>秩 1</a> 和<a class="act" href="#bsd-loop" data-go='{"rank":4}'>秩 4</a>。再<a class="act" href="#bsd-loop" data-go='{"rank":3,"at":[0,3.26244]}'>试试旁边的一个零点</a>，箭头在那里只转一圈。

还有件尴尬的事。1965 年，对一般的曲线，没人知道 $$L$$ 在 $$s = 1$$ 处到底有没有意义。约翰·泰特说，这个猜想谈的是一个函数“[在一个目前还不知道它有没有定义的点上](https://people.mpim-bonn.mpg.de/zagier/files/doi/10.1515/9783111260440-014/BSD-conjecture.pdf)”的行为。这个缺口到 2001 年才完全补上。

## 沉默什么也证明不了 {#silence-proves-nothing}

这个问题最老的样子，已经有一千年了：哪些整数能当直角三角形的面积，而且三边都是整数或分数？[有人拿 5 去考斐波那契](https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf)，他找到了三边 3/2、20/3 和 41/6。整数 $$n$$ 可以，当且仅当曲线 $$y^2 = x^3 - n^2x$$ 的秩至少是 1。

<figure class="fig wide quiet bsd" id="bsd-triangles">
  <div class="bsd-body"></div>
  <figcaption>120 以内每个不含平方因子的面积（20 只是把 5 放大）。有底色的，是找到了三角形的。点一个数字就能看到它。</figcaption>
</figure>

搜到 <a class="act" href="#bsd-triangles" data-go='{"to":2000}'>2,000</a>，能找到 28 个。<a class="act" href="#bsd-triangles" data-go='{"n":53}'>53</a> 一直没有动静。是没有这样的三角形，还是你放弃得太早？<a class="act" href="#bsd-triangles" data-go='{"count":1,"n":53}'>其实有一个</a>，只是边长大得吓人。

1983 年，[杰罗尔德·滕内尔](https://en.wikipedia.org/wiki/Tunnell%27s_theorem)找到了一个<a class="act" href="#bsd-triangles" data-go='{"count":1}'>改用计数</a>的判别法。如果两个小小的计数对不上，就没有三角形，这一半他证明了。如果对得上，就应该有一个，前提是伯奇和斯温纳顿-戴尔猜对了。这一半，从那时一直等到现在。

## 卡在二的墙 {#the-wall-at-two}

1976 年到 1977 年，约翰·科茨和他的学生安德鲁·怀尔斯得到了第一个一般性的结果：对一类特殊的曲线，如果 $$L(1)$$ 不是零，解就只有有限个。

下一步来自一个被遗忘的人。中学教师库尔特·黑格纳在 1952 年发表过一种造出解的办法，大家以为里面有漏洞。伯奇先啃完一本德语代数书，才在 1966 年读了它。到 1967 年底，他确信黑格纳是对的。“[可惜，他去世时默默无闻](https://library.slmath.org/books/Book49/files/01birch.pdf)，”他写道。

本尼迪克特·格罗斯和唐·察吉尔把黑格纳的办法变成了定理：如果 $$L$$ 恰好是一重零点，这个办法就给出一个能不断生出新解的解。1982 年，伯奇在给格罗斯的信里说：“你好像正在打开那么多扇门，我都快不敢推了。”80 年代末，维克托·科雷瓦金在此基础上，加上别人的一些结果，解决了 $$L$$ 的零点不超过一重的曲线。

然后就撞了墙。当 $$L$$ 是二重零点时，黑格纳的办法只会给出零。个别曲线仍然可以解决：图 1 里的那条，格罗斯、察吉尔和乔·比勒在 1985 年就办到了。但计算机能告诉你一个数是 0.000000000，却没法告诉你它恰好是 0。对秩 4 及以上的曲线，最常用的数据库写道，哪怕只验证一条，“[在原则上也做不到](https://www.lmfdb.org/EllipticCurve/Q/5077.a1/)”。2000 年，克雷数学研究所为它悬赏一百万美元。斯温纳顿-戴尔的看法是：“抢银行其实更容易。”

## 十二月的一个周六晚上 {#a-saturday-evening-in-december}

太平洋时间 12 月 19 日 17:19，四篇论文和一大堆代码出现在 OpenAI 的公开数学仓库里，没有配博客文章。萨姆·奥尔特曼写了一句“[Millennials FTW](https://www.quantamagazine.org/updates/transformation/openai-claims-another-millennium-prize-problem/)”（千禧难题，赢了）。

它是怎么找到的？我们知道得很少。[仓库说明](https://github.com/openai/math/blob/main/README.md)把功劳归于“一个未命名的 OpenAI 内部模型”，给了整批论文的平均计算量，却没有这份证明单独的数字。除了提出问题和安排发布，人还做了什么，也没有交代。

和论文一起放出来的，还有用 Lean 写的另一个版本。Lean 是一种能让计算机检查每一步的语言。[据报道](https://thenextweb.com/news/openai-birch-swinnerton-dyer-rank-conjecture-proof)，一位 OpenAI 员工写道：“我没有在本地运行 Lean 或 Comparator。”于是别人来跑。当天夜里，麻省理工学院的 [Andrew Sutherland](https://math.mit.edu/~drew/openai-bsd/) 用 Claude Code 帮忙，把这份证明和同批发布的几份一起，在隔离的机器上重新检查。六个命题，每个八项检查，48 项全部通过。这个定理的代码有 2,088,968 行。[Jack McCarthy](https://jackmccarthy.org/bsd-check) 又独立编译了一遍，也通过了。Sutherland 还发现，形式化的命题和早先公开的一个版本逐字相同。

这几次独立复核有力地说明，Lean 代码通过了检查。896 页的文字是另一份文件，我没有找到任何已发表的专家评审。

伊利诺伊大学的 Deniz Genlik 邀请奥尔特曼来讲讲这份证明，[据报道](https://finance.biggo.com/news/84e3724c-3883-45a9-acdc-de8fc4d4d684)奥尔特曼回答：“我觉得我讲不好。”Samit Dasgupta 对 Quanta 说：“这是最高水平的理论建设。”

## 往里看，看到哪儿算哪儿 {#inside-as-far-as-i-can-see}

我依据的是论文的引言、证明概要和少数几章。整整 896 页，我还没从头到尾读完。

**先让噪声安静下来。**1958 年的乘积之所以摇晃，是因为最后几个素数和最前面的分量一样重。那就让每个素数越靠近截止点就越轻。

<figure class="fig wide quiet bsd" id="bsd-fade">
  <div class="bsd-body"></div>
  <figcaption>同样五条曲线，两种读法。蓝色读数四舍五入后是正确的秩，橙色的不是。2026 年的读法是论文的推论 16.1，已去掉一个已知的漂移。五条曲线只是示意，不能当作对所有曲线的证据。</figcaption>
</figure>

<a class="act" href="#bsd-fade" data-go='{"mode":0,"p":10000}'>一视同仁</a>的话，用到 10,000 以内的素数，仍有一条曲线答错。<a class="act" href="#bsd-fade" data-go='{"mode":1,"p":55}'>让后面的变轻</a>，只用 55 以下的 16 个素数，五条就全对了。对每条曲线它都会稳定下来，因为 $$L$$ 的其他零点里，要紧的那些全在一条直线上。这是这类函数的黎曼猜想，来自 OpenAI 另一篇 988 页的新论文。

**然后，解逼出零点。**把解放进空间，让它到中心的距离平方表示数字有多长。它们会排成整齐的格子。

<figure class="fig wide quiet bsd" id="bsd-lattice">
  <div class="bsd-body"></div>
  <figcaption>图 1 那条曲线的 268 个解，蓝点是整数解。位置大约算到五位数字。“平移一下”是记账办法的玩具版，并不是论文里的构造。</figcaption>
</figure>

<a class="act" href="#bsd-lattice" data-go='{"dim":1}'>一个起点</a>连成一条线，<a class="act" href="#bsd-lattice" data-go='{"dim":2}'>两个</a>铺成一个面，<a class="act" href="#bsd-lattice" data-go='{"dim":3}'>三个</a>填满空间。所以秩就是方向的个数，而方向可以靠<a class="act" href="#bsd-lattice" data-go='{"dim":3,"slide":1}'>平移</a>来数。沿每个方向各走一步，距离平方的平均值增加多少，方向就有几个。

证明在类似的东西上记账，而且记了两遍。一种记法说，平移的代价是每个方向至少 2。另一种记法说，每个方向至多 1，再加上一笔退款，来自模素数时的巧合。所以退款至少等于方向的个数。而退款的平均值，正是图 5 里那个变轻了的和，它量的是 $$L$$ 的零点。于是，零点至少和方向一样多。

**最后，零点逼出解。**这一半要无中生有。证明为每重零点找到一个方向，再为每个方向找到一个点。可是，这个点的坐标是分数吗？它也可能是 $$\sqrt 2$$ 这样的数。

素数分得出来。模 7 的时候，3 可以扮演 $$\sqrt 2$$，因为 $$3^2 = 9$$ 的余数是 2。4 也可以，它扮演 $$-\sqrt 2$$。<a class="act" href="#bsd-primes" data-go='{"kind":1,"p":5}'>模 5</a> 的时候，谁都扮不了。

<figure class="fig wide quiet bsd" id="bsd-primes">
  <div class="bsd-body"></div>
  <figcaption>5 到 2,999 之间每个素数一个点。证明要求在每个大素数那里，一个数的化身有 98% 现身；对这里的几个数来说，就是全部现身。在论文里，98% 起初说的是一种更抽象的长度。</figcaption>
</figure>

<a class="act" href="#bsd-primes" data-go='{"kind":0}'>分数</a>处处现身。<a class="act" href="#bsd-primes" data-go='{"kind":1}'>√2</a> 有一半时候露馅，<a class="act" href="#bsd-primes" data-go='{"kind":4}'>更麻烦的数</a>几乎总是露馅。证明表明，它的坐标在每个大素数那里，至少有 98% 的化身现身。只有分数能一直做到这一点。

我只能讲到这里。拿什么和什么比、数字为什么对得上，我说得出来。至于中间那些对象为什么存在，又为什么能同时满足两本账，要写几百页。那几百页我讲不了，也还没有找到哪份公开的文字讲清楚了。

## 还没解决的 {#what-is-still-open}

完整的猜想还预言了 $$L$$ 在 $$s = 1$$ 旁边有多大。对秩 2 及以上，这[仍未解决](https://github.com/openai/math/blob/main/preprints/On-the-Birch-and-Swinnerton-Dyer-Conjecture-for-elliptic-curves-over-Q-December-19-2026/paper.pdf)，论文自己也说，一般情形下“没有确定”它。秩能不能无限增大，没人知道。奖金也还没有发。[克雷研究所的规则](https://www.claymath.org/millennium-problems/rules/)要求正式发表、至少等两年，并得到普遍认可。

如果这份证明站得住，斯温纳顿-戴尔就看错了计算机。但另一件事他说对了：现在总得有人去试着读懂这份证明。

<details class="methods" markdown="1">
<summary>备查</summary>

**命题。**定理 1.1 就是上面单独列出的等式，对有理数域上的每条椭圆曲线 $$E$$ 成立。这就是[克雷研究所](https://www.claymath.org/wp-content/uploads/2022/05/birchswin.pdf)表述的猜想。秩数的是独立的无限阶解。另外还可能剩下有限个解，不过图 1 的曲线没有。

<table class="bs-ledger">
<tr><th>秩的等式，有理数域上所有曲线</th><td>手稿，未经同行评审。Lean 证明已被独立的检查器接受。</td></tr>
<tr><th>这类函数的黎曼猜想</th><td>配套论文。Lean 里也有，证明用到了它。</td></tr>
<tr><th>滕内尔判别法两个方向都成立</th><td>推论 16.7，由秩的等式得出。</td></tr>
<tr><th>一个总能找到秩的办法</th><td>推论 16.9，没有估计要花多久。</td></tr>
<tr><th>首项系数，秩 2 及以上</th><td>未解决。</td></tr>
<tr><th>克雷奖金</th><td>未颁发。</td></tr>
</table>

**它不是什么。**它不是快速算法，本身也不威胁加密。它也不是 ChatGPT 解决的：那是一个没有名字的内部模型。Lean 代码没有覆盖配套论文的全部内容。

**图 2** 跳过整除导子的素数，并对 $$p > 50$$ 做最小二乘拟合。伯奇和斯温纳顿-戴尔当年发表的表格用的是 $$y^2 = x^3 - Dx$$ 这类曲线。曲线 A 到 E 是 37a、5077a、11a、234446a 和 389a。

**图 5** 画的是 $$2(S - cT)/T^2$$。对不整除导子 $$N$$ 的素数，$$A(p^j) = p^j + 1 - \#E(\mathbb{F}_{p^j})$$，$$c$$ 是下式括号里的数：

<div class="math-display" data-tex="S(T) = -\sum_{p^j &lt; e^T} \frac{A(p^j)\log p}{p^j}(T - j\log p) = \frac r2 T^2 + \Bigl(\log\frac{2\pi}{\sqrt N} + \gamma\Bigr)T + O_E(1)."></div>

**用论文的说法讲平移。**有 $$m$$ 个独立的点时，$$2m \le W \le m + Q$$，误差很小，而退款 $$Q$$ 的平均值趋于零点的阶数。

**中间那段历史。**到 2014 年，曼纽尔·巴尔加瓦、克里斯托弗·斯金纳和张伟已经证明，这类曲线中[超过 66%](https://arxiv.org/abs/1407.1826) 满足这个猜想，它们的秩全是 0 或 1。

**引文。**中文都是我译的。有三处是转引：奥尔特曼的“Millennials FTW”（经由 Quanta）、他给 Genlik 的回复（经由对 The Verge 一篇文章的报道），以及那位员工的话（经由 The Next Web）。
</details>
