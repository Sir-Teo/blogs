// Words for the wiki, the atlas and the Gnosis figure. The stories themselves come from assets/data/teyvat*.json.
(function () {
  var words = {
    // Nations
    'The whole world': '全世界', 'Teyvat': '提瓦特', 'Mondstadt': '蒙德', 'Liyue': '璃月', 'Inazuma': '稻妻', 'Sumeru': '须弥', 'Fontaine': '枫丹', 'Natlan': '纳塔', 'Nod-Krai': '挪德卡莱', 'Snezhnaya': '至冬', "Khaenri'ah": '坎瑞亚', 'Khaenri’ah': '坎瑞亚',

    // The wiki
    'Ways to read': '阅读方式', 'Story': '故事', 'Timeline': '时间线', 'Wiki': '百科', 'Search people, places, events': '搜索人物、地点、事件', 'Search the wiki': '搜索百科', 'Results': '搜索结果', 'Full screen': '全屏', 'Leave full screen': '退出全屏',
    'How much to show': '显示多少事件', 'Turning points': '转折点', 'Main events': '主要事件', 'Everything': '全部', 'Follow one nation': '只看一个国家', 'All nations': '所有国家', 'Timeline of Teyvat, one row for each nation': '提瓦特时间线，每个国家占一行', 'Reading': '正文',
    'People': '人物', 'Person': '人物', 'Gods and dragons': '神与龙', 'God or great power': '神明或强大力量', 'Groups': '组织', 'Group': '组织', 'Places': '地点', 'Place': '地点', 'Ideas and events': '概念与事件', 'Idea': '概念', 'Kinds of beings': '种族', 'Kind of being': '种族', 'Things': '物品', 'Thing': '物品',
    'The whole story': '完整故事', 'Continue with chapter #': '接着读第 # 章', 'Start': '开始', 'Next': '下一章', 'Chapter #': '第 # 章', 'chapter #': '第 # 章', 'Chapter # of #': '第 #1 章，共 #2 章', 'Chapter # · {a}': '第 # 章 · {a}', 'Chapter #, {a}': '第 # 章：{a}',
    'The # events in this chapter': '本章的 # 个事件', 'That is the story so far': '故事目前就讲到这里', 'Look things up in the wiki': '去百科里查一查',
    'The game hints at this and never says it outright.': '游戏里只有暗示，从没明说。', 'Accounts of this inside the game disagree.': '关于这件事，游戏里的说法互相矛盾。',
    'Why it happened': '起因', 'What it led to': '后果', 'Who and what': '相关人物与事物', 'In the story': '在故事里', 'Told in the game': '游戏中的相关任务', 'Also called': '别名', 'On the timeline': '在时间线上', 'Pages that mention {a}': '提到{a}的页面',
    '# more': '更多（#）',
    'Quest': '任务', 'Main story': '主线', 'Limited event': '限时活动', 'History': '历史', 'Character story': '角色故事', 'Tribe story': '部族故事', 'World story': '世界任务', 'Hangout story': '邀约事件', 'Commission story': '委托',
    'This quest could not be loaded. Check your connection and open it again.': '这个任务没能加载。请检查网络，再打开一次。',
    '<1> for its sources and the quests around it.': '<1>，查看它的来源和前后的任务。', 'Open this quest in the atlas': '在图谱里打开这个任务',
    'The wiki': '百科', '# articles about the people, gods, places and ideas of Teyvat, each short enough to read in a minute or two. Every underlined name is a link.': '# 篇文章，介绍提瓦特的人物、神明、地点和概念，每篇一两分钟就能读完。带下划线的名字都是链接。', 'Good places to start': '适合从这里开始',
    'Dashed lines come from its causes. Solid lines lead to its effects.': '虚线来自起因，实线通向后果。', 'The numbers match the text.': '编号与正文对应。',
    'Pick an event to see its causes and effects. A dot marks another nation it involves.': '选一个事件，看它的起因和后果。圆点表示它还牵涉到另一个国家。',
    'All # events that involve {a}. Pick an event to see its causes and effects. A dot marks another nation it involves.': '与{a}有关的全部 # 个事件。选一个事件，看它的起因和后果。圆点表示它还牵涉到另一个国家。',
    'Kind of page': '页面类型', 'Nation': '国家', 'All of Teyvat': '整个提瓦特', 'No single nation': '不属于某一国', 'Filter the list': '筛选列表', 'Filter by name': '按名字筛选', '# page': '# 个页面', '# pages': '# 个页面', 'Nothing by that name.': '没有叫这个名字的页面。', 'Nothing by that name. Try a shorter word.': '没有找到这个名字。换个短一点的词试试。',
    'the chapters': '章节目录', 'the quest': '任务', 'the timeline': '时间线', 'the wiki': '百科', 'Back to {a}': '返回：{a}', 'Previous event': '上一个事件', 'Next event': '下一个事件', 'Previous chapter': '上一章', 'Next chapter': '下一章', 'All pages': '全部页面', 'Back to Normal: The Story Hidden in the Bottle': '恢复如初，银瓶裹藏的故事', 'The history of {a}': '{a}的历史', 'Event · {a}': '事件 · {a}',

    // The atlas
    'Story atlas': '故事图谱', 'Explore the atlas': '浏览图谱', 'Star map': '星图', 'Cast': '角色', 'Threads': '故事线', 'Expand atlas': '展开图谱', 'Close expanded atlas': '收起图谱', 'Regions and story stars': '地区与故事星星', 'Filter the gallery': '筛选图鉴', 'Clear': '清除', 'Reset': '重置',
    'Search every story and quest': '搜索全部故事和任务', 'Search characters, quests…': '搜索角色、任务…', 'Story types': '故事类型', 'Story type': '故事类型', 'All stories': '全部故事', 'Characters': '角色故事', 'Tribes': '部族', 'World quests': '世界任务', 'Hangouts': '邀约事件', 'Events': '活动', 'Commissions': '委托', 'Index': '索引',
    'World quest': '世界任务', 'Event': '活动', 'Story quest': '传说任务', 'Commission / errand': '委托 / 跑腿', 'Archon quest': '魔神任务',
    'Follow a storyline': '跟着一条故事线读', 'Stories': '故事列表', 'Link to this story': '这个故事的链接', 'Previous story': '上一个故事', 'Next story': '下一个故事', 'Story text': '故事正文',
    '# story': '# 个故事', '# stories': '# 个故事', '# threads': '# 条故事线', '# characters': '# 位角色', '{a} → {b} · # stories': '{a} → {b} · # 个故事', 'No matches': '没有结果', 'Find a character…': '查找角色…', 'Find a thread or story…': '查找故事线或故事…',
    'Search results': '搜索结果', 'Quest index': '任务索引', '# entry': '# 条', '# entries': '# 条', '# entry · {a}': '{a} · # 条', '# entries · {a}': '{a} · # 条', '# entry in {a}': '{a} · # 条', '# entries in {a}': '{a} · # 条', '# entry · {a} in {b}': '{b} · {a} · # 条', '# entries · {a} in {b}': '{b} · {a} · # 条',
    'Try another name, or <1>.': '换个名字试试，或者<1>。', 'reset the atlas': '重置图谱', '# of #': '#1 / #2',
    'Alternate endings · #': '不同结局 · #', 'Dialogue choices for each ending': '各个结局的对话选项', 'Follow {a} through # stories': '跟着{a}看 # 个故事', 'Thread progress': '故事线进度', 'Follow a character': '跟着一个角色看', 'Show fewer': '收起',
    'Part of · {a}': '收录于 · {a}', 'Voices': '其他说话的角色', 'In the game · {a}': '游戏中 · {a}', 'Historical source': '历史来源', 'Quests and sources · #': '任务与来源 · #', 'Quest source': '任务来源', 'Next {a} →': '下一个：{a} →',

    // Seven Gnoses
    'Seven Gnoses': '七枚神之心', '# of # secured': '已到手 #1 枚，共 #2 枚', 'Previous turning point': '上一个转折点', 'Next turning point': '下一个转折点', 'Story turning point': '故事转折点', 'Back to timeline': '回到时间线', 'secured': '已到手', 'outstanding': '未到手',
    'Anemo': '风', 'Geo': '岩', 'Electro': '雷', 'Dendro': '草', 'Hydro': '水', 'Pyro': '火', 'Cryo': '冰',
    'Venti': '温迪', 'Zhongli': '钟离', 'Nahida': '纳西妲', 'Yae Miko': '八重神子', 'Scaramouche': '“散兵”', 'Focalors': '芙卡洛斯', 'Mavuika': '玛薇卡', 'Missing': '下落不明', 'Tsaritsa': '女皇', 'via Signora': '经“女士”', 'via Dottore': '经“博士”', 'via Arlecchino': '经阿蕾奇诺', 'via Traveler': '经旅行者',
    'The journey begins': '旅途开始', 'Irminsul': '世界树', 'The vote': '投票', 'The Armory Palace': '军械宫',
    'One piece at home': '家里已有一枚', 'The Tsaritsa already holds the Cryo Gnosis. The other six lie beyond her reach. In Inazuma, Ei has already left hers with Yae Miko.': '女皇手里已经有冰神之心，另外六枚还够不着。在稻妻，影早已把自己的那枚交给八重神子保管。',
    'An ambush at the cathedral': '大教堂前的埋伏', 'Signora waits until Dvalin is safe. The Fatui pin the Traveler down while she takes the Anemo Gnosis from Venti’s chest.': '“女士”一直等到特瓦林脱险才动手。愚人众按住旅行者，她从温迪胸口取走了风神之心。',
    'A deal at the bank': '银行里的交易', 'Childe is still trying to flush the Geo Archon out of hiding when his colleague has already secured a contract. Zhongli hands his Gnosis to Signora in person.': '达达利亚还在想办法逼岩神现身，他的同事早已谈好了契约。钟离亲手把神之心交给了“女士”。',
    'The piece that goes missing': '失踪的那一枚', 'Yae Miko pays for the Traveler’s life with the Electro Gnosis. Scaramouche takes it and disappears. The Fatui have to send Childe looking for him.': '八重神子用雷神之心换回旅行者的命。“散兵”拿到它就不见了，愚人众只好派达达利亚去找他。',
    'Two pieces, two prices': '两枚神之心，两个价码', 'Nahida takes the Electro Gnosis from the defeated puppet. Dottore destroys his other selves for it. For the Dendro Gnosis he offers her knowledge about the world and the Descenders.': '纳西妲从战败的人偶身上取回雷神之心。“博士”为了得到它，销毁了自己的其他切片。至于草神之心，他拿关于世界和降临者的知识来换。',
    'The dragon keeps his authority': '龙留住了权能', 'Focalors leaves the Hydro Gnosis to Neuvillette. He can give it to Arlecchino without losing the power his kind once wielded. The return of that power required the destruction of the divine throne.': '芙卡洛斯把水神之心留给了那维莱特。他可以把它交给阿蕾奇诺，又不失去龙族曾经的力量。要让那份力量回归，必须先毁掉神座。',
    'The Captain takes a seat': '“队长”坐上王座', 'Capitano came to challenge Mavuika. In the end he takes her place in the debt to Death. Mavuika survives the war, and the last Gnosis the Tsaritsa needs remains in Natlan.': '“队长”来纳塔本是为了挑战玛薇卡，最后却替她还了欠死之执政的命债。玛薇卡活过了战争，女皇需要的最后一枚神之心也留在了纳塔。',
    'Seven days in the fire': '火中七日', 'Mavuika lets the Traveler carry her Gnosis through the barrier. Its fire consumes the corrupted tree. Nahida searches the remains and finds no trace of the piece.': '玛薇卡让旅行者带着她的神之心穿过屏障。它的火焰烧尽了被污染的树。纳西妲翻遍残骸，也没找到那枚神之心的踪迹。',
    'What six pieces can do': '六枚神之心能做什么', 'Anastasya can amplify her Cryo power enough to halt the Hallowing. The cost is her own life. The assembly’s vote passes, but only because she secretly ordered Pulcinella to rig it. The one piece that could finish the weapon is still missing.': '安娜丝塔夏可以把冰元素之力放大到足以挡住圣土蔓延，代价是她自己的命。评议会的表决通过了，但那是因为她暗中命令“公鸡”做了手脚。能让武器完工的最后一枚，仍然下落不明。',
    'A body remembers': '身体还记得', 'The Traveler recognizes part of the beast as the Pyro Gnosis. When all seven pieces meet, a prism reveals the memory the Third Descender left for Anastasya. Together they free a second Anastasya, hidden under the palace by the man who loved her. In the last battle she puts all seven into one shot at heaven, and they shatter.': '旅行者认出，巨兽身上有一部分就是火神之心。七枚碎片聚齐后，一枚棱镜显现出第三降临者留给安娜丝塔夏的记忆。他们一起救出了另一个安娜丝塔夏，是爱她的那个人把她藏在宫殿下面的。最后一战，她把七枚神之心全部注入射向天空的一击，它们随之碎裂。',
    'Anemo leaves by force': '风神之心，硬抢', 'Venti has just given Dvalin the freedom to choose his own path when Signora traps the bard’s feet in ice. She gets the first of the six foreign pieces before the Traveler even knows what to call it.': '温迪刚让特瓦林自由选择今后的路，“女士”就用冰冻住了这位吟游诗人的双脚。六枚外国神之心里的第一枚到手时，旅行者还不知道那东西叫什么。',
    'The clause Zhongli kept secret': '钟离没说出口的条款', 'The price of the Geo Gnosis includes a contingency. If Anastasya dies opposing the Heavenly Principles, her nation will work with Liyue to put the collection in Morax’s hands. It never comes to that. Zhongli still keeps his word and lends her his power in the last battle.': '岩神之心的价码里有一条后备条款：如果安娜丝塔夏在对抗天理时死去，她的国家会与璃月合作，把集齐的神之心交到摩拉克斯手里。最后没有走到这一步。钟离仍然守约，在最后一战中借给她力量。',
    'The longest route': '最长的路', 'Ei leaves her Gnosis with Yae Miko. Yae gives it to Scaramouche to save the Traveler. He uses it to become a god. Nahida takes it back and makes Dottore destroy his other segments in exchange for it.': '影把神之心留给八重神子。八重神子为了救旅行者，把它给了“散兵”。“散兵”用它成神。纳西妲又把它夺回来，并要“博士”销毁自己的其他切片来换。',
    'Knowledge for knowledge': '用知识换知识', 'The Akasha once relied on this Gnosis. With the network about to close, Nahida can afford to trade it for answers. The Fatui’s list of outsiders includes the Traveler and leaves out their sibling.': '虚空系统曾经靠这枚神之心运行。既然它即将关闭，纳西妲就可以拿神之心去换答案。在愚人众的外来者名单上，有旅行者，却没有另一位双子。',
    'The piece Furina never had': '芙宁娜从未拥有的那一枚', 'Arlecchino approaches Furina expecting to find a Gnosis. It passes instead from Focalors to Neuvillette, who gives it to Arlecchino after Skirk identifies what the little object is made of.': '阿蕾奇诺接近芙宁娜，以为能找到神之心。它其实由芙卡洛斯传给了那维莱特。丝柯克说出这个小东西是用什么做的之后，那维莱特把它交给了阿蕾奇诺。',
    'The piece inside the beast': '巨兽体内的那一枚', 'Burning Irminsul frees a remnant of the Third Descender. The Gnosis gives it a body that the Tsaritsa sees as a beast. Only after she has killed it does the Traveler see the missing piece for what it is.': '世界树燃烧时，放出了第三降临者的一缕残余。神之心给了它一副身体，在女皇眼里那是一头巨兽。直到她把它杀死，旅行者才认出那枚失踪的神之心。',
    'The piece that stayed home': '留在家里的那一枚', 'The Tsaritsa can channel the other Gnoses through her own element. She has already tested the limits of this power against Life and Death. It can buy Snezhnaya a little more time.': '女皇能用自己的元素引导其他神之心的力量。她已经在与生之执政和死之执政的对抗中，试过这份力量的极限。它能为至冬多争取一点时间。',
    'Raiden Shogun': '雷电将军', 'Neuvillette': '那维莱特', 'Anastasya': '安娜丝塔夏', 'Signora': '“女士”', 'Dottore': '“博士”', 'Arlecchino': '阿蕾奇诺', 'Traveler': '旅行者'
  };
  var nations = { Mondstadt: '蒙德', Liyue: '璃月', Inazuma: '稻妻', Sumeru: '须弥', Fontaine: '枫丹', Natlan: '纳塔', 'Nod-Krai': '挪德卡莱', Snezhnaya: '至冬', "Khaenri'ah": '坎瑞亚' };
  words['Only The whole world'] = '只看全世界';
  Object.keys(nations).forEach(function (n) {
    words['Only ' + n] = '只看' + nations[n];
    words[n + ' / {a}'] = nations[n] + ' / {a}';
    words[n + ', # stories'] = nations[n] + '，# 个故事';
  });
  // The list of sources holds one link or many, so there is one sentence for each length.
  for (var n = 1, from = '', to = ''; n <= 24; n++) {
    from += (n > 1 ? ', ' : '') + '<' + n + '>'; to += (n > 1 ? '、' : '') + '<' + n + '>';
    words['Written in my own words after reading ' + (n > 1 ? 'these pages' : 'this page') + ' of the Genshin Impact Wiki: ' + from + '.'] = '读过 Genshin Impact Wiki 的' + (n > 1 ? '这些页面' : '这个页面') + '后，我用自己的话写成：' + to + '。';
  }
  // The speakers without a portrait, one to eight names in a row.
  for (n = 1, from = ''; n <= 8; n++) { from += (n > 1 ? ' · ' : '') + '<' + n + '>'; words['Voices ' + from] = '其他说话的角色 ' + from.replace(/ · /g, '、'); }
  zhWords(words);
})();
