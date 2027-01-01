---
layout: post
title: "重放一场村庄突袭"
series: games
summary: "一个部落冲突风格的浏览器游戏，怎样靠一份点击记录重放整场突袭。"
description: >-
  Crown & Clan 的战斗模拟用 TypeScript 写成，与 Phaser 完全分开，结果每次都一样，凭一小份点击和步长记录就能重放。
tags: [game-development, simulation, determinism, pathfinding]
image: /assets/social/replaying-a-village-raid.png
date: 2026-10-09 13:00:00 -0400
excerpt: >-
  一场 16 秒的突袭，回放不到 10 KB，因为它不是视频，而是你的点击。游戏拿这些点击把战斗模拟重跑一遍，无论用哪个浏览器，结果都必须一模一样，一个比特也不能差。
links:
  - title: 在线游玩
    url: https://coc.teozeng.dev
  - title: 源代码
    url: https://github.com/Sir-Teo/web-coc
styles:
  - /assets/css/web-coc.css
scripts:
  - /assets/js/web-coc.js
words: [web-coc]
---

这里有一座村庄，你有 42 个兵。点一个问号，就在那里下兵。十二个位置里，有一半能拿满三颗星。你能找到一个吗？

<figure class="fig wide" id="coc-raid" style="--reserve: 620px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>同一支军队从余烬堡（Ember Keep）周围的十二个位置下兵。阴影区里不能下兵。曲线表示村庄被摧毁了多少。</figcaption>
</figure>

这座村庄来自 **Crown & Clan**，一款在浏览器里玩的游戏。这十二场突袭里最长的一场打了两分多钟，回放文件大约 23 KB；一场 16 秒的突袭还不到 10 KB。一整场战斗怎么装得下？

我只存了村庄、你点屏幕的记录和每一步模拟走了多久。视频和每个兵沿途的位置都可以省掉，回放时游戏会从头再打一遍。麻烦在于，每个浏览器每次算出来的结果都得一样，每个数的最后一位也不能差。

Crown & Clan 是一款部落冲突类型的游戏，玩法是建设村庄和突袭。它用 TypeScript 和 Phaser 写成，背后没有服务器。本页的每场战斗，都是游戏自己的引擎在 Node 里模拟出来的，用的是项目自己设计的十二个战役村庄。页面播放的是那时存下的位置，只画成简单的形状，没有用游戏美术素材。

## 没有屏幕的模拟 {#a-simulation-with-no-screen}

<figure class="fig">
<div class="arch-scroll" tabindex="0" role="region" aria-label="架构图，可左右滑动">
<svg class="arch" viewBox="0 0 680 262" role="img" aria-label="点击和录下的操作进入 GameModel，它是一个纯 TypeScript 模拟，每秒走 20 步；Phaser 场景和 DOM 写的 HUD 从中读取数据；存档和录像保存在浏览器的存储里。">
<defs>
<marker id="coc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="16" y="30" width="168" height="52" rx="6"/>
<text class="t" x="100" y="48">你的点击</text>
<text class="st" x="100" y="65">下兵、放法术、结束</text>
<rect class="box" x="16" y="104" width="168" height="52" rx="6"/>
<text class="t" x="100" y="122">一份录像</text>
<text class="st" x="100" y="139">重放同样的操作</text>
<rect class="box em" x="234" y="56" width="212" height="76" rx="6"/>
<text class="t" x="340" y="80">GameModel</text>
<text class="st" x="340" y="98">纯 TypeScript，不含 Phaser</text>
<text class="st" x="340" y="114">step(0.05)，每秒二十次</text>
<rect class="box" x="496" y="30" width="168" height="52" rx="6"/>
<text class="t" x="580" y="48">Phaser 场景</text>
<text class="st" x="580" y="65">画出两步之间的画面</text>
<rect class="box" x="496" y="104" width="168" height="52" rx="6"/>
<text class="t" x="580" y="122">HUD</text>
<text class="st" x="580" y="139">纯 DOM，读取模型</text>
<path class="edge-strong" d="M184 56 H209 V84 H232" marker-end="url(#coc-arrow)"/>
<path class="edge-strong" d="M184 130 H209 V104 H232" marker-end="url(#coc-arrow)"/>
<path class="edge-strong" d="M448 84 H471 V56 H494" marker-end="url(#coc-arrow)"/>
<path class="edge-strong" d="M448 104 H471 V130 H494" marker-end="url(#coc-arrow)"/>
<rect class="box" x="16" y="190" width="648" height="52" rx="6"/>
<text class="t" x="340" y="208">存档</text>
<text class="st" x="340" y="225">IndexedDB，另用 localStorage 备份 · 每场突袭只存初始状态、每一步的步长和每个操作</text>
<path class="edge" d="M340 134 V188" marker-end="url(#coc-arrow)"/>
</svg>
</div>
<figcaption>模拟部分从不引入 Phaser，所以同一份代码既能在屏幕上打仗，也能用来看回放、跑测试，或者在 Node 里运行。</figcaption>
</figure>

整个游戏大约有 7 万行 TypeScript，都遵守一条规矩：`GameModel` 绝不能引入 Phaser、场景类或任何渲染数据。引入了 Phaser 的源文件有五十多个，从模拟部分出发，一个也碰不到。

战斗时，Phaser 场景推着 `GameModel` 一小步一小步往前走，每步通常是 0.05 秒，也就是每秒二十步。兵则画在两步之间的过渡位置，所以无论屏幕刷新率是多少，动作都很流畅。模型根本不知道有“帧”这回事。它只是普通的 TypeScript，所以同一个类可以在浏览器里跑实时突袭，在 CI 里检查回放；本页的每张图，也都是一个 Node 脚本调用它生成的。

## 从哪里进攻 {#where-you-attack-from}

在开头那场突袭里，你只选了落点。之后每个兵都按一条简单的规则自己挑目标：野蛮人和弓箭手走向最近的建筑，不管是哪种；巨人不理会别的建筑，直奔最近的防御建筑。所以，巨人先撞上哪些防御，跟在后面的兵能活多久，都由落点决定。

军队始终是同一支：6 个巨人、4 个炸弹人、16 个野蛮人、16 个弓箭手。<a class="act" href="#coc-raid" data-point="3">从东北角进攻</a>，队伍拉成一条长线，一个接一个走进防御火力，最后全军覆没，摧毁率停在 37%，一颗星也没拿到。<a class="act" href="#coc-raid" data-point="5">同一侧再往下一些</a>，六个巨人里有四个活着冲进核心，42 秒拿满三颗星。<a class="act" href="#coc-raid" data-reveal="1">显示全部十二个结果</a>，就会发现好位置旁边往往就是坏位置。星星是这样算的：

```ts
b.stars = Number(b.destruction >= 50)
  + Number(townHallDead)
  + Number(b.destruction === 100);
```

## 穿墙的路线 {#routes-through-walls}

<figure class="fig wide" id="coc-paths" style="--reserve: 480px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>换一种兵，看看哪些墙变红了。游戏里的 <code>findPath</code> 从村庄周围 64 个起点算出路线，把沿途要打穿的墙标成红色。</figcaption>
</figure>

地面部队在 48×48 的格子地图上用 A* 搜索找路，只能走四个方向。建筑挡路，过不去；城墙过得去，但有代价：走一格草地花费 1，穿过一格城墙花费 7。所以，为了避开城墙，兵最多愿意多绕六格，再远就干脆停下来砸墙。每当有建筑或一段城墙倒下，兵都会重新规划路线。

<a class="act" href="#coc-paths" data-troop="giant">巨人</a>只打防御建筑，而余烬堡的防御都围在石墙隔出的小间里，所以 64 个起点里有 20 个会让巨人直接破墙而入。<a class="act" href="#coc-paths" data-troop="barbarian">野蛮人</a>不挑，哪座建筑最近就打哪座。从村庄外缘出发，最近的那座几乎总是不用越过城墙线就能走到。有两次目标是城墙缺口后面的空气炮。不管哪种情况，野蛮人最初的路线都不用破墙。

## 一支军队，十二个村庄 {#one-army-twelve-villages}

<figure class="fig" id="coc-sweep" style="--reserve: 460px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>三支军队都从西侧下兵，在战役十二个村庄里各自的摧毁率。时间带 * 的突袭陷入了僵局：连续 20 秒没有建筑受损，于是手动结束。</figcaption>
</figure>

`GameModel` 不需要屏幕，所以调整十二关战役的难度，只要在 Node 里写一个循环：派测试军队去打每个村庄，再看得分。都从西侧下兵时，新手的小型军队过了第四个村庄就开始吃力，中型地面部队则能一直保持三星，直到第八个村庄。气球兵和飞龙组成的<a class="act" href="#coc-sweep" data-village="8">空军</a>能飞过所有城墙，打前八个村庄和地面部队一样轻松。可是到了专家级关卡，村庄里一有第二座防空火箭，它的成绩就急转直下。

## 每一步都记下来 {#every-step-recorded}

<figure class="fig wide" id="coc-det" style="--reserve: 520px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>同一场突袭，一边每 0.05 秒走一步，一边每 0.1 秒走一步。地图下面是录像里除初始状态以外的全部内容：每个彩色标记是一次点击，每条细线是一步。沿着它拖动，可以看突袭的任意时刻。</figcaption>
</figure>

回到回放。它保存三样东西：初始状态、带时间戳的点击，还有每一步模拟的步长。上面那场 16 秒的突袭有 45 个操作（下兵 44 次，外加突袭结束）、317 步，加起来不到 10 KB。

既然每步通常都是 0.05 秒，为什么还要记步长？因为步长并不总是一样，比如练习教程就靠缩小步长来放慢战斗，而步长一变，打出来的就是另一场仗。上面两张地图用的是同样的点击，步长分别是 0.05 秒和 0.1 秒。跟着第一个巨人看。<a class="act" href="#coc-det" data-unit="42" data-time="2">两秒后</a>，它在两边的位置几乎一样。<a class="act" href="#coc-det" data-unit="42" data-time="10.4">突袭打到三分之二时</a>，它在两边的位置已经差了三格，一边的摧毁率是 40%，另一边是 50%。两场最后都拿了三颗星，可是回放要放的，得是你打过的那一场。

记下步长还算容易，更难的是让每一步在每台机器上都算出同样的数字：

- **不用现成的随机数。**战斗代码从不调用 `Math.random`。哪条规则需要碰运气，就拿固定的战斗种子和一个计数器算哈希，所以每次回放得到的“随机”结果都一样。
- **距离不能因浏览器而异。**算距离时，代码把算式一步步写明，不用 `Math.hypot`，因为标准允许各家浏览器对它的最后几个比特做不同的舍入。这点差别就足以让一发炮弹在 Safari 里比在 Chrome 里晚一个模拟步落地，此后整场突袭就分道扬镳了。还有几处留着这种风险，比如两个兵站在同一个点上时，会用 `Math.sin` 和 `Math.cos` 把他们推开。

这样一来，10 到 25 KB 的记录就能装下一整场战斗。我还可以顺便问一句，沿着城墙往下挪一点再下兵，会怎么样？要试遍这十二个下兵点、画出 64 条路线，或把整套战役打一遍，我只要让模拟循环跑起来，连画面都不用画。

<p class="credit">Crown & Clan 是一个独立的粉丝项目。它的 README 里写着：“部落冲突的素材和商标归 Supercell 所有。”所以这里的图只用简单的形状，不用游戏美术素材。</p>
