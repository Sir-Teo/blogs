---
layout: post
title: "Making the GOAT case for LeBron James"
summary: "I followed the 2013 Finals on a text feed. Now I can replay 23 seasons in 37,667 shots."
description: >-
  1,924 box scores and 37,667 mapped shots from a lifelong LeBron fan: how he
  rebuilt his jumper, ran point at thirty-five, and outlasted everyone before him.
image: /assets/social/making-the-goat-case-for-lebron-james.png
date: 2026-10-25 12:00:00 -0400
series: basketball
excerpt: >-
  From a lifelong LeBron fan: 1,924 box scores and 37,667 mapped shots across
  23 seasons—tracing how he rebuilt his jumper in Miami, ran point in Los
  Angeles, and kept putting up 20-and-7 past forty.
styles:
  - /assets/css/lebron.css
scripts:
  - /assets/js/lebron-core.js
  - /assets/js/lebron.js
---

I became a LeBron James fan reading a screenful of text. I was in elementary school, following Game 6 of the 2013 Finals on a play-by-play feed. I couldn't watch the game. I had to wait for the next line to appear.

Miami was down late in the fourth. LeBron finished with 32 points, 10 rebounds and 11 assists. <a class="act" href="#lbj-feed" data-shot="23">With seconds left</a>, Chris Bosh grabbed the rebound and Ray Allen backed into the right corner. His three sent the game to overtime.

<figure class="fig wide lbj" id="lbj-feed" data-src="{{ '/assets/data/lebron/overview.json' | relative_url }}">
<figcaption>LeBron’s shots from one Finals game, one line at a time, in the order the NBA logged them. It opens on Game 6 in 2013. Press Next line and wait for it, or pick another game. Dots went in and crosses missed.</figcaption>
</figure>

I went back through old footage and box scores to catch up on the years I'd missed, from LeBron's first stint in Cleveland to the collapse against Dallas in 2011. For thirteen years now I've checked his box scores every morning. After half a lifetime arguing about the GOAT in classrooms and group chats, I wanted to put his whole career in one place.

Drag the season bar from his rookie year in 2003–04 to year 23. The scoring, shooting and age charts below move with it. I built them from 1,924 regular-season and playoff box scores and 37,667 mapped shots through 2025–26. I pulled the data from public NBA archives ahead of time, so the figures run in your browser without a chart library or a live API.

<div class="lbj-timeline" id="lbj-timeline" role="group" aria-label="Shared season controls" hidden></div>
<p class="lbj-timeline-help lbj-visually-hidden" id="lbj-timeline-help">Scrub through the seasons to link the scoring curves, shot evolution, career roles, and age comparisons.</p>

## Passing Kareem, and where Jordan still wins

<figure class="fig wide lbj lbj-opening" id="lbj-peak" data-src="{{ '/assets/data/lebron/overview.json' | relative_url }}">
<figcaption>Follow the ten leading regular-season scorers against 94 historical leaders in grey. Each line stops at retirement. Switch to Peak seasons to stack each player’s highest-scoring years, one segment per season.</figcaption>
</figure>

Kareem Abdul-Jabbar held the scoring record from 1984 until February 2023, when LeBron hit a fadeaway against Oklahoma City. LeBron finished <a class="act" href="#lbj-peak" data-year="2023" data-player="Kareem Abdul-Jabbar">his twentieth season</a> just past Kareem's 38,387. Plenty of people called it an attendance trophy. Three seasons later he had 43,440 points, a lead of <a class="act" href="#lbj-peak" data-year="2026" data-player="Kareem Abdul-Jabbar">5,053 points</a>.

Raw totals alone, though, have never won an argument against someone who grew up on nineties Bulls basketball. Switch to Peak seasons on the chart and <a class="act" href="#lbj-peak-best" data-window="7" data-player="Michael Jordan">stack everyone's seven highest-scoring years</a>. Michael Jordan clears LeBron by more than three thousand points (18,907 to 15,848), and <a class="act" href="#lbj-peak-best" data-window="7" data-player="Wilt Chamberlain">Wilt Chamberlain</a> clears everybody at 21,486.

If we're arguing about those seven seasons, I'll take Jordan over LeBron too. It's the years on either side that make my case. Watch how often LeBron had to rebuild his game as the league changed around him.

## Rebuilding the jumper in public

<figure class="fig wide lbj" id="lbj-shots" data-src="{{ '/assets/data/lebron/overview.json' | relative_url }}">
<figcaption>See where LeBron took 31,500 regular-season shots and compare his true shooting with the NBA average each year. On the half-court map, bigger hexagons mean more attempts. Color compares his shooting percentage with the rest of the league in that zone: red is better, blue is worse. Tap a zone to see it alone, or switch to the playoffs for another 6,167 shots.</figcaption>
</figure>

Watch how teams guarded <a class="act" href="#lbj-shots" data-year="2004">rookie LeBron in 2003–04</a>. They’d back off to the foul line and dare him to shoot. More than a third of his attempts (36.9%) were mid-range twos. He was still learning to use his shoulders in traffic and made 57.5% in the restricted area, right under the basket. His true shooting, which counts threes and free throws along with twos, was 48.8%, 2.8 percentage points below the league average. In twenty-three seasons it’s the only time he finished below that line.

The losses to San Antonio in 2007 and Dallas in 2011 made the gaps in his game hard to miss. By <a class="act" href="#lbj-shots" data-year="2013">2012–13 in Miami</a> he was working out of the low post and looking for threes in the corners. He made 76.0% at the rim and 40.6% from deep. His true shooting beat the league average by 10.6 percentage points, then by 10.8 the following year.

As the floor opened up, he changed his game again in Los Angeles. By <a class="act" href="#lbj-shots" data-year="2024">2023–24</a>, mid-range jumpers were down to 13.0% of his shots. At thirty-nine he shot a career-high 41.0% from three. In <a class="act" href="#lbj-shots" data-year="2026">2025–26</a>, threes fell to 26.4% of his attempts, mid-range shots climbed back to 17.2% and he hit 31.7% from deep.

Now <a class="act" href="#lbj-court-time" data-year="2026" data-zone="0">isolate the restricted area in year twenty-three</a>. At forty-one he made 75.6% at the rim, almost exactly the 76.0% he’d made in Miami in 2012–13.

## Handing himself the keys at thirty-five

<div id="lbj-age" class="lbj-anchor" aria-hidden="true"></div>
<figure class="fig wide lbj" id="lbj-career" data-src="{{ '/assets/data/lebron/overview.json' | relative_url }}">
<figcaption>Compare four regular-season trends at the same age, measured on February 1. The dates are LeBron’s. Hollow dots mark seasons with fewer than 40 games. Pick another player to compare, or switch to Points + assists to trace five seasons at a time.</figcaption>
</figure>

Box-score debates still talk about LeBron like a wing scorer who happens to pass, mostly because he averaged <a class="act" href="#lbj-career" data-year="2006" data-view="role">31.4 points a night at twenty-one</a>. When I watched him every week, I saw a point guard in Karl Malone's frame. He averaged 5.9 assists as a teenager and caught grief on talk radio whenever he trusted a skip pass to an open shooter in the final seconds over a forced jumper.

When Anthony Davis arrived in <a class="act" href="#lbj-career" data-year="2020" data-view="role">2019–20</a>, LeBron took over at point full-time. At thirty-five he led the NBA with 10.2 assists per game and won his fourth ring. Six years separated two of my favorite versions of LeBron. In Miami I watched how efficiently he scored. In Los Angeles I watched him run the offense.

He averaged at least 20 points in all 23 seasons and beat league-average true shooting in 22 of them, even as the NBA's own efficiency climbed from 51.6% in his rookie year to 58.1% in 2025–26. A full quarter of his career points (10,897 across 424 games) came from the season he turned thirty-five onward.

Compare players at the same age. At <a class="act" href="#lbj-career" data-age="39" data-player="Michael Jordan">thirty-nine</a>, Jordan's final Wizards season stood at 20.0 points and 3.8 assists while LeBron put up 25.7 and 8.3. At <a class="act" href="#lbj-career" data-age="40" data-player="Kareem Abdul-Jabbar">forty</a>, LeBron gave the Lakers 24.4 points and 8.2 assists across 70 games. Kareem averaged 14.6 and 1.7. At <a class="act" href="#lbj-career" data-age="41" data-player="Kareem Abdul-Jabbar">forty-one</a>, LeBron was still good for 20.9 and 7.2 over 60 nights.

## The only one in both corners

<figure class="fig wide lbj" id="lbj-two-jobs" data-src="{{ '/assets/data/lebron/overview.json' | relative_url }}">
<figcaption>Regular-season NBA/BAA career totals through 2025–26 for 94 all-time leaders, everyone in the top 40 for points, assists or rebounds. Tap a dot to find the same player on both sides. Shaded corners mark 30,000 points paired with 10,000 assists or rebounds. Pre-1950–51 rebounds were not recorded.</figcaption>
</figure>

Only eight players have scored 30,000 career points. The shaded corner on the left pairs 30,000 points with 10,000 assists. On the right, it takes 30,000 points and 10,000 rebounds. Look for a player in both.

On the assists side, LeBron is alone. Among everyone who reached 30,000 points, Kobe Bryant comes second in assists with 6,306. LeBron has 12,016. Only <a class="act" href="#lbj-two-jobs" data-player="John Stockton">John Stockton</a>, <a class="act" href="#lbj-two-jobs" data-player="Chris Paul">Chris Paul</a>, and <a class="act" href="#lbj-two-jobs" data-player="Jason Kidd">Jason Kidd</a> have ever thrown more, and he is 1,875 assists ahead of <a class="act" href="#lbj-two-jobs" data-player="Magic Johnson">Magic Johnson</a> while scoring nearly two and a half times as many points.

Four other frontcourt scorers join him in the rebounds corner. They’re <a class="act" href="#lbj-two-jobs" data-player="Kareem Abdul-Jabbar">Kareem Abdul-Jabbar</a>, <a class="act" href="#lbj-two-jobs" data-player="Karl Malone">Karl Malone</a>, <a class="act" href="#lbj-two-jobs" data-player="Wilt Chamberlain">Wilt Chamberlain</a> and <a class="act" href="#lbj-two-jobs" data-player="Dirk Nowitzki">Dirk Nowitzki</a>. None of them comes close on assists. LeBron is the only player in both, at 43,440 points, 12,016 assists and 12,095 rebounds.

## Seven nights in June

<figure class="fig wide lbj" id="lbj-playoffs" data-src="{{ '/assets/data/lebron/overview.json' | relative_url }}">
<figcaption>Each bar is a playoff game and the dashed line is his regular-season average that year. Shading marks games his team had to win. Tap a bar for the full line. In the Finals, paired bars below compare full-series totals against the next highest player from either team.</figcaption>
</figure>

Of all the dots in these charts, I keep coming back to <a class="act" href="#lbj-playoffs" data-year="2013" data-scope="finals" data-game="6">Game 6 in 2013</a>. That's the 32-10-11 line I followed one play at a time. LeBron followed it up with a <a class="act" href="#lbj-playoffs" data-year="2013" data-scope="finals" data-game="7">37-point Game 7</a>.

In 2016, Cleveland was down 3–1 to a 73-win Golden State team and heading back to Oracle Arena. LeBron answered with <a class="act" href="#lbj-playoffs" data-year="2016" data-scope="finals" data-game="5">41 points, 16 rebounds, 7 assists, 3 steals, and 3 blocks in Game 5</a>. Back home he put up <a class="act" href="#lbj-playoffs" data-year="2016" data-scope="finals" data-game="6">another 41 with 11 assists in Game 6</a>. He finished <a class="act" href="#lbj-playoffs" data-year="2016" data-scope="finals" data-game="7">Game 7 on the road</a> with a 27-point triple-double. I can still see him chasing down Andre Iguodala for that block.

When the series ended, he led every player on *both* rosters in total points (208), rebounds (79), assists (62), steals (18), and blocks (16).

I still think about the games he lost, too. In the <a class="act" href="#lbj-playoffs" data-year="2018" data-scope="all" data-metric="pts">2018 playoff run</a> he carried Cleveland through twenty-two games, averaging 34.0 points, 9.1 rebounds and 9.0 assists. That <a class="act" href="#lbj-playoffs" data-year="2018" data-scope="finals" data-game="1">51-point Game 1</a> at Golden State still stings.

And five years before 2016 came the series I always hear about in these arguments. In the <a class="act" href="#lbj-playoffs" data-year="2011" data-scope="finals" data-game="4">2011 Finals against Dallas</a>, he scored 8 points in Game 4 and averaged 17.8 for the series.

Honestly, that scar is a big part of why I ended up rooting for him even harder. He went back to the gym and built a post game and a jumper he didn't have at twenty-six. If you pick Jordan for the six rings in six Finals and that seven-year scoring peak, I get it.

I keep thinking about how much changed between the kid who came into the league at eighteen and the man still putting up twenty and seven at forty-one. That's why I pick LeBron.

<details class="lbj-methods" markdown="1">
<summary>Sources, definitions, and data downloads</summary>

**Games.** I stopped at the end of 2025–26, with 1,622 regular-season games and 302 playoff games. I left out play-in games, exhibitions and NBA Cup finals that don’t count toward official career totals.

**Career comparisons.** I combined the top 40 in points, assists and rebounds across NBA and BAA regular seasons. That gave me 94 different players. I counted appearances as played, without adjusting for schedule length. Scoring rates are unadjusted for era or pace.

**True shooting.** I used `PTS / [2 × (FGA + 0.44 × FTA)]`. For each season I used the league totals in that formula, so players who shot more often counted more. I left LeBron out of the league averages for each shooting zone.

**Shot locations.** I grouped all 37,667 mapped attempts (31,500 regular season, 6,167 playoffs) by NBA zone. I counted the few backcourt heaves with the threes. Two misses, one in 2015–16 and one in 2016–17, had no coordinates in the NBA log. They count toward true shooting but drop out of the location shares.

**Half-court map.** Under How well, hexagon area grows on a logarithmic scale with the number of attempts. Color shows my empirical Bayes estimate of the difference between LeBron’s shooting percentage and the rest of the NBA’s in that zone.

How often uses equal-sized hexagons and a fixed scale for the share of that season’s shots. Every shot plots each make and miss.

[Source manifest]({{ '/assets/data/lebron/sources.json' | relative_url }}) · [LeBron game log (CSV)]({{ '/assets/data/lebron/games.csv' | relative_url }}) · [Historical player-seasons (CSV)]({{ '/assets/data/lebron/player-seasons.csv' | relative_url }}) · [Cross-source audit]({{ '/assets/data/lebron/audit.json' | relative_url }})

</details>
