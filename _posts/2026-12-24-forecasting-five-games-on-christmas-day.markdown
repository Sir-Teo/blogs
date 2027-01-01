---
layout: post
title: "Forecasting five games on Christmas Day"
description: >-
  Winners, scores, stars and odd events for all five NBA games on December 25,
  2026, from my engine StatsEye, with 3,000 simulated games of each to question.
image: /assets/social/forecasting-five-games-on-christmas-day.png
date: 2026-12-24 12:00:00 -0500
series: basketball
tags: [NBA, basketball, forecasting, Christmas, statistics]
excerpt: >-
  StatsEye, my forecasting engine, plays each of the five Christmas games
  thousands of times. Pick a game, ask it a question of your own, take a star
  out, and check how far to trust it before tip-off.
styles:
  - /assets/css/quiet.css
  - /assets/css/nba-christmas.css
scripts:
  - /assets/js/nba-christmas.js
---

Tomorrow the NBA plays five games in a row, from noon in New York to past midnight. I have an engine called StatsEye that turns what is known before a game into chances. Tonight it gets the whole day: who wins, by how much, who scores, and the odd things people argue about over dinner.

This is the final run, from the evening of December 24, after all ten teams had reported who is hurt. The biggest news is that Luka Dončić is out. From here it stays as it is, whatever the morning brings.

## The five games

<figure class="fig wide quiet xm" id="xm-slate" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Every dot is one simulated game, placed by who won and by how much. Point at one to read it, or slide a finger across them. The two lines mark what StatsEye expects and where the betting line was when I ran this. Margins past 40 are piled at the ends.</figcaption>
</figure>

Boston is the safest bet of the day: <a class="act" href="#xm-slate" data-game="BOS">the Celtics beat Miami</a> in 73% of games. The Timberwolves are favourites at home, and so are the <a class="act" href="#xm-slate" data-game="LAL">Lakers</a>, though losing Dončić cut their chance from 69% to 59%. The <a class="act" href="#xm-slate" data-game="NYK">Spurs are favourites in New York</a> at 58%. The <a class="act" href="#xm-slate" data-game="GSW">last game</a> was a coin toss at midday. Now that Stephen Curry might sit out, Denver is at 61%. "Favourite" is a weak word here. The average game still ends about eleven points away from what was expected, and nearly a third of these should be decided by five or fewer.

New York has the most to play for. Beat San Antonio, and its chance of making the playoffs goes to about 64%. Lose, and it is 53%.

The forecast never sees a betting line for the game it is about. It has learned from the lines of games already played, which are a good clue to how strong a team really is. The market's view of these five is drawn in only so you can compare.

## Who does what

<figure class="fig wide quiet xm" id="xm-players" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Drag the line. Each dot is one game in a hundred, an even sample of that player’s 3,000, and a game he misses leaves no dot. Under the dots, the tick is his average and the grey band is where he should land four times in five, both if he plays. The percentages count the chance of sitting out.</figcaption>
</figure>

Victor Wembanyama has the highest average, <a class="act" href="#xm-players" data-game="NYK" data-stat="pts">about 29 points</a>. It would have been Dončić, but he bruised his thigh on Wednesday, so the Lakers now lean on <a class="act" href="#xm-players" data-game="LAL" data-stat="pts">Austin Reaves</a>. LeBron James missed his last game with a sore back. He is listed as probable, and this would be his first game against the Lakers since leaving them. For <a class="act" href="#xm-players" data-game="NYK" data-stat="reb">rebounds</a>, look at Karl-Anthony Towns and Wembanyama on the same floor at noon. For <a class="act" href="#xm-players" data-game="GSW" data-stat="ast">assists</a>, it is Nikola Jokić, who is also the likeliest player of the day to finish with a triple-double.

Look at how wide the grey bands are. An average of 30 points means anything from 18 to 42 on a normal night. A forecast that gives you one number per player is hiding that.

## Ask it something

A chance for each player is not enough for most questions people have. "Will he score 30 *and* win?" needs both at once, and the two are tied together. So StatsEye plays whole games, possession by possession, with substitutions and box scores that add up. Below are 3,000 of each matchup, and your browser does the counting.

<figure class="fig wide quiet xm" id="xm-ask" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Every dot is one of the 3,000 simulated games. The ones that meet all your conditions move to the left and turn blue, so the width of the blue part is the chance. With 3,000 games, a chance near 50% can be off by about 2 points from counting alone.</figcaption>
</figure>

Some to start with. Guess first, then see what it says:

- <a class="act" href="#xm-ask" data-guess data-game="NYK" data-q='[{"k": "win", "v": "SAS"}, {"k": "player", "p": "1641705", "s": "pts", "n": 30}]'>Wembanyama scores 30 and the Spurs win</a>
- <a class="act" href="#xm-ask" data-guess data-game="NYK" data-q='[{"k": "player", "p": "1641705", "s": "pts", "n": 30}, {"k": "player", "p": "1628973", "s": "pts", "n": 30}]'>Wembanyama and Brunson both score 30</a>
- <a class="act" href="#xm-ask" data-guess data-game="LAL" data-q='[{"k": "player", "p": "1630559", "s": "pts", "n": 20}, {"k": "player", "p": "2544", "s": "pts", "n": 20}, {"k": "margin", "d": "<", "n": 5}]'>Reaves and James both reach 20, and it is decided by five or fewer</a>
- <a class="act" href="#xm-ask" data-guess data-game="GSW" data-q='[{"k": "player", "p": "203999", "s": "pts", "n": 10}, {"k": "player", "p": "203999", "s": "reb", "n": 10}, {"k": "player", "p": "203999", "s": "ast", "n": 10}]'>Jokić has a triple-double</a>
- <a class="act" href="#xm-ask" data-guess data-game="GSW" data-q='[{"k": "player", "p": "201939", "s": "fg3", "n": 6}, {"k": "win", "v": "DEN"}]'>Curry hits six threes and the Warriors still lose</a>
- <a class="act" href="#xm-ask" data-guess data-game="MIN" data-q='[{"k": "player", "p": "1628983", "s": "pts", "n": 35}, {"k": "win", "v": "MIN"}]'>Gilgeous-Alexander scores 35 and the Thunder lose</a>

## In or out

<figure class="fig wide quiet xm" id="xm-what" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Each row is one player and his team’s chance to win, with him and without him, the biggest changes first. Pick a row to see who scores more when he sits. Only one player sits at a time.</figcaption>
</figure>

Of the players on the floor tomorrow, <a class="act" href="#xm-what" data-game="NYK" data-p="1641705">Wembanyama</a> moves his game the most: without him the Knicks go from 42% to 58%. <a class="act" href="#xm-what" data-game="GSW" data-p="201939">Curry</a> matters nearly as much, and he is the one in doubt, with a sore elbow. With him the Warriors win 46% of the time, without him 31%. <a class="act" href="#xm-what" data-game="MIN" data-p="1628983">Gilgeous-Alexander</a> and <a class="act" href="#xm-what" data-game="GSW" data-p="203999">Jokić</a> are worth about 14 points of win chance each.

Some of these look backwards. StatsEye thinks the Warriors are a touch better without Yaxel Lendeborg, one of their top scorers. I don't believe that. It judges a player by box scores and by how the team did with him on the floor, and for some players that is a noisy guide.

## The whole day at once

<figure class="fig wide quiet xm" id="xm-day" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Each dot is one simulated Christmas Day. Point at one to see its five results. The percentages under the piles are over 3,000 days.</figcaption>
</figure>

The five favourites should win about three between them. All five winning happens in one day out of eleven, so if someone at the table calls every game right, they were lucky as well as good. One overtime somewhere has a chance of about one in four, and so does a triple-double.

## How far to trust it

Before asking StatsEye about tomorrow, I ran this same recipe over the season so far, one game at a time, giving it only what was public half an hour before each tip.

<figure class="fig wide quiet xm" id="xm-record" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Dots on the dashed line mean the chances were right. Bigger dots hold more games, and the thin lines show the luck to expect. The tables below compare its misses with those of the last betting line before tip-off, and what the simulated games promised with what happened.</figcaption>
</figure>

It is close to the betting line, and usually a little behind it. This season it has picked 306 of 452 winners, and the last line before tip-off picked 299. That is luck as much as anything: over the four seasons before, the line was ahead in three, and it was nearer the final margin in every one of the five. The settings were also chosen using those four earlier seasons, so only this season's row is a clean test.

It has weak spots. It gives home teams too much credit this season, when they have won only half their games. It expects more close games than there have been, and too few double-doubles and triple-doubles. And a chance of 70% means it should be wrong three times in ten.

The first version of this page was worse. Simulated games came out too wild: 29% of them were won by 20 or more, when 19% of real games are. Stars also scored too little, because the bench players' minutes added up to more than a game has. I fixed both before running Christmas. The one setting that needed tuning, how much a player varies from night to night, was fitted on games up to the end of November and checked on December.

## Where it disagrees with the market

<figure class="fig wide quiet xm" id="xm-market" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Each dot is one player reaching a number of points, such as 20 or 30, and picking a player joins up his. Above the line StatsEye thinks it likelier than the prediction market does, below it less likely.</figcaption>
</figure>

On four of the games they mostly agree. The fifth is the Lakers: without Dončić the market calls it even, and StatsEye still has them at 59%. On the stars they differ more. The market expects more from most of them, above all from Curry, Gilgeous-Alexander and Giannis Antetokounmpo. Curry's gap is mostly the chance that he sits out. I checked whether StatsEye is simply too low on stars. In the 144 cases this season where it expected 26 points or more, it said 29.2 on average and they scored 29.9. That is a small miss, not enough to explain the gap. The market may know something about these particular games that StatsEye doesn't. We'll see tomorrow.

None of this is betting advice. A model that trails the closing line has nothing to sell you.

<details class="xm-notes" markdown="1">
<summary>How it was made</summary>

**Winners and margins** come from a filter that keeps a strength for every team and every player and moves it after each game. It has seen every regular-season game since October 2021, about 6,600. It also uses who is expected on the floor, home court and rest. **Totals** come from the same kind of filter.

**Players** come from a linear model trained on the five seasons before this one, using recent minutes, scoring, rest and injury reports. It gives the chance of playing and the averages.

**Whole games** come from a simulator that plays 65,536 games for each matchup. I weight them so that margins and totals spread exactly as the first model says, and keep 3,000 for this page. Night-to-night form varies by about 15%. A level game goes to overtime twice as often as in the raw simulator, which comes out near the 5.1% of real games in the four seasons before.

**Playoff and title chances** come from playing out the rest of the season 4,000 times. That part uses its own simpler estimate of each game, so it won't match the win chances above exactly.

**Injuries** come from the league's own report, the one from 8:15 PM New York time on December 24, when all ten teams had filed. Players ruled out are left out. Players listed as questionable, such as Curry and Jonathan Kuminga, get a 57% chance of playing, about how often players with that tag have played over the past five seasons.

**What it doesn't know:** Donte DiVincenzo is questionable for Minnesota, and it would be his first game since April. He is in the team forecast for up to 16 minutes but not in the player tables. Nothing here knows about match-ups between particular defenders, travel plans, or anything said after the time above.

**Data:** box scores, schedules, injury reports and past betting lines from Bill Mill's public NBA archive, through December 23. Market prices are from Kalshi and the betting lines from DraftKings through ESPN, both read just before publishing and never used by the forecasts. The scripts are in this blog's [repository](https://github.com/Sir-Teo/blogs/tree/main/_tools/nba-christmas).

</details>
