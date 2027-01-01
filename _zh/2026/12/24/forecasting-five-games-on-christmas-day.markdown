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
  - /assets/css/quiet.css
  - /assets/css/nba-christmas.css
scripts:
  - /assets/js/nba-christmas.js
---

明天 NBA 连打五场，从纽约的中午一直打到后半夜。我有一个叫 StatsEye 的引擎，它把赛前知道的事变成概率。今晚我把一整天都交给它：谁赢，赢几分，谁得分，还有饭桌上大家会争的那些怪事。

这是最后一版，12 月 24 日晚上跑的，十支球队都已经报告了伤病。最大的消息是卢卡·东契奇不打。从现在起不再改动，不管明天早上还有什么消息。

## 五场比赛 {#the-five-games}

<figure class="fig wide quiet xm" id="xm-slate" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每个点是一场模拟比赛，按谁赢、赢几分排开。指着一个点就能看那一场，也可以用手指横着划过去。两条线分别是 StatsEye 的预期，和我运行时的盘口。分差超过 40 分的都堆在两端。</figcaption>
</figure>

波士顿是全天最稳的一边：<a class="act" href="#xm-slate" data-game="BOS">凯尔特人赢热火</a>的概率是 73%。森林狼在主场占优，<a class="act" href="#xm-slate" data-game="LAL">湖人</a>也是，不过少了东契奇，胜率从 69% 掉到了 59%。<a class="act" href="#xm-slate" data-game="NYK">马刺在纽约</a>占优，有 58%。<a class="act" href="#xm-slate" data-game="GSW">最后一场</a>中午还像抛硬币，现在斯蒂芬·库里可能打不了，掘金有 61%。“占优”在这里是个很弱的词。平均来说，一场比赛的分差会偏离预期约 11 分，这几场里也有将近三分之一会以五分以内的分差结束。

纽约最输不起。赢了圣安东尼奥，打进季后赛的概率升到约 64%；输了，就是 53%。

预测一场比赛时，StatsEye 从不看这场的盘口。它学过已经打完的比赛的盘口，因为那是判断球队真实强弱的好线索。图上画出市场对这五场的看法，只是为了让你比较。

## 谁会做什么 {#who-does-what}

<figure class="fig wide quiet xm" id="xm-players" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>左右拖动这条线。一个点是一百场里的一场，从这名球员的 3,000 场里均匀抽出；他没有出场的比赛不画点。点下面的短竖线是他的平均值，灰色的带子是五次里有四次会落进的范围，两者都假设他出场。百分比已经算进了不出场的可能。</figcaption>
</figure>

平均分最高的是维克托·文班亚马，<a class="act" href="#xm-players" data-game="NYK" data-stat="pts">约 29 分</a>。本来该是东契奇，但他周三大腿挫伤，湖人现在要靠<a class="act" href="#xm-players" data-game="LAL" data-stat="pts">奥斯汀·里夫斯</a>。勒布朗·詹姆斯因为背痛缺席了上一场，这一场列为“很可能出战”；如果上场，这是他离开湖人后第一次对阵老东家。看<a class="act" href="#xm-players" data-game="NYK" data-stat="reb">篮板</a>，中午那场有卡尔-安东尼·唐斯和文班亚马同场。看<a class="act" href="#xm-players" data-game="GSW" data-stat="ast">助攻</a>，就看尼古拉·约基奇，他也是全天最可能拿到三双的人。

留意那些灰色的带子有多宽。平均 30 分，意味着平常的一晚从 18 分到 42 分都有可能。只给你一个数字的预测，把这件事藏了起来。

## 问它一个问题 {#ask-it-something}

每个球员一个概率，回答不了大多数人真正想问的事。“他会得到 30 分*并且*赢球吗？”需要两件事同时发生，而它们互相牵连。所以 StatsEye 一个回合一个回合地打完整场比赛，有换人，数据也对得上。下面是每场对阵的 3,000 次模拟，由你的浏览器来数。

<figure class="fig wide quiet xm" id="xm-ask" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每个点是 3,000 场模拟里的一场。满足全部条件的会移到左边，变成蓝色，蓝色部分有多宽，概率就有多大。只有 3,000 场，接近 50% 的概率光因为数数就可能偏差约 2 个百分点。</figcaption>
</figure>

可以从这些开始。先猜，再看它怎么说：

- <a class="act" href="#xm-ask" data-guess data-game="NYK" data-q='[{"k": "win", "v": "SAS"}, {"k": "player", "p": "1641705", "s": "pts", "n": 30}]'>文班亚马得到 30 分，而且马刺赢球</a>
- <a class="act" href="#xm-ask" data-guess data-game="NYK" data-q='[{"k": "player", "p": "1641705", "s": "pts", "n": 30}, {"k": "player", "p": "1628973", "s": "pts", "n": 30}]'>文班亚马和布伦森都得到 30 分</a>
- <a class="act" href="#xm-ask" data-guess data-game="LAL" data-q='[{"k": "player", "p": "1630559", "s": "pts", "n": 20}, {"k": "player", "p": "2544", "s": "pts", "n": 20}, {"k": "margin", "d": "<", "n": 5}]'>里夫斯和詹姆斯都得到 20 分，而且分差不超过五分</a>
- <a class="act" href="#xm-ask" data-guess data-game="GSW" data-q='[{"k": "player", "p": "203999", "s": "pts", "n": 10}, {"k": "player", "p": "203999", "s": "reb", "n": 10}, {"k": "player", "p": "203999", "s": "ast", "n": 10}]'>约基奇拿到三双</a>
- <a class="act" href="#xm-ask" data-guess data-game="GSW" data-q='[{"k": "player", "p": "201939", "s": "fg3", "n": 6}, {"k": "win", "v": "DEN"}]'>库里投进六个三分，勇士还是输了</a>
- <a class="act" href="#xm-ask" data-guess data-game="MIN" data-q='[{"k": "player", "p": "1628983", "s": "pts", "n": 35}, {"k": "win", "v": "MIN"}]'>吉尔杰斯-亚历山大得到 35 分，雷霆输球</a>

## 出战还是缺阵 {#in-or-out}

<figure class="fig wide quiet xm" id="xm-what" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每一行是一名球员，点是他的球队有他和没有他时的胜率，变化最大的排在前面。选一行，可以看他不在时谁会多得分。一次只让一个人下场。</figcaption>
</figure>

明天在场上的人里，<a class="act" href="#xm-what" data-game="NYK" data-p="1641705">文班亚马</a>对比赛的影响最大：没有他，尼克斯的胜率从 42% 升到 58%。<a class="act" href="#xm-what" data-game="GSW" data-p="201939">库里</a>的影响差不多大，而偏偏是他手肘有伤，能不能打还不知道。有他，勇士的胜率是 46%；没有他，是 31%。<a class="act" href="#xm-what" data-game="MIN" data-p="1628983">吉尔杰斯-亚历山大</a>和<a class="act" href="#xm-what" data-game="GSW" data-p="203999">约基奇</a>各值约 14 个百分点。

有几个结果看着是反的。StatsEye 觉得勇士没有亚克塞尔·伦德博格反而好一点点，可他是队里得分最多的几个人之一。我不信。它靠技术统计和球员在场时球队的表现来判断一个人，而对某些球员来说，这个依据噪声很大。

## 把一整天放在一起 {#the-whole-day-at-once}

<figure class="fig wide quiet xm" id="xm-day" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每个点是模拟出来的一个圣诞节。指着一个点，就能看那天的五场结果。每堆下面的百分比来自 3,000 天。</figcaption>
</figure>

五个热门加起来大约会赢三场。五场全赢的日子十一天里只有一天，所以饭桌上如果有人全部猜中，那是有眼光，也是有运气。至少出现一场加时的概率约为四分之一，至少出现一个三双也差不多。

## 该信它几分 {#how-far-to-trust-it}

在问明天之前，我把同一套做法在本赛季已经打完的比赛上跑了一遍，一场接一场，只给它开赛前半小时公开的信息。

<figure class="fig wide quiet xm" id="xm-record" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>点落在虚线上，说明概率给得准。点越大，场次越多，细线是运气会带来的误差。下面的表格把它的误差和开赛前最后一次盘口作比较，也列出模拟比赛说的和实际发生的。</figcaption>
</figure>

它离盘口很近，通常稍微落后。本赛季 452 场，它猜中 306 场胜负，开赛前最后一次盘口猜中 299 场。这多半是运气：再往前四个赛季，盘口有三个赛季猜得更多；而五个赛季里，盘口的分差每一次都更接近结果。它的设置也是用那四个赛季挑出来的，所以只有本赛季这一行算干净的检验。

它有弱点。本赛季主队只赢了一半，它却太看好主队。它预计的胶着比赛比实际多，两双和三双又比实际少。另外，70% 的概率意味着十次里本来就该错三次。

这一页的第一版更差。模拟比赛打得太离谱：29% 以 20 分以上的分差结束，而真实比赛只有 19%。球星的得分也偏低，因为替补的时间加起来超过了一场比赛的总时间。这两处我都在跑圣诞节之前改好了。唯一需要调的设置，是球员每晚的起伏有多大，它用 11 月底之前的比赛来定，再用 12 月的比赛来验证。

## 它和市场的分歧 {#where-it-disagrees-with-the-market}

<figure class="fig wide quiet xm" id="xm-market" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每个点是一名球员得到某个分数，比如 20 分或 30 分；选一名球员，他的点会连起来。在线上方，说明 StatsEye 认为可能性比预测市场大；在下方则相反。</figcaption>
</figure>

五场里有四场，两边对胜负大体一致。第五场是湖人：没有东契奇，市场认为是五五开，StatsEye 仍然给湖人 59%。球星上分歧更大：市场对多数球星期待更高，差得最多的是库里、吉尔杰斯-亚历山大和扬尼斯·阿德托昆博。库里的差距，主要来自他可能不出场。我查过 StatsEye 是不是单纯低估球星。本赛季它预计 26 分以上的情况有 144 次，平均说 29.2 分，他们实际得到 29.9 分。偏差很小，解释不了这个差距。关于这几场比赛，市场也许知道 StatsEye 不知道的事。明天就见分晓。

这里没有任何投注建议。一个落后于盘口的模型，没有什么可以卖给你。

<details class="xm-notes" markdown="1">
<summary>它是怎么做出来的</summary>

**胜负和分差**来自一个滤波器，它给每支球队和每名球员记一个实力值，每场赛后更新。它看过 2021 年 10 月以来的全部常规赛，约 6,600 场，还会用到预计谁上场、主场和休息天数。**总分**来自同一类滤波器。

**球员**数据来自一个线性模型，用本赛季之前的五个赛季训练，依据是近期的上场时间、得分、休息和伤病报告。它给出出场概率和各项平均值。

**完整比赛**来自一个模拟器，每场对阵打 65,536 遍。我给这些比赛加权，让分差和总分的分布与第一个模型说的完全一致，再留下 3,000 场放在这一页。球员每晚的起伏约为 15%。打平后进入加时的机会是原始模拟器的两倍，结果接近此前四个赛季真实比赛的 5.1%。

**季后赛和夺冠概率**来自把赛季剩下的比赛打 4,000 遍。这一部分用自己更简单的单场估计，所以和上面的胜率不会完全一致。

**伤病**信息来自联盟的官方报告，用的是 12 月 24 日美东时间晚上 8:15 那一版，十支球队都已经提交。确定缺阵的球员不算在内。列为“出战成疑”的球员，比如库里和乔纳森·库明加，按 57% 的出场概率算，大致等于过去五个赛季里同样标注的球员最后上场的比例。

**它不知道的事：**唐特·迪文琴佐在森林狼列为“出战成疑”，如果上场，就是他 4 月以来的第一场比赛。球队预测里给了他最多 16 分钟，球员表里没有他。具体防守人之间的对位、行程安排，以及上面那个时间之后的消息，这里都不知道。

**数据：**比赛数据、赛程、伤病报告和过往盘口来自 Bill Mill 公开的 NBA 数据库，截至 12 月 23 日。市场价格来自 Kalshi，盘口来自 ESPN 上的 DraftKings，都在发布前读取，预测从不使用它们。脚本在本博客的[仓库](https://github.com/Sir-Teo/blogs/tree/main/_tools/nba-christmas)里。

</details>
