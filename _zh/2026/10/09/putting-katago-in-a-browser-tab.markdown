---
layout: post
title: "把 KataGo 放进浏览器标签页"
series: engines
summary: 在浏览器里跑一个围棋引擎，并检查移植得对不对。
tags: [go, katago, web-katrain, webassembly, webgpu]
description: >-
  web-katrain 怎样在浏览器标签页里运行 KataGo 的围棋神经网络和树搜索，又怎样拿原生 C++ 引擎来核对结果。附交互图。
image: /assets/social/putting-katago-in-a-browser-tab.png
date: 2026-10-09 10:00:00 -0400
excerpt: >-
  KataGo 的神经网络和树搜索直接在浏览器标签页里跑，什么都不用装。难的是确认移植没出错：神经网络移植出了 bug，程序不会崩溃，只是棋会下得差一点点。
links:
  - title: 在线试用
    url: https://sir-teo.github.io/web-katrain/
  - title: 源代码
    url: https://github.com/Sir-Teo/web-katrain
styles:
  - /assets/css/web-katrain.css
scripts:
  - /assets/js/web-katrain.js
words: [web-katrain]
---

我想复盘一局围棋，又不想花一晚上折腾 KataGo。通常你得先下载 KataGo，找一个适合自己显卡的 OpenCL 或 CUDA 版本，再用 KaTrain 或 Lizzie 这样的桌面客户端连上本地进程。我写了 **web-katrain**，把神经网络、蒙特卡洛树搜索和 KaTrain 式复盘都放进了一个浏览器标签页，不用服务器。

我最担心的是移植完一切照常运行，棋力却差了一点。把某一层输入的行和列弄反，或是把贴目（黑棋让给白棋的目数）的正负号写反，屏幕上的数字看起来照样合理。我怎么才能查出这种错？办法是拿同一个棋盘问两边的引擎。下面的数里有四个不一样，你能找出来吗？

<figure class="fig" id="wk-golden" style="--reserve: 560px" data-src="{{ '/assets/data/web-katrain-demo.json' | relative_url }}">
<figcaption>KataGo 自带的 5×5 测试局面，轮到白棋，贴 7.5 目。每个数表示网络认为这个点归谁，单位是千分之一：1,000 是肯定归白棋，−1,000 是肯定归黑棋。左边是 KataGo 原生程序打印的结果，右边是 web-katrain 用同一个网络算出来的。</figcaption>
</figure>

图里的数字都由应用自己的引擎代码算出，用的是它自带的权重。只有图 4 的推演例外，那是模拟出来的。

*2026 年 12 月更新：web-katrain 现在还带上了编译成 WebAssembly 的 KataGo 原版 C++ 引擎。只要浏览器允许，新用户配置默认就用它。这篇文章讲的是 TensorFlow.js 引擎，在设置里仍然可以选用。*

## 和 KataGo 对答案 {#checking-against-katago}

上面的棋盘是 KataGo 自带的一个有标准答案的测试：一个 5×5 的局面，附上原生 C++ 程序用 `g170-b6c96` 网络算出的结果。这个网络很小巧，只有 3.8 MB，web-katrain 自带的也是它。让这个局面依次走过 web-katrain 的解析器、特征编码器、TensorFlow.js 计算图和后处理，得到的结果几乎一模一样。<a class="act" href="#wk-golden" data-layer="ownership" data-source="gap">只有四个归属值</a>不同，各差千分之一；<a class="act" href="#wk-golden" data-layer="policy" data-source="gap">策略先验</a>则连打印出来的最后一位都对得上。

一个标准局面只能管住一个棋盘。所以还有第二组测试，检查那些在**任何**局面上都必须成立的规律。黑白互换、贴目取反，编码出的输入必须逐位相同。贴目提高，黑棋的领先就必须减少。按数子法计分时，把整个棋盘的归属值加起来，必须与价值头报告的目数差相符，误差不超过四目。

连对称性也得小心处理。KataGo 通常会给每个局面随机选一种旋转或翻转再评估，免得搜索树深处的误差都偏向同一边。但在根节点上，这种随机性会让领地图层在两次运行之间闪动，最多能差四分之一目。所以现在根节点的评估固定用一个朝向。

## 主线程和 worker {#main-thread-and-worker}

<figure class="fig">
<div class="arch-scroll" tabindex="0" role="region" aria-label="架构图，可以左右滚动">
<svg class="arch" viewBox="0 0 680 296" role="img" aria-label="架构：主线程上有 React 组件、棋局存储、分析队列和引擎客户端；Web Worker 里有消息处理器、MCTS 搜索、输入特征和 TensorFlow.js 网络；两边用 postMessage 互发消息。">
<defs>
<marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head" d="M0,1 L9,5 L0,9 z"/></marker>
<marker id="arch-arrow-strong" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<text class="lbl" x="24" y="13">主线程</text>
<text class="lbl" x="376" y="13">Web Worker</text>
<rect class="box" x="24" y="26" width="280" height="42" rx="6"/>
<text class="t" x="164" y="40">React 组件</text>
<text class="st" x="164" y="56">棋盘、棋谱树、曲线图、面板</text>
<rect class="box" x="24" y="82" width="280" height="42" rx="6"/>
<text class="t" x="164" y="96">棋局存储（Zustand）</text>
<text class="st" x="164" y="112">棋谱树、设置、每个节点的分析</text>
<rect class="box" x="24" y="138" width="280" height="42" rx="6"/>
<text class="t" x="164" y="152">分析队列</text>
<text class="st" x="164" y="168">优先级、取消、过期检查、缓存</text>
<rect class="box" x="24" y="194" width="280" height="42" rx="6"/>
<text class="t" x="164" y="208">引擎客户端</text>
<text class="st" x="164" y="224">把消息包装成 Promise</text>
<rect class="box" x="376" y="26" width="280" height="42" rx="6"/>
<text class="t" x="516" y="40">TensorFlow.js 网络</text>
<text class="st" x="516" y="56">先试 WebGPU，再试 WASM，最后 CPU</text>
<rect class="box" x="376" y="82" width="280" height="42" rx="6"/>
<text class="t" x="516" y="96">输入特征</text>
<text class="st" x="516" y="112">22 个棋盘平面和 19 个全局值</text>
<rect class="box" x="376" y="138" width="280" height="42" rx="6"/>
<text class="t" x="516" y="152">MCTS 搜索</text>
<text class="st" x="516" y="168">KataGo 式 PUCT，叶节点批量计算</text>
<rect class="box" x="376" y="194" width="280" height="42" rx="6"/>
<text class="t" x="516" y="208">消息处理器</text>
<text class="st" x="516" y="224">串行请求队列、模型缓存</text>
<path class="edge" d="M164 68 V80" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M164 124 V136" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M164 180 V192" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M516 194 V182" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M516 138 V126" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M516 82 V70" marker-end="url(#arch-arrow)"/>
<path class="edge-strong" d="M306 215 H374" marker-start="url(#arch-arrow-strong)" marker-end="url(#arch-arrow-strong)"/>
<text class="el" x="340" y="207" style="font-size:9.5px">postMessage</text>
<rect class="box" x="24" y="252" width="632" height="42" rx="6"/>
<text class="t" x="340" y="266">只用浏览器存储</text>
<text class="st" x="340" y="282">localStorage：设置、自动保存 · IndexedDB：棋谱库、上传的模型 · Cache Storage：离线应用</text>
</svg>
</div>
<figcaption>慢活都在 worker 里。组件只跟存储打交道，也只有存储知道有引擎这回事。</figcaption>
</figure>

一轮访问 200 次的搜索，可能要花两三秒。要是在主线程上分配张量、遍历搜索树，光标下的棋子就会一卡一卡的。所以主线程只管你看得见、摸得着的东西：React 视图，外加一个存放棋谱树的 Zustand 存储。慢活全交给一个专用的 Web Worker：解析模型、编码棋盘、运行网络、搜索。

一口气拖过四十手，你想让引擎先看的是停下来时的局面。分析队列会取消旧局面的请求。排在最前面的是屏幕上的局面，其次是 AI 对手的下一手，最后才轮到后台复盘。算完的评估缓存在各自的 `GameNode` 上，回到那个分支时，结果立刻就有。

## 选哪个后端 {#which-backend}

<figure class="fig" id="wk-env">
<figcaption>在你现在用的浏览器里，web-katrain 的 TensorFlow.js 引擎会选哪个后端。这里跑的功能检测和应用里的相同。</figcaption>
</figure>

浏览器跑不了 KataGo 的原生二进制程序，所以 TensorFlow.js 引擎直接读取 KataGo 原始的 `.bin` 权重文件（格式版本 8 到 17），用 TensorFlow.js 的运算重新搭出网络，再喂入与 KataGo 相同的输入：22 个棋盘平面（棋子、气、打劫禁着点、征子、最近五手），外加贴目、规则等 19 个全局值。

启动时，这个引擎会先探测浏览器，然后走最快的那条路：先试 WebGPU，再试 WebAssembly，最后用普通 JavaScript。

多线程 WebAssembly 需要 `SharedArrayBuffer`，而网站主机要发送两个跨源隔离响应头，浏览器才肯开放它。GitHub Pages 发不了这两个头，只好由应用的 service worker 来补。第一次访问时，WebAssembly 单线程运行，之后再来就是多线程。

WebGPU 不需要特殊的响应头，近几年的电脑大多支持，但遇到少见的驱动，着色器预热可能失败。在隐私窗口里，浏览器存储也可能用不了。无论碰上哪一种故障，应用都只是退到慢一点的路上，不会坏掉。

## 下一次推演给谁 {#where-the-next-playout-goes}

<figure class="fig" id="wk-puct" style="--reserve: 400px" data-src="{{ '/assets/data/web-katrain-demo.json' | relative_url }}">
<figcaption>KataGo 的选点规则怎样对待下文那局棋第 20 手之后的六个候选点。先验概率是网络的真实输出。这里的推演是模拟的：每次返回的是这一手在完整搜索（访问 200 次）里的胜率，再加一点随机噪声。蓝色刻度是那次搜索的真实访问次数。</figcaption>
</figure>

```ts
const explore = (scaling * prior) / (1.0 + childWeight);
const score = explore + sign * childUtility; // 得分最高的拿到这次推演
```

网络先给我一个初步判断。**策略**告诉我高手可能先看哪里，**价值**告诉我谁看起来领先。每做一次**推演**（playout），就沿着树里的一条路径往下走，多做一次评估。

下一次推演给哪一手？每到一个岔口，KataGo 的 PUCT 规则先看每一手目前表现如何，再加一份探索奖励。网络一开始给这手棋的概率（先验概率）越高，奖励越大。已经访问的次数越多，奖励就越小。一个常数控制奖励的力度，总分最高的那一手拿到下一次访问。

用下文那局棋第 20 手之后的局面试试。<a class="act" href="#wk-puct" data-c="1" data-playouts="100">用默认常数</a>时，网络最看好的 F6 拿到第一次推演，结果却没有先验许诺的那么好，最后输给了 H4：前 100 次推演有 89 次给了它。<a class="act" href="#wk-puct" data-c="0.1" data-playouts="100">少探索一些</a>，搜索会把早早领先的那一手咬得更死。<a class="act" href="#wk-puct" data-c="4" data-playouts="100">多探索一些</a>，先验就会不断把搜索拉回 F6，让它拿到 26 次。

围绕这条规则，移植版也搬来了 KataGo 搜索的其余部分：没访问过的着法用首次访问估值（first-play urgency），按置信下界选着，根节点按对称去重，修正子树的价值偏差，并按不确定性给访问加权。

## 复盘一局棋 {#reviewing-a-game}

<figure class="fig wide" id="wk-review" style="--reserve: 640px" data-src="{{ '/assets/data/web-katrain-demo.json' | relative_url }}">
<figcaption>自带的网络自我对弈的一局 9×9，每个局面的搜索都访问了 200 次。打开时停在第 37 手，显示“变化”图层：落子后的归属值减去落子前的，只画变化达到四分之一目的地方。</figcaption>
</figure>

所有局面都搜索完之后，就可以给每一手评级，看它亏了多少目。分级用的是 KaTrain 的六档，从<span class="swatch" style="--c: rgb(114, 33, 107)"></span>大恶手（亏 12 目以上）一直到<span class="swatch" style="--c: rgb(30, 150, 0)"></span>最佳（亏不到 0.5 目）。为了让复盘有真正的错误可找，自我对弈的生成器有时会故意不走搜索选中的那一手，改走排名靠后的候选。这些故意安排的失误，图里都标在那一手的评级旁边。曲线上的圆点则是所有亏了 1.5 目以上的着法。

候选点表格能告诉你某一手亏了十四目，却说不出这些目亏在棋盘的**哪里**。“变化”图层回答的就是这个问题。网络会预测每个交叉点归谁，用一手棋之后的归属图减去之前的，就能看出哪些地盘换了主人。比如<a class="act" href="#wk-review" data-move="37" data-overlay="swing">第 37 手</a>，安排给黑棋的失误落在 J3，亏了 14 目：图层显示右上角有 15 个点倒向白棋，同时有 12 个点更稳地归了黑棋，其中九个在左边。

有两个取舍让这个图层看得清楚。两份全盘估计相减，大半个棋盘都会蒙上一层淡淡的细小变化，所以只画变化达到四分之一目的交叉点。另外，图层自己不给出总目数。归属和目数差来自网络的两个输出头，只能大致吻合：在这局棋里，两者在同一手上的变化最多相差 2.4 目。想知道一手棋亏了**多少**，看目数差读数；想知道亏在**哪里**，看变化图。
