// The figures of "A handwriting reader that has never seen handwriting". The readers, the code that invents messy
// handwriting and the steps shown in the figures all run in engine.wasm, built from _tools/handwriting/open.c.
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const pad = $('hz-pad');
  if (!pad) return;
  const base = pad.dataset.src, zh = window.zhT || String;
  const ONE = '#0155bf', TWO = '#c2500a', INK = '#282828', SOFT = '#5f5c59', LINE = '#dedcd8', HAIR = '#eeece9', GUIDE = '#c9c6c1';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const glyph = (tag, cls, c) => { const e = el(tag, cls, c); e.lang = 'zh'; e.dataset.noZh = ''; return e; };
  const get = (name, as) => fetch(base + name).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r[as](); });

  // ---- The engine ---------------------------------------------------------
  let eng = null, info = null, chars = [], place = new Map(), loaded = 0, lost = false;
  const mem = () => eng.memory.buffer;

  // Hand strokes (lists of [x, y] in 0..1) to the engine. Returns the number of rows, or 0 when there is nothing to read.
  function give(list) {
    const n = list.reduce((a, s) => a + s.length + 1, 0);
    if (!list.length || n > 4000) return 0;
    const P = new Int16Array(mem(), eng.points_at(), 2 * n);
    let k = 0;
    for (const s of list) {
      for (const [x, y] of s) { P[k++] = Math.round(x * 2000); P[k++] = Math.round(y * 2000); }
      P[k++] = -9999; P[k++] = -9999;
    }
    return n;
  }
  function take(rows) {
    const o = new Float32Array(mem(), eng.out_at(), 2 * rows), out = [];
    let s = [];
    for (let i = 0; i < rows; i++) {
      if (o[2 * i] < -9000) { if (s.length) out.push(s); s = []; } else s.push([o[2 * i], o[2 * i + 1]]);
    }
    return out;
  }
  // Ten guesses from each reader that has loaded: rules, path, picture, and all of them together.
  function read(list) {
    const n = give(list);
    if (!n) return null;
    const m = eng.read(n, info.rules, info.picture), top = a => [...new Int32Array(mem(), eng.best_at(a), 20)];
    const s = new Float32Array(mem(), eng.score_at(3), 20);
    // In close calls, lean a little towards the character people write more often.
    const all = top(3).map((c, i) => [s[i] + info.lean * info.common[c], c]).sort((a, b) => b[0] - a[0]).map(q => q[1]);
    return { each: [0, 1, 2].map(a => a < m ? top(a) : null), all };
  }

  // ---- Drawing ------------------------------------------------------------
  function surface(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(3, window.devicePixelRatio || 1);
    if (!w || !h) return null;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    const g = canvas.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineCap = g.lineJoin = 'round';
    return { g, w, h };
  }
  function line(g, s, x, y, size, width, color) {
    g.strokeStyle = color; g.lineWidth = width; g.beginPath();
    s.forEach(([u, v], i) => i ? g.lineTo(x + u * size, y + v * size) : g.moveTo(x + u * size, y + v * size));
    if (s.length === 1) g.lineTo(x + s[0][0] * size + .1, y + s[0][1] * size);
    g.stroke();
  }
  function practiceGrid(g, x, y, size) {
    g.strokeStyle = HAIR; g.lineWidth = 1; g.beginPath();
    g.moveTo(x, y + size / 2); g.lineTo(x + size, y + size / 2); g.moveTo(x + size / 2, y); g.lineTo(x + size / 2, y + size); g.stroke();
  }
  // Redraw a canvas when its size changes.
  const onSize = (canvas, fn) => { const o = new ResizeObserver(fn); o.observe(canvas); return o; };
  function choices(box, items, label, choose) {
    const nodes = items.map((c, i) => { const b = label(c); b.onclick = () => select(i, true); box.append(b); return b; });
    function select(i, byHand) { nodes.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); if (i >= 0) choose(items[i], byHand); }
    return select;
  }
  const charButton = c => glyph('button', 'hz-char', c);

  // ---- Figure 1: the pad --------------------------------------------------
  const DEMO = '我';
  let neat = {}, strokes = [], live = null, demo = true, guide = null, shown = 0, timer = 0;
  const listeners = [];
  function mountPad() {
    const body = pad.querySelector('.hz-body');
    body.innerHTML = `
      <div class="hz-answer"><button class="hz-big" lang="zh" data-no-zh hidden></button><p class="q-say" aria-live="polite"></p></div>
      <div class="hz-paper">
        <canvas tabindex="0" role="application" aria-label="Writing square. Draw one Chinese character. With a keyboard, arrow keys move the pen, Space lowers or lifts it, and Backspace undoes a stroke."></canvas>
        <div class="q-bar"><button class="q-btn">Undo</button><button class="q-btn">Clear</button></div>
      </div>
      <div class="hz-side">
        <div class="hz-readers"></div>
        <div class="hz-picks" role="group" aria-label="Other guesses"></div>
        <div class="hz-line"><output class="hz-text" lang="zh" data-no-zh aria-label="What you have picked"></output><button class="q-btn" hidden>Copy</button></div>
      </div>
      <div class="hz-trace"><span class="q-label">New to Chinese? Trace one.</span><div role="group" aria-label="Characters to trace"></div></div>`;
    const canvas = body.querySelector('canvas'), big = body.querySelector('.hz-big'), say = body.querySelector('.q-say');
    const [undo, clear, copy] = body.querySelectorAll('.q-btn'), text = body.querySelector('.hz-text'), picks = body.querySelector('.hz-picks');
    const rows = ['Rules', 'Pen path', 'Picture'].map(name => {
      const row = el('div', 'hz-row'); row.append(el('span', 'q-label', name), glyph('b', '', ''), glyph('span', 'hz-next', ''));
      body.querySelector('.hz-readers').append(row); return row;
    });
    let pen = null, frame = 0;

    function paint() {
      const s = surface(canvas); if (!s) return;
      const { g, w } = s;
      practiceGrid(g, 0, 0, w);
      if (guide) neat[guide].forEach((q, i) => {
        const part = Math.min(1, Math.max(0, shown - i)), n = Math.max(1, Math.ceil(q.length * part));
        line(g, q, 0, 0, w, w * .045, HAIR);
        if (part > 0) line(g, q.slice(0, n), 0, 0, w, w * .045, GUIDE);
      });
      for (const q of strokes) line(g, q, 0, 0, w, Math.max(3, w * .018), demo ? SOFT : INK);
      if (pen) { g.beginPath(); g.arc(pen.x * w, pen.y * w, 5, 0, 7); g.fillStyle = pen.down ? ONE : '#fff'; g.strokeStyle = ONE; g.lineWidth = 2; g.fill(); g.stroke(); }
    }
    function show() {
      undo.disabled = clear.disabled = !strokes.length;
      if (!eng) return;
      const r = read(strokes), name = i => chars[i];
      big.hidden = !r; big.textContent = r ? name(r.all[0]) : '';
      big.setAttribute('aria-label', r ? zh('Best guess') + ' ' + name(r.all[0]) : '');
      say.textContent = !r ? (guide ? 'Trace the grey strokes, in any order.' : 'Draw a character.')
        : demo ? 'This one is an example. Draw over it.'
        : guide && name(r.all[0]) === guide ? 'Right. Now try it from memory, or faster.'
        : guide ? 'It doesn’t see ' + guide + ' yet.'
        : 'Tap the right character to keep it.';
      rows.forEach((row, a) => {
        const top = r && r.each[a];
        row.children[1].textContent = top ? name(top[0]) : '';
        row.children[2].textContent = top ? top.slice(1, 5).map(name).join(' ') : a >= loaded ? zh(lost ? 'didn’t load' : 'loading') : '';
        row.classList.toggle('hz-odd', !!top && top[0] !== r.all[0]);
      });
      picks.replaceChildren(...(r ? r.all.slice(1, 9) : []).map(i => { const b = charButton(name(i)); b.onclick = () => keep(name(i)); return b; }));
      for (const f of listeners) f();
    }
    function later() { clearTimeout(timer); timer = setTimeout(show, 0); }
    function keep(c) { text.textContent += c; copy.hidden = false; strokes = []; demo = false; setGuide(null); paint(); show(); }
    big.onclick = () => keep(big.textContent);
    copy.onclick = () => navigator.clipboard.writeText(text.textContent).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Not copied'; })
      .then(() => setTimeout(() => { copy.textContent = 'Copy'; text.textContent = ''; copy.hidden = true; }, 1200));

    // A faint model character to trace, drawn once in stroke order.
    function setGuide(c) {
      cancelAnimationFrame(frame); guide = c; if (!c) { pickTrace(-1); return; }
      const n = neat[c].length;
      if (still.matches) { shown = n; return; }
      const t0 = performance.now();
      const step = t => { shown = (t - t0) / 260; paint(); if (shown < n) frame = requestAnimationFrame(step); };
      shown = 0; frame = requestAnimationFrame(step);
    }
    const pickTrace = choices(body.querySelector('.hz-trace div'), info.trace, charButton, c => { strokes = []; demo = false; setGuide(c); paint(); show(); });

    const at = e => { const r = canvas.getBoundingClientRect(), f = v => Math.min(1.05, Math.max(-.05, v)); return [f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)]; };
    const begin = () => { if (demo) { strokes = []; demo = false; } };
    canvas.addEventListener('pointerdown', e => {
      if (live || e.button) return;
      e.preventDefault(); canvas.focus({ preventScroll: true }); begin(); pen = null;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      live = { id: e.pointerId, s: [at(e)] }; strokes.push(live.s); clearTimeout(timer); paint();
    });
    canvas.addEventListener('pointermove', e => {
      if (!live || live.id !== e.pointerId) return;
      const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const q of all.length ? all : [e]) { const p = at(q), l = live.s[live.s.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .004) live.s.push(p); }
      paint();
    });
    const lift = e => { if (!live || live.id !== e.pointerId) return; live = null; paint(); later(); };
    canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('lostpointercapture', lift);

    canvas.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], big = e.shiftKey ? .08 : .03;
      if (d) {
        pen = pen || { x: .5, y: .5, down: null };
        pen.x = Math.min(1, Math.max(0, pen.x + d[0] * big)); pen.y = Math.min(1, Math.max(0, pen.y + d[1] * big));
        if (pen.down) { pen.down.push([pen.x, pen.y]); later(); }
      } else if (e.key === ' ') {
        pen = pen || { x: .5, y: .5, down: null };
        if (pen.down) pen.down = null; else { begin(); pen.down = [[pen.x, pen.y]]; strokes.push(pen.down); }
        later();
      } else if (e.key === 'Backspace') { if (pen) pen.down = null; undo.click(); } else return;
      e.preventDefault(); paint();
    });
    canvas.addEventListener('blur', () => { if (pen) { pen = null; paint(); } });
    undo.onclick = () => { demo = false; strokes = strokes.slice(0, -1); paint(); show(); };
    clear.onclick = () => { demo = false; strokes = []; paint(); show(); };

    strokes = neat[DEMO]; onSize(canvas, paint); paint(); show();
    return { paint, show, say,
      put(list) { strokes = list; demo = false; setGuide(null); paint(); show(); },
      trace(c) { pickTrace(info.trace.indexOf(c)); } };
  }

  // ---- Figure 2: two climbs -----------------------------------------------
  function mountClimb(fig, data) {
    const body = fig.querySelector('.hz-body');
    body.innerHTML = '<div class="hz-read" aria-live="polite"><div class="q-num"></div><div><b></b><p class="q-say"></p></div></div><div class="hz-plot"></div><div class="q-bar"><button class="q-btn">Back</button><button class="q-btn">Next</button><label class="hz-check"><input type="checkbox"> <span>Show ideas that were dropped</span></label></div>';
    const plot = body.querySelector('.hz-plot'), [prev, next] = body.querySelectorAll('button'), box = body.querySelector('input');
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, a, parent, text) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; parent.append(e); return e; };
    let now = 0, dots = [], wide = 0;
    const list = () => data.filter(d => box.checked || !d.drop);
    function draw() {
      const W = plot.clientWidth; if (!W) return; wide = W;
      const H = W < 560 ? 250 : 320, L = 42, R = 14, T = 18, B = 34, kept = list(), x = i => L + (i + .5) / kept.length * (W - L - R), y = v => T + (100 - v) / 100 * (H - T - B);
      plot.replaceChildren(); dots = [];
      const svg = make('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'First guesses right, round by round' }, plot);
      for (const v of [0, 25, 50, 75, 100]) { make('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: HAIR }, svg); make('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'hz-tick' }, svg, v + '%'); }
      const runs = [0, 1, 2];
      for (const r of runs) {
        const pts = kept.map((d, i) => ({ d, i })).filter(q => q.d.run === r && !q.d.drop);
        if (r !== 1) make('path', { d: pts.map((q, i) => (i ? 'L' : 'M') + x(q.i) + ' ' + y(q.d.score)).join(''), fill: 'none', stroke: ONE, 'stroke-width': 2 }, svg);
        const label = ['Pictures of writing', '', 'Pen strokes'][r], a = x(pts[0].i), b = x(pts[pts.length - 1].i);
        if (label) make('text', { x: (a + b) / 2, y: H - 8, 'text-anchor': 'middle', class: 'hz-tick' }, svg, zh(label));
      }
      const fall = kept.findIndex(d => d.run === 1);
      make('line', { x1: x(fall), x2: x(fall), y1: y(kept[fall - 1].score), y2: y(kept[fall].score), stroke: TWO, 'stroke-width': 2, 'stroke-dasharray': '3 4' }, svg);
      make('text', { x: x(fall), y: y(kept[fall].score) + 22, 'text-anchor': 'middle', class: 'hz-note' }, svg, zh('the real test'));
      kept.forEach((d, i) => {
        const g = make('g', { class: 'hz-dot', role: 'button', tabindex: -1, 'aria-label': zh(d.title) + ' ' + d.score + '%' }, svg);
        make('rect', { x: x(i) - Math.max(9, (W - L - R) / kept.length / 2), y: T, width: Math.max(18, (W - L - R) / kept.length), height: H - T - B, fill: 'transparent' }, g);
        make('circle', { cx: x(i), cy: y(d.score), r: d.drop ? 3.5 : 4.5, fill: d.drop ? '#fff' : d.run === 1 ? TWO : ONE, stroke: d.drop ? '#8d8a86' : '#fff', 'stroke-width': 1.5 }, g);
        g.onclick = () => pick(i); dots.push(g);
      });
      pick(Math.min(now, kept.length - 1));
    }
    function pick(i) {
      const kept = list(), d = kept[i]; now = i;
      dots.forEach((g, j) => { g.classList.toggle('hz-on', i === j); g.lastChild.setAttribute('r', i === j ? 7.5 : kept[j].drop ? 3.5 : 4.5); });
      const num = body.querySelector('.q-num'); num.textContent = d.score.toFixed(1) + '%'; num.style.color = d.drop ? SOFT : d.run === 1 ? TWO : ONE;
      body.querySelector('b').textContent = d.title; body.querySelector('.q-say').textContent = d.text;
      prev.disabled = !i; next.disabled = i === kept.length - 1;
    }
    prev.onclick = () => pick(now - 1); next.onclick = () => pick(now + 1);
    box.onchange = () => { const d = list()[now] || data[0]; draw(); pick(Math.max(0, list().indexOf(d))); };
    plot.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const g = e.target.closest('.hz-dot'), i = dots.indexOf(g); if (i >= 0 && i !== now) pick(i); });
    new ResizeObserver(() => { if (plot.clientWidth !== wide) draw(); }).observe(plot);
    draw();
    return { go(title) { const d = data.find(q => q.id === title); if (d.drop && !box.checked) { box.checked = true; draw(); } pick(list().indexOf(d)); } };
  }

  // ---- Figure 3: how the rules choose -------------------------------------
  function mountWhy(fig, samples, pen) {
    const body = fig.querySelector('.hz-body');
    body.innerHTML = `
      <div class="hz-from"><div role="group" aria-label="Choose a drawing"></div></div>
      <div class="hz-two">
        <div><p class="q-label">Cleaned up</p><canvas class="hz-sq" role="img"></canvas></div>
        <div><p class="q-label">Measured</p><canvas class="hz-sq hz-rose" role="img" aria-label="Eight small maps, one for each direction the pen moved"></canvas></div>
      </div>
      <p class="q-say" aria-live="polite"></p>
      <div class="hz-rivals"><span class="q-label">Compare with</span><div role="group" aria-label="Choose a runner-up"></div></div>`;
    const [left, rose] = body.querySelectorAll('canvas'), say = body.querySelector('.q-say'), rivals = body.querySelector('.hz-rivals div');
    let mine = false, list = neat[samples[0]], win = 0, rival = 0, pieces = [], clean = [], grid = null;
    const source = body.querySelector('.hz-from div');
    const own = el('button', 'q-btn', 'Your drawing');
    const pickSample = choices(source, samples, charButton, c => { mine = false; own.setAttribute('aria-pressed', false); list = neat[c]; measure(); });
    source.prepend(own);
    own.onclick = () => { if (!strokes.length) return; mine = true; pickSample(-1); own.setAttribute('aria-pressed', true); list = strokes; measure(); };
    function measure(keepRival) {
      let n = give(list); if (!n) return;
      const r = read(list); if (!r) return;
      const top = r.each[0]; win = top[0];
      if (!keepRival) rival = top[1];
      n = give(list); clean = take(eng.step(n, 2));
      n = give(list); grid = new Float32Array(mem(), eng.dirs(n), 512).slice();
      n = give(list); const m = eng.why(n, win, rival), a = eng.why_at(), I = new Int32Array(mem(), a, 4 * m), F = new Float32Array(mem(), a, 4 * m);
      pieces = []; for (let i = 0; i < m; i++) pieces.push({ s: I[4 * i], a: I[4 * i + 1], b: I[4 * i + 2], lead: F[4 * i + 3] });
      const names = top.slice(1, 7); if (!names.includes(rival)) names[5] = rival;
      rivals.replaceChildren(...names.map(i => { const b = charButton(chars[i]); b.setAttribute('aria-pressed', i === rival); b.onclick = () => { rival = i; measure(true); rivals.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }; return b; }));
      const strong = pieces.length ? Math.max(...pieces.map(p => p.lead)) : 0;
      say.textContent = strong > 0 ? `The bluest lines made the rules say ${chars[win]} and not ${chars[rival]}.` + (pieces.some(p => p.lead < -.06 * strong) ? ` Orange lines spoke for ${chars[rival]}.` : '') : `The rules say ${chars[win]}.`;
      left.setAttribute('aria-label', say.textContent);
      paint();
    }
    // The cleaned-up drawing keeps the point order of the original, so a piece can be found again by how far along its stroke it is.
    function paint() {
      let s = surface(left);
      if (s) {
        const { g, w } = s, top = Math.max(1e-6, ...pieces.map(p => Math.abs(p.lead)));
        practiceGrid(g, 0, 0, w);
        for (const q of clean) line(g, q, 0, 0, w, w * .012, '#a5a29e');
        for (const p of [...pieces].sort((a, b) => Math.abs(a.lead) - Math.abs(b.lead))) {
          const q = clean[p.s], n = (list[p.s] || []).length - 1; if (!q || n < 1) continue;
          const f = Math.abs(p.lead) / top, part = along(list[p.s], q, p.a, p.b);
          if (f > .06) line(g, part, 0, 0, w, w * (.012 + .03 * f), mix(p.lead > 0 ? [1, 85, 191] : [194, 80, 10], .25 + .75 * f));
        }
      }
      s = surface(rose);
      if (s && grid) {
        const { g, w } = s, cell = w / 3, pad = cell * .07, most = Math.max(...grid), spots = [[2, 1], [2, 2], [1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0]];
        spots.forEach(([cx, cy], d) => {
          const x0 = cx * cell + pad, y0 = cy * cell + pad, u = (cell - 2 * pad) / 8;
          g.fillStyle = '#f7f6f4'; g.fillRect(x0, y0, u * 8, u * 8);
          for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = Math.sqrt(grid[d * 64 + j * 8 + i] / most); if (v > .04) { g.fillStyle = `rgba(1,85,191,${v.toFixed(3)})`; g.fillRect(x0 + i * u, y0 + j * u, u + .3, u + .3); } }
        });
        const c = w / 2, r = cell * .36;
        g.strokeStyle = g.fillStyle = SOFT; g.lineWidth = 1.5;
        for (let d = 0; d < 8; d++) { const a = d * Math.PI / 4, x = c + Math.cos(a) * r, y = c + Math.sin(a) * r; g.beginPath(); g.moveTo(c + Math.cos(a) * r * .35, c + Math.sin(a) * r * .35); g.lineTo(x, y); g.stroke(); g.beginPath(); g.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.lineTo(x + Math.cos(a + 2.3) * 5, y + Math.sin(a + 2.3) * 5); g.lineTo(x + Math.cos(a - 2.3) * 5, y + Math.sin(a - 2.3) * 5); g.fill(); }
      }
    }
    const mix = (c, f) => `rgb(${c.map(v => Math.round(255 + (v - 255) * f)).join(',')})`;
    const far = q => { const d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); return d; };
    function along(from, to, a, b) {
      if (from.length === to.length) return to.slice(a, b + 1);
      const d = far(from), e = far(to), T = d[d.length - 1] || 1, U = e[e.length - 1] || 1, lo = d[Math.min(a, d.length - 1)] / T * U, hi = d[Math.min(b, d.length - 1)] / T * U;
      const part = to.filter((_, i) => e[i] >= lo - 1e-6 && e[i] <= hi + 1e-6); return part.length ? part : to.slice(0, 1);
    }
    listeners.push(() => { own.disabled = !strokes.length || demo; if (mine && strokes.length) { list = strokes; measure(); } });
    own.disabled = demo || !strokes.length;
    onSize(left, paint); onSize(rose, paint); pickSample(0);
    return { go(d) {
      const i = samples.indexOf(d.char); if (i >= 0) pickSample(i);
      if (d.rival && place.has(d.rival)) { rival = place.get(d.rival); measure(true); }
    } };
  }

  // ---- Figure 4: twelve invented hands ------------------------------------
  function mountHands(fig, samples, pen) {
    const body = fig.querySelector('.hz-body');
    body.innerHTML = `
      <div class="hz-from"><div role="group" aria-label="Choose a character"></div></div>
      <div class="hz-grid"></div>
      <p class="q-say" aria-live="polite"></p>
      <div class="q-bar"><label class="q-slide"><span>Mess</span><input type="range" min="0" max="2.4" step="0.1" value="0.6"><b></b></label><button class="q-btn">Twelve more</button></div>`;
    const box = body.querySelector('.hz-grid'), slide = body.querySelector('input'), out = body.querySelector('b'), say = body.querySelector('.q-say');
    const cells = Array.from({ length: 12 }, () => { const b = el('button', 'hz-cell'), c = el('canvas'), t = glyph('span', '', ''); b.append(c, t); box.append(b); return { b, c, t, s: [] }; });
    let who = samples[0], seed = 1, run = 0;
    const draw = q => { const s = surface(q.c); if (s) for (const l of q.s) line(s.g, l, s.w * .08, s.h * .08, s.w * .84, Math.max(1.6, s.w * .02), INK); };
    function go() {
      const mess = +slide.value, mineRun = ++run; out.textContent = mess.toFixed(1); let right = 0, i = 0;
      slide.setAttribute('aria-valuetext', mess.toFixed(1));
      cells.forEach((q, j) => { const n = give(neat[who]); q.s = take(eng.mess(n, mess, mess > 0 ? .8 : 0, .7, seed * 1009 + j * 37 + 1)); draw(q); });
      // Read a few at a time so the slider stays quick.
      const step = () => {
        if (mineRun !== run) return;
        for (const end = Math.min(12, i + 3); i < end; i++) {
          const q = cells[i], r = read(q.s), c = r ? chars[r.all[0]] : ''; right += c === who;
          q.t.textContent = c; q.b.classList.toggle('hz-miss', c !== who); q.b.setAttribute('aria-label', zh('Read as') + ' ' + c);
        }
        if (i < 12) setTimeout(step, 0); else say.textContent = `${right} of 12 read as ${who}.`;
      };
      setTimeout(step, 0);
    }
    const pick = choices(body.querySelector('.hz-from div'), samples, charButton, c => { who = c; go(); });
    cells.forEach(q => { q.b.onclick = () => { pen.put(q.s.map(s => s.map(p => [p[0] * .8 + .1, p[1] * .8 + .1]))); pad.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' }); }; });
    let wait = 0; slide.oninput = () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(go); };
    body.querySelector('.q-bar .q-btn').onclick = () => { seed++; go(); };
    onSize(box, () => cells.forEach(draw)); pick(0);
    return { go(d) { if (d.mess !== undefined) slide.value = d.mess; const i = samples.indexOf(d.char); if (i >= 0) pick(i); else go(); } };
  }

  // ---- Figure 5: where the readers part ways ------------------------------
  function mountAgree(fig, data) {
    const body = fig.querySelector('.hz-body');
    body.innerHTML = '<div class="q-tabs" role="group" aria-label="Which drawings"></div><canvas class="hz-dots" role="img"></canvas><div class="hz-keys"></div>';
    const canvas = body.querySelector('canvas'), keys = body.querySelector('.hz-keys');
    const names = ['Both right', 'Only the networks', 'Only the rules', 'Neither'], colors = ['#cfdff3', ONE, TWO, '#8d8a86'];
    const key = names.map((n, i) => { const k = el('div'); k.style.setProperty('--c', colors[i]); k.append(el('b', '', ''), el('span', '', n)); keys.append(k); return k.firstChild; });
    let now = data[0], from = null, frame = 0;
    const part = d => { const n = d.counts.reduce((a, b) => a + b); return d.counts.map(v => v / n * 100); };
    function paint(p) {
      const s = surface(canvas); if (!s) return;
      const { g, w, h } = s, cols = w < 560 ? 40 : 80, rows = 2000 / cols, u = w / cols, v = h / rows, r = Math.min(u, v) * .38;
      let c = 0, left = p[0] * 20;
      for (let i = 0; i < 2000; i++) {                       // fill column by column, so that each group is one block
        while (i >= left - .5 && c < 3) left += p[++c] * 20;
        g.fillStyle = colors[c]; g.beginPath(); g.arc((Math.floor(i / rows) + .5) * u, (i % rows + .5) * v, r, 0, 7); g.fill();
      }
    }
    const select = choices(body.querySelector('.q-tabs'), data, d => el('button', '', d.name), d => {
      const a = from || part(d), b = part(d); now = d; cancelAnimationFrame(frame);
      key.forEach((k, i) => { k.textContent = b[i].toFixed(1) + '%'; });
      canvas.setAttribute('aria-label', names.map((n, i) => zh(n) + ' ' + b[i].toFixed(1) + '%').join(', '));
      if (still.matches) { from = b; paint(b); return; }
      const t0 = performance.now();
      const step = t => { const f = Math.min(1, (t - t0) / 450), e = f * f * (3 - 2 * f); from = a.map((v, i) => v + (b[i] - v) * e); paint(from); if (f < 1) frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    });
    onSize(canvas, () => paint(from || part(now))); select(0);
    return { go(d) { select(d.tab); } };
  }

  // ---- Figure 6: the same test for everyone -------------------------------
  function mountLadder(fig, data) {
    const body = fig.querySelector('.hz-body');
    body.innerHTML = '<div class="q-tabs" role="group" aria-label="Which characters"></div><div class="hz-rows"></div>';
    const rows = body.querySelector('.hz-rows');
    const select = choices(body.querySelector('.q-tabs'), data.sets, s => el('button', '', s), (_, byHand) => {
      const k = data.sets.indexOf(_), list = [...data.rows].sort((a, b) => b.scores[k] - a.scores[k]);
      if (rows.children.length !== list.length) rows.replaceChildren(...list.map(() => { const r = el('div', 'hz-bar'); r.append(el('span', ''), el('i', ''), el('b', '')); return r; }));
      list.forEach((d, i) => { const r = rows.children[i]; r.className = 'hz-bar hz-' + d.kind; r.children[0].textContent = d.name; r.children[1].style.setProperty('--v', d.scores[k] + '%'); r.children[2].textContent = d.scores[k].toFixed(1) + '%'; });
    });
    select(0);
  }

  // ---- Start --------------------------------------------------------------
  async function start() {
    const plain = Promise.all([get('climb.json', 'json'), get('scores.json', 'json')]);
    plain.then(([climb, scores]) => {
      figures['hz-climb'] = mountClimb($('hz-climb'), climb); figures['hz-agree'] = mountAgree($('hz-agree'), scores.agree); mountLadder($('hz-ladder'), scores.ladder);
      for (const id of ['hz-climb', 'hz-agree', 'hz-ladder']) $(id).classList.add('ready');
    }).catch(e => { console.error(e); ['hz-climb', 'hz-agree', 'hz-ladder'].forEach(id => figureFailed($(id))); });

    const body = pad.querySelector('.hz-body'), wait = el('p', 'q-say hz-wait', 'Loading the first reader…'); body.append(wait);
    const [i, s, wasm] = await Promise.all([get('readers.json', 'json'), get('strokes.json', 'json'), window.hzPlain ? null : get('engine.wasm', 'arrayBuffer')]);
    info = i; chars = [...i.chars]; chars.forEach((c, k) => place.set(c, k)); info.common = [...i.common].map(c => (c.charCodeAt(0) - 48) / 10);
    for (const c in s) neat[c] = s[c].map(q => { const o = []; for (let k = 0; k < q.length; k += 2) o.push([q[k] / 1000, q[k + 1] / 1000]); return o; });
    const inst = window.hzPlain ? await window.hzPlain() : (await WebAssembly.instantiate(wasm, {})).instance.exports;
    if (inst._initialize) inst._initialize();
    const load = async name => {
      const b = new Uint8Array(await get(name, 'arrayBuffer'));
      new Uint8Array(inst.memory.buffer, inst.file_at(), b.length).set(b);
      if (inst.load() !== b.length) throw new Error('unreadable ' + name);
      loaded++;
    };
    await load('rules.bin'); eng = inst;
    const pen = mountPad(); pad.classList.add('ready');
    figures['hz-pad'] = { go(d) { pen.trace(d.char); } };
    // The two networks follow. Until they are here, and if they never come, the rules read alone.
    const rest = (async () => { for (const name of ['path.bin', 'picture.bin']) { while (live) await new Promise(r => setTimeout(r, 200)); await load(name); pen.show(); } })()
      .catch(e => { console.error(e); lost = true; pen.show(); pen.say.textContent = 'The networks didn’t load, so the rules are reading alone.'; });
    for (const [id, mount, samples] of [['hz-why', mountWhy, i.why], ['hz-hands', mountHands, i.hands]])
      whenNear($(id), () => (id === 'hz-hands' ? rest : Promise.resolve()).then(() => { figures[id] = mount($(id), samples, pen); $(id).classList.add('ready'); if (waiting[id]) figures[id].go(waiting[id]); }));
  }

  // Links in the text set a figure up: data-go holds what to show.
  const figures = {}, waiting = {}; // waiting: asked for before the figure was ready
  document.addEventListener('click', e => {
    const a = e.target.closest('a.act[data-go]'); if (!a) return;
    const id = a.getAttribute('href').slice(1), fig = figures[id], what = JSON.parse(a.dataset.go); if (fig) fig.go(what); else waiting[id] = what;
  });
  start().catch(e => { console.error(e); ['hz-pad', 'hz-why', 'hz-hands'].forEach(id => { const w = $(id).querySelector('.hz-wait'); if (w) w.remove(); figureFailed($(id)); }); });
})();
