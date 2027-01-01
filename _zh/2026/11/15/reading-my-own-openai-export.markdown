---
layout: post
title: "读我自己的 OpenAI 数据"
series: exports
summary: "46 个月的 ChatGPT 和 Codex 记录，能看出我怎么跟模型一起工作。"
tags: [chatgpt, codex, personal-data, data-visualization]
words: [openai]
description: >-
  一份 837 MB 的隐私导出数据，装着四十六个月的 ChatGPT 和 Codex 记录：12,429 个对话，约 8,280 万 token，还有 96.3 小时的机器推理。
image: /assets/social/reading-my-own-openai-export.png
date: 2026-11-15 12:00:00 -0500
excerpt: >-
  OpenAI 存着的关于我的一切，我都下载下来了。46 个月，12,429 个对话，961 个工作区文件，约 8,280 万 token，96.3 小时的思考时间。它先是一个搜索框，后来成了复制粘贴的工作台，最后变成一个在后台干活的帮手，有时一跑就是一个小时。
styles:
  - /assets/css/openai.css
scripts:
  - /assets/js/openai.js
---

我按下 ChatGPT 的导出按钮，等了一周，提了两张工单，才等到说好的下载链接。收件箱里终于来了一个 837 MB 的 zip。打开一看，连我追问这个 zip 去向的客服记录也在里面。

此外还有 125 份对话文件、961 个工作区文件、82 个 Codex 任务和我的 Stripe 账单。我的第一条提示词发于 2023 年 2 月 16 日。此后四十六个月，我在 1,114 天里开了 12,429 个对话，发了 24,278 条提示词。

## 提示词少了，思考多了 {#fewer-prompts-more-thinking}

我什么时候用得最多？数<a class="act" href="#oai-run" data-view="prompts" data-month="2025-02">我的提示词</a>，是 2025 年 2 月。数<a class="act" href="#oai-run" data-view="thinking" data-month="2026-10">模型思考的时长</a>，是 2026 年 10 月。

<figure class="fig wide oai" id="oai-run" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 380px">
<figcaption>一个月一根柱子，有三种数法。上面那一条是推理模型（先想再答的那种）占全部回答的比例。<span class="only-hover">指着某个月就能看，拖过几个月可以求和。</span><span class="only-touch">点一下某个月就能看，拖过几个月可以求和。</span></figcaption>
</figure>

这些月份分成三段。2023 年，我把模型当成会做数学的搜索框。2024 年年中到 2025 年年中，它是一个复制粘贴的工作台：我一天开四十个标签页，往里倒原始代码，跟报错堆栈较劲。到了 2026 年，我几乎不怎么打字了。整个代码仓库或一份 PDF 传上去，再补十个词的指令。推理模型通常几秒就回答，有时却要等上大半个小时。

只数消息的话，我用得最多的时候是在纽约大学的最后一年。<a class="act" href="#oai-run" data-view="prompts" data-range="2024-10,2025-03" data-month="2025-02">2024 年 10 月到 2025 年 3 月</a>，我开了 4,382 个对话，最高峰是 <a class="act" href="#oai-run" data-view="prompts" data-month="2025-02">2025 年 2 月</a>，一个月 1,705 条提示词。

<a class="act" href="#oai-run" data-view="thinking" data-range="2026-09,2026-11" data-month="2026-10">思考时长</a>走的是另一个方向。导出数据从 2025 年 4 月才开始记它。2026 年 10 月，我发的提示词比最高峰少了大约 30%，模型却为它们想了 25.5 个小时。

<a class="act" href="#oai-run" data-view="tokens" data-month="2025-02">Token</a> 是模型读写时用的小块文字，它有两个峰：2025 年 2 月约 710 万，那时我在整份整份地粘贴文件；<a class="act" href="#oai-run" data-view="tokens" data-month="2026-10">2026 年 10 月</a>约 560 万，这时大头已经是模型自己的输出和推理。

## 九座工作的岛 {#nine-islands-of-work}

<figure class="fig wide oai" id="oai-atlas" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 410px">
<figcaption>全部 12,429 个对话，按关键词分成九个主题。椭圆表示一个主题的对话散得有多开，琥珀色的线连起每一年的平均位置。选一个年份或主题看看。</figcaption>
</figure>

沿着各年平均位置之间的连线走，就能看出我当时在忙什么。我按关键词把对话分成九个主题，具体方法写在文末。<a class="act" href="#oai-atlas" data-view="map" data-year="2023" data-cluster="2">2023 年</a>，四分之一的对话是测度论和概率论证明，来自我在纽约的第一个学期。

<a class="act" href="#oai-atlas" data-view="map" data-year="2024" data-cluster="6">2024</a> 和 <a class="act" href="#oai-atlas" data-view="map" data-year="2025" data-cluster="0">2025</a> 年，重心被拉向求职，以及我 MRI 分割毕业论文的深度学习实验。一毕业，医学影像几乎就不见了，<a class="act" href="#oai-atlas" data-view="map" data-year="2026" data-cluster="8">2026 年</a>移向日常生活和求职，市场类话题的占比则从 5.5% 涨到 8.9%。同样的变化也可以<a class="act" href="#oai-atlas" data-view="stream" data-cluster="0">一个季度一个季度地看</a>。

## 四十六个月，六代模型 {#six-generations-in-forty-six-months}

<figure class="fig wide oai" id="oai-models" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 370px">
<figcaption>全部 25,518 条最终回答，按写它的模型是哪一代来分。另一个视图是我用得最多的 16 个模型，以及各自用在什么时候。</figcaption>
</figure>

从记录看，我对模型谈不上忠诚：新一代一发布，旧的通常撑不了多久。<a class="act" href="#oai-models" data-view="share" data-month="2023-06">2023 年 6 月</a>订阅 Plus 的当天，我就从 GPT-3.5 换到了 GPT-4；<a class="act" href="#oai-models" data-view="share" data-month="2024-06">2024 年 6 月</a>，我收到的回答已经 100% 来自 GPT-4o。

推理模型在 <a class="act" href="#oai-models" data-view="share" data-month="2025-02">2025 年 2 月</a>占到每月回答的一半以上，到 <a class="act" href="#oai-models" data-view="share" data-month="2026-05">2026 年 5 月</a>已经超过 99%。看<a class="act" href="#oai-models" data-view="catalog" data-slug="gpt-5-6-thinking">用得最多的 16 个模型</a>：2026 年的几个思考模型大多在一天之内完成交接，而 <a class="act" href="#oai-models" data-view="catalog" data-slug="gpt-4o">GPT-4o</a> 的使用时间几乎和之后一年里发布的所有模型都有重叠。

## 一轮 76 分钟的回答里有什么 {#inside-a-76-minute-turn}

<figure class="fig wide oai" id="oai-thinking" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 400px">
<figcaption>最长的几轮里挑出六轮，一条记录一格：蓝色是模型在想，琥珀色是进度说明，黑色是最后的回答。选一轮可以放大看。另一个视图是每个模型和思考强度要花多久，用对数刻度。</figcaption>
</figure>

聊天窗口里的一条回复，在导出文件里可能占几十条记录。每段推理、每次进度更新、每次搜索调用，连同最后的回答，都各自占一条，叫作节点。我<a class="act" href="#oai-thinking" data-view="xray" data-xray="0">最长的一轮</a>跑了 76 分钟；<a class="act" href="#oai-thinking" data-view="xray" data-xray="1">最忙的一轮</a>一连记了 187 条，才把报告写出来。

有时候，你能看到的回答几乎只是一张收条。在一次 <a class="act" href="#oai-thinking" data-view="xray" data-xray="5">36 分钟的扑克求解器任务</a>里，模型在内部推理里写了 7,741 个词，最后只用 25 个词，就把做好的幻灯片交给我。你还可以比较不同<a class="act" href="#oai-thinking" data-view="models" data-model="gpt-6-pro">模型</a>和<a class="act" href="#oai-thinking" data-view="effort" data-effort="extended">思考强度</a>要花多长时间。

## 大多数对话一问一答就结束 {#most-chats-end-after-one-answer}

<figure class="fig wide oai" id="oai-trees" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 380px">
<figcaption>五个我反复回头改的对话，画成树。多出一个分支，要么是我重写了提示词，要么是我让模型重答了一次。另一个视图是有多少对话走到每一轮。</figcaption>
</figure>

我有六成对话只有一问一答，但过了第 3 轮的，往往会一直聊下去。只有 <a class="act" href="#oai-trees" data-view="survival" data-k="2">39.8% 走到第二轮</a>；而走到<a class="act" href="#oai-trees" data-view="survival" data-k="6">第 6 轮</a>的，有 69.0% 会继续到第 7 轮。

如果前几轮就跑偏了，我很少跟模型争，而是退回去重写提示词。我有 1,641 个对话分过叉，其中七成的分支是在改我自己的那条消息。结果什么形状都有：有的是 <a class="act" href="#oai-trees" data-view="trees" data-tree="0">23 片叶子的代数推导</a>，有的<a class="act" href="#oai-trees" data-view="trees" data-tree="1">炸开 21 条分支</a>，都是同一条开头的提示词，我改了一遍又一遍。

## 我们的文风怎么变了 {#how-our-prose-drifted}

<figure class="fig wide oai" id="oai-drift" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 390px">
<figcaption>模型的写法和我的写法，一个季度一个季度地变。虚线的部分背后不到 300 条消息。可以切换两边，也可以从四张小图里选一张细看。</figcaption>
</figure>

我挑了些一看就会想到 ChatGPT 的说法，数了数它们在十六个季度里各出现了多少次。从 2023 到 2026 年，经典的 <a class="act" href="#oai-drift" data-side="assistant" data-metric="aiIsms">GPT 腔</a>（“delve”“crucial”“tapestry”）和<a class="act" href="#oai-drift" data-side="assistant" data-metric="syco">讨好式开场白</a>（“Certainly!”“Great question”）都降到了原来的十分之一左右。<a class="act" href="#oai-drift" data-side="assistant" data-metric="emDashes">破折号</a>则到 2025 年底猛增到 65 倍，2026 年又回落了一半。

切到<a class="act" href="#oai-drift" data-side="user" data-metric="terse">我的提示词</a>，人这一边的变化一样大。模型能直接读附带的仓库和文件以后，<a class="act" href="#oai-drift" data-side="user" data-metric="paste">500 词以上的粘贴</a>和<a class="act" href="#oai-drift" data-side="user" data-metric="polite">客气话</a>都渐渐少了，只在 2026 年的大部分时间里回升过一些，取而代之的是十个词以内的短指令。

## 每天两个高峰，2.04 GB 文件 {#two-daily-peaks-and-204-gb-of-files}

<figure class="fig wide oai" id="oai-rhythm" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 490px">
<figcaption>四年里一天一格，下面是选中那一天每个钟点的提示词。另外两个视图，一个是钟面和星期，一个是文件、网站和仓库。</figcaption>
</figure>

从 2023 年初算起，有 81.5% 的日子我都打开过 ChatGPT。最多的一天发了 <a class="act" href="#oai-rhythm" data-view="calendar" data-year="2025" data-day="2025-02-25">122 条提示词</a>，2026 年还有过<a class="act" href="#oai-rhythm" data-view="calendar" data-year="2026" data-day="2026-11-13">连续 252 天</a>不间断的纪录。这和我[深夜刷多邻国的习惯]({{ site.baseurl }}/zh{% post_url 2026-11-09-reading-my-own-duolingo-export %})不同：<a class="act" href="#oai-rhythm" data-view="clock" data-hour="15">24 小时钟面</a>上有两个高峰，一个在下午 3 点，我正在工作，另一个在晚上 11 点。

<a class="act" href="#oai-rhythm" data-view="world">这些文件</a>解释了我的提示词为什么变得这么短：961 个里有 958 个是 2026 这一年上传或生成的。一共 2.04 GB，包括 248 个 PDF、285 张 PNG 和 JPEG 图片、64 份 Office 文件、37 个 ZIP 压缩包和 25 个视频，剩下的大多是文本。整份记录里还有 6,830 轮网页搜索、1,690 次附带 GitHub 仓库，以及 82 个 Codex 任务，其中 70 个来自 2025 年。

## 花钱重读旧对话 {#paying-to-re-read-old-turns}

<figure class="fig wide oai" id="oai-arbitrage" data-src="{{ '/assets/data/openai/overview.json' | relative_url }}" style="--reserve: 380px">
<figcaption>模型每一轮要读多少，按我的对话取平均。一句一句地追问，看它每次都从头读起。另一个视图是我付的 $784.47，对照同样的用量按 API 价格要花的约 $1,100。</figcaption>
</figure>

我每追问一句，模型就把整段对话从头再读一遍。我从每条回答往回追，估算这样一共要读多少，没有算 OpenAI 可能走的捷径。4,860 万输入 token 里，大约有 3,400 万，也就是七成，是在重读旧对话。到<a class="act" href="#oai-arbitrage" data-view="context" data-k="10">第 10 轮</a>，一个对话总共读进去的，是只问一句的 49 倍。

全部约 8,280 万 token 按当月的 API 价格算，要花<a class="act" href="#oai-arbitrage" data-view="arbitrage" data-month="2026-10">大约 $1,100</a>，而我付给 OpenAI 的是 $784.47。差价里有一部分来自 <a class="act" href="#oai-arbitrage" data-view="arbitrage" data-month="2026-06">2026 年 6 月免费的一个月 Pro</a>，还有一部分来自 <a class="act" href="#oai-arbitrage" data-view="arbitrage" data-month="2026-11">2026 年秋天</a>密集跑推理的一周。

把自己四年来写过的话摊开，最有意思的是看看哪些东西消失了。最先省掉的是样板代码，接着我把反复调试的活也交了出去。到最后，我发过去的就是整个代码仓库，再加一句话。

<details class="oai-methods" markdown="1">
<summary>数据、定义，以及没有放进来的内容</summary>

数据来自 2026 年 11 月 13 日生成的 OpenAI 隐私导出文件（`OpenAI-export.zip`，837.3 MB）。`_tools/openai-demo/build_data.py` 读取 `conversations-*.json`（125 个分片）、`library_files.json`、`codex.json` 和 `Financial/*.csv`，写出 `assets/data/openai/overview.json`。邮箱、街道地址、电话号码、IP、账号 ID 和对话原文都不会写进公开的文件。公开的内容包括：每天的提示词数（时间向下取整到半小时）、图里画出的十一个对话标题，以及每个套餐的日期、金额和账单所在州。

时间戳从 UTC 换算成 `America/New_York`。24 小时钟面上的多邻国曲线，统计的是 2026 年 9 月 9 日到 11 月 9 日的 88 个西班牙语学习路径步骤，多邻国的记录里只有这些带有可用的钟点。

“提示词”统计用户的 `text` 和 `multimodal_text` 消息（`24,278`）。“最终回答”统计 `channel: "commentary"` 以外的非空模型消息（`25,518`），中途的进度说明则用 `commentary`（`3,837`）。

“token 和 API 价值估算”（`~82.8M` token，不带缓存的上限 `~$1,102`）由字符数（`chars / 3.8`）和计时的推理时长（`35 tok/s`）推算：沿着 `mapping` 里每个回答的 `parent` 链往上走，不考虑服务器端的提示词缓存和上下文截断。

九个主题用的是手写的关键词表，一个关键词都没命中的对话归入“日常生活与旅行”。主题的位置由两部分混合而成：手工布局占 78%，主题与会话共现矩阵的前两个特征向量占 22%，然后再推开，避免重叠。对话在主题内部的偏移来自用词的哈希值，所以那里的距离没有多少含义。椭圆画在每个主题对话位置的 $$1.85\sigma$$ 处。

[汇总数据（JSON）]({{ '/assets/data/openai/overview.json' | relative_url }})

</details>
