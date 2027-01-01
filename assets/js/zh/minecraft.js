// Chinese words for the figures of “从一张空网格到一个能玩的世界”.
zhWords({
  // Scene descriptions
  'Two rooms inside a hill, with a wall between them and a torch in the left one. Tap a block to dig it out. Drag or use arrow keys to rotate.': '山坡里的两间洞室，中间隔着一面墙，左边那间有一支火把。点一个方块就能挖掉它。拖动或用方向键旋转。',
  'The same voxel world at this build stage. Drag or use arrow keys to rotate.': '同一个方块世界在这一步的样子。拖动或用方向键旋转。',
  'Playable cave. Press Enter to play. W A S D walk; arrows look; Space jumps; hold F to mine; E places; 1, 2, 3 choose tools; Escape releases controls.': '可以玩的洞穴。按回车键开始。W A S D 走路；方向键转视角；空格键跳跃；按住 F 挖掘；E 放置；1、2、3 选工具；Esc 键退出操作。',
  'Cutaway of the same editable hillside. Drag or use left and right arrows to rotate.': '同一片可编辑山坡的剖面。拖动或用左右方向键旋转。',
  'same cell': '同一个格子',

  // 0. Two rooms and a wall
  'Open the wall': '打开墙', 'Put the wall back': '把墙补回去', 'Walk to the other room': '走到另一间', 'Walking…': '正在走……',
  'The torch can’t light the room on the right. Dig out the two amber blocks.': '火把照不到右边那间。把两个琥珀色的方块挖掉。', 'Light gets through the gap. A player needs both amber blocks gone.': '光从缺口透过去了。玩家要过去，两个琥珀色的方块都得挖掉。',
  'Two cells are air now. The light is already in the next room.': '两个格子变成了空气。光已经照进隔壁。', 'Blocked. A player needs both amber blocks gone.': '被挡住了。两个琥珀色的方块都挖掉，玩家才过得去。', 'Through. The player and the light read the same grid of blocks.': '过去了。玩家和光读的是同一张方块网格。',
  'light in the right room': '右边洞室的光照', 'to a player': '玩家通行', 'Blocked': '不通', 'Open': '畅通', 'block dug out': '挖掉的方块', 'blocks dug out': '挖掉的方块',
  'Replay from an empty grid': '从空网格重新开始',
  'blocks': '方块', 'ground grid': '地面网格', 'Air': '空气', 'every cell': '每个格子',

  // 1. First block
  'Write the first block': '写入第一个方块', 'Clear this cell': '清空这个格子', 'Write stone here': '在这里写入石头', 'One address in the shared world array.': '共享世界数组里的一个地址。',
  'Stone': '石头', 'cell (8, 7, 7)': '格子 (8, 7, 7)', 'array index': '数组下标', 'cells per section': '每子区块格数',

  // 2. Terrain
  'Generate the terrain': '生成地形', 'Terrain added': '地形已生成', 'These are the blocks every later chapter uses.': '后面每一步用的都是这些方块。', 'Fill the empty world with the same hillside and cave.': '用同一片山坡和洞穴填满空世界。',
  'stored blocks': '存下的方块', 'block states': '方块状态', 'world dimensions': '世界尺寸',

  // 3. Mesh
  'Build the mesh': '生成网格体', 'Mesh added': '网格体已生成', 'Only the exposed faces become geometry.': '只有露在外面的面才会变成几何体。', 'Read the generated blocks and keep their visible surfaces.': '读取生成的方块，留下看得见的表面。',
  'blocks in cutaway': '剖面里的方块', 'visible faces': '可见面', 'triangles': '三角形',

  // 7. Save
  'Save world': '保存世界', 'Restore saved world': '恢复存档', 'A saved world is available.': '有一份存档可以恢复。', 'No saved world yet.': '还没有存档。', 'There is no saved world yet.': '还没有存档。',
  'Save and restore this world in your browser.': '在浏览器里保存和恢复这个世界。', 'Your world can be saved in this browser.': '你的世界可以保存在这个浏览器里。',
  'Saved in this browser · # KiB': '已保存在这个浏览器里 · # KiB', 'Could not save: browser storage is unavailable.': '没能保存：浏览器存储不可用。',
  'Restored blocks, inventory, and viewpoints.': '方块、物品栏和视角都已恢复。', 'That saved world could not be loaded. Your current world is unchanged.': '这份存档没能加载。你现在的世界没有变化。',
  'edit since terrain': '生成地形后的编辑', 'edits since terrain': '生成地形后的编辑', 'saved world': '存档大小', 'Pending': '未开启', 'Unsaved': '未保存', 'Saved': '已保存', 'Ready': '就绪', 'current changes': '当前改动',

  // Measurements below the playable views
  'player body': '玩家身体', 'Gravity': '重力', 'and collision': '和碰撞', 'movement': '移动',
  'simulation ticks': '模拟刻数', 'game actions': '游戏动作', 'cobblestone': '圆石',
  'torch emission': '火把亮度', 'other chamber': '另一个洞室', 'torches available': '可用火把',
  'accepted edits': '已接受的编辑', 'refused edits': '已拒绝的编辑', 'Local': '本地', 'single-player authority': '单人规则判定',

  // Buttons
  'Add a player': '加入玩家', 'Add mining & building': '加入挖掘和建造', 'Add lighting': '加入光照', 'Finish & play': '完成并开始玩', 'Build this layer': '搭建这一层',
  'Play the cave': '进入洞穴', 'Play the world': '进入世界', 'Explore the hillside': '探索山坡', 'Done': '完成',
  'Mine': '挖掘', 'Place': '放置', 'Jump': '跳跃', 'Drag to walk': '拖动行走',
  'Cutaway view': '剖面视图', 'First-person view': '第一人称视图', 'Back to this chamber': '回到这个洞室', 'Walk the hillside': '去山坡走走', 'Back to the wall': '回到墙边', 'Reset world': '重置世界',

  // Held items
  'Choose held item': '选择手中的物品', '#: Iron pickaxe': '#：铁镐', '#: cobblestone': '#：圆石', '#: torch': '#：火把',

  // Block names, on their own and inside a sentence
  'Dirt': '泥土', 'Grass': '草方块', 'Water': '水', 'Log': '原木', 'Leaves': '树叶', 'Our stone': '我们的石头', 'Torch': '火把', 'Cobblestone': '圆石',
  'stone': '石头', 'dirt': '泥土', 'grass': '草方块', 'water': '水', 'log': '原木', 'leaves': '树叶', 'our stone': '我们的石头', 'torch': '火把',
  'Mining {a} · #%': '正在挖{a} · #%', '{a} · # blocks away': '{a} · 距离 # 格', 'Block light # / #': '方块光照 # / #',

  // Help
  '<1> walk': '<1> 走路', '<1> jump': '<1> 跳跃', '<1> hold to mine': '<1> 按住挖掘', '<1> place': '<1> 放置',
  'Space': '空格', 'Click / F': '左键 / F', 'Right-click / E': '右键 / E',
  'Drag to look · use the stick to walk · hold Mine to break a block': '拖动转视角 · 用摇杆走路 · 按住“挖掘”破坏方块',
  'Drag to look · use the stick to walk · Jump to climb': '拖动转视角 · 用摇杆走路 · 点“跳跃”往上爬',
  'Drag to look · use the stick to walk · Mine / Place / Jump': '拖动转视角 · 用摇杆走路 · 挖掘 / 放置 / 跳跃',
  'WASD walk · Space jump · hold click/F mine · right-click/E place · Esc release': 'WASD 走路 · 空格跳跃 · 按住左键或 F 挖掘 · 右键或 E 放置 · Esc 退出',
  'WASD walk · Space jump · Esc release': 'WASD 走路 · 空格跳跃 · Esc 退出',
  'Interactive cutaway · drag or use ← / → to rotate. First-person play needs WebGL.': '可交互的剖面 · 拖动或用 ← / → 旋转。第一人称玩法需要 WebGL。',
  'Build this layer, then step into the same world.': '搭好这一层，再走进同一个世界。',
  'Drag to rotate': '拖动旋转', 'Drag to rotate · ← / → turn': '拖动旋转 · 也可以按 ← / →',

  // Status line
  'Add this layer to continue building the same world.': '加上这一层，继续搭建同一个世界。',
  'Walking, jumping and collision are ready. Mining comes next.': '走路、跳跃和碰撞都有了。下一步是挖掘。',
  'The same blocks, seen from outside.': '同样的方块，从外面看。',
  'Look around; blocks within reach can be mined.': '四处看看，够得着的方块都能挖。',
  'A torch has to light a path through air.': '火把的光只能沿着空气照过来。',
  'The same hillside, above the cave. Explore, build, or return to the wall.': '还是那片山坡，就在洞穴上面。可以探索、建造，或者回到墙边。',
  'Aim at the amber outline. Hold to mine; remove the block below it to walk through.': '对准琥珀色轮廓，按住挖掘。把它下面那块也挖掉，就能走过去。',
  'The wall is open. Mine the block below to make room to walk.': '墙打通了。再挖掉下面那块，人才走得过去。',
  'Torch removed. Its light disappears too.': '火把拆掉了，它的光也跟着消失。', 'Block removed.': '方块已挖掉。',
  'Choose cobblestone (2) or a torch (3) to place.': '先选圆石（2）或火把（3），再放置。', 'Aim at a surface within reach.': '请对准一个够得着的表面。',
  'Place a torch on an empty space above a solid floor.': '火把要放在实心地面上方的空格子里。', 'Leave enough room for yourself.': '给自己留点地方。',
  'No cobblestone left. Mine some to recover it.': '圆石用完了。去挖一些回来。', 'No torch left. Mine some to recover it.': '火把用完了。去挖一些回来。',
  'Torch placed. Watch the warm light reach the walls.': '火把放好了。看暖光照到墙上。', 'Cobblestone placed. The faces and light change together.': '圆石放好了。表面和光照一起变了。',
  'The same hillside, above the cave.': '还是那片山坡，就在洞穴上面。', 'Back at the second chamber.': '回到了第二个洞室。', 'Back at the wall.': '回到了墙边。',
  'A two-block passage now connects the chambers.': '一条两格高的通道把两个洞室连起来了。',

  // Why the rules refuse an edit
  'Invalid block address.': '方块地址无效。', 'That cell is outside the editable world.': '这个格子不在可编辑的世界里。', 'Invalid viewpoint.': '视角无效。',
  'The camera does not match the player.': '摄像机和玩家的位置对不上。', 'No block is within reach.': '够得着的范围内没有方块。', 'The selected block is no longer in reach.': '选中的方块已经够不着了。',
  'Invalid mining progress.': '挖掘进度无效。', 'Mining is not finished.': '还没有挖完。', 'Unknown edit.': '无法识别的编辑。', 'That space is no longer empty.': '那个位置已经不是空的了。',
  'There are no torch left.': '火把用完了。', 'There are no cobblestone left.': '圆石用完了。', 'A torch needs a solid floor.': '火把需要实心的地面。', 'That block would overlap the player.': '这个方块会和玩家重叠。'
});
