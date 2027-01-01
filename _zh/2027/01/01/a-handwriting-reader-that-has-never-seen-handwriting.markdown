---
layout: post
title: "一个从没见过手写字的手写识别器"
summary: "写一个汉字，让三个小小的识别器来认。它们只学过印刷体的笔画图。"
description: >-
  它从印刷体笔画图和编造出来的潦草字里学了 9,574 个汉字，真人手写的字，第一次就认对 81%。写一个字，看三个识别器怎么判断。
image: /assets/social/a-handwriting-reader-that-has-never-seen-handwriting.png
date: 2027-01-01 01:00:00 -0500
tags: [Chinese, handwriting recognition, heuristic learning, neural networks, hanzi, machine learning, WebAssembly]
excerpt: >-
  写一个汉字，三个识别器会来认。它们都没见过真人写的字，学的只是每个字一张的印刷体笔画图，还有程序编造出来的潦草字。
links:
  - title: 代码
    url: https://github.com/Sir-Teo/blogs/tree/main/_tools/handwriting
  - title: 笔画图
    url: https://github.com/skishore/makemeahanzi
styles:
  - /assets/css/quiet.css
  - /assets/css/handwriting.css
scripts:
  - /assets/js/handwriting.js
words: [handwriting]
---

在方框里写一个汉字。这个网页认识 9,574 个字，学的时候却没见过任何人的笔迹。

<figure class="fig wide quiet hz" id="hz-pad" data-src="{{ '/assets/data/handwriting/' | relative_url }}">
  <div class="hz-body"></div>
  <figcaption>大字是三个识别器合起来的答案。哪个变成橙色，就说明它有不同意见。点一个字就能留下它，接着写下一个。一切都在你的浏览器里运行，你写的字不会传出去。</figcaption>
</figure>

我拿 60,000 个真人在屏幕上写的字考过它，第一次就猜对的占 81%。我手里还有一个能做到 97% 的版本，但不能放在这里。

看你写字的有三个识别器。**规则**数的是笔往哪边走、走在哪里。一个小神经网络跟着**笔的路线**走，另一个看写完后的**图像**。先描一遍<a class="act" href="#hz-pad" data-go='{"char":"永"}'>永</a>，再像签收快递那样飞快地写一遍，看它们怎么吵起来。

## 规则不是人写的 {#nobody-wrote-the-rules}

至少不是我写的。我试了翁家翌所说的[启发式学习](https://trinkle23897.github.io/beating-neural-nets/)：让一个 AI 智能体写程序，运行，读自己的错误，再改代码。神经网络靠微调几百万个数字来进步，这里进步的是源代码。

我给了 Claude 20 万张手写字的小图片。它的第一个程序把每个字跟样例一点一点地叠着比，认对了 13%。按**下一次**，看看后来发生了什么。

<figure class="fig wide quiet hz" id="hz-climb">
  <div class="hz-body"></div>
  <figcaption>每个点是一次改写，分数来自它没学过的练习字。橙点是第一轮写完的程序去认屏幕上写的字。空心点是试过又放弃的主意。</figcaption>
</figure>

改了十次，到了 93%，封存的测试给出 95.5%。然后我拿真人在屏幕上写的字给它认，只剩 <a class="act" href="#hz-climb" data-go='"fall"'>58.5%</a>。

第一次的测试太客气了。里面有几千张图片跟样例一模一样。95.5% 里已经去掉了这些，但剩下的很多看起来是同一个人把同一个字又写了一遍。Claude 把相似的笔迹整组拿掉以后，分数其实早就掉到了 71%。

所以第二轮从笔画重新开始，并且也用一批从没学过的来源来打分。最好的主意都来自读错题。有一批 232 个错字，问题是小小的点淹没在长长的线里。解决办法是把字切成一段段直线，不管多长，<a class="act" href="#hz-climb" data-go='"pieces"'>每段只算一次</a>。听起来更聪明的主意，比如<a class="act" href="#hz-climb" data-go='"marks"'>跟 4,000 个地标字比较</a>，一点用也没有。

## 规则在看什么 {#what-the-rules-look-at}

先收拾干净：按墨迹把字放到正中，把拥挤的地方撑开。然后在 64 个位置上问，笔在往哪个方向走。拐角，还有并排的线，也这样问一遍。这样得到 5,856 个数，再压缩成 200 个，跟每个字的平均值比较。

选<a class="act" href="#hz-why" data-go='{"char":"己","rival":"已"}'>己和已</a>来比一比，它们的差别在于最后一笔从多高的地方起笔。这里起笔那一段是橙色的：单看它，答案会是“已”，是其余的笔画把它压了下去。你也可以在上面写个字，再选**你写的字**。

<figure class="fig wide quiet hz" id="hz-why">
  <div class="hz-body"></div>
  <figcaption>左边是收拾过的字。我每次拿掉一段，看领先优势少了多少。蓝色的段帮了赢家，橙色的帮了对手。右边是笔的八个方向，每个方向一张小图。</figcaption>
</figure>

我喜欢规则的这一点。要是它把<a class="act" href="#hz-why" data-go='{"char":"土","rival":"士"}'>土和士</a>认反了，我能指出是哪一笔惹的祸。

## 好的那个为什么不在这里 {#why-the-good-one-isnt-here}

能做到 97% 的版本，学的是华南理工大学一个实验室收集的[真人手写字](https://github.com/HCIILAB/IME_Test)。实验室写明这些数据“publicly available for academic research usage”，也就是公开供学术研究使用，但没说能不能发布从中学出来的识别器，所以我没有发布。

笔画图的条款就清楚多了。1999 年，台湾的字体公司文鼎用一份许可证放出了几款字体，谁都可以修改，也可以再传给别人。[Make Me a Hanzi](https://github.com/skishore/makemeahanzi) 把其中两款做成了每一笔都分开的图。这样我每个字有了一张工整的图，手写字却一个也没有。

那就让程序编。它把笔画弄弯，去掉钩，挪动部件，把几笔连成一笔，有时还打乱笔顺。把**潦草程度**往右拖。

<figure class="fig wide quiet hz" id="hz-hands">
  <div class="hz-body"></div>
  <figcaption>同一张图编出的十二个字，用的就是出练习题的那段代码。下面是网页认出的字。练习题的潦草程度最高到 2.3 左右。点一个字，把它放到写字板上。</figcaption>
</figure>

规则用 67 万个这样的字算出了平均值。两个网络各看了大约三百万个。

## 规则赢了 {#the-rules-won}

大家都能学真人手写字的时候，网络胜过规则，简体字上是 96.9% 对 95.9%。只能学编出来的字时，结果反了过来：60,000 个字里，规则认对 76%，两个网络合起来认对 71%。

我猜网络把我编的潦草学得太认真了。凡是能区分样例的东西它们都学，包括真人根本没有的习惯。规则只能数它本来就要数的东西。规则还抢跑了一步：Claude 决定数什么的时候，读的是真人手写字上的真实错误。这些字不在网页加载的文件里，但它们教会的东西留在了代码里。

光靠哪一边都不够。看看<a class="act" href="#hz-agree" data-go='{"tab":2}'>连笔字</a>，写的人笔不离纸，几笔连成一笔。

<figure class="fig wide quiet hz" id="hz-agree">
  <div class="hz-body"></div>
  <figcaption>测试里网页认识的 58,501 个字，画成 2,000 个点。工整的字至少有标准笔画数的 95%，连笔字不到 70%。“网络”指两个网络合起来。</figcaption>
</figure>

连笔字上，两边说出同一个字的时候不到一半。一旦说的一样，91% 是对的。把它们的分数加起来，连笔字能认对 69%，只靠规则是 61%。

## 大家考同一份卷子 {#the-same-test}

2015 年，那个实验室用这样的字测了[六款安卓手写输入法](https://arxiv.org/abs/1506.00176)。这是一把尺子，虽然有点旧。

<figure class="fig wide quiet hz" id="hz-ladder">
  <div class="hz-body"></div>
  <figcaption>每组 20,000 个字里第一次就猜对的比例。论文只用首字母称呼这些输入法，我就用字母代替。第一轮的程序只考了 1,500 个字的样本。</figcaption>
</figure>

简体字上，这个网页胜过六款里的两款。不能发布的那个胜过所有六款，不过它学的字和测试来自同一批收集，那些输入法可能没有这个便利。今天买到的手机上的输入法，我没找到分数。要我打赌，我押手机。

两个版本用的是同样的规则、同一类网络、同一份测试，差了大约 16 个百分点。一部分是因为大小和训练时间，但我觉得大部分是因为别人的笔迹。代码我一个下午就能改，一个陌生人怎么写“我”，我还是编不出来。

<details class="methods" markdown="1">
<summary>数据、条款、测试，以及我不知道的事</summary>

**这个网页学了什么。** 每个字一套笔画中线，一共 9,574 个字，来自 [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) 2.0.1。它源自 Make Me a Hanzi 和文鼎的字体，使用[文鼎公众授权书（Arphic Public License）]({{ '/assets/data/handwriting/ARPHICPL.TXT' | relative_url }})。识别器文件由这些中线做成，所以我也[用同一份许可证分享]({{ '/assets/data/handwriting/README.txt' | relative_url }})。这里的网络都没有向见过真人手写字的网络学过答案。

**真人手写字用在了哪里。** 第二轮里，规则要量什么，是对着真人手写字设计的。我还用 9,000 个真人手写字来决定练习题该多潦草，以及每个识别器占多少分量。所以设计见过手写字，平均值和权重没有见过。

**测试。** SCUT-onHCCTestDB 的简体、繁体和混合三组，各取第 5 部分，每组 20,000 个字。这个网页的识别器在一切定下来之后只考了一次。更早的版本考过同一部分好几次，所以对这套方法来说，它已经不是全新的测试。繁体组里有 5%、混合组里有 2% 的字这个网页不认识，都算错。正确的字排在前五个猜测里的占 92%。

**上面的写字板**在难分高下时会稍微偏向常用字，分数里没有算这一点。单独来看：规则 76.5%，笔的路线 64.6%，图像 59.6%。

**97% 的版本**在简体上是 97.24%，繁体 97.72%，混合组 97.32%。它学的是同一批收集的第 1 到第 4 部分，去掉了完全相同的字，所以两边可能有同一些人写的字。它还学了 AI.FREE Team 的[繁体中文手写数据集](https://github.com/AI-FREE-Team/Traditional-Chinese-Handwriting-Dataset)（CC BY-NC-SA 4.0），第一轮用的也是这个数据集。这个版本没有发布。

**每一次改写。** 第一轮的分数来自去掉重复图片的练习图，第二轮来自没参与学习的一个来源的 6,000 个字。第二轮的第 6、7 步是在加回“变化”那一步之前打的分。我用这些练习字来比较主意，所以分数会稍微偏高。零点一二的提升可能只是运气。

**大小。** 规则 1.1 MB，最先开始认字。两个网络再加 2.9 MB。引擎是编译成 WebAssembly 的 C 代码。

**连笔**是拿笔画数跟笔画图比出来的。有人会漏写笔画，也有人写的是另一种字形。

</details>

<p class="credit">笔画图：Make Me a Hanzi 和 hanzi-writer-data，源自文鼎科技的字体，© 1999 Arphic Technology Co., Ltd. 测试字：华南理工大学 HCII Lab，这里没有展示或收录任何一个。输入法分数：Qiu、Jin、Dai、Zhang 和 Li，2015。词频：jieba（MIT）和 OpenCC（Apache 2.0）。</p>
