---
layout: post
title: "读我自己的麦当劳数据"
summary: "在 15 个州吃了 71 顿麦当劳。把这些店画在地图上，连我住过哪儿、周末去了哪儿都看得出来。"
series: exports
description: >-
  15 个州、36 家餐厅、71 顿麦当劳，全部从一份隐私导出数据里还原出来。里面还有优惠券档位，以及一个 100% 确定我会买蛋糕的模型。
tags: [mcdonalds, food, personal-data, data-visualization]
words: [mcdonalds]
image: /assets/social/reading-my-own-mcdonalds-export.png
date: 2026-11-25 12:00:00 -0500
excerpt: >-
  麦当劳给我寄来一份 259 页的隐私报告和 674 条 Mixpanel 事件，前后四年，15 个州，71 餐。我从中看到了住过的三座城市、两套不同的吃饭时钟、我托盘上有什么，还有越变越小的优惠券。
styles:
  - /assets/css/mcdonalds.css
scripts:
  - /assets/js/mcdonalds.js
---

把我去过的麦当劳按时间顺序连起来，能画出一条 **23,812 英里**长的线。看着一串停下来吃过饭的地方，我竟然能认出自己周末去了哪儿。<span data-hunt="fries"></span><a class="act" href="#mcd-atlas" data-do="play-trip">把这 71 站播一遍</a>，看各个州依次亮起来。

<figure class="fig wide mcd" id="mcd-atlas" data-mcd="atlas" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 470px">
  <div class="mcd-body"></div>
  <figcaption>从 2024 年 6 月到 2026 年 11 月，每一站都按顺序画出来。蓝点在我住过的地方附近，琥珀色的是旅途，点越大去得越多。<span class="only-hover">把鼠标移到</span><span class="only-touch">点一下</span>任意一个点，就能看它的来历，也可以拖动滑块。大波士顿的七家餐厅合成一个点。</figcaption>
</figure>

麦当劳给我寄来一份 259 页的“访问与可携带”PDF，还有 674 行 Mixpanel 日志。Mixpanel 是记录用户在应用里点了什么的服务。两份记录合起来，记下了我四年里在 **15 个州、36 家餐厅吃的 71 餐**。销售记录里的 70 单一共 $657.66。弗吉尼亚高速上有一站只记在会员系统里，算上它是 **$667.85**。

每张图都在浏览器里运行，读的是同一个清理过的文件。里面没有我的邮箱、生日、账号 ID、设备令牌和街道地址，也没有大波士顿各个郊区的名字。我住过的三个地方，只要在其中一处下单就算“本地”，搬走以后回去吃也算。其他地方都算“路上”。

## 23,812 英里，十五个州
{: id="23812-miles-across-fifteen-states"}

这个总数按地球表面的直线距离算，从一个地方到下一个地方一共跳了 41 次，快够绕赤道一圈了。三个本地区域以外的点，就是我周末开车和坐飞机去过的地方。<a class="act" href="#mcd-atlas" data-do="trip-maine">缅因州和白山</a>那边，有加拿大边境上的加来；7 月 12 日还一天吃了两家，8:59 在戈勒姆，15:15 在北康韦。另外还有弗吉尼亚海滩、俄亥俄州的佩恩斯维尔、尤蒂卡、休斯敦太空中心、怀俄明州的道格拉斯和明尼苏达州的欣克利。

有两站很特别。2026 年 2 月 15 日，我在<a class="act" href="#mcd-atlas" data-do="trip-chicago">芝加哥的麦当劳总部</a>（$8.99）结束了 75 天的空档，点的是西班牙的巧克力榛子 McPops。八个月后，我在 72 小时里去了四次 <a class="act" href="#mcd-atlas" data-do="trip-lax">LAX 附近的 7889 号店</a>。我去过的店里，只有这一家是麦当劳自己经营的，在那里得的 2,688 积分也单独记账。

Mixpanel 也想画这张图。它根据手机连的网络来猜我在哪儿。能对上的 33 次到店里，有 13 次<a class="act" href="#mcd-atlas" data-do="ip-ghosts">连州都猜错了</a>。有一回我在波士顿点餐，它以为我在圣迭戈，差了 **2,579 英里**。

## 四年，三座城市，七十一餐 {#four-years-three-cities-seventy-one-meals}

<figure class="fig wide mcd" id="mcd-journey" data-mcd="journey" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 350px">
  <div class="mcd-body"></div>
  <figcaption>横线上面，浅色是第一餐以前收到的营销推送，之后是本地（蓝）和路上（琥珀）吃的每一餐。横线下面是每月花费，还有一路累计到 $667.85 的曲线。<span class="only-hover">拖过任意几个月</span><span class="only-touch">点一下，或拖过几个月</span>，就能算出这段时间的合计。</figcaption>
</figure>

头两年是空的。我在 2022 年 8 月 27 日开了账号，之后<a class="act" href="#mcd-journey" data-do="era-dormant">休眠了 663 天</a>，什么也没买。麦当劳却发来 **83 次营销推送**：25 次是 `FreeFriesFriday`，还有绿湾包装工队和费尔蒙特州立大学篮球队的促销，有两条的标签是 `SAUCEBOSS_GENZ_HYPEBEAST`。

2024 年 6 月 20 日，我第一次在曼哈顿的自助机上买东西（$9.99），<a class="act" href="#mcd-journey" data-do="replay-17s">17 秒后</a>就关掉了推送。从那以后，我再没收到过营销推送。日志却没停：64 条标着 `OAS`，五次应用内弹窗，四次取餐提醒，还有一条漏出来的工程师测试（`Random_bucket_number_test_AK`）。

开始消费以后，时间线就画出了我住过的三座城市。<a class="act" href="#mcd-journey" data-do="era-nyc">纽约和泽西城</a>（2024 年 6–12 月，16 单）是我的 5 美元套餐时期，平均每单 $7.57。到了<a class="act" href="#mcd-journey" data-do="era-philly">费城</a>（2025 年，22 单），平时一顿晚饭涨到 $11.78，那年 6 月最多时七天去了四次。冬天空了 75 天，之后的<a class="act" href="#mcd-journey" data-do="era-boston">大波士顿和 2026 年公路旅行</a>有 33 单，十个月花掉了四年总花费的一半。

## 两套时钟：周三在家附近吃晚饭，周日在高速上吃早餐 {#two-clocks-wednesday-dinners-at-home-sunday-breakfasts-on-the-highway}

<figure class="fig wide mcd" id="mcd-rhythm" data-mcd="rhythm" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 365px">
  <div class="mcd-body"></div>
  <figcaption>两个 24 小时表盘，用的都是餐厅当地时间，蓝色是本地，琥珀色是路上，下面是一周七天。<span class="only-hover">把鼠标移到</span><span class="only-touch">点一下</span>任一表盘，两根指针会一起转；也可以点某一天，只看那一天。有四单没有钟点，只算进柱状图。</figcaption>
</figure>

在本地（45 单），麦当劳是工作日的晚饭。**18 点到 20 点之间的 27 单，有 26 单**在这边，<a class="act" href="#mcd-rhythm" data-do="clock-wed">周三</a>最多（13 单，其中 11 单在本地）。早餐一次也没有。

到了路上（26 单），时钟就反了过来。全部 **3 顿早餐**，还有 **11 点到 13 点之间 16 单里的 11 单**，都在旅途中。<a class="act" href="#mcd-rhythm" data-do="clock-sun">周日</a>也成了总数最多的一天（18 单，其中 12 单在路上）。晚上 11 点到早上 7 点，两个表盘上都没有订单。<a class="act" href="#mcd-rhythm" data-do="clock-sweep">让两个钟走一圈</a>，看午饭堆在一边，晚饭堆在另一边。

## 我的托盘上到底有什么 {#what-is-actually-on-my-tray}

<figure class="fig wide mcd" id="mcd-menu" data-mcd="menu" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 380px">
  <div class="mcd-body"></div>
  <figcaption>导出数据里的 18 个品类，这里摆了 11 个。外圈有多长，就点了多少次；次数相同的两样用线连着。<span class="only-hover">把鼠标移到</span><span class="only-touch">点一下</span>任意一样，也可以换成最近 90 天或 30 天。</figcaption>
</figure>

过去 365 天，我点了 27 次麦乐鸡，也点了 27 次蘸酱。每单平均 3.3 件，最多 7 件，反复出现的总是<a class="act" href="#mcd-menu" data-do="tray-nuggets">这四样</a>：汽水 29 次，薯条 28 次，麦乐鸡 27 次，蘸酱 27 次。

从数据里还能认出<a class="act" href="#mcd-menu" data-do="tray-value">那份 5 美元套餐</a>。16 次 McDouble，16 次“跨品类套餐”。整个账号里，有七张小票正好是 $5.00。

托盘边上是些例外。麦旋风点过 8 次，其中的 `Mini Derpy McFlurry` 是和 Netflix《K-Pop：猎魔女团》的联名款，麦当劳认为它是所有餐品里和我最相关的一样。<a class="act" href="#mcd-menu" data-do="tray-breakfast">旅途早餐</a>有 3 次，每次一个麦满分配一块脆薯饼。还有芝加哥的<a class="act" href="#mcd-menu" data-do="tray-hq">西班牙 McPops</a>。我还中过三个大富翁活动的奖，其中一个是两个月的 Peacock 会员。

还有 17 次我买了<a class="act" href="#mcd-menu" data-do="tray-ops">餐厅运营</a>，袋子费和费城的汽水税似乎都归在这里。

一单的中位数是 **$9.99**，最大的一单 $18.79，在康涅狄格州曼彻斯特。有张叫 `Customer Insights` 的表还写着麦当劳从我身上赚了多少：$622.75 的销售额里有 $455.33 毛利，也就是 **73.1%**。

## 玩转优惠券，赢多了还要被“加税” {#playing-the-coupon-game--and-getting-taxed-for-winning}

<figure class="fig wide mcd" id="mcd-deals" data-mcd="deals" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 390px">
  <div class="mcd-body"></div>
  <figcaption>上面是三十个月的优惠券，下面是每月到店次数。麦旋风和 10 块麦乐鸡从减 50% 变成减 40%，20 块和 6 块装从减 40% 变成减 30%。<span class="only-hover">移过</span><span class="only-touch">拖过</span>各个月份，可以看当时的券和它的代码。</figcaption>
</figure>

本地订单有 **80%** 用了优惠（45 单里的 36 单），路上只有 **52%**（25 单里的 13 单）。我最爱用的是 `$1.99 any size Fries`，任意规格的薯条都只要 1.99 美元。

每月的优惠券都有一个代码，代码里写着我的档位。<a class="act" href="#mcd-deals" data-do="bau-low">2025 年 4 月到 8 月</a>我是 `LOW`，麦旋风**减 50%**，6 月起 10 块麦乐鸡也是。<a class="act" href="#mcd-deals" data-do="bau-hm">2025 年 10 月</a>，我还住在费城，就变成了 `H/M`，这几种券全都**少减 10 个百分点**。

此后 `LOW` 只回来过两次，在 2025 年 11 月和 2026 年 3 月。从那时起我一次也没去的月份只有三个，这两个月都在里面。也许去得越少，拿到的券越好。<a class="act" href="#mcd-deals" data-do="sweep-bau">把 30 个月走一遍</a>，拿两条线和下面的柱子对着看。

2026 年 5 月 4 日，兑换奖励在全美也涨了价。大份薯条从 4,500 涨到 **5,000 积分**，奖励编号没变；中份薯条从 3,000 涨到 3,500，10 块麦乐鸡从 6,000 涨到 7,000。

我的积分一分不差：得了 66,701，换 12 份奖励用掉 50,000，过期 538，剩下 **16,163**。

## 自助机上的 174 秒，和应用里的四次故障
{: id="174-seconds-at-the-kiosk-and-four-glitches-in-the-app"}

<figure class="fig wide mcd" id="mcd-kiosk" data-mcd="kiosk" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 310px">
  <div class="mcd-body"></div>
  <figcaption>四次到店，逐个事件重放。点播放，或点手机屏幕往下走，也可以拖动滑块。蓝色是手机记下的，琥珀色是麦当劳服务器记下的。</figcaption>
</figure>

`Customer Insights` 里的 63 次到店，有 **59 次用自助机**，一次用手机下单，没有一次付现金。从扫码到付款，中位数是 **174 秒**。最快的一次在 LAX 附近，79 秒；最慢的在北康韦，353 秒。

四段手机回放说明了我为什么一直用自助机。11 月 10 日，<a class="act" href="#mcd-kiosk" data-do="sess-googleplus">登录时弹出 `Error 41484`</a>：“The user is already registered using Googleplus, please use Googleplus to login”（该用户已用 Googleplus 注册，请用 Googleplus 登录）。那时 Google+ 已经关了七年半。

4 月 8 日，一个 HUNTR/X 弹窗引我下了<a class="act" href="#mcd-kiosk" data-do="sess-mobile">唯一一次手机订单</a>。它报了两次 `CART_INVALID_ITEMS`，把这顿饭记成 **1,580,000 大卡**。订单号 2528362374 太大，留给它的位置装不下，变成了 **−1766604922**。后来我又试过两次手机，<a class="act" href="#mcd-kiosk" data-do="sess-bailout">8 月 30 日在波士顿</a>，<a class="act" href="#mcd-kiosk" data-do="sess-lax">10 月 13 日在 LAX 附近</a>，两次都放弃了，最后在自助机上付的钱。

## 100% 确定我会买蛋糕，每一分钱也都对得上
{: id="100-sure-ill-buy-cake--and-every-penny-accounted-for"}

<figure class="fig wide mcd" id="mcd-mirror" data-mcd="mirror" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 430px">
  <div class="mcd-body"></div>
  <figcaption>每个品类有麦当劳的两个预测，旁边是我实际点了几次。30 天内买过的东西，90 天内当然也买过，所以实心点不该跑到空心点右边。跑过去的那几行标成红色。<span class="only-hover">把鼠标移到</span><span class="only-touch">点一下</span>任意一行，就能读出来。</figcaption>
</figure>

麦当劳用七个模型给我打分。算客户终身价值的那个说我是 **`Can’t Lose`**（不能失去的客户），同时标着 `Downgraded`（已降级），预计六周内能从我这里收到 $76.91。

另外几个模型猜我会买哪些品类。它们最有把握的是蛋糕：未来 30 天，**100%**。我一年里一次也没买过，多半是芝加哥那份西班牙 McPops 惹的。<a class="act" href="#mcd-mirror" data-do="ml-real">按我实际买的排一下</a>，看蛋糕掉到哪里。

未来 90 天的预测是 99%，这也不可能对：30 天内买了蛋糕，就等于 90 天内买了。<a class="act" href="#mcd-mirror" data-do="ml-odd">17 个品类里有 5 个</a>都这样反着。咖啡最离谱，先是 52%，后是 32%，而我全年只喝了一杯。

我<a class="act" href="#mcd-mirror" data-do="ml-churn">不再来</a>的概率先是 6%，后是 3%，如果指的是在这段时间内离开，那也反了。预测用餐场合的模型，给我最常见的“外带晚餐”（`Dinner on the go`，9 次）只打了 51%，给“休闲早餐”（`Casual breakfast`，3 次）却打了 94%。

另一边，记账的系统连五分钱都不放过。税前每花一美分，应该得一个积分，所以我核对了 69 笔既有价格又有积分的订单。有 48 笔对得上，**剩下 21 笔都少了一点**，少的正好是不计积分的地方收费。费城的 15 单一单不落，差 39、60 或 78 分，是这座城市每盎司 1.5 美分的饮料税。LAX 附近有 3 单差 10 分，是加州 10 美分的袋子费。波士顿有 3 单差 5 分，是 5 美分的袋子费。

看完四年的订单，我认出了自己的一周。周三在家附近吃麦乐鸡和薯条，周日在州际公路边吃早餐，七成订单都记得用券。那套连五分钱袋子费都能算清的系统，一口咬定我会买蛋糕。

<details class="mcd-methods" markdown="1">
<summary>数据来源、隐私防火墙和方法</summary>

这篇文章用了两份 2026 年 11 月的导出数据：麦当劳 259 页的“访问与可携带”PDF（1,218 节，2022 年 8 月 27 日–2026 年 11 月 22 日），以及它的 Mixpanel CSV 导出（674 条事件、253 列，2025 年 11 月 24 日–2026 年 11 月 24 日，其中 580 条来自 iPhone 客户端，94 条来自 mParticle 服务器）。

原始数据不进 git。写出 [`assets/data/mcdonalds/overview.json`]({{ '/assets/data/mcdonalds/overview.json' | relative_url }}) 之前，`_tools/mcdonalds-demo/build_data.py` 会去掉所有个人标识（姓名、邮箱、生日、客户/账号/DCS ID、设备 ID、推送令牌、参考 ID 和街道地址），再把大波士顿的七家餐厅和郊区的 IP 读数都并入 `Greater Boston, MA`。

导出数据里的七张表停在七个不同的日期，最早的 `Test & Learn` 停在 2022 年 10 月 25 日，最晚的 Mixpanel 到 2026 年 11 月 24 日。买了什么只有各品类的总数，看不出哪几样出现在同一张小票上。

地图上的州界来自 Natural Earth，属于公有领域。距离是餐厅之间的大圆距离。

每笔订单的时间都从 UTC 换算成餐厅当地的 IANA 时区（`America/New_York`、`America/Chicago`、`America/Denver` 或 `America/Los_Angeles`）。有四笔订单的积分比用餐晚一天或更久才入账，所以只保留营业日期，没有钟点。

主要的总数由 `_tools/mcdonalds-demo/verify.py` 核对；每张图都在桌面和手机尺寸下检查过。

</details>
