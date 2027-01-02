"""Collect the prose of every post published before the zero-to-hero post into one plain text file.

    bundle exec jekyll build && python3 _tools/zero-to-hero/corpus.py

Writes assets/data/zero/blog.txt: one paragraph per line, plain ASCII, no code, no formulas, no Chinese.
"""
import html, re, sys, unicodedata
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site"
OUT = ROOT / "assets/data/zero/blog.txt"
LAST = "2027-01-01"  # the last day that counts
KEEP = {"p", "h1", "h2", "h3", "h4", "li", "figcaption", "summary"}
SKIP = {"script", "style", "pre", "svg", "noscript", "table", "nav", "aside", "button"}
SWAP = {"\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": " - ", "\u2212": "-", "\u2026": "...",
        "\u00d7": "x", "\u00a0": " ", "\u202f": " ", "\u2192": "->", "\u2248": "about ", "\u00b7": ",", "\u2032": "'", "\u2011": "-"}


class Prose(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.on = self.skip = 0
        self.buf, self.out, self.stack = [], [], []

    def handle_starttag(self, tag, attrs):
        if tag in ("br", "img", "input", "meta", "link", "hr", "source", "wbr", "col"): return
        a = dict(attrs)
        self.stack.append((tag, self.skip))
        if tag in SKIP or "math" in (a.get("class") or "") or "data-tex" in a or "only-touch" in (a.get("class") or ""): self.skip += 1
        if tag in KEEP and not self.skip: self.flush(); self.on += 1

    def handle_endtag(self, tag):
        while self.stack:
            t, skip = self.stack.pop()
            if t in KEEP and not self.skip and self.on: self.flush(); self.on -= 1
            self.skip = skip
            if t == tag: break

    def handle_data(self, data):
        if self.on and not self.skip: self.buf.append(data)

    def flush(self):
        t = re.sub(r"\s+", " ", "".join(self.buf)).strip()
        self.buf = []
        if t: self.out.append(t)


def plain(t):
    for a, b in SWAP.items(): t = t.replace(a, b)
    t = unicodedata.normalize("NFKD", t)
    t = "".join(c for c in t if not unicodedata.combining(c))
    return re.sub(r" +", " ", t).strip()


lines, seen = [], set()
for post in sorted((ROOT / "_posts").glob("*.markdown")):
    if post.name[:10] > LAST: continue
    y, m, d = post.name[:10].split("-")
    page = (SITE / y / m / d / (post.stem[11:] + ".html")).read_text()
    title = re.search(r'<h1 class="post-title">(.*?)</h1>', page, re.S).group(1)
    body = page.split('<div class="post-content content">')[1].split('<aside class="series-box"')[0].split('<nav class="paginator')[0]
    p = Prose(); p.feed("<p>" + title + "</p>" + body)
    for t in p.out:
        if "$$" in t or "\\" in t: continue
        t = plain(t)
        if len(t) < 20 or not all(32 <= ord(c) < 127 for c in t) or t in seen: continue
        seen.add(t); lines.append(t)

text = "\n".join(lines) + "\n"
rare = {c for c in set(text) if text.count(c) < 20}
lines = [l for l in lines if not rare & set(l)]
text = "\n".join(lines) + "\n"
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(text)
print(f"{len(lines)} paragraphs, {len(text)} characters, {len(text.split())} words, {len(set(text))} symbols")
print(repr("".join(sorted(set(text)))))
