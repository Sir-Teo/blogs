"""Build the 9 by 9 translation experiment. Run after run.py on the same archive."""
from concurrent.futures import ProcessPoolExecutor
import hashlib
import json
from pathlib import Path
import sys

import numpy as np

import run


OFFSETS = range(-4, 5)


def projection():
    """Combine the 57 inverse FFT outputs with the classifier's ten weight rows."""
    x, y, v, u = np.unravel_index(np.arange(57), (4, 3, 2, 3))
    r, t, i, j = np.indices((3, 2, 28, 28)).reshape(4, -1)
    phase = (np.outer(r, u) / 3 + np.outer(t, v) / 2
             + np.outer(i, y) / 28 + np.outer(j, x) / 54)
    # Interior columns represent both members of a complex conjugate pair.
    scale = (1 + ((j > 0) & (j < 27))) / (3 * 2 * 28 * 54)
    basis = np.cos(2 * np.pi * phase) * scale[:, None]
    return basis @ run.weights(run.CODES).T


def predict(images, matrix):
    result = np.empty(len(images), dtype=int)
    for start in range(0, len(images), 128):
        x = images[start:start + 128]
        g = np.stack(np.gradient(x, axis=(1, 2)), axis=1)
        h = np.stack(np.gradient(g, axis=(1, 2, 3)), axis=1)
        h *= x[:, None, None]
        result[start:start + len(x)] = (h.reshape(len(x), -1) @ matrix).argmin(1)
    return result


def row(path, dy):
    with np.load(path) as data:
        x, y = data["x_test"], data["y_test"]
    matrix = projection()
    baseline = predict(x, matrix)
    counts = []
    for dx in OFFSETS:
        shifted = run.move(x, dx, dy)
        raw = predict(shifted, matrix)
        restored = run.recenter(shifted)
        changed = np.any(restored != x, axis=(1, 2))
        centered = baseline.copy()
        centered[changed] = predict(restored[changed], matrix)

        # Check the complete unshifted set and a sample at every other offset
        # against the original NumPy transform, both before and after centering.
        sample = slice(None) if dx == dy == 0 else slice(None, None, 100)
        for pixels, pred in ((shifted, raw), (restored, centered)):
            reference = (run.features(pixels[sample]) @ run.weights(run.CODES).T).argmin(1)
            np.testing.assert_array_equal(pred[sample], reference)
        counts.append([int((raw == y).sum()), int((centered == y).sum())])
    return counts


def main(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != run.SHA256:
        raise ValueError("Expected the unmodified Keras mnist.npz")
    vertical = json.loads((run.HERE / "results.json").read_text())["shifts"]
    with ProcessPoolExecutor(max_workers=3) as pool:
        grid = list(pool.map(row, [path] * len(OFFSETS), OFFSETS))
    for item in vertical:
        assert grid[item["dy"] + 4][4] == [item["correct"], item["recentered"]]
    out = run.HERE.parents[1] / "assets/data/mnist-shifts.json"
    out.write_text(json.dumps(grid, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else run.HERE / "mnist.npz")
