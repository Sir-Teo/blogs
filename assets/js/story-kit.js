/* =========================================================================
   Parts shared by the two story posts, the MCU and Genshin Impact.

   reader()  a story in chapters. The text is part of the page: nothing in it
             scrolls by itself. A numbered phrase opens a note under its
             paragraph. Beside the text, a wide screen shows the line of events.
   Path      an ordered walk through events, drawn like a small route map: one
             line for each world, a bend where the story crosses to another.
             A row opens in place. Causes and effects lead on to other walks.
   finder()  a search box with suggestions.
   ========================================================================= */
window.StoryKit = (() => {
  'use strict';
  const zh = /^zh/.test(document.documentElement.lang);
  const T = s => (window.zhT || String)(s);
  // The data is typed with straight quotes. The page shows curly ones.
  const esc = s => String(s).replace(/(^|[\s(\[|])'/g, '$1‘').replace(/'/g, '’').replace(/(^|[\s(\[|‘])"/g, '$1“').replace(/"/g, '”').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const t = s => esc(T(s));
  // A phrase in running text has to wrap over two lines, and a real button never does. So phrases are spans that act as buttons.
  const PRESS = 'button, [role=button]', word = (attr, html, more = '') => `<span role="button" tabindex="0" ${attr}${more}>${html}</span>`;
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.sk span[role=button]')) { e.preventDefault(); e.target.click(); } });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const load = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); });
  const plain = v => v.normalize('NFD').replace(/[\u0300-\u036f'’".:,-]/g, '').toLowerCase();
  const near = (fig, fn) => (window.whenNear || ((f, g) => g()))(fig, fn);
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
  const el = (html, tag = 'div') => { const d = document.createElement(tag); d.innerHTML = html.trim(); return tag === 'div' ? d.firstElementChild : d; };
  const mount = (fig, html) => { const b = document.createElement('div'); b.className = 'sk'; b.innerHTML = html; fig.insertBefore(b, fig.querySelector(':scope > figcaption')); fig.querySelectorAll('.sk-wait').forEach(n => n.remove()); fig.classList.add('ready'); return b; };
  const arrow = d => `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d < 0 ? 'M12 4L6 10l6 6' : 'M8 4l6 6-6 6'}"/></svg>`;
  const stepper = (what, label) => `<span class="sk-stepper"><button type="button" class="sk-sq" data-step="-1" aria-label="${t('Previous ' + what)}">${arrow(-1)}</button><span class="sk-count" role="status">${label || ''}</span><button type="button" class="sk-sq" data-step="1" aria-label="${t('Next ' + what)}">${arrow(1)}</button></span>`;
  // Brings an element into view only when it is out of it.
  const show = (n, top = 84) => { const r = n.getBoundingClientRect(); if (r.top < top || r.top > innerHeight - 120) scrollTo({ top: scrollY + r.top - top, behavior: calm ? 'auto' : 'smooth' }); };

  // How wide a label will be. Good enough to keep labels apart without touching the page.
  let pen; const textWidth = (s, size = 12, weight = 400) => {
    if (pen === undefined) { try { pen = document.createElement('canvas').getContext('2d'); } catch (e) { pen = null; } }
    if (!pen) { let w = 0; for (const c of s) w += /[\u2e80-\uffff]/.test(c) ? 1 : /[il.,:'|!I]/.test(c) ? .28 : /[A-Zmw%]/.test(c) ? .7 : .55; return w * size; }
    pen.font = `${weight} ${size}px ${getComputedStyle(document.body).getPropertyValue('--font-sans') || 'sans-serif'}`; return pen.measureText(s).width;
  };
  // Boxes that are already taken: fits(x, y, w, h) says whether a new one stays clear of them.
  const room = () => { const b = []; return { add: (x, y, w, h) => b.push([x, y, w, h]), fits: (x, y, w, h) => b.every(q => x + w <= q[0] || q[0] + q[2] <= x || y + h <= q[1] || q[1] + q[3] <= y), b }; };
  // n dots packed like the seeds of a sunflower, so a bunch grows evenly from the middle.
  const bunch = (n, r, gap = 1.28) => { const out = []; if (n === 1) return [[0, 0]]; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = r * gap * Math.sqrt(i + .35); out.push([d * Math.cos(a), d * Math.sin(a)]); } return out; };

  /* ------------------------------------------------------------- the story */
  // o: chapters [{ id, title, when, ev }], paras(c), word(c) -> text of a paragraph as HTML, art(c), stop(id) -> { c, when, title }, note(id) -> HTML, key, locked(c), lock HTML
  function reader(fig, o) {
    const CH = o.chapters, box = mount(fig, `
      <div class="sk-line" role="group" aria-label="${t('Chapters')}">${CH.map((c, i) => `<button type="button" data-c="${i}" aria-label="${t('Chapter ' + (i + 1))}${zh ? '，' : ', '}${esc(o.locked && o.locked(c) ? T('hidden') : c.title)}"><i>${i + 1}</i></button>`).join('')}</div>
      <article class="sk-chap" tabindex="-1"></article>`);
    const page = box.querySelector('.sk-chap'), dots = [...box.querySelectorAll('.sk-line button')];
    let at = Math.max(0, CH.findIndex(c => c.id === store.get(o.key))), turn = 0; if (o.locked && o.locked(CH[at])) at = 0;
    async function go(i, scroll) {
      at = Math.max(0, Math.min(CH.length - 1, i)); const c = CH[at], mine = ++turn, shut = o.locked && o.locked(c);
      dots.forEach((b, k) => { b.setAttribute('aria-pressed', k === at); b.classList.toggle('past', k < at); b.classList.toggle('shut', !!(o.locked && o.locked(CH[k]))); });
      const nav = `<nav class="sk-turn">${at ? `<button type="button" class="q-btn" data-c="${at - 1}">${arrow(-1)}<span>${t('Chapter ' + at)}</span></button>` : '<span></span>'}${CH[at + 1] ? `<button type="button" class="q-go" data-c="${at + 1}"><span>${o.locked && o.locked(CH[at + 1]) ? t('The last chapter') : esc(CH[at + 1].title)}</span>${arrow(1)}</button>` : o.locked && o.locked(CH[at]) ? '' : o.end || ''}</nav>`;
      if (shut) page.innerHTML = o.lock + nav;
      else {
        let P = o.paras(c); if (P.then) { if (!page.firstChild) page.innerHTML = `<p class="q-label">${t('The story is loading…')}</p>`; try { P = await P; } catch (e) { if (mine === turn) page.innerHTML = `<p class="q-say">${t('The story could not load. Check your connection and try again.')}</p>`; return; } if (mine !== turn) return; }
        page.innerHTML = `<div class="sk-art" aria-hidden="true">${o.art(c, at)}</div>
          <p class="q-label">${t('Chapter ' + (at + 1))} · ${esc(c.when)}</p><h3>${esc(c.title)}</h3>
          ${at === 0 && o.hint ? `<p class="sk-hint">${o.hint}</p>` : ''}
          <div class="sk-rows">${P.map(p => { const own = [...p.html.matchAll(/data-ev="([^"]+)"/g)].map(m => m[1]); return `<div class="sk-row"><p>${p.html}</p><ol class="sk-side">${own.map(id => { const s = o.stop(id); return `<li style="--c:${s.c}"><button type="button" data-ev="${esc(id)}"><i>${c.ev.indexOf(id) + 1}</i><em>${esc(s.when)}</em><span>${esc(s.title)}</span></button></li>`; }).join('')}</ol></div>`; }).join('')}</div>${nav}`;
      }
      store.set(o.key, c.id);
      if (scroll) { show(box, 76); page.focus({ preventScroll: true }); }
    }
    async function note(id, from) {
      const row = from.closest('.sk-row'), old = page.querySelector('.sk-note'), same = old && old.dataset.for === id;
      if (old) old.remove(); page.querySelectorAll('[aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (same) return;
      const n = document.createElement('div'); n.className = 'sk-note'; n.dataset.for = id; n.style.setProperty('--c', o.stop(id).c); n.innerHTML = `<p class="q-label">${t('Loading…')}</p>`; row.append(n);
      page.querySelectorAll(`[data-ev="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-expanded', 'true'));
      try { const h = await o.note(id); if (n.isConnected) n.innerHTML = h + `<button type="button" class="sk-shut" data-shut aria-label="${t('Close')}"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" stroke="currentColor" stroke-width="1.7"><path d="M5 5l10 10M15 5L5 15"/></svg></button>`; } catch (e) { n.innerHTML = `<p>${t('This could not load. Check your connection and try again.')}</p>`; }
    }
    box.addEventListener('click', ev => {
      const b = ev.target.closest(PRESS); if (!b) return;
      if (b.dataset.c != null) go(+b.dataset.c, !b.closest('.sk-line'));
      else if (b.dataset.ev) note(b.dataset.ev, b);
      else if ('shut' in b.dataset) { const n = b.closest('.sk-note'), w = page.querySelector(`.sk-row p [data-ev="${CSS.escape(n.dataset.for)}"]`); n.remove(); page.querySelectorAll('[aria-expanded=true]').forEach(q => q.setAttribute('aria-expanded', 'false')); if (w) w.focus({ preventScroll: true }); }
      else if (o.press) o.press(b);
    });
    go(at);
    return { go: (id, s = 1) => go(typeof id === 'number' ? id : Math.max(0, CH.findIndex(c => c.id === id)), s), redraw: () => go(at), box };
  }

  /* -------------------------------------------------------------- the walk */
  // view: { title, kind, intro, steps: [{ id, w: world, c: colour, name: world's name, meta, title, why, label }], open, first }
  // body(id) -> HTML of an opened step, or a promise of it.
  function Path(root, { body, home = '', press, unit = 'steps' }) {
    const GAP = 18, seen = []; let V = null, all = false;
    const gutter = n => `calc(${n} * ${GAP}px + 9px)`;
    function lanes(steps) {                                                  // worlds the walk is in at the same time need lanes of their own, later ones reuse them
      const base = home && steps.some(s => s.w === home) ? home : steps[0] && steps[0].w, L = {}; let last = 1, n = 1;
      steps.forEach((s, i) => { const p = steps[i - 1]; if (s.w === base) s.lane = 0; else if (p && p.w === s.w) s.lane = p.lane; else { s.lane = p && p.lane === last ? last % 2 + 1 : last; last = s.lane; } n = Math.max(n, s.lane + 1); L[s.lane] = 1; }); return n;
    }
    function row(s, i) {
      const p = V.steps[i - 1], hop = p && p.w !== s.w; let h = '';
      if (s.label) h += `<li class="sk-cap" style="--c:${s.c}"><i class="sk-ln" style="left:${gutter(s.lane)};--c:${i ? V.steps[i - 1].c : s.c}"${i ? '' : ' hidden'}></i>${esc(s.label)}</li>`;
      if (hop && !s.label) { const a = p.lane * GAP + 9, b = s.lane * GAP + 9, w = V.n * GAP + 4; h += `<li class="sk-hop" style="--c:${s.c}"><svg width="${w}" height="34" viewBox="0 0 ${w} 34" aria-hidden="true">${V.n > 1 && a && b ? `<path d="M9 0V34" stroke="#e3e1dd" stroke-width="2"/>` : ''}<path d="M${a} 0${a === b ? 'V34' : `C${a} 20 ${b} 12 ${b} 34`}" fill="none" stroke="${s.c}" stroke-width="3"/></svg><span>${esc(s.name)}</span></li>`; }
      return h + `<li class="sk-step" data-i="${i}" style="--c:${s.c};--x:${gutter(s.lane)}">${s.lane ? '<i class="sk-ln sk-home"></i>' : ''}<i class="sk-ln${i === V.steps.length - 1 ? ' sk-end' : ''}${i === 0 ? ' sk-first' : ''}"></i><button type="button" data-open="${i}" aria-expanded="false"><i class="sk-dot"></i><em>${s.meta}</em><b>${esc(s.title)}</b></button>${s.why ? `<p class="sk-why">${esc(s.why)}</p>` : ''}</li>`;
    }
    function draw() {
      V.n = lanes(V.steps); const N = V.steps.length, hop = V.steps.findIndex((s, i) => i && s.w !== V.steps[0].w), top = all ? N : Math.min(N, Math.max(V.first || 7, (V.at || 0) + 2, hop > 0 && hop < 14 ? hop + 2 : 0)), cut = N - top < 3 ? N : top;
      root.innerHTML = `<div class="sk-head">${seen.length ? `<button type="button" class="sk-back" data-back>${arrow(-1)}<span>${esc(seen[seen.length - 1].title)}</span></button>` : ''}<p class="q-label">${V.kind || ''}</p><h3 tabindex="-1">${esc(V.title)}</h3>${V.intro || ''}</div>
        <ol class="sk-path" style="--g:calc(${V.n} * ${GAP}px + 10px)">${V.steps.slice(0, cut).map(row).join('')}</ol>${cut < N ? `<button type="button" class="q-btn sk-all" data-all>${t(`Show all ${N} ${unit}`)}</button>` : ''}${V.foot || ''}`;
    }
    async function open(i, quiet) {
      const li = root.querySelector(`.sk-step[data-i="${i}"]`); if (!li) return; const b = li.querySelector('button'), was = li.querySelector('.sk-body');
      if (was) { was.remove(); b.setAttribute('aria-expanded', 'false'); return; }
      const d = document.createElement('div'); d.className = 'sk-body'; d.innerHTML = `<p class="q-label">${t('Loading…')}</p>`; li.append(d); b.setAttribute('aria-expanded', 'true');
      try { const h = await body(V.steps[i].id, V); if (d.isConnected) d.innerHTML = h; } catch (e) { console.error(e); d.innerHTML = `<p>${t('This could not load. Check your connection and try again.')}</p>`; }
      if (!quiet) show(li, 90);
    }
    function view(v, { keep, scroll } = {}) {
      if (keep && V) { seen.push(V); if (seen.length > 30) seen.shift(); } else if (!keep) seen.length = 0;
      V = v; all = false; draw(); if (v.at != null) open(v.at, 1); if (scroll) { show(root.querySelector('.sk-head'), 90); root.querySelector('h3').focus({ preventScroll: true }); }
    }
    root.addEventListener('click', ev => {
      const b = ev.target.closest(PRESS + ', a[data-go]'); if (!b) return; const d = b.dataset;
      if (d.open != null) open(+d.open, 1);
      else if ('all' in d) { const n = root.querySelectorAll('.sk-step').length, on = [...root.querySelectorAll('.sk-body')].map(x => +x.parentNode.dataset.i); all = true; draw(); on.forEach(i => open(i, 1)); const f = root.querySelector(`[data-open="${n}"]`); if (f) f.focus({ preventScroll: true }); }
      else if ('back' in d) { const p = seen.pop(); V = p; all = false; draw(); if (p.at != null) open(p.at, 1); show(root.querySelector('.sk-head'), 90); }
      else if (press) press(b, ev);
    });
    return { view, get now() { return V; } };
  }

  /* ---------------------------------------------------------------- search */
  // items: [{ n: name, g: kind, k: extra words, ... }]; pick(item)
  let boxes = 0;
  function finder(host, { label, items, pick, more }) {
    const id = 'sk-hits-' + ++boxes; host.innerHTML = `<input type="search" role="combobox" aria-expanded="false" aria-controls="${id}" aria-autocomplete="list" placeholder="${t(label)}" aria-label="${t(label)}" autocomplete="off" spellcheck="false"><ul id="${id}" role="listbox" hidden></ul>`;
    const input = host.firstChild, list = host.lastChild; let hits = [], on = 0;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const mark = () => { [...list.children].forEach((l, i) => { l.setAttribute('aria-selected', i === on); if (i === on) { input.setAttribute('aria-activedescendant', l.id); if (l.scrollIntoView) l.scrollIntoView({ block: 'nearest' }); } }); };
    function find() {
      const q = plain(input.value.trim()); if (!q) { close(); return; } if (more) more(q, () => input.value && find());
      const s = items().map(i => { const k = i.key || (i.key = plain(i.n + ' ' + (i.k || ''))), n = k.indexOf(q); return n < 0 ? null : [n === 0 ? 0 : k[n - 1] === ' ' ? 1 : 2, i]; }).filter(Boolean).sort((a, b) => a[0] - b[0] || (b[1].c || 0) - (a[1].c || 0));
      hits = s.slice(0, 8).map(x => x[1]); on = 0;
      list.innerHTML = hits.length ? hits.map((h, i) => `<li id="${id}-${i}" role="option" data-i="${i}"><b>${esc(h.n)}</b><span>${t(h.g)}</span></li>`).join('') : `<li class="none">${t('Nothing by that name.')}</li>`; list.hidden = false; input.setAttribute('aria-expanded', 'true'); if (hits.length) mark();
    }
    const take = i => { const h = hits[i]; if (!h) return; input.value = ''; close(); input.blur(); pick(h); };
    input.addEventListener('input', find); input.addEventListener('focus', () => input.value && find()); input.addEventListener('blur', () => setTimeout(close, 180));
    input.addEventListener('keydown', e => { if (list.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); on = (on + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % Math.max(1, hits.length); mark(); } else if (e.key === 'Enter') { e.preventDefault(); take(on); } else if (e.key === 'Escape') close(); });
    list.addEventListener('pointerdown', e => { const l = e.target.closest('[data-i]'); if (l) { e.preventDefault(); } }); list.addEventListener('click', e => { const l = e.target.closest('[data-i]'); if (l) take(+l.dataset.i); });
    return { input };
  }

  // A link in the text, pressed before its figure is ready, waits for it.
  function links(sel, act) {
    const waiting = []; let ready = false;
    document.addEventListener('click', ev => { const a = ev.target.closest(sel); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey) return; if (act.mine && !act.mine(a)) return; ev.preventDefault(); if (ready) act(a); else { waiting[0] = a; const f = document.getElementById(act.fig ? act.fig(a) : (a.getAttribute('href') || '').slice(1)); if (f) f.scrollIntoView(); } });
    return () => { ready = true; if (waiting[0]) act(waiting[0]); };
  }
  // Draws again when the width changes, not when a phone hides its address bar.
  const onWidth = (n, fn) => { let w = 0, wait = 0; const go = () => { const q = Math.round(n.clientWidth); if (q && Math.abs(q - w) > 3) { w = q; fn(q); } }; go(); if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(go, 120); }).observe(n); };

  return { PRESS, word, zh, T, t, esc, calm, load, plain, near, store, el, mount, arrow, stepper, show, textWidth, room, bunch, reader, Path, finder, links, onWidth };
})();
