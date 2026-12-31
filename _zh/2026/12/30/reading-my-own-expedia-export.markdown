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
  - /assets/js/expedia.js
---

2025 年，地图上每趟有航班的行程都从费城出发。到了 2026 年，出发地全换成了波士顿。按下播放键，看看航线的中心怎么沿着海岸往北移。

<figure class="fig wide ex" id="ex-map" data-no-zh data-src="{{ '/assets/data/expedia/routes.json' | relative_url }}">
<figcaption>拖动地图就能旋转，点小地球拉远视角，也可以沿时间轴逐笔查看。弧线连接机票上的机场，金色圆点标出地面停靠点。每个刻度代表一笔行程。</figcaption>
</figure>

2024 年 1 月，机票把我送到<a class="act" href="#ex-map" data-airport="FTE">阿根廷的埃尔卡拉法特</a>。下一班飞机却从<a class="act" href="#ex-map" data-airport="SCL">智利的圣地亚哥</a>起飞。Expedia 没记下这中间的路，我也就没画。

## 另一种距离 {#the-other-distance}

我又画了一遍弧线，这次从下单当天连到预订开始的那天。中位数从 2023 年的 6 天拉长到了 2026 年的 50 天。

<figure class="fig wide ex" id="ex-arcs" data-no-zh data-src="{{ '/assets/data/expedia/planning.json' | relative_url }}">
<figcaption>把竖线拖到 90 天。2023 年最长的三条弧线，是次年 1 月飞往布宜诺斯艾利斯、埃尔卡拉法特和纽瓦克的机票。其中两条够得着这条线。</figcaption>
</figure>

<details class="ex-methods" markdown="1">
<summary>哪些行程上了地图</summary>

我把 Expedia 导出数据和预订邮件对了一遍。73 个行程号里，我去掉了 10 笔取消的预订、一趟还没结束的行程，还有一笔找不到地点的预订。地图按行程开始的月份回放机票上的各段航程，包括转机。单凭这些记录没法确认每次是否登机。多伦多出发的那一段用了改签后飞往洛杉矶的机票。相近的地点合并到所在城市或机场。

第二张图按预订年份统计从 2023 年起下单的所有行程，后来改过计划的也算。每笔都取记录里最早的开始日期。表里最后一次下单是 2026 年 10 月 27 日。

地图数据来自 [Natural Earth](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/)、[US Atlas](https://github.com/topojson/us-atlas)、[OurAirports](https://ourairports.com/data/) 和 [GeoNames](https://www.geonames.org/export/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，坐标经过四舍五入）。

</details>
