---
layout: post
title: "读我自己的苹果照片图库"
series: exports
description: >-
  我的 iCloud 图库有 527.7 GB、25,515 张照片。我用 CLIP 给每一张算了嵌入，画出 234,273 英里的旅程、走错的相机时钟，还有苹果藏起来的 AI 分数。
image: /assets/social/reading-my-own-apple-photos-library.png
date: 2026-12-01 15:00:00 -0500
tags: [photography, machine-learning, maps, privacy]
words: [photos]
excerpt: >-
  我打开了 Mac 上苹果照片图库里那个 1.25 GB 的 SQLite 目录库，又用 CLIP ViT-B/32 给全部 25,515 张照片算了嵌入。这份 527.7 GB 的档案有 99.998% 只存在 iCloud 上，可光靠本地的数据库和缩略图，就能看出 14 个视觉世界、234,273 英里的旅程、1,848 张“穿越时间”的索尼照片和 21 项隐藏的 AI 分数。
styles:
  - /assets/css/photos.css
scripts:
  - /assets/js/photos.js
---

*2027 年 1 月 1 日更新。* 比起 12 月 1 日的快照，图库净增了 531 张照片和 9 段视频。地图上多了爱达荷州和蒙大拿州，足迹已有 42 个州和华盛顿特区。变化最大的是我的 Mac。原件文件夹从 1,005 个文件减到只剩 4 个，靠缩略图却仍然能把每张照片都画出来。

读 [Google]({{ site.baseurl }}/zh{% post_url 2026-11-24-reading-my-own-google-export %}) 和[麦当劳]({{ site.baseurl }}/zh{% post_url 2026-11-25-reading-my-own-mcdonalds-export %})的数据，都得先提交隐私申请。苹果照片不用。整本账就放在 `~/Pictures/Photos Library.photoslibrary` 里，只隔着 macOS 的一次“完全磁盘访问权限”确认。我给 1.25 GB 的 `Photos.sqlite` 目录库做了一份只读的 APFS 克隆，打开后的第一个意外是，图库几乎不在我的笔记本上。27,716 个有效的个人项目（25,515 张照片和 2,201 个视频）有 527.68 GB 原件，都在 iCloud；磁盘上的 `originals/` 只有 0.012 GB，一共 4 个文件，完整的视频一个也没有。<span data-hunt="camera"></span>

虽然按字节算，99.998% 的原件都移到了 iCloud，苹果还是在 SSD 上留了 15.53 GB 的本地结构：54,654 张缓存缩略图（每张照片都有）、5.09 GB 的聚焦搜索索引、487 万行同步历史、128 万个设备端打的 Vision 标签，以及每张图 21 项隐藏的机器学习质量分。既然每张有效照片都有本地缩略图，我就在 Apple 芯片上用 `openai/clip-vit-base-patch32` 跑完了全部 25,515 张，把整个图库放进一张可以交互的视觉地图。

下面每张图都在你的浏览器里运行，读的是从这份本地克隆生成的紧凑静态文件，没有做任何抽样。文件名、UUID、`ZPERSON` 里的人名、OCR 文字和街道地址从没离开过我的电脑。放出来的数据也很粗：地点对齐到 0.25° 的网格（一格最宽约 17 英里），日期只到月份，照片只有 40 像素的缩略图。截图、文档和室内人像聚类里的照片，以及检测到人脸、人物或特写的画面，都压成了 4×4 的马赛克。不过，太小或侧过去的脸，检测器可能会漏掉。

## 云端与磁盘 {#cloud-versus-disk}

<figure class="fig wide ph" id="ph-storage" data-ph="storage" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 350px">
  <div class="ph-body"></div>
  <figcaption>上面是方块化的矩形树图，下面是云端与 SSD 对比的冰山水线，覆盖全部 27,716 个有效的个人项目。在“iCloud 字节”“项目数”和“这台 Mac”之间切换，看 4K 视频和照片数量怎样此消彼长，也可以打开“隐藏开销”。</figcaption>
</figure>

数个数还是称字节，看到的是两份完全不同的档案。从<a class="act" href="#ph-storage" data-do="mode-count">项目数</a>切到 <a class="act" href="#ph-storage" data-do="mode-bytes">iCloud 字节</a>：视频只占图库的 7.9%（2,201 段，共 23.93 小时），却吃掉了 76.6% 的原件存储（404.09 GB）。光是 iPhone 的两种 4K 60fps HEVC 视频，也就是 907 段竖拍和 680 段横拍，就占去这半个 TB 的 62.7%，数量却不到全部项目的百分之六。

选择<a class="act" href="#ph-storage" data-do="mode-local">这台 Mac</a>，把水线上那薄薄的 0.002% 放大来看。本地的 `.photoslibrary` 包有 15.54 GB，其中 99.9% 是缓存和索引：`resources/` 占 8.06 GB，`database/search/` 占 5.09 GB，`Photos.sqlite` 占 1.25 GB，真正的原件只剩 0.012 GB。再打开<a class="act" href="#ph-storage" data-do="toggle-overhead">隐藏开销</a>，底下还藏着三个吃空间的地方：1,579 张实况照片悄悄带着 6.12 GB 的配套视频；2,043 个项目属于重复组，共 6.29 GB；我本地的 Luminar 目录里还有 59.5 GB 导出的索尼和佳能 JPEG，放在苹果“照片”之外，而进过“照片”的 RAW 文件只有 42 个。

## 嵌入空间 {#the-embedding-space}

<figure class="fig wide ph" id="ph-embedding" data-ph="embedding" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 550px">
  <div class="ph-body"></div>
  <figcaption>可交互的 3D/2D WebGL2 照片星系，用 CLIP ViT-B/32 嵌入全部 25,515 张照片，图像来自两级 WebP 图块金字塔。3D 星系、2D 地图、色彩球、时间螺旋和 200×128 照片墙之间，由 GPU 平滑变形切换。拖动可以旋转或平移，<span class="only-hover">滚轮</span><span class="only-touch">双指缩放</span>可以飞进去。你可以启动 3D 导览，用文字做零样本 CLIP 搜索，或者<span class="only-hover">悬停并点击</span><span class="only-touch">点</span>任意一张照片，找到它在 512 维空间里最近的四个视觉孪生，它们都拍于不同的日子。</figcaption>
</figure>

在 Apple 芯片上，`openai/clip-vit-base-patch32` 跑完全部 25,515 张缩略图用了 60 秒，得到一批 512 维的视觉向量。它看不到 EXIF、相机型号和时间戳。把这些向量升到 3D 星系里，八年的生活就被一条深沟分成了东西两半。拖动可以旋转，也可以直接飞进点云，更清晰的缩略图会按需载入。按<a class="act" href="#ph-embedding" data-do="fly-tour">飞行导览</a>，镜头会带你飞过六个视觉世界。点任意一张照片（或者试试<a class="act" href="#ph-embedding" data-do="random-twin">随机孪生</a>），它会射出四条发光的细线，连到 512 维空间里最近的四位“灵魂伴侣”，都是在别的日子拍的。你可以这样跨着年份一直跳下去。整个图库还能在 GPU 上实时变成<a class="act" href="#ph-embedding" data-do="mode-sphere">色彩球</a>、绕八圈的<a class="act" href="#ph-embedding" data-do="mode-helix">时间螺旋</a>，或者互不重叠的<a class="act" href="#ph-embedding" data-do="toggle-mosaic">照片墙</a>。把着色换成<a class="act" href="#ph-embedding" data-do="lens-time">时间</a>，就能看到同一类题材里混着不同的年代。

像素空间里最清楚的分界线跟时间无关，是硬件。切到<a class="act" href="#ph-embedding" data-do="lens-gear">相机</a>：在 CLIP 空间里（降到 50 维，在 6,000 张照片的样本上测量），专用相机照片最近的五个视觉邻居有 95.4% 也来自专用相机，iPhone 照片的邻居有 94.9% 也来自 iPhone。西边多是索尼、佳能和无人机拍的荒野，有沙漠、高山和海岸，历史拱门则在靠近中间的地方自成一小片。最东边是 iPhone 记下的日常，在余弦空间里散得更开，比西边宽 21.4%（`0.308` 对 `0.253`）。

切到<a class="act" href="#ph-embedding" data-do="lens-aes">美学</a>，同样的东西分界又亮成一幅干净的冷热渐变：西边的<a class="act" href="#ph-embedding" data-do="cluster-overlooks">观景台</a>（`0.603`）和沙漠与峡谷（`0.586`）泛着金光，东边的<a class="act" href="#ph-embedding" data-do="cluster-screenshots">截图与文档</a>沉到 `0.215`。CLIP 把图像和文字放在同一个空间里，所以搜索栏的每个按钮都会在全部 25,515 个向量上实时打一束零样本的聚光灯。试试<a class="act" href="#ph-embedding" data-do="probe-milkyway">银河与星空</a>、<a class="act" href="#ph-embedding" data-do="probe-desert">沙漠与峡谷</a>、<a class="act" href="#ph-embedding" data-do="probe-basketball">篮球</a>，或者按<a class="act" href="#ph-embedding" data-do="replay">重播</a>，看八年的照片按时间顺序像雨一样落下。

## 色彩与时间 {#color-and-time}

<figure class="fig wide ph" id="ph-timeline" data-ph="timeline" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 370px">
  <div class="ph-body"></div>
  <figcaption>上：96 个月的相机堆叠流图（<span class="only-hover">悬停，或拖动</span><span class="only-touch">点一下，或拖动</span>选一段时间，算出总数）。下：由 25,515 帧连成的电影色彩条形码，也可以切换成 Manovich 的 Phototrails 360° 色轮，按色相 × 饱和度的极坐标排列。</figcaption>
</figure>

96 个月的拍摄流图下面，是全部 25,515 张缩略图连成的狭缝扫描，从左到右按时间排，从上到下按亮度排。跳到<a class="act" href="#ph-timeline" data-do="month-2019-08">2019 年 8 月</a>，能看到挪威冰川的石板蓝；跳到<a class="act" href="#ph-timeline" data-do="month-2020-08">2020 年 8 月</a>，是中国西部沙漠的赭色。再切到 Phototrails 极坐标色轮，比较<a class="act" href="#ph-timeline" data-do="view-wheel-ded">专用相机</a>和 <a class="act" href="#ph-timeline" data-do="view-wheel-iph">iPhone</a>：全画幅和无人机照片的饱和度向外开得更远（`0.308` 对 `0.255`，鲜艳 21%），天空的色调也更丰富，截图则在中心缩成一团灰。

流图上最高的那座峰，让我找到了第一个走错的时钟。2024 年 2 月看起来是我最忙的一个月，有 1,873 项，其中 1,644 项来自索尼 A7 IV，可那个月我的 iPhone 一直待在纽约。CLIP 和苹果 Vision 却都把这 1,644 张索尼照片稳稳归进了 `Deserts`、`Alpine Peaks` 和 `Wilderness`。把快门日期（`ZDATECREATED`）和 iCloud 导入时间（`ZADDEDDATE`）一对，谜就解开了：这 1,644 张全是 2024 年 1 月 6–18 日我在智利旅行时导入的，而快门日期写的却是 2 月 6–15 日，比导入还晚 31 天。按<a class="act" href="#ph-timeline" data-do="span-chile-bug">倒回 1,848 张穿越照片</a>，看索尼 A7 IV 时钟快了 31 天的四批照片滑回真正的月份，2024 年 1 月的巴塔哥尼亚也随之升到 2,166 项。

## 我去过哪里 {#where-i-went}

<figure class="fig wide ph" id="ph-atlas" data-ph="atlas" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 540px">
  <div class="ph-body"></div>
  <figcaption>Natural Earth 1:50m 的 Web 墨卡托地图，可以切换成深色的 3D 地球。图上画出全部 17,151 个有定位的照片和视频，分布在 8 个国家（另加香港特别行政区）、美国 42 个州和华盛顿特区。颜色表示拍摄月份，从 2019 年的靛蓝到 2026 年的玫红，飞行弧线是真实的大圆航线。<span class="only-hover">拖动</span><span class="only-touch">横向拖动或双指拖动</span>可以平移，<span class="only-hover">滚轮</span><span class="only-touch">双指捏合</span>可以缩放。你可以只看某一年，跳到某个地区，或者<span class="only-hover">悬停并点击</span><span class="only-touch">点</span>任意一个点看缩略图。这些点随机散布在 0.25° 的网格里，没有一个标的是确切位置。</figcaption>
</figure>

把 iPhone 的定位按时间连起来，只算超过 50 英里的跳跃，大圆距离共 234,273 英里，相当于到月球距离的 98.1%。纬度跨了 114.75 度，从<a class="act" href="#ph-atlas" data-do="hub-patagonia">百内国家公园南边的纳塔莱斯港（51.73°S）</a>，一直到<a class="act" href="#ph-atlas" data-do="hub-norway">挪威西部的峡湾（63.02°N）</a>。全部 17,151 个有定位的项目都实时画在图上，按拍摄月份上色，八年的旅行就成了一个按时间讲下来的故事。切到 <a class="act" href="#ph-atlas" data-do="mode-globe">3D 地球</a>，可以在球面上看跨越极地的飞行弧线；按<a class="act" href="#ph-atlas" data-do="play-trip">重播 2019–26</a>，可以看行程一年年展开。

从冷色读到暖色，整段旅程一眼就看完了：2019 年夏天，<a class="act" href="#ph-atlas" data-do="hub-tanzania">坦桑尼亚</a>和挪威泛着靛蓝；2020 到 2021 年，漠河（12 月的北纬 53 度）和<a class="act" href="#ph-atlas" data-do="hub-tibet">藏东</a>用青色和蓝绿色穿过中国；2024 年 1 月，阿塔卡马和巴塔哥尼亚沿着智利的脊梁燃起金色；横穿美国的自驾从翠绿渐渐亮成玫红，经过<a class="act" href="#ph-atlas" data-do="hub-badlands">南达科他的恶地</a>、塞多纳、太浩湖，还有加拿大。

打开 <a class="act" href="#ph-atlas" data-do="toggle-blindspot">GPS 盲区</a>，看看苹果自带的“地点”地图上少了什么：38.1% 的图库（10,565 项）完全没有坐标。专用相机照片更是有 98.4% 没有：索尼、佳能、尼康和无人机的 7,526 张里有 7,404 张（不算无人机的 7,386 张里，只有一张有）。

## 镜头与光 {#lenses-and-light}

<figure class="fig wide ph" id="ph-optics" data-ph="optics" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 340px">
  <div class="ph-body"></div>
  <figcaption>左：可交互的光学台，画出真实的 35mm 等效视角光锥、实时的 9 片光圈叶片和各焦距的照片数。右：全部 23,475 次曝光，画在连续的 log₂ 快门 × 光圈 KDE 等高线和等 EV 斜线上（从 EV +15 的“阳光 16”到 EV −3 的银河）。<span class="only-hover">悬停</span><span class="only-touch">点</span>任一面板，镜头和光圈会跟着动。</figcaption>
</figure>

在左边的焦距梳上移动，看光锥从 114° 的超广角收窄到 28° 的人像镜头。iPhone 堆在几个固定焦距上，最多的是 <a class="act" href="#ph-optics" data-do="focal-24">24 mm</a>（6,278 张，大多出自 iPhone 15 Pro Max 的主摄，这颗镜头算上各种裁切一共拍了 8,417 张）和 26 mm（3,607 张）。索尼和佳能的变焦镜头分布得很平滑，有 `FE 24–70mm f/2.8 GM`（4,793）、`FE 35mm f/1.4 GM`（546）和佳能 L 镜头，集中在手机很少出现的 <a class="act" href="#ph-optics" data-do="focal-70">70 mm</a> 和 <a class="act" href="#ph-optics" data-do="focal-85">85 mm</a>。

右边的等 EV 曝光图，一眼就能把手机镜头和机械镜头分开。筛选 <a class="act" href="#ph-optics" data-do="exp-iphone15">iPhone 15 Pro Max</a>，整片点云立刻塌成四条极细的横线，锁在 `f/1.78`、`f/1.9`（自拍镜头）、`f/2.2` 和 `f/2.8`。换成<a class="act" href="#ph-optics" data-do="exp-sony">索尼微单</a>或<a class="act" href="#ph-optics" data-do="exp-canon">佳能单反</a>，点云又沿着日光带从 `f/1.4` 铺到 `f/16`。再筛选<a class="act" href="#ph-optics" data-do="exp-astro">长曝光（≥1 秒）</a>，亮起来的有 471 张，其中 232 张来自专用相机，163 张曝光了十秒或更久，银河照片落在 `EV −3` 线附近。导入延迟也分得一样清楚：iPhone 照片到 iCloud 的中位时间是 0.3 秒；索尼照片要经过 Imaging Edge 和隔空投送，中位数是 6.7 小时，还有将近三分之一在拍摄 30 天之后才到。

## 走错的时钟 {#broken-clocks}

<figure class="fig wide ph" id="ph-clocks" data-ph="clocks" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 380px">
  <div class="ph-body"></div>
  <figcaption>全部 25,515 张照片，按月份和当地钟面时间画在全年的日出日落曲线上。点在每个月内随机散开，因为确切日期没有公布。可以高亮长曝光或深夜截图，也可以打开“3 个时区错误”看修正时钟的动画，或者切到“太阳高度”，把 15,277 张有定位的照片按真实的太阳高度画出来。</figcaption>
</figure>

把全部 25,515 个时间戳画在全年的日出日落曲线上，正常醒着的时间和忘了调的相机菜单立刻就分开了。iPhone 照片贴着明亮的白天（下午 3 点最多，午夜到凌晨 5 点只有 4.2%）；截图一直漂到深夜（晚上 11 点最多，正好挨着我的[多邻国连续打卡]({{ site.baseurl }}/zh{% post_url 2026-11-09-reading-my-own-duolingo-export %})）；<a class="act" href="#ph-clocks" data-do="view-astro">≥1 秒的长曝光</a>大多在天黑以后，白天也有一小群，是三脚架上拍的，还有些是时钟走错了的。

可是，有 <a class="act" href="#ph-clocks" data-do="toggle-drift">360 个深红色的亮点</a>直直穿过凌晨 0–5 点的黑暗。它们是专用相机用 `ISO ≤ 200`、快门 `≤ 1/250s` 拍的，明明是刺眼的午后阳光，时间戳却写着凌晨 2 点。打开 <a class="act" href="#ph-clocks" data-do="case-fall2023">2023 年 9–10 月（+12 小时）</a>和 <a class="act" href="#ph-clocks" data-do="case-aug2020">2020 年 8 月（−15 小时）</a>，点“修正时钟”，看这些跨过太平洋后忘了调的索尼时钟滑回白天。第三个错出在苹果自己身上：<a class="act" href="#ph-clocks" data-do="case-tibet2021">2021 年 3 月在藏东</a>，62 张大疆 Mavic Air 2 航拍摄于云南和西藏境内（UTC+8），却被苹果的边界多边形划到另一边，归进 `Asia/Kolkata`（UTC+5:30），每个时间戳都往回拨了两个半小时。

切到<a class="act" href="#ph-clocks" data-do="view-solar">太阳高度</a>，就能根据 GPS 和 UTC 算出 15,277 张有定位的照片拍摄时真实的太阳高度。苹果的美学模型画出了一条教科书式的摄影光线曲线：夜里（`<−12°`）是 `0.373`，经过蓝调时刻（`0.460`）和黄金时刻（`0.484`）往上爬，在 6–20° 的低角度阳光下最高（`0.489`），到正午的强光下又回落到 `0.472`。

## 苹果看到了什么 {#what-apple-sees}

<figure class="fig wide ph" id="ph-vision" data-ph="vision" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 390px">
  <div class="ph-body"></div>
  <figcaption>双极星座图：苹果设备端 Vision 标签里最偏向某一类相机的 28 个（手机上显示 12 个），横向位置是偏向倍数的 log₂，大小是照片数的平方根。切到“全部标签”，可以看每个达标的 Vision 标签偏向哪类相机、美学分多少；也可以打开 100 格的图库普查华夫图。</figcaption>
</figure>

我把苹果设备端 `PFSceneTaxonomy` 的 1,278,320 行全部解码，结果和 CLIP 单看像素发现的一样。左极是专用相机的世界，那里的标签出现率远高于 iPhone：<a class="act" href="#ph-vision" data-do="tag-milkyway">银河是 161.5 倍</a>（152 对 1；按每张照片的比率算，每个计数都加 1，免得接近零的标签倍数爆表），`Constellation`（星座）是 116.8 倍，`Erg`（沙海）是 39.1 倍，`Medieval Architecture`（中世纪建筑）是 16.2 倍，`Mountain`（山）是 7.5 倍。右边的 iPhone 极是日常琐事和随手记录，反过来比：<a class="act" href="#ph-vision" data-do="tag-selfie">自拍是 68.4 倍</a>（432 对 2），`Airline`（航空公司）是 66.8 倍，<a class="act" href="#ph-vision" data-do="tag-basketball">篮球是 51.6 倍</a>，`Document`（文档）是 36.6 倍，`Handwriting`（手写字）是 33.8 倍，`Lunch`（午餐）是 26.4 倍。

打开<a class="act" href="#ph-vision" data-do="view-census">人脸、宠物、OCR 与贴纸</a>，看 100 格的普查华夫图。这个图库安静得出奇：75.9% 的照片（19,368 张）里一张人脸都没有。苹果总共记下 24,999 次人脸检测，另外还有 88 只狗和 51 只猫。检测到的人脸有 15.3% 在笑，5.8% 在眨眼。实况文本从 6,563 个项目（23.7%）里读出了文字，苹果还把 12,193 个（44.0%）标成可以抠出来的贴纸。

## 隐藏的 AI 分数 {#hidden-ai-scores}

<figure class="fig wide ph" id="ph-ai" data-ph="ai" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 370px">
  <div class="ph-body"></div>
  <figcaption>视图一：重叠的苹果美学分山脊线，配一张 7 轴相机子模型的实时雷达图，以 iPhone 15 Pro Max 为参照。视图二：人的分享率和编辑率两条交叉曲线，旁边把全部 25,515 张照片画在 CLIP ViT-B/32 对苹果 AI 的平面上（r = 0.64）。视图三：可拖动的 3D 雕塑，三个轴是美学、精选和地标，同样画出全部 25,515 张照片。</figcaption>
</figure>

在 `ZCOMPUTEDASSETATTRIBUTES` 里，苹果用 21 个视觉子模型给每张照片打分，应用里却一个数字都没显示。在山脊线图上选<a class="act" href="#ph-ai" data-do="ai-sony">索尼微单</a>：尼康（`0.633`）、索尼（`0.581`）、大疆无人机（`0.579`，壁纸分最高，`0.597`）和佳能（`0.576`，虚化分是索尼的三倍）的平均分，都明显落在我三台主力 iPhone 的右边（`iPhone 15 Pro Max` 平均 `0.457`，构图、光线和虚化都是负分），截图则堆在 `0.092`。

切到<a class="act" href="#ph-ai" data-do="ai-crossing">人的曲线与 CLIP r=0.64</a>。沿着苹果美学分的十个分段看过去，我的两种习惯正好交叉：分享率涨到三倍（从 `0.2–0.3` 的 12.1% 到 `0.8–0.9` 的 36.8%，三张 `≥0.90` 的照片更是 100%，每张分享过 7 到 9 次），应用内编辑率却降到七分之一（从 7.3% 到 1.0%）。旁边是一个只用两句话做的零样本 `CLIP ViT-B/32` 美学探针。在全部 25,515 张照片上，它和苹果自家的神经网络评委打分相近，皮尔逊 r = 0.636（斯皮尔曼 ρ = 0.621）。尽管如此，整份档案里仍有 68.6%（19,020 项）的 `ZVIEWCOUNT = 0`，在“照片”里一次都没打开过。

打开 <a class="act" href="#ph-ai" data-do="ai-cliff">3D 地标分 = −1 悬崖</a>，看苹果的精选在哪里失灵。`ZICONICSCORE`（地标分）要靠 GPS 坐标去匹配已知地标，所以我那 7,404 张没有 GPS 的专用相机照片，没有一张拿到分数，全都平平地贴在深红色的 `Iconic = −1.0` 墙上。<a class="act" href="#ph-ai" data-do="ai-top3">三张 ≥0.90 的杰作</a>（一张佳能照片和两张编辑后导出的图，都没有 GPS）也落在那里，而 10,812 张有定位的 iPhone 照片浮在它们上方。再转到八年里我点过的<a class="act" href="#ph-ai" data-do="ai-favorites">四张个人收藏</a>（都来自我的 iPhone，日期是 2026 年 6 月的同一天）：苹果给它们的美学分平平，在 `0.352` 到 `0.440` 之间，随后却推翻自己的模型，照着那颗爱心，把四张都钉在 `Curation = 0.75`（精选分）的架子上。

把 `Photos.sqlite` 和一张 25,515 张照片的 CLIP 地图放在一起读，iCloud 照片就从一卷按时间排的胶卷，变成了两份并行的档案：一份是移到远方服务器上的半个 TB，装着 4K 视频和全画幅风光；另一份是它留在本地的影子，一个 15.54 GB 的索引。这个索引能以 95% 的纯度分开我的相机，偏爱黄金时刻，抓得到每个忘了调的时钟，也知道我的图库有三分之二从没打开过。

## 完整数据与附录 {#full-data--appendix}

<section class="ph-appendix" id="ph-appendix"></section>

<details class="ph-methods" markdown="1">
<summary>数据、CLIP 与 WebGL2 流水线、隐私防火墙和方法</summary>

数据来自 `~/Pictures/Photos Library.photoslibrary/database/Photos.sqlite` 的只读 APFS 克隆（1.25 GB，快照日期 2027 年 1 月 1 日），另外用到 macOS 的 `PFSceneTaxonomyData_99.bz2` / `scenetaxonomy.loctable`、本地 `.photoslibrary` 的磁盘占用实测、对 `Luminar AI`、`Luminar Neo` 和 `Luminar 4` 目录的只读 SQLite 计数，以及本地缓存的派生 JPEG（`resources/derivatives/*_1_105_c.jpeg`）。

`_tools/photos-demo/run_embeddings.py` 在本地 Apple 芯片的 MPS 上，用 `openai/clip-vit-base-patch32` 给全部 `25,515` 张有效的个人照片算嵌入（512 维，L2 归一化），降到 50 个 PCA 维度（保留 63.9% 的方差），在 512 维空间里跑 MiniBatchKMeans（`k = 14`），用 Barnes-Hut t-SNE（`perplexity = 42`）投影到 2D，再算 8 个零样本 CLIP 文本余弦探针和一条由两句话定义的 CLIP 美学轴，最后在 50 维 PCA 余弦空间里测 5-NN 视觉纯度（专用相机 `95.4%`，iPhone `94.9%`）。

`_tools/photos-demo/build_tiles.py` 把全部 `25,515` 张照片按 t-SNE 坐标的 2D Morton Z 序曲线排序，用 0.10 秒算出一个互不重叠的 `200×128` KD 划分拼图网格，再编码成两级 WebP 纹理。第 0 级是 `4` 张大图，每张有 `128×64` 个 `16×16` 的小图，共 `0.74 MB`，载入同一个 WebGL2 `TEXTURE_2D_ARRAY`，一次绘制调用就能画出全貌。第 1 级是 `25` 个空间 Morton 图块，每块有 `32×32` 个 `40×40` 的小图，共 `3.53 MB`，只在放大或查看照片时才载入一个 16 槽的 WebGL2 LRU 缓存。Morton 索引只靠移位就能换算（`sheet = i >> 13`，`tile = i >> 10`），着色器里一个字节的查找表都不用。截图、“截图与文档”和“室内聚会、特写与自拍”两个聚类，以及检测到人脸或带有人物、人像、人群或特写标签的缩略图（共 `16,148` 张），在两级里都存成 `4×4` 的马赛克。

`_tools/photos-demo/build_data.py` 在写文件之前先过一道元数据隐私防火墙。它写出 [`overview.json`]({{ '/assets/data/photos/overview.json' | relative_url }})（`209 KB`）；[`atlas25k.bin`]({{ '/assets/data/photos/atlas25k.bin' | relative_url }})（`847.2 KB`，`34 字节` × `25,515` 张照片）；[`latent3d.bin`]({{ '/assets/data/photos/latent3d.bin' | relative_url }})（`299.0 KB`，`12 字节` × `25,515` 张照片，存着正交的 3D CLIP 深度，以及 `_tools/photos-demo/build_latent3d.py` 算出的四个精确的、不同日子的 512 维视觉孪生）；还有 [`geo16k.bin`]({{ '/assets/data/photos/geo16k.bin' | relative_url }})（`234.5 KB`，`14 字节` × `17,151` 个有定位的项目，对齐到 0.25° 网格的中心，带拍摄月份和地点编号）。配套的是一张静态矢量底图，由 Natural Earth 1:50m 和美国各州组成（[`world_geo.json`]({{ '/assets/data/photos/world_geo.json' | relative_url }})，`127 KB`，由 `_tools/photos-demo/build_world_geo.py` 生成）。`ZPERSON` 人名、相簿和回忆的私人标题、项目描述、OCR 文字、原始文件名、UUID 和街道地址从不进入 git。地点汇总表里，大波士顿的各个郊区、纽约/新泽西、费城、圣巴巴拉、洛杉矶、旧金山湾区和广东的标签都并进了粗略的都会区。所有文件里的日期只到月份，同一个月内的记录顺序打乱过，用来摆点的“一年中的第几天”是月内随机的；旅行路段的距离取整到 10 英里，不在汇总地点内的端点也对齐到同一个 0.25° 网格。

**有效的个人项目**的筛选条件是 `ZTRASHEDSTATE = 0` 且 `ZBUNDLESCOPE = 0`（`27,716` 项：`25,515` 张照片和 `2,201` 个视频），不含 `1,385` 个共享相簿项目、`67` 个信息/联合内容项目、其他范围的 `401` 个项目和 `17` 个已删除项目（总共 `29,586` 行）。存储用十进制的 GB（`10⁹` 字节）。**大圆英里数**（`234,273 mi`）是 2019–2026 年 iPhone 相机 GPS 按时间相连、`>50 mi` 的路段之和，已去掉 11 次 `>650 mph` 的不可能跳跃。**Vision 标签倍数**比较的是专用相机照片和 iPhone 照片里带某个标签的比例，每个计数都加 1。每个指标、图块清单和隐私断言都由 `_tools/photos-demo/verify.py` 检查，全部八张图和可展开的附录表格都在无头 Chrome 里按桌面和手机尺寸验证过。

</details>
