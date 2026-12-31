---
layout: post
title: "给人类的棋步打分"
summary: "同样是丢一个兵，有时会输掉整盘棋，有时几乎没影响。引擎该怎么打分？"
series: engines
description: >-
  web-chess 怎样在 Web Worker 里运行 Stockfish 18，把百分兵分数换算成人看得懂的棋步评级，又怎样合理地削弱初学者的对手。
image: /assets/social/grading-chess-moves-in-a-browser-tab.png
date: 2026-10-09 11:00:00 -0400
excerpt: >-
  Stockfish 给局面打分，单位是百分之一个兵。拿它搜索一棵树正合适，拿它评判一个人就不对了。这篇文章讲 web-chess 怎样把引擎的数字变成棋手用得上的评语，又怎样故意下得差一点，却不会白送自己的后。
links:
  - title: 在线试用
    url: https://sir-teo.github.io/web-chess/
  - title: 源代码
    url: https://github.com/Sir-Teo/web-chess
styles:
  - /assets/css/web-chess.css
scripts:
  - /assets/js/web-chess-core.js
  - /assets/js/web-chess.js
words: [web-chess]
---

你刚丢了一个兵，算不算严重失误？Stockfish 能告诉你损失了多少个百分兵，一个百分兵就是百分之一个兵。可要说这一步到底有多糟，我还得知道，你原先是势均力敌，还是已经多了一个车。<span data-hunt="chess"></span>

让 Stockfish 在 Web Worker 里跑起来倒容易。引擎用分数来搜索走法，怎样把它变成对棋手有用的评语才是难题。我还想跟它下棋。它全力下有 3,500 Elo 左右。怎么才能把它削弱到适合初学者的水平，又不让它动不动就白送一个后？

**web-chess** 在浏览器标签页里运行 Stockfish 18，可以下棋、导入棋谱、复盘。下面的图用的是应用自己的配置代码和评级代码，评估数据由同一版 Stockfish 在 Node 里跑出来，事先录好。

## 一个标签页，三种引擎 {#three-engines-in-one-tab}

<figure class="fig">
<div class="arch-scroll" tabindex="0" role="region" aria-label="架构图，可以左右滚动">
<svg class="arch" viewBox="0 0 680 362" role="img" aria-label="架构：主线程上有棋盘和面板、对弈模式和棋钟、复盘会话；Web Worker 里有分析引擎、对手引擎，以及由两到四个引擎组成的复盘池；底下的 service worker 负责添加隔离响应头并缓存应用。最下方：复盘歌剧院对局，一个引擎用 16.5 秒，四个引擎用 8.2 秒。">
<defs>
<marker id="wc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<text class="lbl" x="24" y="13">主线程</text>
<text class="lbl" x="386" y="13">Web Worker，每个里面一个 Stockfish</text>
<rect class="box" x="24" y="26" width="270" height="48" rx="6"/>
<text class="t" x="159" y="42">棋盘和面板</text>
<text class="st" x="159" y="59">React；实时分析界面</text>
<rect class="box" x="24" y="92" width="270" height="48" rx="6"/>
<text class="t" x="159" y="108">对弈模式和棋钟</text>
<text class="st" x="159" y="125">走棋、预走、悔棋</text>
<rect class="box" x="24" y="158" width="270" height="48" rx="6"/>
<text class="t" x="159" y="174">复盘会话</text>
<text class="st" x="159" y="191">排队、复用、评级、准确率</text>
<rect class="box" x="386" y="26" width="270" height="48" rx="6"/>
<text class="t" x="521" y="42">分析引擎</text>
<text class="st" x="521" y="59">跟着棋盘走；MultiPV、WDL</text>
<rect class="box" x="386" y="92" width="270" height="48" rx="6"/>
<text class="t" x="521" y="108">对手引擎</text>
<text class="st" x="521" y="125">限制 Elo，有自己的选项</text>
<rect class="box dash" x="394" y="166" width="270" height="48" rx="6"/>
<rect class="box dash" x="390" y="162" width="270" height="48" rx="6"/>
<rect class="box" x="386" y="158" width="270" height="48" rx="6"/>
<text class="t" x="521" y="174">复盘池</text>
<text class="st" x="521" y="191">2 到 4 个引擎，只为一次复盘</text>
<path class="edge-strong" d="M296 50 H384" marker-start="url(#wc-arrow)" marker-end="url(#wc-arrow)"/>
<path class="edge-strong" d="M296 116 H384" marker-start="url(#wc-arrow)" marker-end="url(#wc-arrow)"/>
<path class="edge-strong" d="M296 182 H384" marker-start="url(#wc-arrow)" marker-end="url(#wc-arrow)"/>
<text class="el" x="340" y="43">UCI</text>
<text class="el" x="340" y="109">UCI</text>
<text class="el" x="340" y="175">UCI</text>
<rect class="box" x="24" y="236" width="640" height="46" rx="6"/>
<text class="t" x="344" y="251">Service worker</text>
<text class="st" x="344" y="268">给每个响应加上两个隔离头 · 保存应用和引擎，供离线使用</text>
<text class="lbl" x="24" y="308">复盘歌剧院对局，深度 18</text>
<rect class="bar" x="130" y="316" width="526" height="14"/>
<text class="bl mid" x="24" y="323">一个引擎</text>
<text class="bl r in" x="650" y="323">16.5 秒</text>
<rect class="bar" x="130" y="336" width="261" height="14"/>
<text class="bl mid" x="24" y="343">四个引擎</text>
<text class="bl r in" x="385" y="343">8.2 秒</text>
</svg>
</div>
<figcaption>三种 Stockfish，各住各的 worker。复盘池只在复盘期间存在，它把整局棋切成几段连续的棋步，每个引擎分到一段。</figcaption>
</figure>

应用用 UCI 和每个引擎通信，这是国际象棋引擎通用的纯文本协议。每项工作需要的设置都不同，我就给它们各开了一个 worker。实时分析需要好几条候选线路（`MultiPV`），还要估计胜、和、负的概率。对手需要 `UCI_LimitStrength` 和一个 Elo 上限。

切换设置还可能让引擎忘了刚才搜过什么。把 `Hash` 选项再发一遍，哪怕值没变，Stockfish 也会清空置换表。它搜过的局面就记在这张表里。

复盘整局棋时，会临时开一个由两到四个引擎组成的池子。每个引擎负责一段连续的棋步，所以从一步到下一步，它的置换表一直是热的。以深度 18 复盘歌剧院对局，时间减了一半：一个引擎要 16.5 秒，四个引擎要 8.2 秒。

## 按设备配置 {#sized-to-the-device}

<figure class="fig" id="wc-device">
<figcaption>在你这样的设备上，web-chess 会怎样配置。用的是它自己的配置代码，2026 年 10 月的版本。带数字的格子是复盘引擎。</figcaption>
</figure>

应用启动几个引擎、几个线程，要看浏览器报告的设备情况。<a class="act" href="#wc-device" data-device="phone">手机</a>只有一个小小的单线程引擎、16 MB 的哈希表和一条分析线路，因为每多一条线路，搜索量就要变成原来的两到四倍。<a class="act" href="#wc-device" data-device="desktop">18 核的台式机</a>有四个复盘引擎，每个两个线程。

多线程需要共享内存，而浏览器只允许跨源隔离的页面使用共享内存。GitHub Pages 自己做不到隔离，所需的响应头由应用的 service worker 补上。<a class="act" href="#wc-device" data-device="pages">没有隔离</a>时，每个引擎都退回单线程，但复盘池的引擎一个也不少，反正各个 worker 之间从来就不共享内存。

我原以为很少需要退回单线程。结果有好长一段时间，每次分析都只用上了一个线程。启动时少了个包装脚本，多线程版本一加载就崩了。分析功能退回单线程接着跑，连个提示都没有。电脑对手没有退路，一步棋也没走过。补上脚本以后，深度 16 的搜索从每秒 443,000 个节点提高到每秒 350 万个。

这篇文章写的是 2026 年 10 月时的 web-chess。从 12 月起，每个复盘引擎只用一个线程，配 16 MB 的置换表，并且每算一个局面之前都清空一次。这样，同一个引擎在同样的深度下，不管用什么设备，给出的评级都一样。“入门”（Beginner）下面也多了一个“启蒙”（Learner）等级。

## 从分数到评语 {#from-a-score-to-a-verdict}

<figure class="fig" id="wc-grade" style="--reserve: 330px" data-src="{{ '/assets/data/web-chess-demo.json' | relative_url }}">
<figcaption>改一改走棋<em>前</em>和<em>后</em>的分数。试着找一步棋，让 web-chess 用一把尺子量出严重失误，换一把尺子却评为良好。</figcaption>
</figure>

残局里势均力敌，丢一个兵可能就输掉整盘棋。已经多了一个车，再丢一个兵，什么也不会变。百分兵分不清这两种情况，赢棋机会分得清。

web-chess 用 Lichess 的逻辑斯蒂曲线，把每个评估换算成赢棋机会，然后给每步棋打两次分：一次看丢了多少百分兵，一次看丢了多少赢棋机会，最后取较轻的那个评语。<a class="act" href="#wc-grade" data-before="0" data-after="-300">均势下丢三个兵</a>，赢棋机会从 50% 掉到 25%，两把尺子量出来都是严重失误（Blunder）。<a class="act" href="#wc-grade" data-before="1000" data-after="700">领先 10 个兵时同样丢三个兵</a>，机会从 98% 掉到 93%，评级是良好（Good）。

就连<a class="act" href="#wc-grade" data-game="opera" data-ply="30">败局已定时走进将杀</a>（歌剧院对局的 `15…Nxd7`），评级也是良好。强制将杀在 Stockfish 那里报的是还剩几步，web-chess 把它存成 100 个兵的分数，所以按原始分数看，这步棋像是一场丢掉 90 个兵的灾难。这个占位的数值曾经把歌剧院对局的平均百分兵损失推到 316，而同一份报告里又写着零失误。赢棋机会曲线看到的才是实情：一个输定的局面，早结束了一步。

## 用一个数概括一局棋 {#one-number-for-a-game}

<figure class="fig" id="wc-accuracy" style="--reserve: 300px" data-src="{{ '/assets/data/web-chess-demo.json' | relative_url }}">
<figcaption>把这位棋手某一步的准确率往下拖，看四种算法给出的总分怎么变。下方的灰条表示每一步的权重。</figcaption>
</figure>

把四十个单步分数变成一个准确率，看起来求个平均就行。web-chess 头七个月就是这么做的。麻烦在于，<a class="act" href="#wc-accuracy" data-set="one">四十步里的一次严重失误</a>几乎撼动不了平均值。三十九步稳稳的 95 分，加上一步输掉全局的 9.5 分，平均下来还有 93，看着像一局近乎完美的棋。

web-chess 现在学 Lichess，改成对另外两个汇总值求平均。第一个是加权平均：某步棋前后局势波动越大，权重就越高，波动用局部窗口内赢棋机会的标准差来量。所以，局势摇摆时走的棋，分量远远重过死水一潭的残局里那些例行走子。第二个是调和平均，最差的那步棋对它影响最大。在只有一次严重失误的那局里，每步棋的权重都一样，单靠调和平均就把分数从 93 拉到了 85。把失误的那根柱子拖回去，或者点一下它上方，只要这个错误不再致命，扣掉的分就回来了。

## 复盘一局棋 {#reviewing-a-game}

<figure class="fig wide" id="wc-review" style="--reserve: 640px" data-src="{{ '/assets/data/web-chess-demo.json' | relative_url }}">
<figcaption>web-chess 复盘的两局棋，用的是 Stockfish 18，深度 16。棋子上的标记是刚走那步棋的评级，绿色箭头是引擎的选择。</figcaption>
</figure>

把 worker 池、两把评级的尺子和开局库放到一起，就是上面的复盘界面。默认显示的这局棋，是应用自己的两个等级之间下的：俱乐部级（Club）执白，中级（Intermediate）执黑。前十步势均力敌，之后局势倒向黑方，白方走 `19.Nxf6+` 时，黑方已经领先三个半兵。黑方本该吃回来，却走了 <a class="act" href="#wc-review" data-game="club" data-move="38">19…Kf8</a> 躲开，一步就丢掉 8.6 个兵和 66 个百分点的赢棋机会。两局棋里，只有这一步是严重失误。

切换到<a class="act" href="#wc-review" data-game="opera" data-move="20">歌剧院对局</a>，黑方最差的两步棋（`6…Nf6` 和 `10…cxb5`）也只是欠准（Inaccuracy）。走完 `10…cxb5`，引擎已经认为黑方落后四个兵，赢棋机会约 19%。随后便是那段著名的精彩攻杀，黑方每步棋丢掉的赢棋机会，最多也就 4 个百分点左右。

有一次，我差点凭一次测量就留下一处没用的改动。逐步复盘时，每按一次键，评估曲线都要重画。我把图里不变的那一半单独拆成一个组件，画一次就能反复用。第一次测，每次按键从 68 毫秒降到 43 毫秒，省了 37%。接着我把两个版本各测了五遍。

<figure class="fig">
<svg class="arch" viewBox="0 0 480 182" role="img" aria-label="点图：每个版本计时走五遍。拆分后，长帧共 597、789、1,091、1,152 和 2,958 毫秒，中位数 1,091。不拆分，553、553、806、1,347 和 2,919 毫秒，中位数 806。">
<text class="lbl" x="0" y="13">走完 20 个半回合的长帧总时长，每个版本走五遍</text>
<text class="bl mid" x="0" y="56">拆分</text>
<text class="bl mid" x="0" y="106">不拆分</text>
<path class="edge" d="M120 81 H460" style="stroke:var(--line)"/>
<circle cx="187.7" cy="56" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="209.4" cy="56" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="243.6" cy="56" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="250.6" cy="56" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="455.2" cy="56" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="182.7" cy="100" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="182.7" cy="112" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="211.3" cy="106" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="272.7" cy="106" r="5" style="fill:var(--fg);fill-opacity:0.72"/><circle cx="450.8" cy="106" r="5" style="fill:var(--fg);fill-opacity:0.72"/>
<path class="edge-strong" d="M243.6 40 V72" style="stroke:var(--accent);stroke-width:2"/>
<text class="el" x="243.6" y="34">中位数 1,091 毫秒</text>
<path class="edge-strong" d="M211.3 90 V122" style="stroke:var(--accent);stroke-width:2"/>
<text class="el" x="211.3" y="136">中位数 806 毫秒</text>
<path class="edge" d="M120 150 H460 M120 150 V154 M233.3 150 V154 M346.7 150 V154 M460 150 V154"/>
<text class="el" x="120" y="170">0</text>
<text class="el" x="233.3" y="170">1 秒</text>
<text class="el" x="346.7" y="170">2 秒</text>
<text class="el" x="460" y="170">3 秒</text>
</svg>
<figcaption>同样的 20 个半回合，每个版本各计时五遍。任何一个版本内部的波动都比两个版本之间的差距大，没做改动的那一版中位数还更低。</figcaption>
</figure>

那 37% 只是噪声，我撤回了改动。在这台机器上，得多跑几遍才知道到底快没快。

## 故意下得差一点 {#playing-badly-on-purpose}

<figure class="fig" id="wc-variety" style="--reserve: 420px" data-src="{{ '/assets/data/web-chess-demo.json' | relative_url }}">
<figcaption>一个局面里的每种合法走法，按代价排开，并标出两种规则各会选中哪些。代价来自全力搜索，没有算上 Stockfish 自己的棋力限制。</figcaption>
</figure>

Stockfish 自带的 `UCI_LimitStrength` 最低只能降到 1,320 Elo，这个水平照样能碾压随便下下的玩家。为了让最弱的两个等级，也就是入门（Beginner）和初级（Novice），再软一点，web-chess 最初的做法是：分别有 38% 和 20% 的时候，从所有合法走法里随机挑一个，每种走法机会均等。

没有哪个初学者是对着棋盘上所有合法走法掷骰子的。在歌剧院对局里，<a class="act" href="#wc-variety" data-level="1" data-position="8">4…Bxf3 之后</a>，白方必须吃回这个象。白方有 35 种合法走法，其中 33 种放着它不吃，要丢三个兵甚至更多。按旧规则，入门级有超过三分之一的时候会走进这样的坑。

现在，对手会先向 Stockfish 要最好的四条线路，只在和首选相差不超过 1.8 个兵的走法里变化（初级是 0.9 个兵）。放到这个局面，就是在 `Qxf3` 和 `gxf3` 这两种合理的吃回方式里选。两局棋一共 90 个局面，全部用全力搜索来打分：旧的随机规则每六步就有一步白扔三个兵以上，新规则没有增加一步这样的棋。（Stockfish 自己的棋力限制仍然可能带来严重失误。）

初学者拿哪个子吃回那个象，选得差一点没关系。可它得知道把象吃回来。无论是给对手挑走法、给一步棋评级，还是给整盘棋打分，我绕来绕去都在问同一个问题。哪些错误真的会改变双方的胜算？

<p class="credit">棋子图案：Colin M.L. Burnett 的作品，应用里由 react-chessboard 绘制。</p>
