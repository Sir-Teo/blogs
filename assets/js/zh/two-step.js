// 用一条没画完的曲线建立需求模型
zhWords({
  // Shared by several figures
  'Move Now': '移动“现在”', 'All forecasts update together': '所有预测一起更新', '#% elapsed': '已过 #%',
  '# percent elapsed; # days before takeoff': '窗口已过百分之 #1；距起飞 #2 天',
  'Window elapsed →': '时间窗口已过比例 →', 'Position in window (% elapsed)': '在时间窗口中的位置（已过百分比）',
  'Inspect interval, fraction of window elapsed': '查看某个时段，按窗口已过比例选择',
  'Baseline': '基线', 'Baseline total': '基线总量', 'Future': '未来', 'Unobserved': '未观测', 'Now': '现在',
  'Searches (% of baseline total)': '搜索量（占基线总量的百分比）', 'Searches so far (% of baseline total)': '目前的搜索量（占基线总量的百分比）',
  'Observed, adjusted': '观测值（已折算）', 'Predicted searches still to come': '预计还会到来的搜索',

  // Page frame of this post
  'Research notes': '研究笔记', 'All notes': '全部笔记', '# sections': '# 节',

  // The searches so far
  'The reference pattern and searches so far': '参考规律和目前的搜索', 'Input view': '选择显示内容', 'Observed': '已观测',
  'Your guess: still to come': '你的猜测：还会来多少', 'Your guess': '你的猜测', 'drag': '拖动', 'no guess yet': '还没猜', '#% of the baseline total': '基线总量的 #%',
  'You say #% of a usual total is still to come. We’ll check it against the forecasts below.': '你猜后面还会来平时总量的 #%。等下面的预测做完，我们再来对答案。',
  'Expected so far': '目前的预期', 'Recorded searches': '记录到的搜索',
  'Expected searches in the elapsed part of each interval, compared with recorded searches. Future intervals are hidden.': '每个时段已过部分的预期搜索量，与记录到的搜索对比。未来的时段没有显示。',
  'A reference search pattern, before changing the total or when searches arrive.': '参考搜索规律，总量和到达时间都还没有改动。',
  'Searches arrive faster at the start. The shaded future is still hidden.': '开头的搜索来得更快。阴影里的未来还藏着。',
  'This is the pattern we would expect if nothing unusual happened.': '如果没有什么特别的事，搜索就该是这个样子。',

  // One multiplier
  'A single multiplier lifts the whole curve': '一个倍数抬高整条曲线', 'Single multiplier': '单一倍数', 'One multiplier': '单一倍数',
  'The first forecast scales every interval equally. Recorded searches arrive earlier than this curve predicts.': '第一个预测把每个时段放大同样的倍数。记录到的搜索比这条曲线预测的来得更早。',
  'Searches still expected, as a share of the reference total, under the baseline and single-multiplier forecast.': '基线和单一倍数各自预测还会到来的搜索，以占参考总量的比例表示。',
  'The multiplier gives every future interval the same increase, even when the early lead is fading.': '哪怕早期的领先正在消退，这个倍数还是给未来每个时段加上同样的涨幅。',

  // Total and timing
  'The total and the timing': '总量和时间分布', 'Change the search pattern': '改变搜索规律', 'More total': '总量更多', 'Earlier': '来得更早', 'Both': '两者都有',
  'Total searches': '搜索总量', 'Timing shift': '时间偏移', '#% earlier': '提前 #%', '#% later': '推后 #%',
  '#% change in total searches': '搜索总量变化 #%', '# percent of the window': '移动窗口长度的百分之 #', '# percent of the window earlier': '提前窗口长度的百分之 #', '# percent of the window later': '推后窗口长度的百分之 #',
  'Still to come': '尚未到来', 'M · same total': 'M · 总量不变', 'searches so far': '目前的搜索（较基线）', 'still to come': '还会到来的（较基线）', 'Changed curve': '改动后的曲线',
  'Searches added up through time for the reference and changed curves, split at the moment we stop observing.': '参考曲线和改动后曲线的累计搜索量，在停止观测的那一刻分成前后两段。',
  'Fraction already arrived': '已经到来的比例',
  '<1> · The endpoint stays fixed. Today’s extra searches have moved out of the shaded future.': '<1> · 终点没有动。今天多出来的搜索，是从阴影里的未来挪过来的。',
  '<1> · Only the total changes. Searches so far and searches still to come move together.': '<1> · 只有总量在变。目前的搜索和还没来的搜索一起增减。',
  '<1> · The flight looks busier now, yet fewer searches remain. Earlier activity has already used up part of its future.': '<1> · 这趟航班现在看着更热闹，剩下的搜索却更少。提前到来的搜索已经用掉了一部分未来。',
  '<1> · Searches move later, leaving more of the total in the shaded future. Follow the endpoint to see the separate volume change.': '<1> · 搜索往后移，总量里有更多留在阴影里的未来。总量本身的变化，要看终点。',
  '<1> · The endpoint follows the total; the count at Now also follows timing. Trace both to see where the busy start comes from.': '<1> · 终点只跟着总量走，“现在”处的数量还会受时间分布影响。两个一起看，就知道热闹的开头从哪儿来。',

  // Fit
  'Matching the observed arrival times': '对上观测到的到达时间', 'One interval. Two explanations.': '一个时段，两种解释。',
  'A larger total and earlier searches can fit the same count. Move Now forward to observe another interval.': '总量更大，或者搜索来得更早，都能解释同一个数量。把“现在”往后移，再观测一个时段。',
  'Keeping the baseline until timing can be estimated.': '在能估计时间分布之前，先沿用基线。',
  'Share of recorded searches': '占已记录搜索的比例', 'Recorded': '记录', 'Fitted': '拟合', 'Earlier ← average arrival → later': '更早 ← 平均到达时间 → 更晚',
  'Baseline shape': '基线形状', 'Fitted timing': '拟合的时间分布', 'Observed shares': '观测到的占比',
  'Fit when searches arrive by comparing their shares across observed intervals, without estimating the total for the whole window yet.': '比较搜索在各个已观测时段的占比，拟合出到达时间，暂时不估计整个窗口的总量。',
  'The recorded and fitted average arrival times line up.': '记录的平均到达时间和拟合的平均到达时间对齐了。',

  // Forecast
  'Forecasting the remaining searches': '预测剩余的搜索', 'Reveal generating curve': '显示生成曲线', 'Hide generating curve': '隐藏生成曲线', 'Generating curve': '生成曲线',
  'Scale only': '只用倍数', 'Fitted · R': '拟合 · R', 'Baseline held': '沿用基线',
  'The generating curve is revealed as a dashed line, after making the forecast.': '预测做完之后，生成曲线以虚线显示出来。',
  'Predicted searches in each interval. The generating curve is hidden while the forecast is made.': '每个时段的预测搜索量。做预测时，生成曲线是隐藏的。',
  'Now check against the generating curve': '现在和生成曲线对照', 'Compare predicted future searches as shares of baseline total searches.': '比较各种预测给出的未来搜索量，以占基线总量的比例表示。',
  'Fraction expected by Now': '到“现在”为止预期到来的比例',
  'Unresolved · baseline held. <1> · Observe a second interval before estimating timing. The blue bar holds the original baseline, total included.': '还无法判断，沿用基线。<1> · 要先观测到第二个时段，才能估计时间分布。蓝柱原样沿用基线，总量也不变。',
  'Fitted <1> · The timing fit is closer to the generating curve at this cutoff. Your guess beat both.': '拟合得到 <1> · 在这个截止点，时间拟合离生成曲线更近。你的猜测比两个预测都准。',
  'Fitted <1> · The timing fit is closer to the generating curve at this cutoff. Your guess beat one of the two.': '拟合得到 <1> · 在这个截止点，时间拟合离生成曲线更近。你的猜测赢了其中一个。',
  'Fitted <1> · The timing fit is closer to the generating curve at this cutoff. Both forecasts beat your guess.': '拟合得到 <1> · 在这个截止点，时间拟合离生成曲线更近。两个预测都比你猜得准。',
  'Fitted <1> · The scale-only forecast is closer here. Short, noisy histories can mislead the timing fit. Your guess beat both.': '拟合得到 <1> · 这里反而是只用倍数的预测更近。记录又短、噪声又大时，时间拟合可能被误导。你的猜测比两个预测都准。',
  'Fitted <1> · The scale-only forecast is closer here. Short, noisy histories can mislead the timing fit. Your guess beat one of the two.': '拟合得到 <1> · 这里反而是只用倍数的预测更近。记录又短、噪声又大时，时间拟合可能被误导。你的猜测赢了其中一个。',
  'Fitted <1> · The scale-only forecast is closer here. Short, noisy histories can mislead the timing fit. Both forecasts beat your guess.': '拟合得到 <1> · 这里反而是只用倍数的预测更近。记录又短、噪声又大时，时间拟合可能被误导。两个预测都比你猜得准。',
  'Fitted <1> · The timing fit is closer to the generating curve at this cutoff.': '拟合得到 <1> · 在这个截止点，时间拟合离生成曲线更近。',
  'Fitted <1> · The scale-only forecast is closer here. Short, noisy histories can mislead the timing fit.': '拟合得到 <1> · 这里反而是只用倍数的预测更近。记录又短、噪声又大时，时间拟合可能被误导。',
  'Fitted <1> · The blue R bar is the forecast still to come. Reveal the generating curve to check it.': '拟合得到 <1> · 蓝色的 R 柱是预计还会到来的搜索。显示生成曲线，就能检验它。',

  // Too early to tell
  'One interval leaves two explanations': '只有一个时段，就有两种解释', 'More intervals separate timing from total': '时段多了，时间分布和总量就能分开',
  'Stop observing at': '观测截止于', 'Zoom': '放大', '#% of the window elapsed': '窗口已过 #%', 'Change in total searches': '搜索总量的变化',
  'Timing θ × window length · zoomed in': '时间参数 θ × 窗口长度 · 已放大', 'Timing θ × window length · earlier ← 0 → later': '时间参数 θ × 窗口长度 · 更早 ← 0 → 更晚',
  'Known setting': '已知设定', 'Worse fit': '拟合较差', 'Better fit': '拟合较好',
  'Volume and timing likelihood for a synthetic observation window. A ridge of equally good solutions prevents identification.': '合成观测窗口里，总量和时间分布的似然。一整条同样好的解连成山脊，无法判断是哪一个。',
  'Volume and timing likelihood for a synthetic observation window. Additional observed intervals narrow the high-likelihood region.': '合成观测窗口里，总量和时间分布的似然。观测的时段越多，高似然区域越窄。',
  'Volume and timing likelihood for a synthetic observation window. Zoomed axes near truth. A ridge of equally good solutions prevents identification.': '合成观测窗口里，总量和时间分布的似然。坐标轴已放大到真实值附近。一整条同样好的解连成山脊，无法判断是哪一个。',
  'Volume and timing likelihood for a synthetic observation window. Zoomed axes near truth. Additional observed intervals narrow the high-likelihood region.': '合成观测窗口里，总量和时间分布的似然。坐标轴已放大到真实值附近。观测的时段越多，高似然区域越窄。',
  '<1> observed interval · total and timing cannot be separated': '已观测 <1> 个时段 · 总量和时间分布分不开',
  '<1> observed intervals · the pattern helps separate total and timing': '已观测 <1> 个时段 · 规律有助于分开总量和时间分布',
  'A higher total with later searches and a lower total with earlier searches both explain this snapshot.': '总量更高、来得更晚，或者总量更低、来得更早，都能解释这份快照。',
  'New intervals show whether the lead fades or persists, so fewer explanations fit.': '新的时段会告诉我们领先是在消退还是在持续，说得通的解释就少了。'
});
