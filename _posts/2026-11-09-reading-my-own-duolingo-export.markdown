---
layout: post
title: "Reading my own Duolingo export"
summary: "The first time I made Diamond, I earned 5,272 XP that week. The fourth time it took 266."
series: exports
description: >-
  Six years of Duolingo data: how a 2024 sprint to Diamond turned into a
  quieter habit that got there again for a fraction of the XP.
tags: [duolingo, language learning, personal data]
image: /assets/social/reading-my-own-duolingo-export.png
date: 2026-11-09 22:00:00 -0500
excerpt: >-
  I downloaded everything Duolingo keeps about me. 151 league weeks, 1,266
  store items, and 532 active days later: one big sprint, a long quiet
  habit, and a fourth trip to Diamond for a fraction of the XP.
styles:
  - /assets/css/duolingo.css
scripts:
  - /assets/js/duolingo.js
---

Duolingo sent me my avatar in nine different sizes. It took a little more digging to find out how often I actually study.

You can request a copy of the data Duolingo keeps about you. My zip held sixty files, mostly CSV tables and a few protobuf dumps. I kept coming back to three of them. One tracks my league week by week, one lists every item I activated in the shop, and one records my progress in Spanish.

I made the account on May 5, 2020. Then I didn't use it for three and a half years. Everything below comes from what happened after I came back.

The first time I made Diamond, the top league, I earned <a class="act" href="#duo-ladder" data-view="cost" data-week="2024-03-04">5,272 XP</a> that week. The fourth time it took <a class="act" href="#duo-ladder" data-view="cost" data-week="2026-09-27">266</a>.

Every figure runs in the browser on one aggregated file built from the export. The script that builds it keeps only dates, counts, tiers, and two months of lesson times. My email, IP addresses, device tokens, and birthdate are not in it.

## One sprint and a long tail

<figure class="fig wide duo" id="duo-run" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 350px">
<figcaption>Weekly XP bars and league tier across all 151 active weeks. <span class="only-hover">Hover or drag across a span of weeks</span><span class="only-touch">Tap or drag across weeks</span> to add up the XP. Switch to Calendar time to show the 3½-year gap between June 2020 and January 2024.</figcaption>
</figure>

On the calendar, the first thing you see is the <a class="act" href="#duo-run" data-view="calendar" data-week="2020-05-01">empty stretch</a>: two weeks in 2020 with zero XP, then nothing until January 9, 2024. The next day I paid for a month of Super.

Then came <a class="act" href="#duo-run" data-view="weeks" data-range="2024-01-01,2024-12-31">2024</a>. That year accounts for 99,018 of my 128,780 league XP, or 77% of six years. The <a class="act" href="#duo-run" data-view="weeks" data-week="2024-07-01">best single week</a> was 5,833 XP in early July. In 2025 I earned 18,630 XP all year, and so far in 2026 it's 11,132. The habit stuck around. The volume didn't.

## Climbing the ladder, again and again

<figure class="fig wide duo" id="duo-ladder" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 330px">
<figcaption>Every league week since January 2024 across the ten leagues and the Diamond Tournament, paired with total weeks spent at each tier. Bigger dots mean more weekly XP; blue dots promoted, amber dots demoted, and hollow dots stayed put. The last view keeps only the promotions and shows the XP each one took.</figcaption>
</figure>

Duolingo sorts you into a 30-person league every week. Finish near the top and you move up; finish near the bottom and you drop. When I came back I started in Bronze and <a class="act" href="#duo-ladder" data-span="2024-01-09,2024-03-11" data-week="2024-03-11">went up nine weeks in a row</a>, reaching Diamond on March 11. I lasted one week there. That ten-week run cost 40,705 XP, about 4,000 a week and more than 5,000 in three of them.

After that I settled into the middle. <a class="act" href="#duo-ladder" data-view="time">Amethyst</a> is where I spent the most weeks (34), and I ended up with 53 promotions against 44 demotions.

I touched Diamond for one week each in July 2024 and January 2026. The latest climb is the one I find more interesting. Starting in <a class="act" href="#duo-ladder" data-span="2026-08-02,2026-11-09" data-week="2026-10-05">August 2026</a>, I went from Ruby back to Diamond and into the Diamond Tournament. This week I'm in its third round. In March 2024 the week that got me into Diamond took <a class="act" href="#duo-ladder" data-view="cost" data-week="2024-03-04">5,272 XP</a>. In September 2026 the same promotion took <a class="act" href="#duo-ladder" data-view="cost" data-week="2026-09-27">266</a>. I was doing about a twentieth of the work. Either my leagues got much quieter, or the people around me were also coasting.

## 532 days

<figure class="fig wide duo" id="duo-calendar" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 350px">
<figcaption>One square per day from 2024 to 2026, shaded by how many store items I activated. <span class="only-hover">Hover or click</span><span class="only-touch">Tap</span> any day to see what I activated on it.</figcaption>
</figure>

I wanted a calendar with a square for every day I studied. The export has no daily XP log. It does have a date for every boost, timer, and pass I started, and most of those start just after a lesson. Counting those dates gives me 532 active days. If I finished a lesson without triggering an item, that day is missing, so the real number is probably higher.

The <a class="act" href="#duo-calendar" data-year="2024" data-day="2024-02-04">busiest day</a> was February 4, 2024, with eighteen items. The longest unbroken run is 33 days, ending March 13, 2024, two days after I reached Diamond. In <a class="act" href="#duo-calendar" data-year="2025">2025</a> the squares come and go until August, when they fill back in. In <a class="act" href="#duo-calendar" data-year="2026">2026</a> they thin out from March through June and fill back in from July.

## After 8 pm

<figure class="fig wide duo" id="duo-clock" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 370px">
<figcaption>Spanish path steps by hour of the day and by weekday × hour in Eastern time, September 9 to November 9, 2026. Wedge area tracks the count; blue wedges fall between 8 pm and 5 am. Switch to Shop log to see the hours that file wrote down.</figcaption>
</figure>

The shop log should also say when I study, but its clock is broken. <a class="act" href="#duo-clock" data-view="log">Every one of its 1,266 timestamps</a> has an hour from 1 to 12, and none has 0 or 13 to 23. That is what a 12-hour clock looks like with AM and PM left out, so any of them could be twelve hours off. The dates survive. The hours don't.

The Spanish path keeps proper timestamps, but only for the last two months. Of those 88 steps, 80% fall between 8 pm and 5 am, and <a class="act" href="#duo-clock" data-view="steps" data-hour="23">the 11 pm hour</a> alone holds 27. That's the streak doing its job. I squeeze in one last lesson before bed to keep the flame alive. Whether I also studied that late during the 2024 sprint, this export can't tell me.

## What I paid for

<figure class="fig wide duo" id="duo-receipts" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 350px">
<figcaption>Super plans (top), monthly XP boosts, day-long and week passes, and one-off streak or wager items from 2024 through 2026.</figcaption>
</figure>

The billing history follows the same arc. A monthly Super plan the day after I came back, a three-day trial, then a <a class="act" href="#duo-receipts" data-month="2024-03">yearly family plan</a> from March 2024. When that lapsed there were <a class="act" href="#duo-receipts" data-month="2025-04">three months without one</a>, and then a yearly plan that runs until 2027.

There are at least 1,025 XP boosts in the log. Most are 10-, 15-, or 30-minute timers that raise the XP you earn; some run to odd lengths, up to an hour. They peaked at <a class="act" href="#duo-receipts" data-month="2024-02">150 in February 2024</a>, which says a lot about how that ladder got climbed. The one-offs stand out more: a seven-day gem wager in December 2024, and then a <a class="act" href="#duo-receipts" data-month="2026-11">streak repair and a streak freeze</a>, both dated November 9, 2026, the day I asked for this export. My streak had just broken, and I paid to fix it.

## The other seven courses

<figure class="fig wide duo" id="duo-courses" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 310px">
<figcaption>All eight courses opened in the export, showing total XP alongside the date each course was last touched. Switch to Log₁₀ scale to compare the smaller courses.</figcaption>
</figure>

I've opened eight courses, including English taught from Hindi and Cantonese taught from Mandarin. Spanish has 98.2% of my course XP. On a <a class="act" href="#duo-courses" data-scale="linear" data-course="Spanish">linear scale</a> everything else is a sliver. On a <a class="act" href="#duo-courses" data-scale="log" data-course="French">log scale</a> French appears at 2,110 XP, last touched in September, and <a class="act" href="#duo-courses" data-scale="log" data-course="Korean">Korean</a> sits at zero, opened once in January 2024 and never started.

## Where the Spanish is now

<figure class="fig wide duo" id="duo-now" data-src="{{ '/assets/data/duolingo/overview.json' | relative_url }}" style="--reserve: 320px">
<figcaption>Spanish path activities since September 9 connected across the six recurring unit steps, and the tracked skills plotted by times tested and accuracy against the 87% overall average.</figcaption>
</figure>

The course file only keeps the last two months of detail, but it shows the structure of the path well. I'm in section 5, and each unit moves through the <a class="act" href="#duo-now" data-view="path">same six steps</a>: a chest, a practice, a story, a DuoRadio episode, a video call with Lily, and a unit review. In two months I did 88 of them, about fifteen of each.

The export also includes a small model of me. It tracks <a class="act" href="#duo-now" data-view="skills">73 skills</a>, mostly sentence patterns with some words and grammar rules, each with counts of how often it was tested and how often I got it right. Across 432 tests I was right 87% of the time. That's high enough for Duolingo to keep moving me forward, and low enough that I haven't learned all of it yet.

After six years, the export reads like a record of a habit more than a record of learning: one ambitious winter, and since then just enough to keep the streak alive, lately around 11 pm. I'm fine with that.

<details class="duo-methods" markdown="1">
<summary>Data, definitions, and what was left out</summary>

The source is the Duolingo privacy export requested on November 9, 2026. A build script reads seven of its files (`leaderboards.csv`, `inventory.csv`, `languages.csv`, `profile.csv`, `user-activity.json`, `user-tree-backend.csv`, and `user-tree-backend-kc-interactions.csv`) and writes one aggregated JSON file. Contact details, account and device identifiers, IP addresses, birthdate, location, and the avatar-presentation inference are left out of it.

The timestamps in `inventory.csv` have no AM or PM, so only their dates are published, in UTC. Near midnight UTC that date can differ from the one on my wall. A plan's dates can be off by a day for the same reason. Path steps are stored as epoch seconds and converted to America/New_York. Of the 19 steps whose UTC hour a 12-hour clock would garble, 12 line up with a shop item within three minutes once that item is shifted by twelve hours; without the shift, none do.

A league week is dated by its first recorded activity. A week's result compares its league with the next league week. *Active days* are UTC days with at least one store item activated. They miss lesson days without one, and an evening that runs past midnight UTC can count twice.

XP boosts are timed items lasting 60 minutes or less. Another 36 items from the 12 o'clock hour could not be classified, probably because their expiry hour wraps from 12 to 1. Many are likely boosts, so 1,025 is a floor. Figure 5 leaves out 139 items that fit none of its groups, most of them unclassified. Day-long items last between one hour and three days; week passes come from the trial program. League XP (128,780) includes every course, so it's higher than the per-course total (127,555).

[Aggregated data (JSON)]({{ '/assets/data/duolingo/overview.json' | relative_url }})

</details>
