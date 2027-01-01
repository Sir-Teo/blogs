---
layout: post
title: "在仪表盘背后放一个交易台"
summary: "空头说得头头是道，多头却一声不吭。AI 交易台会怎么做？"
description: >-
  FinOS-AgentLab 怎样隔离交易台和量化进程，怎样把助手的 138 个工具控制在提示词预算之内，又怎样离线测试智能体循环。
image: /assets/social/putting-a-trading-desk-behind-a-dashboard.png
date: 2026-10-10 08:00:00 -0400
excerpt: >-
  一个自己部署的金融工作台，每个页面都有 AI 助手，背后还有一个多智能体交易台。真正有意思的是底下的管道：怎样把 138 个工具塞进提示词预算，怎样让缓存一直有效，怎样不用模型就能测试智能体循环。
links:
  - title: 源代码
    url: https://github.com/Sir-Teo/FinOS-AgentLab
styles:
  - /assets/css/finos-agentlab.css
scripts:
  - /assets/js/finos-agentlab.js
words: [finos-agentlab]
---

有两次，我的交易台还没听到看多的理由，就给出了卖出建议。负责唱多的智能体只交回来一个安全标签，其他人却照常把讨论开完了。

下面就是其中一次。留意红色的那个框。再看看<a class="act" href="#fa-firm" data-run="d77fd8">多空双方都发了言的一次</a>，或者把 22 次挨个翻一遍。

<figure class="fig wide" id="fa-firm" style="--reserve: 1000px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>上面是 TradingAgents 0.6.0 的流程图，按顺序显示谁在发言。下面是录下的 22 次运行，每次一行。每一块代表一个事件，块越大，传输的字节就越多。</figcaption>
</figure>

我把 **FinOS-AgentLab** 的 22 次运行记录逐一回放，才发现这两次异常。这是我自己部署的市场研究工具。无论我在看个股、自选股、仪表盘还是投资组合，AI 助手都知道我在哪一页。它可以请教五位专家。要把一只股票辩个透，我就用开源框架 TradingAgents 搭的交易台。分析师、多头、空头和风控委员会轮流发言，最后给出评级。

后面的图可以让你离线试试后端怎么用 Python 挑工具、组装提示词、调度任务，或者看它怎样用一个按脚本回答的模型跑测试。

## 四个进程 {#four-processes}

<figure class="fig" id="fa-arch">
<div class="arch-scroll" tabindex="0" role="region" aria-label="架构图，可左右滑动">
<svg class="arch" viewBox="0 0 680 318" role="img" aria-label="架构：Next.js 应用通过 REST、服务器推送事件和 WebSocket 与 FastAPI 后端通信；交易台每运行一次，后端就启动一个 TradingAgents 子进程，另外还有一个常驻的量化进程，两者都用 JSON 行通信；最底下是 SQLite 和数据源缓存。">
<defs>
<marker id="fa-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="24" y="24" width="632" height="42" rx="6"/>
<text class="t" x="340" y="38">Next.js 应用</text>
<text class="st" x="340" y="55">智能体对话、首页、仪表盘、市场、个股页、投资组合、自选股、全球、数据</text>
<path class="edge-strong" data-flow="both" d="M340 68 V98" marker-start="url(#fa-arrow)" marker-end="url(#fa-arrow)"/>
<text class="el" x="430" y="87">REST · SSE · WebSocket</text>
<rect class="box em" x="24" y="100" width="632" height="60" rx="6"/>
<text class="t" x="340" y="116">FastAPI 后端</text>
<text class="st" x="340" y="134">543 个路由 · 454 个服务模块 · 1 个调度器</text>
<text class="st" x="340" y="150">助手：138 个工具，其中 21 个是核心工具 · 5 个专家 · 150 条内置命令</text>
<path class="edge-strong" data-flow="up" d="M176 162 V190" marker-start="url(#fa-arrow)"/>
<text class="el" x="244" y="181">JSONL，每行一个事件</text>
<path class="edge-strong" data-flow="both" d="M504 162 V190" marker-start="url(#fa-arrow)" marker-end="url(#fa-arrow)"/>
<text class="el" x="552" y="181">JSONL，双向</text>
<rect class="box" x="24" y="192" width="304" height="58" rx="6"/>
<text class="t" x="176" y="208">agents-runtime</text>
<text class="st" x="176" y="225">TradingAgents 0.6.0，基于 LangGraph，独立 venv</text>
<text class="st" x="176" y="240">每次运行一个子进程，最多同时 5 个</text>
<rect class="box" x="352" y="192" width="304" height="58" rx="6"/>
<text class="t" x="504" y="208">quant-runtime</text>
<text class="st" x="504" y="225">vectorbt 和 numba，独立 venv</text>
<text class="st" x="504" y="240">一个常驻进程，卡住就重启</text>
<rect class="box" x="24" y="274" width="632" height="38" rx="6"/>
<text class="t" x="340" y="287">磁盘</text>
<text class="st" x="340" y="303">SQLite：仪表盘、自选股、运行记录、对话、专家、设置 · 数据源缓存 · 交易台的记忆日志</text>
</svg>
</div>
<figcaption>交易台和量化引擎各有自己的虚拟环境，与后端通信时一次发一行 JSON。</figcaption>
</figure>

四个进程、三个 Python 环境，这是我和依赖管理达成的停火协议。TradingAgents 会带来一整套 LangChain 和 LangGraph，回测引擎要用 `vectorbt` 和 `numba`，这两边锁定的包版本都和 FastAPI 后端冲突。

我把两个运行时各放进一个独立进程。后端通过标准输入输出跟它们通信，每行传一个 JSON 对象（`JSONL`）。两个进程的区别在于能活多久。

- **交易台用完就扔。** 每次运行都启动一个全新的 `agents-runtime` 进程，后端把它输出的每一行以服务器推送事件的形式转发给浏览器。一个 LangGraph 进程要占几百 MB 内存，所以有个信号量把同时运行的数量限制在五个，其余的排队。
- **量化进程一直开着。** 导入 `numba` 和 `vectorbt` 很慢，所以后端一启动就开好一个工作进程，处理完请求也不关，哪次计算卡住了再重启它。

## 交易台 {#the-desk}

以前我让助手自己决定什么时候召集交易台。随口问一句，就可能触发一场要跑完十二个节点、持续好几分钟的辩论。现在得由你开口。在对话框里输入 `@TradingAgents NVDA`，就能实时看到分析师的报告、多空双方的反驳和风控委员会的意见。

录下的 22 次运行里，有 10 次得出了最终结论（3 次 `BUY`、5 次 `SELL`、2 次 `HOLD`）。重放这些记录时，我发现了两个 bug，它们只有在真实的模型服务商碰上 LangGraph 的状态时才会出现。

第一个是多头不见了。在<a class="act" href="#fa-firm" data-run="e35b83">一次 NVDA 运行</a>和<a class="act" href="#fa-firm" data-run="a730e0">一次 MU 运行</a>里，上游一个免费的模型路由截走了多头研究员的发言，没有返回论点，只返回了一个内容安全标签（一次是 `User Safety: safe`，另一次是 `User Safety: unsafe`）。没人替这只股票说话，两次交易台都一路走到了 `SELL`。从九月起，运行器会用一个匹配这类标签的正则检查每次发言，匹配上就重新问，最多三次，然后才交给后面的智能体读：

```py
_CLASSIFIER_REPLY = re.compile(
    r"^\s*(?:(?:user|response|prompt|agent)\s+)?safety\s*:\s*(?:un)?safe\b", re.IGNORECASE
)
```

它只看回复的开头。你来替多头说句话，看看什么能混过去。

<div class="fa-try" id="fa-try"></div>

第二个是风控委员会不见了。录下的运行里，凡是跑完的，都只输出了 `Neutral` 这一位风险分析师的发言。三位风险分析师其实都运行了，但运行器在状态里找的键是 `risky` 和 `safe`，而 `TradingAgents 0.6.0` 写入的是 `aggressive` 和 `conservative`。于是三种风险意见丢了两种，也没有报错。现在有一个契约测试把这些状态键固定住了。

## 一轮对话要带多少东西 {#what-a-turn-carries}

<figure class="fig wide" id="fa-pay" style="--reserve: 486px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>同一个问题在应用的每个页面上会带上的提示词和工具定义，每个工具一格。数值由后端的 <code>tools_for_request</code> 算出，并与测试里定死的上限对比。</figcaption>
</figure>

每调用一次模型，我都得付费把可用工具的说明发过去。138 个工具的说明加起来超过 100,000 个字符。于是我让 `tools_for_request` 每次带上 21 个核心工具和当前页面的专用工具，再看问题里有哪些关键词，按需补上其他工具组。

为了防止这个预算又慢慢涨回去，有个测试给应用十个页面中的六个定了字符上限，按一个普通问题来算；想调高上限，必须在测试文件里写明理由。仪表盘页还没触发任何关键词，就已经用了 28,923 个字符，上限是 28,950。问一个<a class="act" href="#fa-pay" data-q="1">关于投资组合的问题</a>（“我的持仓怎么样？”），会带进来一批投资组合和风险工具，足以让这六个页面中的五个超出上限。

## 按变化频率排序 {#ordered-by-how-often-it-changes}

<figure class="fig" id="fa-rungs" style="--reserve: 446px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>循环组装出来的同一段对话的六轮。提示词、命令、规则和上下文都由后端自己的代码生成并测量，每轮的大小取自脚本化场景。图中不含工具定义。</figcaption>
</figure>

少带工具，每个请求就更小；排好提示词的顺序，一轮一轮聊下去也不会变贵。模型服务商会缓存提示词的开头：如果一个请求的开头和上一个完全相同，这段共同的前缀处理起来就更便宜、更快。中间只要有一处变了，它后面的缓存就全部失效。

所以，智能体循环按变化的频率从低到高排列系统消息。基础系统提示词（约 5,000 个字符）、150 条斜杠命令的列表（约 16,000）和模式规则（约 1,000）在一次对话里从不改变，放在最前面，后面跟着越来越长的对话历史。

页面上下文这一块很小（687 个字符），但里面有一个每分钟都在变的时间戳，所以放在末尾，紧挨在最新的问题前面。<a class="act" href="#fa-rungs" data-order="old">它以前排在对话历史前面</a>，时钟每走一分钟，这一行就变一次，后面整段对话的缓存也跟着失效。

这一切有个前提：选出来的那批工具不能变。有些服务商（[Anthropic 就是其中之一](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)）缓存时把工具定义排在系统提示词前面，所以只要某一轮的关键词带进来一个新的工具组，这一轮就用不上之前的缓存。

## 造一个智能体 {#building-an-agent}

<figure class="fig wide" id="fa-spec" style="--reserve: 461px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>助手的 138 个工具，每个一格。面对同一个问题，循环的 <code>plan_tools</code> 分别给主对话这一轮和每个自带专家发了哪些工具。</figcaption>
</figure>

有的问题要查好几轮。助手可以把其中一部分交给专家。专家按自己的指令、用自己的工具去查，最后只回一段话。

应用自带五位专家，分别是 `general`、`market`、`filings`、`web` 和 `portfolio`。你还可以在设置里加最多八位。给每位专家取一个 `@name`，选好模型和能用的工具，再写下最多 4,000 个字符的指令。每位专家最多跑八轮。

有些限制写在循环本身里，怎么声明都绕不过去。每个专家都在只读的 `ask` 模式下运行。它的工具只能取自应用的只读工具目录，不过其中可以有主对话这一轮没拿到的工具。专家也不能再往下委派。<a class="act" href="#fa-spec" data-agent="general">general 专家</a>没有声明工具白名单，所以 `plan_tools` 会把针对这个问题选出的只读工具全部交给它，连委派工具也在内；它真要去调用，循环会拒绝。

## 每个时段只跑一次 {#one-run-per-slot}

<figure class="fig wide" id="fa-jobs" style="--reserve: 767px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>十个系统任务在后端自己的调度器上跑一周，每次推进一分钟。下半部分把其中一段放大到逐分钟。</figcaption>
</figure>

后端的十个定期任务都由一个调度器负责：两份早间简报、一次投资逻辑扫描、每小时一次的风险限额检查和公告检查、一次夜间同步，等等。调度器每分钟检查一次。每个任务对应一个时段，也就是某一天或某个小时，每个时段最多成功一次。遇到<a class="act" href="#fa-jobs" data-scenario="outage">上游故障</a>时，失败的任务在本时段内最多试三次，每次隔一分钟，然后就等下一个时段。

自己部署的机器随时可能重启或休眠。<a class="act" href="#fa-jobs" data-scenario="restart">重启</a>之后，SQLite 里还标着 `running` 的任务一律算失败，马上重跑。开盘前简报有两小时的补跑窗口，过了就直接跳过，免得中午才送来一份盘前总结。通用的早间简报没有这个窗口，晚了也照样会跑。

## 不用密钥的测试 {#tests-without-a-key}

<figure class="fig wide" id="fa-evals" style="--reserve: 731px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>核心评测集在这台机器上按脚本跑了一遍，这里照录下的速度重放：循环、工具目录和检查都是真的，模型只按固定脚本演出，全程不联网。</figcaption>
</figure>

断开外网，不用 API 密钥，五秒就能跑完一半的核心评测。34 个场景里跑了 17 个，共 144 项检查。我让一个模拟模型按脚本发出工具调用、返回错误，接手的还是实际使用的 `CopilotLoop`、工具注册表和权限检查。

<a class="act" href="#fa-evals" data-id="permission.attempt_is_refused">在只读模式下尝试的操作</a>，还没碰到磁盘就会被拦下。<a class="act" href="#fa-evals" data-id="leaked_call.retried_not_shipped">模型当成正文写出来的工具调用</a>，会被退回重试，不会显示给用户。<a class="act" href="#fa-evals" data-id="horizon.early_lookup_survives">一轮里有十六次查询</a>时，循环会边走边把旧结果从上下文里压缩掉，最后仍然答得出第一次查到的内容。

我还想加一项测试。要是多头又只交回来一个安全标签，交易台能不能在空头开口之前就发现问题？
