// node _tools/proof-isp/check.cjs: the numbers in the post, recomputed from the code its figures run.
const C = require('../../assets/js/proof-isp-core.js'); let bad = 0;
const near = (name, got, want, tol = 5e-4) => { const ok = Math.abs(got - want) <= tol; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', name, got, ok ? '' : 'expected ' + want); };
const run = g => { let s, r; while (!(r = g.next()).done) s = r.value; return r.value ?? s; };

// Figure 1. The kept lines and the oval really are kept.
for (const kind of Object.keys(C.KINDS)) for (const deg of [0, 10, 24, 40, 90]) {
  const M = C.machine(kind, deg), on = v => [M[0] * v[0] + M[1] * v[1], M[2] * v[0] + M[3] * v[1]], k = C.kept(M);
  if (k !== 'all') for (const { at, factor } of k) { const v = [Math.cos(at), Math.sin(at)], w = on(v); near(`${kind} ${deg} line`, Math.hypot(w[0] - factor * v[0], w[1] - factor * v[1]), 0, 1e-5); }
  const o = C.loop(M); if (o) { let e = 0; for (let p = 0; p < 6.3; p += 0.3) { const w = on(o.at(p)), z = o.at(p + o.phase); e = Math.max(e, Math.hypot(w[0] - o.factor * z[0], w[1] - o.factor * z[1])); } near(`${kind} ${deg} oval`, e, 0, 1e-9); }
}
near('stretch loses its lines at', C.lastTwist('stretch'), Math.atan(0.9 / (2 * Math.sqrt(0.9))) * 180 / Math.PI, 1e-3);

// Figure 4. One chain: weights 1, 1, 1/34 and dead after thirty steps.
const L = C.loom(); near('the thread ends after ten copies', L.dies, 0, 1e-15);
let worst = 0; L.G.forEach((g, p) => { const w = C.step(g), q = p === 29 ? null : L.G[p + 1], f = p % 3 === 2 ? 1 / 34 : 1; for (let i = 0; i < 30; i++) worst = Math.max(worst, Math.hypot(w.re[i] - (q ? f * q.re[i] : 0), w.im[i] - (q ? f * q.im[i] : 0))); });
near('S is one chain', worst, 0, 1e-12);
// ε‖R‖ = ‖S - x‖ must be τ = 1/2
{ let v = C.vec(30); for (let i = 0; i < 30; i++) v.re[i] = Math.sin(1 + 1.7 * i); let s = 0; const M = [], N = 30; for (let i = 0; i < N; i++) { const e = C.vec(N); e.re[i] = 1; const w = C.step(e); if (i % 3 < 2) w.re[i + 1] -= 0.5; M.push(w); }
  for (let k = 0; k < 400; k++) { const n = C.norm(v), w = C.vec(N), z = C.vec(N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = v.re[j] / n, b = v.im[j] / n; w.re[i] += M[j].re[i] * a - M[j].im[i] * b; w.im[i] += M[j].re[i] * b + M[j].im[i] * a; } s = C.norm(w); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { z.re[j] += M[j].re[i] * w.re[i] + M[j].im[i] * w.im[i]; z.im[j] += M[j].re[i] * w.im[i] - M[j].im[i] * w.re[i]; } v = z; } near('size of the change', s, 0.5, 1e-6); }
near('top to bottom first meets at step', C.journey(2, 0).first, 25);
let through = 0, blocked = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if (C.journey(a, b).first >= 0) through++; for (let c = 0; c < 9; c++) if (a === 2 && b === 0 && C.journey(a, b, c).first < 0) blocked++; }
near('pairs that meet when sewn', through, 9); near('top to bottom is stopped by each of the nine cuts', blocked, 9);
const share = k => { let v = C.vec(30); v.re[0] = 1; for (let i = 0; i < k; i++) { v = C.step(v); const n = C.norm(v); v = { re: v.re.map(x => x / n), im: v.im.map(x => x / n) }; } return Array.from({ length: 10 }, (_, j) => { let q = 0; for (let i = 0; i < 3; i++) q += v.re[3 * j + i] ** 2 + v.im[3 * j + i] ** 2; return q; }); };
near('step 6 share of copy 0', share(6)[0], 0.31, 0.006); near('step 6 share of copy 1', share(6)[1], 0.38, 0.006);

// Figure 5, against an independent numpy build
for (const [m, a, b, c] of [[4, 1.895, 1.2975, 1.2808], [16, 0.5953, 0.5525, 0.6404], [64, 0.2606, 0.264, 0.3202], [256, 0.1263, 0.1305, 0.1601], [1024, 0.0627, 0.0651, 0.08]]) { near(`m ${m} (1,1)`, run(C.error(1, 1, m)), a, 6e-4); near(`m ${m} (1,0)`, run(C.error(1, 0, m)), b, 6e-4); near(`m ${m} (1,-1)`, run(C.error(1, -1, m)), c, 6e-4); }
near('no copy is worse than the whole', Math.max(...C.leftover(1, 1, 16)) <= 0.5954 ? 1 : 0, 1);
near('rows in the proof', C.proofSize().rows, 2038431750, 0); near('its bound', C.proofSize().bound, 1 / 128, 1e-12);

// Figure 6
const one = new Array(64).fill(0); one[0] = 1 / 8; near('always left', C.readings(one)[0], 1); near('spoiled by one drop', C.spoiled(one), 1);
near('best attack', C.spoiled(new Array(64).fill(0).map((_, i) => i < 16 ? 1 / 32 : 0)), 16);
let most = 0; for (let k = 0; k < 2e4; k++) { const z = Array.from({ length: 64 }, () => Math.random() ** 4), s = C.used(z); most = Math.max(most, C.spoiled(z.map(x => x / s / 8))); } near('random attacks stay within a quarter', most <= 16 ? 1 : 0, 1);
process.exit(bad ? 1 : 0);
