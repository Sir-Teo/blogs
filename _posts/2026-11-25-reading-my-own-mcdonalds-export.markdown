---
layout: post
title: "Reading my own McDonald’s export"
summary: "Seventy-one meals in fifteen states gave me a map of where I lived and where I went on weekends."
series: exports
description: >-
  71 McDonald’s meals across 36 restaurants and 15 states, rebuilt from a
  privacy export, with coupon tiers and a model 100% sure I will buy cake.
tags: [mcdonalds, food, personal-data, data-visualization]
image: /assets/social/reading-my-own-mcdonalds-export.png
date: 2026-11-25 12:00:00 -0500
excerpt: >-
  McDonald’s sent me a 259-page privacy report and 674 Mixpanel events covering
  four years and 71 meals across 15 states: three cities I lived in, two
  different eating clocks, what was on my tray, and the coupons that got
  smaller.
styles:
  - /assets/css/mcdonalds.css
scripts:
  - /assets/js/mcdonalds.js
---

Connect the McDonald’s restaurants I visited in order, and you get a line **23,812 miles** long. I could pick out my weekend trips from a list of places where I stopped for food.<span data-hunt="fries"></span> <a class="act" href="#mcd-atlas" data-do="play-trip">Play the 71 stops</a> and watch the states fill in.

<figure class="fig wide mcd" id="mcd-atlas" data-mcd="atlas" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 470px">
  <div class="mcd-body"></div>
  <figcaption>Every stop in order, from June 2024 to November 2026. Blue dots are near where I lived, amber ones are trips, and a bigger dot means more visits. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a dot to read about it, or drag the slider. Greater Boston’s seven restaurants share one dot.</figcaption>
</figure>

McDonald’s sent me a 259-page PDF and 674 rows from Mixpanel, the service its app uses to log what people tap. Together they cover four years and **71 meals across 36 restaurants in 15 states**. The 70 orders in the sales records came to $657.66. One Virginia highway stop shows up only in the loyalty records, which brings the total to **$667.85**.

Every figure runs in the browser on one cleaned file that leaves out my email, birthday, account IDs, device tokens, street addresses, and Greater Boston suburbs. I counted orders in any of the three areas I’ve lived in as “home,” even on a return visit. Everywhere else counts as “on the road.”

## 23,812 miles across fifteen states

That total is 41 hops in straight lines over the globe, nearly one lap around the equator. Away from my three home areas, the dots are weekend drives and flights. <a class="act" href="#mcd-atlas" data-do="trip-maine">Maine and the White Mountains</a> has Calais, on the Canadian border, and a July 12 double-header: Gorham at 8:59 am, North Conway at 3:15 pm. The others include Virginia Beach, Painesville in Ohio, Utica, Space Center Houston, Douglas in Wyoming, and Hinckley in Minnesota.

Two stops stand out. On February 15, 2026, I broke a 75-day dry spell at <a class="act" href="#mcd-atlas" data-do="trip-chicago">McDonald’s headquarters in Chicago</a> ($8.99), where I ordered Spain’s Chocolate Hazelnut McPops. Eight months later I went four times in 72 hours to <a class="act" href="#mcd-atlas" data-do="trip-lax">Store #7889 near LAX</a>. It’s the only restaurant on my list that McDonald’s runs itself, and its 2,688 points are counted in a ledger of their own.

Mixpanel tried to draw this map too. It guesses where a phone is from its network. Of the 33 visits I could match, it put me <a class="act" href="#mcd-atlas" data-do="ip-ghosts">in the wrong state 13 times</a>. Once I was ordering in Boston and it had me in San Diego, **2,579 miles** away.

## Four years, three cities, seventy-one meals

<figure class="fig wide mcd" id="mcd-journey" data-mcd="journey" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 350px">
  <div class="mcd-body"></div>
  <figcaption>Above the line: marketing pushes before my first meal (pale), then meals at home (blue) and on the road (amber). Below it: what I spent each month, and the running total up to $667.85. <span class="only-hover">Drag across any span of months</span><span class="only-touch">Tap or drag across months</span> to add them up.</figcaption>
</figure>

The first two years are empty. I opened the account on August 27, 2022 and bought nothing for <a class="act" href="#mcd-journey" data-do="era-dormant">663 dormant days</a> while McDonald’s sent me **83 marketing pushes**. There were 25 for `FreeFriesFriday`, others for the Packers and for Fairmont State basketball, and two were labeled `SAUCEBOSS_GENZ_HYPEBEAST`.

After my first Manhattan kiosk purchase on June 20, 2024 ($9.99), I turned pushes off <a class="act" href="#mcd-journey" data-do="replay-17s">17 seconds later</a>. I haven’t had a marketing push since. The log kept going without them: 64 entries marked `OAS`, five pop-ups inside the app, four order-ready pings, and one engineer’s test that got out (`Random_bucket_number_test_AK`).

Then come the three cities where I lived. <a class="act" href="#mcd-journey" data-do="era-nyc">New York and Jersey City</a> (2024, 16 orders) was my $5 Meal Deal era, averaging $7.57. In <a class="act" href="#mcd-journey" data-do="era-philly">Philadelphia</a> (2025, 22 orders) my regular dinner went up to $11.78, and one June week I went four times. After a 75-day winter break, <a class="act" href="#mcd-journey" data-do="era-boston">Greater Boston and the 2026 road trips</a> brought 33 orders, half of everything I’ve spent, in ten months.

## Two clocks: Wednesday dinners at home, Sunday breakfasts on the highway

<figure class="fig wide mcd" id="mcd-rhythm" data-mcd="rhythm" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 365px">
  <div class="mcd-body"></div>
  <figcaption>Two 24-hour dials in each restaurant’s local time, home in blue and the road in amber, with the days of the week below. <span class="only-hover">Move over</span><span class="only-touch">Tap</span> either dial to turn both hands, or pick a weekday to see only that day. Four orders have no hour and count only in the bars.</figcaption>
</figure>

Near home (45 orders), McDonald’s is a weeknight dinner. **26 of the 27 orders between 6 and 8 pm** are there, and <a class="act" href="#mcd-rhythm" data-do="clock-wed">Wednesday</a> is its busiest day (13 orders, 11 near home). There isn’t a single breakfast.

On the road (26 orders), the clock flips. All **3 breakfasts** and **11 of the 16 orders between 11 am and 1 pm** are there, and <a class="act" href="#mcd-rhythm" data-do="clock-sun">Sunday</a> is the busiest day overall (18 orders, 12 on the road). Neither dial has an order between 11 pm and 7 am. <a class="act" href="#mcd-rhythm" data-do="clock-sweep">Run both clocks</a> and watch lunch fill one side and dinner the other.

## What is actually on my tray

<figure class="fig wide mcd" id="mcd-menu" data-mcd="menu" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 380px">
  <div class="mcd-body"></div>
  <figcaption>Eleven of the 18 product categories in the export. The ring around each one shows how often I ordered it, and a line joins two with the same count. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> any item, or switch to the last 90 or 30 days.</figcaption>
</figure>

I ordered nuggets 27 times in the last 365 days, and sauce 27 times. My tray averaged 3.3 items, seven at most, and <a class="act" href="#mcd-menu" data-do="tray-nuggets">the same four things</a> kept turning up: 29 soft drinks, 28 fries, 27 nuggets, 27 sauces.

I could also spot <a class="act" href="#mcd-menu" data-do="tray-value">the $5 meal</a> in the data: 16 McDoubles and 16 “Cross Menu Product Bundles.” Across the whole account, seven receipts came to exactly $5.00.

The edges of the tray hold the exceptions. There were eight McFlurries. McDonald’s ranks one of them, the `Mini Derpy McFlurry`, a tie-in with Netflix’s *KPop Demon Hunters*, as the item most relevant to me. There were three <a class="act" href="#mcd-menu" data-do="tray-breakfast">road-trip breakfasts</a>, each with a McMuffin and a hash brown, and the <a class="act" href="#mcd-menu" data-do="tray-hq">Spanish McPops</a> from Chicago. I also won three Monopoly prizes, including two months of Peacock.

And 17 times I bought <a class="act" href="#mcd-menu" data-do="tray-ops">Restaurant Operations</a>, which seems to be where bag fees and Philadelphia’s soda tax go.

The median order was **$9.99** and the largest $18.79, in Manchester, Connecticut. One table, `Customer Insights`, also says what McDonald’s made on me: $455.33 of gross profit on $622.75 of sales, or **73.1%**.

## Playing the coupon game — and getting taxed for winning

<figure class="fig wide mcd" id="mcd-deals" data-mcd="deals" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 390px">
  <div class="mcd-body"></div>
  <figcaption>Thirty months of coupons above my visits. McFlurries and 10-piece nuggets went from 50% off to 40%, the 20-piece and 6-piece from 40% to 30%. <span class="only-hover">Move across</span><span class="only-touch">Drag across</span> the months to see each coupon and its code name.</figcaption>
</figure>

I used a deal on **80%** of home orders (36 of 45) but only **52%** of road orders (13 of 25). My favorite was `$1.99 any size Fries`.

The monthly coupons come with a code name, and the code name has my tier in it. From <a class="act" href="#mcd-deals" data-do="bau-low">April through August 2025</a> I was `LOW`, and got **50% off** McFlurries and, from June, 10-piece nuggets. In <a class="act" href="#mcd-deals" data-do="bau-hm">October 2025</a>, while I was still in Philadelphia, I became `H/M`, and every one of these coupons was worth **10 points less**.

`LOW` came back in only two months, November 2025 and March 2026, and those are two of the three months since then when I didn’t visit at all. Perhaps visiting less earns the better coupon. <a class="act" href="#mcd-deals" data-do="sweep-bau">Run through the 30 months</a> and watch the two lines against the bars.

On May 4, 2026, the rewards got more expensive nationwide too. Large fries went from 4,500 to **5,000 points** under the same reward number, medium fries from 3,000 to 3,500, and 10-piece nuggets from 6,000 to 7,000.

My points add up to the last one. I earned 66,701, spent 50,000 on 12 rewards and let 538 expire, which leaves **16,163**.

## 174 seconds at the kiosk, and four glitches in the app

<figure class="fig wide mcd" id="mcd-kiosk" data-mcd="kiosk" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 310px">
  <div class="mcd-body"></div>
  <figcaption>Four visits, event by event. Press Play, tap the phone to step, or drag the slider. Blue events were logged by my phone, amber ones by McDonald’s server.</figcaption>
</figure>

Of the 63 visits in `Customer Insights`, **59 were at a kiosk**, one was a mobile order, and none was paid in cash. From scanning my code to paying takes me **174 seconds** at the median. My quickest was 79 seconds near LAX, and my slowest 353 in North Conway.

Four phone replays show why I stick to kiosks. On November 10, <a class="act" href="#mcd-kiosk" data-do="sess-googleplus">signing in threw `Error 41484`</a>: *“The user is already registered using Googleplus, please use Googleplus to login.”* Google+ had been closed for seven and a half years.

On April 8, a *HUNTR/X* pop-up led to <a class="act" href="#mcd-kiosk" data-do="sess-mobile">my only mobile order</a>. It gave me two `CART_INVALID_ITEMS` errors and logged the meal at **1,580,000 calories**. The order number, 2528362374, was too big for the space it was given, and came out as **−1766604922**. I tried the phone twice more, on <a class="act" href="#mcd-kiosk" data-do="sess-bailout">August 30 in Boston</a> and <a class="act" href="#mcd-kiosk" data-do="sess-lax">October 13 near LAX</a>. Both times I gave up and paid at the kiosk.

## 100% sure I’ll buy cake — and every penny accounted for

<figure class="fig wide mcd" id="mcd-mirror" data-mcd="mirror" data-src="{{ '/assets/data/mcdonalds/overview.json' | relative_url }}" style="--reserve: 430px">
  <div class="mcd-body"></div>
  <figcaption>McDonald’s two guesses for each category, and what I ordered. Anything I buy in the next 30 days I’ve also bought in the next 90, so the filled dot should never be right of the hollow one. Where it is, the row is red. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a row to read it.</figcaption>
</figure>

McDonald’s uses seven models to score me. The one for lifetime value calls me **`Can’t Lose`**, marks me `Downgraded`, and expects $76.91 from me in six weeks.

Others guess how likely I am to buy from each category. They’re surest about cake: **100%** in the next 30 days. I haven’t bought one all year. Those Spanish McPops from Chicago probably set it off. <a class="act" href="#mcd-mirror" data-do="ml-real">Sort by what I bought</a> and watch cake fall.

The guess for the next 90 days is 99%, which can’t be right either. If I buy a cake within 30 days, I’ve bought it within 90. <a class="act" href="#mcd-mirror" data-do="ml-odd">Five of the 17 categories</a> are the wrong way round like this. Coffee is the worst, at 52% and then 32%, on one cup all year.

The chance that I <a class="act" href="#mcd-mirror" data-do="ml-churn">stop coming</a> reads 6% and then 3%, also backwards if it means leaving within that time. And the model for occasions gives my most common one, `Dinner on the go` (9 visits), 51%, while `Casual breakfast` (3 visits) gets 94%.

The accounting, meanwhile, doesn’t miss a nickel. Every cent I spend before tax should earn a point, so I checked the 69 orders that have both a price and points. On 48 they match. The other **21 are all short by a local fee** that earns nothing. All 15 Philadelphia orders are off by 39, 60 or 78 points, the city’s drink tax of 1.5¢ an ounce. Three near LAX are off by 10, California’s 10¢ bag. Three in Boston are off by 5, a 5¢ bag.

I can recognize my week in four years of orders. Wednesday is nuggets and fries near home. Sunday is breakfast on the interstate. I remember to use a coupon 70% of the time. The same system that can account for a five-cent bag is certain I’ll buy cake.

<details class="mcd-methods" markdown="1">
<summary>Sources, privacy firewall, and methods</summary>

This post combines two November 2026 exports: McDonald’s 259-page Access & Portability PDF (1,218 sections, August 27, 2022–November 22, 2026) and its Mixpanel CSV export (674 events across 253 columns, November 24, 2025–November 24, 2026: 580 iPhone client events and 94 mParticle server events).

Raw exports stay out of git. Before writing [`assets/data/mcdonalds/overview.json`]({{ '/assets/data/mcdonalds/overview.json' | relative_url }}), `_tools/mcdonalds-demo/build_data.py` strips all personal identifiers (name, email, DOB, customer/account/DCS IDs, device IDs, push tokens, reference IDs, and street addresses) and folds all seven Greater Boston restaurants and suburban IP readings into `Greater Boston, MA`.

The export’s seven tables stop on seven different dates, from a `Test & Learn` table last touched on October 25, 2022 to Mixpanel on November 24, 2026. Counts of what I bought are totals for each category, so they don’t say which items shared a receipt.

The state outlines on the map are Natural Earth’s, in the public domain. Distances are great circles between restaurants.

Every order timestamp is converted from UTC to its restaurant’s local IANA time zone (`America/New_York`, `America/Chicago`, `America/Denver`, or `America/Los_Angeles`). Four orders posted their points on a later day than the meal, so they keep their business date and have no hour.

The main totals are checked by `_tools/mcdonalds-demo/verify.py`, and every figure was checked on desktop and phone sizes.

</details>
