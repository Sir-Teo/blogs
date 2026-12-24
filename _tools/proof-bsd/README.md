# Counting points to find solutions

Seven figures for the post on the Birch and Swinnerton-Dyer conjecture. Everything is computed in the browser; there are no data files.

- `assets/js/proof-bsd-core.js`: the mathematics, without drawing. Points modulo primes, the running product and its fitted slope, the faded sum of Corollary 16.1, right triangles and Tunnell's two counts, the chord rule in exact fractions, the function L near its centre, roots modulo primes.
- `assets/js/proof-bsd.js`: the figures.
- `assets/css/proof-bsd.css`: what `quiet.css` doesn't have. See `_tools/quiet-figures.md`.

After a change to the mathematics, run

    node _tools/proof-bsd/test.cjs

It compares the results with values computed separately in Python, with the LMFDB (curves 11a, 37a, 389a, 5077a, 234446a), with the published list of congruent numbers, and with the numbers quoted in the text.

`BASE` and `FRAME` in the core place the solutions in space. `BASE` holds the three generators (-2, 3), (-1, 3), (0, 2). `FRAME` is the Cholesky factor of their matrix of canonical heights, found by repeated doubling, good to about five digits. The heights are half of the LMFDB's.
