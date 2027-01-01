---
layout: post
title: "Letting ten bots play Honor of Kings"
series: games
summary: "What hundreds of bot-only matches show about a browser version of Honor of Kings."
description: >-
  I rebuilt Honor of Kings, a 5v5 arena game, for the browser, then let its bots
  play each other hundreds of times. Watch one match and see what they do.
tags: [game-development, simulation, game-ai, moba]
image: /assets/social/letting-ten-bots-play-honor-of-kings.png
date: 2026-12-24 12:30:00 -0500
excerpt: >-
  My browser version of Honor of Kings can run a whole 5v5 match with no screen
  and no player. So I let ten bots play each other hundreds of times, and
  watched what they do, what they miss, and when a match is over.
links:
  - title: Play it
    url: https://teozeng.dev/web-honor-of-kings/
  - title: Source
    url: https://github.com/Sir-Teo/web-honor-of-kings
styles:
  - /assets/css/quiet.css
  - /assets/css/web-hok.css
scripts:
  - /assets/js/web-hok.js
---

Honor of Kings is a game of two teams of five. Each player steers one hero. You follow your minions down a lane, break the towers in order, and win by destroying the crystal at the far end. I made a [version that runs in a browser tab](https://teozeng.dev/web-honor-of-kings/), with 21 heroes and nine bots to fill the other seats.

The part that decides what happens doesn't need a screen. It moves everything on in steps, thirty for each second of the match, and drawing is somebody else's job. So I can take the player out, put a bot in that seat too, and run a whole match in a terminal. Here is one.

<figure class="fig wide quiet hk" id="hk-match" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>One full match, ten bots, nobody playing, seen from above. Circles are heroes and squares are towers, each filled as far up as it has health left. Small dots are minions, a cross is where a hero died, and a dashed square is a tower that has fallen. Tap a hero to follow it. Drag along the gold line to move through the match. The marks above and below it are kills and towers, Blue’s on top and Red’s underneath.</figcaption>
</figure>

I picked this match because the wrong team wins it. Red is ahead almost from the start. It kills the first two big monsters within half a minute, and <a class="act" href="#hk-match" data-go='{"t":316.5}'>at 5:16</a> it is 3,500 gold up. <a class="act" href="#hk-match" data-go='{"t":780}'>At 13:00</a> the lead is over 9,000 and all three towers guarding Blue's base are gone. But Red never finishes. <a class="act" href="#hk-match" data-go='{"t":964,"speed":"slow"}'>Just after 16:00</a> four Red heroes die within half a minute, Blue walks through the gap, and the crystal breaks at 17:14. Red ends the match with more kills and more gold.

<a class="act" href="#hk-match" data-go='{"t":780,"fog":0}'>Switch to what one side sees</a> and most of the enemy disappears. Bots play by the same rule. A bot can only aim at a hero its team can see, and a hero in tall grass stays hidden until somebody steps into the same patch. Across all the matches, a living hero was visible to the other side 45% of the time.

## What a bot does all day

Thirty times a second, each bot goes down a list and does the first thing that applies. Is a skill about to hit me? Step aside. Am I nearly dead? Go home. Did a teammate call for help? Then a jungler looks for monsters, a laner for the next wave, and if nothing else comes up, it walks down its lane.

I wrote down which line of that list each bot stopped at, in every match.

<figure class="fig wide quiet hk" id="hk-where" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>Where the bots of each role spend their time, and what they are doing. The more ink on a spot, the longer they are there, on one scale for every role and period. Blue dots are Blue’s bots, orange dots are Red’s, and grey is ground that both use.</figcaption>
</figure>

<a class="act" href="#hk-where" data-go='{"role":1,"phase":4}'>The jungler</a> is the odd one out: it spends 69% of the match on monsters. The other four live much the same life. About a third of the time they are walking or waiting, and they spend about as long backing off to heal as fighting. <a class="act" href="#hk-where" data-go='{"role":2,"phase":4}'>Mid laners</a> die the most, and are out of the game 19% of the time. Dodging takes one or two percent, but it needs care to get right.

## Stepping aside

Some skills fly in a straight line and can be dodged. A bot sees one coming only after a short delay, which is what the difficulty setting changes: a third of a second on Easy, 0.15 seconds on Standard and 0.08 on Hard. Then it has to walk clear of the line before the skill arrives.

To see what that is worth, I put a bot in open ground and fired at it from further and further away.

<figure class="fig wide quiet hk" id="hk-dodge" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>Every shot here was recorded in the game, seven at each distance: one straight at the bot and the rest slightly to either side. In the counts, a blue dot is a hit and a speck is a dodge. The drawing above them replays one shot, a little slower than it was. The grey band is the ground the skill sweeps, as wide as it is in the game, and the thin lines are the way each bot walked. Drag the caster, or tap any dot to see that shot.</figcaption>
</figure>

<a class="act" href="#hk-dodge" data-go='{"shot":0}'>Angela's orb</a> is slow and narrow, so distance is all a bot needs: on Standard it is hit more often than not only inside 6 units. <a class="act" href="#hk-dodge" data-go='{"shot":3}'>Daji's wave</a> is so wide that nobody walks out of it in time, at any level. <a class="act" href="#hk-dodge" data-go='{"shot":2}'>Hou Yi's arrow</a> crosses the whole map, but it is fast and wide, so even a Hard bot needs about eleven units of warning.

Easy bots have a second handicap. The others aim ahead of a running hero, at the spot it will reach by the time the skill lands. Easy bots aim at where it is now.

Does it matter over a whole match? I replayed 80 of them with the red side switched to another level. Against a Standard red side, the blue side won 36% of these. Against Easy bots it won 86%. Against Hard bots it won 40%, which is no real difference. So Easy is a lot easier, but Hard is hardly harder: reacting a fourteenth of a second sooner saves a bot from a few skills, and that isn't what decides matches.

## When is it over?

Killing monsters, minions, heroes and towers all pays gold, and gold buys equipment. So being ahead makes it easier to get further ahead. How early can you tell who will win?

Try it on a few real matches. I stop each one at minute six. Call it then, or wait and see more.

<figure class="fig wide quiet hk" id="hk-call" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>One of the other 599 matches, picked at random. The line runs above the middle while Blue has more gold and below it while Red does. The count underneath sets your calls against a simple rule: back whoever is ahead.</figcaption>
</figure>

Now all 600 at once.

<figure class="fig wide quiet hk" id="hk-lead" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>Every match is one line, coloured by who won in the end. It runs above the middle while Blue has more gold and below it while Red does. Drag the upright line to pick a minute. Each match still going then is one dot.</figcaption>
</figure>

Not early. <a class="act" href="#hk-lead" data-go='{"min":4}'>At four minutes</a> the team ahead goes on to win 57% of the time, little better than tossing a coin. <a class="act" href="#hk-lead" data-go='{"min":10}'>At ten minutes</a> it is 75%, and 91% if the lead is 5,000 or more. <a class="act" href="#hk-lead" data-go='{"min":12}'>Two minutes later</a> it drops to 68%. That sounds backwards, but by then the one-sided matches are over, and the ones still going are the hard ones to call.

The first kill of the match says almost nothing: the team that gets it wins 52%. The first high ground tower, the last one before the crystal, says much more, at 79%. And comebacks are real. <a class="act" href="#hk-lead" data-go='{"back":true}'>In 26% of the matches</a> the winner had at some point been 3,000 gold or more behind.

## Which hero wins

I drew the ten heroes at random, always one for each role, and played every draw twice with the two teams swapping sides. That way neither the side nor the seat can help a hero.

<figure class="fig wide quiet hk" id="hk-heroes" data-src="{{ '/assets/data/web-hok/data.json' | relative_url }}">
  <div class="hk-body"></div><p class="hk-status" role="status"></p>
  <figcaption>Share of matches won by the team with each hero. The line through each dot is the range the true number should be in, 95 times out of 100. The upright line is an even 50%, and a hero is grey when its range touches it. Tap two heroes to compare them.</figcaption>
</figure>

<a class="act" href="#hk-heroes" data-go='{"lane":"all"}'>The best and the worst</a> are both junglers. Dian Wei's team wins 65% of the time, and he dies only 1.5 times a match. Ying's team wins 35%. <a class="act" href="#hk-heroes" data-go='{"lane":"Mid Lane"}'>Mid lane</a> is nearly as split, with Xiao Qiao and Wang Zhaojun on one end and Angela on the other. Most heroes in between can't be told apart from an even 50%, even after 600 matches.

The ten heroes don't settle a match, though. In 58% of the draws the same five won from both sides of the map. In the rest, one side of the map won twice, and more often than not it was Red. Blue wins only 43.5% of all matches. I expected the two sides to be even, and chance alone would rarely do this. I haven't found the reason yet.

This says how strong a hero is when these bots play it. A hero that needs clever timing will look weak here and may be strong in your hands.

<details class="hk-notes" markdown="1">
<summary>How it was made</summary>

**The game.** It is a fan project written in plain JavaScript, about 63,000 lines in 317 files, with Three.js for drawing and no other packages. It isn't connected to Tencent or TiMi, who make Honor of Kings. The map layout, models and many timings come from the original game's files. Rules that couldn't be read from there are estimates, and the [guides in the repository](https://github.com/Sir-Teo/web-honor-of-kings/tree/main/docs) say which is which. The figures here draw plain shapes and use no game art.

**The matches.** I drew 300 sets of ten heroes and played each twice on Standard, which makes 600 matches. The middle one lasts 14.2 minutes, and a match has 48 kills on average. All the figures use these, except the one about dodging. The Easy and Hard numbers come from the first 40 draws, 80 matches at each level. There is no luck in a match apart from one fixed list of random numbers, so the same ten heroes on the same sides always play the same match, down to the last hit. All the variety comes from the draws.

**What a bot is doing.** I made a copy of the code that notes which line of the bot's list it stopped at, and checked that a match still ended at the same time with the same score. "Mid-swing or stunned" means the bot wasn't asked, because an attack was still playing out or it couldn't act.

**Dodging.** Each shot was cast by the real game code at a bot placed on open ground, away from towers, that starts to move when the shot leaves the hand. The figure replays where each bot really went, noted every tenth of a second. For Angela's orb I counted the stun, because the pool it leaves behind can still burn.

**Hero ranges** treat each draw and its mirror match as one result.

The scripts are in this blog's [repository](https://github.com/Sir-Teo/blogs/tree/main/_tools/web-hok-demo).

</details>
