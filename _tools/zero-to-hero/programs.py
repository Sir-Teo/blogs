"""The code blocks of each part, in order, are the program of that part. This file writes them out and runs them.

    python3 _tools/zero-to-hero/programs.py write            save assets/data/zero/<name>.py from the English posts
    python3 _tools/zero-to-hero/programs.py run count learn  run them and check every output block in the post

    python3 _tools/zero-to-hero/programs.py saved gpt        the same check against what export.py saw it print

A ```python block is part of the program. A ```text block is output, and its lines must come out of the program in that
order. A line of "..." in an output block stands for lines left out. `zh` checks that the Chinese posts show the same code.
"""
import re, subprocess, sys, tempfile, shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "assets/data/zero"
POSTS = {  # program: (slug, files it needs)
    "count": ("counting-letters-until-they-talk", []),
    "learn": ("teaching-a-number-which-way-to-move", []),
    "embed": ("giving-every-letter-a-place-on-a-map", []),
    "gpt": ("building-a-gpt-that-writes-like-this-blog", []),
    "pieces": ("cutting-text-into-pieces-a-model-can-read", ["gpt"]),
    "assistant": ("turning-autocomplete-into-an-assistant", ["gpt", "pieces"]),
}
DAY = "2027-01-02"


def blocks(path):
    return re.findall(r"^```(python|text)\n(.*?)^```$", path.read_text(), re.S | re.M)


def source(name, lang="en"):
    slug = POSTS[name][0]
    return ROOT / (f"_posts/{DAY}-{slug}.markdown" if lang == "en" else f"_zh/{DAY.replace('-', '/')}/{slug}.markdown")


def program(name, lang="en"):
    return "\n\n".join(b.rstrip("\n") for kind, b in blocks(source(name, lang)) if kind == "python") + "\n"


def write(names):
    for name in names:
        part = list(POSTS).index(name) + 1
        head = f"# Part {part} of \"Language models from zero\": https://teozeng.dev/blogs/{DAY.replace('-', '/')}/{POSTS[name][0]}.html\n"
        (DATA / f"{name}.py").write_text(head + program(name))
        print(name, len(program(name).splitlines()), "lines")


def run(names, saved=False):
    bad = 0
    for name in names:
        if saved: printed = (Path(__file__).resolve().parent / f"checks/{name}.txt").read_text(); bad += compare(name, printed); continue
        with tempfile.TemporaryDirectory() as d:
            for f in ["blog.txt", f"{name}.py"] + [n + ".py" for n in POSTS[name][1]]: shutil.copy(DATA / f, d)
            for f in DATA.glob("*.pt"): shutil.copy(f, d)
            p = subprocess.run([sys.executable, f"{name}.py"], cwd=d, capture_output=True, text=True)
        if p.returncode: print(name, "FAILED\n", p.stderr[-2000:]); bad += 1; continue
        bad += compare(name, p.stdout)
    return bad


def compare(name, printed):
    out, at, wrong = printed.split("\n"), 0, []
    for kind, b in blocks(source(name)):
        if kind != "text": continue
        for line in b.rstrip("\n").split("\n"):
            if line.strip() == "...": continue
            try: at = out.index(line, at) + 1
            except ValueError: wrong.append(line)
    print(name, "ok" if not wrong else "DIFFERS")
    for w in wrong: print("   not printed:", repr(w))
    if wrong: print("   ---- it printed:\n" + printed)
    return bool(wrong)


if __name__ == "__main__":
    what, names = sys.argv[1], sys.argv[2:] or [n for n in POSTS if source(n).exists()]
    if what == "write": write(names)
    elif what == "run": write(names); sys.exit(run(names))
    elif what == "saved": sys.exit(run(names, True))
    elif what == "zh":
        code = lambda n, l: [b for k, b in blocks(source(n, l))]
        strip = lambda bs: [re.sub(r"\s*#.*", "", b) for b in bs]
        for n in names: print(n, "same code" if strip(code(n, "en")) == strip(code(n, "zh")) else "DIFFERENT CODE")
