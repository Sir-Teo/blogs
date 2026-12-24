/* What the seven figures of "The most a crossroads in an empty field can save" share: a canvas that redraws only when
   something changed and can be seen, handles to drag, lines that tell their length, and the plain controls of quiet.css.
   Everywhere: ink dots are towns, grey lines run from town to town, blue is the shortest network. Orange is what breaks. */
(function () {
  'use strict';
  const zh = document.documentElement.lang.startsWith('zh'), L = (en, cn) => zh ? cn : en, still = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#282828', SOFT = '#5f5c59', FAINT = '#757270', GREY = '#8f8b87', LINE = '#cfccc7', HAIR = '#e4e2de', WASH = '#f4f3f1', ONE = '#0155bf', ONEWASH = '#e3ecf8', TWO = '#c2500a';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  let face = ''; const font = (size, weight) => `${weight} ${size}px ${face || (face = getComputedStyle(document.body).getPropertyValue('--font-sans') || 'sans-serif')}`;

  // ---- marks --------------------------------------------------------------------------------------------------------
  const pen = {
    line(x, a, b, { color = GREY, w = 1.5, dash, alpha = 1 } = {}) { if (alpha <= 0) return; x.save(); x.globalAlpha = alpha; x.strokeStyle = color; x.lineWidth = w; x.lineCap = dash ? 'butt' : 'round'; if (dash) x.setLineDash(dash); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.restore(); },
    dot(x, p, r, fill, stroke, w = 1.5) { x.beginPath(); x.arc(p[0], p[1], r, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = w; x.stroke(); } },
    shape(x, pts, fill, stroke, w = 1) { x.beginPath(); pts.forEach(p => x.lineTo(p[0], p[1])); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = w; x.lineJoin = 'round'; x.stroke(); } },
    // Text with a white edge, so it can be read where it crosses a line.
    text(x, s, p, { align = 'center', color = SOFT, size = 12, weight = 400, alpha = 1, edge = true } = {}) { if (alpha <= 0) return; x.save(); x.globalAlpha = alpha; x.font = font(size, weight); x.textAlign = align; x.textBaseline = 'middle'; if (edge) { x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeText(s, p[0], p[1]); } x.fillStyle = color; x.fillText(s, p[0], p[1]); x.restore(); },
    // A town, with a thin ring while it is held or pointed at, and its name on the side that faces away from `from`.
    town(x, p, { name, from, hot, color = INK, r = 5 } = {}) { if (hot) pen.dot(x, p, r + 6, null, color, 1); pen.dot(x, p, r, color); if (name) pen.name(x, p, name, from); },
    name(x, p, name, from, gap = 11) { const d = from ? [p[0] - from[0], p[1] - from[1]] : [0, -1], l = Math.hypot(...d) || 1, u = [d[0] / l, d[1] / l], W = x.canvas.clientWidth; x.font = font(13, 400); const wide = x.measureText(name).width; let side = Math.abs(u[0]) > .5; if (side && (u[0] > 0 ? p[0] + gap + wide > W : p[0] - gap - wide < 0)) side = false; if (!side) p = [clamp(p[0], wide / 2 + 2, W - wide / 2 - 2), p[1]]; pen.text(x, name, side ? [p[0] + Math.sign(u[0]) * gap, p[1] + u[1] * 6] : [p[0], p[1] + Math.sign(u[1] || -1) * (gap + 5)], { align: side ? u[0] > 0 ? 'left' : 'right' : 'center', color: INK, size: 13 }); }
  };
  const middle = pts => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

  // ---- a canvas -----------------------------------------------------------------------------------------------------
  // height(w) gives the height, capped by the window on wide screens unless `fixed`. draw(x, w, h) paints. tick(dt, now)
  // returns true while something moves. lines() lists { a, b, text } in pixels: pointing at one shows its text.
  function stage(host, o) {
    const box = el('div', 'st-stage'), c = el('canvas'); box.append(c); host.append(box); c.setAttribute('role', 'img'); c.setAttribute('aria-label', o.label);
    const x = c.getContext('2d'), S = { box, canvas: c, w: 0, h: 0, seen: false, handles: [] }; let asked = 0, last = 0, dirty = true, near = null;
    const frame = now => {
      asked = 0; if (!S.seen || !S.w) return; if (!last || now - last > 200) last = now - 16; const dt = Math.min(.05, (now - last) / 1000); last = now; const moving = o.tick ? o.tick(dt, now) : false;
      if (moving || dirty) { dirty = false; x.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); x.clearRect(0, 0, S.w, S.h); o.draw(x, S.w, S.h); if (near) read(); S.handles.forEach(h => h.place()); } if (moving) ask();
    };
    const ask = () => { if (!asked && S.seen) asked = requestAnimationFrame(frame); }; S.redraw = () => { dirty = true; ask(); };
    const fit = () => { const w = box.clientWidth; if (!w) return; const want = o.height(w), h = Math.round(o.fixed || innerWidth < 620 ? want : Math.min(want, Math.max(230, innerHeight - (o.room || 270)))); if (w === S.w && h === S.h) return; S.w = w; S.h = h; S.dpr = Math.min(3, devicePixelRatio || 1); box.style.height = h + 'px'; c.width = Math.round(w * S.dpr); c.height = Math.round(h * S.dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; o.resize && o.resize(w, h); S.redraw(); };
    // Pointing at a line, or tapping it, writes its length next to it.
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const find = p => { if (!o.lines) return null; let best = null; o.lines().forEach(l => { const v = [l.b[0] - l.a[0], l.b[1] - l.a[1]], n = v[0] ** 2 + v[1] ** 2 || 1, t = clamp(((p[0] - l.a[0]) * v[0] + (p[1] - l.a[1]) * v[1]) / n), d = Math.hypot(l.a[0] + v[0] * t - p[0], l.a[1] + v[1] * t - p[1]); if (d < 11 && (!best || d < best.d)) best = { d, l }; }); return best && { p, l: best.l }; };
    const read = () => { const l = near.l; pen.line(x, l.a, l.b, { color: l.color || INK, w: 3 }); x.font = font(13, 500); const w = x.measureText(l.text).width / 2 + 6; pen.text(x, l.text, [clamp(near.p[0], w, S.w - w), near.p[1] > 34 ? near.p[1] - 20 : near.p[1] + 26], { color: INK, size: 13, weight: 500 }); };
    const point = n => { if (n || near) { near = n; S.redraw(); } };
    c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { point(e.buttons ? null : find(at(e))); o.over && o.over(at(e)); } }); c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { point(null); o.over && o.over(null); } });
    c.addEventListener('click', e => { const p = at(e), n = find(p); point(n); o.over && o.over(p); if (!n && o.tap) o.tap(p); }); S.quiet = () => { near = null; };
    // A handle is a clear button on top of a mark: finger, mouse and arrow keys all move it. get() is its place in pixels
    // or null, set(p, finger) moves it, tap() answers a press without a drag.
    S.handle = ({ label, get, set, tap, step = 8, size = 44 }) => {
      const b = el('button', 'st-hand'); b.type = 'button'; b.style.width = b.style.height = size + 'px'; b.setAttribute('aria-label', label); if (!set) b.classList.add('tap'); box.append(b); let off = null, moved = false;
      const H = { hot: false, label(t) { if (b.getAttribute('aria-label') !== t) b.setAttribute('aria-label', t); }, place() { const p = get(); b.hidden = !p; if (p) b.style.transform = `translate(${p[0] - size / 2}px, ${p[1] - size / 2}px)`; }, remove() { b.remove(); S.handles.splice(S.handles.indexOf(H), 1); } }, inside = p => [clamp(p[0], 10, S.w - 10), clamp(p[1], 10, S.h - 10)], hot = v => { H.hot = v; S.redraw(); };
      b.addEventListener('pointerenter', () => { near = null; hot(true); }); b.addEventListener('pointerleave', () => { if (!off) hot(b.matches(':focus-visible')); }); b.addEventListener('focus', () => hot(true)); b.addEventListener('blur', () => hot(false));
      if (tap) b.addEventListener('click', () => { if (!moved) tap(); }); S.handles.push(H); H.place(); if (!set) return H;
      b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); const p = get(), q = at(e); off = [p[0] - q[0], p[1] - q[1]]; moved = false; near = null; hot(true); });
      b.addEventListener('pointermove', e => { if (!off) return; const q = at(e); moved = true; set(inside([q[0] + off[0], q[1] + off[1]]), true); S.redraw(); });
      const drop = () => { if (!off) return; off = null; hot(b.matches(':hover')); }; b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
      b.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const p = get(), k = step * (e.shiftKey ? 4 : 1); set(inside([p[0] + d[0] * k, p[1] + d[1] * k]), false); S.redraw(); }); return H;
    };
    new ResizeObserver(fit).observe(box); addEventListener('resize', fit, { passive: true }); new IntersectionObserver(e => { S.seen = e[e.length - 1].isIntersecting; if (S.seen) S.redraw(); }, { rootMargin: '60px' }).observe(box); document.fonts && document.fonts.ready.then(S.redraw); fit(); return S;
  }

  // Values that glide to a target. With reduced motion they arrive at once.
  function glide(ms = 600) {
    let from = [], to = [], t0 = -1, now = [];
    return { set(v) { now = v.slice(); to = now; t0 = -1; }, to(v) { if (still.matches || now.length !== v.length) { this.set(v); return; } from = now.slice(); to = v.slice(); t0 = performance.now(); }, step(time) { if (t0 < 0) return false; const t = clamp((time - t0) / ms); now = from.map((a, i) => mix(a, to[i], ease(t))); if (t >= 1) t0 = -1; return true; }, get value() { return now; }, get busy() { return t0 >= 0; } };
  }

  // ---- the frame every figure uses ----------------------------------------------------------------------------------
  // From top to bottom: which case, one number, the drawing (with a small chart beside it), one sentence, what to do, and more.
  function build(fig) {
    const body = fig.querySelector('.st-body'), part = cls => { const e = el('div', cls); body.append(e); return e; }; body.textContent = '';
    const top = part('st-top'), head = part('st-head'), area = part('st-show'), say = el('p', 'q-say'); body.append(say); const bar = part('q-bar'), more = part('st-more'); say.setAttribute('role', 'status'); let text = '', wait;
    return {
      top, area, bar,
      num(value, label) { head.innerHTML = `<span class="q-num">${value}</span> <span class="q-label">${label}</span>`; },
      side() { const e = el('div', 'st-side'); area.append(e); area.classList.add('two'); return e; },
      more(title) { const d = el('details', 'q-more', `<summary>${title}</summary><div></div>`); more.append(d); return d.lastChild; },
      // The line on screen changes at once; screen readers hear it when things have settled.
      say(html) { if (html === text) return; text = html; say.setAttribute('aria-live', 'off'); say.innerHTML = html; clearTimeout(wait); wait = setTimeout(() => { say.setAttribute('aria-live', 'polite'); say.innerHTML = html + ' '; }, 700); }
    };
  }
  const button = (host, text, fn, cls = 'q-btn') => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); host.append(b); return b; };
  function tabs(host, label, items, fn) {
    const g = el('div', 'q-tabs'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); const all = items.map(([key, text]) => { const b = button(g, text, () => { set(key); fn(key); }, ''); b.dataset.key = key; return b; }); host.append(g);
    const set = key => all.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === String(key)))); set(''); return { set };
  }
  const table = (head, rows) => `<table class="q-table">${head ? `<thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  window.SteinerStage = { zh, L, still, INK, SOFT, FAINT, GREY, LINE, HAIR, WASH, ONE, ONEWASH, TWO, clamp, mix, ease, el, pen, middle, stage, glide, build, button, tabs, table };
})();
