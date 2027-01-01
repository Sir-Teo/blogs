---
layout: post
title: "从一张空网格到一个能玩的世界"
series: minecraft
summary: 在一个能玩的小世界里，逐个重建 Minecraft 的内部系统，看它怎样运转。
article_class: post-minecraft
description: >-
  深入 Minecraft Java 版 26.3：从反编译出来的类，到一个能在浏览器里玩的世界，有方块、移动、光照，还能保存改动。
image: /assets/social/taking-minecraft-apart-one-block-at-a-time.png
date: 2026-10-26 09:00:00 -0400
excerpt: >-
  我一直好奇 Minecraft 到底是怎么运转的，于是反编译了最新的 Java 版 JAR，再把它的核心系统一个个重建出来，放进一个小世界。你在这个页面里就能玩。
tags: [minecraft, graphics, game-development, world-generation]
styles:
  - /assets/css/minecraft-play.css
  - /assets/css/minecraft-polish.css
  - /assets/css/minecraft-build.css
scripts:
  - /assets/js/minecraft-story.js
  - /assets/js/minecraft-play-core.js
  - /assets/js/minecraft-build-core.js
  - /assets/js/minecraft-play-render.js
  - /assets/js/minecraft-play.js
  - /assets/js/minecraft-build.js
words: [minecraft]
---

在 Minecraft 里挥几下镐子，你就能从墙上挖出的洞里走过去。隔壁火把的光也能照过来。在这里试试：点掉那两个琥珀色的方块，或者直接<a class="act" href="#mc-grid" data-go="open">打开这面墙</a>，再<a class="act" href="#mc-grid" data-go="walk">让蓝色的玩家走过去</a>。

<figure class="fig wide" id="mc-grid" data-minecraft-build="true" data-build-stage="0">
<div class="ms-figure-head"><span class="ms-figure-index">00 / 08</span><strong>两间洞室，一面墙</strong><span class="ms-figure-meta">点一个方块，就能挖掉它</span></div>
<figcaption>山坡从中间切开，好让你看到两间洞室。除了琥珀色的，别的方块也能挖。左右拖动可以转动山坡。这个小世界是我为这篇文章写的，不是 Minecraft 本身。</figcaption>
</figure>

我一直好奇，一个方块没了，游戏怎么让你的脚和火把的光都知道？于是我找来动手时最新的 Java 版稳定版 JAR，也就是 **26.3**，反编译了相关的类，把方块存储、地形生成、模拟、渲染和存档背后的系统读了一遍。

我们用 JavaScript 把这些系统一个个搭起来。每一步，我先讲 Minecraft 怎么做，再给你一个缩小版，在浏览器里就能试。所有图共用同一个世界。你在一张图里挖的洞，到了下一张图还在。可以从一张空网格开始，也可以往后跳，示例会自动补齐缺的部分。

## 1. 存下一个方块世界
{: id="1-store-a-world-of-blocks"}

要画出一个方块，世界得先记住它在哪儿。我们给每种方块编一个号，把编号存进数组。0 表示空气，其他数值分别代表石头、泥土、草方块等等。以后不管是画一面墙，还是撞上一面墙，都得先读对格子。

Minecraft 把方块按 16 × 16 × 16 分成一个个子区块。我们把两个子区块上下叠起来，得到 **16 × 32 × 16 个格子**。`Uint16Array` 每格占两个字节，这 8,192 个格子在压缩之前一共占 **16 KiB**。存放时，x 方向的格子紧挨着排，然后是一行行的 z，最后是一层层的 y。用一个短公式，就能把每个 `(x, y, z)` 地址换算成数组下标：

```js
const STONE = 7;
const blocks = new Uint16Array(16 * 32 * 16);
const index = (x, y, z) => (y * 16 + z) * 16 + x;
blocks[index(8, 7, 7)] = STONE;
```

Minecraft 排列格子的顺序也一样。在一个子区块内部，游戏自己的下标（见 `Strategy.java`）是 `(y << 8) | (z << 4) | x`：x 变得最快，其次是 z，最后是 y。

<a class="act" href="#mc-palette" data-go="1">写入第一个方块</a>吧。它的地址是 **(8, 7, 7)**，对应数组下标 **1,912**。留意那个琥珀色的标记：整个世界会围着这个方块长出来，最后我们会把它从洞穴的墙上挖掉。

<figure class="fig wide" id="mc-palette" data-build-stage="1">
<div class="ms-figure-head"><span class="ms-figure-index">01 / 08</span><strong>一个地址，一个方块</strong><span class="ms-figure-meta">空气 → 石头</span></div>
<figcaption>写入一个石头方块，再把它清掉。你改的这个格子，以后镐子会挖到。</figcaption>
</figure>

一个装满石头的子区块，大部分格子存的都是同一个值。Minecraft 利用这一点，做了一个“调色板”：一张简短的列表，写着这里出现过的方块状态，每个格子只存一个指向列表的小下标。如果整个子区块只有一种状态，每格需要 0 位。有 2 到 16 种状态时，用 4 位下标。超过 256 种状态，子区块就改用游戏的全局列表，那里有全部方块状态。调色板可以以后再加；游戏的其他部分只需要能按坐标读取和修改方块。

## 2. 把坐标变成地形
{: id="2-turn-coordinates-into-terrain"}

就算是这么小的世界，一个个手动摆方块也要花不少时间。生成器可以代劳：它逐个坐标判断该放什么，把网格填满。

先写一个函数，给出 `(x, z)` 处的地面高度。这样一来，`height(x, z) − y` 在地表以下为正，在地表以上为负。高度平滑变化，就有了山坡。再用 `density = min(height − y, caveField(x, y, z))` 把地形和洞穴两个场结合起来。密度为正的地方变成实心，为零或为负的地方留作空气。加上几条材质规则：最上面铺草，下面是泥土，再往深处是石头。最后放几棵树和一个小水池，景色就完整了。

<a class="act" href="#mc-density" data-go="2">生成地形</a>吧。我们的琥珀色方块现在成了洞穴墙壁的一部分。后面一直用这片地形，所以从这里开始，挖出来的洞都算你的。

<figure class="fig wide" id="mc-density" data-build-stage="2">
<div class="ms-figure-head"><span class="ms-figure-index">02 / 08</span><strong>用地形填满网格</strong><span class="ms-figure-meta">坐标 → 方块状态</span></div>
<figcaption>切掉了一个角，好让你看到洞穴。灰色视图只显示哪些格子被填上了；它们的材质已经存在数组里。</figcaption>
</figure>

Minecraft 的地形生成要复杂得多，还有生物群系、更多的噪声场，以及摆放地物的规则。在 26.3 里，这份配方写在数据里，没有写死在代码中：`final_density.json` 用一棵噪声函数树描述主世界，靠近树顶的地方有一个 `min(...)`，把地形和洞穴网络合起来，跟我们的做法很像。

在主世界里，密度为正同样表示实心，但为零或为负不一定就是空气，因为地下含水层可能会灌进水或岩浆。

我们的生成器每次都造出同一片小山坡。填完数组，它的工作就结束了。挖掘改的是已经存下的方块，不会再让生成器把它们补回来。

## 3. 把方块变成网格体
{: id="3-turn-blocks-into-a-mesh"}

山坡里的大部分石头都埋在别的石头中间。把那些看不见的面也画出来，纯属浪费。我们需要一个网格体（mesh）：一组顶点和三角形，描述看得见的表面。

对每个方块，检查它的六个邻居。哪个面被不透明的邻居挡住，就跳过哪个面。露在外面的面留下来，每个正方形拆成两个三角形：

```text
for each block:
    for each face:
        if the neighboring block does not cover it:
            append four vertices and two triangles
```

<a class="act" href="#mc-mesh" data-go="3">生成网格体</a>，看看洞穴的墙。网格线标出了留下来的面。下面的数字统计的是这个剖面，包括切掉一角后露出来的表面。

<figure class="fig wide" id="mc-mesh" data-build-stage="3">
<div class="ms-figure-head"><span class="ms-figure-index">03 / 08</span><strong>只留看得见的表面</strong><span class="ms-figure-meta">方块 → 面 → 三角形</span></div>
<figcaption>山坡有了颜色和表面网格体。拖动可以转动它，看看洞穴里面。以后挖掉方块，这些面也会跟着变。</figcaption>
</figure>

WebGL 把网格体存进顶点缓冲区。每个三角形的顶点都带着位置、一对指向纹理图集的坐标（UV）和一个用来着色的颜色。视图投影矩阵把位置变换到裁剪空间，GPU 就能判断哪些部分在视野里。片元着色器按坐标从图集里取出表面图案，再加上明暗。这里的图案是我为这个示例生成的。

游戏也是逐个面做同样的判断：画方块的每一面之前，`ModelBlockRenderer` 都会先问 `Block.shouldRenderFace(state, neighborState, direction)`。它不会把相邻的面合并成更大的矩形。光是跳过看不见的面，就省了很多：一个 16 × 16 × 16 的实心石头立方体有 24,576 个方块面，露在外面的只有 1,536 个。

方块数组还是要留着。编辑之后网格体过时了，就用这些方块重新生成一份。

## 4. 把玩家放进去
{: id="4-put-a-player-inside"}

到现在为止，我们一直在外面看这个世界。想站到山坡上，就得有一个玩家，还得有一副能被地面托住的身体。

想象一个**宽 0.6 格**、**高 1.8 格**的盒子，摄像机靠近顶端。哪怕你转过头，盒子的边也始终和网格平行。这叫**轴对齐包围盒（AABB）**。

我们让盒子在网格里移动，先沿竖直方向检测会不会撞上实心方块，再沿两个水平方向分别检测。斜着往墙上走，只有穿墙的那部分移动会被拦下，所以你能贴着墙滑过去。重力把盒子往下拉，跳跃则向上推它一把。

<a class="act" href="#mc-player" data-go="4">加上玩家</a>，去走一走吧。试试撞一棵树，或者跳上一格高的方块。也可以走回洞穴的墙边，镐子下一步就来。

<figure class="fig wide" id="mc-player" data-build-stage="4" data-gameplay="cave" data-spawn="surface">
<div class="ms-figure-head"><span class="ms-figure-index">04 / 08</span><strong>走进这片山坡</strong><span class="ms-figure-meta">摄像机 + 身体 + 碰撞</span></div>
<figcaption>你正站在刚才生成的山坡上。WASD 走路，方向键转视角，空格键跳跃。在手机上，用摇杆移动，拖动画面转视角。</figcaption>
</figure>

不同设备上，浏览器绘制帧的速度可能不一样。移动按很短的时间步来算，所以就算某一帧拖得很长，玩家也不会穿墙而过。而且碰撞读的就是方块网格，拆掉墙上的方块，那里自然就能走人，不需要另写一条规则来识别门洞。

## 5. 给玩家一把镐子
{: id="5-give-the-player-a-pickaxe"}

镐子得知道你正对着哪个方块。我们从摄像机射出一条光线，用网格遍历（DDA）的办法，每次走到下一个 x、y 或 z 方向的格子边界。在 **4.5 格的触及距离**内，光线最先碰到的方块形状就是目标。破坏用的是这个格子；放置用的是你所指那一面旁边的空格子。

挖掘还要花时间。我们的动作循环每秒跑 **20 刻**（tick），这是 Minecraft 的默认速度，跟画面的绘制分开。一个累加器把流逝的时间换算成固定的 50 毫秒一步。站在地面上，用铁镐挖这块石头要 8 刻，也就是 0.4 秒。中途松开按键，或者转去瞄准别的方块，就得从头挖起。

这个 8 来自游戏自己的数字。每挖一刻，进度增加“工具速度 ÷ 方块硬度 ÷ 30”。铁镐的挖掘速度是 6，石头的硬度是 1.5，所以每刻挖掉 6 ÷ 1.5 ÷ 30 ≈ 0.13 个方块，到第 8 刻就碎了。如果你人在空中，游戏会把速度除以 5，所以前面才要强调“站在地面上”。

<figure class="fig wide" id="mc-ticks" data-build-stage="5" data-gameplay="cave">
<div class="ms-figure-head"><span class="ms-figure-index">05 / 08</span><strong>一次一个方块，改变世界</strong><span class="ms-figure-meta">光线投射 + 刻 + 物品栏</span></div>
<figcaption>按住鼠标左键或 F，挖掉带轮廓的方块。它下面那块也要挖掉，人才走得过去。按 2 选圆石，再点右键或按 E 放置。</figcaption>
</figure>

方块碎掉后，那个格子变成空气，你得到一块圆石。放置方块正好反过来：物品栏里少一件东西，一个空格子变成实心。放置前会先检查，免得你把方块砌进自己的身体里。

回到第 1 步和第 3 步，你会看到格子和网格体都变了。在洞穴这边，缺口够高了，你就能走进去。我们的门洞已经完成大半。洞里现在到处一样亮，是为了看得清；接下来，我们给光一个来源。

## 6. 让光穿过去
{: id="6-let-light-travel-through-it"}

在一个洞室里放一支火把，墙的另一边仍然是黑的。这时打通门洞，就该有光透过去。

基座上的火把发出 **14** 级的方块光照。我们用队列实现洪水填充（flood fill），让这个数值沿六个方向往相邻的空气格子扩散，每走一步降一级。方块光照和天空光照分开存在两个 `Uint8Array` 缓冲区里。

Minecraft 也把两者分开，每格 4 位（0 到 15 级），每个子区块各用一个 2,048 字节的数组。它的方块光照引擎也用同样的方式扩散：每远一步，至少降一级。

实心墙会挡住直路，但如果别处有开口，光可以绕过去。天空光照有自己的一套数值：头顶没有遮挡的竖列，可以直接从天空得到 15 级。

<a class="act" href="#mc-light" data-go="6">加上光照</a>吧。你会从第二个洞室开始。如果墙已经打通，火把的光能一路照到你身边。如果还没有，就从这一侧挖过去，看着房间亮起来。按 3 可以放一支你自己的火把。

<figure class="fig wide" id="mc-light" data-build-stage="6" data-gameplay="light">
<div class="ms-figure-head"><span class="ms-figure-index">06 / 08</span><strong>给洞穴一个光源</strong><span class="ms-figure-meta">发光 + 传播 + 明暗</span></div>
<figcaption>这一步加上了基座上的火把。打通墙壁，再放一支火把，或者拆掉一支，看光怎么变。照不到光的表面仍然隐约可见，这样你还能找到路。</figcaption>
</figure>

每次编辑之后，这个小世界会把两种光照都重算一遍，再重新生成网格体。画一个面时，它读取附近的光照值，并在角落加上阴影。大一点的引擎可以只更新受影响的区域，省些计算。顺序是一样的：**改方块 → 更新光照 → 重建表面 → 绘制**。

## 7. 把改动留下来
{: id="7-make-your-changes-survive"}

门洞有了，但它只存在于这个页面的内存里。一刷新，我们又会回到空网格。

保存时，把世界的尺寸、方块、物品栏和视角序列化成一条带版本号的 JSON 记录，写进 `localStorage`。加载时，先检查数据，再复制到当前数组。要检查的有格式、尺寸、全部 8,192 个方块状态值，以及存下的物品栏和视角。光照和网格体可以由方块推算出来，所以恢复方块之后重新计算就行。

试试先<a class="act" href="#mc-region" data-go="save">保存</a>，改几个方块，再<a class="act" href="#mc-region" data-go="restore">恢复</a>。或者刷新页面，点“**恢复存档**”。保存要你自己点按钮，所以可以放心折腾，随时回到存下的那个版本。

<figure class="fig wide" id="mc-region" data-build-stage="7">
<div class="ms-figure-head"><span class="ms-figure-index">07 / 08</span><strong>留住你建的世界</strong><span class="ms-figure-meta">方块 + 物品栏 + 视角</span></div>
<figcaption>在这里保存你的世界。恢复会带回方块、物品栏和视角，刷新页面之后也行。存档只留在这个浏览器里。</figcaption>
</figure>

Minecraft 的世界大得多，存在区域文件里。每个文件装 32 × 32 个区块柱，以 4,096 字节的扇区写入，前面有一张表，记着每个区块从哪里开始；默认用 DEFLATE 压缩。我们的整个小世界一条记录就放得下。不管哪种做法，加载都得小心：存档损坏或不兼容时，你正在玩的世界不该受影响。

## 8. 接受编辑之前先检查
{: id="8-check-an-edit-before-accepting-it"}

一次点击只说明玩家想做什么。在改动方块之前，我们用一个单独的规则函数检查这个动作允不允许。

这个函数会对照当前的世界验证请求，通过之后才会改动方块或物品栏。它检查摄像机是不是在玩家眼睛的位置，重新投射光线确认目标，再核实触及距离和挖掘进度。放置则要求物品栏里有东西，目标格子是空的，还得给玩家留出地方。把这些检查放在一起，每次编辑就都遵守同一套规则。

<a class="act" href="#mc-world" data-go="8">完成最后一步</a>，玩玩你搭出来的世界吧。你之前的编辑都还在。计数器会显示这个最终场景接受了多少次编辑，又拒绝了多少次。

<figure class="fig wide" id="mc-world" data-build-stage="8" data-gameplay="cave">
<div class="ms-figure-head"><span class="ms-figure-index">08 / 08</span><strong>一个能玩的世界</strong><span class="ms-figure-meta">所有系统合在一起</span></div>
<figcaption>再挖一条通道，把它照亮，或者在山坡上建点什么。剖面视图能从外面看到你的成果。有了想留住的版本，就在这里保存。</figcaption>
</figure>

这是一个 Minecraft 风格的原创重建，完全在你的浏览器里运行。规则在本地执行，只为一名玩家服务。在多人游戏里，这些判断由服务器来做，再把接受的改动发回给每个玩家。

还有很多可以加：合成配方，有身体、会行动的生物，安排在未来某一刻发生的红石变化。眼下，先去走走那个门洞吧。方块数组记得这个开口，碰撞让你通过，火把的光照进隔壁房间，存档会把它留到你下次再来。

到了[第二篇]({{ site.baseurl }}/zh{% post_url 2026-10-26-one-world-two-players %})，又来了一名玩家。要是我们俩同时去挖那个方块，会怎么样？我们顺着 JAR 里的多人游戏代码往下看，搭一台让两个浏览器共享这个世界的服务器。
