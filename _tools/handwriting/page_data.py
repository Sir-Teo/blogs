"""Write strokes.json and readers.json for the handwriting figures.

    python3 _tools/handwriting/page_data.py HANZI_WRITER_DATA_DIR CHARS_JSON COMMON_JSON
HANZI_WRITER_DATA_DIR is the unpacked npm package hanzi-writer-data 2.0.1 (Arphic Public License). CHARS_JSON is the
list of characters in the order the readers use. COMMON_JSON maps a character to log10 of its count in jieba's word list
(MIT; traditional forms through OpenCC, Apache 2.0).
"""
import json
import math
import pathlib
import sys

TRACE = list("永我你好家龍猫")
WHY = list("己土未大日")
HANDS = list("我永學馬飞")
OUT = pathlib.Path(__file__).resolve().parents[2] / "assets/data/handwriting"


def even(points, step=35):
    """The middle line of a stroke at even steps, y pointing down."""
    d = [0]
    for (a, b), (c, e) in zip(points, points[1:]):
        d.append(d[-1] + math.hypot(c - a, e - b))
    n = max(3, int(d[-1] / step))
    out = []
    for i in range(n):
        t = d[-1] * i / (n - 1)
        k = next((j for j in range(1, len(d)) if d[j] >= t - 1e-9), len(d) - 1)
        f = (t - d[k - 1]) / max(d[k] - d[k - 1], 1e-9)
        x, y = (points[k - 1][m] + f * (points[k][m] - points[k - 1][m]) for m in (0, 1))
        out += [x, 900 - y]
    return out


def main(src, chars, common):
    strokes = {}
    for c in dict.fromkeys(TRACE + WHY + HANDS):
        lines = [even(s) for s in json.loads((pathlib.Path(src) / f"{c}.json").read_text())["medians"]]
        xs = [v for q in lines for v in q[::2]]
        ys = [v for q in lines for v in q[1::2]]
        size = max(max(xs) - min(xs), max(ys) - min(ys))
        cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
        strokes[c] = [[round(((v - (cy if i % 2 else cx)) / size * .78 + .5) * 1000) for i, v in enumerate(q)] for q in lines]
    (OUT / "strokes.json").write_text(json.dumps(strokes, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    chars = json.loads(pathlib.Path(chars).read_text())
    common = json.loads(pathlib.Path(common).read_text())
    info = dict(chars=chars, common="".join(chr(48 + round(10 * common.get(c, 0))) for c in chars),
                rules=RULES, picture=PICTURE, lean=LEAN, trace=TRACE, why=WHY, hands=HANDS)
    (OUT / "readers.json").write_text(json.dumps(info, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


RULES, PICTURE, LEAN = .07, .4, .2   # how much the rules and the picture network count, and the lean towards common characters
if __name__ == "__main__":
    main(*sys.argv[1:])
