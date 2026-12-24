# Eight smaller copies cover any solid without dents

The figures of `covering-any-solid-with-eight-smaller-copies` compute everything in the page.

- `assets/js/proof-hadwiger-math.js`: hulls, the ruler Delta, rims, arcs, lamps, John's position. No page code.
- `assets/js/proof-hadwiger.js`: the seven figures, drawn on plain 2D canvases, and the links that drive them. Blue is what is still bare or dark, orange is over the limit.

    node _tools/proof-hadwiger/check.mjs

checks the maths against known values: average rims, mean widths, the fewest lamps for ten solids, that the eight lamps of the proof light corners and random points for every tested aim with a rim under 12, that six arcs fail on the cube, the covers of the rounded square, that every lamp direction is finite, that `coverSize` never leaves a point bare, and the exact test for the ball.
