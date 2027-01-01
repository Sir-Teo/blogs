---
layout: post
title: "预测圣诞节的五场 NBA 比赛"
summary: "库里投进六个三分还输球，常见吗？每场比赛模拟 3,000 次，也来试试你自己的问题。"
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

库里投进六个三分，勇士还会输吗？五支被看好的球队全赢，能有多大把握？圣诞节吃饭的时候，我就想聊这些问题。

明天 NBA 连打五场，从纽约的中午一直打到后半夜。我把整张赛程交给了自己写的预测程序 StatsEye。让它把圣诞节过上几千遍，就能看看这些事有多常见。

12 月 24 日晚上，十支球队都交了伤病报告，最大的消息是卢卡·东契奇缺阵。我用那一刻的信息做了最后一次预测。明早不管传来什么消息，这里的数字都不再改。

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

球员能拿多少分和球队能不能赢，二者是有关联的。所以想知道“他能不能拿 30 分*又*赢球”，把两个概率乘起来就不对了。StatsEye 逐回合模拟比赛，把换人和每个人的数据都记下来。每组对阵取 3,000 场模拟，浏览器会数出这两件事在同一场发生了多少次。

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

拿掉<a class="act" href="#xm-what" data-game="NYK" data-p="1641705">文班亚马</a>，尼克斯的胜率就从 42% 跳到 58%。这是五场里最大的变化。

真正有悬念的是<a class="act" href="#xm-what" data-game="GSW" data-p="201939">库里</a>，他的手肘还在疼。他打，勇士的模拟胜率是 46%，他不打就只剩 31%。<a class="act" href="#xm-what" data-game="MIN" data-p="1628983">吉尔杰斯-亚历山大</a>或<a class="act" href="#xm-what" data-game="GSW" data-p="203999">约基奇</a>缺阵，各自球队的胜率都会掉约 14 个百分点。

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
  <figcaption>StatsEye 给出 70% 胜率的那些球队，实际赢了多少场？点落在虚线上，说明预测和实际胜率相同。点越大，包含的比赛越多。细线表示随机波动的范围。</figcaption>
</figure>

这个赛季打了 452 场，StatsEye 猜中了 306 场胜负，终盘猜中了 299 场。只多猜中七场，我不敢说模型就更准。

往前四个赛季，有三个赛季是终盘猜中的场次更多。要比分差，五个赛季都是终盘更接近实际结果。再说，那四个赛季我还用来选过参数。只有本赛季才算拿新比赛做检验。

它有弱点。本赛季主队只赢了一半，它却太看好主队。它预计的胶着比赛比实际多，两双和三双又比实际少。另外，70% 的概率意味着十次里本来就该错三次。

第一版模拟里，29% 的比赛分差至少有 20 分，真实比赛里只有 19%。球星的得分也总是偏低。我把上场时间加起来一看，才发现分给替补的时间多得一场比赛都装不下了。

两处都改好以后，我才跑圣诞节的预测。球员的得分每晚会上下波动多少，我用截至十一月底的比赛调好这个参数，再用十二月的比赛检验。

## 它和市场的分歧 {#where-it-disagrees-with-the-market}

<figure class="fig wide quiet xm" id="xm-market" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>每个点都在比较双方对同一件事的判断，比如某位球员能否拿到至少 20 分或 30 分。选中一名球员，他的点就会连起来。点在斜线上方，说明 StatsEye 比市场更看好他。点在下方则相反。</figcaption>
</figure>

五场比赛里有四场，StatsEye 和市场对谁会赢看法差不多。例外是湖人这场。东契奇缺阵，市场觉得双方五五开，StatsEye 仍然给了湖人 59% 的胜算。

说到球员能得多少分，分歧就大了。市场更看好大多数球星，尤其是库里、吉尔杰斯-亚历山大和扬尼斯·阿德托昆博。库里这一项，差距主要来自他可能缺阵。

StatsEye 平时也会低估球星吗？这赛季，它有 144 次预测一名球员能拿到至少 26 分。这些预测平均是 29.2 分，球员实际拿到了 29.9 分。这个偏差太小，解释不了眼前的分歧。也许市场知道些 StatsEye 不知道的消息。明天就见分晓。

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
