/* "Two shapes with the same X-rays": the seven figures. The mathematics is in proof-xray-core.js.
   Two colours carry the whole post: orange is a starting shape, the egg; blue is where it ends up, the drop.
   An X-ray is a line chart: how much of the shape every beam goes through. Grey between two lines is where they differ. */
(function () {
  'use strict';
  const M = window.XRayMath; if (!M || !document.querySelector('.xr')) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en, still = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const ORANGE = '#c2500a', BLUE = '#0155bf', COL = [ORANGE, BLUE], WASH = ['#f8e3d5', '#dbe7f6'], INK = '#282828', FAINT = '#757270', MARK = '#a5a29e', GREY = '#d3d0cb', LINE = '#dedcd8', FONT = '"Inter", "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  const TAU = 2 * Math.PI, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), num = n => n.toLocaleString('en-US');
  const pct = x => x < .0005 ? '0%' : (x * 100).toFixed(x < .0995 ? 1 : 0) + '%';
  const A = -1, D = .5, N = 240;                                                   // the two slides used in the proof; beams in one X-ray

  // ---------------------------------------------------------------- small parts
  const tabs = (key, now, items, name) => `<div class="q-tabs" role="group" aria-label="${name}" data-set="${key}">${items.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${String(k) === String(now)}">${t}</button>`).join('')}</div>`;
  const press = (f, key, now) => { for (const b of $$(`[data-set="${key}"] button`, f)) b.setAttribute('aria-pressed', String(b.dataset.k === String(now))); };
  const slider = (key, name, min, max, step, val, show = '') => `<label class="q-slide"><span>${name}</span><input type="range" data-in="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><b data-val="${key}">${show}</b></label>`;
  const button = (key, text, main) => `<button type="button" class="${main ? 'q-go' : 'q-btn'}" data-do="${key}">${text}</button>`;
  const more = (title, html) => `<details class="q-more"><summary>${title}</summary><div class="xr-more">${html}</div></details>`;
  const table = (head, rows) => `<table class="q-table"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const layout = (f, shape, label, panel, depth = '') => { $('.xr-body', f).innerHTML = `<div class="xr-two"><div class="xr-field ${shape}"><canvas role="img" aria-label="${label}"></canvas></div><div class="xr-panel">${panel}</div></div>${depth}`; return $('.xr-field canvas', f); };
  const SAY = '<p class="q-say" role="status"></p>', say = (f, t) => write($('.q-say', f), t);
  function write(e, t) { if (e.textContent !== t) e.textContent = t; }              // only touch the page when the words change
  // A canvas with sharp pixels; the pen works in page units.
  const pen = c => { const w = c.clientWidth, h = c.clientHeight, r = Math.min(3, devicePixelRatio || 1), W = Math.round(w * r), H = Math.round(h * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h]; };
  const stroke = (x, pts, col, wide = 1, dash = []) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.setLineDash(dash); x.strokeStyle = col; x.lineWidth = wide; x.stroke(); x.setLineDash([]); };
  const dot = (x, px, py, r, col) => { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = col; x.fill(); };
  const text = (x, t, px, py, col = FAINT, align = 'left', size = 12) => { x.font = `400 ${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeText(t, px, py); x.fillStyle = col; x.fillText(t, px, py); };
  // Calls draw(seconds) every frame while it returns true and the element can be seen.
  function motor(el, draw) {
    // A drawing may ask to be woken while it is being drawn. That must not start a second loop: two would become four, then eight, and the page would freeze.
    let id = 0, last = 0, seen = false, busy = false, again = false;
    const tick = now => { id = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; last = now; busy = true; again = false; let more = false; try { more = draw(dt); } finally { busy = false; } if ((more || again) && seen && !document.hidden) id = requestAnimationFrame(tick); else last = 0; };
    const wake = () => { if (busy) again = true; else if (!id && seen && !document.hidden) id = requestAnimationFrame(tick); };
    new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; wake(); }, { rootMargin: '80px' }).observe(el); document.addEventListener('visibilitychange', wake); new ResizeObserver(wake).observe(el); return wake;
  }
  const once = (el, fn) => { const o = new IntersectionObserver(es => { if (es.at(-1).isIntersecting) { o.disconnect(); fn(); } }, { threshold: .45 }); o.observe(el); return () => o.disconnect(); };
  // A round handle that lies over a canvas. Dragging it never scrolls the page; everywhere else a finger still does.
  function grip(field, name, move, keys, look = '') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'xr-grip ' + look; b.setAttribute('aria-label', name); field.append(b); let off = null;
    b.addEventListener('pointerdown', e => { const r = field.getBoundingClientRect(); off = [e.clientX - r.left - b.x, e.clientY - r.top - b.y]; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => { if (!off) return; const r = field.getBoundingClientRect(); move(e.clientX - r.left - off[0], e.clientY - r.top - off[1]); });
    for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { off = null; });
    b.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return; e.preventDefault(); keys(...k.map(v => v * (e.shiftKey ? 4 : 1))); });
    b.put = (x, y) => { b.x = x; b.y = y; b.style.transform = `translate(${x}px,${y}px)`; }; return b;
  }
  // Follows a mouse over an element, or a finger that moves sideways on it. Gives the place, or null when it has gone.
  function follow(el, at) {
    const go = e => { const r = el.getBoundingClientRect(); at([e.clientX - r.left, e.clientY - r.top, r.width]); };
    el.addEventListener('pointermove', go); el.addEventListener('pointerdown', go); for (const t of ['pointerleave', 'pointercancel']) el.addEventListener(t, () => at(null));
  }

  // ---------------------------------------------------------------- X-rays, drawn as lines
  /* One chart for each lamp. Pointing at a chart picks a beam: at[i] is that beam, from -1 to 1, or null.
     names: what the orange and the blue line stand for. rest: the beams shown when nobody points. */
  function plots(f, names, wake, rest = null) {
    const box = $('.xr-plots', f), S = { at: rest ? [...rest] : [] }, count = $$('.xr-plot', box).length;
    const pick = (i, u) => { S.at[i] = u === null ? rest ? rest[i] : null : clamp(u, -1, 1); if (rest) rest[i] = S.at[i]; wake(); }; S.set = pick;
    $$('.xr-plot', box).forEach((e, i) => { follow($('canvas', e), p => pick(i, p && p[0] / p[2] * 2 - 1)); e.addEventListener('blur', () => pick(i, null)); e.addEventListener('keydown', k => { const d = { ArrowLeft: -1, ArrowRight: 1 }[k.key]; if (!d) return; k.preventDefault(); pick(i, (S.at[i] ?? 0) + d * .02); }); });
    // pairs: [orange, blue] X-rays for each lamp. alone: there is one line and no telling whose it is. part: how much has been drawn.
    S.draw = (pairs, { alone = false, part = 1, tops = [], idle } = {}) => {
      for (let i = 0; i < count; i++) {
        const e = $$('.xr-plot', box)[i], [a, b] = pairs[i], [x, w, h] = pen($('canvas', e)); if (!w) return; const top = tops[i] || Math.max(...a.len) * 1.2, n = a.n, X = j => j / (n - 1) * w, Y = v => h - 1 - v / top * (h - 4), end = Math.round(part * (n - 1)), curve = q => Array.from({ length: end + 1 }, (_, j) => [X(j), Y(q.len[j])]);
        stroke(x, [[0, h - .5], [w, h - .5]], LINE);
        if (!alone) { x.fillStyle = GREY; x.beginPath(); for (let j = 0; j <= end; j++) x.lineTo(X(j), Y(a.len[j])); for (let j = end; j >= 0; j--) x.lineTo(X(j), Y(b.len[j])); x.fill('evenodd'); }
        if (alone) stroke(x, curve(a), INK, 1.75); else { stroke(x, curve(a), ORANGE, 1.75); stroke(x, curve(b), BLUE, 1.75, [6, 6]); }
        const g = M.mismatch(a, b), u = S.at[i], j = u == null ? 0 : Math.round((u + 1) / 2 * (n - 1)), va = a.len[j].toFixed(3), vb = b.len[j].toFixed(3); let words = idle ? idle(i, g) : g < 5e-4 ? L('no difference', '没有差别') : L(`differs by ${pct(g)}`, `相差 ${pct(g)}`);
        if (u != null && part === 1) { stroke(x, [[X(j), 2], [X(j), h]], MARK); if (alone) dot(x, X(j), Y(a.len[j]), 3.5, INK); else { dot(x, X(j), Y(a.len[j]), 4, ORANGE); dot(x, X(j), Y(b.len[j]), 2.5, BLUE); } words = alone ? L(`length ${va}`, `长度 ${va}`) : `${names[0]} ${va}${L(', ', '，')}${names[1]} ${vb}`; }
        const p = $('[data-gap]', e); write(p, words); e.setAttribute('aria-valuetext', words); e.setAttribute('aria-valuenow', Math.round((u || 0) * 100));
      }
    };
    return S;
  }
  const charts = (n = 2) => `<div class="xr-plots n${n}">${Array.from({ length: n }, (_, i) => `<div class="xr-plot" tabindex="0" role="slider" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" aria-label="${L(`X-ray ${i + 1}: pick a beam`, `X 光片 ${i + 1}：选一条光线`)}"><p class="q-label"><b>${L('X-ray', 'X 光片')} ${i + 1}</b> <span data-gap></span></p><canvas aria-hidden="true"></canvas></div>`).join('')}</div>`;

  // ---------------------------------------------------------------- the plane: lamps as points, beams as thin lines, shapes as outlines
  // win: the part of the plane that has to fit, [left, bottom, width, height].
  function plane(canvas, win) {
    const S = { w: 0, h: 0, k: 1 }, X = x => S.w / 2 + (x - win[0] - win[2] / 2) * S.k, Y = y => S.h / 2 - (y - win[1] - win[3] / 2) * S.k, at = (x, y) => [X(x), Y(y)];
    const back = (px, py) => [(px - S.w / 2) / S.k + win[0] + win[2] / 2, (S.h / 2 - py) / S.k + win[1] + win[3] / 2];
    const start = () => { const [x, w, h] = pen(canvas); S.w = w; S.h = h; S.k = Math.min(w / win[2], h / win[3]); return w ? x : null; };
    const path = (x, P) => { const e = Math.max(1, Math.floor(P.length / 900)); for (let i = 0; i < P.length; i += e) x[i ? 'lineTo' : 'moveTo'](X(P[i][0]), Y(P[i][1])); x.closePath(); };
    const outline = (x, P, col, { wide = 1.75, dash = [], fill } = {}) => { x.beginPath(); path(x, P); if (fill) { x.fillStyle = fill; x.fill(); } x.setLineDash(dash); x.strokeStyle = col; x.lineWidth = wide; x.stroke(); x.setLineDash([]); };
    const only = (x, P, Q, col) => { x.save(); x.beginPath(); x.rect(0, 0, S.w, S.h); path(x, Q); x.clip('evenodd'); x.beginPath(); path(x, P); x.fillStyle = col; x.fill(); x.restore(); };   // the part of P that is not in Q
    const both = (x, P, Q) => { only(x, P, Q, WASH[0]); only(x, Q, P, WASH[1]); outline(x, P, ORANGE); outline(x, Q, BLUE); };
    const ray = (x, c, u, col = LINE) => { const b = M.beam(c, u); stroke(x, [at(c.X, c.Y), at(c.X + b[0] * 3, c.Y + b[1] * 3)], col); };
    // The beam somebody picked, with the stretch of it inside each shape. Two stretches lie side by side so that they can be compared.
    const chord = (x, c, u, films, cols) => { ray(x, c, u, MARK); const b = M.beam(c, u), n = Math.hypot(...b); films.forEach((f, i) => { const j = Math.round((u + 1) / 2 * (f.n - 1)); if (!(f.len[j] > 0)) return; const o = films.length > 1 ? (i ? 2.5 : -2.5) : 0, side = [b[1] / n * o, b[0] / n * o], p = v => [X(c.X + b[0] * v) + side[0], Y(c.Y + b[1] * v) + side[1]]; stroke(x, [p(f.lo[j]), p(f.hi[j])], cols[i], 4); }); };
    const lamps = (x, list = M.LAMPS) => list.forEach((p, i) => { dot(x, ...at(...p), 4.5, INK); if (i < 2) text(x, L('lamp ', '灯 ') + (i + 1), X(p[0]) + (i ? -10 : 10), Y(p[1]) + 15, FAINT, i ? 'right' : 'left', 13); });
    const ground = x => stroke(x, [[0, Y(0)], [S.w, Y(0)]], LINE, 1, [3, 4]);
    // Pointing at a place in the picture sends every lamp's beam through it.
    const probe = (P, cams) => follow(canvas, p => { const q = p && back(p[0], p[1]); cams().forEach((c, i) => { const u = q && M.reach(c, ...q); P.set(i, q && Math.abs(u) <= 1 && q[1] > 0 ? u : null); }); });
    return { S, X, Y, at, back, start, outline, only, both, ray, chord, lamps, ground, probe };
  }
  const WIDE = [-.045, -.1, 1.09, .87], NEAR = [.262, .335, .49, .46];
  const ringOf = {}, ringAt = r => ringOf[r] || (ringOf[r] = M.ring(r, A, D));
  const pairOf = c => [c.map(M.place), c.map(p => M.place(M.slide1(...p, A)))], shapes = () => pairOf(ringAt(.12));
  const NAMES = [L('egg', '蛋形'), L('drop', '水滴形')], WAS = [L('before', '之前'), L('after', '之后')];

  // ================================================================ 1. the crate
  function crate(f) {
    const two = shapes(), cams = M.LAMPS.map(p => M.aim(p, two)), films = two.map(P => cams.map(c => M.film(P, c, N)));
    const THE = [L('the egg', '蛋形'), L('the drop', '水滴形')], cap = t => t[0].toUpperCase() + t.slice(1), icon = i => { const Q = two[i].filter((_, j) => j % 60 === 0), at = p => `${((p[0] - .506) * 100).toFixed(1)} ${((.585 - p[1]) * 100).toFixed(1)}`; return `<svg viewBox="-16 -16 32 32" width="30" height="30" aria-hidden="true"><path d="M${Q.map(at).join('L')}Z" fill="${WASH[i]}" stroke="${COL[i]}" stroke-width="1.6"/></svg>`; };
    const S = { in: Math.random() < .5 ? 0 : 1, sweep: 0, run: false, open: 0, want: 0, guess: -1, right: 0, tries: 0, see: 0, swapped: false }; // guess stays -1 when a link opened the crate
    const c = layout(f, 'wide', L('A closed crate above two lamps. One beam from each lamp goes into it.', '两盏灯上方有一个关着的箱子，每盏灯各有一条光线射进去。'),
      `${charts()}${SAY}<div class="q-bar">${[0, 1].map(i => `<button type="button" class="q-btn xr-pick" data-pick="${i}">${icon(i)}${i ? L('The drop', '水滴形') : L('The egg', '蛋形')}</button>`).join('')}${button('next', L('Another crate', '再来一箱'), true)}${button('swap', L('Swap the shape', '换成另一个'))}</div>`,
      more(L('The numbers', '具体数字'), table(['', L('egg', '蛋形'), L('drop', '水滴形')], [[L('Area', '面积'), '1', '1.008'], [L('Space the other one does not cover', '对方没有盖到的部分'), ...share(two)]])  + `<p>${L('From either lamp, the two X-rays differ by less than 1 part in 100,000. The egg’s area counts as 1. Lengths in the figure are in units of the distance between the lamps.', '无论从哪盏灯看，两张 X 光片的差别都小于十万分之一。以蛋形的面积为 1。图中的长度以两灯间距为单位。')}</p>`));
    const R = plane(c, WIDE), next = $('[data-do="next"]', f), swap = $('[data-do="swap"]', f);
    const words = () => {
      const done = S.sweep >= 1, open = S.want > 0, me = THE[S.in], other = THE[1 - S.in]; next.hidden = swap.hidden = !open; for (const b of $$('.xr-pick', f)) { b.hidden = open; b.disabled = !done; }
      say(f, S.swapped ? L(`Now it is ${me}. Neither X-ray has moved.`, `现在箱子里是${me}。两张 X 光片都没有变。`)
        : open ? (S.guess < 0 ? L(`It is ${me}. ${cap(other)} gives the same two X-rays.`, `是${me}。${other}也会给出同样两张 X 光片。`) : S.guess === S.in ? L(`Yes, ${me}. But ${other} gives the same two X-rays, so that was luck.`, `对，是${me}。不过${other}也会给出同样两张 X 光片，你只是运气好。`) : L(`No, it was ${me}. Don’t blame yourself: ${other} gives the same two X-rays.`, `不对，是${me}。这不怪你：${other}也会给出同样两张 X 光片。`)) + (S.tries > 1 && S.guess >= 0 ? L(` ${S.right} right out of ${S.tries}.`, ` 猜对 ${S.right} 次，共 ${S.tries} 次。`) : '')
        : done ? L('Which shape is in the crate?', '箱子里是哪个形状？') : L('Both lamps are sweeping across the crate.', '两盏灯正在扫过箱子。'));
    };
    const wake = motor(c, dt => {
      let more = false; const quick = still.matches;
      if (S.run) { S.sweep = quick ? 1 : Math.min(1, S.sweep + dt / 1.4); if (S.sweep >= 1) { S.run = false; words(); } more = true; }
      for (const [k, to] of [['open', S.want], ['see', S.in]]) if (S[k] !== to) { const d = to - S[k]; S[k] = quick || Math.abs(d) < .01 ? to : S[k] + d * Math.min(1, dt * 9); more = true; }
      const x = R.start(); if (!x) return false; const t = ease(S.sweep), at = i => S.sweep < 1 ? -1 + 2 * t : P.at[i], show = i => i ? S.see : 1 - S.see;
      R.ground(x); if (S.sweep) cams.forEach((cam, i) => { if (at(i) != null) R.ray(x, cam, at(i), MARK); });
      const [a, b] = R.at(.34, .76), [e, g] = R.at(.672, .41); x.globalAlpha = 1 - S.open; x.fillStyle = '#fff'; x.fillRect(a, b, e - a, g - b); x.globalAlpha = 1; x.strokeStyle = S.open > .5 ? LINE : INK; x.lineWidth = 1; x.strokeRect(Math.round(a) + .5, Math.round(b) + .5, Math.round(e - a), Math.round(g - b));
      if (S.open < 1) { x.globalAlpha = 1 - S.open; text(x, '?', (a + e) / 2, (b + g) / 2 + 2, INK, 'center', 34); x.globalAlpha = 1; }
      if (S.open) for (const i of [0, 1]) { x.globalAlpha = S.open * show(i); if (x.globalAlpha > .01) { R.outline(x, two[i], COL[i], { fill: WASH[i] }); cams.forEach((cam, k) => { if (S.sweep >= 1 && P.at[k] != null) R.chord(x, cam, P.at[k], [films[i][k]], [COL[i]]); }); } x.globalAlpha = 1; }
      R.lamps(x); const k = S.want ? [films[0], films[1]] : [films[S.in], films[S.in]];
      P.draw([0, 1].map(i => [k[0][i], k[1][i]]), { alone: !S.want, part: t, idle: () => S.want ? L('the same for both', '两个都一样') : '' }); return more;
    });
    const P = plots(f, NAMES, () => wake(), [.12, -.2]); R.probe(P, () => S.sweep < 1 ? [] : cams);
    const shoot = () => { S.sweep = 0; S.run = true; words(); wake(); }, again = () => { S.guess = -1; S.want = S.open = 0; S.swapped = false; S.in = S.see = Math.random() < .5 ? 0 : 1; shoot(); };
    for (const b of $$('.xr-pick', f)) b.onclick = () => { S.guess = +b.dataset.pick; S.tries++; if (S.guess === S.in) S.right++; S.want = 1; S.see = S.in; words(); next.focus({ preventScroll: true }); wake(); };
    next.onclick = again; swap.onclick = () => { S.in = 1 - S.in; S.swapped = true; words(); wake(); };
    const stop = once(c, () => { if (!S.sweep) shoot(); }); words(); wake();
    f.go = g => { stop(); if (g.shoot) return again(); S.run = false; S.sweep = 1; if (!S.want) { S.want = 1; S.see = S.in; } if (g.swap) { S.in = 1 - S.in; S.swapped = true; } words(); wake(); };
  }
  // How much of each shape lies outside the other, as a share of its own area.
  function share([P, Q]) { const thin = P => P.filter((_, i) => i % 40 === 0), p = thin(P), q = thin(Q); let a = 0, b = 0, c = 0; for (let y = .41; y < .76; y += .006) for (let x = .34; x < .67; x += .006) { const i = M.inside(p, x, y), j = M.inside(q, x, y); a += i; b += j; c += i && j; } return [pct(1 - c / a), pct(1 - c / b)]; }

  // ================================================================ 2. parallel beams and the twin polygons
  function parallel(f) {
    const S = { n: 5, phi: .62, found: new Set(), to: null }, m = 300, R0 = 1.08; let P, Q, good, curve, top, G = {};
    const c = layout(f, 'square', '', `<div class="xr-plots n1"><div class="xr-plot"><p class="q-label"><b>${L('The two X-rays', '两张 X 光片')}</b> <span data-gap></span></p><canvas data-one role="img"></canvas></div><div class="xr-plot low"><p class="q-label"><b>${L('Their difference in every direction', '各个方向上的差别')}</b></p><canvas data-all role="img"></canvas></div></div>${SAY}<div class="q-bar">${button('next', L('Next agreeing direction', '下一个相同的方向'), true)}${slider('n', L('Corners', '角'), 3, 12, 1, 5, 5)}</div>`,
      more(L('Four directions that always work', '永远够用的四个方向'), `<p>${L('Take pictures along (1, 0), (2, 1), (0, 1) and (−1, 2): one step across, two across and one up, straight up, one back and two up. No two different convex shapes agree in all four. Three directions can always be fooled, whichever three you take.', '沿 (1, 0)、(2, 1)、(0, 1)、(−1, 2) 四个方向拍：横走一步；横走两步、上走一步；直着往上；后退一步、上走两步。没有两个不同的凸形会在这四个方向上全都一样。只拍三个方向的话，不管选哪三个，总有形状能骗过它们。')}</p><p>${L('The polygons agree along these directions', '两个多边形在这些方向上一样')}: <span data-list></span></p>`));
    const field = c.parentNode, one = $('[data-one]', f), all = $('[data-all]', f), input = $('input', f); let point = null;
    const turn = p => ((p % Math.PI) + Math.PI) % Math.PI, near = () => { const p = turn(S.phi); let b = -1, d = 9; good.forEach((g, i) => { const e = Math.abs(p - g), v = Math.min(e, Math.PI - e); if (v < d) { d = v; b = i; } }); return [b, d]; };
    const off = (phi, k = 90) => M.mismatch(M.flatFilm(P, phi, R0, k), M.flatFilm(Q, phi, R0, k));
    const build = () => { P = M.gon(S.n, 0); Q = M.gon(S.n, Math.PI / S.n); good = M.agree(S.n); S.found = new Set(); curve = [...Array.from({ length: 181 }, (_, i) => i * Math.PI / 180), ...good].sort((a, b) => a - b).map(p => [p, off(p)]); top = Math.max(...curve.map(p => p[1])) * 1.15; input.value = S.n; write($('[data-val]', f), String(S.n)); write($('[data-list]', f), good.map(g => +(g * 180 / Math.PI).toFixed(1) + '°').join(', ')); };
    const set = (phi, soft) => { S.phi = phi; const [b, d] = near(); if (soft && d < .022) { let e = good[b] - turn(phi); if (e > 1) e -= Math.PI; if (e < -1) e += Math.PI; S.phi += e; } if (d < .022) S.found.add(b); words(); wake(); };
    const words = () => { const hit = near()[1] < 1e-6;
      say(f, S.found.size === S.n ? L(`All ${S.n} directions found. That is ${S.n} X-rays, and they cannot tell these shapes apart.`, `${S.n} 个方向都找到了。拍了 ${S.n} 张 X 光片，还是分不清这两个形状。`) : hit ? L(`The same X-ray from this side. You have found ${S.found.size} of ${S.n} such directions.`, `从这边照，X 光片一样。这样的方向你找到了 ${S.found.size} 个，共 ${S.n} 个。`) : L(`From here the X-rays differ. There are ${S.n} directions where they agree.`, `从这里照，X 光片不一样。能让它们一样的方向有 ${S.n} 个。`)); };
    const wake = motor(c, dt => {
      let more = false; if (S.to !== null) { const d = S.to - S.phi; if (still.matches || Math.abs(d) < .004) { const to = S.to; S.to = null; set(to, true); } else S.phi += d * Math.min(1, dt * 6); more = true; }
      const [x, w, h] = pen(c); if (!w) return false; const k = Math.min(w, h) / 2 - 14, cx = w / 2, cy = h / 2, r = k * .66, ux = Math.cos(S.phi), uy = Math.sin(S.phi), at = (along, across) => [cx + (ux * along - uy * across) * r, cy - (uy * along + ux * across) * r], a = M.flatFilm(P, S.phi, R0, m), b = M.flatFilm(Q, S.phi, R0, m); G = { cx, cy, k };
      x.beginPath(); x.arc(cx, cy, k, 0, TAU); x.strokeStyle = LINE; x.lineWidth = 1; x.stroke();
      for (let i = -5; i <= 5; i++) { const o = i / 5 * 1.02, e = Math.sqrt(Math.max(0, (k / r) ** 2 - o * o)); stroke(x, [at(-e, o), at(e, o)], LINE); }
      const trace = g => { g.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](cx + p[0] * r, cy - p[1] * r)); x.closePath(); };
      for (const [g, o, i] of [[P, Q, 0], [Q, P, 1]]) { x.save(); x.beginPath(); x.rect(0, 0, w, h); trace(o); x.clip('evenodd'); x.beginPath(); trace(g); x.fillStyle = WASH[i]; x.fill(); x.restore(); }
      for (const [g, i] of [[P, 0], [Q, 1]]) { x.beginPath(); trace(g); x.strokeStyle = COL[i]; x.lineWidth = 1.75; x.stroke(); }
      const j = point === null ? -1 : Math.round((1 - point) * (m - 1)); if (j >= 0) { const o = -R0 + 2 * R0 * j / (m - 1), e = Math.sqrt(Math.max(0, (k / r) ** 2 - o * o)), s = 2.5 / r; stroke(x, [at(-e, o), at(e, o)], MARK); if (a.len[j]) stroke(x, [at(a.lo[j], o + s), at(a.hi[j], o + s)], ORANGE, 4); if (b.len[j]) stroke(x, [at(b.lo[j], o - s), at(b.hi[j], o - s)], BLUE, 4); }
      for (const i of S.found) for (const s of [0, Math.PI]) dot(x, cx + Math.cos(good[i] + s) * k, cy - Math.sin(good[i] + s) * k, 3.5, INK);
      hand.put(cx - ux * k, cy + uy * k);
      { const [y, W, H] = pen(one), X = i => (1 - i / (m - 1)) * W, Y = v => H - 1 - v / 2.1 * (H - 4), line = q => Array.from({ length: m }, (_, i) => [X(i), Y(q.len[i])]), g = M.mismatch(a, b);
        stroke(y, [[0, H - .5], [W, H - .5]], LINE); y.fillStyle = GREY; y.beginPath(); for (const p of line(a)) y.lineTo(...p); for (const p of line(b).reverse()) y.lineTo(...p); y.fill('evenodd'); stroke(y, line(a), ORANGE, 1.75); stroke(y, line(b), BLUE, 1.75, [6, 6]); if (j >= 0) { stroke(y, [[X(j), 2], [X(j), H]], MARK); dot(y, X(j), Y(a.len[j]), 4, ORANGE); dot(y, X(j), Y(b.len[j]), 2.5, BLUE); }
        const t = j >= 0 ? L(`orange ${a.len[j].toFixed(2)}, blue ${b.len[j].toFixed(2)}`, `橙 ${a.len[j].toFixed(2)}，蓝 ${b.len[j].toFixed(2)}`) : near()[1] < 1e-6 ? L('no difference', '没有差别') : L(`differ by ${pct(g)}`, `相差 ${pct(g)}`); write($('[data-gap]', f), t); one.setAttribute('aria-label', t); }
      { const [y, W, H] = pen(all), X = p => 5 + p / Math.PI * (W - 10), b2 = H - 20, Y = v => b2 - v / top * (b2 - 6), p = turn(S.phi); stroke(y, [[0, b2 + .5], [W, b2 + .5]], LINE); stroke(y, curve.map(q => [X(q[0]), Y(q[1])]), INK, 1.5); good.forEach((g, i) => { for (const e of g < 1e-9 ? [0, Math.PI] : [g]) { dot(y, X(e), b2, 3.5, INK); if (!S.found.has(i)) dot(y, X(e), b2, 2, '#fff'); } }); stroke(y, [[X(p), 2], [X(p), b2]], MARK); dot(y, X(p), Y(off(p)), 4.5, INK);
        ['0°', '90°', '180°'].forEach((t, i) => text(y, t, [0, W / 2, W][i], H - 7, FAINT, ['left', 'center', 'right'][i])); }
      all.setAttribute('aria-label', L(`The difference falls to zero in ${S.n} directions. ${S.found.size} found.`, `差别在 ${S.n} 个方向上降到零，已找到 ${S.found.size} 个。`)); c.setAttribute('aria-label', L(`An orange polygon with ${S.n} corners and a blue copy turned by half a step, crossed by parallel beams.`, `一个橙色正 ${S.n} 边形和转过半步的蓝色副本，平行光线从中穿过。`)); return more;
    });
    const hand = grip(field, L('Turn the beams', '转动光线'), (x, y) => { stop(); S.to = null; set(Math.atan2(y - G.cy, G.cx - x), true); }, (x, y) => { stop(); S.to = null; set(S.phi + (x || y) * Math.PI / 180, false); if (near()[1] < .008) set(S.phi, true); });
    follow(one, p => { point = p && clamp(p[0] / p[2]); wake(); }); { let held = false; all.addEventListener('pointerdown', () => { held = true; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { held = false; }); follow(all, p => { if (p && held) { stop(); S.to = null; set(clamp((p[0] - 5) / (p[2] - 10), 0, .9999) * Math.PI, true); } }); }
    const next = () => { const p = S.phi, list = []; for (let t = -1; t < 4; t++) good.forEach((g, i) => list.push([g + (Math.floor(p / Math.PI) + t) * Math.PI, i])); const ahead = list.filter(v => v[0] > p + .02).sort((a, b) => a[0] - b[0]); S.to = (ahead.slice(0, S.n).find(v => !S.found.has(v[1])) || ahead[0])[0]; wake(); };
    input.oninput = () => { stop(); S.n = +input.value; build(); S.to = null; set(S.phi, false); }; $('[data-do="next"]', f).onclick = () => { stop(); next(); };
    build(); words(); wake(); const stop = once(c, () => { if (!still.matches) next(); });
    f.go = g => { stop(); S.n = g.n; build(); S.to = null; if (g.all) { good.forEach((_, i) => S.found.add(i)); S.phi = good[1]; } words(); if (!g.all) next(); wake(); };
  }

  // ================================================================ 3. one lamp: slide the beams
  function slides(f) {
    const C = [.5, .56], RAD = .15, base = Array.from({ length: 900 }, (_, i) => { const t = i / 900 * TAU; return [C[0] + RAD * Math.cos(t), C[1] + RAD * Math.sin(t)]; });
    const cams = M.LAMPS.map((p, i) => M.aim(p, [base], i ? .15 : .04)), f0 = cams.map(c => M.film(base, c, N)), ends = base.map(p => M.reach(cams[0], ...p)), e0 = Math.min(...ends), e1 = Math.max(...ends);
    const S = { off: [0, 0, 0, 0, 0], to: null }, KNOT = [-.72, -.36, 0, .36, .72], WAVE = [.062, .03, .002, -.022, -.042];
    const c = layout(f, 'wide', L('Lamp 1 and five of its beams through a round shape. Each beam has a handle that slides its part of the shape in or out.', '灯 1 和它穿过圆形的五条光线。每条光线上有一个把手，可以把形状的那一段往里或往外推。'), `${charts()}${SAY}<div class="q-bar">${button('wave', L('Make a wave', '推出一道波'), true)}${button('zero', L('Put it back', '恢复原状'))}</div>`);
    const field = c.parentNode, R = plane(c, [-.045, -.1, 1.09, .935]); let P = base, fs = f0, dented = false;
    // a smooth curve through the five offsets, straight beyond the outer two
    const at = v => { const o = S.off, t = (v - KNOT[0]) / .36, i = clamp(Math.floor(t), 0, 3), u = t - i, b = o[i], d = o[i + 1], a = i ? o[i - 1] : 2 * b - d, e = i < 3 ? o[i + 2] : 2 * d - b, m = (d - a) / 2, n = (e - b) / 2; return u < 0 ? b + u * m : u > 1 ? d + (u - 1) * n : b + u * (m + u * (3 * (d - b) - 2 * m - n + u * (2 * (b - d) + m + n))); };
    const span = v => (v - (e0 + e1) / 2) / ((e1 - e0) / 2);
    const push = () => { P = base.map(p => { const v = M.reach(cams[0], ...p), b = M.beam(cams[0], v), n = Math.hypot(...b), o = at(span(v)); return [p[0] + b[0] / n * o, p[1] + b[1] / n * o]; }); };
    const words = () => { push(); fs = cams.map(cam => M.film(P, cam, N)); const g = M.mismatch(f0[1], fs[1]); dented = M.dent(P) > 4e-4;
      say(f, Math.max(...S.off.map(Math.abs)) <= .002 ? L('Drag a handle. It slides that beam’s part of the shape towards lamp 1 or away from it.', '拖动一个把手，把那条光线上的一段形状推近或推远灯 1。') : L(`Lamp 1 saw nothing. Lamp 2 is off by ${pct(g)}. `, `灯 1 什么也没看到。灯 2 相差 ${pct(g)}。`) + (dented ? L('And the shape now has a dent, which the rules forbid.', '而且形状凹进去了，这不合规则。') : L('Can you get X-ray 2 back without undoing your slide?', '你能不撤回这次滑动，就让 X 光片 2 复原吗？'))); };
    const wake = motor(c, dt => {
      let more = false; if (S.to) { let far = 0; S.off = S.off.map((o, i) => { const d = S.to[i] - o; far = Math.max(far, Math.abs(d)); return o + d * Math.min(1, dt * 7); }); if (far < .0008 || still.matches) { S.off = [...S.to]; S.to = null; } words(); more = true; }
      const x = R.start(); if (!x) return false; R.ground(x); R.outline(x, base, ORANGE, { wide: 1.25, dash: [4, 4] }); R.outline(x, P, BLUE, { fill: WASH[1] });
      const small = R.S.w < 440, k = R.S.k;
      KNOT.forEach((q, i) => { const u = (e0 + e1) / 2 + q * (e1 - e0) / 2, j = Math.round((u + 1) / 2 * (N - 1)), b = M.beam(cams[0], u), n = Math.hypot(...b), way = [b[0] / n, b[1] / n], rest = small ? (i % 2 ? f0[0].hi[j] * n + (i === 1 ? 26 : 50) / k : f0[0].lo[j] * n - (i === 2 ? 78 : 30) / k) /* on a phone the handles stand clear of the shape, 40px apart */ : (f0[0].lo[j] + f0[0].hi[j]) / 2 * n + (i % 2 ? .05 : -.025), d = rest + S.off[i], g = grips[i];
        R.ray(x, cams[0], u); stroke(x, [fs[0].lo[j], fs[0].hi[j]].map(v => R.at(b[0] * v, b[1] * v)), BLUE, 1.75); g.put(...R.at(way[0] * d, way[1] * d)); g.way = way; g.zero = R.at(way[0] * rest, way[1] * rest); });
      cams.forEach((cam, i) => { if (Pl.at[i] != null) R.chord(x, cam, Pl.at[i], [f0[i], fs[i]], COL); });
      R.lamps(x); Pl.draw([0, 1].map(i => [f0[i], fs[i]]), { tops: [.38, .38] }); return more;
    });
    const Pl = plots(f, WAS, () => wake()), move = (i, v) => { stop(); S.to = null; S.off[i] = clamp(v, -.1, .1); words(); wake(); };
    const grips = KNOT.map((_, i) => grip(field, L(`Slide beam ${i + 1}`, `滑动第 ${i + 1} 条光线`), (x, y) => { const g = grips[i]; move(i, ((x - g.zero[0]) * g.way[0] - (y - g.zero[1]) * g.way[1]) / R.S.k); }, (x, y) => move(i, S.off[i] + (y || x) * .008), 'small'));
    const gentle = v => { const keep = S.off; for (let k = 0; k < 12; k++) { S.off = v; push(); if (M.dent(P) < 2e-4) break; v = v.map(o => o * .82); } S.off = keep; push(); return v; }; // a random wave, made smaller until it leaves no dent
    const run = v => { S.to = [...v]; wake(); }; $('[data-do="wave"]', f).onclick = () => { stop(); const s = Math.random() < .5 ? 1 : -1; run(gentle(WAVE.map((v, i) => s * v * (.7 + .5 * Math.random()) + (i % 2 ? 1 : -1) * .022 * (Math.random() - .3)))); }; $('[data-do="zero"]', f).onclick = () => { stop(); run([0, 0, 0, 0, 0]); };
    words(); wake(); const stop = once(c, () => run(WAVE)); f.go = g => { stop(); run(g.off); };
  }

  // ================================================================ 4. the bouncing point
  function bounce(f) {
    const CAP = 2500, FIVE = [.03, .06, .095, .145, .12], S = { d: .5, list: [] };    // how long a point is followed; where "Drop five" starts
    const rows = [[-.3, '−0.3', L('none', '不转'), L('flies off', '飞走')], [.5, '½', '41.4°', L('rings; never an exact fraction of a turn', '成环；永远不是几分之几圈')], [1, '1', L('60°, a sixth', '60°，六分之一圈'), L('rings here, but every round is an exact fraction', '这里成环，但每轮正好是几分之几圈')], [2, '2', L('90°, a quarter', '90°，四分之一圈'), L('the pushes add up; gone after about 290 rounds, even from close to the centre', '推力越加越大，从很靠近中心的地方出发，约 290 轮后也飞走')], [3, '3', L('120°, a third', '120°，三分之一圈'), L('gone after about 20', '约 20 轮就飞走')]];
    const c = layout(f, 'square', L('A point hops along lamp 1’s beams and lamp 2’s beams and leaves dots where it lands.', '一个点沿着灯 1 和灯 2 的光线来回跳，在落下的地方留下点。'), `${SAY}<div class="q-bar">${button('drop', L('Drop a point', '放一个点'), true)}${slider('d', L('Strength of slide 2', '第二次滑动的强度'), -.5, 4.1, .01, .5, '0.50')}</div>`, more(L('What each strength does', '每种强度会怎样'), table([L('strength', '强度'), L('turn near the centre', '中心附近每轮转'), L('what a point does', '点会怎样')], rows.map(r => [`<button type="button" class="q-btn xr-dial" data-d="${r[0]}" aria-label="${L('Strength', '强度')} ${r[1]}">${r[1]}</button>`, r[2], r[3]])) + `<div class="q-bar">${button('five', L('Drop five points', '放五个点'))}${button('clear', L('Clear', '清空'))}</div>`));
    const field = c.parentNode, film = document.createElement('canvas'), fx = film.getContext('2d'), input = $('input', f), R = plane(c, NEAR); let W = 0, H = 0, aim = [.12, 1];
    const xy = v => R.at(...M.place(v));
    const add = (s, q, faint) => { if (S.list.length > 5) S.list.shift(); S.list.push({ s0: s, q0: q, s, q, n: 0, gone: false, trail: [], dots: [[], []], t: 0, faint, shut: false }); };
    const words = () => {
      const l = S.list, gone = l.filter(o => o.gone).length, n = Math.max(0, ...l.map(o => o.n)), one = l.length === 1 && l[0];
      say(f, !l.length ? L('Tap the picture, or press the button, to drop a point.', '点一下画面，或者按按钮，放下一个点。')
        : gone === l.length ? S.d <= 0 ? L(`Every point flies off, the last after ${n} rounds. With the slides this way round, nothing can stay.`, `所有点都飞走了，最后一个走了 ${n} 轮。两种滑动这样配，什么也留不住。`)
          : S.d === 2 && !one ? L(`Every fourth round points the same way, the pushes add up, and all ${l.length} are gone after ${n} rounds.`, `每四轮就回到同一个方向，推力越加越大，${n} 轮之后 ${l.length} 个点全跑了。`)
          : one ? L(`This point started too far out and left after ${n} rounds. Try nearer the middle.`, `这个点的起点太靠外，走了 ${n} 轮就跑掉了。换个靠近中间的地方试试。`) : L(`All ${l.length} points have left, the last after ${n} rounds.`, `${l.length} 个点都跑掉了，最后一个走了 ${n} 轮。`)
        : gone ? L(`${gone} of ${l.length} points ${gone > 1 ? 'have' : 'has'} flown off. The rest are still going round after ${num(n)} rounds.`, `${l.length} 个点里跑掉了 ${gone} 个，其余的转了 ${num(n)} 轮还在。`)
        : n < 60 ? L('Out along lamp 1’s beam to a blue dot, back along lamp 2’s to an orange one.', '沿灯 1 的光线出去，落在蓝点；沿灯 2 的光线回来，落在橙点。')
        : one && one.shut ? one.isles ? L(`This point has fallen into a chain of ${one.isles} islands. It visits them in turn and never leaves.`, `这个点落进了一串岛，一共 ${one.isles} 座。它挨个拜访，一直没离开。`) : L('One point, two outlines. The orange landings draw one shape, the blue landings the other.', '一个点画出两条轮廓：橙色的落点画出一个形状，蓝色的落点画出另一个。')
        : one ? L(`Still going round after ${num(n)} rounds, and the landings begin to line up.`, `转了 ${num(n)} 轮还在，落点渐渐连成了线。`)
        : l.some(o => o.isles) ? L('Every point stays. Some draw rings, some hop round a chain of islands.', '每个点都留下来了，有的画出环，有的在一串小岛之间跳。') : L('Every point stays, and keeps to its own pair of rings, one orange and one blue.', '每个点都留下来了，各守着自己的一对环，一个橙色，一个蓝色。'));
    };
    const mark = (o, i) => { fx.globalAlpha = o.faint ? .35 : .9; for (const k of [0, 1]) dot(fx, ...R.at(...o.dots[k][i]), i < 60 && !o.faint && o.n < 300 ? 1.7 : .9, COL[k]); };
    const repaint = () => { fx.clearRect(0, 0, W, H); for (const o of S.list) for (let i = 0; i < o.dots[0].length; i++) mark(o, i); };
    // How many rounds a second: the first few slow enough to follow, then faster and faster, so that a ring closes in about five seconds.
    const pace = (n, many) => many ? n < 9 ? 7 : 700 : n < 4 ? 1.9 : Math.min(900, 2.4 + Math.pow(n - 3, 1.45) * 1.1);
    let since = 0;
    const wake = motor(c, dt => {
      const x = R.start(); if (!x) return false; const { w, h } = R.S, ratio = Math.min(3, devicePixelRatio || 1); if (W !== w || H !== h) { W = w; H = h; film.width = w * ratio; film.height = h * ratio; fx.setTransform(ratio, 0, 0, ratio, 0, 0); repaint(); }
      let going = false; since += dt;
      for (const o of S.list) {
        if (o.gone || o.n >= CAP) continue; going = true; o.t += dt * pace(o.n, S.list.length > 1); let left = still.matches ? 1500 : Math.min(90, Math.floor(o.t)); if (left) o.t -= Math.min(o.t, left);
        while (left-- > 0 && !o.gone && o.n < CAP) { const b = M.slide1(o.s, o.q, A), n = M.step(o.s, o.q, A, S.d); o.dots[0].push(M.place([o.s, o.q])); o.dots[1].push(M.place(b)); mark(o, o.n); if (o.n < 14) o.trail.push([[o.s, o.q], b, n]); o.s = n[0]; o.q = n[1]; o.n++; if (M.lost(o.s, o.q, A) || Math.hypot(o.s, o.q - 1) > .62) o.gone = true; }
        if (o.n >= 300 && !o.fine) { o.fine = true; repaint(); }
        if (!o.gone && !o.shut && o.n >= 1000) { o.shut = true; const t = S.d > 0 && M.rhythm(o.s0, o.q0, A, S.d, 6000); o.isles = t ? t.q : 0; } }
      const o = S.list.at(-1), fade = !o ? 0 : o.n < 14 ? 1 : clamp(1 - (o.n - 14) / 200);
      // the two beams the point is on, and the hops so far
      if (o && !o.gone && o.n < 14) { const b = M.slide1(o.s, o.q, A), out = o.t < .5 || still.matches, p = M.place(b), i = out ? 0 : 1; stroke(x, [R.at(i, 0), R.at(i + (p[0] - i) * 3, p[1] * 3)], LINE); text(x, i ? L('lamp 2’s beam', '灯 2 的光线') : L('lamp 1’s beam', '灯 1 的光线'), i ? w - 4 : 4, h - 10, FAINT, i ? 'right' : 'left', 13); }
      if (fade) { x.globalAlpha = fade * .45; for (const t of o.trail) { stroke(x, [xy(t[0]), xy(t[1])], BLUE); stroke(x, [xy(t[1]), xy(t[2])], ORANGE); } x.globalAlpha = 1; }
      x.drawImage(film, 0, 0, w, h);
      if (o && o.n < 14 && !o.gone) { const back = o.t > .5, m = M.slide1(o.s, o.q, A), at = back ? M.slide2(...m, S.d, -ease(clamp(o.t * 2 - 1))) : M.slide1(o.s, o.q, A, ease(clamp(o.t * 2))); stroke(x, [xy([o.s, o.q]), xy(back ? m : at)], BLUE, 1.75); if (back) stroke(x, [xy(m), xy(at)], ORANGE, 1.75); dot(x, ...xy(at), 4.5, INK); }
      const star = S.list.filter(o => o.shut && !o.isles && !o.faint).at(-1); if (star && Math.abs(S.d - .5) < .005) { const far = (P, k) => P.reduce((a, b) => k(b) > k(a) ? b : a), e = R.at(...far(star.dots[0], p => -p[0])), d = R.at(...far(star.dots[1], p => p[1])); text(x, L('the egg', '蛋形'), e[0] - 2, e[1] + 22, ORANGE, 'center', 14); text(x, L('the drop', '水滴形'), d[0], d[1] - 14, BLUE, 'center', 14); }
      start.put(...xy(aim)); if (since > .3 || !going) { since = 0; words(); } return going;
    });
    const keep = () => { aim = [clamp(aim[0], -.24, .24), clamp(aim[1], .75, 1.3)]; }, place = (x, y) => { const p = M.unroom(...R.back(x, y)); aim = [p[0] / p[1], p[1]]; keep(); wake(); };
    const start = grip(field, L('Starting place. Move it with the arrow keys, then press Enter to drop a point', '起点。用方向键移动，按回车放一个点'), place, (x, y) => { aim = [aim[0] + x * .008, aim[1] + y * .012]; keep(); wake(); }, 'open');
    const release = () => { stop(); for (const o of S.list) o.faint = true; add(...aim); repaint(); words(); wake(); }; // earlier points step back
    start.addEventListener('pointerup', release); start.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); release(); } });
    c.addEventListener('click', e => { const r = c.getBoundingClientRect(); place(e.clientX - r.left, e.clientY - r.top); release(); });
    const reset = () => { S.list = []; repaint(); }, five = () => { reset(); for (const r of FIVE) add(r, 1, r !== FIVE.at(-1)); }, dial = (d, one) => { S.d = d; input.value = d; write($('[data-val]', f), d.toFixed(2).replace('-', '−')); if (one) { reset(); aim = [.12, 1]; add(.12, 1); } else five(); words(); wake(); };
    for (const b of $$('.xr-dial', f)) b.onclick = () => { stop(); dial(+b.dataset.d); }; input.oninput = () => { stop(); dial(+input.value); };
    $('[data-do="drop"]', f).onclick = () => { aim = [.02 + Math.random() * .125, 1]; release(); }; $('[data-do="five"]', f).onclick = () => { stop(); five(); words(); wake(); }; $('[data-do="clear"]', f).onclick = () => { stop(); reset(); words(); wake(); };
    words(); wake(); const stop = once(c, () => { add(.12, 1); words(); wake(); }); f.go = g => { stop(); dial(g.d, g.one); };
  }

  // ================================================================ 5. two slides, one landing
  let aimed; const aims = () => aimed || (aimed = M.LAMPS.map(p => M.aim(p, [...shapes(), ...pairOf(M.ellipse(.12, A, D))], .045)));
  function landing(f) {
    const S = { from: 'ring', way: 1, t: 0, r: .12, play: false }, STARTS = [['ellipse', L('ellipse', '椭圆')], ['nine', L('band round nine', '九点套带子')], ['ring', L('ring', '环')]];
    const c = layout(f, 'square', L('The orange shape, and a blue shape sliding away from it along one lamp’s beams.', '橙色的形状，和一个沿某盏灯的光线滑开的蓝色形状。'),
      `${charts()}${SAY}<div class="xr-choose"><p class="q-label">${L('Start from', '起点')}</p>${tabs('from', 'ring', STARTS, L('Starting shape', '起始形状'))}<p class="q-label">${L('Beams of', '沿着')}</p>${tabs('way', 1, [[1, L('lamp 1', '灯 1 的光线')], [2, L('lamp 2', '灯 2 的光线')]], L('Whose beams to slide along', '沿哪盏灯的光线滑动'))}</div><div class="q-bar">${button('play', L('Slide', '滑动'), true)}</div>`,
      more(L('Size, and the numbers', '大小和具体数字'), `${slider('r', L('Size of the ring or the ellipse', '环或椭圆的大小'), .03, .13, .002, .12)}${table([L('size', '大小'), L('ellipse: the other X-ray is off by', '椭圆：另一张 X 光片相差'), L('ring', '环')], [['0.01', '1.5%', '0%'], ['0.04', '5.9%', '0%'], ['0.08', '11%', '0%'], ['0.12', '16%', '0%']])}<p>${L('Where the egg and the drop differ there are four crescents. In plain area they are 0.0097, 0.0075, 0.0065 and 0.0081. Count area near the line through the lamps as worth more (divide by the height) and all four are 0.0078.', '蛋形和水滴形不同的地方是四个月牙。普通面积是 0.0097、0.0075、0.0065 和 0.0081。把靠近两灯连线的面积算得更值钱一些（除以高度），四个都是 0.0078。')}</p>`));
    const field = c.parentNode, R = plane(c, NEAR), size = $('[data-in="r"]', f), cams = aims(); let Z = {}, key = '', now, far;
    const slid = t => p => M.place(S.way === 1 ? M.slide1(...p, A, t) : M.slide2(...p, D, t));
    const make = () => { const k = S.from + (S.from === 'nine' ? '' : S.r); size.disabled = S.from === 'nine'; /* the nine landings sit where they sit */ if (k === key) return; key = k; const w = S.from === 'nine' ? M.wrap(M.NINE, A, D, 9) : null, curve = w ? w.curve : S.from === 'ellipse' ? M.ellipse(S.r, A, D) : M.ring(S.r, A, D); Z = { curve, K: curve.map(M.place), nails: w && w.nails, ends: [curve.map(p => M.place(M.slide1(...p, A))), curve.map(p => M.place(M.slide2(...p, D)))] }; Z.fk = cams.map(cam => M.film(Z.K, cam, N)); Z.out = Z.ends.map((P, i) => M.mismatch(Z.fk[1 - i], M.film(P, cams[1 - i], N))); };
    const state = () => { make(); const P = Z.curve.map(slid(S.t)), fs = cams.map(cam => M.film(P, cam, N)); now = { P, fs }; const w = S.way, other = 3 - w, off = M.mismatch(Z.fk[other - 1], fs[other - 1]), miss = Z.out[w - 1];
      let best = 0; Z.K.forEach((p, i) => { const q = Z.ends[w - 1][i], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > best) { best = d; far = i; } }); // the corner that moves most carries the handle
      size.value = S.r; press(f, 'from', S.from); press(f, 'way', w); write($('[data-val="r"]', f), S.from === 'nine' ? '' : S.r.toFixed(3));
      say(f, S.t < .005 ? L('Press Slide, or drag the handle. The blue shape leaves the orange one along the beams you picked.', '按“滑动”，或者拖动把手。蓝色形状会沿你选的光线离开橙色形状。') : S.t < .995 ? S.play ? L(`Sliding along lamp ${w}’s beams. X-ray ${w} never changes.`, `正沿灯 ${w} 的光线滑动。X 光片 ${w} 始终没变。`) : L(`On the way, X-ray ${w} never changes. X-ray ${other} is off by ${pct(off)}${S.from === 'ring' ? ', for now' : ''}.`, `一路上 X 光片 ${w} 始终没变。X 光片 ${other} ${S.from === 'ring' ? '此刻' : ''}相差 ${pct(off)}。`)
        : S.from === 'ring' ? L('Arrived. Both X-rays are back, and the shape is a different one. The other lamp’s beams lead to the same place.', '到了。两张 X 光片都复原了，形状却换了一个。沿另一盏灯的光线走，终点是同一个。') : S.from === 'ellipse' ? L(`Close, but no. X-ray ${other} is still off by ${pct(miss)}, and the other route ends somewhere else (dashed).`, `很接近，但不行。X 光片 ${other} 还差 ${pct(miss)}，另一条路的终点也不一样（虚线）。`) : L(`The slide only swapped the nine nails around, but it bent the band between them. X-ray ${other} is off by ${pct(miss)}.`, `九颗钉子只是互相换了位置，中间的带子却被弄弯了。X 光片 ${other} 相差 ${pct(miss)}。`)); };
    const wake = motor(c, dt => {
      if (S.play) { S.t = still.matches ? 1 : Math.min(1, S.t + dt / 2); if (S.t >= 1) S.play = false; } const more = S.play; state(); const x = R.start(); if (!x) return false; const { P, fs } = now, cam = cams[S.way - 1];
      for (let u = -.9; u <= .91; u += .15) R.ray(x, cam, u); if (S.from !== 'ring' && S.t > .98) R.outline(x, Z.ends[2 - S.way], FAINT, { wide: 1.25, dash: [4, 4] }); R.both(x, Z.K, P);
      if (Z.nails) for (const n of Z.nails) dot(x, ...R.at(...M.place(n)), 3, INK);
      cams.forEach((cam, i) => { if (Pl.at[i] != null) R.chord(x, cam, Pl.at[i], [Z.fk[i], fs[i]], COL); });
      text(x, L(`beams from lamp ${S.way}`, `灯 ${S.way} 的光线`), S.way === 1 ? 4 : R.S.w - 4, R.S.h - 10, FAINT, S.way === 1 ? 'left' : 'right', 13);
      const a = Z.K[far], b = Z.ends[S.way - 1][far], h = [a[0] + (b[0] - a[0]) * S.t, a[1] + (b[1] - a[1]) * S.t]; hand.put(...R.at(...h)); hand.path = [R.at(...a), R.at(...b)];
      Pl.draw([0, 1].map(i => [Z.fk[i], fs[i]])); return more;
    });
    const Pl = plots(f, WAS, () => wake()), set = o => { stop(); S.play = false; Object.assign(S, o); wake(); }, play = () => { stop(); S.t = 0; S.play = true; wake(); };
    const hand = grip(field, L('How far the shape has slid', '形状滑了多远'), (x, y) => { const [a, b] = hand.path, d = [b[0] - a[0], b[1] - a[1]]; set({ t: clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)) }); }, (x, y) => set({ t: clamp(S.t + (x || y) * .05) }), 'blue'); R.probe(Pl, () => cams);
    size.oninput = () => { let r = +size.value; if (S.from === 'ring' && r > .081 && r < .089) r = r < .085 ? .08 : .09; set({ r }); }; // no ring there: figure 6 shows why
    $('[data-do="play"]', f).onclick = play; for (const b of $$('[data-set="from"] button', f)) b.onclick = () => { S.from = b.dataset.k; if (S.from === 'ring' && S.r > .081 && S.r < .089) S.r = .09; play(); }; for (const b of $$('[data-set="way"] button', f)) b.onclick = () => { S.way = +b.dataset.k; play(); };
    state(); wake(); const stop = once(c, play); f.go = g => { set({ from: g.from || 'ring', way: g.way || 1, r: g.r || .12, t: g.t ?? 0 }); if (g.t === undefined) play(); };
  }

  // ================================================================ 6. rhythm and rupture
  function rhythm(f) {
    const MAX = 4000, LO = .01, HI = .15, T0 = .1015, T1 = .1158;                   // landings drawn; range of starts; range of the graph
    const S = { r: .06, n: 0, view: 0 }, F = M.frame(A, D), curve = []; let G = {}, H = {}, orb, info, pts = [], isle = [], run = 0;
    const c = layout(f, 'square', '', `<div class="xr-plot"><p class="q-label"><b>${L('Turn per round', '每轮转多少')}</b> <span data-gap></span></p><div class="xr-field graph"><canvas role="img" data-graph></canvas></div></div>${SAY}`,
      more(L('Measured and predicted', '测量和预测'), table([L('starting distance', '起始距离'), L('measured turn', '测得'), L('from 81/35', '用 81/35 预测')], [['0.02', '0.114804', '0.114803'], ['0.06', '0.113039', '0.112954'], ['0.10', '0.109589', '0.108915'], ['0.14', '0.104292', '0.101414']]) + `<p>${L('Turns are parts of a full circle. The prediction is a first step, best near the centre. A long orbit on a screen is evidence for a ring, not a proof of one.', '转角以整圈为单位。预测只算到第一步，越靠近中心越准。屏幕上的一条长轨道是环存在的迹象，还不是证明。')}</p>`));
    const g = $('[data-graph]', f), film = document.createElement('canvas'), fx = film.getContext('2d'), at = z => [G.cx + z[0] * G.k, G.cy + z[1] * G.k];
    const pick = r => {
      S.r = clamp(r, LO, HI); info = M.rhythm(S.r, 1, A, D, 12000); S.n = 0; pts = []; orb = { s: S.r, q: 1 }; const t = info.turn.toFixed(4), q = info.q; S.q = q || 9; isle = Array.from({ length: q }, () => [0, 0, 0, 0]);
      // In an unbroken ring the ninth landings are shown for one lap only, so that their creep can be seen.
      S.lap = q ? Infinity : Math.min(160, Math.ceil(1 / Math.max(1e-4, Math.abs(((info.turn * 9 + .5) % 1) - .5)))); write($('[data-gap]', f), q ? `${info.p}/${q}` : t);
      say(f, q === 9 ? L('Exactly 1/9 of a circle per round, on average. Every ninth one lands near the last (blue), the pushes add up, and the ring tears into nine islands.', '平均每轮正好转 1/9 圈。每九次就回到上次附近（蓝色），推力越加越大，环断成了九座小岛。')
        : q ? L(`Here it is exactly ${info.p}/${q} of a circle per round, and the ring has torn into ${q} islands.`, `这里每轮正好转 ${info.p}/${q} 圈，环断成了 ${q} 座小岛。`)
        : Math.abs(info.turn - 1 / 9) < .0009 ? L('Very close to 1/9 of a circle. The ninth landings (blue) creep, but they do move on.', '非常接近 1/9 圈。第九个落点（蓝色）爬得很慢，但还在往前走。')
        : L('The ring holds. Every ninth landing (blue) creeps all the way round, so the pushes cancel.', '环保住了。每第九个落点（蓝色）会慢慢走遍一整圈，推力互相抵消。'));
      c.setAttribute('aria-label', q ? L(`The landings form ${q} separate islands.`, `落点形成 ${q} 座分开的小岛。`) : L('The landings form a closed ring.', '落点连成一个闭合的环。')); repaint(); wake(); draw(); };
    const mark = i => { const own = i % S.q === 0 && i / S.q < S.lap; dot(fx, ...at(pts[i]), own ? info.q ? 1.3 : 2.6 : .9, own ? BLUE : '#8f8b87'); };
    const repaint = () => { fx.clearRect(0, 0, G.w || 0, G.h || 0); for (const mine of [false, true]) for (let i = 0; i < pts.length; i++) if ((i % S.q === 0 && i / S.q < S.lap) === mine) mark(i); };
    const wake = motor(c, dt => {
      const [x, w, h] = pen(c); if (!w) return false; const ratio = Math.min(3, devicePixelRatio || 1); let more = false;
      if (G.w !== w || G.h !== h) { G = { w, h, cx: w / 2, cy: h / 2, k: 0 }; film.width = w * ratio; film.height = h * ratio; fx.setTransform(ratio, 0, 0, ratio, 0, 0); S.view = 0; }
      // The view: the whole family of rings at one scale, except that a broken ring is brought closer and a wide one is made to fit.
      const want = info.q ? info.far * 1.18 : Math.max(.205, info.far * 1.1); if (!S.view || still.matches) S.view = want; else if (Math.abs(want - S.view) > .0005) { S.view += (want - S.view) * Math.min(1, dt * 9); more = true; } const k = Math.min(w, h) / 2 / S.view; if (Math.abs(k - G.k) > .01) { G.k = k; repaint(); }
      let left = still.matches ? MAX : S.n < 27 ? 1 : 34; while (left-- && S.n < MAX) { const z = M.zeta(F, orb.s, orb.q); pts.push(z); mark(S.n); if (info.q) { const I = isle[S.n % info.q]; I[0] += z[0]; I[1] += z[1]; I[2]++; I[3] = Math.max(I[3], Math.hypot(z[0] - I[0] / I[2], z[1] - I[1] / I[2])); } [orb.s, orb.q] = M.step(orb.s, orb.q, A, D); S.n++; }
      const { cx, cy } = G, show = clamp((S.n - 300) / 400), lens = info.q === 9 && show; x.drawImage(film, 0, 0, w, h);
      if (!lens) stroke(x, [[cx - 4, cy], [cx + 4, cy]], MARK), stroke(x, [[cx, cy - 4], [cx, cy + 4]], MARK);
      if (info.q && show) { // number the islands in the order the point visits them, and draw the first one again, larger, in the middle
        const mid = isle.map(I => [I[0] / I[2], I[1] / I[2]]); x.globalAlpha = show; if (info.q <= 19) mid.forEach((m, i) => { const d = Math.hypot(...m), [a, b] = at(m), o = info.q > 9 ? 16 : 20; text(x, i + 1, a - m[0] / d * o, b - m[1] / d * o, i ? FAINT : BLUE, 'center', 13); });
        if (lens) { const e = Math.min(w, h) * .2, z = e * .86 / isle[0][3]; for (let i = 0; i < pts.length; i += 9) dot(x, cx + (pts[i][0] - mid[0][0]) * z, cy + (pts[i][1] - mid[0][1]) * z, 1.1, BLUE); text(x, L('island 1, larger', '1 号岛，放大'), cx + e * .32, cy, BLUE, 'left', 13); }
        x.globalAlpha = 1; }
      if (S.n < MAX) { dot(x, ...at(M.zeta(F, orb.s, orb.q)), 3.5, INK); more = true; } return more;
    });
    const draw = () => {
      const [x, w, h] = pen(g); if (!w || !info) return; const l = 44, b = 24, X = r => l + r / .155 * (w - l - 10), Y = t => h - b - (t - T0) / (T1 - T0) * (h - b - 14); H = { un: px => (px - l) / (w - l - 10) * .155 };
      for (const [t, name] of [[.115, '0.115'], [1 / 9, '1/9'], [2 / 19, '2/19']]) { stroke(x, [[l, Y(t)], [w, Y(t)]], LINE); text(x, name, l - 8, Y(t), FAINT, 'right'); }
      text(x, L('centre', '中心'), l, h - 8); text(x, L('further out', '越往外'), w, h - 8, FAINT, 'right');
      if (curve.length) { const low = curve.filter(p => p.guess > T0 + .0003); stroke(x, low.map(p => [X(p.r), Y(p.guess)]), FAINT, 1.25, [4, 4]); if (curve.length > 150) text(x, L('from 81/35', '81/35 估计'), X(low.at(-1).r) - 12, Y(low.at(-1).guess) - 4, FAINT, 'right');
        stroke(x, curve.map(p => [X(p.r), Y(p.turn)]), INK, 1.75); for (const t of [1 / 9, 2 / 19]) { const flat = curve.filter(p => Math.abs(p.turn - t) < 3e-6); if (flat.length > 1) stroke(x, [[X(flat[0].r), Y(t)], [X(flat.at(-1).r), Y(t)]], BLUE, 5); } }
      knob.put(X(S.r), Y(info.turn)); g.setAttribute('aria-label', L(`Turning number against starting distance. It falls from 0.1150 to about 0.1024, with flat steps at 1/9 and 2/19. Now ${info.turn.toFixed(4)}.`, `转动数随起始距离的变化：从 0.1150 降到约 0.1024，在 1/9 和 2/19 处各有一段平台。现在是 ${info.turn.toFixed(4)}。`)); };
    const halt = () => { stop(); clearInterval(run); }, knob = grip($('.graph', f), L('Starting distance', '起始距离'), px => { halt(); pick(H.un(px)); }, (x, y) => { halt(); pick(S.r + (x || y) * .0005); });
    g.addEventListener('click', e => { halt(); pick(H.un(e.clientX - g.getBoundingClientRect().left)); }); new ResizeObserver(() => draw()).observe(g); pick(.06);
    window.inTurns([...Array.from({ length: 141 }, (_, i) => LO + i * .001), ...Array.from({ length: 16 }, (_, i) => .08225 + i * .00025), ...Array.from({ length: 6 }, (_, i) => .13325 + i * .00025)].sort((a, b) => a - b), r => { const t = M.turning(r, 1, A, D, Math.abs(r - .0845) < .004 || Math.abs(r - .134) < .002 ? 6000 : 1600); if (t) curve.push({ r, turn: t.turn, guess: M.predicted(t.size) }); if (curve.length % 24 === 0) draw(); }).then(draw);
    const stop = once(c, () => { if (still.matches) return pick(.0845); run = setInterval(() => { if (S.n < 1300) return; clearInterval(run); pick(.0845); }, 200); }); f.go = o => { halt(); pick(o.r); };
  }

  // ================================================================ 7. a third lamp
  function third(f) {
    const two = shapes(), thin = two.map(P => P.filter((_, i) => i % 12 === 0)), cams = M.LAMPS.map(p => M.aim(p, two)), films = cams.map(c => two.map(P => M.film(P, c, N))), MID = [.5, .56], WIN = [-.1, -.09, 1.2, 1.12];
    const S = { at: [.5, .2], to: null, map: false }; let field3 = null, cam, pair, off;
    const c = layout(f, 'tall', L('The egg and the drop in the same place, with lamps 1 and 2 below them and a third lamp that can be moved.', '蛋形和水滴形叠在一起，下面是灯 1 和灯 2，还有一盏可以移动的灯 3。'), `${charts(3)}${SAY}<div class="q-bar"><button type="button" class="q-btn" data-do="map" aria-pressed="false">${L('Try every place at once', '一次试遍所有位置')}</button></div>`,
      more(L('What is proved and what is only shown', '哪些有证明，哪些只是展示'), `<p>${L('For flat shapes, three lamps that are not in a line always settle it: that is Volčič’s theorem. When lamp 3 stands on the dashed line through the other two, no theorem is claimed here. The figure only shows that it tells this one pair apart.', '对平面形状，三盏不在一条直线上的灯一定能定出形状，这是沃尔契奇的定理。灯 3 站在穿过另外两盏灯的虚线上时，这里不引用任何定理，图里只是看到它能分清这一对。')}</p>${table([L('lamp 3 stands', '灯 3 的位置'), L('X-ray 3 differs by', 'X 光片 3 相差')], [[L('halfway between lamps 1 and 2', '灯 1 和灯 2 正中间'), '42%'], [L('beside lamp 1, at (0.06, 0.03)', '灯 1 旁边，(0.06, 0.03)'), '4.5%'], [L('closer still, at (0.02, 0.01)', '再近一些，(0.02, 0.01)'), '1.4%'], [L('above both shapes', '两个形状的上方'), '32%']])}`));
    const R = plane(c, WIN), mapB = $('[data-do="map"]', f), read = q => { const a = M.aim(q, thin); return [a, thin.map(P => M.film(P, a, N))]; };
    // A lamp has to stay in the picture and clear of the shapes.
    const legal = q => { q = [clamp(q[0], -.07, 1.07), clamp(q[1], -.06, 1)]; const d = [q[0] - MID[0], q[1] - MID[1]], n = Math.hypot(...d) || 1; for (let i = 0; i < 40 && M.aim(q, thin).wide > 1.7; i++) q = [q[0] + d[0] / n * .02, q[1] + (n < .02 ? -1 : d[1] / n) * .02]; return q; };
    const set = q => { S.at = legal(q); [cam, pair] = read(S.at); off = M.mismatch(...pair); words(); wake(); };
    const words = () => say(f, S.map ? L('Each dot is a place for lamp 3. The bigger the dot, the more its X-ray differs. It falls to nothing only at lamps 1 and 2.', '每个点是灯 3 的一个位置，点越大，X 光片差得越多。只有正好在灯 1 和灯 2 那里，差别才降到零。') : off > .15 ? L(`Lamps 1 and 2 see no difference. Lamp 3 does: ${pct(off)}. Drag it around.`, `灯 1 和灯 2 看不出差别。灯 3 看得出来：${pct(off)}。拖着它到处走走。`) : off > .003 ? L(`From here lamp 3 learns much less: ${pct(off)}.`, `从这里看，灯 3 看出来的少多了：${pct(off)}。`) : L('Right on top of another lamp, lamp 3 learns nothing new.', '和另一盏灯重合时，灯 3 什么新东西也看不到。'));
    const survey = () => { if (field3) return; field3 = []; window.inTurns(Array.from({ length: 21 }, (_, i) => -.06 + i * .053), y => { for (let x = -.07; x <= 1.071; x += .0518) { const a = M.aim([x, y], thin); if (a.wide <= 1.7) field3.push([x, y, M.mismatch(...thin.map(P => M.film(P, a, 60)))]); } wake(); }); };
    const wake = motor(c, dt => {
      let more = false; if (S.to) { // lamp 3 walks round the shapes, never through them
        const to = S.to, arm = q => [Math.hypot(q[0] - MID[0], q[1] - MID[1]), Math.atan2(q[1] - MID[1], q[0] - MID[0])], [r0, t0] = arm(S.at), [r1, t1] = arm(to), m = Math.min(1, dt * 8), turn = Math.atan2(Math.sin(t1 - t0), Math.cos(t1 - t0)), t = t0 + turn * m, r = r0 + (r1 - r0) * m, end = still.matches || Math.hypot(to[0] - S.at[0], to[1] - S.at[1]) < .004;
        if (end) S.to = null; set(end ? to : [MID[0] + r * Math.cos(t), MID[1] + r * Math.sin(t)]); more = !end; }
      const x = R.start(); if (!x) return false; R.ground(x); if (S.map && field3) for (const [px, py, v] of field3) dot(x, ...R.at(px, py), .3 + v * 8 * R.S.k / 380, MARK);
      if (!S.map) for (const u of [-1, 1]) R.ray(x, cam, u); R.both(x, ...two); [...cams, cam].forEach((k, i) => { if (P.at[i] != null) R.chord(x, k, P.at[i], i < 2 ? films[i] : pair, COL); }); R.lamps(x); const [a, b] = R.at(...S.at); text(x, L('lamp 3', '灯 3'), a + (S.at[0] > .85 ? -14 : 14), b, INK, S.at[0] > .85 ? 'right' : 'left', 13); hand.put(a, b);
      P.draw([...films, pair], { tops: [0, 0, .42] }); return more;
    });
    const P = plots(f, NAMES, () => wake()), hand = grip(c.parentNode, L('Move lamp 3', '移动灯 3'), (x, y) => { stop(); S.to = null; set(R.back(x, y)); }, (x, y) => { stop(); S.to = null; set([S.at[0] + x * .02, S.at[1] + y * .02]); });
    const map = on => { S.map = on; mapB.setAttribute('aria-pressed', String(on)); if (on) survey(); words(); wake(); }; mapB.onclick = () => { stop(); map(!S.map); };
    c.addEventListener('click', e => { stop(); const r = c.getBoundingClientRect(); S.to = legal(R.back(e.clientX - r.left, e.clientY - r.top)); wake(); });
    set(S.at); const stop = () => 0; f.go = g => { map(!!g.map); if (g.at) { S.to = legal(g.at); wake(); } };
  }

  // ---------------------------------------------------------------- wiring
  const MAKE = { 'xr-crate': crate, 'xr-parallel': parallel, 'xr-slide': slides, 'xr-bounce': bounce, 'xr-landing': landing, 'xr-rhythm': rhythm, 'xr-third': third }, made = {};
  // The slower sums first, each in a turn of its own, so that no figure holds up the page when it arrives.
  const ring = () => ringAt(.12), ready = { 'xr-crate': [ring], 'xr-landing': [ring, aims], 'xr-third': [ring] };
  const build = id => made[id] || (made[id] = (ready[id] || []).reduce((p, fn) => p.then(() => window.inTurn(fn)), Promise.resolve()).then(() => window.inTurn(() => MAKE[id](document.getElementById(id)))).then(() => document.getElementById(id).classList.add('ready')).catch(e => { console.error(e); window.figureFailed && window.figureFailed(document.getElementById(id)); }));
  for (const id in MAKE) { const f = document.getElementById(id); if (f) window.whenNear(f, () => build(id)); }
  document.addEventListener('click', e => { const a = e.target.closest('a.act[href^="#xr-"]'); if (!a) return; e.preventDefault(); const id = a.getAttribute('href').slice(1), f = document.getElementById(id); f.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); build(id).then(() => f.go && f.go(JSON.parse(a.dataset.go || '{}'))); });
})();
