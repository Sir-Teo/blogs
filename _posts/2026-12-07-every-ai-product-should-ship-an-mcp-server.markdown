---
layout: post
title: "Every AI product should ship an MCP server"
date: 2026-12-07 12:00:00 -0500
description: "You shouldn’t have to copy-paste between your agent and the AI products you already pay for."
excerpt: "The customer interviews are already in my agent, and the company template lives in my slide app. I pay for both, and somehow I’m still copying text between tabs."
image: /assets/social/every-ai-product-should-ship-an-mcp-server.png
---

Say I need five slides for Friday’s review. The customer interviews are already in my agent, and the company template lives in my slide app. I pay for both, and somehow I’m still the one copying text out of one tab and pasting it into the other.

Every AI product should put the work people pay for behind a [Model Context Protocol (MCP)](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) server. It can sit right on top of an existing API, giving any compatible agent a standard way to look up what tools exist, see what inputs they take, and call them. If I switch agents next month, my slide app comes with me.

You can already wire up that Friday workflow today. [Granola](https://www.granola.ai/blog/mcp-vs-api-difference) lets an agent ask what customers said across several meetings, and [Gamma’s MCP server](https://developers.gamma.app/mcp/gamma-mcp-server) turns those notes into slides using a team template. The same server powers Gamma’s Claude and ChatGPT connectors, and Gamma still charges credits when it builds the deck. It earns my business on a Friday afternoon when I never would have bothered opening the app.

You might think this only fits tools where you’d rather skip the UI, not products people buy for the interface itself. Figma is a good counterexample. With [Code to Canvas](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/), a coding agent can pull a screen from a running app straight into Figma as editable layers. Once it’s there, a designer can put two versions side by side, tweak the spacing, and pick one with a colleague. The agent is what gives them a reason to open the canvas. As of late October 2026, Figma reported [roughly a million weekly active users](https://s206.q4cdn.com/973901332/files/content_files/Figma-Q3-2026.pdf#page=16) on its MCP server.

There’s a simple launch test here: connect your product to the agent I already use and ask it to do what your pricing page promises. For a slide app, I should get a link to five editable slides in my template, private until I choose to share them. If what comes back is a prompt to paste into your website, the product isn’t finished.
