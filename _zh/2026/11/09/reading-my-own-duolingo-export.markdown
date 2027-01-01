---
layout: post
title: "读我自己的多邻国数据"
summary: "第一次升上钻石联赛，那周我拿了 5,272 点经验。第四次只用了 266 点。"
series: exports
description: >-
  六年的多邻国数据：2024 年我一路冲到钻石，后来冲刺淡成了安静的习惯，而靠着这个习惯，我又回到了钻石，花的 XP 只有当初的零头。
tags: [duolingo, language learning, personal data]
words: [duolingo]
image: /assets/social/reading-my-own-duolingo-export.png
date: 2026-11-09 22:00:00 -0500
excerpt: >-
  我下载了多邻国保存的关于我的全部数据。151 个联赛周、1,266 件商店道具、532 个活跃日，拼出来是一次大冲刺，一段漫长而安静的坚持，还有第四次登上钻石，花的 XP 只有当初的零头。
styles:
  - /assets/css/duolingo.css
scripts:
  - /assets/js/duolingo.js
---

多邻国把我的头像发给了我，一共九种尺寸。想弄清楚自己到底多久学一次，倒是费了点功夫。

你可以向多邻国申请一份它保存的个人数据。我收到的 zip 里有六十个文件，主要是 CSV 表格，还有几份 protobuf 转储。我反复翻的就三个。一个记着每周的联赛成绩，一个列出我在商店里启用过的每件道具，还有一个记着西班牙语的学习进度。

我在 2020 年 5 月 5 日注册了账号，然后三年半没有用过。下面写的，都是我回来之后的事。

第一次升上最高的钻石联赛，那周我拿了 <a class="act" href="#duo-ladder" data-view="cost" data-week="2024-03-04">5,272 XP</a>。第四次只用了 <a class="act" href="#duo-ladder" data-view="cost" data-week="2026-09-27">266</a>。

每张图都在浏览器里运行，读的是同一个汇总文件，由导出数据生成。生成它的脚本只保留日期、次数、段位和两个月的上课时间，不包含我的邮箱、IP 地址、设备令牌和生日。

## 一次冲刺，一条长尾 {#one-sprint-and-a-long-tail}

<figure class="fig wide duo" id="duo-run" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 350px">
<figcaption>全部 151 个活跃周的每周 XP（柱）和联赛段位。<span class="only-hover">悬停查看单周，拖动选中几周</span><span class="only-touch">点按查看单周，拖动选中几周</span>，就能算出这段时间的 XP 总和。切换到“日历时间”，可以看到 2020 年 6 月到 2024 年 1 月之间那 3½ 年的空白。</figcaption>
</figure>

放到日历上，最先看到的是那段<a class="act" href="#duo-run" data-view="calendar" data-week="2020-05-01">空白</a>：2020 年有两周，XP 都是零，然后什么也没有，直到 2024 年 1 月 9 日。第二天，我花钱开了一个月的 Super。

接着就是 <a class="act" href="#duo-run" data-view="weeks" data-range="2024-01-01,2024-12-31">2024 年</a>。我在联赛里一共拿了 128,780 XP，这一年就占了 99,018，是六年总数的 77%。<a class="act" href="#duo-run" data-view="weeks" data-week="2024-07-01">最猛的一周</a>在 7 月初，拿了 5,833 XP。2025 年全年是 18,630 XP，2026 年到现在是 11,132 XP。习惯留了下来，学习量却没跟上。

## 爬梯子，一遍又一遍 {#climbing-the-ladder-again-and-again}

<figure class="fig wide duo" id="duo-ladder" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 330px">
<figcaption>2024 年 1 月以来的每个联赛周，纵向是十个段位加钻石锦标赛，旁边是在每个段位待过的总周数。点越大，那周的 XP 越多；蓝点是晋级，琥珀色点是降级，空心点是留在原段位。最后一个视图只留下晋级的那些周，看每次升级用了多少 XP。</figcaption>
</figure>

多邻国每周会把你分进一个 30 人的联赛。排名靠前就升，靠后就降。我回来时从青铜开始，<a class="act" href="#duo-ladder" data-span="2024-01-09,2024-03-11" data-week="2024-03-11">连升九周</a>，3 月 11 日到了钻石，只待住了一周。这十周花了 40,705 XP，平均每周约 4,000，其中三周超过 5,000。

之后我就在中间段位安顿下来。我待得最久的是<a class="act" href="#duo-ladder" data-view="time">紫水晶</a>，一共 34 周。算下来，我晋级 53 次，降级 44 次。

2024 年 7 月和 2026 年 1 月，我又各在钻石待了一周。但我觉得最近这次更有意思。从 <a class="act" href="#duo-ladder" data-span="2026-08-02,2026-11-09" data-week="2026-10-05">2026 年 8 月</a>开始，我从红宝石一路回到钻石，还打进了钻石锦标赛，这周正在第三轮。2024 年 3 月，把我送进钻石的那一周花了 <a class="act" href="#duo-ladder" data-view="cost" data-week="2024-03-04">5,272 XP</a>；2026 年 9 月，同样的晋级只用了 <a class="act" href="#duo-ladder" data-view="cost" data-week="2026-09-27">266 XP</a>，大约是当初的二十分之一。要么是我所在的联赛冷清了许多，要么是周围的人也都没怎么使劲。

## 532 天
{: id="532-days"}

<figure class="fig wide duo" id="duo-calendar" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 350px">
<figcaption>2024 到 2026 年，每天一个方格，颜色越深，当天启用的商店道具越多。<span class="only-hover">悬停或点击</span><span class="only-touch">点按</span>任意一天，看看我那天启用了什么。</figcaption>
</figure>

我想画一张日历，每学一天就填一个格子。导出数据里没有每天的 XP 记录，倒是每次启用加成、计时器或通行证都记了日期。这些道具大多在一节课刚结束时生效。按日期数下来，有 532 个活跃日。上了课却没触发道具的日子会漏掉，实际天数多半更高。

<a class="act" href="#duo-calendar" data-year="2024" data-day="2024-02-04">最忙的一天</a>是 2024 年 2 月 4 日，用了十八件道具。最长的一段连续记录是 33 天，到 2024 年 3 月 13 日为止，也就是我登上钻石的两天后。<a class="act" href="#duo-calendar" data-year="2025">2025 年</a>的方格断断续续，到 8 月才重新填满。<a class="act" href="#duo-calendar" data-year="2026">2026 年</a>从 3 月到 6 月又变得稀疏，7 月起再次填满。

## 晚上八点以后 {#after-8-pm}

<figure class="fig wide duo" id="duo-clock" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 370px">
<figcaption>2026 年 9 月 9 日到 11 月 9 日，西班牙语路径上完成的步骤，按钟点和“星期 × 钟点”统计，均为美东时间。扇形面积对应步数，蓝色扇形落在 20 点到次日 5 点之间。切换到“商店记录”，可以看到那个文件里写下的钟点。</figcaption>
</figure>

按理说，商店记录也能看出我几点学习，可惜它的时钟是坏的。<a class="act" href="#duo-clock" data-view="log">1,266 个时间戳</a>的小时全在 1 到 12 之间，没有一个是 0 或 13 到 23。12 小时制的时钟漏掉了 AM 和 PM，就会是这副样子，所以每个时间都可能差十二小时。日期还能用，钟点不能用了。

西班牙语路径倒是有正常的时间戳，但只保留最近两个月。这 88 步里，80% 落在晚上 8 点到凌晨 5 点之间，单是<a class="act" href="#duo-clock" data-view="steps" data-hour="23">晚上 11 点这一个小时</a>就有 27 步。这就是连胜的作用。为了不让火苗熄灭，我会在睡前再挤出一节课的时间。至于 2024 年冲刺时我是不是也学到这么晚，这份导出数据回答不了。

## 我花钱买了什么 {#what-i-paid-for}

<figure class="fig wide duo" id="duo-receipts" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 350px">
<figcaption>2024 到 2026 年的 Super 套餐（最上面）、每月的 XP 加成、全天道具和周通行证，以及零星的连胜道具和赌注。</figcaption>
</figure>

账单走的是同一条曲线。回来的第二天，我买了月付的 Super，接着是三天试用，2024 年 3 月起换成<a class="act" href="#duo-receipts" data-month="2024-03">家庭年付套餐</a>。套餐到期后，<a class="act" href="#duo-receipts" data-month="2025-04">有三个月没有套餐</a>，然后又开了年付，一直到 2027 年。

记录里至少有 1,025 个 XP 加成。它们大多是 10、15 或 30 分钟的计时器，能让你多拿 XP；也有一些时长不太规整，最长一小时。高峰是 <a class="act" href="#duo-receipts" data-month="2024-02">2024 年 2 月的 150 个</a>，那架梯子是怎么爬上去的，由此可见一斑。零星的几笔反而更显眼：2024 年 12 月有一次七天的宝石赌注；然后是<a class="act" href="#duo-receipts" data-month="2026-11">一次连胜修复和一次连胜激冻</a>，日期都是 2026 年 11 月 9 日，正是我申请这份导出数据的那天。我的连胜刚断，我花钱把它补了回来。

## 另外七门课 {#the-other-seven-courses}

<figure class="fig wide duo" id="duo-courses" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 310px">
<figcaption>导出数据里开过的全部八门课，列出总 XP 和最后一次打开的日期。切换到“对数刻度 (log₁₀)”，可以比较那些小课程。</figcaption>
</figure>

我一共开过八门课，其中有用印地语教的英语，还有用普通话教的粤语。西班牙语占了我课程 XP 的 98.2%。用<a class="act" href="#duo-courses" data-scale="linear" data-course="Spanish">线性刻度</a>看，其他课程都只是一条细线。换成<a class="act" href="#duo-courses" data-scale="log" data-course="French">对数刻度</a>，法语才露了面：2,110 XP，最后一次打开是 9 月。<a class="act" href="#duo-courses" data-scale="log" data-course="Korean">韩语</a>停在零，2024 年 1 月打开过一次，从没开始学。

## 我的西班牙语学到哪了 {#where-the-spanish-is-now}

<figure class="fig wide duo" id="duo-now" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 320px">
<figcaption>一个视图把 9 月 9 日以来的西班牙语路径活动，沿每个单元反复出现的六种步骤连成线；另一个视图按测试次数和正确率画出系统跟踪的技能，参照线是 87% 的总体平均。</figcaption>
</figure>

课程文件只保留最近两个月的细节，不过路径的结构已经看得很清楚。我在第 5 部分，每个单元都要走完<a class="act" href="#duo-now" data-view="path">同样的六步</a>：宝箱、练习、故事、一集 DuoRadio、和 Lily 的视频通话、单元复习。两个月里我完成了 88 步，每种大约十五次。

导出数据里还有一个关于我的小模型。它跟踪 <a class="act" href="#duo-now" data-view="skills">73 项技能</a>，大多是句型，也有一些单词和语法规则，每项都记着考过几次、答对几次。432 次测试里，我答对了 87%。这个成绩够高，多邻国会继续推着我往前走；又不够高，说明我还没有全部学会。

六年过去，这份导出数据读起来更像习惯的记录，而没那么像学习的记录：一个雄心勃勃的冬天，之后学的量刚好够保住连胜，最近多半在晚上 11 点前后。我觉得这样挺好。

<details class="duo-methods" markdown="1">
<summary>数据、定义，以及去掉了什么</summary>

数据来自 2026 年 11 月 9 日申请的多邻国隐私导出。构建脚本读取其中七个文件（`leaderboards.csv`、`inventory.csv`、`languages.csv`、`profile.csv`、`user-activity.json`、`user-tree-backend.csv` 和 `user-tree-backend-kc-interactions.csv`），写出一个汇总后的 JSON 文件。联系方式、账号和设备标识、IP 地址、生日、位置，以及根据头像外观做出的推断，都没有写进去。

`inventory.csv` 的时间戳没有 AM 或 PM，所以这里只公布日期，按 UTC 计。临近 UTC 午夜时，这个日期可能和我墙上日历的不一样。套餐的起止日期也可能因此差一天。路径步骤以 epoch 秒存储，已换算成 America/New_York 时间。有 19 步的 UTC 小时用 12 小时制会写错，把对应的商店道具挪动十二小时后，其中 12 步能在三分钟内对上一件道具；不挪动，一步也对不上。

联赛周的日期取当周第一次有记录的活动，每周的结果由它和下一个联赛周的段位比较得出。“活跃日”指至少启用过一件商店道具的 UTC 日期。上了课但没用道具的日子会漏掉，跨过 UTC 午夜的一个晚上可能算成两天。

XP 加成指时长不超过 60 分钟的计时道具。另有 36 件 12 点钟的道具无法分类，大概是因为到期时间从 12 点绕回了 1 点。其中很多可能也是加成，所以 1,025 是下限。图 5 有 139 件道具没有画出来，它们不属于图里的任何一类，大多是无法分类的。全天道具的时长在一小时到三天之间，周通行证来自试用活动。联赛 XP（128,780）包含所有课程，所以高于各门课程的合计（127,555）。

[汇总数据（JSON）]({{ '/assets/data/duolingo/overview.json' | relative_url }})

</details>
