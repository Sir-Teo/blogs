---
layout: post
title: "走进循环权重空间程序"
summary: "一个只用 928 个权重的迷宫求解器，20 次测试全没过。问题出在舍入上。"
description: >-
  审查 29 个手写权重的循环 transformer：float32 在哪里让它们出错，Adam 为什么容不下它们，还有一个实时运行、只有 338 个权重的生命游戏。
image: /assets/social/programming-in-weight-space.png
date: 2026-11-26 10:00:00 -0500
tags: [transformers, interpretability, float32, optimization, game of life]
excerpt: >-
  Claude Opus 直接推导并写出了 29 个循环 transformer 的权重，一步梯度下降都没用。我把循环的计算过程画了出来，在 NumPy 和 PyTorch 里审查了全部 29 个模型，测试了 Adam 为什么会弄坏它们，在 float32 里救活了那个 928 个权重的迷宫模型，还写了一个 338 个权重的生命游戏 transformer，就在这个标签页里实时运行。
links:
  - title: LoopedWSP 仓库
    url: https://github.com/mbzuai-oryx/LoopedWSP
  - title: 实验脚本
    url: https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp
styles:
  - /assets/css/quiet.css
  - /assets/css/looped-wsp.css
scripts:
  - /assets/js/looped-wsp.js
words: [looped-wsp]
---

MBZUAI 的 [LoopedWSP](https://github.com/mbzuai-oryx/LoopedWSP) 里，最小的迷宫求解器只用 928 个权重。我用 `float32` 一跑，测试的 20 个迷宫里，它连一条路都没画出来。原来有一步得分清两个整数，可在这个精度下，它们舍入后就变成了同一个数。

这件事可以亲眼看到。多按几下 <a class="act" href="#lt-stick" data-stick="add">+1</a>。

<figure class="fig wide quiet lt-stick" id="lt-stick">
  <div class="lt-stick-body"></div>
  <figcaption>两个计数器都从 16,777,213 开始，每按一下加 1。空心点是精确的数，实心点是 <code>float32</code> 留下的数，由你的浏览器来舍入。</figcaption>
</figure>

数到 16,777,216，它就卡住了。再往上，`float32` 每隔一个整数才存得下一个。<a class="act" href="#lt-stick" data-stick="solver">求解器启动最后一步用的那个数</a>，正好是存不下的。

这个月早些时候，MBZUAI 发布了 29 个 transformer。Claude Opus 用普通的注意力层和 ReLU 层推导出了权重，没用训练数据，也没做梯度下降。其中四个较新的模型会下国际象棋，每个约有 159,000 到 161,000 个活跃参数，最高能下到 3,009 Elo。

换个精度，输入变长，或者让优化器走一步，还有哪些程序能照常工作？我把 29 个网络都克隆下来，用 NumPy 和 PyTorch 重做了检查，又自己搭了两个电路。

## 循环 transformer 怎样计算 {#how-a-looped-transformer-computes}

标准 transformer 把 $$L$$ 个不同的块一层层叠起来，想算得更深，就要更多权重。循环 transformer 只留一个小块，把它的输出再喂给自己，重复 $$R$$ 次。[Inkling 2 Mini]({{ '/zh/2026/11/23/inside-inkling-2-mini.html' | relative_url }}) 用的是同一个想法，只是那里循环三遍，这里循环几百遍。

每一轮循环就像一个时钟周期。每个 token 都带着一小串数字，其中每一格就是一个有名字的寄存器。注意力负责读取邻居，ReLU 层负责更新 token 自己的寄存器。按下面的**播放**，可以看 LoopedWSP 的 `parity` 电路沿着一串比特往右走，一路记着到目前为止 1 的个数是奇数还是偶数。这些比特你可以改。它的注意力层和 ReLU 层一共只有 33 个非零权重。也可以打开 <a class="act" href="#lt-how" data-fig="lt-how" data-cmd='{"mode":"maze","t":140}'>4 个注意力头的迷宫求解器</a>，看广度优先搜索（BFS）从终点向外铺开，每循环一轮走一步，再从起点回溯出路径。

<figure class="fig wide lt-fig" id="lt-how" data-src="{{ '/assets/data/looped-wsp/data.json' | relative_url }}" style="--reserve: 880px;">
  <figcaption>
    <strong>循环 transformer 的内部。</strong><em>标签 1</em> 用 JavaScript 运行 LoopedWSP 原版的 <code>parity</code> 权重。你可以翻转输入比特，拖动旋转，或者在<em>循环（1×6）</em>和<em>标准（6×）</em>之间切换。<em>标签 2</em> 让 <code>maze_core_19k</code> 走一个 30×30 的迷宫。点一个空格子，看看四个头从那里读到了什么。
  </figcaption>
</figure>

在 `parity` 里，位置 $$i$$ 上的注意力头给位置 $$j$$ 打 $$-50\bigl(j - (i-1)\bigr)^2$$ 分，这样就把左邻居的奇偶值 `c2` 抄进临时寄存器 `c3`。接着八个 ReLU 算出 `c1 ⊕ c3` 并清空 `c3`，于是每循环一轮，答案就往右推进一个 token。在 `maze_core_19k` 里，四个头分别正对下、左、右、上。每一轮让 BFS 波前走一步；波前到达 `S` 之后，最短路径开始回溯，到第 224 轮，状态停在一个不动点上，一直跑到第 900 轮都没再变。

## 2²⁴：float32 的墙 {#the-2-float32-wall}

我审查了全部 29 份权重文件，并把 25 个算法模型分别用 `float64` 和原生 `float32` 从头到尾跑了一遍。`sudoku_extreme` 跑了 10,000 轮。`web_of_lies` 和 `shuffled_objects` 各跑了五道真实的 `google-deepmind/bbeh` 题目。`chess_v16` 有 4.71 亿参数，我只检查了五轮。

<figure class="fig wide lt-fig" id="lt-audit" style="--reserve: 680px;">
  <figcaption>
    <strong>LoopedWSP 的全部 29 个网络，加上我写的两个。</strong><span class="only-hover">把鼠标移到</span><span class="only-touch">点按</span> <em>2²⁴ Float32 墙</em>里的任意圆点，下方会把它最大的权重拆成 32 个比特。<em>精确尾数下限</em>显示每个电路最少要多少位，第三个标签列出全部 31 个。
  </figcaption>
</figure>

32 位浮点数用 24 位来存数字本身，这部分叫尾数。过了 $$2^{24} = 16{,}777{,}216$$，24 位就不够存下每一个整数了。相邻两个浮点数的间隔（`ULP`）变成 2，奇数从此消失。

最大权重低于 $$2^{24}$$ 的网络，凡是测过的都能通过原生 `float32`：20 个算法模型全部通过，`chess_v16` 的偏差也只有 $$2.8\times 10^{-13}$$。超过 $$2^{24}$$ 的，<a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"wall","filter":"fail"}'>五个里有四个失败</a>：`clrs_mst_prim`（$$2.0\times 10^{10}$$）、`web_of_lies`（BBEH 上 5 题全错）、`shuffled_objects`（200 个 token 的小题能过，3,000 个 token 的完整 BBEH 题目 5 道全错），以及 `maze_size_1k`（一个路径格都没输出）。

只有 `dyck_languages` 活了下来：它只有一个权重超过 $$2^{24}$$，是注意力查询矩阵里的 $$-2\times 10^{8}$$，而这个数在 `float32` 里恰好能精确表示。

切换到 <a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"floors"}'>精确尾数下限</a>，可以看到每个电路最少要多少位尾数。`maze_core_19k` 降到 9 位仍然精确，比 16 位浮点数的尾数还少。`maze_size_1k` 却需要 38 位。

## 精确的零就是导线的绝缘层 {#exact-zeros-are-wire-insulation}

这 29 个模型里，几乎所有参数都是精确的 `0.0`，在 `chess_v16` 上更是高达 99.97%（4.706 亿个参数里只有 160,878 个活跃）。这些零就是导线的绝缘层。在 `parity` 里，有个通道装着 token 位置的平方 $$i^2$$，最大能到 1,680 万。紧挨着它的，是一个不是 0 就是 1 的逻辑比特。好比一根高压线旁边走着 1 伏的信号线。有了权重矩阵里精确的零，前者才不会在每一轮循环里短路到后者上。

为了验证这一点，我比较了两种做法：**只给精确的零**加噪声（活跃权重冻结），或者**只扰动活跃的非零权重**（精确的零保持不动）。零值加的是加性噪声 $$N(0, \sigma^2)$$；活跃权重加的是相对噪声 $$w\,(1 + N(0, \sigma^2))$$。所以 $$\sigma$$ 在前一组里是绝对大小，在后一组里是相对于每个权重的比例。

<figure class="fig wide lt-fig" id="lt-zeros" style="--reserve: 710px;">
  <figcaption>
    <strong>精确的零是电路的绝缘层。</strong>左边，<code>c5 (i²)</code> 这根线穿过 <code>parity</code> 的 6×8 权重矩阵 <code>W₁</code>。在<em>击穿零值</em>和<em>扰动活跃权重</em>之间切换，再拖动 σ。右边是每个噪声水平下的准确率。<em>逐轮漂移</em>显示误差怎样越滚越大。
  </figcaption>
</figure>

噪声加在精确的零上，比加在活跃权重上更容易弄坏电路，需要的 $$\sigma$$ 更小：`chains` 和 `graph` 上约小 1,000 倍，`maze_core_19k` 和生命游戏上小 10 到 100 倍，`parity` 上不到 10 倍。看 `chains` 在 $$\sigma = 10^{-6}$$ 时的<a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"chains"}'>逐轮漂移</a>：零值里的噪声累积 17 轮，误差达到 37.0；加在活跃权重上，最后只有 0.051。两者差 727 倍。在 <a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"graph"}'>`graph`</a> 上，差距是 6,400 倍。

## Adam 为什么容不下这些权重 {#why-adam-rejects-these-weights}

梯度下降既找不到手写的解 $$W^{\star}$$，也守不住它。想知道原因，我把 `parity` 移植到 PyTorch，输出和 NumPy 完全一致，再让精确的反向传播穿过全部 16 轮循环。

<figure class="fig wide lt-fig" id="lt-train" style="--reserve: 730px;">
  <figcaption>
    <strong>从手写权重 W* 出发训练。</strong><em>标签 1</em> 是 W* 周围实测的损失。重放 Adam，看看每种训练会走到哪里，再比较 16、32、64 位比特串上的准确率。另外两个标签显示每个权重上的梯度（<code>|∂L/∂W₁|</code>），以及训练能修好多大的损伤。
  </figcaption>
</figure>

有三个发现很突出。第一，看<a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"grad"}'>梯度剖析</a>：在 $$W^{\star}$$ 处，梯度的平方有 99.995% 落在精确的零上（范数 64.5，而 33 个活跃权重加起来只有 0.45）。`W1` 里 $$i^2$$ 这根线紧挨着真正干活的神经元，所以训练使劲去拉的，偏偏是那些必须保持为零的连接。

第二，哪怕损失已经极小，Adam 也能让准确率崩掉。把 `W_out` 放大 10 倍，损失就降到 0.0000。可是稠密 Adam（每个权重都可以改）仍然让准确率从 100% 掉到 55%。Adam 会拿每个梯度除以它自己近期的大小 $$\sqrt{\hat{v}}$$，于是再小的梯度也会走出完整的一步，零也不例外。

把学习率降到 $$10^{-4}$$，看上去就没事了。中途一度跌到 49%，但在 16 位的比特串上最后回到 100%。再拿 32 位一测，就露馅了。零值权重里已经漏进了一点点（十个矩阵合计 L2 范数 0.028），$$i^2$$ 又大了 4 倍，准确率跌到 48%。

第三，冻结那 139 个零，Adam 就能平稳地改进：损失从 0.313 降到 0.048，16、32、64 位上的准确率都保持 100%。在<a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"basin"}'>恢复盆地</a>里，$$\sigma = 0.001$$ 时，这种带掩码的 Adam 甚至能修好受损的活跃权重，把准确率从 82% 拉回 100%；到了 $$\sigma = 0.002$$，就修不回来了。从随机权重出发也不行。我用 AdamW 训练了一个更宽的循环 transformer，有 8,642 个参数，它在 4 位比特串上始终没有超过 67%。

## 捷径、时钟，以及救活 928 个权重的迷宫 {#shortcuts-clocks-and-rescuing-the-928-weight-maze}

六个迷宫模型是真的在跑 BFS，还是记住了 30×30 的捷径？我用七种尺寸（10×10 到 40×40）各测了三个随机迷宫，再加上三个难题：`open_room` 有 $$1.9\times 10^{15}$$ 条同样短的路径，`unsolvable` 无解，`snake_405` 是一条 404 步的长廊。

<figure class="fig wide lt-fig" id="lt-maze" style="--reserve: 690px;">
  <figcaption>
    <strong>迷宫求解器为什么会卡住？</strong>跟着四个步骤修好它。在梯形上拖动，看看舍入把它变成了什么样。另外两个标签测试七种尺寸的迷宫，以及 <code>snake_405</code> 跑 1,415 轮和 1,850 轮的结果。
  </figcaption>
</figure>

在<a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":false}'>泛化标签页</a>里，`maze_core_19k` 解出了从 10×10 到 40×40 的全部 21 个迷宫，所有模型都能正确处理并列路径和无解的网格。

`maze_size_10k` 看上去只会 30×30，但打开<a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":true}'>屏蔽 `\n`</a> 就会发现，更小的 12 个网格它全都解对了，出错的只是换行符的读出。在 31×31 和 40×40 上，它仍然失败。

在 <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"snake"}'>`snake_405`</a> 上，`maze_size_1k` 走到 403 格中的第 67 格就停了，原因只是预算不够：1,415 轮里，945 轮用来启动坐标，403 轮用来跑 BFS，留给回溯的恰好只剩 67 轮。权重一个不改，只把 $$R$$ 加到 1,850，403 格就全部走完。

用原生 `float32` 跑 `maze_size_1k` 时，我发现了两处舍入误差。第一处在启动时，就是开头那张图里的数。偏置是 −30,998,529，到了这么大，相邻两个浮点数相差 2（`ULP = 2`）。偏置被舍入到了偶数，20 个迷宫里没有一个能开始回溯。

把这个门缩小 16 倍，启动就正常了。试试<a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"half_fix_f32"}'>只做修复 1</a>，回溯在第 1057 轮起步（`o = 1`），随即就卡住了。

这就是第二处误差。求解器要判断某个值是不是刚好对上，用的是一个梯形：在那个值附近是 1，离远了就是 0。它的折点在 ±0.4 和 ±0.6。偏置在 64,576 附近时，浮点数每一步是 1/256，这几个折点落在两步之间。梯形的顶从 1.000000 抬到了 1.015625。只多了 1/64，可下一轮又被 1000 倍的门放大成 +15.625。

把折点挪到二进制分数 ±0.25 和 ±0.75（配合 `W2 = ±2`），每个折点就都踩在步子上了。现在 20 位尾数就够，原来要 38 位。

有两行哈希没用到，删掉后得到 `maze_904_fp32`（仍符合原规格）；再删掉没用到的空字符串 logit，得到 <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"maze_891_f32"}'>`maze_891_fp32`</a>（稠密 891 个权重，非零 135 个）。两者在原生 PyTorch `float32` 里把 **20 个测试迷宫全部解出**。`maze_891_fp32` 还解出了 `open_room`、`unsolvable` 和 `snake_405`（$$R = 1{,}850$$），在我交叉检查的五个迷宫上，原生 NumPy `float32` 的结果也一致。

## 338 个权重的生命游戏 {#game-of-life-in-338-weights}

我按这些规则从零写了一个单层、单头的循环 transformer（核心权重 338 个，非零 42 个，$$d = 10$$）。它在 16×16 的环面上精确运行康威生命游戏，每轮循环走一代。

<figure class="fig wide lt-fig" id="lt-gol" style="--reserve: 670px;">
  <figcaption>
    <strong>实时运行的 338 权重康威生命游戏 transformer。</strong>JavaScript 运行的就是同一组矩阵，每一轮都把全部 256 个格子与精确的生命游戏对照。点一个格子，看看它读了哪九格，也可以切换到<em>平面 16×16 / 绘制</em>，自己画一个图案。
  </figcaption>
</figure>

每个格子带着自己行号和列号的八个正弦、余弦值，棋盘因此首尾相接。另外还有一个表示死活的比特 $$a_i \in \{0,1\}$$。注意力用一个平顶的余弦核给行、列偏移 $$\Delta$$ 打分：

$$
f(\Delta) = \Bigl(1 + \cos\tfrac{2\pi}{H}\Bigr)\cos\tfrac{2\pi\Delta}{H} - \tfrac{1}{2}\cos\tfrac{4\pi\Delta}{H},
$$

它在 $$\Delta \in \{-1, 0, +1\}$$ 上取相同的值，在 $$\lvert\Delta\rvert \ge 2$$ 时严格更低。softmax 把 3×3 邻域的平均值写进通道 9。接着四个 ReLU 搭出一个和迷宫里相似的梯形，折点都是二进制分数。$$u_i = 9s_i - \tfrac{1}{2}a_i \in [2.375, 3.625]$$ 时它是高的，通道 8 就这样重新归到 0 或 1。

所有阈值都是二进制分数，而且 $$\max\lvert w\rvert = 32.07$$，所以这些矩阵在 `FP64`、`FP32`、`FP16` 下都保持精确，连 <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"bf16","steps":20}'>8 位 BF16 下的 R-pentomino</a> 混沌演化 50 代也一格不差。切换到 <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"b10","steps":12}'>10 位截断</a>或<a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"glider_16x16","prec":"zleak","steps":10}'>零值泄漏</a>，就能亲眼看到舍入误差和跨通道泄漏怎样毁掉棋盘。

最大权重低于 $$2^{24}$$ 的二十个模型都通过了原生 `float32` 测试。`maze_core_19k` 只留 9 位精度也能工作。那个只有 338 个权重的生命游戏电路，在浏览器里用 BF16 就能跑。

难的是让优化器知道哪些连接不能碰。在这些电路里，零和其他权重一样重要。优化器能自己学会把哪些线隔开吗？

<details class="lt-methods" markdown="1">
  <summary>可复现性与实验方法</summary>

来自 [`mbzuai-oryx/LoopedWSP`](https://github.com/mbzuai-oryx/LoopedWSP) 的全部 29 个模型（10 个核心模型、15 个 `more_networks` 算法模型、4 个国际象棋模型 `chess_v13`–`chess_v16`）都在 NumPy 2.4.6 和 PyTorch 2.12.0 里审查过。25 个算法模型全部从头到尾跑通（`web_of_lies` 和 `shuffled_objects` 各跑 5 道真实的 `google-deepmind/bbeh` 题目；`sudoku_extreme` 在 PyTorch `float32` 里验证到 10,000 轮；`chess_v16` 检查了 5 轮稀疏循环，`rel_l2_diff = 2.84e-13`）。尾数下限用 IEEE-754 uint64 位掩码在 5–53 位之间二分查找（`gol_338_core` 的位数一路降到 11 位都保持精确，在 8 位 BF16 下也精确）。

PyTorch BPTT 与 LoopedWSP 的 NumPy `parity` logit 之差为 `0.000e+00`。迷宫泛化测试用了 7 种尺寸、每种 3 个随机迷宫，外加 `open_room`、`unsolvable` 和 `snake_405`。Float32 抢救的两个修复版网络，都在 PyTorch `float32` 里用 20 个各不相同的 30×30 迷宫验证过。只有 `maze_891_fp32` 另外在 PyTorch 里跑了 `R = 1,415` 的 `open_room` 和 `unsolvable`、`R = 1,850` 的 `snake_405`，并在 NumPy `float32` 里交叉检查了 5 个迷宫。脚本在 [`_tools/looped-wsp/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp)，汇总结果写进 [`assets/data/looped-wsp/data.json`]({{ '/assets/data/looped-wsp/data.json' | relative_url }})。

公开的 `exp3_pytorch_training.py` 不能重新生成其中三项训练结果：32 位和 64 位的准确率、29×29 的损失地形，以及恢复盆地的细分 σ 网格。它们保存下来的输出在 `exp3_results.json` 里。

</details>
