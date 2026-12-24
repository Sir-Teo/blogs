---
layout: post
title: "预测圣诞节的五场 NBA 比赛"
description: >-
  2026 年 12 月 25 日五场 NBA 比赛的胜负、比分、球星表现和各种意外，全部由我的引擎 StatsEye 给出。每场还有 3,000 次模拟，可以随便提问。
image: /assets/social/forecasting-five-games-on-christmas-day.png
date: 2026-12-24 12:00:00 -0500
series: basketball
tags: [NBA, basketball, forecasting, Christmas, statistics]
excerpt: >-
  我的预测引擎 StatsEye 把圣诞节的五场比赛各打了几千遍。选一场比赛，问它一个你自己的问题，拿掉一位球星，再看看开赛前该信它几分。
styles:
  - /assets/css/nba-christmas.css
scripts:
  - /assets/js/nba-christmas.js
---

明天 NBA 连打五场，从纽约的中午一直打到后半夜。我有一个叫 StatsEye 的引擎，它把赛前知道的事变成概率。今晚我把一整天都交给它：谁赢，赢几分，谁得分，还有饭桌上大家会争的那些怪事。

这一版是 12 月 24 日中午跑的，那时大部分伤病消息还没出来。等各队报告了伤病，我会再跑一次，之后就不再改动。

## 五场比赛 {#the-five-games}

<figure class="fig wide xm" id="xm-slate" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}" style="--reserve: 900px; --reserve-narrow: 1300px">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>点一场比赛就能展开。每条横条上的黑线，是我运行预测时预测市场给出的位置。下面的柱子表示每种分差有多大可能。</figcaption>
</figure>

波士顿是全天最稳的一边：<a class="act" href="#xm-slate" data-game="BOS">凯尔特人赢热火</a>的概率是 72%。湖人和森林狼在主场占优。<a class="act" href="#xm-slate" data-game="NYK">马刺在纽约</a>也占优，但只有 58%。<a class="act" href="#xm-slate" data-game="GSW">最后一场</a>就是抛硬币。“占优”在这里是个很弱的词。平均来说，一场比赛的分差会偏离预期约 11 分，这几场里也有将近三分之一会以五分以内的分差结束。

纽约最输不起。赢了圣安东尼奥，打进季后赛的概率升到约 64%；输了，就是 53%。

预测一场比赛时，StatsEye 从不看这场的盘口。它学过已经打完的比赛的盘口，因为那是判断球队真实强弱的好线索。图上画出市场对这五场的看法，只是为了让你比较。

## 谁会做什么 {#who-does-what}

<figure class="fig wide xm" id="xm-players" style="--reserve: 700px; --reserve-narrow: 760px" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>圆点是球员的平均值，色带是五次里有四次会落进的范围，两者都假设他出场。“30+”和“全场最高”已经算进了不出场的可能。</figcaption>
</figure>

平均分最高的是卢卡·东契奇，<a class="act" href="#xm-players" data-game="LAL" data-stat="pts">约 32 分</a>，前提是他能打。周三的比赛他大腿挫伤，提前离场。勒布朗·詹姆斯因为背痛缺席了上一场；如果出战，这是他离开湖人后第一次对阵老东家。看<a class="act" href="#xm-players" data-game="NYK" data-stat="reb">篮板</a>，中午那场有卡尔-安东尼·唐斯和维克托·文班亚马同场。看<a class="act" href="#xm-players" data-game="GSW" data-stat="ast">助攻</a>，就看尼古拉·约基奇，他也是全天最可能拿到三双的人。

留意那些色带有多宽。平均 30 分，意味着平常的一晚从 18 分到 42 分都有可能。只给你一个数字的预测，把这件事藏了起来。

## 问它一个问题 {#ask-it-something}

每个球员一个概率，回答不了大多数人真正想问的事。“他会得到 30 分*并且*赢球吗？”需要两件事同时发生，而它们互相牵连。所以 StatsEye 一个回合一个回合地打完整场比赛，有换人，数据也对得上。下面是每场对阵的 3,000 次模拟，由你的浏览器来数。

<figure class="fig wide xm" id="xm-ask" style="--reserve: 520px; --reserve-narrow: 640px" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每个点是一场模拟比赛，这里画了 3,000 场里的 500 场。深色的满足你的全部条件。只有 3,000 场，接近 50% 的概率光因为数数就可能偏差约 2 个百分点。</figcaption>
</figure>

可以从这些开始：

- <a class="act" href="#xm-ask" data-game="NYK" data-q='[{"k": "win", "v": "SAS"}, {"k": "player", "p": "1641705", "s": "pts", "n": 30}]'>文班亚马得到 30 分，而且马刺赢球</a>
- <a class="act" href="#xm-ask" data-game="NYK" data-q='[{"k": "player", "p": "1641705", "s": "pts", "n": 30}, {"k": "player", "p": "1628973", "s": "pts", "n": 30}]'>文班亚马和布伦森都得到 30 分</a>
- <a class="act" href="#xm-ask" data-game="LAL" data-q='[{"k": "player", "p": "1629029", "s": "pts", "n": 20}, {"k": "player", "p": "2544", "s": "pts", "n": 20}, {"k": "margin", "d": "<", "n": 5}]'>东契奇和詹姆斯都得到 20 分，而且分差不超过五分</a>
- <a class="act" href="#xm-ask" data-game="GSW" data-q='[{"k": "player", "p": "203999", "s": "pts", "n": 10}, {"k": "player", "p": "203999", "s": "reb", "n": 10}, {"k": "player", "p": "203999", "s": "ast", "n": 10}]'>约基奇拿到三双</a>
- <a class="act" href="#xm-ask" data-game="GSW" data-q='[{"k": "player", "p": "201939", "s": "fg3", "n": 6}, {"k": "win", "v": "DEN"}]'>库里投进六个三分，勇士还是输了</a>
- <a class="act" href="#xm-ask" data-game="MIN" data-q='[{"k": "player", "p": "1628983", "s": "pts", "n": 35}, {"k": "win", "v": "MIN"}]'>吉尔杰斯-亚历山大得到 35 分，雷霆输球</a>

## 出战还是缺阵 {#in-or-out}

<figure class="fig wide xm" id="xm-what" style="--reserve: 480px; --reserve-narrow: 700px" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>一名球员出战（实心）和缺阵（空心）时，主队的获胜概率。名字下面是他缺阵时预计多得分最多的队友。</figcaption>
</figure>

明天在场上的人里，<a class="act" href="#xm-what" data-game="NYK">文班亚马</a>对比赛的影响最大：没有他，尼克斯的胜率从 42% 升到 58%。<a class="act" href="#xm-what" data-game="GSW">库里</a>和<a class="act" href="#xm-what" data-game="MIN">吉尔杰斯-亚历山大</a>各值 15 个百分点。东契奇值 12 个，所以他的大腿才这么要紧。

有几个结果看着是反的。StatsEye 觉得掘金没有贾马尔·穆雷反而好一点点，我不信。它靠技术统计和球员在场时球队的表现来判断一个人，而对某些球员来说，这个依据噪声很大。

## 把一整天放在一起 {#the-whole-day-at-once}

<figure class="fig wide xm" id="xm-day" style="--reserve: 620px; --reserve-narrow: 1000px" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>上面是模拟出来的一个圣诞节，下面是所有模拟合起来的概率。按一下按钮，换一天。</figcaption>
</figure>

五个热门加起来大约会赢三场。五场全赢的日子十天里只有一天，所以饭桌上如果有人全部猜中，那是有眼光，也是有运气。至少出现一场加时的概率约为四分之一，至少出现一个三双也差不多。

## 该信它几分 {#how-far-to-trust-it}

在问明天之前，我把同一套做法在本赛季已经打完的比赛上跑了一遍，一场接一场，只给它开赛前半小时公开的信息。

<figure class="fig wide xm" id="xm-record" style="--reserve: 900px; --reserve-narrow: 1200px" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>左图：点落在虚线上，说明概率给得准；点越大，场次越多，细线是运气会带来的误差。右边是模拟比赛说的和实际发生的。下面的表把它的误差和开赛前最后一次盘口作比较。</figcaption>
</figure>

它离盘口很近，通常稍微落后。本赛季 452 场，它猜中 306 场胜负，开赛前最后一次盘口猜中 299 场。这多半是运气：再往前四个赛季，盘口有三个赛季猜得更多；而五个赛季里，盘口的分差每一次都更接近结果。它的设置也是用那四个赛季挑出来的，所以只有本赛季这一行算干净的检验。

它有弱点。本赛季主队只赢了一半，它却太看好主队。它预计的胶着比赛比实际多，两双和三双又比实际少。另外，70% 的概率意味着十次里本来就该错三次。

这一页的第一版更差。模拟比赛打得太离谱：29% 以 20 分以上的分差结束，而真实比赛只有 19%。球星的得分也偏低，因为替补的时间加起来超过了一场比赛的总时间。这两处我都在跑圣诞节之前改好了。唯一需要调的设置，是球员每晚的起伏有多大，它用 11 月底之前的比赛来定，再用 12 月的比赛来验证。

## 它和市场的分歧 {#where-it-disagrees-with-the-market}

<figure class="fig wide xm" id="xm-market" style="--reserve: 620px; --reserve-narrow: 1000px" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每个点是一名球员得到某个分数，比如 20 分或 30 分。在线上方，说明 StatsEye 认为可能性比预测市场大；在下方则相反。</figcaption>
</figure>

比赛胜负上，两边大体一致。球星上不是：市场几乎对每个球星都期待更高，差得最多的是约基奇、东契奇、吉尔杰斯-亚历山大和库里。我查过 StatsEye 是不是单纯低估球星。本赛季它预计 26 分以上的情况有 144 次，平均说 29.2 分，他们实际得到 29.9 分。偏差很小，解释不了这个差距。关于这几场比赛，市场也许知道 StatsEye 不知道的事。明天就见分晓。

这里没有任何投注建议。一个落后于盘口的模型，没有什么可以卖给你。

<details class="xm-notes" markdown="1">
<summary>它是怎么做出来的</summary>

**胜负和分差**来自一个滤波器，它给每支球队和每名球员记一个实力值，每场赛后更新。它看过 2021 年 10 月以来的全部常规赛，约 6,600 场，还会用到预计谁上场、主场和休息天数。**总分**来自同一类滤波器。

**球员**数据来自一个线性模型，用本赛季之前的五个赛季训练，依据是近期的上场时间、得分、休息和伤病报告。它给出出场概率和各项平均值。

**完整比赛**来自一个模拟器，每场对阵打 65,536 遍。我给这些比赛加权，让分差和总分的分布与第一个模型说的完全一致，再留下 3,000 场放在这一页。球员每晚的起伏约为 15%。打平后进入加时的机会是原始模拟器的两倍，结果接近此前四个赛季真实比赛的 5.1%。

**季后赛和夺冠概率**来自把赛季剩下的比赛打 4,000 遍。这一部分用自己更简单的单场估计，所以和上面的胜率不会完全一致。

**伤病** 信息优先用联盟的官方报告。我在 12 月 24 日美东时间 12:56 运行时，十支球队都还没有提交，所以名单来自 ESPN。确定缺阵的球员不算在内。上一场缺阵、这一场还没有消息的球员，按过去五个赛季同样处境的人复出的比例来算：缺一场后是 45%，缺两场后是 23%，再往后更低。

**它不知道的事：**多特·迪温琴佐可能在森林狼打 4 月以来的第一场比赛。球队预测里给了他最多 16 分钟，球员表里没有他。具体防守人之间的对位、行程安排，以及上面那个时间之后的消息，这里都不知道。

**数据：**比赛数据、赛程、伤病报告和过往盘口来自 Bill Mill 公开的 NBA 数据库，截至 12 月 23 日。市场价格来自 Kalshi，盘口来自 ESPN 上的 DraftKings，都在发布前读取，预测从不使用它们。脚本在本博客的[仓库](https://github.com/Sir-Teo/blogs/tree/main/_tools/nba-christmas)里。

</details>
