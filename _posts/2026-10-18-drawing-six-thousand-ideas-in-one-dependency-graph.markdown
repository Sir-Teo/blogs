---
layout: post
title: "Drawing 6,684 ideas in one dependency graph"
description: >-
  How 6,684 theorems, laws, and models in 13 fields link into one dependency
  graph, with 6,621 live simulations checked in a headless browser.
summary: "One chain of 77 steps leads from an ordered set to Grover’s quantum search algorithm."
tags: [math, physics, knowledge graph, visualization, rudin]
image: /assets/social/drawing-six-thousand-ideas-in-one-dependency-graph.png
date: 2026-10-18 18:00:00 -0400
excerpt: >-
  It started as live figures for the results in Rudin's analysis books and
  grew into 6,684 ideas across 13 fields, each linked to what it depends on.
  How the graph is built, what it shows, and how thousands of simulations get
  checked without anyone looking at them.
links:
  - title: Live atlas
    url: https://sir-teo.github.io/theorems-visualizations/#/
  - title: Source
    url: https://github.com/Sir-Teo/theorems-visualizations
styles:
  - /assets/css/theorems-visualizations.css
scripts:
  - /assets/js/theorems-visualizations-core.js
  - /assets/js/theorems-visualizations.js
---

How many steps does it take to get from the definition of an order on a set to Grover's quantum search algorithm? In my atlas, the longest route takes 77.

I started **Ideas, visualized** as a companion to Walter Rudin's three analysis textbooks. I took all 1,062 numbered definitions, lemmas and theorems and gave nearly every one a live figure. Each time an idea relied on an earlier one, I recorded the link.

The atlas now covers 6,684 ideas in 13 fields, from real analysis to sociology. You can follow the links across fields below, using the same graph and canvas code as the atlas. That leaves a second question I had to solve. How do you check 6,621 simulations every time you change the code?

## One build step, no bundler

<figure class="fig wide" id="tv-arch">
<div class="arch-scroll" tabindex="0" role="region" aria-label="Architecture diagram, scrolls sideways">
<svg class="arch" viewBox="0 0 760 254" role="img" aria-label="Architecture: content/<col>/chNN.js modules, syllabus.js inventories, and bridges/*.js walks compile through scripts/build.mjs into data/index.json, 85 collection shards, and OKLCH CSS variables; in the browser, app.js and viz/core.js + math.js + 17 kits mount live canvas simulations; scripts/check.mjs and 161 verification suites audit every item in headless Chromium and Node.">
<defs>
<marker id="tv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="head-strong" d="M0,1 L9,5 L0,9 z"/></marker>
</defs>
<rect class="box" x="12" y="12" width="236" height="54" rx="6"/>
<text class="t" x="130" y="30">content/&lt;col&gt;/chNN.js</text>
<text class="st" x="130" y="48">85 collections · 6,684 items · viz(v)</text>
<rect class="box" x="264" y="12" width="232" height="54" rx="6"/>
<text class="t" x="380" y="30">content/&lt;col&gt;/syllabus.js</text>
<text class="st" x="380" y="48">6,890 planned · 450 landmark papers</text>
<rect class="box" x="512" y="12" width="236" height="54" rx="6"/>
<text class="t" x="630" y="30">content/bridges/*.js</text>
<text class="st" x="630" y="48">8 cross-field walks · 104 steps</text>
<path class="edge-strong" d="M130 68 V96" marker-end="url(#tv-arrow)"/>
<path class="edge-strong" d="M380 68 V96" marker-end="url(#tv-arrow)"/>
<path class="edge-strong" d="M630 68 V96" marker-end="url(#tv-arrow)"/>
<rect class="box em" x="12" y="98" width="736" height="56" rx="6"/>
<text class="t" x="380" y="116">scripts/build.mjs (DAG validation · transitive closure · 8-sweep barycentre layout · OKLCH palette)</text>
<text class="st" x="380" y="135">data/index.json · data/planned.json · data/col/&lt;id&gt;.json (85 shards) · data/atlas.css</text>
<path class="edge-strong" d="M210 156 V184" marker-end="url(#tv-arrow)"/>
<text class="el" x="268" y="173">dynamic import()</text>
<path class="edge-strong" d="M566 156 V184" marker-end="url(#tv-arrow)"/>
<text class="el" x="626" y="173">Playwright + Node</text>
<rect class="box" x="12" y="186" width="396" height="56" rx="6"/>
<text class="t" x="210" y="204">assets/js/viz/core.js + math.js + 17 domain kits</text>
<text class="st" x="210" y="223">2D/3D stages · handles · RK45 / FFT / SVD / quantum · KaTeX</text>
<rect class="box" x="424" y="186" width="324" height="56" rx="6"/>
<text class="t" x="586" y="204">scripts/check.mjs + 161 test suites</text>
<text class="st" x="586" y="223">headless Chromium · about 5,200 assertion call sites</text>
</svg>
</div>
<figcaption>Each chapter is a plain ES module under <code>content/&lt;col&gt;/</code>. <code>scripts/build.mjs</code> resolves the global dependency DAG and writes static JSON shards; the browser imports chapter modules directly with no bundler.</figcaption>
</figure>

Adding a collection takes a folder with a `collection.js` descriptor and one module per chapter. Each item in a chapter exports four things: a `statement`, the `idea` behind it, its `deps` (the items it builds on), and `viz(v)`, the function that draws its simulation. The browser imports those modules directly, with no bundler in between.

The build script checks all 11,541 links for cycles. If following the prerequisites ever takes you back to the idea you started with, the build fails. Once the graph passes that test, the script finds every idea upstream and downstream of each item.

It arranges the chapters on 88 rows to keep crossings to a minimum and picks light and dark colors for each collection. A separate count tracks the 6,890 planned items in the syllabuses.

## 6,684 ideas in one graph

<figure class="fig wide" id="tv-map" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>All 6,684 written ideas and 11,541 dependency edges across 85 collections and 13 fields. <span class="only-hover">Drag and scroll</span><span class="only-touch">Use two fingers</span> on the atlas to pan and zoom. Choose a dot to see what you need to learn first and what you can build on it. Switch to the 13 fields for an overview, or follow the longest chain one step at a time, all 77 of them.</figcaption>
</figure>

Because dependencies cross chapters, books, and fields, one click shows how far an idea travels. <a class="act" href="#tv-map" data-view="atlas" data-node="pma-1.5">An order on a set</a>, Rudin's Definition 1.5, has no prerequisites of its own and 3,286 descendants: nearly half the atlas rests on it. <a class="act" href="#tv-map" data-view="atlas" data-node="ladr-7.29">The real spectral theorem</a> feeds 664 results across mechanics, quantum theory, and statistics.

Step back to whole fields and <a class="act" href="#tv-map" data-view="flows" data-field="math">804 links cross from one field to another</a>, and most of them (514) carry mathematics outward, chiefly into physics, economics, statistics, engineering, and computer science. The <a class="act" href="#tv-map" data-view="chain" data-step="76">longest chain</a> runs 77 steps without a break, from that order on a set, through complex and functional analysis, wave mechanics, and quantum gates, to Grover's search algorithm.

## Thirteen fields, one canvas runtime

<figure class="fig wide" id="tv-workbench" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>Thirteen live simulations—one from each field—mounted directly by <code>assets/js/viz/core.js</code>. Switch fields, drag handles and sliders on the canvas, flip hypotheses, or open the <code>viz(v)</code> source drawer to see the declarative stage calls behind each picture.</figcaption>
</figure>

Every simulation is written against the same 3,531-line runtime and 17 kits for particular domains. Instead of a static diagram, each one exposes the quantity that the theorem or mechanism controls, so you can break an assumption and watch the conclusion fail.

<a class="act" href="#tv-workbench" data-item="pma-4.19" data-seg="2">Break compactness in Rudin 4.19</a> by opening the interval to (0, 1], and the largest $$\delta(p)$$ that works collapses to zero near the missing endpoint: uniform continuity needed that endpoint. <a class="act" href="#tv-workbench" data-item="geog-4.4" data-seg="0">Drag Greenland to the equator</a> and it sheds the area inflation Mercator gives it, $$\sec^2\varphi$$, about 14×. <a class="act" href="#tv-workbench" data-item="tech-2.9" data-seg="1" data-slider="0:126">Take one tooth off the big gear in the Antikythera mechanism's Metonic train</a> and its pointer starts to drift.

The same runtime draws the rest of the atlas, from <a class="act" href="#tv-workbench" data-item="mech-8.22">Kepler orbits</a>, whose velocities trace an exact circle, to <a class="act" href="#tv-workbench" data-item="imaging-3.3">a CT scan rebuilt from its projections</a> and <a class="act" href="#tv-workbench" data-item="soc-1.2">a city tipping into segregation</a>.

## One mathematical spine, many disguises

<figure class="fig wide" id="tv-bridges" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>Eight cross-field bridges (104 steps) and 450 landmark papers (350 BCE – 2023 CE) across the 13 field lanes. Select a bridge, then <span class="only-hover">click</span><span class="only-touch">tap</span> a filled dot to run that step's simulation below the swimlane; hollow dots are steps not bundled here or not yet written.</figcaption>
</figure>

The same mathematics keeps turning up under other names, so the atlas has eight *bridges*: guided walks that follow one idea across fields.

<a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="spectral" data-step="2">The spectral bridge</a> starts with self-adjoint matrices and ends with <a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="spectral" data-step="8">standing waves on a string</a>. <a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="entropy" data-step="2">The entropy bridge</a> goes from Boltzmann's counting of microstates to <a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="entropy" data-step="8">Landauer's bound</a>: erasing one bit of information costs at least $$k_{\mathrm B}T\ln 2$$ of heat. <a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="fixed-points" data-step="1">The fixed-point bridge</a> connects Banach's contraction theorem to <a class="act" href="#tv-bridges" data-mode="bridges" data-bridge="fixed-points" data-step="9">PageRank</a>.

Switch to <a class="act" href="#tv-bridges" data-mode="papers">the 450 landmark papers</a> to see each primary source on a timeline from 350 BCE to 2023, beside the ideas it introduced.

## Checking 6,621 canvases without looking

<figure class="fig wide" id="tv-audit" data-src="{{ '/assets/data/theorems-visualizations-demo.json' | relative_url }}">
<figcaption>Written and planned ideas in each of the 13 fields, and live versions of two numerical audits from the 161 <code>tests/verification-*.test.mjs</code> suites (1,058 tests, about 5,200 assertion call sites).</figcaption>
</figure>

No one can click through 6,621 simulations after every change, so the checks run at two levels.

The first is mechanical. In headless Chromium, `scripts/check.mjs` mounts every item in a test page and confirms each visible canvas actually paints something. It also catches broken TeX escapes and missing live readouts. An optional pass then clicks through every segmented control and toggle and reports any errors. <a class="act" href="#tv-audit" data-case="harness">The coverage view</a> lists those checks beside how much of each field is written.

The second is numerical, and it catches bugs a screenshot never would. In Node, 161 verification suites test the simulations' solvers against independent calculations and published data. In the Fourier CT simulation (`imaging-3.4`), they caught <a class="act" href="#tv-audit" data-case="radon">a reconstruction discarding the imaginary parts at negative <span class="math-inline" data-tex="k_x">kₓ</span>, and a detector sampled too coarsely, below the Nyquist rate</a>. In population genetics (`popgen-4.2`), a suite <a class="act" href="#tv-audit" data-case="popgen">separates the exact selection model, <span class="math-inline" data-tex="\ln(1+s)">ln(1 + s)</span> per generation, from the weak-selection shortcut <span class="math-inline" data-tex="s">s</span></a>, which is only right when <span class="math-inline" data-tex="s">s</span> is small.

I can test whether a canvas draws anything and whether the numbers agree with an independent calculation. To find out whether the drawing helps someone understand the idea, I still need a reader.
