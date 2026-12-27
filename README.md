# Teo's blog

Things I build, explained with figures you can play with.

The site is built with Jekyll using its own small layouts (no theme) and is
published under the `/blogs` path on GitHub Pages.

## Local development

```sh
bundle install
bundle exec jekyll serve
```

Posts go in `_posts/` as `YYYY-MM-DD-title.markdown`. The generated `_site/`
directory is ignored.

## Design

One column, light only: editorial serif prose, sans-serif interface text, and one
accent reserved for data, interactive affordances, and figures. All fonts are
served from `assets/fonts/`, with their licences. The design lives in three
places:

- `_layouts/` (`default`, `home`, `post`, `page`): page structure. Post headers
  show date, figure count, reading time, and any `links:` from front matter.
  Index rows show date, title, series part, figure count, reading time, and
  a small drawing from the post.
- `assets/css/main.css`: every colour token (including `--accent`, `--amber`,
  `--good`, `--bad`), typography, figures, unified methods disclosures, and the
  shared figure controls (`.fig-controls`, `.tabs` for switching views, `.pills`
  for filters and presets, `.btn`, `.check`, range inputs).
- `assets/js/site.js`: auto-hiding header, phone menu, heading anchors, contents
  rail on wide screens and collapsible contents on narrow screens, a button back
  to the sentence after an in-text link jumps to a figure, and copy buttons on
  code blocks.

### Front matter

- `description:` is the search result and link preview text. Put the result
  first and stay near 150 characters.
- `summary:` is optional: one plain line of at most 90 characters, shown under
  the title on the home page. Use it when the title doesn't name the subject.
- `tags:` are extra words a reader might search for. They are not shown.
- `math: true` loads KaTeX when only a script writes the equations.

### Figures

Write a figure as `<figure class="fig">` with a `<figcaption>`; captions are
numbered automatically ("Figure 1:"). Add `wide` to let it extend 80px past
the text column on large screens. Interactive figures mount their content
above the caption from a post-specific script:

```yaml
links:
  - title: Live app
    url: https://example.com
styles:
  - /assets/css/my-post.css
scripts:
  - /assets/js/my-post.js
```

Data a figure needs goes in `assets/data/`. `site.js` gives post scripts two
helpers: `whenNear(fig, fn)` runs `fn` once the figure is within 800px of the
viewport, for heavy downloads, and `figureFailed(fig)` puts a message and a
reload button in a figure whose data did not arrive.

Wrap a wide opening diagram so that it stays readable on a phone and scrolls
sideways:

```html
<div class="arch-scroll" tabindex="0" role="region" aria-label="Architecture diagram, scrolls sideways">
  <svg class="arch" viewBox="0 0 680 320">...</svg>
</div>
```

Figures work with touch and a keyboard as well as a mouse:

- Use `touch-action: pan-y` so a vertical swipe still scrolls the page, and
  `none` only in full screen.
- A page-wide key handler ignores modifier keys and focused controls.
- Where the action differs, write
  `<span class="only-hover">Hover</span><span class="only-touch">Tap</span>`.

### Mathematics

Every post with math uses the same locally bundled KaTeX runtime, fonts, and
`assets/css/math.css`. The layout loads them only when the page contains math. See the official
[auto-render](https://katex.org/docs/autorender) and
[rendering options](https://katex.org/docs/options) documentation.

Write inline math with paired double dollars in a paragraph or a figure caption:

```text
The fitted total is $$\widehat M = N/F(\hat\theta)$$.
```

For a display equation, put `$$` on separate lines with blank lines around
the block. Use `aligned` for long derivations so they read well on a phone.
Do not simulate equations with Unicode hats or nested HTML superscripts.
Use `\operatorname{Var}`, `\log`, `\mathrm{...}` and ordinary TeX subscripts
consistently. Plain currency is left untouched: single dollar signs are
not treated as math delimiters.

For dynamic HTML or text inside an HTML link, use
`<span class="math-inline" data-tex="...">readable fallback</span>` or
`<div class="math-display" data-tex="...">readable fallback</div>`.
`BlogMath.render(element)` is available for explicit rendering; inserted
math is also detected automatically. Code blocks and SVG chart labels
are left alone. Rendered math includes a MathML representation for assistive
technology, inherits the text colour, and scrolls within its own block
when a long expression cannot fit.

### Search

The home page filters posts by series and searches titles, descriptions, series
names, tags, and full article text. Use the Search link in the header from any
page, or press `/` outside a form field. Search ignores case and accents, accepts
punctuation between keywords, and matches every keyword in a query at the start
of a word. Matches in the title come first, then descriptions, series names and
tags, then article text.
Matching words are highlighted; matches in the article body show a short passage
for context. Clear the field or press Escape to show all posts again. Queries
and series filters are saved in `?q=` and `?series=` so results can be
bookmarked or shared.

Jekyll generates `search.json` from published posts at build time; the browser
loads it only when someone searches. If it cannot load, titles and opening
paragraphs can still be searched. No search service, API key, or extra dependency is needed.

## Writing

The house style, distilled from the technical blogs that do this best: Bartosz
Ciechanowski and Red Blob Games for interactive explanation, Julia Evans and
Sam Rose for plain language, Phil Eaton on what makes a technical blog worth
trusting, Bret Victor and Nicky Case on explorable explanations, and Distill on
interactive articles. `Reading my own Duolingo export` is the reference post.

1. **Open with the problem, a question, or the surprising result.** Not a
   definition, and never a legal disclaimer: those go in a closing
   `<p class="credit">`.
2. **Write as yourself.** "I" for what you built and decided, "you" for the
   reader, "we" only when walking the reader through a build together.
3. **Tell what broke.** Symptom, how you noticed, cause, fix, the number.
   Talking about the problems with something you built is what earns trust.
   Don't tease a story you won't finish.
4. **One number per claim.** Pick the number that proves the point; put the rest
   in captions or the methods box. Plain numbers are not code: no backticks.
5. **Every figure gets a sentence that says what to try and what to look for.**
   Interactivity should carry the argument, not decorate it. One or two
   `class="act"` links per paragraph, each tied to a claim; if a sentence has
   more links than verbs, split it.
6. **Define a term the first time it appears, or cut it.** Methods vocabulary
   (estimators, projections, test statistics) belongs in a `<details>` methods
   box at the end.
7. **Short sentences, few em-dashes, no intensifiers.** Cut "exact same",
   "silently", "quietly", "directly", "straight out of". If a word isn't pulling
   its weight, delete it.
8. **End the post.** A closing paragraph on what it adds up to, what surprised
   you, or what is still unsolved. No takeaway lists.
9. **Link the neighbours.** Add `series: <key>` (see `_data/series.yml`) and
   link related posts in the prose where a reader would want them.
10. **Check every claim against data before publishing,** including the ones
    that make the argument stronger. A threshold chosen so only one point can
    clear it proves nothing.

### Series

A post joins a series with `series: <key>` in its front matter, using a key
from `_data/series.yml`. The post header then shows the series name (unless the
post sets its own `kicker`), and the end of the post lists every part, oldest
first. `label` is the short name on the home page's filter buttons.

### Feed

`feed.xml` holds the 50 newest posts in full. Posts with scripts start with a
line that links to the site, because feed readers cannot run the figures.

### Post drawings

Both languages use the English post slug to look up a drawing in
`_includes/post-thumb.html`. Add a `when` branch for each new post. A post
without its own drawing gets the default curve. Article headers repeat the
index drawing, except on neutral posts and screens narrower than 360 px.

Pick one detail a reader will recognise in the article. Draw it in a
`104 × 68` viewBox and check it at 64 px wide on a phone. Use the
`thumb-*` classes in `assets/css/main.css` and prefix any SVG IDs with
something unique to the post. On the index, the drawing sits inside the
post link and is hidden from screen readers, so keep the title meaningful
on its own. Write a short `summary` in each language for the line below
the title.

The complete drawing should be visible at rest. Use `thumb-halo` to highlight
a detail on hover or keyboard focus. For a path that tells a story in order,
add `thumb-trace` and `pathLength="1"` to replay it once. Readers can switch
off the index drawings with **Show figures**.

### Social cards

Each post has a 1200×630 preview image in `assets/social/`, used by link
previews on social sites and chat apps. `home.png` serves the home and About
pages. The renderer uses the same SVGs as the index with a warmer palette.
To refresh a card after changing a drawing or title, name the posts to render
or leave the names off to render every card.

```sh
bundle exec jekyll build
node _tools/social-cards/render.cjs reading-my-own-duolingo-export home
```

A post without a drawing keeps the image already in `assets/social/`.
