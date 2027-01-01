---
layout: post
title: "我的相册教会了扩散模型什么"
summary: "两套模型从同一张噪声图出发，读同一句提示词。只有一套看过我的照片。"
series: exports
tags: [apple-photos, diffusion-models, lora, machine-learning, personal-data]
date: 2026-12-11 08:10:42 -0500
description: "拆开一个 256 像素的照片生成器：从苹果“照片”的 25,002 张预览图和 125,010 步训练，到一场针对提示词和种子的对照实验。"
excerpt: "我给苹果“照片”图库里的每张静态照片写了说明，在 Colab 上每次用一块 L4，为 Ming-Image 训练了一个秩 32 的适配器，再跟着同一份噪声，分别走过原版模型和个人化模型。"
deck: "25,002 张照片，7,940 万个可训练权重，还有一方噪声。"
image: /assets/social/training-a-diffusion-model-on-my-photo-library.png
styles:
  - /assets/css/quiet.css
  - /assets/css/photo-lora.css
scripts:
  - /assets/js/photo-lora-core.js
  - /assets/js/photo-lora.js
words: [photo-lora]
---

我给了两个模型同样的文字和同样的起始噪声。只有一个看过我的照片。你分得出是哪个吗？

<figure class="fig wide quiet plp" id="pl-pair" data-src="{{ '/assets/data/photo-lora' | relative_url }}" style="--reserve: 480px">
<div class="plp-body"></div>
<figcaption>每一对的两张图，用的是同一条提示词，也从同一片噪声（种子 20261209）出发。一个模型是发布时的 Ming，另一个是把我的图库过了五遍之后的 Ming。图中的提示词是中文译文，实际输入是英文。</figcaption>
</figure>

训练结束后，我试的第一条提示词是雨后的城市街道。一个种子给了我一段很逼真的路面，湿漉漉的，映着阳光。另一个种子给我的是<a class="act" href="#pl-hero" data-do="hero-floating">一栋窗户像是飘在外墙前面的楼</a>。两张图出自同一个模型，就是用我的照片训练过的那个。我想知道，这个差别有多少来自文字，有多少来自起始噪声，我的照片又到底改变了什么。

<figure class="fig wide pl" id="pl-hero" data-photo-lora="{{ '/assets/data/photo-lora' | relative_url }}" style="--reserve: 420px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/first-sixteen.webp' | relative_url }}" alt="四行生成样本。各列依次是雨后街道、山间湖泊、窗边的狗和一碗碗面条。" width="1024" height="1024" style="max-width:min(100%,640px)"></div>
<figcaption>最早的 16 张输出，按生成顺序逐行排列。竖着看一列，提示词不变。<span class="only-hover">把鼠标移到任意一张上</span><span class="only-touch">点任意一张</span>，可以看大图：<a class="act" href="#pl-hero" data-do="hero-floating">飘浮的窗户（#01）</a>、<a class="act" href="#pl-hero" data-do="hero-dog">快要融进窗光里的第三只狗（#11）</a>，还有<a class="act" href="#pl-hero" data-do="hero-noodles">更像一道摆盘主菜的第三碗面（#12）</a>。那次运行的全部输出都在这里。</figcaption>
</figure>

在[之前那篇讲苹果照片的文章]({{ site.baseurl }}/zh{% post_url 2026-12-01-reading-my-own-apple-photos-library %})里，我把每张照片变成一串数字，用来找长得像的照片。这次我想倒过来试试。给几个词和一片随机噪声，能不能生成一张新照片，放进我的相册也不显得突兀？

我先选了一个已经能看文字画图的模型，给 25,002 张照片各配上一条描述画面内容的说明。我训练的部分叫适配器，我在模型里选了 238 个投影层，给每一层配上一对小矩阵。整个图库过了五遍，每次只用一块 NVIDIA L4。第五遍在美东时间 12 月 11 日早上 8:10 结束。下面先看图，再讲[我是怎么训练的](#the-library-that-actually-reached-the-gpu)。

## 提示词与种子实验 {#the-prompt-and-seed-experiment}

上面那四列图，是我用来检查生成器能不能正常工作的。光看它们，还分不清换题材和换种子哪个影响更大。同一行用的是连续递增的种子，所以街道和狗的起始噪声从来都不一样。正式实验里，我把 **64 个题材 × 四种镜头指令 × 八个共用种子**全部交叉，得到 256 条不同的提示词和 2,048 张输出。这里的一个种子，对应一份 16 通道的初始高斯噪声场。不管什么题材，种子 20261209 总是从同一个噪声场出发。

<figure class="fig wide pl" id="pl-wall" style="--reserve: 440px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/all-samples.webp' | relative_url }}" loading="lazy" alt="整个实验都在一张大图上，每个题材类别占一条竖带。" width="1536" height="768"></div>
<figcaption>全部 2,048 张图，按题材分成八条竖带。在一条带里上下移动，换的是题材或镜头指令；左右移动，换的是种子。可以只看<a class="act" href="#pl-wall" data-do="wall-seed-10">同一个种子</a>、<a class="act" href="#pl-wall" data-do="wall-misses">另一个模型 CLIP 认成别的题材的 280 张</a>，或者<a class="act" href="#pl-wall" data-do="wall-library">最接近我图库的那些</a>，也可以点任意一格，在下方打开它。</figcaption>
</figure>

<figure class="fig wide pl" id="pl-gallery" style="--reserve: 520px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/atlas-cover.webp' | relative_url }}" loading="lazy" alt="生成实验的 64 个题材，每个题材展示两个固定种子的结果。" width="1280" height="640"></div>
<figcaption>选一个题材，对比八个种子；切到 <strong>4 种镜头</strong>，让噪声不变、只换构图；或者选<strong>同一种子 · 8 个题材</strong>，看同一片噪声如何贯穿不同的场景。点任意一格，可以看它的提示词（图中为中文译文，实际输入是英文）、种子、CLIP 认得准不准、和它最像的图，还有可以分享的链接。</figcaption>
</figure>

试试<a href="?sample=1536#pl-gallery" data-open-sample="1536" data-open-mode="cameras">那把有划痕的黄铜钥匙</a>，比较侧光的近景和逆光的广角。这些指令故意把取景和光线绑在一起，所以比较出来的是整句话一起变的效果。要单独看光线，就得把描述取景的词也固定住。所有画面都用同一个适配器、256 像素的画布、12 步求解，引导系数为 1。

<figure class="fig wide pl" id="pl-noise" style="--reserve: 430px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/same-noise.webp' | relative_url }}" width="512" height="512" style="max-width:min(100%,512px)" loading="lazy" alt="上面两个公交站，下面两家自助洗衣店。左边的蓝色招牌上重复出现同样的假字。右边几乎相同的窗框后面，露出了洗衣机的圆门。"></div>
<figcaption>拖动分隔线，比较种子相同的一对图。第一对是种子 20261210 下的“长椅空着的公交站”和“隔着玻璃看到的自助洗衣店”。切到 <strong>Sobel 边缘对齐</strong>，看哪些轮廓一直锁在原位；也可以打开<strong>|Δ 像素| 热力图</strong>。</figcaption>
</figure>

<a class="act" href="#pl-noise" data-do="noise-edges">那块蓝色招牌</a>让我停了下来。我把公交站换成自助洗衣店，几乎同一个位置上，还是几乎同一块写着假字的招牌。在<a class="act" href="#pl-noise" data-do="noise-frame">玻璃窗框那一对</a>里，竖框没有随着题材改变，洗衣店那张图里则多出一排圆形的洗衣机门。文字很容易改变画面里有什么，要改变构图的几何结构就难得多。相邻种子的结果也可以看：<a href="?sample=65#pl-gallery" data-open-sample="65">公交站</a>和<a href="?sample=129#pl-gallery" data-open-sample="129">自助洗衣店</a>。

## 看十二步怎样变成一张照片 {#watching-twelve-steps-turn-into-a-photograph}

<figure class="fig wide pl" id="pl-trace" style="--reserve: 520px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/trace-overview.webp' | relative_url }}" loading="lazy" width="1024" height="512" alt="上排是原版 Ming，下排是照片图库 LoRA，都用自行车那条提示词，分别在第 0、4、8、12 步解码。"></div>
<figcaption>把滑块从第 0 步的纯噪声拖到第 12 步。原版 Ming 是发布时的模型，照片图库 LoRA 是我训练的。可以在并排、<strong>拉帘对比</strong>和<a class="act" href="#pl-trace" data-do="trace-diff">|LoRA − 原版| 差异</a>之间切换。中间几步看起来可能很怪，因为解码时还带着噪声。</figcaption>
</figure>

选<a class="act" href="#pl-trace" data-do="trace-train">“正在过弯的火车”</a>，看第 12 步。原版 Ming 在两排树中间放了一列黄色车头的火车。我的适配器则把大半个画面给了铁轨。我能顺着铁轨看到远处，火车却要找一找。<a class="act" href="#pl-trace" data-do="trace-cat">黑猫</a>是另一种情况：两个模型都让它在窗前成了一个深色剪影。原版的窗框清清楚楚，外面是浅色的景物。适配后的版本留住了剪影，窗外的景色却化成了一片灰。我的私人照片让画面变了很多，而在火车这一对里，提示词明明白白要的东西却丢了。

每一步还剩多少噪声，记作 $$\sigma$$。采样从纯噪声 $$\sigma=1$$ 开始，起点是一组 16 × 32 × 32 的数，叫潜变量。每一步，模型预测一个变化方向，也就是速度，采样器再加上速度乘以 $$\sigma_{next}-\sigma_{now}$$。走完最后一步，由 VAE 把潜变量解码成像素。

<figure class="fig wide pl" id="pl-flow-chart" style="--reserve: 315px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/flow-trace.svg' | relative_url }}" loading="lazy" alt="噪声用十二个不等的步子从 1 降到 0。第二幅图记录八条相同提示词下，原版图像与适配后图像在各步的相似度。"></div>
<figcaption>左：12 步里每一步之后还剩多少噪声。第一步只去掉 0.016，从 0.390 到 0.035 的那一步去掉了 0.355。右：八条提示词下，CLIP 觉得两个模型的图在每一步有多像（红色为中位数）。<span class="only-hover">把鼠标移到任意一步</span><span class="only-touch">点任意一步</span>，上面的画面会跟着走。</figcaption>
</figure>

八对图的相似度中位数，第 6 步后是 0.969，第 8 步后是 0.824，结束时是 0.761。第 0 步两边是同一个潜变量，但两边的图条是各自压缩的，所以量出来是 0.998。在后面的检索测试里，两个模型的八对最终图像全都把目标题材排在第一。连那张几乎没有火车的铁路图也通过了。有些差别看图才知道，第一名的个数反映不出来。

## 让另一个模型来看图 {#a-second-model-reads-the-pictures}

<figure class="fig wide pl" id="pl-map" style="--reserve: 580px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/embedding-map.png' | relative_url }}" loading="lazy" alt="全部 2,048 个 CLIP 图像嵌入在前两个主成分上的位置，按八个题材类别着色。"></div>
<figcaption>全部 2,048 张图，CLIP 觉得像的挨在一起。可以在 3D 里看，也可以压平成 <strong>2D PCA</strong>（PC1 7.4% × PC2 5.5%），或换成 <a class="act" href="#pl-map" data-do="galaxy-cube">64 × 4 × 8 立方体</a>和<a class="act" href="#pl-map" data-do="galaxy-shell">图库距离壳</a>。拖动可以旋转，也可以跟着<a class="act" href="#pl-map" data-do="galaxy-tour">导览</a>走一圈，或者点任意一张图，看别的题材里和它最像的四张。</figcaption>
</figure>

上一篇照片文章里用过的 OpenAI CLIP ViT-B/32，这次又请来当独立读者。我把展示用的 RGB 图像编码，再把每个归一化的 512 维向量和 64 个文本向量比较。文本的格式是“a photograph of [题材]”。每次查询都要面对全部八个类别和所有竞争场景。候选文本里去掉了镜头描述，也去掉了每条训练提示词开头的 `teophoto`。随机排序时，目标题材排第一的概率约为 1.56%，进前五约为 7.81%。[CLIP 模型卡](https://huggingface.co/openai/clip-vit-base-patch32)

**2,048 张里有 1,768 张（86.3%）**把指定题材排在第一，**1,970 张（96.2%）**进了前五。八个类别里动物最好，256 张里有 242 张排第一。交通只有 172 张。最难的提示词是<a href="?sample=1376#pl-gallery" data-open-sample="1376">座位空着的登机口</a>（<a class="act" href="#pl-map" data-do="galaxy-gate">嵌入图里也标出来了</a>），32 次里只赢了四次。有 17 次，最强的匹配是“隔着玻璃看到的自助洗衣店”。前面对比里的蓝色招牌和大片玻璃门面，在第三个场景里又出现了。你可以在<a class="act" href="#pl-noise" data-do="noise-gate">同噪声视图</a>里把它们对齐了看。

我又用<a class="act" href="#pl-retrieval" data-do="ret-webp">原始 PNG 像素</a>算了一遍。排第一的升到 **1,782 张（87.0%）**，进前五的升到 1,978 张。压缩图和原图有 138 次给出了不同的首选。总体的第一名准确率只变了不到一个百分点，但如果只看单个种子，这点波动就不能忽略。

画廊会标出每张图的排名，方便读者检查错误。狗认对了，姿势仍然可能不对，爪子可能很怪，窗户也可能不见了。反过来，排名低的图可能只是画面太暗或裁得太紧，被读成了另一种也说得通的东西。这个测试用一组特意安排好的提示词，衡量粗粒度的题材检索。能不能抓住某个人的样貌，能不能记住某个真实地点，会不会复制某张训练照片，每一项都需要单独评测。

<figure class="fig wide pl" id="pl-retrieval" style="--reserve: 455px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/retrieval.svg' | relative_url }}" loading="lazy" alt="指定类别与检索类别的混淆矩阵，以及生成图像嵌入的方差分解。"></div>
<figcaption>左：全部 2,048 张图的计数，每个指定类别 256 张。点任意一格，比如<a class="act" href="#pl-retrieval" data-do="ret-transit">交通 → 街道（41）</a>，下方会列出 CLIP 认错的图。右：完整 512 维嵌入的变异来源，可以切换到全部八项，或 PNG 的核对。</figcaption>
</figure>

这些图之间的差异，有多少可以归到我做的每个选择上？每个题材我都试过所有镜头指令和所有种子，正好可以拿来算一算。对每个因素，我把归一化的图像嵌入在其他因素上取平均，减去总均值，再把距离的平方加起来。除以总的中心化平方和，就得到它在变异里占的份额。题材占 **42.0%**，其中类别之间占 15.1%，同一类别内的题材之间占 26.9%。在其他因素上取平均后，镜头描述占 2.2%，种子占 3.7%。

最大的一份是 **52.1%**，来自<a class="act" href="#pl-retrieval" data-do="ret-transit">因素之间的组合</a>。单是题材 × 种子就占总变异的 18.0%，三因素的余项占 26.2%。同一个种子可以把各种店面都拉向同一种门面，对猫的作用却完全不同。把它的作用在 64 个题材上一平均，很多就看不见了。每种组合只渲染了一次，这些百分比描述的也只是这份提示词清单和这个编码器。

## 输出离我自己的照片有多近？ {#how-close-is-an-output-to-a-photograph-i-own}

我重新打开训练时用的那 25,002 个方块（每张照片裁出一个），在本地给每个方块算了嵌入。对每张生成图，我在全部 25,002 个向量里找最大的余弦相似度。为了知道这个数字算高还是低，我对每张训练裁剪图也问了同样的问题，只是排除它自己和所有 RGB 像素完全相同的裁剪图。连拍、编辑过的版本和近似重复的照片都留在对比里，因为图库本来就有这些东西。

<figure class="fig wide pl" id="pl-neighbors" style="--reserve: 430px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/neighbors.svg' | relative_url }}" loading="lazy" alt="最近图像相似度的累积分布，一条是生成图像，一条是排除了像素完全相同副本的真实训练图像。"></div>
<figcaption>在横轴上选一个相似度，就能看到有多大比例的图像不超过这个值。可以切换到<strong>密度重叠</strong>或<a class="act" href="#pl-neighbors" data-do="nbr-families">按 8 个类别</a>，也可以点下方的缩略图，在画廊里打开最近的八张或最远的八张输出。</figcaption>
</figure>

生成图像与最近的训练照片相比，中位数是 **0.798**。真实的图库裁剪图与其他像素不同的裁剪图相比，中位数是 **0.935**。生成图里最接近的一张是<a href="?sample=1204#pl-gallery" data-open-sample="1204">窗帘旁侧光下的钢琴</a>，得 0.916（它也在<a class="act" href="#pl-map" data-do="galaxy-shell">图库距离壳</a>的中心），仍然低于真实照片之间的中位数。2,048 张生成的 RGB 图像互不相同。我把它们的哈希和 24,068 张不同的训练裁剪图全部核对了一遍，**没有一张像素完全相同**。

两张不同的山间湖泊照片，CLIP 向量可以很接近。而 RGB 哈希只要有一个像素的一个通道变了，就会跟着变。这两种比较，检验的是“同一张图”的两种不同含义。照搬的构图、认得出来的人、重复出现的小细节，哪一种搜索都排除不了。

## 真正送到 GPU 上的图库 {#the-library-that-actually-reached-the-gpu}

出来的结果就是这些。接下来讲我是怎么做的，从 Mac 上的照片一直讲到最后一步训练。

12 月 8 日，“照片”数据库里有 25,002 张有效的个人静态照片，比上次快照的 24,984 张多了一些。我用 SQLite 的备份 API 复制了正在使用的数据库，按 `ZTRASHEDSTATE=0`、`ZBUNDLESCOPE=0` 和 `ZKIND=0` 选出条目。对每个目录标识符，我在苹果的衍生图缓存里找一张能读的渲染预览。这样每一行都有图可用，不必从 iCloud 下载大约 120 GB 的静态原片。

导出时会应用 EXIF 方向，处理内嵌的色彩配置，裁出居中的正方形，再用 Lanczos 重采样缩到 256 × 256。全程 **110.59 秒**，得到的 tar 有 2,629,601,280 字节。把归档交给 Colab 之前，我记下了原始尺寸、裁剪矩形和像素哈希。有了这份私有清单，训练代码在重启后也能核对每条说明是否仍然对应正确的图。

<figure class="fig wide pl" id="pl-data" style="--reserve: 350px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/dataset.svg' | relative_url }}" alt="保留裁剪面积和说明长度的直方图，截图和其他照片分别归一化。" loading="lazy"></div>
<figcaption>在每个面板里，两组各自加总为 100%。<span class="only-hover">把鼠标移到左图上</span><span class="only-touch">点左图</span>，看居中正方形从一张竖长的手机截图和一张 4:3 相机照片里分别留下多少面积；切到<strong>图库统计与 43.2 倍缓存</strong>，看原始宽高比和缓存大小。</figcaption>
</figure>

按中位数算，一张预览图保留了 **75% 的面积**。<a class="act" href="#pl-data" data-do="data-p10">最低的十分之一只留下 60% 左右或更少</a>。只有 89 张预览需要放大，但再大的预览也可能把站在边上的人裁掉。所以我裁完才给方图写说明。不然，说明里提到一个人，模型在画面里却怎么也找不到。图库里还有 1,181 张截图，以及 934 条像素完全重复的条目（每组的第一张不算）。既然用整个图库训练，这些额外的曝光也就留着。于是一张存过很多次的图，影响会比只存过一次的图大。

### 第一个生成器没有地方放提示词 {#the-first-generator-had-no-place-to-put-a-prompt}

我最先在 Colab T4 上从零训练了一个 30,917,315 个参数的无条件去噪 U-Net。它的五级通道宽度是 64、128、192、256 和 256。每个微批次四张图，累积八步，名义批大小是 32。目标是在 1,000 步的平方余弦噪声调度下预测 epsilon。做了 1,724 次优化器更新、看过 55,124 张次图像之后，我把它停了。Drive 里留下了权重的指数移动平均，还有一个可以续训的检查点。它的训练阶段估计用掉 11.72 个计算单元。

我能让那个模型生成一张图，却没法指定要一条雨后的街道。这需要一个能接收文字输入的模型，还得有把词句和图片配起来的训练样本。于是我新开了一个笔记本，从 **inclusionAI/Ming-Image-0.2-Design** 出发，它的图像 transformer 本来就接收由文本得来的特征。两次训练的步数各算各的，属于不同的实验。我申请 A100 没有成功。在分到的 L4 上，我先用八条记录试跑，把预处理、优化和存检查点都走了一遍，再开始完整训练。[Ming 模型卡](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design)

按我 12 月 9 日的选型记录，在我从 Artificial Analysis 文生图榜单上查过的可下载模型里，Ming 排第一。真正拍板靠的是两个实际的细节：发布方提供了 LoRA 训练示例；它的实现允许冻结的编码器和要训练的 transformer 在不同时间运行。榜单并没有评测个人照片适配器，也没有评测 256 像素的输出。[Artificial Analysis 图像榜单](https://artificialanalysis.ai/image/leaderboard/text-to-image) · [Ming 官方训练指南](https://diffsynth-studio-doc.readthedocs.io/en/latest/Model_Details/Ming-Image.html)

<figure class="fig wide pl" id="pl-timeline" style="--reserve: 295px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/timeline.svg' | relative_url }}" alt="12 月 8 日到 12 月 11 日的时间线，依次是导出、第一次 T4 实验、说明文字的返回、两段特征缓存和两段 L4 训练。" loading="lazy"></div>
<figcaption>有记录的各项工作，均为美东时间。<span class="only-hover">把鼠标移到任意一行</span><span class="only-touch">点任意一行</span>，可以看起止时间和花费；也可以放大<a class="act" href="#pl-timeline" data-do="timeline-overlap">写说明与做缓存重叠的那一段</a>，或者<a class="act" href="#pl-timeline" data-do="timeline-restart">第 59,411 步处的 Colab 重启</a>。</figcaption>
</figure>

12 月 9 日，<a class="act" href="#pl-timeline" data-do="timeline-overlap">说明还在陆续返回，缓存就已经开始了</a>。第一段编码了 6,656 条，第二段补上 18,346 条，合计正好 25,002 条。最后一个缓存分片在 12 月 10 日凌晨 1:03 落盘，24 秒后，训练程序就记下了自己的运行环境。有了这段重叠，我不必等全部说明写完，就能启动代价高昂的冻结前向计算。

### 说明文字提供了什么 {#what-the-captioner-supplied}

GPT-6.1 Terra 看到的是裁好的正方形。我让它描述看得见的主体、动作、场景、构图、光线、颜色和摄影风格。它可以指出这是一张截图，也可以引用清晰的短文字，但不鼓励它猜人物身份、关系或精确地点。每条训练提示词的开头，我都加上了 `teophoto,`。这只是一个普通字符串，由原有的分词器处理，不需要新增词表条目。

说明长度的中位数是 77 个词（按空白分隔），中间 80% 落在 73 到 82 之间。成功的响应共记录 4,775,382 个输入 token 和 2,417,531 个输出 token。每次请求之前，本地账本都会先预留一个费用上限，成功的响应则和图片哈希、配置哈希对应起来。最后登记的上限（包括结果不明的请求）是 **18.64 美元，从已有的赠送额度里扣**。这是一个保守的记账估计。Colab 的计算单元另外记账。

## 走进 Ming，一次一个方块 {#inside-ming-one-square-at-a-time}

<figure class="fig wide pl" id="pl-flow" style="--reserve: 370px">
<div class="pl-body"><p>一条说明会产生查询特征和文本特征。图像精炼块和上下文精炼块分别处理两条流，然后由 30 个联合 transformer 块预测潜空间里的速度。</p></div>
<figcaption>选一个阶段，跟着一个方块或一条提示词走过 Ming；打开<strong>拆开 1 个 DiT 块 + LoRA</strong>，看我在每个块里训练的七个地方；或者切到<a class="act" href="#pl-flow" data-do="flow-split">拆分训练与 L4 显存</a>，看看把 170 亿参数的编码器结果缓存下来以后，训练怎样塞进一块 L4。</figcaption>
</figure>

常说的 **6B** 指的是<a class="act" href="#pl-flow" data-do="flow-dit">扩散 transformer</a>。我读了锁定快照里全部 16 个权重文件的 SafeTensors 文件头。这个 transformer 正好有 **6,154,901,056 个 BF16 数值**，分布在 519 个张量里。多模态编码器有 17,001,125,376 个，连接器有 1,543,714,304 个，条件投影层有 31,209,216 个，VAE 有 126,897,716 个。所有张量存下来共占 **49.23 GiB**。在 L4 上，Colab 给 PyTorch 的显存是 22.03 GiB。NVIDIA 给这张卡标的是 24 GB 显存、300 GB/s 峰值带宽。[锁定的模型文件](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design/tree/0d203f806e99f4979d26ea3d19f60a7bd4f2292b) · [张量清单]({{ '/assets/data/photo-lora/weights.json' | relative_url }}) · [NVIDIA L4 规格](https://www.nvidia.com/en-us/data-center/l4/)

<details class="methods" markdown="1">
<summary>Ming 的每个部件和尺寸</summary>

| 组件 | 这次运行中的尺寸 | 作用 |
| --- | --- | --- |
| 冻结的 Qwen 图像 VAE | 四个输入通道，基础宽度 96，宽度倍数 1/2/4/4，16 个潜空间通道 | 把一个不透明的 RGBA 方块映射成 16 × 32 × 32 的潜变量。Ming 取编码矩的前 16 个通道，再乘以 8.0064。解码时把这个缩放还原。 |
| BailingMM2 语言主干 | 20 层，宽度 2,048，16 个注意力头，4 个键/值头，256 个路由专家，每个 token 选 8 个 | 读取说明文字和学习得到的图像查询 token。它另有一个 32 层的视觉塔，用于以图像为条件的编辑。我们走的是文生图，不提供参考图。 |
| 查询通路 | 16 × 16 个学习得到的查询，宽度 2,048 → 1,536 → 2,560 | 查询状态经过一个 28 层的 Qwen2 连接器，有 12 个查询头和 2 个键/值头。它在查询序列上的注意力是双向的。 |
| 直接文本通路 | 索引 5、12、20 处的隐藏状态，宽度各为 2,048 | 拼接后宽度为 6,144，经过 RMS 归一化和一个学习得到的投影，变成 transformer 的宽度 3,840。 |
| 图像与上下文精炼块 | 两条流各两个块 | 把 16 个通道上的 2 × 2 空间块合成一个含 64 个数值的 token。一个 32 × 32 的潜变量给出 256 个图像 token。图像精炼块会接收时间步调制。 |
| 联合扩散 transformer | 30 个块，宽度 3,840，30 个宽度为 128 的注意力头，前馈宽度 10,240 | 把图像 token 和上下文合在一起，用带 Q/K 归一化和旋转位置编码（各轴宽度 32/48/48）的注意力处理，再投影回潜空间的小块。 |

说明文字从两条路抵达图像。一条提供固定的 256 个查询特征，另一条带着长度可变的实际文本描述。图像 token 和上下文 token 先各自经过精炼块，再在联合块里拼成一条流，图像排在前面。这个检查点用零掩码的填充来对齐长度。在文生图模式下，最后的投影和还原小块操作会给 16 × 32 × 32 个潜变量数值各返回一个速度估计。[锁定的流水线](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/pipelines/ming_image.py) · [Transformer 实现](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/models/ming_image_dit.py)

</details>

### 79,380,480 个可训练数值去了哪里 {#where-the-79380480-trainable-values-went}

对一个形状为 $$d_{out}\times d_{in}$$ 的冻结矩阵 $$W$$，LoRA 会加上一个可训练的乘积 $$BA$$。秩为 32 时，两个因子共有 $$32(d_{in}+d_{out})$$ 个数值。这个实现默认让 alpha 等于秩，所以常见的乘数 $$\alpha/r$$ 就是 1。[LoRA 论文](https://arxiv.org/abs/2106.09685)

在每个目标块里，查询、键、值和注意力输出是四个 3,840 到 3,840 的投影层。门控前馈网络再贡献两个 3,840 到 10,240 的投影层，外加一个反方向的。把输入和输出维度加起来算，每个块有 **2,334,720** 个适配器数值。最终文件包含全部 30 个联合块和四个精炼块。乘以 34，适配器共有 **79,380,480** 个数值，分布在 **238 个投影层**里，相当于冻结 transformer 所存参数量的 1.29%。我打开保存好的适配器数了一遍，共 476 个 BF16 张量。文件连同文件头是 158,818,720 字节。它的 SHA-256 以 `fd46f05b7bd385de` 开头，每份采样记录里写的都是这个适配器。

<figure class="fig wide pl" id="pl-spectrum" style="--reserve: 380px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/spectra.svg' | relative_url }}" loading="lazy" alt="热力图显示 238 个训练得到的矩阵各需要多少个奇异方向才能覆盖 90% 的更新能量，旁边是它们的累积能量曲线。"></div>
<figcaption>每一格是一个训练得到的矩阵。<span class="only-hover">把鼠标移到任意一格</span><span class="only-touch">点任意一格</span>，可以看前几个方向多快就凑齐了整个更新，并和中间 80% 的矩阵对比；沿着曲线移动，可以只保留更少的方向；也可以切到 <a class="act" href="#pl-spectrum" data-do="spec-3d">3D 地形</a>。</figcaption>
</figure>

秩 32 给每个矩阵留了 32 个独立的变化方向。这次训练实际用了多少，权重会告诉我们。把两个细长的矩阵分解成 $$B=Q_b R_b$$ 和 $$A^T=Q_a R_a$$，就剩下一个 32 × 32 的矩阵 $$R_bR_a^T$$，它的非零奇异值和 $$BA$$ 相同。我把这些值平方，再除以总和。这样量出的是每个更新内部的能量分布。更新相对冻结权重有多大，某张照片又会激活哪些方向，单凭它看不出来。

**238 个更新里，有 137 个只用一个方向就承载了至少 90% 的能量。**第一个方向的中位数是 91.8%。另一个极端是<a class="act" href="#pl-spectrum" data-do="spec-j30">最后一个联合块的前馈升维投影</a>，它在 <a class="act" href="#pl-spectrum" data-do="spec-3d">3D 视图</a>里非常显眼：第一个方向只占 33.4%，要 14 个方向才到 90%。这些曲线描述的是训练之后的适配器。如果一开始就训练秩 1 的适配器，优化会走另一条路，而且很小的奇异方向对生成的图像仍然可能有影响。

## 它怎样塞进一块 L4 {#how-it-fit-on-an-l4}

我在计算结果不再变化的地方<a class="act" href="#pl-flow" data-do="flow-split">把工作切成两段</a>。在这套设置里，同一条说明和同一个图像方块，得到的冻结文本特征和干净图像潜变量永远一样。所以我只算一次：把冻结的语言编码器量化到 NF4，写出 391 个带校验和的缓存分片，每片最多 64 条记录。这一段不加载去噪器。训练时，加载器把分片恢复到虚拟机磁盘上，载入 BF16 的图像 transformer，语言编码器则完全不进训练进程。每次曝光都重新采样噪声和时间步。[DiffSynth 拆分训练](https://diffsynth-studio-doc.readthedocs.io/en/latest/Training/Split_Training.html)

省下显存，代价是存储。我 2.63 GB 的照片 tar 变成了 391 个 ZIP 里 **113,631,074,844 字节的缓存张量**，是<a class="act" href="#pl-data" data-do="data-census">原来那个 tar 的 43.2 倍</a>。重复使用这份缓存，省掉了编码器再把整个图库过四遍。这也解释了为什么恢复一次 Colab 会话，要比加载 151 MiB 的适配器久得多。最后一个缓存分片报告的峰值分配是 12.69 GiB。

<details class="methods" markdown="1">
<summary>训练设置</summary>

| 训练设置 | 记录值 |
| --- | --- |
| 数据顺序 | 每轮用种子生成一次随机排列，目录里每一行出现一次 |
| 优化器 | AdamW，学习率 0.0001，权重衰减 0.01，前五次更新线性预热 |
| 物理批大小与有效批大小 | 1 张图，累积 1 步，一块 GPU |
| 时长 | 五轮 × 25,002 行 = 125,010 次优化器更新 |
| 精度与显存 | BF16 训练，梯度检查点，最后一段会话的峰值分配 12.31 GiB |
| 训练程序记录到的软件 | PyTorch 2.14.1+cu130、CUDA 13.0，DiffSynth 锁定在提交 `040ba98b` |
| 最终训练记录 | 训练阶段耗时 110,211.65 秒，估计用掉 83.58 个 Colab 计算单元 |

</details>

秩、目标层、学习率和训练五轮，都来自上游的 LoRA 示例。我把空间尺寸固定在 256 × 256，每轮只用一份图库。那个示例把图像面积上限设为 1,024²，并把它的小数据集重复 50 次。完整状态的重启、额度上限和 Drive 备份是我在本地加的。Ming 的模型卡给出的默认推理尺寸是 2,048²。小方块是这次实验的限制，人脸、文字和远处的物体能画到什么程度，都明显受限。[锁定的训练配方](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/examples/ming_image/model_training/lora/Ming-Image-0.2-Design.sh)

### 发生了两次的 289 次更新 {#the-289-updates-that-happened-twice}

第一段训练会话存档的日志写到第 59,700 步。Colab 重启后，下一段会话加载的是通过校验的第 **59,411** 步检查点。所以从 59,412 到 59,700 步，两份日志里都有记录。要是把两份日志首尾一接，这段就算了两遍。连最终适配器没经历过的更新，也算到它头上了。

这段重叠让我得到了一次重启测试，光靠最后的损失曲线永远得不到。<a class="act" href="#pl-loss" data-do="loss-replay">重放的 289 次更新</a>，在两段会话里的照片 ID、记录的时间步和学习率全都一致，但记录的损失完全相同的只有**五次**。绝对差的中位数是 0.000255，最大是 0.00446。检查点还原了数据位置和时间步序列。两段会话的算术结果略有出入，原因从日志里看不出来。

下图里，第一段会话我取到第 59,411 步，从 59,412 开始用恢复后的会话。合起来的步号正好是 1 到 125,010 的所有整数。我又拿每一轮的照片 ID 和导出清单比对：**五轮里，25,002 个目录 ID 每一个都恰好出现一次。**实测的单步优化时间中位数是 **0.801 秒**，从读完缓存开始计时，到参数更新结束。训练记录里的 30.61 小时，还包括这条路径上恢复缓存、写检查点之类的工作。更早的写说明和预处理，两个数字都没有算进去。

## 损失到底在量什么？ {#what-was-the-loss-measuring}

取一个干净的图像潜变量 $$z$$、一份新的高斯噪声 $$\epsilon$$ 和一个调度系数 $$\sigma$$。训练输入是 $$z_\sigma=(1-\sigma)z+\sigma\epsilon$$。沿着这条直线插值，目标速度是 $$\epsilon-z$$。损失是预测速度和目标速度的均方误差，再乘以一个随时间步变化的权重。同一张照片，靠近高噪声一端和靠近中段时，加权损失可以差很多。[官方流匹配损失](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/loss.py)

<figure class="fig wide pl" id="pl-loss" style="--reserve: 440px">
<div class="pl-body"><img src="{{ '/assets/data/photo-lora/training.svg' | relative_url }}" loading="lazy" alt="五轮训练里，损失中位数一直在 0.67 附近。热力图显示时间步的中段更亮。虚线标出通过校验的重启点。"></div>
<figcaption>最终训练路径上的全部 125,010 次更新。<span class="only-hover">把鼠标移到图上</span><span class="only-touch">点图上</span>任意一处，可以看那里的损失和单步耗时；切到 <a class="act" href="#pl-loss" data-do="loss-bf16">BF16 归并</a>，可以看幸存的 267 个时间步，和抽中端点、损失为零的 1,488 次；也可以查看重启前后<a class="act" href="#pl-loss" data-do="loss-replay">重放的 289 步</a>。</figcaption>
</figure>

按轮分组，平均损失依次是 **0.8562、0.8519、0.8527、0.8466 和 0.8397**。同样这些更新，按噪声水平分组，差别就大得多：时间步在 400 到 600（不含）之间，平均 **1.826**；800 到 1,000（不含）之间，平均 **0.443**。超过 60% 的抽样落在 800 及以上。代码是在一个平移过的调度网格上均匀抽取索引，所以得到的噪声系数会往 1 那边挤。

加权损失为零的记录正好有 **1,488** 条，每一条记录的时间步都是 1,000。如果一千个网格点里只有一个是 1,000，它大约只会出现 125 次。原因在于，损失函数在查权重之前，先把抽到的时间转成了 BF16。在 Ming 平移过的网格上，<a class="act" href="#pl-loss" data-do="loss-bf16">有 12 个不同的索引都舍入成了 1,000</a>。1,000 个索引转完，只剩 267 个不同的 BF16 时间，和训练日志里不同时间的个数正好一样。按 12 个索引推算，125,010 次更新里大约会抽中端点 1,500 次。我实际看到 1,488 次。

调度器会从钟形的权重曲线里减去最小值，端点的权重因此为零。AdamW 照样会走一步，可能带着动量，也会施加权重衰减。这里的零只能告诉我抽中了调度曲线的哪一段。模型把这张照片学得怎么样，从这个零里看不出来。每张图都参加了训练，所以这些日志衡量的是对整个图库的拟合。[时间步采样与类型转换](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/loss.py) · [权重查找](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/flow_match.py)

## 重建这次运行 {#reconstructing-the-run}

<details class="methods" markdown="1">
<summary>2,048 张图是怎样采样出来的</summary>

Ming 的官方封装会把调度器时间换算成 transformer 的时间约定，并给输出取负号，让方向和调度器一致。引导系数是 1.0，所以每一步只走正向条件这条路。

做大规模扫描时，每条不同的提示词我只编码一次，然后释放那个进程，再同时加载去噪器和 VAE。一条提示词的两个条件张量供八个种子共用。每批有四个种子的潜变量一起穿过 transformer。采样器逐个解码，存下完整的 PNG 和哈希，再为每条提示词提交一个 ZIP。如果中断了，重启后会从下一组还缺的八张接着做。你选中一条提示词时，这篇文章会加载一张 WebP 大图。单张 PNG 和种子记录留在私有归档里。

第一组在美东时间上午 9:13:51 存进 Drive，最后一组在 10:31:01。中间的 255 个间隔里，一组八张的中位耗时是 **18.16 秒**，持续速度是**每分钟 26.43 张**。按 L4 会话记录的每小时 2.73 个计算单元算，这段时间大约用了 3.51 个单元。提示词编码、模型加载、第一组，以及单独做的原版模型对比，都不在其中。

</details>

权重快照是 `0d203f806e99f4979d26ea3d19f60a7bd4f2292b`。DiffSynth 锁定在 `040ba98b3769726bb0df9f6ad253b901b9362af8`。续训之前，训练程序会检查六个上游源文件的哈希、关键软件包的版本、有序的照片清单和说明元数据。每个检查点都包含适配器参数、AdamW 状态、调度器状态、随机数状态，以及在当前轮里的准确位置。Drive 上的副本附有校验和清单。这个便携的适配器可以直接加载到同一个基础快照上，不需要加载优化器。

这篇文章的资源里只有汇总数据和生成的图像。每张照片的说明、训练像素和目录标识符都留在私有实验里。样本索引记录了每条提示词、种子、PNG 哈希、RGB 像素哈希和检索结果。方法包里有清空输出的训练笔记本、导出程序、写说明的程序、训练程序、采样程序、作图脚本、测量结果、锁定的版本号和软件包版本。[样本索引，CSV]({{ '/assets/data/photo-lora/samples.csv' | relative_url }}) · [方法与测量数据，ZIP]({{ '/assets/data/photo-lora/methods.zip' | relative_url }}) · [训练测量结果，JSON]({{ '/assets/data/photo-lora/measurements.json' | relative_url }})

我从一条湿漉漉的街道开始，最后惦记着一列不见了的火车。这个适配器可以留住一只猫的剪影，可以改变湖面上的光，也可以把火车头变成远处的一个小点。损失曲线告诉我优化器表现如何。把同一份噪声画出的两张图放在一起，我才看清自己究竟拿什么换了什么。

[模型与许可证](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design) · [锁定的推理流水线](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/pipelines/ming_image.py) · [调度器与训练权重](https://github.com/modelscope/DiffSynth-Studio/blob/040ba98b3769726bb0df9f6ad253b901b9362af8/diffsynth/diffusion/flow_match.py) · [Accelerate 检查点](https://huggingface.co/docs/accelerate/usage_guides/checkpoint)
