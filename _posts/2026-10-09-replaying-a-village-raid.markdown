---
layout: post
title: "Replaying a village raid"
series: games
summary: "How a Clash of Clans-style browser game replays a raid from a log of your taps."
description: >-
  How Crown & Clan keeps its TypeScript battle simulation separate from Phaser,
  deterministic, and replayable from a small log of taps and step sizes.
tags: [game-development, simulation, determinism, pathfinding]
image: /assets/social/replaying-a-village-raid.png
date: 2026-10-09 13:00:00 -0400
excerpt: >-
  A replay of a 16-second raid fits in under 10 KB, because it isn't a video.
  It's your taps, played back through a battle simulation that has to come out
  identical in every browser, down to the last bit.
links:
  - title: Live game
    url: https://coc.teozeng.dev
  - title: Source
    url: https://github.com/Sir-Teo/web-coc
styles:
  - /assets/css/web-coc.css
scripts:
  - /assets/js/web-coc.js
---

Here is a village, and you have 42 troops. Tap a question mark to land them there. Half of the twelve places win all three stars. Can you find one?

<figure class="fig wide" id="coc-raid" style="--reserve: 620px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>The same army lands at twelve places around Ember Keep. Troops can't land in the shaded zone. The curve shows how much of the village has been destroyed.</figcaption>
</figure>

The village comes from **Crown & Clan**, a game that runs in the browser. The longest of these twelve raids lasts more than two minutes, and its replay file is about 23 KB. A 16-second raid fits in less than 10 KB. How do I fit a whole battle in there?

I save the village, your taps and the length of each simulation step. I can leave out the video and every troop’s position because the game fights the battle all over again. The catch is that every browser has to get the same answer, down to the last bit of every number.

Crown & Clan is a village-building and raiding game in the mould of Clash of Clans, written in TypeScript and Phaser with no server behind it. Every battle on this page was simulated by the game's own engine in Node, on the twelve campaign villages the project designed. The page plays back positions saved from those runs, drawn as plain shapes instead of game art.

## A simulation with no screen

<figure class="fig">
<div class="arch-scroll" tabindex="0" role="region" aria-label="Architecture diagram, scrolls sideways">
<svg class="arch" viewBox="0 0 680 262" role="img" aria-label="Taps and recorded actions go into GameModel, a pure TypeScript simulation stepped at 20 Hz; a Phaser scene and a DOM HUD read it; saves and recordings go to the browser's storage.">
<defs>
<marker id="coc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="16" y="30" width="168" height="52" rx="6"/>
<text class="t" x="100" y="48">Your taps</text>
<text class="st" x="100" y="65">deploy, spell, end</text>
<rect class="box" x="16" y="104" width="168" height="52" rx="6"/>
<text class="t" x="100" y="122">A recording</text>
<text class="st" x="100" y="139">the same actions, replayed</text>
<rect class="box em" x="234" y="56" width="212" height="76" rx="6"/>
<text class="t" x="340" y="80">GameModel</text>
<text class="st" x="340" y="98">pure TypeScript, no Phaser</text>
<text class="st" x="340" y="114">step(0.05), twenty times a second</text>
<rect class="box" x="496" y="30" width="168" height="52" rx="6"/>
<text class="t" x="580" y="48">Phaser scene</text>
<text class="st" x="580" y="65">draws between two steps</text>
<rect class="box" x="496" y="104" width="168" height="52" rx="6"/>
<text class="t" x="580" y="122">HUD</text>
<text class="st" x="580" y="139">plain DOM, reads the model</text>
<path class="edge-strong" d="M184 56 H209 V84 H232" marker-end="url(#coc-arrow)"/>
<path class="edge-strong" d="M184 130 H209 V104 H232" marker-end="url(#coc-arrow)"/>
<path class="edge-strong" d="M448 84 H471 V56 H494" marker-end="url(#coc-arrow)"/>
<path class="edge-strong" d="M448 104 H471 V130 H494" marker-end="url(#coc-arrow)"/>
<rect class="box" x="16" y="190" width="648" height="52" rx="6"/>
<text class="t" x="340" y="208">Saves</text>
<text class="st" x="340" y="225">IndexedDB with a localStorage backup · each raid kept as its setup, every step size and every action</text>
<path class="edge" d="M340 134 V188" marker-end="url(#coc-arrow)"/>
</svg>
</div>
<figcaption>The simulation never imports Phaser, so the same code runs a battle on screen, in a replay, in a test or in Node.</figcaption>
</figure>

One rule governs the game's roughly 70,000 lines of TypeScript: `GameModel` may never import Phaser, a scene class, or any rendering data. More than fifty source files import Phaser, and none of them can be reached from the simulation.

During a battle, the Phaser scene steps `GameModel` forward in short time steps, normally 0.05 seconds (twenty a second), and draws units part-way between two steps so movement looks smooth at any refresh rate. The model never knows frames exist. Because it's plain TypeScript, the same class runs live raids in the browser, checks replays in CI, and produced every figure on this page from a Node script.

## Where you attack from

In the raid at the top, you choose only the landing point. After that every troop picks its own target by a simple rule. Barbarians and Archers march to the nearest building of any kind. Giants pass other buildings by and head for the nearest defense. So the landing point decides which defenses your Giants meet first, and how long the troops behind them survive.

The army is always the same: 6 Giants, 4 Wall Breakers, 16 Barbarians and 16 Archers. <a class="act" href="#coc-raid" data-point="3">From the northeast</a>, the army strings out into the defenses one at a time and dies at 37% destruction with no stars. <a class="act" href="#coc-raid" data-point="5">From lower down the same side</a>, four of the six Giants survive into the core and the raid takes all three stars in 42 seconds. <a class="act" href="#coc-raid" data-reveal="1">Show all twelve results</a> and the good places often turn out to sit right next to bad ones. The stars are scored like this:

```ts
b.stars = Number(b.destruction >= 50)
  + Number(townHallDead)
  + Number(b.destruction === 100);
```

## Routes through walls

<figure class="fig wide" id="coc-paths" style="--reserve: 480px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>Switch troops and watch for red walls. The game’s <code>findPath</code> traces routes from 64 starting points and marks each wall the troops break through.</figcaption>
</figure>

Ground units find their way across the 48×48 tile grid with A* search, moving in four directions. Buildings are solid. Walls are passable at a price: a step onto grass costs 1, and a step through a wall tile costs 7. So a troop will walk up to six extra tiles around a wall before deciding to stop and batter through it, and it plans again whenever a building or wall segment falls.

<a class="act" href="#coc-paths" data-troop="giant">Giants</a> only target defenses, and Ember Keep's defenses sit inside stone compartments, so 20 of the 64 starting points send Giants straight through a wall. <a class="act" href="#coc-paths" data-troop="barbarian">Barbarians</a> settle for the closest building of any kind, which from just outside the village is nearly always one they can reach without crossing the wall line. Twice it's an Air Sweeper behind a gap in the wall. Either way, their first routes never break a wall.

## One army, twelve villages

<figure class="fig" id="coc-sweep" style="--reserve: 460px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>Destruction on each of the campaign's twelve villages, for three armies deployed from the west. Times marked * are stalled raids, ended by hand after 20 s without damage to a building.</figcaption>
</figure>

Because `GameModel` runs without a screen, balancing the twelve-stage campaign is a loop in Node: send test armies at every village and read the scores. Deployed from the west, the small starter army fades after the fourth village, while the medium ground force holds three stars through village eight. <a class="act" href="#coc-sweep" data-village="8">The air army</a> of Balloons and Dragons flies over every wall and clears the first eight villages as easily as the ground army does, then falls off sharply on the Expert stages, as soon as villages gain a second Air Defense.

## Every step, recorded

<figure class="fig wide" id="coc-det" style="--reserve: 520px" data-src="{{ '/assets/data/web-coc-demo.json' | relative_url }}">
<figcaption>The same raid, stepped every 0.05 s and every 0.1 s. Under the boards is everything the recording holds apart from the starting setup: a colored mark for each tap and a thin line for each step. Drag along it to move through the raid.</figcaption>
</figure>

Back to the replay. It saves the starting setup, your timestamped taps, and the size of every simulation step. For the 16-second raid above, that's 45 actions (44 landings and the end of the raid) and 317 steps, under 10 KB in all.

Why record step sizes, if the scene normally steps 0.05 seconds? Because they aren't always the same (a practice tutorial, for one, slows a battle down by shrinking them), and a different step size gives a different battle. The two boards above run the same taps at 0.05 s and 0.1 s steps. Follow the first Giant. <a class="act" href="#coc-det" data-unit="42" data-time="2">After two seconds</a> it's in almost the same spot on both. <a class="act" href="#coc-det" data-unit="42" data-time="10.4">Two thirds of the way through</a> the two copies stand three tiles apart, and one battle is at 40% destruction while the other is at 50%. Both raids still win three stars, but a replay has to show the battle you fought.

Steps are the easy part. The harder part is making each step produce the same numbers on every machine:

- **No ambient randomness.** Combat never calls `Math.random`. When a rule needs chance, it hashes a fixed battle seed with a counter, so the "random" result is the same on every replay.
- **No browser-dependent distances.** Distances are computed with explicit arithmetic instead of `Math.hypot`, which browsers are allowed to round differently in the last few bits. That's enough for a projectile in Safari to land one tick later than in Chrome, and from there the whole raid forks. A few cases still carry that risk: two units standing on the same spot, for one, are pushed apart using `Math.sin` and `Math.cos`.

That’s how a log of 10 to 25 KB can hold a whole battle. The same trick let me ask what would have happened if you’d tapped a little farther down the wall. To try all twelve landing points, trace 64 routes or test the whole campaign, I run the simulation in a loop without drawing a frame.

<p class="credit">Crown & Clan is an independent fan project. As its README notes, "Clash of Clans assets and trademarks belong to Supercell," so the figures here use plain shapes instead of game art.</p>
