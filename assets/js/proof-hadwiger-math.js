/* The geometry behind the figures on covering a solid with eight smaller copies.
   No page code here, so _tools/proof-hadwiger/check.mjs can test it in Node.

   Words used throughout:
     K        the solid (3D) or shape (2D), always convex, with 0 inside
     Delta    every half-difference (x - y)/2 of points of K. Its gauge is the ruler of the proof:
              a step as long as K gets in that direction measures 2.
     planes   {n, h}: K is where n.x <= h for all of them
     lamp     a direction u in which light travels. It lights a boundary point x when a small step
              from x along u goes strictly inside K: n.u < 0 for every face plane at x. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Hadwiger = api;
})(typeof self === 'undefined' ? this : self, function () {
  'use strict';

  // ------------------------------------------------------------------ vectors in space
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.sqrt(dot(a, a));
  const unit = a => mul(a, 1 / len(a));

  /** Repeatable random numbers, so every reader sees the same pebble. */
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randDir(r) {
    const z = 2 * r() - 1, p = 2 * Math.PI * r(), q = Math.sqrt(1 - z * z);
    return [q * Math.cos(p), q * Math.sin(p), z];
  }

  // ------------------------------------------------------------------ solids
  const EPS = 1e-9;

  /** Convex hull as outward triangles {v:[i,j,k], n, h}. Flat faces come out in pieces, which is harmless. */
  function hull(P) {
    let i1 = 1; while (len(sub(P[i1], P[0])) < 1e-7) i1++;
    let i2 = 1; while (i2 === i1 || len(cross(sub(P[i1], P[0]), sub(P[i2], P[0]))) < 1e-7) i2++;
    const base = cross(sub(P[i1], P[0]), sub(P[i2], P[0]));
    let i3 = 1; while (Math.abs(dot(base, sub(P[i3], P[0]))) < 1e-7) i3++;
    const c = mul(add(add(P[0], P[i1]), add(P[i2], P[i3])), .25);
    const face = (a, b, d) => {
      let m = cross(sub(P[b], P[a]), sub(P[d], P[a]));
      if (dot(m, sub(P[a], c)) < 0) { [b, d] = [d, b]; m = mul(m, -1); }
      m = unit(m);
      return { v: [a, b, d], n: m, h: dot(m, P[a]) };
    };
    let F = [face(0, i1, i2), face(0, i1, i3), face(0, i2, i3), face(i1, i2, i3)];
    for (let p = 0; p < P.length; p++) {
      if (p === 0 || p === i1 || p === i2 || p === i3) continue;
      const seen = F.filter(f => dot(f.n, P[p]) > f.h + EPS);
      if (!seen.length) continue;
      const E = new Map();
      for (const f of seen) for (let k = 0; k < 3; k++) { const a = f.v[k], b = f.v[(k + 1) % 3]; E.set(a + ',' + b, [a, b]); }
      F = F.filter(f => !(dot(f.n, P[p]) > f.h + EPS));
      for (const [a, b] of E.values()) if (!E.has(b + ',' + a)) {
        const m = cross(sub(P[b], P[a]), sub(P[p], P[a]));
        if (len(m) < 1e-12) continue;
        const n = unit(m);
        F.push({ v: [a, b, p], n, h: dot(n, P[a]) });
      }
    }
    return F;
  }

  /** Real edges {a, b, f:[face, face], th}, where th is the angle between the two outward normals. */
  function edges(F) {
    const M = new Map();
    F.forEach((f, i) => {
      for (let k = 0; k < 3; k++) {
        const a = f.v[k], b = f.v[(k + 1) % 3], key = a < b ? a + ',' + b : b + ',' + a;
        if (!M.has(key)) M.set(key, { a: Math.min(a, b), b: Math.max(a, b), f: [] });
        M.get(key).f.push(i);
      }
    });
    const out = [];
    for (const e of M.values()) {
      const th = Math.acos(Math.max(-1, Math.min(1, dot(F[e.f[0]].n, F[e.f[1]].n))));
      if (th > 1e-6) out.push({ ...e, th });
    }
    return out;
  }

  /** The solid with everything the figures ask of it. Every edge knows its length on the Delta ruler (d). */
  function body(P) {
    const F = hull(P), E = edges(F), DP = [], pairs = [];
    for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) if (i !== j) { DP.push(mul(sub(P[i], P[j]), .5)); pairs.push([i, j]); }
    const B = { P, F, E, DP, pairs, DF: hull(DP) };
    for (const e of E) { e.l = len(sub(P[e.b], P[e.a])); e.d = norm(B, sub(P[e.b], P[e.a])); }
    // The distinct face planes, each with its corners in order, for drawing.
    B.planes = [];
    for (const f of F) if (!B.planes.some(p => dot(p.n, f.n) > 1 - 1e-9 && Math.abs(p.h - f.h) < 1e-7)) B.planes.push({ n: f.n, h: f.h });
    for (const p of B.planes) {
      const on = P.map((x, i) => i).filter(i => dot(p.n, P[i]) > p.h - 1e-7);
      const c = mul(on.reduce((s, i) => add(s, P[i]), [0, 0, 0]), 1 / on.length);
      const e1 = unit(sub(P[on[0]], c)), e2 = cross(p.n, e1), turn = i => Math.atan2(dot(sub(P[i], c), e2), dot(sub(P[i], c), e1));
      p.v = on.sort((a, b) => turn(a) - turn(b));
    }
    B.corners = P.map((x, i) => i).filter(i => F.some(f => f.v.includes(i)));
    B.radius = Math.max(...B.corners.map(i => len(P[i])));
    return B;
  }

  const gauge = (planes, x) => { let m = 0; for (const f of planes) { const t = dot(f.n, x) / f.h; if (t > m) m = t; } return m; };
  /** Length of a step on the ruler Delta. */
  const norm = (B, v) => gauge(B.DF, v);
  const gaugeK = (B, x) => gauge(B.planes || B.F, x);

  // ------------------------------------------------------------------ the rim of the shadow
  /** Edges with one face towards the light and one away from it. */
  function rimEdges(B, xi) { const s = B.F.map(f => dot(f.n, xi)); return B.E.filter(e => s[e.f[0]] * s[e.f[1]] < 0); }
  const rimLength = (B, xi) => { let t = 0; for (const e of B.E) if (dot(B.F[e.f[0]].n, xi) * dot(B.F[e.f[1]].n, xi) < 0) t += e.d; return t; };
  /** Average over every direction, exactly: each edge counts for the share th/pi of directions that see it. */
  const averageRim = B => B.E.reduce((t, e) => t + e.d * e.th, 0) / Math.PI;
  /** Four mean widths, which is the same average with an ordinary ruler. */
  const fourWidths = B => B.E.reduce((t, e) => t + e.l * e.th, 0) / Math.PI;

  /** The rim as one closed walk through the corners, or null when the light grazes a whole face. */
  function rimLoop(B, xi) {
    if (B.planes.some(p => Math.abs(dot(p.n, xi)) < 1e-9)) return null;
    const S = rimEdges(B, xi), next = new Map();
    for (const e of S) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) { if (!next.has(a)) next.set(a, []); next.get(a).push(b); }
    for (const l of next.values()) if (l.length !== 2) return null;
    const start = Math.min(...next.keys()), L = [start];
    let prev = -1, cur = start;
    do {
      const n = next.get(cur).find(q => q !== prev);
      prev = cur; cur = n;
      if (cur !== start) L.push(cur);
    } while (cur !== start && L.length <= S.length);
    return L.length === S.length ? L : null;
  }

  /** Cut a closed polyline into m arcs of the same Delta length. */
  function split(B, pts, m) {
    const n = pts.length, cum = [0];
    for (let i = 0; i < n; i++) cum.push(cum[i] + norm(B, sub(pts[(i + 1) % n], pts[i])));
    const L = cum[n];
    const at = s => { let i = 0; while (i < n - 1 && cum[i + 1] < s) i++; const t = (s - cum[i]) / (cum[i + 1] - cum[i]); return add(mul(pts[i], 1 - t), mul(pts[(i + 1) % n], t)); };
    const arcs = [];
    for (let j = 0; j < m; j++) {
      const a = L * j / m, b = L * (j + 1) / m, A = [at(a)];
      for (let i = 0; i < n; i++) if (cum[i] > a + 1e-9 && cum[i] < b - 1e-9) A.push(pts[i]);
      A.push(at(b)); arcs.push(A);
    }
    return { L, arcs, cum };
  }

  /** A longest chord [from, to] of K parallel to d. */
  function chord(B, d) {
    const p = mul(d, 1 / norm(B, d));
    for (const f of B.DF) {
      if (dot(f.n, p) < f.h - 1e-7 * Math.max(1, f.h)) continue;
      const [a, b, c] = f.v.map(i => B.DP[i]), A = dot(f.n, cross(sub(b, a), sub(c, a)));
      const x = dot(f.n, cross(sub(b, p), sub(c, p))) / A, y = dot(f.n, cross(sub(c, p), sub(a, p))) / A, z = 1 - x - y;
      if (x < -1e-6 || y < -1e-6 || z < -1e-6) continue;
      const end = k => [x, y, z].reduce((r, q, i) => add(r, mul(B.P[B.pairs[f.v[i]][k]], q)), [0, 0, 0]);
      return [end(1), end(0)];
    }
    throw new Error('no chord');
  }

  /** The key lemma: an arc of Delta length 2 zeta lies in the copy zeta K + v. The lamp for it is -v. */
  function coverArc(B, arc) {
    let v = arc[0].slice(), zeta = 0;
    for (let r = 0; r + 1 < arc.length; r++) {
      const d = sub(arc[r + 1], arc[r]);
      if (len(d) < 1e-12) continue;
      const z = norm(B, d) / 2;
      v = sub(v, mul(chord(B, d)[0], z)); zeta += z;
    }
    return { v, zeta };
  }

  const at = (f, x) => dot(f.n, x) > f.h - 1e-7;
  const lights = (B, x, u) => B.planes.every(f => !at(f, x) || dot(f.n, u) < -1e-10);

  /** The whole construction for one aim: rim, m arcs, one lamp for each arc and the opposite pair. */
  function eightLamps(B, xi, m = 6) {
    const loop = rimLoop(B, xi);
    if (!loop) return null;
    const { L, arcs } = split(B, loop.map(i => B.P[i]), m), copies = arcs.map(a => coverArc(B, a));
    // An arc of exactly 2 can end up with v = 0: the "copy" is the solid itself and there is no lamp in it.
    // It gets a stand-in direction to draw a dead lamp at, and sure = false keeps it out of every count.
    for (const [i, c] of copies.entries()) { c.sure = len(c.v) > 1e-6; c.u = unit(mul(c.sure ? c.v : arcs[i][arcs[i].length >> 1], -1)); }
    return { L, loop, arcs, copies, lamps: [unit(xi), unit(mul(xi, -1)), ...copies.filter(c => c.sure).map(c => c.u)] };
  }

  /** The smallest common size at which copies of K shifted by `shifts` cover K, rounded up by at most `tol`.
      This is a proof, not a sample. A copy is convex, so one that holds the three corners of a surface triangle and
      the centre of K holds everything between them. Triangles that no single copy holds are halved until one does.
      Returns Infinity as soon as the answer is sure to be above `giveUp`. */
  function coverSize(B, shifts, tol = .003, giveUp = Infinity) {
    const planes = B.planes, n = shifts.length, at0 = shifts.map(v => gauge(planes, mul(v, -1)));
    const sizesAt = p => shifts.map((v, i) => Math.max(at0[i], gauge(planes, sub(p, v)))), memo = B.P.map(p => null);
    const corner = i => memo[i] ||= [B.P[i], sizesAt(B.P[i])];
    let low = 0, high = 0;
    const seen = q => { const m = Math.min(...q[1]); if (m > low) low = m; return q; };
    const middle = (a, b) => { const p = mul(add(a[0], b[0]), .5); return seen([p, sizesAt(p)]); };
    const todo = B.F.map(f => f.v.map(i => seen(corner(i))));
    while (todo.length) {
      if (low > giveUp) return Infinity;
      const [a, b, c] = todo.pop(); let up = Infinity;
      for (let i = 0; i < n; i++) { const m = Math.max(a[1][i], b[1][i], c[1][i]); if (m < up) up = m; }
      if (up <= low + tol) { if (up > high) high = up; continue; }
      const ab = len(sub(a[0], b[0])), bc = len(sub(b[0], c[0])), ca = len(sub(c[0], a[0]));
      if (Math.max(ab, bc, ca) < 2e-3) { if (up > high) high = up; continue; }
      if (ab >= bc && ab >= ca) { const m = middle(a, b); todo.push([a, m, c], [m, b, c]); }
      else if (bc >= ca) { const m = middle(b, c); todo.push([a, b, m], [a, m, c]); }
      else { const m = middle(c, a); todo.push([a, b, m], [m, b, c]); }
    }
    return high;
  }

  /** Turn lamps into copies: slide each copy a step away along `ways` and find the step that allows the smallest size.
      Yields between steps, so a figure can spread the search over several tasks; the last value is {size, shifts}. */
  function* findCopies(ways) {
    const { B, dirs, reach } = ways; let best = { size: Infinity, shifts: null };
    // Steps get finer towards zero: a corner that is only just lit allows only a tiny step.
    for (let step = reach; step > reach * .004; step *= .88) {
      const shifts = dirs.map(d => mul(d, step)), size = coverSize(B, shifts, .01, best.size);
      if (size < best.size) best = { size, shifts };
      yield best;
    }
    best.size = coverSize(B, best.shifts, .002);
    yield best;
  }

  /** For lamps u around a ball: the point x that is worst off, and m = its least x.u. It is lit when m < 0.
      At the worst point one, two or three lamps tie, which leaves a short list of places to look.
      The best copies are then slid by -m and have size sqrt(1 - m m), in units of the radius. */
  function ballGap(us) {
    let best = { m: -2, x: null };
    const look = x => { const l = len(x); if (l < 1e-9) return; for (const s of [1 / l, -1 / l]) { const p = mul(x, s), m = Math.min(...us.map(u => dot(p, u))); if (m > best.m) best = { m, x: p }; } };
    us.forEach((a, i) => {
      look(a); look(cross(a, Math.abs(a[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
      for (let j = 0; j < i; j++) { look(add(a, us[j])); look(cross(a, us[j])); for (let k = 0; k < j; k++) look(cross(sub(us[j], a), sub(us[k], a))); }
    });
    return best;
  }

  // ------------------------------------------------------------------ John's position
  const mv = (M, v) => M.map(r => dot(r, v));
  function inv(m) {
    const [a, b, c] = m, D = dot(a, cross(b, c)), x = cross(b, c), y = cross(c, a), z = cross(a, b);
    return [0, 1, 2].map(i => [x[i] / D, y[i] / D, z[i] / D]);
  }
  /** Stretch the solid so that the largest ellipsoid inside Delta is the unit ball (Khachiyan's method on the polar). */
  function stretch(P) {
    const c = mul(P.reduce(add, [0, 0, 0]), 1 / P.length);
    P = P.map(p => sub(p, c));
    const A = body(P).DF.map(f => mul(f.n, 1 / f.h)), N = A.length, d = 3;
    let u = new Array(N).fill(1 / N), X;
    for (let it = 0; it < 20000; it++) {
      X = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      A.forEach((a, k) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) X[i][j] += u[k] * a[i] * a[j]; });
      const Xi = inv(X);
      let hi = -1, i = 0, lo = 1e9, j = 0;
      A.forEach((a, k) => { const g = dot(a, mv(Xi, a)); if (g > hi) { hi = g; i = k; } if (u[k] > 1e-12 && g < lo) { lo = g; j = k; } });
      if (hi - d < 1e-6 && d - lo < 1e-6) break;
      if (hi - d >= d - lo) { const s = (hi - d) / (d * (hi - 1)); u = u.map(q => q * (1 - s)); u[i] += s; }
      else { const s0 = (d - lo) / (d * (lo - 1)), s = Math.min(s0 > 0 ? s0 : 1e9, u[j] / (1 - u[j])); u = u.map(q => q * (1 + s)); u[j] = Math.max(0, u[j] - s); }
    }
    // The ellipsoid is {x : 3 x'Xx <= 1}; its Cholesky factor carries it to the ball.
    const S = X.map(r => r.map(q => 3 * q)), L = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) { let s = S[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j]; }
    const M = [[L[0][0], L[1][0], L[2][0]], [0, L[1][1], L[2][1]], [0, 0, L[2][2]]];
    return P.map(p => mv(M, p));
  }

  /** The fewest lamps that light every corner, with the lamps. Sampled directions, exact search over what they light. */
  function fewestLamps(B, N = 4000, seed = 3) {
    const r = rng(seed), C = B.corners, faces = C.map(i => B.planes.filter(f => at(f, B.P[i])).map(f => f.n)), best = new Map();
    for (let k = 0; k < N; k++) {
      const u = randDir(r); let m = 0, room = 9;
      faces.forEach((ns, i) => { const w = Math.min(...ns.map(n => -dot(n, u))); if (w > 1e-9) { m |= 1 << i; room = Math.min(room, w); } });
      // Of the lamps that light the same corners keep the one that does it with most room to spare.
      if (m && (!best.has(m) || best.get(m).room < room)) best.set(m, { room, u });
    }
    let sets = [...best.keys()];
    sets = sets.filter(a => !sets.some(b => b !== a && (a & b) === a));
    const full = (1 << C.length) - 1; let ans = null;
    const go = (m, picked) => {
      if (ans && picked.length >= ans.length) return;
      if (m === full) { ans = picked; return; }
      let i = 0; while (m >> i & 1) i++;
      for (const s of sets) if (s >> i & 1) go(m | s, [...picked, s]);
    };
    go(0, []);
    return ans.map(s => best.get(s).u);
  }

  const cube = () => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]);
  const shapes = {
    cube,
    /** The cube with corner (1,1,1) sliced off at depth t along each of its edges, 0 < t <= 1. */
    cutCube: t => [...cube().slice(0, 7), [1 - 2 * t, 1, 1], [1, 1 - 2 * t, 1], [1, 1, 1 - 2 * t]].filter((p, i, a) => a.findIndex(q => len(sub(p, q)) < 1e-9) === i),
    /** The cube with some corners deleted: the hull of those kept. */
    cubeOf: keep => keep.map(i => cube()[i]),
    tetra: () => [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
    octa: () => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
    pyramid: () => [[1, -.6, 1], [1, -.6, -1], [-1, -.6, 1], [-1, -.6, -1], [0, 1.2, 0]],
    prism: () => [0, 1, 2].flatMap(k => [-1, 1].map(y => [Math.cos(2 * Math.PI * k / 3), y, Math.sin(2 * Math.PI * k / 3)])),
    /** Random points spread evenly round a ball and pushed in or out, so the result looks like a cut stone. */
    pebble: (n = 13, seed = 5) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996 + r() * .9; return [q * Math.cos(a) * (.8 + r() * .45), y * (.85 + r() * .3), q * Math.sin(a) * (.8 + r() * .45)]; }); }
  };

  // ------------------------------------------------------------------ the same things in the plane
  const flat = (() => {
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, s) => [a[0] * s, a[1] * s];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1], turn = (a, b) => a[0] * b[1] - a[1] * b[0], len = a => Math.hypot(a[0], a[1]);
    /** Convex hull, counterclockwise. */
    function hull(P) {
      P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const half = Q => { const H = []; for (const p of Q) { while (H.length > 1 && turn(sub(H[H.length - 1], H[H.length - 2]), sub(p, H[H.length - 2])) <= 1e-10) H.pop(); H.push(p); } H.pop(); return H; };
      return [...half(P), ...half([...P].reverse())];
    }
    const sides = P => P.map((a, i) => { const d = sub(P[(i + 1) % P.length], a), l = len(d), n = [d[1] / l, -d[0] / l]; return { n, h: dot(n, a) }; });
    const gauge = (F, x) => { let m = 0; for (const f of F) { const t = dot(f.n, x) / f.h; if (t > m) m = t; } return m; };
    function shape(P) {
      const half = [];
      for (const x of P) for (const y of P) if (x !== y) half.push(mul(sub(x, y), .5));
      const D = hull(half);
      return { P, F: sides(P), D, DF: sides(D) };
    }
    const norm = (S, v) => gauge(S.DF, v);
    /** A longest chord parallel to d. One end can always be taken at a corner. */
    function chord(S, d) {
      const T = 2 / norm(S, d);
      for (const p of S.P) for (const s of [1, -1]) { const q = add(p, mul(d, s * T)); if (gauge(S.F, q) < 1 + 1e-7) return s > 0 ? [p, q] : [q, p]; }
      throw new Error('no chord');
    }
    /** The lemma step by step, so a figure can show each fraction with its chord. */
    function coverArc(S, arc) {
      let v = arc[0], zeta = 0; const steps = [];
      for (let r = 0; r + 1 < arc.length; r++) {
        const d = sub(arc[r + 1], arc[r]);
        if (len(d) < 1e-9) continue;
        const z = norm(S, d) / 2, c = chord(S, d);
        v = sub(v, mul(c[0], z)); zeta += z; steps.push({ from: arc[r], to: arc[r + 1], z, chord: c });
      }
      return { v, zeta, steps };
    }
    /** Smallest t with x/t in the square of half-side 1 whose corners are rounded with radius r. */
    function roundGauge(r, x) {
      const a = Math.abs(x[0]), b = Math.abs(x[1]), m = Math.max(a, b), c = 1 - r;
      if (Math.min(a, b) <= c * m || r === 0) return m;
      const A = 2 * c * c - r * r, B = -2 * c * (a + b), C = a * a + b * b;
      if (Math.abs(A) < 1e-12) return -C / B;
      const D = Math.sqrt(Math.max(0, B * B - 4 * A * C));
      return Math.min(...[(-B - D) / (2 * A), (-B + D) / (2 * A)].filter(t => t >= m - 1e-9));
    }
    return { sub, add, mul, dot, len, turn, hull, sides, gauge, shape, norm, chord, coverArc, roundGauge };
  })();

  return { sub, add, mul, dot, cross, len, unit, rng, randDir, hull, edges, body, gaugeK, norm, rimEdges, rimLength, averageRim, fourWidths, rimLoop, split, chord, coverArc, lights, eightLamps, coverSize, findCopies, ballGap, stretch, fewestLamps, shapes, flat, mv };
});
