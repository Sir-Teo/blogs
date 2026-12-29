---
layout: post
title: "TeoGPT：用一位作者的文字微调语言模型"
kicker: "技术报告   /   自然语言处理"
deck: "配对评估模型还原原文的能力，追踪回复在训练过程中的变化"
summary: "两次 LoRA 微调都让预测损失降了约一半。模型写出来的文字有什么变化？"
description: >-
  在同一位作者的文字上，GLM 和 Inkling 的验证损失分别下降了 50.9% 和 48.3%。八张图展示任务权重、生成结果的稳定性和训练细节。
tags: [TeoGPT, 微调, Fireworks, GLM, Inkling, 个人数据, LoRA, 每字节比特数]
excerpt: >-
  这项研究只涉及一位作者，涵盖 5,668 条训练样本、371 条验证答案和 4,184 条模型生成的回复。进步更大的模型，最终损失仍然更高。
date: 2026-12-28 21:50:00 -0500
series: exports
image: /assets/social/teogpt-and-the-missing-47-minutes.png
article_class: tr-report
math: true
styles:
  - /assets/css/teogpt-report.css
  - /assets/css/teogpt-duel.css
scripts:
  - /assets/js/teogpt-scenes.js
  - /assets/js/teogpt-report.js
  - /assets/js/teogpt-duel.js
---

<div class="tr-resources"><a href="{{ '/assets/data/teogpt/teogpt-report.pdf' | relative_url }}">下载英文版 PDF</a><a href="{{ '/assets/data/teogpt/report.json' | relative_url }}">图表数据</a><a href="#recipe">训练细节</a><a href="#availability">数据与代码</a></div>

<p class="tr-abstract"><strong>摘要</strong> 给定写作要点，模型能多准确地还原一位作者的原文？微调能让它进步多少？我用 5,668 条中英文样本分别训练了秩为 8 的适配器，再用同样的 371 条答案评估两个模型。各类任务等权时，GLM 5.3 Flash 的预测损失下降了 50.9%，Inkling 2 Small 下降了 48.3%。最终，Inkling 的损失仍比 GLM 低，每字节相差 0.0234 比特。只有一组配对训练全部完成。我还单独分析了模型生成的 4,184 条回复。模型能稳定地满足字面要求，措辞却有很大变化。两项评估都无法证明读者能认出作者。</p>

<figure class="fig wide tr-fig" id="tr-effects" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>配对验证结果。</b>空心点代表基础模型，实心点代表训练结束时的检查点。每字节比特数（BPB）越低，预测越准。计算总体结果时，各类任务等权，同一任务内各个来源组也等权。</figcaption>
</figure>

## 1. 语料与数据划分 {#corpus}

语料共 6,214 条样本，都出自同一位作者。我把自己发出的消息、提出的请求、博客素材、随笔和已发送的邮件整理成样本，每条都由写作要点和答案配对组成。对于私人材料，我先给原文做去标识化处理，再让 Terra 从中提炼要点。Terra 还帮我给每对要点和答案打分。两个环节都用同一个模型，前一步犯的错就可能在后一步保留下来。

我把来源相同、出自同一段对话或草稿相互关联的样本连起来。只要能连成一组，就全部划入同一个数据集。光是一个消息组就贡献了 **4,103 条训练样本**。最后，训练集有 591 组，验证集有 52 组，离线测试集有 56 组。175 条测试样本保留在线下，整理数据时用于查重，没有参与训练或评分。

<figure class="fig wide tr-fig" id="tr-mix" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>换个统计单位，各类任务的占比怎样变化？</b>每一列中色带的宽度代表各类任务在该列的占比。训练集和验证集里的记录各不相同。色带连接的是相同的任务类别，不能用来追踪单条样本。</figcaption>
</figure>

**答案和提示词有多少重合？** 验证集中有 350 条答案够长，可以检查。其中 75 条能在各自的提示词里找到连续六个单位完全相同的片段，15 条能在训练数据的某个字段里找到这样的片段。没有一条验证答案与训练答案完全相同，但有一条完整地出现在一条更长的训练答案里。这种设计衡量的是模型拿到措辞线索后还原原文的能力。

## 2. 优化与测量 {#optimization}

我在 Fireworks 上用[低秩适配](https://arxiv.org/abs/2106.09685)做监督微调。训练样本打乱后，两个模型按相同顺序读到完全相同的样本。计算训练损失时，先在每条样本内部对助手回复各个位置的损失取平均。其中还包括额外的模板位置，GLM 有两个，Inkling 有四个。下文的评估排除了模板 token 和停止 token。

<div class="tr-protocol"><span>LoRA <b>秩 8 · α 32</b></span><span>训练计划 <b>1 轮 · 709 次更新</b></span><span>批大小 <b>每批 8 条 · 最后一批 4 条</b></span><span>上下文 <b>4,096 个 token</b></span><span>AdamW <b>β = (0.9, 0.95) · ε = 10⁻¹²</b></span><span>学习率 <b>固定为 10⁻⁴</b></span><span>权重衰减 <b>0.01</b></span><span>学习率预热 / 梯度裁剪 <b>均未启用</b></span></div>

给定提示词 $$x_i$$，参考答案 $$y_i$$ 用 UTF-8 编码后占 $$B_i$$ 个字节。我逐个给原文中的 token 打分，每次都把前面正确的 token 提供给模型。用字节数作分母，两个模型的分数就有了可比的单位。各模型仍按[各自的标准分词方式](https://aclanthology.org/2021.emnlp-main.161/)把原文切成 token。

<div class="math-display" data-tex="s_i(\theta) = -\frac{1}{B_i}\sum_{t=1}^{|y_i|} \log_2 p_\theta(y_{it}\mid x_i,y_{i,&lt;t})."></div>

<figure class="fig wide tr-fig" id="tr-training" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>训练过程。</b>上图每个点取最近 25 次优化器更新的平均值，含当前这一次。下图用线连起验证集前 128 条答案上的实测结果。两个模型只有第 0、36 和 709 步的评估时点重合。</figcaption>
</figure>

在这个固定子集上，**709 步中的第 36 步**，GLM 的 BPB 降幅已达到其最终降幅的 77.0%，Inkling 达到 78.8%。这 128 条答案来自 18 个来源组。子集里每条答案的权重相同，因此曲线终点与图 1 的完整验证结果有差别。

## 3. 配对推断与敏感性分析 {#inference}

我先在每个来源组内对各条答案的 BPB 取平均，再在每类任务内对各组取平均，最后对五类任务取平均。配对差值定义为 $$\Delta=S_{\mathrm{Inkling}}-S_{\mathrm{GLM}}$$。训练一轮后，差值从最初的 −0.0863 缩小到 −0.0234。GLM 的损失降低了 0.4191 BPB，Inkling 降低了 0.3562 BPB。Inkling 起初的领先幅度够大，到最后五类任务的损失依然都更低。

<figure class="fig wide tr-fig" id="tr-uncertainty" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>本次训练结果下的不确定性与敏感性分析。</b>直方图汇总了以来源组为单位的 10,000 次配对重采样。阴影从第 2.5 百分位数延伸到第 97.5 百分位数。下图比较了给验证集赋予不同权重后的结果。初始或最终差值为负，表示 Inkling 的损失更低。降幅之差为负，表示 GLM 进步更多。</figcaption>
</figure>

我在每类任务内有放回地抽取来源组。每次抽到的同一批组，同时用于两个模型训练前后的比较。最终差值的 95% 区间为 **[−0.0298, −0.0174] BPB**。每次去掉一个来源组，得到的估计值介于 −0.0250 和 −0.0216 之间。两种分析都没有衡量更换训练种子带来的不确定性。

三封邮件的答案加起来只有 182 个字节，在主要指标里却占五分之一的权重。两模型的**差距有 47.4% 来自邮件**。去掉邮件，给其余四类任务相同的权重，差值为 −0.0154 BPB。

**重复实验的局限。** 实验方案要求跑完三组配对训练，差值的正负号也要保持一致。我用随机种子打乱样本顺序。只有在洗牌种子为 0 时，两个模型才都完成了训练。GLM 用种子 17 训练到第 281 步就停了。后来我又用种子 42 训练，到第 27 步就停了，当时还没开始采样。两个模型的排名还没有定论。

## 4. 生成回复的稳定性 {#stability}

我用训练中途保存的检查点研究模型生成的回复。Inkling 用的是洗牌种子 0，GLM 用的是洗牌种子 17。我给它们的写作任务都是虚构的。共收到 4,184 条回复，其中 4,114 条来自结构化任务，70 条来自开放式任务。基础模型和最终检查点都没有参与生成。

我设计了 30 个中英文情境，把整段叙述和分条列举两种格式分别与四种解码策略组合起来。按情境、格式、策略和请求时指定的种子配对，首次采样共有 240 种条件。我保留了在十个检查点上都收到回复的 209 种条件。这样选出的 2,090 条回复是全部记录的一部分。

<figure class="fig wide tr-fig" id="tr-stability" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>用三个指标看同一批请求。</b>横轴是优化器更新步数，各图的纵轴范围不同。判断措辞是否完全相同时，我把每条答案与同一次训练中这个请求最早收到的答案比较。“近似复述”是一个探索性指标，衡量回复与写作要点的重合程度。</figcaption>
</figure>

**209 种条件中有 178 种**，每次收到的回复都通过了全部四项检查。回复必须只有一行，保留指定数字和一字不差的指定短语，还要避开一个禁用词。只写数字和短语也能过关。两次训练中，都找不到一种条件能让模型在五个检查点上给出措辞完全相同的回复。

统一 Unicode 字符形式和大小写、去掉指定数字和短语后，我找出回复和写作要点的最长公共子序列，用它的长度除以较长序列的长度。英文按单词和数字计，中文逐字计，字母和数字也逐个计。我看过早期回复后才把近似复述的阈值定为 90%。Inkling 的近似复述从 25 条增至 45 条，GLM 从 28 条降至 19 条。两次训练打乱样本的顺序不同，保存检查点的时间也不同，加上采样本身的随机波动，模型间的差异很难解释。

<details class="tr-inspect" data-no-zh><summary>查看五项开放式任务中记录的 50 条回复</summary><div id="tr-examples"></div></details>

## 5. 重复采样带来的变化 {#variation}

在同一个检查点再采样一次，措辞会有同样大的变化吗？在 GLM 的记录里，我找到了 21 个数据齐全的情境。每个情境都有两种格式、三种随机解码策略、三次采样和五个检查点的全部组合。共计 1,890 条回复，其中一部分也用在了上一节的分析里。

请求中的温度和 top-p 分别设为低温（0.4，0.95）、核采样（0.8，0.95）和全分布（0.8，1.0）。图 5 的第四种策略为贪心解码。结构化任务中，首次采样以外的 1,791 条回复都来自 GLM，因此只有这个模型能估计同一检查点内的变异。

我从每条回复里取出所有长度为三个字符的连续片段，组成一个集合，再用 Jaccard 距离 $$1-\lvert A\cap B\rvert/\lvert A\cup B\rvert$$ 比较两个集合。对每一对检查点，我先把请求中指定相同种子的采样结果配成对，算出跨检查点的距离。再分别计算两个检查点各自内部的采样距离，取两者的均值，从跨检查点的距离里减去这个均值。我对两种格式取平均，在每种语言内给五种体裁相同的权重。

<figure class="fig wide tr-fig" id="tr-variation" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>换一个检查点，措辞的差异多出多少？</b>每个格子在同一种解码策略、同一种语言下比较 GLM 的两个检查点。正值表示跨检查点的变化大于同一检查点内的变化。多次比较会用到相同的回复，因此这些结果在统计上相互依赖。</figcaption>
</figure>

**60 个差值里有 58 个为正。** 低温采样（Cool）的平均差值最大，英文为 0.055，中文为 0.071。在请求里指定相同的种子，无法保证服务端的随机过程完全相同。这个差值描述了实际收到的草稿之间的差异，无法单独识别训练的因果效应。

## 6. 结果解读与可复现性 {#availability}

**语义核查。** 在一道虚构的午餐选择题中，作者花了 47 分钟做了一张表格。GLM 在第 183 步写道：“My spreadsheet needed 47 minutes to pick between two lunch places.” 这次是表格花了 47 分钟作决定。到了第 224 步，又变回作者做表格花了 47 分钟。只检查数字，就看不出动作的主体变了。

训练一轮后，两个模型还原原文的能力都有提高。这一进步有多少来自学会做任务、熟悉题材或学到作者的风格，仍然分不清。要把实验做得更严谨，可以找另一位作者，配一套可比的训练语料作对照，再用没见过的题材做盲测，请读者辨认作者。

随报告一同公开的有[测量结果汇总]({{ '/assets/data/teogpt/report.json' | relative_url }})、[匿名化的实验条件记录和部分虚构任务的回复]({{ '/assets/js/teogpt-scenes.js' | relative_url }})以及[绘图代码](https://github.com/Sir-Teo/blogs/blob/main/assets/js/teogpt-report.js)。这些材料可供核对图表。写作原稿、从中提炼的提示词和模型权重均未公开。

<div class="tr-refs" markdown="1">
**参考文献选录**

1. King 与 Cook（2020）。[Evaluating approaches to personalizing language models](https://aclanthology.org/2020.lrec-1.299/)。LREC。
2. Cao 与 Rimell（2021）。[You should evaluate your language model on marginal likelihood over tokenisations](https://aclanthology.org/2021.emnlp-main.161/)。EMNLP。
3. Hu 等（2022）。[LoRA, low-rank adaptation of large language models](https://arxiv.org/abs/2106.09685)。ICLR。
4. Liu、Diddee 与 Ippolito（2024）。[Customizing large language model generation style using parameter-efficient finetuning](https://aclanthology.org/2024.inlg-main.34/)。INLG。
</div>
## A. 训练配置与损失掩码 {#recipe}

**输入。** 我用了 Fireworks Training Cookbook 2026.12.18.1 和 SDK 1.2.49。每条样本都按系统、用户、助手的顺序组织成一轮对话。两个原生分词器都能处理全部样本，无须拼接或截断。GLM 和 Inkling 最长的训练序列分别有 630 和 637 个 token。GLM 渲染时去掉了一条答案开头的空格，我保留了这条训练样本。验证集的 371 条答案全部精确对齐。

**目标函数。** 我把预测标签向左移一个 token，屏蔽提示词。每条样本里，参与监督的每个位置权重为 $$1/m_i$$，其中 $$m_i$$ 是答案和参与监督的模板标记的 token 总数。用 $$\mathcal B$$ 表示一个批次，$$M_i$$ 表示样本中参与监督的位置，记录的损失为

<div class="math-display" data-tex="\mathcal L_{\mathcal B}=-\frac{1}{|\mathcal B|}\sum_{i\in\mathcal B}\frac{1}{m_i}\sum_{t\in M_i}\ln p_\theta(z_{it}\mid z_{i,&lt;t})."></div>

<figure class="fig wide tr-fig" id="tr-mask" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>损失权重如何分配。</b>每条样本的总权重是 1，答案越短，模板标记的权重就越大。条形图表示目标函数中各位置的权重。实际损失的比例还取决于各位置的预测概率。</figcaption>
</figure>

GLM 在答案前后还要预测推理结束标记和下一轮用户标记。Inkling 要预测两个开头标记和两个结尾标记。计算 BPB 时，我用渲染后的序列核对移位后的 token ID，只取答案本身的对数概率，以双精度求和。

**适配器。** 我请求为注意力层、前馈层和输出投影新建秩为 8、α = 32 的 LoRA 适配器。服务端没有提供实际适配的模块清单、初始化种子、随机失活率、运算精度或 GPU 配置。分词器没有锁定具体版本。[训练配置]({{ '/assets/data/teogpt/training.json' | relative_url }})列出了模型和分词器名称、模板标记、客户端版本及评估结果。

## B. 运行与检查点记录 {#history}

**训练安排。** PyTorch 2.16.0 用洗牌种子加从 0 开始的轮次编号做无放回随机排列。我关闭了按长度分组，保留最后一批的四条样本，只用一个渲染进程。每批进行一次前向和反向传播，紧接着更新一次 AdamW。最多有四个批次同时在途。全部运行都使用 Fireworks 的免费无服务器训练服务。

<figure class="fig wide tr-fig" id="tr-history-plot" data-no-zh data-src="{{ '/assets/data/teogpt/report.json' | relative_url }}">
  <div class="tr-graphic"></div>
  <figcaption><b>训练进度和已保存的检查点。</b>每次从启动训练程序开始计时，包括初始评分、等待、更新、评估和保存。点表示保存完成。计时终点为训练程序最后一次记录事件的时间。不能据此比较 GPU 速度。</figcaption>
</figure>

**保存规则。** 定时保存的间隔取 30 分钟和预计训练时长的二十分之一中较大的值。训练前和最后一次更新后各评估一次完整验证集，另在保存前评估固定的 128 条答案。每次保存会产生一条训练记录和一条推理记录。最终检查点由训练日程决定，与验证得分无关。

**中断。** 早期的启动试验和一次分配失败都没有产生更新。GLM 种子 17 在第 281 步的监测中评完 56 条就失去联系，随后运行过期。我在第一次保存前叫停了单独补做的种子 42 实验。相应的两次 Inkling 训练均未启动。观测到的训练过程中，从未触发连续 30 分钟无进展的停止条件。

[逐步日志]({{ '/assets/data/teogpt/updates.csv' | relative_url }})涵盖全部 1,726 次有记录的更新，包含批量大小、耗时秒数、学习率、损失、梯度范数和保存时间。[运行记录]({{ '/assets/data/teogpt/training.json' | relative_url }})分别列出完整评估和子集监测结果。
<details class="tr-inspect tr-log" data-no-zh data-src="{{ '/assets/data/teogpt/updates.csv' | relative_url }}"><summary>按模型、洗牌种子与步数查看全部 1,726 次更新</summary><div class="tr-graphic"></div></details>

## C. 复现记录 {#record}

**样本筛选。** 在 7,196 条私人候选样本中，6,549 条获得最高评级。隐私和格式检查删去 165 条，空泛或复述输入的样本删去 527 条，完全重复的删去 24 条，消息重叠的删去 281 条，近似重复的删去 30 条。余下 5,522 条和 692 条已发表的样本合并。这些筛选偏向规整的文字，可能抹去部分写作习惯。

<div class="tr-record"><div class="tr-label">模型与渲染器标识</div><table class="tr-tbl"><thead><tr><th scope="col">设置</th><th scope="col">GLM 5.3 Flash</th><th scope="col">Inkling 2 Small</th></tr></thead><tbody><tr><th scope="row">Fireworks 模型</th><td>glm-5p3-flash</td><td>inkling-2-small</td></tr><tr><th scope="row">分词器</th><td>zai-org/GLM-5.3-Flash</td><td>thinkingmachines/Inkling-2-Small</td></tr><tr><th scope="row">渲染器</th><td>glm53_flash</td><td>inkling2</td></tr><tr><th scope="row">上下文中的推理强度</th><td>Max</td><td>0.9</td></tr><tr><th scope="row">移位后输入位置数</th><td>510,324</td><td>620,979</td></tr><tr><th scope="row">第 0 步原生损失</th><td>2.36039</td><td>3.15374</td></tr><tr><th scope="row">第 709 步原生损失</th><td>0.91919</td><td>0.67745</td></tr></tbody></table></div>

两项原生损失均为整个验证集上含模板标记的平均交叉熵。因分词和监督位置不同，不宜据此给模型排名。输入位置数按完整训练一轮计算。

<div class="tr-record"><div class="tr-label">检查点清单 · 已记录的更新步数</div><table class="tr-tbl"><thead><tr><th scope="col">模型 · 种子</th><th scope="col">保存步数</th><th scope="col">最终保存</th></tr></thead><tbody><tr><th scope="row">GLM · 0</th><td>36, 76, 120, 166, 212, 252, 304, 358, 410, 462, 516, 540, 580, 622, 662, 706, 709</td><td>是</td></tr><tr><th scope="row">Inkling · 0</th><td>36, 80, 140, 214, 275, 359, 460, 709</td><td>是</td></tr><tr><th scope="row">GLM · 17</th><td>36, 79, 130, 183, 224</td><td>否</td></tr><tr><th scope="row">GLM · 42</th><td>—</td><td>否</td></tr></tbody></table></div>

**顺序核对。** 我用各个洗牌种子重放了 CPU 采样器，也计入加载器最初的一次随机抽取。全部批次的样本数和序列长度汇总值都与预测一致。这些核对无法确定服务端处理每个样本的内部顺序。

**客户端环境。** 训练程序 training.recipes.sft_loop 使用 CPython 3.12.11、PyTorch 2.16.0、Transformers 5.13.0、tokenizers 0.22.2 和 NumPy 2.5.5。完成标准包括 709 步更新、保存最终检查点、完整的起止评分以及有限的验证损失。方案在先导试验后于本地确定。只有第一组配对训练满足这些条件。
