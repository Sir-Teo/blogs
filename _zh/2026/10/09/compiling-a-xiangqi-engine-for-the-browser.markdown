---
layout: post
title: "为浏览器编译一个象棋引擎"
series: engines
description: >-
  用 WebAssembly 在浏览器里运行最强的开源象棋引擎 Pikafish，并把象棋的规则、记谱和循环判定做对。
summary: "最强的开源象棋引擎 Pikafish，跑在一个浏览器标签页里。"
tags: [chinese chess, pikafish, webassembly]
image: /assets/social/compiling-a-xiangqi-engine-for-the-browser.png
date: 2026-10-09 12:00:00 -0400
excerpt: >-
  把最强的开源象棋引擎 Pikafish 编译成 WebAssembly，放在静态托管上。文中有几个能动手摆的棋盘，讲那些会绊倒国际象棋棋手的规则，还有十盘从未发生过的特级大师对局的故事。
links:
  - title: 在线使用
    url: https://sir-teo.github.io/web-xiangqi/
  - title: 源代码
    url: https://github.com/Sir-Teo/web-xiangqi
styles:
  - /assets/css/web-xiangqi.css
scripts:
  - /assets/js/web-xiangqi-core.js
  - /assets/js/web-xiangqi.js
words: [web-xiangqi]
---

会下国际象棋的人初看象棋，大概有一分钟觉得眼熟。接着就碰上了蹩马腿，马旁边站了个子，就走不动了。炮要隔着一个子才能吃子。局面重复了也不一定是和棋，得先弄清是谁在逼着对方循环。下面这匹马旁边站着两个子，它还能跳到哪儿？

<figure class="fig" id="xq-rules" style="--reserve: 490px">
<figcaption>圆点是 web-xiangqi 允许的走法，叉是被规则拦下的走法。点一下叉，挡路的棋子就会被圈出来。猜完马以后，可以拿起任何一个棋子。</figcaption>
</figure>

我写了 **web-xiangqi**，用最强的开源象棋引擎 Pikafish 分析局面、复盘对局。Pikafish 用 C++ 写成，是 Stockfish 的一个分支，棋盘换成了九路十线，中间一条河，两端各有一个九宫。我把它编译成 WebAssembly，53.7 MB 的神经网络就放在静态托管上。下面的棋盘运行的是应用自己的规则和记谱代码，评估数据则来自应用实际发布的那一版 Pikafish。

这篇文章写的是 2026 年 10 月时的应用。从 12 月起，它换上了更新的 Pikafish，配 50.3 MB 的网络、六个核心和 Emscripten 7.0.5，循环局面也改由引擎来裁决。

## 规则 {#the-rules}

就算你天天下国际象棋，碰上这四条规则也容易栽跟头。点一条，就会摆到上面的棋盘上。

- <a class="act" href="#xq-rules" data-preset="horse">马会被蹩腿</a>：马先直走一格再斜走，直走的那一格上有子就过不去。
- <a class="act" href="#xq-rules" data-preset="elephant">象会被塞眼</a>：象斜走两格，正中间那个点上有子就过不去。象也永远不能过河。
- <a class="act" href="#xq-rules" data-preset="cannon">炮吃子时必须正好跳过一个子</a>，不吃子时走法和车一样。
- <a class="act" href="#xq-rules" data-preset="general">将和帅永远不能照面</a>，也就是不能在同一条线上隔空相对。

哪些走法合法，应用自己的 TypeScript 代码和 Pikafish 得给出同一个答案，才能放心把局面交给引擎。我用 `perft` 测试来核对，它能数出指定步数下所有合法的走法序列。从初始局面出发，走一步有 44 种，走两步有 1,920 种，走三步有 79,666 种，两边一致。

## 把一步棋写下来 {#writing-a-move-down}

<figure class="fig">
<svg class="anatomy" viewBox="0 0 640 150" preserveAspectRatio="xMinYMid slice" role="img" aria-label="把“炮二平五”这步棋拆开：棋子是炮，在第二路（从走棋方的右手边数起），动作是平，也就是横走，目标是第五路。写成 WXF 字母是 C2=5。">
<g class="cell"><rect x="20" y="20" width="110" height="64" rx="8"/><text class="big cjk" x="75" y="56">炮</text><text class="cap" x="75" y="108">棋子</text><text class="sub" x="75" y="126">炮 · C</text></g>
<g class="cell"><rect x="150" y="20" width="110" height="64" rx="8"/><text class="big cjk" x="205" y="56">二</text><text class="cap" x="205" y="108">所在的路</text><text class="sub" x="205" y="126">2，从右数起</text></g>
<g class="cell em"><rect x="280" y="20" width="110" height="64" rx="8"/><text class="big cjk" x="335" y="56">平</text><text class="cap" x="335" y="108">方向</text><text class="sub" x="335" y="126">横走 · =</text></g>
<g class="cell"><rect x="410" y="20" width="110" height="64" rx="8"/><text class="big cjk" x="465" y="56">五</text><text class="cap" x="465" y="108">去向</text><text class="sub" x="465" y="126">第 5 路</text></g>
<text class="wxf" x="545" y="52">= C2=5</text>
</svg>
<figcaption>最常见的第一步，分别用中文和 WXF 字母写出。進（+）是向前，退（−）是向后。直着前进或后退时，最后一个数字是走了几格，其他情况下是落在第几路。</figcaption>
</figure>

象棋记谱不写格子的名字，读起来像一个四字短句。纵线叫“路”，双方各从自己的右手边数起，从 1 到 9。拿经典的中炮开局来说，`炮二平五`（按世界象棋联合会的字母记法是 `C2=5`）就是红方拿起第二路（`二`）的炮（`炮`），横着（`平`）走到第五路（`五`）。棋子向前（`進`，`+`）或向后（`退`，`−`）时，最后一个字的意思要看是什么棋子。车、炮这类沿直线走的棋子，记的是走了几格；马、象、士这类斜着走的棋子，记的是落在第几路。

你可以<a class="act" href="#xq-rules" data-preset="start" data-play="h2e2">在上面的棋盘上走一步 `炮二平五`</a>，要是还没认全棋子上的字，也可以<a class="act" href="#xq-rules" data-pieces="letters">把棋子换成字母</a>。（同一种棋子，红黑两方连字都不一样，比如 `仕` 和 `士`。）用户可以用中文、WXF 字母或引擎坐标输入一步棋。应用会把当前局面里所有合法的走法都按这三种记法写出来，再挑出对得上的那一步。这样一来，解析器和走法生成器就不可能各说各话。

## 编译 Pikafish {#compiling-pikafish}

<figure class="fig">
<div class="arch-scroll" tabindex="0" role="region" aria-label="构建流程图，可以左右滚动">
<svg class="arch" viewBox="0 0 680 372" role="img" aria-label="构建过程：固定在某个提交上的 Pikafish C++ 源码，加上一个 340 行的补丁，经过 Emscripten 6.0.1，编译成四个 WebAssembly 核心，每个约 0.7 MB；53.7 MB 的神经网络放在旁边，占首次访问下载量的 97.6%。有了隔离响应头，多线程核心用八个线程每秒能搜索 370 万个节点，单线程是 41.4 万。">
<defs>
<marker id="xq-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="24" y="26" width="196" height="48" rx="6"/>
<text class="t" x="122" y="42">Pikafish</text>
<text class="st" x="122" y="59">C++，固定在一个提交上</text>
<rect class="box" x="24" y="90" width="196" height="48" rx="6"/>
<text class="t" x="122" y="106">pikafish-wasm.patch</text>
<text class="st" x="122" y="123">340 行；command() 代替 stdin</text>
<rect class="box" x="262" y="58" width="164" height="48" rx="6"/>
<text class="t" x="344" y="74">Emscripten 6.0.1</text>
<text class="st" x="344" y="91">固定版本；6.0.2 的线程坏了</text>
<path class="edge" d="M220 50 H240 V82 H260" marker-end="url(#xq-arrow)"/>
<path class="edge" d="M220 114 H240 V82" />
<rect class="box" x="468" y="22" width="188" height="26" rx="5"/>
<text class="st" x="562" y="35">多线程 + SIMD · 710 KB</text>
<rect class="box" x="468" y="54" width="188" height="26" rx="5"/>
<text class="st" x="562" y="67">多线程 · 705 KB</text>
<rect class="box" x="468" y="86" width="188" height="26" rx="5"/>
<text class="st" x="562" y="99">单线程 + SIMD · 659 KB</text>
<rect class="box" x="468" y="118" width="188" height="26" rx="5"/>
<text class="st" x="562" y="131">单线程 · 654 KB</text>
<path class="edge" d="M426 82 H446 V35 H466 M446 67 H466 M446 99 H466 M446 131 H466 M446 35 V131" marker-end="url(#xq-arrow)"/>
<text class="lbl" x="24" y="190">首次打开引擎要下载的内容：55.1 MB</text>
<rect class="bar" x="24" y="202" width="4" height="22"/>
<rect class="bar" x="30" y="202" width="11" height="22" style="fill-opacity:0.45"/>
<rect class="bar net" x="43" y="202" width="613" height="22"/>
<text class="bl" x="24" y="244">应用 0.7%</text>
<text class="bl" x="92" y="244">引擎代码 1.7%</text>
<text class="bl r" x="656" y="244">pikafish.nnue，53.7 MB，97.6%</text>
<text class="st" x="340" y="276" style="text-anchor:middle">神经网络已经用 Zstandard 压缩过，再套一层 gzip 反而大了 8.8 KB。</text>
<text class="lbl" x="24" y="316">每秒搜索的节点数，已加隔离响应头</text>
<rect class="bar" x="118" y="326" width="60" height="14"/>
<text class="bl mid" x="24" y="333">单线程</text>
<text class="bl mid" x="186" y="333">41.4 万</text>
<rect class="bar net" x="118" y="346" width="538" height="14"/>
<text class="bl mid" x="24" y="353">八线程</text>
<text class="bl r in" x="650" y="353">370 万</text>
</svg>
</div>
<figcaption>同一份源码打上补丁，编译出四个版本，浏览器选一个能运行的。先看神经网络占了多少下载量，再比较单线程和八线程的搜索速度。</figcaption>
</figure>

Pikafish 是个命令行程序，守在标准输入旁边等引擎命令。浏览器的 worker 没有标准输入可等，所以我那个 340 行补丁的核心，就是把 `main()` 改成初始化代码，再暴露一个 C 函数，一次处理一条命令：

```cpp
extern "C" void command(const char* cmd) {
    uciP->process_command(cmd);
}
```

补丁的其余部分，是在单线程版本里把原生线程换成空壳，并去掉 NUMA 节点绑定。最后得到四个 WebAssembly 核心，每个约 700 KB，加载器启动时按浏览器的支持情况选一个。

用 Emscripten `6.0.2` 编译时，引擎会回应 `uci`，然后就卡住了。我怎么也等不到 `readyok`。原来编译器丢了一个标志，worker 全靠它才知道引擎脚本在哪儿。于是每个线程启动时跑的都是 `new Worker(undefined)`。和 C++ 源码一样，我也给编译器固定了版本，用 `6.0.1`。

700 KB 的核心旁边是 `pikafish.nnue`，一个 53.7 MB 的权重文件，占首次访问下载量的 97.6%。它已经用 Zstandard 压缩过，服务器再用 gzip 压一遍，反而大了 8.8 KB。这么大的响应，浏览器不会留在普通的 HTTP 缓存里，所以应用的 service worker 自己把网络存进 Cache Storage。GitHub Pages 发不了那两个跨源隔离响应头，也由这个 service worker 补上，多线程就是靠它们解锁的：八个线程每秒能搜索 370 万个节点，单线程只有 41.4 万。

## 半回合计数 {#the-halfmove-clock}

<figure class="fig" id="xq-clock" style="--reserve: 360px" data-src="{{ '/assets/data/web-xiangqi-demo.json' | relative_url }}">
<figcaption>看蓝色在哪儿变成黑色。FEN 里的半回合计数每取一个值，Pikafish 就以深度 14 搜索这两个残局。蓝色是绝杀，黑色是普通分数。</figcaption>
</figure>

我把局面写成一行文字传给引擎，这行文字叫 FEN 字符串。倒数第二个字段是半回合计数，也就是从上次吃子到现在，双方一共走了多少步。国际象棋里，连续 50 回合（双方合计 100 步）没有吃子也没有动兵，就算和棋。象棋要连续 60 回合（合计 120 步）没有吃子才算和棋，Pikafish 直接从 FEN 里读这个数。

上面的马仕残局里，三步杀要双方合计走五步。所以<a class="act" href="#xq-clock" data-position="0" data-clock="115">计数是 115 时</a>绝杀还在（115 + 5 = 120，正好在期限内的最后一步将死），<a class="act" href="#xq-clock" data-position="0" data-clock="116">到了 116</a> 就成了 `0.00` 的和棋。

早期的 web-xiangqi 发出的每个 FEN，计数都写成 `0`，用户贴进来的局面带了计数，它也不理会。你贴一个快到 60 回合上限的残局，它会向你保证有绝杀，而引擎自己本来会判和棋。

## 循环局面 {#repetition}

<figure class="fig" id="xq-repetition" style="--reserve: 400px" data-src="{{ '/assets/data/web-xiangqi-demo.json' | relative_url }}">
<figcaption>把两段循环各走一遍，每走一步就比比双方的判定。哪一步起，web-xiangqi 和 Pikafish 判得不一样了？</figcaption>
</figure>

象棋和国际象棋差得最远的地方，就是循环局面。同一局面出现三次，并不自动算和棋，结果要看是谁在逼成循环。在循环里步步将军的一方，不变着就判负；没完没了地追捉一个无根子的一方，也一样。

应用自己的 TypeScript 代码，在循环刚形成时就能抓到<a class="act" href="#xq-repetition" data-line="check" data-move="5">长将</a>，因为每步棋的记录里本来就带着是否将军的标记。至于<a class="act" href="#xq-repetition" data-line="chase" data-move="11">长捉</a>，它故意不去猜。一步棋按规则算不算“捉”，得知道哪个子刚刚受到攻击、它有没有根，还有一堆牵扯到被牵制的子、将帅和兵卒的例外。源码注释里说，猜错比什么都不说更糟。所以遇到无法核实的循环，应用会说这是和棋，除非牵涉到捉子。WebAssembly 补丁则把 Pikafish 内部的 `rulejudge` 命令暴露了出来，上面两段走法它都判对了。

## 复盘一局棋 {#reviewing-a-game}

<figure class="fig wide" id="xq-review" style="--reserve: 640px" data-src="{{ '/assets/data/web-xiangqi-demo.json' | relative_url }}">
<figcaption>应用里“简单”和“中等”两个级别下的一局棋，由 Pikafish 在深度 16 上用应用的复盘代码分析。图一打开，就停在决定胜负的那一步。</figcaption>
</figure>

复盘时，每个局面都用深度 16 打分，再把分数换算成胜率。每步棋有两种损失，一种按厘兵算，一种按胜率算，评级时取较轻的那种。上面这局棋，双方大体均势，<a class="act" href="#xq-review" data-move="64">第 32 回合</a>前后还各出了一次错。后来红方走了 <a class="act" href="#xq-review" data-move="89">45.帥五進一</a>，帅离开底线，胜率从 43% 掉到 17%，双方再走十一步，红方就被将死了。

为了举这个例子，我让应用里的“简单”和“中等”下了一局。以前我给 web-xiangqi 配过十盘“经典特级大师对局”，棋手姓名、赛事和日期一应俱全。没有一盘是真的。七盘用了同一套八步开局。还有两盘走了不合法的棋，应用加载时把棋谱截断了，连个提示也没有。

让这些棋谱露馅的，正是应用自己的复盘引擎。这些所谓的特级大师，准确率只有 20% 到 28%，每人漏着七到十次，比随机乱走合法棋步的 7% 高不了多少。这十盘棋现在全删了。历史对局的列表会一直空着，直到我有一批来源清楚、每盘都能追溯到真实赛事的棋谱。

我宁可让这张表空着。编出来的棋谱、猜出来的长捉、随手清零的计数，摆上棋盘都像那么回事。
