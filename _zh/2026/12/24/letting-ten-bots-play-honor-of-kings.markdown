---
layout: post
title: "让十个机器人打王者荣耀"
series: games
summary: "几百场全机器人对局，看浏览器版王者荣耀里发生了什么。"
description: >-
  我在浏览器里重做了 5v5 游戏王者荣耀，然后让里面的机器人自己打了几百场。看一场比赛，看看它们都在干什么。
tags: [game-development, simulation, game-ai, moba]
image: /assets/social/letting-ten-bots-play-honor-of-kings.png
date: 2026-12-24 12:30:00 -0500
excerpt: >-
  我的浏览器版王者荣耀不用画面、不用玩家，也能打完一整场 5v5。于是我让十个机器人互相打了几百场，看它们做什么、漏掉什么，以及一场比赛到什么时候就算定了。
links:
  - title: 试玩
    url: https://teozeng.dev/web-honor-of-kings/
  - title: 源码
    url: https://github.com/Sir-Teo/web-honor-of-kings
styles:
  - /assets/css/quiet.css
  - /assets/css/web-hok.css
scripts:
  - /assets/js/web-hok.js
---

王者荣耀是五人对五人的游戏，每个玩家操作一名英雄。你跟着小兵沿路推进，按顺序拆掉防御塔，打碎对面尽头的水晶就赢了。我做了一个[在浏览器标签页里运行的版本](https://teozeng.dev/web-honor-of-kings/)，有 21 名英雄，其余九个位置由机器人补上。

决定比赛怎么发展的那部分代码并不需要屏幕。它把所有东西一步一步往前推，比赛里的每一秒走三十步，画面由别的代码负责。所以我可以把玩家拿掉，让机器人也坐上那个位置，在命令行里跑完整场比赛。下面就是一场。

<figure class="fig wide quiet hk" id="hk-match" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>一场完整的比赛，十个机器人，没有人在玩，从上往下看。圆是英雄，方块是防御塔，还剩多少血就填到多高。小点是小兵，叉是英雄倒下的地方，虚线方块是已经倒掉的塔。点一名英雄就能跟着它，沿着经济曲线拖动可以前后移动时间。曲线上下的记号是击杀和防御塔，蓝方的在上，红方的在下。</figcaption>
</figure>

我挑这场，是因为赢的是“不该赢”的那一队。红方几乎从一开始就领先：半分钟内连拿两只大型野怪，<a class="act" href="#hk-match" data-go='{"t":316.5}'>5:16</a> 时已经领先 3,500 经济。<a class="act" href="#hk-match" data-go='{"t":780}'>13:00</a> 时领先超过 9,000，蓝方基地前的三座塔也全没了。但红方始终没能收尾。<a class="act" href="#hk-match" data-go='{"t":964,"speed":"slow"}'>刚过 16:00</a>，半分钟内红方死了四名英雄，蓝方从缺口走进去，17:14 打碎了水晶。整场下来，红方的击杀和经济都更多。

<a class="act" href="#hk-match" data-go='{"t":780,"fog":0}'>切换到某一方的视野</a>，大部分敌人就消失了。机器人也守同样的规矩：只能瞄准己方看得见的英雄；躲在草丛里的英雄，要等有人走进同一片草才会暴露。算上所有比赛，活着的英雄有 45% 的时间能被对方看到。

## 机器人一整天在做什么 {#what-a-bot-does-all-day}

每秒三十次，每个机器人都会从上到下看一张清单，做第一件符合条件的事。有技能要打中我吗？躲开。快死了吗？回家。队友在求援吗？接下来，打野去找野怪，走线的去找下一波兵；什么事都没有，就沿着自己的路往前走。

每场比赛里，每个机器人停在清单的哪一行，我都记了下来。

<figure class="fig wide quiet hk" id="hk-where" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>各个位置的机器人把时间花在哪里、在做什么。一个地方的墨越多，待得越久，所有位置和时段用同一把尺。蓝点是蓝方，橙点是红方，灰点是两边都去的地方。</figcaption>
</figure>

<a class="act" href="#hk-where" data-go='{"role":1,"phase":4}'>打野</a>最特别，整场 69% 的时间都在打野怪。另外四个位置过得差不多：大约三分之一的时间在走位或等待，后撤回血的时间和打架的时间差不多长。<a class="act" href="#hk-where" data-go='{"role":2,"phase":4}'>中路</a>死得最多，有 19% 的时间不在场上。躲技能只占百分之一二，却最需要做得准。

## 躲技能 {#stepping-aside}

有些技能沿直线飞，是可以躲开的。机器人要过一小会儿才能看见技能飞来，难度调的就是这一小会儿：简单是三分之一秒，标准是 0.15 秒，困难是 0.08 秒。然后，它得在技能到达之前走出那条线。

为了看看这有多大用处，我把一个机器人放在空地上，从越来越远的地方朝它放技能。

<figure class="fig wide quiet hk" id="hk-dodge" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>这里的每一发都是在游戏里实测的，每个距离七发：一发正对机器人，其余稍微偏向两边。下面的计数里，蓝点是命中，小灰点是躲开。上面的图回放其中一发，速度比实际慢一些。灰色的带子是技能扫过的地面，宽度和游戏里一样；细线是每个机器人走过的路。拖动施法者，或者点任意一个点，就能看那一发。</figcaption>
</figure>

<a class="act" href="#hk-dodge" data-go='{"shot":0}'>安琪拉的火球</a>又慢又窄，机器人只要离得够远就行：标准难度下，只有在 6 个单位以内，被打中的次数才比躲开的多。<a class="act" href="#hk-dodge" data-go='{"shot":3}'>妲己的冲击波</a>太宽，不管哪个难度，谁都来不及走出去。<a class="act" href="#hk-dodge" data-go='{"shot":2}'>后羿的大招</a>比较特别。这支箭能飞过整张地图，但又快又宽，连困难机器人也要有大约十一个单位的距离才躲得开。

简单机器人还有一个短处。别的机器人会瞄准奔跑中的英雄前方，也就是技能落地时对方会到的位置；简单机器人瞄准的是对方现在的位置。

放到整场比赛里，这有多大影响？我把其中 80 场重打了一遍，只把红方换成别的难度。对手是标准难度时，蓝方赢了其中的 36%；换成简单机器人，赢 86%；换成困难机器人，赢 40%，算不上真正的差别。所以简单确实简单得多，困难却几乎没有更难：早反应十四分之一秒，能让机器人少挨几个技能，但决定胜负的不是这个。

## 什么时候就算定了？ {#when-is-it-over}

打野怪、小兵、英雄和防御塔都给金币，金币用来买装备。双方金币和装备的总值叫“经济”。所以领先的一方更容易越领先越多。最早什么时候能看出谁会赢？

先拿几场真实的比赛试试。每场我都停在第六分钟。你可以马上猜，也可以再等等看。

<figure class="fig wide quiet hk" id="hk-call" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>从另外 599 场里随机抽出的一场。蓝方经济领先时线在中线上方，红方领先时在下方。下面的计数拿你的判断和一条简单的规则比：谁领先就押谁。</figcaption>
</figure>

再看全部 600 场。

<figure class="fig wide quiet hk" id="hk-lead" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>每条线是一场比赛，颜色是最后赢的一方。蓝方经济领先时线在中线上方，红方领先时在下方。拖动竖线选一个分钟，那时还没结束的每场比赛是一个点。</figcaption>
</figure>

早期看不出来。<a class="act" href="#hk-lead" data-go='{"min":4}'>第 4 分钟</a>领先的队最后赢 57%，比抛硬币好不了多少。<a class="act" href="#hk-lead" data-go='{"min":10}'>第 10 分钟</a>是 75%；如果领先 5,000 以上，就是 91%。<a class="act" href="#hk-lead" data-go='{"min":12}'>再过两分钟</a>却降到 68%。听起来反了，其实是一边倒的比赛这时已经打完，还在打的都是难分胜负的。

全场第一个击杀几乎说明不了什么：拿到它的队赢 52%。第一座高地塔，也就是水晶前的最后一道塔，说明的就多了，是 79%。翻盘也确实存在：<a class="act" href="#hk-lead" data-go='{"back":true}'>26% 的比赛</a>里，胜方曾经落后 3,000 经济以上。

## 哪个英雄赢得多 {#which-hero-wins}

十名英雄是随机抽的，每个位置各一名。每次抽签都打两场，第二场两队互换阵营。这样，不管在哪一边、坐哪个位置，都不会让某个英雄占便宜。

<figure class="fig wide quiet hk" id="hk-heroes" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>有这名英雄的队伍赢了多少比赛。穿过圆点的横线是真实数字应该落在的范围，100 次里有 95 次如此。竖线是五五开的 50%，范围碰到它的英雄画成灰色。点两名英雄可以比较。</figcaption>
</figure>

<a class="act" href="#hk-heroes" data-go='{"lane":"all"}'>最强和最弱的</a>都是打野。有典韦的队赢 65%，他平均每场只死 1.5 次；有云缨的队只赢 35%。<a class="act" href="#hk-heroes" data-go='{"lane":"Mid Lane"}'>中路</a>差得也几乎一样大，一头是小乔和王昭君，另一头是安琪拉。夹在中间的大多数英雄，打了 600 场也还分不出是不是五五开。

不过，决定胜负的不只是这十名英雄。58% 的抽签里，同样的五名英雄在两边都赢了；其余的抽签里，是地图的同一边赢了两次，而且多半是红方。所有比赛里蓝方只赢了 43.5%。我本以为两边是公平的，光靠运气也很少会差这么多，原因我还没找到。

这里比的是英雄在这些机器人手里有多强。需要巧妙时机的英雄在这里会显得弱，到了你手里也许很强。

<details class="hk-notes" markdown="1">
<summary>制作说明</summary>

**游戏。**这是一个同人项目，用纯 JavaScript 写成，317 个文件、大约 63,000 行，画面用 Three.js，此外没有别的依赖。它和王者荣耀的开发方腾讯、天美没有关系。地图布局、模型和许多时间数值来自原版游戏的文件。从中读不出来的规则是估计值，[仓库里的说明文档](https://github.com/Sir-Teo/web-honor-of-kings/tree/main/docs)写明了哪些是估计。这里的图只画简单图形，没有使用游戏美术。

**比赛。**我抽了 300 组英雄，每组十名，在标准难度下各打两场，一共 600 场。时长的中位数是 14.2 分钟，平均每场 48 个击杀。除了躲技能那张图，所有的图都用这些比赛。简单和困难的数字来自前 40 组，每个难度 80 场。 比赛里没有运气，只有一张固定的随机数表，所以同样的十名英雄在同样的阵营，总会打出完全相同的比赛，连最后一下都一样。所有的变化都来自抽签。

**机器人在做什么。**我复制了一份代码，记下机器人停在清单的哪一行，并核对过比赛仍在同一时刻以同样比分结束。“出招或被控”表示没有轮到机器人做决定，因为一次攻击还没打完，或者它动不了。

**躲技能。**每次都由真正的游戏代码，对站在空地上、远离防御塔的机器人放出技能，技能一出手它就可以开始走。图里回放的是机器人真正走过的路线，每十分之一秒记一次。安琪拉的火球我数的是眩晕，因为它留下的火场之后还会烧到人。

**英雄的范围**把每次抽签和它的换边比赛算作一个结果。

脚本在这个博客的[仓库](https://github.com/Sir-Teo/blogs/tree/main/_tools/web-hok-demo)里。

</details>
