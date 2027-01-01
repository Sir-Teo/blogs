---
layout: post
title: "用 276 万行数据读懂整个 NBA"
description: >-
  我把 327 名 NBA 球员的名字遮住，按打法分组。勒布朗·詹姆斯和约基奇、文班亚马分到了一起。你也来看六个数字，猜猜是谁。
summary: "隐去姓名和位置，为什么詹姆斯、约基奇和文班亚马会被分到同一组？"
image: /assets/social/reading-the-whole-nba-in-2-76-million-rows.png
date: 2026-12-02 16:30:00 -0500
series: basketball
tags: [NBA, basketball, statistics, LeBron James]
excerpt: >-
  我把两个 NBA 赛季装进一个数据库：每一次出手，场上都有谁，每个人拿多少钱。然后把名字遮住，按打法给球员分组。
styles:
  - /assets/css/quiet.css
  - /assets/css/nba-league.css
scripts:
  - /assets/js/nba-league.js
words: [nba-league]
---

我把球员的姓名、年龄和位置都藏起来，只按上赛季的打法给他们分组。有一组只有十二个人。尼古拉·约基奇和维克托·文班亚马都在里面，这我猜得到。没想到勒布朗·詹姆斯也在。

分组的时候，算法只看得到数字。下面是其中六个，都属于同一位球员。猜猜是谁？

<figure class="fig wide quiet nba" id="nba-guess" data-src="{{ '/assets/data/nba/archetypes_defense.json' | relative_url }}">
  <div class="nba-body"></div>
  <figcaption>每一条都是这位球员在 2025–26 赛季 327 名常规轮换球员里的排位，0 是最低，100 是最高。“三分”越长，说明他的出手里三分占得越多。真正分组时用了 29 项这样的数据。</figcaption>
</figure>

十月份，我把[勒布朗·詹姆斯的二十三个赛季]({{ site.baseurl }}/zh{% post_url 2026-10-25-making-the-goat-case-for-lebron-james %})装进一个浏览器标签页。这一次，我想看他放在整个联盟里是什么样。

2026 年 12 月 2 日，我把 2026–27 赛季截至当天的数据和完整的 2025–26 赛季合到了一起。一共 276 万行，其中 288,059 次出手有球场坐标，还有 326,174 个回合能查到场上十个人是谁，这里不算胜负已定之后的垃圾时间。

现在，同一个球员我可以从几个角度看。他在哪儿出手？他在场时球队能好多少？球队为此花了多少钱？

图里红色是文班亚马，金色是詹姆斯。

## 场上的几何翻转了 {#the-geometry-flipped}

<figure class="fig wide nba" id="nba-league" data-src="{{ '/assets/data/nba/league.json' | relative_url }}" style="--reserve: 441px">
  <div class="nba-body"></div>
  <figcaption><span class="only-hover">指向</span><span class="only-touch">点</span>一支球队，比较它赢了多少场，场上打得又值多少场。按“看运气”，三十支球队就会挪到和战绩相配的位置。套着金圈的是詹姆斯所在的费城。这里的攻防效率不算垃圾时间。另外两个标签，一个看 12 年来的投篮和篮板，一个比较 23.3 万次进攻里的各种打法。</figcaption>
</figure>

先<a class="act" href="#nba-league" data-do="history">看这 12 年</a>。2015–16 赛季，每队场均出手 24.1 个三分。今年秋天，这个数字创下 37.8 次的纪录，占全部出手的 43.1%。这段时间里，每百回合得分涨了将近 8 分。

让我意外的是投丢之后发生的事。多派一个人去抢前场篮板，就少一个人回防，容易让对手打快攻。前场篮板一度徘徊在场均 10 个左右，2017–18 赛季降到 9.7 个，2020–21 赛季是 9.8 个。此后却年年回升。2025–26 赛季到了 11.4 个，比 2020–21 赛季多 16%。这个赛季初已经到了 11.9 个，多了 21%。

抢回来再投一次，值多少分？<a class="act" href="#nba-league" data-do="synergy">比较各种进攻方式</a>，补篮每次得 1.130 分，排第三。只有空切（1.319）和快攻（1.139）更高。挡拆后顺下是 1.125，持球人自己打平均只有 0.881。不过，谢伊·吉尔杰斯-亚历山大在 578 次这样的进攻里拿到了每回合 1.199 分。

有三支球队开局 17 胜 5 负。先点<a class="act" href="#nba-league" data-do="team-phi">费城</a>。它场上的表现只值 11.8 胜，多赢了 5.2 场，全联盟差距最大。EPM 是“预估正负值”，估算一名球员或一支球队每百回合能多带来几分。费城是 −0.04，詹姆斯在场时球队每百回合却能净胜 3.6 分。

<a class="act" href="#nba-league" data-do="team-bos">波士顿</a> 的 Team EPM 高居第二（+7.63），战绩却只有 13 胜 8 负，比预期少赢 2.7 场。再看另一支 17 胜 5 负的球队，<a class="act" href="#nba-league" data-do="team-sas">圣安东尼奥</a>。他们的投篮命中率比预期低了 2.43 个百分点，每百回合仍能净胜 12.2 分，照这个速度一个赛季能赢 67.0 场。

## 一次出手到底值多少 {#what-a-shot-is-actually-worth}

<figure class="fig wide nba" id="nba-shots" data-src="{{ '/assets/data/nba/shots.json' | relative_url }}" style="--reserve: 473px">
  <div class="nba-body"></div>
  <figcaption>拖动可以转动球场。柱子越高，在那里出手越多。看全联盟时，颜色表示从那里出手一次值几分。选一名球员，颜色就表示他在那里投得比联盟平均好还是差。每张图都合并了 2025–26 和 2026–27 两季。</figcaption>
</figure>

第一版模型能把每一次投中和投丢都分得清清楚楚。坏就坏在这里。NBA 的 V3 记录在 `action_type` 里泄露了结果，投丢时 `score_home` 又是空的。难怪我的模型得了满分。

去掉这两条线索，我只用球离手时已经知道的信息，包括出手位置、时间压力和投篮方式。我把 288,059 次出手分成五组，每次拿四组训练梯度提升模型，预测剩下一组每次出手的命中概率。现在，给它看一个投中的球和一个投丢的球，它有 66% 的时候能认出投中的那个。

听起来不高。不过 NBA 的官方模型由 AWS 来做，它追踪每名球员身上的 29 个关节，还公开了 25 名球员的预期命中率。<a class="act" href="#nba-shots" data-do="aws">我的结果和它很接近</a>：相关系数 0.948，去掉锡安·威廉森后是 0.915。而我的模型只知道出手位置、时间和投篮方式。

转动<a class="act" href="#nba-shots" data-do="league">全联盟的地形图</a>，比较三个位置。篮下每次出手的预期得分超过 1.35，底角三分约为 1.14，中距离跳投约为 0.86。

在 3D 球场上选<a class="act" href="#nba-shots" data-do="star-lebron">勒布朗·詹姆斯</a>。2025–27 两季他的 1,312 次出手里，有 211 次在本赛季。41 岁的他，**2026–27 赛季仍有 42.2% 的出手在篮下**。他的真实命中率是 59.1%。

在 AWS 榜上出手多的球员里，<a class="act" href="#nba-shots" data-do="star-luka">卢卡·东契奇</a>的投篮难度最高（预期命中率 38.9%，牵制力 18.8 排第一）。他还是比预期多拿了 49.4 分。

还有谁投得比预期好？<a class="act" href="#nba-shots" data-do="star-spencer">卡姆·斯宾塞</a>（+17.4%，多得 56.4 分）和<a class="act" href="#nba-shots" data-do="star-curry">斯蒂芬·库里</a>（+12.5%）。另一头，<a class="act" href="#nba-shots" data-do="star-embiid">乔尔·恩比德</a>（−43.6 分）和布兰登·米勒（−51.6 分）得分低于预期。

## 一个异类拿下九个模型里的七个第一，另一个 41 岁还在打 {#one-outlier-topping-seven-of-nine-models-and-one-still-going-at-41}

<figure class="fig wide nba" id="nba-impact" data-src="{{ '/assets/data/nba/impact.json' | relative_url }}" style="--reserve: 493px">
  <div class="nba-body"></div>
  <figcaption>本赛季的 276 名球员。底面是进攻和防守，点越高，对球队的帮助越大。拖动可以旋转，再换一个模型，看谁的位置变了。“按年龄”用的是赛季年龄，所以詹姆斯在 42 岁（12 月 30 日前还是 41 岁），文班亚马在 23 岁（1 月 4 日前还是 22 岁）。</figcaption>
</figure>

谁最能帮球队赢球？我想看看各个模型的答案是否一致。我自己算了一版调整正负值（RAPM），把同场的队友和对手都考虑进去，用岭回归让估计值向零收缩。去掉垃圾时间后，我用了 2025–27 两季能认全场上十个人的 326,174 个回合。模型估出的主场优势是每百回合 +1.84 分。

我把结果和实际 EPM、预期 EPM、OpenRAPM、ESPN 净得分、Basketball-Reference BPM、DARKO DPM、BBall Index LEBRON 以及 AWS Leverage 放在一起比较。

<a class="act" href="#nba-impact" data-do="morph-rapm">换成我的 RAPM</a>，很多人换了位置，<a class="act" href="#nba-impact" data-do="pick-wemby">维克托·文班亚马</a> 还在最上面。他的实际 EPM（+11.14）、预期 EPM（+12.08）、OpenRAPM（+10.13）和我自己算的 RAPM（+8.25，其中防守占 +5.48）都排第一。

LEBRON（+9.33）和 BPM（+16.2）也是他领跑，DARKO（+7.0）并列第一。综合得分比平均值高 4.59 个标准差，排在斯蒂芬·库里（+3.52）和卢卡·东契奇（+2.98）前面。

也有例外。ESPN Net Points 榜上库里排在他前面。AWS Leverage 总榜他排第四，不过单看防守，他以 2.35 排第一。

<a class="act" href="#nba-impact" data-do="morph-age">按年龄排开</a>看看。文班亚马 22 岁，库里（+3.52σ）38 岁。最右边是**<a class="act" href="#nba-impact" data-do="pick-lebron">勒布朗·詹姆斯</a>**。他 41 岁，比第二年长的轮换球员艾尔·霍福德（40 岁）还大一岁半左右。

把其中六个模型合起来，詹姆斯在 276 人里排第 56，比平均值高 0.71 个标准差。让我意外的是，我的 RAPM 给他 +1.14，光防守一项就有 +1.29。

<a class="act" href="#nba-impact" data-do="matrix">这些模型彼此一致吗？</a>不总是，手感是原因之一。一名球员投得比预期准，BPM 和 ESPN 净得分都会跟着涨（排名相关系数都是 0.54），我的 RAPM 几乎不动（0.13）。DARKO、LEBRON 和 AWS Leverage 没有放进来，因为我只有 21 到 25 名球员的数据。

看<a class="act" href="#nba-impact" data-do="pick-edey">扎克·埃迪</a>（RAPM +5.35，BPM −0.6）这两个指标一正一负。再看<a class="act" href="#nba-impact" data-do="pick-sabonis">多曼塔斯·萨博尼斯</a>（BPM +2.4，RAPM −2.67），正好反过来。

打开<a class="act" href="#nba-impact" data-do="daily">每日走势</a>，能看到文班亚马（+3.20）和库珀·弗拉格（+2.87）往上走，詹姆斯的金线缓缓下滑（−0.66）；旁边是今年 5 月、2025–26 季后赛里升幅最大的几个人（唐斯 +3.86，阿杰·米切尔 +3.58，迪伦·哈珀 +3.35）。

## 位置已死，取而代之的是七类球风 {#positions-are-dead-seven-behavioral-worlds-replaced-them}

<figure class="fig wide nba" id="nba-archetypes" data-src="{{ '/assets/data/nba/archetypes_defense.json' | relative_url }}" style="--reserve: 465px">
  <div class="nba-body"></div>
  <figcaption>每个点是 327 名球员中的一位，打法相近的挨在一起。七种颜色是七组，数据来自 2025–26 常规赛。选一个人，拿他的六个数字和所在的组比一比。“防守”里能看到谁防后卫、前锋和中锋，还有这个赛季哪些球队运气好。</figcaption>
</figure>

技术统计表上有五个位置。可到了场上，中锋尼古拉·约基奇能像控卫一样组织进攻，切特·霍姆格伦每个位置都能防。所以我去掉年龄和位置，用 29 项数据描述每个人的身材、跑动、出手和拼抢，再加上他用哪些方式完成进攻，然后让算法把 327 人按相近程度分成七组。

七组当中，十二名<a class="act" href="#nba-archetypes" data-do="hub-bigs">独角兽枢纽内线</a>的平均 EPM 最高（+3.23）。接下来是主要持球发动机（+1.08）和<a class="act" href="#nba-archetypes" data-do="rim-anchors">垂直护筐内线</a>（+0.83），后者包括杰伦·杜伦、贾勒特·阿伦、尼米亚斯·奎塔和多诺万·克林根。外线射手（−0.93）和 3D 球员（−1.21）平均值垫底，不过其中也有人防守出色。

在这十二个人里找那颗金色菱形。那是<a class="act" href="#nba-archetypes" data-do="lebron-world">勒布朗·詹姆斯</a>。那是他职业生涯的第 23 个赛季，当时他还在湖人。他和身高 7 英尺 4 英寸的文班亚马、约基奇、字母哥、恩比德分到了一组。他们都有打内线的身板，也都能靠传球组织进攻。

打开<a class="act" href="#nba-archetypes" data-do="defense">防守</a>，圆点外的三种颜色表示球员在 2025–26 赛季防守后卫、前锋、中锋各占多少。我给对位的平均程度打了分，三类各占三分之一是 1.00。

<a class="act" href="#nba-archetypes" data-do="def-wemby">文班亚马</a>的得分接近满分（0.99），对位后卫占 27%，前锋占 39%，中锋占 34%。他的 D-EPM 全联盟最高（+4.94）。对手在篮下面对他的命中率是 48.4%，面对<a class="act" href="#nba-archetypes" data-do="def-queta">尼米亚斯·奎塔</a>是 40.0%。

<a class="act" href="#nba-archetypes" data-do="def-lebron">詹姆斯</a>在第 23 季的对位均衡度是 0.87（后卫 42%，前锋 47%，中锋 11%）。对手在篮下面对他投进了 76%。他在我的 RAPM 里防守 +1.29，用的是两个赛季的数据。

<span class="only-hover">指向</span><span class="only-touch">点</span>第二张图里的任意球队。圣安东尼奥、波士顿和底特律把对手的出手质量压到平均以下，对手的实际命中率又比预期低了 2.5 到 3 个百分点。明尼苏达防守效率第一（105.5），对手的命中率比预期低了 5.74 个百分点。

## 2.217 亿美元的墙 {#the-2217-million-wall}

<figure class="fig wide nba" id="nba-cap" data-src="{{ '/assets/data/nba/cap.json' | relative_url }}" style="--reserve: 447px">
  <div class="nba-body"></div>
  <figcaption>30 支球队的薪资，对上它们的表现值多少胜。绿圈是便宜的新秀合同带来的盈余，虚线圈是伤缺达到 100 人次的球队。“合同”里有 418 名球员：从圆点到虚线的那一段，就是他的薪水和行情价之间的差距。</figcaption>
</figure>

看图里超过 2.21686 亿美元的阴影区。那是 2026–27 赛季 NBA 的第二土豪线，**30 支球队没有一支越线**。越线后，球队打包薪资做交易、使用特例、签下被买断的球员都会受限，七年后的一个首轮签也会被冻结。

七支球队距这条线只差约 100 万到 800 万美元。最接近的是<a class="act" href="#nba-cap" data-do="wall-orl">奥兰多</a>（2.2056 亿美元）和纽约（2.2040 亿），接着是金州（2.1976 亿）、丹佛（2.1914 亿）、<a class="act" href="#nba-cap" data-do="wall-okc">俄克拉荷马城</a>（2.1806 亿）、明尼苏达（2.1533 亿）和菲尼克斯（2.1378 亿）。俄克拉荷马城因伤缺阵的场次合计已达 123 人次，联盟最多。

一名球员该值多少钱？我用 252 份非新秀合同估出了老将的行情：668 万美元起步，预计每多带来一胜，再加 377 万。<a class="act" href="#nba-cap" data-do="market-rookie">拿新秀合同和它比一比</a>。

排在最前面的是 22 岁的维克托·文班亚马：合同 1,687 万美元，打出约 6,800 万美元的价值，盈余 5,110 万。6,800 万是模型设的上限，不封顶的话大约是 7,700 万。

<a class="act" href="#nba-cap" data-do="wall-sas">圣安东尼奥</a>的薪资表上还有迪伦·哈珀（+2,060 万）和斯蒂芬·卡斯尔（+1,990 万）。这支胜率折合全季 67 胜的球队，所有新秀合同加起来，估计有**将近 9,700 万美元的盈余**。老将里领先的是尼米亚斯·奎塔（+2,610 万）、泰·杰罗姆（+2,550 万）和谢伊·吉尔杰斯-亚历山大（+2,430 万）。

再看 <a class="act" href="#nba-cap" data-do="market-lebron">41 岁、合同 388 万美元的勒布朗·詹姆斯</a>。模型给他的估值是 2,500 万美元（**盈余 2,110 万美元**，NBA 30 岁以上非新秀合同里最划算的一份）。<a class="act" href="#nba-cap" data-do="market-albatross">再看反方向的</a>，在他正上方能看到两名队友杰伦·布朗（−3,800 万）和乔尔·恩比德（−2,360 万）。

开头那两个被算法分到一组的人，合同却截然不同。圣安东尼奥用新秀合同签下了 22 岁的文班亚马，费城花 388 万美元请来了 41 岁的詹姆斯。12 月 2 日，所有球队都把薪资控制在同一条线下。再看这两笔钱，能换来这样的进攻组织者，尤其划算。

<details class="nba-methods" markdown="1">
<summary>数据、模型、得分和下载</summary>

**数据来源。**我在本地 DuckDB 里做分析，共 71 张表、2,763,152 行。**2026 年 12 月 2 日**的快照汇集了九条公开数据管线的数据。

**SportsDataverse** 的 Parquet 镜像有 185 个文件，包括 NBA.com 全部 12 张光学追踪表、Synergy 进攻类型、对位、拼抢数据、阵容、288,059 次出手、339,714 个回合、选秀联合试训、伤病报告和 ESPN 逐回合记录。

从 **Bill Mill 每晚更新的远程 DuckDB**，我取了`实际与预期 EPM`、`每日 EPM`、`OpenRAPM`、`Cleaning the Glass` 球队汇总、`ESPN 净得分`、薪资、盘口和轮换。

我还用了 **PBPStats** 的实时 JSON API、**Shufinskiy** 的存档和 **ESPN Live** 的排名。**Basketball-Reference** 提供了 `BPM`/`VORP`、截至 2031–32 赛季的薪资和 85 年历史数据。

2025–26 赛季的收盘让分盘来自 **Hugging Face**（1,315 场，ROC-AUC 0.7582，Brier 0.1970）。我还在浏览器里核对了 2026–27 赛季的公开榜单，包括 **AWS *Inside the Game***（`Gravity`、`Shot Difficulty`、`Leverage`）、**`DARKO`**、**`nbarapm.com`** 和 **`BBall Index LEBRON`**。

**（1）预期投篮价值（`xFG%`）。**我去掉了 V3 里会泄漏结果的 `action_type` 和 `score_home/away`，保留了出手前就知道的场上位置、时间压力和 `sub_type` 投篮动作。

我用 `HistGradientBoostingClassifier` 对 288,059 次出手做五折分层交叉验证。每一折的预测都只用另外几折训练（ROC-AUC 0.6621，Brier 0.2238）。再和 AWS 用 60 Hz、29 个关节的姿态数据算出的 `xFG%` 对照，得到 r = 0.948，n = 25。

**（2）多赛季 RAPM。**去掉垃圾时间，留下 326,174 个场上十人都已知的回合，做稀疏 L2 回归（λ = 2600）。2025–26 权重为 0.70，2026–27 为 1.00。主场优势每百回合 +1.84 分。我还单独拟合了 `eFG`、`TOV` 和 `ORB` 的四要素 RAPM。

**（3）球风分类。**我选取 2025–26 赛季的 327 名轮换球员（至少 800 分钟），用了 29 项身体、追踪、出手区域和拼抢数据，以及每个人的 Synergy 进攻类型占比。去掉位置标签后，依次跑 `StandardScaler → PCA (10 PCs, 88.3%) → K-Means (k = 7)`。

防守对位分布、护筐数据和 D-EPM 同样来自 2025–26（至少 1,000 分钟）。DRAPM 是（2）中两个赛季的拟合结果。

**（4）合同盈余。**我用 252 名拿非新秀合同的老将（200 万美元以上）的薪资和 82 场预计胜场，以普通最小二乘法（OLS）拟合价格曲线。估出的公允价值限制在 $2M–$68M。

最后把各队薪资和 2026–27 劳资协议的门槛比较。工资帽是 $164.961M，奢侈税线是 $200.428M，第一土豪线是 $209.015M，第二土豪线是 $221.686M。

**（5）几个小指标。**八项指标的表格是 276 名球员排名的斯皮尔曼相关系数。对位均衡度是一名防守者花在后卫、前锋、中锋身上的比例的香农熵，缩放到三等分为 1。詹姆斯的其他数字：实际 EPM +1.92，BPM +4.3，AWS Leverage 2.58。

[联盟与 12 年数据（JSON）]({{ '/assets/data/nba/league.json' | relative_url }}) · [28.8 万次出手的六边形球场与 SMOE（JSON）]({{ '/assets/data/nba/shots.json' | relative_url }}) · [球员影响力模型（JSON）]({{ '/assets/data/nba/impact.json' | relative_url }}) · [球风分类与防守（JSON）]({{ '/assets/data/nba/archetypes_defense.json' | relative_url }}) · [第二土豪线薪资与盈余（JSON）]({{ '/assets/data/nba/cap.json' | relative_url }}) · [数据来源审计（JSON）]({{ '/assets/data/nba/sources.json' | relative_url }})

</details>
