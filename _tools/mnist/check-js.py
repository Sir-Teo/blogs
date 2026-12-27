"""Check all ten browser scores on every test image against NumPy."""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np

from run import CODES, HERE, KEY, features, weights

path = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "mnist.npz"
with np.load(path) as data:
    x = data["x_test"]
js = """
global.window = {};
require('../../assets/js/mnist-model.js');
const pixels = require('node:fs').readFileSync(0);
const scores = [];
for (let i = 0; i < pixels.length; i += 784) {
  scores.push(window.mnistScores(pixels.subarray(i, i + 784), process.argv[1]));
}
process.stdout.write(JSON.stringify(scores));
"""
out = subprocess.check_output(["node", "-e", js, KEY], cwd=HERE, input=x.tobytes())
actual = np.array(json.loads(out))
expected = features(x) @ weights(CODES).T / (2.0**63)
np.testing.assert_allclose(actual, expected, atol=1e-9, rtol=0)
np.testing.assert_array_equal(actual.argmin(1), expected.argmin(1))
print(f"{len(actual)} predictions agree. Largest absolute score error: {abs(expected-actual).max():.3g}")
