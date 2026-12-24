---
layout: post
title: "把 6,684 个想法画进一张依赖图"
description: >-
  13 个领域的 6,684 条定理、定律和模型怎样连成一张依赖图，6,621 个实时模拟又怎样在无头浏览器里逐个检查。
summary: "一本定理、定律和模型的图集，每一条都连着它所依赖的内容。"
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
  - /assets/css/theorems-visualizations.css
scripts:
  - /assets/js/theorems-visualizations-core.js
  - /assets/js/theorems-visualizations.js
words: [theorems]
---

**Ideas, visualized** 起初是 Walter Rudin 三本分析教材的互动伴读，收录了书里编了号的 1,062 条定理、引理和定义，几乎每条都配一张实时图。后来它长成了一本图集，横跨 13 个领域，共 6,684 个想法，从实分析、量子力学一直到地图投影和社会学。每个想法都列出自己依赖哪些想法，几乎每个都有自己的互动模拟。

规模到了这一步，有两个问题绕不开。所有依赖关系画成一张图，会是什么样子？没有人能把 6,621 个模拟挨个点一遍，又怎样保证它们一直正常？这篇文章两个问题都讲。下面的模拟直接跑在图集自己的 canvas 运行时上，地图也是用它编译出来的图画的。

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

磁盘上剩下的工作由一个构建脚本包办。它检查全部 11,541 条依赖边有没有成环（任何想法都不能依赖自己，绕多少弯都不行），算出每个条目的全部祖先和后代，把各章排进 88 行架子，让边尽量少交叉，再给每个合集挑一浅一深两种颜色。每个合集还有一份大纲，列着计划要写的条目，目前共 6,890 个，构建时和已经写好的分开统计。

## 一张图里的 6,684 个想法
{: id="6684-ideas-in-one-graph"}

<figure class="fig wide" id="tv-map" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>已写成的全部 6,684 个想法和 11,541 条依赖边，分属 85 个合集、13 个领域。<span class="only-hover">拖动和滚动</span><span class="only-touch">用两根手指</span>可以平移和缩放图集。选中任意节点，会点亮它直接和间接的全部前置与后代。你也可以切换到 13 个领域之间的连线，或者拖动滑块，沿最长的推理链走完 77 步。</figcaption>
</figure>

依赖关系会跨章、跨书、跨领域，所以点一下就能看出一个想法走了多远。Rudin 的定义 1.5，也就是<a class="act" href="#tv-map" data-view="atlas" data-node="pma-1.5">集合上的序</a>，自己没有任何前置，却有 3,286 个后代：将近半本图集都建在它上面。<a class="act" href="#tv-map" data-view="atlas" data-node="ladr-7.29">实谱定理</a>则通向力学、量子理论和统计学里的 664 个结果。

退一步，以领域为单位看，<a class="act" href="#tv-map" data-view="flows" data-field="math">有 804 条连线从一个领域跨到另一个领域</a>。其中大多数（514 条）是数学向外输出，主要去往物理、经济、统计、工程和计算机科学。<a class="act" href="#tv-map" data-view="chain" data-step="76">最长的一条链</a>一口气走了 77 步：从集合上的序出发，穿过复分析、泛函分析、波动力学和量子门，最后到达 Grover 搜索算法。

## 十三个领域，一套 canvas 运行时 {#thirteen-fields-one-canvas-runtime}

<figure class="fig wide" id="tv-workbench" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>十三个实时模拟，每个领域一个，都由 <code>assets/js/viz/core.js</code> 直接挂载。你可以切换领域，拖动画布上的点和滑块，改掉定理的假设，也可以打开 <code>viz(v)</code> 源码抽屉，看看每幅画背后的声明式画台调用。</figcaption>
</figure>

所有模拟都用同一套运行时：3,531 行代码，加上 17 个面向特定领域的工具包。它们都不是静态示意图。定理或机制控制着哪个量，模拟就把哪个量交到你手里，你可以打破一条假设，看着结论失效。

<a class="act" href="#tv-workbench" data-item="pma-4.19" data-seg="2">在 Rudin 4.19 里破坏紧性</a>，把区间开成 (0, 1]，可用的最大 $$\delta(p)$$ 就会在缺掉的端点附近塌缩到零：一致连续离不开那个端点。<a class="act" href="#tv-workbench" data-item="geog-4.4" data-seg="0">把格陵兰拖到赤道</a>，墨卡托投影给它吹大的面积就消了下去，放大的倍数是 $$\sec^2\varphi$$，约 14 倍。<a class="act" href="#tv-workbench" data-item="tech-2.9" data-seg="1" data-slider="0:126">给安提基特拉机械默冬轮系的大齿轮拿掉一个齿</a>，指针就开始走偏。

图集的其余部分也由这套运行时画出来：<a class="act" href="#tv-workbench" data-item="mech-8.22">开普勒轨道</a>，它的速度恰好描出一个圆；<a class="act" href="#tv-workbench" data-item="imaging-3.3">由投影重建出来的 CT 扫描</a>；还有<a class="act" href="#tv-workbench" data-item="soc-1.2">一座滑向居住隔离的城市</a>。

## 一根数学脊梁，许多副面孔 {#one-mathematical-spine-many-disguises}

<figure class="fig wide" id="tv-bridges" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>13 条领域泳道上的八座跨领域的桥（104 步）和 450 篇里程碑论文（公元前 350 年到公元 2023 年）。先选一座桥，再<span class="only-hover">点击</span><span class="only-touch">轻点</span>一个实心点，那一步的模拟就会在泳道图下方运行；空心点表示这一步没有打包进本页，或者还没写。</figcaption>
</figure>

同样的数学总会换个名字再次出现，所以图集里有八座*桥*：每座桥是一条导览路线，跟着一个想法穿过不同领域。

<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="spectral" data-step="2">谱之桥</a>从自伴矩阵出发，终点是<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="spectral" data-step="8">弦上的驻波</a>。<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="entropy" data-step="2">熵之桥</a>从玻尔兹曼数微观状态走到<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="entropy" data-step="8">兰道尔界限</a>：擦除一比特信息，至少要放出 $$k_{\mathrm B}T\ln 2$$ 的热量。<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="fixed-points" data-step="1">不动点之桥</a>把巴拿赫压缩映射定理和 <a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="fixed-points" data-step="9">PageRank</a> 连在一起。

切换到<a class="act" href="#tv-bridges" data-mode="papers">450 篇里程碑论文</a>，可以在公元前 350 年到 2023 年的时间线上看到每一份原始文献，旁边列着它首次提出的想法。

## 不用眼睛检查 6,621 块画布 {#checking-6621-canvases-without-looking}

<figure class="fig wide" id="tv-audit" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>13 个领域各有多少想法已写成、多少还在计划中，外加两项数值审查的实时版本。它们来自 161 个 <code>tests/verification-*.test.mjs</code> 套件（1,058 个测试，约 5,200 处断言）。</figcaption>
</figure>

没有人能在每次改动后把 6,621 个模拟都点一遍，所以检查分两级。

第一级是机械检查。`scripts/check.mjs` 在无头 Chromium 的测试页里挂载每个条目，确认每块可见的画布真的画出了东西。它还会揪出写坏的 TeX 转义和缺失的实时读数。另有一遍可选的检查，会把所有分段按钮和开关都点一遍，报告出现的错误。<a class="act" href="#tv-audit" data-case="harness">覆盖率视图</a>列出了这些检查，旁边是每个领域写成了多少。

第二级是数值检查，能抓到截图永远看不出来的错误。161 个验证套件在 Node 里运行，拿独立计算和已发表的数据核对模拟里的求解器。在傅里叶 CT 模拟（`imaging-3.4`）里，它们发现<a class="act" href="#tv-audit" data-case="radon">重建时丢掉了负 <span class="math-inline" data-tex="k_x">kₓ</span> 处的虚部，探测器的采样也太粗，低于奈奎斯特频率</a>。在群体遗传学（`popgen-4.2`）里，有一个套件<a class="act" href="#tv-audit" data-case="popgen">把精确的选择模型和弱选择近似分开：前者每代是 <span class="math-inline" data-tex="\ln(1+s)">ln(1 + s)</span>，后者是 <span class="math-inline" data-tex="s">s</span></a>，近似只在 <span class="math-inline" data-tex="s">s</span> 很小时才成立。

到了这个规模，靠眼睛已经校对不过来了。构建脚本保证图集的结构没错，验证套件保证数字没错。有一件事两者都查不了：一个模拟到底有没有帮人弄懂那个想法。这还得靠读者。
