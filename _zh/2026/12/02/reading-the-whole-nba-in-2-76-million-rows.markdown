---
layout: post
title: "用 276 万行数据读懂整个 NBA"
description: >-
  一个 71 张表的数据库，装下 2025–26 和 2026–27 两个赛季的 NBA：288,059 次出手、九个影响力模型、41 岁的勒布朗·詹姆斯，还有一条 30 支球队都没跨过的薪资线。
summary: 两个 NBA 赛季里的出手、影响力模型、球员类型和合同。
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

十月份，我把[勒布朗·詹姆斯的二十三个赛季]({{ site.baseurl }}/zh{% post_url 2026-10-25-making-the-goat-case-for-lebron-james %})装进一个浏览器标签页，看一位超级巨星怎样随着比赛的变化调整自己。这一次，我想一口气看完整个联盟。2026 年 12 月 2 日，我把能拿到的公开 NBA 数据全部拉进本地的一个 DuckDB 数据湖仓：71 张表，2,763,152 行，覆盖已经打完的 2025–26 赛季和正在进行的 2026–27 赛季。里面有 288,059 次带坐标的出手、326,174 个去掉垃圾时间的十人同场回合、全部十二类光学追踪数据、Synergy 进攻类型、防守对位、拼抢数据、伤病报告、收盘盘口、账面上的每一份薪水，还有九个影响力模型，其中包括 AWS 的 *Inside the Game*。

71 张表摆到一起，一条完整的故事线就浮了出来，两头各站着一个不可思议的异类，年龄相差十九岁。如今的 NBA 同时撞上了两堵硬墙。一堵在战术上：防守终于追上了单纯靠三分算账的打法，逼得进攻方重新去抢前场篮板。另一堵在薪资上：2.21686 亿美元的第二土豪线像一道悬崖，今年秋天三十支球队没有一支跨过去。联盟夹在两堵墙中间，正被一个 22 岁、身高 7 尺 4 寸、还拿着新秀合同的“外星人”改写，他几乎在每个影响力模型里都排第一。与此同时，41 岁的**勒布朗·詹姆斯**打到了第 24 个赛季，在费城拿着 388 万美元的合同，就是不肯从年龄曲线的边缘掉下去。如果按打法给上赛季的球员分类，这两个人会落在同一组。

下面每张图都直接在你的浏览器里运行，数据是从这个湖仓整理出来的 452 KB 静态 JSON，没有用任何图表库。五张图里，绯红色始终是文班亚马，金色（`★`）始终是詹姆斯。

## 场上的几何翻转了 {#the-geometry-flipped}

<figure class="fig wide nba" id="nba-league" data-src="{{ '/assets/data/nba/league.json' | relative_url }}" style="--reserve: 441px">
  <div class="nba-body"></div>
  <figcaption>去掉垃圾时间后，三十支球队的攻防效率分布。<span class="only-hover">指向</span><span class="only-touch">点</span>任意球队，可以单独看它的五人阵容和运气连线；按“看运气偏移”，战绩与真实水平之间的差距会动起来（詹姆斯所在的费城标成金色）；也可以切换标签，看 12 年里前场篮板的反转，以及 Synergy 23.3 万个回合里各类进攻的效率排行。</figcaption>
</figure>

十年来，篮球数据分析的信条一句话就能说完：多投三分，放弃中距离，前场篮板一个人也别去抢，免得被人打反击。打开 <a class="act" href="#nba-league" data-do="history">12 年变迁</a>，就能看到这条信条在哪里拐了弯。三分出手一直在涨，从 2015–16 赛季的场均 24.1 次涨到今年秋天创纪录的 37.8 次，占全部出手的 43.1%，联盟每百回合得分也因此多了将近 8 分。前场篮板原先在场均 10 个上下徘徊，2017–18 赛季降到 9.7 个，2020–21 赛季是 9.8 个，之后年年上升：到 2025–26 赛季累计涨了 16%，达到 11.4 个；到 2026–27 赛季初累计涨了 21%，达到 11.9 个。远投带来长篮板，再让爆发力强的锋线冲进被拉开的防守，补篮就成了篮球场上效率第三高的进攻方式。

这个排序在<a class="act" href="#nba-league" data-do="synergy">各类进攻的效率</a>里看得很清楚，数据来自 23.3 万个 Synergy 回合。空切（每回合 1.319 分）、转换进攻（1.139）、补篮（1.130）和挡拆顺下（1.125），都远远高于挡拆持球人自己创造的进攻（0.881）。除非你手里有谢伊·吉尔杰斯-亚历山大：他打了 578 次挡拆，每回合拿到 1.199 分。

再回到正在进行的 2026–27 赛季。十二月初的胜负里有很多噪声，把它和真实水平分开，排名马上就乱了。点开<a class="act" href="#nba-league" data-do="team-phi">费城</a>：詹姆斯的新东家 17 胜 5 负，预期胜场却只有 11.8 场，靠运气多赢了 5.2 场，是全 NBA 最长的一条偏移线，球队 EPM 只有 −0.04。不过詹姆斯自己在场时，净效率是稳稳的 +3.6。对比一下<a class="act" href="#nba-league" data-do="team-bos">波士顿</a>：13 胜 8 负，球队 EPM +7.63 排第二，却比预期少赢 2.7 场。再看<a class="act" href="#nba-league" data-do="team-sas">圣安东尼奥</a>：17 胜 5 负，净效率 +12.2，照这个势头能赢 67.0 场。马刺的命中率比出手质量应有的水平还*低* 2.43 个百分点，照样横扫联盟。

## 一次出手到底值多少 {#what-a-shot-is-actually-worth}

<figure class="fig wide nba" id="nba-shots" data-src="{{ '/assets/data/nba/shots.json' | relative_url }}" style="--reserve: 473px">
  <div class="nba-body"></div>
  <figcaption>可以拖动的 3D 球场投篮地形图，用 2025–27 两季全部 288,059 次带坐标的出手搭成。棱柱越高，出手越多；颜色表示每次出手的预期得分，看单个球星时则表示命中率与 NBA 同区域基线的差距；抛物线把出手最多的区域连到篮筐。你可以细看詹姆斯的篮下山脊（球星图合并了 2025–26 和 2026–27 两季），可以压平成 2D 俯视图，也可以切到“投篮手感”和 AWS 对照。</figcaption>
</figure>

稳定的出手创造能力和一时手热是两回事。为了把它们分开，我用全部 288,059 次出手训练了一个五折、折外预测的梯度提升 `xFG%` 模型。第一次跑出来是不可能的 `ROC-AUC = 1.000`，典型的数据泄漏：NBA V3 投篮日志悄悄把是否命中写进了 `action_type`，投丢时又把 `score_home` 留空。去掉这两项，剩下的只有出手前的几何位置、时间压力和投篮动作（`ROC-AUC = 0.662`，`Brier = 0.224`）。打开<a class="act" href="#nba-shots" data-do="aws">对照 AWS：r = 0.948</a>：AWS 公开的投篮难度榜上有 25 名球员，我的模型给出的平均 `xFG%` 与他们的相关系数是 r = 0.948；去掉唯一的离群点锡安·威廉森，是 0.915。官方 *Inside the Game* 的数字背后是 60 Hz、29 个关节的姿态追踪，我的模型一点都没用到。

转动<a class="act" href="#nba-shots" data-do="league">全联盟的地形图</a>，现代篮球的空间就成了一片山川：篮下是绯红的山脊，每次出手的预期得分超过 1.35；两个底角是暖色的堡垒，大约 1.14；中距离是一片下沉的灰蓝色谷地，大约 0.86。接着把 3D 球场切到单个球星。点<a class="act" href="#nba-shots" data-do="star-lebron">勒布朗·詹姆斯</a>（2025–27 两季共 1,312 次出手，本赛季 211 次）：41 岁的他，**2026–27 赛季仍有 42.2% 的出手在篮下**，在篮筐下方堆起一座高高的绯红堡垒（真实命中率 `59.1%`），没有退到中距离去跳投。旁边的<a class="act" href="#nba-shots" data-do="star-luka">卢卡·东契奇</a>，出手难度在 AWS 榜上的高产球员里最高（预期命中率 38.9%，牵制力 18.8 排第一），仍然比预期多拿 49.4 分。赛季初投篮把握最好的是<a class="act" href="#nba-shots" data-do="star-spencer">卡姆·斯宾塞</a>（SMOE +17.4%，多得 56.4 分）和<a class="act" href="#nba-shots" data-do="star-curry">斯蒂芬·库里</a>（+12.5%）。手感冰冷、有望回升的则是<a class="act" href="#nba-shots" data-do="star-embiid">乔尔·恩比德</a>（−43.6）和布兰登·米勒（−51.6）。

## 一个异类拿下九个模型里的七个第一，另一个 41 岁还在打 {#one-outlier-topping-seven-of-nine-models-and-one-still-going-at-41}

<figure class="fig wide nba" id="nba-impact" data-src="{{ '/assets/data/nba/impact.json' | relative_url }}" style="--reserve: 493px">
  <div class="nba-body"></div>
  <figcaption>可以拖动的 3D 影响力雕塑，包含 2026–27 赛季全部 276 名合格球员。它能在三种形态之间实时变形：预期 EPM、我用 326,174 个回合自建的岭回归 RAPM，以及 19 到 42 岁的代际拱形，方便对比文班亚马和詹姆斯。你也可以打开可交互的 8 项指标斯皮尔曼矩阵和每日走势。图中用的是赛季年龄：詹姆斯（12 月 30 日前 41 岁）画在 42 岁，文班亚马（1 月 4 日前 22 岁）画在 23 岁。</figcaption>
</figure>

谁在带来胜利？我想知道各种综合影响力指标的答案是否一致。于是我用 2025–27 两季全部 326,174 个去掉垃圾时间的十人同场回合，拟合了一个零先验的岭回归 RAPM（主场优势为每百回合 +1.84 分），再把它和实际 EPM、预期 EPM、OpenRAPM、ESPN 净得分、Basketball-Reference BPM、DARKO DPM、BBall Index LEBRON 以及 AWS Leverage 放到一起。

在“预期 EPM”和 <a class="act" href="#nba-impact" data-do="morph-rapm">32.6 万回合 RAPM</a> 之间来回切换，整个联盟会在三维空间里弹动，只有一座绯红的方尖碑始终孤零零地立在树冠之上。<a class="act" href="#nba-impact" data-do="pick-wemby">维克托·文班亚马</a>的实际 EPM 第一（+11.14），预期 EPM 第一（+12.08），OpenRAPM 第一（+10.13），我自建的 32.6 万回合岭回归 RAPM 第一（+8.25，其中防守 +5.48），LEBRON 第一（+9.33），BPM 第一（+16.2），DARKO 并列第一（+7.0），AWS 防守 Leverage 也是第一（2.35）。他的综合分是 +4.59σ，比第二名斯蒂芬·库里（+3.52σ）高出一个标准差还多，第三名是卢卡·东契奇（+2.98σ）。只有 ESPN 净得分他输给库里排第二，AWS 总 Leverage 排第四。

现在点 <a class="act" href="#nba-impact" data-do="morph-age">19→42 岁</a>，看同样的 276 个小球飞成一道代际拱形。22 岁的文班亚马顶破了天花板，38 岁的库里（+3.52σ）不理会地心引力。再往最右边的地平线看：**<a class="act" href="#nba-impact" data-do="pick-lebron">勒布朗·詹姆斯</a>独自站在 41 岁的位置上**，比 NBA 第二年长的轮换球员艾尔·霍福德（40 岁）还大一岁半左右。在六个模型的综合排名里，他仍是 `276 人中的第 56 名`（`+0.71σ`，实际 EPM `+1.92`，BPM `+4.3`，AWS Leverage `2.58`）。更让人意外的是，他的 32.6 万回合 RAPM（`+1.14`）现在*靠防守撑起来*（DRAPM `+1.29`）。

模型之间*有分歧*的地方同样清楚。<span class="only-hover">指向</span><span class="only-touch">点一下</span> <a class="act" href="#nba-impact" data-do="matrix">8 项指标矩阵</a>里的格子（DARKO、LEBRON 和 AWS Leverage 没有放进去，因为我只有 21 到 25 名球员的数据）：BPM 和 ESPN 净得分与短期投篮表现（`SMOE`）的相关系数都是 `ρ = 0.54`，纯粹基于回合的 RAPM 只有 `ρ = 0.13`。这就把两类球员分开了：一类被技术统计低估，比如<a class="act" href="#nba-impact" data-do="pick-edey">扎克·埃迪</a>（RAPM +5.35，BPM −0.6）；一类被技术统计高估，比如<a class="act" href="#nba-impact" data-do="pick-sabonis">多曼塔斯·萨博尼斯</a>（BPM +2.4，RAPM −2.67）。打开<a class="act" href="#nba-impact" data-do="daily">每日走势</a>，能看到文班亚马（+3.20）和库珀·弗拉格（+2.87）往上走，詹姆斯的金线缓缓下滑（−0.66）；旁边是今年 5 月、2025–26 季后赛里升幅最大的几个人（唐斯 +3.86，阿杰·米切尔 +3.58，迪伦·哈珀 +3.35）。

## 位置已死，取而代之的是七类球风 {#positions-are-dead-seven-behavioral-worlds-replaced-them}

<figure class="fig wide nba" id="nba-archetypes" data-src="{{ '/assets/data/nba/archetypes_defense.json' | relative_url }}" style="--reserve: 465px">
  <div class="nba-body"></div>
  <figcaption>默认视图：全部 327 名轮换球员的无监督 PCA 星图，用 2025–26 常规赛数据算出（29 个身体、追踪、出手区域和拼抢特征，加上 Synergy 进攻类型占比，不含任何位置标签），配有半透明的领地轮廓和角落里实时更新的六轴雷达图。文班亚马和当时还在湖人的詹姆斯，都落在 12 人的“独角兽枢纽内线”里。第二个视图：用后卫、前锋、中锋三色光环表示 2025–26 赛季防守者的换防能力，另有可交互的 2026–27 球队防守运气审计。</figcaption>
</figure>

技术统计表至今仍给球员盖上 `PG` 到 `C` 的章，可是尼古拉·约基奇像控卫一样发起进攻，切特·霍姆格伦每个位置都能防。我用 2025–26 常规赛数据（29 个标准化的身体、追踪、出手区域和拼抢特征，加上 Synergy 进攻类型占比，不带位置和年龄标签）跑了 PCA 和 K-Means，联盟分成七类球风，价值相差悬殊。最上面只有十二名<a class="act" href="#nba-archetypes" data-do="hub-bigs">独角兽枢纽内线</a>，平均 EPM 为 +3.23；往下是主要持球发动机（+1.08）和<a class="act" href="#nba-archetypes" data-do="rim-anchors">垂直护筐内线</a>（+0.83，如杰伦·杜伦、贾勒特·阿伦、尼米亚斯·奎塔和多诺万·克林根）。低使用率的外线射手（−0.93）和 3D 球员（−1.21）贴近底部，除非防守是顶级水准。

仔细看这个 12 人的绯红轮廓：7 尺 4 寸的文班亚马、尼古拉·约基奇、扬尼斯·阿德托昆博和乔尔·恩比德身边，有一颗金色菱形，那是**<a class="act" href="#nba-archetypes" data-do="lebron-world">勒布朗·詹姆斯</a>**。拿掉位置标签之后，算法发现他上赛季（生涯第 23 季，效力湖人）的打法和联盟里那些独角兽巨人同属一类：既有身材，又能组织。

切到<a class="act" href="#nba-archetypes" data-do="defense">防守：换防与运气</a>，每名防守者的圆点外都有一圈三色光环，表示他在 2025–26 赛季防守后卫、前锋、中锋各占多少。我用香农熵衡量对位有多平均（`1.00` 表示刚好 33/33/33）。<a class="act" href="#nba-archetypes" data-do="def-wemby">文班亚马</a>近乎完全平均（熵 `0.99`：27% 后卫，39% 前锋，34% 中锋），同时 D-EPM 全联盟最高（+4.94），对手在篮下面对他的命中率是 48.4%。<a class="act" href="#nba-archetypes" data-do="def-queta">尼米亚斯·奎塔</a>把篮下命中率压到 40.0%，DRAPM 是 +3.47。<a class="act" href="#nba-archetypes" data-do="def-lebron">詹姆斯</a>在第 23 季的换防熵仍有 `0.87`（`42%` 后卫，`47%` 前锋，`11%` 中锋，DRAPM `+1.29`），不过对手在篮下面对他投进了 76%。<span class="only-hover">指向</span><span class="only-touch">点</span> 2026–27 运气审计里的任意球队，可以看到圣安东尼奥、波士顿和底特律把对手的出手质量压到平均以下，不过它们各自也沾了对手手冷的光，得了 2.5 到 3 个百分点的便宜。明尼苏达防守效率第一（105.5），靠的是对手手冷，命中率比应有的低了 5.74 个百分点。

## 2.217 亿美元的墙 {#the-2217-million-wall}

<figure class="fig wide nba" id="nba-cap" data-src="{{ '/assets/data/nba/cap.json' | relative_url }}" style="--reserve: 447px">
  <div class="nba-body"></div>
  <figcaption>默认视图：30 支球队的总薪资、82 场预期胜场，以及 2026–27 劳资协议的四条门槛。绿色光环表示新秀合同带来的盈余，琥珀色虚线环表示伤病负担。第二个视图：400 多份合同，每份用一根弹性细线连到老将的市场公允曲线（$6.68M + $3.77M × 预期胜场，限制在 $2M–$68M）。文班亚马盈余 +$51M，詹姆斯拿 $3.88M、盈余 +$21M，正上方就是费城那几份 $50M 以上的顶薪。</figcaption>
</figure>

战术的故事，最后要到账本里见真正的大魔王。跨过 2026–27 赛季的第二土豪线（2.21686 亿美元），球队就不能合并薪水做交易，不能用交易特例和中产特例，不能签买断球员，七年后的首轮选秀权还会被冻结。看右边绯红的斜线区：**三十支球队，没有一支越线。**花钱最多的七支球队是<a class="act" href="#nba-cap" data-do="wall-orl">奥兰多</a>（2.2056 亿美元）、纽约（2.2040 亿）、金州（2.1976 亿）、丹佛（2.1914 亿）、<a class="act" href="#nba-cap" data-do="wall-okc">俄克拉荷马城</a>（2.1806 亿，伤缺 123 人次，联盟最多）、明尼苏达（2.1533 亿）和菲尼克斯（2.1378 亿）。它们全都停在离悬崖一百万到八百万美元的地方。第二土豪线一夜之间成了硬工资帽。

打开<a class="act" href="#nba-cap" data-do="market-rookie">合同盈余</a>，看看硬工资帽怎样改变球员的价值。我用 252 份非新秀合同拟合出一条老将价格曲线：`$6.68M` 起步，每多一个预计胜场加 `$3.77M`。在硬工资帽下，最划算的是新秀合同上的球星，还有被低估的老将。排在最前面的是 22 岁的维克托·文班亚马：合同 1,687 万美元，打出约 6,800 万美元的价值，盈余 5,110 万。6,800 万是模型设的上限，不封顶的话大约是 7,700 万。<a class="act" href="#nba-cap" data-do="wall-sas">圣安东尼奥</a>的薪资表上还有迪伦·哈珀（+2,060 万）和斯蒂芬·卡斯尔（+1,990 万）。**一支按 67 胜节奏前进的争冠球队，手里握着将近 9,700 万美元的新秀合同盈余。**老将里领先的是尼米亚斯·奎塔（+2,610 万）、泰·杰罗姆（+2,550 万）和谢伊·吉尔杰斯-亚历山大（+2,430 万）。而在最底下那层货架上闪光的，是 <a class="act" href="#nba-cap" data-do="market-lebron">41 岁、合同 388 万美元的勒布朗·詹姆斯</a>。他打出了 `2,500 万美元`的公允价值（**盈余 `2,110 万美元`**，NBA 30 岁以上非新秀合同里最划算的一份），贴补着<a class="act" href="#nba-cap" data-do="market-albatross">负资产合同</a>里正好在他上方的两位队友：杰伦·布朗（−3,800 万）和乔尔·恩比德（−2,360 万）。

把五张图放在一起，2026–27 赛季的 NBA 就像一道横跨两个时代、从未中断的优化题。防守追上了单纯堆三分的打法，进攻用前场篮板回应，劳资协议把总薪资封在 2.217 亿美元。一位 41 岁的国王拿着 388 万美元的合同，又找到一种战胜时间的办法。而一个 22 岁、7 尺 4 寸、还在新秀合同上的外星人，刚刚把整道题掀了个底朝天。

<details class="nba-methods" markdown="1">
<summary>数据湖仓、模型、数据泄漏排查和可下载的文件</summary>

所有分析都在本地的 DuckDB 数据湖仓上完成（`71` 张表，`2,763,152` 行，快照日期 **2026 年 12 月 2 日**），由九条公开数据管线汇成：**SportsDataverse** 的 Parquet 镜像（`185` 个文件，包括 NBA.com 全部 12 张光学追踪表、Synergy 进攻类型、对位、拼抢数据、阵容、`288,059` 次出手、`339,714` 个回合、选秀联合试训、伤病报告和 ESPN 逐回合记录）；**Bill Mill 每晚更新的远程 DuckDB**（`实际与预期 EPM`、`每日 EPM`、`OpenRAPM`、`Cleaning the Glass` 球队汇总、`ESPN 净得分`、薪资、盘口和轮换）；**PBPStats** 实时 JSON API；**Shufinskiy** 的存档；**Basketball-Reference**（`BPM`/`VORP`、直到 `2031–32` 的薪资、85 年历史数据）；**ESPN Live** 排名；**Hugging Face** 上 `2025–26` 赛季的收盘让分盘（`1,315` 场，`ROC-AUC = 0.7582`，`Brier = 0.1970`）。此外还有在浏览器里核对过的 2026–27 公开榜单，来自 **AWS *Inside the Game***（`Gravity`、`Shot Difficulty`、`Leverage`）、**`DARKO`**、**`nbarapm.com`** 和 **`BBall Index LEBRON`**。

**模型：**（1）*无泄漏的预期投篮价值（`xFG%`）*：对 `288,059` 次出手做五折分层、折外预测的 `HistGradientBoostingClassifier`，使用出手前的球场几何、时间压力和 `sub_type` 投篮动作，去掉了 V3 中 `action_type` 和 `score_home/away` 的泄漏（`ROC-AUC = 0.6621`，`Brier = 0.2238`；与 AWS 60 Hz、29 关节姿态 `xFG%` 对照，`r = 0.948`，`n = 25`）。（2）*自建多赛季岭回归 RAPM*：在 `326,174` 个去掉垃圾时间的十人同场回合上做稀疏 L2 回归（`λ = 2600`；`2025–26` 权重 `0.70`，`2026–27` 权重 `1.00`，主场优势每百回合 `+1.84` 分），另外单独拟合了 `eFG`、`TOV` 和 `ORB` 的四要素 RAPM。（3）*无监督球风分类*：对 `2025–26` 赛季的 `327` 名轮换球员（`min >= 800`）跑 `StandardScaler → PCA (10 PCs, 88.3%) → K-Means (k = 7)`，使用 `29` 个身体、追踪、出手区域和拼抢特征，加上每名球员的 Synergy 进攻类型占比，不含任何位置标签。防守对位分布、护筐数据和 D-EPM 同样来自 `2025–26`（`min >= 1000`）；DRAPM 是（2）中两个赛季的拟合结果。（4）*合同盈余*：用 `252` 名非新秀合同的老将（`salary >= $2M`）对预计 82 场胜场做 OLS 价格曲线，公允价值限制在 `$2M`–`$68M`，再对照 `2026–27` 劳资协议的门槛（工资帽 `$164.961M`，奢侈税线 `$200.428M`，第一土豪线 `$209.015M`，第二土豪线 `$221.686M`）。

[联盟与 12 年数据（JSON）]({{ '/assets/data/nba/league.json' | relative_url }}) · [28.8 万次出手的六边形球场与 SMOE（JSON）]({{ '/assets/data/nba/shots.json' | relative_url }}) · [球员影响力模型（JSON）]({{ '/assets/data/nba/impact.json' | relative_url }}) · [球风分类与防守（JSON）]({{ '/assets/data/nba/archetypes_defense.json' | relative_url }}) · [第二土豪线薪资与盈余（JSON）]({{ '/assets/data/nba/cap.json' | relative_url }}) · [数据来源审计（JSON）]({{ '/assets/data/nba/sources.json' | relative_url }})

</details>
