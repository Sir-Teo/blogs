# Checks for "The most a crossroads in an empty field can save"

    node _tools/proof-steiner/check.cjs

Runs `assets/js/proof-steiner-core.js`, the file the figures use, against known lengths, a second method for four towns, and random networks: the fold's ledger equals the length of the roads, fair rolls never cut a town off, and no jar fills faster than 2/√3. These are tests of the code, not proofs.

- `proof-steiner-core.js`: the mathematics, also run as a web worker by the hunt in figure 3.
- `proof-steiner-stage.js`: the canvas, handles, marks and controls every figure shares.
- `proof-steiner.js`: the seven figures and the links in the text. The roof in figure 5 is projected onto a plain canvas.
