# Figure heights

Figures are drawn by scripts after the text shows. Until then the post layout holds open the space each one will need, so nothing jumps. The heights are in `_data/figure_heights.json` as `[phone, desktop]`.

After changing a figure's size, or adding a post, build the site, serve it, and run:

    node _tools/figure-heights/measure.cjs http://localhost:4100/blogs/ 0 2 > /tmp/a.json
    node _tools/figure-heights/measure.cjs http://localhost:4100/blogs/ 1 2 > /tmp/b.json
    node _tools/figure-heights/merge.cjs /tmp/a.json /tmp/b.json > _data/figure_heights.json

The two halves can run side by side.
