/* The figures of "Reading the whole NBA in 2.76 million rows": drawn on canvas, without a library.
   Wembanyama is red and LeBron James gold in all of them. */
(function () {
  'use strict';

  const ROOT_FIGS = ['nba-league', 'nba-shots', 'nba-impact', 'nba-archetypes', 'nba-cap'];
  if (!document.getElementById(ROOT_FIGS[0])) return;

  // ----------------------------------------------------------------- helpers
  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normKey = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();
  const isLeBron = nm => normKey(nm) === 'lebron james';
  const isWemby = nm => normKey(nm) === 'victor wembanyama';
  const sgn = (v, d = 1) => v == null || Number.isNaN(v) ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Number(v)).toFixed(d)}`;
  const fmtInt = v => Math.round(Number(v || 0)).toLocaleString('en-US');
  const lastName = s => { const p = String(s || '').replace(/ (Jr\.?|II|III)$/, '').trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : p[0] || ''; };
  const shortName = s => {
    const map = {
      'Shai Gilgeous-Alexander': 'SGA', 'Karl-Anthony Towns': 'KAT', 'Giannis Antetokounmpo': 'Giannis',
      'Victor Wembanyama': 'Wembanyama', 'LeBron James': 'LeBron', 'Jaren Jackson Jr.': 'JJJ',
      'Nickeil Alexander-Walker': 'NAW', 'Trey Murphy III': 'Trey Murphy',
    };
    return map[s] || lastName(s);
  };
  const fmtHeight = inches => {
    if (!inches) return '—';
    const ft = Math.floor(inches / 12), rem = Math.round(inches - ft * 12);
    return rem === 12 ? `${ft + 1}'0"` : `${ft}'${rem}"`;
  };
  const touchOnly = window.matchMedia && window.matchMedia('(hover: none)').matches;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function theme(fig) {
    const cs = getComputedStyle(fig);
    const get = (k, fb) => cs.getPropertyValue(k).trim() || fb;
    return {
      bg: get('--bg', '#ffffff'),
      subtle: get('--subtle', '#f3f3f2'),
      fg: get('--fg', '#282828'),
      fg2: get('--fg-2', '#504945'),
      fg3: get('--fg-3', '#676767'),
      line: get('--line', '#e6e5e3'),
      line2: get('--line-2', '#cfcecb'),
      blue: get('--n-blue', '#0155bf'),
      teal: get('--n-teal', '#087353'),
      amber: get('--n-amber', '#8a5700'),
      gold: get('--n-gold', '#8a5700'),
      red: get('--n-red', '#ad2111'),
      slate: get('--n-slate', '#647080'),
      purple: get('--n-purple', '#6d52b3'),
      wood: get('--n-wood', '#faf6ee'),
      woodLine: get('--n-wood-line', '#dfd5c2'),
      sans: get('--font-sans', 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'),
      mono: get('--font-mono', '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace'),
    };
  }

  function rgba(hex, a) {
    if (!hex || !hex.startsWith('#')) return hex || `rgba(40,40,40,${a})`;
    const h = hex.length === 4
      ? [parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16), parseInt(hex[3] + hex[3], 16)]
      : [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    return `rgba(${h[0]},${h[1]},${h[2]},${a})`;
  }

  function mixHex(c1, c2, t) {
    const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const a = p(c1), b = p(c2), u = clamp(t, 0, 1);
    return `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;
  }

  function shadeRgb(rgbStr, factor) {
    const m = rgbStr.match(/\d+/g);
    if (!m) return rgbStr;
    return `rgb(${clamp(Math.round(+m[0] * factor), 0, 255)},${clamp(Math.round(+m[1] * factor), 0, 255)},${clamp(Math.round(+m[2] * factor), 0, 255)})`;
  }

  function thermalXpts(v) {
    const u = clamp((v - 0.72) / (1.38 - 0.72), 0, 1);
    const stops = [
      [0.00, '#4f6d8a'],
      [0.32, '#5e9699'],
      [0.56, '#7cb376'],
      [0.74, '#e0a538'],
      [0.88, '#d95f2e'],
      [1.00, '#b51d17'],
    ];
    for (let i = 0; i < stops.length - 1; i++) {
      if (u <= stops[i + 1][0]) {
        return mixHex(stops[i][1], stops[i + 1][1], (u - stops[i][0]) / (stops[i + 1][0] - stops[i][0]));
      }
    }
    return 'rgb(181,29,23)';
  }

  function deltaColor(d) {
    const u = clamp((d + 12) / 24, 0, 1);
    if (u < 0.5) return mixHex('#1855b5', '#ded8cc', u * 2);
    return mixHex('#ded8cc', '#c2231b', (u - 0.5) * 2);
  }

  // Royal-gold diamond crown marker for LeBron James across all 5 figures
  function drawGoldDiamond(ctx, x, y, r, C, active = false) {
    if (active) {
      ctx.beginPath(); ctx.arc(x, y, r + 5.5, 0, Math.PI * 2);
      ctx.fillStyle = rgba(C.gold, 0.14); ctx.fill();
      ctx.strokeStyle = rgba(C.gold, 0.58); ctx.lineWidth = 1.3; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(x, y, r + 3.8, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(C.gold, 0.42); ctx.lineWidth = 1.1; ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.18);
    ctx.lineTo(x + r * 1.12, y);
    ctx.lineTo(x, y + r * 1.18);
    ctx.lineTo(x - r * 1.12, y);
    ctx.closePath();
    ctx.fillStyle = C.gold;
    ctx.fill();
    ctx.strokeStyle = active ? C.fg : C.bg;
    ctx.lineWidth = active ? 1.7 : 1.3;
    ctx.stroke();
  }

  // Crisp directional arrowhead helper
  function drawArrowHead(ctx, x0, y0, x1, y1, col, size = 5.5) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
    if (len < 6) return;
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - Math.cos(ang - 0.48) * size, y1 - Math.sin(ang - 0.48) * size);
    ctx.lineTo(x1 - Math.cos(ang + 0.48) * size, y1 - Math.sin(ang + 0.48) * size);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }

  function makeShell(fig, legItems, actionsHtml = '') {
    const body = $('.nba-body', fig) || fig.insertBefore(document.createElement('div'), $('figcaption', fig));
    body.className = 'nba-body';
    body.innerHTML = `<div class="nba-head"><div class="nba-legend"></div><div class="nba-actions pills">${actionsHtml}</div></div><div class="nba-subpills pills" hidden></div><div class="nba-view"></div><p class="nba-readout" aria-live="polite"></p>`;
    fig.classList.add('ready');
    const legendEl = $('.nba-legend', body);
    const setLegend = items => {
      legendEl.innerHTML = items.map(([c, l, mark]) => `<span class="${c}"><i aria-hidden="true"${mark ? ` style="background:${mark}"` : ''}></i>${esc(l)}</span>`).join('');
    };
    setLegend(legItems);
    // Announce what a button or link changed, not every point the pointer crosses.
    const view = $('.nba-view', body), out = $('.nba-readout', body);
    view.addEventListener('pointerenter', () => out.setAttribute('aria-live', 'off'));
    view.addEventListener('pointerleave', () => out.setAttribute('aria-live', 'polite'));
    return {
      body, head: $('.nba-head', body), legend: legendEl, setLegend,
      actions: $('.nba-actions', body), subpills: $('.nba-subpills', body),
      view, out,
    };
  }

  function observeWidth(el, fn) {
    let prev = 0;
    if (typeof ResizeObserver === 'undefined') return;
    new ResizeObserver(es => {
      const w = Math.round(es[0].contentRect.width);
      if (w > 0 && Math.abs(w - prev) >= 3) { prev = w; fn(w); }
    }).observe(el);
  }

  // Slide a label back inside the canvas. ctx.cssW is its width in CSS pixels.
  function clampLabelX(ctx, txt, x, align) {
    if (!ctx.cssW) return x;
    const w = ctx.measureText(txt).width;
    const off = align === 'center' ? w / 2 : align === 'right' ? w : 0;
    return Math.max(2, Math.min(ctx.cssW - 2 - w, x - off)) + off;
  }

  // No label on the canvas is smaller than this, whatever size it asks for.
  const readable = font => font.replace(/([\d.]+)px/, (_, n) => `${Math.max(+n, 11)}px`);

  function labelCanvas(ctx, txt, x, y, fill, bg, align = 'left', font = '500 11px Inter, -apple-system, sans-serif') {
    ctx.font = readable(font);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    x = clampLabelX(ctx, txt, x, align);
    if (bg && bg !== 'transparent') {
      const { lineWidth, strokeStyle } = ctx;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = bg;
      ctx.strokeText(txt, x, y);
      ctx.lineWidth = lineWidth; ctx.strokeStyle = strokeStyle;
    }
    ctx.fillStyle = fill;
    ctx.fillText(txt, x, y);
  }

  function createLabelPlacer(padX = 4, padY = 2) {
    const boxes = [];
    return {
      tryPlace(ctx, txt, x, y, align, font, force = false) {
        ctx.font = readable(font);
        if (!force && Math.abs(clampLabelX(ctx, txt, x, align) - x) > 1) return false;
        x = clampLabelX(ctx, txt, x, align);
        const w = ctx.measureText(txt).width + padX * 2;
        const h = 13 + padY * 2;
        const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w + padX : x - padX;
        const top = y - h / 2;
        if (!force) {
          for (let i = 0; i < boxes.length; i++) {
            const b = boxes[i];
            if (left < b.r && left + w > b.l && top < b.b && top + h > b.t) return false;
          }
        }
        boxes.push({ l: left, r: left + w, t: top, b: top + h });
        return true;
      },
      reserve(l, t, r, b) { boxes.push({ l, r, t, b }); },
      // The same candidate spots, those that cover the fewest dots first.
      clearest(ctx, txt, cands, font, dots) {
        ctx.font = readable(font);
        const w = ctx.measureText(txt).width;
        const covered = ([x, y, al]) => {
          const l = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
          return dots.filter(d => d.x + d.r > l && d.x - d.r < l + w && d.y + d.r > y - 7 && d.y - d.r < y + 7).length;
        };
        return cands.map(c => [covered(c), c]).sort((a, b) => a[0] - b[0]).map(c => c[1]);
      },
      // The first candidate spot that fits. A forced label takes its first spot if none does.
      pick(ctx, txt, cands, font, force = false) {
        const spot = cands.find(([x, y, al]) => this.tryPlace(ctx, txt, x, y, al, font));
        if (spot || !force) return spot || null;
        this.tryPlace(ctx, txt, ...cands[0], font, true);
        return cands[0];
      },
    };
  }

  // On a narrow canvas the right-hand panel is drawn below the main one.
  const isNarrow = w => w < 580;
  function beginSidePanel(ctx, C, W, leftW, mainH) {
    ctx.save();
    const narrow = isNarrow(W);
    if (narrow) ctx.translate(0, mainH + 14);
    ctx.beginPath();
    if (narrow) { ctx.moveTo(0, -8); ctx.lineTo(W, -8); } else { ctx.moveTo(leftW + 2, 12); ctx.lineTo(leftW + 2, mainH - 12); }
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.stroke();
    return narrow ? 4 : leftW + 14;
  }

  function convexHull(pts) {
    if (pts.length <= 3) return pts.slice();
    const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const p of s) {
      while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (let i = s.length - 1; i >= 0; i--) {
      const p = s[i];
      while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop();
      hi.push(p);
    }
    lo.pop(); hi.pop();
    return lo.concat(hi);
  }

  function drawSmoothHull(ctx, pts, padPx = 11) {
    if (pts.length < 3) return;
    const hull = convexHull(pts);
    if (hull.length < 3) return;
    let cx = 0, cy = 0;
    hull.forEach(p => { cx += p[0]; cy += p[1]; });
    cx /= hull.length; cy /= hull.length;
    const exp = hull.map(p => {
      const dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy) || 1;
      return [p[0] + (dx / d) * padPx, p[1] + (dy / d) * padPx];
    });
    const n = exp.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p0 = exp[(i - 1 + n) % n], p1 = exp[i], p2 = exp[(i + 1) % n], p3 = exp[(i + 2) % n];
      if (i === 0) ctx.moveTo(p1[0], p1[1]);
      ctx.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
        p2[0], p2[1]
      );
    }
    ctx.closePath();
  }

  // Reusable HiDPI 3D orbital stage directly on open paper
  function createOrbitStage(fig, parent, opts) {
    const stage = document.createElement('div');
    stage.className = 'nba-3d-stage';
    if (opts.height) stage.style.height = opts.height + 'px';
    stage.innerHTML = `<canvas role="img" aria-label="${esc(opts.label)}"></canvas>`;
    const hint = document.createElement('p');
    hint.className = 'nba-hint';
    hint.textContent = opts.hint || 'Drag to turn · double-click to reset';
    parent.append(stage, hint);
    const cv = $('canvas', stage);
    const ctx = cv.getContext('2d');

    const st = {
      yaw: opts.yaw, pitch: opts.pitch, zoom: opts.zoom || 1,
      tYaw: opts.yaw, tPitch: opts.pitch, tZoom: opts.zoom || 1,
      dragging: false, ptrIn: false, ptrX: -999, ptrY: -999,
      cw: 760, ch: opts.height || 364, tSec: 0, visible: true, raf: 0, lastTs: 0,
      canvas: cv, ctx, stage, hint,
      reset() {
        st.tYaw = opts.yaw; st.tPitch = opts.pitch; st.tZoom = opts.zoom || 1;
        st.wake();
      },
      proj(x, y, z) {
        const cosY = Math.cos(st.yaw), sinY = Math.sin(st.yaw);
        const cosP = Math.cos(st.pitch), sinP = Math.sin(st.pitch);
        const baseScale = st.cw < 480 ? Math.min(opts.scaleFactor || 0.42, 0.34) : (opts.scaleFactor || 0.42);
        const sc = Math.min(st.cw, st.ch) * baseScale * st.zoom;
        const fov = 4.8, camD = 4.8;
        const cx = st.cw * (opts.cxFrac || 0.50), cy = st.ch * (opts.cyFrac || 0.54);
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
        const p = fov / Math.max(0.85, camD - z2);
        return [cx + x1 * sc * p, cy - y2 * sc * p, z2, p, sc];
      },
      // The largest zoom that keeps every point of opts.fit inside the stage at this angle.
      fitZoom() {
        st.zoom = 1;
        const cx = st.cw * (opts.cxFrac || 0.50), cy = st.ch * (opts.cyFrac || 0.54);
        return Math.min(1.4, ...opts.fit.map(q => {
          const [x, y] = st.proj(...q), dx = x - cx, dy = y - cy;
          return Math.min((dx < 0 ? cx - 6 : st.cw - cx - 6) / Math.max(1, Math.abs(dx)), (dy < 0 ? cy - 24 : st.ch - cy - 8) / Math.max(1, Math.abs(dy)));
        }));
      },
      renderOnce() {
        if (opts.fit) st.zoom = st.tZoom = st.fitZoom();
        const C = theme(fig);
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.cssW = st.cw;
        ctx.clearRect(0, 0, st.cw, st.ch);
        opts.draw(ctx, st, C);
      },
      wake() {
        if (!st.raf) { st.lastTs = 0; st.raf = requestAnimationFrame(loop); }
      },
    };

    function resize() {
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      st.cw = Math.max(280, Math.round(r.width));
      st.ch = Math.max(240, Math.round(r.height));
      cv.width = Math.round(st.cw * dpr);
      cv.height = Math.round(st.ch * dpr);
      st.renderOnce();
    }

    function loop(ts) {
      st.raf = 0;
      if (!st.visible && !(opts.keepAlive && opts.keepAlive())) return;
      if (!st.lastTs) st.lastTs = ts;
      const dt = Math.min(0.05, (ts - st.lastTs) / 1000);
      st.lastTs = ts;
      st.tSec += dt;
      st.yaw += (st.tYaw - st.yaw) * 0.12;
      st.pitch += (st.tPitch - st.pitch) * 0.12;
      st.zoom += (st.tZoom - st.zoom) * 0.12;
      const active = opts.tick ? opts.tick(dt, st) : false;
      st.renderOnce();
      const moving = Math.abs(st.tYaw - st.yaw) > 1e-4 || Math.abs(st.tPitch - st.pitch) > 1e-4 || Math.abs(st.tZoom - st.zoom) > 1e-4;
      if (active || moving || st.dragging) {
        st.raf = requestAnimationFrame(loop);
      }
    }

    let lx = 0, ly = 0, downX = 0, downY = 0;
    stage.addEventListener('pointerdown', ev => {
      st.dragging = true; lx = downX = ev.clientX; ly = downY = ev.clientY;
      try { stage.setPointerCapture(ev.pointerId); } catch {}
      st.wake();
    });
    stage.addEventListener('pointermove', ev => {
      const r = stage.getBoundingClientRect();
      st.ptrX = ev.clientX - r.left; st.ptrY = ev.clientY - r.top; st.ptrIn = true;
      if (st.dragging) {
        const dx = ev.clientX - lx, dy = ev.clientY - ly;
        lx = ev.clientX; ly = ev.clientY;
        st.tYaw -= dx * 0.0068;
        st.tPitch = clamp(st.tPitch + dy * 0.0058, opts.minPitch ?? 0.06, opts.maxPitch ?? 1.54);
      }
      st.wake();
    });
    const endDrag = ev => {
      const wasClick = st.dragging && Math.hypot(ev.clientX - downX, ev.clientY - downY) < 5;
      st.dragging = false;
      if (wasClick && opts.onClick) {
        const r = stage.getBoundingClientRect();
        opts.onClick(ev.clientX - r.left, ev.clientY - r.top, st);
      }
      st.wake();
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', () => { st.dragging = false; st.ptrIn = false; });
    stage.addEventListener('pointerleave', () => { st.dragging = false; st.ptrIn = false; st.wake(); });
    stage.addEventListener('dblclick', () => { st.reset(); if (opts.onReset) opts.onReset(); });

    observeWidth(stage, resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        st.visible = es[0].isIntersecting;
        if (st.visible) st.wake();
      }, { threshold: 0.02 }).observe(fig);
    }

    resize();
    st.wake();
    return st;
  }

  function create2DStage(fig, parent, opts) {
    const stage = document.createElement('div');
    stage.className = 'nba-canvas-stage';
    if (opts.height) stage.style.height = opts.height + 'px';
    stage.innerHTML = `<canvas role="img" aria-label="${esc(opts.label)}"></canvas>`;
    parent.appendChild(stage);
    const cv = $('canvas', stage);
    const ctx = cv.getContext('2d');
    const st = {
      cw: 760, ch: opts.height || 348, ptrX: -999, ptrY: -999, ptrIn: false,
      raf: 0, lastTs: 0, tSec: 0, canvas: cv, ctx, stage,
      renderOnce() {
        const C = theme(fig);
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.cssW = st.cw;
        ctx.clearRect(0, 0, st.cw, st.ch);
        opts.draw(ctx, st, C);
      },
      wake() {
        if (!st.raf) { st.lastTs = 0; st.raf = requestAnimationFrame(loop); }
      },
    };
    function resize() {
      if (opts.heightFor) stage.style.height = opts.heightFor(stage.getBoundingClientRect().width) + 'px';
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      st.cw = Math.max(280, Math.round(r.width));
      st.ch = Math.max(240, Math.round(r.height));
      cv.width = Math.round(st.cw * dpr);
      cv.height = Math.round(st.ch * dpr);
      st.renderOnce();
    }
    st.resize = resize;
    function loop(ts) {
      st.raf = 0;
      if (!st.lastTs) st.lastTs = ts;
      const dt = Math.min(0.05, (ts - st.lastTs) / 1000);
      st.lastTs = ts;
      st.tSec += dt;
      const keep = opts.tick ? opts.tick(dt, st) : false;
      st.renderOnce();
      if (keep) st.raf = requestAnimationFrame(loop);
    }
    stage.addEventListener('pointermove', ev => {
      const r = stage.getBoundingClientRect();
      st.ptrX = ev.clientX - r.left; st.ptrY = ev.clientY - r.top; st.ptrIn = true;
      if (opts.onMove) opts.onMove(st.ptrX, st.ptrY, st);
      st.wake();
    });
    stage.addEventListener('pointerleave', () => {
      st.ptrIn = false;
      if (opts.onLeave) opts.onLeave(st);
      st.wake();
    });
    stage.addEventListener('click', ev => {
      const r = stage.getBoundingClientRect();
      const px = ev.clientX - r.left, py = ev.clientY - r.top;
      if (opts.onTap) opts.onTap(px, py, st);
      if (opts.onClick) opts.onClick(px, py, st);
      st.wake();
    });
    observeWidth(stage, resize);
    resize();
    return st;
  }

  // =========================================================================
  // FIGURE 1: A player with the name taken off. Who is it?
  // =========================================================================
  function mountGuess(fig, D) {
    const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => (zh ? cn : en), T = s => (window.zhT ? window.zhT(s) : s);
    const KNOWN = ['Nikola Jokić', 'LeBron James', 'Stephen Curry', 'Luka Dončić', 'Kevin Durant', 'Rudy Gobert', 'Giannis Antetokounmpo', 'Victor Wembanyama', 'Shai Gilgeous-Alexander', 'Joel Embiid', 'Karl-Anthony Towns',
      'Chet Holmgren', 'James Harden', 'Kawhi Leonard', 'Anthony Edwards', 'Klay Thompson', 'Draymond Green', 'Jalen Brunson', 'Bam Adebayo', 'Russell Westbrook', 'Alperen Sengun', 'Brook Lopez', 'Jimmy Butler III', 'Zion Williamson',
      'Cooper Flagg', 'Devin Booker', 'Paul George', 'Donovan Mitchell', 'LaMelo Ball', 'Josh Hart', 'Cade Cunningham', 'Duncan Robinson', 'Al Horford'];
    const pool = KNOWN.map(n => D.players.find(p => p.name === n)).filter(Boolean), by = n => pool.find(p => p.name === n);
    const group = p => D.clusters.find(c => c.id === p.cid), gap = (a, b) => Math.hypot(...a.radar.map((v, i) => v - b.radar[i]));
    const AXES = [L('Height', '身高'), L('Time on the ball', '持球时间'), L('Drives', '突破'), L('Threes', '三分'), L('Screens', '掩护'), L('Blocks and rim', '盖帽护筐')];
    const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // The first two are set, and their wrong answers too. After that the wrong answers play clearly differently.
    const rounds = [['Nikola Jokić', ['Stephen Curry', 'Rudy Gobert', 'Kevin Durant']], ['LeBron James', ['James Harden', 'Draymond Green', 'Victor Wembanyama']]]
      .filter(([n, no]) => by(n) && no.every(by)).map(([n, no]) => [by(n), no.map(by)]);
    mix(pool.filter(p => !rounds.some(r => r[0] === p))).forEach(p => rounds.push([p, mix(pool.filter(q => q !== p && gap(p, q) > 45)).slice(0, 3)]));

    fig.classList.add('ready');
    const body = $('.nba-body', fig);
    body.innerHTML = `<div data-no-zh><p class="q-say ng-ask"></p><div class="ng-bars"></div><div class="q-bar ng-pick"></div><p class="q-say ng-told" role="status"></p><p class="q-label ng-tally"></p></div>`;
    const ask = $('.ng-ask', body), bars = $('.ng-bars', body), bar = $('.ng-pick', body), told = $('.ng-told', body), tally = $('.ng-tally', body);
    let at = 0, done = false, right = 0, played = 0;

    function draw() {
      const p = rounds[at][0], g = group(p), W = Math.max(280, bars.clientWidth || 280), narrow = W < 560, left = narrow ? 104 : 140, w = W - left - 34, row = 32, H = AXES.length * row + 26;
      const word = (x, y, t, fill, anchor = 'start', size = 13) => `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-size="${size}">${t}</text>`;
      let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(AXES.map((a, i) => `${a} ${Math.round(p.radar[i])}`).join(', '))}">`;
      AXES.forEach((a, i) => {
        const y = i * row + row / 2, v = clamp(p.radar[i], 0, 100), x = left + v / 100 * w;
        s += word(0, y + 4.5, a, '#5f5c59') + `<rect x="${left}" y="${y - 5}" width="${w}" height="10" fill="#f1f0ee"/><rect x="${left}" y="${y - 5}" width="${Math.max(2, v / 100 * w).toFixed(1)}" height="10" fill="${done && isLeBron(p.name) ? '#8a5700' : '#0155bf'}"/>`;
        if (done) s += `<path d="M${(left + g.radar[i] / 100 * w).toFixed(1)} ${y - 9}V${y + 9}" stroke="#282828" stroke-width="2"/>`;
        s += word(W, y + 4.5, Math.round(v), '#282828', 'end');
      });
      s += word(left, H - 5, L('lowest of 327', '327 人里最低'), '#757270', 'start', 12) + word(left + w, H - 5, L('highest', '最高'), '#757270', 'end', 12);
      bars.innerHTML = s + '</svg>';
    }

    function deal(focus) {
      const [p, no] = rounds[at];
      done = false;
      ask.textContent = at ? L('And this one?', '那这一位呢？') : L('This is one of the 327 players, with the name taken off. Who is it?', '这是 327 名球员里的一位，名字遮住了。是谁？');
      bar.innerHTML = mix([p, ...no]).map(q => `<button type="button" class="q-btn" data-name="${esc(q.name)}">${esc(T(q.name))}</button>`).join('');
      told.textContent = '';
      draw();
      if (focus) bar.firstChild.focus({ preventScroll: true });
    }

    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (!b.dataset.name) { at = (at + 1) % rounds.length; deal(true); return; }
      const p = rounds[at][0], g = group(p), ok = b.dataset.name === p.name, mates = g.top.filter(n => n !== p.name).slice(0, 3).map(T);
      done = true; played++; if (ok) right++;
      draw();
      told.textContent = L(`${ok ? 'Yes' : 'No'}, it’s ${p.name}. My grouping put ${shortName(p.name)} with ${mates[0]}, ${mates[1]} and ${mates[2]}. The black marks are that group’s average.`,
        `${ok ? '对' : '不对'}，是${T(p.name)}。分组的时候，他和${mates[0]}、${mates[1]}、${mates[2]}在同一组。黑色竖线是这一组的平均值。`);
      tally.textContent = L(`${right} of ${played} right`, `猜对 ${right}/${played}`);
      bar.innerHTML = `<button type="button" class="q-go">${L('Another player', '换一位')}</button>`;
      bar.firstChild.focus({ preventScroll: true });
    });
    deal(false);
    observeWidth(bars, draw);
  }

  // =========================================================================
  // FIGURE 2: The Geometry Flipped — Elastic Win-Luck Vectors, 12-Year Reversal
  //           & Synergy Yield (highlighting SAS, BOS, and LeBron's 17-5 PHI!)
  // =========================================================================
  function mountLeague(fig, D) {
    let tab = 'eff';
    let luckView = false;
    let snapBlend = 0;
    let selTeam = 'SAS';
    let hoverTeam = null;
    let selHist = D.history.length - 1;
    let selSyn = 2;
    let hits = [];

    const ui = makeShell(fig, [
      ['teal', 'Strong team'],
      ['red', 'More wins than expected'],
      ['blue', 'Fewer'],
      ['gold', '★ LeBron (PHI)'],
    ], `<button type="button" data-tab="eff" aria-pressed="true">Teams</button><button type="button" data-tab="hist" aria-pressed="false">12 years</button><button type="button" data-tab="syn" aria-pressed="false">Play types</button><button type="button" class="accent" data-luck aria-pressed="false">Show luck</button>`);

    const tabBtns = all('[data-tab]', ui.actions);
    const luckBtn = $('[data-luck]', ui.actions);

    function setTab(next) {
      tab = next;
      tabBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
      luckBtn.hidden = tab !== 'eff';
      if (tab === 'eff') {
        ui.setLegend([
          ['teal', 'Strong team'],
          ['red', 'More wins than expected'],
          ['blue', 'Fewer'],
          ['gold', '★ LeBron (PHI)'],
        ]);
      } else if (tab === 'hist') {
        const h0 = D.history[0], hL = D.history[D.history.length - 1];
        ui.setLegend([
          ['blue', `Threes tried per game (${h0.fg3a} → ${hL.fg3a})`],
          ['ink', `Points per 100 (${h0.ortg} → ${hL.ortg})`],
          ['teal', `Offensive rebounds (${h0.orb} → ${hL.orb})`],
        ]);
      } else {
        ui.setLegend([
          ['ink', 'League average'],
          ['blue', 'Best player at it'],
        ]);
      }
      updateReadout();
      stage.wake();
    }

    tabBtns.forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
    luckBtn.addEventListener('click', () => {
      luckView = !luckView;
      luckBtn.setAttribute('aria-pressed', String(luckView));
      luckBtn.textContent = luckView ? 'Hide luck' : 'Show luck';
      updateReadout();
      stage.wake();
    });

    const teams = () => D.teams_2027 || [];
    const getTeam = abbr => teams().find(t => t.abbr === abbr) || teams()[0];

    function teamColor(t, C) {
      if (t.win_diff >= 2.2) return C.red;
      if (t.win_diff <= -1.8) return C.blue;
      if (t.net >= 5) return C.teal;
      return C.slate;
    }

    function updateReadout() {
      if (tab === 'eff') {
        const t = getTeam(hoverTeam || selTeam);
        const luckCls = t.win_diff >= 2.2 ? 'red' : t.win_diff <= -1.8 ? 'blue' : 'teal';
        const lu = t.abbr === 'PHI'
          ? 'With LeBron on the floor: +3.6 per 100'
          : (t.lineup ? `Top five: ${t.lineup.split(' - ').map(shortName).join('–')} (${sgn(t.lineup_net, 1)})` : `${t.rim_3}% Rim+3`);
        ui.out.innerHTML = `<span><strong>${esc(t.name)}</strong> won ${t.w} of ${t.w + t.l}. It played like a team with <strong>${t.exp_w.toFixed(1)}</strong> wins (<span class="${luckCls}">${sgn(t.win_diff, 1)}</span>) · <span class="${t.net >= 0 ? 'teal' : 'red'}">${sgn(t.net, 1)}</span> per 100 possessions · Team EPM ${sgn(t.team_epm, 2)}</span><span class="mono">${esc(lu)}</span>`;
      } else if (tab === 'hist') {
        const h = D.history[selHist] || D.history[D.history.length - 1];
        const note = h.season === '2020-21' ? 'The last low before rebounds climbed' : h.season === '2026-27' ? 'Since 2015–16, 57% more threes' : '';
        ui.out.innerHTML = `<span><strong>${esc(h.season)}</strong> · <span class="blue">${h.fg3a} threes a game</span> (${h.three_par}% of shots) · <strong>${h.ortg}</strong> points per 100 · <span class="teal">${h.orb} offensive rebounds</span></span><span class="mono">${esc(note)}</span>`;
      } else {
        const s = D.synergy[selSyn] || D.synergy[0];
        const top = (s.leaders || []).slice(0, 2).map(l => `${shortName(l.name)} ${l.ppp.toFixed(3)} (${l.poss})`).join(' · ');
        ui.out.innerHTML = `<span><strong>${esc(playName(s.type))}</strong> · <strong>${s.ppp.toFixed(3)}</strong> points per play over ${fmtInt(s.poss)} plays · ${s.fg}% made · ${s.tov}% turned over</span><span class="mono">Best: <span class="blue">${esc(top)}</span></span>`;
      }
    }

    const PLAYS = { Cut: 'Cut', Transition: 'Transition', OffRebound: 'Putback', PRRollMan: 'Roll man', Spotup: 'Spot-up', Postup: 'Post-up', OffScreen: 'Off a screen', Handoff: 'Handoff', Isolation: 'Isolation', PRBallHandler: 'Ball handler' };
    const playName = t => PLAYS[t] || t;

    const PRIORITY_TEAMS = new Set(['SAS', 'BOS', 'MIN', 'DET', 'HOU', 'NYK', 'OKC', 'PHI', 'DEN', 'LAL', 'CHA', 'SAC', 'WAS', 'ORL']);

    const stage = create2DStage(fig, ui.view, {
      height: 344,
      label: 'Interactive NBA team efficiency, win-luck drift, 12-year tactical reversal, and Synergy play-type yield',
      tick(dt) {
        const target = luckView ? 1 : 0;
        const diff = target - snapBlend;
        if (Math.abs(diff) > 0.002) {
          snapBlend += diff * Math.min(1, dt * 7.8);
          return true;
        }
        snapBlend = target;
        return false;
      },
      draw(ctx, st, C) {
        const W = st.cw, H = st.ch;
        hits = [];
        if (tab === 'eff') {
          const pad = { l: 42, r: 22, t: 18, b: 36 };
          const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
          const xMin = 104, xMax = 125.5, yMin = 103.5, yMax = 123.5;
          const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
          const sy = v => pad.t + ((v - yMin) / (yMax - yMin)) * ph;

          ctx.save();
          ctx.beginPath(); ctx.rect(pad.l, pad.t, pw, ph); ctx.clip();
          [-10, -5, 0, 5, 10].forEach(net => {
            ctx.beginPath(); ctx.moveTo(sx(xMin), sy(xMin - net)); ctx.lineTo(sx(xMax), sy(xMax - net));
            ctx.strokeStyle = net === 0 ? C.line2 : C.line;
            ctx.lineWidth = net === 0 ? 1.1 : 0.8;
            ctx.setLineDash(net === 0 ? [4, 4] : [2, 4]); ctx.stroke();
          });
          ctx.setLineDash([]);
          ctx.restore();

          ctx.strokeStyle = C.line; ctx.lineWidth = 0.7;
          [108, 112, 116, 120, 124].forEach(x => {
            const px = sx(x);
            ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
            labelCanvas(ctx, String(x), px, pad.t + ph + 13, C.fg3, C.bg, 'center', `400 9.5px ${C.mono}`);
          });
          [106, 110, 114, 118, 122].forEach(y => {
            const py = sy(y);
            ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py); ctx.stroke();
            labelCanvas(ctx, String(y), pad.l - 7, py, C.fg3, C.bg, 'right', `400 9.5px ${C.mono}`);
          });

          labelCanvas(ctx, 'Points scored per 100 possessions →', pad.l + pw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);
          labelCanvas(ctx, 'Better defense ↑', pad.l + 4, pad.t + 8, C.fg3, C.bg, 'left', `500 11px ${C.sans}`);

          const list = teams();
          const activeAbbr = hoverTeam || selTeam;
          const hovering = Boolean(hoverTeam);

          // Elastic luck comet vectors + crisp directional arrowheads
          list.forEach(t => {
            const px0 = sx(t.off), py0 = sy(t.def);
            const shiftPts = (t.win_diff || 0) * 1.15;
            const pxL = clamp(sx(t.off + shiftPts), pad.l + 6, pad.l + pw - 6);
            const pyL = clamp(sy(t.def - shiftPts), pad.t + 6, pad.t + ph - 6);
            const isAct = t.abbr === activeAbbr;
            const col = teamColor(t, C);
            const dim = hovering && !isAct;

            if (snapBlend > 0.015 || (isAct && Math.abs(t.win_diff) >= 0.8)) {
              const frac = Math.max(snapBlend, isAct ? 1 : 0);
              const ex = lerp(px0, pxL, frac), ey = lerp(py0, pyL, frac);
              ctx.beginPath(); ctx.arc(px0, py0, 3.0, 0, Math.PI * 2);
              ctx.fillStyle = C.bg; ctx.fill();
              ctx.strokeStyle = rgba(col, dim ? 0.2 : isAct ? 0.9 : 0.5); ctx.lineWidth = 1.2; ctx.stroke();

              const grad = ctx.createLinearGradient(px0, py0, ex, ey);
              grad.addColorStop(0, rgba(col, dim ? 0.08 : 0.22));
              grad.addColorStop(1, rgba(col, dim ? 0.25 : isAct ? 0.92 : 0.62));
              ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(ex, ey);
              ctx.strokeStyle = grad; ctx.lineWidth = isAct ? 2.1 : 1.3; ctx.stroke();

              if (Math.hypot(ex - px0, ey - py0) > 14 && !dim) {
                const ux = (ex - px0) / Math.hypot(ex - px0, ey - py0);
                const uy = (ey - py0) / Math.hypot(ex - px0, ey - py0);
                drawArrowHead(ctx, px0, py0, ex - ux * 7, ey - uy * 7, rgba(col, isAct ? 0.92 : 0.62), isAct ? 6 : 4.5);
              }
            }
          });

          // Crosshair for active team
          const actT = getTeam(activeAbbr);
          if (actT) {
            const sh = (actT.win_diff || 0) * 1.15 * snapBlend;
            const ax = clamp(sx(actT.off + sh), pad.l + 6, pad.l + pw - 6);
            const ay = clamp(sy(actT.def - sh), pad.t + 6, pad.t + ph - 6);
            ctx.beginPath(); ctx.moveTo(ax, pad.t); ctx.lineTo(ax, pad.t + ph); ctx.moveTo(pad.l, ay); ctx.lineTo(pad.l + pw, ay);
            ctx.strokeStyle = rgba(C.fg, 0.13); ctx.lineWidth = 0.9; ctx.setLineDash([2.5, 3]); ctx.stroke(); ctx.setLineDash([]);
          }

          const placer = createLabelPlacer(4, 2);
          const toLabel = [], dots = [];
          list.forEach(t => {
            const sh = (t.win_diff || 0) * 1.15 * snapBlend;
            const x = clamp(sx(t.off + sh), pad.l + 6, pad.l + pw - 6);
            const y = clamp(sy(t.def - sh), pad.t + 6, pad.t + ph - 6);
            const isAct = t.abbr === activeAbbr;
            const isPhi = t.abbr === 'PHI';
            const dim = hovering && !isAct && !isPhi;
            const r = clamp(5.0 + Math.abs(t.team_epm || 0) * 0.40, 5.0, 9.0) + (isAct ? 2.2 : 0);
            const col = teamColor(t, C);

            if (isPhi) {
              // Subtle royal-gold crown halo marking LeBron's club
              ctx.beginPath(); ctx.arc(x, y, r + 4.2, 0, Math.PI * 2);
              ctx.strokeStyle = rgba(C.gold, dim ? 0.35 : 0.85); ctx.lineWidth = 1.6; ctx.stroke();
            } else if (isAct) {
              ctx.beginPath(); ctx.arc(x, y, r + 4.5, 0, Math.PI * 2);
              ctx.strokeStyle = rgba(col, 0.45); ctx.lineWidth = 1.4; ctx.stroke();
            }

            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = rgba(col, dim ? 0.25 : isAct ? 0.96 : 0.76);
            ctx.fill();
            ctx.strokeStyle = isAct ? C.fg : C.bg;
            ctx.lineWidth = isAct ? 1.8 : 1.1;
            ctx.stroke();

            hits.push({ type: 'team', id: t.abbr, x, y, r: r + 8 });
            dots.push({ x, y, r });
            if (isAct || isPhi || PRIORITY_TEAMS.has(t.abbr)) toLabel.push({ t, x, y, r, isAct, isPhi, col, dim });
          });

          toLabel.sort((a, b) => (b.isAct ? 2 : b.isPhi ? 1 : 0) - (a.isAct ? 2 : a.isPhi ? 1 : 0) || Math.abs(b.t.net) - Math.abs(a.t.net));
          toLabel.forEach(({ t, x, y, r, isAct, isPhi, col, dim }) => {
            const lbl = isPhi ? 'PHI ★ LeBron' : isAct && Math.abs(t.win_diff) >= 1.5 ? `${t.abbr} (${sgn(t.win_diff, 1)} wins)` : t.abbr;
            const font = `${isAct || isPhi ? '600 10.5px' : '500 9.8px'} ${C.sans}`;
            const candidates = isPhi
              ? [[x - r - 6, y, 'right'], [x + r + 6, y, 'left'], [x, y - r - 9, 'center']]
              : [[x + r + 5, y, 'left'], [x - r - 5, y, 'right'], [x, y - r - 8, 'center'], [x, y + r + 9, 'center'], [x - 2, y - r - 8, 'left'], [x + 2, y - r - 8, 'right']];
            for (const [lx, ly, al] of placer.clearest(ctx, lbl, candidates, font, dots)) {
              if (lx < pad.l + 4 || lx > W - 8 || ly < pad.t + 6 || ly > pad.t + ph - 4) continue;
              if (placer.tryPlace(ctx, lbl, lx, ly, al, font, isAct || isPhi)) {
                const tc = isAct ? C.fg : isPhi ? C.gold : dim ? rgba(C.fg3, 0.4) : col === C.slate ? C.fg2 : col;
                labelCanvas(ctx, lbl, lx, ly, tc, C.bg, al, font);
                break;
              }
            }
          });
        } else if (tab === 'hist') {
          const hs = D.history, n = hs.length;
          const pad = { l: 40, r: 80, t: 22, b: 26 };
          const pw = W - pad.l - pad.r;
          const topH = Math.round((H - pad.t - pad.b) * 0.56);
          const gapH = 24;
          const botY = pad.t + topH + gapH;
          const botH = H - pad.b - botY;
          const sx = i => pad.l + (i / (n - 1)) * pw;
          const sy3 = v => pad.t + topH - ((v - 22) / (40 - 22)) * topH;
          const syO = v => pad.t + topH - ((v - 104) / (118 - 104)) * topH;
          const syR = v => botY + botH - ((v - 9.2) / (12.4 - 9.2)) * botH;

          ctx.strokeStyle = C.line; ctx.lineWidth = 0.75;
          [24, 30, 36].forEach(v => {
            const y = sy3(v);
            ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
            labelCanvas(ctx, `${v}`, pad.l - 7, y, C.blue, C.bg, 'right', `400 9.5px ${C.mono}`);
          });
          [10, 11, 12].forEach(v => {
            const y = syR(v);
            ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
            labelCanvas(ctx, `${v}`, pad.l - 7, y, C.teal, C.bg, 'right', `400 9.5px ${C.mono}`);
          });

          const troughIdx = hs.findIndex(h => h.season === '2020-21');
          if (troughIdx >= 0) {
            const tx = sx(troughIdx);
            const rGrad = ctx.createLinearGradient(tx, botY, pad.l + pw, botY);
            rGrad.addColorStop(0, rgba(C.teal, 0.03)); rGrad.addColorStop(1, rgba(C.teal, 0.13));
            ctx.fillStyle = rGrad;
            ctx.fillRect(tx, botY, pad.l + pw - tx, botH);
            ctx.beginPath(); ctx.moveTo(tx, pad.t); ctx.lineTo(tx, botY + botH);
            ctx.strokeStyle = rgba(C.teal, 0.42); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
            labelCanvas(ctx, W < 480 ? '2020–21: 9.8' : '2020–21: 9.8, last low before the climb', tx + 6, botY + 10, C.teal, C.bg, 'left', `600 9.6px ${C.sans}`);
          }

          ctx.beginPath();
          hs.forEach((h, i) => { const x = sx(i), y = sy3(h.fg3a); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
          ctx.strokeStyle = C.blue; ctx.lineWidth = 2.4; ctx.stroke();
          ctx.lineTo(sx(n - 1), pad.t + topH); ctx.lineTo(sx(0), pad.t + topH); ctx.closePath();
          const bGrad = ctx.createLinearGradient(0, pad.t, 0, pad.t + topH);
          bGrad.addColorStop(0, rgba(C.blue, 0.11)); bGrad.addColorStop(1, rgba(C.blue, 0.01));
          ctx.fillStyle = bGrad; ctx.fill();

          ctx.beginPath();
          hs.forEach((h, i) => { const x = sx(i), y = syO(h.ortg); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
          ctx.strokeStyle = C.fg2; ctx.lineWidth = 1.6; ctx.setLineDash([5, 3]); ctx.stroke(); ctx.setLineDash([]);

          ctx.beginPath();
          hs.forEach((h, i) => { const x = sx(i), y = syR(h.orb); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
          ctx.strokeStyle = C.teal; ctx.lineWidth = 2.5; ctx.stroke();

          const last = hs[n - 1];
          labelCanvas(ctx, `${last.fg3a} threes`, sx(n - 1) + 6, sy3(last.fg3a), C.blue, C.bg, 'left', `600 10px ${C.mono}`);
          labelCanvas(ctx, `${last.ortg} points`, sx(n - 1) + 6, syO(last.ortg) + 12, C.fg2, C.bg, 'left', `500 9.5px ${C.mono}`);
          labelCanvas(ctx, `${last.orb} boards`, sx(n - 1) + 6, syR(last.orb), C.teal, C.bg, 'left', `600 10px ${C.mono}`);

          hs.forEach((h, i) => {
            const x = sx(i);
            if ((i % 2 === 0 && !(W < 480 && i === n - 2)) || i === n - 1) {
              labelCanvas(ctx, h.season.slice(2), x, H - 10, i === selHist ? C.fg : C.fg3, C.bg, 'center', `${i === selHist ? '600' : '400'} 9.5px ${C.mono}`);
            }
            hits.push({ type: 'hist', id: i, x, y: H / 2, r: pw / n });
          });

          const hx = sx(selHist), hh = hs[selHist];
          ctx.beginPath(); ctx.moveTo(hx, pad.t); ctx.lineTo(hx, botY + botH);
          ctx.strokeStyle = rgba(C.fg, 0.32); ctx.lineWidth = 1; ctx.stroke();
          [[sy3(hh.fg3a), C.blue], [syO(hh.ortg), C.fg], [syR(hh.orb), C.teal]].forEach(([py, col]) => {
            ctx.beginPath(); ctx.arc(hx, py, 4.3, 0, Math.PI * 2);
            ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = C.bg; ctx.lineWidth = 1.6; ctx.stroke();
          });
        } else {
          const rows = D.synergy;
          const pad = { l: W < 500 ? 96 : 136, r: 96, t: 16, b: 38 };
          const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
          const rowH = ph / rows.length;
          const xMin = 0.78, xMax = 1.42;
          const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * pw;

          [0.85, 1.00, 1.15, 1.30].forEach(v => {
            const x = sx(v);
            ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph);
            ctx.strokeStyle = v === 1.0 ? C.line2 : C.line; ctx.lineWidth = v === 1.0 ? 1 : 0.75;
            if (v === 1.0) ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
            labelCanvas(ctx, v.toFixed(2), x, pad.t + ph + 12, C.fg3, C.bg, 'center', `400 9.5px ${C.mono}`);
          });
          labelCanvas(ctx, 'Points per play →', pad.l + pw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);

          rows.forEach((r, i) => {
            const cy = pad.t + i * rowH + rowH * 0.5;
            const isSel = i === selSyn;
            if (isSel) { ctx.fillStyle = rgba(C.blue, 0.055); ctx.fillRect(0, pad.t + i * rowH + 1, W, rowH - 2); }
            const xLg = sx(r.ppp);
            const top = r.leaders && r.leaders[0];
            const xTop = top ? sx(Math.min(xMax, top.ppp)) : xLg;

            ctx.beginPath(); ctx.moveTo(pad.l, cy); ctx.lineTo(xTop, cy);
            ctx.strokeStyle = isSel ? rgba(C.blue, 0.45) : C.line2; ctx.lineWidth = isSel ? 1.8 : 1; ctx.stroke();

            const barCol = r.type.includes('Putback') || r.type.includes('Reb') ? C.teal : r.ppp >= 1.10 ? C.fg2 : C.slate;
            ctx.fillStyle = isSel ? C.fg : rgba(barCol, 0.72);
            ctx.fillRect(pad.l, cy - 4, Math.max(2, xLg - pad.l), 8);

            if (top) {
              ctx.beginPath(); ctx.arc(xTop, cy, isSel ? 5.2 : 4, 0, Math.PI * 2);
              ctx.fillStyle = C.blue; ctx.fill(); ctx.strokeStyle = C.bg; ctx.lineWidth = 1.4; ctx.stroke();
              labelCanvas(ctx, `${shortName(top.name)} ${top.ppp.toFixed(2)}`, xTop + 8, cy, isSel ? C.blue : C.fg3, C.bg, 'left', `${isSel ? '600' : '400'} 9.8px ${C.sans}`);
            }
            labelCanvas(ctx, playName(r.type), pad.l - 10, cy, isSel ? C.fg : C.fg2, C.bg, 'right', `${isSel ? '600' : '500'} 10.6px ${C.sans}`);
            labelCanvas(ctx, r.ppp.toFixed(3), xLg - 5, cy - 9, C.fg3, C.bg, 'right', `400 8.6px ${C.mono}`);
            hits.push({ type: 'syn', id: i, x: W / 2, y: cy, r: rowH * 0.55 });
          });
        }
      },
      onTap(px, py) { if (tab !== 'eff') this.onMove(px, py); },
      onMove(px, py) {
        if (tab === 'eff') {
          let best = null, bd = 26;
          hits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h.id; } });
          if (best !== hoverTeam) { hoverTeam = best; updateReadout(); }
        } else if (tab === 'hist') {
          let best = selHist, bd = 1e9;
          hits.forEach(h => { const d = Math.abs(px - h.x); if (d < bd) { bd = d; best = h.id; } });
          if (best !== selHist) { selHist = best; updateReadout(); }
        } else {
          let best = selSyn, bd = 1e9;
          hits.forEach(h => { const d = Math.abs(py - h.y); if (d < h.r && d < bd) { bd = d; best = h.id; } });
          if (best !== selSyn) { selSyn = best; updateReadout(); }
        }
      },
      onLeave() { if (hoverTeam) { hoverTeam = null; updateReadout(); } },
      onClick(px, py) {
        if (tab === 'eff') {
          let best = null, bd = 28;
          hits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h.id; } });
          if (best) { selTeam = best; hoverTeam = best; updateReadout(); }
        }
      },
    });

    updateReadout();
    fig._do = action => {
      if (action === 'history') { setTab('hist'); selHist = D.history.length - 1; updateReadout(); stage.wake(); }
      else if (action === 'synergy') { setTab('syn'); selSyn = 2; updateReadout(); stage.wake(); }
      else if (action.startsWith('team-')) {
        const ab = action.slice(5).toUpperCase();
        setTab('eff'); selTeam = ab; hoverTeam = ab;
        luckView = (ab === 'PHI' || ab === 'BOS');
        luckBtn.setAttribute('aria-pressed', String(luckView));
        luckBtn.textContent = luckView ? 'Hide luck' : 'Show luck';
        updateReadout(); stage.wake();
      }
    };
  }

  // =========================================================================
  // FIGURE 2: SHOWSTOPPER — Draggable 3D Isometric NBA Hardwood Shot Topography
  //           (288,059 shots + LeBron James 1,312-shot 42.2%-Rim 3D court!)
  // =========================================================================
  function mountShots(fig, D) {
    let viewMode = 'court3d';
    let flat2d = false;
    let selectedStar = 'league';
    let hoverHex = null;
    let hoverSmoe = null;

    const starOrder = [
      ['league', 'Whole league', false],
      ['LeBron James', '★ LeBron', true],
      ['Victor Wembanyama', 'Wemby', false],
      ['Luka Doncic', 'Luka', false],
      ['Stephen Curry', 'Curry', false],
      ['Shai Gilgeous-Alexander', 'SGA', false],
      ['Nikola Jokic', 'Jokić', false],
      ['Cam Spencer', 'Cam Spencer', false],
      ['Joel Embiid', 'Embiid', false],
    ];
    const starKeyMap = {};
    Object.keys(D.star_hexes || {}).forEach(k => { starKeyMap[normKey(k)] = k; });
    const resolveStar = raw => raw === 'league' ? 'league' : (starKeyMap[normKey(raw)] || 'league');

    // Average points per shot in a zone, weighted by shots. Distances are in tenths of a foot.
    const zoneAvg = test => {
      const cells = (D.league_hex || []).filter(([x, y, , , , is3]) => test(Math.hypot(x, y), is3 >= 0.5, y));
      return cells.reduce((a, c) => a + c[2] * c[4], 0) / cells.reduce((a, c) => a + c[2], 0);
    };
    const RIM = zoneAvg(d => d <= 40);
    const MID = zoneAvg((d, is3) => d > 80 && !is3);
    const CORNER = zoneAvg((d, is3, y) => is3 && y < 90);
    const LEAGUE_LEGEND = [
      ['red', `${RIM.toFixed(2)} pts/shot (Rim)`, thermalXpts(RIM)],
      ['amber', `${CORNER.toFixed(2)} (Corner 3)`, thermalXpts(CORNER)],
      ['slate', `${MID.toFixed(2)} (Mid-range)`, thermalXpts(MID)],
    ];

    const ui = makeShell(fig, LEAGUE_LEGEND, `<button type="button" data-v="court3d" aria-pressed="true">3D Court</button><button type="button" data-v="flat" aria-pressed="false">From above</button><button type="button" data-v="smoe" aria-pressed="false">Who beats expectation</button><button type="button" data-v="aws" aria-pressed="false">Check against AWS</button>`);

    ui.subpills.hidden = false;
    ui.subpills.innerHTML = starOrder.map(([k, lbl, isG], i) => `<button type="button" data-star="${esc(k)}" class="${isG ? 'gold-pill' : ''}" aria-pressed="${i === 0}">${esc(lbl)}</button>`).join('');
    const starBtns = all('[data-star]', ui.subpills);
    const modeBtns = all('[data-v]', ui.actions);

    const courtWrap = document.createElement('div');
    const flatWrap = document.createElement('div');
    flatWrap.hidden = true;
    ui.view.append(courtWrap, flatWrap);

    const SCALE = 1 / 168;
    const to3D = (x, y, elev = 0) => [x * SCALE, elev, (y - 115) * SCALE];

    const HEX_R = (D.model.hex_r || 15.0) * 0.91;
    const HEX_VERTS = [];
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 180) * (60 * k - 30);
      HEX_VERTS.push([Math.cos(a) * HEX_R, Math.sin(a) * HEX_R]);
    }

    let prisms = [], arcs = [];

    function buildCourtData() {
      hoverHex = null;
      prisms = [];
      arcs = [];
      if (selectedStar === 'league') {
        const raw = D.league_hex || [];
        let maxLog = 1;
        raw.forEach(c => { maxLog = Math.max(maxLog, Math.log1p(c[2])); });
        raw.forEach((c, idx) => {
          const [cx, cy, n, fg, xpts, is3] = c;
          if (cy > 308) return;
          const hTarget = 0.03 + Math.pow(Math.log1p(n) / maxLog, 1.35) * 0.44;
          prisms.push({ idx, cx, cy, n, fg, xpts, is3, delta: null, col: thermalXpts(xpts), h: hTarget * 0.14, hTarget });
        });
        arcs = [
          { x: -222, y: 12, col: '#e0a538', phase: 0.05 },
          { x: 222, y: 12, col: '#e0a538', phase: 0.38 },
          { x: -165, y: 188, col: '#087353', phase: 0.62 },
          { x: 165, y: 188, col: '#087353', phase: 0.84 },
          { x: 0, y: 248, col: '#0155bf', phase: 0.22 },
        ];
      } else {
        const stData = D.star_hexes[selectedStar];
        const raw = stData ? stData.cells : [];
        let maxLog = 1;
        raw.forEach(c => { maxLog = Math.max(maxLog, Math.log1p(c[2])); });
        const sortedForArcs = raw.slice().sort((a, b) => b[2] - a[2]);
        raw.forEach((c, idx) => {
          const [cx, cy, n, fg, lgFg, delta] = c;
          if (cy > 315) return;
          const hTarget = 0.04 + Math.pow(Math.log1p(n) / maxLog, 1.2) * 0.47;
          prisms.push({ idx, cx, cy, n, fg, lgFg, delta, xpts: null, col: deltaColor(delta), h: hTarget * 0.14, hTarget });
        });
        const isLBJ = isLeBron(selectedStar);
        sortedForArcs.filter(c => Math.hypot(c[0], c[1]) > 50).slice(0, 5).forEach((c, i) => {
          arcs.push({ x: c[0], y: c[1], col: isLBJ ? '#8a5700' : (c[5] >= 0 ? '#c2231b' : '#0155bf'), phase: (i * 0.21) % 1 });
        });
      }
      updateReadout();
    }

    function drawCourtLine3D(ctx, st, pts, stroke, lw = 1) {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [sx, sy] = st.proj(...to3D(p[0], p[1], 0.002));
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      });
      ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
    }

    const orbit = createOrbitStage(fig, courtWrap, {
      height: 364,
      label: 'Draggable 3D isometric NBA hardwood shot topography from 288,059 shots',
      hint: `Drag to turn · ${touchOnly ? 'tap' : 'point at'} a column`,
      fit: [[-255, -52], [255, -52], [255, 318], [-255, 318]].flatMap(([x, y]) => [to3D(x, y, -0.06), to3D(x, y, 0.3)]).concat([to3D(0, 0, 0.72)]),
      yaw: 0.36, pitch: 0.56, scaleFactor: 0.415, cyFrac: 0.54,
      minPitch: 0.22, maxPitch: 1.57,
      tick(dt) {
        let anim = false;
        const k = Math.min(1, dt * 9);
        for (let i = 0; i < prisms.length; i++) {
          const d = prisms[i].hTarget - prisms[i].h;
          if (Math.abs(d) > 0.002) { prisms[i].h += d * k; anim = true; }
          else prisms[i].h = prisms[i].hTarget;
        }
        return anim;
      },
      draw(ctx, st, C) {
        // 1. Extruded Architectural Maple Deck
        const deckPts = [[-255, -52], [255, -52], [255, 318], [-255, 318]];
        const topPoly = deckPts.map(p => st.proj(...to3D(p[0], p[1], 0)));
        const botPoly = deckPts.map(p => st.proj(...to3D(p[0], p[1], -0.055)));

        ctx.beginPath();
        botPoly.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1] + 5); else ctx.lineTo(p[0], p[1] + 5); });
        ctx.closePath();
        ctx.fillStyle = 'rgba(28, 24, 18, 0.055)';
        ctx.fill();

        const edges = [[0, 1], [1, 2], [2, 3], [3, 0]]
          .map(([a, b]) => ({ a, b, z: (topPoly[a][2] + topPoly[b][2]) * 0.5 }))
          .sort((u, v) => u.z - v.z);
        edges.forEach(({ a, b }) => {
          ctx.beginPath();
          ctx.moveTo(topPoly[a][0], topPoly[a][1]); ctx.lineTo(topPoly[b][0], topPoly[b][1]);
          ctx.lineTo(botPoly[b][0], botPoly[b][1]); ctx.lineTo(botPoly[a][0], botPoly[a][1]);
          ctx.closePath();
          ctx.fillStyle = '#e5dbc7';
          ctx.fill();
        });

        ctx.beginPath();
        topPoly.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.closePath();
        ctx.fillStyle = C.wood;
        ctx.fill();
        ctx.strokeStyle = '#d3c6ad'; ctx.lineWidth = 1.1; ctx.stroke();

        for (let px = -225; px <= 225; px += 30) {
          drawCourtLine3D(ctx, st, [[px, -52], [px, 318]], 'rgba(182, 162, 130, 0.16)', 0.65);
        }

        const cl = '#b8a88b';
        drawCourtLine3D(ctx, st, [[-250, -47.5], [250, -47.5], [250, 312], [-250, 312], [-250, -47.5]], cl, 1.1);
        drawCourtLine3D(ctx, st, [[-80, -47.5], [-80, 142.5], [80, 142.5], [80, -47.5]], cl, 1.05);
        drawCourtLine3D(ctx, st, [[-60, -47.5], [-60, 142.5]], 'rgba(184,168,139,0.45)', 0.8);
        drawCourtLine3D(ctx, st, [[60, -47.5], [60, 142.5]], 'rgba(184,168,139,0.45)', 0.8);
        const ftArc = [];
        for (let k = 0; k <= 36; k++) { const a = (k / 36) * Math.PI * 2; ftArc.push([Math.cos(a) * 60, 142.5 + Math.sin(a) * 60]); }
        drawCourtLine3D(ctx, st, ftArc, 'rgba(184,168,139,0.65)', 0.9);
        const raArc = [];
        for (let k = 0; k <= 20; k++) { const a = (k / 20) * Math.PI; raArc.push([Math.cos(a) * 40, Math.sin(a) * 40]); }
        drawCourtLine3D(ctx, st, raArc, cl, 1.0);
        const yJoin = Math.sqrt(237.5 * 237.5 - 220 * 220);
        drawCourtLine3D(ctx, st, [[-220, -47.5], [-220, yJoin]], cl, 1.25);
        drawCourtLine3D(ctx, st, [[220, -47.5], [220, yJoin]], cl, 1.25);
        const aStart = Math.atan2(yJoin, 220), aEnd = Math.PI - aStart;
        const arc3 = [];
        for (let k = 0; k <= 44; k++) { const a = lerp(aStart, aEnd, k / 44); arc3.push([Math.cos(a) * 237.5, Math.sin(a) * 237.5]); }
        drawCourtLine3D(ctx, st, arc3, cl, 1.25);

        // 2. Depth-Sorted 3D Hexagonal Prisms
        const projected = prisms.map(p => {
          const cProj = st.proj(...to3D(p.cx, p.cy, p.h * 0.5));
          return { p, depth: cProj[2], cProj };
        });
        projected.sort((a, b) => a.depth - b.depth);

        const isOverhead = st.pitch > 1.38;
        const scaleH = isOverhead ? 0.04 : 1.0;
        let bestHover = null, bestDist = 18, hoveredScreen = null;

        for (let i = 0; i < projected.length; i++) {
          const { p } = projected[i];
          const hh = p.h * scaleH;
          const isHov = hoverHex && hoverHex.idx === p.idx;
          const base = HEX_VERTS.map(v => st.proj(...to3D(p.cx + v[0], p.cy + v[1], 0.004)));
          const top = hh > 0.01 ? HEX_VERTS.map(v => st.proj(...to3D(p.cx + v[0], p.cy + v[1], hh))) : base;
          const topC = st.proj(...to3D(p.cx, p.cy, hh));

          if (hh > 0.015) {
            const sides = [];
            for (let e = 0; e < 6; e++) {
              const e2 = (e + 1) % 6;
              const avgZ = (top[e][2] + top[e2][2]) * 0.5;
              if (avgZ >= topC[2] - 0.002) sides.push({ e, e2, avgZ });
            }
            sides.sort((a, b) => a.avgZ - b.avgZ);
            for (let si = 0; si < sides.length; si++) {
              const { e, e2 } = sides[si];
              const shade = e === 0 || e === 5 ? 0.72 : e === 1 || e === 4 ? 0.86 : 0.63;
              ctx.beginPath();
              ctx.moveTo(base[e][0], base[e][1]); ctx.lineTo(base[e2][0], base[e2][1]);
              ctx.lineTo(top[e2][0], top[e2][1]); ctx.lineTo(top[e][0], top[e][1]);
              ctx.closePath();
              ctx.fillStyle = shadeRgb(p.col, shade);
              ctx.fill();
            }
          }

          ctx.beginPath();
          for (let k = 0; k < 6; k++) { if (k === 0) ctx.moveTo(top[k][0], top[k][1]); else ctx.lineTo(top[k][0], top[k][1]); }
          ctx.closePath();
          ctx.fillStyle = isHov ? '#ffffff' : p.col;
          ctx.fill();
          ctx.strokeStyle = isHov ? C.fg : 'rgba(255,255,255,0.42)';
          ctx.lineWidth = isHov ? 1.9 : 0.65;
          ctx.stroke();

          if (isHov) hoveredScreen = { p, sx: topC[0], sy: topC[1] };
          if (st.ptrIn && !st.dragging) {
            const d = Math.hypot(st.ptrX - topC[0], st.ptrY - topC[1]);
            if (d < bestDist) { bestDist = d; bestHover = p; }
          }
        }

        if (st.ptrIn && !st.dragging && bestHover !== hoverHex) {
          hoverHex = bestHover;
          updateReadout();
        }

        // 3. Detailed 3D Glass Backboard, Shooter's Square, Crimson Rim & Delicate Mesh Net
        const hoopY = isOverhead ? 0.03 : 0.34;
        if (!isOverhead) {
          const bb = [[-32, -12, hoopY - 0.05], [32, -12, hoopY - 0.05], [32, -12, hoopY + 0.25], [-32, -12, hoopY + 0.25]].map(q => st.proj(...to3D(q[0], q[1], q[2])));
          ctx.beginPath();
          bb.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
          ctx.closePath();
          ctx.fillStyle = 'rgba(255,255,255,0.62)';
          ctx.fill();
          ctx.strokeStyle = rgba(C.fg2, 0.72); ctx.lineWidth = 1.25; ctx.stroke();

          // Red shooter's inner rectangle on glass backboard
          const sq = [[-11, -11.8, hoopY], [11, -11.8, hoopY], [11, -11.8, hoopY + 0.12], [-11, -11.8, hoopY + 0.12]].map(q => st.proj(...to3D(q[0], q[1], q[2])));
          ctx.beginPath();
          sq.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
          ctx.closePath();
          ctx.strokeStyle = rgba(C.red, 0.7); ctx.lineWidth = 0.9; ctx.stroke();

          // Stanchion support
          const p0 = st.proj(...to3D(0, -47.5, 0)), p1 = st.proj(...to3D(0, -47.5, hoopY + 0.08)), p2 = st.proj(...to3D(0, -12, hoopY + 0.08));
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
          ctx.strokeStyle = rgba(C.fg2, 0.55); ctx.lineWidth = 2; ctx.stroke();

          // Delicate 3D tapered white mesh net strings hanging beneath rim
          ctx.strokeStyle = 'rgba(130, 124, 114, 0.45)'; ctx.lineWidth = 0.7;
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            const nTop = st.proj(...to3D(Math.cos(a) * 9.2, Math.sin(a) * 9.2, hoopY));
            const nBot = st.proj(...to3D(Math.cos(a + 0.35) * 5.2, Math.sin(a + 0.35) * 5.2, hoopY - 0.10));
            ctx.beginPath(); ctx.moveTo(nTop[0], nTop[1]); ctx.lineTo(nBot[0], nBot[1]); ctx.stroke();
          }
        }
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const [rx, ry] = st.proj(...to3D(Math.cos(a) * 9.5, Math.sin(a) * 9.5, hoopY));
          if (k === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
        }
        ctx.strokeStyle = '#d42c1a'; ctx.lineWidth = 2.2; ctx.stroke();

        // 4. Animated 3D Parabolic Shot-Arc Ribbons + Glowing Comets
        if (!isOverhead) {
          arcs.forEach(ar => {
            const dist = Math.hypot(ar.x, ar.y);
            const peak = clamp(0.56 + dist * 0.0014, 0.60, 0.88);
            const steps = 28;
            ctx.beginPath();
            const pts3 = [];
            for (let s = 0; s <= steps; s++) {
              const t = s / steps;
              const q = st.proj(...to3D(lerp(ar.x, 0, t), lerp(ar.y, 0, t), lerp(0.14, hoopY, t) + Math.sin(t * Math.PI) * (peak - hoopY * 0.45)));
              pts3.push(q);
              if (s === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
            }
            ctx.strokeStyle = rgba(ar.col, 0.36); ctx.lineWidth = 1.4; ctx.stroke();

          });
        }

        // 5. Floating Hover Micro-Badge right above active 3D prism!
        if (hoveredScreen) {
          const { p, sx, sy } = hoveredScreen;
          const badge = selectedStar === 'league' ? `${p.xpts.toFixed(2)} points · ${fmtInt(p.n)} shots` : `${p.fg}% FG (${sgn(p.delta, 1)}%)`;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 18);
          ctx.strokeStyle = rgba(C.fg, 0.55); ctx.lineWidth = 1; ctx.stroke();
          labelCanvas(ctx, badge, sx, sy - 24, C.fg, C.bg, 'center', `600 10px ${C.mono}`);
        }

        // 6. Clean Architectural Callouts
        if (selectedStar === 'league' && !isOverhead) {
          const [rX, rY] = st.proj(...to3D(0, 8, 0.64));
          labelCanvas(ctx, `${RIM.toFixed(2)} at the rim`, rX, rY - 8, C.red, C.bg, 'center', `600 10px ${C.sans}`);
          const [mX, mY] = st.proj(...to3D(-115, 130, 0.14));
          labelCanvas(ctx, `${MID.toFixed(2)} mid-range`, mX, mY - 6, C.slate, C.bg, 'center', `500 9.8px ${C.sans}`);
          const [cX, cY] = st.proj(...to3D(222, 18, 0.36));
          labelCanvas(ctx, `${CORNER.toFixed(2)} corner three`, cX + 6, cY - 10, C.amber, C.bg, 'left', `600 9.8px ${C.sans}`);
        } else if (selectedStar !== 'league') {
          const stData = D.star_hexes[selectedStar];
          if (stData) {
            const extra = st.cw < 480 ? '' : ` · 2025–27 combined${isLeBron(selectedStar) ? ' · 42.2% at the rim in 2026–27' : ''}`;
            labelCanvas(ctx, `${selectedStar} · ${fmtInt(stData.fga)} FGA · ${stData.efg}% eFG${extra}`, 8, 12, isLeBron(selectedStar) ? C.gold : C.fg, C.bg, 'left', `600 10.5px ${C.sans}`);
          }
        }
      },
      onClick(px, py, st) {
        const scaleH = st.pitch > 1.38 ? 0.04 : 1;
        let best = null, bd = 18;
        prisms.forEach(p => {
          const [x, y] = st.proj(...to3D(p.cx, p.cy, p.h * scaleH));
          const d = Math.hypot(px - x, py - y);
          if (d < bd) { bd = d; best = p; }
        });
        hoverHex = best; updateReadout();
      },
      onReset() { flat2d = false; setViewMode('court3d', true); },
    });

    let flatHits = [];
    const KEY_SMOE = new Set(['cam spencer', 'stephen curry', 'jamal murray', 'luka doncic', 'shai gilgeousalexander', 'nikola jokic', 'kevin durant', 'victor wembanyama', 'lebron james', 'brandon miller', 'aj dybantsa', 'joel embiid']);
    const flatStage = create2DStage(fig, flatWrap, {
      height: 350,
      label: 'Shot diet quality versus Shot-Making Over Expected and AWS 60 Hz pose validation',
      draw(ctx, st, C) {
        const W = st.cw, H = st.ch;
        flatHits = [];
        const pad = { l: 48, r: 22, t: 18, b: 36 };
        const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

        if (viewMode === 'smoe') {
          const ps = D.players_2027 || [];
          const xMin = 45, xMax = 70.5, yMin = -15.5, yMax = 19.5;
          const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
          const sy = v => pad.t + ph - ((v - yMin) / (yMax - yMin)) * ph;

          ctx.strokeStyle = C.line; ctx.lineWidth = 0.75;
          [48, 52, 56, 60, 64, 68].forEach(x => {
            const px = sx(x);
            ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
            labelCanvas(ctx, `${x}%`, px, pad.t + ph + 13, C.fg3, C.bg, 'center', `400 9.5px ${C.mono}`);
          });
          [-12, -6, 0, 6, 12, 18].forEach(y => {
            const py = sy(y);
            ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py);
            ctx.strokeStyle = y === 0 ? C.line2 : C.line;
            ctx.setLineDash(y === 0 ? [4, 3] : []); ctx.stroke(); ctx.setLineDash([]);
            labelCanvas(ctx, `${sgn(y, 0)}%`, pad.l - 7, py, C.fg3, C.bg, 'right', `400 9.5px ${C.mono}`);
          });
          labelCanvas(ctx, 'Expected shooting: easier shots →', pad.l + pw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);
          labelCanvas(ctx, 'Better than expected ↑', pad.l + 6, pad.t + 8, C.teal, C.bg, 'left', `500 11px ${C.sans}`);

          const placer = createLabelPlacer(4, 2);
          const toLabel = [];
          ps.forEach(p => {
            const x = sx(p.xefg), y = sy(p.smoe);
            if (x < pad.l || x > pad.l + pw || y < pad.t || y > pad.t + ph) return;
            const isHov = hoverSmoe && hoverSmoe.name === p.name;
            const isLBJ = isLeBron(p.name);
            const hasStar = Boolean(starKeyMap[normKey(p.name)]);
            const r = clamp(3.1 + Math.sqrt(p.fga) * 0.24, 3.2, 8.2) + (isHov ? 2 : 0);

            if (isLBJ) {
              drawGoldDiamond(ctx, x, y, 6.4, C, isHov);
            } else {
              const col = p.smoe >= 2 ? C.teal : p.smoe <= -2 ? C.red : C.slate;
              ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
              ctx.fillStyle = rgba(col, isHov ? 0.96 : hasStar ? 0.78 : 0.45);
              ctx.fill();
              if (isHov || hasStar) { ctx.strokeStyle = isHov ? C.fg : C.bg; ctx.lineWidth = isHov ? 1.8 : 1.0; ctx.stroke(); }
            }
            flatHits.push({ p, x, y, r: r + 7 });
            if (isHov || isLBJ || KEY_SMOE.has(normKey(p.name))) toLabel.push({ p, x, y, r, isHov, isLBJ });
          });

          toLabel.sort((a, b) => (b.isHov ? 2 : b.isLBJ ? 1 : 0) - (a.isHov ? 2 : a.isLBJ ? 1 : 0) || Math.abs(b.p.paoe) - Math.abs(a.p.paoe));
          toLabel.forEach(({ p, x, y, r, isHov, isLBJ }) => {
            const lbl = isLBJ ? '★ LeBron' : isHov ? `${shortName(p.name)} (${sgn(p.smoe, 1)}%)` : shortName(p.name);
            const font = `${isHov || isLBJ ? '600 10.6px' : '500 9.8px'} ${C.sans}`;
            const cands = [[x + r + 6, y, 'left'], [x - r - 6, y, 'right'], [x, y - r - 8, 'center'], [x, y + r + 9, 'center']];
            const spot = placer.pick(ctx, lbl, cands, font, isHov || isLBJ);
            if (spot) {
              const [lx, ly, al] = spot;
              labelCanvas(ctx, lbl, lx, ly, isLBJ ? C.gold : isHov ? C.fg : C.fg2, C.bg, al, font);
            }
          });
        } else {
          const rows = D.aws_validation || [];
          const xMin = 37, xMax = 59, yMin = 37, yMax = 59;
          const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
          const sy = v => pad.t + ph - ((v - yMin) / (yMax - yMin)) * ph;

          [40, 44, 48, 52, 56].forEach(v => {
            const px = sx(v), py = sy(v);
            ctx.strokeStyle = C.line; ctx.lineWidth = 0.75;
            ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py); ctx.stroke();
            labelCanvas(ctx, `${v}%`, px, pad.t + ph + 13, C.fg3, C.bg, 'center', `400 9.5px ${C.mono}`);
            labelCanvas(ctx, `${v}%`, pad.l - 7, py, C.fg3, C.bg, 'right', `400 9.5px ${C.mono}`);
          });
          ctx.beginPath(); ctx.moveTo(sx(38), sy(38)); ctx.lineTo(sx(58.5), sy(58.5));
          ctx.strokeStyle = rgba(C.blue, 0.55); ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
          labelCanvas(ctx, '25 players, r = 0.948', pad.l + 8, pad.t + 10, C.blue, C.bg, 'left', `600 10.5px ${C.sans}`);
          labelCanvas(ctx, 'What AWS expects (29 tracked joints) →', pad.l + pw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);
          labelCanvas(ctx, 'What my model expects ↑', pad.l + 6, pad.t + 28, C.fg3, C.bg, 'left', `500 11px ${C.sans}`);

          const placer = createLabelPlacer(4, 2);
          rows.forEach(p => {
            const x = sx(p.aws_xfg), y = sy(p.our_xfg), yDiag = sy(p.aws_xfg);
            const isHov = hoverSmoe && hoverSmoe.name === p.name;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, yDiag);
            ctx.strokeStyle = rgba(C.blue, isHov ? 0.75 : 0.25); ctx.lineWidth = isHov ? 1.5 : 0.9; ctx.stroke();
            ctx.beginPath(); ctx.arc(x, y, isHov ? 6.5 : 4.8, 0, Math.PI * 2);
            ctx.fillStyle = isHov ? C.red : C.blue; ctx.fill();
            ctx.strokeStyle = C.bg; ctx.lineWidth = 1.3; ctx.stroke();
            flatHits.push({ p, x, y, r: 12 });
          });
          // Labels go on after every dot so no dot covers a name.
          rows.forEach(p => {
            const x = sx(p.aws_xfg), y = sy(p.our_xfg);
            const isHov = hoverSmoe && hoverSmoe.name === p.name;
            const lbl = shortName(p.name);
            const font = `${isHov ? '600 10.5px' : '500 9.8px'} ${C.sans}`;
            const spot = placer.pick(ctx, lbl, [[x + 8, y, 'left'], [x - 8, y, 'right']], font, isHov);
            if (spot) labelCanvas(ctx, lbl, spot[0], spot[1], isHov ? C.fg : C.fg2, C.bg, spot[2], font);
          });
        }
      },
      onMove(px, py) {
        let best = null, bd = 24;
        flatHits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h.p; } });
        if (best !== hoverSmoe) { hoverSmoe = best; updateReadout(); }
      },
      onTap(px, py) { this.onMove(px, py); },
      onClick(px, py) {
        if (viewMode !== 'smoe') return;
        let best = null, bd = 24;
        flatHits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h.p; } });
        if (best && starKeyMap[normKey(best.name)]) { selectStar(best.name); setViewMode('court3d'); }
      },
    });

    function updateReadout() {
      if (viewMode === 'court3d') {
        if (hoverHex) {
          const distFt = (Math.hypot(hoverHex.cx, hoverHex.cy) / 10).toFixed(1);
          if (selectedStar === 'league') {
            ui.out.innerHTML = `<span><strong>${distFt} feet from the rim</strong> · <strong>${fmtInt(hoverHex.n)}</strong> shots · ${hoverHex.fg}% made · <span class="${hoverHex.xpts >= 1.1 ? 'red' : hoverHex.xpts >= 0.98 ? 'amber' : 'blue'}">${hoverHex.xpts.toFixed(2)} points each</span></span>`;
          } else {
            ui.out.innerHTML = `<span><strong>${esc(selectedStar)}</strong> from ${distFt} feet · ${hoverHex.n} shots · <strong>${hoverHex.fg}% made</strong>, the league ${hoverHex.lgFg}% (<span class="${hoverHex.delta >= 0 ? 'red' : 'blue'}">${sgn(hoverHex.delta, 1)}%</span>)</span>`;
          }
        } else if (selectedStar === 'league') {
          ui.out.innerHTML = `<span><strong>All 288,059 shots.</strong> Points each: <span class="red">${RIM.toFixed(2)} at the rim</span> · <span class="amber">${CORNER.toFixed(2)} from the corner</span> · <span class="blue">${MID.toFixed(2)} mid-range</span></span><span class="mono">${flat2d ? '' : 'taller = more shots'}</span>`;
        } else {
          const sd = D.star_hexes[selectedStar];
          const sm = (D.players_2027 || []).find(p => normKey(p.name) === normKey(selectedStar));
          const smTxt = sm ? ` · this season <span class="${sm.smoe >= 0 ? 'teal' : 'red'}">${sgn(sm.smoe, 1)}%</span> against expectation (${sgn(sm.paoe, 1)} points)` : '';
          const note = isLeBron(selectedStar) ? '42.2% of 2026–27 shots at the rim' : flat2d ? '' : 'taller = more shots';
          ui.out.innerHTML = `<span><strong class="${isLeBron(selectedStar) ? 'gold' : ''}">${esc(selectedStar)}</strong> · ${fmtInt(sd ? sd.fga : 0)} shots, 2025–27 · ${sd ? sd.efg : '—'}% eFG${smTxt}</span><span class="mono">${esc(note)}</span>`;
        }
      } else if (viewMode === 'smoe') {
        const p = hoverSmoe || (D.players_2027 || [])[0];
        ui.out.innerHTML = p
          ? `<span><strong class="${isLeBron(p.name) ? 'gold' : ''}">${esc(p.name)}</strong> (${esc(p.team)}) · ${p.fga} shots · expected ${p.xefg}% eFG, shot <strong>${p.efg}%</strong> (<span class="${p.smoe >= 0 ? 'teal' : 'red'}">${sgn(p.smoe, 1)}%</span>, ${sgn(p.paoe, 1)} points)</span><span class="mono">${touchOnly ? 'tap' : 'click'} a named star for the court</span>`
          : '';
      } else {
        const p = hoverSmoe || (D.aws_validation || [])[0];
        ui.out.innerHTML = p
          ? `<span><strong>${esc(p.name)}</strong> (${esc(p.team)}) · AWS expects <strong>${p.aws_xfg}%</strong>, my model <span class="blue">${p.our_xfg}%</span></span>`
          : '';
      }
    }

    function selectStar(raw) {
      selectedStar = resolveStar(raw);
      starBtns.forEach(b => b.setAttribute('aria-pressed', String(resolveStar(b.dataset.star) === selectedStar)));
      if (selectedStar === 'league') {
        ui.setLegend(LEAGUE_LEGEND);
      } else {
        ui.setLegend([['red', 'Hotter than NBA (+10%)', deltaColor(10)], ['slate', 'Zone avg', deltaColor(0)], ['blue', 'Colder (−10%)', deltaColor(-10)]]);
      }
      buildCourtData();
      orbit.wake();
    }

    function setViewMode(m, skipCam = false) {
      if (m === 'flat') {
        viewMode = 'court3d'; flat2d = true;
        if (!skipCam) { orbit.tYaw = 0; orbit.tPitch = 1.57; orbit.wake(); }
      } else if (m === 'court3d') {
        viewMode = 'court3d'; flat2d = false;
        if (!skipCam) { orbit.tYaw = 0.36; orbit.tPitch = 0.56; orbit.wake(); }
      } else {
        viewMode = m; flat2d = false;
      }
      modeBtns.forEach(b => {
        const active = (m === 'flat' && b.dataset.v === 'flat') || (m === 'court3d' && !flat2d && b.dataset.v === 'court3d') || (m !== 'flat' && m !== 'court3d' && b.dataset.v === m);
        b.setAttribute('aria-pressed', String(active));
      });
      const showCourt = viewMode === 'court3d';
      orbit.hint.textContent = flat2d ? `${touchOnly ? 'Tap' : 'Point at'} a spot` : `Drag to turn · ${touchOnly ? 'tap' : 'point at'} a column`;
      courtWrap.hidden = !showCourt;
      flatWrap.hidden = showCourt;
      ui.subpills.hidden = !showCourt;
      if (!showCourt) {
        hoverSmoe = null;
        if (viewMode === 'smoe') ui.setLegend([['teal', 'Better than expected'], ['red', 'Worse'], ['gold', 'LeBron']]);
        else ui.setLegend([['blue', 'Expected shooting percentage, my model and AWS']]);
        flatStage.renderOnce();
      } else {
        selectStar(selectedStar);
      }
      updateReadout();
    }

    modeBtns.forEach(b => b.addEventListener('click', () => setViewMode(b.dataset.v)));
    starBtns.forEach(b => b.addEventListener('click', () => { selectStar(b.dataset.star); if (viewMode !== 'court3d') setViewMode('court3d'); }));

    buildCourtData();
    fig._do = action => {
      if (action === 'aws') setViewMode('aws');
      else if (action === 'league') { selectStar('league'); setViewMode('court3d'); }
      else if (action.startsWith('star-')) {
        const map = { lebron: 'LeBron James', luka: 'Luka Doncic', spencer: 'Cam Spencer', curry: 'Stephen Curry', miller: 'Brandon Miller', embiid: 'Joel Embiid', wemby: 'Victor Wembanyama', sga: 'Shai Gilgeous-Alexander' };
        selectStar(map[action.slice(5)] || action.slice(5));
        setViewMode('court3d');
      }
    };
  }

  // =========================================================================
  // FIGURE 3: SHOWSTOPPER — 3-Way Draggable 3D Impact Sculpture
  //           (Expected EPM ↔ 326K RAPM ↔ Season Age 19→42)
  // =========================================================================
  function mountImpact(fig, D) {
    let tab = '3d';
    let metric = 'x_epm'; // 'x_epm' | 'rapm' | 'age'
    let selName = 'Victor Wembanyama';
    let hoverName = null;
    let dailyHoverIdx = (D.daily_dates || []).length - 1;
    let matrixHoverCell = null;

    const FLOOR_Y = -0.54;
    const mapOffX = o => clamp(((o + 4.2) / 12.6 - 0.5) * 2.25, -1.25, 1.25);
    const mapDefZ = d => clamp(((d + 3.2) / 9.8 - 0.5) * 2.05, -1.10, 1.10);
    const mapTotY = tot => FLOOR_Y + clamp((tot + 4.8) / 17.2, 0.02, 1.04) * 1.50;
    const mapAgeX = age => clamp((((age || 26) - 19) / 23.5 - 0.5) * 2.45, -1.26, 1.28);
    const mapSigY = z => FLOOR_Y + clamp(((z || 0) + 2.2) / 7.0, 0.02, 1.04) * 1.50;

    function targetXYZ(p, m) {
      if (m === 'rapm') return [mapOffX(p.rapm_o ?? 0), mapTotY(p.rapm ?? 0), mapDefZ(p.rapm_d ?? 0), p.rapm ?? 0];
      if (m === 'age') return [mapAgeX(p.age), mapSigY(p.z), mapDefZ((p.x_d ?? 0) * 0.9), p.z ?? 0];
      return [mapOffX(p.x_o ?? 0), mapTotY(p.x_epm ?? 0), mapDefZ(p.x_d ?? 0), p.x_epm ?? 0];
    }

    const players = (D.players || []).map(p => {
      const [x, y, z, val] = targetXYZ(p, 'x_epm');
      return { ...p, cx: x, cy: y, cz: z, cVal: val, tx: x, ty: y, tz: z, tVal: val, px: x, py: y, pz: z, trail: 0 };
    });
    const findPlayer = nm => players.find(p => normKey(p.name) === normKey(nm)) || players[0];

    const SPOTLIGHTS = ['Victor Wembanyama', 'LeBron James', 'Stephen Curry', 'Luka Dončić', 'Shai Gilgeous-Alexander', 'Nikola Jokić', 'Alex Caruso', 'Zach Edey', 'Domantas Sabonis', 'Cooper Flagg'];

    const ui = makeShell(fig, [
      ['red', 'Wembanyama'],
      ['gold', '★ LeBron'],
      ['teal', 'Two-way'],
      ['blue', 'Offense'],
    ], `<button type="button" data-m="x_epm" aria-pressed="true">Expected EPM</button><button type="button" data-m="rapm" aria-pressed="false">My RAPM</button><button type="button" data-m="age" aria-pressed="false">By age</button><button type="button" data-m="matrix" aria-pressed="false">Do they agree?</button><button type="button" data-m="daily" aria-pressed="false">Daily</button>`);

    ui.subpills.hidden = false;
    ui.subpills.innerHTML = SPOTLIGHTS.map((nm, i) => `<button type="button" data-pick="${esc(nm)}" class="${isLeBron(nm) ? 'gold-pill' : ''}" aria-pressed="${i === 0}">${isLeBron(nm) ? '★ LeBron' : esc(shortName(nm))}</button>`).join('');
    const spotBtns = all('[data-pick]', ui.subpills);
    const actBtns = all('[data-m]', ui.actions);

    const wrap3D = document.createElement('div');
    const wrap2D = document.createElement('div');
    wrap2D.hidden = true;
    ui.view.append(wrap3D, wrap2D);

    function applyMetricTargets(m) {
      metric = m;
      players.forEach(p => {
        p.px = p.cx; p.py = p.cy; p.pz = p.cz;
        p.trail = 1.0;
        const [tx, ty, tz, tVal] = targetXYZ(p, m);
        p.tx = tx; p.ty = ty; p.tz = tz; p.tVal = tVal;
      });
      if (m === 'age') {
        orbit.tYaw = -0.18; orbit.tPitch = 0.24; orbit.tZoom = 0.88;
      } else {
        orbit.tYaw = -0.58; orbit.tPitch = 0.37; orbit.tZoom = 0.84;
      }
    }

    function dotColor(p, C) {
      if (isWemby(p.name)) return C.red;
      if (isLeBron(p.name)) return C.gold;
      const o = metric === 'rapm' ? (p.rapm_o ?? 0) : (p.x_o ?? 0);
      const d = metric === 'rapm' ? (p.rapm_d ?? 0) : (p.x_d ?? 0);
      if (o >= 2.2 && d >= 1.2) return C.teal;
      if (d >= 2.0 && d > o) return C.amber;
      if (o >= 2.2) return C.blue;
      return C.slate;
    }

    const LANDMARKS_EFF = new Set(['victor wembanyama', 'lebron james', 'stephen curry', 'luka doncic', 'shai gilgeousalexander', 'nikola jokic', 'giannis antetokounmpo', 'alex caruso', 'zach edey', 'domantas sabonis', 'rudy gobert', 'cooper flagg']);
    const LANDMARKS_AGE = new Set(['victor wembanyama', 'lebron james', 'stephen curry', 'kevin durant', 'cooper flagg', 'al horford', 'luka doncic', 'nikola jokic', 'shai gilgeousalexander']);
    let hits3D = [];

    const orbit = createOrbitStage(fig, wrap3D, {
      height: 364,
      label: 'Draggable 3D impact sculpture of 276 NBA players morphing across Expected EPM, 326K RAPM, and season age 19 to 42',
      hint: `Drag to turn · ${touchOnly ? 'tap' : 'point at'} a dot`,
      yaw: -0.58, pitch: 0.37, zoom: 0.84, scaleFactor: 0.41, cyFrac: 0.56,
      minPitch: 0.10, maxPitch: 1.48,
      tick(dt) {
        let moving = false;
        const k = Math.min(1, dt * 7.2);
        for (let i = 0; i < players.length; i++) {
          const p = players[i];
          const dx = p.tx - p.cx, dy = p.ty - p.cy, dz = p.tz - p.cz, dv = p.tVal - p.cVal;
          if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002 || Math.abs(dz) > 0.002) {
            p.cx += dx * k; p.cy += dy * k; p.cz += dz * k; p.cVal += dv * k;
            moving = true;
          } else {
            p.cx = p.tx; p.cy = p.ty; p.cz = p.tz; p.cVal = p.tVal;
          }
          if (p.trail > 0.01) { p.trail = Math.max(0, p.trail - dt * 0.9); moving = true; }
        }
        return moving;
      },
      draw(ctx, st, C) {
        if (metric === 'age') {
          // Generational Age 19 -> 42 Floor Grid + Subtle Aging Arch!
          [20, 25, 30, 35, 40, 42].forEach(age => {
            const x = mapAgeX(age);
            const a = st.proj(x, FLOOR_Y, -1.02), b = st.proj(x, FLOOR_Y, 1.02);
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.strokeStyle = age === 42 ? rgba(C.gold, 0.55) : age === 20 ? C.line2 : C.line;
            ctx.lineWidth = age === 42 ? 1.3 : 0.75; ctx.stroke();
            if (age === 40) return;
            const lb = st.proj(x, FLOOR_Y, 1.12);
            labelCanvas(ctx, age === 42 ? 'age 42 ★' : String(age), lb[0], lb[1] + 4, age === 42 ? C.gold : C.fg3, C.bg, 'center', `${age === 42 ? '700' : '500'} 9px ${C.mono}`);
          });
          [-0.8, 0, 0.8].forEach(z => {
            const a = st.proj(mapAgeX(19), FLOOR_Y, z), b = st.proj(mapAgeX(42.5), FLOOR_Y, z);
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.strokeStyle = z === 0 ? C.line2 : C.line; ctx.lineWidth = 0.7; ctx.stroke();
          });
          // +2.0σ All-NBA shelf
          const shelfY = mapSigY(2.0);
          const sc = [[19, -1.0], [42.5, -1.0], [42.5, 1.0], [19, 1.0]].map(([ag, z]) => st.proj(mapAgeX(ag), shelfY, z));
          ctx.beginPath(); sc.forEach((c, i) => { if (i === 0) ctx.moveTo(c[0], c[1]); else ctx.lineTo(c[0], c[1]); }); ctx.closePath();
          ctx.strokeStyle = rgba(C.fg3, 0.16); ctx.lineWidth = 0.8; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
        } else {
          // Offense × Defense Floor Grid
          for (let o = -4; o <= 8; o += 2) {
            const x = mapOffX(o);
            const a = st.proj(x, FLOOR_Y, mapDefZ(-3.2)), b = st.proj(x, FLOOR_Y, mapDefZ(6.6));
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.strokeStyle = o === 0 ? C.line2 : C.line; ctx.lineWidth = o === 0 ? 1.15 : 0.7; ctx.stroke();
          }
          for (let d = -2; d <= 6; d += 2) {
            const z = mapDefZ(d);
            const a = st.proj(mapOffX(-4.2), FLOOR_Y, z), b = st.proj(mapOffX(8.4), FLOOR_Y, z);
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.strokeStyle = d === 0 ? C.line2 : C.line; ctx.lineWidth = d === 0 ? 1.15 : 0.7; ctx.stroke();
          }
          const oLbl = st.proj(mapOffX(7.8), FLOOR_Y, mapDefZ(6.9));
          labelCanvas(ctx, 'Offense →', oLbl[0], oLbl[1] + 10, C.blue, C.bg, 'center', `600 9.2px ${C.mono}`);
          const dLbl = st.proj(mapOffX(-4.6), FLOOR_Y, mapDefZ(6.2));
          labelCanvas(ctx, 'Defense ↗', Math.max(74, dLbl[0] - 6), Math.min(st.ch - 8, dLbl[1] + 8), C.amber, C.bg, 'right', `600 9.2px ${C.mono}`);

          const shelfY = mapTotY(6.0);
          const sCorners = [[-4.2, -3.2], [8.4, -3.2], [8.4, 6.6], [-4.2, 6.6]].map(([o, d]) => st.proj(mapOffX(o), shelfY, mapDefZ(d)));
          ctx.beginPath(); sCorners.forEach((c, i) => { if (i === 0) ctx.moveTo(c[0], c[1]); else ctx.lineTo(c[0], c[1]); }); ctx.closePath();
          ctx.strokeStyle = rgba(C.fg3, 0.16); ctx.lineWidth = 0.8; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
        }

        const activeName = hoverName || selName;
        const projList = players.map(p => {
          const top = st.proj(p.cx, p.cy, p.cz);
          const flr = st.proj(p.cx, FLOOR_Y, p.cz);
          return { p, top, flr, depth: top[2] };
        });
        projList.sort((a, b) => a.depth - b.depth);

        hits3D = [];
        let bestH = null, bestD = 18;
        const toLabel = [];
        const lset = metric === 'age' ? LANDMARKS_AGE : LANDMARKS_EFF;

        for (let i = 0; i < projList.length; i++) {
          const it = projList[i], p = it.p;
          const isAct = p.name === activeName;
          const isW = isWemby(p.name), isL = isLeBron(p.name);
          const col = dotColor(p, C);
          const depthAlpha = clamp(0.28 + ((it.depth + 1.2) / 2.4) * 0.62, 0.24, 0.92);

          if (p.trail > 0.05 && (isAct || isL || Math.hypot(p.tx - p.px, p.ty - p.py) > 0.26)) {
            const gPt = st.proj(p.px, p.py, p.pz);
            ctx.beginPath(); ctx.moveTo(gPt[0], gPt[1]); ctx.lineTo(it.top[0], it.top[1]);
            ctx.strokeStyle = rgba(col, p.trail * 0.50); ctx.lineWidth = isL ? 1.8 : 1.2; ctx.stroke();
          }

          if (isAct || isW || isL || p.rk <= 26 || (metric === 'age' && (p.age >= 37 || p.z >= 2.0))) {
            ctx.beginPath(); ctx.moveTo(it.flr[0], it.flr[1]); ctx.lineTo(it.top[0], it.top[1]);
            ctx.strokeStyle = rgba(col, isAct || isW || isL ? 0.78 : 0.24);
            ctx.lineWidth = isAct || isW || isL ? 1.9 : 0.85;
            ctx.stroke();
            ctx.beginPath(); ctx.arc(it.flr[0], it.flr[1], isAct || isL ? 2.8 : 1.5, 0, Math.PI * 2);
            ctx.fillStyle = rgba(col, isAct || isL ? 0.7 : 0.25); ctx.fill();
          }

          if (isAct) {
            const fx = st.proj(p.cx, FLOOR_Y, metric === 'age' ? -1.02 : mapDefZ(-3.2));
            const fz = st.proj(metric === 'age' ? mapAgeX(19) : mapOffX(-4.2), FLOOR_Y, p.cz);
            ctx.beginPath();
            ctx.moveTo(it.flr[0], it.flr[1]); ctx.lineTo(fx[0], fx[1]);
            ctx.moveTo(it.flr[0], it.flr[1]); ctx.lineTo(fz[0], fz[1]);
            ctx.strokeStyle = rgba(col, 0.45); ctx.lineWidth = 1.1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
          }

          const rad = (isW ? 6.4 : isL ? 5.8 : isAct ? 5.6 : clamp(2.1 + Math.max(0, p.cVal) * 0.24, 2.0, 4.5)) * it.top[3];
          if (isL) {
            drawGoldDiamond(ctx, it.top[0], it.top[1], rad, C, isAct);
          } else {
            if (isAct || isW) {
              ctx.beginPath(); ctx.arc(it.top[0], it.top[1], rad + 4.5, 0, Math.PI * 2);
              ctx.strokeStyle = rgba(col, 0.45); ctx.lineWidth = 1.4; ctx.stroke();
            }
            ctx.beginPath(); ctx.arc(it.top[0], it.top[1], rad, 0, Math.PI * 2);
            ctx.fillStyle = rgba(col, isAct || isW ? 0.96 : depthAlpha * 0.82);
            ctx.fill();
            if (isAct || isW || p.rk <= 12) { ctx.strokeStyle = isAct ? C.fg : C.bg; ctx.lineWidth = isAct ? 1.6 : 0.9; ctx.stroke(); }
          }

          hits3D.push({ p, sx: it.top[0], sy: it.top[1] });
          if (st.ptrIn && !st.dragging) {
            const d = Math.hypot(st.ptrX - it.top[0], st.ptrY - it.top[1]);
            if (d < bestD) { bestD = d; bestH = p.name; }
          }
          if (isAct || isL || lset.has(normKey(p.name))) toLabel.push({ p, sx: it.top[0], sy: it.top[1], rad, isAct, isW, isL, col });
        }

        if (st.ptrIn && !st.dragging && bestH !== hoverName) { hoverName = bestH; updateReadout(); }

        const placer = createLabelPlacer(4, 2);
        toLabel.sort((a, b) => (b.isAct ? 3 : b.isW ? 2 : b.isL ? 1 : 0) - (a.isAct ? 3 : a.isW ? 2 : a.isL ? 1 : 0) || b.p.cVal - a.p.cVal);
        toLabel.forEach(({ p, sx, sy, rad, isAct, isW, isL, col }) => {
          const val = metric === 'age' ? `${sgn(p.z, 1)}σ (${p.age})` : sgn(p.cVal, 1);
          const lbl = isL ? `★ LeBron ${metric === 'age' ? '(42, +0.7σ)' : val}` : (isAct || isW || (metric === 'age' && p.age >= 38)) ? `${shortName(p.name)} ${val}` : shortName(p.name);
          const font = `${isAct || isW || isL ? '600 10.6px' : '500 9.6px'} ${C.sans}`;
          const cands = isL && metric === 'age'
            ? [[sx - rad - 6, sy, 'right'], [sx, sy - rad - 10, 'center']]
            : [[sx + rad + 6, sy, 'left'], [sx - rad - 6, sy, 'right'], [sx, sy - rad - 9, 'center']];
          const spot = placer.pick(ctx, lbl, cands, font, isAct || isW || isL);
          if (spot) {
            const [lx, ly, al] = spot;
            labelCanvas(ctx, lbl, lx, ly, isW ? C.red : isL ? C.gold : isAct ? C.fg : col === C.slate ? C.fg2 : col, C.bg, al, font);
          }
        });
      },
      onClick(px, py) {
        let best = null, bd = 20;
        hits3D.forEach(h => { const d = Math.hypot(px - h.sx, py - h.sy); if (d < bd) { bd = d; best = h.p.name; } });
        if (best) {
          selName = best; hoverName = null;
          spotBtns.forEach(b => b.setAttribute('aria-pressed', String(normKey(b.dataset.pick) === normKey(selName))));
          updateReadout(); orbit.wake();
        }
      },
    });

    let matrixGeo = null;
    const RIGHT_H = { matrix: 330, daily: 340 };
    const stage2D = create2DStage(fig, wrap2D, {
      height: 350,
      heightFor: w => 350 + (isNarrow(w) ? RIGHT_H[tab] || 0 : 0),
      label: '8-metric Spearman correlation matrix, player Z-score fingerprint, daily Expected EPM trajectories, and 2025–26 playoff shift',
      draw(ctx, st, C) {
        const W = st.cw, narrow = isNarrow(W);
        const H = narrow ? st.ch - RIGHT_H[tab] : st.ch;

        if (tab === 'matrix') {
          const leftW = narrow ? W : Math.round(W * 0.56);
          const lbls = D.corr_labels || [], n = lbls.length;
          const mPadL = 82, mPadT = 26, mPadB = 22;
          const cell = Math.min(34, Math.floor(Math.min(leftW - mPadL - 16, H - mPadT - mPadB) / n));
          const x0 = mPadL, y0 = mPadT + Math.max(0, (H - mPadT - mPadB - cell * n) * 0.5);
          matrixGeo = { x0, y0, cell, n };

          const shortL = ['EPM', 'xEPM', 'Open', 'Mine', 'BPM', 'ESPN', 'Court', 'Shots'];
          const rowL = ['EPM', 'xEPM', 'OpenRAPM', 'My RAPM', 'BPM', 'ESPN points', 'On-court', 'Shot-making'];
          for (let r = 0; r < n; r++) {
            labelCanvas(ctx, rowL[r], x0 - 6, y0 + r * cell + cell * 0.5, r === 7 ? C.red : C.fg2, C.bg, 'right', `${r === 7 ? '600' : '500'} 9.5px ${C.sans}`);
            labelCanvas(ctx, shortL[r], x0 + r * cell + cell * 0.5, y0 - 10, r === 7 ? C.red : C.fg3, C.bg, 'center', `500 11px ${C.sans}`);
            for (let c = 0; c < n; c++) {
              const v = D.corr[r][c];
              const px = x0 + c * cell, py = y0 + r * cell;
              const isHov = matrixHoverCell && matrixHoverCell.r === r && matrixHoverCell.c === c;
              ctx.fillStyle = c === r ? C.subtle : v >= 0.65 ? rgba(C.blue, 0.14 + (v - 0.5) * 0.68) : v >= 0.35 ? rgba(C.teal, 0.12 + v * 0.25) : rgba(C.amber, 0.12 + v * 0.3);
              ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              if (isHov) { ctx.strokeStyle = C.fg; ctx.lineWidth = 1.6; ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2); }
              labelCanvas(ctx, v.toFixed(2).replace(/^0/, ''), px + cell * 0.5, py + cell * 0.5, C.fg, 'transparent', 'center', `${(c === 7 && (r === 3 || r === 4 || r === 5)) ? '700' : '500'} 9.5px ${C.mono}`);
            }
          }
          ctx.strokeStyle = C.red; ctx.lineWidth = 1.4;
          ctx.strokeRect(x0 + 7 * cell + 0.5, y0 + 0.5, cell - 1, cell * n - 1);

          {
            const rx0 = beginSidePanel(ctx, C, W, leftW, H), rw = W - rx0 - 16;
            const H2 = narrow ? RIGHT_H.matrix - 14 : H;

            const p = findPlayer(selName);
            const isL = isLeBron(p.name);
            labelCanvas(ctx, `${isL ? '★ ' : ''}${p.name} (${p.team}, season age ${p.age})`, rx0, 22, isL ? C.gold : C.fg, C.bg, 'left', `600 12.2px ${C.sans}`);
            labelCanvas(ctx, `All six together: ${sgn(p.z, 2)}σ, #${p.rk} of 276`, rx0, 39, p.z >= 2.5 ? C.red : isL ? C.gold : C.blue, C.bg, 'left', `500 10px ${C.mono}`);

            const mNames = ['EPM', 'xEPM', 'OpenRAPM', 'My RAPM', 'BPM', 'ESPN points'];
            const mRaw = [p.epm, p.x_epm, p.orapm, p.rapm, p.bpm, p.netpts];
            const zMin = -2.2, zMax = 5.0;
            const zx = z => rx0 + 82 + ((clamp(z ?? 0, zMin, zMax) - zMin) / (zMax - zMin)) * (rw - 122);
            const z0 = zx(0);
            ctx.beginPath(); ctx.moveTo(z0, 58); ctx.lineTo(z0, H2 - 56);
            ctx.strokeStyle = C.line2; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);

            mNames.forEach((mn, i) => {
              const cy = 72 + i * 34;
              const zv = (p.zs && p.zs[i] != null) ? p.zs[i] : 0;
              const px = zx(zv);
              const col = isL ? C.gold : zv >= 3 ? C.red : zv >= 1 ? C.blue : zv >= 0 ? C.teal : C.amber;
              ctx.beginPath(); ctx.moveTo(z0, cy); ctx.lineTo(px, cy);
              ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
              ctx.beginPath(); ctx.arc(px, cy, 4.6, 0, Math.PI * 2);
              ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = C.bg; ctx.lineWidth = 1.4; ctx.stroke();
              labelCanvas(ctx, mn, rx0 + 76, cy, C.fg2, C.bg, 'right', `500 10px ${C.sans}`);
              labelCanvas(ctx, sgn(mRaw[i], 1), rx0 + rw, cy, C.fg, C.bg, 'right', `600 10px ${C.mono}`);
            });

            const extras = [
              p.darko != null ? `DARKO ${sgn(p.darko, 1)}` : null,
              p.lebron != null ? `LEBRON ${sgn(p.lebron, 2)}` : null,
              p.lvg != null ? `AWS Lvg ${p.lvg.toFixed(2)}` : null,
            ].filter(Boolean).join(' · ');
            labelCanvas(ctx, extras, rx0, H2 - 24, C.fg3, C.bg, 'left', `500 9.6px ${C.mono}`);
            ctx.restore();
          }
        } else {
          // Daily 2026-27 Expected EPM trajectories (with LeBron gold line!) + 2025-26 Playoff Shift
          const leftW = narrow ? W : Math.round(W * 0.59);
          const dates = D.daily_dates || [], nD = dates.length;
          const pad = { l: 34, r: 98, t: 22, b: 26 };
          const pw = leftW - pad.l - pad.r, ph = H - pad.t - pad.b;
          const sx = i => pad.l + (i / Math.max(1, nD - 1)) * pw;
          const sy = v => pad.t + ph - ((v - (-2.5)) / (13.0 - (-2.5))) * ph;

          [0, 3, 6, 9, 12].forEach(v => {
            const y = sy(v);
            ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
            ctx.strokeStyle = v === 0 ? C.line2 : C.line; ctx.lineWidth = v === 0 ? 1 : 0.7; ctx.stroke();
            labelCanvas(ctx, sgn(v, 0), pad.l - 6, y, C.fg3, C.bg, 'right', `400 9.5px ${C.mono}`);
          });
          labelCanvas(ctx, 'Expected EPM this season, and the change', pad.l, 10, C.fg2, C.bg, 'left', `600 11px ${C.sans}`);

          const focusSet = new Set(['victor wembanyama', 'lebron james', 'cooper flagg', 'stephen curry', 'luka doncic', 'shai gilgeousalexander', 'demar derozan']);
          const ends = [];

          (D.daily_series || []).forEach(s => {
            const isMain = focusSet.has(normKey(s.name));
            const isW = isWemby(s.name), isL = isLeBron(s.name), isFlagg = normKey(s.name) === 'cooper flagg';
            const col = isW ? C.red : isL ? C.gold : isFlagg ? C.teal : s.delta < -1.5 ? C.slate : isMain ? C.blue : C.line2;
            ctx.beginPath();
            let lastPt = null;
            for (let i = 0; i < nD; i++) {
              const v = s.vals[i];
              if (v == null) continue;
              const x = sx(i), y = sy(v);
              if (!lastPt) ctx.moveTo(x, y); else ctx.lineTo(x, y);
              lastPt = [x, y, v];
            }
            ctx.strokeStyle = isMain ? col : rgba(C.fg3, 0.22);
            ctx.lineWidth = isW ? 2.6 : isL ? 2.3 : isFlagg ? 2.1 : isMain ? 1.45 : 0.9;
            ctx.save();
            const plot = new Path2D();
            plot.rect(pad.l, pad.t, pw + 2, ph);
            ctx.clip(plot);
            ctx.stroke();
            ctx.restore();

            if (lastPt && isMain) {
              if (isL) drawGoldDiamond(ctx, lastPt[0], lastPt[1], 4.2, C, false);
              else { ctx.beginPath(); ctx.arc(lastPt[0], lastPt[1], 3.2, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
              ends.push([lastPt[1], isL ? `★ LeBron ${sgn(s.delta, 1)}` : `${isW ? 'Wemby' : shortName(s.name)} ${sgn(s.delta, 1)}`, col, lastPt[0] + 6]);
            }
          });
          // Names of lines that end close together are pushed apart, so each line keeps one.
          ends.sort((a, b) => a[0] - b[0]);
          ends.forEach((e, i) => { if (i) e[0] = Math.max(e[0], ends[i - 1][0] + 14); });
          ends.forEach(([y, lbl, col, x]) => labelCanvas(ctx, lbl, x, y, col, C.bg, 'left', `600 11px ${C.sans}`));

          const hx = sx(clamp(dailyHoverIdx, 0, nD - 1));
          ctx.beginPath(); ctx.moveTo(hx, pad.t); ctx.lineTo(hx, pad.t + ph);
          ctx.strokeStyle = rgba(C.fg, 0.22); ctx.lineWidth = 0.9; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]);
          if (dates[0]) labelCanvas(ctx, dates[0].slice(5), pad.l, H - 10, C.fg3, C.bg, 'left', `400 9px ${C.mono}`);
          if (dates[nD - 1]) labelCanvas(ctx, dates[nD - 1].slice(5), pad.l + pw, H - 10, C.fg3, C.bg, 'right', `400 9px ${C.mono}`);

          {
            const rx0 = beginSidePanel(ctx, C, W, leftW, H), rw = W - rx0 - 12;
            const H2 = narrow ? RIGHT_H.daily - 14 : H;
            labelCanvas(ctx, 'EPM change in the 2025–26 playoffs', rx0, 10, C.fg2, C.bg, 'left', `600 11px ${C.sans}`);

            const poAll = D.playoff_shift || [];
            const picks = [...poAll.slice(0, 5), ...poAll.slice(-4)];
            const dMin = -8.4, dMax = 4.6;
            const dx = v => rx0 + 76 + ((clamp(v, dMin, dMax) - dMin) / (dMax - dMin)) * (rw - 116);
            const z0 = dx(0);
            ctx.beginPath(); ctx.moveTo(z0, 24); ctx.lineTo(z0, H2 - 18);
            ctx.strokeStyle = C.line2; ctx.lineWidth = 1; ctx.stroke();

            picks.forEach((r, i) => {
              const cy = 36 + i * 33;
              const px = dx(r.delta);
              const col = r.delta >= 0 ? C.teal : C.red;
              ctx.beginPath(); ctx.moveTo(z0, cy); ctx.lineTo(px, cy);
              ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
              ctx.beginPath(); ctx.arc(px, cy, 4, 0, Math.PI * 2);
              ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = C.bg; ctx.lineWidth = 1.2; ctx.stroke();
              labelCanvas(ctx, shortName(r.name), rx0 + 70, cy, C.fg2, C.bg, 'right', `500 9.8px ${C.sans}`);
              labelCanvas(ctx, sgn(r.delta, 2), rx0 + rw, cy, col, C.bg, 'right', `600 9.5px ${C.mono}`);
            });
            ctx.restore();
          }
        }
      },
      onTap(px, py) { this.onMove(px, py); },
      onMove(px, py) {
        if (tab === 'daily') {
          const dates = D.daily_dates || [];
          const leftW = isNarrow(stage2D.cw) ? stage2D.cw : Math.round(stage2D.cw * 0.59);
          const padL = 34, pw = leftW - 132;
          if (px >= padL && px <= padL + pw) {
            dailyHoverIdx = clamp(Math.round(((px - padL) / pw) * (dates.length - 1)), 0, dates.length - 1);
            updateReadout();
          }
        } else if (tab === 'matrix' && matrixGeo) {
          const { x0, y0, cell, n } = matrixGeo;
          const c = Math.floor((px - x0) / cell), r = Math.floor((py - y0) / cell);
          const next = (r >= 0 && r < n && c >= 0 && c < n) ? { r, c } : null;
          if (JSON.stringify(next) !== JSON.stringify(matrixHoverCell)) { matrixHoverCell = next; updateReadout(); }
        }
      },
      onLeave() { if (matrixHoverCell) { matrixHoverCell = null; updateReadout(); } },
    });

    function updateReadout() {
      if (tab === 'matrix' && matrixHoverCell) {
        const { r, c } = matrixHoverCell;
        const v = D.corr[r][c];
        ui.out.innerHTML = `<span>How alike two models rank 276 players: <strong>${esc(D.corr_labels[r])} and ${esc(D.corr_labels[c])}, <span class="${v >= 0.7 ? 'blue' : r === 7 || c === 7 ? 'red' : 'teal'}">${v.toFixed(2)}</span></strong></span><span class="mono">1.00 = the same order</span>`;
        return;
      }
      if (tab === 'daily') {
        const dt = (D.daily_dates || [])[dailyHoverIdx] || '2026-12-02';
        const getVal = nm => { const s = (D.daily_series || []).find(x => normKey(x.name) === nm); return s ? s.vals[dailyHoverIdx] : null; };
        ui.out.innerHTML = `<span><strong>${esc(dt)}</strong> · Wemby <span class="red">${sgn(getVal('victor wembanyama'), 2)}</span> · Flagg <span class="teal">${sgn(getVal('cooper flagg'), 2)}</span> · <span class="gold">★ LeBron ${sgn(getVal('lebron james'), 2)}</span></span>`;
        return;
      }
      const p = findPlayer(hoverName || selName);
      const isL = isLeBron(p.name);
      const extras = [
        p.darko != null ? `DARKO ${sgn(p.darko, 1)}` : '',
        p.lebron != null ? `LEBRON ${sgn(p.lebron, 2)}` : '',
        p.lvg != null ? `AWS Lvg ${p.lvg.toFixed(2)}` : '',
      ].filter(Boolean).join(' · ');
      ui.out.innerHTML = `<span><strong class="${isL ? 'gold' : ''}">${isL ? '★ ' : ''}${esc(p.name)}</strong> (${esc(p.team)}, season age ${p.age}, <span class="${p.z >= 3 ? 'red' : isL ? 'gold' : 'blue'}">${sgn(p.z, 2)}σ</span>) · EPM <strong>${sgn(p.epm, 2)}</strong> · xEPM ${sgn(p.x_epm, 2)} · my RAPM <span class="teal">${sgn(p.rapm, 2)}</span> · BPM ${sgn(p.bpm, 1)}</span><span class="mono">${esc(extras || `Rank #${p.rk} of 276`)}</span>`;
    }

    function setMode(m) {
      actBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
      if (m === 'x_epm' || m === 'rapm' || m === 'age') {
        tab = '3d';
        wrap3D.hidden = false; wrap2D.hidden = true; ui.subpills.hidden = false;
        applyMetricTargets(m);
        ui.setLegend(m === 'age'
          ? [['red', 'Wembanyama (+4.59σ)'], ['blue', 'Curry (+3.52σ)'], ['gold', '★ LeBron (+0.71σ)']]
          : [['red', 'Wembanyama'], ['gold', '★ LeBron'], ['teal', 'Two-way'], ['blue', 'Offense']]);
        orbit.wake();
      } else {
        tab = m;
        wrap3D.hidden = true; wrap2D.hidden = false;
        ui.subpills.hidden = m === 'daily';
        if (m === 'matrix') {
          ui.setLegend([['blue', 'Strong agreement'], ['amber', 'Weak'], ['red', 'How much each follows hot shooting']]);
        } else {
          ui.setLegend([['red', 'Wemby (+3.20)'], ['teal', 'Flagg (+2.87)'], ['gold', '★ LeBron (−0.66)'], ['blue', 'Superstars']]);
        }
        matrixHoverCell = null;
        stage2D.resize();
      }
      updateReadout();
    }

    actBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.m)));
    spotBtns.forEach(b => b.addEventListener('click', () => {
      selName = b.dataset.pick; hoverName = null; matrixHoverCell = null;
      spotBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      updateReadout();
      if (tab === '3d') orbit.wake(); else stage2D.renderOnce();
    }));

    updateReadout();
    fig._do = action => {
      if (action === 'morph-rapm') setMode('rapm');
      else if (action === 'morph-age') { selName = 'LeBron James'; spotBtns.forEach(b => b.setAttribute('aria-pressed', String(isLeBron(b.dataset.pick)))); setMode('age'); }
      else if (action === 'matrix') setMode('matrix');
      else if (action === 'daily' || action === 'playoffs') setMode('daily');
      else if (action.startsWith('pick-')) {
        const map = { wemby: 'Victor Wembanyama', lebron: 'LeBron James', edey: 'Zach Edey', sabonis: 'Domantas Sabonis', caruso: 'Alex Caruso', flagg: 'Cooper Flagg' };
        const nm = map[action.slice(5)] || action.slice(5);
        selName = nm; hoverName = null;
        spotBtns.forEach(b => b.setAttribute('aria-pressed', String(normKey(b.dataset.pick) === normKey(nm))));
        if (action === 'pick-edey' || action === 'pick-sabonis') setMode('rapm');
        else if (action === 'pick-lebron') setMode('age');
        else setMode('x_epm');
      }
    };
  }

  // =========================================================================
  // FIGURE 4: SHOWSTOPPER — Organic 7-World Behavioral Constellation
  //           (Wemby + LeBron share the 12-man Unicorn Hub Bigs world, 2025–26)
  //           + Interactive Switchability Halo Rings & Team Defensive Luck Audit
  // =========================================================================
  function mountArchetypes(fig, D) {
    let tab = 'worlds';
    let filterCid = null;
    let selPlayer = (D.players || []).find(p => isWemby(p.name)) || D.players[0];
    let hoverPlayer = null;
    let selDef = (D.defenders || []).find(p => isWemby(p.name)) || D.defenders[0];
    let hoverDef = null;
    let hoverTeamLuck = null;
    let hits = [];
    let teamHits = [];

    const clMap = {};
    (D.clusters || []).forEach(c => { clMap[c.id] = c; });

    const ui = makeShell(fig, [
      ['red', 'Hub Bigs (+3.2)'],
      ['gold', '★ LeBron (Hub Big)'],
      ['blue', 'Engines (+1.1)'],
      ['teal', 'Rim (+0.8)'],
    ], `<button type="button" data-t="worlds" aria-pressed="true">Seven groups</button><button type="button" data-t="defense" aria-pressed="false">Defense</button>`);

    const subShort = { 5: 'Hub Bigs', 1: 'Engines', 3: 'Rim Anchors', 4: 'Stretch Bigs', 2: 'Wings', 0: 'Shooters', 6: '3&D' };
    ui.subpills.hidden = false;
    ui.subpills.innerHTML = `<button type="button" data-cid="all" aria-pressed="true">All 327</button>` +
      (D.clusters || []).map(c => `<button type="button" data-cid="${c.id}" aria-pressed="false">${esc(subShort[c.id] || c.short)} (${sgn(c.epm, 1)})</button>`).join('');
    const cidBtns = all('[data-cid]', ui.subpills);
    const tBtns = all('[data-t]', ui.actions);

    function setTab(next) {
      tab = next;
      hoverPlayer = null; hoverDef = null; hoverTeamLuck = null;
      tBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === tab)));
      ui.subpills.hidden = tab !== 'worlds';
      if (tab === 'worlds') {
        ui.setLegend([
          ['red', 'Hub Bigs (+3.2)'],
          ['gold', '★ LeBron (Hub Big)'],
          ['blue', 'Engines (+1.1)'],
          ['teal', 'Rim (+0.8)'],
        ]);
      } else {
        ui.setLegend([
          ['blue', 'Guards %'],
          ['amber', 'Forwards %'],
          ['red', 'Centers %'],
          ['gold', '★ LeBron (0.87)'],
        ]);
      }
      updateReadout();
      stage.resize();
    }

    tBtns.forEach(b => b.addEventListener('click', () => setTab(b.dataset.t)));
    cidBtns.forEach(b => b.addEventListener('click', () => {
      filterCid = b.dataset.cid === 'all' ? null : Number(b.dataset.cid);
      cidBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      if (filterCid != null) {
        const top = (D.players || []).filter(p => p.cid === filterCid).sort((a, b2) => b2.epm - a.epm)[0];
        if (top) selPlayer = top;
      }
      updateReadout();
      stage.renderOnce();
    }));

    function updateReadout() {
      if (tab === 'worlds') {
        const p = hoverPlayer || selPlayer;
        const c = clMap[p.cid] || D.clusters[0];
        const isL = isLeBron(p.name);
        ui.out.innerHTML = `<span><strong class="${isL ? 'gold' : ''}">${isL ? '★ ' : ''}${esc(p.name)}</strong> (${esc(p.team)}, 2025–26) · <strong style="color:${c.color}">${esc(c.name)}</strong> · EPM <strong>${sgn(p.epm, 1)}</strong> (${sgn(p.o, 1)} O / ${sgn(p.d, 1)} D) · ${fmtHeight(p.ht)} · ${p.usg != null ? p.usg + '% USG' : ''}</span><span class="mono">Group average: ${sgn(c.epm, 2)} EPM (${c.n} players)</span>`;
      } else if (hoverTeamLuck) {
        const t = hoverTeamLuck;
        ui.out.innerHTML = `<span><strong>${esc(t.name)}</strong> · opponents should shoot <strong>${t.opp_sq}%</strong> eFG and shot <strong>${t.opp_efg}%</strong> (<span class="${t.luck >= 2 ? 'amber' : t.luck <= -2 ? 'red' : 'teal'}">${sgn(t.luck, 2)} points of luck</span>) · allowed ${t.drtg} per 100</span><span class="mono">Net ${sgn(t.net, 1)}</span>`;
      } else {
        const d = hoverDef || selDef;
        const isL = isLeBron(d.name);
        const rimTxt = d.rim_fg != null ? `${d.rim_fg}% rim DFG%` : `${d.defl} defl/36`;
        ui.out.innerHTML = `<span><strong class="${isL ? 'gold' : ''}">${isL ? '★ ' : ''}${esc(d.name)}</strong> (${esc(d.team)}, 2025–26) · guarded <span class="blue">${d.g}% guards</span>, <span class="amber">${d.f}% forwards</span>, <span class="red">${d.c}% centers</span> (balance <strong>${d.ent.toFixed(2)}</strong>) · D-EPM <span class="teal">${sgn(d.d_epm, 2)}</span> · DRAPM ${sgn(d.drapm, 2)} · ${rimTxt}</span><span class="mono">${touchOnly ? 'Tap' : 'Hover'} a team in the luck panel</span>`;
      }
    }

    const LUCK_H = 340, RADAR_H = 166;
    const stage = create2DStage(fig, ui.view, {
      height: 356,
      heightFor: w => 356 + (isNarrow(w) ? (tab === 'defense' ? LUCK_H : RADAR_H) : 0),
      label: 'Unsupervised 7-world NBA behavioral constellation with floating radar and defensive switchability rings',
      draw(ctx, st, C) {
        const W = st.cw, narrow = isNarrow(W);
        const H = narrow ? st.ch - (tab === 'defense' ? LUCK_H : RADAR_H) : st.ch;
        hits = []; teamHits = [];

        if (tab === 'worlds') {
          const pad = { l: 34, r: 34, t: 22, b: 34 };
          const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
          let xLo = 1e9, xHi = -1e9, yLo = 1e9, yHi = -1e9;
          (D.players || []).forEach(p => {
            if (p.pc1 < xLo) xLo = p.pc1; if (p.pc1 > xHi) xHi = p.pc1;
            if (p.pc2 < yLo) yLo = p.pc2; if (p.pc2 > yHi) yHi = p.pc2;
          });
          const xPad = (xHi - xLo) * 0.08, yPad = (yHi - yLo) * 0.11;
          const xMin = xLo - xPad, xMax = xHi + xPad, yMin = yLo - yPad, yMax = yHi + yPad;
          const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
          const sy = v => pad.t + ph - ((v - yMin) / (yMax - yMin)) * ph;

          const ox = sx(0), oy = sy(0);
          ctx.beginPath(); ctx.moveTo(ox, pad.t); ctx.lineTo(ox, pad.t + ph); ctx.moveTo(pad.l, oy); ctx.lineTo(pad.l + pw, oy);
          ctx.strokeStyle = C.line; ctx.lineWidth = 0.85; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
          labelCanvas(ctx, '← plays inside', pad.l, H - 10, C.fg3, C.bg, 'left', `500 11px ${C.sans}`);
          labelCanvas(ctx, 'runs the offense →', pad.l + pw, H - 10, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);

          (D.clusters || []).forEach(cl => {
            const pts = (D.players || []).filter(p => p.cid === cl.id).map(p => [sx(p.pc1), sy(p.pc2)]);
            const dim = filterCid != null && filterCid !== cl.id;
            drawSmoothHull(ctx, pts, 10);
            ctx.fillStyle = rgba(cl.color, dim ? 0.025 : 0.095); ctx.fill();
            ctx.strokeStyle = rgba(cl.color, dim ? 0.12 : 0.36); ctx.lineWidth = filterCid === cl.id ? 1.6 : 0.95; ctx.stroke();
          });

          const act = hoverPlayer || selPlayer;
          let lbjPt = null;
          (D.players || []).forEach(p => {
            const cl = clMap[p.cid];
            const x = sx(p.pc1), y = sy(p.pc2);
            const isAct = act && p.name === act.name;
            const isL = isLeBron(p.name);
            const dim = filterCid != null && filterCid !== p.cid && !isAct && !isL;
            const r = clamp(2.6 + Math.max(0, p.epm + 2) * 0.36, 2.5, 6.2) + (isAct ? 2.4 : 0);

            if (isL) {
              lbjPt = { p, x, y, r: 6.2, isAct };
              drawGoldDiamond(ctx, x, y, isAct ? 7.2 : 5.8, C, isAct);
            } else {
              if (isAct) {
                ctx.beginPath(); ctx.arc(x, y, r + 4.5, 0, Math.PI * 2);
                ctx.strokeStyle = rgba(cl.color, 0.55); ctx.lineWidth = 1.5; ctx.stroke();
              }
              ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
              ctx.fillStyle = rgba(cl.color, dim ? 0.16 : isAct ? 0.98 : 0.72);
              ctx.fill();
              if (isAct) { ctx.strokeStyle = C.fg; ctx.lineWidth = 1.6; ctx.stroke(); }
            }
            hits.push({ p, x, y, r: r + 7 });
          });

          const placer = createLabelPlacer(4, 2);
          if (act) {
            const ax = sx(act.pc1), ay = sy(act.pc2);
            const lbl = `${isLeBron(act.name) ? '★ ' : ''}${shortName(act.name)} (${sgn(act.epm, 1)})`;
            const al = ax > W - 160 ? 'right' : 'left';
            const lx = al === 'right' ? ax - 10 : ax + 10;
            if (placer.tryPlace(ctx, lbl, lx, ay - 9, al, `600 10.5px ${C.sans}`, true)) {
              labelCanvas(ctx, lbl, lx, ay - 9, isLeBron(act.name) ? C.gold : C.fg, C.bg, al, `600 10.5px ${C.sans}`);
            }
          }
          if (lbjPt && (!act || !isLeBron(act.name))) {
            const lbl = '★ LeBron (Hub Big)';
            const { x, y } = lbjPt, font = `600 10px ${C.sans}`;
            const [lx, ly, al] = placer.pick(ctx, lbl, [[x + 10, y + 1, 'left'], [x, y + 19, 'center']], font, true);
            labelCanvas(ctx, lbl, lx, ly, C.gold, C.bg, al, font);
          }

          (D.clusters || []).forEach(cl => {
            const pts = (D.players || []).filter(p => p.cid === cl.id);
            if (!pts.length) return;
            const mx = pts.reduce((a, b) => a + b.pc1, 0) / pts.length;
            const my = pts.reduce((a, b) => a + b.pc2, 0) / pts.length;
            const dim = filterCid != null && filterCid !== cl.id;
            const lbl = `${cl.short} · ${sgn(cl.epm, 1)}`;
            const font = `600 10px ${C.sans}`;
            const cx = clamp(sx(mx), pad.l + 54, W - pad.r - 58);
            const cy = clamp(sy(my) - 10, pad.t + 10, pad.t + ph - 14);
            const spot = placer.pick(ctx, lbl, [0, 18, -18, 36].map(dy => [cx, cy + dy, 'center']), font, filterCid === cl.id || cl.id === 5 || cl.id === 3);
            if (spot) labelCanvas(ctx, lbl, spot[0], spot[1], rgba(cl.color, dim ? 0.35 : 0.95), C.bg, 'center', font);
          });

          // Live Vertex-Dotted 6-Axis Corner Radar (zero card box!)
          if (act) {
            const cl = clMap[act.cid];
            const rx = narrow ? W / 2 : W - 88, ry = narrow ? H + 92 : 92, rad = 46;
            const axes = ['Height', 'On ball', 'Drives', 'Threes', 'Screens', 'Rim'];
            labelCanvas(ctx, `${shortName(act.name)} vs ${cl.short}`, rx, ry - 78, isLeBron(act.name) ? C.gold : C.fg2, C.bg, 'center', `600 8.8px ${C.mono}`);
            [0.33, 0.66, 1.0].forEach(k => {
              ctx.beginPath();
              for (let i = 0; i < 6; i++) {
                const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
                const px = rx + Math.cos(a) * rad * k, py = ry + Math.sin(a) * rad * k;
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.strokeStyle = rgba(C.fg3, k === 1 ? 0.24 : 0.13); ctx.lineWidth = 0.8; ctx.stroke();
            });
            axes.forEach((ax, i) => {
              const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
              ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(a) * rad, ry + Math.sin(a) * rad);
              ctx.strokeStyle = rgba(C.fg3, 0.14); ctx.lineWidth = 0.7; ctx.stroke();
              labelCanvas(ctx, ax, rx + Math.cos(a) * (rad + 12), ry + Math.sin(a) * (rad + 12), C.fg3, C.bg, 'center', `500 8.4px ${C.mono}`);
            });
            const drawPoly = (vals, fill, stroke, lw, dots = false) => {
              const pts = [];
              ctx.beginPath();
              vals.forEach((v, i) => {
                const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
                const rr = rad * clamp((v || 0) / 100, 0.05, 1);
                const px = rx + Math.cos(a) * rr, py = ry + Math.sin(a) * rr;
                pts.push([px, py]);
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              });
              ctx.closePath();
              if (fill) { ctx.fillStyle = fill; ctx.fill(); }
              ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
              if (dots) {
                pts.forEach(([px, py]) => {
                  ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2);
                  ctx.fillStyle = stroke; ctx.fill();
                });
              }
            };
            if (cl && cl.radar) drawPoly(cl.radar, rgba(cl.color, 0.16), rgba(cl.color, 0.45), 1.05, false);
            if (act.radar) drawPoly(act.radar, rgba(isLeBron(act.name) ? C.gold : cl.color, 0.12), isLeBron(act.name) ? C.gold : C.fg, 1.75, true);
          }
        } else {
          // Defense Tab: Left = 3-Color Switchability Halo Rings + LeBron gold ring, Right = Interactive Team Luck Audit
          const leftW = narrow ? W : Math.round(W * 0.58);
          const pad = { l: 40, r: 16, t: 24, b: 36 };
          const pw = leftW - pad.l - pad.r, ph = H - pad.t - pad.b;
          const sx = v => pad.l + ((clamp(v, 0.42, 1.02) - 0.42) / 0.60) * pw;
          const sy = v => pad.t + ph - ((clamp(v, -2.5, 5.5) + 2.5) / 8.0) * ph;

          [0.5, 0.7, 0.9, 1.0].forEach(x => {
            const px = sx(x);
            ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph);
            ctx.strokeStyle = C.line; ctx.lineWidth = 0.75; ctx.stroke();
            labelCanvas(ctx, x.toFixed(1), px, pad.t + ph + 13, C.fg3, C.bg, 'center', `400 9.5px ${C.mono}`);
          });
          [-2, 0, 2, 4].forEach(y => {
            const py = sy(y);
            ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py);
            ctx.strokeStyle = y === 0 ? C.line2 : C.line; ctx.lineWidth = y === 0 ? 1 : 0.75; ctx.stroke();
            labelCanvas(ctx, sgn(y, 0), pad.l - 6, py, C.fg3, C.bg, 'right', `400 9.5px ${C.mono}`);
          });
          labelCanvas(ctx, 'Guards everyone equally →', pad.l + pw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);
          labelCanvas(ctx, 'Better defender (D-EPM, 2025–26) ↑', pad.l + 4, 10, C.fg2, C.bg, 'left', `600 11px ${C.sans}`);

          const defName = n => (/^(Amen|Ausar) Thompson$/.test(n) ? n : shortName(n));
          const actD = hoverDef || selDef;
          const KEY_DEF = new Set(['victor wembanyama', 'lebron james', 'alex caruso', 'neemias queta', 'rudy gobert', 'dyson daniels', 'amen thompson', 'ausar thompson', 'chet holmgren', 'evan mobley', 'bam adebayo']);
          const placer = createLabelPlacer(4, 2);
          const toLabel = [];

          (D.defenders || []).forEach(d => {
            const x = sx(d.ent), y = sy(d.d_epm);
            const isAct = actD && d.name === actD.name;
            const isL = isLeBron(d.name);
            const isHi = d.d_epm >= 2.0 || isAct || isL || KEY_DEF.has(normKey(d.name));
            const r = isAct ? 9.5 : isL ? 7.6 : isHi ? 6.8 : 3.2;

            if (isHi) {
              const gFrac = (d.g || 0) / 100, fFrac = (d.f || 0) / 100, cFrac = Math.max(0, 1 - gFrac - fFrac);
              let a0 = -Math.PI / 2;
              [[gFrac, C.blue], [fFrac, C.amber], [cFrac, C.red]].forEach(([fr, col]) => {
                if (fr <= 0.01) return;
                const a1 = a0 + fr * Math.PI * 2;
                ctx.beginPath(); ctx.arc(x, y, r, a0, a1);
                ctx.strokeStyle = col; ctx.lineWidth = isAct || isL ? 3.0 : 2.3; ctx.stroke();
                a0 = a1;
              });
              ctx.beginPath(); ctx.arc(x, y, r - 2.3, 0, Math.PI * 2);
              ctx.fillStyle = isL ? C.gold : isAct ? C.fg : C.bg; ctx.fill();
            } else {
              ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
              ctx.fillStyle = rgba(C.slate, 0.34); ctx.fill();
            }
            hits.push({ p: d, x, y, r: r + 7 });
            if (isAct || isL || KEY_DEF.has(normKey(d.name))) toLabel.push({ d, x, y, r, isAct, isL });
          });

          toLabel.sort((a, b) => (b.isAct ? 2 : b.isL ? 1 : 0) - (a.isAct ? 2 : a.isL ? 1 : 0) || b.d.d_epm - a.d.d_epm);
          toLabel.forEach(({ d, x, y, r, isAct, isL }) => {
            const lbl = isL ? '★ LeBron (0.87)' : isAct ? `${defName(d.name)} (${d.ent.toFixed(2)})` : defName(d.name);
            const font = `${isAct || isL ? '600 10.4px' : '500 9.6px'} ${C.sans}`;
            const cands = [[x - r - 6, y, 'right'], [x + r + 6, y, 'left'], [x, y - r - 8, 'center']];
            const spot = placer.pick(ctx, lbl, cands, font, isAct || isL);
            if (spot) {
              const [lx, ly, al] = spot;
              labelCanvas(ctx, lbl, lx, ly, isL ? C.gold : isAct ? C.fg : C.fg2, C.bg, al, font);
            }
          });

          {
            const rx0 = beginSidePanel(ctx, C, W, leftW, H), rPadL = narrow ? 8 : 32, rPadR = 14;
            const rw = W - rx0 - rPadL - rPadR;
            const ph = (narrow ? LUCK_H - 14 : H) - pad.t - pad.b, hitY = narrow ? H + 14 : 0;

            const xMin = 49.5, xMax = 56.8, yMin = 46.5, yMax = 60.5;
            const tx = v => rx0 + rPadL + ((clamp(v, xMin, xMax) - xMin) / (xMax - xMin)) * rw;
            const ty = v => pad.t + ph - ((clamp(v, yMin, yMax) - yMin) / (yMax - yMin)) * ph;

            labelCanvas(ctx, 'Opponents’ shooting, 2026–27 ↑', rx0, 10, C.fg2, C.bg, 'left', `600 11px ${C.sans}`);
            [51, 53, 55].forEach(v => {
              const px = tx(v);
              ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph);
              ctx.strokeStyle = C.line; ctx.lineWidth = 0.7; ctx.stroke();
              labelCanvas(ctx, `${v}%`, px, pad.t + ph + 13, C.fg3, C.bg, 'center', `400 9px ${C.mono}`);
            });
            ctx.beginPath(); ctx.moveTo(tx(50), ty(50)); ctx.lineTo(tx(56.5), ty(56.5));
            ctx.strokeStyle = C.line2; ctx.lineWidth = 1.1; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);
            labelCanvas(ctx, 'below the line: lucky', rx0 + rPadL + rw, ty(48.0), C.amber, C.bg, 'right', `500 9px ${C.sans}`);
            labelCanvas(ctx, 'Shooting expected →', rx0 + rPadL + rw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);

            const rPlacer = createLabelPlacer(3, 2);
            const KEY_DL = new Set(['MIN', 'SAS', 'BOS', 'DET', 'PHI', 'OKC', 'SAC', 'WAS']);
            (D.team_def_luck || []).forEach(t => {
              const x = tx(t.opp_sq), y = ty(t.opp_efg), yFair = ty(t.opp_sq);
              const isHov = hoverTeamLuck && hoverTeamLuck.abbr === t.abbr;
              const col = t.luck >= 2.0 ? C.amber : t.luck <= -2.0 ? C.red : C.teal;
              ctx.beginPath(); ctx.moveTo(x, yFair); ctx.lineTo(x, y);
              ctx.strokeStyle = rgba(col, isHov ? 0.95 : 0.48); ctx.lineWidth = isHov ? 2.2 : 1.2; ctx.stroke();
              ctx.beginPath(); ctx.arc(x, y, isHov ? 6 : KEY_DL.has(t.abbr) ? 4.4 : 3.1, 0, Math.PI * 2);
              ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = isHov ? C.fg : C.bg; ctx.lineWidth = isHov ? 1.6 : 1; ctx.stroke();
              teamHits.push({ t, x, y: y + hitY, r: 12 });
              if (isHov || KEY_DL.has(t.abbr)) {
                const lbl = isHov ? `${t.abbr} (${sgn(t.luck, 1)}%)` : t.abbr === 'MIN' ? 'MIN (+5.7%)' : t.abbr;
                if (rPlacer.tryPlace(ctx, lbl, x + 6, y, 'left', `600 9.5px ${C.sans}`, isHov || t.abbr === 'MIN' || t.abbr === 'SAS')) {
                  labelCanvas(ctx, lbl, x + 6, y, isHov ? C.fg : col, C.bg, 'left', `600 9.5px ${C.sans}`);
                }
              }
            });
            ctx.restore();
          }
        }
      },
      onMove(px, py) {
        if (tab === 'defense' && teamHits.length) {
          let bestT = null, bdT = 22;
          teamHits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bdT) { bdT = d; bestT = h.t; } });
          if (bestT) {
            if (bestT !== hoverTeamLuck) { hoverTeamLuck = bestT; hoverDef = null; updateReadout(); }
            return;
          } else if (hoverTeamLuck) { hoverTeamLuck = null; updateReadout(); }
        }
        let best = null, bd = 22;
        hits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h.p; } });
        if (tab === 'worlds') { if (best !== hoverPlayer) { hoverPlayer = best; updateReadout(); } }
        else { if (best !== hoverDef) { hoverDef = best; updateReadout(); } }
      },
      onTap(px, py) { if (tab === 'defense') this.onMove(px, py); },
      onLeave() { hoverPlayer = null; hoverDef = null; hoverTeamLuck = null; updateReadout(); },
      onClick(px, py) {
        let best = null, bd = 24;
        hits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h.p; } });
        if (best) { if (tab === 'worlds') selPlayer = best; else selDef = best; hoverTeamLuck = null; updateReadout(); }
      },
    });

    updateReadout();
    fig._do = action => {
      if (action === 'hub-bigs' || action === 'lebron-world') {
        setTab('worlds'); filterCid = 5;
        cidBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cid === '5')));
        selPlayer = (D.players || []).find(p => action === 'lebron-world' ? isLeBron(p.name) : isWemby(p.name)) || selPlayer;
        updateReadout(); stage.renderOnce();
      } else if (action === 'rim-anchors') {
        setTab('worlds'); filterCid = 3;
        cidBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cid === '3')));
        selPlayer = (D.players || []).filter(p => p.cid === 3).sort((a, b) => b.epm - a.epm)[0] || selPlayer;
        updateReadout(); stage.renderOnce();
      } else if (action === 'defense') {
        setTab('defense');
      } else if (action.startsWith('def-')) {
        setTab('defense');
        const map = { wemby: 'Victor Wembanyama', lebron: 'LeBron James', queta: 'Neemias Queta' };
        const target = (D.defenders || []).find(d => normKey(d.name) === normKey(map[action.slice(4)] || action.slice(4)));
        if (target) selDef = target;
        updateReadout(); stage.renderOnce();
      }
    };
  }

  // =========================================================================
  // FIGURE 5: SHOWSTOPPER — The $221.7M Second-Apron Cliff & Elastic Surplus Field
  //           (Featuring LeBron James's $3.88M / +$21.1M veteran bargain in royal gold!)
  // =========================================================================
  function mountCap(fig, D) {
    let tab = 'wall';
    let marketFilter = 'all';
    let selTeam = 'SAS';
    let hoverTeam = null;
    let selPlayer = (D.players || []).find(p => isWemby(p.name)) || D.players[0];
    let hoverPlayer = null;
    let hits = [];

    const ui = makeShell(fig, [
      ['teal', 'Ring: value from rookie deals'],
      ['red', 'Second apron, $221.7M'],
      ['gold', '★ LeBron (PHI)'],
    ], `<button type="button" data-c="wall" aria-pressed="true">Payrolls</button><button type="button" data-c="market" aria-pressed="false">Contracts</button>`);

    ui.subpills.innerHTML = `<button type="button" data-mf="all" aria-pressed="true">All 418</button><button type="button" data-mf="rookie" aria-pressed="false">Rookie deals</button><button type="button" data-mf="steals" aria-pressed="false">Bargains</button><button type="button" data-mf="albatross" aria-pressed="false">Albatrosses</button>`;
    const mfBtns = all('[data-mf]', ui.subpills);
    const tabBtns = all('[data-c]', ui.actions);

    function setTab(next) {
      tab = next;
      tabBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === tab)));
      ui.subpills.hidden = tab !== 'market';
      if (tab === 'wall') {
        ui.setLegend([
          ['teal', 'Ring: value from rookie deals'],
          ['red', 'Second apron, $221.7M'],
          ['gold', '★ LeBron (PHI)'],
        ]);
      } else {
        ui.setLegend([
          ['teal', 'Underpaid'],
          ['gold', '★ LeBron (+$21M)'],
          ['red', 'Overpaid'],
          ['dash', 'What teams pay for that many wins'],
        ]);
      }
      updateReadout();
      stage.renderOnce();
    }

    tabBtns.forEach(b => b.addEventListener('click', () => setTab(b.dataset.c)));
    mfBtns.forEach(b => b.addEventListener('click', () => {
      marketFilter = b.dataset.mf;
      mfBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      if (marketFilter === 'albatross') {
        const worst = (D.players || []).slice().sort((a, b2) => a.surp - b2.surp)[0];
        if (worst) selPlayer = worst;
      } else if (marketFilter === 'steals') {
        selPlayer = (D.players || []).find(p => isLeBron(p.name)) || selPlayer;
      } else {
        selPlayer = (D.players || []).find(p => isWemby(p.name)) || selPlayer;
      }
      updateReadout(); stage.renderOnce();
    }));

    const getTeam = abbr => (D.teams || []).find(t => t.abbr === abbr) || D.teams[0];

    function updateReadout() {
      if (tab === 'wall') {
        const t = getTeam(hoverTeam || selTeam);
        const top3 = t.abbr === 'PHI'
          ? `${t.roster.slice(0, 2).map(r => `${shortName(r.name)} $${r.sal.toFixed(1)}M`).join(', ')} … LeBron $3.88M (+$21.1M)`
          : (t.roster || []).slice(0, 3).map(r => `${shortName(r.name)} $${r.sal.toFixed(1)}M`).join(', ');
        ui.out.innerHTML = `<span><strong>${esc(t.name)}</strong> · <strong>$${t.pay27.toFixed(1)}M</strong>, $${(D.thresholds.apron2 - t.pay27).toFixed(1)}M below the second apron · playing like a <strong>${Math.round(t.exp_w)}</strong>-win team · rookie deals worth <span class="teal">+$${t.rookie_surplus.toFixed(1)}M</span> · ${t.inj_out} games lost to injury</span><span class="mono">${esc(top3)}</span>`;
      } else {
        const p = hoverPlayer || selPlayer;
        const isL = isLeBron(p.name);
        ui.out.innerHTML = `<span><strong class="${isL ? 'gold' : ''}">${isL ? '★ ' : ''}${esc(p.name)}</strong> (${esc(p.team)}${p.rookie ? ', Rookie' : isL ? ', Vet Min' : ''}) · paid <strong>$${p.sal.toFixed(2)}M</strong>, worth $${p.fair.toFixed(1)}M (<span class="${isL ? 'gold' : p.surp >= 0 ? 'teal' : 'red'}">${sgn(p.surp, 1)}M</span>) · ${p.ew.toFixed(1)} projected wins</span><span class="mono">xEPM ${sgn(p.x_epm, 1)}</span>`;
      }
    }

    const stage = create2DStage(fig, ui.view, {
      height: 350,
      label: 'NBA 2026–27 Second-Apron payroll wall and 400-player elastic contract surplus field',
      draw(ctx, st, C) {
        const W = st.cw, H = st.ch;
        hits = [];
        const small = W < 480;
        const pad = { l: 44, r: 24, t: tab === 'wall' && small ? 48 : 24, b: 36 };
        const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

        if (tab === 'wall') {
          const xMin = 138, xMax = 236, yMin = 12, yMax = 72;
          const sx = v => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
          const sy = v => pad.t + ph - ((v - yMin) / (yMax - yMin)) * ph;
          const th = D.thresholds;

          const wallX = sx(th.apron2);
          ctx.save();
          ctx.beginPath(); ctx.rect(wallX, pad.t, pad.l + pw - wallX, ph); ctx.clip();
          ctx.fillStyle = rgba(C.red, 0.055); ctx.fillRect(wallX, pad.t, pad.l + pw - wallX, ph);
          ctx.strokeStyle = rgba(C.red, 0.14); ctx.lineWidth = 1;
          for (let d = -ph; d < pw; d += 9) {
            ctx.beginPath(); ctx.moveTo(wallX + d, pad.t); ctx.lineTo(wallX + d + ph, pad.t + ph); ctx.stroke();
          }
          ctx.restore();

          [20, 35, 50, 65].forEach(y => {
            const py = sy(y);
            ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py);
            ctx.strokeStyle = C.line; ctx.lineWidth = 0.75; ctx.stroke();
            labelCanvas(ctx, `${y}W`, pad.l - 7, py, C.fg3, C.bg, 'right', `400 9.5px ${C.mono}`);
          });

          [
            [th.cap, 'Cap $165M', C.fg3, false, 'right', small ? 10 : pad.t - 8],
            [th.tax, 'Tax $200.4M', C.amber, false, 'right', small ? 36 : pad.t - 8],
            [th.apron1, 'First apron $209M', C.amber, false, 'right', small ? 23 : pad.t + ph - 9],
            [th.apron2, 'Second apron $221.7M', C.red, true, 'right', small ? 10 : pad.t - 8],
          ].forEach(([val, lbl, col, bold, al, ly]) => {
            const x = sx(val);
            ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph);
            ctx.strokeStyle = bold ? C.red : rgba(col, 0.55);
            ctx.lineWidth = bold ? 2.1 : 1;
            if (!bold) ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
            labelCanvas(ctx, lbl, x + (al === 'left' ? 4 : -4), ly, col, C.bg, al, `${bold ? '700' : '500'} 8.8px ${C.mono}`);
          });

          const midForb = wallX + (pad.l + pw - wallX) * 0.5;
          labelCanvas(ctx, small ? '0/30' : '0 of 30', midForb, pad.t + ph * 0.44, C.red, C.bg, 'center', `700 ${small ? 11 : 12}px ${C.mono}`);
          labelCanvas(ctx, 'over', midForb, pad.t + ph * 0.44 + 14, rgba(C.red, 0.8), C.bg, 'center', `600 ${small ? 7.5 : 8.5}px ${C.mono}`);

          [150, 175, 200, 225].forEach(v => {
            labelCanvas(ctx, `$${v}M`, sx(v), pad.t + ph + 13, C.fg3, C.bg, 'center', `400 9.5px ${C.mono}`);
          });
          labelCanvas(ctx, 'Payroll, 2026–27 →', pad.l + pw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);
          labelCanvas(ctx, 'Expected wins over 82 games ↑', pad.l + 4, pad.t + 9, C.fg3, C.bg, 'left', `500 11px ${C.sans}`);

          const actAbbr = hoverTeam || selTeam;
          const hovering = Boolean(hoverTeam);
          const firstX = sx(th.apron1);
          const KEY_CAP = new Set(['SAS', 'BOS', 'DET', 'PHI', 'ORL', 'NYK', 'GSW', 'DEN', 'OKC', 'MIN', 'PHX', 'CHA', 'WAS', 'SAC']);
          const placer = createLabelPlacer(4, 2);
          const toLabel = [];
          const dots = [];
          placer.reserve(wallX - 2, pad.t, W, pad.t + ph); // the red zone keeps its own words
          if (!small) placer.reserve(firstX - 122, pad.t + ph - 18, firstX, pad.t + ph); // the name of the first apron

          (D.teams || []).forEach(t => {
            const x = sx(t.pay27), y = sy(t.exp_w);
            const isAct = t.abbr === actAbbr;
            const isPhi = t.abbr === 'PHI';
            const dim = hovering && !isAct && !isPhi;
            const col = t.pay27 >= th.apron1 ? C.red : t.rookie_surplus >= 35 ? C.teal : C.blue;
            const r = isAct ? 7.4 : 5.3;

            if (t.rookie_surplus >= 25) {
              const haloR = r + clamp(t.rookie_surplus / 14, 3, 9.5);
              ctx.beginPath(); ctx.arc(x, y, haloR, 0, Math.PI * 2);
              ctx.fillStyle = rgba(C.teal, dim ? 0.04 : 0.14); ctx.fill();
              ctx.strokeStyle = rgba(C.teal, dim ? 0.18 : 0.55); ctx.lineWidth = 1.2; ctx.stroke();
            }
            if (isPhi) {
              ctx.beginPath(); ctx.arc(x, y, r + 4.5, 0, Math.PI * 2);
              ctx.strokeStyle = rgba(C.gold, dim ? 0.35 : 0.9); ctx.lineWidth = 1.6; ctx.stroke();
            } else if (t.inj_out >= 100) {
              ctx.beginPath(); ctx.arc(x, y, r + 5.5, 0, Math.PI * 2);
              ctx.strokeStyle = rgba(C.amber, dim ? 0.25 : 0.9); ctx.lineWidth = 1.4; ctx.setLineDash([3, 2]); ctx.stroke(); ctx.setLineDash([]);
            }
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = rgba(col, dim ? 0.22 : isAct ? 0.96 : 0.78); ctx.fill();
            ctx.strokeStyle = isAct ? C.fg : C.bg; ctx.lineWidth = isAct ? 1.8 : 1.1; ctx.stroke();

            hits.push({ t, x, y, r: r + 8 });
            dots.push({ x, y, r });
            if (isAct || isPhi || KEY_CAP.has(t.abbr)) toLabel.push({ t, x, y, r, isAct, isPhi, col, dim });
          });

          toLabel.sort((a, b) => (b.isAct ? 3 : b.t.abbr === 'SAS' ? 2 : b.isPhi ? 1 : 0) - (a.isAct ? 3 : a.t.abbr === 'SAS' ? 2 : a.isPhi ? 1 : 0) || b.t.pay27 - a.t.pay27);
          toLabel.forEach(({ t, x, y, r, isAct, isPhi, col, dim }) => {
            const lbl = t.abbr === 'SAS' ? `SAS (+$${t.rookie_surplus.toFixed(small ? 0 : 1)}M${small ? '' : ' rookie'})` : isPhi ? 'PHI ★ LeBron' : t.abbr === 'OKC' ? (small ? 'OKC' : 'OKC (123 out)') : t.abbr;
            const font = `${isAct || t.abbr === 'SAS' || isPhi ? '600 10.4px' : '500 9.6px'} ${C.sans}`;
            const cands = t.pay27 >= 205
              ? [[x - r - 6, y, 'right'], [x, y - r - 9, 'center'], [x, y + r + 9, 'center'], [x + r + 6, y, 'left']]
              : [[x + r + 6, y, 'left'], [x - r - 6, y, 'right'], [x, y - r - 9, 'center']];
            const spot = placer.pick(ctx, lbl, isPhi ? cands : placer.clearest(ctx, lbl, cands, font, dots), font, isAct || t.abbr === 'SAS' || isPhi);
            if (spot) {
              const [lx, ly, al] = spot;
              labelCanvas(ctx, lbl, lx, ly, isAct ? C.fg : isPhi ? C.gold : dim ? rgba(C.fg3, 0.38) : col, C.bg, al, font);
            }
          });
        } else {
          // 400+ Player Elastic Contract Surplus Field (with Royal-Gold LeBron stem!)
          const xMin = -2.5, xMax = 21.5, yMin = 0, yMax = 66;
          const sx = v => pad.l + ((clamp(v, xMin, xMax) - xMin) / (xMax - xMin)) * pw;
          const sy = v => pad.t + ph - ((clamp(v, yMin, yMax) - yMin) / (yMax - yMin)) * ph;

          [0, 5, 10, 15, 20].forEach(x => {
            const px = sx(x);
            ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, pad.t + ph);
            ctx.strokeStyle = C.line; ctx.lineWidth = 0.75; ctx.stroke();
            labelCanvas(ctx, String(x), px, pad.t + ph + 13, C.fg3, C.bg, 'center', `400 9.5px ${C.mono}`);
          });
          [10, 25, 40, 55].forEach(y => {
            const py = sy(y);
            ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(pad.l + pw, py);
            ctx.strokeStyle = C.line; ctx.lineWidth = 0.75; ctx.stroke();
            labelCanvas(ctx, `$${y}M`, pad.l - 7, py, C.fg3, C.bg, 'right', `400 9.5px ${C.mono}`);
          });

          ctx.beginPath();
          for (let ew = -2; ew <= 21; ew += 0.5) {
            const fair = clamp(D.curve.intercept + D.curve.slope * ew, 1.5, 68);
            const px = sx(ew), py = sy(fair);
            if (ew === -2) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = C.fg2; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
          labelCanvas(ctx, 'Projected wins a player adds over 82 games →', pad.l + pw, pad.t + ph + 28, C.fg3, C.bg, 'right', `500 11px ${C.sans}`);

          const actP = hoverPlayer || selPlayer;
          const KEY_MKT = new Set(['victor wembanyama', 'lebron james', 'donovan clingan', 'ajay mitchell', 'neemias queta', 'dylan harper', 'stephon castle', 'jaylen brown', 'zach lavine', 'jaren jackson jr', 'joel embiid']);
          const placer = createLabelPlacer(4, 2);
          const toLabel = [];

          (D.players || []).forEach(p => {
            const isL = isLeBron(p.name);
            const matchFilter = marketFilter === 'all'
              || (marketFilter === 'rookie' && p.rookie)
              || (marketFilter === 'steals' && p.surp >= 14)
              || (marketFilter === 'albatross' && p.surp <= -18);
            const isAct = actP && p.name === actP.name;
            const x = sx(p.ew), y = sy(p.sal), yFair = sy(Math.min(66, p.fair));
            const col = isL ? C.gold : p.surp >= 8 ? C.teal : p.surp <= -10 ? C.red : C.slate;

            if (isAct || isL || (matchFilter && (Math.abs(p.surp) >= 19 || (marketFilter !== 'all' && Math.abs(p.surp) >= 12)))) {
              ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, yFair);
              ctx.strokeStyle = rgba(col, isAct || isL ? 0.90 : 0.34);
              ctx.lineWidth = isAct || isL ? 2.1 : 1.1;
              ctx.stroke();
            }

            const r = isAct ? 6.6 : isL ? 6.0 : !matchFilter ? 2.1 : p.rookie && p.surp >= 15 ? 4.8 : 3.2;
            if (isL && (matchFilter || isAct || marketFilter === 'all')) {
              drawGoldDiamond(ctx, x, y, r, C, isAct);
            } else {
              ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
              ctx.fillStyle = rgba(col, !matchFilter && !isAct ? 0.14 : isAct ? 0.98 : 0.72);
              ctx.fill();
              if (isAct || (matchFilter && p.rookie && p.surp >= 15)) {
                ctx.strokeStyle = isAct ? C.fg : C.bg; ctx.lineWidth = isAct ? 1.7 : 1; ctx.stroke();
              }
            }
            if (matchFilter || isAct || isL) hits.push({ p, x, y, r: r + 7 });
            if (isAct || (isL && marketFilter !== 'albatross' && marketFilter !== 'rookie') || (matchFilter && KEY_MKT.has(normKey(p.name)))) {
              toLabel.push({ p, x, y, r, isAct, isL, col });
            }
          });

          toLabel.sort((a, b) => (b.isAct ? 3 : b.isL ? 2 : isWemby(b.p.name) ? 1 : 0) - (a.isAct ? 3 : a.isL ? 2 : isWemby(a.p.name) ? 1 : 0) || Math.abs(b.p.surp) - Math.abs(a.p.surp));
          // Keep other names off the line being read and off LeBron's diamond
          const line = toLabel.find(it => it.isAct);
          if (line) { const a = line.y, b = sy(Math.min(66, line.p.fair)); placer.reserve(line.x - 3, Math.min(a, b), line.x + 3, Math.max(a, b)); }
          labelCanvas(ctx, 'What teams pay', sx(11.5), sy(63.5), C.fg2, C.bg, 'center', `500 11px ${C.sans}`);
          { const w = ctx.measureText('What teams pay').width / 2 + 4; placer.reserve(sx(11.5) - w, sy(63.5) - 8, sx(11.5) + w, sy(63.5) + 8); }
          const lbjRow = toLabel.find(it => it.isL);
          if (lbjRow) placer.tryPlace(ctx, 'OO', lbjRow.x, lbjRow.y, 'center', `600 10px ${C.sans}`, true);
          toLabel.forEach(({ p, x, y, r, isAct, isL, col }) => {
            const lbl = isL ? '★ LeBron $3.9M (+$21M)' : `${shortName(p.name)} (${sgn(p.surp, 0)}M)`;
            const font = `${isAct || isL || isWemby(p.name) ? '600 10.2px' : '500 9.4px'} ${C.sans}`;
            const nearRight = x > W - 150;
            const cands = isL
              ? [[x + r + 6, y - 16, 'left'], [x - r - 6, y - 10, 'right'], [x + r + 6, y, 'left']]
              : nearRight
                ? [[x - r - 6, y, 'right'], [x, y + r + 10, 'center'], [x, y - r - 9, 'center']]
                : [[x + r + 5, y, 'left'], [x - r - 5, y, 'right'], [x, y + r + 9, 'center'], [x, y - r - 8, 'center']];
            const spot = placer.pick(ctx, lbl, cands, font, isAct || isL || isWemby(p.name));
            if (spot) {
              const [lx, ly, al] = spot;
              labelCanvas(ctx, lbl, lx, ly, isL ? C.gold : isAct ? C.fg : col, C.bg, al, font);
            }
          });
        }
      },
      onMove(px, py) {
        let best = null, bd = 24;
        hits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h; } });
        if (tab === 'wall') {
          const ab = best ? best.t.abbr : null;
          if (ab !== hoverTeam) { hoverTeam = ab; updateReadout(); }
        } else {
          const p = best ? best.p : null;
          if (p !== hoverPlayer) { hoverPlayer = p; updateReadout(); }
        }
      },
      onLeave() { hoverTeam = null; hoverPlayer = null; updateReadout(); },
      onClick(px, py) {
        let best = null, bd = 24;
        hits.forEach(h => { const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd) { bd = d; best = h; } });
        if (best) { if (tab === 'wall') selTeam = hoverTeam = best.t.abbr; else { selPlayer = best.p; hoverPlayer = null; } updateReadout(); }
      },
    });

    updateReadout();
    fig._do = action => {
      if (action.startsWith('wall-')) {
        setTab('wall'); selTeam = action.slice(5).toUpperCase(); hoverTeam = selTeam;
        updateReadout(); stage.renderOnce();
      } else if (action === 'market-lebron') {
        setTab('market'); marketFilter = 'steals';
        mfBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mf === 'steals')));
        selPlayer = (D.players || []).find(p => isLeBron(p.name)) || selPlayer;
        updateReadout(); stage.renderOnce();
      } else if (action.startsWith('market-')) {
        setTab('market');
        const mf = action.slice(7);
        marketFilter = ['all', 'rookie', 'steals', 'albatross'].includes(mf) ? mf : 'all';
        mfBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mf === marketFilter)));
        if (marketFilter === 'albatross') selPlayer = (D.players || []).slice().sort((a, b2) => a.surp - b2.surp)[0];
        else if (marketFilter === 'steals') selPlayer = (D.players || []).find(p => isLeBron(p.name)) || selPlayer;
        else selPlayer = (D.players || []).find(p => isWemby(p.name)) || selPlayer;
        updateReadout(); stage.renderOnce();
      }
    };
  }

  // =========================================================================
  // Start the figures and wire inline <a class="act" data-do="..."> links
  // =========================================================================
  const MOUNTS = {
    'nba-guess': mountGuess,
    'nba-league': mountLeague,
    'nba-shots': mountShots,
    'nba-impact': mountImpact,
    'nba-archetypes': mountArchetypes,
    'nba-cap': mountCap,
  };

  const files = {}; // two figures read the same file
  Object.entries(MOUNTS).forEach(([id, mountFn]) => {
    const fig = document.getElementById(id);
    if (!fig) return;
    const src = fig.dataset.src;
    if (!src) return;
    (files[src] || (files[src] = fetch(src).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })))
      .then(data => { mountFn(fig, data); if (fig._wait && fig._do) fig._do(fig._wait); })
      .catch(err => {
        console.error(err);
        if (window.figureFailed) window.figureFailed(fig);
      });
  });

  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a.act[data-do]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('#')) return;
    const fig = document.getElementById(href.slice(1));
    if (fig && MOUNTS[fig.id] && !fig._do) fig._wait = a.dataset.do; // pressed before it loaded
    if (!fig || typeof fig._do !== 'function') return;
    ev.preventDefault();
    fig.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    fig._do(a.dataset.do);
  });
})();
