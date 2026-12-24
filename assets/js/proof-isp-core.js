/* The arithmetic behind "A machine that leaves nothing in place", with nothing to draw in it, so Node can check it
   (_tools/proof-isp). Vectors are complex: { re, im }. The small machine is t = 1/2 · shift on three beads. The big one
   is the step of the paper with 2m + 2 copies: helper labels ±i/√m, end labels -1 and +1, link strength τ = 1/√m. */
(function (root) {
  'use strict';
  const vec = n => ({ re: new Float64Array(n), im: new Float64Array(n) });
  const norm = v => { let s = 0; for (let i = 0; i < v.re.length; i++) s += v.re[i] ** 2 + v.im[i] ** 2; return Math.sqrt(s); };
  const scaled = (v, k) => ({ re: v.re.map(x => x * k), im: v.im.map(x => x * k) });

  // ---- Figure 1: a machine on the plane -----------------------------------
  const KINDS = { stretch: [1.5, 0, 0, 0.6], shear: [1, -0.8, 0, 1], grow: [1.3, 0, 0, 1.3] };
  // First the kind, then a turn by `deg`. At s < 1 the machine is part of the way through.
  function machine(kind, deg, s = 1) {
    const [a, b, c, d] = KINDS[kind].map((x, i) => (i % 3 ? 0 : 1) + s * (x - (i % 3 ? 0 : 1))), C = Math.cos(s * deg * Math.PI / 180), S = Math.sin(s * deg * Math.PI / 180);
    return [C * a - S * c, C * b - S * d, S * a + C * c, S * b + C * d];
  }
  // The directions the machine keeps: angles in [0, π) with their factors, or 'all'.
  function kept([a, b, c, d]) {
    const D = (a - d) ** 2 + 4 * b * c;
    if (Math.abs(b) < 1e-12 && Math.abs(c) < 1e-12 && Math.abs(a - d) < 1e-12) return 'all';
    if (D < -1e-12) return [];
    const r = Math.sqrt(Math.max(0, D)), out = [];
    for (const l of [(a + d + r) / 2, (a + d - r) / 2]) {
      const v = Math.hypot(b, l - a) > Math.hypot(l - d, c) ? [b, l - a] : [l - d, c], at = ((Math.atan2(v[1], v[0]) % Math.PI) + Math.PI) % Math.PI;
      if (!out.some(o => Math.abs(o.at - at) < 1e-6)) out.push({ at, factor: l });
    }
    return out;
  }
  // With no kept line there are complex ones. A complex direction x + iy, turned through every phase, sweeps the oval
  // Re(e^{iφ}(x + iy)) in the plane, and keeping the direction means mapping this oval to a scaled copy of itself.
  function loop([a, b, c, d]) {
    const D = (a - d) ** 2 + 4 * b * c; if (D >= 0) return null;
    // (b, λ - a) solves the first row; b is not 0 here because bc < 0
    const re = (a + d) / 2, im = Math.sqrt(-D) / 2, x = [b, re - a], y = [0, im];
    let far = 0; for (let k = 0; k < 90; k++) { const p = k * Math.PI / 90; far = Math.max(far, Math.hypot(x[0] * Math.cos(p) - y[0] * Math.sin(p), x[1] * Math.cos(p) - y[1] * Math.sin(p))); }
    return { factor: Math.hypot(re, im), phase: Math.atan2(im, re), at: p => [(x[0] * Math.cos(p) - y[0] * Math.sin(p)) / far, (x[1] * Math.cos(p) - y[1] * Math.sin(p)) / far] };
  }
  // Twist, in degrees, past which no line is kept
  function lastTwist(kind) { let lo = 0, hi = 90; if (kept(machine(kind, 0.001)).length === 0) return 0; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (kept(machine(kind, m)).length) lo = m; else hi = m; } return lo; }

  // ---- The big machine ----------------------------------------------------
  const labels = m => { const h = 1 / Math.sqrt(m), u = [[-1, 0]]; for (let s = 1; s > -2; s -= 2) for (let k = 0; k < m; k++) u.push([0, s * h]); u.push([1, 0]); return u; };
  // y puts label · t in each slot and passes a share τ to the next slot
  function applyY(v, u, tau, back) {
    const D = u.length, o = vec(3 * D);
    for (let j = 0; j < D; j++) {
      const a = u[j][0] / 2, b = (back ? -1 : 1) * u[j][1] / 2, f = back ? j + 1 : j - 1;
      for (let i = 0; i < 2; i++) { const p = 3 * j + (back ? i : i + 1), q = 3 * j + (back ? i + 1 : i); o.re[p] += a * v.re[q] - b * v.im[q]; o.im[p] += a * v.im[q] + b * v.re[q]; }
      if (f >= 0 && f < D) for (let i = 0; i < 3; i++) { o.re[3 * j + i] += tau * v.re[3 * f + i]; o.im[3 * j + i] += tau * v.im[3 * f + i]; }
    }
    return o;
  }
  function applyX(v, back) {
    const n = v.re.length, o = vec(n);
    for (let j = 0; j < n; j += 3) for (let i = 0; i < 2; i++) { const p = j + (back ? i : i + 1), q = j + (back ? i + 1 : i); o.re[p] = v.re[q] / 2; o.im[p] = v.im[q] / 2; }
    return o;
  }

  // The tied machine with ten copies (m = 4). In the basis g(i,j) = x^i y^j e it is one chain of thirty beads with
  // weights 1, 1, ε, 1, 1, ε…; `cut` leaves out the link after that copy, or after each copy in a Set.
  let sewn = null;
  function loom() {
    if (sewn) return sewn;
    const u = labels(4), D = 10, n = 30, tau = 0.5, G = []; let v = vec(n); v.re[0] = 1;
    for (let j = 0; j < D; j++) { let w = v; for (let i = 0; i < 3; i++) { G.push(w); w = applyX(w); } v = applyY(v, u, tau); }
    return (sewn = { G, inv: invert(G, n), eps: 1 / 34, n, D, dies: norm(v) });
  }
  // Rows of the inverse of the matrix whose columns are G, by Gauss–Jordan
  function invert(G, n) {
    const A = [], B = []; for (let i = 0; i < n; i++) { A.push(vec(n)); B.push(vec(n)); B[i].re[i] = 1; for (let j = 0; j < n; j++) { A[i].re[j] = G[j].re[i]; A[i].im[j] = G[j].im[i]; } }
    for (let c = 0; c < n; c++) {
      let p = c; for (let i = c; i < n; i++) if (Math.hypot(A[i].re[c], A[i].im[c]) > Math.hypot(A[p].re[c], A[p].im[c])) p = i;
      [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
      const a = A[c].re[c], b = A[c].im[c], q = a * a + b * b;
      for (const M of [A, B]) for (let j = 0; j < n; j++) { const r = M[c].re[j], s = M[c].im[j]; M[c].re[j] = (r * a + s * b) / q; M[c].im[j] = (s * a - r * b) / q; }
      for (let i = 0; i < n; i++) { if (i === c) continue; const f = A[i].re[c], g = A[i].im[c]; if (!f && !g) continue; for (const M of [A, B]) for (let j = 0; j < n; j++) { const r = M[c].re[j], s = M[c].im[j]; M[i].re[j] -= f * r - g * s; M[i].im[j] -= f * s + g * r; } }
    }
    return B;
  }
  function step(v, cut = -1) {
    const { G, inv, eps, n } = loom(), o = applyX(v);
    for (let j = 0; j < 9; j++) {
      if (j === cut || cut.has && cut.has(j)) continue;
      const row = inv[3 * j + 2], g = G[3 * j + 3]; let a = 0, b = 0;
      for (let k = 0; k < n; k++) { a += row.re[k] * v.re[k] - row.im[k] * v.im[k]; b += row.re[k] * v.im[k] + row.im[k] * v.re[k]; }
      a *= eps; b *= eps; if (!a && !b) continue;
      for (let k = 0; k < n; k++) { o.re[k] += a * g.re[k] - b * g.im[k]; o.im[k] += a * g.im[k] + b * g.re[k]; }
    }
    return o;
  }
  // Bead `from` of the small machine, stored half in the first copy and half in the last, pushed until nothing is left.
  // Each state is rescaled to length 1. `glow` is how much sits on each bead, `touch` how much of the target it meets.
  function journey(from, to, cut = -1) {
    const states = []; let v = vec(30), first = -1; v.re[from] = v.re[27 + from] = Math.SQRT1_2;
    for (let k = 0; k < 31; k++) {
      const s = norm(v); if (s < 1e-12) break; v = scaled(v, 1 / s);
      const touch = Math.hypot(v.re[to] + v.re[27 + to], v.im[to] + v.im[27 + to]) * Math.SQRT1_2;
      if (first < 0 && touch > 1e-6) first = k;
      states.push({ glow: Array.from(v.re, (x, i) => x * x + v.im[i] ** 2), touch }); v = step(v, cut);
    }
    return { states, first };
  }

  // ---- Figure 5: two switches ---------------------------------------------
  // The command is one polynomial in the big machine: 4·[l(y² - xy) + r(y² + xy)]/2. On a copy with label s it does
  // 4t² times the parabola through (-1, l), (0, 0), (1, r).
  const parabola = (l, r, s) => (l * (s * s - s) + r * (s * s + s)) / 2;
  // How much of the command lands where it shouldn't, copy by copy: the norm of one block column of the difference
  function leftover(l, r, m) {
    const u = labels(m), tau = 1 / Math.sqrt(m), s = (l + r) / 2, d = (r - l) / 2, D = u.length, out = new Float64Array(D);
    for (let j = 0; j < D; j++) {
      const [a, b] = u[j]; let ar = 4 * (s * (a * a - b * b) + d * a), ai = 4 * (2 * s * a * b + d * b); if (j === 0) ar -= 4 * l; if (j === D - 1) ar -= 4 * r;
      let q = (ar * ar + ai * ai) / 16; if (j + 1 < D) q += ((4 * tau * (s * (a + u[j + 1][0]) + d)) ** 2 + (4 * tau * s * (b + u[j + 1][1])) ** 2) / 4; if (j + 2 < D) q += (4 * s * tau * tau) ** 2;
      out[j] = Math.sqrt(q);
    }
    return out;
  }
  function command(v, l, r, u, tau, back) {
    const D = u.length, y = applyY(v, u, tau, back), yy = applyY(y, u, tau, back), xy = applyX(y, back), o = vec(3 * D), p = 2 * (l + r), q = 2 * (r - l), [i, k] = back ? [0, 2] : [2, 0], e = 3 * (D - 1);
    for (let n = 0; n < 3 * D; n++) { o.re[n] = p * yy.re[n] + q * xy.re[n]; o.im[n] = p * yy.im[n] + q * xy.im[n]; }
    o.re[i] -= l * v.re[k]; o.im[i] -= l * v.im[k]; o.re[e + i] -= r * v.re[e + k]; o.im[e + i] -= r * v.im[e + k]; return o;
  }
  // Size of the whole difference by power iteration. A generator, so a page can do a little at a time.
  function* error(l, r, m, rounds = 200) {
    const u = labels(m), tau = 1 / Math.sqrt(m), n = 3 * u.length; let v = vec(n), s = 0;
    for (let i = 0; i < n; i++) { v.re[i] = Math.sin(1 + i * 1.7); v.im[i] = Math.cos(i * 2.3); }
    for (let k = 0; k < rounds; k++) { const q = norm(v); if (!q) return 0; const w = command(scaled(v, 1 / q), l, r, u, tau, false), was = s; s = norm(w); if (k > 30 && Math.abs(s - was) < 1e-7 * s) break; v = command(w, l, r, u, tau, true); yield s; }
    return s;
  }
  // What the proof asks for at its second step, in Badea's version: τ = 1/18,432
  const proofSize = (inv = 18432) => { const helpers = inv * inv, copies = 2 * helpers + 2; return { helpers, copies, rows: 3 * copies, bound: 144 / inv }; };

  // ---- Figure 6: left, right or a coin ------------------------------------
  // noise[s] sits in the corner reached by the turns s. A reader magnifies its corner by √(number of corners).
  const INK = 1 / 8, LIMIT = 1 / 4;
  const readings = noise => { const f = Math.sqrt(noise.length); return Array.from(noise, x => f * Math.abs(x)); };
  const spoiled = noise => readings(noise).filter(x => x >= LIMIT - 1e-9).length;
  const used = noise => Math.sqrt(noise.reduce((s, x) => s + x * x, 0));
  const within = noise => { const s = used(noise); return s > INK ? noise.map(x => x * INK / s) : noise; };

  const api = { KINDS, machine, kept, loop, lastTwist, labels, loom, step, journey, parabola, leftover, error, proofSize, INK, LIMIT, readings, spoiled, used, within, vec, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ProofIsp = api;
})(this);
