---
layout: post
title: "在仪表盘背后放一个交易台"
summary: "一个自己部署的金融应用，带 AI 助手和多智能体交易台"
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

**FinOS-AgentLab** 是一个自己部署的市场研究工作台，有仪表盘、自选股、个股页和投资组合视图。每个页面上都有一个 AI 助手（copilot），它知道你正在看哪一页。助手背后有五个专家子智能体，还有一个“交易台”。交易台建在开源多智能体框架 TradingAgents 之上：分析师、多头、空头和风控几个智能体围着一只股票辩论，直到给出评级，从买入、持有到卖出。

这篇文章主要讲这些智能体周围的管道：用独立进程避免依赖冲突，给每一轮能带多少工具定个预算，调整提示词的顺序让模型服务商的缓存一直有效，做一个重启后还能接着干活的调度器，再写一套不用模型就能跑的测试。文中的图有两种：一种离线运行后端自己的 Python 代码，包括路由、提示词组装和调度器；另一种重放仓库里录下的 22 次交易台运行和脚本化测试。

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

所以我没有把三棵互不兼容的依赖树硬塞进一个环境，而是让后端把两个运行时各放进一个独立进程，通过标准输入输出用 JSON 行（`JSONL`，每行一个 JSON 对象）和它们通信。这两个运行时的活法正好相反：

- **交易台用完就扔。** 每次运行都启动一个全新的 `agents-runtime` 进程，后端把它输出的每一行以服务器推送事件的形式转发给浏览器。一个 LangGraph 进程要占几百 MB 内存，所以有个信号量把同时运行的数量限制在五个，其余的排队。
- **量化进程一直开着。** 导入 `numba` 和 `vectorbt` 很慢，所以后端一启动就开好一个工作进程，处理完请求也不关，哪次计算卡住了再重启它。

## 交易台 {#the-desk}

<figure class="fig wide" id="fa-firm" style="--reserve: 944px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>上面是运行器搭出来的 TradingAgents 0.6.0 的图，下面是项目静态导出里录下的 22 次交易台运行。每个事件是一个色块，宽度代表字节数。</figcaption>
</figure>

以前，召集交易台是助手的一个工具，用不用由它自己判断。结果随口问一句，就可能引发一场十二个节点、持续好几分钟的辩论。现在，只有你明确要求，交易台才会运行：在对话里输入 `@TradingAgents NVDA` 就直接启动整张图，每份分析师报告、多空双方的每次反驳、风控委员会的每次发言都实时出现在对话里，中间没有模型来决定要不要启动。

录下的 22 次运行里，有 10 次得出了最终结论（3 次 `BUY`、5 次 `SELL`、2 次 `HOLD`）。重放这些记录时，我发现了两个 bug，它们只有在真实的模型服务商碰上 LangGraph 的状态时才会出现。

第一个是多头不见了。在<a class="act" href="#fa-firm" data-run="e35b83">一次 NVDA 运行</a>和<a class="act" href="#fa-firm" data-run="a730e0">一次 MU 运行</a>里，上游一个免费的模型路由截走了多头研究员的发言，没有返回论点，只返回了一个内容安全标签（一次是 `User Safety: safe`，另一次是 `User Safety: unsafe`）。没人替这只股票说话，两次交易台都一路走到了 `SELL`。从九月起，运行器会用一个匹配这类标签的正则检查每次发言，匹配上就重新问，最多三次，然后才交给后面的智能体读：

```py
_CLASSIFIER_REPLY = re.compile(
    r"^\s*(?:(?:user|response|prompt|agent)\s+)?safety\s*:\s*(?:un)?safe\b", re.IGNORECASE
)
```

第二个是风控委员会不见了。录下的运行里，凡是跑完的，都只输出了 `Neutral` 这一位风险分析师的发言。三位风险分析师其实都运行了，但运行器在状态里找的键是 `risky` 和 `safe`，而 `TradingAgents 0.6.0` 写入的是 `aggressive` 和 `conservative`。于是三种风险意见丢了两种，也没有报错。现在有一个契约测试把这些状态键固定住了。

## 一轮对话要带多少东西 {#what-a-turn-carries}

<figure class="fig wide" id="fa-pay" style="--reserve: 486px" data-src="{{ '/assets/data/finos-agentlab-demo.json' | relative_url }}">
<figcaption>同一个问题在应用的每个页面上会带上的提示词和工具定义，每个工具一格。数值由后端的 <code>tools_for_request</code> 算出，并与测试里定死的上限对比。</figcaption>
</figure>

调用一次模型 API，要为它带上的每个工具定义付费，每一轮对话的每次往返都要付。如果每次都把 138 个工具全带上，用户还没开口就已经花掉超过 100,000 个字符。所以 `tools_for_request` 每轮只挑一部分：21 个核心工具一直带着，加上当前页面自己的工具组，再加上问题里的关键词触发的工具组。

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

如果一个问题要来回查好几轮，助手可以把其中一个子问题交给专家。专家是一个更小的循环，有自己的指令，工具范围也更窄；它自己去查，最后只交回一段话。应用自带五个专家（`general`、`market`、`filings`、`web` 和 `portfolio`），你还可以在设置里再声明最多八个，每个都有一个 `@name`、最多 4,000 个字符的指令、一份工具白名单、一个模型，以及最多八轮的限额。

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

核心评测集有一半（34 个场景中的 17 个，共 144 项检查）不需要 API 密钥，断开对外网络，大约五秒就能跑完，因为它测的是循环，不是模型。一个按脚本演出的假模型，把写好的工具调用和失败依次放出来，对面是真实的 `CopilotLoop`、工具注册表和权限检查。它确认三件事：<a class="act" href="#fa-evals" data-id="permission.attempt_is_refused">在只读模式下尝试的操作</a>，还没碰到磁盘就会被拦下；<a class="act" href="#fa-evals" data-id="leaked_call.retried_not_shipped">模型当成正文写出来的工具调用</a>，会被退回重试，不会显示给用户；<a class="act" href="#fa-evals" data-id="horizon.early_lookup_survives">一轮里有十六次查询</a>时，循环会边走边把旧结果从上下文里压缩掉，最后仍然答得出第一次查到的内容。

这些都不会让模型变聪明。但它们让模型周围的系统每一轮更省钱，更难被误触发，而且拔掉网线，在一台笔记本电脑上就能测试。
