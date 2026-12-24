// Checks assets/js/proof-hadwiger-math.js against facts with known answers.  node _tools/proof-hadwiger/check.mjs
import { createRequire } from 'node:module';
const H = createRequire(import.meta.url)('../../assets/js/proof-hadwiger-math.js'), S = H.shapes, F = H.flat;
let bad = 0;
const near = (what, got, want, tol = 1e-3) => { const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, +got.toFixed(5), 'expected', want); };

// Average rim on the Delta ruler, four mean widths, and the fewest lamps, for solids stretched into John's position.
for (const [name, P, avg, fourW, lamps] of [
  ['cube', S.cube(), 12, 12, 8], ['cut cube 0.5', S.cutCube(.5), 11.4123, 11.7901, 7], ['cut cube 1', S.cutCube(1), 10.8245, 11.5803, 7],
  ['prism', S.prism(), 10, 10.9282, 6], ['octahedron', S.octa(), 9.4038, 11.5173, 6], ['pyramid', S.pyramid(), 8.6899, 10.4917, 5],
  ['tetrahedron', S.tetra(), 7.2981, 10.321, 4], ['pebble', S.pebble(), null, null, 4], ['cube minus a corner', S.cubeOf([0, 1, 2, 3, 4, 5, 6]), null, null, 7],
  ['cube, 5 corners kept', S.cubeOf([0, 1, 2, 4, 7]), null, null, 5]]) {
  const B = H.body(H.stretch(P));
  if (avg) { near(name + ': average rim', H.averageRim(B), avg); near(name + ': four widths', H.fourWidths(B), fourW); }
  near(name + ': fewest lamps', H.fewestLamps(B, 12000).length, lamps, 0);
  // The eight lamps of the proof light every corner and 60 random boundary points, for every aim with a rim under 12.
  const r = H.rng(9); let tried = 0, failed = 0, sum = 0;
  for (let k = 0; k < 4000; k++) sum += H.rimLength(B, H.randDir(r));
  near(name + ': average of 4,000 aims', sum / 4000, H.averageRim(B), .06);
  for (let k = 0; k < 60; k++) {
    const xi = H.randDir(r), e = H.eightLamps(B, xi);
    if (!e || e.L > 12 - 1e-6) continue;
    tried++;
    const pts = B.corners.map(i => B.P[i]);
    for (let q = 0; q < 60; q++) { const p = H.randDir(r); pts.push(H.mul(p, 1 / H.gaugeK(B, p))); }
    if (!pts.every(p => e.lamps.some(u => H.lights(B, p, u)))) failed++;
    e.arcs.forEach((a, i) => { if (a.some(p => H.gaugeK(B, H.sub(p, e.copies[i].v)) > e.copies[i].zeta + 1e-6)) failed++; });
  }
  near(`${name}: aims that fail, of ${tried} with a rim under 12`, failed, 0, 0);
}
{ // On the cube six arcs reach full size and leave corners dark. Seven arcs work, at the price of nine lamps.
  const B = H.body(S.cube()), xi = H.unit([.5, .3, .8]);
  near('cube: size of each of six copies', H.eightLamps(B, xi).copies[0].zeta, 1, 1e-9);
  near('cube: size of each of seven copies', H.eightLamps(B, xi, 7).copies[0].zeta, 12 / 14, 1e-9);
}
{ // The plane: arcs fit in their copies, and three copies of size 1 - r/5 cover the rounded square.
  const r = H.rng(4); let failed = 0;
  for (let t = 0; t < 400; t++) {
    let P = F.hull(Array.from({ length: 3 + t % 9 }, () => [r() * 2 - 1, r() * 2 - 1]));
    const c = F.mul(P.reduce(F.add), 1 / P.length); P = P.map(p => F.sub(p, c));
    const S2 = F.shape(P), arc = [P[0], ...P.slice(1, 1 + t % P.length)], e = F.coverArc(S2, arc);
    if (arc.some(p => F.gauge(S2.F, F.sub(p, e.v)) > e.zeta + 1e-6)) failed++;
  }
  near('plane: arcs outside their copy', failed, 0, 0);
  for (const R of [.5, .3, .1, .02]) {
    let worst = 0; const v = [[-.4, 0], [R / 5, .45], [R / 5, -.45]];
    for (let i = 0; i <= 400; i++) for (let j = 0; j <= 400; j++) { const p = [i / 200 - 1, j / 200 - 1]; if (F.roundGauge(R, p) <= 1) worst = Math.max(worst, Math.min(...v.map(w => F.roundGauge(R, F.sub(p, w))))); }
    near(`rounded square r = ${R}: size needed`, worst, 1 - R / 5, 2e-3);
    const c = .5; worst = 0;
    for (let i = 0; i <= 400; i++) for (let j = 0; j <= 400; j++) { const p = [i / 200 - 1, j / 200 - 1]; if (F.roundGauge(R, p) <= 1) worst = Math.max(worst, Math.min(...[[c, c], [-c, c], [c, -c], [-c, -c]].map(w => F.roundGauge(R, F.sub(p, w))))); }
    near(`rounded square r = ${R}: size of four copies that hide it`, worst, 1 / (2 - (2 - Math.SQRT2) * R), 2e-3);
  }
}
{ // Every aim of every solid gives finite lamps of length 1, also when an arc of exactly 2 leaves a lamp without a direction.
  const r = H.rng(21);
  for (const [name, P] of [['cube', S.cube()], ['octahedron', H.stretch(S.octa())], ['cut cube', H.stretch(S.cutCube(.5))], ['pyramid', H.stretch(S.pyramid())], ['tetrahedron', H.stretch(S.tetra())], ['pebble', H.stretch(S.pebble())]]) {
    const B = H.body(P); let wrong = 0, idle = 0;
    for (let k = 0; k < 3000; k++) { const e = H.eightLamps(B, H.randDir(r)); if (!e) continue; for (const u of [...e.lamps, ...e.copies.map(c => c.u)]) if (!(Math.abs(H.len(u) - 1) < 1e-9)) wrong++; if (e.copies.some(c => !c.sure)) { idle++; if (e.L < 12 - 1e-6) wrong++; } }
    near(`${name}: broken lamps in 3,000 aims (${idle} aims leave a lamp idle)`, wrong, 0, 0);
  }
}
{ // coverSize against a dense, independent set of points: never too small, and too large by no more than its tolerance.
  const r = H.rng(33);
  for (const [name, P] of [['octahedron', S.octa()], ['pebble', S.pebble()], ['pyramid', S.pyramid()], ['cut cube', S.cutCube(.5)]]) {
    const B = H.body(H.stretch(P)); let low = 0, high = 0, whole = 0, tried = 0;
    while (tried < 12) {
      const e = H.eightLamps(B, H.randDir(r)); if (!e || e.L > 12 - 1e-6) continue; tried++;
      let c; for (c of H.findCopies({ B, dirs: [H.mul(e.lamps[0], -1), e.lamps[0], ...e.copies.map(q => q.v)], reach: 1.25 }));
      if (!(c.size < 1)) whole++;
      let worst = 0; for (const f of B.F) for (let i = 0; i <= 60; i++) for (let j = 0; i + j <= 60; j++) { const p = f.v.reduce((z, v, k) => H.add(z, H.mul(B.P[v], [i, j, 60 - i - j][k] / 60)), [0, 0, 0]); worst = Math.max(worst, Math.min(...c.shifts.map(v => H.gaugeK(B, H.sub(p, v))))); }
      if (worst > c.size + 1e-9) low++; if (worst < c.size - .03) high++;
    }
    near(`${name}: covers that leave a point bare`, low, 0, 0); near(`${name}: sizes far above what the points need`, high, 0, 0); near(`${name}: aims without a smaller size`, whole, 0, 0);
  }
  const B = H.body(S.cube()); near('cube: eight copies of a half', H.coverSize(B, S.cube().map(p => H.mul(p, .5))), .5, .004);
}
{ // The ball. Two opposite lamps miss a circle, three always miss something, four can do it.
  near('ball: two opposite lamps, worst point', H.ballGap([[0, 0, 1], [0, 0, -1]]).m, 0, 1e-12);
  const four = S.tetra().map(H.unit); near('ball: four lamps, worst point', H.ballGap(four).m, -1 / 3, 1e-9);
  const r = H.rng(2); let three = 0, off = 0;
  for (let k = 0; k < 2000; k++) { if (H.ballGap([0, 1, 2].map(() => H.randDir(r))).m < 0) three++; }
  for (let k = 0; k < 200; k++) { const us = Array.from({ length: 1 + k % 8 }, () => H.randDir(r)), g = H.ballGap(us).m; let m = -2; for (let q = 0; q < 4000; q++) { const p = H.randDir(r); m = Math.max(m, Math.min(...us.map(u => H.dot(p, u)))); } if (m > g + 1e-9 || m < g - .12) off++; }
  near('ball: sets of three lamps that light it', three, 0, 0); near('ball: worst points that sampling disagrees with', off, 0, 0);
}
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
