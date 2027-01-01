---
layout: post
title: "用代码渲染二十二小时的数学视频"
description: >-
  explainer-videos 用 Python 做出了 24 部数学、物理、机器学习和市场题材的长片：
  配音决定节奏，还有一个扫描器专门找冷场。
summary: "改一句旁白，Python 就会重新安排动画的时间。那换一种语言呢？"
image: /assets/social/rendering-twenty-two-hours-of-math-from-code.png
date: 2026-10-18 08:00:00 -0400
tags: [manim, python, animation, text-to-speech, math]
excerpt: >-
  24 部长片，讲数学、物理和机器学习，全程没有用过视频剪辑软件。画面的节奏由旁白决定，所以换一种语言不用重新剪辑；还有一个像素扫描器盯着全部二十二小时，专找冷场。
links:
  - title: 频道
    url: https://www.youtube.com/@teozeng3999
  - title: 源码
    url: https://github.com/Sir-Teo/explainer-videos
styles:
  - /assets/css/explainer-videos.css
scripts:
  - /assets/js/explainer-videos.js
words: [explainer-videos]
---

同一幕，英文版长 144.8 秒，中文版长 151.3 秒。两版里每段动画的时长都一样。差别全在停顿里。<a class="act" href="#ev-score" data-race="2">让两版赛跑</a>，看看哪一版等得更久。

<figure class="fig wide" id="ev-score" style="--reserve: 940px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>场景 <code>Contraction</code>，按成片的时间在你的浏览器里重新画出来。蓝色是作画：57 段动画，两种语言都是 58.6 秒。琥珀色是等待：25 段停顿，其中 16 段随语音伸缩，另外 9 段是固定的短停顿。沿着两条时间带拖动，可以看任何一刻。</figcaption>
</figure>

我用 **explainer-videos** 制作长片，题材是数学、物理、机器学习和市场。目前做了 24 部，英文版共 16.4 小时，另有 5.6 小时的中文版。其中 13 部放在[我的 YouTube 频道](https://www.youtube.com/@teozeng3999)上，从[纳维–斯托克斯方程](https://youtu.be/ULc5slvLoew)到[大语言模型的工作原理](https://youtu.be/o0ENWGEVJm0)都有。

Git 里只存源码，不存视频。每一帧画面、每个公式、每段模拟和字幕都由 Python 配合 [Manim Community](https://www.manim.community/) 生成，旁白在本地合成。改一句旁白，再构建一次，时间就对上了。

## 配音就是时钟 {#the-voice-is-the-clock}

场景代码里不写死旁白的时间。旁白文本里带着 `<bookmark mark='...'/>` 标签。`VoiceoverScene` 在合成语音之前去掉这些标签，并记下标签后面那个词开始的时刻：

```py
with self.voiceover(
    "<bookmark mark='a'/> To solve cosine of x equals x, just iterate ... "
    "<bookmark mark='b'/> On the graph, bounce between the curve and the diagonal ..."
) as vo:
    self.play(FadeIn(head[0]), Create(ax), Create(dg), FadeIn(dl))
    vo.wait_until("a")
    self.play(Create(cg), FadeIn(cl))
    vo.wait_until("b")
    self.play(Create(web), run_time=4.0, rate_func=linear)
```

对比一下<a class="act" href="#ev-score" data-beat="1" data-lang="en">英文版的蛛网图</a>和<a class="act" href="#ev-score" data-beat="1" data-lang="zh">中文版的渲染</a>。每次 `self.play()` 画的时间都一样，每次 `vo.wait_until()` 都在等配音。中文版就这样沿用了原来的场景代码，不用再剪一遍。在<a class="act" href="#ev-score" data-race="2">证明</a>那一段，中文配音多用了 6.5 秒；到了<a class="act" href="#ev-score" data-race="4">牛顿法</a>，反而是中文先讲完。

## 一部影片就是一个包 {#a-film-is-a-package}

<figure class="fig" id="ev-arch">
<div class="arch-scroll" tabindex="0" role="region" aria-label="架构图，可横向滚动">
<svg class="arch" viewBox="0 0 680 272" role="img" aria-label="架构：compute.py 写出模拟检查点；sNN_*.py 定义 VoiceoverScene 类，使用语义颜色；tts.py 经过 513 条规则的 IPA 词典，合成带单词时间戳的 WAV 并缓存。manim render 并行渲染各个场景，每个进程有独立的 TeX 缓存。tools/build.py 把音频统一成 ALAC，做两遍响度归一，嵌入字幕和章节，再把母版交给 dead_air.py 和 contact_sheet.py。">
<defs>
<marker id="ev-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="16" y="16" width="202" height="54" rx="6"/>
<text class="t" x="117" y="34">compute.py</text>
<text class="st" x="117" y="51">NumPy · SciPy · mpmath → .npz</text>
<rect class="box" x="239" y="16" width="202" height="54" rx="6"/>
<text class="t" x="340" y="34">sNN_*.py + style.py</text>
<text class="st" x="340" y="51">VoiceoverScene · 222 个 C.* 颜色</text>
<rect class="box" x="462" y="16" width="202" height="54" rx="6"/>
<text class="t" x="563" y="34">tts.py + narration_zh.json</text>
<text class="st" x="563" y="51">Kokoro、Qwen3-TTS · 513 条 IPA</text>
<path class="edge-strong" d="M117 72 V100" marker-end="url(#ev-arrow)"/>
<path class="edge-strong" d="M340 72 V100" marker-end="url(#ev-arrow)"/>
<path class="edge-strong" d="M563 72 V100" marker-end="url(#ev-arrow)"/>
<rect class="box em" x="16" y="102" width="648" height="56" rx="6"/>
<text class="t" x="340" y="120">manim render（多个场景并行，最长的先开始）</text>
<text class="st" x="340" y="138">每个进程独立的 TeX 目录 · 400 个 SVG 的 LRU 缓存 · 每个场景最多缓存 2,000 个片段</text>
<path class="edge-strong" d="M340 160 V188" marker-end="url(#ev-arrow)"/>
<text class="el" x="350" y="178" style="text-anchor:start">.mp4 + .wav + .narration.json + .srt</text>
<rect class="box" x="16" y="190" width="396" height="56" rx="6"/>
<text class="t" x="214" y="208">tools/build.py</text>
<text class="st" x="214" y="226">音轨检查 · ALAC 补齐 · 两遍 EBU R128 响度归一 · 章节</text>
<rect class="box" x="434" y="190" width="230" height="56" rx="6"/>
<text class="t" x="549" y="208">dead_air.py · contact_sheet.py</text>
<text class="st" x="549" y="226">320×180 像素扫描，对比 #0E1117</text>
<path class="edge-strong" d="M414 218 H432" marker-end="url(#ev-arrow)"/>
</svg>
</div>
<figcaption>每部视频放在 <code>videos/&lt;series&gt;/&lt;name&gt;/</code> 里，由数值检查点、场景脚本和缓存好的合成语音编译成一个带章节的母版。</figcaption>
</figure>

每部影片单独放在一个文件夹里。`compute.py` 提前跑完数值模拟，结果和旁白存在一起，每个场景另有一个 Python 文件。

我第一次并行渲染一部长达一小时的影片时，碰到了两个问题。几个进程同时读写同一批 LaTeX 文件，画面上逐帧变化的数字又把 Manim 的 SVG 缓存撑到了 6 GB 以上。

现在 `tools/build.py` 给每个进程分配独立的 TeX 目录，缓存最多留 400 项。最长的场景先开工，免得其他场景都渲染完了，大家还得等它。

## 24 部影片，一帧一帧看 {#twenty-four-films-frame-by-frame}

<figure class="fig wide" id="ev-atlas" style="--reserve: 1090px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>仓库里全部 24 部已完成的影片（英文版 16.4 小时，另有 5.6 小时《从头搭建分析学》的中文母版）。每条色带是一部影片，从左到右是时间，每一竖条是那一刻画面从上到下的颜色。<span class="only-hover">点击或拖动</span><span class="only-touch">点按或拖动</span>色带，可以看到八张采样画面里最近的一张和它的字幕，还有那一刻屏幕上画了多少内容。</figcaption>
</figure>

上面每条色带都把一整部影片压成了 300 条细细的色条，还没播放就能看出它的结构。可以找找《纳维–斯托克斯》里 <a class="act" href="#ev-atlas" data-film="navier_stokes" data-sample="5">Re = 40 时圆柱后面蓝橙两色的尾流</a>，[《黎曼猜想》](https://youtu.be/1vG6NoYvbN4)里<a class="act" href="#ev-atlas" data-film="riemann" data-sample="5">六次剩余符号的彩虹箭头</a>，或者《大语言模型的工作原理》里 <a class="act" href="#ev-atlas" data-film="llm" data-sample="2">GPT-2 的橙色注意力矩阵</a>。

## 一个概念一种颜色，一个词一条规则 {#one-color-per-concept-one-rule-per-word}

<figure class="fig wide" id="ev-palette" style="--reserve: 1340px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>点一种颜色，看它代表什么，也可以切换到发音。一共有 222 种起了名字的颜色，在 705 个 Python 文件里用了 11,085 次；发音规则有 513 条，在全部旁白里触发了 2,808 次。图里列出每组最常用的颜色，以及一部分规则。</figcaption>
</figure>

场景代码很少直接写十六进制颜色。反复出现的概念，在 `explainer/style.py` 里有自己的名字，于是整个系列里它始终是同一种颜色。比如在《从头搭建分析学》里，<a class="act" href="#ev-palette" data-mode="palette" data-group="Analysis, Built" data-token="EPS">容差带一直是金色（`C.EPS`）</a>，<a class="act" href="#ev-palette" data-mode="palette" data-group="Analysis, Built" data-token="HOLE">洞一直是珊瑚色（`C.HOLE`）</a>；在机器学习影片里，<a class="act" href="#ev-palette" data-mode="palette" data-group="Language Models & RL" data-token="QUERY">查询、键、值和注意力</a>也各有固定的颜色。

发音也是同样的办法。一份有 513 条规则的发音表把音标交给 Kokoro 的英文配音，这样 <a class="act" href="#ev-palette" data-mode="lexicon" data-rule="Poisson">`Poisson`</a>（泊松）不会读成“poison”（毒药），微分 <a class="act" href="#ev-palette" data-mode="lexicon" data-rule="dy">`dy`</a> 不会读成“die”（死），<a class="act" href="#ev-palette" data-mode="lexicon" data-rule="F = m a">`F = m a`</a> 里的 m 和 a 也还是两个字母，不会连成人名“Emma”。

## 揪出冷场 {#hunting-dead-air}

<figure class="fig wide" id="ev-qa" style="--reserve: 770px" data-src="{{ '/assets/data/explainer-videos-demo.json' | relative_url }}">
<figcaption>四个场景，毛病都一样：<code>vo.wait_until()</code> 本该写在绘图调用后面，却写在了前面。实线是在修复后的渲染上实测的：每秒取两帧，缩到 <code>320×180</code>，数出和 <code>#0E1117</code> 不同的像素。虚线和“修复前”的画面是根据旧代码和书签时间还原的，没有重新渲染。</figcaption>
</figure>

二十二小时的 4K 画面，用眼睛查一遍就要二十二小时。`tools/dead_air.py` 用 `ffmpeg` 把每份渲染结果从头读到尾，每秒取四帧，缩到 320×180，量出每一帧有多少像素和深色背景不同。只要连续 1.5 秒以上、亮起的像素都不到 0.30%，就会标记出来。在《从头搭建分析学》第 3 部里，它抓到了某一节开头 3.5 秒的空白画面。

原因通常只是一行代码放错了位置：`vo.wait_until()` 应该跟在 `self.play()` 之后，却写到了它前面。结果绘图要等好几句话之后的书签，屏幕就一直几乎空着。《从头搭建 AI》后面几部还在制作，也犯过同样的错。旧代码里，<a class="act" href="#ev-qa" data-case="balance">一个光秃秃的标题停了 12.4 秒，才开始回放路由器负载</a>；<a class="act" href="#ev-qa" data-case="width">两行标签停了 14.5 秒，才出现缩放规则卡片</a>；<a class="act" href="#ev-qa" data-case="steering">一个标题停了 8.0 秒，才出现思维链示意图</a>。

这样的空档更难抓。在还原出来的画面里，光是文字就占了屏幕的 0.56% 到 1.55%，足以通过 0.30% 这条线。这条规则抓全空的画面很灵，抓几乎全空的就不行了。《从头搭建分析学》和《从头搭建 AI》两个系列已完成的 11 部影片一共 6.1 小时，用更粗的办法扫一遍关键帧，仍能找到 165 秒内容稀少的画面。

现在我检查成片，先看扫描器标出的那几秒。最让我不放心的，还是那些只多了几行字就能躲过检查的空档。
