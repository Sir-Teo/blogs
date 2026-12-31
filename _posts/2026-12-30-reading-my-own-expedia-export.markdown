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
  - /assets/js/expedia.js
---

In 2025, every flight itinerary on my Expedia map started in Philadelphia. In 2026, they all started in Boston. Press play and watch the center of the map move up the coast.

<figure class="fig wide ex" id="ex-map" data-no-zh data-src="{{ '/assets/data/expedia/routes.json' | relative_url }}">
<figcaption>Drag to rotate, tap the little globe to pull back, or scrub through the bookings. Lines join ticketed airports. Gold dots show stops on the ground. Each tick is one itinerary.</figcaption>
</figure>

In January 2024 my tickets get me to <a class="act" href="#ex-map" data-airport="FTE">El Calafate, Argentina</a>. The next flight leaves from <a class="act" href="#ex-map" data-airport="SCL">Santiago, Chile</a>. Expedia has no record of the miles in between, so I left them blank.

## The other distance

I drew the arcs again, this time from the day I booked to the day the reservation started. The median stretched from 6 days in 2023 to 50 in 2026.

<figure class="fig wide ex" id="ex-arcs" data-no-zh data-src="{{ '/assets/data/expedia/planning.json' | relative_url }}">
<figcaption>Drag the line to 90 days. The three long arcs in 2023 are the January flights to Buenos Aires, El Calafate and Newark. Two reach the line.</figcaption>
</figure>

<details class="ex-methods" markdown="1">
<summary>What made it onto the map</summary>

I matched my Expedia export to booking emails. Of 73 itinerary numbers, I left out 10 cancellations, one trip still underway and one I couldn’t locate. The map shows booked legs, including connections, by starting month. It can’t verify every boarding. For Toronto I used the revised ticket to Los Angeles. I grouped nearby stops at their city or airport.

The second figure counts all itineraries booked from 2023 onward, including changed plans. I used each itinerary’s earliest listed start. The last booking in the table was October 27, 2026.

Map data from [Natural Earth](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/), [US Atlas](https://github.com/topojson/us-atlas), [OurAirports](https://ourairports.com/data/) and [GeoNames](https://www.geonames.org/export/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), coordinates rounded).

</details>
