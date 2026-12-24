/* The mathematics of "Two shapes with the same X-rays", with nothing about drawing in it.
   The page and _tools/proof-xray/check.mjs both use this file.

   The proof works in the plane with lamps at (0,0) and (1,0) and shapes near (0,1). Two charts make it simple:
     from lamp 1, a point is (s, q) with s = x/y (which beam) and q = y (how far along);
     from lamp 2, it is (z, q) with z = (x-1)/y = s - 1/q.
   Sliding every beam's chord by an amount that depends only on the beam changes nothing that lamp records:
     V (s,q) -> (s, q + A s)            keeps lamp 1's X-ray,
     H (z,q) -> (z, q + D (z+1))        keeps lamp 2's X-ray.
   T = V, then H undone. A shape K with T(K) = K has V(K) = H(K) = L, and K and L share both X-rays.

   Everything is drawn in "the room": the same plane after (x,y) -> (x + y/2, 0.56 y). That leaves both lamps where they are
   and sets the shape between them. A linear map stretches all chords on one beam by one factor, so equal X-rays stay equal. */
(function (root) {
  'use strict';
  const TILT = .5, FLAT = .56;
  const room = (x, y) => [x + TILT * y, FLAT * y], unroom = (X, Y) => [X - TILT * Y / FLAT, Y / FLAT];
  const LAMPS = [[0, 0], [1, 0]];

  const step = (s, q, A, D) => { const q1 = q + A * s, z = s - 1 / q1, q2 = q1 - D * (z + 1); return [z + 1 / q2, q2]; };
  const slide1 = (s, q, A, t = 1) => [s, q + t * A * s];
  const slide2 = (s, q, D, t = 1) => { const z = s - 1 / q, q2 = q + t * D * (z + 1); return [z + 1 / q2, q2]; };
  const lost = (s, q, A) => !(q > .02 && q < 50 && Math.abs(s) < 50 && q + A * s > .02);
  function orbit(s, q, A, D, n) { const P = new Array(n); for (let i = 0; i < n; i++) { P[i] = [s, q]; [s, q] = step(s, q, A, D); if (lost(s, q, A)) return null; } return P; }
  const plain = p => [p[0] * p[1], p[1]], chart = (x, y) => [x / y, y];           // between (s,q) and (x,y)
  const place = p => room(p[0] * p[1], p[1]);                                      // from (s,q) straight to the room
  const around = P => P.map(p => [Math.atan2(p[1] - 1, p[0]), p]).sort((a, b) => a[0] - b[0]).map(a => a[1]);

  // Coordinates in which T, close to its fixed point (0,1), is a plain rotation. zeta = l1 s + l2 (q-1), and it keeps area.
  function frame(A, D) {
    const M = [[1 + D + D * A, D], [-D + (1 - D) * A, 1 - D]], tr = 2 + A * D; if (Math.abs(tr) >= 2) return null;
    for (const sign of [-1, 1]) {
      const mu = [tr / 2, sign * Math.sqrt(1 - tr * tr / 4)], l1 = [M[1][0], 0], l2 = [mu[0] - M[0][0], mu[1]], j = l1[0] * l2[1] - l1[1] * l2[0];
      if (j > 0) { const k = 1 / Math.sqrt(j); return { mu, l1: l1.map(v => v * k), l2: l2.map(v => v * k) }; }
    }
  }
  const zeta = (F, s, q) => [F.l1[0] * s + F.l2[0] * (q - 1), F.l1[1] * s + F.l2[1] * (q - 1)];
  // How much of a full circle one step turns, as a positive number: a smooth average over a long orbit.
  function turning(s, q, A, D, n = 4000) {
    const F = frame(A, D), om = Math.atan2(F.mu[1], F.mu[0]); let [a, b] = zeta(F, s, q), th = Math.atan2(b, a), W = 0, S = 0, m = 0;
    for (let i = 1; i < n; i++) {
      m += a * a + b * b; [s, q] = step(s, q, A, D); if (lost(s, q, A)) return null; [a, b] = zeta(F, s, q);
      const t = Math.atan2(b, a); let d = t - th - om; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); d += om; th = t;
      const x = i / n, w = Math.exp(-1 / (x * (1 - x))); W += w; S += w * d;
    }
    return { turn: -S / W / 2 / Math.PI, size: m / (n - 1) };
  }
  /* Does the orbit fill a ring, or has the ring broken into a chain of islands? Decided from the landings themselves: sort them
     into 720 directions and look for the widest empty stretch. A chain of q islands also turns by exactly p/q on average.
     Returns { turn, size, gap (radians), far (largest distance), p, q }, with q = 0 for a ring. */
  function rhythm(s, q, A, D, n = 12000) {
    const t = turning(s, q, A, D, n); if (!t) return null; const F = frame(A, D), hit = new Uint8Array(720); let far = 0;
    for (let i = 0; i < n; i++) { const z = zeta(F, s, q); far = Math.max(far, Math.hypot(z[0], z[1])); hit[Math.floor((Math.atan2(z[1], z[0]) / Math.PI + 1) * 360) % 720] = 1; [s, q] = step(s, q, A, D); }
    let run = 0, gap = 0; const from = hit.indexOf(1); for (let i = 1; i <= 720; i++) { if (hit[(from + i) % 720]) run = 0; else if (++run > gap) gap = run; }
    t.gap = gap * Math.PI / 360; t.far = far; t.p = t.q = 0;
    if (t.gap > .1) for (let k = 3; k <= 120; k++) { const p = Math.round(t.turn * k); if (Math.abs(t.turn - p / k) < 1e-6) { t.p = p; t.q = k; break; } }
    return t;
  }
  const BASE_TURN = Math.acos(.75) / 2 / Math.PI, TWIST = 81 / 35;
  const predicted = size => BASE_TURN - TWIST * size / 2 / Math.PI;               // first-order prediction, for A = -1, D = 1/2

  // ---- starting shapes, as closed curves in the (s,q) chart
  const ring = (r, A, D, n = 6000) => { const o = orbit(r, 1, A, D, n); return o && around(o); };
  function ellipse(r, A, D, n = 1200) {
    const F = frame(A, D), R = Math.hypot(...zeta(F, r, 1)), E = [];
    for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n, a = R * Math.cos(t), b = R * Math.sin(t); E.push([a * F.l2[1] - b * F.l2[0], 1 + b * F.l1[0] - a * F.l1[1]]); }
    return around(E);
  }
  function hull(P) {
    P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const h = Q => { const r = []; for (const p of Q) { while (r.length > 1 && cr(r.at(-2), r.at(-1), p) <= 0) r.pop(); r.push(p); } r.pop(); return r; }; return [...h(P), ...h(P.reverse())];
  }
  // A point whose ninth landing is the point itself (for A = -1, D = 1/2): the middle of one of the nine islands.
  const NINE = [.0876254330, .9879901797];
  // The smallest convex shape round n landings, with points along its straight sides so that a slide can bend them.
  function wrap(start, A, D, n) {
    const o = orbit(...start, A, D, n), S = hull(o.map(plain)), out = [], k = Math.max(8, Math.ceil(1200 / S.length));
    S.forEach((p, i) => { const q = S[(i + 1) % S.length]; for (let j = 0; j < k; j++) out.push(chart(p[0] + j / k * (q[0] - p[0]), p[1] + j / k * (q[1] - p[1]))); });
    return { curve: around(out), nails: o };
  }
  const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - p[1] * q[0]; } return Math.abs(a / 2); };
  const dent = P => 1 - area(P) / area(hull(P));                                   // 0 for a convex shape
  const inside = (P, x, y) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; };

  /* A lamp at [X, Y] turned to face some shapes, with a margin on both sides. u runs from -1 to 1 across the fan of beams, left to
     right as the lamp sees it. wide is the angle of the fan. */
  function aim([X, Y], shapes, margin = .03) {
    let l = 1e9, r = -1e9, b = 1e9, t = -1e9; for (const P of shapes) for (const [x, y] of P) { if (x < l) l = x; if (x > r) r = x; if (y < b) b = y; if (y > t) t = y; }
    let gx = (l + r) / 2 - X, gy = (b + t) / 2 - Y, lo = 9, hi = -9; const g = Math.hypot(gx, gy); gx /= g; gy /= g;
    for (const P of shapes) for (const p of P) { const x = p[0] - X, y = p[1] - Y, a = Math.atan2(x * gy - y * gx, x * gx + y * gy); if (a < lo) lo = a; if (a > hi) hi = a; }
    lo -= margin; hi += margin; const m = (lo + hi) / 2, c = Math.cos(m), s = Math.sin(m);
    return { X, Y, ax: gx * c + gy * s, ay: gy * c - gx * s, half: Math.tan((hi - lo) / 2), wide: hi - lo };
  }
  const beam = (c, u) => [c.ax + u * c.half * c.ay, c.ay - u * c.half * c.ax];     // direction of the beam that reaches u
  const reach = (c, x, y) => { const a = (x - c.X) * c.ax + (y - c.Y) * c.ay, b = (x - c.X) * c.ay - (y - c.Y) * c.ax; return b / a / c.half; };
  /* The X-ray of a shape P: how much of it each beam goes through. One pass over its edges: each edge a beam crosses adds or takes away its distance from the lamp.
     Gives, for n beams spread evenly over u, the length inside the shape and where the beam enters and leaves
     (as multiples of the direction that beam() gives). */
  function film(P, c, n) {
    const len = new Float64Array(n), lo = new Float64Array(n).fill(Infinity), hi = new Float64Array(n), N = P.length, U = new Float64Array(N), W = new Float64Array(N), at = v => (v + 1) / 2 * (n - 1);
    for (let i = 0; i < N; i++) { const p = P[i]; const x = p[0] - c.X, y = p[1] - c.Y; W[i] = x * c.ax + y * c.ay; U[i] = (x * c.ay - y * c.ax) / c.half; }
    for (let i = 0; i < N; i++) {
      const k = i + 1 === N ? 0 : i + 1, a = at(U[i] / W[i]), b = at(U[k] / W[k]); if (a === b) continue;
      const up = b > a, from = up ? a : b, to = up ? b : a;
      for (let j = Math.max(0, Math.ceil(from)); j < n && j < to; j++) {
        const u = -1 + 2 * j / (n - 1), fa = U[i] - u * W[i], fb = U[k] - u * W[k], t = W[i] + fa / (fa - fb) * (W[k] - W[i]);
        len[j] += (up ? 1 : -1) * t * Math.sqrt(1 + u * u * c.half * c.half); if (t < lo[j]) lo[j] = t; if (t > hi[j]) hi[j] = t;
      }
    }
    for (let j = 0; j < n; j++) len[j] = Math.abs(len[j]);
    return { len, lo, hi, n };
  }
  // Share of the reading that differs: total difference over total reading.
  const mismatch = (f, g) => { let a = 0, b = 0; for (let j = 0; j < f.n; j++) { a += Math.abs(f.len[j] - g.len[j]); b += f.len[j]; } return b ? a / b : 0; };

  /* Parallel beams. Chord lengths of a convex polygon along direction phi, at offsets from -R to R, and where each beam enters and leaves. */
  const gon = (n, turn) => Array.from({ length: n }, (_, k) => [Math.cos(2 * Math.PI * k / n + turn), Math.sin(2 * Math.PI * k / n + turn)]);
  function flatFilm(P, phi, R, n) {
    const ux = Math.cos(phi), uy = Math.sin(phi), len = new Float64Array(n), lo = new Float64Array(n), hi = new Float64Array(n);
    for (let j = 0; j < n; j++) { const o = -R + 2 * R * j / (n - 1); let a = Infinity, b = -Infinity; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], da = -uy * p[0] + ux * p[1] - o, db = -uy * q[0] + ux * q[1] - o; if ((da > 0) === (db > 0)) continue; const w = da / (da - db), t = (p[0] + w * (q[0] - p[0])) * ux + (p[1] + w * (q[1] - p[1])) * uy; a = Math.min(a, t); b = Math.max(b, t); } if (b > a) { len[j] = b - a; lo[j] = a; hi[j] = b; } }
    return { len, lo, hi, n };
  }
  // The n directions in which a regular n-gon and its copy turned by half a step give the same X-ray.
  const agree = n => Array.from({ length: n }, (_, j) => ((Math.PI / 2 + (2 * j + 1) * Math.PI / 2 / n) % Math.PI)).sort((a, b) => a - b);

  root.XRayMath = { TILT, FLAT, LAMPS, room, unroom, step, slide1, slide2, lost, orbit, plain, chart, place, around, frame, zeta, turning, rhythm, NINE, BASE_TURN, TWIST, predicted, ring, ellipse, wrap, hull, area, dent, inside, aim, beam, reach, film, mismatch, gon, flatFilm, agree };
})(typeof window === 'undefined' ? globalThis : window);
