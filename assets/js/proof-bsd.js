// The seven figures of "Counting points to find solutions". The mathematics is in proof-bsd-core.js.
(function () {
  'use strict';
  const M = window.ProofBSD, zh = document.documentElement.lang.startsWith('zh');
  if (!M || !document.querySelector('figure.bsd')) return;
  const L = (en, cn) => zh ? cn : en, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#282828', SOFT = '#5f5c59', FAINT = '#757270', LINE = '#dedcd8', HAIR = '#eeece9', REST = '#bab7b2', ONE = '#0155bf', TWO = '#c2500a', WASH = '#dbe7f6';
  const FONT = getComputedStyle(document.body).getPropertyValue('--font-sans') || 'sans-serif';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, even = t => t;
  const nice = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','), minus = s => String(s).replace('-', '−'), fix = (v, d = 2) => minus((Math.abs(v) < .5 / 10 ** d ? 0 : v).toFixed(d));
  const html = s => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
  const fr = q => minus(q[0]) + (q[1] === 1n ? '' : '/' + q[1]), num = q => Number(q[0]) / Number(q[1]);
  const pause = () => new Promise(r => setTimeout(r, 0));
  // Run a long loop in slices of a few milliseconds.
  async function slices(n, fn, stale = () => false) { let t = performance.now(); for (let i = 0; i < n; i++) { fn(i); if (performance.now() - t > 9) { await pause(); if (stale()) return false; t = performance.now(); } } return true; }

  // ---- Shared machinery ----------------------------------------------------
  // Call draw(ms) on every frame while it returns true and the host is on screen; wake() asks for a frame.
  function animate(host, draw) {
    let raf = 0, seen = false, last = 0;
    const tick = now => { raf = 0; const dt = last ? Math.min(200, now - last) : 16; last = now; if (draw(dt)) wake(); else last = 0; };
    const wake = () => { if (seen && !raf) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0; last = 0; } }).observe(host);
    new ResizeObserver(wake).observe(host);
    return wake;
  }
  // Timed changes that advance with the frames, so they pause off screen. stop() drops whatever is running.
  function timeline(wake) {
    let list = [];
    return {
      go(ms, fn, curve = ease) { if (calm.matches) ms = 0; return new Promise(done => { list.push({ t: 0, ms, fn, curve, done }); wake(); }); },
      step(dt) { for (const a of list.slice()) { a.t += dt; const k = a.ms ? Math.min(1, a.t / a.ms) : 1; a.fn(a.curve(k)); if (k >= 1) { list = list.filter(x => x !== a); a.done(); } } return list.length > 0; },
      stop() { list = []; }
    };
  }
  // Match a canvas to its box. Returns a cleared context in CSS pixels, and the size.
  function pen(c) {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, 3), W = Math.round(w * d), H = Math.round(h * d);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round'; return [g, w, h];
  }
  const path = (g, pts, col, lw = 1, dash = []) => { g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash); g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); g.setLineDash([]); };
  const dot = (g, x, y, r, fill, edge, lw = 1.5) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = lw; g.stroke(); } };
  // Words on a drawing, with a white edge so that lines behind them do not get in the way. They stay inside a width when given one.
  function words(g, s, x, y, { col = FAINT, align = 'left', size = 13, weight = 400, w = 0 } = {}) {
    g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'left'; const t = g.measureText(s).width; x -= align === 'center' ? t / 2 : align === 'right' ? t : 0; if (w) x = clamp(x, 2, Math.max(2, w - t - 2));
    g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); return t;
  }
  function tabs(label, items, pick, now) {
    const box = html(`<div class="q-tabs" role="group" aria-label="${label}"></div>`); box.set = v => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); };
    for (const [v, text] of items) { const b = html(`<button type="button" data-v="${v}">${text}</button>`); b.addEventListener('click', () => { box.set(v); pick(+v); }); box.append(b); }
    box.set(now); return box;
  }
  const say = (p, text) => { if (p.innerHTML !== text) p.innerHTML = text; };
  const local = (c, e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // A handle to pull. Only the handle keeps the page from scrolling.
  function grip(view, label, { cls = '', move, end, tap, key, slider }) {
    const el = html(`<button type="button" class="bs-grip ${cls}" ${slider ? 'role="slider"' : ''} aria-label="${label}"></button>`); view.append(el);
    el.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true, focusVisible: false }); el.setPointerCapture(e.pointerId); const [x0, y0] = local(view, e); let far = 0;
      const on = v => { const [x, y] = local(view, v); far = Math.max(far, Math.hypot(x - x0, y - y0)); if (far > 4) move(x, y, x - x0, y - y0); };
      const off = v => { el.removeEventListener('pointermove', on); el.removeEventListener('pointerup', off); el.removeEventListener('pointercancel', off); if (far > 4) { if (end) end(); } else if (tap && v.type === 'pointerup') tap(...local(view, v)); };
      el.addEventListener('pointermove', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off);
    });
    el.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d && key) { e.preventDefault(); key(d, e.key); } });
    return { el, at(x, y) { el.style.transform = `translate(${x}px,${y}px)`; }, hide(v) { el.hidden = v; }, value(v, text) { el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', text); } };
  }

  // Points modulo every prime below 10,000 on one curve.
  const RANKED = ['11a', '37a', '389a', '5077a', '234446a'], P4 = M.primes(10000), lists = {};
  function counts(key, upTo = 10000) {
    const job = lists[key] ||= { list: [], want: 0, wait: Promise.resolve() };
    if (job.want < upTo) { job.want = upTo; job.wait = job.wait.then(() => { const rest = P4.filter((p, i) => i >= job.list.length && p <= upTo); return slices(rest.length, i => job.list.push([rest[i], M.ap(M.CURVES[key].E, rest[i])])); }); }
    return job.wait.then(() => job.list);
  }

  // ---- Figure 1: a line through two solutions finds a third ------------------
  function lineFigure(body) {
    body.innerHTML = `<div class="bs-top"></div><div class="bs-view"><canvas role="img" aria-label="${L('The curve y² + y = x³ − 7x + 6 with its solutions as dots, and a line through two of them', '曲线 y² + y = x³ − 7x + 6，解画成圆点，一条直线穿过其中两个')}"></canvas></div><p class="q-say bs-say" role="status"></p>
      <div class="q-bar"><button type="button" class="q-go">${L('Draw every line', '画出所有直线')}</button></div><div class="bs-xs" role="group" aria-label="${L('Whole numbers x that have a solution', '有解的整数 x')}"><p class="q-label"></p></div>`;
    const $ = s => body.querySelector(s), view = $('.bs-view'), c = $('canvas'), text = $('.bs-say'), xs = $('.bs-xs'), tally = $('.bs-xs p');
    const all = M.lattice(6), known = new Map(all.map(n => [n.v.join(), n])), wholes = [...new Set(all.filter(n => n.whole).map(n => Number(n.P[0][0])))].sort((a, b) => a - b);
    const SEEDS = [[0, 0, 1], [0, 1, 0], [1, 0, 0]], V = { x0: -4.3, x1: 6.1, y0: -9.6, y1: 8.6 }, T = timeline(() => wake());
    let S = new Map(), hands = [], next = 0, rays = [], found = null, hover = null, busy = false, ticket = 0, seeds = 3;
    const node = v => { const k = v.join(); if (!known.has(k)) { let P = null; v.forEach((n, i) => { let m = null; for (let j = 0; j < Math.abs(n); j++) m = M.add(m, M.BASE[i]); P = M.add(P, n < 0 ? M.negate(m) : m); }); known.set(k, { v, P, h: M.height(v), whole: P[0][1] === 1n }); } const n = known.get(k); n.x ??= num(n.P[0]); n.y ??= num(n.P[1]); return n; };
    const X = x => (x - V.x0) / (V.x1 - V.x0) * c.clientWidth, Y = y => (V.y1 - y) / (V.y1 - V.y0) * c.clientHeight, inside = n => n.x > V.x0 && n.x < V.x1 && n.y > V.y0 + 1 && n.y < V.y1;
    // The real points: an oval between the first two roots of 4x³ − 28x + 25, and a branch from the third.
    const f = x => 4 * x ** 3 - 28 * x + 25, R = [[-4, -2], [0, 1.5], [1.5, 3]].map(([p, q]) => { for (let i = 0; i < 50; i++) { const m = (p + q) / 2; if (f(p) * f(m) <= 0) q = m; else p = m; } return (p + q) / 2; });
    const half = (x, s) => [x, (-1 + s * Math.sqrt(Math.max(0, f(x)))) / 2], range = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
    const oval = [1, -1].flatMap(s => range(200, t => half((R[0] + R[1]) / 2 - s * (R[1] - R[0]) / 2 * Math.cos(Math.PI * t), s))), branch = range(600, t => half(R[2] + (V.x1 - R[2]) * (2 * t - 1) ** 2, t < .5 ? 1 : -1)).filter(p => p[1] > V.y0 && p[1] < V.y1);
    const slope = (a, b) => Math.abs(a.x - b.x) > 1e-9 ? (b.y - a.y) / (b.x - a.x) : Math.abs(a.y - b.y) < 1e-9 && Math.abs(2 * a.y + 1) > 1e-9 ? (3 * a.x * a.x - 7) / (2 * a.y + 1) : null;
    const third = () => { const [a, b] = hands, l = slope(a, b); if (l === null) return null; const x = l * l - a.x - b.x; return { x, y: a.y + l * (x - a.x), l }; };
    const name = n => { const p = q => q[1] === 1n ? minus(q[0]) : M.digits(q) > 5 ? L(M.digits(q) + ' digits', M.digits(q) + ' 位数') : fr(q); return `(${p(n.P[0])}, ${p(n.P[1])})`; };
    const wake = animate(view, dt => {
      const more = T.step(dt), [g, w, h] = pen(c);
      for (let x = Math.ceil(V.x0); x < V.x1; x++) { path(g, [[X(x), 0], [X(x), h - 20]], x ? HAIR : LINE); words(g, minus(x), X(x), h - 4, { align: 'center', size: 12 }); } for (let y = -8; y < V.y1; y += 2) path(g, [[0, Y(y)], [w, Y(y)]], y ? HAIR : LINE);
      g.save(); g.beginPath(); g.rect(0, 0, w, h - 20); g.clip(); path(g, [...oval.map(p => [X(p[0]), Y(p[1])])], INK, 1.5); path(g, branch.map(p => [X(p[0]), Y(p[1])]), INK, 1.5); g.restore();
      for (const r of rays) { g.globalAlpha = r.o; path(g, [[X(r.a.x), Y(r.a.y)], [X(mix(r.a.x, r.b.x, r.k)), Y(mix(r.a.y, r.b.y, r.k))]], REST); } g.globalAlpha = 1;
      const t = !busy && hands.length ? third() : null;
      if (!busy && hands.length) {
        const a = hands[0]; if (t) path(g, [[0, Y(a.y + t.l * (V.x0 - a.x))], [w, Y(a.y + t.l * (V.x1 - a.x))]], ONE, 1.5); else path(g, [[X(a.x), 0], [X(a.x), h - 20]], ONE, 1.5);
        if (t && inside(t)) path(g, [[X(t.x), Y(t.y)], [X(t.x), Y(-1 - t.y)]], ONE, 1, [3, 4]);
      }
      for (const n of S.values()) if (!n.whole && inside(n)) dot(g, X(n.x), Y(n.y), 2.5 * n.pop, '#6f9cd8'); for (const n of S.values()) if (n.whole && inside(n)) dot(g, X(n.x), Y(n.y), 4.5 * n.pop, ONE);
      if (t) {
        if (inside(t)) { dot(g, X(t.x), Y(t.y), 6, '#fff', ONE, 2); if (found) words(g, name(found), X(t.x), Y(t.y) - 13, { col: ONE, align: 'center', weight: 500, w }); }
        else { const a = hands[0], k = Math.min(...[[t.x - a.x, V.x0 - a.x, V.x1 - a.x], [t.y - a.y, V.y0 + 1 - a.y, V.y1 - a.y]].map(([d, lo, hi]) => d > 0 ? hi / d : d < 0 ? lo / d : 1e9)), x = X(a.x + (t.x - a.x) * k), y = Y(a.y + (t.y - a.y) * k); words(g, L('meets it further out', '在更远处相交') + (found ? L(' at ', '：') + name(found) : ''), x - 10, y < h / 2 ? Math.max(16, y + 16) : Math.min(h - 28, y - 12), { col: ONE, align: 'right', weight: 500, w }); }
      }
      if (hover) { dot(g, X(hover.x), Y(hover.y), 7, null, INK); words(g, name(hover), X(hover.x), Y(hover.y) - 13, { col: INK, align: 'center', w }); }
      hands.forEach((p, i) => { grips[i].at(X(p.x), Y(p.y)); grips[i].hide(busy); }); return more;
    });
    const put = v => { const k = v.join(); if (S.has(k)) return; const n = node(v); S.set(k, n); n.pop = 0; T.go(300, t => { n.pop = t; }); };
    const count = () => { const lit = new Set([...S.values()].filter(n => n.whole).map(n => Number(n.P[0][0]))); xs.querySelectorAll('button').forEach(b => { const on = lit.has(+b.dataset.x); b.classList.toggle('lit', on); b.setAttribute('aria-label', `x = ${b.dataset.x}, ` + (on ? L('found', '已找到') : L('not found', '未找到'))); }); tally.innerHTML = L(`Whole-number solutions have one of these 18 values of x. Found so far: <b>${lit.size}</b>.`, `整数解的 x 只有这 18 个值。已找到：<b>${lit.size}</b> 个。`); return lit.size; };
    function settle() { // both handles rest on solutions: take what the line gives
      const [p, q] = hands, sum = p.v.map((x, i) => x + q.v[i] || 0);
      if (!sum.some(Boolean)) { found = null; say(text, L('Straight up and down. This line never meets the curve again, so it gives nothing new. Pull one end elsewhere.', '这条线是竖直的，不会再碰到曲线，得不到新解。把一头拉到别处试试。')); return wake(); }
      const t = found = node(sum.map(x => -x || 0)), old = S.has(sum.join()); put(t.v); put(sum); count(); const long = M.digits(t.P[0]) > 5 || String(t.P[1][0]).length > 9, at = long ? L(`fractions of up to ${Math.max(...t.P.flat().map(z => String(z < 0n ? -z : z).length))} digits`, `最长 ${Math.max(...t.P.flat().map(z => String(z < 0n ? -z : z).length))} 位数的分数`) : `<b>(${fr(t.P[0])}, ${fr(t.P[1])})</b>`;
      say(text, (p === q ? L('Both ends on one dot: the line just touches the curve there, and meets it again at ', '两头放在同一个点上，直线就在那里贴着曲线，再次相交于 ') : L('The line meets the curve a third time at ', '直线与曲线的第三个交点是 ')) + at + (old ? L('. You already had that one.', '。这个你已经有了。') : L('. That is a solution too, and so is its mirror image.', '。它也是解，它的镜像也是。'))); wake();
    }
    const near = (x, y, reach) => { let best = null; for (const n of S.values()) if (inside(n)) { const d = Math.hypot(X(n.x) - x, Y(n.y) - y) * (n.whole ? .75 : 1); if (d < reach) { reach = d; best = n; } } return best; };
    const set = (i, n) => { hands[i] = n; next = 1 - i; hover = null; settle(); };
    const grips = [0, 1].map(i => grip(view, L(`End ${i + 1} of the line. Arrow keys move it to the next solution.`, `直线的第 ${i + 1} 头。方向键把它移到下一个解。`), {
      cls: 'ring', move(x, y) { found = hover = null; const n = near(x, y, 13); if (n) hands[i] = n; else { let d = 1e9; for (const p of [...oval, ...branch]) { const k = Math.hypot(X(p[0]) - x, Y(p[1]) - y); if (k < d) { d = k; hands[i] = { x: p[0], y: p[1] }; } } } say(text, L('The line always meets the curve a third time. Let go near a dot, and that third point will be a solution.', '直线总会第三次碰到曲线。在圆点附近松手，第三个交点就是一个解。')); wake(); },
      end() { set(i, near(X(hands[i].x), Y(hands[i].y), 1e9)); }, tap() { set(1 - i, hands[i]); },
      key(d) { const list = [...S.values()].filter(inside).sort((p, q) => p.x - q.x || p.y - q.y); set(i, list[(list.indexOf(hands[i]) + Math.sign(d) + list.length) % list.length]); }
    }));
    function reset(n) {
      T.stop(); ticket++; busy = false; seeds = n; keys.set(n); S = new Map(); rays = []; found = hover = null;
      for (const v of SEEDS.slice(0, n)) for (const s of [1, -1]) { const u = node(v.map(x => x * s || 0)); u.pop = 1; S.set(u.v.join(), u); }
      hands = n === 1 ? [node([0, 0, 1]), node([0, 0, 1])] : [node([0, 1, 0]), node([0, 0, 1])]; count(); settle();
    }
    async function drawAll() {
      const me = ++ticket; T.stop(); for (const n of S.values()) n.pop = 1; busy = true; found = hover = null;
      for (;;) {
        const A = [...S.values()], add = new Map(), lines = [];
        await slices(A.length, i => { const p = A[i]; for (const q of A) { const v = p.v.map((x, i) => x + q.v[i] || 0), k = v.join(); if (S.has(k) || add.has(k) || !v.some(Boolean) || M.height(v) >= 6) continue; add.set(k, v); if (lines.length < 90) lines.push({ a: p, b: node(v.map(x => -x || 0)), k: 0, o: .8 }); } }, () => me !== ticket); if (me !== ticket) return;
        if (!add.size) break; rays = lines; await T.go(600, t => lines.forEach(r => { r.k = t; })); if (me !== ticket) return;
        for (const v of add.values()) put(v); count(); await T.go(400, t => lines.forEach(r => { r.o = .8 * (1 - t); })); if (me !== ticket) return;
      }
      rays = []; busy = false; const lit = count(); const far = hands[0].v.map((x, i) => -x - hands[1].v[i] || 0); found = far.some(Boolean) ? node(far) : null;
      say(text, seeds === 3 ? L(`<b>All 18.</b> Three starting solutions build everything here. I stop at numbers of six digits; the lines and the solutions go on forever.`, `<b>18 个齐了。</b>三个起点就能造出这里的一切。数字长到六位我就停了，直线和解都没有尽头。`) : L(`Stuck at <b>${lit} of 18</b>. However long you go on, ${seeds === 1 ? 'one starting solution' : 'these two'} will never reach the others.`, `停在 <b>${lit} / 18</b>。不管再画多久，${seeds === 1 ? '一个起点' : '这两个起点'}永远到不了其余的。`)); wake();
    }
    c.addEventListener('click', e => { const n = !busy && near(...local(c, e), 26); if (n) set(next, n); });
    c.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || busy) return; const n = near(...local(c, e), 14); c.style.cursor = n ? 'pointer' : ''; if (n !== hover) { hover = n; wake(); } }); c.addEventListener('pointerleave', () => { hover = null; wake(); });
    for (const x of wholes) { const b = html(`<button type="button" data-x="${x}">${minus(x)}</button>`); xs.append(b); b.addEventListener('click', () => { const n = [...S.values()].filter(q => q.whole && Number(q.P[0][0]) === x).sort((p, q) => q.y - p.y)[0]; hover = n && inside(n) ? n : null; say(text, n ? L(`At x = ${minus(x)} there is <b>(${minus(x)}, ${nice(n.y)})</b>, and its mirror image. Put it in the equation and both sides give ${nice(n.y * n.y + n.y)}.`, `x = ${minus(x)} 处有 <b>(${minus(x)}, ${nice(n.y)})</b> 和它的镜像。代进方程，两边都等于 ${nice(n.y * n.y + n.y)}。`) : L(`Nothing at x = ${minus(x)} yet.`, `x = ${minus(x)} 处还没有找到。`)); wake(); }); }
    const keys = tabs(L('Number of starting solutions', '起点解的个数'), [[1, L('Start from one solution', '从一个解出发')], [2, L('two', '两个')], [3, L('three', '三个')]], reset, 3); $('.bs-top').append(keys);
    $('.q-go').addEventListener('click', drawAll); reset(3);
    return { go(d) { reset(d.seeds || 3); if (d.all) drawAll(); } };
  }

  // ---- Figure 2: the running product -------------------------------------------
  const LL = p => Math.log(Math.log(p));
  function productFigure(body) {
    const NAMES = ['A', 'B', 'C', 'D', 'E'], KEYS = ['37a', '5077a', '11a', '234446a', '389a'], rankOf = i => M.CURVES[KEYS[i]].rank;
    body.innerHTML = `<div class="bs-top"></div><div class="bs-view"><canvas role="img" aria-label="${L('The running product for the chosen curve, on scales where steady growth is a straight line', '所选曲线的累乘结果。在这种刻度上，稳定增长是一条直线')}"></canvas></div><p class="q-say bs-say" role="status"></p>
      <div class="q-bar"><button type="button" class="q-go">${L('Show the answer', '看答案')}</button><button type="button" class="q-btn"></button></div>
      <details class="q-more" data-one><summary>${L('One count, drawn', '把一次计数画出来')}</summary><div class="bs-one"><canvas role="img" aria-label="${L('Every pair of remainders, with the solutions marked', '所有余数对，解已标出')}"></canvas><div><p class="bs-note" role="status"></p><label class="q-slide"><span>${L('Prime', '素数')}</span><input type="range" min="0" max="14" value="2"><b></b></label></div></div></details>
      <details class="q-more" data-all><summary>${L('All five answers', '五条曲线的答案')}</summary><div class="bs-scroll"></div></details>`;
    const $ = s => body.querySelector(s), view = $('.bs-view'), c = $('canvas'), text = $('.bs-say'), open = $('.q-go'), more = $('.q-btn'), one = $('[data-one]'), T = timeline(() => wake());
    let curve = 1, list = [], prod = [], n = 0, reach = 1000, tilt = 2, mine = false, shown = false, mid = null, look = -1, ticket = 0, done = false;
    const box = () => ({ l: 52, r: c.clientWidth - 24, t: 14, b: c.clientHeight - 24 }), X = l => mix(box().l, box().r, (l - LL(5)) / (LL(10000) - LL(5))), Y = v => mix(box().b, box().t, v / 9.6);
    const hold = () => { let x = LL(6500); const top = 9.3; if (mid[1] + tilt * (x - mid[0]) > top) x = mid[0] + (top - mid[1]) / tilt; return [x, mid[1] + tilt * (x - mid[0])]; };
    const wake = animate(view, dt => {
      const busy = T.step(dt), [g, w] = pen(c), q = box();
      for (const v of [1, 10, 100, 1000, 10000]) { const y = Y(Math.log(v)); path(g, [[q.l, y], [q.r, y]], v > 1 ? HAIR : LINE); words(g, nice(v), q.l - 8, y + 4, { align: 'right', size: 12 }); }
      for (const p of [5, 10, 100, 1000, 10000]) if (w > 350 || p !== (reach < 10000 ? 10000 : 1000)) words(g, p === 5 ? 'P = 5' : nice(p), X(LL(p)), q.b + 18, { align: 'center', size: 12 }); words(g, L('product so far', '累乘结果'), q.l + 4, q.t + 10, { size: 12 });
      const pts = []; for (let i = 0; i < n; i++) if (prod[i][0] >= 5) pts.push([X(LL(prod[i][0])), Y(prod[i][1])]); if (pts.length) path(g, pts, ONE, 1.6);
      const ready = done && mid; pull.hide(!ready);
      if (ready) {
        const line = (m, col, dash) => { g.save(); g.beginPath(); g.rect(q.l, q.t, q.r - q.l, q.b - q.t); g.clip(); path(g, [[X(LL(12)), Y(mid[1] + m * (LL(12) - mid[0]))], [q.r, Y(mid[1] + m * (LL(10000) - mid[0]))]], col, 1.5, dash); g.restore(); };
        if (shown) { line(rankOf(curve), INK, [5, 5]); const y = Y(mid[1] + rankOf(curve) * (LL(10000) - mid[0])); words(g, L(`true slope ${rankOf(curve)}`, `正确斜率 ${rankOf(curve)}`), q.r, tilt > rankOf(curve) ? y + 46 : Math.max(12, y - 14), { col: INK, align: 'right' }); }
        line(tilt, INK, []); const [x, y] = hold(); pull.at(X(x), Y(y)); words(g, L(`slope ${fix(tilt)}`, `斜率 ${fix(tilt)}`), X(x) - 16, Y(y) - 8 < 14 ? Y(y) + 5 : Y(y) - 8, { col: INK, align: 'right', weight: 500 });
      }
      if (look >= 0 && look < n) { const [p, v] = prod[look], N = p + 1 - list.find(a => a[0] === p)[1], x = X(LL(p)), y = Y(v); dot(g, x, y, 4, ONE, '#fff', 2); words(g, L(`p = ${nice(p)}: ${nice(N)} points, product ${Math.exp(v).toFixed(1)}`, `p = ${nice(p)}：${nice(N)} 个点，累乘 ${Math.exp(v).toFixed(1)}`), x, y > q.b - 60 ? y - 18 : y + 26, { col: ONE, align: 'center', weight: 500, w }); }
      return busy;
    });
    function read() {
      pull.value(+tilt.toFixed(2), L(`slope ${tilt.toFixed(2)}`, `斜率 ${tilt.toFixed(2)}`)); const k = Math.round(tilt);
      if (shown) { const m = M.slope(prod, reach).m, r = rankOf(curve), off = Math.round(m) !== r; say(text, L(`The rank is <b>${r}</b>. The best-fitting line has slope <b>${fix(m)}</b>, `, `秩是 <b>${r}</b>。最贴合的直线斜率是 <b>${fix(m)}</b>，`) + (off ? L(`which rounds to <span class="wrong">${Math.round(m)}, the wrong answer</span>. The counts are right. The product is this noisy.`, `四舍五入是 <span class="wrong">${Math.round(m)}，答错了</span>。计数没有错，是这个乘积本来就这么晃。`) : L('so this time it gives the right answer.', '这一次答对了。'))); }
      else say(text, mine ? L(`Slope ${fix(tilt)}, so you say this curve has rank <b>${k}</b>.`, `斜率 ${fix(tilt)}，也就是说，你认为这条曲线的秩是 <b>${k}</b>。`) : L(`Curve ${NAMES[curve]}, counted modulo every prime up to ${nice(reach)}. Pull the handle until the straight line follows the blue one. Its slope is your guess at the rank.`, `曲线 ${NAMES[curve]}，模 ${nice(reach)} 以内的每个素数数过一遍。拉动手柄，让直线贴合蓝线。它的斜率就是你猜的秩。`));
    }
    const buttons = () => { open.disabled = shown || !done; more.disabled = !done; more.textContent = reach < 10000 ? L('Count on to 10,000', '继续数到 10,000') : L('Back to 1,000', '回到 1,000'); };
    async function count(to, on) {
      const me = ++ticket, from = on ? n : 0; T.stop(); reach = to; done = shown = false; look = -1; if (!on) { mine = false; tilt = 2; } n = from; buttons(); say(text, L(`Counting curve ${NAMES[curve]} modulo every prime up to ${nice(to)}.`, `正在数曲线 ${NAMES[curve]}，素数一直取到 ${nice(to)}。`));
      list = await counts(KEYS[curve], to); if (me !== ticket) return false; prod = M.product(M.CURVES[KEYS[curve]].N, list).filter(q => q[0] <= to);
      const far = prod.filter(q => q[0] > 50); mid = [far.reduce((s, q) => s + LL(q[0]), 0) / far.length, far.reduce((s, q) => s + q[1], 0) / far.length];
      await T.go(900, t => { n = Math.round(mix(from, prod.length, t)); }, even); if (me !== ticket) return false; n = prod.length; done = true; buttons(); read(); wake(); return true;
    }
    const setTilt = v => { tilt = clamp(v, 0, 6); mine = true; read(); wake(); };
    const pull = grip(view, L('Slope of your line', '你的直线的斜率'), { slider: true, move(x, y) { const q = box(), l = mix(LL(5), LL(10000), (x - q.l) / (q.r - q.l)), v = (q.b - y) / (q.b - q.t) * 9.6; setTilt((v - mid[1]) / Math.max(.12, l - mid[0])); }, key(d) { setTilt(tilt + d * .05); } }); pull.el.setAttribute('aria-valuemin', 0); pull.el.setAttribute('aria-valuemax', 6); pull.hide(true);
    const reveal = () => { shown = true; buttons(); read(); wake(); }; open.addEventListener('click', reveal); more.addEventListener('click', () => reach < 10000 ? count(10000, true) : count(1000));
    const point = e => { const [x] = local(c, e); let best = -1, d = 40; for (let i = 0; i < n; i++) { const k = Math.abs(X(LL(prod[i][0])) - x); if (prod[i][0] >= 5 && k < d) { d = k; best = i; } } look = done ? best : -1; wake(); };
    c.addEventListener('pointermove', point); c.addEventListener('pointerdown', point); c.addEventListener('pointerleave', () => { look = -1; wake(); });
    const keys = tabs(L('Which curve', '哪条曲线'), NAMES.map((x, i) => [i, L('Curve ', '曲线 ') + x]), i => { curve = i; count(1000); grid(); }, curve); $('.bs-top').append(keys);
    // One count: all pairs of remainders modulo a small prime.
    const gc = one.querySelector('canvas'), range = one.querySelector('input'), small = P4.slice(0, 15);
    const grid = () => { if (!one.open) return; const p = small[+range.value], [g, w] = pen(gc), k = w / p, on = M.pointsMod(M.CURVES[KEYS[curve]].E, p); for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) dot(g, (x + .5) * k, w - (y + .5) * k, Math.min(2, k * .15), LINE); for (const [x, y] of on) dot(g, (x + .5) * k, w - (y + .5) * k, Math.min(9, k * .36), ONE);
      one.querySelector('.q-slide b').textContent = p; const bad = M.CURVES[KEYS[curve]].N % p === 0; one.querySelector('.bs-note').innerHTML = L(`Curve ${NAMES[curve]}, ${M.CURVES[KEYS[curve]].eq}. Across: the remainder of x modulo ${p}. Up: the remainder of y. ${on.length} of the ${p * p} pairs work. With the point at infinity that makes <b>${on.length + 1}</b>, ${bad ? `but this prime is one of the few exceptions for this curve, and the product skips it.` : `so the product is multiplied by ${on.length + 1}/${p}.`}`, `曲线 ${NAMES[curve]}：${M.CURVES[KEYS[curve]].eq}。横向是 x 模 ${p} 的余数，纵向是 y 的余数。${p * p} 对里有 ${on.length} 对成立，加上无穷远点是 <b>${on.length + 1}</b> 个，${bad ? '不过对这条曲线来说，这个素数是少数例外之一，乘积会跳过它。' : `所以乘积要乘上 ${on.length + 1}/${p}。`}`); };
    one.addEventListener('toggle', grid); range.addEventListener('input', grid);
    $('[data-all]').addEventListener('toggle', async e => { const at = e.target.querySelector('.bs-scroll'); if (!e.target.open || at.children.length) return; const rows = []; for (const r of [0, 1, 2, 3, 4]) { const key = RANKED[r], l = await counts(key), f = M.product(M.CURVES[key].N, l), last = X => Math.exp(f.filter(q => q[0] <= X).pop()[1]); rows.push(`<tr><td>${NAMES[KEYS.indexOf(key)]}</td><td>${M.CURVES[key].eq}</td><td>${r}</td>${[1000, 10000].map(X => { const m = M.slope(f, X).m, off = Math.round(m) !== r; return `<td>${last(X).toFixed(1)}</td><td${off ? ' class="wrong"' : ''}>${fix(m)}${off ? L(' (wrong)', '（错）') : ''}</td>`; }).join('')}</tr>`); }
      at.innerHTML = `<table class="q-table"><tr><th>${L('Curve', '曲线')}</th><th>${L('Equation', '方程')}</th><th>${L('Rank', '秩')}</th><th>${L('Product to 1,000', '乘到 1,000')}</th><th>${L('Slope', '斜率')}</th><th>${L('Product to 10,000', '乘到 10,000')}</th><th>${L('Slope', '斜率')}</th></tr>${rows.join('')}</table>`; at.after(html(`<p class="bs-note">${L('For curve C the product settles near 6.13 (it is 6.12 at 100,000). That is √2 / (L(1) × 10/11), so “L(1) is the product turned upside down” is off by a constant. The √2 surprised people; Dorian Goldfeld found it.', '曲线 C 的乘积稳定在 6.13 附近（乘到 100,000 时是 6.12），也就是 √2 / (L(1) × 10/11)。所以“L(1) 是乘积的倒数”这句话还差一个常数。这个 √2 出人意料，是多里安·戈德菲尔德发现的。')}</p>`)); });
    buttons(); count(1000);
    return { async go(d) { curve = d.curve ?? curve; keys.set(curve); if (d.grid) { one.open = true; range.value = small.indexOf(d.grid); grid(); one.scrollIntoView({ block: 'center' }); } if (await count(d.to || 1000) && d.open) { tilt = clamp(M.slope(prod, reach).m, 0, 6); mine = true; reveal(); } } };
  }

  // ---- Figure 3: walk round a zero ----------------------------------------------
  function loopFigure(body) {
    body.innerHTML = `<div class="bs-top"></div><div class="bs-view"><canvas role="img" aria-label="${L('Arrows show the direction of the value of L at each place around s = 1, with a loop to walk round', '箭头表示 s = 1 周围每一处 L 的值指向哪里，另有一个可以绕着走的圆圈')}"></canvas></div><p class="q-say bs-say" role="status"></p><div class="q-bar"><button type="button" class="q-go">${L('Walk once round', '绕一圈')}</button><button type="button" class="q-btn">${L('Back to the centre', '回到中心')}</button></div>`;
    const $ = s => body.querySelector(s), view = $('.bs-view'), c = $('canvas'), text = $('.bs-say'), home = $('.q-btn'), FULL = 2 * Math.PI, T = timeline(() => wake()), fields = {};
    let rank = 3, F = null, spot = [0, 0], at = FULL, ticket = 0, still = null, from = null, anew = true;
    // On screen the line where the zeros lie runs left to right (height y), and s > 1 is up.
    const zoom = () => c.clientWidth < 560 ? c.clientWidth / 8.8 : Math.min(84, c.clientHeight / 4.6), toZ = (x, y) => [(c.clientHeight / 2 - y) / zoom(), (x - c.clientWidth / 2) / zoom()], toS = z => [c.clientWidth / 2 + z[1] * zoom(), c.clientHeight / 2 - z[0] * zoom()];
    // The arrow at z is the direction of Λ(z), turned the same way as the map: positive real numbers point up.
    const aim = z => { const [a, b] = M.Lambda(F, z[0], z[1]); return Math.atan2(-a, b); }, place = t => [spot[0] + Math.cos(t), spot[1] + Math.sin(t)];
    function turns(t) { const n = Math.max(2, Math.ceil(Math.abs(t) * 30)); let sum = 0, was = aim(place(0)); for (let i = 1; i <= n; i++) { const now = aim(place(t * i / n)); sum += turn(now - was); was = now; } return sum / FULL; }
    const arrow = (g, x, y, a, len, col, lw) => { const c = Math.cos(a), s = Math.sin(a), ex = x + c * len / 2, ey = y + s * len / 2, b = len * .34; path(g, [[x - c * len / 2, y - s * len / 2], [ex, ey]], col, lw); path(g, [[ex - Math.cos(a - .5) * b, ey - Math.sin(a - .5) * b], [ex, ey], [ex - Math.cos(a + .5) * b, ey - Math.sin(a + .5) * b]], col, lw); };
    const wake = animate(view, dt => {
      const busy = T.step(dt), [g, w, h] = pen(c); if (!F) return busy; const key = rank + '/' + w + 'x' + h, gap = w < 560 ? 25 : 28;
      if (!still || still.key !== key) { still = { key, a: [] }; for (let x = w / 2 % gap; x < w; x += gap) for (let y = (h / 2 + gap / 2) % gap; y < h - 22; y += gap) still.a.push([x, y, null]); }
      const t0 = performance.now(); let left = false; for (const q of still.a) if (q[2] === null) { if (performance.now() - t0 > 12) { left = true; break; } q[2] = aim(toZ(q[0], q[1])); }
      const mid = toS([0, 0]), o = toS(spot), r = zoom(); path(g, [[0, mid[1]], [w, mid[1]]], LINE);
      for (const [x, y, a] of still.a) if (a !== null && Math.abs(Math.hypot(x - o[0], y - o[1]) - r) > 13) arrow(g, x, y, a, 13, REST, 1);
      for (const y of F.zeros) for (const s of [1, -1]) dot(g, ...toS([0, s * y]), 4, '#fff', INK); if (rank) dot(g, ...mid, 5, INK); else dot(g, ...mid, 2, INK);
      for (const y of w < 560 ? [-2, 0, 2] : [-4, -2, 0, 2, 4]) words(g, y ? `1 ${y < 0 ? '−' : '+'} ${Math.abs(y)}i` : 's = 1', toS([0, y])[0], h - 5, { align: 'center', size: 12, col: y ? FAINT : INK });
      dot(g, ...o, r, null, '#a9c3e6', 1); const N = w < 560 ? 16 : 24, p = toS([spot[0] + Math.cos(at) * (1 + 21 / r), spot[1] + Math.sin(at) * (1 + 21 / r)]); for (let i = 0; i < N; i++) { const t = i / N * FULL; if (Math.abs(at) < t - 1e-9) break; const q = toS(place(Math.sign(at || 1) * t)); arrow(g, ...q, aim(place(Math.sign(at || 1) * t)), 17, ONE, 1.8); }
      disc.at(...o); disc.el.style.width = disc.el.style.height = 2 * r - 6 + 'px'; disc.el.style.margin = `${3 - r}px 0 0 ${3 - r}px`; walker.at(...p); return busy || left;
    });
    const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times';
    function read() {
      if (!F) return; const v = Math.abs(turns(at)), all = Math.abs(at) > FULL - .02, r = Math.round(v), centre = !spot[0] && !spot[1]; walker.value(Math.round(at / FULL * 360), L(`${v.toFixed(1)} turns`, `转了 ${v.toFixed(1)} 圈`)); home.disabled = centre;
      if (!all) return say(text, L(`The arrow has turned <b>${v.toFixed(1)}</b> times so far.`, `箭头到现在转了 <b>${v.toFixed(1)}</b> 圈。`));
      const others = F.zeros.flatMap(y => [y, -y]).filter(y => Math.hypot(spot[0], spot[1] - y) < 1).length, mid = Math.hypot(...spot) < 1;
      say(text, centre ? rank ? L(`Follow the blue arrows once round s = 1. They turn <b>${times(r)}</b>, so L vanishes ${times(r)} there. This curve has rank ${rank}.`, `跟着蓝色箭头绕 s = 1 走一圈，它们转了 <b>${r} 圈</b>，所以 L 在那里有 ${r} 重零点。这条曲线的秩是 ${rank}。`) : L('Follow the blue arrows once round s = 1. They swing but never make a <b>full turn</b>, so L is not zero there. This curve has rank 0.', '跟着蓝色箭头绕 s = 1 走一圈，它们会摆动，但<b>一整圈也没转成</b>，所以 L 在那里不是零。这条曲线的秩是 0。')
        : mid && rank ? L(`<b>${r} turn${r === 1 ? '' : 's'}</b>: ${rank} from s = 1${others ? ` and ${others} from the open circle${others === 1 ? '' : 's'} inside` : ''}.`, `<b>${r} 圈</b>：${rank} 圈来自 s = 1${others ? `，${others} 圈来自圈内的空心点` : ''}。`) : r ? L(`<b>${r} turn${r === 1 ? '' : 's'}</b> for ${r === 1 ? 'one ordinary zero' : r + ' ordinary zeros'} inside. Only the zero at s = 1 counts for the rank.`, `<b>${r} 圈</b>，因为圈里有 ${r} 个普通零点。和秩有关的只有 s = 1 处的零点。`) : L('<b>No full turn</b>, so there is no zero inside this loop.', '<b>一整圈也没有</b>，所以这个圈里没有零点。'));
    }
    const walk = () => { if (!F) return; T.stop(); at = 0; read(); T.go(rank ? 3600 : 2400, t => { at = FULL * t; read(); }, even); }, move = z => { T.stop(); spot = Math.hypot(...z) < .22 ? [0, 0] : z; at = FULL; read(); wake(); };
    async function show(r) {
      rank = r; keys.set(r); T.stop(); const me = ++ticket, key = RANKED[r], C = M.CURVES[key]; if (!fields[key]) { const list = await counts(key, M.terms(C.N)); await pause(); const f = M.completed(C, list), on = y => M.Lambda(f, 0, y)[C.sign === 1 ? 0 : 1]; f.zeros = []; for (let y = .3, a = on(y); y < 7; y += .04) { const b = on(y + .04); if (a * b < 0) f.zeros.push(y + .04 * a / (a - b)); a = b; } fields[key] = f; await pause(); }
      if (me !== ticket) return false; F = fields[key]; spot = [0, 0]; at = FULL; read(); wake(); return true;
    }
    const disc = grip(view, L('The loop. Pull it to another place; arrow keys work too.', '圆圈。可以拉到别处，也可以用方向键移动。'), { cls: 'disc', move(x, y, dx, dy) { from ||= toS(spot); const [a, b] = toZ(from[0] + dx, from[1] + dy), W = c.clientWidth / 2 / zoom(), H = c.clientHeight / 2 / zoom(); move([clamp(a, 1 - H, H - 1), clamp(b, .7 - W, W - .7)]); }, end() { from = null; }, key(d, k) { move(/Up|Down/.test(k) ? [spot[0] + d * .15, spot[1]] : [spot[0], spot[1] + d * .15]); } });
    const walker = grip(view, L('Walk round the loop', '绕着圆圈走'), { slider: true, move(x, y) { T.stop(); const z = toZ(x, y), t = Math.atan2(z[1] - spot[1], z[0] - spot[0]); if (anew && at > FULL - .02 && turn(t - at) > 0) at = 0; anew = false; at = clamp(at + turn(t - at), 0, FULL); read(); wake(); }, end() { anew = true; }, key(d) { T.stop(); at = clamp(at + d * Math.PI / 24, 0, FULL); read(); wake(); } }); walker.el.setAttribute('aria-valuemin', 0); walker.el.setAttribute('aria-valuemax', 360);
    c.addEventListener('click', e => { if (F) move(toZ(...local(c, e))); });
    const keys = tabs(L('Rank of the curve', '曲线的秩'), [0, 1, 2, 3, 4].map(r => [r, L('Rank ', '秩 ') + r]), show, rank); $('.bs-top').append(keys); $('.q-go').addEventListener('click', walk); home.addEventListener('click', () => move([0, 0])); show(3);
    return { async go(d) { if (await show(d.rank ?? 3)) { if (d.at) move(d.at); walk(); } } };
  }

  // ---- Figure 4: which areas can a right triangle have? --------------------------
  function triangleFigure(body) {
    const TOP = 2000, NS = []; for (let n = 1; n <= 120; n++) if (M.squarefree(n) === n) NS.push(n);
    body.innerHTML = `<div class="bs-tri"><div class="bs-areas" role="group" aria-label="${L('Areas from 1 to 120', '面积 1 到 120')}"></div><div class="bs-view"><canvas role="img"></canvas></div></div><p class="q-say bs-say" role="status"></p>
      <div class="q-bar"><button type="button" class="q-go"></button><label class="q-slide"><span>${L('Hunt up to', '搜到')}</span><input type="range" min="0" max="1000"><b></b></label></div>
      <details class="q-more"><summary>${L('Tunnell’s test in full', '滕内尔判别法全文')}</summary><p class="bs-note">${L('Take n with no square factor. If n is odd, count the whole numbers x, y, z (zero and negatives too) with x² + 2y² + 8z² = n, and then with x² + 2y² + 32z² = n. If n is even, count x² + 4y² + 8z² = n/2 and x² + 4y² + 32z² = n/2. A triangle exists exactly when the first count is twice the second. “No triangle” was proved in 1983. “A triangle exists” needs the conjecture, and is Corollary 16.7 of the new paper.', '取不含平方因子的 n。n 是奇数时，数一数满足 x² + 2y² + 8z² = n 的整数 x、y、z（包括零和负数）有多少组，再数 x² + 2y² + 32z² = n 的。n 是偶数时，换成 x² + 4y² + 8z² = n/2 和 x² + 4y² + 32z² = n/2。当且仅当第一个数是第二个数的两倍时，三角形存在。“没有三角形”在 1983 年就证明了。“有三角形”要靠这个猜想，也就是新论文的推论 16.7。')}</p><p class="bs-note">${L('The hunt runs through pairs s > t and scales the triangle with sides s² − t², 2st and s² + t². “Hunt up to” is the largest s.', '搜索遍历 s > t 的数对，把三边为 s² − t²、2st、s² + t² 的三角形缩放。“搜到”指的是最大的 s。')}</p></details>`;
    const $ = s => body.querySelector(s), areas = $('.bs-areas'), view = $('.bs-view'), c = $('canvas'), text = $('.bs-say'), go = $('.q-go'), range = $('input'), out = $('.q-slide b'), cells = new Map(), tried = new Int32Array(TOP + 1), hunt = M.hunt(120, TOP), T = timeline(() => wake());
    const FAR = { 53: [1873180325, 1158313156] }; // a far larger triangle for 53, known from the literature and checked exactly in the tests
    let B = 50, picked = 5, counted = false, grow = 1, ready = null; const yes = new Map(NS.map(n => { const [a, b] = M.tunnell(n); return [n, { a, b, ok: a === 2 * b }]; })), EXIST = NS.filter(n => yes.get(n).ok).length;
    const prepare = () => ready ||= slices(TOP - 1, i => { M.huntTo(hunt, i + 2); tried[i + 2] = hunt.tried; }), found = n => { const f = hunt.first.get(n); return f && f[0] <= B ? f : null; }, show = n => found(n) || (counted && FAR[n]) || null;
    const toB = v => Math.round(2 * (TOP / 2) ** (v / 1000)), toV = b => Math.log(b / 2) / Math.log(TOP / 2) * 1000;
    function paint() { for (const n of NS) { const b = cells.get(n), hit = !!found(n), ok = yes.get(n).ok; b.className = (hit ? 'hit ' : '') + (counted ? ok ? 'yes' : 'no' : ''); b.setAttribute('aria-pressed', String(n === picked)); b.setAttribute('aria-label', `${n}: ` + (hit ? L('triangle found', '已找到三角形') : counted ? ok ? L('not found, but counting says one exists', '没找到，但计数说存在') : L('there is none', '不存在') : L('no triangle found', '没找到三角形'))); } out.textContent = nice(B); range.value = toV(B); range.setAttribute('aria-valuetext', nice(B)); go.textContent = counted ? L('Back to hunting', '回到搜索') : L('Count instead', '改用计数'); }
    function summary() { const k = NS.filter(found).length; say(text, counted ? L(`Counting settles all ${NS.length}: <b>${EXIST}</b> areas have a triangle, and the ${NS.length - EXIST} struck out have none. The hunt has found ${k}; outlined numbers are the ones it missed.`, `计数让 ${NS.length} 个面积全有了答案：<b>${EXIST}</b> 个有三角形，划掉的 ${NS.length - EXIST} 个没有。搜索找到了 ${k} 个，带框的是它漏掉的。`) : L(`${nice(tried[B])} triangles tried, and <b>${k}</b> of these ${NS.length} areas found. What does silence from the others mean?`, `试了 ${nice(tried[B])} 个三角形，${NS.length} 个面积里找到了 <b>${k}</b> 个。其余的没有动静，说明什么？`)); wake(); }
    function pick(n) {
      picked = n; paint(); const f = show(n), y = yes.get(n); if (f) { grow = 0; T.go(300, t => { grow = t; }); } const eq = n % 2 ? `x² + 2y² + 8z² = ${n}` : `x² + 4y² + 8z² = ${n / 2}`;
      const how = !counted ? '' : L(` The two counts are ${y.a} and ${y.b} (${eq}, then 32 for 8), and ${y.a} is ${y.ok ? '' : 'not '}twice ${y.b}.`, `两个计数是 ${y.a} 和 ${y.b}（${eq}，再把 8 换成 32），${y.a} ${y.ok ? '正好' : '不'}是 ${y.b} 的两倍。`);
      say(text, (found(n) ? L(`Area <b>${n}</b>: found when the hunt reached ${nice(f[0])}.`, `面积 <b>${n}</b>：搜到 ${nice(f[0])} 时找到。`) : f ? L(`Area <b>${n}</b>: this triangle sits at ${nice(f[0])}, far past the end of my hunt.`, `面积 <b>${n}</b>：这个三角形在 ${nice(f[0])} 处，远在我的搜索范围之外。`) : counted ? y.ok ? L(`Area <b>${n}</b>: a triangle exists, further out than I hunted.`, `面积 <b>${n}</b>：三角形存在，只是在我没搜到的地方。`) : L(`Area <b>${n}</b>: there is no such triangle.`, `面积 <b>${n}</b>：没有这样的三角形。`) : L(`Area <b>${n}</b>: nothing up to ${nice(B)}. Is there no triangle, or is it further out?`, `面积 <b>${n}</b>：搜到 ${nice(B)} 还没有。是不存在，还是在更远的地方？`)) + how); wake();
    }
    const cut = q => { const p = v => { const s = String(v); return s.length > 12 ? s.slice(0, 4) + '…' + L(` (${s.length} digits)`, `（${s.length} 位）`) : s; }; return p(q[0]) + (q[1] === 1n ? '' : '/' + p(q[1])); };
    const wake = animate(view, dt => {
      const busy = T.step(dt), [g, w, h] = pen(c), f = show(picked), none = counted && !yes.get(picked).ok, tri = f && M.triangle(picked, ...f);
      const q = tri ? tri.map(num) : [3, 4, 5], flip = q[0] > q[1], [short, long] = flip ? [q[1], q[0]] : [q[0], q[1]], names = tri && tri.map(cut), far = names && names[2].length > 20, side = tri && !far ? names[flip ? 1 : 0] : ''; g.font = `400 14px ${FONT}`; const pad = Math.max(24, g.measureText(side).width + 14);
      const k = Math.min((w - pad - 24) / long, (h - 64) / short), W = long * k, H = Math.max(short * k, 3), x = pad + (w - pad - 24 - W) / 2, y = (h + H) / 2, e = tri ? mix(.9, 1, grow) : 1, pts = [[x, y], [x + W * e, y], [x, y - H * e], [x, y]];
      c.setAttribute('aria-label', tri ? L('Right triangle with area ', '直角三角形，面积 ') + picked + ': ' + tri.map(fr).join(', ') : L('No triangle to show', '没有可画的三角形'));
      if (!tri) { path(g, pts, REST, 1.5, [4, 5]); words(g, none ? L('none', '没有') : '?', x + W * .33, y - H * .25, { align: 'center', size: 20, col: SOFT }); return busy; }
      g.fillStyle = WASH; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.fill(); path(g, pts, ONE, 1.8); if (H > 26) path(g, [[x, y - 9], [x + 9, y - 9], [x + 9, y]], ONE, 1); if (W > 90 && H > 50) words(g, L('area ', '面积 ') + picked, x + W * .3, y - H * .27, { align: 'center', col: ONE, weight: 500, size: 14 });
      const o = { col: INK, size: 14, w }; words(g, names[flip ? 0 : 1], x + W / 2, y + 20, { ...o, align: 'center' });
      if (far) { words(g, L('upright ', '竖边 ') + names[flip ? 1 : 0], 2, Math.max(14, y - H - 32), o); words(g, L('slanted ', '斜边 ') + names[2], 2, Math.max(32, y - H - 12), o); } else { words(g, side, x - 9, y - H / 2 + 5, { ...o, align: 'right' }); const t = Math.atan2(H, W); words(g, names[2], x + W / 2 + 14 * Math.sin(t), y - H / 2 - 12 * Math.cos(t), o); } return busy;
    });
    for (const n of NS) { const b = html(`<button type="button">${n}</button>`); b.addEventListener('click', () => pick(n)); cells.set(n, b); areas.append(b); }
    const mode = v => { counted = v; paint(); summary(); }; go.addEventListener('click', () => { if (!counted) B = TOP; mode(!counted); });
    range.addEventListener('input', () => { B = toB(+range.value); paint(); summary(); }); paint(); prepare().then(() => { paint(); summary(); });
    return { async go(d) { await prepare(); B = d.to || TOP; mode(!!d.count); if (d.n) pick(d.n); } };
  }

  // ---- Figure 5: the same counts, with the late primes fading ----------------------
  function fadeFigure(body) {
    const T0 = 2.4, T1 = Math.log(10000), GRID = 220, at = i => T0 + (T1 - T0) * i / GRID;
    body.innerHTML = `<div class="bs-top"></div><div class="bs-view"><canvas role="img" aria-label="${L('The estimated rank of five curves as more primes are used', '使用越来越多的素数时，五条曲线的秩的估计值')}"></canvas></div><p class="q-say bs-say" role="status"></p><div class="q-bar"><button type="button" class="q-go">${L('Add primes one by one', '逐个增加素数')}</button></div><details class="q-more"><summary>${L('The numbers at this cutoff', '这个截止点上的数字')}</summary><div class="bs-scroll"></div></details>`;
    const $ = s => body.querySelector(s), view = $('.bs-view'), c = $('canvas'), text = $('.bs-say'), more = $('.q-more'), T = timeline(() => wake()); let data = null, m = 1, mode = 1, cut = 4;
    const ready = (async () => { const both = [[], []]; for (const key of RANKED) { const N = M.CURVES[key].N, list = await counts(key), pr = M.product(N, list), raw = [], fine = []; await slices(GRID + 1, i => { const t = at(i), X = Math.exp(t) * (1 + 1e-9); fine.push(M.estimate(N, t, list)); raw.push(X < 100 ? NaN : M.slope(pr, X).m); }); both[0].push(raw); both[1].push(fine); } data = both; read(); wake(); })();
    const value = (j, i) => { const f = data[1][j][i], r = data[0][j][i]; return m > .999 ? f : Number.isNaN(r) ? m < .5 ? NaN : f : mix(r, f, m); }, step = () => Math.round((cut - T0) / (T1 - T0) * GRID);
    const box = () => ({ l: 20, r: c.clientWidth - 56, t: 12, b: c.clientHeight - 92 }), A0 = .5, X = t => mix(box().l, box().r, (t - A0) / (T1 - A0)), Y = v => mix(box().b, box().t, (v + .6) / 5.9), over = x => A0 + (x - box().l) / (box().r - box().l) * (T1 - A0);
    const wake = animate(view, dt => {
      const busy = T.step(dt), [g, w, h] = pen(c), q = box(), cx = X(cut), base = h - 24, tall = 42;
      for (let k = 0; k < 6; k++) { path(g, [[q.l, Y(k)], [q.r, Y(k)]], HAIR); words(g, k, 2, Y(k) + 4, { size: 12 }); }
      path(g, [[cx, 0], [cx, base]], INK, 1); path(g, [[q.l, base], [q.r, base]], LINE); for (const p of P4) { const l = Math.log(p); if (l >= cut) break; path(g, [[X(l), base], [X(l), base - tall * mix(1, (cut - l) / cut, m)]], REST, p < 300 ? 1.2 : .5); }
      words(g, L('weight of each prime', '每个素数的分量'), q.l, base - tall - 8, { size: 12 }); for (const p of w < 560 ? [2, 10, 100, 1000, 10000] : [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]) words(g, nice(p), X(Math.log(p)), h - 6, { align: 'center', size: 12 });
      if (data) { const i = step(); g.save(); g.beginPath(); g.rect(0, 0, w, q.b + 4); g.clip(); for (let j = 0; j < 5; j++) { const v = value(j, i), ok = !(Math.abs(v - j) >= .5), col = ok ? ONE : TWO; for (const past of [true, false]) { const pts = []; for (let k = past ? i : 0; k <= (past ? GRID : i); k++) { const y = value(j, k); if (!Number.isNaN(y)) pts.push([X(at(k)), Y(y)]); } if (pts.length) path(g, pts, past ? LINE : col, past ? 1.2 : 1.8); } if (!Number.isNaN(v)) { dot(g, cx, Y(v), 4.5, col, '#fff', 1.5); } } g.restore();
        for (let j = 0; j < 5; j++) { const v = value(j, i); words(g, L('rank ', '秩 ') + j, q.r + 8, Y(clamp(value(j, GRID), -.5, 5.2)) + 4, { size: 12, col: INK }); if (!Number.isNaN(v)) words(g, fix(v), cx > q.r - 60 ? cx - 10 : cx + 9, Y(v) - 7, { size: 12, weight: 500, col: Math.abs(v - j) < .5 ? ONE : TWO, align: cx > q.r - 60 ? 'right' : 'left' }); } }
      hand.at(cx, base); return busy;
    });
    function read() {
      const P = Math.round(Math.exp(cut)), used = P4.filter(p => p < Math.exp(cut) * (1 + 1e-9)).length; hand.value(P, L(`primes below ${nice(P)}`, `${nice(P)} 以下的素数`)); if (!data) return; const i = step(), got = data[mode].map(r => r[i]), right = got.filter((v, j) => Math.abs(v - j) < .5).length, all = right === 5;
      const wrong = got.map((v, j) => Math.abs(v - j) < .5 ? '' : L(`The curve of rank ${j} reads ${fix(v)}.`, `秩为 ${j} 的曲线读数是 ${fix(v)}。`)).filter(Boolean).slice(0, 1).join('');
      say(text, !mode && Number.isNaN(got[0]) ? L('With so few primes there is no slope to measure yet. Pull the cutoff to the right.', '素数太少，还量不出斜率。把截止线往右拉。') : L(`The ${nice(used)} primes below ${nice(P)}, ${mode ? 'fading towards the cutoff' : 'all counted equally'}: <b>${all ? 'all five' : right + ' of 5'}</b> curves land on the right whole number. ${wrong}`, `用 ${nice(P)} 以下的 ${nice(used)} 个素数，${mode ? '越靠近截止点越轻' : '一视同仁'}：<b>${all ? '五条' : `五条里有 ${right} 条`}</b>曲线落在正确的整数上。${wrong}`));
      if (more.open) more.querySelector('.bs-scroll').innerHTML = `<table class="q-table"><tr><th>${L('True rank', '真正的秩')}</th><th>${L('1958 slope', '1958 年的斜率')}</th><th>${L('Faded sum', '变轻后的和')}</th></tr>${RANKED.map((_, j) => `<tr><td>${j}</td>${data.map(d => { const v = d[j][i]; return Number.isNaN(v) ? `<td>${L('too few primes', '素数太少')}</td>` : `<td${Math.abs(v - j) < .5 ? '' : ' class="wrong"'}>${fix(v)}${Math.abs(v - j) < .5 ? '' : L(' (wrong)', '（错）')}</td>`; }).join('')}</tr>`).join('')}</table>`;
    }
    const set = v => { T.stop(); m = mode; cut = clamp(v, T0, T1); read(); wake(); }, hand = grip(view, L('Cutoff: how many primes are used', '截止点：用到多大的素数'), { slider: true, move(x) { set(over(x)); }, key(d) { set(cut + d * .06); } }); hand.el.setAttribute('aria-valuemin', 11); hand.el.setAttribute('aria-valuemax', 10000);
    c.addEventListener('click', e => set(over(local(c, e)[0]))); more.addEventListener('toggle', read);
    const keys = tabs(L('How primes are counted', '素数怎样计数'), [[0, L('1958: all equal', '1958：一视同仁')], [1, L('2026: late primes fade', '2026：越靠后越轻')]], v => aimAt({ mode: v, p: v || cut > 4.7 ? 0 : 1000 }), 1); $('.bs-top').append(keys);
    async function aimAt(d) { await ready; T.stop(); mode = d.mode ?? mode; keys.set(mode); const a = cut, b = d.p ? Math.log(d.p) : cut, k = m; await T.go(600, t => { cut = mix(a, b, t); m = mix(k, mode, t); read(); }); }
    $('.q-go').addEventListener('click', async () => { await ready; T.stop(); m = mode; T.go(5000, t => { cut = mix(mode ? T0 : 4.7, T1, t); read(); }, even); }); say(text, L('Counting solutions modulo 1,229 primes for five curves.', '正在数五条曲线模 1,229 个素数的解。')); return { go: aimAt };
  }

  // ---- Figure 6: solutions as a lattice --------------------------------------------
  function latticeFigure(body) {
    body.innerHTML = `<div class="bs-top"></div><div class="bs-view"><canvas tabindex="0" role="application" aria-label="${L('Solutions as points in space. Arrow keys turn it, square brackets step through solutions.', '空间中的解。方向键转动，方括号键逐个查看。')}"></canvas></div><p class="q-say bs-say" role="status"></p><p class="bs-xy"></p>
      <div class="q-bar"><button type="button" class="q-btn">${L('Slide it', '平移一下')}</button><label class="q-slide"><span>${L('Length of numbers', '数字长度')}</span><input type="range" min="0" max="100" value="100"><b></b></label></div>`;
    const $ = s => body.querySelector(s), view = $('.bs-view'), c = $('canvas'), text = $('.bs-say'), xy = $('.bs-xy'), range = $('input'), out = $('.q-slide b'), slide = $('.q-btn'), T = timeline(() => wake());
    // Perpendicular axes fitted to the starting solutions in the order of Figure 1: one gives a line, two a plane, three all of space.
    const dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], axes = []; for (const v of [M.FRAME[2], M.FRAME[1], M.FRAME[0]]) { let u = v.slice(); for (const e of axes) { const k = dotp(u, e); u = u.map((x, i) => x - k * e[i]); } const l = Math.sqrt(dotp(u, u)); axes.push(u.map(x => x / l)); }
    const nodes = M.lattice(6).map(n => ({ ...n, pos: axes.map(e => dotp(n.at, e)), dim: n.v[0] ? 3 : n.v[1] ? 2 : 1, on: 1 })), where = new Map(nodes.map(n => [n.v.join(), n])), O = { pos: [0, 0, 0], on: 1 }, bonds = [];
    for (const n of [{ v: [0, 0, 0] }, ...nodes]) for (const s of [[0, 0, 1], [0, 1, 1], [1, 1, 1]]) { const w = n.v.map((x, i) => x + s[i] || 0), a = where.get(n.v.join()) || O, b = w.some(Boolean) ? where.get(w.join()) : O; if (b) bonds.push([a, b]); } // neighbours: the three shortest steps
    let dim = 3, H = 6, chosen = null, hover = null, yaw = .55, pitch = .3, off = [0, 0, 0], mid = off, ticket = 0;
    const inside = n => n.dim <= dim && n.h <= H + 1e-9, project = (p, w = c.clientWidth, h = c.clientHeight) => { const q = p.map((x, i) => x + off[i] - mid[i]), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), a = cy * q[0] - sy * q[2], d = sy * q[0] + cy * q[2], z = cp * d + sp * q[1], k = Math.min(w, h * 1.02) / (5.4 + Math.hypot(...mid) * 1.3) * 9 / (9 - z); return [w / 2 + a * k, h / 2 - (cp * q[1] - sp * d) * k, z]; };
    const short = q => { const f = z => { const s = minus(z); return s.length > 9 ? s.slice(0, 4) + '…' : s; }; return f(q[0]) + (q[1] === 1n ? '' : '/' + f(q[1])); };
    const wake = animate(view, dt => {
      let busy = T.step(dt); mid = off.map(x => x / 2); const [g, w, h] = pen(c), k = calm.matches ? 1 : 1 - Math.exp(-dt / 90); for (const n of nodes) { const t = inside(n) ? 1 : 0; if (Math.abs(t - n.on) > .01) { n.on += (t - n.on) * k; busy = true; } else n.on = t; n.s = project(n.pos, w, h); } O.s = project(O.pos, w, h);
      const deep = z => clamp((z + 2.6) / 5.2, 0, 1); g.lineWidth = 1; for (const [a, b] of bonds) { const o = a.on * b.on; if (o < .02) continue; g.globalAlpha = o * mix(.25, 1, deep((a.s[2] + b.s[2]) / 2)); g.strokeStyle = LINE; g.beginPath(); g.moveTo(a.s[0], a.s[1]); g.lineTo(b.s[0], b.s[1]); g.stroke(); }
      const live = off.some(Boolean); if (live) { const was = off, pts = []; for (const p of [[0, 0, 0], [was[0], 0, 0], [was[0], was[1], 0], was]) { off = p; pts.push(project(O.pos, w, h)); } off = was; g.globalAlpha = 1; path(g, pts, TWO, 2); dot(g, pts[0][0], pts[0][1], 4, '#fff', TWO, 2); words(g, L('old centre', '原来的中心'), pts[0][0], pts[0][1] + 20, { col: TWO, align: 'center', w }); }
      for (const n of nodes.slice().sort((a, b) => a.s[2] - b.s[2])) { if (n.on < .02) continue; const d = deep(n.s[2]); g.globalAlpha = n.on * mix(.4, 1, d); dot(g, n.s[0], n.s[1], (n.whole ? 5 : 3.1) * mix(.75, 1.15, d) * (w < 560 ? .85 : 1), n.whole ? ONE : '#85827e'); } g.globalAlpha = 1; dot(g, O.s[0], O.s[1], 3.5, '#fff', INK);
      for (const n of [chosen, hover]) if (n && inside(n)) { dot(g, n.s[0], n.s[1], 9, null, INK, 1.5); words(g, 'x = ' + short(n.P[0]), n.s[0] + 13, n.s[1] - 8, { col: INK, weight: 500, w }); } return busy;
    });
    function read() {
      const list = nodes.filter(inside), w = list.filter(n => n.whole).length, n = chosen, long = Math.max(1, ...list.map(n => M.digits(n.P[0]))); out.textContent = L(`${long} digit${long > 1 ? 's' : ''}`, `${long} 位`); range.setAttribute('aria-valuetext', out.textContent);
      if (!n) { xy.textContent = L('Drag sideways to turn. Tap a dot to read it.', '左右拖动可以转动。点一个圆点，读出它的数字。'); return say(text, L(`${list.length} solutions on ${['', 'one line', 'one flat sheet', 'a grid that fills space'][dim]}. The ${w} blue ones are whole numbers, and they all sit near the middle.`, `${list.length} 个解，${['', '排在一条直线上', '排在一个平面上', '排成填满空间的格子'][dim]}。蓝色的 ${w} 个是整数解，都挤在中间。`)); }
      const rec = [n.v[2], n.v[1], n.v[0]].map((k, i) => k ? (k < 0 ? '− ' : '+ ') + (Math.abs(k) > 1 ? Math.abs(k) + ' × ' : '') + ['(0, 2)', '(−1, 3)', '(−2, 3)'][i] : '').filter(Boolean).join(' ').replace(/^\+ /, '').replace(/^− /, '−');
      say(text, L(`<b>${rec}</b>, by lines and mirrors. Squared distance from the middle: ${n.h.toFixed(2)}.`, `<b>${rec}</b>，靠画线和取镜像得到。到中心的距离平方：${n.h.toFixed(2)}。`)); xy.textContent = `x = ${fr(n.P[0])}, y = ${fr(n.P[1])}`;
    }
    const near = (e, d) => { const [x, y] = local(c, e); let best = null; for (const n of nodes) if (inside(n) && n.s) { const k = Math.hypot(n.s[0] - x, n.s[1] - y) - (n.s[2] > 0 ? 2 : 0); if (k < d) { d = k; best = n; } } return best; }, choose = n => { chosen = n; hover = null; read(); wake(); };
    const setDim = d => { dim = d; keys.set(d); chosen = null; stop(); read(); wake(); }, stop = () => { ticket++; T.stop(); off = [0, 0, 0]; slide.disabled = false; };
    const keys = tabs(L('How many starting solutions', '起点解的个数'), [[1, L('Built from one solution', '由一个解造出')], [2, L('two', '两个')], [3, L('three', '三个')]], setDim, 3); $('.bs-top').append(keys);
    range.addEventListener('input', () => { H = .5 + 5.5 * range.value / 100; if (chosen && !inside(chosen)) chosen = null; read(); wake(); });
    // Move the grid one step along each perpendicular direction in turn. It is symmetric, so the mean squared distance from the old centre rises by exactly 1 each time.
    async function slideIt() {
      stop(); const me = ticket; slide.disabled = true; chosen = null; xy.textContent = ''; const mine = nodes.filter(inside), rise = () => mine.reduce((s, n) => s + n.pos.reduce((q, x, i) => q + (x + off[i]) ** 2 - x * x, 0), 0) / mine.length;
      for (let i = 0; i < dim; i++) { await T.go(900, t => { off = off.map((x, j) => j === i ? t : x); say(text, L(`Step ${i + 1} of ${dim}. The average squared distance from the old centre has grown by <b>${rise().toFixed(2)}</b>.`, `第 ${i + 1} 步，共 ${dim} 步。到原来中心的距离平方，平均增加了 <b>${rise().toFixed(2)}</b>。`)); }); if (me !== ticket) return; }
      say(text, L(`One step in each direction, and the average squared distance grew by <b>${rise().toFixed(0)}</b>. The growth counts the directions.`, `每个方向各走一步，距离平方平均增加了 <b>${rise().toFixed(0)}</b>。增加多少，就有几个方向。`)); slide.disabled = false;
    }
    slide.addEventListener('click', slideIt);
    // Dragging sideways turns the grid. An upright swipe of a finger belongs to the page.
    let held = null, far = 0; c.addEventListener('pointerdown', e => { held = local(c, e); far = 0; if (e.pointerType === 'mouse') c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!held) { if (e.pointerType === 'mouse') { const n = near(e, 14); c.style.cursor = n ? 'pointer' : 'grab'; if (n !== hover) { hover = n; wake(); } } return; } const p = local(c, e), dx = p[0] - held[0], dy = p[1] - held[1]; far += Math.hypot(dx, dy); held = p; if (far > 5) { hover = null; yaw -= dx * .008; pitch = clamp(pitch + dy * .006, -1.4, 1.4); wake(); } });
    c.addEventListener('pointerup', e => { if (held && far < 6) { if (off.some(Boolean)) stop(); choose(near(e, 26)); } held = null; }); c.addEventListener('pointercancel', () => { held = null; }); c.addEventListener('pointerleave', () => { hover = null; wake(); });
    c.addEventListener('keydown', e => { const t = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (t) { yaw += t[0]; pitch = clamp(pitch + t[1], -1.4, 1.4); } else if (e.key === ']' || e.key === '[') { const l = nodes.filter(inside), i = l.indexOf(chosen); choose(l[e.key === ']' ? (i + 1) % l.length : (i <= 0 ? l.length : i) - 1]); } else return; e.preventDefault(); wake(); });
    read(); return { go(d) { H = 6; range.value = 100; setDim(d.dim || 3); if (d.v) choose(where.get(d.v.join())); if (d.slide) slideIt(); } };
  }

  // ---- Figure 7: how a number gives itself away -------------------------------------
  function primesFigure(body) {
    const KINDS = [['3/2', [2, -3]], ['√2', [1, 0, -2]], ['∛2', [1, 0, 0, -2]], ['2 cos 40°', [1, 0, -3, 1]], ['x⁵ = x + 1', [1, 0, 0, 0, -1, -1]]], PR = M.primes(3000).filter(p => p > 3), cache = [];
    body.innerHTML = `<div class="bs-top"></div><div class="bs-count"><span class="q-num"></span><span class="q-label"></span></div><div class="bs-view"><canvas tabindex="0" role="application" aria-label="${L('One dot for each prime from 5 to 2,999. Arrow keys step through them.', '5 到 2,999 之间每个素数一个点。方向键逐个查看。')}"></canvas></div><p class="q-say bs-say" role="status"></p><details class="q-more"><summary>${L('Why nothing but a fraction can pass', '为什么只有分数能通过')}</summary><div class="bs-scroll"></div><p class="bs-note">${L('On average a number has about one disguise per prime, however many it could have. A fraction only ever needs one. Any other number needs at least two, every time, and there are not enough to go round.', '平均下来，不管一个数最多能有几个化身，每个素数大约只见得到一个。分数本来就只需要一个。别的数每次至少要两个，根本不够分。')}</p></details>`;
    const $ = s => body.querySelector(s), view = $('.bs-view'), c = $('canvas'), text = $('.bs-say'), big = $('.q-num'), label = $('.bs-count .q-label'), more = $('.q-more'), T = timeline(() => wake()); let kind = 1, shown = 0, sel = -1, ticket = 0;
    const cols = () => c.clientWidth < 560 ? Math.floor(c.clientWidth / 15) : 40, cell = () => c.clientWidth / cols(), full = i => cache[kind][i].length >= KINDS[kind][1].length - 1, title = k => k === 4 ? L('the root of x⁵ = x + 1', 'x⁵ = x + 1 的根') : KINDS[k][0];
    const wake = animate(view, dt => {
      const busy = T.step(dt), s = cell(), H = Math.ceil(PR.length / cols()) * s + 10; if (Math.abs(c.clientHeight - H) > .5) view.style.height = H + 'px'; const [g, w] = pen(c), R = cache[kind] || [];
      for (let i = 0; i < PR.length; i++) { const x = (i % cols() + .5) * s, y = (Math.floor(i / cols()) + .5) * s + 5; if (i >= shown || !R[i] || !R[i].length) dot(g, x, y, i < shown ? 1.8 : 1.2, REST); else if (full(i)) dot(g, x, y, s * .34, ONE); else dot(g, x, y, s * .24, null, ONE, 1.3); }
      if (sel >= 0) { const x = (sel % cols() + .5) * s, y = (Math.floor(sel / cols()) + .5) * s + 5; dot(g, x, y, s * .5 + 2, null, INK, 1.5); words(g, String(PR[sel]), x, y < 34 ? y + s + 14 : y - s * .5 - 7, { col: INK, weight: 500, align: 'center', w }); } return busy;
    });
    const roots = async (k, stale) => { const r = cache[k] ||= []; await slices(PR.length, i => { r[i] ||= M.rootsMod(KINDS[k][1], PR[i]); }, stale); return r; };
    function total() { const k = PR.filter((_, i) => full(i)).length, d = KINDS[kind][1].length - 1; big.textContent = `${k} / ${PR.length}`; label.textContent = d === 1 ? L('primes show it', '个素数能见到它') : L(`primes show ${d === 2 ? 'both' : 'all ' + d} disguises`, `个素数能见到全部 ${d} 个化身`); return k; }
    function summary() { sel = -1; total(); const d = KINDS[kind][1].length - 1, some = cache[kind].some((x, i) => x.length && !full(i)); say(text, kind === 0 ? L('A solid dot for every single prime. Only a fraction can do that.', '每个素数都是实心点。只有分数做得到。') : L(`Solid: ${d === 2 ? 'both' : 'all ' + d} disguises of ${title(kind)} show up. ${some ? 'Ring: only some do. ' : ''}Speck: none. Point at a prime to see its remainders.`, `实心点：${title(kind)} 的${d === 2 ? '两' : ` ${d} `}个化身都现身。${some ? '圆环：只现身一部分。' : ''}小点：一个也没有。指着一个素数，看看它的余数。`)); wake(); }
    function detail(i) {
      if (!cache[kind][i]) return; sel = i; const p = PR[i], r = cache[kind][i], d = KINDS[kind][1].length - 1, eg = r[0];
      const why = !r.length ? L('No remainder can play the part.', '没有哪个余数能扮演它。') : kind === 0 ? L(`Twice ${eg} is ${2 * eg}, which leaves remainder 3, so ${eg} plays the part of 3/2.`, `${eg} 的两倍是 ${2 * eg}，余数是 3，所以 ${eg} 扮演 3/2。`) : kind === 1 ? L(`${eg}² = ${nice(eg * eg)} leaves remainder 2, so ${r.join(' and ')} play the parts of √2 and −√2.`, `${eg}² = ${nice(eg * eg)}，余数是 2，所以 ${r.join(' 和 ')} 扮演 √2 和 −√2。`) : L(`These play the part: ${r.join(', ')}.`, `能扮演它的：${r.join('、')}。`);
      say(text, L(`Modulo <b>${p}</b>: ${r.length} of ${d} disguise${d > 1 ? 's' : ''}. ${why}`, `模 <b>${p}</b>：${d} 个化身里有 ${r.length} 个。${why}`)); wake();
    }
    async function show(k, p) {
      const me = ++ticket; T.stop(); kind = k; keys.set(k); sel = -1; shown = 0; big.textContent = '…'; label.textContent = ''; say(text, L(`Looking for ${title(k)} among the remainders of each prime.`, `在每个素数的余数里寻找 ${title(k)}。`)); await roots(k, () => me !== ticket); if (me !== ticket) return;
      total(); summary(); if (p) { shown = PR.length; return detail(PR.indexOf(p)); } T.go(700, t => { shown = Math.round(t * PR.length); }, even);
    }
    const point = e => { const [x, y] = local(c, e), i = clamp(Math.floor((y - 5) / cell()), 0, 99) * cols() + clamp(Math.floor(x / cell()), 0, cols() - 1); if (i < PR.length && i !== sel && (cache[kind] || []).length === PR.length) detail(i); };
    c.addEventListener('pointermove', point); c.addEventListener('pointerdown', point); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') summary(); });
    c.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -cols(), ArrowDown: cols() }[e.key]; if (d && (cache[kind] || []).length === PR.length) { e.preventDefault(); detail(clamp((sel < 0 ? -d : sel) + d, 0, PR.length - 1)); } });
    more.addEventListener('toggle', async () => { const at = more.querySelector('.bs-scroll'); if (!more.open || at.children.length) return; const rows = []; for (let k = 0; k < KINDS.length; k++) { const r = await roots(k), d = KINDS[k][1].length - 1, ok = r.filter(x => x.length >= d).length; rows.push(`<tr><td>${title(k)}</td><td>${d}</td><td>${ok} (${(100 * ok / r.length).toFixed(ok === r.length ? 0 : 1)}%)</td><td>${(r.reduce((s, x) => s + x.length, 0) / r.length).toFixed(2)}</td></tr>`); } at.innerHTML = `<table class="q-table"><tr><th>${L('Number', '数')}</th><th>${L('Disguises it could have', '最多几个化身')}</th><th>${L('Primes that show them all', '全部见到的素数')}</th><th>${L('Average per prime', '平均每个素数')}</th></tr>${rows.join('')}</table>`; });
    const keys = tabs(L('Which number', '哪个数'), KINDS.map((x, i) => [i, x[0]]), k => show(k), kind); $('.bs-top').append(keys); show(1);
    return { go(d) { return show(d.kind ?? 1, d.p); } };
  }

  // ---- Building, and the links in the text ----------------------------------------
  const MAKE = { 'bsd-line': lineFigure, 'bsd-product': productFigure, 'bsd-loop': loopFigure, 'bsd-triangles': triangleFigure, 'bsd-fade': fadeFigure, 'bsd-lattice': latticeFigure, 'bsd-primes': primesFigure }, made = {};
  const build = fig => made[fig.id] ||= new Promise((ok, no) => { try { const api = MAKE[fig.id](fig.querySelector('.bsd-body')); fig.classList.add('ready'); ok(api); } catch (e) { if (window.figureFailed) window.figureFailed(fig); no(e); } });
  for (const fig of document.querySelectorAll('figure.bsd')) if (MAKE[fig.id]) window.whenNear(fig, () => { build(fig).catch(e => console.error(e)); });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a.act[data-go]'), fig = a && document.querySelector(a.getAttribute('href')); if (!fig || !MAKE[fig.id]) return; e.preventDefault(); const wait = !made[fig.id], d = JSON.parse(a.dataset.go);
    build(fig).then(api => { if (!d.grid) fig.scrollIntoView({ behavior: calm.matches || wait ? 'auto' : 'smooth', block: fig.offsetHeight > innerHeight - 90 ? 'start' : 'center' }); api.go(d); });
  });
})();
