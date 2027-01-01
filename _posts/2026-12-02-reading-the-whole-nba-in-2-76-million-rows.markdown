---
layout: post
title: "Reading the whole NBA in 2.76 million rows"
description: >-
  A 71-table database of the 2025–26 and 2026–27 NBA: 288,059 shots, nine
  impact models, LeBron James at 41, and a payroll line none of 30 teams crossed.
summary: "I hid the names and positions. Why did LeBron, Jokić and Wembanyama end up in the same group?"
image: /assets/social/reading-the-whole-nba-in-2-76-million-rows.png
date: 2026-12-02 16:30:00 -0500
series: basketball
tags: [NBA, basketball, statistics, LeBron James]
excerpt: >-
  I pulled 2.76 million rows across 71 tables spanning the 2025–26 and live
  2026–27 NBA—288,059 shots, 326,174 ten-man possessions, optical tracking,
  Synergy, salaries, and nine impact models—to trace how two hard walls remade
  the league from 41-year-old LeBron James to 22-year-old Victor Wembanyama.
styles:
  - /assets/css/nba-league.css
scripts:
  - /assets/js/nba-league.js
---

I hid the players' names, ages and positions and grouped them by how they played last season. One group had just twelve players. I expected to find Nikola Jokić and Victor Wembanyama there. I didn't expect to find LeBron James.

In October I put [LeBron James's twenty-three seasons]({{ site.baseurl }}{% post_url 2026-10-25-making-the-goat-case-for-lebron-james %}) into one browser tab. This time I wanted to see where he fit in the whole league.

On December 2, 2026, I took a snapshot of the season so far and joined it to the full 2025–26 season. My local DuckDB database ended up with 2,763,152 rows in 71 tables. That includes 288,059 shots with court coordinates and 326,174 possessions where I know all ten players on the floor, after filtering out garbage time.

I could now ask very different questions about the same players. Where do they shoot from? How much better does their team play with them? What does the team pay for that difference?

The five figures use 452 KB of JSON and run in your browser without a chart library. Look for Wembanyama in red and LeBron in gold (`★`).

## The geometry flipped

<figure class="fig wide nba" id="nba-league" data-src="{{ '/assets/data/nba/league.json' | relative_url }}" style="--reserve: 441px">
  <div class="nba-body"></div>
  <figcaption><span class="only-hover">Hover</span><span class="only-touch">Tap</span> a team to see its five-man lineup and the line between actual and expected wins. Win-Luck Drift shows that gap for all thirty teams, with LeBron’s Philadelphia in gold. The efficiency figures exclude garbage time. The other tabs track 12 years of offensive rebounds and compare play types across 233,000 Synergy possessions.</figcaption>
</figure>

Open <a class="act" href="#nba-league" data-do="history">12-Year Shift</a> and follow the two lines. Teams went from 24.1 three-point attempts per game in 2015–16 to a record 37.8 this fall. Threes now account for 43.1% of all shots. Over that stretch, teams gained nearly eight points per hundred possessions.

The surprise is what happened after a miss. For years, coaches had a good reason to send players back on defense early. Chasing an offensive rebound could give up a fast break. Offensive rebounds hovered around 10 a game, dipping to 9.7 in 2017–18 and 9.8 in 2020–21. Then they rose every year. They reached 11.4 in 2025–26, up 16% from 2020–21, and 11.9 early this season, up 21%.

How much is a second chance worth? In <a class="act" href="#nba-league" data-do="synergy">Play-Type Yield</a>, putbacks rank third across 233,000 Synergy possessions at 1.130 points per play. Only cuts (1.319) and transition (1.139) pay more. Roll men earn 1.125. The ball handler in a pick-and-roll averages 0.881, although Shai Gilgeous-Alexander managed 1.199 on 578 such plays.

Two teams started 17–5. Select <a class="act" href="#nba-league" data-do="team-phi">Philadelphia</a> first. The model expected 11.8 wins, a gap of 5.2, the largest in the league. Philadelphia's estimated plus-minus (Team EPM) was −0.04, although the team outscored opponents by 3.6 points per 100 possessions with LeBron on the floor.

<a class="act" href="#nba-league" data-do="team-bos">Boston</a> went 13–8 despite ranking second in Team EPM (+7.63), 2.7 wins short of its projection. Now try the other 17–5 team, <a class="act" href="#nba-league" data-do="team-sas">San Antonio</a>. Its +12.2 net rating put it on a 67.0-win pace even while it shot 2.43 percentage points below expectation.

## What a shot is actually worth

<figure class="fig wide nba" id="nba-shots" data-src="{{ '/assets/data/nba/shots.json' | relative_url }}" style="--reserve: 473px">
  <div class="nba-body"></div>
  <figcaption>Drag the 3D court to explore 288,059 shots from 2025–27. Height shows how often players shot from each spot. Color shows expected points per shot for the league, or how far a player’s shooting percentage was above or below the league average in that zone. Arcs connect the busiest spots to the rim. Try LeBron’s map, which combines 2025–26 and 2026–27 like the other player maps. Switch to Top-Down 2D, Shot-Making or the AWS comparison.</figcaption>
</figure>

My first model could tell a make from a miss perfectly. That was the bug. The NBA's V3 logs gave away the answer in `action_type` and left `score_home` blank on misses. That's how I got `ROC-AUC = 1.000`.

I removed both clues and used only what was knowable as the shot left the player's hand, including location, time pressure and shot type. I split the 288,059 shots into five groups, trained a gradient-boosted model on four at a time and estimated the chance of a make (`xFG%`) for every shot in the fifth. The new scores were `ROC-AUC = 0.662` and `Brier = 0.224`.

Open <a class="act" href="#nba-shots" data-do="aws">AWS r = 0.948</a> to compare the predicted shooting percentages (`xFG%`) for the 25 players on AWS's public board. The correlation is 0.948, or 0.915 if you leave out Zion Williamson. The official *Inside the Game* model tracks 29 joints at 60 Hz. Mine has no pose data.

Rotate the <a class="act" href="#nba-shots" data-do="league">League Surface</a> and compare three spots. A shot at the rim is worth more than 1.35 expected points. A corner three is worth about 1.14, a mid-range jumper about 0.86.

Pick <a class="act" href="#nba-shots" data-do="star-lebron">LeBron James</a> on the 3D court. Of his 1,312 shots across 2025–27, 211 came this season. At 41, **he still takes 42.2% of his 2026–27 shots at the rim**. His true shooting percentage is `59.1%`.

Among high-volume shooters on the AWS board, <a class="act" href="#nba-shots" data-do="star-luka">Luka Dončić</a> takes the toughest shots (38.9% expected FG%, #1 in gravity at 18.8). He still scored +49.4 points above expectation.

Compare shooting above expectation for <a class="act" href="#nba-shots" data-do="star-spencer">Cam Spencer</a> (+17.4% SMOE, +56.4 points) and <a class="act" href="#nba-shots" data-do="star-curry">Stephen Curry</a> (+12.5%). At the other end, <a class="act" href="#nba-shots" data-do="star-embiid">Joel Embiid</a> (−43.6 points) and Brandon Miller (−51.6) scored less than their shots would suggest.

## One outlier topping seven of nine models, and one still going at 41

<figure class="fig wide nba" id="nba-impact" data-src="{{ '/assets/data/nba/impact.json' | relative_url }}" style="--reserve: 493px">
  <div class="nba-body"></div>
  <figcaption>Drag the 3D chart to compare 276 qualifying players in 2026–27. Switch between Expected EPM, my Custom Ridge RAPM from 326,174 possessions and Age 19→42. The age view uses season ages. LeBron plots at 42 (he’s 41 until December 30) and Wembanyama at 23 (22 until January 4). Try the 8-Metric Spearman Matrix for agreement between rankings or Daily for changes over time.</figcaption>
</figure>

Do the models agree on who helps a team win? I built my own measure of adjusted plus-minus (RAPM). It accounts for who played with and against each player, and pulls estimates toward zero with ridge regression. I used 326,174 possessions from 2025–27 with all ten players identified, excluding garbage time. The model put home advantage at +1.84 points per 100 possessions.

I compared it with Actual and Expected EPM, OpenRAPM, ESPN Net Points, Basketball-Reference BPM, DARKO DPM, BBall Index LEBRON and AWS Leverage.

Switch from Expected EPM to <a class="act" href="#nba-impact" data-do="morph-rapm">326K RAPM</a>. Most players move. <a class="act" href="#nba-impact" data-do="pick-wemby">Victor Wembanyama</a> stays on top. He leads Actual EPM (+11.14), Expected EPM (+12.08), OpenRAPM (+10.13) and my own RAPM (+8.25, including +5.48 on defense).

He also leads LEBRON (+9.33) and BPM (+16.2) and shares first place in DARKO (+7.0). His combined score is 4.59 standard deviations above average, ahead of Stephen Curry (+3.52) and Luka Dončić (+2.98).

There are exceptions. Curry leads him in ESPN Net Points. Wembanyama ranks fourth in overall AWS Leverage, though he leads its defensive measure at 2.35.

Click <a class="act" href="#nba-impact" data-do="morph-age">Age 19→42</a> to sort the 276 players by season age. Wembanyama is 22 and Curry (+3.52σ) is 38. At the far right is **<a class="act" href="#nba-impact" data-do="pick-lebron">LeBron James</a>**. At 41, he’s about a year and a half older than the next oldest rotation player, Al Horford (40).

LeBron ranks `#56 of 276` in the combined ranking across six models (`+0.71σ`). He has `+1.92` Actual EPM, `+4.3` BPM and `2.58` AWS Leverage. What surprised me was where his `+1.14` in the 326K RAPM came from. Defense alone was worth `+1.29` DRAPM.

<span class="only-hover">Hover across</span><span class="only-touch">Tap a cell in</span> the <a class="act" href="#nba-impact" data-do="matrix">8-Metric Matrix</a>. I left out DARKO, LEBRON and AWS Leverage because each covers only 21 to 25 players in my data. BPM and ESPN Net Points both track short-term shot-making (`SMOE`) fairly closely (`ρ = 0.54`). The correlation with possession-based RAPM is `ρ = 0.13`.

For <a class="act" href="#nba-impact" data-do="pick-edey">Zach Edey</a> RAPM and BPM point in opposite directions (+5.35 RAPM, −0.6 BPM). For <a class="act" href="#nba-impact" data-do="pick-sabonis">Domantas Sabonis</a> it’s the other way round (+2.4 BPM, −2.67 RAPM).

Open <a class="act" href="#nba-impact" data-do="daily">Daily</a> to follow Wembanyama (+3.20), Cooper Flagg (+2.87) and LeBron (−0.66). Compare them with the biggest gains in May during the 2025–26 playoffs. Towns gained +3.86, Ajay Mitchell +3.58 and Dylan Harper +3.35.

## Positions are dead; seven behavioral worlds replaced them

<figure class="fig wide nba" id="nba-archetypes" data-src="{{ '/assets/data/nba/archetypes_defense.json' | relative_url }}" style="--reserve: 465px">
  <div class="nba-body"></div>
  <figcaption>Pick one of 327 rotation players to see his six-axis radar chart. Shaded outlines group players with similar games. I used PCA on 29 physical, tracking, shot-zone and hustle measures plus Synergy play-type shares from the 2025–26 regular season, without position labels. Wembanyama and LeBron, then a Laker, both landed in the 12-man Unicorn Hub Bigs group. The other view shows who guarded each position in 2025–26 and compares team defensive luck in 2026–27.</figcaption>
</figure>

Box scores list positions from `PG` through `C`. On the floor, a center like Nikola Jokić can run the offense and Chet Holmgren can guard every position. I left out positions and ages and used PCA to summarize 29 standardized physical, tracking, shot-zone and hustle measures plus Synergy play-type shares for the 2025–26 regular season. Then I used K-Means to group players with similar profiles.

Of the seven groups, the twelve <a class="act" href="#nba-archetypes" data-do="hub-bigs">Unicorn Hub Bigs</a> had the highest average EPM (+3.23). Next came Primary On-Ball Engines (+1.08) and <a class="act" href="#nba-archetypes" data-do="rim-anchors">Vertical Rim Anchors</a> (+0.83), including Jalen Duren, Jarrett Allen, Neemias Queta and Donovan Clingan. Low-usage perimeter shooters (−0.93) and 3&D specialists (−1.21) were near the bottom on average, though some stand out on defense.

Look for the gold diamond inside that group of twelve. It's <a class="act" href="#nba-archetypes" data-do="lebron-world">LeBron James</a>. In his 23rd season, playing for the Lakers, he had enough in common with 7-foot-4 Wembanyama, Nikola Jokić, Giannis and Joel Embiid to land in the same group. Each had the size to play inside and the passing to run the offense.

In <a class="act" href="#nba-archetypes" data-do="defense">Defense: Switchability &amp; Luck</a>, the three colors around each dot show how often a player matched up with guards, forwards and centers in 2025–26. I measured how evenly he split those assignments with Shannon entropy. An even 33/33/33 split scores `1.00`.

<a class="act" href="#nba-archetypes" data-do="def-wemby">Wembanyama</a> came close at `0.99` (27% guards, 39% forwards, 34% centers). He led the league in D-EPM (+4.94). Opponents shot 48.4% at the rim against him and 40.0% against <a class="act" href="#nba-archetypes" data-do="def-queta">Neemias Queta</a> (+3.47 DRAPM).

In his 23rd season, <a class="act" href="#nba-archetypes" data-do="def-lebron">LeBron</a> scored `0.87` on matchup balance (`42%` guards, `47%` forwards, `11%` centers). Opponents shot 76% at the rim against him. His `+1.29` DRAPM covers both seasons.

<span class="only-hover">Hover</span><span class="only-touch">Tap</span> a team in the 2026–27 luck audit. San Antonio, Boston and Detroit allowed below-average shot quality. Their opponents also shot 2.5 to 3 percentage points below expectation. Minnesota had the #1 defensive rating (105.5) and an even bigger gap (+5.74 percentage points in its favor).

## The $221.7 million wall

<figure class="fig wide nba" id="nba-cap" data-src="{{ '/assets/data/nba/cap.json' | relative_url }}" style="--reserve: 447px">
  <div class="nba-body"></div>
  <figcaption>Compare all 30 payrolls with expected wins over 82 games and the four 2026–27 CBA thresholds. Green rings show rookie-scale surplus, dashed amber rings show injuries. In the second view, lines connect 400+ contracts to the veteran pay estimate ($6.68M + $3.77M × eWins, limited to $2M–$68M). Find Wembanyama (+$51M) and LeBron (+$21M on $3.88M), just below Philadelphia’s $50M+ max deals.</figcaption>
</figure>

Look at the shaded area past $221.686 million, the NBA's second apron for 2026–27. **All thirty teams are below it.** Going over limits a team's ability to combine salaries in trades, use exceptions or sign players after buyouts. It also freezes a first-round pick seven years out.

Seven teams came within about $1 million to $8 million of the line. <a class="act" href="#nba-cap" data-do="wall-orl">Orlando</a> ($220.56M) and New York ($220.40M) came closest, followed by Golden State ($219.76M), Denver ($219.14M), <a class="act" href="#nba-cap" data-do="wall-okc">Oklahoma City</a> ($218.06M), Minnesota ($215.33M) and Phoenix ($213.78M). Oklahoma City had already lost a league-high 123 player-games to injury.

Open <a class="act" href="#nba-cap" data-do="market-rookie">Contract Surplus</a>. I used 252 non-rookie contracts to estimate what teams pay veterans. I got `$6.68M + $3.77M` per projected win. The first number is the base salary.

At 22, Victor Wembanyama earns $16.87 million. The model puts him at about $68 million (+$51.1M surplus). That $68 million is my ceiling. Without it the estimate is about $77 million.

<a class="act" href="#nba-cap" data-do="wall-sas">San Antonio</a> also has Dylan Harper (+$20.6M) and Stephon Castle (+$19.9M). Across all its rookie contracts, the team on a 67-win pace has nearly **+$97 million in estimated surplus**. Among veterans the leaders are Neemias Queta (+$26.1M), Ty Jerome (+$25.5M) and Shai Gilgeous-Alexander (+$24.3M).

Now find <a class="act" href="#nba-cap" data-do="market-lebron">41-year-old LeBron James on a $3.88 million deal</a>. My estimate is `$25.0 million`, a **`+$21.1M` surplus**, #1 among non-rookies over 30. In <a class="act" href="#nba-cap" data-do="market-albatross">Albatrosses</a>, look just above him for his Philadelphia teammates Jaylen Brown (−$38.0M) and Joel Embiid (−$23.6M).

I started with two players the algorithm put in the same group. Their contracts tell two different stories. San Antonio gets Wembanyama at 22 on a rookie deal. Philadelphia gets LeBron at 41 for $3.88 million. With every team below the same spending line on December 2, those two ways of buying a playmaker look especially valuable.

<details class="nba-methods" markdown="1">
<summary>Data lakehouse, models, leakage catch, and downloadable files</summary>

**Sources.** I ran the analysis in a local DuckDB database (`71` tables, `2,763,152` rows). The **December 2, 2026** snapshot draws on nine public data pipelines.

**SportsDataverse** supplied `185` Parquet files covering all 12 NBA.com optical tracking tables, Synergy play types, matchups, hustle, lineups, `288,059` shots, `339,714` possessions, the Draft Combine, injury reports and ESPN play-by-play.

From **Bill Mill’s nightly remote DuckDB** I took `Actual & Expected EPM`, `Daily EPM`, `OpenRAPM`, the `Cleaning the Glass` team summary, `ESPN Net Points`, salaries, betting lines and rotations.

I also used the **PBPStats** live JSON API, **Shufinskiy’s** archive and **ESPN Live** standings. **Basketball-Reference** supplied `BPM`/`VORP`, payrolls through `2031–32` and 85 years of history.

The `2025–26` closing ATS lines came from **Hugging Face** (`1,315` games, `ROC-AUC = 0.7582`, `Brier = 0.1970`). I checked the public 2026–27 leaderboards in the browser for **AWS *Inside the Game*** (`Gravity`, `Shot Difficulty`, `Leverage`), **`DARKO`**, **`nbarapm.com`** and **`BBall Index LEBRON`**.

**(1) Expected shot value (`xFG%`).** I removed V3 `action_type` and `score_home/away` because they gave away the result. I kept court geometry, clock pressure and the `sub_type` shooting motion available before release.

I used stratified 5-fold cross-validation with `HistGradientBoostingClassifier` on `288,059` shots. Each prediction came from a model trained on the other folds (`ROC-AUC = 0.6621`, `Brier = 0.2238`). Against AWS `xFG%`, which uses 29 joints tracked at 60 Hz, I got `r = 0.948` for `n = 25` players.

**(2) Multi-season RAPM.** I fit a sparse L2 regression (`λ = 2600`) on `326,174` possessions with all ten players known, excluding garbage time. I weighted `2025–26` by `0.70` and `2026–27` by `1.00`. Home court was worth `+1.84 pts/100`. I also fit separate Four-Factor RAPM models for `eFG`, `TOV` and `ORB`.

**(3) Player types.** I grouped `327` rotation players from `2025–26` (`min >= 800`) using `29` physical, tracking, shot-zone and hustle measures plus Synergy offensive play-type shares. I left out position labels and ran `StandardScaler → PCA (10 PCs, 88.3%) → K-Means (k = 7)`.

The matchup splits, rim defense and D-EPM figures use `2025–26` (`min >= 1000`). DRAPM comes from the two-season fit in (2).

**(4) Contract surplus.** I fit an ordinary least squares (OLS) curve to salaries and projected 82-game eWins for `252` veterans on non-rookie deals (`salary >= $2M`). I limited estimated fair value to `$2M`–`$68M`.

I compared payrolls with the `2026–27` CBA thresholds of `$164.961M` for the cap, `$200.428M` for the tax, `$209.015M` for the 1st apron and `$221.686M` for the 2nd apron.

[League & 12-Year Data (JSON)]({{ '/assets/data/nba/league.json' | relative_url }}) · [288K Hex Court & SMOE (JSON)]({{ '/assets/data/nba/shots.json' | relative_url }}) · [Player Impact Models (JSON)]({{ '/assets/data/nba/impact.json' | relative_url }}) · [Archetypes & Defense (JSON)]({{ '/assets/data/nba/archetypes_defense.json' | relative_url }}) · [Second-Apron Cap & Surplus (JSON)]({{ '/assets/data/nba/cap.json' | relative_url }}) · [Source Audit (JSON)]({{ '/assets/data/nba/sources.json' | relative_url }})

</details>
