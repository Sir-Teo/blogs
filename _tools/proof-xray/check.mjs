// Checks the page's mathematics on its own and prints the numbers the post quotes.  node _tools/proof-xray/check.mjs
import '../../assets/js/proof-xray-core.js';
const M = globalThis.XRayMath, A = -1, D = .5, e = x => x.toExponential(1), pc = x => (100 * x).toFixed(2) + '%';
let bad = 0; const must = (ok, what) => { console.log((ok ? 'ok    ' : 'WRONG ') + what); if (!ok) bad++; };
const near = (a, b, t) => Math.abs(a - b) <= t;

// by hand: (0.1, 1) -> (0.093183, 0.905556)
{ const [s, q] = M.step(.1, 1, A, D); must(near(s, .0931834, 1e-6) && near(q, .9055556, 1e-6), `one step from (0.1, 1): ${s.toFixed(6)}, ${q.toFixed(6)}`); }
// a chord measured straight from the definition, by crossing every edge of the shape
function chord(P, c, u) { const [dx, dy] = M.beam(c, u), n = Math.hypot(dx, dy), t = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = dx * (a[1] - c.Y) - dy * (a[0] - c.X), fb = dx * (b[1] - c.Y) - dy * (b[0] - c.X); if ((fa > 0) === (fb > 0)) continue; const w = fa / (fa - fb), x = a[0] + w * (b[0] - a[0]) - c.X, y = a[1] + w * (b[1] - a[1]) - c.Y; t.push((x * dx + y * dy) / n); } t.sort((x, y) => x - y); let L = 0; for (let i = 0; i + 1 < t.length; i += 2) L += t[i + 1] - t[i]; return L; }
const pair = c => ({ K: c.map(M.place), L: c.map(p => M.place(M.slide1(...p, A))), L2: c.map(p => M.place(M.slide2(...p, D))) });
const cams = (...S) => [0, 1].map(i => M.aim(M.LAMPS[i], S));
const films = (P, Q) => cams(P, Q).map(c => M.mismatch(M.film(P, c, 1501), M.film(Q, c, 1501)));
{ const { K, L } = pair(M.ring(.12, A, D)), c = [...cams(K, L), M.aim([.9, 1.1], [K, L]), M.aim([-.1, .6], [K, L])]; let worst = 0; for (const x of c) { const f = M.film(K, x, 301); for (let j = 0; j < 301; j += 7) worst = Math.max(worst, Math.abs(f.len[j] - chord(K, x, -1 + 2 * j / 300))); } must(worst < 1e-12, `film() against the definition: ${e(worst)}`); }

console.log('\nthe ring, sliding from orange to blue (X-ray 1, X-ray 2, dent K, dent L)');
for (const r of [.03, .06, .08, .1, .12, .13]) { const p = pair(M.ring(r, A, D)), f = films(p.K, p.L); console.log('  r', r, f.map(e).join('  '), e(M.dent(p.K)), e(M.dent(p.L))); must(Math.max(...f) < (r === .1 ? 2e-4 : 1e-5), 'both X-rays agree'); must(M.dent(p.K) < 1e-9 && M.dent(p.L) < 1e-9, 'both shapes convex'); }
{ const { K, L, L2 } = pair(M.ring(.12, A, D)); const n = 260, all = [...K, ...L], b = [0, 1].map(i => [Math.min(...all.map(p => p[i])), Math.max(...all.map(p => p[i]))]), thin = P => P.filter((_, i) => i % 6 === 0), k = thin(K), l = thin(M.around(M.ring(.12, A, D).map(p => M.slide1(...p, A))).map(M.place)); let s = 0, u = 0; const W = {};
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = b[0][0] + (i + .5) / n * (b[0][1] - b[0][0]), y = b[1][0] + (j + .5) / n * (b[1][1] - b[1][0]), p = M.inside(k, x, y), q = M.inside(l, x, y); if (p || q) u++; if (p === q) continue; s++; const [px, py] = M.unroom(x, y), key = (p ? 'orange' : 'blue') + (px > 0 ? ' R' : ' L') + (px + py > 1 ? 'R' : 'L'); W[key] = (W[key] || 0) + 1 / py; }
  console.log('\nshapes differ over', pc(s / u), 'of their union; crescents, weighted by 1/height:', Object.entries(W).map(([a, v]) => a + ' ' + (v / Object.values(W)[0]).toFixed(3)).join(', ')); must(near(M.area(M.around(M.ring(.12, A, D).map(p => M.slide2(...p, D))).map(M.place)), M.area(l), 1e-5), 'both routes end on the same shape');
  for (const [name, X] of [['halfway, lamp 1 route', t => M.slide1(...t, A, .5)], ['halfway, lamp 2 route', t => M.slide2(...t, D, .5)]]) console.log(' ', name, films(K, M.ring(.12, A, D).map(X).map(M.place)).map(pc).join('  ')); }
console.log('\nellipse guess: X-ray 2 off by'); for (const r of [.01, .03, .04, .08, .12, .13]) { const p = pair(M.ellipse(r, A, D)); console.log('  r', r, pc(films(p.K, p.L)[1])); }
{ let [a, b] = M.NINE; for (let i = 0; i < 9; i++) [a, b] = M.step(a, b, A, D); must(near(a, M.NINE[0], 1e-9) && near(b, M.NINE[1], 1e-9), 'the ninth landing of NINE is NINE');
  const w = M.wrap(M.NINE, A, D, 9), p = pair(w.curve), g = films(p.K, p.L); console.log('  band round those nine: X-rays off by', g.map(e).join('  '), 'dent of the slid shape', pc(M.dent(p.L))); must(g[0] < 1e-5 && near(g[1], .016, .002) && M.dent(p.L) > 1e-3, 'the band misses X-ray 2 and dents'); }
console.log('\nturning number: measured, predicted'); for (const [r, m, w] of [[.02, .114804, .114803], [.06, .113039, .112954], [.1, .109589, .108915], [.14, .104292, .101422]]) { const t = M.turning(r, 1, A, D); must(near(t.turn, m, 2e-6) && near(M.predicted(t.size), w, 2e-5), `r ${r}: ${t.turn.toFixed(6)}, ${M.predicted(t.size).toFixed(6)}`); }
{ const t = M.turning(.084, 1, A, D); must(near(t.turn, 1 / 9, 1e-6), 'r 0.084 is locked on 1/9'); }
for (const [r, q] of [[.06, 0], [.0845, 9], [.12, 0], [.134, 19]]) { const t = M.rhythm(r, 1, A, D); must(t.q === q, `r ${r}: ${q ? q + ' islands' : 'a ring'} (widest gap ${t.gap.toFixed(3)} rad, turn ${t.turn.toFixed(7)})`); }
{ // the third lamp: how much of its reading differs, over a grid of places. Only lamps 1 and 2 are blind.
  const thin = P => P.filter((_, i) => i % 10 === 0), p = pair(M.ring(.12, A, D)), K = thin(p.K), L = thin(p.L), off = q => { const c = M.aim(q, [K, L]); return M.mismatch(M.film(K, c, 401), M.film(L, c, 401)); };
  console.log('\nthird lamp, off by'); for (const q of [[.5, 0], [.5, .2], [.06, .03], [.04, .02], [.02, .01], [-.05, .5], [.5, 1]]) console.log(' ', q.join(', '), pc(off(q)));
  let low = 1, where; for (let x = -.1; x <= 1.1; x += .05) for (let y = -.1; y <= 1.05; y += .05) { if (Math.hypot(x, y) < .08 || Math.hypot(x - 1, y) < .08 || M.aim([x, y], [K, L]).wide > 1.9) continue; const v = off([x, y]); if (v < low) { low = v; where = [x, y]; } }
  must(off([0, 0]) < 1e-4 && off([1, 0]) < 1e-4 && low > .01, `blind at lamps 1 and 2; elsewhere at least ${pc(low)}, at ${where.map(v => v.toFixed(2))}`); }
console.log('\nparallel beams: worst difference in the agreeing directions, and halfway between them');
for (let n = 3; n <= 12; n++) { const P = M.gon(n, 0), Q = M.gon(n, Math.PI / n), d = phi => { const a = M.flatFilm(P, phi, 1.1, 400).len, b = M.flatFilm(Q, phi, 1.1, 400).len; return Math.max(...a.map((v, i) => Math.abs(v - b[i]))); }, w = Math.max(...M.agree(n).map(d)); must(w < 1e-9 && d(M.agree(n)[0] + Math.PI / 2 / n) > .1, `n ${n}: ${e(w)}, ${d(M.agree(n)[0] + Math.PI / 2 / n).toFixed(2)}`); }
process.exit(bad ? 1 : 0);
