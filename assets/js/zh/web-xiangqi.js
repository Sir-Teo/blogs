// Chinese words for the figures of "Compiling a xiangqi engine for the browser".
zhWords({
  // Controls
  'Coordinates': '坐标', 'Notation': '记谱方式', 'Pieces': '棋子样式', 'Characters': '汉字', 'Letters': '字母', 'Undo': '悔棋', 'Start position': '初始局面',
  'Play or pause': '播放或暂停', 'First move': '回到开头', 'Previous move': '上一步', 'Next move': '下一步', 'Last move': '跳到最后', 'Move number': '步数',

  'Green arrow: the best move now, for Red': '绿色箭头：红方接下来的最佳着法', 'Green arrow: the best move now, for Black': '绿色箭头：黑方接下来的最佳着法',

  // The rules
  'Where can this horse jump?': '这匹马能跳到哪里？', 'Press every ? you think it can reach. # of the # are legal.': '你觉得它能到的“?”，都点一下。#2 个里有 #1 个合法。',
  '# of # moves found': '#2 种走法，找到了 #1 种', '# of # moves found, # refused': '#2 种走法，找到了 #1 种，另有 #3 处不能走',
  'Show me': '告诉我', 'Guess the horse again': '再猜一次马',
  'All #, with no wrong guess. Now move the horse, or pick one of the four rules below.': '# 种全找到了，一次也没猜错。现在可以走走这匹马，或者在下面四条规则里挑一条。',
  'All #, with # wrong guess. Now move the horse, or pick one of the four rules below.': '#1 种全找到了，猜错 #2 次。现在可以走走这匹马，或者在下面四条规则里挑一条。',
  'All #, with # wrong guesses. Now move the horse, or pick one of the four rules below.': '#1 种全找到了，猜错 #2 次。现在可以走走这匹马，或者在下面四条规则里挑一条。',
  'The horse can’t pass a piece on its first, straight step. Now move the horse, or pick one of the four rules below.': '马先直走一格，那一格上有子就过不去。现在可以走走这匹马，或者在下面四条规则里挑一条。',
  'Xiangqi board': '象棋棋盘', 'Refused': '不能走',
  'General': '将（帅）', 'Advisor': '士（仕）', 'Elephant': '象（相）', 'Horse': '马', 'Chariot': '车', 'Cannon': '炮', 'Soldier': '兵（卒）',
  '{a} on {b}: 0 moves': '{b} 的{a}：没有走法', '{a} on {b}: 0 moves, # refused': '{b} 的{a}：没有走法，有 # 处不能走',
  '{a} on {b}: # move': '{b} 的{a}：有 # 种走法', '{a} on {b}: # moves': '{b} 的{a}：有 # 种走法',
  '{a} on {b}: # move, # refused': '{b} 的{a}：有 #1 种走法，另有 #2 处不能走', '{a} on {b}: # moves, # refused': '{b} 的{a}：有 #1 种走法，另有 #2 处不能走',
  'Red has no legal move and loses.': '红方无着可走，判负。', 'Black has no legal move and loses.': '黑方无着可走，判负。',
  'Red to move': '轮到红方走', 'Black to move': '轮到黑方走',
  'One point straight, then one diagonal. A piece on the straight step blocks the move.': '先直走一格，再斜走一格。直走的那一格上有子，马就走不过去。',
  'Two points diagonal. A piece on the point between blocks the move, and the river stops the other elephant.': '斜着走两格。中间那个点上有子就走不过去；另一只象被河界拦住。',
  'Moves like a chariot, captures by jumping over exactly one piece.': '走法和车一样，吃子时必须正好隔一个子。',
  'The generals may never face each other on an open file, so this horse cannot move.': '将和帅之间没有子时不能照面，所以这匹马动不了。',
  'Two chariots on one file are front and rear: 前俥 and 後俥, or +R and −R.': '同一条线上有两个车，就分前后：前俥、後俥，或者 +R、−R。',

  // The app's own hints for a refused move
  'Horse leg is blocked.': '蹩马腿。', 'Elephant eye is blocked.': '塞象眼。', 'Cannon captures need exactly one screen.': '炮吃子必须正好隔一个炮架。', 'Cannon moves in straight lines.': '炮只能走直线。', 'Cannon path is blocked.': '炮的路线被挡住了。',
  'Chariot moves in straight lines.': '车只能走直线。', 'Chariot path is blocked.': '车的路线被挡住了。', 'Horse moves one point straight, then one point diagonal.': '马先直走一格，再斜走一格。',
  'Advisor moves one point diagonally inside the palace.': '士在九宫内斜走一格。', 'Advisor must stay inside the palace.': '士不能走出九宫。',
  'General moves one point orthogonally inside the palace.': '将（帅）在九宫内直走一格。', 'General must stay inside the palace.': '将（帅）不能走出九宫。',
  'Generals cannot face each other.': '将帅不能照面。', 'Choose a different destination square.': '换一个落点。', 'That leaves your general in check.': '这样走，自己的将（帅）会被将军。',
  'Elephant moves two points diagonally.': '象斜着走两格。', 'Elephant cannot cross the river.': '象不能过河。', 'Soldiers move forward, then sideways after crossing the river.': '兵（卒）只能向前，过河后才能横走。',
  'Move the side whose turn it is.': '现在轮到另一方走。', 'Choose an empty square or an opposing piece.': '请选空位或对方的棋子。', 'That square is off the board.': '这个位置在棋盘外。', 'There is no piece on that square.': '这个位置上没有棋子。',
  'That move could not be read.': '看不懂这步棋。', 'That move is not legal in this position.': '这个局面下不能这样走。', 'Unknown piece.': '未知的棋子。',

  // The halfmove clock
  'Endgame position': '残局局面', 'Pikafish’s evaluation at every value of the halfmove clock': '半回合计数取每个值时 Pikafish 的评估', 'Halfmove clock': '半回合计数', 'halfmove clock (plies without a capture)': '半回合计数（没有吃子的步数，双方合计）',
  'Sweep the clock from 0 to 120': '让计数从 0 走到 120', 'Clock': '计数', 'Position': '局面', 'mate': '绝杀', 'Mate in three': '三步杀', 'A won ending': '必胜残局',
  'Clock #: mate in #': '计数 #1：#2 步杀', 'Clock #: #, a draw': '计数 #1：#2，和棋', 'Clock #: #': '计数 #1：#2', 'Pikafish’s line: {a}': 'Pikafish 的走法：{a}',

  // Repetition
  'A repeating line': '一段循环的走法', 'Line': '走法', 'Perpetual check': '长将', 'Perpetual chase': '长捉', 'Repeating line. Use the left and right arrow keys to step.': '一段循环的走法。用左右方向键逐步查看。',
  'After {a}, check': '{a} 之后，将军', 'After {a}': '{a} 之后', 'web-xiangqi, in the browser': 'web-xiangqi，在浏览器里判断', 'Pikafish’s own rule judge': 'Pikafish 自带的规则裁判',
  'Nothing to report': '没有要报告的情况', 'Position seen # times; nothing to report yet': '这个局面出现过 # 次，暂时没有要报告的情况', 'Position repeated # times': '局面重复了 # 次',
  'Red is checking perpetually': '红方在长将', 'Black is checking perpetually': '黑方在长将', 'Both sides are checking perpetually': '双方都在长将',
  'Xiangqi rules a perpetual check a loss for the checking side. Red has to vary.': '按象棋规则，长将的一方判负。红方必须变着。', 'Xiangqi rules a perpetual check a loss for the checking side. Black has to vary.': '按象棋规则，长将的一方判负。黑方必须变着。',
  'Both sides are forcing the repetition, which the rules leave as a draw.': '双方都在逼成循环，按规则算和棋。', 'Neither side is checking, so this is a draw unless one side is perpetually chasing.': '双方都没有长将，所以算和棋，除非有一方在长捉。',
  'Red loses by the repetition rules': '按循环规则，红方判负', 'Black loses by the repetition rules': '按循环规则，黑方判负', 'Drawn by repetition': '循环作和', 'No ruling': '不作裁决',

  // The review
  'Xiangqi game under review': '正在复盘的一局象棋', 'Game review. Use the left and right arrow keys to step through moves.': '对局复盘。用左右方向键逐步查看。', 'Red’s winning chances by move; dots mark inaccuracies and mistakes': '红方每一步的胜率；圆点标出缓着和失误',
  'Red': '红方', 'Black': '黑方', 'Engine line': '引擎走法', 'Eval': '评估',
  'Best': '最佳', 'Good': '好棋', 'Inaccuracy': '缓着', 'Mistake': '失误', 'Blunder': '漏着', 'Best #': '最佳 #', 'Good #': '好棋 #', 'Inaccuracy #': '缓着 #', 'Mistake #': '失误 #', 'Blunder #': '漏着 #',
  'Easy': '简单', 'Medium': '中等', '{a} against {b}': '{a}对{b}', 'web-xiangqi’s opponent levels, seed #': 'web-xiangqi 自带的对手级别，随机种子 #',
  '# pawns, # points': '亏 #1 个兵，胜率降 #2 个百分点', 'a forced mate, # points': '评估差了一个绝杀，胜率降 # 个百分点', 'best {a}': '最佳着法 {a}',
  'Red #% by the eval bar’s curve': '按评估条的曲线，红方胜率 #%', 'Pikafish’s top lines for Red · depth #': 'Pikafish 给红方的首选走法 · 深度 #', 'Pikafish’s top lines for Black · depth #': 'Pikafish 给黑方的首选走法 · 深度 #', 'Line #, first two moves': '第 # 条走法的前两步',
  'Red has no legal move: Black wins.': '红方无着可走，黑方胜。', 'Accuracy <1> · <2> · 0-1, no legal move': '准确率：<1> · <2> · 0-1，无着可走', 'Red #': '红方 #', 'Black #': '黑方 #'
});
