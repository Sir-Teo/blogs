/* Seven figures on covering a solid with eight smaller copies of itself. The maths is in proof-hadwiger-math.js.
   One grammar throughout: blue is what still has to be covered or lit, grey and ink are the solid and its copies,
   orange appears only when something is over the limit. */
(function () {
  'use strict';
  const H = window.Hadwiger, F = H.flat, { sub, add, mul, dot, cross, len, unit } = H;
  const zh = document.documentElement.lang.startsWith('zh'), L = (en, cn) => zh ? cn : en, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#282828', SOFT = '#5f5c59', FAINT = '#757270', GREY = '#a5a29e', LINE = '#dedcd8', WASH = '#f7f6f4', ONE = '#0155bf', TWO = '#c2500a', TWO_WASH = '#f8e3d5';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const pct = x => Math.round(x * 100) + '%', num = (x, d = 2) => x.toFixed(d), count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  /** Copies that need almost full size are described in words: the page rounds, and 100% would be wrong. */
  const sized = x => x < .985 ? pct(x) : null;

  // ------------------------------------------------------------------ turning things in space; the viewer looks along -z
  const times = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const turnBy = (axis, a) => { const [x, y, z] = unit(axis), c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]]; };
  const yawPitch = (yaw, pitch) => times(turnBy([1, 0, 0], pitch), turnBy([0, 1, 0], yaw)), apply = H.mv, flip = M => [0, 1, 2].map(i => [M[0][i], M[1][i], M[2][i]]);
  /** The turn that carries a towards b, or a share t of the way. */
  const towards = (a, b, t = 1) => { const ax = cross(a, b), s = len(ax); return s < 1e-6 ? turnBy(Math.abs(a[1]) < .9 ? cross(a, [0, 1, 0]) : cross(a, [1, 0, 0]), dot(a, b) > 0 ? 0 : Math.PI * t) : turnBy(ax, Math.atan2(s, dot(a, b)) * t); };

  // ------------------------------------------------------------------ the parts every figure uses
  function ease(o, k, goal, dt, rate = 9) {
    if (o[k] === goal) return false;
    o[k] = calm.matches ? goal : mix(o[k], goal, 1 - Math.exp(-dt * rate));
    if (Math.abs(o[k] - goal) < .0015) o[k] = goal;
    return o[k] !== goal;
  }
  const tabs = (name, label, items) => `<div class="q-tabs" role="group" aria-label="${label}">${items.map(([k, text]) => `<button type="button" data-${name}="${k}" aria-pressed="false">${text}</button>`).join('')}</div>`;
  const press = (list, key, value) => list.forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key]) === String(value)));
  const table = (head, rows) => `<table class="q-table"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const more = (title, html) => `<details class="q-more"><summary>${title}</summary>${html}</details>`;
  const CANVAS = '<div class="hw-stage"><canvas role="img"></canvas></div>', SAY = '<p class="q-say" role="status"></p>';

  /** One canvas under a figure. It draws when something changed and the reader can see it; draw returns true to go on. */
  function stage(fig, html, draw) {
    fig.querySelector('.hw-body').innerHTML = html;
    const $ = q => fig.querySelector(q), canvas = $('canvas'), x = canvas.getContext('2d'), v = { x, w: 0, h: 0, font: getComputedStyle(fig).fontFamily, slim: false };
    let raf = 0, seen = false, last = 0;
    const tick = now => { raf = 0; if (!seen || !v.w) { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : .016; x.setTransform(v.ratio, 0, 0, v.ratio, 0, 0); x.clearRect(0, 0, v.w, v.h); x.lineJoin = x.lineCap = 'round'; if (draw(v, dt)) { last = now; wake(); } else last = 0; };
    const wake = () => { if (!raf && seen) raf = requestAnimationFrame(tick); };
    new ResizeObserver(() => { const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(3, Math.max(1, devicePixelRatio || 1)); if (!w || (w === v.w && h === v.h && ratio === v.ratio)) return; Object.assign(v, { w, h, ratio, slim: w < 600 }); canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); if (raf) cancelAnimationFrame(raf); raf = 0; seen ? tick(performance.now()) : 0; }).observe(canvas);
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(canvas);
    return { $, $$: q => [...fig.querySelectorAll(q)], v, canvas, wake, text: (html, aloud = true, extra = '') => { const s = $('.q-say'); if (s.innerHTML !== html) s.innerHTML = html; if (aloud) canvas.setAttribute('aria-label', s.textContent + extra); } };
  }
  /** A place on the canvas to take hold of: a real button for mouse, finger and arrow keys. The mark itself is drawn. */
  function handle(st, label, { move, tap, done, hot }) {
    const box = st.canvas.parentElement, b = document.createElement('button'); b.type = 'button'; b.className = 'hw-grip' + (move ? '' : ' tap'); b.setAttribute('aria-label', label); box.append(b);
    let from = null, far = 0, moved = false;
    b.addEventListener('pointerdown', e => { if (e.button) return; from = [e.clientX, e.clientY]; far = 0; moved = false; b.setPointerCapture(e.pointerId); b.classList.add('held'); });
    b.addEventListener('pointermove', e => { if (!from || !move) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; far += Math.hypot(dx, dy); if (far < 4) return; from = [e.clientX, e.clientY]; const r = box.getBoundingClientRect(); moved = true; move(dx, dy, e.clientX - r.left, e.clientY - r.top); });
    for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { if (!from) return; from = null; b.classList.remove('held'); if (moved && done) done(); });
    b.addEventListener('click', () => { if (!moved && tap) tap(); moved = false; });
    b.addEventListener('keydown', e => { const k = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -9], ArrowDown: [0, 9] }[e.key]; if (k && move) { e.preventDefault(); move(...k); if (done) done(); } });
    if (hot) { b.addEventListener('pointerenter', () => hot(true)); b.addEventListener('pointerleave', () => hot(false)); b.addEventListener('focus', () => hot(true)); b.addEventListener('blur', () => hot(false)); }
    b.put = (x, y, show = true) => { b.style.transform = `translate(${(x - 20).toFixed(1)}px,${(y - 20).toFixed(1)}px)`; if (b.hidden === !!show) b.hidden = !show; };
    return b;
  }
  /** Drag the canvas to turn a solid. A finger that moves up or down scrolls the page instead. */
  function turnable({ canvas }, onTurn, { done, tap }) {
    let from = null, far = 0; canvas.tabIndex = 0;
    canvas.addEventListener('pointerdown', e => { if (e.button) return; from = [e.clientX, e.clientY]; far = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('held'); });
    canvas.addEventListener('pointermove', e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; far += Math.hypot(dx, dy); if (far < 4) return; from = [e.clientX, e.clientY]; onTurn(turn(dx * .009, dy * (e.pointerType === 'touch' ? .004 : .009))); });
    canvas.addEventListener('pointerup', e => { if (from && far < 4 && tap) { const r = canvas.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); } });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { if (from) { from = null; canvas.classList.remove('held'); done(); } });
    const turn = (dx, dy) => times(turnBy([1, 0, 0], dy), turnBy([0, 1, 0], dx));
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, -.14], ArrowDown: [0, .14] }[e.key]; if (k) { e.preventDefault(); onTurn(turn(...k)); done(); } });
  }

  // ------------------------------------------------------------------ marks
  const trace = (x, P, close = true) => { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (close) x.closePath(); };
  const line = (x, P, color, w = 1, dash = []) => { trace(x, P, false); x.setLineDash(dash); x.lineWidth = w; x.strokeStyle = color; x.stroke(); x.setLineDash([]); };
  const dotAt = (x, p, r, fill, edge, w = 1.5) => { x.beginPath(); x.arc(p[0], p[1], r, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (edge) { x.lineWidth = w; x.strokeStyle = edge; x.stroke(); } };
  function word(v, text, X, Y, { color = FAINT, align = 'center', size = 12, weight = 400, halo = true } = {}) { const x = v.x; x.font = `${weight} ${size}px ${v.font}`; x.textAlign = align; x.textBaseline = 'middle'; if (halo) { x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.9)'; x.strokeText(text, X, Y); } x.fillStyle = color; x.fillText(text, X, Y); }
  function arrow(x, a, b, color, w = 1.5) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 5) return; const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], k = Math.min(8, d * .7); line(x, [a, b], color, w); line(x, [[b[0] - k * u[0] - k * .55 * u[1], b[1] - k * u[1] + k * .55 * u[0]], b, [b[0] - k * u[0] + k * .55 * u[1], b[1] - k * u[1] - k * .55 * u[0]]], color, w); }
  /** A length laid out straight: pieces on a scale with a limit. Returns the place of each value. */
  function ruler(v, y, { max, limit, ticks, parts, pick = -1, over, label, end }) {
    const x = v.x, a = 10, X = q => a + q / max * (v.w - 2 * a); let at = 0; line(x, [[X(0), y + 12], [X(max), y + 12]], LINE);
    for (const t of ticks) { line(x, [[X(t), y + 12], [X(t), y + 16]], GREY); word(v, String(t), X(t), y + 26, { color: t === limit ? INK : FAINT }); }
    for (const [i, l] of parts.entries()) { x.fillStyle = over ? TWO : ONE; x.globalAlpha = pick < 0 || pick === i ? 1 : .3; x.fillRect(X(at) + (i ? 1 : 0), y, Math.max(1, X(at + l) - X(at) - (i ? 1 : 0)), 8); x.globalAlpha = 1; at += l; }
    line(x, [[X(limit), y - 9], [X(limit), y + 16]], INK, 1.2); if (label) word(v, label, X(limit), y - 17, { color: INK, align: X(limit) > v.w - 60 ? 'right' : 'center' });
    const e = X(at) + 8, room = at < limit ? X(limit) : v.w; if (e + 34 < room) word(v, end, e, y + 4, // the sentence under the figure says it as well
      { color: over ? TWO : ONE, align: 'left', size: 13, weight: 500, halo: false }); return q => (q - X(0)) / (X(max) - X(0)) * max;
  }

  // ------------------------------------------------------------------ drawing a solid
  const cache = new Map();
  /** Solids come stretched into John's position, where the longest step and the budget of 12 are meant to be read. */
  function solid(name, t) {
    const key = name + (t ?? ''), S = H.shapes;
    if (!cache.has(key)) { if (cache.size > 60) cache.clear(); const P = { box: S.cube, corner: () => S.cubeOf([0, 1, 2, 3, 4, 5, 6]), chip: () => H.stretch(S.cutCube(t ?? .5)), tetra: () => H.stretch(S.tetra()), octa: () => H.stretch(S.octa()), pyramid: () => H.stretch(S.pyramid()), pebble: () => H.stretch(S.pebble()) }[name]; cache.set(key, H.body(P())); }
    return cache.get(key);
  }
  /** A solid in the picture: size is the room for it and its lamps, which stand at S.far. An arrow ends just above the surface. */
  const scene = (v, B, turn, mid, size, ball = 0) => { const far = (ball || B.radius) + .6, scale = (size / 2 - 12) / far; return { B, turn, mid, scale, far, ball, at: p => { const q = apply(turn, p); return [mid[0] + q[0] * scale, mid[1] - q[1] * scale]; }, seen: p => B.planes.some(f => dot(f.n, p) > f.h - 1e-6 && dot(turn[2], f.n) > 1e-9) }; };
  const shade = (n, a, b) => { const k = clamp(.5 + .5 * dot(n, [-.45, .75, .48])), q = i => Math.round(mix(b[i], a[i], k)); return `rgb(${q(0)},${q(1)},${q(2)})`; };
  const lit = n => shade(n, [255, 255, 255], [238, 236, 232]), unlit = n => shade(n, [206, 203, 199], [180, 177, 173]);
  function faces(v, S, tone) { for (const f of S.B.planes) { const n = apply(S.turn, f.n); if (n[2] <= 0) continue; trace(v.x, f.v.map(i => S.at(S.B.P[i]))); v.x.fillStyle = tone(n, f); v.x.fill(); } }
  function edges(v, S, k = .72) {
    const z = S.B.F.map(f => dot(S.turn[2], f.n));
    for (const e of S.B.E) { const back = z[e.f[0]] <= 0 && z[e.f[1]] <= 0; line(v.x, [S.at(S.B.P[e.a]), S.at(S.B.P[e.b])], back ? 'rgba(40,40,40,.3)' : `rgba(40,40,40,${k})`, 1, back ? [3, 4] : []); }
  }
  /** A path on the surface, in front as a full line and behind as a dashed one. */
  function path(v, S, segs, color, k = 1) { for (const [a, b] of segs) { const front = S.seen(mul(add(a, b), .5)); v.x.globalAlpha = front ? k : k * .65; line(v.x, [S.at(a), S.at(b)], color, front ? 3 : 1.8, front ? [] : [4, 5]); } v.x.globalAlpha = 1; }
  /** A lamp: light runs along u. Its tail carries a number and can be held. */
  function lamp(v, S, u, tag, { k = 1, bold = false, dead = false } = {}) {
    const put = d => [S.mid[0] - u[0] * d * S.scale, S.mid[1] + u[1] * d * S.scale], a = put(S.far), b = put((S.ball || 1 / H.gaugeK(S.B, mul(apply(flip(S.turn), u), -1))) + .16), x = v.x, color = bold ? INK : SOFT; x.globalAlpha = k;
    if (!dead) arrow(x, a, b, color, bold ? 2.2 : 1.5); dotAt(x, a, tag ? 9 : 4.5, tag ? (bold ? INK : '#fff') : color, dead ? GREY : color, 1.2); if (tag) word(v, dead ? '×' : tag, a[0], a[1] + .5, { color: bold ? '#fff' : dead ? FAINT : INK, halo: false }); x.globalAlpha = 1; return a;
  }
  /** Drag a lamp round the solid: it follows the pointer, also when it is behind. */
  const swing = (S, u, dx, dy) => { const s = u[2] < 0 ? 1 : -1, r = S.scale * S.far; return unit(apply(times(turnBy([0, 1, 0], s * dx / r), turnBy([1, 0, 0], s * dy / r)), u)); };
  const inside = (P, p) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > p[1] !== P[j][1] > p[1] && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) on = !on; return on; };
  /** Corners: a small full dot is lit, an open blue ring is not. */
  function corners(v, S, on, k = 1, hot) { S.B.corners.forEach((i, c) => { const p = S.at(S.B.P[i]), front = S.seen(S.B.P[i]); v.x.globalAlpha = k * (front ? 1 : .7); if (on[c]) dotAt(v.x, p, hot && hot[c] ? 6 : 3, INK); else dotAt(v.x, p, 6.5, '#fff', ONE, 2.5); v.x.globalAlpha = 1; }); }

  /* The copies on the surface. A copy meets a flat face in a convex patch, so every patch is cut out exactly.
     What no copy holds stays blue. A copy with a higher index is painted over the ones before it. */
  const holds = (B, c, p) => H.gaugeK(B, sub(p, c.v)) <= c.size + 1e-9;
  function patch(B, f, c) { let P = f.v.map(i => B.P[i]); for (const g of B.planes) { const d = p => dot(g.n, sub(p, c.v)) - g.h * c.size, out = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], s = d(a), t = d(b); if (s <= 1e-9) out.push(a); if ((s < -1e-9 && t > 1e-9) || (s > 1e-9 && t < -1e-9)) out.push(add(a, mul(sub(b, a), s / (s - t)))); }); P = out; if (P.length < 3) return null; } return P; }
  const GREYS = ['#f6f5f3', '#e6e4e1', '#efedea', '#dcdad6', '#f2f0ee', '#e1dfdb', '#eae8e5', '#d8d5d1'];
  function copies(v, S, list, pick) {
    const { x } = v, names = new Map(), B = S.B; faces(v, S, () => '#6ea3df');
    for (const f of B.planes) if (dot(S.turn[2], f.n) > 0) list.forEach((c, i) => {
      const P = patch(B, f, c); if (!P) return; const Q = P.map(S.at), size = Math.abs(Q.reduce((a, q, j) => a + F.turn(q, Q[(j + 1) % Q.length]), 0)) / 2, mid = mul(P.reduce(add), 1 / P.length);
      trace(x, Q); x.fillStyle = GREYS[i % 8]; x.fill(); x.lineWidth = 1; x.strokeStyle = 'rgba(40,40,40,.28)'; x.stroke();
      const open = [mid, ...P.map(p => mix3(mid, p, .5)), ...P.map(p => mix3(mid, p, .8))].find(p => !list.some((o, j) => j > i && holds(B, o, p))); if (open && size > 500 && (!names.has(i) || names.get(i)[1] < size)) names.set(i, [S.at(open), size]);
    });
    edges(v, S, .4);
    if (list[pick]) { // the chosen copy, whole
      const c = list[pick], behind = dot(S.turn[2], c.v) < -.05, put = i => S.at(add(mul(B.P[i], c.size), c.v)); for (const f of B.planes) { const n = dot(S.turn[2], f.n); if (n <= 0) continue; trace(x, f.v.map(put)); if (!behind) { x.fillStyle = 'rgba(40,40,40,.13)'; x.fill(); } x.setLineDash(behind ? [4, 4] : []); x.lineWidth = behind ? 1.5 : 2; x.strokeStyle = INK; x.stroke(); x.setLineDash([]); }
    }
    for (const [i, [p]] of names) word(v, String(i + 1), p[0], p[1], { color: i === pick ? INK : SOFT, size: 13, weight: i === pick ? 500 : 400 });
  }
  const mix3 = (a, b, t) => a.map((q, i) => mix(q, b[i], t));
  /** Which copy does a tap on the surface belong to? */
  function copyAt(S, list, X, Y) {
    const q = [(X - S.mid[0]) / S.scale, (S.mid[1] - Y) / S.scale], f = S.B.planes.find(f => dot(S.turn[2], f.n) > 0 && inside(f.v.map(i => S.at(S.B.P[i])), [X, Y])); if (!f) return -1;
    const n = apply(S.turn, f.n), p = apply(flip(S.turn), [q[0], q[1], (f.h - n[0] * q[0] - n[1] * q[1]) / n[2]]); for (let i = list.length - 1; i >= 0; i--) if (holds(S.B, list[i], p)) return i; return -1;
  }
  /** Turn lamps into copies: the shifts, and a size the page has proved to leave nothing bare (see findCopies). */
  function copiesFor(B, us, ball) { if (ball) { const { m } = H.ballGap(us); return { size: Math.sqrt(1 - m * m), shifts: us.map(u => mul(u, m * ball)) }; } let out; for (out of H.findCopies({ B, dirs: us.map(u => mul(u, -1)), reach: B.radius }));
    if (us.length === 8 && B.corners.length === 8) { const shifts = us.map(u => mul(u, -Math.sqrt(3) / 2)), size = H.coverSize(B, shifts, .002); if (size < out.size) out = { size, shifts }; } // a box and its corner lamps: exact halves
    return out; }

  // ================================================================== 1. hide a shape under smaller copies
  const ngon = (n, a = Math.PI / 2, r = 1) => Array.from({ length: n }, (_, i) => [r * Math.cos(a + i * 2 * Math.PI / n), r * Math.sin(a + i * 2 * Math.PI / n)]);
  /* For each shape: how many copies it needs, the smallest size that works, and where the copies go.
     A copy that works at some size also works at any larger one, because 0 lies inside the shape. */
  const PLATES = (() => {
    const sq = [[1, 1], [-1, 1], [-1, -1], [1, -1]], lean = sq.map(p => [p[0] * .86 + p[1] * .36, p[1] * .86]), tri = ngon(3, Math.PI / 2, 1.25), plate = (P, need, least, spots) => ({ ...F.shape(P), need, least, spots });
    return {
      square: plate(sq, 4, .5, l => sq.map(p => F.mul(p, 1 - l))), slant: plate(lean, 4, .5, l => lean.map(p => F.mul(p, 1 - l))), triangle: plate(tri, 3, 2 / 3, l => tri.map(p => F.mul(p, 1 - l))),
      penta: plate(ngon(5).map(p => F.mul(p, 1.12)), 3, .811, () => [[-.3003, .4145], [.4755, -.1545], [-.1722, -.5625]].map(p => F.mul(p, 1.12))),
      disc: plate(ngon(120).map(p => F.mul(p, 1.05)), 3, .868, () => ngon(3, Math.PI / 2, .525))
    };
  })();
  function cover(fig) {
    const names = { square: L('Square', '正方形'), slant: L('Slanted', '推斜的'), triangle: L('Triangle', '三角形'), penta: L('Pentagon', '五边形'), disc: L('Disc', '圆') };
    const s = { kind: 'square', n: 3, size: .8 }, tiles = [], shown = { size: .8 };
    const st = stage(fig, `${tabs('kind', L('Shape', '形状'), Object.entries(names))}${CANVAS}${SAY}
      <div class="q-bar"><button type="button" class="q-go">${L('Show me', '帮我摆好')}</button><div class="hw-count" role="group" aria-label="${L('Number of copies', '副本数量')}"><button type="button" class="q-btn" data-n="-1" aria-label="${L('One copy fewer', '减少一个副本')}">−</button><span></span><button type="button" class="q-btn" data-n="1" aria-label="${L('One copy more', '增加一个副本')}">+</button></div>
      <label class="q-slide">${L('Size', '大小')}<input type="range" min=".5" max=".9" step=".01"><b></b></label></div>
      ${more(L('The smallest size that works', '最小能小到多少'), table([L('Shape', '形状'), L('Copies', '副本数'), L('Size at least', '至少多大')], [[names.triangle, 3, '2/3'], [names.square, 4, '1/2'], [L('Slanted square', '推斜的正方形'), 4, '1/2'], [names.penta, 3, '81%'], [names.disc, 3, '√3/2 ≈ 87%']]) + `<p>${L('The pentagon’s size was found by a computer search. For the other shapes it can be worked out by hand.', '五边形的数字是电脑搜索得到的，其他几个可以用手算出来。')}</p>`)}`, draw);
    const { $, $$, v } = st, slider = $('input'); $('.hw-stage').classList.add('flat'); let probes = [];
    const plate = () => PLATES[s.kind], unitPx = () => Math.min(v.w * .31, v.h * .4), px = p => [v.w / 2 + p[0] * unitPx(), v.h / 2 + (s.kind === 'triangle' ? .3 * unitPx() : 0) - p[1] * unitPx()];
    /** A copy can be pushed aside but not lost: part of it always stays in the picture. */
    const keep = p => { const a = v.w / 2 / unitPx(), b = v.h / 2 / unitPx(); return [clamp(p[0], -a, a), clamp(p[1], -b, b)]; }, place = (t, p) => { t.v = keep(p); t.x = t.v[0]; t.y = t.v[1]; };
    // Each copy carries its number near the corner it is meant for, so that the numbers of large copies do not pile up.
    const hold = (t, i) => { const a = Math.PI / 4 + i * (s.n < 4 ? 2 * Math.PI / 3 : Math.PI / 2), d = [Math.cos(a), Math.sin(a)]; return F.add([t.x, t.y], F.mul(d, i > 3 ? 0 : shown.size * .55 / (F.gauge(plate().F, d) || 1))); };
    for (let i = 0; i < 5; i++) { const t = { v: [0, 0], x: 0, y: 0, on: 0 }; tiles.push(t); t.grip = handle(st, L(`Copy ${i + 1}. Drag, or use the arrow keys.`, `副本 ${i + 1}。拖动，或用方向键移动。`), { move: (dx, dy) => { place(t, [t.v[0] + dx / unitPx(), t.v[1] - dy / unitPx()]); judge(false); }, done: () => { settle(t); judge(); } }); }
    function reset() { // the points that are tested: along the edge, and an even grid inside
      const p = plate(); probes = [];
      p.P.forEach((a, i) => { const b = p.P[(i + 1) % p.P.length], m = Math.max(1, Math.round(F.len(F.sub(b, a)) * 40)); for (let j = 0; j < m; j++) probes.push({ x: F.add(a, F.mul(F.sub(b, a), j / m)), corner: j === 0 && p.P.length < 9 }); });
      const area = p.P.reduce((a, q, i) => a + F.turn(q, p.P[(i + 1) % p.P.length]) / 2, 0), gap = Math.sqrt(area / 1750), n = Math.ceil(1.35 / gap); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const q = [i * gap, j * gap]; if (F.gauge(p.F, q) < 1) probes.push({ x: q, area: true }); }
    }
    function judge(aloud) {
      const p = plate(), on = tiles.slice(0, s.n); let area = 0, open = 0, bare = 0, all = 0;
      for (const q of probes) { const out = on.every(t => F.gauge(p.F, F.sub(q.x, t.v)) > s.size + 2e-3); if (q.area) { all++; if (out) area++; } if (out) { open++; if (q.corner) bare++; } }
      const box = p.need === 4, left = pct(Math.max(.01, area / all));
      st.text(!open ? L(`<b>Hidden</b>, with ${s.n} copies at ${pct(s.size)}.`, `<b>全盖住了</b>，用了 ${s.n} 个 ${pct(s.size)} 大小的副本。`) + (box ? L(' Each one looks after a corner.', '每个副本各管一个角。') : s.n > p.need ? L(' Could you do it with fewer?', '少用一个行不行？') : L(' No fourth needed here.', '这里用不着第四个。'))
        : s.size < p.least && s.n >= p.need ? L(`<b>${left} is still bare.</b> ${p.need} copies of this shape must be at least ${pct(p.least)}.`, `<b>还露着 ${left}。</b>这个形状用 ${p.need} 个副本，每个至少要 ${pct(p.least)} 大。`)
        : bare && box && s.n >= 3 ? L(`<b>${bare === 1 ? 'One corner is' : bare + ' corners are'} still bare.</b> A smaller copy can never hide two corners at once.`, `<b>还有 ${bare} 个角露着。</b>缩小的副本不可能同时盖住两个角。`)
        : L(`<b>${left} is still bare</b> with ${count(s.n, 'copy', 'copies')}. Drag them.`, `${s.n} 个副本，<b>还露着 ${left}</b>。拖动它们试试。`), aloud !== false);
      $('.hw-count span').textContent = L(count(s.n, 'copy', 'copies'), `${s.n} 个副本`); $('[data-n="-1"]').disabled = s.n < 2; $('[data-n="1"]').disabled = s.n > 4; slider.value = s.size; $('.q-slide b').textContent = pct(s.size); press($$('[data-kind]'), 'kind', s.kind); st.wake();
    }
    /** A copy dropped close to a place where it works slides the rest of the way. */
    function settle(t) { const p = plate(); if (s.size < p.least || s.n < p.need) return; const far = q => F.len(F.sub(q, t.v)), best = p.spots(s.size).filter(q => !tiles.slice(0, s.n).some(o => o !== t && F.len(F.sub(o.v, q)) < .02)).sort((a, b) => far(a) - far(b))[0]; if (best && far(best) < .13) t.v = best; }
    const arrange = () => { const spots = plate().spots(Math.max(s.size, plate().least)); tiles.forEach((t, i) => { t.v = spots[i] || [0, 0]; }); judge(); }, enough = () => { if (s.size < plate().least) s.size = Math.ceil(plate().least * 100 + 1) / 100; };
    fig.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.kind) { s.kind = b.dataset.kind; enough(); reset(); s.n = 3; arrange(); }
      else if (b.dataset.n) { s.n = clamp(s.n + +b.dataset.n, 1, 5); if (+b.dataset.n > 0) { const t = tiles[s.n - 1]; t.v = [1.1, -.8]; t.x = 1.3; t.y = -.8; t.on = 0; } judge(); }
      else if (b.className === 'q-go') { s.n = plate().need; enough(); arrange(); }
    });
    slider.addEventListener('input', () => { s.size = +slider.value; judge(false); }); slider.addEventListener('change', () => judge());
    { // A copy can be taken anywhere. A finger that starts upwards scrolls the page, one that starts sideways drags.
      let held = null; const c = st.canvas, at = e => { const r = c.getBoundingClientRect(), o = px([0, 0]); return [(e.clientX - r.left - o[0]) / unitPx(), (o[1] - e.clientY + r.top) / unitPx()]; }, under = q => { for (let i = s.n - 1; i >= 0; i--) if (F.gauge(plate().F, F.sub(q, tiles[i].v)) < s.size) return tiles[i]; };
      c.addEventListener('pointerdown', e => { if (e.button || held) return; const q = at(e), t = under(q); if (t) { held = { t, d: F.sub(t.v, q), from: e.clientX, free: e.pointerType !== 'touch' }; c.setPointerCapture(e.pointerId); } });
      c.addEventListener('pointermove', e => { if (!held) { c.style.cursor = under(at(e)) ? 'grab' : ''; return; } if (!held.free) { if (Math.abs(e.clientX - held.from) < 8) return; held.free = true; held.d = F.sub(held.t.v, at(e)); } place(held.t, F.add(at(e), held.d)); judge(false); });
      for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { if (held) { if (held.free) { settle(held.t); judge(); } held = null; } });
    }
    function draw(v, dt) {
      const { x } = v, p = plate(); let go = ease(shown, 'size', s.size, dt, 14); tiles.forEach((t, i) => { go = ease(t, 'x', t.v[0], dt) || go; go = ease(t, 'y', t.v[1], dt) || go; go = ease(t, 'on', i < s.n ? 1 : 0, dt, 12) || go; });
      const on = tiles.filter(t => t.on > .02).map(t => ({ P: p.P.map(q => px(F.add(F.mul(q, shown.size), [t.x, t.y]))), k: t.on })); overlap(x, p.P.map(q => px(q)), on);
      tiles.forEach((t, i) => { const c = px(hold(t, i)), X = clamp(c[0], 14, v.w - 14), Y = clamp(c[1], 14, v.h - 14); if (i < s.n) { dotAt(x, [X, Y], 10, '#fff', GREY, 1); word(v, String(i + 1), X, Y + .5, { color: INK, halo: false }); } t.grip.put(X, Y, i < s.n); }); return go;
    }
    reset(); arrange(); tiles.forEach((t, i) => { [t.x, t.y] = t.v; t.on = i < s.n ? 1 : 0; }); return o => { if (o.kind) s.kind = o.kind; if (o.n) s.n = o.n; if (o.size) s.size = o.size; reset(); arrange(); };
  }
  /** A shape under its copies: blue where it is bare, greyer where more copies lie on top of each other. */
  function overlap(x, shape, list, edge = GREY) {
    trace(x, shape); x.fillStyle = ONE; x.fill(); for (const c of list) { x.globalAlpha = c.k; trace(x, c.P); x.fillStyle = '#fff'; x.fill(); }
    for (const c of list) { x.globalAlpha = c.k; trace(x, c.P); x.fillStyle = 'rgba(40,40,40,.055)'; x.fill(); x.lineWidth = 1; x.strokeStyle = edge; x.stroke(); }
    x.globalAlpha = 1; trace(x, shape); x.lineWidth = 2; x.strokeStyle = INK; x.stroke();
  }

  // ================================================================== 2. lamps around a solid
  function lamps(fig) {
    const KINDS = { ball: [L('Ball', '球'), 4], tetra: [L('Tetrahedron', '四面体'), 4], pyramid: [L('Pyramid', '金字塔'), 5], corner: [L('Chipped box', '缺角盒子'), 7], box: [L('Box', '盒子'), 8] };
    const s = { kind: 'box', on: [], copies: false, turn: yawPitch(-.62, .38), hot: -1, pick: 0 }, shown = { grow: 0, rim: 1 }, few = new Map(); let good = [], fit = null, gap = null, pairOn = false, axis = [0, 0, 1], S = null;
    const st = stage(fig, `${tabs('kind', L('Solid', '立体'), Object.entries(KINDS).map(([k, q]) => [k, q[0]]))}${CANVAS}${SAY}
      <div class="q-bar"><button type="button" class="q-go" data-do="add">${L('Add a lamp', '加一盏灯')}</button>${tabs('do', L('Lamps', '灯'), [['pair', L('Two opposite', '面对面两盏')], ['few', L('The fewest', '最少几盏')], ['copies', L('As copies', '换成副本')]])}</div>
      ${more(L('How many lamps each solid needs', '每种立体要几盏灯'), table([L('Solid', '立体'), L('Fewest lamps', '最少几盏')], [...['ball', 'tetra', 'pyramid'].map(k => KINDS[k]), [L('Octahedron', '八面体'), 6], [L('Triangular prism', '三棱柱'), 6], [L('Box with one corner gone', '少了一个角的盒子'), 7], KINDS.box]) + `<p>${L('A lamp lights a corner when it shines into every face that meets there. If all corners are lit, so is everything between them. In a box each corner asks for its own mix of left or right, up or down, front or back. That makes eight.', '一盏灯要照进一个角周围的每一个面，才算照亮这个角。所有的角都亮了，中间的地方也就都亮了。盒子的每个角要的方向都不一样：左或右，上或下，前或后，一共八种。')}</p>`)}`, draw);
    const { $, $$ } = st, B = () => solid(s.kind === 'ball' ? 'box' : s.kind), ball = () => s.kind === 'ball' ? 1.55 : 0;
    const globe = Array.from({ length: 300 }, (_, i) => { const z = 1 - (2 * i + 1) / 300, r = Math.sqrt(1 - z * z); return [r * Math.cos(i * 2.39996), r * Math.sin(i * 2.39996), z]; });
    // The lamp that lights a given corner with most room to spare.
    const best = (b, i) => { const ns = b.planes.filter(f => f.v.includes(i)).map(f => f.n), r = H.rng(5); let u = mul(unit(ns.reduce(add)), -1), room = Math.min(...ns.map(n => -dot(n, u))); for (let k = 0; k < 600; k++) { const w = H.randDir(r), q = Math.min(...ns.map(n => -dot(n, w))); if (q > room) { room = q; u = w; } } return u; };
    const fewest = () => { if (!few.has(s.kind)) few.set(s.kind, ball() ? H.shapes.tetra().map(unit) : s.kind === 'box' || s.kind === 'corner' ? B().corners.map(i => best(B(), i)) : H.fewestLamps(B())); return few.get(s.kind); };
    const pair = () => { const u = s.kind === 'tetra' || s.kind === 'pyramid' ? unit([-.42, -.62, -.66]) : unit([.72, -.62, -1]); return [u, mul(u, -1)]; };
    const bulbs = Array.from({ length: 8 }, (_, i) => handle(st, '', { move: (dx, dy) => { const l = s.on[i]; if (!l || s.copies) return; l.goal = l.u = apply(flip(s.turn), swing(S, apply(s.turn, l.goal), dx, dy)); s.hot = i; judge(false); }, done: () => judge(), tap: () => { if (s.copies) s.pick = i; else { s.on.splice(i, 1); s.hot = -1; } judge(); }, hot: on => { s.hot = on ? i : -1; st.wake(); } }));
    const targets = Array.from({ length: 8 }, (_, i) => handle(st, L(`Dark corner ${i + 1}: light it`, `暗着的角 ${i + 1}：照亮它`), { tap: () => light(i) }));
    const put = u => { if (s.on.length >= 8) s.on.shift(); s.on.push({ goal: u, u: calm.matches ? u : unit(add(u, [.2, -.25, .1])), k: 0 }); };
    const circle = u => { const a = unit(cross(u, Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), b = cross(u, a); return Array.from({ length: 72 }, (_, i) => add(mul(a, Math.cos(i * Math.PI / 36)), mul(b, Math.sin(i * Math.PI / 36)))); };
    /** On the ball there are no corners to tap. Pick the aim that newly lights most of what is not yet lit with some room to spare. */
    function nextForBall() { const have = s.on.map(l => l.goal), open = [...globe, ...(pairOn ? circle(have[0]) : []), gap.x].filter(p => !have.some(u => dot(p, u) < -.3)); let top = [-1, have[0] || [0, -1, 0]]; for (const p of [...globe, ...open]) { const u = mul(p, -1), n = open.filter(q => dot(q, u) < -.3).length + (dot(gap.x, u) < -.3 ? 6 : 0); if (n > top[0]) top = [n, u]; } return top[1]; }
    function light(i) {
      const focused = document.activeElement === targets[i]; s.copies = false; put(ball() ? nextForBall() : best(B(), B().corners[i])); judge();
      // The button that was pressed goes away, so hand the keyboard on to the next dark corner.
      if (focused) { const k = good.indexOf(false), to = k >= 0 ? targets[k] : $('[data-do=copies]'); to.hidden = false; to.focus({ preventScroll: true }); }
    }
    const set = us => { s.hot = -1; s.pick = 0; s.on = us.map((u, i) => { const old = s.on[i]; return { goal: u, u: calm.matches ? u : old ? old.u : unit(add(u, [.2, -.3, .1])), k: old ? old.k : 0 }; }); };
    /** The lamp that stands nearest to the viewer. */
    const front = () => { const z = s.on.map(l => dot(s.turn[2], l.goal)); return Math.max(0, z.indexOf(Math.min(...z))); };
    function judge(aloud) {
      const dirs = s.on.map(l => l.goal), b = B(), n = s.on.length, least = KINDS[s.kind][1]; pairOn = n === 2 && dot(dirs[0], dirs[1]) < -1 + 1e-6; if (pairOn) axis = dirs[0];
      // A ball is lit exactly when its worst point is. Counting sample points would miss a circle of no width.
      gap = ball() ? H.ballGap(dirs) : null; good = ball() ? globe.map(p => dirs.some(u => dot(p, u) < -1e-3)) : b.corners.map(i => dirs.some(u => H.lights(b, b.P[i], u)));
      const have = good.filter(Boolean).length, all = n > 0 && (ball() ? gap.m < -1e-6 : have === good.length), is = us => us.length === n && us.every((u, i) => dot(u, dirs[i]) > 1 - 1e-6); if (s.pick >= n) s.pick = 0;
      if (s.copies) { const k = n + s.kind + dirs.map(u => u.map(q => q.toFixed(3)).join()).join('|'); if (!fit || fit.k !== k) fit = { k, ...(all ? copiesFor(b, dirs, ball()) : { size: .8, shifts: dirs.map(u => mul(u, -.45)) }) }; }
      const lampsN = count(n, 'lamp', 'lamps'), size = s.copies && sized(fit.size);
      st.text(s.copies ? all ? L(`<b>${n} lamps, ${n} smaller copies</b>, each ${size ? 'at ' + size : 'just under full size'} and slid towards its lamp. Copy ${s.pick + 1} is outlined.`, `<b>${n} 盏灯，${n} 个缩小的副本</b>，${size ? `每个 ${size} 大小` : '每个只小一点点'}，朝自己那盏灯挪了一点。描出来的是副本 ${s.pick + 1}。`) : L('<b>Blue is what these copies miss.</b> A copy slid towards a lamp can’t cover a spot that lamp leaves dark.', '<b>蓝色是这些副本漏掉的地方。</b>灯照不到的点，朝那盏灯挪过去的副本也盖不住。')
        : ball() ? all ? L(`<b>Lit all over</b> by ${lampsN}.`, `${n} 盏灯，<b>整个球都亮了</b>。`) + (n > least ? L(' A ball needs only 4.', '球只需要 4 盏。') : L(' No fewer will do for a ball.', '对球来说不能再少了。')) : pairOn ? L('<b>Everything but one thin circle.</b> There the light only skims the ball, and skimming doesn’t count.', '<b>只漏掉细细的一圈。</b>光在那里只是擦着球过去，擦过不算照亮。') : have === good.length ? L(`<b>All but a point or two</b> is lit by ${lampsN}. The light only skims those.`, `${n} 盏灯照亮了几乎整个球，<b>只剩一两个点</b>，光只是擦过那里。`) : L(`<b>${pct(have / good.length)} of the ball</b> is lit by ${lampsN}.`, `${n} 盏灯照亮了球面的 <b>${pct(have / good.length)}</b>。`)
        : pairOn ? L(`<b>Two lamps miss one closed line</b>, where the light only skims. ${have ? good.length - have : 'All ' + good.length} of the ${have ? good.length + ' ' : ''}corners sit on it. Tap a ringed corner to light it.`, `<b>两盏灯只漏掉一条闭合的线</b>，光在那里只是擦过。${good.length} 个角里有 ${good.length - have} 个在这条线上。点一个带圈的角，把它照亮。`)
        : all ? L(`<b>Every corner is lit</b> by ${lampsN}, so the whole surface is.`, `${n} 盏灯，<b>每个角都亮了</b>，整个表面也就亮了。`) + (n > least ? L(` This solid can do with ${least}.`, `这个立体 ${least} 盏就够。`) : L(` ${least} is the fewest for this solid.`, `这个立体最少就要 ${least} 盏。`)) : L(`<b>${have} of ${good.length} corners</b> lit by ${lampsN}. `, `${n} 盏灯照亮了 ${good.length} 个角里的 <b>${have} 个</b>。`) + (s.kind === 'box' ? L('One lamp can light at most one corner of a box.', '一盏灯最多照亮盒子的一个角。') : L('A corner counts only if light enters all of its faces.', '光要照进角上的每一个面，这个角才算亮。')), aloud !== false, L(' Arrow keys turn the solid.', ' 方向键可以转动它。'));
      press($$('[data-kind]'), 'kind', s.kind); for (const [k, on] of [['pair', pairOn && is(pair())], ['few', !s.copies && all && n === least], ['copies', s.copies]]) $(`[data-do=${k}]`).setAttribute('aria-pressed', on); $('[data-do=copies]').disabled = !n; $('[data-do=add]').disabled = all;
      bulbs.forEach((g, i) => g.setAttribute('aria-label', s.copies ? L(`Copy ${i + 1}: outline it`, `副本 ${i + 1}：描出来`) : L(`Lamp ${i + 1}. Drag to aim, press to switch off.`, `第 ${i + 1} 盏灯。拖动调方向，按一下关掉。`))); st.wake();
    }
    fig.addEventListener('click', e => {
      const b = e.target.closest('button'), d = b && b.dataset.do; if (!b || !(d || b.dataset.kind)) return;
      if (d === 'add') { light(Math.max(0, good.indexOf(false))); return; }
      if (d === 'copies') { s.copies = !s.copies; s.pick = front(); } else { s.copies = false; if (b.dataset.kind) s.kind = b.dataset.kind; set(d === 'few' ? fewest() : pair()); } judge();
    });
    turnable(st, M => { s.turn = times(M, s.turn); st.wake(); }, { done: () => {}, tap: (X, Y) => { if (!s.copies || ball()) return; const i = copyAt(S, list(), X, Y); if (i >= 0) { s.pick = i; judge(); } } });
    const list = () => fit && fit.shifts.length === s.on.length ? fit.shifts.map(q => ({ v: q, size: Math.min(.9995, fit.size) * mix(.6, 1, smooth(shown.grow)) })) : [];
    /** The part of the ball's front where p.d >= c, as a path: the visible piece of a circle, closed along the outline. */
    function cap(d, c) {
      if (c >= 1) return false; const a = unit(cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), b = cross(d, a), q = Math.sqrt(1 - c * c), N = 144, P = Array.from({ length: N }, (_, i) => add(mul(d, c), add(mul(a, q * Math.cos(i * 2 * Math.PI / N)), mul(b, q * Math.sin(i * 2 * Math.PI / N))))), on = P.map(p => p[2] >= 0); let R = P;
      if (!on.includes(true)) return false; if (on.includes(false)) { let i = 0; while (!(on[i] && !on[(i + N - 1) % N])) i++; R = []; for (let k = 0; k < N && on[(i + k) % N]; k++) R.push(P[(i + k) % N]); const mid = Math.atan2(d[1], d[0]), off = p => { const t = Math.atan2(p[1], p[0]) - mid; return Math.atan2(Math.sin(t), Math.cos(t)); }, from = off(R[R.length - 1]), to = off(R[0]); for (let k = 1; k < 48; k++) { const t = mid + mix(from, to, k / 48); R.push([Math.cos(t), Math.sin(t), 0]); } }
      trace(st.v.x, R.map(p => [S.mid[0] + p[0] * ball() * S.scale, S.mid[1] - p[1] * ball() * S.scale])); return true;
    }
    function drawBall(v) {
      const { x } = v, R = ball() * S.scale, C = list(); dotAt(x, S.mid, R, shown.grow > .01 ? '#6ea3df' : '#c1beba');
      if (shown.grow > .01) C.forEach((c, i) => { const l = len(c.v), d = apply(s.turn, mul(c.v, 1 / l)); if (cap(d, (ball() ** 2 * (1 - c.size ** 2) + l * l) / (2 * ball() * l))) { x.fillStyle = i === s.pick ? '#c9c6c2' : GREYS[i]; x.fill(); x.lineWidth = i === s.pick ? 2 : 1; x.strokeStyle = i === s.pick ? INK : 'rgba(40,40,40,.3)'; x.stroke(); } });
      else for (const l of s.on) if (cap(apply(s.turn, mul(l.u, -1)), 0)) { x.globalAlpha = l.k; x.fillStyle = '#fbfaf9'; x.fill(); x.globalAlpha = 1; }
      const ring = (u, front, back, w, k) => { const P = circle(u).map(p => mul(p, ball())); P.forEach((p, i) => { const q = P[(i + 1) % 72], on = apply(s.turn, add(p, q))[2] > 0; if (on || (back && i % 2)) { x.globalAlpha = on ? k : k * .6; line(x, [S.at(p), S.at(q)], front, on ? w : w * .6); } }); x.globalAlpha = 1; };
      for (const u of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) ring(u, INK, false, 1, .16); dotAt(x, S.mid, R, null, INK, 1); if (shown.rim > .02) ring(axis, ONE, true, 3, shown.rim);
    }
    function draw(v, dt) {
      let go = ease(shown, 'grow', s.copies ? 1 : 0, dt, 7); go = ease(shown, 'rim', pairOn && !s.copies ? 1 : 0, dt) || go;
      for (const l of s.on) { go = ease(l, 'k', 1, dt) || go; if (len(sub(l.u, l.goal)) > .003 && !calm.matches) { l.u = unit(apply(towards(l.u, l.goal, 1 - Math.exp(-dt * 9)), l.u)); go = true; } else l.u = l.goal; }
      const b = B(), { x } = v, cp = shown.grow > .01; S = scene(v, b, s.turn, [v.w / 2, v.h / 2], Math.min(v.w, v.h), ball());
      const us = s.on.map(l => apply(s.turn, l.u)), tag = i => s.on.length > 2 || cp ? String(i + 1) : '', show = i => lamp(v, S, us[i], tag(i), { k: s.on[i].k * (cp && s.pick !== i ? .55 : 1), bold: s.copies ? i === s.pick : i === s.hot });
      us.forEach((u, i) => { if (u[2] >= 0) show(i); });
      if (ball()) drawBall(v);
      else if (cp) copies(v, S, list(), s.copies ? s.pick : -1);
      else { faces(v, S, (n, f) => s.on.some(l => dot(f.n, l.goal) < -1e-9) ? lit(n) : unlit(n)); edges(v, S); if (shown.rim > .02) path(v, S, H.rimEdges(b, axis).map(e => [b.P[e.a], b.P[e.b]]), ONE, shown.rim); }
      us.forEach((u, i) => { if (u[2] < 0) show(i); }); if (!ball() && !cp) corners(v, S, good, 1, s.hot >= 0 && s.on[s.hot] ? b.corners.map(i => H.lights(b, b.P[i], s.on[s.hot].goal)) : null);
      const shape = ball() ? Array.from({ length: 40 }, (_, i) => [S.mid[0] + ball() * S.scale * Math.cos(i * Math.PI / 20), S.mid[1] + ball() * S.scale * Math.sin(i * Math.PI / 20)]) : F.hull(b.corners.map(i => S.at(b.P[i])));
      bulbs.forEach((g, i) => { if (!us[i]) return g.put(0, 0, false); const p = [S.mid[0] - us[i][0] * S.far * S.scale, S.mid[1] + us[i][1] * S.far * S.scale]; g.put(p[0], p[1], us[i][2] < 0 || !inside(shape, p)); });
      targets.forEach((g, i) => { const c = b.corners[i]; if (ball() || c === undefined || good[i] || s.copies) return g.put(0, 0, false); const p = S.at(b.P[c]); g.put(p[0], p[1]); }); return go;
    }
    set(pair()); s.on.forEach(l => { l.u = l.goal; l.k = 1; }); judge();
    return o => { if (o.kind) { if (o.kind !== s.kind) s.on = []; s.kind = o.kind; } s.copies = !!o.copies; set(o.lamps === 'pair' ? pair() : fewest()); s.pick = front(); judge(); };
  }

  // ================================================================== 3. seventy years of one number
  const YEARS = [
    { y: 1955, who: L('Friedrich Wilhelm Levi', '弗里德里希·威廉·列维'), t: L('Settles flat shapes in a two-page note: four copies always do, and three unless the shape is a parallelogram.', '用两页的短文解决了平面情形：四个副本总是够的；只要不是平行四边形，三个就够。') },
    { y: 1957, who: L('Hugo Hadwiger', '胡戈·哈德维格'), t: L('Asks in his column of unsolved problems: what is the number for solids, and beyond?', '在他的未解问题专栏里问：立体呢？更高的维数呢？') },
    { y: 1960, n: 8, who: L('Israel Gohberg, Alexander Markus; Vladimir Boltyanski', '戈赫贝格、马库斯；博尔强斯基'), t: L('Two papers in one Chișinău journal. One guesses eight, with only slanted boxes needing them all. The other turns copies into lamps.', '基希讷乌的同一本期刊上有两篇论文。一篇猜是八个，而且只有平行六面体才真需要八个；另一篇把副本变成了灯。') },
    { y: 1984, n: 8, who: L('Marek Lassak', '马雷克·拉萨克'), t: L('Proves eight for solids that look the same turned inside out through their centre. Lopsided ones stay open.', '证明了中心对称的立体八个就够。不对称的仍然没有答案。') },
    { y: 1988, n: 34, best: 1, who: L('Marek Lassak', '马雷克·拉萨克'), t: L('A bound for every solid, lopsided or not: 34.', '给出了对任意立体都成立的上界：34。') },
    { y: 1998, n: 20, best: 1, who: L('Marek Lassak', '马雷克·拉萨克'), t: L('Ten years later the same man brings it down to 20.', '十年后，同一个人把它降到 20。') },
    { y: 1999, n: 16, best: 1, who: L('Ioannis Papadoperakis', '帕帕佐佩拉基斯（Papadoperakis）'), t: L('One year on: 16. Then the number stands still for 22 years.', '又过一年：16。之后 22 年没有再动过。') },
    { y: 2000, n: 8, who: L('Vladimir Boltyanski', '弗拉基米尔·博尔强斯基'), t: L('Announces a solution, forty years after he brought in the lamps. The proof has gaps, and the number goes back to 16.', '引入灯的四十年后，他宣布解决了三维情形。证明有漏洞，数字又回到 16。') },
    { y: 2021, n: 14, best: 1, who: L('Andriy Prymak', '安德里·普里马克'), t: L('Splits the problem into many small optimisation problems, solves them in exact arithmetic, and reaches 14.', '把问题拆成许多小的线性规划，用精确算术求解，得到 14。') },
    { y: 2026.72, n: 8, tag: L('Sep 2026', '2026.9'), who: L('Yegor Gorodzha, with GPT-6 Pro', '叶戈尔·戈罗扎，与 GPT-6 Pro'), t: L('Lamps with dimmers, as many as you like: a total brightness of 8 is enough. For whole lamps the count stays at 14.', '灯可以调光，几盏都行：总亮度 8 就够。整盏整盏地算，还是 14。') },
    { y: 2026.9, n: 8, best: 1, tag: L('Nov 2026', '2026.11'), who: L('Dror Aiger, Sariel Har-Peled, Goran Žužić, with Gemini 4 Carbon', '德罗尔·艾格、萨里尔·哈尔-佩莱德、戈兰·茹日奇，与 Gemini 4 Carbon'), t: L('Eight, for every solid without dents.', '八个，对每个没有凹陷的立体都够。') }
  ], when = e => String(e.tag || e.y);
  function years(fig) {
    const s = { i: 6 }, shown = { x: 0, y: 0 };
    const st = stage(fig, `${CANVAS}<div class="hw-event"><div class="q-num"></div><p class="q-say hw-what" role="status"></p><div class="q-bar"><button type="button" class="q-btn" data-step="-1" aria-label="${L('Earlier', '往前')}">‹</button><button type="button" class="q-btn" data-step="1" aria-label="${L('Later', '往后')}">›</button></div></div>
      ${more(L('The whole list', '完整列表'), table([L('Year', '年份'), L('Who', '谁'), L('What', '做了什么')], YEARS.map(e => [when(e), e.who, e.t])))}`, draw);
    const { $, v, canvas } = st; $('.hw-stage').classList.add('flat'); canvas.tabIndex = 0;
    const X = y => mix(16, v.w - 24, (y - 1955) / 72), Y = n => mix(v.h - 30, 46, n / 34), at = e => [X(e.y), Y(e.n || 0)], best = YEARS.filter(e => e.best);
    // Two neighbours of 2026 share a place on the scale, so the earlier one is drawn a little to the left.
    const spot = e => { const p = at(e); return e.tag && !e.best ? [p[0] - 12, p[1]] : p; };
    function set(i) { s.i = clamp(i, 0, YEARS.length - 1); const e = YEARS[s.i]; $('.q-num').textContent = when(e); st.text(L(`<b>${e.who}.</b> ${e.t}`, `<b>${e.who}</b>：${e.t}`), false); canvas.setAttribute('aria-label', L('Copies known to be enough for every solid, by year: 34 in 1988, 20 in 1998, 16 in 1999, 14 in 2021, 8 in November 2026. ', '每一年已知对任何立体都够用的副本数：1988 年 34，1998 年 20，1999 年 16，2021 年 14，2026 年 11 月 8。') + when(e) + '. ' + e.who + '. ' + e.t); $('[data-step="-1"]').disabled = !s.i; $('[data-step="1"]').disabled = s.i === YEARS.length - 1; st.wake(); }
    fig.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) set(s.i + +b.dataset.step); });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); set(s.i + k); } });
    const point = e => { if (e.type === 'pointermove' && e.pointerType === 'touch' && !e.buttons) return; const r = canvas.getBoundingClientRect(), q = [e.clientX - r.left, e.clientY - r.top], far = i => { const p = spot(YEARS[i]); return Math.hypot(p[0] - q[0], (p[1] - q[1]) * .35); }; let i = 0; YEARS.forEach((_, k) => { if (far(k) < far(i)) i = k; }); if (i !== s.i) set(i); };
    canvas.addEventListener('pointermove', point); canvas.addEventListener('pointerdown', point);
    function draw(v, dt) {
      const { x } = v, now = spot(YEARS[s.i]), base = Y(0); if (!shown.w || shown.w !== v.w) { [shown.x, shown.y] = now; shown.w = v.w; } let go = ease(shown, 'x', now[0], dt, 14); go = ease(shown, 'y', now[1], dt, 14) || go;
      line(x, [[X(1955), base], [X(2027), base]], LINE); for (const y of v.slim ? [1960, 1980, 2000, 2020] : [1960, 1970, 1980, 1990, 2000, 2010, 2020]) word(v, y, X(y), base + 16);
      line(x, [[X(1960), Y(8)], [X(2026.9), Y(8)]], GREY, 1, [3, 4]); word(v, L('the guess: 8', '猜测：8'), X(1960) + 2, Y(8) - 13, { align: 'left' });
      word(v, L('copies known to be enough', '已知够用的副本数'), X(1955), 12, { align: 'left' });
      const P = []; best.forEach((e, i) => { if (i) P.push([X(e.y), Y(best[i - 1].n)]); P.push(at(e)); }); line(x, P, INK, 2);
      line(x, [at(YEARS[6]).map((q, i) => i ? q : X(2000)), [X(2000), Y(8)]], GREY, 1, [3, 4]); // the claim of 2000
      YEARS.forEach(e => { const p = spot(e); dotAt(x, p, 4, e.best ? INK : '#fff', e.best ? null : SOFT); });
      const o = { color: INK, size: 14, weight: 500 }; for (const [i, dx, dy, align] of [[4, 0, -15, 'left'], [5, -10, 0, 'right'], [6, 34, -13, 'left'], [8, 4, -13, 'left'], [10, 0, 16, 'right']]) word(v, String(YEARS[i].n), at(YEARS[i])[0] + dx, at(YEARS[i])[1] + dy, { ...o, align });
      dotAt(x, [shown.x, shown.y], 7, '#fff', ONE, 3); return go;
    }
    set(6); return o => set(o.i);
  }

  // ================================================================== 4. round the corners off, then take it back
  function shortcut(fig) {
    /* hold keeps the copies at 90%, where they stood when the corners were round, and two corners show.
       grow lets them swell to 1 - r/5, which hides everything and reaches 100% at r = 0.
       four copies, one per corner and halfway out, hide it at 1/(2 - (2 - √2)r): there their round corners just meet in the middle of each side. */
    const s = { r: .5, mode: 'hold' }, shown = { r: .5, four: 0, move: 0 }, HELD = [[-.4, 0], [.1, .45], [.1, -.45]], low = r => 1 - r * (1 - Math.SQRT1_2), ours = r => 1 - r / 5, quad = r => 1 / (2 - (2 - Math.SQRT2) * r); let run = null;
    const st = stage(fig, `${tabs('mode', L('The copies', '副本'), [['hold', L('Copies stay at 90%', '副本固定 90%')], ['grow', L('Copies may grow', '副本可以长大')], ['four', L('Use four', '改用四个')]])}${CANVAS}${SAY}
      <div class="q-bar"><button type="button" class="q-go">${L('Sharpen the corners', '把角磨尖')}</button></div>
      ${more(L('The sizes, exactly', '这些大小的精确含义'), `<p>${L('The square has half-side 1 and corners of radius r. Three copies at 1 − r/5 hide it for every r from 0 to 0.5. I checked that on a dense grid of points, and I don’t claim it is the smallest size.', '正方形半边长为 1，圆角半径为 r。r 在 0 到 0.5 之间时，三个 1 − r/5 大小的副本就能盖住它。这是在很密的点阵上检查的，我并不是说它最小。')}</p><p>${L('No three copies can be smaller than 1 − r(1 − 1/√2), about 1 − 0.29r. Take the middle point of each rounded corner. Three copies have to hold four such points, so one copy holds two of them, and it must be at least that wide.', '三个副本都不可能小于 1 − r(1 − 1/√2)，约等于 1 − 0.29r。取每个圆角的中点，一共四个，三个副本去装，总有一个要装下两个，它就至少得这么宽。')}</p><p>${L('Four copies, each centred halfway towards a corner, hide it at 1/(2 − (2 − √2)r), about 1/(2 − 0.59r). At that size neighbours just meet in the middle of each side. Again, I don’t claim it is the smallest.', '四个副本各朝一个角挪到一半的位置，1/(2 − (2 − √2)r) 大就能盖住，约等于 1/(2 − 0.59r)。这时相邻两个刚好在每条边的中点接上。同样，我并不是说它最小。')}</p>`)}`, draw);
    const { $, $$, v } = st; $('.hw-stage').classList.add('flat');
    const sizeNow = () => s.mode === 'four' ? quad(s.r) : s.mode === 'hold' ? .9 : ours(s.r), area = () => v.slim ? { k: Math.min(v.w * .27, 92), mx: v.w / 2, my: 125, l: 46, r: v.w - 14, t: 276, b: v.h - 26 } : { k: v.h * .335, mx: v.w * .24, my: v.h / 2, l: v.w * .53, r: v.w - 14, t: 40, b: v.h - 42 };
    const X = r => { const a = area(); return mix(a.r, a.l, r / .5); }, Y = q => { const a = area(); return mix(a.t, a.b, clamp((1 - q) / .16)); };
    const pull = d => { run = null; s.r = shown.r = clamp(s.r + d, 0, .5); update(false); };
    const corner = handle(st, L('Corner. Drag to round it or sharpen it.', '角。拖动可以磨圆或磨尖。'), { move: (dx, dy) => pull(-(dx - dy) / 2 / area().k / .293), done: () => update() });
    const knob = handle(st, L('Corner radius. Drag left for rounder, right for sharper.', '圆角半径。往左更圆，往右更尖。'), { move: dx => pull(-dx / (area().r - area().l) * .5), done: () => update() });
    /** Share of the shape that three copies of 90% leave open, counted on a fine grid in the corner where it happens. */
    const leak = r => { for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) { const p = [-1 + (i + .5) / 200, 1 - (j + .5) / 200]; if (F.roundGauge(r, p) <= 1 && HELD.every(c => F.roundGauge(r, F.sub(p, c)) > .9)) return true; } return false; };
    function update(aloud = true) {
      const r = s.r; press($$('[data-mode]'), 'mode', s.mode);
      st.text(s.mode === 'four' ? L(`<b>Hidden</b>, with four copies at ${pct(quad(r))}.`, `<b>全盖住了</b>，四个副本各 ${pct(quad(r))}。`) + (r > 0 ? L(' With four, sharper corners let them shrink, down to 50%.', '用四个的话，角越尖，它们反而能越小，最后只要 50%。') : L(' That is the sharp square, and they are half its size.', '角已经是尖的，它们只有正方形的一半大。'))
        : s.mode === 'hold' ? !leak(r) ? L('<b>Hidden.</b> While the corners are round, three copies at 90% are enough.', '<b>全盖住了。</b>角还圆的时候，三个 90% 的副本就够了。') : L('<b>Two corners show.</b> ', '<b>两个角露出来了。</b>') + (low(r) > .9 ? L('No three copies at 90% can hide this shape. They have to grow.', '三个 90% 的副本怎么摆都盖不住这个形状，只能长大。') : L('Copies at 90% no longer do.', '90% 不够大了。'))
        : r > 0 ? L(`<b>Hidden</b>, with three copies at ${num(ours(r) * 100, 1)}%.`, `<b>全盖住了</b>，三个副本各是原来的 ${num(ours(r) * 100, 1)}%。`) + (r < .1 ? L(' The sharper the corners, the larger they must be.', '角越尖，它们就得越大。') : '') : L('<b>The trick breaks.</b> The three copies are now full size, so they are not smaller copies at all.', '<b>这招失灵了。</b>三个副本变回了原尺寸，已经不是“缩小的副本”。'), aloud); st.wake();
    }
    /** Run the radius to a goal in a set time, by the clock, so that slow machines arrive as well. */
    const go = (to, ms) => { if (calm.matches) { s.r = to; run = null; } else run = { from: s.r, to, ms, t0: performance.now() }; update(); };
    fig.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.mode) { s.mode = b.dataset.mode; update(); } else if (b.className === 'q-go') { if (s.r < .05) s.r = shown.r = .5; go(0, 1400); } });
    function draw(v, dt) {
      const { x } = v, a = area(), k = a.k; let going = false; if (run) { const t = clamp((performance.now() - run.t0) / run.ms); s.r = shown.r = t < 1 ? mix(run.from, run.to, smooth(t)) : run.to; if (t === 1) run = null; update(!run); going = true; }
      shown.r = s.r; going = ease(shown, 'four', s.mode === 'four' ? 1 : 0, dt) || going; going = ease(shown, 'move', s.mode === 'hold' ? 0 : 1, dt) || going;
      const r = s.r, w = shown.four, m = shown.move, size = mix(.9, ours(r), m), over = s.mode === 'grow' && r === 0;
      const round = (q, cx, cy) => { const P = []; for (const [i, [sx, sy]] of [[1, 1], [-1, 1], [-1, -1], [1, -1]].entries()) for (let j = 0; j <= 10; j++) { const t = (i + j / 10) * Math.PI / 2; P.push([a.mx + (cx + q * (sx * (1 - r) + r * Math.cos(t))) * k, a.my - (cy + q * (sy * (1 - r) + r * Math.sin(t))) * k]); } return P; };
      const grown = [[-.4, 0], [r / 5, .45], [r / 5, -.45]], c4 = .5, four = [[-c4, c4], [c4, c4], [c4, -c4], [-c4, -c4]], list = [0, 1, 2, 3].map(i => { const h = HELD[i] || HELD[2], g = grown[i] || grown[2]; return { P: round(mix(size, quad(r), w), mix(mix(h[0], g[0], m), four[i][0], w), mix(mix(h[1], g[1], m), four[i][1], w)), k: 1 }; }).slice(0, w > .01 ? 4 : 3);
      overlap(x, round(1, 0, 0), list, over ? TWO : GREY); { const c = 1 - r + r * Math.SQRT1_2, p = [a.mx + c * k, a.my - c * k]; dotAt(x, p, 6, '#fff', INK, 1.5); corner.put(p[0], p[1]); }
      // the chart: how large the copies are, from round corners on the left to sharp ones on the right
      trace(x, [[X(0), Y(1)], [X(.5), Y(low(.5))], [X(.5), a.b], [X(0), a.b]]); x.fillStyle = WASH; x.fill(); if (s.mode !== 'four') word(v, L('too small for any three copies', '小到三个副本怎么摆都不行'), X(.02), a.b - 14, { align: 'right', halo: false });
      for (const q of [1, .9]) { line(x, [[a.l, Y(q)], [a.r, Y(q)]], LINE, 1); word(v, pct(q), a.l - 8, Y(q), { align: 'right' }); } line(x, [[a.l, a.b], [a.r, a.b]], LINE);
      word(v, L('size of the copies', '副本的大小'), a.l, a.t - 14, { align: 'left' }); word(v, L('round corners', '圆角'), a.l, a.b + 15, { align: 'left' }); word(v, L('sharp', '尖角'), a.r, a.b + 15, { align: 'right' });
      if (s.mode === 'grow') line(x, [[X(.5), Y(.9)], [X(0), Y(1)]], INK, 1.5); else if (s.mode === 'hold') line(x, [[X(.5), Y(.9)], [X(0), Y(.9)]], INK, 1.5);
      const q = sizeNow(), p = [X(r), Y(q)]; dotAt(x, p, 7, over ? TWO : INK); if (s.mode !== 'hold') word(v, s.mode === 'four' ? L(`${pct(q)}, below this chart`, `${pct(q)}，在图的下方`) : num(q * 100, over ? 0 : 1) + '%', p[0] + (r < .4 ? -10 : 12), p[1] + (r < .4 || s.mode === 'four' ? -14 : 16), { color: over ? TWO : INK, align: r < .4 ? 'right' : 'left', size: 13, weight: 500 }); knob.put(p[0], p[1]); return going;
    }
    update(); return o => { s.mode = o.mode || 'grow'; if (o.r !== undefined) go(o.r, 700); else update(); };
  }

  // ================================================================== 5. how far one lamp reaches
  function reach(fig) {
    const SHAPES = { stone: [L('Stone', '石头'), [[-1.15, -.55], [.15, -1.02], [1.2, -.35], [.95, .5], [.1, 1.02], [-.85, .62]]], triangle: [L('Triangle', '三角形'), ngon(3, Math.PI / 2, 1.25)], square: [L('Square', '正方形'), [[.95, .95], [-.95, .95], [-.95, -.95], [.95, -.95]]] };
    const s = { kind: 'stone', a: .4, long: 1.6, step: -1 }, shown = { x: 0, y: 0, z: .5 }, mod = (a, n) => (a % n + n) % n; let K, loop, e, value = null, goal = null;
    const st = stage(fig, `${tabs('kind', L('Shape', '形状'), Object.entries(SHAPES).map(([k, q]) => [k, q[0]]))}${CANVAS}${SAY}<div class="q-bar"><button type="button" class="q-go"></button></div>`, draw);
    const { $, $$, v } = st; $('.hw-stage').classList.add('flat');
    const unitPx = () => Math.min(v.w * (v.slim ? .25 : .27), (v.h - 80) * .33), px = p => [v.w / 2 + p[0] * unitPx(), (v.h - 106) / 2 - p[1] * unitPx()], back = (X, Y) => [(X - v.w / 2) / unitPx(), ((v.h - 106) / 2 - Y) / unitPx()];
    function shapeUp() { let P = SHAPES[s.kind][1]; const c = F.mul(P.reduce(F.add), 1 / P.length); K = F.shape(P.map(p => F.sub(p, c))); const cum = [0]; K.P.forEach((p, i) => cum.push(cum[i] + F.norm(K, F.sub(K.P[(i + 1) % K.P.length], p)))); loop = { cum, all: cum[cum.length - 1] }; s.a = mod(s.a, loop.all); }
    const along = t => { t = mod(t, loop.all); let i = 0; while (loop.cum[i + 1] < t) i++; const f = (t - loop.cum[i]) / (loop.cum[i + 1] - loop.cum[i]), a = K.P[i], b = K.P[(i + 1) % K.P.length]; return F.add(F.mul(a, 1 - f), F.mul(b, f)); };
    const arc = () => { const out = [along(s.a)]; for (let turn = 0; turn < 2; turn++) K.P.forEach((p, i) => { const t = loop.cum[i] + turn * loop.all; if (t > s.a + 1e-6 && t < s.a + s.long - 1e-6) out.push(p); }); out.push(along(s.a + s.long)); return out; };
    /** The place on the edge nearest to a point, measured along the walk. */
    const nearest = q => { let best = [9, 0]; K.P.forEach((a, i) => { const d = F.sub(K.P[(i + 1) % K.P.length], a), t = clamp(F.dot(F.sub(q, a), d) / F.dot(d, d)), l = F.len(F.sub(q, F.add(a, F.mul(d, t)))); if (l < best[0]) best = [l, mix(loop.cum[i], loop.cum[i + 1], t)]; }); return best[1]; };
    const ends = [0, 1].map(i => handle(st, i ? L('End of the arc', '弧的终点') : L('Start of the arc', '弧的起点'), {
      move: (dx, dy, mx, my) => { s.step = -1; if (mx !== undefined) { const t = nearest(back(mx, my)), l = mod(i ? t - s.a : s.a + s.long - t, loop.all); if (Math.abs(l - s.long) < loop.all / 2) { if (i) s.long = clamp(l, .1, 2.6); else if (l >= .1 && l <= 2.6) { s.a = t; s.long = l; } } } else { const d = (dx - dy) / 180; if (i) s.long = clamp(s.long + d, .1, 2.6); else s.a = mod(s.a + d, loop.all); } update(false); }, done: () => update() }));
    const tip = handle(st, L('Length of the arc', '弧的长度'), { move: dx => { s.step = -1; s.long = clamp(s.long + dx / (v.w - 20) * 2.7, .1, 2.6); update(false); }, done: () => update() });
    function update(aloud = true) {
      e = F.coverArc(K, arc()); const ok = s.long < 2 - 1e-9; s.step = clamp(s.step, -1, e.steps.length - 1); const p = e.steps[s.step]; goal = p ? F.coverArc(K, [p.from, p.to]) : e;
      st.text(p ? L(`<b>Step ${s.step + 1} measures ${num(2 * p.z)}.</b> It is ${pct(p.z)} of the longest line inside in the same direction (dashed), so a copy at ${pct(p.z)} holds it.`, `<b>第 ${s.step + 1} 步量得 ${num(2 * p.z)}。</b>它是同方向最长线段（虚线）的 ${pct(p.z)}，所以一个 ${pct(p.z)} 大小的副本就装得下。`) : ok ? (e.steps.length > 1 ? L(`<b>This arc measures ${num(s.long)}.</b> ${e.steps.map(q => pct(q.z)).join(' + ')}: one copy at ${pct(s.long / 2)} holds all of it, so one lamp lights it.`, `<b>这段弧长 ${num(s.long)}。</b>${e.steps.map(q => pct(q.z)).join(' + ')}：一个 ${pct(s.long / 2)} 大小的副本就能装下它，所以一盏灯照得全。`) : L(`<b>This arc measures ${num(s.long)}.</b> A copy at ${pct(s.long / 2)} holds all of it, so one lamp lights it.`, `<b>这段弧长 ${num(s.long)}。</b>一个 ${pct(s.long / 2)} 大小的副本就能装下它，所以一盏灯照得全。`)) : s.long < 2.005 ? L('<b>2.00: the limit.</b> The recipe asks for a copy at 100%, which is no smaller copy.', '<b>2.00：正好到界限。</b>按这个办法需要 100% 大的副本，那就不算缩小了。') : L(`<b>${num(s.long)}: past the limit.</b> The recipe now asks for a copy at ${pct(s.long / 2)}, which is no smaller copy.`, `<b>${num(s.long)}：过了界限。</b>按这个办法需要 ${pct(s.long / 2)} 大的副本，那就不算缩小了。`), aloud);
      $('.q-go').textContent = s.step < 0 ? L('Take it step by step', '一步一步来') : s.step < e.steps.length - 1 ? L('Next step', '下一步') : L('Add them up', '加起来'); press($$('[data-kind]'), 'kind', s.kind); st.wake();
    }
    fig.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.kind) { s.kind = b.dataset.kind; shapeUp(); s.step = -1; update(); } else if (b.className === 'q-go') { s.step = s.step === e.steps.length - 1 ? -1 : s.step + 1; update(); } });
    st.canvas.addEventListener('click', ev => { // tap a step, on the shape or on the scale
      const r = st.canvas.getBoundingClientRect(), X = ev.clientX - r.left, Y = ev.clientY - r.top; let t; if (Y > v.h - 62) t = value(X); else { const q = back(X, Y), n = nearest(q); if (F.len(F.sub(along(n), q)) * unitPx() > 22) t = -1; else t = mod(n - s.a, loop.all); }
      let i = -1, sum = 0; if (t >= 0 && t <= s.long) while (i < e.steps.length - 1 && sum <= t) sum += 2 * e.steps[++i].z; s.step = i === s.step ? -1 : i; update();
    });
    function draw(v, dt) {
      const { x } = v, k = unitPx(), ok = s.long < 2 - 1e-9, p = e.steps[s.step], tone = ok || p ? SOFT : TWO; let go = ease(shown, 'x', goal.v[0], dt, 16); go = ease(shown, 'y', goal.v[1], dt, 16) || go; go = ease(shown, 'z', goal.zeta, dt, 16) || go;
      const copy = K.P.map(q => px(F.add(F.mul(q, shown.z), [shown.x, shown.y]))); trace(x, copy); x.fillStyle = ok || p ? 'rgba(40,40,40,.07)' : TWO_WASH; x.fill(); trace(x, K.P.map(px)); x.lineWidth = 1.5; x.strokeStyle = INK; x.stroke();
      trace(x, copy); x.setLineDash(ok || p ? [] : [6, 5]); x.lineWidth = 1.5; x.strokeStyle = tone; x.stroke(); x.setLineDash([]);
      if (p) { const c = p.chord.map(px); line(x, c, INK, 1.5, [5, 5]); const [X, Y] = [Math.abs(c[1][0] - c[0][0]), Math.abs(c[1][1] - c[0][1])], steep = Y > X; word(v, L('longest: 2', '最长：2'), (c[0][0] + c[1][0]) / 2 + (steep ? 12 : 0), (c[0][1] + c[1][1]) / 2 - (steep ? 0 : 13 + 32 * Y / X), { color: INK, align: steep ? 'left' : 'center' }); }
      e.steps.forEach((t, i) => { x.globalAlpha = p && s.step !== i ? .3 : 1; line(x, [px(t.from), px(t.to)], ok || p ? ONE : TWO, 4.5); x.globalAlpha = 1; if (i) dotAt(x, px(t.from), 3.5, '#fff', ok || p ? ONE : TWO, 1.5); });
      { const q = copy.reduce((a, c) => c[1] > a[1] ? c : a); const c = p ? [q[0], q[1] + 14] : px([shown.x, shown.y]); if (p || k > 65) word(v, L(`copy at ${pct(shown.z)}`, `${pct(shown.z)} 的副本`), c[0], c[1], { color: tone, halo: !!p }); }
      if (ok && !p && F.len(e.v) > .02) { // the lamp of this arc, shining in from outside the copy
        const d = F.mul(e.v, 1 / F.len(e.v)), far = Math.max(...copy.map(c => F.dot(F.sub(back(...c), [0, 0]), d)), 1 / F.gauge(K.F, d)); arrow(x, px(F.mul(d, far + (v.slim ? 30 : 40) / k)), px(F.mul(d, far + 7 / k)), INK, 2);
      }
      ends.forEach((b, i) => { const q = px(along(s.a + (i ? s.long : 0))); dotAt(x, q, 7, '#fff', ok ? ONE : TWO, 3); b.put(q[0], q[1]); });
      value = ruler(v, v.h - 38, { max: 2.7, limit: 2, ticks: [0, 1, 2], parts: e.steps.map(q => 2 * q.z), pick: s.step, over: !ok && !p, label: L('the longest line inside', '里面最长的线段'), end: num(s.long) }); tip.put(10 + s.long / 2.7 * (v.w - 20), v.h - 34); return go;
    }
    shapeUp(); update(); shown.x = goal.v[0]; shown.y = goal.v[1]; shown.z = goal.zeta;
    return o => { if (o.kind) s.kind = o.kind; shapeUp(); if (o.a !== undefined) s.a = o.a; if (o.long) s.long = o.long; s.step = o.step ?? -1; update(); };
  }

  // ================================================================== 6. two lamps, a rim, six more
  const SOLIDS = { pebble: L('Pebble', '卵石'), octa: L('Octahedron', '八面体'), pyramid: L('Pyramid', '金字塔'), tetra: L('Tetrahedron', '四面体'), chip: L('Chipped box', '缺角盒子'), box: L('Box', '盒子') }, PRISM = L('Triangular prism', '三棱柱');
  /* Aims that show the construction well: a short rim, and copies clearly smaller than the solid. Found by searching
     random aims; the page still works everything out for the one it uses. */
  const GOOD = { pebble: [[.32, .2, -.93], [.83, -.56, -.02], [-.22, -.06, .97], [-.54, -.84, .08], [0, -.59, -.81]], octa: [[.11, .11, .99], [.99, .08, .07], [-.12, -.08, -.99], [-.97, -.16, -.16], [.18, .97, .14]], pyramid: [[.7, -.21, -.68], [-.4, .15, -.9], [-.62, -.39, .68], [-.86, -.19, -.47], [.55, .22, .8]], tetra: [[-.94, .31, .17], [.93, .37, .01], [.18, .97, .14], [.13, -.85, .51], [-.37, .11, -.92]], chip: [[.42, -.51, -.75], [-.34, .89, .3], [.71, .54, -.45], [-.4, .15, -.9], [-.92, .33, -.2]] };
  function rim(fig) {
    const s = { kind: 'octa', turn: yawPitch(.5, .35), u: unit([.72, -.42, -.55]), phase: 0, pick: -1 }, shown = { cut: 0, light: 0, grow: 0 }; let now = null, fit = null, good = [], job = 0, S = null, spin = null, value = null;
    const st = stage(fig, `${tabs('kind', L('Solid', '立体'), Object.entries(SOLIDS))}${CANVAS}${SAY}<div class="q-bar"><button type="button" class="q-go"></button><span class="q-label"></span></div>
      ${more(L('What the method needs for each solid', '这个办法对每种立体要几盏灯'), table([L('Solid', '立体'), L('Shortest rim', '最短的边缘'), L('Longest', '最长的'), L('Lamps this way', '这个办法要几盏'), L('Fewest', '其实最少')], [[SOLIDS.tetra, 6, 8, 6, 4], [SOLIDS.pyramid, 8, 10, 7, 5], [SOLIDS.octa, 8, 12, 7, 6], [PRISM, 10, 10, 8, 6], [SOLIDS.chip, 11, 12, 8, 7], [SOLIDS.box, 12, 12, 9, 8]]) + `<p>${L('A rim of length L needs one more arc than L/2 rounded down, plus the two opposite lamps. Eight is what the method can always afford, and most solids need fewer.', '长度为 L 的边缘，要切成 L/2 取整再加一段，再算上面对面的两盏灯。八盏是这个办法总能做到的，多数立体其实用不了这么多。')}</p>`)}`, draw);
    const { $, $$, v } = st, body = () => solid(s.kind);
    const main = handle(st, L('Main lamp. Drag to aim.', '主灯。拖动来瞄准。'), { move: (dx, dy) => { s.u = swing(S, s.u, dx, dy); measure(false); }, done: () => tell() });
    const six = Array.from({ length: 6 }, (_, i) => handle(st, L(`Lamp ${i + 1}: show its arc and copy`, `第 ${i + 1} 盏灯：看它的弧和副本`), { tap: () => choose(i) })), choose = i => { s.pick = s.pick === i ? -1 : i; tell(); };
    /** The rim for the current aim. A lamp that grazes a whole face gives no single curve, so lean it a hair. */
    function measure(aloud) {
      let xi = apply(flip(s.turn), s.u); now = null; for (let k = 0; k < 6 && !now; k++) { now = H.eightLamps(body(), xi); if (!now) xi = unit(add(xi, [.004 + k * .003, -.003, .005])); }
      now.xi = xi; now.ok = now.L < 12 - 1e-6; fit = null; clearTimeout(job); s.pick = -1; if (s.phase > 1) s.phase = 1; tell(aloud);
    }
    function tell(aloud) {
      const B = body(), box = s.kind === 'box'; if (s.phase >= 2) good = B.corners.map(i => now.lamps.some(u => H.lights(B, B.P[i], u))); const dark = s.phase >= 2 ? good.filter(q => !q).length : 0, each = num(now.L / 6), p = s.pick;
      st.text(p >= 0 && s.phase === 1 ? L(`<b>Arc ${p + 1}</b> measures ${each}, a sixth of the rim. ${now.ok ? 'One lamp can light all of it.' : 'One lamp is only sure of arcs under 2.'}`, `<b>第 ${p + 1} 段弧</b>长 ${each}，是边缘的六分之一。${now.ok ? '一盏灯就能照全。' : '一盏灯只保证照得全不到 2 的弧。'}`)
        : p >= 0 && !now.copies[p].sure ? L(`<b>Arc ${p + 1} has no lamp.</b> It measures exactly 2, and no lamp can be sure of that.`, `<b>第 ${p + 1} 段弧没有灯。</b>它正好是 2，没有哪盏灯保证照得全。`)
        : p >= 0 ? L(`<b>Lamp ${p + 1}</b> lights arc ${p + 1}, which measures ${each}. ${now.ok ? `A copy at ${pct(now.L / 12)} would hold that arc.` : 'It is only sure of arcs under 2.'}`, `<b>第 ${p + 1} 盏灯</b>照亮第 ${p + 1} 段弧，长 ${each}。${now.ok ? `一个 ${pct(now.L / 12)} 大小的副本就能装下这段弧。` : '一盏灯只保证照得全不到 2 的弧。'}`)
        : s.phase === 0 ? now.ok ? L(`<b>The rim measures ${num(now.L)}.</b> That is under 12, so six lamps can share it.`, `<b>边缘长 ${num(now.L)}。</b>不到 12，六盏灯分得完。`) : box ? L('<b>The rim measures 12.</b> However you turn a box, it is 12: not a hair to spare.', '<b>边缘长 12。</b>盒子怎么转都是 12，一丝余量也没有。') : L(`<b>The rim measures ${num(now.L)}.</b> Too long for six lamps. Turn the solid and look for a shorter one.`, `<b>边缘长 ${num(now.L)}。</b>六盏灯不够。转一转，找条短的。`)
        : s.phase === 1 ? now.ok ? L(`<b>Six arcs of ${each} each.</b> All under 2, so each is within reach of one lamp.`, `<b>六段弧，每段 ${each}。</b>都不到 2，每段一盏灯够得着。`) : L(`<b>Six arcs of ${each} each.</b> One lamp is only sure of arcs under 2.`, `<b>六段弧，每段 ${each}。</b>一盏灯只保证照得全不到 2 的弧。`)
        : s.phase === 2 ? !dark ? L(`<b>Two and six make eight.</b> All ${B.corners.length} corners are lit, and so is everything between them.`, `<b>二加六等于八。</b>${B.corners.length} 个角全亮了，角之间也都亮了。`) : L(`<b>${count(dark, 'corner stays', 'corners stay')} dark.</b> ${now.copies.some(c => !c.sure) ? 'Arcs of exactly 2 leave some lamps with nowhere to aim. ' : ''}`, `<b>还有 ${dark} 个角是暗的。</b>${now.copies.some(c => !c.sure) ? '弧正好是 2，有的灯就找不到方向。' : ''}`) + (box ? L('A box needs one lamp per corner instead.', '盒子要换个办法：一个角一盏灯。') : L('Turn the solid for a shorter rim.', '转一转，找条短一点的边缘。'))
        : fit ? L(`<b>Eight copies ${sized(fit.size) ? 'at ' + sized(fit.size) : 'just under full size'}.</b> No blue is left, so nothing is bare. Tap a patch to see its copy.`, `<b>八个${sized(fit.size) ? ' ' + sized(fit.size) + ' 大小' : '略小一点'}的副本。</b>没有蓝色剩下，就是没有一处露着。点一块，看它属于哪个副本。`) : L('Looking for a size that works…', '正在找合适的大小……'), aloud !== false, L(' Arrow keys turn the solid.', ' 方向键可以转动它。'));
      press($$('[data-kind]'), 'kind', s.kind); $('.q-label').textContent = L(`Step ${s.phase + 1} of 4`, `第 ${s.phase + 1} 步，共 4 步`); $('.q-go').textContent = next()[0]; st.wake();
    }
    const next = () => s.phase === 0 ? now.ok || s.kind === 'box' ? [now.ok ? L('Cut it in six', '切成六段') : L('Cut it in six anyway', '还是切成六段'), () => phase(1)] : [L('Find a shorter rim', '找条短一点的'), aimWell] : s.phase === 1 ? now.ok || s.kind === 'box' ? [L('Give each arc a lamp', '每段配一盏灯'), () => phase(2)] : [L('Find a shorter rim', '找条短一点的'), aimWell] : s.phase === 2 && now.ok ? [L('Trade lamps for copies', '把灯换成副本'), () => phase(3)] : [L('Start again', '从头再来'), () => phase(0)];
    function phase(p) {
      s.phase = p; s.pick = -1; tell(p < 3 || !!fit); if (p < 3 || fit) return;
      // Look for one size that fits all eight copies, a few steps at a time so the page stays quick.
      const search = H.findCopies({ B: body(), dirs: [...now.copies.map(c => c.v), mul(now.xi, -1), now.xi], reach: 1.25 }), was = now; let found = null;
      (function some() { if (was !== now) return; const t0 = performance.now(); let r; do { r = search.next(); if (!r.done) found = r.value; } while (!r.done && performance.now() - t0 < 10); if (r.done) { fit = found; tell(); } else job = setTimeout(some, 0); })();
    }
    /** Turn the solid to the nearest of its good aims. */
    function aimWell(then) {
      const from = s.turn, here = apply(flip(from), s.u), best = GOOD[s.kind].map(unit).sort((a, b) => dot(b, here) - dot(a, here))[0], a = apply(from, best); s.phase = 0; spin = null;
      if (calm.matches) { s.turn = times(towards(a, s.u), from); measure(); if (then > 0) phase(then); } else { spin = { t0: performance.now(), at: t => times(towards(a, s.u, t), from), then }; st.wake(); }
    }
    fig.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.kind) { spin = null; s.kind = b.dataset.kind; s.phase = 0; measure(); } else if (b.className === 'q-go' && !spin) next()[1](); });
    turnable(st, M => { spin = null; s.turn = times(M, s.turn); if (s.phase > 1) { s.u = unit(apply(M, s.u)); st.wake(); } else measure(false); }, { done: () => tell(), tap: (X, Y) => { if (s.phase < 1) return; if (Y > v.h - 60) { const i = Math.floor(value(X) / now.L * 6); if (i >= 0 && i < 6) choose(i); } else if (s.phase === 3 && fit) { const i = copyAt(S, list(), X, Y); if (i >= 0 && i < 6) choose(i); } } });
    const list = () => fit ? fit.shifts.map(q => ({ v: q, size: Math.min(.9995, fit.size) * mix(.6, 1, smooth(shown.grow)) })) : [];
    function draw(v, dt) {
      let go = false; if (spin) { const t = clamp((performance.now() - spin.t0) / 600), { then } = spin; s.turn = spin.at(smooth(t)); if (t === 1) spin = null; measure(!spin); if (!spin && then > 0) phase(then); go = true; }
      go = ease(shown, 'cut', s.phase > 0 ? 1 : 0, dt) || go; go = ease(shown, 'light', s.phase > 1 ? 1 : 0, dt, 7) || go; go = ease(shown, 'grow', s.phase === 3 && fit ? 1 : 0, dt, 6) || go;
      const { x } = v, B = body(), room = v.h - 68; S = scene(v, B, s.turn, [v.w / 2, room / 2], Math.min(v.w, room));
      const cp = shown.grow > .01, color = now.ok ? ONE : TWO, p = s.pick, L6 = now.copies.map((c, i) => ({ u: apply(s.turn, c.u), i, k: shown.light * (p < 0 ? cp ? .6 : 1 : p === i ? 1 : .3), dead: !c.sure })), all = [{ u: s.u, i: 6, k: p < 0 ? 1 : .3 }, { u: mul(s.u, -1), i: 7, k: p < 0 ? 1 : .3 }, ...(shown.light > .02 ? L6 : [])];
      const show = l => lamp(v, S, l.u, shown.light > .5 ? String(l.i + 1) : '', { k: l.k, bold: l.i === p, dead: l.dead }); all.forEach(l => { if (l.u[2] >= 0) show(l); });
      if (cp) copies(v, S, list(), p); else { faces(v, S, (n, f) => dot(f.n, now.xi) < 0 ? lit(n) : unlit(n)); edges(v, S); }
      now.arcs.forEach((a, i) => { const k = p < 0 ? cp ? 1 - shown.grow : 1 : p === i ? 1 : cp ? 0 : .25; if (k > .02) path(v, S, a.slice(1).map((q, j) => [a[j], q]).filter(([a, b]) => len(sub(a, b)) > 1e-6), color, k); });
      if (shown.cut > .02 && !cp) now.arcs.forEach((a, i) => { x.globalAlpha = shown.cut; dotAt(x, S.at(a[0]), 4, '#fff', color, 2); if (s.phase === 1) { const t = H.split(B, a, 2).arcs[0], m = t[t.length - 1], q = S.at(m), o = Math.hypot(q[0] - S.mid[0], q[1] - S.mid[1]) || 1; word(v, String(i + 1), q[0] + (q[0] - S.mid[0]) / o * 14, q[1] + (q[1] - S.mid[1]) / o * 14, { color, size: 13, weight: p === i ? 500 : 400 }); } x.globalAlpha = 1; });
      if (s.phase === 2 && shown.light > .5 && good.some(q => !q)) corners(v, S, good, shown.light); all.forEach(l => { if (l.u[2] < 0) show(l); });
      const shape = F.hull(B.corners.map(i => S.at(B.P[i]))), tail = u => [S.mid[0] - u[0] * S.far * S.scale, S.mid[1] + u[1] * S.far * S.scale], m = tail(s.u); main.put(m[0], m[1], s.phase < 2); six.forEach((b, i) => { const u = L6[i].u, q = tail(u); b.put(q[0], q[1], s.phase > 1 && (u[2] < 0 || !inside(shape, q))); });
      const pts = now.loop.map(i => B.P[i]); value = ruler(v, v.h - 38, { max: 13.4, limit: 12, ticks: [0, 2, 4, 6, 8, 10, 12], parts: s.phase > 0 ? now.arcs.map(() => now.L / 6) : pts.map((q, i) => H.norm(B, sub(pts[(i + 1) % pts.length], q))), pick: p, over: !now.ok, label: L('six lamps reach this far', '六盏灯只够到这里'), end: num(now.L) }); return go;
    }
    { // Open on an aim where the octahedron's rim is 12, so that there is something to put right: light nearly square on a face.
      const f = body().planes[0].n, lean = unit(add(mul(f, -1), [.16, .1, -.12])); s.turn = times(towards(apply(s.turn, lean), s.u), s.turn);
    }
    measure();
    return o => { spin = null; const same = !o.kind || o.kind === s.kind, ready = same && now.ok && s.phase > 0; if (o.kind) s.kind = o.kind; if (!ready) { s.phase = 0; measure(); } if (o.phase > 0 && s.kind !== 'box' && !ready) aimWell(o.phase); else phase(o.phase || 0); };
  }

  // ================================================================== 7. every aim at once
  function aims(fig) {
    const s = { kind: 'chip', t: .5, p: [-.42, .36], turn: yawPitch(-.5, .34), hot: null }, shown = { x: -.42, y: .36 }, tally = new Map(), small = document.createElement('canvas'); let B, avg = 12, sample = 0, falling = [], rings = [], stale = true, now = 12, S = null, G = null;
    const st = stage(fig, `${tabs('kind', L('Solid', '立体'), [['chip', L('Box', '盒子')], ['pebble', SOLIDS.pebble], ['octa', SOLIDS.octa], ['pyramid', SOLIDS.pyramid]])}${CANVAS}${SAY}
      <div class="q-bar"><button type="button" class="q-go">${L('Try 300 random aims', '随机试 300 个方向')}</button><label class="q-slide">${L('Corner cut off', '切掉的角')}<input type="range" min="0" max="1" step=".01"><b></b></label></div>
      ${more(L('The average, solid by solid', '每种立体的平均值'), table([L('Solid', '立体'), L('Average rim', '边缘平均长度'), L('With an ordinary ruler', '换成普通尺子')], [[SOLIDS.tetra, '7.30', '10.32'], [SOLIDS.pyramid, '8.69', '10.49'], [SOLIDS.octa, '9.40', '11.52'], [PRISM, '10.00', '10.93'], [L('Box, corner cut 100%', '盒子，切角 100%'), '10.82', '11.58'], [L('Box, corner cut 50%', '盒子，切角 50%'), '11.41', '11.79'], [L('Box, corner cut 5%', '盒子，切角 5%'), '11.94', '11.98'], [SOLIDS.box, '12.00', '12.00']]) + `<p>${L('An edge between faces that turn by 90° is on the rim for 90/180, or half, of all aims. A box has 12 edges of length 2, so its average is 12 × 2 × ½ = 12. The last column is four times the average width. It is never smaller than the average rim and never above 12.', '一条棱两边的面转过 90°，它就在 90/180，也就是一半的方向上落在边缘。盒子有 12 条棱，每条长 2，平均就是 12 × 2 × ½ = 12。最后一列是平均宽度的四倍，它不会小于边缘的平均长度，也不会超过 12。')}</p>`)}`, draw);
    const { $, $$, v } = st, slider = $('input'); $('.hw-stage').classList.add('flat');
    // Equal areas of the disc hold equal shares of all aims. An aim and its opposite have the same rim, so half the directions are enough.
    const toDir = p => { const q = p[0] * p[0] + p[1] * p[1], k = Math.sqrt(Math.max(0, 2 - q)); return [p[0] * k, p[1] * k, 1 - q]; }, toDisc = d => { const e = d[2] < -1e-9 ? mul(d, -1) : d, k = 1 / Math.sqrt(1 + Math.max(0, e[2])); return [e[0] * k, e[1] * k]; }, inBody = d => apply(flip(s.turn), d); let lo = 9.5, hi = 12.6;
    const ramp = l => l > 12 - 1e-6 ? [226, 152, 108] : [0, 1, 2].map(i => Math.round(mix([222, 233, 246][i], [96, 150, 214][i], clamp((11.95 - l) / (s.kind === 'chip' ? 2 : 5))))), css = l => `rgb(${ramp(l).join()})`;
    const layout = () => { if (v.h < 320 && !v.slim) return { top: -14, left: v.w * .6, size: Math.min(v.h, v.w * .3), R: Math.min(v.h / 2 - 10, v.w * .15), x: v.w * .42, y: v.h / 2, sx: v.w * .13, base: v.h - 24, X: l => mix(v.w * .62, v.w - 14, (l - lo) / (hi - lo)) }; const top = v.h - (v.slim ? 128 : 150), R = Math.min(top / 2 - 10, v.w * .235); return { top, left: 0, size: Math.min(top, v.w * .5), R, x: v.w * (v.slim ? .75 : .72), y: top / 2, sx: v.w * (v.slim ? .25 : .27), base: v.h - 24, X: l => mix(12, v.w - 14, (l - lo) / (hi - lo)) }; };
    const hold = p => { const l = Math.hypot(...p); s.p = l > .985 ? p.map(q => q * .985 / l) : p; };
    const grip = handle(st, L('Aim of the lamp. Drag over the map.', '灯的方向。在地图上拖动。'), { move: (dx, dy, mx, my) => { hold(mx === undefined ? [s.p[0] + dx / G.R, s.p[1] - dy / G.R] : [(mx - G.x) / G.R, (G.y - my) / G.R]); tell(false); }, done: () => tell() });
    const bulb = handle(st, L('Lamp. Drag to aim.', '灯。拖动来瞄准。'), { move: (dx, dy) => { hold(toDisc(swing(S, mul(toDir(s.p), -1), dx, dy))); tell(false); }, done: () => tell() });
    const spotAt = e => { const r = st.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    st.canvas.addEventListener('click', e => { const [X, Y] = spotAt(e), p = [(X - G.x) / G.R, (G.y - Y) / G.R]; if (Math.hypot(...p) < 1) { hold(p); tell(); } });
    const read = e => { const [X, Y] = spotAt(e); let best = null; if (Y > G.top && X > G.left) for (const k of tally.keys()) if (Math.abs(G.X(k / 10) - X) < 20 && (best === null || Math.abs(G.X(k / 10) - X) < Math.abs(G.X(best / 10) - X))) best = k; if (best !== s.hot) { s.hot = best; st.wake(); } };
    st.canvas.addEventListener('pointermove', read); st.canvas.addEventListener('pointerdown', read); st.canvas.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') { s.hot = null; st.wake(); } });
    function rebuild() { [lo, hi] = s.kind === 'chip' ? [9.5, 12.6] : [5.6, 13.4]; B = s.kind === 'chip' ? solid(s.t < .01 ? 'box' : 'chip', s.t < .01 ? undefined : s.t) : solid(s.kind); avg = H.averageRim(B); tally.clear(); sample = 0; falling = []; s.hot = null; stale = true; tell(); }
    function paint() { // the map, pixel by pixel, and the lines where the light grazes a face
      stale = false; const n = 200; small.width = small.height = n; const x = small.getContext('2d'), im = x.createImageData(n, n), M = flip(s.turn), N = B.planes.map(f => f.n), of = B.F.map(f => B.planes.findIndex(p => dot(p.n, f.n) > 1 - 1e-9)), E = B.E.map(e => [of[e.f[0]], of[e.f[1]], e.d]), side = new Float64Array(N.length);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = [(i + .5) / n * 2 - 1, 1 - (j + .5) / n * 2], q = p[0] * p[0] + p[1] * p[1]; if (q > 1.04) continue; const d = apply(M, toDir(q > .999 ? [p[0] / Math.sqrt(q) * .999, p[1] / Math.sqrt(q) * .999] : p)); for (let k = 0; k < N.length; k++) side[k] = N[k][0] * d[0] + N[k][1] * d[1] + N[k][2] * d[2]; let l = 0; for (const e of E) if (side[e[0]] * side[e[1]] < 0) l += e[2]; const c = ramp(l); im.data.set([c[0], c[1], c[2], 255], (j * n + i) * 4); }
      x.putImageData(im, 0, 0); rings = B.planes.map(p => { const m = apply(s.turn, p.n), a = unit(cross(m, Math.abs(m[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), b = cross(m, a); return Array.from({ length: 97 }, (_, i) => add(mul(a, Math.cos(i * Math.PI / 48)), mul(b, Math.sin(i * Math.PI / 48)))); });
    }
    function tell(aloud) {
      now = H.rimLength(B, inBody(toDir(s.p))); const chip = s.kind === 'chip'; slider.parentElement.hidden = !chip; slider.value = s.t; $('.q-slide b').textContent = pct(s.t); press($$('[data-kind]'), 'kind', s.kind);
      st.text(chip && s.t < .01 ? L('<b>Every aim gives exactly 12.</b> The average is 12 too, so no aim helps.', '<b>每个方向都恰好是 12。</b>平均也是 12，换哪个方向都没用。') : L(`<b>The average rim is ${num(avg)}.</b> Under 12, so some aims must be under 12 as well. This one gives ${num(now)}.`, `<b>边缘平均长 ${num(avg)}。</b>不到 12，所以一定有些方向也不到 12。现在这个方向是 ${num(now)}。`), aloud !== false); st.wake();
    }
    const count1 = l => { const k = Math.round(l * 10); tally.set(k, (tally.get(k) || 0) + 1); };
    function rain(quick) { const r = H.rng(sample + 17); for (let i = 0; i < 300; i++) { const d = H.randDir(r), l = H.rimLength(B, inBody(d)); sample++; if (quick || calm.matches) count1(l); else falling.push({ p: toDisc(d), l, t: -i / 300 * 1.2 }); } st.wake(); }
    fig.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.kind) { s.kind = b.dataset.kind; rebuild(); rain(true); } else if (b.className === 'q-go') rain(); });
    let due = 0; slider.addEventListener('input', () => { s.t = +slider.value; if (!due) due = requestAnimationFrame(() => { due = 0; rebuild(); rain(true); }); });
    function draw(v, dt) {
      const { x } = v, q = G = layout(); let go = ease(shown, 'x', s.p[0], dt, 16); go = ease(shown, 'y', s.p[1], dt, 16) || go; if (stale) paint();
      const u = mul(toDir([shown.x, shown.y]), -1), xi = inBody(u), over = now > 12 - 1e-6; S = scene(v, B, s.turn, [q.sx, q.y], q.size + 6); lamp(v, S, mul(u, -1), '');
      faces(v, S, (n, f) => dot(f.n, xi) < 0 ? lit(n) : unlit(n)); edges(v, S); path(v, S, H.rimEdges(B, xi).map(e => [B.P[e.a], B.P[e.b]]), over ? TWO : ONE); const a = lamp(v, S, u, '', { bold: true }); bulb.put(a[0], a[1]);
      // the map of all aims
      x.save(); x.beginPath(); x.arc(q.x, q.y, q.R, 0, 7); x.clip(); x.drawImage(small, q.x - q.R, q.y - q.R, q.R * 2, q.R * 2); for (const ring of rings) { x.beginPath(); let pen = false; for (const d of ring) { if (d[2] < -1e-9) { pen = false; continue; } const p = toDisc(d); pen ? x.lineTo(q.x + p[0] * q.R, q.y - p[1] * q.R) : x.moveTo(q.x + p[0] * q.R, q.y - p[1] * q.R); pen = true; } x.lineWidth = rings.length > 12 ? .8 : 1.5; x.strokeStyle = '#fff'; x.stroke(); } x.restore();
      const m = [q.x + shown.x * q.R, q.y - shown.y * q.R]; dotAt(x, m, 7, '#fff', INK, 2); word(v, num(now), m[0] + (shown.x > .45 ? -13 : 13), m[1], { color: INK, align: shown.x > .45 ? 'right' : 'left', size: 13, weight: 500 }); grip.put(m[0], m[1]);
      // how often each length turned up
      const bars = [...tally].sort((a, b) => a[0] - b[0]), all = bars.reduce((t, b) => t + b[1], 0), top = q.top + 38, tall = q.base - top, most = Math.max(30, ...tally.values()), w = Math.max(4, q.X(6.1) - q.X(6) - 2);
      line(x, [[q.X(lo), q.base], [q.X(hi), q.base]], LINE); for (const k of s.kind === 'chip' ? [10, 11, 12] : [6, 8, 10, 12]) word(v, String(k), q.X(k), q.base + 13, { color: k === 12 ? INK : FAINT }); line(x, [[q.X(12), top - 8], [q.X(12), q.base]], GREY, 1, [3, 3]);
      bars.forEach(([k, n], i) => { const h = n / most * tall, X = q.X(k / 10); x.fillStyle = css(k >= 120 ? 12 : k / 10); x.fillRect(X - w / 2, q.base - h, w, h); const share = bars.length < 4 && all > 40, on = s.hot === k; if (share || on) { const right = k < 120 && X > 90 || X > v.w - 60; word(v, on ? L(`${n} of ${all} aims`, `${all} 个里的 ${n} 个`) : pct(n / all), right ? X - w / 2 - 6 : X + w / 2 + 6, share ? q.base - 9 : q.base - h - 8, { color: INK, align: right ? 'right' : 'left' }); } });
      const g = q.X(avg), text = L(`average ${num(avg)}`, `平均 ${num(avg)}`); line(x, [[g, top - 8], [g, q.base]], INK, 1.5); word(v, text, Math.min(g + 5, v.w - 4), top - 17, { color: INK, align: 'right', weight: 500 }); if (g - q.X(lo) > 240) word(v, L(`rim length in ${sample} random aims`, `${sample} 个随机方向的边缘长度`), q.X(lo), top - 17, { align: 'left' });
      for (const f of falling) { f.t += dt * 1.9; if (f.t < 0) continue; const t = clamp(f.t); x.fillStyle = INK; x.beginPath(); x.arc(mix(q.x + f.p[0] * q.R, q.X(Math.round(f.l * 10) / 10), smooth(t)), mix(q.y - f.p[1] * q.R, q.base - (tally.get(Math.round(f.l * 10)) || 0) / most * tall, t * t), 1.6, 0, 7); x.fill(); if (f.t >= 1) count1(f.l); go = true; } falling = falling.filter(f => f.t < 1); return go;
    }
    rebuild(); rain(true); return o => { if (o.kind) s.kind = o.kind; if (o.t !== undefined) s.t = o.t; rebuild(); rain(true); };
  }

  // ================================================================== build each figure when it comes near; links drive them
  const makers = { 'hw-cover': cover, 'hw-lamps': lamps, 'hw-years': years, 'hw-shortcut': shortcut, 'hw-reach': reach, 'hw-rim': rim, 'hw-aims': aims }, built = {};
  function build(id) { const fig = document.getElementById(id); if (!fig || built[id]) return; try { built[id] = makers[id](fig); fig.classList.add('ready'); } catch (error) { console.error(error); built[id] = () => {}; window.figureFailed(fig); } }
  Object.keys(makers).forEach(id => { const fig = document.getElementById(id); if (fig) window.whenNear(fig, () => build(id)); });
  /** Bring a figure into view so that its sentence and controls are on screen, not just its picture. The space left under
      it is where the site puts its "Back to where you were" button. */
  function showWhole(el) {
    const r = el.getBoundingClientRect(), under = 62, over = r.top < 0 ? 66 : 14; if (r.top >= over - 2 && r.bottom <= innerHeight - under + 2) return; // scrolling up brings the page header back
    const slack = innerHeight - under - over - r.height, top = slack >= 0 ? over + Math.min(slack / 2, 60) : innerHeight - under - r.height; scrollTo({ top: scrollY + r.top - top, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a.act'), id = a && a.hash.slice(1), fig = makers[id] && document.getElementById(id); if (!fig) return; e.preventDefault(); build(id); built[id](JSON.parse(a.dataset.go || '{}')); showWhole(fig.querySelector('.hw-body')); });
})();
