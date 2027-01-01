---
layout: post
title: "把 6,684 个想法画进一张依赖图"
description: >-
  13 个领域的 6,684 条定理、定律和模型怎样连成一张依赖图，6,621 个实时模拟又怎样在无头浏览器里逐个检查。
summary: "从集合上的序出发，顺着一条依赖链经过 77 个想法，就到了 Grover 的量子搜索算法。"
tags: [math, physics, knowledge graph, visualization, rudin]
image: /assets/social/drawing-six-thousand-ideas-in-one-dependency-graph.png
date: 2026-10-18 18:00:00 -0400
excerpt: >-
  一开始，我只想给 Rudin 几本分析教材里的结论配上实时图。后来它长成了横跨 13 个领域的 6,684 个想法，每个都连着自己依赖的内容。这篇讲图是怎么建的，从图里能看出什么，还有几千个模拟怎样在没人盯着的情况下完成检查。
links:
  - title: 在线图集
    url: https://sir-teo.github.io/theorems-visualizations/#/
  - title: 源代码
    url: https://github.com/Sir-Teo/theorems-visualizations
styles:
  - /assets/css/quiet.css
  - /assets/css/theorems-visualizations.css
scripts:
  - /assets/js/theorems-visualizations-core.js
  - /assets/js/theorems-visualizations.js
words: [theorems]
---

从“给东西排个先后”走到 Grover 的量子搜索算法，有多远？在我的图集里，最长的那条路要经过 77 个想法，每一个都用到前一个。按**出发**走一遍。

<figure class="fig wide quiet" id="tv-walk" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>每一行是一本书或一门学科，浅色竖条标出这门学科的其他想法都在哪里。最下面的灰色竖条是全部 6,684 个想法，同样按通到它的最长的链排开。在图上左右拖动，可以来回看每一步。</figcaption>
</figure>

Rudin 的定义 1.5，也就是集合上的序，是许多条链的起点。<a class="act" href="#tv-walk" data-to="qchem-3.12">黄金的颜色</a>也要经过 77 个想法，<a class="act" href="#tv-walk" data-to="psych-3.9">声音听起来有多响</a>要 55 个。<a class="act" href="#tv-walk" data-to="soc-1.2">一座走向隔离的城市</a>前面只要先有一个想法。

起初，我做 **Ideas, visualized** 是为了给 Walter Rudin 的三本分析教材配图。书里编了号的定义、引理和定理一共 1,062 条，几乎每条我都做了互动图。每遇到一条用到了前面的知识，我就把这层关系记下来。

如今图集里有 6,684 个想法，横跨从实分析到社会学的 13 个领域。下面的图用的就是图集的关系图和画图代码。数量这么多，我还得解决另一个问题。每改一次代码，怎么查完 6,621 个模拟？

## 一张图里的 6,684 个想法
{: id="6684-ideas-in-one-graph"}

<figure class="fig wide" id="tv-map" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>已写成的全部 6,684 个想法和 11,541 条依赖边，分属 85 个合集、13 个领域。<span class="only-hover">拖动和滚动</span><span class="only-touch">用两根手指</span>可以平移和缩放图集。选一个圆点，就能看出要先学会什么（琥珀色），学会后又能用在哪些地方。切换到领域之间的连线，可以看全局。</figcaption>
</figure>

连线会跨章、跨书、跨领域，所以点一下就能看出一个想法走了多远。<a class="act" href="#tv-map" data-view="atlas" data-node="pma-1.5">集合上的序</a>不依赖任何想法，却撑着另外 3,286 个，将近半本图集。<a class="act" href="#tv-map" data-view="atlas" data-node="ladr-7.29">实谱定理</a>撑着 664 个，其中最多的是音乐理论，量子力学以两个之差排第二。

退一步，以领域为单位看，<a class="act" href="#tv-map" data-view="flows" data-field="math">有 804 条连线从一个领域跨到另一个领域</a>。其中大多数（514 条）是数学向外输出，主要去往物理、经济、统计、工程和计算机科学。

## 十三个领域，一套 canvas 运行时 {#thirteen-fields-one-canvas-runtime}

<figure class="fig wide" id="tv-workbench" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>十三个实时模拟，每个领域一个。先选领域，再拖动图上的点和滑块，或者去掉一条假设。每幅图的代码放在最下面。</figcaption>
</figure>

所有模拟都用同一套运行时：3,531 行代码，加上 17 个面向特定领域的工具包。定理讲的是哪个量，模拟就把哪个量交到你手里，你可以打破一条假设，看着结论失效。

<a class="act" href="#tv-workbench" data-item="pma-4.19" data-seg="2">在 Rudin 4.19 里破坏紧性</a>，把区间开成 (0, 1]，可用的最大 $$\delta(p)$$ 就会在缺掉的端点附近塌缩到零：一致连续离不开那个端点。<a class="act" href="#tv-workbench" data-item="geog-4.4" data-seg="0" data-press="1">把格陵兰往下拖到赤道</a>。在原来的位置上，墨卡托地图把它的面积画大了约 16 倍。地图在纬度 $$\varphi$$ 处把面积放大 $$\sec^2\varphi$$ 倍，所以越往南拖，多出来的面积就越少。<a class="act" href="#tv-workbench" data-item="tech-2.9" data-seg="1" data-slider="0:126">给安提基特拉机械默冬轮系的大齿轮拿掉一个齿</a>，指针就开始走偏。

图集的其余部分也由这套代码画出来：<a class="act" href="#tv-workbench" data-item="mech-8.22">开普勒轨道</a>，它的速度描出一个圆；<a class="act" href="#tv-workbench" data-item="imaging-3.3">由投影重建出来的 CT 扫描</a>；还有<a class="act" href="#tv-workbench" data-item="soc-1.2">一座滑向居住隔离的城市</a>。

## 一根数学脊梁，许多副面孔 {#one-mathematical-spine-many-disguises}

<figure class="fig wide" id="tv-bridges" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>13 条领域泳道上的八座跨领域的桥（104 步）和 450 篇里程碑论文（公元前 350 年到公元 2023 年）。先选一座桥，再<span class="only-hover">点击</span><span class="only-touch">轻点</span>一个实心点，下方就会运行那一步的模拟。空心点表示这一步不在本页，或者还没写。</figcaption>
</figure>

同样的数学总会换个名字再次出现，所以图集里有八座*桥*：每座桥是一条导览路线，跟着一个想法穿过不同领域。

<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="spectral" data-step="2">谱之桥</a>从自伴矩阵出发，终点是<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="spectral" data-step="8">弦上的驻波</a>。<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="entropy" data-step="2">熵之桥</a>从玻尔兹曼数微观状态走到<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="entropy" data-step="8">兰道尔界限</a>：擦除一比特信息，至少要放出 $$k_{\mathrm B}T\ln 2$$ 的热量。<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="fixed-points" data-step="1">不动点之桥</a>把巴拿赫压缩映射定理和 <a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="fixed-points" data-step="9">PageRank</a> 连在一起。

切换到<a class="act" href="#tv-bridges" data-mode="papers">450 篇里程碑论文</a>，可以在公元前 350 年到 2023 年的时间线上看到每一份原始文献，旁边列着它首次提出的想法。

## 一步构建，不用打包器 {#one-build-step-no-bundler}

<figure class="fig wide" id="tv-arch">
<div class="arch-scroll" tabindex="0" role="region" aria-label="架构图，可左右滚动">
<svg class="arch" viewBox="0 0 760 254" role="img" aria-label="架构：content/<col>/chNN.js 模块、syllabus.js 清单和 bridges/*.js 路线由 scripts/build.mjs 编译成 data/index.json、85 个合集分片和 OKLCH CSS 变量；在浏览器里，app.js 和 viz/core.js + math.js + 17 个工具包挂载实时 canvas 模拟；scripts/check.mjs 和 161 个验证套件在无头 Chromium 和 Node 里检查每一条内容。">
<defs>
<marker id="tv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="12" y="12" width="236" height="54" rx="6"/>
<text class="t" x="130" y="30">content/&lt;col&gt;/chNN.js</text>
<text class="st" x="130" y="48">85 个合集 · 6,684 个想法 · viz(v)</text>
<rect class="box" x="264" y="12" width="232" height="54" rx="6"/>
<text class="t" x="380" y="30">content/&lt;col&gt;/syllabus.js</text>
<text class="st" x="380" y="48">计划中 6,890 个 · 里程碑论文 450 篇</text>
<rect class="box" x="512" y="12" width="236" height="54" rx="6"/>
<text class="t" x="630" y="30">content/bridges/*.js</text>
<text class="st" x="630" y="48">8 条跨领域路线 · 104 步</text>
<path class="edge-strong" d="M130 68 V96" marker-end="url(#tv-arrow)"/>
<path class="edge-strong" d="M380 68 V96" marker-end="url(#tv-arrow)"/>
<path class="edge-strong" d="M630 68 V96" marker-end="url(#tv-arrow)"/>
<rect class="box em" x="12" y="98" width="736" height="56" rx="6"/>
<text class="t" x="380" y="116">scripts/build.mjs（DAG 校验 · 传递闭包 · 8 轮重心法布局 · OKLCH 配色）</text>
<text class="st" x="380" y="135">data/index.json · data/planned.json · data/col/&lt;id&gt;.json（85 个分片）· data/atlas.css</text>
<path class="edge-strong" d="M210 156 V184" marker-end="url(#tv-arrow)"/>
<text class="el" x="268" y="173">动态 import()</text>
<path class="edge-strong" d="M566 156 V184" marker-end="url(#tv-arrow)"/>
<text class="el" x="626" y="173">Playwright + Node</text>
<rect class="box" x="12" y="186" width="396" height="56" rx="6"/>
<text class="t" x="210" y="204">assets/js/viz/core.js + math.js + 17 个领域工具包</text>
<text class="st" x="210" y="223">2D/3D 画台 · 拖动点 · RK45 / FFT / SVD / 量子 · KaTeX</text>
<rect class="box" x="424" y="186" width="324" height="56" rx="6"/>
<text class="t" x="586" y="204">scripts/check.mjs + 161 个测试套件</text>
<text class="st" x="586" y="223">无头 Chromium · 约 5,200 处断言</text>
</svg>
</div>
<figcaption>每一章都是 <code>content/&lt;col&gt;/</code> 下的一个普通 ES 模块。<code>scripts/build.mjs</code> 解析全局依赖 DAG，写出静态 JSON 分片；浏览器直接导入各章模块，不经过打包器。</figcaption>
</figure>

加一个合集，只要建一个文件夹，放一份 `collection.js` 说明，再给每一章写一个模块。每个条目导出四样东西：`statement` 是陈述，`idea` 是背后的想法，`deps` 列出它以哪些条目为基础，`viz(v)` 是画出模拟的函数。浏览器直接导入这些模块，中间没有打包器。

构建脚本先检查 11,541 条连线里有没有环。顺着前置知识往回走，如果能回到出发的那一条，构建就会失败。通过这项检查后，脚本再找出每个条目的全部上游和下游。

脚本把各章排成 88 行，尽量让连线少交叉，再给每个合集选一深一浅两种颜色。各合集大纲里计划写的 6,890 个条目另行统计。

## 不用眼睛检查 6,621 块画布 {#checking-6621-canvases-without-looking}

<figure class="fig wide" id="tv-audit" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>13 个领域各写成了多少，外加两项数值测试的实时版本。它们来自 161 个 <code>tests/verification-*.test.mjs</code> 文件，共 1,058 个测试、约 5,200 处断言。拖动滑块，直到两条线重合。</figcaption>
</figure>

没有人能在每次改动后把 6,621 个模拟都点一遍，所以检查分两级。

第一级是机械检查。`scripts/check.mjs` 在不开窗口的 Chromium 里打开每个条目，确认每块可见的画布都画出了东西。它还会揪出写坏的 TeX 转义和缺失的实时读数。另有一遍可选的检查，会把所有分段按钮和开关都点一遍，报告出现的错误。<a class="act" href="#tv-audit" data-case="harness">覆盖率视图</a>列出了这些检查，旁边是每个领域写成了多少。

第二级是数值检查，能抓到截图永远看不出来的错误。161 个测试文件在 Node 里运行，拿独立计算和已发表的数据核对模拟里的求解器。在傅里叶 CT 模拟（`imaging-3.4`）里，它们发现<a class="act" href="#tv-audit" data-case="radon">重建时丢掉了负 <span class="math-inline" data-tex="k_x">kₓ</span> 处的虚部，探测器的采样也太粗，低于奈奎斯特频率</a>。在群体遗传学（`popgen-4.2`）里，有一个测试文件<a class="act" href="#tv-audit" data-case="popgen">把精确的选择模型和弱选择近似分开：前者每代是 <span class="math-inline" data-tex="\ln(1+s)">ln(1 + s)</span>，后者是 <span class="math-inline" data-tex="s">s</span></a>，近似只在 <span class="math-inline" data-tex="s">s</span> 很小时才成立。

画布上有没有东西，数字跟独立计算的结果合不合，都能写测试。至于读者看完图有没有弄懂，还得问读者。
