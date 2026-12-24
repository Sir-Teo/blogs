---
layout: post
title: "两个形状，同样的 X 光片"
series: proofs
summary: "一个看不见里面的箱子，两张完美的 X 光片，还有一个 1961 年的问题。AI 模型让一个点来回跳，找到了答案。"
description: >-
  1961 年，普雷斯顿·哈默问：要拍几张 X 光片，才能确定一个形状？其中一种两盏灯的情形一直没有答案，直到一个 AI 模型找到了两个形状，两张 X 光片怎么也分不清。你可以亲手试一试。
tags: [mathematics, geometry, ai, dynamical-systems]
image: /assets/social/two-shapes-with-the-same-x-rays.png
date: 2026-12-24 13:10:00 -0500
excerpt: >-
  箱子里是两个形状中的一个。你有两张完美的 X 光片，猜一次。直到 2026 年，才有一个 AI 模型说明了为什么谁来猜都和抛硬币差不多。
links:
  - title: 证明
    url: https://github.com/Tencent-Hunyuan/Hyra-results/blob/main/AI4Science/Results%20of%20benchmark%20HYM140/52%20open%20mathematical%20problems%20solved%20by%20Hy4/HYM032/Solution.md
  - title: 运行记录
    url: https://github.com/Tencent-Hunyuan/Hyra-results/releases/tag/hym140-hy4-trajectories
styles:
  - /assets/css/quiet.css
  - /assets/css/proof-xray.css
scripts:
  - /assets/js/proof-xray-core.js
  - /assets/js/proof-xray.js
---

地上有个箱子，里面是两个形状中的一个。你可以拍两张 X 光片，要多清晰有多清晰，然后说出里面是哪一个。

<figure class="fig wide quiet xr" id="xr-crate">
  <div class="xr-body"></div>
  <figcaption>每张 X 光片画成一条线：从最左边的光线到最右边的光线，每一条穿过了多少形状。指着它，就能移动那条光线。线由形状算出来。</figcaption>
</figure>

如果你猜对了，那是运气。<a class="act" href="#xr-crate" data-go='{"open":1}'>打开箱子</a>，再<a class="act" href="#xr-crate" data-go='{"open":1,"swap":1}'>换成另一个形状</a>，X 光片纹丝不动。蛋形和水滴形合起来占的地方，约有三分之一是两者对不上的。可是无论哪盏灯发出的哪一条光线，穿过两者的长度都一样，计算机能画多准，它们就有多一致。

几个星期以前，还没有人知道这样的两个形状存不存在。问题是 1961 年提出的。2026 年 12 月 1 日，答案出现在 GitHub 的一个文件夹里，解出它的是一个 AI 模型。我想把它弄懂到能拿在手里把玩的程度，所以做了这一页，你也可以上手。把手指放在一张 X 光片上，或者把鼠标移上去，就能看到那一处对应的光线。下面凡是画着 X 光片的图，都可以这样看。

## 固体里的一个洞 {#a-hole-in-a-solid}

1961 年，在一次关于凸形的会议上，数学家[普雷斯顿·哈默](https://mumble.net/~jar/hammer/biography.html)[提了一个问题](https://data.math.au.dk/publications/thiele/2006/imf-thiele-2006-13.pdf)，开头是：“假设在一块其他地方都均匀的固体里，有一个凸的洞。”凸就是没有凹陷：一条直线只进去一次，只出来一次。他设想照片足够清晰，每一点的黑度都能告诉你光线在洞里走了多长。“（请不要考虑散射。）”接着他问：“要拍多少张照片，才能精确地重建这个物体？”

医院里其实早就有一个类似的问题。1955 年，开普敦格鲁特·舒尔医院的物理师辞职了。法律规定同位素必须由物理学家看管，而城里只有艾伦·科马克一个核物理学家。他想出了怎样从外面测出身体内部的分布，并在 1963 年和 1964 年发表。[“几乎没有任何反响，”](https://www.nobelprize.org/uploads/2018/06/cormack-lecture.pdf)他后来说。来索要论文的人里，最有意思的是瑞士的一个雪崩研究中心。1979 年，他因此分享了诺贝尔医学奖。医院的扫描仪要从许许多多角度拍，哈默想知道的是，最少拍几张就行。

他把问题问了两遍：一遍是平行光，一遍是从一盏灯散开的光。先看平行光。只要拍得够多，总能分清吧？

<figure class="fig wide quiet xr" id="xr-parallel">
  <div class="xr-body"></div>
  <figcaption>一个橙色多边形，和转过半步的蓝色副本，平行光线从中穿过。拖动圆上的把手来转动光线。对任意个数的角都精确成立。</figcaption>
</figure>

五个角时，有<a class="act" href="#xr-parallel" data-go='{"n":5}'>五个方向</a>的 X 光片完全相同。十二个角时，<a class="act" href="#xr-parallel" data-go='{"n":12,"all":1}'>有十二个</a>。站错了地方，你想被骗多少次都行。1980 年，理查德·加德纳和彼得·麦克马伦[解决了这一半](https://academic.oup.com/jlms/article-abstract/s2-21/1/171/927017)：任何三个方向都不够，但有些四个方向的组合永远够用。要紧的是你站在哪里。

## 一盏灯看不见什么 {#what-one-lamp-cannot-see}

换成灯就更难了，原因一上手就明白。X 光片告诉你一条光线碰到了多少形状，却不说是在这条光线的哪一段碰到的。

<figure class="fig wide quiet xr" id="xr-slide">
  <div class="xr-body"></div>
  <figcaption>一个圆形（橙色虚线）和你把它变成的样子（蓝色）。每个把手滑动自己那条光线上的一段形状，中间的光线平滑地跟着动。两条线之间的灰色，就是 X 光片能发觉的差别。</figcaption>
</figure>

尽管<a class="act" href="#xr-slide" data-go='{"off":[-0.07,-0.04,-0.01,0.03,0.07]}'>推这些光线</a>，灯 1 永远不会发觉。灯 2 站在别处，所以它看得出来。想同时骗过两盏灯，你沿灯 1 光线的滑动，在灯 2 看来也得像是沿它自己光线的滑动。

1983 年，肯尼思·法尔科内和加德纳各自独立地[证明了](https://sites.science.oregonstate.edu/math_reu/proceedings/REU_Proceedings/Proceedings2002/2002DF.pdf)：如果两盏灯的连线穿过这个形状，就骗不过去。法尔科内有一篇论文把他的工具写进了标题：稳定流形定理。它讲的是一类运动的点，冲进来，又飞出去。先记住这一点。1986 年，阿廖沙·沃尔契奇（Aljoša Volčič）证明，三盏不在一条直线上的灯总能定出形状。只剩一种两盏灯的情形，怎么也解决不了。

<ol class="xr-cases">
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path d="M42 8L68 96M52 8L78 96M62 8L88 96M72 8L98 96M82 8L108 96M92 8L118 96M8 42L152 28M8 51L152 37M8 60L152 46M8 69L152 55"/><ellipse cx="80" cy="52" rx="19" ry="15"/></svg><small>1980</small><b>平行光</b><span>选对四个方向就够，三个方向永远不够。</span></li>
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path stroke-dasharray="3 4" d="M6 52H154"/><path d="M16 52L150 22M16 52L150 82M144 52L10 22M144 52L10 82"/><ellipse cx="80" cy="52" rx="19" ry="15"/><circle cx="16" cy="52" r="3.4"/><circle cx="144" cy="52" r="3.4"/></svg><small>1983</small><b>两灯连线穿过形状</b><span>两盏灯就够。</span></li>
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path d="M18 92L104 14M18 92L132 30M142 92L56 14M142 92L28 30M80 12L62 92M80 12L98 92"/><ellipse cx="80" cy="50" rx="19" ry="15"/><circle cx="18" cy="92" r="3.4"/><circle cx="142" cy="92" r="3.4"/><circle cx="80" cy="12" r="3.4"/></svg><small>1986</small><b>三盏灯，不在一条直线上</b><span>一定够。</span></li>
  <li><svg viewBox="0 0 160 104" aria-hidden="true"><path stroke-dasharray="3 4" d="M6 90H154"/><path d="M22 90L100 8M22 90L126 14M138 90L60 8M138 90L34 14"/><path class="a" d="M69 57C62 47 68 30 82 25C94 22 99 32 95 45C91 58 78 66 69 57Z"/><path class="b" d="M75 65C67 55 71 33 82 21C92 15 97 24 92 41C89 53 82 70 75 65Z"/><circle cx="22" cy="90" r="3.4"/><circle cx="138" cy="90" r="3.4"/></svg><small>2026 年前未解</small><b>两灯连线碰不到形状</b><span>两盏灯够吗？</span></li>
</ol>

2002 年，学生 David Fithian 写道，在最后这种情形里，“还不知道有没有任何一个凸体能被唯一确定”。卡拉布里亚大学的一篇[论文](https://lisa.unical.it/server/api/core/bitstreams/65d30afb-dd49-406f-97e7-f1cc0763803a/content)说它是“几何断层成像这一领域里最主要的未解问题”。在加德纳写的那本专著里，它是问题 5.1。

## 同时开跑的八次 {#eight-tries-at-once}

2026 年 11 月 12 日，腾讯把问题 5.1 交给自家的开放权重模型 Hy4，同时跑了八次，八次都在十七分钟之内开始。提示词里写着：“部分进展不算数。请尽你所能，取得突破。”[运行记录是公开的](https://github.com/Tencent-Hunyuan/Hyra-results/releases/tag/hym140-hy4-trajectories)，我们可以看着它想。

<ol class="xr-runs">
  <li class="won"><span>第 1 次</span><i>解出，3 小时 58 分</i><u style="--s:0.0;--w:60.8"></u></li>
  <li><span>第 2 次</span><i>放弃，2 小时 9 分</i><u style="--s:0.8;--w:32.8"></u></li>
  <li><span>第 3 次</span><i>放弃，2 小时 35 分</i><u style="--s:1.9;--w:39.5"></u></li>
  <li><span>第 4 次</span><i>放弃，2 小时 39 分</i><u style="--s:2.3;--w:40.5"></u></li>
  <li><span>第 5 次</span><i>放弃，3 小时 45 分</i><u style="--s:3.1;--w:57.4"></u></li>
  <li><span>第 6 次</span><i>放弃，3 小时 16 分</i><u style="--s:3.4;--w:50.0"></u></li>
  <li class="near"><span>第 7 次</span><i>只差一步，6 小时 16 分</i><u style="--s:3.7;--w:95.8"></u></li>
  <li><span>第 8 次</span><i>放弃，2 小时 17 分</i><u style="--s:4.1;--w:35.0"></u></li>
</ol>

七次放弃了，而且照实说了。第 2 次写道，完整的解答“没法靠引用一个现成的定理老老实实地给出来”。第 1 次把问题倒了过来：别从一个形状出发，去问它允许怎样滑动；先选好两种滑动，一盏灯一种，再去找一个两边都合适的形状。

“合适”是这个意思。把橙色形状沿灯 1 的光线滑动，得到一个蓝色形状，X 光片 1 不变。把橙色形状沿灯 2 的光线滑动，得到一个蓝色形状，X 光片 2 不变。如果两次滑动落在同一个蓝色形状上，你就赢了。换句话说：沿灯 1 出去，再沿灯 2 回来，橙色形状必须正好回到原处。那就盯住一个点，让它一趟又一趟地走这条来回路。

<figure class="fig wide quiet xr" id="xr-bounce">
  <div class="xr-body"></div>
  <figcaption>一个点，先被第一次滑动送出去，再靠撤回第二次滑动送回来。点一下任意位置，就从那里再放一个。两种滑动就是证明里用的那两种，滑块改变第二种的强度。</figcaption>
</figure>

这是我最喜欢的一段。<a class="act" href="#xr-bounce" data-go='{"d":0.5,"one":1}'>放下一个点</a>，别管它。它停不下来，也不会跑掉。橙色的落点画出一条闭合的轮廓，蓝色的落点画出另一条，正是蛋形和水滴形。

它为什么不会越转越往里，或者越转越往外？想象一副扑克牌。从侧面一推，整副牌斜了，可每张牌的大小没变。每次滑动就是这样一推，面积不变，只要你把靠近灯的面积算得更值钱一些。所以走一个来回，一小片点既不会缩小也不会胀大，没有什么把我们的点往里拉，也没有什么把它往外推。它就一直绕下去。

不是随便两种滑动都会这样。<a class="act" href="#xr-bounce" data-go='{"d":-0.3}'>把第二种滑动反过来</a>，所有点都飞走了，法尔科内的工具对付的就是这种运动。第 1 次运行先试了<a class="act" href="#xr-bounce" data-go='{"d":2}'>强度 2</a>，中心附近每一轮正好转四分之一圈，它退了回来。<a class="act" href="#xr-bounce" data-go='{"d":1}'>强度 1</a> 正好是六分之一圈。最后它选了<a class="act" href="#xr-bounce" data-go='{"d":0.5}'>二分之一</a>，这时中心附近的每一轮，永远不会正好是几分之几圈。

## 两次空欢喜 {#two-false-dawns}

一圈点还不是一个形状。能不能跳过这个环？靠近中心，环看上去像<a class="act" href="#xr-landing" data-go='{"from":"ellipse"}'>椭圆</a>，我就拿真的椭圆试了试。在这个大小下，它差了 16%。<a class="act" href="#xr-landing" data-go='{"from":"ellipse","r":0.03}'>把它缩小</a>，误差也跟着缩小，但永远到不了零。

第 1 次运行更早就想过跳过这个环，用的是它自己的办法：让点一直落下去，再用一根绷紧的带子把所有落点围起来。走一个来回，落点只会变成别的落点，那带子应该不动吧。“这太妙了，”它在草稿里写道。过了一会儿它又收回了这句话。拿<a class="act" href="#xr-landing" data-go='{"from":"nine"}'>九个特别的落点</a>一试就明白，它们只在彼此之间换位。钉子没有问题，可是滑动会把钉子之间绷直的带子弄弯，X 光片 2 就看出来了。

<figure class="fig wide quiet xr" id="xr-landing">
  <div class="xr-body"></div>
  <figcaption>近看：橙色形状沿一盏灯的光线滑动，变成蓝色形状。带底色的月牙只属于其中一个。拖动蓝色把手，可以来回看。</figcaption>
</figure>

三个里面，只有<a class="act" href="#xr-landing" data-go='{"from":"ring","way":1}'>环本身</a>行得通。留意路上的 X 光片 2：它先走样，走到一半时偏得最多，然后一点点回来，到终点正好复原。再走<a class="act" href="#xr-landing" data-go='{"from":"ring","way":2}'>另一条路</a>。这次晃动的是 X 光片 1，而你到达的是同一个水滴。

## 为什么环真的在那里 {#why-the-ring-is-really-there}

屏幕上的点之间可能藏着小缝。要证明，就得有一条闭合曲线，正好映到它自己身上。这时，一个老定理登场了。

<figure class="fig wide quiet xr" id="xr-rhythm">
  <div class="xr-body"></div>
  <figcaption>一边是一个点的落点，换了一种看法，让最小的环看起来是圆的。曲线是每一轮转过多少，直接从轨道上量出来，可以拖动上面的把手。虚线是用 81/35 这个数作的初步估计，下文会讲。断开的环到处都有，只是大多数缺口细得看不见。</figcaption>
</figure>

每一轮，点都会转过一圈的一小部分。靠近中心时是 0.1150 圈，越往外越小。到了平均<a class="act" href="#xr-rhythm" data-go='{"r":0.0845}'>正好九分之一圈</a>的地方，每第九个落点就回到同一小块地方。它在那里受到的小小推力每次都差不多，越加越大，环就断成了九座小岛。<a class="act" href="#xr-rhythm" data-go='{"r":0.06}'>再往里一点</a>，或者<a class="act" href="#xr-rhythm" data-go='{"r":0.12}'>再往外一点</a>，第九个落点会慢慢走遍一整圈，推力互相抵消，环就保住了。<a class="act" href="#xr-rhythm" data-go='{"r":0.134}'>继续往外</a>，会碰上 2/19，断成十九座小岛。

1954 年，安德烈·柯尔莫哥洛夫在[一篇四页的短文](https://arxiv.org/pdf/2402.00178)里宣布了这件事，弗拉基米尔·阿诺尔德和于尔根·莫泽在之后的十年里把它做完整。人们用三人的首字母叫它 KAM 定理。靠近中心时，走一个来回差不多就是转一个角度，外加一点点误差，越靠近中心，误差越小。KAM 定理说：如果一个环的转动数离所有简单分数都足够远，它就经得起这样的误差，只是稍微弯一点。前提是转动的快慢确实随环而变。第 1 次运行算出了它变得多快，得到 81/35。只要不是零，什么数都行。

剩下的很短。这样的环要多小有多小，越小越像椭圆，而椭圆没有凹陷。所以环足够小时，两个形状都是凸的，两张 X 光片都一致，而形状不同。两样材料都不新。旧证明用的工具，对付的是冲进来又飞出去的点；这种情形需要的工具，对付的是永远绕圈的点。第 1 次运行自己也纳闷：“如果用 KAM 就能构造出不唯一的例子，为什么这问题还没解决？”

第 7 次运行也值得一提。它干得最久，写出了基本相同的一套机器，还证明了这样两个形状的不同之处必须首尾相接，配成闭合的循环。它停在了最后一步：“我没能用凸的 K、L 实现一个有限循环，同时保住两份完整的 X 光记录。”<a class="act" href="#xr-landing" data-go='{"from":"ring","t":1}'>看看叠在一起的蛋形和水滴</a>：四个月牙，两个橙色，两个蓝色。这就是一个长度为四的循环，它允许的最简单的那种。

## 第三盏灯 {#a-third-lamp}

四天后，腾讯的另一个系统 HyProver 给出了[一个更广的版本](https://github.com/Tencent-Hunyuan/Hyra-results/tree/main/AI4Science/Results%20of%20benchmark%20HYM140/13%20more%20open%20mathematical%20problems%20solved%20by%20HyProve/HYM034)。它声称，无论两盏灯放在哪里，总有一对能骗过它们的形状，就在两灯连线的一侧，二维和更高的维度都成立。

从平面到立体只差一小步。给这一对平面形状都加上厚度，离两灯连线越远就越厚，像一个楔子。从任何一盏灯发出的光线，始终待在楔子的同一个斜切面里，而每个切面上又是那一对平面形状，两者被拉伸了同样的倍数。所以两个不同的立体，也会留下同样两张 X 光片。

真正能收场的，是再加一盏灯。

<figure class="fig wide quiet xr" id="xr-third">
  <div class="xr-body"></div>
  <figcaption>还是那个蛋形和水滴形，外加一盏可以随意拖动的灯 3。两条线之间的灰色，就是让这一对露馅的地方。</figcaption>
</figure>

<a class="act" href="#xr-third" data-go='{"at":[0.5,0.2]}'>在两灯之间放上第三盏灯</a>，这一对马上露馅。<a class="act" href="#xr-third" data-go='{"at":[0.06,0.03]}'>把它挪到灯 1 旁边</a>，它看出来的就少多了。<a class="act" href="#xr-third" data-go='{"map":1}'>一次试遍所有位置</a>，就能看到站在哪里才划算：离已有的灯远一些。灯 2 附近有一大片地方，第三盏灯在那里几乎看不出什么；但只有正好和灯 1 或灯 2 重合，它才什么也看不出来。

## 谁检查过 {#who-has-checked-it}

先是机器。另一个 AI 模型 GPT-6 Astra 给八份答案打了分。对第 1 次运行，它用精确分数重新算出 81/35，接受了证明，并指出四处小毛病，发表的版本已经改正。

12 月 1 日，腾讯[公布了结果](https://github.com/Tencent-Hunyuan/Hyra-results)。这是归在 Hy4 名下的 52 个问题之一，另有 13 个归在 HyProver 名下。证明旁边还有一个 Lean 版本，约 19,500 行。Lean 是一种逐行检查证明的程序。它最后的命题写得没有问题。我没有运行过它，也没有找到别人运行过的报告。

再说人。这里我能说的就少了。腾讯[说](https://www.heise.de/en/news/Tencent-says-its-open-AI-model-solved-52-math-problems-11553800.html)专家也审阅过结果，但我没有找到这一题的审阅人名字。德国新闻网站 Heise 写道，“全面的独立确认仍然缺乏”。它还转述了腾讯自己的统计：在这次测试里，Hy4 自称完整的证明中，有 9.5% 存在错误或漏洞。这不是说这份证明有问题，但值得知道。加德纳一直在为他的书写[更新说明](https://faculty.gardner.wwu.edu/Update%20Version%203_0.pdf)。九月那一版说到“2026 年的一次相变，随着 AI 的广泛使用，数学进入了一个不同的时代”，还提到腾讯的 Kaiwen Yang 寄给他的、关于其他问题的初步解答。那一版早于这个结果，之后我没有看到他的评论。

还有很多想知道的。证明说，只要足够小，这样的一对就存在，却没有说要多小。也没有人说得出哪些形状有替身，这种事是罕见还是平常。书里同一章的问题 5.2 也讲两个 X 光源，在那一版更新里仍未解决。学生们算出的数字指向更多的替身，但加德纳写道，八月里用 ChatGPT 做的一次探究“多少动摇了我认为反例确实存在的看法”。箱子还在那里。<a class="act" href="#xr-crate" data-go='{"shoot":1}'>再猜一次吧</a>。关于它的一切你都知道了，但这帮不上忙。

<details class="methods" markdown="1">
<summary>备查</summary>

**命题。** 存在两个不同的点和两个不同的平面凸体，两点所在的整条直线都碰不到这两个凸体，而它们在这两点的定向 X 光在每个方向上都相同。一点处的定向 X 光，对从该点出发的每条射线，给出射线在物体内的长度。这是一个存在性结果。它不否定连线穿过物体的两盏灯，不否定三盏灯，也和医院的 CT 无关，后者从很多角度测量变化的密度。

**机器。** 把灯放在 $$(0,0)$$ 和 $$(1,0)$$。令 $$s=x/y$$、$$q=y$$，第一种滑动是 $$V(s,q)=(s,\,q-s)$$。令 $$z=(x-1)/y$$，第二种是 $$H(z,q)=(z,\,q+\tfrac12(z+1))$$。如果 $$T=H^{-1}V$$ 把一个物体映到它自己，那就是我们要的物体。两种滑动都保持 $$ds\,dq$$，也就是按 $$1/y$$ 加权的面积，所以四个月牙的加权面积相等，普通面积并不相等。在不动点 $$(0,1)$$，$$T$$ 的导数行列式为 1，迹为 $$3/2$$，是一个转角 $$\arccos(3/4)$$ 的旋转，约 41.4°。旋钮上强度为 $$D$$ 时，迹是 $$2-D$$。在保面积坐标 $$\zeta$$ 里，转角的变化是 $$\tfrac{81}{35}\lvert\zeta\rvert^2$$。证明用莫泽定理得到不变曲线，用贝克关于对数线性型的定理得到所需的转动数。

**图。** 图里是算出来的曲线，不是经过认证的例子。环由一个点的 6,000 个落点连成；在静止时显示的大小下，两张 X 光片的差别小于 1/100,000。定理没有说这些大小一定成立。我把平面斜拉并压扁了，$$(x,y)\mapsto(x+y/2,\,0.56\,y)$$，好让形状站在两盏灯中间；线性映射在每条光线上把两个形状拉伸同样的倍数。相差的比例，是两张 X 光片的总差别除以总读数。大小滑块跳过了九座小岛的那一段，那里没有环可用。那九颗钉子是一个走九轮就回到原处的点。第 1 次运行想围住的是无穷多个落点；在完好的环上，那条带子就是环本身。最后一张图里的点，是用前面那一对平面形状，把灯 3 放在大约 440 个位置上逐一算出来的。沃尔契奇的定理管的是不在另外两灯连线上的第三盏灯；站在连线上的情形，我只展示了它能分清这一对。

**运行记录的引文** 出自机器的草稿和最终报告，有删节，这里是我的翻译；第 7 次运行里的公式我写成了普通文字。运行的编号不代表完成的先后：第 1 次完成时，已有六次停下，第 7 次还在继续。

**来源。** 我没能打开哈默的原文、法尔科内的论文、加德纳 1983 年和沃尔契奇的论文，以及加德纳的书。哈默的话引自加德纳和 Kiderlen 的论文，1983 年和 1986 年的结果引自 Fithian 的报告。关于法尔科内方法的说法，依据是他的论文标题和 Marina Dicosta 的论文。
</details>
