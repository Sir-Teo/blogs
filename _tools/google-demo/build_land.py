#!/usr/bin/env python3
"""
Write assets/data/google/land.json, the land drawn on the login globe, from the outlines the Apple Photos post publishes.

world_geo.json keeps the countries in two lists, `land` and `visited`. Both are needed: the second one holds the United
States, Canada and China. Small islands are dropped (Hawaii stays) and the outlines thinned to about a quarter degree.
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "assets" / "data"


def decode(ring, scale):
    x = y = 0
    out = []
    for i in range(0, len(ring), 2):
        x, y = x + ring[i], y + ring[i + 1]
        out.append((x / scale, y / scale))
    return out


def area(p):
    return abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2


def thin(p, tol):
    """Douglas-Peucker."""
    keep, todo = {0, len(p) - 1}, [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        (x0, y0), (x1, y1) = p[a], p[b]
        dx, dy = x1 - x0, y1 - y0
        n = (dx * dx + dy * dy) ** 0.5
        far, at = 0, None
        for i in range(a + 1, b):
            x, y = p[i][0] - x0, p[i][1] - y0
            d = abs(x * dy - y * dx) / n if n else (x * x + y * y) ** 0.5
            if d > far:
                far, at = d, i
        if at is not None and far > tol:
            keep.add(at)
            todo += [(a, at), (at, b)]
    return [p[i] for i in sorted(keep)]


def main():
    geo = json.loads((DATA / "photos" / "world_geo.json").read_text())
    rings = []
    for key, least in (("land", 3.6), ("visited", 0.5)):
        for ring in geo[key]:
            p = decode(ring, geo["scale"])
            if area(p) >= least:
                q = thin(p + [p[0]], 0.25)[:-1]
                if len(q) > 2:
                    rings.append([int(v) if v == int(v) else v for x, y in q for v in (round(x, 1), round(y, 1))])
    out = DATA / "google" / "land.json"
    out.write_text(json.dumps(rings, separators=(",", ":")) + "\n")
    print(len(rings), "outlines,", sum(map(len, rings)) // 2, "points,", out.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
