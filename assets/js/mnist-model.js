/* Miles Cranmer's MNIST classifier, https://x.com/MilesCranmer/status/2137236204248764563 */
(function () {
  'use strict';

  // np.gradient uses one-sided differences on the two edges of each axis.
  function diff(a, i, step, pos) {
    if (pos === 0) return a[i + step] - a[i];
    if (pos === 27) return a[i] - a[i - step];
    return (a[i + step] - a[i - step]) / 2;
  }

  // Direct inverse real DFT, evaluated only at the 57 points in .T[:, :3].flat[:57].
  // Transposing makes the length-3 axis run fastest, then 2, then 28, then 54.
  function makeBasis() {
    const basis = new Float64Array(6 * 784 * 57);
    for (let k = 0; k < 57; k++) {
      const u = k % 3, v = Math.floor(k / 3) % 2;
      const y = Math.floor(k / 6) % 3, x = Math.floor(k / 18);
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 784; i++) {
          const col = i % 28;
          const phase = u * r / 3 + y * Math.floor(i / 28) / 28 + x * col / 54;
          // Interior columns also stand for their missing conjugate partners.
          const scale = (col === 0 || col === 27 ? 1 : 2) / (3 * 2 * 28 * 54);
          const c = scale * Math.cos(2 * Math.PI * phase);
          const start = (6 * i + 2 * r) * 57;
          basis[start + k] = c;
          basis[start + 57 + k] = v ? -c : c;
        }
      }
    }
    return basis;
  }

  // The second gradient differentiates across the two components as well as y and x.
  function planes(pixels) {
    const dy = new Float64Array(784), dx = new Float64Array(784);
    for (let i = 0; i < 784; i++) {
      dy[i] = diff(pixels, i, 28, Math.floor(i / 28));
      dx[i] = diff(pixels, i, 1, i % 28);
    }
    const a = new Float64Array(6 * 784);
    for (let i = 0; i < 784; i++) {
      const p = pixels[i], y = Math.floor(i / 28), x = i % 28;
      a[6 * i] = a[6 * i + 1] = p * (dx[i] - dy[i]);
      a[6 * i + 2] = p * diff(dy, i, 28, y);
      a[6 * i + 3] = p * diff(dx, i, 28, y);
      a[6 * i + 4] = p * diff(dy, i, 1, x);
      a[6 * i + 5] = p * diff(dx, i, 1, x);
    }
    return a;
  }

  function dot(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
    return sum;
  }

  let basis;
  const weights = new Map();
  // Row-major pixels, 0–255. The six planes are interleaved per pixel.
  window.mnistFeatures = function (pixels) {
    if (!basis) basis = makeBasis();
    const a = planes(pixels);
    const features = new Float64Array(57);
    for (let j = 0; j < a.length; j++) {
      const value = a[j], start = 57 * j;
      if (value === 0) continue; // Skip blank pixels.
      for (let k = 0; k < 57; k++) features[k] += value * basis[start + k];
    }
    return { planes: a, features };
  };

  // Ten totals from the 57 measurements, divided by 2^63. The smallest wins.
  window.mnistTotals = function (features, key) {
    if (!weights.has(key)) {
      weights.set(key, Array.from({ length: 10 }, (_, d) => Float64Array.from(key, c => {
        const power = BigInt(c.charCodeAt(0)) ** BigInt(11 + d);
        return Number(BigInt.asIntN(64, power)) / 2 ** 63;
      })));
    }
    return weights.get(key).map(row => dot(row, features));
  };
  window.mnistScores = (pixels, key) => window.mnistTotals(window.mnistFeatures(pixels).features, key);
})();
