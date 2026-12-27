"""Reproduce the MNIST post and build its interactive figures. See README.md."""
import base64
import hashlib
import json
from pathlib import Path
import sys
from urllib.request import urlretrieve

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

HERE = Path(__file__).resolve().parent
URL = "https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz"
SHA256 = "731c5ac602752760c8e48fbffcf8c3b850d9dc2a2aedcf2cc48468fc17b673d1"

# Miles Cranmer, https://x.com/MilesCranmer/status/2137236204248764563
# Removed the display line break after @. No trailing LF.
SOURCE = '''from numpy import*
d=gradient
p=argmin([*b"+0GZe1hI-YUmra./_J&UyWxx=xq3f+2_e|#p&fw&0 &SsG-R.b%]Ho@9P"]**c_[11:21]@fft.irfftn(X*d(d(X))).T[:,:3].flat[:57])'''
KEY = SOURCE.split('"')[1]
CODES = np.array(list(KEY.encode("ascii")))
ALPHABET = np.array([n for n in range(32, 127) if n not in (34, 92)])


def original(images):
    assert len(SOURCE.encode("ascii")) == 154 and len(KEY) == 57
    program = compile(SOURCE, "<Cranmer>", "exec")
    ns = {}
    result = []
    for ns["X"] in images:
        exec(program, ns)
        result.append(ns["p"])
    return np.array(result)


def weights(codes, dtype=np.int64):
    return codes.astype(dtype) ** np.arange(11, 21, dtype=dtype)[:, None]


def features(images, *, multiply=True):
    """Keep batch axis 0 out of both gradients, the FFT and transpose."""
    parts = []
    for start in range(0, len(images), 128):
        x = images[start:start + 128]
        g = np.stack(np.gradient(x, axis=(1, 2)), axis=1)
        h = np.stack(np.gradient(g, axis=(1, 2, 3)), axis=1)
        if multiply:
            h *= x[:, None, None]
        t = np.fft.irfftn(h, axes=(1, 2, 3, 4)).transpose(0, 4, 3, 2, 1)
        parts.append(t[:, :4, :3].reshape(len(x), 72)[:, :57])
    return np.concatenate(parts)


def compare(p, y, baseline):
    return dict(correct=int((p == y).sum()), changed=int((p != baseline).sum()),
                fixed=int(((baseline != y) & (p == y)).sum()))


def edits(f, y, baseline):
    """Reuse every unaffected score term. Promote before subtracting weights."""
    w = weights(CODES).astype(float)
    scores = f @ w.T
    table = weights(ALPHABET).T.astype(float)
    counts = np.empty((57, len(table), 4), dtype=int)
    for i in range(57):
        for j in range(0, len(table), 8):
            change = table[j:j + 8, None, :] - w[:, i]
            p = (scores + f[None, :, i, None] * change).argmin(2)
            counts[i, j:j + len(p), 0] = (p == y).sum(1)
            counts[i, j:j + len(p), 1] = (p != baseline).sum(1)
            hist = np.array([np.bincount(row, minlength=10) for row in p])
            counts[i, j:j + len(p), 2] = hist.argmax(1)
            counts[i, j:j + len(p), 3] = hist.max(1)

    mask = CODES[:, None] != ALPHABET
    assert not counts[~mask, 1].any()
    correct = counts[:, :, 0]
    top = []
    for i, j in zip(*np.where(correct > (baseline == y).sum())):
        altered = CODES.copy()
        altered[i] = ALPHABET[j]
        p = (f @ weights(altered).T).argmin(1)
        top.append(dict(position=int(i + 1), to=chr(ALPHABET[j]), **compare(p, y, baseline)))
    report = dict(trials=int(mask.sum()), median=float(np.median(correct[mask])),
                  minimum=int(correct.min()), better=top)
    worst_i, worst_j = np.unravel_index(correct.argmin(), correct.shape)
    altered = CODES.copy()
    altered[worst_i] = ALPHABET[worst_j]
    report["worst"] = dict(position=int(worst_i + 1), to=chr(ALPHABET[worst_j]),
                          guesses=np.bincount((f @ weights(altered).T).argmin(1), minlength=10).tolist())
    swaps = 0
    unchanged = []
    for i, j in zip(*np.triu_indices(57, 1)):
        if CODES[i] == CODES[j]:
            continue
        swaps += 1
        p = (scores + (f[:, [i]] - f[:, [j]]) * (w[:, j] - w[:, i])).argmin(1)
        if np.array_equal(p, baseline):
            unchanged.append([int(i + 1), int(j + 1)])
    return counts, report, dict(trials=swaps, unchanged=unchanged)


def readout(train, labels, test, y):
    scale = StandardScaler().fit(train)
    clf = LogisticRegression(max_iter=2000, tol=1e-6)
    clf.fit(scale.transform(train), labels)
    assert clf.n_iter_.max() < clf.max_iter
    return int((clf.predict(scale.transform(test)) == y).sum())


def move(x, dx, dy):
    n, i, j = np.ogrid[:len(x), :28, :28]
    i = i - np.asarray(dy).reshape(-1, 1, 1)
    j = j - np.asarray(dx).reshape(-1, 1, 1)
    # Zero fill, never wrap a clipped stroke around to the other edge.
    return x[n, i.clip(0, 27), j.clip(0, 27)] * ((i >= 0) & (i < 28) & (j >= 0) & (j < 28))


def centroids(x):
    mass = x.sum((1, 2))
    return np.array([x.sum(axis=ax) @ np.arange(28) / mass for ax in (1, 2)])


def recenter(x):
    centers = centroids(x)
    return move(x, *np.rint(14 - centers).astype(int))


def translations(x, y, baseline):
    w = weights(CODES)
    rows = []
    for dy in range(-4, 5):
        shifted = move(x, 0, dy)
        intact = shifted.sum((1, 2)) == x.sum((1, 2))
        p = (features(shifted) @ w.T).argmin(1)
        restored = recenter(shifted)
        # Only re-evaluate those whose pixels differ from the originals.
        diff = np.any(restored != x, axis=(1, 2))
        r = baseline.copy()
        if diff.any():
            r[diff] = (features(restored[diff]) @ w.T).argmin(1)
        rows.append(dict(dy=dy, correct=int((p == y).sum()), recentered=int((r == y).sum()),
                         intact=int(intact.sum()), intactBefore=int(((baseline == y) & intact).sum()),
                         intactAfter=int(((p == y) & intact).sum()), restored=int((~diff).sum())))
    return rows


def main(path):
    if not path.exists():
        urlretrieve(URL, path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA256:
        raise ValueError("Expected the unmodified Keras mnist.npz")
    with np.load(path) as data:
        x, y, train, labels = (data[k] for k in ("x_test", "y_test", "x_train", "y_train"))
    base = original(x)
    f = features(x)
    assert np.array_equal((f @ weights(CODES).T).argmin(1), base)
    report = {"bytes": len(SOURCE), "rank": int(np.linalg.matrix_rank(f)),
              "overflow": sum(int(c) ** n >= 2**63 for n in range(11, 21) for c in CODES)}
    report["maxCenterOffset"] = float(np.max(np.abs(centroids(x) - 14)))
    report["negativeFirstFeature"] = int((f[:, 0] < 0).sum())
    assert np.allclose(f[:, [1, 4]], f[:, [2, 5]])
    assert np.allclose(f[:, :54].reshape(-1, 6)[:, 3:].sum(1), 0)
    arithmetic = {}
    for dtype in (np.int64, np.uint64, np.int32, np.float64):
        p = (f @ weights(CODES, dtype).T).argmin(1)
        arithmetic[dtype.__name__] = compare(p, y, base)
    cast = (f @ weights(CODES).astype(np.float32).T).argmin(1)
    arithmetic["int64_then_float32"] = compare(cast, y, base)
    report["arithmetic"] = arithmetic
    print(report, flush=True)

    prefixes = [KEY[:3], "+GG", "+G0", "0+G"]
    variants = {}
    for prefix in prefixes:
        codes = np.array(list((prefix + KEY[3:]).encode()))
        p = (f @ weights(codes).T).argmin(1)
        variants[prefix] = compare(p, y, base)
        if prefix == "+GG":
            flips = np.flatnonzero((base == y) & (p != y))[:8]
    report["prefixes"] = variants
    counts, report["edits"], report["swaps"] = edits(f, y, base)
    print(report["edits"], report["swaps"], flush=True)
    report["shifts"] = translations(x, y, base)
    print(report["shifts"], flush=True)
    report["fitted"] = {
        "withInk": readout(features(train), labels, f, y),
        "withoutInk": readout(features(train, multiply=False), labels, features(x, multiply=False), y)
    }
    print(report["fitted"])
    (HERE / "results.json").write_text(json.dumps(report, indent=2) + "\n")

    examples = [int(np.flatnonzero((y == d) & (base == y))[0]) for d in range(10)]
    figures = dict(key=KEY, alphabet="".join(map(chr, ALPHABET)), edits=counts.tolist(),
                   variants=variants, shifts=report["shifts"], examples=examples, flips=flips.tolist(),
                   pixels={int(i): base64.b64encode(x[i]).decode() for i in sorted(set(examples) | set(flips))})
    out = HERE.parents[1] / "assets/data/mnist.json"
    out.write_text(json.dumps(figures, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "mnist.npz")
