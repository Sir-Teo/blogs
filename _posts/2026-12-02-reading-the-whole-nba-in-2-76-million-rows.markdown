---
layout: post
title: "Reading the whole NBA in 2.76 million rows"
description: >-
  I hid the names and grouped 327 NBA players by how they play. LeBron James landed with
  Jokić and Wembanyama. Guess a player from six numbers.
summary: "I hid the names and positions. Why did LeBron, Jokić and Wembanyama end up in the same group?"
image: /assets/social/reading-the-whole-nba-in-2-76-million-rows.png
date: 2026-12-02 16:30:00 -0500
series: basketball
tags: [NBA, basketball, statistics, LeBron James]
excerpt: >-
  I put two NBA seasons into one database: every shot, who was on the floor, and what each
  player is paid. Then I hid the names and grouped the players by how they play.
styles:
  - /assets/css/quiet.css
  - /assets/css/nba-league.css
scripts:
  - /assets/js/nba-league.js
---

I hid the players' names, ages and positions and grouped them by how they played last season. One group had just twelve players. I expected to find Nikola Jokić and Victor Wembanyama there. I didn't expect to find LeBron James.

The grouping only saw numbers. Here are six of them for one player. Who is it?

<figure class="fig wide quiet nba" id="nba-guess" data-src="{{ '/assets/data/nba/archetypes_defense.json' | relative_url }}">
  <div class="nba-body"></div>
  <figcaption>Each bar ranks the player among 327 who played regularly in 2025–26. Zero is the lowest in the league and 100 the highest. A long Threes bar means a large share of his shots are threes. The grouping itself used 29 measures like these.</figcaption>
</figure>

In October I put [LeBron James's twenty-three seasons]({{ site.baseurl }}{% post_url 2026-10-25-making-the-goat-case-for-lebron-james %}) into one browser tab. This time I wanted to see where he fit in the whole league.

On December 2, 2026, I took a snapshot of the season so far and joined it to the full 2025–26 season. It came to 2.76 million rows, including 288,059 shots with court coordinates and 326,174 possessions where I know all ten players on the floor. Those possessions leave out garbage time, when the game is already decided.

I could now ask very different questions about the same players. Where do they shoot from? How much better does their team play with them? What does the team pay for that difference?

In the figures, Wembanyama is red and LeBron is gold.

## The geometry flipped

<figure class="fig wide nba" id="nba-league" data-src="{{ '/assets/data/nba/league.json' | relative_url }}" style="--reserve: 441px">
  <div class="nba-body"></div>
  <figcaption><span class="only-hover">Hover over</span><span class="only-touch">Tap</span> a team to compare its wins with how it played. Show luck moves all thirty to where their records would put them. LeBron’s Philadelphia is ringed in gold. Garbage time doesn’t count here. The other tabs follow 12 years of shooting and rebounding, and compare play types over 233,000 plays.</figcaption>
</figure>

<a class="act" href="#nba-league" data-do="history">Follow the last 12 years</a>. Teams went from 24.1 three-point attempts per game in 2015–16 to a record 37.8 this fall. Threes now account for 43.1% of all shots. Over that stretch, teams gained nearly eight points per hundred possessions.

The surprise is what happened after a miss. For years, coaches had a good reason to send players back on defense early. Chasing an offensive rebound could give up a fast break. Offensive rebounds hovered around 10 a game, dipping to 9.7 in 2017–18 and 9.8 in 2020–21. Then they rose every year. They reached 11.4 in 2025–26, up 16% from 2020–21, and 11.9 early this season, up 21%.

How much is a second chance worth? <a class="act" href="#nba-league" data-do="synergy">Compare the play types</a>. Putbacks rank third at 1.130 points per play. Only cuts (1.319) and transition (1.139) pay more. Roll men earn 1.125. The ball handler in a pick-and-roll averages 0.881, although Shai Gilgeous-Alexander managed 1.199 on 578 such plays.

Three teams started 17–5. Select <a class="act" href="#nba-league" data-do="team-phi">Philadelphia</a> first. Its play was worth 11.8 wins, a gap of 5.2, the largest in the league. EPM, short for estimated plus-minus, puts a number on how much a player or team adds per 100 possessions. Philadelphia's was −0.04, although the team outscored opponents by 3.6 points per 100 possessions with LeBron on the floor.

<a class="act" href="#nba-league" data-do="team-bos">Boston</a> went 13–8 despite ranking second in Team EPM (+7.63), 2.7 wins short of its projection. Now try another of the 17–5 teams, <a class="act" href="#nba-league" data-do="team-sas">San Antonio</a>. Its +12.2 net rating put it on a 67.0-win pace even while it shot 2.43 percentage points below expectation.

## What a shot is actually worth

<figure class="fig wide nba" id="nba-shots" data-src="{{ '/assets/data/nba/shots.json' | relative_url }}" style="--reserve: 473px">
  <div class="nba-body"></div>
  <figcaption>Drag to turn the court. The taller the column, the more shots from that spot. For the whole league, color is how many points a shot from there is worth. Pick a player, and color shows where he shoots better or worse than the league. The maps cover 2025–26 and 2026–27 together.</figcaption>
</figure>

My first model could tell a make from a miss perfectly. That was the bug. The NBA's V3 logs gave away the answer in `action_type` and left `score_home` blank on misses. That's how I got a perfect score.

I removed both clues and used only what was knowable as the shot left the player's hand, including location, time pressure and shot type. I split the 288,059 shots into five groups, trained a gradient-boosted model on four at a time and estimated the chance of a make for every shot in the fifth. Shown one make and one miss, the honest model picks the make 66% of the time.

That sounds low. But AWS runs the NBA's official model, which tracks 29 joints on every player's body, and it publishes expected percentages for 25 players. <a class="act" href="#nba-shots" data-do="aws">Mine nearly match</a>: the correlation is 0.948, or 0.915 if you leave out Zion Williamson. Mine only knows the place, the clock and the kind of shot.

Turn the <a class="act" href="#nba-shots" data-do="league">whole league’s court</a> and compare three spots. A shot at the rim is worth more than 1.35 expected points. A corner three is worth about 1.14, a mid-range jumper about 0.86.

Pick <a class="act" href="#nba-shots" data-do="star-lebron">LeBron James</a> on the 3D court. Of his 1,312 shots across 2025–27, 211 came this season. At 41, **he still takes 42.2% of his 2026–27 shots at the rim**. His true shooting percentage is 59.1%.

Among high-volume shooters on the AWS board, <a class="act" href="#nba-shots" data-do="star-luka">Luka Dončić</a> takes the toughest shots (38.9% expected FG%, #1 in gravity at 18.8). He still scored +49.4 points above expectation.

Who else beats expectation? <a class="act" href="#nba-shots" data-do="star-spencer">Cam Spencer</a> (+17.4%, worth +56.4 points) and <a class="act" href="#nba-shots" data-do="star-curry">Stephen Curry</a> (+12.5%). At the other end, <a class="act" href="#nba-shots" data-do="star-embiid">Joel Embiid</a> (−43.6 points) and Brandon Miller (−51.6) scored less than their shots would suggest.

## One outlier topping seven of nine models, and one still going at 41

<figure class="fig wide nba" id="nba-impact" data-src="{{ '/assets/data/nba/impact.json' | relative_url }}" style="--reserve: 493px">
  <div class="nba-body"></div>
  <figcaption>276 players this season. Offense and defense make the floor, and the higher the dot, the more the player helps. Drag to turn, then switch models and watch who moves. By age uses season ages, so LeBron is at 42 (he’s 41 until December 30) and Wembanyama at 23 (22 until January 4).</figcaption>
</figure>

Do the models agree on who helps a team win? I built my own measure of adjusted plus-minus (RAPM). It accounts for who played with and against each player, and pulls estimates toward zero with ridge regression. I used 326,174 possessions from 2025–27 with all ten players identified, excluding garbage time. The model put home advantage at +1.84 points per 100 possessions.

I compared it with Actual and Expected EPM, OpenRAPM, ESPN Net Points, Basketball-Reference BPM, DARKO DPM, BBall Index LEBRON and AWS Leverage.

<a class="act" href="#nba-impact" data-do="morph-rapm">Switch to my RAPM</a>. Most players move. <a class="act" href="#nba-impact" data-do="pick-wemby">Victor Wembanyama</a> stays on top. He leads Actual EPM (+11.14), Expected EPM (+12.08), OpenRAPM (+10.13) and my own RAPM (+8.25, including +5.48 on defense).

He also leads LEBRON (+9.33) and BPM (+16.2) and shares first place in DARKO (+7.0). His combined score is 4.59 standard deviations above average, ahead of Stephen Curry (+3.52) and Luka Dončić (+2.98).

There are exceptions. Curry leads him in ESPN Net Points. Wembanyama ranks fourth in overall AWS Leverage, though he leads its defensive measure at 2.35.

<a class="act" href="#nba-impact" data-do="morph-age">Line them up by age</a>. Wembanyama is 22 and Curry (+3.52σ) is 38. At the far right is **<a class="act" href="#nba-impact" data-do="pick-lebron">LeBron James</a>**. At 41, he’s about a year and a half older than the next oldest rotation player, Al Horford (40).

LeBron ranks 56th of 276 when six of the models are combined, 0.71 standard deviations above average. What surprised me was where his +1.14 in my RAPM came from. Defense alone was worth +1.29.

<a class="act" href="#nba-impact" data-do="matrix">Do the models agree with each other?</a> Not always, and hot shooting is one reason. BPM and ESPN Net Points both rise when a player is making more shots than expected (a rank correlation of 0.54). My RAPM hardly does (0.13). I left out DARKO, LEBRON and AWS Leverage because each covers only 21 to 25 players in my data.

For <a class="act" href="#nba-impact" data-do="pick-edey">Zach Edey</a> RAPM and BPM point in opposite directions (+5.35 RAPM, −0.6 BPM). For <a class="act" href="#nba-impact" data-do="pick-sabonis">Domantas Sabonis</a> it’s the other way round (+2.4 BPM, −2.67 RAPM).

Open <a class="act" href="#nba-impact" data-do="daily">Daily</a> to follow Wembanyama (+3.20), Cooper Flagg (+2.87) and LeBron (−0.66). Compare them with the biggest gains in May during the 2025–26 playoffs. Towns gained +3.86, Ajay Mitchell +3.58 and Dylan Harper +3.35.

## Positions are dead; seven behavioral worlds replaced them

<figure class="fig wide nba" id="nba-archetypes" data-src="{{ '/assets/data/nba/archetypes_defense.json' | relative_url }}" style="--reserve: 465px">
  <div class="nba-body"></div>
  <figcaption>Each dot is one of 327 players, and players with similar games sit close together. The colors are the seven groups, from the 2025–26 regular season. Pick one to compare his six numbers with his group’s. Defense shows who guarded guards, forwards and centers, and which teams have been lucky this season.</figcaption>
</figure>

Box scores list five positions. On the floor, a center like Nikola Jokić can run the offense and Chet Holmgren can guard every position. So I left out positions and ages and described each player by 29 measures of size, movement, shooting and hustle, plus the kinds of plays he finishes. Then I had an algorithm sort the 327 into seven groups of similar players.

Of the seven groups, the twelve <a class="act" href="#nba-archetypes" data-do="hub-bigs">Unicorn Hub Bigs</a> had the highest average EPM (+3.23). Next came Primary On-Ball Engines (+1.08) and <a class="act" href="#nba-archetypes" data-do="rim-anchors">Vertical Rim Anchors</a> (+0.83), including Jalen Duren, Jarrett Allen, Neemias Queta and Donovan Clingan. Perimeter shooters (−0.93) and 3&D specialists (−1.21) came last on average, though some stand out on defense.

Look for the gold diamond inside that group of twelve. It's <a class="act" href="#nba-archetypes" data-do="lebron-world">LeBron James</a>. In his 23rd season, playing for the Lakers, he had enough in common with 7-foot-4 Wembanyama, Nikola Jokić, Giannis and Joel Embiid to land in the same group. Each had the size to play inside and the passing to run the offense.

Open <a class="act" href="#nba-archetypes" data-do="defense">Defense</a>. The three colors around each dot show how often a player matched up with guards, forwards and centers in 2025–26. I scored how evenly he split those assignments. An even third each is 1.00.

<a class="act" href="#nba-archetypes" data-do="def-wemby">Wembanyama</a> came close at 0.99 (27% guards, 39% forwards, 34% centers). He led the league in D-EPM (+4.94). Opponents shot 48.4% at the rim against him and 40.0% against <a class="act" href="#nba-archetypes" data-do="def-queta">Neemias Queta</a>.

In his 23rd season, <a class="act" href="#nba-archetypes" data-do="def-lebron">LeBron</a> scored 0.87 (42% guards, 47% forwards, 11% centers). Opponents shot 76% at the rim against him. His +1.29 in my RAPM covers both seasons.

<span class="only-hover">Hover over</span><span class="only-touch">Tap</span> a team in the second chart. San Antonio, Boston and Detroit allowed below-average shot quality. Their opponents also shot 2.5 to 3 percentage points below expectation. Minnesota had the #1 defensive rating (105.5) and an even bigger gap (+5.74 percentage points in its favor).

## The $221.7 million wall

<figure class="fig wide nba" id="nba-cap" data-src="{{ '/assets/data/nba/cap.json' | relative_url }}" style="--reserve: 447px">
  <div class="nba-body"></div>
  <figcaption>All 30 payrolls against how many games each team plays well enough to win. A green ring is value from cheap rookie deals, a dashed ring is a team with 100 or more games lost to injury. Contracts shows 418 players: the line from each dot to the dashed curve is the gap between his pay and what teams usually pay for that many wins.</figcaption>
</figure>

Look at the shaded area past $221.686 million, the NBA's second apron for 2026–27. **All thirty teams are below it.** Going over limits a team's ability to combine salaries in trades, use exceptions or sign players after buyouts. It also freezes a first-round pick seven years out.

Seven teams came within about $1 million to $8 million of the line. <a class="act" href="#nba-cap" data-do="wall-orl">Orlando</a> ($220.56M) and New York ($220.40M) came closest, followed by Golden State ($219.76M), Denver ($219.14M), <a class="act" href="#nba-cap" data-do="wall-okc">Oklahoma City</a> ($218.06M), Minnesota ($215.33M) and Phoenix ($213.78M). Oklahoma City had already lost a league-high 123 player-games to injury.

What should a player cost? I used 252 non-rookie contracts to estimate what teams pay veterans: $6.68 million to start with, and $3.77 million for each win a player is projected to add. <a class="act" href="#nba-cap" data-do="market-rookie">Compare that with the rookie deals</a>.

At 22, Victor Wembanyama earns $16.87 million. The model puts him at about $68 million (+$51.1M surplus). That $68 million is my ceiling. Without it the estimate is about $77 million.

<a class="act" href="#nba-cap" data-do="wall-sas">San Antonio</a> also has Dylan Harper (+$20.6M) and Stephon Castle (+$19.9M). Across all its rookie contracts, the team on a 67-win pace has nearly **+$97 million in estimated surplus**. Among veterans the leaders are Neemias Queta (+$26.1M), Ty Jerome (+$25.5M) and Shai Gilgeous-Alexander (+$24.3M).

Now find <a class="act" href="#nba-cap" data-do="market-lebron">41-year-old LeBron James on a $3.88 million deal</a>. My estimate is $25.0 million, a **surplus of $21.1 million**, #1 among non-rookies over 30. In <a class="act" href="#nba-cap" data-do="market-albatross">the other direction</a>, look just above him for his Philadelphia teammates Jaylen Brown (−$38.0M) and Joel Embiid (−$23.6M).

I started with two players the algorithm put in the same group. Their contracts tell two different stories. San Antonio gets Wembanyama at 22 on a rookie deal. Philadelphia gets LeBron at 41 for $3.88 million. With every team below the same spending line on December 2, those two ways of buying a playmaker look especially valuable.

<details class="nba-methods" markdown="1">
<summary>Data, models, scores and downloads</summary>

**Sources.** I ran the analysis in a local DuckDB database (71 tables, 2,763,152 rows). The **December 2, 2026** snapshot draws on nine public data pipelines.

**SportsDataverse** supplied 185 Parquet files covering all 12 NBA.com optical tracking tables, Synergy play types, matchups, hustle, lineups, 288,059 shots, 339,714 possessions, the Draft Combine, injury reports and ESPN play-by-play.

From **Bill Mill’s nightly remote DuckDB** I took `Actual & Expected EPM`, `Daily EPM`, `OpenRAPM`, the `Cleaning the Glass` team summary, `ESPN Net Points`, salaries, betting lines and rotations.

I also used the **PBPStats** live JSON API, **Shufinskiy’s** archive and **ESPN Live** standings. **Basketball-Reference** supplied `BPM`/`VORP`, payrolls through 2031–32 and 85 years of history.

The 2025–26 closing ATS lines came from **Hugging Face** (1,315 games, ROC-AUC 0.7582, Brier 0.1970). I checked the public 2026–27 leaderboards in the browser for **AWS *Inside the Game*** (`Gravity`, `Shot Difficulty`, `Leverage`), **`DARKO`**, **`nbarapm.com`** and **`BBall Index LEBRON`**.

**(1) Expected shot value (`xFG%`).** I removed V3 `action_type` and `score_home/away` because they gave away the result. I kept court geometry, clock pressure and the `sub_type` shooting motion available before release.

I used stratified 5-fold cross-validation with `HistGradientBoostingClassifier` on 288,059 shots. Each prediction came from a model trained on the other folds (ROC-AUC 0.6621, Brier 0.2238). Against AWS `xFG%`, which uses 29 joints tracked at 60 Hz, I got r = 0.948 for n = 25 players.

**(2) Multi-season RAPM.** I fit a sparse L2 regression (λ = 2600) on 326,174 possessions with all ten players known, excluding garbage time. I weighted 2025–26 by 0.70 and 2026–27 by 1.00. Home court was worth +1.84 points per 100 possessions. I also fit separate Four-Factor RAPM models for `eFG`, `TOV` and `ORB`.

**(3) Player types.** I grouped 327 rotation players from 2025–26 (at least 800 minutes) using 29 physical, tracking, shot-zone and hustle measures plus Synergy offensive play-type shares. I left out position labels and ran `StandardScaler → PCA (10 PCs, 88.3%) → K-Means (k = 7)`.

The matchup splits, rim defense and D-EPM figures use 2025–26 (at least 1,000 minutes). DRAPM comes from the two-season fit in (2).

**(4) Contract surplus.** I fit an ordinary least squares (OLS) curve to salaries and projected 82-game eWins for 252 veterans on non-rookie deals ($2M or more). I limited estimated fair value to $2M–$68M.

I compared payrolls with the 2026–27 CBA thresholds of $164.961M for the cap, $200.428M for the tax, $209.015M for the 1st apron and $221.686M for the 2nd apron.

**(5) Smaller measures.** The table of eight models holds Spearman rank correlations over 276 players. Matchup balance is the Shannon entropy of a defender's time on guards, forwards and centers, scaled so that an even split is 1. LeBron's other numbers are +1.92 EPM, +4.3 BPM and 2.58 AWS Leverage.

[League & 12-Year Data (JSON)]({{ '/assets/data/nba/league.json' | relative_url }}) · [288K Hex Court & SMOE (JSON)]({{ '/assets/data/nba/shots.json' | relative_url }}) · [Player Impact Models (JSON)]({{ '/assets/data/nba/impact.json' | relative_url }}) · [Archetypes & Defense (JSON)]({{ '/assets/data/nba/archetypes_defense.json' | relative_url }}) · [Second-Apron Cap & Surplus (JSON)]({{ '/assets/data/nba/cap.json' | relative_url }}) · [Source Audit (JSON)]({{ '/assets/data/nba/sources.json' | relative_url }})

</details>
