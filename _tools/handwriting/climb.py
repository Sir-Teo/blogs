"""Rounds of the two heuristic learning runs, copied from the run logs, for the figure hz-climb.

Run 0 is scored on 38,411 practice pictures without those also in the example set (round 7 onwards to two decimals in the log).
Run 1 is the finished program of run 0 on 1,500 real traditional characters written with a pen.
Run 2 is scored on 6,000 pen drawings from a source kept out of the examples.
    python3 _tools/handwriting/climb.py
"""
import json
import pathlib

A = [
    ("raw", 13.11, "Compare pictures", "Lay each drawing over an example, dot by dot, and take the closest."),
    ("size", 28.92, "Same size, same place", "The same character written lower down looked like another character."),
    ("edges", 45.95, "Look at directions, not ink", "Ask which way the edges of the strokes run, in 64 places."),
    ("even", 61.69, "Even out crowded strokes", "Spread a cramped corner out before measuring it."),
    ("weigh", 81.10, "Weigh what tells characters apart", "Most measurements say little. Fisher worked out in 1936 how to find the ones that do."),
    ("pen", 83.27, "Redraw with one pen", "Small writing failed most, so every drawing is redrawn at one size first."),
    ("vary", 88.44, "Learn how each character varies", "Some people stretch a stroke that others keep short."),
    ("ink", 91.86, "Center on the ink", "Place the drawing by where its ink sits, not by its edges."),
    ("lend", 92.92, "Borrow from look-alikes", "Characters that look alike vary in much the same way, so they share examples."),
    ("tilt", 93.20, "Look twice more, tilted", "Turn the paper slightly each way and add up the three answers."),
]
A_DROP = [("ends", 90.34, "Count stroke ends and crossings", "It made things worse. Pictures of ink are too rough to find them.", "ink")]
B = [
    ("dirs", 62.9, "Eight directions in 64 places", "Start again from the pen's path. Now a stroke going right differs from one going left."),
    ("fisher", 78.6, "Weigh what tells characters apart", "The same step as before, on the new measurements."),
    ("air", 84.3, "Count the pen's jumps", "Where the pen goes while lifted says a lot about what was written."),
    ("swap", 85.3, "Swap parts between drawings", "Borrow the left half of one drawing and the right half of another."),
    ("vary2", 89.5, "Learn how each character varies", "The same step as before."),
    ("corners", 91.5, "Measure corners", "A direction and the one just after it. Scored before the previous step was added back."),
    ("beside", 93.6, "Measure neighbors", "Lines that sit beside each other, whatever order they were written in."),
    ("both", 95.9, "Put the two together", "Corners and neighbors, with how each character varies on top."),
    ("vote", 96.4, "Let two readers vote", "They measure the page differently and make different mistakes."),
    ("pieces", 96.75, "Count pieces, not ink", "Reading 232 mistakes showed small dots drowning in long lines. Now each straight piece counts once."),
    ("vote2", 97.0, "A new second reader", "It measures the pieces too."),
    ("tilt2", 97.1, "Three slight tilts", "The same trick as in the first run."),
]
B_DROP = [
    ("path", 82.7, "The path as 48 points", "Worse than counting directions.", "air"),
    ("single", 96.3, "Compare with single drawings", "No gain over comparing with averages.", "both"),
    ("marks", 96.0, "Compare with 4,000 landmark drawings", "Worse, and slower.", "single"),
    ("when", 95.95, "Note when each stroke came", "Worse. People write in different orders.", "marks"),
    ("pairs", 96.5, "Every piece with every other piece", "No gain for a lot more counting.", "pieces"),
    ("twice", 96.6, "Twice as many made-up copies", "No gain.", "pairs"),
]


def run(number, kept, dropped):
    rows = [dict(id=i, run=number, score=s, title=t, text=x) for i, s, t, x in kept]
    for i, s, t, x, after in dropped:
        at = next(k for k, r in enumerate(rows) if r["id"] == after) + 1
        rows.insert(at, dict(id=i, run=number, score=s, title=t, text=x, drop=1))
    return rows


rows = run(0, A, A_DROP)
rows.append(dict(id="fall", run=1, score=58.5, title="Real pen drawings",
                 text="The finished program on 1,500 traditional characters that people wrote with a pen or a finger."))
rows += run(2, B, B_DROP)
out = pathlib.Path(__file__).resolve().parents[2] / "assets/data/handwriting/climb.json"
out.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(rows), "rounds")
