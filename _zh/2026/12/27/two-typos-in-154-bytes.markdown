---
layout: post
title: "154 字节的数字识别程序，敲错两次又对了"
summary: "敲错一个字符，准确率掉了 32 个百分点。再敲错一个，所有答案都回来了，连错的也一样。"
description: >-
  Miles Cranmer 用 154 字节在 MNIST 上做到了 95.11% 的准确率。敲错一个字符就掉了 32 个百分点。你可以在浏览器里试遍 5,244 种单字符改法，也可以自己写个数字。
image: /assets/social/two-typos-in-154-bytes.png
date: 2026-12-27 15:45:00 -0500
tags: [MNIST, NumPy, machine learning, FFT, integer overflow, code golf, PySR, Miles Cranmer]
excerpt: >-
  我抄了一个很短的数字识别程序，敲错一个键就把它弄坏了。后来发现，有两对字符，各自调换一下位置，结果丝毫不变。我试过的每一种单字符替换，你都可以在这里试一遍。你也可以让程序认认你的字。
links:
  - title: Cranmer 的原帖
    url: https://x.com/MilesCranmer/status/2137236204248764563
  - title: 实验脚本
    url: https://github.com/Sir-Teo/blogs/tree/9eb61f473ad51db3ebc545a731d80b9f92023614/_tools/mnist
styles:
  - /assets/css/quiet.css
  - /assets/css/mnist.css
  - /assets/css/mnist-bits.css
scripts:
  - /assets/js/mnist-model.js
  - /assets/js/mnist-bits.js
  - /assets/js/mnist.js
words: [mnist, mnist-bits]
---

我把 [Miles Cranmer 的数字识别程序](https://x.com/MilesCranmer/status/2137236204248764563)里一个 `0` 改成了 `G`。拿 [MNIST 测试集](https://keras.io/api/datasets/mnist/)里的 10,000 个手写数字一试，准确率从 95.11% 跌到了 63.05%。

我没改回来，又把紧挨着的那个 `G` 改成了 `0`。这下所有答案都跟原来一模一样，连答错的 489 个也一样。

先<a class="act" href="#mn-typos" data-go='{"edit":1}'>改错一处</a>。看 7 下半截的橙色爬到了多高，再看 0、1、2、3。这四个数字，程序反倒都认得更准了。也可以在小方格里写个数字，让你的字也经历一遍这两处错。

<figure class="fig wide quiet mn" id="mn-typos" data-src="{{ '/assets/data/mnist.json' | relative_url }}">
  <div class="mn-body"></div>
  <figcaption>一个点代表一张测试图。蓝色表示认对了，橙色表示认错了。点一个大数字，看看程序最常把它错认成什么，以及每个版本怎么认下方的例子。</figcaption>
</figure>

原来的程序认对了 958 个 7。改错一处后，只认对了 177 个。光是把 7 认成 3，就有 421 次。再<a class="act" href="#mn-typos" data-go='{"edit":2}'>改错第二处</a>，这些橙点就退回去了。

程序就这么长。把每个像素的墨色深浅填进一个 28 × 28 的数组，取名 `X`。跑完下面几行，`p` 就是它猜的数字。

```python
from numpy import*
d=gradient
p=argmin([*b"+0GZe1hI-YUmra./_J&UyWxx=xq3f+2_e|#p&fw&0 &SsG-R.b%]Ho@9P"]**c_[11:21]@fft.irfftn(X*d(d(X))).T[:,:3].flat[:57])
```

去掉原帖里 `@` 后的换行，文件末尾也不换行，我数出来是 154 字节。这里算的是 Python 源码，权重也在里面。你得自己备好 NumPy、Python 和处理过的图片。Cranmer 说，找到这段程序的功臣是 Astra 和 [PySR](https://github.com/astroautomata/PySR)。

## 一个 0 有多重 {#what-the-zero-weighs}

程序从笔迹里量出 57 个数，跟引号里的 57 个字符一一对应。每个字符都给出十个权重，分别用来给 0 到 9 打分。

比如要给 7 打分，就把每个测量值乘上它给 7 的权重，再把这 57 项加起来。十个数字里，得分**最低**的胜出。

拿第二个字符 `0` 来看。它的字节值是 48。给数字 0 打分时，权重是 $$48^{11}$$。给数字 1 打分时，权重是 $$48^{12}$$。轮到 5 时，权重是 $$48^{16}$$，程序算出来却是**零**。

最后这一步值得手算一遍。因为 $$48 = 3 \times 2^4$$，所以它的十六次方是 $$3^{16} \times 2^{64}$$。二进制的低 64 位全是零。[NumPy 只保留这 64 位](https://numpy.org/doc/stable/user/basics.types.html#overflow-errors)，把其中最高的一位当作符号位。48 的更高次幂也都变成了零。

把指数<a class="act" href="#mn-bits" data-go='{"from":15,"power":16}'>从 15 拖到 16</a>。看看最后几根蓝线怎么越过了中线。

<figure class="fig wide quiet mn" id="mn-bits">
  <div class="mn-body"></div>
  <figcaption>每根长线代表二进制里的一个 1。程序只保留右边的 64 位。每多乘一次 48，末尾就多四个零。换成字符 G，字节值是 71，乘多少次都还是奇数。</figcaption>
</figure>

我以前[测过舍入对手写权重的影响]({{ site.baseurl }}/zh{% post_url 2026-11-26-programming-in-weight-space %})。这回我先试着用浮点数算幂，这样再大的幂也装得下。程序只认对了 12.22%。我又试了另一种顺序。先用 64 位有符号整数算完幂，再把算出来的权重舍入成 32 位浮点数。这回 10,000 个预测一个都没变。关键在于**什么时候**舍入。

## 为什么再错一次就好了 {#why-the-second-typo-works}

再看图片这头。`gradient(X)` 量的是往下走和往右走时墨色的变化。再调一次 [gradient](https://numpy.org/doc/stable/reference/generated/numpy.gradient.html) 就有意思了。NumPy 看到的是两张叠在一起的图。它在每张图上纵着量、横着量，还要量**从一张图到另一张图的变化**。这一摞只有两张图，所以两头算出的差相同。

这就得到了六张图。每张图都逐像素乘上原图的墨色值，笔画以外的部分就抹掉了。接着，`irfftn` 做一次傅里叶逆变换，把六张图混合成一串数。程序只留前 57 个。

在下面<a class="act" href="#mn-features" data-go='{"next":1,"rows":[2,3]}'>换个数字</a>，盯着第 2 和第 3 个测量值。它俩一直同步变，连显示的最后一位小数都一样。

<figure class="fig wide quiet mn" id="mn-features">
  <div class="mn-body"></div>
  <figcaption>六张图都已乘上原图的墨色值。蓝色为正，橙色为负。条形图画出前六个测量值，顺序和字符串里的字符一一对应。</figcaption>
</figure>

看上面三排图。算第 2 个测量值时，傅里叶逆变换给三排图乘的系数分别是 0°、120° 和 240° 的余弦。算第 3 个时，换成 0°、240° 和 480°。

角度换了，算出来的三个系数却一模一样，都是 **1、−½、−½**。

把这个共同的测量值记作 $$m$$。给任意一个数字打分时，这两个字符合起来贡献的分数都是

<div class="math-display" data-tex="w_{0}m + w_{G}m = (w_{0}+w_{G})m."></div>

写成 `GG`，我把 `G` 的权重算了两遍。改成 `G0`，缺的那个权重就回来了。两个权重乘的都是同一个 $$m$$，谁先谁后都一样。

字符串里两个不同的字符互换位置，一共有 1,578 种换法。我全试了。只有另一种换法也能让 10,000 个预测原封不动，就是把第 5 和第 6 个测量值对应的 `e` 和 `1` 对调。

下面是一张 7 的十个总分。<a class="act" href="#mn-race" data-go='{"digit":7,"edit":1}'>敲错第一处</a>，有五个往左滑，3 刚好抢在 2 前面。<a class="act" href="#mn-race" data-go='{"digit":7,"edit":2}'>再敲错第二处</a>，它们又都回到了原处。

<figure class="fig wide quiet mn" id="mn-race">
  <div class="mn-body"></div>
  <figcaption>每个可能的答案占一条跑道，总分最低的胜出。空心点是原程序算出的总分，实心点是现在的总分。每张图的刻度各不相同。</figcaption>
</figure>

## 敲错一个字符，最坏能差到哪儿去？ {#how-bad-can-one-typo-be}

我把字符串里的每个字符都换了一遍。凡是能放进双引号、不用转义的可打印 ASCII 字符，除了原字符，我都试了。这样一共有 5,244 个版本，每个都还是 154 字节。

试试把<a class="act" href="#mn-edits" data-go='{"position":1,"to":"&gt;"}'>第一个 <code>+</code> 改成 <code>&gt;</code></a>。再试试把<a class="act" href="#mn-edits" data-go='{"position":42,"to":","}'>第 42 位的空格改成逗号</a>。也可以随便选一个字符，换成你想敲的。

<figure class="fig wide quiet mn" id="mn-edits">
  <div class="mn-body"></div>
  <figcaption>橙色越深，认错的越多。程序里每个字符的深浅，取的是这个位置 92 种改法的中位数。蓝色的键比原版更准。散点图里一列是一个位置，一个点是一种改法跑完 10,000 张图的结果。点一个点就能选中它。</figcaption>
</figure>

换成 `>` 后，程序**把 9,197 张图都认成了 8**。回头看看<a class="act" href="#mn-features" data-go='{"rows":[1]}'>前六个测量值</a>里的第一根横条。选哪个数字，它都朝左。其实，10,000 张图的第一个测量值全是负数。这一改，给 8 打分时用的第一个权重从负数变成了正数。乘出来一个很大的负数，谁的分数最低谁赢，8 一上来就占了便宜。最后只认对了 1,772 张。

换成逗号，认对了 9,520 张，比原版多九张。它纠正了 48 个错误，又添了 39 个新错。

这次测试有七种改法赢了原版。真要拿来用，我可不敢轻易换上那个逗号。我看了几千个分数才把它挑出来。再拿同一批图片说它有进步，哪有说服力？

## 这串字符值多少？ {#how-much-does-the-string-buy}

我扔掉了字符串，保留量出 57 个数的那部分，用 60,000 张训练图拟合了十个普通的加权和。这样，每个数字都可以有自己的一套权重，不必再按乘方的规矩来。

在同一个测试集上，准确率到了 **97.48%**。代价是要单独存下 570 个系数和十个偏置。那一小串字符只差 2.37 个百分点。

然后我去掉了乘以 `X` 这一步，从头拟合权重。准确率降到了 **86.58%**。少了这次乘法，剩下的求差、用余弦混合、求和都是线性运算。对于某个像素，墨色每加深一个单位，分数的变化量就固定了。乘上 `X`，这个像素的墨色深浅就能决定周围的变化该占多大分量。

## 把纸挪一挪 {#move-the-paper}

MNIST 帮了程序一个忙。我算了一遍每张测试图上笔迹的重心。所有重心离（14，14）横竖都不超过半个像素。我把每个数字往下挪了三个像素，上面空出来的地方补白。准确率跌到了 53.56%。

点<a class="act" href="#mn-draw" data-go='{"digit":2,"at":[0,3]}'>正中心往下数第三格</a>。这个 2 的笔画一个像素都没少，程序却把它认成了 0。打开<a class="act" href="#mn-draw" data-go='{"digit":2,"at":[0,3],"center":true}'>重新居中</a>，2 就回来了。你也可以自己写个数字，看看它挪到哪里会被认错。

<figure class="fig wide quiet mn" id="mn-draw" data-src="{{ '/assets/data/mnist-shifts.json' | relative_url }}">
  <div class="mn-body"></div>
  <figcaption>从中心出发，每走一格，笔迹就朝那个方向挪一个像素。格子里的数字是程序对这张图的预测，蓝色越深，程序在全部 10,000 张图上的准确率越高。点格子或用方向键移动。</figcaption>
</figure>

我担心只是因为挪动时切掉了字的下半截。于是我单看了笔迹一点没少的 7,630 张图。准确率照样从 95.09% 跌到了 53.55%。只靠画面里还看得见的笔迹来重新居中，整个测试集的准确率就回到了 94.83%。

我把每张图都挪了 81 个位置。最难认的是左上角，<a class="act" href="#mn-draw" data-go='{"at":[-4,-4]}'>往左、往上各挪四个像素</a>。准确率只剩 5.62%。重新居中后，同一批图又回到了 94.97%。

在程序里，只要把 `G` 往左挪一格，我就能把 `0` 往右挪一格，什么事都没有。纸上的 2 往下挪三格，程序就认不出来了。154 字节之所以够用，有一部分功劳得算在当初把字摆正的人头上。

<details class="methods" markdown="1">
<summary>我怎么做测试，又怎么核对计算</summary>

**数据。** 我用[实验脚本](https://github.com/Sir-Teo/blogs/tree/9eb61f473ad51db3ebc545a731d80b9f92023614/_tools/mnist)跑了 Keras 的 MNIST 压缩包里的 10,000 张测试图。像素值是 0 到 255 的无符号字节。原样运行那几行代码和批量计算，得到的每一个预测都一致。我测的是原帖给出的字符串。我不知道搜索这串字符时用过哪些样本，也没核实它是否打破了最短程序的纪录。

**乘方。** 570 个幂里，有 544 个超出了 64 位有符号整数的上限。保持图像处理不变，改用 64 位无符号整数算幂，准确率是 3.27%。改用 32 位有符号整数，准确率是 8.08%。浏览器里用的是 `BigInt.asIntN`，所有权重都除以同一个正数 $$2^{63}$$。我在整个测试集上逐一核对了浏览器和 NumPy 的预测。

**傅里叶变换的下标。** 第二次求梯度，得到的数组形状是（3，2，28，28）。[NumPy 的实数傅里叶逆变换](https://numpy.org/doc/stable/reference/generated/numpy.fft.irfftn.html)默认把最后一维的长度设为 $$2(28-1)=54$$。转置会把各维的顺序反过来。切片每次保留三行，长度为 3 的那一维下标变得最快。对于第 2 和第 3 个测量值，两个空间下标都为零，所以差别只在三排图片各自所用的角度。两次求和时，输入图片除首尾两列以外的各列都算两次。第 5 和第 6 个测量值用同样的余弦值，只是每排都要减去第二张图。

**冗余。** 这个 10,000 × 57 的测量矩阵，秩是 46。除了两对重复的测量值，还有一条规律。每六个数分一组，九个完整的组里，每组最后三个数的和都为零。把这三个傅里叶变换的结果加起来，后两排图片的贡献就抵消了。第一排算的是两张相同图片的差，贡献也是零。

**替换和对照实验。** 我排除了双引号和反斜杠，跳过原字符，位置从 1 开始数。把各种改法认对的张数排个序，中位数是 9,215。每次重新拟合时，我先用训练集的统计量把 57 列分别标准化，再拟合带截距和 L2 惩罚项的多项逻辑回归，惩罚强度用 scikit-learn 的默认值。两次拟合都用上了全部 60,000 张训练图。平移时只挪整数个像素，空处补零。重新居中时，把剩下笔迹的重心往（14，14）挪，校正量取整到最近的像素。

</details>
