---
layout: post
title: "Reading my own Google export"
summary: "My YouTube search history has 3,742 rows. Guess how many of them I typed."
series: exports
tags: [google takeout, youtube, personal-data, privacy, data-visualization]
description: >-
  What a Google Takeout export holds: more ads than videos, login locations
  with Timeline turned off, and 212,345 server requests in 28 days.
image: /assets/social/reading-my-own-google-export.png
date: 2026-11-24 12:00:00 -0500
excerpt: >-
  I downloaded what Google keeps on my account. Seven files unpacked to 41.1 MB:
  3,906 YouTube ads in my watch log, 3,189 of them copied into my search log
  too, 1,019 background Maps logins that traced 270 days of travel with Location
  History turned off, and 212,345 server pings in four weeks.
styles:
  - /assets/css/google.css
scripts:
  - /assets/js/google.js
---

My YouTube search history has 3,742 rows. How many of them did I type? Have a guess before you read on.

<figure class="fig wide goog" id="goog-rows" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 300px">
<figcaption>Each square is one row of the file. Once you’ve guessed, they sort themselves into what I typed and what I didn’t.</figcaption>
</figure>

I searched YouTube **496 times**. Google had filed ads under searches. In `search-history.html`, ads are 3,244 of the 3,742 rows, or 86.7%. In `watch-history.html`, they’re more than half, 3,906 of 7,270. And <a class="act" href="#goog-rows" data-dup="1">3,189 of the ads</a> are in both files. Just those duplicates outnumber my real searches more than six to one.

Those two files came from Google Takeout. The three zips I received unpacked into seven files totaling 41.1 MB. Alongside the YouTube watch and search histories were an 8.5-year account ledger, a 270-day login table, a list of devices, Timeline settings and 28 days of raw server access logs.

Every figure here runs in the browser on one aggregated file built from the export. My email, phone number, IP addresses, account ID, birthday, and exact home suburbs never leave my machine.

## More ads than videos, until October 23

<figure class="fig wide goog" id="goog-ads" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 380px">
<figcaption>October and November 2026, a bar a day. Videos and music go up from the line, ads go down. The small chart on top is the number of ads per video over 18 months, and the strip at the bottom is the last 39 seconds of ads. <span class="only-hover">Point at any day.</span><span class="only-touch">Tap any day.</span></figcaption>
</figure>

On March 3, 2026, when I was seeing one ad for every ten videos, YouTube popped up a survey asking me to rate my recent ad experience. I clicked *Good*. Over the next six months, the average climbed from 0.10 ads per organic video to 3.76 in September. The daily count peaked at <a class="act" href="#goog-ads" data-day="2026-10-11">106 ads in a single day</a> on October 11.

Almost three-fifths of the ads came within sixty seconds of the previous one as I scrolled through my feed and Shorts. Agency filenames hid the advertiser on 58.8% of impressions. Among the ads I could identify, AI and developer tools led the list. The top names included Google AI and Gemini (162), Cursor (125), Loom (92), Bilt (66), and Grok Bot (41). I clicked seven times in 3,906 impressions, a 0.18% click-through rate.

Then came the cliff. On <a class="act" href="#goog-ads" data-day="2026-10-19">October 19</a>, YouTube Music suddenly appears after sixteen months at zero, and ads stop.

Four nights later, `ChangeHistory.html` shows my Google One membership dropping off at 8:10 pm EDT. <a class="act" href="#goog-ads" data-day="2026-10-23" data-replay="1">Replay that night</a> to see what got through before it came back 3 hours and 41 minutes later: seven ads, six of them in 39 seconds, ending with Liberty Mutual at 11:48:49 pm. Google One switched back on 149 seconds after that.

Across the next 31 days and more than a thousand plays, Google logged zero ads. Counting from October 19, my daily pace jumped from 4.3 organic plays a day to 33.6. I had held Google One since November 2025 with ads still running, so membership alone does not explain the October 19 cliff.

## From English to Chinese, and then to myself

<figure class="fig wide goog" id="goog-culture" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 330px">
<figcaption>The circles are my 16 most-watched of 1,076 YouTube channels, with their number of plays. The specks around them stand for the 787 channels I watched once. The record holds my eight most-played songs, one groove each. The longer the groove, the more often I played it. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> a circle or a groove.</figcaption>
</figure>

In 2025, YouTube was mostly an English habit: Chinese titles stayed under 10% of my watch history. A sudden February 2026 blip was 48 Japanese Shorts from a single creator (`mimi kiddy`) in two minutes.

Then, across summer 2026, Chinese variety shows, food channels (`丹牛食`, `元气八眉菌`), and Mandopop took over, hitting 71.0% of all YouTube videos in September before my own channel became <a class="act" href="#goog-culture" data-ch="0">#1 overall with 179 views</a> (147 of them in November while checking edits and uploads).

The two surfaces behave differently. On YouTube Video, 91.8% of plays are unique videos across 1,076 distinct channels, and 787 of those channels, 73.1%, show up once and never again.

Music is where I go back. <a class="act" href="#goog-culture" data-spin="1">Play the record</a> and the arm moves in from my most-played song to the eighth. A quarter of my plays on YouTube Music (25.2%) are repeats, against 8.2% for videos. At the top are <a class="act" href="#goog-culture" data-song="0">It Was A Good Day</a> (17 plays) and <a class="act" href="#goog-culture" data-song="1">Out of Time</a> (14 plays).

## Five clocks inside one Google account

<figure class="fig wide goog" id="goog-rhythm" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 430px">
<figcaption>Every video, song and ad over 531 days. Each column is a day, with midnight at the top. The pale band is 4 to 6 am. <span class="only-hover">Move across it</span><span class="only-touch">Tap</span> to read one day.</figcaption>
</figure>

Why was my midnight peak showing up at 11 pm? Every summer play was an hour early. Takeout prints every timestamp in fixed UTC-5 (`EST`) all year, even in July, shifting summer wall-clock time backward by an hour.

Look at the pale band, and then at <a class="act" href="#goog-rhythm" data-raw="1">the same dots as Google exported them</a>. About 5,800 of the 7,259 slide up an hour. With the clock put right, the band is empty: I didn’t play a single video or song between 4 and 6 am in 18 months. Now look at <a class="act" href="#goog-rhythm" data-only="2">only the ads</a>. They thicken through the summer of 2026 and stop dead on October 23.

There are five clocks in this one account. Videos and searches both peak at midnight (317 plays, and 18.1% of searches). Music peaks at 8 am and again at 4 and 5 pm, two commute hours that hold 35.0% of it. The Android TV is silent from 1 am through 8 am and busiest at 7 pm. The requests that machines send in the background never sleep.

## How a two-minute preview becomes a 39-video drift

<figure class="fig wide goog" id="goog-sessions" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 280px">
<figcaption>Six real sessions, one dot per video or song. A blue arc stays on the topic, an amber one jumps, and an amber stem is a search. Pick a session and replay it.</figcaption>
</figure>

If I count plays less than half an hour apart as one sitting, I have 854 of them. Almost three-quarters (73.0%) have no search at all, just whatever YouTube put in front of me, and last 3.1 plays on average. The ones with a search last nearly twice as long, 6.1 plays.

Takeout doesn’t say how long I watched, but the time between plays gives it away. For videos, 39.2% of the gaps are under a minute, mostly Shorts and previews. For music, half of them (49.5%) are two to five minutes, the length of a song.

Replay <a class="act" href="#goog-sessions" data-xray="0" data-play="1">a 39-video drift</a> from the night of November 12. It opens on *Nathan For You*, veers through NBA clips and classical piano, slides into The Weeknd and 2Pac, pivots into PS6 and GTA 6 queries, and lands on a Russell Westbrook interview 109 minutes later. Contrast that with <a class="act" href="#goog-sessions" data-xray="2" data-play="1">48 Shorts in two minutes</a> from February 27 or <a class="act" href="#goog-sessions" data-xray="3" data-play="1">30 rapid clicks on my own uploads</a> in nine minutes.

## Location History was off. My login table mapped the year anyway.

<figure class="fig wide goog" id="goog-geo" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 430px">
<figcaption>Where Google saw my account sign in, over 270 days, with Location History turned off. A bigger dot had more logins. Drag to turn the globe, <span class="only-hover">point at</span><span class="only-touch">tap</span> a place, or replay the year.</figcaption>
</figure>

`Timeline/Settings.json` is unambiguous: Location History is off (`historyEnabled: false`), Timeline is off, the saved history was deleted on May 5, 2024, and my phone reports that it has none.

Then I opened `SubscriberInfo.html`. Its security login table keeps 2,058 timestamped logins from February 26 through November 23, 2026, each with a place worked out from its IP address. I’ve grouped the 53 place names into metro areas.

I never typed a password for 1,390 of them, or 67.5%. Those are apps renewing their sign-in by themselves. Google Maps on my phone did it 1,019 times, YouTube 261 times and Chrome 61.

<a class="act" href="#goog-geo" data-replay="1">Replay the 270 days</a> and my 2026 trips draw themselves, without GPS: San Francisco, New York, Austin, Honolulu in June, Dallas in July, Lake Tahoe in August, a September loop through Denver, Wyoming and <a class="act" href="#goog-geo" data-hub="Black Hills">the Black Hills</a>, then Minneapolis, Toronto and Los Angeles in October.

Not every dot is me. Phone carriers route some traffic through a hub in another city. And on the far side of the globe, in <a class="act" href="#goog-geo" data-hub="Guangdong">Guangdong, China</a>, are three logins from Chrome on a remote Linux server, two of them on October 16 while my phone was in Los Angeles.

## 212,345 server handshakes in 28 days

<figure class="fig wide goog" id="goog-pings" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 430px">
<figcaption>Each dot is one hour, and its area is the number of requests. Days run across, hours run down. The pale band is 2 to 7 am. <span class="only-hover">Point at</span><span class="only-touch">Tap</span> any hour.</figcaption>
</figure>

The single largest file in the archive is a 28 MB CSV covering just four weeks (October 27 to November 23): 212,345 requests to Google made as me, from 642 IP addresses. That’s one every eleven seconds.

The small blue dots are ordinary traffic from my Mac, phone and TV. Two bursts dwarf them. Chrome running on Linux without a screen sent 34,231 requests on <a class="act" href="#goog-pings" data-day="2026-11-01" data-hour="9">November 1</a> (5,668 in a single hour at 9 am, including 2,641 Drive hits). Then came 50,288 requests that didn’t say what program sent them, on <a class="act" href="#goog-pings" data-day="2026-11-05" data-hour="19">November 4 and 5</a>.

<a class="act" href="#goog-pings" data-sleep="1">Keep only 2 to 7 am</a> and you can tell me from the machines. In those hours the apps I use (YouTube, Chrome Sync, Maps, Search) send 0.8% of their day’s requests, and the TV none. The Linux and nameless traffic sends 17.6%.

Across the whole file, 91.6% of rows are labeled simply `Product Name = Other`, and no second has more than 64. Chrome on my Mac hit exactly 64 fifteen times, and never 65, so I’d guess that’s a limit.

## Four clocks of retention

<figure class="fig wide goog" id="goog-account" data-src="{{ '/assets/data/google/overview.json' | relative_url }}" style="--reserve: 280px">
<figcaption>Follow the right edge of each bar down to the next one. Each step zooms in on the last stretch of time, through four layers of Takeout history.</figcaption>
</figure>

The log that covers the least time has the most entries. The <a class="act" href="#goog-account" data-layer="3">final 28-day sliver</a> is just 0.9% of my account's 8.5-year age, yet it holds 94.2% of every row in the archive (212,345 of 225,443 total records).

The other layers hold far less while reaching further back: <a class="act" href="#goog-account" data-layer="2">270 days</a> for 2,058 logins and 39 device entries for roughly five real machines, <a class="act" href="#goog-account" data-layer="1">18 months</a> for 11,012 YouTube rows, and all the way to <a class="act" href="#goog-account" data-layer="0">May 9, 2018</a> for the 28-row Account Change History.

I went looking for things I’d done on purpose. Most of what filled those seven files happened on its own. Ads turned up in my search history. Maps refreshed its login as I crossed state lines with Timeline off. In four weeks my devices made 212,345 requests to Google’s servers. I barely noticed.

<details class="goog-methods" markdown="1">
<summary>Data, definitions, and what was left out</summary>

The source is a three-part Google Takeout export generated on November 23, 2026 (41.1 MB unpacked across seven files: `watch-history.html`, `search-history.html`, `Activities.csv`, `Devices.csv`, `Timeline/Settings.json`, `SubscriberInfo.html`, and `ChangeHistory.html`).

`_tools/google-demo/build_data.py` reads only those local files and writes `assets/data/google/overview.json`. Emails, phone numbers, raw IP addresses, Gaia IDs, birthdates, DUSI challenge tokens, ad tracking query parameters, and exact home-suburb names are stripped before writing.

*YouTube timestamps* in Takeout HTML are exported as fixed UTC-5 (`EST`) year-round, verified against embedded UTC `"Watched at"` strings in summer and winter rows; the build script converts fixed UTC-5 to UTC and then to `America/New_York` so summer EDT hours align with wall-clock time.

*Organic watches* (`3,353`) count `Watched` rows outside `From Google Ads` (`2,727` YouTube video, `626` YouTube Music), excluding `3,906` ad impressions, `8` organic community posts (`Viewed`), `2` surveys (`Answered`), and `1` non-ad link click (`Visited`). A *repeat* is any play of a video or track beyond its first: `223` of `2,727` on YouTube video and `158` of `626` on YouTube Music.

*Sessions* (`854`) group chronological organic plays separated by 30 minutes or less; a session counts as *searched* (`231`) if any of the `496` organic search queries falls between 5 minutes before the first play and the final play.

*Metro hubs* group `53` raw IP-geolocation strings from `SubscriberInfo.html` into regional metros (folding Boston-area suburbs into `Greater Boston, MA`) and flag interactive `Chrome on Linux` entries in China separately as remote hosts.

The coastlines on the globe are from Natural Earth, in the public domain.

[Aggregated data (JSON)]({{ '/assets/data/google/overview.json' | relative_url }})

</details>
