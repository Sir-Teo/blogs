// Chinese words for the figures of "What my camera roll taught a diffusion model".
(function () {
  'use strict';
  // The 64 subjects. Figures show them with and without the leading article.
  var scenes = {
    'a red bicycle beside a brick wall': '砖墙边的红色自行车', 'a corner shop with a striped awning': '挂条纹遮阳篷的街角小店', 'a bus stop with an empty bench': '长椅空着的公交站', 'a puddle reflecting a fire escape': '映着防火梯的水洼',
    'a laundromat seen through glass': '隔着玻璃看到的自助洗衣店', 'a yellow taxi crossing a junction': '穿过路口的黄色出租车', 'a flower stall at a market': '市场里的花摊', 'a row of blue mailboxes': '一排蓝色邮箱',
    'a mountain lake edged with pines': '松林环绕的山间湖泊', 'a single oak in a snowy field': '雪地里的一棵橡树', 'a footpath through tall grass': '高草丛中的小路', 'a mossy waterfall in a ravine': '峡谷里长满青苔的瀑布',
    'waves hitting a dark headland': '拍打深色岬角的海浪', 'an orchard on a hillside': '山坡上的果园', 'red dunes under a clear sky': '晴空下的红色沙丘', 'a wooden bridge over a creek': '小溪上的木桥',
    'a bowl of noodles with scallions': '撒了葱花的一碗面', 'a cut lemon on a blue plate': '蓝盘子上切开的柠檬', 'a loaf of sourdough on a board': '案板上的酸面包', 'a steaming pot near a window': '窗边冒着热气的锅',
    'a glass carafe beside two cups': '两只杯子旁的玻璃水瓶', 'tomatoes in a metal colander': '金属沥水篮里的番茄', 'a pan of dumplings': '一锅煎饺', 'a slice of cake with one candle': '插着一根蜡烛的蛋糕',
    'a black cat on a windowsill': '窗台上的黑猫', 'a small white dog on a rug': '地毯上的小白狗', 'a sparrow on a wire': '电线上的麻雀', 'ducks swimming in a pond': '池塘里游水的鸭子',
    'a horse beside a fence': '围栏边的马', 'a tortoise on a garden path': '花园小径上的陆龟', 'a butterfly on lavender': '薰衣草上的蝴蝶', 'a squirrel holding an acorn': '抱着橡果的松鼠',
    'a reading chair beside a lamp': '台灯旁的阅读椅', 'a narrow stairwell with tiled walls': '贴瓷砖的狭窄楼梯间', 'a desk with an open sketchbook': '摊开素描本的书桌', 'a quiet cafe with bentwood chairs': '摆着曲木椅的安静咖啡馆',
    'a library aisle with a rolling ladder': '有滑动梯子的图书馆过道', 'a piano beside a curtain': '窗帘旁的钢琴', 'a hallway lined with coats': '挂满外套的走廊', 'a kitchen shelf of ceramic cups': '摆着陶瓷杯的厨房架子',
    'a train winding around a bend': '正在过弯的火车', 'a ferry by a wooden pier': '木码头边的渡轮', 'a tram beneath overhead wires': '架空线下的有轨电车', 'a departure gate with empty seats': '座位空着的登机口',
    'a row of parked scooters': '一排停着的踏板车', 'an escalator in a station': '车站里的自动扶梯', 'a cable car above a valley': '山谷上空的缆车', 'a suitcase on a tiled platform': '瓷砖站台上的行李箱',
    'a scratched brass key on slate': '石板上有划痕的黄铜钥匙', 'a clear marble on graph paper': '方格纸上的透明弹珠', 'a folded paper crane on linen': '亚麻布上的纸鹤', 'a blue umbrella on a hook': '挂钩上的蓝色雨伞',
    'a pair of worn running shoes': '一双穿旧的跑鞋', 'a mechanical watch beside its strap': '表带旁的机械表', 'a spool of red thread': '一卷红线', 'a camera lens on a map': '地图上的相机镜头',
    'a cyclist rounding a bend': '正在过弯的骑行者', 'a runner crossing a footbridge': '跑过人行桥的人', 'a basketball arcing toward a hoop': '飞向篮筐的篮球', 'a skateboard rolling down a ramp': '冲下坡道的滑板',
    'a dancer turning beside a mirror': '镜子旁转身的舞者', 'a sailboat heeling in the wind': '在风中侧倾的帆船', 'a kite above a beach': '海滩上空的风筝', 'a fountain splashing onto stone': '溅在石头上的喷泉'
  };
  // The neighbor thumbnails have room for the first two words only, so each pair gets a short name here.
  var short = {
    'red bicycle': '单车', 'corner shop': '小店', 'bus stop': '车站', 'puddle reflecting': '水洼', 'laundromat seen': '洗衣', 'yellow taxi': '的士', 'flower stall': '花摊', 'row of': '一排',
    'mountain lake': '湖泊', 'single oak': '橡树', 'footpath through': '小路', 'mossy waterfall': '瀑布', 'waves hitting': '海浪', 'orchard on': '果园', 'red dunes': '沙丘', 'wooden bridge': '木桥',
    'bowl of': '汤面', 'cut lemon': '柠檬', 'loaf of': '面包', 'steaming pot': '热锅', 'glass carafe': '水瓶', 'tomatoes in': '番茄', 'pan of': '煎饺', 'slice of': '蛋糕',
    'black cat': '黑猫', 'small white': '白狗', 'sparrow on': '麻雀', 'ducks swimming': '鸭子', 'horse beside': '马', 'tortoise on': '陆龟', 'butterfly on': '蝴蝶', 'squirrel holding': '松鼠',
    'reading chair': '椅子', 'narrow stairwell': '楼梯', 'desk with': '书桌', 'quiet cafe': '咖啡', 'library aisle': '书架', 'piano beside': '钢琴', 'hallway lined': '走廊', 'kitchen shelf': '杯架',
    'train winding': '火车', 'ferry by': '渡轮', 'tram beneath': '电车', 'departure gate': '登机', 'escalator in': '扶梯', 'cable car': '缆车', 'suitcase on': '箱子',
    'scratched brass': '钥匙', 'clear marble': '弹珠', 'folded paper': '纸鹤', 'blue umbrella': '雨伞', 'pair of': '跑鞋', 'mechanical watch': '手表', 'spool of': '红线', 'camera lens': '镜头',
    'cyclist rounding': '骑手', 'runner crossing': '跑者', 'basketball arcing': '篮球', 'skateboard rolling': '滑板', 'dancer turning': '舞者', 'sailboat heeling': '帆船', 'kite above': '风筝', 'fountain splashing': '喷泉'
  };
  var words = {
    // Families, camera phrases
    'Street': '街道', 'Landscape': '风景', 'Kitchen': '厨房', 'Animals': '动物', 'Interiors': '室内', 'Transit': '交通', 'Objects': '物件', 'Motion': '动态', 'Lands.': '风景', 'Inter.': '室内',
    'Eye-level overcast': '平视阴天', 'Wide backlit': '广角逆光', 'Tight side-lit': '近景侧光', 'Low warm evening': '低机位暖光',
    'eye-level framing in soft overcast light': '平视取景，阴天柔光', 'a wide view with strong backlighting': '广角画面，强逆光', 'a tight crop lit from the side': '近景裁切，侧面打光', 'a low viewpoint in warm evening light': '低机位，傍晚暖光',
    'seed #': '种子 #', 'Seed #': '#', 'sample ##': '样本 #', 'Sample ##': '样本 #', '# cos': '余弦 #', 'lib #': '图库 #', 'lib cos #': '图库 #',
    '{a}, {b}, seed #': '{a}，{b}，种子 #', '{a} (seed #, cos #)': '{a}（种子 #，余弦 #）', 'teophoto, a photograph of {a}, {b}': 'teophoto，一张照片：{a}，{b}',
    'click to jump': '点击跳转', 'click to hop': '点击跳转', '({a})': '（{a}）', '{a} → {b}': '{a} → {b}', '# words': '# 词', '#–# words': '#–# 词',

    // First sixteen
    'Columns = 4 fixed prompts': '每列 = 一条固定提示词', 'Gold dot = essay callout': '金点 = 正文提到的图', 'All 16': '全部 16 张', 'Wet street': '雨后街道', 'Mountain lake': '山间湖泊', 'Dog by window': '窗边的狗', 'Noodles': '面条',
    'Wet city street': '雨后街道', 'Bowl of noodles': '一碗面', '{n}: {a}, seed #': '{n}：{a}，种子 #',
    'Floating window panes detached from the facade.': '飘浮的窗玻璃，和外墙脱开了。', 'A strip of sunlit wet pavement.': '一段映着阳光的湿路面。', 'The third dog nearly dissolves into bright window glare.': '第三只狗几乎融进了窗口的强光里。', 'Looks more like a plated restaurant entrée than a bowl of noodles.': '看着更像餐厅里摆好盘的主菜，不太像一碗面。',
    'teophoto, a candid photograph of a sunlit city street after rain, reflections on the pavement': 'teophoto，一张抓拍照片：雨后洒满阳光的城市街道，路面上有倒影', 'teophoto, a photograph of a mountain lake at sunrise, soft mist and natural colors': 'teophoto，一张照片：日出时的山间湖泊，薄雾，自然的色彩',
    'teophoto, a close-up photograph of a small dog resting beside a window, soft afternoon light': 'teophoto，一张特写照片：趴在窗边休息的小狗，午后柔光', 'teophoto, a photograph of a bowl of noodles on a wooden table in a cozy restaurant': 'teophoto，一张照片：温馨餐馆里，木桌上的一碗面',
    '16-bin luminance histogram (shadows → highlights)': '16 档亮度直方图（暗部 → 高光）', 'Frame ## / #': '第 #1 张，共 #2 张', 'Mean luminance <1> · 256×256 · 12 steps · CFG 1.0': '平均亮度 <1> · 256×256 · 12 步 · CFG 1.0',

    // The wall
    'All 2,048': '全部 2,048 张', 'Shared seed': '共用种子', 'Camera phrase': '镜头描述', 'CLIP misses (280)': 'CLIP 没认对（280）', 'Library ≥ 0.85': '图库相似度 ≥ 0.85', 'Highlight noise field': '突出噪声场', 'Camera & light': '镜头与光线',
    'Contact sheet of all 2,048 generated images, in eight vertical bands, one per subject family. The gallery below shows the same images by subject.': '全部 2,048 张生成图像的小样总览，分成八条竖带，每个题材类别一条。下方的画廊按题材展示同一批图像。',
    '2,048 generated tiles · 8 bands × 32 rows × 8 seeds': '2,048 格生成图 · 8 条带 × 32 行 × 8 个种子', 'Seed # across all # prompts (# tiles)': '种子 #1 在全部 #2 条提示词下的结果（#3 格）', '{a} across all # subjects (# tiles)': '{a}，全部 # 个题材（# 格）',
    '# non-## CLIP retrievals (Transit accounts for #)': 'CLIP 没排第一的有 #1 张（交通占 #3 张）', '# tiles with nearest training photo cosine ≥ #': '# 格，与最近训练照片的余弦 ≥ #',
    '<1> · {a} · <2> · CLIP <3> · Lib <4>': '<1> · {a} · <2> · CLIP 排名 <3> · 图库相似度 <4>', 'CLIP ##/# match': 'CLIP 排第 #1，共 #2 个', 'CLIP ##/#': 'CLIP 第 #1/#2 名', 'CLIP ##': 'CLIP 第 # 名', 'nearest training photo #': '最近的训练照片 #',
    '{r}/64 (predicted: {a})': '{r}（认成：{a}）', '{r}/64 → {a}': '{r} → {a}',

    // Gallery
    '#1 CLIP match': 'CLIP 排第一', 'Top-5': '前五', 'Missed (>5)': '没进前五', '8 Seeds': '8 个种子', '4 Cameras': '4 种镜头', 'Same Seed · 8 Subjects': '同一种子 · 8 个题材', 'Family': '类别', 'Subject': '题材', 'Shared noise seed': '共用噪声种子', 'Fixed noise seed': '固定噪声种子',
    'Same Noise (Seed #) · # Camera Instructions': '同一份噪声（种子 #）· # 种镜头指令', 'click to switch camera': '点击切换镜头', 'Fixed Prompt · All 8 Noise Seeds': '固定提示词 · 全部 8 个噪声种子', 'click to switch seed': '点击切换种子',
    'Active Subject · # Cameras on Seed #': '当前题材 · 种子 #2 下的 #1 种镜头', 'shared-seed lift # cosine': '共用种子带来的余弦增量 #', 'CLIP Retrieval': 'CLIP 检索', 'Rank ## of #': '第 #1/#2 名', 'Nearest Real Photo': '最近的真实照片', 'Noise Seed': '噪声种子', 'CLIP Top Choice': 'CLIP 首选',
    '512-d Cross-Subject Twins': '512 维跨题材近邻', 'Fly to in 3D Galaxy →': '在 3D 星系里找到它 →', 'Permalink (##)': '固定链接（样本 #）', 'CLIP #1 match': 'CLIP 排第一',
    '<1> · Nearest training photo <2> (real median {m})': '<1> · 最近的训练照片 <2>（真实照片中位数 {m}）', '<1> (top: {a}) · Nearest training photo <2> (real median {m})': '<1>（首选：{a}）· 最近的训练照片 <2>（真实照片中位数 {m}）',

    // Same noise
    'Blue Sign · 20261210': '蓝色招牌 · 20261210', 'Glass Frame · 20261211': '玻璃窗框 · 20261211', 'Departure Gate × Laundromat': '登机口 × 自助洗衣店', 'Bicycle × Bus Stop · 20261211': '自行车 × 公交站 · 20261211',
    'Bus stop': '公交站', 'Laundromat': '自助洗衣店', 'Departure gate': '登机口', 'Red bicycle': '红色自行车',
    '<1> Same starting noise (seed 20261210): changing a bus stop into a laundromat preserves the blue invented-lettering panel in the exact same position.': '<1>起始噪声相同（种子 20261210）。公交站换成自助洗衣店，写着假字的蓝色招牌仍在原来的位置。',
    '<1> Same starting noise (seed 20261211): window mullions stay locked in place while circular washer doors materialize behind the glass.': '<1>起始噪声相同（种子 20261211）。窗户的竖框锁在原位，玻璃后面则出现了圆形的洗衣机门。',
    '<1> Seed 20261210 again: the hardest prompt in the sweep (“a departure gate with empty seats”) inherits the exact storefront facade that fooled CLIP 17 times.': '<1>还是种子 20261210。整个实验里最难的提示词（“座位空着的登机口”）沿用了同一种店面，就是它骗过了 CLIP 17 次。',
    '<1> Seed 20261211 (cross-subject seed lift +0.030 cosine, third of the eight seeds): architectural verticals echo across two street subjects.': '<1>种子 20261211（跨题材的种子余弦增量 +0.030，在八个种子里排第三）。两个街道题材的建筑竖线彼此呼应。',
    'Same starting noise (seed 20261210): changing a bus stop into a laundromat preserves the blue invented-lettering panel in the exact same position.': '起始噪声相同（种子 20261210）。公交站换成自助洗衣店，写着假字的蓝色招牌仍在原来的位置。',
    'Same starting noise (seed 20261211): window mullions stay locked in place while circular washer doors materialize behind the glass.': '起始噪声相同（种子 20261211）。窗户的竖框锁在原位，玻璃后面则出现了圆形的洗衣机门。',
    'Seed 20261210 again: the hardest prompt in the sweep (“a departure gate with empty seats”) inherits the exact storefront facade that fooled CLIP 17 times.': '还是种子 20261210。整个实验里最难的提示词（“座位空着的登机口”）沿用了同一种店面，就是它骗过了 CLIP 17 次。',
    'Seed 20261211 (cross-subject seed lift +0.030 cosine, third of the eight seeds): architectural verticals echo across two street subjects.': '种子 20261211（跨题材的种子余弦增量 +0.030，在八个种子里排第三）。两个街道题材的建筑竖线彼此呼应。',
    'Prompt A (left of curtain)': '提示词 A（分隔线左侧）', 'Prompt B (right of curtain)': '提示词 B（分隔线右侧）', 'Curtain Wipe': '拉帘对比', 'Sobel Edge Alignment': 'Sobel 边缘对齐', '|Δ Pixel| Heatmap': '|Δ 像素| 热力图', 'Shared-noise pair': '同噪声的一对', 'Prompt A': '提示词 A', 'Prompt B': '提示词 B',
    'Curtain comparison of {a} and {b}, generated from the same noise. {n}': '拉帘对比：{a}与{b}，由同一份噪声生成。{n}', 'Overlaid edge maps of {a} and {b}, generated from the same noise. {n}': '边缘图叠加：{a}与{b}，由同一份噪声生成。{n}', 'Pixel difference map of {a} and {b}, generated from the same noise. {n}': '像素差异图：{a}与{b}，由同一份噪声生成。{n}',
    'Drag across the frame to compare identical-noise geometry': '在画面上拖动，比较同一份噪声下的几何结构', 'White edges = aligned geometry (Sobel cosine #) · Cyan = A · Amber = B': '白色边缘 = 几何对齐（Sobel 余弦 #）· 青色 = A · 琥珀色 = B', 'Dark regions = pixels preserved across prompt change · Bright = rewritten content': '暗处 = 换了提示词仍保留的像素 · 亮处 = 重画的内容',

    // Dataset
    'Other stills (#)': '其他照片（#）', 'Screenshots (#)': '截图（#）', 'Cropped-off area': '裁掉的部分', 'Crop & Captions': '裁剪与说明', 'Library Census & Cache 43.2×': '图库统计与 43.2 倍缓存',
    'Bar charts. Of 25,002 stills, 59.2% are 4:3 and 30.0% are 3:2. The 2.63 GB photo tar became a 113.63 GB feature cache.': '条形图。25,002 张照片里，59.2% 是 4:3，30.0% 是 3:2。2.63 GB 的照片 tar 变成了 113.63 GB 的特征缓存。',
    'Two histograms, for screenshots and other stills. A centered square keeps a median 75% of the area, and the median caption is 77 words.': '两幅直方图，分别统计截图和其他照片。居中正方形保留面积的中位数是 75%，说明长度的中位数是 77 个词。',
    '25,002 Active Stills by Native Aspect Ratio': '25,002 张有效照片的原始宽高比', 'Footprint Amplification: Photo Tar → Frozen Cache': '体积膨胀：照片 tar → 冻结缓存', 'Photo Tar → Frozen Cache': '照片 tar → 冻结缓存',
    'Prepared 256² Photo Tar': '处理好的 256² 照片 tar', '110.59 s export · 89 upscaled': '导出 110.59 秒 · 89 张经过放大', '391 Frozen Cache ZIPs (NF4 MLLM + VAE)': '391 个冻结缓存 ZIP（NF4 MLLM + VAE）', '391 Frozen Cache ZIPs': '391 个冻结缓存 ZIP', '43.2× larger · avoids 4 extra encoder passes': '大 43.2 倍 · 省去编码器再跑 4 遍',
    'Portable Rank-32 LoRA Adapter': '便携的秩 32 LoRA 适配器', '79,380,480 BF16 weights · 476 tensors': '79,380,480 个 BF16 权重 · 476 个张量',
    '<1> active stills · <2> distinct RGB hashes · <3> · <4>': '<1> 张有效照片 · <2> 个不同的 RGB 哈希 · <3> · <4>', '934 duplicate exposures': '934 次重复曝光', '89 upscaled': '89 张经过放大', 'GPT-6.1 Terra: <1> in / <2> out tokens · <3> upper bound': 'GPT-6.1 Terra：输入 <1>、输出 <2> token · 费用上限 <3>', '4.78M': '478 万', '2.42M': '242 万',
    'p#–p#: #–#w': 'p#–p#：#–# 词', 'Kept #–#%': '保留 #–#%', 'Area kept by 256² center-square crop': '居中正方形（256²）保留的面积', 'Preview area retained (%)': '保留的预览面积（%）', 'GPT-6.1 Terra caption length': 'GPT-6.1 Terra 说明长度', 'Whitespace-separated words': '词数（按空白分隔）',
    'Retained area #–#%:': '保留面积 #–#%：', 'Caption #–# words:': '说明 #–# 词：', '<1> <2> of other stills · <3> of screenshots': '<1>其他照片中占 <2> · 截图中占 <3>',
    'Median kept <1> (4:3) · p10 <2> · Hover left plot to morph viewfinder': '保留面积中位数 <1>（4:3）· p10 <2> · 把鼠标移到左图上，取景框会跟着变', 'Median <1> · Middle 80%: <2> · 7.19M total tokens': '中位数 <1> · 中间 80%：<2> · 共 719 万 token',
    'Phone screenshot (~9:19.5)': '手机截图（约 9:19.5）', 'Widescreen 16:9': '宽屏 16:9', 'Full-frame 3:2': '全画幅 3:2', 'iPhone / 4:3': 'iPhone / 4:3', 'Near-square / 1:1': '接近正方形 / 1:1', 'More stretched than a phone screen': '比手机屏幕还细长',

    // Timeline
    'Photos export': '照片导出', 'Local Mac · SQLite + Pillow': '本地 Mac · SQLite + Pillow', '25,002 previews → 2.63 GB tar in 110.59 s': '25,002 张预览 → 2.63 GB tar，用时 110.59 秒', 'Unconditional U-Net': '无条件 U-Net', 'Colab T4 · 30.9M params': 'Colab T4 · 3,090 万参数',
    '1,724 steps (55,124 exposures) · ~11.72 CU · stopped to pivot': '1,724 步（55,124 次曝光）· 约 11.72 CU · 改换方向，提前停止', 'Terra captions': 'Terra 写说明', 'GPT-6.1 Terra API': 'GPT-6.1 Terra API', '25,002 captions · 7.19M tokens · $18.64 upper bound': '25,002 条说明 · 719 万 token · 费用上限 18.64 美元',
    'Frozen feature cache': '冻结特征缓存', 'Colab L4 · NF4 MLLM + VAE': 'Colab L4 · NF4 MLLM + VAE', 'Session 1: 6,656 · Session 2: 18,346 → 391 ZIPs (113.63 GB)': '第一段 6,656 条 · 第二段 18,346 条 → 391 个 ZIP（113.63 GB）', 'Ming LoRA training': 'Ming LoRA 训练', 'Colab L4 · BF16 DiT + r=32': 'Colab L4 · BF16 DiT + r=32',
    '5 epochs · 125,010 steps · 30.61 h · 83.58 CU · 1 Colab restart': '5 轮 · 125,010 步 · 30.61 小时 · 83.58 CU · Colab 重启 1 次', 'Local export': '本地导出', 'T4 pilot (archived)': 'T4 试验（已存档）', 'API captions': 'API 写说明', 'L4 feature cache': 'L4 特征缓存', 'L4 LoRA training': 'L4 LoRA 训练',
    'Full 66h Run': '完整的 66 小时', 'Caption ∩ Cache Overlap': '说明与缓存重叠', 'Restart Gap (59,411)': '重启空档（59,411）', 'Dec #, #:# EST': '12月#1日 #2:#3（美东）', 'Dec #, #:# EST → Dec #, #:# EST': '12月#1日 #2:#3 → 12月#4日 #5:#6（美东）', 'Dec #, #:#': '12月#1日 #2:#3', '# s': '# 秒', '# min': '# 分钟', '# h': '# 小时',
    'Timeline from December 8 to 11: photo export, first T4 experiment, captions, two feature-cache sessions, and two LoRA training sessions either side of a 25.6 minute restart.': '12 月 8 日到 11 日的时间线：照片导出、第一次 T4 实验、写说明、两段特征缓存，以及隔着 25.6 分钟重启的两段 LoRA 训练。',
    '27m overlap': '重叠 27 分钟', '24s handoff': '24 秒交接', 'Colab restart (25.6m)': 'Colab 重启（25.6 分钟）', '<1> ({h}) · Active span <2> · {d}': '<1>（{h}）· 实际时长 <2> · {d}',

    // Architecture
    'Square Input': '方块输入', 'Qwen Image VAE': 'Qwen 图像 VAE', 'Image Refiners': '图像精炼块', '# blocks': '# 个块', 'BailingMM2 MoE': 'BailingMM2 MoE', '# experts': '# 个专家', 'Query Route': '查询通路', '256 q → 28L Qwen2': '256 查询 → 28 层 Qwen2', 'Direct Text Route': '直接文本通路', 'L5+12+20 → 3,840': '第 5/12/20 层 → 3,840',
    'Context Refiners': '上下文精炼块', '30 Joint DiT Blocks': '30 个联合 DiT 块', 'Velocity → Decode': '速度 → 解码', '×12 Euler → 256²': '12 步 Euler → 256²', '(256 q → 28L Qwen2)': '（256 查询 → 28 层 Qwen2）', '(L5+12+20 → 3,840)': '（第 5/12/20 层 → 3,840）', '(×12 Euler → 256²)': '（12 步 Euler → 256²）',
    '17.0B · 256 experts': '17.0B · 256 个专家', '2 blocks · r=32': '2 个块 · r=32',
    'Center-cropped 256×256 RGB preview with an opaque alpha channel added for the VAE. 25,002 squares pack into a 2.63 GB tar.': '居中裁成 256×256 的 RGB 预览，再为 VAE 加上一个不透明的 alpha 通道。25,002 个方块打包成 2.63 GB 的 tar。',
    'Frozen encoder maps 256×256×4 → 16×32×32 latent moments (×8.0064). A 2×2 patchify groups 64 values into each of 256 image tokens, projected to width 3,840.': '冻结的编码器把 256×256×4 映射成 16×32×32 的潜变量矩（×8.0064）。按 2×2 切块后，256 个图像 token 各含 64 个数值，再投影到宽度 3,840。',
    'Two time-modulated blocks refine the 256 noisy image patches before concatenation. Both carry rank-32 LoRA updates (14 projections).': '拼接之前，两个受时间调制的块先处理 256 个带噪声的图像小块。两个块都带秩 32 的 LoRA 更新（14 个投影层）。',
    '20-layer MoE backbone (width 2,048 · 8 of 256 experts active per token) reads the “teophoto, …” caption and 256 learned queries. Quantized to NF4 during caching; absent during L4 training.': '20 层的 MoE 主干（宽度 2,048 · 每个 token 激活 256 个专家中的 8 个）读取“teophoto, …”说明和 256 个学习得到的查询。做缓存时量化到 NF4，L4 训练时不加载。',
    '16×16 learned image-query states pass through a 28-layer bidirectional Qwen2 connector (2,048 → 1,536 → 2,560).': '16×16 个学习得到的图像查询状态，经过一个 28 层的双向 Qwen2 连接器（2,048 → 1,536 → 2,560）。',
    'Hidden states from layers 5, 12, and 20 concatenate to width 6,144, pass through RMSNorm and a linear projection to width 3,840.': '第 5、12、20 层的隐藏状态拼接成宽度 6,144，再经过 RMSNorm 和线性投影，变成宽度 3,840。',
    'Two context blocks refine the combined query + text stream with zero-masked alignment padding and rank-32 LoRA updates.': '两个上下文块处理合并后的查询 + 文本流，用零掩码填充对齐，带秩 32 的 LoRA 更新。',
    'Concatenates [image | context] tokens through 30 joint blocks (width 3,840 · 30 heads × 128 · Q/K norm · 3D RoPE 32/48/48 · FFN 10,240). Rank-32 LoRA covers 238 projections (1.29% of DiT).': '把 [图像 | 上下文] token 拼接起来，穿过 30 个联合块（宽度 3,840 · 30 个头 × 128 · Q/K 归一化 · 3D RoPE 32/48/48 · FFN 10,240）。秩 32 的 LoRA 覆盖 238 个投影层（DiT 的 1.29%）。',
    'Final projection unpatchifies to velocity v = ε − z. Twelve Euler steps move σ from 1.0 → 0.0 reusing cached text features, then the frozen VAE decodes the 256×256 image.': '最后的投影把小块还原成速度 v = ε − z。十二步 Euler 把 σ 从 1.0 带到 0.0，一路复用缓存的文本特征，再由冻结的 VAE 解码出 256×256 的图像。',
    '<1> <2> — {d}': '<1><2>：{d}', 'Query (to_q)': '查询 (to_q)', 'Key (to_k)': '键 (to_k)', 'Value (to_v)': '值 (to_v)', 'Attn Out': '注意力输出', 'FF Gate (w1)': '前馈门控 (w1)', 'FF Up (w3)': '前馈升维 (w3)', 'FF Down (w2)': '前馈降维 (w2)', 'Query': '查询', 'Key': '键', 'Value': '值', 'Attn': '输出',
    'Frozen VAE / Image': '冻结的 VAE / 图像', 'Frozen Text (NF4 Cached)': '冻结的文本（NF4 缓存）', 'LoRA Refiners': '带 LoRA 的精炼块', '30 Joint DiT + 79.4M LoRA': '30 个联合 DiT 块 + 79.4M LoRA', 'Dataflow & Dual Route': '数据流与双通路', 'Inside 1 DiT Block + LoRA': '拆开 1 个 DiT 块 + LoRA', 'Split Training & L4 VRAM': '拆分训练与 L4 显存',
    'Targeted projection (r=32)': '目标投影层（r=32）', 'Stage': '阶段', '[256 img | ctx]': '[256 图像 | 上下文]', 'One Joint DiT Block (repeated ×30 · width 3,840)': '一个联合 DiT 块（重复 30 次 · 宽度 3,840）', '256 Image Tokens (2×2 patch)': '256 个图像 token（2×2 小块）', '256 image tokens': '256 图像 token', 'Context Tokens (256 Q + Text)': '上下文 token（256 查询 + 文本）', '256 query + text': '256 查询 + 文本',
    '30-Head Joint Attention · Q/K RMSNorm · 3D RoPE (32/48/48)': '30 头联合注意力 · Q/K RMSNorm · 3D RoPE（32/48/48）', '30-Head Joint Attention · 3D RoPE': '30 头联合注意力 · 3D RoPE', 'SwiGLU Feed-Forward Network (hidden width 10,240)': 'SwiGLU 前馈网络（隐藏宽度 10,240）', 'SwiGLU Feed-Forward (width 10,240)': 'SwiGLU 前馈（宽度 10,240）',
    'Low-Rank Adapter Update: {a}': '低秩适配器更新：{a}', 'LoRA: {a}': 'LoRA：{a}', 'Frozen W': '冻结的 W', 'Rank#: # × (# + #)': '秩 32：32 × (#3 + #4)', '# vs # frozen (#%)': '# 个，冻结权重 # 个（#%）', 'α/r = 1 · 2,334,720/block × 34 = 79.38M': 'α/r = 1 · 每块 2,334,720 × 34 = 7,938 万',
    '<1> ({s}) · <2> LoRA weights per block × 34 blocks = <3> total': '<1>（{s}）· 每块 <2> 个 LoRA 权重 × 34 块 = 共 <3> 个', 'All 238 projections = <1> BF16 values (1.29% of DiT)': '全部 238 个投影层 = <1> 个 BF16 数值（DiT 的 1.29%）',
    'Diagram. The square passes through the VAE and image refiners. The caption passes through BailingMM2, two text routes and the context refiners. Both meet in 30 joint transformer blocks, which predict a velocity for each of 12 steps.': '示意图。方块经过 VAE 和图像精炼块。说明文字经过 BailingMM2、两条文本通路和上下文精炼块。两者在 30 个联合 transformer 块里汇合，为 12 步中的每一步预测速度。',
    'Diagram of one joint transformer block and its seven LoRA projections: four in attention and three in the feed-forward network.': '一个联合 transformer 块和它的七个 LoRA 投影层的示意图：注意力里四个，前馈网络里三个。',
    'The same diagram split into two passes. The frozen encoders are cached first, so training needs a 12.31 GiB peak instead of all 49.23 GiB of stored weights.': '同一张示意图，拆成两段。先缓存冻结编码器的结果，训练时的峰值就只有 12.31 GiB，不用装下全部 49.23 GiB 的权重。',
    'PASS 1 · FROZEN CACHE (12.69 GiB → 113.6 GB)': '第一段 · 冻结缓存（12.69 GiB → 113.6 GB）', 'PASS 1 · CACHE (12.69 GiB peak)': '第一段 · 缓存（峰值 12.69 GiB）', 'PASS 2 · L4 TRAINING (12.31 GiB peak · MLLM evicted)': '第二段 · L4 训练（峰值 12.31 GiB · 不加载 MLLM）', 'PASS 2 · TRAINING (12.31 GiB peak)': '第二段 · 训练（峰值 12.31 GiB）',
    '×12 Euler steps (σ: 1→0)': '12 步 Euler（σ：1→0）', '×12 steps (σ: 1→0)': '12 步（σ：1→0）', 'Connector #B (#G)': '连接器 #B (#G)', 'Conn #G': '连接器 #G', 'Conn': '连接器',
    'Stored SafeTensors (49.23 GiB across 16 shards) vs. Colab L4 Limit (22.03 GiB)': '存储的 SafeTensors（16 个分片，49.23 GiB）对比 Colab L4 上限（22.03 GiB）', 'Stored weights (49.23 GiB in 16 shards)': '存储的权重（16 个分片，49.23 GiB）', 'against the Colab L4 limit (22.03 GiB)': '对比 Colab L4 上限（22.03 GiB）',
    'L4 PyTorch cap: 22.03 GiB': 'L4 可用上限：22.03 GiB', 'Peak L4 training alloc: 12.31 GiB (BF16 DiT + grad ckpt)': 'L4 训练峰值分配：12.31 GiB（BF16 DiT + 梯度检查点）', 'Peak L4 training alloc: 12.31 GiB': 'L4 训练峰值分配：12.31 GiB', 'Total stored: 49.23 GiB': '存储总量：49.23 GiB',

    // Spectrum
    'Low rank (k₉₀ = 1)': '低秩（k₉₀ = 1）', 'Mid rank (2–6)': '中秩（2–6）', 'High rank (up to 14)': '高秩（最高 14）', '238-Matrix Heatmap + SVD': '238 个矩阵热力图 + SVD', '3D Spectral Terrain': '3D 谱地形', 'Attention vs FFN Depth': '注意力与 FFN 随深度变化', 'Color / height metric': '颜色 / 高度指标',
    'k₉₀ Directions (1–14)': 'k₉₀ 方向数（1–14）', 'Effective Rank': '有效秩', 'Top-1 Energy Share (%)': '第一方向能量占比（%）', 'Update Norm ||BA||_F': '更新范数 ||BA||_F', '# dir': '# 个方向', 'r_eff #': '有效秩 #',
    'Heatmap of 238 trained matrices beside a cumulative energy curve. In 137 of them, one direction holds at least 90% of the energy.': '238 个训练得到的矩阵的热力图，旁边是累积能量曲线。其中 137 个矩阵，单单一个方向就占了至少 90% 的能量。',
    'The same 238 matrices as a 3D terrain. The last joint block\'s feed-forward up projection stands highest, at 14 directions.': '同样 238 个矩阵画成 3D 地形。最后一个联合块的前馈升维投影最高，有 14 个方向。', 'Line chart of the chosen metric across 34 blocks, one line for each of the seven projections.': '所选指标在 34 个块上的折线图，七个投影层各一条线。',
    'Refiners (Img/Ctx)': '精炼块（图像/上下文）', 'Joint #': '联合块 #', 'FF Up': '前馈升维', 'FF up': '前馈升维', 'FF gate': '前馈门控', 'FF down': '前馈降维', 'Attn out': '注意力输出', 'Joint 30 · FF Up (k₉₀ = 14)': '联合块 30 · 前馈升维（k₉₀ = 14）', 'Drag to turn · tap a prism to inspect it': '拖动旋转 · 点一根柱子查看详情',
    'Refiners': '精炼块', 'Img1': '图像1', 'Ctx1': '上下文1', 'Img': '图', 'Ctx': '文', 'Joint block #': '联合块 #', 'Image refiner #': '图像精炼块 #', 'Context refiner #': '上下文精炼块 #', '238 LoRA Matrices (34 blocks × 7 projections)': '238 个 LoRA 矩阵（34 块 × 7 个投影层）',
    'Top 12 singular values (σ₁..σ₁₂)': '前 12 个奇异值（σ₁..σ₁₂）', 'Top 12 singular values': '前 12 个奇异值', 'Top 12 σ': '前 12 个 σ', 'Cumulative energy': '累积能量', '<1> · <2> · r_eff = <3> · ‖BA‖_F = <4>': '<1> · <2> · 有效秩 = <3> · ‖BA‖_F = <4>',
    'Leading <1> dir retain <2> energy (σ₁² = {p} · global median {m})': '前 <1> 个方向保留 <2> 的能量（σ₁² = {p} · 全体中位数 {m}）',

    // Loss
    'Median weighted loss': '加权损失中位数', 'Middle 80% (p10–p90)': '中间 80%（p10–p90）', 'Restart checkpoint (59,411)': '重启检查点（59,411）', 'Loss × Timestep Heatmap': '损失 × 时间步热力图', 'BF16 Collapse (267 / 1,488 zeros)': 'BF16 归并（267 个 / 1,488 次零损失）', '289 Replayed Steps': '重放的 289 步',
    'Median loss stays near 0.67 across five epochs. A heatmap below shows that loss depends on the timestep, highest from 400 to 600.': '五轮训练里，损失中位数一直在 0.67 附近。下方的热力图显示损失随时间步变化，400 到 600 之间最高。', 'Update counts for the 267 timesteps that survive BF16 rounding. Timestep 1,000 took 1,488 updates, all with zero loss.': 'BF16 舍入后剩下的 267 个时间步各有多少次更新。时间步 1,000 有 1,488 次更新，损失全部为零。', 'Loss difference for each of 289 replayed updates. The median is 0.000255 and five are exactly zero.': '289 次重放更新各自的损失差。中位数是 0.000255，有五次恰好为零。',
    't = 1000: 12 indices → 1,488 zero-loss steps': 't = 1000：12 个索引 → 1,488 步零损失', 't = 1000: 1,488 zero-loss steps': 't = 1000：1,488 步零损失', 'All 267 Surviving BF16 Timesteps across 125,010 Updates (Shifted Grid Rounds 1,000 → 267)': '125,010 次更新里留下的 267 个 BF16 时间步（平移网格舍入：1,000 → 267）', '267 Surviving BF16 Timesteps, 125,010 Updates': '留下的 267 个 BF16 时间步，125,010 次更新', 'Updates per Surviving BF16 Timestep': '各个 BF16 时间步的更新次数',
    '<1> (ULP {u}) · Observed <2> draws (expected ~{e} from {g} grid indices)': '<1>（ULP {u}）· 实际抽到 <2> 次（按 {g} 个网格索引，预计约 {e} 次）', 'Mean weighted loss: <1> (exact zero weight at endpoint!) · 60.8% land at t ≥ 800': '平均加权损失：<1>（端点权重恰好为零！）· 60.8% 落在 t ≥ 800', 'Mean weighted loss: <1> · 60.8% land at t ≥ 800': '平均加权损失：<1> · 60.8% 落在 t ≥ 800',
    'median |Δ| = 0.000255': '中位数 |Δ| = 0.000255', 'All 289 Replayed Updates (Steps 59,412 – 59,700): Identical Inputs & LR, Tiny Numeric Drift': '重放的全部 289 次更新（第 59,412 – 59,700 步）：输入和学习率相同，数值有微小漂移', 'All 289 Replayed Updates (Steps 59,412 – 59,700)': '重放的全部 289 次更新（第 59,412 – 59,700 步）', 'Loss Drift over 289 Replayed Updates': '289 次重放更新的损失漂移',
    '<1> (t = {t}) · Session 1: <2> · Resumed: <3> · <4>': '<1>（t = {t}）· 第一段：<2> · 恢复后：<3> · <4>', 'Step #': '第 # 步', '<1> exact matches · median <2> · max <3>': '<1> 完全相同 · 中位数 <2> · 最大 <3>',
    'E#: #': '第 # 轮：#', 'Mean weighted loss by step & logged timestep (t = 0 → 1,000)': '按步数和记录的时间步统计的平均加权损失（t = 0 → 1,000）', 'Mean weighted loss by step & timestep': '按步数和时间步统计的平均加权损失', 'Mean loss by step & timestep': '按步数和时间步的平均损失', 'Mean by t': '按 t 平均',
    'Steps #–#': '第 #–# 步', '# s/step': '# 秒/步', '<1> · median loss <2> (p10–p90: {r}) · <3>': '<1> · 损失中位数 <2>（p10–p90：{r}）· <3>', 'Timestep <1>: window mean <2> · global mean <3> ({p} of draws)': '时间步 <1>：窗口平均 <2> · 全程平均 <3>（占抽样的 {p}）',

    // Trace
    'Black cat': '黑猫', 'Reading chair': '阅读椅', 'Winding train': '过弯的火车', 'Brass key': '黄铜钥匙', 'Cyclist': '骑行者', 'Base Ming-Image-0.2': '原版 Ming-Image-0.2', 'Photo-library LoRA (same seed 20261209)': '照片图库 LoRA（同一种子 20261209）', 'Side-by-Side': '并排', '|LoRA − Base| Diff': '|LoRA − 原版| 差异', '▶ Play 12 steps': '▶ 播放 12 步', '❚❚ Pause': '❚❚ 暂停', 'Matched scene': '配对场景',
    'Base Ming': '原版 Ming', 'Photo-library LoRA': '照片图库 LoRA', 'Step #/#': '第 #/# 步', 'Denoising solver step': '去噪求解步', 'final CLIP rank ##': '最终 CLIP 排名第 #', 'Base Ming (left) ↔ Photo-library LoRA (right)': '原版 Ming（左） ↔ 照片图库 LoRA（右）', 'drag curtain across image': '在图上拖动分隔线', 'step # decoded': '第 # 步解码', '|LoRA − Base| Pixel Divergence': '|LoRA − 原版| 像素差异', 'brighter = larger LoRA rewrite': '越亮 = LoRA 改动越大',
    '{w}, {s}, step # of #': '{w}，{s}，第 # 步，共 # 步', 'Curtain comparison of base Ming and the photo-library LoRA': '原版 Ming 与照片图库 LoRA 的拉帘对比', 'Pixel difference between LoRA and base': 'LoRA 与原版的像素差异',
    '<1> · Step <2> · σ = <3> · Base↔LoRA CLIP cosine <4>': '<1> · 第 <2> 步 · σ = <3> · 原版↔LoRA 的 CLIP 余弦 <4>', 'Seed {s} · 8-pair median at step {k}: <1>': '种子 {s} · 第 {k} 步的 8 对中位数：<1>',
    'Noise coefficient σ(k)': '噪声系数 σ(k)', 'Step jump |Δσ|': '单步跨度 |Δσ|', 'Median Base↔LoRA cosine': '原版↔LoRA 余弦中位数', 'Step 0 (noise)': '第 0 步（噪声）', 'Step 6 (0.969)': '第 6 步（0.969）', 'Step 10→11 leap': '第 10→11 步的大跳', 'Step 12 (final)': '第 12 步（最终）',
    'Two line charts. Noise falls from one to zero in twelve unequal steps, with the largest drop, 0.355, at step 11. Median similarity between base and adapted images falls from 0.969 at step 6 to 0.761 at step 12.': '两幅折线图。噪声分十二个不等的步子从 1 降到 0，最大的一次下降在第 11 步，为 0.355。原版图像与适配后图像的相似度中位数，从第 6 步的 0.969 降到第 12 步的 0.761。',
    '12-step shifted noise schedule σ(k)': '12 步平移噪声调度 σ(k)', 'Base ↔ LoRA CLIP cosine (active: {a})': '原版 ↔ LoRA 的 CLIP 余弦（当前：{a}）', 'Base ↔ LoRA cosine': '原版 ↔ LoRA 余弦', '<1> · σ = <2> (Δσ = {d}) · <3> cosine = <4>': '<1> · σ = <2>（Δσ = {d}）· <3>的余弦 = <4>', '8-pair median: <1> · Hover or drag chart to scrub darkroom above': '8 对中位数：<1> · 在图表上移动或拖动，上方画面会跟着走',

    // Embedding map
    '3D CLIP Galaxy': '3D CLIP 星系', '2D PCA Atlas': '2D PCA 图', '64×4×8 Tensor Cube': '64×4×8 张量立方体', 'Library Distance Shell': '图库距离壳', '3D Galaxy': '3D 星系', '2D PCA': '2D PCA', '64×4×8 Cube': '64×4×8 立方体', 'Library Shell': '图库距离壳', '✦ Fly Tour': '✦ 飞行导览', '■ Stop Tour': '■ 停止导览',
    'Animals Continent (94.5% Top-1)': '动物大陆（94.5% 排第一）', 'Tightest visual island in 512-d space: 242 of 256 animal renders retrieve their exact requested subject first.': '512 维空间里最紧密的一座岛：256 张动物图里，有 242 张把指定的题材排在第一。',
    'The Blue-Sign Gravity Well': '蓝色招牌的引力井', 'Empty departure gates, bus stops, and laundromats collide in embedding space — 17 departure gates retrieve “a laundromat seen through glass.”': '空荡荡的登机口、公交站和自助洗衣店在嵌入空间里撞到了一起：有 17 张登机口被认成“隔着玻璃看到的自助洗衣店”。',
    'Inside the 64 × 4 × 8 Tensor Cube': '走进 64 × 4 × 8 张量立方体', 'Every voxel is one generated photograph: 8 families across X, 4 camera instructions along Y, and 8 shared Gaussian noise seeds deep in Z.': '每个小方块是一张生成照片：X 方向是 8 个类别，Y 方向是 4 种镜头指令，Z 方向是 8 个共用的高斯噪声种子。',
    'Closest to My Real Camera Roll (0.916)': '最接近我真实相册的一张（0.916）', 'Sample #1204 (side-lit piano beside a curtain) glows at the core of the Library Shell — yet still falls below the 0.935 real-to-real median.': '样本 1204（窗帘旁侧光下的钢琴）在图库距离壳的中心发光，却仍然低于真实照片之间的中位数 0.935。',
    'Exact 2D Principal Components (PC1 7.4% × PC2 5.5%)': '精确的 2D 主成分（PC1 7.4% × PC2 5.5%）', 'Flattened linearly back onto the top two singular vectors of all 2,048 embeddings — click any frame to fire 512-d visual twin arcs.': '把全部 2,048 个嵌入线性压平到前两个奇异向量上。点任意一张图，会连出它在 512 维空间里的近邻。',
    'Lens': '着色方式', '8 Families': '8 个类别', 'CLIP Retrieval (#1 vs Miss)': 'CLIP 检索（第一或没中）', 'Library Similarity': '图库相似度', 'Shared Noise Seed': '共用噪声种子', 'Camera Phrase': '镜头描述',
    'All 2,048 generated images arranged as a 3D map of CLIP similarity, where each subject family forms its own cluster': '全部 2,048 张生成图像按 CLIP 相似度排成 3D 地图，每个题材类别自成一簇', 'All 2,048 generated images arranged as a flat map of their first two principal components': '全部 2,048 张生成图像按前两个主成分排成平面图', 'All 2,048 generated images arranged as a cube of subject, camera phrase and seed': '全部 2,048 张生成图像按题材、镜头描述和种子排成立方体', 'All 2,048 generated images arranged as a shell, with the images closest to my photo library at the center': '全部 2,048 张生成图像排成一层壳，最接近我照片图库的在中心',
    'Drag to turn · pinch to zoom · tap a photo': '拖动旋转 · 双指缩放 · 点一张照片', 'Drag to turn · scroll to zoom · click a photo': '拖动旋转 · 滚轮缩放 · 点一张照片', 'Pinch to zoom · tap a photo': '双指缩放 · 点一张照片', 'Scroll to zoom · click a photo': '滚轮缩放 · 点一张照片', 'Zoom in': '放大', 'Zoom out': '缩小', 'Reset view': '重置视角',
    '#1 Match (1,768)': '排第一（1,768）', 'Top-5 (202)': '进前五（202）', 'Miss >5 (78)': '没进前五（78）', 'Novel (~0.65)': '新颖（约 0.65）', 'Median (0.798)': '中位数（0.798）', 'Closest to library (0.916)': '最接近图库（0.916）', 'Close specimen card': '关闭样本卡片', 'Open in Light Table ↑': '在画廊里打开 ↑', '4 Closest Cross-Subject 512-d Twins': '512 维空间里最近的 4 个跨题材近邻', 'GUIDED 3D TOUR': '3D 导览', 'STOP # / #': '第 #1/#2 站',
    '<1> · All 2,048 generated photos in 512-d CLIP space · <2> / <3>': '<1> · 512 维 CLIP 空间里的全部 2,048 张生成照片 · <2> / <3>', '96.2% top-5': '96.2% 前五', 'Active: <1> (seed {s} · CLIP {r} · lib {l})': '当前：<1>（种子 {s} · CLIP {r} · 图库 {l}）',

    // Retrieval
    'Diagonal family match (91.5%)': '对角线：类别认对（91.5%）', 'Off-diagonal confusion (click cell to inspect photos)': '对角线以外：认错（点格子看图）', '5 Main Factors': '5 个主要因素', 'Full 8-Term ANOVA': '完整的 8 项 ANOVA', 'PNG vs WebP Audit': 'PNG 与 WebP 核对',
    '<1> ({n} of {m} images)': '<1>（{m} 张里的 {n} 张）', 'Exact subject Top-1: <1> · Top-5: <2> · Click any off-diagonal cell to inspect misclassified photos': '题材排第一：<1> · 进前五：<2> · 点对角线以外的格子，查看认错的图', '#× {a} → {b}': '{a} → {b}（# 次）', '#× {a} → {b} · #× {c} → {d}': '{a} → {b}（# 次）· {c} → {d}（# 次）', '#× {a} → {b} · #× {c} → {d} · #× {e} → {f}': '{a} → {b}（# 次）· {c} → {d}（# 次）· {e} → {f}（# 次）', 'Confusion Drill-Down: {a} → {b} (# images)': '认错明细：{a} → {b}（# 张）',
    'Confusion matrix of requested and retrieved families, strongest on the diagonal, with its largest error at Transit read as Street, 41 images. Beside it, top-1 matches are 1,782 on PNG and 1,768 on WebP.': '指定类别与检索类别的混淆矩阵，对角线最强，最大的错误是把交通认成街道，共 41 张。旁边显示排第一的数量：PNG 是 1,782 张，WebP 是 1,768 张。', 'Confusion matrix of requested and retrieved families, strongest on the diagonal, with its largest error at Transit read as Street, 41 images. Beside it, bars split embedding variance: interactions 52.1%, subject 42.0%, seed 3.7% and camera phrase 2.2%.': '指定类别与检索类别的混淆矩阵，对角线最强，最大的错误是把交通认成街道，共 41 张。旁边的条形图拆分嵌入方差：交互作用 52.1%，题材 42.0%，种子 3.7%，镜头描述 2.2%。',
    '8×8 Family Confusion Matrix (256/row)': '8×8 类别混淆矩阵（每行 256 张）', 'Lossless PNG vs. Gallery WebP Retrieval Sensitivity': '无损 PNG 与画廊 WebP 的检索差别', 'Top-1 exact subject (PNG)': '题材排第一（PNG）', 'Top-1 exact subject (WebP)': '题材排第一（WebP）', 'Top-5 subject match (PNG)': '题材进前五（PNG）', 'Top-5 subject match (WebP)': '题材进前五（WebP）', '# single-image rank# flips': '# 张图的首选变了', 'median paired cosine #': '成对余弦中位数 #',
    'Interactions (all combos)': '交互作用（所有组合）', 'Subject within family': '同类别内的题材', 'Between 8 families': '8 个类别之间', 'Seed main effect': '种子主效应', 'Camera phrase main effect': '镜头描述主效应', 'Subject × Camera × Seed': '题材 × 镜头 × 种子', 'Subject × Seed interaction': '题材 × 种子交互', 'Subject × Camera': '题材 × 镜头', 'Camera × Seed': '镜头 × 种子',
    '512-d Embedding Variance Partition (100%)': '512 维嵌入方差的拆分（100%）', 'Full 8-Term Factorial ANOVA Decomposition': '完整的 8 项析因 ANOVA 分解', '<1> <2> of 256 renders · Overall family Top-1 <3> · Exact subject <4>': '<1>256 张里有 <2> 张 · 类别总体认对 <3> · 题材认对 <4>', 'Interactions explain <1> of 512-d variance (Subject × Seed alone = <2>)': '交互作用解释了 512 维方差的 <1>（单是题材 × 种子就占 <2>）',

    // Neighbors
    '<1>Generated → Closest real crop (median 0.798)': '<1>生成图 → 最近的真实裁剪图（中位数 0.798）', '<1>Real crop → Distinct real crop (median 0.935)': '<1>真实裁剪图 → 另一张真实裁剪图（中位数 0.935）', 'Generated → Closest real crop (median 0.798)': '生成图 → 最近的真实裁剪图（中位数 0.798）', 'Real crop → Distinct real crop (median 0.935)': '真实裁剪图 → 另一张真实裁剪图（中位数 0.935）', 'Max generated: #1204 Piano (0.916)': '生成图最高：样本 1204，钢琴（0.916）', 'Cumulative CDF': '累积分布', 'Density Overlap': '密度重叠', 'By 8 Families': '按 8 个类别',
    'Top 8 Closest Generated Outputs to Real Archive': '最接近真实图库的 8 张输出', 'Top 8 Most Distant / Novel Generated Outputs': '离图库最远、最新颖的 8 张输出', 'Closest (0.916 ↓)': '最接近（0.916 ↓）', 'Most novel (0.649 ↑)': '最新颖（0.649 ↑）',
    'Box plots of nearest training-photo similarity for eight families. Every family median is below the real-photo median of 0.935.': '八个类别与最近训练照片相似度的箱线图。每个类别的中位数都低于真实照片的中位数 0.935。', 'Two distributions of nearest-photo similarity. Generated images have a median of 0.798 and a maximum of 0.916. Real photos have a median of 0.935.': '与最近照片相似度的两条分布。生成图像的中位数是 0.798，最大值是 0.916。真实照片的中位数是 0.935。',
    'Real→Real 0.935': '真实→真实 0.935', 'median': '中位数', 'Nearest Training-Photo Cosine by Family (p10–p90, IQR, median, max)': '各类别与最近训练照片的余弦（p10–p90、四分位距、中位数、最大值）', 'Nearest Training-Photo Cosine by Family': '各类别与最近训练照片的余弦', '<1> {a} (<2>) · <3> {b} (<4>)': '<1>{a}（<2>）· <3>{b}（<4>）', 'Highest family median:': '中位数最高的类别：', 'Most novel family:': '最新颖的类别：', '<1> exact pixel matches across all 24,068 distinct training crops': '与全部 24,068 张不同的训练裁剪图相比，像素完全相同的有 <1> 张',
    '−0.138 median novelty margin': '中位数相差 −0.138', 'medians −0.138': '相差 −0.138', 'Max gen: 0.916 (#1204)': '生成图最高 0.916（样本 1204）', 'Cumulative share with nearest training-photo similarity ≤ x (scrub to inspect)': '与最近训练照片相似度 ≤ x 的累积比例（拖动查看）', 'Share with nearest-photo similarity ≤ x': '最近照片相似度 ≤ x 的比例', 'Share at or below similarity x': '相似度不超过 x 的比例', 'Nearest training-photo cosine density (Generated vs. Real Library)': '与最近训练照片余弦的密度（生成图与真实图库）', 'Nearest training-photo cosine density': '与最近训练照片余弦的密度',
    'Threshold cos ≤ #:': '阈值 cos ≤ #：', '<1> <2> of generated outputs ({a} above) vs. <3> of real crops ({b} above)': '<1>生成图占 <2>（高于它的 {a}）· 真实裁剪图占 <3>（高于它的 {b}）', 'Exact RGB pixel matches against 24,068 distinct training crops: <1>': '与 24,068 张不同的训练裁剪图相比，RGB 像素完全相同的：<1>'
  };
  Object.keys(short).forEach(function (key) { words[key] = short[key]; });
  Object.keys(scenes).forEach(function (key) { words[key] = words[key.replace(/^an? /, '')] = scenes[key]; });
  zhWords(words);
})();
