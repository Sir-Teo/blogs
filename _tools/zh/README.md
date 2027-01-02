# The Chinese version

Every post has a Simplified Chinese twin. `_posts/2026-11-25-slug.markdown` becomes `_zh/2026/11/25/slug.markdown`, served at `/zh/2026/11/25/slug.html`.
Home, About, search and the feed are in `zh/`. Words of the layouts are in `_data/ui.yml`, series names in `_data/series.yml`.

## Figures

A Chinese page runs the same figure scripts as the English one. `assets/js/zh.js` swaps each English text for its Chinese one before the browser paints it. The words of one post are in `assets/js/zh/<file>.js`, named in the post's front matter as `words: [<file>]`. How to write a key is explained at the top of `assets/js/zh.js`.

If a script splits a text into lines or words before it draws them, change the script to split `(window.zhT || String)(text)` instead. Never change what the English page shows.

## Tools

    bash _tools/zh/render.sh BUILD_DIR SERVED_DIR      build the site, one build at a time
    node _tools/zh/harvest.cjs 2026/11/25/slug         use the figures and list the texts that are still English
    python3 _tools/zh/check.py slug                    compare a post with its original

## Style

- Simplified Chinese for a curious reader in mainland China. Write the way a good Chinese blogger writes: short sentences, plain words, first person (我). Rebuild sentences; do not follow English word order.
- Say everything the English says and nothing more. Keep every number, name, unit, link and caveat.
- Full-width punctuation （，。：；？！（）“”） in Chinese text. One space between Chinese and Latin letters or digits: “用 24 层模型”. No space next to punctuation. No italics.
- Few 破折号 and few 的-chains. Avoid 进行, 作为一个, 被…所, 值得注意的是, 不仅…而且, “不是……而是……”, and 您 (use 你).
- Comments in Python listings may be translated. The code around them may not change.
- Keep product names, code, file names, identifiers and theorem names in Lean as they are. Use the Chinese name where one is common: 麦当劳, 多邻国, 勒布朗·詹姆斯, 国际象棋, 象棋 (xiangqi), 围棋, 部落冲突, 圣安地列斯, 原神, 漫威电影宇宙. Keep Minecraft, OpenAI, ChatGPT, Google, KataGo, Lean.
- Labels in figures stay short. Chinese is usually narrower than English, so they fit.
- Terms: figure 图; export 导出数据; dataset 数据集; model 模型; training 训练; inference 推理; token token; weights 权重; layer 层; embedding 嵌入; benchmark 基准测试; baseline 基线; confidence interval 置信区间; backtest 回测; theorem 定理; lemma 引理; proof 证明; axiom 公理; dependency 依赖; kernel (Lean) 内核; shader 着色器; frame 帧; engine 引擎; browser tab 浏览器标签页; Archive / log 记录.

## Titles

| slug | 标题 |
|---|---|
| porting-san-andreas-to-a-browser-tab | 把《圣安地列斯》搬进浏览器标签页 |
| putting-katago-in-a-browser-tab | 把 KataGo 放进浏览器标签页 |
| compiling-a-xiangqi-engine-for-the-browser | 为浏览器编译一个象棋引擎 |
| grading-chess-moves-in-a-browser-tab | 给人类的棋步打分 |
| replaying-a-village-raid | 重放一场村庄突袭 |
| putting-a-trading-desk-behind-a-dashboard | 在仪表盘背后放一个交易台 |
| drawing-six-thousand-ideas-in-one-dependency-graph | 把 6,684 个想法画进一张依赖图 |
| rendering-twenty-two-hours-of-math-from-code | 用代码渲染二十二小时的数学视频 |
| making-the-goat-case-for-lebron-james | 为什么说勒布朗·詹姆斯是历史最佳 |
| one-world-two-players | 一个世界，两名玩家 |
| taking-minecraft-apart-one-block-at-a-time | 从一张空网格到一个能玩的世界 |
| telling-more-shoppers-from-earlier-shoppers | 用一条没画完的曲线建立需求模型 |
| turning-millions-of-fare-searches-into-a-pricing-alert | 如果让我做一个机票定价分析产品 |
| reading-my-own-duolingo-export | 读我自己的多邻国数据 |
| reading-my-own-openai-export | 读我自己的 OpenAI 数据 |
| reading-my-own-google-export | 读我自己的 Google 数据 |
| reading-my-own-mcdonalds-export | 读我自己的麦当劳数据 |
| reading-my-own-apple-photos-library | 读我自己的苹果照片图库 |
| walking-through-the-lean-proof-of-the-riemann-hypothesis | 逐步读懂黎曼猜想的 Lean 证明 |
| unpacking-the-one-line-lean-proof-of-the-riemann-hypothesis | 拆开黎曼猜想的一行 Lean 证明 |
| walking-through-the-lean-proof-of-navier-stokes-blow-up | 逐步读懂纳维–斯托克斯爆破的 Lean 证明 |
| why-matrix-multiplication-stops-at-nine-fourths | 矩阵乘法为什么停在四分之九 |
| inside-inkling-2-mini | 走进 Inkling 2 Mini：24 层怎样想出 48 层的深度 |
| programming-in-weight-space | 走进循环权重空间程序 |
| reading-the-whole-nba-in-2-76-million-rows | 用 276 万行数据读懂整个 NBA |
| forecasting-five-games-on-christmas-day | 预测圣诞节的五场 NBA 比赛 |
| letting-ten-bots-play-honor-of-kings | 让十个机器人打王者荣耀 |
| predicting-every-nba-game-before-vegas-closes | 赶在拉斯维加斯封盘前预测每一场 NBA 比赛 |
| every-ai-product-should-ship-an-mcp-server | 每个 AI 产品都该带一个 MCP 服务器 |
| training-a-diffusion-model-on-my-photo-library | 我的相册教会了扩散模型什么 |
| what-every-ai-subscription-actually-buys-you | 每种 AI 订阅到底能买到什么 |
| every-branch-of-the-mcu-on-one-timeline | 一条时间线看完漫威电影宇宙的所有分支 |
| the-story-of-genshin-impact | 一张图看懂《原神》的故事 |
| two-typos-in-154-bytes | 154 字节的数字识别程序，敲错两次又对了 |
| a-handwriting-reader-that-has-never-seen-handwriting | 一个从没见过手写字的手写识别器 |
| counting-letters-until-they-talk | 数字母，数到它开口说话 |
| teaching-a-number-which-way-to-move | 教一个数字该往哪边走 |
| giving-every-letter-a-place-on-a-map | 给每个字母在地图上安个家 |
| building-a-gpt-that-writes-like-this-blog | 造一个写得像这个博客的 GPT |
| cutting-text-into-pieces-a-model-can-read | 把文字切成模型读得懂的小块 |
| turning-autocomplete-into-an-assistant | 把自动补全变成助手 |

## The two databases

The MCU timeline and the Teyvat wiki carry about 700,000 English words in `assets/data/`. `_tools/zh/data/mcu.json` and `teyvat.json` map every one of those texts to its Chinese; `python3 _tools/zh/data.py build` writes the Chinese copies to `assets/data/zh/`. After the English data changes, `split`, translate the chunks, `join` and `build` again.
| finding-the-shortest-road-between-towns | 在空地上加一个路口，最多能省多少路 |
| two-shapes-with-the-same-x-rays | 两个形状，同样的 X 光片 |
| covering-any-solid-with-eight-smaller-copies | 没有凹陷的立体，八个缩小的自己就能盖住 |
| a-machine-that-leaves-nothing-in-place | 一台什么都不留在原位的机器 |
| how-long-can-you-avoid-a-sunflower | 你能躲开向日葵多久？ |
| counting-points-to-find-solutions | 数点，求解 |
