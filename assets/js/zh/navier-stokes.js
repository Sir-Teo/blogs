// Chinese words for the map in “Walking through the Lean proof of Navier–Stokes blow-up”.
(function () {
  'use strict';
  var words = {
    // Header, buttons and hints
    'Map of # Lean modules in # libraries, linked by their imports and converging on Solution.lean. The selected item is described below the map. Keys: slash to search, Space for the cascade, plus and minus to zoom, # to reset, I for the proof, F for fullscreen.':
      '#1 个 Lean 模块的地图，分属 #2 个库，由导入关系相连，汇向 Solution.lean。选中的内容在地图下方说明。快捷键：斜杠搜索，空格播放级联，加号和减号缩放，#3 复位，I 查看证明，F 全屏。',
    '616k': '61.6 万', 'files · <1> lines · <2> imports': ' 个文件 · <1>行 · <2> 条导入',
    'Search': '搜索', 'Search Lean proofs': '搜索 Lean 证明', 'Search… (/)': '搜索…（/）', 'Search Lean theorems, libraries, and files': '搜索 Lean 定理、库和文件', 'Close search': '关闭搜索',
    'Cascade': '级联', 'Playing': '播放中', 'Replay inward proof collapse (Space)': '重放证明向内收拢的过程（空格）',
    'Reset zoom to 1× (0)': '缩放恢复到 1×（0）', 'Zoom in (+)': '放大（+）', 'Zoom out (−)': '缩小（−）', 'Zoom in': '放大', 'Zoom out': '缩小', 'Zoom controls': '缩放控件', 'Fit': '适配', 'Zoom to selection': '缩放到选中的内容',
    'Reset': '复位', 'Reset view': '复位视图', 'Reset full cosmos (R / 0)': '回到全图（R / 0）', 'Inspect Lean 4 proof (I)': '查看 Lean 4 证明（I）', 'Fullscreen (F / Esc)': '全屏（F / Esc）',
    'Two fingers to pan and zoom · ⤢ for fullscreen': '双指平移和缩放 · 点 ⤢ 全屏',

    // Shortcuts under the map and labels on it
    'R³ Blow-up': 'R³ 爆破', 'T³ Blow-up': 'T³ 爆破', 'R³ blow-up': 'R³ 爆破', 'T³ blow-up': 'T³ 爆破', 'Thm 7.1': '定理 7.1', 'Thm 7.1 orbit': '定理 7.1 轨道',
    'FixedPoint': '不动点', 'Prop B.1': '命题 B.1', 'Prop B.4': '命题 B.4', 'Prop B.1 mult.': '命题 B.1 乘子', 'Prop B.4 cells': '命题 B.4 单元', 'Galilean T³': '伽利略变换 T³', 'Weak → smooth': '弱 → 光滑', 'Azimuthal gain': '方位增益',
    '# comparators': '# 份比对清单', 'Q.E.D. (conditional) · 6 comparators · 3 axioms': '证毕（有条件）· 6 份比对清单 · 3 条公理',
    'CELL & COERCIVE SUPPLY': '单元与强制性', 'BLOW-UP ON R³ & T³': 'R³ 与 T³ 上的爆破', 'CERTIFICATE & FIXED POINT': '证书与不动点',
    'Cell & coercive supply': '单元与强制性', 'Blow-up on R³ & T³': 'R³ 与 T³ 上的爆破', 'Certificate & fixed point': '证书与不动点',

    // Libraries and clusters. Names of folders and file prefixes stay.
    'CertCell (Cell Calculus)': 'CertCell（单元演算）', 'Cert (Coercive & Orbit)': 'Cert（强制性与轨道）', 'CellReduction (Bridge)': 'CellReduction（衔接）', 'CertTorus (Regularity)': 'CertTorus（正则性）',
    'Uniqueness (R³ Blow-up)': 'Uniqueness（R³ 爆破）', 'Torus (T³ Blow-up)': 'Torus（T³ 爆破）', 'FreqTr (Fourier Modes)': 'FreqTr（傅里叶模态）', 'Frac (α-Dissipation)': 'Frac（α 阶耗散）',
    'FracCert (Rotating Cert)': 'FracCert（旋转证书）', 'FracCell (501/500 Cells)': 'FracCell（501/500 单元）', 'Solution · Spectral · Spec': 'Solution · 谱 · 规范',
    'Root & Spec': '根与规范', 'Root': '根', 'Core': '核心', '{a} Core': '{a} 核心', '{a} Core (#)': '{a} 核心（#）', 'Core (#)': '核心（#）', 'Challenges': '题目陈述', 'Challenges (#)': '题目陈述（#）', 'Solution & Root': 'Solution 与根', 'Solution & Root (#)': 'Solution 与根（#）', 'Root & Spec (#)': '根与规范（#）',

    // Hover card. Its parts are joined with “ · ”.
    '# prereq → # downstream': '# 项前置 → # 项下游', '# prereqs → # downstream': '# 项前置 → # 项下游', 'depth #': '深度 #', '#L': '# 行',
    '# line': '# 行', '# lines': '# 行', '# thm': '# 条定理', '# thms': '# 条定理', '# import': '导入 # 个', '# imports': '导入 # 个', '# caller': '# 个调用方', '# callers': '# 个调用方',
    '# .lean module': '# 个 .lean 模块', '# .lean modules': '# 个 .lean 模块', '# .lean file': '# 个 .lean 文件', '# .lean files': '# 个 .lean 文件',
    'click for Lean 4 proof': '点击查看 Lean 4 证明', 'click for full proof': '点击查看完整证明', 'click to browse proofs': '点击浏览证明', 'Click to fly into {a}': '点击飞入 {a}',

    // Line below the map
    '{a} · # lines · # thms · <1> imports · <2> callers': '{a} · #1 行 · #2 条定理 · 导入 <1> 个 · <2> 个调用方',
    '<1> prereqs → <2> downstream': '<1> 项前置 → <2> 项下游', '<1> .lean files ({a} lines) · tap any star to trace imports & proof': '<1> 个 .lean 文件（{a} 行）· 点任意一颗星，追踪导入并读证明',
    'Hide proof ✕': '收起证明 ✕', 'Read proof { }': '读证明 { }', 'Lean proof { }': 'Lean 证明 { }', 'Hide files ✕': '收起文件 ✕', 'Browse # proofs { }': '浏览 # 个证明 { }',

    // Drawer
    'Lean 4 proof inspector': 'Lean 4 证明查看器', 'Drag to resize or close inspector': '拖动可调整大小或关闭查看器', 'Close inspector': '关闭查看器', 'Back ([)': '返回（[）', 'Half sheet': '收到半屏', 'Expand sheet': '展开面板', 'Compact drawer (W)': '收窄抽屉（W）', 'Expand proof reader (W)': '加宽证明阅读区（W）',
    'Full proof (#L)': '完整证明（# 行）', 'Full proof': '完整证明', 'Loading…': '正在加载…', 'Excerpt': '节选', 'Show all # lines (currently L#–#)': '显示全部 # 行（当前为第 #–# 行）',
    'Declarations in file (#)': '文件里的声明（#）', 'Fetching complete {a}.lean…': '正在读取完整的 {a}.lean…', 'Loading {a}.lean…': '正在加载 {a}.lean…',
    'Full source unavailable offline ({a}). Showing cached declaration.': '现在读不到完整源码（{a}），先显示缓存的声明。', 'Could not fetch {a}.lean ({b}). <1>': '没能读取 {a}.lean（{b}）。<1>', 'Open on GitHub ↗': '在 GitHub 上打开 ↗',
    'Failed to fetch': '网络请求失败', 'Load failed': '网络请求失败', 'NetworkError when attempting to fetch resource.': '网络请求失败',
    'Imports (# in-repo)': '导入（仓库内 # 个）', 'Trace on map': '在图上追踪', 'Imported by (# modules)': '被导入（# 个模块）', 'Open {a}': '打开 {a}',
    'Lean 4 file': 'Lean 4 文件', 'Previous file in cluster (,)': '簇里的上一个文件（,）', 'Next file in cluster (.)': '簇里的下一个文件（.）', 'Verified spine declarations (#)': '已验证的主干声明（#）', 'Sub-families (#)': '子族（#）',
    'Fly to star in outer cosmos': '飞到外圈的那颗星', '✦ {a}.lean (#L)': '✦ {a}.lean（# 行）', 'Spine prerequisites (# · # total)': '主干前置（直接 # · 总计 #）', 'Used by (# · # downstream)': '被用于（直接 # · 下游 #）',
    '#% of repo': '占仓库 #%', '<1> · <2> Lean modules across <3> lines of proof code.': '<1> · <2> 个 Lean 模块，共 <3> 行证明代码。',
    '# .lean proofs': '# 个 .lean 证明', '# .lean proofs (by size)': '# 个 .lean 证明（从大到小）', '# matching of #': '匹配 #1 个，共 #2 个', '#+ matching of #': '匹配 #1 个以上，共 #2 个', 'Filter # .lean proofs…': '筛选 # 个 .lean 证明…', 'No .lean files match “{a}”.': '没有匹配“{a}”的 .lean 文件。', '+ Show 120 more': '+ 再显示 120 个', 'Browse on GitHub ↗': '在 GitHub 上浏览 ↗',
    'export': '对外定理', 'engine': '引擎', 'bridge': '桥接', 'def': '定义', 'theorem': '定理', 'structure': '结构', 'proved': '已证明', 'comparator': '已比对',

    // Search
    'thm': '定理', 'dir': '目录', 'file': '文件', '# files': '# 个文件', 'No matches for “{a}”': '没有匹配“{a}”的结果',

    // Declarations taken from a module: the text is made from its numbers
    '# lines · # theorems · # callers in Breakdown/{a}.': '#1 行 · #2 条定理 · #3 个调用方，位于 Breakdown/{a}。',
    '# lines · # theorems · # callers in Breakdown/{a}. Key verified module at depth # from Solution.lean.': '#1 行 · #2 条定理 · #3 个调用方，位于 Breakdown/{a}。已验证的关键模块，距 Solution.lean 的深度为 #4。'
  };

  // Theorems: name, what it says, why it matters. The drawer joins the last two into one paragraph.
  [
    ['Blow-up on R³ and T³ from cell certificate', '单元证书 → R³ 与 T³ 上的爆破',
      '15-condition CellSystemCondition implies finite-time smooth blow-up on both R³ and T³.', '由 15 个条件组成的 CellSystemCondition，推出 R³ 和 T³ 上的光滑有限时间爆破。',
      'Top comparator-verified theorem tying together all 2,259 files of Breakdown/.', '经 comparator 比对的最顶层定理，把 Breakdown/ 的全部 2,259 个文件串在一起。'],
    ['Theorem 1.1: R³ blow-up from profile', '定理 1.1：剖面 → R³ 爆破',
      'Any smooth backward discretely self-similar profile yields compactly supported finite-energy blow-up on R³.', '任何光滑的向后离散自相似剖面，都能给出 R³ 上初值紧支、能量有限的爆破。',
      'Disproves Clay Millennium statement (A) and proves (C) for every viscosity ν > 0.', '对每个黏性 ν > 0，否定克雷千禧年命题 (A)，证明命题 (C)。'],
    ['Theorem 1.1: T³ blow-up from profile', '定理 1.1：剖面 → T³ 爆破',
      'Any smooth backward discretely self-similar profile yields smooth periodic blow-up on T³.', '任何光滑的向后离散自相似剖面，都能给出 T³ 上光滑的周期爆破。',
      'Disproves Clay Millennium statement (B) and proves (D) via large-period dilation T = L⁻².', '用大周期伸缩 T = L⁻²，否定克雷千禧年命题 (B)，证明命题 (D)。'],
    ['Theorem 7.1: Extended certificate → orbit', '定理 7.1：扩展证书 → 轨道',
      'An extended certificate (C¹ profile, weak second derivative, coercive model) yields a weak periodic similarity profile.', '一份扩展证书（C¹ 剖面、弱二阶导数、强制性模型）给出一个弱的周期相似剖面。',
      'Core analytical existence theorem verified by comparator-certificate.json.', '核心的分析存在性定理，由 comparator-certificate.json 比对。'],
    ['Fractional α = 501/500 blow-up from cells', '单元 → 分数阶 α = 501/500 爆破',
      '12-condition fractional CellSystemCondition implies smooth blow-up on R³ and T³ for ν(-Δ)^(501/500).', '由 12 个条件组成的分数阶 CellSystemCondition，推出 ν(-Δ)^(501/500) 在 R³ 和 T³ 上的光滑爆破。',
      'Companion hyperdissipative theorem whose simpler mechanism led to the α = 1 profile.', '配套的超耗散定理。它的机制更简单，后来引出了 α = 1 的剖面。'],
    ['Direct R³ blow-up from weak profile', '弱剖面 → 直接得到 R³ 爆破',
      'Derives BreakdownOnSpace directly from a weak L⁶/H¹ periodic similarity profile without smoothness.', '不要求光滑，直接从弱的 L⁶/H¹ 周期相似剖面推出 BreakdownOnSpace。',
      'Bypasses Proposition 7.11 on R³; verified by comparator.json.', '在 R³ 上绕过命题 7.11，由 comparator.json 比对。'],
    ['Basic certificate → weak similarity orbit', '基本证书 → 弱相似轨道',
      'Produces a nonzero weak periodic self-similar profile from a C² coercive certificate.', '从 C² 强制性证书得到一个非零的弱周期自相似剖面。',
      'Earlier smooth-certificate version of Theorem 7.1.', '定理 7.1 较早的光滑证书版本。'],
    ['Mode-weighted multiplier density estimate', '按模态加权的乘子密度估计',
      'Constructs a controlled multiplier field M bounding positive vs negative coercive energy densities.', '构造一个受控的乘子场 M，比较正负两部分强制能量密度并给出界。',
      'Turns rotating-frame frequencies into positive coercive terms.', '把旋转参考系里的频率变成正的强制项。'],
    ['Azimuthal Poincaré gain (|n|-1)²/r²', '方位庞加莱增益 (|n|-1)²/r²',
      'For azimuthal mode |n| ≥ 2, squared velocity and gradient modes gain (|n|-1)²/r² and (|n|-2)²/r².', '方位模态 |n| ≥ 2 时，速度模态和梯度模态的平方分别得到增益 (|n|-1)²/r² 和 (|n|-2)²/r²。',
      'Key mechanism suppressing high angular harmonics away from the axis.', '在远离对称轴处压住高阶角向谐波的关键机制。'],
    ['Angular-averaged vortex stretching bound', '涡拉伸的角平均界',
      'Bounds the period- and rotation-averaged vortex stretching quadratic form mode by mode.', '对周期和旋转取平均后，逐个模态控制涡拉伸的二次型。',
      'Controls the destabilizing (v·∇)W stretching interaction across the 19 spiral arms.', '控制 19 条旋臂上会破坏稳定的拉伸作用 (v·∇)W。'],
    ['Proposition B.1: Weak piece multiplier density', '命题 B.1：弱形式的分段乘子密度',
      'Piecewise-weighted multiplier density inequality using only weak second derivatives of the model.', '分段加权的乘子密度不等式，只用到模型的弱二阶导数。',
      'Stated in the paper; full proof only in Lean.', '论文里只有陈述，完整证明只在 Lean 里。'],
    ['Piecewise data → extended coercive clause', '分段数据 → 扩展强制性条款',
      'Assembles the global linearized coercive a priori estimate from piecewise harmonic weights.', '用分段的谐波权重拼出全局的线性化强制先验估计。',
      'Feeds directly into the extended certificate hypothesis.', '直接用作扩展证书的假设。'],
    ['Fractional certificate → rotating profile', '分数阶证书 → 旋转剖面',
      'Time-independent certificate produces a smooth rotating self-similar profile for 1 < α < 5/4.', '当 1 < α < 5/4 时，不含时间的证书给出一个光滑的旋转自相似剖面。',
      'Verified by comparator-fractional-certificate.json.', '由 comparator-fractional-certificate.json 比对。'],
    ['Fractional R³ blow-up (1 < α < 5/4)', '分数阶 R³ 爆破（1 < α < 5/4）',
      'Rotating fractional self-similar profile yields compactly supported blow-up for ν(-Δ)^α on R³.', '旋转的分数阶自相似剖面，给出 ν(-Δ)^α 在 R³ 上初值紧支的爆破。',
      'Verified by comparator-fractional.json.', '由 comparator-fractional.json 比对。'],
    ['Fractional T³ blow-up (1 < α < 5/4)', '分数阶 T³ 爆破（1 < α < 5/4）',
      'Rotating fractional self-similar profile yields smooth periodic blow-up for ν(-Δ)^α on T³.', '旋转的分数阶自相似剖面，给出 ν(-Δ)^α 在 T³ 上光滑的周期爆破。',
      'Verified by comparator-fractional.json.', '由 comparator-fractional.json 比对。'],
    ['CellLayerBreakdownClosed (R³ closure)', 'CellLayerBreakdownClosed（R³ 收尾）',
      'Closes the 15-condition CellSystemCondition into BreakdownOnSpace on R³.', '从 15 个条件的 CellSystemCondition 一直推到 R³ 上的 BreakdownOnSpace。',
      'Bridges 462 CertCell files and 127 CellReduction files into Solution.lean.', '把 CertCell 的 462 个文件和 CellReduction 的 127 个文件接到 Solution.lean。'],
    ['CertificateCorollary (R³ & T³ closure)', 'CertificateCorollary（R³ 与 T³ 收尾）',
      'Combines R³ weak breakdown and T³ regularity upgrade into the dual Millennium conclusion.', '把 R³ 上的弱剖面爆破和 T³ 上的正则性提升合在一起，得到千禧年问题的两个结论。',
      'Final assembly theorem imported by Solution.lean.', '最后的组装定理，由 Solution.lean 导入。'],
    ['Weak → smooth Leray profile (T³)', '弱 → 光滑的勒雷剖面（T³）',
      'Upgrades a weak periodic similarity profile to a smooth decaying profile for the torus argument.', '把弱的周期相似剖面提升为光滑且衰减的剖面，供环面的论证使用。',
      'Internal Lean counterpart of Proposition 7.11 (KNSS regularity + Chae–Wolf decay).', '命题 7.11 在 Lean 内部的对应版本（KNSS 正则性 + Chae–Wolf 衰减）。'],
    ['FixedPointBox (parameter-box fixed point)', 'FixedPointBox（参数盒子里的不动点）',
      'Brouwer/contraction fixed point in a finite parameter box α ∈ K closing the nonlinear equation.', '在有限维参数盒子 α ∈ K 里，用布劳威尔定理加压缩映射得到不动点，解出非线性方程。',
      'Formalization uses this box contraction where the paper uses Schauder–Tychonoff.', '论文在这里用 Schauder–Tychonoff，形式化改用这个盒子论证。'],
    ['Proposition B.4: Local cell form bound', '命题 B.4：单元上的局部二次型界',
      'Assembles quadratic-form lower bounds on each meridian rectangle Q = [r₁,r₂]×[z₁,z₂].', '在每个子午面矩形 Q = [r₁,r₂]×[z₁,z₂] 上拼出二次型的下界。',
      'Stated in the paper; full proof only in Lean.', '论文里只有陈述，完整证明只在 Lean 里。'],
    ['CertCell.StatementDefs (6,263 lines)', 'CertCell.StatementDefs（6,263 行）',
      'Defines the 7 kinds of cell-layer data, tree matrices, and 15 conditions of CellSystemCondition.', '定义 7 类单元层数据、树上的矩阵，以及 CellSystemCondition 的 15 个条件。',
      'Largest file in Breakdown/ (6,263 lines).', 'Breakdown/ 里最大的文件（6,263 行）。'],
    ['Real spectral dichotomy (essential radius < 1)', '实谱二分（本质谱半径 < 1）',
      'Splits the monodromy operator M into a decaying subspace (< Θⁿ) and a finite-dimensional unstable part.', '把单值算子 M 分成一个衰减子空间（< Θⁿ）和一个有限维的不稳定部分。',
      'Eliminates the need to compute eigenvalues of the linearization.', '有了它，就不用计算线性化的特征值。'],
    ['Lyapunov–Perron right inverse & contraction', '李雅普诺夫–佩龙右逆与压缩映射',
      'Builds a bounded right inverse modulo finite-dimensional E ⊂ C∞_{c,div} and runs the Ḣ¹ contraction.', '在模去有限维 E ⊂ C∞_{c,div} 的意义下构造有界右逆，再做 Ḣ¹ 上的压缩映射。',
      'Produces blow-up stable in finite codimension without time/phase modulation.', '得到在有限余维意义下稳定的爆破，不需要调制时间或相位。'],
    ['Radial cutoff bounds', '径向截断的界',
      'Bounds the gradient of a smooth radial cutoff by c/r and its Laplacian by c/r², for every radius r.', '对每个半径 r，光滑径向截断的梯度不超过 c/r，拉普拉斯不超过 c/r²。',
      'Localizes the energy estimates in the whole-space uniqueness argument.', '在全空间的唯一性论证里，把能量估计局部化。'],
    ['Galilean frame & torus reduction', '伽利略参考系与环面归约',
      'Turns blow-up on the torus into breakdown, removing non-periodic pressure drift by a Galilean shift.', '用伽利略平移去掉压强里不周期的漂移，把环面上的爆破转成破裂命题。',
      'Completes Theorem 1.1 on T³ = R³/Z³.', '在 T³ = R³/Z³ 上完成定理 1.1。'],
    ['FreqTr.Realization (59 callers)', 'FreqTr.Realization（59 个调用方）',
      'Realizes the Fourier/bilinear Ḣ¹ test-function identities and heat-Leray kernel formulas.', '落实傅里叶与双线性的 Ḣ¹ 检验函数恒等式，以及热–勒雷核的公式。',
      'Most-imported single module across the entire repository (59 direct callers).', '整个仓库里被导入最多的模块（59 个直接调用方）。'],
    ['FracCell.FinalChain (1,708 lines)', 'FracCell.FinalChain（1,708 行）',
      'Chains spectral blocks, cell analysis, and exterior bounds into α = 501/500 blow-up.', '把谱分块、单元分析和外部区域的界串起来，得到 α = 501/500 的爆破。',
      'Top assembly file for the 488-file FracCell library.', 'FracCell 库（488 个文件）最顶层的组装文件。']
  ].forEach(function (t) { words[t[0]] = t[1]; words[t[2]] = t[3]; words[t[2] + ' ' + t[4]] = t[3] + t[5]; });

  zhWords(words);
})();
