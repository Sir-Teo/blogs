---
layout: post
title: "每个 AI 产品都该带一个 MCP 服务器"
date: 2026-12-07 12:00:00 -0500
description: "既然已经为这些 AI 产品付了钱，就不该再在智能体和它们之间来回复制粘贴。"
excerpt: "客户访谈已经在我的智能体里，公司模板放在幻灯片应用里。两边我都付了钱，结果还是我在标签页之间搬文字。"
image: /assets/social/every-ai-product-should-ship-an-mcp-server.png
words: [mcp-server]
---

假设周五要开评审会，我得准备五页幻灯片。客户访谈已经在我的智能体里，公司模板放在幻灯片应用里。两边我都付了钱，可从一个标签页复制文字、再贴到另一个标签页的，还是我自己。

每个 AI 产品都应该把用户花钱买的功能放到一个 [MCP（Model Context Protocol，模型上下文协议）](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)服务器后面。它可以直接架在现有的 API 上，让任何兼容的智能体都用同一套标准方式查看有哪些工具、每个工具要什么输入，然后调用它们。下个月我要是换了智能体，我的幻灯片应用照样能跟着我走。

周五的这套流程，今天就能搭起来。[Granola](https://www.granola.ai/blog/mcp-vs-api-difference) 可以让智能体查询客户在好几场会议里都说了什么，[Gamma 的 MCP 服务器](https://developers.gamma.app/mcp/gamma-mcp-server)再套用团队模板，把这些笔记做成幻灯片。Gamma 在 Claude 和 ChatGPT 里的连接器，背后也是这个服务器，而且每生成一份幻灯片，Gamma 照样要扣点数。周五下午我本来根本懒得打开它的应用，这笔生意它却做成了。

你可能会想，这只适合那些大家巴不得跳过界面的工具，用户冲着界面本身才买的产品就不合适了。Figma 正好是个反例。有了 [Code to Canvas](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/)，编程智能体可以从正在运行的应用里抓取一个页面，直接放进 Figma，变成可编辑的图层。到了画布上，设计师可以把两个版本并排放着看，调调间距，再和同事一起选定一个。正是智能体让设计师有了打开画布的理由。截至 2026 年 10 月底，Figma 公布其 MCP 服务器的[周活跃用户约为 100 万](https://s206.q4cdn.com/973901332/files/content_files/Figma-Q3-2026.pdf#page=16)。

上线前有个简单的测试：把你的产品接到我已经在用的智能体上，让它去做定价页上承诺的事。如果是幻灯片应用，我应该拿到一个链接，里面是五页可以编辑的幻灯片，用的是我的模板，而且在我决定分享之前只有我能看到。如果返回的是一段提示词，还要我自己贴到你的网站上，那这个产品就还没做完。
