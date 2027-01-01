---
layout: post
title: "赶在拉斯维加斯封盘前预测每一场 NBA 比赛"
summary: "如果知道每条伤病消息传来的时间，能算出它对赛前预测有多大帮助吗？"
description: >-
  预测 NBA 分差，我的模型平均错 11.19 分，拉斯维加斯终盘错 10.86 分。不过开盘之后，盘口确实朝它早上的预测挪了。你也来选一边试试。
image: /assets/social/predicting-every-nba-game-before-vegas-closes.png
date: 2026-12-03 14:30:00 -0500
series: basketball
tags: [NBA, basketball, forecasting, sports betting, statistics]
excerpt: >-
  276 万行 NBA 数据，预测比赛能比得上拉斯维加斯吗？我用模型没见过的 1,631 场比赛来检验，再让它把 2026–27 赛季模拟一万遍。
styles:
  - /assets/css/quiet.css
  - /assets/css/apex-nba.css
scripts:
  - /assets/js/apex-nba.js
words: [apex-nba]
---

预测 NBA 比赛的最终分差，我的模型平均错了 11.19 分。拿开赛前最后的让分盘口，也就是拉斯维加斯的终盘来预测，平均误差是 10.86 分。就算把实际上场的球员名单告诉模型，整个 2025–26 常规赛算下来，它还是没追上终盘。

让分盘口，说的是热门球队应该赢几分。拉斯维加斯先开出初盘，再一路调整到开赛。下面是一场真实的比赛。你先选一边，再看我的模型和盘口最后落在哪里。

<figure class="fig wide quiet ax" id="apex-call" data-src="{{ '/assets/data/apex/backtest.json' | relative_url }}">
  <div class="ax-body"></div>
  <figcaption>2025–26 常规赛每五场取一场，第一场之后随机出题。虚线右边都算“赢够了”。APEX 是我的模型，这里已经告诉它谁会上场，而开盘的时候没有人知道这件事。</figcaption>
</figure>

昨天我把[整个 NBA 装进了 276 万行数据]({{ site.baseurl }}/zh{% post_url 2026-12-02-reading-the-whole-nba-in-2-76-million-rows %})。今天我想看看，比赛开打之前，我究竟能预测到什么。最难定的，反而是把时钟停在哪一刻。

就拿伤病报告来说。如果中午才宣布一名球星缺阵，早饭时做预测就不能用这条消息。我按这个原则搭了 **APEX-NBA**，用的是九个赛季的比赛、初盘和终盘，还有带时间的伤病报告。

我用 2019–2025 年的数据训练模型，拿 2025–26 赛季检验它。再多给一个赛季的数据，检验 2026–27 赛季。往下你可以<a class="act" href="#apex-lab" data-do="sit-lebron">让勒布朗·詹姆斯坐下</a>，看队友怎么分掉他的上场时间。换成别的比赛、别的球员也行。

## 机会藏在初盘和终盘之间 {#the-edge-lives-between-open-and-close}

<figure class="fig wide ax" id="apex-backtest" data-src="{{ '/assets/data/apex/backtest.json' | relative_url }}" style="--reserve: 485px; --reserve-narrow: 563px">
  <div class="ax-body"></div>
  <figcaption><span class="only-hover">把鼠标移到</span><span class="only-touch">点</span>任一日期上，也可以切换赛季。APEX 和初盘至少差 2 分时（下文叫“价差”），就按 −110 的赔率下一注，曲线是累计输赢。T−6h 知道当天第一份伤病报告。T−15m 知道谁上了场，所以它的盈利只能当作事后回看。竖条是开盘之后盘口挪了多少：青色朝 T−15m 挪，红色往反方向挪。表里的 MAE 是平均错几分；Brier 给胜率打分，越低越好；赢盘率是选对盘口哪一边的比例。一共 1,631 场，每次只用更早的赛季训练。</figcaption>
</figure>

先看模型没见过的 2025–26 常规赛 1,225 场比赛。我没给 APEX 任何赔率。根据拿到的阵容信息不同，它对终盘的赢盘率在 49.2% 到 51.4% 之间。就算只看它和盘口差了至少 2 分的比赛，也只有 50.7% 到 51.8%。−110 的赔率，是押 110 赢 100，得有 52.4% 才能保本。

换成跟*初盘*比呢？T−6h 用比赛当天第一份伤病报告。有 821 场比赛，模型预测的分差和初盘至少差 2 分，其中 **55.5%** 赢盘。每场押一注，账面上赚了 49.5 注，回报率 6.0%。此后盘口平均朝模型的方向移动了 0.98 分。

问题在时间。等第一份伤病报告出来，初盘的价格可能早就拿不到了。T−15m 更进一步，用的是实际出场名单。它 56.3% 的赢盘率和 +7.4% 的回报率，都得事后回放才能算出来。

这个赛季，T−6h 在 181 次下注里只赢了 52.5%，差不多保本。

我还把模型和初盘混在一起，做了一个“锚定盘口”的版本。分差和胜负的每一项指标，它都比单用初盘好，只是好得不多：平均误差从 11.08 分降到 11.02 分。它报的概率可信吗？打开<a class="act" href="#apex-backtest" data-do="cal">校准</a>看看。它平均偏差 1.7 个百分点，终盘是 2.6 个。这个版本也用了赛后才知道的实际出场名单，所以对上初盘，模型仍占了先看答案的便宜。

打开 <a class="act" href="#apex-backtest" data-do="playoffs">2025–26 季后赛</a>，这里用的也是确认后的阵容。五月轮换缩到八人，不看赔率的 APEX 平均错 12.33 分，初盘是 12.86，终盘是 12.74。全部 85 场季后赛里，它对初盘的赢盘率是 60.0%，**对终盘是 61.2%**（±5.3 个百分点）。与初盘价差 2 分以上的有 33 场，赢盘率 63.6%，但场次太少，靠不住。

再打开 <a class="act" href="#apex-backtest" data-do="live27">2026–27 实盘</a>，截至 12 月 2 日共 321 场。加上确认后的阵容和前一天的 EPM（Dunks & Threes 的球员评分），不看赔率的模型猜中了 67.9% 的胜负。

锚定盘口的版本，五项分差和胜负指标都好于终盘，平均错 10.64 分，终盘错 10.76 分。校准和总分上它输给了终盘，而且 321 场也只是小样本。有 67 场它和终盘至少差 2 分，赢盘率是 59.7%。

## 教卡尔曼滤波器懂篮球 {#teaching-a-kalman-filter-basketball-physics}

<figure class="fig wide ax" id="apex-kalman" data-src="{{ '/assets/data/apex/kalman.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 506px">
  <div class="ax-body"></div>
  <figcaption>每个点是一名轮换球员，一共 303 名。拖动可以旋转。底面是我的进攻和防守评分，高度是 12 月 3 日 Dunks &amp; Threes 的 xEPM 评分，所以离直线越近，说明两边看法越一致。红色是第 1 名文班亚马，金色（★）是 41 岁的勒布朗。切到“九个赛季”，看评分怎么一路走到今天。旁边是模型的权重，手机上另有标签页。</figcaption>
</figure>

拿四月才算出来的赛季平均值去预测前一年十一月的比赛，等于提前看了答案。所以每个球员都从替代水平起步，也就是随时能签来顶上的自由球员的水平。我用卡尔曼滤波器分别估计他的进攻和防守水平，每打完一场才更新一次。过了休赛期，我会把不确定性放宽，再按一条二次曲线调整年龄的影响。

每次更新都用到技术统计里的效率值和按对手强弱调整过的在场正负值。两者各占多少，我用测试期之前的 2024–25 赛季 OpenRAPM 来定。进攻端的相关系数是 0.907，防守端是 0.849。

从 2023 年首秀开始看**<a class="act" href="#apex-kalman" data-do="wemby">维克托·文班亚马</a>**的曲线。现在滤波器给他 **+10.03**，总评和防守都是第 1，进攻第 3。**<a class="act" href="#apex-kalman" data-do="lebron">勒布朗·詹姆斯的金线（★）</a>**贯穿九个赛季。41 岁时他的评分是 +1.41，接近他的 xEPM（+1.23）。再和二年级的<a class="act" href="#apex-kalman" data-do="flagg">库珀·弗拉格（+2.78）</a>比一比。

这些评分靠谱吗？我拟合滤波器时没用过 Dunks & Threes 的数据，正好拿他们的评分来核对。<a class="act" href="#apex-kalman" data-do="scatter">把两套评分摆在一起</a>，303 名球员的相关系数是 0.807。

球员评分再交给第二个模型。它是一个岭回归，从过去的比赛里学习什么会影响分差。<a class="act" href="#apex-kalman" data-do="weights">最大的几个权重</a>给了确认名单的进攻天赋（+1.70）、净天赋（+1.61）和出手质量（+1.49）。对手背靠背作战，值 +0.85。

再看两个负权重。**对手三分失准的运气（−0.56）**和**自己三分手热（−0.45）**。这两种情况都能改善近期战绩，但模型会把它们带来的好处往回扣一些。

## 实时实验室：240 分钟、16 种阵容，和亚特兰大的周五夜晚 {#live-lab-240-minutes-2q-worlds-and-friday-night-in-atlanta}

<figure class="fig wide ax" id="apex-lab" data-src="{{ '/assets/data/apex/matchup_engine.json' | relative_url }}" style="--reserve: 502px; --reserve-narrow: 665px">
  <div class="ax-body"></div>
  <figcaption><span class="only-hover">点击</span><span class="only-touch">点</span>任一球员那一行，在“出战、存疑、缺阵”之间切换，看谁分走了他的时间。曲线是对最终分差的预测。曲线下面每根刻线是一种可能的阵容，<span class="only-hover">指向它可以看，点一下就选定</span><span class="only-touch">点一下就选定</span>。切换到 30×30 可以自己选两支球队。</figcaption>
</figure>

一名平时打 34 分钟的首发缺阵，这 34 分钟谁来打？常规时间 48 分钟，场上始终有五个人，每队一共要分配 **240 个球员分钟**。APEX 优先把空出来的时间交给职责相近的队友，每人最多打 39.5 分钟。

标着出战成疑的球员，可能照常上场，也可能整场不打。我把两种情况都算一遍。两个人存疑就有四种阵容，四个人就有十六种。我逐一预测，再按每种阵容出现的概率加权。

我拿不看赔率的 APEX 和 ESPN Bet 实时盘口做了比较。在 12 月 3–4 日的五场比赛中，有四场两边的预测相近。点开 <a class="act" href="#apex-lab" data-do="sas-dal">SAS @ DAL</a>，马刺客场对独行侠（APEX 是 SAS −9.4，实时盘 SAS −9.5，只差 0.1 分）；再看 <a class="act" href="#apex-lab" data-do="was-mia">WAS @ MIA</a>，奇才客场对热火（MIA −12.5 对 −10.5，热火一边有 +2.0 的价差）；还有骑士客场对公牛的 CLE @ CHI，<a class="act" href="#apex-lab" data-do="harden-in">詹姆斯·哈登出战</a>时骑士是 −3.0，<a class="act" href="#apex-lab" data-do="harden-out">哈登缺阵</a>就变成 −1.9。

分歧最大的是周五的<a class="act" href="#apex-lab" data-do="phi-atl">PHI @ ATL</a>。盘口看好费城赢 2.5 分。把 16 种阵容加权后，APEX 看好亚特兰大赢 4.2 分，主胜概率 63.8%。两边差了 6.7 分。詹姆斯、恩比德、杰伦·布朗和迪恩·韦德周三对丹佛都没打。

试试<a class="act" href="#apex-lab" data-do="phi-all-in">76人四人全上</a>。亚特兰大依然领先 2.1 分（57%）。按模型估计，费城 18 胜 5 负的战绩比场上表现多赢了六场。切到<a class="act" href="#apex-lab" data-do="phi-all-out">76人四人全缺</a>，分差扩大到 7.6 分（74%）。你也可以打开<a class="act" href="#apex-lab" data-do="custom-sas-bos">SAS @ BOS（季后赛 8 人轮换）</a>，看看文班亚马缺阵会怎样。

## 五月是另一项运动 {#may-is-a-different-sport}

<figure class="fig wide ax" id="apex-playoffs" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 463px; --reserve-narrow: 529px">
  <div class="ax-body"></div>
  <figcaption>在“常规赛”和“季后赛八人轮换”之间切换，看 30 支球队各自多了什么、少了什么。<span class="only-hover">点击</span><span class="only-touch">点</span>任一球队，就打一轮七场四胜的系列赛。“七场四胜”里，实心条假设同一个对位优势会贯穿整轮系列赛，虚线条把每场当成互不相干。对阵表里是 2025–26 季后赛的全部 15 组系列赛。</figcaption>
</figure>

教练缩短轮换，会有什么变化？在 2025–26 季后赛里，头号球星每场多打 3.4 分钟，前五名球员多打 2.6 分钟，第八人的时间少了四分之一，每场回合数降 2.6 个，总分大约少 15 分。

<a class="act" href="#apex-playoffs" data-do="lift">把所有球队的轮换一起缩短</a>试试。文班亚马的时间拉到将近 40 分钟，**马刺**每百回合提高 **+2.48 分**（+9.85 → +12.33）；**雷霆（+2.20）**、猛龙（+1.42）、掘金（+1.35）、湖人（+0.96）、卫冕冠军尼克斯（+0.81）和勒布朗的 76人（+0.65）也都上升。火箭（−0.29）和活塞（−0.28）这类靠板凳深度的球队，则少了些优势。

同一轮系列赛里，各场比赛会有联系。如果一队的挡拆在第一场就打穿了对手的沉退防守，这个战术优势可能延续到第二场，甚至第七场。我给整轮系列赛抽一次对位修正值（τ = 4.2），再配上厚尾的单场分差（ν = 14），这两项都会影响模拟中横扫和爆冷的频率。

我还拿它没见过的 <a class="act" href="#apex-playoffs" data-do="bt">2025–26 季后赛</a>检验。15 组系列赛，APEX 和拉斯维加斯**各猜中 9 组**。你可以打开 <a class="act" href="#apex-playoffs" data-do="sas-bos">SAS 对 BOS</a>（马刺 84.2%），或者 <a class="act" href="#apex-playoffs" data-do="nyk-phi">NYK 对 PHI</a>（尼克斯 69.6%，勒布朗这边 30.4%），也可以从 30 支球队里任选两支打一轮。

## 2026–27 赛季的一万种未来 {#ten-thousand-futures-for-202627}

<figure class="fig wide ax" id="apex-title" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 505px">
  <div class="ax-body"></div>
  <figcaption>跟着一支球队从左看到右：打进季后赛、分区决赛、总决赛和最后夺冠，各占多少。“战绩对评分”把每队的胜场和评分预期的胜场放在一起。落在阴影带里的，都在正常的运气范围之内（±1σ）。</figcaption>
</figure>

从 12 月 3 日开始，我把剩余的常规赛、东西部附加赛和每轮季后赛模拟了 10,000 次。圣安东尼奥当时 18 胜 5 负，模拟里平均赢 61.3 场，58.5% 的时候打进总决赛，**49.7% 的时候夺冠**。休斯敦以 11.7% 排第二。东部由<a class="act" href="#apex-title" data-do="east">**凯尔特人（夺冠 8.8%，进总决赛 28.5%）**</a>领跑，后面是迈阿密（4.2%）、底特律（3.3%）和纽约（2.8%）。

这 49.7% 有个很强的前提。我把 12 月 3 日的阵容原样保留到六月，还假定所有人都健康。一笔交易或一次长期伤停，就可能改写结果。

<a class="act" href="#apex-title" data-do="mirage">把战绩和评分放在一起看</a>。虚线上方的球队赢的场次超过了 APEX 的预期。**76人（18–5，金色菱形）**的胜场数在东部排在最前面，夺冠概率却只有 **1.0%**（预计 48.1 胜），按它的常规赛评分（+0.79）算，实际战绩比预期多了六胜。**森林狼（17–6，夺冠 2.1%）**也在曲线上方，比预期的 14.3 胜多了 2.7 胜。

曲线下方是 14–8 的凯尔特人，和 8–13 的猛龙（季后赛提升 +1.42）。伤病缠身的雷霆 11–11，正好落在曲线上，但到了季后赛会提升 +2.20。

我最想追下去的还是那 0.98 分。上面那批比赛里，盘口平均朝早上预测的方向挪了这么多。可这条信息当时究竟能不能用？我得知道每份伤病报告发出来的那一刻，市场上还能拿到什么价格。只看初盘和终盘，回答不了这个问题。

<details class="ax-methods" markdown="1">
<summary>数据、模型、检验和四个局限</summary>

**各时间点可用的数据。**我收集了 10,540 场已结束的比赛、243,921 条球员单场数据、14,573 条初盘和终盘记录、32,625 份带时间戳的 ESPN 伤病报告，以及 22,313 条球员每日评分记录。这里的图只用了其中 277 KB。本地 DuckDB 数据库共 31.0 MB，跨九个赛季（2019–2027）。从 Bill Mill 每晚更新的 NBA DuckDB，我取了 `games`、`team_game_logs`、`player_game_logs`、`betting_lines`、`epm_predictive_daily`、`espn_injuries` 和 `openrapm`。

我用 SportsDataverse 的 288,059 次出手算出 `xFG%` 和 `xPts`，去掉了会泄漏结果的输入。另外还有 326,174 个非垃圾时间回合，以及全部 30 座球馆的纬度、经度、UTC 时差和海拔。

**各项数据什么时候能用**

（1）球员卡尔曼滤波器（`feature_pipeline.py`）等到第 g 场结束才更新。个人数据与在场数据的权重只用测试期之前的 2024–25 赛季 OpenRAPM 拟合（进攻 r = 0.907，防守 r = 0.849）。

（2）T−6h 只读比赛日最早的一份伤病报告。T−15m 用的是那场比赛实际出场的球员，所以我拿它和终盘比。2026–27 赛季加入 EPM 时，只用前一天（T−1d）的 `epm_predictive_daily`。

（3）我逐季扩大训练集。先用赛季年份 < 2026 的数据训练，测试 2025–26（1,225 场常规赛和 85 场季后赛）。再用年份 < 2027 的数据训练，测试 2026–27（截至 12 月 2 日共 321 场）。

**预测模型（`ApexForecaster`）。**我先做结构化岭回归（`Model A`），再用 `HistGradientBoostingRegressor`（`Model B`）拟合残差。波动尺度按 `log(|e| + 1)` 逐场变化。总分另用一组模型估计，把回合数也考虑进去。

分差用学生 *t* 分布。每次切分训练集后，我都重新拟合自由度 ν。实时实验室里的 2026–27 模型用的是 18.9。

**核对浏览器版。**实时实验室使用训练好的 `Model A` 和 xEPM 权重。在浏览器里运行精确的 240 分钟单纯形求解器，混合 2<sup>q</sup> 种情景，再用 Lanczos/Lentz 算法算出学生 *t* 累积分布函数。和完整的 Python A+B 相比，原始差值 ≤0.6 分，在 12 月 3–4 日的实盘赛程上差值是 0.0 分。

**更多得分。**校准误差，是把比赛分成十组，看预测的概率和实际发生的比例平均差多少。2025–26 赛季，锚定盘口的版本是 0.0168，终盘是 0.0255。2026–27 赛季是 0.0668 对 0.0400，总分的平均误差是 14.77 对 14.23。锚定盘口版本在 2026–27 的其他得分：RMSE 13.74，Brier 0.2053，LogLoss 0.5951，胜负猜中 68.9%。

**关于图。**2025–26 的曲线每五场画一个点，实盘每两场画一个点，但每一注都算在内。本赛季的 T−15m 曲线是加了前一天 EPM 的版本。系列赛按 2–2–1–1–1 的主客场安排，τ = 4.2。

**六个赛季的赔率对照。**我在六个赛季里逐步扩大训练集（n = 6,913 场样本外比赛，2021–27）。不看赔率的 APEX 与拉斯维加斯终盘让分的相关系数是 r = 0.9145，与终盘总分是 r = 0.905。2026–27 赛季的让分相关系数为 r = 0.959。和 12 月 3–5 日 ESPN Bet 实时盘口对比，r = 0.953，差距中位数是 1.10 分。

**早间伤病报告。**在有早间伤病数据的赛季（2025–27），我选出 T−6h 与初盘价差 ≥2 分的比赛。赢盘率为 55.29%（回报率 +5.55%，与 50% 比较时 p = 0.0004，扣除 −110 抽水后 p = 0.032）。

终盘价值（CLV）呈单调关系（+1.097 分，t = +14.79，p = 4.7 × 10⁻⁴⁵）。有 75.2% 的盘口移动与模型预测同向。

按 DraftKings 和 ESPN BET 的盘口算，赢盘率分别是 55.4% 和 56.9%。没有新消息的比赛，对初盘为 54.5%，对终盘为 53.6%。在全部六届 NBA 季后赛里，模型对终盘的赢盘率是 53.55%（n = 211）。

**四个局限。**表现较差的有三四月的摆烂期（对终盘 47.6%）、终盘总分（48.9%）和没有做收缩的终盘独赢盘（−7.2%）。

第四点是夺冠预测过于集中，马刺一家就占了 49.7%。DraftKings 和 FanDuel 的赔率是 +270 到 +310，折合公允概率约 22%。一万次模拟都假设 12 月 3 日的阵容一直健康，没考虑之后的球星伤病和交易截止日的变动。

[滚动回测（JSON）]({{ '/assets/data/apex/backtest.json' | relative_url }}) · [每日卡尔曼评分与物理权重（JSON）]({{ '/assets/data/apex/kalman.json' | relative_url }}) · [30 队实时对阵引擎（JSON）]({{ '/assets/data/apex/matchup_engine.json' | relative_url }}) · [季后赛压缩与一万次对阵模拟（JSON）]({{ '/assets/data/apex/playoffs_title.json' | relative_url }})

</details>
