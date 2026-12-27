---
layout: post
title: "用 276 万行数据读懂整个 NBA"
description: >-
  一个 71 张表的数据库，装下 2025–26 和 2026–27 两个赛季的 NBA：288,059 次出手、九个影响力模型、41 岁的勒布朗·詹姆斯，还有一条 30 支球队都没跨过的薪资线。
summary: "隐去姓名和位置，为什么詹姆斯、约基奇和文班亚马会被分到同一组？"
image: /assets/social/reading-the-whole-nba-in-2-76-million-rows.png
date: 2026-12-02 16:30:00 -0500
series: basketball
tags: [NBA, basketball, statistics, LeBron James]
excerpt: >-
  我拉取了 71 张表、276 万行数据，覆盖已经打完的 2025–26 赛季和正在进行的 2026–27 赛季：288,059 次出手、326,174 个十人同场的回合、光学追踪、Synergy、薪资，还有九个影响力模型。我想看清两堵硬墙怎样改造了联盟，从 41 岁的勒布朗·詹姆斯一直到 22 岁的维克托·文班亚马。
styles:
  - /assets/css/nba-league.css
scripts:
  - /assets/js/nba-league.js
words: [nba-league]
---

我把球员的姓名、年龄和位置都藏起来，只按上赛季的打法给他们分组。有一组只有十二个人。尼古拉·约基奇和维克托·文班亚马都在里面，这我猜得到。没想到勒布朗·詹姆斯也在。

十月份，我把[勒布朗·詹姆斯的二十三个赛季]({{ site.baseurl }}/zh{% post_url 2026-10-25-making-the-goat-case-for-lebron-james %})装进一个浏览器标签页。这一次，我想看他放在整个联盟里是什么样。

2026 年 12 月 2 日，我把 2026–27 赛季截至当天的数据和完整的 2025–26 赛季合到了一起。本地 DuckDB 数据库里一共 71 张表，2,763,152 行。其中 288,059 次出手有球场坐标。去掉垃圾时间，还有 326,174 个回合能查到场上十个人是谁。

现在，同一个球员我可以从几个角度看。他在哪儿出手？他在场时球队能好多少？球队为此花了多少钱？

下面五张图只用 452 KB 的 JSON，在浏览器里就能跑，没用图表库。红色代表文班亚马，金色（`★`）代表詹姆斯。

## 场上的几何翻转了 {#the-geometry-flipped}

<figure class="fig wide nba" id="nba-league" data-src="{{ '/assets/data/nba/league.json' | relative_url }}" style="--reserve: 441px">
  <div class="nba-body"></div>
  <figcaption><span class="only-hover">指向</span><span class="only-touch">点</span>一支球队，看它的五人阵容和实际胜场与预期胜场之间的连线。按“看运气偏移”就能比较三十支球队的差距，詹姆斯所在的费城标成金色。攻防效率已去掉垃圾时间。另两个标签可以看 12 年里前场篮板的变化，以及 Synergy 23.3 万个回合里各类进攻的效率。</figcaption>
</figure>

打开<a class="act" href="#nba-league" data-do="history">12 年变迁</a>，顺着两条线往下看。2015–16 赛季，每队场均出手 24.1 个三分。今年秋天，这个数字创下 37.8 次的纪录，占全部出手的 43.1%。这段时间里，每百回合得分涨了将近 8 分。

让我意外的是投丢之后发生的事。多派一个人去抢前场篮板，就少一个人回防，容易让对手打快攻。前场篮板一度徘徊在场均 10 个左右，2017–18 赛季降到 9.7 个，2020–21 赛季是 9.8 个。此后却年年回升。2025–26 赛季到了 11.4 个，比 2020–21 赛季多 16%。这个赛季初已经到了 11.9 个，多了 21%。

抢回来再投一次，值多少分？在<a class="act" href="#nba-league" data-do="synergy">各类进攻的效率</a>里，Synergy 记录的 233,000 个回合中，补篮每回合得 1.130 分，排第三。只有空切（1.319）和快攻（1.139）更高。挡拆后顺下是 1.125，持球人自己打平均只有 0.881。不过，谢伊·吉尔杰斯-亚历山大在 578 次这样的进攻里拿到了每回合 1.199 分。

两支球队都是 17 胜 5 负。先点<a class="act" href="#nba-league" data-do="team-phi">费城</a>。模型只预计它赢 11.8 场，差了 5.2 场，全联盟差距最大。费城全队的预估正负值（Team EPM）为 −0.04，詹姆斯在场时球队每百回合却能净胜 3.6 分。

<a class="act" href="#nba-league" data-do="team-bos">波士顿</a> 的 Team EPM 高居第二（+7.63），战绩却只有 13 胜 8 负，比预期少赢 2.7 场。再看同样是 17 胜 5 负的<a class="act" href="#nba-league" data-do="team-sas">圣安东尼奥</a>。他们的投篮命中率比预期低了 2.43 个百分点，每百回合仍能净胜 12.2 分，照这个速度一个赛季能赢 67.0 场。

## 一次出手到底值多少 {#what-a-shot-is-actually-worth}

<figure class="fig wide nba" id="nba-shots" data-src="{{ '/assets/data/nba/shots.json' | relative_url }}" style="--reserve: 473px">
  <div class="nba-body"></div>
  <figcaption>拖动 3D 球场，看看 2025–27 两季的 288,059 次出手。柱子越高，在那里出手越多。看全联盟时，颜色表示每次出手的预期得分。选一个球员，颜色就表示他的命中率比 NBA 同一区域的平均值高多少或低多少。弧线把出手最多的地方连到篮筐。试试詹姆斯的图，和其他球员一样，合并了 2025–26 和 2026–27 两季。还可以切到 2D 俯视图、“投篮手感”和 AWS 对照。</figcaption>
</figure>

第一版模型能把每一次投中和投丢都分得清清楚楚。坏就坏在这里。NBA 的 V3 记录在 `action_type` 里泄露了结果，投丢时 `score_home` 又是空的。难怪我会得到 `ROC-AUC = 1.000`。

去掉这两条线索，我只用球离手时已经知道的信息，包括出手位置、时间压力和投篮方式。我把 288,059 次出手分成五组，每次拿四组训练梯度提升模型，预测剩下一组每次出手的命中概率（`xFG%`）。重跑以后，`ROC-AUC = 0.662`，`Brier = 0.224`。

打开<a class="act" href="#nba-shots" data-do="aws">对照 AWS：r = 0.948</a>，比较 AWS 公开榜单上 25 名球员的预期命中率（`xFG%`）。相关系数为 0.948，去掉锡安·威廉森后是 0.915。官方 *Inside the Game* 模型以 60 Hz 追踪 29 个关节，我的模型没有用姿态数据。

转动<a class="act" href="#nba-shots" data-do="league">全联盟的地形图</a>，比较三个位置。篮下每次出手的预期得分超过 1.35，底角三分约为 1.14，中距离跳投约为 0.86。

在 3D 球场上选<a class="act" href="#nba-shots" data-do="star-lebron">勒布朗·詹姆斯</a>。2025–27 两季他的 1,312 次出手里，有 211 次在本赛季。41 岁的他，**2026–27 赛季仍有 42.2% 的出手在篮下**。他的真实命中率是 `59.1%`。

在 AWS 榜上出手多的球员里，<a class="act" href="#nba-shots" data-do="star-luka">卢卡·东契奇</a>的投篮难度最高（预期命中率 38.9%，牵制力 18.8 排第一）。他还是比预期多拿了 49.4 分。

再比较<a class="act" href="#nba-shots" data-do="star-spencer">卡姆·斯宾塞</a>（SMOE +17.4%，多得 56.4 分）和<a class="act" href="#nba-shots" data-do="star-curry">斯蒂芬·库里</a>（+12.5%）的命中率比预期高出多少。另一头，<a class="act" href="#nba-shots" data-do="star-embiid">乔尔·恩比德</a>（−43.6 分）和布兰登·米勒（−51.6 分）得分低于预期。

## 一个异类拿下九个模型里的七个第一，另一个 41 岁还在打 {#one-outlier-topping-seven-of-nine-models-and-one-still-going-at-41}

<figure class="fig wide nba" id="nba-impact" data-src="{{ '/assets/data/nba/impact.json' | relative_url }}" style="--reserve: 493px">
  <div class="nba-body"></div>
  <figcaption>拖动 3D 图，比较 2026–27 赛季达到门槛的 276 名球员。切换预期 EPM、我用 326,174 个回合算出的岭回归 RAPM 和 19 到 42 岁的年龄视图。图上按赛季年龄排，詹姆斯排在 42 岁（12 月 30 日前还是 41 岁），文班亚马排在 23 岁（1 月 4 日前还是 22 岁）。用 8 项指标斯皮尔曼矩阵看排名有多一致，或打开每日走势。</figcaption>
</figure>

谁最能帮球队赢球？我想看看各个模型的答案是否一致。我自己算了一版调整正负值（RAPM），把同场的队友和对手都考虑进去，用岭回归让估计值向零收缩。去掉垃圾时间后，我用了 2025–27 两季能认全场上十个人的 326,174 个回合。模型估出的主场优势是每百回合 +1.84 分。

我把结果和实际 EPM、预期 EPM、OpenRAPM、ESPN 净得分、Basketball-Reference BPM、DARKO DPM、BBall Index LEBRON 以及 AWS Leverage 放在一起比较。

从预期 EPM 切到<a class="act" href="#nba-impact" data-do="morph-rapm">32.6 万回合 RAPM</a>，很多人换了位置，<a class="act" href="#nba-impact" data-do="pick-wemby">维克托·文班亚马</a> 还在最上面。他的实际 EPM（+11.14）、预期 EPM（+12.08）、OpenRAPM（+10.13）和我自己算的 RAPM（+8.25，其中防守占 +5.48）都排第一。

LEBRON（+9.33）和 BPM（+16.2）也是他领跑，DARKO（+7.0）并列第一。综合得分比平均值高 4.59 个标准差，排在斯蒂芬·库里（+3.52）和卢卡·东契奇（+2.98）前面。

也有例外。ESPN Net Points 榜上库里排在他前面。AWS Leverage 总榜他排第四，不过单看防守，他以 2.35 排第一。

点 <a class="act" href="#nba-impact" data-do="morph-age">19→42 岁</a>，按赛季年龄排列这 276 名球员。文班亚马 22 岁，库里（+3.52σ）38 岁。最右边是**<a class="act" href="#nba-impact" data-do="pick-lebron">勒布朗·詹姆斯</a>**。他 41 岁，比第二年长的轮换球员艾尔·霍福德（40 岁）还大一岁半左右。

综合六个模型，詹姆斯排在 `276 人中的第 56 名`（`+0.71σ`）。他的实际 EPM 是 `+1.92`，BPM 是 `+4.3`，AWS Leverage 是 `2.58`。让我意外的是，用 32.6 万回合算出的 RAPM 是 `+1.14`，光是防守这一项（DRAPM）就有 `+1.29`。

<span class="only-hover">指向</span><span class="only-touch">点一下</span> <a class="act" href="#nba-impact" data-do="matrix">8 项指标矩阵</a>里的格子（DARKO、LEBRON 和 AWS Leverage 没有放进去，因为我只有 21 到 25 名球员的数据）：BPM 和 ESPN 净得分与短期投篮表现（`SMOE`）的相关系数都是 `ρ = 0.54`，纯粹基于回合的 RAPM 只有 `ρ = 0.13`。

看<a class="act" href="#nba-impact" data-do="pick-edey">扎克·埃迪</a>（RAPM +5.35，BPM −0.6）这两个指标一正一负。再看<a class="act" href="#nba-impact" data-do="pick-sabonis">多曼塔斯·萨博尼斯</a>（BPM +2.4，RAPM −2.67），正好反过来。

打开<a class="act" href="#nba-impact" data-do="daily">每日走势</a>，能看到文班亚马（+3.20）和库珀·弗拉格（+2.87）往上走，詹姆斯的金线缓缓下滑（−0.66）；旁边是今年 5 月、2025–26 季后赛里升幅最大的几个人（唐斯 +3.86，阿杰·米切尔 +3.58，迪伦·哈珀 +3.35）。

## 位置已死，取而代之的是七类球风 {#positions-are-dead-seven-behavioral-worlds-replaced-them}

<figure class="fig wide nba" id="nba-archetypes" data-src="{{ '/assets/data/nba/archetypes_defense.json' | relative_url }}" style="--reserve: 465px">
  <div class="nba-body"></div>
  <figcaption>从 327 名轮换球员中选一人，看角落里的六轴雷达图。阴影圈住的是打法相近的球员。我用了 2025–26 常规赛的 29 项身体、追踪、出手区域和拼抢数据，加上 Synergy 进攻类型占比，做主成分分析（PCA），没用位置标签。文班亚马和当时还在湖人的詹姆斯都分进了 12 人的“独角兽枢纽内线”组。另一张图可以看 2025–26 赛季每个人防哪些位置，还能比较 2026–27 赛季各队的防守运气。</figcaption>
</figure>

技术统计表上的位置从 `PG` 排到 `C`。可到了场上，中锋尼古拉·约基奇能像控卫一样组织进攻，切特·霍姆格伦每个位置都能防。我把年龄和位置去掉，用 PCA 把 2025–26 常规赛的 29 项标准化身体、追踪、出手区域和拼抢数据，以及 Synergy 进攻类型占比归纳成几个指标，再用 K-Means 把打法相近的球员分到一起。

七组当中，十二名<a class="act" href="#nba-archetypes" data-do="hub-bigs">独角兽枢纽内线</a>的平均 EPM 最高（+3.23）。接下来是主要持球发动机（+1.08）和<a class="act" href="#nba-archetypes" data-do="rim-anchors">垂直护筐内线</a>（+0.83），后者包括杰伦·杜伦、贾勒特·阿伦、尼米亚斯·奎塔和多诺万·克林根。低使用率的外线射手（−0.93）和 3D 球员（−1.21）平均排名靠后，不过其中也有人防守出色。

在这十二个人里找那颗金色菱形。那是<a class="act" href="#nba-archetypes" data-do="lebron-world">勒布朗·詹姆斯</a>。那是他职业生涯的第 23 个赛季，当时他还在湖人。他和身高 7 英尺 4 英寸的文班亚马、约基奇、字母哥、恩比德分到了一组。他们都有打内线的身板，也都能靠传球组织进攻。

切到<a class="act" href="#nba-archetypes" data-do="defense">防守：换防与运气</a>，圆点外的三种颜色表示球员在 2025–26 赛季防守后卫、前锋、中锋各占多少。我用香农熵衡量对位有多平均。三类各占三分之一（33/33/33）时，得分是 `1.00`。

<a class="act" href="#nba-archetypes" data-do="def-wemby">文班亚马</a>的得分接近满分（`0.99`），对位后卫占 27%，前锋占 39%，中锋占 34%。他的 D-EPM 全联盟最高（+4.94）。对手在篮下面对他的命中率是 48.4%，面对<a class="act" href="#nba-archetypes" data-do="def-queta">尼米亚斯·奎塔</a>（DRAPM +3.47）是 40.0%。

<a class="act" href="#nba-archetypes" data-do="def-lebron">詹姆斯</a>在第 23 季的对位均衡度是 `0.87`（后卫 `42%`，前锋 `47%`，中锋 `11%`）。对手在篮下面对他投进了 76%。他的 DRAPM（`+1.29`）用的是两个赛季的数据。

<span class="only-hover">指向</span><span class="only-touch">点</span> 2026–27 运气审计里的任意球队。圣安东尼奥、波士顿和底特律把对手的出手质量压到平均以下，对手的实际命中率又比预期低了 2.5 到 3 个百分点。明尼苏达防守效率第一（105.5），对手的命中率比预期低了 5.74 个百分点。

## 2.217 亿美元的墙 {#the-2217-million-wall}

<figure class="fig wide nba" id="nba-cap" data-src="{{ '/assets/data/nba/cap.json' | relative_url }}" style="--reserve: 447px">
  <div class="nba-body"></div>
  <figcaption>比较 30 支球队的总薪资、82 场预期胜场和 2026–27 劳资协议的四条门槛。绿圈表示新秀合同盈余，琥珀色虚线圈表示伤病负担。第二张图把 400 多份合同连到老将薪资估算曲线（$6.68M + $3.77M × 预期胜场，限制在 $2M–$68M）。找找文班亚马（盈余 +$51M）和詹姆斯（拿 $3.88M、盈余 +$21M）。詹姆斯正上方是费城的几份 $50M 以上的顶薪合同。</figcaption>
</figure>

看图里超过 2.21686 亿美元的阴影区。那是 2026–27 赛季 NBA 的第二土豪线，**30 支球队没有一支越线**。越线后，球队打包薪资做交易、使用特例、签下被买断的球员都会受限，七年后的一个首轮签也会被冻结。

七支球队距这条线只差约 100 万到 800 万美元。最接近的是<a class="act" href="#nba-cap" data-do="wall-orl">奥兰多</a>（2.2056 亿美元）和纽约（2.2040 亿），接着是金州（2.1976 亿）、丹佛（2.1914 亿）、<a class="act" href="#nba-cap" data-do="wall-okc">俄克拉荷马城</a>（2.1806 亿）、明尼苏达（2.1533 亿）和菲尼克斯（2.1378 亿）。俄克拉荷马城因伤缺阵的场次合计已达 123 人次，联盟最多。

打开<a class="act" href="#nba-cap" data-do="market-rookie">合同盈余</a>。我用 252 份非新秀合同拟合出一条老将价格曲线：`$6.68M` 起步，每多一个预计胜场加 `$3.77M`。

排在最前面的是 22 岁的维克托·文班亚马：合同 1,687 万美元，打出约 6,800 万美元的价值，盈余 5,110 万。6,800 万是模型设的上限，不封顶的话大约是 7,700 万。

<a class="act" href="#nba-cap" data-do="wall-sas">圣安东尼奥</a>的薪资表上还有迪伦·哈珀（+2,060 万）和斯蒂芬·卡斯尔（+1,990 万）。这支胜率折合全季 67 胜的球队，所有新秀合同加起来，估计有**将近 9,700 万美元的盈余**。老将里领先的是尼米亚斯·奎塔（+2,610 万）、泰·杰罗姆（+2,550 万）和谢伊·吉尔杰斯-亚历山大（+2,430 万）。

再看 <a class="act" href="#nba-cap" data-do="market-lebron">41 岁、合同 388 万美元的勒布朗·詹姆斯</a>。模型给他的估值是 `2,500 万美元`（**盈余 `2,110 万美元`**，NBA 30 岁以上非新秀合同里最划算的一份）。打开<a class="act" href="#nba-cap" data-do="market-albatross">负资产合同</a>，在他正上方能看到两名队友杰伦·布朗（−3,800 万）和乔尔·恩比德（−2,360 万）。

开头那两个被算法分到一组的人，合同却截然不同。圣安东尼奥用新秀合同签下了 22 岁的文班亚马，费城花 388 万美元请来了 41 岁的詹姆斯。12 月 2 日，所有球队都把薪资控制在同一条线下。再看这两笔钱，能换来这样的进攻组织者，尤其划算。

<details class="nba-methods" markdown="1">
<summary>数据湖仓、模型、数据泄漏排查和可下载的文件</summary>

**数据来源。**我在本地 DuckDB 里做分析，共 `71` 张表、`2,763,152` 行。**2026 年 12 月 2 日**的快照汇集了九条公开数据管线的数据。

**SportsDataverse** 的 Parquet 镜像有 `185` 个文件，包括 NBA.com 全部 12 张光学追踪表、Synergy 进攻类型、对位、拼抢数据、阵容、`288,059` 次出手、`339,714` 个回合、选秀联合试训、伤病报告和 ESPN 逐回合记录。

从 **Bill Mill 每晚更新的远程 DuckDB**，我取了`实际与预期 EPM`、`每日 EPM`、`OpenRAPM`、`Cleaning the Glass` 球队汇总、`ESPN 净得分`、薪资、盘口和轮换。

我还用了 **PBPStats** 的实时 JSON API、**Shufinskiy** 的存档和 **ESPN Live** 的排名。**Basketball-Reference** 提供了 `BPM`/`VORP`、截至 `2031–32` 赛季的薪资和 85 年历史数据。

`2025–26` 赛季的收盘让分盘来自 **Hugging Face**（`1,315` 场，`ROC-AUC = 0.7582`，`Brier = 0.1970`）。我还在浏览器里核对了 2026–27 赛季的公开榜单，包括 **AWS *Inside the Game***（`Gravity`、`Shot Difficulty`、`Leverage`）、**`DARKO`**、**`nbarapm.com`** 和 **`BBall Index LEBRON`**。

**（1）预期投篮价值（`xFG%`）。**我去掉了 V3 里会泄漏结果的 `action_type` 和 `score_home/away`，保留了出手前就知道的场上位置、时间压力和 `sub_type` 投篮动作。

我用 `HistGradientBoostingClassifier` 对 `288,059` 次出手做五折分层交叉验证。每一折的预测都只用另外几折训练（`ROC-AUC = 0.6621`，`Brier = 0.2238`）。再和 AWS 用 60 Hz、29 个关节的姿态数据算出的 `xFG%` 对照，得到 `r = 0.948`，`n = 25`。

**（2）多赛季 RAPM。**去掉垃圾时间，留下 `326,174` 个场上十人都已知的回合，做稀疏 L2 回归（`λ = 2600`）。`2025–26` 权重为 `0.70`，`2026–27` 为 `1.00`。主场优势每百回合 `+1.84` 分。我还单独拟合了 `eFG`、`TOV` 和 `ORB` 的四要素 RAPM。

**（3）球风分类。**我选取 `2025–26` 赛季的 `327` 名轮换球员（`min >= 800`），用了 `29` 项身体、追踪、出手区域和拼抢数据，以及每个人的 Synergy 进攻类型占比。去掉位置标签后，依次跑 `StandardScaler → PCA (10 PCs, 88.3%) → K-Means (k = 7)`。

防守对位分布、护筐数据和 D-EPM 同样来自 `2025–26`（`min >= 1000`）。DRAPM 是（2）中两个赛季的拟合结果。

**（4）合同盈余。**我用 `252` 名拿非新秀合同的老将（`salary >= $2M`）的薪资和 82 场预计胜场，以普通最小二乘法（OLS）拟合价格曲线。估出的公允价值限制在 `$2M`–`$68M`。

最后把各队薪资和 `2026–27` 劳资协议的门槛比较。工资帽是 `$164.961M`，奢侈税线是 `$200.428M`，第一土豪线是 `$209.015M`，第二土豪线是 `$221.686M`。

[联盟与 12 年数据（JSON）]({{ '/assets/data/nba/league.json' | relative_url }}) · [28.8 万次出手的六边形球场与 SMOE（JSON）]({{ '/assets/data/nba/shots.json' | relative_url }}) · [球员影响力模型（JSON）]({{ '/assets/data/nba/impact.json' | relative_url }}) · [球风分类与防守（JSON）]({{ '/assets/data/nba/archetypes_defense.json' | relative_url }}) · [第二土豪线薪资与盈余（JSON）]({{ '/assets/data/nba/cap.json' | relative_url }}) · [数据来源审计（JSON）]({{ '/assets/data/nba/sources.json' | relative_url }})

</details>
