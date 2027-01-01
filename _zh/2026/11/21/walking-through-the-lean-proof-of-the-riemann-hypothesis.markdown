---
layout: post
title: "逐步读懂黎曼猜想的 Lean 证明"
summary: "我把 175,187 个文件画成一张图。正中央，是整份证明最关键的 12 行 Lean 代码。"
description: >-
  一张可以交互的地图，装下黎曼猜想 1,740 万行的 Lean 证明；再从 12 行的入口出发，一路走到它的核心想法。
image: /assets/social/walking-through-the-lean-proof-of-the-riemann-hypothesis.png
date: 2026-11-21 13:30:00 -0500
series: lean
tags: [lean, riemann hypothesis, number theory, formal verification]
excerpt: >-
  2026 年 11 月 20 日，Levent Alpöge 发布了黎曼猜想的证明：175,187 个没有注释的 Lean 文件。一天后，四个独立的内核都接受了它。我把整个证明画在一张可以交互的地图上，再带你走一遍它的核心想法。
links:
  - title: Lean 社区声明
    url: https://leanprover-community.github.io/blog/posts/riemann-hypothesis/
  - title: Alpöge 的短文
    url: https://alpo.ge/remark.pdf
  - title: 镜像仓库
    url: https://github.com/Deicyde/riemann-hypothesis
styles:
  - /assets/css/quiet.css
  - /assets/css/quiet-kit.css
  - /assets/css/riemann-hypothesis.css
scripts:
  - /assets/js/quiet-kit.js
  - /assets/js/riemann-wave.js
  - /assets/js/riemann-hypothesis.js
words: [riemann-hypothesis]
---

一份证明有 175,187 个 Lean 文件，一条注释也没有。从哪儿读起？

2026 年 11 月 20 日，Levent Alpöge [宣布](https://alpo.ge/remark.pdf)了黎曼猜想的一个证明。证明是他和 Claude 一起发现的，同时解决了所有狄利克雷 $$L$$ 函数的广义黎曼猜想。这份证明没有论文。把论证写成文字会超过 250,000 页。Alpöge 上传了一个压缩包，分成 14 卷，共 17,374,215 行（15,531,759 行是代码，其余是空行）。

我把整个 Lean 证明画成了一张交互图，用的是提交 `40e56bab` 的 Git 树、Bartosz Naskręcki 的[依赖图](https://github.com/nasqret/riemann-rev)，以及 Andrew Sutherland 的[验证记录](https://math.mit.edu/~drew/grh/)。**175,187 个 `.lean` 文件**各是一颗星，分布在 **3,614 个目录**里。星环内侧是 **107 条 Lean 声明**、Alpöge 那份 PDF 里的两条说明，还有 **113 条依赖弧线**（其中 85 条是直接调用），大多通向正中央 `Main.lean` 的 12 行。

<figure class="fig wide rh" id="rh-mega" data-src="{{ '/assets/data/riemann-hypothesis/atlas.json' | relative_url }}" style="--reserve: 640px">
<figcaption>从图中央看起。113 条箭头大多指向 <code>Main.lean</code> 里的 12 行代码。往外看，依次是 107 条 Lean 声明、Alpöge 那份 PDF 里的两条说明和外圈的 12 个库。3,614 个目录里共有 175,187 个 <code>.lean</code> 文件，每个文件是一颗星。放大后点任意一颗星、一个文件夹或一条定理，就能读到 Lean 4 证明，沿着 <code>import</code> 连线追下去。也可以按名字搜索。按 <code>▶ 级联</code> 看证明怎样一步步拼起来，或者先点一下图，再按空格键。</figcaption>
</figure>

二十四小时后，Lean 和 Mathlib 社区[确认](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/)，这个库通过了每一项机械检查。它的顶层定理就是 Mathlib 自己定义的 `RiemannHypothesis`，只用到 Lean 的三条标准公理。四个独立的内核都接受了证明。两个读的是 61.6 GB 的导出文件，另外两个逐个模块检查编译后的文件。

内核检查的是结论能否从公理推出来。我还想知道，$$\zeta(s)$$ 的非平凡零点为什么都在 $$\operatorname{Re} s = \frac{1}{2}$$ 上？

## 从十二行代码到单侧的素数波 {#from-twelve-lines-to-a-one-sided-prime-wave}

打开地图中央的 <a class="act" href="#rh-mega" data-thm="main-rh"><code>src/Main.lean</code></a>，整个证明的最顶层只占 12 行。里面有 Mathlib 的 `RiemannHypothesis`，同一个命题的完整写法，还有狄利克雷 GRH 的三种形式。经过两步经典的化归，五条定理都归结为一个半平面命题（<a class="act" href="#rh-mega" data-thm="all-chi" data-fit="1"><code>allChi</code></a>）：对每个本原狄利克雷特征 $$\chi$$，$$L(s, \chi)$$ 在 $$\operatorname{Re} s > \frac{1}{2}$$ 内没有零点。

第一步是<a class="act" href="#rh-mega" data-thm="imprimitive" data-fit="1">导子下降</a>（`UpperTheory.Top.imprimitive`），把非零性从本原特征推广到所有模，因为缺掉的欧拉因子 $$(1 - \chi^*(p) p^{-s})$$ 在 $$\operatorname{Re} s > 0$$ 时从不为零。

第二步是<a class="act" href="#rh-mega" data-thm="vw-crit" data-fit="1">函数方程的反射</a>（`Formalism.VW.critLine`），$$L(s, \chi)$$ 在临界带里的每个零点 $$\rho$$，都对应 $$L(s, \bar\chi)$$ 在 $$1 - \rho$$ 处的一个零点。所以只要对全部本原特征一次清空 $$\operatorname{Re} s > \frac{1}{2}$$，临界带里的零点就都锁在 $$\operatorname{Re} s = \frac{1}{2}$$ 上了。

这个证明从不去找零点，它盯着素数看。每个零点都会给素数的分布添上一道波，线外的零点添上的那道波会涨得太快。所以，证明跟踪一个平滑过的素数和（<a class="act" href="#rh-mega" data-thm="g-m" data-fit="1"><code>Formalism.HC.Level.Gm</code></a>），由冯·曼戈尔特函数 $$\Lambda(n)$$（在素数幂 $$p^k$$ 处等于 $$\log p$$，其他地方为 $$0$$）和欧拉常数 $$\gamma \approx 0.5772$$ 组成：

$$
G(y) = \sum_{n \le y} \Lambda(n)\left(\frac{y}{n} - 1\right) - y\log y + (1 + \gamma)y.
$$

假如 RH 成立，$$y$$ 过了最初几个整数以后，$$(G(y) - \log 2\pi)/\sqrt{y}$$ 就一直待在 $$\pm(2 + \gamma - \log 4\pi) \approx \pm 0.0462$$ 以内。真实的素数比这还规矩：从 $$y = 10$$ 到 $$10^6$$，它一直落在 $$[-0.0227, +0.0187]$$。只要有一个零点满足 $$\operatorname{Re} \rho = \beta > \frac{1}{2}$$，就会多出一道像 $$y^{\beta - 1/2}$$ 那样增长的波。

拖动橙色的零点，看看这条带子能撑多久。<a class="act" href="#rh-wave" data-go='{"b":0.75,"g":14.1}'>离线远一些</a>，它几乎马上就破了。<a class="act" href="#rh-wave" data-go='{"b":0.55,"g":14.1}'>只离开一点点</a>，要到图里看不见的远处才会破。

<figure class="fig wide quiet qk" id="rh-wave" data-src="{{ '/assets/data/riemann-hypothesis/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>左边是 $$\zeta$$ 的零点，橙色的那个是编出来的。右边是用真实素数筛出来的中心化素数和，再加上那个零点会带来的波，按真实大小画。</figcaption>
</figure>

要照顾到每一个狄利克雷特征，证明就对一整族特征同时这样做。取一个 $$o$$ 阶本原特征的循环族 $$P = \langle \psi \rangle$$，用正的权重取平均：$$G_P(y) = G(y) + \frac{1}{3o+1}\sum_{\chi \in P \setminus \{1\}} \operatorname{Re} g_\chi(y)$$。这样，不同特征的零点只会往同一个方向推，不会互相抵消。

要一直盯着这道波吗？其实用不着在每一点都控制它。只需在一些相隔很远、可以任意靠后的窗口 $$[Y, Y^{3/2}]$$ 上证明**单侧上界** $$G_P(y) \le C y^\theta$$。<a class="act" href="#rh-mega" data-thm="landau" data-fit="1"><code>Deduction.zeroFree_of_rpow_window</code></a> 再把它变成无零点的半平面 $$\operatorname{Re} s > \theta$$。

<details class="rh-methods" markdown="1">
<summary>单侧的窗口怎样清空一个半平面</summary>

斜坡权重 $$(y/n - 1)_+$$ 的梅林变换是 $$n^{-s}/(s(s-1))$$，它把显式公式变成了对零点的收敛求和。$$y \ge 100$$ 时，用前 100 个零点算出的结果和素数筛相差不超过 0.00053。

令 $$g(u) = G_P(e^u)$$，对它的拉普拉斯变换 $$\Phi(z)$$ 求 $$k$$ 次导，会出现一个 Gamma 核 $$u^k e^{-\sigma u}/k!$$，正好对准 $$[U, 1.5U]$$。$$U = 20$$ 时，它有 68.0% 的质量落在窗口里，$$U = 80$$ 时是 95.2%，$$U = 320$$ 时是 99.99%。再加一个代数恒等式 $$\lvert g\rvert + g = 2\max(g, 0) \le 2R$$，下界就用不着了。

算术那一边对每个足够小的 $$\varepsilon > 0$$ 都给出 $$G_P(x) \le x^{1/2 + 9\varepsilon}$$，而且常数 9 事先就定好。于是对任何假想的零点 $$\operatorname{Re} \rho = \beta > \frac{1}{2}$$，<a class="act" href="#rh-mega" data-thm="window-consumer" data-fit="1"><code>level_of_tiedWin</code></a> 都能处理：把 $$\theta$$ 取在 $$\frac{1}{2}$$ 和 $$\beta$$ 的正中间，再选 $$\varepsilon \le (\theta - \frac{1}{2})/9$$。当 $$U \to \infty$$ 时，线外的极点会以指数速度超过窗口的上限。

</details>

## 核心引擎：一条平方根长度的 theta 提升链 {#the-core-engine-a-chain-of-square-root-theta-lifts}

剩下的是难的部分：证明那个上界。它的样板是一条更早的定理。在有限域 $$\mathbb{F}_q$$ 上，Sergei Stepanov 用一个巧妙的多项式证明过曲线的 RH。在他要数的每个点上，这个多项式都反复地等于零。次数不高的多项式不可能有这么多重零点，所以点的个数也就不会太多。

这个办法要用到导数，而整数没法求导。Alpöge 和 Claude 的核心想法是换一种方式得到这些重零点：在一串全定的酉群之间，连做 $$m$$ 次 **theta 提升**（一种积分变换，能把自守形式从一个对称群搬到另一个对称群）：

$$
U(X_0) \longrightarrow U(X_1) \longrightarrow \cdots \longrightarrow U(X_m).
$$

在 `Formalism` 里沿着这条链走，`ChainInt` 一步步清掉分母，Frobenius 同余（<a class="act" href="#rh-mega" data-thm="minor" data-fit="1"><code>key_minor_dvd</code></a>）迫使 $$2 \times 2$$ 子式具有整除性，<a class="act" href="#rh-mega" data-thm="slope" data-fit="1">Bost 斜率不等式</a>（`slopeInequality_of`）控制欧氏格的斜率。随后 <a class="act" href="#rh-mega" data-thm="core-gm" data-fit="1"><code>UpperTheory.Comparison₂.core_gm</code></a> 做一次**有限特征比较**：分析一侧和几何一侧的主项逐个素数对上，再借助 $$E_0 \times A$$ 上的傅里叶正交性消掉，$$B/Q$$ 里只剩四项：

$$
\frac{B}{Q} = \underbrace{\frac{a_E}{m b}}_{\le\, 2x/m} + \underbrace{\frac{a_E m}{b k}}_{\le\, 2} + \underbrace{2\,\frac{n}{u}\,m\,x^{\varepsilon}}_{\le\, 4m\,x^{9\varepsilon/8}} + \underbrace{\frac{v}{u}\,\frac{k}{n^2}\,x^{2\varepsilon}}_{\le\, 2x^{1/2+9\varepsilon/8}}.
$$

其中有两项互相拉扯。把链长写成 $$m = x^a$$。链条在某处截断，会留下 $$x/m = x^{1-a}$$ 的误差，提升次数越多，它越小。可每次提升也有代价，加起来是 $$m = x^a$$。停<a class="act" href="#rh-lifts" data-go='{"a":0.33333}'>在 a = 1/3</a>，就会卡在 $$x^{2/3}$$，和 Alpöge 时间线的第 14 条吻合。

<figure class="fig wide quiet qk" id="rh-lifts" data-src="{{ '/assets/data/riemann-hypothesis/data.json' | relative_url }}">
  <div class="qk-body"></div>
  <figcaption>拖动圆点，选择链条有多长。下面的数字按 $$x = 10^{12}$$ 计算，没有算常数和 $$\varepsilon$$。</figcaption>
</figure>

最好的选择是 $$m \asymp \sqrt{x}$$。在 Lean 里，<a class="act" href="#rh-mega" data-thm="rank" data-fit="1"><code>GlobalTheory.EX.RankVal</code></a> 把链长定在 $$m \asymp x^{1/2 - \varepsilon/16}$$。**黎曼猜想的指数 $$\frac{1}{2}$$，就是在 $$x/m$$ 和 $$m$$ 的这场拉锯里进入证明的。**

一路上的小损耗，加起来正好是 $$9\varepsilon$$。

<details class="rh-methods" markdown="1">
<summary>这个 9 是怎么来的</summary>

`CoreGm.lean` 里有五笔有理数损耗：最差的预算项占 $$\frac{13}{8}$$；前置因子 $$e_D + e_L + 3$$ 占 $$5$$，其中 $$e_D = 2, e_L = 0$$ 在选 $$\varepsilon$$ 之前就固定了；密度 $$2/\delta$$ 占 $$1$$；吸收标量 26 占 $$\frac{3}{8}$$；舍弃的特征占 $$1$$。加起来正好是 $$9\varepsilon$$。

</details>

## 给链条供料：伽罗瓦行、避开坏扭和数字球面 {#feeding-the-chain-galois-row-twist-dodging-and-digit-spheres}

theta 提升总得有东西可以提。搭建这些几何族用掉了 `Development` 的 141,928 个文件，占压缩包文件数的 81.0%、行数的 70.4%。其中大头是 <a class="act" href="#rh-mega" data-dir="Development/AbelianVarietyTheory"><code>AbelianVarietyTheory</code> 的 99,187 个文件</a>，光是 <a class="act" href="#rh-mega" data-dir="Development/AbelianVarietyTheory/Proofs/DivisorProofs"><code>DivisorProofs</code></a> 这一簇就有 42,424 个。

最底层是一条定理，把自守形式和数域的对称性连在一起（<a class="act" href="#rh-mega" data-thm="row-prod" data-fit="1"><code>galoisLocalGlobalStrong_recParameter</code></a>，也就是**伽罗瓦行**）：对 CM 域上 $$\mathrm{GL}_a$$ 的正则、代数、可极化的尖点表示，它配上连续半单的 $$\ell$$ 进伽罗瓦表示，而且 Satake 参数对得上。在 `MainConclusion.lean` 里，`OpenLiteratureStatements` 有三个字段，这一行填了两个。第三个是局部朗兰兹对应，单独证明。最后的总装定理需要七个输入。最后一个输入也从这一行推出，是一个弱化的 Vandiver 界（<a class="act" href="#rh-mega" data-thm="vwin-row" data-fit="1"><code>VWinAt ψ 401</code></a>）：在幂窗口 $$[Y, Y^2]$$ 上，对不超过 $$x^{401}$$ 的扭，控制局部平凡的伽罗瓦上同调 $$H^1$$ 的长度。

个别的扭仍然可能突然变得很大，有两个初等的技巧可以在它们周围留出干净的窗口。

<details class="rh-methods" markdown="1">
<summary>这两个技巧</summary>

第一个是**超度量分离**：如果 $$\ell^{k+1} \mid (h - s_i)$$ 且 $$\ell^{k+1} > Z$$，就说扭 $$1 \le h \le Z$$ 是例外的。这样不管 $$Z$$ 多大，每个中心最多只有一个坏扭（取 $$\ell = 3, Z = 80$$，模 81 只剩 $$h = 1$$，放宽到模 27 就会漏进 $$\{1, 28, 55\}$$）。

第二个是**用 `window1` 避开坏区间**：每个坏扭毁掉一条对数带 $$[a, Ba)$$，一个四行的递归最多丢掉 $$R$$ 条带，同时保证在 $$U/(2^{R+2}B^R)$$ 以上还有一段干净的子区间 $$[y, 2y]$$。

</details>

证明还得挑出许多数，彼此之间不能有短的规律。它要选辅助素数 $$q \equiv 3 \pmod 8, d \equiv 7 \pmod{16}$$（`QH.pairEx`），并且在搭岩泽塔时避开短的线性碰撞。为此它借用了加性组合学里 1946 年的一个构造：<a class="act" href="#rh-mega" data-thm="behrend" data-fit="1"><strong>Behrend 的数字球面</strong></a>（`sphere_rel`、`hostThickExists`）。$$(0, 1, 2)$$ 的六个排列，范数平方都是 5，都落在 $$\{0, 1, 2\}^3$$ 里的一个球面上。用进制 $$4Ld = 24$$ 编码，得到 26、49、578、624、1153、1176。进制取 24 就不会有进位，任何仿射关系都只能落在一条直线上，而直线和球面最多交于两点。全部 1,440 个短关系都不成立（把进制缩到 3，就会冒出 48 次进位碰撞，比如 $$7, 11, 15$$；加入不在球面上的中点 $$(1, 1, 1)$$，就会出现共线的三元组 $$26, 601, 1176$$）。

## 四个内核、出过的问题，和 Robin 的 5,040 悬崖 {#four-kernels-what-broke-and-robins-5040-cliff}

拿 Kevin Buzzard 的[四条标准](https://xenaproject.wordpress.com/2026/11/12/and-the-proof-is-checked-in-lean/)来检查这个压缩包，会碰到三个问题。下面逐个看它们是怎么解决的。

- **98,219 个 `.olean` 的哈希取决于构建目录。**Lean `v4.33.1` 会把源文件的绝对路径写进 `.olean` 的 linter 日志里。在同一路径下重新编译，175,187 个文件里有 175,186 个能原样复现（剩下那个的编译结果本来就不确定）。`lean4export` 会去掉 linter 日志，所以几次独立构建导出的文件完全相同，都是 61,570,595,788 字节（`sha256 5ea74b91…`）。
- **两个检查器需要更新，或者调高步数上限。**Lean `v4.36.0` 自带的旧版 `con-leche` 碰到一个互递归的自反归纳类型（`PrincipalizationCertificate`）时，以状态码 2（拒绝判断）退出；另有 5 个模块在 `decide +kernel` 上用完了 `lean4lean` 的默认步数。换成 `con-leche` 的 `master` 版，64 线程用 3 分 15 秒接受了导出的全部 1,468,418 条声明；调高 `lean4lean` 的步数上限后，175,187 个模块也全部通过。
- **自定义策略跳过了 elaborator 的检查。**扫描没有发现任何 `sorry`、`axiom`、`native_decide` 或 `unsafe` 声明，但找到了一些元编程捷径（`kexactB`，在 67 个文件里直接调用或通过 `kc%` 宏调用；还有 `kcopy` 和 32 个 `run_tac` 块），它们不预先检查类型就填入证明项。把不含可执行内容的导出文件交给 Rust 写的 `nanoda` 重放，再交给 `con-leche` 和它的 Rust 移植版 `con-ron`（这两个的可靠性都在集合论里证明过），就完全绕开了这些策略。`leanchecker` 和 `lean4lean` 又分别把每个编译好的模块重新检查了一遍。

最后一项检查把 $$\zeta(s)$$ 从定理的陈述里拿掉了。1984 年，Guy Robin 证明 RH 等价于一个关于约数和 $$\sigma(n) = \sum_{d \mid n} d$$ 的初等不等式：

$$
\sigma(n) < e^{\gamma}\, n \log\log n \qquad \text{对每个 } n > 5{,}040.
$$

把 Alpöge 的压缩包和 `kimihiro64/Robin1984` 接起来，合并后的 61.75 GB 导出文件交给 `con-leche` 和 `nanoda` 重放，就同时认证了 Robin 的界，以及 Jeffrey Lagarias 不需要阈值的变体 $$\sigma(n) \le H_n + e^{H_n}\log H_n$$。$$5{,}040$$ 本身（$$\sigma = 19{,}344$$，比值 1.00556）是第 27 个、也是最后一个例外。再往后的每个整数，比值都小于 1，包括下一个峰值 $$n = 10{,}080$$（0.98582）。

167 年来，谁提出黎曼猜想的证明，都得等人读完才能知道对不对。这一次，独立的内核一天就检查完了。数学家们还在读这 175,187 个文件。

我猜，等证明再短一些，Behrend 数字球面就用不上了。我最看好的是那条长度为 $$\sqrt{x}$$ 的 theta 提升链，它让 Stepanov 的重数在 $$\mathbb{Z}$$ 上也行得通。

<details class="rh-methods" markdown="1">
<summary>来源、验证记录与可视化数据</summary>

文中所有 Lean 声明名、文件数和验证凭据，都来自 2026 年 11 月 20–21 日公开的记录：

- **公告与源码包：**Levent Alpöge，[*Remark*](https://alpo.ge/remark.pdf)（2026 年 11 月 20 日），以及未经改动的镜像 [`Deicyde/riemann-hypothesis`](https://github.com/Deicyde/riemann-hypothesis)，提交 `40e56bab026552e089d7afcfeff08d2defb9c005`（175,187 个文件，含空行 17,374,215 行，818,755 条定理/引理，242,067 个定义/结构；Lean `v4.33.1`，Mathlib `v4.33.1`）。
- **社区认证与独立审查：**[Lean 和 Mathlib 社区的声明](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/)（2026 年 11 月 21 日），Andrew Sutherland（MIT）的[验证文件和日志](https://math.mit.edu/~drew/grh/)，Kevin Buzzard 的[四条标准清单](https://xenaproject.wordpress.com/2026/11/12/and-the-proof-is-checked-in-lean/)，以及用于 Robin 和 Lagarias 判据的 [`kimihiro64/Robin1984`](https://github.com/kimihiro64/Robin1984)。
- **结构的逆向分析：**Bartosz Naskręcki 的开源依赖图 [`nasqret/riemann-rev`](https://github.com/nasqret/riemann-rev)（0BSD），梳理了 107 条 Lean 声明、Alpöge 那份 PDF 里的两条说明、113 条依赖边、两个经机器检查的割，以及 `CoreGm.lean` 里的有理数账目。
- **完整星图的构建：**`_tools/riemann-hypothesis/build_atlas.py` 从提交 `40e56bab` 的 Git 树里取出 3,614 个目录下全部 175,187 个 `.lean` 文件的路径，生成一张分成 12 个扇区、连线互不交叉的极坐标树状图，再接上那 109 个节点和 113 条依赖弧线，按离 `Main.lean` 的图距离排成同心圆。175,187 个文件在浏览器里各自画成一颗星。文中引用的数值界由 `_tools/riemann-hypothesis/build_data.py` 独立验证。

[星图数据集（JSON）]({{ '/assets/data/riemann-hypothesis/atlas.json' | relative_url }})

</details>
