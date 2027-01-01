---
layout: post
title: "Five years of trips on one globe"
series: exports
summary: "Play back 61 Expedia itineraries, from a rental in Inglewood to a flight to Nashville."
description: >-
  Replay 35 flight legs and five years of Expedia bookings on a globe. Watch my starting point shift from Philadelphia to Boston.
tags: [Expedia, travel, flights, map, globe, privacy export, personal data]
date: 2026-12-30 12:00:00 -0500
image: /assets/social/reading-my-own-expedia-export.png
excerpt: >-
  In 2025 every outbound flight in my Expedia export left from Philadelphia. In 2026 they all left from Boston. I put the routes on a globe.
styles:
  - /assets/css/expedia.css
scripts:
  - /assets/js/expedia-map.js
---

In <a class="act" href="#ex-map" data-year="25">2025</a>, every flight itinerary on my Expedia map started in Philadelphia. In <a class="act" href="#ex-map" data-year="26">2026</a>, they all started in Boston. Press play and watch the center of the map move up the coast.

<figure class="fig wide ex" id="ex-map" data-no-zh data-src="{{ '/assets/data/expedia/routes.json' | relative_url }}">
<figcaption>Pick a year, drag to rotate, tap the little globe to pull back, or scrub through the bookings. Lines join ticketed airports. Gold dots show stops on the ground. Each tick is one itinerary.</figcaption>
</figure>

In January 2024 my tickets get me to <a class="act" href="#ex-map" data-airport="FTE">El Calafate, Argentina</a>. The next flight leaves from <a class="act" href="#ex-map" data-airport="SCL">Santiago, Chile</a>. Expedia has no record of the miles in between, so I left them blank.

Most of the bookings never leave the ground. Only 15 of the 61 include a flight. Ten are cars I picked up in Philadelphia. The map can show you the rental counter. It can't show you where I drove.

<details class="ex-methods" markdown="1">
<summary>What made it onto the map</summary>

I matched my Expedia export to booking emails. Of 73 itinerary numbers, I left out 10 cancellations, one trip still underway and one I couldn’t locate. The map shows booked legs, including connections, by starting month. It can’t verify every boarding. For Toronto I used the revised ticket to Los Angeles. I grouped nearby stops at their city or airport.

Map data from [Natural Earth](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/), [US Atlas](https://github.com/topojson/us-atlas), [OurAirports](https://ourairports.com/data/) and [GeoNames](https://www.geonames.org/export/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), coordinates rounded).

</details>
