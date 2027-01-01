// Chinese words for the figures of “一个世界，两名玩家”.
(function () {
  var inPage = '这个页面没有连接服务器，所以洞穴服务器自己的房间代码就在这个标签页里运行。每个客户端仍然通过套接字、用 JSON 文本跟它通信，规则、时钟和回复延迟都一样。房间保存在这个浏览器里，邀请链接可以在它的其他标签页里打开。想跨设备玩，请运行洞穴服务器，再从它的地址打开这篇文章；命令在第 7 步的末尾。如果这台电脑上有洞穴服务器，可以在这里填它的地址，例如 <1>，也可以填公网的 wss:// 地址。';
  var served = '这个页面由洞穴服务器提供，所以每个客户端都连接它的 WebSocket。想换一台服务器，请输入另一个 ws:// 或 wss:// 地址。';
  var remote = '每个客户端都通过真正的 WebSocket 连接这台洞穴服务器。清空地址，就会改用页内服务器。';
  var inPageEn = 'No server is attached to this page, so the cave server’s own room code runs inside this tab. Each client still reaches it through a socket, as JSON text, with the same rules, clock and reply delay. Rooms are saved in this browser, and invites open in its other tabs. To play across devices, run the cave server and open this article at its address; the commands are at the end of step 7. Enter an address here for a cave server on this computer, such as <1>, or a public wss:// one.';
  var servedEn = 'This page is served by the cave server, so every client connects to its WebSocket. Enter another ws:// or wss:// address to use a different server.';
  var remoteEn = 'Every client connects to this cave server over a real WebSocket. Clear the address to use the in-page server instead.';
  var switchEn = ' Press “Connect to the server” to switch; another server starts a new world.', switchZh = '点“连接服务器”切换；换一台服务器，会从一个新世界开始。';
  var words = {
    // Views
    'Your browser': '你的浏览器', 'Another browser': '另一个浏览器', 'Your client': '你的客户端', 'Second client': '第二个客户端', 'Confirmed world': '已确认的世界',
    '{a} shows the same hillside. Use arrow keys or drag to rotate.': '{a}，显示的是同一片山坡。用方向键或拖动旋转。',
    'same cell': '同一个格子', 'same world': '同一个世界',

    // 0. Two copies
    'Mine in the first copy': '在第一份里挖掘', 'Put the block back': '把方块放回去', 'Two copies can start alike and still disagree after an edit.': '两份副本起初一样，一次编辑之后就可能对不上。',
    'Stone': '石头', 'Air': '空气', 'first copy': '第一份', 'second copy': '第二份', 'network messages': '网络消息',

    // 1. Connect
    'Connect to the server': '连接服务器', 'Server connection': '服务器连接', 'WebSocket endpoint (optional)': 'WebSocket 地址（可选）', 'WebSocket endpoint': 'WebSocket 地址',
    'In-page server (this tab)': '页内服务器（当前标签页）', 'Cave server at {a}': '洞穴服务器：{a}', 'Invalid address': '地址无效',
    'Not connected': '未连接', 'Connecting': '连接中', 'Connected': '已连接', 'Disconnected': '已断开', 'Unavailable': '不可用',
    'connection': '连接状态', 'snapshot cells': '快照里的格子', 'demo state': '演示状态',
    'Connect when you reach the first step.': '读到第 1 步时再连接。',
    'Joining the shared world…': '正在加入共享世界…', 'Creating a shared world…': '正在创建共享世界…',
    'Connected to room {a} on the in-page server.': '已连接到页内服务器上的房间 {a}。', 'Connected to room {a}.': '已连接到房间 {a}。',

    // 2. Second client
    'Connect the second client': '连接第二个客户端', 'connected player': '在线玩家', 'connected players': '在线玩家', 'world revision': '世界修订号', 'shared room': '共享房间',

    // 3. Authority
    'Mine through the server': '通过服务器挖掘', 'your committed edits': '你提交的编辑', 'your cobblestone': '你的圆石', 'server revision': '服务器修订号',
    'The server committed the break and both clients received it.': '服务器提交了这次破坏，两个客户端都收到了。',

    // 4. Prediction
    'Predict a completed break': '预测一次完整的破坏', 'Try finishing too early': '试试提前宣布挖完', 'Reply delay': '回复延迟', '# ms': '# 毫秒',
    'pending predictions': '待定的预测', 'processed sequence': '已处理的序列号', 'measured round trip': '实测往返时间',
    'The predicted opening is now confirmed.': '预测的缺口已经得到确认。', 'Accepted.': '已接受。', 'The server refused the early finish. The predicted hole closed again.': '还没挖完，服务器拒绝了。预测出来的洞又合上了。',

    // 5. Race
    'Reset the target and race': '重置目标，开始争抢', 'committed edits': '已提交的编辑', 'cobblestone awarded': '发放的圆石', 'Agreed': '一致', 'client revisions': '两边的修订号',
    'got the cobblestone': '拿到了圆石', 'You': '你', 'Nobody': '没有人', 'You swing': '你挥镐', 'Your head start': '你提前多少', '# ms earlier': '早 # 毫秒', '# ms later': '晚 # 毫秒', 'at the same time': '同时',
    'Both are mining the same block…': '两边都在挖同一个方块……', 'You got the cobblestone. The second client asked for a block that was already gone.': '圆石归你。第二个客户端请求时，那个方块已经不在了。',
    'The second client got the cobblestone. You asked for a block that was already gone.': '圆石归第二个客户端。你请求时，那个方块已经不在了。', 'The server refused both. Try again.': '服务器两边都拒绝了。再试一次。',

    // 6 and 7. The shared world
    'Your name': '你的名字', 'Your player name': '你的玩家名字', 'Player 1': '玩家 1', 'Player 2': '玩家 2', 'Room code': '房间号', 'Create a new world': '创建新世界',
    'Shared multiplayer world. Enter plays; WASD walks; arrows look; Space jumps; hold F to mine; E places; 1 through 3 select tools; Escape releases controls.': '共享的多人世界。回车键开始；WASD 走路；方向键转视角；空格键跳跃；按住 F 挖掘；E 放置；1 到 3 选工具；Esc 键退出操作。',
    'Cutaway of the shared server world.': '共享服务器世界的剖面。',
    'Join this world': '加入这个世界', 'Create a world & play': '创建世界并开始玩', 'Add movement': '加入移动', 'Play together': '一起玩', 'Reconnect': '重新连接', 'Reconnect & play': '重新连接并开始玩', 'Done': '完成',
    'Choose held item': '选择手中的物品', '#: pickaxe': '#：镐子', '#: cobblestone': '#：圆石', '#: torch': '#：火把',
    'Drag to walk': '拖动行走', 'Mine': '挖掘', 'Place': '放置', 'Jump': '跳跃',
    'Cutaway view': '剖面视图', 'First-person view': '第一人称视图', 'Walk the hillside': '去山坡走走', 'Back to the cave': '回到洞穴',
    'Move the second client': '移动第二个客户端', 'The second client has walked across the same hillside.': '第二个客户端刚走过了同一片山坡。',
    'First-person play needs WebGL, which this browser doesn’t offer. The dots on the hill are the players.': '第一人称视图需要 WebGL，这个浏览器没有。山坡上的圆点就是玩家。',
    'Save world': '保存世界', 'Disconnect': '断开连接', 'Create a world first': '先创建一个世界', 'Copy invite': '复制邀请链接', 'Open in another tab ↗': '在另一个标签页打开 ↗', 'Open a second browser ↗': '在第二个浏览器打开 ↗', 'Invite address': '邀请地址',
    'Drag to look · use the stick to walk · hold Mine · Place · Jump': '拖动转视角 · 用摇杆走路 · 按住“挖掘” · 点“放置” · 点“跳跃”',
    'WASD walk · arrows or drag look · Space jump · hold click/F mine · right-click/E place · 1–3 tools': 'WASD 走路 · 方向键或拖动转视角 · 空格跳跃 · 按住左键或 F 挖掘 · 右键或 E 放置 · 1–3 选工具',
    '# Hz': '# Hz', 'server simulation': '服务器模拟', 'remote render buffer': '远程画面缓冲', 'round trip': '往返时间',
    'Reference stone': '参照石块', 'Cobblestone': '圆石', 'Torch': '火把', 'Grass': '草方块', 'Dirt': '泥土', 'Log': '原木', 'Leaves': '树叶', 'Block': '方块',
    '{a} · # blocks': '{a} · 距离 # 格', '# player in this world': '这个世界里有 # 名玩家', '# players in this world': '这个世界里有 # 名玩家',
    'In-page rooms live in this browser, so the invite opens in another tab or window here. To play with someone on another device, run the cave server and open this article at its address. The commands are below.': '页内房间存在这个浏览器里，所以邀请链接要在这里的另一个标签页或窗口打开。想和另一台设备上的人一起玩，请运行洞穴服务器，再从它的地址打开这篇文章。命令在下面。',
    'This browser cannot share an in-page room between tabs. To invite another player, run the cave server and open this article at its address. The commands are below.': '这个浏览器不能在标签页之间共享页内房间。想邀请另一名玩家，请运行洞穴服务器，再从它的地址打开这篇文章。命令在下面。',

    // Status line
    'Saved revision # in this browser.': '修订 # 已保存在这个浏览器里。', 'Saved revision # on the server.': '修订 # 已保存在服务器上。',
    'Disconnected. Reconnect to receive the saved server world.': '已断开。重新连接，就能收到服务器上存下的世界。',
    'Invite copied. Paste it into another tab or window of this browser.': '邀请链接已复制。把它粘贴到这个浏览器的另一个标签页或窗口。', 'Invite copied. Open it in another browser or send it to your other player.': '邀请链接已复制。在另一个浏览器里打开，或者发给另一名玩家。',
    'The invite is selected. Copy it and send it to your other player.': '邀请链接已选中。复制它，发给另一名玩家。', 'Create or join a world first.': '请先创建或加入一个世界。',
    'This browser cannot share an in-page room. Run the cave server to invite another player.': '这个浏览器不能共享页内房间。请运行洞穴服务器，再邀请另一名玩家。',
    'Choose cobblestone (2) or a torch (3) first.': '请先选圆石（2）或火把（3）。', 'Aim at a surface within reach.': '请对准一个够得着的表面。',

    // Connection problems
    'The connection failed.': '连接失败。', 'The connection closed.': '连接已关闭。', 'The server took too long to answer.': '服务器太久没有回应。',
    'The in-page server did not load. Enter a ws:// or wss:// server address.': '页内服务器没能加载。请输入 ws:// 或 wss:// 服务器地址。', 'Enter a ws:// or wss:// server address.': '请输入 ws:// 或 wss:// 服务器地址。',
    'Browsers block ws:// connections to another machine from an https:// page. Open the article at the cave server’s own http:// address, or enter a wss:// address.': '浏览器会拦下从 https:// 页面到其他机器的 ws:// 连接。请从洞穴服务器自己的 http:// 地址打开这篇文章，或者输入一个 wss:// 地址。',
    'The in-page server did not answer. Reload the page to try again.': '页内服务器没有回应。请重新加载页面再试。', 'The server did not respond. Start the cave server or choose another endpoint.': '服务器没有响应。请启动洞穴服务器，或者换一个地址。',
    'The in-page server could not open a connection.': '页内服务器没能打开连接。', 'Could not reach the cave server. Check the server connection below.': '连不上洞穴服务器。请检查下面的“服务器连接”。',
    'The reset experiment belongs to the room host. You can still play in this room.': '只有房主能做这个重置实验。你仍然可以在这个房间里玩。',
    'The server protocol is not compatible with this build.': '服务器的协议和这个版本不兼容。', 'The server sent an incompatible world.': '服务器发来的世界不兼容。', 'The server sent invalid player data.': '服务器发来的玩家数据无效。', 'Your player was missing from the world.': '世界里找不到你的玩家。',

    // Rooms and players
    'Room {a} is not open in this browser. In-page rooms stay in the browser that created them: open the invite in another tab there, or run the cave server to play across devices. The commands are at the end of step 7.': '房间 {a} 没有在这个浏览器里打开。页内房间只存在于创建它的浏览器：请在那个浏览器的另一个标签页里打开邀请链接，或者运行洞穴服务器来跨设备玩。命令在第 7 步的末尾。',
    'Room not found. Check the invite code.': '找不到这个房间。请检查邀请里的房间号。', 'Room limit reached.': '房间数已达上限。', 'This room already has eight connected players.': '这个房间已经有八名玩家在线。', 'Saved player limit reached.': '存下的玩家数已达上限。',
    'Resume token not found. Join without it to create a new player.': '找不到用来恢复的令牌。请不带令牌加入，创建一名新玩家。', 'This player is already connected in another tab.': '这名玩家已经在另一个标签页里连接了。',
    'Only the room host can reset the experiment.': '只有房主能重置实验。', 'The room could not be saved.': '房间没能保存。', 'This browser blocks storage.': '这个浏览器禁用了存储。',
    'This room moved to another tab. Reconnect to follow it.': '这个房间转到了另一个标签页。重新连接就能跟过去。', 'The tab hosting this room stopped answering.': '托管这个房间的标签页没有回应了。', 'The tab hosting this room was closed. Reconnect to keep playing here.': '托管这个房间的标签页已关闭。重新连接，就能在这里接着玩。', 'This page was restored. Reconnect to keep playing.': '这个页面刚刚恢复。重新连接就能接着玩。',
    'Already joined.': '已经加入了。', 'Join a room first.': '请先加入一个房间。', 'Join first': '请先加入', 'Slow connection': '连接太慢', 'Message rate exceeded': '消息发得太快', 'Message too big': '消息太大',
    'Text JSON messages required.': '只接受 JSON 文本消息。', 'Malformed JSON.': 'JSON 格式有误。', 'Invalid message.': '消息无效。', 'Invalid ping.': 'ping 消息无效。', 'Invalid, duplicate, or excessive input.': '输入无效、重复或过多。', 'Delay must be between 0 and 600 milliseconds.': '延迟必须在 0 到 600 毫秒之间。',

    // Why the server refuses an action
    'Invalid action.': '动作无效。', 'Unknown action.': '无法识别的动作。', 'Action sequence was already used or is invalid.': '动作序列号已经用过，或者无效。', 'Mining started.': '开始挖掘。', 'Mining canceled.': '已取消挖掘。', 'Committed.': '已提交。',
    'The mining target changed.': '挖掘的目标已经变了。', 'The block already changed.': '这个方块已经变了。', 'That block would overlap another player.': '这个方块会和另一名玩家重叠。',
    'Invalid block address.': '方块地址无效。', 'That cell is outside the editable world.': '这个格子不在可编辑的世界里。', 'Invalid viewpoint.': '视角无效。', 'The camera does not match the player.': '摄像机和玩家的位置对不上。',
    'No block is within reach.': '够得着的范围内没有方块。', 'The selected block is no longer in reach.': '选中的方块已经够不着了。', 'Invalid mining progress.': '挖掘进度无效。', 'Mining is not finished.': '还没有挖完。', 'Unknown edit.': '无法识别的编辑。', 'That space is no longer empty.': '那个位置已经不是空的了。',
    'There are no torch left.': '火把用完了。', 'There are no cobblestone left.': '圆石用完了。', 'A torch needs a solid floor.': '火把需要实心的地面。', 'That block would overlap the player.': '这个方块会和玩家重叠。'
  };
  [[inPageEn, inPage], [servedEn, served], [remoteEn, remote]].forEach(function (p) { words[p[0]] = p[1]; words[p[0] + switchEn] = p[1] + switchZh; });
  zhWords(words);
})();
