"""Extra runs whose results the figures of chapter 3 show. Needs PyTorch. Each run takes one or two minutes on one core.

    python3 _tools/zero-to-hero/record.py map|rates|fit OUT.json      then   record.py embed map.json rates.json fit.json
"""
import json, math, sys, torch
import torch.nn.functional as F
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "assets/data/zero"
torch.set_num_threads(1)
lines = (DATA / "blog.txt").read_text().split("\n")[:-1]
symbols = sorted(set("\n".join(lines))); number = {c: i for i, c in enumerate(symbols)}


def examples(lines, T):
    X, Y = [], []
    for line in lines:
        s = [number[c] for c in "\n" * T + line + "\n"]
        for i in range(T, len(s)): X.append(s[i-T:i]); Y.append(s[i])
    return torch.tensor(X), torch.tensor(Y)


class Net:
    """The model of embed.py with other sizes."""
    def __init__(self, T=6, E=8, H=512, seed=1):
        torch.manual_seed(seed); self.T, self.E = T, E
        self.place = torch.randn(82, E) * .5; self.W1 = torch.randn(T * E, H) * .3 * (48 / T / E) ** .5; self.b1 = torch.zeros(H); self.W2 = torch.randn(H, 82) * .01; self.b2 = torch.zeros(82)
        self.all = [self.place, self.W1, self.b1, self.W2, self.b2]
        for p in self.all: p.requires_grad = True
        self.test = examples(lines[::10], T); self.train = examples([l for i, l in enumerate(lines) if i % 10], T); self.some = torch.randperm(len(self.train[0]))[:40000]

    def scores(self, X): return torch.tanh(self.place[X].view(len(X), -1) @ self.W1 + self.b1) @ self.W2 + self.b2

    @torch.no_grad()
    def exam(self, X, Y): return round(F.cross_entropy(self.scores(X), Y).item() / math.log(2), 3)

    def fit(self, steps, rate, at, report, decay=True, size=256):
        adam = torch.optim.Adam(self.all)
        for step in range(steps + 1):
            if step in at: report(step)
            i = torch.randint(len(self.train[0]), (size,)); cost = F.cross_entropy(self.scores(self.train[0][i]), self.train[1][i]); adam.zero_grad(); cost.backward()
            adam.param_groups[0]["lr"] = rate * (1 - step / (steps + 1)) if decay else rate; adam.step()


what, out = sys.argv[1], sys.argv[2]
if what == "map":
    at = [0, 20, 50, 100, 200, 350, 500, 750, 1000, 1500, 2000, 3000, 4500, 6000, 8000, 10000]; n = Net(E=2, H=256); got = {"steps": at, "bits": [], "at": []}
    def report(s): got["bits"].append(n.exam(*n.test)); got["at"].append([[round(v, 3) for v in p] for p in n.place.tolist()])
    n.fit(10000, .005, at, report)
elif what == "rates":
    got = []
    for rate in [.00003, .0003, .001, .003, .01, .03, .3]:
        n, curve = Net(), []; n.fit(3000, rate, set(range(0, 3001, 100)), lambda s: curve.append([s, n.exam(*n.test)]), decay=False); got.append({"rate": rate, "curve": curve}); print(rate, curve[-1], flush=True)
elif what == "fit":
    n, curve = Net(T=8, E=16, H=int(sys.argv[3])), []; N = int(sys.argv[4])
    def report(s): curve.append([s, n.exam(n.train[0][n.some], n.train[1][n.some]), n.exam(*n.test)]); print(curve[-1], flush=True)
    n.fit(N, .003, set(range(0, N + 1, N // 20)), report, decay=False); got = {"numbers": sum(p.numel() for p in n.all), "curve": curve}
elif what == "embed":
    got = {k: json.loads(Path(f).read_text()) for k, f in zip(["map", "rates", "fit"], sys.argv[2:])}; out = DATA / "embed.json"
Path(out).write_text(json.dumps(got, separators=(",", ":")))
