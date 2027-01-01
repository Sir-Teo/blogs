/* The eight figures of "Reading my own Google export". SVG and canvas, no libraries. */
(function () {
  'use strict';
  const first = document.getElementById('goog-rows');
  if (!first) return;

  // ----------------------------------------------------------------- helpers
  const isZh = /^zh/.test(document.documentElement.lang), L = (en, zh) => isZh ? zh : en; // newer figures carry both languages; the others go through js/zh/google.js
  const zhDay = s => `${+s.slice(5, 7)}月${+s.slice(8, 10)}日`;
  // A link scrolls its figure under a resting mouse. That is not the reader pointing at something.
  let heldAt = null, lastAt = null;
  const settled = e => { const at = [e.clientX, e.clientY]; if (heldAt && Math.hypot(at[0] - heldAt[0], at[1] - heldAt[1]) < 3) return false; heldAt = null; return true; };
  addEventListener('pointermove', e => { lastAt = [e.clientX, e.clientY]; }, { capture: true, passive: true });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const num = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  const pct = (n, d = 0) => num(n * 100, d) + '%';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ms = s => Date.parse((s.length === 7 ? s + '-01' : s.slice(0, 10)) + 'T00:00:00Z');
  const fmtMonth = ym => { const [y, m] = ym.split('-').map(Number); return `${MON[m - 1]} ${y}`; };
  const fmtDate = (s, yr = true) => {
    const d = new Date(ms(s));
    return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}${yr ? ', ' + d.getUTCFullYear() : ''}`;
  };
  const hourLabel = h => h === 0 ? '12 am' : h < 12 ? h + ' am' : h === 12 ? 'noon' : (h - 12) + ' pm';
  const f = v => (Math.round(v * 10) / 10).toString();
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const trunc = (s, maxCols) => {
    let cols = 0, out = '';
    for (const ch of String(s)) {
      const cw = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1.85 : 1;
      if (cols + cw > maxCols) return out.trimEnd() + '…';
      out += ch;
      cols += cw;
    }
    return out;
  };
  const text = (x, y, s, cls = '', anchor = 'start') => `<text x="${f(x)}" y="${f(y)}" class="${cls}" text-anchor="${anchor}">${esc(s)}</text>`;
  const line = (x1, y1, x2, y2, cls = 'grid') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${cls}"/>`;
  const rect = (x, y, w, h, cls = '', extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" class="${cls}" ${extra}/>`;
  const circle = (x, y, r, cls = '', extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" class="${cls}" ${extra}/>`;
  const svg = (w, h, label, body) => `<svg class="goog-chart" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" role="img" aria-label="${esc(label)}">${body}</svg>`;
  const legend = items => `<div class="goog-legend">${items.map(([c, l]) => `<span class="${c}"><i aria-hidden="true"></i>${l}</span>`).join('')}</div>`;
  const hRand = i => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

  // Monotone cubic Hermite spline (symmetric under reversal, zero overshoot)
  function smoothPath(pts) {
    const n = pts.length;
    if (n < 2) return '';
    if (n === 2) return `M${f(pts[0][0])},${f(pts[0][1])}L${f(pts[1][0])},${f(pts[1][1])}`;
    const s = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      s.push(Math.abs(dx) < 1e-6 ? 0 : (pts[i + 1][1] - pts[i][1]) / dx);
    }
    const m = new Array(n);
    m[0] = s[0]; m[n - 1] = s[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (s[i - 1] * s[i] <= 0) m[i] = 0;
      else {
        const hm = 2 / (1 / s[i - 1] + 1 / s[i]);
        const lim = 3 * Math.min(Math.abs(s[i - 1]), Math.abs(s[i]));
        m[i] = clamp(hm, -lim, lim);
      }
    }
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < n - 1; i++) {
      const p1 = pts[i], p2 = pts[i + 1], dx = (p2[0] - p1[0]) / 3;
      d += `C${f(p1[0] + dx)},${f(p1[1] + m[i] * dx)} ${f(p2[0] - dx)},${f(p2[1] - m[i + 1] * dx)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  }

  // Deterministic spiral circle packing
  function packCircles(items, cx, cy, pad = 2.5, aspect = 1.05) {
    const placed = [];
    for (const it of items) {
      let x = 0, y = 0;
      if (placed.length > 0) {
        for (let step = 1; step < 4500; step++) {
          const ang = step * 0.31, rad = 4.0 * Math.sqrt(step);
          const tx = Math.cos(ang) * rad * aspect, ty = Math.sin(ang) * rad;
          let hit = false;
          for (const p of placed) {
            const minD = it.r + p.r + pad;
            if ((tx - p.x) * (tx - p.x) + (ty - p.y) * (ty - p.y) < minD * minD) { hit = true; break; }
          }
          if (!hit) { x = tx; y = ty; break; }
        }
      }
      placed.push({ ...it, x, y });
    }
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    placed.forEach(p => {
      minX = Math.min(minX, p.x - p.r); maxX = Math.max(maxX, p.x + p.r);
      minY = Math.min(minY, p.y - p.r); maxY = Math.max(maxY, p.y + p.r);
    });
    const ox = cx - (minX + maxX) / 2, oy = cy - (minY + maxY) / 2;
    return { nodes: placed.map(p => ({ ...p, x: p.x + ox, y: p.y + oy })), w: maxX - minX, h: maxY - minY };
  }

  // Minimalist figure chrome (one hairline header, unobstructed stage, one hairline readout)
  function shell(fig, legItems, actionsHtml = '') {
    const el = document.createElement('div');
    el.className = 'goog-body';
    el.innerHTML = `<div class="goog-head">${legend(legItems)}<div class="goog-actions">${actionsHtml}</div></div><div class="goog-subpills" hidden></div><div class="goog-view"></div><p class="goog-readout" aria-live="polite"></p>`;
    fig.insertBefore(el, $('figcaption', fig));
    fig.classList.add('ready');
    return {
      el, actions: $('.goog-actions', el), subpills: $('.goog-subpills', el),
      view: $('.goog-view', el), out: $('.goog-readout', el),
    };
  }
  function observe(el, draw) {
    let old = 0;
    new ResizeObserver(es => {
      const w = Math.round(es[0].contentRect.width);
      if (w > 0 && w !== old) { old = w; draw(); }
    }).observe(el);
  }
  const width = el => Math.max(280, Math.round(el.getBoundingClientRect().width));
  function local(view, ev) {
    const s = $('svg', view), r = s.getBoundingClientRect(), vb = s.viewBox.baseVal;
    return [(ev.clientX - r.left) * vb.width / r.width, (ev.clientY - r.top) * vb.height / r.height];
  }
  function hover(view, pick) {
    view.addEventListener('pointermove', ev => { if ($('svg', view) && settled(ev)) pick(...local(view, ev), ev); });
    view.addEventListener('click', ev => { if ($('svg', view)) pick(...local(view, ev), ev); });
  }
  function keys(view, name, step) {
    view.tabIndex = 0;
    view.setAttribute('role', 'group');
    view.setAttribute('aria-label', name + '. Use left and right arrow keys to step through the data.');
    view.addEventListener('keydown', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 1, ArrowUp: -1 }[ev.key];
      if (d) { ev.preventDefault(); step(d); }
    });
  }

  // Read live CSS theme tokens for crisp warm-paper & dark-mode 3D Canvas rendering
  function themeColors(fig) {
    const cs = getComputedStyle(fig);
    const get = (k, fb) => cs.getPropertyValue(k).trim() || fb;
    const isDark = document.documentElement.dataset.theme === 'dark';
    return {
      isDark,
      bg: get('--bg', isDark ? '#141311' : '#fcfbf8'),
      subtle: get('--subtle', isDark ? '#1e1c19' : '#f3f1ec'),
      fg: get('--fg', isDark ? '#ece9e2' : '#181817'),
      fg2: get('--fg-2', isDark ? '#b4afa4' : '#4a4843'),
      fg3: get('--fg-3', isDark ? '#8a857b' : '#78746c'),
      line: get('--line', isDark ? '#2c2924' : '#e6e2da'),
      line2: get('--line-2', isDark ? '#3d3932' : '#cfc9be'),
      blue: get('--g-blue', isDark ? '#6ba3ff' : '#0056d2'),
      teal: get('--g-teal', isDark ? '#49b3b8' : '#1d6f72'),
      amber: get('--g-amber', isDark ? '#e09e45' : '#8a5700'),
    };
  }

  // Paper-haloed text helper on Canvas so floating 3D labels stay razor-clean
  function label3d(ctx, txt, x, y, fill, bg, align = 'left', font = '500 11px -apple-system, BlinkMacSystemFont, sans-serif') {
    ctx.font = font;
    // Keep the whole label on the stage (the canvas is drawn at 2x).
    const tw = ctx.measureText(txt).width;
    const lead = align === 'right' ? tw : align === 'center' ? tw / 2 : 0;
    x = clamp(x, 2 + lead, Math.max(2 + lead, ctx.canvas.width / 2 - 2 - tw + lead));
    ctx.textAlign = align;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = bg;
    ctx.strokeText(txt, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(txt, x, y);
  }

  // Reusable HiDPI 3D orbital stage directly on the open paper canvas
  function createOrbitStage(fig, view, opts) {
    const stage = document.createElement('div');
    stage.className = 'goog-3d-stage';
    stage.innerHTML = `<canvas role="img" aria-label="${esc(opts.label)}"></canvas><span class="goog-3d-hint">Drag to turn</span>`;
    view.appendChild(stage);
    const cv = $('canvas', stage);
    const ctx = cv.getContext('2d');

    const st = {
      yaw: opts.yaw, pitch: opts.pitch, zoom: opts.zoom || 1,
      tYaw: opts.yaw, tPitch: opts.pitch, tZoom: opts.zoom || 1,
      dragging: false, ptrIn: false, ptrX: -999, ptrY: -999,
      cw: 720, ch: 368, visible: true, raf: 0, lastTs: 0,
      canvas: cv, ctx, stage,
      reset() {
        st.tYaw = opts.yaw; st.tPitch = opts.pitch; st.tZoom = opts.zoom || 1;
        st.wake();
      },
      snapCamera(y, p, z) {
        st.yaw = st.tYaw = y; st.pitch = st.tPitch = p;
        if (z !== undefined) st.zoom = st.tZoom = z;
        st.renderOnce();
      },
      proj(x, y, z) {
        const cosY = Math.cos(st.yaw), sinY = Math.sin(st.yaw);
        const cosP = Math.cos(st.pitch), sinP = Math.sin(st.pitch);
        const sc = Math.min(st.cw, st.ch) * (opts.scaleFactor || 0.38) * st.zoom;
        const fov = 4.4, camD = 4.4;
        const cx = st.cw * 0.5, cy = st.ch * (opts.cyFrac || 0.50);
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
        const p = fov / Math.max(0.85, camD - z2);
        return [cx + x1 * sc * p, cy - y2 * sc * p, z2, p, sc];
      },
      renderOnce() {
        const C = themeColors(fig);
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        ctx.clearRect(0, 0, st.cw, st.ch);
        opts.draw(ctx, st, C);
      },
      wake() {
        st.again = true;
        if (!st.raf) { st.lastTs = 0; st.raf = requestAnimationFrame(loop); }
      },
    };

    function resize() {
      const r = stage.getBoundingClientRect();
      st.cw = Math.max(280, Math.round(r.width));
      st.ch = Math.max(260, Math.round(r.height));
      cv.width = st.cw * 2;
      cv.height = st.ch * 2;
      st.renderOnce();
    }

    function loop(ts) {
      st.raf = 0;
      if (!st.visible && !(opts.keepAlive && opts.keepAlive())) return;
      if (!st.lastTs) st.lastTs = ts;
      const dt = clamp((ts - st.lastTs) / 1000, 0, 0.05);
      st.lastTs = ts;
      const far = Math.abs(st.tYaw - st.yaw) + Math.abs(st.tPitch - st.pitch) + Math.abs(st.tZoom - st.zoom);
      const ease = reducedMotion ? 1 : 0.14, again = st.again; st.again = false;
      st.yaw += (st.tYaw - st.yaw) * ease;
      st.pitch += (st.tPitch - st.pitch) * ease;
      st.zoom += (st.tZoom - st.zoom) * ease;
      if (opts.tick) opts.tick(dt, st);
      st.renderOnce();
      if (far > 0.0004 || again || st.again || (opts.keepAlive && opts.keepAlive())) st.raf = requestAnimationFrame(loop);
    }

    let lx = 0, ly = 0;
    stage.addEventListener('pointerdown', ev => {
      st.dragging = true; lx = ev.clientX; ly = ev.clientY;
      try { stage.setPointerCapture(ev.pointerId); } catch {}
      st.wake();
    });
    stage.addEventListener('pointermove', ev => {
      const r = stage.getBoundingClientRect();
      st.ptrX = ev.clientX - r.left; st.ptrY = ev.clientY - r.top; st.ptrIn = true;
      if (st.dragging) {
        const dx = ev.clientX - lx, dy = ev.clientY - ly;
        lx = ev.clientX; ly = ev.clientY;
        st.tYaw -= dx * 0.007;
        st.tPitch = clamp(st.tPitch + dy * 0.006, opts.minPitch ?? -1.05, opts.maxPitch ?? 1.24);
      }
      st.wake();
    });
    const endDrag = () => { st.dragging = false; st.wake(); };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('pointerleave', () => { st.dragging = false; st.ptrIn = false; });
    stage.addEventListener('dblclick', () => { st.reset(); if (opts.onReset) opts.onReset(); });

    observe(stage, resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        st.visible = es[0].isIntersecting;
        if (st.visible) st.wake();
      }, { threshold: 0.02 }).observe(fig);
    }
    // Re-render cleanly on theme attribute changes
    new MutationObserver(() => st.renderOnce()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    resize();
    st.wake();
    return st;
  }

  // ----------------------------------- Figure 1: 3,742 rows of search history. Guess first, then the rows sort themselves.
  function figRows(fig, D) {
    const t = D.totals, N = t.searchRows, mine = t.realSearches, both = t.adOverlap, ads = t.searchAds;
    const ui = shell(fig, [['blue', L('I typed it', '我自己搜的')], ['amber', L('an ad', '广告')]],
      `<button type="button" class="accent" data-show>${L('Just show me', '直接看答案')}</button><button type="button" data-dup aria-pressed="false" hidden>${L('Also in the watch log', '观看记录里也有')}</button>`);
    const legend0 = $('.goog-legend', ui.el), showBtn = $('[data-show]', ui.actions), dupBtn = $('[data-dup]', ui.actions);
    ui.view.innerHTML = '<canvas class="goog-rows" role="img"></canvas>';
    const cv = $('canvas', ui.view), ctx = cv.getContext('2d');
    // Every row has a place in the file (mixed) and a place once sorted: typed rows first, then ads, with the ads that are in both logs before the rest.
    const home = Array.from({ length: N }, (_, i) => i).sort((a, b) => hRand(a + 7) - hRand(b + 7)), seat = new Uint16Array(N);
    home.forEach((s, i) => { seat[i] = s; });
    const kind = i => i < mine ? 0 : i < mine + ads ? 1 : 2;
    let guess = null, open = false, dup = false, k = 0, raf = 0, last = 0, w = 0, h = 0, cols = 1, rows = 1, step = 4, down = null, pad = 22;
    function size() {
      w = width(ui.view); step = w < 480 ? 4.6 : 5.6; cols = Math.max(20, Math.floor(w / step)); rows = Math.ceil(N / cols); step = w / cols; h = Math.round(rows * step) + pad * 2;
      cv.width = Math.round(w * 2); cv.height = h * 2; cv.style.height = h + 'px'; paint();
    }
    const xy = s => [Math.floor(s / rows) * step, pad + (s % rows) * step];
    const edge = share => Math.min(w - 1, Math.max(1, share * N / rows * step)); // where a share of the block ends
    function paint() {
      const C = themeColors(fig); ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, w, h); const e = k * k * (3 - 2 * k), r = step - 1.4, upto = guess == null ? -1 : edge(guess / N);
      for (let i = 0; i < N; i++) {
        const a = xy(seat[i]), b = xy(i), x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, q = kind(i);
        ctx.fillStyle = open ? [C.blue, C.amber, C.fg3][q] : x < upto ? C.blue : C.fg3; ctx.globalAlpha = open ? (q === 1 ? (dup && i < mine + both ? 1 : dup ? .18 : .5) : dup ? .25 : 1) : x < upto ? .85 : .32; ctx.fillRect(x, y, r, r);
      }
      ctx.globalAlpha = 1; ctx.font = '12px ' + getComputedStyle(fig).fontFamily;
      const tag = (x, txt, y, col, bold) => { ctx.font = (bold ? '600 ' : '') + '12px system-ui, sans-serif'; const tw = ctx.measureText(txt).width, right = x + 6 + tw < w; ctx.fillStyle = col; ctx.textAlign = right ? 'left' : 'right'; ctx.fillText(txt, right ? x + 5 : x - 5, y); };
      const bar = (x, y0, y1, col) => { ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); };
      if (guess != null) { const x = edge(guess / N); bar(x, open ? pad - 6 : 2, h - 2, C.fg); tag(x, L(`your guess: ${num(guess)}`, `你猜：${num(guess)}`), h - 7, C.fg); }
      if (open && k > .98) { const x = edge(mine / N); bar(x, 2, h - pad + 4, C.blue); tag(x, L(`I typed ${num(mine)}`, `我搜的：${num(mine)}`), 13, C.blue, true); }
      cv.setAttribute('aria-label', open ? L(`${num(N)} rows: ${num(mine)} searches I typed, ${num(ads)} ads`, `${num(N)} 行：我自己搜的 ${num(mine)} 行，广告 ${num(ads)} 行`) : L(`${num(N)} rows of search history, not yet sorted`, `${num(N)} 行搜索记录，还没分类`));
    }
    function say() {
      if (!open) { ui.out.innerHTML = `<span>${guess == null ? L(`${num(N)} rows. How many did I type? <span class="only-hover">Click or drag</span><span class="only-touch">Tap</span> where you think my searches end.`, `一共 ${num(N)} 行。我自己搜的有多少？你觉得到哪里为止，就<span class="only-hover">点</span><span class="only-touch">按</span>哪里。`) : L(`<strong>${num(guess)}</strong> of ${num(N)}? Let go to see.`, `${num(N)} 行里有 <strong>${num(guess)}</strong> 行？松手看答案。`)}</span>`; return; }
      if (dup) { ui.out.innerHTML = `<span>${L(`<span class="amber">${num(both)}</span> of these ads are in my watch history as well.`, `这些广告里有 <span class="amber">${num(both)}</span> 条，观看记录里也有一份。`)}</span>`; return; }
      const off = guess == null ? '' : Math.abs(guess - mine) < 60 ? L(` You said ${num(guess)}. Very close.`, `你猜 ${num(guess)}，很接近。`) : guess > mine ? L(` You said ${num(guess)}, ${(guess / mine).toFixed(1)} times the real number.`, `你猜 ${num(guess)}，是实际的 ${(guess / mine).toFixed(1)} 倍。`) : L(` You said ${num(guess)}, too few.`, `你猜 ${num(guess)}，少了。`);
      ui.out.innerHTML = `<span>${L(`I typed <span class="blue">${num(mine)}</span>. <span class="amber">${num(ads)}</span> are ads.`, `我自己搜的有 <span class="blue">${num(mine)}</span> 行，<span class="amber">${num(ads)}</span> 行是广告。`)}${off}</span>`;
    }
    function reveal(jump) {
      if (!open) { open = true; k = 0; } if (jump || reducedMotion) k = 1;
      legend0.hidden = false; dupBtn.hidden = false; showBtn.textContent = L('Guess again', '再猜一次'); say(); cancelAnimationFrame(raf); last = performance.now();
      const go = ts => { k = Math.min(1, k + clamp(ts - last, 0, 50) / 900); last = ts; paint(); raf = k < 1 ? requestAnimationFrame(go) : 0; };
      if (k < 1) raf = requestAnimationFrame(go); else paint();
    }
    function cover() { open = false; dup = false; guess = null; k = 0; cancelAnimationFrame(raf); raf = 0; legend0.hidden = true; dupBtn.hidden = true; dupBtn.setAttribute('aria-pressed', 'false'); showBtn.textContent = L('Just show me', '直接看答案'); say(); paint(); }
    const setDup = on => { dup = on; dupBtn.setAttribute('aria-pressed', String(on)); say(); paint(); };
    showBtn.addEventListener('click', () => { if (open) cover(); else reveal(); });
    dupBtn.addEventListener('click', () => setDup(!dup));
    const at = e => { const r = cv.getBoundingClientRect(); return Math.round(clamp((e.clientX - r.left) / (r.width || w), 0, 1) * N); };
    const set = v => { guess = v; say(); paint(); };
    cv.addEventListener('pointerdown', e => { if (open) return; down = { x: e.clientX, on: e.pointerType === 'mouse' }; if (down.on) { try { cv.setPointerCapture(e.pointerId); } catch {} set(at(e)); } });
    cv.addEventListener('pointermove', e => { if (open || !down) return; if (!down.on && Math.abs(e.clientX - down.x) > 6) { down.on = true; try { cv.setPointerCapture(e.pointerId); } catch {} } if (down.on) set(at(e)); });
    cv.addEventListener('pointerup', e => { if (open || !down) return; down = null; set(at(e)); reveal(); });
    cv.addEventListener('pointercancel', () => { if (down && !open) { down = null; guess = null; say(); paint(); } });
    ui.view.tabIndex = 0; ui.view.setAttribute('role', 'group'); ui.view.setAttribute('aria-label', L('Guess with the left and right arrow keys, then press Enter.', '用左右方向键猜，按回车看答案。'));
    ui.view.addEventListener('keydown', e => {
      if (open || e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); set(clamp((guess ?? Math.round(N / 2)) + d * (e.shiftKey ? 250 : 50), 0, N)); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (guess == null) guess = Math.round(N / 2); reveal(); }
    });
    cover(); observe(ui.view, size); size();
    fig._setAct = ds => { if (!open) reveal(ds.dup === '1'); setDup(ds.dup === '1'); };
  }

  // ----------------------------------- Figure 1: The Ad Cliff & Live 39-Second Guillotine
  function figAds(fig, D) {
    const months = D.months, days = D.octSwitch.days, burst = D.octSwitch.burst;
    let selD = days.findIndex(d => d.d === '2026-10-23');
    let burstSec = 200, playing = false, rafId = 0, lastTs = 0;
    let geo = null;

    const ui = shell(fig, [
      ['blue', 'YouTube video (up)'],
      ['teal', 'YouTube Music (up)'],
      ['amber', 'Google Ads (down)'],
    ], `<button type="button" class="accent" data-replay aria-pressed="false">▶ Replay Oct 23 23:48</button>`);

    const repBtn = $('[data-replay]', ui.actions);

    function stopPlay() {
      playing = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      repBtn.setAttribute('aria-pressed', 'false');
      repBtn.textContent = '▶ Replay Oct 23 23:48';
    }

    function startReplay() {
      playing = true; burstSec = 0; lastTs = 0;
      selD = days.findIndex(d => d.d === '2026-10-23');
      repBtn.setAttribute('aria-pressed', 'true');
      repBtn.textContent = '❚❚ Pause burst';
      rafId = requestAnimationFrame(tickPlay);
    }

    function tickPlay(ts) {
      if (!playing) return;
      if (!lastTs) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      burstSec = Math.min(200, burstSec + dt * 28);
      draw();
      if (burstSec >= 200) { stopPlay(); draw(); return; }
      rafId = requestAnimationFrame(tickPlay);
    }

    repBtn.addEventListener('click', () => { if (playing) { stopPlay(); draw(); } else startReplay(); });
    function draw() {
      const w = width(ui.view), x0 = 40, pw = w - x0 - 12;
      // Quiet 18-month escalation sparkline integrated cleanly at top
      const spTop = 16, spH = 30;
      const top = spTop + spH + 30, upH = 92, downH = 92, mid = top + upH;
      const stripY = mid + downH + 28, stripH = 44, H = stripY + stripH + 14;
      const n = days.length, stepW = pw / n, bw = Math.max(2, stepW * 0.76);
      const X = i => x0 + (i + 0.5) * stepW;
      const maxUp = 85, maxDn = 115;
      const uy = v => mid - (clamp(v, 0, maxUp) / maxUp) * upH;
      const dy = v => mid + (clamp(v, 0, maxDn) / maxDn) * downH;
      let s = '';

      // 18-month ads/video sparkline (0.10x Mar 3 -> 3.76x Sep -> 0 Nov)
      const spX = i => x0 + (i / (months.length - 1)) * pw;
      const spY = r => spTop + spH - (clamp(r, 0, 4) / 4) * spH;
      const spPts = months.map((m, i) => [spX(i), spY(m.adRatio)]);
      const spLine = smoothPath(spPts);
      s += line(x0, spTop + spH, x0 + pw, spTop + spH, 'grid');
      s += `<path d="${spLine}L${f(spX(months.length - 1))},${f(spTop + spH)}L${f(spX(0))},${f(spTop + spH)}Z" class="area-amber"/>`;
      s += `<path d="${spLine}" class="step amber"/>`;
      s += text(x0, spTop - 4, w < 480 ? '18m ad load: 0.10× → 3.76× → 0' : '18-month ad load (ads per video): 0.10× on Mar 3 (“Good”) → 3.76× in Sep → 0 in Nov', 'small ink');
      const iMar = months.findIndex(m => m.m === '2026-03');
      const iSep = months.findIndex(m => m.m === '2026-09');
      if (iMar >= 0) s += circle(spX(iMar), spY(months[iMar].adRatio), 2.5, 'dot ink');
      if (iSep >= 0) {
        s += circle(spX(iSep), spY(months[iSep].adRatio), 2.8, 'dot amber');
        if (w >= 420) s += text(spX(iSep) - 6, spY(months[iSep].adRatio) + 3, '3.76×', 'amber small halo', 'end');
      }

      // Main diverging daily October-November cliff
      const i24 = days.findIndex(d => d.d === '2026-10-24');
      if (i24 >= 0) {
        const zx = X(i24) - stepW / 2;
        s += rect(zx, mid, x0 + pw - zx, downH, 'panel-box');
        if (w >= 460) s += text((zx + x0 + pw) / 2, mid + 52, '0 ads logged across 31 days · pace jumps 7.8×', 'blue small', 'middle');
      }

      for (const v of [40, 80]) { s += line(x0, uy(v), x0 + pw, uy(v), 'grid') + text(x0 - 6, uy(v) + 3.5, '+' + v, '', 'end'); }
      s += line(x0, mid, x0 + pw, mid, 'axis') + text(x0 - 6, mid + 3.5, '0', 'strong', 'end');
      for (const v of [50, 100]) { s += line(x0, dy(v), x0 + pw, dy(v), 'grid') + text(x0 - 6, dy(v) + 3.5, '−' + v, 'amber', 'end'); }

      days.forEach((d, i) => {
        const bx = X(i) - bw / 2;
        const hYT = mid - uy(d.yt), hYTM = mid - uy(d.yt + d.ytm) - hYT, hAd = dy(d.ads) - mid;
        const hi = i === selD ? '' : ' style="opacity:0.84"';
        if (d.yt) s += rect(bx, mid - hYT, bw, hYT, 'bar on', `rx="0.8"${hi}`);
        if (d.ytm) s += rect(bx, mid - hYT - hYTM, bw, hYTM, 'bar teal', `rx="0.8"${hi}`);
        if (d.ads) s += rect(bx, mid, bw, hAd, 'bar amber', `rx="0.8"${hi}`);
      });

      const i11 = days.findIndex(d => d.d === '2026-10-11');
      const i19 = days.findIndex(d => d.d === '2026-10-19');
      const i23 = days.findIndex(d => d.d === '2026-10-23');
      if (i19 >= 0) {
        const x19 = X(i19) - stepW / 2;
        s += line(x19, top - 2, x19, mid + downH, 'bench');
        s += text(x19 + 4, top - 6, w < 440 ? 'Oct 19: Music starts' : 'Oct 19: YouTube Music begins', 'teal small');
      }
      s += line(X(selD), top, X(selD), mid + downH, 'cursor');
      if (i11 >= 0 && w >= 420) s += text(X(i11) + 5, dy(106) - 2, 'Oct 11: 106 ads', 'amber small halo');
      if (i23 >= 0 && w >= 520) s += text(X(i23) + 5, dy(7) + 14, L('Oct 23: 7 ads while Google One had lapsed', '10月23日：Google One 中断时漏进 7 条广告'), 'amber small halo');

      const tickDates = w < 460
        ? ['2026-10-01', '2026-10-19', '2026-11-05', '2026-11-23']
        : ['2026-10-01', '2026-10-15', '2026-11-01', '2026-11-15', '2026-11-23'];
      tickDates.forEach(lblD => {
        const idx = days.findIndex(d => d.d === lblD);
        if (idx >= 0) {
          const anc = idx === 0 ? 'start' : idx === n - 1 ? 'end' : 'middle';
          s += text(X(idx), mid + downH + 15, fmtDate(lblD, false), 'small', anc);
        }
      });

      // Scrubbable 200-second micro-timeline (23:48:00 -> 23:51:20 EDT)
      const bX = sec => x0 + (clamp(sec, 0, 200) / 200) * pw;
      const trackY = stripY + 21;
      s += rect(x0, stripY, pw, stripH, 'panel-box', 'rx="4"');
      s += text(x0 + 8, stripY + 13, w < 480 ? 'Oct 23 · 6 ads, then Google One back 149s later' : 'Zoom · Oct 23 final 39-second burst (23:48:10–49) → Google One restored 149s later', 'small ink');
      s += line(x0 + 8, trackY + 6, x0 + pw - 8, trackY + 6, 'axis');
      const x49 = bX(49), x198 = bX(198);
      s += rect(x49, trackY + 3, Math.max(0, Math.min(bX(burstSec), x198) - x49), 6, 'brush-band', 'rx="2"');
      burst.forEach(b => {
        const bx = bX(b.sec), lit = burstSec >= b.sec;
        if (playing && lit && burstSec - b.sec < 18) s += circle(bx, trackY + 6, 8.5, 'ring-arc');
        s += circle(bx, trackY + 6, lit ? 3.7 : 2.4, lit ? 'dot amber' : 'dot');
      });
      const wallLit = burstSec >= 198;
      s += line(x198, stripY + 16, x198, stripY + stripH - 4, wallLit ? 'step blue' : 'bench');
      if (w >= 460) s += text(x198 - 6, stripY + stripH - 5, '23:51:18 restored', wallLit ? 'blue small' : 'small', 'end');
      if (w >= 460) s += text(bX(28), stripY + stripH - 5, '6 ads in 39s', 'amber small', 'middle');
      if (playing) s += line(bX(burstSec), stripY + 15, bX(burstSec), stripY + stripH - 3, 'cursor');

      s += rect(x0, top, pw, mid + downH - top, 'hit');
      geo = { x0, stepW, n, top, bot: mid + downH, stripY, stripH, pw };
      ui.view.innerHTML = svg(w, H, 'Daily organic YouTube plays versus Google Ads with 18-month sparkline and October 23 burst replay', s);

      if (playing) {
        const activeAd = [...burst].reverse().find(b => burstSec >= b.sec);
        const status = burstSec >= 198
          ? '<span class="blue">23:51:18 EDT — Google One restored. Zero ads for the next 31 days.</span>'
          : activeAd
            ? `<span class="amber">${activeAd.time} EDT</span> — Ad fired: <strong>${esc(activeAd.title)}</strong>${activeAd.title === 'The Playbook' ? L(' (Liberty Mutual)', '（Liberty Mutual 保险）') : ''}`
            : '23:48:00 EDT — inside 3h 41m Google One lapse…';
        ui.out.innerHTML = `<span>${status}</span><span>4.3/day → <span class="blue">33.6/day</span> (7.8×)</span>`;
      } else {
        const d = days[selD];
        const extra = d.d === '2026-10-23' ? ' · <span class="amber">7 leaked ads; 6 of them in 39 seconds</span>'
          : d.d === '2026-10-19' ? ' · <span class="teal">First day of YouTube Music (30 tracks)</span>'
          : d.d === '2026-10-11' ? ' · <span class="amber">Single-day ad record (9.6× video)</span>' : '';
        ui.out.innerHTML = `<span><strong>${fmtDate(d.d)}</strong>: <span class="blue">${d.yt}</span> YT, <span class="teal">${d.ytm}</span> Music, <span class="amber">${d.ads}</span> ads${extra}</span><span>3,906 ads · 0.18% CTR</span>`;
      }
    }

    hover(ui.view, (x, y, ev) => {
      if (!geo) return;
      if (y >= geo.stripY && y <= geo.stripY + geo.stripH) {
        if (playing && ev.type !== 'click' && !ev.buttons) return;
        stopPlay(); burstSec = clamp(((x - geo.x0) / geo.pw) * 200, 0, 200); draw();
      } else if (y >= geo.top && y <= geo.bot && !playing) {
        const i = clamp(Math.floor((x - geo.x0) / geo.stepW), 0, geo.n - 1);
        if (i !== selD) { selD = i; draw(); }
      }
    });
    keys(ui.view, 'Daily YouTube plays and ads', d => { stopPlay(); selD = clamp(selD + d, 0, days.length - 1); draw(); });
    observe(ui.view, draw);
    draw();

    fig._setAct = ds => {
      stopPlay();
      if (ds.day) { const i = days.findIndex(d => d.d === ds.day); if (i >= 0) selD = i; }
      draw();
      if (ds.replay === '1') startReplay();
    };
  }

  // ----------------------------------- Figure 2: Top Channels & Live 33⅓ RPM Spinning Vinyl
  function figCulture(fig, D) {
    const chs = D.topChannels.slice(0, 16), songs = D.topYtmSongs.slice(0, 8);
    let selOrb = 0, selSong = 0, vinylSpin = false, vinylAngle = 0, vinylRaf = 0, lastTs = 0, turned = 0, geo = null;

    const ui = shell(fig, [
      ['amber', 'My own channel (#1 · 179)'],
      ['blue', 'Chinese / Mandopop'],
      ['teal', 'YouTube Music grooves'],
      ['grey', 'Other channels'],
      ['dust', 'Sample of 787 one-off channels'],
    ], `<button type="button" class="accent" data-spin aria-pressed="false">▶ Play the top eight</button>`);

    const spinBtn = $('[data-spin]', ui.actions);
    function stopVinyl() {
      vinylSpin = false;
      if (vinylRaf) { cancelAnimationFrame(vinylRaf); vinylRaf = 0; }
      spinBtn.setAttribute('aria-pressed', 'false');
      spinBtn.textContent = '▶ Play the top eight';
    }
    function tickVinyl(ts) {
      if (!vinylSpin) { vinylRaf = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts; turned += dt;
      if (turned > 1.5) { turned = 0; if (selSong >= songs.length - 1) { stopVinyl(); return; } selSong += 1; draw(); }
      vinylAngle = (vinylAngle + dt * 200) % 360;
      const g = $('.vinyl-platter', ui.view);
      if (g && geo) g.setAttribute('transform', `rotate(${f(vinylAngle)} ${f(geo.rightCX)} ${f(geo.rightCY)})`);
      vinylRaf = requestAnimationFrame(tickVinyl);
    }
    function startVinyl() {
      vinylSpin = true; lastTs = 0; turned = 0; selSong = 0; draw();
      spinBtn.setAttribute('aria-pressed', 'true');
      spinBtn.textContent = '❚❚ Stop';
      if (!vinylRaf) vinylRaf = requestAnimationFrame(tickVinyl);
    }
    spinBtn.addEventListener('click', () => { if (vinylSpin) stopVinyl(); else startVinyl(); });

    function draw() {
      const w = width(ui.view), wide = w >= 560;
      const H = wide ? 268 : 454;
      const leftCX = wide ? w * 0.27 : w / 2, leftCY = wide ? 142 : 124;
      const rightCX = wide ? w * 0.72 : w / 2 - 6, rightCY = wide ? 142 : 350;
      let s = '';

      // Left: the 16 most-watched channels, ringed by a sample of dots for the 787 one-off channels
      const maxR = wide ? 27 : 22, maxC = chs[0].n;
      const nodes = chs.map((c, i) => ({ ...c, idx: i, r: clamp(Math.sqrt(c.n / maxC) * maxR, 7, maxR) }));
      const packed = packCircles(nodes, leftCX, leftCY, 2.2, 1.05);
      const maxW = wide ? w * 0.45 : w - 40, maxH = wide ? 194 : 168;
      const sc = Math.min(1, maxW / Math.max(1, packed.w + 36), maxH / Math.max(1, packed.h + 36));

      s += text(leftCX, 14, 'YouTube Video · 91.8% unique videos', 'strong small', 'middle');
      const haloR = (Math.max(packed.w, packed.h) * sc) / 2 + 12;
      for (let d = 0; d < 88; d++) {
        const ang = (d / 88) * Math.PI * 2 + (d % 3) * 0.04, rr = haloR + (d % 5) * 3.8;
        const dx = leftCX + Math.cos(ang) * rr, dy = leftCY + Math.sin(ang) * rr;
        if (dx > 8 && dx < (wide ? w * 0.49 : w - 8) && dy > 24 && dy < (wide ? H - 22 : 216)) {
          s += `<circle cx="${f(dx)}" cy="${f(dy)}" r="1.35" style="fill:var(--fg-3);opacity:0.4"/>`;
        }
      }
      const orbHits = [];
      packed.nodes.forEach(p => {
        const x = leftCX + (p.x - leftCX) * sc, y = leftCY + (p.y - leftCY) * sc, r = p.r * sc;
        const isSel = p.idx === selOrb;
        const col = p.topic === 'self' ? 'var(--g-amber)' : (p.topic === 'mandopop' || p.topic === 'variety') ? 'var(--g-blue)' : 'var(--g-fill-strong)';
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" class="bubble" style="fill:${col};fill-opacity:${isSel ? 0.88 : 0.68};stroke:${isSel ? 'var(--fg)' : 'var(--bg)'};stroke-width:${isSel ? 1.8 : 1}"/>`;
        if (r >= 10.5) s += text(x, y + 3.5, String(p.n), 'small halo strong', 'middle');
        orbHits.push({ idx: p.idx, x, y, r });
      });
      s += text(leftCX, wide ? H - 8 : 226, '787 of 1,076 channels watched once (outer dust)', 'small', 'middle');

      // Right: Minimalist spinning vinyl turntable + articulated hairline tonearm
      const maxPlay = songs[0].n, vTopY = wide ? 14 : 262;
      s += text(rightCX, vTopY, 'YouTube Music · 25.2% repeat plays', 'strong small', 'middle');
      const rOut = wide ? 88 : 72, rStep = wide ? 9.1 : 7.4;
      s += circle(rightCX, rightCY, rOut + 5, 'panel-box');
      let platter = '';
      const grooveHits = [];
      songs.forEach((sg, i) => {
        const rr = rOut - i * rStep;
        const frac = clamp((sg.n / maxPlay) * 0.86, 0.14, 0.86);
        const a0 = -Math.PI / 2, a1 = a0 + frac * Math.PI * 2;
        const x0 = rightCX + Math.cos(a0) * rr, y0 = rightCY + Math.sin(a0) * rr;
        const x1 = rightCX + Math.cos(a1) * rr, y1 = rightCY + Math.sin(a1) * rr;
        const large = frac > 0.5 ? 1 : 0, isSel = i === selSong;
        platter += circle(rightCX, rightCY, rr, 'ring');
        const col = isSel ? 'var(--g-amber)' : 'var(--g-teal)';
        platter += `<path d="M${f(x0)},${f(y0)} A${f(rr)},${f(rr)} 0 ${large} 1 ${f(x1)},${f(y1)}" class="groove" style="stroke:${col};stroke-width:${isSel ? 5.2 : 3.8};opacity:${isSel ? 1 : 0.78}"/>`;
        grooveHits.push({ idx: i, rr });
      });
      platter += circle(rightCX, rightCY, 14, 'panel-box');
      platter += circle(rightCX, rightCY - 8, 2.2, 'dot amber');
      platter += circle(rightCX, rightCY, 2.3, 'dot ink');
      s += `<g class="vinyl-platter" transform="rotate(${f(vinylAngle)} ${f(rightCX)} ${f(rightCY)})">${platter}</g>`;

      // Articulated tonearm dropping precisely onto selected song groove
      const selR = rOut - selSong * rStep;
      const pivX = Math.min(w - 14, rightCX + rOut + 18), pivY = rightCY - rOut + 12;
      const tipX = rightCX + Math.cos(0.42) * selR, tipY = rightCY + Math.sin(0.42) * selR;
      const elbowX = pivX - 4, elbowY = (pivY + tipY) * 0.54;
      s += circle(pivX, pivY, 6.5, 'panel-box') + circle(pivX, pivY, 2.4, 'dot ink');
      s += `<path d="M${f(pivX)},${f(pivY)} L${f(elbowX)},${f(elbowY)} L${f(tipX)},${f(tipY)}" fill="none" stroke="var(--fg-2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none"/>`;
      s += circle(tipX, tipY, 3.2, 'dot amber');

      s += text(rightCX, wide ? H - 8 : H - 6, w < 380 ? 'Top grooves: Good Day (17×), Out of Time (14×)' : 'Outer groove: It Was A Good Day (17×) → Out of Time (14×)', 'small', 'middle');

      geo = { wide, splitX: wide ? w * 0.50 : 0, splitY: wide ? 0 : 244, orbHits, rightCX, rightCY, grooveHits };
      ui.view.innerHTML = svg(w, H, 'The 16 most-watched of 1,076 YouTube channels beside an interactive spinning vinyl turntable for YouTube Music', s);

      const ch = chs[selOrb] || chs[0], sg = songs[selSong] || songs[0];
      ui.out.innerHTML = `<span>Channel: <strong>${esc(ch.name)}</strong> (<span class="blue">${ch.n}</span> views)</span><span>Groove #${selSong + 1}: <strong>${esc(sg.song)}</strong> — ${esc(sg.artist)} (<span class="teal">${sg.n}×</span>)</span>`;
    }

    hover(ui.view, (x, y) => {
      if (!geo) return;
      const isRight = geo.wide ? x >= geo.splitX : y >= geo.splitY;
      if (!isRight) {
        let best = selOrb, bd = 1e9;
        geo.orbHits.forEach(h => { const d = Math.hypot(x - h.x, y - h.y); if (d <= h.r + 6 && d < bd) { bd = d; best = h.idx; } });
        if (best !== selOrb) { selOrb = best; draw(); }
      } else {
        const dist = Math.hypot(x - geo.rightCX, y - geo.rightCY);
        let best = selSong, bd = 1e9;
        geo.grooveHits.forEach(g => { const d = Math.abs(dist - g.rr); if (d < 8 && d < bd) { bd = d; best = g.idx; } });
        if (best !== selSong) { selSong = best; draw(); }
      }
    });
    keys(ui.view, 'Most-played YouTube Music tracks', d => { selSong = (selSong + d + songs.length) % songs.length; draw(); });
    observe(ui.view, draw);
    draw();

    fig._setAct = ds => {
      stopVinyl();
      if (ds.ch !== undefined) selOrb = clamp(Number(ds.ch), 0, chs.length - 1);
      if (ds.song !== undefined) selSong = clamp(Number(ds.song), 0, songs.length - 1);
      draw();
      if (ds.spin === '1') startVinyl();
    };
  }

  // ----------------------------------- Figure 4: every play and ad as a dot, day across and hour down
  const HOURS = [[0, '12 am'], [6, '6 am'], [12, 'noon'], [18, '6 pm'], [24, '12 am']];
  function figRhythm(fig, D) {
    const R = D.rhythm, sf = R.starfield, dtot = R.dayTotals, baseMs = ms(R.baseDate), span = R.spanDays;
    const ui = shell(fig, [
      ['blue', 'YouTube video (2,727)'],
      ['teal', 'YouTube Music (626)'],
      ['amber', 'Google Ads (3,906)'],
    ], `<button type="button" data-raw aria-pressed="false">${L('As Google exported it', 'Google 导出的样子')}</button>`);
    ui.subpills.hidden = false;
    const PICK = [['all', L('Everything', '全部')], ['0', L('Videos', '视频')], ['1', L('Music', '音乐')], ['2', L('Ads', '广告')]];
    ui.subpills.innerHTML = PICK.map(([v, l]) => `<button type="button" data-only="${v}" aria-pressed="${v === 'all'}">${l}</button>`).join('');
    ui.view.innerHTML = '<canvas class="goog-dots" role="img"></canvas>';
    const cv = $('canvas', ui.view), ctx = cv.getContext('2d'), rawBtn = $('[data-raw]', ui.actions);
    // Takeout prints fixed UTC-5, so its clock runs an hour early while Eastern daylight time is on.
    const dayOf = (iso, hr) => (ms(iso) - baseMs) / 864e5 + hr / 24, fall25 = dayOf('2025-11-02', 2), spring26 = dayOf('2026-03-08', 2), fall26 = dayOf('2026-11-01', 2);
    const summer = (day, min) => { const t = day + min / 1440; return t < fall25 || (t >= spring26 && t < fall26); };
    const pts = [];
    for (const [type, a] of [[2, sf.ads], [0, sf.yt], [1, sf.ytm]]) for (let i = 0; i < a.length; i += 2) pts.push([a[i], a[i + 1], type, summer(a[i], a[i + 1]) ? 1 : 0]);
    let raw = false, k = 0, only = 'all', day = null, raf = 0, last = 0, w = 0, h = 0;
    const box = () => ({ x0: w < 480 ? 40 : 48, x1: w - 6, y0: 22, y1: h - 24 });
    function size() { w = width(ui.view); h = w < 480 ? 340 : 400; cv.width = w * 2; cv.height = h * 2; cv.style.height = h + 'px'; paint(); }
    function paint() {
      const C = themeColors(fig), { x0, x1, y0, y1 } = box(), X = d => x0 + (d + .5) / span * (x1 - x0), Y = m => y0 + m / 1440 * (y1 - y0), col = [C.blue, C.teal, C.amber], W = (...a) => (window.zhT || String)(...a), small = w < 480;
      ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, w, h); ctx.font = '12px system-ui, sans-serif'; ctx.lineWidth = 1;
      // the hours with nothing in them, once the clock is right
      ctx.fillStyle = 'rgba(24,24,23,0.05)'; ctx.fillRect(x0, Y(240), x1 - x0, Y(360) - Y(240));
      for (const [hr, lbl] of HOURS) { ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x0, Y(hr * 60)); ctx.lineTo(x1, Y(hr * 60)); ctx.stroke(); ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.fillText(W(lbl), x0 - 6, Y(hr * 60) + 4); }
      for (const [iso, lbl] of [['2025-07-01', 'Jul 2025'], ['2026-01-01', 'Jan 2026'], ['2026-07-01', 'Jul 2026']]) { const x = X((ms(iso) - baseMs) / 864e5); ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y1 + 5); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillStyle = C.fg3; ctx.fillText(W(lbl), x, h - 5); }
      const on = t => only === 'all' || +only === t, r = small ? 1.5 : 1.9;
      for (const [d, m, t, s] of pts) { const mm = (m - 60 * k * s + 1440) % 1440; ctx.fillStyle = col[t]; ctx.globalAlpha = on(t) ? (t === 2 ? .5 : .8) : .05; ctx.fillRect(X(d) - r / 2, Y(mm) - r / 2, r, r); }
      ctx.globalAlpha = 1;
      const flag = (iso, lbl, c, end) => { const x = X((ms(iso) - baseMs) / 864e5); ctx.strokeStyle = c; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x, y0 - 4); ctx.lineTo(x, y1); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c; ctx.textAlign = end ? 'right' : 'left'; ctx.fillText(lbl, x + (end ? -4 : 4), 12); };
      if (only === 'all' || only === '2') flag('2026-10-23', L('last ad, Oct 23', '最后一条广告，10月23日'), C.amber, true); else if (only === '1') flag('2026-10-19', L('Music starts, Oct 19', 'Music 开始，10月19日'), C.teal, true);
      if (day != null) { ctx.strokeStyle = C.fg; ctx.beginPath(); ctx.moveTo(X(day), y0); ctx.lineTo(X(day), y1); ctx.stroke(); }
      cv.setAttribute('aria-label', L('7,259 dots, one for each video, song and ad, by day and hour. Between 4 and 6 am there are no videos or songs', '7,259 个点，每个视频、每首歌、每条广告一个，按日期和钟点排列。凌晨 4 点到 6 点没有视频也没有歌'));
    }
    function say() {
      if (day != null) { const iso = new Date(baseMs + day * 864e5).toISOString().slice(0, 10), q = dtot[iso] || [0, 0, 0, 0]; ui.out.innerHTML = `<span><strong>${fmtDate(iso)}</strong>: <span class="blue">${q[0]}</span> YouTube, <span class="teal">${q[1]}</span> Music, <span class="amber">${q[2]}</span> ads, <strong>${q[3]}</strong> searches</span>`; return; }
      ui.out.innerHTML = `<span>${raw ? L('Google’s clock stays on winter time, so every summer dot sits an hour too early and the empty hours break in two.', 'Google 的时钟全年用冬令时，所以夏天的每个点都早了一小时，空着的那几个小时也错开了。')
        : only === '2' ? L('3,906 ads. They thicken through the summer of 2026, then stop.', '3,906 条广告。2026 年夏天越来越密，然后停了。') : only === '1' ? L('626 songs, all since October 19, 2026.', '626 首歌，全在 2026年10月19日之后。')
        : L('From 4 to 6 am I didn’t play anything, on any of these days.', '凌晨 4 点到 6 点，哪一天都没播放过东西。')}</span>`;
    }
    function setRaw(on, jump) {
      raw = on; day = null; rawBtn.setAttribute('aria-pressed', String(on)); rawBtn.textContent = on ? L('Put the clock right', '把时钟调回来') : L('As Google exported it', 'Google 导出的样子'); say(); cancelAnimationFrame(raf); raf = 0; const to = on ? 1 : 0;
      if (jump || reducedMotion) { k = to; paint(); return; } last = performance.now(); let t = 0; const from = k;
      const go = ts => { t = Math.min(1, t + clamp(ts - last, 0, 50) / 700); last = ts; k = from + (to - from) * t * t * (3 - 2 * t); paint(); raf = t < 1 ? requestAnimationFrame(go) : 0; }; raf = requestAnimationFrame(go);
    }
    function setOnly(v) { only = v; day = null; all('[data-only]', ui.subpills).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.only === v))); say(); paint(); }
    rawBtn.addEventListener('click', () => setRaw(!raw)); ui.subpills.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setOnly(b.dataset.only); });
    const pick = e => { const r = cv.getBoundingClientRect(), b = box(), d = Math.floor(((e.clientX - r.left) * w / (r.width || w) - b.x0) / (b.x1 - b.x0) * span); day = d < 0 || d >= span ? null : d; say(); paint(); };
    cv.addEventListener('click', pick); cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && settled(e)) pick(e); }); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && day != null) { day = null; say(); paint(); } });
    keys(ui.view, 'Plays and ads by day and hour', d => { day = clamp((day ?? (d > 0 ? -1 : span)) + d, 0, span - 1); say(); paint(); });
    say(); observe(ui.view, size); size();
    fig._setAct = ds => { if (ds.only !== undefined) { if (raw) setRaw(false, true); setOnly(ds.only); } if (ds.raw === '1') { if (only !== 'all') setOnly('all'); setRaw(true); } };
  }

  // ----------------------------------- Figure 4: Kinetic Rabbit-Hole Arc Replay
  function figSessions(fig, D) {
    const xrays = D.sessions.xrays;
    const shortNames = ['Midnight 39v', 'Basketball 42v', 'Shorts 48v', 'Uploads 30v', '130m binge', 'Mandopop 34t'];
    let selXray = 0, selItem = 0, playing = false, timer = 0, geo = null;

    const ui = shell(fig, [
      ['blue', 'Same-topic loop'],
      ['amber', 'Topic jump & search'],
      ['teal', 'YouTube Music'],
    ], `<button type="button" class="accent" data-play aria-pressed="false">▶ Replay session</button>`);

    const playBtn = $('[data-play]', ui.actions);
    ui.subpills.hidden = false;
    ui.subpills.innerHTML = shortNames.map((l, i) => `<button type="button" data-xr="${i}" aria-pressed="${i === 0}">${l}</button>`).join('');

    function stopPlay() {
      playing = false;
      if (timer) { clearInterval(timer); timer = 0; }
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.textContent = '▶ Replay session';
    }
    function startPlay() {
      stopPlay(); playing = true;
      if (selItem >= xrays[selXray].items.length - 1) selItem = 0;
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.textContent = '❚❚ Pause';
      draw();
      timer = setInterval(() => {
        selItem++;
        if (selItem >= xrays[selXray].items.length) { selItem = xrays[selXray].items.length - 1; stopPlay(); }
        draw();
      }, 210);
    }

    playBtn.addEventListener('click', () => { if (playing) { stopPlay(); draw(); } else startPlay(); });
    all('[data-xr]', ui.subpills).forEach(b => b.addEventListener('click', () => {
      stopPlay(); selXray = Number(b.dataset.xr); selItem = 0;
      all('[data-xr]', ui.subpills).forEach(x => x.setAttribute('aria-pressed', String(Number(x.dataset.xr) === selXray)));
      draw();
    }));

    function draw() {
      const xr = xrays[selXray], w = width(ui.view), x0 = 20, pw = w - x0 - 16;
      const top = 44, trackY = 146, H = 190, maxT = Math.max(xr.durMin, 1);
      const X = t => x0 + (clamp(t, 0, maxT) / maxT) * pw;
      let s = '';

      s += text(x0, 15, w < 440 ? trunc((window.zhT || String)(`${xr.label} · ${fmtDate(xr.date)}`), pw / 5.6) : trunc((window.zhT || String)(`${xr.label} (${fmtDate(xr.date)}, ${xr.start})`), 58), 'strong');
      if (w >= 540) s += text(x0 + pw, 15, xr.sub, 'small', 'end');

      for (let i = 1; i < xr.items.length; i++) {
        const a = xr.items[i - 1], b = xr.items[i];
        const x1 = X(a.t), x2 = X(b.t), span = Math.max(4, x2 - x1);
        const arcH = clamp(12 + span * 0.36, 12, 68);
        const same = a.ch === b.ch || a.topic === b.topic, active = i === selItem, lit = i <= selItem;
        const col = same ? 'var(--g-blue)' : 'var(--g-amber)';
        s += `<path d="M${f(x1)},${f(trackY)} Q${f((x1 + x2) / 2)},${f(trackY - arcH)} ${f(x2)},${f(trackY)}" class="arc-hop" style="stroke:${col};stroke-width:${active ? 2.4 : lit ? 1.5 : 0.85};stroke-opacity:${active ? 0.98 : lit ? 0.62 : 0.22}"/>`;
      }

      s += line(x0, trackY, x0 + pw, trackY, 'axis');
      const inSec = maxT < 5; // a two-minute session is counted in seconds
      (w < 440 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).forEach((fT, idx, every) => {
        const tx = x0 + fT * pw, tVal = Math.round(fT * maxT * (inSec ? 60 : 1));
        s += line(tx, trackY - 3.5, tx, trackY + 3.5, 'axis');
        s += text(tx, trackY + 19, tVal === 0 ? (inSec ? '0s' : '0m') : `+${tVal}${inSec ? 's' : 'm'}`, 'small', idx === 0 ? 'start' : idx === every.length - 1 ? 'end' : 'middle');
      });

      const rowEnd = [-999, -999], rowYs = [top + 24, top + 2];
      xr.queries.forEach(q => {
        const qx = X(Math.max(0, q.t));
        const qTxt = '“' + trunc(q.q, 12) + '”', estW = qTxt.length * 6.0 + 8;
        const anchor = qx > x0 + pw - 72 ? 'end' : qx < x0 + 54 ? 'start' : 'middle';
        const xLeft = anchor === 'start' ? qx : anchor === 'end' ? qx - estW : qx - estW / 2;
        let row = -1;
        for (let r = 0; r < 2; r++) { if (xLeft >= rowEnd[r] + 6) { row = r; break; } }
        const qy = row >= 0 ? rowYs[row] : rowYs[0];
        s += line(qx, qy + 4, qx, trackY - 6, 'bench') + circle(qx, qy + 4, 2.8, 'dot amber');
        if (row >= 0 && (w >= 360 || xr.queries.length <= 2)) {
          s += text(qx, qy - 3, qTxt, 'amber small halo', anchor);
          rowEnd[row] = xLeft + estW;
        }
      });

      const hits = [];
      xr.items.forEach((it, i) => {
        const ix = X(it.t), iy = trackY + ((i % 3) - 1) * 5, isSel = i === selItem;
        if (isSel) s += circle(ix, iy, 8.5, 'ring-arc');
        s += circle(ix, iy, isSel ? 4.5 : 2.9, isSel ? 'dot amber' : it.ytm ? 'dot teal' : 'dot blue');
        hits.push({ i, ix, iy });
      });

      geo = { hits };
      ui.view.innerHTML = svg(w, H, `Arc replay diagram of ${xr.label}`, s);
      const it = xr.items[selItem] || xr.items[0];
      ui.out.innerHTML = `<span><strong>+${xr.durMin < 5 ? `${Math.round(it.t * 60)}s` : `${num(it.t, 1)}m`}</strong> (#${selItem + 1}/${xr.n}): <span class="${it.ytm ? 'teal' : 'blue'}">${esc(it.ch)}</span> — ${esc(it.title)}${it.title.length >= 58 ? '…' : ''}</span><span>${xr.queries.length} searches · ${num(xr.durMin, 0)}m</span>`;
    }

    hover(ui.view, (x, y, ev) => {
      if (!geo || (playing && ev.type !== 'click')) return;
      stopPlay();
      let best = selItem, bd = 1e9;
      geo.hits.forEach(h => { const d = Math.hypot(x - h.ix, y - h.iy); if (d < 24 && d < bd) { bd = d; best = h.i; } });
      if (best !== selItem) { selItem = best; draw(); }
    });
    keys(ui.view, 'Session replay', d => { stopPlay(); selItem = clamp(selItem + d, 0, xrays[selXray].items.length - 1); draw(); });
    observe(ui.view, draw);
    draw();

    fig._setAct = ds => {
      stopPlay();
      if (ds.xray !== undefined) {
        selXray = clamp(Number(ds.xray), 0, xrays.length - 1); selItem = 0;
        all('[data-xr]', ui.subpills).forEach(x => x.setAttribute('aria-pressed', String(Number(x.dataset.xr) === selXray)));
      }
      draw();
      if (ds.play === '1') startPlay();
    };
  }

  // ----------------------------------- Figure 5: Minimalist 3D Rotating Earth Travel Globe (Warm Paper!)
  function figGeo(fig, D) {
    const hubs = D.geo.hubs, t0Ms = ms(D.geo.firstLogin), t1Ms = ms('2026-11-23');
    const homeHub = hubs.find(h => h.home) || hubs[0];
    let selHub = hubs.findIndex(h => h.name.includes('Black Hills'));
    if (selHub < 0) selHub = 1;
    let replayFrac = 1, playing = false;

    const ll2xyz = (lat, lon, R = 1.06) => {
      const ph = (lat * Math.PI) / 180, la = (lon * Math.PI) / 180, cp = Math.cos(ph);
      return [R * cp * Math.sin(la), R * Math.sin(ph), R * cp * Math.cos(la)];
    };

    const land = (D.land || []).map(a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(ll2xyz(a[i + 1], a[i], 1.06)); return o; });

    const awayArcs = hubs.map((h, idx) => {
      if (h.home) return null;
      const a = ll2xyz(homeHub.lat, homeHub.lon, 1), b = ll2xyz(h.lat, h.lon, 1);
      const omega = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -0.999, 0.999));
      const sinO = Math.max(1e-4, Math.sin(omega)), steps = 28;
      const lift = clamp(0.07 + (omega / Math.PI) * 0.24, 0.08, 0.27);
      const curve = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, wa = Math.sin((1 - t) * omega) / sinO, wb = Math.sin(t * omega) / sinO;
        const R = 1.06 + Math.sin(t * Math.PI) * lift;
        curve.push([(a[0] * wa + b[0] * wb) * R, (a[1] * wa + b[1] * wb) * R, (a[2] * wa + b[2] * wb) * R]);
      }
      return { idx, hub: h, curve };
    }).filter(Boolean);

    const ui = shell(fig, [
      ['amber', 'Boston, and a remote server'],
      ['blue', 'Mostly in the background'],
      ['hollow', 'Mostly interactive'],
    ], `<button type="button" class="accent" data-play aria-pressed="false">▶ Replay 270 days</button><button type="button" data-rst>↺ Reset</button>`);

    const playBtn = $('[data-play]', ui.actions), rstBtn = $('[data-rst]', ui.actions);
    const keyLabels = new Set(['Greater Boston, MA', 'Los Angeles, CA', 'SF Bay Area, CA', 'Black Hills, SD/WY/NE', 'Honolulu, HI', 'Dallas–Fort Worth, TX', 'Guangdong, CN (Linux remote)']);

    const orbit = createOrbitStage(fig, ui.view, {
      actions: ui.actions,
      label: 'Globe with the places of 2,058 Google sign-ins',
      yaw: -1.68, pitch: 0.50, zoom: 0.94, scaleFactor: 0.37, cyFrac: 0.54,
      keepAlive: () => playing,
      tick(dt) {
        if (playing) {
          replayFrac = Math.min(1, replayFrac + dt * 0.14);
          updateReadout();
          if (replayFrac >= 1) {
            playing = false;
            playBtn.setAttribute('aria-pressed', 'false');
            playBtn.textContent = '▶ Replay 270 days';
          }
        }
      },
      draw(ctx, st, C) {
        const curMs = t0Ms + replayFrac * (t1Ms - t0Ms);
        const [cx, cy, , pC, sc] = st.proj(0, 0, 0);
        const rPx = sc * 1.06 * pC;

        // Clean architectural paper-and-stone sphere
        const sph = ctx.createRadialGradient(cx - rPx * 0.28, cy - rPx * 0.30, rPx * 0.06, cx, cy, rPx);
        sph.addColorStop(0, C.bg);
        sph.addColorStop(0.75, C.subtle);
        sph.addColorStop(1, C.line);
        ctx.fillStyle = sph;
        ctx.beginPath(); ctx.arc(cx, cy, rPx, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.line2; ctx.lineWidth = 1.1; ctx.stroke();

        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, rPx - 0.5, 0, Math.PI * 2); ctx.clip();

        // Delicate 30° graticule hairlines
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.65;
        for (let lat = -60; lat <= 60; lat += 30) {
          ctx.beginPath(); let pen = false;
          for (let lon = -180; lon <= 180; lon += 6) {
            const [x, y, z] = ll2xyz(lat, lon, 1.06);
            const [sx, sy, z2] = st.proj(x, y, z);
            if (z2 > -0.04) { if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy); } else pen = false;
          }
          ctx.stroke();
        }
        for (let lon = -180; lon < 180; lon += 30) {
          ctx.beginPath(); let pen = false;
          for (let lat = -84; lat <= 84; lat += 6) {
            const [x, y, z] = ll2xyz(lat, lon, 1.06);
            const [sx, sy, z2] = st.proj(x, y, z);
            if (z2 > -0.04) { if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy); } else pen = false;
          }
          ctx.stroke();
        }

        // Coastlines; where a ring goes behind the globe it follows the edge
        ctx.beginPath();
        land.forEach(ring => {
          let n = 0; const at = ring.map(q => st.proj(q[0], q[1], q[2]));
          if (!at.some(q => q[2] > 0)) return;
          at.forEach(([sx, sy, z2]) => {
            if (z2 < 0) { const d = Math.hypot(sx - cx, sy - cy) || 1; sx = cx + (sx - cx) / d * rPx; sy = cy + (sy - cy) / d * rPx; }
            if (n++) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
          });
          ctx.closePath();
        });
        ctx.fillStyle = C.bg; ctx.fill(); ctx.strokeStyle = C.line2; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();

        // 3D elevated great-circle hairline arcs + crisp traveling comets
        awayArcs.forEach(ar => {
          if (ms(ar.hub.first) > curMs) return;
          const isSel = ar.idx === selHub;
          ctx.beginPath(); let pen = false;
          for (let i = 0; i < ar.curve.length; i++) {
            const [x, y, z] = ar.curve[i], [sx, sy, z2] = st.proj(x, y, z);
            if (z2 > 0 || Math.hypot(sx - cx, sy - cy) > rPx) { if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy); } else pen = false;
          }
          ctx.strokeStyle = ar.hub.remote ? C.amber : C.blue;
          ctx.globalAlpha = isSel || ar.hub.remote ? 0.88 : 0.28;
          ctx.lineWidth = isSel ? 1.85 : ar.hub.remote ? 1.45 : 0.95;
          ctx.stroke();
          ctx.globalAlpha = 1;
        });

        // Hub pins + minimalist labels
        let hoverHub = -1, bestD = 20;
        hubs.forEach((h, i) => {
          if (!h.home && ms(h.first) > curMs) return;
          const [x, y, z] = ll2xyz(h.lat, h.lon, 1.068), [sx, sy, z2] = st.proj(x, y, z);
          if (z2 < 0.04) return;
          const isSel = i === selHub;
          const r = h.home ? 6.0 : h.remote ? 4.4 : clamp(2.4 + Math.sqrt(h.n) * 0.45, 2.4, 5.8);
          if (isSel) {
            ctx.beginPath(); ctx.arc(sx, sy, r + 4.5, 0, Math.PI * 2);
            ctx.strokeStyle = C.amber; ctx.lineWidth = 1.4; ctx.setLineDash([3, 2.5]); ctx.stroke(); ctx.setLineDash([]);
          }
          ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2);
          if (h.home || h.remote) { ctx.fillStyle = C.amber; ctx.fill(); }
          else if (h.bg / h.n >= 0.5) { ctx.fillStyle = C.blue; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1; }
          else { ctx.fillStyle = C.bg; ctx.fill(); ctx.strokeStyle = C.blue; ctx.lineWidth = 1.6; ctx.stroke(); }

          if (st.ptrIn && !st.dragging) {
            const d = Math.hypot(st.ptrX - sx, st.ptrY - sy);
            if (d < bestD) { bestD = d; hoverHub = i; }
          }
          if (keyLabels.has(h.name) || isSel) {
            const nm = h.name.replace(', MA', '').replace(', CA', '').replace(', ON', '').replace('–Fort Worth, TX', '').replace(', SD/WY/NE', '').replace(', HI', '').replace('Greater ', '');
            const off = {
              'Greater Boston, MA': [r + 6, 3, 'left'],
              'SF Bay Area, CA': [-(r + 6), -5, 'right'],
              'Los Angeles, CA': [0, r + 11, 'center'],
              'Black Hills, SD/WY/NE': [0, -(r + 9), 'center'],
              'Dallas–Fort Worth, TX': [r + 6, 8, 'left'],
              'Honolulu, HI': [-(r + 5), 3, 'right'],
            }[h.name] || [r + 5, 3, 'left'];
            label3d(ctx, nm, sx + off[0], sy + off[1], isSel || h.remote ? C.amber : h.home ? C.fg : C.fg2, C.bg, off[2],
              (isSel || h.home || h.remote ? '600 ' : '500 ') + '11px -apple-system, BlinkMacSystemFont, sans-serif');
          }
        });
        if (hoverHub >= 0 && hoverHub !== selHub) { selHub = hoverHub; updateReadout(); st.wake(); }
      },
      onReset() {
        playing = false; replayFrac = 1;
        playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = '▶ Replay 270 days';
        updateReadout();
      },
    });

    const scRow = document.createElement('div');
    scRow.className = 'goog-scrub-row';
    scRow.innerHTML = `<span>${fmtDate(D.geo.firstLogin, false)}</span><input type="range" min="0" max="100" value="100" aria-label="270-day travel replay scrubber"><span data-gdate>Nov 23, 2026</span>`;
    ui.view.appendChild(scRow);
    const scInp = $('input', scRow), scDate = $('[data-gdate]', scRow);

    function updateReadout() {
      const curIso = new Date(t0Ms + replayFrac * (t1Ms - t0Ms)).toISOString().slice(0, 10);
      scInp.value = String(Math.round(replayFrac * 100));
      scDate.textContent = fmtDate(curIso);
      const h = hubs[selHub] || hubs[0];
      ui.out.innerHTML = playing
        ? `<span><strong>Replaying through ${fmtDate(curIso)}</strong> — Timeline: <strong>OFF</strong> (deleted May 2024)</span><span>2,058 logins · 67.5% in the background</span>`
        : `<span><strong>${esc(h.name)}</strong>: <span class="blue">${num(h.n)}</span> logins (${num(h.bg)} in the background, ${num(h.inter)} interactive) · ${esc(h.topApp)}</span><span>Google Maps on my phone: <span class="blue">1,019</span>, all in the background</span>`;
    }

    playBtn.addEventListener('click', () => {
      if (playing) { playing = false; playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = '▶ Replay 270 days'; }
      else { playing = true; if (replayFrac >= 0.99) replayFrac = 0; playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = '❚❚ Pause'; orbit.wake(); }
      updateReadout();
    });
    rstBtn.addEventListener('click', () => { orbit.reset(); orbit.onReset && orbit.onReset(); playing = false; replayFrac = 1; playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = '▶ Replay 270 days'; updateReadout(); });
    scInp.addEventListener('input', () => {
      playing = false; playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = '▶ Replay 270 days';
      replayFrac = Number(scInp.value) / 100; updateReadout(); orbit.wake();
    });
    updateReadout();

    fig._setAct = ds => {
      if (ds.hub) {
        const i = hubs.findIndex(h => h.name.toLowerCase().includes(ds.hub.toLowerCase()));
        if (i >= 0) {
          selHub = i; replayFrac = 1; playing = false;
          // Smoothly rotate the 3D globe directly to the requested hub!
          orbit.tYaw = (hubs[i].lon * Math.PI) / 180;
          orbit.tPitch = clamp((hubs[i].lat * Math.PI) / 180 * 0.85, -0.8, 0.95);
          playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = '▶ Replay 270 days';
        }
      }
      if (ds.replay === '1') {
        playing = true; replayFrac = 0;
        orbit.tYaw = -1.68; orbit.tPitch = 0.50;
        playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = '❚❚ Pause';
      }
      updateReadout(); orbit.wake();
    };
  }

  // ----------------------------------- Figure 7: 28 days by 24 hours, one dot an hour, its area the number of requests
  function figPings(fig, D) {
    const grid = D.accessLog.grid, daily = D.accessLog.daily, hr = D.accessLog.hourly, top = Math.max(...grid.flat().map(c => c[0]));
    const ui = shell(fig, [
      ['amber', L('mostly Chrome on Linux', '多为 Linux 上的 Chrome')],
      ['ink', L('mostly requests with no name', '多为没有署名的请求')],
      ['blue', L('mostly my Mac, phone and TV', '多为我的 Mac、手机和电视')],
    ], `<button type="button" data-sleep aria-pressed="false">${L('Only 2 to 7 am', '只看 2 点到 7 点')}</button>`);
    let sel = [5, 9], sleep = false, geo = null; const btn = $('[data-sleep]', ui.actions);
    function draw() {
      const w = width(ui.view), small = w < 480, x0 = small ? 40 : 48, cw = (w - x0 - 4) / 28, rh = small ? 15 : 16, y0 = 20, H = y0 + 24 * rh + 22, big = small ? 11 : 17; let s = '';
      s += rect(x0, y0 + 2 * rh, w - x0 - 4, 5 * rh, 'sleepband');
      for (const [q, l] of HOURS.slice(0, 4)) s += text(x0 - 6, y0 + (q + .5) * rh + 4, l, '', 'end');
      daily.forEach((d, i) => { if (i === 0 || i === 5 || i === 15 || i === 27) s += text(x0 + (i + .5) * cw, H - 5, fmtDate(d.d, false), '', i === 27 ? 'end' : i ? 'middle' : 'start'); });
      const dots = []; grid.forEach((day, i) => day.forEach((c, q) => { if (c[0]) dots.push([c[0], i, q, c]); })); dots.sort((a, b) => b[0] - a[0]);
      for (const [n, i, q, c] of dots) { const k = c[2] > n * .4 ? 'amber' : c[1] > n * .6 ? 'soft' : 'on', off = sleep && (q < 2 || q > 6); s += circle(x0 + (i + .5) * cw, y0 + (q + .5) * rh, Math.max(.9, Math.sqrt(n / top) * big), 'ping ' + k + (off ? ' off' : '')); }
      const [i, q] = sel, [n] = grid[i][q]; if (!sleep) s += circle(x0 + (i + .5) * cw, y0 + (q + .5) * rh, Math.max(4, Math.sqrt(n / top) * big + 2.5), 'pingsel');
      if (!sleep) { s += text(x0 + 5.5 * cw, 12, L('Nov 1: Linux', '11月1日：Linux'), 'amber', 'middle'); s += text(x0 + 9 * cw, 12, L('Nov 4–5: no name', '11月4–5日：没署名'), 'ink', 'start'); }
      geo = { x0, cw, y0, rh }; ui.view.innerHTML = svg(w, H, L('Requests in each hour of 28 days. Two bursts stand out, November 1 and November 4 to 5', '28 天里每小时的请求数。两处最突出：11月1日，11月4日到5日'), s); say();
    }
    function say() {
      if (sleep) { const part = a => pct(a.slice(2, 7).reduce((p, v) => p + v, 0) / a.reduce((p, v) => p + v, 0), 1); ui.out.innerHTML = `<span>${L(`Between 2 and 7 am: <span class="blue">${part(hr.human)}</span> of what the apps I use send in a day, and <strong>${part(hr.machine)}</strong> of what the nameless and Linux traffic sends.`, `凌晨 2 点到 7 点：我用的应用只发出全天的 <span class="blue">${part(hr.human)}</span>，没署名的和 Linux 的流量却有 <strong>${part(hr.machine)}</strong>。`)}</span>`; return; }
      const [i, q] = sel, [n, blank, lin, mac, mob] = grid[i][q];
      ui.out.innerHTML = `<span>${L(`<strong>${fmtDate(daily[i].d)}, ${hourLabel(q)}:</strong> ${num(n)} requests. Linux <span class="amber">${num(lin)}</span>, no name <span class="ink">${num(blank)}</span>, Mac <span class="blue">${num(mac)}</span>, phone and TV <span class="blue">${num(mob)}</span>.`, `<strong>${zhDay(daily[i].d)} ${q} 点：</strong>${num(n)} 次请求。Linux <span class="amber">${num(lin)}</span>，没署名 <span class="ink">${num(blank)}</span>，Mac <span class="blue">${num(mac)}</span>，手机和电视 <span class="blue">${num(mob)}</span>。`)}</span>`;
    }
    const setSleep = on => { sleep = on; btn.setAttribute('aria-pressed', String(on)); draw(); };
    btn.addEventListener('click', () => setSleep(!sleep));
    const pick = (x, y) => { if (!geo) return; const i = clamp(Math.floor((x - geo.x0) / geo.cw), 0, 27), q = clamp(Math.floor((y - geo.y0) / geo.rh), 0, 23); if (sleep || i !== sel[0] || q !== sel[1]) { sel = [i, q]; sleep = false; btn.setAttribute('aria-pressed', 'false'); draw(); } };
    ui.view.addEventListener('click', e => pick(...local(ui.view, e))); ui.view.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !sleep && settled(e)) pick(...local(ui.view, e)); });
    keys(ui.view, 'Requests by day and hour', d => { let n = clamp(sel[0] * 24 + sel[1] + d, 0, 671); sel = [Math.floor(n / 24), n % 24]; sleep = false; btn.setAttribute('aria-pressed', 'false'); draw(); });
    observe(ui.view, draw); draw();
    fig._setAct = ds => { if (ds.day) { const i = daily.findIndex(d => d.d === ds.day); if (i >= 0) sel = [i, clamp(Number(ds.hour || 12), 0, 23)]; } setSleep(ds.sleep === '1'); };
  }

  // ----------------------------------- Figure 7: Telescoping Geological Core Sample
  function figAccount(fig, D) {
    const horizons = [...D.account.horizons].reverse();
    let selL = 3, geo = null;

    const ui = shell(fig, [
      ['blue', 'Logs that reach further back'],
      ['amber', 'Last 28 days: 0.9% of the time, 94.2% of the rows'],
    ]);

    function draw() {
      const w = width(ui.view), x0 = 10, pw = w - x0 * 2;
      const top = 12, layerH = 28, gap = 24, H = top + horizons.length * (layerH + gap) + 4;
      let s = '';

      horizons.forEach((h, i) => {
        const y = top + i * (layerH + gap), isLast = i === horizons.length - 1, isSel = i === selL;
        if (!isLast) {
          const nextD = horizons[i + 1].days, frac = clamp(nextD / h.days, 0.018, 0.95);
          const slW = Math.max(8, pw * frac), slX = x0 + pw - slW, nextY = y + layerH + gap;
          s += `<polygon points="${f(slX)},${f(y + layerH)} ${f(x0 + pw)},${f(y + layerH)} ${f(x0 + pw)},${f(nextY)} ${f(x0)},${f(nextY)}" class="${i === horizons.length - 2 ? 'geo-lens amber' : 'geo-lens'}"/>`;
          s += rect(slX, y, slW, layerH, i === horizons.length - 2 ? 'bar amber' : 'bar on', 'rx="2" style="opacity:0.32"');
        }
        const barCls = isSel ? 'panel-box active' : 'panel-box';
        s += rect(x0, y, pw, layerH, barCls, `rx="4"${isLast && isSel ? ' style="stroke:var(--g-amber);fill:var(--g-amber-soft)"' : ''}`);
        const leftLbl = w < 440 ? trunc((window.zhT || String)(h.name), 24) : `${h.name} · ${h.span}`;
        const rightLbl = `${num(h.days)}d · ${num(h.rows)} rows`;
        s += text(x0 + 9, y + 18, leftLbl, isLast ? 'amber small' : isSel ? 'blue small' : 'strong small');
        s += text(x0 + pw - 9, y + 18, rightLbl, isLast ? 'amber small' : 'small ink', 'end');
      });

      geo = { top, step: layerH + gap, count: horizons.length };
      ui.view.innerHTML = svg(w, H, 'Four logs, each a close-up of the end of the one above. The last 28 days hold 94.2 percent of all rows', s);
      const h = horizons[selL];
      ui.out.innerHTML = `<span><strong>${esc(h.name)}</strong> (${esc(h.span)}): <span class="blue">${num(h.days)} days</span>, <span class="amber">${num(h.rows)} rows</span></span><span>${esc(h.note)}</span>`;
    }

    hover(ui.view, (x, y) => {
      if (!geo) return;
      const i = clamp(Math.floor((y - geo.top) / geo.step), 0, geo.count - 1);
      if (i !== selL) { selL = i; draw(); }
    });
    keys(ui.view, 'Retention layers of the archive', d => { selL = clamp(selL + d, 0, horizons.length - 1); draw(); });
    observe(ui.view, draw);
    draw();

    fig._setAct = ds => {
      if (ds.layer !== undefined) selL = clamp(Number(ds.layer), 0, horizons.length - 1);
      draw();
    };
  }

  // ----------------------------------------------------------------- boot
  const load = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  // Without the coastlines the globe still has its grid, places and lines.
  const ready = Promise.all([load(first.dataset.src), load(first.dataset.src.replace('overview', 'land')).catch(() => [])])
    .then(([D, land]) => { D.land = land; return D; })
    .then(D => window.inTurns(Object.entries({
      'goog-rows': figRows,
      'goog-ads': figAds,
      'goog-culture': figCulture,
      'goog-rhythm': figRhythm,
      'goog-sessions': figSessions,
      'goog-geo': figGeo,
      'goog-pings': figPings,
      'goog-account': figAccount,
    }), ([id, fn]) => {
      const fig = document.getElementById(id);
      if (fig) fn(fig, D);
    }))
    .catch(() => {
      all('figure.goog').forEach(fig => { if (!$('.goog-body', fig)) window.figureFailed(fig); });
    });
  // A press before the figures are drawn scrolls there at once and is carried out when they are.
  all('a.act[href^="#goog-"]').forEach(a => a.addEventListener('click', async ev => {
    const fig = $(a.getAttribute('href'));
    if (!fig) return;
    ev.preventDefault();
    fig.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
    await ready; heldAt = lastAt;
    if (fig._setAct) fig._setAct(a.dataset);
  }));
})();
