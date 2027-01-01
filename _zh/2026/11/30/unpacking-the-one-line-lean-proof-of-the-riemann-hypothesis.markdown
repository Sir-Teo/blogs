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

Levent Alpöge 和 Claude 发布了 1,740 万行的黎曼猜想证明，用 Lean 写成，每一步都能交给计算机检查。六天后，Cinna Davis 放出了 [`OneLineRH.lean`](https://github.com/1337isnot1337/riemann-hypothesis-minimal)。这个文件**高一行**，**宽 7,279,198 个字符**。

沿着这一行拖动，看看哪儿装着什么。可以直接跳到<a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"main"}'>证明开始的那个文件</a>，也可以跳到<a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"trailer"}'>最后的几百个字符</a>，它们负责把这一行变回 807 个文件。

<figure class="fig wide rm-fig" id="rm-editions" data-src="{{ '/assets/data/riemann-minimal/data.json' | relative_url }}" style="--reserve: 495px">
  <figcaption>
    <strong>装进一行的完整证明。</strong>停在按钮以外的 <code>src/</code> 文件上时，文件内容会从公开仓库里读取。第二个标签对比证明的四个版本。
  </figcaption>
</figure>

那证明到底短了多少？光看这一行看不出来，它只是把现成的文件打了个包。要看证明本身短了多少，得往前看一天。

Anthropic 的 Luke Sernau 和同事与 Claude 一起（[`lsernau/grh-lean`](https://github.com/lsernau/grh-lean)），此前已经从头重写了整个证明：先写出一个 299,902 行、方便阅读的库（`grh/`），再精简成 **76,149 行**（`grh-compact/`）。行数只剩原来的 **1/228**。

我从 `OneLineRH.lean` 里拆出全部 807 个文件，逐字节和 `grh-compact/` 核对，比较了 Anthropic 的两个版本，还用数值方法检验了证明里的不等式。下面几张图会讲它是怎么变短的，又是怎么证明 zeta 函数的每个非平凡零点都在直线 $$\operatorname{Re} s = \tfrac{1}{2}$$ 上的。这正是黎曼猜想的内容。

## 压缩了两次，不是一次 {#two-compressions-not-one}

第一次是重写。[11 月 20 日的原始版]({{ site.baseurl }}/zh{% post_url 2026-11-21-walking-through-the-lean-proof-of-the-riemann-hypothesis %})有 175,187 个文件，没有注释。`grh/` 有 803 个模块，长度是原来的 1/58。

第二次是让 Lean 多干活。`grh-compact/` 的长度又降到 `grh/` 的 1/3.94，证明的还是那五条定理。Lean 的证明由一条条叫作“策略”（tactic）的命令写成，其中有些会自己去找证明。精简版<a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"compression"}'>用得多得多</a>：行数只有四分之一，`grind` 的总调用次数却**更多**（2,713 次对 1,779 次）；按每行算，`aesop` 的用量是 13 倍，`bound` 是 14 倍。定理和引理也少了 11,141 条。

把这些全塞进一行，证明本身没有任何变化。文本只长了 2.17%，807 个文件拆出来和原来一模一样。文件按字母顺序排，所以背景文件 `src/Lib/` 占了前 67%，`src/Main.lean` 从第 4,967,428 个字符开始，证明正文 `src/New/` 占了最后三分之一的大部分。

## 数不分裂的素数，困住零点 {#counting-non-split-primes-to-trap-zeros}

这个证明从不直接去找零点，它数的是素数。如果有一个零点不在线上，素数的计数里就会出现一道越来越大的波。证明要说明的是，计数里容不下这样一道波。

它也不是每个素数都数。先选一个素数 $$d \equiv 7 \pmod 8$$，取数域 $$K = \mathbb{Q}(\sqrt{-d})$$，只留下在 $$K$$ 里**不**分裂的素数，大约占一半。对 $$d$$ 以外的奇素数 $$p$$ 来说，不分裂的意思是：$$-d$$ 模 $$p$$ 不是平方数。证明跟踪的，就是这个计数和预期相差多少。

试试<a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":false}'>把一个零点放到线外，Re ρ = 0.72</a>。它带来的波会冲破一条上限（图里大约放大了 45 倍），而证明说，只要 $$x$$ 足够大，这条上限就一定成立。再试试<a class="act" href="#rm-primes" data-fig="rm-primes" data-cmd='{"d":7,"M":4,"beta":0.72,"twistCancels":true}'>选一个坏的 d</a>，波就被藏起来了。

<figure class="fig wide rm-fig" id="rm-primes" style="--reserve: 515px">
  <figcaption>
    <strong>线外的零点会掀起一道波。</strong><em>左：</em>素数计数的误差 $$\sqrt{x}\,R_M(x)$$，实际算到 500,000，上限画成 $$0.65\,x^{8\varepsilon}$$。波大约放大了 45 倍，这样才看得到它越界；按真实大小，$$\operatorname{Re}\rho = 0.72$$ 的零点要到 $$x$$ 约为 $$10^{11}$$ 时才会碰到这条上限。<em>右：</em>真实的 zeta 零点、可以移动的零点 $$\rho$$ 和它的镜像 $$1-\rho$$，以及上限保证没有零点的区域 $$\operatorname{Re} s > \tfrac{1}{2} + 8\varepsilon$$。
  </figcaption>
</figure>

想看真实大小的波，可以去[上一篇导读]({{ site.baseurl }}/zh{% post_url 2026-11-21-walking-through-the-lean-proof-of-the-riemann-hypothesis %}#rh-wave)，亲手把一个零点推到线外。

计数的误差是对素数幂 $$\nu \equiv 1 \pmod M$$ 求和：

$$
R_M(x) \;=\; \sum_{\substack{\nu \le x \\ \nu \equiv 1 \pmod M}} \Lambda(\nu)\bigl(1 - \chi_K(\nu)\bigr)\!\left(\frac{1}{\nu} - \frac{1}{x}\right) - \frac{\log x}{\varphi(M)} - c_M.
$$

这里 $$\Lambda(\nu)$$ 在素数幂 $$p^k$$ 上等于 $$\log p$$，在其他地方为零。$$\chi_K(\nu) = (\nu/d)$$ 是勒让德符号，所以因子 $$1 - \chi_K$$ 会去掉分裂的素数。常数 $$c_M$$ 取得正好，让 $$R_M(x)$$ 围着零上下摆动。

零点 $$\rho = \beta + i\gamma$$ 只要在 $$\tfrac{1}{2}$$ 右边，就会带来一道像 $$x^{\beta - 1/2}$$ 那样增长的波。取 $$\varepsilon = (\min(\beta, 1) - \tfrac{1}{2})/51$$，就有 $$8\varepsilon < \beta - \tfrac{1}{2}$$，波迟早会超过上限。只有一条退路：如果 $$d$$ 选得不好，扭过的 $$L$$ 函数也在 $$\rho$$ 处为零，就会把波抵消掉。有一条引理（`exists_entireL_quadTwist_ne_zero`）能挑出一个素数 $$d$$，使 $$\tilde L(\chi\chi_K, \rho) \neq 0$$，剩下的矛盾由朗道引理完成。

## 余体积虎钳：定理 A、B、C {#the-covolume-vise-theorems-a-b-and-c}

这条上限是哪儿来的？办法是用两种方式量同一个量：一种说明它大不了，另一种说明它小不了。把两边共有的部分消掉，素数计数的误差就被夹在中间的缝里。这段主干论证只占 `src/New/Main.lean` 的 204 行。

- **定理 A** 把某些带整数结构的函数变得特别小，把上钳口往下压。
- **定理 B** 说明这样的函数足够多。
- **定理 C** 说明这样的函数不可能太小，把下钳口往上顶。

定理 C 靠的是一个你早就知道的事实：不等于零的整数，大小至少是 1。<a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"product","pf":1}'>乘积公式</a>就是分数版的这件事：一个分数再小，分子和分母里的素数也会分毫不差地把它补平。

按<a class="act" href="#rm-squeeze" data-fig="rm-squeeze" data-cmd='{"tab":"vise","animate":true}'>▶ 消去 4 个主项</a>，看两边共有的部分一项项消掉。然后把链长指数从 $$0.50$$ 拖开，就能看出黎曼猜想里的 $$\tfrac{1}{2}$$ 是从哪儿来的。

<figure class="fig wide rm-fig" id="rm-squeeze" style="--reserve: 530px">
  <figcaption>
    <strong>同一个量，从两边夹住。</strong>第一个标签画出上下两个界和它们共有的四项，旁边是链长 $$m = x^a$$ 的选择。第二个标签用具体的分数检验乘积公式。
  </figcaption>
</figure>

主项 $$h_{\mathrm{main}} = m k \mathfrak{U}$$ 消掉以后，只剩下一行：

$$
m \cdot \mathrm{rem} \;\le\; f\, a\, (\log b)^5. \tag{$\star$}
$$

这里 $$\mathrm{rem}$$ 装着素数计数的误差，$$m$$ 是整个构造重复的次数。两边除以 $$m$$，就省出了 $$x^{-1/2}$$。链太短，截断误差（$$x/m$$）太大；链太长，代价（$$m$$）又太高。两边一平衡，$$m$$ 就落在 $$[\sqrt{x}, 2\sqrt{x}]$$ 里。

<details class="rm-methods" markdown="1">
  <summary>三条定理的原本说法</summary>

这个量叫归一化的对数余体积 $$(V + 2\delta)/D$$。证明取 $$D$$ 个自守的目标形式（叫作“行”），把它们连续做 $$m$$ 次 theta 提升。$$V$$ 控制欧氏体积，$$\delta$$ 控制素数分母。

- **定理 A（`short_forms`）：** $$m$$ 步跷跷板恒等式加上 $$p$$ 进 jet 的整除性，让提升变短，把上界压低 $$m\cdot\mathrm{rem}$$。
- **定理 B（`enough_forms`）：** 这些短形式的平移散布在整个目标空间里，至少张成 $$(1 - 4/b^2)D$$ 个独立的行，分母上的代价不大。
- **定理 C（`integral_forms_long`）：** 在每个素数 $$\ell$$ 处取合适的 $$m$$ 重扭，把提升和伽罗瓦表示、Selmer 界联系起来。$$\mathbb{Q}$$ 上的乘积公式（$$\log\lvert q\rvert_\infty + \sum_p \log\lvert q\rvert_p = 0$$）不允许总高度降到零以下，于是下界锁在 $$h_{\mathrm{main}} - 3L$$。

</details>

## Behrend 球面与贪心覆盖 {#behrends-sphere-and-greedy-covering}

11 月我猜，等证明短一些，**Behrend 1946 年的数位球面**就用不上了。我猜错了。重写后的证明里有两个初等构造值得细看，这是头一个。

证明需要挑出很多对象（数域的“厚”无穷位），其中任何三个之间都不能有短的关系 $$\varphi(\tau/\sigma)^j = \varphi(\rho/\sigma)^i$$。Behrend 的办法是把它变成几何：把这些对象放到一个球面上。直线和球面最多交于两点，所以没有三个点在一条直线上。再把每个点的坐标当成一个数的各位数字，进制 $$B$$ 取得够大，相加时就不会进位。

先转一转下面的球面，再想办法弄坏它：<a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":true,"base":24}'>加入中点 (1,1,1)</a>，它不在球面上；或者<a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"behrend","lat":3,"addMid":false,"base":3}'>把进制缩到 3</a>，让数字发生进位。不管哪一种，都会引出 48 次不该有的碰撞。

<figure class="fig wide rm-fig" id="rm-geometry" style="--reserve: 530px">
  <figcaption>
    <strong>证明里的两个小构造。</strong>第一个标签是 Behrend 球面，可以拖动：进制取 24 时，1,440 次检验零碰撞。第二个标签是 Wolsey 的贪心覆盖，定理 B 用的就是它（<code>exists_few_translates</code>）。
  </figcaption>
</figure>

第二个构造回答一个更简单的问题：要多少份小空间，才能<a class="act" href="#rm-geometry" data-fig="rm-geometry" data-cmd='{"tab":"covering","eta":0.04}'>填满一个大空间</a>？每次都挑新增最多的那一份。定理 B 用大约 15 行证明这种贪心选法够快，办法是盯住一个数，每挑一次它都必须下降。

这个数是 $$\psi(F) = 5D\log\bigl(1 + (1 - \varphi)/\eta\bigr)$$，其中 $$\varphi$$ 是已经填满的比例。每挑一次，它至少下降 $$k$$，也就是小空间的维数，所以用不超过 $$5D\log(1 + 1/\eta)$$ 的维数就能得到 $$(1 - 4\eta)D$$ 行。取 $$D = 120, k = 12, \eta = 0.04$$，我模拟的最坏情形 48 步完成，预算是 163 步。随机选的话，14 步就全部填满。

## `grh-compact` 怎样删掉素数定理 {#how-grh-compact-deleted-the-prime-number-theorem}

素数定理说的是，数越大，素数有多稀疏。可读版用四个文件、885 行证明了它在等差数列上的版本。精简版把这 885 行全删了，换成一条 **25 行的引理**。

当初为什么需要素数定理？因为不等式 $$(\star)$$ 里混着两个误差，一个在 $$x$$ 处，是证明想要的；另一个在大得多的 $$x_1$$ 处，是碍事的：

$$
\mathrm{rem} \;=\; a\Bigl(\#\mathrm{thick}\,\bigl(R_{N_0}(x) - R_{N_0}(x_1)\bigr) + \#\mathrm{tops}\, R_1(x_1)\Bigr).
$$

有了素数定理，就知道碍事的部分在每个足够大的 $$x_1$$ 处都很小。可是 $$x_1$$ 可以由证明自己来选，所以**只要有一个好的 $$x_1$$** 就够了。这条短引理（`IsPolar.exists_window_sub_mul_le`）保证的正是这一点：碍事的部分是 $$R_{N_0}(x_1) - X\, R_1(x_1)$$，其中 $$X = \#\mathrm{tops}/\#\mathrm{thick}$$；令 $$u = \log x_1$$，简写成 $$E(u) - X E'(u)$$。对任何足够大的 $$t$$ 和 $$X \le e^t$$，窗口 $$[t, t^2]$$ 里总有一处，它不超过 $$e^{-t}$$。

它用的是反证法。假设在整个窗口里，碍事的部分都大于 $$e^{-t}$$。乘上权重 $$v^k e^{-3v}$$，再全部加起来，就会有三项必须压过第四项；可是 $$t$$ 一大，这三项各自都不到第四项的三分之一。把 $$t$$ 从 <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":20}'>20</a>（论证不成立）拖到 <a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"kernel","t":500}'>500</a>（论证成立）看看。

<figure class="fig wide rm-fig" id="rm-window" style="--reserve: 510px">
  <figcaption>
    <strong>有一个好点就够了。</strong>第一个标签画出权重 $$v^k e^{-3v}$$（$$k = \lceil t^2/9\rceil$$）怎样集中到 $$[t, t^2]$$ 里。取 $$R = 3.5$$ 时，$$t$$ 超过约 467，论证就成立。第二个标签是用真实素数算出的 $$E(u) - X E'(u)$$，在 63% 到 77% 的范围里为负。
  </figcaption>
</figure>

在<a class="act" href="#rm-window" data-fig="rm-window" data-cmd='{"tab":"dips","xIdx":2}'>用真实素数算出的曲线</a>上，好点很容易找到。

抄近路是有代价的。三个证明里，可读版的误差最紧，是 **$$x^{-1/2 + 6\varepsilon}$$**，精简版是 $$x^{-1/2 + 8\varepsilon}$$。不过最后一步毫无损失，因为 $$\varepsilon$$ 取得足够小，两种都够用。

## 全部 794 个模块与信任边界 {#all-794-modules-and-the-trust-boundary}

下图是从 `OneLineRH.lean` 里读出来的整个精简证明：**794 个模块**，以及它们之间的 **1,398 条导入**。所有模块最后都通向中心那 13 行的 `src/Main.lean`，离它最远的也不超过 22 步。

虚线圆是一堵单向墙。墙外是 573 个背景文件（`src/Lib/`），它们从墙内的 219 个证明文件（`src/New/`）里**什么也没有**导入；证明文件向外导入了 102 次。

按<a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"cascade":true}'>▶ 级联</a>，看证明怎样从外向内一步步拼起来；也可以<a class="act" href="#rm-atlas" data-fig="rm-atlas" data-cmd='{"pack":true}'>把地图铺到第 1 行上</a>。点任意一个点，能看到它的作用和代码。

<figure class="fig wide rm-fig" id="rm-atlas" data-atlas="{{ '/assets/data/riemann-minimal/atlas.json' | relative_url }}" style="--reserve: 700px">
  <figcaption>
    <strong>精简证明的全部 794 个模块。</strong>外环：背景文件，分成 12 组。内环：证明文件。中心：主干论证的 45 个地标，点<code>主干</code>可以只看它们。也可以按模块名搜索。
  </figcaption>
</figure>

我查有没有漏掉的证明时，虚惊了一场。在 Lean 里，`sorry` 表示有一步没有证。除去注释和文档，拆出来的文件里它出现了 5 次，全在 <a class="act" href="#rm-editions" data-fig="rm-editions" data-cmd='{"tab":"xray","cp":"challenge"}'>`Challenge.lean`</a> 里，而没有任何文件导入它。它只是一份留空的规格文件，供一个叫 Comparator 的工具拿 `src/Main.lean` 对照 `src/Statements.lean` 做检查。

在 `src/` 的 794 个文件里，我找到 **0 个 `sorry`**、**0 个 `axiom`**、**0 个 `native_decide`**、**0 个 `unsafe`**，也**没有任何 elaborator 捷径**（`kexactB`/`run_tac`）。五条定理都只依赖 Lean 的三条标准公理 `[propext, Classical.choice, Quot.sound]`。

11 月 20 日，机器能检查的那份证明长达 1,740 万行。五天后，就只剩 76,149 行。从入口文件出发，每个模块都能走到。我只要打开一个 204 行的文件，就能开始读主干论证。这是那六天里我最看重的变化。代码量少了两个数量级，我就能沿着主干读下去，动手检验里面的不等式。至今还没有数学家用自然语言逐条核实过所有引理。

<details class="rm-methods" markdown="1">
  <summary>复现方法、审查脚本与数据集</summary>

所有计数、偏移和数值检验都来自 [`_tools/riemann-minimal/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/riemann-minimal) 里的五个零依赖 Python 脚本：

- **`exp1_editions_audit.py`：** 解析 `OneLineRH.lean`（`1337isnot1337/riemann-hypothesis-minimal@a035fea0`，7,279,198 个字符，7,663,685 个 UTF-8 字节，zlib-9 压缩后 2.60 MB），与 `lsernau/grh-lean@72fead10/grh-compact/` 比对，807/807 个文件的 SHA-256 一致。再对比审查 `grh/`（803 个 `src/` 文件，299,902 行代码，18,234 条定理，885 行素数定理）和 `grh-compact/`（794 个 `src/` 文件，76,149 行代码，7,093 条定理，0 行素数定理，1,398 条导入，100% 可达，最大 BFS 深度 22，最长 DAG 链 54，`Lib → New` 0 条，`New → Lib` 102 条，`src/` 里 `sorry`/`axiom`/`native_decide`/`unsafe` 均为 0）。
- **`exp2_prime_and_window.py`：** 把 $$\Lambda(n)$$ 筛到 500,000；对 $$d \in \{7, 23, 31, 47\}$$、$$M \in \{1, 4, 8\}$$，用 Hurwitz zeta 函数上的欧拉–麦克劳林公式算出精确的 $$L'(1,\psi)/L(1,\psi)$$；交叉核对 `primeError_eq_sum`，误差 $$< 10^{-12}$$；计算 60 个 zeta 零点；验证 Gamma 核的“三个三分之一”不等式，以及筛出的 $$E(u) - X E'(u)$$ 低谷。
- **`exp3_squeeze_and_geometry.py`：** 验证有理数的乘积公式恒等式；模拟 `exists_few_translates`（最坏情形的 `IsSpread` 和实测的 $$\mathbb{F}_2$$ 消元）；穷举检验 $$\{0,1,2\}^3$$（1,440 次）和 $$\{0..4\}^3$$（6,048 次）里的 Behrend 球面。
- **`build_atlas.py` 和 `build_data.py`：** 生成 [`atlas.json`]({{ '/assets/data/riemann-minimal/atlas.json' | relative_url }})（281 KB）和 [`data.json`]({{ '/assets/data/riemann-minimal/data.json' | relative_url }})（73 KB）。

</details>
