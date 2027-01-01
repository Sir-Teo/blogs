---
layout: post
title: "TeoGPT 能接上我的话吗？"
summary: "猜猜我的下一个字是什么，再看看用我的文字训练过的两个模型猜得怎么样。"
description: >-
  我用自己写的 5,668 条文字训练了两个语言模型，它们预测我的本事大约翻了一倍。先玩一局同样的猜字游戏，再看一个笑话怎样在训练中途换了主角。
tags: [TeoGPT, 微调, Fireworks, GLM, Inkling, 个人数据, LoRA, 每字节比特数, 语言模型]
excerpt: >-
  这里有几条要点，还有一段话的开头。后面我写了什么？我训练了两个语言模型来回答这个问题。它们的成绩大约翻了一倍，可我还是说不准，它们写得像不像我。
date: 2026-12-28 21:50:00 -0500
series: exports
image: /assets/social/teogpt-and-the-missing-47-minutes.png
math: true
links:
  - title: 技术报告（英文 PDF）
    url: /blogs/assets/data/teogpt/teogpt-report.pdf
  - title: 数据与核查脚本
    url: /blogs/assets/data/teogpt/teogpt-checks.zip
styles:
  - /assets/css/quiet.css
  - /assets/css/teogpt-play.css
  - /assets/css/teogpt-report.css
  - /assets/css/teogpt-duel.css
scripts:
  - /assets/js/teogpt-scenes.js
  - /assets/js/teogpt-play.js
  - /assets/js/teogpt-report.js
  - /assets/js/teogpt-duel.js
---

下面是这个博客里一段话的要点，还有这段话本身，只是少了结尾。后面我写了什么？

<figure class="fig wide quiet tp" id="tp-guess" data-no-zh data-src="{{ '/assets/data/teogpt/' | relative_url }}">
  <div class="tp-body"></div>
  <figcaption>标点不用猜。算分时，假定你每次都把 90% 的把握押在第一个字上。模型 GLM 的分数算的是整段，你只猜了结尾，所以就当是场友谊赛。</figcaption>
</figure>

我拿来考 **TeoGPT** 的就是这道题。TeoGPT 是我给两个语言模型起的名字，它们都用我自己的文字训练过。模型拿到要点和前面的每一个字，再给接下来的字标上概率。我写的越不让它意外，它的分数就越好。

意外程度用比特来算。一个比特，相当于问对一个“是或不是”的问题。训练之前，GLM 要问 118 个这样的问题，才能猜出上面第一段话。训练之后，只要 61 个。

我留了 371 条答案没有用来训练。在这些答案上，两个模型的意外程度都降了大约一半。看来它们学会了预测我。那它们学会像我那样写了吗？我原以为这是同一个问题。

## 我主要在发消息 {#corpus}

我找出了自己写的 6,214 条文字：消息、给 AI 助手的请求、随笔、邮件，还有这个博客的文章。一个叫 Terra 的 AI 把每一条提炼成简短的要点。这样，每条样本说的都是：要点是这些，我写出来的是这样。训练用了其中 5,668 条。

<figure class="fig wide quiet tp" id="tp-diet" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>全部训练样本，从左到右一列列排开。深蓝是最大的那一组消息，浅蓝是其他消息。私人文字不公开，所以能点开看的 24 条都来自已发表的文章。</figcaption>
</figure>

原来我写得最多的是消息。切换到<a class="act" href="#tp-diet" data-go='"bytes"'>篇幅</a>，博客的份量就回来了。

## 意外少了一半 {#before-after}

下面每个点都是我发表过的一条文字：一段话、一条图注、一个按钮标签，或者一条翻译。落在灰线下方，说明训练有用。点一个，读读原文。

<figure class="fig wide quiet tp" id="tp-points" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>没有用来训练的 212 条公开答案。蓝点变得更好猜，橙点更难猜了。另外 159 条答案是私人的，只计入平均分。</figcaption>
</figure>

212 条里，有 209 条两个模型都有进步。GLM 没猜好的那一条，是<a class="act" href="#tp-points" data-go='{"model":"glm","worse":true}'>一条讲噪声的图注</a>，只差了一点点。

要点也帮了忙。够长、能检查的答案有 350 条，其中 75 条里有连续六个词在提示词里已经出现过。去掉这些，两个模型的差距几乎不变，但这说明这个游戏比凭空猜我要容易。你玩的时候大概也发现了。

大部分进步几乎是一下子来的。拖动滑块，停在你会喊停的地方。

<figure class="fig wide quiet tp" id="tp-early" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>用 371 条答案里的前 128 条测得。小点是实测值，中间用直线相连。小时数包含在免费共享服务上排队和评分的时间，所以不能说明哪个模型更快。</figcaption>
</figure>

一共 709 次更新，到第 36 次，GLM 已经取得了全部进步的 77%。为了剩下的那些，我又等了 <a class="act" href="#tp-early" data-go='{"at":36,"by":"hour"}'>33 个小时</a>。

## 那 47 分钟是谁花掉的？ {#drafts}

预测我是一回事，我还想看看模型自己会写出什么。于是我编了一些故事，在训练途中的五个时间点，各让它们写一稿。

其中一个故事里，我花 47 分钟做了一张表格，用来在两家午餐店里选一家。两家都是两点关门。2:03，我选出了赢家。我忘了给时间留一列。

点**下一稿**，看看活儿是谁干的。

<figure class="fig wide quiet tp" id="tp-words" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>同一个请求，训练途中的五稿。留下的词会滑到新位置，新词变蓝，去掉的词变橙后消失。GLM 的这些稿子来自第二次训练，那一次中途停了。没有训练的模型和训练完的模型，我都没有存稿。</figcaption>
</figure>

有那么一稿，我做的表格好好的，花了半天的却是*表格自己*。到第 224 次更新，做表格的又变回了我。我更喜欢写错的那一版。不过，如果是一封解释误了截止日期的邮件，我可不想要这样的改动。

也试试<a class="act" href="#tp-words" data-go='{"story":"flight","model":"inkling","at":4}'>纸飞机</a>。我要它“板着脸”，说的是语气。十稿全都把这张脸写进了故事里。

## 我的检查没发现 {#stability}

这些稿子，我其实设了检查。我编了 30 个情境，要求都是程序能查的：只写一行，保留某个数字和一句原话，避开一个词。有 209 个请求，我能从头到尾跟完十次存档。

<figure class="fig wide quiet tp" id="tp-checks" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>每个小格子里都是同样的 209 个请求，位置也相同。上面的数字是有颜色的点数。Inkling 的稿子来自跑完的那次训练，GLM 的来自中途停掉的那次。</figcaption>
</figure>

其中 178 个每次都通过了。再切换到<a class="act" href="#tp-checks" data-go='"same"'>措辞没变</a>。措辞一直在变，两个模型都没有哪个请求能五次写得一字不差。

而且，我的检查在午餐那件事上一点用也没有。我可以盯着“47”看一整天，也看不出是谁花掉的。

## 试试让 GLM 赢 {#inference}

GLM 进步更大。Inkling 起点领先，终点也领先，只多一点点。多多少，要看你算什么，所以我把权重交给你。

<figure class="fig wide quiet tp" id="tp-weights" data-no-zh>
  <div class="tp-body"></div>
  <figcaption>每个滑块决定一类文字算多少。右边是只看这一类时的差距，单位是比特/字节。我用的是各占五分之一。</figcaption>
</figure>

看最后成绩，怎么调都不行。看进步幅度，<a class="act" href="#tp-weights" data-go='"gain"'>GLM 几乎样样都赢</a>。

不过，差距的大小别太当真。各占五分之一时，将近一半的差距来自三封邮件，加起来才 182 字节。我本来还计划跑三组对照，结果只跑完一组。再来一次，名次也许就反过来了。

## 我还不知道的事 {#availability}

上面这些都没有说明 TeoGPT 写得像不像我。有一项研究能看出这两件事可以差多远。[Liu、Diddee 和 Ippolito](https://aclanthology.org/2024.inlg-main.34.pdf#page=4) 用十位作者的文字训练模型，文字量分两档。两档模型预测作者的本事差不多。可让分类器去认它们写的东西出自哪位作者，一档认对了 44%，另一档认对了 88%。

要在这里弄清楚，我得再用另一位作者的文字训练一次，然后请不知情的读者来分辨。我还没做。

眼下，我有两个模型，它们对我的意外只剩从前的一半。偶尔，它们当中还有一个能让我意外。

<details class="methods tr-report" id="corpus-record" markdown="1">
<summary>样本怎么来的，怎么划分的</summary>

我把 6,214 条写作样本和简短的写作要点配对。样本包括我发出的消息、请求、随笔、邮件和发表的作品。博客任务还涉及翻译、图注和界面标签。对于私人材料，Terra 从去标识化的答案中提炼要点，也参与评分。生成要点时引入的错误可能在复核时被遗漏。

同一来源、同一段对话或相互关联的草稿都留在同一组，整组划分。**5,668 条训练样本里，4,103 条来自同一个消息组**。训练、验证、测试集各有 591、52、56 组。175 条测试样本仅用于离线查重，没有参与训练或评分。

<figure id="tr-mix" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>换个统计单位，各类任务的占比怎样变化？</b>每一列中色带的宽度代表各类任务在该列的占比。训练集和验证集里的记录各不相同。色带连接的是相同的任务类别，不能用来追踪单条样本。</figcaption>
</figure>

**提示词给出了多少原文？** 我把一个英文单词或一个汉字算作一个单位，忽略数字和标点，查找连续六个单位相同的片段。在够长的 350 条答案中，75 条与自己的提示词重合，15 条与训练材料重合，2 条同时命中。与提示词重合的 75 条中，73 条是已发表的段落。排除这 88 条后，最终差值从 −0.0235 变为 −0.0246 BPB。事后筛查留下 44 组共 262 条答案，仍可能包含更短的线索。

<details class="tr-inspect tr-audit" data-no-zh data-check="overlap"><summary>比较六种文本重合标准</summary><div class="tr-graphic"></div></details>

</details>

<details class="methods tr-report" id="recipe" markdown="1">
<summary>训练配置和算分方法</summary>

我在 Fireworks 上用[低秩适配](https://openreview.net/forum?id=nZeVKeeFYf9)做监督微调。洗牌种子为 0 时，客户端按相同顺序向两个模型提交相同的样本。训练损失除答案外还包含模板位置，GLM 有两个，Inkling 有四个。比较时我去掉了这些标记。

<div class="tr-protocol"><span>LoRA <b>秩 8 · α 32</b></span><span>训练计划 <b>1 轮 · 709 次更新</b></span><span>批大小 <b>每批 8 条 · 最后一批 4 条</b></span><span>上下文 <b>4,096 个 token</b></span><span>AdamW <b>β = (0.9, 0.95) · ε = 10⁻¹²</b></span><span>学习率 <b>固定为 10⁻⁴</b></span><span>权重衰减 <b>0.01</b></span><span>学习率预热 / 梯度裁剪 <b>均未启用</b></span></div>

给定提示词 $$x_i$$ 和占 $$B_i$$ 个 UTF-8 字节的参考答案 $$y_i$$，我在提供正确前文的条件下逐个给 token 打分。字节提供了共同的计量单位。每个模型只对[一种分词结果](https://aclanthology.org/2021.emnlp-main.161/)评分，其他能拼出相同原文的 token 序列不计入概率。

<div class="math-display" data-tex="s_i(\theta) = -\frac{1}{B_i}\sum_{t=1}^{|y_i|} \log_2 p_\theta(y_{it}\mid x_i,y_{i,&lt;t})."></div>

<figure id="tr-training" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>训练过程。</b>图 A 按各自的分词方式计算最近 25 步的均值，适合观察同一模型内部的变化。图 B 连接验证集前 128 条答案的实测结果。两个模型都在第 0、36 和 709 步做了评估。</figcaption>
</figure>

在这个固定子集上，**709 步中的第 36 步**，GLM 的 BPB 降幅已达到其最终降幅的 77.0%，Inkling 达到 78.8%。这 128 条答案来自 18 个来源组。子集里每条答案的权重相同，因此曲线终点与完整验证结果有差别。

### 训练配置与损失掩码

**输入。** 我用了 Fireworks Training Cookbook 2026.12.18.1 和 SDK 1.2.49。每条样本都按系统、用户、助手的顺序组织成一轮对话。两个原生分词器都能处理全部样本，无须拼接或截断。GLM 和 Inkling 最长的训练序列分别有 630 和 637 个 token。GLM 渲染时去掉了一条答案开头的空格，我保留了这条训练样本。验证集的 371 条答案全部精确对齐。

**目标函数。** 我把预测标签向左移一个 token，屏蔽提示词。每条样本里，参与监督的每个位置权重为 $$1/m_i$$，其中 $$m_i$$ 是答案和参与监督的模板标记的 token 总数。用 $$\mathcal B$$ 表示一个批次，$$M_i$$ 表示样本中参与监督的位置，记录的损失为

<div class="math-display" data-tex="\mathcal L_{\mathcal B}=-\frac{1}{|\mathcal B|}\sum_{i\in\mathcal B}\frac{1}{m_i}\sum_{t\in M_i}\ln p_\theta(z_{it}\mid z_{i,&lt;t})."></div>

<figure id="tr-mask" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>损失权重如何分配。</b>每条样本的总权重是 1，答案越短，模板标记的权重就越大。条形图表示目标函数中各位置的权重。实际损失的比例还取决于各位置的预测概率。</figcaption>
</figure>

GLM 在答案前后还要预测推理结束标记和下一轮用户标记。Inkling 要预测两个开头标记和两个结尾标记。计算 BPB 时，我用渲染后的序列核对移位后的 token ID，只取答案本身的对数概率，以双精度求和。

**适配器。** 我请求为注意力层、前馈层和输出投影新建秩为 8、α = 32 的 LoRA 适配器。服务端没有提供实际适配的模块清单、初始化种子、随机失活率、运算精度或 GPU 配置。分词器没有锁定具体版本。[训练配置]({{ '/assets/data/teogpt/training.json' | relative_url }})列出了模型和分词器名称、模板标记、客户端版本及评估结果。

</details>

<details class="methods tr-report" id="inference-record" markdown="1">
<summary>完整结果，以及能信到什么程度</summary>

<figure id="tr-effects" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>配对验证结果。</b>空心点代表基础模型，实心点代表训练结束时的检查点。每字节比特数（BPB）越低，预测越准。计算总体结果时，各类任务等权，同一任务内各个来源组也等权。</figcaption>
</figure>

我先在各来源组内对答案的 BPB 取平均，再在各任务内对来源组取平均，最后对五类任务等权取平均。配对差值 $$\Delta=S_{\mathrm{Inkling}}-S_{\mathrm{GLM}}$$ 从 −0.0863 缩小到 −0.0234 BPB。GLM 的损失下降了 0.4191 BPB，Inkling 下降了 0.3562。最后五类任务中，Inkling 的损失都更低。

<figure id="tr-uncertainty" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>验证样本如何影响结果。</b>阴影覆盖 10,000 次配对自助重采样结果中间的 95%。图 B 保持预测不变，只调整权重。红色方块表示主要估计值。</figcaption>
</figure>

我在每类任务内有放回地抽取来源组，每次都用同一批组比较两个模型训练前后的结果。最终差值的 95% 百分位区间为 **[−0.0298, −0.0174] BPB**。逐一去掉任意一个来源组，估计值介于 −0.0250 和 −0.0216 之间。52 个组中有 40 个只有一条答案。两种检验都无法衡量重复训练的波动。

验证答案共 60,496 字节，三封邮件只占 182 字节。邮件这类任务权重为五分之一，却贡献了**最终差距的 47.4%**。去掉邮件，其余四类任务等权时差值为 −0.0154 BPB。如果所有字节等权，差值为 −0.0182 BPB，其中 92.9% 来自博客材料。

<details class="tr-inspect tr-audit" data-no-zh data-check="weights"><summary>查看各类任务对最终差值的贡献</summary><div class="tr-graphic"></div></details>

**重复实验的局限。** 实验方案要求跑完三组配对训练，差值的正负号也要保持一致。我用随机种子打乱样本顺序。只有在洗牌种子为 0 时，两个模型才都完成了训练。GLM 用种子 17 训练到第 281 步就停了。后来我又用种子 42 训练，到第 27 步就停了，当时还没开始采样。两个模型的排名还没有定论。

</details>

<details class="methods tr-report" id="stability-record" markdown="1">
<summary>我怎样检查这些稿子</summary>

我在每次训练中选取五个中间检查点来完成虚构的写作任务。Inkling 的洗牌种子为 0，GLM 为 17。4,184 条返回记录中，4,114 条来自结构化任务，70 条来自开放式任务，其中一条为空。基础模型和最终检查点都没有参与采样。

30 个情境、两种格式和四种解码策略组合成每个检查点的 240 个请求。计划首次采样 2,400 次，实际收到 2,323 条。在十个检查点上，有 209 个请求的情境、格式、解码策略和指定种子都能一一对应。“配对的首次采样”一图使用这 2,090 条回复。请求有先后顺序，因此不同策略的覆盖率也不同。

<figure id="tr-stability" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>配对的首次采样。</b>各图纵轴范围不同。图 B 将每条回复与该请求最早的回复进行比较，先做 Unicode NFC 规范化并去掉首尾空白。图 C 衡量回复和写作要点的重合程度。</figcaption>
</figure>

**209 个请求中有 178 个在十个检查点都通过了四项检查**。回复必须只有一行，保留指定数字和原封不动的短语，还要避开一个禁用词。只写数字和短语也能过关。从首次到末次保存，Inkling 的通过数从 206 降至 197，GLM 从 208 降至 205。

统一大小写、去掉指定数字和短语后，我用最长公共子序列的长度除以剩余两段文字中较长者的长度。英文按单词和连续数字计，中文按单个汉字、字母和数字计。事后选定 90% 为近似复述阈值。从首次到末次，Inkling 的复述数从 25 变为 45，GLM 从 28 变为 19，中间都有波动。洗牌顺序和保存时间的差异限制了跨模型比较。

<details class="tr-inspect tr-audit" data-no-zh data-check="thresholds"><summary>检验复述阈值和首次采样缺失的影响</summary><div class="tr-graphic"></div></details>

<details class="tr-inspect" id="examples" data-no-zh><summary>查看五项开放式任务的 50 条回复及批注</summary><div id="tr-examples"></div></details>

### 重复采样带来的变化 {#variation}

在同一检查点再采样，措辞会有多大变化？结构化任务后续的 1,791 次采样都来自 GLM。30 个情境中有 21 个（英文 10 个，中文 11 个）包含两种格式、三种随机解码策略、三次采样和五个检查点的全部组合。共 1,890 条回复，其中 550 条也用于“配对的首次采样”一图。

每次请求生成一条回复，上限 512 个 token。温度与 top-p 的组合分别为低温（0.4，0.95）、核采样（0.8，0.95）和全分布（0.8，1.0）。“配对的首次采样”一图包含贪心解码。重复采样分析将其排除。

我合并连续空白，保留标点和指定短语，把每条回复里连续三个字符的片段组成集合，计算 Jaccard 距离 $$1-\lvert A\cap B\rvert/\lvert A\cup B\rvert$$。对每一对检查点，把指定种子相同的三对跨检查点距离取平均，再减去两个检查点内部共六对距离的均值。先对格式取平均，再对同一体裁内的情境取平均，最后在每种语言内对五种体裁等权取平均。

<figure id="tr-variation" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>换一个检查点，措辞的差异多出多少？</b>每个格子在同一种解码策略、同一种语言下比较 GLM 的两个检查点。在差值视图中，正值表示跨检查点的变化大于同一检查点内的变化。多次比较会用到相同的回复，因此这些结果在统计上相互依赖。</figcaption>
</figure>

**60 个差值中有 58 个为正。** 低温采样的平均差值在英文（0.055）和中文（0.071）中均最大。部分体裁仅由一个情境代表。指定同一种子也不能确保服务端随机过程相同，因此这些差值无法单独识别训练的因果效应。

</details>

<details class="methods tr-report" id="history" markdown="1">
<summary>运行记录、版本和参考文献</summary>

**训练安排。** PyTorch 2.16.0 用洗牌种子加从 0 开始的轮次编号做无放回随机排列。我关闭了按长度分组，保留最后一批的四条样本，只用一个渲染进程。每批进行一次前向和反向传播，紧接着更新一次 AdamW。最多有四个批次同时在途。全部运行都使用 Fireworks 的免费无服务器训练服务。

<figure id="tr-history-plot" class="fig wide tr-fig" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>训练进度和已保存的检查点。</b>每次从启动训练程序开始计时，包括初始评分、等待、更新、评估和保存。点表示保存完成。计时终点为训练程序最后一次记录事件的时间。不能据此比较 GPU 速度。</figcaption>
</figure>

**保存规则。** 定时保存的间隔取 30 分钟和预计训练时长的二十分之一中较大的值。训练前和最后一次更新后各评估一次完整验证集，另在保存前评估固定的 128 条答案。每次保存会产生一条训练记录和一条推理记录。最终检查点由训练日程决定，与验证得分无关。

**中断。** 早期的启动试验和一次分配失败都没有产生更新。GLM 种子 17 的最后一条记录显示，第 281 步的监测已完成 128 条中的 56 条，运行随后过期。我在第一次保存前叫停了单独补做的种子 42 实验。相应的两次 Inkling 训练均未启动。观测到的训练过程中，从未触发连续 30 分钟无进展的停止条件。

[逐步日志]({{ '/assets/data/teogpt/updates.csv' | relative_url }})涵盖全部 1,726 次有记录的更新，包含批量大小、耗时秒数、学习率、损失、梯度范数和保存时间。[运行记录]({{ '/assets/data/teogpt/training.json' | relative_url }})分别列出完整评估和子集监测结果。
<details class="tr-inspect tr-log" data-no-zh data-src="{{ '/assets/data/teogpt/updates.csv' | relative_url }}"><summary>按模型、洗牌种子与步数查看全部 1,726 次更新</summary><div class="tr-graphic"></div></details>

### 复现记录 {#record}

**样本筛选。** 在 7,196 条私人候选样本中，6,549 条获得最高评级。隐私和格式检查删去 165 条，空泛或复述输入的样本删去 527 条，完全重复的删去 24 条，消息重叠的删去 281 条，近似重复的删去 30 条。余下 5,522 条和 692 条已发表的样本合并。这些筛选偏向规整的文字，可能抹去部分写作习惯。

<div class="tr-record"><div class="tr-label">模型与渲染器标识</div><table class="tr-tbl"><thead><tr><th scope="col">设置</th><th scope="col">GLM 5.3 Flash</th><th scope="col">Inkling 2 Small</th></tr></thead><tbody><tr><th scope="row">Fireworks 模型</th><td>glm-5p3-flash</td><td>inkling-2-small</td></tr><tr><th scope="row">分词器</th><td>zai-org/GLM-5.3-Flash</td><td>thinkingmachines/Inkling-2-Small</td></tr><tr><th scope="row">渲染器</th><td>glm53_flash</td><td>inkling2</td></tr><tr><th scope="row">上下文中的推理强度</th><td>Max</td><td>0.9</td></tr><tr><th scope="row">移位后输入位置数</th><td>510,324</td><td>620,979</td></tr><tr><th scope="row">第 0 步原生损失</th><td>2.36039</td><td>3.15374</td></tr><tr><th scope="row">第 709 步原生损失</th><td>0.91919</td><td>0.67745</td></tr></tbody></table></div>

两项原生损失均为整个验证集上含模板标记的平均交叉熵。因分词和监督位置不同，不宜据此给模型排名。输入位置数按完整训练一轮计算。

<div class="tr-record"><div class="tr-label">检查点清单 · 已记录的更新步数</div><table class="tr-tbl"><thead><tr><th scope="col">模型 · 种子</th><th scope="col">保存步数</th><th scope="col">最终保存</th></tr></thead><tbody><tr><th scope="row">GLM · 0</th><td>36, 76, 120, 166, 212, 252, 304, 358, 410, 462, 516, 540, 580, 622, 662, 706, 709</td><td>是</td></tr><tr><th scope="row">Inkling · 0</th><td>36, 80, 140, 214, 275, 359, 460, 709</td><td>是</td></tr><tr><th scope="row">GLM · 17</th><td>36, 79, 130, 183, 224</td><td>否</td></tr><tr><th scope="row">GLM · 42</th><td>—</td><td>否</td></tr></tbody></table></div>

**顺序核对。** 我用各个洗牌种子重放了 CPU 采样器，也计入加载器最初的一次随机抽取。全部批次的样本数和序列长度汇总值都与预测一致。这些核对无法确定服务端处理每个样本的内部顺序。

**客户端环境。** 训练程序 <span class="tr-code">training.recipes.sft_loop</span> 使用 CPython 3.12.11、PyTorch 2.16.0、Transformers 5.13.0、tokenizers 0.22.2 和 NumPy 2.5.5。完成标准包括 709 步更新、保存最终检查点、完整的起止评分以及有限的验证损失。方案在先导试验后于本地确定。只有第一组配对训练满足这些条件。

**数字相同，意思变了。** 在另一项开放式任务中，作者花了 47 分钟做一张表格来决定午餐吃什么。第 183 步，GLM 写道：“My spreadsheet needed 47 minutes to pick between two lunch places.” 这次是表格花了 47 分钟作决定。到了第 224 步，又变回作者做表格花了 47 分钟。

给定要点和正确前文，模型预测原文的能力有了提高。[Liu 等人对十位作者的研究](https://aclanthology.org/2024.inlg-main.34.pdf#page=4)发现，两种训练数据量下，验证困惑度很接近（12.68 和 12.72），但分类器从生成文本辨认作者的准确率分别为 44% 和 88%。要检验文风，我会增加[另一位作者的可比语料作为对照](https://aclanthology.org/2020.lrec-1.299/)，再请读者在盲测中辨认陌生题材的作者。

[数据与核查脚本]({{ '/assets/data/teogpt/teogpt-checks.zip' | relative_url }})、[结果汇总]({{ '/assets/data/teogpt/report.json' | relative_url }})和[绘图代码](https://github.com/Sir-Teo/blogs/blob/main/assets/js/teogpt-report.js)可供核对图表。重做自助重采样或评分需要未公开的记录。[样本数据]({{ '/assets/data/teogpt/examples.json' | relative_url }})包含已发表的文字以及模型对虚构场景的回复。私人原稿、私人提示词和模型权重均未公开。

<div class="tr-refs" markdown="1">
**参考文献选录**

1. King 与 Cook（2020）。[Evaluating approaches to personalizing language models](https://aclanthology.org/2020.lrec-1.299/)。LREC。
2. Cao 与 Rimell（2021）。[You should evaluate your language model on marginal likelihood over tokenisations](https://aclanthology.org/2021.emnlp-main.161/)。EMNLP。
3. Hu 等（2022）。[LoRA: Low-Rank Adaptation of Large Language Models](https://openreview.net/forum?id=nZeVKeeFYf9)。ICLR。
4. Liu、Diddee 与 Ippolito（2024）。[Customizing large language model generation style using parameter-efficient finetuning](https://aclanthology.org/2024.inlg-main.34/)。INLG。
</div>

</details>
