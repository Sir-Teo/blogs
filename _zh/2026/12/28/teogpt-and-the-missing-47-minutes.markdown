---
layout: post
title: "TeoGPT 把我的 47 分钟给了谁？"
summary: "我拿自己写的东西微调了两个模型。一个模型把没吃上午饭的锅甩给了电子表格。"
description: >-
  我拿自己写的 5,668 条样本微调了两个模型。拖动进度条看一个笑话怎么变，再追踪 209 个请求在十个存档里的变化，盲选你喜欢的版本。
tags: [TeoGPT, 微调, Fireworks, 语言模型, GLM, Inkling, 个人数据, LoRA]
excerpt: >-
  为了选一家吃午饭的店，我花了 47 分钟做表格。训练到一半，TeoGPT 说这 47 分钟是表格自己想了半天。
date: 2026-12-28 21:50:00 -0500
series: exports
image: /assets/social/teogpt-and-the-missing-47-minutes.png
styles:
  - /assets/css/quiet.css
  - /assets/css/teogpt.css
  - /assets/css/teogpt-duel.css
scripts:
  - /assets/js/teogpt-scenes.js
  - /assets/js/teogpt.js
  - /assets/js/teogpt-duel.js
---

我给语言模型编了个故事。午饭有两家店可选，我花了 47 分钟做了张电子表格。两家店都在下午两点打烊。到了 2:03，我终于选好了。

表格里漏了一列，时间。

我想教两个模型学我写东西，给这个实验起名叫 **TeoGPT**。一共收到了 4,184 条回复，我老是翻回来看这一条。把 GLM 从第 **130** 步拖到第 **183** 步。现在是谁花了 47 分钟？

<figure class="fig wide quiet tg" id="tg-lunch" data-no-zh>
  <div class="tg-mount"></div>
  <figcaption>同一个虚构故事，两个模型各有五个训练存档。数字是已完成的更新步数。切到 Inkling，看看这 47 分钟还会不会换主人。</figcaption>
</figure>

到第 224 步，花时间做表格的又变回了我。可中间有一稿，我的表格做得好好的，磨蹭了半天的是表格自己。我更喜欢这个笑话。要是写邮件解释为什么没按时交差，我可不敢这么改。

## 哪些东西可以打分 {#a-test}

我之前[读过自己从 OpenAI 导出的数据]({{ site.baseurl }}/zh{% post_url 2026-11-15-reading-my-own-openai-export %})。这回，我把自己写的消息、文章和其他文字整理成了 5,668 条训练样本。只给一些要点，模型能猜到我当初用了哪些词吗？

两个模型都比原来猜得准了。我还想知道，让它们自己写会怎样。于是我编了 30 个情境，加上几条方便核对的要求，比如保留一个数字、避开一个词。

从**四项全过**切到**措辞相同**。每个点的位置固定，你可以一路追着同一个请求看。

<figure class="fig wide quiet tg" id="tg-grid" data-no-zh>
  <div class="tg-mount"></div>
  <figcaption>每个小方阵里都是同样的 209 个请求，彩色的点符合所选条件。两次训练存档的时间不同。点一下任意一个点，看看它在各个存档里的表现。</figcaption>
</figure>

209 个请求里，有 **178 个**的十条回复都通过了四项检查。可在任意一次训练里，找不出一个请求能让模型连续五次写出一模一样的答案。

拿这四项检查去看那顿午饭就没辙了。哪怕盯着“47”看一整天，也看不出是谁花了这段时间。

## 怎么写才算一本正经 {#a-straight-face}

我让模型给一篇谈志向的随笔写开头。我的纸飞机飞了 11 厘米。我手一松，卷尺掉了下去，飞得比飞机还远。我叮嘱它写得一本正经。

选一稿，看看是谁写的。接着试试那个赔罪的蛋糕。

<figure class="fig wide quiet tg" id="tg-duel" data-no-zh>
  <div class="tg-mount"></div>
  <figcaption>四个虚构的写作任务，共二十对草稿。每对用同一份要求，按两个模型各自存档的先后顺序配对。你的选择只留在当前标签页里。</figcaption>
</figure>

我说“keep a straight face”，本意是叮嘱它注意语气。十篇纸飞机随笔无一例外，都把“straight face”写进了正文。有一篇干脆让这两个词单独成句。

我就留这一稿。

<details class="methods" markdown="1">
<summary>训练方法和图里的点</summary>

我在 [Fireworks](https://docs.fireworks.ai/fine-tuning/training-api/free-training) 上用秩为 8 的 LoRA 微调 GLM 5.3 Flash 和 Inkling 2 Small，只调整一小组权重，把训练样本过了一遍。另留了 371 条做验证，175 条留在本地。两边都跑完的那一组用了洗牌种子 0。预测我的答案时，每字节平均需要的比特数，GLM 从 0.823 降到了 0.404，Inkling 从 0.737 降到了 0.381。五类任务等权，同一任务里的各个来源组也等权。只跑完一组，还不足以分出胜负。

图里的回复取自中途存档。Inkling 用洗牌种子 0，GLM 用 17。后者提前结束了。后来又用种子 42 跑了一次，在采样前就停了。这些例子只记录当时拿到的回复。训练、样本顺序和随机采样都可能影响措辞。

每种情境、排版、采样方法和指定采样种子的组合，只取第一次采样，并且要在十个存档里都拿到回复才画进图里。多个请求会用到同一情境。四项检查分别看是否只有一行非空文字、有没有保留指定数字和原词、有没有避开禁用词。比较措辞前，我去掉首尾空白，做了 Unicode 规范化。“贴近原稿”要求去掉指定短语和数字后，两边各有至少 90% 的内容能按原顺序对上。英文按单词和数字计，中文逐字计，字母和数字也逐个计。

午饭故事和盲选里的四道题另算，都是开放式写作。这页收录了对虚构题目的 50 条回复和[图中各点的匿名数据]({{ '/assets/js/teogpt-scenes.js' | relative_url }})。训练用的个人原文没有放上来。
</details>
