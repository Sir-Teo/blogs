# How long can you avoid a sunflower?

The figures compute everything in the page. The mathematics is in `assets/js/proof-sunflower-core.js`, the seven figures in `assets/js/proof-sunflower.js`, and the shared look in `assets/css/quiet.css`.

Check the mathematics with

    node _tools/proof-sunflower/test.cjs

It searches all collections of words for the maximum of nine, runs the 1960 machine on 400 random collections of 49 sets, compares the exact chance of the random colouring with a simulation and half the hull's perimeter with the average shadow, checks the edge of the window for the layout of the teams, and repeats the counts quoted in the post.
