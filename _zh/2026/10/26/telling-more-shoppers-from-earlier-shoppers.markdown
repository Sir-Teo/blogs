---
layout: post
neutral: true
title: "用一条没画完的曲线建立需求模型"
description: >-
  开头热闹，可能是搜索总量变多了，也可能是同样多的搜索来得更早。先做一个预测，用合成的历史数据检验，再看看还有什么没解决。
summary: 开头热闹也许只是来得早：这时怎样预测机票搜索量
date: 2026-10-26 20:00:00 -0400
excerpt: >-
  一趟航班的搜索来得比往常快。把整个预测往上调，听起来很合理，直到这份领先开始消退。这是一次可视化实验：把“有多少人感兴趣”和“兴趣什么时候来”分开。
tags: [flights, airlines, forecasting, statistics, data-visualization]
styles:
  - /assets/css/two-step.css?v=20261224.1
scripts:
  - /assets/js/volume-timing-fit.js?v=20261027.2
  - /assets/js/two-step-core.js?v=20261027.2
  - /assets/js/two-step.js?v=20261224.1
words: [two-step]
---

我在 ATPCO 做过一个研究项目，里面有这样一个问题：如果一趟航班的机票搜索来得比平时快，那么起飞之前还会再来多少？

每次搜索都算数，同一个人重复搜也算。早早领先，可能是感兴趣的人真的多了，也可能只是大家计划得更早。下面用的是一份虚构的搜索记录，结局已知，正好拿来检验预测。

## 到目前为止的搜索 {#the-searches-so-far}

先画出平时的搜索规律，把它叫作**基线**。如果是真实航班，可以用已经起飞的类似航班来估计。每根柱子代表起飞前的一段时间。

然后改动这个规律，再<a class="act" href="#ts-input" data-view="today">把今天之后的搜索藏起来</a>。开头看上去很热闹，结局还不知道。

<figure class="fig wide ts" id="ts-input" data-stage="inputs" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>移动“现在”，可以看到同一份记录的更多部分，下面的预测也会一起更新。圆点是记录到的搜索，灰柱是基线，未来的时段一直藏着。两条轴都用百分比：一条占基线总量，一条占整个时间窗口。</figcaption>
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

总数对得上，可领先的幅度在逐段缩小。有些搜索可能只是提前来了，单靠一个倍数表达不出这一点。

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
<figcaption>蓝色的 R 柱就是公式算出的剩余数量。想检验它，可以显示生成曲线，藏起来的搜索就是按这条规律抽出来的。在这个例子里，允许搜索提前之后，预测离它更近。</figcaption>
</figure>

原来的倍数还在等一批搜索，其实相当于早就来过了。

## 现在下结论还太早 {#too-early-to-tell}

把今天再往前挪。如果只观测到一个时段，改总量或者改时间分布，都能解释同一个数量。规律露出得太少，分不开这两者。

<figure class="fig wide ts" id="ts-information" data-stage="identification" data-src="{{ '/assets/data/two-step/experiment.json?v=20261027.2' | relative_url }}">
<figcaption>蓝色带里是能解释同一份快照的各种总量和时间分布。把时间往后推，可能的组合就会变少。十字是生成这些搜索时用的设定。</figcaption>
</figure>

在第二个时段到来之前，上面的预测估不出时间分布，所以没有采信那个倍数，只是原样沿用基线，连总量也不改。数据更多，也不保证时间拟合就一定赢：记录又短、噪声又大时，时间拟合可能被误导，简单的倍数有时反而更准。

还有两件事要检验。一是短时间的搜索高峰，比如机票促销之后的那种。它很适合拿来测试，因为 $$\theta$$ 只能让基线平滑地向前或向后倾斜。二是如果要预测机票销量，还得多走一步：这些搜索有多少会变成购买。
