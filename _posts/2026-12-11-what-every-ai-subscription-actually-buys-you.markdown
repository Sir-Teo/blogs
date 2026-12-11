---
layout: post
title: "What every AI subscription actually buys you"
description: >-
  Auditing all twelve consumer AI subscriptions from Google, Anthropic, and
  OpenAI in December 2026: standalone retail floors, matched API rebates,
  weekly token telemetry, prompt-caching reality, and a personal realized-value
  calculator.
image: /assets/social/what-every-ai-subscription-actually-buys-you.png
date: 2026-12-11 11:30:00 -0500
excerpt: >-
  A $19.99 Google AI Pro plan carries $82.95 in standalone retail perks before
  you send one prompt, while $100 to $500 plans from Anthropic and OpenAI hand
  back every subscription dollar in API credits. I priced all twelve major AI
  subscriptions down to the penny.
styles:
  - /assets/css/ai-subscriptions.css
scripts:
  - /assets/js/ai-subscriptions.js
---

If you pay $19.99 a month for Google AI Pro, you get $82.95 in standalone retail services before you type a single prompt. If you pay $200 a month for Claude Ultra or ChatGPT Pro 200, Anthropic and OpenAI hand back all $200 in developer API credits on day one. Sticker prices across the major AI labs have stopped behaving like software subscriptions. They are cross-subsidized bundles built to lock you into three completely different ecosystems.

After auditing my own usage in my [OpenAI export]({% post_url 2026-11-15-reading-my-own-openai-export %}) and [Google export]({% post_url 2026-11-24-reading-my-own-google-export %}), I wanted a clean answer to a simple question: what is the absolute dollar value of every item packed inside all twelve paid consumer plans from Google, Anthropic, and OpenAI as of December 2026? Comparing plans honestly means separating cash-like retail bundles from theoretical token ceilings. Mix those two together and you get inflated multipliers that crumble on contact with real usage.

Every figure below runs in the browser on one auditable JSON ledger of December 2026 prices, official API rate cards, and independent weekly quota telemetry. Click any highlighted phrase in the text to drive the charts.

## Three layers of value

<figure class="fig wide ais" id="ai-landscape" data-ais="landscape" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 540px">
  <div class="ais-body"></div>
  <figcaption>All twelve paid consumer AI plans across three valuation layers: Hard Retail Floor (standalone published prices only), Realistic Power-User Value, and Max Theoretical Cap. Switch to Value Frontier for a log-log plot with iso-multiplier rays, toggle Annual Pricing, or click any plan to inspect its full receipt and caveats.</figcaption>
</figure>

To keep the accounting honest, I split every subscription into three layers. The **hard retail floor** counts only items that carry an exact standalone retail price: direct developer API credits, cloud storage priced at the modern $5 per terabyte consumer benchmark, YouTube Premium, Google Health Premium, Google Home Premium, and Google Colab GPU units. The **realistic power-user layer** adds active monthly media generation and realistic coding-agent compute. The **max cap layer** prices full exhaustion of every rolling quota at official list API rates.

Flip the chart to <a class="act" href="#ai-landscape" data-do="layer-hard">Hard Floor</a> and the market breaks into two halves. Three plans sit at zero hard retail value: ChatGPT Go, ChatGPT Plus, and Claude Pro. Every Google tier above free clears its own sticker price or comes close, led by <a class="act" href="#ai-landscape" data-do="plan-google-ai-pro">Google AI Pro</a> at $82.95 for $19.99 (4.15×, or 4.98× under <a class="act" href="#ai-landscape" data-do="toggle-annual">annual billing</a>). Every $100 to $500 plan from Anthropic and OpenAI lands at 1.00× because their matched API credits equal the monthly fee.

Switch to <a class="act" href="#ai-landscape" data-do="view-scatter">Value Frontier</a> to inspect all twelve plans on a log-log plane. Diagonal rays mark constant return multiples from break-even up to 50×. On realistic power usage, <a class="act" href="#ai-landscape" data-do="plan-google-ai-ultra-20x">Google AI Ultra 20x</a> sits furthest above the diagonal at $3,982 a month (19.9×), while <a class="act" href="#ai-landscape" data-do="plan-chatgpt-go">ChatGPT Go</a> hugs the bottom at $18 (2.2×).

## Inside every dollar of the bundle

<figure class="fig wide ais" id="ai-anatomy" data-ais="anatomy" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 490px">
  <div class="ais-body"></div>
  <figcaption>Side-by-side price brackets on a shared vertical scale, paired with penny-accurate receipts. Hover any line item to highlight its slice in the stacked column. Test the sensitivity toggles for legacy $10/TB Google One storage pricing and Ultra's half-price Veo 3.1 Lite credit rate.</figcaption>
</figure>

Putting equal price brackets on the same vertical scale shows where the gap actually comes from. Start in the <a class="act" href="#ai-anatomy" data-do="20-hard">$20 tier on Hard Floor</a>. Claude Pro and ChatGPT Plus sit empty. Google AI Pro stacks six priced retail items: $10 in Gemini API credits, 5 TB of family cloud storage ($24.99, matching what iCloud+ charges per terabyte as I saw in my [Apple Photos archive]({% post_url 2026-12-01-reading-my-own-apple-photos-library %})), YouTube Premium Lite ($7.99), Google Health Premium ($9.99), Google Home Premium Standard ($10), and 200 Colab GPU units ($19.98).

Two surprises turned up while verifying those receipts. First, Google discontinued standalone consumer cloud storage above 200 GB, folding 2 TB through 30 TB into AI bundles. I priced 20 TB and 30 TB conservatively at $5 per terabyte ($99.99 and $149.99); flip on <a class="act" href="#ai-anatomy" data-do="legacy-storage">Legacy Google Storage</a> to see what happens under Google's old standalone $199.99 and $299.99 list rates. Second, OpenAI shut down the Sora video app in April 2026 and discontinued the Sora 2 API in September, while folding its Atlas browser back into ChatGPT Work. That drops OpenAI's video line to $0 across every tier, leaving Google Flow as the only bundled video generator in the lineup.

Open the <a class="act" href="#ai-anatomy" data-do="budget-hard">Budget bracket</a> to see the widest lopsided matchup on the market. Google AI Plus costs $4.99, carries no ads, includes 400 GB of storage and 200 Flow credits (20 Veo 3.1 Lite clips worth $8 at Vertex AI API prices), and runs Gemini 4 Hydrogen ($1.50/$7.50 per million tokens). ChatGPT Go costs $8.00, can show ads in the US, and locks you onto GPT-6 Luna ($0.10/$0.50 per million tokens).

Move up to the <a class="act" href="#ai-anatomy" data-do="200-real">$200 tier</a> and toggle <a class="act" href="#ai-anatomy" data-do="veo-discount">Ultra 5-cr Veo Discount</a>. Google AI Ultra 20x ships 25,000 monthly Flow credits and cuts Veo 3.1 Lite's cost from 10 credits per clip to 5, doubling their Vertex AI equivalent from $1,000 to $2,000 a month on top of $506.93 in hard retail perks.

## The compute subsidy engine

<figure class="fig wide ais" id="ai-compute" data-ais="compute" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 430px">
  <div class="ais-body"></div>
  <figcaption>Left: weekly telemetry scaled to monthly API-equivalent compute (sqrt axis so $20 and $500 tiers stay readable together), showing the uncached ceiling in faded tint and your effective spend in solid fill. Right: drag utilization and prompt cache hit rate to watch headline multipliers shrink, or open the December 2026 API Rate Card.</figcaption>
</figure>

Raw headline multipliers like 37× on Claude Pro or 61× on Google AI Ultra 20x sound impossible until you inspect how subscription quotas work. Independent telemetry from Wokey and Remy measures what a fully pushed account burns at official uncached API list prices: roughly $170 a week on Claude Pro (25.9 million tokens), $53 a week on ChatGPT Plus (6.4 million tokens), $121 a week on Google AI Pro's Neon and Hydrogen pool, $1,590 a week on Claude Ultra, and $2,190 a week on Google AI Ultra 20x inside Antigravity.

Two forces shrink those uncached ceilings in real life. Nobody hammers a coding agent through every five-hour window while asleep, so realistic utilization sits closer to 30 to 45 percent. More importantly, modern coding loops re-read the same repository files on every turn, and **prompt caching** (reusing an already-processed prefix on the server) discounts cached input tokens by 95 to 97.5 percent across all three labs.

Drag the sliders to <a class="act" href="#ai-compute" data-do="uncached">Uncached Max (100% / 0%)</a> and then snap back to <a class="act" href="#ai-compute" data-do="cached-agent">Normal Dev (35% / 75%)</a>. Claude Pro's $737 nominal cap drops to $174 in real cached API spend; Google Ultra 20x falls from $9,483 to $2,237. Even after that haircut, flat-rate coding subscriptions still deliver 6× to 11× the compute you would buy on a pay-as-you-go key.

Look closely at two structural catches on the left panel. First, toggle <a class="act" href="#ai-compute" data-do="carbon-pool">Google Pro: Carbon Pool</a>: routing a $19.99 Google AI Pro account heavily through Gemini 4 Carbon weights the quota 3× harder, compressing Pro's ceiling from $524 to $173 a month. Second, check the `no 5h` badges beside the plan names. Claude Pro, Claude Max, ChatGPT Plus, and Google AI Pro enforce rolling five-hour lockouts. OpenAI removes the five-hour wall starting at ChatGPT Pro 100, while Anthropic waits until verified Claude Ultra ($200) accounts. Open the <a class="act" href="#ai-compute" data-do="rate-card">API Rate Card</a> tab to verify the exact December 2026 per-million token prices behind every bar.

## Matched API credits and the rollover trap

<figure class="fig wide ais" id="ai-rebate" data-ais="rebate" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 430px">
  <div class="ais-body"></div>
  <figcaption>Effective out-of-pocket monthly subscription cost after subtracting API credits you actually consume over a 12-month cycle. Drag your average monthly API bill and month-to-month spend variance to see how monthly expiration eats into Anthropic and OpenAI rebates while Google's 12-month rollover banks unused credits.</figcaption>
</figure>

The biggest pricing change of 2026 happened at the $100, $200, and $500 tiers. Anthropic now includes $100 a month in Claude Platform API credits with Claude Max and $200 with Claude Ultra. OpenAI matches the full subscription fee across ChatGPT Pro 100 ($100), Pro 200 ($200), and Pro 500 ($500). Google gives smaller grants—$10 on AI Pro, $40 on Ultra 5x, and $100 on Ultra 20x—claimed inside Google AI Studio after a one-time $5 prepay deposit.

Set the simulator to <a class="act" href="#ai-rebate" data-do="steady-200">Steady Dev ($200/mo, 0% variance)</a>. For a developer with a predictable $200 API bill, both Claude Ultra and ChatGPT Pro 200 fall to a net cost of $0 a month. Every chat window, Claude Code loop, and Codex Ultrafast session rides along free.

Now push variance up to <a class="act" href="#ai-rebate" data-do="spiky-200">Spiky Builder ($200/mo average, 85% variance)</a>. Real side projects and research pipelines rarely burn identical token totals every thirty days; quiet months sit near $100 while launch weeks spike past $350. Because Anthropic and OpenAI expire unused subscription credits at the end of every billing cycle—and forbid spending them on consumer chat or Claude Code overages—a spiky developer loses $54 a month to expiration on a $200 plan. Google's credits stay valid for 12 months, banking every unused dollar from quiet months to absorb launch spikes at 100 percent capture.

## Absolute value is not your realized value

<figure class="fig wide ais" id="ai-calculator" data-ais="calculator" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 500px">
  <div class="ais-body"></div>
  <figcaption>Personal realized-value calculator capping every bundled perk at what you would actually use or buy separately. Pick a preset persona or tune the nine controls to re-rank all twelve subscriptions by net monthly surplus (realized value minus subscription price).</figcaption>
</figure>

A $506.93 hard retail floor means nothing if you do not own Nest cameras, never touch Google Colab, already back up photos elsewhere, and have no use for AI video. Measuring **realized value** caps every included item at your own demand: if you only need 2 TB of cloud storage, Google AI Ultra's 30 TB vault is worth $10 to you, not $149.99.

Click through the presets to watch the leaderboard invert completely. Under <a class="act" href="#ai-calculator" data-do="coding-dev">Pure Coding Engineer</a> (zero storage, zero YouTube, $120/mo API spend, heavy coding agents), Google's consumer bundle vanishes and **Claude Ultra** (+$1,350/mo) runs neck-and-neck with **Google AI Ultra 20x** (+$1,355/mo) on pure coding compute and API rebates. Switch to <a class="act" href="#ai-calculator" data-do="family-user">Family &amp; Everyday</a> (5 TB storage, YouTube Family, Nest Standard, light coding) and **Google AI Pro** dominates on return efficiency (9.4×) while $200 to $500 developer plans turn deep red.

Test <a class="act" href="#ai-calculator" data-do="api-founder">Solo AI Founder</a> ($250/mo API spend, heavy agents) and watch **ChatGPT Pro 200** and **Claude Ultra** close the gap on pure rebate economics. Then flip to <a class="act" href="#ai-calculator" data-do="video-creator">AI Video &amp; Creative</a> (20 TB footage, heavy Veo generation, YouTube Family) or <a class="act" href="#ai-calculator" data-do="student">Budget Student</a>: Google reclaims the top slot because nobody else bundles storage, video credits, or GPU notebooks at all.

## Every feature, priced and unpriced

<figure class="fig wide ais" id="ai-matrix" data-ais="matrix" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 460px">
  <div class="ais-body"></div>
  <figcaption>Complete twelve-plan ledger across all three providers. Filter by company or click any column header to sort by price, hard floor, realistic value, max cap, API credits, or five-hour lockout policy.</figcaption>
</figure>

Dollar sums still leave out a layer of exclusive software features that have no standalone SKU. On <a class="act" href="#ai-matrix" data-do="filter-anthropic">Anthropic</a>, that means native Excel and PowerPoint integration, Claude in Chrome, Cowork task hand-off, MCP connectors, and dedicated Fable 5.2 quotas on Max and Ultra. On <a class="act" href="#ai-matrix" data-do="filter-openai">OpenAI</a>, it means 8× Ultrafast inference (Codex on Pro 200; full Astra and Sol on Pro 500), overnight Pulse briefings, Maximum Deep Research, persistent sub-agents, and the ChatGPT Health medical sandbox. On <a class="act" href="#ai-matrix" data-do="filter-google">Google</a>, it means Gemini across Gmail, Docs, Sheets, and Slides, NotebookLM canvases up to 1,500 pages, Project Mariner browser agents, Project Genie 3D worlds on Ultra, external coding-agent routing from Antigravity, family sharing across six accounts, and 10 percent Google Store cashback on plans with 2 TB or more.

Put all twelve receipts side by side and the competition stops looking like a commodity race. Google is using its consumer balance sheet—storage, YouTube, smart-home cameras, Colab GPUs, and Veo filmmaking—to deliver an absolute retail surplus that pure-play AI labs cannot match. Anthropic is concentrating every subsidized dollar into coding throughput and frontier software engineering, winning pure compute per dollar at $20 and matching every cent back in API credits at $100 and $200. OpenAI is trading away consumer bundles and video after sunsetting Sora to sell matched API rebates, zero five-hour lockouts starting at $100, and the only 8× Ultrafast tier on the market at $500. The best deal depends less on which model leads a benchmark this week than on which of those three subsidies overlaps with bills you were already paying.

<details class="ais-methods" markdown="1">
<summary>Pricing sources, valuation formulas, telemetry assumptions, and JSON ledger</summary>

All subscription tiers, included perks, and API rate cards reflect published US pricing as of December 11, 2026 across Anthropic (`claude.com`), OpenAI (`openai.com` / `chatgpt.com`), and Google (`gemini.google` / `one.google.com` / Google AI Studio).

**Hard Retail Floor formulas:** Direct API credits are valued at face value ($100/$200 on Claude Max/Ultra; $100/$200/$500 on ChatGPT Pro 100/200/500; $10/$40/$100 on Google AI Pro / Ultra 5x / Ultra 20x). Cloud storage is priced at $5.00 per TB per month—matching Apple iCloud+ (2 TB $9.99, 6 TB $29.99, 12 TB $59.99) and Google One's former 5 TB standalone tier ($24.99)—yielding $3.99 for 400 GB (above Google One's $2.99 200 GB tier), $24.99 for 5 TB, $99.99 for 20 TB, and $149.99 for 30 TB. Google's legacy standalone 20 TB ($199.99) and 30 TB ($299.99) list prices are exposed as a sensitivity toggle in Figure 2 rather than folded into the baseline floor. Standalone consumer prices are $7.99/mo for YouTube Premium Lite (lower bound of $7.99–$8.99 US pricing), $26.99/mo for YouTube Premium Family (post-early-2026 US rate), $9.99/mo for Google Health Premium, $10.00/mo and $20.00/mo for Google Home Premium Standard and Advanced, and $9.99 per 100 units ($49.99 per 500 units) for Google Colab Pay-As-You-Go compute units ($19.98 / $99.98 / $199.96 for 200 / 1,000 / 2,000 units; Colab Pro+ blended pricing at $49.99/600 units would be $16.66 / $83.32 / $166.63). Google Workspace AI is excluded from the Hard Floor to avoid double-counting storage bundled inside Workspace Business Standard ($14.00/mo annual, $16.80/mo flexible).

**Multimodal & video valuation:** Vertex AI lists Veo 3.1 Lite (720p) at $0.05/sec ($0.40 per 8-second clip). Inside Google Flow, Veo 3.1 Lite costs 10 credits per clip on Plus/Pro ($0.04/credit) and 5 credits per clip on Ultra ($0.08/credit). Realistic Flow values use the conservative $0.04/credit base rate ($8 / $40 / $400 / $1,000 for 200 / 1,000 / 10,000 / 25,000 credits); max Flow values apply Ultra's 5-credit discount ($800 / $2,000). OpenAI Sora consumer and API products were shut down in April and September 2026 respectively ($0). GPT Image 2.6 averages ~$0.08/image ($0.02–$0.21 range) and `gpt-realtime-2.1` Voice averages ~$0.05–$0.25/min.

**Compute telemetry & caching model:** Uncached weekly ceilings draw from Wokey and Remy subscription tracking scaled by $$52 / 12 \approx 4.333$$ weeks per month: Claude Pro (~25.9M tok/wk ≈ $170/wk = $737/mo), Claude Max (~103M tok/wk ≈ $785/wk = $3,400/mo), Claude Ultra (~209M tok/wk ≈ $1,590/wk = $6,892/mo), ChatGPT Plus (~6.4M tok/wk ≈ $53/wk = $230/mo), ChatGPT Pro 200 (~$1,000/wk = $4,330/mo), Google AI Pro (~$121/wk Neon/Hydrogen = $524/mo; ~$40/wk Carbon-weighted = $173/mo), and Google AI Ultra 20x (~$2,190/wk Neon/Hydrogen/Antigravity = $9,483/mo). ChatGPT Pro 100 (~5× Plus plus Astra reasoning uplift ≈ $1,400/mo) and Pro 500 (~25–50× Plus ≈ $10,800/mo) and Google AI Ultra 5x (5× Pro ≈ $2,620/mo) are scaled from tier multipliers. In Figure 3, effective monthly spend is modeled for an 80/20 input/output coding mix (where outputs carry a 5× price ratio, representing ~55% of uncached cost) as:

$$V_{\mathrm{eff}} = V_{\mathrm{max}} \cdot u \cdot \bigl(0.55 + 0.45(1 - 0.95\,h)\bigr)$$

where $$u$$ is weekly quota utilization and $$h$$ is the prompt cache hit rate.

[Structured dataset (JSON)]({{ '/assets/data/ai-subscriptions/plans.json' | relative_url }})

</details>
