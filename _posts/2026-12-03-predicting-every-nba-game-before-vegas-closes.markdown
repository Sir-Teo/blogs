---
layout: post
title: "Predicting every NBA game before Vegas closes"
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

Yesterday I pulled [the whole NBA into 2.76 million rows]({{ site.baseurl }}{% post_url 2026-12-02-reading-the-whole-nba-in-2-76-million-rows %}) to *read* the league. The obvious follow-up was sharper: can all that data actually **predict** basketball games—on a Thursday in December, in a Game 7 in May, and across a full title bracket—against the hardest public benchmark in sports, the Vegas closing line?

To find out without cheating, I extended the lakehouse across nine seasons (2019–2027) into a strict point-in-time forecasting database: 10,540 completed games, 243,921 player box logs, 14,573 opening and closing lines, 32,625 timestamped ESPN injury reports, 22,313 daily predictive EPM snapshots, arena coordinates and altitude, and leak-free expected shot value (`xPts`) from 288,059 mapped shots. On top of it sits **APEX-NBA**: a daily player Kalman state-space filter, a constrained 240-minute injury redistribution solver, a heavy-tailed Student-*t* ensemble (ν = 18.9 in the live 2026–27 model), and a correlated 7-game playoff simulator.

Every 2025–26 game was predicted by models trained strictly on 2019–2025; every live 2026–27 game was predicted strictly from < 2027 weights and pre-tipoff state. Every figure below runs directly in your browser on 277 KB of static JSON—including a live 30×30 matchup and injury lab where you can toggle any star IN, GTD, or OUT and watch the probability curve shift in real time.

## The edge lives between open and close

<figure class="fig wide ax" id="apex-backtest" data-src="{{ '/assets/data/apex/backtest.json' | relative_url }}" style="--reserve: 485px; --reserve-narrow: 563px">
  <div class="ax-body"></div>
  <figcaption>Walk-forward results on all 1,631 out-of-sample games: cumulative profit at −110 on edges of 2 or more points against the Vegas open, a tape of how far the line then moved toward the T−15m model (teal) or away from it (red), a 10-bin reliability curve, and a scorecard. T−6h uses the first game-day injury report. T−15m knows who actually played, so its profit against the open is hindsight. The regular-season chart plots every fifth game and the live one every second. <span class="only-hover">Hover over</span><span class="only-touch">Tap</span> any date, or switch seasons.</figcaption>
</figure>

The first honest lesson of building an NBA forecaster is humbling: by the time the ball tips, the Vegas closing line has absorbed almost every public injury tweet and sharp syndicate move. On the 1,225 out-of-sample games of the 2025–26 regular season, pure fundamental APEX, seeing **zero betting odds**, is a slight loser against the *closing* spread: 49.2%–51.4% against the spread (ATS) across all games and 50.7%–51.8% on edges of 2 or more points, where −110 odds need 52.4% to break even. Its average miss is 11.19 points even with confirmed lineups. The close misses by 10.86.

Between **open and close**, however, the market moves slower than the physics. The T−6h model, which reads the first game-day injury report, hits **55.5% ATS** on its 821 edges of 2 or more points, graded at the opening number (+6.0% ROI at flat −110, +49.5 units), and the line then moves 0.98 points its way on average, its closing line value (CLV). The T−15m version (56.3%, +7.4%, +50.3 units, +1.07 CLV) knows who actually played, so its result against the open is a hindsight ceiling, not a bet you could have placed. Even T−6h uses game-day injury news that may postdate the opener. And its edge has not carried into this season so far: 52.5% on 181 bets, about break-even.

Stacking APEX onto the opening line in <a class="act" href="#apex-backtest" data-do="cal">Calibration</a> beats Vegas Open on every margin and win-probability metric (11.02 vs. 11.08 mean absolute error, 0.1969 vs. 0.1984 Brier). Its probabilities are also better calibrated than even the closing line's, with an expected calibration error (ECE) of 0.0168 against 0.0255. This Market-Anchored stack uses the confirmed rosters too, so it carries the same hindsight against the open.

Then two results jump off the tape, both with confirmed lineups. Open <a class="act" href="#apex-backtest" data-do="playoffs">2025–26 Playoffs</a>: once benches shrink to eight-man rotations in May, pure fundamental APEX beats *both* Vegas Open and Vegas Close on raw error (12.33 MAE vs. 12.86 and 12.74), covering 60.0% vs. Open and **61.2% vs. Close** across all 85 postseason games (±5.3 points). On the 33 games with an edge of 2 or more points vs. Open it covers 63.6% (+21.5% ROI, ±8.4 points), which is far too few to lean on.

And open <a class="act" href="#apex-backtest" data-do="live27">2026–27 Live</a> (321 games through Dec 2): fusing strictly prior-day (T−1d) EPM lifts zero-odds win accuracy to 67.9%, while Market-Anchored APEX **beats the Vegas Closing Line on all five margin and win-probability metrics** (10.64 MAE, 13.74 RMSE, 0.2053 Brier, 0.5951 LogLoss, 68.9% accuracy). It does not beat the close on calibration error (0.0668 vs. 0.0400) or totals MAE (14.77 vs. 14.23), and 321 games is a small sample. On its 67 edges of 2 or more points it covers 59.7% vs. Close.

## Teaching a Kalman filter basketball physics

<figure class="fig wide ax" id="apex-kalman" data-src="{{ '/assets/data/apex/kalman.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 506px">
  <div class="ax-body"></div>
  <figcaption>Draggable 3D state-space cube of all 303 active rotation players (O-Kalman × D-Kalman × Dec 3 Dunks &amp; Threes xEPM, pierced by the r = 0.807 spine) paired beside the production Ridge physical weights—contrasting crimson Wembanyama (#1) against royal-gold, 41-year-old LeBron (★). On phones the weights have their own tab. Switch to 2018–26 Ribbons to scrub nine continuous seasons.</figcaption>
</figure>

Most amateur sports models leak the future by plugging full-season ratings into November games. APEX forbids that: every player begins with a replacement-level prior and updates an offensive and defensive **Kalman state-space filter** only *after* each game ends, with uncertainty widening across offseasons and quadratic aging drift baked into the transition step. The per-game observation combines box efficiency and opponent-adjusted on-court plus-minus using weights calibrated strictly on pre-test 2024–25 OpenRAPM (r = 0.907 offense, r = 0.849 defense).

Scrub across the trajectories to watch the league's changing of the guard unfold in real time. **<a class="act" href="#apex-kalman" data-do="wemby">Victor Wembanyama</a>** launches vertically from his 2023 debut straight to **+10.03** (#1 in the NBA overall and on defense, #3 on offense), while **<a class="act" href="#apex-kalman" data-do="lebron">LeBron James's royal-gold line (★)</a>** glides continuously across nine straight seasons to age 41 (+1.41, right on top of his +1.23 xEPM) beside second-year players like <a class="act" href="#apex-kalman" data-do="flagg">Cooper Flagg (+2.78)</a>. Open <a class="act" href="#apex-kalman" data-do="scatter">r = 0.807 vs xEPM</a>: without seeing a single row of Dunks & Threes data, our from-scratch filter correlates r = 0.807 across all 303 active 2026–27 rotation players.

Now open <a class="act" href="#apex-kalman" data-do="weights">Physical Weights</a> to see what the production Ridge core learned strictly from historical scoreboards. The top positive drivers are pure basketball process—confirmed offensive talent (+1.70), confirmed net talent (+1.61), shot-quality `xNet` (+1.49), confirmed defense (+1.09), opponent back-to-back fatigue (+0.85), and non-garbage net rating (+0.85). And pointing straight into the red on the negative side sit the two mirage-killers: **opponent cold three-point luck (−0.56)** and **own hot three-point streaks (−0.45)**. The model automatically learned to sell fake standings built on lucky shooting.

## Live lab: 240 minutes, 2<sup>q</sup> worlds, and Friday night in Atlanta

<figure class="fig wide ax" id="apex-lab" data-src="{{ '/assets/data/apex/matchup_engine.json' | relative_url }}" style="--reserve: 502px; --reserve-narrow: 665px">
  <div class="ax-body"></div>
  <figcaption>Unified live matchup instrument running the exact 240-minute simplex rotation solver and Student-t margin wave directly on canvas. <span class="only-hover">Hover over or click</span><span class="only-touch">Tap</span> any of the 2<sup>q</sup> scenario ticks beneath the curve, <span class="only-hover">click</span><span class="only-touch">tap</span> any player's row (or tab to the player buttons after the chart) to cycle IN / GTD / OUT and watch teammates absorb minutes in real time, or switch to 30×30 for any custom matchup.</figcaption>
</figure>

Subtracting a missing star's EPM from a team's rating gets NBA injuries wrong for two reasons. First, basketball always sums to **240 player-minutes**: when a creator sits, those 34 minutes cascade preferentially to same-role teammates up to a 39.5-minute fatigue ceiling, changing spacing, usage load, and bench quality simultaneously. Second, a `Questionable` star isn't worth half a player—the true margin distribution is a **bimodal mixture across all 2<sup>q</sup> binary combinations** of who actually suits up.

Even with **zero betting odds** in its inputs, APEX lands almost dead on top of live December 3–4 ESPN Bet lines across four of five games: click <a class="act" href="#apex-lab" data-do="sas-dal">SAS @ DAL</a> (SAS −9.4 vs. live SA −9.5—a 0.1-point gap!), <a class="act" href="#apex-lab" data-do="was-mia">WAS @ MIA</a> (MIA −12.5 vs. −10.5, +2.0 edge on Miami), and <a class="act" href="#apex-lab" data-do="cle-chi">CLE @ CHI</a>, where toggling James Harden shifts Cleveland cleanly from −3.0 to −1.9.

Then look at Friday's <a class="act" href="#apex-lab" data-do="phi-atl">PHI @ ATL</a>—the single loudest disagreement on the board. Vegas hangs PHI −2.5, while APEX's 16-branch mixture prices **ATL −4.2 (63.8% Atlanta, +6.7 pt edge)** after LeBron James, Joel Embiid, Jaylen Brown, and Dean Wade all sat out Wednesday against Denver. Here is the wild part: click <a class="act" href="#apex-lab" data-do="phi-all-in">All 4 Sixers IN</a> and watch the Student-*t* curve slide. Even at **100% full health**, APEX *still* makes Atlanta a **−2.1 (57%) home favorite** because Philadelphia's 18–5 record is carrying +6.0 wins of early-season luck. Click <a class="act" href="#apex-lab" data-do="phi-all-out">All 4 Sixers OUT</a> and the fair line blows open to **ATL −7.6 (74%)**. Or jump straight to <a class="act" href="#apex-lab" data-do="custom-sas-bos">SAS @ BOS (Playoff 8-Man)</a> and toggle Wembanyama OUT yourself to feel a 7-foot-4 singularity leave the court.

## May is a different sport

<figure class="fig wide ax" id="apex-playoffs" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 463px; --reserve-narrow: 529px">
  <div class="ax-body"></div>
  <figcaption>Playoff compression vector field mapping all 30 clubs from Regular-Season Rating (x) into 8-Man Compressed Playoff Rating (y) with the top compression gainers alongside on wider screens. <span class="only-hover">Click</span><span class="only-touch">Tap</span> any team to run a correlated 7-game series (2–2–1–1–1, τ = 4.2 vs. dashed independent baseline), or open the 4-round 2025–26 out-of-sample bracket.</figcaption>
</figure>

Playoff basketball breaks regular-season models because coaches stop playing tenth men. Empirically measuring the 2025–26 postseason showed the #1 star gaining +3.4 minutes, the top five gaining +2.6, the eighth man getting cut by a quarter, and pace slowing −2.6 possessions (knocking totals down roughly 15 points). Turning on APEX's **Playoff Rotation Compression Switch** in <a class="act" href="#apex-playoffs" data-do="lift">Compression Shift</a> immediately exposes who was built for May. **San Antonio** rockets **+2.48 points/100** (+9.85 → +12.33) as Wembanyama stretches toward 40 minutes; **Oklahoma City (+2.20)**, Toronto (+1.42), Denver (+1.35), the Lakers (+0.96), defending-champion New York (+0.81), and LeBron's Philadelphia (+0.65) all climb—while bench-deep clubs like Houston (−0.29) and Detroit (−0.28) lose their Tuesday-night cushion.

Simulating a seven-game series also requires one crucial statistical fix: games inside a series are **not** independent coin flips. If a team's pick-and-roll coverage breaks a specific opponent's drop scheme in Game 1, that tactical edge persists into Game 2 through Game 7. Modeling a latent series-level matchup shock (τ = 4.2) with heavy-tailed game margins (ν = 14) yields realistic sweep and upset frequencies—matching Vegas **9/15 (60.0%)** strictly out-of-sample in the upset-heavy <a class="act" href="#apex-playoffs" data-do="bt">2025–26 Backtest</a>. Open the lab on <a class="act" href="#apex-playoffs" data-do="sas-bos">SAS vs. BOS</a> (SAS 84.2%, Playoff O/U 210.5, Pace 94.9) or <a class="act" href="#apex-playoffs" data-do="nyk-phi">NYK vs. PHI</a> (NYK 69.6% to LeBron's 30.4%)—or pit any two of the 30 franchises against each other.

## Ten thousand futures for 2026–27

<figure class="fig wide ax" id="apex-title" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 483px; --reserve-narrow: 505px">
  <div class="ax-body"></div>
  <figcaption>10,000-trial championship survival streams flowing across Playoffs → Conf Finals → Finals → Title% with West vs. East title-share rings alongside on wider screens. Switch to Luck Mirage Field to see early-December records pulling away from the shaded ±1σ band around the wins each regular-season rating predicts.</figcaption>
</figure>

Simulate the remaining sixty regular-season games, both Play-In tournaments, and every seven-game compressed series 10,000 times from December 3, and one silhouette swallows half the board. **San Antonio (18–5) wins the 2026–27 championship in 49.7% of all futures** (61.3 projected wins, 58.5% Finals)—more than four times the odds of #2 Houston (11.7%), and almost six times the odds of East favorite **<a class="act" href="#apex-title" data-do="east">Boston (8.8% title, 28.5% Finals)</a>**, who leads a wide-open Eastern Conference ahead of Miami (4.2%), Detroit (3.3%), and defending champion New York (2.8%).

Switch to <a class="act" href="#apex-title" data-do="mirage">Standings vs. Reality</a> to see why the bracket looks nothing like today's newspaper standings. Every dot above the dashed logistic curve is living on borrowed variance. **Philadelphia (18–5, gold diamond)** sits at the top of the East in raw wins yet owns just **1.0% title odds** (48.1 projected wins) because its true regular-season rating (+0.79) trails its record by six wins. **Minnesota (17–6, 2.1% title)** also sits above the curve, 2.7 wins ahead of its expected 14.3. Underneath the curve sit two quiet clubs APEX refuses to quit on: 14–8 Boston and 8–13 Toronto (+1.42 playoff lift). Injury-ravaged 11–11 Oklahoma City sits right on it, but gains +2.20 in the playoffs.

Put the whole forecasting engine together and the paradox of modern basketball prediction comes into focus: no model will ever out-guess a fully settled closing line on routine Tuesday nights, because Vegas already prices the obvious. If there is an edge, it lives in speed, physics, and regime shifts—updating player states chronologically without peeking ahead, redistributing 240 minutes when stars go down before the market finishes moving, selling lucky November records, and remembering that when May arrives, eight players decide the season.

<details class="ax-methods" markdown="1">
<summary>APEX-NBA architecture, zero-leakage guarantees, CLI workflow, and static JSON</summary>

**Point-in-Time Lakehouse (31.0 MB DuckDB):** Built across nine seasons (2019–2027) from Bill Mill's live nightly NBA DuckDB (`games`, `team_game_logs`, `player_game_logs`, `betting_lines`, `epm_predictive_daily`, `espn_injuries`, `openrapm`), SportsDataverse 288,059-shot leak-free `xFG%` `xPts`, 326,174 non-garbage possessions, and all 30 arena lat/lon/UTC/elevation records.

**Zero-Leakage Protocol:** (1) The player Kalman filter (`feature_pipeline.py`) updates strictly *after* game g finishes, with box+on-court weights fit solely on pre-test 2024–25 OpenRAPM (r = 0.907 offense, r = 0.849 defense). (2) T−6h pre-tipoff mode reads only the earliest game-day injury snapshot, while T−15m confirmed mode takes the players who logged minutes in that game, so it should be judged against the close, not the open; 2026–27 EPM fusion reads strictly prior-day (T−1d) `epm_predictive_daily`. (3) Expanding walk-forward splits train exclusively on < 2026 to test 2025–26 (1,225 reg + 85 playoff games) and exclusively on < 2027 to test 2026–27 (321 games through Dec 2).

**Distributional Ensemble (`ApexForecaster`):** Structural Ridge (`Model A`) + Residual `HistGradientBoostingRegressor` (`Model B`) + Heteroscedastic `log(|e| + 1)` volatility scale + Student-*t* margins (ν is refit for each training split, and is 18.9 in the live 2026–27 model in Figure 3) + Pace-Coupled Totals Ensemble. The browser lab in Figure 3 runs the exact client-side 240-minute simplex solver, 2<sup>q</sup> scenario mixture, and Lanczos/Lentz Student-*t* CDF directly on the trained `Model A` + xEPM weights (matching full Python A+B to ≤0.6 pt raw and 0.0 pt exact on the live Dec 3–4 slate).

**6-Season Betting-Odds Cross-Validation (n = 6,913 OOS games, 2021–27):** Across six expanding walk-forward seasons, pure zero-odds APEX tracks Vegas Closing Spreads at r = 0.9145 (r = 0.959 in 2026–27, r = 0.953 / 1.10 pt median diff on live Dec 3–5 ESPN Bet odds) and Closing Totals at r = 0.905. On genuine morning-injury seasons (2025–27, ≥2 pt vs. Open), T−6h hits 55.29% ATS (+5.55% ROI, p = 0.0004 vs 50%, p = 0.032 after −110 vig) with monotonic CLV (+1.097 pt, t = +14.79, p = 4.7 × 10⁻⁴⁵, 75.2% line-move agreement), holds across DraftKings (55.4%), ESPN BET (56.9%), and quiet no-news games (54.5% Open / 53.6% Close), and hits 53.55% vs. Closing Lines across all six NBA postseasons (n = 211). Four honest blind spots remain: March–April tanking (47.6% vs. Close), closing totals (48.9%), unshrunk closing moneylines (−7.2%), and static-roster futures concentration (SAS 49.7% vs. DraftKings/FanDuel +270 to +310 ~22% fair because the 10K sim holds Dec 3 rosters healthy without future star-injury or trade-deadline shocks).

[Walk-Forward Backtest (JSON)]({{ '/assets/data/apex/backtest.json' | relative_url }}) · [Daily Kalman &amp; Physical Weights (JSON)]({{ '/assets/data/apex/kalman.json' | relative_url }}) · [Live 30-Team Matchup Engine (JSON)]({{ '/assets/data/apex/matchup_engine.json' | relative_url }}) · [Playoff Compression &amp; 10K Bracket (JSON)]({{ '/assets/data/apex/playoffs_title.json' | relative_url }})

</details>
