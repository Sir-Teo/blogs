---
layout: post
title: "走进 Inkling 2 Mini：24 层怎样想出 48 层的深度"
summary: "跟着一个 token 连走三遍相同的 12 层，看看每一遍都留下了什么。"
tags: [language-models, looped-transformers, interpretability, mixture-of-experts]
description: >-
  交互式讲解 Thinking Machines Lab 的 Inkling 2 Mini：它只存 24 层，把中间 12 层跑三遍，一共走 48 层。
image: /assets/social/inside-inkling-2-mini.png
date: 2026-11-23 23:00:00 -0500
excerpt: >-
  Thinking Machines Lab 的 Inkling 2 Mini 把一个 48 层深的编程模型装进 24 个存储层，原生 4 位检查点为 19.53 GB。拖动下面的时间轴，看一个 token 从提示词走到输出。
links:
  - title: 发布公告
    url: https://thinkingmachines.ai/news/inkling-2-mini/
  - title: 模型卡
    url: https://thinkingmachines.ai/model-card/inkling-2-mini/
  - title: Hugging Face
    url: https://huggingface.co/thinkingmachines/Inkling-2-Mini
  - title: modeling_inkling2_loop.py
    url: https://github.com/huggingface/transformers/blob/main/src/transformers/models/inkling2_loop/modeling_inkling2_loop.py
  - title: Goodfire 的研究
    url: https://www.goodfire.com/research/interpreting-inkling-2-mini/
styles:
  - /assets/css/inkling-2-mini.css
scripts:
  - /assets/js/inkling-2-mini.js
words: [inkling-2-mini]
---

只有 24 层的模型，一个 token 怎么能走 48 层？**Inkling 2 Mini** 的前六层跑一遍，中间 12 层跑三遍，最后六层再跑一遍。有意思的是，每跑完一遍，它把什么留给了下一遍？

2026 年 11 月 20 日，Thinking Machines Lab 以 Apache 2.0 许可[发布了这个模型](https://thinkingmachines.ai/news/inkling-2-mini/)。它有 264 亿参数，有效激活 54 亿，原生 4 位检查点占 **19.53 GB**。

在图里跟着一个 token 走。等它跑完中间 12 层，把滑块往回拖一点，看看下一遍会读哪些块。三个示例答案是我为了演示编的，架构和 Python 源码都取自发布的文件。点一下方块，就能看到公式和 `modeling_inkling2_loop.py` 里对应的代码。

<figure class="fig wide ink-mega" id="ink-mega" data-src="{{ '/assets/data/inkling-2-mini/data.json' | relative_url }}" style="--reserve: 930px">
<figcaption><code>thinkingmachines/Inkling-2-Mini</code> 从提示词到输出的动画讲解，依据是 <code>config.json</code>、<code>model.safetensors.index.json</code>、<code>modeling_inkling2_loop.py</code> 和 Goodfire 的可解释性研究。选一个示例，拖动时间轴，或者点击任意方块和仪表，查看它的公式、循环次数的基准测试和 Python 源码。架构、大小和代码都来自发布的文件。每个提示词的推理步骤、token 概率、块混合权重、激活的专家、草稿 token 和 <code>d₂₀₂₇</code> 曲线都是示意，没有在模型上实测。</figcaption>
</figure>

## 从输入 token 到输出，分五段 {#from-input-token-to-output-in-five-stages}

打开 [`modeling_inkling2_loop.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/models/inkling2_loop/modeling_inkling2_loop.py)，就能看到 Inkling 用什么替代了常规的残差流。每一遍都从相同的两个块出发，再有选择地读入上一遍留下的结果。

1. **<a class="act" href="#ink-mega" data-u="0.05">输入（`v₀`）</a>：**提示词 token（词表 20.1 万，$$d = 2{,}304$$）和可选的 20×20 图像块经过 RMS 归一化，进入块 0（$$\mathbf{v}_0$$）。图像块由一个 23 层的 Vision Transformer（2.92 亿参数）处理。之后没有任何一层会改动 $$\mathbf{v}_0$$，后面每一层都能读到原样。
2. **<a class="act" href="#ink-mega" data-u="0.17">前奏（`L0–L5`，1×）</a>：**只跑一次，包括五个窗口为 1024 的滑窗层和末尾 `L5` 的一个全局层，各子层的输出累加成块 1（$$\mathbf{v}_1$$）。每一层都不用 RoPE，改用由隐藏状态决定的相对位置偏置（`d_rel = 16`，`rel_extent = 1024`），再配上四个核宽为 4 的短卷积、attention sink、sigmoid 输出门，以及带软上限的 SwiGLU（`4.0 / 25.0`）。
3. **<a class="act" href="#ink-mega" data-u="0.40">循环核心（`L6–L17`，3×）</a>：**这里没有一条越加越大的残差向量。**块注意力残差**（Block Attention Residuals）把每 6 层的累加和归一化，再用学到的 softmax 权重混合起来。<a class="act" href="#ink-mega" data-u="0.42">第 2 遍</a>和<a class="act" href="#ink-mega" data-u="0.62">第 3 遍</a>开始时，块列表**重置回前奏** $$[\mathbf{v}_0, \mathbf{v}_1]$$，再通过 48 个秩为 64 的门，读取第 $$t-1$$ 遍的核心块 $$[\mathbf{v}_2^{[t-1]}, \mathbf{v}_3^{[t-1]}]$$（这些门共 2,830 万参数，占检查点的 0.11%）：

   $$
   \boldsymbol{\kappa} = 1 - \tanh(\mathbf{F}\mathbf{z}), \qquad \boldsymbol{\gamma} = \tanh(\mathbf{G}\mathbf{z}), \qquad \mathbf{x}' = \boldsymbol{\kappa} \odot \mathbf{x} + \boldsymbol{\gamma} \odot \mathbf{m}_s.
   $$

4. **<a class="act" href="#ink-mega" data-u="0.84">尾奏（`L18–L23`，1×）</a>：**最后六层只跑一次，其中后四层用 MXFP8，结果累加成块 4（$$\mathbf{v}_4$$）。
5. **<a class="act" href="#ink-mega" data-u="0.96">输出 + DSpark</a>：**把所有块最后混合一次，得到 20.1 万个带软上限（`30.0`）的 logit，从中采样下一个词。同时，随模型附带的 0.64 GB 草稿模型 **DSpark** 读取第 `[5, 23, 41, 48]` 步的状态，一次提议 7 个后续 token（用 1 块 GB200 时，每 GPU 约 4,400 tok/s）。

## 坐标 $$d_{2027}$$ 和一些短板 {#coordinate-d_2027-and-caveats}

先跳到<a class="act" href="#ink-mega" data-u="0.39">第 1 遍之后的折返</a>，再跳到<a class="act" href="#ink-mega" data-u="0.76">第 3 遍的出口</a>，留意右下角的曲线，就能看到 [Goodfire 的发现](https://www.goodfire.com/research/interpreting-inkling-2-mini/)。单单一个坐标（$$d_{2027}$$），RMS 归一化后的平均值就达到 **+32.4**，约占总平方范数的 46%。

在第 1 遍和第 2 遍，它都在块 3 末尾（`L17`）猛增。Goodfire 认为，这是在告诉下一遍去读块 3。到了第 3 遍，同一层却做了一次**很大的负向写入**，他们认为这是进入尾奏前的清理。

块还没跑完时，状态只存在局部的累加和里，所以直接套用 logit lens，在块中间会失效；coda lens 和 tuned lens 则每一遍都能解码。

中间几层多跑两遍，模型能多算几步，存下来的权重却没变。考闭卷记忆的 SimpleQA，它只拿到 8.4%。考多轮对话的 MultiChallenge，它得了 50.0%，落后于 Qwen3.8-27B。

如果提示词里有一大堆条件要同时满足呢？模型卡里，Inkling 在 ComplexConstraints 上得了 33.4%，介于 Qwen3.8-27B 的 30.1% 和 Muse Glimmer 的 35.6% 之间。拿它写代码，我更在意的是内部测试里 10.2% 的破坏性操作率。它偶尔还会在调试时原地打转，所以我会让它在沙箱里跑。

<details class="ink-methods" markdown="1">
<summary>资料来源、核对记录和数据集的生成</summary>

每个架构参数、字节数、代码片段和基准测试分数，我都对照下面的一手资料核对过，再用 `_tools/inkling-2-mini/build_data.py` 汇编成一个静态 JSON 文件。这些资料大多发布于 2026 年 11 月 20 日到 23 日：

- **官方发布和模型卡：**Thinking Machines Lab 的 [Introducing Inkling 2 Mini](https://thinkingmachines.ai/news/inkling-2-mini/)、[Inkling 2 Mini Model Card](https://thinkingmachines.ai/model-card/inkling-2-mini/)、[TML-d24-varloop-research Model Card](https://thinkingmachines.ai/model-card/tml-d24-varloop-research/)、[End-to-End 4-Bit Training](https://thinkingmachines.ai/blog/end-to-end-4-bit-training/)（2026 年 11 月 13 日）和 [Introducing Inkling 2 Small](https://thinkingmachines.ai/news/inkling-2-small/)（2026 年 11 月 5 日）。
- **检查点和上游代码：**[`thinkingmachines/Inkling-2-Mini`](https://huggingface.co/thinkingmachines/Inkling-2-Mini)（`19,525,870,752` 字节，另有 `0.64 GB` 的 `mtp.safetensors`）、[`thinkingmachines/TML-d24-varloop-research`](https://huggingface.co/thinkingmachines/TML-d24-varloop-research)，以及 Hugging Face Transformers 的 [`modeling_inkling2_loop.py`](https://github.com/huggingface/transformers/blob/046bdb8cc2cee29d233964bb77fe6fd37cfe4aa3/src/transformers/models/inkling2_loop/modeling_inkling2_loop.py)，代码片段取自提交 `046bdb8`。
- **系统和可解释性：**Goodfire 的 [Interpreting Inkling 2 Mini](https://www.goodfire.com/research/interpreting-inkling-2-mini/)（2026 年 11 月 20 日）；[vLLM 首日支持博客](https://vllm.ai/blog/2026-11-20-inkling2-mini)；[Hugging Face 博客](https://huggingface.co/blog/inkling2mini)；NDIF 的 [Looped Lens Challenge](https://ndif.us/looped-lens-challenge) 和 [NNsight 指南](https://nnsight.net/blog/2026/11/20/opening-the-box-of-inkling-2-mini-using-nnsight-ndif/)；Kimi 团队的论文（2026，[arXiv:2603.15031](https://arxiv.org/abs/2603.15031)）。

[汇编好的数据集（JSON）]({{ '/assets/data/inkling-2-mini/data.json' | relative_url }})

</details>
