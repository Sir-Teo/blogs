---
layout: post
title: "Predicting every NBA game before Vegas closes"
description: >-
  I extended our NBA lakehouse across nine seasons (10,540 games, 243,921 player
  logs, 14,573 Vegas open/close lines, and 32,625 injury snapshots) to build
  APEX-NBA: a leak-free daily player Kalman filter, a live 240-minute injury
  solver, and a correlated playoff simulator running straight in your browser.
image: /assets/social/predicting-every-nba-game-before-vegas-closes.png
date: 2026-12-03 14:30:00 -0500
excerpt: >-
  Can 2.76 million rows of NBA analytics actually forecast games against Vegas?
  Across 1,631 strictly out-of-sample regular-season and playoff games, a daily
  player Kalman filter, 240-minute injury solver, and playoff compression engine
  show where the real market edge lives—and simulate 10,000 futures for 2026–27.
styles:
  - /assets/css/apex-nba.css
scripts:
  - /assets/js/apex-nba.js
---

Yesterday I pulled [the whole NBA into 2.76 million rows]({{ site.baseurl }}{% post_url 2026-12-02-reading-the-whole-nba-in-2-76-million-rows %}) to *read* the league. The obvious follow-up was sharper: can all that data actually **predict** basketball games—on a Thursday in December, in a Game 7 in May, and across a full title bracket—against the hardest public benchmark in sports, the Vegas closing line?

To find out without cheating, I extended the lakehouse across nine seasons (`2019–2027`) into a strict point-in-time forecasting database: 10,540 completed games, 243,921 player box logs, 14,573 opening and closing lines, 32,625 timestamped ESPN injury reports, 22,313 daily predictive EPM snapshots, arena coordinates and altitude, and leak-free expected shot value (`xPts`) from 288,059 mapped shots. On top of it sits **APEX-NBA**: a daily player Kalman state-space filter, a constrained 240-minute injury redistribution solver, a heavy-tailed Student-*t* (`ν = 17.9`) ensemble, and a correlated 7-game playoff simulator.

Every `2025–26` game was predicted by models trained strictly on `2019–2025`; every live `2026–27` game was predicted strictly from `< 2027` weights and pre-tipoff state. Every figure below runs directly in your browser on 252 KB of static JSON—including a live 30×30 matchup and injury lab where you can toggle any star `IN`, `GTD`, or `OUT` and watch the probability curve shift in real time.

## The edge lives between open and close

<figure class="fig wide ax" id="apex-backtest" data-src="{{ '/assets/data/apex/backtest.json' | relative_url }}" style="--reserve: 425px">
  <div class="ax-body"></div>
  <figcaption>Quant walk-forward surface across all 1,631 strictly out-of-sample games: cumulative −110 ATS profit waves (≥2 pt edges vs. Vegas Open), game-by-game Closing Line Value order-flow tape (teal = Vegas moved toward APEX), embedded 10-bin reliability curve (ECE 0.0168), and live benchmark scorecard. Scrub any date or switch regimes.</figcaption>
</figure>

The first honest lesson of building an NBA forecaster is humbling: by the time the ball tips, the Vegas closing line has absorbed almost every public injury tweet and sharp syndicate move. Across all 1,225 out-of-sample games of the `2025–26` regular season, pure fundamental APEX—seeing **zero betting odds**—lands honestly around break-even against the *closing* spread (`50.7%–51.8%` ATS, `11.19` MAE vs. Vegas Close `10.86`).

Between **open and close**, however, the market moves slower than the physics. Because APEX prices morning injury cascades and three-point luck fades before opening lines adjust, pure fundamentals generate **`+0.64` to `+1.07` points of positive Closing Line Value (CLV)** and **`55.5%–56.3%` ATS (`+6.0%` to `+7.4%` flat `-110` ROI, `+50.3` units)** across an entire regular season. Stacking APEX onto the opening line in <a class="act" href="#apex-backtest" data-do="cal">Calibration</a> beats Vegas Open on every metric (`11.02` MAE, `0.1969` Brier) and hits **`0.0168` Expected Calibration Error**—sharper probability calibration than even the closing line (`0.0255`).

Then two sharper edges jump off the tape. Open <a class="act" href="#apex-backtest" data-do="playoffs">2025–26 Playoffs</a>: once benches shrink to eight-man rotations in May, pure fundamental APEX beats *both* Vegas Open and Vegas Close on raw error (`12.33` MAE vs. `12.74`, `15.78` RMSE vs. `15.84`), covering **`63.6%` vs. Open (`+21.5%` ROI)** and **`61.2%` vs. Close** across all 85 postseason games (`±5.3%` small-sample error bar noted). And open <a class="act" href="#apex-backtest" data-do="live27">2026–27 Live</a> (`321` games through Dec 2): fusing strictly prior-day (`T−1d`) EPM lifts zero-odds win accuracy to `67.9%`, while Market-Anchored APEX **beats the Vegas Closing Line on every single metric** (`10.64` MAE, `13.74` RMSE, `0.2053` Brier, `0.5951` LogLoss, `68.9%` accuracy) with `59.7%` ATS vs. Close on ≥2-point edges.

## Teaching a Kalman filter basketball physics

<figure class="fig wide ax" id="apex-kalman" data-src="{{ '/assets/data/apex/kalman.json' | relative_url }}" style="--reserve: 435px">
  <div class="ax-body"></div>
  <figcaption>Draggable 3D state-space cube of all 303 active rotation players (O-Kalman × D-Kalman × Dec 3 Dunks &amp; Threes xEPM, pierced by the r = 0.807 spine) paired beside the production Ridge physical weights—contrasting crimson Wembanyama (#1) against royal-gold age-42 LeBron (★). Switch to 2018–26 Ribbons to scrub eight continuous seasons.</figcaption>
</figure>

Most amateur sports models leak the future by plugging full-season ratings into November games. APEX forbids that: every player begins with a replacement-level prior and updates an offensive and defensive **Kalman state-space filter** only *after* each game ends, with uncertainty widening across offseasons and quadratic aging drift baked into the transition step. The per-game observation combines box efficiency and opponent-adjusted on-court plus-minus using weights calibrated strictly on pre-test `2024–25` OpenRAPM (`r = 0.907` offense, `r = 0.849` defense).

Scrub across the trajectories to watch the league's changing of the guard unfold in real time. **<a class="act" href="#apex-kalman" data-do="wemby">Victor Wembanyama</a>** launches vertically from his 2023 debut straight to **`+10.03`** (`#1` in the NBA on both ends), while **<a class="act" href="#apex-kalman" data-do="lebron">LeBron James's royal-gold line (`★`)</a>** glides continuously across eight straight seasons into Age 42 (`+1.41`, right on top of his `+1.23` xEPM) beside rookies like <a class="act" href="#apex-kalman" data-do="flagg">Cooper Flagg (`+2.78`)</a>. Open <a class="act" href="#apex-kalman" data-do="scatter">r = 0.807 vs xEPM</a>: without seeing a single row of Dunks & Threes data, our from-scratch filter correlates `r = 0.807` across all `303` active 2026–27 rotation players.

Now open <a class="act" href="#apex-kalman" data-do="weights">Physical Weights</a> to see what the production Ridge core learned strictly from historical scoreboards. The top positive drivers are pure basketball process—confirmed offensive talent (`+1.70`), confirmed net talent (`+1.61`), shot-quality `xNet` (`+1.49`), confirmed defense (`+1.09`), opponent back-to-back fatigue (`+0.85`), and non-garbage net rating (`+0.85`). And pointing straight into the red on the negative side sit the two mirage-killers: **opponent cold three-point luck (`−0.56`)** and **own hot three-point streaks (`−0.42`)**. The model automatically learned to sell fake standings built on lucky shooting.

## Live lab: 240 minutes, 2<sup>q</sup> worlds, and Friday night in Atlanta

<figure class="fig wide ax" id="apex-lab" data-src="{{ '/assets/data/apex/matchup_engine.json' | relative_url }}" style="--reserve: 455px">
  <div class="ax-body"></div>
  <figcaption>Unified live matchup instrument running the exact 240-minute simplex rotation solver and Student-t margin wave directly on canvas. Hover or click any of the 2<sup>q</sup> scenario rug ticks beneath the curve, click any player's minute bar directly to cycle IN / GTD / OUT and watch teammates absorb minutes in real time, or switch to 30×30 for any custom matchup.</figcaption>
</figure>

Subtracting a missing star's EPM from a team's rating gets NBA injuries wrong for two reasons. First, basketball always sums to **240 player-minutes**: when a creator sits, those 34 minutes cascade preferentially to same-role teammates up to a `39.5`-minute fatigue ceiling, changing spacing, usage load, and bench quality simultaneously. Second, a `Questionable` star isn't worth half a player—the true margin distribution is a **bimodal mixture across all `2^q` binary combinations** of who actually suits up.

Even with **zero betting odds** in its inputs, APEX lands almost dead on top of live December 3–4 ESPN Bet lines across four of five games: click <a class="act" href="#apex-lab" data-do="sas-dal">SAS @ DAL</a> (`SAS −9.4` vs. live `SA −9.5`—a `0.1`-point gap!), <a class="act" href="#apex-lab" data-do="was-mia">WAS @ MIA</a> (`MIA −12.5` vs. `−10.5`, `+2.0` edge on Miami), and <a class="act" href="#apex-lab" data-do="cle-chi">CLE @ CHI</a>, where toggling James Harden shifts Cleveland cleanly from `−3.0` to `−1.9`.

Then look at Friday's <a class="act" href="#apex-lab" data-do="phi-atl">PHI @ ATL</a>—the single loudest disagreement on the board. Vegas hangs `PHI −2.5`, while APEX's 16-branch mixture prices **`ATL −4.2` (`63.8%` Atlanta, `+6.7 pt` edge)** after LeBron James, Joel Embiid, Jaylen Brown, and Dean Wade all sat out Wednesday against Denver. Here is the wild part: click <a class="act" href="#apex-lab" data-do="phi-all-in">All 4 Sixers IN</a> and watch the Student-*t* curve slide. Even at **100% full health**, APEX *still* makes Atlanta a **`−2.1` (`57%`) home favorite** because Philadelphia's `18–5` record is carrying `+5.2` wins of early-season luck. Click <a class="act" href="#apex-lab" data-do="phi-all-out">All 4 Sixers OUT</a> and the fair line blows open to **`ATL −7.6` (`74%`)**. Or jump straight to <a class="act" href="#apex-lab" data-do="custom-sas-bos">SAS @ BOS (Playoff 8-Man)</a> and toggle Wembanyama `OUT` yourself to feel a 7-foot-4 singularity leave the court.

## May is a different sport

<figure class="fig wide ax" id="apex-playoffs" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 425px">
  <div class="ax-body"></div>
  <figcaption>Playoff compression vector field mapping all 30 clubs from Regular-Season Rating (x) into 8-Man Compressed Playoff Rating (y) beside the top compression gainers. Click any team or duel pill to run a correlated 7-game series (2–2–1–1–1, τ = 4.2 vs. dashed independent baseline), or open the 4-round 2025–26 out-of-sample bracket.</figcaption>
</figure>

Playoff basketball breaks regular-season models because coaches stop playing tenth men. Empirically measuring the 2025–26 postseason showed the `#1` star gaining `+3.4` minutes, the top five gaining `+2.6`, the eighth man getting cut by a quarter, and pace slowing `−2.6` possessions (knocking totals down roughly `15` points). Turning on APEX's **Playoff Rotation Compression Switch** in <a class="act" href="#apex-playoffs" data-do="lift">Compression Shift</a> immediately exposes who was built for May. **San Antonio** rockets **`+2.48` points/100** (`+9.85 → +12.33`) as Wembanyama stretches toward 40 minutes; **Oklahoma City (`+2.20`)**, Toronto (`+1.42`), Denver (`+1.35`), the Lakers (`+0.96`), defending-champion New York (`+0.81`), and LeBron's Philadelphia (`+0.65`) all climb—while bench-deep clubs like Houston (`−0.29`) and Detroit (`−0.28`) lose their Tuesday-night cushion.

Simulating a seven-game series also requires one crucial statistical fix: games inside a series are **not** independent coin flips. If a team's pick-and-roll coverage breaks a specific opponent's drop scheme in Game 1, that tactical edge persists into Game 2 through Game 7. Modeling a latent series-level matchup shock (`τ = 4.2`) with heavy-tailed game margins (`ν = 14`) yields realistic sweep and upset frequencies—matching Vegas **`9/15` (`60.0%`)** strictly out-of-sample in the upset-heavy <a class="act" href="#apex-playoffs" data-do="bt">2025–26 Backtest</a>. Open the lab on <a class="act" href="#apex-playoffs" data-do="sas-bos">SAS vs. BOS</a> (`SAS 84.2%`, Playoff O/U `210.5`, Pace `94.9`) or <a class="act" href="#apex-playoffs" data-do="nyk-phi">NYK vs. PHI</a> (`NYK 69.6%` to LeBron's `30.4%`)—or pit any two of the 30 franchises against each other.

## Ten thousand futures for 2026–27

<figure class="fig wide ax" id="apex-title" data-src="{{ '/assets/data/apex/playoffs_title.json' | relative_url }}" style="--reserve: 425px">
  <div class="ax-body"></div>
  <figcaption>10,000-trial championship survival streams flowing across Playoffs → Conf Finals → Finals → Title% paired with live West vs. East concentric title-share rings. Switch to Luck Mirage Field to see early-December records pulling away from the shaded ±1σ reality corridor.</figcaption>
</figure>

Simulate the remaining sixty regular-season games, both Play-In tournaments, and every seven-game compressed series 10,000 times from December 3, and one silhouette swallows half the board. **San Antonio (`18–5`) wins the 2026–27 championship in `49.7%` of all futures** (`61.3` projected wins, `58.5%` Finals)—nearly four times the odds of `#2` Houston (`11.7%`), and almost six times the odds of East favorite **<a class="act" href="#apex-title" data-do="east">Boston (`8.8%` title, `28.5%` Finals)</a>**, who leads a wide-open Eastern Conference ahead of Miami (`4.2%`), Detroit (`3.3%`), and defending champion New York (`2.8%`).

Switch to <a class="act" href="#apex-title" data-do="mirage">Standings vs. Reality</a> to see why the bracket looks nothing like today's newspaper standings. Every dot above the dashed logistic curve is living on borrowed variance. **Philadelphia (`18–5`, gold diamond)** sits at the top of the East in raw wins yet owns just **`1.0%` title odds** (`48.1` projected wins) because its true regular-season rating (`+0.79`) trails its record by over five wins; **Minnesota (`17–6`, `2.1%` title)** floats right beside them on `+5.74%` of opponent cold three-point shooting. Meanwhile, underneath the curve sit the three quiet clubs APEX refuses to quit on: `14–8` Boston, `8–13` Toronto (`+1.42` playoff lift), and injury-ravaged `11–11` Oklahoma City (`+2.20` playoff lift).

Put the whole forecasting engine together and the paradox of modern basketball prediction comes into focus: no model will ever out-guess a fully settled closing line on routine Tuesday nights, because Vegas already prices the obvious. The real edge lives in speed, physics, and regime shifts—updating player states chronologically without peeking ahead, redistributing 240 minutes when stars go down before the market finishes moving, selling lucky November records, and remembering that when May arrives, eight players decide the season.

<details class="ax-methods" markdown="1">
<summary>APEX-NBA architecture, zero-leakage guarantees, CLI workflow, and static JSON</summary>

**Point-in-Time Lakehouse (`31.0 MB` DuckDB):** Built across nine seasons (`2019–2027`) from Bill Mill's live nightly NBA DuckDB (`games`, `team_game_logs`, `player_game_logs`, `betting_lines`, `epm_predictive_daily`, `espn_injuries`, `openrapm`), SportsDataverse `288,059`-shot leak-free `xFG%` `xPts`, `326,174` non-garbage possessions, and all 30 arena lat/lon/UTC/elevation records.

**Zero-Leakage Protocol:** (1) Player Kalman filter (`feature_pipeline.py`) updates strictly *after* game `g` finishes, with box+on-court weights fit solely on pre-test `2024–25` OpenRAPM (`r_O = 0.907`, `r_D = 0.849`). (2) `T−6h` pre-tipoff mode reads only the earliest morning game-day injury snapshot; `2026–27` EPM fusion reads strictly prior-day (`T−1d`) `epm_predictive_daily`. (3) Expanding walk-forward splits train exclusively on `< 2026` to test `2025–26` (`1,225` reg + `85` playoff games) and exclusively on `< 2027` to test `2026–27` (`321` games through Dec 2).

**Distributional Ensemble (`ApexForecaster`):** Structural Ridge (`Model A`) + Residual `HistGradientBoostingRegressor` (`Model B`) + Heteroscedastic `log(|e| + 1)` volatility scale + Student-*t* (`ν = 17.9`) margins + Pace-Coupled Totals Ensemble. The browser lab in Figure 3 runs the exact client-side 240-minute simplex solver, `2^q` scenario mixture, and Lanczos/Lentz Student-*t* CDF directly on the trained `Model A` + `xEPM` weights (matching full Python `A+B` to `≤0.6 pt` raw and `0.0 pt` exact on the live Dec 3–4 slate).

**6-Season Betting-Odds Cross-Validation (`n = 6,913` OOS games, `2021–27`):** Across six expanding walk-forward seasons, pure zero-odds APEX tracks Vegas Closing Spreads at `r = 0.9145` (`r = 0.959` in `2026–27`, `r = 0.953` / `1.10 pt` median diff on live Dec 3–5 ESPN Bet odds) and Closing Totals at `r = 0.905`. On genuine morning-injury seasons (`2025–27`, `≥2 pt` vs. Open), `T−6h` hits `55.29%` ATS (`+5.55%` ROI, `p = 0.0004` vs `50%`, `p = 0.032` after `-110` vig) with monotonic CLV (`+1.097 pt`, `t = +14.79`, `p = 4.7 × 10⁻⁴⁵`, `75.2%` line-move agreement), holds across DraftKings (`55.4%`), ESPN BET (`56.9%`), and quiet no-news games (`54.5%` Open / `53.6%` Close), and hits `53.55%` vs. Closing Lines across all six NBA postseasons (`n = 211`). Four honest blind spots remain: March–April tanking (`47.6%` vs. Close), closing totals (`48.9%`), unshrunk closing moneylines (`−7.2%`), and static-roster futures concentration (`SAS 49.7%` vs. DraftKings/FanDuel `+270` to `+310` `~22%` fair because the 10K sim holds Dec 3 rosters healthy without future star-injury or trade-deadline shocks).

[Walk-Forward Backtest (JSON)]({{ '/assets/data/apex/backtest.json' | relative_url }}) · [Daily Kalman &amp; Physical Weights (JSON)]({{ '/assets/data/apex/kalman.json' | relative_url }}) · [Live 30-Team Matchup Engine (JSON)]({{ '/assets/data/apex/matchup_engine.json' | relative_url }}) · [Playoff Compression &amp; 10K Bracket (JSON)]({{ '/assets/data/apex/playoffs_title.json' | relative_url }})

</details>
