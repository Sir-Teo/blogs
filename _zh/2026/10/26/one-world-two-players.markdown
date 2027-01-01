---
layout: post
title: "一个世界，两名玩家"
series: minecraft
summary: Minecraft 多人游戏怎样让两名玩家的世界保持一致？在浏览器里重建一遍。
article_class: post-minecraft post-minecraft-multi
description: >-
  顺着 Minecraft 26.3 的 JAR 追踪多人游戏，再搭一个真能在浏览器里跑的服务器：加入、共享编辑、预测、冲突、移动和世界存档。
image: /assets/social/one-world-two-players.png
date: 2026-10-26 13:00:00 -0400
excerpt: >-
  两名玩家同时朝同一个方块挥镐，两边的屏幕必须对结果达成一致。这篇文章拆开 Minecraft 的多人游戏，在浏览器里把它重建一遍。
tags: [minecraft, networking, reverse-engineering, game-development]
styles:
  - /assets/css/minecraft-play.css
  - /assets/css/minecraft-polish.css
  - /assets/css/minecraft-build.css
  - /assets/css/minecraft-multiplayer.css
scripts:
  - /assets/js/minecraft-story.js
  - /assets/js/minecraft-play-core.js
  - /assets/js/minecraft-build-core.js
  - /assets/js/minecraft-play-render.js
  - /assets/js/minecraft-multiplayer-core.js
  - /assets/js/minecraft-multiplayer-server.js
  - /assets/js/minecraft-multiplayer.js
words: [minecraft-multiplayer]
---

你和我几乎同时朝同一个方块挥镐。两个人都看见它碎了。圆石归谁？

麻烦在这里。下面是同一片山坡的两份副本，中间没有任何连接。<a class="act" href="#mn-copies" data-go="copies">在第一份里挖掉琥珀色的方块</a>，另一份根本无从知道。

<figure class="fig wide" id="mn-copies" data-minecraft-build="true" data-multi-stage="0">
<div class="ms-figure-head"><span class="ms-figure-index">00 / 07</span><strong>同一片山坡，两份</strong><span class="ms-figure-meta">两份副本，两个答案</span></div>
<figcaption>两个各自独立的数组，一开始一模一样。在第一份里挖掉琥珀色的方块，只有这一份会变。</figcaption>
</figure>

我们在[第一篇]({{ site.baseurl }}/zh{% post_url 2026-10-26-taking-minecraft-apart-one-block-at-a-time %})里搭的世界记得挖过的洞，能让人穿过去，也能让火把的光照进隔壁。现在，它还得给我们俩同一个答案。

我又回到 **Java 版 26.3 的 JAR**，看这个答案怎样产生，一路读了连接监听器、方块动作处理、预测记录、远程玩家的更新和存档代码。这一次，除了客户端，我们还要写一个服务器。示例用的是一套自创的 JSON 协议，地形还是第一篇里那片小山坡。在这个页面上，服务器就跑在你的标签页里，每个客户端通过套接字跟它通信，发的消息和发给联网服务器的一样。你也可以让这些图连到一台正在运行的服务器。凡是重建版自己拿主意、没有照搬游戏的地方，我都会说明。

想先看答案，可以<a class="act" href="#mn-race" data-go="race">现在就去抢那个方块</a>，前面的步骤会自动补齐。

## 1. 让浏览器进入世界
{: id="1-get-a-browser-into-the-world"}

打开一条连接，只是有了收发字节的通道。客户端还得知道自己是谁，加入了哪个世界，以及这个世界什么时候可以开始玩。

在 JAR 里，握手时会先选定意图，比如登录或查询状态。`ServerLoginPacketListenerImpl` 负责身份和登录规则，服务器有要求时还包括账号验证。接着是配置阶段：功能开关、注册表同步、准备出生点。这些步骤都做完，连接才进入 PLAY 状态。

我们的浏览器版要简单些。先打开一个套接字：它可能是连到洞穴服务器的 WebSocket，也可能是回环套接字，连到在这个页面里运行的同一份服务器代码。然后浏览器请求加入一个房间，服务器回复玩家 ID、当前的方块数组、物品栏和玩家记录。我们先检查这份快照，再开放操作。每个房间一开始都是同一片山坡，之后各自保留自己的编辑。<a class="act" href="#mn-connect" data-go="connect">连接服务器</a>，整个世界就会随一条消息送来。

<figure class="fig wide" id="mn-connect" data-multi-stage="1">
<div class="ms-figure-head"><span class="ms-figure-index">01 / 07</span><strong>先加入，再开始玩</strong><span class="ms-figure-meta">连接 → 快照 → 就绪</span></div>
<figcaption>连接洞穴服务器。只要你没有在“服务器连接”里另选一台，它就运行在这个标签页里。浏览器会收到全部 8,192 个格子，还有自己的玩家记录。房间号用来认出这个共享世界。</figcaption>
</figure>

Minecraft 发送的东西比这多得多。`PlayerList.placeNewPlayer` 初始化玩家和世界参数，`PlayerChunkSender` 则把准备好的区块分批传过来。登录数据包里并没有整片地形。我们的小世界一份快照就放得下，所以不用实现完整的注册表和区块编解码，也能看清状态怎样一步步切换。

## 2. 把当前的世界交给第二个客户端
{: id="2-give-the-second-client-the-current-world"}

新加入的玩家需要世界此刻的样子。如果从头重放一串旧编辑，我们就得决定历史从哪里算起，哪些改动现在还有意义。有了快照，新来的人就有了起点，之后的更新接着这个起点往下走。

<a class="act" href="#mn-second" data-go="second">连上第二个客户端</a>。它会打开第二条连接，连到同一个服务器，有自己的身份和物品栏。两个客户端都放在这个页面上，方便我们对照着看。到了最后，你可以用邀请链接在另一个标签页里打开同一个世界；如果有正在运行的洞穴服务器，还可以让另一个人在另一个浏览器里打开。

<figure class="fig wide" id="mn-second" data-multi-stage="2">
<div class="ms-figure-head"><span class="ms-figure-index">02 / 07</span><strong>两个客户端，一个房间</strong><span class="ms-figure-meta">先给当前状态，再给实时更新</span></div>
<figcaption>第二条连接收到服务器当前的快照。两个客户端从此跟着同一个房间修订号走，第二个客户端到来之前的编辑也包括在内。</figcaption>
</figure>

在我们的协议里，每次提交的方块改动都有一个修订号。服务器把改动的坐标和新状态发给房间里的每个人。修订号是我加的，有了它，先后顺序一眼就能看清。

## 3. 请服务器改一个方块
{: id="3-ask-the-server-to-change-a-block"}

方块数组归服务器管。客户端可以请求挖某个坐标，但不能自己给自己发圆石，也不能用自己的副本盖掉服务器的方块。

这条界线在 `ServerGamePacketListenerImpl.handlePlayerAction` 和 `ServerPlayerGameMode.handleBlockBreakAction` 里看得很清楚。游戏会检查玩家的触及距离、世界边界、保护区域、游戏模式和挖掘进度。放置方块另有一套检查：手持物品、点击位置和交互规则。

在我们这里，破坏一个方块有开始，也有结束。服务器记下从哪个 tick 开始，用自己的 **20 Hz 时钟**计算进度。它从服务器记录的玩家位置投射光线，再核对一遍目标，然后才改动格子和物品栏。我们的规则很少，只有挖完才算数；真正的游戏还要处理延迟破坏，对完成的时刻也留了容差。接下来几张图都会拉近，看同一个门洞。<a class="act" href="#mn-authority" data-go="mine">通过服务器挖一次</a>，两边都会打开。

<figure class="fig wide" id="mn-authority" data-multi-stage="3">
<div class="ms-figure-head"><span class="ms-figure-index">03 / 07</span><strong>一个动作变成共享的编辑</strong><span class="ms-figure-meta">请求 → 验证 → 提交</span></div>
<figcaption>这个实验会恢复参照方块，把两个演示客户端送回墙边，再让第一个客户端通过服务器去挖。编辑一旦提交，两条连接都会收到。</figcaption>
</figure>

服务器处理每个请求时，依据的都是上一个请求留下的状态。每次提交的方块改动得到一个修订号，每个动作对物品栏的影响也只生效一次。这样，等玩家开始互相干扰时，先后顺序就是确定的。

## 4. 让客户端先预测，再对账
{: id="4-let-the-client-predict-then-reconcile"}

如果每次看得见的变化都要等网络跑个来回，挥镐的手感就会很迟钝。客户端可以马上显示很可能的结果，同时留好足够的信息，以便之后更正。

Minecraft 的 `BlockStatePredictionHandler` 会记住服务器上次确认的方块状态。做出预测后，客户端等着从两条不同的路径收消息。带序号的回执只告诉你，服务器处理过这次请求了。就算拒绝了，也会给回执。墙上到底还有什么，得看方块更新。

我们的客户端保存的是**已确认的方块 + 待定的预测**。收到回复，就更新已确认的状态，并撤掉处理过的那条预测。屏幕上显示的方块数组，由已确认的状态加上还在等待的预测重新拼出来。我们的确认消息为了好读，除了序列号，还直接写明结果，没有照搬游戏的数据包格式。

<a class="act" href="#mn-prediction" data-go="prediction">挖掉这个方块</a>，你这边马上打开，待定的预测会显示 1，直到回复送来。再<a class="act" href="#mn-prediction" data-go="reject">刚开始挖就说挖完了</a>：洞先出现，服务器拒绝，墙又补上了。

<figure class="fig wide" id="mn-prediction" data-multi-stage="4">
<div class="ms-figure-head"><span class="ms-figure-index">04 / 07</span><strong>回复还没到，先把洞画出来</strong><span class="ms-figure-meta">预测 → 确认或更正</span></div>
<figcaption>滑块可以推迟服务器给你的回复。每次实验只重置示范用的门洞和视角。</figcaption>
</figure>

不管结果如何，待定的计数最后都应该回到零。一条预测撤掉了，说明我们收到了答复，但答复不一定是“可以”。这里显示的延迟是实验里的设置，不代表 Minecraft 网络的实测值。

## 5. 让两名玩家起冲突
{: id="5-make-the-players-disagree"}

现在，两个客户端同时开始挖同一块石头。刚开始时，两个请求都说得通。可那里只有一个方块，只有一个人能把它挖走。

第一个有效的完成请求把服务器上的格子变成空气，并发放圆石。晚到的那个请求发现，自己挖的目标已经变了。服务器拒绝这次编辑，把当前状态发回去。最后，两个客户端看到同一个缺口，整个房间只发出了**一块**圆石。

<a class="act" href="#mn-race" data-go="race" data-head="100">比第二个客户端早挥镐十分之一秒</a>，圆石归你。<a class="act" href="#mn-race" data-go="race" data-head="-100">晚十分之一秒</a>，就不归你了，虽然方块碎的时候你已经在挖。

<figure class="fig wide" id="mn-race" data-multi-stage="5">
<div class="ms-figure-head"><span class="ms-figure-index">05 / 07</span><strong>一个方块不能碎两次</strong><span class="ms-figure-meta">请求冲突，只提交一次</span></div>
<figcaption>先选谁先挥镐，再发出两次真实的挖掘。服务器逐个处理请求，胜负就由这个顺序决定。在这个重建版里，抢先的玩家直接得到物品；Minecraft 完整的掉落和拾取模拟是一套更大的系统。</figcaption>
</figure>

所以，验证要放在编辑发生的那一刻。玩家按下按键时目标还有效，等完成请求送到，它可能已经不在了。

## 6. 发送移动，画出另一名玩家
{: id="6-send-movement-draw-another-player"}

方块可以静静等着编辑消息，另一名玩家的身体在两次更新之间却一直在动。如果只画最新收到的位置，他就会从一份快照跳到下一份快照。

在 JAR 里，你自己的移动和远程实体走的是不同的路。`LocalPlayer.sendPosition` 决定发送哪些姿态信息；服务器检查移动，必要时更正位置。`ServerEntity` 处理另一个实体最初的配对数据和之后的更新。在 26.3 里，参与这些更新的还有位置路径和 `moveOrInterpolateTo`，比每帧发一个 XYZ 增量要复杂。

我选择让客户端发送**移动输入**。服务器以 20 Hz 的频率检测碰撞，用的函数和浏览器一样。你的客户端先预测每一步。要是服务器纠正了位置，客户端就从那里出发，把还没收到回执的输入再跑一遍。

另一名玩家的姿态，我们会保留最近几份。按收到更新的时间往回推 **100 毫秒**再画，通常就能拿到那个时刻前后的两份记录，用它们算出中间的位置和朝向。

<figure class="fig wide" id="mn-movement" data-multi-stage="6" data-multi-game="true">
<div class="ms-figure-head"><span class="ms-figure-index">06 / 07</span><strong>另一名玩家有了身体</strong><span class="ms-figure-meta">输入 + 快照 + 插值</span></div>
<figcaption>在共享的世界里走一走。“移动第二个客户端”会把两个演示客户端都带到山坡上，再从第二条连接发出真实的移动输入。你看到的人物，就是按收到的服务器姿态画出来的。</figcaption>
</figure>

插值用一点显示延迟，换来更平滑的远程动作。100 毫秒的缓冲是这个示例自己定的，没有取自游戏。位置变化太大时，人物会直接跳到新位置，不会画出他一路飞过去的样子。

## 7. 离开，回来，再邀请别人
{: id="7-leave-return-and-invite-someone"}

断开连接，玩家就从当前的会话里消失了。但他的物品栏，还有他参与建造的世界，不应该跟着没了。

在 JAR 里，`PlayerList.remove` 先保存玩家，再把他移除。`PlayerDataStorage` 先把玩家数据写进临时文件，再安全地替换原文件，还会留一份旧文件用来恢复。世界和区块的保存另走一条路，经过 `MinecraftServer.saveEverything`，跟玩家离开时的清理分开。

我们的服务器为每个房间存一条带版本号的记录，里面有方块和玩家记录。Node 服务器写文件时，用原子替换；页内服务器把同样的记录存在这个浏览器的存储里。重新连接时，每名玩家凭自己的令牌找回身份、姿态和物品栏，然后收到一份新的快照。这个令牌只用于这个匿名演示，和 Minecraft 的账号验证无关。邀请链接里带着房间号，客人会得到一个新身份。

<figure class="fig wide" id="mn-play" data-multi-stage="7" data-multi-game="true">
<div class="ms-figure-head"><span class="ms-figure-index">07 / 07</span><strong>一个可以分享的世界</strong><span class="ms-figure-meta">两名玩家，一个服务器</span></div>
<figcaption>创建一个世界，或者输入房间号，再打开或复制邀请链接。进入这最后一个场景时，页面上的第二个演示客户端会离开。从另一个标签页加入的是真正的玩家，有自己的身体和物品栏（换一台设备加入，则需要一个正在运行的洞穴服务器）。</figcaption>
</figure>

在这个页面上，房间就住在你的浏览器里：在另一个标签页或窗口里打开邀请链接，它会通过当前这个页面加入。你可以保存房间的一个版本，断开连接，再在同一个标签页里重新连接，接着用原来的玩家。

要跨设备玩，就得有一台两边都能访问的洞穴服务器。克隆这个博客的仓库，在里面运行：

```sh
bundle exec jekyll build
npm --prefix _tools/minecraft-multiplayer ci
npm --prefix _tools/minecraft-multiplayer start -- --host 0.0.0.0
```

然后从那台服务器打开这篇文章，网址里填那台电脑的局域网地址，例如 `http://192.168.1.20:4174/blogs/zh/2026/10/26/one-world-two-players.html`。从那里打开的页面会使用那台服务器，它的邀请链接也带着同样的地址。在这里，用第 1 步的“服务器连接”连不上你局域网里的另一台电脑，因为浏览器会拦下从 `https://` 页面到其他机器的 `ws://` 连接。公网的 `wss://` 地址则可以用。

试着一起打通门洞。看着另一名玩家穿过去，在隔壁插一支火把，再到山坡上留点东西给对方找。方块、碰撞、光照、物品栏和存档，全得隔着一条连接对得上。我最喜欢的测试还是开头那一镐。两个人都能看见方块碎了，只有一个人拿到圆石。
