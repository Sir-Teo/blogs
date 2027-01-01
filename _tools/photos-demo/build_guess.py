#!/usr/bin/env python3
"""
Cut the small sprite sheet behind "Phone or camera?" out of the files the page already publishes.

Reads atlas25k.bin, latent3d.bin and the 40 px tiles, and writes guess.webp (one row per photo: the photo, then its
three matches from other trips, 40 px each) and guess.json (what took each of them: 0 phone, 1 camera, 2 neither).
Nothing private is read. PICKS are Morton indices, so choose them again after the tiles are rebuilt.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

DATA = Path(__file__).resolve().parents[2] / "assets" / "data" / "photos"
SIZE, COLS, PER_TILE = 40, 32, 1024
# Half from each kind. None shows a person. First two: a phone photo and a camera photo that fool the matches.
PICKS = [14384, 11361, 6788, 577, 2311, 19919, 13584, 2378, 8077, 7855, 17692, 6222,
         16066, 5185, 16254, 8288, 238, 1084, 15944, 14001, 13342, 5937, 7875, 11509]


def main():
    atlas = np.frombuffer((DATA / "atlas25k.bin").read_bytes(), np.uint8).reshape(-1, 34)
    latent = np.frombuffer((DATA / "latent3d.bin").read_bytes(), np.uint8).reshape(-1, 12)
    gear = atlas[:, 14] & 15
    kind = np.select([gear == 0, (gear >= 1) & (gear <= 3)], [0, 1], 2)
    near = latent[:, 2:10].copy().view("<u2").reshape(-1, 4)[:, 1:]

    tiles = {}

    def sprite(i):
        t, k = divmod(int(i), PER_TILE)
        if t not in tiles:
            tiles[t] = Image.open(DATA / "tiles" / f"t1_{t:02d}.webp").convert("RGB")
        y, x = divmod(k, COLS)
        return tiles[t].crop((x * SIZE, y * SIZE, (x + 1) * SIZE, (y + 1) * SIZE))

    sheet = Image.new("RGB", (4 * SIZE, len(PICKS) * SIZE))
    rows = []
    for r, i in enumerate(PICKS):
        ids = [i, *near[i]]
        for c, j in enumerate(ids):
            sheet.paste(sprite(j), (c * SIZE, r * SIZE))
        rows.append([int(kind[j]) for j in ids])
    sheet.save(DATA / "guess.webp", quality=92, method=6)

    taken = kind < 2
    phone, camera = (kind[near] == 0).sum(1), (kind[near] == 1).sum(1)
    right = np.where(kind == 1, camera > phone, phone > camera)
    out = {
        "rows": rows,
        "all": int(taken.sum()),
        "right_pct": round(float(right[taken].mean() * 100), 1),
        "phone_pct": round(float((kind[taken] == 0).mean() * 100), 1),
    }
    (DATA / "guess.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(out, (DATA / "guess.webp").stat().st_size, "bytes")
    # The share of a photo's matches from other trips that the same kind of device took, and the share of all photos.
    for k, name in ((1, "camera"), (0, "phone")):
        print(name, round(float((kind[near[kind == k]] == k).mean() * 100), 1), "by chance", round(float((kind == k).mean() * 100), 1))


if __name__ == "__main__":
    main()
