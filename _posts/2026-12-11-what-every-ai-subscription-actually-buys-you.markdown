---
layout: post
title: "What every AI subscription actually buys you"
description: >-
  I priced every perk, credit, and token quota in twelve paid consumer AI plans
  from Google, Anthropic, and OpenAI, from $5 to $500 a month.
tags: [claude, chatgpt, gemini, pricing, api-credits, subscriptions]
image: /assets/social/what-every-ai-subscription-actually-buys-you.png
date: 2026-12-11 11:30:00 -0500
excerpt: >-
  A $19.99 Google AI Pro plan bundles $83.95 of standalone services before you
  send a single prompt, while $100 to $500 plans from Anthropic and OpenAI hand
  every dollar right back in API credits. I sat down and priced twelve plans down
  to the penny.
styles:
  - /assets/css/ai-subscriptions.css
scripts:
  - /assets/js/ai-subscriptions.js
---
Which of these do you already pay for? Tap them, and see what each AI plan would really cost you.

<figure class="fig wide ais ais-open" id="ai-bills" data-ais="bills" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 560px">
  <div class="ais-body"></div>
  <figcaption>US list prices on December 11, 2026. Each plan’s fee, minus the bills it would replace. The red mark is the full fee, and green means the plan replaces more than it costs. API credits only pay for that company’s own API. Pro 500 runs off the scale.</figcaption>
</figure>

Tap <a class="act" href="#ai-bills" data-do="google">storage, YouTube, Health, Home and Colab</a> and Google’s $19.99 plan leaves you $38.97 a month ahead. Tap <a class="act" href="#ai-bills" data-do="api">$200 of API calls</a> and four plans from Anthropic and OpenAI drop to nothing. Now try to make Claude Pro or ChatGPT Plus move.

I pay for AI subscriptions every month, and after pulling apart my [OpenAI export]({{ site.baseurl }}{% post_url 2026-11-15-reading-my-own-openai-export %}) and [Google export]({{ site.baseurl }}{% post_url 2026-11-24-reading-my-own-google-export %}) I started wondering what all those monthly fees are actually buying. On paper the plans look comparable: a budget tier, a $20 tier, a $100 tier, a $200 tier. Once you open the receipts, though, the numbers get weird fast.

A $19.99 [Google AI Pro](https://gemini.google/subscriptions/) plan ships with $83.95 in standalone retail perks before you type a single prompt. Meanwhile, [Claude Ultra](https://claude.com/pricing) and [ChatGPT Pro 200](https://openai.com/chatgpt/pricing/) charge $200 a month and immediately hand you $200 back in developer API credits. None of these plans are priced like normal software anymore. So I priced every item inside twelve paid consumer plans from Google, Anthropic, and OpenAI as of December 2026, keeping hard retail goods separate from soft token quotas so the math can’t lie.

## Three ways to measure a subscription

<figure class="fig wide ais" id="ai-landscape" data-ais="landscape" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 501px">
  <div class="ais-body"></div>
  <figcaption>Each ball is a plan. The floor of the cube has the monthly price (X) and the value of its compute and media (Y), both on log scales. Height is the hard retail floor (Z). Drag to turn the cube, or tap a ball to see its receipt. 2D Frontier and Stacked Bars show the same plans flat.</figcaption>
</figure>

The easiest way to fool yourself on AI pricing is to lump cash-equivalent perks and theoretical rate limits into one number. I kept them in three separate buckets instead. The **hard retail floor** only counts things you could otherwise buy off the shelf for a published price: API credits, cloud storage at the standard $5 per terabyte consumer rate, YouTube Premium, Google Health Premium, Google Home Premium, and [Google Colab](https://colab.research.google.com/signup) GPU units. On top of that sits **realistic power use** (what an active daily user actually burns across media and coding agents), and above that sits the **max cap ceiling** (exhausting every quota at official API list prices).

Drag the 3D cube above to see how cleanly the three companies pull apart in space. Every Anthropic and OpenAI plan under $100 sits flat on the `Z = $0` floor, while Google’s plans float high on tall vertical stems. Switch to <a class="act" href="#ai-landscape" data-do="layer-hard">Hard Floor</a> and only three plans in the entire market sit at zero: ChatGPT Go, ChatGPT Plus, and Claude Pro. Google AI Pro clears 4.20× its own sticker price in hard retail goods alone, and jumps to 5.04× if you flip on <a class="act" href="#ai-landscape" data-do="toggle-annual">annual billing</a> ($16.67 a month).

If you want to read exact return multiples at a glance, flip to the <a class="act" href="#ai-landscape" data-do="view-scatter">2D Frontier</a>. Every diagonal ray marks a constant return from break-even up to 50×. On realistic use, <a class="act" href="#ai-landscape" data-do="plan-google-ai-ultra-20x">Google AI Ultra 20x</a> climbs all the way to $3,982 a month (19.9×), while <a class="act" href="#ai-landscape" data-do="plan-chatgpt-go">ChatGPT Go</a> barely clears break-even at $18 (2.25×).

## Where each dollar actually goes

<figure class="fig wide ais" id="ai-anatomy" data-ais="anatomy" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 464px">
  <div class="ais-body"></div>
  <figcaption>The fee is on the left and what it buys is on the right, one price tier at a time. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a plan or a category to follow its money. From the $100 tier up, two switches try Google’s old $10/TB storage prices and Ultra’s half-price Veo 3.1 Lite clips.</figcaption>
</figure>

Watching the money fan out inside a single price tier makes the bundling gap hard to unsee. Start on the <a class="act" href="#ai-anatomy" data-do="20-hard">$20 tier with Hard Floor</a> turned on. Claude Pro and ChatGPT Plus have nothing flowing out at all. Google AI Pro splits one $19.99 pipe into six separate retail streams: $10 in Gemini API credits, 5 TB of family cloud storage ($24.99, the same $5 per terabyte Apple charges for the iCloud+ storage that holds my [Apple Photos library]({{ site.baseurl }}{% post_url 2026-12-01-reading-my-own-apple-photos-library %})), YouTube Premium Lite ($8.99), Google Health Premium ($9.99), Google Home Premium Standard ($10), and 200 Colab GPU units ($19.98).

Checking those line items turned up two things I hadn’t realized had changed this year. Google stopped selling standalone consumer storage above 200 GB, folding everything from 2 TB to 30 TB into AI plans. I priced Ultra’s 20 TB and 30 TB tiers conservatively at $5 per terabyte ($99.99 and $149.99), though you can toggle <a class="act" href="#ai-anatomy" data-do="legacy-storage">Legacy Storage</a> to see what happens under Google’s old $199.99 and $299.99 list prices. Over at OpenAI, Sora is gone: they shut down the consumer video app in April and turned off the Sora 2 API in September, and they folded the standalone Atlas browser back into ChatGPT Work. That drops OpenAI’s bundled video line to $0 everywhere and leaves Google Flow as the only video generator left in the race.

The weirdest mismatch is down in the <a class="act" href="#ai-anatomy" data-do="budget-hard">Budget bracket</a>. Google AI Plus is $4.99, ad-free, throws in 400 GB of storage plus 200 Flow credits (20 Veo 3.1 Lite clips, worth $8 at Vertex AI API rates), and runs Gemini 4 Hydrogen ($1.50/$7.50 per million tokens). ChatGPT Go costs $8.00, can show ads in the US, and keeps you on GPT-6 Luna ($0.10/$0.50 per million tokens). Up at the <a class="act" href="#ai-anatomy" data-do="200-real">$200 tier</a>, flip on <a class="act" href="#ai-anatomy" data-do="veo-discount">Ultra 5-cr Veo</a>: Google AI Ultra 20x cuts Veo 3.1 Lite from 10 credits a clip down to 5, turning its 25,000 monthly Flow credits from $1,000 into $2,000 of Vertex AI video value on top of $506.93 in hard retail perks.

## Why 47× token multipliers shrink in real life

<figure class="fig wide ais" id="ai-compute" data-ais="compute" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 486px">
  <div class="ais-body"></div>
  <figcaption>A month of each plan’s quota, priced at API rates. The square-root axis lets $20 and $500 plans share one frame. The pale bar is the ceiling with no caching. The solid bar is what you’d actually use, and it follows the two sliders. The red mark is the fee. Notches mark plans with a five-hour limit.</figcaption>
</figure>

On paper, a $20 Claude Pro plan returning $737 of API compute (37×) or a $200 Google Ultra 20x plan returning $9,483 (47× in compute alone) sounds too good to be true. Those numbers come from independent quota trackers like [Wokey](https://wokey.ai/) and Remy running real accounts against official uncached API rate cards: roughly $170 a week on Claude Pro (25.9 million tokens), $53 a week on ChatGPT Plus (6.4 million tokens), $121 a week on Google AI Pro’s Neon and Hydrogen pool, $1,590 a week on Claude Ultra, and $2,190 a week on Google Ultra 20x inside Antigravity.

In practice, you never capture the full uncached ceiling. You sleep, you have meetings, and even heavy days usually sit around 30 to 45 percent of it. Coding agents also re-read the same repo context on almost every turn, and **prompt caching** (reusing an already-processed prefix on the server) cuts the price of those reads by 90 to 97.5 percent across all three providers.

Snap the sliders to <a class="act" href="#ai-compute" data-do="uncached">Uncached Max</a> and then drop back to <a class="act" href="#ai-compute" data-do="cached-agent">Normal Dev (35% / 75%)</a>. Claude Pro’s $737 ceiling compresses to $175 in real cached API spend, and Google Ultra 20x drops from $9,483 to $2,255. That’s still a massive 9× to 11× subsidy over paying per token, which is why serious coding-agent users almost always subscribe before touching a raw API key.

Two catches sit right inside those tubes. Click <a class="act" href="#ai-compute" data-do="carbon-pool">Carbon Pool</a> to see what happens when you push a $19.99 Google AI Pro account onto Gemini 4 Carbon: the heavier quota weight cuts its ceiling from $524 down to $173 a month. And notice the dashed vertical gates etched across the bars: Claude Pro, Claude Max, ChatGPT Plus, and Google AI Pro all lock you out on rolling five-hour windows. OpenAI drops the five-hour wall starting at ChatGPT Pro 100, while Anthropic waits until verified Claude Ultra accounts at $200. Google never drops it: even AI Ultra 5x and Ultra 20x keep the five-hour window. You can also flip over to the <a class="act" href="#ai-compute" data-do="rate-card">API Price Spectrum</a> to compare all twelve December 2026 model rates side by side.

## The $200 API rebate and the rollover catch

<figure class="fig wide ais" id="ai-rebate" data-ais="rebate" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 492px">
  <div class="ais-body"></div>
  <figcaption>A year of API bills against two credits. At the top, the $200 from Anthropic or OpenAI, which expires every month. Below it, the $100 from Google Ultra 20x, which rolls over. Amber is credit that expired unused, and blue arcs carry leftover credit forward. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a month for its numbers.</figcaption>
</figure>

Once you cross $100 a month, the economics flip. Claude Max ($100) and Claude Ultra ($200) now hand back their full subscription price in Claude Platform API credits, and OpenAI does the same across ChatGPT Pro 100, Pro 200, and Pro 500. Google’s grants are smaller: $10 on AI Pro, $40 on Ultra 5x, and $100 on Ultra 20x, claimed inside Google AI Studio after a $5 prepay deposit.

If your API bill is steady, the math is absurd. Click <a class="act" href="#ai-rebate" data-do="steady-200">Steady Dev ($200/mo, 0% variance)</a> and both Claude Ultra and ChatGPT Pro 200 drop to a net cost of $0 a month. Every chat tab, Claude Code session, and Codex Ultrafast run is effectively free because you were going to spend that $200 on the API anyway.

The catch shows up the moment your usage gets lumpy. Switch to <a class="act" href="#ai-rebate" data-do="spiky-200">Spiky Builder ($200/mo average, 85% variance)</a> and watch the amber slices stack up across the quiet months. Side projects and research runs don’t burn the same token count every thirty days; you spend $90 in a quiet month and $410 during a launch week. Because Anthropic and OpenAI wipe unused subscription credits at the end of each billing cycle—and won’t let you spend them on consumer chat or Claude Code overages—a spiky builder loses $60 a month to expiration on a $200 plan. Google’s credits stay alive for twelve months, so the few dollars left over from a slow month carry forward and all $100 a month gets used. The grant is half the size, though, so even after losing $60 to expiration the $200 plans still net out cheaper here: $60 a month against $100.

## What the plans are actually worth to *you*

<figure class="fig wide ais" id="ai-calculator" data-ais="calculator" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 583px">
  <div class="ais-body"></div>
  <figcaption>Personal realized-value tuner capping every perk at what you’d actually use. Pick a persona or adjust the controls to watch all twelve plans spring-sort live by net monthly surplus, paired with a radial breakdown of where the top plan’s value comes from.</figcaption>
</figure>

A $506.93 hard retail floor is a fun headline, but it doesn’t pay your rent if you don’t own Nest cameras, never open Colab, already store photos elsewhere, and don’t generate video. What actually matters is **realized value**, where every bundled perk is capped by what you’d genuinely use. If you only need 2 TB of cloud storage, Google Ultra’s 30 TB vault is worth $10 a month to you, not $149.99.

Play with the presets and watch the leaderboard shuffle itself in real time. Tap <a class="act" href="#ai-calculator" data-do="coding-dev">Pure Coding Engineer</a> (zero storage, zero YouTube, $120/mo in API spend, heavy coding agents): Google’s consumer bundle disappears completely, and **Claude Ultra** (+$1,350/mo) and **Google AI Ultra 20x** (+$1,355/mo) end up in a five-dollar photo finish on pure coding compute and API credits. Tap <a class="act" href="#ai-calculator" data-do="family-user">Family &amp; Everyday</a> (5 TB storage, YouTube Family, Nest cameras, light coding) and Claude Max, Claude Ultra, ChatGPT Pro 200, and Pro 500 plunge into the red while **Google AI Pro** (+$170/mo, 9.5×) finishes within $3 of the $99.99 Google AI Ultra 5x at a fifth of the price.

Try <a class="act" href="#ai-calculator" data-do="api-founder">Solo AI Founder</a> ($250/mo API spend, heavy agents) and watch **ChatGPT Pro 200** edge into first place (+$1,190/mo), $1 ahead of Google AI Ultra 20x and $50 ahead of Claude Ultra, which matches its API rebate but has no voice or image generation. Switch to <a class="act" href="#ai-calculator" data-do="video-creator">AI Video &amp; Creative</a> or <a class="act" href="#ai-calculator" data-do="student">Budget Student</a> and Google pulls way back ahead, mostly because neither Anthropic nor OpenAI bundles storage, GPU notebooks, or video credits at all.

## The full twelve-plan ledger

<figure class="fig wide ais" id="ai-matrix" data-ais="matrix" data-src="{{ '/assets/data/ai-subscriptions/plans.json' | relative_url }}" style="--reserve: 544px">
  <div class="ais-body"></div>
  <figcaption>Every plan with its three values, API credit rule and five-hour limit. Filter by company, or tap a column header to sort. 12m credits roll over for a year, and 1m credits expire every month.</figcaption>
</figure>

Even a penny-accurate receipt leaves out software features that don’t have a standalone price tag. Filter to <a class="act" href="#ai-matrix" data-do="filter-anthropic">Anthropic</a> and you’re also getting native Excel and PowerPoint integration, Claude in Chrome, Cowork task hand-off, MCP connectors, and Fable 5.2 quotas on Max and Ultra. Filter to <a class="act" href="#ai-matrix" data-do="filter-openai">OpenAI</a> and you get 8× Ultrafast speeds (Codex on Pro 200; full Astra and Sol on Pro 500), overnight Pulse briefings, Maximum Deep Research, persistent sub-agents, and the ChatGPT Health medical sandbox. Filter to <a class="act" href="#ai-matrix" data-do="filter-google">Google</a> and you get Gemini inside Gmail, Docs, Sheets, and Slides, 1,500-page NotebookLM canvases, Project Mariner browser agents, Project Genie 3D worlds on Ultra, external coding-agent routing from Antigravity, six-person family sharing, and 10 percent Google Store cashback on plans with 2 TB or more.

Going through all twelve receipts changed how I think about picking a plan. I used to compare them on which flagship model topped a coding benchmark that week, which turns out to be only half the deal. Google is subsidizing AI with its consumer empire—storage, YouTube, smart-home cameras, Colab GPUs, and Veo video—at a scale a pure AI lab can’t easily copy. Anthropic is pouring its whole subsidy into coding-agent throughput and paying your $100 or $200 right back in API credits. OpenAI dropped video after shutting down Sora and leaned into matched API rebates, removing five-hour lockouts early at $100, and selling the only plan with Ultrafast on its flagship Astra model at $500. Whichever one is the best deal for you mostly comes down to which of those subsidies lands on bills you were already going to pay anyway.

<details class="ais-methods" markdown="1">
<summary>Pricing sources, valuation formulas, telemetry assumptions, and JSON ledger</summary>

All subscription tiers, included perks, and API rate cards reflect published US pricing as of December 11, 2026 across Anthropic (`claude.com`), OpenAI (`openai.com` / `chatgpt.com`), and Google (`gemini.google` / `one.google.com` / Google AI Studio). Google also sells AI Plus with 2 TB for $9.99 a month; I priced only the 400 GB version, which also comes with 50 Colab units a month ($5.00).

**Hard Retail Floor formulas:** Direct API credits are valued at face value ($100/$200 on Claude Max/Ultra; $100/$200/$500 on ChatGPT Pro 100/200/500; $10/$40/$100 on Google AI Pro / Ultra 5x / Ultra 20x). Cloud storage is priced at $5.00 per TB per month—matching Apple iCloud+ (2 TB $9.99, 6 TB $29.99, 12 TB $59.99) and Google One’s former 5 TB standalone tier ($24.99)—yielding $24.99 for 5 TB, $99.99 for 20 TB, and $149.99 for 30 TB. The 400 GB on AI Plus is the exception: I set it at $3.99, a dollar above Google One’s $2.99 200 GB tier, because small tiers cost more per terabyte. Google’s legacy standalone 20 TB ($199.99) and 30 TB ($299.99) list prices are exposed as a sensitivity toggle in Figure 2 rather than folded into the baseline floor. Standalone consumer prices are $8.99/mo for YouTube Premium Lite, $26.99/mo for YouTube Premium Family (both US prices since the April 2026 increase), $9.99/mo for Google Health Premium, $10.00/mo and $20.00/mo for Google Home Premium Standard and Advanced, and $9.99 per 100 units ($49.99 per 500 units) for Google Colab Pay-As-You-Go compute units ($19.98 / $99.98 / $199.96 for 200 / 1,000 / 2,000 units; Colab Pro+ blended pricing at $49.99/600 units would be $16.66 / $83.32 / $166.63). Google Workspace AI is excluded from the Hard Floor to avoid double-counting storage bundled inside Workspace Business Standard ($14.00/mo annual, $16.80/mo flexible).

**Multimodal &amp; video valuation:** Vertex AI lists Veo 3.1 Lite (720p) at $0.05/sec ($0.40 per 8-second clip). Inside Google Flow, Veo 3.1 Lite costs 10 credits per clip on Plus/Pro ($0.04/credit) and 5 credits per clip on Ultra ($0.08/credit). Realistic Flow values use the conservative $0.04/credit base rate ($8 / $40 / $400 / $1,000 for 200 / 1,000 / 10,000 / 25,000 credits); max Flow values apply Ultra’s 5-credit discount ($800 / $2,000). OpenAI Sora consumer and API products were shut down in April and September 2026 respectively ($0). GPT Image 2.6 averages ~$0.08/image ($0.02–$0.21 range) and `gpt-realtime-2.1` Voice averages ~$0.05–$0.25/min.

**Compute telemetry &amp; caching model:** Uncached weekly ceilings draw from Wokey and Remy subscription tracking scaled by $$52 / 12 \approx 4.333$$ weeks per month: Claude Pro (~25.9M tok/wk ≈ $170/wk = $737/mo), Claude Max (~103M tok/wk ≈ $785/wk = $3,400/mo), Claude Ultra (~209M tok/wk ≈ $1,590/wk = $6,892/mo), ChatGPT Plus (~6.4M tok/wk ≈ $53/wk = $230/mo), ChatGPT Pro 200 (~$1,000/wk = $4,330/mo), Google AI Pro (~$121/wk Neon/Hydrogen = $524/mo; ~$40/wk Carbon-weighted = $173/mo), and Google AI Ultra 20x (~$2,190/wk Neon/Hydrogen/Antigravity = $9,483/mo). ChatGPT Pro 100 (~5× Plus plus Astra reasoning uplift ≈ $1,400/mo) and Pro 500 (~25–50× Plus ≈ $10,800/mo) and Google AI Ultra 5x (5× Pro ≈ $2,620/mo) are scaled from tier multipliers. In Figure 3, effective monthly spend is modeled for an 80/20 input/output coding mix (where outputs carry a 5× price ratio, representing ~55% of uncached cost) as:

$$V_{\mathrm{eff}} = V_{\mathrm{max}} \cdot u \cdot \bigl(0.55 + 0.45(1 - 0.95\,h)\bigr)$$

where $$u$$ is weekly quota utilization and $$h$$ is the prompt cache hit rate.

[Structured dataset (JSON)]({{ '/assets/data/ai-subscriptions/plans.json' | relative_url }})

</details>
