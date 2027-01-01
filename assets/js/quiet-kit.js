/* Small parts shared by the quiet figures of the "Reading Lean proofs" posts: elements, sliders, drawings, handles,
   and the links in the text that drive a figure. Load it before the post's own script, with quiet.css and quiet-kit.css.
   A post's script ends with QuietKit.start({ 'figure-id': body => { ...; return options => { ... } } }). */
(function () {
  'use strict';
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en, still = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#282828', GREY = '#a5a29e', LINE = '#dedcd8', HAIR = '#eeece9', BLUE = '#0155bf', RED = '#c2500a', PALE = '#dbe7f6', WARM = '#f8e3d5';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), TAU = Math.PI * 2;
  const num = (x, d = 2) => x.toFixed(d).replace(/^-(0(\.0+)?)$/, '$1').replace('-', '−'), big = n => Math.round(n).toLocaleString('en-US'), r1 = x => Math.round(x * 10) / 10;

  // ---- Parts of a page ------------------------------------------------------
  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    for (const k in props) { const v = props[k]; if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'click') e.addEventListener('click', v); else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.filter(Boolean)); return e;
  }
  const button = (text, click, cls = 'q-btn') => el('button', { type: 'button', class: cls, click }, text), bar = (...kids) => el('div', { class: 'q-bar' }, ...kids);
  const more = (title, ...kids) => el('details', { class: 'q-more' }, el('summary', {}, title), ...kids.map(k => typeof k === 'string' ? el('p', { html: k }) : k));
  const table = (head, rows) => `<table class="q-table"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  function tabs(label, items, pick) {
    const all = items.map(([id, text]) => [id, el('button', { type: 'button', click: () => pick(id) }, text)]), box = el('div', { class: 'q-tabs', role: 'group', 'aria-label': label }, ...all.map(b => b[1]));
    box.set = id => all.forEach(([k, b]) => b.setAttribute('aria-pressed', k === id)); return box;
  }
  function range(label, min, max, show, fn) {
    const out = el('b'), input = el('input', { type: 'range', min, max, step: 1, 'aria-label': label }), box = el('label', { class: 'q-slide' }, el('span', {}, label), input, out);
    steady(input); box.set = v => { input.value = v; out.textContent = show(+v); input.setAttribute('aria-valuetext', show(+v)); }; box.max = m => { input.max = m; };
    input.addEventListener('input', () => { const v = Math.round(input.value); box.set(v); fn(v); }); return box;
  }
  // A finger that lands on a slider while scrolling the page must not move it. Only a tap or a sideways drag counts.
  function steady(input) {
    let hand = null; const send = v => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); };
    input.addEventListener('pointerdown', e => { hand = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, old: input.value, want: null, ok: false } : null; });
    input.addEventListener('pointermove', e => { if (hand && !hand.ok) { const dx = Math.abs(e.clientX - hand.x), dy = Math.abs(e.clientY - hand.y); if (dx > 7 && dx > dy * 1.3) hand.ok = true; } });
    input.addEventListener('input', e => { if (!hand || hand.ok || !e.isTrusted) return; if (hand.want === null && input.value !== hand.old) hand.want = input.value; input.value = hand.old; e.stopImmediatePropagation(); });
    input.addEventListener('pointerup', e => { const h = hand; if (h && !h.ok && h.want !== null && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 8) { hand = null; send(h.want); } else if (h && !h.ok) setTimeout(() => { if (hand === h) hand = null; }, 80); else hand = null; });
    input.addEventListener('pointercancel', () => { const h = hand; if (h && !h.ok) { input.value = h.old; setTimeout(() => { if (hand === h) { input.value = h.old; hand = null; } }, 400); } else hand = null; });
  }
  // The sentence that says what is on show. Screen readers hear it once it has stopped changing.
  function speaker() {
    const say = el('p', { class: 'q-say' }), heard = el('span', { class: 'q-sr', role: 'status' }); let timer = 0;
    return { say, heard, set(text) { if (say.textContent === text) return; const first = !say.textContent; say.textContent = text; clearTimeout(timer); if (!first) timer = setTimeout(() => { heard.textContent = text; }, 900); } };
  }
  // A drawing. draw(width) returns its height and its marks.
  function picture(label, draw) {
    const host = el('div', { class: 'qk-pic' }), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('role', 'img'); svg.setAttribute('font-size', 12); svg.setAttribute('aria-label', label); host.append(svg);
    let w = 0, asked = 0, run = 0;
    const paint = () => { asked = 0; if (!w) return; const [h, marks] = draw(w); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.style.height = h + 'px'; svg.innerHTML = marks; }, kick = () => { asked = asked || requestAnimationFrame(paint); };
    new ResizeObserver(() => { const n = Math.round(host.clientWidth); if (n && n !== w) { w = n; paint(); } }).observe(host);
    return {
      host, kick, stop: () => { run++; },
      // step(t) for t from 0 to 1 over ms milliseconds. A new move takes over from the one before.
      move(ms, step, done) { const me = ++run, t0 = performance.now(); if (still.matches || !ms) { step(1); kick(); if (done) done(); return; } (function tick() { if (me !== run) return; const t = clamp((performance.now() - t0) / ms); step(t); paint(); if (t < 1) requestAnimationFrame(tick); else if (done) done(); })(); },
      at: e => { const b = host.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    };
  }
  // A handle: a drawn mark that can be dragged, and moved with the arrow keys. Everything around it still scrolls the page.
  function handle(pic, label, [min, max], drag, key, end = () => {}) {
    const g = el('div', { class: 'qk-grip', role: 'slider', tabindex: 0, 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max }); let on = false; pic.host.append(g);
    g.addEventListener('pointerdown', e => { if (e.button) return; on = true; g.setPointerCapture(e.pointerId); }); g.addEventListener('pointermove', e => { if (on) drag(...pic.at(e)); });
    for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => { if (on) { on = false; end(); } });
    g.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); key(d * (e.shiftKey ? 5 : 1)); } });
    return { put(x, y) { g.style.transform = `translate(${r1(x)}px,${r1(y)}px)`; }, show(v) { g.hidden = !v; }, now(v, text) { g.setAttribute('aria-valuenow', v); g.setAttribute('aria-valuetext', text); } };
  }

  // ---- Marks ----------------------------------------------------------------
  const line = (a, b, c, d, ink = LINE, w = 1, rest = '') => `<line x1="${r1(a)}" y1="${r1(b)}" x2="${r1(c)}" y2="${r1(d)}" stroke="${ink}" stroke-width="${w}" ${rest}/>`;
  const path = (d, ink = LINE, w = 1, rest = '') => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${rest}/>`;
  const dot = (a, b, r, fill, ink = 'none', w = 1.5, rest = '') => `<circle cx="${r1(a)}" cy="${r1(b)}" r="${r1(r)}" fill="${fill}" stroke="${ink}" stroke-width="${w}" ${rest}/>`;
  const word = (text, a, b, cls = '', align = 'middle') => `<text x="${r1(a)}" y="${r1(b)}" class="${cls}" text-anchor="${align}">${text}</text>`;
  const block = (a, b, w, h, fill, r = 0) => `<rect x="${r1(a)}" y="${r1(b)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" rx="${r}" fill="${fill}"/>`;

  // Labels beside the right ends of lines, pushed apart until none overlap. Each is [y, text, class].
  function spread(labels, gap, top, bottom) {
    const a = labels.map(([y, text, cls]) => ({ y, at: y, text, cls })).sort((p, q) => p.y - q.y);
    for (let k = 0; k < 60; k++) { let moved = false; for (let i = 1; i < a.length; i++) { const d = gap - (a[i].at - a[i - 1].at); if (d > .1) { a[i].at += d / 2; a[i - 1].at -= d / 2; moved = true; } } for (const p of a) p.at = clamp(p.at, top, bottom); if (!moved) break; }
    return a;
  }

  // Build each figure when it comes near, or at once when a link in the text asks for it.
  // A link is <a class="act" href="#figure-id" data-go='{"some":"options"}'>.
  function start(make, load) {
    const built = {}, waiting = {}, body = fig => fig.querySelector('.qk-body');
    const near = (fig, o) => { const b = body(fig).getBoundingClientRect(); if (o) fig.scrollIntoView({ block: b.height > innerHeight * .85 ? 'start' : 'center', behavior: still.matches ? 'auto' : 'smooth' }); };
    async function build(id) {
      const fig = document.getElementById(id); if (!fig || id in built) return; built[id] = null;
      try { const data = load ? await load() : null; built[id] = make[id](body(fig), data) || (() => {}); fig.classList.add('ready'); if (waiting[id]) { built[id](waiting[id]); delete waiting[id]; } }
      catch (error) { console.error(error); window.figureFailed(fig); }
    }
    for (const id in make) { const fig = document.getElementById(id); if (fig) window.whenNear(fig, () => build(id)); }
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a.act[data-go]'); if (!a) return; const id = a.getAttribute('href').slice(1), fig = document.getElementById(id); if (!make[id] || !fig) return;
      e.preventDefault(); const o = JSON.parse(a.dataset.go); if (built[id]) built[id](o); else { waiting[id] = o; build(id); } near(fig, true);
    });
  }

  window.QuietKit = { zh, L, still, INK, GREY, LINE, HAIR, BLUE, RED, PALE, WARM, clamp, mix, ease, TAU, num, big, r1, el, button, bar, more, table, tabs, range, speaker, picture, handle, line, path, dot, word, block, spread, start };
})();
