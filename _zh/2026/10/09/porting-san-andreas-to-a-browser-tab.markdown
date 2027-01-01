---
layout: post
title: "把《圣安地列斯》搬进浏览器标签页"
summary: "试车 90 秒，卡了 53 次。浏览器得赶在车到之前把路铺好。"
series: games
description: >-
  web-gta 怎样把《圣安地列斯》900 MB 的世界流式加载进浏览器标签页，运行原版的任务字节码和车流算法，还能装进一部手机。
image: /assets/social/porting-san-andreas-to-a-browser-tab.png
date: 2026-10-09 14:00:00 -0400
excerpt: >-
  浏览器标签页里的《圣安地列斯》：900 MB 的世界边开车边加载，原版任务脚本直接跑自己的字节码。有一次试驾，90 秒里停了 53 次。后来移植版学会了跳过做过的活，也学会了看得更远。
links:
  - title: 在线试玩
    url: https://sir-teo.github.io/web-gta/
  - title: 源代码
    url: https://github.com/Sir-Teo/web-gta
styles:
  - /assets/css/web-gta.css
scripts:
  - /assets/js/web-gta-core.js
  - /assets/js/web-gta-vm.js
  - /assets/js/web-gta.js
words: [web-gta]
---

要是你开车的速度比手机加载路面的速度还快，会怎么样？在下面这条路上，每个圆圈里的地图要 2.5 秒才能送到，车老是得停下来等。把**车速**往下调，直到它一次也不用停。

<figure class="fig" id="gta-stream">
<figcaption>蓝色圆圈里的地图已经加载好，灰色虚线圆圈里的还在路上。如果车先越过了点线，就得停下来等。下方的图列出了每种车速和加载时间的组合，红色越深，等得越久。点一下就能试。这条路是虚构的，但决定何时加载、何时等待的，是移植版自己的代码。</figcaption>
</figure>

我把《侠盗猎车手：圣安地列斯》移植到浏览器标签页里，做成 **web-gta**，就碰上了这个问题。它运行原版任务脚本。你一边开车，它一边加载原版 900 MB 的世界。上了高速，浏览器得赶在车开到之前把下一段路铺好。

游戏的地图、模型、脚本和音频都属于 Rockstar，所以这个页面上一样都没有。这里的每张图，跑的都是移植版自己的 TypeScript 代码，输入则是我为这篇文章编的小例子。

## 哪些东西在哪里运行 {#what-runs-where}

<figure class="fig">
<div class="arch-scroll" tabindex="0" role="region" aria-label="架构图，可以左右滚动">
<svg class="arch" viewBox="0 0 680 300" role="img" aria-label="架构：主线程上有固定 60 Hz 的模拟、WebAssembly 里的 Rapier 物理、three.js 渲染器和区域跟随器；worker 里有世界加载器和数据块获取器；底下是 Cache Storage 和 service worker。">
<defs>
<marker id="gta-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<text class="lbl" x="24" y="13">主线程</text>
<text class="lbl" x="400" y="13">后台 worker</text>
<rect class="box" x="24" y="26" width="320" height="48" rx="6"/>
<text class="t" x="184" y="42">模拟，固定 60 Hz</text>
<text class="st" x="184" y="59">CJ、车流、行人、警察、脚本解释器</text>
<rect class="box" x="24" y="88" width="152" height="48" rx="6"/>
<text class="t" x="100" y="104">Rapier</text>
<text class="st" x="100" y="121">物理，WebAssembly</text>
<rect class="box" x="192" y="88" width="152" height="48" rx="6"/>
<text class="t" x="268" y="104">three.js</text>
<text class="st" x="268" y="121">WebGL，最高 30 帧/秒</text>
<rect class="box" x="24" y="150" width="320" height="48" rx="6"/>
<text class="t" x="184" y="166">区域跟随器</text>
<text class="st" x="184" y="183">请求前方的窗口，来晚了就暂停游戏</text>
<rect class="box" x="400" y="26" width="256" height="48" rx="6"/>
<text class="t" x="528" y="42">世界加载器</text>
<text class="st" x="528" y="59">每个窗口的物件布局、模型和碰撞</text>
<rect class="box" x="400" y="88" width="256" height="48" rx="6"/>
<text class="t" x="528" y="104">数据块获取器</text>
<text class="st" x="528" y="121">下载、校验、保存、解压</text>
<path class="edge-strong" d="M346 174 H372 V50 H398" marker-end="url(#gta-arrow)"/>
<text class="el" x="372" y="190">请求</text>
<path class="edge" d="M528 76 V86" marker-end="url(#gta-arrow)"/>
<rect class="box" x="24" y="222" width="632" height="62" rx="6"/>
<text class="t" x="340" y="240">浏览器的存储</text>
<text class="st" x="340" y="258">Cache Storage：1,943 个世界数据块，各以自己的哈希命名</text>
<text class="st" x="340" y="274">Service worker：应用本身、启动包和脚本</text>
<path class="edge" d="M528 138 V220" marker-end="url(#gta-arrow)"/>
</svg>
</div>
<figcaption>画一帧要用的东西都在主线程上运行，凡是要碰那 900 MB 世界数据的都在 worker 里运行。</figcaption>
</figure>

想让开放世界在浏览器里保持流畅，第一步是别让这 900 MB 碰到负责画面的线程。主线程以固定的每秒 60 步运行模拟，里面有 CJ、车流、行人、警察和任务脚本解释器。编译成 WebAssembly 的 Rapier 物理引擎也在这里，还有一个 `three.js` 渲染器，上限是每秒 30 帧，和 PC 原版的帧数限制器一样。游戏里有些效果按帧计数，不按秒计数，帧率和原版一致，它们看起来才对。

凡是要读写存储或访问网络的，都放在后台 worker 里。数据块获取器负责下载、校验、缓存和解压。整个世界分成 1,943 个数据块，每块都以内容的哈希命名。世界加载器再用这些数据块生成你周围的建筑布局、模型和碰撞网格。

大部分玩法代码移植自 `gta-reversed`，那是社区用 C++ 重建的 PC 版游戏。有些地方 `gta-reversed` 只留了空壳函数，移植版就去对照 iOS 版的反汇编，把缺的逻辑找回来。

## 流式加载地图 {#streaming-the-map}

开头那张图里的圆圈，就是世界送来的方式。我把它们叫作窗口：180 个单位以内是完整细节，外面围着一圈低细节模型，一直到 1,000 个单位。区域跟随器是一个小状态机，它盯着车前方不远处的一个点。这个点偏离当前窗口中心超过半径的 30%，它就向 worker 要下一个窗口。如果新窗口还没到，车已经走完了从中心到边缘的 85%，游戏就会触发一次**加载暂停**，免得 CJ 一路开到碰撞网格外面去。

在那条虚构的路上，<a class="act" href="#gta-stream" data-speed="70" data-latency="2" data-lead="fixed">车速每秒 70 米、每个窗口加载 2 秒</a>时，窗口总是刚好赶到，车一次也不停。<a class="act" href="#gta-stream" data-speed="70" data-latency="2.1" data-lead="fixed">换成 2.1 秒</a>，多出来的这 0.1 秒就让车越过了 85% 那条线，暂停开始一次接一次。

有玩家说，上了高速公路，车一开快就会卡住。我用脚本让车以每秒 70 米的速度沿对角线横穿真实地图。短短 90 秒，车停了 53 次，足足有 28.6 秒停在原地。

<figure class="fig" id="gta-measured">
<figcaption>真实游戏里同一段 90 秒的脚本驾驶，修复前后各跑一遍。深色的条是 worker 处理每个窗口花的时间，每条红线是车停下来一次。</figcaption>
</figure>

每加载一个窗口，负责加载的 worker 都先把所有模型解码一遍，才丢掉内存里已经有的。我把这一步检查提前到解码**之前**，再把碰撞数据缓存起来。worker 处理每个窗口的时间从 1.3–1.9 秒降到了 60–350 毫秒。车要撑过从发出请求到窗口装好的全程，那段时间还要长些。

我还改了跟随器往前看的距离。以前它固定往前看两秒，现在它先量一量加载窗口要多久，再加 0.8 秒。试试<a class="act" href="#gta-stream" data-speed="70" data-latency="2.1" data-lead="adaptive">图里的第二个选项</a>。连刚才让车停下的 2.1 秒窗口，这回也能及时赶到。不过在这个车速下，它帮不了太多，因为跟随器最多只往前看 144 个单位。<a class="act" href="#gta-stream" data-speed="70" data-latency="2.2" data-lead="adaptive">到了 2.2 秒</a>，暂停又回来了。真正让路畅通的，还是加载得更快。

两处都修好后，同一段路只在开头暂停了一次，停了 1.4 秒。第二次我让脚本绕洛圣都跑了一圈，又揪出一处 Rapier 刚体泄漏，此前没有一个单元测试发现过。

## 运行原版脚本 {#running-the-original-scripts}

<figure class="fig wide" id="gta-vm">
<figcaption>按“单步”执行一条指令，或者点一行，看它由哪些字节组成。移植版自己的解码器和解释器在跑一段为这个页面汇编的脚本，一共六条指令。最下面的长条统计了移植版怎样处理原版脚本用到的 1,570 种命令，截至 2026 年 10 月 8 日。</figcaption>
</figure>

《圣安地列斯》的剧情任务、支线工作、过场动画的时间安排和环境事件，全都编译成了 Rockstar 的 SCM 字节码：一个 `main.scm`，外加大约两百个按需加载的任务脚本。web-gta 运行的就是这份原版字节码。每个脚本线程逐条执行指令，一条指令是两字节的操作码，后面跟着带类型标记的参数。碰到 `WAIT`，线程就睡下，等游戏时钟追上来再醒。<a class="act" href="#gta-vm" data-wait="1000" data-play="1">把等待时间调到整整一秒</a>，线程几乎一直在睡。游戏的大多数后台线程，任何时刻都是这个状态。

解释器只是一小部分，真正的工作量在操作码背后。原版脚本在 416,669 处用到了 1,570 种不同的命令。生成一辆车、给行人派个任务、打来一通电话，每种命令背后都要有一套引擎系统。写这篇文章时，还有 127 种命令没有移植。线程碰到它们，解释器会跳过它并记进日志，输出一律报“什么也没找到”，任务照常往下走，脚本不会崩。

## 用原版算法跑车流 {#traffic-from-the-original-arithmetic}

<figure class="fig" id="gta-traffic">
<figcaption>两辆虚构的车。灰车留出多大车距，蓝车就用移植来的 <code>CCarCtrl::SlowCarDownForOtherCar</code> 相应刹车。拖动灰车，或者选中道路后按方向键，都能改变车距。车距按两车中心计算，每辆车长 4.8 个单位。</figcaption>
</figure>

环境车流跑的是 `CCarCtrl::SlowCarDownForOtherCar` 的直接移植。别的车一进入前方区域，后车就把目标速度限制在巡航速度的 62% 左右，再随着车距缩小按比例减速。

快贴上前车保险杠时，原版公式的三个分支会产生一个怪现象，在上图里就能看到。<a class="act" href="#gta-traffic" data-place="8.5">停在前车后面 8.5 个单位处</a>的车不会动，因为它在外侧停车区里。<a class="act" href="#gta-traffic" data-place="7.5">再靠近一个单位</a>，它就落进中间的分支。这个分支把速度定为 1，于是车慢慢往前蹭，直到 5.8 个单位处的内侧停车区才停下。离得更近，反而动了起来。这两个停车区都来自公式里的分支计算。移植版照着 iOS 版《圣安地列斯》写，两部游戏共有的部分则参考了 `reVC`，也就是社区重建的《罪恶都市》。

## 装进一部手机 {#fitting-on-a-phone}

<figure class="fig" id="gta-res">
<figcaption>用三部模拟手机试试同样的分辨率调整。蓝线（分辨率）降下来，灰线（画一帧要花的时间）会跟着降吗？</figcaption>
</figure>

桌面级的开放世界游戏放进手机浏览器，会同时撞上三道墙：GPU 能填多少像素、发热，还有内存。为了保住帧率，自适应分辨率控制器会看三秒内帧耗时的中位数，只要渲染速度一直低于每秒 26 帧，就沿着分辨率阶梯往下走一级（`100% → 85% → 72% → 60%`）。

在<a class="act" href="#gta-res" data-kind="gpu" data-base="45">瓶颈在 GPU 的手机</a>上，降到 85%，画面立刻恢复流畅。在<a class="act" href="#gta-res" data-kind="cpu" data-base="45">瓶颈在 CPU 的手机</a>上，减少像素毫无用处，所以控制器过一个窗口就撤销这一步，然后退避，每次重试前等待的时间都翻一倍，不让画面白白变糊。

<figure class="fig" id="gta-dxt">
<figcaption>一个 8 字节的 DXT1 块经过移植版的解码器，分别得到 32 位颜色和手机上用的 16 位颜色。整个块就是两个端点颜色加十六个索引，点一下索引就能改。下面的长条只算 DXT1 纹理；加上其他纹理，格罗夫街一带的总量从约 108 MB 降到了 62 MB。</figcaption>
</figure>

PC 版用 DXT 存储纹理。这种压缩格式很少有移动 GPU 能直接读取，所以每张纹理上传到 GPU 时，移植版都先在 CPU 上解码。世界里大多数纹理用的是 DXT1。把它解码成 16 位颜色（`RGB5A1`：每个通道五位，透明度一位），比起 32 位，内存能省一半：格罗夫街一带从 93 MB 降到 46 MB。<a class="act" href="#gta-dxt" data-swap="1">交换这个块的两个端点颜色</a>，就能看到 DXT1 的透明模式打开：第一个端点不大于第二个（`c0 <= c1`）时，索引 `3` 表示透明。

<figure class="fig" id="gta-steer">
<figcaption>轻轻拨一下触屏摇杆，看看车轮转过的角度，和摇杆转多少车轮就转多少的情况比一比。松手后摇杆会弹回中间。</figcaption>
</figure>

最后，拇指按在玻璃上，感觉不到任何阻力，所以触屏摇杆用了 iOS 版的转向曲线。摇杆行程的前三分之一只让车轮转到满舵的五分之一，方便高速时小幅修正车道；越往外推转得越多，直到打满。

高速公路上的卡顿修好了没有，再开一遍就知道。脚本那张图里有更难查的东西。写这篇文章时，还有 127 种命令没移植，任务随时可能用到其中一种。每种命令都得像处理车流和流式加载那样，把原版的算法弄明白，再对照原版游戏核对结果。
