---
layout: post
title: "走进循环权重空间程序"
summary: "审查 29 个 transformer：权重全靠手写，没有训练过。"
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
  - /assets/css/looped-wsp.css
scripts:
  - /assets/js/looped-wsp.js
words: [looped-wsp]
---

这个月早些时候，MBZUAI 发布了 [LoopedWSP](https://github.com/mbzuai-oryx/LoopedWSP)：29 个 transformer，权重全部由 Claude Opus 推导后直接写出，没用过一步梯度下降。不需要训练数据，也不需要优化器，只有标准的注意力层和 ReLU 层。最小的迷宫求解器只用 928 个权重；另有四个较新的模型会下国际象棋，最高 3,009 Elo，每个约有 159,000 到 161,000 个活跃参数。

手工编译的神经网络很难让人放心。里面常常藏着过大的常数，一到 `float32` 就出错；输入形状可能是写死的；余量也可能太薄，一步梯度就垮。我把 29 个网络全部克隆下来，想看清循环 transformer 到底怎样计算。我在 NumPy 和 PyTorch 里重跑了每一项审查，还自己搭了两个电路。

## 循环 transformer 怎样计算 {#how-a-looped-transformer-computes}

标准 transformer 把 $$L$$ 个不同的块一层层叠起来，想算得更深，就要更多权重。循环 transformer 只留一个小块，把它的输出再喂给自己，重复 $$R$$ 次。[Inkling 2 Mini]({{ '/zh/2026/11/23/inside-inkling-2-mini.html' | relative_url }}) 用的是同一个想法，只是那里循环三遍，这里循环几百遍。

每一轮循环就像一个时钟周期。残差通道充当有名字的寄存器，注意力负责读取邻居，ReLU 层负责更新本地状态。按下面的**播放**，可以看 LoopedWSP 的 `parity` 电路用 33 个非零权重，沿着一串可以改动的比特算出累计 XOR。也可以打开 <a class="act" href="#lt-how" data-fig="lt-how" data-cmd='{"mode":"maze","t":140}'>4 个注意力头的迷宫求解器</a>，看 BFS 从终点向外铺开，再从起点回溯出路径。

<figure class="fig wide lt-fig" id="lt-how" data-src="{{ '/assets/data/looped-wsp/data.json' | relative_url }}" style="--reserve: 880px;">
  <figcaption>
    <strong>循环 transformer 的内部。</strong><em>标签 1</em> 用 JavaScript 运行 LoopedWSP 原版的 <code>parity</code> 权重，非零的只有 33 个。你可以拖动旋转，在<em>循环（1×6）</em>和<em>标准（6×）</em>之间切换，或者直接翻转输入比特。<em>标签 2</em> 把 <code>maze_core_19k</code> 画成 3D 体素迷宫；拖动可以旋转，点击空格子可以查看四个方向头读到了什么。
  </figcaption>
</figure>

在 `parity` 里，位置 $$i$$ 上的注意力头给位置 $$j$$ 打 $$-50\bigl(j - (i-1)\bigr)^2$$ 分，这样就把左邻居的奇偶值 `c2` 抄进临时寄存器 `c3`。接着八个 ReLU 算出 `c1 ⊕ c3` 并清空 `c3`，于是每循环一轮，答案就往右推进一个 token。在 `maze_core_19k` 里，四个头分别正对下、左、右、上。每一轮让 BFS 波前走一步；波前到达 `S` 之后，最短路径开始回溯，到第 224 轮，状态停在一个不动点上，一直跑到第 900 轮都没再变。

## 2²⁴：float32 的墙 {#the-2-float32-wall}

我审查了全部 29 份权重文件，并把 25 个算法模型分别用 `float64` 和原生 `float32` 从头到尾跑了一遍。其中 `sudoku_extreme` 在 PyTorch 里验证到了 10,000 轮；`web_of_lies` 和 `shuffled_objects` 各跑了五道真实的 `google-deepmind/bbeh` 题目。另外，我还对 4.71 亿参数的 `chess_v16` 做了 5 轮稀疏检查。

<figure class="fig wide lt-fig" id="lt-audit" style="--reserve: 680px;">
  <figcaption>
    <strong>LoopedWSP 的全部 29 个网络，加上我写的两个。</strong><span class="only-hover">把鼠标移到</span><span class="only-touch">点按</span> <em>2²⁴ Float32 墙</em>里的任意圆点，下方会显示它的 32 位 IEEE-754 比特。<em>精确尾数下限</em>列出二分查找得到的极限，还有一张 31 行的表格可以排序。
  </figcaption>
</figure>

32 位浮点数有 24 位尾数。过了 $$2^{24} = 16{,}777{,}216$$，相邻两个可表示的浮点数之间的间隔（`ULP`）就变成 2，奇数从此消失。最大权重低于 $$2^{24}$$ 的网络，凡是测过的都能通过原生 `float32`：20 个算法模型全部通过，`chess_v16` 的偏差也只有 $$2.8\times 10^{-13}$$。超过 $$2^{24}$$ 的，<a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"wall","filter":"fail"}'>五个里有四个失败</a>：`clrs_mst_prim`（$$2.0\times 10^{10}$$）、`web_of_lies`（BBEH 上 5 题全错）、`shuffled_objects`（200 个 token 的小题能过，3,000 个 token 的完整 BBEH 题目 5 道全错），以及 `maze_size_1k`（一个路径格都没输出）。只有 `dyck_languages` 活了下来：它只有一个权重超过 $$2^{24}$$，是注意力查询矩阵里的 $$-2\times 10^{8}$$，而这个数在 `float32` 里恰好能精确表示。

切换到 <a class="act" href="#lt-audit" data-fig="lt-audit" data-cmd='{"view":"floors"}'>精确尾数下限</a>，可以看到每个电路二分查找得到的极限：`maze_core_19k` 降到 9 位仍然精确（比 FP16 还低），`maze_size_1k` 却需要 38 位。

## 精确的零就是导线的绝缘层 {#exact-zeros-are-wire-insulation}

这 29 个模型里，几乎所有参数都是精确的 `0.0`，在 `chess_v16` 上更是高达 99.97%（4.706 亿个参数里只有 160,878 个活跃）。这些零就是导线的绝缘层。一个残差通道装着最大 1,680 万的 $$i^2$$，旁边就是 1 伏的逻辑比特。有了权重矩阵里精确的零，高压线才不会在每一轮循环里短路到逻辑神经元上。

为了验证这个因果关系，我比较了两种做法：**只给精确的零**加噪声（活跃权重冻结），或者**只扰动活跃的非零权重**（精确的零保持不动）。零值加的是加性噪声 $$N(0, \sigma^2)$$；活跃权重加的是相对噪声 $$w\,(1 + N(0, \sigma^2))$$。所以 $$\sigma$$ 在前一组里是绝对大小，在后一组里是相对于每个权重的比例。

<figure class="fig wide lt-fig" id="lt-zeros" style="--reserve: 710px;">
  <figcaption>
    <strong>精确的零是电路的绝缘层。</strong><em>电路图：</em>高压线 <code>c5 (i²)</code> 穿过 <code>parity</code> 的 6×8 绝缘层 <code>W₁</code>（可以在<em>击穿零值</em>和<em>扰动活跃权重</em>之间切换，再拖动下方的 σ）。<em>曲线图：</em>准确率随噪声的变化，以及不断累积的<em>逐轮漂移</em>。
  </figcaption>
</figure>

要让电路失灵，只击穿精确的零所需的 $$\sigma$$ 比扰动活跃权重更小：`chains` 和 `graph` 上约小 1,000 倍，`maze_core_19k` 和生命游戏上小 10 到 100 倍，`parity` 上不到 10 倍。看 `chains` 在 $$\sigma = 10^{-6}$$ 时的<a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"chains"}'>逐轮漂移</a>：零值里的噪声经过 17 轮累积，偏差达到 37.0；只给活跃权重加噪声，偏差是 0.051，两者差 727 倍。在 <a class="act" href="#lt-zeros" data-fig="lt-zeros" data-cmd='{"mode":"drift","model":"graph"}'>`graph`</a> 上，差距是 6,400 倍。

## Adam 为什么容不下这些权重 {#why-adam-rejects-these-weights}

梯度下降既找不到手写的解 $$W^{\star}$$，也守不住它。想知道原因，我把 `parity` 移植到 PyTorch（logit 与 NumPy 的差为 0.0），让精确的反向传播穿过全部 16 轮循环。

<figure class="fig wide lt-fig" id="lt-train" style="--reserve: 730px;">
  <figcaption>
    <strong>在 W* 附近做 PyTorch BPTT。</strong><em>标签 1：</em>W* 周围真实的 29×29 损失峡谷，可以拖动旋转，带有 Adam 实时回放和分布外长度的柱状图（16 → 64 位）。另外两个标签是 <em>3D 梯度高楼</em>（<code>|∂L/∂W₁|</code>）和<em>恢复盆地</em>。
  </figcaption>
</figure>

有三个发现很突出。第一，看<a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"grad"}'>梯度剖析</a>：在 $$W^{\star}$$ 处，99.995% 的梯度平方能量都打在精确的零上（范数 64.5，而 33 个活跃权重加起来只有 0.45）。原因是 `W1` 里 $$i^2$$ 这根线紧挨着活跃的 XOR 神经元。

第二，Adam 的自适应归一化会把极小的损失也变成崩溃。把 `W_out` 放大 10 倍，交叉熵就降到 0.0000，可是稠密 Adam 仍然让准确率从 100% 掉到 55%。这是因为除以 $$\sqrt{\hat{v}}$$ 之后，再小的非零梯度也会变成完整的一步，直接穿过零墙。把学习率降到 $$10^{-4}$$，16 位的比特串最后能到 100%，不过中途一度跌到 49%。换成 32 位就露馅了：泄漏进零值权重的量（十个矩阵合计 L2 范数 0.028）碰上大了 4 倍的 $$i^2$$，准确率跌到 48%。

第三，冻结那 139 个零，Adam 就能平稳地改进：损失从 0.313 降到 0.048，16、32、64 位上的准确率都保持 100%。在<a class="act" href="#lt-train" data-fig="lt-train" data-cmd='{"view":"basin"}'>恢复盆地</a>里，$$\sigma = 0.001$$ 时，带掩码的 Adam 甚至能修好受损的活跃权重，把准确率从 82% 拉回 100%；到了 $$\sigma = 0.002$$，这个盆地就消失了。如果从随机权重出发，一个更宽的、有 8,642 个参数的 Pre-LN 循环 transformer 用 AdamW 训练，在 4 位比特串上始终没有超过 67%。

## 捷径、时钟，以及救活 928 个权重的迷宫 {#shortcuts-clocks-and-rescuing-the-928-weight-maze}

六个迷宫模型是真的在跑 BFS，还是记住了 30×30 的捷径？我用七种尺寸（10×10 到 40×40）各测了三个随机迷宫，再加上 `open_room`（有 $$1.9\times 10^{15}$$ 条同样短的路径）、`unsolvable`（无解）和 `snake_405`（一条 404 步的长廊）。

<figure class="fig wide lt-fig" id="lt-maze" style="--reserve: 690px;">
  <figcaption>
    <strong>Float32 抢救手术、七种尺寸的泛化矩阵，以及蛇形迷宫的循环预算。</strong>你可以逐步查看抢救的四个阶段，拖动实时计算的 <code>Math.fround()</code> 梯形，查看泛化矩阵，或者比较 <code>snake_405</code> 在 1,415 轮和 1,850 轮下的结果。
  </figcaption>
</figure>

在<a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":false}'>泛化标签页</a>里，`maze_core_19k` 解出了从 10×10 到 40×40 的全部 21 个迷宫，所有模型都能正确处理并列路径和无解的网格。`maze_size_10k` 看上去只会 30×30，但打开<a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"matrix","masknl":true}'>屏蔽 `\n`</a> 就会发现，更小的 12 个网格它全都解对了，出错的只是换行符的读出。在 31×31 和 40×40 上，它仍然失败。在 <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"snake"}'>`snake_405`</a> 上，`maze_size_1k` 走到 403 格中的第 67 格就停了，原因只是预算不够：1,415 轮里，945 轮用来启动坐标，403 轮用来跑 BFS。权重一个不改，只把 $$R$$ 加到 1,850，403 格就全部走完。

要让 `maze_size_1k` 在原生 `float32` 里工作，得先拆掉两个叠在一起的陷阱。第一个：启动用的偏置 −30,998,529 超过了 $$2^{24}$$（`ULP = 2`），所以回溯永远不会开始（20 个迷宫全部失败）。把这个门缩小 16 倍，启动就正常了。然而<a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"half_fix_f32"}'>只做修复 1</a> 的话，回溯在第 1057 轮起步（`o = 1`），然后就永远冻住了。在偏置 64,576 附近（`ULP = 1/256`），梯形的十进制折点 ±0.4 和 ±0.6 落不到格点上，舍入后把平台从 1.000000 抬到 1.015625（+1/64），下一轮又被 1000 倍的门放大成 +15.625。

换成二进制分数 ±0.25 和 ±0.75（配合 `W2 = ±2`），每个折点都落在 1/256 的格点上，尾数下限也从 38 位降到 20 位。有两行哈希没用到，删掉后得到 `maze_904_fp32`（仍符合原规格）；再删掉没用到的空字符串 logit，得到 <a class="act" href="#lt-maze" data-fig="lt-maze" data-cmd='{"tab":"rescue","stage":"maze_891_f32"}'>`maze_891_fp32`</a>（稠密 891 个权重，非零 135 个）。两者在原生 PyTorch `float32` 里把 **20 个测试迷宫全部解出**。`maze_891_fp32` 还解出了 `open_room`、`unsolvable` 和 `snake_405`（$$R = 1{,}850$$），在我交叉检查的五个迷宫上，原生 NumPy `float32` 的结果也一致。

## 338 个权重的生命游戏 {#game-of-life-in-338-weights}

我按这些规则从零写了一个单层、单头的循环 transformer（核心权重 338 个，非零 42 个，$$d = 10$$）。它在 16×16 的环面上精确运行康威生命游戏，每轮循环走一代。

<figure class="fig wide lt-fig" id="lt-gol" style="--reserve: 670px;">
  <figcaption>
    <strong>实时运行的 338 权重康威生命游戏 transformer。</strong>JavaScript 直接执行未经改动的矩阵，画在一个可以拖动旋转的 3D 环面上，每一轮都把全部 256 个格子与精确的生命游戏对照。点格子可以查看首尾相接的 3×3 摩尔邻域核，也可以切换到<em>平面 16×16 / 绘制</em>自己画。
  </figcaption>
</figure>

每个格子的嵌入包含八个环面谐波，再加上存活比特 $$a_i \in \{0,1\}$$。注意力用一个平顶的余弦核给行、列偏移 $$\Delta$$ 打分：

$$
f(\Delta) = \Bigl(1 + \cos\tfrac{2\pi}{H}\Bigr)\cos\tfrac{2\pi\Delta}{H} - \tfrac{1}{2}\cos\tfrac{4\pi\Delta}{H},
$$

它在 $$\Delta \in \{-1, 0, +1\}$$ 上取相同的值，在 $$\lvert\Delta\rvert \ge 2$$ 时严格更低。softmax 把 3×3 摩尔邻域的平均值写进通道 9，再由四个 ReLU 对 $$u_i = 9s_i - \tfrac{1}{2}a_i \in [2.375, 3.625]$$ 套上一个二进制分数的梯形，让通道 8 重新归到 0 或 1。

所有阈值都是二进制分数，而且 $$\max\lvert w\rvert = 32.07$$，所以这些矩阵在 `FP64`、`FP32`、`FP16` 下都保持精确，连 <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"bf16","steps":20}'>8 位 BF16 下的 R-pentomino</a> 混沌演化 50 代也一格不差。切换到 <a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"r_pentomino_16x16","prec":"b10","steps":12}'>10 位截断</a>或<a class="act" href="#lt-gol" data-fig="lt-gol" data-cmd='{"preset":"glider_16x16","prec":"zleak","steps":10}'>零值泄漏</a>，就能亲眼看到舍入误差和跨通道泄漏怎样毁掉棋盘。

看来，手写的循环 transformer 是真正的数字机器，而且很紧凑，并不是一离开 64 位就散架的稀罕玩意。最大权重低于 $$2^{24}$$ 的二十个模型全部通过原生 `float32`，`maze_core_19k` 只剩 9 位尾数也照样工作，338 个权重就能在浏览器标签页里用 BF16 运行一个图灵完备的自动机。它们与学出来的网络之间，还隔着那道零墙：干净的算法电路靠导线之间严格隔离，标准优化器却把更新抹到每一个坐标上。有没有优化器或路由先验能自己找到互相隔离的电路，仍然是个开放问题。

<details class="lt-methods" markdown="1">
  <summary>可复现性与实验方法</summary>

来自 [`mbzuai-oryx/LoopedWSP`](https://github.com/mbzuai-oryx/LoopedWSP) 的全部 29 个模型（10 个核心模型、15 个 `more_networks` 算法模型、4 个国际象棋模型 `chess_v13`–`chess_v16`）都在 NumPy 2.4.6 和 PyTorch 2.12.0 里审查过。25 个算法模型全部从头到尾跑通（`web_of_lies` 和 `shuffled_objects` 各跑 5 道真实的 `google-deepmind/bbeh` 题目；`sudoku_extreme` 在 PyTorch `float32` 里验证到 10,000 轮；`chess_v16` 检查了 5 轮稀疏循环，`rel_l2_diff = 2.84e-13`）。尾数下限用 IEEE-754 uint64 位掩码在 5–53 位之间二分查找（`gol_338_core` 的位数一路降到 11 位都保持精确，在 8 位 BF16 下也精确）。

PyTorch BPTT 与 LoopedWSP 的 NumPy `parity` logit 之差为 `0.000e+00`。迷宫泛化测试用了 7 种尺寸、每种 3 个随机迷宫，外加 `open_room`、`unsolvable` 和 `snake_405`。Float32 抢救的两个修复版网络，都在 PyTorch `float32` 里用 20 个各不相同的 30×30 迷宫验证过。只有 `maze_891_fp32` 另外在 PyTorch 里跑了 `R = 1,415` 的 `open_room` 和 `unsolvable`、`R = 1,850` 的 `snake_405`，并在 NumPy `float32` 里交叉检查了 5 个迷宫。脚本在 [`_tools/looped-wsp/`](https://github.com/Sir-Teo/blogs/tree/main/_tools/looped-wsp)，汇总结果写进 [`assets/data/looped-wsp/data.json`]({{ '/assets/data/looped-wsp/data.json' | relative_url }})。

公开的 `exp3_pytorch_training.py` 不能重新生成其中三项训练结果：32 位和 64 位的准确率、29×29 的损失地形，以及恢复盆地的细分 σ 网格。它们保存下来的输出在 `exp3_results.json` 里。

</details>
