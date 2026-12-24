# Checks for "A machine that leaves nothing in place"

    node _tools/proof-isp/check.cjs

runs the arithmetic of the post's figures (`assets/js/proof-isp-core.js`, no browser needed) and compares it with

- the definitions: the kept lines and ovals of figure 1 really are kept, and the thirty-dot machine of figure 4 is one chain with weights 1, 1, 1/34 whose change from ten idle copies has norm 1/2;
- an independent numpy build of the same matrices, for the leftover noise of figure 5;
- the sizes in Badea's exposition (hexagonmath.org/abs/2612.00458) and the quarter from Chebyshev's inequality in figure 6.

`proof-isp.js` holds the words and the six drawings, all plain SVG.
