---
layout: post
title: "Every AI product should ship an MCP server"
date: 2026-12-07 12:00:00 -0500
description: "Customers should be able to use the AI products they pay for from the agent where their work already lives."
excerpt: "My agent has the customer interviews. My slide maker has the company template. Why am I the one moving text between them?"
image: /assets/social/every-ai-product-should-ship-an-mcp-server.png
---

My agent has the customer interviews. My slide maker has the company template. I want five slides for Friday’s review. Why am I the one moving text between them?

Every AI product should expose the work people pay it to do through a Model Context Protocol (MCP) server. MCP gives compatible agents a common way to discover a tool, see what inputs it needs, and call it. A slide maker can offer that interface on top of its existing API. Then I can switch agents and take my slide maker with me. [MCP tool specification](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

Granola already lets an agent ask what customers said across several meetings. Gamma lets it turn the resulting brief into slides using a team template. The same Gamma server powers its Claude and ChatGPT connectors, and Gamma charges credits for generating the deck. A slide maker can earn my business on a Friday when I would never have opened its app. [Granola’s meeting tools](https://www.granola.ai/blog/mcp-vs-api-difference) · [Gamma’s MCP server](https://developers.gamma.app/mcp/gamma-mcp-server)

What if the interface is the reason people buy the product? A coding agent can bring a screen from a running app into Figma as editable layers. A designer can put two versions side by side, adjust the spacing, and pick one with a colleague. The agent has just given them a reason to open the canvas. Figma reported roughly a million weekly active users of its MCP server as of October 31, 2026. [Figma’s Code to Canvas guide](https://developers.figma.com/docs/figma-mcp-server/code-to-canvas/) · [Figma’s October usage figures, p. 16](https://s206.q4cdn.com/973901332/files/content_files/Figma-Q3-2026.pdf#page=16)

I’d make this a launch test. Connect the agent your customer already uses and ask it to do the job on your pricing page. For a slide maker, I should get a link to five editable slides in my template, private until I choose to share them. If I get a prompt to paste into your website, the product is unfinished.
