---
layout: post
title: "How I’d build an airline pricing analysis product"
summary: "Two price comparisons on the same flight give opposite answers. Both use the same fares."
description: >-
  The schemas, calculations and query paths I’d build for an airline pricing
  product, from supplier queues to anomaly detection and an analyst’s review.
image: /assets/social/turning-millions-of-fare-searches-into-a-pricing-alert.png
date: 2026-10-26 21:00:00 -0400
excerpt: >-
  One fictional flight, followed through a pricing data pipeline.
  How I’d collect offers, model comparable prices, detect changes
  and make the evidence easy to query.
tags: [flights, airlines, pricing, data-engineering, anomaly-detection]
styles:
  - /assets/css/quiet.css
  - /assets/css/fare-system.css?v=20270101.1
scripts:
  - /assets/js/fare-anomaly.js?v=20261027.2
  - /assets/js/fare-system-dashboard.js?v=20261224.1
  - /assets/js/fare-system-live.js?v=20270101.1
---

Are we cheaper than the competition? I can give you two opposite answers for the same flight without changing a single price.

Take a fictional flight, **A → B on November 17**. On **October 27**, twenty-one days before departure, our economy fare is **$240**. A competitor sells discount economy for **$220** and regular economy for **$270**. Hold our fare against <a class="act" href="#fs-ask" data-fare="discount">one</a>, then <a class="act" href="#fs-ask" data-fare="regular">the other</a>.

<figure class="fig wide quiet fs-ask" id="fs-ask">
<div class="fs-ask-body"></div>
<figcaption>Three economy fares for the same made-up flight, on the same day. Tap either of theirs.</figcaption>
</figure>

Which one should our revenue-management team use to judge our price? Working on airline pricing taught me to check what each fare buys, when we saw it and which taxes it includes. Here’s how I’d build a product that lets an analyst check all three. I’ll use generic names for the components.

## 1. Collect once, keep the evidence

I’d store collection definitions in Postgres: route, departure range, cabin, trip type, country of sale, sources, freshness limit and delivery deadline. The system expands each one into dated queries, merges duplicates, and keeps a separate table of which collections own each query. That way two teams asking for the same public search share one supplier call.

Each provider gets its own queue, a rate limit and a cap on parallel requests. Workers fetch the replies, and a parser for each provider turns them into one common offer format. I’d retain raw replies in object storage for parser replay, with normalized offers in a short-lived Redis cache. Reusing a cached result must preserve its original observation time.

<figure class="fig wide fs" id="fs-collect">
{% include fare-system/intake.html %}
<figcaption>Merged watchlists share source calls; cached replies retain their original observation times.</figcaption>
</figure>

A retry checks prior success and the deadline before choosing a substitute. Invalid currency or an unparseable price goes into a rejection log. It must never become a zero-dollar fare.

## 2. Build an offer table with a precise grain

Each row of the central table would describe **one itinerary offer, from one source, at one observation time**. I’d keep monetary amounts as decimal values or integer minor units, along with currency, tax basis, product group, booking class and fare restrictions. I’d group similar bundles sold under different names so analysts can compare them across airlines. Two bundles in the same group can still have different benefits.

A batch job joins offers to collection ownership, run metadata, exchange rates, city mappings and product mappings. It keeps the UTC observation time separate from the customer’s local reporting date. I’d partition the Parquet files by customer and reporting date, cluster them by route, and compact small files, rather than creating a partition for every search.

<figure class="fig wide fs" id="fs-commit">
{% include fare-system/storage.html %}
<figcaption>Compare what one row means in each table. Exports and analytics share the same cleaned offers before they go their separate ways.</figcaption>
</figure>

Customer exports get their own format, destination and release-delay policy. Analytics jobs track completion per batch and report late inputs. I’d avoid treating an export’s delivery time as the analytics completion signal.

## 3. Build a market view, then a detector

I’d group by route, departure, stops, cabin and trip type, including stay length for return trips. Within one collection run, compute minimum fares per cell, airline and product group. Convert currency on a declared basis; a return fare can be halved for a one-way equivalent, while retaining its trip and stay-length group.

The comparison rule from the opening question matters here. We can use <a class="act" href="#fs-compare" data-policy="any">the lowest product</a>, match <a class="act" href="#fs-compare" data-policy="matched">the same group</a>, or use a cheaper alternative when it beats our fare. Below, changing the rule changes a **$20 disadvantage into a $30 advantage**, so I’d store the selected product and rule with every result.

<figure class="fig wide fs" id="fs-compare" data-workspace="{{ '/assets/data/fare-system/workspace.json?v=20261027.2' | relative_url }}">
{% include fare-system/signals.html %}
<figcaption>Switch the comparison rule: the same flight changes position. Reviews track the discount product against its own history.</figcaption>
</figure>

How do we tell whether a price change is unusual? I’d first ask what I’d expect that product to cost in the same market, on the same weekday, with the same number of days left before departure. The prototype takes the median price from eight matching weekdays. To get a range around that forecast, it looks at how far off it was on fifty-six earlier occasions, each time using only what it knew then. Today’s price never sets its own threshold.

Our competitor’s **$220** offer is **$15 below its $235 expected price**. That differs from its $20 gap to us. I’d require a move of at least $10 or 3%, whichever is larger, confirmed by two of the latest three observations in the same direction. Those must be at least ten minutes apart and no more than 45 minutes old, with the latest no more than 15. Stale data, a missing selected source or changed product scope stops the pricing decision. Duplicate cache reads cannot provide extra confirmations.

Configured fare/class benchmarks remain separate. A $15 gap rule can match a perfectly ordinary price; that alone should not create an anomaly.

## 4. Let the analyst inspect the move

I’d build two read paths: route prices across departure dates from partitioned Parquet, and one departure’s observation history from a time-series table. The API checks customer access, resolves an explicit observation cutoff, and returns the data with its coverage and comparison rule. A small Parquet response lets DuckDB-WASM do the filtering in the browser.

Here is that flight up close. With <a class="act" href="#fs-product" data-evidence="single">one fresh check</a> the detector waits for a second. Give it <a class="act" href="#fs-product" data-evidence="stale">a stale quote</a> or <a class="act" href="#fs-product" data-evidence="missing">no reply</a> and it declines to decide.

<figure class="fig wide fs" id="fs-product">
{% include fare-system/investigate.html %}
<figcaption>The same competitor fare under four kinds of evidence. The price gap alone cannot confirm an alert.</figcaption>
</figure>

To diagnose a move, I’d join shopping results to published fares and check the restrictions the data supports. Our published $210 fare clears a fourteen-day advance-purchase check. Other restrictions, a comparable tax basis and seats available in that booking class—the fare’s inventory bucket—still need checking before anyone can treat $210 as sellable.

I’d audit planned, received, accepted, packaged and delivered work separately, comparing expected work with actual results. Failed jobs go to a holding queue where they can be inspected and retried, and supplier failures stay distinct from genuinely empty results. A missing competitor reply reduces coverage; it does not mean their price stayed unchanged.

I’d ship collection, exports and history first. Before I ship alerts, I want to be able to reproduce yesterday’s warning from yesterday’s data, right down to which economy fare we compared. That’s the first thing I’ll need when someone asks why the alert fired.
