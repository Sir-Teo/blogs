---
layout: post
title: "Every AI product should ship an MCP server"
summary: "My agent has the interviews. My slide app has the template. Why am I still copying and pasting?"
date: 2026-12-07 12:00:00 -0500
description: "You shouldn’t have to copy-paste between your agent and the AI products you already pay for."
excerpt: "The customer interviews are already in my agent, and the company template lives in my slide app. I pay for both, and somehow I’m still copying text between tabs."
image: /assets/social/every-ai-product-should-ship-an-mcp-server.png
---

Say I need five slides for Friday’s review. The customer interviews are already in my agent, and the company template lives in my slide app. I pay for both, and somehow I’m still the one copying text out of one tab and pasting it into the other.

I want every AI product to let my agent use the features I pay for through a [Model Context Protocol (MCP)](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) server. It can sit on top of the product’s existing API. Any compatible agent can then ask which tools are available, find out what inputs each one needs, and call it. If I switch agents next month, my slide app comes with me.

I can get those slides made today. [Granola](https://www.granola.ai/blog/mcp-vs-api-difference) lets an agent ask what customers said across several meetings, and [Gamma’s MCP server](https://developers.gamma.app/mcp/gamma-mcp-server) turns those notes into slides using a team template. The same server powers Gamma’s Claude and ChatGPT connectors, and Gamma still charges credits when it builds the deck. On a Friday afternoon when I’d never bother opening Gamma, it still gets my business.

What if the interface is the reason I pay for the product? Take Figma. With [Code to Canvas](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/), a coding agent can pull a screen from a running app straight into Figma as editable layers. Once it’s there, a designer can put two versions side by side, tweak the spacing, and pick one with a colleague. The agent is what gives them a reason to open the canvas. As of late October 2026, Figma reported [roughly a million weekly active users](https://s206.q4cdn.com/973901332/files/content_files/Figma-Q3-2026.pdf#page=16) on its MCP server.

Here’s how I’d test a launch. Connect your product to the agent I already use and ask it to do what your pricing page promises. For a slide app, I should get a link to five editable slides in my template, private until I choose to share them. If what comes back is a prompt to paste into your website, the product isn’t finished.
