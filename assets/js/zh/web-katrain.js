// Chinese words for the figures of “把 KataGo 放进浏览器标签页”.
// Board coordinates (J3), KataGo, web-katrain, WebGPU, SIMD and the like stay as they are.
zhWords({
  // Backend check
  'Checking this browser…': '正在检测这个浏览器…',
  'GPU shaders': 'GPU 着色器', 'plain JavaScript': '普通 JavaScript',
  'threaded': '多线程', 'one thread': '单线程', 'threaded, SIMD': '多线程，SIMD', 'one thread, SIMD': '单线程，SIMD',
  '{a}, picked': '{a}，已选中', '{a}, available': '{a}，可用', '{a}, unavailable': '{a}，不可用',
  'WebGPU adapter': 'WebGPU 适配器', 'Cross-origin isolated': '跨源隔离', 'Logical cores': '逻辑核心数',
  'yes': '是', 'no': '否', 'hidden': '未公开',

  // Golden position
  'KataGo golden test position, 5 by 5, white to play': 'KataGo 标准测试局面，5×5，轮到白棋',
  'In thousandths. Point at a point to compare the two.': '单位千分之一。指着一个点，可以对比两边的数。', 'In thousandths. Tap a point to compare the two.': '单位千分之一。点一个点，可以对比两边的数。',
  'No difference: the two agree on every point.': '没有差别：两边在每个点上都一样。', 'web-katrain minus KataGo, in thousandths.': 'web-katrain 减去 KataGo，单位千分之一。',
  '{a} is occupied.': '{a} 已有棋子。',
  '{a} policy: KataGo #‰, web-katrain #‰': '{a} 策略：KataGo #‰，web-katrain #‰',
  '{a} ownership: KataGo #‰, web-katrain #‰': '{a} 归属：KataGo #‰，web-katrain #‰',
  'White win rate': '白棋胜率', 'White score lead': '白棋领先目数', 'Largest policy gap': '策略最大差', 'Largest ownership gap': '归属最大差',
  'Network output': '网络输出', 'Source': '来源', 'Policy': '策略', 'Ownership': '归属', 'Difference': '差值',

  '{a}’s ownership of each point, in thousandths': '{a} 给出的每个点的归属，单位千分之一',
  '# of the # numbers differ. Find one and press it.': '#2 个数里有 #1 个不一样。找到一个就点它。',
  'Show me': '告诉我', 'Hide them again': '重新藏起来', 'All #, each off by one in a thousand.': '# 个都在这里，每个只差千分之一。',
  '{a} is # on both.': '{a} 两边都是 #。', '{a}: KataGo says #, web-katrain #. # to go.': '{a}：KataGo 是 #1，web-katrain 是 #2。还剩 #3 个。',
  'Compare everything the two computed': '对比两边算出的全部结果',

  // Playouts
  'Move # position with six lettered candidate moves': '第 # 手之后的局面，六个候选点标着字母',
  'Average win rate over this move’s playouts': '这一手所有推演的平均胜率', 'Unvisited: first-play urgency': '还没访问：用首次访问估值',
  '# playout': '# 次推演', '# playouts': '# 次推演',
  'Step': '单步', 'Reset': '重置', 'Move': '着点', 'prior': '先验', 'visits': '访问', 'N': '次数', 'Win': '胜率',
  'Full search, # visits': '完整搜索，# 次访问', 'Exploration': '探索', 'Exploration constant': '探索常数',

  // Game review
  '# by # self-play game': '#×# 自我对弈棋局',
  'Game review. Use the left and right arrow keys to step through moves.': '复盘。用左右方向键逐手查看。',
  'Move number': '手数', 'First move': '第一手', 'Previous move': '上一手', 'Next move': '下一手', 'Last move': '最后一手',
  'Score lead by move; dots mark moves that lost 1.5 points or more': '每一手后的目数差；圆点标出亏了 1.5 目以上的着法',
  'B+16': '黑+16', 'W+16': '白+16',
  'Lead': '领先', 'Loss': '损失', 'Visits': '访问',
  'Move classes by points lost': '按亏损目数给着法分级',
  'Blunder': '大恶手', 'Mistake': '恶手', 'Inaccuracy': '疑问手', 'Slight loss': '小损', 'Good': '好手', 'Best': '最佳',
  'Blunder #+': '大恶手 #+', 'Mistake #+': '恶手 #+', 'Inaccuracy #+': '疑问手 #+', 'Slight loss #+': '小损 #+', 'Good #+': '好手 #+',
  '{a}, lost #': '{a}，亏 # 目', '{a}, gained #': '{a}，赚 # 目',
  '<1>{a}, lost #': '<1>{a}，亏 # 目', '<1>{a}, gained #': '<1>{a}，赚 # 目',
  'planted slip': '故意安排的失误',
  'Start, Black to play': '开局，轮到黑棋', 'Komi #, Chinese rules': '贴 # 目，中国规则',
  'Move #, Black {a}': '第 # 手，黑 {a}', 'Move #, White {a}': '第 # 手，白 {a}',
  'Move #, Black passes': '第 # 手，黑棋停一手', 'Move #, White passes': '第 # 手，白棋停一手',
  'Black leads by #, #% to win': '黑棋领先 # 目，胜率 #%', 'White leads by #, #% to win': '白棋领先 # 目，胜率 #%',
  'Black to play': '轮到黑棋', 'White to play': '轮到白棋',
  'Both players passed. Game over.': '双方都停了一手，对局结束。', 'End of the recorded game.': '棋谱到此为止。',
  'Board overlay': '棋盘图层', 'Stones': '棋子', 'Territory': '领地', 'Swing': '变化', 'Top moves': '候选点',
  '# point toward Black, # toward White': '# 个点倒向黑棋，# 个点倒向白棋', '# points toward Black, # toward White': '# 个点倒向黑棋，# 个点倒向白棋',
  'No point changed hands by a quarter or more.': '没有哪个点的变化达到四分之一目。',
  'Policy, in percent, before any search': '搜索之前的策略，单位 %',
  'Line after {a}, # moves': '{a} 之后的变化，共 # 手'
});
