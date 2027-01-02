---
layout: post
title: "你能躲开向日葵多久？"
summary: "一个只有一条规则的单词游戏，一份从头到尾都没去找花的证明。"
description: >-
  集合收得够多，总有三个会凑成一朵向日葵。2026 年，AI 证明了这件事最晚什么时候发生。七张图，都可以动手玩。
image: /assets/social/how-long-can-you-avoid-a-sunflower.png
date: 2026-12-24 13:40:00 -0500
series: proofs
tags: [数学, 组合数学, 向日葵猜想, AI 证明]
excerpt: >-
  一个只有一条规则的游戏，埃尔德什和拉多 1960 年的一句话，一千美元悬赏，以及 OpenAI 一个没有名字的模型写出的证明。它从头到尾没有去找那朵花。
links:
  - title: 论文
    url: https://github.com/openai/math/blob/main/preprints/An-exponential-bound-for-sunflowers-November-24-2026/paper.pdf
  - title: Lean 验证范围
    url: https://github.com/openai/math/blob/main/lean/docs/379.md
  - title: 卡莱的长文
    url: https://gilkalai.wordpress.com/2026/12/09/the-sunflower-conjecture-matrix-multiplication-factoring-large-girth-graphs-and-a-million-other-things/
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-sunflower.css
scripts:
  - /assets/js/proof-sunflower-core.js
  - /assets/js/proof-sunflower.js
---

从下面这些词里挑，最多能留下多少个，才不会有三个词凑成一朵向日葵？

<figure class="fig wide quiet sf" id="sf-words">
  <div class="sf-body"></div>
  <figcaption>点一个词留住它，再点一下放回去。每个圆装着一个词的字母。中间的字母三个词都有，橙色的字母正好在两个词里。留意橙色，看看是什么救了你。</figcaption>
</figure>

每个词是三个字母的集合。三个集合里，只要两个有的东西第三个也有，它们就是一朵向日葵。<a class="act" href="#sf-words" data-go='{"look":[0,12,24]}'>这三个都有 t</a>，别的都不重复。t 是花心，其余的是花瓣。<a class="act" href="#sf-words" data-go='{"look":[0,13,26]}'>什么都不相同</a>也算。能救你的只有一种情况：<a class="act" href="#sf-words" data-go='{"look":[0,1,5]}'>某个字母两个词里有，第三个没有</a>。

在这 27 个词里，最多能留<a class="act" href="#sf-words" data-go='{"keep":[5,6,8,10,11,16,19,20,25]}'>九个</a>。如果字母随便用，纪录是 20 个。[据埃尔德什说](https://users.renyi.hu/~p_erdos/1981-16.pdf)，Abbott 证明了没人能超过它。

要是每个集合能装四样东西，上限会怎么变？四十样呢？一百万样呢？这个问题花了 66 年才有答案，而答案来自一台机器。

## 两个朋友，一个很短的证明 {#two-friends-and-a-short-proof}

[理查德·拉多](https://mathshistory.st-andrews.ac.uk/Biographies/Rado_Richard/)生在柏林，在音乐会钢琴和数学之间选了数学。1933 年，德国的一条新法律断了他这样的犹太人的学术道路。他靠一笔奖学金去了剑桥，1934 年认识了保罗·埃尔德什。

1960 年，两人发表了[六页论文](https://users.renyi.hu/~p_erdos/1960-04.pdf)，说明你不可能永远躲开向日葵。他们的论证像一台机器，你可以自己开动它。

<figure class="fig wide quiet sf" id="sf-1960">
  <div class="sf-body"></div>
  <figcaption>1960 年的证明，跑在随机的集合上，每个集合从八个字母里取三个。点一根柱子，看哪些集合含有那个字母。</figcaption>
</figure>

<a class="act" href="#sf-1960" data-go='{"sets":49,"seed":2}'>先挑互不相碰的集合</a>。挑到三个，就有了一朵花心为空的向日葵。只放得下两个的话，它们一共有六个字母，其余每个集合都含有这六个之一。所以总有一个字母，至少在六分之一的集合里。把它放到中间，只留下含有它的集合，再来一遍。

只要集合多于 6 × 4 × 2 = 48 个，这台机器就不会失手。少于这个数就可能失手，<a class="act" href="#sf-1960" data-go='{"sets":12,"seed":1,"end":true}'>哪怕里面明明有一朵向日葵</a>。

对装 $$k$$ 样东西的集合，同样的步骤给出上限 $$2k \times (2k-2) \times \dots \times 2$$。每多一样东西，要乘的倍数就跟着 $$k$$ 变大。埃尔德什和拉多怀疑这太浪费了。他们写道，换成一个固定的倍数，“并非不可能”。

这句客气话后来成了向日葵猜想。1981 年，埃尔德什把它排在[自己最喜欢的三个问题之首](https://users.renyi.hu/~p_erdos/1981-16.pdf)，为三片花瓣的情形悬赏 1000 美元，还补了一句：“我实在不明白这个问题为什么这么难。”

## 六十年的零敲碎打 {#sixty-years-of-small-change}

头 20 年左右，它一直叫 Δ-系。“向日葵”第一次出现，是在米歇尔·德扎和彼得·弗兰克尔 1981 年一篇论文的标题里。[弗兰克尔证实](https://arxiv.org/abs/2508.20132)，这个词是他起的。

换名字容易，改进上限难。Abbott、Hanson 和 Sauer 削掉一点，后来 Spencer 又削掉一点。[erdosproblems.com](https://www.erdosproblems.com/20) 上说，Alexandr Kostochka 也削掉一点，埃尔德什给了他 100 美元安慰奖。2015 年，吉尔·卡莱在博客上把问题[交给所有人一起做](https://gilkalai.wordpress.com/2015/11/03/polymath10-the-erdos-rado-delta-system-conjecture/)，这是第十个 Polymath 项目。第一条评论是 Shachar Lovett 写的。项目做到 2016 年，上限没有动。

## 交给运气 {#leaving-it-to-chance}

2019 年 8 月，Lovett 又回来了，这次和 Ryan Alweiss、Kewen Wu、Jiapeng Zhang 一起，带来了[一个真正动了的上限](https://arxiv.org/abs/1908.08483)。第二天，卡莱的博文以“WOW!”开头。

给每个元素随机涂上三种颜色之一。现在找一个所有元素都同色的集合。如果每种颜色都能找到一个，这三个集合就两两不相交。这样就有了一朵花心为空的向日葵。

我举的例子里，每一列各取一个点就组成一个集合。要找一个同色的集合，只要看看每一列里有没有这种颜色。

<figure class="fig wide quiet sf" id="sf-net">
  <div class="sf-body"></div>
  <figcaption>一个简单的例子，用来看随机方法卡在哪里。底下画了短线的列缺一种颜色。论文里的例子，是从这类集合里精心挑出的一部分。图中的概率是精确值。</figcaption>
</figure>

<a class="act" href="#sf-net" data-go='{"k":4,"m":8}'>四列、每列八个点</a>，十次里大约成功六次。<a class="act" href="#sf-net" data-go='{"k":64,"m":8}'>六十四列、每列八个点</a>，几乎从不成功。只要一列倒霉就失败。想跟上，每列也得慢慢变高，大致像列数的对数那样。

让人难受的是，向日葵就摆在眼前。<a class="act" href="#sf-net" data-go='{"k":64,"m":8,"look":true}'>直接看就行</a>。运气看不见它们。作者自己也在论文里给了一个例子，说明这种涂色跨不过对数这道坎。

“凡是大家用得顺手的想法，都已经有人试过了”，Anup Rao [对 Quanta 说](https://www.quantamagazine.org/mathematicians-begin-to-tame-wild-sunflower-problem-20191021/)。几周之内，他就[把证明简化了](https://arxiv.org/abs/1909.04774)。陶哲轩用熵的语言[重讲了一遍](https://terrytao.wordpress.com/2020/07/20/the-sunflower-lemma-via-shannon-entropy/)。2020 年，Tolson Bell、Suchakree Chueluecha 和 Lutz Warnke 在一个本科生科研项目里，用三页纸[又修掉一点](https://arxiv.org/abs/2009.09327)。

## 一条平的线 {#a-flat-line}

2026 年 10 月，OpenAI 开放了一个[公开仓库](https://github.com/openai/math)，里面的数学出自“一个未具名的 OpenAI 内部模型”。11 月 24 日，仓库新增了九篇手稿，其中一篇叫《向日葵的一个指数上界》。它说，对每个固定的花瓣数，一个固定的倍数就够了。

<figure class="fig wide quiet sf" id="sf-race">
  <div class="sf-body"></div>
  <figcaption>三片花瓣时，集合里每样东西让上限涨多少倍。2020 年那条线用的是<a href="https://mstoeckl.com/notes/research/sunflower_notes.html">我找到的写明了的最好常数</a> 64。两个坐标轴都是对数刻度。在图上左右拖动，可以改变集合的大小。</figcaption>
</figure>

集合越大，<a class="act" href="#sf-race" data-go='{"year":1960,"k":1000}'>1960 年的线爬得越高</a>。<a class="act" href="#sf-race" data-go='{"year":2020,"k":3011}'>2020 年的线</a>也在爬，只是慢得多，而且按公布的常数算，集合大到 3,011 它才开始占优。<a class="act" href="#sf-race" data-go='{"year":2026,"k":1000}'>2026 年的线是平的</a>。没人知道它有多高，只知道它至少是 √10，约 3.16，因为人们造出的最好例子就有这么多。

我很想写写模型是怎么想到的。仓库里说，一共提出了大约 4,000 个问题，绝大多数结果用的是同一套固定流程，平均每个结果花了三小时算力。至于这一篇，推理过程、走过的弯路、有没有人帮忙，都没有公布。我能给你看的，是证明里最让我吃惊的那一步。

## 数一数，别去找 {#count-dont-look}

1960 年和 2019 年的证明都在找花。这一个先假设没有花，再说明这样一来，有样东西会便宜得不像话。

有三个队，从同一堆集合里各挑一个，互不商量。每一种可能的结果，都是立方体里的一个点。然后把字母一个一个过一遍：如果恰好有两个队拿着它，这个结果就扔掉。

<figure class="fig wide quiet sf" id="sf-cube">
  <div class="sf-body"></div>
  <figcaption>左右拖动可以转动立方体，点一个点可以看它的三个选择。数目都是精确的。在证明里各队分头行动，所以每项检查都有价格。“你的单词”是你在图 1 里留下的词；如果不到三个，就用我挑的九个。</figcaption>
</figure>

<a class="act" href="#sf-cube" data-go='{"family":"ten","play":true}'>一开始有 1,000 个点</a>。检查过后剩 625，再剩 382，最后<a class="act" href="#sf-cube" data-go='{"family":"ten","at":6}'>只剩那条蓝线</a>，线上三个队挑的是同一个集合。要是还有别的点活下来，<a class="act" href="#sf-cube" data-go='{"family":"bad","at":3,"cell":71}'>那就是一朵向日葵</a>。

看看那条蓝线上还剩什么。开始时，三个队各有一个互不相干的秘密。在每一种留下来的情形里，他们知道的是同一个秘密。所以，一堆没有向日葵的集合，能把三个私下的选择变成一个共同的选择，代价只是那些检查。如果集合非常多，这笔买卖就好得不像真的。

## 一个秘密值多少钱？ {#what-does-a-secret-cost}

要说清楚好到什么程度就不可能是真的，得有价格。假设共同知道的东西有一种价格，只要大家各干各的，它就绝不会上涨。论文从几何里找到了这样的价格。把知道同一个秘密的人放在平面上的几个点，再用一根橡皮筋把他们围起来。秘密每多一位数字，价格就多出橡皮筋长度的一半。

<figure class="fig wide quiet sf" id="sf-price">
  <div class="sf-body"></div>
  <figcaption>在橡皮筋围成的圈里拖动中间那个人。再把人拉到圈外，价格会怎么变？在“三个队”里，小图一次画出所有布局。我画出了这几种情形下的价格。要证明不管各队怎么行动，这套价格都自洽，还需要单独的论证。</figcaption>
</figure>

两个人的话，价格就是<a class="act" href="#sf-price" data-go='{"mode":"free","points":[[0.3,0.5],[1.3,0.5]]}'>他们之间的距离</a>。站成<a class="act" href="#sf-price" data-go='{"mode":"free","points":[[0.3,0.1],[1.3,0.1],[0.8,0.9660254]]}'>等边三角形</a>时，一个共同的秘密只要三个两两秘密的一半价钱。<a class="act" href="#sf-price" data-go='{"mode":"free","points":[[0.2,0],[1.4,0],[0.8,1.05],[0.8,0.4]]}'>橡皮筋里面的人免费加入</a>。

接下来<a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.55,"eta":0.12}'>给每个队安排位置</a>。A 站在一堵墙的两端，B 站在另一堵墙的两端，两堵墙相隔一步多一点，C 在中间。这时，大家共享的一个秘密，比各队自己的秘密加起来稍贵一些。这个差价我叫它利润。

价格不会自己上涨，所以这笔利润得由检查来付。集合的个数有几位数字，利润就要付几份；检查一共有 $$k$$ 轮。如果每一轮的价格是固定的，那么位数最多是 $$k$$ 的某个固定倍数，集合的个数最多是一个固定的数的 $$k$$ 次方。这正是埃尔德什和拉多盼望的。

一切都押在这个“如果”上。为了更多利润<a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.25,"eta":0.2}'>把两堵墙推远</a>，就有一项检查失去余量。<a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.55,"eta":0}'>正好相隔一步</a>，又一点利润都没有。证明就活在<a class="act" href="#sf-price" data-go='{"mode":"plan","r":3,"t":0.25,"eta":0.015625}'>两者之间的窗口</a>里。<a class="act" href="#sf-price" data-go='{"mode":"plan","r":5,"t":0.24,"eta":0.035}'>花瓣越多</a>，窗口越小。

## 许多句话里只有一句假话 {#one-lie-among-many}

一项检查要回答的是“A 和 B 拿的是不是同一样东西”这类问题。名字要多长有多长。比较两个名字的价格，怎么可能和名字的长短无关？

这是我最喜欢的部分。把所有可能的名字两两配对，每种配法翻转一组固定的数位，每种配法都用上，然后只问一件事：这两个名字是不是落在同一对里。

<figure class="fig wide quiet sf" id="sf-names">
  <div class="sf-body"></div>
  <figcaption>每个圈是给所有名字配对的一种方法，圈下的编号标出它翻转哪几位。彩色的线是你那两个名字所在的对。点一位数字可以翻转它，点一个圈可以看说明。曲线省去了论文里较小的一项。</figcaption>
</figure>

两个名字一样，<a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":5}'>所有配对都说一样</a>。两个名字不同，<a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":3}'>正好有一种配对会弄错</a>，就是翻转它们不同的那几位的那一种。<a class="act" href="#sf-names" data-go='{"b":4,"x":9,"y":6}'>名字更长</a>，配对更多，假话还是只有一句。一句事先就知道的假话，减掉就行。

剩下的是同一个问题，只是换成了比较“对”，而每一对的名字短了一位。再来一遍。只要检查有余量，每多一位数字，账单增加的都比上一位少，<a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":3,"slack":0.5}'>最后就变平了</a>。<a class="act" href="#sf-names" data-go='{"b":3,"x":5,"y":3,"slack":-0.1}'>没有余量</a>，它就一直往上涨。各队站在哪里那么要紧，原因就在这里。

论证到此结束。从头到尾，没有找到过一朵花。

## “是对的！” {#is-correct}

四天后，卡莱[写道](https://gilkalai.wordpress.com/2026/11/28/the-polynomial-hirsch-conjecture-is-false-and-other-big-news-on-linear-programming/)：“我们在 Polymath10 里试图解决的埃尔德什–拉多向日葵猜想是对的！”花瓣数固定时的定理，证明助手 Lean 已经检查过。12 月初，[志愿者重新构建了这份检查](https://github.com/lefttosolve2/open-math-agents/issues/184577)，又用另一个检查程序跑了一遍。我没有找到哪位专家读完论文后的署名报告，没有期刊接收它，也没有迹象表明有人领走了那 1000 美元，它要等[正式发表之后](https://www.erdosproblems.com/faq)才会付。

关于它有多新，也有过争论。Paul Tupper 和 David Bryant 从 2012 年起就在研究有限集合的一种类似的“多样性”，论文没有引用他们。Bryant 在卡莱的博客上这样评价：这些价格的存在是“大语言模型作出的真实而重要的贡献”，但“它并不能说明出现了一个‘新的数学领域’”。

同一天，同一套工具换上一种更奇怪的几何，补上了[矩阵乘法能有多快]({{ site.baseurl }}/zh{% post_url 2026-11-24-why-matrix-multiplication-stops-at-nine-fourths %})的另一半答案。这两个问题早就碰过面。2011 年，Noga Alon、Amir Shpilka 和 Christopher Umans [证明](https://web.math.princeton.edu/~nalon/PDFS/sfmmccc2.pdf)，如果向日葵猜想成立，人们指望过的一条通往极快乘法的路就走不通。

没解决的还有很多。那个固定的数是多少，没人知道，连三片花瓣的情形也不知道。埃尔德什和拉多当初的希望更大，他们想要一个只随花瓣数成比例增长的数，这一点仍然悬而未决。卡莱试过另一条路，他写道，问题被别的方法解决，让“我那套（相当猜测性的）同调方法没那么吸引人了”，不过也许还值得走下去。

回到那些单词前再试试吧。你还是会输。现在我们知道，单词每多一个字母，给上限乘一个固定的倍数就够了。这个倍数最小能取多少，哪怕只有三片花瓣，也还没人知道。

<details class="methods" markdown="1"><summary>备查</summary>

**定理。** 对每个整数 $$r \ge 3$$，存在常数 $$B_r$$，使得：由互不相同、大小不超过 $$k$$ 的集合组成的族，只要不含 $$r$$ 瓣向日葵，就至多有 $$B_r^k$$ 个成员。可以取 $$\log_2 B_r = C H^4 L^{5/2}$$，其中 $$H = \log_2(2r)$$，$$L = \log_2(2H)$$，$$C$$ 是绝对常数，论文没有算出它。

**本文讲的是哪部分。** 论文的第一部分，它给出 $$\log B_r = O(r^5)$$。要把集合变成单词，就用 $$k$$ 种颜色给所有元素随机染色，留下每种颜色恰好一个元素的集合。总有一种染法至少留下 $$k!/k^k \ge e^{-k}$$ 的比例，这只影响常数。第二部分只改进对 $$r$$ 的依赖。

**省略了什么。** 点其实是张量的直和项，检查是每次只作用在一个位置上的映射，“价格”是 Strassen 渐近谱中一个点的对数。维数更高时，周长的一半要换成高斯平均宽度。这样的价格确实存在，是另一篇配套论文里的难定理，我只读了它的引言和概述。还有第二类检查，把一个值抄给橡皮筋里面的人，它的价格同样有界。图 7 的曲线是 $$\log_2(1 + \sum_m 2^{1-gm})$$，其中 $$g$$ 是余量，没有画指数里的 $$C_0\sqrt{m\ell}$$ 一项。

**截至 2026 年 12 月 24 日的状态。** 未经同行评审。[Lean](https://github.com/openai/math/blob/main/lean/docs/379.md) 覆盖大小恰好为 $$k$$ 的集合和固定的花瓣数，包括那些几何价格；不覆盖 $$B_r$$ 的具体公式，也不覆盖大小不超过 $$k$$ 的情形。我自己没有重新构建。OpenAI 说这些手稿“最好看作一种原始研究数据，而非打磨好的学术论文”。Erdosproblems.com 对这篇论文的说法是“声称给出了证明”。

**另一个声明。** Junichiro Fukuyama 从 2022 年 12 月起在 arXiv 上有[一篇论文](https://arxiv.org/abs/2212.13609)，声称证明了这个猜想。据他的网站，2026 年 6 月的第三版正在审稿。

**一个近亲。** 埃尔德什–塞迈雷迪向日葵问题讲的是 $$\{1,\dots,N\}$$ 的子集，是另一个问题。三片花瓣的情形在 2016 年解决，Eric Naslund 和 Will Sawin 给了[一个直接的证明](https://arxiv.org/abs/1606.09575)。[2026 年 10 月的一篇预印本](https://arxiv.org/abs/2610.26686)解决了所有花瓣数。

**关于图。** 一切都在页面里实时计算，最多九个词来自穷举搜索。2019 年的论文没有写明常数，所以那一年没有曲线。

</details>
