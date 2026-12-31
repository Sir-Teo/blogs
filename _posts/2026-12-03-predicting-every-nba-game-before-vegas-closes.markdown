---
layout: post
title: "Predicting every NBA game before Vegas closes"
summary: "How much is an injury report worth if you know exactly when it arrived?"
description: >-
  APEX-NBA rates every player daily, redistributes 240 minutes when stars sit,
  and simulates the playoffs. Here is how it does against Vegas lines.
image: /assets/social/predicting-every-nba-game-before-vegas-closes.png
date: 2026-12-03 14:30:00 -0500
series: basketball
tags: [NBA, basketball, forecasting, sports betting, statistics]
excerpt: >-
  Can 2.76 million rows of NBA analytics actually forecast games against Vegas?
  Across 1,631 strictly out-of-sample regular-season and playoff games, a daily
  player Kalman filter, 240-minute injury solver, and playoff compression engine
  show where a market edge might live—and simulate 10,000 futures for 2026–27.
styles:
  - /assets/css/apex-nba.css
scripts:
  - /assets/js/apex-nba.js
---

My NBA model missed the final margin by 11.19 points on average. The last point spread before tipoff, the Vegas closing line, missed by 10.86. Even when I gave the model the names of the players who actually took the floor, it couldn't close that gap in the 2025–26 regular season.

Yesterday I put [the whole NBA into 2.76 million rows]({{ site.baseurl }}{% post_url 2026-12-02-reading-the-whole-nba-in-2-76-million-rows %}). Today I wanted to see what I could have predicted *before* a game. The tricky part was deciding when to stop the clock.

Take an injury report. If a star is ruled out at noon, a forecast made at breakfast can't use that news. I built **APEX-NBA** around that constraint. I collected nine seasons of data (2019–2027), including 10,540 completed games, 243,921 player box scores, 14,573 opening and closing lines, 32,625 timestamped ESPN injury reports and 22,313 daily snapshots of player ratings. I added arena locations and altitudes and calculated the expected points (`xPts`) for each of 288,059 shots.

I trained on 2019–2025 to test 2025–26, then expanded the training set by one season to test 2026–27. Below, you can change a player's status in any of the 30×30 matchups and watch his teammates take over his minutes. The figures run in your browser on 277 KB of JSON.

## The edge lives between open and close

<figure class="fig wide ax" id="apex-backtest" data-src="{{ '/assets/data/apex/backtest.json' | relative_url }}" style="--reserve: 485px; --reserve-narrow: 563px">
  <div class="ax-body"></div>
  <figcaption><span class="only-hover">Hover over</span><span class="only-touch">Tap</span> a date or switch seasons. I tested 1,631 games, training only on earlier seasons. The profit chart assumes −110 odds when APEX differed from the Vegas opener by at least 2 points. T−6h uses the first game-day injury report. T−15m uses actual participants, so its profit against the opener relies on hindsight. Teal marks a move toward T−15m, red a move away. The 10-bin curve compares forecast probabilities with results. See the scorecard for totals. The regular-season chart plots every fifth game and the live chart every second game.</figcaption>
</figure>

I started with the 1,225 games the model hadn't seen from the 2025–26 regular season. I gave APEX no betting odds. Depending on the lineup information it had, it picked the right side of the closing spread in 49.2% to 51.4% of games. Even when the model and the market disagreed by at least 2 points, it covered just 50.7% to 51.8% of the time. At −110 odds, breaking even takes 52.4%.

What changes if I score the forecast against the *opening* spread? The T−6h model uses the first injury report of the day. On the 821 games where its margin differed from the opener by at least 2 points, it covered **55.5%** of the time. At a fixed −110 that works out to +49.5 units, a 6.0% return on paper. The line moved 0.98 points toward the model on average.

The catch is timing. That first injury report can arrive *after* the opening price has disappeared. The T−15m comparison goes further and uses the players who actually played. Its 56.3% cover rate, +7.4% return, +50.3 units and +1.07 points of closing line value describe a replay with hindsight.

This season the T−6h result has fallen to 52.5% across 181 bets, about break-even.

In <a class="act" href="#apex-backtest" data-do="cal">Calibration</a>, try Market-Anchored APEX. I combined the model with the Vegas opening line. The combined forecast improved on Vegas Open across the margin and win-probability measures, though the differences were small. Mean absolute error fell from 11.08 to 11.02 and the Brier score from 0.1984 to 0.1969. Expected calibration error (ECE) was 0.0168, compared with 0.0255 for the closing line. I used confirmed lineups here too, so the comparison with the opener still benefits from hindsight.

Open <a class="act" href="#apex-backtest" data-do="playoffs">2025–26 Playoffs</a>. I used confirmed lineups for this comparison. With rotations down to eight players in May, APEX without odds missed the margin by 12.33 points on average (MAE), compared with 12.86 for Vegas Open and 12.74 for Vegas Close. Across all 85 games it covered 60.0% against Open and **61.2% against Close** (±5.3 percentage points).

In the 33 games with a gap of 2 or more points against Open, it covered 63.6% (+21.5% ROI, ±8.4 percentage points). That’s too few games to rely on.

Now try <a class="act" href="#apex-backtest" data-do="live27">2026–27 Live</a> (321 games through Dec 2). With confirmed lineups and EPM from the previous day (T−1d), the model without odds picked the winner 67.9% of the time.

Market-Anchored APEX did better than the Vegas closing line on the five margin and win-probability metrics (10.64 MAE, 13.74 RMSE, 0.2053 Brier, 0.5951 LogLoss, 68.9% accuracy). It does not beat the close on calibration error (0.0668 vs. 0.0400) or totals MAE (14.77 vs. 14.23), and 321 games is a small sample. On its 67 edges of 2 or more points it covers 59.7% vs. Close.

## Teaching a Kalman filter basketball physics

<figure class="fig wide ax" id="apex-kalman" data-src="{{ '/assets/data/apex/kalman.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 506px">
  <div class="ax-body"></div>
  <figcaption>Drag the 3D chart to compare all 303 active rotation players. Its axes are my offensive and defensive Kalman ratings and Dec 3 xEPM from Dunks &amp; Threes (r = 0.807). Look for Wembanyama in red (#1) and 41-year-old LeBron in gold (★). The ridge model’s weights appear alongside, or in their own tab on phones. Switch to 2018–26 Ribbons to follow nine seasons.</figcaption>
</figure>

A season average from April will tell you far too much about a game in November. So I start every player at replacement level. A Kalman filter keeps two running estimates, one for offense and one for defense. It updates them only after each game. Over the summer I widen the uncertainty and adjust for age using a quadratic curve.

Each update combines box-score efficiency with on-court plus-minus adjusted for the opposition. I set the weights using 2024–25 OpenRAPM, before the test period. The correlations were 0.907 on offense and 0.849 on defense.

Follow **<a class="act" href="#apex-kalman" data-do="wemby">Victor Wembanyama</a>** from his 2023 debut. The filter now rates him **+10.03**, #1 overall and on defense, #3 on offense. **<a class="act" href="#apex-kalman" data-do="lebron">LeBron James's royal-gold line (★)</a>** spans all nine seasons. At 41 he’s at +1.41, close to his +1.23 xEPM. Compare him with second-year player <a class="act" href="#apex-kalman" data-do="flagg">Cooper Flagg (+2.78)</a>.

Open <a class="act" href="#apex-kalman" data-do="scatter">r = 0.807 vs xEPM</a>. I didn’t use Dunks & Threes data to fit the filter. Across the 303 active rotation players in 2026–27, the correlation between the two ratings is r = 0.807.

Open <a class="act" href="#apex-kalman" data-do="weights">Physical Weights</a> to see the weights the ridge model learned from past games. The largest positive weights went to offensive talent in the confirmed lineup (+1.70), net talent (+1.61), shot quality `xNet` (+1.49), defense (+1.09), an opponent playing on consecutive nights (+0.85) and net rating outside garbage time (+0.85).

Two negative weights caught my eye. When opponents missed more threes than expected (−0.56) or the team hit more than expected (−0.45), the model discounted some of the recent gains.

## Live lab: 240 minutes, 2<sup>q</sup> worlds, and Friday night in Atlanta

<figure class="fig wide ax" id="apex-lab" data-src="{{ '/assets/data/apex/matchup_engine.json' | relative_url }}" style="--reserve: 502px; --reserve-narrow: 665px">
  <div class="ax-body"></div>
  <figcaption><span class="only-hover">Hover over or click</span><span class="only-touch">Tap</span> one of the 2<sup>q</sup> ticks beneath the curve to inspect a lineup. <span class="only-hover">Click</span><span class="only-touch">Tap</span> a player’s row or tab to the player buttons after the chart. Cycle through IN / GTD / OUT and watch who picks up his minutes. The browser runs the 240-minute simplex solver and draws the Student-t curve for the margin on canvas. Switch to 30×30 to pick your own matchup.</figcaption>
</figure>

Suppose a starter who normally plays 34 minutes sits out. Who plays those minutes? In regulation, five players on the floor for 48 minutes gives each team **240 player-minutes** to allocate. APEX gives teammates in similar roles first claim on the missing minutes, with a cap of 39.5 per player.

A player listed as `Questionable` might play his usual shift or miss the game entirely. I run both cases. With *q* uncertain players there are 2<sup>q</sup> possible lineups. I calculate a margin distribution for each and combine them according to how likely each lineup is.

I compared the model without odds with ESPN Bet’s live lines for December 3–4. In four of five games the two were close. For <a class="act" href="#apex-lab" data-do="sas-dal">SAS @ DAL</a>, I got SAS −9.4 against SA −9.5, a 0.1-point gap. For <a class="act" href="#apex-lab" data-do="was-mia">WAS @ MIA</a>, MIA −12.5 against −10.5 gives Miami a +2.0 edge. In <a class="act" href="#apex-lab" data-do="cle-chi">CLE @ CHI</a>, switch James Harden out to see Cleveland move from −3.0 to −1.9.

The biggest disagreement is Friday's <a class="act" href="#apex-lab" data-do="phi-atl">PHI @ ATL</a>. The market favored Philadelphia by 2.5. Across 16 lineups, APEX favored Atlanta by 4.2, a gap of 6.7 points and a 63.8% chance of a home win. LeBron James, Joel Embiid, Jaylen Brown and Dean Wade had all missed Wednesday's game against Denver.

Try <a class="act" href="#apex-lab" data-do="phi-all-in">All 4 Sixers IN</a>. Atlanta stays ahead by 2.1 points (57%). The model thinks Philadelphia's 18–5 record is six wins ahead of its underlying play. Switch to <a class="act" href="#apex-lab" data-do="phi-all-out">All 4 Sixers OUT</a> and the margin grows to 7.6 points (74%). You can do the same experiment with Wembanyama in <a class="act" href="#apex-lab" data-do="custom-sas-bos">SAS @ BOS (Playoff 8-Man)</a>.

## May is a different sport

<figure class="fig wide ax" id="apex-playoffs" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 463px; --reserve-narrow: 529px">
  <div class="ax-body"></div>
  <figcaption>Compare all 30 teams’ Regular-Season Rating (x) and 8-Man Compressed Playoff Rating (y). Wider screens also show who gains most. <span class="only-hover">Click</span><span class="only-touch">Tap</span> a team to simulate a best-of-7 series (2–2–1–1–1, τ = 4.2). The dashed line treats the games as independent. You can also replay the 4-round 2025–26 out-of-sample bracket.</figcaption>
</figure>

What changes when a coach shortens the rotation? In the 2025–26 playoffs the #1 star played +3.4 minutes, the top five gained +2.6 and the eighth man lost a quarter of his minutes. Pace fell by 2.6 possessions and totals by roughly 15 points.

Try the **Playoff Rotation Compression Switch** in <a class="act" href="#apex-playoffs" data-do="lift">Compression Shift</a>. With Wembanyama playing close to 40 minutes, San Antonio gains **+2.48 points/100** (+9.85 → +12.33). Oklahoma City (+2.20), Toronto (+1.42), Denver (+1.35), the Lakers (+0.96), defending champion New York (+0.81) and LeBron’s Philadelphia (+0.65) also gain. Teams with deep benches give up some of their advantage, including Houston (−0.29) and Detroit (−0.28).

Suppose a team finds a way to beat its opponent’s pick-and-roll defense in Game 1. That advantage might carry over into Game 2 and even Game 7. To allow for that, I draw one matchup adjustment for the entire series (τ = 4.2). Individual game margins still have heavy tails (ν = 14). Both choices affect how often I get sweeps and upsets.

In the out-of-sample <a class="act" href="#apex-playoffs" data-do="bt">2025–26 Backtest</a>, APEX and Vegas each picked **9/15 (60.0%)** series winners. Try <a class="act" href="#apex-playoffs" data-do="sas-bos">SAS vs. BOS</a> (SAS 84.2%, Playoff O/U 210.5, Pace 94.9) or <a class="act" href="#apex-playoffs" data-do="nyk-phi">NYK vs. PHI</a> (NYK 69.6% to LeBron’s 30.4%). You can pair any two of the 30 teams.

## Ten thousand futures for 2026–27

<figure class="fig wide ax" id="apex-title" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 505px">
  <div class="ax-body"></div>
  <figcaption>Follow a team through 10,000 simulations from Playoffs to Conf Finals, Finals and Title%. Wider screens also show each conference’s share of titles. Switch to Luck Mirage Field to compare early December records with expected wins from regular-season ratings. Shading marks ±1σ.</figcaption>
</figure>

Starting from December 3, I simulated the rest of the regular season, both play-in tournaments and every playoff series 10,000 times. San Antonio (18–5) averaged 61.3 wins, made the Finals 58.5% of the time and **won the title in 49.7% of simulations**. Houston came second at 11.7%. In the East, <a class="act" href="#apex-title" data-do="east">Boston (8.8% title, 28.5% Finals)</a> led Miami (4.2%), Detroit (3.3%) and New York (2.8%).

That 49.7% depends on a big assumption. I kept the December 3 rosters healthy and fixed through June. A trade or a long injury could change the picture.

Open <a class="act" href="#apex-title" data-do="mirage">Standings vs. Reality</a>. Teams above the dashed logistic curve have won more games than APEX expected. Philadelphia (18–5, gold diamond) led the East in wins, six ahead of what its regular-season rating (+0.79) would predict. I got 48.1 projected wins and **1.0% title odds**. Minnesota (17–6, 2.1% title) was 2.7 wins ahead of its expected 14.3.

Below the curve are 14–8 Boston and 8–13 Toronto (+1.42 playoff lift). Oklahoma City was 11–11 despite its injuries, right on the curve. Its playoff rating rises by +2.20.

The number I keep coming back to is 0.98 points. That's how far the line moved toward the morning forecast on average in the sample above. To find out whether I could have acted on it, I'd need the price still available the moment each injury report arrived. The opener and the close alone can't tell me that.

<details class="ax-methods" markdown="1">
<summary>APEX-NBA architecture, zero-leakage guarantees, CLI workflow, and static JSON</summary>

**Data available at each date.** My 31.0 MB DuckDB database covers nine seasons (2019–2027). From Bill Mill’s nightly NBA DuckDB I used `games`, `team_game_logs`, `player_game_logs`, `betting_lines`, `epm_predictive_daily`, `espn_injuries` and `openrapm`.

I added `xFG%` and `xPts` from 288,059 SportsDataverse shots, excluding inputs that gave away the result. I also used 326,174 possessions outside garbage time and the latitude, longitude, UTC offset and elevation of all 30 arenas.

**When each input was available**

(1) The player Kalman filter (`feature_pipeline.py`) updates only after game g ends. I fit the box-score and on-court weights using only pre-test 2024–25 OpenRAPM (r = 0.907 offense, r = 0.849 defense).

(2) T−6h uses the earliest game-day injury report. T−15m uses the players who logged minutes in that game, so I compare it with the close. For 2026–27 I took EPM from the previous day’s (T−1d) `epm_predictive_daily`.

(3) I expanded the training set each season. Season years < 2026 trained the model for 2025–26 (1,225 regular-season and 85 playoff games). Years < 2027 trained it for 2026–27 (321 games through Dec 2).

**Forecasts (`ApexForecaster`).** A structural ridge regression (`Model A`) gives the first estimate. I fit `HistGradientBoostingRegressor` (`Model B`) to the residuals. The volatility scale varies by game using `log(|e| + 1)`. A separate ensemble links totals to pace.

For game margins I use a Student-*t* distribution. I refit the degrees of freedom ν for each training split. In Figure 3 the live 2026–27 model uses 18.9.

**Browser check.** Figure 3 uses the trained `Model A` and xEPM weights. It runs the exact 240-minute simplex solver, mixes 2<sup>q</sup> scenarios and evaluates the Student-*t* cumulative distribution with the Lanczos/Lentz algorithms. Compared with the full Python A+B model, the raw difference was ≤0.6 points and the difference on the live Dec 3–4 slate was 0.0 points.

**6-season odds comparison.** I expanded the training window over six seasons (n = 6,913 out-of-sample games, 2021–27). With no odds as inputs, APEX correlated with Vegas closing spreads at r = 0.9145 and closing totals at r = 0.905. The spread correlation was r = 0.959 in 2026–27. Against live ESPN Bet lines for Dec 3–5, I got r = 0.953 and a median difference of 1.10 points.

**Morning reports.** For seasons with morning injury data (2025–27), I checked games where T−6h differed from the opener by ≥2 points. The model covered 55.29% (+5.55% ROI, p = 0.0004 against 50%, p = 0.032 after the −110 vig).

Closing line value (CLV) followed a monotonic pattern (+1.097 points, t = +14.79, p = 4.7 × 10⁻⁴⁵). Line moves agreed with the model 75.2% of the time.

Cover rates were 55.4% at DraftKings and 56.9% at ESPN BET. In games without news they were 54.5% against the open and 53.6% against the close. Across all six NBA postseasons, the model covered 53.55% against closing lines (n = 211).

**Four limitations.** The weaker results came during March–April tanking (47.6% against the close), on closing totals (48.9%) and on closing moneylines without shrinkage (−7.2%).

The fourth concern is how heavily the title forecast favors San Antonio (49.7%). DraftKings and FanDuel offered +270 to +310, roughly 22% fair odds. The 10K simulations keep Dec 3 rosters healthy and fixed, leaving out later injuries to stars and trades at the deadline.

[Walk-Forward Backtest (JSON)]({{ '/assets/data/apex/backtest.json' | relative_url }}) · [Daily Kalman &amp; Physical Weights (JSON)]({{ '/assets/data/apex/kalman.json' | relative_url }}) · [Live 30-Team Matchup Engine (JSON)]({{ '/assets/data/apex/matchup_engine.json' | relative_url }}) · [Playoff Compression &amp; 10K Bracket (JSON)]({{ '/assets/data/apex/playoffs_title.json' | relative_url }})

</details>
