/* The mathematics behind "How long can you avoid a sunflower?", without any drawing.
   A set is an array of distinct things. Loaded by the page as window.SunflowerMath and by
   _tools/proof-sunflower/test.cjs as a module. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.SunflowerMath = make();
})(typeof self === 'undefined' ? this : self, function () {
  'use strict';

  // ---- sets and words ----------------------------------------------------
  const common = (a, b) => a.filter(x => b.includes(x));
  const key = a => [...a].sort().join();

  // Sunflower: every two sets share exactly the same things.
  function isSunflower(sets) {
    const core = key(common(sets[0], sets[1]));
    for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) if (key(common(sets[i], sets[j])) !== core) return false;
    return true;
  }
  function findSunflower(F) {
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) for (let k = j + 1; k < F.length; k++) if (isSunflower([F[i], F[j], F[k]])) return [i, j, k];
    return null;
  }
  // Seen thing by thing: a thing may be in none, one or all of the sets. It spoils a sunflower when it is in some but not all.
  function spoilers(sets) {
    const count = new Map();
    sets.forEach(s => s.forEach(x => count.set(x, (count.get(x) || 0) + 1)));
    return [...count].filter(([, n]) => n > 1 && n < sets.length).map(([x]) => x);
  }

  // The 27 words: b, h or c, then a, o or u, then t, g or p. Every letter has its own place, so a word is a set of three letters.
  const START = 'bhc', VOWEL = 'aou', END = 'tgp', WORDS = Array.from({ length: 27 }, (_, i) => [START[Math.floor(i / 9)], VOWEL[Math.floor(i / 3) % 3], END[i % 3]]);
  // Any two different words are finished by exactly one third word: in every place, repeat what is equal or take what is missing.
  const finisher = (i, j) => { let k = 0; for (const p of [9, 3, 1]) k += p * ((6 - Math.floor(i / p) % 3 - Math.floor(j / p) % 3) % 3); return k; };
  const TEN = 'abf bcf cdf def aef acd bde ace abd bce'.split(' ').map(w => [...w]);

  // ---- counting every combination: teams A, B and C each pick a set --------
  // tests is a list of lists of things. Test t throws out a combination when one of its things lies in exactly two of the three picks.
  function cube(F, tests) {
    const n = F.length, has = F.map(s => new Set(s)), death = new Int8Array(n * n * n).fill(-1), left = [n * n * n];
    for (let t = 0; t < tests.length; t++) {
      let killed = 0;
      for (let a = 0, i = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++, i++) {
        if (death[i] >= 0) continue;
        if (tests[t].some(x => has[a].has(x) + has[b].has(x) + has[c].has(x) === 2)) { death[i] = t; killed++; }
      }
      left.push(left[t] - killed);
    }
    return { n, death, left };
  }

  // ---- the machine of 1960 -------------------------------------------------
  // Take sets that don't touch. Fewer than r of them? Then everything touches them, so keep the sets holding the busiest thing, drop it, repeat.
  function peel(F, r = 3) {
    const steps = []; let core = [], cur = F.map(s => s.slice());
    for (;;) {
      const D = [], used = new Set();
      for (const s of cur) if (s.every(x => !used.has(x))) { D.push(s); s.forEach(x => used.add(x)); if (D.length === r) break; }
      if (D.length === r) { steps.push({ core: core.slice(), sets: cur, disjoint: D }); return { core, petals: D, steps }; }
      const count = new Map(); let best = null;
      for (const s of cur) for (const x of s) if (used.has(x)) count.set(x, (count.get(x) || 0) + 1);
      for (const [x, c] of count) if (!best || c > best[1] || (c === best[1] && x < best[0])) best = [x, c];
      steps.push({ core: core.slice(), sets: cur, disjoint: D, count, pick: best && best[0] });
      if (!best) return { core, petals: null, steps };
      core = [...core, best[0]]; cur = cur.filter(s => s.includes(best[0])).map(s => s.filter(x => x !== best[0]));
      if (cur.length < r) { steps.push({ core: core.slice(), sets: cur, disjoint: [], over: true }); return { core, petals: null, steps }; }
    }
  }

  // ---- the random net of 2019 ----------------------------------------------
  // k columns of m dots, every dot in one of r colours at random: the chance that every colour reaches every column.
  function netChance(k, m, r = 3) {
    let s = 0, c = 1;
    for (let i = 0; i <= r; i++) { s += (i % 2 ? -1 : 1) * c * Math.pow((r - i) / r, m); c = c * (r - i) / (i + 1); }
    return Math.pow(Math.max(0, s), k);
  }
  function dotsNeeded(k) { let m = 3; while (netChance(k, m) < .5) m++; return m; }

  // ---- prices in the plane ---------------------------------------------------
  function hull(P) {
    P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
    const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = A => { const s = []; for (const p of A) { while (s.length > 1 && turn(s[s.length - 2], s[s.length - 1], p) <= 0) s.pop(); s.push(p); } s.pop(); return s; };
    return [...half(P), ...half([...P].reverse())];
  }
  // Half the way round the band. A band pulled flat goes there and back, so half of it is the distance.
  function price(P) { const h = hull(P); let s = 0; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; s += Math.hypot(a[0] - b[0], a[1] - b[1]); } return s / 2; }
  function wires(P) { let s = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) s += Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); return s; }

  // The layout of the proof for r petals: team A on the line x = 0, team B on x = 1 + eta, the other r - 2 teams on x = t.
  function plan(r, t, eta) {
    const W = 1 + eta, ys = Array.from({ length: r - 2 }, (_, i) => 1 - (i + 1) / (r - 1));
    const A = [[0, 0], [0, 1]], B = [[W, 0], [W, 1]], Z = ys.map(y => [t, y]);
    const slack = (P, T) => price(P) + price(T) - price([...P, ...T]), total = price([...A, ...B, ...Z]), tests = [];
    ys.forEach((y, i) => { tests.push({ from: ['A', i], to: 'B', gap: slack([...A, Z[i]], B) }, { from: ['B', i], to: 'A', gap: slack([...B, Z[i]], A) }); });
    for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) tests.push({ from: [i, j], to: 'A', gap: slack([Z[i], Z[j]], [[0, ys[i]], [0, ys[j]]]) });
    const worst = kind => Math.min(...tests.filter(q => q.to === kind).map(q => q.gap));
    return { A, B, Z, total, profit: total - price(A) - price(B), tests, gapB: worst('B'), gapA: worst('A'), least: Math.min(...tests.map(q => q.gap)) };
  }

  // The furthest the walls can stand apart before some check loses its slack, with team C at t. Slack only falls as they part.
  function widest(r, t, most) { if (plan(r, t, most).least > 0) return most; let lo = 0, hi = most; if (plan(r, t, 1e-9).least <= 0) return 0; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (plan(r, t, m).least > 0) lo = m; else hi = m; } return lo; }

  // ---- comparing two names -----------------------------------------------------
  // Pairing p joins every name x to x XOR p. The pair gets a name one letter shorter: clear the top letter of p, then leave it out.
  function pairName(x, p) { const h = 31 - Math.clz32(p); if ((x >> h) & 1) x ^= p; return ((x >> (h + 1)) << h) | (x & ((1 << h) - 1)); }
  function falseMatches(x, y, b) { const out = []; for (let p = 1; p < 1 << b; p++) if (pairName(x, p) === pairName(y, p)) out.push(p); return out; }
  // Upper bound on the bill, in the units of the price list, after lengths 0, 1, 2 ... B. A smaller term of the paper is left out.
  function billCurve(g, B) { let f = 1; const out = [0]; for (let m = 1; m <= B; m++) { f += Math.pow(2, 1 - g * m); out.push(Math.log2(f)); } return out; }

  // ---- what each extra item multiplies the limit by, three petals ----------------
  // ln n!, also between whole numbers so that the curve is smooth
  const lnFactorial = n => { let shift = 0; while (n < 12) { n += 1; shift += Math.log(n); } return n * Math.log(n) - n + .5 * Math.log(2 * Math.PI * n) + 1 / (12 * n) - 1 / (360 * n * n * n) - shift; };
  const rate1960 = k => 2 * Math.exp(lnFactorial(k) / k);
  const rate2020 = k => 64 * 3 * Math.log2(k);

  function random(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  return { isSunflower, findSunflower, spoilers, WORDS, START, VOWEL, END, finisher, TEN, cube, peel, netChance, dotsNeeded, hull, price, wires, plan, widest, pairName, falseMatches, billCurve, lnFactorial, rate1960, rate2020, random };
});
