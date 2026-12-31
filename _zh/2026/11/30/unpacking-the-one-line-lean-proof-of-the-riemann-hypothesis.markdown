---
layout: post
title: "拆开黎曼猜想的一行 Lean 证明"
summary: "一行代码有 7,279,198 个字符。我把里面的 807 个文件全拆开，看看证明究竟短在哪儿。"
description: >-
  1,740 万行的黎曼猜想 Lean 证明先缩小到 1/228，又被塞进一行。六张交互图讲清它的原理。
image: /assets/social/unpacking-the-one-line-lean-proof-of-the-riemann-hypothesis.png
date: 2026-11-30 01:00:00 -0500
series: lean
tags: [lean, riemann hypothesis, number theory, formal verification]
excerpt: >-
  Levent Alpöge 发布 1,740 万行的黎曼猜想证明才六天，就有人用 76,149 行 Lean 4 把它重写了一遍，体积只剩 1/228，随后又压成了物理上的一行。我拆出全部 807 个文件，核查了每个版本，做了六张交互图来讲这份精简证明的原理。
links:
  - title: OneLineRH.lean
    url: https://github.com/1337isnot1337/riemann-hypothesis-minimal
  - title: grh-lean
    url: https://github.com/lsernau/grh-lean
  - title: 上一篇导读
    url: /blogs/zh/2026/11/21/walking-through-the-lean-proof-of-the-riemann-hypothesis.html
styles:
  - /assets/css/riemann-minimal.css
scripts:
  - /assets/js/riemann-minimal.js
words: [riemann-minimal]
---

Levent Alpöge 和 Claude 发布了 1,740 万行的黎曼猜想 Lean 证明。六天后，Cinna Davis 放出了 [`OneLineRH.lean`](https://github.com/1337isnot1337/riemann-hypothesis-minimal)。这个文件**高一行**，**宽 7,279,198 个字符**。

证明到底短了多少？这一行代码会自己解压。要看证明本身短了多少，得往前看一天。

Anthropic 的 Luke Sernau 和同事与 Claude 一起（[`lsernau/grh-lean`](https://github.com/lsernau/grh-lean)）从头重写了整个证明，得到一个 299,902 行、方便阅读的库（`grh/`），以及一个 **76,149 行**的精简版（`grh-compact/`）。行数只剩原来的 **1/228**。

我从 `OneLineRH.lean` 里拆出全部 807 个文件，逐字节和 `grh-compact/` 核对，审查了 Anthropic 的两个版本，还用数值方法检验了证明里的不等式。下面六张交互图会展示它是怎么变小的，又是怎么把每个非平凡零点锁在 $$\operatorname{Re} s = \tfrac{1}{2}$$ 上的。

## 压缩了两次，不是一次 {#two-compressions-not-one}

第一次，[11 月 20 日的原始版]({{ site.baseurl }}/zh{% post_url 2026-11-21-walking-through-the-lean-proof-of-the-riemann-hypothesis %})被重写成 `grh/`：803 个干净的模块取代了 175,187 个没有注释的文件，缩小了 58 倍。第二次，`grh/` 精简成 `grh-compact/`，又缩小了 3.94 倍，对外给出的五条定理一条没少。

下图可以比较四个版本，看各种证明策略（tactic）的用量怎么变化。也可以打开<a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"main"}'>第 1 行透视</a>，在这一整行上拖动，对照查看转义后的元组和解码后的 Lean 4 源码。

<figure class="fig wide rm-fig" id="rm-editions" data-src="{{ '/assets/data/riemann-minimal/data.json' | relative_url }}" style="--reserve: 495px">
  <figcaption>
    <strong>四个版本，以及第 1 行显微镜。</strong> <em>标签 1：</em>左边是四次发布各自的代码行数，右边是从 <code>grh/</code> 到 <code>grh-compact/</code>，每千行里 Lean 4.35 策略的使用密度。<em>标签 2：</em><code>OneLineRH.lean</code> 的全部 7,279,198 个字符，可以实时对照原文和解码结果。
  </figcaption>
</figure>

`grh-compact/` 的行数只有 `grh/` 的四分之一，`grind` 的总调用次数却**更多**（2,713 次对 1,779 次）。`aesop` 的密度是原来的 13 倍，`bound` 是 14 倍，定理和引理少了 11,141 条。

`OneLineRH.lean` 再把 807 个文件存成转义过的字符串对，只多出 2.17% 的体积，807 个文件的 SHA-256 全部一致。文件按字母顺序排：`src/Lib/` 占前 67%，<a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"main"}'>`src/Main.lean`</a> 正好在衔接处（第 4,967,428 列），`src/New/` 占最后三分之一。

## 数不分裂的素数，困住零点 {#counting-non-split-primes-to-trap-zeros}

这个证明从不直接去找零点。它选一个虚二次域 $$K = \mathbb{Q}(\sqrt{-d})$$，其中素数 $$d \equiv 7 \pmod 8$$，然后只看满足 $$\nu \equiv 1 \pmod M$$、并且在 $$K$$ 里**不**分裂的素数幂，跟踪它们的加权误差：

$$
R_M(x) \;=\; \sum_{\substack{\nu \le x \\ \nu \equiv 1 \pmod M}} \Lambda(\nu)\bigl(1 - \chi_K(\nu)\bigr)\!\left(\frac{1}{\nu} - \frac{1}{x}\right) - \frac{\log x}{\varphi(M)} - c_M.
$$

这里 $$\Lambda(\nu)$$ 在素数幂 $$p^k$$ 上等于 $$\log p$$，在其他地方为零；$$\chi_K(\nu) = (\nu/d)$$ 是勒让德符号；$$c_M$$ 是精确算出的常数，减掉它，$$R_M(x)$$ 就围着零上下振荡。

试试<a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":false}'>在 Re ρ = 0.72 处放一个线外零点</a>，它带来的波会越长越大（图里大约放大了 45 倍），最后冲破单侧上限 $$x^{8\varepsilon - 1/2}$$。再打开<a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":true}'>模拟坏的 d</a>，看一个坏的二次扭怎样把尖峰抹掉。

<figure class="fig wide rm-fig" id="rm-primes" style="--reserve: 515px">
  <figcaption>
    <strong>素数探测器与朗道的单侧陷阱。</strong> <em>左：</em>用真实筛法算到 500,000 的 $$\sqrt{x}\,R_M(x)$$，上限画成 $$0.65\,x^{8\varepsilon}$$。放进去的线外波大约放大了 45 倍，这样在 500,000 之内就能看到它越界；按真实大小，$$\operatorname{Re}\rho = 0.72$$ 的零点要到 $$x$$ 约为 $$10^{11}$$ 时才会碰到这条上限。<em>右：</em>临界带，标出了真实的 zeta 零点、可以移动的 $$\rho$$ 和 $$1-\rho$$，以及无零点区域 $$\operatorname{Re} s > \tfrac{1}{2} + 8\varepsilon$$。
  </figcaption>
</figure>

只要有一个零点 $$\rho = \beta + i\gamma$$ 落在 $$\tfrac{1}{2}$$ 右边，就会激起一道像 $$x^{\beta - 1/2}$$ 那样增长的波。取 $$\varepsilon = (\min(\beta, 1) - \tfrac{1}{2})/51$$，就有 $$8\varepsilon < \beta - \tfrac{1}{2}$$，波迟早会超过上限。唯一的例外，是扭过的 $$L$$ 函数恰好也在 $$\rho$$ 处为零，把极点的留数抵消掉。一条零点密度引理（`exists_entireL_quadTwist_ne_zero`）可以挑出一个素数 $$d$$，使 $$\tilde L(\chi\chi_K, \rho) \neq 0$$，剩下的矛盾由朗道引理完成。

## 余体积虎钳：定理 A、B、C {#the-covolume-vise-theorems-a-b-and-c}

最顶层的证明只占 `src/New/Main.lean` 的 204 行。三条定理给同一个量定了上下界。这个量叫归一化的对数余体积 $$(V + 2\delta)/D$$。取 $$D$$ 个自守的目标形式（叫作“行”），把它们连续做 $$m$$ 次 theta 提升，$$V$$ 控制欧氏体积，$$\delta$$ 控制素数分母。

- **定理 A（`short_forms`）：** $$m$$ 步跷跷板恒等式加上 $$p$$ 进 jet 的整除性，让提升变短，把上界压低 $$m\cdot\mathrm{rem}$$。
- **定理 B（`enough_forms`）：** 这些短形式的平移散布在整个目标空间里，至少张成 $$(1 - 4/b^2)D$$ 个独立的行，分母上的代价不大。
- **定理 C（`integral_forms_long`）：** 在每个素数 $$\ell$$ 处取合适的 $$m$$ 重扭，把提升和伽罗瓦表示、Selmer 界联系起来。**$$\mathbb{Q}$$ 上的乘积公式**（$$\log\lvert q\rvert_\infty + \sum_p \log\lvert q\rvert_p = 0$$）不允许总高度降到零以下，于是下界锁在 $$h_{\mathrm{main}} - 3L$$。

按<a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"vise","animate":true}'>▶ 消去 4 个主项</a>，看两边共有的四个大项逐个消去，只剩 $$(\star)$$。把链长指数 $$a$$ 从 $$0.50$$ 拖开，就能看出 $$\tfrac{1}{2}$$ 是从哪儿来的。也可以打开<a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"product","pf":1}'>乘积公式</a>，看阿基米德一侧和 $$p$$ 进一侧怎样精确平衡。

<figure class="fig wide rm-fig" id="rm-squeeze" style="--reserve: 530px">
  <figcaption>
    <strong><code>star_inequality</code> 的内部。</strong> <em>标签 1：</em>3D 余体积虎钳，定理 A+B 和定理 C 从两头夹住 $$(V + 2\delta)/D$$；旁边是 $$m = x^a$$ 的拉锯，以及分四步消去的账本。<em>标签 2：</em><code>HeightLe.nonneg</code> 背后那条精确的乘积公式。
  </figcaption>
</figure>

消掉两个钳口共有的主项 $$h_{\mathrm{main}} = m k \mathfrak{U}$$，就剩下一行：

$$
m \cdot \mathrm{rem} \;\le\; f\, a\, (\log b)^5. \tag{$\star$}
$$

两边除以 $$m$$，就省出了平方根 $$x^{-1/2}$$。链太短，截断误差（$$x/m$$）太大；链太长，提升的代价（$$m$$）又太高。两边一平衡，就锁定了 $$m \in [\sqrt{x}, 2\sqrt{x}]$$。

## Behrend 球面与贪心覆盖 {#behrends-sphere-and-greedy-covering}

11 月我猜，等证明短一些，**Behrend 1946 年的数位球面**就用不上了。我猜错了。重写后的证明里有两个初等构造值得细看，这是头一个。证明需要挑出一些“厚”的无穷位，它们之间不能有短的乘法关系 $$\varphi(\tau/\sigma)^j = \varphi(\rho/\sigma)^i$$。`exists_three_term_free` 的办法是在立方体里取一个球面上的格点，再用很大的进制 $$B$$ 编码。一条直线和球面最多交于两点，所以任何三个向量都不共线；进制够大，就不会有进位。

先转一转下面的 3D 球面，再试试<a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":true,"base":24}'>加入中点 (1,1,1)</a>，或者<a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":false,"base":3}'>把进制缩到 3</a>，都会引出 48 次不该有的碰撞。切到<a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"covering","eta":0.04}'>Wolsey 贪心覆盖</a>，可以看定理 B 怎样用一个 15 行的对数势函数证明覆盖。

<figure class="fig wide rm-fig" id="rm-geometry" style="--reserve: 530px">
  <figcaption>
    <strong>证明里的组合学。</strong> <em>标签 1：</em>可以拖动旋转的 3D Behrend 球面（进制 24 时 1,440 次检验零碰撞；破坏球面或把进制缩到 3，就有 48 次碰撞）。<em>标签 2：</em>定理 B 的贪心覆盖（<code>exists_few_translates</code>），跟踪张成的维数和不增的李雅普诺夫和 $$\#t\cdot k + \psi(F_t)$$。
  </figcaption>
</figure>

在定理 B 里，`exists_few_translates` 只跟踪一个势函数 $$\psi(F) = 5D\log\bigl(1 + (1 - \varphi)/\eta\bigr)$$。因为平移足够分散，每次贪心选取至少让 $$\psi$$ 下降源空间的维数 $$k$$，这就保证用不超过 $$5D\log(1 + 1/\eta)$$ 的维数能得到 $$(1 - 4\eta)D$$ 行。取 $$D = 120, k = 12, \eta = 0.04$$，最坏情形 48 步完成，预算是 163 步；随机的 $$\mathbb{F}_2$$ 平移只要 14 步就达到 100%。

## `grh-compact` 怎样删掉素数定理 {#how-grh-compact-deleted-the-prime-number-theorem}

不等式 $$(\star)$$ 里，$$x$$ 处的素数误差和一个大得多的尺度 $$x_1$$ 混在一起：

$$
\mathrm{rem} \;=\; a\Bigl(\#\mathrm{thick}\,\bigl(R_{N_0}(x) - R_{N_0}(x_1)\bigr) + \#\mathrm{tops}\, R_1(x_1)\Bigr).
$$

想把 $$R_{N_0}(x)$$ 单独拿出来，就得控制 $$R_{N_0}(x_1) - X\, R_1(x_1)$$，其中 $$X = \#\mathrm{tops}/\#\mathrm{thick}$$。可读版 `grh/` 用四个文件（885 行代码）证明了完整的等差数列素数定理，误差指数在三个证明里最紧：**$$x^{-1/2 + 6\varepsilon}$$**。

`grh-compact/` 把素数定理的 885 行全部删掉，换成一条 **25 行的 Gamma 核引理**（`IsPolar.exists_window_sub_mul_le`）。对任何足够大的 $$t$$ 和 $$X \le e^t$$，它保证存在一点 $$u = \log x_1 \in [t, t^2]$$，使 $$E(u) - X E'(u) \le e^{-t}$$。

把 $$t$$ 从 <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":20}'>t = 20</a> 拖到 <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":500}'>t = 500</a>，权函数 $$v^k e^{-3v}$$ 会集中在 $$[t, t^2]$$，把三个积分项都压到 $$\tfrac{1}{3}$$ 以下。

也可以打开<a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"dips","xIdx":2}'>真实筛出的低谷</a>，看实际算出的曲线，以及 $$9\varepsilon \to 8\varepsilon \to 6\varepsilon$$ 的取舍。

<figure class="fig wide rm-fig" id="rm-window" style="--reserve: 510px">
  <figcaption>
    <strong>删掉素数定理。</strong> <em>标签 1：</em>Gamma 聚光灯 $$v^k e^{-3v}$$（$$k = \lceil t^2/9\rceil$$）对准 $$[t, t^2]$$；取 $$R = 3.5$$ 时，$$t$$ 超过约 467，“三个三分之一”的矛盾就成立。<em>标签 2：</em>真实筛出的 $$E(u) - X E'(u)$$ 在 63%–77% 的范围内为负，另附三个版本的指数阶梯。
  </figcaption>
</figure>

假如 $$E(v) - X E'(v) > e^{-t}$$ 在 $$[t, t^2]$$ 上处处成立，那么在外侧加两个指数项，就能让被积函数在 $$(0, \infty)$$ 上一直非负。可是乘上 $$v^k$$ 再积分，三个正项各自都不到负项 $$-e^{-t}$$ 大小的 $$\tfrac{1}{3}$$，矛盾。从 $$6\varepsilon$$ 退到 $$8\varepsilon$$，对朗道引理毫无影响，却省掉了整整一章解析数论。

## 全部 794 个模块与信任边界 {#all-794-modules-and-the-trust-boundary}

下图是从 `OneLineRH.lean` 解析出来的完整精简代码库：**794 个 `src/` 模块**、**169 条目录分支**、**1,398 条真实的 `import` 边**，还有 **45 个主干地标**，最后都汇入 `src/Main.lean` 的 13 行。

从 `Main.lean` 出发，最多 22 跳就能到达任何一个模块。虚线圆是一堵单向墙：`src/Lib/`（573 个背景文件）从 `src/New/`（219 个证明文件）导入的文件数是**零**，而 `New/` 有 102 座桥通向墙外。按<a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"pack":true}'>⇄ 第 1 行</a>，整张图会塌缩到物理第 1 行上；按<a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"cascade":true}'>▶ 级联</a>，可以重放从外向内的验证过程；也可以点任意一颗星，再打开 `{ } 代码`。

<figure class="fig wide rm-fig" id="rm-atlas" data-atlas="{{ '/assets/data/riemann-minimal/atlas.json' | relative_url }}" style="--reserve: 700px">
  <figcaption>
    <strong>794 个模块的证明天文台。</strong> 外环：<code>src/Lib/</code> 的 573 个背景模块，分成 12 个扇区。虚线墙：<code>Lib → New</code> 的导入为 0。中环：<code>src/New/</code> 的 219 个证明模块。中心：45 个地标汇入 <code>src/Main.lean</code>。可以打开<code>星空</code>，只看<code>主干</code>，或者按模块名搜索。
  </figcaption>
</figure>

我查有没有漏掉的证明时，虚惊了一场。除去注释和文档，拆出来的文件里 `sorry` 出现了 5 次，全在顶层的 `Challenge.lean` 里。没有任何文件导入 `Challenge.lean`，它只是一份留空的规格文件，供 Comparator（`comparator.json`）拿 `src/Main.lean` 对照 `src/Statements.lean` 做验证。

扫描 `src/` 的全部 794 个文件，结果是 **0 个 `sorry`**、**0 个 `axiom`**、**0 个 `native_decide`**、**0 个 `unsafe`**，也**没有任何 elaborator 捷径**（`kexactB`/`run_tac`）。对外给出的五条定理只依赖 `[propext, Classical.choice, Quot.sound]`。

11 月 20 日，机器能检查的那份证明长达 1,740 万行。五天后，就只剩 76,149 行。从入口文件出发，每个模块都能走到。我只要打开一个 204 行的文件，就能开始读主干论证。这是那六天里我最看重的变化。代码量少了两个数量级，我就能沿着主干读下去，动手检验里面的不等式。至今还没有数学家用自然语言逐条核实过所有引理。

<details class="rm-methods" markdown="1">
  <summary>复现方法、审查脚本与数据集</summary>

所有计数、偏移和数值检验都来自 [`_tools/riemann-minimal/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/riemann-minimal) 里的五个零依赖 Python 脚本：

- **`exp1_editions_audit.py`：** 解析 `OneLineRH.lean`（`1337isnot1337/riemann-hypothesis-minimal@a035fea0`，7,279,198 个字符，7,663,685 个 UTF-8 字节，zlib-9 压缩后 2.60 MB），与 `lsernau/grh-lean@72fead10/grh-compact/` 比对，807/807 个文件的 SHA-256 一致。再对比审查 `grh/`（803 个 `src/` 文件，299,902 行代码，18,234 条定理，885 行素数定理）和 `grh-compact/`（794 个 `src/` 文件，76,149 行代码，7,093 条定理，0 行素数定理，1,398 条导入，100% 可达，最大 BFS 深度 22，最长 DAG 链 54，`Lib → New` 0 条，`New → Lib` 102 条，`src/` 里 `sorry`/`axiom`/`native_decide`/`unsafe` 均为 0）。
- **`exp2_prime_and_window.py`：** 把 $$\Lambda(n)$$ 筛到 500,000；对 $$d \in \{7, 23, 31, 47\}$$、$$M \in \{1, 4, 8\}$$，用 Hurwitz zeta 函数上的欧拉–麦克劳林公式算出精确的 $$L'(1,\psi)/L(1,\psi)$$；交叉核对 `primeError_eq_sum`，误差 $$< 10^{-12}$$；计算 60 个 zeta 零点；验证 Gamma 核的“三个三分之一”不等式，以及筛出的 $$E(u) - X E'(u)$$ 低谷。
- **`exp3_squeeze_and_geometry.py`：** 验证有理数的乘积公式恒等式；模拟 `exists_few_translates`（最坏情形的 `IsSpread` 和实测的 $$\mathbb{F}_2$$ 消元）；穷举检验 $$\{0,1,2\}^3$$（1,440 次）和 $$\{0..4\}^3$$（6,048 次）里的 Behrend 球面。
- **`build_atlas.py` 和 `build_data.py`：** 生成 [`atlas.json`]({{ '/assets/data/riemann-minimal/atlas.json' | relative_url }})（281 KB）和 [`data.json`]({{ '/assets/data/riemann-minimal/data.json' | relative_url }})（73 KB）。

</details>
