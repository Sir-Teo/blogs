// Checks the code behind the figures: node _tools/proof-sunflower/test.cjs
const assert = require('node:assert/strict'), M = require('../../assets/js/proof-sunflower-core.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);
const rnd = M.random(5), pick = n => Math.floor(rnd() * n);

// words: each pair has one finisher, and it is the only one
for (let i = 0; i < 27; i++) for (let j = 0; j < 27; j++) if (i !== j) {
  const good = M.WORDS.map((_, c) => c).filter(c => c !== i && c !== j && M.isSunflower([M.WORDS[i], M.WORDS[j], M.WORDS[c]]));
  assert.deepEqual(good, [M.finisher(i, j)]);
}
// at most nine words, by trying everything
{ let best = 0; const go = (from, kept, bad) => { best = Math.max(best, kept.length); for (let c = from; c < 27; c++) { if (bad.has(c)) continue; const b = new Set(bad); kept.forEach(k => b.add(M.finisher(k, c))); go(c + 1, [...kept, c], b); } };
  go(0, [], new Set()); assert.equal(best, 9); }
// sunflower and "no thing in exactly two" are the same for three sets
for (let q = 0; q < 4000; q++) { const s = [0, 0, 0].map(() => M.WORDS[pick(27)]); if (new Set(s).size < 3) continue; assert.equal(M.isSunflower(s), M.spoilers(s).length === 0); }

// what the text says about particular words
{ const W = l => l.map(i => M.WORDS[i]); assert.equal(W([0, 12, 24]).map(w => w.join('')).join(' '), 'bat hot cut'); assert.ok(M.isSunflower(W([0, 12, 24]))); assert.ok(M.isSunflower(W([0, 13, 26]))); assert.deepEqual(M.spoilers(W([0, 1, 5])), ['a']); assert.equal(M.findSunflower(W([5, 6, 8, 10, 11, 16, 19, 20, 25])), null); }

// the cube
const words = l => l.split(' ').map(w => [...w].map((ch, c) => 10 * c + +ch));
const col = (n, k) => Array.from({ length: k }, (_, c) => Array.from({ length: n }, (_, a) => 10 * c + a));
const left = (F, t) => M.cube(F, t).left;
assert.deepEqual(left(words('000 001 010 011 100 101 110 111'), col(2, 3)), [512, 128, 32, 8]);
assert.deepEqual(left(words('012 020 022 101 102 121 201 202 221'), col(3, 3)), [729, 243, 63, 9]);
assert.deepEqual(left(words('000 001 010 011 100 101 110 111 222'), col(3, 3)), [729, 225, 81, 33]);
assert.deepEqual(left(M.TEN, [...'abcdef'].map(x => [x])), [1000, 625, 382, 223, 124, 55, 10]);
assert.equal(M.findSunflower(M.TEN), null);
{ const twenty = [...M.TEN, ...M.TEN.map(s => s.map(x => x + x))]; assert.equal(M.findSunflower(twenty), null); }

// the machine of 1960 never fails on more than 48 triples
{ const all = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = b + 1; c < 8; c++) all.push([a, b, c]);
  for (let q = 0; q < 400; q++) { const F = all.map(s => [rnd(), s]).sort((a, b) => a[0] - b[0]).slice(0, 49).map(x => x[1]), o = M.peel(F); assert.ok(o.petals); assert.ok(M.isSunflower(o.petals.map(p => [...o.core, ...p]))); } }

// the net: values in the notes, and a simulation
near(M.netChance(4, 3), .0024, 1e-4, 'net 4,3'); near(M.netChance(16, 3), 3.54e-11, 1e-12, 'net 16,3');
assert.deepEqual([1, 4, 16, 64, 1024].map(M.dotsNeeded), [5, 8, 11, 14, 21]);
{ let ok = 0; for (let q = 0; q < 20000; q++) { let all = true; for (let b = 0; b < 16 && all; b++) { let seen = 0; for (let p = 0; p < 8; p++) seen |= 1 << pick(3); all = seen === 7; } ok += all; } near(ok / 20000, M.netChance(16, 8), .012, 'net simulation'); }

// prices
near(M.price([[0, 0], [1, 0]]), 1, 1e-12, 'segment'); near(M.price([[0, 0], [1, 0], [.4, 0]]), 1, 1e-12, 'inside'); near(M.price([[0, 0], [1, 0], [.5, .8]]), 1.4434, 1e-4, 'apex');
for (let q = 0; q < 200; q++) { const P = Array.from({ length: 2 + pick(5) }, () => [rnd(), rnd()]); let s = 0; const N = 2000; for (let i = 0; i < N; i++) { const a = Math.PI * i / N, d = P.map(p => p[0] * Math.cos(a) + p[1] * Math.sin(a)); s += Math.max(...d) - Math.min(...d); } near(M.price(P), s * Math.PI / N / 2, 1e-3, 'shadows'); }
{ const p = M.plan(3, .25, .015625); near(p.gapB, .04339, 1e-5, 'gap B'); near(p.gapA, .3988, 1e-5, 'gap A'); near(p.profit / p.total, .007752, 1e-6, 'share'); near(M.plan(3, .25, .2).gapB, -.141, 1e-4, 'broken'); near(M.plan(3, .55, .12).gapB, .1233, 1e-4, 'better'); near(M.plan(5, .125, .00390625).least, .01148, 1e-5, 'five'); }

// the edge of the window: slack only falls as the walls part, and its peaks are where a fine grid puts them
for (const [r, peak] of [[3, .328], [4, .107], [5, .055], [6, .036]]) {
  let best = 0; for (let t = .02; t < 1; t += .01) { const e = M.widest(r, t, .4); best = Math.max(best, e); let last = Infinity; for (let i = 0; i <= 20; i++) { const v = M.plan(r, t, .4 * i / 20).least; assert.ok(v <= last + 1e-12); last = v; } if (e > .001) { assert.ok(M.plan(r, t, e * .99).least > 0); if (e < .399) assert.ok(M.plan(r, t, e + .001).least <= 0); } }
  near(best, peak, .001, 'window ' + r);
}

// names
for (let b = 1; b <= 6; b++) for (let x = 0; x < 1 << b; x++) for (let y = 0; y < 1 << b; y++) assert.deepEqual(M.falseMatches(x, y, b), x === y ? Array.from({ length: (1 << b) - 1 }, (_, i) => i + 1) : [x ^ y]);
{ const c = M.billCurve(.5, 400); near(c[10], 2.51, .005, 'bill'); near(c[400], 2.54, .005, 'bill'); near(M.billCurve(0, 400)[400], 9.65, .005, 'bill'); near(M.billCurve(-.1, 400)[400], 44.9, .05, 'bill'); }

// the race
{ let s = 0; for (let i = 2; i <= 40; i++) { s += Math.log(i); near(M.lnFactorial(i), s, 1e-6, 'ln ' + i + '!'); } }
near(M.rate1960(100), 76, .05, '1960'); near(M.rate1960(1e5), 73580.8, 1, '1960'); near(M.rate2020(1000), 1913.4, .1, '2020');
{ let k = 3; while (M.rate2020(k) > M.rate1960(k)) k++; assert.equal(k, 3011); }
console.log('all checks pass');
