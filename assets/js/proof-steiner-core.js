/* The mathematics behind "The most a crossroads in an empty field can save". No drawing and no page here, so the
   same file runs in the page (window.SteinerCore), in a web worker (the message handler at the end) and in node for
   the checks in _tools/proof-steiner. Points are [x, y] with y up. Junctions are named 's0', 's1', ..., towns 0, 1, ... */
(function (root) {
  'use strict';
  const R3 = Math.sqrt(3);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, s) => [a[0] * s, a[1] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], cross = (a, b) => a[0] * b[1] - a[1] * b[0], len = a => Math.hypot(a[0], a[1]), dist = (a, b) => len(sub(a, b));
  const rot = (a, t) => [a[0] * Math.cos(t) - a[1] * Math.sin(t), a[0] * Math.sin(t) + a[1] * Math.cos(t)], left90 = a => [-a[1], a[0]];
  // A small seeded generator, so a roll of the dice can be repeated in a test.
  const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Groups that can be merged, for "are these two towns joined yet?"
  const groups = n => { const p = [...Array(n).keys()], find = x => p[x] === x ? x : (p[x] = find(p[x])); return { find, join(a, b) { a = find(a); b = find(b); if (a === b) return false; p[a] = b; return true; } }; };

  // ---- links between towns only -----------------------------------------------------------------------------------
  // Shortest spanning tree over the links offered (all pairs unless told otherwise): take the shortest link that joins two groups.
  function mst(P, allowed, weigh = d => d) {
    const all = []; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (!allowed || allowed(i, j)) { const d = dist(P[i], P[j]); all.push([i, j, weigh(d), d]); }
    all.sort((a, b) => a[2] - b[2]); const g = groups(P.length), edges = []; let length = 0;
    for (const [i, j, , d] of all) if (g.join(i, j)) { edges.push([i, j]); length += d; }
    return { length, edges };
  }

  // ---- three towns: the point of Fermat and Torricelli --------------------------------------------------------------
  function fermat(A, B, C) {
    const P = [A, B, C];
    for (let i = 0; i < 3; i++) { const u = sub(P[(i + 1) % 3], P[i]), v = sub(P[(i + 2) % 3], P[i]); if (dot(u, v) <= -.5 * len(u) * len(v)) return { point: P[i], length: len(u) + len(v), corner: i }; }
    // Build an equilateral triangle outwards on two sides; the lines from its tips to the far corners cross at the point.
    const s = Math.sign(cross(sub(B, A), sub(C, A))), X = add(A, rot(sub(B, A), -s * Math.PI / 3)), Y = add(B, rot(sub(C, B), -s * Math.PI / 3));
    const d1 = sub(X, C), d2 = sub(Y, A), t = cross(sub(A, C), d2) / cross(d1, d2);
    return { point: add(C, mul(d1, t)), length: dist(C, X), corner: -1 };
  }

  // ---- the exact shortest network, for a handful of towns -------------------------------------------------------------
  // Melzak's construction: two branches that meet at a junction can be replaced by the tip of the equilateral triangle
  // on their ends. Try every way to pair towns up, keep what can be built, then glue pieces that share a town.
  function smt(P) {
    const n = P.length; if (n < 2) return { length: 0, edges: [], steiner: [] };
    const N = 1 << n, branches = Array(N); for (let i = 0; i < n; i++) branches[1 << i] = [{ pt: P[i], t: i }];
    const tip = (a, b) => add(a, rot(sub(b, a), Math.PI / 3));
    const get = m => {
      if (branches[m]) return branches[m]; const out = [];
      for (let s = (m - 1) & m; s; s = (s - 1) & m) for (const a of get(s)) for (const b of get(m ^ s)) if (dist(a.pt, b.pt) > 1e-9) out.push({ pt: tip(a.pt, b.pt), L: a, R: b });
      return branches[m] = out;
    };
    // Put the real junction back for branch b as seen from q; false when it would fall in the wrong place.
    const unfold = (b, q, name, S, E) => {
      if (b.t !== undefined) { E.push([name, b.t]); return true; }
      const A = b.L.pt, B = b.R.pt, X = b.pt, O = mul(add(add(A, B), X), 1 / 3), d = sub(q, X), l = len(d); if (l < 1e-9) return false;
      const e = mul(d, 1 / l), t = 2 * dot(sub(O, X), e); if (!(t > 1e-9) || t > l - 1e-9) return false;
      const s = add(X, mul(e, t)); if (cross(sub(B, A), sub(s, A)) >= -1e-9 || dist(s, A) < 1e-9 || dist(s, B) < 1e-9) return false;
      const id = 's' + S.length; S.push(s); E.push([name, id]); return unfold(b.L, s, id, S, E) && unfold(b.R, s, id, S, E);
    };
    const full = Array(N).fill(null), best = Array(N).fill(null);
    for (let m = 1; m < N; m++) {
      const T = []; for (let i = 0; i < n; i++) if (m >> i & 1) T.push(i);
      if (T.length < 2) continue;
      if (T.length === 2) { full[m] = { length: dist(P[T[0]], P[T[1]]), edges: [[T[0], T[1]]], steiner: [] }; continue; }
      let shortest = mst(T.map(i => P[i])).length; const r = T[0];
      for (const b of get(m ^ 1 << r)) { const l = dist(b.pt, P[r]); if (l >= shortest - 1e-12) continue; const S = [], E = []; if (unfold(b, P[r], r, S, E)) { shortest = l; full[m] = { length: l, edges: E, steiner: S }; } }
    }
    for (let i = 0; i < n; i++) best[1 << i] = { length: 0, parts: [] };
    for (let m = 1; m < N; m++) {
      if (best[m] && !(m & m - 1)) continue;
      let b = full[m] ? { length: full[m].length, parts: [full[m]] } : { length: Infinity };
      for (let s = (m - 1) & m; s; s = (s - 1) & m) { const f = full[s]; if (!f) continue; const rest = m ^ s; for (let i = 0; i < n; i++) if (s >> i & 1) { const o = best[rest | 1 << i]; if (o && f.length + o.length < b.length - 1e-13) b = { length: f.length + o.length, parts: [f, ...o.parts] }; } }
      best[m] = b;
    }
    const S = [], E = [], shift = (v, by) => typeof v === 'string' ? 's' + (+v.slice(1) + by) : v;
    for (const f of best[N - 1].parts) { const by = S.length; S.push(...f.steiner); for (const [a, b] of f.edges) E.push([shift(a, by), shift(b, by)]); }
    return { length: best[N - 1].length, edges: E, steiner: S, parts: best[N - 1].parts.length };
  }
  const at = (T, v) => typeof v === 'string' ? T.steiner[+v.slice(1)] : T.P[v];

  // One step of the hunt for a low ratio. Each road pulls its towns along itself, so the slope of both lengths is known
  // from the two networks. The best sets have many links of equal length, where the spanning tree can jump from one to
  // another, so its pull is averaged over a few trees that are nearly as short.
  function hunt(P, step, rng, apart) {
    const S = smt(P), M = mst(P).length, T = { P, steiner: S.steiner }, q = S.length / M, G = P.map(() => [0, 0]), blur = 8, flat = q > 1 - 1e-9;
    const pull = (a, b, w) => { const A = at(T, a), B = at(T, b), d = dist(A, B) || 1, e = mul(sub(A, B), w / d); if (typeof a === 'number') G[a] = add(G[a], e); if (typeof b === 'number') G[b] = sub(G[b], e); };
    S.edges.forEach(([a, b]) => pull(a, b, 1 / M));
    for (let k = 0; k < blur; k++) mst(P, null, d => d * (1 + step * rng())).edges.forEach(([a, b]) => pull(a, b, -q / M / blur));
    let best = null;
    for (let k = 0; k < 5; k++) {
      const go = [2, 1, .5, 1, 0][k], shake = [0, 0, 0, .6, flat ? 6 : 1][k] * step, R = P.map((p, i) => add(p, add(mul(G[i], -step * go), [(rng() - .5) * shake, (rng() - .5) * shake])));
      if (R.some((a, i) => R.some((b, j) => j > i && dist(a, b) < apart)) || R.some(p => p[0] < 0 || p[0] > 1.6 || p[1] < 0 || p[1] > 1)) continue;
      const r = smt(R).length / mst(R).length; if ((r < q - 1e-9 || flat && k === 4) && (!best || r < best.ratio)) best = { P: R, ratio: r };
    }
    return best || { P, ratio: q, stuck: true };
  }

  // ---- the region of the 1990 argument, for one small family of towns ------------------------------------------------
  // Junction at the origin. Town p slides down its road from (0, t). While t > 0 the four towns span one region. At
  // t = 0 the network falls into two pieces, and "the union of the pieces' regions" is a triangle and a bare line.
  function jump(t, keep) {
    const D = k => [Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6)], s2 = mul(D(7), .1), p = [0, t], A = add(s2, mul(D(5), .45)), B = add(s2, mul(D(9), .45)), C = D(11), P = [p, A, B, C];
    const split = t <= 0 && !keep; // then the straight link from B to C leaves the region, and so does A to C
    const inner = mst(P, (i, j) => !(split && j === 3 && i > 0));
    return { P, steiner: [[0, 0], s2], edges: t > 0 ? [[0, 's0'], ['s0', 's1'], ['s0', 3], ['s1', 1], ['s1', 2]] : [[0, 's1'], [0, 3], ['s1', 1], ['s1', 2]], regions: split ? [[0, 1, 2], [0, 3]] : [[0, 1, 2, 3]], inner, plain: mst(P), split };
  }

  // ---- Zeng's proof: fold, stretch, round ---------------------------------------------------------------------------
  // T = {P, steiner, edges} is a network in which every town is the end of one road and every junction has three.
  function contour(T) {
    const pos = v => at(T, v), nb = new Map(); for (const [a, b] of T.edges) for (const [u, v] of [[a, b], [b, a]]) { if (!nb.has(u)) nb.set(u, []); nb.get(u).push(v); }
    for (const [u, l] of nb) { const ang = v => { const d = sub(pos(v), pos(u)); return Math.atan2(d[1], d[0]); }; l.sort((a, b) => ang(a) - ang(b)); }
    // Walk once around the outside of the tree. Each stretch from town to town is the inner border of one panel.
    const order = [], paths = []; let u = 0, v = nb.get(0)[0], path = [0];
    for (;;) { path.push(v); if (typeof v === 'number') { order.push(path[0]); paths.push(path); if (v === 0) break; path = [v]; u = v; v = nb.get(v)[0]; continue; } const l = nb.get(v), k = l.indexOf(u); u = v; v = l[(k + 1) % l.length]; }
    return { order, paths, pos, nb };
  }
  // Give each panel the slope that makes every road a crease of sharpness exactly 1.
  function lift(T) {
    const c = contour(T), { pos, paths, order } = c, n = order.length, out = order.map(p => { const q = sub(pos(p), pos(c.nb.get(p)[0])); return mul(q, 1 / len(q)); });
    const y = [[0, 0]]; for (let i = 1; i < n; i++) y.push(add(y[i - 1], left90(out[i])));
    const k = [-dot(y[0], pos(order[0]))]; for (let i = 1; i < n; i++) k.push(k[i - 1] + dot(sub(y[i - 1], y[i]), pos(order[i])));
    const h = new Map(); paths.forEach((p, i) => p.forEach(v => h.set(v, dot(y[i], pos(v)) + k[i])));
    return { ...c, y, k, h, out };
  }
  const crossing = (a, b, c, d) => { const o = (p, q, r) => cross(sub(q, p), sub(r, p)); return o(a, b, c) * o(a, b, d) < -1e-12 && o(c, d, a) * o(c, d, b) < -1e-12; };
  // True when the panels do not overlap and the picture can be drawn on a flat sheet.
  function drawable(T, F) {
    const Q = F.order.map(F.pos), n = Q.length; let A = 0; for (let i = 0; i < n; i++) A += cross(Q[i], Q[(i + 1) % n]); if (A <= 1e-9) return false;
    for (let i = 0; i < n; i++) {
      const a = Q[i], b = Q[(i + 1) % n], ab = sub(b, a);
      for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && crossing(a, b, Q[j], Q[(j + 1) % n])) return false;
      for (const [u, v] of T.edges) if (crossing(a, b, F.pos(u), F.pos(v))) return false;
      for (let j = 0; j < n; j++) if (j !== i && j !== (i + 1) % n) { const t = dot(sub(Q[j], a), ab) / dot(ab, ab); if (t > 0 && t < 1 && Math.abs(cross(sub(Q[j], a), ab)) < 1e-9) return false; }
    }
    return true;
  }
  function triangulate(Q) {
    const I = [...Q.keys()], T = []; let guard = 0;
    while (I.length > 3 && guard++ < 999) for (let k = 0; k < I.length; k++) {
      const a = I[(k + I.length - 1) % I.length], b = I[k], c = I[(k + 1) % I.length]; if (cross(sub(Q[b], Q[a]), sub(Q[c], Q[a])) <= 1e-12) continue;
      if (I.some(p => p !== a && p !== b && p !== c && cross(sub(Q[b], Q[a]), sub(Q[p], Q[a])) >= -1e-12 && cross(sub(Q[c], Q[b]), sub(Q[p], Q[b])) >= -1e-12 && cross(sub(Q[a], Q[c]), sub(Q[p], Q[c])) >= -1e-12)) continue;
      T.push([a, b, c]); I.splice(k, 1); break;
    }
    T.push([...I]); return T;
  }
  const slope = (Q, z, [a, b, c]) => { const u = sub(Q[b], Q[a]), v = sub(Q[c], Q[a]), D = cross(u, v), p = z[b] - z[a], q = z[c] - z[a]; return [(p * v[1] - q * u[1]) / D, (q * u[0] - p * v[0]) / D]; };
  // The taut sheet: start from any triangles over the rim and flip every crease that bends the wrong way.
  function envelope(Q, z) {
    const T = triangulate(Q); let flips = 0;
    for (let again = true; again && flips < 9999;) {
      again = false;
      for (let i = 0; i < T.length && !again; i++) for (let j = i + 1; j < T.length && !again; j++) {
        const s = T[i].filter(v => T[j].includes(v)); if (s.length !== 2) continue;
        const a = T[i].find(v => !s.includes(v)), b = T[j].find(v => !s.includes(v)), [p, q] = s, g = slope(Q, z, T[i]); if (z[b] >= z[p] + dot(g, sub(Q[b], Q[p])) - 1e-11) continue;
        if (!crossing(Q[a], Q[b], Q[p], Q[q])) throw Error('a flip that cannot be made'); // Lemma 3.3 of the paper rules this out
        const turn = t => cross(sub(Q[t[1]], Q[t[0]]), sub(Q[t[2]], Q[t[0]])) > 0 ? t : [t[0], t[2], t[1]]; T[i] = turn([a, b, p]); T[j] = turn([a, b, q]); flips++; again = true;
      }
    }
    return T;
  }
  // Everything the fold and dice figures need: faces (triangles, then outer panels) with their slopes, and all creases.
  function sheet(T) {
    const F = lift(T), Q = F.order.map(F.pos), z = F.order.map(v => F.h.get(v)), n = Q.length, tris = envelope(Q, z);
    const faces = [...tris.map(t => ({ tri: t, v: slope(Q, z, t) })), ...F.y.map((y, i) => ({ ext: i, v: y }))], edges = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const f = []; tris.forEach((t, k) => { if (t.includes(i) && t.includes(j)) f.push(k); }); if (!f.length) continue;
      if (f.length === 1) f.push(tris.length + (j === i + 1 ? i : j)); const d = dist(Q[i], Q[j]); edges.push({ i, j, d, f, dv: dist(faces[f[0]].v, faces[f[1]].v) });
    }
    return { ...F, T, Q, z, tris, faces, edges };
  }
  // The triangular lattice all panel slopes lie on, and a slope as a mix of its three nearest points.
  function lattice(H) {
    const w = sub(H.y[1], H.y[0]), w2 = rot(w, Math.PI / 3), D = cross(w, w2);
    const mix = v => {
      const r = cross(v, w2) / D, s = cross(w, v) / D, i = Math.floor(r + 1e-9), j = Math.floor(s + 1e-9), a = r - i, b = s - j;
      const L = a + b <= 1 ? [[i, j, 1 - a - b], [i + 1, j, a], [i, j + 1, b]] : [[i + 1, j + 1, a + b - 1], [i + 1, j, 1 - b], [i, j + 1, 1 - a]]; return new Map(L.filter(x => x[2] > 1e-9).map(x => [x[0] + ',' + x[1], x[2]]));
    };
    return { mix, at: k => { const [r, s] = k.split(',').map(Number); return add(mul(w, r), mul(w2, s)); }, w, w2 };
  }
  const pick = (m, u) => { let t = 0, last; for (const v of m.values()) t += v; u *= t; for (const [k, v] of m) { last = k; if ((u -= v) < 0) return k; } return last; };
  const linked = (n, edges) => { const g = groups(n); let c = n; for (const e of edges) if (g.join(e.i, e.j)) c--; return c === 1; };
  // Odds that a crease survives a fair roll.
  const odds = (H, e, lat = lattice(H)) => { const a = lat.mix(H.faces[e.f[0]].v), b = lat.mix(H.faces[e.f[1]].v); let same = 0; for (const [k, v] of a) same += Math.min(v, b.get(k) || 0); return 1 - same; };
  // One roll. Go from face to face; a face copies its neighbour's corner as often as its own odds allow.
  function roll(H, rng) {
    const lat = lattice(H), M = H.faces.map(f => lat.mix(f.v)), z = Array(M.length).fill(null), nb = M.map(() => []); H.edges.forEach(e => { nb[e.f[0]].push(e.f[1]); nb[e.f[1]].push(e.f[0]); });
    z[0] = pick(M[0], rng()); const todo = [0];
    while (todo.length) {
      const p = todo.pop();
      for (const c of nb[p]) if (z[c] === null) {
        const a = z[p], pa = M[p].get(a), stay = Math.min(pa, M[c].get(a) || 0) / pa;
        if (rng() < stay) z[c] = a; else { const rest = new Map(); for (const [k, v] of M[c]) { const r = v - Math.min(v, M[p].get(k) || 0); if (r > 1e-12) rest.set(k, r); } z[c] = rest.size ? pick(rest, rng()) : a; }
        todo.push(c);
      }
    }
    const keep = H.edges.filter(e => z[e.f[0]] !== z[e.f[1]]); return { corners: z, keep, length: keep.reduce((s, e) => s + e.d, 0), linked: linked(H.Q.length, keep) };
  }
  // The cheat: the same odds for each road, but a separate coin for each.
  function coins(H, rng) { const lat = lattice(H), keep = H.edges.filter(e => rng() < odds(H, e, lat)); return { corners: null, keep, length: keep.reduce((s, e) => s + e.d, 0), linked: linked(H.Q.length, keep) }; }
  const average = H => { const lat = lattice(H); return H.edges.reduce((s, e) => s + e.d * odds(H, e, lat), 0); };

  // ---- Bardamov's jars on a triangular lattice ------------------------------------------------------------------------
  const spot = (r, s) => [r + s / 2, s * R3 / 2];
  // How high the tent over each nearby lattice point stands above X: three weights that add up to 1.
  function tents(X) { const s = X[1] * 2 / R3, r = X[0] - s / 2, i = Math.floor(r + 1e-12), j = Math.floor(s + 1e-12), a = r - i, b = s - j; return a + b <= 1 ? [[i, j, 1 - a - b], [i + 1, j, a], [i, j + 1, b]] : [[i + 1, j + 1, a + b - 1], [i + 1, j, 1 - b], [i, j + 1, 1 - a]]; }
  // Walk from X to Y in steps of 1/200 and let every jar keep the highest tent value it has seen. Returns the water added.
  function pour(jars, X, Y) {
    const d = dist(X, Y), n = Math.max(1, Math.ceil(d * 200)); let gain = 0;
    for (let k = 0; k <= n; k++) for (const [i, j, w] of tents(add(X, mul(sub(Y, X), k / n)))) { const id = i + ',' + j, old = jars.get(id) || 0; if (w > old + 1e-12) { jars.set(id, w); gain += w - old; } }
    return gain;
  }

  // Sets of towns whose shortest network is one piece with a crossroads for every bend.
  const sets = { three: [[.28, .1], [1.32, .16], [.72, .92]], four: [[.2, .2], [1.4, .2], [1.4, .8], [.2, .8]], five: [[1.1108, .8772], [.0355, .9666], [.022, .2191], [1.0784, .1381], [1.5169, .3905]], six: [[1.471, .1297], [.1741, .8791], [1.4095, .9035], [.765, .2809], [.778, .9083], [.2108, .5793]] };

  // The three offices of figure 1. The cities are a flat triangle with the great-circle sides 589, 711 and 746 miles;
  // MILE is how many miles one map unit stands for. The corner C of `wide` measures 138 degrees.
  const MILE = 560, cities = (() => { const a = 711 / MILE, b = 589 / MILE, c = 746 / MILE, x = (b * b + c * c - a * a) / (2 * c); return [[.13, .02], [.13 + c, .02], [.13 + x, .02 + Math.sqrt(b * b - x * x)]]; })();
  const offices = { MILE, equal: [[.3, .08], [1.3, .08], [.8, .08 + R3 / 2]], cities, wide: [[.12, .22], [1.48, .3], [.74, .52]] };
  // The angle at b between a and c, in degrees.
  const angle = (a, b, c) => Math.acos(Math.max(-1, Math.min(1, dot(sub(a, b), sub(c, b)) / (dist(a, b) * dist(c, b) || 1)))) * 180 / Math.PI;

  const api = { sets, offices, angle, R3, sub, add, mul, dot, cross, len, dist, rot, left90, random, mst, fermat, smt, at, hunt, jump, contour, lift, drawable, triangulate, envelope, slope, sheet, lattice, odds, roll, coins, average, linked, crossing, spot, tents, pour };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SteinerCore = api;

  // In a worker: solve on request, or run a hunt and report each improvement.
  if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage) {
    let run = 0;
    self.onmessage = ({ data }) => {
      if (data.stop) { run++; return; }
      if (data.solve) { const s = smt(data.solve), m = mst(data.solve); self.postMessage({ id: data.id, P: data.solve, smt: s, mst: m }); return; }
      const me = ++run, rng = random(data.seed || 1), end = Date.now() + 14000; let P = data.hunt, step = .1, tries = 0, best = null, kicks = 7;
      const go = () => {
        if (me !== run) return; const began = Date.now(); let r, done = false, few = P.length < 4 ? 1 : 3; // slow enough to watch
        do {
          r = hunt(P, step, rng, data.apart); tries++; P = r.P; step = r.stuck ? step * .8 : Math.min(.12, step * 1.15); if (!best || r.ratio < best.ratio) best = { P, ratio: r.ratio };
          if (step > 2e-4) continue;
          // At the bottom of a valley. If it is not the deepest one possible, kick the towns about and go down again.
          if (best.ratio < R3 / 2 + 2e-5 || !kicks--) { done = true; P = best.P; break; }
          P = best.P.map(p => [Math.min(1.55, Math.max(.05, p[0] + (rng() - .5) * .5)), Math.min(.95, Math.max(.05, p[1] + (rng() - .5) * .5))]); step = .1;
          if (P.some((a, i) => P.some((b, j) => j > i && dist(a, b) < data.apart))) P = best.P;
        } while (--few && Date.now() - began < 25);
        if (!done && Date.now() > end) { done = true; P = best.P; }
        self.postMessage({ hunting: true, done, P, smt: smt(P), mst: mst(P) }); if (!done) setTimeout(go, 30);
      };
      go();
    };
  }
})(typeof self !== 'undefined' ? self : this);
