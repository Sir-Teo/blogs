// Words of the figures in "Grading chess moves for humans".
zhWords({
  // Grades. The app itself shows the English names.
  'Book': '谱着', 'Best': '最佳', 'Excellent': '优秀', 'Good': '良好', 'Inaccuracy': '欠准', 'Mistake': '失误', 'Blunder': '严重失误', 'Pending': '待定',
  'Book #': '谱着 #', 'Best #': '最佳 #', 'Excellent #': '优秀 #', 'Good #': '良好 #', 'Inaccuracy #': '欠准 #', 'Mistake #': '失误 #', 'Blunder #': '严重失误 #',
  'White': '白方', 'Black': '黑方', 'White #': '白方 #', 'Black #': '黑方 #',

  // Device
  'Logical cores': '逻辑核心数', 'Cores': '核心', 'Memory': '内存', '# GB': '# GB', '# GB or more': '# GB 或以上', 'Not reported': '未提供',
  'Phone or tablet': '手机或平板', 'Cross-origin isolated': '跨源隔离',
  'Multithreaded': '多线程', 'One thread': '单线程', '# thread': '# 个线程', '# threads': '# 个线程', '# MB hash': '# MB 哈希表', '# line': '# 条线路', '# lines': '# 条线路',
  'One review engine on # of # core': '1 个复盘引擎，占用 #2 个核心里的 #1 个', 'One review engine on # of # cores': '1 个复盘引擎，占用 #2 个核心里的 #1 个', '# review engines on # of # cores': '#1 个复盘引擎，占用 #3 个核心里的 #2 个',
  'The Opera Game’s # positions, all on one engine': '歌剧院对局的 # 个局面，全归一个引擎',
  'The Opera Game’s # positions, # + #': '歌剧院对局的 # 个局面，分成 # + #',
  'The Opera Game’s # positions, # + # + #': '歌剧院对局的 # 个局面，分成 # + # + #',
  'The Opera Game’s # positions, # + # + # + #': '歌剧院对局的 # 个局面，分成 # + # + # + #',

  'Green arrow: the best move now, for White': '绿色箭头：白方接下来的最佳着法', 'Green arrow: the best move now, for Black': '绿色箭头：黑方接下来的最佳着法',

  // Grading one move
  '# of #. You were level. This move loses a pawn.': '第 #1 题，共 #2 题。原本势均力敌，这一步丢了一个兵。',
  '# of #. You were a rook up. This move loses a pawn.': '第 #1 题，共 #2 题。原本多一个车，这一步丢了一个兵。',
  '# of #. You were level. This move loses three pawns.': '第 #1 题，共 #2 题。原本势均力敌，这一步丢了三个兵。',
  '# of #. You were ten pawns up. This move loses three.': '第 #1 题，共 #2 题。原本领先十个兵，这一步丢了三个。',
  '# of #. You were nine and a half pawns down. This move lets them force mate.': '第 #1 题，共 #2 题。原本落后九个半兵，这一步让对方可以强行将杀。',
  'Any move you like. web-chess calls it:': '随便哪一步棋。web-chess 的评级：',
  'What would you call it?': '你会给它什么评语？', 'Your verdict': '你的评语', 'Next question': '下一题', 'Start again': '从头再来', 'Guess five moves': '猜五步棋',
  'Yes, {a}. Chances of winning: #% before, #% after.': '对，{a}。赢棋机会：走棋前 #%，走棋后 #%。',
  'web-chess says {a}. Chances of winning: #% before, #% after.': 'web-chess 的评级是{a}。赢棋机会：走棋前 #%，走棋后 #%。',
  'Yes, {a}. Chances of winning: #% before, #% after. You got # of #.': '对，{a}。赢棋机会：走棋前 #%，走棋后 #%。#4 题里你答对了 #3 题。',
  'web-chess says {a}. Chances of winning: #% before, #% after. You got # of #.': 'web-chess 的评级是{a}。赢棋机会：走棋前 #%，走棋后 #%。#4 题里你答对了 #3 题。',
  'Drag either dot along the curve to try other moves.': '沿曲线拖动任意一个圆点，试试别的棋步。',
  'Winning chances against the engine score, with the positions before and after a move': '引擎分数对应的赢棋机会，标出一步棋之前和之后的局面',
  'pawns, for the side moving': '走棋方的分数（兵）', 'Score before the move': '走棋前的分数', 'Score after the move': '走棋后的分数',
  'before': '前', 'after': '后', '# pawns': '# 个兵', '# points': '# 个百分点', 'more': '更多',
  'Pawns given up': '丢掉的兵', 'Winning chances given up': '丢掉的赢棋机会',
  'Excellent, the milder of the two': '优秀，取较轻的一档', 'Good, the milder of the two': '良好，取较轻的一档', 'Inaccuracy, the milder of the two': '欠准，取较轻的一档', 'Mistake, the milder of the two': '失误，取较轻的一档', 'Blunder, the milder of the two': '严重失误，取较轻的一档',
  'Move accuracy # · #% → #% to win': '单步准确率 # · 赢棋机会 #% → #%',
  '{a}: # before, facing forced mate after, for the side that moved.': '{a}：走棋前 #，走棋后面临强制将杀。分数以走棋方计。',
  '{a}: # before, # after, for the side that moved.': '{a}：走棋前 #，走棋后 #。分数以走棋方计。',

  // One number for a game
  'One blunder in forty': '四十步里一次严重失误', 'Accuracy of each move, with its weight below': '每步棋的准确率，下方是它的权重', 'wt': '权重',
  'Plain mean': '普通平均', 'Volatility-weighted': '按波动加权', 'Harmonic': '调和平均', 'Game accuracy': '全局准确率',
  'Move # of #: accuracy #, weight #.': '第 #1 步，共 #2 步：准确率 #3，权重 #4。', 'Moves': '棋步', 'Reset': '重置',
  'Opera, White': '歌剧院，白方', 'Opera, Black': '歌剧院，黑方', 'Club game, White': '俱乐部，白方', 'Club game, Black': '俱乐部，黑方',

  // Review
  'Chess position under review': '正在复盘的局面', 'Move number': '第几步', 'Play or pause': '播放或暂停', 'First move': '第一步', 'Previous move': '上一步', 'Next move': '下一步', 'Last move': '最后一步',
  'White’s winning chances by move; dots mark inaccuracies, mistakes and blunders': '白方赢棋机会随棋步的变化；圆点标出欠准、失误和严重失误',
  'Engine line': '引擎线路', 'Eval': '评估', 'Accuracy': '准确率',
  'Club vs Intermediate': '俱乐部级对中级', 'Opera Game, 1858': '歌剧院对局，1858 年', 'Opera Game': '歌剧院对局',
  'Morphy against the Duke of Brunswick and Count Isouard, Paris': '莫菲对不伦瑞克公爵和伊苏阿尔伯爵，巴黎',
  'web-chess’s Club level as White, Intermediate as Black': 'web-chess 的俱乐部级执白，中级执黑',
  'gave up # pawns, # points of winning chances': '丢了 # 个兵、# 个百分点的赢棋机会',
  'let a forced mate go, # points of winning chances': '放过了强制将杀，丢了 # 个百分点的赢棋机会',
  'walked into a forced mate, # points of winning chances': '走进了强制将杀，丢了 # 个百分点的赢棋机会',
  'best was {a}': '最佳是 {a}',
  'White #% to win by the score': '按分数算，白方赢棋机会 #%', 'Stockfish’s own split # / # / #': 'Stockfish 自己给的胜 / 和 / 负：# / # / #',
  'Stockfish’s top lines for White': 'Stockfish 给白方的首选线路', 'Stockfish’s top lines for Black': 'Stockfish 给黑方的首选线路', 'depth #': '深度 #',
  'The game is over.': '对局已经结束。', 'Line #: {a}': '线路 #：{a}', 'Game': '棋局', 'Best move': '最佳着法',
  'Game review. Use the left and right arrow keys to step through moves.': '棋局复盘。用左右方向键逐步浏览。',

  // The weak levels
  'Beginner': '入门', 'Novice': '初级', 'Level': '等级', 'Position': '局面', 'Previous position': '上一个局面', 'Next position': '下一个局面',
  'The position whose moves are scored': '正在给各种走法打分的局面', 'What each legal move costs, best first': '每种合法走法的代价，从最好的排起',
  '{a}, White to play after {b} · # legal moves': '{a}，{b} 之后轮到白方 · # 种合法走法', '{a}, Black to play after {b} · # legal moves': '{a}，{b} 之后轮到黑方 · # 种合法走法',
  '{a}, White to play · # legal moves': '{a}，轮到白方 · # 种合法走法', '{a}, Black to play · # legal moves': '{a}，轮到黑方 · # 种合法走法',
  'best': '最好', 'worst': '最差', 'top # lines': '前 # 条线路',
  'Any legal move (before)': '任意合法走法（以前）', 'Top lines only (now)': '只选靠前的线路（现在）', '#% lose #+ pawns': '#% 会丢 # 个兵以上',
  '{a}: Stockfish’s first choice. Played #% of the time before, #% now.': '{a}：Stockfish 的首选。以前有 #% 的概率走这步，现在是 #%。',
  '{a}: costs # pawns, {b}. Played #% of the time before, #% now.': '{a}：代价是 # 个兵，{b}。以前有 #% 的概率走这步，现在是 #%。',
  'Before': '以前', 'Now': '现在',
  'Pawns lost per move, here': '每步丢的兵，当前局面', 'Pawns lost per move, all # positions': '每步丢的兵，全部 # 个局面', 'Moves losing #+ pawns, all positions': '丢 # 个兵以上的棋步，全部局面'
});
