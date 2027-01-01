// Chinese words for the figures of "What every AI subscription actually buys you".
zhWords({
  // Shared by several figures
  'Hard Floor': '零售保底', 'Realistic': '实际使用', 'Max Cap': '拉满上限', 'View': '视图', 'Value counted': '计入的价值', 'Presets': '预设',
  '$#/mo': '$#/月', '$#/mo (yr)': '$#/月（年付）', '+$#/mo': '+$#/月', '−$#/mo': '−$#/月', '{a} ($#/mo)': '{a}（$#/月）',

  // Opening figure: the bills you already pay
  'Bills you already pay': '你已经在付的账单', '# TB of storage <1>': '# TB 云存储 <1>', 'YouTube Lite <1>': 'YouTube Lite <1>', 'YouTube Family <1>': 'YouTube 家庭版 <1>', 'Health Premium <1>': 'Health Premium <1>', 'Home Premium <1>': 'Home Premium <1>', '# Colab units <1>': '# 个 Colab 单元 <1>', '$# of API calls': '$# 的 API 调用',
  'AI plan': 'AI 套餐', 'You’d pay a month': '你每月要付', 'Nothing tapped yet, so every plan costs its full price.': '还没有点任何账单，所以每种套餐都是原价。',
  '<1> replaces none of these bills. You’d pay the full $#.': '<1> 替不了其中任何一笔账单，你要付全价 $#。',
  '<1> costs $# and replaces $# of bills. You’d be $# ahead every month.': '<1> 每月 $#，能替掉 $# 的账单，你每月反而省下 $#。',
  '<1> costs $# and replaces $# of bills. You’d pay nothing for it.': '<1> 每月 $#，能替掉 $# 的账单，等于不花钱。',
  '<1> costs $# and replaces $# of bills. You’d pay $# a month.': '<1> 每月 $#，能替掉 $# 的账单，你每月实付 $#。',

  // Figure 1: cube, frontier, bars
  'Media / Flow': '媒体 / Flow', '3D Cube': '3D 立方体', '2D Frontier': '2D 前沿图', 'Stacked Bars': '堆叠条形图', 'Annual': '年付',
  'Chart of twelve AI plans by monthly price, compute and media value, and hard retail floor. On realistic use Google AI Ultra 20x is highest at about $3,982 a month and ChatGPT Go lowest at $18.': '十二种 AI 套餐的图表，按月费、算力和媒体价值、零售保底价值排布。按实际使用算，Google AI Ultra 20x 最高，每月约 $3,982；ChatGPT Go 最低，只有 $18。',
  'PRICE ($5 → $500, log)': '价格（$5 → $500，对数）', 'MAX COMPUTE (log)': '算力上限（对数）', 'COMPUTE + MEDIA (log)': '算力 + 媒体（对数）', 'HARD FLOOR ($0 → $507)': '零售保底（$0 → $507）',
  'DRAG TO TURN · TAP A BALL': '拖动旋转 · 点球查看', '1× break-even': '1× 回本线', 'Monthly subscription price (log scale)': '每月订阅价格（对数刻度）',
  'Floor <1> ({a}×) · Real <2> ({b}×) · Max <3>': '保底 <1>（{a}×） · 实际 <2>（{b}×） · 上限 <3>',
  'Hard Floor: $# (#×)': '零售保底：$#（#×）', 'Realistic: $# · Max: $#': '实际使用：$# · 上限：$#',
  '400 GB shared Google One cloud storage': '400 GB 可共享的 Google One 云存储',
  '~10× Free message, upload, and GPT Image limits': '消息、上传和 GPT Image 用量约为免费版的 10×',
  '$10/mo Gemini API credits (valid 12 months; $5 prepay setup)': '每月 $10 Gemini API 额度（12 个月有效，需预存 $5）',
  'Highest pure LLM + coding compute cap at $20 (~25.9M uncached tok/wk ≈ $170/wk)': '$20 档里 LLM 和编程算力上限最高（每周约 2590 万无缓存 token ≈ $170）',
  'GPT-6.1 Sol advanced reasoning (256K context), ad-free': 'GPT-6.1 Sol 高级推理（256K 上下文），无广告',
  '$40/mo Gemini API credits (12-mo rollover) + 1,000 Colab GPU units/mo': '每月 $40 Gemini API 额度（可结转 12 个月）+ 1,000 个 Colab GPU 计算单元',
  '$100/mo matched Claude Platform API credits (effectively 100% rebate if spent)': '每月等额返还 $100 Claude Platform API 额度（用完就等于全额返还）',
  '$100/mo matched OpenAI API credits (100% rebate if used in an API org)': '每月等额返还 $100 OpenAI API 额度（在 API 组织里用完就是全额返还）',
  '$100/mo Gemini API credits (12-mo rollover) + 2,000 Colab GPU units/mo': '每月 $100 Gemini API 额度（可结转 12 个月）+ 2,000 个 Colab GPU 计算单元',
  '$200/mo matched Claude Platform API credits (100% rebate if used)': '每月等额返还 $200 Claude Platform API 额度（用完就是全额返还）',
  '$200/mo matched OpenAI API credits (100% rebate if used)': '每月等额返还 $200 OpenAI API 额度（用完就是全额返还）',
  '$500/mo matched OpenAI API credits (only $500 consumer tier on the market)': '每月等额返还 $500 OpenAI API 额度（市面上唯一的 $500 个人档）',

  // Figure 2: Sankey
  'Price tier': '价位', 'Budget': '入门档', '$# Tier': '$# 档', '$200 vs $500': '$200 对 $500', 'Sensitivity': '假设开关', 'Legacy Storage ($10/TB)': '旧存储价（$10/TB）', 'Ultra 5-cr Veo ($0.08/cr)': 'Ultra 5 点 Veo（$0.08/点）',
  'Flow chart from each plan’s monthly fee to the perks and compute it buys, one price tier at a time. The line below names the plan that returns the most.': '流向图：每种套餐的月费换来哪些权益和算力，每次显示一个价位。下面一行写出回报最高的套餐。',
  'Direct API Credits': '直接 API 额度', 'API Credits': 'API 额度', 'Cloud Storage': '云存储', 'Storage': '存储', 'Health Premium': 'Health Premium', 'Health': '健康', 'Home Premium': 'Home Premium', 'Home': '家居',
  'Colab GPU Units': 'Colab GPU 单元', 'Colab GPUs': 'Colab GPU', 'Flow Video (Veo)': 'Flow 视频（Veo）', 'Flow Video': 'Flow 视频', 'Image / Voice / Music': '图像 / 语音 / 音乐', 'Voice/Img': '语音/图像', 'LLM & Coding Compute': 'LLM 与编程算力', 'LLM & Code': 'LLM 与编程',
  'SUBSCRIPTION FEE': '订阅费', 'VALUE OUTPUT ($/MO)': '换来的价值（$/月）', 'no retail perks': '没有零售权益',
  '$5/TB storage benchmark': '存储按 $5/TB 计', 'Legacy $10/TB storage on': '已换成旧存储价 $10/TB', 'Ultra 5-cr Veo on': '已打开 Ultra 5 点 Veo',
  'Total shown: $# (#×)': '合计：$#（#×）', 'Net surplus: +$#/mo': '净收益：+$#/月', 'Net surplus: −$#/mo': '净收益：−$#/月', 'Net surplus: $#/mo': '净收益：$#/月', 'Bracket total: $#/mo': '本档合计：$#/月',

  // Figure 3: compute and API prices
  'Notches = 5h lockout cap': '刻痕 = 5 小时限制', 'Fuel Tubes': '用量条', 'API Price Spectrum': 'API 价格谱', 'Google Pro: Carbon Pool': 'Google Pro：Carbon 额度池',
  'Utilization': '利用率', 'Cache Hit': '缓存命中', 'Uncached Max': '无缓存拉满', 'Normal Dev': '日常开发', 'Casual': '轻度使用',
  'Bar chart of monthly API-priced compute for ten plans at the chosen utilization and cache hit rate. Google AI Ultra 20x has the second-highest ceiling at $9,483 a month against $737 for Claude Pro. A second view lists API prices for twelve models.': '条形图：在选定的利用率和缓存命中率下，十种套餐每月按 API 价格折算的算力。Google AI Ultra 20x 的上限排第二，每月 $9,483；Claude Pro 是 $737。另一个视图列出十二个模型的 API 价格。',
  '5h wall': '5h 限制', 'no 5h': '无 5h 限制',
  'On Carbon, Google AI Pro gets <1> instead of <2>.': '换成 Carbon，Google AI Pro 只有 <1>，原来是 <2>。',
  'Effective burn: <1> of uncached cap · Claude Pro <2> ({a}×) · Ultra 20x <3> ({b}×)': '有效消耗：无缓存上限的 <1> · Claude Pro <2>（{a}×） · Ultra 20x <3>（{b}×）',
  'Red tick = monthly fee · sqrt axis': '红线 = 月费 · 平方根轴',
  'Dec 2026 API Price Spectrum': '2026 年 12 月 API 价格谱',
  '<1> · Hollow dot = cached read · Mid dot = fresh input · Solid dot = output (per 1M tokens, log scale)': '<1> · 空心点 = 缓存读取 · 浅色点 = 新输入 · 实心点 = 输出（每百万 token，对数刻度）',
  'Prompt caching cuts input cost 90–97.5%': '提示词缓存让输入成本降低 90–97.5%',
  'Telemetry cap: $#/mo (#h cap)': '实测上限：$#/月（有 # 小时限制）', 'Telemetry cap: $#/mo (no #h wall)': '实测上限：$#/月（无 # 小时限制）',
  'At #% util / #% cache: $#/mo': '利用率 #%、缓存 #% 时：$#/月',
  'Cached: $# · In: $# · Out: $# / #M': '缓存 $#，输入 $#，输出 $#/#M',
  'Fast mode $16/$80; cache read 0.025x': '快速模式 $16/$80；缓存读取 0.025×', 'Batch 50% off ($2/$10)': '批处理五折（$2/$10）', 'Default coding workhorse': '默认的编程主力', 'Up to 100K context tier': '100K 以内上下文的价格',
  'Flagship Pro reasoning; Batch $5/$25': '旗舰 Pro 推理；批处理 $5/$25', 'Short-context flagship reasoning': '短上下文旗舰推理', 'Plus & Codex primary reasoning model': 'Plus 和 Codex 的主力推理模型', 'Free & ChatGPT Go default model': '免费版和 ChatGPT Go 的默认模型',
  'Standard rate from Dec 1, 2026': '2026 年 12 月 1 日起的标准价', '1M context; Pro & Antigravity default': '1M 上下文；Pro 和 Antigravity 的默认模型', 'Google AI Plus primary model': 'Google AI Plus 的主力模型', 'Batch 50% off ($0.375/$1.875)': '批处理五折（$0.375/$1.875）',

  // Figure 4: twelve months of API credits
  'Credit captured': '用掉的额度', 'Expired monthly waste': '每月过期作废', 'Google 12m rollover arc': 'Google 12 个月结转',
  'Zero API': '不用 API', 'Spiky $#': '起伏 $#', 'Steady $#': '稳定 $#', 'Startup $#': '创业公司 $#', 'Avg monthly API bill': '月均 API 账单', 'Spend variance': '花费波动',
  'Twelve months of API spending against two credit grants: $200 that expires each month and $100 that rolls over. With uneven spending part of the $200 grant expires; the $100 grant is fully used.': '十二个月的 API 花费与两种额度对比：一种每月 $200，月底过期；一种每月 $100，可以结转。花费不均匀时，$200 的额度有一部分过期，$100 的额度全部用完。',
  '$200 · EXPIRES MONTHLY': '$200 · 每月过期', 'CLAUDE ULTRA / CHATGPT PRO 200 ($200 GRANT · EXPIRES MONTHLY)': 'CLAUDE ULTRA / CHATGPT PRO 200（$200 额度 · 每月过期）',
  '$100 · 12-MO ROLLOVER': '$100 · 结转 12 个月', 'GOOGLE AI ULTRA 20X ($100 GRANT · 12-MONTH ROLLOVER BANK)': 'GOOGLE AI ULTRA 20X（$100 额度 · 可结转 12 个月）',
  '−$#/mo wasted': '每月浪费 $#', '#% captured': '用掉 #%', '#% used': '用掉 #%', '#% used · $# expired': '用掉 #% · 过期 $#', 'Net $#': '净付 $#',
  'At <1> ({a}% variance): Claude Ultra / Pro 200 net <2> (<3>)': 'API 花费 <1>（波动 {a}%）：Claude Ultra / Pro 200 净付 <2>（<3>）', '$#/mo expires': '每月过期 $#',
  'Google Ultra 20x uses <1> of its $100 grant': 'Google Ultra 20x 用掉 $100 额度的 <1>',
  'Spend $#': '花费 $#', '$# Monthly: $# used · $# expired': '每月过期的 $#：用掉 $# · 过期 $#', '$# Rollover: $# used · $# banked': '可结转的 $#：用掉 $# · 结余 $#',

  // Figure 5: calculator
  'Personas': '人物', 'Pure Coding Engineer': '纯编程工程师', 'Family & Everyday': '家庭日常', 'Solo AI Founder': '独立 AI 创业者', 'AI Video & Creative': 'AI 视频与创作', 'Budget Student': '省钱学生', 'Max-Everything Power User': '全部拉满的重度用户',
  '· Lives in Claude Code / Codex / Antigravity all day, spends $120/mo on APIs, ignores consumer bundles.': '· 整天泡在 Claude Code / Codex / Antigravity 里，每月 API 花 $120，不在乎附带的消费权益。',
  '· Uses 5 TB family cloud storage, YouTube Family, Nest cameras, daily chat & Workspace, light coding.': '· 用 5 TB 家庭云存储、YouTube 家庭版和 Nest 摄像头，每天聊天、用 Workspace，偶尔写代码。',
  '· Spends $250/mo on production APIs, runs continuous agents, needs 2 TB storage & moderate voice/image.': '· 生产环境的 API 每月花 $250，智能体不停运行，需要 2 TB 存储，语音和图像用量中等。',
  '· Generates heavy Veo video clips, Lyria music, images, stores 20 TB of footage, uses YouTube Family.': '· 大量生成 Veo 视频，也生成 Lyria 音乐和图像，存着 20 TB 素材，用 YouTube 家庭版。',
  '· Needs 400 GB–2 TB storage, NotebookLM/research, light coding, zero API spend, price-sensitive.': '· 需要 400 GB–2 TB 存储，用 NotebookLM 做研究，偶尔写代码，不花 API 的钱，在意价格。',
  '· Uses every single perk to the full: 30 TB, YT Family, Health, Nest Adv, Colab, Veo, APIs, heavy agents.': '· 每项权益都用到底：30 TB、YouTube 家庭版、Health、Nest 高级版、Colab、Veo、API 和重度智能体。',
  '· Click any bar to inspect its breakdown.': '· 点任意一条，看它的价值构成。',
  'Storage need': '存储需求', 'None': '无', 'No': '不要', 'Lite': 'Lite', 'Fam': '家庭', 'Home & Health': '家居与健康', 'Std': '标准', 'Adv': '高级', 'Off': '关', 'Std ($#)': '标准（$#）', 'Adv ($#)': '高级（$#）',
  'Coding agents': '编程智能体', 'Light': '轻度', 'Daily': '每天', 'Heavy': '重度', 'API bill / mo': '每月 API 账单', '# u': '# 单元', 'Veo AI video': 'Veo AI 视频', 'Voice & Image': '语音与图像',
  'Ranking of twelve plans by monthly value minus price for the needs chosen above. The top plan is named in the line below.': '按上面选定的需求，用每月价值减去价格，给十二种套餐排名。下面一行写出排名第一的套餐。',
  '$0 NET': '净收益 $0', '{a} Breakdown': '{a} 价值构成', 'Fee $# → Realized $#': '月费 $# → 兑现 $#', '#× return': '#× 回报',
  'Coding & LLM': '编程与 LLM', 'Health/Home': '健康/家居', 'Veo Video': 'Veo 视频', 'Voice/Image': '语音/图像',
  'You picked: <1> (<2>)': '你选的是：<1>（<2>）', 'Top pick: <1> (<2>) <3>': '首选：<1>（<2>）<3>',

  // Figure 6: table
  'Company': '公司', 'All 12': '全部 12 种', 'Click any column header to sort': '点任意列标题排序', 'Plan table, scrolls sideways': '套餐表，可以左右滑动',
  'Plan': '套餐', 'Price': '价格', '5h Wall': '5h 限制', 'Model & Coding': '模型与编程工具', 'Ads': '广告', '12m': '12 个月', '1m': '当月', '5h cap': '5h 限制', 'No 5h': '无 5h 限制',
  'Opus 5.5 & Sonnet 5.5': 'Opus 5.5 和 Sonnet 5.5', 'Basic Gemini CLI': '基础版 Gemini CLI', 'Desktop Codex (light)': '桌面版 Codex（轻量）', 'Antigravity + Ext. Routing': 'Antigravity + 外部智能体调度', 'Claude Code (5×)': 'Claude Code（5×）', 'Codex + Work (No 5h)': 'Codex + Work（无 5h 限制）', 'Antigravity Max + Ext.': 'Antigravity Max + 外部智能体', 'Claude Code (No 5h)': 'Claude Code（无 5h 限制）'
});
