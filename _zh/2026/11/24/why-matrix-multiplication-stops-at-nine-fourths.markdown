---
layout: post
title: "矩阵乘法为什么停在四分之九"
series: lean
tags: [math, lean, matrix-multiplication, openai, algorithms]
summary: 先猜计算量至少要涨多快，再看 OpenAI 提出的证明怎么得出 9/4。
description: >-
  图解 OpenAI 2026 年 11 月 24 日的预印本和 Lean 4 证明：在任何域上，矩阵乘法指数都恰好等于 9/4。
image: /assets/social/why-matrix-multiplication-stops-at-nine-fourths.png
date: 2026-11-24 22:00:00 -0500
excerpt: >-
  把两个矩阵的边长都翻倍，乘积里的数变成四倍。OpenAI 的预印本说，方法再聪明，计算量也得涨到约 4.76 倍。七张图讲清这个数从哪里来。
links:
  - title: 预印本（GitHub）
    url: https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026
  - title: 论文（PDF）
    url: https://github.com/openai/math/blob/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf
  - title: Lean 证明
    url: https://github.com/openai/math/blob/main/lean/OAI/LinearAlgebra/SpectralBooks/ExactExponent.lean
  - title: 形式化范围
    url: https://github.com/openai/math/blob/main/lean/docs/107.md
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/matrix-exponent.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/matrix-floor.js
  - /assets/js/matrix-exponent.js
words: [matrix-exponent]
---

把两个方阵乘起来。再把它们的边长都翻倍，重新乘一次。答案里的数变成原来的四倍。那么，乘法要多做几倍？

课本上的方法要八倍。1969 年，Volker Strassen 找到了一种只要七倍的方法。此后五十七年里，许多研究者都认为最终能降到<a class="act" href="#mm-guess" data-go='{"g":2}'>四倍</a>，也就是乘法的计算量不会比写出答案涨得更快。画一条你自己的线。

<figure class="fig wide quiet qk fl" id="mm-guess" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>两个轴每走一格都翻一倍，所以每种方法是一条直线，越平越好。标签写的是长远来看，边长每翻一倍要付几倍的代价。</figcaption>
</figure>

2026 年 11 月 24 日，OpenAI 发布了一篇 111 页的预印本，声称答案是 $$2^{9/4}$$，大约 4.76。用边长 $$n$$ 来写，计算量像 $$n^{9/4}$$ 那样增长。这个指数记作 $$\omega$$，所以结论就是 $$\omega_F = 9/4$$。$$F$$ 指你用的是哪一种数：实数、复数，或者任何能加减乘除的数系。数学里把这样的数系叫“域”，这个结论对每一个域都成立。

论文允许方法里既用乘法也用除法。配套的 Lean 4 证明只覆盖不用除法的方法。独立核查才刚刚开始。

## 两条线碰到了一起 {#two-lines-that-met}

新方法把已知最好的指数往下拉。证明“某件事做不到”，则把下限往上推。$$n^2$$ 个数总得写出来，所以下限从 2 起步。11 月以前，没有人把它抬高过。

<figure class="fig wide quiet qk fl" id="mm-history" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>已知最好方法的指数（蓝）和证明过的下限（橙）。最后四个月在右侧拉宽了。点任意一级台阶，看看是谁做到的。</figcaption>
</figure>

1990 年以后，蓝线<a class="act" href="#mm-history" data-go='{"k":14}'>三十五年</a>几乎没动。到了 2026 年 9 月，OpenAI 换掉了那一整套方法，<a class="act" href="#mm-history" data-go='{"k":17}'>一下降到 2.258 以下</a>。10 月 2 日，它到了 9/4。又过了不到八周，<a class="act" href="#mm-history" data-go='{"k":19}'>下限跳上来，和它碰在一起</a>。

这个下限不只在长远来看成立，对每一个大小也都成立。最少要用几次乘法，叫作*秩*。如果答案只求要多接近有多接近，有时还能少用几次，这时的最少次数叫*边界秩*。对每个 $$n \ge 2$$，边界秩至少是 $$n^{9/4}$$。一套完整的算术步骤，至少要用 $$\lceil n^{9/4}/2\rceil$$ 次乘除法，乘以或除以常数的不算。

## 9/4 从哪里来 {#where-nine-fourths-comes-from}

想象三台机器 A、B、C。每两台之间有一根专线，每根线传送乘积里的一个下标：行、列，或者求和的那一个。每个下标有 $$n$$ 种取值。

一种用 $$r$$ 次乘法的方法不需要这三根线。它只做一次广播，报出 1 到 $$r$$ 之间的一个数，三台机器都听得见。所以，这一次广播至少要抵得上三根线。

现在把三台机器放到某个地方，按距离收费。一根线的代价是两端的距离，广播的代价是某个速率 $$D$$。两边一比，就得到 $$\omega \ge \text{周长}/D$$。

在平面上，$$D$$ 是周长的一半，只能得到 $$\omega \ge 2$$，这你早就知道了。换成一个三脚架，去哪里都要经过中心，广播就可以更便宜：

$$
D_*(a_1, a_2, a_3) \;=\; a_1 + a_2 + a_3 - \left(\frac{1}{a_1} + \frac{1}{a_2} + \frac{1}{a_3}\right)^{-1}.
$$

算过并联电阻的人可能认得最后一项。移动三个角，把指数推到<a class="act" href="#mm-tripod" data-go='{"even":1}'>最高</a>。然后在<a class="act" href="#mm-tripod" data-go='{"mode":"flat"}'>平面</a>上再试一次。

<figure class="fig wide quiet qk fl" id="mm-tripod" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>蓝色是三根线，橙色是广播。在三脚架上，距离要沿着臂量，所以 A 到 B 等于 A 的臂长加 B 的臂长。论文用的是一类叫 $$\operatorname{CAT}(0)$$ 的弯曲空间，三脚架是这样弯曲的空间里最简单的一个。</figcaption>
</figure>

三条臂都长 1 时，三根线的代价是 6，广播的代价是 8/3，一除就是 9/4。

不过这里有个问题。公式给的是广播的最低代价，实际可能更贵。论文证明，只要有一个角能移动，而且一路上始终是最便宜的位置，代价就会被压到公式的值，9/4 随之成立。

所以，假设有人找到了胜过 9/4 的方法。那么，什么都不能动。

## 如果什么都不能动 {#if-nothing-can-move}

听起来像走进了死路，其实这是一条很强的信息。既然没有角能动，一份价目表就能同时用在一整族张量上。（张量就是不止两个方向的数表。矩阵乘法就是一个张量。）

论文选了物理学家常用的一族，叫自由费米子。在球面上放几个点，用所有可能的方式把它们两两配对。一对 $$z_i, z_j$$ 贡献 $$1/(z_j - z_i)$$，所以两个点越近，它们的配对就越重。<a class="act" href="#mm-fermion" data-go='{"collide":1}'>让 z₄ 撞向 z₁</a>。

<figure class="fig wide quiet qk fl" id="mm-fermion" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>任何一个点都可以拖。横条比较四个点的三种配对各有多大。球面在这里摊平成了复平面。</figcaption>
</figure>

两个点相遇时，一种配对会盖过其余的，剩下的部分就像一根线。价目表一路不变，所以论文可以从这样的碰撞里读出价格：把所有东西送到同一个会合点，最少要花多少。

知道了价格，论文造出两样东西。一样是排序网络，给 $$n$$ 条大约 $$h = \log_2 n$$ 比特的记录排序，代价是 $$O(n h^p)$$，其中 $$p$$ 小于 2。另一样能把网络里最繁忙的部件搬过球面之间的接缝，停到少数几个固定的站点上，再把其余部件之间的线宽减掉大约一半。

## 便宜得不可能 {#too-cheap-to-be-true}

再看一件普通的事：给你一长串单词，检查有没有重复。用 $$w$$ 表示单词的长短。论文证明，$$w$$ 足够大以后，无论用什么网络检查许多份这样的单词表，每比特的代价都不会低于 $$w^\sigma$$，其中 $$\sigma > 0$$。

做这件事有一个现成的网络，是 Batcher 的，每比特大约要 $$w^2$$。从它开始，用上一节的两样东西一轮一轮地压缩。每一轮，代价都会乘上

$$
h^{-a\bigl[(1-\delta) - (1+\delta)(p-1)\bigr]}.
$$

这里的 $$\delta$$ 想取多小都行，所以恰好在 $$p < 2$$ 时，每一轮才会省下一些。先看 <a class="act" href="#mm-engine" data-go='{"p":1.72}'>p = 1.72</a>，再看 <a class="act" href="#mm-engine" data-go='{"p":2.02}'>p = 2.02</a>。

<figure class="fig wide quiet qk fl" id="mm-engine" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>一个玩具版本。$$a = 1.65$$、$$\sigma = 0.44$$，以及每轮留下的 $$w^{0.24}$$，都是我为了演示选的。论文只证明了存在某个 $$\sigma > 0$$。</figcaption>
</figure>

p 小于 2 时，这件事最后会便宜得不可能。这就是矛盾，所以没有方法能胜过 9/4。严格来说，这段论证是在有限域上做的，最后还有一步把它推广到每一个域。

## 细长条不用多花工夫 {#thin-strips-are-free}

用 $$n \times n^t$$ 的长条乘 $$n^t \times n$$ 的长条，答案仍然有 $$n^2$$ 个数。长条可以厚到什么程度，乘法才会比写出答案更费工夫？

<figure class="fig wide quiet qk fl" id="mm-rect" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>拖动蓝点。长条按 $$n = 16$$ 来画。蓝线是 Lean 证明给出的精确指数，针对不用除法的方法。橙线是论文里的下界。</figcaption>
</figure>

在这里，论文和 Lean 证明说的不一样。论文只说转折点 $$\alpha_F$$ 在 $$1/2$$ 和 $$2/3$$ 之间。Lean 证明（`ExactExponent.lean`）则说，对不用除法的方法，它<a class="act" href="#mm-rect" data-go='{"t":0.5}'>恰好是 1/2</a>。它还给出了每一种形状的精确指数，三条边按 $$x \ge y \ge z > 0$$ 排好：

$$
\begin{aligned}
\omega(F; x, y, z) &= x + y + \frac{e^2}{4xyz}, \\
e &= \max\bigl(0,\,(x + y)z - xy\bigr).
\end{aligned}
$$

放到上面的长条上，$$t$$ 过了 1/2 以后，指数就是 $$1 + t + 1/(4t)$$。到 $$t = 1$$，两条都变成方阵，指数正好是 9/4。

## 一张图看完整个论证 {#the-whole-argument-on-one-map}

论文的每个 `.tex` 文件，以及我从中解析出的 48 条命题，都是图上的点，主定理在正中间。你可以用十四步<a class="act" href="#mm-map" data-go='{"walk":1}'>走完整个论证</a>，也可以直接跳到 <a class="act" href="#mm-map" data-go='{"node":"lean:exact"}'>Lean 证明</a>。

<figure class="fig wide mm" id="mm-map" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>28 个文件、48 条命题和 21 个里程碑，其中 20 个里程碑就是那些命题，又画了一次。点一个点，看论文的原文或 Lean 代码。拖动可以移动地图。</figcaption>
</figure>

## 还没有定论的地方 {#what-isnt-settled}

这是 OpenAI 直接放出来的 AI 生成数学，还依赖同一天发布的另外两篇预印本。Lean 证明只用了 Lean 的三条标准公理（`propext`、`Quot.sound`、`Classical.choice`），但第二个独立核查器的开关没有打开（`"enable_nanoda": false`）。同行评审才刚刚开始。

另外，我仍然可以让 GPU 上的矩阵乘法跑得更快。这个下界限制的是矩阵越来越大时，计算量的增长速度最低能到哪里。至于手头这次矩阵乘法能省几秒，它回答不了。

<details class="mm-methods" markdown="1">
<summary>来源</summary>

数据由 `_tools/matrix-exponent/build_data.py` 从 [`openai/math`](https://github.com/openai/math)（2026 年 11 月 24 日）解析，得到一个 71.8 KB 的[数据集]({{ '/assets/data/matrix-exponent/data.json' | relative_url }})：

- **预印本：**[The matrix multiplication exponent is nine fourths](https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026)（111 页，28 个 `.tex` 文件，7,415 行，48 条命题）、[Euclidean geometry in the asymptotic spectrum of tensors](https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026) 和 [Circuit lower bounds for Hamiltonian cycle and the permanent](https://github.com/openai/math/tree/main/preprints/Circuit-lower-bounds-for-Hamiltonian-cycle-and-the-permanent-November-24-2026)。
- **Lean 4（Family 107）：**[`ExactExponent.lean`](https://github.com/openai/math/blob/main/lean/OAI/LinearAlgebra/SpectralBooks/ExactExponent.lean)、[`ComparatorChallenges/MatrixExponent.lean`](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/MatrixExponent.lean)、[`MatrixExponent.json`](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/MatrixExponent.json)、[`docs/107.md`](https://github.com/openai/math/blob/main/lean/docs/107.md)。
- **术语：**论文把张量 $$T_n = \sum e_{ij}\otimes e_{jk}\otimes e_{ki}$$ 的三个因子放在谱度量空间的位点 $$A, B, C$$ 上。我说的“广播”是秩 $$r$$ 分解里的共享标签 $$\ell \in [r]$$，“速率”是共同标签速率。检查单词表的任务是列表互异性张量 $$D_w$$，有 $$2^w$$ 个 $$2w$$ 比特的单词。推广到每个域的最后一步是 Zariski 特化。把费米子的所有配对带上正负号加起来，得到的是一个 Pfaffian。

</details>
