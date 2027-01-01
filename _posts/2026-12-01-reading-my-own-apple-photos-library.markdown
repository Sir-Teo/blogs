---
layout: post
title: "Reading my own Apple Photos library"
summary: "Almost all my originals were in iCloud. What could I learn from the files still on my Mac?"
series: exports
description: >-
  All 25,515 photos in my 527.7 GB iCloud library, embedded with CLIP and mapped
  across 234,273 travel miles, broken camera clocks, and Apple’s hidden AI scores.
image: /assets/social/reading-my-own-apple-photos-library.png
date: 2026-12-01 15:00:00 -0500
tags: [photography, machine-learning, maps, privacy]
excerpt: >-
  I opened the 1.25 GB SQLite catalog inside my Mac’s Apple Photos library and
  embedded all 25,515 photos with CLIP ViT-B/32. 99.998% of the 527.7 GB archive
  lives only in iCloud, yet the local database and thumbnails expose 14 visual
  worlds, 234,273 travel miles, 1,848 time-traveling Sony shots, and 21 hidden
  AI scores.
styles:
  - /assets/css/quiet.css
  - /assets/css/photos.css
scripts:
  - /assets/js/photos.js
---

My photo library holds 527.68 GB of originals in iCloud. On my laptop I could find 0.012 GB of them, in four files. How much could I learn about the rest without downloading a single original?

It turns out the Mac keeps a small preview of every photo. Here are 24 of them, shrunk to 40 pixels across. Half came from my phone and half from a camera. Can you tell which is which?

<figure class="fig wide quiet phg" id="ph-guess" data-src="{{ '/assets/data/photos/guess.json' | relative_url }}" style="--reserve: 440px">
  <div class="phg-body"></div>
  <figcaption>You are playing against each photo’s look-alikes, three of the pictures on my Mac that an image model finds most similar, nearly all from other trips. The model never saw which device took anything. Blocky squares are photos I hid because they may show people or a screen.</figcaption>
</figure>

I had to file privacy requests with [Google]({{ site.baseurl }}{% post_url 2026-11-24-reading-my-own-google-export %}) and [McDonald’s]({{ site.baseurl }}{% post_url 2026-11-25-reading-my-own-mcdonalds-export %}). With Apple Photos I just had to grant Full Disk Access in macOS and open `~/Pictures/Photos Library.photoslibrary`. I made a read-only APFS clone of the 1.25 GB `Photos.sqlite` catalog. It listed 27,716 active personal items (25,515 photos and 2,201 videos). The local `originals/` folder held four files and zero full-length videos.<span data-hunt="camera"></span>

Even with 99.998% of the original bytes off in iCloud, I found 15.53 GB of supporting files on the SSD. I counted 54,654 cached thumbnails, a 5.09 GB Spotlight index, 4.87 million rows of sync history, 1.28 million Vision tags assigned on the device, and 21 hidden quality scores per image.

Those thumbnails were enough. I ran the image model `openai/clip-vit-base-patch32` on Apple Silicon and put all 25,515 photos on one interactive map.

*Updated January 1, 2027.* Since the December 1 snapshot, the library has grown by 531 photos and 9 videos. Idaho and Montana bring the map to 42 states plus D.C. The biggest change was on my Mac. The originals folder went from 1,005 files to just four, yet I could still map every photo from its thumbnail.

Every figure below runs in your browser on small files built from that local clone, with no photo left out. No filenames, UUIDs, `ZPERSON` face names, OCR text, or street addresses ever leave my machine, and what does is coarse: places snap to a 0.25° grid (up to about 17 miles across), dates stop at the month, and photos appear only as 40-pixel thumbnails.

Screenshots, documents, indoor portraits, and photos flagged for faces, people or close-ups are reduced to a 4×4 mosaic, though a detector can miss a small or turned face.

## Cloud versus disk

<figure class="fig wide ph" id="ph-storage" data-ph="storage" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 350px">
  <div class="ph-body"></div>
  <figcaption>Switch from Asset Count to iCloud Bytes and watch the rectangles for 4K video grow. Both views cover the same 27,716 items. Try On Mac to see what stayed on the SSD, then open Hidden Overhead.</figcaption>
</figure>

The archive changes shape completely depending on whether you count items or weigh bytes. Flip from <a class="act" href="#ph-storage" data-do="mode-count">Asset Count</a> to <a class="act" href="#ph-storage" data-do="mode-bytes">iCloud Bytes</a>: videos make up just 7.9% of the library (2,201 clips totaling 23.93 hours), yet they swallow 76.6% of all original storage (404.09 GB). Two iPhone 4K 60fps HEVC presets—907 vertical clips and 680 horizontal clips—eat 62.7% of the half-terabyte vault in fewer than six percent of the tiles.

Select <a class="act" href="#ph-storage" data-do="mode-local">On Mac</a> to expand that thin 0.002% sliver. The local `.photoslibrary` bundle weighs 15.54 GB, yet 99.9% of it is caches and indexes: 8.06 GB in `resources/`, 5.09 GB in `database/search/`, and 1.25 GB in `Photos.sqlite`, leaving just 0.012 GB of actual originals.

Open <a class="act" href="#ph-storage" data-do="toggle-overhead">Hidden Overhead</a> to see three more places the space goes. 1,579 Live Photos carry 6.12 GB of companion video clips, 2,043 assets sit in duplicate groups totaling 6.29 GB, and my local Luminar catalogs hold another 59.5 GB of exported Sony and Canon JPEGs outside Apple Photos, where only 42 RAW files ever entered.

## The embedding space

<figure class="fig wide ph" id="ph-embedding" data-ph="embedding" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 550px">
  <div class="ph-body"></div>
  <figcaption>All 25,515 photos, with similar pictures close together. Drag to turn, <span class="only-hover">scroll</span><span class="only-touch">pinch</span> to fly in, and <span class="only-hover">click</span><span class="only-touch">tap</span> any photo to see its four matches. The first buttons rearrange the same photos, all the way to a 200×128 Photo Wall. CLIP search picks out the ones that fit a description.</figcaption>
</figure>

I gave `openai/clip-vit-base-patch32` all 25,515 thumbnails and nothing else. No EXIF headers, camera models, or timestamps. In 60 seconds on Apple Silicon it turned each picture into a list of 512 numbers. The closer two lists are, the more alike the pictures look to the model.

When I plotted those lists in 3D, a gap split eight years of photos in two. Drag to rotate the map or zoom in to load sharper thumbnails. <a class="act" href="#ph-embedding" data-do="fly-tour">Fly Tour</a> visits six groups of photos in 3D. Pick a frame or try <a class="act" href="#ph-embedding" data-do="random-twin">Random Twin</a>. One line leads to its closest match, usually from the same month, and three lead to look-alikes, nearly always from other trips.

You can rearrange the same pictures on the GPU into a <a class="act" href="#ph-embedding" data-do="mode-sphere">Color Sphere</a>, an eight-loop <a class="act" href="#ph-embedding" data-do="mode-helix">Time Helix</a>, or a <a class="act" href="#ph-embedding" data-do="toggle-mosaic">Photo Wall</a> with no overlaps. Color them by <a class="act" href="#ph-embedding" data-do="lens-time">Time</a> and you’ll see shots taken years apart sitting side by side.

What made that gap? Flip to <a class="act" href="#ph-embedding" data-do="lens-gear">Camera</a>. In CLIP space (reduced to 50 dimensions, measured on a 6,000-photo sample), 95.4% of a dedicated-camera photo’s five nearest visual neighbors are also dedicated-camera frames, and 94.9% of an iPhone photo’s neighbors are other iPhone frames.

Part of that is the outing. Most photos’ closest match was taken in the same month, nearly always with the same kind of camera. Among three look-alikes from other trips, 55% of a camera photo’s matches are still camera photos, against 29% by chance. Going by those three, the <a href="#ph-guess">look-alikes at the top</a> name the right device for 81% of my phone and camera photos. Saying “phone” every time would get 68%.

The west leans toward Sony, Canon, and drone wilderness (deserts, alpine peaks, coastlines), with historic arches in their own pocket near the middle, while the far east holds everyday iPhone life, spreading 21.4% wider in cosine space (`0.308` versus `0.253`).

Switch to <a class="act" href="#ph-embedding" data-do="lens-aes">Aesthetic</a> and the same two sides show up in Apple’s own score for how good a photo looks: <a class="act" href="#ph-embedding" data-do="cluster-overlooks">Scenic Overlooks</a> (`0.603`) and Deserts & Canyons (`0.586`) glow gold in the west, while <a class="act" href="#ph-embedding" data-do="cluster-screenshots">Screenshots & Documents</a> sinks to `0.215` in the east.

Because CLIP shares one space for images and text, every button in the search bar lights up the photos that best match a sentence. Try <a class="act" href="#ph-embedding" data-do="probe-milkyway">Milky Way & Stars</a>, <a class="act" href="#ph-embedding" data-do="probe-desert">Deserts & Canyons</a>, <a class="act" href="#ph-embedding" data-do="probe-basketball">Basketball</a>, or press <a class="act" href="#ph-embedding" data-do="replay">Replay</a> to watch eight years rain down in order.

## Color and time

<figure class="fig wide ph" id="ph-timeline" data-ph="timeline" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 370px">
  <div class="ph-body"></div>
  <figcaption>Top: 96-month stacked camera streamgraph (<span class="only-hover">hover or drag</span><span class="only-touch">tap or drag</span> across any span to sum totals). Bottom: every photo’s thumbnail in one strip, or all of them on a color wheel, with hue as the angle and saturation as the distance from the center. The wheel follows Lev Manovich’s Phototrails.</figcaption>
</figure>

Beneath the 96-month capture stream sits a strip made of all 25,515 thumbnails, in order of time from left to right and of brightness from top to bottom. Jump to <a class="act" href="#ph-timeline" data-do="month-2019-08">August 2019</a> to spot Norway’s glacial slate blues, or <a class="act" href="#ph-timeline" data-do="month-2020-08">August 2020</a> for Western China’s desert ochres.

Switch to the color wheel to compare <a class="act" href="#ph-timeline" data-do="view-wheel-ded">Dedicated Cameras</a> against <a class="act" href="#ph-timeline" data-do="view-wheel-iph">iPhone</a>: full-frame and drone frames bloom further outward in saturation (`0.308` versus `0.255`, 21% more vivid) with richer sky tones, while screenshots collapse into a neutral knot at the center.

Inspecting the tallest crest on the streamgraph uncovered my first broken clock. February 2024 looked like my busiest month ever at 1,873 assets—1,644 from my Sony A7 IV—even though my iPhone spent that entire month in New York. Yet CLIP and Apple Vision placed those 1,644 Sony frames squarely inside `Deserts`, `Alpine Peaks`, and `Wilderness`.

Comparing shutter dates (`ZDATECREATED`) against iCloud import timestamps (`ZADDEDDATE`) solved the puzzle: all 1,644 frames were imported January 6–18, 2024 during my Chile trip, 31 days before their own February 6–15 shutter stamps.

Press <a class="act" href="#ph-timeline" data-do="span-chile-bug">Rewind 1,848 Time-Travel Shots</a> to watch all four +31-day Sony A7 IV batches slide back into their true months, lifting January 2024 Patagonia to 2,166 frames.

## Where I went

<figure class="fig wide ph" id="ph-atlas" data-ph="atlas" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 540px">
  <div class="ph-body"></div>
  <figcaption>All 17,151 geotagged photos and videos, in 8 countries (plus Hong Kong SAR) and 42 US states plus D.C., colored by capture month from 2019 indigo to 2026 rose. <span class="only-hover">Drag</span><span class="only-touch">Drag sideways or with two fingers</span> to pan, <span class="only-hover">scroll</span><span class="only-touch">pinch</span> to zoom, select any year to isolate it, jump to a region, or <span class="only-hover">hover and click</span><span class="only-touch">tap</span> any dot to inspect its thumbnail. Dots are scattered inside 0.25° grid cells, so none marks an exact spot.</figcaption>
</figure>

Linking chronological iPhone camera pins across hops longer than 50 miles traces 234,273 great-circle miles—98.1% of the distance to the Moon—spanning 114.75 degrees of latitude from <a class="act" href="#ph-atlas" data-do="hub-patagonia">Puerto Natales, below Torres del Paine (51.73°S)</a>, to <a class="act" href="#ph-atlas" data-do="hub-norway">Norway’s western fjords (63.02°N)</a>.

All 17,151 geotagged assets are on the map, colored by capture month. Switch to the <a class="act" href="#ph-atlas" data-do="mode-globe">3D Globe</a> to inspect the polar flight arcs on a sphere, or press <a class="act" href="#ph-atlas" data-do="play-trip">Replay 2019–26</a> to watch the itinerary unfold year by year.

Reading the palette from cool to warm traces the whole arc at a glance: <a class="act" href="#ph-atlas" data-do="hub-tanzania">Tanzania</a> and Norway glow indigo in summer 2019, Mohe (53°N in December) and <a class="act" href="#ph-atlas" data-do="hub-tibet">Eastern Tibet</a> thread across China in cyan and teal through 2020–2021, Atacama and Patagonia blaze gold down the spine of Chile in January 2024, and coast-to-coast US road trips brighten from emerald to rose through <a class="act" href="#ph-atlas" data-do="hub-badlands">South Dakota’s Badlands</a>, Sedona, Lake Tahoe, and Canada.

Toggle <a class="act" href="#ph-atlas" data-do="toggle-blindspot">GPS Blind Spot</a> to see what disappears from Apple’s built-in Places map: 38.1% of the library (10,565 assets) carries no coordinates at all, including 98.4% of my dedicated-camera photographs: 7,404 of 7,526 Sony, Canon, Nikon, and drone frames (all but one of the 7,386 non-drone ones).

## Lenses and light

<figure class="fig wide ph" id="ph-optics" data-ph="optics" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 340px">
  <div class="ph-body"></div>
  <figcaption><span class="only-hover">Hover over</span><span class="only-touch">Tap</span> either panel to move the lens and its 9-blade iris. The left shows the angle of view at each 35mm equivalent focal length and how often I used it. The right plots 23,475 exposures by shutter speed and aperture on log₂ scales. Contours show where shots cluster. Diagonals mark equal light levels, from EV +15 (Sunny 16) to EV −3 (Milky Way).</figcaption>
</figure>

Move across the focal comb on the left to watch the ray cone narrow from 114° ultrawide down to 28° portrait glass. iPhone shots cluster at a few fixed focal lengths, especially <a class="act" href="#ph-optics" data-do="focal-24">24 mm</a> (6,278 frames, mostly from the iPhone 15 Pro Max’s main lens, which took 8,417 photos across all crops) and 26 mm (3,607 frames).

My Sony and Canon photos spread across `FE 24–70mm f/2.8 GM` (4,793), `FE 35mm f/1.4 GM` (546), and Canon L glass, clustering at <a class="act" href="#ph-optics" data-do="focal-70">70 mm</a> and <a class="act" href="#ph-optics" data-do="focal-85">85 mm</a> where phones barely register.

The plot on the right separates phone optics from mechanical lenses in one glance. Filter to <a class="act" href="#ph-optics" data-do="exp-iphone15">iPhone 15 Pro Max</a> and the entire cloud collapses onto four razor-thin horizontal stripes locked at `f/1.78`, `f/1.9` (the selfie camera), `f/2.2`, and `f/2.8`.

Switch to <a class="act" href="#ph-optics" data-do="exp-sony">Sony Mirrorless</a> or <a class="act" href="#ph-optics" data-do="exp-canon">Canon DSLR</a> and it opens across `f/1.4` to `f/16` along the daylight ridge. Filter to <a class="act" href="#ph-optics" data-do="exp-astro">Long Exposures (≥1s)</a> and 471 frames light up, 232 of them from dedicated cameras and 163 of them ten seconds or longer, with the Milky Way frames near the `EV −3` line.

Import latency splits just as cleanly: iPhone shots hit iCloud in a median of 0.3 seconds, whereas Sony frames arrive 6.7 hours later (with nearly a third landing more than 30 days after capture) through Imaging Edge and AirDrop.

## Broken clocks

<figure class="fig wide ph" id="ph-clocks" data-ph="clocks" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 380px">
  <div class="ph-body"></div>
  <figcaption>All 25,515 photos plotted by month and local wall-clock hour over annual sunrise and sunset curves. Dots are spread at random inside each month, because the exact day is not published. Toggle long exposures or midnight screenshots, open the 3 Timezone Bugs tab to animate the clock fix, or switch to Solar Elevation to plot all 15,277 geotagged photos against true sun altitude.</figcaption>
</figure>

Plotting all 25,515 timestamps over annual sunrise and sunset curves separates normal waking hours from forgotten camera menus immediately. iPhone frames hug the bright daylight belly (peaking at 3 pm, with just 4.2% between midnight and 5 am), screenshots drift late into the night (peaking at 11 pm, right alongside my [Duolingo streak]({{ site.baseurl }}{% post_url 2026-11-09-reading-my-own-duolingo-export %})), and <a class="act" href="#ph-clocks" data-do="view-astro">≥1s long exposures</a> gather mostly after dark, with a daytime cluster of tripod shots and frames whose clocks were wrong.

Yet <a class="act" href="#ph-clocks" data-do="toggle-drift">360 crimson flares</a> cut straight through the 0–5 am darkness: dedicated-camera shots taken at `ISO ≤ 200` and shutter `≤ 1/250s`—blinding afternoon sun stamped at 2 am. Open <a class="act" href="#ph-clocks" data-do="case-fall2023">Sep–Oct 2023 (+12h)</a> and <a class="act" href="#ph-clocks" data-do="case-aug2020">Aug 2020 (−15h)</a> and click Apply Clock Fix to watch forgotten trans-Pacific Sony clocks slide back onto daylight.

A third bug came from Apple itself: in <a class="act" href="#ph-clocks" data-do="case-tibet2021">Mar 2021 Eastern Tibet</a>, 62 DJI Mavic Air 2 drone frames shot inside Yunnan and Tibet (UTC+8) snapped across Apple’s border polygon into `Asia/Kolkata` (UTC+5:30), shifting every timestamp backward by two and a half hours.

Switch to <a class="act" href="#ph-clocks" data-do="view-solar">Solar Elevation</a> to compute true sun altitude from GPS and UTC across 15,277 geotagged photos. Apple’s aesthetic model traces a textbook photography light curve: `0.373` at night (`<−12°`), climbing through Blue Hour (`0.460`) and Golden Hour (`0.484`) to peak at Low Sun 6–20° (`0.489`), before dipping to `0.472` under harsh midday glare.

## What Apple sees

<figure class="fig wide ph" id="ph-vision" data-ph="vision" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 390px">
  <div class="ph-body"></div>
  <figcaption>The Vision tags that lean furthest toward one kind of device. Left means more common in camera photos, right means more common in iPhone photos, and a bigger circle means more photos. Switch to All 289 Tags to see every tag with enough photos, or open Faces, OCR & Stickers, where each square is 1% of the library.</figcaption>
</figure>

Decoding Apple’s on-device `PFSceneTaxonomy` across 1,278,320 rows confirms what CLIP found in the pixels. Pulling hard toward the left pole are dedicated-camera worlds: <a class="act" href="#ph-vision" data-do="tag-milkyway">161.5× more Milky Way</a> (152 versus 1; rates per photo, with one added to each count so near-zero tags do not explode), 116.8× more `Constellation`, 39.1× more `Erg` (dune seas), 16.2× more `Medieval Architecture`, and 7.5× more `Mountain`.

The iPhone pole on the right holds everyday errands and notes: <a class="act" href="#ph-vision" data-do="tag-selfie">68.4× more Selfies</a> (432 versus 2), 66.8× more `Airline`, <a class="act" href="#ph-vision" data-do="tag-basketball">51.6× more Basketball</a>, 36.6× more `Document`, 33.8× more `Handwriting`, and 26.4× more `Lunch`.

Open <a class="act" href="#ph-vision" data-do="view-census">Faces, Pets, OCR & Stickers</a> for the 100-cell census waffle. This is a remarkably quiet library: 75.9% of all photos (19,368 frames) contain zero human faces. Across the 24,999 face detections Apple did log—alongside 88 dogs and 51 cats—people smile in 15.3% of detected faces and blink in 5.8%. Live Text extracted readable text from 6,563 assets (23.7%), and Apple marked 12,193 (44.0%) as liftable stickers.

## Hidden AI scores

<figure class="fig wide ph" id="ph-ai" data-ph="ai" data-src="{{ '/assets/data/photos/overview.json' | relative_url }}" style="--reserve: 370px">
  <div class="ph-body"></div>
  <figcaption>View 1: how Apple’s aesthetic score is spread for each device, and seven of Apple’s scores against the iPhone 15 Pro Max (dashed). View 2: how often I share and edit photos at each score, and CLIP’s score against Apple’s (r = 0.64). View 3: three of Apple’s scores as a 3D cloud of all 25,515 photos you can drag.</figcaption>
</figure>

Inside `ZCOMPUTEDASSETATTRIBUTES`, Apple grades every frame across 21 visual sub-models without showing a single number in the app.

Select <a class="act" href="#ph-ai" data-do="ai-sony">Sony Mirrorless</a> on the left: the average scores of Nikon (`0.633`), Sony (`0.581`), DJI drones (`0.579`, top wallpaper score `0.597`), and Canon (`0.576`, triple Sony’s bokeh score) all sit well right of my three main iPhones (`iPhone 15 Pro Max` averages `0.457`, with negative composition, lighting, and bokeh), while screenshots pile against `0.092`.

Switch to <a class="act" href="#ph-ai" data-do="ai-crossing">Curves & CLIP r=0.64</a>. As Apple’s score rises, two of my habits cross: my share rate triples (from 12.1% in `0.2–0.3` to 36.8% in `0.8–0.9`, and 100% for the three photos `≥0.90`, shared 7 to 9 times each), while my in-app edit rate falls sevenfold (from 7.3% down to 1.0%).

Right beside it is a score I made from CLIP and four sentences, two describing a good photo and two a bad one. It tracks Apple’s own at Pearson r = 0.636 (Spearman ρ = 0.621) across all 25,515 photos. Meanwhile 68.6% of the archive (19,020 assets) has `ZVIEWCOUNT = 0`, never opened once in Photos.

Open the <a class="act" href="#ph-ai" data-do="ai-cliff">3D Iconic = −1 Cliff</a> to see where Apple’s curation breaks down. Because `ZICONICSCORE` requires GPS coordinates to match known landmarks, none of my 7,404 GPS-less dedicated-camera frames receives a score: every one of them falls flat onto the crimson `Iconic = −1.0` wall. <a class="act" href="#ph-ai" data-do="ai-top3">All three ≥0.90 masterpieces</a> (one Canon frame and two edited exports with no GPS) land there too, while 10,812 geotagged iPhone frames float above them.

Rotate to the <a class="act" href="#ph-ai" data-do="ai-favorites">four Favorites</a> I have ever tapped in eight years (all four on the same day in June 2026, on my iPhone). Apple scored them a modest `0.352` to `0.440` aesthetically, then overrode its own model and pinned all four onto the `Curation = 0.75` shelf to honor the heart button.

I opened `Photos.sqlite` to see what was left on my Mac after it sent half a terabyte of 4K videos and full-frame landscapes to iCloud. That 15.54 GB library had enough previews to build a 25,515-photo CLIP map. When I checked a sample, about 95% of the nearest matches came from the same kind of camera as the original.

The files also gave away my forgotten clock settings and Apple’s fondness for a low sun. I’d never even opened two-thirds of the library in Photos.

## Full data & appendix

<section class="ph-appendix" id="ph-appendix"></section>

<details class="ph-methods" markdown="1">
<summary>Data, CLIP & WebGL2 pipeline, privacy firewall, and methods</summary>

The source is a read-only APFS clone of `~/Pictures/Photos Library.photoslibrary/database/Photos.sqlite` (1.25 GB, snapshot January 1, 2027) paired with macOS’s `PFSceneTaxonomyData_99.bz2` / `scenetaxonomy.loctable`, local `.photoslibrary` disk measurements, read-only SQLite counts from `Luminar AI`, `Luminar Neo`, and `Luminar 4` catalogs, and local cached derivative JPEGs (`resources/derivatives/*_1_105_c.jpeg`).

`_tools/photos-demo/run_embeddings.py` embeds all `25,515` active personal photos locally on Apple Silicon MPS using `openai/clip-vit-base-patch32` (512-d L2-normalized vectors), reduces to 50 PCA dimensions (63.9% variance), runs MiniBatchKMeans (`k = 14`) in 512-d space, projects to 2D via Barnes-Hut t-SNE (`perplexity = 42`), computes 8 zero-shot CLIP text cosine probes and a CLIP aesthetic axis (two good-photo sentences minus two bad-photo ones), and evaluates 5-NN visual purity in 50-d PCA cosine space (`95.4%` dedicated, `94.9%` iPhone).

`_tools/photos-demo/build_tiles.py` sorts all `25,515` photos along a 2D Morton Z-order curve of their t-SNE coordinates, computes a zero-overlap `200×128` KD-partition mosaic grid in 0.10 seconds, and encodes two WebP texture tiers: Tier 0 (`4` sheets of `128×64` `16×16` sprites, `0.74 MB` total, streamed into one WebGL2 `TEXTURE_2D_ARRAY` for a single-draw-call overview) and Tier 1 (`25` spatial Morton tiles of `32×32` `40×40` sprites, `3.53 MB` total, lazy-loaded into a 16-slot WebGL2 LRU cache only when zooming or inspecting a photo). Because Morton indices map by pure bit-shifts (`sheet = i >> 13`, `tile = i >> 10`), zero lookup-table bytes are needed in the shader. Screenshots, the Screenshots & Documents and Indoor Gatherings, Close-Ups & Selfies clusters, and any other photo flagged by face detection or people, portrait, crowd or close-up tags (`16,148` in all) are stored as a `4×4` mosaic in both tiers.

`_tools/photos-demo/build_data.py` enforces a metadata privacy firewall before writing [`overview.json`]({{ '/assets/data/photos/overview.json' | relative_url }}) (`209 KB`), [`atlas25k.bin`]({{ '/assets/data/photos/atlas25k.bin' | relative_url }}) (`847.2 KB`, `34 bytes` × `25,515` photos), [`latent3d.bin`]({{ '/assets/data/photos/latent3d.bin' | relative_url }}) (`299.0 KB`, `12 bytes` × `25,515` photos encoding orthogonal 3D CLIP depth and four matches in 512 dimensions, computed by `_tools/photos-demo/build_latent3d.py`), and [`geo16k.bin`]({{ '/assets/data/photos/geo16k.bin' | relative_url }}) (`234.5 KB`, `14 bytes` × `17,151` geotagged assets snapped to the centre of a 0.25° cell, with capture month and hub index), paired with a static Natural Earth 1:50m + US states vector basemap ([`world_geo.json`]({{ '/assets/data/photos/world_geo.json' | relative_url }}), `127 KB`, built by `_tools/photos-demo/build_world_geo.py`): `ZPERSON` names, album/memory personal titles, asset descriptions, OCR text blobs, raw filenames, UUIDs, and street addresses never enter git. All Greater Boston suburbs, NYC/NJ, Philadelphia, Santa Barbara, Los Angeles, SF Bay Area, and Guangdong labels in the hub summary tables are folded into coarse metro hubs. Dates in every file stop at the month, record order inside a month is shuffled, the day-of-year used to place a dot is random within its month, and the travel legs round distances to 10 miles and snap endpoints outside a hub to the same 0.25° grid.

*Active personal scope* filters `ZTRASHEDSTATE = 0` and `ZBUNDLESCOPE = 0` (`27,716` assets: `25,515` photos and `2,201` videos), excluding `1,385` Shared Album assets, `67` Messages/Syndication items, `401` items in other scopes, and `17` trashed items (`29,586` total rows). Storage uses decimal gigabytes (`10⁹` bytes). *Great-circle miles* (`234,273 mi`) sum chronological iPhone camera GPS legs `>50 mi` from 2019–2026 after filtering 11 impossible jumps `>650 mph`. *Vision tag ratios* compare the share of dedicated-camera and iPhone photos carrying a tag, with one added to each count. Every metric, tile manifest, and privacy assertion is checked by `_tools/photos-demo/verify.py`, and the eight figures drawn from these files plus the expandable appendix tables are verified in headless Chrome across desktop and mobile viewports.

</details>
