"""Chapter 4's model with one part missing, and chapter 5's with other numbers of pieces. One core each, 10 to 20 minutes.

    python3 _tools/zero-to-hero/parts.py part NAME OUT.json      NAME: full nomask nolook nothink noplace noshort nonorm onehead
    python3 _tools/zero-to-hero/parts.py size N OUT.json         N: how many different pieces, 82 or more
"""
import inspect, json, os, sys
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "assets/data/zero"
what, name, out = sys.argv[1:4]; out = os.path.abspath(out); os.chdir(DATA); sys.path.insert(0, str(DATA))
import torch, gpt
from gpt import *
torch.set_num_threads(1); torch.manual_seed(1)


class Zero(nn.Module):
    def forward(self, x): return torch.zeros_like(x)


def without(name):
    m = GPT(len(symbols), heads=1 if name == "onehead" else 4)
    for b in m.blocks:
        if name == "nolook": b.look = Zero()
        if name == "nothink": b.think = Zero()
        if name == "nonorm": b.norm1 = b.norm2 = nn.Identity()
        if name == "nomask": b.look.future.zero_()
        if name == "noshort": b.forward = (lambda b: lambda x: (lambda y: b.drop(b.think(b.norm2(y))))(b.drop(b.look(b.norm1(x)))))(b)
    if name == "nonorm": m.norm = nn.Identity()
    if name == "noplace": m.place.weight.data.zero_(); m.place.weight.requires_grad = False
    return m


curve = []
if what == "part":
    m, e, steps = without(name), encode(test), 500 if name == "nomask" else 1500
    def report(s): curve.append([s, round(exam(m, e) / (len(e) - 1), 3)]); print(name, *curve[-1], flush=True)
    AdamW = torch.optim.AdamW; torch.optim.AdamW = lambda ps: AdamW([p for p in ps if p.requires_grad])    # the frozen places stay out
    report(0); exec(inspect.getsource(gpt.fit).replace("steps // 5", "steps // 10")); fit(m, encode(train), steps, 0.005, report)
    got = {"name": name, "curve": curve, "sample": decode(write(m, encode("\nThe "))).strip()}
else:
    N, text, merges = int(name), train, []
    for i in range(N - len(symbols)):
        pairs = Counter(zip(text, text[1:])); a, b = max((p for p in pairs if "\n" not in p), key=pairs.get); merges.append((a + b, chr(1000 + i))); text = text.replace(*merges[-1])
    number = {p: i for i, p in enumerate(symbols + [n for _, n in merges])}
    def cut(t):
        for pair, new in merges: t = t.replace(pair, new)
        return torch.tensor([number[c] for c in t])
    torch.manual_seed(1); m, ids, e, letters = GPT(N), cut(train), cut(test), len(test) - 1
    def report(s): curve.append([s, round(exam(m, e) / letters, 3)]); print(N, *curve[-1], flush=True)
    fit(m, ids, 2000, 0.005, report); got = {"pieces": N, "length": len(ids), "letters": len(train), "numbers": sum(p.numel() for p in m.parameters()), "curve": curve}
json.dump(got, open(out, "w")); print(got)
