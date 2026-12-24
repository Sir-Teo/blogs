// The mathematics behind the figures: counting points modulo primes, the chord rule on a cubic curve,
// right triangles, and the function L near its centre. No drawing here, so Node can test it:
//   node _tools/proof-bsd/test.cjs
(function (root) {
  'use strict';

  // y² + a1·xy + a3·y = x³ + a2·x² + a4·x + a6. Label, conductor and rank as in the LMFDB.
  const CURVES = {
    '11a': { E: [0, -1, 1, -10, -20], N: 11, rank: 0, sign: 1, eq: 'y² + y = x³ − x² − 10x − 20' },
    '37a': { E: [0, 0, 1, -1, 0], N: 37, rank: 1, sign: -1, eq: 'y² + y = x³ − x' },
    '389a': { E: [0, 1, 1, -2, 0], N: 389, rank: 2, sign: 1, eq: 'y² + y = x³ + x² − 2x' },
    '5077a': { E: [0, 0, 1, -7, 6], N: 5077, rank: 3, sign: -1, eq: 'y² + y = x³ − 7x + 6' },
    '234446a': { E: [1, -1, 0, -79, 289], N: 234446, rank: 4, sign: 1, eq: 'y² + xy = x³ − x² − 79x + 289' }
  };

  // ---- Counting points modulo p --------------------------------------------
  function primes(n) {
    const gone = new Uint8Array(n + 1), out = [];
    for (let i = 2; i <= n; i++) if (!gone[i]) { out.push(i); for (let j = i * i; j <= n; j += i) gone[j] = 1; }
    return out;
  }
  const mod = (a, p) => ((a % p) + p) % p;

  // a_p = p + 1 − (number of points modulo p, the one at infinity included).
  // Completing the square turns the curve into Y² = 4x³ + b2·x² + 2b4·x + b6, so each x gives 0, 1 or 2 points
  // according to whether the right side is a square, which a table of squares answers.
  const sign = new Int8Array(20000);
  function ap(E, p) {
    const [a1, a2, a3, a4, a6] = E;
    if (p === 2) {
      let n = 1;
      for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) if (mod(y * y + a1 * x * y + a3 * y - x ** 3 - a2 * x * x - a4 * x - a6, 2) === 0) n++;
      return 3 - n;
    }
    const b2 = mod(a1 * a1 + 4 * a2, p), b4 = mod(2 * (2 * a4 + a1 * a3), p), b6 = mod(a3 * a3 + 4 * a6, p);
    sign.fill(-1, 0, p); sign[0] = 0;
    for (let i = 1; i <= (p - 1) / 2; i++) sign[(i * i) % p] = 1;
    let s = 0;
    for (let x = 0; x < p; x++) s += sign[(((((4 * x + b2) % p) * x + b4) % p) * x + b6) % p];
    return -s;
  }
  // The solutions themselves, for small p, to draw them.
  function pointsMod(E, p) {
    const [a1, a2, a3, a4, a6] = E, out = [];
    for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y + a1 * x * y + a3 * y - x ** 3 - a2 * x * x - a4 * x - a6, p) === 0) out.push([x, y]);
    return out;
  }

  // The 1958 product: ∏ N_p / p over the primes so far, as logarithms. Primes dividing N are skipped.
  function product(N, list) {
    const out = []; let sum = 0;
    for (const [p, a] of list) if (N % p) { sum += Math.log((p + 1 - a) / p); out.push([p, sum]); }
    return out;
  }
  // Least-squares slope of log(product) against log log p, for 50 < p ≤ X. If the product grows like C(log P)^r, this tends to r.
  function slope(prod, X) {
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const [p, y] of prod) { if (p <= 50) continue; if (p > X) break; const x = Math.log(Math.log(p)); n++; sx += x; sy += y; sxx += x * x; sxy += x * y; }
    const d = n * sxx - sx * sx, m = n > 1 ? (n * sxy - sx * sy) / d : NaN;
    return { m, c: (sy - m * sx) / n, n };
  }

  // Corollary 16.1: every prime power below e^T, weighted by how far it is below the cutoff.
  function weighted(N, T, list) {
    let s = 0;
    for (const [p, a] of list) {
      const l = Math.log(p); if (l >= T) break;
      let t0 = 2, t1 = a, q = p;
      for (let j = 1; j * l < T; j++) { s -= t1 * l / q * (T - j * l); const t2 = N % p === 0 ? t1 * a : a * t1 - p * t0; t0 = t1; t1 = t2; q *= p; }
    }
    return s;
  }
  const drift = N => Math.log(2 * Math.PI / Math.sqrt(N)) + 0.5772156649015329;
  const estimate = (N, T, list) => 2 * (weighted(N, T, list) - drift(N) * T) / (T * T);

  // ---- Right triangles -----------------------------------------------------
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  function squarefree(n) { for (let d = 2; d * d <= n; d++) while (n % (d * d) === 0) n /= d * d; return n; }
  // R = number of whole (x, y, z) with x² + t·y² + u·z² = m
  function forms(m, t, u) {
    let c = 0;
    for (let z = -Math.floor(Math.sqrt(m / u)); u * z * z <= m; z++) for (let r = m - u * z * z, y = -Math.floor(Math.sqrt(r / t)); t * y * y <= r; y++) { const s = r - t * y * y, x = Math.round(Math.sqrt(s)); if (x * x === s) c += x ? 2 : 1; }
    return c;
  }
  // Tunnell's two counts for a squarefree n. A triangle of area n exists exactly when the first is twice the second.
  function tunnell(n) { const [m, t] = n % 2 ? [n, 2] : [n / 2, 4]; return [forms(m, t, 8), forms(m, t, 32)]; }
  // Every right triangle with whole sides comes from a pair s > t: legs s² − t² and 2st. Divide by the square part of its area.
  function hunt(limit, S) {
    const free = new Int32Array(2 * S + 1); for (let i = 1; i <= 2 * S; i++) free[i] = squarefree(i);
    return { limit, S, s: 1, tried: 0, first: new Map(), free };
  }
  // Try all pairs with s up to `to`.
  function huntTo(h, to) {
    for (; h.s < Math.min(to, h.S); h.s++) {
      const s = h.s + 1;
      for (let t = 1 + s % 2; t < s; t += 2) {
        if (gcd(s, t) !== 1) continue;
        h.tried++;
        const n = h.free[s] * h.free[t] * h.free[s - t] * h.free[s + t];
        if (n <= h.limit && !h.first.has(n)) h.first.set(n, [s, t]);
      }
    }
    return h;
  }
  const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
  const frac = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const k = bgcd(n, d) || 1n; return [n / k, d / k]; };
  function isqrt(n) { if (n < 2n) return n; let x = 1n << BigInt((n.toString(2).length + 1) >> 1); for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } }
  // The three sides, as exact fractions, of the triangle of area n that the pair (s, t) gives.
  function triangle(n, s, t) {
    s = BigInt(s); t = BigInt(t); n = BigInt(n);
    const area = s * t * (s - t) * (s + t), k = isqrt(area / n);
    if (k * k * n !== area) return null;
    return [frac(s * s - t * t, k), frac(2n * s * t, k), frac(s * s + t * t, k)];
  }

  // ---- The chord rule on y² + y = x³ − 7x + 6, in exact fractions -----------
  const plus = (a, b) => frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), times = (a, b) => frac(a[0] * b[0], a[1] * b[1]);
  const minus = (a, b) => frac(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), over = (a, b) => frac(a[0] * b[1], a[1] * b[0]);
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const ONE = [1n, 1n], SEVEN = [7n, 1n], TWO = [2n, 1n], THREE = [3n, 1n], NONE = [0n, 1n];
  const negate = P => P && [P[0], minus(minus(NONE, P[1]), ONE)];
  // The sum of two solutions: the third point of the line through them, then its mirror image. null is the point at infinity.
  function add(P, Q) {
    if (!P) return Q; if (!Q) return P;
    let l;
    if (same(P[0], Q[0])) {
      const d = plus(plus(P[1], Q[1]), ONE); if (d[0] === 0n) return null;
      l = over(minus(times(THREE, times(P[0], P[0])), SEVEN), d);
    } else l = over(minus(Q[1], P[1]), minus(Q[0], P[0]));
    const x = minus(minus(times(l, l), P[0]), Q[0]);
    return [x, minus(minus(times(l, minus(P[0], x)), P[1]), ONE)];
  }
  // P1 = (−2, 3), P2 = (−1, 3), P3 = (0, 2) and their positions in space: the squared distance of a solution from the
  // centre is its canonical height, half the logarithm of the size of its x. Heights by repeated doubling; see _tools.
  const BASE = [[-2n, 3n], [-1n, 3n], [0n, 2n]].map(p => p.map(z => frac(z)));
  const FRAME = [[0.8272159630, 0, 0], [-0.4193965228, 0.6531821210, 0], [-0.0240822083, -0.5623789459, 0.4226139249]];
  const place = v => [0, 1, 2].map(k => v[0] * FRAME[0][k] + v[1] * FRAME[1][k] + v[2] * FRAME[2][k]);
  const height = v => { const [x, y, z] = place(v); return x * x + y * y + z * z; };
  const digits = f => String(f[0] < 0n ? -f[0] : f[0]).length;
  // Every solution of height below H, nearest first.
  function lattice(H, B = 7) {
    const line = BASE.map(p => { const o = { 0: null }; for (let i = 1; i <= B; i++) { o[i] = add(o[i - 1], p); o[-i] = negate(o[i]); } return o; }), out = [];
    for (let a = -B; a <= B; a++) for (let b = -B; b <= B; b++) {
      let ab;
      for (let c = -B; c <= B; c++) {
        const v = [a, b, c], h = height(v); if (h >= H || !(a || b || c)) continue;
        if (ab === undefined) ab = add(line[0][a], line[1][b]);
        const P = add(ab, line[2][c]);
        out.push({ v, h, at: place(v), P, whole: P[0][1] === 1n });
      }
    }
    return out.sort((p, q) => p.h - q.h);
  }

  // ---- The function L near its centre ---------------------------------------
  function coefficients(N, list, M) {
    const a = new Float64Array(M + 1), least = new Int32Array(M + 1), at = new Map(list); a[1] = 1;
    for (let i = 2; i <= M; i++) if (!least[i]) for (let j = i; j <= M; j += i) if (!least[j]) least[j] = i;
    for (let n = 2; n <= M; n++) {
      const p = least[n]; let m = n, k = 0; while (m % p === 0) { m /= p; k++; }
      if (m > 1) a[n] = a[m] * a[n / m];
      else a[n] = at.get(p) * a[n / p] - (N % p === 0 || k < 2 ? 0 : p * a[n / p / p]);
    }
    return a;
  }
  const GX = [0.1488743389816312, 0.4333953941292472, 0.6794095682990244, 0.8650633666889845, 0.9739065285171717], GW = [0.2955242247147529, 0.2692667193099963, 0.2190863625159820, 0.1494513491505806, 0.0666713443086881];
  const terms = N => Math.min(3000, Math.floor(8 * Math.sqrt(N) + 60));
  // Λ(1 + z) = ∫ F(e^v)(e^{zv} ± e^{−zv}) e^v dv over v ≥ 0, F(t) = Σ a_n e^{−2πnt/√N}. Returns nodes v and weights w.
  // Λ is L times a factor with no zeros, so near the centre it vanishes exactly as often as L does.
  function completed({ N, sign: eps }, list) {
    const M = terms(N), a = coefficients(N, list, M), c = 2 * Math.PI / Math.sqrt(N), V = Math.log(42 / c + 1), G = 24, v = [], w = [];
    for (let g = 0; g < G; g++) for (let i = 0; i < 10; i++) {
      const x = (i < 5 ? -1 : 1) * GX[i % 5], u = V * (g + .5 + x / 2) / G, q = Math.exp(-c * Math.exp(u));
      let F = 0, pow = 1; for (let n = 1; n <= M; n++) { pow *= q; if (pow < 1e-300) break; F += a[n] * pow; }
      v.push(u); w.push(GW[i % 5] * V / 2 / G * F * Math.exp(u));
    }
    return { v, w, eps };
  }
  function Lambda(L, x, y) {
    let re = 0, im = 0;
    for (let i = 0; i < L.v.length; i++) { const e = Math.exp(x * L.v[i]), c = Math.cos(y * L.v[i]), s = Math.sin(y * L.v[i]); re += L.w[i] * c * (e + L.eps / e); im += L.w[i] * s * (e - L.eps / e); }
    return [re, im];
  }

  // ---- How many disguises does a number have modulo a prime? -----------------
  function rootsMod(poly, p) {
    const out = [];
    for (let x = 0; x < p; x++) { let v = 0; for (const c of poly) v = (v * x + c) % p; if (v === 0) out.push(x); }
    return out;
  }

  const api = { CURVES, primes, ap, pointsMod, product, slope, weighted, drift, estimate, squarefree, tunnell, hunt, huntTo, triangle, frac, add, negate, BASE, FRAME, place, height, digits, lattice, terms, coefficients, completed, Lambda, rootsMod };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.ProofBSD = api;
})(typeof window === 'object' ? window : globalThis);
