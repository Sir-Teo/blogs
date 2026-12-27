---
layout: post
title: "在空地上加一个路口，最多能省多少路"
series: proofs
summary: "一个省电话费的窍门，1968 年的一个猜测，一个后来散架的证明，还有四天里冒出来的五份手稿。"
description: >-
  在没有人住的地方加一站，能让路网变短，但最多只能短 13.4%。这是 Gilbert–Pollak 猜想的故事，它的证明有 AI 参与，配有七张可以动手玩的图。
tags: [mathematics, geometry, ai, proofs]
image: /assets/social/finding-the-shortest-road-between-towns.png
date: 2026-12-24 13:00:00 -0500
excerpt: >-
  老电话公司的客户发现，添一间没人的办公室，账单反而更少。最多能少多少？两位数学家在 1968 年猜出了答案。证明这个月才来，有的是 AI 系统找到的，有的有 AI 帮忙。
links:
  - title: Zeng 的论文
    url: https://arxiv.org/abs/2612.29841
  - title: Bardamov 的论文
    url: https://arxiv.org/abs/2612.20640
  - title: 这个问题的历史
    url: https://mathweb.ucsd.edu/~ronspubs/14_02_Steiner.pdf
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-steiner.css
scripts:
  - /assets/js/proof-steiner-core.js
  - /assets/js/proof-steiner-stage.js
  - /assets/js/proof-steiner.js
---

多开一间办公室，怎么反倒能省电话费？

在老贝尔电话系统里租专线的公司，账单可能取决于把各个办公室连起来的最短线路。后来，贝尔实验室的 Doug McIlroy 回忆说，客户发现“只要[在田纳西州中部编造几间办公室](https://research.swtch.com/bell-labs)，就能钻这个系统的空子”，而那些办公室跟他们的生意毫无关系。

假设你有三间办公室。我在图上又添了一间空的。拖动那间空办公室，看看你能把账单压到多低。

<figure class="fig wide quiet st" id="st-phone">
  <div class="st-body"></div>
  <figcaption>灰线是直接连接三间办公室的最短线路，蓝线改为经过那间空办公室。空办公室放在浅蓝色区域里的任何地方，账单都会变少。在这张图和后面的图里，指一指线就能看到它的长度。</figcaption>
</figure>

三边相等时，<a class="act" href="#st-phone" data-go='{"shape":"equal","at":"best"}'>最好的位置</a>能省 13.4%。换成<a class="act" href="#st-phone" data-go='{"shape":"cities","at":"best"}'>亚特兰大、芝加哥和纽约组成的三角形</a>，1,300 英里的线路变成 1,176 英里。如果有一个角<a class="act" href="#st-phone" data-go='{"shape":"wide"}'>不小于 120°</a>，空办公室就完全帮不上忙。

空办公室帮得上忙时，看角度就能认出最好的位置。三条路在这里交会，两两成 120°。任何最短网络里的任何一个路口都是这样。要是有两条路夹得更紧，把路口往它们中间挪一点，就能省下一点长度。一会儿折地图时，还要用到这个角度。

现在，城镇的数目随便多少，空地上的路口也随便加，最多能省多少？58 年来，人们猜那三间办公室省下的比例就已经是极限了。今年 12 月，好几个人贴出了证明，说论证是 AI 系统找到的，或者有 AI 帮忙。

## 问问肥皂膜 {#asking-a-soap-film}

1643 年前后，费马问过三个点的情形。多个城镇的问题，[目前所知最早出现在 1811 年](https://mathweb.ucsd.edu/~ronspubs/14_02_Steiner.pdf)：热尔岗想用“一套总长度尽可能短的运河”把城市连起来。1836 年，高斯告诉一位朋友，他“偶尔考虑过哈尔堡、不来梅、汉诺威和不伦瑞克之间的铁路连接”。这个问题一次次被人忘记，又一次次被重新发现。

1941 年，柯朗和罗宾斯的《什么是数学》让它出了名。他们用雅各布·斯坦纳的名字给它命名，其实斯坦纳只碰过三个点的情形。他们还展示了一个很妙的办法：在两块玻璃板之间立几根柱子，浸进肥皂水里。肥皂膜会尽力把自己拉到最短。

<figure class="fig wide quiet st" id="st-soap">
  <div class="st-body"></div>
  <figcaption>从上往下看，四根柱子之间的一张理想肥皂膜。拖动任何一根柱子都能改变框架。出现更短的形状时，会用虚线画出来。长度和断开的时刻都是准确的。</figcaption>
</figure>

可是肥皂膜只感觉得到自己身边的情况。<a class="act" href="#st-soap" data-go='{"from":1,"ratio":1.45}'>把框架拉长</a>，它会守着原来的形状，哪怕另一种形状已经更短。<a class="act" href="#st-soap" data-go='{"from":1.45,"ratio":1.86}'>接着拉</a>，它才会啪地一下松开。Marshall Bern 和葛立恒在《科学美国人》上展示过[一张 29 座北美城市的肥皂膜地图](https://mathweb.ucsd.edu/~ronspubs/89_01_shortest_network.pdf)，并提醒读者，肥皂膜给出的是“一个短的网络，但未必是最短的那个”。寻找最短网络是计算机科学家所说的 NP 困难问题：城镇越来越多时，没有人知道一种始终很快的办法。

## 贝尔实验室的一个猜测 {#a-guess-from-bell-labs}

1968 年，贝尔实验室的 Edgar Gilbert 和 Henry Pollak 问了一个谦虚一些的问题。先不管怎么找最好的网络，只拿它的长度 S 和只在城镇之间直连的最短长度 M 作比较。S ÷ M 最小能到多少？他们猜

<div class="st-formula">$$\frac{S}{M}\ \ge\ \frac{\sqrt3}{2}\approx 0.8660,$$</div>

也就是刚才的 13.4%。你来试试能不能赢过他们。

<figure class="fig wide quiet st" id="st-hunt">
  <div class="st-body"></div>
  <figcaption>灰线：只在城镇之间直连，长度为 M。蓝线：最短的网络，长度为 S。下面的数轴标出 S ÷ M，已经被排除的部分涂了底色。两个网络都是精确算出来的，可以放 3 到 6 座城镇。</figcaption>
</figure>

<a class="act" href="#st-hunt" data-go='{"set":"square"}'>正方形</a>省 8.9%，<a class="act" href="#st-hunt" data-go='{"set":"hexagon"}'>正六边形</a>一点也省不了。<a class="act" href="#st-hunt" data-go='{"set":"zigzag"}'>五座排成之字形的城镇</a>和三角形正好打平。<a class="act" href="#st-hunt" data-go='{"roll":true}'>让电脑推着城镇往下滚</a>，它常常停在同一个数上。

找不到反例，还不算证明。能证明的下界一点点往上爬：1968 年以前是 <a class="act" href="#st-hunt" data-go='{"year":0}'>0.5</a>，十年后是 <a class="act" href="#st-hunt" data-go='{"year":2}'>0.743</a>，1985 年金芳蓉和葛立恒做到 <a class="act" href="#st-hunt" data-go='{"year":4}'>0.824</a>。此后四十年，一般情形的下界再没动过。

## 一度以为解决了 {#solved-for-a-while}

一个原因可能是，大家以为问题已经解决了。1990 年，堵丁柱和黄光明宣布了[一个证明](https://pmc.ncbi.nlm.nih.gov/articles/PMC55186/)，还上了《纽约时报》。他们的想法很新颖：在网络外面围出一片区域，只许走区域里面的连线，然后让城镇滑动，看长度怎么变。

要让这一招管用，长度必须平滑地变化。把城镇 p 拉到路口，盯住灰色的连线。

<figure class="fig wide quiet st" id="st-jump">
  <div class="st-body"></div>
  <figcaption>我自己做的小例子，思路来自伊万诺夫和图日林的一个例子。蓝色的路都以 120° 相交，但它并不是这四座城镇的最短网络。这里出问题的是区域的定义，猜想本身没有危险。</figcaption>
</figure>

<a class="act" href="#st-jump" data-go='{"t":0,"keep":false}'>碰上的那一刻</a>，网络分成了两部分。如果每部分各带一块区域，刚才还允许的一条连线突然不许走了，长度就会跳一下。你也可以<a class="act" href="#st-jump" data-go='{"t":0,"keep":true}'>保留最后那块区域</a>。这样就不跳了，可是对另一些网络来说，这块区域装不下它各个部分的区域，而证明同样需要这一点。伊万诺夫和图日林把讲这件事的短文叫做[《第二十二条军规》](https://arxiv.org/abs/1402.6079)。

质疑从 20 世纪 90 年代就开始了，最早是越民义用中文写的批评。2019 年，葛立恒在一次会议上提到了这件事。他在[根据那次演讲写成的文章](https://mathweb.ucsd.edu/~ronspubs/20_02_favorite.pdf)里说，“几位专家现在已经断定”那个证明不完整，并悬赏 1,000 美元征求真正的证明。猜想又成了未解之谜。在艰深的数学里，这样的漏洞很平常，只是这一次过了很久大家才都知道。

葛立恒 2020 年去世。Henry Pollak [今年 7 月去世，享年 98 岁](https://dimacs.rutgers.edu/news/news-details/henry-pollak-memories)。那时，旧的下界已经开始往前走了：今年 1 月，以 Yisi Ke 为第一作者的一个团队让语言模型提出引理，把它推到 [0.8559](https://arxiv.org/abs/2601.22365)，调用模型“只花了几百美元”。11 月又到了 0.8564。

## 十二月的四天 {#four-days-in-december}

然后，四天之内来了五份手稿。

<ol class="st-days">
  <li><b>12 月 12 日</b><strong>Jialin He</strong><span>上海</span><p>把<a href="https://github.com/jeffreyhe2048/gilbert-pollak-conjecture">一份 12 页的证明</a>放上 GitHub。ChatGPT 和 Claude 帮忙“准备、修改和审阅手稿”。</p></li>
  <li><b>12 月 13 日</b><strong>Ilia Bardamov</strong><span>莫斯科</span><p>在 arXiv 上贴出<a href="https://arxiv.org/abs/2612.20640">一份证明</a>，前一天刚刚完成：“先用 ChatGPT 做了些探索，然后 OpenAI 的 Codex 找到了证明。”</p></li>
  <li><b>12 月 13 日</b><strong>Ji Zeng</strong><span>布达佩斯</span><p>贴出<a href="https://hexagonmath.org/2612.01790v1">一份 AI 写的证明</a>，标签是“人类理解程度：没有任何部分”，还许诺：“我会把 AI 腔去掉，之后放到 arxiv。”</p></li>
  <li><b>12 月 13 日</b><strong>一个没有署名的项目</strong><span>GitHub</span><p>公开了<a href="https://github.com/cxd000369-a11y/gilbert-pollak-formal-proof">一份手稿和一份机器检查过的证明</a>，并声明“不主张学术上的优先权”。</p></li>
  <li><b>12 月 15 日</b><strong>Yisi Ke</strong><span>GitHub</span><p>1 月那个 0.8559 的第一作者，贴出<a href="https://github.com/keyisi2006/gilbert-pollak">一个稍强一点的不等式</a>。推导过程用到了 Codex。</p></li>
</ol>

碰巧，12 月 13 日本该是 [Pollak 的 99 岁生日](https://en.wikipedia.org/wiki/Henry_O._Pollak)。

五天后，Zeng 兑现了承诺。[他的 arXiv 版本](https://arxiv.org/abs/2612.29841)写道，“证明由 ChatGPT-6.3 Astra 找到”，而他“解读了这个证明，并主要用自己的话写成了这个版本”。我很喜欢这一版，因为它的每一步都画得出来。

## 把地图变成屋顶 {#fold-the-map}

路口的麻烦在于不能一删了之，整个网络全靠它们连着。Zeng 的证明既去掉了路口，又没有弄丢长度。

把网络印在一块有弹性的布上，再从下面把路顶起来，让每条路都变成一道屋脊，两边是平整的坡，而且所有屋脊一样锐。这里的“锐度”，是指跨过屋脊时坡度变了多少。因为路与路以 120° 相交，这些坡面在路口周围总能严丝合缝地接上。

<figure class="fig wide quiet st" id="st-fold">
  <div class="st-body"></div>
  <figcaption>左右拖动可以转动屋顶，也可以挪动城镇，看折痕怎么变。折痕越粗就越锐。两种形状都按证明里的公式计算，只是上下翻了过来，也画得比实际平一些。换成纸就得剪开才做得到，真正的布则会弯。证明需要平整的面。</figcaption>
</figure>

<a class="act" href="#st-fold" data-go='{"way":1}'>现在你有了一个屋顶。</a>把每道屋脊的长度乘以它的锐度（我们都定为 1），再加起来，得到的就是路的总长。

接着抽掉路口下面的柱子，<a class="act" href="#st-fold" data-go='{"way":2}'>让布落下</a>，直到它绷紧，只撑在城镇上。路口消失了。每条折痕都从一座城镇直通另一座，有的锐，有的几乎看不出。再算一次长度乘锐度的总和：<a class="act" href="#st-fold" data-go='{"towns":"six","way":2}'>还是同一个数</a>。

这不是碰巧。把每条折痕想成一根绳子，拉着自己的两头，折痕越锐，拉得越紧。在路口，三股力一样大，又两两成 120°，正好抵消。剩下的只有城镇受到的拉力，而布落下时，这些拉力并不改变。总数只取决于城镇在哪里、各自被怎样拉着，所以它也变不了。全部长度都转移到了城镇之间的连线上，这正是我们想要的。

## 让弹珠来选 {#let-marbles-choose}

不过现在连线太多了，得扔掉几条，又不能让任何城镇断开。

看每块面怎样倾斜，用一颗弹珠在棋盘上记下倾斜的方向和程度。屋脊一样锐，又只有三个方向，所以外圈那些面的弹珠正好落在三角形棋盘的孔里。内侧面板的弹珠则停在孔与孔之间。

让每颗松动的弹珠随机掉进周围的一个孔，离得越近，机会越大。如果一条连线两边的弹珠掉进同一个孔，就把这条连线扔掉。

<figure class="fig wide quiet st" id="st-dice">
  <div class="st-body"></div>
  <figcaption>每块面标着它那个孔的字母。一条连线两边字母相同，就扔掉它。指一指弹珠或孔，就能看到对应的面。平均值的上限是路网长度的 2/√3 倍。</figcaption>
</figure>

还有一条规则：相邻的弹珠是绑在一起的，在自己的概率允许的范围内，每颗都尽量跟着邻居走。浅浅的折痕两边倾斜得差不多，两颗弹珠几乎总是一致，所以它很少留下来。锐的折痕通常会留下。孔与孔的间距又给总长定了一个上限：平均来说，留下的长度最多是路网的 $$2/\sqrt3$$ 倍。<a class="act" href="#st-dice" data-go='{"mode":"fair","roll":100}'>掷一百次</a>，看看平均值。

让人意外的是，城镇永远连在一起。这可不是理所当然的。<a class="act" href="#st-dice" data-go='{"mode":"coins","towns":"four","roll":100}'>给每条连线单独抛一枚硬币</a>，概率完全一样，这四座城镇大约每四次就有一次断开。用弹珠时，掉进同一个孔的两块面绝不会连成一条把地图切成两半的走廊。Zeng 的初稿说，证明这一点是最主要的难处。

到这里就证完了。平均值不超过 S 的 $$2/\sqrt3$$ 倍，那么总有一次掷出来的长度也不超过它。这一次又连着所有城镇，所以 M 不会比它更长。把不等式反过来写，就是 Gilbert 和 Pollak 的猜测。

## 另一个想法：罐子 {#the-other-idea-in-jars}

Bardamov 的证明走的是另一条路。假设猜测是错的，取最小、最糟的那个反例。他证明这个反例没有任何活动的余地：所有连线一样长，城镇全都落在三角形网格上。而在这样的网格上，有一个漂亮的论证可以推翻它。

在每个格点上放一只罐子。用笔画出网络时，每只罐子的水位由笔离它最近的那一次决定，只升不降；笔到了，罐子就满了。

<figure class="fig wide quiet st" id="st-jars">
  <div class="st-body"></div>
  <figcaption>拖动笔来画线，沿着旧墨迹往回走不花墨。倒得几乎最快的地方，墨是蓝色的。每只罐子的水位是一顶“帐篷”：在自己的格点上是 1，在其他格点上是 0，中间是直的。</figcaption>
</figure>

<a class="act" href="#st-jars" data-go='{"towns":"three","way":"links"}'>从城镇直接画到城镇</a>，每单位墨倒进一罐水。笔最快能倒 $$2/\sqrt3\approx1.155$$，而 120° 的路正好做到：<a class="act" href="#st-jars" data-go='{"towns":"three","way":"roads"}'>一路贴着那条线</a>。换成<a class="act" href="#st-jars" data-go='{"towns":"five","way":"roads"}'>排成之字形的五座城镇</a>也一样。所以第一只罐子本来就满时，装满 n 只罐子至少要用 $$\tfrac{\sqrt3}{2}(n-1)$$ 的墨。城镇之间直连要用 n − 1。反例不存在。

画这些图时我注意到一件事：两个证明最后都落在三角形网格和 $$2/\sqrt3$$ 这个数上。一个的网格在地图上，另一个的在弹珠棋盘上。

## 谁检查过它 {#who-has-checked-it}

计算机检查过，而且好几个版本都检查过。Bardamov、Zeng、Ke 和那个没有署名的项目都用 Lean 写了证明，这种语言会让一个小程序检查每一步。但他们检查的都是自己的成果。截至 12 月 24 日，我没有找到同行评审的意见，也没有找到哪位外部专家公开说自己读完了其中一个证明。Zeng 自己的 Lean 页面写着，“独立复现和数学上的审阅[仍然有价值](https://github.com/ji-zeng/gilbert-pollak-lean)”。有了 1990 年的教训，再等等看比较稳妥。

在三维空间里，最好的比值据猜想约为 0.7842，还没有人证明，葛立恒为它悬赏过 500 美元。

想省电话费，你还得自己找个好方案。这个界限告诉你，最多能指望省下多少钱。空办公室这一招顶多省 13.4%。Bern 和葛立恒说，通常只有 3% 到 4%。

<details class="methods" markdown="1">
<summary>备查</summary>

**定理。**设 P 是平面上至少两个点组成的有限集，M(P) 是最小生成树的长度，S(P) 是斯坦纳最小树的长度，那么 $$S(P)\ge\frac{\sqrt3}{2}\,M(P)$$。边长为 1 的等边三角形有 M = 2、S = √3，所以常数不能再大。He 和 Ke 各自在预印本里刻画了等号成立的条件：某棵最小生成树的连线可以两两配对，每一对都是同一个等边三角形的两条边。

**截至 2026 年 12 月 24 日的状态。**有两篇 arXiv 预印本，都是第一版，另外至少还有三份公开手稿。据我所知都还没有经过同行评审。Zeng 的 Lean 证明依照的是他较早的文本，所以它保证定理成立，不保证 arXiv 论文的每一行。我自己没有运行这些 Lean 文件。Zeng 和 Bardamov 的论文都没有给出提示词、运行时间或费用。谁先谁后，我不作判断。

**电话账单。**McIlroy 和[葛立恒](https://mathweb.ucsd.edu/~ronspubs/20_02_favorite.pdf)讲这个故事都凭记忆。Pollak 自己的说法，据那篇历史论文转述，是客户理论上可以这么做。三座城市的例子是我举的，把大圆距离当成了平面三角形。没有文献说明猜想是因为电话账单才提出来的。

**1990 年的证明。**我没能打开原始论文，这里的描述依据伊万诺夫和图日林的短文。漏洞有两个：连续性，以及归结到整块网络的那一步。越民义的批评，我只从后来的记述里了解到。小规模的情形另有独立证明，到 2014 年已经做到八座城镇。

**图里略去的内容。**如果一座城镇有不止一条路，Zeng 的证明会先在那里把网络剪开，每一块单独处理，各块得到的连线再拼成连接所有城镇的网络。一般情况下，折出来的面可能互相重叠，必须当作抽象的曲面来处理。Bardamov 的证明还允许在连线中途设站，并且要经过很长的论证才能走到网格上，这里只画了最后一步。我在 400 个随机网络上掷了 16,000 次弹珠，每次都连着。这只能检查我的代码，不是证明。

**以前的下界。**0.5（E. F. Moore，1968 年以前）、0.5774（葛立恒、黄光明，1976）、0.7431（金芳蓉、黄光明，1978）、0.8（堵丁柱、黄光明，1983）、0.8242（金芳蓉、葛立恒，1985）、0.8559（Ke 等人，2026）、[0.8564](https://hexagonmath.org/2611.00379v2)（Tomar，2026）。
</details>
