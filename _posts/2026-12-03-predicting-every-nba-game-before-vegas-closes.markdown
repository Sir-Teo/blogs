---
layout: post
title: "Predicting every NBA game before Vegas closes"
summary: "How much is an injury report worth if you know exactly when it arrived?"
description: >-
  My NBA model missed by 11.19 points a game and the Vegas closing line by 10.86. The line did
  move toward its morning forecast. Pick a side and see.
image: /assets/social/predicting-every-nba-game-before-vegas-closes.png
date: 2026-12-03 14:30:00 -0500
series: basketball
tags: [NBA, basketball, forecasting, sports betting, statistics]
excerpt: >-
  Can 2.76 million rows of NBA data forecast games as well as Vegas? I tested a model on
  1,631 games it hadn't seen, then let it play out 10,000 versions of the 2026–27 season.
styles:
  - /assets/css/quiet.css
  - /assets/css/apex-nba.css
scripts:
  - /assets/js/apex-nba.js
---

My NBA model missed the final margin by 11.19 points on average. The last point spread before tipoff, the Vegas closing line, missed by 10.86. Even when I gave the model the names of the players who actually took the floor, it couldn't close that gap in the 2025–26 regular season.

The spread is how much the favorite should win by. Vegas posts an opening line, then moves it until tipoff. Here is a real game. Pick a side, then watch where my model and the line ended up.

<figure class="fig wide quiet ax" id="apex-call" data-src="{{ '/assets/data/apex/backtest.json' | relative_url }}">
  <div class="ax-body"></div>
  <figcaption>Every fifth game of the 2025–26 regular season, in a random order after the first. Everything right of the dashed line is a yes. APEX is my model. Here it has been told who played, which nobody knew when the line opened.</figcaption>
</figure>

Yesterday I put [the whole NBA into 2.76 million rows]({{ site.baseurl }}{% post_url 2026-12-02-reading-the-whole-nba-in-2-76-million-rows %}). Today I wanted to see what I could have predicted *before* a game. The tricky part was deciding when to stop the clock.

Take an injury report. If a star is ruled out at noon, a forecast made at breakfast can't use that news. I built **APEX-NBA** around that constraint, from nine seasons of games, opening and closing lines and injury reports with the time on them.

I trained it on 2019–2025 to test 2025–26, then added a season to test 2026–27. Further down, you can <a class="act" href="#apex-lab" data-do="sit-lebron">sit LeBron James</a> and watch his teammates take over his minutes, or do the same to anyone in any matchup.

## The edge lives between open and close

<figure class="fig wide ax" id="apex-backtest" data-src="{{ '/assets/data/apex/backtest.json' | relative_url }}" style="--reserve: 485px; --reserve-narrow: 563px">
  <div class="ax-body"></div>
  <figcaption><span class="only-hover">Hover over</span><span class="only-touch">Tap</span> a date or switch seasons. The curves add up one-unit bets at −110 odds, placed whenever APEX and the opening line were at least 2 points apart. T−6h knows the first injury report of the day. T−15m knows who played, so its profit relies on hindsight. The bars show how far each line moved after it opened: teal toward T−15m, red away. In the table, MAE is the average miss in points, Brier scores the win chances (lower is better) and ATS is how often a pick beat the line. 1,631 games in all, trained only on earlier seasons.</figcaption>
</figure>

I started with the 1,225 games the model hadn't seen from the 2025–26 regular season. I gave APEX no betting odds. Depending on the lineup information it had, it picked the right side of the closing spread in 49.2% to 51.4% of games. Even when the model and the market disagreed by at least 2 points, it covered just 50.7% to 51.8% of the time. At −110 odds you risk 110 to win 100, so breaking even takes 52.4%.

What changes if I score the forecast against the *opening* spread? The T−6h model uses the first injury report of the day. On the 821 games where its margin differed from the opener by at least 2 points, it covered **55.5%** of the time. At one unit a bet that works out to +49.5 units, a 6.0% return on paper. The line moved 0.98 points toward the model on average.

The catch is timing. That first injury report can arrive *after* the opening price has disappeared. The T−15m version goes further and uses the players who actually played. Its 56.3% cover rate and +7.4% return describe a replay with hindsight.

This season the T−6h result has fallen to 52.5% across 181 bets, about break-even.

I also mixed the model with the opening line and called it the market-anchored version. It beat the opener alone on every margin and win measure, though only just: the average miss fell from 11.08 points to 11.02. Open <a class="act" href="#apex-backtest" data-do="cal">Calibration</a> to see whether its percentages can be trusted. They were off by 1.7 points on average, against 2.6 for the closing line. It knew the confirmed lineups too, so the comparison with the opener still benefits from hindsight.

Open <a class="act" href="#apex-backtest" data-do="playoffs">2025–26 Playoffs</a>, again with confirmed lineups. With rotations down to eight players in May, APEX without odds missed the margin by 12.33 points on average, compared with 12.86 for the opener and 12.74 for the close. Across all 85 games it covered 60.0% against the opener and **61.2% against the close** (±5.3 percentage points). In the 33 games where it was at least 2 points from the opener, it covered 63.6%. That’s too few games to rely on.

Now try <a class="act" href="#apex-backtest" data-do="live27">2026–27 Live</a>, 321 games through December 2. With confirmed lineups and the previous day's EPM, the player rating from Dunks & Threes, the model without odds picked the winner 67.9% of the time.

The market-anchored version did better than the closing line on all five margin and win measures, missing by 10.64 points against 10.76. It lost on calibration and on total points, and 321 games is a small sample. In the 67 games where it was at least 2 points from the close, it covered 59.7%.

## Teaching a Kalman filter basketball physics

<figure class="fig wide ax" id="apex-kalman" data-src="{{ '/assets/data/apex/kalman.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 506px">
  <div class="ax-body"></div>
  <figcaption>Each dot is one of 303 rotation players. Drag to turn. My offensive and defensive ratings make the floor, and the height is the Dec 3 xEPM rating from Dunks &amp; Threes, so a dot near the line is a player we agree on. Wembanyama is red (#1) and 41-year-old LeBron is gold (★). Nine seasons shows how the ratings got here. The model’s weights are alongside, or in their own tab on phones.</figcaption>
</figure>

A season average from April will tell you far too much about a game in November. So I start every player at replacement level, the value of a free-agent fill-in. A Kalman filter keeps two running estimates, one for offense and one for defense. It updates them only after each game. Over the summer I widen the uncertainty and adjust for age using a quadratic curve.

Each update combines box-score efficiency with on-court plus-minus adjusted for the opposition. I set the weights using 2024–25 OpenRAPM, before the test period. The correlations were 0.907 on offense and 0.849 on defense.

Follow **<a class="act" href="#apex-kalman" data-do="wemby">Victor Wembanyama</a>** from his 2023 debut. The filter now rates him **+10.03**, #1 overall and on defense, #3 on offense. **<a class="act" href="#apex-kalman" data-do="lebron">LeBron James's gold line (★)</a>** spans all nine seasons. At 41 he’s at +1.41, close to his +1.23 xEPM. Compare him with second-year player <a class="act" href="#apex-kalman" data-do="flagg">Cooper Flagg (+2.78)</a>.

Is any of this right? I didn’t use Dunks & Threes data to fit the filter, so their rating is a fair check. <a class="act" href="#apex-kalman" data-do="scatter">Set the two side by side</a> for the 303 players and the correlation is 0.807.

The player ratings feed a second model, a ridge regression that learned from past games what moves the margin. <a class="act" href="#apex-kalman" data-do="weights">Its largest weights</a> went to offensive talent in the confirmed lineup (+1.70), net talent (+1.61) and shot quality (+1.49). An opponent playing on consecutive nights was worth +0.85.

Two negative weights caught my eye. When opponents missed more threes than expected (−0.56) or the team hit more than expected (−0.45), the model discounted some of the recent gains.

## Live lab: 240 minutes, 16 lineups, and Friday night in Atlanta {#live-lab-240-minutes-2q-worlds-and-friday-night-in-atlanta}

<figure class="fig wide ax" id="apex-lab" data-src="{{ '/assets/data/apex/matchup_engine.json' | relative_url }}" style="--reserve: 502px; --reserve-narrow: 665px">
  <div class="ax-body"></div>
  <figcaption><span class="only-hover">Click</span><span class="only-touch">Tap</span> a player’s row to switch him between IN, GTD (a game-time decision) and OUT, and watch who picks up his minutes. The curve is the forecast for the final margin. Each tick under it is one possible lineup: <span class="only-hover">hover to read it, click to keep it</span><span class="only-touch">tap one to keep it</span>. Switch to 30×30 to pick your own matchup.</figcaption>
</figure>

Suppose a starter who normally plays 34 minutes sits out. Who plays those minutes? In regulation, five players on the floor for 48 minutes gives each team **240 player-minutes** to allocate. APEX gives teammates in similar roles first claim on the missing minutes, with a cap of 39.5 per player.

A player listed as questionable might play his usual shift or miss the game entirely. I run both cases. Two uncertain players make four possible lineups, and four make sixteen. I forecast each one and combine them according to how likely each lineup is.

I compared the model without odds with ESPN Bet’s live lines for December 3–4. In four of five games the two were close. For <a class="act" href="#apex-lab" data-do="sas-dal">SAS @ DAL</a>, I got SAS −9.4 against SAS −9.5, a 0.1-point gap. For <a class="act" href="#apex-lab" data-do="was-mia">WAS @ MIA</a>, MIA −12.5 against −10.5 gives Miami a +2.0 edge. In CLE @ CHI, Cleveland is −3.0 with <a class="act" href="#apex-lab" data-do="harden-in">James Harden in</a> and −1.9 with <a class="act" href="#apex-lab" data-do="harden-out">Harden out</a>.

The biggest disagreement is Friday's <a class="act" href="#apex-lab" data-do="phi-atl">PHI @ ATL</a>. The market favored Philadelphia by 2.5. Across 16 lineups, APEX favored Atlanta by 4.2, a gap of 6.7 points and a 63.8% chance of a home win. LeBron James, Joel Embiid, Jaylen Brown and Dean Wade had all missed Wednesday's game against Denver.

Try <a class="act" href="#apex-lab" data-do="phi-all-in">All 4 Sixers IN</a>. Atlanta stays ahead by 2.1 points (57%). The model thinks Philadelphia's 18–5 record is six wins ahead of its underlying play. Switch to <a class="act" href="#apex-lab" data-do="phi-all-out">All 4 Sixers OUT</a> and the margin grows to 7.6 points (74%). You can do the same experiment with Wembanyama in <a class="act" href="#apex-lab" data-do="custom-sas-bos">SAS @ BOS (Playoff 8-Man)</a>.

## May is a different sport

<figure class="fig wide ax" id="apex-playoffs" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 463px; --reserve-narrow: 529px">
  <div class="ax-body"></div>
  <figcaption>Switch between Regular season and Eight-man playoffs to see what each of the 30 teams gains or loses. <span class="only-hover">Click</span><span class="only-touch">Tap</span> a team to play a best-of-seven series. In Best of seven, the solid bars carry one matchup edge through the whole series, and the dashed ones treat every game as independent. The bracket shows all 15 series of the 2025–26 playoffs.</figcaption>
</figure>

What changes when a coach shortens the rotation? In the 2025–26 playoffs the #1 star played +3.4 minutes, the top five gained +2.6 and the eighth man lost a quarter of his minutes. Pace fell by 2.6 possessions and totals by roughly 15 points.

<a class="act" href="#apex-playoffs" data-do="lift">Shorten every rotation at once</a>. With Wembanyama playing close to 40 minutes, San Antonio gains **+2.48 points/100** (+9.85 → +12.33). Oklahoma City (+2.20), Toronto (+1.42), Denver (+1.35), the Lakers (+0.96), defending champion New York (+0.81) and LeBron’s Philadelphia (+0.65) also gain. Teams with deep benches give up some of their advantage, including Houston (−0.29) and Detroit (−0.28).

Suppose a team finds a way to beat its opponent’s pick-and-roll defense in Game 1. That advantage might carry over into Game 2 and even Game 7. To allow for that, I draw one matchup adjustment for the entire series (τ = 4.2). Individual game margins still have heavy tails (ν = 14). Both choices affect how often I get sweeps and upsets.

I also ran it on the <a class="act" href="#apex-playoffs" data-do="bt">2025–26 playoffs</a>, which it hadn’t seen. APEX and Vegas each picked **9 of 15** series winners. Try <a class="act" href="#apex-playoffs" data-do="sas-bos">SAS vs. BOS</a> (SAS 84.2%) or <a class="act" href="#apex-playoffs" data-do="nyk-phi">NYK vs. PHI</a> (NYK 69.6% to LeBron’s 30.4%). You can pair any two of the 30 teams.

## Ten thousand futures for 2026–27

<figure class="fig wide ax" id="apex-title" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 505px">
  <div class="ax-body"></div>
  <figcaption>Follow a team from left to right: how often it made the playoffs, the conference finals and the Finals, and won the title. Record vs. rating compares each team’s wins with what its rating would predict. A team inside the shaded band is within ordinary luck (±1σ).</figcaption>
</figure>

Starting from December 3, I simulated the rest of the regular season, both play-in tournaments and every playoff series 10,000 times. San Antonio (18–5) averaged 61.3 wins, made the Finals 58.5% of the time and **won the title in 49.7% of simulations**. Houston came second at 11.7%. In the East, <a class="act" href="#apex-title" data-do="east">Boston (8.8% title, 28.5% Finals)</a> led Miami (4.2%), Detroit (3.3%) and New York (2.8%).

That 49.7% depends on a big assumption. I kept the December 3 rosters healthy and fixed through June. A trade or a long injury could change the picture.

<a class="act" href="#apex-title" data-do="mirage">Compare the standings with the ratings</a>. Teams above the dashed curve have won more games than APEX expected. Philadelphia (18–5, gold diamond) led the East in wins, six ahead of what its regular-season rating (+0.79) would predict. I got 48.1 projected wins and **1.0% title odds**. Minnesota (17–6, 2.1% title) was 2.7 wins ahead of its expected 14.3.

Below the curve are 14–8 Boston and 8–13 Toronto (+1.42 playoff lift). Oklahoma City was 11–11 despite its injuries, right on the curve. Its playoff rating rises by +2.20.

The number I keep coming back to is 0.98 points. That's how far the line moved toward the morning forecast on average in the sample above. To find out whether I could have acted on it, I'd need the price still available the moment each injury report arrived. The opener and the close alone can't tell me that.

<details class="ax-methods" markdown="1">
<summary>Data, models, tests and four limitations</summary>

**Data available at each date.** I collected 10,540 completed games, 243,921 player box scores, 14,573 opening and closing lines, 32,625 timestamped ESPN injury reports and 22,313 daily snapshots of player ratings. The figures here run on 277 KB of it. My 31.0 MB DuckDB database covers nine seasons (2019–2027). From Bill Mill’s nightly NBA DuckDB I used `games`, `team_game_logs`, `player_game_logs`, `betting_lines`, `epm_predictive_daily`, `espn_injuries` and `openrapm`.

I added `xFG%` and `xPts` from 288,059 SportsDataverse shots, excluding inputs that gave away the result. I also used 326,174 possessions outside garbage time and the latitude, longitude, UTC offset and elevation of all 30 arenas.

**When each input was available**

(1) The player Kalman filter (`feature_pipeline.py`) updates only after game g ends. I fit the box-score and on-court weights using only pre-test 2024–25 OpenRAPM (r = 0.907 offense, r = 0.849 defense).

(2) T−6h uses the earliest game-day injury report. T−15m uses the players who logged minutes in that game, so I compare it with the close. For 2026–27 I took EPM from the previous day’s (T−1d) `epm_predictive_daily`.

(3) I expanded the training set each season. Season years < 2026 trained the model for 2025–26 (1,225 regular-season and 85 playoff games). Years < 2027 trained it for 2026–27 (321 games through Dec 2).

**Forecasts (`ApexForecaster`).** A structural ridge regression (`Model A`) gives the first estimate. I fit `HistGradientBoostingRegressor` (`Model B`) to the residuals. The volatility scale varies by game using `log(|e| + 1)`. A separate ensemble links totals to pace.

For game margins I use a Student-*t* distribution. I refit the degrees of freedom ν for each training split. In the live lab the 2026–27 model uses 18.9.

**Browser check.** The live lab uses the trained `Model A` and xEPM weights. It runs the exact 240-minute simplex solver, mixes 2<sup>q</sup> scenarios and evaluates the Student-*t* cumulative distribution with the Lanczos/Lentz algorithms. Compared with the full Python A+B model, the raw difference was ≤0.6 points and the difference on the live Dec 3–4 slate was 0.0 points.

**More scores.** Calibration error is the average gap between a forecast percentage and how often it came true, over ten groups of games. For 2025–26 it was 0.0168 for the market-anchored version and 0.0255 for the close. For 2026–27 it was 0.0668 against 0.0400, and the average miss on total points was 14.77 against 14.23. The other 2026–27 market-anchored scores were 13.74 RMSE, 0.2053 Brier, 0.5951 log loss and 68.9% of winners.

**Charts.** The 2025–26 curve plots every fifth game and the live curve every second. Both count every bet. This season's T−15m curve is the version with the previous day's EPM. Series are 2–2–1–1–1 with τ = 4.2.

**6-season odds comparison.** I expanded the training window over six seasons (n = 6,913 out-of-sample games, 2021–27). With no odds as inputs, APEX correlated with Vegas closing spreads at r = 0.9145 and closing totals at r = 0.905. The spread correlation was r = 0.959 in 2026–27. Against live ESPN Bet lines for Dec 3–5, I got r = 0.953 and a median difference of 1.10 points.

**Morning reports.** For seasons with morning injury data (2025–27), I checked games where T−6h differed from the opener by ≥2 points. The model covered 55.29% (+5.55% ROI, p = 0.0004 against 50%, p = 0.032 after the −110 vig).

Closing line value (CLV) followed a monotonic pattern (+1.097 points, t = +14.79, p = 4.7 × 10⁻⁴⁵). Line moves agreed with the model 75.2% of the time.

Cover rates were 55.4% at DraftKings and 56.9% at ESPN BET. In games without news they were 54.5% against the open and 53.6% against the close. Across all six NBA postseasons, the model covered 53.55% against closing lines (n = 211).

**Four limitations.** The weaker results came during March–April tanking (47.6% against the close), on closing totals (48.9%) and on closing moneylines without shrinkage (−7.2%).

The fourth concern is how heavily the title forecast favors San Antonio (49.7%). DraftKings and FanDuel offered +270 to +310, roughly 22% fair odds. The 10K simulations keep Dec 3 rosters healthy and fixed, leaving out later injuries to stars and trades at the deadline.

[Walk-Forward Backtest (JSON)]({{ '/assets/data/apex/backtest.json' | relative_url }}) · [Daily Kalman &amp; Physical Weights (JSON)]({{ '/assets/data/apex/kalman.json' | relative_url }}) · [Live 30-Team Matchup Engine (JSON)]({{ '/assets/data/apex/matchup_engine.json' | relative_url }}) · [Playoff Compression &amp; 10K Bracket (JSON)]({{ '/assets/data/apex/playoffs_title.json' | relative_url }})

</details>
