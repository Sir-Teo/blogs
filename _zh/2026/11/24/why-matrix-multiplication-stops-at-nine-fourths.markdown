---
layout: post
title: "矩阵乘法为什么停在四分之九"
series: lean
tags: [math, lean, matrix-multiplication, openai, algorithms]
summary: 矩阵乘法指数恰好是 9/4 吗？用六张图走一遍 OpenAI 提出的证明。
description: >-
  图解 OpenAI 2026 年 11 月 24 日的预印本和 Lean 4 证明：在任何域上，矩阵乘法指数都恰好等于 9/4。
image: /assets/social/why-matrix-multiplication-stops-at-nine-fourths.png
date: 2026-11-24 22:00:00 -0500
excerpt: >-
  57 年来，计算机科学界一直押注矩阵乘法能做到 n²。OpenAI 的预印本和 Lean 4 证明给出了定论：在任何域上，指数都恰好是 9/4。六张交互图讲清原因。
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
  - /assets/css/matrix-exponent.css
scripts:
  - /assets/js/matrix-exponent.js
words: [matrix-exponent]
---

把两个方阵乘起来，比把答案写下来多费多少工夫？五十七年来，许多研究者都认为，矩阵乘法的指数可以和写出结果的指数一样低，都是 $$\omega = 2$$。

2026 年 11 月 24 日，OpenAI 发布了一篇 111 页的预印本，声称**在任何域 $$F$$ 上，都有 $$\omega_F = 9/4$$**。这个下界正好对上 2026 年秋天用多项式退化得到的上界。论文允许形式算术电路使用除法。配套的 Lean 4 证明只覆盖无除法电路。独立核查才刚刚开始。

<div class="mm-hero-strip">
  <a class="mm-stat act" href="#mm-history" data-tab="race" data-zoom="1">
    <span class="mm-stat-val blue">9/4</span>
    <span class="mm-stat-k">方阵 ω 的精确值</span>
    <span class="mm-stat-sub">任何域 F · 允许除法</span>
  </a>
  <a class="mm-stat act" href="#mm-history" data-tab="finite" data-n="256">
    <span class="mm-stat-val bad">≥ 2¹⁸</span>
    <span class="mm-stat-k">n = 256 时的边界秩</span>
    <span class="mm-stat-sub">推翻 Sun 的 2¹⁷ 和 Strassen 猜想</span>
  </a>
  <a class="mm-stat act" href="#mm-tripod" data-preset="unit">
    <span class="mm-stat-val good">6 ÷ 8/3</span>
    <span class="mm-stat-k">CAT(0) 三脚架的峰值</span>
    <span class="mm-stat-sub">极值线长 (¾, ¾, ¾)</span>
  </a>
  <a class="mm-stat act" href="#mm-rect" data-t="0.5">
    <span class="mm-stat-val amber">α = 1/2</span>
    <span class="mm-stat-k">对偶拐点的精确值</span>
    <span class="mm-stat-sub">由 ExactExponent.lean 确定</span>
  </a>
</div>

对每个有限的 $$n \ge 2$$，矩阵乘法张量 $$T_n$$ 的边界秩 $$\ge n^{9/4}$$，非线性门的个数 $$\ge \lceil n^{9/4}/2\rceil$$。你可以按 **▶ 重放 57 年**，看看 <a class="act" href="#mm-history" data-tab="race" data-zoom="1">2026 年秋天的断崖</a>，或者转一转 <a class="act" href="#mm-history" data-tab="finite" data-n="256">n = 256 处的 3D 张量墙</a>。

<figure class="fig wide mm" id="mm-history" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}" style="--reserve: 440px">
<figcaption>重放这 57 年，看看上下界如何在 $$9/4$$ 合拢。换到第二个标签，左边是可以转动的 3D 张量 $$T_n$$，右边是边界秩的 $$n^{9/4}$$ 下界和相应的门数下界。</figcaption>
</figure>

## 1. 为什么是 9/4？一个负曲率的三脚架
{: id="1-why-94-a-negatively-curved-tripod"}

把 $$T_n = \sum e_{ij}\otimes e_{jk}\otimes e_{ki}$$ 的三个因子放到一个谱度量空间里，位置记作 $$A, B, C$$。三根矩阵线的代价是三角形的周长。一个秩为 $$r$$ 的算法则以速率 $$D$$ 广播一个共享标签 $$\ell \in [r]$$。于是 $$\omega \ge \text{周长}/D$$。

在平直的欧氏几何里，$$D = \frac{1}{2}\text{周长}$$，只能得到 $$\omega_{\text{lb}} = 2$$。换成负曲率的 **$$\operatorname{CAT}(0)$$ 三脚架**，广播速率还要减掉一项。算过并联电阻的人可能认得这个公式。

$$
D_*(a_1, a_2, a_3) \;=\; a_1 + a_2 + a_3 - \left(\frac{1}{a_1} + \frac{1}{a_2} + \frac{1}{a_3}\right)^{-1}
\quad\Longrightarrow\quad
\frac{6}{8/3} \;=\; \frac{9}{4}.
$$

比较一下<a class="act" href="#mm-tripod" data-preset="euclid">欧氏平面（2.00）</a>和<a class="act" href="#mm-tripod" data-preset="unit">等臂三脚架（9/4）</a>，或者<a class="act" href="#mm-tripod" data-collide="1">重放四端点碰撞</a>，看看为什么只要有一个谱位点能移动，就必然有 $$\omega \ge 9/4$$。

<figure class="fig wide mm" id="mm-tripod" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}" style="--reserve: 490px">
<figcaption>左图：拖动可以旋转带光影的 3D $$\operatorname{CAT}(0)$$ 鞍面。右图：在 $$a_1+a_2+a_3=3$$ 的 AM–HM（算术–调和平均）地形上拖动取值。</figcaption>
</figure>

## 2. 矩形情形的精确地形与 α = 1/2 的悬崖
{: id="2-exact-rectangular-terrain--the-α--12-cliff"}

论文用循环对称化的技巧得到 $$1/2 \le \alpha_F \le 2/3$$。Lean 证明（`ExactExponent.lean`）进一步处理了无除法电路。它确定了 **$$\alpha_F = 1/2$$**，也给出了每个矩形三元组 $$x \ge y \ge z > 0$$ 的精确指数：

$$
\omega(F; a, b, c) \;=\; x + y + \frac{\bigl[\max\bigl(0,\,(x + y)z - xy\bigr)\bigr]^2}{4xyz}.
$$

用 $$n \times n^t$$ 的矩阵乘 $$n^t \times n$$ 的矩阵，直到<a class="act" href="#mm-rect" data-t="0.5">对偶拐点（t = 1/2）</a>，指数一直是 $$\omega = 2$$。过了拐点，它就沿着 $$1 + t + \frac{1}{4t}$$ 上升，经过<a class="act" href="#mm-rect" data-t="1.0">方阵顶点（t = 1）</a>。

<figure class="fig wide mm" id="mm-rect" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}" style="--reserve: 490px">
<figcaption>左图：转动超额地形 $$\omega(1,b,c) - \text{I/O}$$，表面用 Phong 光照渲染。右图：拖动 $$\omega(1,1,t)$$ 曲线，旁边的 3D 矩阵块会实时演示点积。</figcaption>
</figure>

## 3. ℙ¹ 上的自由费米子与缝合球面
{: id="3-free-fermions-on-ℙ-and-sewn-sphere-seams"}

假设 $$\omega_F < 9/4$$，位点就不能移动，整个有理族只能共用一个同步的谱度量。在 $$z_1, \dots, z_k \in \mathbb{P}^1$$ 处计算**自由费米子球面张量**，得到的状态空间由自共轭杨图标记，满足 $$\log \dim V_h \sim \frac{\pi}{\sqrt{3}}\sqrt{h}$$；传播子由 Wick 普法夫式给出，$$K_{ij} = (z_j - z_i)^{-1}$$。

点<a class="act" href="#mm-fermion" data-mode="wick" data-collide="1">让 z₄ 撞向 z₁</a>，看 $$u^{-1}$$ 极点怎样把一根线射进 $$\operatorname{CAT}(0)$$ 重心。再打开<a class="act" href="#mm-fermion" data-mode="seam" data-step="1">3D 接缝通道</a>，看莫比乌斯反演 $$V = 1/U$$（引理 19.2）怎样把元数很高的表扫到 $$O(W/(DT))$$ 个冻结的收集站上，总元数为 $$O(W/\sqrt{D})$$。

<figure class="fig wide mm" id="mm-fermion" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}" style="--reserve: 515px">
<figcaption>转动 3D 玻璃球 $$\mathbb{P}^1$$，或者拖动 $$z_i$$，触发 Wick 极点和杨图。切换标签，可以把一张表送过 3D 接缝的喉部。</figcaption>
</figure>

## 4. 矛盾反应堆：p < 2 击穿 w^σ
{: id="4-the-contradiction-reactor-p--2-shatters-wσ"}

在有限域 $$k$$ 上，$$\omega_k < 9/4$$ 能造出两样东西。一是**次二次的排序网络**，大小为 $$O(n h^p)$$（$$p < 2$$）；二是**宏观压缩器**，把接缝集中和一轮轮的线宽减半结合起来。每一轮，单份成本都会乘上

$$
h^{-a\bigl[(1-\delta) - (1+\delta)(p-1)\bigr]},
$$

**当且仅当 $$p < 2$$** 时，这才真正削掉一个幂次。

拿 Batcher 的 $$O(w^2)$$ 网络来解**列表互异性**问题 $$D_w$$，反复压缩，每比特体积就会跌破定理 2.2 给出的下界 $$w^\sigma$$。这就产生了矛盾。再用 Zariski 特化，就能把 $$\omega_k \ge 9/4$$ 推广到任何域 $$F$$。

看看 <a class="act" href="#mm-engine" data-p="1.72" data-run="1">p = 1.72 时的削减</a>怎样越过下界，再对比一下 <a class="act" href="#mm-engine" data-p="2.02" data-run="1">p = 2.02 时的过载</a>。

<figure class="fig wide mm" id="mm-engine" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}" style="--reserve: 515px">
<figcaption>在这个有 96 个节点的例子里，把 $$p$$ 拖过 $$p = 2$$，或者直接在右侧曲线上拖动轮数，看看网络何时会越过 $$w^\sigma$$。我选的 $$a = 1.65$$、$$\sigma = 0.44$$ 和 $$\eta = 0.24$$ 都只是为了演示。论文只证明了存在某个 $$\sigma > 0$$。</figcaption>
</figure>

## 5. 97 颗星的证明天文台
{: id="5-the-97-star-proof-observatory"}

下图画出了全部 28 个 `.tex` 文件、解析出的 48 条声明，还有 21 个重点标出的里程碑（其中 20 个就是那些声明，又画了一次），它们最终都汇向 $$\omega_F = 9/4$$ 和 `ExactExponent.lean`。可以<a class="act" href="#mm-map" data-filter="spine">追踪反证主干</a>，或者直接飞到 <a class="act" href="#mm-map" data-node="lean:exact">ExactExponent.lean</a>。

<figure class="fig wide mm" id="mm-map" data-src="{{ '/assets/data/matrix-exponent/data.json' | relative_url }}" style="--reserve: 640px">
<figcaption>可以平移、缩放、搜索，也可以按 <code>▶ 逐级点亮</code>。点一颗定理星，看它的 LaTeX 或 Lean 4 原文；文件星会显示行数和引用。点过一次图之后，按 <code>/</code> 打开搜索，按 <code>空格</code> 开始逐级点亮。</figcaption>
</figure>

<div class="mm-caveats">
  <div class="mm-cav">
    <h4>论文与 Lean 的范围不同</h4>
    <p>论文正文允许除法，证明了 ω<sub>F</sub> = 9/4 和 1/2 ≤ α<sub>F</sub> ≤ 2/3。Lean 用的是无除法电路（<code>propext</code>、<code>Quot.sound</code>、<code>Classical.choice</code>），证明了精确的 α<sub>F</sub> = 1/2 和 ω(F; a, b, c)。</p>
  </div>
  <div class="mm-cav">
    <h4>刚刚发布，未经审核</h4>
    <p>这是直接放出来的 AI 生成数学（<code>"enable_nanoda": false</code>），还依赖同在 11 月 24 日发布的两篇姊妹预印本。独立的内核核查和同行评审才刚刚开始。</p>
  </div>
  <div class="mm-cav">
    <h4>这是渐近下限</h4>
    <p>我仍然可以让 GPU 上的矩阵乘法跑得更快。这个下界限制的是矩阵越来越大时，计算量的增长速度最低能到哪里。至于手头这次矩阵乘法能省几秒，它回答不了。</p>
  </div>
</div>

<details class="mm-methods" markdown="1">
<summary>来源与核查清单</summary>

数据由 `_tools/matrix-exponent/build_data.py` 直接从 [`openai/math`](https://github.com/openai/math)（2026 年 11 月 24 日）解析，得到一个 71.8 KB 的[数据集]({{ '/assets/data/matrix-exponent/data.json' | relative_url }})：

- **预印本：**[The matrix multiplication exponent is nine fourths](https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026)（111 页，28 个 `.tex` 文件，7,415 行，48 条声明）、[Euclidean geometry in the asymptotic spectrum of tensors](https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026) 和 [Circuit lower bounds for Hamiltonian cycle and the permanent](https://github.com/openai/math/tree/main/preprints/Circuit-lower-bounds-for-Hamiltonian-cycle-and-the-permanent-November-24-2026)。
- **Lean 4（Family 107）：**[`ExactExponent.lean`](https://github.com/openai/math/blob/main/lean/OAI/LinearAlgebra/SpectralBooks/ExactExponent.lean)、[`ComparatorChallenges/MatrixExponent.lean`](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/MatrixExponent.lean)、[`MatrixExponent.json`](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/MatrixExponent.json)、[`docs/107.md`](https://github.com/openai/math/blob/main/lean/docs/107.md)。

</details>
