// 走进 Inkling 2 Mini
// 旁白带 <b> 标记：屏幕上按标记匹配，读屏用的状态行是同一句话去掉标记，所以每句只写一次。
zhWords(Object.assign([
  ['<b>1. Input → Block 0 (v₀):</b> Your prompt splits into tokens (201K vocab, d = 2,304) and RMS-normalizes into <b>v₀</b>. Block Attention Residuals never overwrite v₀, so every future layer can attend back to raw input.',
    '<b>1. 输入 → 块 0（v₀）：</b>提示词切成 token（词表 20.1 万，d = 2,304），经 RMS 归一化写入 <b>v₀</b>。块注意力残差从不覆盖 v₀，所以后面每一层都能回头读到原始输入。'],
  ['<b>2. Prelude (L0–L5, runs once · v0–v5):</b> Five sliding-1024 layers + one global layer at L5 build <b>Block 1 (v₁)</b>. The gauge below marks 8 of 128 NVFP4 MoE experts active in each layer.',
    '<b>2. 前奏（L0–L5，只跑一次 · v0–v5）：</b>五个 1024 滑窗层加上 L5 的一个全局层，合成<b>块 1（v₁）</b>。图中下方的仪表标出每层激活的专家：128 个 NVFP4 MoE 专家里的 8 个。'],
  ['<b>Reset + Cross-Pass Gate (v17 → v18):</b> Watch the Block AttnRes gauge reset to <b>[v₀, v₁]</b> while the next pass reads mostly Pass 1’s Block 3 through the <b>Rank-64 Gate</b>. Goodfire found one coordinate, <b>d₂₀₂₇</b>, that surges here and averages <b>+32.4</b> RMS-norm.',
    '<b>重置 + 跨遍门（v17 → v18）：</b>看块混合仪表重置为 <b>[v₀, v₁]</b>，下一遍则通过<b>秩 64 门</b>读取上一遍的结果，主要读第 1 遍的块 3。Goodfire 发现有一个坐标 <b>d₂₀₂₇</b> 会在这里猛增，RMS 归一化后平均为 <b>+32.4</b>。'],
  ['<b>Reset + Gate (v29 → v30):</b> Depth memory resets back to Prelude <b>[v₀, v₁]</b> once more while <b>d₂₀₂₇</b> surges a second time at L17 and Pass 3 reads Pass 2’s Block 3.',
    '<b>重置 + 门（v29 → v30）：</b>深度记忆再次重置回前奏 <b>[v₀, v₁]</b>，<b>d₂₀₂₇</b> 在 L17 第二次猛增，第 3 遍读取第 2 遍的块 3。'],
  ['<b>4. Coda (L18–L23, runs once · v42–v47):</b> Exiting the loop into Block 4 (<b>v₄</b>), layers <b>L20–L23</b> switch from 4.5-bit NVFP4 to 8.25-bit <b>MXFP8</b> (watch the MoE expert grid turn amber below).',
    '<b>4. 尾奏（L18–L23，只跑一次 · v42–v47）：</b>离开循环，写入块 4（<b>v₄</b>）。<b>L20–L23</b> 从 4.5 位的 NVFP4 换成 8.25 位的 <b>MXFP8</b>（看图中下方的 MoE 专家网格变成琥珀色）。'],
  ['<b>5. Output + DSpark (+7 drafts):</b> Final AttnRes mixes all 5 blocks <b>[v₀..v₄]</b> into softcapped 201K logits to emit <b>"{a}" (#%)</b>, while 0.64 GB <b>DSpark</b> taps <b>[v5, v23, v41, v48]</b> to draft <b>7 continuation tokens</b>.',
    '<b>5. 输出 + DSpark（+7 个草稿）：</b>最后一次块注意力残差把全部 5 个块 <b>[v₀..v₄]</b> 混成 20.1 万个带软上限的 logit，输出<b>“{a}”（#%）</b>。同时，0.64 GB 的 <b>DSpark</b> 读取 <b>[v5, v23, v41, v48]</b> 的状态，起草 <b>7 个后续 token</b>。'],

  ['<b>Pass 1 of 3 (v6–v17):</b> The 12 shared layers attend to <b>A → B</b> and only see one hop ahead (guessing <b>B · 46%</b>). At L17 (v17), coordinate <b>d₂₀₂₇</b> surges, which Goodfire believes tells Pass 2 to read Block 3.',
    '<b>第 1 遍，共 3 遍（v6–v17）：</b>12 个共享层读到 <b>A → B</b>，只能往前看一跳（猜 <b>B · 46%</b>）。在 L17（v17），坐标 <b>d₂₀₂₇</b> 猛增；Goodfire 认为这是在告诉第 2 遍去读块 3。'],
  ['<b>Pass 2 of 3 (v18–v29):</b> Resets depth memory to Prelude <b>[v₀, v₁]</b> and opens the purple <b>Rank-64 Gate</b> (reading mostly Pass 1’s Block 3), following <b>B → E</b> to push <b>Dan (68%)</b> to the top.',
    '<b>第 2 遍，共 3 遍（v18–v29）：</b>深度记忆重置为前奏 <b>[v₀, v₁]</b>，紫色的<b>秩 64 门</b>打开（主要读第 1 遍的块 3），沿着 <b>B → E</b> 走，把 <b>Dan（68%）</b>推到首位。'],
  ['<b>Pass 3 of 3 (v30–v41):</b> Final orbit over the same 12 weights follows <b>E → Dan</b> and locks <b>Dan (98%)</b> — then L17 (v41) makes a <b>large negative write to d₂₀₂₇</b> before exiting to the Coda.',
    '<b>第 3 遍，共 3 遍（v30–v41）：</b>同样的 12 层权重再走最后一次，沿着 <b>E → Dan</b> 锁定 <b>Dan（98%）</b>。随后 L17（v41）对 <b>d₂₀₂₇ 做一次很大的负向写入</b>，再进入尾奏。'],
  ['<b>Pass 1 of 3 (v6–v17):</b> First lap spots <b>def fib</b> and impulsively favors recursive <b>fib (44%)</b>. At L17 (v17), <b>d₂₀₂₇</b> surges as Block 3 hands over to Pass 2.',
    '<b>第 1 遍，共 3 遍（v6–v17）：</b>第一圈看到 <b>def fib</b>，一冲动就偏向递归的 <b>fib（44%）</b>。在 L17（v17），<b>d₂₀₂₇</b> 猛增，块 3 把结果交给第 2 遍。'],
  ['<b>Pass 2 of 3 (v18–v29):</b> Resets to Prelude <b>[v₀, v₁]</b>, pulls Pass 1 through the <b>Rank-64 Gate</b>, checks base-case argument <b>n</b>, and shifts top probability to <b>n (72%)</b>.',
    '<b>第 2 遍，共 3 遍（v18–v29）：</b>重置为前奏 <b>[v₀, v₁]</b>，通过<b>秩 64 门</b>取回第 1 遍的结果，检查递归终止条件的参数 <b>n</b>，最高概率转到 <b>n（72%）</b>。'],
  ['<b>Pass 3 of 3 (v30–v41):</b> Final lap plans the one-line guard (<b>return n if n <= 1 ...</b>), locking <b>n (97%)</b> before a <b>large negative write to d₂₀₂₇</b>.',
    '<b>第 3 遍，共 3 遍（v30–v41）：</b>最后一圈想好一行终止判断（<b>return n if n <= 1 ...</b>），锁定 <b>n（97%）</b>，然后对 <b>d₂₀₂₇ 做一次很大的负向写入</b>。'],
  ['<b>Pass 1 of 3 (v6–v17):</b> A single pass estimates loosely from <b>Jan 1 = Thu</b> and slips off by a day (<b>Sat · 42%</b>). L17 (v17) ends the pass with a surge on <b>d₂₀₂₇</b>.',
    '<b>第 1 遍，共 3 遍（v6–v17）：</b>只跑一遍，从 <b>1月1日 = 周四</b>粗略估计，差了一天（<b>周六 · 42%</b>）。这一遍结束时，L17（v17）让 <b>d₂₀₂₇</b> 猛增。'],
  ['<b>Pass 2 of 3 (v18–v29):</b> Resets to Prelude <b>[v₀, v₁]</b>, opens the <b>Rank-64 Gate</b>, sums <b>31 + 28 = 59 days</b>, and pivots cleanly toward <b>Sun (69%)</b>.',
    '<b>第 2 遍，共 3 遍（v18–v29）：</b>重置为前奏 <b>[v₀, v₁]</b>，打开<b>秩 64 门</b>，算出 <b>31 + 28 = 59 天</b>，果断转向<b>周日（69%）</b>。'],
  ['<b>Pass 3 of 3 (v30–v41):</b> Final lap resolves <b>59 mod 7 = 3 → Thu + 3 = Sun (96%)</b>, then L17 (v41) makes a <b>large negative write to d₂₀₂₇</b> before exiting to the Coda.',
    '<b>第 3 遍，共 3 遍（v30–v41）：</b>最后一圈得出 <b>59 mod 7 = 3 → 周四 + 3 = 周日（96%）</b>，随后 L17（v41）对 <b>d₂₀₂₇ 做一次很大的负向写入</b>，再进入尾奏。']
].reduce(function (words, pair) {
  var bold = /<b>(.*?)<\/b>/g, en = pair[0], zh = pair[1];
  var a = Array.from(en.matchAll(bold), function (m) { return m[1]; }), b = Array.from(zh.matchAll(bold), function (m) { return m[1]; });
  var mark = function (s) { var n = 0; return s.replace(bold, function () { return '<' + (++n) + '>'; }); };
  a.forEach(function (part, i) { words[part] = b[i]; });
  words[mark(en)] = mark(zh);
  // 读屏文字用脚本里同样的方法去掉标记。
  words[en.replace(/<[^>]+>/g, '')] = zh.replace(bold, '$1');
  return words;
}, {}), {
  // 按钮和标签
  '3-Hop Logic': '三跳推理', 'Python Code': 'Python 代码', 'Calendar': '日历',
  '❚❚ Pause': '❚❚ 暂停', '▶ Play': '▶ 播放', 'Fullscreen': '全屏', 'Exit fullscreen': '退出全屏',
  'Input': '输入', 'Prelude': '前奏', 'Pass #': '第 # 遍', 'Output': '输出',
  'Loop core': '循环核心', 'Gates': '门', 'Coda': '尾奏', 'Block mix': '块混合',
  'Model diagram. Space plays or pauses, left and right arrows scrub.': '模型结构图。按空格键播放或暂停，按左右方向键移动时间轴。',
  'Diagram of Inkling 2 Mini: input, a six-layer prelude, twelve shared layers that run three times, a six-layer coda, then the output and the DSpark drafter. The text below follows the current step.': 'Inkling 2 Mini 的结构图：输入，六层前奏，跑三遍的十二个共享层，六层尾奏，最后是输出和草稿模型 DSpark。下方文字随当前步骤变化。',
  'Scrub forward pass timeline': '拖动前向计算的时间轴', 'Inspect a part of the model': '查看模型的某一部分', 'Inspector': '详情', 'Close inspector': '关闭详情',
  '{a} example, from the start': '示例“{a}”，从头开始',

  // 提示词、候选和草稿
  'PROMPT · illustrative probabilities': '提示词 · 概率为示意',
  '. 3-hop(A) →': ' .   3 跳(A) →',
  'Jan 1 = Thu': '1月1日 = 周四', 'Feb = 28d': '2月 = 28 天', 'Mar 1 =': '3月1日 =',
  'Sun': '周日', 'Sat': '周六', 'Fri': '周五', 'Sun #%': '周日  #%', 'Sat #%': '周六  #%', 'Fri #%': '周五  #%',
  'days': '天', '8w': '8 周', '+ 3d)': '+ 3 天)',

  // 跟着光点走的气泡
  'Token → v₀': 'token → v₀',
  'reads A→B': '读 A→B', 'follows B→E': '沿 B→E 走', 'finds E→Dan': '找到 E→Dan',
  'reads fib': '读 fib', 'checks base n': '检查终止条件 n', 'plans return n': '准备 return n',
  'reads Thu': '读到周四', 'sums 31+28': '算 31+28', 'Thu+3 = Sun': '周四+3 = 周日',
  'saves "+59d"': '记下“+59 天”', 'saves "{a}"': '记下“{a}”',
  'd₂₀₂₇ surge': 'd₂₀₂₇ 猛增', 'd₂₀₂₇ negative write': 'd₂₀₂₇ 负向写入', 'Reset + Rank-64 Gate': '重置 + 秩 64 门',

  // 右上角的当前位置，也是时间轴的读屏文字
  'Before v0': 'v0 之前', '201K Embed + 23L ViT': '201K 嵌入 + 23 层 ViT', 'Visit v#': '第 v# 步',
  'L# SW#': 'L#1 滑窗 1024', 'L# Global': 'L# 全局', 'L# Global #M': 'L#1 全局 #2M', 'Looping v# → v#': '返回循环 v# → v#',
  'Reset [v₀, v₁] + Rank-64 Gate': '重置 [v₀, v₁] + 秩 64 门', 'L17 d₂₀₂₇ negative write': 'L17 d₂₀₂₇ 负向写入',
  'MXFP8 8.25b': 'MXFP8 8.25 位', 'NVFP4 4.5b': 'NVFP4 4.5 位',
  'After v47': 'v47 之后', 'Final AttnRes + Softcap 30 + DSpark': '最终块混合 + 软上限 30 + DSpark',

  // 结构图
  'Reset → Prelude [v₀, v₁]': '重置 → 前奏 [v₀, v₁]',
  '1 · INPUT': '1 · 输入', 'Tokens → v₀': 'token → v₀', '2 · PRELUDE': '2 · 前奏', 'L0–L5 (1×)': 'L0–L5（1×）', '5 SW : 1 G · v₁': '5 滑窗 : 1 全局 · v₁', 'G': '全',
  '3 · 12 SHARED LAYERS (L6–L17)': '3 · 12 个共享层（L6–L17）', 'Pass 1 · v6–17': '第1遍 v6–17', 'Pass 2 · v18–29': '第2遍 v18–29', 'Pass 3 · v30–41': '第3遍 v30–41',
  'Block 2 (L6–11) → v₂': '块 2（L6–11）→ v₂', 'Block 3 (L12–17) → v₃': '块 3（L12–17）→ v₃',
  '48 Rank-64 Gates': '48 个秩 64 门', 'L17 negative write': 'L17 负向写入', 'L17 surge': 'L17 猛增', 'avg +32.4 RMS': '均值 +32.4 RMS',
  '4 · CODA': '4 · 尾奏', 'L18–L23 (1×)': 'L18–L23（1×）', '5 · OUTPUT': '5 · 输出', 'illustrative': '示意', 'softcap 30 · 201K': '软上限 30 · 201K',
  'DSPARK SPECULATOR (0.64 GB)': 'DSPARK 推测解码器（0.64 GB）',
  '3L (2 SW + 1 GLB) · taps [v5, v23, v41, v48] → +7 drafts · ~4,400 tok/s': '3 层（2 滑窗 + 1 全局）· 读取 [v5, v23, v41, v48] → +7 个草稿 · 约 4,400 tok/s',

  // 三个仪表
  'BLOCK ATTNRES MIX': '块注意力残差的混合', 'RESET → [v₀, v₁]': '重置 → [v₀, v₁]', 'reads prev Block 3': '读上一遍的块 3', 'depth softmax': '深度 softmax',
  'In': '输入', 'Pre': '前奏', 'B2': '块 2', 'B3': '块 3', 'Bar heights are illustrative': '柱高仅为示意',
  'INSIDE LAYER · MoE 8 / 128': '层内部 · MoE 8 / 128', 'Global': '全局', 'SW-1024': '滑窗 1024', 'Waiting for L0': '等待 L0',
  'Conv4+Rel': '卷积4+偏置', 'MXFP8 (8.25b)': 'MXFP8（8.25 位）', 'NVFP4 (4.5b)': 'NVFP4（4.5 位）',
  'Dyn ShortConv k=4': '动态短卷积 k=4', 'Static Conv k=4': '静态短卷积 k=4', 'ShortConv k=4': '短卷积 k=4', 'Pruned 384 → 128': '剪枝 384 → 128', 'experts lit: illustrative': '亮格为示意',
  'GOODFIRE d₂₀₂₇ (v0→v47)': 'GOODFIRE d₂₀₂₇（v0→v47）', 'negative write': '负向写入', 'surge': '猛增', 'schematic': '示意', 'P1': '遍1', 'P2': '遍2', 'P3': '遍3',
  'Schematic · 1 of 2,304 dims, avg +32.4 RMS': '示意 · 2,304 维中的 1 维，均值 +32.4 RMS',
  '26.4B total · 5.4B active (3.4B unique) · 19.53 GB NVFP4 · 8 Global KV (32 GiB @ 1M)': '共 264 亿参数 · 激活 54 亿（去重 34 亿）· 19.53 GB NVFP4 · 8 份全局 KV（1M 上下文 32 GiB）',
  'Click any block or gauge to inspect math & code': '点击任意方块或仪表，查看公式和代码',

  // 详情：输入
  '1 · Input Embedding & ViT (Block 0 · v₀)': '1 · 输入嵌入和 ViT（块 0 · v₀）',
  'Prompt tokens (201,024 vocab, d = 2,304) and optional 20×20 image patches from the 23-layer Perception ViT (292M, d = 1,024) RMS-normalize into v₀. Block Attention Residuals preserve v₀ untouched for every downstream layer.': '提示词 token（词表 201,024，d = 2,304）和可选的 20×20 图像块经 RMS 归一化写入 v₀，图像块来自 23 层的 Perception ViT（2.92 亿参数，d = 1,024）。块注意力残差让 v₀ 保持原样，后面每一层都能读到。',
  'Vocabulary': '词表', 'Hidden Dim': '隐藏维度', 'Vision Encoder': '视觉编码器', '23L ViT · 292M': '23 层 ViT · 2.92 亿', 'Max Context': '最大上下文', '1,048,576 tok': '1,048,576 token',
  // 前奏
  '2 · Prelude (Layers L0–L5 · runs once)': '2 · 前奏（L0–L5 层 · 只跑一次）',
  'Six physical layers run once per token (visits v0–v5): 5 sliding-window layers (1,024 tokens, static k=4 short conv, hidden-conditioned RelBias, NoPE) plus 1 global layer at L5 with dynamic k=4 conv, log-length scaling (floor 8,192, α = 0.1), and 3 separate AttnRes queries (Q, K, V).': '六个物理层对每个 token 只跑一次（第 v0–v5 步）。其中 5 层是滑动窗口（1,024 个 token，静态 k=4 短卷积，由隐藏状态决定的 RelBias，NoPE）；L5 是 1 个全局层，用动态 k=4 卷积、对数长度缩放（下限 8,192，α = 0.1）和 3 个独立的 AttnRes 查询（Q、K、V）。',
  'Attention Ratio': '注意力配比', '5 SW : 1 Global': '5 滑窗 : 1 全局', 'Heads (GQA)': '注意力头（GQA）', '24 Q : 8 KV (d=128)': '24 Q : 8 KV（d=128）', 'd_rel=16 · ext 1024': 'd_rel=16 · 范围 1024', 'DSpark Tap #1': 'DSpark 读取点 1', 'Visit v5 (L5)': '第 v5 步（L5）',
  // 循环核心
  '3 · Loop Core (12 Shared Layers × 3 Passes)': '3 · 循环核心（12 个共享层 × 3 遍）',
  'Layers L6–L17 execute three times on identical stored weights (cutting weight storage in half), grouped into Block 2 (L6–L11 → v₂) and Block 3 (L12–L17 → v₃) with separate per-pass KV caches (only 8 global visits scale with context = 32 GiB @ 1M vs 192 GiB all-global).': 'L6–L17 用同一份存储权重跑三遍，权重的存储量因此减半。这 12 层分成块 2（L6–L11 → v₂）和块 3（L12–L17 → v₃），每一遍有自己的 KV 缓存。只有 8 个全局步的缓存随上下文增长：1M 上下文时占 32 GiB，如果全用全局注意力则要 192 GiB。',
  'Stored → Visits': '存储 → 经过', '24L → 48 visits': '24 层 → 48 步', 'Eff. Active': '有效激活', '5.4B (3.4B unique)': '54 亿（去重 34 亿）', 'Checkpoint': '检查点', 'KV @ 1M Context': '1M 上下文的 KV', '32 GiB (8 global)': '32 GiB（8 份全局）',
  'TML-d24-varloop Eval': 'TML-d24-varloop 评测',
  // 门
  '48 Rank-64 Cross-Pass Message Gates': '48 个秩 64 的跨遍消息门',
  'Every loop pass resets its active depth blocks to Prelude [v₀, v₁] and pulls Pass t−1’s Block 2 & Block 3 exclusively through 48 rank-64 keep/gain controllers: κ = 1 − tanh(Fz), γ = tanh(Gz), x′ = κ⊙x + γ⊙m. Zero-init makes extra passes start as identity.': '每一遍循环都把活跃的深度块重置为前奏 [v₀, v₁]，第 t−1 遍的块 2 和块 3 只能通过 48 个秩 64 的保留/增益控制器读进来：κ = 1 − tanh(Fz)，γ = tanh(Gz)，x′ = κ⊙x + γ⊙m。参数初始化为零，所以多出来的几遍一开始等于恒等映射。',
  'Controllers': '控制器', '48 (Q, K, V, MoE)': '48 个（Q、K、V、MoE）', 'Bottleneck Rank': '瓶颈秩', 'Total Params': '参数总量', '28.31M (0.11%)': '2,831 万（0.11%）', 'Mostly Read': '主要读取', 'Block 3 (Goodfire)': '块 3（据 Goodfire）',
  // d2027
  'Goodfire Discovery · Coordinate d₂₀₂₇': 'Goodfire 的发现 · 坐标 d₂₀₂₇',
  'Goodfire found that a single coordinate out of 2,304 — d₂₀₂₇ — averages +32.4 after RMS normalisation, about 46% of the total squared norm. It surges at L17 on Passes 1 and 2, which Goodfire believes tells the next pass to read Block 3. On Pass 3, L17 makes a large negative write; Goodfire’s guess is that the signal is no longer needed. The curve in the figure is schematic.': 'Goodfire 发现，2,304 个坐标里有一个 d₂₀₂₇，RMS 归一化后平均为 +32.4，约占总平方范数的 46%。它在第 1 遍和第 2 遍的 L17 猛增，Goodfire 认为这是在告诉下一遍去读块 3。到第 3 遍，L17 做了一次很大的负向写入；Goodfire 猜测，这时信号已经用不上了。图里的曲线是示意。',
  'Average Value': '平均值', '+32.4 RMS-norm': '+32.4（RMS 归一化）', 'Sq. Norm Share': '平方范数占比', '~46% (1 of 2304)': '约 46%（1/2304 维）', 'Pass 3 at L17': '第 3 遍的 L17', 'large negative write': '很大的负向写入', 'Total Readers': '读取器总数', '56 depth + 48 cross': '56 个深度 + 48 个跨遍',
  'L12 cross-loop reader (Goodfire’s layer 13)': 'L12 的跨遍读取器（Goodfire 称第 13 层）', 'd₂₀₂₇ share of Block 3 vs 2 gap': 'd₂₀₂₇ 在块 3 与块 2 差距中的占比', 'Top-5 dims': '前 5 维合计',
  // 块注意力残差
  'Block Attention Residuals ([v₀, v₁, v₂, v₃, v₄])': '块注意力残差（[v₀, v₁, v₂, v₃, v₄]）',
  'Instead of a single additive residual stream, every 6 physical layers accumulate into a discrete RMS-normalized block vector. Downstream layers compute learned depth-wise softmax weights over all prior blocks (and global layers learn 3 separate queries for Q, K, and V).': '这里没有一条不断累加的残差流。每 6 个物理层累加成一个独立的块向量，并做 RMS 归一化。后面的层沿深度方向，用学到的 softmax 权重混合之前所有的块；全局层还为 Q、K、V 各学一个查询。',
  'Block Size': '块大小', '6 physical layers': '6 个物理层', 'Depth Readers': '深度读取器', '56 learned queries': '56 个学到的查询', 'Cross Readers': '跨遍读取器', '48 cross-pass': '48 个', 'Loop Reset': '循环重置', 'Resets to [v₀, v₁]': '重置为 [v₀, v₁]',
  // MoE
  'Inside Each Layer · Pruned 128-Expert MoE': '每一层的内部 · 剪枝后 128 个专家的 MoE',
  'Every layer runs AttnRes → ShortConv (k=4, static on SW / dynamic on Global) + NoPE RelBias + Attention Sink + σ-Gated Output → Top-8 of 128 MoE (pruned from 384 during training, d_ff = 1,152, route scale 8.0) → Softcapped SwiGLU (gate 4.0, up 25.0).': '每一层依次经过：AttnRes → 短卷积（k=4，滑窗层用静态，全局层用动态）+ NoPE RelBias + attention sink + σ 门控输出 → 128 选 8 的 MoE（训练中从 384 个专家剪枝而来，d_ff = 1,152，路由缩放 8.0）→ 带软上限的 SwiGLU（gate 4.0，up 25.0）。',
  'Active Experts': '激活专家', '8 / 128 (from 384)': '8 / 128（原有 384）', 'MoE Parameters': 'MoE 参数', '24.46B (92.7%)': '244.6 亿（92.7%）', 'NVFP4 (4.5 b/p)': 'NVFP4（每参数 4.5 位）', 'MXFP8 (8.25 b/p)': 'MXFP8（每参数 8.25 位）',
  // 尾奏
  '4 · Coda (Layers L18–L23 · MXFP8 Tail)': '4 · 尾奏（L18–L23 层 · 末段 MXFP8）',
  'Runs once after exiting the loop (visits v42–v47) to translate refined latent thoughts into Block 4 (v₄). While L0–L19 store MoE weights in native 4.5-bit NVFP4 (with stochastic-rounding MXFP8 backward), L20–L23 stay in 8.25-bit MXFP8.': '离开循环后只跑一次（第 v42–v47 步），把打磨过的潜在思考转成块 4（v₄）。L0–L19 的 MoE 权重用原生 4.5 位 NVFP4 存储（反向传播用随机舍入的 MXFP8），L20–L23 则保持 8.25 位 MXFP8。',
  'SwiGLU Caps': 'SwiGLU 上限', 'L23 Global': 'L23 全局层', 'Dynamic Conv4': '动态短卷积 k=4',
  // 输出
  '5 · Final AttnRes & Softcapped Logits': '5 · 最终块混合和带软上限的 logit',
  'Final depth-wise Block AttnRes mixes all five blocks [v₀, v₁, v₂, v₃, v₄] through RMSNorm into the 201,024-token unembedding matrix (0.93B embed+unembed params), softcapped at 30.0 before softmax sampling.': '最后一次沿深度方向的块注意力残差混合全部五个块 [v₀, v₁, v₂, v₃, v₄]，经 RMSNorm 送入 201,024 个 token 的反嵌入矩阵（嵌入和反嵌入共 9.3 亿参数），用 30.0 的软上限压住 logit，再做 softmax 采样。',
  'Final Mix': '最终混合', 'Logit Softcap': 'logit 软上限', 'Embed + Unembed': '嵌入 + 反嵌入', '0.93B params': '9.3 亿参数', 'License': '许可证',
  // DSpark
  'DSpark 3-Layer MTP Speculator (0.64 GB)': 'DSpark：3 层 MTP 推测解码器（0.64 GB）',
  'Shipped directly inside the checkpoint (mtp.safetensors), DSpark reads hidden states tapped at visits [5, 23, 41, 48] and proposes up to 7 continuation tokens per verification step (block size 8) — serving ~4,400 tok/s/GPU on 1× GB200.': 'DSpark 就装在检查点里（mtp.safetensors）。它读取第 [5, 23, 41, 48] 步的隐藏状态，每次验证最多提议 7 个后续 token（块大小 8）。用 1 块 GB200 时，每 GPU 约 4,400 tok/s。',
  'Target Taps': '读取位置', 'Draft Layers': '草稿层', '3 (2 SW + 1 GLB)': '3 层（2 滑窗 + 1 全局）', 'Checkpoint Size': '检查点大小', '1× GB200 Speed': '单块 GB200 速度', '~4,400 tok/s/GPU': '约 4,400 tok/s/GPU'
}));

// 第一张图：多跑一遍，能多查几步
zhWords({
  'Move the token to': '把 token 移到', 'Open a part: math, code, tests': '打开一个部件：公式、代码、测试',
  'Passes through the middle': '中间那段跑几遍', '1 pass': '1 遍', '# passes': '# 遍', 'Steps in the chain': '线索有几步', 'Dashed line: guessing, 20%': '虚线：瞎猜，20%',
  'Answers right for chains of 1 to 10 steps with {a} passes. Guessing gets 20%.': '跑 {a} 遍时，1 到 10 步线索的正确率。瞎猜能对 20%。',
  'With 1 pass it is right more than half the time on chains of up to 2 steps. By four steps it does no better than guessing.': '只跑 1 遍，线索不超过 2 步时，一多半能答对。到了 4 步，就和瞎猜差不多了。',
  'With 2 passes it is right more than half the time on chains of up to 3 steps. The thin lines show 1 pass.': '跑 2 遍，线索不超过 3 步时，一多半能答对。细线是跑 1 遍的成绩。',
  'With 3 passes it is right more than half the time on chains of up to 4 steps. The thin lines show 2 passes.': '跑 3 遍，线索不超过 4 步时，一多半能答对。细线是跑 2 遍的成绩。',
  'With 5 passes it is right more than half the time on chains of up to 5 steps. The thin lines show 3 passes.': '跑 5 遍，线索不超过 5 步时，一多半能答对。细线是跑 3 遍的成绩。',
  'With 10 passes it is right more than half the time on chains of up to 5 steps. The thin lines show 5 passes.': '跑 10 遍，线索不超过 5 步时，一多半能答对。细线是跑 5 遍的成绩。',
});
