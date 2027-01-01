// Chinese words for the figures of “把《圣安地列斯》搬进浏览器标签页”.
// Script command names (SET_LVAR_INT, WAIT …), RGBA8, RGB5A1 and “ms” stay as they are.
zhWords({
  // Units
  '# s': '# 秒', '# m/s': '# 米/秒', '# m': '# 米',

  // 1. Streaming
  'Top-down view of the car, its loaded window and the next one': '俯视图：车、已加载的窗口和下一个窗口',
  'Sixty seconds of driving; red marks time the game held for loading': '六十秒的驾驶；红色是游戏暂停等加载的时间',
  'Speed': '车速', 'Loading time': '加载时间', 'Look-ahead': '往前看多远', 'Look 2 s ahead': '固定往前看 2 秒', 'Look ahead by loading time': '按加载时间往前看', 'Drive again': '再开一次',
  'Distance in 60 s': '60 秒行驶距离', 'Windows loaded': '加载窗口数', 'Holds': '暂停', '#, # s': '#1 次，共 #2 秒',
  'held': '暂停', 'loading': '加载中', 'loaded': '已加载', 'hold line': '暂停线', 'window arrives': '窗口送达',
  'The car stops # times and stands still for # of # seconds.': '#3 秒里，车停了 #1 次，共有 #2 秒停在原地。', 'The car stops # time and stands still for # of # seconds.': '#3 秒里，车停了 #1 次，共有 #2 秒停在原地。',
  'The car never stops. Every new circle arrives in time.': '车一次也不停。每个新圆圈都及时送到。',
  'Speed across, loading time up. Red marks the pairs at which the car has to stop.': '横轴是车速，纵轴是加载时间。红色的组合会让车停下来。', 'never stops': '一路不停', 'has to wait': '得停下来等',
  'In the game, on a scripted 90-second drive: windows took 1.3 to 1.9 seconds in the worker and the game held 53 times; after the fixes, 60 to 350 milliseconds and one hold': '真实游戏里一段 90 秒的脚本驾驶：修复前，worker 处理每个窗口要 1.3 到 1.9 秒，游戏暂停了 53 次；修复后，只要 60 到 350 毫秒，暂停一次',
  'In the game, a 90 s drive': '真实游戏，90 秒的驾驶', '2 s in the worker per window': 'worker 处理每个窗口的时间，2 秒', 'holds': '暂停次数',
  'before': '修复前', 'after': '修复后', '# to # s': '#1–#2 秒', '# to # ms': '#1–#2 ms', '# hold': '# 次', '# holds': '# 次',

  // 2. Script interpreter
  'The interpreter did not load.': '解释器没能加载。',
  'opcode {a}': '操作码 {a}', '8-bit': '8 位', '16-bit': '16 位', '32-bit': '32 位', 'global var': '全局变量', 'local var': '局部变量', 'float': '浮点数', 'type #': '类型 #',
  'Game clock': '游戏时钟', 'Status': '状态', 'Condition': '条件', 'terminated': '已结束', 'waiting until # ms': '等到 # ms', 'running': '运行中', 'true': '真', 'false': '假',
  'Step': '单步', 'Next frame': '下一帧', 'Play': '播放', 'Pause': '暂停', 'Reset': '重置', 'Count to': '数到',
  'How the port handles the 1,570 distinct commands the original scripts use': '移植版怎样处理原版脚本用到的 1,570 种命令',
  'Faithful #': '忠实移植 #', 'Core #': '解释器核心 #', 'No-op #': '空操作 #', 'Authored #': '自行编写 #', 'Skipped #': '跳过 #', 'Silent #': '静默 #', 'Stops #': '停止 #',

  // 3. Traffic
  'The grey car’s place on a lane, ahead of the blue one': '灰车在车道上的位置，在蓝车前方', 'From the back': '从后方重来',
  'gap #': '车距 #', 'speed #': '速度 #', 'speed #, stopped': '速度 #，已停下', 'gap #, speed #': '车距 #1，速度 #2', 'gap #, speed #, stopped': '车距 #1，速度 #2，已停下',
  'Target speed by gap, with the blue car’s path': '不同车距下的目标速度，以及蓝车走过的轨迹', 'target speed, by gap': '目标速度（横轴为车距）',
  'stop': '停车', 'crawl': '蠕行', 'brake': '减速',

  // 4. Adaptive resolution
  'Frame time and resolution scale over three minutes': '三分钟内的帧耗时和分辨率比例', 'slower than 26 fps': '低于 26 帧/秒', 'resolution scale': '分辨率比例',
  'step down': '降一级', 'undone': '撤销', 'keeps up at full resolution': '全分辨率也跟得上',
  'Device': '设备', 'GPU-bound phone': '瓶颈在 GPU', 'CPU-bound phone': '瓶颈在 CPU', 'A phone that warms up': '会发热的手机', 'Frame at full resolution': '全分辨率时每帧耗时',

  // 5. DXT1 block
  'First endpoint colour': '第一个端点颜色', 'Second endpoint colour': '第二个端点颜色', 'Endpoints': '端点', 'Swap endpoints': '交换端点',
  'Row #, column #: index #': '第 #1 行第 #2 列：索引 #3', '#: clear': '#: 透明',
  'Four colours, since the first endpoint is the larger 16-bit number': '四种颜色，因为第一个端点的 16 位数值更大', 'Three colours and clear, since the first endpoint is not the larger': '三种颜色加透明，因为第一个端点并不更大',
  'Index per pixel · 8 bytes with the endpoints': '每个像素的索引 · 连端点共 8 字节', 'RGBA8, 32 bits · 64 bytes': 'RGBA8，32 位 · 64 字节', 'RGB5A1, 16 bits · 32 bytes': 'RGB5A1，16 位 · 32 字节',
  'The DXT1 textures around Grove Street: 93 megabytes at 32 bits, 46 at 16': '格罗夫街一带的 DXT1 纹理：32 位时 93 MB，16 位时 46 MB', 'DXT1 textures around Grove Street': '格罗夫街一带的 DXT1 纹理',

  // 6. Steering
  'A touch stick; drag the knob or use the arrow keys': '触屏摇杆；拖动摇杆头或按方向键', 'Steering one for one': '一比一转向', 'The port’s steering': '移植版的转向', 'The steering curve': '转向曲线',
  'one for one: #%': '一比一：#%', 'web-gta: #%': 'web-gta：#%'
});
