#!/usr/bin/env node
/* Checks the mathematics the figures run on: node _tools/proof-steiner/check.cjs */
const S = require('../../assets/js/proof-steiner-core.js'), assert = require('assert'), rng = S.random(4), near = (a, b, e = 1e-9, m) => assert(Math.abs(a - b) < e, `${m || ''} ${a} is not ${b}`);
const lat = l => l.map(p => S.spot(...p)), ratio = P => S.smt(P).length / S.mst(P).length;
// Known values.
near(ratio(lat([[0, 0], [1, 0], [0, 1]])), S.R3 / 2); near(S.smt([[0, 0], [1, 0], [1, 1], [0, 1]]).length, 1 + S.R3);
near(ratio(lat([[0, 0], [1, 0], [0, 1], [1, 1], [2, 0]])), S.R3 / 2); near(ratio(lat([[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [2, 1], [3, 0]])), S.R3 / 2);
near(ratio(lat([[0, 0], [1, 0], [0, 1], [1, 1]])), .881917, 1e-6); near(ratio(lat([[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [2, 1]])), .87178, 1e-6);
const ring = n => Array.from({ length: n }, (_, k) => [Math.cos(k * 2 * Math.PI / n), Math.sin(k * 2 * Math.PI / n)]); near(ratio(ring(5)), .972789, 1e-6); near(ratio(ring(6)), 1);
near(S.fermat([0, 0], [3, 0], [0, 4]).length, 6.766433, 1e-6);
// Figure 1: the cities give 1,300 and 1,176 miles, and the wide corner is wider than 120 degrees, so no empty office helps.
{ const o = S.offices, w = S.fermat(...o.wide); assert(S.angle(o.wide[0], o.wide[2], o.wide[1]) > 125 && w.corner === 2); near(w.length, S.mst(o.wide).length); near(S.mst(o.cities).length * o.MILE, 1300, 1e-6); near(S.fermat(...o.cities).length * o.MILE, 1176, .5); near(S.fermat(...o.equal).length / S.mst(o.equal).length, S.R3 / 2); }
// The solver against a different method: relax every shape of tree for four towns by averaging, which can only be too long.
const relax = (P, [a, b, c, d]) => { let s = S.mul(S.add(P[a], P[b]), .5), t = S.mul(S.add(P[c], P[d]), .5); const mean = L => { let w = 0, x = [0, 0]; for (const [p, q] of L) { const k = 1 / Math.max(1e-12, S.dist(p, q)); w += k; x = S.add(x, S.mul(q, k)); } return S.mul(x, 1 / w); }; for (let k = 0; k < 4000; k++) { s = mean([[s, P[a]], [s, P[b]], [s, t]]); t = mean([[t, P[c]], [t, P[d]], [t, s]]); } return S.dist(s, P[a]) + S.dist(s, P[b]) + S.dist(s, t) + S.dist(t, P[c]) + S.dist(t, P[d]); };
for (let k = 0; k < 60; k++) { const P = Array.from({ length: 4 }, () => [rng(), rng()]), r = Math.min(relax(P, [0, 1, 2, 3]), relax(P, [0, 2, 1, 3]), relax(P, [0, 3, 1, 2])), s = S.smt(P).length; assert(r > s - 1e-9 && r < s + .05); }
let low = 1; for (let k = 0; k < 4000; k++) low = Math.min(low, ratio(Array.from({ length: 3 + k % 3 }, () => [rng(), rng()]))); assert(low >= S.R3 / 2 - 1e-12);
let P = [[.2, .2], [1.1, .3], [.6, .8], [.9, .9], [1.4, .7]], step = .1; for (let k = 0; k < 900 && step > 1e-4; k++) { const r = S.hunt(P, step, rng, .08); if (r.stuck) step *= .8; else { P = r.P; step *= 1.15; } } const hunted = ratio(P); assert(hunted >= S.R3 / 2 - 1e-12);
// The jump in the inner spanning tree.
near(S.jump(1e-6).inner.length, 1.9675, 2e-4); near(S.jump(0).inner.length, 2.0149, 1e-4); near(S.jump(0, true).inner.length, 1.9675, 1e-4); near(S.jump(.4).inner.length, 2.2588, 1e-4);
// Fold, stretch and roll on random networks grown with 120 degree corners.
const D = k => [Math.cos(.2 + k * Math.PI / 3), Math.sin(.2 + k * Math.PI / 3)];
function grow(n) { const st = [[0, 0]], E = [], open = [[0, 0], [0, 2], [0, 4]], P = []; while (st.length < n - 2) { const [v, k] = open.splice(Math.floor(rng() * open.length), 1)[0]; st.push(S.add(st[v], S.mul(D(k), .25 + rng()))); const w = st.length - 1; E.push(['s' + v, 's' + w]); open.push([w, (k + 1) % 6], [w, (k + 5) % 6]); } for (const [v, k] of open) { P.push(S.add(st[v], S.mul(D(k), .15 + rng()))); E.push(['s' + v, P.length - 1]); } return { P, steiner: st, edges: E }; }
let trees = 0, rolls = 0, broken = 0;
while (trees < 400) {
  const T = grow(3 + Math.floor(rng() * 8)), pos = v => S.at(T, v); if (T.edges.some(([a, b], i) => T.edges.some(([c, d], j) => j > i && S.crossing(pos(a), pos(b), pos(c), pos(d))))) continue; if (!S.drawable(T, S.lift(T))) continue; trees++;
  const L = T.edges.reduce((s, [a, b]) => s + S.dist(pos(a), pos(b)), 0), H = S.sheet(T); near(H.edges.reduce((s, e) => s + e.d * e.dv, 0), L, 1e-9, 'ledger'); assert(S.average(H) <= 2 / S.R3 * L + 1e-9);
  for (let k = 0; k < 40; k++) { const r = S.roll(H, rng); rolls++; assert(r.linked, 'a roll cut a town off'); } if (T.P.length > 3) for (let k = 0; k < 10; k++) broken += !S.coins(H, rng).linked;
}
// Jars: never faster than 2/sqrt(3), and exactly full along the shortest network.
let fast = 0; for (let k = 0; k < 4000; k++) { const X = [rng() * 4, rng() * 4], t = rng() * 7, d = rng() * .8, Y = S.add(X, [d * Math.cos(t), d * Math.sin(t)]), a = new Map(S.tents(X).map(([i, j, w]) => [i + ',' + j, w])); let g = 0; for (const [i, j, w] of S.tents(Y)) g += Math.max(0, w - (a.get(i + ',' + j) || 0)); fast = Math.max(fast, g / d); } assert(fast <= 2 / S.R3 + 1e-9);
const tri = lat([[0, 0], [1, 0], [0, 1]]), jars = new Map([['0,0', 1]]), c = [.5, S.R3 / 6]; let water = 1; for (const [a, b] of [[tri[0], c], [c, tri[1]], [c, tri[2]]]) water += S.pour(jars, a, b); near(water, 3, 1e-9);
console.log(`ok: lowest random ratio ${low.toFixed(5)}, hunted ${hunted.toFixed(6)}, ${trees} networks, ${rolls} fair rolls all linked, ${broken} coin rolls cut a town off, fastest jar rate ${fast.toFixed(5)}`);
