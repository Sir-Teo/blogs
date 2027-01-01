---
layout: post
title: "把五年的行程放上地球仪"
series: exports
summary: "从英格尔伍德租车到飞往纳什维尔，回放我的 61 笔 Expedia 行程。"
description: >-
  在地球仪上回放 35 段航程和五年的 Expedia 预订，看看我的出发地如何从费城移到了波士顿。
tags: [Expedia, 旅行, 航班, 地图, 地球仪, 个人数据]
date: 2026-12-30 12:00:00 -0500
image: /assets/social/reading-my-own-expedia-export.png
excerpt: >-
  2025 年，我在 Expedia 上订的机票，每趟都从费城出发。到了 2026 年，出发地全换成了波士顿。我把航线画在了地球仪上。
styles:
  - /assets/css/expedia.css
scripts:
  - /assets/js/expedia-map.js
---

<a class="act" href="#ex-map" data-year="25">2025 年</a>，地图上每趟有航班的行程都从费城出发。到了 <a class="act" href="#ex-map" data-year="26">2026 年</a>，出发地全换成了波士顿。按下播放键，看看航线的中心怎么沿着海岸往北移。

<figure class="fig wide ex" id="ex-map" data-no-zh data-src="{{ '/assets/data/expedia/routes.json' | relative_url }}">
<figcaption>选一个年份，只看那一年的行程。拖动地图就能旋转，点小地球拉远视角，也可以沿时间轴逐笔查看。弧线连接机票上的机场，金色圆点标出地面停靠点。每个刻度代表一笔行程。</figcaption>
</figure>

2024 年 1 月，机票把我送到<a class="act" href="#ex-map" data-airport="FTE">阿根廷的埃尔卡拉法特</a>。下一班飞机却从<a class="act" href="#ex-map" data-airport="SCL">智利的圣地亚哥</a>起飞。Expedia 没记下这中间的路，我也就没画。

这些预订大多没离开过地面。61 笔里，只有 15 笔包含航班。有 10 笔是在费城取的车。地图能标出取车的柜台，却画不出我后来开去了哪里。

<details class="ex-methods" markdown="1">
<summary>哪些行程上了地图</summary>

我把 Expedia 导出数据和预订邮件对了一遍。73 个行程号里，我去掉了 10 笔取消的预订、一趟还没结束的行程，还有一笔找不到地点的预订。地图按行程开始的月份回放机票上的各段航程，包括转机。单凭这些记录没法确认每次是否登机。多伦多出发的那一段用了改签后飞往洛杉矶的机票。相近的地点合并到所在城市或机场。

地图数据来自 [Natural Earth](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/)、[US Atlas](https://github.com/topojson/us-atlas)、[OurAirports](https://ourairports.com/data/) 和 [GeoNames](https://www.geonames.org/export/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，坐标经过四舍五入）。

</details>
