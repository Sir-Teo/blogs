---
layout: post
title: "每种 AI 订阅到底能买到什么"
summary: "就算再也不发一条提示词，我买的 AI 套餐里还剩下哪些东西？"
description: >-
  Google、Anthropic 和 OpenAI 一共十二种个人付费 AI 套餐，每月 $5 到 $500。我给里面的每项权益、每笔额度和每份 token 配额都标了价。
tags: [claude, chatgpt, gemini, pricing, api-credits, subscriptions]
image: /assets/social/what-every-ai-subscription-actually-buys-you.png
date: 2026-12-11 11:30:00 -0500
excerpt: >-
  $19.99 的 Google AI Pro，你一句话还没问，就已经附带了单买要 $83.95 的服务；Anthropic 和 OpenAI 那些 $100 到 $500 的套餐，则把月费一分不少地用 API 额度还给你。我坐下来，把十二种套餐一分一分算清楚。
styles:
  - /assets/css/ai-subscriptions.css
scripts:
  - /assets/js/ai-subscriptions.js
words: [ai-subscriptions]
---
下面这些，你现在已经在付钱的有哪些？点一点，看看每种 AI 套餐实际要你掏多少。

<figure class="fig wide ais ais-open" id="ai-bills" data-ais="bills" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 560px">
  <div class="ais-body"></div>
  <figcaption>2026 年 12 月 11 日的美国标价。每种套餐的月费，减去它能替你省掉的账单。红线是原价，绿色表示省下的比月费还多。API 额度只能用在同一家公司的 API 上。Pro 500 超出了刻度。</figcaption>
</figure>

点一下<a class="act" href="#ai-bills" data-do="google">存储、YouTube、Health、Home 和 Colab</a>，Google $19.99 的套餐每月反而让你省下 $38.97。点一下<a class="act" href="#ai-bills" data-do="api">$200 的 API 调用</a>，Anthropic 和 OpenAI 有四种套餐降到 $0。再试试看，能不能让 Claude Pro 或 ChatGPT Plus 动一动。

要是明天起我一条提示词都不发了，现在订的 AI 套餐里，还有哪些东西我愿意继续掏钱买？翻完自己的 [OpenAI 数据]({{ site.baseurl }}/zh{% post_url 2026-11-15-reading-my-own-openai-export %})和 [Google 数据]({{ site.baseurl }}/zh{% post_url 2026-11-24-reading-my-own-google-export %})之后，我开始好奇这件事。按价格排一排，几家的套餐看着都差不多。有入门档，有 $20 档、$100 档和 $200 档。

拿 $19.99 的 [Google AI Pro](https://gemini.google/subscriptions/) 来说，我一个字还没输入，光是附带的权益，按零售价算就有 $83.95。[Claude Ultra](https://claude.com/pricing) 和 [ChatGPT Pro 200](https://openai.com/chatgpt/pricing/) 每月收 $200，给你 $200 的开发者 API 额度。这笔钱到底能抵掉多少开销，得看额度到期前你能用掉多少。

我按 2026 年 12 月的价格，给 Google、Anthropic 和 OpenAI 十二种个人付费套餐里的每一项都算了笔账。有零售价的东西单独算，token 配额能值多少钱另外估。

## 衡量一份订阅的三种口径 {#three-ways-to-measure-a-subscription}

<figure class="fig wide ais" id="ai-landscape" data-ais="landscape" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 501px">
  <div class="ais-body"></div>
  <figcaption>每个球是一种套餐。立方体的底面上，X 轴是月费，Y 轴是算力和媒体价值，都用对数刻度；高度（Z 轴）是零售保底价值。拖动可以旋转，点一个球可以看它的账单。2D 前沿图和堆叠条形图画的是同样的套餐。</figcaption>
</figure>

给 AI 套餐算账，最容易骗到自己的，就是把等同现金的权益和理论上的用量上限加成一个数。我把它们分成三本账。

**零售保底**只算那些本来就能按公开标价单独买到的东西：API 额度、按每 TB $5 的通行消费价计算的云存储、YouTube Premium、Google Health Premium、Google Home Premium，以及 [Google Colab](https://colab.research.google.com/signup) 的 GPU 计算单元。

往上一层是**实际使用**，也就是一个每天都用的活跃用户在媒体生成和编程智能体上真正会用掉多少。再往上是**拉满上限**，也就是按官方 API 标价把所有配额全部用光。

拖动上面的 3D 立方体，可以看到三家公司在空间里分得有多开。Anthropic 和 OpenAI 所有低于 $100 的套餐都贴在 `Z = $0` 的地板上，Google 的套餐都浮在地板上方，AI Plus 只高出一点，Ultra 两档由高高的竖线撑着。

切换到<a class="act" href="#ai-landscape" data-do="layer-hard">零售保底</a>，整个市场只有三种套餐是零：ChatGPT Go、ChatGPT Plus 和 Claude Pro。Google AI Pro 光靠有零售标价的东西就达到自身价格的 4.20×，打开<a class="act" href="#ai-landscape" data-do="toggle-annual">年付</a>（折合每月 $16.67）后升到 5.04×。

想直接看清回报倍数，可以切到 <a class="act" href="#ai-landscape" data-do="view-scatter">2D 前沿图</a>。每条斜线代表一个固定的回报倍数，从刚好回本一直到 50×。按实际使用算，<a class="act" href="#ai-landscape" data-do="plan-google-ai-ultra-20x">Google AI Ultra 20x</a> 一路升到每月 $3,982（19.9×），<a class="act" href="#ai-landscape" data-do="plan-chatgpt-go">ChatGPT Go</a> 是 $18（2.25×）。

## 每一块钱到底去了哪里 {#where-each-dollar-actually-goes}

<figure class="fig wide ais" id="ai-anatomy" data-ais="anatomy" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 464px">
  <div class="ais-body"></div>
  <figcaption>左边是月费，右边是它换来的东西，每次看一个价位。<span class="only-hover">把鼠标移到</span><span class="only-touch">点一下</span>某个套餐或类别，可以单独看它的流向。从 $100 档起还有两个开关：一个换成 Google 旧的 $10/TB 存储标价，一个换成 Ultra 半价的 Veo 3.1 Lite 视频。</figcaption>
</figure>

看过钱在同一个价位里怎样散开，就很难再忽略各家捆绑的差距。先看<a class="act" href="#ai-anatomy" data-do="20-hard">打开“零售保底”的 $20 档</a>。Claude Pro 和 ChatGPT Plus 那边什么都没流出来。

Google AI Pro 则把一根 $19.99 的管子分成六股：$10 的 Gemini API 额度；5 TB 家庭云存储（$24.99，也是每 TB $5，和苹果卖 iCloud+ 存储的价格一样，我的[苹果照片图库]({{ site.baseurl }}/zh{% post_url 2026-12-01-reading-my-own-apple-photos-library %})就放在那里）；YouTube Premium Lite（$8.99）；Google Health Premium（$9.99）；Google Home Premium Standard（$10）；还有 200 个 Colab GPU 计算单元（$19.98）。

逐项核对的时候，我才发现有两件事今年已经变了。第一，Google 不再单独出售 200 GB 以上的个人存储，2 TB 到 30 TB 全部并进了 AI 套餐。Ultra 的 20 TB 和 30 TB，我按每 TB $5 保守估价（$99.99 和 $149.99）。你也可以打开<a class="act" href="#ai-anatomy" data-do="legacy-storage">旧存储价</a>，看看换成 Google 以前的标价 $199.99 和 $299.99 会怎样。

第二，OpenAI 的 Sora 没了：个人版视频应用 4 月关停，Sora 2 API 9 月下线，独立的 Atlas 浏览器也并回了 ChatGPT Work。于是 OpenAI 各档套餐附带的视频价值全部归零，赛道上只剩 Google Flow 一个视频生成器。

最奇怪的错位出现在<a class="act" href="#ai-anatomy" data-do="budget-hard">入门档</a>。Google AI Plus 只要 $4.99，没有广告，送 400 GB 存储和 200 点 Flow 点数（能生成 20 段 Veo 3.1 Lite 视频，按 Vertex AI 的 API 价值 $8），用的是 Gemini 4 Hydrogen（每百万 token $1.50/$7.50）。ChatGPT Go 要 $8.00，在美国可能出现广告，而且只能用 GPT-6 Luna（每百万 token $0.10/$0.50）。

往上看 <a class="act" href="#ai-anatomy" data-do="200-real">$200 档</a>，再打开 <a class="act" href="#ai-anatomy" data-do="veo-discount">Ultra 5 点 Veo</a>：Google AI Ultra 20x 把 Veo 3.1 Lite 从每段 10 点降到 5 点，每月 25,000 点 Flow 点数折算成 Vertex AI 视频，价值就从 $1,000 变成 $2,000。这还没算 $506.93 的零售权益。

## 为什么 47× 的 token 倍数在现实里会缩水 {#why-47-token-multipliers-shrink-in-real-life}

<figure class="fig wide ais" id="ai-compute" data-ais="compute" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 486px">
  <div class="ais-body"></div>
  <figcaption>每种套餐一个月的配额，按 API 价格折算。用平方根轴，$20 和 $500 的套餐才能放进同一张图。浅色长条是无缓存时的上限，深色部分是你实际会用掉的，会跟着两个滑块变。红线是月费。带刻痕的套餐有五小时限制。</figcaption>
</figure>

纸面上，$20 的 Claude Pro 能换回 $737 的 API 算力（37×），$200 的 Google Ultra 20x 能换回 $9,483（单算力一项就有 47×），好得不像真的。

这些数字来自 [Wokey](https://wokey.ai/) 和 Remy 这样的独立配额追踪服务。它们用真实账号去跑，再按官方不含缓存的 API 价目折算，每周大致是：Claude Pro $170（2590 万 token），ChatGPT Plus $53（640 万 token），Google AI Pro 的 Neon 和 Hydrogen 额度池 $121，Claude Ultra $1,590，Google Ultra 20x 在 Antigravity 里 $2,190。

现实中，你永远拿不满无缓存的上限。你要睡觉，要开会，就算是用得很猛的日子，通常也只有全天候满速的 30% 到 45%。更关键的是，编程智能体几乎每一轮都要重读同一个代码库的上下文，而**提示词缓存**（服务器直接复用已经处理过的前缀）能让三家的缓存输入价格都降低 90% 到 97.5%。

把滑块从<a class="act" href="#ai-compute" data-do="uncached">无缓存拉满</a>调到<a class="act" href="#ai-compute" data-do="cached-agent">日常开发（35% / 75%）</a>。按相应用量估算 API 花费，Claude Pro 从 $737 的上限降到 $175，Google Ultra 20x 从 $9,483 降到 $2,255。在这组设定下，按 token 买单的花费仍然是订阅费的 9× 到 11×。

这些长条里还藏着两个坑。点一下 <a class="act" href="#ai-compute" data-do="carbon-pool">Carbon 额度池</a>，看看把 $19.99 的 Google AI Pro 账号全部用在 Gemini 4 Carbon 上会怎样：它的配额权重更高，每月上限从 $524 掉到 $173。

再看长条上那些竖向的虚线刻痕：Claude Pro、Claude Max、ChatGPT Plus 和 Google AI Pro 都有滚动的五小时窗口，用完就把你锁在外面。OpenAI 从 ChatGPT Pro 100 起取消五小时限制，Anthropic 要等到 $200 且通过验证的 Claude Ultra 账号才取消。Google 则始终保留，连 AI Ultra 5x 和 Ultra 20x 也有五小时窗口。

你还可以切到 <a class="act" href="#ai-compute" data-do="rate-card">API 价格谱</a>，把 2026 年 12 月十二个模型的价格放在一起比较。

## $200 的 API 返还，以及结转的坑 {#the-200-api-rebate-and-the-rollover-catch}

<figure class="fig wide ais" id="ai-rebate" data-ais="rebate" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 492px">
  <div class="ais-body"></div>
  <figcaption>一年的 API 账单，对比两种额度：上面是 Anthropic 或 OpenAI 每月过期的 $200，下面是 Google Ultra 20x 可以结转的 $100。琥珀色是没用完就过期的额度，蓝色弧线把剩下的额度带到后面。<span class="only-hover">把鼠标移到</span><span class="only-touch">点一下</span>某个月，可以看当月的数字。</figcaption>
</figure>

月费一到 $100，账就完全换了一种算法。Claude Max（$100）和 Claude Ultra（$200）现在会把整份月费以 Claude Platform API 额度的形式还给你，OpenAI 的 ChatGPT Pro 100、Pro 200 和 Pro 500 也一样。Google 给得少一些：AI Pro $10，Ultra 5x $40，Ultra 20x $100，而且要先预存 $5，再到 Google AI Studio 里领取。

假设我每月的 API 开销都一样。选<a class="act" href="#ai-rebate" data-do="steady-200">稳定开发者（每月 $200，波动 0%）</a>。用完额度后，Claude Ultra 和 ChatGPT Pro 200 每月额外花费都是 $0。用上聊天、Claude Code 或 Codex Ultrafast，总账单还跟原来只用 API 时一样。

用量一旦忽高忽低，坑就露出来了。换成<a class="act" href="#ai-rebate" data-do="spiky-200">起伏型开发者（月均 $200，波动 85%）</a>，看琥珀色的部分怎样在淡月里一个个冒出来。业余项目和研究实验不会每三十天都消耗同样多的 token：淡月花 $90，赶上发布的那一周可能就花掉 $410。

Anthropic 和 OpenAI 在每个账单周期结束时清空没用完的订阅额度，也不让你拿它抵扣聊天或 Claude Code 的超额用量。所以在 $200 的套餐上，起伏型开发者平均每月有 $60 过期作废。

Google 的额度有效期是十二个月，淡月剩下的几美元会带到后面，每月 $100 全都用得上。不过 Google 的额度只有一半，所以即使每月作废 $60，$200 的套餐在这里仍然更便宜：每月净付 $60，Google 是 $100。

## 这些套餐对你到底值多少 {#what-the-plans-are-actually-worth-to-you}

<figure class="fig wide ais" id="ai-calculator" data-ais="calculator" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 583px">
  <div class="ais-body"></div>
  <figcaption>选一组预设，再去掉一项你用不上的权益。十二种套餐会按扣除月费后的估算价值重新排序。旁边的环形图显示排名第一的套餐里，每项权益贡献多少。</figcaption>
</figure>

$506.93 的零售保底价值拿来当标题很好看，可如果你家没有 Nest 摄像头，从不打开 Colab，照片早就存在别处，也不生成视频，它可没法替你交房租。真正重要的是**兑现价值**：每项附带的权益，最多只算到你确实会用的量。如果你只需要 2 TB 云存储，Google Ultra 的 30 TB 对你来说每月只值 $10，不值 $149.99。

多点几个预设，看排行榜实时洗牌。点<a class="act" href="#ai-calculator" data-do="coding-dev">纯编程工程师</a>（不要存储，不看 YouTube，每月 $120 的 API 花费，重度使用编程智能体）：Google 那一大包消费权益全都算不上了，**Claude Ultra**（每月 +$1,350）和 **Google AI Ultra 20x**（每月 +$1,355）只凭编程算力和 API 额度较量，最后只差五美元。

点<a class="act" href="#ai-calculator" data-do="family-user">家庭日常</a>（5 TB 存储、YouTube 家庭版、Nest 摄像头、少量编程）：Claude Max、Claude Ultra、ChatGPT Pro 200 和 Pro 500 全都栽进亏损，**Google AI Pro**（每月 +$170，9.5×）离 $99.99 的 Google AI Ultra 5x 只差 $3，价格却只有它的五分之一。

再试试<a class="act" href="#ai-calculator" data-do="api-founder">独立 AI 创业者</a>（每月 $250 的 API 花费，重度使用智能体）：**ChatGPT Pro 200** 险胜夺冠（每月 +$1,190），比 Google AI Ultra 20x 多 $1，比 Claude Ultra 多 $50。Claude Ultra 的 API 返还和它一样多，但没有语音和图像生成。换成 <a class="act" href="#ai-calculator" data-do="video-creator">AI 视频与创作</a>或<a class="act" href="#ai-calculator" data-do="student">省钱学生</a>，Google 又远远领先，主要原因是 Anthropic 和 OpenAI 根本不附带存储、Colab 这类带 GPU 的在线笔记本，也没有视频点数。

## 十二种套餐的完整账本 {#the-full-twelve-plan-ledger}

<figure class="fig wide ais" id="ai-matrix" data-ais="matrix" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 544px">
  <div class="ais-body"></div>
  <figcaption>每种套餐的三种价值、API 额度规则和五小时限制。可以按公司筛选，也可以点列标题排序。标“12 个月”的额度可以结转一年，标“当月”的每月过期。</figcaption>
</figure>

账单就算精确到分，也会漏掉那些没有单独标价的软件功能。

筛选 <a class="act" href="#ai-matrix" data-do="filter-anthropic">Anthropic</a>，你还会得到原生的 Excel 和 PowerPoint 集成、Claude in Chrome、能把任务交出去的 Cowork、MCP 连接器，以及 Max 和 Ultra 上的 Fable 5.2 配额。

筛选 <a class="act" href="#ai-matrix" data-do="filter-openai">OpenAI</a>，你会得到 8× 的 Ultrafast 速度（Pro 200 只限 Codex，Pro 500 则对 Astra 和 Sol 全面开放）、夜里自动备好的 Pulse 简报、最高档的 Deep Research、持久运行的子智能体，以及 ChatGPT Health 医疗沙盒。

筛选 <a class="act" href="#ai-matrix" data-do="filter-google">Google</a>，你会得到 Gmail、Docs、Sheets 和 Slides 里的 Gemini，1,500 页的 NotebookLM 画布，Project Mariner 浏览器智能体，Ultra 上的 Project Genie 3D 世界，从 Antigravity 调度外部编程智能体的能力，六人家庭共享，以及 2 TB 及以上套餐在 Google Store 的 10% 返现。

以前我挑套餐，会先看那一周哪家的旗舰模型在编程基准测试上排第一。算完十二份账单，现在我会先翻出自己上个月的账单。

Google 把存储、YouTube、智能家居摄像头的配套服务、Colab GPU 和 Veo 视频都装进了套餐。Anthropic 把更多价值放在编程智能体上，再用 API 额度返还 $100 或 $200 的月费。OpenAI 关掉 Sora 后拿掉了视频，给 Pro 用户和月费等额的 API 额度，从 $100 起取消五小时限制，旗舰模型 Astra 的 Ultrafast 则留给 $500 的套餐。

现在每看到账单上的一项，我都会问自己一句。要是明天退订，我还会单独买它吗？

<details class="ais-methods" markdown="1">
<summary>价格来源、估值公式、用量数据的假设和 JSON 账本</summary>

所有订阅档位、附带权益和 API 价目，都以 2026 年 12 月 11 日 Anthropic（`claude.com`）、OpenAI（`openai.com` / `chatgpt.com`）和 Google（`gemini.google` / `one.google.com` / Google AI Studio）公布的美国价格为准。Google 还有一种带 2 TB 存储的 AI Plus，每月 $9.99，我只计算了 400 GB 的版本，它每月还附带 50 个 Colab 计算单元（$5.00）。

**零售保底的算法：**直接发放的 API 额度按面值计算（Claude Max/Ultra 为 $100/$200；ChatGPT Pro 100/200/500 为 $100/$200/$500；Google AI Pro / Ultra 5x / Ultra 20x 为 $10/$40/$100）。

云存储按每 TB 每月 $5.00 计价，与 Apple iCloud+（2 TB $9.99、6 TB $29.99、12 TB $59.99）以及 Google One 以前单独出售的 5 TB 档（$24.99）一致，由此得到 5 TB $24.99、20 TB $99.99、30 TB $149.99。

AI Plus 的 400 GB 是例外：我定为 $3.99，比 Google One 的 200 GB 档（$2.99）高一美元，因为小容量档每 TB 的价格更高。Google 以前单独出售的 20 TB（$199.99）和 30 TB（$299.99）标价没有计入基线，而是做成图 2 里的一个开关。

单买的消费价格如下：YouTube Premium Lite 每月 $8.99，YouTube Premium Family 每月 $26.99（两者都是 2026 年 4 月涨价后的美国价格）；Google Health Premium 每月 $9.99；Google Home Premium Standard 和 Advanced 每月分别为 $10.00 和 $20.00。

Google Colab 按量付费的计算单元每 100 个 $9.99，每 500 个 $49.99（200 / 1,000 / 2,000 个分别为 $19.98 / $99.98 / $199.96；如果按 Colab Pro+ 每 600 个 $49.99 的折算价，则是 $16.66 / $83.32 / $166.63）。

Google Workspace AI 不计入零售保底，免得和 Workspace Business Standard（年付每月 $14.00，灵活付费每月 $16.80）里附带的存储重复计算。

**多模态与视频估值：**Vertex AI 上 Veo 3.1 Lite（720p）的标价是每秒 $0.05（一段 8 秒视频 $0.40）。在 Google Flow 里，Plus/Pro 每段 Veo 3.1 Lite 要 10 点（每点 $0.04），Ultra 每段 5 点（每点 $0.08）。实际使用一档的 Flow 价值用保守的每点 $0.04（200 / 1,000 / 10,000 / 25,000 点分别为 $8 / $40 / $400 / $1,000），拉满上限一档的 Flow 价值则计入 Ultra 的 5 点优惠（$800 / $2,000）。

OpenAI 的 Sora 个人版和 API 产品分别在 2026 年 4 月和 9 月关停（$0）。GPT Image 2.6 平均每张约 $0.08（范围 $0.02–$0.21），`gpt-realtime-2.1` 语音平均每分钟约 $0.05–$0.25。

**算力数据与缓存模型：**每周无缓存上限来自 Wokey 和 Remy 的订阅追踪数据，按每月 $$52 / 12 \approx 4.333$$ 周换算。

Anthropic 的数据包括 Claude Pro（每周约 2590 万 token ≈ $170，每月 $737）、Claude Max（每周约 1.03 亿 token ≈ $785，每月 $3,400）、Claude Ultra（每周约 2.09 亿 token ≈ $1,590，每月 $6,892）。

OpenAI 的数据包括 ChatGPT Plus（每周约 640 万 token ≈ $53，每月 $230）、ChatGPT Pro 200（每周约 $1,000，每月 $4,330）。

Google 的数据包括 Google AI Pro（用 Neon/Hydrogen 每周约 $121，每月 $524；按 Carbon 加权每周约 $40，每月 $173），以及 Google AI Ultra 20x（用 Neon/Hydrogen/Antigravity 每周约 $2,190，每月 $9,483）。

ChatGPT Pro 100（约为 Plus 的 5×，再加上 Astra 推理的提升，每月约 $1,400）、Pro 500（约为 Plus 的 25–50×，每月约 $10,800）和 Google AI Ultra 5x（Pro 的 5×，每月约 $2,620）是按各档的倍数推算的。

图 3 的每月有效花费，假设编程场景的输入和输出比例为 80/20（输出单价是输入的 5×，约占无缓存成本的 55%），公式为：

<div class="math-display" data-tex="V_{\mathrm{eff}} = V_{\mathrm{max}} \cdot u \cdot \bigl(0.55 + 0.45(1 - 0.95\,h)\bigr)"></div>

其中 $$u$$ 是每周配额的利用率，$$h$$ 是提示词缓存命中率。

[结构化数据集（JSON）]({{ '/assets/data/ai-subscriptions/plans.json' | relative_url }})

</details>
