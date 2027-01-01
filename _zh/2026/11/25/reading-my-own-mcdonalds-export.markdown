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
  麦当劳给我寄来一份 259 页的隐私报告和 674 条 Mixpanel 事件，前后四年，15 个州，71 餐。我从中看到了住过的三座城市、两套不同的吃饭时钟、我托盘上到底有什么，还有自助点餐机背后的定价引擎。
styles:
  - /assets/css/mcdonalds.css
scripts:
  - /assets/js/mcdonalds.js
---

把我去过的麦当劳按时间顺序连起来，能画出一条 **23,812 英里**长的线。看着一串停下来吃过饭的地方，我竟然能认出自己周末去了哪儿。<span data-hunt="fries"></span>

麦当劳给我寄来一份 259 页的“访问与可携带”PDF，还有一份 674 行的 Mixpanel 日志。两份记录合起来，记下了我四年里在 **15 个州、36 家餐厅吃的 71 餐**。70 笔收银订单一共 **$657.66**。弗吉尼亚高速上有一站只记在会员系统里，算上它是 $667.85。

每张图都在浏览器里运行，读的是同一个清理过的文件。里面没有我的邮箱、生日、账号 ID、设备令牌和街道地址，也没有大波士顿各个郊区的名字。我住过的三个地方，只要在其中一处下单就算“本地”，搬走以后回去吃也算。其他地方都算“路上”。

## 四年，三座城市，七十一餐 {#four-years-three-cities-seventy-one-meals}

<figure class="fig wide mcd" id="mcd-journey" data-mcd="journey" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 350px">
  <div class="mcd-body"></div>
  <figcaption>五十二个月的记录。上面是收到的推送、本地订单（钴蓝）和路上的订单（琥珀），下面是每月花费和累计到 $667.85 的曲线。<span class="only-hover">拖过任意几个月</span><span class="only-touch">点一下，或拖过几个月</span>，就能算出这段时间的到店次数、花费、优惠使用率和积分。</figcaption>
</figure>

头两年是空的。我在 2022 年 8 月 27 日开了账号，之后<a class="act" href="#mcd-journey" data-do="era-dormant">休眠了 663 天</a>，什么也没买。麦当劳却发来 **83 次营销推送**：25 次 `FreeFriesFriday` 群发、绿湾包装工队和费尔蒙特州立大学的促销、三个 `Universal Holdout` 标签，还有 `SAUCEBOSS_GENZ_HYPEBEAST` 这样的名字。

2024 年 6 月 20 日，我第一次在曼哈顿的自助机上买东西（$9.99），<a class="act" href="#mcd-journey" data-do="replay-17s">17 秒后</a>就关掉了推送。营销推送从此归零，底下的日志却没停：64 次 `OAS` 更新、五次应用内弹窗、四次取餐提醒，还有一条漏出来的工程师测试（`Random_bucket_number_test_AK`）。

开始消费以后，时间线就画出了我住过的三座城市。<a class="act" href="#mcd-journey" data-do="era-nyc">纽约和泽西城</a>（2024 年 6–12 月，16 单）是我的 5 美元套餐时期，平均每单 $7.57。到了<a class="act" href="#mcd-journey" data-do="era-philly">费城</a>（2025 年，22 单），平时一顿晚饭涨到 $11.78，那年 6 月最多时七天去了四次。之后冬天空了 75 天，直到我走进芝加哥全球总部。接下来的<a class="act" href="#mcd-journey" data-do="era-boston">大波士顿和 2026 年公路旅行</a>带来 33 单，十个月花掉了四年总花费的一半。

## 两套时钟：周三在家附近吃晚饭，周日在高速上吃早餐 {#two-clocks-wednesday-dinners-at-home-sunday-breakfasts-on-the-highway}

<figure class="fig wide mcd" id="mcd-rhythm" data-mcd="rhythm" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 365px">
  <div class="mcd-body"></div>
  <figcaption>两个 24 小时表盘，用的都是餐厅当地时间：一个是本地（钴蓝），一个是路上（琥珀），下面是各自周一到周日的柱状图。悬停在任一表盘上，两根指针会一起动；点某个小时或某天的柱子可以筛选，也可以带着声音扫过 24 小时。有四笔订单没有钟点，只算进柱状图。</figcaption>
</figure>

我把下单时间换算成每家餐厅的当地时间，给本地和路上的订单各画了一个表盘。在本地（纽约/新泽西、费城和大波士顿，共 45 单），麦当劳是工作日的晚饭：**18–19 点高峰的 27 次里有 26 次**都在家附近，最多的是<a class="act" href="#mcd-rhythm" data-do="clock-wed">周三</a>（13 次，其中 11 次在本地）。本地早餐一次也没有。

到了路上（14 个州，26 单，其中 11 个州不是我住过的州），时钟就反了过来。全部 **3 顿早餐**（8–10 点）和 **中午 11–12 点那 16 次里的 11 次**都发生在旅途中，<a class="act" href="#mcd-rhythm" data-do="clock-sun">周日</a>也跃居总榜第一（18 次，其中 12 次在路上）。两个表盘在晚上 11 点到早上 7 点之间都是零单。点<a class="act" href="#mcd-rhythm" data-do="clock-sweep">扫过 24 小时</a>，看两根指针一起走。

## 23,812 英里，十五个州
{: id="23812-miles-across-fifteen-states"}

<figure class="fig wide mcd" id="mcd-atlas" data-mcd="atlas" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 450px">
  <div class="mcd-body"></div>
  <figcaption>可以拖动的 3D 美国公路旅行地图，标出全部 36 家餐厅（大波士顿的七家店合并成一个据点）。拖动可以旋转，点击任意一座城市的柱子只看它的路线，拖滑块走完 23,812 英里的里程表，也可以叠加 Mixpanel 用运营商 IP 猜错的位置。</figcaption>
</figure>

按时间顺序把 71 站连起来，城市之间一共跳了 41 次，大圆距离合计 **23,812 英里**，快够绕赤道一圈了。除了三个本地据点，其他站点就是我周末自驾和坐飞机的地图：<a class="act" href="#mcd-atlas" data-do="trip-maine">缅因州和白山</a>（一站是加拿大边境上的加来；7 月 12 日还一天吃了两家，8:59 在戈勒姆，15:15 在北康韦）、弗吉尼亚海滩、佩恩斯维尔和尤蒂卡、休斯敦太空中心、怀俄明州的道格拉斯，还有明尼苏达州的欣克利。

有两站很特别。2026 年 2 月 15 日，我在<a class="act" href="#mcd-atlas" data-do="trip-chicago">芝加哥全球总部</a>（$8.99）结束了 75 天的空档，点的是西班牙的巧克力榛子 McPops。八个月后，我在 72 小时里去了四次 <a class="act" href="#mcd-atlas" data-do="trip-lax">LAX 附近的 7889 号店</a>。这是我唯一去过的公司直营店（`MCOPCO`），积分另外记账，一分不差，正好 2,688。

点<a class="act" href="#mcd-atlas" data-do="play-trip">播放 23,812 英里</a>，看里程表往上走；也可以打开 <a class="act" href="#mcd-atlas" data-do="ip-ghosts">Mixpanel 的 IP 幽灵</a>：能对上的 33 次到店里，手机网络的 IP 有 13 次猜错了州（39.4%），其中一条弧线从波士顿直奔圣迭戈，偏了 **2,579 英里**。

## 我的托盘上到底有什么 {#what-is-actually-on-my-tray}

<figure class="fig wide mcd" id="mcd-menu" data-mcd="menu" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 380px">
  <div class="mcd-body"></div>
  <figcaption>托盘上摆着 18 个三级品类里的 11 个，大小按订单数缩放，成对出现的用线连着。悬停或点击任意一样，也可以在 365 天、90 天和 30 天之间切换。</figcaption>
</figure>

过去 365 天，我点了 27 次麦乐鸡，27 次都配了蘸酱。每单平均 3.3 件，最多 7 件，反复出现的总是<a class="act" href="#mcd-menu" data-do="tray-nuggets">这四样</a>。我数出了 **29 次碳酸饮料**、**28 次薯条**、**27 次麦乐鸡**和 **27 次蘸酱**。

从数据里还能认出<a class="act" href="#mcd-menu" data-do="tray-value">那份 5 美元套餐</a>。**16 次 McDouble** 和 **16 次跨品类套餐**，次次都对得上。整个账号里，有七张小票正好是 $5.00。

托盘的角落里是些例外：8 次麦旋风，领头的是 `Mini Derpy McFlurry`，这是和 Netflix《K-Pop：猎魔女团》的联名款，在麦当劳的相关性模型里排第 1；<a class="act" href="#mcd-menu" data-do="tray-breakfast">旅途早餐</a>，3 次麦满分配 3 次脆薯饼；芝加哥总部的<a class="act" href="#mcd-menu" data-do="tray-hq">西班牙 McPops</a>，外加三个大富翁活动奖品，其中有 Peacock Premium 会员。

还有 17 次<a class="act" href="#mcd-menu" data-do="tray-ops">餐厅运营</a>，这个品类什么都装，看起来包括袋子费和费城的汽水税（在我的积分账本里，有 7 次表现为费用）。

70 笔收银订单的中位数是 **$9.99**，最大的一单 **$18.79**（康涅狄格州曼彻斯特）。`Customer Insights` 收录了 63 次到店（实付销售额 $622.75），麦当劳从中记下 **$455.33** 毛利，毛利率 **73.1%**。

## 玩转优惠券，赢多了还要被“加税” {#playing-the-coupon-game--and-getting-taxed-for-winning}

<figure class="fig wide mcd" id="mcd-deals" data-mcd="deals" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 390px">
  <div class="mcd-body"></div>
  <figcaption>上面是三十个月的分层优惠券阶梯（麦旋风和 10 块麦乐鸡从减 50% 降到减 40%，20 块和 6 块装从减 40% 降到减 30%），下面是每月到店次数。悬停或拖到任意一个月，看当时的档位和活动代码。</figcaption>
</figure>

本地订单有 **80.0%** 用了优惠（45 单里的 36 单），路上只有 **52.0%**（25 单里的 13 单），合起来是 **70.0%**（70 单里的 49 单）。用得最多的是 `$1.99 any size Fries`，任意规格的薯条都只要 1.99 美元。

每月的分层优惠（`SO_*`）都把我的档位写在代码里。<a class="act" href="#mcd-deals" data-do="bau-low">2025 年 4 月到 8 月</a>，`LOW` 给我的麦旋风和 10 块麦乐鸡**减 50%**。从 <a class="act" href="#mcd-deals" data-do="bau-hm">2025 年 10 月</a>起，我还住在费城，`H/M` 就把每样主力的折扣都砍掉了 **10 个百分点**（变成 40% 和 30%）。

`LOW` 后来只回来过两次，都在我一次也没去的月份（2025 年 11 月和 2026 年 3 月），当时 6 块装减 40%。也许去得越少，拿到的券越好。点<a class="act" href="#mcd-deals" data-do="sweep-bau">扫过 30 个月</a>看看。

**2026 年 5 月 4 日**，MyMcDonald’s Rewards 还在全美提高了兑换门槛：大份薯条从 4,500 涨到 **5,000 积分**（+11.1%），`Reward ID 1137` 却没变；中份薯条从 3,000 涨到 **3,500**，10 块麦乐鸡到了 **7,000**。

我的账本一分不差：64,013 加盟店积分加上 2,688 LAX 直营店积分（共 66,701），减去 12 次兑换用掉的 50,000 和过期的 538，剩下 **16,163 积分**。

## 自助机上的 174 秒，和应用里的四次故障
{: id="174-seconds-at-the-kiosk-and-four-glitches-in-the-app"}

<figure class="fig wide mcd" id="mcd-kiosk" data-mcd="kiosk" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 310px">
  <div class="mcd-body"></div>
  <figcaption>点播放或轻触 iPhone 屏幕，重放四段 Mixpanel 会话。拖到任意事件，对照一下手机记了什么，mParticle 服务器又看到了什么。</figcaption>
</figure>

在 `Customer Insights` 里，**63 次到店有 59 次（93.7%）**用的是自助机，**没有一次用现金**，手机下单（Mobile Order & Pay）只有 **1** 次。Mixpanel 记了 33 次自助机点餐，从扫码到付款的中位数是 **174 秒**（LAX 附近 79 秒，北康韦 353 秒）。2026 年 10 月 3 日，`v26.72` 一夜之间把整套字段都改了名。

四段手机回放说明了我为什么一直用自助机。11 月 10 日，<a class="act" href="#mcd-kiosk" data-do="sess-googleplus">登录时弹出 `Error 41484`</a>：“The user is already registered using Googleplus, please use Googleplus to login”（该用户已用 Googleplus 注册，请用 Googleplus 登录）。那时 Google+ 已经关了七年半。

4 月 8 日，一个 HUNTR/X 弹窗引我下了<a class="act" href="#mcd-kiosk" data-do="sess-mobile">唯一一次手机订单</a>：两次 `CART_INVALID_ITEMS` 报错，**1,580,000 大卡**，还有一次有符号 32 位整数溢出，`Order Number` 从 2528362374 变成 **−1766604922**。后来又有两次，<a class="act" href="#mcd-kiosk" data-do="sess-bailout">8 月 30 日在波士顿</a>，<a class="act" href="#mcd-kiosk" data-do="sess-lax">10 月 13 日在 LAX 附近</a>，我清空手机里的购物袋，直接走向了自助机。

## 100% 确定我会买蛋糕，每一分钱也都对得上
{: id="100-sure-ill-buy-cake--and-every-penny-accounted-for"}

<figure class="fig wide mcd" id="mcd-mirror" data-mcd="mirror" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 430px">
  <div class="mcd-body"></div>
  <figcaption>未来 30 天里的每一笔消费，也都算在未来 90 天里。转动 3D 图，看看哪五个预测越过了 P(30d) = P(90d) 这堵红墙。X = P(≤90d)，Z = P(≤30d)，蓝塔的高度是 365 天里的实际订单数。</figcaption>
</figure>

麦当劳用七个机器学习模型给我打分。客户终身价值模型说我是 **`Can’t Lose`**（不能失去的客户），同时标着 `Downgraded`（已降级），预测我六周内花 $76.91。

麦当劳分开预测我在未来 30 天和 90 天内购买各类商品的概率。把两组预测摆在一起，却出现了不可能的结果。**17 个品类里有 5 个违反了 P(≤ 30d) ≤ P(≤ 90d)**。

最突出的是 `Cakes`：30 天 **100%**，90 天 **99%**，而我一次蛋糕也没点过，多半是芝加哥总部那份西班牙 McPops 触发的。`Coffee` 预测 52% 对 32%，全年我只喝了一杯咖啡。<a class="act" href="#mcd-mirror" data-do="ml-topdown">从正上方看 2D 图</a>，五个违规的点全在对角线上方。

<a class="act" href="#mcd-mirror" data-do="ml-churn">`Churn Probability of Customer`</a>（客户流失概率）这一栏先是 6%，后是 3%，如果流失指的是在这段时间内离开，那也反了。就连用餐场景模型，也只给我的头号习惯（`Dinner on the go`，外带晚餐，9 次）打了 51%，却给 `Casual breakfast`（休闲早餐，3 次）打了 94%。

另一边，财务数据仓库连五分钱都不放过。我用 `100 × 税前消费` 减去基础积分，核对了 69 笔能对上的订单，其中 48 张小票的差是零，**剩下 21 处差额**全都对应不计积分的地方收费：**费城 15 单，一单不落**，差 39、60 或 78 分（每盎司 1.5 美分的饮料税）；**LAX 3 单**，差 10 分（加州 10 美分的袋子费）；**波士顿 3 单**，差 5 分（波士顿 5 美分的袋子费）。没有一分钱解释不了。

与此同时，七张内部表停在七个不同的日期，最早的是四年前的 `Test & Learn` 快照（2022 年 10 月 25 日），最晚的是一直更新到 2026 年 11 月 24 日的 Mixpanel。

看完四年的订单，我认出了自己的一周。周三在家附近吃麦乐鸡和薯条，周日在州际公路边吃早餐，七成订单都记得用券。那套连五分钱袋子费都能算清的系统，一口咬定我会买蛋糕。

<details class="mcd-methods" markdown="1">
<summary>数据来源、隐私防火墙和方法</summary>

这篇文章用了两份 2026 年 11 月的导出数据：麦当劳 259 页的“访问与可携带”PDF（1,218 节，2022 年 8 月 27 日–2026 年 11 月 22 日），以及它的 Mixpanel CSV 导出（674 条事件、253 列，2025 年 11 月 24 日–2026 年 11 月 24 日，其中 580 条来自 iPhone 客户端，94 条来自 mParticle 服务器）。

原始数据不进 git。写出 [`assets/data/mcdonalds/overview.json`]({{ '/assets/data/mcdonalds/overview.json' | relative_url }}) 之前，`_tools/mcdonalds-demo/build_data.py` 会去掉所有个人标识（姓名、邮箱、生日、客户/账号/DCS ID、设备 ID、推送令牌、参考 ID 和街道地址），再把大波士顿的七家餐厅和郊区的 IP 读数都并入 `Greater Boston, MA`。

每笔订单的时间都从 UTC 换算成餐厅当地的 IANA 时区（`America/New_York`、`America/Chicago`、`America/Denver` 或 `America/Los_Angeles`）。有四笔订单的积分比用餐晚一天或更久才入账，所以只保留营业日期，没有钟点。

主要的总数由 `_tools/mcdonalds-demo/verify.py` 核对；每张图都在无头 Chrome 里检查过，桌面和手机尺寸下 SVG 文字都没有被裁切或重叠。

</details>
