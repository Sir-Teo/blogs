---
layout: post
title: "读我自己的 Google 数据"
series: exports
tags: [google takeout, youtube, personal-data, privacy, data-visualization]
words: [google]
description: >-
  一份 Google Takeout 导出数据里有什么：比视频还多的广告、关掉时间轴也照样留下的登录地点，还有 28 天里的 212,345 次服务器请求。
image: /assets/social/reading-my-own-google-export.png
date: 2026-11-24 12:00:00 -0500
excerpt: >-
  我下载了 Google 为我的账号保存的数据，七个文件解压后有 41.1 MB。观看记录里混着 3,906 条 YouTube 广告，其中 3,189 条又被抄进了搜索记录。位置记录明明关着，Google 地图的 1,019 次后台登录还是勾出了我 270 天的行程。此外，四周里还有 212,345 次服务器请求。
styles:
  - /assets/css/google.css
scripts:
  - /assets/js/google.js
---

我用 Google Takeout 要来了 Google 为我的账号保存的数据。拿到的是三个 zip，解压后是七个文件，共 41.1 MB：YouTube 观看和搜索记录、一本 8.5 年的账号流水、一张 270 天的登录表、一份设备清单、时间轴设置，还有 28 天的原始服务器访问日志。

刚打开 YouTube 那部分，我原来的想象就被推翻了。`watch-history.html` 里有一半以上（7,270 行中的 3,906 行）根本不是我看过的视频，`search-history.html` 里有 86.7%（3,742 行中的 3,244 行）也不是我输入的搜索词，全是 Google Ads。同样的 3,189 次广告展示，Google 在两个文件里各记了一遍，是我那 496 次真正搜索的六倍还多。

下面每张图都在浏览器里运行，读的是同一个汇总文件，由导出数据生成。我的邮箱、手机号、IP 地址、账号 ID、生日和具体住在哪个郊区，都没有离开过我的电脑。

## 广告比视频多，直到 10 月 23 日 {#more-ads-than-videos-until-october-23}

<figure class="fig wide goog" id="goog-ads" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 380px">
<figcaption>2026 年 10 月和 11 月，每天的 YouTube 与 YouTube Music 自然播放（向上）和 Google Ads（向下）。最上面的细线是 18 个月里平均每个视频配几条广告，最下面可以拖动重放最后那 39 秒的广告连发。</figcaption>
</figure>

2026 年 3 月 3 日，我大约每看十个视频才碰到一条广告。那天 YouTube 弹出问卷，请我给最近的广告体验打分，我点了“好”。接下来的六个月，每个自然播放的视频配的广告从 0.10 条涨到 9 月的 3.76 条，10 月 11 日最多，<a class="act" href="#goog-ads" data-day="2026-10-11">一天就有 106 条</a>。将近五分之三的广告距上一条不到 60 秒，都是我用拇指划过信息流和 Shorts 时一张张闪过去的卡片。投得最多的是 AI 开发工具和软件：Google AI 和 Gemini（162）、Cursor（125）、Loom（92）、Bilt（66）、Grok Bot（41）。另有 58.8% 只留下代理商起的文件名，看不出在卖什么。3,906 次展示，我只点了七次，点击率 0.18%。

然后是断崖。<a class="act" href="#goog-ads" data-day="2026-10-19">10 月 19 日</a>，十六个月来一次都没有的 YouTube Music 突然出现，广告停了。四天后的晚上，`ChangeHistory.html` 显示我的 Google One 会员在美东时间 20:10 中断。点<a class="act" href="#goog-ads" data-day="2026-10-23" data-replay="1">重放 10 月 23 日 23:48</a>，看看这 3 小时 41 分钟的空档里漏进来什么：39 秒里连放六条广告，23:48:49 以一条 Liberty Mutual 保险的广告收尾。149 秒后，Google One 恢复了。之后 31 天，我播放了一千多次，Google 一条广告也没有记。从 10 月 19 日算起，我每天的自然播放从 4.3 次跳到 33.6 次。不过我从 2025 年 11 月起就是 Google One 会员，当时广告照放，所以光凭会员解释不了 10 月 19 日的断崖。

## 从英文到中文，再到我自己 {#from-english-to-chinese-and-then-to-myself}

<figure class="fig wide goog" id="goog-culture" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 330px">
<figcaption>左：1,076 个 YouTube 频道里我看得最多的 16 个，外圈的小点是抽样，代表 787 个只看过一次的频道。右：我在 YouTube Music 上听得最多的八首歌，画成黑胶唱片上的同心唱槽。唱臂可以移动，转盘转速是每分钟 33⅓ 转。</figcaption>
</figure>

2025 年我看 YouTube 基本是看英文，中文标题在观看记录里一直不到 10%。2026 年 2 月突然冒出一个小尖峰，是两分钟里刷过的 48 条日语 Shorts，全部来自同一个创作者（`mimi kiddy`）。到了 2026 年夏天，中文综艺、美食频道（`丹牛食`、`元气八眉菌`）和华语流行歌占了上风，9 月占到全部 YouTube 视频的 71.0%。再往后，我自己的频道以 <a class="act" href="#goog-culture" data-ch="0">179 次观看排到总榜第一</a>，其中 147 次发生在 11 月，是我在检查剪辑和上传。

视频和音乐，我的用法很不一样。YouTube 视频的播放里，91.8% 是不重复的视频，分布在 1,076 个频道上。其中 787 个频道（73.1%）我只看过一次，之后再没回去过。再看右边的转盘，<a class="act" href="#goog-culture" data-spin="1">让唱片转起来</a>：YouTube Music 有 25.2% 的播放是重听，视频那边只有 8.2%。听得最多的是 <a class="act" href="#goog-culture" data-song="0">It Was A Good Day</a>（17 次）和 <a class="act" href="#goog-culture" data-song="1">Out of Time</a>（14 次）。

## 一个 Google 账号里的五个时钟 {#five-clocks-inside-one-google-account}

<figure class="fig wide goog" id="goog-rhythm" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 430px">
<figcaption>可以拖动的 3D 昼夜螺旋，把 531 天、每天 24 小时里的 7,259 个点全部画了出来：YouTube 视频（蓝）、YouTube Music 曲目（青）和 Google Ads（琥珀）。拖动可以旋转，看看凌晨 4–5 点那条空空的睡眠走廊，也可以按时间顺序扫一遍。</figcaption>
</figure>

Takeout 的原始时间戳乍看就不对：夏天的每次播放都早了一小时，午夜的高峰跑到了 23 点。原因是 Google 导出时一个不起眼的 bug：Takeout 全年都按固定的 UTC-5（`EST`）打印时间，七月也不例外，夏天的钟点就往回退了一小时。点<a class="act" href="#goog-rhythm" data-raw="1">显示 EST 差 1 小时的 bug</a>，可以看到夏令时期间的点在 3D 里一起转过一小时，7,259 个点里大约有 5,800 个。也可以<a class="act" href="#goog-rhythm" data-sweep="1">扫过这 18 个月</a>，看金色的广告外壳一路膨胀到 9 月，又在 10 月 23 日戛然而止。

换算回真正的美东时间，螺旋里就露出一条空荡荡的走廊：整整 18 个月，凌晨 4 点和 5 点没有一次自然播放。这一个 Google 账号里，同时走着五个时钟。YouTube 视频和搜索的高峰都在午夜（317 次观看，占搜索的 18.1%）。YouTube Music 的高峰在早上 8 点和下午 4–5 点，下午通勤这两个小时就占了 35.0%。Android TV 从凌晨 1 点安静到早上 8 点，晚上 7 点最忙（1,049 次请求）。机器在后台发的请求则从不睡觉。

## 两分钟的预览怎样变成 39 个视频的漂流 {#how-a-two-minute-preview-becomes-a-39-video-drift}

<figure class="fig wide goog" id="goog-sessions" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 280px">
<figcaption>六段真实会话的弧线重放：同一话题里打转是蓝色，跳到别的话题和搜索是琥珀色。选一段会话，或者点“重放会话”，一跳一跳地跟过去。</figcaption>
</figure>

把间隔不超过 30 分钟的自然播放连起来，一共得到 854 段会话。将近四分之三（73.0%）一次搜索也没有，直接从推荐页开始，平均看 3.13 个视频。剩下 27.0% 带搜索，深度几乎翻倍，平均播放 6.07 次。Takeout 不给视频时长，但两次播放的间隔已经透露了各自的内容形式。YouTube 视频有 39.2% 的间隔不到 60 秒（中位数 101 秒，大多是 Shorts 和预览），YouTube Music 有 49.5% 的间隔集中在 2 到 5 分钟，正好一首歌的长度（中位数 178 秒）。

选<a class="act" href="#goog-sessions" data-xray="0" data-play="1">深夜 39 个视频的漂流</a>，重放 11 月 12 日深夜我掉进的兔子洞：从《Nathan For You》开始，拐进 NBA 片段和古典钢琴，滑到 The Weeknd 和 2Pac，又转去搜 PS6 和 GTA 6，109 分钟后停在一段拉塞尔·威斯布鲁克的采访上。再对比一下 2 月 27 日<a class="act" href="#goog-sessions" data-xray="2" data-play="1">两分钟刷过的 48 条 Shorts</a>，或者九分钟里<a class="act" href="#goog-sessions" data-xray="3" data-play="1">对我自己上传的视频连点 30 次</a>。

## 位置记录关着，登录表照样画出了我的一年 {#location-history-was-off-my-login-table-mapped-the-year-anyway}

<figure class="fig wide goog" id="goog-geo" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 430px">
<figcaption>可以拖动的 3D 旅行地球仪。位置记录是关着的，这些行程全靠 270 天里 Google 账号登录 IP 的地理定位还原出来。拖动可以转 360°，点“重放 270 天”看这一年慢慢展开。</figcaption>
</figure>

`Timeline/Settings.json` 写得很清楚：位置记录关闭（`historyEnabled: false`），时间轴关闭（`timelineEnabled: false`），保存过的记录已在 2024 年 5 月 5 日删除，我的手机报告 `hasSavedTimelineData: false`。

然后我打开了 `SubscriberInfo.html`。里面的安全登录表记着 2026 年 2 月 26 日到 11 月 23 日的 2,058 次登录，每次都有时间戳和 IP 定位，原始的城市和地区写法有 53 种（这里按都会区合并）。整张表里有 67.5%，也就是 1,390 次，是后台静默刷新令牌，我根本没有输过密码。光是 iOS 上的 Google 地图就产生了 1,019 次，100% 在后台，其次是 iOS 版 YouTube 的 261 次和 iOS 版 Chrome 的 61 次。

点<a class="act" href="#goog-geo" data-replay="1">重放 270 天</a>，或者把地球仪转到<a class="act" href="#goog-geo" data-hub="Black Hills">南达科他州的黑山</a>。这些登录大多悄无声息，却不靠 GPS 就勾出了我 2026 年的行程：旧金山、纽约、奥斯汀，6 月的檀香山，7 月的达拉斯，8 月的太浩湖，9 月在丹佛、怀俄明和南达科他绕了一圈，10 月的明尼阿波利斯，还有多伦多和洛杉矶。IP 定位还是有噪声：人在路上时，移动运营商的网关会把一些请求算到区域枢纽头上。绕过北极转到<a class="act" href="#goog-geo" data-hub="Guangdong">中国广东</a>，能看到三次 `Chrome on Linux` 的交互式登录，来自远程服务器。其中两次在 10 月 16 日，那时我的手机正在洛杉矶。

## 28 天里的 212,345 次服务器握手
{: id="212345-server-handshakes-in-28-days"}

<figure class="fig wide goog" id="goog-pings" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 430px">
<figcaption>可以拖动的 3D 等距“地震仪”，画出访问日志 28 天里的全部 672 个小时。拖动可以旋转，悬停在任意一根柱子上，看那一小时的明细。</figcaption>
</figure>

整份数据里最大的文件是一个 28 MB 的 CSV，只覆盖四周（10 月 27 日到 11 月 23 日），却有 212,345 次已认证的请求，来自 642 个 IP 地址，平均每 11 秒握手一次。Mac、iOS 和电视的正常流量只是白天几道安静的蓝色山脊，直到两场机器风暴从网格里喷出来。先是一个无头模式的 `Chrome on Linux`，在 <a class="act" href="#goog-pings" data-day="2026-11-01" data-hour="9">11 月 1 日</a>灌进 34,231 次请求，光早上 9 点那一小时就有 5,668 次，其中 2,641 次打在 Drive 上。接着是 <a class="act" href="#goog-pings" data-day="2026-11-05" data-hour="19">11 月 4 日和 5 日</a>，50,288 次请求连用户代理（UA）都是空的。

转到<a class="act" href="#goog-pings" data-angle="sleep">凌晨 2–7 点的睡眠低谷</a>，就能把人和后台程序分开。这几个小时里，由人操作的应用（YouTube、Chrome 同步、地图、搜索）只剩全天流量的 0.8%，Android TV 归零，空白 UA 和 Linux 却有 17.6% 的流量落在这段睡眠时间。整个文件里，91.6% 的行只写着 `Product Name = Other`。最忙的那几秒全都撞上同一个天花板：每秒正好 64 行。Mac 上的 Chrome 撞到过 15 次，一次也没有到过 65。

## 四种保留期限 {#four-clocks-of-retention}

<figure class="fig wide goog" id="goog-account" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 280px">
<figcaption>把 Takeout 数据画成一根四层的地质岩芯，逐层放大：每一条最右边的那一小段，展开就是下面那条更短的时间窗口。</figcaption>
</figure>

打开 Google Takeout 不太像读一本日记，更像钻出一根岩芯，一次切过四个地层。时间和数据量几乎正好相反：<a class="act" href="#goog-account" data-layer="3">最后 28 天这一小条</a>只占账号 8.5 年寿命的 0.9%，却装着全部记录的 94.2%（225,443 行中的 212,345 行）。其他几层伸得更远，装的却少得多：<a class="act" href="#goog-account" data-layer="2">270 天</a>里有 2,058 次登录和 39 个设备令牌，令牌按操作系统拆得很碎，背后其实只有大约五台设备；<a class="act" href="#goog-account" data-layer="1">18 个月</a>里有 11,012 行 YouTube 记录；账号变更历史一直回到 <a class="act" href="#goog-account" data-layer="0">2018 年 5 月 9 日</a>，总共只有 28 行。

把这七个文件放在一起看，我主动交给 Google 的很少，底下一直在自己运转的东西要多得多：抄进搜索记录的广告；时间轴关着，地图令牌却在一个又一个州的后台刷新；还有一个月里的 212,345 次服务器握手，而我几乎没觉得自己在跟 Google 打交道。

<details class="goog-methods" markdown="1">
<summary>数据、定义，以及略去的内容</summary>

数据来自 2026 年 11 月 23 日生成的 Google Takeout 导出，分成三个压缩包，解压后 41.1 MB，共七个文件：`watch-history.html`、`search-history.html`、`Activities.csv`、`Devices.csv`、`Timeline/Settings.json`、`SubscriberInfo.html` 和 `ChangeHistory.html`。`_tools/google-demo/build_data.py` 只读这些本地文件，写出 `assets/data/google/overview.json`。写出之前已经去掉邮箱、手机号、原始 IP 地址、Gaia ID、出生日期、DUSI 验证令牌、广告跟踪参数和具体的居住郊区名。

**YouTube 时间戳**：Takeout 的 HTML 全年按固定的 UTC-5（`EST`）导出。我用夏天和冬天的行里内嵌的 UTC `"Watched at"` 字符串核对过。生成脚本先把固定的 UTC-5 换成 UTC，再换成 `America/New_York`，这样夏令时（EDT）的钟点就和当时实际的时间一致。**自然播放**（`3,353`）指不带 `From Google Ads` 的 `Watched` 行（YouTube 视频 `2,727`，YouTube Music `626`），不算 `3,906` 次广告展示、`8` 条自然出现的社区帖子（`Viewed`）、`2` 份问卷（`Answered`）和 `1` 次非广告的链接点击（`Visited`）。**重复播放**指同一个视频或曲目第一次之后的每次播放：YouTube 视频 `2,727` 次里有 `223` 次，YouTube Music `626` 次里有 `158` 次。**会话**（`854`）把间隔不超过 30 分钟的自然播放按时间连成一组。`496` 条自己输入的搜索里，只要有一条落在首次播放前 5 分钟到最后一次播放之间，这段会话就算**带搜索**（`231`）。**都会区**把 `SubscriberInfo.html` 里的 `53` 种原始 IP 定位写法合并到所在的都会区（波士顿一带的郊区都归入“大波士顿”），中国境内交互式的 `Chrome on Linux` 则单独标为远程主机。

[汇总数据（JSON）]({{ '/assets/data/google/overview.json' | relative_url }})

</details>
