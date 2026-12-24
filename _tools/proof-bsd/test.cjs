// Checks assets/js/proof-bsd-core.js against values computed separately in Python (exact fractions, wider quadrature)
// and against the LMFDB and the published list of congruent numbers. Run: node _tools/proof-bsd/test.cjs
const assert = require('node:assert/strict'), B = require('../../assets/js/proof-bsd-core.js');
const near = (a, b, e, why) => assert.ok(Math.abs(a - b) <= e, `${why}: ${a} should be ${b}`);
const lists = {}, P = B.primes(10000);
for (const [k, c] of Object.entries(B.CURVES)) lists[k] = P.map(p => [p, B.ap(c.E, p)]);

// the 1958 product at 10², 10³, 10⁴ and its fitted slopes to 10³ and 10⁴ (a product over all primes, bad ones as p + 1 − a_p)
const slopes = { '11a': [-.07, .03], '37a': [1.13, 1.10], '389a': [2.17, 2.28], '5077a': [3.77, 2.90], '234446a': [4.07, 4.88] };
for (const k in slopes) { const f = B.product(B.CURVES[k].N, lists[k]); [1e3, 1e4].forEach((X, i) => near(B.slope(f, X).m, slopes[k][i], .02, k + ' slope to ' + X)); }
// the weighted sum
const S = { '11a': [3.481, 5.851, 8.285], '37a': [9.179, 20.471, 35.647], '389a': [12.830, 31.792, 58.824], '5077a': [16.260, 42.164, 81.224], '234446a': [17.453, 50.471, 98.342] };
for (const k in S) [4, 6, 8].forEach((T, i) => near(B.weighted(B.CURVES[k].N, T, lists[k]), S[k][i], 6e-4, k + ' S ' + T));
for (const k in S) for (let T = 2.4; T < 9.2; T += .05) assert.equal(Math.abs(Math.round(B.estimate(B.CURVES[k].N, T, lists[k]))), B.CURVES[k].rank, k + ' at ' + T);
// triangles
const C = '5,6,7,13,14,15,21,22,23,29,30,31,34,37,38,39,41,46,47,53,55,61,62,65,69,70,71,77,78,79,85,86,87,93,94,95,101,102,103,109,110,111,118,119';
const free = []; for (let n = 1; n <= 120; n++) if (B.squarefree(n) === n) free.push(n);
assert.equal(free.filter(n => { const [a, b] = B.tunnell(n); return a === 2 * b; }).join(), C);
const h = B.huntTo(B.hunt(120, 2000), 2000); assert.equal(h.first.size, 28); for (const n of h.first.keys()) assert.ok(C.split(',').includes(String(n)));
assert.deepEqual(h.first.get(5), [5, 4]);
const good = (n, t) => { const [a, b, c] = t, sq = f => [f[0] * f[0], f[1] * f[1]]; const [x, y, z] = [a, b, c].map(sq); assert.equal((x[0] * y[1] + y[0] * x[1]) * z[1], z[0] * x[1] * y[1]); assert.equal(a[0] * b[0], 2n * BigInt(n) * a[1] * b[1]); };
for (const [n, [s, t]] of h.first) good(n, B.triangle(n, s, t));
good(53, B.triangle(53, 1873180325, 1158313156));
// the crystal
const L = B.lattice(6); assert.equal(L.length, 268);
assert.equal([...new Set(L.filter(p => p.whole).map(p => Number(p.P[0][0])))].sort((a, b) => a - b).join(), '-3,-2,-1,0,1,2,3,4,8,11,14,21,37,52,93,342,406,816');
assert.equal(L.filter(p => p.whole).length, 36); assert.ok(Math.max(...L.filter(p => p.whole).map(p => p.h)) < 3.3535);
for (const { P: [x, y] } of L) { const m = (a, b) => B.frac(a[0] * b[0], a[1] * b[1]), a = (p, q) => B.frac(p[0] * q[1] + q[0] * p[1], p[1] * q[1]); assert.deepEqual(a(m(y, y), y), a(a(m(x, m(x, x)), m([-7n, 1n], x)), [6n, 1n])); }
// L at the centre: leading coefficients (LMFDB), and winding number = rank
const lead = { '11a': .2538418609, '37a': .3059997738, '389a': .7593165003, '5077a': 1.7318499001, '234446a': 8.9438473959 };
const zeros = { '11a': [6.36261, 8.60354], '37a': [5.00317, 6.87039], '389a': [2.8761, 4.4169, 5.7934], '5077a': [2.05247, 3.26244, 4.47055, 4.75443, 6.01192], '234446a': [1.73353, 2.33521, 3.04516, 3.58968] };
for (const k in lead) {
  const c = B.CURVES[k], q = B.completed(c, lists[k]), r = c.rank; let j = 0;
  for (let i = 0; i < q.v.length; i++) j += q.w[i] * q.v[i] ** r;
  for (let i = 1; i <= r; i++) j /= i;
  near(2 * j * 2 * Math.PI / Math.sqrt(c.N), lead[k], 1e-6, k + ' leading coefficient');
  let turn = 0, was = 0; for (let i = 0; i <= 720; i++) { const t = i * Math.PI / 360, [x, y] = B.Lambda(q, Math.cos(t), Math.sin(t)), now = Math.atan2(y, x); if (i) turn += Math.atan2(Math.sin(now - was), Math.cos(now - was)); was = now; }
  near(turn / 2 / Math.PI, r, 1e-9, k + ' turns');
  for (const g of zeros[k]) { const f = y => B.Lambda(q, 0, y)[c.sign === 1 ? 0 : 1]; assert.ok(f(g - 1e-3) * f(g + 1e-3) < 0, k + ' zero at ' + g); }
}
// disguises
assert.deepEqual(B.rootsMod([1, 0, -2], 7), [3, 4]); assert.deepEqual(B.rootsMod([1, 0, -2], 5), []);
const Q = B.primes(3000).filter(p => p > 50), full = f => Q.filter(p => B.rootsMod(f, p).length === f.length - 1).length / Q.length;
near(full([2, -3]), 1, 0, '3/2'); near(full([1, 0, -2]), .492, 1e-3, 'root 2'); near(full([1, 0, 0, -2]), .159, 1e-3, 'cube root 2'); near(full([1, 0, -3, -1]), .335, 1e-3, '2cos40'); near(full([1, 0, 0, 0, 1]), .239, 1e-3, 'x^4+1'); near(full([1, 0, 0, 0, -1, -1]), .002, 1e-3, 'quintic');
// what the text and the figures say
const P5 = B.CURVES['5077a']; assert.equal(B.pointsMod(P5.E, 5).length + 1, 10);
for (const c of Object.values(B.CURVES)) for (const p of B.primes(60)) assert.equal(B.pointsMod(c.E, p).length + 1, p + 1 - B.ap(c.E, p));
const reach = k => new Set(L.filter(p => p.whole && (k > 2 || !p.v[0]) && (k > 1 || !p.v[1])).map(p => p.P[0][0])).size; assert.deepEqual([1, 2, 3].map(reach), [1, 6, 18]);
const round = X => Object.keys(slopes).map(k => Math.round(Math.abs(B.slope(B.product(B.CURVES[k].N, lists[k]), X).m))); assert.deepEqual(round(1e3), [0, 1, 2, 4, 4]); assert.deepEqual(round(1e4), [0, 1, 2, 3, 5]);
assert.equal(B.primes(54).length, 16); assert.equal(free.length, 75); assert.deepEqual(B.tunnell(34), [8, 4]);
const D = B.primes(3000).filter(p => p > 3), all = f => D.filter(p => B.rootsMod(f, p).length === f.length - 1).length; assert.equal(D.length, 428); assert.deepEqual([[2, -3], [1, 0, -2], [1, 0, 0, -2], [1, 0, -3, 1], [1, 0, 0, 0, -1, -1]].map(all), [428, 210, 68, 142, 1]);
console.log('all checks passed');
