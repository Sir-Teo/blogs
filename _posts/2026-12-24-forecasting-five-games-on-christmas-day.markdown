---
layout: post
title: "Forecasting five games on Christmas Day"
summary: "How often does Curry hit six threes and still lose? Try your own questions on 3,000 simulations per game."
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

Can Stephen Curry hit six threes and still lose? How often do all five favourites win? Those are the kinds of questions I want to argue about over Christmas dinner.

Tomorrow's five NBA games start at noon in New York and run past midnight. I gave the whole slate to StatsEye, my forecasting engine, so we can try those questions on thousands of simulated Christmas Days.

I froze the forecast on the evening of December 24, after all ten teams filed their injury reports. The biggest news was that Luka Dončić was out. Whatever we hear in the morning, the numbers here will stay as they are.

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

A player’s scoring and his team’s chances of winning are linked. I can’t answer “Will he score 30 *and* win?” by multiplying two percentages. Instead, StatsEye plays each game possession by possession, keeping track of substitutions and the box score. Your browser counts how often both things happen in the same game, using 3,000 simulations per matchup.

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

Take <a class="act" href="#xm-what" data-game="NYK" data-p="1641705">Wembanyama</a> out of the lineup and the Knicks' chances jump from 42% to 58%. That's the biggest swing on the slate.

<a class="act" href="#xm-what" data-game="GSW" data-p="201939">Curry</a> is the close call because of his sore elbow. The Warriors win 46% of simulations with him and 31% without him. Sitting <a class="act" href="#xm-what" data-game="MIN" data-p="1628983">Gilgeous-Alexander</a> or <a class="act" href="#xm-what" data-game="GSW" data-p="203999">Jokić</a> costs his team about 14 percentage points.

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
  <figcaption>Look at the teams StatsEye gave a 70% chance. How often did they win? A dot on the dashed line means the two percentages match. Larger dots represent more games. The thin lines show how much variation to expect by chance.</figcaption>
</figure>

This season StatsEye picked 306 winners in 452 games. The closing line picked 299. I'd be careful about reading much into those seven games.

The closing line picked more winners in three of the previous four seasons and came closer to the final margin in all five. I also used those first four seasons to choose the settings. Only this season tests them on fresh games.

It has weak spots. It gives home teams too much credit this season, when they have won only half their games. It expects more close games than there have been, and too few double-doubles and triple-doubles. And a chance of 70% means it should be wrong three times in ten.

In the first version, 29% of simulated games ended with a margin of at least 20 points. In real games it was 19%. And my stars kept scoring too little. When I added up the minutes, I found I'd given the bench more time than there was to play.

I fixed both problems before running the Christmas forecast. I used games through November to tune how much a player's scoring varies from night to night, then checked that setting on December games.

## Where it disagrees with the market

<figure class="fig wide quiet xm" id="xm-market" data-src="{{ '/assets/data/nba-christmas/christmas.json' | relative_url }}">
  <div class="xm-body"></div><p class="xm-status" role="status"></p>
  <figcaption>Each dot compares the odds of a player scoring at least 20 points, 30 points or another target. Select a player to connect his dots. Above the diagonal, StatsEye gives him a better chance than the market does. Below it, the market is more optimistic.</figcaption>
</figure>

StatsEye and the market mostly agree on who wins four of the five games. The exception is the Lakers. With Dončić out, the market calls it a toss-up. StatsEye still gives the Lakers a 59% chance.

The gap is wider for individual players. The market expects more from most stars, especially Curry, Gilgeous-Alexander and Giannis Antetokounmpo. For Curry, most of the gap comes down to the chance he sits out.

Does StatsEye routinely underestimate stars? This season it projected at least 26 points for a player 144 times. Those forecasts averaged 29.2 points. The players averaged 29.9. That small miss doesn't explain the gap. The market may know something about these particular games that StatsEye doesn't. We'll see tomorrow.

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
