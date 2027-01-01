---
layout: post
neutral: true
title: "用一条没画完的曲线建立需求模型"
description: >-
  开头热闹，可能是搜索总量变多了，也可能是同样多的搜索来得更早。先做一个预测，用合成的历史数据检验，再看看还有什么没解决。
summary: "搜机票的人变多了，还是大家把行程提早安排了？"
date: 2026-10-26 20:00:00 -0400
excerpt: >-
  一趟航班的搜索来得比往常快。把整个预测往上调，听起来很合理，直到这份领先开始消退。这是一次可视化实验：把“有多少人感兴趣”和“兴趣什么时候来”分开。
tags: [flights, airlines, forecasting, statistics, data-visualization]
styles:
  - /assets/css/two-step.css?v=20270101.1
scripts:
  - /assets/js/volume-timing-fit.js?v=20261027.2
  - /assets/js/two-step-core.js?v=20261027.2
  - /assets/js/two-step.js?v=20270101.1
words: [two-step]
---

一趟航班的搜索量比平时高。这股热度会一直持续到起飞吗？还是大家只是提早开始查票了？我在 ATPCO 做研究时就遇到了这个问题。

我想预测的是，接下来还会有多少次搜索。同一个人反复查，每次都算。下面用一份虚构的记录，先把结局藏起来，等预测做完再揭开，看看猜得有多准。

## 到目前为止的搜索 {#the-searches-so-far}

先画出平时的搜索规律，把它叫作**基线**。如果是真实航班，可以用已经起飞的类似航班来估计。每根柱子代表起飞前的一段时间。

然后改动这个规律，再<a class="act" href="#ts-input" data-view="today">把今天之后的搜索藏起来</a>。开头看上去很热闹，结局还不知道。先别急着算，拖一拖**你的猜测**，你觉得后面还会来多少搜索？我们先替你记着。

<figure class="fig wide ts" id="ts-input" data-stage="inputs" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>虚线柱按平时的形状，把你的猜测摊到藏起来的时段里。移动“现在”，下面的预测都会跟着变，你也可以重新猜。每个圆点是这个时段实际记录到的搜索次数，灰柱是预期次数。两条轴分别表示占整个时间窗口和基线总量的百分比。未来的时段还藏着。</figcaption>
</figure>

## 把剩下的按比例放大 {#scaling-the-rest}

把上图圆点的数值加起来，就是目前看到的数量 $$N$$；把灰柱的数值加起来，就是预期的数量 $$N_0$$。第一个预测用两者的比值来缩放基线：

$$
\hat s=\frac{N}{N_0}.
$$

下图的琥珀色曲线就是灰色基线乘以 $$\hat s$$，还没看到的部分也一起乘了。

<figure class="fig wide ts" id="ts-naive" data-stage="flat" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>虚线标出的差距说明，曲线在前面估少了，在后面估多了。还没结束的时段，圆点的数值已经按比例放大，方便和完整时段比较。再往后，琥珀色曲线就高估了剩下的搜索。</figcaption>
</figure>

乘上这个倍数，到目前为止的总数就完全对上了。可再看看那些差距，领先的幅度在逐段缩小。有些搜索可能提前来了，而给每根柱子乘上同一个数，一次搜索也挪不动。

## 让搜索提前到来 {#moving-searches-earlier}

现在画一条**累计曲线**：每个点都是到那一刻为止收到的全部搜索。终点的高度是**总量**，也就是一共有多少次搜索；通往终点的路线则是**时间分布**。

设 $$b_c$$ 是时段 $$c$$ 在基线里的占比，$$t_c$$ 是这个时段的中点，从窗口开头算起。用一个时间参数 $$\theta$$，把每个占比改成

$$
p_c(\theta)=\frac{b_c\,e^{\theta t_c}}{\sum_j b_j\,e^{\theta t_j}}.
$$

$$\theta$$ 为负时，靠前的时段占得更多。除以总和之后，所有占比加起来仍然是一，所以只改时间分布，总量不会变。

如果<a class="act" href="#ts-knobs" data-preset="earlier">只让搜索提前</a>，曲线会先跑到前面，最后到达同一个终点。接着再试试<a class="act" href="#ts-knobs" data-preset="both">既提前，总量也更大</a>。同一个热闹的开头里，两种效应可以同时存在。

<figure class="fig wide ts ts-hero" id="ts-knobs" data-stage="design" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>终点 M 是完整的总量，“现在”处的圆点是目前已经到来的数量。让搜索提前，圆点会升高，M 不动；增加总量，两者一起升高。</figcaption>
</figure>

已经到来的比例 $$F$$，直接由这两个高度得出：

$$
F=\frac{\text{“现在”处的高度}}{M}.
$$

图下方实时显示的 $$F$$ 会随时间分布变化。只增加总量，这个比例不变。

## 拟合看得见的部分 {#fitting-the-visible-part}

要选出合适的时间分布，就比较各时段在已看到的搜索里占多少。把时段 $$c$$ 记录到的数量写作 $$Y_c$$，下图的每个空心圆点就是 $$Y_c/N$$。

蓝柱这样算：先用完整时段的占比 $$p_c$$ 乘以这个时段已经过去的比例 $$I_c$$，再除以已到来的比例 $$F$$。得到的可见占比记作 $$q_c$$。然后调整 $$\theta$$，直到拟合的平均到达时间和记录的一致。像这样让一个平均值对上，就是矩估计：一个方程，解一个未知数。

$$
\begin{aligned}
q_c(\theta)&=\frac{I_c\,p_c(\theta)}{F(\theta)},\\[0.6em]
\sum_c q_c(\hat\theta)\,t_c&=\frac{\sum_c Y_c\,t_c}{N}.
\end{aligned}
$$

第二行的左右两边，分别是**拟合**的平均值和**记录**的平均值。图下方的两个标记对齐时，它们就相等了。

<figure class="fig wide ts" id="ts-fit" data-stage="timing" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>蓝柱是 q，空心圆点是 Y/N。下方的两个标记是各自的平均到达时间。只有观测到的时段参与拟合。</figcaption>
</figure>

## 预测剩下的部分 {#forecasting-the-rest}

拟合出的比例 $$F$$ 显示在下图。如果 $$N$$ 次搜索占总量的比例是 $$F$$，那么估计的终点就是 $$N/F$$。再减去已经记录到的搜索，就是剩下的：

$$
\begin{aligned}
\widehat M&=\frac{N}{F},\\[0.4em]
\widehat R&=\widehat M-N.
\end{aligned}
$$

<figure class="fig wide ts" id="ts-future" data-stage="forecast" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>蓝色的 R 柱就是公式算出的剩余数量。藏起来的搜索，就是按生成曲线这条规律抽出来的。如果你在第一张图里猜过，这里也有你的一根柱子。</figcaption>
</figure>

现在<a class="act" href="#ts-future" data-reveal="true">显示生成曲线</a>。允许搜索提前之后，预测离它更近。原来的倍数还在等一批搜索，其实相当于早就来过了。

## 现在下结论还太早 {#too-early-to-tell}

把今天再往前挪。如果只观测到一个时段，改总量或者改时间分布，都能解释同一个数量。规律露出得太少，分不开这两者。

<figure class="fig wide ts" id="ts-information" data-stage="identification" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>蓝色带里是能解释同一份快照的各种总量和时间分布。把时间往后推，可能的组合就会变少。十字是生成这些搜索时用的设定。</figcaption>
</figure>

在第二个时段到来之前，预测沿用基线的时间分布和总量。即使有了第二个时段，记录太短、噪声太大，也可能误导时间模型。有时候，简单的倍数反而更准。

接下来我想拿机票促销试试。要是搜索在几个小时里突然暴增，$$\theta$$ 就难办了，它只能让基线平滑地向前或向后倾斜。至于要用这些数据预测机票销量，我还得知道搜索之后有多大概率会买票。
