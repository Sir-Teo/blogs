---
layout: post
title: "Putting KataGo in a browser tab"
series: engines
summary: Running a Go engine in the browser, and checking that the port is right.
tags: [go, katago, web-katrain, webassembly, webgpu]
description: >-
  How web-katrain runs KataGo's neural network and tree search for Go in a
  browser tab, checked against the native C++ engine, with interactive figures.
image: /assets/social/putting-katago-in-a-browser-tab.png
date: 2026-10-09 10:00:00 -0400
excerpt: >-
  KataGo's network and tree search, running in a browser tab with nothing to
  install. The hard part is knowing the port is right, because a bug in a
  neural-network port doesn't crash. It just plays slightly worse Go.
links:
  - title: Live app
    url: https://sir-teo.github.io/web-katrain/
  - title: Source
    url: https://github.com/Sir-Teo/web-katrain
styles:
  - /assets/css/web-katrain.css
scripts:
  - /assets/js/web-katrain.js
---

I wanted to review a game of Go without spending the evening setting up KataGo. Usually you download it, find an OpenCL or CUDA build that matches your GPU and connect a desktop client like KaTrain or Lizzie to the local process. I built **web-katrain** to run the neural network, Monte Carlo tree search and KaTrain-style review in one browser tab, with no server.

What worried me was a port that worked and played slightly worse Go. Swap the rows and columns in one layer of input, or get the sign of komi (White’s point allowance) wrong, and every number on screen can still look plausible. How would I catch that? I ask both engines about the same board. Four of their numbers below differ. Can you find them?

<figure class="fig" id="wk-golden" style="--reserve: 560px" data-src="{{ '/assets/data/web-katrain-demo.json' | relative_url }}">
<figcaption>A 5×5 test position that ships with KataGo, White to play, komi 7.5. Each number says who the network thinks will own that point, in thousandths: 1,000 is surely White, −1,000 surely Black. Left, what the KataGo binary printed. Right, what web-katrain computes with the same network.</figcaption>
</figure>

The figures use the app’s own engine code and bundled weights. The only exception is the simulated playouts in Figure 4.

*Update, December 2026: web-katrain now also ships KataGo's own C++ engine compiled to WebAssembly, and new profiles use it by default where the browser allows. This post describes the TensorFlow.js engine, which is still available in Settings.*

## Checking against KataGo

The board above is KataGo's golden test: a 5×5 position, together with what the native C++ binary outputs for it using `g170-b6c96`, the compact 3.8 MB network web-katrain also bundles. Push that position through web-katrain's parser, feature encoder, TensorFlow.js graph and post-processing, and the numbers come out almost identical. <a class="act" href="#wk-golden" data-layer="ownership" data-source="gap">Only four ownership values</a> differ, each by one thousandth, and <a class="act" href="#wk-golden" data-layer="policy" data-source="gap">the policy priors</a> match to the last printed digit.

One test position pins down one board. A second set of tests checks rules that must hold on *any* position. Swapping Black and White while negating komi must produce a bit-identical input. Raising komi must lower Black's lead. And under area scoring, the ownership map summed over the board must agree with the score the value head reports, to within four points.

Even symmetry needed care. KataGo normally evaluates a random rotation or reflection of each position, so that errors deep in the tree don't all lean the same way. At the root, that randomness made the territory overlay flicker by up to a quarter point between runs, so root evaluations now use one fixed orientation.

## Main thread and worker

<figure class="fig">
<div class="arch-scroll" tabindex="0" role="region" aria-label="Architecture diagram, scrolls sideways">
<svg class="arch" viewBox="0 0 680 296" role="img" aria-label="Architecture: the main thread holds the React components, game store, analysis queue and engine client; a Web Worker holds the message handler, MCTS search, input features and the TensorFlow.js network; the two exchange messages with postMessage.">
<defs>
<marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head" d="M0,1 L9,5 L0,9 z"/></marker>
<marker id="arch-arrow-strong" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<text class="lbl" x="24" y="13">Main thread</text>
<text class="lbl" x="376" y="13">Web Worker</text>
<rect class="box" x="24" y="26" width="280" height="42" rx="6"/>
<text class="t" x="164" y="40">React components</text>
<text class="st" x="164" y="56">board, move tree, graph, panels</text>
<rect class="box" x="24" y="82" width="280" height="42" rx="6"/>
<text class="t" x="164" y="96">Game store (Zustand)</text>
<text class="st" x="164" y="112">game tree, settings, analysis per node</text>
<rect class="box" x="24" y="138" width="280" height="42" rx="6"/>
<text class="t" x="164" y="152">Analysis queue</text>
<text class="st" x="164" y="168">priority, cancellation, stale check, cache</text>
<rect class="box" x="24" y="194" width="280" height="42" rx="6"/>
<text class="t" x="164" y="208">Engine client</text>
<text class="st" x="164" y="224">promises over messages</text>
<rect class="box" x="376" y="26" width="280" height="42" rx="6"/>
<text class="t" x="516" y="40">TensorFlow.js network</text>
<text class="st" x="516" y="56">WebGPU, then WASM, then CPU</text>
<rect class="box" x="376" y="82" width="280" height="42" rx="6"/>
<text class="t" x="516" y="96">Input features</text>
<text class="st" x="516" y="112">22 board planes and 19 globals</text>
<rect class="box" x="376" y="138" width="280" height="42" rx="6"/>
<text class="t" x="516" y="152">MCTS search</text>
<text class="st" x="516" y="168">KataGo-style PUCT, batched leaves</text>
<rect class="box" x="376" y="194" width="280" height="42" rx="6"/>
<text class="t" x="516" y="208">Message handler</text>
<text class="st" x="516" y="224">serial request queue, model cache</text>
<path class="edge" d="M164 68 V80" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M164 124 V136" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M164 180 V192" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M516 194 V182" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M516 138 V126" marker-end="url(#arch-arrow)"/>
<path class="edge" d="M516 82 V70" marker-end="url(#arch-arrow)"/>
<path class="edge-strong" d="M306 215 H374" marker-start="url(#arch-arrow-strong)" marker-end="url(#arch-arrow-strong)"/>
<text class="el" x="340" y="207" style="font-size:9.5px">postMessage</text>
<rect class="box" x="24" y="252" width="632" height="42" rx="6"/>
<text class="t" x="340" y="266">Browser storage only</text>
<text class="st" x="340" y="282">localStorage: settings, auto-save · IndexedDB: game library, uploaded models · Cache Storage: offline app</text>
</svg>
</div>
<figcaption>Everything slow lives in the worker. Components only talk to the store, and only the store knows an engine exists.</figcaption>
</figure>

A 200-visit search can take a couple of seconds. If tensor allocations or tree walks ran on the main thread, stones would stutter under your cursor. So the main thread owns only what you see and touch: the React views and one Zustand store holding the game tree. A dedicated Web Worker owns everything slow: parsing the model, encoding the board, running the network, and searching.

Drag through forty moves and you’ll want the engine to start on the position where you stop. The analysis queue cancels requests for positions you’ve left behind. It puts the board on screen first, the AI opponent’s next reply second and background review last. Finished evaluations stay on their `GameNode`, ready if you go back to that branch.

## Which backend

<figure class="fig" id="wk-env">
<figcaption>The backend web-katrain's TensorFlow.js engine would pick in this browser, from the same feature tests the app runs.</figcaption>
</figure>

A browser can't run KataGo's native binary, so the TensorFlow.js engine reads KataGo's raw `.bin` weight files (format versions 8 through 17), rebuilds the network from TensorFlow.js operations, and feeds it the same inputs KataGo uses: 22 planes over the board (stones, liberties, ko bans, ladders, the last five moves) plus 19 global values such as komi and the rules.

At startup the engine tests the browser. It tries WebGPU first, then WebAssembly and finally plain JavaScript.

Multithreaded WebAssembly needs `SharedArrayBuffer`, which browsers only expose when the host sends two cross-origin isolation headers. GitHub Pages can't send them, so the app's service worker adds them. When the app uses WebAssembly, it runs on one thread on the first visit and can use several on later visits.

WebGPU needs no special headers and covers most recent desktops, but its shader warm-up can fail on unusual drivers, and browser storage can fail in private windows. Every one of those failures drops to a slower path instead of breaking the app.

## Where the next playout goes

<figure class="fig" id="wk-puct" style="--reserve: 400px" data-src="{{ '/assets/data/web-katrain-demo.json' | relative_url }}">
<figcaption>KataGo's selection rule on the six candidates after move 20 of the game below, with their real network priors. Playouts here are simulated: each returns the move's win rate from the full 200-visit search plus random noise. The blue ticks are that search's real visits.</figcaption>
</figure>

```ts
const explore = (scaling * prior) / (1.0 + childWeight);
const score = explore + sign * childUtility; // the best score gets the playout
```

The network gives me a first impression of a position. Its *policy* tells me where a strong player might look first. Its *value* tells me who seems to be ahead. Each *playout* follows one path down the tree and adds another evaluation.

Which move gets the next playout? At each fork, KataGo’s PUCT rule starts with how well each move has done so far. It adds a bonus for exploration. That bonus grows with the probability the network gave the move at first (its prior) and shrinks as the move gets more visits. A constant sets the strength of the bonus. The move with the highest total gets the next visit.

Try it on the position after move 20 of the game further down. <a class="act" href="#wk-puct" data-c="1" data-playouts="100">At the default constant</a>, the network's favourite, F6, gets the first playout, comes back worse than its prior promised, and loses the search to H4, which takes 89 of the first 100 playouts. <a class="act" href="#wk-puct" data-c="0.1" data-playouts="100">With less exploration</a>, the search locks onto the early leader even harder. <a class="act" href="#wk-puct" data-c="4" data-playouts="100">With more</a>, the prior keeps pulling visits back to F6, which climbs to 26.

Around this rule, the port carries over the rest of KataGo's search: first-play urgency for unvisited moves, lower-confidence-bound move selection, symmetry deduplication at the root, subtree value-bias correction, and uncertainty-weighted visits.

## Reviewing a game

<figure class="fig wide" id="wk-review" style="--reserve: 640px" data-src="{{ '/assets/data/web-katrain-demo.json' | relative_url }}">
<figcaption>A 9×9 game the bundled network played against itself, every position searched at 200 visits. It opens on move 37 with the swing overlay: ownership after the move minus ownership before, for changes of a quarter point or more.</figcaption>
</figure>

Once every position has been searched, each move is graded by the points of score lead it gave up, using KaTrain's six classes from <span class="swatch" style="--c: rgb(114, 33, 107)"></span>blunder (12 or more points lost) down to <span class="swatch" style="--c: rgb(30, 150, 0)"></span>best (under 0.5). To give the review real mistakes to find, the self-play generator sometimes played a lower-ranked candidate instead of the search's choice. The figure marks each planted slip beside the move's grade; the dots on the graph show every move that lost 1.5 points or more.

A candidate table can tell you *that* a move lost fourteen points, but not *where* on the board they went. The swing overlay answers that. The network predicts ownership for every intersection, so subtracting the map before a move from the map after it shows which territory changed hands. On <a class="act" href="#wk-review" data-move="37" data-overlay="swing">move 37</a>, Black's planted slip at J3 costs 14 points: the overlay shows 15 points in the top right passing to White while 12 points, nine of them on the left, firm up for Black.

Two choices keep the overlay readable. Subtracting two whole-board estimates leaves a faint haze of tiny changes over most of the board, so only intersections that moved by at least a quarter point are painted. And the overlay prints no point total of its own. Ownership and score come from different heads of the network and only agree approximately: in this game their changes differ by up to 2.4 points on a single move. The score readout tells you *how much* a move cost; the swing map shows you *where*.
